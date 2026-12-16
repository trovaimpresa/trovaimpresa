-- 16 dic 2026 — RICHIESTE ANCHE A CLAUDE (pezzo 2 di «potenziare Emilia»)
-- La risposta pronta che l'attività programmata settimanale «Emilia — richieste
-- a Claude» prepara per ogni richiesta senza risposta. Non manda niente: la
-- approva Alex nell'admin (Casella di Emilia) con «Usa la risposta di Claude»
-- + Invia, oppure con «Aggiungi al manuale».
alter table public.emilia_casella add column if not exists bozza text;
alter table public.emilia_non_so  add column if not exists bozza text;
