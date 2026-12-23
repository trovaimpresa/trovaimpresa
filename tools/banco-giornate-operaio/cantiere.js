/* 23 dic 2026 — banco «CANTIERE»: 1) i server (avviso-squadra: compito, compito_fatto; avviso-domani);
   2) l'app dell'operaio; 3) il gestionale del capo. Uso: CHROME=... node cantiere.js [server] */
const path=require("path"),R=path.join(__dirname,"../..");
let ok=0,ko=0;const v=(n,c,x)=>{if(c)ok++;else{ko++;console.log("❌",n,x===undefined?"":JSON.stringify(x).slice(0,600))}};
const U=n=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0");
const CAPO=U(1),OPE=U(2),ALTRO=U(3),OP=U(12),OP2=U(13),OP3=U(14);
let DB,PUSH,ORA;const DV=Date,VERA=()=>{global.Date=DV};
const FINTA=()=>{global.Date=class extends DV{constructor(...a){a.length?super(...a):super(DV.parse(ORA))}static now(){return DV.parse(ORA)}}};
const fa=ms=>new DV(DV.parse(ORA)-ms).toISOString();
function Q(t){let f=[],az="s",dati,uno=false,conta=false,a0=0,a1=1e9;const T=()=>DB[t]=DB[t]||[];const q={
 select(_,o){if(o&&o.count)conta=true;return q},eq(k,x){f.push(r=>r[k]===x);return q},neq(k,x){f.push(r=>r[k]!==x);return q},is(k,x){f.push(r=>(r[k]??null)===x);return q},not(k,o,x){f.push(r=>(r[k]??null)!==x);return q},in(k,l){f.push(r=>l.includes(r[k]));return q},
 contains(k,l){f.push(r=>l.every(x=>(r[k]||[]).includes(x)));return q},gte(k,x){f.push(r=>+new DV(r[k])>=+new DV(x));return q},lt(k,x){f.push(r=>+new DV(r[k])<+new DV(x));return q},order(){return q},range(a,b){a0=a;a1=b+1;return q},limit(n){a1=n;return q},
 maybeSingle(){uno=true;return q},insert(d){az="i";dati=d;return q},delete(){az="d";return q},
 then(a,b){return Promise.resolve().then(()=>{const L=T().filter(r=>f.every(g=>g(r)));
  if(az==="i"){if(T().some(r=>r.chiave===dati.chiave))return{error:{code:"23505"}};T().push({creato_il:ORA,...dati});return{data:[dati],error:null}}
  if(az==="d"){DB[t]=T().filter(r=>!L.includes(r));return{data:L,error:null}}
  if(conta)return{count:L.length,error:null};return{data:uno?(L[0]||null):L.slice(a0,a1),error:null}}).then(a,b)}};return q}
async function server(){FINTA();
 const finto={createClient:()=>({from:Q,auth:{getUser:async t=>[CAPO,OPE,ALTRO].includes(t)?{data:{user:{id:t}}}:{error:{message:"no"}}}})};
 const Mod=require("module"),vero=Mod._load;Mod._load=function(n,...a){if(n==="@supabase/supabase-js")return finto;if(n==="@netlify/functions")return{schedule:(_,h)=>h};if(/push-chiavi$/.test(n))return{chiavi:async()=>({}),manda:async(_,t,m)=>{PUSH.push([t.endpoint,m])}};return vero.call(this,n,...a)};
 process.env.SUPABASE_URL="x";process.env.SUPABASE_SERVICE_KEY="x";
 const F=require(R+"/netlify/functions/avviso-squadra.js"),D=require(R+"/netlify/functions/avviso-domani.js");Mod._load=vero;
 const S=async(chi,tipo,id)=>{const r=await F.handler({httpMethod:"POST",headers:{authorization:"Bearer "+chi},body:JSON.stringify({tipo,id})});return{s:r.statusCode,...JSON.parse(r.body)}};
 let n=100;const C=o=>{const c={id:U(++n),user_id:CAPO,lavoro_id:U(50),testo:"Fugare le piastrelle",giorno:"2026-12-24",persone:[OP],stato:"da_fare",created_at:fa(1000),modificato_il:fa(1000),segnato_il:null,iniziato_da:null,finito_da:null,eliminato_il:null,...o};DB.gest_compiti.push(c);return c.id};
 const pulito=o=>{ORA=o||"2026-12-23T10:00:00Z";PUSH=[];DB={gest_compiti:[],gest_avvisi_squadra:[],imprese:[{user_id:CAPO,tipo:"impresa"}],
  gest_membri:[{impresa_id:CAPO,membro_id:OPE,operatore_id:OP,stato:"attivo",permessi:{lavori:true}},{impresa_id:CAPO,membro_id:ALTRO,operatore_id:OP2,stato:"attivo",permessi:{lavori:true}},{impresa_id:CAPO,membro_id:U(9),operatore_id:OP3,stato:"attivo",permessi:{lavori:false,foto:true}}],
  gest_operatori:[{id:OP,nome:"Giovanni"},{id:OP2,nome:"Luis"}],gest_avvisi_sera:[{id:"a",user_id:CAPO,endpoint:"capo",squadra:true},{id:"b",user_id:OPE,endpoint:"ope",squadra:true},{id:"c",user_id:ALTRO,endpoint:"luis",squadra:true},{id:"d",user_id:U(9),endpoint:"tre",squadra:true}],
  gest_lavori:[{id:U(50),user_id:CAPO,operatore_id:null,descrizione:"Casa Rossi",dove:"Via Roma 12",stato:"da_fare",data_prevista:null,eliminato_il:null}]}};
 let r,c;
 pulito();c=C({persone:[OP,OP2,OP3]});r=await S(CAPO,"compito",c);v("va alle persone scelte (chi non vede i Lavori no)",r.mandati===2&&PUSH.map(p=>p[0]).join()==="ope,luis",PUSH);
 v("testo e link",PUSH[0][1].titolo==="Nuovo lavoro dal capo"&&PUSH[0][1].testo==="Domani · Casa Rossi\nFugare le piastrelle"&&PUSH[0][1].url==="/gestionale-operatore.html?cantiere="+c&&!PUSH[0][1].muto,PUSH[0]);
 r=await S(CAPO,"compito",c);v("due volte: una",r.mandati===0);
 await S(CAPO,"compito",C());v("il secondo di fila e' muto",PUSH[2][1].muto===true);
 r=await S(OPE,"compito",c);v("l'operaio non puo'",r.s===403);
 pulito();r=await S(CAPO,"compito",C({created_at:fa(9e7),giorno:"2026-12-23"}));v("cambiato",PUSH[0][1].titolo==="Il capo ha cambiato un lavoro"&&/^Oggi/.test(PUSH[0][1].testo),PUSH);
 for(const[x,o]of[["finito",{stato:"finito"}],["nel cestino",{eliminato_il:ORA}],["modifica vecchia",{modificato_il:fa(9e6)}],["nessuno",{persone:[]}]]){pulito();r=await S(CAPO,"compito",C(o));v("niente: "+x,r.mandati===0&&!PUSH.length,PUSH)}
 pulito();DB.gest_lavori[0].eliminato_il=ORA;r=await S(CAPO,"compito",C());v("cantiere nel cestino: niente",!PUSH.length);
 pulito("2026-12-23T21:30:00Z");await S(CAPO,"compito",C());v("di notte muto",PUSH[0][1].muto);
 pulito();DB.imprese[0].tipo="professionista";await S(CAPO,"compito",C());v("studio",PUSH[0][1].titolo==="Nuova cosa da fare dal titolare");
 pulito();r=await S(OPE,"compito_fatto",C({stato:"iniziato",iniziato_da:OP,segnato_il:fa(500)}));v("iniziato: al capo, muto",PUSH[0][0]==="capo"&&PUSH[0][1].titolo==="Giovanni ha iniziato"&&PUSH[0][1].muto&&PUSH[0][1].url==="/gestionale-app.html#cantiere",PUSH);
 pulito();c=C({stato:"finito",finito_da:OP,segnato_il:fa(500)});await S(OPE,"compito_fatto",c);v("finito: suona",PUSH[0][1].titolo==="Giovanni ha finito"&&!PUSH[0][1].muto&&PUSH[0][1].testo==="Fugare le piastrelle\nCasa Rossi",PUSH);
 await S(OPE,"compito_fatto",C({stato:"finito",finito_da:OP,segnato_il:fa(100)}));v("il secondo finito di fila e' muto",PUSH[1][1].muto);
 r=await S(ALTRO,"compito_fatto",c);v("segnato da un altro: niente",r.mandati===0);r=await S(CAPO,"compito_fatto",c);v("il capo non e' in squadra",r.s===403);
 const G=o=>D._prova.giro(finto.createClient(),new Date());
 pulito("2026-12-23T18:05:00Z");C({persone:[OP,OP2]});C({testo:"Battiscopa"});C({giorno:"2026-12-25"});C({stato:"finito",testo:"NO"});r=await G();
 v("domani: un avviso a testa",r.mandati===2&&PUSH.length===2,[r,PUSH]);const g=PUSH.find(p=>p[0]==="ope")[1];v("domani: testo",g.titolo==="Domani: Casa Rossi"&&g.testo==="Fugare le piastrelle\nBattiscopa"&&g.url.endsWith("?cantiere=domani"),g);
 r=await G();v("domani: una volta sola",PUSH.length===2);
 pulito("2026-12-23T17:05:00Z");C();r=await G();v("alle 18 italiane non parte",r.saltato&&!PUSH.length);
 pulito("2026-07-10T17:05:00Z");C({giorno:"2026-07-11"});r=await G();v("d'estate parte alle 17 UTC",PUSH.length===1,r);
 pulito("2026-12-23T18:05:00Z");Object.assign(DB.gest_lavori[0],{operatore_id:OP,data_prevista:"2026-12-24"});await G();v("lavoro alla vecchia maniera",PUSH.length===1&&PUSH[0][1].titolo==="Domani: Casa Rossi",PUSH);
 pulito("2026-12-23T18:05:00Z");DB.gest_lavori[0].eliminato_il=ORA;C();await G();v("domani: cantiere nel cestino niente",!PUSH.length);
 VERA();}
async function browser(){const A=require("./attrezzo.js");await A.avvia();const OPA=A.OP;
 const g=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};const L1=A.lav(1).id;
 const co=(n,o)=>({id:U(700+n),lavoro_id:U(60),testo:"Lavoro "+n,giorno:g(0),stato:"da_fare",iniziato_il:null,finito_il:null,created_at:new Date(Date.now()-n*6e4).toISOString(),con:[],foto:0,descrizione:"Casa Rossi",cliente:null,dove:"Via Roma 12, Rieti",...o});
 const lista=()=>[co(1,{testo:"Posare le piastrelle. Fuga da 2 mm, parti dalla finestra.",stato:"iniziato",iniziato_il:new Date().toISOString(),foto:2}),co(2,{testo:"Portare via le macerie",giorno:g(-1),con:["Luis"]}),co(3,{testo:"Battiscopa",giorno:g(1)}),co(4,{testo:"Finito l'altro ieri",stato:"finito",finito_il:new Date(Date.now()-2*864e5).toISOString()}),co(5,{testo:"<img src=x onerror=alert(1)>",giorno:g(5)})];
 let LI=lista(),NO=false;const rp={gest_compiti_miei:()=>LI,gest_compito_segna:a=>{const c=LI.find(x=>x.id===a._id);if(a._azione==="iniziato"){c.stato="iniziato";c.iniziato_il=a._quando}if(a._azione==="finito"){c.stato="finito";c.finito_il=a._quando}if(a._azione==="non_iniziato")c.stato="da_fare";return{id:c.id,stato:c.stato}},gest_compito_foto_togli:()=>true};
 const p=await A.apri({w:375,h:812,rpcs:rp});
 const casa=await p.t("#oh-grid");v("casa: «Cantiere» con quelli di oggi (2 + 1 vecchio)",/Cantiere ?3/.test(casa)&&!/Lavori/.test(casa),casa);
 await p.click('[data-oh="lavori"]');await p.waitForTimeout(600);let t=await p.t("#op-lista");
 v("oggi: iniziato, rimasto da ieri, lavoro vecchio; non domani ne' i finiti di prima",/Posare le piastrelle/.test(t)&&/Portare via/.test(t)&&/Lavoro 1/.test(t)&&/Da ieri · Con Luis/.test(t)&&!/Battiscopa|altro ieri/.test(t),t);
 v("titolo",await p.t("#oh-tit-t")==="Cantiere");await p.foto("cantiere-oggi",1);
 v("niente esce di lato",await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 v("testi da 13 in su",await p.evaluate(()=>[...document.querySelectorAll("#op-lista *")].filter(e=>e.children.length===0&&e.textContent.trim()&&parseFloat(getComputedStyle(e).fontSize)*.88<13).length)===0);
 await p.click('[data-cn="iniziato"][data-id="'+U(702)+'"]');await p.waitForTimeout(500);v("iniziato",LI[1].stato==="iniziato"&&/Iniziato \d+:\d\d/.test(await p.t("#op-lista")),LI[1]);
 await p.click('[data-cn="iniziato"][data-id="'+L1+'"]');await p.waitForTimeout(500);v("lavoro vecchio: in corso",p.S.upd.some(u=>u[0]==="gest_lavori"&&u[1].stato==="in_corso"),p.S.upd);
 await p.click('[data-cn="vista"][data-v="domani"]');t=await p.t("#op-lista");v("domani",/Battiscopa/.test(t)&&!/Posare|Iniziato/.test(t),t);await p.foto("cantiere-domani");
 await p.click('[data-cn="vista"][data-v="tutti"]');t=await p.t("#op-lista");v("tutti, e il testo non diventa codice",/<img src=x/.test(t)&&/altro ieri/.test(t)&&/Battiscopa/.test(t),t);
 await p.click('[data-cn="vista"][data-v="oggi"]');
 p.S.db.gest_foto=[{id:"f1",compito_id:U(701),lavoro_id:U(60),tipo:"da_fare",storage_path:"a/1",caricata_da:"capo",created_at:"2026-12-23"},{id:"f2",compito_id:U(701),lavoro_id:U(60),tipo:"lavoro",storage_path:"a/2",caricata_da:A.UID,created_at:"2026-12-23"},{id:"f3",compito_id:U(702),lavoro_id:U(60),tipo:"lavoro",storage_path:"a/3",caricata_da:A.UID,created_at:"2026-12-23"}];
 await p.click('[data-cn="apri"][data-id="'+U(701)+'"]');await p.waitForTimeout(900);t=await p.t("#op-lista");v("aperto: testo intero e SOLO le sue foto",/Fuga da 2 mm/.test(t)&&/Dal capo ?1 foto/.test(t)&&/Iniziato ?1 foto/.test(t)&&/Finito ?nessuna foto/.test(t),t);
 v("la foto del capo non si elimina, la sua si'",await p.evaluate(()=>document.querySelectorAll("#op-lista .cn-x").length)===1);await p.foto("cantiere-lavoro",1);
 await p.evaluate(()=>{window.__n=0});const [fc]=await Promise.all([p.waitForEvent("filechooser"),p.click('.cn-piu[data-tipo="fatto"]')]);await fc.setFiles([A.PNG,A.PNG]);await p.waitForTimeout(1500);
 const nf=p.S.db.gest_foto.filter(f=>f.compito_id===U(701)&&f.tipo==="fatto");v("2 foto «finito» su QUESTO lavoro",nf.length===2&&nf.every(f=>f.lavoro_id===U(60)),nf);
 await p.click(".cn-x");await p.waitForTimeout(300);await p.click(".tif-si");await p.waitForTimeout(500);v("elimina la sua foto",p.S.rpc.some(r=>r[0]==="gest_compito_foto_togli"));
 await p.click("#oh-back");await p.waitForTimeout(400);v("la freccia torna a Cantiere",await p.t("#oh-tit-t")==="Cantiere"&&/Portare via/.test(await p.t("#op-lista")));
 await p.click('[data-cn="apri"][data-id="'+U(701)+'"]');await p.waitForTimeout(800);await p.goBack();await p.waitForTimeout(600);v("anche quella del telefono",await p.t("#oh-tit-t")==="Cantiere"&&await p.evaluate(()=>document.body.classList.contains("oh-sez-lavori")));
 /* senza rete */
 p.S.rete=false;await p.click('[data-cn="finito"][data-id="'+U(701)+'"]');await p.waitForTimeout(9000);v("senza rete: segnato e tenuto",LI[0].stato==="iniziato"&&await p.evaluate(()=>JSON.parse(localStorage.getItem("op_cantiere_coda_v1")||"[]").length)===1&&/Finito/.test(await p.t("#op-lista")));
 p.S.rete=true;await p.evaluate(()=>window.dispatchEvent(new Event("online")));await p.waitForTimeout(3500);v("torna la rete: parte da solo con l'ora vera",LI[0].stato==="finito"&&Date.now()-new Date(LI[0].finito_il)>8000&&await p.evaluate(()=>localStorage.getItem("op_cantiere_coda_v1"))===null,LI[0]);
 v("operaio: nessun errore",!((await p.err())||[]).length,await p.err());await p.context().close();
 LI=lista();let q=await A.apri({w:375,h:812,rpcs:rp,q:"?cantiere=domani"});v("avviso della sera apre Domani",/Battiscopa/.test(await q.t("#op-lista")||"")&&await q.evaluate(()=>document.querySelector('.cn-seg .on').textContent)==="Domani");await q.context().close();
 q=await A.apri({w:375,h:812,rpcs:rp,q:"?cantiere="+U(701)});await q.waitForTimeout(500);v("avviso del lavoro apre il lavoro",/Fuga da 2 mm/.test(await q.t("#op-lista")||""));await q.context().close();
 q=await A.apri({w:375,h:812,rpcs:rp,q:"?cantiere="+U(701),lento:900,attesa:9000});v("avviso del lavoro con la rete lenta: apre il lavoro lo stesso",/Fuga da 2 mm/.test(await q.t("#op-lista")||"")&&!/non risulta/.test(await q.t("#toast")||""));await q.context().close();
 LI=[];q=await A.apri({w:375,h:812,rpcs:rp,db:{gest_lavori:[]}});await q.click('[data-oh="lavori"]');await q.waitForTimeout(500);v("vuoto",/non ti ha ancora dato lavori/.test(await q.t("#op-lista")));await q.context().close();
 /* capo */
 const lavs=[{id:U(60),user_id:A.UID,mestiere_id:"x",descrizione:"Casa Rossi",dove:"Via Roma 12, Rieti",stato:"da_fare",created_at:"2026-12-01",eliminato_il:null},{id:U(61),user_id:A.UID,mestiere_id:"x",descrizione:"Condominio Le Magnolie",dove:"Via Garibaldi 128",stato:"in_corso",operatore_id:"op2",data_prevista:g(0),created_at:"2026-12-02",eliminato_il:null}];
 const cp=(n,o)=>({id:U(800+n),user_id:A.UID,lavoro_id:U(60),testo:"Compito "+n,giorno:g(0),persone:[OPA],stato:"da_fare",iniziato_il:null,finito_il:null,created_at:new Date(Date.now()-n*6e4).toISOString(),modificato_il:"2026-12-01",eliminato_il:null,...o});
 for(const w of [1440,375]){const db={gest_compiti:[cp(1,{testo:"Posare le piastrelle",stato:"iniziato",iniziato_il:new Date().toISOString(),iniziato_da:OPA}),cp(2,{testo:"Battiscopa. Bianco.",giorno:g(1)})],gest_operatori:[{id:OPA,nome:"Giovanni",user_id:A.UID},{id:"op2",nome:"Luis",user_id:A.UID}],gest_membri:[{impresa_id:A.UID,operatore_id:OPA,stato:"attivo"}],
   gest_foto:[{id:"g1",user_id:A.UID,compito_id:U(801),lavoro_id:U(60),tipo:"lavoro",storage_path:"a/1",created_at:"2026-12-23",eliminato_il:null}],gest_lavori:lavs.map(l=>({...l}))};
  const c=await A.capo({w,db});const mest=await c.evaluate(()=>curMestiere());db.gest_lavori.forEach(l=>l.mestiere_id=mest);
  await c.evaluate(()=>{window.__s=[];window.avvSquadra.suona=async(a,b)=>{window.__s.push([a,b]);return 1}});
  await c.evaluate(()=>document.querySelector('nav.tabs button[data-tab="lavori"]').click());await c.waitForTimeout(1200);await c.click('#lavori [data-st="cantiere"]');await c.waitForTimeout(1500);
  let t=await c.t("#cantiere");v(w+" oggi: compito, e il lavoro alla vecchia maniera",/Posare le piastrelle ?Giovanni ?Iniziato/.test(t)&&/Condominio Le Magnolie/.test(t)&&/Oggi ?2/.test(t)&&/Domani ?1/.test(t)&&!/Battiscopa/.test(t),t);await c.foto("cantiere-capo-"+w);
  v(w+" 4 linguette",await c.evaluate(()=>[...document.querySelectorAll("#cantiere .st-ling button")].map(b=>b.textContent.replace(/ \(.*/,"")).join())==="Lavori,Cantiere,Materiale,Acconti");
  await c.click('[data-action="vista-cantr"][data-v="domani"]');t=await c.t("#cantr-list");v(w+" domani e chi e' libero",/Senza lavoro domani: Luis/.test(t)&&/Battiscopa/.test(t),t);
  await c.click('[data-action="new-cantr"]');await c.waitForTimeout(500);v(w+" da Domani il giorno e' gia' domani, il cantiere l'ultimo usato",await c.evaluate(()=>document.querySelector("#cantr-giorni .on").textContent+document.querySelector("#cantr-lav").selectedOptions[0].textContent)==="DomaniCasa Rossi · Via Roma 12, Rieti");
  await c.click('[data-action="save-cantr"]');await c.waitForTimeout(400);v(w+" senza testo non salva",!c.S.ins.some(i=>i[0]==="gest_compiti"));
  await c.fill("#cantr-testo","Fugare le piastrelle. Grigio chiaro.");await c.click('#cantr-chi button:nth-child(1)');await c.click('#cantr-chi button:nth-child(2)');
  const [fc]=await Promise.all([c.waitForEvent("filechooser"),c.click('[data-action="foto-cantr"]')]);await fc.setFiles([A.PNG]);await c.waitForTimeout(400);v(w+" il testo resta dopo la foto",await c.inputValue("#cantr-testo")==="Fugare le piastrelle. Grigio chiaro.");await c.foto("cantiere-manda-"+w);
  await c.click('[data-action="save-cantr"]');await c.waitForTimeout(1500);const n=(c.S.ins.find(i=>i[0]==="gest_compiti")||[0,[{}]])[1][0],f=(c.S.ins.find(i=>i[0]==="gest_foto")||[0,[{}]])[1][0];
  v(w+" mandato: giorno, persone, foto SUA, suona",n.giorno===g(1)&&n.persone.length===2&&f.compito_id===n.id&&f.tipo==="da_fare"&&(await c.evaluate(()=>window.__s)).join()==="compito,"+n.id,[n,f]);
  t=await c.t("#cantr-list");v(w+" in cima l'ultimo",t.indexOf("Fugare")<t.indexOf("Battiscopa")&&t.indexOf("Fugare")>=0,t);
  await c.click('[data-action="vista-cantr"][data-v="oggi"]');await c.click('[data-action="apri-cantr"]');await c.waitForTimeout(900);await c.foto("cantiere-modifica-"+w);
  v(w+" aperto: la foto dell'operaio in «Iniziato»",/Iniziato · Giovanni/.test(await c.t("#sheet"))&&await c.evaluate(()=>document.querySelectorAll("#cantr-f-lavoro .cc-fo").length)===1);
  await c.click('[data-action="stato-cantr"][data-v="finito"]');await c.click('[data-action="save-cantr"]');await c.waitForTimeout(900);v(w+" il capo segna finito, senza suonare",db.gest_compiti[0].stato==="finito"&&!!db.gest_compiti[0].finito_il&&(await c.evaluate(()=>window.__s.length))===1,db.gest_compiti[0]);
  await c.click('[data-action="apri-cantr"]');await c.waitForTimeout(700);await c.click('[data-action="del-cantr"]');await c.waitForTimeout(400);await c.click(".tif-si");await c.waitForTimeout(900);v(w+" elimina: lui e le sue foto nel Cestino",!!db.gest_compiti[0].eliminato_il&&!!db.gest_foto[0].eliminato_il&&!db.gest_compiti[1].eliminato_il&&!f.eliminato_il,db);
  await c.click('[data-action="new-cantr"]');await c.waitForTimeout(400);await c.selectOption("#cantr-lav","nuovo");await c.fill("#cantr-nome","Tetto Campoloniano");await c.fill("#cantr-testo","Coppi");await c.click('#cantr-chi button:nth-child(1)');await c.click('[data-action="save-cantr"]');await c.waitForTimeout(1200);const nl=c.S.ins.find(i=>i[0]==="gest_lavori");v(w+" cantiere nuovo da qui",nl&&nl[1][0].descrizione==="Tetto Campoloniano"&&db.gest_compiti[db.gest_compiti.length-1].lavoro_id===nl[1][0].id,nl);
  v(w+" niente esce di lato",await c.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));v(w+" capo: nessun errore",!((await c.err())||[]).length,await c.err());await c.context().close();}
 await A.chiudi();}
(async()=>{await server();if(process.argv[2]!=="server")await browser();console.log(ko?"⛔ "+ko+" rosse,":"✅",ok,"verdi");process.exit(ko?1:0)})().catch(e=>{console.error(e);process.exit(1)});
