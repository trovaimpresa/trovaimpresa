-- Banco «Manca materiale»: database VUOTO in locale (mai su Supabase).
--   createdb banco && psql -qAt -v ON_ERROR_STOP=1 -d banco -f tools/banco-giornate-operaio/materiale.sql   -> «BANCO OK»
create schema auth; create table auth.users(id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.uid',true),'')::uuid $$;
do $$ begin create role anon; exception when others then null; end $$; do $$ begin create role authenticated; exception when others then null; end $$; do $$ begin create role service_role; exception when others then null; end $$;
grant usage on schema auth to authenticated;
create table gest_lavori(id uuid primary key,user_id uuid,operatore_id uuid,descrizione text,dove text,eliminato_il timestamptz);
create table gest_compiti(id uuid,lavoro_id uuid,persone uuid[],eliminato_il timestamptz);
create table gest_membri(impresa_id uuid,membro_id uuid,operatore_id uuid,ruolo text,stato text,permessi jsonb);
create function gest_puo_sezione(_i uuid,_s text) returns boolean language sql stable security definer as $$ select _i=auth.uid() or exists(select 1 from public.gest_membri where impresa_id=_i and membro_id=auth.uid() and stato='attivo' and permessi->_s='true') $$;
create function gest_blocco_piano() returns trigger language plpgsql as $$ begin if tg_op='DELETE' then return old; end if; return new; end $$;
create function gest_stesso_padrone() returns trigger language plpgsql as $$ begin return new; end $$;
\ir ../../sql/2026-12-23-manca-materiale.sql
\ir ../../sql/2026-12-23-manca-materiale.sql
create function u(n int) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
insert into auth.users select u(n) from generate_series(1,5) n;
insert into gest_lavori values(u(50),u(1),u(12),'Casa Rossi',null,null),(u(51),u(1),null,'Magnolie',null,null),(u(52),u(1),null,'Di un altro',null,null),(u(53),u(5),null,'Altra impresa',null,null);
insert into gest_compiti values(u(70),u(51),array[u(12)],null);
insert into gest_membri values(u(1),u(2),u(12),'operaio','attivo','{"lavori":true}'),(u(1),u(3),u(13),'operaio','attivo','{"lavori":true}'),(u(1),u(4),u(14),'operaio','attivo','{"lavori":false}');
create function v(n text,c boolean) returns void language plpgsql as $$ begin if c is not true then raise exception 'ROSSA: %',n; end if; end $$;
grant execute on function u(int) to authenticated; grant execute on function v(text,boolean) to authenticated;
set role authenticated; set t.uid='00000000-0000-4000-8000-000000000002';
select v('manda 2',gest_manca_manda(u(1),u(50),jsonb_build_array(jsonb_build_object('id',u(100),'testo','10 sacchi'),jsonb_build_object('id',u(101),'testo','silicone')),true,now()-interval '2 hours')=2);
select v('due volte: una',gest_manca_manda(u(1),u(50),jsonb_build_array(jsonb_build_object('id',u(100),'testo','10 sacchi')))=0);
select v('cantiere dei compiti',gest_manca_manda(u(1),u(51),jsonb_build_array(jsonb_build_object('id',u(102),'testo','colla')),false,now()-interval '9 days')=1);
select v('cantiere non suo: passa senza',gest_manca_manda(u(1),u(52),jsonb_build_array(jsonb_build_object('id',u(103),'testo','viti')))=1);
select v('cantiere di altra impresa: passa senza',gest_manca_manda(u(1),u(53),jsonb_build_array(jsonb_build_object('id',u(104),'testo','chiodi')))=1);
select v('le vede',jsonb_array_length(gest_manca_mie(u(1)))=5);
select v('la tabella no',(select count(*) from gest_materiale_manca)=0);
do $$ begin perform gest_manca_manda(u(5),null,'[{"id":"00000000-0000-4000-8000-000000000199","testo":"x"}]'); raise exception 'ROSSA: altra impresa'; exception when insufficient_privilege then null; end $$;
do $$ begin perform gest_manca_manda(u(1),null,'[]'); raise exception 'ROSSA: vuota'; exception when raise_exception then if sqlerrm like 'ROSSA%' then raise; end if; end $$;
set t.uid='00000000-0000-4000-8000-000000000003';
select v('il collega non le vede',gest_manca_mie(u(1))='[]'); select v('ne'' le toglie',not gest_manca_togli(u(100)));
set t.uid='00000000-0000-4000-8000-000000000004';
do $$ begin perform gest_manca_manda(u(1),null,'[{"id":"00000000-0000-4000-8000-000000000198","testo":"x"}]'); raise exception 'ROSSA: senza permesso'; exception when insufficient_privilege then null; end $$;
set t.uid='00000000-0000-4000-8000-000000000001';
select v('il capo le vede',(select count(*) from gest_materiale_manca)=5);
select v('cantieri',(select string_agg(coalesce(lavoro_id::text,'-'),',' order by testo)=u(50)||',-,'||u(51)||','||u(50)||',-' from gest_materiale_manca));
select v('ora vera, e non troppo vecchia',(select bool_and(created_at>now()-interval '3 days') and max(now()-created_at)>interval '1 hour' from gest_materiale_manca));
select v('stessa ora del server',(select count(distinct arrivato_il)=1 from gest_materiale_manca where id in(u(100),u(101))));
update gest_materiale_manca set preso_il=now() where id=u(100);
set t.uid='00000000-0000-4000-8000-000000000005'; select v('un altro capo no',(select count(*) from gest_materiale_manca)=0);
set t.uid='00000000-0000-4000-8000-000000000002';
select v('presa: non si toglie',not gest_manca_togli(u(100))); select v('le altre si''',gest_manca_togli(u(101))); select v('sparita',jsonb_array_length(gest_manca_mie(u(1)))=4);
reset role; update gest_materiale_manca set preso_il=now()-interval '20 days' where id=u(100); set role authenticated;
select v('presa da 20 giorni: non si vede piu''',jsonb_array_length(gest_manca_mie(u(1)))=3);
reset role; delete from gest_lavori where id=u(51); select v('via il cantiere, la riga resta',(select lavoro_id is null from gest_materiale_manca where id=u(102)));
\echo BANCO OK
