-- 17 dic 2026 — EMILIA (chat del gestionale) PUO' USARE ANCHE I CREDITI COMPRATI.
-- Decisione di Alex: «facciamo che quei crediti servono per entrambi».
-- Ordine: 1) i 50 messaggi gratis del mese (li conta chat_stato)
--         2) i messaggi comprati (ai_accounts.chat_extra)
--         3) i crediti comprati (ai_accounts.credits_extra): 1 messaggio = 1 credito.
-- ⚠️ I crediti GRATIS del mese (monthly_quota) NON si toccano: restano per
--    «Compila/Genera con AI» (lezione del 14 set 2026: la chat che svuota
--    l'assistenza senza che uno se ne accorga).

create or replace function public.consume_chat_message()
 returns json
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_chi    uuid := auth.uid();
  v_user   uuid;
  v_acc    public.ai_accounts%rowtype;
  v_log_id uuid;
begin
  if v_chi is null then
    return json_build_object('ok', false, 'reason', 'unauthenticated', 'remaining', 0);
  end if;
  v_user := public.ai_conto_di(v_chi);
  select * into v_acc from public.ai_accounts where user_id = v_user for update;
  if not found then
    return json_build_object('ok', false, 'reason', 'no_chat_messages', 'remaining', 0);
  end if;

  if coalesce(v_acc.chat_extra, 0) >= 1 then
    update public.ai_accounts set chat_extra = chat_extra - 1, updated_at = now() where user_id = v_user;
    insert into public.ai_usage_log (user_id, feature, credits_cost, status, usato_da)
    values (v_user, 'chat_extra', 1, 'pending', v_chi) returning id into v_log_id;
  elsif coalesce(v_acc.credits_extra, 0) >= 1 then
    update public.ai_accounts set credits_extra = credits_extra - 1, updated_at = now() where user_id = v_user;
    insert into public.ai_usage_log (user_id, feature, credits_cost, status, usato_da)
    values (v_user, 'chat_credito', 1, 'pending', v_chi) returning id into v_log_id;
  else
    return json_build_object('ok', false, 'reason', 'no_chat_messages', 'remaining', 0);
  end if;

  return json_build_object('ok', true, 'log_id', v_log_id,
    'remaining', coalesce(v_acc.chat_extra, 0) + coalesce(v_acc.credits_extra, 0) - 1);
end;
$function$;

create or replace function public.refund_chat_message(p_log_id uuid, p_error text default null::text)
 returns json
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_log   public.ai_usage_log%rowtype;
  v_ruolo text;
begin
  v_ruolo := coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    nullif(current_setting('request.jwt.claims',     true), '')::jsonb ->> 'role',
    'postgres');
  select * into v_log from public.ai_usage_log where id = p_log_id for update;
  if not found then
    return json_build_object('ok', false, 'reason', 'log_not_found');
  end if;
  -- 27 set 2026: un iscritto rimborsa solo un messaggio SUO, scalato da poco
  if v_ruolo not in ('service_role','postgres','supabase_admin') then
    if auth.uid() is null
       or auth.uid() is distinct from coalesce(v_log.usato_da, v_log.user_id)
       or v_log.created_at < now() - interval '15 minutes' then
      return json_build_object('ok', false, 'reason', 'non_permesso');
    end if;
  end if;
  if v_log.status <> 'pending' then
    return json_build_object('ok', false, 'reason', 'already_settled');
  end if;
  if v_log.feature = 'chat_extra' then
    update public.ai_accounts set chat_extra = chat_extra + v_log.credits_cost, updated_at = now()
     where user_id = v_log.user_id;
  elsif v_log.feature = 'chat_credito' then
    update public.ai_accounts set credits_extra = credits_extra + v_log.credits_cost, updated_at = now()
     where user_id = v_log.user_id;
  else
    return json_build_object('ok', false, 'reason', 'not_a_chat_message');
  end if;
  update public.ai_usage_log set status = 'refunded', error_message = p_error where id = p_log_id;
  return json_build_object('ok', true);
end;
$function$;

-- chat_stato: «extra» adesso = messaggi comprati + crediti comprati
-- (stesse colonne di prima: chi lo legge non cambia).
create or replace function public.chat_stato(p_user uuid default null::uuid)
 returns table(usati integer, compresi integer, restanti integer, ha_pro boolean, assaggio boolean, extra integer, compresi_restanti integer)
 language plpgsql
 security definer
 set search_path to 'public', 'auth', 'pg_catalog'
as $function$
declare
  v_ruolo text; v_chi uuid;
  v_compresi_pro constant integer := 300;
  v_compresi     constant integer := 50;
  v_fondatore    constant integer := 100000;
  v_usati integer; v_pro boolean; v_iscritto boolean; v_extra integer; v_rimasti integer; v_tetto integer;
  v_e_fondatore boolean;
begin
  v_ruolo := coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role',
    'postgres');
  if v_ruolo in ('service_role', 'postgres', 'supabase_admin') then
    v_chi := coalesce(p_user, auth.uid());
  else
    v_chi := auth.uid();
  end if;
  if v_chi is null then return; end if;
  select (i.chat_pro is true)
     and (i.chat_pro_scadenza is null or i.chat_pro_scadenza > now())
     and (lower(trim(coalesce(i.piano,''))) = 'premium')
     and (i.premium_scadenza is null or i.premium_scadenza > now())
    into v_pro from public.imprese i where i.user_id = v_chi limit 1;
  v_pro := coalesce(v_pro, false);
  select coalesce((select lower(u.email) from auth.users u where u.id = v_chi), '')
         in ('pintoalessio@icloud.com', 'info@trovaimpresa.com')
    into v_e_fondatore;
  v_iscritto := public.ai_iscritto(public.ai_conto_di(v_chi));
  select coalesce(a.chat_extra, 0) + coalesce(a.credits_extra, 0) into v_extra
    from public.ai_accounts a where a.user_id = public.ai_conto_di(v_chi);
  v_extra := coalesce(v_extra, 0);
  v_tetto := case when v_e_fondatore then v_fondatore
                  when v_pro then v_compresi_pro when v_iscritto then v_compresi else 0 end;
  select count(*)::integer into v_usati
    from public.gest_chat_messaggi
   where user_id = v_chi and ruolo = 'utente'
     and created_at >= date_trunc('month', now());
  v_rimasti := greatest(v_tetto - v_usati, 0);
  return query select v_usati, v_tetto, v_rimasti + v_extra,
                      (v_rimasti > 0 or v_extra > 0 or v_iscritto or v_e_fondatore),
                      false, v_extra, v_rimasti;
end
$function$;

-- Le due barre di «Il tuo utilizzo» nella chat di Emilia.
-- crediti_totale = tutto quello comprato (crediti + messaggi), così la barra
-- dice quanto se n'è usato. Se i conti non tornano (rimborsi), il totale è
-- almeno quanto ne resta.
create or replace function public.chat_utilizzo()
 returns json
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_chi uuid := auth.uid(); v_conto uuid; s record; v_rest integer; v_tot integer;
begin
  if v_chi is null then return null; end if;
  v_conto := public.ai_conto_di(v_chi);
  select * into s from public.chat_stato(v_chi) limit 1;
  select coalesce(a.chat_extra,0) + coalesce(a.credits_extra,0) into v_rest
    from public.ai_accounts a where a.user_id = v_conto;
  select coalesce(sum(p.credits),0)::integer into v_tot
    from public.ai_credit_purchases p where p.user_id = v_conto;
  v_rest := coalesce(v_rest, 0);
  return json_build_object(
    'gratis_usati', least(coalesce(s.usati,0), coalesce(s.compresi,0)),
    'gratis_tetto', coalesce(s.compresi,0),
    'crediti_restanti', v_rest,
    'crediti_totale', greatest(v_tot, v_rest),
    'rinnovo', (date_trunc('month', now()) + interval '1 month')::date);
end;
$function$;
grant execute on function public.chat_utilizzo() to authenticated;
