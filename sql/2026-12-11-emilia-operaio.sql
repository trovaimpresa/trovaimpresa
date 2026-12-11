-- 11 dic 2026 — EMILIA NELL'APP DELL'OPERAIO (pezzo 6)
-- Una riga per ogni messaggio a cui Emilia risponde nell'app «Giornate di cantiere».
-- Serve per i tetti: →20← al giorno per operaio, →600← al mese per impresa
-- (netlify/functions/emilia-operaio.mjs) e per sapere quanto costa.
-- Ci scrive solo la function (chiave di servizio):
-- RLS acceso e nessuna regola = nessuno da fuori legge o scrive.
create table if not exists public.emilia_operaio_messaggi (
  id bigserial primary key,
  user_id uuid not null,
  impresa_id uuid not null,
  token_in integer default 0,
  token_out integer default 0,
  cost_eur numeric(10,5) default 0,
  creato_at timestamptz not null default now()
);
create index if not exists emilia_op_mess_user_idx on public.emilia_operaio_messaggi (user_id, creato_at desc);
create index if not exists emilia_op_mess_imp_idx on public.emilia_operaio_messaggi (impresa_id, creato_at desc);
alter table public.emilia_operaio_messaggi enable row level security;
