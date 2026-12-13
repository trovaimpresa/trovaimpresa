-- 13 dic 2026 — avviso della sera nell'app dell'operaio («Giornate di cantiere»)
-- pagina = 'operaio' -> il giro della sera guarda le giornate dell'operaio e
-- il tocco apre gestionale-operatore.html. Vuota = gestionale del capo (come prima).
alter table public.gest_avvisi_sera add column if not exists pagina text;
