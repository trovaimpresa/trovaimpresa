/* 23 dic 2026 — L'APP SI APRE ANCHE SENZA INTERNET.
   1) sw-operaio.js tiene sul telefono la pagina e i suoi file;
   2) qui si tiene l'ultima fotografia di chi sei e dei tuoi lavori (senza
      importi: js/op-agenda-giorno.js non li chiede piu'), cosi' senza rete si
      puo' timbrare (parte da sola dopo) e scrivere la giornata («Salva per dopo»).
   ⛔ La fotografia vale solo se sul telefono c'e' ancora l'accesso di QUELLA
      persona: chi tocca «Esci» la cancella. I permessi veri li decide il database. */
const OP_FOTOGRAFIA = "op_fotografia_v1";
function opAccessoSulTelefono(){
  try{
    const k=Object.keys(localStorage).find(x=>/^sb-.*-auth-token$/.test(x)); if(!k)return null;
    let t=localStorage.getItem(k); if(t.indexOf("base64-")===0)t=atob(t.slice(7));
    const s=JSON.parse(t); const u=(s&&s.user)||(s&&s.currentSession&&s.currentSession.user);
    return (u&&u.id)||null;
  }catch(e){return null;}
}
function opFotografa(){
  if(!MIO.uid||!MIO.impresaId||MIO.lavoriKo)return;
  try{ localStorage.setItem(OP_FOTOGRAFIA,JSON.stringify({uid:MIO.uid,quando:Date.now(),
    mio:{impresaId:MIO.impresaId,operatoreId:MIO.operatoreId,nome:MIO.nome,permessi:MIO.permessi,ruolo:MIO.ruolo||null,tipoStudio:MIO.tipoStudio||null},
    lavori:LAVORI,clienti:CLIENTI,compiti:OP_COMPITI})); }catch(e){}
}
function opDimentica(){ try{localStorage.removeItem(OP_FOTOGRAFIA);localStorage.removeItem("tmb_oggi_v1");}catch(e){} if(window.opCantiere)opCantiere.dimentica(); if(window.opMateriale)opMateriale.dimentica(); if(window.opComeIeri)opComeIeri.dimentica(); if(window.opNonLavoro)opNonLavoro.dimentica(); }
/* true = app aperta con la fotografia */
function opDallaFotografia(uid){
  const chi=opAccessoSulTelefono(); if(!chi||(uid&&uid!==chi))return false;
  let f=null; try{f=JSON.parse(localStorage.getItem(OP_FOTOGRAFIA)||"null");}catch(e){}
  if(!f||f.uid!==chi||!f.mio||!f.mio.impresaId)return false;
  Object.assign(MIO,f.mio,{uid:chi});
  if(!qualcosaDaVedere())return false;
  LAVORI=f.lavori||[]; CLIENTI=f.clienti||{}; OP_COMPITI=f.compiti||[];
  adattaParole();
  $("#hd-name").textContent=MIO.nome||"Operatore";
  renderNav();
  const n=new Date();calY=n.getFullYear();calM=n.getMonth();
  if(puo("lavori")){renderCal();renderDay();}
  show("agenda");
  if(puo("lavori"))tmbAvvia();
  opRete(false);
  return true;
}
/* si rileggono accesso, lavori e giornate: quando torna la rete, e ogni 15 secondi finche' manca */
async function opRiparti(){
  if(!sb||navigator.onLine===false)return;
  try{ const {data}=await sb.auth.getSession(); if(data&&data.session)await boot(data.session); }catch(e){}
  if(window.mgRidisegna&&!document.getElementById("op-rete"))window.mgRidisegna();
}
/* la striscia in alto: si vede solo senza rete */
let _opRiprova=null;
function opRete(si){
  if(si){clearInterval(_opRiprova);_opRiprova=null;}
  else if(!_opRiprova)_opRiprova=setInterval(opRiparti,15000);
  let s=document.getElementById("op-rete");
  if(si){ if(s)s.remove(); return; }
  if(s)return;
  s=document.createElement("div"); s.id="op-rete"; s.setAttribute("role","status");
  s.innerHTML='<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 2l20 20"/><path d="M8.5 16.4a5 5 0 0 1 7 0"/><path d="M5 12.9a10 10 0 0 1 5.2-2.7"/><path d="M19 12.9a10 10 0 0 0-2.3-1.7"/><path d="M2 8.8a15 15 0 0 1 4.2-2.6"/><path d="M22 8.8a15 15 0 0 0-11.3-3.8"/><path d="M12 20h.01"/></svg>'
    +'<span><b>Manca la rete</b>'+(puo("rapportini")?"Puoi timbrare e salvare la giornata.":"Puoi scrivere la giornata e salvarla.")+'</span>';
  const h=document.querySelector("#app header"); if(h&&h.parentNode)h.parentNode.insertBefore(s,h.nextSibling);
}
(function(){
  const st=document.createElement("style");
  st.textContent="#op-rete{display:flex;align-items:center;gap:12px;background:#fff7ed;color:#7a3b00;border-bottom:2px solid #ff8800;padding:12px 16px;font-size:17px;line-height:1.3}#op-rete svg{flex:none}#op-rete b{display:block;font-size:19px}";
  document.head.appendChild(st);
  window.addEventListener("offline",()=>{ if(MIO.impresaId)opRete(false); });
  /* torna la rete: si rileggono accesso, lavori e giornate */
  window.addEventListener("online",()=>setTimeout(opRiparti,800));
  if("serviceWorker" in navigator&&window.isSecureContext&&!window.__opNienteSw){
    window.addEventListener("load",()=>setTimeout(async()=>{
      try{
        const reg=await navigator.serviceWorker.register("/sw-operaio.js",{scope:"/gestionale-operatore"});
        const w=await new Promise(ok=>{ const x=reg.active||reg.waiting||reg.installing; if(!x||x.state==="activated")return ok(reg.active); x.addEventListener("statechange",()=>{if(x.state==="activated")ok(x);}); });
        setTimeout(()=>{ if(w)w.postMessage({tipo:"tieni",file:performance.getEntriesByType("resource").map(r=>r.name)}); },4000);
      }catch(e){}
    },1500));
  }
})();
