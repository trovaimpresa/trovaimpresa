-- 7 dic 2026 — pulizia dopo l'addio al Sito Base (6 dic).
-- sito_elenco(): serviva solo a /sitemap-siti.xml (tolto). Nessun file js la chiama.
-- sito_lucchetto_clic: contava i clic sul lucchetto del Base (tolto). 0 righe, nessuno scrive.
drop function if exists public.sito_elenco();
drop table if exists public.sito_lucchetto_clic;
