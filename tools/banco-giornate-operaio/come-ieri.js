/* 23 dic 2026 — banco «COME IERI» (js/op-come-ieri.js): quando si vede, cosa propone, cosa manda, senza rete.
   Uso: CHROME=... node come-ieri.js   (foto in FOTO, default /tmp/foto-giornate) */
const A=require("./attrezzo.js");let ok=0,ko=0;
const v=(n,c,x)=>{if(c)ok++;else{ko++;console.log("❌",n,x===undefined?"":JSON.stringify(x).slice(0,500))}};
const g=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const GG=["domenica","lunedì","martedì","mercoledì","giovedì","venerdì","sabato"],nome=n=>GG[new Date(g(n)+"T12:00").getDay()];
const L1="00000000-0000-4000-8000-000000000901";
let k=0;const pr=(n,o)=>({id:"pr"+(++k),user_id:A.UID,membro_id:A.UID,operatore_id:A.OP,data:g(n),dove:"Casa Rossi",cosa:"Massetto del soggiorno",stato:"da_vedere",lavoro_id:L1,extra:{spese:[{importo:9,cosa:"viti"}],foto:[{path:"a"}],bolle:[]},...o});
const or=(n,o)=>({data:g(n),ore:8,cantiere:"Lavoro 1",rapportino_id:"r"+(++k),...o});
async function apri(prop,ore,o){o=o||{};let O=ore||[];const p=await A.apri(Object.assign({w:375,h:760},o,{db:Object.assign({gest_giornate_proposte:prop||[]},o.db||{}),rpcs:{gest_mie_giornate:a=>O.filter(x=>x.data>=a.p_da&&x.data<a.p_a)}}));
 p.ore=x=>{O=x};await p.evaluate(()=>{window.__s=[];if(window.avvSquadra)window.avvSquadra.suona=async(a,b)=>{window.__s.push([a,b]);return 1}});await p.evaluate(()=>window.opCasaApri&&opCasaApri("giornate"));await p.waitForTimeout(500);return p;}
const mandate=p=>p.S.ins.filter(x=>x[0]==="gest_giornate_proposte").flatMap(x=>x[1]);
(async()=>{await A.avvia();let p,t,m;
 const vis=async(n,prop,ore,atteso,o)=>{const q=await apri(prop,ore,o);const t=await q.t("#ci-btn");if(t)v(n+": nel riquadro «Oggi», sopra «Segna la giornata»",await q.evaluate(()=>!!document.querySelector("#og-oggi #ci-btn")&&document.getElementById("ci-btn").offsetHeight>40&&document.getElementById("ci-btn").getBoundingClientRect().bottom<=document.getElementById("og-segna").getBoundingClientRect().top));v(n,atteso===null?t===null:!!t&&atteso.test(t),t);v(n+": nessun errore",!((await q.err())||[]).length,await q.err());await q.context().close();};
 /* quando si vede */
 await vis("ieri mandata",[pr(-1)],[],/^Come ieri Casa Rossi · Massetto del soggiorno$/);
 await vis("ieri approvata",[pr(-1,{stato:"approvata"})],[or(-1)],/^Come ieri Casa Rossi · Massetto/);
 await vis("tre giorni fa",[pr(-3)],[],new RegExp("^Come "+nome(-3)+" Casa Rossi"));
 await vis("sette giorni fa si'",[pr(-7)],[],new RegExp("^Come "+nome(-7)));
 await vis("otto giorni fa no",[pr(-8)],[or(-8)],null);
 await vis("mai lavorato",[],[],null);
 await vis("oggi gia' mandata",[pr(-1),pr(0)],[],null);
 await vis("oggi scritta dal capo",[pr(-1)],[or(0)],null);
 await vis("oggi scartata: si corregge quella",[pr(-1),pr(0,{stato:"scartata"})],[],null);
 await vis("oggi solo scontrini: si vede",[pr(-1),pr(0,{extra:{solo_spese:true}})],[],/^Come ieri/);
 await vis("ieri solo scontrini: vale l'altro ieri",[pr(-1,{extra:{solo_spese:true}}),pr(-2)],[],new RegExp("^Come "+nome(-2)));
 await vis("ieri scartata: niente",[pr(-1,{stato:"scartata"}),pr(-2)],[],null);
 await vis("ieri scartata ma il capo l'ha scritta lui",[pr(-1,{stato:"scartata"})],[or(-1)],/^Come ieri Lavoro 1$/);
 await vis("approvata e poi tolta dal capo: niente",[pr(-1,{stato:"approvata"})],[],null);
 await vis("scritta dal capo: solo il posto",[],[or(-1)],/^Come ieri Lavoro 1$/);
 await vis("la sua nota c'e'",[],[or(-1,{rapportino_id:"rx"})],/^Come ieri Lavoro 1 · Tolto il battiscopa$/,{db:{gest_rapportini:[{id:"rx",note:"Tolto il battiscopa\nmattina"}]}});
 await vis("approvata con un altro nome: non si raddoppia",[pr(-1,{stato:"approvata",dove:"Rossi Mario"})],[or(-1,{cantiere:"Casa di Rossi"})],/^Come ieri Rossi Mario · Massetto/);
 await vis("la sua approvata + una del capo: due posti",[pr(-1,{stato:"approvata",dove:"Lavoro 1"})],[or(-1),or(-1,{cantiere:"Via Verdi"})],/^Come ieri Lavoro 1 \+ Via Verdi$/);
 await vis("senza «Lavori» niente",[pr(-1)],[],null,{perm:{...A.TUTTI,lavori:false}});
 await vis("rete lenta",[pr(-1)],[],/^Come ieri/,{lento:900,attesa:12000});
 await vis("il testo non diventa codice",[pr(-1,{dove:"<img src=x onerror=alert(1)>"})],[],/<img src=x/);
 /* due tocchi */
 p=await apri([pr(-1)],[]);await p.foto("ci-casa");await p.click("#ci-btn");await p.waitForTimeout(400);await p.foto("ci-uno");t=await p.t(".rv-box");
 v("finestra",/Come ieri/.test(t)&&/Oggi, /.test(t)&&/Casa Rossi Massetto del soggiorno Giornata intera Mezza giornata Manda al capo Cambia/.test(t),t);
 v("niente freccia, timbratura o avviso",await p.evaluate(()=>["#rv-indietro","#rv-ov #tmb-card","#rv-ov #op-avviso-sera"].every(i=>!document.querySelector(i)||!document.querySelector(i).offsetWidth)));
 v("testi da 13 in su",await p.evaluate(()=>[...document.querySelectorAll("#ci-btn *,.rv-box *")].filter(e=>e.offsetWidth&&!e.children.length&&e.textContent.trim()&&parseFloat(getComputedStyle(e).fontSize)*.88<13).map(e=>e.textContent)).then(x=>!x.length));
 await p.dblclick('[data-ci="manda"]').catch(()=>{});await p.waitForTimeout(1500);m=mandate(p);
 v("mandata una volta, di oggi, senza foto ne' spese",m.length===1&&m[0].data===g(0)&&m[0].dove==="Casa Rossi"&&m[0].cosa==="Massetto del soggiorno"&&m[0].lavoro_id===L1&&m[0].operatore_id===A.OP&&!m[0].extra.ore&&!m[0].extra.spese.length&&!m[0].extra.foto.length,m);
 v("suona al capo una volta",(await p.evaluate(()=>window.__s)).join()==="giornata,"+m[0].id,await p.evaluate(()=>window.__s));
 v("dopo: finestra chiusa e pulsante via",await p.evaluate(()=>document.getElementById("rv-ov").classList.contains("hidden"))&&await p.t("#ci-btn")===null);
 await p.waitForTimeout(2500);await p.evaluate(()=>window.opCasaApri?window.opCasaApri("giornate"):document.querySelector('[data-oh="giornate"]').click());await p.waitForTimeout(1200);
 v("si legge in «Le mie giornate»",/aspetta il capo/.test(await p.t("#mie-giornate")));
 await p.click('#mie-giornate [data-mg="butta"]');await p.waitForTimeout(400);await p.click(".tif-si");await p.waitForTimeout(1500);v("buttata via: il pulsante torna",/^Come ieri/.test(await p.t("#ci-btn")||""));
 v("nessun errore",!((await p.err())||[]).length,await p.err());await p.context().close();
 /* cambia, mezza, X */
 p=await apri([pr(-1,{extra:{ore:4}})],[]);await p.click("#ci-btn");await p.waitForTimeout(300);v("ieri mezza: oggi mezza",await p.t('.ci-c .gc-mz .on')==="Mezza giornata");
 await p.click('[data-ci="cambia"]');await p.waitForTimeout(500);await p.foto("ci-cambia");v("microfono",!!await p.$(".dt-box:has(#ci-c0) .dt-mic"));
 await p.fill("#ci-c0","Intonaco");await p.click('[data-ci="intera"]');v("quello scritto resta",await p.inputValue("#ci-c0")==="Intonaco");
 await p.click("#rv-x");await p.waitForTimeout(400);v("la X chiede",!!await p.$(".tif-si"));await p.click(".tif-no");await p.waitForTimeout(300);
 await p.fill("#ci-d0","");await p.click('[data-ci="manda"]');v("senza posto non manda",/Scrivi in quale cantiere/.test(await p.t(".rv-box"))&&!mandate(p).length);
 await p.fill("#ci-d0","Via Milano 3");await p.click('[data-ci="manda"]');await p.waitForTimeout(1200);m=mandate(p);v("cambiata: posto nuovo, senza il lavoro vecchio",m.length===1&&m[0].dove==="Via Milano 3"&&m[0].cosa==="Intonaco"&&m[0].lavoro_id===null&&!m[0].extra.ore,m);await p.context().close();
 /* X senza scrivere, freccia del telefono, poi «Segna la giornata» com'era */
 p=await apri([pr(-1)],[]);await p.click("#ci-btn");await p.waitForTimeout(700);await p.goBack();await p.waitForTimeout(500);v("la freccia chiude senza chiedere",await p.evaluate(()=>document.getElementById("rv-ov").classList.contains("hidden"))&&!await p.$(".tif-si"));
 await p.click("#oh-mg-mano");await p.waitForTimeout(400);v("poi la giornata a mano e' vuota",!/Come ieri/.test(await p.t(".rv-box")));await p.context().close();
 /* due posti */
 p=await apri([pr(-1,{extra:{ore:4}}),pr(-1,{dove:"Condominio Via Roma",cosa:"Intonaco scale",lavoro_id:null,extra:{ore:4}})],[]);await p.click("#ci-btn");await p.waitForTimeout(400);await p.foto("ci-due");
 await p.click('[data-ci="manda"]');await p.waitForTimeout(1200);m=mandate(p);v("due posti: due mezze",m.length===2&&m.every(x=>x.extra.ore===4&&x.data===g(0))&&(await p.evaluate(()=>window.__s)).length===1,m);await p.context().close();
 p=await apri([pr(-1),pr(-1,{dove:"Via Roma",cosa:"Scale"})],[]);await p.click("#ci-btn");await p.click('[data-ci="cambia"]');await p.click('[data-ci="via"][data-i="0"]');await p.waitForTimeout(200);v("tolto un posto",!await p.$(".ci-via")&&await p.inputValue("#ci-d0")==="Via Roma");await p.click('[data-ci="manda"]');await p.waitForTimeout(1200);m=mandate(p);v("ne manda uno",m.length===1&&m[0].dove==="Via Roma",m);await p.context().close();
 /* dal capo: scrive il lavoro */
 p=await apri([],[or(-1)]);await p.click("#ci-btn");await p.waitForTimeout(500);await p.foto("ci-capo");await p.fill("#ci-c0","Posato il battiscopa");await p.click('[data-ci="manda"]');await p.waitForTimeout(1200);m=mandate(p);v("dal capo: posto, lavoro e testo suo",m.length===1&&m[0].dove==="Lavoro 1"&&m[0].lavoro_id===L1&&m[0].cosa==="Posato il battiscopa",m);await p.context().close();
 /* intanto il capo ha scritto oggi */
 p=await apri([pr(-1)],[]);await p.click("#ci-btn");p.ore([or(0)]);await p.click('[data-ci="manda"]');await p.waitForTimeout(1200);v("intanto l'ha scritta il capo: non si raddoppia",!mandate(p).length&&/c'è già/.test(await p.t("#toast")),await p.t("#toast"));await p.context().close();
 /* il database dice no */
 p=await apri([pr(-1)],[]);p.S.guasto=(t,m)=>t==="gest_giornate_proposte"&&m==="POST";await p.click("#ci-btn");await p.click('[data-ci="manda"]');await p.waitForTimeout(900);v("errore: resta aperta e lo dice",/Non mandata/.test(await p.t(".rv-box"))&&await p.evaluate(()=>!document.querySelector('[data-ci="manda"]').disabled));
 p.S.guasto=null;await p.click('[data-ci="manda"]');await p.waitForTimeout(1200);v("riprova: parte",mandate(p).length===1);await p.context().close();
 /* senza rete */
 p=await apri([pr(-1)],[]);p.S.rete=false;await p.click("#ci-btn");await p.click('[data-ci="manda"]');await p.waitForTimeout(9000);v("senza rete: salvata",/^Giornata di oggi salvata Parte quando torna la rete$/.test(await p.t("#ci-btn")||"")&&await p.evaluate(()=>JSON.parse(localStorage.getItem("op_come_ieri_coda_v1")).length)===1,await p.t("#ci-btn"));await p.foto("ci-senza-rete");
 p.S.rete=true;await p.evaluate(()=>window.dispatchEvent(new Event("online")));await p.waitForTimeout(4000);m=mandate(p);v("torna la rete: parte una volta e suona",m.length===1&&m[0].data===g(0)&&await p.evaluate(()=>localStorage.getItem("op_come_ieri_coda_v1"))===null&&(await p.evaluate(()=>window.__s)).length===1&&await p.t("#ci-btn")===null,m);
 await p.evaluate(()=>opDimentica());v("«Esci» cancella",await p.evaluate(()=>localStorage.getItem("op_come_ieri_viste_v1"))===null);await p.context().close();
 /* computer */
 p=await apri([pr(-1)],[],{w:1440,h:900});await p.foto("ci-pc");await p.click("#ci-btn");await p.waitForTimeout(400);await p.foto("ci-pc-uno");v("computer: niente esce di lato",await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await p.context().close();
 await A.chiudi();console.log(ko?"⛔ "+ko+" rosse,":"✅",ok,"verdi");process.exit(ko?1:0)})().catch(e=>{console.error(e);process.exit(1)});
