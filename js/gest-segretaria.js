/* ============================================================
   LA TUA SEGRETARIA — 13 dic 2026 (anteprima approvata da Alex)
   Emilia fa le carte da sola: «quando succede X, Emilia fa Y».
   Ogni automatismo ha il suo interruttore: si accende una volta sola.

   Questo file e' SOLO il contenitore: elenco, interruttori, diario.
   Gli automatismi si costruiscono uno per chat. Quando uno e' pronto:
     1) qui sotto in SEG_AUTO mettere  pronto:true
     2) il lavoro vero (server o pagina) guarda gest_segretaria.acceso
        e scrive una riga in gest_segretaria_diario.
   Finche' pronto:false il riquadro dice «In arrivo» e non si accende.

   ⛔ Limiti onesti (scritti in fondo alla pagina): Emilia prepara,
      l'impresa firma; niente SPID su INPS e INAIL.
   ⛔ Pezzi che esistono gia' e vanno COLLEGATI, non rifatti: Scadenzario,
      Promemoria, fatture SDI (gest-sdi.js), firma, lettura fatture
      fornitori da foto, Commercialista (gest-commercialista.js).
   Sql: sql/2026-12-13-segretaria.sql
   ⛔ REGOLA DI FONDO (detta da Alex il 13 dic 2026): artigiani e imprese
      sono bravi con le mani, quello che non si vede non gli resta.
      1) ogni automatismo parte da una cosa che si TOCCA (foto, scontrino,
         pulsante «finito»), mai da un modulo da riempire;
      2) Emilia risponde con cose concrete e parole semplici (quanto, entro
         quando, cosa ha gia' fatto), mai parole da ufficio;
      3) alla fine Emilia dice SEMPRE cosa ha fatto da sola (riga nel diario).
      Frase per vendere: «Tu sai fare il tuo lavoro. Le carte le fa Emilia.»
   Nomi: tutto comincia con «seg» (due const uguali in due file rompono
   il secondo file).
   ============================================================ */
const SEG_AUTO=[
  {id:"pagato",   ico:"💶", quando:"Quando il cliente paga",               fa:"Fattura alla commercialista e segnata «pagata»", costo:"Gratis",          gratis:true,  pronto:true},
  {id:"nonpaga",  ico:"⏰", quando:"Quando il cliente non paga",           fa:"Messaggio gentile a 7 e 15 giorni, lettera di sollecito a 30", costo:"Gratis", gratis:true, pronto:true},
  {id:"scontrino",ico:"🧾", quando:"Foto dello scontrino o della fattura", fa:"Spesa segnata sul lavoro giusto e mandata alla commercialista", costo:"1 credito a foto", gratis:false, pronto:true},
  {id:"finito",   ico:"✅", quando:"Quando un lavoro è finito",            fa:"Fattura pronta da firmare e richiesta di recensione", costo:"Gratis",       gratis:true,  pronto:true},
  {id:"dico",     ico:"🔌", quando:"Quando finisci un impianto",           fa:"Dichiarazione di conformità già compilata, da firmare", costo:"Gratis",     gratis:true,  pronto:true},
  {id:"lettera",  ico:"✉️", quando:"Foto di una lettera (INPS, PEC, multa)", fa:"Ti spiega cosa vogliono e segna la scadenza", costo:"1 credito a foto", gratis:false, pronto:true},
  {id:"cantiere", ico:"🏗️", quando:"Quando apri un cantiere",             fa:"Pacchetto pronto: DURC, visura, patente a crediti, POS, assicurazione", costo:"Gratis", gratis:true, pronto:true},
  {id:"mese",     ico:"📅", quando:"A fine mese",                          fa:"Riassunto alla commercialista: entrate, spese, tasse in arrivo", costo:"Gratis", gratis:true, pronto:true}
];
let segStato={}, segDiario=[], segKo=false, segComm=null;

function segData(s){
  try{return new Date(s).toLocaleDateString("it-IT",{day:"numeric",month:"short"}).replace(".","");}catch(e){return "";}
}

async function segCarica(){
  segStato={}; segDiario=[]; segKo=false; segComm=null;
  if(typeof sb==="undefined"||!sb)return;
  const uid=(typeof sbUid!=="undefined"&&sbUid)||window.sbUid; if(!uid)return;
  /* n. 1 «pagato»: a chi va (l'email del commercialista in Dati azienda → Commercialista) */
  try{
    const r=await sb.from("gest_azienda").select("comm_email").eq("user_id",uid).maybeSingle();
    if(r&&!r.error)segComm=String(r.data&&r.data.comm_email||"").trim();
  }catch(e){}
  try{
    const r=await sb.from("gest_segretaria").select("automatismo,acceso,acceso_il").eq("user_id",uid);
    if(!r||r.error)segKo=true;
    (r&&r.data||[]).forEach(x=>{segStato[x.automatismo]=x;});
  }catch(e){segKo=true;}
  try{
    const r=await sb.from("gest_segretaria_diario").select("id,automatismo,testo,creato,link_id").eq("user_id",uid).order("creato",{ascending:false}).limit(30);
    if(!r||r.error)segKo=true;
    segDiario=r&&r.data||[];
  }catch(e){segKo=true;}
}

function segCard(a){
  const st=segStato[a.id]||{}, on=a.pronto&&!!st.acceso;
  const ultima=segDiario.find(d=>d.automatismo===a.id);
  const destra=a.pronto
    ? '<div class="seg-int"><button type="button" class="seg-sw'+(on?' on':'')+'" data-seg-sw="'+a.id+'" role="switch" aria-checked="'+(on?'true':'false')+'" aria-label="'+esc(a.quando)+'"></button><span class="seg-sw-t">'+(on?'Accesa':'Spenta')+'</span></div>'
    : '<div class="seg-int"><span class="seg-tag seg-inarr">In arrivo</span></div>';
  return '<div class="seg-card'+(on?' on':'')+(a.pronto?'':' arrivo')+'">'
    + '<div class="seg-r1"><div class="seg-ico">'+a.ico+'</div>'
    +   '<div class="seg-cosa"><div class="seg-quando">'+esc(a.quando)+'</div><div class="seg-fa">'+esc(a.fa)+'</div></div>'
    +   destra+'</div>'
    + '<div class="seg-r2"><span class="seg-tag '+(a.gratis?'seg-gratis':'seg-costa')+'">'+esc(a.costo)+'</span></div>'
    + (on&&a.id==="scontrino"?segScoBottoni():'')
    + (on&&a.id==="mese"?segMeseBottone():'')
    + (on&&(a.id==="pagato"||a.id==="scontrino"||a.id==="mese")&&segComm!==null?segAChi():'')
    + (on&&a.id==="lettera"?segLetBottoni():'')
    + (on&&a.id==="nonpaga"?segNpBottone():'')
    + (on&&a.id==="dico"?segDicoBottone():'')
    + (on&&ultima?'<div class="seg-ultima">Ultima cosa: <b>'+segData(ultima.creato)+'</b> — '+esc(ultima.testo)+'</div>':'')
    + '</div>';
}

/* n. 1 «pagato»: dice a chi va, o che manca l'email (rosso = c'e' da fare) */
function segAChi(){
  const ok=/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[a-z]{2,}$/i.test(segComm||"");
  return ok
    ? '<div class="seg-achi">Va a: <b>'+esc(segComm)+'</b> <button type="button" class="seg-link" data-action="commercialista">Cambia</button></div>'
    : '<div class="seg-manca"><span>Manca l\'email della commercialista: per ora non parte niente.</span> <button type="button" class="seg-scrivi" data-action="commercialista">Scrivila</button></div>';
}

function segDisegna(){
  const box=document.getElementById("seg-box"); if(!box)return;
  const cr=(document.getElementById("cnt-crediti")||{}).textContent||"";
  /* senza rete: riquadro rosso con «Riprova», mai «Ancora niente» (regola del banco) */
  const ko=segKo&&typeof nonLettaHTML==="function"?nonLettaHTML("quello che ha fatto Emilia","segretaria"):"";
  const diario=ko?ko:segDiario.length
    ? segDiario.map(d=>'<div class="seg-riga"><span class="seg-data">'+segData(d.creato)+'</span><span>'+esc(d.testo)+'</span></div>').join("")
    : '<div class="seg-vuoto">Ancora niente.</div>';
  /* 13 dic 2026 — dentro «Emilia: soldi e carte» la testa viola la mette js/gest-studio-unite.js (una sola per tutte le linguette) */
  const conTesta=!document.querySelector("#segretaria > .em-testa");
  box.innerHTML=''
    + (conTesta?'<div class="seg-testa"><div class="seg-faccia"></div>'
    +   '<div class="seg-tit"><h2>La tua segretaria <em>Emilia</em></h2><p>Accendi una volta, poi le carte le fa lei.</p></div>'
    +   (cr.trim()?'<a class="seg-cred" href="/ricarica-crediti.html">Crediti: '+esc(cr.trim())+'</a>':'')
    + '</div>':'')
    + '<div class="seg-lista">'+SEG_AUTO.filter(a=>!((a.id==="cantiere"||a.id==="dico")&&segScoStudio())).map(segCard).join("")+'</div>'
    + '<div class="seg-diario"><h3>Cosa ha fatto Emilia</h3>'+diario+'</div>'
    + '<p class="seg-onesto">Emilia prepara, tu firmi. Non entra con lo SPID nei siti di INPS e INAIL.</p>';
}

async function segInterruttore(id){
  const a=SEG_AUTO.find(x=>x.id===id); if(!a||!a.pronto)return;
  const uid=(typeof sbUid!=="undefined"&&sbUid)||window.sbUid; if(!uid)return;
  const ora=!(segStato[id]&&segStato[id].acceso);
  const riga={user_id:uid,automatismo:id,acceso:ora,aggiornato:new Date().toISOString()};
  if(ora)riga.acceso_il=riga.aggiornato;
  const {data,error}=await sb.from("gest_segretaria").upsert(riga,{onConflict:"user_id,automatismo"}).select("automatismo");
  if(error||!data||!data.length){if(typeof toast==="function")toast("⚠️ Non sono riuscita a salvare. Riprova.");return;}
  segStato[id]=Object.assign(segStato[id]||{},riga);
  segDisegna();
  if(typeof toast==="function")toast(ora?"Acceso: da adesso ci pensa Emilia":"Spento");
}

async function renderSegretaria(){
  const box=document.getElementById("seg-box"); if(!box)return;
  if(!box.innerHTML)segDisegna();      /* subito la pagina, poi i dati */
  await segCarica();
  segDisegna();
}
window.renderSegretaria=renderSegretaria;

document.addEventListener("click",e=>{
  const b=e.target.closest&&e.target.closest("[data-seg-sw]");
  if(b){e.preventDefault();segInterruttore(b.getAttribute("data-seg-sw"));}
});

/* ============================================================
   AUTOMATISMO N. 1 — «QUANDO IL CLIENTE PAGA» (13 dic 2026)
   La chiama fattCambiaStato (js/gest-fatture.js) e fpPagato
   (js/gest-fisco.js) DOPO che la fattura e' stata salvata «pagata».
   Se l'interruttore e' acceso: lo STESSO PDF di «Crea il PDF», nel
   deposito privato, poi netlify/functions/segretaria-pagata.js lo manda
   al commercialista (gest_azienda.comm_email, letto dal server) e scrive
   la riga nel diario. Copiato da fmMailManda (js/gest-fattura-manda.js).
   Non blocca niente: se va storto, la fattura resta pagata lo stesso.
   ============================================================ */
window.segPagata=async function(id){
  try{
    if(typeof sb==="undefined"||!sb)return null;
    const uid=(typeof sbUid!=="undefined"&&sbUid)||window.sbUid; if(!uid)return null;
    const r=await sb.from("gest_segretaria").select("acceso").eq("user_id",uid).eq("automatismo","pagato").maybeSingle();
    if(!r||r.error||!r.data||!r.data.acceso)return null;
    const avvisa=t=>{ if(typeof toast==="function")toast(t); };
    const dopo=()=>{ const s=document.getElementById("segretaria"); if(s&&s.classList.contains("active"))renderSegretaria(); };
    /* la fattura in memoria: appena segnata pagata nel database, ma l'oggetto
       in memoria puo' dire ancora «emessa» (il PDF scriverebbe DA SALDARE) */
    let f=(typeof fattCache!=="undefined"?fattCache:[]).find(x=>String(x.id)===String(id));
    if(!f&&typeof renderFatture==="function"){ await renderFatture(); f=fattCache.find(x=>String(x.id)===String(id)); }
    if(!f)return null;
    if(f.stato!=="pagata"){ f.stato="pagata"; if(!f.data_pagata)f.data_pagata=(typeof todayStr==="function"?todayStr():new Date().toISOString().slice(0,10)); }
    const ss=await sb.auth.getSession(), tk=ss&&ss.data&&ss.data.session&&ss.data.session.access_token;
    const chiama=async body=>{
      const rr=await fetch("/.netlify/functions/segretaria-pagata",{method:"POST",
        headers:{"Content-Type":"application/json","Authorization":"Bearer "+(tk||"")},body:JSON.stringify(body)});
      return await rr.json().catch(()=>({}));
    };
    /* senza email non serve fare il PDF: il server scrive solo la riga nel diario */
    const ac=await sb.from("gest_azienda").select("comm_email").eq("user_id",uid).maybeSingle();
    const em=String(ac&&ac.data&&ac.data.comm_email||"").trim();
    if(!/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[a-z]{2,}$/i.test(em)){
      const j=await chiama({fattura_id:id,percorso:""});
      if(j.codice==="senza_email")avvisa("Emilia non l'ha mandata: manca l'email della commercialista");
      dopo(); return j;
    }
    const pdf=await fatturaPdf(id,{blob:true});
    if(!pdf||!pdf.blob){ avvisa("Emilia non è riuscita a fare il PDF"); return null; }
    const percorso=uid+"/email-documenti/seg-"+id+"-"+Date.now()+".pdf";
    const up=await sb.storage.from("gestionale-foto").upload(percorso,pdf.blob,{contentType:"application/pdf",upsert:false});
    if(up.error){ avvisa("Emilia non è riuscita a mandarla: riprova da «Manda al cliente»"); return null; }
    const j=await chiama({fattura_id:id,percorso:percorso});
    if(j.ok&&!j.gia)avvisa("Emilia l'ha mandata alla commercialista ✔");
    else if(!j.ok&&j.codice!=="spenta")avvisa("Emilia non l'ha mandata: "+(j.error||"riprova fra poco"));
    dopo(); return j;
  }catch(e){ return null; }
};

/* ============================================================
   AUTOMATISMO N. 4 — «FOTO DI UNA LETTERA» (13 dic 2026)
   Si TOCCA: «Fotografa la lettera» nella card (o «Lettera» nel pulsante
   ✨ AI, rieFotoLettera in js/gest-riepilogo.js, se l'interruttore e' acceso).
   ⛔ Niente di nuovo sul server: la legge «spiega_lettera» di ai-cantiere
      (la stessa di Contabilita', Haiku 5.5, 1 credito, rimborso se sbaglia).
   ⛔ Niente tabella nuova: la lettera va nei Documenti dell'azienda
      (gest_foto tipo doc_azienda, categoria «Lettere e multe», cartella
      <utente>/documenti/ chiusa ai collaboratori) e la scadenza e' una riga
      di gest_scadenze con documento_id (docAzScadenza in
      js/gest-documenti-azienda.js): cosi' compare da sola in Scadenze,
      Calendario ed email del mattino (30, 7 e 1 giorno prima).
   ⛔ L'AI legge e basta: a scrivere e' la pagina, solo perche' l'utente ha
      ACCESO l'interruttore. Dopo, «Annulla» toglie lettera e scadenza.
   ============================================================ */
let segLetOcc=false;
const SEG_LET_CAT="Lettere e multe";
function segLetBottoni(){
  return '<div class="seg-let">'
    + '<label class="seg-let-btn seg-let-btn--pieno"><span class="seg-let-ic">📷</span><span>Fotografa la lettera</span>'
    +   '<input type="file" accept="image/*" capture="environment" data-seg-lettera hidden></label>'
    + '<label class="seg-let-btn"><span>Scegli foto o PDF</span>'
    +   '<input type="file" accept="image/*,application/pdf" data-seg-lettera hidden></label>'
    + '</div><div class="seg-let-st" id="seg-let-st" aria-live="polite"></div>';
}
function segLetSt(t,err){ const st=document.getElementById("seg-let-st"); if(!st){ if(t&&typeof toast==="function")toast(t); return; } st.className="seg-let-st"+(err?" err":""); st.textContent=t||""; }
function segLetGiorno(ds){ try{return new Date(ds+"T12:00:00").toLocaleDateString("it-IT",{day:"numeric",month:"long",year:(ds.slice(0,4)===String(new Date().getFullYear())?undefined:"numeric")});}catch(e){return ds;} }
function segLetFra(ds){
  const oggi=typeof todayStr==="function"?todayStr():new Date().toISOString().slice(0,10);
  const g=Math.round((new Date(ds+"T12:00:00")-new Date(oggi+"T12:00:00"))/864e5);
  return {g:g, t:g<0?"già passata da "+(-g)+(g===-1?" giorno":" giorni"):g===0?"oggi":g===1?"domani":"fra "+g+" giorni"};
}
/* nomi corti: via quello che sta fra parentesi o dopo la virgola («Comune di X, Corpo di Polizia…» → «Comune di X») */
function segLetCorto(t,max){
  let x=String(t||"").replace(/\s*\([^)]*\)?/g,"").split(/[,;:]/)[0].replace(/\s+/g," ").trim();
  if(x.length>max){ x=x.slice(0,max); const sp=x.lastIndexOf(" "); if(sp>max*0.6)x=x.slice(0,sp); x=x.replace(/[\s,.\-—]+$/,"")+"…"; }
  return x;
}
/* a mano: toLocaleString("it-IT") scrive «1464,00» senza il punto sotto i 10.000 (13 dic 2026, banco del n. 3) */
function segLetEuro(n){ const c=Math.round(Math.abs(+n||0)*100); return ((+n||0)<0?"-":"")+String(Math.floor(c/100)).replace(/\B(?=(\d{3})+(?!\d))/g,".")+","+String(c%100).padStart(2,"0")+" €"; }
/* gli avvisi che arriveranno DAVVERO (come le scadenze dei lavori): 30, 7, 1 giorno prima */
function segLetAvvisi(g){
  const a=[[30,"30 giorni prima"],[7,"7 giorni prima"],[1,"il giorno prima"]].filter(x=>g>=x[0]).map(x=>x[1]);
  return a.length?(a.length===1?a[0]:a.slice(0,-1).join(", ")+" e "+a[a.length-1]):"";
}
async function segLetAccesa(){
  try{
    const uid=(typeof sbUid!=="undefined"&&sbUid)||window.sbUid; if(!uid||typeof sb==="undefined"||!sb)return false;
    const r=await sb.from("gest_segretaria").select("acceso").eq("user_id",uid).eq("automatismo","lettera").maybeSingle();
    return !!(r&&!r.error&&r.data&&r.data.acceso);
  }catch(e){return false;}
}
window.segLetAccesa=segLetAccesa;

/* la foto → la lettura (stessa cura di rieFotoLettera: 1800 px, niente HEIC) */
async function segLettera(file){
  if(!file||segLetOcc)return;
  if(!window.AI||typeof window.AI.cantiere!=="function"||typeof _aicBase64!=="function"){segLetSt("L'assistente non si è caricato: ricarica la pagina (F5).",true);return;}
  let blob=file, tipo=file.type||"";
  if(tipo!=="application/pdf"){
    const p=typeof preparaFileUpload==="function"?await preparaFileUpload(file,{lato:1800,qualita:0.85}):{file:file};
    if(p.errore){segLetSt(p.errore,true);return;}
    blob=p.file; tipo=(p.compressa||!file.type)?"image/jpeg":file.type;
    if(["image/jpeg","image/png","image/webp"].indexOf(tipo)<0){
      if(/heic|heif/i.test(file.type||file.name||"")){segLetSt("Questa foto è in un formato che non riesco a leggere (HEIC). Fai una foto nuova dal pulsante.",true);return;}
      tipo="image/jpeg";
    }
  }
  if(blob.size>5*1024*1024){segLetSt("Il file è troppo grande: massimo 5 MB. Fotografa solo la prima pagina.",true);return;}
  segLetOcc=true; segLetSt("Emilia sta leggendo la lettera… (10 secondi)");
  let d=null;
  try{
    const dati=await _aicBase64(blob);
    d=await window.AI.cantiere("spiega_lettera","Spiegami questa lettera in parole semplici.",{tipo:tipo,dati:dati},true);
  }catch(e){ segLetOcc=false; segLetSt((e&&e.message)||"Non ci sono riuscita. Riprova fra un attimo.",true); return; }
  segLetOcc=false;
  if(!d){segLetSt("");return;}   /* crediti finiti: la finestra l'ha gia' mostrata l'AI */
  if(d.leggibile===false){segLetSt("Non riesco a leggerla: la foto è sfocata o non è una lettera. Rifalla dritta, con più luce, e che si veda tutta la prima pagina.",true);return;}
  segLetSt("");
  await segLetteraFatta(d,blob,tipo);
}

/* Emilia fa le carte: lettera nei Documenti, scadenza, riga nel diario */
window.segLetteraFatta=async function(d,blob,tipo){
  const uid=(typeof sbUid!=="undefined"&&sbUid)||window.sbUid;
  const chi=segLetCorto(d.chi,40), cosa=segLetCorto(d.titolo||d.cosa||"Lettera",50);
  const imp=(d.importo!=null&&isFinite(+d.importo)&&+d.importo>0)?+d.importo:null;
  const data=/^\d{4}-\d{2}-\d{2}$/.test(d.scadenza||"")?d.scadenza:"";
  const fra=data?segLetFra(data):null;
  const nome=(cosa+(chi?" — "+chi:"")+(imp!=null?" ("+segLetEuro(imp)+")":"")).slice(0,120);
  const fatto={docId:null,path:null,scad:false,nome:nome};
  /* 1) la lettera nei Documenti */
  try{
    const est=tipo==="application/pdf"?"pdf":"jpg";
    const path=uid+"/documenti/"+Date.now()+"_lettera."+est;
    const up=await sb.storage.from("gestionale-foto").upload(path,blob,{contentType:tipo});
    if(!up.error){
      const ins=await sb.from("gest_foto").insert({user_id:uid,tipo:"doc_azienda",operatore:"Capo",storage_path:path,
        nome_file:nome,categoria:SEG_LET_CAT,scadenza:(data&&fra.g>=0)?data:null}).select("id");
      if(ins.error||!ins.data||!ins.data.length){ if(typeof _fileOrfano==="function")await _fileOrfano("gestionale-foto",path); }
      else{ fatto.docId=ins.data[0].id; fatto.path=path; }
    }
  }catch(e){}
  /* 2) la scadenza (solo se c'e' una data e non e' gia' passata) */
  if(fatto.docId&&data&&fra.g>=0&&typeof docAzScadenza==="function"){
    try{ fatto.scad=!(await docAzScadenza(fatto.docId,nome,SEG_LET_CAT,data)); }catch(e){}
  }
  /* 3) la riga nel diario: cosa ha fatto Emilia, in parole semplici */
  const pezzi=["Lettera"+(chi?" di "+chi:"")+(imp!=null?": "+segLetEuro(imp):"")+(data?" entro il "+segLetGiorno(data):"")];
  pezzi.push(fatto.docId?"messa nei Documenti":"non salvata");
  if(fatto.scad)pezzi.push("scadenza segnata");
  try{ await sb.from("gest_segretaria_diario").insert({user_id:uid,automatismo:"lettera",testo:pezzi.join(", ").slice(0,300),link_tipo:"documento",link_id:fatto.docId?String(fatto.docId):null}); }catch(e){}
  try{ if(typeof rinfresca==="function")rinfresca("documenti","scadenzario","calendario","riepilogo"); }catch(e){}
  segLetMostra(d,fatto);
  const s=document.getElementById("segretaria"); if(s&&s.classList.contains("active"))renderSegretaria();
};

function segLetMostra(d,fatto){
  const chi=String(d.chi||"").trim(), cosa=String(d.cosa||"").trim();
  /* «vuole» e' la frase corta (13 dic, ai-cantiere); le lettere lette prima non ce l'hanno */
  const vuole=String(d.vuole||"").trim()||String(d.in_breve||"").trim()||cosa;
  const imp=(d.importo!=null&&isFinite(+d.importo)&&+d.importo>0)?+d.importo:null;
  const data=/^\d{4}-\d{2}-\d{2}$/.test(d.scadenza||"")?d.scadenza:"";
  const fra=data?segLetFra(data):null;
  const urg=d.urgenza==="alta"?["rosso","Urgente"]:d.urgenza==="bassa"?["verde","Non urgente"]:["giallo","Da sistemare"];
  const fare=(Array.isArray(d.cosa_fare)?d.cosa_fare:[]).filter(Boolean).slice(0,3);
  const quanto=(imp!=null?"<b>"+segLetEuro(imp)+"</b>":"")+(data?(imp!=null?" entro il ":"Entro il ")+"<b>"+esc(segLetGiorno(data))+"</b> <span class=\"seg-let-fra"+(fra.g<=7?" vicino":"")+"\">("+fra.t+")</span>":"");
  const righe='<div class="seg-let-tre">'
    + '<div class="seg-let-r"><span>Chi scrive</span><b>'+esc(segLetCorto(chi,70)||"Non si legge")+'</b></div>'
    + '<div class="seg-let-r"><span>Cosa vuole</span><b>'+esc(vuole||"—")+'</b></div>'
    + '<div class="seg-let-r"><span>Quanto e quando</span><div>'+(quanto||"Sulla lettera non c'è né un importo né una data.")+'</div></div>'
    + '</div>';
  const fareH=fare.length?'<div class="seg-let-tit">Cosa fare</div><ol class="seg-let-ol">'+fare.map(x=>'<li>'+esc(x)+'</li>').join("")+'</ol>':"";
  const att=d.attenzione?'<div class="seg-let-att"><b>Attenzione</b> '+esc(d.attenzione)+'</div>':"";
  /* cosa ha fatto Emilia: solo le cose fatte davvero */
  const ok=t=>'<li class="ok"><span class="seg-let-v">✔</span><span>'+t+'</span></li>';
  const no=t=>'<li class="no"><span class="seg-let-v">!</span><span>'+t+'</span></li>';
  let fatti="";
  fatti+=fatto.docId?ok("Ho messo la lettera nei <b>Documenti</b>, sotto «"+SEG_LET_CAT+"».")
                   :no("Non sono riuscita a salvare la lettera. Riprova fra poco.");
  if(fatto.scad){
    const av=segLetAvvisi(fra.g);
    fatti+=ok("Ho segnato la scadenza del <b>"+esc(segLetGiorno(data))+"</b> nelle Scadenze e nel Calendario."+(av?" Te la ricordo per email "+av+".":""));
  }else if(data&&fra.g<0){
    fatti+=no("La data scritta è già passata: la scadenza non l'ho segnata. Portala subito alla commercialista.");
  }else if(fatto.docId&&!data){
    fatti+=no("Sulla lettera non c'è una data: la scadenza non l'ho segnata.")
      + '<li class="seg-let-data"><input type="date" id="seg-let-d" aria-label="Quando scade"><button type="button" class="btn-primary" data-seg-let-data="'+esc(String(fatto.docId))+'">Segna questa data</button></li>';
  }
  const titolo='<span class="seg-let-h">Emilia ha letto la lettera</span><span class="fi-urg '+urg[0]+'">'+urg[1]+'</span>';
  openSheetGrande(titolo,
    '<div class="sh-cols"><div class="sh-col"><div class="sh-b"><div class="sh-tit">Cosa dice</div>'+righe+fareH+att+'</div></div>'
    + '<div class="sh-col"><div class="sh-b seg-let-fatto"><div class="sh-tit">Cosa ho già fatto io</div><ul class="seg-let-ul">'+fatti+'</ul>'
    + (fatto.docId?'<button type="button" class="seg-link" data-seg-let-annulla="'+esc(String(fatto.docId))+'">Annulla quello che ho fatto</button>':'')
    + '<p class="sh-nota">Letta dall\'AI: controlla importo e date sulla lettera. Se ti sembra sbagliata, portala alla commercialista.</p></div></div></div>',
    '<button class="btn-primary" data-action="close">Ho capito</button>');
  window._segLetUltima={d:d,fatto:fatto};
}

/* «Segna questa data» quando sulla lettera non c'era */
async function segLetSegna(docId){
  const inp=document.getElementById("seg-let-d"), v=inp&&inp.value;
  if(!v){ if(typeof campoManca==="function")campoManca(inp,"Scegli il giorno in cui scade."); return; }
  const u=window._segLetUltima; const nome=(u&&u.fatto&&u.fatto.nome)||"Lettera";
  const err=await docAzScadenza(docId,nome,SEG_LET_CAT,v);
  if(err){ if(typeof toast==="function")toast("Non salvata: "+err); return; }
  try{ await sb.from("gest_foto").update({scadenza:v}).eq("id",docId).eq("user_id",sbUid).select("id"); }catch(e){}
  if(u){ u.d=Object.assign({},u.d,{scadenza:v}); u.fatto.scad=true; segLetMostra(u.d,u.fatto); }
  try{ if(typeof rinfresca==="function")rinfresca("documenti","scadenzario","calendario","riepilogo"); }catch(e){}
  if(typeof toast==="function")toast("Scadenza segnata ✔");
}

/* «Annulla»: via la lettera e la sua scadenza (col Cestino attivo ci finiscono dentro) */
async function segLetAnnulla(docId){
  if(!(await tiChiedi("Tolgo la lettera dai Documenti e la sua scadenza.",{titolo:"Annullo quello che ho fatto?",si:"Sì, annulla",no:"No",rosso:true})))return;
  const u=window._segLetUltima||{}; const path=u.fatto&&u.fatto.path;
  try{ await sb.from("gest_scadenze").delete().eq("documento_id",docId).eq("user_id",sbUid); }catch(e){}
  const x=await sb.from("gest_foto").delete().eq("id",docId).eq("user_id",sbUid).select("id");
  if(x.error||!x.data||!x.data.length){ if(typeof toast==="function")toast("Non sono riuscita ad annullare. Riprova."); return; }
  if(path&&!(window.cestinoAttivo&&window.cestinoAttivo()))await sb.storage.from("gestionale-foto").remove([path]);
  try{ await sb.from("gest_segretaria_diario").insert({user_id:sbUid,automatismo:"lettera",testo:"Annullato: «"+String(u.fatto&&u.fatto.nome||"lettera").slice(0,120)+"» tolta dai Documenti e dalle Scadenze"}); }catch(e){}
  if(typeof closeSheet==="function")closeSheet();
  try{ if(typeof rinfresca==="function")rinfresca("documenti","scadenzario","calendario","riepilogo"); }catch(e){}
  const s=document.getElementById("segretaria"); if(s&&s.classList.contains("active"))renderSegretaria();
  if(typeof toast==="function")toast("Annullato ✔");
}

document.addEventListener("change",e=>{
  const t=e.target; if(!t||!t.matches||!t.matches("input[data-seg-lettera]"))return;
  const f=t.files&&t.files[0]; t.value=""; if(f)segLettera(f);
});
document.addEventListener("click",e=>{
  const a=e.target.closest&&e.target.closest("[data-seg-let-annulla]");
  if(a){e.preventDefault();segLetAnnulla(a.getAttribute("data-seg-let-annulla"));return;}
  const b=e.target.closest&&e.target.closest("[data-seg-let-data]");
  if(b){e.preventDefault();segLetSegna(b.getAttribute("data-seg-let-data"));}
});

/* ============================================================
   AUTOMATISMO N. 2 — «FOTO DELLO SCONTRINO O DELLA FATTURA» (13 dic 2026)
   Si TOCCA: «Fotografa lo scontrino» nella card (accesa).
   ⛔ Niente di nuovo da leggere: la stessa lettura di «Bolla del cantiere»
      e dei Fornitori (ai-fattura, «dati_fattura_fornitore», 1 credito,
      rimborso se sbaglia). Se ai-fattura non risponde, si legge con
      ai-cantiere come fa ffFotoLeggi.
   ⛔ Niente tabella nuova: la spesa e' una riga di gest_spese (come «Spese»
      nel Lavoro e come gestParlaFoto), la foto va fra i documenti del
      lavoro (gest_foto tipo «documento»), la merce negli Acquisti del mese.
   ⛔ Il LAVORO lo propone Emilia (segScoProponi): quello dove si e' lavorato
      quel giorno (gest_ore), se no l'ultimo dove si e' lavorato nelle due
      settimane prima, se no il lavoro aperto piu' recente. Un tocco per
      cambiarlo: si spostano spesa, foto e merce.
   ⛔ La commercialista: netlify/functions/segretaria-scontrino.js (copiata
      da segretaria-pagata.js), con la foto in allegato. Una volta sola per
      spesa; la riga nel diario la scrive il server.
   ⛔ Stessa spesa gia' segnata (stesso importo, stesso giorno): Emilia NON
      fa niente da sola, chiede «Segna lo stesso».
   ⛔ L'AI legge e basta: a scrivere e' la pagina, solo perche' l'utente ha
      ACCESO l'interruttore. «Annulla» toglie spesa, foto e merce.
   ============================================================ */
let segScoOcc=false, segSco=null;
function segScoStudio(){ try{return typeof ruoloUtente!=="undefined"&&ruoloUtente==="professionista";}catch(e){return false;} }
function segScoLav(){ return segScoStudio()?"pratica":"lavoro"; }
function segScoBottoni(){
  return '<div class="seg-let">'
    + '<label class="seg-let-btn seg-let-btn--pieno"><span class="seg-let-ic">📷</span><span>Fotografa lo scontrino</span>'
    +   '<input type="file" accept="image/*" capture="environment" data-seg-scontrino hidden></label>'
    + '<label class="seg-let-btn"><span>Scegli foto o PDF</span>'
    +   '<input type="file" accept="image/*,application/pdf" data-seg-scontrino hidden></label>'
    + '</div><div class="seg-let-st" id="seg-sco-st" aria-live="polite"></div>';
}
function segScoSt(t,err){ const st=document.getElementById("seg-sco-st"); if(!st){ if(t&&typeof toast==="function")toast(t); return; } st.className="seg-let-st"+(err?" err":""); st.textContent=t||""; }
function segScoNomeLav(l){ return typeof _gNomeLav==="function"?_gNomeLav(l):((l&&(l.descrizione||l.dove))||"Lavoro"); }
function segScoNorm(s){ return String(s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/\b(srl|s r l|spa|s p a|snc|sas|srls)\b/g,"").replace(/[^a-z0-9]+/g," ").trim(); }
function segScoOggi(){ return typeof todayStr==="function"?todayStr():new Date().toISOString().slice(0,10); }
function segScoGiorno(ds){ try{return new Date(ds+"T12:00:00").toLocaleDateString("it-IT",{day:"numeric",month:"long"});}catch(e){return ds;} }

/* i lavori aperti (non finiti), del reparto giusto, i piu' recenti prima.
   ⛔ 14 dic 2026 (collaudo dei 6 insieme): anche quelli FINITI il giorno
   dello scontrino o dopo — quel giorno erano ancora aperti. Prima, chi
   chiudeva il lavoro con «Fatto» (n. 3) e poi fotografava lo scontrino
   della mattina si sentiva dire «Non hai lavori aperti». */
async function segScoLavori(uid,data){
  const r=await sb.from("gest_lavori").select("id,descrizione,dove,stato,mestiere_id,created_at,data_fatto").eq("user_id",uid).is("eliminato_il",null).order("created_at",{ascending:false}).limit(200);
  if(!r||r.error)throw new Error("Non riesco a leggere i tuoi lavori. Riprova.");
  let l=(r.data||[]).filter(x=>x.stato!=="fatto"||(!!data&&!!x.data_fatto&&String(x.data_fatto).slice(0,10)>=data));
  if(typeof _gNelReparto==="function")l=_gNelReparto(l);
  return l;
}
/* il lavoro giusto: dove si e' lavorato quel giorno, se no l'ultimo nelle 2 settimane prima, se no il piu' recente */
async function segScoProponi(uid,lav,data){
  if(!lav.length)return {id:null,perche:""};
  try{
    const da=new Date(data+"T12:00:00"); da.setDate(da.getDate()-14);
    const r=await sb.from("gest_ore").select("lavoro_id,data,ore").eq("user_id",uid).is("eliminato_il",null)
      .in("lavoro_id",lav.map(l=>l.id)).gte("data",da.toISOString().slice(0,10)).lte("data",data);
    const ore=(r&&!r.error&&r.data)||[];
    const quel=ore.filter(o=>o.data===data), som={};
    quel.forEach(o=>{som[o.lavoro_id]=(som[o.lavoro_id]||0)+(+o.ore||0);});
    const top=Object.keys(som).sort((a,b)=>som[b]-som[a])[0];
    if(top)return {id:top,perche:"Ci avete lavorato "+(data===segScoOggi()?"oggi":"il "+segScoGiorno(data))+"."};
    if(ore.length){
      const u=ore.slice().sort((a,b)=>a.data<b.data?1:-1)[0];
      return {id:u.lavoro_id,perche:"È l'ultimo dove avete lavorato ("+segScoGiorno(u.data)+")."};
    }
  }catch(e){}
  return {id:lav[0].id,perche:"È il "+segScoLav()+" aperto più recente."};
}
async function segScoFornitore(uid,nome,piva){
  let lista=(typeof fornCache!=="undefined"&&fornCache&&fornCache.length)?fornCache:null;
  if(!lista){ try{const r=await sb.from("gest_fornitori").select("id,nome,piva").eq("user_id",uid);lista=(r&&r.data)||[];}catch(e){lista=[];} }
  const p=String(piva||"").replace(/\D/g,"");
  if(p.length>=11){const x=lista.find(f=>String(f.piva||"").replace(/\D/g,"")===p);if(x)return x;}
  const n=segScoNorm(nome); if(!n)return null;
  return lista.find(f=>segScoNorm(f.nome)===n)||lista.find(f=>{const m=segScoNorm(f.nome);return m.length>3&&(n.indexOf(m)>=0||m.indexOf(n)>=0);})||null;
}

/* la foto → la lettura (stessa cura di ffFotoLeggi: 1600 px, niente HEIC) */
async function segScontrino(file){
  if(!file||segScoOcc)return;
  if(!window.AI||typeof window.AI.cantiere!=="function"||typeof _aicBase64!=="function"){segScoSt("L'assistente non si è caricato: ricarica la pagina (F5).",true);return;}
  let blob=file, tipo=file.type||"";
  if(tipo!=="application/pdf"){
    const p=typeof preparaFileUpload==="function"?await preparaFileUpload(file,{lato:1600,qualita:0.82}):{file:file};
    if(p.errore){segScoSt(p.errore,true);return;}
    blob=p.file; tipo=(p.compressa||!file.type)?"image/jpeg":file.type;
    if(["image/jpeg","image/png","image/webp"].indexOf(tipo)<0){
      if(/heic|heif/i.test(file.type||file.name||"")){segScoSt("Questa foto è in un formato che non riesco a leggere (HEIC). Fai una foto nuova dal pulsante.",true);return;}
      tipo="image/jpeg";
    }
  }
  if(blob.size>5*1024*1024){segScoSt("Il file è troppo grande: massimo 5 MB. Fotografa solo la prima pagina.",true);return;}
  segScoOcc=true; segScoSt("Emilia sta leggendo lo scontrino… (10 secondi)");
  let d=null;
  try{
    const dati=await _aicBase64(blob);
    const testo="Leggi questo scontrino (o fattura) di un fornitore.";
    try{ d=await window.AI.cantiere("dati_fattura_fornitore",testo,{tipo:tipo,dati:dati},true,"ai-fattura"); }
    catch(e1){ d=await window.AI.cantiere("dati_fattura_fornitore",testo,{tipo:tipo,dati:dati},true); }
  }catch(e){ segScoOcc=false; segScoSt((e&&e.message)||"Non ci sono riuscita. Riprova fra un attimo.",true); return; }
  segScoOcc=false;
  if(!d){segScoSt("");return;}   /* crediti finiti: la finestra l'ha gia' mostrata l'AI */
  if(d.leggibile===false){segScoSt("Non riesco a leggerlo: la foto è sfocata o non è uno scontrino. Rifallo dritto, con più luce, e che si veda il totale.",true);return;}
  segScoSt("");
  await segScontrinoLetto(d,blob,tipo);
}

/* quello che Emilia ha letto → cosa manca? se non manca niente segna subito */
window.segScontrinoLetto=async function(d,blob,tipo){
  const uid=(typeof sbUid!=="undefined"&&sbUid)||window.sbUid;
  const tot=+d.totale;
  const oggi=segScoOggi();
  const data=(/^\d{4}-\d{2}-\d{2}$/.test(d.data||"")&&d.data<=oggi)?d.data:oggi;
  const forn=segLetCorto(d.fornitore,50);
  const cosa=String(d.cosa||"").trim()||"Materiale";
  let lav=[], prop={id:null,perche:""};
  try{ lav=await segScoLavori(uid,data); prop=await segScoProponi(uid,lav,data); }catch(e){ segScoSt((e&&e.message)||"Riprova.",true); return; }
  const fo=await segScoFornitore(uid,d.fornitore,d.partita_iva);
  segSco={d:d,blob:blob,tipo:tipo,uid:uid,importo:(isFinite(tot)&&tot>0)?Math.round(tot*100)/100:null,data:data,
    descr:(cosa+(forn?" — "+forn:"")).slice(0,300),forn:forn,fornId:fo?fo.id:null,
    merce:typeof acqPulisci==="function"?acqPulisci(d.righe):[],lavori:lav,lavId:prop.id,perche:prop.perche,
    fatto:null,doppia:false,mail:null};
  /* la stessa spesa due volte e' una spesa doppia (e una email doppia alla commercialista) */
  if(segSco.importo!=null){
    try{
      const r=await sb.from("gest_spese").select("id").eq("user_id",uid).is("eliminato_il",null).eq("data",data).eq("importo",segSco.importo).limit(1);
      segSco.doppia=!!(r&&!r.error&&r.data&&r.data.length);
    }catch(e){}
  }
  if(segSco.importo!=null&&segSco.lavId&&!segSco.doppia)await segScoSegna();
  else segScoMostra();
};

/* segna davvero: spesa, foto, merce, poi la email alla commercialista */
async function segScoSegna(){
  const S=segSco; if(!S||S.fatto)return;
  const uid=S.uid;
  const f={spesaId:null,fotoId:null,fotoPath:null,acq:[]};
  const riga={user_id:uid,lavoro_id:S.lavId,descrizione:S.descr,importo:S.importo,data:S.data};
  if(S.fornId)riga.fornitore_id=S.fornId;
  const r=await sb.from("gest_spese").insert(riga).select("id");
  if(!r||r.error||!r.data||!r.data.length){ if(typeof toast==="function")toast("⚠️ Spesa non segnata: "+((r&&r.error&&r.error.message)||"riprova")); segScoMostra(); return; }
  f.spesaId=r.data[0].id; S.fatto=f;
  /* la foto fra i documenti del lavoro (come gestParlaFoto) */
  try{
    const est=S.tipo==="application/pdf"?"pdf":"jpg";
    const nome=("scontrino-"+(S.forn||"spesa").replace(/[^a-zA-Z0-9]+/g,"-").slice(0,30)+"-"+S.data+"."+est);
    const path=uid+"/"+S.lavId+"/doc/"+Date.now()+"_"+nome;
    const up=await sb.storage.from("gestionale-foto").upload(path,S.blob,{contentType:S.tipo});
    if(!up.error){
      const ins=await sb.from("gest_foto").insert({user_id:uid,lavoro_id:S.lavId,gest_spesa_id:f.spesaId,tipo:"documento",operatore:"Capo",storage_path:path,nome_file:nome}).select("id");
      if(ins.error||!ins.data||!ins.data.length){ if(typeof _fileOrfano==="function")await _fileOrfano("gestionale-foto",path); }
      else{ f.fotoId=ins.data[0].id; f.fotoPath=path; }
    }
  }catch(e){}
  /* la merce negli Acquisti del mese */
  if(S.merce.length){
    try{
      const mid=typeof curMestiere==="function"?curMestiere():null;
      const righe=S.merce.map(m=>({user_id:uid,mestiere_id:mid,fattura_id:null,fornitore_id:S.fornId||null,lavoro_id:S.lavId,
        data:S.data,descrizione:m.nome,quantita:m.quantita,unita:m.unita||null,prezzo_unitario:m.prezzo_unitario,importo:m.importo}));
      const a=await sb.from("gest_acquisti").insert(righe).select("id");
      if(a&&!a.error&&a.data)f.acq=a.data.map(x=>x.id);
    }catch(e){}
  }
  S.mail=await segScoManda(S);
  /* il server scrive il diario quando decide (mandata, manca email, tetti); se non ha risposto lo scrive la pagina */
  if(!S.mail.ok&&["senza_email","impresa","sito","quota","spenta"].indexOf(S.mail.codice)<0){
    try{ await sb.from("gest_segretaria_diario").insert({user_id:uid,automatismo:"scontrino",testo:("Spesa di "+segLetEuro(S.importo)+(S.forn?" da "+S.forn:"")+" segnata. Alla commercialista non è partita: "+(S.mail.error||"riprova")).slice(0,300),link_tipo:"spesa",link_id:String(f.spesaId)}); }catch(e){}
  }
  try{ if(typeof rinfresca==="function")rinfresca("lavori","giornate","riepilogo","fornitori"); }catch(e){}
  segScoMostra();
  const s=document.getElementById("segretaria"); if(s&&s.classList.contains("active"))renderSegretaria();
}

/* alla commercialista: la foto nel deposito privato, poi il server la manda e scrive il diario */
async function segScoManda(S){
  try{
    const ss=await sb.auth.getSession(), tk=ss&&ss.data&&ss.data.session&&ss.data.session.access_token;
    const ac=await sb.from("gest_azienda").select("comm_email").eq("user_id",S.uid).maybeSingle();
    const em=String(ac&&ac.data&&ac.data.comm_email||"").trim();
    const ok=/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[a-z]{2,}$/i.test(em);
    let percorso="";
    if(ok){
      percorso=S.uid+"/email-documenti/seg-sco-"+S.fatto.spesaId+"-"+Date.now()+"."+(S.tipo==="application/pdf"?"pdf":S.tipo==="image/png"?"png":S.tipo==="image/webp"?"webp":"jpg");
      const up=await sb.storage.from("gestionale-foto").upload(percorso,S.blob,{contentType:S.tipo,upsert:false});
      if(up.error)return {ok:false,error:"non sono riuscita a caricare la foto"};
    }
    const rr=await fetch("/.netlify/functions/segretaria-scontrino",{method:"POST",
      headers:{"Content-Type":"application/json","Authorization":"Bearer "+(tk||"")},
      body:JSON.stringify({spesa_id:S.fatto.spesaId,percorso:percorso})});
    return await rr.json().catch(()=>({ok:false,error:"risposta non valida"}));
  }catch(e){ return {ok:false,error:"rete assente"}; }
}

function segScoMostra(){
  const S=segSco; if(!S)return;
  const L=segScoLav(), Lm=L.charAt(0).toUpperCase()+L.slice(1);
  const lavSel=S.lavori.find(l=>String(l.id)===String(S.lavId));
  const altri=S.lavori.filter(l=>String(l.id)!==String(S.lavId));
  const righe='<div class="seg-let-tre">'
    + '<div class="seg-let-r"><span>Quanto</span>'+(S.importo!=null?'<b class="seg-sco-eur">'+segLetEuro(S.importo)+'</b>'
        :'<div class="seg-sco-imp"><input type="text" inputmode="decimal" id="seg-sco-imp" placeholder="es. 45,30" aria-label="Quanto hai speso"><span>€</span></div>')+'</div>'
    + '<div class="seg-let-r"><span>Da chi</span><b>'+esc(S.forn||"Non si legge")+'</b></div>'
    + '<div class="seg-let-r"><span>Cosa</span><b>'+esc(String(S.d.cosa||"Materiale"))+'</b></div>'
    + '<div class="seg-let-r"><span>Giorno</span><b>'+esc(S.data===segScoOggi()?"Oggi":segScoGiorno(S.data))+'</b></div>'
    + '</div>';
  /* il lavoro: quello proposto grande, gli altri a un tocco */
  let lavH='<div class="sh-b seg-sco-lav"><div class="sh-tit">Su quale '+L+'</div>';
  if(lavSel){
    lavH+='<div class="seg-sco-scelto"><span class="seg-sco-ok">✔</span><b>'+esc(segScoNomeLav(lavSel))+'</b></div>'
      + (S.perche?'<div class="seg-sco-perche">'+esc(S.perche)+'</div>':'');
  }else{
    lavH+='<div class="seg-manca"><span>'+(S.lavori.length?'Tocca il '+L+' giusto.':'Non hai '+L+' aperti: scrivi il nome e lo creo io.')+'</span></div>';
  }
  if(altri.length){
    lavH+='<div class="seg-sco-altri-t">'+(lavSel?'Non è questo? Tocca quello giusto:':'I tuoi '+L+' aperti:')+'</div><div class="seg-sco-chips">'
      + altri.slice(0,6).map(l=>'<button type="button" class="seg-sco-chip" data-seg-sco-lav="'+esc(String(l.id))+'">'+esc(segScoNomeLav(l))+'</button>').join("")+'</div>';
    if(altri.length>6)lavH+='<select class="seg-sco-sel" data-seg-sco-sel aria-label="Altri '+L+'"><option value="">Altri '+L+' ('+(altri.length-6)+')…</option>'
      + altri.slice(6).map(l=>'<option value="'+esc(String(l.id))+'">'+esc(segScoNomeLav(l))+'</option>').join("")+'</select>';
  }
  if(!S.lavori.length&&!S.fatto)lavH+='<input type="text" id="seg-sco-nuovo" class="seg-sco-nuovo" placeholder="Nome del '+L+'" aria-label="Nome del '+L+'">';
  lavH+='</div>';
  /* cosa ha fatto Emilia: solo le cose fatte davvero */
  const ok=t=>'<li class="ok"><span class="seg-let-v">✔</span><span>'+t+'</span></li>';
  const no=t=>'<li class="no"><span class="seg-let-v">!</span><span>'+t+'</span></li>';
  let destra, titolo;
  if(S.fatto){
    const f=S.fatto, m=S.mail||{};
    let fatti=ok("Ho segnato la spesa di <b>"+segLetEuro(S.importo)+"</b> sul "+L+" <b>«"+esc(segScoNomeLav(lavSel))+"»</b>.");
    fatti+=f.fotoId?ok("Ho messo la foto fra i documenti del "+L+"."):no("La foto non sono riuscita a salvarla.");
    if(f.acq.length)fatti+=ok("Ho messo la merce ("+f.acq.length+(f.acq.length===1?" riga":" righe")+") negli Acquisti del mese.");
    if(m.ok&&!m.gia)fatti+=ok("L'ho mandata alla commercialista (<b>"+esc(m.a||"")+"</b>).");
    else if(m.gia)fatti+=ok("Alla commercialista era già stata mandata.");
    else if(m.codice==="senza_email")fatti+=no("Non l'ho mandata alla commercialista: manca la sua email.")+'<li class="seg-let-data"><button type="button" class="seg-scrivi" data-action="commercialista">Scrivi la sua email</button></li>';
    else if(m.codice!=="spenta")fatti+=no("Alla commercialista non è partita: "+esc(m.error||"riprova più tardi")+".");
    titolo='<span class="seg-let-h">Emilia ha segnato la spesa</span>';
    destra='<div class="sh-b seg-let-fatto"><div class="sh-tit">Cosa ho già fatto io</div><ul class="seg-let-ul">'+fatti+'</ul>'
      + '<button type="button" class="seg-link" data-seg-sco-annulla>Annulla quello che ho fatto</button>'
      + '<p class="sh-nota">Letto dall\'AI: controlla l\'importo sullo scontrino.</p></div>';
  }else{
    const motivo=S.doppia?'Ho già una spesa di <b>'+segLetEuro(S.importo)+'</b> del '+esc(segScoGiorno(S.data))+'. Forse l\'hai già fotografato: non ho fatto niente.'
      : S.importo==null?'Non leggo il totale: scrivilo tu.' : 'Dimmi su quale '+L+' va.';
    titolo='<span class="seg-let-h">Emilia ha letto lo scontrino</span>';
    destra='<div class="sh-b seg-let-fatto"><div class="sh-tit">Prima di segnarla</div><ul class="seg-let-ul">'+no(motivo)+'</ul>'
      + '</div>';
  }
  openSheetGrande(titolo,
    '<div class="sh-cols"><div class="sh-col"><div class="sh-b"><div class="sh-tit">Cosa dice</div>'+righe+'</div>'+lavH+'</div>'
    + '<div class="sh-col">'+destra+'</div></div>',
    S.fatto?'<button class="btn-primary" data-action="close">Ho capito</button>'
      :'<button class="btn b-cancel" data-action="close">Annulla</button><button type="button" class="btn-primary" data-seg-sco-vai>'+(S.doppia?'Segna lo stesso':'Segna la spesa')+'</button>');
}

/* un tocco su un altro lavoro: prima di segnare cambia la scelta, dopo sposta spesa, foto e merce */
async function segScoCambia(id){
  const S=segSco; if(!S||!id)return;
  if(!S.fatto){ S.lavId=id; S.perche=""; segScoMostra(); return; }
  const f=S.fatto;
  const r=await sb.from("gest_spese").update({lavoro_id:id}).eq("id",f.spesaId).eq("user_id",S.uid).select("id");
  if(!r||r.error||!r.data||!r.data.length){ if(typeof toast==="function")toast("⚠️ Non sono riuscita a spostarla. Riprova."); return; }
  try{ if(f.fotoId)await sb.from("gest_foto").update({lavoro_id:id}).eq("id",f.fotoId).eq("user_id",S.uid).select("id"); }catch(e){}
  try{ if(f.acq.length)await sb.from("gest_acquisti").update({lavoro_id:id}).in("id",f.acq).eq("user_id",S.uid).select("id"); }catch(e){}
  S.lavId=id; S.perche="";
  const nome=segScoNomeLav(S.lavori.find(l=>String(l.id)===String(id)));
  try{ await sb.from("gest_segretaria_diario").insert({user_id:S.uid,automatismo:"scontrino",testo:("Spesa di "+segLetEuro(S.importo)+" spostata su «"+nome+"»").slice(0,300),link_tipo:"spesa",link_id:String(f.spesaId)}); }catch(e){}
  try{ if(typeof rinfresca==="function")rinfresca("lavori","riepilogo"); }catch(e){}
  segScoMostra();
  if(typeof toast==="function")toast("Spostata su «"+nome+"» ✔");
  const s=document.getElementById("segretaria"); if(s&&s.classList.contains("active"))renderSegretaria();
}

/* «Segna la spesa» quando mancava l'importo o il lavoro (o era doppia) */
async function segScoVai(btn){
  const S=segSco; if(!S||S.fatto)return;
  if(S.importo==null){
    const inp=document.getElementById("seg-sco-imp");
    const n=parseFloat(String(inp&&inp.value||"").replace(/[^\d,.-]/g,"").replace(/\.(?=\d{3}(\D|$))/g,"").replace(",","."));
    if(!(isFinite(n)&&n>0)){ if(typeof campoManca==="function")campoManca(inp,"Scrivi quanto hai speso, per esempio 45,30."); return; }
    S.importo=Math.round(n*100)/100;
  }
  if(!S.lavId){
    const nu=document.getElementById("seg-sco-nuovo"), v=nu&&nu.value.trim();
    if(!v){ if(nu&&typeof campoManca==="function")campoManca(nu,"Scrivi il nome del "+segScoLav()+"."); else if(typeof toast==="function")toast("Tocca il "+segScoLav()+" giusto."); return; }
    const mid=typeof curMestiere==="function"?curMestiere():null;
    const r=await sb.from("gest_lavori").insert({user_id:S.uid,mestiere_id:mid,descrizione:v.slice(0,120),stato:"in_corso",data_prevista:S.data}).select("id,descrizione,dove,stato,mestiere_id");
    if(!r||r.error||!r.data||!r.data.length){ if(typeof toast==="function")toast("Non riesco a creare il "+segScoLav()+". Riprova."); return; }
    S.lavori.unshift(r.data[0]); S.lavId=r.data[0].id;
  }
  if(btn){btn.disabled=true;btn.textContent="Segno…";}
  await segScoSegna();
}

/* «Annulla»: via spesa, foto e merce (col Cestino attivo ci finiscono dentro) */
async function segScoAnnulla(){
  const S=segSco; if(!S||!S.fatto)return;
  const m=S.mail||{};
  const testo="Tolgo la spesa di "+segLetEuro(S.importo)+", la foto e la merce."+(m.ok?" La email alla commercialista è già partita: dille tu di non contarla.":"");
  if(!(await tiChiedi(testo,{titolo:"Annullo quello che ho fatto?",si:"Sì, annulla",no:"No",rosso:true})))return;
  const f=S.fatto;
  const x=await sb.from("gest_spese").delete().eq("id",f.spesaId).eq("user_id",S.uid).select("id");
  if(x.error||!x.data||!x.data.length){ if(typeof toast==="function")toast("Non sono riuscita ad annullare. Riprova."); return; }
  try{ if(f.fotoId)await sb.from("gest_foto").delete().eq("id",f.fotoId).eq("user_id",S.uid).select("id"); }catch(e){}
  try{ if(f.fotoPath&&!(window.cestinoAttivo&&window.cestinoAttivo()))await sb.storage.from("gestionale-foto").remove([f.fotoPath]); }catch(e){}
  try{ if(f.acq.length)await sb.from("gest_acquisti").delete().in("id",f.acq).eq("user_id",S.uid).select("id"); }catch(e){}
  try{ await sb.from("gest_segretaria_diario").insert({user_id:S.uid,automatismo:"scontrino",testo:("Annullato: spesa di "+segLetEuro(S.importo)+(S.forn?" ("+S.forn+")":"")+" tolta"+(m.ok?". Avvisa la commercialista di non contarla":"")).slice(0,300)}); }catch(e){}
  segSco=null;
  if(typeof closeSheet==="function")closeSheet();
  try{ if(typeof rinfresca==="function")rinfresca("lavori","riepilogo","fornitori"); }catch(e){}
  const s=document.getElementById("segretaria"); if(s&&s.classList.contains("active"))renderSegretaria();
  if(typeof toast==="function")toast("Annullato ✔");
}

document.addEventListener("change",e=>{
  const t=e.target; if(!t||!t.matches)return;
  if(t.matches("input[data-seg-scontrino]")){ const f=t.files&&t.files[0]; t.value=""; if(f)segScontrino(f); return; }
  if(t.matches("select[data-seg-sco-sel]")&&t.value)segScoCambia(t.value);
});
document.addEventListener("click",e=>{
  const c=e.target.closest&&e.target.closest("[data-seg-sco-lav]");
  if(c){e.preventDefault();segScoCambia(c.getAttribute("data-seg-sco-lav"));return;}
  const v=e.target.closest&&e.target.closest("[data-seg-sco-vai]");
  if(v){e.preventDefault();segScoVai(v);return;}
  const a=e.target.closest&&e.target.closest("[data-seg-sco-annulla]");
  if(a){e.preventDefault();segScoAnnulla();}
});

/* ============================================================
   AUTOMATISMO N. 3 — «QUANDO UN LAVORO È FINITO» (13 dic 2026,
   anteprima e ok di Alex; gratis: l'AI non lavora)
   Si TOCCA: «✔ Fatto» / «✔ Segna fatto» / «✔ Segna finita» su un lavoro
   (dispatcher «stato-supa» in js/gest-finestre-eventi.js, che chiama
   window.segFinito DOPO aver salvato lo stato «fatto»).
   ⛔ Niente fattura nuova inventata: e' «Crea fattura» del lavoro
      (fattDaUnLavoro: voci del preventivo accettato, acconti a dedurre,
      IVA del preventivo, anche la pratica dello studio) salvata in BOZZA
      con saveFattura. La finestra resta nascosta mentre Emilia la compila
      (body.seg-fin-occ). Il numero lo prende solo quando l'impresa preme
      «Emetti»: Emilia prepara, l'impresa firma.
   ⛔ Se il lavoro sta gia' in una fattura non se ne fa un'altra; senza
      importo e senza preventivo accettato la fattura non si fa (lo dice).
   ⛔ La recensione: netlify/functions/segretaria-finito.js (copiata da
      segretaria-pagata.js) manda al cliente l'email col link al modulo
      della scheda pubblica e scrive la riga nel diario. Una volta sola per
      lavoro. Senza email: «Chiedila su WhatsApp» col messaggio gia' scritto
      (lo stesso testo di js/chiedi-recensione.js dei pannelli).
   ============================================================ */
let segFinOcc=false;
async function segFinAccesa(){
  try{
    const uid=(typeof sbUid!=="undefined"&&sbUid)||window.sbUid; if(!uid||typeof sb==="undefined"||!sb)return false;
    const r=await sb.from("gest_segretaria").select("acceso").eq("user_id",uid).eq("automatismo","finito").maybeSingle();
    return !!(r&&!r.error&&r.data&&r.data.acceso);
  }catch(e){return false;}
}
async function segFinFatturaDi(uid,lavId){
  const r=await sb.from("gest_fattura_lavori").select("fattura_id").eq("user_id",uid).eq("lavoro_id",lavId);
  const ids=(r&&r.data||[]).map(x=>x.fattura_id); if(!ids.length)return null;
  const f=await sb.from("gest_fatture").select("id,numero,anno,stato").eq("user_id",uid).in("id",ids).is("eliminato_il",null).limit(1);
  return f&&f.data&&f.data[0]||null;
}
function segFinAspetta(prova,ms){
  return new Promise(ok=>{ const t0=Date.now(); (function giro(){ const x=prova(); if(x||Date.now()-t0>ms)return ok(x); setTimeout(giro,120); })(); });
}
/* «Crea fattura» del lavoro, compilata e salvata in bozza senza farla vedere */
async function segFinBozza(uid,lavId){
  if(typeof window.fattDaUnLavoro!=="function"||typeof window.saveFattura!=="function")return null;
  document.body.classList.add("seg-fin-occ");
  try{
    /* la finestra chiusa tiene ancora dentro la fattura di prima (closeSheet
       toglie solo «open»): il suo «Salva» si segna, se no si scambia per quello
       nuovo (collaudo dal vivo del 13 dic 2026) */
    document.querySelectorAll('#sheet [data-action="save-fatt"]').forEach(b=>b.setAttribute("data-seg-vecchio","1"));
    await window.fattDaUnLavoro(lavId);
    const btn=await segFinAspetta(()=>{
      const b=document.querySelector('#sheet [data-action="save-fatt"]:not([data-seg-vecchio])');
      return b&&document.getElementById("overlay").classList.contains("open")&&document.querySelector("#sheet #fatt-righe [data-riga]")?b:null;
    },8000);
    if(!btn||btn.getAttribute("data-id"))return null;     /* non si e' aperta, o era gia' una fattura vecchia */
    await window.saveFattura(null);
    await segFinAspetta(()=>!document.getElementById("overlay").classList.contains("open")||!document.querySelector('#sheet [data-action="save-fatt"]:not([data-seg-vecchio])'),3000);
    return await segFinFatturaDi(uid,lavId);
  }catch(e){ return null; }
  finally{
    if(document.getElementById("overlay").classList.contains("open")&&document.querySelector('#sheet [data-action="save-fatt"]:not([data-seg-vecchio])')&&typeof closeSheet==="function")closeSheet();
    document.body.classList.remove("seg-fin-occ");
  }
}

window.segFinito=async function(lavId){
  if(segFinOcc)return null;
  segFinOcc=true;     /* subito, prima di ogni await: due clic di fila = una fattura sola */
  try{
    if(!(await segFinAccesa()))return null;
    const uid=(typeof sbUid!=="undefined"&&sbUid)||window.sbUid; if(!uid)return null;
    const rl=await sb.from("gest_lavori").select("id,descrizione,dove,importo,cliente_id").eq("id",lavId).eq("user_id",uid).maybeSingle();
    const l=rl&&rl.data; if(!l)return null;
    if(typeof toast==="function")toast("Emilia prepara la fattura…");
    /* 1) la fattura */
    let fatt=await segFinFatturaDi(uid,lavId), esito="gia";
    if(!fatt){
      let conPrev=false;
      if(!(+l.importo>0)){
        try{ const p=await sb.from("gest_preventivi").select("id").eq("user_id",uid).eq("lavoro_id",lavId).eq("stato","accettato").is("eliminato_il",null).limit(1); conPrev=!!(p&&p.data&&p.data.length); }catch(e){}
      }
      if(+l.importo>0||conPrev){ fatt=await segFinBozza(uid,lavId); esito=fatt?"nuova":"non_riuscita"; }
      else esito="manca_importo";
    }
    let acconti=0;
    if(fatt&&esito==="nuova"){
      try{ const rr=await sb.from("gest_fattura_righe").select("prezzo").eq("fattura_id",fatt.id); acconti=(rr&&rr.data||[]).filter(x=>+x.prezzo<0).length; }catch(e){}
    }
    /* 2) la recensione e la riga nel diario: il server */
    let j={};
    try{
      const ss=await sb.auth.getSession(), tk=ss&&ss.data&&ss.data.session&&ss.data.session.access_token;
      const rr=await fetch("/.netlify/functions/segretaria-finito",{method:"POST",
        headers:{"Content-Type":"application/json","Authorization":"Bearer "+(tk||"")},
        body:JSON.stringify({lavoro_id:lavId,fattura_id:fatt?fatt.id:"",fattura:esito})});
      j=await rr.json().catch(()=>({}));
    }catch(e){ j={}; }
    if(j.codice==="spenta")return null;
    try{ if(typeof rinfresca==="function")rinfresca("fatture","riepilogo","lavori"); }catch(e){}
    segFinMostra({l:l,fatt:fatt,esito:esito,acconti:acconti,j:j});
    const s=document.getElementById("segretaria"); if(s&&s.classList.contains("active"))renderSegretaria();
    return j;
  }finally{ segFinOcc=false; }
};

/* il messaggio per WhatsApp: lo stesso dei pannelli (js/chiedi-recensione.js) */
function segFinMsg(imp){
  const chi=String(imp&&imp.nome||"").trim();
  return [chi?("Buongiorno, sono "+chi+"."):"Buongiorno,",
    "Se si è trovato bene con il lavoro che abbiamo fatto, mi farebbe piacere una sua recensione: ci vogliono due minuti e mi aiuta molto a farmi conoscere.",
    "Grazie!","","https://trovaimpresa.com/profilo-impresa?id="+encodeURIComponent(imp.id)+"#recensioni"].join("\n");
}
function segFinWa(imp,tel){
  let n=String(tel||"").replace(/[^\d+]/g,"").replace(/^\+/,"").replace(/^00/,"");
  if(/^3\d{8,9}$/.test(n))n="39"+n;
  return "https://wa.me/"+(/^\d{10,15}$/.test(n)?n:"")+"?text="+encodeURIComponent(segFinMsg(imp));
}

function segFinMostra(R){
  const l=R.l, j=R.j||{}, cli=(j.cliente&&j.cliente.nome)||"", imp=j.impresa||null;
  const lav=segScoLav(), Lav=lav.charAt(0).toUpperCase()+lav.slice(1);
  const nomeLav=String(l.descrizione||"").trim()||(lav==="pratica"?"Pratica":"Lavoro");
  const ok=t=>'<li class="ok"><span class="seg-let-v">✔</span><span>'+t+'</span></li>';
  const no=t=>'<li class="no"><span class="seg-let-v">!</span><span>'+t+'</span></li>';
  let fatti="";
  if(R.esito==="nuova")fatti+=ok("Ho preparato la <b>fattura in bozza</b>"+(R.acconti?" e ho tolto "+(R.acconti===1?"l'acconto che avevi":"gli acconti che avevi")+" già fatturato":"")+". Manca solo la tua firma: aprila e premi «Emetti».");
  else if(R.esito==="gia")fatti+=ok("La fattura di "+(lav==="pratica"?"questa pratica":"questo lavoro")+" c'era già"+(R.fatt&&R.fatt.numero?" (n. "+esc(String(R.fatt.numero))+")":", in bozza")+": non ne ho fatta un'altra.");
  else if(R.esito==="manca_importo")fatti+=no("La fattura non l'ho fatta: "+(lav==="pratica"?"la pratica":"il lavoro")+" non ha un importo. Scrivilo e premi «Crea fattura».");
  else fatti+=no("La fattura non sono riuscita a prepararla. Falla da «Crea fattura».");
  const rec=j.recensione||"";
  if(rec==="email")fatti+=ok("Ho chiesto la <b>recensione</b>"+(cli?" a "+esc(cli):"")+" per email ("+esc(j.a||"")+").");
  else if(rec==="gia")fatti+=ok("La recensione l'avevo già chiesta: non la richiedo.");
  else if(rec==="senza_scheda")fatti+=no("La recensione non l'ho chiesta: non hai ancora la scheda su TrovaImpresa.");
  else if(imp&&(rec==="senza_email"||rec==="impresa"||rec==="sito"||rec==="quota"||rec==="non_partita")){
    fatti+=no((rec==="senza_email"?(cli?esc(cli):"Il cliente")+" non ha l'email":"Oggi l'email non è partita")+": la recensione chiedila tu su WhatsApp, il messaggio è già scritto.")
      + '<li class="seg-let-data"><a class="seg-fin-wa" href="'+esc(segFinWa(imp,j.cliente&&j.cliente.telefono))+'" target="_blank" rel="noopener">Chiedila su WhatsApp</a></li>';
  }else fatti+=no("La richiesta di recensione non è partita. Riprova fra poco.");
  const tot=j.totale!=null&&R.fatt?'<div class="seg-let-r"><span>Da incassare</span><div class="seg-fin-tot">'+segLetEuro(j.totale)+'</div></div>':"";
  const righe='<div class="seg-let-tre">'
    + '<div class="seg-let-r"><span>'+Lav+'</span><b>'+esc(nomeLav+(l.dove?" — "+l.dove:""))+'</b></div>'
    + (cli?'<div class="seg-let-r"><span>Cliente</span><b>'+esc(cli)+'</b></div>':"")
    + tot+'</div>'
    + (tot&&R.acconti?'<p class="seg-fin-nota">Totale della fattura, già tolto quello che avevi fatturato come acconto.</p>':"");
  const apri=R.fatt&&!R.fatt.numero?'<div class="seg-fin-azioni"><button type="button" class="btn-primary" data-seg-fin-apri="'+esc(String(l.id))+'">Apri la fattura e firmala</button></div>'
           :R.fatt?'<div class="seg-fin-azioni"><button type="button" class="btn-primary" data-seg-fin-apri="'+esc(String(l.id))+'">Apri la fattura</button></div>':"";
  openSheetGrande('<span class="seg-let-h">Emilia ha chiuso '+(lav==="pratica"?"la pratica":"il lavoro")+'</span><span class="fi-urg verde">Finit'+(lav==="pratica"?"a":"o")+'</span>',
    '<div class="seg-fin"><div class="sh-cols"><div class="sh-col"><div class="sh-b"><div class="sh-tit">'+(lav==="pratica"?"La pratica":"Il lavoro")+'</div>'+righe+'</div></div>'
    + '<div class="sh-col"><div class="sh-b seg-let-fatto"><div class="sh-tit">Cosa ho già fatto io</div><ul class="seg-let-ul">'+fatti+'</ul>'+apri+'</div></div></div></div>',
    '<button class="btn" data-action="close">Dopo</button>');
}
document.addEventListener("click",e=>{
  const a=e.target.closest&&e.target.closest("[data-seg-fin-apri]");
  if(a&&typeof window.fattDaUnLavoro==="function"){e.preventDefault();window.fattDaUnLavoro(a.getAttribute("data-seg-fin-apri"));}
});

/* ============================================================
   AUTOMATISMO N. 5 — «QUANDO APRI UN CANTIERE» (13 dic 2026, foto
   approvate da Alex). GRATIS: l'AI non lavora.
   Si TOCCA: «▶ Inizio i lavori» sul Lavoro (stato-supa → in_corso, in
   js/gest-finestre-eventi.js). Se l'interruttore «cantiere» e' acceso,
   Emilia apre «Il pacchetto del cantiere»:
   - le carte che l'impresa ha gia' nei Documenti dell'azienda (gest_foto
     tipo doc_azienda: DURC, Visura camerale, Assicurazione) e la patente a
     crediti di Dati azienda (pat_numero, pat_crediti): a posto o da rifare;
   - quello che manca o e' scaduto: «Fotografa» → il modulo dei Documenti
     con la categoria gia' scelta; salvato, il pacchetto si riapre;
   - il POS: «Fai il POS» (js/gest-pos.js), che si compila da solo;
   - «Mandalo al cliente»: netlify/functions/segretaria-cantiere.js crea i
     link (30 giorni) e manda l'email, o li da' per WhatsApp; riga nel diario.
   ⛔ La regola delle carte sta in segCanCarte: COPIA identica nel server
      (segretaria-cantiere.js). Se cambi qui, cambia la'.
   Allo studio tecnico niente cantiere (il POS e le carte le porta l'impresa).
   ============================================================ */
const SEG_CAN_TIPI=[
  {k:"durc",cat:"DURC",nome:"DURC"},
  {k:"visura",cat:"Visura camerale",nome:"Visura camerale"},
  {k:"assic",cat:"Assicurazione",nome:"Assicurazione RC"}
];
/* docs = righe gest_foto (doc_azienda), az = gest_azienda, oggi = "AAAA-MM-GG".
   Esce una riga per carta: {k, nome, ok, stato, doc} (doc = la riga usata). */
function segCanCarte(docs,az,oggi){
  const giorni=(a,b)=>Math.round((Date.parse(b+"T12:00:00Z")-Date.parse(String(a).slice(0,10)+"T12:00:00Z"))/864e5);
  const dIt=s=>{const p=String(s||"").slice(0,10).split("-");const M=["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"];return p.length===3?(+p[2])+" "+M[(+p[1])-1]+(p[0]!==String(oggi).slice(0,4)?" "+p[0]:""):"";};
  const out=[];
  SEG_CAN_TIPI.forEach(t=>{
    const m=t.k==="durc";   /* il DURC e' maschile, visura e assicurazione femminili */
    const d=(docs||[]).filter(x=>x&&!x.eliminato_il&&String(x.categoria||"")===t.cat)
      .sort((a,b)=>String(b.created_at||"").localeCompare(String(a.created_at||"")))[0];
    const r={k:t.k,nome:t.nome,ok:false,stato:"",fai:"",doc:d||null};
    if(!d){r.stato="Non è nei tuoi Documenti";r.fai="non è nei tuoi Documenti, "+(m?"fotografalo":"fotografala");out.push(r);return;}
    const car=String(d.created_at||"").slice(0,10);
    if(t.k==="visura"){
      if(car&&giorni(car,oggi)>183){r.stato="Del "+dIt(car)+", più di 6 mesi";r.fai="ha più di 6 mesi, rifalla";}
      else{r.ok=true;r.stato=car?"Del "+dIt(car):"Nei tuoi Documenti";}
    }else if(d.scadenza){
      if(String(d.scadenza)<oggi){r.stato=(m?"Scaduto":"Scaduta")+" il "+dIt(d.scadenza);r.fai="è "+(m?"scaduto":"scaduta")+" il "+dIt(d.scadenza)+", fotografa "+(m?"quello nuovo":"quella nuova");}
      else{r.ok=true;r.stato=(m?"Valido":"Valida")+" fino al "+dIt(d.scadenza);}
    }else if(m&&car&&giorni(car,oggi)>120){
      r.stato="Del "+dIt(car)+", più di 120 giorni";r.fai="ha più di 120 giorni, rifallo";
    }else{r.ok=true;r.stato=(m?"Caricato":"Caricata")+(car?" il "+dIt(car):"");}
    out.push(r);
  });
  const pn=String(az&&az.pat_numero||"").trim(), pc=az&&az.pat_crediti!=null&&az.pat_crediti!==""?+az.pat_crediti:null;
  const p={k:"patente",nome:"Patente a crediti",ok:false,stato:"",fai:"",doc:null};
  if(!pn){p.stato="Manca il numero";p.fai="manca il numero, scrivilo in Dati azienda";}
  else if(pc!=null&&pc<15){p.stato="N. "+pn+" — "+pc+" crediti, sotto 15";p.fai="hai "+pc+" crediti, sotto 15 non puoi entrare in cantiere";}
  else{p.ok=true;p.stato="N. "+pn+(pc!=null?" — "+pc+" crediti":"");}
  out.splice(2,0,p);
  return out;
}
let segCanLav=null;

window.segCantiere=async function(id){
  try{
    if(typeof sb==="undefined"||!sb||segScoStudio())return null;
    const uid=(typeof sbUid!=="undefined"&&sbUid)||window.sbUid; if(!uid)return null;
    const r=await sb.from("gest_segretaria").select("acceso").eq("user_id",uid).eq("automatismo","cantiere").maybeSingle();
    if(!r||r.error||!r.data||!r.data.acceso)return null;
    return await segCanApri(id,true);
  }catch(e){ return null; }
};

async function segCanApri(id,primaVolta){
  const uid=(typeof sbUid!=="undefined"&&sbUid)||window.sbUid;
  const [rl,rd,ra]=await Promise.all([
    sb.from("gest_lavori").select("id,descrizione,dove,cliente_id").eq("id",id).eq("user_id",uid).maybeSingle(),
    sb.from("gest_foto").select("id,nome_file,categoria,scadenza,created_at,storage_path").eq("user_id",uid).eq("tipo","doc_azienda").order("created_at",{ascending:false}),
    sb.from("gest_azienda").select("pat_numero,pat_crediti").eq("user_id",uid).maybeSingle()
  ]);
  const l=rl&&rl.data; if(!l)return null;
  let cli={};
  if(l.cliente_id){const rc=await sb.from("gest_clienti").select("nome,email,telefono").eq("id",l.cliente_id).eq("user_id",uid).maybeSingle();cli=(rc&&rc.data)||{};}
  const oggi=typeof todayStr==="function"?todayStr():new Date().toISOString().slice(0,10);
  const carte=segCanCarte((rd&&rd.data)||[],(ra&&ra.data)||{},oggi);
  let pos=false; try{pos=!!localStorage.getItem("ti_pos_"+String(uid)+"_"+String(id));}catch(e){}
  segCanLav={id:String(id),l:l,cli:cli,carte:carte,pos:pos};
  if(primaVolta){
    const nomeLav=String(l.descrizione||l.dove||"Cantiere").trim().slice(0,70);
    const ok=carte.filter(c=>c.ok).map(c=>c.k==="patente"?"patente":c.k==="visura"?"visura":c.k==="assic"?"assicurazione":"DURC");
    const no=carte.filter(c=>!c.ok).map(c=>c.k==="patente"?"patente":c.k==="visura"?"visura":c.k==="assic"?"assicurazione":"DURC");
    const testo="Cantiere «"+nomeLav+"» aperto: "+(ok.length?ok.join(", ")+" a posto":"nessuna carta a posto")+(no.length?"; da sistemare: "+no.join(", "):"")+". POS pronto da controllare.";
    try{ await sb.from("gest_segretaria_diario").insert({user_id:uid,automatismo:"cantiere",testo:testo.slice(0,300),link_tipo:"lavoro",link_id:String(id)}); }catch(e){}
    const s=document.getElementById("segretaria"); if(s&&s.classList.contains("active"))renderSegretaria();
  }
  segCanMostra();
  return segCanLav;
}

function segCanMostra(){
  const P=segCanLav; if(!P)return;
  const l=P.l, cli=P.cli||{};
  const nomeLav=String(l.descrizione||"").trim()||"Cantiere";
  const manca=P.carte.filter(c=>!c.ok);
  const riga=c=>'<div class="seg-can-r '+(c.ok?'ok':'no')+'"><div class="seg-can-n"><b>'+esc(c.nome)+'</b><span>'+esc(c.stato)+'</span></div>'
    +(c.ok?'<span class="seg-can-v" aria-label="A posto">✔</span>'
      :c.k==="patente"?'<button type="button" class="btn seg-can-b" data-action="rie-azienda">✏️ Scrivila</button>'
      :'<button type="button" class="btn seg-can-b" data-seg-can-foto="'+esc(c.k)+'">📷 Fotografa'+(c.k==="durc"?(c.doc?' il nuovo':'lo'):(c.doc?' la nuova':'la'))+'</button>')+'</div>';
  const posR='<div class="seg-can-r da"><div class="seg-can-n"><b>POS del cantiere</b><span>'+(P.pos?'Iniziato: finiscilo e firmalo':'Già compilato: controllalo e firmalo')+'</span></div>'
    +'<button type="button" class="btn seg-can-b" data-action="pos-apri" data-id="'+esc(P.id)+'">⛑️ Apri il POS</button></div>';
  const sx='<div class="sh-b"><div class="sh-tit">Le carte del cantiere</div>'
    +'<div class="seg-let-r seg-can-dove"><span>Cantiere</span><b>'+esc(nomeLav+(l.dove?" — "+l.dove:""))+'</b></div>'
    +P.carte.map(riga).join("")+posR+'</div>';
  const nomi=a=>a.map(c=>c.k==="patente"?"patente":c.k==="visura"?"visura":c.k==="assic"?"assicurazione":"DURC");
  const okN=nomi(P.carte.filter(c=>c.ok));
  const ok=t=>'<li class="ok"><span class="seg-let-v">✔</span><span>'+t+'</span></li>';
  const no=t=>'<li class="no"><span class="seg-let-v">!</span><span>'+t+'</span></li>';
  const lista=a=>a.length<2?a.join(""):a.slice(0,-1).join(", ")+" e "+a[a.length-1];
  let fatti=okN.length?ok("Ho preso dai tuoi Documenti <b>"+esc(lista(okN))+"</b>: "+(okN.length>1?"sono":"è")+" a posto."):"";
  fatti+=ok("Il <b>POS</b> si compila da solo con impresa, cantiere, squadra e mezzi. Controllalo e firmalo.");
  manca.forEach(c=>{
    const n="<b>"+esc(c.k==="assic"?"Assicurazione":c.k==="visura"?"Visura":c.nome)+"</b>";
    fatti+=no(n+": "+esc(c.fai)+".");
  });
  const daMandare=P.carte.some(c=>c.ok);
  const emOk=/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[a-z]{2,}$/i.test(String(cli.email||"").trim());
  const manda=daMandare
    ? '<div class="sh-tit seg-can-tit2">Manda le carte al cliente</div>'
      +'<div class="seg-can-man">'+(emOk?'<button type="button" class="btn-primary" data-seg-can-manda="email">✉️ Per email</button>':'')
      +'<button type="button" class="seg-fin-wa" data-seg-can-manda="wa">WhatsApp</button></div>'
      +'<p class="seg-fin-nota">'+(emOk?'Gli arriva un link per ogni carta a posto, vale 30 giorni.':(cli.nome?esc(cli.nome):'Il cliente')+' non ha l\'email: mandale su WhatsApp. I link valgono 30 giorni.')+'</p>'
    : '';
  openSheetGrande('<span class="seg-let-h">Emilia ha preparato il cantiere</span>'
    +(manca.length?'<span class="fi-urg giallo">'+(manca.length===1?"Manca 1 carta":"Mancano "+manca.length+" carte")+'</span>':'<span class="fi-urg verde">Carte a posto</span>'),
    '<div class="seg-fin seg-can"><div class="sh-cols"><div class="sh-col">'+sx+'</div>'
    +'<div class="sh-col"><div class="sh-b seg-let-fatto"><div class="sh-tit">Cosa ho già fatto io</div><ul class="seg-let-ul">'+fatti+'</ul>'+manda+'</div></div></div></div>',
    '<button class="btn" data-action="close">Dopo</button>');
}

/* «Fotografa»: il modulo dei Documenti con categoria e nome gia' scritti.
   Salvato (docAzSalva), Emilia riapre il pacchetto aggiornato. */
function segCanFoto(k){
  const t=SEG_CAN_TIPI.find(x=>x.k===k); if(!t||!segCanLav||typeof window.docAzAzione!=="function")return;
  window.segCanTorna=segCanLav.id;
  window.docAzAzione("new-docaz");
  const c=document.getElementById("da-cat"), n=document.getElementById("da-nome"), f=document.getElementById("da-file");
  if(c)c.value=t.cat; if(n&&!n.value)n.value=t.nome;
  if(c)c.dispatchEvent(new Event("change"));
  if(f&&k!=="visura")f.setAttribute("accept",".pdf,image/*");
}
window.segCanDopoDoc=function(){
  const id=window.segCanTorna; window.segCanTorna=null;
  if(id&&typeof sb!=="undefined"&&sb)setTimeout(()=>{segCanApri(id,false);},300);
};

async function segCanManda(via,btn){
  const P=segCanLav; if(!P)return;
  if(btn){btn.disabled=true;btn.dataset.t=btn.textContent;btn.textContent="Un attimo…";}
  let j={};
  try{
    const ss=await sb.auth.getSession(), tk=ss&&ss.data&&ss.data.session&&ss.data.session.access_token;
    const rr=await fetch("/.netlify/functions/segretaria-cantiere",{method:"POST",
      headers:{"Content-Type":"application/json","Authorization":"Bearer "+(tk||"")},
      body:JSON.stringify({lavoro_id:P.id,via:via})});
    j=await rr.json().catch(()=>({}));
  }catch(e){ j={}; }
  finally{ if(btn){btn.disabled=false;btn.textContent=btn.dataset.t||btn.textContent;} }
  const avvisa=t=>{ if(typeof toast==="function")toast(t); };
  if(j.codice==="spenta"){avvisa("La segretaria «Quando apri un cantiere» è spenta");return j;}
  if(!j.ok){avvisa("Emilia non le ha mandate: "+(j.error||"riprova fra poco"));return j;}
  if(via==="wa"){
    let n=String(P.cli&&P.cli.telefono||"").replace(/[^\d+]/g,"").replace(/^\+/,"").replace(/^00/,"");
    if(/^3\d{8,9}$/.test(n))n="39"+n;
    window.open("https://wa.me/"+(/^\d{10,15}$/.test(n)?n:"")+"?text="+encodeURIComponent(j.testo||""),"_blank");
    avvisa("Messaggio pronto su WhatsApp: premi invia");
  }else avvisa("Emilia le ha mandate a "+(j.a||"il cliente")+" ✔");
  const s=document.getElementById("segretaria"); if(s&&s.classList.contains("active"))renderSegretaria();
  return j;
}
document.addEventListener("click",e=>{
  const f=e.target.closest&&e.target.closest("[data-seg-can-foto]");
  if(f){e.preventDefault();segCanFoto(f.getAttribute("data-seg-can-foto"));return;}
  const m=e.target.closest&&e.target.closest("[data-seg-can-manda]");
  if(m){e.preventDefault();segCanManda(m.getAttribute("data-seg-can-manda"),m);}
});


/* ============================================================
   AUTOMATISMO N. 6 — «A FINE MESE» (13 dic 2026, foto approvate da
   Alex). GRATIS: l'AI non lavora.
   Parte DA SOLO: dal 1° del mese, la prima volta che l'impresa apre il
   gestionale con l'interruttore «mese» acceso (segMeseVedetta), oppure dal
   pulsante «Manda adesso il riassunto di …» nella card. Una volta sola per
   mese (lo controlla il server col diario, link_id 'AAAA-MM').
   - entrate e spese del mese le legge il SERVER dal database
     (netlify/functions/segretaria-mese.js, stesse fonti di «Le tue tasse»);
   - le tasse in arrivo le calcola QUI la pagina con i conti di «Le tue
     tasse» (ftCarica, ftStimaAnno, ftScadenze di js/gest-fisco-tasse.js):
     la formula sta in un posto solo, il server non la rifà.
   Poi la finestra «Emilia ha mandato il riassunto del mese».
   Le foto delle spese: gest_foto.gest_spesa_id per le spese (lo scrive lo
   scontrino, n. 2) e gest_foto.spesa_id per le fatture dei fornitori.
   ⛔ 14 dic 2026: spesa_id punta a gest_fatture_fornitori, NON a gest_spese
   (sql/2026-12-14-foto-scontrino.sql).
   ============================================================ */
const SEG_MESI=["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"];
let segMeseOcc=false;
function segMeseOggi(){ return typeof todayStr==="function"?todayStr():new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Rome"}); }
function segMeseScorso(oggi){ oggi=oggi||segMeseOggi(); const y=+oggi.slice(0,4), m=+oggi.slice(5,7); return m===1?(y-1)+"-12":y+"-"+String(m-1).padStart(2,"0"); }
function segMeseIl(ds,pre){ const g=segScoGiorno(ds).replace(/^1 /,"1° "); const ap=/^(8|11) /.test(g); return pre==="del"?(ap?"dell'":"del ")+g:(ap?"l'":"il ")+g; }
function segMeseNome(mese){ return SEG_MESI[+mese.slice(5,7)-1]||""; }
function segMeseFatto(mese){ return segDiario.some(d=>d.automatismo==="mese"&&String(d.link_id||"")===mese&&/alla commercialista \(/.test(d.testo||"")); }
function segMeseBottone(){
  const mese=segMeseScorso();
  if(segMeseFatto(mese))return '';
  return '<div class="seg-let seg-mese-b"><button type="button" class="seg-let-btn seg-let-btn--pieno" data-seg-mese><span class="seg-let-ic">📅</span><span>Manda adesso il riassunto di '+esc(segMeseNome(mese))+'</span></button></div>';
}
/* le tasse in arrivo: i conti di «Le tue tasse», tali e quali */
async function segMeseTasse(){
  try{
    if(typeof pezzoPronto==="function"&&!pezzoPronto("fisco-tasse")){ const ok=await caricaPezzo("fisco-tasse"); if(!ok)return {tasse:[],senza:false}; }
    if(typeof ftCarica!=="function"||typeof ftScadenze!=="function"||typeof ftStimaAnno!=="function")return {tasse:[],senza:false};
    const R=await ftCarica();
    if(!R||!R.profilo)return {tasse:[],senza:true};
    const st=ftStimaAnno(R.profilo,R.dati.incassi,R.dati.spese,R.dati.cap);
    const oggi=segMeseOggi(), d=new Date(oggi+"T12:00:00Z"); d.setUTCDate(d.getUTCDate()+92);
    const fino=d.toISOString().slice(0,10);
    const L=ftScadenze(R.profilo,st,R.dati,true).filter(x=>x.d>=oggi&&x.d<=fino)
      .map(x=>({d:x.d,cosa:x.cosa,imp:x.imp!=null&&isFinite(+x.imp)?Math.round(+x.imp*100)/100:null}));
    return {tasse:L.slice(0,10),senza:false};
  }catch(e){ return {tasse:[],senza:false}; }
}
/* manuale = toccato il pulsante (mostra anche gli errori); se no parte da sola */
async function segMese(manuale,btn){
  if(segMeseOcc)return;
  const uid=(typeof sbUid!=="undefined"&&sbUid)||window.sbUid; if(!uid||typeof sb==="undefined"||!sb)return;
  const mese=segMeseScorso(), chiave="ti_seg_mese_"+uid+"_"+mese;
  if(!manuale){ try{ if(localStorage.getItem(chiave))return; }catch(e){} }
  segMeseOcc=true;
  if(btn){btn.disabled=true;btn.dataset.t=btn.innerHTML;btn.innerHTML="<span>Un attimo, faccio i conti…</span>";}
  let j={};
  try{
    if(!manuale){
      const sw=await sb.from("gest_segretaria").select("acceso").eq("user_id",uid).eq("automatismo","mese").maybeSingle();
      if(!sw||sw.error||!sw.data||!sw.data.acceso)return;
      const g=await sb.from("gest_segretaria_diario").select("id,testo").eq("user_id",uid).eq("automatismo","mese").eq("link_id",mese).limit(5);
      if(g&&!g.error&&(g.data||[]).length){ try{localStorage.setItem(chiave,"1");}catch(e){} return; }
    }
    const T=await segMeseTasse();
    const ss=await sb.auth.getSession(), tk=ss&&ss.data&&ss.data.session&&ss.data.session.access_token;
    const rr=await fetch("/.netlify/functions/segretaria-mese",{method:"POST",
      headers:{"Content-Type":"application/json","Authorization":"Bearer "+(tk||"")},
      body:JSON.stringify({mese:mese,tasse:T.tasse,senza_profilo:T.senza})});
    j=await rr.json().catch(()=>({}));
  }catch(e){ j={error:"rete assente"}; }
  finally{
    segMeseOcc=false;
    if(btn){btn.disabled=false;btn.innerHTML=btn.dataset.t||btn.innerHTML;}
  }
  /* fatto, gia' fatto, senza email o mese vuoto: non riprovare a ogni apertura */
  if(j.ok||["senza_email","vuoto"].indexOf(j.codice)>=0){ try{localStorage.setItem(chiave,"1");}catch(e){} }
  const nome=segMeseNome(mese);
  const avvisa=t=>{ if(typeof toast==="function")toast(t); };
  if(j.ok&&!j.gia)segMeseMostra(j);
  else if(manuale){
    if(j.gia)avvisa("Il riassunto di "+nome+" l'avevo già mandato");
    else if(j.codice==="senza_email")avvisa("Manca l'email della commercialista: scrivila e riprova");
    else if(j.codice==="vuoto")avvisa("A "+nome+" nessuna fattura pagata e nessuna spesa: non ho scritto alla commercialista");
    else if(j.codice==="spenta")avvisa("La segretaria «A fine mese» è spenta");
    else avvisa("Emilia non l'ha mandato: "+(j.error||"riprova fra poco"));
  }
  const s=document.getElementById("segretaria"); if(s&&s.classList.contains("active"))renderSegretaria();
  return j;
}
window.segMese=segMese;
function segMeseMostra(j){
  const mese=j.mese||segMeseScorso(), nome=segMeseNome(mese), Nome=nome.charAt(0).toUpperCase()+nome.slice(1);
  const E=j.entrate||{n:0,tot:0}, S=j.spese||{n:0,tot:0,conFoto:0,senza:[],senzaN:0}, TS=j.tasse||[];
  const plur=(n,uno,tanti)=>n+" "+(n===1?uno:tanti);
  const ok=t=>'<li class="ok"><span class="seg-let-v">✔</span><span>'+t+'</span></li>';
  const no=t=>'<li class="no"><span class="seg-let-v">!</span><span>'+t+'</span></li>';
  const tas=TS.length
    ? '<ul class="seg-mese-tas">'+TS.map(t=>'<li><span><small>Entro '+esc(segMeseIl(t.d))+'</small>'+esc(t.cosa)+'</span><b>'+(t.imp!=null?segLetEuro(t.imp):"—")+'</b></li>').join("")+'</ul>'
    : '<div class="seg-mese-sub">Nessuna nei prossimi 3 mesi</div>';
  const sx='<div class="sh-b"><div class="sh-tit">'+esc(Nome+" "+mese.slice(0,4))+'</div><div class="seg-mese-num">'
    +'<div class="seg-mese-box"><h4>💶 Entrate</h4><div class="seg-mese-tot">'+segLetEuro(E.tot)+'</div><div class="seg-mese-sub">'+plur(E.n,"fattura pagata","fatture pagate")+'</div></div>'
    +'<div class="seg-mese-box"><h4>🧾 Spese</h4><div class="seg-mese-tot">'+segLetEuro(S.tot)+'</div><div class="seg-mese-sub">'+plur(S.n,"spesa","spese")+(S.n?", "+S.conFoto+" con la foto":"")+'</div></div>'
    +'<div class="seg-mese-box"><h4>📅 Tasse in arrivo</h4>'+tas+'</div></div></div>';
  let fatti=ok("Ho mandato il riassunto di "+esc(nome)+" a <b>"+esc(j.a||"")+"</b>.");
  fatti+=ok("Dentro ci sono <b>"+plur(E.n,"fattura pagata","fatture pagate")+"</b>, <b>"+plur(S.n,"spesa","spese")+"</b>"+(S.conFoto?" con le foto":"")
    +(TS.length?" e le <b>tasse dei prossimi 3 mesi</b> con la data":"")+".");
  if(S.senzaN){
    const el=(S.senza||[]).map(s=>esc(s.cosa)+" "+esc(segMeseIl(s.data,"del"))+" ("+segLetEuro(s.importo)+")");
    const lista=el.length<2?el.join(""):el.slice(0,-1).join(", ")+" e "+el[el.length-1];
    fatti+=no("<b>"+plur(S.senzaN,"spesa","spese")+"</b> non "+(S.senzaN===1?"ha":"hanno")+" la foto: "+lista+(S.senzaN>el.length?" e altre":"")+". Lo scontrino di carta dallo alla commercialista.");
  }
  const ora=segMeseOggi();
  fatti+=ok("Il riassunto di "+esc(segMeseNome(ora.slice(0,7)))+" lo mando da sola dal 1° "+esc(SEG_MESI[(+ora.slice(5,7))%12])+", la prima volta che apri il gestionale.");
  openSheetGrande('<span class="seg-let-h">Emilia ha mandato il riassunto del mese</span><span class="fi-urg verde">Mandato</span>',
    '<div class="seg-fin seg-mese"><div class="sh-cols"><div class="sh-col">'+sx+'</div>'
    +'<div class="sh-col"><div class="sh-b seg-let-fatto"><div class="sh-tit">Cosa ho già fatto io</div><ul class="seg-let-ul">'+fatti+'</ul></div></div></div></div>',
    '<button class="btn" data-action="close">Ho capito</button>');
}
document.addEventListener("click",e=>{
  const b=e.target.closest&&e.target.closest("[data-seg-mese]");
  if(b){e.preventDefault();segMese(true,b);}
});
/* la vedetta: appena c'e' l'utente (sbUid arriva DOPO l'avvio) ED e' dentro
   un reparto (cur): sulla pagina dei reparti la finestra finiva sopra
   la scelta del reparto (trovato nel collaudo dal vivo del 13 dic). Una volta. */
(function segMeseVedetta(){
  let n=0;
  const giro=()=>{
    if(window.TI_GIRO)return;
    const uid=(typeof sbUid!=="undefined"&&sbUid)||window.sbUid;
    const dentro=typeof cur!=="undefined"&&!!cur&&!!document.querySelector("section.active");
    if(uid&&dentro&&typeof sb!=="undefined"&&sb){ setTimeout(()=>segMese(false),2500); return; }
    if(++n<900)setTimeout(giro,2000);
  };
  setTimeout(giro,1500);
})();


/* ============================================================
   AUTOMATISMO N. 7 — «QUANDO IL CLIENTE NON PAGA» (14 dic 2026,
   idea 1 della lista scelta da Alex). GRATIS: l'AI non lavora.
   Si TOCCA: la fattura che diventa rossa «Scaduta, non pagata».
   ⛔ NIENTE DI NUOVO SUI SOLLECITI: e' la scala di «Farsi pagare»
      (js/gest-fisco.js) che Emilia sale da sola:
        - i testi sono fpTesto(f,1) e fpTesto(f,2), tali e quali;
        - le fatture sono quelle di fpCaricaAperte (tutti i reparti, il
          resto da incassare tolti gli acconti);
        - ogni passo fatto e' una riga di gest_solleciti: «Farsi pagare» la
          vede e dice «Fatto: passo 1 di 4».
   QUANDO (segNpProssimo — COPIA nel server segretaria-nonpaga.js):
        - scaduta da 7 giorni   → passo 1 «messaggio gentile»
        - scaduta da 15 giorni  → passo 2 «sollecito deciso»
        - scaduta da 30 giorni  → passo 3 «lettera»: Emilia la prepara, NON
          la manda (si firma e si manda via PEC: «L'ho mandata» la segna)
        - fra un passo e l'altro almeno 7 giorni; scaduta da piu' di 30
          giorni e mai scritto → subito la lettera.
   COME: all'ingresso nel gestionale (vedetta, come il fine mese).
        - cliente con email → la manda il server, da solo, dalle 8 alle 20;
        - solo telefono → messaggio gia' scritto, UN tocco su WhatsApp
          (WhatsApp da solo non si puo': serve la piattaforma di Meta);
        - ogni cosa una volta sola (diario, link_id «fattura:passo»).
   ============================================================ */
const SEG_NP_SOGLIA=[0,7,15,30];
const SEG_NP_PAUSA=7;
let segNpOcc=false, segNpDaMandare=[], segNpUltimi=[];
/* f: {ritardo, passo, giorniDalPasso} → 0 (niente) | 1 | 2 | 3 */
function segNpProssimo(f){
  const rit=+f.ritardo||0, p=+f.passo||0, dal=f.giorniDalPasso==null?null:+f.giorniDalPasso;
  if(rit<SEG_NP_SOGLIA[1]||p>=3)return 0;
  if(p===0)return rit>=SEG_NP_SOGLIA[3]?3:1;
  if(dal!=null&&dal<SEG_NP_PAUSA)return 0;
  const n=p+1;
  return rit>=SEG_NP_SOGLIA[n]?n:0;
}
function segNpBottone(){
  const n=segNpDaMandare.length;
  if(!n)return '';
  return '<div class="seg-let seg-np-b"><button type="button" class="seg-let-btn seg-let-btn--pieno" data-seg-np-apri><span class="seg-let-ic">💬</span><span>'
    + (n===1?'1 messaggio da mandare su WhatsApp':n+' messaggi da mandare su WhatsApp')+'</span></button></div>';
}
function segNpCli(f){ return String(f&&(f.cli&&f.cli.nome||f.cli_nome)||"il cliente").trim(); }
function segNpWa(f,testo){
  const n=typeof fpTel==="function"?fpTel(f.cli&&f.cli.telefono):"";
  return "https://wa.me/"+(/^\d{10,15}$/.test(n)?n:"")+"?text="+encodeURIComponent(testo);
}
async function segNpAccesa(){
  try{
    const uid=(typeof sbUid!=="undefined"&&sbUid)||window.sbUid; if(!uid||typeof sb==="undefined"||!sb)return false;
    const r=await sb.from("gest_segretaria").select("acceso").eq("user_id",uid).eq("automatismo","nonpaga").maybeSingle();
    return !!(r&&!r.error&&r.data&&r.data.acceso);
  }catch(e){return false;}
}
async function segNpDetti(uid){
  try{
    const r=await sb.from("gest_segretaria_diario").select("link_id").eq("user_id",uid).eq("automatismo","nonpaga").limit(1000);
    if(!r||r.error)return null;
    return (r.data||[]).map(x=>String(x.link_id||""));
  }catch(e){ return null; }
}
async function segNpDiario(uid,link,testo){
  try{
    const q=await sb.from("gest_segretaria_diario").insert({user_id:uid,automatismo:"nonpaga",testo:String(testo).slice(0,300),link_tipo:"fattura",link_id:link}).select("id");
    return !!(q&&!q.error&&q.data&&q.data.length);
  }catch(e){ return false; }
}
function segNpRiga(f){ return "fattura "+fpNumFatt(f)+", "+segLetEuro(f.importo); }

/* manuale=true: dal pulsante della card (riapre la finestra anche senza novita') */
async function segNonPaga(manuale){
  if(segNpOcc)return null;
  segNpOcc=true;
  try{
    if(!(await segNpAccesa()))return null;
    const uid=(typeof sbUid!=="undefined"&&sbUid)||window.sbUid; if(!uid)return null;
    if(typeof fpCaricaAperte!=="function"||typeof fpTesto!=="function")return null;
    const L=await fpCaricaAperte();
    if(!L||L.errore)return null;
    const detti=await segNpDetti(uid); if(detti===null)return null;
    const fatti=[]; segNpDaMandare=[];
    let tk=null;
    for(const f of L.lista){
      const n=segNpProssimo(f); if(!n)continue;
      const link=String(f.id)+":"+n;
      if(n===3){
        if(detti.indexOf(link)<0&&await segNpDiario(uid,link,"Lettera di sollecito pronta per "+segNpCli(f)+" ("+segNpRiga(f)+"): firmala e mandala via PEC."))
          fatti.push({f:f,n:3,esito:"lettera"});
        continue;
      }
      if(!tk){ const ss=await sb.auth.getSession(); tk=ss&&ss.data&&ss.data.session&&ss.data.session.access_token; }
      const testo=fpTesto(f,n);
      let j={};
      try{
        const rr=await fetch("/.netlify/functions/segretaria-nonpaga",{method:"POST",
          headers:{"Content-Type":"application/json","Authorization":"Bearer "+(tk||"")},
          body:JSON.stringify({fattura_id:f.id,passo:n,testo:testo})});
        j=await rr.json().catch(()=>({}));
      }catch(e){ j={}; }
      if(j.codice==="spenta")return null;
      if(j.esito==="email"&&!j.gia)fatti.push({f:f,n:n,esito:"email",a:j.a});
      else if(j.esito==="whatsapp"){ const x={f:f,n:n,esito:"whatsapp",testo:testo}; segNpDaMandare.push(x); if(!j.gia)fatti.push(x); }
      else if(j.esito==="nessun_contatto"&&!j.gia)fatti.push({f:f,n:n,esito:"nessuno"});
    }
    const s=document.getElementById("segretaria"); if(s&&s.classList.contains("active"))renderSegretaria();
    if(fatti.length||(manuale&&segNpDaMandare.length))segNpMostra(fatti.length?fatti:segNpDaMandare);
    return fatti;
  }finally{ segNpOcc=false; }
}

function segNpMostra(fatti){
  const ok=t=>'<li class="ok"><span class="seg-let-v">✔</span><span>'+t+'</span></li>';
  const no=t=>'<li class="no"><span class="seg-let-v">!</span><span>'+t+'</span></li>';
  const nome={1:"il messaggio gentile",2:"il sollecito"};
  let li="", soldi=0; const chi={};
  fatti.forEach(x=>{
    const f=x.f, c=esc(segNpCli(f)), sc=f.ritardo===1?"1 giorno":f.ritardo+" giorni";
    if(!chi[f.id]){ chi[f.id]=1; soldi+=+f.importo||0; }
    const fa="Fattura "+esc(fpNumFatt(f))+", "+segLetEuro(f.importo)+", scaduta da "+sc+".";
    if(x.esito==="email")li+=ok("Ho mandato "+nome[x.n]+" a <b>"+c+"</b> per email ("+esc(x.a||"")+"). "+fa);
    else if(x.esito==="whatsapp")li+=no("<b>"+c+"</b> non ha l'email: "+nome[x.n]+" è già scritto, mandalo tu su WhatsApp. "+fa)
      + '<li class="seg-let-data"><a class="seg-np-wa" href="'+esc(segNpWa(f,x.testo))+'" target="_blank" rel="noopener" data-seg-np-wa="'+esc(String(f.id))+'" data-n="'+x.n+'">Manda su WhatsApp</a></li>';
    else if(x.esito==="nessuno")li+=no("<b>"+c+"</b> non ha né email né telefono: scrivili nella scheda del cliente. "+fa);
    else if(x.esito==="lettera")li+=ok("Ho preparato la <b>lettera di sollecito</b> per <b>"+c+"</b>. "+fa+" Firmala e mandala via PEC.")
      + '<li class="seg-let-data"><button type="button" class="seg-np-lett" data-seg-np-lett="'+esc(String(f.id))+'">Apri la lettera</button></li>';
  });
  segNpUltimi=fatti;
  openSheetGrande('<span class="seg-let-h">Emilia ha scritto a chi non paga</span><span class="fi-urg rosso">Scadute</span>',
    '<div class="seg-fin"><div class="sh-cols"><div class="sh-col"><div class="sh-b"><div class="sh-tit">Ti devono ancora</div>'
    + '<div class="seg-let-tre"><div class="seg-let-r"><span>Da incassare</span><div class="seg-fin-tot">'+segLetEuro(soldi)+'</div></div>'
    + '<div class="seg-let-r"><span>Clienti</span><b>'+Object.keys(chi).length+'</b></div></div>'
    + '<p class="seg-fin-nota">Quando ti pagano premi «Ha pagato»: Emilia si ferma da sola.</p></div></div>'
    + '<div class="sh-col"><div class="sh-b seg-let-fatto"><div class="sh-tit">Cosa ho già fatto io</div><ul class="seg-let-ul">'+li+'</ul></div></div></div></div>',
    '<button class="btn" data-action="close">Dopo</button><button class="btn-primary" data-seg-np-vai>Vedi tutte in «Farsi pagare»</button>');
}
document.addEventListener("click",async e=>{
  const w=e.target.closest&&e.target.closest("[data-seg-np-wa]");
  if(w){
    /* il link si apre da solo (href): qui si segna il passo, come «WhatsApp» di Farsi pagare */
    const id=w.getAttribute("data-seg-np-wa"), n=+w.getAttribute("data-n");
    const x=segNpUltimi.find(y=>String(y.f.id)===String(id)&&y.n===n);
    if(x&&typeof fpSegna==="function"&&await fpSegna(id,n,"whatsapp",x.testo)){
      segNpDaMandare=segNpDaMandare.filter(y=>!(String(y.f.id)===String(id)&&y.n===n));
      const li=w.closest("li"); if(li){ li.className="ok"; li.innerHTML='<span class="seg-let-v">✔</span><span>Mandato. Ti dico io se serve il passo dopo.</span>'; }
      const s=document.getElementById("segretaria"); if(s&&s.classList.contains("active"))segDisegna();
    }
    return;
  }
  const l=e.target.closest&&e.target.closest("[data-seg-np-lett]");
  if(l){
    e.preventDefault();
    const x=segNpUltimi.find(y=>String(y.f.id)===String(l.getAttribute("data-seg-np-lett")));
    if(x&&typeof fpApri==="function"){ if(!fpCache.some(y=>String(y.id)===String(x.f.id)))fpCache.push(x.f); fpApri(x.f.id,3); }
    return;
  }
  if(e.target.closest&&e.target.closest("[data-seg-np-vai]")){
    e.preventDefault(); if(typeof closeSheet==="function")closeSheet();
    if(typeof window.fpVai==="function")window.fpVai("pagare");
    const nb=document.querySelector('nav.tabs button[data-tab="fisco"]'); if(nb)nb.click();
    return;
  }
  if(e.target.closest&&e.target.closest("[data-seg-np-apri]")){ e.preventDefault(); if(segNpDaMandare.length)segNpMostra(segNpDaMandare); else segNonPaga(true); }
});
window.segNonPaga=segNonPaga;
/* all'ingresso: dopo il fine mese, quando nessuna finestra e' aperta */
(function segNpVedetta(){
  let n=0;
  const giro=()=>{
    if(window.TI_GIRO)return;
    const uid=(typeof sbUid!=="undefined"&&sbUid)||window.sbUid;
    const dentro=typeof cur!=="undefined"&&!!cur&&!!document.querySelector("section.active");
    const ov=document.getElementById("overlay"), libero=!ov||!ov.classList.contains("open");
    if(uid&&dentro&&libero&&!segMeseOcc&&typeof sb!=="undefined"&&sb&&n>=2){ segNonPaga(false); return; }
    if(++n<900)setTimeout(giro,2000);
  };
  setTimeout(giro,6000);
})();

/* ============================================================
   AUTOMATISMO N. 8 — «QUANDO FINISCI UN IMPIANTO» (14 dic 2026, idea 5
   scelta da Alex). GRATIS: l'AI non lavora.
   Si TOCCA: «✔ Fatto» sul Lavoro (stato-supa → fatto, in
   js/gest-finestre-eventi.js, subito dopo segFinito). Se l'interruttore
   «dico» e' acceso e le parole del lavoro dicono che era un impianto
   (elettrico, gas, idraulico, clima...), Emilia:
   - riempie la dichiarazione di conformita' del DM 37/08 (Allegato I) con
     impresa, cliente, cantiere, tipo d'impianto e norma;
   - mette nella relazione dei materiali quello che l'impresa ha comprato
     per quel lavoro (gest_acquisti, anche dagli scontrini del n. 2);
   - segna in agenda il deposito in Comune entro 30 giorni (gest_scadenze,
     una volta sola per lavoro);
   - scrive la riga nel diario.
   «Scarica e firma» fa il PDF, lo mette nei documenti del lavoro e lo scarica.
   ⛔ Le spunte delle prove NON le mette Emilia: le prove le fa l'impresa.
   ⛔ Le parole dei tipi stanno in SEG_DICO_TIPI: in un posto solo.
   Dalla card: «Fai la dichiarazione di un lavoro» (anche se le parole non
   bastano). Allo studio tecnico niente (l'impianto lo fa l'impresa).
   ============================================================ */
const SEG_DICO_TIPI=[
  {k:"a",nome:"Elettrico",lungo:"impianto elettrico",norma:"CEI 64-8",
   parole:["elettric","quadro elettric","prese","punto luce","punti luce","interruttor","salvavita","differenzial","fotovoltaic","illuminazion","cablaggi","messa a terra","cancello automatic","automazione cancell","wallbox","colonnina di ricarica"]},
  {k:"b",nome:"Antenne, citofoni, allarmi",lungo:"impianto radiotelevisivo ed elettronico",norma:"CEI 100-7, CEI 64-8",
   parole:["antenn","parabol","citofon","videocitofon","allarme","antifurto","videosorveglianz","telecamer","rete dati","fibra ottica"]},
  {k:"c",nome:"Riscaldamento e clima",lungo:"impianto di riscaldamento e climatizzazione",norma:"UNI EN 12828, UNI EN 378",
   parole:["caldai","riscaldament","termosifon","radiator","climatizz","condizionat","pompa di calore","pompe di calore","split","canna fumaria","canne fumarie","pellet","termocamin","pavimento radiante","pannelli radianti","solare termico"]},
  {k:"d",nome:"Idraulico",lungo:"impianto idrico e sanitario",norma:"UNI 9182, UNI EN 12056",
   parole:["idraul","idric","sanitari","scarich","tubazion","boiler","scaldabagn","autoclave","addolcitor","colonna di scarico"]},
  {k:"e",nome:"Gas",lungo:"impianto gas",norma:"UNI 7129",
   parole:["gas","metano","gpl","contatore del gas"]},
  {k:"f",nome:"Ascensori",lungo:"impianto di sollevamento",norma:"UNI EN 81-20",
   parole:["ascensor","montascal","servoscala","piattaforma elevatric","montacarich"]},
  {k:"g",nome:"Antincendio",lungo:"impianto antincendio",norma:"UNI 10779, UNI 9795",
   parole:["antincendio","idrant","sprinkler","rilevazione fumi","rilevatori di fumo"]}
];
const SEG_DICO_COME=[
  {k:"nuovo",nome:"Nuovo",pdf:"nuovo impianto",parole:["nuov","realizzazion","installazion","installare"]},
  {k:"trasf",nome:"Rifatto",pdf:"trasformazione",parole:["rifaciment","rifare","rifatto","trasformazion","sostituzion","adeguament","spostament"]},
  {k:"ampl",nome:"Allargato",pdf:"ampliamento",parole:["ampliament","aggiunt","aggiungere","estension"]},
  {k:"manut",nome:"Manutenzione straordinaria",pdf:"manutenzione straordinaria",parole:["manutenzion","riparazion"]}
];
function segDicoNorm(t){ return " "+String(t||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9']+/g," ")+" "; }
function segDicoTrova(t,lista){ const n=segDicoNorm(t); return lista.filter(x=>x.parole.some(p=>n.indexOf(" "+p)>=0)).map(x=>x.k); }
function segDicoTipi(t){ return segDicoTrova(t,SEG_DICO_TIPI); }
function segDicoCome(t){ const c=segDicoTrova(t,SEG_DICO_COME); return c[0]||""; }
function segDicoOggi(){ return typeof todayStr==="function"?todayStr():new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Rome"}); }
function segDicoPiu(ds,n){ const d=new Date(String(ds).slice(0,10)+"T12:00:00Z"); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10); }
async function segDicoAccesa(){
  try{
    const uid=(typeof sbUid!=="undefined"&&sbUid)||window.sbUid; if(!uid||typeof sb==="undefined"||!sb)return false;
    const r=await sb.from("gest_segretaria").select("acceso").eq("user_id",uid).eq("automatismo","dico").maybeSingle();
    return !!(r&&!r.error&&r.data&&r.data.acceso);
  }catch(e){return false;}
}
let segDico=null, segDicoOcc=false;

/* «✔ Fatto» (o la scelta dalla card): prepara tutto e lo fa vedere */
window.segConformita=async function(lavId,opz){
  opz=opz||{};
  if(segScoStudio()||segDicoOcc)return null;
  segDicoOcc=true;
  try{
    if(!(await segDicoAccesa()))return null;
    const uid=(typeof sbUid!=="undefined"&&sbUid)||window.sbUid; if(!uid)return null;
    const rl=await sb.from("gest_lavori").select("id,descrizione,dove,lavoro_svolto,note,data_fatto,cliente_id,stato").eq("id",lavId).eq("user_id",uid).maybeSingle();
    const l=rl&&rl.data; if(!l)return null;
    const testo=[l.descrizione,l.lavoro_svolto,l.note].join(" ");
    const tipi=segDicoTipi(testo);
    if(!tipi.length&&!opz.manuale)return null;        /* non era un impianto: Emilia non fa niente */
    const D={id:lavId,uid:uid,l:l,cli:{},az:{},tipi:tipi,come:segDicoCome(testo),acq:[],visura:null,scad:null,docId:null,docPath:null};
    try{ const r=await sb.from("gest_azienda").select("*").eq("user_id",uid).maybeSingle(); D.az=r&&r.data||{}; }catch(e){}
    if(l.cliente_id){ try{ const r=await sb.from("gest_clienti").select("id,nome,indirizzo,cap,citta,prov,email,telefono").eq("id",l.cliente_id).eq("user_id",uid).maybeSingle(); D.cli=r&&r.data||{}; }catch(e){} }
    try{ const r=await sb.from("gest_acquisti").select("descrizione,quantita,unita,data").eq("user_id",uid).eq("lavoro_id",lavId).order("data",{ascending:true}); D.acq=(r&&r.data||[]).filter(x=>String(x.descrizione||"").trim()); }catch(e){}
    try{ const r=await sb.from("gest_foto").select("id,categoria,created_at,eliminato_il").eq("user_id",uid).eq("tipo","doc_azienda").eq("categoria","Visura camerale").is("eliminato_il",null).order("created_at",{ascending:false}).limit(1); D.visura=r&&r.data&&r.data[0]||null; }catch(e){}
    /* il deposito in Comune: in agenda una volta sola per lavoro */
    const entro=segDicoPiu(l.data_fatto||segDicoOggi(),30);
    try{
      const g=await sb.from("gest_scadenze").select("id,data_scadenza").eq("user_id",uid).eq("lavoro_id",lavId).eq("tipo_pratica","Dichiarazione di conformità").is("eliminato_il",null).limit(1);
      if(g&&!g.error&&g.data&&g.data.length)D.scad={data:g.data[0].data_scadenza,gia:true};
      else if(g&&!g.error){
        const nome="Deposita in Comune la dichiarazione di conformità — "+(String(l.descrizione||"").trim()||"lavoro");
        const x=await sb.from("gest_scadenze").insert({user_id:uid,mestiere_id:typeof curMestiere==="function"?curMestiere():null,titolo:nome.slice(0,200),
          tipo_pratica:"Dichiarazione di conformità",data_scadenza:entro,stato:"aperta",avvisa:true,lavoro_id:lavId,cliente_id:l.cliente_id||null,
          note:"Solo se il lavoro aveva una pratica in Comune (CILA, SCIA o permesso). Si deposita su impresainungiorno.gov.it."}).select("id");
        if(x&&!x.error&&x.data&&x.data.length)D.scad={data:entro,gia:false};
      }
    }catch(e){}
    /* la riga nel diario: una volta sola per lavoro */
    try{
      const g=await sb.from("gest_segretaria_diario").select("id").eq("user_id",uid).eq("automatismo","dico").eq("link_id",String(lavId)).limit(1);
      if(g&&!g.error&&!(g.data||[]).length){
        const tipo=tipi.length?SEG_DICO_TIPI.filter(t=>tipi.indexOf(t.k)>=0).map(t=>t.lungo).join(", "):"";
        const t="Dichiarazione di conformità pronta per «"+segLetCorto(String(l.descrizione||"").trim()||"lavoro",60)+"»"+(tipo?" ("+tipo+")":"")+": da firmare."+(D.scad?" In agenda il deposito in Comune entro "+segLetGiorno(D.scad.data)+".":"");
        await sb.from("gest_segretaria_diario").insert({user_id:uid,automatismo:"dico",testo:t.slice(0,300),link_tipo:"lavoro",link_id:String(lavId)});
      }
    }catch(e){}
    segDico=D;
    /* se la finestra del n. 3 («Emilia ha chiuso il lavoro») e' aperta, una riga in piu' li'; se no la sua finestra */
    const ul=document.getElementById("overlay").classList.contains("open")&&document.querySelector("#sheet .seg-fin:not(.seg-dico) .seg-let-ul");
    if(ul&&!opz.manuale){
      const li=document.createElement("li"); li.className="ok seg-dico-in-fin";
      li.innerHTML='<span class="seg-let-v">✔</span><span>Era un <b>'+esc(segDicoNomi(D.tipi))+'</b>: ho preparato la <b>dichiarazione di conformità</b>. <button type="button" class="seg-link" data-seg-dico-apri="1">Aprila e firmala</button></span>';
      ul.appendChild(li);
    }else segDicoMostra();
    const s=document.getElementById("segretaria"); if(s&&s.classList.contains("active"))renderSegretaria();
    return D;
  }finally{ segDicoOcc=false; }
};
function segDicoNomi(k){ const n=SEG_DICO_TIPI.filter(t=>k.indexOf(t.k)>=0).map(t=>t.lungo); return n.length?n.join(" e "):"impianto"; }

/* i dati che solo l'impresa sa: mancano → riga rossa con «Scrivili» */
function segDicoMancano(az){
  const m=[];
  if(!String(az.nome||"").trim()||!String(az.piva||"").trim())m.push("Nome e partita IVA dell'impresa");
  if(!String(az.dico_rea||"").trim())m.push("Camera di Commercio e numero REA");
  if(!String(az.dico_tecnico||"").trim())m.push("Responsabile tecnico");
  return m;
}

function segDicoMostra(){
  const D=segDico; if(!D)return;
  const l=D.l, cli=D.cli||{};
  const nomeLav=String(l.descrizione||"").trim()||"Lavoro";
  const chipT=SEG_DICO_TIPI.map(t=>'<button type="button" class="seg-dico-chip'+(D.tipi.indexOf(t.k)>=0?' on':'')+'" data-seg-dico-tipo="'+t.k+'" aria-pressed="'+(D.tipi.indexOf(t.k)>=0)+'">'+esc(t.nome)+'</button>').join("");
  const chipC=SEG_DICO_COME.map(c=>'<button type="button" class="seg-dico-chip'+(D.come===c.k?' on':'')+'" data-seg-dico-come="'+c.k+'" aria-pressed="'+(D.come===c.k)+'">'+esc(c.nome)+'</button>').join("");
  const norme=SEG_DICO_TIPI.filter(t=>D.tipi.indexOf(t.k)>=0).map(t=>t.norma).join(", ");
  const manca=segDicoMancano(D.az);
  const sx='<div class="sh-b"><div class="sh-tit">L\'impianto</div>'
    +'<div class="seg-let-tre">'
    +'<div class="seg-let-r"><span>Lavoro</span><b>'+esc(nomeLav+(l.dove?" — "+l.dove:""))+'</b></div>'
    +(cli.nome?'<div class="seg-let-r"><span>Cliente</span><b>'+esc(cli.nome)+'</b></div>':'')
    +'</div>'
    +'<div class="seg-let-tit">Che impianto era?</div><div class="seg-dico-chips">'+chipT+'</div>'
    +(norme?'<p class="seg-fin-nota">Norma che ho scritto: <b>'+esc(norme)+'</b>. Se ne hai seguita un\'altra, correggila a penna.</p>':'<p class="seg-dico-scegli">Tocca il tipo d\'impianto: poi la preparo.</p>')
    +'<div class="seg-let-tit">Che lavoro era?</div><div class="seg-dico-chips">'+chipC+'</div>'
    +(manca.length?'<div class="seg-manca seg-dico-manca"><span>Mancano: '+esc(manca.join(", "))+'. Li scrivi una volta sola.</span> <button type="button" class="seg-scrivi" data-seg-dico-az="1">Scrivili</button></div>':'')
    +'</div>';
  const ok=t=>'<li class="ok"><span class="seg-let-v">✔</span><span>'+t+'</span></li>';
  const no=t=>'<li class="no"><span class="seg-let-v">!</span><span>'+t+'</span></li>';
  let fatti=ok("Ho riempito il modulo del <b>DM 37/08</b> con i dati tuoi, del cliente e del cantiere.");
  fatti+=D.acq.length?ok("Nella <b>relazione dei materiali</b> ho messo "+(D.acq.length===1?"il materiale che hai comprato":"i "+D.acq.length+" materiali che hai comprato")+" per questo lavoro.")
                     :no("Per questo lavoro non hai materiali segnati: la <b>relazione dei materiali</b> esce vuota, la scrivi a penna.");
  fatti+=D.visura?ok("La <b>visura camerale</b> ce l'hai nei Documenti: stampala e mettila insieme.")
                 :no("La <b>visura camerale</b> non ce l'hai nei Documenti: va allegata, chiedila in Camera di Commercio.");
  if(D.scad)fatti+=ok((D.scad.gia?"In agenda c'era già":"Ho segnato in agenda")+": entro <b>"+esc(segLetGiorno(D.scad.data))+"</b> va depositata in Comune, se il lavoro aveva una pratica (CILA, SCIA o permesso).");
  fatti+=no("Le <b>spunte delle prove</b> le metti tu: le prove le hai fatte tu. Poi firma e dalla al cliente.");
  const pronta=D.tipi.length>0;
  openSheetGrande('<span class="seg-let-h">Emilia ha preparato la dichiarazione di conformità</span><span class="fi-urg giallo">Da firmare</span>',
    '<div class="seg-fin seg-dico"><div class="sh-cols"><div class="sh-col">'+sx+'</div>'
    +'<div class="sh-col"><div class="sh-b seg-let-fatto"><div class="sh-tit">Cosa ho già fatto io</div><ul class="seg-let-ul">'+fatti+'</ul>'
    +'<div class="seg-fin-azioni"><button type="button" class="btn-primary" data-seg-dico-pdf="1"'+(pronta?'':' disabled')+'>📄 Scarica e firma</button></div>'
    +(D.docId?'<p class="seg-fin-nota">L\'ho messa nei documenti del lavoro.</p>':'')
    +'</div></div></div></div>',
    '<button class="btn" data-action="close">Dopo</button>');
}

/* il PDF: modello dell'Allegato I del DM 37/08 + la relazione dei materiali */
function segDicoPdfDoc(D){
  const {jsPDF}=window.jspdf, doc=new jsPDF({unit:"mm",format:"a4"});
  const az=D.az||{}, cli=D.cli||{}, l=D.l||{};
  const M=16, R=210-M, W=R-M;
  let y=16;
  const testo=(t,x,yy,o)=>{o=o||{};doc.setFont("helvetica",o.b?"bold":"normal");doc.setFontSize(o.s||10.5);const r=doc.splitTextToSize(String(t||""),o.w||W);doc.text(r,x,yy);return r.length*(o.s||10.5)*0.42;};
  const dataPdf=(()=>{const d=segDicoOggi().split("-");return d[2]+"/"+d[1]+"/"+d[0];})();
  const riga=(t,o)=>{y+=testo(t,M,y,o)+1.6;};
  const casella=(x,yy,on)=>{doc.setLineWidth(0.3);doc.rect(x,yy-3,3.4,3.4);if(on){doc.setFont("helvetica","bold");doc.setFontSize(9);doc.text("X",x+0.75,yy-0.2);}};
  const spunta=(on,t,o)=>{casella(M,y,on);const h=testo(t,M+6,y,Object.assign({w:W-6},o||{}));y+=h+1.8;};
  const campo=(v)=>String(v||"").trim()||"______________________";
  const tipi=SEG_DICO_TIPI.filter(t=>D.tipi.indexOf(t.k)>=0);
  const sede=[String(az.indirizzo||"").trim(),[az.cap,az.citta].filter(Boolean).join(" ")+(az.prov?" ("+String(az.prov).toUpperCase()+")":"")].filter(s=>s.trim()).join(", ");
  doc.setFont("helvetica","bold");doc.setFontSize(13);
  doc.text("DICHIARAZIONE DI CONFORMITÀ DELL'IMPIANTO ALLA REGOLA DELL'ARTE",105,y,{align:"center"});y+=5;
  doc.setFont("helvetica","normal");doc.setFontSize(9);
  doc.text("D.M. 22 gennaio 2008, n. 37 — Allegato I",105,y,{align:"center"});y+=8;
  riga("Il sottoscritto "+campo(az.dico_tecnico)+", titolare o legale rappresentante dell'impresa (ragione sociale) "+campo(az.nome)
    +", operante nel settore "+(tipi.length?tipi.map(t=>t.lungo+" (lettera "+t.k+")").join(", "):campo(""))
    +", con sede in "+campo(sede)+", tel. "+campo(az.tel)+", partita IVA "+campo(az.piva)+",");
  spunta(!!String(az.dico_rea||"").trim(),"iscritta nel registro delle imprese (D.P.R. 7/12/1995, n. 581) della Camera C.I.A.A. di "+campo(az.dico_rea));
  spunta(false,"iscritta all'Albo Provinciale delle imprese artigiane (L. 8/8/1985, n. 443) di ______________________ n. ________");
  riga("esecutrice dell'impianto (descrizione schematica): "+campo([l.descrizione,l.lavoro_svolto].filter(s=>String(s||"").trim()).join(" — ")),{b:true});
  y+=1; testo("inteso come:",M,y); y+=5;
  let x=M; SEG_DICO_COME.concat([{k:"altro",pdf:"altro"}]).forEach(c=>{casella(x,y,D.come===c.k);testo(c.pdf,x+5,y,{w:60});x+=c.k==="manut"?52:c.k==="altro"?20:36;});
  y+=6;
  riga("Per gli impianti a gas: tipo di gas ______________________. Per gli impianti elettrici: potenza massima impegnabile ________ kW.",{s:9.5});
  riga("commissionato da: "+campo(cli.nome)+"   installato nei locali siti in: "+campo(l.dove||[cli.indirizzo,cli.citta].filter(Boolean).join(", "))
    +"   scala ____ piano ____ interno ____   di proprietà di: "+campo(cli.nome));
  y+=1; testo("in edificio adibito ad uso:",M,y); y+=5;
  x=M; ["industriale","civile","commercio","altri usi"].forEach(u=>{casella(x,y,false);testo(u,x+5,y,{w:40});x+=34;});
  y+=8;
  doc.setFont("helvetica","bold");doc.setFontSize(11);doc.text("DICHIARA",105,y,{align:"center"});y+=6;
  riga("sotto la propria personale responsabilità, che l'impianto è stato realizzato in modo conforme alla regola dell'arte, secondo quanto previsto dall'art. 6, tenuto conto delle condizioni di esercizio e degli usi a cui è destinato l'edificio, avendo in particolare:");
  spunta(false,"rispettato il progetto redatto ai sensi dell'art. 5 da ______________________");
  spunta(false,"seguito la norma tecnica applicabile all'impiego: "+(tipi.length?tipi.map(t=>t.norma).join(", "):"______________________"));
  spunta(false,"installato componenti e materiali adatti al luogo di installazione (artt. 5 e 6);");
  spunta(false,"controllato l'impianto ai fini della sicurezza e della funzionalità con esito positivo, avendo eseguito le verifiche richieste dalle norme e dalle disposizioni di legge.");
  y+=1; riga("Allegati obbligatori:",{b:true});
  spunta(false,"progetto ai sensi degli articoli 5 e 7");
  spunta(true,"relazione con tipologia dei materiali utilizzati (pagina 2)");
  spunta(false,"schema di impianto realizzato");
  spunta(false,"riferimento a dichiarazioni di conformità precedenti o parziali, già esistenti");
  spunta(false,"copia del certificato di riconoscimento dei requisiti tecnico-professionali (visura camerale)");
  spunta(false,"attestazione di conformità per impianto realizzato con materiali o sistemi non normalizzati");
  riga("Allegati facoltativi: ______________________________________________");
  y+=1;
  doc.setFont("helvetica","bold");doc.setFontSize(11);doc.text("DECLINA",105,y,{align:"center"});y+=5;
  riga("ogni responsabilità per sinistri a persone o a cose derivanti da manomissione dell'impianto da parte di terzi ovvero da carenze di manutenzione o riparazione.");
  y+=4;
  testo("Data "+dataPdf,M,y);
  testo("Il responsabile tecnico (timbro e firma)",M+62,y,{w:60}); testo("Il dichiarante (timbro e firma)",M+128,y,{w:54});
  y+=12; doc.setLineWidth(0.3); doc.line(M+62,y,M+118,y); doc.line(M+128,y,R,y);
  doc.setFontSize(7.5);doc.setTextColor(110);
  doc.text("Avvertenze per il committente: responsabilità del committente o del proprietario, art. 8 del D.M. 37/2008.",M,290);
  doc.setTextColor(0);
  /* pagina 2: la relazione dei materiali */
  doc.addPage(); y=18;
  doc.setFont("helvetica","bold");doc.setFontSize(12);
  doc.text("RELAZIONE CON TIPOLOGIA DEI MATERIALI UTILIZZATI",105,y,{align:"center"});y+=6;
  doc.setFont("helvetica","normal");doc.setFontSize(9);
  doc.text("Allegata alla dichiarazione di conformità — "+String(az.nome||"").trim()+(cli.nome?" — cliente "+cli.nome:""),105,y,{align:"center"});y+=8;
  const col=[M,M+104,M+130];
  doc.setFillColor(240,240,240);doc.rect(M,y-4.5,W,7,"F");
  doc.setFont("helvetica","bold");doc.text("Materiale",col[0]+2,y);doc.text("Quantità",col[1]+2,y);doc.text("Marca, modello o norma",col[2]+2,y);
  y+=7;
  doc.setFont("helvetica","normal");
  const righe=(D.acq||[]).map(a=>[String(a.descrizione||"").trim(),a.quantita!=null&&a.quantita!==""?(String(a.quantita).replace(".",",")+(a.unita?" "+a.unita:"")):""]);
  const tot=Math.max(righe.length+6,14);
  for(let i=0;i<tot&&y<280;i++){
    const r=righe[i]||["",""];
    const t=doc.splitTextToSize(r[0],100);
    doc.text(t[0]||"",col[0]+2,y); doc.text(r[1],col[1]+2,y);
    doc.setDrawColor(190);doc.line(M,y+2.5,R,y+2.5);doc.setDrawColor(0);
    y+=8;
  }
  y+=6; testo("Data "+dataPdf,M,y); testo("Il dichiarante (timbro e firma)",M+128,y,{w:54});
  y+=12; doc.line(M+128,y,R,y);
  return doc;
}

async function segDicoPdf(btn){
  const D=segDico; if(!D||!D.tipi.length)return;
  if(btn){btn.disabled=true;btn.textContent="Un attimo…";}
  try{
    if(typeof caricaJsPDF==="function"&&!(await caricaJsPDF())){ if(typeof toast==="function")toast("Non riesco a scaricare il modulo PDF: controlla la connessione e riprova"); return; }
    const doc=segDicoPdfDoc(D);
    const slug=String(D.l.descrizione||"lavoro").normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-zA-Z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,40)||"lavoro";
    const nome="dichiarazione-conformita-"+slug+".pdf";
    const blob=doc.output("blob");
    /* nei documenti del lavoro: quella di prima (stessa finestra) si toglie */
    try{
      if(D.docId){ /* sb.raw: la cancella davvero, se no finisce nel Cestino col file gia' tolto */ await (sb.raw?sb.raw("gest_foto"):sb.from("gest_foto")).delete().eq("id",D.docId).eq("user_id",D.uid).select("id"); if(D.docPath)await sb.storage.from("gestionale-foto").remove([D.docPath]); D.docId=null; D.docPath=null; }
      const path=D.uid+"/"+D.id+"/doc/"+Date.now()+"_"+nome;
      const up=await sb.storage.from("gestionale-foto").upload(path,blob,{contentType:"application/pdf"});
      if(!up.error){
        const ins=await sb.from("gest_foto").insert({user_id:D.uid,lavoro_id:D.id,tipo:"documento",operatore:"Capo",storage_path:path,nome_file:nome,categoria:"Dichiarazione di conformità"}).select("id");
        if(ins.error||!ins.data||!ins.data.length){ if(typeof _fileOrfano==="function")await _fileOrfano("gestionale-foto",path); }
        else{ D.docId=ins.data[0].id; D.docPath=path; }
      }
    }catch(e){}
    doc.save(nome);
    if(typeof toast==="function")toast("Scaricata: metti le spunte, firma e dalla al cliente");
    try{ if(typeof rinfresca==="function")rinfresca("lavori"); }catch(e){}
  }finally{ segDicoMostra(); }
}

/* dalla card: scegli il lavoro (in cima gli ultimi finiti) */
function segDicoBottone(){
  return '<div class="seg-let"><button type="button" class="seg-let-btn" data-seg-dico-scegli="1"><span class="seg-let-ic">📄</span>Fai la dichiarazione di un lavoro</button></div>';
}
async function segDicoScegli(){
  const uid=(typeof sbUid!=="undefined"&&sbUid)||window.sbUid; if(!uid)return;
  let lav=[];
  try{ const r=await sb.from("gest_lavori").select("id,descrizione,dove,stato,data_fatto,created_at").eq("user_id",uid).is("eliminato_il",null).order("created_at",{ascending:false}).limit(40); lav=r&&r.data||[]; }catch(e){}
  lav.sort((a,b)=>String(b.data_fatto||"").localeCompare(String(a.data_fatto||""))||String(b.created_at||"").localeCompare(String(a.created_at||"")));
  lav=lav.slice(0,12);
  const chip=x=>'<button type="button" class="seg-sco-chip seg-dico-lav" data-seg-dico-lav="'+esc(String(x.id))+'">'+esc(segLetCorto(String(x.descrizione||"").trim()||"Lavoro",50)+(x.dove?" — "+segLetCorto(x.dove,30):""))
    +(x.data_fatto?'<small>Finito '+esc(segLetGiorno(x.data_fatto))+'</small>':'')+'</button>';
  openSheetGrande('<span class="seg-let-h">Di quale lavoro?</span>',
    '<div class="seg-fin seg-dico">'+(lav.length?'<div class="seg-sco-chips">'+lav.map(chip).join("")+'</div>':'<p class="seg-vuoto">Non hai ancora lavori.</p>')+'</div>',
    '<button class="btn" data-action="close">Annulla</button>');
}

document.addEventListener("click",e=>{
  const t=e.target.closest&&e.target.closest("[data-seg-dico-tipo],[data-seg-dico-come],[data-seg-dico-pdf],[data-seg-dico-scegli],[data-seg-dico-lav],[data-seg-dico-apri],[data-seg-dico-az]");
  if(!t)return;
  e.preventDefault();
  if(t.hasAttribute("data-seg-dico-scegli"))return segDicoScegli();
  if(t.hasAttribute("data-seg-dico-lav"))return window.segConformita(t.getAttribute("data-seg-dico-lav"),{manuale:true});
  if(t.hasAttribute("data-seg-dico-apri"))return segDicoMostra();
  if(t.hasAttribute("data-seg-dico-az")){ window.segDicoTorna=1; if(typeof aziendaForm==="function")aziendaForm(); return; }
  if(!segDico)return;
  if(t.hasAttribute("data-seg-dico-pdf"))return segDicoPdf(t);
  if(t.hasAttribute("data-seg-dico-tipo")){ const k=t.getAttribute("data-seg-dico-tipo"), i=segDico.tipi.indexOf(k); if(i>=0)segDico.tipi.splice(i,1); else segDico.tipi.push(k); segDico.tipi.sort(); }
  if(t.hasAttribute("data-seg-dico-come")){ const k=t.getAttribute("data-seg-dico-come"); segDico.come=segDico.come===k?"":k; }
  segDicoMostra();
});
/* dopo «Salva» in Dati azienda aperto da «Scrivili»: la dichiarazione si riapre coi dati nuovi */
window.segDicoDopoAz=async function(){
  if(!window.segDicoTorna||!segDico)return; window.segDicoTorna=0;
  try{ const r=await sb.from("gest_azienda").select("*").eq("user_id",segDico.uid).maybeSingle(); if(r&&r.data)segDico.az=r.data; }catch(e){}
  segDicoMostra();
};
