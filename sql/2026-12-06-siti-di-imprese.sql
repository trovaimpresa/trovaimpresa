-- 6 dic 2026 — I SITI ACCESI DI PIU' IMPRESE IN UNA VOLTA (per le pagine città e mestiere+città)
-- js/pagine-citta.js manda gli id delle schede della pagina e mette «Visita il sito web»
-- sotto quelle col Sito Base/Star acceso. Stessa regola di sito_di_impresa().
create or replace function public.siti_di_imprese(_ids bigint[]) returns table(id bigint, url text)
language sql stable security definer set search_path = public, pg_temp as $$
  select x.id, public.sito_di_impresa(x.id)
  from (select distinct unnest(_ids[1:200]) as id) x
  where public.sito_di_impresa(x.id) is not null;
$$;
grant execute on function public.siti_di_imprese(bigint[]) to anon, authenticated;
