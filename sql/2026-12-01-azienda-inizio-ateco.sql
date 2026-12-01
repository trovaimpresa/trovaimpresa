-- 1 dic 2026 — Dati azienda: data di inizio attivita' e codice ATECO.
-- Facoltativi per tutti i gestionali (modulo «Dati azienda» e
-- gestionale-sito.html). Registrato in js/fondatore.js PROVE.
alter table public.gest_azienda
  add column if not exists inizio_attivita date,
  add column if not exists ateco text;

-- I dati del fondatore (dal certificato di attribuzione P.IVA, letto il 1 dic).
update public.gest_azienda a
   set inizio_attivita = date '2026-04-20',
       ateco = '74.99.99',
       indirizzo = 'Via Dante Alighieri, 5 int. 2'
  from auth.users u
 where u.id = a.user_id and u.email = 'info@trovaimpresa.com';
