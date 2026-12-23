/* =====================================================================
   op-materiale.js — «MANCA MATERIALE» nell'app dell'operaio (23 dic 2026,
   schema e foto approvati da Alex). Riquadro nella prima pagina: si sceglie
   il cantiere (quello di oggi e' gia' scelto), si scrive o si detta, «Manda
   al capo». Ogni cosa diventa una riga (js/materiale-righe.js). Sotto, le
   sue richieste: quando il capo tocca «Preso» si legge qui.
   Il capo: js/gest-materiale.js. Allo studio tecnico non c'e'.
   ⛔ L'operaio non legge ne' scrive la tabella gest_materiale_manca: passa da
      gest_manca_mie / gest_manca_manda / gest_manca_togli
      (sql/2026-12-23-manca-materiale.sql). Niente prezzi.
   ⛔ Senza rete la richiesta resta sul telefono (CODA) con l'ora vera e parte
      da sola. L'id di ogni riga nasce qui: mandata due volte = una riga sola.
   ===================================================================== */
(function(){
  "use strict";
  const CODA="op_materiale_coda_v1", VISTE="op_materiale_viste_v1";
  let R=[], letto=false, urg=false, manda=null, giro=0;
  const el=id=>document.getElementById(id);
  const studio=()=>MIO.tipoStudio==="professionista";
  const dentro=()=>document.body.classList.contains("oh-sez")&&location.hash==="#sez-manca";
  function giorno(n){const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+n);return ymd(d);}
  function quando(t){
    const d=new Date(t); if(!t||isNaN(d))return ""; const g=ymd(d);
    return g===giorno(0)?d.getHours()+":"+String(d.getMinutes()).padStart(2,"0"):g===giorno(-1)?"ieri":d.toLocaleDateString("it-IT",{day:"numeric",month:"long"});
  }
  function uuid(){
    if(window.crypto&&crypto.randomUUID)return crypto.randomUUID();
    const b=crypto.getRandomValues(new Uint8Array(16)); b[6]=b[6]&15|64; b[8]=b[8]&63|128;
    const h=[...b].map(x=>x.toString(16).padStart(2,"0")).join("");
    return h.slice(0,8)+"-"+h.slice(8,12)+"-"+h.slice(12,16)+"-"+h.slice(16,20)+"-"+h.slice(20);
  }

  /* ---- la coda di chi e' senza rete ---- */
  function tutta(){try{const c=JSON.parse(localStorage.getItem(CODA)||"[]");return Array.isArray(c)?c:[];}catch(e){return [];}}
  const mia=x=>x&&x.uid===MIO.uid&&x.impresa===MIO.impresaId;
  const coda=()=>tutta().filter(mia);
  function codaScrivi(l){try{if(l.length)localStorage.setItem(CODA,JSON.stringify(l));else localStorage.removeItem(CODA);return true;}catch(e){return false;}}
  const senzaRete=e=>navigator.onLine===false||/Failed to fetch|Load failed|NetworkError|connection|timeout/i.test(String((e&&e.message)||e||""));
  function codaManda(){
    if(manda)return manda;
    if(navigator.onLine===false||!MIO.uid||!MIO.impresaId)return Promise.resolve();
    return manda=(async()=>{
      while(true){
        const x=coda()[0]; if(!x)break;
        const r=await sb.rpc("gest_manca_manda",{_impresa:x.impresa,_lavoro:x.lav||null,_righe:x.righe,_urgente:!!x.urg,_quando:x.t}).then(r=>r,e=>({error:e}));
        if(r.error&&senzaRete(r.error))break;
        codaScrivi(tutta().filter(y=>y.k!==x.k));
        if(r.error){
          /* non si perde quello che ha scritto */
          const t=el("om-testo"); if(t&&!t.value.trim())t.value=x.righe.map(y=>y.testo).join("\n");
          toast("Non mandato: "+(r.error.message||"riprova"));
        }else{
          x.righe.forEach(y=>{if(!R.some(z=>z.id===y.id))R.push({id:y.id,testo:y.testo,urgente:!!x.urg,created_at:x.t,preso_il:null,cantiere:x.nome||""});});
          if(window.avvSquadra)window.avvSquadra.suona("manca",x.righe[0].id);
        }
      }
    })().finally(()=>{manda=null;});
  }

  async function carica(){
    if(!MIO.impresaId||!puo("lavori")||studio())return;
    const g=++giro;
    await codaManda();
    const r=await sb.rpc("gest_manca_mie",{_impresa:MIO.impresaId}).then(r=>r,e=>({error:e}));
    if(g!==giro)return;
    if(!r.error&&Array.isArray(r.data)){R=r.data;letto=true;try{localStorage.setItem(VISTE,JSON.stringify({uid:MIO.uid,impresa:MIO.impresaId,r:R}));}catch(e){}}
    elenco();
  }

  /* ---- i cantieri fra cui scegliere, in cima quello di oggi ---- */
  function cantieri(){
    const oggi=giorno(0), V=[];
    const metti=(id,n,o)=>{const v=V.find(x=>x.id===id);if(v)v.o=v.o||o;else V.push({id:id,n:n||"Cantiere",o:o});};
    (typeof OP_COMPITI!=="undefined"?OP_COMPITI:[]).forEach(c=>{if(c.stato!=="finito"||(c.finito_il&&ymd(new Date(c.finito_il))===oggi))metti(c.lavoro_id,c.descrizione||c.dove,c.giorno===oggi||c.stato==="iniziato");});
    (LAVORI||[]).forEach(l=>{if(!opVecchio(l)&&(!opFatto(l)||l.data_fatto===oggi))metti(l.id,l.descrizione||l.dove||opTitolo(l),l.data_prevista===oggi||l.stato==="in_corso");});
    return V.sort((a,b)=>(b.o?1:0)-(a.o?1:0));
  }

  function pannello(){
    let p=el("op-p-manca"); if(p)return p;
    const pl=el("op-p-lavori"); if(!pl)return null;
    p=document.createElement("div"); p.id="op-p-manca";
    p.innerHTML='<div class="cn-card"><label class="om-l" for="om-lav">Cantiere</label><select id="om-lav"></select>'
      +'<label class="om-l" for="om-testo">Cosa manca</label><textarea id="om-testo" maxlength="3000" placeholder="Es. 10 sacchi di colla, 2 tubi di silicone"></textarea>'
      +'<button type="button" id="om-urg" aria-pressed="false">Serve subito</button>'
      +'<button type="button" class="cn-gr" id="om-manda">Manda al capo</button></div><div id="om-lista"></div>';
    pl.parentNode.insertBefore(p,pl.nextSibling);
    el("om-urg").onclick=()=>{urg=!urg;segnoUrg();};
    el("om-manda").onclick=invia;
    el("om-lista").addEventListener("click",ev=>{const b=ev.target.closest("[data-om]");if(b)togli(b.dataset.om);});
    return p;
  }
  function segnoUrg(){const b=el("om-urg");b.classList.toggle("on",urg);b.setAttribute("aria-pressed",String(urg));b.textContent=(urg?"✓ ":"")+"Serve subito";}
  function scelta(){
    const s=el("om-lav"), prima=s.value, scelto=s.options.length>0&&s._tocco, C=cantieri();
    s.innerHTML=C.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.n.slice(0,90))+'</option>').join("")+'<option value="">'+(C.length?"Un altro posto":"Nessun cantiere")+'</option>';
    if(scelto&&[...s.options].some(o=>o.value===prima))s.value=prima;
    s.onchange=()=>{s._tocco=true;};
  }
  function elenco(){
    const box=el("om-lista"); if(!box)return;
    const att=[]; coda().forEach(x=>x.righe.forEach(y=>{if(!R.some(z=>z.id===y.id))att.push({id:y.id,testo:y.testo,urgente:x.urg,created_at:x.t,cantiere:x.nome,coda:1});}));
    const L=att.concat(R).sort((a,b)=>String(new Date(b.created_at).toISOString()).localeCompare(new Date(a.created_at).toISOString()));
    const h=!L.length?"":'<div class="cn-card"><div class="cn-lab">Le mie richieste</div>'+L.map(r=>
      '<div class="om-r"><div><b>'+esc(r.testo)+'</b><small>'+esc([r.cantiere,quando(r.created_at)].filter(Boolean).join(" · "))+(r.urgente&&!r.preso_il?' · <span class="om-sub">Serve subito</span>':"")+(r.coda?'<br>Parte quando torna la rete':"")+'</small></div>'
      +(r.preso_il?'<span class="cn-st g">Preso '+esc(quando(r.preso_il))+'</span>':'<button type="button" class="om-x" data-om="'+esc(r.id)+'" aria-label="Togli '+esc(r.testo)+'">×</button>')+'</div>').join("")+'</div>';
    if(box._h!==h){box._h=h;box.innerHTML=h;}
  }

  async function invia(){
    const t=el("om-testo"), righe=window.materialeRighe(t.value), b=el("om-manda");
    if(b.disabled)return;
    if(!righe.length){toast("Scrivi cosa manca.");t.focus();return;}
    if(righe.length>30){toast("Sono più di 30 cose: mandale in due volte.");return;}
    const s=el("om-lav"), o=s.selectedOptions[0];
    const x={k:uuid(),uid:MIO.uid,impresa:MIO.impresaId,lav:s.value||null,nome:s.value?o.textContent:"",righe:righe.map(r=>({id:uuid(),testo:r})),urg:urg,t:new Date().toISOString()};
    if(!codaScrivi(tutta().concat([x]))){toast("Non mandato: la memoria del telefono è piena.");return;}
    b.disabled=true; b.textContent="Un attimo…";
    t.value=""; urg=false; segnoUrg(); elenco();
    try{await codaManda();if(coda().some(y=>y.k===x.k))await codaManda();}finally{b.disabled=false;b.textContent="Manda al capo";}
    elenco();
    if(coda().some(y=>y.k===x.k))toast("Salvato sul telefono: parte da solo quando torna la rete.");
    else if(R.some(r=>r.id===x.righe[0].id)){if(typeof window.tiSpunta==="function")window.tiSpunta("Mandato al capo");else toast("Mandato al capo ✔");carica();}
  }
  async function togli(id){
    const c=coda().find(x=>x.righe.some(y=>y.id===id)), r=R.find(x=>x.id===id)||(c&&c.righe.find(y=>y.id===id)); if(!r)return;
    if(!(await window.tiChiedi("Togliere «"+r.testo+"» dalla lista?",{si:"Togli",no:"Annulla",rosso:true})))return;
    if(c&&!manda){   /* non e' ancora partita: si toglie dal telefono */
      codaScrivi(tutta().map(x=>x.k===c.k?Object.assign({},x,{righe:x.righe.filter(y=>y.id!==id)}):x).filter(x=>x.righe&&x.righe.length));
      elenco(); return;
    }
    const x=await sb.rpc("gest_manca_togli",{_id:id}).then(r=>r,e=>({error:e}));
    if(x.error){toast(senzaRete(x.error)?"Manca la rete: riprova dopo.":"Non tolto: "+(x.error.message||"riprova"));return;}
    if(x.data!==true){toast("Il capo l'ha già preso.");carica();return;}
    R=R.filter(y=>y.id!==id); elenco(); toast("Tolto ✔");
  }

  const css=document.createElement("style");
  css.textContent=".om-l{display:block;font-size:18px;font-weight:800;color:#0a2a4d;margin:0 0 8px}"
    +"#om-lav{width:100%;box-sizing:border-box;border:2px solid #dcdad5;border-radius:14px;padding:15px 14px;font:inherit;font-size:19px;font-weight:700;color:#0a2a4d;background:#fff;margin-bottom:16px}"
    +"#om-testo{width:100%;box-sizing:border-box;min-height:130px;border:2px solid #dcdad5;border-radius:16px;padding:14px;font:inherit;font-size:19px;background:#f7f6f3;color:#0b1220}"
    +"#om-urg{display:block;width:100%;margin:12px 0;padding:15px;border-radius:14px;border:2px solid #d5dbe3;background:#fff;color:#0a2a4d;font:inherit;font-size:19px;font-weight:800;cursor:pointer}#om-urg.on{background:#fdecea;border-color:#b3261e;color:#b3261e}"
    +"#om-manda{margin:0}#om-manda:disabled{opacity:.6}#om-lista .cn-lab{margin-bottom:12px}#op-p-manca{padding-bottom:110px}"
    +".om-r{display:flex;gap:10px;align-items:center;border-top:1.5px solid #dfe5ec;padding:14px 0}.om-r:last-child{padding-bottom:0}.om-r>div{flex:1;min-width:0}.om-r b{display:block;font-size:19px;color:#0b1220;line-height:1.3;overflow-wrap:anywhere}.om-r small{display:block;font-size:16px;color:#475569;margin-top:3px;overflow-wrap:anywhere}.om-r .cn-st{flex:none}"
    +".om-x{flex:none;width:50px;height:50px;border:1.5px solid #d5dbe3;border-radius:12px;background:#fff;color:#b3261e;font-size:26px;line-height:1;cursor:pointer}.om-sub{color:#b3261e;font-weight:800}";
  document.head.appendChild(css);

  const riprova=async()=>{if(!MIO.uid||navigator.onLine===false||!coda().length)return;await codaManda();if(coda().length)await codaManda();elenco();};   /* 23 dic 2026 — se la rete torna mentre un invio sta ancora provando, quel giro fallisce: si riprova subito, e poi ogni 10 secondi finche' resta qualcosa (prima aspettava fino alla riapertura dell'app) */
  window.addEventListener("online",()=>setTimeout(riprova,1200)); setInterval(()=>{if(!document.hidden)riprova();},10000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden&&dentro())carica();});
  /* una richiesta rimasta dall'ultima volta parte appena si apre l'app */
  let n=0; const tm=setInterval(()=>{if(typeof MIO!=="undefined"&&MIO.uid&&MIO.impresaId){clearInterval(tm);if(coda().length)codaManda();}else if(++n>120)clearInterval(tm);},1000);

  window.opMateriale={
    /* aperta da un avviso, la pagina arriva prima dei lavori: quando arrivano si rifa' la scelta (loadLavori) */
    cantieri:function(){if(el("om-lav"))scelta();},
    serve:()=>!studio()&&puo("lavori"),
    apri:function(){
      if(!pannello())return; el("op-p-manca").classList.remove("hidden");
      if(!letto&&!R.length)try{const v=JSON.parse(localStorage.getItem(VISTE)||"null");if(v&&v.uid===MIO.uid&&v.impresa===MIO.impresaId)R=v.r||[];}catch(e){}
      el("om-lav")._tocco=false; scelta(); elenco(); carica();
    },
    dimentica:function(){R=[];letto=false;urg=false;try{localStorage.removeItem(VISTE);}catch(e){}const p=el("op-p-manca");if(p)p.remove();}
  };
})();
