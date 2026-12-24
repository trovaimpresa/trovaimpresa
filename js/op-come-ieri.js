/* =====================================================================
   op-come-ieri.js — «COME IERI» nell'app dell'operaio (23 dic 2026, schema
   e foto approvati da Alex). Un pulsante sotto «Segna la giornata»: stesso
   posto e stesso lavoro dell'ultima giornata, poi «Manda al capo».
   Va in gest_giornate_proposte come «La giornata completa»: il capo approva.
   · l'ultimo giorno lavorato, di non piu' di 7 giorni fa («Come venerdì»);
     se era in due posti ci sono tutti e due; foto e spese NON si copiano;
   · non si vede se oggi c'e' gia' (mandata, scartata da correggere o scritta
     dal capo) o se quell'ultima giornata il capo l'ha scartata;
   · se l'ha scritta il capo si sa solo il posto: il lavoro lo scrive lui;
   · senza rete resta sul telefono (CODA) col suo giorno e parte da sola.
     Gli id nascono qui: mandata due volte = una volta sola.
   ⛔ Va caricato DOPO js/op-giornata-completa.js (avvolge rvDisegna).
   Banco: tools/banco-giornate-operaio/come-ieri.js
   ===================================================================== */
(function(){
  "use strict";
  if(typeof RV==="undefined"||typeof rvDisegna!=="function")return;
  const CODA="op_come_ieri_coda_v1", VISTE="op_come_ieri_viste_v1";
  const GG=["domenica","lunedì","martedì","mercoledì","giovedì","venerdì","sabato"];
  let D=null;      /* {ore, prop, note} gli ultimi giorni, come li da' il database */
  let F=null;      /* la finestra aperta: {data, posti:[{dove,cosa,mezza,lav}], era, cambia, msg, invio} */
  let giro=0, mandaP=null;
  const el=id=>document.getElementById(id);
  const giorno=n=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+n);return ymd(d);};
  const pronto=()=>typeof MIO!=="undefined"&&!!sb&&MIO.uid&&MIO.impresaId&&MIO.operatoreId&&puo("lavori");
  const ex=p=>(p&&p.extra)||{};
  const pul=t=>String(t||"").trim().toLowerCase();
  const senzaRete=e=>navigator.onLine===false||/Failed to fetch|Load failed|NetworkError|connection|timeout/i.test(String((e&&e.message)||e||""));
  function uuid(){
    if(window.crypto&&crypto.randomUUID)return crypto.randomUUID();
    const b=crypto.getRandomValues(new Uint8Array(16)); b[6]=b[6]&15|64; b[8]=b[8]&63|128;
    const h=[...b].map(x=>x.toString(16).padStart(2,"0")).join("");
    return h.slice(0,8)+"-"+h.slice(8,12)+"-"+h.slice(12,16)+"-"+h.slice(16,20)+"-"+h.slice(20);
  }

  /* ---- la coda di chi e' senza rete ---- */
  function tutta(){try{const c=JSON.parse(localStorage.getItem(CODA)||"[]");return Array.isArray(c)?c:[];}catch(e){return [];}}
  const coda=()=>tutta().filter(x=>x&&x.uid===MIO.uid&&x.impresa===MIO.impresaId);
  function codaScrivi(l){try{if(l.length)localStorage.setItem(CODA,JSON.stringify(l));else localStorage.removeItem(CODA);return true;}catch(e){return false;}}

  /* quel giorno c'e' gia'? (null = non lo so, manca la rete) */
  async function gia(data,miei){
    const dopo=new Date(data+"T12:00");dopo.setDate(dopo.getDate()+1);
    const [o,p]=await Promise.all([
      sb.rpc("gest_mie_giornate",{p_impresa:MIO.impresaId,p_da:data,p_a:ymd(dopo)}).then(r=>r,e=>({error:e})),
      sb.from("gest_giornate_proposte").select("id,extra,stato").eq("user_id",MIO.impresaId).eq("membro_id",MIO.uid).eq("data",data).then(r=>r,e=>({error:e}))]);
    if(o.error||p.error)return null;
    const P=(p.data||[]).filter(x=>!ex(x).solo_spese&&x.stato!=="approvata");
    if(P.some(x=>miei.includes(x.id)))return "mia";
    return (o.data||[]).length||P.length?"si":"no";
  }
  /* manda una voce della coda: "ok" | "rete" | "gia" | testo dell'errore */
  async function spedisci(x){
    const g=await gia(x.data,x.righe.map(r=>r.id));
    if(g===null)return "rete"; if(g==="mia")return "ok"; if(g==="si")return "gia";
    const r=await sb.from("gest_giornate_proposte").insert(x.righe).select("id").then(r=>r,e=>({error:e}));
    if(r.error&&r.error.code!=="23505")return senzaRete(r.error)?"rete":(r.error.message||"riprova");
    if(!r.error&&(!r.data||r.data.length!==x.righe.length))return "nessuna riga";
    if(window.avvSquadra)window.avvSquadra.suona("giornata",x.righe[0].id);
    return "ok";
  }
  function codaManda(){
    if(mandaP)return mandaP;
    if(navigator.onLine===false||!pronto()||!coda().length)return Promise.resolve();
    return mandaP=(async()=>{
      let fatte=0;
      for(let x;(x=coda()[0]);){
        const e=await spedisci(x); if(e==="rete")break;
        codaScrivi(tutta().filter(y=>y.k!==x.k));
        if(e==="ok"){fatte++;toast("Giornata mandata al capo ✔");}
        else toast(e==="gia"?"Quel giorno era già segnato: non l'ho mandato due volte.":"Giornata non mandata: "+e);
      }
      if(fatte)aggiorna();
    })().finally(()=>{mandaP=null;});
  }
  function aggiorna(){try{if(window.mgSegnatiAzzera)window.mgSegnatiAzzera();if(window.mgRidisegna)window.mgRidisegna();}catch(e){}}

  /* ---- gli ultimi 7 giorni ---- */
  async function carica(){
    if(!pronto()){bottone();return;}
    const g=++giro;
    await codaManda();
    const da=giorno(-7);
    const [o,p]=await Promise.all([
      sb.rpc("gest_mie_giornate",{p_impresa:MIO.impresaId,p_da:da,p_a:giorno(1)}).then(r=>r,e=>({error:e})),
      sb.from("gest_giornate_proposte").select("id,data,dove,cosa,stato,lavoro_id,extra").eq("user_id",MIO.impresaId).eq("membro_id",MIO.uid).gte("data",da).lte("data",giorno(0)).order("data",{ascending:false}).then(r=>r,e=>({error:e}))]);
    if(g!==giro)return;
    if(o.error||p.error){
      if(!D)try{const v=JSON.parse(localStorage.getItem(VISTE)||"null");if(v&&v.uid===MIO.uid&&v.impresa===MIO.impresaId)D=v.d;}catch(e){}
      bottone();return;
    }
    const n={ore:o.data||[],prop:(p.data||[]).filter(x=>!ex(x).solo_spese),note:{}};
    /* quello che ha scritto lui con «Racconta» o «Ore» sta nel rapportino */
    const ids=n.ore.map(x=>x.rapportino_id).filter(Boolean);
    if(ids.length&&puo("rapportini")){
      const r=await sb.from("gest_rapportini").select("id,note").in("id",ids).then(r=>r,()=>({}));
      if(g!==giro)return;
      (r.data||[]).forEach(x=>{n.note[x.id]=x.note||"";});
    }
    D=n;
    try{localStorage.setItem(VISTE,JSON.stringify({uid:MIO.uid,impresa:MIO.impresaId,d:D}));}catch(e){}
    bottone();
  }
  /* {data, posti} da riproporre, oppure null */
  function ultima(){
    if(!D)return null;
    const oggi=giorno(0), da=giorno(-7);
    /* un'approvata senza piu' ore = il capo l'ha tolta: non conta */
    const P=D.prop.filter(p=>p.stato!=="approvata"||D.ore.some(o=>o.data===p.data));
    if(D.ore.some(o=>o.data===oggi)||P.some(p=>p.data===oggi))return null;
    const g=D.ore.concat(P).map(x=>x.data).filter(d=>d<oggi&&d>=da).sort().pop();
    if(!g)return null;
    const mie=P.filter(p=>p.data===g&&p.stato!=="scartata"), ore=D.ore.filter(o=>o.data===g), posti=[];
    const metti=x=>{if(x.dove&&!posti.some(y=>pul(y.dove)===pul(x.dove)))posti.push(x);};
    mie.forEach(p=>metti({dove:p.dove,cosa:p.cosa||"",mezza:+ex(p).ore===4,lav:p.lavoro_id||null}));
    /* le righe del capo oltre a quelle che ha mandato lui; il nome puo' essere diverso
       (cliente o descrizione), quindi si guarda anche il lavoro */
    const nomi=mie.reduce((l,p)=>{const v=(LAVORI||[]).find(x=>String(x.id)===String(p.lavoro_id));return l.concat(p.dove,v?[v.descrizione,v.dove]:[]);},[]).filter(Boolean).map(pul);
    let resto=ore.length-mie.filter(p=>p.stato==="approvata").length;
    ore.filter(o=>!nomi.includes(pul(o.cantiere))).forEach(o=>{
      if(resto--<=0)return;
      const v=(LAVORI||[]).find(x=>pul(x.descrizione)===pul(o.cantiere)||(!x.descrizione&&pul(x.dove)===pul(o.cantiere)));
      metti({dove:String(o.cantiere||"").slice(0,120),cosa:String(D.note[o.rapportino_id]||"").trim().slice(0,2000),mezza:+o.ore>0&&+o.ore<=4,lav:v?v.id:null});
    });
    return posti.length?{data:g,posti:posti}:null;
  }
  const nome=g=>g===giorno(-1)?"Come ieri":"Come "+GG[new Date(g+"T12:00").getDay()];

  /* ---- il pulsante nella prima pagina ---- */
  const IC='<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>';
  function bottone(){
    const su=el("og-ieri"); if(!su)return;   /* 24 dic 2026: dentro «Le mie giornate» (js/op-oggi.js) */
    let b=el("ci-btn");
    const c=pronto()&&coda().some(x=>x.data===giorno(0)), u=pronto()&&!c&&!(window.opNonLavoro&&opNonLavoro.oggi())?ultima():null;   /* oggi in ferie, permesso o malattia: niente */
    if(!c&&!u){if(b)b.remove();return;}
    if(!b){b=document.createElement("button");b.type="button";b.id="ci-btn";b.onclick=apri;}
    if(b.parentNode!==su)su.appendChild(b);
    b.disabled=c;
    const h=IC+(c?'<span><b>Giornata di oggi salvata</b><small>Parte quando torna la rete</small></span>'
      :'<span><b>'+nome(u.data)+'</b><small>'+esc(u.posti.length>1?u.posti.map(x=>x.dove).join(" + "):[u.posti[0].dove,u.posti[0].cosa.split("\n")[0]].filter(Boolean).join(" · "))+'</small></span>');
    if(b._h!==h){b._h=h;b.innerHTML=h;}
  }

  /* ---- la finestra ---- */
  const foto=()=>JSON.stringify(F.posti);
  function apri(){
    const u=ultima(); if(!u){bottone();return;}
    F={oggi:giorno(0),tit:nome(u.data),posti:u.posti.map(x=>Object.assign({vuoto:!x.cosa},x)),cambia:false,msg:"",invio:false}; F.era=foto();
    RV.passo=1;RV.tipo="ieri";RV.lavoro=null;RV.autoLavoro=false;
    el("rv-ov").classList.remove("hidden"); window.rvDisegna();
  }
  function leggi(){
    if(!F)return;
    F.posti.forEach((p,i)=>{const d=el("ci-d"+i),c=el("ci-c"+i);
      if(d&&d.value.trim()!==p.dove){p.dove=d.value.trim();p.lav=null;}   /* un altro posto: non e' piu' quel lavoro */
      if(c)p.cosa=c.value.trim();});
  }
  function mia(){
    const ov=el("rv-ov"); ov.classList.remove("rv-prima","rv-avviso");
    el("rv-indietro").classList.add("hidden"); el("rv-tit").textContent=F.tit;
    const d=new Date(F.oggi+"T12:00");
    el("rv-corpo").innerHTML='<div class="ci-g">Oggi, '+d.toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long"})+'</div>'
      +F.posti.map((p,i)=>'<div class="ci-c">'
        +(F.cambia?'<label class="gc-lab" for="ci-d'+i+'">Cantiere</label><input class="gc-in" id="ci-d'+i+'" type="text" maxlength="120" value="'+esc(p.dove)+'">':'<b>'+esc(p.dove)+'</b>')
        +(F.cambia||p.vuoto?'<label class="gc-lab" for="ci-c'+i+'">Cosa hai fatto</label><textarea class="gc-in" id="ci-c'+i+'" maxlength="2000">'+esc(p.cosa)+'</textarea>':'<p>'+esc(p.cosa)+'</p>')
        +'<div class="gc-mz" role="group" aria-label="Quanto"><button type="button" data-ci="intera" data-i="'+i+'" aria-pressed="'+!p.mezza+'"'+(p.mezza?'':' class="on"')+'>Giornata intera</button><button type="button" data-ci="mezza" data-i="'+i+'" aria-pressed="'+!!p.mezza+'"'+(p.mezza?' class="on"':'')+'>Mezza giornata</button></div>'
        +(F.cambia&&F.posti.length>1?'<button type="button" class="ci-via" data-ci="via" data-i="'+i+'">Togli questo posto</button>':'')+'</div>').join("")
      +'<div class="gc-msg err" role="alert">'+esc(F.msg)+'</div>'
      +'<button type="button" class="rv-ok" data-ci="manda"'+(F.invio?' disabled':'')+'>'+(F.invio?"Mando…":"Manda al capo")+'</button>'
      +(F.cambia||F.invio?'':'<button type="button" class="ci-m" data-ci="cambia">Cambia</button>');
  }
  const _dis=window.rvDisegna;
  window.rvDisegna=function(){if(RV.tipo==="ieri"&&F)return mia();return _dis.apply(this,arguments);};
  try{rvDisegna=window.rvDisegna;}catch(e){}
  const _pieno=window.rvPieno, _butta=window.rvButta;
  window.rvPieno=function(){if(RV.tipo!=="ieri"||!F)return _pieno();leggi();return foto()!==F.era;};
  window.rvButta=function(){F=null;_butta();};

  el("rv-corpo").addEventListener("click",ev=>{
    const b=ev.target.closest("[data-ci]"); if(!b||RV.tipo!=="ieri"||!F||F.invio)return;
    leggi(); const a=b.dataset.ci, i=+b.dataset.i;
    if(a==="intera"||a==="mezza")F.posti[i].mezza=a==="mezza";
    else if(a==="cambia")F.cambia=true;
    else if(a==="via")F.posti.splice(i,1);
    else if(a==="manda"){manda();return;}
    F.msg=""; mia();
  });
  async function manda(){
    if(F.posti.some(p=>!p.dove)){F.msg="Scrivi in quale cantiere hai lavorato.";mia();return;}
    if(F.oggi!==giorno(0)){F.oggi=giorno(0);F.msg="È cambiato il giorno: guarda la data e manda.";mia();return;}   /* aperta prima di mezzanotte */
    const x={k:uuid(),uid:MIO.uid,impresa:MIO.impresaId,data:F.oggi,righe:F.posti.map(p=>({id:uuid(),user_id:MIO.impresaId,operatore_id:MIO.operatoreId,lavoro_id:p.lav||null,data:F.oggi,
      dove:p.dove.slice(0,120),cosa:p.cosa.slice(0,2000)||null,extra:Object.assign(p.mezza?{ore:4}:{},{spese:[],foto:[],bolle:[]})}))};
    const f=F; f.invio=true; f.msg=""; mia();
    const e=await spedisci(x);
    const chiudi=()=>{if(F===f){F=null;RV.tipo=null;rvChiudi();}};
    if(e==="ok"){chiudi();if(typeof window.tiSpunta==="function")window.tiSpunta("Mandata al capo");else toast("Mandata al capo ✔");aggiorna();return;}
    if(e==="gia"){chiudi();toast("La giornata di oggi c'è già.");aggiorna();return;}
    if(e==="rete"&&codaScrivi(tutta().concat([x]))){chiudi();bottone();toast("Salvata sul telefono: parte da sola quando torna la rete.");return;}
    f.invio=false; f.msg=e==="rete"?"Manca la rete. Riprova.":"Non mandata: "+e+". Riprova."; if(F===f)mia();
  }

  const css=document.createElement("style");
  css.textContent="#ci-btn{display:none;width:100%;box-sizing:border-box;align-items:center;gap:14px;margin:10px 0 0;padding:12px 14px;border:2px solid #ff8800;border-radius:16px;background:#fff;color:#0a2a4d;font:inherit;text-align:left;cursor:pointer}body.oh-casa #ci-btn{display:flex}#ci-btn:disabled{cursor:default}"
    +"#ci-btn svg{flex:none;color:#c25e00}#ci-btn span{flex:1;min-width:0}#ci-btn b{display:block;font-size:19px}#ci-btn small{display:block;font-size:16px;color:#475569;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"
    +".ci-g{font-size:18px;font-weight:800;color:#0a2a4d;margin:2px 0 10px}.ci-c{border:1.5px solid #d5dbe3;border-radius:16px;padding:16px;margin-bottom:12px;background:#f7f6f3}.ci-c>b{display:block;font-size:22px;color:#0a2a4d;line-height:1.25;overflow-wrap:anywhere}.ci-c>p{margin:6px 0 0;font-size:19px;color:#0b1220;line-height:1.4;overflow-wrap:anywhere;white-space:pre-line}.ci-c>.gc-lab:first-child{margin-top:0}.ci-c .gc-mz{margin-top:14px}"
    +".ci-m{display:block;width:100%;margin-top:10px;padding:15px;border:2px solid #1a3f7d;border-radius:14px;background:#fff;color:#1a3f7d;font:inherit;font-size:18px;font-weight:800;cursor:pointer}.ci-via{display:block;width:100%;margin-top:10px;padding:14px;border:1.5px solid #e5b3b0;border-radius:12px;background:#fff;color:#b3261e;font:inherit;font-size:17px;font-weight:800;cursor:pointer}#rv-corpo .gc-msg:empty{display:none}";
  document.head.appendChild(css);

  /* si rilegge quando cambia qualcosa: giornata mandata o buttata, finestra chiusa, app riaperta, rete tornata */
  const _rid=window.mgRidisegna;
  window.mgRidisegna=function(){if(_rid)_rid();carica();};
  new MutationObserver(()=>{if(el("rv-ov").classList.contains("hidden"))setTimeout(carica,800);}).observe(el("rv-ov"),{attributes:true,attributeFilter:["class"]});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)carica();});
  const riprova=async()=>{if(!pronto()||navigator.onLine===false||!coda().length)return;await codaManda();if(coda().length)await codaManda();bottone();};   /* 23 dic 2026 — se la rete torna mentre un invio sta ancora provando, quel giro fallisce: si riprova subito, e poi ogni 10 secondi finche' resta qualcosa (prima aspettava fino alla riapertura dell'app) */
  window.addEventListener("online",()=>setTimeout(()=>riprova().then(carica),1200)); setInterval(()=>{if(!document.hidden)riprova();},10000);
  let n=0; const tm=setInterval(()=>{if(pronto()){clearInterval(tm);carica();}else if(++n>120)clearInterval(tm);},500);

  window.opComeIeri={rifai:bottone,dimentica:function(){D=null;F=null;giro++;try{localStorage.removeItem(VISTE);}catch(e){}const b=el("ci-btn");if(b)b.remove();}};
})();
