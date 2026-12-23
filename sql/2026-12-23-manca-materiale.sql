/* ============================================================================
   «MANCA MATERIALE» (23 dic 2026) — l'operaio scrive o detta cosa manca, il
   capo ha una lista sola di tutti i cantieri e tocca «Preso».
     · il capo legge e scrive la tabella; si modifica e si elimina (Cestino)
     · l'operaio NON tocca la tabella: passa da tre funzioni che gli danno solo
       le richieste SUE. Niente prezzi.
   Solo aggiunte. Si puo' rilanciare senza fare danni.
   ============================================================================ */
create table if not exists public.gest_materiale_manca (
  id            uuid primary key default gen_random_uuid(),   /* lo sceglie il telefono: mandato due volte = una riga sola */
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  lavoro_id     uuid references public.gest_lavori(id) on delete set null,
  testo         text not null check (length(btrim(testo)) between 1 and 300),
  urgente       boolean not null default false,
  chiesto_da    uuid,                                 /* chi l'ha scritta (utente) */
  operatore_id  uuid,                                 /* la sua scheda in Squadra; vuoto = l'ha scritta il capo */
  created_at    timestamptz not null default now(),   /* l'ora vera del tocco, anche senza rete */
  arrivato_il   timestamptz not null default now(),   /* l'ora del server: uguale per le righe mandate insieme */
  preso_il      timestamptz,
  eliminato_il  timestamptz
);
create index if not exists gest_materiale_manca_capo on public.gest_materiale_manca(user_id, created_at desc);
create index if not exists gest_materiale_manca_mie on public.gest_materiale_manca(chiesto_da, user_id);
create index if not exists gest_materiale_manca_lavoro on public.gest_materiale_manca(lavoro_id);

alter table public.gest_materiale_manca enable row level security;
drop policy if exists gest_materiale_manca_owner on public.gest_materiale_manca;
create policy gest_materiale_manca_owner on public.gest_materiale_manca for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.gest_materiale_manca from anon;
grant select, insert, update, delete on public.gest_materiale_manca to authenticated;
grant all on public.gest_materiale_manca to service_role;

drop trigger if exists trg_gest_piano on public.gest_materiale_manca;
create trigger trg_gest_piano before insert or delete or update on public.gest_materiale_manca
  for each row execute function public.gest_blocco_piano('user_id');
drop trigger if exists trg_gest_stesso_padrone on public.gest_materiale_manca;
create trigger trg_gest_stesso_padrone before insert or update on public.gest_materiale_manca
  for each row execute function public.gest_stesso_padrone();

/* --- le mie richieste: quelle aperte e quelle prese negli ultimi 14 giorni --- */
create or replace function public.gest_manca_mie(_impresa uuid) returns jsonb
language sql stable security definer set search_path to 'public','pg_catalog' as $$
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc, x.testo), '[]'::jsonb) from (
    select r.id, r.lavoro_id, r.testo, r.urgente, r.created_at, r.preso_il,
           coalesce(nullif(btrim(l.descrizione),''), nullif(btrim(l.dove),'')) as cantiere
      from public.gest_materiale_manca r
      left join public.gest_lavori l on l.id = r.lavoro_id and l.eliminato_il is null
     where r.user_id = _impresa and r.chiesto_da = auth.uid() and r.eliminato_il is null
       and public.gest_puo_sezione(_impresa,'lavori')
       and (r.preso_il is null or r.preso_il > now() - interval '14 days')
     order by r.created_at desc limit 200) x
$$;

/* --- manda: _righe = [{"id":uuid,"testo":"10 sacchi di colla"},...] ----------- */
create or replace function public.gest_manca_manda(_impresa uuid, _lavoro uuid, _righe jsonb, _urgente boolean default false, _quando timestamptz default null) returns integer
language plpgsql security definer set search_path to 'public','pg_catalog' as $$
declare m public.gest_membri; v_lav uuid; t timestamptz; n integer;
begin
  select * into m from public.gest_membri where impresa_id = _impresa and membro_id = auth.uid() and stato = 'attivo' limit 1;
  if m.impresa_id is null or not public.gest_puo_sezione(_impresa,'lavori') then
    raise exception 'Non hai il permesso per questa cosa.' using errcode='42501';
  end if;
  if jsonb_typeof(_righe) is distinct from 'array' or jsonb_array_length(_righe) not between 1 and 30 then
    raise exception 'Scrivi cosa manca, al massimo 30 cose per volta.';
  end if;
  /* il cantiere vale solo se e' uno dei suoi; se nel frattempo non lo e' piu' la richiesta passa lo stesso, senza cantiere */
  select l.id into v_lav from public.gest_lavori l
   where l.id = _lavoro and l.user_id = _impresa and l.eliminato_il is null
     and (l.operatore_id = m.operatore_id or m.ruolo in ('preposto','segretaria')
          or exists (select 1 from public.gest_compiti c where c.lavoro_id = l.id and c.eliminato_il is null and m.operatore_id = any(c.persone)));
  t := case when _quando is null or _quando > now() or _quando < now() - interval '3 days' then now() else _quando end;
  insert into public.gest_materiale_manca (id, user_id, lavoro_id, testo, urgente, chiesto_da, operatore_id, created_at)
    select (r->>'id')::uuid, _impresa, v_lav, left(btrim(r->>'testo'),300), coalesce(_urgente,false), auth.uid(), m.operatore_id, t
      from jsonb_array_elements(_righe) r where length(btrim(coalesce(r->>'testo',''))) > 0
    on conflict (id) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;

/* --- toglie una richiesta SUA, se il capo non l'ha gia' presa ------------------ */
create or replace function public.gest_manca_togli(_id uuid) returns boolean
language plpgsql security definer set search_path to 'public','pg_catalog' as $$
begin
  update public.gest_materiale_manca r set eliminato_il = now()
   where r.id = _id and r.chiesto_da = auth.uid() and r.eliminato_il is null and r.preso_il is null
     and exists (select 1 from public.gest_membri m where m.impresa_id = r.user_id and m.membro_id = auth.uid() and m.stato = 'attivo');
  return found;
end $$;

revoke all on function public.gest_manca_mie(uuid), public.gest_manca_manda(uuid,uuid,jsonb,boolean,timestamptz), public.gest_manca_togli(uuid) from public, anon;
grant execute on function public.gest_manca_mie(uuid), public.gest_manca_manda(uuid,uuid,jsonb,boolean,timestamptz), public.gest_manca_togli(uuid) to authenticated, service_role;
notify pgrst, 'reload schema';
