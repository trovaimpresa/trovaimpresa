/* =====================================================================
   op-cantiere.js — «CANTIERE» nell'app dell'operaio (23 dic 2026, idea di
   Alex, foto approvate). Prende il posto dell'elenco «Lavori».
   Un cantiere (gest_lavori) puo' avere tanti lavori da fare mandati dal capo
   (gest_compiti, js/gest-cantiere.js), ognuno con giorno, persone e foto SUE.
     Oggi   = quelli di oggi + quelli rimasti indietro + i finiti di oggi
     Domani = quelli di domani
     Tutti  = tutti, in cima gli ultimi arrivati
   I lavori dati alla vecchia maniera (gest_lavori.operatore_id, senza lavori
   da fare dentro) restano: sono una riga sola, con gli stessi pulsanti.
   ⛔ L'operaio non legge ne' scrive la tabella gest_compiti: passa da
      gest_compiti_miei / gest_compito_segna / gest_compito_foto_togli
      (sql/2026-12-23-cantiere-lavori-da-fare.sql). Niente importi.
   ⛔ Senza rete «Iniziato» e «Finito» si tengono sul telefono (CODA) con l'ora
      vera del tocco e partono da soli quando torna.
   ===================================================================== */
let OP_COMPITI=[];
(function(){
  "use strict";
  const CODA="op_cantiere_coda_v1";
  let vista="oggi", letti=false, daAprire=null, aperto=null, foto=null, manda=null, occ=false, giroFoto=0;
  const el=id=>document.getElementById(id);
  const studio=()=>MIO.tipoStudio==="professionista";
  const giorno=n=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+n);return ymd(d);};
  const GG=["domenica","lunedì","martedì","mercoledì","giovedì","venerdì","sabato"], MM=["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"];
  function data(s){const d=new Date(String(s).slice(0,10)+"T12:00:00");return isNaN(d)?"":GG[d.getDay()]+" "+d.getDate()+" "+MM[d.getMonth()];}
  function quando(s){return s===giorno(0)?"oggi":s===giorno(1)?"domani":s===giorno(-1)?"ieri":data(s);}
  function ora(t){const d=new Date(t);if(!t||isNaN(d))return "";const h=d.getHours()+":"+String(d.getMinutes()).padStart(2,"0");return ymd(d)===giorno(0)?h:quando(ymd(d));}
  /* il titolo e' la prima frase; il resto si legge aprendo il lavoro */
  function titolo(t){
    const r=String(t||"").trim().split(/\n/)[0].trim(), p=r.match(/^(.{4,80}?)[.;:!?](\s|$)/);
    const x=p?p[1]:r; return x.length>80?x.slice(0,78).trim()+"…":x;
  }

  /* ---- la coda di chi e' senza rete ---- */
  function coda(){try{const c=JSON.parse(localStorage.getItem(CODA)||"[]");return Array.isArray(c)?c.filter(x=>x&&x.uid===MIO.uid):[];}catch(e){return [];}}
  function codaScrivi(l){try{if(l.length)localStorage.setItem(CODA,JSON.stringify(l));else localStorage.removeItem(CODA);return true;}catch(e){return false;}}
  function applica(c,a,t){
    if(a==="iniziato"&&c.stato==="da_fare"){c.stato="iniziato";c.iniziato_il=t;c.iniziato_da=MIO.nome;}
    else if(a==="finito"&&c.stato!=="finito"){c.stato="finito";c.finito_il=t;c.finito_da=MIO.nome;}
    else if(a==="non_finito"&&c.stato==="finito"){c.stato=c.iniziato_il?"iniziato":"da_fare";c.finito_il=null;}
    else if(a==="non_iniziato"&&c.stato==="iniziato"){c.stato="da_fare";c.iniziato_il=null;}
  }
  const senzaRete=e=>navigator.onLine===false||/Failed to fetch|Load failed|NetworkError|connection|timeout/i.test(String((e&&e.message)||e||""));
  function codaManda(){
    if(manda)return manda;   /* gia' in viaggio: si aspetta quel giro, che prende anche i tocchi nuovi */
    if(navigator.onLine===false||!MIO.uid)return Promise.resolve();
    return manda=codaGiro().finally(()=>{manda=null;});
  }
  async function codaGiro(){
    {
      while(true){
        const c=coda(); if(!c.length)break; const x=c[0];
        const r=await sb.rpc("gest_compito_segna",{_id:x.id,_azione:x.a,_quando:x.t}).then(r=>r,e=>({error:e}));
        if(r.error&&senzaRete(r.error))break;
        codaScrivi(coda().slice(1));   /* scritta, o il capo l'ha tolta: non si riprova all'infinito */
        if(r.error)toast("Non segnato: "+(r.error.message||"riprova"));
        else if(window.avvSquadra&&(x.a==="iniziato"||x.a==="finito"))window.avvSquadra.suona("compito_fatto",x.id);
      }
    }
  }

  /* ---- lettura: la chiama loadLavori (js/op-agenda-giorno.js) ---- */
  async function carica(){
    if(!MIO.impresaId||!puo("lavori"))return;
    await codaManda();
    const r=await sb.rpc("gest_compiti_miei",{_impresa:MIO.impresaId}).then(r=>r,e=>({error:e}));
    if(r.error||!Array.isArray(r.data))return;   /* si tiene l'elenco di prima */
    OP_COMPITI=r.data;
    coda().forEach(x=>{const c=OP_COMPITI.find(y=>y.id===x.id);if(c)applica(c,x.a,x.t);});
    if(aperto&&!OP_COMPITI.some(c=>c.id===aperto)){aperto=null;foto=null;}
    letti=true;
    if(daAprire){const v=daAprire;daAprire=null;window.opCantiere.vai(v);}
  }

  /* ---- le righe: lavori da fare del capo + lavori dati alla vecchia maniera ---- */
  function righe(){
    const con={};
    const R=OP_COMPITI.map(c=>{con[c.lavoro_id]=1;return {c:c,id:c.id,lav:c.lavoro_id,testo:c.testo,giorno:c.giorno,stato:c.stato,inizio:c.iniziato_il,fine:c.finito_il,con:c.con||[],foto:+c.foto||0,nato:c.created_at,
      nome:c.cliente||c.descrizione||c.dove||"Cantiere",sotto:[c.cliente&&c.descrizione&&c.descrizione!==c.testo?c.descrizione:"",c.dove].filter(Boolean).join(" · "),strada:c};});
    (LAVORI||[]).forEach(l=>{
      if(con[l.id]||opVecchio(l))return;
      const f=opFatto(l), n=opTitolo(l), d=opDove(l);
      R.push({l:l,id:l.id,lav:l.id,testo:l.descrizione||n,giorno:l.data_prevista||"",stato:f?"finito":l.stato==="in_corso"?"iniziato":"da_fare",inizio:null,fine:f?(l.data_fatto?l.data_fatto+"T12:00:00":null):null,con:[],foto:OP_CONTA[l.id]||0,nato:l.created_at||"",
        nome:n,sotto:n!==d?d:"",strada:l});
    });
    return R;
  }
  let OP_CONTA={};
  function delGiorno(r,v){
    const oggi=giorno(0);
    if(v==="tutti")return true;
    if(v==="domani")return r.stato!=="finito"&&r.giorno===giorno(1);
    if(r.stato==="finito")return r.fine?ymd(new Date(r.fine))===oggi:r.giorno===oggi;
    return !r.giorno||r.giorno<=oggi||r.stato==="iniziato";
  }
  const PESO={iniziato:0,da_fare:1,finito:2};
  function ordina(a,b){return (PESO[a.stato]-PESO[b.stato])||String(b.nato).localeCompare(String(a.nato));}

  function stato(r){
    if(r.stato==="finito"){const h=r.c?ora(r.fine):"";return '<span class="cn-st g">Finito'+(h?" "+esc(h):"")+'</span>';}
    if(r.stato==="iniziato"){const h=ora(r.inizio);return '<span class="cn-st b">Iniziato'+(h?" "+esc(h):"")+'</span>';}
    return '<span class="cn-st r">Da fare</span>';
  }
  function bottone(r){
    if(r.stato==="finito")return "";
    return r.stato==="iniziato"
      ?'<button type="button" class="cn-gr v" data-cn="finito" data-id="'+esc(r.id)+'">✓ Finito</button>'
      :'<button type="button" class="cn-gr" data-cn="iniziato" data-id="'+esc(r.id)+'">▶ Iniziato</button>';
  }
  function rigaHtml(r,v){
    const ex=[];
    if(r.stato!=="finito"&&r.giorno&&(v==="tutti"||(v==="oggi"&&r.giorno!==giorno(0))))ex.push((r.giorno<giorno(0)?"Da ":"")+quando(r.giorno));
    if(r.con.length)ex.push("Con "+r.con.join(", "));
    if(r.foto)ex.push("Foto "+r.foto);
    return '<div class="cn-r"><button type="button" class="cn-t" data-cn="apri" data-id="'+esc(r.id)+'"><span class="op-cosa">'+esc(titolo(r.testo))+'</span><i aria-hidden="true">›</i></button>'
      +'<div class="cn-riga">'+stato(r)+(ex.length?'<span>'+esc(ex.join(" · "))+'</span>':"")+'</div>'
      +(v==="domani"||(r.giorno&&r.giorno>giorno(0)&&r.stato==="da_fare")?"":bottone(r))+'</div>';
  }
  function elencoHtml(){
    const T=righe(), R=T.filter(r=>delGiorno(r,vista));
    R.sort(vista==="tutti"?(a,b)=>((a.stato==="finito")-(b.stato==="finito"))||String(b.nato).localeCompare(String(a.nato)):ordina);
    const G=new Map(); R.forEach(r=>{if(!G.has(r.lav))G.set(r.lav,[]);G.get(r.lav).push(r);});
    const seg='<div class="cn-seg" role="tablist">'+[["oggi","Oggi"],["domani","Domani"],["tutti","Tutti"]].map(x=>'<button type="button" role="tab" aria-selected="'+(vista===x[0])+'" class="'+(vista===x[0]?"on":"")+'" data-cn="vista" data-v="'+x[0]+'">'+x[1]+'</button>').join("")+'</div>';
    if(!R.length){
      const altri=T.filter(r=>r.stato!=="finito").length;
      return seg+'<div class="empty-state">'+(MIO.lavoriKo&&!T.length?"Manca la rete: non riesco a leggere i lavori."
        :vista==="domani"?"Per domani ancora niente."
        :T.length?(vista==="oggi"?"Per oggi niente.":"Niente."):etic("Il capo non ti ha ancora dato lavori: quando lo fa, li trovi qui."))+'</div>'
        +(vista!=="tutti"&&altri?'<button type="button" class="cn-lnk" data-cn="vista" data-v="tutti">Vedi tutti ('+altri+')</button>':"")+opBtnNuovo();
    }
    return seg+[...G.values()].map(g=>{
      const r=g[0], mio=(LAVORI||[]).some(l=>l.id===r.lav), dove=opDove(r.strada);
      return '<div class="cn-card"><div class="cn-testa"><div class="cn-chi"><div class="cn-n op-t">'+esc(r.nome)+'</div>'+(r.sotto?'<div class="cn-d op-dove">'+esc(r.sotto)+'</div>':"")+'</div>'
        +(dove?'<a class="cn-via" href="'+esc(opStradaUrl(r.strada))+'" target="_blank" rel="noopener">Portami lì</a>':"")+'</div>'
        +g.map(x=>rigaHtml(x,vista)).join("")
        +(mio&&r.c?'<button type="button" class="cn-lnk" data-cn="cantiere" data-id="'+esc(r.lav)+'">'+etic("Apri il lavoro")+'</button>':"")+'</div>';
    }).join("")+opBtnNuovo();
  }

  /* ---- un lavoro aperto ---- */
  const CAM='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/></svg>';
  function gruppoFoto(tit,tipo,mie){
    const L=(foto||[]).filter(f=>f.tipo===tipo);
    if(!L.length&&!mie)return "";
    return '<div class="cn-card"><div class="cn-lab">'+tit+(foto?'<span>'+(L.length?L.length+" foto":"nessuna foto")+'</span>':"")+'</div><div class="foto-grid cn-fg">'
      +L.map(f=>'<div class="cn-fo">'+(f.url?'<img src="'+esc(f.url)+'" alt="">':'<div class="cn-rotta">Foto</div>')+(f.caricata_da&&f.caricata_da===MIO.uid?'<button type="button" class="cn-x" data-cn="foto-via" data-id="'+esc(f.id)+'" aria-label="Elimina la foto">×</button>':"")+'</div>').join("")
      +(mie&&puo("foto")?'<button type="button" class="cn-piu" data-cn="foto" data-tipo="'+tipo+'">'+CAM+'Foto</button>':"")+'</div></div>';
  }
  function dettaglioHtml(r){
    const c=r.c, chi=[c.con&&c.con.length?"Con "+c.con.join(", "):""].filter(Boolean).join("");
    const g=quando(c.giorno), t=titolo(c.testo), tutto=String(c.testo).trim();
    return '<div class="cn-card"><div class="cn-n op-cosa">'+esc(t)+'</div><div class="cn-d op-dove">'+esc([r.nome,c.dove!==r.nome?c.dove:""].filter(Boolean).join(" · "))+'</div>'
      +'<div class="cn-riga">'+stato(r)+'<span>'+esc(g.charAt(0).toUpperCase()+g.slice(1)+(chi?" · "+chi:""))+'</span></div>'
      +(tutto.replace(/[.;:!?]$/,"")!==t?'<div class="cn-testo op-cosa">'+esc(tutto)+'</div>':"")
      +(opDove(c)?'<a class="cn-via larga" href="'+esc(opStradaUrl(c))+'" target="_blank" rel="noopener">Portami lì</a>':"")+'</div>'
      +gruppoFoto(studio()?"Dallo studio":"Dal capo","da_fare",false)+gruppoFoto("Iniziato","lavoro",true)+gruppoFoto("Finito","fatto",true)
      +bottone(r)
      +(c.stato==="finito"?'<button type="button" class="cn-lnk" data-cn="non_finito" data-id="'+esc(c.id)+'">Non è finito, torna indietro</button>'
        :c.stato==="iniziato"?'<button type="button" class="cn-lnk" data-cn="non_iniziato" data-id="'+esc(c.id)+'">Non l\'ho iniziato, torna indietro</button>':"");
  }
  async function leggiFoto(){
    const id=aperto, g=++giroFoto; if(!id)return;
    const r=await sb.from("gest_foto").select("id,tipo,storage_path,caricata_da,created_at").eq("compito_id",id).is("eliminato_il",null).in("tipo",["da_fare","lavoro","fatto"]).order("created_at",{ascending:false}).then(r=>r,e=>({error:e}));
    if(r.error||g!==giroFoto||aperto!==id)return;
    const L=r.data||[];
    if(L.length){
      const u=await sb.storage.from("gestionale-foto").createSignedUrls(L.map(f=>f.storage_path),3600).then(x=>x,()=>({}));
      if(g!==giroFoto||aperto!==id)return;
      (u.data||[]).forEach(x=>{const f=L.find(y=>y.storage_path===x.path);if(f&&x.signedUrl)f.url=x.signedUrl;});
    }
    foto=L; const c=OP_COMPITI.find(x=>x.id===id); if(c)c.foto=L.length;
    disegna();
  }
  function apri(id){
    const r=righe().find(x=>x.id===id); if(!r)return;
    if(r.l){openLavoro(r.id);return;}
    aperto=id; foto=null; disegna(); window.scrollTo(0,0); leggiFoto();
  }
  function chiudi(){aperto=null;foto=null;giroFoto++;disegna();window.scrollTo(0,0);}

  function disegna(){
    const box=el("op-lista"); if(!box)return;
    const r=aperto?righe().find(x=>x.id===aperto):null;
    if(aperto&&!r){aperto=null;foto=null;}
    const h=r?dettaglioHtml(r):elencoHtml();
    if(box._h!==h){box._h=h;box.innerHTML=h;}   /* ogni giro di rete non deve far saltare la pagina sotto il dito */
    const p=el("op-p-lavori"); if(p)p.classList.toggle("cn-dentro",!!r);
    const t=el("oh-tit-t"); if(t&&document.body.classList.contains("oh-sez-lavori"))t.textContent=r?etic("Lavoro"):nome();
  }
  function nome(){return studio()?"Pratiche":"Cantiere";}

  /* ---- segnare ---- */
  async function segna(id,a){
    const r=righe().find(x=>x.id===id); if(!r||occ)return;
    if(r.l){   /* lavoro alla vecchia maniera: lo stato sta sul lavoro */
      occ=true;
      try{
        const patch=a==="finito"?{stato:"fatto",data_fatto:ymd(new Date())}:{stato:"in_corso"};
        const x=await sb.from("gest_lavori").update(patch).eq("id",id).select("id").then(x=>x,e=>({error:e}));
        if(x.error){toast("Non salvato: "+(x.error.message||"riprova"));return;}
        if(!x.data||!x.data.length){toast(NIENTE_PERMESSO);return;}
        Object.assign(r.l,patch); opFotografa(); fatto(a);
      }finally{occ=false;}
      disegna(); return;
    }
    const t=new Date().toISOString(), prima=Object.assign({},r.c);
    applica(r.c,a,t); disegna();
    if(!codaScrivi(coda().concat([{uid:MIO.uid,id:id,a:a,t:t}]))){Object.assign(r.c,prima);disegna();toast("Non segnato: la memoria del telefono è piena.");return;}
    opFotografa(); fatto(a);
    await codaManda();
    if(coda().some(x=>x.id===id))toast("Segnato sul telefono: parte da solo quando torna la rete.");
  }
  function fatto(a){
    if(a==="finito"&&typeof window.tiSpunta==="function")window.tiSpunta("Lavoro finito");
    else toast(a==="iniziato"?"Segnato: iniziato ✔":a==="finito"?"Segnato: finito ✔":"Rimesso com'era ✔");
  }

  /* ---- foto ---- */
  let tipoFoto="lavoro";
  function scegliFoto(tipo){
    tipoFoto=tipo;
    let f=el("cn-file");
    if(!f){f=document.createElement("input");f.type="file";f.id="cn-file";f.accept="image/*";f.multiple=true;f.style.display="none";document.body.appendChild(f);f.addEventListener("change",caricaFoto);}
    f.value=""; f.click();
  }
  async function caricaFoto(e){
    const files=[...(e.target.files||[])], id=aperto, tipo=tipoFoto, c=OP_COMPITI.find(x=>x.id===id);
    if(!files.length||!c||occ)return;
    occ=true; let ok=0,err="";
    const b=()=>document.querySelector('#op-lista .cn-piu[data-tipo="'+tipo+'"]');
    try{
      for(let i=0;i<files.length;i++){
        const x=b(); if(x){x.disabled=true;x.textContent=files.length>1?(i+1)+" di "+files.length:"Carico…";}
        const p=await preparaFileUpload(files[i]); if(p.errore){err=p.errore;continue;}
        const path=MIO.impresaId+"/"+c.lavoro_id+"/"+Date.now()+"_"+i+"_"+p.nome.replace(/[^a-zA-Z0-9._-]/g,"_");
        const u=await sb.storage.from("gestionale-foto").upload(path,p.file).then(x=>x,e=>({error:e}));
        if(u.error){err=u.error.message||"riprova";continue;}
        const n=await sb.from("gest_foto").insert({user_id:MIO.impresaId,lavoro_id:c.lavoro_id,compito_id:id,tipo:tipo,operatore:MIO.nome,storage_path:path}).then(x=>x,e=>({error:e}));
        if(n.error){await _fileOrfano("gestionale-foto",path);err=n.error.message||"riprova";continue;}
        ok++;
      }
    }finally{occ=false;}
    toast(ok&&!err?(ok===1?"Foto aggiunta ✔":ok+" foto aggiunte ✔"):ok?ok+" foto aggiunte, le altre no: "+err:"Foto non caricata: "+err);
    const box=el("op-lista"); if(box)box._h=null;
    if(aperto===id){disegna();if(ok)await leggiFoto();}
  }
  async function togliFoto(id){
    if(occ)return;
    if(!(await window.tiChiedi("Eliminare questa foto?",{si:"Elimina",no:"Annulla",rosso:true})))return;
    occ=true;
    const r=await sb.rpc("gest_compito_foto_togli",{_foto:id}).then(r=>r,e=>({error:e}));
    occ=false;
    if(r.error||r.data!==true){toast("Foto non eliminata: "+((r.error&&r.error.message)||"non è una tua foto"));return;}
    foto=(foto||[]).filter(f=>f.id!==id); const c=OP_COMPITI.find(x=>x.id===aperto); if(c)c.foto=foto.length;
    disegna(); toast("Foto eliminata ✔");
  }

  document.addEventListener("click",ev=>{
    if(!ev.target.closest)return;
    /* la freccia in alto: da un lavoro aperto torna a «Cantiere», non alla casa */
    if(aperto&&ev.target.closest("#oh-back")&&document.body.classList.contains("oh-sez-lavori")){ev.preventDefault();ev.stopImmediatePropagation();chiudi();return;}
    const b=ev.target.closest("#op-lista [data-cn]"); if(!b)return;
    const a=b.dataset.cn, id=b.dataset.id;
    if(a==="vista"){vista=b.dataset.v;disegna();window.scrollTo(0,0);}
    else if(a==="apri")apri(id);
    else if(a==="cantiere")openLavoro(id);
    else if(a==="foto")scegliFoto(b.dataset.tipo);
    else if(a==="foto-via")togliFoto(id);
    else segna(id,a);
  },true);
  const riprova=async()=>{if(!MIO.uid||navigator.onLine===false||!coda().length)return;await codaManda();if(coda().length)await codaManda();if(window.opCantiere.dentroSezione())disegna();};   /* 23 dic 2026 — se la rete torna mentre un invio sta ancora provando, quel giro fallisce: si riprova subito, e poi ogni 10 secondi finche' resta qualcosa (prima aspettava fino alla riapertura dell'app) */
  window.addEventListener("online",()=>setTimeout(riprova,1200)); setInterval(()=>{if(!document.hidden)riprova();},10000);

  const css=document.createElement("style");
  css.textContent="#op-p-lavori .cn-seg{display:flex;background:#eceae5;border-radius:14px;padding:5px;margin-bottom:16px}"
    +".cn-seg button{flex:1;border:0;background:transparent;border-radius:11px;padding:13px 4px;font:inherit;font-size:18px;font-weight:800;color:#5b6470;cursor:pointer}.cn-seg button.on{background:#fff;color:#0a2a4d;box-shadow:0 1px 3px rgba(0,0,0,.12)}"
    +".cn-card{background:#fff;border:1.5px solid #0a2a4d;border-radius:16px;padding:16px;margin-bottom:16px}"
    +".cn-testa{display:flex;gap:10px;align-items:center;justify-content:space-between}.cn-chi{min-width:0}"
    +".cn-n{font-size:22px!important;font-weight:800;color:#0a2a4d;line-height:1.2;overflow-wrap:anywhere}.cn-d{font-size:16px!important;color:#475569;margin-top:3px;overflow-wrap:anywhere}"
    +".cn-via{flex:none;background:#1a3f7d;color:#fff!important;border-radius:12px;padding:14px;font-size:16px;font-weight:800;text-decoration:none}.cn-via.larga{display:block;text-align:center;margin-top:14px;font-size:18px}"
    +".cn-r{border-top:1.5px solid #dfe5ec;padding:6px 0 4px;margin-top:14px}"
    +".cn-t{display:flex;width:100%;justify-content:space-between;gap:10px;align-items:center;border:0;background:none;padding:0;text-align:left;font:inherit;font-size:19px;font-weight:700;color:#0b1220;line-height:1.3;cursor:pointer}.cn-t span{font-size:19px!important;color:#0b1220!important;margin:0!important;overflow-wrap:anywhere}.cn-t i{font-style:normal;color:#64707c;font-size:26px;line-height:1}"
    +".cn-riga{display:flex;gap:8px;align-items:center;margin:2px 0 10px;flex-wrap:wrap;font-size:16px;color:#475569}"
    +".cn-st{font-weight:800;font-size:15px;border-radius:8px;padding:5px 10px}.cn-st.r{background:#fdecea;color:#b3261e}.cn-st.b{background:#e3edff;color:#0b4fc0}.cn-st.g{background:#e3f3e8;color:#1e7a3c}"
    +".cn-gr{width:100%;border:0;border-radius:14px;padding:18px;font:inherit;font-size:20px;font-weight:800;color:#fff;background:#ff8800;margin-bottom:8px;cursor:pointer}.cn-gr.v{background:#1e7a3c;color:#fff}"
    +".cn-lab{font-size:18px;font-weight:800;color:#0a2a4d;margin:0 0 10px;display:flex;justify-content:space-between;align-items:baseline}.cn-lab span{font-weight:600;font-size:15px;color:#64707c}"
    +"#op-lista .cn-fg{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:0}.cn-fo{position:relative}.cn-fo img,.cn-rotta{width:100%;aspect-ratio:1;object-fit:cover;border-radius:12px;display:flex;align-items:center;justify-content:center;background:#e8eef6;color:#475569}"
    +".cn-x{position:absolute;top:0;right:0;width:44px;height:44px;border:0;border-radius:0 12px 0 14px;background:rgba(10,42,77,.86);color:#fff;font-size:26px;line-height:1;cursor:pointer}"
    +".cn-piu{aspect-ratio:1;border:2px dashed #1a3f7d;border-radius:12px;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#1a3f7d;font:inherit;font-weight:800;font-size:17px;gap:4px;cursor:pointer}.cn-piu svg{width:32px;height:32px}"
    +".cn-testo{font-size:19px!important;line-height:1.4;color:#0b1220!important;white-space:pre-line;overflow-wrap:anywhere;margin-top:12px}"
    +".cn-lnk{display:block;width:100%;border:0;background:none;text-align:center;font:inherit;font-size:17px;font-weight:700;color:#1a3f7d;padding:14px 10px;text-decoration:underline;cursor:pointer}"
    +"#op-p-lavori.cn-dentro #oh-bz-lav,#op-p-lavori #op-sub{display:none!important}#op-p-lavori{padding-bottom:70px}";
  document.head.appendChild(css);

  window.opCantiere={
    carica:carica, nome:nome,
    disegna:async function(){
      disegna();
      /* le foto dei lavori alla vecchia maniera si contano dopo, senza far aspettare */
      if((LAVORI||[]).some(l=>!OP_COMPITI.some(c=>c.lavoro_id===l.id)))try{OP_CONTA=await opConta();disegna();}catch(e){}
    },
    quanti:function(){return righe().filter(r=>r.stato!=="finito"&&delGiorno(r,"oggi")).length;},
    dentro:function(){return !!aperto&&document.body.classList.contains("oh-sez-lavori");},
    dentroSezione:function(){return document.body.classList.contains("oh-sez-lavori");},
    vai:function(v){if(v==="oggi"||v==="domani"||v==="tutti"){aperto=null;vista=v;disegna();}else if(OP_COMPITI.some(c=>c.id===v))apri(v);else if(!letti)daAprire=v;   /* dall'avviso: i lavori non sono ancora arrivati */
      else{toast(etic("Questo lavoro non risulta tra i tuoi."));}},
    casa:function(){aperto=null;foto=null;vista="oggi";},
    posti:function(){return OP_COMPITI.filter(c=>c.stato!=="finito"||(c.finito_il&&ymd(new Date(c.finito_il))>=giorno(-2))).map(c=>c.descrizione||c.dove).filter(Boolean);},
    dimentica:function(){OP_COMPITI=[];letti=false;daAprire=null;aperto=null;foto=null;}
  };
})();
