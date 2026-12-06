-- 6 dic 2026 — ELENCO DEI SITI ACCESI (per sitemap-siti.xml, dal bordo di Netlify)
-- Solo cose gia' pubbliche: indirizzo, dominio, piano, data. Niente dati dell'impresa.
create or replace function public.sito_elenco() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'indirizzo', x.indirizzo, 'dominio', x.dominio, 'piano', x.piano, 'aggiornato', x.updated_at)
         order by x.updated_at desc), '[]'::jsonb)
    from (select indirizzo, dominio, piano, updated_at
            from public.siti_imprese where stato = 'attivo'
           order by updated_at desc limit 50000) x;
$$;
grant execute on function public.sito_elenco() to anon, authenticated;
