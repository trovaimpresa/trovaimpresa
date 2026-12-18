-- 18 dic 2026 — contatore dei clic sui bottoni delle app (js/app-invito.js). ESEGUITO.
alter table public.visite_clienti drop constraint if exists visite_clienti_tipo_check;
alter table public.visite_clienti add constraint visite_clienti_tipo_check
  check (tipo = any (array['scheda','ricerca','clic_guida','clic_banda','clic_app']));
