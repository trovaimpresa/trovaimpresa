-- Banco «Non lavoro»: database VUOTO in locale (mai su Supabase).
--   createdb banco && psql -qAt -v ON_ERROR_STOP=1 -d banco -f tools/banco-giornate-operaio/non-lavoro.sql   -> «BANCO OK»
create schema auth; create table auth.users(id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.uid',true),'')::uuid $$;
do $$ begin create role anon; exception when others then null; end $$; do $$ begin create role authenticated; exception when others then null; end $$; do $$ begin create role service_role; exception when others then null; end $$;
grant usage on schema auth to authenticated;
create table gest_membri(impresa_id uuid,membro_id uuid,operatore_id uuid,ruolo text,stato text,permessi jsonb);
\ir ../../sql/2026-12-23-non-lavoro.sql
\ir ../../sql/2026-12-23-non-lavoro.sql
create function u(n int) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
insert into auth.users select u(n) from generate_series(1,5) n;
insert into gest_membri values(u(1),u(2),u(12),'operaio','attivo','{}'),(u(1),u(3),u(13),'operaio','attivo','{}'),(u(1),u(4),u(14),'operaio','sospeso','{}');
create function v(n text,c boolean) returns void language plpgsql as $$ begin if c is not true then raise exception 'ROSSA: %',n; end if; end $$;
/* deve fallire con quel testo */
create function no(n text,q text,t text) returns void language plpgsql as $$ begin begin execute q; exception when others then if sqlerrm not like '%'||t||'%' then raise exception 'ROSSA: % -> %',n,sqlerrm; end if; return; end; raise exception 'ROSSA: % (passata)',n; end $$;
grant execute on all functions in schema public to authenticated;
set role authenticated; set t.uid='00000000-0000-4000-8000-000000000002';
select v('ferie',gest_nonlav_manda(u(1),u(100),'ferie',array[current_date+6,current_date+5,current_date+5],true,now()-interval '2 hours'));
select v('due volte: una',not gest_nonlav_manda(u(1),u(100),'ferie',array[current_date+5]));
select v('ordinate, senza doppi, ferie mai mezza',(select x->'giorni'=to_jsonb(array[current_date+5,current_date+6]) and x->>'mezza'='false' and x->>'stato'='attesa' from jsonb_array_elements(gest_nonlav_mie(u(1))) x));
select no('stessi giorni','select gest_nonlav_manda(u(1),u(101),''permesso'',array[current_date+6])','già una richiesta');
select v('malattia nelle ferie si''',gest_nonlav_manda(u(1),u(102),'malattia',array[current_date+6]));
select no('malattia due volte','select gest_nonlav_manda(u(1),u(103),''malattia'',array[current_date+6])','già una richiesta');
select v('permesso mezza',gest_nonlav_manda(u(1),u(104),'permesso',array[current_date+1],true));
select no('tipo','select gest_nonlav_manda(u(1),u(105),''mare'',array[current_date+1])','Scegli ferie');
select no('vuota','select gest_nonlav_manda(u(1),u(105),''ferie'',array[]::date[])','almeno un giorno');
select no('lontano','select gest_nonlav_manda(u(1),u(105),''ferie'',array[current_date+900])','lontani');
select no('troppi','select gest_nonlav_manda(u(1),u(105),''ferie'',(select array_agg(current_date+n) from generate_series(10,90) n))','troppi');
select no('altra impresa','select gest_nonlav_manda(u(5),u(105),''ferie'',array[current_date+20])','permesso');
select v('la tabella non la legge',(select count(*) from gest_non_lavoro)=0);
select no('ne'' ci scrive','insert into gest_non_lavoro(user_id,operatore_id,membro_id,tipo,giorni,stato) values(u(1),u(12),u(2),''ferie'',array[current_date],''si'')','permission denied');
set t.uid='00000000-0000-4000-8000-000000000003';
select v('il collega non le vede',gest_nonlav_mie(u(1))='[]'); select v('ne'' le toglie',not gest_nonlav_togli(u(100)));
set t.uid='00000000-0000-4000-8000-000000000004';
select no('sospeso','select gest_nonlav_manda(u(1),u(105),''ferie'',array[current_date+20])','permesso');
set t.uid='00000000-0000-4000-8000-000000000005'; select v('un altro capo no',(select count(*) from gest_non_lavoro)=0);
set t.uid='00000000-0000-4000-8000-000000000001';
select v('il capo le vede',(select count(*) from gest_non_lavoro)=3);
select no('non cambia i giorni','update gest_non_lavoro set giorni=array[current_date] where id=u(100)','permission denied');
select no('niente no alla malattia','update gest_non_lavoro set stato=''no'' where id=u(102)','check');
update gest_non_lavoro set stato='no',motivo='Getto',risposto_il=now() where id=u(100);
update gest_non_lavoro set stato='si',risposto_il=now() where id=u(104);
set t.uid='00000000-0000-4000-8000-000000000002';
select v('risposta: non si toglie',not gest_nonlav_togli(u(104))); select v('in attesa si''',gest_nonlav_togli(u(102)));
select v('legge il perche''',(select x->>'motivo'='Getto' from jsonb_array_elements(gest_nonlav_mie(u(1))) x where x->>'stato'='no'));
select v('dopo un no si puo'' richiedere',gest_nonlav_manda(u(1),u(106),'ferie',array[current_date+5]));
set t.uid='00000000-0000-4000-8000-000000000001'; delete from gest_non_lavoro where id=u(104); select v('il capo toglie',(select count(*) from gest_non_lavoro)=2);
\echo BANCO OK
