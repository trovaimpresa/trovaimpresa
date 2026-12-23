-- =====================================================================
-- 23 dicembre 2026 — «SUONA IL TELEFONO»: gli avvisi fra capo e squadra
-- squadra = questo telefono suona quando l'altra parte scrive in chat, il
--   capo da' un lavoro, l'operaio manda la giornata
--   (netlify/functions/avviso-squadra.js).
-- gest_avvisi_squadra: cosa e' gia' stato avvisato, cosi' la stessa cosa non
--   suona due volte. Nessuna regola: ci arriva solo il server.
-- Solo aggiunte, niente si toglie. Si puo' rilanciare.
-- =====================================================================
alter table public.gest_avvisi_sera add column if not exists squadra boolean not null default false;
create table if not exists public.gest_avvisi_squadra (
  chiave text primary key check (char_length(chiave) < 200),
  creato_il timestamptz not null default now()
);
alter table public.gest_avvisi_squadra enable row level security;
revoke all on public.gest_avvisi_squadra from anon, authenticated;
grant select, insert, delete on public.gest_avvisi_squadra to service_role;
