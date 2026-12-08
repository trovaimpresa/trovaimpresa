-- =====================================================================
-- 8 dicembre 2026 — GLI AVVISI AD ALESSIO (pannello admin + email)
--
-- Alex: «nel mio pannello admin inseriamo che vengo informato di chi entra
-- e prova a creare un sito, chi entra e basta e chi ha anche pagato e ha il
-- suo sito»; «è meglio che ricevo notifiche sia sul mio pannello che
-- tramite email di avvisi di ogni genere».
--
-- 1. `avvisi_admin`  — UNA riga per ogni cosa da sapere. La legge il
--    pannello admin (campanella «Avvisi») e la manda per email
--    netlify/functions/avvisi-admin-email.js (tutte insieme in UNA email).
-- 2. `sito_aperture` — chi apre «Il tuo sito web» nel suo pannello, giorno
--    per giorno. La scrive `sito_segna_apertura()` dal browser.
-- 3. Trigger su `siti_imprese` (sito iniziato / pagato e acceso / sospeso)
--    e su `imprese` (nuova impresa iscritta).
-- 4. pg_cron ogni 10 minuti: se ci sono avvisi non ancora spediti chiama la
--    function dell'email (così non resta indietro niente).
--
-- ⛔ Le prove di Alessio (info@ / pintoalessio@icloud.com) e le imprese
--    «PROVA …» NON fanno avvisi.
-- ⛔ Nessuna regola di lettura: le tabelle le toccano solo le funzioni qui
--    sotto (security definer) e le Netlify functions col service role.
-- =====================================================================

create table if not exists public.avvisi_admin (
  id            bigserial primary key,
  tipo          text not null,          -- sito_entrato | sito_iniziato | sito_pagato | sito_sospeso | impresa_nuova
  titolo        text not null,
  testo         text,
  impresa_id    bigint,
  letto         boolean not null default false,
  email_inviata boolean not null default false,
  email_il      timestamptz,
  created_at    timestamptz not null default now()
);
create index if not exists avvisi_admin_recenti on public.avvisi_admin (created_at desc);
create index if not exists avvisi_admin_da_spedire on public.avvisi_admin (email_inviata) where not email_inviata;
alter table public.avvisi_admin enable row level security;
revoke all on public.avvisi_admin from anon, authenticated;

create table if not exists public.sito_aperture (
  impresa_id  bigint not null,
  giorno      date not null default (now() at time zone 'Europe/Rome')::date,
  volte       int not null default 1,
  primo       timestamptz not null default now(),
  ultimo      timestamptz not null default now(),
  primary key (impresa_id, giorno)
);
alter table public.sito_aperture enable row level security;
revoke all on public.sito_aperture from anon, authenticated;

-- ---------------------------------------------------------------------
-- È una prova di Alessio? (fondatore o impresa «PROVA …»)
-- ---------------------------------------------------------------------
create or replace function public.avviso_e_prova(p_impresa bigint)
returns boolean language sql stable security definer
set search_path = public, auth, pg_catalog as $$
  select coalesce((
    select (coalesce(u.email,'') in ('pintoalessio@icloud.com','info@trovaimpresa.com'))
        or upper(coalesce(i.nome_attivita, i.nome, '')) like 'PROVA%'
      from public.imprese i left join auth.users u on u.id = i.user_id
     where i.id = p_impresa), false)
$$;
revoke all on function public.avviso_e_prova(bigint) from public, anon, authenticated;

create or replace function public.avviso_nome(p_impresa bigint)
returns text language sql stable security definer
set search_path = public, pg_catalog as $$
  select coalesce(nullif(i.nome_attivita,''), nullif(i.nome,''), 'Impresa senza nome')
         || coalesce(' (' || nullif(i.citta,'') || ')', '')
    from public.imprese i where i.id = p_impresa
$$;
revoke all on function public.avviso_nome(bigint) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Il browser segna: «ho aperto Il tuo sito web». Una riga al giorno per
-- impresa; l'avviso parte solo la PRIMA volta del giorno.
-- ---------------------------------------------------------------------
create or replace function public.sito_segna_apertura()
returns void language plpgsql security definer
set search_path = public, pg_catalog as $$
declare v_imp bigint; v_nuovo boolean;
begin
  select id into v_imp from public.imprese where user_id = auth.uid() order by id limit 1;
  if v_imp is null then return; end if;
  insert into public.sito_aperture (impresa_id) values (v_imp)
  on conflict (impresa_id, giorno) do update
    set volte = sito_aperture.volte + 1, ultimo = now()
  returning (xmax = 0) into v_nuovo;
  if v_nuovo and not public.avviso_e_prova(v_imp)
     and not exists (select 1 from public.siti_imprese s where s.impresa_id = v_imp and s.stato = 'attivo') then
    insert into public.avvisi_admin (tipo, titolo, testo, impresa_id)
    values ('sito_entrato', 'Ha aperto «Il tuo sito web»',
            public.avviso_nome(v_imp) || ' ha guardato il servizio Sito web nel suo pannello.', v_imp);
  end if;
end $$;
revoke all on function public.sito_segna_apertura() from public, anon;
grant execute on function public.sito_segna_apertura() to authenticated;

-- ---------------------------------------------------------------------
-- Trigger su siti_imprese
-- ---------------------------------------------------------------------
create or replace function public.avvisi_sito_trg()
returns trigger language plpgsql security definer
set search_path = public, pg_catalog as $$
declare v_nome text;
begin
  if public.avviso_e_prova(new.impresa_id) then return new; end if;
  v_nome := public.avviso_nome(new.impresa_id);
  if tg_op = 'INSERT' then
    insert into public.avvisi_admin (tipo, titolo, testo, impresa_id)
    values ('sito_iniziato', 'Ha iniziato a creare il sito',
            v_nome || ' ha compilato il questionario (dominio scelto: ' || coalesce(new.dominio, '—') || '). Non ha ancora pagato.',
            new.impresa_id);
  elsif new.stato is distinct from old.stato then
    if new.stato = 'attivo' then
      insert into public.avvisi_admin (tipo, titolo, testo, impresa_id)
      values ('sito_pagato', 'HA PAGATO: sito acceso',
              v_nome || ' ha pagato il Sito Star (' || coalesce(new.periodo,'') || '). Registra il dominio ' ||
              coalesce(new.dominio, '—') || ' su Aruba intestato all''impresa, entro 48 ore.',
              new.impresa_id);
    elsif new.stato = 'sospeso' then
      insert into public.avvisi_admin (tipo, titolo, testo, impresa_id)
      values ('sito_sospeso', 'Sito sospeso',
              v_nome || ': il sito ' || coalesce(new.dominio, '') || ' è stato sospeso (pagamento non riuscito o disdetta).',
              new.impresa_id);
    end if;
  end if;
  return new;
exception when others then
  return new;  -- un avviso non deve MAI fermare il salvataggio del sito
end $$;

drop trigger if exists avvisi_sito on public.siti_imprese;
create trigger avvisi_sito after insert or update of stato on public.siti_imprese
  for each row execute function public.avvisi_sito_trg();

-- ---------------------------------------------------------------------
-- Trigger su imprese: nuova iscrizione
-- ---------------------------------------------------------------------
create or replace function public.avvisi_impresa_trg()
returns trigger language plpgsql security definer
set search_path = public, pg_catalog as $$
begin
  if upper(coalesce(new.nome_attivita, new.nome, '')) like 'PROVA%' then return new; end if;
  insert into public.avvisi_admin (tipo, titolo, testo, impresa_id)
  values ('impresa_nuova', 'Nuova impresa iscritta',
          coalesce(nullif(new.nome_attivita,''), nullif(new.nome,''), 'Senza nome')
          || coalesce(' (' || nullif(new.citta,'') || ')', '')
          || coalesce(' — ' || nullif(new.tipo,''), '')
          || coalesce(' — ' || nullif(new.email,''), ''),
          new.id);
  return new;
exception when others then
  return new;
end $$;

drop trigger if exists avvisi_impresa on public.imprese;
create trigger avvisi_impresa after insert on public.imprese
  for each row execute function public.avvisi_impresa_trg();

-- ---------------------------------------------------------------------
-- Lettura per il pannello admin (solo service role)
-- ---------------------------------------------------------------------
create or replace function public.admin_siti_web()
returns table (
  impresa_id bigint, nome text, citta text, email text, telefono text,
  fase text, dominio text, periodo text, stato text,
  aperto_volte int, primo_ingresso timestamptz, ultimo_ingresso timestamptz,
  iniziato_il timestamptz, attivato_il timestamptz
) language sql stable security definer
set search_path = public, pg_catalog as $$
  with ap as (
    select impresa_id, sum(volte)::int volte, min(primo) primo, max(ultimo) ultimo
      from public.sito_aperture group by impresa_id
  ), tutti as (
    select impresa_id from ap union select impresa_id from public.siti_imprese
  )
  select t.impresa_id,
         coalesce(nullif(i.nome_attivita,''), i.nome), i.citta, i.email, i.telefono,
         case when s.stato = 'attivo' then 'pagato'
              when s.stato = 'sospeso' then 'sospeso'
              when s.id is not null then 'iniziato'
              else 'entrato' end,
         s.dominio, s.periodo, s.stato,
         coalesce(ap.volte, 0), ap.primo, ap.ultimo,
         s.created_at, s.attivato_il
    from tutti t
    join public.imprese i on i.id = t.impresa_id
    left join public.siti_imprese s on s.impresa_id = t.impresa_id
    left join ap on ap.impresa_id = t.impresa_id
   where not public.avviso_e_prova(t.impresa_id)
   order by greatest(coalesce(ap.ultimo,'epoch'), coalesce(s.updated_at, s.created_at, 'epoch')) desc
$$;
revoke all on function public.admin_siti_web() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- pg_cron: ogni 10 minuti, SOLO se c'è qualcosa da spedire
-- ---------------------------------------------------------------------
select cron.unschedule('avvisi_admin_email') where exists (select 1 from cron.job where jobname = 'avvisi_admin_email');
select cron.schedule('avvisi_admin_email', '*/10 * * * *', $cron$
  select net.http_post(
    url := 'https://trovaimpresa.com/.netlify/functions/avvisi-admin-email',
    headers := '{"Content-Type":"application/json"}'::jsonb,
    body := '{}'::jsonb)
  where exists (select 1 from public.avvisi_admin where not email_inviata);
$cron$);
