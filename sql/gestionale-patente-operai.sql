-- ============================================================
-- PATENTE A CREDITI DELLA PERSONA  (gest_operatori)  — 16 dic 2026
-- Solo per chi lavora con la sua partita IVA (subappalto): i dipendenti
-- entrano in cantiere con la patente dell'impresa (gest_azienda.pat_*).
-- Non tocca niente di esistente: si puo' lanciare due volte.
-- Applicato su Supabase il 16 dic 2026 (migrazione gest_operatori_patente_crediti).
-- ============================================================
alter table gest_operatori add column if not exists pat_numero  text;
alter table gest_operatori add column if not exists pat_crediti integer;
comment on column gest_operatori.pat_numero  is 'Patente a crediti della persona: solo per chi lavora con la sua partita IVA (subappalto)';
comment on column gest_operatori.pat_crediti is 'Crediti attuali della patente della persona (sotto 15 non entra in cantiere)';
