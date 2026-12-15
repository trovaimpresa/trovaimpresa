-- 15 dic 2026: nel pannello admin «Facebook» si contano anche i post del
-- Sito Star (chiave sta:) e chi arriva su /sito-web da Facebook/Instagram.
CREATE OR REPLACE FUNCTION public.admin_facebook(p_giorni integer DEFAULT 7)
 RETURNS json
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
with par as (
  select greatest(1, least(coalesce(p_giorni,7), 90)) n,
         (now() at time zone 'Europe/Rome')::date oggi
),
arrivi as (
  select (v.creato_il at time zone 'Europe/Rome')::date g, v.sessione,
         split_part(split_part(coalesce(v.pagina,''),'?',1),'#',1) pag
  from visite_sito v, par
  where v.da_meta and v.fase = 'arrivo'
    and v.creato_il >= ((par.oggi - (2*par.n - 1)) at time zone 'Europe/Rome')
),
post as (
  select (p.consegnato_il at time zone 'Europe/Rome')::date g, p.chiave, p.consegnato_il
  from fb_pubblicati p, par
  where p.consegnato_il >= ((par.oggi - (par.n - 1)) at time zone 'Europe/Rome')
),
giorni as (select generate_series(par.oggi - (par.n - 1), par.oggi, interval '1 day')::date g from par),
tipi as (
  select case
    when pag ~ '^/profilo-impresa' then 'Vetrine e nuovi iscritti'
    when pag ~ '^/subappalto-annuncio' then 'Annunci di subappalto'
    when pag ~ '^/offerta-lavoro' then 'Annunci di offerta di lavoro'
    when pag in ('', '/', '/index.html') then 'Sito (pagina principale)'
    when pag ~ '^/(iscriviti|registrazione-(impresa|artigiano|professionista))' then 'Iscriviti'
    when pag ~ '^/(gestionale|prova-il-gestionale|software-|app-rapportini)' then 'Gestionale'
    when pag ~ '^/(sito-web|sito/)' then 'Sito Star'
    when pag ~ '^/forum' then 'Forum'
    when pag ~ '^/(lavoro-edilizia|offerte-lavoro|candidature-lavoro|registrazione-candidato|offerte-registrazione|subappalto)' then 'Pagine del lavoro'
    else 'Altre pagine' end nome, sessione
  from arrivi, par where g > par.oggi - par.n
)
select json_build_object(
  'giorni', (select n from par),
  'persone', (select count(distinct sessione) from arrivi, par where g > par.oggi - par.n),
  'persone_prima', (select count(distinct sessione) from arrivi, par where g <= par.oggi - par.n),
  'persone_oggi', (select count(distinct sessione) from arrivi, par where g = par.oggi),
  'post', (select count(*) from post),
  'post_oggi', (select count(*) from post, par where g = par.oggi),
  'per_giorno', (select json_agg(json_build_object('giorno', gg.g,
        'persone', (select count(distinct sessione) from arrivi a where a.g = gg.g),
        'post', (select count(*) from post p where p.g = gg.g)) order by gg.g) from giorni gg),
  'per_tipo', coalesce((select json_agg(json_build_object('nome', nome, 'persone', c) order by c desc)
        from (select nome, count(distinct sessione) c from tipi group by nome) t), '[]'::json),
  'ultimi', coalesce((select json_agg(x order by x.ord desc) from (
        select p.consegnato_il ord,
          case split_part(p.chiave,':',1) when 'vet' then 'Vetrina' when 'imp' then 'Nuovo iscritto'
            when 'sub' then 'Subappalto' when 'off' then 'Offerta di lavoro' when 'mar' then 'Pubblicità'
            when 'ges' then 'Gestionale' when 'sit' then 'Sito' when 'sta' then 'Sito Star' else 'Post' end tipo,
          coalesce(nullif(i.nome_attivita,''), i.nome, s.nome_impresa, o.titolo,
            case split_part(p.chiave,':',1) when 'mar' then 'Marchio del giorno' when 'ges' then 'Funzione del giorno' when 'sit' then 'Parte del sito del giorno' when 'sta' then 'Sito Star del giorno' end, p.chiave) nome,
          to_char(p.consegnato_il at time zone 'Europe/Rome', 'DD/MM HH24:MI') quando
        from fb_pubblicati p
        left join fb_vetrine v on p.chiave = 'vet:'||v.giorno||':'||v.turno
        left join imprese i on i.id = coalesce(v.impresa_id, case when p.chiave ~ '^imp:\d+$' then split_part(p.chiave,':',2)::bigint end)
        left join subappalti s on s.id = (case when p.chiave ~ '^sub:\d+$' then split_part(p.chiave,':',2)::bigint end)
        left join offerte_lavoro o on o.id::text = (case when p.chiave like 'off:%' then split_part(p.chiave,':',2) end)
        order by p.consegnato_il desc limit 15) x), '[]'::json)
);
$function$;
