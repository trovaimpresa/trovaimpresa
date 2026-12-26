-- 26 dic 2026 — tre difetti fra cliente e impresa (collaudo del pannello del cliente)
-- 1) l'impresa risponde da «Messaggi»: la richiesta restava «In attesa» per tutti e due.
--    Il primo messaggio dell'impresa nella conversazione di una richiesta vale come risposta.
create or replace function public.chat_segna_risposta() returns trigger
language plpgsql security definer set search_path to 'public', 'pg_catalog' as $$
begin
  if new.mittente is distinct from 'impresa' then return null; end if;
  update public.preventivi set risposta_at = new.created_at, stato = 'risposto', visto_il = coalesce(visto_il, now())
   where chat_conv = new.conversation_id and impresa_id = new.impresa_id and risposta_at is null and esito is null;
  update public.incarichi_richieste set risposta_at = new.created_at, visto_il = coalesce(visto_il, now()),
         stato = case when stato in ('preventivo','chiusa') then stato else 'risposta_inviata' end
   where chat_conv = new.conversation_id and professionista_id = new.impresa_id and risposta_at is null and esito is null;
  return null;
exception when others then return null;   -- il messaggio deve partire comunque
end $$;
revoke all on function public.chat_segna_risposta() from public, anon, authenticated;
drop trigger if exists chat_segna_risposta on public.chat_messaggi;
create trigger chat_segna_risposta after insert on public.chat_messaggi for each row execute function public.chat_segna_risposta();

-- 2) i messaggi che il cliente aggiunge si vedono anche dentro la richiesta.
--    `chat_conv` dal browser non si legge: li da' questa funzione, solo all'impresa della richiesta.
--    Chi li legge qui li ha letti: si segnano, cosi' non parte l'avviso in ritardo.
create or replace function public.richiesta_messaggi(_tab text, _id text) returns jsonb
language plpgsql security definer set search_path to 'public', 'pg_catalog' as $$
declare v_conv text; v_imp bigint; r jsonb;
begin
  if _tab = 'preventivi' and _id ~ '^\d{1,15}$' then
    select p.chat_conv, p.impresa_id into v_conv, v_imp from public.preventivi p
      join public.imprese i on i.id = p.impresa_id where p.id = _id::bigint and i.user_id = auth.uid();
  elsif _tab = 'incarichi_richieste' and _id ~* '^[0-9a-f-]{36}$' then
    select p.chat_conv, p.professionista_id into v_conv, v_imp from public.incarichi_richieste p
      join public.imprese i on i.id = p.professionista_id where p.id = _id::uuid and i.user_id = auth.uid();
  end if;
  if v_conv is null then return '[]'::jsonb; end if;
  -- il primo messaggio e' la richiesta stessa (assicuraConv in lib/giro-richieste.js): non si ripete
  select coalesce(jsonb_agg(jsonb_build_object('chi', x.mittente, 'testo', x.testo, 'quando', x.created_at) order by x.created_at, x.n), '[]'::jsonb) into r
    from (select m.mittente, m.testo, m.created_at, row_number() over (order by m.created_at) n
            from public.chat_messaggi m where m.conversation_id = v_conv and m.impresa_id = v_imp) x
   where not (x.n = 1 and x.mittente = 'cliente');
  update public.chat_messaggi set letto = true where conversation_id = v_conv and mittente = 'cliente' and letto = false;
  return r;
end $$;
revoke all on function public.richiesta_messaggi(text, text) from public, anon;
grant execute on function public.richiesta_messaggi(text, text) to authenticated, service_role;
