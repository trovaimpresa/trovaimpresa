-- ============================================================
-- TrovaImpresa — PREZZI DEI PREVENTIVI SENZA NOMI (20 dicembre 2026)
-- Lo scrive netlify/functions/capitolato.mjs (fase 'blocchi', funzione
-- righeMercato) con la chiave di servizio. Serve, quando ci saranno
-- abbastanza dati, a mostrare i prezzi VERI di mercato per lavoro e zona.
--
-- ⛔ NIENTE DATI DI PERSONE: niente testo della riga o del preventivo, niente
--    nomi, telefoni, impresa, utente, dispositivo, indirizzo di rete.
--    Solo: lavoro, lavoro dettato, provincia, regione, tipo, 2-3 parole tecniche
--    («tinteggiatura», «lavabile»), quantita', unita', importo, totale,
--    giorno, se da cliente o da impresa.
-- ⛔ Tabella CHIUSA: solo service_role (niente anon, niente authenticated).
-- Si puo' rilanciare quante volte si vuole.
-- ============================================================

create table if not exists public.capitolato_prezzi (
  id bigint generated always as identity primary key,
  giorno date not null default current_date,
  lavoro text not null check (length(lavoro) <= 60),
  dettato text check (dettato is null or length(dettato) <= 60),
  regione text check (regione is null or length(regione) <= 30),
  tipo text not null check (tipo in ('privato', 'condominio', 'ente')),
  parole text[] not null default '{}' check (coalesce(array_length(parole, 1), 0) <= 3),
  quantita numeric check (quantita is null or quantita > 0),
  unita text check (unita is null or unita in ('m²', 'm', 'm³', 'cad', 'kg', 'ora')),
  importo numeric check (importo is null or importo > 0),
  totale numeric check (totale is null or totale > 0),
  da text not null check (da in ('cliente', 'impresa'))
);
alter table public.capitolato_prezzi enable row level security;
revoke all on public.capitolato_prezzi from anon, authenticated;
grant select, insert, delete on public.capitolato_prezzi to service_role;

-- 20 dic 2026 (sera) — LA PROVINCIA: il modulo ora la chiede (obbligatoria) e la
-- regione si ricava da lei. Prima la regione era sempre «Lazio», anche quando
-- non lo era: quelle righe vecchie (senza provincia) restano, ma la regione
-- finta si toglie (null = zona non conosciuta).
alter table public.capitolato_prezzi add column if not exists provincia text;
alter table public.capitolato_prezzi drop constraint if exists capitolato_prezzi_provincia_lunga;
alter table public.capitolato_prezzi add constraint capitolato_prezzi_provincia_lunga
  check (provincia is null or length(provincia) between 2 and 40);
update public.capitolato_prezzi set regione = null where provincia is null and regione is not null;

create index if not exists capitolato_prezzi_lavoro on public.capitolato_prezzi (lavoro, regione);
create index if not exists capitolato_prezzi_provincia on public.capitolato_prezzi (lavoro, provincia);

comment on table public.capitolato_prezzi is
  'Prezzi dei preventivi del Capitolato, SENZA NOMI (20 dic 2026). Solo service_role. Vedi sql/capitolato-prezzi.sql';
