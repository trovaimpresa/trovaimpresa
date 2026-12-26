-- =====================================================================
-- I CLIENTI E LA LORO RUBRICA — 26 dicembre 2026 (deciso con Alex)
-- Il cliente si iscrive (nome, citta', email, password) e ha il suo pannello:
-- la rubrica di imprese, artigiani e professionisti, come quella del telefono.
--  · `clienti`          una riga per cliente, legata all'account
--  · `cliente_rubrica`  chi ha salvato o contattato (in cima gli ultimi)
--  · `imprese.numero_in_rubrica`  l'impresa dice si' o no; nasce NO
-- ⛔ Un cliente NON e' mai una riga di `imprese` (serratura in fondo).
-- ⛔ Dal browser si passa SOLO dalle funzioni cliente_*: guardano sempre auth.uid().
-- Si puo' lanciare due volte senza danni.
-- =====================================================================

create table if not exists public.clienti (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  nome       text not null default '',
  citta      text not null default '',
  provincia  text,
  regione    text,
  consigli   boolean not null default false,   -- «avvisi e consigli utili»: solo se li ha chiesti
  consigli_il timestamptz,
  creato_il  timestamptz not null default now()
);
create table if not exists public.cliente_rubrica (
  id           bigint generated always as identity primary key,
  user_id      uuid   not null references public.clienti(user_id) on delete cascade,
  impresa_id   bigint not null references public.imprese(id) on delete cascade,
  ultimo       text   not null default 'salvato'
               check (ultimo in ('salvato','preventivo','telefono','whatsapp','email')),
  aggiornato_il timestamptz not null default now(),
  unique (user_id, impresa_id)
);
create index if not exists cliente_rubrica_mia on public.cliente_rubrica (user_id, aggiornato_il desc);
create index if not exists cliente_rubrica_impresa on public.cliente_rubrica (impresa_id);

alter table public.imprese add column if not exists numero_in_rubrica boolean not null default false;

alter table public.clienti enable row level security;
alter table public.cliente_rubrica enable row level security;
revoke all on public.clienti, public.cliente_rubrica from anon, authenticated;
grant select on public.clienti, public.cliente_rubrica to authenticated;
grant update (nome, citta, provincia, regione) on public.clienti to authenticated;
drop policy if exists clienti_miei on public.clienti;
create policy clienti_miei on public.clienti for select to authenticated using (user_id = auth.uid());
drop policy if exists clienti_aggiorno on public.clienti;
create policy clienti_aggiorno on public.clienti for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists rubrica_mia on public.cliente_rubrica;
create policy rubrica_mia on public.cliente_rubrica for select to authenticated using (user_id = auth.uid());

-- ---------- chi sono (email solo se confermata) ----------
create or replace function public._cliente_email() returns text
language sql stable security definer set search_path to 'public','auth','pg_catalog' as $$
  select lower(u.email) from auth.users u join public.clienti c on c.user_id = u.id
   where u.id = auth.uid() and u.email_confirmed_at is not null
$$;

-- ---------- gli avvisi scelti all'iscrizione, accesi quando conferma l'email ----------
create or replace function public._cliente_accendi_avvisi(_uid uuid) returns void
language plpgsql security definer set search_path to 'public','auth','pg_catalog' as $$
declare u record; a jsonb; c public.clienti;
begin
  select id, lower(email) as email, email_confirmed_at, raw_user_meta_data as m into u from auth.users where id = _uid;
  select * into c from public.clienti where user_id = _uid;
  if u.id is null or c.user_id is null or u.email_confirmed_at is null then return; end if;
  a := case when jsonb_typeof(u.m->'avviso') = 'object' then u.m->'avviso' end;
  if a is not null and a->>'tipo' in ('impresa','artigiano','professionista','mestiere')
     and length(btrim(coalesce(a->>'citta',''))) >= 2
     and (a->>'tipo' <> 'mestiere' or coalesce(a->>'mestiere','') <> '') then
    insert into public.avvisi_clienti (email, citta, regione, tipo, mestiere, etichetta, origine, confermato_il)
    values (u.email, left(btrim(a->>'citta'),80), left(a->>'regione',60), a->>'tipo',
            nullif(left(coalesce(a->>'mestiere',''),300),''), nullif(left(coalesce(a->>'etichetta',''),80),''),
            nullif(left(coalesce(a->>'origine',''),60),''), now())
    on conflict (lower(email), lower(citta), tipo, coalesce(mestiere,''))
      do update set attivo = true, confermato_il = coalesce(avvisi_clienti.confermato_il, now());
  end if;
  -- «avvisi e consigli utili»: i nuovi arrivi nella sua citta' (decisione del 27 ott)
  if c.consigli and length(c.citta) >= 2 then
    insert into public.avvisi_clienti (email, citta, regione, tipo, origine, confermato_il)
    select u.email, c.citta, c.regione, t, 'iscrizione-cliente', now()
      from unnest(array['impresa','artigiano','professionista']) t
    on conflict (lower(email), lower(citta), tipo, coalesce(mestiere,''))
      do update set attivo = true, confermato_il = coalesce(avvisi_clienti.confermato_il, now());
  end if;
end $$;

-- ---------- la nascita del cliente ----------
create or replace function public.crea_profilo_cliente() returns trigger
language plpgsql security definer set search_path to 'public','auth','pg_catalog' as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb); v_si boolean;
begin
  if coalesce(m->>'tipo','') <> 'cliente' then return new; end if;
  if tg_op = 'INSERT' then
    v_si := (m->>'consigli' = 'si');
    insert into public.clienti (user_id, nome, citta, provincia, regione, consigli, consigli_il)
    values (new.id, left(btrim(coalesce(m->>'nome','')),80), left(btrim(coalesce(m->>'citta','')),80),
            nullif(left(btrim(coalesce(m->>'provincia','')),60),''), nullif(left(btrim(coalesce(m->>'regione','')),60),''),
            v_si, case when v_si then now() end)
    on conflict (user_id) do nothing;
  end if;
  if new.email_confirmed_at is not null and (tg_op = 'INSERT' or old.email_confirmed_at is null) then
    perform public._cliente_accendi_avvisi(new.id);
  end if;
  return new;
exception when others then
  begin insert into public.errori_trigger(dove, chi, errore, dettaglio)
    values ('crea_profilo_cliente', new.id, sqlerrm, sqlstate); exception when others then null; end;
  return new;
end $$;
drop trigger if exists on_auth_user_created_cliente on auth.users;
create trigger on_auth_user_created_cliente after insert on auth.users
  for each row execute function public.crea_profilo_cliente();
drop trigger if exists on_auth_user_confermato_cliente on auth.users;
create trigger on_auth_user_confermato_cliente after update of email_confirmed_at on auth.users
  for each row execute function public.crea_profilo_cliente();

-- ⛔ la serratura: un cliente non diventa mai un'impresa dal browser
create or replace function public.imprese_niente_clienti() returns trigger
language plpgsql security definer set search_path to 'public','pg_catalog' as $$
begin
  if new.user_id is not null and exists (select 1 from public.clienti c where c.user_id = new.user_id) then
    raise exception 'Questo account è di un cliente: per la tua attività usa un''altra email.' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists trg_niente_clienti on public.imprese;
create trigger trg_niente_clienti before insert or update of user_id on public.imprese
  for each row execute function public.imprese_niente_clienti();

-- ---------- la rubrica ----------
create or replace function public._cliente_metti(_uid uuid, _impresa bigint, _tipo text) returns void
language sql security definer set search_path to 'public','pg_catalog' as $$
  insert into public.cliente_rubrica (user_id, impresa_id, ultimo, aggiornato_il)
  select c.user_id, i.id, _tipo, clock_timestamp() from public.clienti c, public.imprese i
   where c.user_id = _uid and i.id = _impresa and i.tipo in ('impresa','artigiano','professionista')
     and (select count(*) from public.cliente_rubrica r where r.user_id = _uid) < 1000
  on conflict (user_id, impresa_id) do update
    set ultimo = case when excluded.ultimo = 'salvato' then cliente_rubrica.ultimo else excluded.ultimo end,
        aggiornato_il = clock_timestamp()
$$;
create or replace function public.cliente_salva(_impresa bigint) returns boolean
language plpgsql security definer set search_path to 'public','pg_catalog' as $$
begin
  if not exists (select 1 from public.imprese_pubbliche p where p.id = _impresa) then return false; end if;
  perform public._cliente_metti(auth.uid(), _impresa, 'salvato');
  return exists (select 1 from public.cliente_rubrica where user_id = auth.uid() and impresa_id = _impresa);
end $$;
create or replace function public.cliente_contatto(_impresa bigint, _tipo text) returns void
language plpgsql security definer set search_path to 'public','pg_catalog' as $$
begin
  if _tipo in ('preventivo','telefono','whatsapp','email') then
    perform public._cliente_metti(auth.uid(), _impresa, _tipo);
  end if;
end $$;
create or replace function public.cliente_togli(_impresa bigint) returns boolean
language sql security definer set search_path to 'public','pg_catalog' as $$
  with t as (delete from public.cliente_rubrica where user_id = auth.uid() and impresa_id = _impresa returning 1)
  select exists (select 1 from t)
$$;
-- ⛔ il telefono esce SOLO se l'impresa ha detto si' (numero_in_rubrica)
create or replace function public.cliente_rubrica_lista() returns jsonb
language sql stable security definer set search_path to 'public','pg_catalog' as $$
  select coalesce(jsonb_agg(x order by x->>'quando' desc), '[]'::jsonb) from (
    select jsonb_build_object('id', p.id, 'nome', coalesce(nullif(p.nome_attivita,''), p.nome), 'tipo', p.tipo,
      'mestiere', p.mestiere, 'citta', p.citta, 'logo', p.logo_url, 'ultimo', r.ultimo,
      'quando', to_char(r.aggiornato_il at time zone 'utc','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
      'telefono', case when i.numero_in_rubrica then nullif(btrim(coalesce(i.telefono,'')),'') end) x
    from public.cliente_rubrica r join public.imprese_pubbliche p on p.id = r.impresa_id
    join public.imprese i on i.id = r.impresa_id where r.user_id = auth.uid()) s
$$;

-- ---------- la ricerca: «vetraio Roma» ----------
-- _voci = i nomi del mestiere nel database (null = tutti) · _nome = pezzo del nome dell'attivita'
create or replace function public.cliente_cerca(_voci text[], _citta text, _nome text default null) returns jsonb
language plpgsql stable security definer set search_path to 'public','pg_catalog' as $$
declare v_lat double precision; v_lng double precision; k text := norm_comune(coalesce(_citta,'')); r jsonb; v text[];
begin
  if not exists (select 1 from public.clienti where user_id = auth.uid()) then return null; end if;
  select lat, lng into v_lat, v_lng from public.comuni_coordinate where chiave = k limit 1;
  select array_agg(lower(btrim(x))) into v from unnest(_voci) x where btrim(coalesce(x,'')) <> '';
  with c as (
    select p.id, coalesce(nullif(p.nome_attivita,''), p.nome) nome, p.tipo, p.mestiere, p.citta, p.logo_url, p.created_at,
      (norm_comune(coalesce(p.citta,'')) = k) nella, 
      (norm_comune(coalesce(p.citta,'')) = k or norm_comune(coalesce(p.provincia,'')) = k) qui,
      case when v_lat is not null and p.lat is not null and p.lng is not null then
        6371 * 2 * asin(least(1, sqrt(power(sin(radians(p.lat - v_lat)/2),2)
          + cos(radians(v_lat))*cos(radians(p.lat))*power(sin(radians(p.lng - v_lng)/2),2)))) end km
    from public.imprese_pubbliche p
    where p.tipo in ('impresa','artigiano','professionista')
      and (v is null or lower(p.mestiere) = any(v) or exists (select 1 from unnest(p.mestieri) m where lower(m) = any(v)))
      and (_nome is null or coalesce(p.nome_attivita,'')||' '||coalesce(p.nome,'') ilike '%'||replace(replace(_nome,'%',''),'_','')||'%')
  ), t as (
    select * from c where qui
    union all
    select * from c where not exists (select 1 from c where qui) and km <= 150
  ), l as (select * from t order by nella desc, km nulls last, created_at desc limit 40)
  select jsonb_build_object('vicini', not coalesce(bool_or(qui), false), 'lista', coalesce(jsonb_agg(jsonb_build_object(
    'id', id, 'nome', nome, 'tipo', tipo, 'mestiere', mestiere, 'citta', citta, 'logo', logo_url,
    'km', case when not nella then round(km) end,
    'salvato', exists (select 1 from public.cliente_rubrica r where r.user_id = auth.uid() and r.impresa_id = l.id))
    order by nella desc, km nulls last, created_at desc), '[]'::jsonb)) into r from l;
  return r;
end $$;

-- ---------- le mie richieste (quelle con la mia email confermata) ----------
create or replace function public.cliente_richieste() returns jsonb
language sql stable security definer set search_path to 'public','pg_catalog' as $$
  with e as (select public._cliente_email() m), t as (
    select p.token_cliente tk, coalesce(nullif(i.nome_attivita,''), i.nome) nome, p.tipo_lavoro lavoro, p.created_at q, p.esito, p.risposta_at
      from public.preventivi p join e on lower(p.email) = e.m left join public.imprese i on i.id = p.impresa_id
    union all
    select p.token_cliente, coalesce(nullif(i.nome_attivita,''), i.nome), p.prestazione, p.created_at, p.esito, p.risposta_at
      from public.incarichi_richieste p join e on lower(p.email) = e.m left join public.imprese i on i.id = p.professionista_id
    order by q desc limit 100)
  select coalesce(jsonb_agg(jsonb_build_object('t', tk, 'nome', nome, 'lavoro', lavoro, 'quando', q, 'esito', esito,
    'risposta', risposta_at is not null) order by q desc), '[]'::jsonb) from t
$$;
create index if not exists preventivi_email_min on public.preventivi (lower(email));
create index if not exists incarichi_email_min on public.incarichi_richieste (lower(email));

-- ---------- i miei avvisi ----------
create or replace function public.cliente_avvisi() returns jsonb
language sql stable security definer set search_path to 'public','pg_catalog' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'citta', citta, 'tipo', tipo, 'mestiere', mestiere,
    'etichetta', etichetta) order by creato_il desc), '[]'::jsonb)
  from public.avvisi_clienti where lower(email) = public._cliente_email() and attivo
$$;
create or replace function public.cliente_avviso_metti(_citta text, _regione text, _tipo text, _mestiere text, _etichetta text, _origine text default null) returns boolean
language plpgsql security definer set search_path to 'public','pg_catalog' as $$
declare e text := public._cliente_email();
begin
  if e is null or length(btrim(coalesce(_citta,''))) < 2 or _tipo not in ('impresa','artigiano','professionista','mestiere')
     or (_tipo = 'mestiere' and coalesce(btrim(_mestiere),'') = '') then return false; end if;
  if (select count(*) from public.avvisi_clienti where lower(email) = e and attivo) >= 30 then
    raise exception 'Hai già 30 avvisi: prima togline uno.' using errcode = 'P0001'; end if;
  insert into public.avvisi_clienti (email, citta, regione, tipo, mestiere, etichetta, origine, confermato_il)
  values (e, left(btrim(_citta),80), left(_regione,60), _tipo, nullif(left(btrim(coalesce(_mestiere,'')),300),''),
          nullif(left(btrim(coalesce(_etichetta,'')),80),''), nullif(left(coalesce(_origine,''),60),''), now())
  on conflict (lower(email), lower(citta), tipo, coalesce(mestiere,''))
    do update set attivo = true, confermato_il = now();
  return true;
end $$;
create or replace function public.cliente_avviso_togli(_id uuid) returns boolean
language sql security definer set search_path to 'public','pg_catalog' as $$
  with t as (update public.avvisi_clienti set attivo = false
    where id = _id and lower(email) = public._cliente_email() returning 1) select exists (select 1 from t)
$$;

-- ---------- si riempie da sola: chi chiede un preventivo ----------
create or replace function public.rubrica_da_richiesta() returns trigger
language plpgsql security definer set search_path to 'public','auth','pg_catalog' as $$
declare j jsonb := to_jsonb(new); v_uid uuid := auth.uid();
begin
  -- «Manda anche a questa»: la copia la fa il server, il cliente si riconosce dall'email
  if v_uid is null and j->>'mandata_da' is not null then
    select u.id into v_uid from auth.users u join public.clienti c on c.user_id = u.id
     where lower(u.email) = lower(j->>'email') and u.email_confirmed_at is not null limit 1;
  end if;
  if v_uid is not null then
    perform public._cliente_metti(v_uid, coalesce(j->>'impresa_id', j->>'professionista_id')::bigint, 'preventivo');
  end if;
  return null;
exception when others then return null;   -- la richiesta parte comunque
end $$;
drop trigger if exists rubrica_da_richiesta on public.preventivi;
create trigger rubrica_da_richiesta after insert on public.preventivi for each row execute function public.rubrica_da_richiesta();
drop trigger if exists rubrica_da_richiesta on public.incarichi_richieste;
create trigger rubrica_da_richiesta after insert on public.incarichi_richieste for each row execute function public.rubrica_da_richiesta();

-- ---------- chi puo' chiamare cosa ----------
revoke all on function public._cliente_email(), public._cliente_accendi_avvisi(uuid), public._cliente_metti(uuid,bigint,text),
  public.crea_profilo_cliente(), public.imprese_niente_clienti(), public.rubrica_da_richiesta() from public, anon, authenticated;
revoke all on function public.cliente_salva(bigint), public.cliente_contatto(bigint,text), public.cliente_togli(bigint),
  public.cliente_rubrica_lista(), public.cliente_cerca(text[],text,text), public.cliente_richieste(), public.cliente_avvisi(),
  public.cliente_avviso_metti(text,text,text,text,text,text), public.cliente_avviso_togli(uuid) from public, anon;
grant execute on function public.cliente_salva(bigint), public.cliente_contatto(bigint,text), public.cliente_togli(bigint),
  public.cliente_rubrica_lista(), public.cliente_cerca(text[],text,text), public.cliente_richieste(), public.cliente_avvisi(),
  public.cliente_avviso_metti(text,text,text,text,text,text), public.cliente_avviso_togli(uuid) to authenticated;
