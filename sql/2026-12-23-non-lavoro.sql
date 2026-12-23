/* ============================================================================
   «NON LAVORO» (23 dic 2026) — ferie, permesso, malattia. L'operaio sceglie
   i giorni, il capo risponde.
     · sta in una tabella SUA: non e' una giornata, niente ore, niente soldi.
       Chi conta le giornate (gest_ore, gest_giornate_proposte) non la vede.
     · malattia: nessun dettaglio, nessuna nota; il capo segna solo «Ho visto»
     · l'operaio NON tocca la tabella: passa da tre funzioni che gli danno solo
       le richieste SUE. La legge solo il titolare.
   Solo aggiunte. Si puo' rilanciare senza fare danni.
   ============================================================================ */
create table if not exists public.gest_non_lavoro (
  id            uuid primary key default gen_random_uuid(),   /* lo sceglie il telefono: mandata due volte = una riga sola */
  user_id       uuid not null references auth.users(id) on delete cascade,
  operatore_id  uuid not null,                        /* la sua scheda in Squadra */
  membro_id     uuid not null,                        /* chi l'ha chiesta (utente) */
  tipo          text not null check (tipo in ('ferie','permesso','malattia')),
  giorni        date[] not null check (cardinality(giorni) between 1 and 62),
  mezza         boolean not null default false check (not mezza or tipo = 'permesso'),
  stato         text not null default 'attesa' check (stato in ('attesa','si','no')),
  motivo        text check (length(motivo) <= 300),   /* il perche' del no, se il capo lo scrive */
  created_at    timestamptz not null default now(),   /* l'ora vera del tocco, anche senza rete */
  arrivato_il   timestamptz not null default now(),
  risposto_il   timestamptz,
  check (tipo <> 'malattia' or stato <> 'no')
);
create index if not exists gest_non_lavoro_capo on public.gest_non_lavoro(user_id, created_at desc);
create index if not exists gest_non_lavoro_mie on public.gest_non_lavoro(membro_id, user_id);
create index if not exists gest_non_lavoro_giorni on public.gest_non_lavoro using gin (giorni);

alter table public.gest_non_lavoro enable row level security;
/* il titolare legge, risponde e toglie; le righe nascono solo da gest_nonlav_manda */
drop policy if exists gest_non_lavoro_legge on public.gest_non_lavoro;
create policy gest_non_lavoro_legge on public.gest_non_lavoro for select to authenticated using (user_id = auth.uid());
drop policy if exists gest_non_lavoro_risponde on public.gest_non_lavoro;
create policy gest_non_lavoro_risponde on public.gest_non_lavoro for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists gest_non_lavoro_toglie on public.gest_non_lavoro;
create policy gest_non_lavoro_toglie on public.gest_non_lavoro for delete to authenticated using (user_id = auth.uid());
revoke all on public.gest_non_lavoro from anon, authenticated;
grant select, delete on public.gest_non_lavoro to authenticated;
grant update (stato, motivo, risposto_il) on public.gest_non_lavoro to authenticated;
grant all on public.gest_non_lavoro to service_role;

/* --- le mie richieste: le ultime 60 ------------------------------------------ */
create or replace function public.gest_nonlav_mie(_impresa uuid) returns jsonb
language sql stable security definer set search_path to 'public','pg_catalog' as $$
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc), '[]'::jsonb) from (
    select r.id, r.tipo, r.giorni, r.mezza, r.stato, r.motivo, r.created_at
      from public.gest_non_lavoro r
     where r.user_id = _impresa and r.membro_id = auth.uid()
       and exists (select 1 from public.gest_membri m where m.impresa_id = _impresa and m.membro_id = auth.uid() and m.stato = 'attivo')
     order by r.created_at desc limit 60) x
$$;

/* --- manda. Torna false se c'era gia' (mandata due volte) --------------------- */
create or replace function public.gest_nonlav_manda(_impresa uuid, _id uuid, _tipo text, _giorni date[], _mezza boolean default false, _quando timestamptz default null) returns boolean
language plpgsql security definer set search_path to 'public','pg_catalog' as $$
declare m public.gest_membri; g date[]; t timestamptz;
begin
  select * into m from public.gest_membri where impresa_id = _impresa and membro_id = auth.uid() and stato = 'attivo' limit 1;
  if m.impresa_id is null or m.operatore_id is null then
    raise exception 'Non hai il permesso per questa cosa.' using errcode='42501';
  end if;
  if _id is null or _tipo is null or _tipo not in ('ferie','permesso','malattia') then raise exception 'Scegli ferie, permesso o malattia.'; end if;
  select array_agg(distinct x order by x) into g from unnest(_giorni) x where x is not null;
  if g is null then raise exception 'Tocca almeno un giorno.'; end if;
  if cardinality(g) > 62 then raise exception 'Sono troppi giorni: mandali in due volte.'; end if;
  if g[1] < current_date - 62 or g[cardinality(g)] > current_date + 400 then raise exception 'Questi giorni sono troppo lontani.'; end if;
  /* due telefoni, o due tocchi: uno alla volta */
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || _impresa::text, 7));
  if exists (select 1 from public.gest_non_lavoro where id = _id) then return false; end if;
  /* la malattia puo' arrivare durante le ferie; il resto non si chiede due volte */
  if exists (select 1 from public.gest_non_lavoro r where r.user_id = _impresa and r.membro_id = auth.uid() and r.stato <> 'no' and r.giorni && g
              and (_tipo <> 'malattia' or r.tipo = 'malattia')) then
    raise exception 'In quei giorni c''è già una richiesta.';
  end if;
  t := case when _quando is null or _quando > now() or _quando < now() - interval '3 days' then now() else _quando end;
  insert into public.gest_non_lavoro (id, user_id, operatore_id, membro_id, tipo, giorni, mezza, created_at)
    values (_id, _impresa, m.operatore_id, auth.uid(), _tipo, g, coalesce(_mezza,false) and _tipo = 'permesso', t);
  return true;
end $$;

/* --- toglie una richiesta SUA, se il capo non ha ancora risposto --------------- */
create or replace function public.gest_nonlav_togli(_id uuid) returns boolean
language plpgsql security definer set search_path to 'public','pg_catalog' as $$
begin
  delete from public.gest_non_lavoro r
   where r.id = _id and r.membro_id = auth.uid() and r.stato = 'attesa'
     and exists (select 1 from public.gest_membri m where m.impresa_id = r.user_id and m.membro_id = auth.uid() and m.stato = 'attivo');
  return found;
end $$;

revoke all on function public.gest_nonlav_mie(uuid), public.gest_nonlav_manda(uuid,uuid,text,date[],boolean,timestamptz), public.gest_nonlav_togli(uuid) from public, anon;
grant execute on function public.gest_nonlav_mie(uuid), public.gest_nonlav_manda(uuid,uuid,text,date[],boolean,timestamptz), public.gest_nonlav_togli(uuid) to authenticated, service_role;
notify pgrst, 'reload schema';
