-- =====================================================================
-- I DOCUMENTI fra le scadenze di «La mia casa» — 26 dicembre 2026 (deciso con Alex)
-- Stessa tabella delle altre scadenze (`cliente_scadenze`), due colonne in piu':
--  · `documento`  quale documento (null = scadenza della casa)
--  · `di_chi`     di chi e', se il cliente lo scrive («Anna»)
-- ⛔ Solo la data: mai il numero, mai la foto (con 5 cifre o piu' non si salva).
-- Avvisi: 90 giorni prima solo per i documenti, poi 30, 7 e 1 come le altre.
-- Va lanciato DOPO sql/2026-12-26-cliente-casa.sql. Si puo' rilanciare senza danni.
-- =====================================================================
alter table public.cliente_scadenze add column if not exists documento text check (documento in ('identita','patente','passaporto','sanitaria','altro'));
alter table public.cliente_scadenze add column if not exists di_chi text check (length(di_chi) between 1 and 40);

create or replace function public.cliente_documento_salva(_id bigint, _documento text, _nome text, _di_chi text, _data date) returns boolean
language plpgsql security definer set search_path to 'public','pg_catalog' as $$
declare u uuid := auth.uid(); n text := left(btrim(coalesce(_nome,'')),30); d text := nullif(left(btrim(coalesce(_di_chi,'')),40),''); t text;
begin
  if not exists (select 1 from public.clienti where user_id = u) then return false; end if;
  t := case _documento when 'identita' then 'Carta d’identità' when 'patente' then 'Patente' when 'passaporto' then 'Passaporto'
    when 'sanitaria' then 'Tessera sanitaria' when 'altro' then n end;
  if t is null then raise exception 'Scegli quale documento.' using errcode = 'P0001'; end if;
  if length(t) < 2 then raise exception 'Scrivi quale documento.' using errcode = 'P0001'; end if;
  if length(regexp_replace(case when _documento = 'altro' then n else '' end || coalesce(d,''), '\D', '', 'g')) >= 5 then
    raise exception 'Il numero del documento non serve: basta la data.' using errcode = 'P0001'; end if;
  if _data is null or _data < current_date - 1 or _data > current_date + 4400 then
    raise exception 'Scegli una data da oggi in poi.' using errcode = 'P0001'; end if;
  t := t || coalesce(' di ' || d, '');
  if _id is null then
    if (select count(*) from public.cliente_scadenze where user_id = u) >= 60 then
      raise exception 'Hai già 60 scadenze: prima togline una.' using errcode = 'P0001'; end if;
    insert into public.cliente_scadenze (user_id, titolo, data, documento, di_chi) values (u, t, _data, _documento, d);
    return true;
  end if;
  update public.cliente_scadenze set titolo = t, documento = _documento, di_chi = d,
      avvisato = case when data is distinct from _data then '{}' else avvisato end, data = _data
    where id = _id and user_id = u and documento is not null;
  return found;
end $$;

create or replace function public.cliente_casa_leggi() returns jsonb
language sql stable security definer set search_path to 'public','pg_catalog' as $$
  select jsonb_build_object(
    'casa', (select to_jsonb(c) - 'user_id' - 'aggiornato_il' from public.cliente_casa c where c.user_id = auth.uid()),
    'scadenze', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'chiave', s.chiave, 'titolo', s.titolo, 'ultimo', s.ultimo,
        'ogni', s.ogni_mesi, 'data', s.data, 'documento', s.documento, 'di_chi', s.di_chi, 'chi', public._casa_chi(s.user_id, s.chiave)) order by s.data nulls last, s.id)
      from public.cliente_scadenze s where s.user_id = auth.uid() and s.attiva), '[]'::jsonb),
    'lavori', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'titolo', l.titolo, 'data', l.data, 'spesa', l.spesa, 'chi', l.chi,
        'impresa', p.id, 'nome', coalesce(nullif(p.nome_attivita,''), p.nome, l.nome_chi), 'citta', p.citta, 'logo', p.logo_url,
        'chiave', l.chiave) order by l.creato_il desc, l.id desc)
      from public.cliente_lavori l left join public.imprese_pubbliche p on p.id = l.impresa_id where l.user_id = auth.uid()), '[]'::jsonb))
$$;

create or replace function public.casa_avvisi_prendi(_quanti int default 40) returns jsonb
language sql security definer set search_path to 'public','auth','pg_catalog' as $$
  with oggi as (select (now() at time zone 'Europe/Rome')::date g), d as (
    select s.id, case when s.data - g <= 1 then 1 when s.data - g <= 7 then 7 when s.data - g <= 30 then 30 else 90 end tappa, s.data - g mancano
    from public.cliente_scadenze s cross join oggi join auth.users u on u.id = s.user_id
    where s.attiva and s.data between g and g + case when s.documento is null then 30 else 90 end and u.email_confirmed_at is not null
      and not (s.avvisato && case when s.data - g <= 1 then array[1] when s.data - g <= 7 then array[7,1] when s.data - g <= 30 then array[30,7,1] else array[90,30,7,1] end)
    order by s.data, s.id limit greatest(1, least(_quanti, 200)) for update of s skip locked
  ), p as (
    update public.cliente_scadenze s set avvisato = array_append(s.avvisato, d.tappa) from d where s.id = d.id
    returning s.id, s.user_id, s.chiave, s.titolo, s.data, s.documento, d.tappa, d.mancano)
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'user_id', p.user_id, 'titolo', p.titolo, 'data', p.data, 'tappa', p.tappa,
    'mancano', p.mancano, 'documento', p.documento is not null, 'email', case when coalesce(k.avviso_email, true) then lower(u.email) end, 'nome', c.nome,
    'chi', public._casa_chi(p.user_id, p.chiave)) order by p.user_id, p.data), '[]'::jsonb)
  from p join auth.users u on u.id = p.user_id join public.clienti c on c.user_id = p.user_id
  left join public.cliente_casa k on k.user_id = p.user_id
$$;

revoke all on function public.cliente_documento_salva(bigint,text,text,text,date), public.cliente_casa_leggi(), public.casa_avvisi_prendi(int) from public, anon;
revoke all on function public.casa_avvisi_prendi(int) from authenticated;
grant execute on function public.cliente_documento_salva(bigint,text,text,text,date), public.cliente_casa_leggi() to authenticated;
grant execute on function public.casa_avvisi_prendi(int) to service_role;
