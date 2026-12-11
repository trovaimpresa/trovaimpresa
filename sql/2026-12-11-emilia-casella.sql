-- =====================================================================
-- TrovaImpresa — CASELLA DI EMILIA (11 dic 2026, pezzo 2)
-- Sicuro da rilanciare. ESEGUITO l'11 dic 2026.
--
-- Quando Emilia (la chat del gestionale) passa un problema all'assistenza,
-- js/gest-chat.js scrive in supporto_messaggi un messaggio che comincia con
-- «Da Emilia — ». Il trigger qui sotto lo copia in emilia_casella con lo
-- stato «aperto». Il pannello admin (admin-supporto.js) li mostra, aperti
-- e risolti; ogni mattina Claude li legge e scrive la sua nota.
--
-- ⛔ supporto_messaggi NON si tocca: il suo lucchetto resta com'è.
-- ⛔ emilia_casella è chiusa (RLS senza regole): la leggono solo le
--    funzioni del server con la chiave di servizio.
-- =====================================================================

create table if not exists public.emilia_casella (
  msg_id      bigint primary key references public.supporto_messaggi(id) on delete cascade,
  user_id     uuid,
  stato       text not null default 'aperto' check (stato in ('aperto','risolto')),
  nota        text,
  risolto_il  timestamptz,
  created_at  timestamptz not null default now()
);
alter table public.emilia_casella enable row level security;
create index if not exists emilia_casella_stato on public.emilia_casella (stato, created_at desc);

create or replace function public.emilia_casella_nuovo()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(new.da_admin, false) = false and new.messaggio like 'Da Emilia — %' then
    insert into public.emilia_casella (msg_id, user_id, created_at)
    values (new.id, new.user_id, coalesce(new.created_at, now()))
    on conflict (msg_id) do nothing;
  end if;
  return new;
end $$;

drop trigger if exists emilia_casella_nuovo on public.supporto_messaggi;
create trigger emilia_casella_nuovo after insert on public.supporto_messaggi
  for each row execute function public.emilia_casella_nuovo();

-- i messaggi di Emilia arrivati prima di questo file (se ce ne sono)
insert into public.emilia_casella (msg_id, user_id, created_at)
select id, user_id, created_at from public.supporto_messaggi
 where coalesce(da_admin,false) = false and messaggio like 'Da Emilia — %'
on conflict (msg_id) do nothing;

-- chi è il fondatore (per l'avviso sul suo telefono). Solo per il server.
create or replace function public.fondatore_uid()
returns uuid language sql stable security definer set search_path = public, auth as $$
  select id from auth.users where email = 'info@trovaimpresa.com' limit 1
$$;
revoke all on function public.fondatore_uid() from public, anon, authenticated;
revoke all on function public.emilia_casella_nuovo() from public, anon, authenticated;
