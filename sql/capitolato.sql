-- ============================================================
-- TrovaImpresa — CAPITOLATO TROVAIMPRESA (19 dicembre 2026)
-- Lo usa netlify/functions/capitolato.mjs (pagina capitolato.html).
--
-- 1) prezzario_regionale: il prezzario delle Regioni per il capitolato dei
--    CLIENTI, staccato dal gestionale. Si parte col Lazio (Tariffa 2023),
--    copiato dalla tariffa che Alex ha gia' caricato nel suo Prezzario.
--    Le altre regioni si aggiungono con altre righe (regione, anno, ...).
-- 2) capitolato_candidati: per ogni riga del preventivo le voci piu' vicine
--    (20 dic 2026 sera: ricerca piu' furba, banco in sql/banco-capitolato-ricerca.sql).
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

-- 20 dic 2026 sera: il testo gia' pronto per la ricerca (senza accenti, minuscolo) e
-- l'inizio senza numeri (le varianti di spessore/misura sono la stessa voce).
-- Calcolati UNA volta quando si carica la voce: prima si ricalcolavano a ogni
-- ricerca e la Lombardia ci metteva 13 s (Supabase taglia a 8 s).
-- ⚠️ cap_norma non si puo' cambiare senza togliere prima queste due colonne.
alter table public.prezzario_regionale
  add column if not exists d_norma text generated always as (public.cap_norma(descrizione)) stored;
alter table public.prezzario_regionale
  add column if not exists inizio text generated always as (left(regexp_replace(public.cap_norma(descrizione), '[0-9]+([.,][0-9]+)?', '#', 'g'), 70)) stored;

-- l'unita' scritta in modi diversi (mq, m2, m²...) diventa una sola
create or replace function public.cap_unita(t text) returns text
language sql immutable as $$
  select case
    when x in ('m²','m2','mq','mq.','metri quadri','metro quadro') then 'm2'
    when x in ('m³','m3','mc','mc.','metri cubi','metro cubo') then 'm3'
    when x in ('m','ml','m.','mt','metri','metro','metri lineari','metro lineare') then 'm'
    when x in ('cad','cad.','n','nr','n.','pz','cadauno','a corpo','corpo') then 'cad'
    else nullif(x,'') end
  from (select lower(trim(coalesce(t,''))) x) s
$$;

-- _cerche = [{"n":1,"parole":["tinteggiatura","pittura lavabile"],"unita":"m²"}, ...]
-- 20 dic 2026 sera — ricerca piu' furba:
--   * le parole a piu' termini si spezzano e si cercano a inizio parola
--     («gres porcellanato» -> gres + porcellanato; «gres» non trova «progressivo»);
--   * l'unita' del preventivo pesa (m² prima di m);
--   * una sola voce per inizio di descrizione uguale (niente 8 copie che cambiano
--     solo lo spessore);
--   * le demolizioni scendono se la riga non chiede una demolizione;
--   * la Lombardia scrive la lavorazione in fondo («— Lavoro: Demolizione»): vale anche li';
--   * i percorsi tattili (per non vedenti) scendono se non si chiedono.
-- 20 dic 2026 notte (regioni nuove):
--   * ogni parola in piu' trovata vale 90 (prima 80): una voce che ha anche «gres»
--     batte una che comincia solo con «pavimento» (Sicilia, Trento);
--   * maggiorazioni e sovrapprezzi scendono se la riga non li chiede.
create or replace function public.capitolato_candidati(_regione text, _cerche jsonb, _quante int default 6)
returns table(n int, codice text, descrizione text, unita text, prezzo numeric, punti int)
language plpgsql stable security definer set search_path = public, pg_catalog as $$
declare c jsonb; parole text[]; p1 text; u text; vuole_demol boolean; vuole_tatt boolean; vuole_sovr boolean;
begin
  for c in select * from jsonb_array_elements(coalesce(_cerche,'[]'::jsonb)) loop
    -- ogni parola si spezza, si tolgono le parole vuote, si accorcia di 2 lettere
    select array_agg(left(w, greatest(4, length(w)-2)) order by o0, o1)
      into parole
      from jsonb_array_elements_text(c->'parole') with ordinality x(t, o0),
           regexp_split_to_table(public.cap_norma(t), '[^a-z0-9]+') with ordinality s(w, o1)
     where length(w) >= 3
       and w not in ('con','per','del','dei','delle','della','dello','degli','alla','alle','sul','sulla','tipo','compreso','compresa','inclus','fino','sotto','sopra','mano','posa','fornitura');
    if parole is null or array_length(parole,1) is null then continue; end if;
    p1 := parole[1];
    u := public.cap_unita(c->>'unita');
    vuole_demol := exists (select 1 from unnest(parole) w where w ~ '^(demol|rimoz|smont|scrost|asport|spicc)');
    vuole_tatt := exists (select 1 from unnest(parole) w where w ~ '^(tatti|ipove|vedent|cieco|ciech)');
    vuole_sovr := exists (select 1 from unnest(parole) w where w ~ '^(maggior|sovrap|sovrpr)');
    return query
      with trovate as (
        select r.codice, r.descrizione, r.unita, r.prezzo, r.d_norma as d, r.inizio
          from public.prezzario_regionale r
         where r.regione = _regione
           and (left(r.d_norma,90) like '%' || p1 || '%'
                or r.d_norma like '%lavoro: ' || p1 || '%')
      ), punteggi as (
        select t.*,
          (case when t.d like p1 || '%' then 200 when left(t.d,90) like '%' || p1 || '%' or t.d like '%lavoro: ' || p1 || '%' then 120 else 0 end
           + (select count(distinct w)::int * 90 from unnest(parole[2:]) w where w <> p1 and t.d ~ ('\m' || w))
           + case when u is not null and public.cap_unita(t.unita) = u then 150 else 0 end
           - case when not vuole_demol and (left(t.d,120) ~ '(demoliz|rimozion|smontagg|scrostatur)' or t.d ~ 'lavoro: (demoliz|rimozion|smontagg)') then 250 else 0 end
           - case when not vuole_tatt and t.d ~ '(tattil|ipovedent|non vedent)' then 300 else 0 end
           - case when not vuole_sovr and left(t.d,40) ~ '(maggiorazion|sovrapprezz)' then 150 else 0 end
          )::int as pt
        from trovate t
      ), una_per_inizio as (
        select distinct on (inizio) * from punteggi order by inizio, pt desc, codice
      )
      select (c->>'n')::int, x.codice, x.descrizione, x.unita, x.prezzo, x.pt
        from una_per_inizio x
       order by x.pt desc, x.codice
       limit _quante;
  end loop;
end $$;
revoke all on function public.capitolato_candidati(text,jsonb,int) from public, anon, authenticated;
revoke all on function public.cap_unita(text) from anon, authenticated;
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
