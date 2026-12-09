-- 9 dic 2026 (Alex: «non ho ricevuto un avviso per email dell'acquisto dei
-- crediti, è buono che la ricevo»). Ogni pacchetto comprato (crediti AI,
-- messaggi della chat, invii SDI) diventa un avviso in `avvisi_admin`:
-- lo vedi nel pannello (Avvisi) e ti arriva per email SUBITO, come chi
-- paga il sito (avvisi-admin-email.js: tipo 'crediti_comprati' = urgente).
create or replace function public.avvisi_pacchetto_trg()
returns trigger language plpgsql security definer
set search_path to 'public', 'pg_catalog'
as $$
declare
  v_imp public.imprese%rowtype;
  v_cosa text;
begin
  if coalesce(new.centesimi, 0) <= 0 then return new; end if;
  v_cosa := case new.prodotto
    when 'crediti-ai'    then 'i crediti AI'
    when 'messaggi-chat' then 'i messaggi della Chat con AI'
    when 'invii-sdi'     then 'gli invii di fatture elettroniche'
    else null end;
  if v_cosa is null then return new; end if;
  if new.impresa_id is not null then
    select * into v_imp from public.imprese where id = new.impresa_id;
  end if;
  if v_imp.id is null and new.email is not null then
    select * into v_imp from public.imprese where lower(email) = lower(new.email) order by id limit 1;
  end if;
  if upper(coalesce(v_imp.nome_attivita, v_imp.nome, '')) like 'PROVA%' then return new; end if;
  insert into public.avvisi_admin (tipo, titolo, testo, impresa_id)
  values ('crediti_comprati',
          'Ha comprato ' || v_cosa || ': ' || replace(to_char(new.centesimi / 100.0, 'FM999990.00'), '.', ',') || ' €',
          coalesce(nullif(v_imp.nome_attivita, ''), nullif(v_imp.nome, ''), 'Impresa non trovata')
          || coalesce(' (' || nullif(v_imp.citta, '') || ')', '')
          || coalesce(' — ' || nullif(coalesce(v_imp.email, new.email), ''), '')
          || coalesce(' — ' || nullif(v_imp.telefono, ''), ''),
          v_imp.id);
  return new;
exception when others then
  return new;   -- l'avviso non deve mai bloccare la registrazione del pagamento
end $$;

drop trigger if exists avvisi_pacchetto on public.pagamenti;
create trigger avvisi_pacchetto after insert on public.pagamenti
  for each row execute function public.avvisi_pacchetto_trg();
