-- 25 dic 2026 — EMILIA, «quanti soldi entrano nei prossimi 30 giorni»
-- chat_liquidita contava la fattura INTERA anche quando il cliente aveva gia'
-- dato un acconto (3.300 invece di 2.300). Ora conta quello che RESTA
-- (colonna «resto» di gest_fatture_totali, tolto l'acconto e la ritenuta).
-- Una fattura coperta tutta dagli acconti (resto 0) non si conta piu'.
-- Si cambia la funzione che c'e', senza riscriverla a mano. Si puo' rilanciare.
do $$
declare d text; n text;
begin
  select pg_get_functiondef('public.chat_liquidita(uuid)'::regprocedure) into d;
  if position('t.resto as totale' in d) > 0 then return; end if;
  n := replace(d, 'as scad, t.totale', 'as scad, t.resto as totale');
  n := replace(n, 'and f.data is not null', 'and f.data is not null and t.resto <> 0');
  if position('t.resto as totale' in n) = 0 or position('t.resto <> 0' in n) = 0 then
    raise exception 'chat_liquidita: non trovo il punto, non cambio niente';
  end if;
  execute n;
end $$;
