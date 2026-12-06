-- 6 dic 2026 — L'INDIRIZZO DEL SITO ACCESO DI UN'IMPRESA (per il pulsante nella scheda pubblica)
-- Solo l'indirizzo, solo se il sito e' acceso. Stessa regola di indirizzoVero() in sito-host.js.
create or replace function public.sito_di_impresa(_id bigint) returns text
language sql stable security definer set search_path = public, pg_temp as $$
  select case
    when s.piano = 'star' and coalesce(btrim(s.dominio), '') <> '' then
      'https://'
      || case when array_length(string_to_array(lower(regexp_replace(regexp_replace(btrim(s.dominio), '^https?://', ''), '/.*$', '')), '.'), 1) = 2 then 'www.' else '' end
      || lower(regexp_replace(regexp_replace(btrim(s.dominio), '^https?://', ''), '/.*$', ''))
      || '/'
    else 'https://' || s.indirizzo || '.trovaimpresa.com/'
  end
  from public.siti_imprese s
  where s.impresa_id = _id and s.stato = 'attivo'
  limit 1;
$$;
grant execute on function public.sito_di_impresa(bigint) to anon, authenticated;
