-- 14 dic 2026 — collaudo dei 6 automatismi della segretaria insieme.
-- La foto dello scontrino (n. 2) va legata alla SUA spesa (gest_spese), che
-- serve a «A fine mese» (n. 6) per mandare il link alla commercialista.
-- ⛔ NON gest_foto.spesa_id: quella colonna punta alle FATTURE DEI FORNITORI
--    (gest_fatture_fornitori, 2026-12-01-gestionale-sito.sql). Il controllo
--    gest_stesso_padrone rifiutava la foto («punta a un dato di un altro
--    account») e la foto dello scontrino non si salvava mai.
alter table public.gest_foto
  add column if not exists gest_spesa_id uuid
  references public.gest_spese(id) on delete set null;
create index if not exists gest_foto_gest_spesa_idx on public.gest_foto(gest_spesa_id) where gest_spesa_id is not null;
