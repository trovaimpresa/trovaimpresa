-- 13 dic 2026 — LA SEGRETARIA DI EMILIA (il contenitore)
-- Due tabelle:
--   gest_segretaria         → un interruttore per automatismo (acceso/spento)
--   gest_segretaria_diario  → «Cosa ha fatto Emilia» (una riga per cosa fatta)
-- Gli automatismi si costruiscono uno alla volta (chat dopo): ognuno scrive
-- nel diario col suo nome in «automatismo» (pagato, scontrino, finito,
-- lettera, cantiere, mese).

create table if not exists public.gest_segretaria (
  user_id     uuid not null references auth.users(id) on delete cascade,
  automatismo text not null,
  acceso      boolean not null default false,
  acceso_il   timestamptz,
  aggiornato  timestamptz not null default now(),
  primary key (user_id, automatismo)
);

create table if not exists public.gest_segretaria_diario (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  automatismo text not null,
  testo       text not null,
  link_tipo   text,
  link_id     text,
  creato      timestamptz not null default now()
);
create index if not exists gest_segretaria_diario_utente
  on public.gest_segretaria_diario (user_id, creato desc);

alter table public.gest_segretaria enable row level security;
alter table public.gest_segretaria_diario enable row level security;

drop policy if exists seg_mie on public.gest_segretaria;
create policy seg_mie on public.gest_segretaria
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists seg_diario_leggi on public.gest_segretaria_diario;
create policy seg_diario_leggi on public.gest_segretaria_diario
  for select using (user_id = auth.uid());
drop policy if exists seg_diario_scrivi on public.gest_segretaria_diario;
create policy seg_diario_scrivi on public.gest_segretaria_diario
  for insert with check (user_id = auth.uid());
-- il diario non si cambia e non si cancella dal browser: lo scrive Emilia.
