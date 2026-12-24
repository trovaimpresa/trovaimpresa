/* =====================================================================
   op-non-lavoro.js — «NON LAVORO» nell'app dell'operaio (23 dic 2026,
   schema e foto approvati da Alex). Ferie, permesso o malattia: si toccano i
   giorni e «Manda al capo». Sotto, le sue richieste con la risposta.
   Il capo: js/gest-non-lavoro.js (in Giornate).
   ⛔ NON e' una giornata: sta in gest_non_lavoro, mai in
      gest_giornate_proposte. Niente ore, «Come ieri» non la vede.
   ⛔ L'operaio non legge ne' scrive la tabella: gest_nonlav_mie / _manda /
      _togli (sql/2026-12-23-non-lavoro.sql).
   ⛔ Malattia: niente dettagli e niente note. Il capo segna solo «Ho visto».
   ⛔ Senza rete la richiesta resta sul telefono (CODA) e parte da sola; l'id
      nasce qui: mandata due volte = una riga sola.
   Va caricato DOPO js/ti-calendario.js. Banco: tools/banco-giornate-operaio/non-lavoro.js
   ===================================================================== */
(function(){
  "use strict";
  const CODA="op_nonlav_coda_v1", VISTE="op_nonlav_viste_v1";
  const TIPI=[["ferie","Ferie"],["permesso","Permesso"],["malattia","Malattia"]], NOME={ferie:"Ferie",permesso:"Permesso",malattia:"Malattia"};
  let R=[], letto=false, manda=null, giro=0, verso="", F=null;   /* F = {tipo, mezza, ym, st, msg, invio} */
  const el=id=>document.getElementById(id);
  const pronto=()=>typeof MIO!=="undefined"&&!!sb&&!!MIO.uid&&!!MIO.impresaId&&!!MIO.operatoreId;
  const oggi=()=>ymd(new Date());
  const senzaRete=e=>navigator.onLine===false||/Failed to fetch|Load failed|NetworkError|connection|timeout/i.test(String((e&&e.message)||e||""));
  function uuid(){
    if(window.crypto&&crypto.randomUUID)return crypto.randomUUID();
    const b=crypto.getRandomValues(new Uint8Array(16)); b[6]=b[6]&15|64; b[8]=b[8]&63|128;
    const h=[...b].map(x=>x.toString(16).padStart(2,"0")).join("");
    return h.slice(0,8)+"-"+h.slice(8,12)+"-"+h.slice(12,16)+"-"+h.slice(16,20)+"-"+h.slice(20);
  }
  const nuovo=()=>({tipo:"",mezza:false,ym:oggi().slice(0,7),st:{scelti:[],toccato:true,ultimo:""},msg:"",invio:false});

  /* ---- la coda di chi e' senza rete ---- */
  function tutta(){try{const c=JSON.parse(localStorage.getItem(CODA)||"[]");return Array.isArray(c)?c:[];}catch(e){return [];}}
  const coda=()=>tutta().filter(x=>x&&x.uid===MIO.uid&&x.impresa===MIO.impresaId);
  function codaScrivi(l){try{if(l.length)localStorage.setItem(CODA,JSON.stringify(l));else localStorage.removeItem(CODA);return true;}catch(e){return false;}}
  function tieni(){try{localStorage.setItem(VISTE,JSON.stringify({uid:MIO.uid,impresa:MIO.impresaId,r:R}));}catch(e){}}
  let errore="";
  function codaManda(){
    if(manda)return manda;
    if(navigator.onLine===false||!pronto()||!coda().length)return Promise.resolve();
    return manda=(async()=>{
      for(let x;(x=coda()[0]);){
        const r=await sb.rpc("gest_nonlav_manda",{_impresa:x.impresa,_id:x.k,_tipo:x.tipo,_giorni:x.giorni,_mezza:!!x.mezza,_quando:x.t}).then(r=>r,e=>({error:e}));
        if(r.error&&senzaRete(r.error))break;
        codaScrivi(tutta().filter(y=>y.k!==x.k));
        if(r.error){errore=r.error.message||"riprova";toast("Non mandata: "+errore);}
        else{
          if(!R.some(z=>z.id===x.k))R.unshift({id:x.k,tipo:x.tipo,giorni:x.giorni,mezza:!!x.mezza,stato:"attesa",motivo:null,created_at:x.t});
          tieni();
          if(window.avvSquadra)window.avvSquadra.suona("non_lavoro",x.k);
        }
      }
    })().finally(()=>{manda=null;});
  }
  async function carica(){
    if(!pronto())return;
    const g=++giro;
    if(!letto&&!R.length)try{const v=JSON.parse(localStorage.getItem(VISTE)||"null");if(v&&v.uid===MIO.uid&&v.impresa===MIO.impresaId)R=v.r||[];}catch(e){}
    await codaManda();
    const r=await sb.rpc("gest_nonlav_mie",{_impresa:MIO.impresaId}).then(r=>r,e=>({error:e}));
    if(g!==giro)return;
    if(!r.error&&Array.isArray(r.data)){R=r.data;letto=true;tieni();}
    if(el("op-p-nonlav"))disegna();
  }

  /* in attesa di partire + mandate */
  const inCoda=()=>coda().filter(x=>!R.some(r=>r.id===x.k)).map(x=>({id:x.k,tipo:x.tipo,giorni:x.giorni,mezza:x.mezza,stato:"attesa",created_at:x.t,coda:1}));
  function tutte(){return pronto()?inCoda().concat(R).sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)):[];}
  /* i giorni gia' presi: giorno -> tipo (la malattia vince) */
  function presi(){const g={};tutte().filter(r=>r.stato!=="no").forEach(r=>(r.giorni||[]).forEach(d=>{if(g[d]!=="malattia")g[d]=r.tipo;}));return g;}
  /* un giorno gia' preso non si richiede; la malattia si', se li' c'erano ferie o permesso */
  const chiuso=(p,d)=>!!p[d]&&!(F.tipo==="malattia"&&p[d]!=="malattia");

  function pannello(){
    let p=el("op-p-nonlav"); if(p)return p;
    const pl=el("op-p-lavori"); if(!pl)return null;
    p=document.createElement("div"); p.id="op-p-nonlav"; p.innerHTML='<div class="cn-card" id="nl-form"></div><div id="nl-ele"></div>';
    pl.parentNode.insertBefore(p,pl.nextSibling);
    p.addEventListener("click",clic);
    return p;
  }
  function disegna(){
    const f=el("nl-form"); if(!f||!F)return;
    const P=presi(), nl={}, bl={}; Object.keys(P).forEach(d=>{nl[d]=NOME[P[d]].toLowerCase();if(chiuso(P,d))bl[d]=1;});
    if(!F.invio)F.st.scelti=F.st.scelti.filter(d=>!bl[d]);   /* mentre parte e' in coda: se il server dice no, i giorni restano scelti */
    const mese=Object.keys(P).some(d=>d.slice(0,7)===F.ym), h='<div class="nl-t" role="group" aria-label="Perché non lavori">'+TIPI.map(t=>'<button type="button" data-nl="tipo" data-v="'+t[0]+'" aria-pressed="'+(F.tipo===t[0])+'"'+(F.tipo===t[0]?' class="on"':'')+'>'+t[1]+'</button>').join("")+'</div>'
      +window.tiCal.html({ym:F.ym,scelti:F.st.scelti,nav:true,nonLavoro:nl,bloccati:bl,leggenda:false,festeSotto:false})
      +(F.tipo==="permesso"?'<div class="nl-m" role="group" aria-label="Quanto"><button type="button" data-nl="intero" aria-pressed="'+!F.mezza+'"'+(F.mezza?'':' class="on"')+'>Tutto il giorno</button><button type="button" data-nl="mezza" aria-pressed="'+F.mezza+'"'+(F.mezza?' class="on"':'')+'>Mezza giornata</button></div>':'')
      +(mese?'<div class="nl-l"><i></i>Non lavoro</div>':'')
      +'<div class="nl-err" role="alert">'+esc(F.msg)+'</div>'
      +'<button type="button" class="cn-gr" data-nl="manda"'+(F.invio?' disabled':'')+'>'+(F.invio?"Mando…":"Manda al capo")+'</button>';
    if(f._h!==h){f._h=h;f.innerHTML=h;}
    const L=tutte(), chi=MIO.tipoStudio==="professionista"?"Il titolare":"Il capo";
    const e=!L.length?"":'<div class="cn-card"><div class="cn-lab">Le mie richieste</div>'+L.map(r=>
      '<div class="nl-r"><div><b>'+NOME[r.tipo]+'</b><small>'+esc(window.tiCal.periodo(r.giorni))+(r.mezza?" · mezza giornata":"")+'</small>'
      +(r.coda?'<span class="cn-st nl-at">Parte quando torna la rete</span>':r.stato==="attesa"?'<span class="cn-st nl-at">Aspetta il capo</span>':r.stato==="no"?'<span class="cn-st r">No</span>':'<span class="cn-st g">'+(r.tipo==="malattia"?chi+" ha visto":"Sì")+'</span>')
      +(r.stato==="no"&&r.motivo?'<div class="nl-w mg-perche">'+chi+': «<span class="ti-orig">'+esc(r.motivo)+'</span>»</div>':'')+'</div>'
      +(r.stato==="attesa"?'<button type="button" class="nl-x" data-nl="togli" data-id="'+esc(r.id)+'" aria-label="Togli '+NOME[r.tipo]+", "+esc(window.tiCal.periodo(r.giorni))+'">×</button>':'')+'</div>').join("")+'</div>';
    const b=el("nl-ele"); if(b._h!==e){b._h=e;b.innerHTML=e;}
  }
  function clic(ev){
    const b=ev.target.closest("button"); if(!b||!F||F.invio)return;
    if(b.dataset.tical){
      const d=b.dataset.tical, s=F.st.scelti, i=s.indexOf(d);
      if(i>=0)s.splice(i,1);else s.push(d); s.sort(); F.st.ultimo=d; F.msg=""; disegna(); return;
    }
    if(b.dataset.ticalNav){F.ym=window.tiCal.sposta(F.ym,+b.dataset.ticalNav);disegna();return;}
    const a=b.dataset.nl; if(!a)return;
    if(a==="togli"){togli(b.dataset.id);return;}
    if(a==="manda"){invia();return;}
    if(a==="tipo"){F.tipo=b.dataset.v;if(F.tipo!=="permesso")F.mezza=false;}
    if(a==="mezza"||a==="intero")F.mezza=a==="mezza";
    F.msg=""; disegna();
  }
  async function invia(){
    if(!F.tipo){F.msg="Tocca ferie, permesso o malattia.";disegna();return;}
    if(!F.st.scelti.length){F.msg="Tocca almeno un giorno.";disegna();return;}
    if(F.st.scelti.length>62){F.msg="Sono troppi giorni: mandali in due volte.";disegna();return;}
    const x={k:uuid(),uid:MIO.uid,impresa:MIO.impresaId,tipo:F.tipo,giorni:F.st.scelti.slice(),mezza:F.mezza,t:new Date().toISOString()};
    if(!codaScrivi(tutta().concat([x]))){F.msg="Non mandata: la memoria del telefono è piena.";disegna();return;}
    const f=F; f.invio=true; f.msg=""; errore=""; disegna();
    try{await codaManda();if(coda().some(y=>y.k===x.k))await codaManda();}finally{f.invio=false;}
    if(F!==f)return;
    if(coda().some(y=>y.k===x.k)){F=nuovo();F.ym=f.ym;disegna();toast("Salvata sul telefono: parte da sola quando torna la rete.");return;}
    if(R.some(r=>r.id===x.k)){F=nuovo();F.ym=f.ym;disegna();if(typeof window.tiSpunta==="function")window.tiSpunta("Mandata al capo");else toast("Mandata al capo ✔");casa();carica();return;}
    f.msg="Non mandata: "+(errore||"riprova")+(/[.!?]$/.test(errore)?"":"."); disegna(); carica();   /* i giorni scelti restano */
  }
  async function togli(id){
    const c=coda().find(x=>x.k===id), r=tutte().find(x=>x.id===id); if(!r)return;
    if(!(await window.tiChiedi("Togliere "+(r.tipo==="permesso"?"il permesso":r.tipo==="malattia"?"la malattia":"le ferie")+" di "+window.tiCal.periodo(r.giorni)+"?",{si:"Togli",no:"Annulla",rosso:true})))return;
    if(c&&!manda){codaScrivi(tutta().filter(x=>x.k!==id));disegna();casa();return;}
    const x=await sb.rpc("gest_nonlav_togli",{_id:id}).then(r=>r,e=>({error:e}));
    if(x.error){toast(senzaRete(x.error)?"Manca la rete: riprova dopo.":"Non tolta: "+(x.error.message||"riprova"));return;}
    if(x.data!==true){toast("Il capo ha già risposto.");carica();return;}
    R=R.filter(y=>y.id!==id); tieni(); disegna(); casa(); toast("Tolta ✔");
  }
  /* «Come ieri» guarda se oggi non lavoro */
  function casa(){try{if(window.opComeIeri&&opComeIeri.rifai)opComeIeri.rifai();if(window.mgCalendario)window.mgCalendario();if(window.opOggi)opOggi.cerca();}catch(e){}}

  const css=document.createElement("style");
  css.textContent="#op-p-nonlav{padding-bottom:110px}#nl-form{padding:14px 12px}#nl-form .tical-box{padding:6px}#nl-form .tical-h,#nl-form .tical-g{gap:4px}#nl-form .tical .cg{aspect-ratio:auto;height:46px;width:100%;min-width:0}#nl-form .cn-gr{margin:14px 0 0}#nl-form .cn-gr:disabled{opacity:.6}"
    +".nl-t{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:18px}.nl-m{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:16px}.nl-t button,.nl-m button{border:2px solid #d5dbe3;background:#fff;border-radius:14px;padding:16px 2px;font:inherit;font-size:18px;font-weight:800;color:#0a2a4d;cursor:pointer}.nl-m button{font-size:17px}.nl-t .on,.nl-m .on{background:#0a2a4d;border-color:#0a2a4d;color:#fff}"
    +".nl-l{display:flex;gap:7px;align-items:center;font-size:16px;color:#475569;margin-top:10px}.nl-l i{width:18px;height:18px;border-radius:5px;background:#e3edff;border:2px solid #8fb4f5;box-sizing:border-box}.nl-err{color:#b3261e;font-weight:800;font-size:17px;margin-top:12px}.nl-err:empty{display:none}"
    +".nl-r{display:flex;gap:10px;align-items:center;border-top:1.5px solid #dfe5ec;padding:14px 0}.nl-r:last-child{padding-bottom:0}.nl-r>div{flex:1;min-width:0}.nl-r b{display:block;font-size:19px;color:#0b1220}.nl-r small{display:block;font-size:17px;color:#475569;margin-top:3px;overflow-wrap:anywhere}.nl-r .cn-st{display:inline-block;margin-top:6px}.nl-at{background:#FEF3C7;color:#92400E}.nl-w{color:#b3261e;font-weight:800;font-size:16px;margin-top:6px;overflow-wrap:anywhere}"
    +".nl-x{flex:none;width:50px;height:50px;border:1.5px solid #d5dbe3;border-radius:12px;background:#fff;color:#b3261e;font-size:26px;line-height:1;cursor:pointer}";
  document.head.appendChild(css);

  const riprova=async()=>{if(!pronto()||navigator.onLine===false||!coda().length)return;await codaManda();if(coda().length)await codaManda();if(el("op-p-nonlav"))disegna();casa();};   /* 23 dic 2026 — se la rete torna mentre un invio sta ancora provando, quel giro fallisce: si riprova subito, e poi ogni 10 secondi finche' resta qualcosa (prima aspettava fino alla riapertura dell'app) */
  window.addEventListener("online",()=>setTimeout(()=>riprova().then(()=>{if(pronto())carica().then(casa);}),1200)); setInterval(()=>{if(!document.hidden)riprova();},10000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden&&pronto())carica().then(casa);});
  let n=0; const tm=setInterval(()=>{if(pronto()){clearInterval(tm);carica().then(casa);}else if(++n>120)clearInterval(tm);},700);

  window.opNonLavoro={
    serve:pronto,
    /* oggi non lavora per tutto il giorno (chiesto o gia' detto si') */
    oggi:function(){const d=oggi();return tutte().some(r=>r.stato!=="no"&&!r.mezza&&(r.giorni||[]).indexOf(d)>=0);},
    /* giorno -> tipo, per il calendario e il «Giorno dimenticato»; null = non ancora letti */
    presi:function(){return letto?presi():null;},
    /* 24 dic 2026 — aperto da un giorno dimenticato: il giorno e' gia' scelto */
    vai:function(d){verso=d;window.opCasaApri("nonlav");},
    apri:function(){const p=pannello();if(!p)return;p.classList.remove("hidden");F=nuovo();if(verso){F.st.scelti=[verso];F.ym=verso.slice(0,7);verso="";}disegna();carica();},
    dimentica:function(){R=[];letto=false;F=null;giro++;try{localStorage.removeItem(VISTE);}catch(e){}const p=el("op-p-nonlav");if(p)p.remove();}
  };
})();
