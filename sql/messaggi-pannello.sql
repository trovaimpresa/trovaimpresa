-- =====================================================================
-- TrovaImpresa — MESSAGGI NEL PANNELLO (30 novembre 2026)
-- Da salvare come  sql/messaggi-pannello.sql  — sicuro da rilanciare.
--
-- Deciso da Alex: NIENTE tabella nuova. I «Messaggi da TrovaImpresa» sono
-- la chat che c'era gia' (supporto_messaggi, «Parla con TrovaImpresa»),
-- allargata. Una sola conversazione impresa <-> TrovaImpresa.
--
-- COSA AGGIUNGE
-- 1) modificato_il : quando l'impresa (o Alex) ha cambiato il testo.
-- 2) gruppo        : stesso codice su tutte le righe di un messaggio
--                    mandato «a tutte le imprese» -> Alex lo modifica o
--                    lo cancella per tutte in un colpo solo.
-- 3) L'impresa puo' MODIFICARE e CANCELLARE soltanto i SUOI messaggi.
--    Le risposte di TrovaImpresa (da_admin = true) restano intoccabili:
--    sulle quelle puo' solo segnare «letto».
-- 4) Al contrario: sui SUOI messaggi l'impresa NON puo' cambiare «letto»
--    (se no spegnerebbe da sola il numero rosso di Alex).
--
-- ⚠️ Le regole per riga (RLS) non sanno dire «questa colonna si', quella
--    no, dipende dalla riga». Lo fa il cancello (trigger) qui sotto.
--    Alex lavora dal server (service_role): il cancello lo lascia passare.
-- =====================================================================

alter table public.supporto_messaggi
  add column if not exists modificato_il timestamptz,
  add column if not exists gruppo uuid;

create index if not exists supporto_messaggi_gruppo_idx
  on public.supporto_messaggi (gruppo) where gruppo is not null;
create index if not exists supporto_messaggi_utente_idx
  on public.supporto_messaggi (user_id, created_at desc);

-- ---------- permessi per colonna: cosa si puo' toccare ----------
revoke update on public.supporto_messaggi from authenticated;
grant update (letto, messaggio, modificato_il) on public.supporto_messaggi to authenticated;

-- ---------- cancellare: solo i propri messaggi ----------
drop policy if exists supporto_delete_own on public.supporto_messaggi;
create policy supporto_delete_own on public.supporto_messaggi
  for delete to authenticated
  using (auth.uid() = user_id and da_admin = false);

-- ---------- modificare: solo nella propria chat ----------
drop policy if exists supporto_update_own on public.supporto_messaggi;
create policy supporto_update_own on public.supporto_messaggi
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------- il cancello ----------
create or replace function public.supporto_messaggi_cancello()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  -- Alex (server, service_role) e il proprietario del database passano.
  if coalesce(auth.role(), '') <> 'authenticated' then
    if new.messaggio is distinct from old.messaggio and new.modificato_il is not distinct from old.modificato_il then
      new.modificato_il := now();
    end if;
    return new;
  end if;

  if old.da_admin then
    -- risposta di TrovaImpresa: l'impresa puo' solo segnarla letta
    if new.messaggio is distinct from old.messaggio
       or new.modificato_il is distinct from old.modificato_il then
      raise exception 'Non puoi modificare i messaggi di TrovaImpresa'
        using errcode = '42501';
    end if;
  else
    -- messaggio dell'impresa: il testo si', «letto» no
    if new.letto is distinct from old.letto then
      raise exception 'Non puoi cambiare lo stato di lettura dei tuoi messaggi'
        using errcode = '42501';
    end if;
    if new.messaggio is distinct from old.messaggio then
      if length(btrim(coalesce(new.messaggio, ''))) = 0 then
        raise exception 'Il messaggio non puo'' essere vuoto' using errcode = '23514';
      end if;
      new.modificato_il := now();   -- l'ora la mette il database, non il browser
    else
      new.modificato_il := old.modificato_il;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists supporto_messaggi_cancello on public.supporto_messaggi;
create trigger supporto_messaggi_cancello
  before update on public.supporto_messaggi
  for each row execute function public.supporto_messaggi_cancello();

-- Una modifica o una cancellazione deve arrivare subito anche all'altra
-- parte (pannello aperto): il canale in tempo reale manda la riga intera.
alter table public.supporto_messaggi replica identity full;

-- =====================================================================
-- VERIFICA — una riga di risultato.
-- =====================================================================
select
  (select string_agg(column_name, ', ' order by column_name)
     from information_schema.column_privileges
    where table_schema='public' and table_name='supporto_messaggi'
      and grantee='authenticated' and privilege_type='UPDATE') as colonne_modificabili,
  (select qual from pg_policies where tablename='supporto_messaggi'
      and policyname='supporto_delete_own') as chi_cancella,
  exists(select 1 from pg_trigger where tgname='supporto_messaggi_cancello') as cancello_acceso;

-- =====================================================================
-- 30 nov 2026 (seconda parte) — «Scrivi a chi scegli tu»
-- gruppo_tipo dice se un messaggio di gruppo e' andato a TUTTE le imprese
-- o a quelle SCELTE da Alex. L'impresa non lo puo' cambiare (non e' fra
-- le colonne modificabili qui sopra). ESEGUITO il 30 nov 2026.
-- =====================================================================
alter table public.supporto_messaggi
  add column if not exists gruppo_tipo text check (gruppo_tipo in ('tutte','scelte'));
