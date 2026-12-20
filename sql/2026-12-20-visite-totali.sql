-- 20 dic 2026: il numero delle persone passate dal sito, per la pagina /iscriviti.
-- Stesso conto di admin_clienti_cercano ('entrati'): sessioni diverse in visite_sito.
-- Torna SOLO un numero: nessuna riga, nessun dato delle visite esce da qui.
create or replace function public.visite_totali()
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select count(distinct sessione) from visite_sito;
$$;
revoke all on function public.visite_totali() from public;
grant execute on function public.visite_totali() to anon, authenticated;
