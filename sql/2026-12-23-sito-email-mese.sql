-- 23 dic 2026 — L'EMAIL DI OGNI MESE A CHI HA TROVAIMPRESA STUDIO WEB ACCESO
-- «Il tuo sito a dicembre: tot visite, tot tocchi, tot richieste».
-- La manda netlify/functions/sito-email-mese.js. ⛔ Parte SOLO se in
-- sito_impostazioni la chiave 'email_mese_sito' vale 'accesa'.
-- I conti sono gli STESSI di mio_sito_statistiche() (2026-12-06): se cambia
-- li' cosa e' una visita o una richiesta, cambia anche qui.

-- una riga per sito e per mese: e' il lucchetto «una volta sola»
create table if not exists public.siti_email_mese (
  impresa_id bigint not null references public.imprese(id) on delete cascade,
  mese       text   not null check (mese ~ '^\d{4}-\d{2}$'),
  creato_il  timestamptz not null default now(),
  esito      text   not null default 'in_corso',   -- in_corso | mandata | incerta
  primary key (impresa_id, mese)
);
alter table public.siti_email_mese enable row level security;
revoke all on public.siti_email_mese from anon, authenticated;

-- il codice del link «Non voglio più ricevere questi avvisi» (a caso, uno per sito)
create table if not exists public.siti_email_scelta (
  impresa_id bigint primary key references public.imprese(id) on delete cascade,
  codice     uuid not null unique default gen_random_uuid(),
  tolta_il   timestamptz
);
alter table public.siti_email_scelta enable row level security;
revoke all on public.siti_email_scelta from anon, authenticated;

-- chi deve ancora ricevere l'email del mese p_mese ('2026-12'), coi suoi numeri
create or replace function public.siti_email_mese_da_mandare(p_mese text, p_quanti int default 50)
returns table (impresa_id bigint, email text, nome text, dominio text, indirizzo text, codice uuid,
               visite bigint, tocchi bigint, richieste bigint, google bigint)
language plpgsql security definer set search_path = public, auth as $$
#variable_conflict use_column
declare
  da timestamptz := (p_mese || '-01')::timestamp at time zone 'Europe/Rome';
  a  timestamptz := ((p_mese || '-01')::timestamp + interval '1 month') at time zone 'Europe/Rome';
begin
  insert into siti_email_scelta (impresa_id)
    select s.impresa_id from siti_imprese s where s.stato = 'attivo'
    on conflict do nothing;
  return query
  select s.impresa_id,
         coalesce(nullif(trim(i.email), ''), u.email::text),
         coalesce(nullif(trim(i.nome_attivita), ''), nullif(trim(i.nome), ''), 'La tua impresa'),
         s.dominio, s.indirizzo, c.codice,
         (select count(*) from sito_visite v where v.impresa_id = s.impresa_id and v.creato_il >= da and v.creato_il < a and v.tipo = 'visita' and v.fonte is distinct from 'interno'),
         (select count(*) from sito_visite v where v.impresa_id = s.impresa_id and v.creato_il >= da and v.creato_il < a and v.tipo in ('chiama', 'whatsapp')),
         (select count(*) from preventivi p where p.impresa_id = s.impresa_id and p.created_at >= da and p.created_at < a and p.descrizione like '%(Richiesta arrivata dal sito%'),
         (select count(*) from sito_visite v where v.impresa_id = s.impresa_id and v.creato_il >= da and v.creato_il < a and v.tipo = 'visita' and v.fonte = 'google')
    from siti_imprese s
    join imprese i on i.id = s.impresa_id
    left join auth.users u on u.id = i.user_id
    join siti_email_scelta c on c.impresa_id = s.impresa_id
   where s.stato = 'attivo' and c.tolta_il is null
     and s.attivato_il < a                       -- acceso dopo la fine del mese: niente da dire
     and coalesce(nullif(trim(i.email), ''), u.email::text) like '%_@_%.%'
     and not exists (select 1 from siti_email_mese m where m.impresa_id = s.impresa_id and m.mese = p_mese)
   order by s.impresa_id
   limit greatest(1, least(coalesce(p_quanti, 50), 200));
end $$;
revoke all on function public.siti_email_mese_da_mandare(text, int) from public, anon, authenticated;
grant execute on function public.siti_email_mese_da_mandare(text, int) to service_role;

-- il clic su «Non voglio più ricevere questi avvisi» (pagina niente-email.html?sito=...)
create or replace function public.togli_email_sito(p_codice uuid)
returns text language plpgsql security definer set search_path = public as $$
begin
  update siti_email_scelta set tolta_il = coalesce(tolta_il, now()) where codice = p_codice;
  return case when found then 'tolta' else 'codice_non_valido' end;
end $$;
revoke all on function public.togli_email_sito(uuid) from public;
grant execute on function public.togli_email_sito(uuid) to anon, authenticated, service_role;
