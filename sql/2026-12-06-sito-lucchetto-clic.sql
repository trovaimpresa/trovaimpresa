-- 6 dic 2026: conta i clic sul lucchetto «Solo Sito Star» nel Sito Base.
-- Scrive chi e' dentro al pannello (solo per la propria impresa); legge solo il fondatore.
-- Per vedere i numeri:
--   select voce, count(*) clic, count(*) filter (where passato) passati from sito_lucchetto_clic group by 1;
create table if not exists public.sito_lucchetto_clic (
  id bigint generated always as identity primary key,
  impresa_id bigint not null,
  voce text not null check (voce in ('tema','pulsanti','galleria')),
  passato boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.sito_lucchetto_clic enable row level security;
drop policy if exists lucchetto_scrivo_il_mio on public.sito_lucchetto_clic;
create policy lucchetto_scrivo_il_mio on public.sito_lucchetto_clic for insert to authenticated
  with check (exists (select 1 from public.imprese i where i.id = impresa_id and i.user_id = auth.uid()));
drop policy if exists lucchetto_legge_il_fondatore on public.sito_lucchetto_clic;
create policy lucchetto_legge_il_fondatore on public.sito_lucchetto_clic for select to authenticated
  using (public.sono_il_fondatore());
