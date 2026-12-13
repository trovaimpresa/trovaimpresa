-- ============================================================
-- 13 dic 2026 — L'APP DI TROVAIMPRESA DENTRO CLAUDE E CHATGPT (il «ponte»)
-- La chiama SOLO netlify/functions/mcp.mjs (chiave di servizio).
-- Regole (uguali a «Emilia ti consiglia», 12 dic):
--   · solo imprese della vista imprese_pubbliche (email confermata, non di
--     prova, vetrina_attiva accesa) e che superano emilia_requisiti_ok();
--   · 2-3 imprese a rotazione, MAI una sola (meno di 2 → nessuna);
--   · solo dati che si vedono già sulla scheda: NIENTE telefono, email,
--     WhatsApp, via, partita IVA, sito.
-- Anche: emilia_consigliate ora rispetta la vetrina (prima leggeva la tabella
-- imprese e poteva consigliare chi ha spento la vetrina o non ha confermato
-- la mail) e i canali «App Claude» / «App ChatGPT» in «Da dove arrivano».
-- Si può rilanciare. In fondo risponde con una riga.
-- ============================================================

-- ---------- 1. LA RICERCA ----------
create or replace function public.ai_app_imprese(_citta text, _provincia text, _parole text[], _professionisti boolean default false)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  with c as (
    select p.id, coalesce(nullif(trim(p.nome_attivita),''), p.nome) nome, p.tipo,
           coalesce(nullif(trim(p.mestiere),''), (p.mestieri)[1]) mestiere, p.citta, p.provincia,
           p.anni_esperienza, p.valutazione_media, p.num_recensioni,
           case when lower(trim(p.citta)) = lower(trim(_citta)) then 0 else 1 end vicino
      from public.imprese_pubbliche p
     where p.user_id is distinct from public.fondatore_uid()
       and coalesce(trim(_citta),'') <> ''
       and (lower(trim(p.citta)) = lower(trim(_citta))
            or lower(trim(coalesce(p.provincia,''))) like lower(trim(_citta)) || '%'
            or (coalesce(trim(_provincia),'') <> '' and lower(trim(coalesce(p.provincia,''))) like lower(trim(_provincia)) || '%'))
       and (case when _professionisti then p.tipo = 'professionista' else p.tipo in ('impresa','artigiano') end)
       and (coalesce(array_length(_parole,1),0) = 0 or exists (
             select 1 from unnest(_parole) w
              where coalesce(p.mestiere,'') ilike '%'||w||'%'
                 or coalesce(p.specializzazioni,'') ilike '%'||w||'%'
                 or exists (select 1 from unnest(coalesce(p.mestieri,'{}'::text[])) m where m ilike '%'||w||'%')))
       and public.emilia_requisiti_ok(public.emilia_requisiti(p.id))
  ), scelte as (
    select * from c where (select count(*) from c) >= 2
     order by vicino, random() limit 3
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', id, 'nome', nome, 'tipo', tipo, 'mestiere', mestiere,
           'citta', citta, 'provincia', provincia,
           'anni_esperienza', anni_esperienza,
           'valutazione', valutazione_media, 'recensioni', coalesce(num_recensioni,0))), '[]'::jsonb)
    from scelte;
$$;
revoke all on function public.ai_app_imprese(text, text, text[], boolean) from public, anon, authenticated;
grant execute on function public.ai_app_imprese(text, text, text[], boolean) to service_role;

-- ---------- 2. LA SCHEDA (solo chi supera i requisiti) ----------
create or replace function public.ai_app_scheda(_id bigint)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select jsonb_build_object(
           'id', p.id,
           'nome', coalesce(nullif(trim(p.nome_attivita),''), p.nome),
           'tipo', p.tipo,
           'mestiere', coalesce(nullif(trim(p.mestiere),''), (p.mestieri)[1]),
           'mestieri', coalesce(to_jsonb(p.mestieri), '[]'::jsonb),
           'specializzazioni', p.specializzazioni,
           'citta', p.citta, 'provincia', p.provincia, 'regione', p.regione,
           'zone', p.zone, 'comuni_competenza', p.comuni_competenza,
           'descrizione', left(p.descrizione, 1200),
           'anno_fondazione', p.anno_fondazione, 'anni_esperienza', p.anni_esperienza,
           'certificazioni', p.certificazioni,
           'valutazione', p.valutazione_media, 'recensioni', coalesce(p.num_recensioni,0),
           'sopralluogo_gratuito', p.sopralluogo_gratuito, 'risponde_24h', p.risponde_24h,
           'preventivo_online', p.preventivo_online, 'aperto_sabato', p.aperto_sabato,
           'logo_url', p.logo_url)
    from public.imprese_pubbliche p
   where p.id = _id
     and p.user_id is distinct from public.fondatore_uid()
     and p.tipo in ('impresa','artigiano','professionista')
     and public.emilia_requisiti_ok(public.emilia_requisiti(p.id));
$$;
revoke all on function public.ai_app_scheda(bigint) from public, anon, authenticated;
grant execute on function public.ai_app_scheda(bigint) to service_role;

-- ---------- 3. IL CONTATORE (quante domande dalle app, e tetto del giorno) ----------
create table if not exists public.ai_app_uso (
  giorno date not null default current_date,
  da text not null,          -- 'claude' | 'chatgpt' | 'altro'
  attrezzo text not null,    -- 'cerca_imprese' | 'scheda_impresa'
  quante integer not null default 0,
  trovate integer not null default 0,   -- quante volte ha mostrato imprese
  primary key (giorno, da, attrezzo)
);
alter table public.ai_app_uso enable row level security;
revoke all on public.ai_app_uso from anon, authenticated;

create or replace function public.ai_app_segna(_da text, _attrezzo text, _trovate boolean default false)
returns integer
language plpgsql security definer set search_path = public, pg_catalog as $$
declare v_tot int;
begin
  insert into public.ai_app_uso(giorno, da, attrezzo, quante, trovate)
       values (current_date, left(coalesce(_da,'altro'),20), left(coalesce(_attrezzo,'?'),30), 1, case when _trovate then 1 else 0 end)
  on conflict (giorno, da, attrezzo) do update
     set quante = public.ai_app_uso.quante + 1,
         trovate = public.ai_app_uso.trovate + case when _trovate then 1 else 0 end;
  select coalesce(sum(quante),0) into v_tot from public.ai_app_uso where giorno = current_date;
  if v_tot = 1 then delete from public.ai_app_uso where giorno < current_date - 365; end if;  -- privacy: max 12 mesi
  return v_tot;
end $$;
revoke all on function public.ai_app_segna(text, text, boolean) from public, anon, authenticated;
grant execute on function public.ai_app_segna(text, text, boolean) to service_role;

-- ---------- 4. EMILIA TI CONSIGLIA: rispetta la vetrina ----------
create or replace function public.emilia_consigliate(_citta text, _parole text[], _professionisti boolean default false)
returns table(id bigint, nome text, tipo text, mestiere text, citta text, logo_url text)
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  with c as (
    select i.id, coalesce(nullif(trim(i.nome_attivita),''), i.nome) nome, i.tipo,
           coalesce(nullif(trim(i.mestiere),''), (i.mestieri)[1]) mestiere, i.citta, i.logo_url,
           case when lower(trim(i.citta)) = lower(trim(_citta)) then 0 else 1 end vicino
      from public.imprese_pubbliche i          -- 13 dic: era «imprese» (vetrina ignorata)
     where i.user_id is distinct from public.fondatore_uid()
       and coalesce(trim(_citta),'') <> ''
       and (lower(trim(i.citta)) = lower(trim(_citta)) or lower(trim(coalesce(i.provincia,''))) = lower(trim(_citta)))
       and (case when _professionisti then i.tipo = 'professionista' else i.tipo in ('impresa','artigiano') end)
       and (coalesce(array_length(_parole,1),0) = 0 or exists (
             select 1 from unnest(_parole) p
              where coalesce(i.mestiere,'') ilike '%'||p||'%'
                 or coalesce(i.specializzazioni,'') ilike '%'||p||'%'
                 or exists (select 1 from unnest(coalesce(i.mestieri,'{}'::text[])) m where m ilike '%'||p||'%')))
       and public.emilia_requisiti_ok(public.emilia_requisiti(i.id))
  )
  select c.id, c.nome, c.tipo, c.mestiere, c.citta, c.logo_url
    from c
   where (select count(*) from c) >= 2
   order by c.vicino, random()
   limit 3;
$$;
revoke all on function public.emilia_consigliate(text, text[], boolean) from public, anon, authenticated;
grant execute on function public.emilia_consigliate(text, text[], boolean) to service_role;

-- ---------- 5. I CANALI «App Claude» e «App ChatGPT» ----------
-- utm_source=app-claude / app-chatgpt (li mette il ponte nei link alle schede).
-- Vanno PRIMA della riga delle AI, se no finirebbero in «ChatGPT e altre AI».
create or replace function public.canale_da_provenienza(p text)
 returns text language sql immutable set search_path to 'public'
as $function$
  select case
    when p is null or p = ''            then 'Diretto o sconosciuto'
    when p ilike 'google_ads%'          then 'Google Ads (a pagamento)'
    when p ilike 'app-claude%'          then 'App Claude'
    when p ilike 'app-chatgpt%'         then 'App ChatGPT'
    when p ~* '(chatgpt|openai|meta\.ai|perplexity|copilot|gemini\.google|claude\.ai|grok\.com|deepseek|mistral\.ai)'
                                        then 'ChatGPT e altre AI'
    when p ilike '%trovaimpresa.com%'   then 'Giro dentro il sito'
    when p ilike '%facebook%'           then 'Facebook'
    when p ilike '%instagram%'          then 'Instagram'
    when p ilike '%threads%'            then 'Threads'
    when p ilike '%linkedin%'           then 'LinkedIn'
    when p ilike '%google%'             then 'Google'
    when p ilike '%bing%' or p ilike '%duckduckgo%' or p ilike '%ecosia%' or p ilike '%yahoo%'
                                        then 'Altri motori di ricerca'
    else 'Altro'
  end
$function$;

select 'app-ai ok' as esito;
