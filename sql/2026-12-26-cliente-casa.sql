-- =====================================================================
-- «LA MIA CASA» nel pannello del cliente — 26 dicembre 2026 (deciso con Alex)
--  · `cliente_casa`      la scheda (una casa per cliente)
--  · `cliente_scadenze`  cosa ricordare e quando. I tempi NON li decidiamo noi:
--                        li mette il cliente (per la caldaia sono sul foglio del tecnico)
--  · `cliente_lavori`    i lavori fatti, segnati dal cliente
--  · `gest_avvisi_sera.casa`  questo telefono riceve anche le scadenze della casa
-- ⛔ Dal browser si passa SOLO dalle funzioni cliente_*: guardano sempre auth.uid().
-- ⛔ Il telefono di un'impresa esce solo con imprese.numero_in_rubrica.
-- Va lanciato DOPO sql/2026-12-26-clienti-rubrica.sql. Si puo' rilanciare senza danni.
-- =====================================================================
create table if not exists public.cliente_casa (
  user_id  uuid primary key references public.clienti(user_id) on delete cascade,
  tipo     text not null check (tipo in ('appartamento','indipendente','villa')),
  possesso text not null check (possesso in ('mia','affitto')),
  caldaia  text not null check (caldaia in ('gas','pellet','gasolio','condominio','no')),
  tetto    text not null check (tetto in ('io','condominio','padrone')),
  altro    text[] not null default '{}' check (altro <@ array['condizionatori','solare','cancello']),
  avviso_email boolean not null default true,
  aggiornato_il timestamptz not null default now()
);
create table if not exists public.cliente_scadenze (
  id       bigint generated always as identity primary key,
  user_id  uuid not null references public.clienti(user_id) on delete cascade,
  chiave   text check (chiave in ('caldaia','tetto','condizionatori','solare','cancello')),  -- null = aggiunta dal cliente
  titolo   text not null check (length(titolo) between 2 and 80),
  ultimo   date,
  ogni_mesi int check (ogni_mesi between 1 and 120),
  data     date,
  attiva   boolean not null default true,      -- false = nella scheda questa cosa non c'e' piu'
  avvisato int[] not null default '{}',        -- i giorni gia' avvisati per QUESTA data
  creato_il timestamptz not null default now(),
  unique (user_id, chiave)
);
create index if not exists cliente_scadenze_data on public.cliente_scadenze (data) where attiva and data is not null;
create table if not exists public.cliente_lavori (
  id       bigint generated always as identity primary key,
  user_id  uuid not null references public.clienti(user_id) on delete cascade,
  titolo   text not null check (length(titolo) between 2 and 120),
  data     date not null,
  spesa    numeric(10,2) check (spesa >= 0),
  chi      text not null check (chi in ('impresa','altro','io')),
  impresa_id bigint references public.imprese(id) on delete set null,
  nome_chi text,                               -- resta scritto anche se l'impresa se ne va
  chiave   text,                               -- da quale scadenza viene
  creato_il timestamptz not null default clock_timestamp()
);
create index if not exists cliente_lavori_miei on public.cliente_lavori (user_id, creato_il desc);
create index if not exists cliente_lavori_impresa on public.cliente_lavori (impresa_id);

alter table public.cliente_casa enable row level security;
alter table public.cliente_scadenze enable row level security;
alter table public.cliente_lavori enable row level security;
-- nessuna regola e nessun permesso: le tabelle dal browser sono chiuse, ci sono solo le funzioni
revoke all on public.cliente_casa, public.cliente_scadenze, public.cliente_lavori from anon, authenticated;
grant select, insert, update, delete on public.cliente_casa, public.cliente_scadenze, public.cliente_lavori to service_role;

alter table public.gest_avvisi_sera add column if not exists casa boolean not null default false;

-- ---------- chi chiamare per quella scadenza ----------
create or replace function public._casa_mestieri(_chiave text) returns text[] language sql immutable set search_path to 'pg_catalog' as $$
  select case _chiave
    when 'caldaia' then array['climatizzazione / caldaie','idraulica','stufe e camini']
    when 'condizionatori' then array['climatizzazione / caldaie']
    when 'solare' then array['fotovoltaico / pannelli solari','impianti elettrici']
    when 'cancello' then array['fabbro / cancelli / recinzioni','impianti elettrici']
    when 'tetto' then array['coperture / tetti','coperture e tetti','impermeabilizzazione'] end
$$;
-- prima chi l'ha fatto l'ultima volta, poi chi in rubrica fa quel mestiere
create or replace function public._casa_chi(_uid uuid, _chiave text) returns jsonb
language sql stable security definer set search_path to 'public','pg_catalog' as $$
  select jsonb_build_object('id', p.id, 'nome', coalesce(nullif(p.nome_attivita,''), p.nome),
      'telefono', case when i.numero_in_rubrica then nullif(btrim(coalesce(i.telefono,'')),'') end)
  from public.cliente_rubrica r
  join public.imprese_pubbliche p on p.id = r.impresa_id join public.imprese i on i.id = r.impresa_id
  cross join lateral (select (select max(l.creato_il) from public.cliente_lavori l
       where l.user_id = _uid and l.chiave = _chiave and l.impresa_id = p.id) gia,
     (select min(o) from unnest(public._casa_mestieri(_chiave)) with ordinality m(v,o)
       where v = lower(p.mestiere) or exists (select 1 from unnest(p.mestieri) z where lower(z) = v)) posto) x
  where _chiave is not null and r.user_id = _uid and (x.gia is not null or x.posto is not null)
  order by x.gia desc nulls last, x.posto, r.aggiornato_il desc limit 1
$$;

-- ---------- tutto quello che la pagina mostra ----------
create or replace function public.cliente_casa_leggi() returns jsonb
language sql stable security definer set search_path to 'public','pg_catalog' as $$
  select jsonb_build_object(
    'casa', (select to_jsonb(c) - 'user_id' - 'aggiornato_il' from public.cliente_casa c where c.user_id = auth.uid()),
    'scadenze', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'chiave', s.chiave, 'titolo', s.titolo, 'ultimo', s.ultimo,
        'ogni', s.ogni_mesi, 'data', s.data, 'chi', public._casa_chi(s.user_id, s.chiave)) order by s.data nulls last, s.id)
      from public.cliente_scadenze s where s.user_id = auth.uid() and s.attiva), '[]'::jsonb),
    'lavori', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'titolo', l.titolo, 'data', l.data, 'spesa', l.spesa, 'chi', l.chi,
        'impresa', p.id, 'nome', coalesce(nullif(p.nome_attivita,''), p.nome, l.nome_chi), 'citta', p.citta, 'logo', p.logo_url,
        'chiave', l.chiave) order by l.creato_il desc, l.id desc)
      from public.cliente_lavori l left join public.imprese_pubbliche p on p.id = l.impresa_id where l.user_id = auth.uid()), '[]'::jsonb))
$$;

-- ---------- la scheda della casa ----------
create or replace function public.cliente_casa_salva(_tipo text, _possesso text, _caldaia text, _tetto text, _altro text[],
  _ultimo date default null, _ogni int default null) returns boolean
language plpgsql security definer set search_path to 'public','pg_catalog' as $$
declare u uuid := auth.uid(); k text; v text[];
begin
  if not exists (select 1 from public.clienti where user_id = u) then return false; end if;
  if _ultimo is not null and (_ultimo > current_date + 1 or _ultimo < date '1990-01-01') then
    raise exception 'La data dell''ultimo controllo non va bene.' using errcode = 'P0001'; end if;
  insert into public.cliente_casa (user_id, tipo, possesso, caldaia, tetto, altro)
  values (u, _tipo, _possesso, _caldaia, _tetto, coalesce(_altro,'{}'))
  on conflict (user_id) do update set tipo = excluded.tipo, possesso = excluded.possesso, caldaia = excluded.caldaia,
    tetto = excluded.tetto, altro = excluded.altro, aggiornato_il = now();
  v := coalesce(_altro,'{}');
  if _caldaia in ('gas','pellet','gasolio') then v := array_append(v,'caldaia'); end if;
  if _tetto = 'io' then v := array_append(v,'tetto'); end if;
  update public.cliente_scadenze set attiva = (chiave = any(v)) where user_id = u and chiave is not null;
  foreach k in array array['caldaia','condizionatori','solare','cancello','tetto'] loop
    if k = any(v) then
      insert into public.cliente_scadenze (user_id, chiave, titolo) values (u, k, case k when 'caldaia' then 'Controllo della caldaia'
        when 'condizionatori' then 'Pulizia dei condizionatori' when 'solare' then 'Controllo dei pannelli solari'
        when 'cancello' then 'Controllo del cancello' else 'Controllo del tetto' end)
      on conflict (user_id, chiave) do nothing;
    end if;
  end loop;
  -- la caldaia: la data esce da «ultimo controllo» + «ogni quanto». Se il cliente non sa ogni quanto, niente data inventata
  if 'caldaia' = any(v) then
    update public.cliente_scadenze s set ultimo = _ultimo, ogni_mesi = _ogni,
        data = (_ultimo + make_interval(months => _ogni))::date, avvisato = '{}'
      where s.user_id = u and s.chiave = 'caldaia' and (s.ultimo is distinct from _ultimo or s.ogni_mesi is distinct from _ogni);
  end if;
  return true;
end $$;

-- ---------- una scadenza: nuova (solo titolo e data) o cambiata ----------
create or replace function public.cliente_scadenza_salva(_id bigint, _titolo text, _data date, _ogni int default null) returns boolean
language plpgsql security definer set search_path to 'public','pg_catalog' as $$
declare u uuid := auth.uid(); t text := left(btrim(coalesce(_titolo,'')),80);
begin
  if not exists (select 1 from public.clienti where user_id = u) then return false; end if;
  if _data is null or _data < current_date - 1 or _data > current_date + 3660 then
    raise exception 'Scegli una data da oggi in poi.' using errcode = 'P0001'; end if;
  if _id is null then
    if length(t) < 2 then raise exception 'Scrivi cosa ti dobbiamo ricordare.' using errcode = 'P0001'; end if;
    if (select count(*) from public.cliente_scadenze where user_id = u) >= 60 then
      raise exception 'Hai già 60 scadenze: prima togline una.' using errcode = 'P0001'; end if;
    insert into public.cliente_scadenze (user_id, titolo, data, ogni_mesi) values (u, t, _data, _ogni);
    return true;
  end if;
  update public.cliente_scadenze set titolo = case when chiave is null and length(t) >= 2 then t else titolo end,
      ogni_mesi = _ogni, avvisato = case when data is distinct from _data then '{}' else avvisato end, data = _data
    where id = _id and user_id = u and attiva;
  return found;
end $$;
create or replace function public.cliente_scadenza_togli(_id bigint) returns boolean
language plpgsql security definer set search_path to 'public','pg_catalog' as $$
declare n int;
begin
  -- quelle della scheda restano, senza data (= niente avviso); le altre si cancellano
  delete from public.cliente_scadenze where id = _id and user_id = auth.uid() and chiave is null; get diagnostics n = row_count;
  if n = 0 then update public.cliente_scadenze set data = null, avvisato = '{}' where id = _id and user_id = auth.uid(); get diagnostics n = row_count; end if;
  return n > 0;
end $$;

-- ---------- i lavori fatti ----------
-- l'elenco di TrovaImpresa: si cerca per nome in tutta Italia, prima chi e' gia' in rubrica
create or replace function public.cliente_trova_impresa(_nome text) returns jsonb
language sql stable security definer set search_path to 'public','pg_catalog' as $$
  with n as (select replace(replace(replace(btrim(coalesce(_nome,'')),'\',''),'%',''),'_','') q), t as (
    select p.id, coalesce(nullif(p.nome_attivita,''), p.nome) nome, p.tipo, p.mestiere, p.citta, p.logo_url logo,
      r.user_id is not null mia, coalesce(nullif(p.nome_attivita,''), p.nome) ilike n.q||'%' inizia
    from n, public.imprese_pubbliche p left join public.cliente_rubrica r on r.impresa_id = p.id and r.user_id = auth.uid()
    where length(n.q) >= 2 and exists (select 1 from public.clienti where user_id = auth.uid())
      and p.tipo in ('impresa','artigiano','professionista')
      and coalesce(p.nome_attivita,'')||' '||coalesce(p.nome,'') ilike '%'||n.q||'%'
    order by mia desc, inizia desc, nome limit 6)
  select coalesce(jsonb_agg(to_jsonb(t) order by mia desc, inizia desc, nome), '[]'::jsonb) from t
$$;
create or replace function public.cliente_lavoro_salva(_id bigint, _titolo text, _data date, _spesa numeric, _chi text,
  _impresa bigint default null, _nome text default null, _scadenza bigint default null) returns jsonb
language plpgsql security definer set search_path to 'public','pg_catalog' as $$
declare u uuid := auth.uid(); t text := left(btrim(coalesce(_titolo,'')),120); v_nome text; s public.cliente_scadenze; v_id bigint; v_nuova date;
begin
  if not exists (select 1 from public.clienti where user_id = u) then return null; end if;
  if length(t) < 2 then raise exception 'Scrivi cosa è stato fatto.' using errcode = 'P0001'; end if;
  if _data is null or _data > current_date + 1 or _data < date '1950-01-01' then raise exception 'Scegli quando è stato fatto.' using errcode = 'P0001'; end if;
  if _spesa < 0 or _spesa > 9999999 then raise exception 'La spesa non va bene.' using errcode = 'P0001'; end if;
  if _chi = 'impresa' then
    select coalesce(nullif(p.nome_attivita,''), p.nome) into v_nome from public.imprese_pubbliche p where p.id = _impresa and p.tipo in ('impresa','artigiano','professionista');
    if v_nome is null and _id is not null then   -- l'impresa non e' piu' in vista: il lavoro resta com'era
      select nome_chi into v_nome from public.cliente_lavori where id = _id and user_id = u and impresa_id is not distinct from _impresa; end if;
    if v_nome is null then raise exception 'Scegli l''impresa dall''elenco.' using errcode = 'P0001'; end if;
  elsif _chi = 'altro' then v_nome := nullif(left(btrim(coalesce(_nome,'')),80),''); end if;
  if _scadenza is not null and _id is null then
    select * into s from public.cliente_scadenze where id = _scadenza and user_id = u and attiva for update;
    if s.id is null then raise exception 'Questa scadenza non c''è più.' using errcode = 'P0001'; end if;
  end if;
  if _id is null then
    if (select count(*) from public.cliente_lavori where user_id = u) >= 1000 then raise exception 'Hai già 1000 lavori.' using errcode = 'P0001'; end if;
    insert into public.cliente_lavori (user_id, titolo, data, spesa, chi, impresa_id, nome_chi, chiave)
    values (u, t, _data, round(_spesa,2), _chi, case when _chi = 'impresa' then _impresa end, v_nome, s.chiave) returning id into v_id;
  else
    update public.cliente_lavori set titolo = t, data = _data, spesa = round(_spesa,2), chi = _chi,
      impresa_id = case when _chi = 'impresa' then _impresa end, nome_chi = v_nome where id = _id and user_id = u returning id into v_id;
    if v_id is null then return null; end if;
  end if;
  if _chi = 'impresa' and _id is null and _impresa is not null then perform public._cliente_metti(u, _impresa, 'salvato'); end if;
  if s.id is not null then   -- «Fatto»: la scadenza va avanti da sola, se si sa ogni quanto
    v_nuova := (_data + make_interval(months => s.ogni_mesi))::date;
    if s.chiave is null and s.ogni_mesi is null then delete from public.cliente_scadenze where id = s.id;
    else update public.cliente_scadenze set ultimo = _data, data = v_nuova, avvisato = '{}' where id = s.id; end if;
  end if;
  return jsonb_build_object('id', v_id, 'prossima', v_nuova);
end $$;
create or replace function public.cliente_lavoro_togli(_id bigint) returns boolean
language sql security definer set search_path to 'public','pg_catalog' as $$
  with t as (delete from public.cliente_lavori where id = _id and user_id = auth.uid() returning 1) select exists (select 1 from t)
$$;
create or replace function public.cliente_casa_email(_si boolean) returns boolean
language sql security definer set search_path to 'public','pg_catalog' as $$
  with t as (update public.cliente_casa set avviso_email = coalesce(_si,true) where user_id = auth.uid() returning 1) select exists (select 1 from t)
$$;

-- ---------- gli avvisi: li prende SOLO il server (netlify/functions/casa-avvisi.js) ----------
-- 30 giorni prima, 7 giorni prima, il giorno prima (come il gestionale). «Prendere» segna subito:
-- due giri insieme non mandano due volte. Se l'email non parte, _casa_avvisi_lascia rimette a posto.
create or replace function public.casa_avvisi_prendi(_quanti int default 40) returns jsonb
language sql security definer set search_path to 'public','auth','pg_catalog' as $$
  with oggi as (select (now() at time zone 'Europe/Rome')::date g), d as (
    select s.id, case when s.data - g <= 1 then 1 when s.data - g <= 7 then 7 else 30 end tappa, s.data - g mancano
    from public.cliente_scadenze s cross join oggi join auth.users u on u.id = s.user_id
    where s.attiva and s.data between g and g + 30 and u.email_confirmed_at is not null
      and not (s.avvisato && case when s.data - g <= 1 then array[1] when s.data - g <= 7 then array[7,1] else array[30,7,1] end)
    order by s.data, s.id limit greatest(1, least(_quanti, 200)) for update of s skip locked
  ), p as (
    update public.cliente_scadenze s set avvisato = array_append(s.avvisato, d.tappa) from d where s.id = d.id
    returning s.id, s.user_id, s.chiave, s.titolo, s.data, d.tappa, d.mancano)
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'user_id', p.user_id, 'titolo', p.titolo, 'data', p.data, 'tappa', p.tappa,
    'mancano', p.mancano, 'email', case when coalesce(k.avviso_email, true) then lower(u.email) end, 'nome', c.nome,
    'chi', public._casa_chi(p.user_id, p.chiave)) order by p.user_id, p.data), '[]'::jsonb)
  from p join auth.users u on u.id = p.user_id join public.clienti c on c.user_id = p.user_id
  left join public.cliente_casa k on k.user_id = p.user_id
$$;
create or replace function public.casa_avvisi_lascia(_id bigint, _tappa int) returns void
language sql security definer set search_path to 'public','pg_catalog' as $$
  update public.cliente_scadenze set avvisato = array_remove(avvisato, _tappa) where id = _id
$$;

-- ---------- chi puo' chiamare cosa ----------
revoke all on function public._casa_mestieri(text), public._casa_chi(uuid,text), public.casa_avvisi_prendi(int), public.casa_avvisi_lascia(bigint,int) from public, anon, authenticated;
grant execute on function public.casa_avvisi_prendi(int), public.casa_avvisi_lascia(bigint,int) to service_role;
revoke all on function public.cliente_casa_leggi(), public.cliente_casa_salva(text,text,text,text,text[],date,int), public.cliente_scadenza_salva(bigint,text,date,int),
  public.cliente_scadenza_togli(bigint), public.cliente_trova_impresa(text), public.cliente_lavoro_salva(bigint,text,date,numeric,text,bigint,text,bigint),
  public.cliente_lavoro_togli(bigint), public.cliente_casa_email(boolean) from public, anon;
grant execute on function public.cliente_casa_leggi(), public.cliente_casa_salva(text,text,text,text,text[],date,int), public.cliente_scadenza_salva(bigint,text,date,int),
  public.cliente_scadenza_togli(bigint), public.cliente_trova_impresa(text), public.cliente_lavoro_salva(bigint,text,date,numeric,text,bigint,text,bigint),
  public.cliente_lavoro_togli(bigint), public.cliente_casa_email(boolean) to authenticated;
