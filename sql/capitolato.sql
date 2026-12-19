-- ============================================================
-- TrovaImpresa — CAPITOLATO TROVAIMPRESA (19 dicembre 2026)
-- Lo usa netlify/functions/capitolato.mjs (pagina capitolato.html).
--
-- 1) prezzario_regionale: il prezzario delle Regioni per il capitolato dei
--    CLIENTI, staccato dal gestionale. Si parte col Lazio (Tariffa 2023),
--    copiato dalla tariffa che Alex ha gia' caricato nel suo Prezzario.
--    Le altre regioni si aggiungono con altre righe (regione, anno, ...).
-- 2) capitolato_candidati: per ogni riga del preventivo le voci piu' vicine.
-- 3) capitolato_uso + capitolato_segna/restituisci: il tetto di 3 al giorno.
--
-- ⚠️ Niente dati di persone: solo un numero a caso del telefono/computer,
--    l'indirizzo di rete e la data. Le righe di piu' di 30 giorni si cancellano.
-- Si puo' rilanciare quante volte si vuole.
-- ============================================================

create table if not exists public.prezzario_regionale (
  regione text not null,
  anno int not null,
  codice text not null,
  descrizione text not null,
  unita text,
  prezzo numeric not null,
  primary key (regione, codice)
);
alter table public.prezzario_regionale enable row level security;
revoke all on public.prezzario_regionale from anon, authenticated;

insert into public.prezzario_regionale(regione, anno, codice, descrizione, unita, prezzo)
select distinct on (codice) 'Lazio', 2023, codice, descrizione, unita, prezzo_unitario
from public.gest_prezzi_propri
where user_id = '1119cf1e-3dd6-4263-8cc6-bea28394c307' and fonte = 'Tariffa Regione Lazio'
  and eliminato_il is null and codice is not null and prezzo_unitario > 0
order by codice, created_at desc
on conflict (regione, codice) do nothing;

create or replace function public.cap_norma(t text) returns text
language sql immutable as $$
  select lower(translate(coalesce(t,''), 'ÀÁÈÉÌÍÒÓÙÚàáèéìíòóùú’''', 'AAEEIIOOUUaaeeiioouu  '))
$$;

-- _cerche = [{"n":1,"parole":["tinteggiatura","lavabile"]}, ...]
create or replace function public.capitolato_candidati(_regione text, _cerche jsonb, _quante int default 6)
returns table(n int, codice text, descrizione text, unita text, prezzo numeric, punti int)
language plpgsql stable security definer set search_path = public, pg_catalog as $$
declare c jsonb; parole text[]; p1 text;
begin
  for c in select * from jsonb_array_elements(coalesce(_cerche,'[]'::jsonb)) loop
    -- la parola si accorcia di 2 lettere (tinteggiatura -> tinteggiatu): prende anche plurali
    select array_agg(left(public.cap_norma(x), greatest(4, length(x)-2)))
      into parole
      from jsonb_array_elements_text(c->'parole') x where length(trim(x)) >= 3;
    if parole is null or array_length(parole,1) is null then continue; end if;
    p1 := parole[1];
    return query
      select (c->>'n')::int, r.codice, r.descrizione, r.unita, r.prezzo,
             (case when public.cap_norma(r.descrizione) like p1 || '%' then 300
                   when left(public.cap_norma(r.descrizione),90) like '%' || p1 || '%' then 120 else 0 end
              + (select count(*)::int * 80 from unnest(parole) w where public.cap_norma(r.descrizione) like '%' || w || '%'))::int as pt
        from public.prezzario_regionale r
       where r.regione = _regione
         and left(public.cap_norma(r.descrizione),90) like '%' || p1 || '%'
       order by pt desc, r.codice
       limit _quante;
  end loop;
end $$;
revoke all on function public.capitolato_candidati(text,jsonb,int) from public, anon, authenticated;
grant execute on function public.capitolato_candidati(text,jsonb,int) to service_role;

create table if not exists public.capitolato_uso (
  giorno date not null default current_date,
  chiave text not null,
  quante integer not null default 0,
  primary key (giorno, chiave)
);
alter table public.capitolato_uso enable row level security;
revoke all on public.capitolato_uso from anon, authenticated;

create or replace function public.capitolato_segna(_dispositivo text, _ip text)
returns table(per_dispositivo integer, per_ip integer, totale integer)
language plpgsql security definer set search_path = public, pg_catalog as $$
declare a int; b int; t int;
begin
  insert into public.capitolato_uso(giorno, chiave, quante) values (current_date, 'D:' || coalesce(nullif(trim(_dispositivo),''),'?'), 1)
    on conflict (giorno, chiave) do update set quante = public.capitolato_uso.quante + 1 returning quante into a;
  insert into public.capitolato_uso(giorno, chiave, quante) values (current_date, 'IP:' || coalesce(nullif(trim(_ip),''),'?'), 1)
    on conflict (giorno, chiave) do update set quante = public.capitolato_uso.quante + 1 returning quante into b;
  insert into public.capitolato_uso(giorno, chiave, quante) values (current_date, 'TUTTI', 1)
    on conflict (giorno, chiave) do update set quante = public.capitolato_uso.quante + 1 returning quante into t;
  if t = 1 then delete from public.capitolato_uso where giorno < current_date - 30; end if;
  per_dispositivo := a; per_ip := b; totale := t; return next;
end $$;

create or replace function public.capitolato_restituisci(_dispositivo text, _ip text)
returns void language sql security definer set search_path = public, pg_catalog as $$
  update public.capitolato_uso set quante = greatest(quante-1,0)
   where giorno = current_date and chiave in ('D:' || coalesce(nullif(trim(_dispositivo),''),'?'), 'IP:' || coalesce(nullif(trim(_ip),''),'?'), 'TUTTI');
$$;
revoke all on function public.capitolato_segna(text,text) from public, anon, authenticated;
revoke all on function public.capitolato_restituisci(text,text) from public, anon, authenticated;
grant execute on function public.capitolato_segna(text,text) to service_role;
grant execute on function public.capitolato_restituisci(text,text) to service_role;

-- 4) quali lavori arrivano: solo il nome del lavoro (Alex detta i passaggi dei piu' chiesti)
create table if not exists public.capitolato_lavori (
  id bigint generated always as identity primary key,
  creato timestamptz not null default now(),
  lavoro text not null,
  tipo text,
  con_preventivo boolean not null default false,
  dettato_da_alex boolean not null default false
);
alter table public.capitolato_lavori enable row level security;
revoke all on public.capitolato_lavori from anon, authenticated;
create index if not exists capitolato_lavori_creato on public.capitolato_lavori (creato desc);
-- i lavori piu' chiesti del mese:
--   select lavoro, count(*) from capitolato_lavori where creato > now() - interval '30 days'
--   group by 1 order by 2 desc limit 20;

select (select count(*) from public.prezzario_regionale where regione='Lazio') as voci_lazio;
