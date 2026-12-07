-- 7 dic 2026 — SITO STAR, FUNZIONE 5 «il sito come lo vuoi tu»
-- 1) due caselle nuove in siti_imprese:
--    offerte   = [{u: url immagine, t: titolo}]          (massimo 4, js/sito-web-comune.js SITO_OFFERTE_MAX)
--    documenti = [{u: url pdf, n: nome sul sito, kb: peso}] (massimo 5, SITO_DOC_MAX)
-- 2) la cartella «sito-documenti» per i PDF (quella delle foto accetta solo immagini)
-- 3) sito_pubblico() passa anche offerte e documenti
-- Il colore scelto a mano (colore = 'mio') e la forma dei riquadri stanno in aspetto: niente da fare qui.

alter table public.siti_imprese
  add column if not exists offerte   jsonb not null default '[]'::jsonb,
  add column if not exists documenti jsonb not null default '[]'::jsonb;

alter table public.siti_imprese drop constraint if exists siti_offerte_max;
alter table public.siti_imprese add constraint siti_offerte_max
  check (jsonb_typeof(offerte) = 'array' and jsonb_array_length(offerte) <= 4);
alter table public.siti_imprese drop constraint if exists siti_documenti_max;
alter table public.siti_imprese add constraint siti_documenti_max
  check (jsonb_typeof(documenti) = 'array' and jsonb_array_length(documenti) <= 5);

-- la cartella dei PDF: pubblica in lettura, solo PDF, 10 MB
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sito-documenti', 'sito-documenti', true, 10485760, array['application/pdf'])
on conflict (id) do update set public = true, file_size_limit = 10485760, allowed_mime_types = array['application/pdf'];

-- scrive e cancella solo il padrone, nella cartella col numero della SUA impresa (come foto-lavori)
drop policy if exists sito_documenti_owner_insert on storage.objects;
create policy sito_documenti_owner_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'sito-documenti' and exists (
    select 1 from public.imprese im where im.user_id = auth.uid() and im.id::text = (storage.foldername(objects.name))[1]));
drop policy if exists sito_documenti_owner_delete on storage.objects;
create policy sito_documenti_owner_delete on storage.objects for delete to authenticated
  using (bucket_id = 'sito-documenti' and exists (
    select 1 from public.imprese im where im.user_id = auth.uid() and im.id::text = (storage.foldername(objects.name))[1]));
drop policy if exists sito_documenti_public_read on storage.objects;
create policy sito_documenti_public_read on storage.objects for select
  using (bucket_id = 'sito-documenti');

create or replace function public.sito_pubblico(_indirizzo text)
 returns jsonb
 language sql
 stable security definer
 set search_path to 'public', 'pg_temp'
as $function$
  with s as (
    select * from public.siti_imprese
     where (indirizzo = lower(_indirizzo) or lower(dominio) = lower(_indirizzo))
       and (stato = 'attivo' or user_id = auth.uid())
     limit 1
  ), i as (
    select im.* from public.imprese im join s on s.impresa_id = im.id
  )
  select case when not exists (select 1 from s) then null else jsonb_build_object(
    'sito', (select jsonb_build_object(
               'piano', s.piano, 'indirizzo', s.indirizzo, 'dominio', s.dominio, 'frase', s.frase,
               'lavori', s.lavori, 'colore', s.colore, 'foto', s.foto, 'contatti', s.contatti,
               'chi_siamo', s.chi_siamo, 'facebook', s.facebook, 'instagram', s.instagram,
               'stato', s.stato, 'logo', s.logo, 'aspetto', s.aspetto, 'pagine', s.pagine,
               'offerte', s.offerte, 'documenti', s.documenti) from s),
    'impresa', (select jsonb_build_object(
               'id', i.id, 'nome', coalesce(nullif(i.nome_attivita,''), i.nome), 'tipo', i.tipo,
               'citta', i.citta, 'provincia', i.provincia, 'indirizzo', i.indirizzo,
               'telefono', i.telefono, 'whatsapp', i.whatsapp, 'email', i.email,
               'logo_url', i.logo_url, 'copertina', i.foto_copertina_url,
               'descrizione', i.descrizione, 'anno_fondazione', i.anno_fondazione,
               'anni_esperienza', i.anni_esperienza, 'dipendenti', i.dipendenti,
               'mestiere', i.mestiere, 'mestieri', i.mestieri, 'zone', i.zone, 'orari', i.orari,
               'valutazione', coalesce(i.valutazione_media, i.rating), 'num_recensioni', i.num_recensioni,
               'sopralluogo_gratuito', i.sopralluogo_gratuito, 'risponde_24h', i.risponde_24h,
               'preventivo_online', i.preventivo_online) from i),
    'foto_lavori', coalesce((select jsonb_agg(f.foto order by f.ordine desc nulls last, f.created_at desc)
               from (select lf.* from public.lavori_foto lf join s on lf.owner_id = s.user_id
                      where lf.pubblico = true order by lf.ordine desc nulls last, lf.created_at desc limit 24) f), '[]'::jsonb),
    'recensioni', coalesce((select jsonb_agg(jsonb_build_object('nome', r.nome_cliente, 'testo', r.testo,
               'stelle', r.stelle, 'quando', r.created_at) order by r.created_at desc)
               from (select fc.* from public.feedback_clienti fc join i on fc.impresa_id = i.id
                      where fc.confermata = true and coalesce(fc.testo,'') <> ''
                      order by fc.verificata desc, fc.created_at desc limit 6) r), '[]'::jsonb)
  ) end;
$function$;
