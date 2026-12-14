-- 14 dic 2026 — LA SEGRETARIA n. 8 «Quando finisci un impianto»
-- La dichiarazione di conformità (DM 37/08) che Emilia prepara ha bisogno di
-- due dati che solo l'impresa sa. Si scrivono in Dati azienda (impresa e artigiano).
alter table public.gest_azienda add column if not exists dico_rea text;
alter table public.gest_azienda add column if not exists dico_tecnico text;
