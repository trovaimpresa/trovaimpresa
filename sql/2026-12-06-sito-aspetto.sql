-- 6 dic 2026 — SITO WEB DELLE IMPRESE: «aspetto» (gradino 1 del potenziamento questionario)
-- Una colonna sola per le scelte di grafica: oggi { "carattere": "moderno|robusto|classico|amichevole" },
-- domani testata, sezioni, ordine... I siti gia' fatti hanno {} e restano identici (scrittura Moderna).
-- I colori restano nella colonna «colore» (6 chiavi vecchie + 10 nuove in js/sito-web-comune.js).

alter table public.siti_imprese
  add column if not exists aspetto jsonb not null default '{}'::jsonb;

alter table public.siti_imprese drop constraint if exists siti_imprese_aspetto_ok;
alter table public.siti_imprese add constraint siti_imprese_aspetto_ok
  check (jsonb_typeof(aspetto) = 'object' and length(aspetto::text) <= 4000);

-- sito_pubblico: come prima + 'aspetto'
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
  )
  select case when not exists (select 1 from s) then null else jsonb_build_object(
    'sito', (select jsonb_build_object(
               'piano', s.piano, 'indirizzo', s.indirizzo, 'dominio', s.dominio, 'frase', s.frase,
               'lavori', s.lavori, 'colore', s.colore, 'foto', s.foto, 'contatti', s.contatti,
               'chi_siamo', s.chi_siamo, 'facebook', s.facebook, 'instagram', s.instagram,
               'stato', s.stato, 'logo', s.logo, 'aspetto', s.aspetto) from s),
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
