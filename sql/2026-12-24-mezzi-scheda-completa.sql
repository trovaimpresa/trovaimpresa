-- ============================================================
-- MEZZI: SCHEDA COMPLETA NELL'APP DELL'OPERAIO — 24 dicembre 2026
-- Posti, km iniziali, colore, note per gli operai, bollo, movimenti di
-- tutti, percorso, prenotazioni. Solo aggiunte: nessun dato cambia.
-- ⛔ gest_mezzi.note resta PRIVATA del titolare (scritta quando gli operai
--    non la vedevano): agli operai si mostra solo note_operai.
-- Il bollo NON ha una colonna: e' la scadenza «Bollo» dello Scadenzario.
-- ============================================================
alter table public.gest_mezzi add column if not exists posti smallint check (posti between 1 and 99);
alter table public.gest_mezzi add column if not exists km_iniziali integer check (km_iniziali between 0 and 9999999);
alter table public.gest_mezzi add column if not exists colore text check (colore ~ '^#[0-9a-f]{6}$');
alter table public.gest_mezzi add column if not exists note_operai text check (length(note_operai) <= 1000);
alter table public.gest_mezzi_uscite add column if not exists percorso text;

create table if not exists public.gest_mezzi_prenotazioni (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid(),
  mezzo_id     uuid not null references public.gest_mezzi(id) on delete cascade,
  operatore_id uuid references public.gest_operatori(id) on delete set null,
  chi_nome     text,
  dal          timestamptz not null,
  al           timestamptz not null,
  motivo       text,
  created_at   timestamptz not null default now(),
  check (al > dal)
);
create index if not exists gest_mezzi_prenotazioni_mezzo on public.gest_mezzi_prenotazioni (mezzo_id, dal);
create index if not exists gest_mezzi_prenotazioni_user on public.gest_mezzi_prenotazioni (user_id);
create index if not exists gest_mezzi_prenotazioni_op on public.gest_mezzi_prenotazioni (operatore_id);
alter table public.gest_mezzi_prenotazioni enable row level security;
drop policy if exists gest_mezzi_prenotazioni_own on public.gest_mezzi_prenotazioni;
create policy gest_mezzi_prenotazioni_own on public.gest_mezzi_prenotazioni
  for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.gest_mezzi_prenotazioni from anon;
drop trigger if exists trg_gest_stesso_padrone on public.gest_mezzi_prenotazioni;
create trigger trg_gest_stesso_padrone before insert or update on public.gest_mezzi_prenotazioni
  for each row execute function gest_stesso_padrone();
drop trigger if exists trg_gest_piano on public.gest_mezzi_prenotazioni;
create trigger trg_gest_piano before insert or delete or update on public.gest_mezzi_prenotazioni
  for each row execute function gest_blocco_piano('user_id');

-- due prenotazioni non si accavallano mai, nemmeno con due tocchi insieme
create or replace function public.gest_mezzo_prenota_libero()
returns trigger language plpgsql security definer set search_path to 'public','pg_catalog' as $$
declare chi text;
begin
  perform pg_advisory_xact_lock(hashtextextended(NEW.mezzo_id::text, 24));
  select coalesce(chi_nome,'un collega') into chi from gest_mezzi_prenotazioni
   where mezzo_id=NEW.mezzo_id and id<>NEW.id and dal<NEW.al and al>NEW.dal limit 1;
  if found then raise exception 'mezzo_prenotato:%', chi using errcode='P0001'; end if;
  return NEW;
end $$;
revoke all on function public.gest_mezzo_prenota_libero() from public, anon, authenticated;
drop trigger if exists trg_mezzo_prenota_libero on public.gest_mezzi_prenotazioni;
create trigger trg_mezzo_prenota_libero before insert or update on public.gest_mezzi_prenotazioni
  for each row execute function gest_mezzo_prenota_libero();

-- ── l'elenco ────────────────────────────────────────────────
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
      'posti',z.posti,'km_iniziali',z.km_iniziali,'colore',z.colore,'note',z.note_operai,
      'bollo',(select min(s.data_scadenza) from gest_scadenze s
                where s.mezzo_id=z.id and s.user_id=_impresa and s.eliminato_il is null and coalesce(s.stato,'')<>'fatta'
                  and (s.tipo_pratica ilike '%bollo%' or s.titolo ilike '%bollo%')),
      'prenotata',(select jsonb_build_object('chi',p.chi_nome,'mia',p.operatore_id is not distinct from io,'dal',p.dal,'al',p.al)
                     from gest_mezzi_prenotazioni p
                    where p.mezzo_id=z.id and p.al>now() and p.dal<now()+interval '24 hours' order by p.dal limit 1),
      'km',coalesce(z.km_attuali,(select max(greatest(coalesce(u.km_rientro,0),coalesce(u.km_uscita,0)))
                                  from gest_mezzi_uscite u where u.mezzo_id=z.id and u.eliminato_il is null)),
      'aperta',(select jsonb_build_object('id',u.id,'chi',u.chi_nome,'mia',u.operatore_id=io,
                        'uscita_il',u.uscita_il,'km_uscita',u.km_uscita,'lavoro_id',u.lavoro_id,
                        'percorso',u.percorso,'motivo',u.motivo)
                  from gest_mezzi_uscite u
                 where u.mezzo_id=z.id and u.rientro_il is null and u.eliminato_il is null limit 1)
    ) order by z.nome)
    from gest_mezzi z
   where z.user_id=_impresa and z.eliminato_il is null
     and coalesce(z.categoria,'mezzo')<>'attrezzatura'),'[]'::jsonb));
end $$;

-- ── la scheda: movimenti di TUTTI, le MIE spese, le prenotazioni ─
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
   'movimenti',coalesce((select jsonb_agg(to_jsonb(g)) from (
      select chi_nome as chi,operatore_id is not distinct from io as mio,uscita_il,rientro_il,km_uscita,km_rientro,
             percorso,motivo,lavoro_id,pulito,segnato_dopo from gest_mezzi_uscite
       where user_id=_impresa and mezzo_id=_mezzo and eliminato_il is null
       order by uscita_il desc limit 30) g),'[]'::jsonb),
   'prenotazioni',coalesce((select jsonb_agg(to_jsonb(g)) from (
      select id,chi_nome as chi,operatore_id is not distinct from io as mia,dal,al,motivo from gest_mezzi_prenotazioni
       where user_id=_impresa and mezzo_id=_mezzo and al>now()
       order by dal limit 50) g),'[]'::jsonb),
   'spese',coalesce((select jsonb_agg(to_jsonb(s)) from (
      select * from (
        select 'benzina' as tipo,data,importo,litri,null::text as cosa,created_at from gest_rifornimenti
         where user_id=_impresa and mezzo_id=_mezzo and operatore_id=io
        union all
        select tipo,data,importo,null,cosa,created_at from gest_mezzi_interventi
         where user_id=_impresa and mezzo_id=_mezzo and operatore_id=io) t
       order by created_at desc limit 15) s),'[]'::jsonb));
end $$;

-- ── prendo / riporto: in piu' il percorso ───────────────────
drop function if exists public.gest_mezzo_prendo(uuid,uuid,numeric,uuid,text,text[]);
create or replace function public.gest_mezzo_prendo(_impresa uuid, _mezzo uuid, _km numeric, _lavoro uuid, _motivo text,
  _foto text[] default null, _percorso text default null)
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
    insert into gest_mezzi_uscite(user_id,mezzo_id,operatore_id,chi_nome,lavoro_id,motivo,percorso,km_uscita,foto)
    values (_impresa,_mezzo,io,nome_io,_lavoro,nullif(left(trim(coalesce(_motivo,'')),300),''),
            nullif(left(trim(coalesce(_percorso,'')),300),''),_km,gest_mezzo_foto_ok(_impresa,_mezzo,io,_foto))
    returning id into nuovo;
  exception when unique_violation then
    return jsonb_build_object('ok',false,'errore','gia_fuori');
  end;
  if _km is not null then
    update gest_mezzi set km_attuali=_km where id=_mezzo and (km_attuali is null or km_attuali<_km);
  end if;
  return jsonb_build_object('ok',true,'id',nuovo);
end $$;

drop function if exists public.gest_mezzo_riporto(uuid,uuid,numeric,boolean,text[]);
create or replace function public.gest_mezzo_riporto(_impresa uuid, _uscita uuid, _km numeric, _pulito boolean default null,
  _foto text[] default null, _percorso text default null, _motivo text default null)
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
  -- percorso e motivo: null = la pagina vecchia non li manda, resta quello di prima
  update gest_mezzi_uscite set rientro_il=now(), km_rientro=_km, pulito=_pulito,
         percorso=case when _percorso is null then percorso else nullif(left(trim(_percorso),300),'') end,
         motivo=case when _motivo is null then motivo else nullif(left(trim(_motivo),300),'') end,
         foto=nullif(coalesce(foto,'{}'::text[])||coalesce(gest_mezzo_foto_ok(_impresa,u.mezzo_id,io,_foto),'{}'::text[]),'{}'::text[])
   where id=_uscita;
  if _km is not null then
    update gest_mezzi set km_attuali=_km where id=u.mezzo_id and (km_attuali is null or km_attuali<_km);
  end if;
  return jsonb_build_object('ok',true,'km_fatti',case when _km is not null and u.km_uscita is not null then _km-u.km_uscita end);
end $$;

-- ── prenoto / tolgo la MIA prenotazione ─────────────────────
create or replace function public.gest_mezzo_prenota(_impresa uuid, _mezzo uuid, _dal timestamptz, _al timestamptz, _motivo text default null)
returns jsonb language plpgsql security definer
set search_path to 'public','pg_catalog' as $$
declare io uuid; nome_io text; nuovo uuid;
begin
  io := gest_mezzi_io(_impresa);
  if io is null then return jsonb_build_object('ok',false,'errore','permesso'); end if;
  if not gest_mezzo_mio(_impresa,_mezzo) then return jsonb_build_object('ok',false,'errore','mezzo'); end if;
  if _dal is null or _al is null or _al<=_dal or _al<=now() or _dal>now()+interval '1 year' or _al-_dal>interval '31 days' then
    return jsonb_build_object('ok',false,'errore','orari'); end if;
  select nome into nome_io from gest_operatori where id=io;
  begin
    insert into gest_mezzi_prenotazioni(user_id,mezzo_id,operatore_id,chi_nome,dal,al,motivo)
    values(_impresa,_mezzo,io,nome_io,_dal,_al,nullif(left(trim(coalesce(_motivo,'')),300),'')) returning id into nuovo;
  exception when raise_exception then
    if sqlerrm like 'mezzo_prenotato:%' then
      return jsonb_build_object('ok',false,'errore','prenotato','chi',substr(sqlerrm,17)); end if;
    raise;
  end;
  return jsonb_build_object('ok',true,'id',nuovo);
end $$;

create or replace function public.gest_mezzo_prenota_via(_impresa uuid, _id uuid)
returns jsonb language plpgsql security definer
set search_path to 'public','pg_catalog' as $$
declare io uuid;
begin
  io := gest_mezzi_io(_impresa);
  if io is null then return jsonb_build_object('ok',false,'errore','permesso'); end if;
  delete from gest_mezzi_prenotazioni where id=_id and user_id=_impresa and operatore_id=io;
  if not found then return jsonb_build_object('ok',false,'errore','non_tua_pren'); end if;
  return jsonb_build_object('ok',true);
end $$;

revoke all on function public.gest_mezzo_prendo(uuid,uuid,numeric,uuid,text,text[],text) from public, anon;
grant execute on function public.gest_mezzo_prendo(uuid,uuid,numeric,uuid,text,text[],text) to authenticated;
revoke all on function public.gest_mezzo_riporto(uuid,uuid,numeric,boolean,text[],text,text) from public, anon;
grant execute on function public.gest_mezzo_riporto(uuid,uuid,numeric,boolean,text[],text,text) to authenticated;
revoke all on function public.gest_mezzo_prenota(uuid,uuid,timestamptz,timestamptz,text) from public, anon;
grant execute on function public.gest_mezzo_prenota(uuid,uuid,timestamptz,timestamptz,text) to authenticated;
revoke all on function public.gest_mezzo_prenota_via(uuid,uuid) from public, anon;
grant execute on function public.gest_mezzo_prenota_via(uuid,uuid) to authenticated;
notify pgrst, 'reload schema';
