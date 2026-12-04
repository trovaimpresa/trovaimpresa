-- =====================================================================
-- 4 dic 2026 — IL PULSANTE «ENTRA NEL TUO PANNELLO» (senza password)
--
-- Riga 4 del piano di dicembre: email a chi non e' mai entrato nel pannello,
-- con un pulsante che lo fa entrare senza password. Poi, dopo 3 giorni,
-- una seconda email a chi ancora non e' entrato.
--
-- SICUREZZA (perche' un link che fa entrare senza password e' delicato):
-- - nel database NON c'e' il codice, solo la sua impronta sha256: chi legge
--   la tabella non puo' entrare al posto di nessuno;
-- - il codice vale UNA volta sola (usa_accesso_diretto lo segna usato nello
--   stesso istante in cui lo controlla: due clic insieme, ne passa uno);
-- - scade dopo 7 giorni; un codice nuovo spegne quelli vecchi della stessa
--   persona;
-- - la tabella e' chiusa a tutti (RLS senza regole): la legge solo il
--   service_role delle funzioni Netlify.
-- =====================================================================

create table if not exists public.accessi_diretti (
  id          bigserial primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  email       text not null,
  impronta    text not null unique,          -- sha256 del codice, mai il codice
  giro        smallint not null default 1,   -- 1 = prima email, 2 = seconda
  creato_il   timestamptz not null default now(),
  scade_il    timestamptz not null,
  usato_il    timestamptz
);
create index if not exists accessi_diretti_user_idx on public.accessi_diretti(user_id);
alter table public.accessi_diretti enable row level security;
revoke all on public.accessi_diretti from anon, authenticated;

-- Controlla il codice e lo «brucia» nello stesso colpo.
-- Restituisce la persona solo se il codice esiste, non e' usato e non e' scaduto.
create or replace function public.usa_accesso_diretto(p_impronta text)
returns table(user_id uuid, email text)
language sql
security definer
set search_path to 'public'
as $$
  update public.accessi_diretti a
     set usato_il = now()
   where a.impronta = p_impronta
     and a.usato_il is null
     and a.scade_il > now()
  returning a.user_id, a.email;
$$;
revoke all on function public.usa_accesso_diretto(text) from public, anon, authenticated;

-- Chi non e' MAI entrato: nessuna apertura del pannello (accessi_pannello,
-- conta dal 13 set 2026), nessun ingresso nel gestionale, non si e' tolto
-- dalle email, iscritto da almeno 3 giorni. Solo i 3 pannelli che contano
-- gli ingressi (il negozio non li conta: resterebbe «mai entrato» per sempre).
create or replace function public.richiamo_mai_entrati()
returns table(user_id uuid, email text, nome text, tipo text, iscritto_il timestamptz,
              giro1_il timestamptz, giro2_il timestamptz)
language sql
security definer
set search_path to 'public', 'auth'
as $$
  select i.user_id,
         coalesce(nullif(trim(i.email), ''), u.email) as email,
         coalesce(nullif(trim(i.nome_attivita), ''), nullif(trim(i.nome), '')) as nome,
         i.tipo,
         u.created_at,
         (select min(a.creato_il) from public.accessi_diretti a where a.user_id = i.user_id and a.giro = 1),
         (select min(a.creato_il) from public.accessi_diretti a where a.user_id = i.user_id and a.giro = 2)
    from public.imprese i
    join auth.users u on u.id = i.user_id
   where coalesce(i.is_test, false) = false
     and i.email_promo is distinct from false
     and i.tipo in ('impresa', 'artigiano', 'professionista')
     and u.created_at < now() - interval '3 days'
     and not exists (select 1 from public.accessi_pannello p where p.user_id = i.user_id)
     and not exists (select 1 from public.gest_accessi_riepilogo g
                      where g.user_id = i.user_id
                        and (coalesce(g.accessi_totali, 0) > 0 or coalesce(g.tentativi_totali, 0) > 0))
     and coalesce(nullif(trim(i.email), ''), u.email) like '%@%.%'
   order by u.created_at;
$$;
revoke all on function public.richiamo_mai_entrati() from public, anon, authenticated;
