-- 6 dic 2026 — Domanda 11 del questionario Sito Star:
-- «Vuoi anche un'email col nome della tua impresa?»
--   no / inoltro (gratis, Cloudflare) / casella (a pagamento, prezzo da decidere)
-- Serve a capire cosa vogliono le imprese PRIMA di costruire l'email.
-- Non va in sito_pubblico(): la legge solo Alessio.
-- ESEGUITO il 6 dic 2026 (migrazione sito_email_impresa).
alter table public.siti_imprese add column if not exists email_impresa text
  check (email_impresa in ('no','inoltro','casella'));
