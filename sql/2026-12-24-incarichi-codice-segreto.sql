-- 24 dic 2026 — IL CODICE SEGRETO DEL CLIENTE non lo legge piu' il professionista.
-- Con token_cliente si apre la pagina del cliente (richiesta.html?t=...).
-- Come `preventivi`: dal browser si leggono solo le colonne elencate qui.
-- ⛔ Una colonna NUOVA di incarichi_richieste non si legge dal browser finche' non le si da'
--    il permesso:  grant select (nuova) on public.incarichi_richieste to authenticated;
-- ⚠️ Prima si pubblica il pannello senza select('*'), poi si esegue questo file.
revoke select on public.incarichi_richieste from anon, authenticated;
grant select (id, created_at, professionista_id, nome, email, telefono, prestazione, comune, urgenza, note,
  documenti, stato, risposta, onorario, risposta_at, visto_il, preventivo_creato_id,
  esito, esito_il, non_posso_avviso_at, contatto) on public.incarichi_richieste to authenticated;

-- Dal browser non si cambiano: il codice, la conversazione, il legame con la prima richiesta
-- e l'EMAIL del cliente (chi la cambia con la sua riceve l'email col link segreto).
create or replace function public.richiesta_proteggi_codici() returns trigger
language plpgsql set search_path = public as $$
begin
  if current_user in ('anon','authenticated') then
    if tg_op = 'INSERT' then new.mandata_da := null; new.chat_conv := null;
    else
      new.mandata_da := old.mandata_da; new.token_cliente := old.token_cliente;
      new.chat_conv := old.chat_conv; new.email := old.email;
    end if;
  end if;
  return new;
end $$;
