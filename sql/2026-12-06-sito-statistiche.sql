-- 6 dic 2026 — SITO STAR, FUNZIONE 4: STATISTICHE (visite e richieste del sito)
-- Approvato da Alex dalle foto. Il sito dell'impresa conta senza cookie e senza
-- salvare niente sul telefono del visitatore: una riga per pagina aperta o per
-- tocco su «Chiama»/«WhatsApp». Niente IP, niente id di sessione.
--   tipo   : visita | chiama | whatsapp
--   fonte  : google | bing | social | whatsapp | trovaimpresa | qr | diretto | altro | interno
--            («interno» = pagina aperta dal sito stesso: conta nelle pagine, non nelle visite)
-- Scrive SOLO sito_conta() (security definer). Legge SOLO mio_sito_statistiche()
-- per l'impresa padrona del sito (imprese.user_id = auth.uid()).

create table if not exists public.sito_visite (
  id         bigserial primary key,
  creato_il  timestamptz not null default now(),
  impresa_id bigint not null,
  tipo       text not null check (tipo in ('visita','chiama','whatsapp')),
  pagina     text,
  fonte      text,
  telefono   boolean
);
create index if not exists sito_visite_impresa_data on public.sito_visite (impresa_id, creato_il desc);
alter table public.sito_visite enable row level security;
revoke all on public.sito_visite from anon, authenticated;

create or replace function public.sito_conta(_impresa bigint, _tipo text, _pagina text, _fonte text, _telefono boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if _tipo not in ('visita','chiama','whatsapp') then return; end if;
  -- solo i siti accesi: un id inventato o un sito spento non scrive niente
  if not exists (select 1 from siti_imprese s where s.impresa_id = _impresa and s.stato = 'attivo') then return; end if;
  -- freno: al massimo 3000 righe al giorno per sito (un robot non riempie la tabella)
  if (select count(*) from sito_visite v where v.impresa_id = _impresa and v.creato_il > now() - interval '1 day') >= 3000 then return; end if;
  insert into sito_visite (impresa_id, tipo, pagina, fonte, telefono)
  values (_impresa, _tipo, left(nullif(_pagina, ''), 120),
          case when _fonte is null then null   -- i tocchi Chiama/WhatsApp non hanno fonte (corretto dopo il collaudo dal vivo)
               when _fonte in ('google','bing','social','whatsapp','trovaimpresa','qr','diretto','altro','interno') then _fonte else 'altro' end,
          _telefono);
end $$;
revoke all on function public.sito_conta(bigint, text, text, text, boolean) from public;
grant execute on function public.sito_conta(bigint, text, text, text, boolean) to anon, authenticated;

create or replace function public.mio_sito_statistiche(_impresa bigint, _giorni int default 30)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  da timestamptz;
  ris jsonb;
begin
  if auth.uid() is null or not exists (select 1 from imprese i where i.id = _impresa and i.user_id = auth.uid()) then
    return null;
  end if;
  _giorni := greatest(1, least(coalesce(_giorni, 30), 365));
  da := date_trunc('day', now() at time zone 'Europe/Rome') at time zone 'Europe/Rome' - make_interval(days => _giorni - 1);
  select jsonb_build_object(
    'visite',    (select count(*) from sito_visite where impresa_id = _impresa and creato_il >= da and tipo = 'visita' and fonte is distinct from 'interno'),
    'pagine_viste', (select count(*) from sito_visite where impresa_id = _impresa and creato_il >= da and tipo = 'visita'),
    'chiama',    (select count(*) from sito_visite where impresa_id = _impresa and creato_il >= da and tipo = 'chiama'),
    'whatsapp',  (select count(*) from sito_visite where impresa_id = _impresa and creato_il >= da and tipo = 'whatsapp'),
    'richieste', (select count(*) from preventivi where impresa_id = _impresa and created_at >= da
                    and descrizione like '%(Richiesta arrivata dal sito%'),
    'giorni',    (select jsonb_agg(coalesce(c.n, 0) order by g.d)
                    from generate_series((da at time zone 'Europe/Rome')::date, (now() at time zone 'Europe/Rome')::date, interval '1 day') g(d)
                    left join (select (creato_il at time zone 'Europe/Rome')::date d, count(*) n from sito_visite
                               where impresa_id = _impresa and creato_il >= da and tipo = 'visita' and fonte is distinct from 'interno'
                               group by 1) c on c.d = g.d::date),
    'fonti',     (select coalesce(jsonb_agg(jsonb_build_object('fonte', fonte, 'n', n) order by n desc), '[]'::jsonb)
                    from (select coalesce(fonte, 'diretto') fonte, count(*) n from sito_visite
                          where impresa_id = _impresa and creato_il >= da and tipo = 'visita' and fonte is distinct from 'interno'
                          group by 1) f),
    'pagine',    (select coalesce(jsonb_agg(jsonb_build_object('pagina', pagina, 'n', n) order by n desc), '[]'::jsonb)
                    from (select coalesce(pagina, '/') pagina, count(*) n from sito_visite
                          where impresa_id = _impresa and creato_il >= da and tipo = 'visita'
                          group by 1 order by 2 desc limit 8) p),
    'conta_dal', (select min(creato_il) from sito_visite where impresa_id = _impresa)
  ) into ris;
  return ris;
end $$;
revoke all on function public.mio_sito_statistiche(bigint, int) from public, anon;
grant execute on function public.mio_sito_statistiche(bigint, int) to authenticated;
