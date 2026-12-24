-- 24 dic 2026 — «Rispondi · Ci ho parlato · Non posso» sulle richieste dei clienti (ok di Alex sulla foto)
-- Solo colonne nuove, niente si cancella.
--  esito                 : parlato = l'impresa ha sentito il cliente (telefono, WhatsApp) · non_posso = non prende il lavoro
--  esito_il              : quando l'ha segnato
--  non_posso_avviso_at   : email al cliente «non può seguire il lavoro» (una volta sola)
--  promemoria2_inviato_at: promemoria a chi ha APERTO la richiesta e non ha fatto niente (una volta sola)
-- Li scrive netlify/functions/richiesta-esito.js e richieste-promemoria.js.
alter table public.preventivi
  add column if not exists esito text check (esito in ('parlato','non_posso')),
  add column if not exists esito_il timestamptz,
  add column if not exists non_posso_avviso_at timestamptz,
  add column if not exists promemoria2_inviato_at timestamptz;
alter table public.incarichi_richieste
  add column if not exists esito text check (esito in ('parlato','non_posso')),
  add column if not exists esito_il timestamptz,
  add column if not exists non_posso_avviso_at timestamptz,
  add column if not exists promemoria2_inviato_at timestamptz;

grant select (esito, esito_il, non_posso_avviso_at) on public.preventivi to authenticated;

-- ⛔ «with (security_invoker = true)» va riscritto sempre: senza, replace lo toglie
create or replace view public.preventivi_safe with (security_invoker = true) as
 select id, impresa_id, nome, tipo_lavoro, descrizione, created_at, cognome, risposta, prezzo_min, prezzo_max,
        risposta_at, stato, citta, via, piano, mq, categoria_lavoro, voci_lavoro, validita_giorni, iva_inclusa,
        note_aggiuntive, data_preferita, urgenza, budget, foto, allegati, visto_il,
        esito, esito_il, non_posso_avviso_at
   from public.preventivi;

-- la richiesta 82 ha gia' avuto il promemoria a mano il 24 dic
update public.preventivi set promemoria2_inviato_at = now() where id = 82 and promemoria2_inviato_at is null;
