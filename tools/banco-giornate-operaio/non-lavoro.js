/* 23 dic 2026 — banco «NON LAVORO»: 1) le parole dei giorni; 2) il server (avviso-squadra, le 19, la sera);
   3) l'app dell'operaio; 4) il gestionale del capo. Uso: CHROME=... node non-lavoro.js [server]
   Il database: non-lavoro.sql (Postgres in locale). */
const path=require("path"),R=path.join(__dirname,"../..");
let ok=0,ko=0;const v=(n,c,x)=>{if(c)ok++;else{ko++;console.log("❌",n,x===undefined?"":JSON.stringify(x).slice(0,700))}};
const U=n=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0");
const CAPO=U(1),OPE=U(2),ALTRO=U(3),OP=U(12),OP2=U(13);let DB,PUSH,ORA;const DV=Date;
const FINTA=()=>{global.Date=class extends DV{constructor(...a){a.length?super(...a):super(DV.parse(ORA))}static now(){return DV.parse(ORA)}}};
const fa=ms=>new DV(DV.parse(ORA)-ms).toISOString();
function Q(t){let f=[],az="s",dati,uno=false,conta=false;const T=()=>DB[t]=DB[t]||[];const q={
 select(_,o){if(o&&o.count)conta=true;return q},eq(k,x){f.push(r=>r[k]===x);return q},neq(k,x){f.push(r=>r[k]!==x);return q},is(k,x){f.push(r=>(r[k]??null)===x);return q},not(k,o,x){f.push(r=>(r[k]??null)!==x);return q},in(k,l){f.push(r=>l.includes(r[k]));return q},
 contains(k,l){f.push(r=>l.every(x=>(r[k]||[]).includes(x)));return q},gte(k,x){f.push(r=>r[k]&&+new DV(r[k])>=+new DV(x));return q},lte(k,x){f.push(r=>r[k]<=x);return q},lt(k,x){f.push(r=>+new DV(r[k])<+new DV(x));return q},or(){return q},limit(){return q},order(){return q},range(a){if(a)f.push(()=>false);return q},
 maybeSingle(){uno=true;return q},insert(d){az="i";dati=d;return q},update(d){az="u";dati=d;return q},delete(){az="d";return q},
 then(a,b){return Promise.resolve().then(()=>{const L=T().filter(r=>f.every(g=>g(r)));
  if(az==="i"){if(T().some(r=>r.chiave&&r.chiave===dati.chiave))return{error:{code:"23505"}};T().push({creato_il:ORA,...dati});return{error:null}}
  if(az==="u"){L.forEach(r=>Object.assign(r,dati));return{data:L,error:null}}
  if(az==="d"){DB[t]=T().filter(r=>!L.includes(r));return{error:null}}
  if(conta)return{count:L.length,error:null};return{data:uno?(L[0]||null):L,error:null}}).then(a,b)}};return q}
async function server(){FINTA();
 const finto={createClient:()=>({from:Q,auth:{getUser:async t=>[CAPO,OPE,ALTRO].includes(t)?{data:{user:{id:t}}}:{error:{message:"no"}}}})};
 const Mod=require("module"),vero=Mod._load;Mod._load=function(n,...a){if(n==="@supabase/supabase-js")return finto;if(n==="@netlify/functions")return{schedule:(_,f)=>f};if(/push-chiavi$/.test(n))return{chiavi:async()=>({}),manda:async(_,t,m)=>{PUSH.push([t.endpoint,m])}};return vero.call(this,n,...a)};
 process.env.SUPABASE_URL="x";process.env.SUPABASE_SERVICE_KEY="x";const F=require(R+"/netlify/functions/avviso-squadra.js"),D=require(R+"/netlify/functions/avviso-domani.js"),SE=require(R+"/netlify/functions/avviso-sera-giro.js");Mod._load=vero;
 const S=async(chi,tipo,id)=>{const r=await F.handler({httpMethod:"POST",headers:{authorization:"Bearer "+chi},body:JSON.stringify({tipo,id})});return{s:r.statusCode,...JSON.parse(r.body)}};
 let n=100;const C=o=>{const c={id:U(++n),user_id:CAPO,operatore_id:OP,membro_id:OPE,tipo:"ferie",giorni:["2026-12-28","2026-12-29","2026-12-30"],mezza:false,stato:"attesa",motivo:null,arrivato_il:fa(1000),risposto_il:null,...o};DB.gest_non_lavoro.push(c);return c.id};
 const pulito=o=>{ORA=o||"2026-12-23T10:00:00Z";PUSH=[];DB={gest_non_lavoro:[],gest_avvisi_squadra:[],imprese:[{user_id:CAPO,tipo:"impresa"}],gest_membri:[{impresa_id:CAPO,membro_id:OPE,operatore_id:OP,stato:"attivo",permessi:{lavori:true}},{impresa_id:CAPO,membro_id:ALTRO,operatore_id:OP2,stato:"attivo",permessi:{lavori:true}}],
  gest_operatori:[{id:OP,nome:"Luis"}],gest_avvisi_sera:[{id:"a",user_id:CAPO,endpoint:"capo",squadra:true},{id:"b",user_id:OPE,endpoint:"ope",squadra:true}],gest_lavori:[{id:U(50),user_id:CAPO,descrizione:"Casa Rossi",stato:"in_corso",eliminato_il:null}],gest_compiti:[]}};
 let r,c;pulito();c=C();r=await S(OPE,"non_lavoro",c);
 v("ferie: al capo",r.mandati===1&&PUSH[0][0]==="capo"&&PUSH[0][1].titolo==="Luis chiede ferie"&&PUSH[0][1].testo==="lun 28 dicembre – mer 30 dicembre"&&PUSH[0][1].url==="/gestionale-app.html#giornate"&&!PUSH[0][1].muto,PUSH);
 await S(OPE,"non_lavoro",c);v("due volte: una",PUSH.length===1);
 await S(OPE,"non_lavoro",C({tipo:"malattia",giorni:["2026-12-24"]}));v("malattia",PUSH[1][1].titolo==="Luis è in malattia"&&PUSH[1][1].testo==="gio 24 dicembre",PUSH[1]);
 await S(OPE,"non_lavoro",C({tipo:"permesso",mezza:true,giorni:["2026-12-24"]}));v("permesso mezza",PUSH[2][1].titolo==="Luis chiede un permesso"&&PUSH[2][1].testo==="gio 24 dicembre · mezza giornata",PUSH[2]);
 r=await S(ALTRO,"non_lavoro",c);v("non e' sua",r.s===403);r=await S(CAPO,"non_lavoro",c);v("il capo no",r.s===403);
 for(const[x,o]of[["vecchia",{arrivato_il:fa(9e6)}],["gia' risposta",{stato:"si"}]]){pulito();await S(OPE,"non_lavoro",C(o));v("niente: "+x,!PUSH.length,PUSH)}
 pulito("2026-12-23T21:30:00Z");await S(OPE,"non_lavoro",C());v("di notte muto",PUSH[0][1].muto===true);
 pulito();c=C({stato:"si",risposto_il:fa(500)});await S(CAPO,"non_lavoro_esito",c);v("si': all'operaio",PUSH[0][0]==="ope"&&PUSH[0][1].titolo==="Il capo ha detto sì"&&/^Ferie · lun 28/.test(PUSH[0][1].testo)&&PUSH[0][1].url==="/gestionale-operatore.html?nonlavoro=1",PUSH);
 await S(CAPO,"non_lavoro_esito",C({stato:"no",motivo:"C'è il getto",risposto_il:fa(1)}));v("no col perche'",PUSH[1][1].titolo==="Il capo ha detto no"&&PUSH[1][1].testo.startsWith("«C'è il getto»\nFerie"),PUSH[1]);
 await S(CAPO,"non_lavoro_esito",C({tipo:"malattia",stato:"si",giorni:["2026-12-24"],risposto_il:fa(1)}));v("ha visto",PUSH[2][1].titolo==="Il capo ha visto",PUSH[2]);
 r=await S(OPE,"non_lavoro_esito",c);v("la risposta la dice solo il capo",r.s===403);
 pulito();await S(CAPO,"non_lavoro_esito",C());DB.gest_membri=[];await S(CAPO,"non_lavoro_esito",C({stato:"si",risposto_il:fa(1)}));v("senza risposta, o fuori squadra: niente",!PUSH.length);
 pulito();DB.imprese[0].tipo="professionista";await S(CAPO,"non_lavoro_esito",C({stato:"si",risposto_il:fa(1)}));v("studio: il titolare",PUSH[0][1].titolo==="Il titolare ha detto sì");
 /* le 19: chi domani non lavora non riceve il lavoro */
 const dom=async o=>{pulito("2026-12-23T18:05:00Z");DB.gest_compiti=[{id:U(70),user_id:CAPO,lavoro_id:U(50),testo:"Fughe",persone:[OP],giorno:"2026-12-24",stato:"da_fare",eliminato_il:null}];if(o)C({giorni:["2026-12-24"],...o});await D.handler({});return PUSH.length};
 v("19: normale suona",await dom()===1);v("19: ferie col si' no",await dom({stato:"si"})===0);v("19: malattia subito no",await dom({tipo:"malattia"})===0);v("19: ferie in attesa suona",await dom({})===1);v("19: mezza suona",await dom({tipo:"permesso",mezza:true,stato:"si"})===1);
 /* la sera */
 const sera=async o=>{pulito("2026-12-23T19:05:00Z");DB.gest_avvisi_sera=[{id:"b",user_id:OPE,endpoint:"ope",pagina:"operaio",attivo:true,sera:true,ora:"20:00",ultimo_giorno:null}];if(o)C({giorni:["2026-12-23"],...o});const x=await SE.handler({});return /"?saltati"?\W+1/.test(JSON.stringify(x))?0:/"?suonati"?\W+1/.test(JSON.stringify(x))||PUSH.length?1:JSON.stringify(x)};
 let q=[await sera(),await sera({}),await sera({tipo:"malattia"}),await sera({stato:"no"}),await sera({tipo:"permesso",mezza:true,stato:"si"})];v("sera: suona; ferie e malattia no; col «no» e a mezza si'",q.join()==="1,0,0,1,1",q);
 global.Date=DV;}
async function browser(){const A=require("./attrezzo.js");await A.avvia();
 const g=n=>{const d=new Date();d.setHours(12);d.setDate(d.getDate()+n);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
 let RI=[],M=[],err=null;const rp={gest_nonlav_mie:()=>RI,gest_nonlav_togli:a=>{const x=RI.find(r=>r.id===a._id);if(!x||x.stato!=="attesa")return false;RI=RI.filter(r=>r!==x);return true},
  gest_nonlav_manda:a=>{M.push(a);if(!RI.some(r=>r.id===a._id))RI.unshift({id:a._id,tipo:a._tipo,giorni:a._giorni,mezza:a._mezza,stato:"attesa",motivo:null,created_at:a._quando});return true}};
 const apri=async o=>{const p=await A.apri(Object.assign({w:375,h:812,rpcs:rp},o));await p.evaluate(()=>{window.__s=[];window.avvSquadra.suona=async(a,b)=>{window.__s.push([a,b]);return 1}});return p};
 let p=await apri();
 /* le parole dei giorni */
 const per=l=>p.evaluate(l=>tiCal.periodo(l),l);for(const[a,b]of[[["2026-12-24"],"gio 24 dicembre"],[["2026-12-30","2026-12-28","2026-12-29"],"lun 28 – mer 30 dicembre"],[["2026-12-30","2026-12-31","2027-01-01"],"mer 30 dicembre – ven 1 gennaio"],[["2026-12-21","2026-12-23"],"lun 21, mer 23 dicembre"],[["2026-12-21","2027-01-04"],"lun 21 dicembre, lun 4 gennaio"],[[],""]]){const x=await per(a);v("parole: "+b,x===b,x)}
 await p.foto("nl-casa");v("9 riquadri, 3 per fila",await p.evaluate(()=>[...document.querySelectorAll("#oh-grid .oh-t b")].map(b=>b.textContent.replace(/\d+$/,"")).join())==="Le mie giornate,Cantiere,Mezzi,Manca materiale,Spese e bolle,Chat col capo,Foto,Non lavoro,Altro",await p.t("#oh-grid"));
 await p.click('[data-oh="nonlav"]');await p.waitForTimeout(700);v("titolo, e niente scelto",await p.t("#oh-tit-t")==="Non lavoro"&&!await p.$(".nl-t .on")&&!await p.$("#nl-form .scelto"));
 const tocca=async d=>{while(await p.evaluate(()=>document.querySelector("#nl-form [data-tical]").dataset.tical.slice(0,7))<d.slice(0,7))await p.click('[data-tical-nav="1"]');await p.click('#nl-form [data-tical="'+d+'"]')};
 await p.click('[data-nl="manda"]');v("senza motivo non manda",!M.length&&/Tocca ferie/.test(await p.t(".nl-err")));await p.click('[data-v="ferie"]');await p.click('[data-nl="manda"]');v("senza giorni non manda",!M.length&&/almeno un giorno/.test(await p.t(".nl-err")));
 v("mezza solo col permesso",!await p.$(".nl-m"));
 await tocca(g(1));await tocca(g(2));await tocca(g(2));v("un giorno si puo' togliere",(await p.$$("#nl-form .scelto")).length<=1);await tocca(g(2));await p.foto("nl-ferie",1);
 await p.click('[data-nl="manda"]');await p.waitForTimeout(1500);v("mandata",M.length===1&&M[0]._tipo==="ferie"&&M[0]._giorni.join()===[g(1),g(2)].join()&&M[0]._impresa===A.UID&&M[0]._mezza===false,M);
 v("suona una volta",(await p.evaluate(()=>window.__s)).join()==="non_lavoro,"+M[0]._id);v("NON e' una giornata",!p.S.ins.some(x=>/giornate_proposte|gest_ore/.test(x[0])));
 let t=await p.t("#nl-ele");v("in elenco aspetta",/Ferie .*Aspetta il capo/.test(t),t);await p.waitForTimeout(2600);
 /* giorno gia' preso */
 while(await p.evaluate(()=>document.querySelector("#nl-form [data-tical]").dataset.tical.slice(0,7))<g(1).slice(0,7))await p.click('[data-tical-nav="1"]');
 const dis=d=>p.evaluate(d=>document.querySelector('#nl-form [data-tical="'+d+'"]').disabled,d);await p.click('[data-v="permesso"]');v("preso: chiuso per il permesso",await dis(g(1)));await p.click('[data-v="malattia"]');v("aperto per la malattia",!await dis(g(1)));
 await p.click('[data-v="permesso"]');await tocca(g(4));await p.click('[data-nl="mezza"]');await p.foto("nl-permesso",1);v("niente esce di lato",await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&![...document.querySelectorAll("#op-p-nonlav *")].some(e=>e.getBoundingClientRect().right>innerWidth)));
 v("testi da 13 in su",await p.evaluate(()=>[...document.querySelectorAll("#op-p-nonlav *")].filter(e=>e.children.length===0&&e.textContent.trim()&&parseFloat(getComputedStyle(e).fontSize)*.88<12.3).map(e=>e.outerHTML)).then(x=>!x.length));
 await p.click('[data-v="ferie"]');await p.click('[data-v="permesso"]');v("cambiando motivo la mezza si toglie",await p.evaluate(()=>document.querySelector('[data-nl="intero"]').classList.contains("on")));await p.click('[data-nl="mezza"]');await p.click('[data-nl="manda"]');await p.waitForTimeout(1500);v("permesso mezza mandato",M[1]._tipo==="permesso"&&M[1]._mezza===true&&/mezza giornata/.test(await p.t("#nl-ele")),M[1]);
 await p.waitForTimeout(2600);await p.click(".nl-x");await p.waitForTimeout(300);await p.click(".tif-si");await p.waitForTimeout(500);v("toglie la sua",RI.length===1);
 /* il capo risponde intanto */
 RI[0].stato="no";RI[0].motivo='C\'è <b>il getto</b>';await p.click(".nl-x");await p.waitForTimeout(300);await p.click(".tif-si");await p.waitForTimeout(900);t=await p.t("#nl-ele");v("gia' risposta: non si toglie, col perche'",RI.length===1&&/No Il capo: «C'è <b>il getto<\/b>»/.test(t)&&!await p.$(".nl-x"),t);
 v("dopo il no il giorno e' libero",!await dis(g(1)));
 /* senza rete */
 const n0=M.length;p.S.rete=false;await p.click('[data-v="malattia"]');await tocca(g(1));await p.click('[data-nl="manda"]');await p.waitForTimeout(8000);t=await p.t("#nl-ele");v("senza rete: tenuta",/Malattia .*Parte quando torna la rete/.test(t)&&M.length===n0,t);
 p.S.rete=true;await p.evaluate(()=>window.dispatchEvent(new Event("online")));await p.waitForTimeout(3500);v("torna la rete: parte una volta, con l'ora vera",M.length===n0+1&&Date.now()-new Date(M[n0]._quando)>7000&&await p.evaluate(()=>localStorage.getItem("op_nonlav_coda_v1"))===null,M);
 RI[0].stato="si";await p.goBack();await p.waitForTimeout(400);v("la freccia torna alla casa",await p.evaluate(()=>document.body.classList.contains("oh-casa")));await p.click('[data-oh="nonlav"]');await p.waitForTimeout(900);v("malattia: il capo ha visto",/Malattia .*Il capo ha visto/.test(await p.t("#nl-ele")));await p.foto("nl-risposte",1);
 await p.goBack();await p.waitForTimeout(300);await p.click('[data-oh="lavori"]');await p.waitForTimeout(500);v("in «Cantiere» non si vede",await p.evaluate(()=>!document.querySelector("#op-p-nonlav").offsetWidth));
 v("operaio: nessun errore",!((await p.err())||[]).length,await p.err());await p.context().close();
 /* il server dice no */
 RI=[];p=await apri({rpcs:Object.assign({},rp)});await p.evaluate(()=>{const v=sb.rpc.bind(sb);sb.rpc=(f,a)=>f==="gest_nonlav_manda"?Promise.resolve({error:{message:"In quei giorni c'è già una richiesta."}}):v(f,a)});await p.click('[data-oh="nonlav"]');await p.click('[data-v="ferie"]');await tocca(g(1));await p.click('[data-nl="manda"]');await p.waitForTimeout(900);v("errore: si legge e i giorni restano",/già una richiesta\.$/.test(await p.t(".nl-err"))&&(await p.$$("#nl-form .scelto")).length===1,await p.t(".nl-err"));await p.context().close();
 /* «Come ieri» */
 const ieri={db:{gest_giornate_proposte:[{id:"g1",user_id:A.UID,membro_id:A.UID,operatore_id:A.OP,data:g(-1),dove:"Casa Rossi",cosa:"Tetto",stato:"da_vedere",extra:{}}]}};
 for(const[n,r,si]of[["normale",[],true],["oggi in ferie",[{tipo:"ferie",stato:"attesa",mezza:false}],false],["oggi, il capo ha detto no",[{tipo:"ferie",stato:"no",mezza:false}],true],["oggi mezza",[{tipo:"permesso",stato:"si",mezza:true}],true]]){RI=r.map((x,i)=>Object.assign({id:U(800+i),giorni:[g(0)],created_at:new Date().toISOString()},x));p=await apri(Object.assign({attesa:6500},ieri));v("«Come ieri» "+n,!!await p.$("#ci-btn")===si);await p.context().close()}
 RI=[{id:U(801),tipo:"ferie",giorni:[g(-1)],mezza:false,stato:"si",created_at:new Date().toISOString()}];p=await apri({attesa:6500,db:{gest_giornate_proposte:[Object.assign({},ieri.db.gest_giornate_proposte[0],{data:g(-2)})]}});t=await p.t("#ci-btn");v("ieri in ferie: ripropone il giorno prima, non le ferie",/Casa Rossi/.test(t)&&!/Come ieri|Ferie/.test(t),t);v("«Le mie giornate» non le conta",/^0 giorni|giornate/.test(await p.t("#mie-giornate .mg-tot b")||"0 giorni"));await p.context().close();
 for(const l of[0,900]){p=await apri({q:"?nonlavoro=1",lento:l,attesa:l?10000:4500});v("l'avviso apre la pagina"+(l?", rete lenta":""),await p.t("#oh-tit-t")==="Non lavoro"&&/Ferie/.test(await p.t("#nl-ele")),await p.t("#op-p-nonlav"));await p.context().close()}
 /* capo */
 const nl=(n,o)=>({id:U(900+n),user_id:A.UID,operatore_id:A.OP,membro_id:OPE,tipo:"ferie",giorni:[g(5),g(6)],mezza:false,stato:"attesa",motivo:null,created_at:new Date(Date.now()-n*6e4).toISOString(),risposto_il:null,...o});
 for(const w of[1920,1440,375]){const db={gest_giornate_proposte:[],gest_ore:[],gest_rapportini:[],gest_spese:[],gest_foto:[],gest_timbrature:[],gest_compiti:[],gest_membri:[{impresa_id:A.UID,membro_id:OPE,operatore_id:A.OP,stato:"attivo"},{impresa_id:A.UID,membro_id:ALTRO,operatore_id:OP2,stato:"attivo"}],gest_operatori:[{id:A.OP,nome:"Luis <b>",user_id:A.UID,eliminato_il:null},{id:OP2,nome:"Bruno",user_id:A.UID,eliminato_il:null}],
   gest_lavori:[{id:U(60),user_id:A.UID,mestiere_id:"x",descrizione:"Casa Rossi",dove:"Via Roma 12",stato:"in_corso",created_at:"2026-12-01",eliminato_il:null}],
   gest_non_lavoro:[nl(1),nl(2,{tipo:"malattia",giorni:[g(1)]}),nl(3,{tipo:"permesso",mezza:true,stato:"si",operatore_id:OP2,giorni:[g(1)]}),nl(4,{stato:"no"})]};
  const c=await A.capo({w,db});db.gest_lavori[0].mestiere_id=await c.evaluate(()=>curMestiere());await c.evaluate(()=>{window.__s=[];window.avvSquadra.suona=async(a,b)=>{window.__s.push([a,b]);return 1}});
  await c.evaluate(()=>document.getElementById("tab-giornate").click());await c.waitForTimeout(2500);let t=await c.t("#nlv-risp");
  v(w+" da rispondere",/^Non lavorano: rispondi \(2\) Luis <b> · Ferie .*2 giorni Sì No Luis <b> · Malattia .* Ho visto$/.test(t),t);v(w+" il numero nel menu",await c.t("#tab-giornate .gior-cnt")==="2");
  t=await c.t("#nlv-ele");v(w+" elenco: solo i si'",/^Chi non lavora Bruno · Permesso, mezza giornata .* togli$/.test(t),t);v(w+" niente ore ne' giorni contati",!await c.$("#giornate .gt"));
  await c.evaluate(()=>document.querySelector("#nlv-risp").scrollIntoView({block:"center"}));await c.foto("nl-capo-"+w);
  await c.click('[data-nlv="no"]');await c.waitForTimeout(400);await c.click(".tif-no");await c.waitForTimeout(300);v(w+" Annulla non risponde",db.gest_non_lavoro[0].stato==="attesa");
  await c.click('[data-nlv="no"]');await c.waitForTimeout(400);await c.fill("#tif-box textarea","C'è il getto");await c.foto("nl-no-"+w);await c.click(".tif-si");await c.waitForTimeout(1800);
  v(w+" no col perche', e suona",db.gest_non_lavoro[0].stato==="no"&&db.gest_non_lavoro[0].motivo==="C'è il getto"&&(await c.evaluate(()=>window.__s)).join()==="non_lavoro_esito,"+U(901),db.gest_non_lavoro[0]);
  await c.click('[data-nlv="si"]');await c.waitForTimeout(1800);v(w+" ho visto",db.gest_non_lavoro[1].stato==="si"&&!!db.gest_non_lavoro[1].risposto_il&&!await c.$("#nlv-risp")&&!await c.$("#tab-giornate .gior-cnt"));
  t=await c.t("#nlv-ele");v(w+" in cima l'ultima",/^Chi non lavora Luis <b> · Malattia/.test(t),t);await c.evaluate(()=>document.querySelector("#nlv-ele").scrollIntoView({block:"center"}));await c.foto("nl-elenco-"+w);
  v(w+" niente esce di lato",await c.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await c.evaluate(()=>document.querySelector('nav.tabs button[data-tab="lavori"]').click());await c.waitForTimeout(1200);await c.evaluate(()=>document.querySelector('#lavori [data-st="cantiere"]').click());await c.waitForTimeout(1500);
  await c.evaluate(()=>{cantrCache=[{id:"k",lavoro_id:cantrLav[0].id,testo:"Fughe",giorno:_cantrG(0),stato:"da_fare",persone:[],created_at:"2026-12-01"}];cantrVista="domani";cantrDisegna()});t=await c.t("#cantr-list");
  v(w+" Domani: chi manca, e la mezza resta fra i liberi",/Non lavorano domani: .*Luis <b> \(Malattia\)/.test(t)&&/Bruno \(Permesso, mezza giornata\)/.test(t)&&/Senza lavoro domani: Bruno( |$)/.test(t),t);await c.foto("nl-domani-"+w);
  await c.evaluate(()=>document.getElementById("tab-giornate").click());await c.waitForTimeout(2000);const n=[];await c.route("**/rest/v1/gest_non_lavoro**",r=>{if(r.request().method()==="DELETE"){n.push(r.request().url());db.gest_non_lavoro=db.gest_non_lavoro.filter(x=>!r.request().url().includes(x.id));return r.fulfill({status:200,headers:{"access-control-allow-origin":"*"},contentType:"application/json",body:'[{"id":"x"}]'})}return r.fallback()});
  await c.click('[data-nlv="togli"]');await c.waitForTimeout(400);await c.click(".tif-si");await c.waitForTimeout(1800);v(w+" togli cancella davvero",n.length===1&&n[0].includes(U(902))&&!c.S.upd.some(x=>x[1].eliminato_il),[n,c.S.upd]);
  v(w+" capo: nessun errore",!((await c.err())||[]).length,await c.err());await c.context().close();}
 await A.chiudi();}
(async()=>{await server();if(process.argv[2]!=="server")await browser();console.log(ko?"⛔ "+ko+" rosse,":"✅",ok,"verdi");process.exit(ko?1:0)})().catch(e=>{console.error(e);process.exit(1)});
