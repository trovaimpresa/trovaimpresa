-- =====================================================================
-- 12 dicembre 2026 — GLI AVVISI DENTRO LE APP iPhone (APNs di Apple)
-- Un telefono iscritto da dentro le app sta in gest_avvisi_sera come gli
-- altri, con endpoint = 'apns://<bundle id>/<token>' (lib/push-apns.js).
-- Non ha le due chiavi del web push: p256dh e auth possono restare vuote.
-- Solo un vincolo tolto, niente si cancella.
-- =====================================================================
alter table public.gest_avvisi_sera alter column p256dh drop not null;
alter table public.gest_avvisi_sera alter column auth drop not null;
