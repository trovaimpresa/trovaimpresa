-- DOCUMENTI DELL'AZIENDA (1 dic 2026) — reparto «Documenti» del gestionale.
-- Stesso deposito (bucket gestionale-foto) e stessa tabella (gest_foto) dei
-- documenti di cliente e fornitore. Riga: tipo='doc_azienda'.
-- ⛔ Documenti personali (codice fiscale): file in <utente>/documenti/, chiusi
--    ai collaboratori come «attestati»; righe di gest_foto chiuse anche loro.

alter table public.gest_foto     add column if not exists categoria text;
alter table public.gest_foto     add column if not exists scadenza  date;
alter table public.gest_scadenze add column if not exists documento_id uuid;
create index if not exists gest_scadenze_documento_idx on public.gest_scadenze(documento_id) where documento_id is not null;
create index if not exists gest_foto_doc_azienda_idx   on public.gest_foto(user_id, created_at desc) where tipo = 'doc_azienda';

create or replace function public.gest_file_reparto(_path text)
returns text language sql immutable
set search_path to 'public','storage','pg_catalog'
as $$
  select case coalesce((storage.foldername(_path))[2],'')
           when 'fatture'        then 'fatture'
           when 'clienti'        then 'clienti'
           when 'fornitori'      then 'fornitori'
           when 'commercialista' then 'commercialista'
           when 'giornate'       then 'giornate'
           when 'attestati'      then 'attestati'
           when 'documenti'      then 'documenti'
           else 'lavoro' end;
$$;

create or replace function public.gest_puo_file(_bucket text, _path text, _azione text)
returns boolean language sql stable security definer
set search_path to 'public','storage','pg_catalog'
as $$
  select case
    when gest_file_impresa(_path) is null then false
    when gest_file_impresa(_path) = auth.uid() then true
    when _bucket = 'gestionale-video' then
      case _azione
        when 'legge'  then gest_puo_sezione(gest_file_impresa(_path),'foto')
                        or gest_puo_sezione(gest_file_impresa(_path),'lavori')
        when 'carica' then gest_puo_sezione(gest_file_impresa(_path),'foto')
        else false
      end
    when _bucket = 'gestionale-foto' then
      case gest_file_reparto(_path)
        when 'commercialista' then false
        when 'fornitori'      then false
        when 'attestati'      then false
        when 'documenti'      then false
        when 'fatture' then (_azione in ('legge','carica')
                             and gest_puo_sezione(gest_file_impresa(_path),'fatture'))
        when 'clienti' then (_azione in ('legge','carica')
                             and gest_puo_sezione(gest_file_impresa(_path),'clienti'))
        when 'giornate' then (_azione in ('legge','carica')
                             and (storage.foldername(_path))[3] = gest_mio_operatore(gest_file_impresa(_path))::text
                             and gest_puo_sezione(gest_file_impresa(_path),'lavori'))
        else
          case _azione
            when 'legge'  then gest_puo_sezione(gest_file_impresa(_path),'foto')
                            or gest_puo_sezione(gest_file_impresa(_path),'lavori')
                            or gest_puo_sezione(gest_file_impresa(_path),'fatture')
            when 'carica' then gest_puo_sezione(gest_file_impresa(_path),'foto')
                            or gest_puo_sezione(gest_file_impresa(_path),'fatture')
            else false
          end
      end
    else false
  end;
$$;

-- le righe dei documenti dell'azienda le vede solo il titolare (foto_owner)
drop policy if exists "foto_read" on public.gest_foto;
create policy "foto_read" on public.gest_foto
  for select using (
    case when coalesce(gest_foto.tipo,'') = 'doc_azienda' then false
         when coalesce(gest_foto.tipo,'') = 'fattura'
         then gest_puo_sezione(gest_foto.user_id, 'fatture')
         else gest_puo_sezione(gest_foto.user_id, 'foto')
           or gest_puo_sezione(gest_foto.user_id, 'lavori')
    end);

drop policy if exists "foto_insert" on public.gest_foto;
create policy "foto_insert" on public.gest_foto
  for insert with check (
    case when coalesce(gest_foto.tipo,'') = 'doc_azienda' then false
         when coalesce(gest_foto.tipo,'') = 'fattura'
         then gest_puo_sezione(gest_foto.user_id, 'fatture')
         else gest_puo_sezione(gest_foto.user_id, 'foto')
    end);
