-- 2 dic 2026 — Note e promemoria del gestionale contabilità sito (solo il fondatore).
-- Con ricorda_il diventano un promemoria rosso da quel giorno finché fatta = true.
create table if not exists public.sito_note (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  titolo text not null check (char_length(titolo) between 1 and 200),
  testo text not null default '' check (char_length(testo) <= 5000),
  ricorda_il date,
  fatta boolean not null default false,
  created_at timestamptz not null default now(),
  eliminato_il timestamptz
);
create index if not exists sito_note_user_idx on public.sito_note (user_id, created_at desc);
alter table public.sito_note enable row level security;
drop policy if exists sito_note_fondatore on public.sito_note;
create policy sito_note_fondatore on public.sito_note for all
  using (sono_il_fondatore() and user_id = auth.uid())
  with check (sono_il_fondatore() and user_id = auth.uid());
