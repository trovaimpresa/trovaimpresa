-- ============================================================
-- 22 dic 2026 — LA SPUNTA «PROFILO COMPLETO»
-- profilo_completo(id): dice SOLO si'/no, niente dati dell'impresa.
-- La colonna nuova sta in fondo a imprese_pubbliche (le altre non cambiano):
-- galleria_lavori, che legge questa vista, resta com'e'.
-- ⛔ VA ESEGUITO PRIMA del push: i generatori delle pagine citta'/mestiere
--    chiedono la colonna profilo_completo.
-- Si puo' rilanciare. Risponde con una riga.
-- ============================================================
create or replace function public.profilo_completo(_id bigint)
returns boolean language sql stable security definer
set search_path to 'public', 'pg_catalog' as $$
  select coalesce(public.emilia_requisiti_ok(public.emilia_requisiti(_id)), false);
$$;
revoke all on function public.profilo_completo(bigint) from public;
grant execute on function public.profilo_completo(bigint) to anon, authenticated, service_role;

create or replace view public.imprese_pubbliche as
 SELECT id, user_id, tipo, nome_attivita, nome, telefono, descrizione, anno_fondazione, dipendenti, sito_web,
    citta, cap, indirizzo, provincia, regione, lat, lng, posizione_da, zone, mestieri, mestiere, specializzazioni,
    prestazioni, comuni_competenza, orari, costo, certificazioni, verificata, created_at, logo_url, foto_urls,
    foto_copertina_url, colore_header, personalizzazione, anni_esperienza, rating, num_recensioni, valutazione_media,
    piano, piano_ordine, risponde_24h, preventivo_online, soa_certificata, iso_9001, white_list_antimafia,
    aperto_sabato, parcheggio_cliente, iscritto_albo, consulenza_online, sopralluogo_gratuito,
    tipologia_grande_impresa, tipo_negozio, consegna_domicilio, ritiro_in_negozio, ecommerce, noleggio_attrezzi,
    taglio_su_misura, tipo_professionista, numero_albo, ordine_provinciale, albo_verificato, rc_scadenza, prodotti, marchi,
    public.profilo_completo(id) AS profilo_completo
   FROM public.imprese i
  WHERE COALESCE(is_test, false) = false AND COALESCE(email_confermata, false) = true AND COALESCE(vetrina_attiva, true) = true;

-- Pannello admin: si'/no per TUTTE le imprese, solo per il server
create or replace function public.profili_completi()
returns setof bigint language sql stable security definer
set search_path to 'public', 'pg_catalog' as $$
  select id from public.imprese where public.profilo_completo(id);
$$;
revoke all on function public.profili_completi() from public, anon, authenticated;
grant execute on function public.profili_completi() to service_role;

select count(*) || ' imprese pubbliche, ' || count(*) filter (where profilo_completo) || ' con la spunta blu' as esito
  from public.imprese_pubbliche;
