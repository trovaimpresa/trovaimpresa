-- =====================================================================
-- «CONDOMINIO» dentro «La mia casa» (pannello del cliente) — 26 dicembre 2026, deciso con Alex
-- Il piccolo condominio senza amministratore: chi ha pagato e chi deve dare a chi.
--  · `cliente_condominio`        come si dividono le spese (una riga per cliente)
--  · `cliente_condominio_chi`    i proprietari, da 2 a 8 (oltre 8 l'amministratore e' obbligatorio: art. 1129 c.c.)
--  · `cliente_condominio_mosse`  le spese e i «Pagato»
-- Le parti di ogni spesa (quote, in CENTESIMI) le calcola la pagina e restano scritte com'erano:
-- cambiare i millesimi dopo non tocca le spese gia' segnate. Qui si controlla solo che la somma torni.
-- ⛔ Dei vicini solo il nome: niente telefono, niente email. Lo vede solo chi l'ha scritto.
-- ⛔ Dal browser si passa SOLO dalle funzioni cliente_condominio*: guardano sempre auth.uid().
-- Va lanciato DOPO sql/2026-12-26-cliente-casa.sql. Si puo' rilanciare senza danni.
-- =====================================================================
create table if not exists public.cliente_condominio (
  user_id  uuid primary key references public.clienti(user_id) on delete cascade,
  dividi   text not null check (dividi in ('millesimi','uguali')),
  creato_il timestamptz not null default now()
);
create table if not exists public.cliente_condominio_chi (
  id       bigint generated always as identity primary key,
  user_id  uuid not null references public.cliente_condominio(user_id) on delete cascade,
  nome     text not null check (length(nome) between 1 and 40),
  io       boolean not null default false,
  millesimi numeric(7,3) check (millesimi > 0 and millesimi < 1000),
  unique (user_id, id)
);
create unique index if not exists cliente_condominio_io on public.cliente_condominio_chi (user_id) where io;
create table if not exists public.cliente_condominio_mosse (
  id       bigint generated always as identity primary key,
  user_id  uuid not null references public.cliente_condominio(user_id) on delete cascade,
  titolo   text check (length(titolo) between 2 and 80),      -- null = «Pagato»
  data     date not null,
  cent     bigint not null check (cent between 1 and 99999999),
  da       bigint not null,                                   -- chi ha pagato
  a        bigint,                                            -- solo «Pagato»: chi ha ricevuto
  come     text check (come in ('millesimi','uguali','io')),
  quote    jsonb,                                             -- solo spese: {"id del proprietario": centesimi}
  creato_il timestamptz not null default clock_timestamp(),
  foreign key (user_id, da) references public.cliente_condominio_chi(user_id, id),
  foreign key (user_id, a)  references public.cliente_condominio_chi(user_id, id),
  check ((titolo is null and a is not null and a <> da and quote is null) or (titolo is not null and a is null and quote is not null and come is not null))
);
create index if not exists cliente_condominio_mosse_mie on public.cliente_condominio_mosse (user_id, creato_il desc);
create index if not exists cliente_condominio_mosse_da on public.cliente_condominio_mosse (user_id, da);
create index if not exists cliente_condominio_mosse_a on public.cliente_condominio_mosse (user_id, a);

alter table public.cliente_condominio enable row level security;
alter table public.cliente_condominio_chi enable row level security;
alter table public.cliente_condominio_mosse enable row level security;
revoke all on public.cliente_condominio, public.cliente_condominio_chi, public.cliente_condominio_mosse from public, anon, authenticated;
grant select, insert, update, delete on public.cliente_condominio, public.cliente_condominio_chi, public.cliente_condominio_mosse to service_role;

-- ---------- quanto avanza (+) o deve (-) ognuno, in centesimi: la somma fa sempre zero ----------
create or replace function public._condominio_saldi(_uid uuid) returns table (chi bigint, saldo bigint)
language sql stable security definer set search_path to 'public','pg_catalog' as $$
  select c.id, coalesce((select sum(m.cent) from public.cliente_condominio_mosse m where m.user_id = _uid and m.da = c.id), 0)::bigint
    - coalesce((select sum(m.cent) from public.cliente_condominio_mosse m where m.user_id = _uid and m.a = c.id), 0)::bigint
    - coalesce((select sum((m.quote->>c.id::text)::bigint) from public.cliente_condominio_mosse m where m.user_id = _uid and m.quote ? c.id::text), 0)::bigint
  from public.cliente_condominio_chi c where c.user_id = _uid
$$;

create or replace function public.cliente_condominio_leggi() returns jsonb
language sql stable security definer set search_path to 'public','pg_catalog' as $$
  select jsonb_build_object(
    'dividi', (select dividi from public.cliente_condominio where user_id = auth.uid()),
    'chi', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'nome', c.nome, 'io', c.io, 'mill', c.millesimi, 'saldo', s.saldo) order by c.io desc, c.id)
      from public.cliente_condominio_chi c join public._condominio_saldi(auth.uid()) s on s.chi = c.id where c.user_id = auth.uid()), '[]'::jsonb),
    'mosse', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'titolo', m.titolo, 'data', m.data, 'cent', m.cent, 'da', m.da, 'a', m.a,
        'come', m.come, 'quote', m.quote) order by m.creato_il desc, m.id desc)
      from public.cliente_condominio_mosse m where m.user_id = auth.uid()), '[]'::jsonb))
$$;

-- ---------- chi siete: [{id?, nome, mill?}], il primo e' il cliente ----------
create or replace function public.cliente_condominio_salva(_dividi text, _chi jsonb) returns boolean
language plpgsql security definer set search_path to 'public','pg_catalog' as $$
declare u uuid := auth.uid(); n int; x jsonb; i int := 0; v_id bigint; v_nome text; v_mill numeric; somma numeric := 0; tieni bigint[] := '{}'; nomi text[] := '{}'; v_primo bigint;
begin
  if not exists (select 1 from public.clienti where user_id = u) then return false; end if;
  if _dividi is null or _dividi not in ('millesimi','uguali') then raise exception 'Scegli come dividete le spese.' using errcode = 'P0001'; end if;
  if jsonb_typeof(_chi) is distinct from 'array' then raise exception 'Scrivi chi siete.' using errcode = 'P0001'; end if;
  n := jsonb_array_length(_chi);
  if n < 2 or n > 8 then raise exception 'Qui potete essere da 2 a 8 proprietari.' using errcode = 'P0001'; end if;
  insert into public.cliente_condominio (user_id, dividi) values (u, _dividi) on conflict (user_id) do update set dividi = excluded.dividi;
  select id into v_primo from public.cliente_condominio_chi where user_id = u and io;
  for x in select * from jsonb_array_elements(_chi) loop
    i := i + 1; v_nome := left(btrim(coalesce(x->>'nome','')),40); v_id := (x->>'id')::bigint; v_mill := null;
    if v_nome = '' then raise exception 'Scrivi il nome di tutti.' using errcode = 'P0001'; end if;
    if lower(v_nome) = any(nomi) then raise exception 'Due hanno lo stesso nome: aggiungi qualcosa per distinguerli.' using errcode = 'P0001'; end if;
    nomi := nomi || lower(v_nome);
    if _dividi = 'millesimi' then
      v_mill := round((x->>'mill')::numeric,3);
      if v_mill is null or v_mill <= 0 or v_mill >= 1000 then raise exception 'Scrivi i millesimi di tutti.' using errcode = 'P0001'; end if;
      somma := somma + v_mill;
    end if;
    if i = 1 then v_id := v_primo; elsif v_id = v_primo then v_id := null; end if;
    if v_id is null then
      insert into public.cliente_condominio_chi (user_id, nome, io, millesimi) values (u, v_nome, i = 1, v_mill) returning id into v_id;
    else
      -- con le parti uguali i millesimi scritti prima restano: servono se si torna indietro
      update public.cliente_condominio_chi set nome = v_nome, millesimi = coalesce(v_mill, millesimi) where id = v_id and user_id = u;
      if not found then raise exception 'Questo proprietario non c''è più: riapri la pagina.' using errcode = 'P0001'; end if;
    end if;
    tieni := tieni || v_id;
  end loop;
  if _dividi = 'millesimi' and somma <> 1000 then
    raise exception 'I millesimi insieme devono fare 1000: adesso fanno %.', replace(trim_scale(somma)::text,'.',',') using errcode = 'P0001'; end if;
  if exists (select 1 from public.cliente_condominio_chi c join public.cliente_condominio_mosse m on m.user_id = u and (m.da = c.id or m.a = c.id or m.quote ? c.id::text)
      where c.user_id = u and c.id <> all(tieni)) then
    raise exception 'Chi ha già delle spese segnate non si può togliere.' using errcode = 'P0001'; end if;
  delete from public.cliente_condominio_chi where user_id = u and id <> all(tieni);
  return true;
end $$;

-- ---------- una spesa: nuova o cambiata ----------
create or replace function public.cliente_condominio_spesa(_id bigint, _titolo text, _data date, _cent bigint, _da bigint, _come text, _quote jsonb) returns boolean
language plpgsql security definer set search_path to 'public','pg_catalog' as $$
declare u uuid := auth.uid(); t text := left(btrim(coalesce(_titolo,'')),80);
begin
  perform 1 from public.cliente_condominio where user_id = u for update; if not found then return false; end if;
  if length(t) < 2 then raise exception 'Scrivi per cosa è la spesa.' using errcode = 'P0001'; end if;
  if _data is null or _data > current_date + 1 or _data < date '1990-01-01' then raise exception 'Scegli quando è stata pagata.' using errcode = 'P0001'; end if;
  if _cent is null or _cent < 1 or _cent > 99999999 then raise exception 'Scrivi quanto è costata.' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.cliente_condominio_chi where user_id = u and id = _da) then raise exception 'Scegli chi ha pagato.' using errcode = 'P0001'; end if;
  if _come is null or _come not in ('millesimi','uguali','io') then raise exception 'Scegli come la dividete.' using errcode = 'P0001'; end if;
  if jsonb_typeof(_quote) is distinct from 'object' or _quote = '{}'::jsonb then raise exception 'Scegli fra chi si divide.' using errcode = 'P0001'; end if;
  if exists (select 1 from jsonb_each_text(_quote) q where q.value !~ '^\d{1,8}$' or not exists (select 1 from public.cliente_condominio_chi c where c.user_id = u and c.id::text = q.key)) then
    raise exception 'Le parti non vanno bene.' using errcode = 'P0001'; end if;
  if (select sum(q.value::bigint) from jsonb_each_text(_quote) q) <> _cent then raise exception 'Le parti insieme non fanno il totale.' using errcode = 'P0001'; end if;
  if _id is null then
    if (select count(*) from public.cliente_condominio_mosse where user_id = u) >= 2000 then raise exception 'Hai già 2000 righe: prima togline qualcuna.' using errcode = 'P0001'; end if;
    insert into public.cliente_condominio_mosse (user_id, titolo, data, cent, da, come, quote) values (u, t, _data, _cent, _da, _come, _quote);
    return true;
  end if;
  update public.cliente_condominio_mosse set titolo = t, data = _data, cent = _cent, da = _da, come = _come, quote = _quote where id = _id and user_id = u and titolo is not null;
  return found;
end $$;

-- ---------- «Pagato»: solo se quel debito c'e' ancora (due tocchi, o due telefoni, non pagano due volte) ----------
create or replace function public.cliente_condominio_pagato(_da bigint, _a bigint, _cent bigint, _data date) returns boolean
language plpgsql security definer set search_path to 'public','pg_catalog' as $$
declare u uuid := auth.uid();
begin
  perform 1 from public.cliente_condominio where user_id = u for update; if not found then return false; end if;
  if _data is null or _data > current_date + 1 or _data < current_date - 1 then raise exception 'La data non va bene.' using errcode = 'P0001'; end if;
  if _cent is null or _cent < 1 or not exists (select 1 from public._condominio_saldi(u) where chi = _da and saldo <= -_cent)
     or not exists (select 1 from public._condominio_saldi(u) where chi = _a and saldo >= _cent) then
    raise exception 'Il conto è cambiato: riapri la pagina.' using errcode = 'P0001'; end if;
  insert into public.cliente_condominio_mosse (user_id, data, cent, da, a) values (u, _data, _cent, _da, _a);
  return true;
end $$;
create or replace function public.cliente_condominio_togli(_id bigint) returns boolean
language sql security definer set search_path to 'public','pg_catalog' as $$
  with t as (delete from public.cliente_condominio_mosse where id = _id and user_id = auth.uid() returning 1) select exists (select 1 from t)
$$;

revoke all on function public._condominio_saldi(uuid) from public, anon, authenticated;
revoke all on function public.cliente_condominio_leggi(), public.cliente_condominio_salva(text,jsonb), public.cliente_condominio_spesa(bigint,text,date,bigint,bigint,text,jsonb),
  public.cliente_condominio_pagato(bigint,bigint,bigint,date), public.cliente_condominio_togli(bigint) from public, anon;
grant execute on function public.cliente_condominio_leggi(), public.cliente_condominio_salva(text,jsonb), public.cliente_condominio_spesa(bigint,text,date,bigint,bigint,text,jsonb),
  public.cliente_condominio_pagato(bigint,bigint,bigint,date), public.cliente_condominio_togli(bigint) to authenticated;
