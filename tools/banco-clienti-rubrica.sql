-- Banco dei clienti e della rubrica. Si lancia DOPO sql/2026-12-26-clienti-rubrica.sql (nella stessa query o a parte).
-- Crea due clienti finti e un'impresa finta e alla fine ANNULLA TUTTO: finisce sempre con un errore
-- voluto che contiene l'esito. Deve dire «BANCO OK»; se no dice quale prova e' rossa.
do $banco$
declare a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); s uuid := gen_random_uuid();
  i1 bigint; i2 bigint; n int; j jsonb; rosse text[] := '{}'; prove int := 0; fatto boolean; n_imp int; av uuid;
begin
  select count(*) into n_imp from public.imprese;
  insert into auth.users (id, email, aud, role, raw_user_meta_data, instance_id) values
   (a,'laura.prova@example.com','authenticated','authenticated','{"tipo":"cliente","nome":"Laura","citta":"Roma","regione":"Lazio","consigli":"no","avviso":{"tipo":"mestiere","mestiere":"Vetraio","etichetta":"Vetraio","citta":"Rieti"}}','00000000-0000-0000-0000-000000000000'),
   (b,'marco.prova@example.com','authenticated','authenticated','{"tipo":"cliente","nome":"Marco","citta":"Milano","consigli":"si"}','00000000-0000-0000-0000-000000000000'),
   (s,'senza.tipo@example.com','authenticated','authenticated','{}','00000000-0000-0000-0000-000000000000');
  select id into i1 from public.imprese_pubbliche where tipo='artigiano' and coalesce(telefono,'')<>'' order by id limit 1;
  select id into i2 from public.imprese_pubbliche where tipo='professionista' order by id limit 1;

  prove:=prove+1; if (select count(*) from public.clienti where user_id in (a,b,s))<>2 then rosse:=array_append(rosse,'nascono 2 clienti'); end if;
  prove:=prove+1; if (select count(*) from public.imprese)<>n_imp then rosse:=array_append(rosse,'un cliente e'' finito nelle imprese'); end if;
  prove:=prove+1; if exists(select 1 from public.avvisi_clienti where email like '%.prova@example.com') then rosse:=array_append(rosse,'avvisi accesi prima della conferma'); end if;
  update auth.users set email_confirmed_at=now() where id in (a,b);
  prove:=prove+1; if (select count(*) from public.avvisi_clienti where email='laura.prova@example.com' and tipo='mestiere' and citta='Rieti' and attivo)<>1 then rosse:=array_append(rosse,'avviso chiesto non acceso'); end if;
  prove:=prove+1; if (select count(*) from public.avvisi_clienti where email='laura.prova@example.com')<>1 then rosse:=array_append(rosse,'Laura ha avvisi che non ha chiesto'); end if;
  prove:=prove+1; if (select count(*) from public.avvisi_clienti where email='marco.prova@example.com' and citta='Milano')<>3 then rosse:=array_append(rosse,'consigli di Marco'); end if;

  -- LAURA
  perform set_config('request.jwt.claims', json_build_object('sub',a,'role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a::text, true);
  set local role authenticated;
  prove:=prove+1; if not public.cliente_salva(i1) then rosse:=array_append(rosse,'salva'); end if;
  j:=public.cliente_rubrica_lista();
  prove:=prove+1; if jsonb_array_length(j)<>1 then rosse:=array_append(rosse,'lista di Laura'); end if;
  prove:=prove+1; if j->0->>'telefono' is not null then rosse:=array_append(rosse,'numero visibile senza il si'''); end if;
  insert into public.preventivi (impresa_id,nome,email,telefono,tipo_lavoro,descrizione) values (i2,'Laura','laura.prova@example.com','','prova','prova');
  j:=public.cliente_rubrica_lista();
  prove:=prove+1; if jsonb_array_length(j)<>2 or (j->0->>'id')::bigint<>i2 or j->0->>'ultimo'<>'preventivo' then rosse:=array_append(rosse,'preventivo non entra in cima'); end if;
  prove:=prove+1; if jsonb_array_length(public.cliente_richieste())<>1 then rosse:=array_append(rosse,'le mie richieste'); end if;
  perform public.cliente_contatto(i1,'whatsapp');
  j:=public.cliente_rubrica_lista();
  prove:=prove+1; if j->0->>'ultimo'<>'whatsapp' then rosse:=array_append(rosse,'contatto non torna in cima'); end if;
  j:=public.cliente_cerca(array['Vetraio'],'Roma');
  prove:=prove+1; if j is null or not (j ? 'lista') then rosse:=array_append(rosse,'cerca'); end if;
  j:=public.cliente_cerca(null,'Roma');
  prove:=prove+1; if jsonb_array_length(j->'lista')<5 or (j->>'vicini')::boolean then rosse:=array_append(rosse,'cerca tutti a Roma'); end if;
  fatto:=public.cliente_avviso_metti('Roma','Lazio','mestiere','Vetraio','Vetraio');
  prove:=prove+1; if not fatto or jsonb_array_length(public.cliente_avvisi())<>2 then rosse:=array_append(rosse,'avviso nuovo'); end if;
  prove:=prove+1; begin insert into public.imprese(user_id,tipo,nome) values (a,'impresa','furba'); rosse:=array_append(rosse,'un cliente si fa impresa'); exception when others then null; end;
  prove:=prove+1; begin insert into public.cliente_rubrica(user_id,impresa_id) values (b,i1); rosse:=array_append(rosse,'scrive nella rubrica di un altro'); exception when others then null; end;
  prove:=prove+1; begin perform public._cliente_metti(b,i1,'salvato'); rosse:=array_append(rosse,'funzione interna aperta'); exception when others then null; end;
  select (public.cliente_avvisi()->0->>'id')::uuid into av;
  reset role;

  -- MARCO: non vede niente di Laura
  perform set_config('request.jwt.claims', json_build_object('sub',b,'role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', b::text, true);
  set local role authenticated;
  prove:=prove+1; if jsonb_array_length(public.cliente_rubrica_lista())<>0 then rosse:=array_append(rosse,'Marco vede la rubrica di Laura'); end if;
  prove:=prove+1; if jsonb_array_length(public.cliente_richieste())<>0 then rosse:=array_append(rosse,'Marco vede le richieste di Laura'); end if;
  prove:=prove+1; if (select count(*) from public.clienti)<>1 or (select count(*) from public.cliente_rubrica)<>0 then rosse:=array_append(rosse,'Marco legge le tabelle'); end if;
  prove:=prove+1; if public.cliente_avviso_togli(av) then rosse:=array_append(rosse,'Marco spegne un avviso di Laura'); end if;
  update public.clienti set nome='rubato' where user_id=a; get diagnostics n = row_count;
  prove:=prove+1; if n<>0 then rosse:=array_append(rosse,'Marco cambia Laura'); end if;
  update public.clienti set nome='Marco B' where user_id=b; get diagnostics n = row_count;
  prove:=prove+1; if n<>1 then rosse:=array_append(rosse,'Marco non cambia se stesso'); end if;
  reset role;

  -- chi non e' cliente, e chi non e' entrato
  perform set_config('request.jwt.claims', json_build_object('sub',s,'role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', s::text, true);
  set local role authenticated;
  prove:=prove+1; if public.cliente_salva(i1) or public.cliente_cerca(null,'Roma') is not null then rosse:=array_append(rosse,'un non cliente usa la rubrica'); end if;
  reset role;
  perform set_config('request.jwt.claims','{"role":"anon"}',true); perform set_config('request.jwt.claim.sub','',true);
  set local role anon;
  prove:=prove+1; begin perform public.cliente_rubrica_lista(); rosse:=array_append(rosse,'anonimo apre la rubrica'); exception when others then null; end;
  prove:=prove+1; begin perform count(*) from public.clienti; rosse:=array_append(rosse,'anonimo legge i clienti'); exception when others then null; end;
  insert into public.preventivi (impresa_id,nome,email,telefono,tipo_lavoro,descrizione) values (i1,'Marco','marco.prova@example.com','','prova','prova');
  reset role;
  prove:=prove+1; if exists(select 1 from public.cliente_rubrica where user_id=b) then rosse:=array_append(rosse,'uno sconosciuto riempie la rubrica di Marco'); end if;

  -- l'impresa dice si'
  update public.imprese set numero_in_rubrica=true where id=i1;
  perform set_config('request.jwt.claims', json_build_object('sub',a,'role','authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', a::text, true);
  set local role authenticated;
  j:=public.cliente_rubrica_lista();
  prove:=prove+1; if (select count(*) from jsonb_array_elements(j) x where x->>'telefono' is not null)<>1 then rosse:=array_append(rosse,'numero col si'''); end if;
  fatto:=public.cliente_togli(i1);
  prove:=prove+1; if not fatto or jsonb_array_length(public.cliente_rubrica_lista())<>1 then rosse:=array_append(rosse,'togli'); end if;
  reset role;
  delete from auth.users where id=a;
  prove:=prove+1; if exists(select 1 from public.clienti where user_id=a) or exists(select 1 from public.cliente_rubrica where user_id=a) then rosse:=array_append(rosse,'elimina account'); end if;
  prove:=prove+1; if exists(select 1 from public.errori_trigger where dove='crea_profilo_cliente') then rosse:=array_append(rosse,'errori nel trigger'); end if;
  if array_length(rosse,1) is null then raise exception 'BANCO OK: % prove verdi (tutto annullato)', prove;
  else raise exception 'BANCO ROSSO: % (su % prove, tutto annullato)', array_to_string(rosse,' | '), prove; end if;
end $banco$;
