-- 1 dic 2026 — DATI PER LA FATTURA degli spazi pubblicitari.
-- Lucia (commercialista): fattura elettronica a ogni pagamento, anche al
-- privato. Servono: P.IVA + codice fiscale + sede + SDI o PEC (chi ha P.IVA),
-- oppure nome + codice fiscale + residenza (privato).
--
-- Tabella A PARTE, non colonne in "imprese": l'indirizzo di residenza di un
-- privato non deve mai finire sulla scheda pubblica. Qui lo legge solo il
-- proprietario (e il fondatore).

create table if not exists public.dati_fatturazione (
  impresa_id     bigint primary key references public.imprese(id) on delete cascade,
  tipo           text not null check (tipo in ('piva','privato')),
  denominazione  text not null check (length(trim(denominazione)) >= 2),
  partita_iva    text,
  codice_fiscale text not null,
  indirizzo      text not null check (length(trim(indirizzo)) >= 3),
  cap            text not null check (cap ~ '^[0-9]{5}$'),
  comune         text not null check (length(trim(comune)) >= 2),
  provincia      text not null check (provincia ~ '^[A-Z]{2}$'),
  codice_sdi     text check (codice_sdi is null or codice_sdi ~ '^[A-Z0-9]{7}$'),
  pec            text check (pec is null or pec ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  aggiornato_il  timestamptz not null default now(),
  -- chi ha la P.IVA: 11 cifre, CF di 11 cifre o 16 caratteri, SDI o PEC
  constraint fatt_piva_completa check (
    tipo <> 'piva' or (
      partita_iva ~ '^[0-9]{11}$'
      and codice_fiscale ~ '^([0-9]{11}|[A-Z0-9]{16})$'
      and (codice_sdi is not null or pec is not null)
    )
  ),
  -- privato: CF di persona (16 caratteri), niente P.IVA
  constraint fatt_privato_completo check (
    tipo <> 'privato' or (
      codice_fiscale ~ '^[A-Z0-9]{16}$' and partita_iva is null
    )
  )
);

alter table public.dati_fatturazione enable row level security;

drop policy if exists fatt_leggi_propri on public.dati_fatturazione;
create policy fatt_leggi_propri on public.dati_fatturazione for select
  using (impresa_id in (select id from public.imprese where user_id = auth.uid()) or sono_il_fondatore());

drop policy if exists fatt_scrivi_propri on public.dati_fatturazione;
create policy fatt_scrivi_propri on public.dati_fatturazione for insert
  with check (impresa_id in (select id from public.imprese where user_id = auth.uid()));

drop policy if exists fatt_aggiorna_propri on public.dati_fatturazione;
create policy fatt_aggiorna_propri on public.dati_fatturazione for update
  using (impresa_id in (select id from public.imprese where user_id = auth.uid()))
  with check (impresa_id in (select id from public.imprese where user_id = auth.uid()));

create or replace function public.dati_fatturazione_ora() returns trigger
language plpgsql as $$ begin new.aggiornato_il := now(); return new; end $$;
drop trigger if exists trg_fatt_ora on public.dati_fatturazione;
create trigger trg_fatt_ora before update on public.dati_fatturazione
  for each row execute function public.dati_fatturazione_ora();
