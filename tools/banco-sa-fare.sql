-- Banco di «Cosa fai» (26 dic 2026). Si esegue su Supabase: NON lascia niente, finisce sempre con un errore apposta.
-- Deve dire: BANCO OK
do $$
declare u180 uuid; n int; c text; id_pub bigint; u_pub uuid;
begin
  select user_id into u180 from imprese where id = 180;
  perform set_config('request.jwt.claims', json_build_object('sub', u180, 'role', 'authenticated')::text, true);
  set local role authenticated;
  -- 1 l'impresa scrive la sua
  update imprese set sa_fare = '{"marche":{"caldaie":["Vaillant"],"clima":["*"]},"lavori":["Muri a sassi"]}' where id = 180;
  get diagnostics n = row_count; if n <> 1 then raise exception 'ROSSO 1: non salva la sua'; end if;
  -- 2 non tocca quella di un'altra
  update imprese set sa_fare = '{}' where id = 181; get diagnostics n = row_count;
  if n <> 0 then raise exception 'ROSSO 2: scrive quella di un altro'; end if;
  -- 3 niente link
  begin update imprese set sa_fare = '{"lavori":["www.truffa.com"]}' where id = 180; raise exception 'ROSSO 3: link passato';
  exception when others then if sqlerrm like 'ROSSO%' then raise; end if; end;
  -- 4 forma sbagliata e testo enorme
  begin update imprese set sa_fare = '[1]' where id = 180; raise exception 'ROSSO 4a: elenco passato';
  exception when check_violation then null; end;
  begin update imprese set sa_fare = jsonb_build_object('lavori', (select jsonb_agg(md5(g::text)) from generate_series(1, 900) g)) where id = 180; raise exception 'ROSSO 4b: enorme passato';
  exception when check_violation then null; end;
  reset role;
  -- 5 chi non e' entrato la legge nella scheda pubblica, e non puo' scriverla
  select id, user_id into id_pub, u_pub from imprese_pubbliche where user_id is not null limit 1;
  update imprese set sa_fare = '{"lavori":["Banco"]}' where id = id_pub;
  perform set_config('request.jwt.claims', '{"role":"anon"}', true); set local role anon;
  select scheda_impresa(id_pub) -> 'sa_fare' -> 'lavori' ->> 0 into c; if c is distinct from 'Banco' then raise exception 'ROSSO 5a: la scheda non la da'; end if;
  select sa_fare -> 'lavori' ->> 0 into c from imprese_pubbliche where id = id_pub; if c is distinct from 'Banco' then raise exception 'ROSSO 5b: la vista non la da'; end if;
  update imprese set sa_fare = '{}' where id = id_pub; get diagnostics n = row_count; if n <> 0 then raise exception 'ROSSO 5c: anon scrive'; end if;
  reset role;
  raise exception 'BANCO OK';
end $$;
