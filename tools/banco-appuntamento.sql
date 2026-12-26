-- Banco del database per l'appuntamento (26 dic 2026). Base locale: tools/banco-pannello-cliente-base.sql + i sql del 26 dic + sql/2026-12-26-appuntamento.sql.
--   psql -d ti -v ON_ERROR_STOP=1 -f tools/banco-appuntamento.sql   -> «BANCO OK». Annulla tutto alla fine.
begin;
insert into auth.users(id,email,raw_user_meta_data,email_confirmed_at) values
 ('aaaaaaaa-0000-0000-0000-000000000001','imp@x.it','{"tipo":"impresa"}',now()),('aaaaaaaa-0000-0000-0000-000000000002','cli@x.it','{"tipo":"cliente","nome":"Mario","citta":"Rieti"}',now());
insert into public.clienti(user_id,nome,citta) values ('aaaaaaaa-0000-0000-0000-000000000002','Mario','Rieti') on conflict do nothing;
insert into public.imprese(id,user_id,tipo,nome,citta) overriding system value values (9001,'aaaaaaaa-0000-0000-0000-000000000001','impresa','Edil','Rieti');
grant select,update,delete on public.preventivi to authenticated;
insert into public.preventivi(id,impresa_id,nome,email,tipo_lavoro) overriding system value values (91,9001,'Mario','cli@x.it','Bagno'),(92,9001,'Mario','cli@x.it','Tetto');
create function pg_temp.ok(c boolean, t text) returns void language plpgsql as $$ begin if c is not true then raise exception 'ROSSA: %', t; end if; end $$;
create function pg_temp.g(n int) returns text language sql as $$ select to_char((now() at time zone 'Europe/Rome')::date + n,'YYYY-MM-DD') $$;
create function pg_temp.a(s text, n int, v int default null) returns jsonb language sql as $$ select jsonb_strip_nulls(jsonb_build_object('stato',s,'giorno',pg_temp.g(n),'ora','09:30','dove','Via Segreta 1','vuole',case when v is not null then jsonb_build_object('giorno',pg_temp.g(v),'quando','mattina') end)) $$;
select pg_temp.ok(not appuntamento_vivo(null),'vuoto'), pg_temp.ok(appuntamento_vivo(pg_temp.a('proposto',0)),'oggi vale'), pg_temp.ok(not appuntamento_vivo(pg_temp.a('fissato',-1)),'ieri no'),
 pg_temp.ok(not appuntamento_vivo(pg_temp.a('annullato',5)),'annullato'), pg_temp.ok(appuntamento_vivo(pg_temp.a('altro_giorno',-1,3)),'altro giorno');
update public.preventivi set appuntamento = pg_temp.a('proposto',5) where id = 91;
-- dal browser non si cambia ne' si inventa
set local role authenticated; set local request.jwt.claim.sub = 'aaaaaaaa-0000-0000-0000-000000000001';
update public.preventivi set appuntamento = pg_temp.a('fissato',5), nome = 'Marione' where id = 91;
insert into public.preventivi(id,impresa_id,nome,email,appuntamento) overriding system value values (93,9001,'Finto','x@x.it',pg_temp.a('fissato',5));
do $$ begin delete from public.preventivi where id = 91; raise exception 'ROSSA: eliminata con l''appuntamento'; exception when sqlstate 'TI002' then null; end $$;
delete from public.preventivi where id = 92;
set local request.jwt.claim.sub = 'aaaaaaaa-0000-0000-0000-000000000002';
do $$ declare r jsonb; begin r := public.cliente_richieste();
 if jsonb_array_length(r) <> 1 or r->0->'app'->>'stato' <> 'proposto' or r->0->'app' ? 'dove' then raise exception 'ROSSA: cliente_richieste %', r; end if; end $$;
reset role;
select pg_temp.ok((select nome='Marione' and appuntamento->>'stato'='proposto' from public.preventivi where id=91),'il browser cambia il nome, non l''appuntamento'),
 pg_temp.ok((select appuntamento is null from public.preventivi where id=93),'non si inventa alla nascita'), pg_temp.ok(not exists(select 1 from public.preventivi where id=92),'senza appuntamento si elimina');
update public.preventivi set appuntamento = pg_temp.a('annullato',5) where id = 91;
set local role authenticated; delete from public.preventivi where id = 91; reset role;
select pg_temp.ok(not exists(select 1 from public.preventivi where id=91),'annullato: si elimina');
select 'BANCO OK' esito;
rollback;
