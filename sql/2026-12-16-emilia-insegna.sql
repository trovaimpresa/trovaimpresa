-- =====================================================================
-- TrovaImpresa — «INSEGNALO A EMILIA» (16 dic 2026, pezzo 1 di «potenziare Emilia»)
-- Sicuro da rilanciare. ESEGUITO il 16 dic 2026.
-- emilia_casella.riga_id: la riga del manuale (emilia_manuale_righe) nata
-- dalla risposta di Alex a quella richiesta. La scrive admin-supporto.js
-- (azione manuale_da_casella) solo dopo che Alex ha visto e confermato.
-- =====================================================================
alter table public.emilia_casella
  add column if not exists riga_id bigint references public.emilia_manuale_righe(id) on delete set null;
