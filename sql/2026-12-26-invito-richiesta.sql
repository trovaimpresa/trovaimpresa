-- =====================================================================
-- 26 dicembre 2026 (chiesto da Alex)
--  · email_ha_account(): la pagina della richiesta invita al pannello solo chi non ha gia' un account
--    (cliente o impresa). SOLO service_role: da fuori direbbe chi e' iscritto.
--  · clienti.del_fondatore: l'account da cliente di Alex, nell'admin si legge «Sei tu» e non si conta.
--    Si accende a mano su Supabase: l'email non si scrive qui (il repo e' pubblico).
-- Si puo' lanciare due volte senza danni. Va DOPO 2026-12-26-admin-clienti.sql.
-- =====================================================================
create or replace function public.email_ha_account(_email text) returns boolean
language sql stable security definer set search_path to 'public','auth','pg_catalog' as $$
  select exists (select 1 from auth.users where lower(email) = lower(btrim(_email)))
      or exists (select 1 from public.imprese where lower(btrim(email)) = lower(btrim(_email)))
$$;
revoke all on function public.email_ha_account(text) from public, anon, authenticated;
grant execute on function public.email_ha_account(text) to service_role;

alter table public.clienti add column if not exists del_fondatore boolean not null default false;

create or replace function public.admin_clienti() returns jsonb
language sql stable security definer set search_path to 'public','auth','pg_catalog' as $$
  with cl as (
    select c.*, lower(u.email) em, u.email_confirmed_at conf, u.last_sign_in_at acc
      from public.clienti c join auth.users u on u.id = c.user_id
  ), imp as (
    select lower(btrim(email)) em from public.imprese where email is not null
    union select lower(u.email) from public.imprese i join auth.users u on u.id = i.user_id
  ), av as (
    select lower(btrim(a.email)) em, min(a.creato_il) creato, max(a.invitato_il) invitato, (array_agg(a.token order by a.creato_il))[1] tok,
      jsonb_agg(jsonb_build_object('citta', a.citta, 'tipo', a.tipo, 'mestiere', a.mestiere, 'etichetta', a.etichetta) order by a.creato_il desc) avvisi
      from public.avvisi_clienti a where a.attivo and a.confermato_il is not null group by 1
  )
  select jsonb_build_object(
    'registrati', coalesce((select jsonb_agg(jsonb_build_object(
        'nome', cl.nome, 'email', cl.em, 'citta', cl.citta, 'confermato', cl.conf is not null,
        'accesso', cl.acc, 'creato', cl.creato_il, 'consigli', cl.consigli,
        'tu', cl.del_fondatore,
        'invito', exists (select 1 from public.avvisi_clienti a where lower(btrim(a.email)) = cl.em and a.invitato_il < cl.creato_il),
        'rubrica', (select count(*) from public.cliente_rubrica r where r.user_id = cl.user_id),
        'casa', exists (select 1 from public.cliente_casa k where k.user_id = cl.user_id)
             or exists (select 1 from public.cliente_scadenze k where k.user_id = cl.user_id)
             or exists (select 1 from public.cliente_lavori k where k.user_id = cl.user_id)
             or exists (select 1 from public.cliente_file k where k.user_id = cl.user_id and k.pronto)
      ) order by cl.creato_il desc) from cl), '[]'::jsonb),
    'invitare', coalesce((select jsonb_agg(jsonb_build_object(
        'email', av.em, 'creato', av.creato, 'invitato', av.invitato, 'token', av.tok, 'avvisi', av.avvisi) order by av.creato desc)
      from av where av.em not in (select em from imp where em is not null) and av.em not in (select em from cl where em is not null)), '[]'::jsonb))
$$;
revoke all on function public.admin_clienti() from public, anon, authenticated;
grant execute on function public.admin_clienti() to service_role;
