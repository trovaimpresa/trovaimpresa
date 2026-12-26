-- Banco del «Condominio» (La mia casa). Si lancia DOPO sql/2026-12-26-cliente-condominio.sql.
-- Due clienti finti; alla fine ANNULLA TUTTO: finisce sempre con un errore voluto. Deve dire «BANCO OK».
do $banco$
#variable_conflict use_variable
declare a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); s uuid := gen_random_uuid(); j jsonb; i1 bigint; i2 bigint; i3 bigint; m1 bigint; bi bigint; k int; rosse text[] := '{}'; prove int := 0; x text;
begin
  insert into auth.users (id, email, aud, role, raw_user_meta_data, instance_id, email_confirmed_at) values
   (a,'laura.cond@example.com','authenticated','authenticated','{"tipo":"cliente","nome":"Laura","citta":"Roma","consigli":"no"}','00000000-0000-0000-0000-000000000000',now()),
   (b,'marco.cond@example.com','authenticated','authenticated','{"tipo":"cliente","nome":"Marco","citta":"Milano","consigli":"no"}','00000000-0000-0000-0000-000000000000',now()),
   (s,'nessuno.cond@example.com','authenticated','authenticated','{}','00000000-0000-0000-0000-000000000000',now());
  perform set_config('request.jwt.claims', json_build_object('sub',a,'role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', a::text, true);
  set local role authenticated;
  prove:=prove+1; if public.cliente_condominio_leggi()->>'dividi' is not null then rosse:=array_append(rosse,'parte vuoto'); end if;
  prove:=prove+1; if public.cliente_condominio_spesa(null,'Luce',current_date,100,1,'uguali','{"1":100}') then rosse:=array_append(rosse,'spesa senza condominio'); end if;
  foreach x in array array['[{"nome":"Solo"}]','[{"nome":"A"},{"nome":"B"},{"nome":"C"},{"nome":"D"},{"nome":"E"},{"nome":"F"},{"nome":"G"},{"nome":"H"},{"nome":"I"}]','[{"nome":"A"},{"nome":" "}]','[{"nome":"A"},{"nome":"a"}]','{}'] loop
    prove:=prove+1; begin perform public.cliente_condominio_salva('uguali',x::jsonb); rosse:=array_append(rosse,'passa '||x); exception when raise_exception then null; end; end loop;
  prove:=prove+1; begin perform public.cliente_condominio_salva('millesimi','[{"nome":"A","mill":500},{"nome":"B","mill":499}]'); rosse:=array_append(rosse,'millesimi 999'); exception when raise_exception then null; end;
  prove:=prove+1; begin perform public.cliente_condominio_salva('millesimi','[{"nome":"A","mill":500},{"nome":"B"}]'); rosse:=array_append(rosse,'millesimi mancanti'); exception when raise_exception then null; end;
  prove:=prove+1; if not public.cliente_condominio_salva('millesimi','[{"nome":"Laura","mill":333.334},{"nome":"Marta","mill":416.666},{"nome":"Luca","mill":250}]') then rosse:=array_append(rosse,'salva'); end if;
  j:=public.cliente_condominio_leggi(); i1:=(j->'chi'->0->>'id')::bigint; i2:=(j->'chi'->1->>'id')::bigint; i3:=(j->'chi'->2->>'id')::bigint;
  prove:=prove+1; if (j->'chi'->0->>'io')::boolean is distinct from true or jsonb_array_length(j->'chi')<>3 then rosse:=array_append(rosse,'io in cima'); end if;
  prove:=prove+1; if not public.cliente_condominio_spesa(null,'Grondaie',current_date,10000,i1,'millesimi',jsonb_build_object(i1,3333,i2,4167,i3,2500)) then rosse:=array_append(rosse,'spesa'); end if;
  prove:=prove+1; begin perform public.cliente_condominio_spesa(null,'Non torna',current_date,10000,i1,'io',jsonb_build_object(i1,5000,i2,4999)); rosse:=array_append(rosse,'somma sbagliata'); exception when raise_exception then null; end;
  prove:=prove+1; begin perform public.cliente_condominio_spesa(null,'Negativa',current_date,100,i1,'io',jsonb_build_object(i1,200,i2,-100)); rosse:=array_append(rosse,'parte negativa'); exception when raise_exception then null; end;
  prove:=prove+1; begin perform public.cliente_condominio_spesa(null,'Zero',current_date,0,i1,'io',jsonb_build_object(i1,0)); rosse:=array_append(rosse,'spesa zero'); exception when raise_exception then null; end;
  prove:=prove+1; begin perform public.cliente_condominio_spesa(null,'Domani',current_date+5,100,i1,'io',jsonb_build_object(i1,100)); rosse:=array_append(rosse,'spesa futura'); exception when raise_exception then null; end;
  j:=public.cliente_condominio_leggi(); m1:=(j->'mosse'->0->>'id')::bigint;
  prove:=prove+1; if (j->'chi'->0->>'saldo')::int<>6667 or (j->'chi'->1->>'saldo')::int<>-4167 or (j->'chi'->2->>'saldo')::int<>-2500 then rosse:=array_append(rosse,'saldi'); end if;
  prove:=prove+1; begin perform public.cliente_condominio_pagato(i2,i1,4168,current_date); rosse:=array_append(rosse,'paga piu'' del debito'); exception when raise_exception then null; end;
  prove:=prove+1; begin perform public.cliente_condominio_pagato(i1,i2,100,current_date); rosse:=array_append(rosse,'paga al contrario'); exception when raise_exception then null; end;
  prove:=prove+1; if not public.cliente_condominio_pagato(i2,i1,4167,current_date) then rosse:=array_append(rosse,'pagato'); end if;
  prove:=prove+1; begin perform public.cliente_condominio_pagato(i2,i1,4167,current_date); rosse:=array_append(rosse,'pagato due volte'); exception when raise_exception then null; end;
  prove:=prove+1; begin perform public.cliente_condominio_salva('uguali',jsonb_build_array(jsonb_build_object('nome','Laura'),jsonb_build_object('id',i2,'nome','Marta'))); rosse:=array_append(rosse,'toglie chi ha spese'); exception when raise_exception then null; end;
  prove:=prove+1; if public.cliente_condominio_leggi()->>'dividi'<>'millesimi' then rosse:=array_append(rosse,'salvato a meta'''); end if;
  prove:=prove+1; begin perform 1 from public.cliente_condominio_mosse; rosse:=array_append(rosse,'tabella aperta'); exception when insufficient_privilege then null; end;
  prove:=prove+1; begin perform public._condominio_saldi(a); rosse:=array_append(rosse,'saldi di chiunque'); exception when insufficient_privilege then null; end;
  reset role;
  -- MARCO non tocca niente di Laura
  perform set_config('request.jwt.claims', json_build_object('sub',b,'role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', b::text, true);
  set local role authenticated;
  prove:=prove+1; if jsonb_array_length(public.cliente_condominio_leggi()->'mosse')<>0 then rosse:=array_append(rosse,'Marco vede Laura'); end if;
  perform public.cliente_condominio_salva('uguali','[{"nome":"Marco"},{"nome":"Anna"}]'); bi:=(public.cliente_condominio_leggi()->'chi'->0->>'id')::bigint;
  prove:=prove+1; if public.cliente_condominio_togli(m1) then rosse:=array_append(rosse,'Marco toglie'); end if;
  prove:=prove+1; if public.cliente_condominio_spesa(m1,'Rubata',current_date,100,bi,'io',jsonb_build_object(bi,100)) then rosse:=array_append(rosse,'Marco cambia'); end if;
  prove:=prove+1; begin perform public.cliente_condominio_spesa(null,'Mista',current_date,100,i1,'io',jsonb_build_object(bi,100)); rosse:=array_append(rosse,'pagante di Laura'); exception when raise_exception then null; end;
  prove:=prove+1; begin perform public.cliente_condominio_spesa(null,'Mista',current_date,100,bi,'io',jsonb_build_object(i1,100)); rosse:=array_append(rosse,'quota di Laura'); exception when raise_exception then null; end;
  prove:=prove+1; begin perform public.cliente_condominio_salva('uguali',jsonb_build_array(jsonb_build_object('nome','Marco'),jsonb_build_object('id',i2,'nome','Rubata'))); rosse:=array_append(rosse,'Marco rinomina Marta'); exception when raise_exception then null; end;
  reset role;
  -- chi non e' cliente, chi non e' entrato
  perform set_config('request.jwt.claims', json_build_object('sub',s,'role','authenticated')::text, true); perform set_config('request.jwt.claim.sub', s::text, true);
  set local role authenticated;
  prove:=prove+1; if public.cliente_condominio_salva('uguali','[{"nome":"A"},{"nome":"B"}]') then rosse:=array_append(rosse,'non cliente salva'); end if;
  reset role; set local role anon;
  prove:=prove+1; begin perform public.cliente_condominio_leggi(); rosse:=array_append(rosse,'anonimo legge'); exception when insufficient_privilege then null; end;
  reset role;
  delete from auth.users where id=a;
  prove:=prove+1; select count(*) into k from public.cliente_condominio_mosse where user_id=a; if k<>0 or exists(select 1 from public.cliente_condominio_chi where user_id=a) then rosse:=array_append(rosse,'righe rimaste'); end if;
  if array_length(rosse,1) is null then raise exception 'BANCO OK: % prove verdi (tutto annullato)', prove;
  else raise exception 'BANCO ROSSO: % (su % prove, tutto annullato)', array_to_string(rosse,' | '), prove; end if;
end $banco$;
