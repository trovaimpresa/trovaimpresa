-- 1 dic 2026 — link «Dati per la fattura» (dati-fattura.html)
-- Chi ha pagato uno spazio prima che pubblicita.html chiedesse i dati per la
-- fattura riceve un'email con un link personale: la chiave e' token_dati.
-- email_dati_il = quando gli abbiamo mandato l'email (una volta sola).
alter table public.fatture_pubblicita
  add column if not exists token_dati uuid not null default gen_random_uuid(),
  add column if not exists email_dati_il timestamptz;
create unique index if not exists fatture_pubblicita_token_dati on public.fatture_pubblicita(token_dati);
