/* 23 dic 2026 — freccia del telefono · foto grandi · app senza rete · niente importi · ultimi posti */
const A=require("./attrezzo.js"),fs=require("fs");let ok=0,ko=0;
const v=(t,c,x)=>{c?ok++:ko++;console.log((c?"  ok  ":"  ROSSO ")+t+(c?"":"  → "+JSON.stringify(x)));};
const su=(p,s)=>p.evaluate(s=>{const e=document.querySelector(s);return !!e&&!e.classList.contains("hidden")&&getComputedStyle(e).display!=="none"},s);
const via=async p=>{await p.waitForTimeout(700);await p.evaluate(()=>history.back());await p.waitForTimeout(900);};
(async()=>{await A.avvia();
 const cap={id:"f1",user_id:A.UID,lavoro_id:A.lav(1).id,tipo:"da_fare",storage_path:"x/capo1.png",created_at:new Date().toISOString(),eliminato_il:null};
 const foto=[cap,Object.assign({},cap,{id:"f2",storage_path:"x/capo2.png"}),Object.assign({},cap,{id:"f3",tipo:"fatto",storage_path:"x/mia.png"})];
 console.log("\nNiente importi sul telefono");
 let sel="";let p=await A.apri({db:{gest_foto:foto},attesa:1});p.on("request",r=>{if(/gest_lavori\?/.test(r.url())&&r.method()==="GET")sel=decodeURIComponent(new URL(r.url()).searchParams.get("select"))});await p.reload();await p.waitForTimeout(5000);
 v("chiede solo le colonne che servono",sel&&!/\*|importo|fatt_|num_fatt|_fatt_/.test(sel)&&/dove_geo/.test(sel),sel);

 console.log("\nFreccia del telefono");
 await p.click('[data-oh="lavori"]');await p.waitForTimeout(400);await p.click('#op-lista [data-cn="apri"]');await p.waitForTimeout(1200);
 v("il lavoro è aperto",await su(p,"#view-lavoro"));
 await p.click("#lv-foto-capo img");await p.waitForTimeout(300);v("la foto del capo si apre grande",await su(p,"#op-fg"));
 v("2 foto nel gruppo",/1 di 2/.test(await p.t("#op-fg")),await p.t("#op-fg"));await p.click('[data-fg="1"]');v("la prossima",/2 di 2/.test(await p.t("#op-fg")));
 await p.click("#op-fg .fg-c img");await p.waitForTimeout(200);v("un tocco ingrandisce",await p.evaluate(()=>document.getElementById("op-fg").classList.contains("gr")));await p.click("#op-fg .fg-c img");
 if(process.env.FOTO)await p.foto("foto-grande");
 await via(p);v("freccia: chiude la foto, resta il lavoro",!(await su(p,"#op-fg"))&&await su(p,"#view-lavoro"));
 await via(p);v("freccia: dal lavoro all'elenco",!(await su(p,"#view-lavoro"))&&await p.evaluate(()=>document.body.classList.contains("oh-sez")));
 await via(p);v("freccia: dall'elenco alla casa",await p.evaluate(()=>document.body.classList.contains("oh-casa")));
 await p.click("#btn-rapido");await p.waitForTimeout(500);await p.click('[data-tipo="completa"]');await p.waitForTimeout(500);
 const passo=()=>p.evaluate(()=>RV.passo);const p1=await passo();
 await p.evaluate(()=>{if(RV.passo===2)document.querySelector("#rv-corpo [data-lav]").click()});await p.waitForTimeout(500);await p.fill("#gc-cosa","prova muro");
 await via(p);v("freccia: un passo indietro, non fuori",await passo()===2,await passo());
 await p.evaluate(()=>document.querySelector("#rv-corpo [data-lav]").click());await p.waitForTimeout(400);v("quello scritto c'è ancora",await p.inputValue("#gc-cosa")==="prova muro");
 await via(p);await via(p);v("freccia: prima schermata",await passo()===1,await passo());await via(p);v("freccia: chiede prima di buttare",await su(p,"#tif-ov"));
 await via(p);v("freccia sulla domanda: si continua",!(await su(p,"#tif-ov"))&&await su(p,"#rv-ov"));
 await p.click("#rv-x");await p.waitForTimeout(300);await p.click(".tif-si");await p.waitForTimeout(1500);
 v("chiuso con la X: la storia è pulita",await p.evaluate(()=>!(history.state&&history.state.opStrato)));
 await p.click('[data-oh="lavori"]');await p.waitForTimeout(500);await p.click("#oh-back");await p.waitForTimeout(700);v("«←» in alto torna alla casa al primo tocco",await p.evaluate(()=>document.body.classList.contains("oh-casa")));
 v("niente errori",!(await p.err()).length,await p.err());

 console.log("\nSenza lavori: la «‹» non gira a vuoto · ultimi posti");
 p=await A.apri({db:{gest_lavori:[]}});
 for(const [d,i] of [["Via Roma 12","5"],["Villa Rossi","7,50"]]){await p.click('[data-oh="spese"]');await p.waitForTimeout(500);await p.fill("#gc-dove",d);await p.fill("#gc-imp-0",i);await p.click("#gc-manda");await p.waitForTimeout(1500);}
 await p.click('[data-oh="spese"]');await p.waitForTimeout(500);const po=await p.$$eval(".gc-posti button",b=>b.map(x=>x.textContent));v("ultimi posti, in cima l'ultimo",po.join("|")==="Villa Rossi|Via Roma 12",po);
 await p.click(".gc-posti button:nth-child(2)");v("un tocco lo scrive",await p.inputValue("#gc-dove")==="Via Roma 12");await p.foto("spese-posti");
 await p.fill("#gc-dove","");await p.click("#rv-indietro");await p.waitForTimeout(400);if(await su(p,"#tif-ov"))await p.click(".tif-si");await p.waitForTimeout(300);v("«‹» in Spese e bolle esce",!(await su(p,"#rv-ov")));
 await p.click("#btn-rapido");await p.waitForTimeout(400);await p.click('[data-tipo="completa"]');await p.waitForTimeout(500);await p.click("#rv-indietro");await p.waitForTimeout(300);v("«‹» nella giornata torna alla prima",await p.evaluate(()=>RV.passo)===1);

 console.log("\nSpese approvate, senza il permesso Pagamenti");
 const M=A.oggi();p=await A.apri({perm:Object.assign({},A.TUTTI,{pagamenti:false}),db:{gest_giornate_proposte:[{id:"g1",user_id:A.UID,membro_id:A.UID,operatore_id:A.OP,data:M,dove:"X",stato:"approvata",extra:{solo_spese:true,fatte_spese:true,spese:[{cosa:"viti",importo:19.8}]}}]}});
 await p.click('[data-oh="giornate"]');await p.waitForTimeout(1200);const sp=await p.t("#oh-sp-elenco");v("la spesa approvata resta",/viti/.test(sp)&&!/aspetta/.test(sp),sp);await p.foto("mie-giornate",true);

 console.log("\nSenza rete");
 p=await A.apri({db:{gest_foto:foto}});await p.waitForTimeout(1000);
 await p.click("#btn-rapido");await p.waitForTimeout(400);await p.click("#tmb-btn");await p.waitForTimeout(1500);
 v("entrata arrivata",p.S.db.gest_timbrature.length===1);
 p.S.rete=false;await p.reload();await p.waitForTimeout(5000);
 v("si apre lo stesso, col nome",/Giovanni/.test(await p.t("#hd-name"))&&!(await su(p,"#gate")),await p.t());
 v("dice «Manca la rete»",/Manca la rete/.test(await p.t("#op-rete")||""));await p.foto("senza-rete");
 await p.click("#btn-rapido");await p.waitForTimeout(500);v("sa che è già entrato",/Uscita/.test(await p.t("#tmb-btn")),await p.t("#tmb-btn"));
 await p.waitForTimeout(4100);await p.click("#tmb-btn");await p.waitForTimeout(600);v("l'uscita resta in attesa",await p.evaluate(()=>tmbCodaLeggi().length)===1);
 await p.click("#rv-x");await p.click('[data-oh="lavori"]');await p.waitForTimeout(500);v("i lavori ci sono",/Via 1/.test(await p.t("#op-lista")),await p.t("#op-lista"));
 p.S.rete=true;await p.evaluate(()=>window.dispatchEvent(new Event("online")));await p.waitForTimeout(3500);
 v("torna la rete: la striscia sparisce",!(await su(p,"#op-rete")));v("e l'uscita parte da sola",p.S.db.gest_timbrature.length===2&&p.S.db.gest_timbrature[1].tipo==="uscita",p.S.db.gest_timbrature);
 await p.click("#btn-esci");await p.waitForTimeout(1200);v("«Esci» cancella la copia",await p.evaluate(()=>!localStorage.getItem("op_fotografia_v1")));
 console.log("\n"+ok+" buone, "+ko+" rosse");await A.chiudi();process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
