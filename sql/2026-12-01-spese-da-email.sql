-- =====================================================================
-- SPESE CHE ARRIVANO PER EMAIL — 1 dicembre 2026 (gestionale-sito.html)
--
-- contabilita@trovaimpresa.com (Aruba) inoltra a <qualcosa>@spese.trovaimpresa.com
-- (ricezione Resend) → netlify/functions/spese-email.js crea la spesa in
-- «Acquisti e abbonamenti» del reparto TrovaImpresa.
--
-- da_controllare  la spesa è arrivata per email e qualcosa non è sicuro
--                 (importo, data, valuta, fornitore): riga rossa finché
--                 Alessio non la conferma.
-- arrivata_email  true se la spesa è nata da un'email (la conferma la spegne
--                 solo da «da_controllare», questa resta).
-- sito_email_spese il registro di OGNI email arrivata (anche scartate), con
--                 l'id Resend unico: la stessa email non crea due spese.
-- =====================================================================
alter table public.gest_fatture_fornitori
  add column if not exists da_controllare boolean not null default false,
  add column if not exists arrivata_email boolean not null default false;

create table if not exists public.sito_email_spese (
  email_id     text primary key,
  ricevuta_il  timestamptz not null default now(),
  mittente     text,
  oggetto      text,
  esito        text not null,          -- spesa · scartata · errore
  motivo       text,
  spesa_id     uuid
);
alter table public.sito_email_spese enable row level security;
drop policy if exists sito_email_spese_fondatore on public.sito_email_spese;
create policy sito_email_spese_fondatore on public.sito_email_spese
  for select using (sono_il_fondatore());
