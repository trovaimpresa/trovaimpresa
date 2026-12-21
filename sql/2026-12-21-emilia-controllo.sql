-- 21 dic 2026 — Controllo di Emilia del lunedì (netlify/functions/controllo-emilia-background.mjs).
-- Una riga per domanda per lunedì. La scrive SOLO la function (chiave di servizio):
-- RLS accesa e nessuna regola = dal sito nessuno la legge né la scrive.
create table if not exists public.emilia_controllo (
  id bigint generated always as identity primary key,
  creato_at timestamptz not null default now(),
  giro date not null,
  domanda_id text not null,
  dove text not null,
  testo text,
  ok boolean not null,
  gravi boolean not null default false,
  problemi text[] not null default '{}',
  tentativi int not null default 1,
  risposta text,
  secondi numeric
);
create index if not exists emilia_controllo_giro on public.emilia_controllo (giro desc);
alter table public.emilia_controllo enable row level security;
