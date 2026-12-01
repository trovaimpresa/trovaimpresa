-- 1 dic 2026 — crea_fattura_pubblicita: data_pagata = GIORNO DEL PAGAMENTO
--
-- Prima: data_pagata = p_data (il giorno in cui si fa la fattura).
-- Ma «Tasse e fisco» conta l'incasso dal giorno in cui e' PAGATA: un cliente
-- che paga il 31 dicembre e la cui fattura parte il 2 gennaio finiva
-- nell'anno sbagliato.
-- Ora: data_pagata = giorno di Roma di fatture_pubblicita.pagato_il
-- (se manca, come prima: p_data). La data della fattura e il numero restano
-- quelli di oggi (p_data), come vuole la legge.
-- Vale anche per la «fattura a mano» (fattura-a-mano.js): usa la stessa coda.

create or replace function public.crea_fattura_pubblicita(
  p_coda uuid, p_user uuid, p_mestiere uuid, p_data date,
  p_cli_nome text, p_cli_piva text, p_cli_cf text, p_cli_indirizzo text,
  p_cli_cap text, p_cli_citta text, p_cli_prov text, p_cli_sdi text, p_cli_pec text,
  p_descrizione text, p_prezzo numeric, p_bollo numeric)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare v_gia uuid; v_pagato timestamptz; v_anno integer := extract(year from p_data)::integer;
        v_num integer; v_id uuid; v_data_pagata date;
begin
  perform pg_advisory_xact_lock(hashtext('fattura-numero:' || p_user::text));
  select fattura_id, pagato_il into v_gia, v_pagato from public.fatture_pubblicita where id = p_coda for update;
  if not found then raise exception 'riga della coda non trovata'; end if;
  if v_gia is not null then
    return (select jsonb_build_object('id', id, 'numero', numero, 'anno', anno, 'nuova', false) from public.gest_fatture where id = v_gia);
  end if;
  v_data_pagata := coalesce((v_pagato at time zone 'Europe/Rome')::date, p_data);
  v_num := public.fattura_prossimo_numero(p_user, v_anno);
  insert into public.gest_fatture (user_id, mestiere_id, anno, numero, tipo, data, stato, data_pagata,
    cli_nome, cli_piva, cli_cod_fiscale, cli_indirizzo, cli_cap, cli_citta, cli_prov,
    cli_sdi, cli_pec, regime_fiscale, ritenuta_perc, bollo, sconto, modo_pagamento)
  values (p_user, p_mestiere, v_anno, v_num, 'fattura', p_data, 'pagata', v_data_pagata,
    p_cli_nome, p_cli_piva, p_cli_cf, p_cli_indirizzo, p_cli_cap, p_cli_citta, p_cli_prov,
    p_cli_sdi, p_cli_pec, 'RF19', 0, coalesce(p_bollo, 0), 0, 'carta')
  returning id into v_id;
  insert into public.gest_fattura_righe (user_id, fattura_id, descrizione, qta, prezzo, iva, ordine)
  values (p_user, v_id, p_descrizione, 1, p_prezzo, 0, 0);
  update public.fatture_pubblicita set fattura_id = v_id where id = p_coda;
  return jsonb_build_object('id', v_id, 'numero', v_num, 'anno', v_anno, 'nuova', true);
end $function$;

revoke all on function public.crea_fattura_pubblicita(uuid,uuid,uuid,date,text,text,text,text,text,text,text,text,text,text,numeric,numeric) from public, anon, authenticated;
grant execute on function public.crea_fattura_pubblicita(uuid,uuid,uuid,date,text,text,text,text,text,text,text,text,text,text,numeric,numeric) to service_role;
