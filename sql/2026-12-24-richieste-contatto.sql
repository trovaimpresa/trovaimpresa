-- 24 dic 2026 — «Come vuoi essere contattato?» (telefono, WhatsApp, email), lo sceglie il cliente nel modulo. ESEGUITO.
-- Solo una colonna nuova, niente si cancella. La scrive profilo-impresa.html all'invio.
alter table public.preventivi add column if not exists contatto text check (contatto in ('telefono','whatsapp','email'));
alter table public.incarichi_richieste add column if not exists contatto text check (contatto in ('telefono','whatsapp','email'));
grant select (contatto) on public.preventivi to authenticated;
-- ⛔ «with (security_invoker = true)» va riscritto sempre: senza, replace lo toglie
create or replace view public.preventivi_safe with (security_invoker = true) as
 select id, impresa_id, nome, tipo_lavoro, descrizione, created_at, cognome, risposta, prezzo_min, prezzo_max,
        risposta_at, stato, citta, via, piano, mq, categoria_lavoro, voci_lavoro, validita_giorni, iva_inclusa,
        note_aggiuntive, data_preferita, urgenza, budget, foto, allegati, visto_il,
        esito, esito_il, non_posso_avviso_at, contatto
   from public.preventivi;
