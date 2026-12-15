-- =====================================================================
-- TrovaImpresa — EMILIA IMPARA (15 dic 2026, pezzo 5 del piano di Alex)
-- Sicuro da rilanciare. ESEGUITO il 15 dic 2026.
--
-- 1) emilia_non_so: le domande a cui Emilia ha risposto «non lo so»
--    (segnalino [non-so], vedi netlify/functions/lib/emilia-impara.js).
--    Le scrive SOLO il server, senza il nome di chi ha chiesto.
--    stato: nuova · a_claude (Alex: «Lascia a Claude») · nel_manuale · non_serve
-- 2) emilia_manuale_righe: le righe che Alex aggiunge al manuale dalla
--    Casella di Emilia. Tutte le Emilia le leggono (lib/emilia-manuale.js,
--    caricaAggiunte) e valgono come il resto del manuale, SUBITO, senza push.
--
-- ⛔ Tutte e due chiuse (RLS senza regole): solo le funzioni del server con
--    la chiave di servizio (admin-supporto.js e le Emilia).
-- =====================================================================

create table if not exists public.emilia_manuale_righe (
  id          bigserial primary key,
  testo       text not null check (length(testo) between 10 and 1200),
  da_domanda  bigint,
  attiva      boolean not null default true,
  created_at  timestamptz not null default now()
);
alter table public.emilia_manuale_righe enable row level security;

create table if not exists public.emilia_non_so (
  id          bigserial primary key,
  dove        text not null,
  domanda     text not null,
  risposta    text,
  stato       text not null default 'nuova' check (stato in ('nuova','a_claude','nel_manuale','non_serve')),
  riga_id     bigint references public.emilia_manuale_righe(id) on delete set null,
  chiave      text not null,
  created_at  timestamptz not null default now()
);
alter table public.emilia_non_so enable row level security;
create index if not exists emilia_non_so_stato on public.emilia_non_so (stato, created_at desc);
-- la stessa domanda (scritta uguale) non si ripete finché è ancora da guardare
create unique index if not exists emilia_non_so_doppia on public.emilia_non_so (chiave) where stato in ('nuova','a_claude');
