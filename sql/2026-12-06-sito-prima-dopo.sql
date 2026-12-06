-- 6 dic 2026 notte — FOTO PRIMA/DOPO del Sito Star
-- I prima/dopo stanno dentro siti_imprese.pagine, lavoro per lavoro:
--   { "Bagni": { "t": "...", "v": [...], "f": [...],
--                "pd": [ { "p": "url prima", "d": "url dopo", "z": "zona", "e": "com'era", "a": "cosa fatto" } ] } }
-- (regola in js/sito-web-comune.js: sitoPd, sitoPrimaDopo, sitoZone; copia in sito-host.js)
-- Nessuna colonna nuova: sito_pubblico() manda gia' 'pagine'.
-- Si alza solo il tetto della colonna: 6 prima/dopo per lavoro con due indirizzi
-- di foto e due righe di testo non stavano nei 20.000 caratteri di prima.
alter table public.siti_imprese drop constraint if exists siti_imprese_pagine_ok;
alter table public.siti_imprese add constraint siti_imprese_pagine_ok
  check (jsonb_typeof(pagine) = 'object' and length(pagine::text) <= 60000);

-- per tornare indietro (solo se nessuna riga supera i 20.000):
--   alter table public.siti_imprese drop constraint siti_imprese_pagine_ok;
--   alter table public.siti_imprese add constraint siti_imprese_pagine_ok
--     check (jsonb_typeof(pagine) = 'object' and length(pagine::text) <= 20000);
