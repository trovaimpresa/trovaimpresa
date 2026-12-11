-- 11 dic 2026 — EMILIA SUI SITI STAR (pezzo 5)
-- Una riga per ogni messaggio a cui Emilia risponde su un sito Star.
-- Serve per i due tetti decisi da Alex:
--   →300← messaggi al mese per ogni sito, →15← al giorno per ogni visitatore.
-- Il visitatore NON e' salvato in chiaro: e' l'impronta (sha256) dell'indirizzo IP.
-- Ci scrive solo netlify/functions/emilia-star.mjs (chiave di servizio):
-- RLS acceso e nessuna regola = nessuno da fuori legge o scrive.
create table if not exists public.emilia_star_messaggi (
  id bigserial primary key,
  sito text not null,
  visitatore text not null,
  token_in integer default 0,
  token_out integer default 0,
  cost_eur numeric(10,5) default 0,
  pronta boolean default false,
  creato_at timestamptz not null default now()
);
create index if not exists emilia_star_mess_sito_idx on public.emilia_star_messaggi (sito, creato_at desc);
create index if not exists emilia_star_mess_vis_idx on public.emilia_star_messaggi (visitatore, creato_at desc);
alter table public.emilia_star_messaggi enable row level security;
