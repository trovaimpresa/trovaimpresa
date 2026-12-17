-- 17 dic 2026 — Le 4 proposte di locandina le prepara il SITO da solo (niente Alex).
-- Il browser del cliente disegna le 4 immagini, le carica nel suo deposito
-- (loghi-pubblicita/<suo uid>/...) e chiama questa funzione per salvarle.
-- Controlla: l'annuncio e' suo, sono 4 indirizzi, tutti nel SUO deposito (nessun link a siti esterni).
create or replace function public.salva_proposte_locandina(p_annuncio uuid, p_nota text, p_urls jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_ok boolean; v_u text;
begin
  select true into v_ok from public.annunci_pubblicitari a
    join public.imprese i on i.id = a.impresa_id
   where a.id = p_annuncio and i.user_id = auth.uid();
  if v_ok is not true then return jsonb_build_object('ok', false, 'motivo', 'non_autorizzato'); end if;
  if p_urls is null or jsonb_typeof(p_urls) <> 'array' or jsonb_array_length(p_urls) <> 4 then
    return jsonb_build_object('ok', false, 'motivo', 'servono_4');
  end if;
  for v_u in select jsonb_array_elements_text(p_urls) loop
    if v_u not like 'https://%/storage/v1/object/public/loghi-pubblicita/' || auth.uid()::text || '/%' then
      return jsonb_build_object('ok', false, 'motivo', 'indirizzo_non_valido');
    end if;
  end loop;
  update public.annunci_pubblicitari
     set sistemazione_richiesta_il = coalesce(sistemazione_richiesta_il, now()),
         sistemazione_nota = left(btrim(coalesce(p_nota, '')), 500),
         sistemazione_fatta_il = null,
         sistemazione_proposte = p_urls,
         sistemazione_proposte_il = now(),
         sistemazione_scelta = null
   where id = p_annuncio;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.salva_proposte_locandina(uuid, text, jsonb) from public, anon;
grant execute on function public.salva_proposte_locandina(uuid, text, jsonb) to authenticated;
