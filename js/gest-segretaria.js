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
  {id:"scontrino",ico:"🧾", quando:"Foto dello scontrino o della fattura", fa:"Spesa segnata sul lavoro giusto e mandata alla commercialista", costo:"1 credito a foto", gratis:false, pronto:false},
  {id:"finito",   ico:"✅", quando:"Quando un lavoro è finito",            fa:"Fattura pronta da firmare e richiesta di recensione", costo:"1-2 crediti", gratis:false, pronto:false},
  {id:"lettera",  ico:"✉️", quando:"Foto di una lettera (INPS, PEC, multa)", fa:"Ti spiega cosa vogliono e segna la scadenza", costo:"1 credito a foto", gratis:false, pronto:true},
  {id:"cantiere", ico:"🏗️", quando:"Quando apri un cantiere",             fa:"Pacchetto pronto: DURC, visura, patente a crediti, POS, assicurazione", costo:"Gratis", gratis:true, pronto:false},
  {id:"mese",     ico:"📅", quando:"A fine mese",                          fa:"Riassunto alla commercialista: entrate, spese, tasse in arrivo", costo:"Gratis", gratis:true, pronto:false}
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
    const r=await sb.from("gest_segretaria_diario").select("id,automatismo,testo,creato").eq("user_id",uid).order("creato",{ascending:false}).limit(30);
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
    + (on&&a.id==="pagato"&&segComm!==null?segAChi():'')
    + (on&&a.id==="lettera"?segLetBottoni():'')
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
  box.innerHTML=''
    + '<div class="seg-testa"><div class="seg-faccia"></div>'
    +   '<div class="seg-tit"><h2>La tua segretaria <em>Emilia</em></h2><p>Accendi una volta, poi le carte le fa lei.</p></div>'
    +   (cr.trim()?'<a class="seg-cred" href="/ricarica-crediti.html">Crediti: '+esc(cr.trim())+'</a>':'')
    + '</div>'
    + '<div class="seg-lista">'+SEG_AUTO.map(segCard).join("")+'</div>'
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
function segLetEuro(n){ return (Math.round((+n||0)*100)/100).toLocaleString("it-IT",{minimumFractionDigits:2,maximumFractionDigits:2})+" €"; }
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
