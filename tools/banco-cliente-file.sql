-- Banco di «Foto e PDF» (La mia casa). Si lancia DOPO sql/2026-12-26-cliente-file.sql.
-- Due clienti finti (Laura e Marco); alla fine ANNULLA TUTTO: finisce sempre con un errore voluto
-- che contiene l'esito. Deve dire «BANCO OK»; se no dice quale prova e' rossa.
-- I file veri non nascono: si scrivono (e si annullano) solo le righe di storage.objects, con le regole vere.
do $banco$
declare a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); s uuid := gen_random_uuid(); j jsonb; f1 jsonb; f2 jsonb; f3 jsonb; n int; i int; rosse text[] := '{}'; prove int := 0;
begin
  insert into auth.users (id, email, aud, role, raw_user_meta_data, instance_id, email_confirmed_at) values
   (a,'laura.file@example.com','authenticated','authenticated','{"tipo":"cliente","nome":"Laura","citta":"Roma","consigli":"no"}','00000000-0000-0000-0000-000000000000',now()),
   (b,'marco.file@example.com','authenticated','authenticated','{"tipo":"cliente","nome":"Marco","citta":"Milano","consigli":"no"}','00000000-0000-0000-0000-000000000000',now()),
   (s,'nessuno.file@example.com','authenticated','authenticated','{}','00000000-0000-0000-0000-000000000000',now());
  prove:=prove+1; if (select public from storage.buckets where id='casa-cliente') is distinct from false then rosse:=array_append(rosse,'il deposito e'' pubblico'); end if;
  -- LAURA
  perform set_config('request.jwt.claims', json_build_object('sub',a,'role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', a::text, true);
  set local role authenticated;
  prove:=prove+1; if public.cliente_file_leggi()->'file'<>'[]'::jsonb then rosse:=array_append(rosse,'parte vuota'); end if;
  prove:=prove+1; begin insert into storage.objects(bucket_id,name,metadata) values('casa-cliente',a||'/inventato.jpg','{"size":10}'); rosse:=array_append(rosse,'nome inventato'); exception when insufficient_privilege then null; end;
  f1:=public.cliente_file_prepara('Targhetta caldaia','caldaia','foto',300000);
  prove:=prove+1; if f1->>'via' not like a||'/%.jpg' or f1->>'mini' not like a||'/%-m.jpg' then rosse:=array_append(rosse,'via nella sua cartella'); end if;
  prove:=prove+1; if public.cliente_file_fatto((f1->>'id')::bigint) then rosse:=array_append(rosse,'pronto senza file'); end if;
  insert into storage.objects(bucket_id,name,metadata) values('casa-cliente',f1->>'via','{"size":250000}');
  prove:=prove+1; if public.cliente_file_fatto((f1->>'id')::bigint) then rosse:=array_append(rosse,'pronto senza la foto piccola'); end if;
  insert into storage.objects(bucket_id,name,metadata) values('casa-cliente',f1->>'mini','{"size":30000}');
  prove:=prove+1; if not public.cliente_file_fatto((f1->>'id')::bigint) then rosse:=array_append(rosse,'fatto'); end if;
  f2:=public.cliente_file_prepara('Fattura bagno','fatture','pdf',900000); insert into storage.objects(bucket_id,name,metadata) values('casa-cliente',f2->>'via','{"size":900000}'); perform public.cliente_file_fatto((f2->>'id')::bigint);
  j:=public.cliente_file_leggi();
  prove:=prove+1; if j->'file'->0->>'nome'<>'Fattura bagno' or (j->>'quanti')::int<>2 then rosse:=array_append(rosse,'ultimo in cima'); end if;
  prove:=prove+1; if (j->'file'->1->>'peso')::int<>280000 then rosse:=array_append(rosse,'peso vero'); end if;
  prove:=prove+1; if not public.cliente_file_cambia((f2->>'id')::bigint,'Fattura del bagno','garanzie') then rosse:=array_append(rosse,'cambia'); end if;
  prove:=prove+1; if public.cliente_file_leggi()->'file'->0->>'posto'<>'garanzie' then rosse:=array_append(rosse,'sposta'); end if;
  for i in 1..6 loop prove:=prove+1;
    begin perform public.cliente_file_prepara((array['Carta d''identità','carta_d_identita Laura','La PATENTE','passaporto','Tessera sanitaria','codice-fiscale'])[i],'altro','pdf',10); rosse:=array_append(rosse,'documento passato '||i); exception when raise_exception then null; end; end loop;
  prove:=prove+1; begin perform public.cliente_file_cambia((f2->>'id')::bigint,'patente','altro'); rosse:=array_append(rosse,'documento col cambio nome'); exception when raise_exception then null; end;
  prove:=prove+1; begin perform public.cliente_file_prepara('Grande','altro','pdf',10485761); rosse:=array_append(rosse,'oltre 10 MB'); exception when raise_exception then null; end;
  prove:=prove+1; begin perform public.cliente_file_prepara('Video','altro','video',10); rosse:=array_append(rosse,'tipo strano'); exception when raise_exception then null; end;
  prove:=prove+1; if public.cliente_file_togli((f2->>'id')::bigint) then rosse:=array_append(rosse,'toglie la riga col file ancora li'''); end if;
  prove:=prove+1; begin perform 1 from public.cliente_file; rosse:=array_append(rosse,'tabella aperta'); exception when insufficient_privilege then null; end;
  prove:=prove+1; update storage.objects set metadata='{"size":1}' where bucket_id='casa-cliente'; get diagnostics n=row_count; if n<>0 then rosse:=array_append(rosse,'sostituisce un file'); end if;
  prove:=prove+1; begin insert into storage.objects(bucket_id,name,metadata) values('casa-cliente',(f1->>'via')||'x','{"size":10}'); rosse:=array_append(rosse,'nome simile'); exception when insufficient_privilege then null; end;
  reset role;
  -- MARCO
  perform set_config('request.jwt.claims', json_build_object('sub',b,'role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', b::text, true);
  set local role authenticated;
  prove:=prove+1; if public.cliente_file_leggi()->'file'<>'[]'::jsonb then rosse:=array_append(rosse,'Marco vede i file di Laura'); end if;
  prove:=prove+1; if exists(select 1 from storage.objects where bucket_id='casa-cliente') then rosse:=array_append(rosse,'Marco vede il deposito di Laura'); end if;
  prove:=prove+1; if public.cliente_file_cambia((f1->>'id')::bigint,'Rubato','altro') or public.cliente_file_togli((f1->>'id')::bigint) or public.cliente_file_fatto((f1->>'id')::bigint) then rosse:=array_append(rosse,'Marco tocca un file di Laura'); end if;
  f3:=public.cliente_file_prepara('Mio','altro','pdf',1000);
  prove:=prove+1; begin insert into storage.objects(bucket_id,name,metadata) values('casa-cliente',a||'/'||split_part(f3->>'via','/',2),'{"size":10}'); rosse:=array_append(rosse,'Marco scrive da Laura'); exception when insufficient_privilege then null; end;
  insert into storage.objects(bucket_id,name,metadata) values('casa-cliente',f3->>'via','{"size":104857000}');
  prove:=prove+1; begin perform public.cliente_file_prepara('Oltre','altro','pdf',5000); rosse:=array_append(rosse,'oltre 100 MB'); exception when raise_exception then null; end;
  perform public.cliente_file_fatto((f3->>'id')::bigint);
  for i in 1..10 loop perform public.cliente_file_prepara('A meta '||i,'altro','pdf',1); end loop;
  prove:=prove+1; begin perform public.cliente_file_prepara('Undici','altro','pdf',1); rosse:=array_append(rosse,'undici a meta'''); exception when raise_exception then null; end;
  reset role;
  insert into public.cliente_file(user_id,nome,posto,tipo,via,pronto) select b,'pieno','altro','pdf',b||'/p'||g,true from generate_series(1,89) g;
  set local role authenticated;
  prove:=prove+1; begin perform public.cliente_file_prepara('Centouno','altro','pdf',1); rosse:=array_append(rosse,'oltre 100 file'); exception when raise_exception then null; end;
  reset role;
  -- chi non e' cliente, chi non e' entrato
  perform set_config('request.jwt.claims', json_build_object('sub',s,'role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', s::text, true);
  set local role authenticated;
  prove:=prove+1; if public.cliente_file_prepara('Prova','altro','pdf',10) is not null then rosse:=array_append(rosse,'un non cliente'); end if;
  prove:=prove+1; begin perform public.casa_file_orfani(10); rosse:=array_append(rosse,'pulizie dal browser'); exception when insufficient_privilege then null; end;
  reset role;
  perform set_config('request.jwt.claims','{"role":"anon"}',true); perform set_config('request.jwt.claim.sub','',true);
  set local role anon;
  prove:=prove+1; begin perform public.cliente_file_leggi(); rosse:=array_append(rosse,'anonimo legge'); exception when insufficient_privilege then null; end;
  prove:=prove+1; begin if exists(select 1 from storage.objects where bucket_id='casa-cliente') then rosse:=array_append(rosse,'anonimo vede il deposito'); end if; exception when insufficient_privilege then null; end;
  reset role;
  -- PULIZIE: oggi niente, domani solo gli orfani e i caricamenti a meta'
  prove:=prove+1; if public.casa_file_orfani(1000) @> jsonb_build_array(f1->>'via') then rosse:=array_append(rosse,'pulisce un file buono'); end if;
  delete from auth.users where id=a;
  prove:=prove+1; if exists(select 1 from public.cliente_file where user_id=a) then rosse:=array_append(rosse,'righe rimaste'); end if;
  prove:=prove+1; if public.casa_file_orfani(1000) @> jsonb_build_array(f1->>'via') then rosse:=array_append(rosse,'pulisce prima di un giorno'); end if;
  update storage.objects set created_at=now()-interval '2 days' where bucket_id='casa-cliente' and (name like a||'/%' or name like b||'/%'); j:=public.casa_file_orfani(1000);
  prove:=prove+1; if not j @> jsonb_build_array(f1->>'via',f1->>'mini',f2->>'via') or j @> jsonb_build_array(f3->>'via') then rosse:=array_append(rosse,'orfani giusti'); end if;
  update public.cliente_file set creato_il=now()-interval '2 days' where user_id=b; perform public.casa_file_mezzi_togli();
  prove:=prove+1; if (select count(*) from public.cliente_file where user_id=b)<>90 then rosse:=array_append(rosse,'righe a meta'''); end if;
  if array_length(rosse,1) is null then raise exception 'BANCO OK: % prove verdi (tutto annullato)', prove;
  else raise exception 'BANCO ROSSO: % (su % prove, tutto annullato)', array_to_string(rosse,' | '), prove; end if;
end $banco$;
