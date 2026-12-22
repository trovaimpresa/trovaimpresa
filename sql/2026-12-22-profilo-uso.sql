-- =====================================================================
-- 22 dic 2026 — «CREA IL TUO PROFILO»: quante imprese aprono la pagina,
-- quante pubblicano, quanti lavori restano senza titolo.
-- Sicuro da rilanciare. Si legge solo dal pannello admin (service_role).
-- Gli account di prova (avviso_e_prova) non si contano.
-- =====================================================================
create table if not exists public.profilo_uso (
  impresa_id bigint not null references public.imprese(id) on delete cascade,
  giorno     date   not null default (now() at time zone 'Europe/Rome')::date,
  aperture   integer not null default 0,
  pubblicate integer not null default 0,
  primary key (impresa_id, giorno)
);
alter table public.profilo_uso enable row level security;
revoke all on public.profilo_uso from anon, authenticated;

-- la chiama js/crea-profilo.js: l'impresa si ricava dall'accesso, mai dal browser
create or replace function public.profilo_segna(_che text)
returns void language plpgsql security definer set search_path = public, pg_catalog as $$
declare v_imp bigint;
begin
  if _che not in ('aperta', 'pubblicata') then return; end if;
  select id into v_imp from public.imprese where user_id = auth.uid() order by id limit 1;
  if v_imp is null then return; end if;
  insert into public.profilo_uso (impresa_id, aperture, pubblicate)
  values (v_imp, (_che = 'aperta')::int, (_che = 'pubblicata')::int)
  on conflict (impresa_id, giorno) do update
    set aperture = profilo_uso.aperture + excluded.aperture,
        pubblicate = profilo_uso.pubblicate + excluded.pubblicate;
end $$;
revoke all on function public.profilo_segna(text) from public, anon;
grant execute on function public.profilo_segna(text) to authenticated;

-- i numeri per l'admin, in una riga sola
create or replace function public.profilo_conta()
returns json language sql stable security definer set search_path = public, pg_catalog as $$
  with u as (select * from public.profilo_uso where not public.avviso_e_prova(impresa_id)),
  l as (select f.owner_id, btrim(coalesce(f.titolo, '')) = '' as senza
          from public.lavori_foto f
         where f.pubblico and exists (select 1 from public.imprese i where i.user_id = f.owner_id and not public.avviso_e_prova(i.id))),
  e as (select impresa_id, costo_usd from public.ai_richieste
         where azione = 'profilo-testo' and errore is null and not public.avviso_e_prova(impresa_id))
  select json_build_object(
    'aperte',       (select count(distinct impresa_id) from u where aperture > 0),
    'pubblicate',   (select count(distinct impresa_id) from u where pubblicate > 0),
    'lavori',       (select count(*) from l),
    'senza_titolo', (select count(*) from l where senza),
    'testi',        (select count(*) from e),
    'imprese_emilia', (select count(distinct impresa_id) from e),
    'costo_usd',    (select coalesce(sum(costo_usd), 0) from e))
$$;
revoke all on function public.profilo_conta() from public, anon, authenticated;
grant execute on function public.profilo_conta() to service_role;
