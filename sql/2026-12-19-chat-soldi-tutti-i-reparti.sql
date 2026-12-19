-- =====================================================================
-- 19 dic 2026 — I SOLDI DI TUTTI I REPARTI INSIEME, PER EMILIA
--
-- «Quanto ho incassato in tutto?» «Quanto mi devono in tutto?»
--
-- ⛔ CAMBIA UNA SCELTA VECCHIA (29 ago 2026: «la chat vede SOLO il reparto
--    aperto», STORIA-2026.md cap. 3 e testa di chat-gestionale.mjs).
--    Deciso da Alex il 19 dic 2026: per i SOLDI Emilia puo' sommare tutti
--    i reparti dell'iscritto. Gli altri attrezzi restano sul reparto aperto.
--
-- ⛔ NIENTE FORMULA NUOVA: per ogni reparto si chiama chat_soldi(reparto),
--    la stessa di «soldi del reparto», e si sommano i suoi numeri.
--    Cosi' la somma di tutti = la somma di quello che Emilia dice reparto
--    per reparto, al centesimo.
-- ⛔ CHI CHIEDE = auth.uid(): si prendono SOLO i reparti con user_id = lui
--    (fuori dal Cestino). Nessun parametro arriva dal browser.
--    Va chiamata col client dell'ISCRITTO (col service role auth.uid() e'
--    vuoto e risponde errore).
-- Banco: node tools/banco-soldi-tutti.mjs → /tmp/banco-soldi-tutti.sql
--        su Supabase (deve dire BANCO OK; annulla sempre tutto).
-- =====================================================================
create or replace function public.chat_soldi_tutti()
returns json
language plpgsql
security definer
set search_path to 'public', 'auth', 'pg_catalog'
as $function$
declare
  v_chi uuid  := auth.uid();
  v_rep jsonb := '[]'::jsonb;
  v_tot jsonb := '{}'::jsonb;
  v_n   int   := 0;
  m     record;
  r     jsonb;
  k     text;
  f     text;
  v     numeric;
begin
  if v_chi is null then
    return json_build_object('errore', 'manca chi chiede');
  end if;

  for m in select g.id, g.nome
             from public.gest_mestieri g
            where g.user_id = v_chi and g.eliminato_il is null
            order by g.ordine nulls last, g.created_at
  loop
    r := public.chat_soldi(m.id)::jsonb;
    if r is null or r ? 'errore' then continue; end if;
    v_n   := v_n + 1;
    v_rep := v_rep || jsonb_build_array(jsonb_build_object('reparto', m.nome) || r);
    for k in select jsonb_object_keys(r) loop
      if jsonb_typeof(r->k) <> 'object' then continue; end if;
      if v_tot->k is null then v_tot := v_tot || jsonb_build_object(k, '{}'::jsonb); end if;
      for f in select jsonb_object_keys(r->k) loop
        v := coalesce((v_tot->k->>f)::numeric, 0) + coalesce((r->k->>f)::numeric, 0);
        v_tot := jsonb_set(v_tot, array[k, f],
                   case when f in ('quante','quanti') then to_jsonb(v::bigint) else to_jsonb(round(v, 2)) end, true);
      end loop;
    end loop;
  end loop;

  return json_build_object(
    'reparti_contati', v_n,
    'tutti_i_reparti_insieme', v_tot,
    'reparto_per_reparto', v_rep);
end
$function$;

revoke all on function public.chat_soldi_tutti() from public, anon;
grant execute on function public.chat_soldi_tutti() to authenticated, service_role;
