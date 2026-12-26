-- Banco di «La mia casa». Si lancia DOPO sql/2026-12-26-cliente-casa.sql e sql/2026-12-26-cliente-documenti.sql.
-- Due clienti finti (Laura e Marco); alla fine ANNULLA TUTTO: finisce sempre con un errore voluto
-- che contiene l'esito. Deve dire «BANCO OK»; se no dice quale prova e' rossa.
do $banco$
declare a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); s uuid := gen_random_uuid();
  i1 bigint; i2 bigint; j jsonb; l1 bigint; sc bigint; mia bigint; doc bigint; rosse text[] := '{}'; prove int := 0; g date := (now() at time zone 'Europe/Rome')::date; r jsonb;
begin
  insert into auth.users (id, email, aud, role, raw_user_meta_data, instance_id, email_confirmed_at) values
   (a,'laura.casa@example.com','authenticated','authenticated','{"tipo":"cliente","nome":"Laura","citta":"Roma","consigli":"no"}','00000000-0000-0000-0000-000000000000',now()),
   (b,'marco.casa@example.com','authenticated','authenticated','{"tipo":"cliente","nome":"Marco","citta":"Milano","consigli":"no"}','00000000-0000-0000-0000-000000000000',now()),
   (s,'nessuno.casa@example.com','authenticated','authenticated','{}','00000000-0000-0000-0000-000000000000',now());
  select id into i1 from public.imprese_pubbliche where tipo='artigiano' and ('Idraulica'=any(mestieri) or mestiere='Idraulica') order by id limit 1;
  select id into i2 from public.imprese_pubbliche where tipo in('impresa','artigiano') and id<>i1 and not coalesce('Idraulica'=any(mestieri),false) and coalesce(mestiere,'') not in ('Idraulica','Climatizzazione / Caldaie') and not coalesce('Climatizzazione / Caldaie'=any(mestieri),false) order by id limit 1;
  update public.imprese set numero_in_rubrica=false where id in (i1,i2);
  -- LAURA
  perform set_config('request.jwt.claims', json_build_object('sub',a,'role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', a::text, true);
  set local role authenticated;
  j:=public.cliente_casa_leggi();
  prove:=prove+1; if j->'casa'<>'null'::jsonb or j->'scadenze'<>'[]'::jsonb or j->'lavori'<>'[]'::jsonb then rosse:=array_append(rosse,'parte vuota'); end if;
  prove:=prove+1; if not public.cliente_casa_salva('indipendente','mia','gas','io',array['condizionatori'],g-700,24) then rosse:=array_append(rosse,'salva casa'); end if;
  j:=public.cliente_casa_leggi();
  prove:=prove+1; if jsonb_array_length(j->'scadenze')<>3 or j->'scadenze'->0->>'chiave'<>'caldaia' then rosse:=array_append(rosse,'tre scadenze, caldaia prima'); end if;
  prove:=prove+1; if (j->'scadenze'->0->>'data')::date<>(g-700+interval '24 months')::date then rosse:=array_append(rosse,'data caldaia'); end if;
  prove:=prove+1; if j->'scadenze'->1->>'data' is not null or j->'scadenze'->2->>'data' is not null then rosse:=array_append(rosse,'tempi inventati'); end if;
  prove:=prove+1; if j->'scadenze'->0->'chi'<>'null'::jsonb then rosse:=array_append(rosse,'chi senza rubrica'); end if;
  perform public.cliente_salva(i2);
  prove:=prove+1; if public.cliente_casa_leggi()->'scadenze'->0->'chi'<>'null'::jsonb then rosse:=array_append(rosse,'propone uno del mestiere sbagliato'); end if;
  perform public.cliente_salva(i1);
  r:=public.cliente_casa_leggi()->'scadenze'->0;
  prove:=prove+1; if (r->'chi'->>'id')::bigint is distinct from i1 then rosse:=array_append(rosse,'idraulico accanto alla caldaia'); end if;
  prove:=prove+1; if r->'chi'->>'telefono' is not null then rosse:=array_append(rosse,'numero senza il si'''); end if;
  sc:=(r->>'id')::bigint;
  -- «Fatto» con l'altra impresa: la scadenza avanza e la prossima volta propone lei
  r:=public.cliente_lavoro_salva(null,'Controllo della caldaia',g,90.005,'impresa',i2,null,sc); l1:=(r->>'id')::bigint;
  prove:=prove+1; if (r->>'prossima')::date<>(g+interval '24 months')::date then rosse:=array_append(rosse,'prossima data'); end if;
  j:=public.cliente_casa_leggi();
  prove:=prove+1; if (j->'scadenze'->0->'chi'->>'id')::bigint<>i2 then rosse:=array_append(rosse,'propone chi l''ha fatto l''ultima volta'); end if;
  perform public.cliente_lavoro_salva(null,'Vecchio lavoro',date '2010-05-01',null,'io');
  j:=public.cliente_casa_leggi();
  prove:=prove+1; if j->'lavori'->0->>'titolo'<>'Vecchio lavoro' or jsonb_array_length(j->'lavori')<>2 then rosse:=array_append(rosse,'ultimo salvato in cima'); end if;
  perform public.cliente_scadenza_salva(null,'Assicurazione casa',g+7,12); perform public.cliente_scadenza_salva(null,'Una volta sola',g+20,null);
  select (x->>'id')::bigint into mia from jsonb_array_elements(public.cliente_casa_leggi()->'scadenze') x where x->>'titolo'='Una volta sola';
  prove:=prove+1; begin perform public.cliente_scadenza_salva(null,'Ieri l''altro',g-5); rosse:=array_append(rosse,'data passata'); exception when raise_exception then null; end;
  prove:=prove+1; begin perform public.cliente_lavoro_salva(null,'Domani',g+9,null,'io'); rosse:=array_append(rosse,'lavoro nel futuro'); exception when raise_exception then null; end;
  prove:=prove+1; begin perform public.cliente_lavoro_salva(null,'Finta',g,null,'impresa',-5); rosse:=array_append(rosse,'impresa che non esiste'); exception when raise_exception then null; end;
  prove:=prove+1; begin perform count(*) from public.cliente_lavori; rosse:=array_append(rosse,'tabella aperta dal browser'); exception when insufficient_privilege then null; end;
  prove:=prove+1; begin perform public.casa_avvisi_prendi(5); rosse:=array_append(rosse,'avvisi aperti al browser'); exception when insufficient_privilege then null; end;
  prove:=prove+1; if jsonb_array_length(public.cliente_trova_impresa((select left(coalesce(nullif(nome_attivita,''),nome),12) from public.imprese_pubbliche where id=i2)))<1 then rosse:=array_append(rosse,'cerca per nome'); end if;
  prove:=prove+1; if public.cliente_trova_impresa('%')<>'[]'::jsonb then rosse:=array_append(rosse,'elenco intero con un jolly'); end if;
  -- I DOCUMENTI: solo la data
  prove:=prove+1; if not public.cliente_documento_salva(null,'passaporto','',' Anna ',g+80) or not public.cliente_documento_salva(null,'altro','Patentino',null,g+4000) then rosse:=array_append(rosse,'documento salvato'); end if;
  select x into r from jsonb_array_elements(public.cliente_casa_leggi()->'scadenze') x where x->>'documento'='passaporto'; doc:=(r->>'id')::bigint;
  prove:=prove+1; if r->>'titolo'<>'Passaporto di Anna' or r->>'di_chi'<>'Anna' or r->'chi'<>'null'::jsonb then rosse:=array_append(rosse,'nome del documento'); end if;
  prove:=prove+1; begin perform public.cliente_documento_salva(null,'altro','Porto CA12345AB',null,g+80); rosse:=array_append(rosse,'numero nel nome'); exception when raise_exception then null; end;
  prove:=prove+1; begin perform public.cliente_documento_salva(null,'patente','','U1A23B456C',g+80); rosse:=array_append(rosse,'numero in di chi'); exception when raise_exception then null; end;
  prove:=prove+1; begin perform public.cliente_documento_salva(null,'permesso','',null,g+80); rosse:=array_append(rosse,'documento inventato'); exception when raise_exception then null; end;
  prove:=prove+1; begin perform public.cliente_documento_salva(null,'patente','',null,g-5); rosse:=array_append(rosse,'documento gia scaduto'); exception when raise_exception then null; end;
  prove:=prove+1; if public.cliente_documento_salva(mia,'patente','',null,g+80) then rosse:=array_append(rosse,'una scadenza diventa documento'); end if;
  -- toglie i condizionatori dalla scheda: spariscono, se li rimette tornano
  perform public.cliente_casa_salva('indipendente','mia','gas','io','{}',g,24);
  prove:=prove+1; if exists(select 1 from jsonb_array_elements(public.cliente_casa_leggi()->'scadenze') x where x->>'chiave'='condizionatori') then rosse:=array_append(rosse,'condizionatori tolti'); end if;
  prove:=prove+1; if jsonb_array_length(public.cliente_casa_leggi()->'scadenze')<>6 then rosse:=array_append(rosse,'le altre restano'); end if;
  reset role;
  -- MARCO non vede e non tocca niente di Laura
  perform set_config('request.jwt.claims', json_build_object('sub',b,'role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', b::text, true);
  set local role authenticated;
  prove:=prove+1; j:=public.cliente_casa_leggi(); if j->'casa'<>'null'::jsonb or j->'scadenze'<>'[]'::jsonb or j->'lavori'<>'[]'::jsonb then rosse:=array_append(rosse,'Marco vede la casa di Laura'); end if;
  prove:=prove+1; if public.cliente_lavoro_togli(l1) then rosse:=array_append(rosse,'Marco toglie un lavoro di Laura'); end if;
  prove:=prove+1; if public.cliente_lavoro_salva(l1,'Rubato',g,null,'io') is not null then rosse:=array_append(rosse,'Marco cambia un lavoro di Laura'); end if;
  prove:=prove+1; if public.cliente_scadenza_togli(sc) or public.cliente_scadenza_togli(mia) or public.cliente_scadenza_salva(sc,'x',g+3) then rosse:=array_append(rosse,'Marco tocca le scadenze di Laura'); end if;
  prove:=prove+1; begin perform public.cliente_lavoro_salva(null,'Finto fatto',g,null,'io',null,null,sc); rosse:=array_append(rosse,'Marco segna fatta la scadenza di Laura'); exception when raise_exception then null; end;
  prove:=prove+1; if public.cliente_documento_salva(doc,'patente','','Marco',g+80) then rosse:=array_append(rosse,'Marco cambia un documento di Laura'); end if;
  prove:=prove+1; if public.cliente_casa_email(false) then rosse:=array_append(rosse,'email di una casa che non ha'); end if;
  reset role;
  prove:=prove+1; if exists(select 1 from public.cliente_lavori where titolo='Rubato') then rosse:=array_append(rosse,'lavoro rubato'); end if;
  -- chi non e' cliente, e chi non e' entrato
  perform set_config('request.jwt.claims', json_build_object('sub',s,'role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', s::text, true);
  set local role authenticated;
  prove:=prove+1; if public.cliente_casa_salva('villa','mia','no','io','{}') or public.cliente_trova_impresa('edil')<>'[]'::jsonb then rosse:=array_append(rosse,'un non cliente'); end if;
  reset role;
  perform set_config('request.jwt.claims','{"role":"anon"}',true); perform set_config('request.jwt.claim.sub','',true);
  set local role anon;
  prove:=prove+1; begin perform public.cliente_casa_leggi(); rosse:=array_append(rosse,'anonimo apre la casa'); exception when insufficient_privilege then null; end;
  reset role;
  -- AVVISI
  r:=public.casa_avvisi_prendi(200);
  select coalesce(jsonb_agg(x),'[]') into j from jsonb_array_elements(r) x where (x->>'user_id')::uuid=a and not (x->>'documento')::boolean;
  prove:=prove+1; if (select string_agg(x->>'titolo'||(x->>'tappa'),',') from jsonb_array_elements(r) x where (x->>'user_id')::uuid=a and (x->>'documento')::boolean) is distinct from 'Passaporto di Anna90' then rosse:=array_append(rosse,'documento 90 giorni prima'); end if;
  prove:=prove+1; if jsonb_array_length(j)<>2 or j->0->>'titolo'<>'Assicurazione casa' or (j->0->>'tappa')::int<>7 or (j->1->>'tappa')::int<>30 or j->0->>'email'<>'laura.casa@example.com' then rosse:=array_append(rosse,'avvisi giusti'); end if;
  prove:=prove+1; if exists(select 1 from jsonb_array_elements(public.casa_avvisi_prendi(200)) x where (x->>'user_id')::uuid=a) then rosse:=array_append(rosse,'avviso doppio'); end if;
  perform public.casa_avvisi_lascia((j->0->>'id')::bigint,7);
  prove:=prove+1; if (select count(*) from jsonb_array_elements(public.casa_avvisi_prendi(200)) x where (x->>'user_id')::uuid=a)<>1 then rosse:=array_append(rosse,'email non partita: si riprova'); end if;
  update public.cliente_scadenze set data=g+1 where id=(j->0->>'id')::bigint;
  prove:=prove+1; if (select max((x->>'tappa')::int) from jsonb_array_elements(public.casa_avvisi_prendi(200)) x where (x->>'user_id')::uuid=a) is distinct from 1 then rosse:=array_append(rosse,'il giorno prima'); end if;
  update public.cliente_scadenze set data=g+30 where id=doc;
  prove:=prove+1; if (select (x->>'tappa')::int from jsonb_array_elements(public.casa_avvisi_prendi(200)) x where (x->>'id')::bigint=doc) is distinct from 30 then rosse:=array_append(rosse,'documento 30 giorni prima'); end if;
  update public.cliente_casa set avviso_email=false where user_id=a; update public.cliente_scadenze set data=g+5,avvisato='{}' where id=mia;
  prove:=prove+1; if not exists(select 1 from jsonb_array_elements(public.casa_avvisi_prendi(200)) x where (x->>'id')::bigint=mia and x->>'email' is null) then rosse:=array_append(rosse,'email spenta'); end if;
  -- l'impresa se ne va: il lavoro resta col nome
  update public.cliente_lavori set impresa_id=null where id=l1;
  prove:=prove+1; if (select nome_chi from public.cliente_lavori where id=l1) is null then rosse:=array_append(rosse,'nome perso'); end if;
  prove:=prove+1; if (select spesa from public.cliente_lavori where id=l1)<>90.01 then rosse:=array_append(rosse,'centesimi'); end if;
  -- ELIMINA IL MIO ACCOUNT
  delete from auth.users where id=a;
  prove:=prove+1; if exists(select 1 from public.cliente_casa where user_id=a) or exists(select 1 from public.cliente_scadenze where user_id=a) or exists(select 1 from public.cliente_lavori where user_id=a) then rosse:=array_append(rosse,'elimina account'); end if;
  if array_length(rosse,1) is null then raise exception 'BANCO OK: % prove verdi (tutto annullato)', prove;
  else raise exception 'BANCO ROSSO: % (su % prove, tutto annullato)', array_to_string(rosse,' | '), prove; end if;
end $banco$;
