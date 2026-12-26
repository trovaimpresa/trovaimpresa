-- 26 dic 2026 — «COSA FAI»: marche e lavori particolari (passo 2 di «chi lo sa fare»).
-- imprese.sa_fare = { "marche": { "caldaie": ["Vaillant"], "clima": ["*"] }, "lavori": ["Muri a sassi"] }
-- '*' = tutte le marche. Liste e chiavi: js/sa-fare.js. Solo aggiunte: niente di vecchio cambia.
alter table public.imprese add column if not exists sa_fare jsonb;

alter table public.imprese drop constraint if exists imprese_sa_fare_forma;
alter table public.imprese add constraint imprese_sa_fare_forma check (
  sa_fare is null or (jsonb_typeof(sa_fare) = 'object' and pg_column_size(sa_fare) <= 12000));

-- niente link, come negli altri testi delle imprese
drop trigger if exists blocca_link_sa_fare on public.imprese;
create trigger blocca_link_sa_fare before insert or update of sa_fare on public.imprese
  for each row execute function public.blocca_link('sa_fare');

-- la vista pubblica: stessa di prima, con sa_fare in fondo (scheda_impresa la prende da qui)
do $$
declare v text;
begin
  v := rtrim(btrim(pg_get_viewdef('public.imprese_pubbliche'::regclass)), ';');
  if v !~ '\msa_fare\M' then
    if v !~ 'profilo_completo\(id\) AS profilo_completo\s+FROM imprese i' then raise exception 'vista cambiata: guardarla a mano'; end if;
    v := regexp_replace(v, '(profilo_completo\(id\) AS profilo_completo)(\s+FROM imprese i)', '\1, sa_fare\2');
    execute 'create or replace view public.imprese_pubbliche as ' || v;
  end if;
end $$;

notify pgrst, 'reload schema';
