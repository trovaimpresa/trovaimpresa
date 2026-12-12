-- 12 dic 2026 — Sito Star: il titolo delle foto sotto «I nostri lavori».
-- sito_pubblico() manda anche 'foto_titoli' = { indirizzo della foto : titolo }
-- preso dalla Galleria (lavori_foto.titolo) dell'impresa padrona del sito.
-- Tutto il resto della funzione e' IDENTICO a quello online il 12 dic 2026.
CREATE OR REPLACE FUNCTION public.sito_pubblico(_indirizzo text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with s as (
    select * from public.siti_imprese
     where (indirizzo = lower(_indirizzo) or lower(dominio) = lower(_indirizzo))
       and (stato = 'attivo' or user_id = auth.uid())
     limit 1
  ), i as (
    select im.* from public.imprese im join s on s.impresa_id = im.id
  ), scelte as (
    select distinct (e.value->>'r')::bigint as id
      from s, jsonb_each(case when jsonb_typeof(s.pagine) = 'object' then s.pagine else '{}'::jsonb end) e
     where jsonb_typeof(e.value) = 'object' and jsonb_typeof(e.value->'r') = 'number'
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
    'foto_titoli', coalesce((select jsonb_object_agg(t.foto, t.titolo)
               from (select distinct on (lf.foto) lf.foto, left(btrim(lf.titolo), 80) as titolo
                       from public.lavori_foto lf join s on lf.owner_id = s.user_id
                      where coalesce(btrim(lf.titolo), '') <> '' and lf.foto is not null
                      order by lf.foto, lf.created_at desc limit 300) t), '{}'::jsonb),
    'recensioni', coalesce((select jsonb_agg(jsonb_build_object('nome', r.nome_cliente, 'testo', r.testo,
               'stelle', r.stelle, 'quando', r.created_at) order by r.created_at desc)
               from (select fc.* from public.feedback_clienti fc join i on fc.impresa_id = i.id
                      where fc.confermata = true and coalesce(fc.testo,'') <> ''
                      order by fc.verificata desc, fc.created_at desc limit 6) r), '[]'::jsonb),
    'recensioni_scelte', coalesce((select jsonb_object_agg(fc.id::text, jsonb_build_object(
               'nome', fc.nome_cliente, 'testo', fc.testo, 'stelle', fc.stelle,
               'quando', fc.created_at, 'verificata', fc.verificata))
               from public.feedback_clienti fc
               join i on fc.impresa_id = i.id
               join scelte sc on sc.id = fc.id
              where fc.confermata = true and coalesce(fc.testo,'') <> ''), '{}'::jsonb)
  ) end;
$function$;
