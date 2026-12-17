-- =====================================================================
-- TrovaImpresa — EMILIA: DIFETTI PER CLAUDE (17 dic 2026, idea di Alex)
-- «Emilia risolve da sola; quando serve codice, la scheda arriva a Claude.»
-- Sicuro da rilanciare. ESEGUITO il 17 dic 2026.
--
-- Quando Emilia nel gestionale capisce che e' un GUASTO del sito, prima fa
-- 2-3 domande (dove, cosa vede scritto, computer o telefono), poi mette il
-- segnalino [difetto]. Il server (lib/emilia-impara.js, registraDifetto)
-- riassume la conversazione in una scheda e la scrive qui.
-- Alex la vede in admin.html → Casella di Emilia → «Difetti per Claude».
-- Claude la legge a inizio chat, la corregge, Alex dice «pubblica».
-- stato: da_guardare · in_correzione · corretto · non_serve
-- nota: la riga di Claude («la guardo nella prossima chat», «corretto il…»)
--
-- ⛔ Chiusa (RLS senza regole): solo il server con la chiave di servizio.
-- =====================================================================
create table if not exists public.emilia_difetti (
  id          bigserial primary key,
  dove        text not null,
  user_id     uuid,
  cosa        text not null,
  dove_preciso text,
  cosa_vede   text,
  provato     text,
  domanda     text,
  stato       text not null default 'da_guardare' check (stato in ('da_guardare','in_correzione','corretto','non_serve')),
  nota        text,
  corretto_il timestamptz,
  created_at  timestamptz not null default now()
);
alter table public.emilia_difetti enable row level security;
create index if not exists emilia_difetti_stato on public.emilia_difetti (stato, created_at desc);
