-- =====================================================================
-- 8 dicembre 2026 — FATTURE PRONTE PER IL 2027
--
-- 1) La cifra di controllo della PARTITA IVA e la lettera finale del
--    CODICE FISCALE controllate anche dal database (prima solo dalla pagina
--    e da dati-fattura.js). Chi scrive da un'altra strada (il modulo dei
--    pannelli scrive diretto con la chiave pubblica) non passa piu' un
--    numero sbagliato: lo SDI lo scarterebbe.
--    ⛔ Stessa regola di js/dati-fattura-modulo.js e lib/controlli-fiscali.js.
-- 2) dati_fattura_inviti: il link «scrivi i dati» per chi ha un abbonamento
--    che sta per rinnovarsi senza dati (lib/rinnovi-dati.js). Lo legge solo
--    il server (RLS accesa, nessuna regola = nessuno dal browser).
-- 3) fatture_pubblicita.corretta_il: la fattura scartata dallo SDI e
--    rimandata coi dati giusti (l'email al cliente dice «corretta»).
-- =====================================================================

create or replace function public.piva_giusta(p text) returns boolean
language plpgsql immutable as $$
declare s int := 0; c int; i int;
begin
  if p is null or p !~ '^[0-9]{11}$' then return false; end if;
  for i in 1..11 loop
    c := substr(p, i, 1)::int;
    if i % 2 = 0 then c := c * 2; if c > 9 then c := c - 9; end if; end if;
    s := s + c;
  end loop;
  return s % 10 = 0;
end $$;

create or replace function public.cf_giusto(cf text) returns boolean
language plpgsql immutable as $$
declare
  pari  text := '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  disp  int[] := array[1,0,5,7,9,13,15,17,19,21, 1,0,5,7,9,13,15,17,19,21,2,4,18,20,11,3,6,8,12,14,16,10,22,25,24,23];
  s int := 0; ch text; pos int; i int;
begin
  if cf is null then return false; end if;
  cf := upper(cf);
  if cf ~ '^[0-9]{11}$' then return public.piva_giusta(cf); end if;
  if cf !~ '^[A-Z0-9]{16}$' then return false; end if;
  for i in 1..15 loop
    ch := substr(cf, i, 1);
    pos := strpos(pari, ch) - 1;                      -- 0..35
    if i % 2 = 1 then s := s + disp[pos + 1];         -- dispari (1a, 3a, ...)
    else s := s + case when pos < 10 then pos else pos - 10 end;
    end if;
  end loop;
  return chr(65 + (s % 26)) = substr(cf, 16, 1);
end $$;

alter table public.dati_fatturazione drop constraint if exists fatt_piva_cifra;
alter table public.dati_fatturazione add constraint fatt_piva_cifra
  check (tipo <> 'piva' or public.piva_giusta(partita_iva));
alter table public.dati_fatturazione drop constraint if exists fatt_cf_lettera;
alter table public.dati_fatturazione add constraint fatt_cf_lettera
  check (public.cf_giusto(codice_fiscale));

create table if not exists public.dati_fattura_inviti (
  token           uuid primary key default gen_random_uuid(),
  impresa_id      bigint not null references public.imprese(id) on delete cascade,
  subscription_id text not null,
  rinnovo         date not null,
  centesimi       integer,
  servizio        text,
  creato_il       timestamptz not null default now(),
  unique (subscription_id, rinnovo)
);
alter table public.dati_fattura_inviti enable row level security;

alter table public.fatture_pubblicita add column if not exists corretta_il timestamptz;
