/* ============================================================================
   «CANTIERE» — i lavori da fare che il capo manda alla squadra (23 dic 2026)
   Un cantiere (gest_lavori) puo' avere tanti lavori da fare, ognuno col suo
   giorno, le sue persone e le SUE foto (gest_foto.compito_id).
     · il capo legge e scrive la tabella; tutto si modifica ed elimina (Cestino)
     · l'operaio NON tocca la tabella: passa da tre funzioni che gli danno solo
       i lavori suoi, senza importi, e gli fanno segnare solo iniziato e finito
   Si puo' rilanciare senza fare danni.
   ============================================================================ */
create table if not exists public.gest_compiti (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  lavoro_id     uuid not null references public.gest_lavori(id) on delete cascade,
  testo         text not null check (length(btrim(testo)) between 1 and 4000),
  giorno        date not null,
  persone       uuid[] not null default '{}',
  stato         text not null default 'da_fare' check (stato in ('da_fare','iniziato','finito')),
  iniziato_il   timestamptz,
  iniziato_da   uuid,
  finito_il     timestamptz,
  finito_da     uuid,
  segnato_il    timestamptz,                       /* ultimo tocco dell'operaio (ora del server) */
  created_at    timestamptz not null default now(),
  modificato_il timestamptz not null default now(), /* ultima modifica del capo */
  eliminato_il  timestamptz
);
create index if not exists gest_compiti_capo on public.gest_compiti(user_id, giorno);
create index if not exists gest_compiti_lavoro on public.gest_compiti(lavoro_id);
create index if not exists gest_compiti_persone on public.gest_compiti using gin(persone);

alter table public.gest_compiti enable row level security;
drop policy if exists gest_compiti_owner on public.gest_compiti;
create policy gest_compiti_owner on public.gest_compiti for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.gest_compiti from anon;
grant select, insert, update, delete on public.gest_compiti to authenticated;

drop trigger if exists trg_gest_piano on public.gest_compiti;
create trigger trg_gest_piano before insert or delete or update on public.gest_compiti
  for each row execute function public.gest_blocco_piano('user_id');
drop trigger if exists trg_gest_stesso_padrone on public.gest_compiti;
create trigger trg_gest_stesso_padrone before insert or update on public.gest_compiti
  for each row execute function public.gest_stesso_padrone();

/* --- le foto: ognuna sa di quale lavoro da fare e' ------------------------- */
alter table public.gest_foto add column if not exists compito_id uuid references public.gest_compiti(id) on delete set null;
alter table public.gest_foto add column if not exists caricata_da uuid;
alter table public.gest_foto alter column caricata_da set default auth.uid();
create index if not exists gest_foto_compito on public.gest_foto(compito_id) where compito_id is not null;

/* il cantiere della foto e' sempre quello del suo lavoro, e chi l'ha messa lo dice il database */
create or replace function public.gest_foto_compito() returns trigger
language plpgsql security definer set search_path to 'public','pg_catalog' as $$
declare v_lav uuid;
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null then new.caricata_da := auth.uid(); end if;
    if new.compito_id is not null then
      select lavoro_id into v_lav from public.gest_compiti where id = new.compito_id and user_id = new.user_id;
      if v_lav is null then raise exception 'Questo lavoro non c''è più.'; end if;
      new.lavoro_id := v_lav;
      /* l'operaio mette foto solo sui lavori suoi, e mai come «foto del capo» */
      if auth.uid() is not null and auth.uid() <> new.user_id then
        if not public.gest_compito_mio(new.compito_id) then raise exception 'Questo lavoro non è fra i tuoi.'; end if;
        if coalesce(new.tipo,'') not in ('lavoro','fatto') then raise exception 'Foto non valida.'; end if;
      end if;
    end if;
  end if;
  return new;
end $$;

/* il capo sposta il lavoro su un altro cantiere: le foto lo seguono */
create or replace function public.gest_compiti_sposta_foto() returns trigger
language plpgsql security definer set search_path to 'public','pg_catalog' as $$
begin
  if new.lavoro_id is distinct from old.lavoro_id then
    update public.gest_foto set lavoro_id = new.lavoro_id where compito_id = new.id and user_id = new.user_id;
  end if;
  return null;
end $$;

/* --- e' un lavoro mio? ----------------------------------------------------- */
create or replace function public.gest_compito_mio(_id uuid) returns boolean
language sql stable security definer set search_path to 'public','pg_catalog' as $$
  select exists (
    select 1 from public.gest_compiti c
      join public.gest_lavori l on l.id = c.lavoro_id and l.eliminato_il is null
      join public.gest_membri m on m.impresa_id = c.user_id and m.membro_id = auth.uid() and m.stato = 'attivo'
     where c.id = _id and c.eliminato_il is null
       and public.gest_puo_sezione(c.user_id,'lavori')
       and (m.operatore_id = any(c.persone) or m.ruolo in ('preposto','segretaria')))
$$;

drop trigger if exists gest_foto_compito on public.gest_foto;
create trigger gest_foto_compito before insert on public.gest_foto
  for each row execute function public.gest_foto_compito();
drop trigger if exists gest_compiti_sposta_foto on public.gest_compiti;
create trigger gest_compiti_sposta_foto after update on public.gest_compiti
  for each row execute function public.gest_compiti_sposta_foto();

/* --- l'elenco per l'app dell'operaio: niente importi ------------------------ */
create or replace function public.gest_compiti_miei(_impresa uuid) returns jsonb
language sql stable security definer set search_path to 'public','pg_catalog' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', c.id, 'lavoro_id', c.lavoro_id, 'testo', c.testo, 'giorno', c.giorno, 'stato', c.stato,
      'iniziato_il', c.iniziato_il, 'finito_il', c.finito_il, 'created_at', c.created_at,
      'iniziato_da', (select o.nome from public.gest_operatori o where o.id = c.iniziato_da and o.user_id = c.user_id),
      'finito_da',   (select o.nome from public.gest_operatori o where o.id = c.finito_da and o.user_id = c.user_id),
      'con', (select coalesce(jsonb_agg(o.nome order by o.nome), '[]'::jsonb) from public.gest_operatori o
               where o.id = any(c.persone) and o.user_id = c.user_id and o.eliminato_il is null and o.id is distinct from m.operatore_id),
      'foto', (select count(*) from public.gest_foto f where f.compito_id = c.id and f.eliminato_il is null),
      'descrizione', l.descrizione,
      'cliente', case when public.gest_puo_sezione(c.user_id,'clienti') then k.nome end,
      'dove', coalesce(nullif(btrim(l.dove),''),
               nullif(concat_ws(', ', nullif(btrim(k.indirizzo),''),
                 nullif(btrim(concat_ws(' ', nullif(btrim(k.cap),''), nullif(btrim(k.citta),''), case when nullif(btrim(k.prov),'') is not null then '('||upper(btrim(k.prov))||')' end)),'')),'')),
      'dove_lat', l.dove_lat, 'dove_lon', l.dove_lon, 'dove_geo', l.dove_geo
    ) order by c.created_at desc), '[]'::jsonb)
    from public.gest_compiti c
    join public.gest_lavori l on l.id = c.lavoro_id and l.eliminato_il is null
    left join public.gest_clienti k on k.id = l.cliente_id
    join public.gest_membri m on m.impresa_id = c.user_id and m.membro_id = auth.uid() and m.stato = 'attivo'
   where c.user_id = _impresa and c.eliminato_il is null
     and public.gest_puo_sezione(c.user_id,'lavori')
     and (m.operatore_id = any(c.persone) or m.ruolo in ('preposto','segretaria'))
     and (c.stato <> 'finito' or c.finito_il > now() - interval '30 days')
$$;

/* --- iniziato / finito / torna indietro ------------------------------------- */
/* _quando: l'ora vera del tocco, se in cantiere mancava la rete (massimo 3 giorni fa) */
create or replace function public.gest_compito_segna(_id uuid, _azione text, _quando timestamptz default null) returns jsonb
language plpgsql security definer set search_path to 'public','pg_catalog' as $$
declare r public.gest_compiti; v_op uuid; t timestamptz;
begin
  if not public.gest_compito_mio(_id) then raise exception 'Questo lavoro non è più fra i tuoi.' using errcode='42501'; end if;
  select * into r from public.gest_compiti where id = _id for update;
  v_op := public.gest_mio_operatore(r.user_id);
  t := case when _quando is null or _quando > now() or _quando < now() - interval '3 days' then now() else _quando end;
  if _azione = 'iniziato' then
    if r.stato = 'da_fare' then
      update public.gest_compiti set stato='iniziato', iniziato_il=t, iniziato_da=v_op, segnato_il=now() where id=_id returning * into r;
    end if;
  elsif _azione = 'finito' then
    if r.stato <> 'finito' then
      update public.gest_compiti set stato='finito', finito_il=t, finito_da=v_op, segnato_il=now() where id=_id returning * into r;
    end if;
  elsif _azione = 'non_finito' then
    if r.stato = 'finito' then
      update public.gest_compiti set stato=case when iniziato_il is null then 'da_fare' else 'iniziato' end, finito_il=null, finito_da=null, segnato_il=now() where id=_id returning * into r;
    end if;
  elsif _azione = 'non_iniziato' then
    if r.stato = 'iniziato' then
      update public.gest_compiti set stato='da_fare', iniziato_il=null, iniziato_da=null, segnato_il=now() where id=_id returning * into r;
    end if;
  else raise exception 'Azione non valida.'; end if;
  return jsonb_build_object('id', r.id, 'stato', r.stato, 'iniziato_il', r.iniziato_il, 'finito_il', r.finito_il);
end $$;

/* --- l'operaio toglie una foto SUA (va nel Cestino del capo) ---------------- */
create or replace function public.gest_compito_foto_togli(_foto uuid) returns boolean
language plpgsql security definer set search_path to 'public','pg_catalog' as $$
begin
  update public.gest_foto f set eliminato_il = now()
   where f.id = _foto and f.eliminato_il is null and f.compito_id is not null
     and f.caricata_da = auth.uid() and f.tipo in ('lavoro','fatto')
     and public.gest_compito_mio(f.compito_id);
  return found;
end $$;

revoke all on function public.gest_compito_mio(uuid), public.gest_compiti_miei(uuid), public.gest_compito_segna(uuid,text,timestamptz), public.gest_compito_foto_togli(uuid), public.gest_foto_compito(), public.gest_compiti_sposta_foto() from public, anon;
grant execute on function public.gest_compito_mio(uuid), public.gest_compiti_miei(uuid), public.gest_compito_segna(uuid,text,timestamptz), public.gest_compito_foto_togli(uuid) to authenticated, service_role;
notify pgrst, 'reload schema';
