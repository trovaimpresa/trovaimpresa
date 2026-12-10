-- 10 dic 2026 — «Fatelo voi»: descrizione obbligatoria e giro delle 4 proposte.
-- Il cliente scrive cosa vuole -> Alessio carica 4 proposte dall'admin ->
-- il cliente ne sceglie una (va online da sola) oppure chiede di rifarle.
alter table public.annunci_pubblicitari
  add column if not exists sistemazione_proposte jsonb,
  add column if not exists sistemazione_proposte_il timestamptz,
  add column if not exists sistemazione_scelta int;

create or replace function public.chiedi_sistemazione_locandina(p_annuncio uuid, p_nota text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_ok boolean;
begin
  select true into v_ok from public.annunci_pubblicitari a
    join public.imprese i on i.id = a.impresa_id
   where a.id = p_annuncio and i.user_id = auth.uid();
  if v_ok is not true then return jsonb_build_object('ok', false, 'motivo', 'non_autorizzato'); end if;
  -- la descrizione e' obbligatoria: senza, non sappiamo cosa preparare
  if length(btrim(coalesce(p_nota, ''))) < 15 then
    return jsonb_build_object('ok', false, 'motivo', 'nota_corta');
  end if;
  update public.annunci_pubblicitari
     set sistemazione_richiesta_il = now(),
         sistemazione_nota = left(btrim(p_nota), 500),
         sistemazione_fatta_il = null,
         sistemazione_proposte = null,
         sistemazione_proposte_il = null,
         sistemazione_scelta = null
   where id = p_annuncio;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.chiedi_sistemazione_locandina(uuid, text) from public, anon;
grant execute on function public.chiedi_sistemazione_locandina(uuid, text) to authenticated;

-- il cliente sceglie 1 delle proposte: va online subito
create or replace function public.scegli_proposta_locandina(p_annuncio uuid, p_n int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_prop jsonb; v_url text;
begin
  select a.sistemazione_proposte into v_prop from public.annunci_pubblicitari a
    join public.imprese i on i.id = a.impresa_id
   where a.id = p_annuncio and i.user_id = auth.uid();
  if not found then return jsonb_build_object('ok', false, 'motivo', 'non_autorizzato'); end if;
  if v_prop is null or jsonb_typeof(v_prop) <> 'array' or p_n < 1 or p_n > jsonb_array_length(v_prop) then
    return jsonb_build_object('ok', false, 'motivo', 'proposta_non_valida');
  end if;
  v_url := v_prop ->> (p_n - 1);
  update public.annunci_pubblicitari
     set logo_url = v_url, sistemazione_fatta_il = now(), sistemazione_scelta = p_n
   where id = p_annuncio;
  return jsonb_build_object('ok', true, 'url', v_url);
end $$;
revoke all on function public.scegli_proposta_locandina(uuid, int) from public, anon;
grant execute on function public.scegli_proposta_locandina(uuid, int) to authenticated;

-- le foto dell'impresa da cui scegliere (logo, copertina, foto profilo, lavori)
create or replace function public.foto_per_locandina()
returns jsonb language sql stable security definer set search_path = public as $$
  with i as (select id, user_id, logo_url, foto_copertina_url, foto_urls from public.imprese where user_id = auth.uid() limit 1),
  tutte as (
    select logo_url u, 1 o, 0::bigint k from i where logo_url is not null
    union all select foto_copertina_url, 2, 0 from i where foto_copertina_url is not null
    union all select e.value #>> '{}', 3, e.ordinality from i, jsonb_array_elements(case when jsonb_typeof(i.foto_urls)='array' then i.foto_urls else '[]'::jsonb end) with ordinality e
    union all select l.foto, 4, extract(epoch from l.created_at)::bigint from public.lavori_foto l, i where l.owner_id = i.user_id and l.foto is not null
  )
  select coalesce(jsonb_agg(u order by o, k desc), '[]'::jsonb)
    from (select distinct on (u) u, o, k from tutte where u like 'http%' order by u, o) x
$$;
revoke all on function public.foto_per_locandina() from public, anon;
grant execute on function public.foto_per_locandina() to authenticated;
