-- ============================================================
-- MEZZI NELL'APP DELL'OPERAIO, SECONDA PARTE — 22 dicembre 2026
-- Foto del mezzo, foto e «pulito» al rientro, giro segnato dopo,
-- pieno dall'app, spese di meccanico / gommista / pulizia.
-- Solo aggiunte: nessun dato esistente cambia.
-- File: gestionale-foto, <impresa>/mezzi/<mezzo>/scheda/…  (la foto del
--       mezzo, la mette il titolare) e <impresa>/mezzi/<mezzo>/<operatore>/…
--       (le foto dell'operaio: le vede lui e il titolare).
-- ⛔ L'operaio passa SOLO dalle funzioni: non scrive le tabelle.
-- ============================================================
alter table public.gest_mezzi add column if not exists foto_path text;
alter table public.gest_mezzi_uscite add column if not exists pulito boolean;
alter table public.gest_mezzi_uscite add column if not exists foto text[];
alter table public.gest_mezzi_uscite add column if not exists segnato_dopo boolean not null default false;
alter table public.gest_rifornimenti add column if not exists foto_path text;

create table if not exists public.gest_mezzi_interventi (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid(),
  mezzo_id     uuid not null references public.gest_mezzi(id) on delete cascade,
  operatore_id uuid references public.gest_operatori(id) on delete set null,
  chi_nome     text,
  tipo         text not null check (tipo in ('meccanico','gommista','pulizia')),
  data         date not null default current_date,
  cosa         text,
  importo      numeric check (importo is null or importo >= 0),
  km           integer check (km is null or km >= 0),
  foto_path    text,
  created_at   timestamptz not null default now()
);
create index if not exists gest_mezzi_interventi_mezzo on public.gest_mezzi_interventi (mezzo_id, data desc);
create index if not exists gest_mezzi_interventi_user on public.gest_mezzi_interventi (user_id);
alter table public.gest_mezzi_interventi enable row level security;
drop policy if exists gest_mezzi_interventi_own on public.gest_mezzi_interventi;
create policy gest_mezzi_interventi_own on public.gest_mezzi_interventi
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.gest_mezzi_interventi from anon;
drop trigger if exists trg_gest_stesso_padrone on public.gest_mezzi_interventi;
create trigger trg_gest_stesso_padrone before insert or update on public.gest_mezzi_interventi
  for each row execute function gest_stesso_padrone();
drop trigger if exists trg_gest_piano on public.gest_mezzi_interventi;
create trigger trg_gest_piano before insert or delete or update on public.gest_mezzi_interventi
  for each row execute function gest_blocco_piano('user_id');

-- ── il deposito ─────────────────────────────────────────────
create or replace function public.gest_file_reparto(_path text)
returns text language sql immutable set search_path to 'public','storage','pg_catalog' as $$
  select case coalesce((storage.foldername(_path))[2],'')
           when 'fatture'        then 'fatture'
           when 'clienti'        then 'clienti'
           when 'fornitori'      then 'fornitori'
           when 'commercialista' then 'commercialista'
           when 'giornate'       then 'giornate'
           when 'attestati'      then 'attestati'
           when 'documenti'      then 'documenti'
           when 'mezzi'          then 'mezzi'
           else 'lavoro' end;
$$;

create or replace function public.gest_puo_file(_bucket text, _path text, _azione text)
returns boolean language sql stable security definer
set search_path to 'public','storage','pg_catalog' as $$
  select case
    when gest_file_impresa(_path) is null then false
    when gest_file_impresa(_path) = auth.uid() then true
    when _bucket = 'gestionale-video' then
      case _azione
        when 'legge'  then gest_puo_sezione(gest_file_impresa(_path),'foto')
                        or gest_puo_sezione(gest_file_impresa(_path),'lavori')
        when 'carica' then gest_puo_sezione(gest_file_impresa(_path),'foto')
        else false
      end
    when _bucket = 'gestionale-foto' then
      case gest_file_reparto(_path)
        when 'commercialista' then false
        when 'fornitori'      then false
        when 'attestati'      then false
        when 'documenti'      then false
        when 'mezzi'   then coalesce(
              (_azione in ('legge','carica')
                and (storage.foldername(_path))[4] = gest_mezzi_io(gest_file_impresa(_path))::text)
           or (_azione = 'legge' and (storage.foldername(_path))[4] = 'scheda'
                and gest_mezzi_io(gest_file_impresa(_path)) is not null), false)
        when 'fatture' then (_azione in ('legge','carica')
                             and gest_puo_sezione(gest_file_impresa(_path),'fatture'))
        when 'clienti' then (_azione in ('legge','carica')
                             and gest_puo_sezione(gest_file_impresa(_path),'clienti'))
        when 'giornate' then (_azione in ('legge','carica')
                             and (storage.foldername(_path))[3] = gest_mio_operatore(gest_file_impresa(_path))::text
                             and gest_puo_sezione(gest_file_impresa(_path),'lavori'))
        else
          case _azione
            when 'legge'  then gest_puo_sezione(gest_file_impresa(_path),'foto')
                            or gest_puo_sezione(gest_file_impresa(_path),'lavori')
                            or gest_puo_sezione(gest_file_impresa(_path),'fatture')
            when 'carica' then gest_puo_sezione(gest_file_impresa(_path),'foto')
                            or gest_puo_sezione(gest_file_impresa(_path),'fatture')
            else false
          end
      end
    else false
  end;
$$;

-- un percorso e' buono solo se e' nella cartella di QUESTO operaio per QUESTO mezzo
create or replace function public.gest_mezzo_foto_ok(_impresa uuid, _mezzo uuid, _io uuid, _foto text[])
returns text[] language sql immutable set search_path to 'public','pg_catalog' as $$
  select array_agg(f) from (select f from unnest(coalesce(_foto,'{}'::text[])) f
    where starts_with(f, _impresa::text||'/mezzi/'||_mezzo::text||'/'||_io::text||'/') limit 8) x;
$$;

-- il mezzo c'e', e' di questa impresa e si guida
create or replace function public.gest_mezzo_mio(_impresa uuid, _mezzo uuid)
returns boolean language sql stable security definer set search_path to 'public','pg_catalog' as $$
  select exists(select 1 from gest_mezzi where id=_mezzo and user_id=_impresa and eliminato_il is null
                 and coalesce(categoria,'mezzo')<>'attrezzatura');
$$;

-- ── l'elenco: in piu' la foto, revisione e assicurazione ────
create or replace function public.gest_mezzi_operaio(_impresa uuid)
returns jsonb language plpgsql stable security definer
set search_path to 'public','pg_catalog' as $$
declare io uuid;
begin
  io := gest_mezzi_io(_impresa);
  if io is null then return jsonb_build_object('ok',false,'errore','permesso'); end if;
  return jsonb_build_object('ok',true,'io',io,'mezzi',coalesce((
    select jsonb_agg(jsonb_build_object(
      'id',z.id,'nome',z.nome,'targa',z.targa,'tipo',z.tipo,'stato',z.stato,'noleggio',gest_mezzo_a_noleggio(z.id),
      'foto',z.foto_path,'revisione',z.revisione_scad,'assicurazione',z.assicurazione_scad,
      'km',coalesce(z.km_attuali,(select max(greatest(coalesce(u.km_rientro,0),coalesce(u.km_uscita,0)))
                                  from gest_mezzi_uscite u where u.mezzo_id=z.id and u.eliminato_il is null)),
      'aperta',(select jsonb_build_object('id',u.id,'chi',u.chi_nome,'mia',u.operatore_id=io,
                        'uscita_il',u.uscita_il,'km_uscita',u.km_uscita,'lavoro_id',u.lavoro_id)
                  from gest_mezzi_uscite u
                 where u.mezzo_id=z.id and u.rientro_il is null and u.eliminato_il is null limit 1)
    ) order by z.nome)
    from gest_mezzi z
   where z.user_id=_impresa and z.eliminato_il is null
     and coalesce(z.categoria,'mezzo')<>'attrezzatura'),'[]'::jsonb));
end $$;

-- ── i MIEI giri e le MIE spese su un mezzo ──────────────────
create or replace function public.gest_mezzo_miei(_impresa uuid, _mezzo uuid)
returns jsonb language plpgsql stable security definer
set search_path to 'public','pg_catalog' as $$
declare io uuid;
begin
  io := gest_mezzi_io(_impresa);
  if io is null then return jsonb_build_object('ok',false,'errore','permesso'); end if;
  if not gest_mezzo_mio(_impresa,_mezzo) then return jsonb_build_object('ok',false,'errore','mezzo'); end if;
  return jsonb_build_object('ok',true,
   'giri',coalesce((select jsonb_agg(to_jsonb(g)) from (
      select uscita_il,rientro_il,km_uscita,km_rientro,motivo,lavoro_id,pulito from gest_mezzi_uscite
       where user_id=_impresa and mezzo_id=_mezzo and operatore_id=io and eliminato_il is null
       order by uscita_il desc limit 15) g),'[]'::jsonb),
   'spese',coalesce((select jsonb_agg(to_jsonb(s)) from (
      select * from (
        select 'benzina' as tipo,data,importo,litri,null::text as cosa,created_at from gest_rifornimenti
         where user_id=_impresa and mezzo_id=_mezzo and operatore_id=io
        union all
        select tipo,data,importo,null,cosa,created_at from gest_mezzi_interventi
         where user_id=_impresa and mezzo_id=_mezzo and operatore_id=io) t
       order by created_at desc limit 15) s),'[]'::jsonb));
end $$;

-- ── prendo / riporto: stesse regole di prima, in piu' foto e pulito ─
drop function if exists public.gest_mezzo_prendo(uuid,uuid,numeric,uuid,text);
create function public.gest_mezzo_prendo(_impresa uuid, _mezzo uuid, _km numeric, _lavoro uuid, _motivo text, _foto text[] default null)
returns jsonb language plpgsql security definer
set search_path to 'public','pg_catalog' as $$
declare io uuid; nome_io text; chi text; nuovo uuid;
begin
  io := gest_mezzi_io(_impresa);
  if io is null then return jsonb_build_object('ok',false,'errore','permesso'); end if;
  if not exists (select 1 from gest_mezzi where id=_mezzo and user_id=_impresa and eliminato_il is null) then
    return jsonb_build_object('ok',false,'errore','mezzo');
  end if;
  if _km is not null and (_km < 0 or _km > 9999999) then
    return jsonb_build_object('ok',false,'errore','km');
  end if;
  if _lavoro is not null and not exists (select 1 from gest_lavori where id=_lavoro and user_id=_impresa) then
    _lavoro := null;
  end if;
  if gest_mezzo_a_noleggio(_mezzo) then return jsonb_build_object('ok',false,'errore','a_noleggio'); end if;
  select chi_nome into chi from gest_mezzi_uscite
   where mezzo_id=_mezzo and rientro_il is null and eliminato_il is null limit 1;
  if found then return jsonb_build_object('ok',false,'errore','gia_fuori','chi',chi); end if;
  select nome into nome_io from gest_operatori where id=io;
  begin
    insert into gest_mezzi_uscite(user_id,mezzo_id,operatore_id,chi_nome,lavoro_id,motivo,km_uscita,foto)
    values (_impresa,_mezzo,io,nome_io,_lavoro,nullif(left(trim(coalesce(_motivo,'')),300),''),_km,
            gest_mezzo_foto_ok(_impresa,_mezzo,io,_foto))
    returning id into nuovo;
  exception when unique_violation then
    return jsonb_build_object('ok',false,'errore','gia_fuori');
  end;
  if _km is not null then
    update gest_mezzi set km_attuali=_km where id=_mezzo and (km_attuali is null or km_attuali<_km);
  end if;
  return jsonb_build_object('ok',true,'id',nuovo);
end $$;

drop function if exists public.gest_mezzo_riporto(uuid,uuid,numeric);
create function public.gest_mezzo_riporto(_impresa uuid, _uscita uuid, _km numeric, _pulito boolean default null, _foto text[] default null)
returns jsonb language plpgsql security definer
set search_path to 'public','pg_catalog' as $$
declare io uuid; u record;
begin
  io := gest_mezzi_io(_impresa);
  if io is null then return jsonb_build_object('ok',false,'errore','permesso'); end if;
  select * into u from gest_mezzi_uscite
   where id=_uscita and user_id=_impresa and rientro_il is null and eliminato_il is null;
  if not found then return jsonb_build_object('ok',false,'errore','non_aperta'); end if;
  if u.operatore_id is distinct from io then return jsonb_build_object('ok',false,'errore','non_tua'); end if;
  if _km is not null and (_km < 0 or _km > 9999999) then return jsonb_build_object('ok',false,'errore','km'); end if;
  if _km is not null and u.km_uscita is not null and _km < u.km_uscita then
    return jsonb_build_object('ok',false,'errore','km_bassi','km_uscita',u.km_uscita);
  end if;
  update gest_mezzi_uscite set rientro_il=now(), km_rientro=_km, pulito=_pulito,
         foto=nullif(coalesce(foto,'{}'::text[])||coalesce(gest_mezzo_foto_ok(_impresa,u.mezzo_id,io,_foto),'{}'::text[]),'{}'::text[])
   where id=_uscita;
  if _km is not null then
    update gest_mezzi set km_attuali=_km where id=u.mezzo_id and (km_attuali is null or km_attuali<_km);
  end if;
  return jsonb_build_object('ok',true,'km_fatti',case when _km is not null and u.km_uscita is not null then _km-u.km_uscita end);
end $$;

-- ── il giro gia' fatto, scritto la sera (segnato_dopo = vero: il titolare lo vede) ─
create or replace function public.gest_mezzo_giro(_impresa uuid, _mezzo uuid, _dal timestamptz, _al timestamptz,
  _km1 numeric, _km2 numeric, _lavoro uuid default null, _motivo text default null, _pulito boolean default null, _foto text[] default null)
returns jsonb language plpgsql security definer
set search_path to 'public','pg_catalog' as $$
declare io uuid; nome_io text; nuovo uuid;
begin
  io := gest_mezzi_io(_impresa);
  if io is null then return jsonb_build_object('ok',false,'errore','permesso'); end if;
  if not gest_mezzo_mio(_impresa,_mezzo) then return jsonb_build_object('ok',false,'errore','mezzo'); end if;
  if _dal is null or _al is null or _al <= _dal or _al > now()+interval '5 minutes'
     or _dal < now()-interval '8 days' or _al-_dal > interval '24 hours' then
    return jsonb_build_object('ok',false,'errore','orari');
  end if;
  if coalesce(_km1,0)<0 or coalesce(_km2,0)<0 or coalesce(_km1,0)>9999999 or coalesce(_km2,0)>9999999 then
    return jsonb_build_object('ok',false,'errore','km'); end if;
  if _km1 is not null and _km2 is not null and _km2<_km1 then
    return jsonb_build_object('ok',false,'errore','km_bassi','km_uscita',_km1); end if;
  if exists(select 1 from gest_mezzi_uscite where mezzo_id=_mezzo and eliminato_il is null
             and uscita_il < _al and coalesce(rientro_il,'infinity'::timestamptz) > _dal) then
    return jsonb_build_object('ok',false,'errore','sovrapposto'); end if;
  if _lavoro is not null and not exists (select 1 from gest_lavori where id=_lavoro and user_id=_impresa) then _lavoro := null; end if;
  select nome into nome_io from gest_operatori where id=io;
  insert into gest_mezzi_uscite(user_id,mezzo_id,operatore_id,chi_nome,lavoro_id,motivo,km_uscita,km_rientro,uscita_il,rientro_il,pulito,foto,segnato_dopo)
  values(_impresa,_mezzo,io,nome_io,_lavoro,nullif(left(trim(coalesce(_motivo,'')),300),''),_km1,_km2,_dal,_al,_pulito,
         gest_mezzo_foto_ok(_impresa,_mezzo,io,_foto),true) returning id into nuovo;
  if coalesce(_km2,_km1) is not null then
    update gest_mezzi set km_attuali=coalesce(_km2,_km1) where id=_mezzo and (km_attuali is null or km_attuali<coalesce(_km2,_km1));
  end if;
  return jsonb_build_object('ok',true,'id',nuovo,'km_fatti',_km2-_km1);
end $$;

-- ── il pieno: entra negli stessi Rifornimenti del titolare. Se paga con la
--    carta e gliene e' stata data UNA sola, quella carta si scala. ─
create or replace function public.gest_mezzo_pieno(_impresa uuid, _mezzo uuid, _importo numeric, _litri numeric default null,
  _km numeric default null, _pagamento text default 'carta', _foto text default null)
returns jsonb language plpgsql security definer
set search_path to 'public','pg_catalog' as $$
declare io uuid; nome_io text; z record; carta uuid; n int; mov uuid; f text[]; oggi date := (now() at time zone 'Europe/Rome')::date;
begin
  io := gest_mezzi_io(_impresa);
  if io is null then return jsonb_build_object('ok',false,'errore','permesso'); end if;
  if not gest_mezzo_mio(_impresa,_mezzo) then return jsonb_build_object('ok',false,'errore','mezzo'); end if;
  if _importo is null or _importo<=0 or _importo>5000 then return jsonb_build_object('ok',false,'errore','importo'); end if;
  if _litri is not null and (_litri<=0 or _litri>2000) then return jsonb_build_object('ok',false,'errore','litri'); end if;
  if _km is not null and (_km<0 or _km>9999999) then return jsonb_build_object('ok',false,'errore','km'); end if;
  if coalesce(_pagamento,'') not in ('carta','buono','contanti') then return jsonb_build_object('ok',false,'errore','pagamento'); end if;
  select nome,mestiere_id into z from gest_mezzi where id=_mezzo;
  select nome into nome_io from gest_operatori where id=io;
  if _pagamento='carta' then
    select count(*), (array_agg(id))[1] into n,carta from gest_carte
     where user_id=_impresa and dipendente_id=io and eliminato_il is null and coalesce(stato,'attiva')='attiva';
    if n<>1 then carta := null; end if;
    if carta is not null then
      insert into gest_carte_movimenti(user_id,carta_id,tipo,importo,causale,inserito_da,data)
      values(_impresa,carta,'spesa',round(_importo,2),'⛽ '||coalesce(z.nome,'Mezzo'),coalesce(nome_io,'Operaio'),oggi) returning id into mov;
    end if;
  end if;
  f := gest_mezzo_foto_ok(_impresa,_mezzo,io,array[_foto]);
  insert into gest_rifornimenti(user_id,mestiere_id,mezzo_id,data,pagamento,carta_id,movimento_id,operatore_id,importo,litri,km,foto_path)
  values(_impresa,z.mestiere_id,_mezzo,oggi,_pagamento,carta,mov,io,round(_importo,2),_litri,round(_km)::int,f[1]);
  if _km is not null then
    update gest_mezzi set km_attuali=round(_km) where id=_mezzo and (km_attuali is null or km_attuali<_km);
  end if;
  return jsonb_build_object('ok',true);
end $$;

-- ── meccanico, gommista, pulizia ────────────────────────────
create or replace function public.gest_mezzo_intervento(_impresa uuid, _mezzo uuid, _tipo text, _cosa text default null,
  _importo numeric default null, _km numeric default null, _foto text default null)
returns jsonb language plpgsql security definer
set search_path to 'public','pg_catalog' as $$
declare io uuid; nome_io text; f text[];
begin
  io := gest_mezzi_io(_impresa);
  if io is null then return jsonb_build_object('ok',false,'errore','permesso'); end if;
  if not gest_mezzo_mio(_impresa,_mezzo) then return jsonb_build_object('ok',false,'errore','mezzo'); end if;
  if coalesce(_tipo,'') not in ('meccanico','gommista','pulizia') then return jsonb_build_object('ok',false,'errore','tipo'); end if;
  if _importo is not null and (_importo<0 or _importo>100000) then return jsonb_build_object('ok',false,'errore','importo'); end if;
  if _km is not null and (_km<0 or _km>9999999) then return jsonb_build_object('ok',false,'errore','km'); end if;
  select nome into nome_io from gest_operatori where id=io;
  f := gest_mezzo_foto_ok(_impresa,_mezzo,io,array[_foto]);
  insert into gest_mezzi_interventi(user_id,mezzo_id,operatore_id,chi_nome,tipo,data,cosa,importo,km,foto_path)
  values(_impresa,_mezzo,io,nome_io,_tipo,(now() at time zone 'Europe/Rome')::date,nullif(left(trim(coalesce(_cosa,'')),300),''),round(_importo,2),round(_km)::int,f[1]);
  if _km is not null then
    update gest_mezzi set km_attuali=round(_km) where id=_mezzo and (km_attuali is null or km_attuali<_km);
  end if;
  return jsonb_build_object('ok',true);
end $$;

revoke all on function public.gest_mezzi_operaio(uuid) from public, anon;
grant execute on function public.gest_mezzi_operaio(uuid) to authenticated;
revoke all on function public.gest_mezzo_miei(uuid,uuid) from public, anon;
grant execute on function public.gest_mezzo_miei(uuid,uuid) to authenticated;
revoke all on function public.gest_mezzo_prendo(uuid,uuid,numeric,uuid,text,text[]) from public, anon;
grant execute on function public.gest_mezzo_prendo(uuid,uuid,numeric,uuid,text,text[]) to authenticated;
revoke all on function public.gest_mezzo_riporto(uuid,uuid,numeric,boolean,text[]) from public, anon;
grant execute on function public.gest_mezzo_riporto(uuid,uuid,numeric,boolean,text[]) to authenticated;
revoke all on function public.gest_mezzo_giro(uuid,uuid,timestamptz,timestamptz,numeric,numeric,uuid,text,boolean,text[]) from public, anon;
grant execute on function public.gest_mezzo_giro(uuid,uuid,timestamptz,timestamptz,numeric,numeric,uuid,text,boolean,text[]) to authenticated;
revoke all on function public.gest_mezzo_pieno(uuid,uuid,numeric,numeric,numeric,text,text) from public, anon;
grant execute on function public.gest_mezzo_pieno(uuid,uuid,numeric,numeric,numeric,text,text) to authenticated;
revoke all on function public.gest_mezzo_intervento(uuid,uuid,text,text,numeric,numeric,text) from public, anon;
grant execute on function public.gest_mezzo_intervento(uuid,uuid,text,text,numeric,numeric,text) to authenticated;
revoke all on function public.gest_mezzo_mio(uuid,uuid) from public, anon, authenticated;
revoke all on function public.gest_mezzo_foto_ok(uuid,uuid,uuid,text[]) from public, anon, authenticated;
notify pgrst, 'reload schema';
