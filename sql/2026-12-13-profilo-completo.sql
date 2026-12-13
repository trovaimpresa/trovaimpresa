-- ============================================================
-- 13 dic 2026 — «COMPLETA IL PROFILO»: UN CONTATORE SOLO, UN CANCELLO SOLO
-- Deciso da Alex il 13 dic (rivisto alle 11:21: schermata «Compila il tuo profilo»
-- all'ingresso del pannello, SOLO per le imprese nuove; soglia 6 su 7):
--  · il cancello sono i requisiti di Emilia (emilia_requisiti), niente
--    percentuale a pesi: 100% = sbloccato = consigliato dalle AI;
--  · «un sito»: vale la scheda TrovaImpresa → il sito non si chiede più
--    (emilia_requisiti_ok non lo guarda); restano 7 voci: P.IVA, 3 foto,
--    logo, descrizione >= 150, telefono, città, mestiere;
--  · sotto l'86% (6 su 7): niente gestionale (si guarda ma non si usa), Forum,
--    Subappalti, pubblicità, Sito Star; restano visibili ai clienti ma in fondo;
--  · chi usava già il gestionale: 14 giorni di grazia (profilo_grazia_fino);
--  · mai bloccati: imprese di prova (is_test, compreso l'account del fondatore).
-- Si può rilanciare. In fondo risponde con una riga.
-- ============================================================

alter table public.imprese add column if not exists profilo_grazia_fino timestamptz;

-- il sito non serve più: vale la scheda TrovaImpresa (scelta di Alex, 13 dic)
create or replace function public.emilia_requisiti_ok(_r jsonb)
returns boolean language sql immutable as $$
  select coalesce((_r->>'piva')::boolean,false) and coalesce((_r->>'foto')::boolean,false)
     and coalesce((_r->>'logo')::boolean,false) and coalesce((_r->>'descrizione')::boolean,false)
     and coalesce((_r->>'telefono')::boolean,false) and coalesce((_r->>'citta')::boolean,false)
     and coalesce((_r->>'mestiere')::boolean,false);
$$;

-- ---------- LO STATO DEL PROFILO (uno solo: lo leggono fascia, pannelli, gestionale) ----------
create or replace function public.profilo_stato(_id bigint)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  with i as (select * from public.imprese where id = _id),
  r as (select public.emilia_requisiti(_id) j),
  v as (
    select (case when (j->>'piva')::boolean then 1 else 0 end
          + case when (j->>'foto')::boolean then 1 else 0 end
          + case when (j->>'logo')::boolean then 1 else 0 end
          + case when (j->>'descrizione')::boolean then 1 else 0 end
          + case when (j->>'telefono')::boolean then 1 else 0 end
          + case when (j->>'citta')::boolean then 1 else 0 end
          + case when (j->>'mestiere')::boolean then 1 else 0 end) fatte
      from r)
  select r.j - 'sito' - 'sito_testo' || jsonb_build_object(
    'fatte', v.fatte,
    'totale', 7,
    'completo', public.emilia_requisiti_ok(r.j),
    'esente', coalesce(i.is_test,false),
    'grazia_fino', case when i.profilo_grazia_fino > now() then i.profilo_grazia_fino end,
    -- 13 dic 2026, Alex: «se non arriviamo al 100 arriviamo al 80 90» → si sblocca
    -- con 6 cose su 7 (86%). Emilia e le AI consigliano solo al 100% (emilia_requisiti_ok).
    'soglia', 6,
    -- 13 dic 2026 ore 11:21, Alex: «per chi è già registrato poi ci pensiamo» →
    -- (11:21 era «solo le nuove»; dalle 11:58 vale per tutte: `nuova` resta solo come informazione)
    'nuova', i.created_at >= timestamptz '2026-12-13 10:30:00+00',
    'sbloccato', v.fatte >= 6 or public.emilia_requisiti_ok(r.j) or coalesce(i.is_test,false)
                 or coalesce(i.profilo_grazia_fino > now(), false),
    -- (11:58, Alex: «per chi non ha completato il profilo da adesso in poi gli appare
    --  la stessa pagina» → tolta la regola «solo imprese nuove»: vale per TUTTE)
    'tipo', i.tipo,
    -- chi è entrato dalla porta del gestionale (scheda pubblica spenta): il
    -- gestionale non si chiude (deciso il 14 nov: per lui bastano nome ed email)
    'vetrina_spenta', coalesce(i.vetrina_attiva, true) = false
  )
  from i, r, v;
$$;
revoke all on function public.profilo_stato(bigint) from public, anon, authenticated;

-- per i pannelli e il gestionale: lo stato della MIA impresa
create or replace function public.profilo_mio()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select public.profilo_stato(id)
    from public.imprese where user_id = auth.uid()
   order by created_at limit 1;
$$;
revoke all on function public.profilo_mio() from public, anon;
grant execute on function public.profilo_mio() to authenticated;

-- ---------- 14 GIORNI DI GRAZIA a chi ha usato il gestionale negli ultimi 30 giorni ----------
-- Si mette una volta sola (solo dove è vuota): rilanciare il file non la allunga.
update public.imprese i
   set profilo_grazia_fino = now() + interval '14 days'
 where i.profilo_grazia_fino is null
   and coalesce(i.is_test,false) = false
   and not public.emilia_requisiti_ok(public.emilia_requisiti(i.id))
   and exists (select 1 from public.gest_accessi a
                where a.user_id = i.user_id and a.created_at > now() - interval '30 days');

select 'profilo-completo ok' as esito,
       (select count(*) from public.imprese where profilo_grazia_fino > now()) as in_grazia;
