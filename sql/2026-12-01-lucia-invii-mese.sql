-- 1 dicembre 2026 — «Manda a Lucia» automatico (netlify/functions/lucia-mese.js)
-- Il registro dei mesi: UNA riga per mese ('AAAA-MM'). Un mese «mandato» non
-- riparte da solo. Scrivono solo le funzioni (chiave di servizio); il
-- fondatore la legge per la riga in «Da fare oggi».
create table if not exists public.sito_lucia_invii (
  mese text primary key check (mese ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  stato text not null check (stato in ('in_corso','mandato','vuoto','senza_email','quota','errore')),
  origine text,                 -- 'auto' (giorno 1) · 'a_mano' (tasto)
  esito text,
  vendite int,
  spese int,
  mandato_il timestamptz,
  creato_il timestamptz not null default now(),
  aggiornato_il timestamptz not null default now()
);
alter table public.sito_lucia_invii enable row level security;
drop policy if exists sito_lucia_invii_leggi on public.sito_lucia_invii;
create policy sito_lucia_invii_leggi on public.sito_lucia_invii
  for select using (public.sono_il_fondatore());
