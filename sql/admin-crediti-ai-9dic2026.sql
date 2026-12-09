-- 9 dic 2026 — Pannello admin, voce «Crediti AI»: chi ha comprato i pacchetti.
-- Una riga per chi ha comprato: quanto ha speso, quanti crediti, quanti gliene
-- restano (ai_accounts.credits_extra), quando ha comprato e quando li ha usati.
-- La legge SOLO admin-avvisi.js col service role (azione 'crediti').
create or replace function public.admin_crediti_ai()
returns table(user_id uuid, impresa_id bigint, nome text, citta text, email text, telefono text,
              pacchetti int, euro numeric, crediti_comprati int, crediti_rimasti int,
              primo_acquisto timestamptz, ultimo_acquisto timestamptz,
              crediti_usati_dal_primo int, ultimo_uso timestamptz, acquisti jsonb)
language sql stable security definer
set search_path to 'public', 'pg_catalog'
as $$
  with c as (
    select p.user_id,
           count(*) filter (where p.credits > 0)::int pacchetti,
           sum(p.amount_eur) euro,
           sum(p.credits)::int crediti,
           min(p.created_at) primo, max(p.created_at) ultimo,
           jsonb_agg(jsonb_build_object('quando', p.created_at, 'crediti', p.credits, 'euro', p.amount_eur)
                     order by p.created_at desc) acquisti
      from public.ai_credit_purchases p
     where coalesce(p.tipo, 'crediti') = 'crediti'
     group by p.user_id
    having sum(p.amount_eur) > 0
  )
  select c.user_id, i.id, coalesce(nullif(i.nome_attivita, ''), i.nome, u.email::text),
         i.citta, coalesce(i.email, u.email::text), i.telefono,
         c.pacchetti, c.euro, c.crediti, coalesce(a.credits_extra, 0)::int,
         c.primo, c.ultimo,
         (select coalesce(sum(l.credits_cost), 0)::int from public.ai_usage_log l
           where l.user_id = c.user_id and l.created_at >= c.primo and coalesce(l.status, '') <> 'error'),
         (select max(l.created_at) from public.ai_usage_log l where l.user_id = c.user_id),
         c.acquisti
    from c
    left join auth.users u on u.id = c.user_id
    left join public.ai_accounts a on a.user_id = c.user_id
    left join lateral (select * from public.imprese x where x.user_id = c.user_id order by x.id limit 1) i on true
   order by c.ultimo desc
$$;
revoke all on function public.admin_crediti_ai() from public, anon, authenticated;
grant execute on function public.admin_crediti_ai() to service_role;
