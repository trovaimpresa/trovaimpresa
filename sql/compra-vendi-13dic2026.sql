-- 13 dic 2026 — «Compra e vendi» dentro Lavoro Edilizia:
-- le imprese iscritte vendono, regalano o danno a noleggio materiali e attrezzature.
-- Guardano tutti; pubblica solo chi ha una riga in «imprese».
create table if not exists public.materiali_annunci (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id uuid not null default auth.uid(),
  impresa_id bigint,
  nome_impresa text,
  email text,
  tipo text not null check (tipo in ('vendo','regalo','noleggio')),
  genere text not null default 'attrezzatura' check (genere in ('materiale','attrezzatura')),
  titolo text not null check (char_length(titolo) between 3 and 120),
  descrizione text check (descrizione is null or char_length(descrizione) <= 2000),
  prezzo numeric(12,2) check (prezzo is null or prezzo >= 0),
  prezzo_unita text not null default 'totale' check (prezzo_unita in ('totale','al giorno','alla settimana','al mese','al pezzo','al metro quadro')),
  citta text not null check (char_length(citta) between 2 and 80),
  regione text,
  telefono text check (telefono is null or char_length(telefono) <= 30),
  foto text[] not null default '{}' check (coalesce(array_length(foto,1),0) <= 4),
  attivo boolean not null default true,
  scade_il date not null default (current_date + 30),
  visite integer not null default 0
);
create index if not exists materiali_annunci_attivi on public.materiali_annunci (created_at desc) where attivo;
create index if not exists materiali_annunci_utente on public.materiali_annunci (user_id);

-- chi pubblica non puo' scrivere il nome di un'altra impresa: lo prende il database dalla sua scheda.
-- Il rinnovo porta la scadenza sempre a oggi + 30 giorni, non oltre.
create or replace function public.materiali_annunci_prima() returns trigger
language plpgsql security definer set search_path = public as $$
declare imp record;
begin
  if tg_op = 'INSERT' then
    select id, coalesce(nullif(nome_attivita,''), nome) as nome, email, regione
      into imp from imprese where user_id = auth.uid() order by id limit 1;
    if imp.id is null then raise exception 'Per pubblicare serve essere iscritti come impresa'; end if;
    new.user_id := auth.uid(); new.impresa_id := imp.id; new.nome_impresa := imp.nome; new.email := imp.email;
    if new.regione is null or new.regione = '' then new.regione := imp.regione; end if;
    new.created_at := now(); new.scade_il := current_date + 30; new.attivo := true; new.visite := 0;
    if new.tipo = 'regalo' then new.prezzo := null; end if;
  else
    if coalesce(current_setting('ti.visita', true), '') = '1' then return new; end if;
    new.id := old.id; new.user_id := old.user_id; new.impresa_id := old.impresa_id;
    new.nome_impresa := old.nome_impresa; new.email := old.email; new.created_at := old.created_at;
    new.visite := old.visite;
    if new.scade_il is distinct from old.scade_il then new.scade_il := current_date + 30; new.attivo := true; end if;
  end if;
  return new;
end $$;
drop trigger if exists materiali_annunci_prima on public.materiali_annunci;
create trigger materiali_annunci_prima before insert or update on public.materiali_annunci
  for each row execute function public.materiali_annunci_prima();

alter table public.materiali_annunci enable row level security;
drop policy if exists materiali_select on public.materiali_annunci;
create policy materiali_select on public.materiali_annunci for select to anon, authenticated
  using (attivo or user_id = auth.uid());
drop policy if exists materiali_insert on public.materiali_annunci;
create policy materiali_insert on public.materiali_annunci for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from imprese i where i.user_id = auth.uid()));
drop policy if exists materiali_update on public.materiali_annunci;
create policy materiali_update on public.materiali_annunci for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists materiali_delete on public.materiali_annunci;
create policy materiali_delete on public.materiali_annunci for delete to authenticated
  using (user_id = auth.uid());

-- le visite si contano senza dare a tutti il permesso di scrivere
create or replace function public.materiali_visita(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform set_config('ti.visita', '1', true);
  update materiali_annunci set visite = visite + 1 where id = p_id and attivo;
  perform set_config('ti.visita', '', true);
end $$;
grant execute on function public.materiali_visita(uuid) to anon, authenticated;

-- le foto: deposito pubblico, ognuno scrive solo nella sua cartella (la prima parte del percorso e' il suo id)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('compra-vendi', 'compra-vendi', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
drop policy if exists "compra-vendi scrive il proprio" on storage.objects;
create policy "compra-vendi scrive il proprio" on storage.objects for insert to authenticated
  with check (bucket_id = 'compra-vendi' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "compra-vendi cancella il proprio" on storage.objects;
create policy "compra-vendi cancella il proprio" on storage.objects for delete to authenticated
  using (bucket_id = 'compra-vendi' and (storage.foldername(name))[1] = auth.uid()::text);
-- per togliere una foto serve anche poterla leggere (aggiunta il 13 dic dopo il collaudo dal vivo)
drop policy if exists "compra-vendi legge il proprio" on storage.objects;
create policy "compra-vendi legge il proprio" on storage.objects for select to authenticated
  using (bucket_id = 'compra-vendi' and (storage.foldername(name))[1] = auth.uid()::text);
