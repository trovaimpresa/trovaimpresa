-- 6 dic 2026 sera — sitemap-siti.xml: SOLO i siti Base (nome.trovaimpresa.com)
-- Google (Search Console, proprieta' «trovaimpresa.com») dava «URL non consentito»:
-- una sitemap di trovaimpresa.com non puo' elencare indirizzi di un altro dominio
-- (es. www.admintrovaimpresa.it). Gli Star con dominio proprio hanno gia' la loro
-- sitemap.xml, inviata dalla loro proprieta' (guida docs/guida-google-siti-imprese.md, parte A).
-- Finche' non c'e' nessun Base l'elenco e' vuoto: normale.
create or replace function public.sito_elenco() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'indirizzo', x.indirizzo, 'dominio', x.dominio, 'piano', x.piano, 'aggiornato', x.updated_at)
         order by x.updated_at desc), '[]'::jsonb)
    from (select indirizzo, dominio, piano, updated_at
            from public.siti_imprese
           where stato = 'attivo' and piano <> 'star'
           order by updated_at desc limit 50000) x;
$$;
grant execute on function public.sito_elenco() to anon, authenticated;
