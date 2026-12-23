-- 23 dic 2026 — Studio Web: recensioni vere nella prima pagina dei siti.
-- La colonna feedback_clienti.stelle e' sempre vuota (il voto sta in 4 colonne): il sito
-- scriveva «0,0 su 5». Qui il voto di una recensione = media dei 4 voti (come sitoVoto in
-- js/sito-web-comune.js). In piu': risposta dell'impresa, mese del lavoro e recensioni_tot
-- (quante e che media su TUTTE le confermate, non solo le 6 mandate).
-- Cambia SOLO questi pezzi della funzione che c'e' gia': se uno non si trova, si ferma.
do $do$
declare d text; n text;
begin
  select pg_get_functiondef('public.sito_pubblico(text)'::regprocedure) into d;
  if position('recensioni_tot' in d) > 0 then raise notice 'gia'' fatto'; return; end if;

  n := replace(d, $a$'stelle', r.stelle, 'quando', r.created_at)$a$,
    $b$'stelle', (select round(avg(z), 1) from unnest(array[nullif(r.stelle_qualita,0), nullif(r.stelle_puntualita,0), nullif(r.stelle_prezzo,0), nullif(r.stelle_professionalita,0)]) z), 'quando', r.created_at,
               'lavoro', case when r.mese_lavoro is not null and r.anno_lavoro is not null then r.mese_lavoro || ' ' || r.anno_lavoro end,
               'risposta', nullif(btrim(r.risposta_impresa), ''))$b$);
  if n = d then raise exception 'pezzo 1 non trovato'; end if; d := n;

  n := replace(d, $a$'stelle', fc.stelle,$a$, $b$'stelle', (select round(avg(z), 1) from unnest(array[nullif(fc.stelle_qualita,0), nullif(fc.stelle_puntualita,0), nullif(fc.stelle_prezzo,0), nullif(fc.stelle_professionalita,0)]) z),$b$);
  if n = d then raise exception 'pezzo 2 non trovato'; end if; d := n;

  n := replace(d, $a$    'recensioni_scelte', $a$,
    $b$    'recensioni_tot', (select jsonb_build_object('n', count(*), 'media', round(avg((select round(avg(z), 1) from unnest(array[nullif(fc.stelle_qualita,0), nullif(fc.stelle_puntualita,0), nullif(fc.stelle_prezzo,0), nullif(fc.stelle_professionalita,0)]) z)), 1))
               from public.feedback_clienti fc join i on fc.impresa_id = i.id where fc.confermata = true),
    'recensioni_scelte', $b$);
  if n = d then raise exception 'pezzo 3 non trovato'; end if; d := n;
  execute d;
end $do$;
