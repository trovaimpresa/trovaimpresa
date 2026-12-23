/* 23 dic 2026 — banco «SUONA IL TELEFONO»: 1) il server vero (avviso-squadra.js, avviso-sera.js) con un
   database finto che applica i filtri; 2) l'app dell'operaio e il gestionale del capo nel browser. */
const path=require("path"),R=path.join(__dirname,"../..");
let ok=0,ko=0;const v=(n,c,x)=>{if(c)ok++;else{ko++;console.log("❌",n,x===undefined?"":JSON.stringify(x))}};
/* ---------- 1. server ---------- */
const U=n=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0");
const CAPO=U(1),OPE=U(2),ALTRO=U(3),CAPO2=U(4),OP=U(12),OP2=U(13);
let DB,PUSH,ORA="2026-12-23T10:00:00Z";
const DateVera=Date;global.Date=class extends DateVera{constructor(...a){a.length?super(...a):super(DateVera.parse(ORA))}static now(){return DateVera.parse(ORA)}};
const fa=(ms)=>new DateVera(DateVera.parse(ORA)-ms).toISOString();
function Q(t){let f=[],az="s",dati,uno=false,conta=false,lim=1e9,conf;const T=()=>DB[t]=DB[t]||[];const q={
 select(_,o){if(o&&o.count)conta=true;return q},eq(k,x){f.push(r=>r[k]===x);return q},neq(k,x){f.push(r=>r[k]!==x);return q},is(k,x){f.push(r=>(r[k]??null)===x);return q},
 gte(k,x){f.push(r=>+new DateVera(r[k])>=+new DateVera(x));return q},lt(k,x){f.push(r=>+new DateVera(r[k])<+new DateVera(x));return q},limit(n){lim=n;return q},
 maybeSingle(){uno=true;return q},insert(d){az="i";dati=d;return q},update(d){az="u";dati=d;return q},delete(){az="d";return q},upsert(d,o){az="x";dati=d;conf=o.onConflict;return q},
 then(a,b){return Promise.resolve().then(()=>{const L=T().filter(r=>f.every(g=>g(r)));
  if(az==="i"){if(t==="gest_avvisi_squadra"&&T().some(r=>r.chiave===dati.chiave))return{error:{code:"23505",message:"dup"}};T().push({creato_il:ORA,...dati});return{data:[dati],error:null}}
  if(az==="u"){L.forEach(r=>Object.assign(r,dati));return{data:L,error:null}}
  if(az==="d"){DB[t]=T().filter(r=>!L.includes(r));return{data:L,error:null}}
  if(az==="x"){let r=T().find(r=>r[conf]===dati[conf]);if(r)Object.assign(r,dati);else T().push(r={id:"t"+T().length,sera:true,mattina:false,richieste:false,squadra:false,pagina:null,...dati});return{data:[r],error:null}}
  if(conta)return{count:L.length,error:null};return{data:uno?(L[0]||null):L.slice(0,lim),error:null}}).then(a,b)}};return q}
const finto={createClient:()=>({from:Q,auth:{getUser:async t=>[CAPO,OPE,ALTRO,CAPO2].includes(t)?{data:{user:{id:t}}}:{error:{message:"no"}}}})};
const Mod=require("module"),vero=Mod._load;Mod._load=function(n,...a){if(n==="@supabase/supabase-js")return finto;if(/push-chiavi$/.test(n))return{chiavi:async()=>({pubblica:"x"}),manda:async(_,t,m)=>{if(t.endpoint==="https://morto"){const e=new Error("x");e.statusCode=410;throw e}PUSH.push([t.endpoint,m])}};return vero.call(this,n,...a)};
process.env.SUPABASE_URL="x";process.env.SUPABASE_SERVICE_KEY="x";
const F=require(R+"/netlify/functions/avviso-squadra.js"),SE=require(R+"/netlify/functions/avviso-sera.js");Mod._load=vero;
const chiama=async(f,chi,c)=>{const r=await f.handler({httpMethod:"POST",headers:{authorization:"Bearer "+chi},body:JSON.stringify(c)});return{s:r.statusCode,...JSON.parse(r.body||"{}")}};
const S=(chi,tipo,id)=>chiama(F,chi,{tipo,id});
function pulito(ora){ORA=ora||"2026-12-23T10:00:00Z";PUSH=[];DB={
 gest_membri:[{impresa_id:CAPO,membro_id:OPE,operatore_id:OP,stato:"attivo",permessi:{lavori:true}},{impresa_id:CAPO,membro_id:ALTRO,operatore_id:OP2,stato:"revocato",permessi:{lavori:true}}],
 gest_operatori:[{id:OP,nome:"Giovanni"}],imprese:[{user_id:CAPO,tipo:"impresa"}],
 gest_avvisi_sera:[{id:"a",user_id:CAPO,endpoint:"https://capo",squadra:true},{id:"b",user_id:OPE,endpoint:"https://ope",squadra:true},{id:"c",user_id:OPE,endpoint:"https://ope-spento",squadra:false}],
 gest_messaggi:[],gest_lavori:[{id:U(50),user_id:CAPO,operatore_id:OP,descrizione:"Bagno Rossi",dove:"Via Roma 12, Rieti",stato:"da_fare",eliminato_il:null}],gest_giornate_proposte:[],gest_avvisi_squadra:[]}}
let nm=100;const M=o=>{const m={id:U(++nm),user_id:CAPO,operatore_id:OP,lavoro_id:null,autore:"titolare",testo:"Porta il trapano",allegati:[],letto_il:null,eliminato_il:null,created_at:fa(2000),...o};DB.gest_messaggi.push(m);return m.id};
const G=o=>{const g={id:U(++nm),user_id:CAPO,operatore_id:OP,membro_id:OPE,data:"2026-12-23",stato:"da_vedere",extra:{},creato_il:fa(1000),...o};DB.gest_giornate_proposte.push(g);return g.id};
async function server(){let r,m;
 pulito();m=M();r=await S(CAPO,"messaggio",m);v("capo→operaio suona su 1 telefono (quello spento no)",r.mandati===1&&PUSH.length===1&&PUSH[0][0]==="https://ope",[r,PUSH]);
 v("titolo, testo, link",PUSH[0][1].titolo==="Il capo ti ha scritto"&&PUSH[0][1].testo==="Porta il trapano"&&PUSH[0][1].url==="/gestionale-operatore.html?chat=1"&&!PUSH[0][1].muto,PUSH);
 r=await S(CAPO,"messaggio",m);v("stesso messaggio due volte: una",r.mandati===0&&r.gia&&PUSH.length===1,r);
 for(let i=0;i<4;i++)await S(CAPO,"messaggio",M());v("5 di fila: 1 suono, 4 muti",PUSH.length===5&&PUSH.filter(p=>!p[1].muto).length===1,PUSH.map(p=>p[1].muto));
 v("stesso tag",new Set(PUSH.map(p=>p[1].tag)).size===1);
 DB.gest_messaggi.forEach(x=>x.letto_il=ORA);await S(CAPO,"messaggio",M());v("letti: suona di nuovo",!PUSH[5][1].muto);
 pulito();M({created_at:fa(11*60000)});await S(CAPO,"messaggio",M());v("quello di 11 minuti fa non zittisce",!PUSH[0][1].muto);
 pulito();M({autore:"operaio"});await S(CAPO,"messaggio",M());v("quello dell'altro non zittisce",!PUSH[0][1].muto);
 pulito();r=await S(OPE,"messaggio",M({autore:"operaio",testo:"Va bene"}));v("operaio→capo",r.mandati===1&&PUSH[0][0]==="https://capo"&&PUSH[0][1].titolo==="Giovanni ti ha scritto"&&PUSH[0][1].url==="/gestionale-app.html?chat="+OP,PUSH);
 pulito();for(const[n,chi,o]of[["operaio finge il capo",OPE,{}],["altro capo",CAPO2,{}],["revocato",ALTRO,{autore:"operaio"}],["capo finge l'operaio",CAPO,{autore:"operaio"}],["operatore diverso",OPE,{autore:"operaio",operatore_id:OP2}]]){r=await S(chi,"messaggio",M(o));v(n+": 403",r.s===403&&!PUSH.length,r)}
 r=await S("boh","messaggio",M());v("senza accesso 401",r.s===401);r=await S(CAPO,"messaggio","1 or 1");v("id storto 400",r.s===400);r=await S(CAPO,"boh",U(1));v("tipo storto 400",r.s===400);
 r=await S(CAPO,"messaggio",M({created_at:fa(4*60000)}));v("messaggio vecchio: niente",r.mandati===0&&!PUSH.length);
 r=await S(CAPO,"messaggio",M({operatore_id:OP2}));v("persona revocata: niente",r.mandati===0&&!PUSH.length);
 await S(CAPO,"messaggio",M({testo:"",allegati:[{path:"x"}]}));v("solo foto",PUSH[0][1].testo==="Ti ha mandato un file",PUSH);
 pulito();await S(CAPO,"messaggio",M({lavoro_id:U(50),operatore_id:null}));v("chat del lavoro: va a chi ha il lavoro",PUSH[0]&&PUSH[0][0]==="https://ope"&&PUSH[0][1].url.endsWith("?lavoro="+U(50)),PUSH);
 pulito();DB.gest_membri[0].permessi={lavori:false,foto:true};r=await S(CAPO,"messaggio",M({lavoro_id:U(50)}));let r2=await S(CAPO,"lavoro",U(50));v("senza permesso Lavori niente",r.mandati===0&&r2.mandati===0);
 pulito();r=await S(CAPO,"lavoro",U(50));v("nuovo lavoro",PUSH[0]&&PUSH[0][1].titolo==="Nuovo lavoro dal capo"&&PUSH[0][1].testo==="Bagno Rossi · Via Roma 12, Rieti",PUSH);
 r=await S(CAPO,"lavoro",U(50));v("stesso lavoro stessa persona: una volta",r.mandati===0&&PUSH.length===1);
 r=await S(OPE,"lavoro",U(50));v("l'operaio non puo' farlo suonare",r.s===403);
 pulito();DB.gest_lavori[0].stato="fatto";r=await S(CAPO,"lavoro",U(50));v("lavoro finito: niente",r.mandati===0&&!PUSH.length);
 pulito();DB.imprese[0].tipo="professionista";await S(CAPO,"lavoro",U(50));await S(CAPO,"messaggio",M());v("studio: titolare e pratica",PUSH[0][1].titolo==="Nuova pratica dal titolare"&&PUSH[1][1].titolo==="Il titolare ti ha scritto",PUSH);
 pulito();await S(OPE,"giornata",G());v("giornata",PUSH[0][1].titolo==="Giovanni ha mandato la giornata"&&PUSH[0][1].testo==="Mercoledì 23 dicembre · da approvare"&&PUSH[0][1].url==="/gestionale-app.html#giornate",PUSH);
 pulito();const a=G({data:"2026-12-21"}),b=G({data:"2026-12-22"});G({data:"2026-12-20",creato_il:fa(9e6)});await S(OPE,"giornata",a);await S(OPE,"giornata",b);v("piu' giorni insieme: un avviso",PUSH.length===1&&PUSH[0][1].titolo==="Giovanni ha mandato 2 giornate",PUSH);
 pulito();await S(OPE,"giornata",G({extra:{solo_spese:true}}));v("spesa",PUSH[0][1].titolo==="Giovanni ha mandato una spesa");r=await S(CAPO,"giornata",G());v("giornata di un altro 403",r.s===403);
 /* 23 dic: il capo approva o scarta */
 const E=o=>G({stato:"approvata",visto_il:fa(1000),dove:"Tetto Campoloniano",creato_il:fa(9e7),...o});
 pulito();m=E();r=await S(CAPO,"esito",m);v("approvata: suona all'operaio",r.mandati===1&&PUSH[0][0]==="https://ope"&&PUSH[0][1].titolo==="Il capo ha approvato la giornata"&&PUSH[0][1].testo==="Mercoledì 23 dicembre · Tetto Campoloniano"&&PUSH[0][1].url==="/gestionale-operatore.html?giornata=2026-12-23"&&!PUSH[0][1].muto,PUSH);
 r=await S(CAPO,"esito",m);v("stessa approvazione: una volta",r.gia&&PUSH.length===1,r);
 await S(CAPO,"esito",E({data:"2026-12-22"}));await S(CAPO,"esito",E({data:"2026-12-21"}));v("3 di fila: un suono, un avviso",PUSH.length===3&&PUSH[1][1].muto&&PUSH[2][1].muto&&PUSH[2][1].titolo==="Il capo ha approvato 3 giornate"&&PUSH[2][1].testo==="L'ultima: lunedì 21 dicembre · Tetto Campoloniano"&&new Set(PUSH.map(p=>p[1].tag)).size===1,PUSH);
 await S(CAPO,"esito",E({stato:"scartata"}));v("scartata dopo le approvate: suona, avviso suo",!PUSH[3][1].muto&&PUSH[3][1].titolo==="Il capo ha scartato la giornata"&&/Tocca per correggerla$/.test(PUSH[3][1].testo)&&PUSH[3][1].tag!==PUSH[2][1].tag,PUSH[3]);
 pulito();await S(CAPO,"esito",E({stato:"scartata",extra:{motivo:"Eri dai Bianchi"}}));v("scartata col perche'",PUSH[0][1].testo==="«Eri dai Bianchi»\nMercoledì 23 dicembre · Tetto Campoloniano",PUSH);
 pulito();E({visto_il:fa(11*60000)});await S(CAPO,"esito",E());v("quella di 11 minuti fa non conta",PUSH[0][1].titolo==="Il capo ha approvato la giornata"&&!PUSH[0][1].muto);
 pulito();E({membro_id:ALTRO});await S(CAPO,"esito",E());v("quelle di un altro operaio non contano",!PUSH[0][1].muto);
 pulito();await S(CAPO,"esito",E({extra:{solo_spese:true}}));await S(CAPO,"esito",E());v("spesa, poi mista",PUSH[0][1].titolo==="Il capo ha approvato la spesa"&&PUSH[1][1].titolo==="Il capo ha approvato giornate e spese",PUSH);
 for(const[n,chi,o,s]of[["operaio non si approva da solo",OPE,{},403],["altro capo",CAPO2,{},403],["revocato: niente",CAPO,{membro_id:ALTRO},200],["ancora da vedere: niente",CAPO,{stato:"da_vedere"},200],["vista ieri: niente",CAPO,{visto_il:fa(864e5)},200],["mai vista: niente",CAPO,{visto_il:null},200]]){pulito();r=await S(chi,"esito",E(o));v("esito, "+n,r.s===s&&!PUSH.length,r)}
 pulito();DB.imprese[0].tipo="professionista";await S(CAPO,"esito",E());v("studio: titolare",PUSH[0][1].titolo==="Il titolare ha approvato la giornata");
 pulito("2026-12-23T21:00:00Z");await S(CAPO,"esito",E());v("esito di notte muto",PUSH[0][1].muto===true);
 pulito();m=G({creato_il:fa(9e7),visto_il:fa(36e5)});r=await S(OPE,"giornata",m);v("corretta e rimandata: il capo lo sa",PUSH[0]&&PUSH[0][0]==="https://capo"&&PUSH[0][1].titolo==="Giovanni ha corretto la giornata",PUSH);
 r=await S(OPE,"giornata",m);v("corretta: una volta per ogni scarto",r.gia&&PUSH.length===1);DB.gest_giornate_proposte[0].visto_il=fa(500);await S(OPE,"giornata",m);v("scartata e corretta di nuovo: suona",PUSH.length===2);
 pulito();r=await S(OPE,"giornata",G({creato_il:fa(9e7)}));v("corretta senza scarto: niente",r.mandati===0&&!PUSH.length);
 for(const[o,m]of[["2026-12-23T19:59:00Z",false],["2026-12-23T20:01:00Z",true],["2026-12-24T04:59:00Z",true],["2026-12-24T05:01:00Z",false],["2026-07-10T19:01:00Z",true],["2026-07-10T04:01:00Z",false]]){pulito(o);await S(CAPO,"messaggio",M());v("notte "+o,!!PUSH[0][1].muto===m,PUSH[0][1])}
 pulito("2026-12-24T05:02:00Z");M({created_at:"2026-12-24T04:58:00Z"});await S(CAPO,"messaggio",M());v("alle 6:02 suona anche se alle 5:58 era muto",!PUSH[0][1].muto);
 pulito();DB.gest_avvisi_sera[1].endpoint="https://morto";r=await S(CAPO,"messaggio",M());v("telefono morto tolto",r.mandati===0&&!DB.gest_avvisi_sera.some(x=>x.endpoint==="https://morto"));
 pulito();r=await S(CAPO,"messaggio",M({operatore_id:null}));v("senza persona: niente",r.mandati===0);
 /* accendi e spegni */
 const sub=e=>({endpoint:e,keys:{p256dh:"k",auth:"k"}}),riga=e=>DB.gest_avvisi_sera.find(x=>x.endpoint===e);
 pulito();await chiama(SE,OPE,{azione:"iscrivi",sub:sub("https://n"),sera:false,squadra:true,pagina:"operaio"});v("iscrivi solo squadra",riga("https://n").squadra===true&&riga("https://n").sera===false);
 await chiama(SE,OPE,{azione:"iscrivi",sub:sub("https://n"),sera:true,ora:"20:00",pagina:"operaio"});v("accendere le 20:00 non spegne la squadra",riga("https://n").squadra===true&&riga("https://n").sera===true);
 r=await chiama(SE,OPE,{azione:"spegni",endpoint:"https://n",solo:"squadra"});v("spegni squadra: resta la sera",riga("https://n").sera===true&&riga("https://n").squadra===false);
 await chiama(SE,OPE,{azione:"scegli",endpoint:"https://n",squadra:true});await chiama(SE,OPE,{azione:"spegni",endpoint:"https://n",solo:"sera"});v("spegni sera: resta la squadra",riga("https://n")&&riga("https://n").squadra===true&&riga("https://n").sera===false);
 r=await chiama(SE,OPE,{azione:"stato",endpoint:"https://n"});v("stato",r.acceso&&r.squadra===true&&r.sera===false,r);
 await chiama(SE,CAPO2,{azione:"iscrivi",sub:sub("https://n"),mattina:true});v("telefono passato a un altro: squadra spenta",riga("https://n").user_id===CAPO2&&riga("https://n").squadra===false&&riga("https://n").pagina===null,riga("https://n"));
 await chiama(SE,CAPO2,{azione:"spegni",endpoint:"https://n",solo:"squadra"});v("resta la mattina",!!riga("https://n"));
 pulito();await chiama(SE,OPE,{azione:"spegni",endpoint:"https://ope",solo:"squadra"});v("ultimo avviso spento: riga via",!riga("https://ope"));}
/* ---------- 2. browser ---------- */
async function pagine(){global.Date=DateVera;const H=require("./attrezzo.js");await H.avvia();const IMP=U(77);
 const notif=(perm)=>`(()=>{let s=null;window.__perm="${perm}";const N=function(){};Object.defineProperty(N,"permission",{get:()=>window.__perm});N.requestPermission=async()=>(window.__perm=window.__perm==="default"?"granted":window.__perm);window.Notification=N;window.PushManager=window.PushManager||function(){};
  const reg={active:{},scope:"/",pushManager:{getSubscription:async()=>s,subscribe:async()=>s={endpoint:"https://tel",toJSON:()=>({endpoint:"https://tel",keys:{p256dh:"a",auth:"b"}}),unsubscribe:async()=>{s=null}}}};
  Object.defineProperty(navigator,"serviceWorker",{configurable:true,value:{register:async()=>reg,getRegistration:async()=>reg,ready:Promise.resolve(reg),addEventListener(){},controller:null}})})()`;
 const apri=async(o)=>{o=o||{};const p=await H.apri({impresa:IMP,...o,attesa:300,db:{gest_messaggi:[],gest_lavori:[H.lav(1,{user_id:IMP})],...(o.db||{})}});
  p.Z={sq:[],av:[],tel:null,mandati:1,...(o.z||{})};p.S.fn=q=>{const u=q.url(),b=JSON.parse(q.postData()||"{}"),Z=p.Z;if(/avviso-squadra/.test(u)){Z.sq.push(b);return{mandati:Z.mandati}}
   if(/avviso-sera/.test(u)){if(q.method()==="GET")return{chiave:"AAAA"};Z.av.push(b);if(b.azione==="iscrivi")Z.tel={sera:b.sera,squadra:!!b.squadra};if(b.azione==="scegli")Object.assign(Z.tel,b);if(b.azione==="spegni"){if(Z.tel)Z.tel[b.solo]=false}return b.azione==="stato"?{acceso:!!(Z.tel&&(Z.tel.sera||Z.tel.squadra)),...(Z.tel||{})}:{ok:true}}return{ok:true}};
  await p.addInitScript(notif(o.nt||"default"));await p.reload({waitUntil:"domcontentloaded"});await p.waitForTimeout(6500);return p};
 const vedi=(p,s)=>p.evaluate(s=>{const e=document.querySelector(s);return !!e&&e.offsetParent!==null},s);
 let p=await apri({z:{tel:null}});
 v("casa: riga con Accendi",await vedi(p,"#avq-casa")&&/Avvisami quando il capo mi scrive/.test(await p.t("#avq-casa")),await p.t("#avq-casa"));await p.foto("av-1-casa");
 v("non esce di lato",await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await p.click('#avq-casa [data-avq="accendi"]');await p.waitForTimeout(1200);
 v("accesa: sparisce dalla casa",!(await vedi(p,"#avq-casa")));const i=p.Z.av.find(x=>x.azione==="iscrivi");v("iscrizione: squadra si', sera no",i&&i.squadra===true&&i.sera===false&&i.pagina==="operaio",i);
 await p.click('[data-oh="chat"]');await p.waitForTimeout(1500);v("chat: Avvisi accesi + Spegni",/Avvisi accesi/.test(await p.t("#op-p-chat"))&&/quando il capo scrive, ti dà un lavoro o guarda la tua giornata/.test(await p.t("#op-p-chat")),await p.t("#op-p-chat"));v("una riga sola",await p.evaluate(()=>document.querySelectorAll("#op-p-chat .avq").length)===1);
 await p.fill("#ch-testo","Va bene");await p.click("#ch-invia");await p.waitForTimeout(1500);v("messaggio: chiede l'avviso con l'id",p.Z.sq.length===1&&p.Z.sq[0].tipo==="messaggio"&&!!p.Z.sq[0].id,p.Z.sq);v("«Avviso mandato al capo», niente WhatsApp",/Avviso mandato al capo/.test(await p.t("#ch-avviso"))&&!/WhatsApp/.test(await p.t("#ch-avviso")),await p.t("#ch-avviso"));await p.foto("av-2-chat");
 p.Z.mandati=0;await p.fill("#ch-testo","Ci sei?");await p.click("#ch-invia");await p.waitForTimeout(1500);v("capo senza avvisi: WhatsApp",/WhatsApp/.test(await p.t("#ch-avviso"))&&!/Avviso mandato/.test(await p.t("#ch-avviso")));
 await p.click('#op-p-chat [data-avq="spegni"]');await p.waitForTimeout(900);v("spegni: solo squadra",p.Z.av.some(x=>x.azione==="spegni"&&x.solo==="squadra")&&/Accendi/.test(await p.t("#op-p-chat .avq")));
 v("nessun errore",!(await p.err()).length,await p.err());
 await p.click('#op-p-chat [data-avq="accendi"]');await p.waitForTimeout(900);await p.click("#btn-esci");await p.waitForTimeout(1500);v("esci: spegne la squadra",p.Z.av.filter(x=>x.azione==="spegni"&&x.solo==="squadra").length===2);await p.close();
 p=await apri({nt:"denied"});v("bloccati: niente in casa",!(await vedi(p,"#avq-casa")));await p.click('[data-oh="chat"]');await p.waitForTimeout(1200);v("bloccati: lo dice in chat",/Avvisi bloccati/.test(await p.t("#op-p-chat")));await p.close();
 /* ha gia' le 20:00: si aggiunge, non si riscrive */
 p=await apri({z:{tel:{sera:true,squadra:false}}});await p.evaluate(async()=>{await (await navigator.serviceWorker.getRegistration()).pushManager.subscribe()});await p.click('#avq-casa [data-avq="accendi"]');await p.waitForTimeout(1200);v("con le 20:00 accese: scegli, non iscrivi",p.Z.av.some(x=>x.azione==="scegli"&&x.squadra===true)&&!p.Z.av.some(x=>x.azione==="iscrivi")&&p.Z.tel.sera===true,p.Z.av);
 /* giornata */
 await p.evaluate(()=>window.opGiornataCompleta(""));await p.waitForTimeout(700);
 const camp=await p.evaluate(()=>[...document.querySelectorAll("#rv-ov input,#rv-ov textarea,#rv-ov button")].map(e=>e.id||e.name||e.dataset&&JSON.stringify(e.dataset)).slice(0,40));p.camp=camp;
 await p.evaluate(()=>{const d=document.querySelector("#gc-dove");if(d){d.value="Casa Rossi";d.dispatchEvent(new Event("input",{bubbles:true}))}});
 const bm=await p.evaluateHandle(()=>[...document.querySelectorAll("#rv-ov button")].find(b=>/Manda/.test(b.textContent)));if(bm.asElement())await bm.asElement().click();await p.waitForTimeout(1800);
 v("giornata mandata: avviso",p.Z.sq.some(x=>x.tipo==="giornata"&&x.id),[p.Z.sq,camp,p.S.ins.length]);await p.close();
 /* l'avviso apre quel giorno, anche del mese prima; correggere una scartata avvisa il capo */
 {const og=H.oggi(),pm=(()=>{const d=new Date(og.slice(0,7)+"-01T12:00");d.setDate(0);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-15"})();
 const GP={id:"v9",user_id:IMP,membro_id:H.UID,operatore_id:H.OP,data:pm,dove:"Bagno Rossi",cosa:"Piastrelle",stato:"scartata",extra:{spese:[],foto:[],bolle:[],motivo:"Eri dai <i>Bianchi"},visto_il:new Date().toISOString()};
 for(const st of["scartata","altro"]){p=await apri({q:"?giornata="+pm,rpcs:{gest_mie_giornate:()=>[{data:pm,ore:8,cantiere:"Tetto",rapportino_id:null},{data:pm.slice(0,8)+"10",ore:8,cantiere:"Tetto",rapportino_id:null}]},db:{gest_giornate_proposte:st==="scartata"?[{...GP}]:[]}});await p.waitForTimeout(3000);
  const q=await p.evaluate(()=>{const r=document.querySelector(".mg-qui"),b=r&&r.getBoundingClientRect();return{n:document.querySelectorAll(".mg-qui").length,no:!!r&&r.classList.contains("no"),d:r&&r.dataset.d,vis:!!b&&b.top>=0&&b.bottom<=innerHeight,sez:document.body.classList.contains("oh-sez-giornate"),lato:document.documentElement.scrollWidth<=innerWidth+1}});
  v("link "+st+": giorno giusto e in vista",q.sez&&q.n===1&&q.d===pm&&q.vis&&q.lato&&q.no===(st==="scartata"),q);await p.foto("av-3-"+st);
  if(st==="scartata"){v("il perche' si legge",await p.t(".mg-qui .mg-perche")==="Il capo: «Eri dai <i>Bianchi»",await p.t(".mg-qui"));await p.click('.mg-qui [data-mg="corr"]');await p.waitForTimeout(700);await p.click("#gc-manda");await p.waitForTimeout(1800);v("scartata corretta: chiede l'avviso",p.Z.sq.some(x=>x.tipo==="giornata"&&x.id==="v9")&&p.S.db.gest_giornate_proposte[0].stato==="da_vedere"&&!p.S.db.gest_giornate_proposte[0].extra.motivo,[p.Z.sq,await p.t(".gc-msg")])}
  else{await p.click('[data-mg="prev"]');await p.waitForTimeout(900);v("cambio mese: niente bordo",await p.evaluate(()=>!document.querySelector(".mg-qui")))}
  v("link "+st+": nessun errore",!(await p.err()).length,await p.err());await p.close()}}
 /* server giu': il salvataggio non si ferma */
 p=await apri({});await p.route("**/avviso-squadra",r=>r.fulfill({status:500,body:"x"}));await p.click('[data-oh="chat"]');await p.waitForTimeout(1200);await p.fill("#ch-testo","Prova");await p.click("#ch-invia");await p.waitForTimeout(1500);v("server giu': messaggio salvato e WhatsApp",p.S.db.gest_messaggi.length===1&&/WhatsApp/.test(await p.t("#ch-avviso")));await p.close();
 /* capo */
 for(const w of [1440,375]){const c=await H.capo({w,db:{gest_messaggi:[],gest_lavori:[]}});const sq=[];await c.route("**/.netlify/functions/avviso-*",r=>{const u=r.request().url();let b={};try{b=JSON.parse(r.request().postData())}catch(e){}if(/squadra/.test(u))sq.push(b);return r.fulfill({status:200,contentType:"application/json",body:JSON.stringify(/squadra/.test(u)?{mandati:1}:{acceso:false})})});
  await c.evaluate(notif("default"));await c.evaluate(o=>chatGestApri("Messaggi con Giovanni",{impresaId:sbUid,lato:"titolare",nome:"Titolare",operatoreId:o,destinatario:"Giovanni"}),H.OP);await c.waitForTimeout(1500);
  v(w+" capo: riga",/Avvisami quando la squadra mi scrive/.test(await c.t(".avq")||""),await c.t(".avq"));await c.fill("#ch-testo","Domani alle 7");await c.click("#ch-invia");await c.waitForTimeout(1500);v(w+" capo: avviso a Giovanni",/Avviso mandato a Giovanni/.test(await c.t("#ch-avviso"))&&sq.length===1,[sq,await c.t("#ch-avviso")]);v(w+" capo non esce di lato",await c.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await c.screenshot({path:H.OUT+"/av-3-capo-"+w+".png"});
  {await c.evaluate(()=>closeSheet());sq.length=0;const gp=(id)=>({id,user_id:H.UID,membro_id:"mm",operatore_id:H.OP,data:H.oggi(),dove:"Prova",cosa:"x",stato:"da_vedere",lavoro_id:H.D.gest_lavori[0].id,extra:{solo_spese:true}});
   Object.assign(c.S.db,{gest_giornate_proposte:[gp("g1"),gp("g2")],gest_ore:[],gest_rapportini:[],gest_spese:[],gest_foto:[],gest_timbrature:[],gest_lavori:H.D.gest_lavori});
   await c.evaluate(async()=>{document.getElementById("tab-giornate").click();await renderGiornate()});await c.waitForTimeout(1500);
   await c.evaluate(()=>giorProApprova("g1"));await c.waitForTimeout(1200);v(w+" capo approva: avviso",sq.length===1&&sq[0].tipo==="esito"&&sq[0].id==="g1",[sq,await c.t("#gior-msg")]);
   await c.click('[data-gior="pro-no"]');await c.waitForTimeout(500);await c.click("#tif-box .tif-no");await c.waitForTimeout(400);v(w+" Annulla: non scarta e si puo' ripremere",sq.length===1&&c.S.db.gest_giornate_proposte[1].stato==="da_vedere"&&await c.evaluate(()=>!document.querySelector('[data-gior="pro-no"]').disabled));
   await c.click('[data-gior="pro-no"]');await c.waitForTimeout(500);await c.fill("#tif-box textarea",'Eri dai "Bianchi" <b>');await c.foto("av-4-scarta-"+w);v(w+" finestrella: microfono, dentro lo schermo",await c.evaluate(()=>{const b=document.querySelector("#tif-box").getBoundingClientRect();return !!document.querySelector("#tif-box .dt-mic")&&b.left>=0&&b.right<=innerWidth}));await c.click("#tif-box .tif-si");await c.waitForTimeout(1200);{const g=c.S.db.gest_giornate_proposte[1];v(w+" capo scarta: avviso e perche'",sq.length===2&&sq[1].id==="g2"&&g.stato==="scartata"&&g.extra.motivo==='Eri dai "Bianchi" <b>'&&g.extra.solo_spese===true,[sq,g])}
   sq.length=0;c.S.db.gest_giornate_proposte=[gp("g3")];await c.evaluate(()=>renderGiornate());c.S.guasto=(t,m)=>t==="gest_giornate_proposte"&&m==="PATCH";await c.click('[data-gior="pro-no"]');await c.waitForTimeout(400);await c.click("#tif-box .tif-si");await c.waitForTimeout(700);v(w+" senza perche': niente motivo",!("motivo" in c.S.db.gest_giornate_proposte[0].extra));v(w+" scarto non salvato: silenzio",sq.length===0,sq);c.S.guasto=null}
  if(w===1440){/* lavoro nuovo e lavoro dato a un altro */
   await c.evaluate(()=>closeSheet());sq.length=0;const j=async(ed,html)=>c.evaluate(async([ed,html])=>{const d=document.createElement("div");d.id="prova-j";d.innerHTML=html;document.body.appendChild(d);editing=ed;try{await saveJob()}catch(e){window.__e=String(e)}d.remove();return window.__e},[ed,html]).catch(e=>String(e));
   const opt='<option value="'+H.OP+'" selected>G</option>';const e1=await j({supa:true},'<input id="j-desc" value="Bagno"><input id="j-data" value="2026-12-24"><input id="j-dove" value="Via 1"><input id="j-imp" value="0"><select id="j-operaio">'+opt+'</select>');await c.waitForTimeout(1200);v("lavoro nuovo con persona: avviso",sq.some(x=>x.tipo==="lavoro"),[sq,e1]);
   /* modifica: suona solo se la persona cambia */
   const mod=async(op,prima)=>{sq.length=0;c.S.db.gest_lavori.splice(0,99,{id:"L1",user_id:H.UID,operatore_id:prima,descrizione:"Bagno",stato:"da_fare",data_fatto:null});const e=await j({realId:"L1",fotos:[],videos:[]},'<input id="j-desc" value="Bagno"><input id="j-dove" value="Via 1"><input id="j-data" value="2026-12-24"><select id="j-dip"><option value="'+op+'" selected>x</option></select><select id="j-cli"><option value="" selected></option></select><div id="j-stato"><button class="on" data-v="da_fare"></button></div><input id="j-imp" value="0"><input id="j-svolto"><input id="j-note"><input id="j-ore" value="0">');await c.waitForTimeout(1200);return[sq.length,e,c.S.db.gest_lavori[0].operatore_id]};
   let z=await mod(H.OP,null);v("lavoro dato adesso: avviso",z[0]===1&&z[2]===H.OP,z);z=await mod(H.OP,H.OP);v("stessa persona: silenzio",z[0]===0,z);z=await mod(H.OP,"op2");v("passato a un altro: avviso",z[0]===1,z);z=await mod("",H.OP);v("tolto a tutti: silenzio",z[0]===0,z);}
  await c.close()}
 await H.chiudi()}
(async()=>{await server();const s=ok;console.log("server: "+ok+" verdi, "+ko+" rosse");if(!process.argv.includes("server"))await pagine();console.log((ko?"❌ ":"✅ ")+ok+" verdi, "+ko+" rosse");process.exit(ko?1:0)})().catch(e=>{console.error(e);process.exit(1)});
