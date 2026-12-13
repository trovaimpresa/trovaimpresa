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
  {id:"pagato",   ico:"💶", quando:"Quando il cliente paga",               fa:"Fattura alla commercialista e segnata «pagata»", costo:"Gratis",          gratis:true,  pronto:false},
  {id:"scontrino",ico:"🧾", quando:"Foto dello scontrino o della fattura", fa:"Spesa segnata sul lavoro giusto e mandata alla commercialista", costo:"1 credito a foto", gratis:false, pronto:false},
  {id:"finito",   ico:"✅", quando:"Quando un lavoro è finito",            fa:"Fattura pronta da firmare e richiesta di recensione", costo:"1-2 crediti", gratis:false, pronto:false},
  {id:"lettera",  ico:"✉️", quando:"Foto di una lettera (INPS, PEC, multa)", fa:"Ti spiega cosa vogliono e segna la scadenza", costo:"1 credito a foto", gratis:false, pronto:false},
  {id:"cantiere", ico:"🏗️", quando:"Quando apri un cantiere",             fa:"Pacchetto pronto: DURC, visura, patente a crediti, POS, assicurazione", costo:"Gratis", gratis:true, pronto:false},
  {id:"mese",     ico:"📅", quando:"A fine mese",                          fa:"Riassunto alla commercialista: entrate, spese, tasse in arrivo", costo:"Gratis", gratis:true, pronto:false}
];
let segStato={}, segDiario=[], segKo=false;

function segData(s){
  try{return new Date(s).toLocaleDateString("it-IT",{day:"numeric",month:"short"}).replace(".","");}catch(e){return "";}
}

async function segCarica(){
  segStato={}; segDiario=[]; segKo=false;
  if(typeof sb==="undefined"||!sb)return;
  const uid=(typeof sbUid!=="undefined"&&sbUid)||window.sbUid; if(!uid)return;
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
    + (on&&ultima?'<div class="seg-ultima">Ultima cosa: <b>'+segData(ultima.creato)+'</b> — '+esc(ultima.testo)+'</div>':'')
    + '</div>';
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
