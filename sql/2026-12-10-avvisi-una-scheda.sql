-- =====================================================================
-- 10 dicembre 2026 — AVVISI SENZA DOPPIONI
--
-- Alex: Flcostruzioni aveva 2 schede («Ha iniziato a creare il sito» +
-- «HA PAGATO») e il dominio vecchio scritto dentro (flcostruzionimolano.it).
--
-- 1. Sito web: UNA scheda per impresa. Quando cambia fase (aperto →
--    iniziato → pagato → sospeso) la scheda si AGGIORNA e torna in cima.
-- 2. Chi ha già iniziato il sito non fa più «Ha aperto Il tuo sito web».
-- 3. admin_avvisi_lista(): il testo delle schede del sito si scrive al
--    momento della lettura, con nome, città e dominio di OGGI
--    (siti_imprese / imprese), non quelli salvati quel giorno.
-- 4. Pulizia: per ogni impresa resta solo la scheda sito più recente.
-- =====================================================================

-- 1. scrive (o aggiorna) l'unica scheda «sito» dell'impresa
create or replace function public.avviso_sito_scrivi(p_imp bigint, p_tipo text, p_titolo text, p_testo text)
returns void language plpgsql security definer
set search_path = public, pg_catalog as $$
declare v_id bigint;
begin
  select id into v_id from public.avvisi_admin
   where impresa_id = p_imp and tipo like 'sito\_%'
   order by created_at desc limit 1;
  if v_id is null then
    insert into public.avvisi_admin (tipo, titolo, testo, impresa_id)
    values (p_tipo, p_titolo, p_testo, p_imp);
  else
    update public.avvisi_admin
       set tipo = p_tipo, titolo = p_titolo, testo = p_testo, created_at = now(),
           letto = false, email_inviata = false, email_il = null
     where id = v_id;
  end if;
end $$;
revoke all on function public.avviso_sito_scrivi(bigint, text, text, text) from public, anon, authenticated;

-- i testi delle schede sito, in un posto solo (li usa il trigger e la lista)
create or replace function public.avviso_sito_testo(p_tipo text, p_imp bigint)
returns text language sql stable security definer
set search_path = public, pg_catalog as $$
  select case p_tipo
    when 'sito_entrato'  then public.avviso_nome(p_imp) || ' ha guardato il servizio Sito web nel suo pannello.'
    when 'sito_iniziato' then public.avviso_nome(p_imp) || ' ha compilato il questionario (dominio scelto: '
                              || coalesce(s.dominio, '—') || '). Non ha ancora pagato.'
    when 'sito_pagato'   then public.avviso_nome(p_imp) || ' ha pagato il Sito Star ('
                              || case s.periodo when 'anno' then 'annuale' when 'mese' then 'mensile' else coalesce(s.periodo, '') end
                              || '). Registra il dominio ' || coalesce(s.dominio, '—')
                              || ' su Aruba intestato all''impresa, entro 48 ore.'
    when 'sito_sospeso'  then public.avviso_nome(p_imp) || ': il sito ' || coalesce(s.dominio, '')
                              || ' è stato sospeso (pagamento non riuscito o disdetta).'
  end
  from (select 1) x
  left join public.siti_imprese s on s.impresa_id = p_imp
$$;
revoke all on function public.avviso_sito_testo(text, bigint) from public, anon, authenticated;

-- trigger su siti_imprese: stessa logica di prima, ma UNA scheda
create or replace function public.avvisi_sito_trg()
returns trigger language plpgsql security definer
set search_path = public, pg_catalog as $$
begin
  if public.avviso_e_prova(new.impresa_id) then return new; end if;
  if tg_op = 'INSERT' then
    perform public.avviso_sito_scrivi(new.impresa_id, 'sito_iniziato', 'Ha iniziato a creare il sito',
            public.avviso_sito_testo('sito_iniziato', new.impresa_id));
  elsif new.stato is distinct from old.stato then
    if new.stato = 'attivo' then
      perform public.avviso_sito_scrivi(new.impresa_id, 'sito_pagato', 'HA PAGATO: sito acceso',
              public.avviso_sito_testo('sito_pagato', new.impresa_id));
    elsif new.stato = 'sospeso' then
      perform public.avviso_sito_scrivi(new.impresa_id, 'sito_sospeso', 'Sito sospeso',
              public.avviso_sito_testo('sito_sospeso', new.impresa_id));
    end if;
  end if;
  return new;
exception when others then
  return new;  -- un avviso non deve MAI fermare il salvataggio del sito
end $$;

-- 2. «Ha aperto Il tuo sito web»: solo se il sito non è ancora iniziato
create or replace function public.sito_segna_apertura()
returns void language plpgsql security definer
set search_path = public, pg_catalog as $$
declare v_imp bigint; v_nuovo boolean;
begin
  select id into v_imp from public.imprese where user_id = auth.uid() order by id limit 1;
  if v_imp is null then return; end if;
  insert into public.sito_aperture (impresa_id) values (v_imp)
  on conflict (impresa_id, giorno) do update
    set volte = sito_aperture.volte + 1, ultimo = now()
  returning (xmax = 0) into v_nuovo;
  if v_nuovo and not public.avviso_e_prova(v_imp)
     and not exists (select 1 from public.siti_imprese s where s.impresa_id = v_imp) then
    perform public.avviso_sito_scrivi(v_imp, 'sito_entrato', 'Ha aperto «Il tuo sito web»',
            public.avviso_sito_testo('sito_entrato', v_imp));
  end if;
end $$;
revoke all on function public.sito_segna_apertura() from public, anon;
grant execute on function public.sito_segna_apertura() to authenticated;

-- 3. la lista per il pannello admin: testo delle schede sito scritto ADESSO
create or replace function public.admin_avvisi_lista(p_limite int default 150)
returns table (id bigint, tipo text, titolo text, testo text, letto boolean, created_at timestamptz, impresa_id bigint)
language sql stable security definer
set search_path = public, pg_catalog as $$
  select a.id, a.tipo, a.titolo,
         case when a.tipo like 'sito\_%' and a.impresa_id is not null
              then coalesce(public.avviso_sito_testo(a.tipo, a.impresa_id), a.testo)
              else a.testo end,
         a.letto, a.created_at, a.impresa_id
    from public.avvisi_admin a
   order by a.created_at desc
   limit p_limite
$$;
revoke all on function public.admin_avvisi_lista(int) from public, anon, authenticated;

-- 4. pulizia: per ogni impresa resta la scheda sito più recente
delete from public.avvisi_admin a
 using public.avvisi_admin b
 where a.tipo like 'sito\_%' and b.tipo like 'sito\_%'
   and a.impresa_id = b.impresa_id
   and (a.created_at, a.id) < (b.created_at, b.id);

-- 5. Flcostruzioni srls (id 449): la sede vera è a Desio (MB), non a Milano
update public.imprese
   set citta = 'Desio', provincia = 'Monza e della Brianza', lat = 45.6186, lng = 9.2052
 where id = 449 and citta = 'Milano';
