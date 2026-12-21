-- ============================================================
-- BANCO della ricerca nel prezzario (capitolato_candidati) — 20 dic 2026 sera
-- Si lancia su Supabase (SQL Editor o connettore): deve dire «BANCO OK».
-- Prova la ricerca VERA sui prezzari caricati (21: 19 regioni + Trento e Bolzano), con le righe
-- che si trovano nei preventivi: tinteggiatura, massetto, pavimento gres,
-- demolizione, intonaco, rivestimento.
-- Controlla:
--  1. ogni regione trova qualcosa per ognuna delle 6 righe, e la prima
--     voce ha l'unita' della riga (m²);
--  2. mai due voci con lo stesso inizio (niente 8 copie dello stesso massetto
--     che cambiano solo lo spessore);
--  3. se la riga non chiede una demolizione, nessuna demolizione nelle prime 3;
--     se la chiede, la prima e' una demolizione;
--  4. niente percorsi tattili (per non vedenti) per un pavimento qualsiasi;
--  5. «gres» si cerca a inizio parola: non trova «progressivo»; se fra le voci
--     trovate ce n'e' una di gres, e' la prima;
--  6. Lombardia: la demolizione dei tramezzi si trova anche se sta in fondo
--     («— Lavoro: Demolizione»).
--  7. (21 dic 2026, collaudo largo) Trento: la terza ricerca «demolizione» di una riga
--     «rimozione pavimento» trova «Demolizione… battiscopa e pavimenti… compreso il massetto» (22,08).
-- ============================================================
with reg(r) as (values ('Lazio'),('Piemonte'),('Lombardia'),('Emilia-Romagna'),('Toscana'),('Marche'),('Puglia'),
  ('Campania'),('Sicilia'),('Sardegna'),('Basilicata'),('Calabria'),('Valle d''Aosta'),('Trento'),('Bolzano'),
  ('Friuli-Venezia Giulia'),('Umbria'),('Abruzzo'),('Liguria'),('Molise'),('Veneto')),
righe(n, parole, lombarde, demol) as (values
  (1, '["tinteggiatura","lavabile"]', '["pitturazione","lavabile"]', false),
  (2, '["massetto","sabbia cemento"]', '["massetto","sabbia cemento"]', false),
  (3, '["pavimento","gres porcellanato"]', '["pavimentazione","gres porcellanato"]', false),
  (4, '["demolizione","tramezzi"]', '["demolizione","tramezzi"]', true),
  (5, '["intonaco","civile"]', '["intonacatura","civile"]', false),
  (6, '["rivestimento","gres porcellanato"]', '["rivestimento","gres porcellanato"]', false)),
cerche as (
  -- le parole della Regione come PAROLE_REGIONE in capitolato.mjs
  select r, jsonb_agg(jsonb_build_object('n', n, 'parole', (case when r = 'Lombardia' then lombarde
        when r = 'Calabria' then replace(parole, 'tinteggiatura', 'verniciatura')
        when r = 'Valle d''Aosta' then replace(parole, 'tinteggiatura', 'pittura')
        when r = 'Friuli-Venezia Giulia' then replace(parole, 'tinteggiatura', 'idropittura')
        when r = 'Veneto' then replace(parole, 'tinteggiatura', 'dipintura') else parole end)::jsonb, 'unita', 'm²') order by n) c
  from reg, righe group by r),
trovate as (
  select r, x.*, row_number() over (partition by r, x.n order by x.punti desc, x.codice) pos,
         public.cap_norma(x.descrizione) d
  from cerche, lateral public.capitolato_candidati(r, c, 8) x),
errori as (
  -- 1. ogni riga trova qualcosa
  select r || ' riga ' || g.n || ': niente trovato' e from reg, righe g
   where not exists (select 1 from trovate t where t.r = reg.r and t.n = g.n)
  union all
  select r || ' riga ' || n || ': la prima non e'' a m²' from trovate where pos = 1 and public.cap_unita(unita) <> 'm2'
  -- 2. niente copie con lo stesso inizio
  union all
  select r || ' riga ' || n || ': ' || count(*) || ' voci con lo stesso inizio' from trovate
   group by r, n, left(regexp_replace(d, '[0-9]+([.,][0-9]+)?', '#', 'g'), 70) having count(*) > 1
  -- 3. demolizioni solo quando si chiedono
  union all
  select t.r || ' riga ' || t.n || ': demolizione non chiesta fra le prime 3' from trovate t join righe g on g.n = t.n
   where not g.demol and t.pos <= 3 and (left(t.d,120) ~ '(demoliz|rimozion)' or t.d ~ 'lavoro: (demoliz|rimozion)')
  union all
  select t.r || ' riga ' || t.n || ': la prima non e'' una demolizione' from trovate t join righe g on g.n = t.n
   where g.demol and t.pos = 1 and t.d !~ 'demoliz'
  -- 4. niente percorsi tattili
  union all
  select r || ' riga ' || n || ': percorso tattile' from trovate where d ~ 'tattil'
  -- 5. gres a inizio parola
  union all
  select r || ' riga ' || n || ': «gres» trovato dentro un''altra parola' from trovate
   where n in (3, 6) and pos = 1 and d ~ '[a-z]gres' and d !~ '\mgres'
  union all
  -- se fra le 8 c'e' una voce di gres, la prima deve essere di gres
  -- (la Sicilia un rivestimento in gres non ce l'ha: li' va bene la ceramica)
  select t.r || ' riga ' || t.n || ': c''e'' una voce di gres ma non e'' la prima' from trovate t
   where t.n in (3, 6) and t.pos = 1 and t.d !~ '\mgres'
     and exists (select 1 from trovate z where z.r = t.r and z.n = t.n and z.d ~ '\mgres')
  -- 6. Lombardia: demolizione dei tramezzi
  union all
  select 'Lombardia: demolizione tramezzi non trovata' where not exists
   (select 1 from trovate where r = 'Lombardia' and n = 4 and d ~ 'tramezz' and pos <= 3)
  -- 7. Trento: «rimozione» → «demolizione» di pavimenti
  union all
  select 'Trento: la demolizione di pavimenti non si trova con la terza ricerca' where not exists
   (select 1 from public.capitolato_candidati('Trento', '[{"n":2001,"parole":["demolizione","pavimento","piastrelle"],"unita":"m²"}]'::jsonb, 8) x
     where x.codice = 'TN26_B.02.10.0090.005')
)
select case when count(*) = 0 then 'BANCO OK'
            else 'BANCO ROSSO: ' || count(*) || ' — ' || string_agg(e, ' | ') end as esito
from errori;
