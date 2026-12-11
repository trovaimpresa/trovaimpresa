-- 11 dic 2026 — DOWNLOAD DELLE APP
-- Una riga per giorno, per app, per negozio. La scrive ogni mattina
-- netlify/functions/download-app-giro.js (report di Apple); la legge
-- admin-download-app.js. negozio = 'ios' oggi, 'android' quando l'app
-- sara' su Google Play. Una riga con download = 0 vuol dire «giorno letto,
-- nessun download»: serve a non rileggere lo stesso giorno ogni mattina.
-- Solo service_role: RLS accesa e nessuna regola.
create table if not exists public.download_app (
  giorno      date        not null,
  app         text        not null check (app in ('ti','gest','gio')),
  negozio     text        not null check (negozio in ('ios','android')),
  download    integer     not null default 0,
  aggiornato  timestamptz not null default now(),
  primary key (giorno, app, negozio)
);
alter table public.download_app enable row level security;

-- Com'e' andato l'ultimo giro (per l'avviso nel pannello).
create table if not exists public.download_app_stato (
  negozio      text primary key check (negozio in ('ios','android')),
  ultimo_ok    timestamptz,
  ultimo_giro  timestamptz,
  errore       text
);
alter table public.download_app_stato enable row level security;
