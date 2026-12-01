-- 1 dic 2026 — Gestionale contabilità sito (gestionale-sito.html), sera.
--
-- A) SPESE DI FAMIGLIA PER LA DICHIARAZIONE (Per Lucia). SEPARATE dagli
--    acquisti del sito: dentista, spese mediche, farmacia, sport del bambino,
--    altro. Il gestionale raccoglie e manda: NON calcola detrazioni.
--    Ricevute nel bucket gestionale-foto, cartella <utente>/documenti/famiglia/
--    (la cartella «documenti» e' gia' chiusa ai collaboratori).
create table if not exists public.sito_spese_famiglia (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data             date not null,
  categoria        text not null check (categoria in ('dentista','mediche','farmacia','sport','altro')),
  chi              text not null check (chi in ('io','moglie','figlio')),
  importo          numeric(12,2) not null check (importo > 0),
  note             text,
  storage_path     text,
  nome_file        text,
  mandata_lucia_il timestamptz,
  created_at       timestamptz not null default now(),
  eliminato_il     timestamptz
);
create index if not exists sito_spese_famiglia_data on public.sito_spese_famiglia (user_id, data desc);
alter table public.sito_spese_famiglia enable row level security;
drop policy if exists sito_fam_fondatore on public.sito_spese_famiglia;
create policy sito_fam_fondatore on public.sito_spese_famiglia
  for all using (public.sono_il_fondatore() and user_id = auth.uid())
  with check (public.sono_il_fondatore() and user_id = auth.uid());

-- B) FATTURA A MANO dal gestionale del sito. Passa dalla STESSA coda delle
--    fatture della pubblicita' (lib/fattura-pubblicita.js): stesso numero
--    (crea_fattura_pubblicita -> fattura_prossimo_numero), stessi conti
--    (conti(): il bollo sta dentro quello che ha pagato il cliente), stesso
--    invio allo SDI. Se dati_cliente c'e', vale al posto di dati_fatturazione
--    (serve anche quando un'impresa non scrive i suoi dati e li scrive Alex).
alter table public.fatture_pubblicita
  add column if not exists dati_cliente jsonb,
  add column if not exists descrizione text,
  add column if not exists modo text check (modo is null or modo in ('carta','bonifico'));
