-- 30 nov 2026 — «Vuoi che la sistemiamo noi?» (gratis per chi compra uno spazio)
-- Applicato in produzione il 30 nov 2026.
alter table public.annunci_pubblicitari
  add column if not exists sistemazione_richiesta_il timestamptz,
  add column if not exists sistemazione_nota text,
  add column if not exists sistemazione_fatta_il timestamptz;

create or replace function public.chiedi_sistemazione_locandina(p_annuncio uuid, p_nota text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare v_ok boolean;
begin
  select true into v_ok
    from public.annunci_pubblicitari a
    join public.imprese i on i.id = a.impresa_id
   where a.id = p_annuncio and i.user_id = auth.uid();
  if v_ok is not true then
    return jsonb_build_object('ok', false, 'motivo', 'non_autorizzato');
  end if;
  update public.annunci_pubblicitari
     set sistemazione_richiesta_il = now(),
         sistemazione_nota = left(coalesce(p_nota, ''), 500),
         sistemazione_fatta_il = null
   where id = p_annuncio;
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.chiedi_sistemazione_locandina(uuid, text) from public, anon;
grant execute on function public.chiedi_sistemazione_locandina(uuid, text) to authenticated;
