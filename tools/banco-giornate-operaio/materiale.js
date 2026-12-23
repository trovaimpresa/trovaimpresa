/* 23 dic 2026 — banco «MANCA MATERIALE»: 1) le righe (materiale-righe.js); 2) il server (manca, preso);
   3) l'app dell'operaio; 4) il gestionale del capo. Uso: CHROME=... node materiale.js [server]
   Il database: materiale.sql (Postgres in locale). */
const path=require("path"),R=path.join(__dirname,"../..");
let ok=0,ko=0;const v=(n,c,x)=>{if(c)ok++;else{ko++;console.log("❌",n,x===undefined?"":JSON.stringify(x).slice(0,600))}};
const U=n=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0");
function righe(){global.window={};require(R+"/js/materiale-righe.js");const f=window.materialeRighe;delete global.window;
 const p=(t,...r)=>v("righe: "+t,JSON.stringify(f(t))===JSON.stringify(r),f(t));
 p("10 sacchi di colla, 2 tubi di silicone","10 sacchi di colla","2 tubi di silicone");p("mi servono 10 sacchi di colla e 2 tubi di silicone.","10 sacchi di colla","2 tubi di silicone");
 p("3,5 m di tubo","3,5 m di tubo");p("viti da 4 e 5 mm","Viti da 4 e 5 mm");p("sabbia e cemento","Sabbia e cemento");p("- colla\n- stucco;  crocette da 2 mm\n\n","Colla","Stucco","Crocette da 2 mm");p("colla,silicone","Colla","Silicone");p(" , ; \n");p("manca il silicone","Il silicone");}
const CAPO=U(1),OPE=U(2),ALTRO=U(3),OP=U(12),OP2=U(13);let DB,PUSH,ORA;const DV=Date;
const FINTA=()=>{global.Date=class extends DV{constructor(...a){a.length?super(...a):super(DV.parse(ORA))}static now(){return DV.parse(ORA)}}};
const fa=ms=>new DV(DV.parse(ORA)-ms).toISOString();
function Q(t){let f=[],az="s",dati,uno=false,conta=false,a1=1e9;const T=()=>DB[t]=DB[t]||[];const q={
 select(_,o){if(o&&o.count)conta=true;return q},eq(k,x){f.push(r=>r[k]===x);return q},neq(k,x){f.push(r=>r[k]!==x);return q},is(k,x){f.push(r=>(r[k]??null)===x);return q},not(k,o,x){f.push(r=>(r[k]??null)!==x);return q},
 gte(k,x){f.push(r=>r[k]&&+new DV(r[k])>=+new DV(x));return q},lt(k,x){f.push(r=>+new DV(r[k])<+new DV(x));return q},limit(n){a1=n;return q},maybeSingle(){uno=true;return q},insert(d){az="i";dati=d;return q},delete(){az="d";return q},
 then(a,b){return Promise.resolve().then(()=>{const L=T().filter(r=>f.every(g=>g(r)));
  if(az==="i"){if(T().some(r=>r.chiave===dati.chiave))return{error:{code:"23505"}};T().push({creato_il:ORA,...dati});return{error:null}}
  if(az==="d"){DB[t]=T().filter(r=>!L.includes(r));return{error:null}}
  if(conta)return{count:L.length,error:null};return{data:uno?(L[0]||null):L.slice(0,a1),error:null}}).then(a,b)}};return q}
async function server(){FINTA();
 const finto={createClient:()=>({from:Q,auth:{getUser:async t=>[CAPO,OPE,ALTRO].includes(t)?{data:{user:{id:t}}}:{error:{message:"no"}}}})};
 const Mod=require("module"),vero=Mod._load;Mod._load=function(n,...a){if(n==="@supabase/supabase-js")return finto;if(/push-chiavi$/.test(n))return{chiavi:async()=>({}),manda:async(_,t,m)=>{PUSH.push([t.endpoint,m])}};return vero.call(this,n,...a)};
 process.env.SUPABASE_URL="x";process.env.SUPABASE_SERVICE_KEY="x";const F=require(R+"/netlify/functions/avviso-squadra.js");Mod._load=vero;
 const S=async(chi,tipo,id)=>{const r=await F.handler({httpMethod:"POST",headers:{authorization:"Bearer "+chi},body:JSON.stringify({tipo,id})});return{s:r.statusCode,...JSON.parse(r.body)}};
 let n=100;const C=o=>{const c={id:U(++n),user_id:CAPO,lavoro_id:U(50),testo:"10 sacchi di colla",urgente:false,chiesto_da:OPE,operatore_id:OP,arrivato_il:fa(1000),preso_il:null,eliminato_il:null,...o};DB.gest_materiale_manca.push(c);return c.id};
 const pulito=o=>{ORA=o||"2026-12-23T10:00:00Z";PUSH=[];DB={gest_materiale_manca:[],gest_avvisi_squadra:[],gest_membri:[{impresa_id:CAPO,membro_id:OPE,operatore_id:OP,stato:"attivo",permessi:{lavori:true}},{impresa_id:CAPO,membro_id:ALTRO,operatore_id:OP2,stato:"attivo",permessi:{lavori:true}}],
  gest_operatori:[{id:OP,nome:"Giovanni"}],gest_avvisi_sera:[{id:"a",user_id:CAPO,endpoint:"capo",squadra:true},{id:"b",user_id:OPE,endpoint:"ope",squadra:true}],gest_lavori:[{id:U(50),user_id:CAPO,descrizione:"Casa Rossi",eliminato_il:null}]}};
 let r,c;pulito();c=C();C({testo:"2 tubi di silicone"});r=await S(OPE,"manca",c);
 v("manca: al capo, un avviso con tutte le righe",r.mandati===1&&PUSH[0][0]==="capo"&&PUSH[0][1].titolo==="Giovanni: manca materiale"&&PUSH[0][1].testo==="10 sacchi di colla, 2 tubi di silicone\nCasa Rossi"&&PUSH[0][1].url==="/gestionale-app.html#materiale"&&!PUSH[0][1].muto,PUSH);
 await S(OPE,"manca",c);v("due volte: una",PUSH.length===1);
 await S(OPE,"manca",C({arrivato_il:fa(500)}));v("il secondo di fila e' muto",PUSH[1][1].muto===true);
 await S(OPE,"manca",C({arrivato_il:fa(200),urgente:true}));v("serve subito suona lo stesso",PUSH[2][1].titolo==="Giovanni: serve subito"&&!PUSH[2][1].muto,PUSH[2]);
 r=await S(ALTRO,"manca",c);v("non e' sua",r.s===403);r=await S(CAPO,"manca",c);v("il capo no",r.s===403);
 for(const[x,o]of[["vecchia",{arrivato_il:fa(9e6)}],["tolta",{eliminato_il:"x"}],["gia' presa",{preso_il:"x"}]]){pulito();await S(OPE,"manca",C(o));v("niente: "+x,!PUSH.length,PUSH)}
 pulito("2026-12-23T21:30:00Z");await S(OPE,"manca",C({urgente:true}));v("di notte muto",PUSH[0][1].muto);
 pulito();c=C({preso_il:fa(500)});await S(CAPO,"preso",c);v("preso: all'operaio",PUSH[0][0]==="ope"&&PUSH[0][1].titolo==="Il capo ha preso il materiale"&&PUSH[0][1].testo==="10 sacchi di colla"&&PUSH[0][1].url==="/gestionale-operatore.html?materiale=1"&&!PUSH[0][1].muto,PUSH);
 await S(CAPO,"preso",C({testo:"Silicone",preso_il:fa(100)}));v("di fila: muto e insieme",PUSH[1][1].muto&&PUSH[1][1].testo==="Silicone, 10 sacchi di colla"&&PUSH[1][1].tag===PUSH[0][1].tag,PUSH[1]);
 r=await S(OPE,"preso",c);v("preso lo dice solo il capo",r.s===403);
 pulito();await S(CAPO,"preso",C());await S(CAPO,"preso",C({chiesto_da:null,preso_il:fa(1)}));v("rimesso in lista, o scritto dal capo: niente",!PUSH.length);
 pulito();DB.gest_membri=[];await S(CAPO,"preso",C({preso_il:fa(1)}));v("non e' piu' in squadra: niente",!PUSH.length);
 global.Date=DV;}
async function browser(){const A=require("./attrezzo.js");await A.avvia();
 let RI=[],mandate=[],esito=null;const rp={gest_compiti_miei:()=>[{id:U(701),lavoro_id:U(60),testo:"Piastrelle",giorno:A.oggi(),stato:"iniziato",created_at:new Date().toISOString(),con:[],foto:0,descrizione:"Casa Rossi",dove:"Via Roma"}],
  gest_manca_mie:()=>RI,gest_manca_togli:a=>{const x=RI.find(r=>r.id===a._id);if(!x||x.preso_il)return false;RI=RI.filter(r=>r!==x);return true},
  gest_manca_manda:a=>{mandate.push(a);a._righe.forEach(r=>{if(!RI.some(x=>x.id===r.id))RI.unshift({id:r.id,testo:r.testo,urgente:a._urgente,created_at:a._quando,preso_il:null,cantiere:a._lavoro===U(60)?"Casa Rossi":"Lavoro 1"})});return a._righe.length}};
 const p=await A.apri({w:375,h:812,rpcs:rp});await p.evaluate(()=>{window.__s=[];window.avvSquadra.suona=async(a,b)=>{window.__s.push([a,b]);return 1}});
 await p.foto("materiale-casa");await p.click('[data-oh="manca"]');await p.waitForTimeout(700);
 v("titolo e cantiere di oggi gia' scelto",await p.t("#oh-tit-t")==="Manca materiale"&&await p.evaluate(()=>document.querySelector("#om-lav").selectedOptions[0].textContent)==="Casa Rossi");
 v("il microfono c'e'",!!await p.$(".dt-box #om-testo ~ .dt-mic, .dt-box:has(#om-testo) .dt-mic"));
 await p.click("#om-manda");await p.waitForTimeout(200);v("vuoto non manda",!mandate.length);
 await p.fill("#om-testo","mi servono 10 sacchi di colla e 2 tubi di silicone");await p.click("#om-urg");await p.click("#om-manda");await p.waitForTimeout(1500);
 v("mandato: 2 righe, cantiere, subito",mandate.length===1&&mandate[0]._righe.length===2&&mandate[0]._lavoro===U(60)&&mandate[0]._urgente===true&&mandate[0]._impresa===A.UID,mandate);
 v("suona una volta sola",(await p.evaluate(()=>window.__s)).join()==="manca,"+mandate[0]._righe[0].id);
 let t=await p.t("#om-lista");v("in elenco, senza «Da prendere»",/10 sacchi di colla Casa Rossi · \d+:\d\d · Serve subito/.test(t)&&/2 tubi di silicone/.test(t)&&!/Da prendere/.test(t),t);
 v("casella e «subito» puliti",await p.inputValue("#om-testo")===""&&!await p.evaluate(()=>document.querySelector("#om-urg").classList.contains("on")));
 await p.waitForTimeout(2500);await p.foto("materiale-operaio",1);
 v("niente esce di lato",await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));v("testi da 13 in su",await p.evaluate(()=>[...document.querySelectorAll("#op-p-manca *")].filter(e=>e.children.length===0&&e.textContent.trim()&&parseFloat(getComputedStyle(e).fontSize)*.88<13).length)===0);
 await p.click(".om-x");await p.waitForTimeout(300);await p.click(".tif-si");await p.waitForTimeout(600);v("toglie la sua",RI.length===1&&(await p.evaluate(()=>document.querySelectorAll(".om-r").length))===1);
 RI[0].preso_il=new Date().toISOString();await p.click(".om-x");await p.waitForTimeout(300);await p.click(".tif-si");await p.waitForTimeout(900);t=await p.t("#om-lista");v("gia' presa: non si toglie e si legge «Preso»",RI.length===1&&/Preso \d+:\d\d/.test(t)&&!await p.$(".om-x"),t);
 /* senza rete */
 const n0=mandate.length;p.S.rete=false;await p.fill("#om-testo","<img src=x onerror=alert(1)>");await p.click("#om-manda");await p.waitForTimeout(9000);t=await p.t("#om-lista");
 v("senza rete: tenuta, e il testo non diventa codice",/Parte quando torna la rete/.test(t)&&/<img src=x/.test(t)&&await p.evaluate(()=>JSON.parse(localStorage.getItem("op_materiale_coda_v1")).length)===1,t);
 p.S.rete=true;await p.evaluate(()=>window.dispatchEvent(new Event("online")));await p.waitForTimeout(3500);v("torna la rete: parte da sola, una volta, con l'ora vera",mandate.length===n0+1&&Date.now()-new Date(mandate[n0]._quando)>8000&&await p.evaluate(()=>localStorage.getItem("op_materiale_coda_v1"))===null&&!/Parte quando/.test(await p.t("#om-lista")),mandate);
 await p.goBack();await p.waitForTimeout(500);v("la freccia del telefono torna alla casa",await p.evaluate(()=>document.body.classList.contains("oh-casa")&&!document.querySelector("#op-p-manca").offsetWidth));
 await p.click('[data-oh="lavori"]');await p.waitForTimeout(500);v("in «Cantiere» il materiale non si vede",await p.evaluate(()=>!document.querySelector("#op-p-manca").offsetWidth&&!!document.querySelector("#op-lista").offsetWidth));
 v("operaio: nessun errore",!((await p.err())||[]).length,await p.err());await p.context().close();
 let q=await A.apri({w:375,h:812,rpcs:rp,q:"?materiale=1"});v("l'avviso apre la pagina",await q.t("#oh-tit-t")==="Manca materiale"&&/Preso/.test(await q.t("#om-lista")));await q.context().close();
 q=await A.apri({w:375,h:812,rpcs:rp,q:"?materiale=1",lento:900,attesa:9000});v("dall'avviso con la rete lenta: il cantiere c'e' lo stesso",await q.evaluate(()=>document.querySelector("#om-lav").selectedOptions[0].textContent)==="Casa Rossi");await q.context().close();
 q=await A.apri({rpcs:rp,perm:Object.assign({},A.TUTTI,{lavori:false,clienti:true})});v("senza «Lavori» il riquadro non c'e'",!await q.$('[data-oh="manca"]'));await q.context().close();
 /* capo */
 const mt=(n,o)=>({id:U(900+n),user_id:A.UID,lavoro_id:U(60),testo:"Cosa "+n,urgente:false,chiesto_da:OPE,operatore_id:A.OP,created_at:new Date(Date.now()-n*6e4).toISOString(),preso_il:null,eliminato_il:null,...o});
 for(const w of [1920,1440,375]){const db={gest_compiti:[],gest_membri:[],gest_foto:[],gest_operatori:[{id:A.OP,nome:"Giovanni",user_id:A.UID}],gest_lavori:[{id:U(60),user_id:A.UID,mestiere_id:"x",descrizione:"Casa Rossi",dove:"Via Roma 12",stato:"in_corso",created_at:"2026-12-01",eliminato_il:null}],
   gest_materiale_manca:[mt(1,{testo:"10 sacchi di colla",urgente:true}),mt(2,{testo:"2 tubi di silicone",urgente:true}),mt(3,{testo:"<b>Dischi</b> per la flex",created_at:new Date(Date.now()-864e5).toISOString()}),mt(4,{testo:"5 m di tubo da 40",lavoro_id:null,operatore_id:null,chiesto_da:null}),mt(5,{testo:"Crocette",preso_il:new Date().toISOString()})]};
  const c=await A.capo({w,db});db.gest_lavori[0].mestiere_id=await c.evaluate(()=>curMestiere());await c.evaluate(()=>{window.__s=[];window.avvSquadra.suona=async(a,b)=>{window.__s.push([a,b]);return 1}});
  /* il finto database del capo non sa «not is null» */
  await c.evaluate(()=>{const v=matrDisegna;window.matrDisegna=matrDisegna=function(){matrPresi=matrPresi.filter(r=>r.preso_il);matrCache=matrCache.filter(r=>!r.preso_il);v()}});
  await c.evaluate(()=>document.querySelector('nav.tabs button[data-tab="lavori"]').click());await c.waitForTimeout(1800);
  v(w+" 4 linguette, col numero",/^Lavori,Cantiere,Materiale \(\d\),Acconti/.test(await c.evaluate(()=>[...document.querySelectorAll("#lavori .st-ling button")].map(b=>(b.querySelector(".st-lung")||b).textContent).join())),await c.t("#lavori .st-ling"));
  v(w+" nel menu non c'e' una voce in piu'",await c.evaluate(()=>!document.querySelector("#tab-materiale").offsetWidth));
  await c.click('#lavori [data-st="materiale"]');await c.waitForTimeout(1500);let t=await c.t("#matr-list");
  v(w+" lista: ultime in cima, chi, dove, subito",/^10 sacchi di colla ?Serve subito ?Casa Rossi ?Giovanni · \d+:\d\d ?Preso ?2 tubi/.test(t)&&/<b>Dischi/.test(t)&&/ieri/.test(t)&&!/Crocette/.test(t),t);await c.foto("materiale-capo-"+w);
  await c.click('[data-action="preso-matr"]');await c.waitForTimeout(900);t=await c.t("#matr-list");
  v(w+" preso: esce dalla lista e suona",!!db.gest_materiale_manca[0].preso_il&&!/10 sacchi/.test(t)&&(await c.evaluate(()=>window.__s)).join()==="preso,"+U(901),t);
  await c.click('[data-action="vista-matr"][data-v="presi"]');t=await c.t("#matr-list");v(w+" presi",/10 sacchi/.test(t)&&/Crocette/.test(t)&&/Rimetti in lista/.test(t)&&!/Serve subito/.test(t),t);await c.foto("materiale-presi-"+w);
  await c.click('[data-action="indietro-matr"][data-id="'+U(901)+'"]');await c.waitForTimeout(900);v(w+" rimesso in lista",db.gest_materiale_manca[0].preso_il===null);
  await c.click('[data-action="vista-matr"][data-v="aperti"]');await c.click('#materiale [data-action="new-matr"]');await c.waitForTimeout(500);await c.click('[data-action="save-matr"]');await c.waitForTimeout(300);v(w+" vuoto non salva",!c.S.ins.length);
  await c.fill("#matr-testo","Guanti, 3 secchi");await c.selectOption("#matr-lav",U(60));await c.click('[data-action="urg-matr"]');await c.foto("materiale-nuovo-"+w);await c.click('[data-action="save-matr"]');await c.waitForTimeout(900);
  const n=(c.S.ins[0]||[0,[]])[1];v(w+" il capo aggiunge 2 righe",n.length===2&&n[0].testo==="Guanti"&&n[1].testo==="3 secchi"&&n[0].urgente&&n[0].lavoro_id===U(60)&&!n[0].operatore_id,n);
  await c.click('[data-action="apri-matr"][data-id="'+U(904)+'"]');await c.waitForTimeout(500);await c.fill("#matr-testo","6 m di tubo, da 40");await c.click('[data-action="save-matr"]');await c.waitForTimeout(900);v(w+" modifica",db.gest_materiale_manca.find(x=>x.id===U(904)).testo==="6 m di tubo, da 40");
  await c.click('[data-action="apri-matr"][data-id="'+U(904)+'"]');await c.waitForTimeout(500);await c.click('[data-action="del-matr"]');await c.waitForTimeout(400);await c.click(".tif-si");await c.waitForTimeout(900);v(w+" elimina: nel Cestino",!!db.gest_materiale_manca.find(x=>x.id===U(904)).eliminato_il,db.gest_materiale_manca);
  v(w+" niente esce di lato",await c.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));v(w+" capo: nessun errore",!((await c.err())||[]).length,await c.err());
  if(w===1440){await c.evaluate(()=>{ruoloUtente="professionista";stUnisci()});v("studio: niente «Materiale»",!/Materiale/.test(await c.evaluate(()=>[...document.querySelectorAll(".st-ling")].map(x=>x.textContent).join()))&&await c.evaluate(()=>!document.querySelector("#tab-materiale").offsetWidth))}
  await c.context().close();}
 await A.chiudi();}
(async()=>{righe();await server();if(process.argv[2]!=="server")await browser();console.log(ko?"⛔ "+ko+" rosse,":"✅",ok,"verdi");process.exit(ko?1:0)})().catch(e=>{console.error(e);process.exit(1)});
