-- =====================================================================
-- 19 dic 2026 — IL GUADAGNO DI OGNI LAVORO, PER EMILIA (chat del gestionale)
--
-- «Su Rossi quanto guadagno?» «Ci sto rimettendo?»
-- E' LO STESSO CONTO della scheda del lavoro, del Report e del Riepilogo
-- (js/gest-ore-spese.js: margineLavoro + caricaManodopera + cartePerLavoro
-- + rimborsiInFattura):
--
--   guadagno = prezzo del lavoro + rimborso spese nelle fatture al cliente
--            − spese del lavoro (anche quelle con la carta, se non pagano
--              una fattura di fornitore) − fatture dei fornitori
--            − manodopera (ore x costo orario di chi le ha fatte; ore senza
--              nome o di chi non ha il costo = media della squadra di oggi;
--              lavoro senza righe ore = casella «ore» x media)
--
-- ⛔ Se cambia il conto nel browser, va cambiato QUI uguale (e viceversa):
--    il banco tools/banco-guadagno-lavori.mjs mette a confronto i due.
-- ⛔ SECURITY DEFINER come chat_soldi: chi chiede = auth.uid(), e il reparto
--    deve essere suo. Va chiamata col client dell'ISCRITTO.
-- Il carburante non ha un lavoro: entra solo se pagato con la carta
-- scrivendo il lavoro (movimento della carta), come nella scheda.
-- =====================================================================
create or replace function public.chat_guadagno_lavori(
  p_mestiere uuid,
  p_parola   text default null,
  p_quanti   int  default 15
) returns json
language plpgsql
security definer
set search_path to 'public', 'auth', 'pg_catalog'
as $function$
declare
  v_chi   uuid := auth.uid();
  v_media numeric;
  v_par   text := nullif(btrim(coalesce(p_parola, '')), '');
  v_n     int  := least(greatest(coalesce(p_quanti, 15), 1), 30);
  v_r     json;
begin
  if v_chi is null or p_mestiere is null then
    return json_build_object('errore', 'manca chi chiede o il reparto');
  end if;
  if not exists (select 1 from public.gest_mestieri m where m.id = p_mestiere and m.user_id = v_chi) then
    return json_build_object('errore', 'questo reparto non e'' tuo');
  end if;

  -- media dei costi orari della squadra di OGGI (fuori dal Cestino, costo > 0)
  select coalesce(avg(o.costo_orario), 0) into v_media
    from public.gest_operatori o
   where o.user_id = v_chi and o.eliminato_il is null and coalesce(o.costo_orario, 0) > 0;

  with lav as (
    select l.id, l.descrizione, l.stato, l.fatt_stato, coalesce(l.importo, 0) as prezzo,
           coalesce(l.ore, 0) as ore_casella, c.nome as cliente, l.created_at
      from public.gest_lavori l
      left join public.gest_clienti c on c.id = l.cliente_id and c.user_id = v_chi
     where l.user_id = v_chi and l.mestiere_id = p_mestiere and l.eliminato_il is null
       and (v_par is null
            or l.descrizione ilike '%' || v_par || '%'
            or c.nome ilike '%' || v_par || '%')
  ),
  sp as (
    select s.lavoro_id, sum(coalesce(s.importo, 0)) as tot
      from public.gest_spese s join lav on lav.id = s.lavoro_id
     where s.user_id = v_chi and s.eliminato_il is null
     group by s.lavoro_id
  ),
  ca as (
    select m.lavoro_id, sum(coalesce(m.importo, 0)) as tot
      from public.gest_carte_movimenti m join lav on lav.id = m.lavoro_id
     where m.user_id = v_chi and m.tipo = 'spesa' and m.fattura_forn_id is null
     group by m.lavoro_id
  ),
  ff as (
    select f.lavoro_id, sum(coalesce(f.importo, 0)) as tot
      from public.gest_fatture_fornitori f join lav on lav.id = f.lavoro_id
     where f.user_id = v_chi and f.eliminato_il is null
     group by f.lavoro_id
  ),
  -- tariffa di ognuno: TUTTE le persone, anche nel Cestino (i conti di ieri non si muovono)
  tar as (
    select o.id, coalesce(o.costo_orario, 0) as costo
      from public.gest_operatori o where o.user_id = v_chi
  ),
  ore_r as (
    select h.lavoro_id, h.ore,
           case when t.id is not null and t.costo > 0 then t.costo else v_media end as costo,
           not (t.id is not null and t.costo > 0) as alla_media
      from public.gest_ore h
      join lav on lav.id = h.lavoro_id
      left join tar t on t.id = h.operatore_id
     where h.user_id = v_chi and h.eliminato_il is null and coalesce(h.ore, 0) <> 0
  ),
  md as (
    select lavoro_id, sum(ore * costo) as tot, sum(ore) as ore,
           sum(case when alla_media then ore else 0 end) as ore_media
      from ore_r group by lavoro_id
  ),
  -- rimborso spese nelle fatture al cliente: una fattura con piu' lavori, parti uguali
  fl as (
    select fl.fattura_id, fl.lavoro_id from public.gest_fattura_lavori fl
     where fl.user_id = v_chi and fl.lavoro_id in (select id from lav)
  ),
  rim as (
    select fl.lavoro_id,
           sum(f.spese_iva / (select count(*) from public.gest_fattura_lavori x
                               where x.user_id = v_chi and x.fattura_id = f.id)) as tot
      from fl join public.gest_fatture f on f.id = fl.fattura_id
     where f.user_id = v_chi and f.eliminato_il is null
       and coalesce(f.spese_iva, 0) > 0
       and coalesce(f.stato, '') <> 'annullata'
       and coalesce(f.tipo, '') not ilike '%nota%'
     group by fl.lavoro_id
  ),
  conto as (
    select lav.*,
           coalesce(sp.tot, 0) + coalesce(ca.tot, 0) as spese,
           coalesce(ca.tot, 0) as di_cui_con_la_carta,
           coalesce(ff.tot, 0) as fatture_fornitori,
           coalesce(rim.tot, 0) as rimborso_in_fattura,
           case when md.lavoro_id is not null then md.tot
                when lav.ore_casella > 0 then lav.ore_casella * v_media else 0 end as manodopera,
           case when md.lavoro_id is not null then md.ore else greatest(lav.ore_casella, 0) end as ore,
           case when md.lavoro_id is not null then md.ore_media
                when lav.ore_casella > 0 then lav.ore_casella else 0 end as ore_alla_media
      from lav
      left join sp  on sp.lavoro_id  = lav.id
      left join ca  on ca.lavoro_id  = lav.id
      left join ff  on ff.lavoro_id  = lav.id
      left join md  on md.lavoro_id  = lav.id
      left join rim on rim.lavoro_id = lav.id
  ),
  fin as (
    select conto.*,
           prezzo + rimborso_in_fattura - spese - fatture_fornitori - manodopera as guadagno
      from conto
     -- come il Report: solo i lavori con un prezzo o qualche costo
     where prezzo > 0 or spese <> 0 or fatture_fornitori <> 0 or manodopera <> 0
  )
  select json_build_object(
    'costo_orario_medio_squadra', round(v_media, 2),
    'lavori_contati', (select count(*) from fin),
    'in_perdita', (select count(*) from fin where guadagno < 0),
    'guadagno_tutti_i_lavori', (select round(coalesce(sum(guadagno), 0), 2) from fin),
    'lavori', coalesce((
      select json_agg(x) from (
        select id, descrizione, cliente, stato, fatt_stato as fattura,
               round(prezzo, 2) as prezzo,
               round(rimborso_in_fattura, 2) as rimborso_in_fattura,
               round(spese, 2) as spese,
               round(di_cui_con_la_carta, 2) as di_cui_con_la_carta,
               round(fatture_fornitori, 2) as fatture_fornitori,
               round(ore, 2) as ore,
               round(manodopera, 2) as manodopera,
               round(ore_alla_media, 2) as ore_contate_alla_media,
               round(guadagno, 2) as guadagno,
               (prezzo = 0) as senza_prezzo
          from fin
         -- prima quelli che vanno peggio (come il Report)
         order by guadagno asc, created_at desc
         limit v_n) x), '[]'::json)
  ) into v_r;
  return v_r;
end;
$function$;

revoke all on function public.chat_guadagno_lavori(uuid, text, int) from public, anon;
grant execute on function public.chat_guadagno_lavori(uuid, text, int) to authenticated;
