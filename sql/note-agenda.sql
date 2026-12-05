-- NOTE-AGENDA (5 dic 2026) — le note della «Tua giornata» diventano un'agenda:
-- ogni nota ha un GIORNO, puo' avere allegati (foto, PDF, vocali) e si puo' modificare.
-- Eseguita sul database il 5 dic 2026.

alter table public.note_personali
  add column if not exists giorno date,
  add column if not exists allegati jsonb not null default '[]'::jsonb,
  add column if not exists updated_at timestamptz not null default now();

update public.note_personali set giorno = (created_at at time zone 'Europe/Rome')::date where giorno is null;
alter table public.note_personali alter column giorno set default ((now() at time zone 'Europe/Rome')::date);
alter table public.note_personali alter column giorno set not null;

create index if not exists note_personali_impresa_giorno_idx
  on public.note_personali (impresa_id, giorno desc, created_at desc);

-- Deposito PRIVATO dei file delle note: cartella = id dell'utente (auth.uid()).
insert into storage.buckets (id, name, public, file_size_limit)
values ('note-allegati', 'note-allegati', false, 20971520)
on conflict (id) do nothing;

drop policy if exists "note_allegati_owner_select" on storage.objects;
drop policy if exists "note_allegati_owner_insert" on storage.objects;
drop policy if exists "note_allegati_owner_update" on storage.objects;
drop policy if exists "note_allegati_owner_delete" on storage.objects;

create policy "note_allegati_owner_select" on storage.objects for select to authenticated
  using (bucket_id = 'note-allegati' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "note_allegati_owner_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'note-allegati' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "note_allegati_owner_update" on storage.objects for update to authenticated
  using (bucket_id = 'note-allegati' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "note_allegati_owner_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'note-allegati' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---- 5 dic 2026 (sera): ORA e AVVISO sul telefono (eseguito) ----
-- ora = ora facoltativa della nota · avvisa = vuole la notifica · avvisato = gia' partita
-- avviso_il = giorno + ora in ora italiana (colonna calcolata, la legge note-avvisi.js)
alter table public.note_personali
  add column if not exists ora time,
  add column if not exists avvisa boolean not null default false,
  add column if not exists avvisato boolean not null default false;
alter table public.note_personali
  add column if not exists avviso_il timestamptz
  generated always as (case when avvisa and ora is not null then ((giorno + ora) at time zone 'Europe/Rome') end) stored;
create index if not exists note_personali_avviso_idx
  on public.note_personali (avviso_il) where avvisa and not avvisato;
