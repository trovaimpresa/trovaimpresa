-- 1 dic 2026 — «Gestionale TrovaImpresa Alessio» (gestionale-sito.html)
-- Le spese del sito RIUSANO le tabelle del gestionale (gest_fornitori,
-- gest_fatture_fornitori, gest_foto), nel reparto «TrovaImpresa»: quello che
-- si scrive qui si vede anche nel gestionale normale, e viceversa.
-- Si aggiungono solo colonne facoltative (vuote per tutti gli altri utenti).

-- da dove viene il fornitore: serve a Lucia per l'autofattura/reverse charge
alter table public.gest_fornitori
  add column if not exists provenienza text
  check (provenienza is null or provenienza in ('italia','europa','fuori'));

-- la spesa: con cosa l'ho pagata, se è un abbonamento, quando è partita a Lucia
alter table public.gest_fatture_fornitori
  add column if not exists pagata_con text,
  add column if not exists abbonamento boolean not null default false,
  add column if not exists mandata_lucia_il timestamptz;

-- la ricevuta (foto o PDF) attaccata proprio a QUELLA spesa
alter table public.gest_foto
  add column if not exists spesa_id uuid
  references public.gest_fatture_fornitori(id) on delete cascade;
create index if not exists gest_foto_spesa_idx on public.gest_foto(spesa_id) where spesa_id is not null;

-- impostazioni del gestionale del sito (per ora: l'email di Lucia)
create table if not exists public.sito_impostazioni (
  chiave text primary key,
  valore text,
  aggiornato_il timestamptz not null default now()
);
alter table public.sito_impostazioni enable row level security;
drop policy if exists sito_imp_fondatore on public.sito_impostazioni;
create policy sito_imp_fondatore on public.sito_impostazioni
  for all using (public.sono_il_fondatore()) with check (public.sono_il_fondatore());
