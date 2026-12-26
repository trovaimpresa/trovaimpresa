-- 26 dic 2026 — L'APPUNTAMENTO fra impresa e cliente (preventivi E incarichi_richieste). ESEGUITO il 26 dic 2026.
-- Una colonna sola, `appuntamento` (jsonb), vuota = mai proposto:
--   { stato: 'proposto' | 'altro_giorno' | 'fissato' | 'annullato',
--     giorno: '2027-01-07', ora: '09:30',      il giorno di cui si parla
--     dove: 'Via Roma 12, Rieti',              lo scrive il cliente quando dice «Va bene»
--     vuole: { giorno, quando: 'mattina'|'pomeriggio' },   solo con 'altro_giorno'
--     da: 'impresa'|'cliente',                 chi ha fatto l'ultima mossa
--     il: '...Z',                              quando (serve anche da «versione»: due mosse insieme non si pestano)
--     oggi: '2026-12-26', n: 3 }               freno: mosse fatte in quel giorno
-- La scrive SOLO netlify/functions/appuntamento.js: dal browser si legge e basta.
alter table public.preventivi add column if not exists appuntamento jsonb;
alter table public.incarichi_richieste add column if not exists appuntamento jsonb;
grant select (appuntamento) on public.preventivi to authenticated;
grant select (appuntamento) on public.incarichi_richieste to authenticated;
-- ⛔ «with (security_invoker = true)» va riscritto sempre: senza, replace lo toglie
create or replace view public.preventivi_safe with (security_invoker = true) as
 select id, impresa_id, nome, tipo_lavoro, descrizione, created_at, cognome, risposta, prezzo_min, prezzo_max,
        risposta_at, stato, citta, via, piano, mq, categoria_lavoro, voci_lavoro, validita_giorni, iva_inclusa,
        note_aggiuntive, data_preferita, urgenza, budget, foto, allegati, visto_il,
        esito, esito_il, non_posso_avviso_at, contatto, appuntamento
   from public.preventivi;

-- c'e' ancora un appuntamento in ballo? (proposto, da rifare o fissato, e il giorno non e' passato)
create or replace function public.appuntamento_vivo(a jsonb) returns boolean
language sql stable set search_path to 'public', 'pg_catalog' as $$
  select coalesce(a->>'stato' in ('proposto','altro_giorno','fissato')
    and greatest(a->>'giorno', a#>>'{vuole,giorno}') >= to_char(now() at time zone 'Europe/Rome', 'YYYY-MM-DD'), false)
$$;

-- dal browser non si cambia (come codice, conversazione ed email)
create or replace function public.richiesta_proteggi_codici() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user in ('anon','authenticated') then
    if tg_op = 'INSERT' then new.mandata_da := null; new.chat_conv := null; new.appuntamento := null;
    else
      new.mandata_da := old.mandata_da; new.token_cliente := old.token_cliente;
      new.chat_conv := old.chat_conv; new.email := old.email; new.appuntamento := old.appuntamento;
    end if;
  end if;
  return new;
end $$;

-- «Elimina» su una richiesta con l'appuntamento ancora in ballo: il cliente resterebbe ad aspettare.
-- Solo dal browser: l'account che si cancella e la pulizia (service_role) passano.
create or replace function public.appuntamento_ferma_elimina() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user = 'authenticated' and public.appuntamento_vivo(old.appuntamento) then
    raise exception 'C''è un appuntamento con il cliente: prima annullalo, poi elimina la richiesta.' using errcode = 'TI002';
  end if;
  return old;
end $$;
drop trigger if exists appuntamento_ferma_elimina on public.preventivi;
create trigger appuntamento_ferma_elimina before delete on public.preventivi for each row execute function public.appuntamento_ferma_elimina();
drop trigger if exists appuntamento_ferma_elimina on public.incarichi_richieste;
create trigger appuntamento_ferma_elimina before delete on public.incarichi_richieste for each row execute function public.appuntamento_ferma_elimina();
revoke all on function public.appuntamento_ferma_elimina() from public, anon, authenticated;

-- «Le mie richieste» nel pannello del cliente: `app` solo se e' ancora in ballo
create or replace function public.cliente_richieste() returns jsonb
language sql stable security definer set search_path to 'public', 'pg_catalog' as $$
with e as (select public._cliente_email() m), t as (
select p.token_cliente tk, coalesce(nullif(i.nome_attivita,''), i.nome) nome, p.tipo_lavoro lavoro, p.created_at q, p.esito, p.risposta_at, p.appuntamento ap
from public.preventivi p join e on lower(p.email) = e.m left join public.imprese i on i.id = p.impresa_id
union all
select p.token_cliente, coalesce(nullif(i.nome_attivita,''), i.nome), p.prestazione, p.created_at, p.esito, p.risposta_at, p.appuntamento
from public.incarichi_richieste p join e on lower(p.email) = e.m left join public.imprese i on i.id = p.professionista_id
order by q desc limit 100)
select coalesce(jsonb_agg(jsonb_build_object('t', tk, 'nome', nome, 'lavoro', lavoro, 'quando', q, 'esito', esito,
'risposta', risposta_at is not null,
'app', case when public.appuntamento_vivo(ap) then jsonb_build_object('stato', ap->'stato', 'giorno', ap->'giorno', 'ora', ap->'ora') end) order by q desc), '[]'::jsonb) from t
$$;
