-- =====================================================================
-- 22 dic 2026 — L'ADESIVO PER IL CARTELLONE (js/adesivo-cantiere.js)
-- Chi lo scarica (profilo_uso.adesivi) e chi arriva dal codice
-- (visite_clienti, tipo 'codice'). Sicuro da rilanciare.
-- Gli account di prova (avviso_e_prova) non si contano nell'admin.
-- =====================================================================
alter table public.profilo_uso add column if not exists adesivi integer not null default 0;

alter table public.visite_clienti drop constraint if exists visite_clienti_tipo_check;
alter table public.visite_clienti add constraint visite_clienti_tipo_check
  check (tipo = any (array['scheda','ricerca','clic_guida','clic_banda','clic_app','codice']));

create or replace function public.profilo_segna(_che text)
returns void language plpgsql security definer set search_path = public, pg_catalog as $$
declare v_imp bigint;
begin
  if _che is null or _che not in ('aperta', 'pubblicata', 'adesivo') then return; end if;
  select id into v_imp from public.imprese where user_id = auth.uid() order by id limit 1;
  if v_imp is null then return; end if;
  insert into public.profilo_uso (impresa_id, aperture, pubblicate, adesivi)
  values (v_imp, (_che = 'aperta')::int, (_che = 'pubblicata')::int, (_che = 'adesivo')::int)
  on conflict (impresa_id, giorno) do update
    set aperture = profilo_uso.aperture + excluded.aperture,
        pubblicate = profilo_uso.pubblicate + excluded.pubblicate,
        adesivi = profilo_uso.adesivi + excluded.adesivi;
end $$;

-- quante persone sono arrivate dal codice di CHI CHIAMA (mai di altri)
create or replace function public.mio_codice()
returns bigint language sql stable security definer set search_path = public, pg_catalog as $$
  select count(distinct coalesce(v.sessione, v.id::text)) from public.visite_clienti v
   where v.tipo = 'codice'
     and v.impresa_id = (select i.id from public.imprese i where i.user_id = auth.uid() order by i.id limit 1)
$$;
revoke all on function public.mio_codice() from public, anon;
grant execute on function public.mio_codice() to authenticated;

create or replace function public.profilo_conta()
returns json language sql stable security definer set search_path = public, pg_catalog as $$
  with u as (select * from public.profilo_uso where not public.avviso_e_prova(impresa_id)),
  l as (select f.owner_id, btrim(coalesce(f.titolo, '')) = '' as senza
          from public.lavori_foto f
         where f.pubblico and exists (select 1 from public.imprese i where i.user_id = f.owner_id and not public.avviso_e_prova(i.id))),
  e as (select impresa_id, costo_usd from public.ai_richieste
         where azione = 'profilo-testo' and errore is null and not public.avviso_e_prova(impresa_id)),
  c as (select v.impresa_id, coalesce(v.sessione, v.id::text) as chi from public.visite_clienti v
         where v.tipo = 'codice' and exists (select 1 from public.imprese i where i.id = v.impresa_id and not public.avviso_e_prova(i.id)))
  select json_build_object(
    'aperte',       (select count(distinct impresa_id) from u where aperture > 0),
    'pubblicate',   (select count(distinct impresa_id) from u where pubblicate > 0),
    'lavori',       (select count(*) from l),
    'senza_titolo', (select count(*) from l where senza),
    'testi',        (select count(*) from e),
    'imprese_emilia', (select count(distinct impresa_id) from e),
    'costo_usd',    (select coalesce(sum(costo_usd), 0) from e),
    'adesivo_imprese',  (select count(distinct impresa_id) from u where adesivi > 0),
    'adesivo_scarichi', (select coalesce(sum(adesivi), 0) from u),
    'codice_persone',   (select count(distinct chi) from c),
    'codice_imprese',   (select count(distinct impresa_id) from c))
$$;
revoke all on function public.profilo_conta() from public, anon, authenticated;
grant execute on function public.profilo_conta() to service_role;
