-- ============================================================
-- 12 dic 2026 — «EMILIA TI CONSIGLIA»
-- I 4 requisiti per essere consigliata da Emilia stanno QUI e basta
-- (li leggono sia il riquadro dei pannelli sia la ricerca delle imprese):
--   1 Partita IVA: 11 cifre e non segnata «non_valida»
--   2 Foto dei lavori: almeno 3 foto pubbliche nella Galleria (lavori_foto)
--   3 Profilo completo: logo, descrizione >= 150 lettere, telefono, città, mestiere
--   4 Un sito: qualsiasi (sito_web non vuoto)
-- Il contatore dei messaggi (tetto contro lo spam) è emilia_consiglia_uso.
-- Si può rilanciare. In fondo risponde con una riga.
-- ============================================================

-- ---------- IL CONTROLLO (uno solo) ----------
create or replace function public.emilia_requisiti(_id bigint)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  with i as (select * from public.imprese where id = _id),
  f as (select count(*)::int n from public.lavori_foto lf, i
        where lf.owner_id = i.user_id and coalesce(lf.pubblico, true))
  select jsonb_build_object(
    'piva', length(regexp_replace(coalesce(i.partita_iva,''), '\D', '', 'g')) = 11
            and coalesce(i.piva_stato,'') <> 'non_valida',
    'piva_testo', coalesce(i.partita_iva,''),
    'foto', f.n >= 3,
    'foto_n', f.n,
    'logo', coalesce(i.logo_url,'') <> '',
    'descrizione', length(trim(coalesce(i.descrizione,''))) >= 150,
    'descrizione_n', length(trim(coalesce(i.descrizione,''))),
    'telefono', coalesce(trim(i.telefono),'') <> '',
    'citta', coalesce(trim(i.citta),'') <> '',
    'mestiere', coalesce(trim(i.mestiere),'') not in ('', 'Altro', 'altro')
                or coalesce(array_length(i.mestieri,1),0) > 0,
    'sito', coalesce(trim(i.sito_web),'') <> '',
    'sito_testo', coalesce(trim(i.sito_web),'')
  )
  from i, f;
$$;

create or replace function public.emilia_requisiti_ok(_r jsonb)
returns boolean language sql immutable as $$
  select coalesce((_r->>'piva')::boolean,false) and coalesce((_r->>'foto')::boolean,false)
     and coalesce((_r->>'logo')::boolean,false) and coalesce((_r->>'descrizione')::boolean,false)
     and coalesce((_r->>'telefono')::boolean,false) and coalesce((_r->>'citta')::boolean,false)
     and coalesce((_r->>'mestiere')::boolean,false) and coalesce((_r->>'sito')::boolean,false);
$$;

-- ---------- PER IL PANNELLO: i requisiti della MIA impresa ----------
create or replace function public.emilia_miei_requisiti()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select public.emilia_requisiti(id) || jsonb_build_object('tipo', tipo)
    from public.imprese where user_id = auth.uid()
   order by created_at limit 1;
$$;
revoke all on function public.emilia_miei_requisiti() from public, anon;
grant execute on function public.emilia_miei_requisiti() to authenticated;
revoke all on function public.emilia_requisiti(bigint) from public, anon, authenticated;

-- ---------- PER EMILIA: 2-3 imprese della zona, a rotazione ----------
-- _parole: pezzi di mestiere da cercare (es. {Idraulic,Ristruttura});
-- _professionisti: true = solo studi tecnici. Prima la città, poi la provincia.
-- Meno di 2 → nessuna (mai una sola).
create or replace function public.emilia_consigliate(_citta text, _parole text[], _professionisti boolean default false)
returns table(id bigint, nome text, tipo text, mestiere text, citta text, logo_url text)
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  with c as (
    select i.id, coalesce(nullif(trim(i.nome_attivita),''), i.nome) nome, i.tipo,
           coalesce(nullif(trim(i.mestiere),''), (i.mestieri)[1]) mestiere, i.citta, i.logo_url,
           case when lower(trim(i.citta)) = lower(trim(_citta)) then 0 else 1 end vicino
      from public.imprese i
     where coalesce(i.is_test,false) = false
       and i.user_id is distinct from public.fondatore_uid()   -- l'account di TrovaImpresa non si consiglia
       and coalesce(trim(_citta),'') <> ''
       and (lower(trim(i.citta)) = lower(trim(_citta)) or lower(trim(coalesce(i.provincia,''))) = lower(trim(_citta)))
       and (case when _professionisti then i.tipo = 'professionista' else i.tipo in ('impresa','artigiano') end)
       and (coalesce(array_length(_parole,1),0) = 0 or exists (
             select 1 from unnest(_parole) p
              where coalesce(i.mestiere,'') ilike '%'||p||'%'
                 or coalesce(i.specializzazioni,'') ilike '%'||p||'%'
                 or exists (select 1 from unnest(coalesce(i.mestieri,'{}'::text[])) m where m ilike '%'||p||'%')))
       and public.emilia_requisiti_ok(public.emilia_requisiti(i.id))
  )
  select c.id, c.nome, c.tipo, c.mestiere, c.citta, c.logo_url
    from c
   where (select count(*) from c) >= 2
   order by c.vicino, random()
   limit 3;
$$;
revoke all on function public.emilia_consigliate(text, text[], boolean) from public, anon, authenticated;
grant execute on function public.emilia_consigliate(text, text[], boolean) to service_role;

-- ---------- IL TETTO (come ai-orienta) ----------
create table if not exists public.emilia_consiglia_uso (
  giorno date not null default current_date,
  chiave text not null,                 -- indirizzo di rete, oppure 'TUTTI'
  quante integer not null default 0,
  primary key (giorno, chiave)
);
alter table public.emilia_consiglia_uso enable row level security;
revoke all on public.emilia_consiglia_uso from anon, authenticated;

create or replace function public.emilia_consiglia_segna(_ip text)
returns table(per_ip integer, totale integer)
language plpgsql security definer set search_path = public, pg_catalog as $$
declare v_ip int; v_tot int;
begin
  insert into public.emilia_consiglia_uso(giorno, chiave, quante)
       values (current_date, coalesce(nullif(trim(_ip),''),'sconosciuto'), 1)
  on conflict (giorno, chiave) do update set quante = public.emilia_consiglia_uso.quante + 1
  returning quante into v_ip;
  insert into public.emilia_consiglia_uso(giorno, chiave, quante)
       values (current_date, 'TUTTI', 1)
  on conflict (giorno, chiave) do update set quante = public.emilia_consiglia_uso.quante + 1
  returning quante into v_tot;
  if v_tot = 1 then delete from public.emilia_consiglia_uso where giorno < current_date - 30; end if;
  per_ip := v_ip; totale := v_tot; return next;
end $$;
revoke all on function public.emilia_consiglia_segna(text) from public, anon, authenticated;
grant execute on function public.emilia_consiglia_segna(text) to service_role;

select 'emilia-consiglia ok' as esito;
