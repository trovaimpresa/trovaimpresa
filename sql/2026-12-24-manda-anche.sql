-- 24 dic 2026 — «MANDA ANCHE A QUESTA»: il cliente manda la stessa richiesta ad altre imprese
-- mandata_da = id della PRIMA richiesta (stessa tabella). La scrive solo il server (richiesta-manda-anche.js).
alter table public.preventivi add column if not exists mandata_da bigint;
alter table public.incarichi_richieste add column if not exists mandata_da uuid;
-- una volta sola per impresa, anche se il cliente tocca due volte
create unique index if not exists preventivi_mandata_una_uq on public.preventivi(mandata_da, impresa_id) where mandata_da is not null;
create unique index if not exists incarichi_mandata_una_uq on public.incarichi_richieste(mandata_da, professionista_id) where mandata_da is not null;
-- Chi entra dal browser non puo' collegarsi alla richiesta di un altro, ne' cambiare
-- il codice segreto del cliente (con quello si apre la sua pagina).
create or replace function public.richiesta_proteggi_codici() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user in ('anon','authenticated') then
    if tg_op = 'INSERT' then new.mandata_da := null;
    else new.mandata_da := old.mandata_da; new.token_cliente := old.token_cliente; end if;
  end if;
  return new;
end $$;
drop trigger if exists proteggi_codici on public.preventivi;
create trigger proteggi_codici before insert or update on public.preventivi for each row execute function public.richiesta_proteggi_codici();
drop trigger if exists proteggi_codici on public.incarichi_richieste;
create trigger proteggi_codici before insert or update on public.incarichi_richieste for each row execute function public.richiesta_proteggi_codici();
