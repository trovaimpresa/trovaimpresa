-- =====================================================================
-- «FOTO E PDF» dentro «La mia casa» — 26 dicembre 2026 (anteprima approvata da Alex)
--  · deposito PRIVATO `casa-cliente`: <id del cliente>/<codice>.jpg|.pdf  (+ <codice>-m.jpg = la foto piccola)
--  · `cliente_file`  una riga per file; dal browser chiusa, solo funzioni cliente_file_*
-- Il giro: prepara (conta quanti e quanto pesano) → il browser carica → fatto (guarda il peso VERO).
-- ⛔ Nel deposito si carica solo un nome che «prepara» ha dato a QUEL cliente: niente nomi inventati.
-- ⛔ Le righe di storage.objects non si cancellano da SQL (resterebbe il file): si passa dal deposito.
--    Per questo «togli» rifiuta se il file c'e' ancora, e chi resta orfano lo pulisce casa-avvisi.js.
-- ⛔ Mai documenti d'identita'. Limiti: 100 file, 100 MB in tutto, 10 MB a file.
-- Va lanciato DOPO sql/2026-12-26-cliente-casa.sql. Si puo' rilanciare senza danni.
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('casa-cliente', 'casa-cliente', false, 10485760, array['image/jpeg','application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 10485760, allowed_mime_types = array['image/jpeg','application/pdf'];

create table if not exists public.cliente_file (
  id       bigint generated always as identity primary key,
  user_id  uuid not null references public.clienti(user_id) on delete cascade,
  nome     text not null check (length(nome) between 2 and 80),
  posto    text not null check (posto in ('caldaia','elettrodomestici','stanze','fatture','garanzie','altro')),
  tipo     text not null check (tipo in ('foto','pdf')),
  via      text not null unique,
  mini     text unique,
  peso     bigint not null default 0 check (peso >= 0),
  pronto   boolean not null default false,
  creato_il timestamptz not null default clock_timestamp()
);
create index if not exists cliente_file_miei on public.cliente_file (user_id, creato_il desc);
alter table public.cliente_file enable row level security;
revoke all on public.cliente_file from anon, authenticated;
grant select, insert, update, delete on public.cliente_file to service_role;

-- quanto pesa DAVVERO la cartella di un cliente (lo dice il deposito, non il browser)
create or replace function public._casa_file_peso(_uid uuid) returns bigint
language sql stable security definer set search_path to 'public','storage','pg_catalog' as $$
  select coalesce(sum((o.metadata->>'size')::bigint),0)::bigint from storage.objects o
  where o.bucket_id = 'casa-cliente' and o.name like _uid::text || '/%'
$$;
create or replace function public._casa_file_nome(_t text) returns text
language plpgsql immutable set search_path to 'pg_catalog' as $$
declare t text := left(btrim(regexp_replace(coalesce(_t,''), '\s+', ' ', 'g')), 80);
begin
  if length(t) < 2 then raise exception 'Scrivi come si chiama.' using errcode = 'P0001'; end if;
  if regexp_replace(lower(t), '[_.-]+', ' ', 'g') ~ '(carta d.? ?identit|passaporto|patente|tessera sanitaria|codice fiscale|permesso di soggiorno)' then
    raise exception 'I documenti d''identità qui no: carta d''identità, patente e tessera sanitaria tienili tu.' using errcode = 'P0001'; end if;
  return t;
end $$;

create or replace function public.cliente_file_leggi() returns jsonb
language sql stable security definer set search_path to 'public','pg_catalog' as $$
  select jsonb_build_object('max_quanti', 100, 'quanti', (select count(*) from public.cliente_file where user_id = auth.uid() and pronto),
    'file', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'nome', f.nome, 'posto', f.posto, 'tipo', f.tipo, 'via', f.via, 'mini', f.mini,
        'peso', f.peso, 'quando', f.creato_il) order by f.creato_il desc, f.id desc)
      from public.cliente_file f where f.user_id = auth.uid() and f.pronto), '[]'::jsonb))
$$;

create or replace function public.cliente_file_prepara(_nome text, _posto text, _tipo text, _peso bigint) returns jsonb
language plpgsql security definer set search_path to 'public','pg_catalog' as $$
declare u uuid := auth.uid(); k text; r public.cliente_file; t text;
begin
  perform 1 from public.clienti where user_id = u for update;   -- due telefoni insieme non superano il limite
  if not found then return null; end if;
  t := public._casa_file_nome(_nome);
  if _posto is null or _posto not in ('caldaia','elettrodomestici','stanze','fatture','garanzie','altro') then
    raise exception 'Scegli dove metterlo.' using errcode = 'P0001'; end if;
  if _tipo is null or _tipo not in ('foto','pdf') then raise exception 'Solo foto e PDF.' using errcode = 'P0001'; end if;
  if _peso is null or _peso < 1 or _peso > 10485760 then raise exception 'Pesa troppo: al massimo 10 MB.' using errcode = 'P0001'; end if;
  if (select count(*) from public.cliente_file where user_id = u) >= 100 then
    raise exception 'Puoi tenere 100 file. Per aggiungerne, elimina quelli che non servono.' using errcode = 'P0001'; end if;
  if (select count(*) from public.cliente_file where user_id = u and not pronto and creato_il > now() - interval '1 hour') >= 10 then
    raise exception 'Troppi caricamenti a metà. Riprova fra un''ora.' using errcode = 'P0001'; end if;
  if public._casa_file_peso(u) + _peso > 104857600 then
    raise exception 'Lo spazio è pieno (100 MB). Elimina qualcosa e riprova.' using errcode = 'P0001'; end if;
  k := u::text || '/' || gen_random_uuid()::text;
  insert into public.cliente_file (user_id, nome, posto, tipo, via, mini, peso)
  values (u, t, _posto, _tipo, k || case when _tipo = 'pdf' then '.pdf' else '.jpg' end, case when _tipo = 'foto' then k || '-m.jpg' end, _peso) returning * into r;
  return jsonb_build_object('id', r.id, 'via', r.via, 'mini', r.mini);
end $$;

create or replace function public.cliente_file_fatto(_id bigint) returns boolean
language plpgsql security definer set search_path to 'public','storage','pg_catalog' as $$
declare f public.cliente_file; n int; p bigint;
begin
  select * into f from public.cliente_file where id = _id and user_id = auth.uid() for update;
  if f.id is null then return false; end if;
  select count(*), coalesce(sum((o.metadata->>'size')::bigint),0) into n, p from storage.objects o
    where o.bucket_id = 'casa-cliente' and o.name in (f.via, coalesce(f.mini, f.via));
  if n < (case when f.mini is null then 1 else 2 end) then return false; end if;
  if public._casa_file_peso(f.user_id) > 104857600 then
    raise exception 'Lo spazio è pieno (100 MB). Elimina qualcosa e riprova.' using errcode = 'P0001'; end if;
  update public.cliente_file set pronto = true, peso = p where id = f.id;
  return true;
end $$;

create or replace function public.cliente_file_cambia(_id bigint, _nome text, _posto text) returns boolean
language plpgsql security definer set search_path to 'public','pg_catalog' as $$
begin
  if _posto is null or _posto not in ('caldaia','elettrodomestici','stanze','fatture','garanzie','altro') then
    raise exception 'Scegli dove metterlo.' using errcode = 'P0001'; end if;
  update public.cliente_file set nome = public._casa_file_nome(_nome), posto = _posto where id = _id and user_id = auth.uid() and pronto;
  return found;
end $$;

create or replace function public.cliente_file_togli(_id bigint) returns boolean
language plpgsql security definer set search_path to 'public','storage','pg_catalog' as $$
begin
  delete from public.cliente_file f where f.id = _id and f.user_id = auth.uid()
    and not exists (select 1 from storage.objects o where o.bucket_id = 'casa-cliente' and o.name in (f.via, coalesce(f.mini, f.via)));
  return found;
end $$;

-- ---------- il deposito: ognuno la SUA cartella ----------
create or replace function public._casa_file_atteso(_via text) returns boolean
language sql stable security definer set search_path to 'public','pg_catalog' as $$
  select exists (select 1 from public.cliente_file where user_id = auth.uid() and not pronto and (via = _via or mini = _via))
$$;
drop policy if exists casa_cliente_vede on storage.objects;
create policy casa_cliente_vede on storage.objects for select to authenticated
  using (bucket_id = 'casa-cliente' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists casa_cliente_mette on storage.objects;
create policy casa_cliente_mette on storage.objects for insert to authenticated
  with check (bucket_id = 'casa-cliente' and (storage.foldername(name))[1] = (select auth.uid())::text and public._casa_file_atteso(name));
drop policy if exists casa_cliente_toglie on storage.objects;
create policy casa_cliente_toglie on storage.objects for delete to authenticated
  using (bucket_id = 'casa-cliente' and (storage.foldername(name))[1] = (select auth.uid())::text);
-- niente UPDATE: un file caricato non si sostituisce

-- ---------- le pulizie: le fa SOLO il server (netlify/functions/casa-avvisi.js) ----------
-- file senza riga (account eliminato da un'altra parte) o caricati a meta', vecchi di un giorno
create or replace function public.casa_file_orfani(_quanti int default 200) returns jsonb
language sql stable security definer set search_path to 'public','storage','pg_catalog' as $$
  select coalesce(jsonb_agg(name), '[]'::jsonb) from (select o.name from storage.objects o
    where o.bucket_id = 'casa-cliente' and o.created_at < now() - interval '1 day'
      and not exists (select 1 from public.cliente_file f where f.pronto and (f.via = o.name or f.mini = o.name))
    order by o.created_at limit greatest(1, least(_quanti, 1000))) x
$$;
create or replace function public.casa_file_mezzi_togli() returns int
language sql security definer set search_path to 'public','storage','pg_catalog' as $$
  with t as (delete from public.cliente_file f where not f.pronto and f.creato_il < now() - interval '1 day'
    and not exists (select 1 from storage.objects o where o.bucket_id = 'casa-cliente' and o.name in (f.via, coalesce(f.mini, f.via))) returning 1)
  select count(*)::int from t
$$;

revoke all on function public._casa_file_peso(uuid), public._casa_file_nome(text), public.casa_file_orfani(int), public.casa_file_mezzi_togli() from public, anon, authenticated;
grant execute on function public.casa_file_orfani(int), public.casa_file_mezzi_togli() to service_role;
revoke all on function public._casa_file_atteso(text), public.cliente_file_leggi(), public.cliente_file_prepara(text,text,text,bigint), public.cliente_file_fatto(bigint),
  public.cliente_file_cambia(bigint,text,text), public.cliente_file_togli(bigint) from public, anon;
grant execute on function public._casa_file_atteso(text), public.cliente_file_leggi(), public.cliente_file_prepara(text,text,text,bigint), public.cliente_file_fatto(bigint),
  public.cliente_file_cambia(bigint,text,text), public.cliente_file_togli(bigint) to authenticated;
