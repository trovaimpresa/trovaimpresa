-- 19 dic 2026 — Casella di Emilia, «Non sapeva rispondere»: si salva anche CHI
-- ha fatto la domanda (email di chi è entrato, oppure «visitatore»).
-- Alex: «quelle sono tutte prove tue?» — senza il chi non si capiva.
-- Già eseguito sul database il 19 dic 2026.
alter table public.emilia_non_so add column if not exists chi text;
