-- 1 dic 2026 — PEZZO 2: LA FATTURA ELETTRONICA DEGLI SPAZI PUBBLICITARI
--
-- A ogni incasso della pubblicita' (primo mese e ogni rinnovo) il campanello
-- di Stripe scrive UNA riga qui. Poi netlify/functions/lib/fattura-pubblicita.js:
--   1. legge i dati del cliente da dati_fatturazione (se mancano: aspetta e
--      avvisa Alex);
--   2. crea la fattura nel gestionale di Alex (info@trovaimpresa.com), reparto
--      «TrovaImpresa», col numero giusto — funzione crea_fattura_pubblicita;
--   3. la manda allo SDI con Openapi;
--   4. manda al cliente l'email col PDF.
--
-- ⛔ Una riga per pagamento: «riferimento» e' l'id di Stripe (cs_... per il
--    primo mese, in_... per i rinnovi) ed e' UNICO. Stripe a volte manda lo
--    stesso avviso due volte: la seconda non fa una seconda fattura.
-- ⛔ La tabella la tocca solo il server (service key). Alex la legge.

create table if not exists public.fatture_pubblicita (
  id               uuid primary key default gen_random_uuid(),
  riferimento      text not null unique,
  annuncio_id      uuid references public.annunci_pubblicitari(id) on delete set null,
  impresa_id       bigint,
  centesimi        integer not null check (centesimi > 0),
  pagato_il        timestamptz not null,
  periodo_da       date,
  periodo_a        date,
  stato            text not null default 'da_fare'
                   check (stato in ('da_fare','attesa_dati','inviata','errore')),
  fattura_id       uuid references public.gest_fatture(id) on delete set null,
  tentativi        integer not null default 0,
  errore           text,
  email_cliente_il timestamptz,
  avviso_alex_il   timestamptz,
  creata_il        timestamptz not null default now()
);
create index if not exists fatture_pubblicita_stato on public.fatture_pubblicita (stato);

alter table public.fatture_pubblicita enable row level security;
drop policy if exists fattpub_fondatore on public.fatture_pubblicita;
create policy fattpub_fondatore on public.fatture_pubblicita for select using (sono_il_fondatore());

-- LA FATTURA NEL GESTIONALE DI ALEX, col numero giusto, in un colpo solo.
-- La serratura (pg_advisory_xact_lock) fa si' che due pagamenti nello stesso
-- istante non prendano lo stesso numero. Se la riga della coda ha gia' la sua
-- fattura, restituisce quella: mai due fatture per lo stesso incasso.
create or replace function public.crea_fattura_pubblicita(
  p_coda uuid, p_user uuid, p_mestiere uuid, p_data date,
  p_cli_nome text, p_cli_piva text, p_cli_cf text, p_cli_indirizzo text,
  p_cli_cap text, p_cli_citta text, p_cli_prov text, p_cli_sdi text, p_cli_pec text,
  p_descrizione text, p_prezzo numeric, p_bollo numeric
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_gia    uuid;
  v_anno   integer := extract(year from p_data)::integer;
  v_num    integer;
  v_id     uuid;
begin
  perform pg_advisory_xact_lock(hashtext('fattura-numero:' || p_user::text));

  select fattura_id into v_gia from public.fatture_pubblicita where id = p_coda for update;
  if not found then raise exception 'riga della coda non trovata'; end if;
  if v_gia is not null then
    return (select jsonb_build_object('id', id, 'numero', numero, 'anno', anno, 'nuova', false)
              from public.gest_fatture where id = v_gia);
  end if;

  v_num := public.fattura_prossimo_numero(p_user, v_anno);

  insert into public.gest_fatture (
    user_id, mestiere_id, anno, numero, tipo, data, stato, data_pagata,
    cli_nome, cli_piva, cli_cod_fiscale, cli_indirizzo, cli_cap, cli_citta, cli_prov,
    cli_sdi, cli_pec, regime_fiscale, ritenuta_perc, bollo, sconto, modo_pagamento
  ) values (
    p_user, p_mestiere, v_anno, v_num, 'fattura', p_data, 'pagata', p_data,
    p_cli_nome, p_cli_piva, p_cli_cf, p_cli_indirizzo, p_cli_cap, p_cli_citta, p_cli_prov,
    p_cli_sdi, p_cli_pec, 'RF19', 0, coalesce(p_bollo, 0), 0, 'carta'
  ) returning id into v_id;

  insert into public.gest_fattura_righe (user_id, fattura_id, descrizione, qta, prezzo, iva, ordine)
  values (p_user, v_id, p_descrizione, 1, p_prezzo, 0, 0);

  update public.fatture_pubblicita set fattura_id = v_id where id = p_coda;
  return jsonb_build_object('id', v_id, 'numero', v_num, 'anno', v_anno, 'nuova', true);
end $$;

revoke all on function public.crea_fattura_pubblicita(uuid,uuid,uuid,date,text,text,text,text,text,text,text,text,text,text,numeric,numeric) from public, anon, authenticated;
grant execute on function public.crea_fattura_pubblicita(uuid,uuid,uuid,date,text,text,text,text,text,text,text,text,text,text,numeric,numeric) to service_role;
