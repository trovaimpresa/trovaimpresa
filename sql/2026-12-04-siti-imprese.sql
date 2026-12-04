-- =====================================================================
-- 4 dic 2026 — IL SITO WEB DELLE IMPRESE (servizio a pagamento)
--
-- Una riga per impresa: le risposte del questionario del pannello.
-- Il sito si disegna da solo (sito.html) leggendo questa riga + il profilo.
--   Base  9 €/mese o 89 €/anno  -> nome.trovaimpresa.com (primo mese gratis)
--   Star 19 €/mese o 189 €/anno -> dominio suo .it (lo compra Alessio)
--
-- ⛔ L'impresa scrive le SUE risposte, ma NON può accendersi il sito da sola:
--    stato, prova, Stripe li scrive solo il server (webhook Stripe).
--    Il lucchetto è il trigger `siti_imprese_protetti` qui sotto.
-- =====================================================================

create table if not exists public.siti_imprese (
  id               uuid primary key default gen_random_uuid(),
  impresa_id       bigint not null unique references public.imprese(id) on delete cascade,
  user_id          uuid not null default auth.uid(),
  piano            text not null default 'base' check (piano in ('base','star')),
  periodo          text not null default 'mese' check (periodo in ('mese','anno')),
  indirizzo        text not null unique check (indirizzo ~ '^[a-z0-9]([a-z0-9-]{1,38})[a-z0-9]$'),
  dominio          text,
  frase            text,
  lavori           text[] not null default '{}',
  colore           text not null default 'blu',
  foto             text[] not null default '{}',
  contatti         jsonb not null default '{}'::jsonb,
  chi_siamo        text,
  facebook         text,
  instagram        text,
  -- solo il server
  stato            text not null default 'bozza' check (stato in ('bozza','attivo','sospeso')),
  prova_fino       timestamptz,
  prova_usata      boolean not null default false,
  stripe_customer  text,
  stripe_abbonamento text,
  attivato_il      timestamptz,
  sospeso_il       timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists siti_imprese_user_idx on public.siti_imprese(user_id);

-- ---- il lucchetto: chi non è il server non tocca stato/pagamenti ----
create or replace function public.siti_imprese_protetti() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  new.updated_at := now();
  if current_user in ('authenticated','anon') then
    if tg_op = 'INSERT' then
      new.stato := 'bozza'; new.prova_fino := null; new.prova_usata := false;
      new.stripe_customer := null; new.stripe_abbonamento := null;
      new.attivato_il := null; new.sospeso_il := null;
      new.user_id := auth.uid();
    else
      new.stato := old.stato; new.prova_fino := old.prova_fino; new.prova_usata := old.prova_usata;
      new.stripe_customer := old.stripe_customer; new.stripe_abbonamento := old.stripe_abbonamento;
      new.attivato_il := old.attivato_il; new.sospeso_il := old.sospeso_il;
      new.user_id := old.user_id; new.impresa_id := old.impresa_id;
      -- con un sito acceso il piano lo cambia solo Stripe
      if old.stato = 'attivo' then new.piano := old.piano; new.periodo := old.periodo; end if;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists siti_imprese_protetti on public.siti_imprese;
create trigger siti_imprese_protetti before insert or update on public.siti_imprese
  for each row execute function public.siti_imprese_protetti();

alter table public.siti_imprese enable row level security;

drop policy if exists siti_leggo_il_mio on public.siti_imprese;
create policy siti_leggo_il_mio on public.siti_imprese for select
  using (user_id = auth.uid());

drop policy if exists siti_creo_il_mio on public.siti_imprese;
create policy siti_creo_il_mio on public.siti_imprese for insert
  with check (exists (select 1 from public.imprese i where i.id = impresa_id and i.user_id = auth.uid()));

drop policy if exists siti_cambio_il_mio on public.siti_imprese;
create policy siti_cambio_il_mio on public.siti_imprese for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- niente delete dal browser: un sito si ferma, non si butta.

-- ---- indirizzo libero? (parole del sito tenute da parte) ----
create or replace function public.sito_indirizzo_libero(_nome text) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select _nome ~ '^[a-z0-9]([a-z0-9-]{1,38})[a-z0-9]$'
     and _nome not in ('www','app','api','admin','mail','email','blog','forum','gestionale','sito','siti',
                       'test','prova','ftp','smtp','pop','imap','info','static','cdn','m','trovaimpresa',
                       'help','aiuto','supporto','assistenza','pec','spese','contabilita','clienti','imprese',
                       'artigiani','professionisti','negozi','shop','pannello','login','account','pagamenti',
                       'stripe','netlify','supabase','dev','staging','beta','demo','news','offerte','lavoro')
     and not exists (select 1 from public.siti_imprese s
                      where s.indirizzo = _nome
                        and s.user_id is distinct from auth.uid());
$$;

-- ---- tutto quello che serve per disegnare un sito, in una chiamata ----
-- Si vede solo se il sito è ACCESO, oppure se a guardarlo è il padrone
-- (anteprima dal pannello prima di pagare).
create or replace function public.sito_pubblico(_indirizzo text) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  with s as (
    select * from public.siti_imprese
     where (indirizzo = lower(_indirizzo) or lower(dominio) = lower(_indirizzo))
       and (stato = 'attivo' or user_id = auth.uid())
     limit 1
  ), i as (
    select im.* from public.imprese im join s on s.impresa_id = im.id
  )
  select case when not exists (select 1 from s) then null else jsonb_build_object(
    'sito', (select jsonb_build_object(
               'piano', s.piano, 'indirizzo', s.indirizzo, 'dominio', s.dominio, 'frase', s.frase,
               'lavori', s.lavori, 'colore', s.colore, 'foto', s.foto, 'contatti', s.contatti,
               'chi_siamo', s.chi_siamo, 'facebook', s.facebook, 'instagram', s.instagram,
               'stato', s.stato) from s),
    'impresa', (select jsonb_build_object(
               'id', i.id, 'nome', coalesce(nullif(i.nome_attivita,''), i.nome), 'tipo', i.tipo,
               'citta', i.citta, 'provincia', i.provincia, 'indirizzo', i.indirizzo,
               'telefono', i.telefono, 'whatsapp', i.whatsapp, 'email', i.email,
               'logo_url', i.logo_url, 'copertina', i.foto_copertina_url,
               'descrizione', i.descrizione, 'anno_fondazione', i.anno_fondazione,
               'anni_esperienza', i.anni_esperienza, 'dipendenti', i.dipendenti,
               'mestiere', i.mestiere, 'mestieri', i.mestieri, 'zone', i.zone, 'orari', i.orari,
               'valutazione', coalesce(i.valutazione_media, i.rating), 'num_recensioni', i.num_recensioni,
               'sopralluogo_gratuito', i.sopralluogo_gratuito, 'risponde_24h', i.risponde_24h,
               'preventivo_online', i.preventivo_online) from i),
    'foto_lavori', coalesce((select jsonb_agg(f.foto order by f.ordine desc nulls last, f.created_at desc)
               from (select lf.* from public.lavori_foto lf join s on lf.owner_id = s.user_id
                      where lf.pubblico = true order by lf.ordine desc nulls last, lf.created_at desc limit 24) f), '[]'::jsonb),
    'recensioni', coalesce((select jsonb_agg(jsonb_build_object('nome', r.nome_cliente, 'testo', r.testo,
               'stelle', r.stelle, 'quando', r.created_at) order by r.created_at desc)
               from (select fc.* from public.feedback_clienti fc join i on fc.impresa_id = i.id
                      where fc.confermata = true and coalesce(fc.testo,'') <> ''
                      order by fc.verificata desc, fc.created_at desc limit 6) r), '[]'::jsonb)
  ) end;
$$;

grant execute on function public.sito_pubblico(text) to anon, authenticated;
grant execute on function public.sito_indirizzo_libero(text) to anon, authenticated;
