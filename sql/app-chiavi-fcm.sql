-- =====================================================================
-- 12 dicembre 2026 — LA CHIAVE DI FIREBASE (avvisi dentro le app Android)
-- Una riga sola (id=1): in «chiave» Alex incolla TUTTO il file .json della
-- chiave Firebase (Impostazioni progetto → Account di servizio).
-- La legge solo il server (lib/push-fcm.js con la chiave service_role):
-- chiusa come app_chiavi_push (RLS accesa, nessuna regola, niente anon).
-- Sta qui e non su Netlify perche' le variabili delle funzioni Netlify
-- hanno un tetto di 4 KB in tutto e la chiave da sola ne pesa quasi 2.
-- =====================================================================
create table if not exists public.app_chiavi_fcm (
  id int primary key default 1 check (id = 1),
  chiave text,
  aggiornata timestamptz default now()
);
alter table public.app_chiavi_fcm enable row level security;
revoke all on public.app_chiavi_fcm from anon, authenticated;
insert into public.app_chiavi_fcm (id) values (1) on conflict (id) do nothing;
