-- =====================================================================
-- TrovaImpresa — IL CONTATORE DI EMILIA (16 dic 2026)
-- Quante domande al giorno riceve ogni Emilia, quante a voce, quante
-- finiscono nella Casella. Sicuro da rilanciare.
--
-- Le domande si contano da quello che si registra GIA':
--   sito      → ai_orienta_uso (chiave 'TUTTI')
--   pannelli  → ai_richieste (azione 'supporto')
--   gestionale→ gest_chat_messaggi (ruolo 'utente')
--   star      → emilia_star_messaggi
--   operaio   → emilia_operaio_messaggi
--   consiglia → emilia_consiglia_uso (chiave 'TUTTI')
-- Nuova SOLO la voce: emilia_voce_giorno = posto + giorno + quante.
-- Niente nomi, niente testi delle domande.
-- ⛔ Chiuse: solo il server (service_role), come emilia_non_so.
-- =====================================================================

create table if not exists public.emilia_voce_giorno (
  giorno  date    not null,
  posto   text    not null check (posto in ('sito','pannelli','gestionale','star','operaio','consiglia')),
  quante  integer not null default 0,
  primary key (giorno, posto)
);
alter table public.emilia_voce_giorno enable row level security;
revoke all on public.emilia_voce_giorno from anon, authenticated;

create or replace function public.emilia_voce_segna(_posto text)
returns void language plpgsql security definer set search_path = public, pg_catalog as $$
begin
  if _posto not in ('sito','pannelli','gestionale','star','operaio','consiglia') then return; end if;
  insert into public.emilia_voce_giorno(giorno, posto, quante)
       values ((now() at time zone 'Europe/Rome')::date, _posto, 1)
  on conflict (giorno, posto) do update set quante = public.emilia_voce_giorno.quante + 1
    where public.emilia_voce_giorno.quante < 5000;   -- tetto contro lo spam
  delete from public.emilia_voce_giorno where giorno < current_date - 120;
end $$;
revoke all on function public.emilia_voce_segna(text) from public, anon, authenticated;
grant execute on function public.emilia_voce_segna(text) to service_role;

-- La tabella del pannello admin: una riga per giorno e per posto.
-- casella = «mandalo all'assistenza» (emilia_casella: origine gestionale = gestionale
--           e app operaio insieme; il resto = pannelli) + «non lo so» (emilia_non_so).
create or replace function public.emilia_contatore(_giorni integer default 30)
returns table(giorno date, posto text, domande integer, a_voce integer, in_casella integer)
language sql stable security definer set search_path = public, pg_catalog as $$
  with g as (select (now() at time zone 'Europe/Rome')::date - n as giorno
               from generate_series(0, greatest(1, least(_giorni, 120)) - 1) n),
  p(posto) as (values ('sito'),('pannelli'),('gestionale'),('star'),('operaio'),('consiglia')),
  d as (
    select giorno, 'sito'::text posto, sum(quante)::int n from public.ai_orienta_uso where chiave = 'TUTTI' group by 1
    union all select (creato_il at time zone 'Europe/Rome')::date, 'pannelli', count(*)::int from public.ai_richieste where azione = 'supporto' group by 1
    union all select (created_at at time zone 'Europe/Rome')::date, 'gestionale', count(*)::int from public.gest_chat_messaggi where ruolo = 'utente' group by 1
    union all select (creato_at at time zone 'Europe/Rome')::date, 'star', count(*)::int from public.emilia_star_messaggi group by 1
    union all select (creato_at at time zone 'Europe/Rome')::date, 'operaio', count(*)::int from public.emilia_operaio_messaggi group by 1
    union all select giorno, 'consiglia', sum(quante)::int from public.emilia_consiglia_uso where chiave = 'TUTTI' group by 1
  ),
  v as (select giorno, posto, quante n from public.emilia_voce_giorno),
  c as (
    select (c.created_at at time zone 'Europe/Rome')::date giorno,
           case when s.origine = 'gestionale' then 'gestionale' else 'pannelli' end posto, count(*)::int n
      from public.emilia_casella c join public.supporto_messaggi s on s.id = c.msg_id group by 1, 2
    union all
    select (created_at at time zone 'Europe/Rome')::date,
           case dove when 'pannello' then 'pannelli' else dove end, count(*)::int
      from public.emilia_non_so group by 1, 2
  )
  select g.giorno, p.posto,
         coalesce((select sum(n) from d where d.giorno = g.giorno and d.posto = p.posto), 0)::int,
         coalesce((select sum(n) from v where v.giorno = g.giorno and v.posto = p.posto), 0)::int,
         coalesce((select sum(n) from c where c.giorno = g.giorno and c.posto = p.posto), 0)::int
    from g cross join p
   order by g.giorno desc, p.posto
$$;
revoke all on function public.emilia_contatore(integer) from public, anon, authenticated;
grant execute on function public.emilia_contatore(integer) to service_role;

select 'emilia_contatore pronto' as esito;
