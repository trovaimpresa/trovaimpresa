/* ═══ I MEZZI NELL'APP DELL'OPERAIO (24 nov 2026, rifatta il 22 dic 2026) ═══
   Elenco con la foto · «Prendo questo» · «Lo riporto» (km, foto, pulito) ·
   Benzina · Meccanico, gommista e pulizia · «Ho gia' fatto il giro» (scritto la
   sera, il titolare lo vede segnato) · scheda del mezzo coi miei giri.
   Il titolare vede tutto nel gestionale, voce Mezzi e attrezzature.
   ⛔ Non legge ne' scrive le tabelle: passa SOLO dalle funzioni del database
   (sql/2026-11-24-mezzi-uscite.sql e sql/2026-12-22-mezzi-app-operaio-2.sql),
   che controllano chi e' e se ha il permesso «mezzi». Non vede costi degli
   altri, tariffe e note.
   24 dic 2026 — scheda completa (posti, km, colore, note, bollo), movimenti di
   tutti, data e ora con calendario e orologio, resoconto prima di salvare,
   prenotazioni col calendario del mese, codice QR (?mezzo=<id>).
   sql/2026-12-24-mezzi-scheda-completa.sql.
   La voce compare se ha il permesso, ANCHE se il titolare non ha messo mezzi:
   nascosta faceva credere che l'app fosse rotta (22 dic 2026).
   ═════════════════════════════════════════════════════════════════════════ */
(function(){
  var MZ=[], V={t:"lista"}, occ=false, FOTO=[], URLS={}, MIEI=null, CAL=null;
  var BUCKET="gestionale-foto";
  function e(t){return String(t==null?"":t).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
  function punti(n){return String(Math.round(+n)).replace(/\B(?=(\d{3})+(?!\d))/g,".");}
  function quando(ts){
    if(!ts)return "";
    var d=new Date(ts), o=new Date();
    var g=Math.round((new Date(o.toDateString())-new Date(d.toDateString()))/86400000);
    var hh=String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");
    if(g===0)return "da oggi alle "+hh;
    if(g===1)return "da ieri alle "+hh;
    return "dal "+d.toLocaleDateString("it-IT")+" alle "+hh;
  }
  function leggiKm(v){
    var t=String(v||"").trim(); if(!t)return {vuoto:true};
    if(!/^[\d.\s]+(,\d+)?$/.test(t))return {errore:true};
    var n=Math.round(+t.replace(/[.\s]/g,"").replace(",","."));
    if(!isFinite(n)||n<0||n>9999999)return {errore:true};
    return {n:n};
  }
  function studio(){ return typeof MIO!=="undefined"&&MIO.tipoStudio==="professionista"; }
  function box(){ return document.getElementById("op-p-mezzi"); }
  function el(id){ return document.getElementById(id); }
  function val(id){ return String((el(id)||{}).value||"").trim(); }
  function trova(id){ return MZ.find(function(x){return String(x.id)===String(id);}); }
  function lavTit(id){
    var l=(typeof LAVORI!=="undefined"?LAVORI:[]).find(function(x){return String(x.id)===String(id);});
    return l&&typeof opTitolo==="function"?opTitolo(l):"";
  }
  function ico(p){ return '<svg class="mz-i" viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg>'; }
  var I={
    cal:ico('<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 10h18M8 2v4M16 2v4"/>'),
    ora:ico('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    qr:ico('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3M21 14v7h-4M14 21v-1"/>'),
    cam:ico('<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>'),
    pompa:ico('<path d="M4 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16M2 21h15M4 10h11M15 13h2a2 2 0 0 1 2 2v2a1.5 1.5 0 0 0 3 0V9l-4-4"/>'),
    chiave:ico('<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z"/>'),
    furgone:ico('<path d="M3 16V8a2 2 0 0 1 2-2h11l5 5v5h-2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M9 17h6"/>')
  };
  var TIPI={benzina:"Benzina",meccanico:"Meccanico",gommista:"Gommista",pulizia:"Pulizia"};

  function stile(){
    if(el("mz-css"))return;
    var s=document.createElement("style"); s.id="mz-css";
    s.textContent=".mz-i{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;vertical-align:-6px}"
      +"#op-p-mezzi{padding-bottom:110px}"
      +".mz-riga{display:flex;gap:14px;align-items:flex-start;width:100%;text-align:left;background:none!important;border:0!important;padding:0!important;font:inherit;color:inherit;cursor:pointer}"
      +".mz-foto{width:112px;height:86px;flex:none;border-radius:12px;overflow:hidden;background:#e8effa;color:#1a3f7d;display:flex;align-items:center;justify-content:center}"
      +".mz-foto img{width:100%;height:100%;object-fit:cover;display:block}.mz-foto .mz-i{width:46px;height:46px}"
      +".mz-foto.gr{width:100%;height:210px;margin-bottom:12px}.mz-foto.gr .mz-i{width:84px;height:84px}"
      +".mz-dx{flex:1;min-width:0}.mz-dx .op-t{overflow-wrap:anywhere}"
      +".mz-gia{width:100%;border-style:dashed!important}"
      +".mz-due{display:flex;gap:10px}.mz-due>div{flex:1;min-width:0}"
      +".mz-tipi{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}.mz-tipi button{flex:1;min-width:96px;padding:14px 4px;border:1.5px solid #9aa7b5;border-radius:10px;background:#fff;font:inherit;font-size:17px;font-weight:800;color:#0b1220;cursor:pointer}"
      +".mz-tipi button.on{background:#1a3f7d;border-color:#1a3f7d;color:#fff}"
      +".mz-fr{display:flex;gap:10px;flex-wrap:wrap;margin-top:8px}.mz-fr .mz-foto{position:relative}"
      +".mz-fr .mz-foto button{position:absolute;right:4px;top:4px;min-width:34px!important;min-height:34px!important;width:34px;height:34px;border:0;border-radius:50%;background:rgba(10,42,77,.85);color:#fff;font-size:18px;font-weight:800;padding:0;cursor:pointer}"
      +".mz-add{width:138px;height:86px;border:2px dashed #7f93ad!important;border-radius:12px!important;background:#fff;color:#1a3f7d;font:inherit;font-size:16px;font-weight:800;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;cursor:pointer}"
      +".mz-chk{display:flex;align-items:center;gap:12px;font-size:19px;font-weight:800;border:1.5px solid var(--line);border-radius:10px;padding:14px;margin-top:16px;cursor:pointer}.mz-chk input{width:30px;height:30px;accent-color:#1c7a43;flex:none}"
      +".mz-err{color:#c62828;font-weight:800;font-size:18px;margin-top:14px}.mz-err:empty{display:none}"
      +".mz-ok{font-size:18px;font-weight:700;background:#e3f3e8;color:#14532d}"
      +".mz-r{display:flex;justify-content:space-between;align-items:center;gap:10px;border-top:1px solid var(--line);padding:12px 0;font-size:18px}.mz-r:last-child{padding-bottom:0}.mz-r small{display:block;font-size:16px;color:#374151;margin-top:2px;overflow-wrap:anywhere}.mz-r>b:last-child{white-space:nowrap}"
      +".mz-h{font-size:20px;font-weight:800;color:#0a2a4d;margin:0 0 8px}"
      +".mz-dati{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0}.mz-dati>div{background:#f1f4f9;border:1.5px solid #c9d3df;border-radius:12px;padding:11px 12px;min-width:0}.mz-dati small{display:block;font-size:16px;color:#374151}.mz-dati b{font-size:21px;color:#0b1220;overflow-wrap:anywhere}"
      +".mz-targa{display:inline-block;background:#1a3f7d;color:#fff;font-size:18px;font-weight:800;letter-spacing:2px;padding:6px 13px;border-radius:9px;margin:6px 8px 6px 0}"
      +".mz-col{height:16px;border-radius:8px;border:1.5px solid #9aa7b5;margin-top:10px}"
      +".mz-note{background:#f1f4f9;border-radius:12px;padding:12px;font-size:18px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere;margin-bottom:12px}.mz-note b{display:block;color:#1a3f7d}"
      +".mz-quando{display:flex;align-items:center;gap:8px;border:1.5px solid #c9d3df;background:#eef1f5;border-radius:10px;padding:13px 10px;font-size:19px;font-weight:800;color:#374151;margin:6px 0 4px;white-space:nowrap}.mz-quando .mz-i{width:22px;height:22px;flex:none;color:#1a3f7d}"
      +".mz-mov{border-top:1px solid var(--line);padding:12px 0;font-size:18px;line-height:1.5;overflow-wrap:anywhere}.mz-mov:last-child{padding-bottom:0}.mz-mov .mz-i{width:20px;height:20px;color:#1a3f7d;vertical-align:-4px}.mz-mov>b{font-size:19px}"
      +"#op-p-mezzi .mz-cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}#op-p-mezzi .op-fblocco{font-size:18px}.mz-cal i{font-style:normal;text-align:center;font-size:15px;font-weight:700;color:#374151;padding:4px 0}"
      +"html body #op-p-mezzi .mz-cal button{width:100%;min-width:0!important;box-sizing:border-box;min-height:46px;border:1.5px solid #c9d3df;border-radius:10px;background:#fff;font:inherit;font-size:18px;font-weight:700;color:#0b1220;padding:0;cursor:pointer}html body #op-p-mezzi .mz-cal button:disabled{color:#9ca3af;background:#f5f6f8;border-color:#eceff3;cursor:default}"
      +"html body #op-p-mezzi .mz-cal button.oc{background:#fff1e0;border-color:#f5820d}html body #op-p-mezzi .mz-cal button.og{border:2.5px solid #1a3f7d}html body #op-p-mezzi .mz-cal button.on{background:#1a3f7d;border-color:#1a3f7d;color:#fff}"
      +".mz-ct{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}.mz-ct b{font-size:20px;color:#0a2a4d}.mz-ct button{width:48px;height:48px;min-width:48px!important;border:1.5px solid #9aa7b5;border-radius:12px;background:#fff;font-size:24px;font-weight:800;color:#1a3f7d;padding:0;cursor:pointer}.mz-ct button:disabled{opacity:.35}"
      +".mz-leg{font-size:16px;color:#374151;margin:10px 0 0}.mz-leg span{display:inline-block;width:16px;height:16px;border-radius:5px;background:#fff1e0;border:1.5px solid #f5820d;vertical-align:-3px;margin-right:6px}"
      +".mz-qr{display:flex;justify-content:center;padding:14px 0}.mz-qr img,.mz-qr canvas{width:240px;height:240px}"
      +".mz-pren{color:#b45309;font-weight:800}"
      +"#op-p-mezzi .mz-km{min-width:0}"
      +"html body .op-card.v.mz-gri.ti-bb.ti-bb.ti-bb.ti-bb,html body .op-card.v.mz-gri{border-left:10px solid #9ca3af!important}html body .op-card.v.mz-ara.ti-bb.ti-bb.ti-bb.ti-bb,html body .op-card.v.mz-ara{border-left:10px solid #b45309!important}"
      +"body.oh-sez-mezzi #op-avviso-sera{display:none!important}";
    document.head.appendChild(s);
  }

  async function carica(){
    var r=await sb.rpc("gest_mezzi_operaio",{_impresa:MIO.impresaId});
    if(r.error||!r.data||!r.data.ok)return null;
    MZ=(r.data.mezzi||[]).filter(function(m){return m.stato!=="fuori_uso";});
    /* il mio per primo, poi i liberi, poi quelli fuori con un collega, in fondo i fermi */
    MZ.sort(function(a,b){
      var peso=function(x){return x.aperta?(x.aperta.mia?0:2):(x.noleggio||x.stato==="manutenzione"?3:1);}, pa=peso(a), pb=peso(b);
      return pa-pb||String(a.nome||"").localeCompare(String(b.nome||""));
    });
    /* le foto arrivano dopo: l'elenco non le aspetta */
    var p=MZ.map(function(m){return m.foto;}).filter(function(x){return x&&!URLS[x];});
    if(p.length)sb.storage.from(BUCKET).createSignedUrls(p,3600).then(function(q){
      (q.data||[]).forEach(function(u){if(u&&u.path&&u.signedUrl)URLS[u.path]=u.signedUrl;});
      if(V.t==="lista"||V.t==="scheda")disegna();
    },function(){});
    return MZ;
  }

  function prenTesto(p){ return "Prenotato "+(p.mia?"da te":"da "+(p.chi||"un collega"))+": "+intervallo(p.dal,p.al); }
  function intervallo(a,z){
    var st=new Date(a).toDateString()===new Date(z).toDateString();
    return giorno(a).toLowerCase()+", "+ora(a)+" → "+(st?"":giorno(z).toLowerCase()+", ")+ora(z);
  }
  function foto(m,gr){ return '<span class="mz-foto'+(gr?" gr":"")+'">'+(m.foto&&URLS[m.foto]?'<img src="'+e(URLS[m.foto])+'" alt="'+e(m.nome||"Mezzo")+'">':I.furgone)+'</span>'; }
  function maiu(t){ return t.charAt(0).toUpperCase()+t.slice(1); }
  function stato(m){
    var g=' style="background:#eef2f7;color:#374151"';
    if(m.aperta&&m.aperta.mia)return {c:"r",h:'<span class="op-st r">CE L\'HAI TU</span>',s:maiu(quando(m.aperta.uscita_il))+(lavTit(m.aperta.lavoro_id)?" · "+lavTit(m.aperta.lavoro_id):"")};
    if(m.aperta)return {c:"v mz-gri",h:'<span class="op-st"'+g+'>FUORI</span>',s:"Con "+(m.aperta.chi||"un collega")+" "+quando(m.aperta.uscita_il)};
    if(m.noleggio)return {c:"v mz-gri",h:'<span class="op-st"'+g+'>A NOLEGGIO</span>',s:"È fuori a noleggio a un cliente."};
    if(m.stato==="manutenzione")return {c:"v mz-ara",h:'<span class="op-st" style="background:#fff7ed;color:#b45309">IN MANUTENZIONE</span>',s:""};
    return {c:"v",libero:true,h:'<span class="op-st g">LIBERO</span>',s:""};
  }
  function altro(id){ return '<button type="button" class="op-b" style="flex-basis:100%" data-mz="prenota" data-id="'+id+'">'+I.cal+' Prenotazioni</button><button type="button" class="op-b" data-mz="qr" data-id="'+id+'">'+I.qr+' Codice QR</button>'; }
  function tasti(m,s){
    var id=e(m.id), spese='<button type="button" class="op-b" data-mz="pieno" data-id="'+id+'">'+I.pompa+' Benzina</button>'
      +'<button type="button" class="op-b" style="flex-basis:100%" data-mz="spesa" data-id="'+id+'">'+I.chiave+' Meccanico, gomme, pulizia</button>';
    if(s.c==="r")return '<div class="op-btns"><button type="button" class="op-b p" data-mz="riporto" data-id="'+id+'">Lo riporto</button>'+spese+(V.t==="scheda"?altro(id):'')+'</div>';
    if(V.t==="scheda")return '<div class="op-btns">'+(s.libero?'<button type="button" class="op-b p" style="flex-basis:100%" data-mz="prendo" data-id="'+id+'">Prendo questo</button>':'')+altro(id)+spese+'</div>';
    return s.libero?'<div class="op-btns"><button type="button" class="op-b p" data-mz="prendo" data-id="'+id+'">Prendo questo</button></div>':'';
  }
  function card(m){
    var s=stato(m), d=[m.targa,m.km!=null?punti(m.km)+" km":""].filter(Boolean).join(" · ");
    return '<div class="op-card '+s.c+'"'+'>'
      +'<button type="button" class="mz-riga" data-mz="scheda" data-id="'+e(m.id)+'" aria-label="Apri '+e(m.nome||"il mezzo")+'">'+foto(m)
      +'<span class="mz-dx"><span class="op-t" style="display:block">'+e(m.nome||"Mezzo")+'</span>'
      +(d?'<span class="op-dove" style="display:block">'+e(d)+'</span>':'')+s.h
      +(s.s?'<span class="op-dove" style="display:block;margin-bottom:0">'+e(s.s)+'</span>':'')
      +(m.prenotata?'<span class="op-dove mz-pren" style="display:block;margin-bottom:0">'+e(prenTesto(m.prenotata))+'</span>':'')+'</span></button>'+tasti(m,s)+'</div>';
  }
  function titolo(t){ var x=el("oh-tit-t"); if(x&&document.body.classList.contains("oh-sez")&&typeof opScheda!=="undefined"&&opScheda==="mezzi")x.textContent=t; }
  function msgOk(m){ return m?'<div class="op-fblocco mz-ok" role="status">'+e(m)+'</div>':''; }

  function disegna(msg){
    var b=box(); if(!b)return;
    var h='<div class="op-h">Mezzi</div>';
    if(V.t==="scheda"){ var m=trova(V.id); if(m){ titolo("Mezzo"); b.innerHTML=h+msgOk(msg)+scheda(m); return; } V={t:"lista"}; }
    titolo("Mezzi");
    if(!MZ.length){
      b.innerHTML=h+msgOk(msg)+'<div class="op-fblocco" style="text-align:center;padding:30px 18px"><span class="mz-foto" style="margin:0 auto 14px">'+I.furgone+'</span><div class="op-t">Nessun mezzo</div><div class="op-dove">Il tuo capo non ha ancora aggiunto mezzi.</div></div>';
      return;
    }
    b.innerHTML=h+msgOk(msg)+MZ.map(card).join("")
      +'<button type="button" class="op-b mz-gia" data-mz="giro">Ho già fatto il giro: lo segno adesso</button>';
  }

  function giorno(d){ var x=new Date(d), o=new Date(), g=Math.round((new Date(o.toDateString())-new Date(x.toDateString()))/86400000);
    return g===0?"Oggi":g===1?"Ieri":g===-1?"Domani":x.toLocaleDateString("it-IT",{day:"numeric",month:"long"}); }
  function ora(d){ return new Date(d).toLocaleTimeString("it-IT",{hour:"2-digit",minute:"2-digit"}); }
  function euro(n){ return (+n).toLocaleString("it-IT",{minimumFractionDigits:2,maximumFractionDigits:2,useGrouping:true})+" €"; }
  function scad(t,d){
    if(!d)return '<div class="mz-r"><b>'+t+'</b><span class="op-st" style="background:#eef2f7;color:#374151">senza data</span></div>';
    var p=String(d).slice(0,10).split("-"), x=new Date(+p[0],p[1]-1,+p[2]), g=Math.round((x-new Date(new Date().toDateString()))/86400000);
    var c=g<0?"background:#fdeaea;color:#c62828":g<=30?"background:#fff7ed;color:#b45309":"background:#e3f3e8;color:#1c7a43";
    return '<div class="mz-r"><b>'+t+'</b><span class="op-st" style="'+c+'">'+(g<0?"SCADUTA":g===0?"scade oggi":g===1?"scade domani":"fra "+g+" giorni")+'</span></div>';
  }
  function dato(t,v){ return '<div><small>'+t+'</small><b>'+e(v)+'</b></div>'; }
  function movimento(g){
    var k=g.km_uscita!=null&&g.km_rientro!=null?punti(g.km_rientro-g.km_uscita)+" km":"";
    var dove=[g.percorso,lavTit(g.lavoro_id),g.motivo].filter(Boolean).join(" · ");
    var coda=[k,dove].filter(Boolean).join(" · ");
    return '<div class="mz-mov"><b>'+e(g.chi||"—")+'</b>'+(g.rientro_il?'':' <span class="op-st r">FUORI ADESSO</span>')
      +'<div>'+I.cal+' '+e(giorno(g.uscita_il))+'</div>'
      +'<div>'+I.ora+' '+e(ora(g.uscita_il)+(g.rientro_il?" → "+(new Date(g.uscita_il).toDateString()===new Date(g.rientro_il).toDateString()?"":giorno(g.rientro_il).toLowerCase()+", ")+ora(g.rientro_il):""))+'</div>'
      +(coda?'<div>'+e(coda)+'</div>':'')+(g.pulito===true?'<div style="color:#1c7a43;font-weight:700">Mezzo pulito</div>':'')+(g.segnato_dopo?'<div style="color:#374151">Scritto dopo</div>':'')+'</div>';
  }
  function scheda(m){
    var s=stato(m), kp=m.km!=null&&m.km_iniziali!=null&&+m.km>=+m.km_iniziali?punti(m.km-m.km_iniziali):"—";
    var h='<div class="op-card '+s.c+'"'+' style="cursor:default">'+foto(m,1)+'<div class="op-t">'+e(m.nome||"Mezzo")+'</div>'
      +(m.targa?'<span class="mz-targa">'+e(m.targa)+'</span>':'')+s.h+(s.s?'<div class="op-dove">'+e(s.s)+'</div>':'')
      +(m.prenotata?'<div class="op-dove mz-pren">'+e(prenTesto(m.prenotata))+'</div>':'')
      +(/^#[0-9a-f]{6}$/.test(m.colore||"")?'<div class="mz-col" style="background:'+m.colore+'"></div>':'')
      +'<div class="mz-dati">'+dato("Posti",m.posti||"—")+dato("Km iniziali",m.km_iniziali!=null?punti(m.km_iniziali):"—")
      +dato("Km di adesso",m.km!=null?punti(m.km):"—")+dato("Km percorsi",kp)+'</div>'
      +(m.note?'<div class="mz-note"><b>Note</b>'+e(m.note)+'</div>':'')+tasti(m,s)+'</div>';
    h+='<div class="op-fblocco"><div class="mz-h">Scadenze</div>'+scad("Revisione",m.revisione)+scad("Assicurazione",m.assicurazione)+scad("Bollo",m.bollo)+'</div>';
    if(!MIEI||MIEI.id!==m.id)return h+'<div class="op-fblocco"><div class="mz-h">Movimenti</div>Sto caricando…</div>';
    if(MIEI.ko)return h+'<div class="op-fblocco">Non riesco a leggere i movimenti: controlla la connessione.</div>';
    h+='<div class="op-fblocco"><div class="mz-h">Movimenti</div>'+(MIEI.giri.length?MIEI.giri.map(movimento).join(""):'Ancora nessuno.')+'</div>';
    if(MIEI.spese.length)h+='<div class="op-fblocco"><div class="mz-h">Le mie spese</div>'+MIEI.spese.map(function(x){
      var stesso=x.created_at&&gg(new Date(x.created_at))===String(x.data).slice(0,10);
      return '<div class="mz-r"><div><b>'+e(TIPI[x.tipo]||x.tipo)+'</b><small>'+e(giorno(x.data+"T12:00:00")+(stesso?", "+ora(x.created_at):""))+(x.litri?" · "+e(String(x.litri).replace(".",","))+" litri":"")+(x.cosa?" · "+e(x.cosa):"")+'</small></div><b>'+(x.importo!=null?euro(x.importo):"")+'</b></div>';
    }).join("")+'</div>';
    return h;
  }
  async function leggiScheda(id){
    var r=null; try{ r=await sb.rpc("gest_mezzo_miei",{_impresa:MIO.impresaId,_mezzo:id}); }catch(_){}
    var d=r&&!r.error&&r.data&&r.data.ok?r.data:null;
    return {id:id,giri:d?(d.movimenti||[]):[],spese:d?(d.spese||[]):[],pren:d?(d.prenotazioni||[]):[],ko:!d};
  }
  async function apriScheda(id,msg){
    V={t:"scheda",id:id}; MIEI=null; disegna(msg); window.scrollTo(0,0);
    var d=await leggiScheda(id);
    if(V.t!=="scheda"||V.id!==id)return;
    MIEI=d; disegna(msg);
  }

  /* ── le prenotazioni: il mese, i giorni occupati, chi e a che ora ── */
  function occupato(d){ var a=new Date(d.getFullYear(),d.getMonth(),d.getDate()), z=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1);
    return MIEI.pren.filter(function(p){return new Date(p.dal)<z&&new Date(p.al)>a;}); }
  async function apriPren(id,msg){
    V={t:"prenota",id:id,da:"scheda"}; var o=new Date(); if(!msg||!CAL)CAL={y:o.getFullYear(),m:o.getMonth(),g:null};
    if(!msg)MIEI=null; disegnaPren(msg); window.scrollTo(0,0);
    var d=await leggiScheda(id); if(V.t!=="prenota"||V.id!==id)return;
    var tieni=["mz-pda","mz-pa","mz-pm"].map(function(k){return val(k);});
    MIEI=d; disegnaPren(msg);
    ["mz-pda","mz-pa","mz-pm"].forEach(function(k,i){if(el(k)&&tieni[i])el(k).value=tieni[i];});
  }
  function disegnaPren(msg){
    var b=box(), m=trova(V.id); if(!b||!m)return; titolo("Prenotazioni");
    var h='<div class="op-h">Prenotazioni</div>'+msgOk(msg)+'<div class="op-fblocco"><div class="mz-h">'+e(m.nome||"Mezzo")+(m.targa?' · '+e(m.targa):'')+'</div>';
    if(!MIEI){ b.innerHTML=h+'Sto caricando…</div>'; return; }
    if(MIEI.ko){ b.innerHTML=h+'Non riesco a leggere le prenotazioni: controlla la connessione.</div>'; return; }
    var o=new Date(), oggi=new Date(o.getFullYear(),o.getMonth(),o.getDate()), pr=new Date(CAL.y,CAL.m,1), n=new Date(CAL.y,CAL.m+1,0).getDate(), c="";
    for(var v=(pr.getDay()+6)%7;v>0;v--)c+='<i></i>';
    for(var i=1;i<=n;i++){ var d=new Date(CAL.y,CAL.m,i), k=gg(d), oc=occupato(d).length;
      c+='<button type="button" data-mz="giorno" data-g="'+k+'" class="'+(oc?"oc ":"")+(+d===+oggi?"og ":"")+(CAL.g===k?"on":"")+'"'+(d<oggi?" disabled":"")+' aria-label="'+e(d.toLocaleDateString("it-IT",{day:"numeric",month:"long"}))+(oc?", prenotato":"")+'" aria-pressed="'+(CAL.g===k)+'">'+i+'</button>'; }
    h+='<div class="mz-ct"><button type="button" data-mz="mese" data-n="-1" aria-label="Mese prima"'+(pr<=oggi?" disabled":"")+'>‹</button><b>'+maiu(pr.toLocaleDateString("it-IT",{month:"long",year:"numeric"}))+'</b><button type="button" data-mz="mese" data-n="1" aria-label="Mese dopo">›</button></div>'
      +'<div class="mz-cal">'+["lun","mar","mer","gio","ven","sab","dom"].map(function(x){return '<i>'+x+'</i>';}).join("")+c+'</div><p class="mz-leg"><span></span>Prenotato</p></div>';
    var riga=function(p){ var a=new Date(p.dal), z=new Date(p.al), st=a.toDateString()===z.toDateString(), f=function(x){return maiu(x.toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long"}));};
      return '<div class="mz-mov"><b>'+e(p.mia?"Tu":(p.chi||"Un collega"))+'</b><div>'+I.cal+' '+e(f(a))+(st?"":" → "+e(f(z).toLowerCase()))+'</div><div>'+I.ora+' '+e(ora(a)+" → "+ora(z))+'</div>'+(p.motivo?'<div>'+e(p.motivo)+'</div>':'')
        +(p.mia?'<div class="op-btns" style="margin-top:8px"><button type="button" class="op-b" data-mz="via-pren" data-id="'+e(p.id)+'">Togli la prenotazione</button></div>':'')+'</div>'; };
    if(CAL.g){ var g=CAL.g.split("-"), dd=new Date(+g[0],g[1]-1,+g[2]);
      h+='<div class="op-fblocco"><div class="mz-h">'+e(maiu(dd.toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long"})))+'</div>'
        +'<div class="mz-due"><div>'+campo("mz-pda",I.ora+" Dalle",{tipo:"time",v:"08:00"})+'</div><div>'+campo("mz-pa",I.ora+" Alle",{tipo:"time",v:"17:00"})+'</div></div>'
        +campo("mz-pm","Motivo",{vuoi:1,testo:1,max:300,es:"Es. porto il materiale"})
        +'<div class="mz-err" id="mz-err" role="alert"></div><div class="op-btns" style="margin-top:16px"><button type="button" class="op-b p" data-mz="pren-ok">Prenota il mezzo</button></div></div>';
    } else h+='<div class="op-fblocco" style="font-size:18px;font-weight:700">Tocca il giorno per prenotare.</div>';
    h+='<div class="op-fblocco"><div class="mz-h">Prenotati</div>'+(MIEI.pren.length?MIEI.pren.map(riga).join(""):"Nessuna prenotazione.")+'</div>';
    b.innerHTML=h;
    ["mz-pda","mz-pa"].forEach(function(k){var i=el(k);if(i)i.addEventListener("input",function(){errore("");});});
  }
  async function salvaPren(){
    var da=val("mz-pda"), al=val("mz-pa"), id=V.id; errore("");
    if(!da||!al)return errore("Scrivi da che ora a che ora");
    var a=new Date(CAL.g+"T"+da), z=new Date(CAL.g+"T"+al);
    if(z<=a)return errore("L'ora della fine viene prima dell'inizio");
    if(z<=new Date())return errore("Quest'ora è già passata");
    occ=true; var bt=document.querySelector('#op-p-mezzi [data-mz="pren-ok"]'); if(bt){bt.disabled=true;bt.textContent="Un attimo…";}
    var r=null; try{ r=await sb.rpc("gest_mezzo_prenota",{_impresa:MIO.impresaId,_mezzo:id,_dal:a.toISOString(),_al:z.toISOString(),_motivo:val("mz-pm")||null}); }catch(_){}
    occ=false; var d=r&&!r.error&&r.data;
    if(d&&d.ok){ CAL.g=null; carica().catch(function(){}); return apriPren(id,"Prenotato ✔"); }
    if(bt){bt.disabled=false;bt.textContent="Prenota il mezzo";}
    errore(!d?RETE:d.errore==="prenotato"?"In quelle ore l'ha già prenotato "+(d.chi||"un collega")+".":d.errore==="orari"?"Controlla il giorno e gli orari.":d.errore==="permesso"?"Il tuo capo non ti ha dato il permesso «Mezzi».":"Non è andato: riprova.");
  }
  async function viaPren(pid){
    if(typeof window.tiChiedi==="function"&&!(await window.tiChiedi("Tolgo la tua prenotazione?",{si:"Sì, toglila",no:"No"})))return;
    if(occ)return; occ=true; var id=V.id, r=null; try{ r=await sb.rpc("gest_mezzo_prenota_via",{_impresa:MIO.impresaId,_id:pid}); }catch(_){}
    occ=false; var ok=r&&!r.error&&r.data&&r.data.ok; if(ok)carica().catch(function(){});
    apriPren(id,ok?"Prenotazione tolta ✔":"Non è andato: riprova.");
  }

  /* ── il codice QR: inquadrato col telefono apre questo mezzo ── */
  function apriQr(id){
    var b=box(), m=trova(id); if(!m)return; V={t:"qr",id:id,da:"scheda"}; titolo("Codice QR");
    b.innerHTML='<div class="op-h">Codice QR</div><div class="op-fblocco" style="text-align:center"><div class="mz-h">'+e(m.nome||"Mezzo")+(m.targa?' · '+e(m.targa):'')+'</div><div class="mz-qr" id="mz-qr">Sto caricando…</div><div style="font-size:18px">Inquadralo col telefono: apre questo mezzo.</div></div>'; window.scrollTo(0,0);
    var fai=function(){ var q=el("mz-qr"); if(!q)return; q.innerHTML=""; try{ new window.QRCode(q,{text:"https://trovaimpresa.com/gestionale-operatore.html?mezzo="+id,width:480,height:480,correctLevel:window.QRCode.CorrectLevel.M}); }catch(_){ q.textContent="Il codice non si carica: riprova."; } };
    if(window.QRCode)return fai();
    var sc=document.createElement("script"); sc.src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js";
    sc.onload=fai; sc.onerror=function(){ var q=el("mz-qr"); if(q)q.textContent="Il codice non si carica: controlla la connessione."; }; document.head.appendChild(sc);
  }

  /* ── i moduli ─────────────────────────────────────────────── */
  function campo(id,lab,o){
    o=o||{};
    return '<label class="mz-l" for="'+id+'">'+lab+(o.vuoi?' <span style="font-weight:500">(se vuoi)</span>':'')+'</label>'
      +'<input id="'+id+'" class="mz-km'+(o.testo?" mz-km-t":"")+'"'+(o.tipo?' type="'+o.tipo+'"':'')+(o.modo?' inputmode="'+o.modo+'"':'')+(o.max?' maxlength="'+o.max+'"':'')+' autocomplete="off" value="'+e(o.v||"")+'" placeholder="'+e(o.es||"")+'">';
  }
  function campoFoto(lab,una){ return '<div class="mz-l">'+lab+' <span style="font-weight:500">(se vuoi)</span></div><div class="mz-fr" id="mz-fr" data-una="'+(una?1:"")+'"></div><input type="file" id="mz-file" accept="image/*"'+(una?'':' multiple')+' style="display:none">'; }
  function campoPulito(){ return '<label class="mz-chk"><input type="checkbox" id="mz-pulito">Mezzo pulito</label>'; }
  /* data e ora: si scrivono da sole, l'orologio va avanti finche' non salvi */
  function dataOra(t1,t2,d){
    var x=d?new Date(d):new Date();
    return '<div class="mz-due"><div><div class="mz-l">'+t1+'</div><div class="mz-quando">'+I.cal+'<span'+(d?'':' data-viva="g"')+'>'+e(dataBreve(x))+'</span></div></div>'
      +'<div><div class="mz-l">'+t2+'</div><div class="mz-quando">'+I.ora+'<span'+(d?'':' data-viva="o"')+'>'+hm(x)+'</span></div></div></div>';
  }
  function dataBreve(x){ return x.toLocaleDateString("it-IT",{day:"numeric",month:"short",year:"numeric"}); }
  setInterval(function(){ var b=box(); if(!b)return; var x=new Date();
    [].forEach.call(b.querySelectorAll("[data-viva]"),function(n){ var t=n.dataset.viva==="o"?hm(x):dataBreve(x); if(n.textContent!==t)n.textContent=t; }); },1000);
  function campoGiro(p,m){ return campo("mz-perc","Percorso",{vuoi:1,testo:1,max:300,v:p||"",es:"Es. Rieti"})+campo("mz-mot","Motivo",{vuoi:1,testo:1,max:300,v:m||"",es:"Es. porto il materiale"}); }
  function campoLavoro(){
    var L=(typeof LAVORI!=="undefined"?LAVORI:[]).filter(function(l){return !(typeof opFatto==="function"&&opFatto(l));});
    return L.length?'<label class="mz-l" for="mz-lav">Per quale lavoro</label><select id="mz-lav" class="mz-km"><option value="">— nessuno —</option>'+L.map(function(l){return '<option value="'+e(l.id)+'">'+e(typeof opTitolo==="function"?opTitolo(l):"Lavoro")+'</option>';}).join("")+'</select>':'';
  }
  function campoDove(){ return campoLavoro()+campo("mz-mot","Dove sei andato",{testo:1,max:300,es:"Es. Rieti, dal fornitore"}); }
  function hm(d){ return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0"); }
  function gg(d){ return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }

  function modulo(){
    var b=box(), m=trova(V.id), h="", ok="Salva", tit="";
    FOTO.forEach(function(f){URL.revokeObjectURL(f.url);}); FOTO=[];
    var kmMezzo=m&&m.km!=null?punti(m.km):"";
    if(V.t==="prendo"){
      tit="Prendo il mezzo"; ok="Avanti";
      h=(m.prenotata&&!m.prenotata.mia?'<div class="op-dove mz-pren">'+e(prenTesto(m.prenotata))+'</div>':'')+dataOra("Data partenza","Ora partenza")+campo("mz-km","Km sul cruscotto",{modo:"numeric",v:kmMezzo,es:"Es. 177.117"})
        +'<p class="mz-n">'+(kmMezzo?"Sono quelli dell'ultima volta. Se sul cruscotto c'è un altro numero, correggilo.":"Scrivi quelli del cruscotto.")+'</p>'
        +campoLavoro()+campoGiro()+campoFoto("Foto del mezzo");
    }else if(V.t==="riporto"){
      tit="Rientro"; ok="Avanti";
      var k0=m.aperta.km_uscita;
      h=dataOra("Data partenza","Ora partenza",m.aperta.uscita_il)+dataOra("Data arrivo","Ora arrivo")+campo("mz-km","Km sul cruscotto adesso",{modo:"numeric",es:k0!=null?"Es. "+punti(+k0+50):"Es. 177.117"})
        +'<p class="mz-n" id="mz-nota">'+(k0!=null?"Alla partenza erano "+punti(k0)+".":"Se non li sai lascia vuoto.")+'</p>'
        +campoGiro(m.aperta.percorso,m.aperta.motivo)+campoFoto("Foto del mezzo")+campoPulito();
    }else if(V.t==="pieno"){
      tit="Benzina";
      h=dataOra("Data","Ora")+campo("mz-eur","Quanto hai pagato",{modo:"decimal",es:"Es. 60,00"})
        +'<div class="mz-l">Come hai pagato</div><div class="mz-tipi" id="mz-pag"><button type="button" data-v="carta" class="on">Carta ditta</button><button type="button" data-v="buono">Buono</button><button type="button" data-v="contanti">Contanti</button></div>'
        +'<div class="mz-due"><div>'+campo("mz-litri","Litri",{vuoi:1,modo:"decimal",es:"Es. 35,4"})+'</div><div>'+campo("mz-km","Km",{vuoi:1,modo:"numeric",es:kmMezzo?"Es. "+kmMezzo:"Es. 177.117"})+'</div></div>'
        +campoFoto("Scontrino",1);
    }else if(V.t==="spesa"){
      tit="Spesa del mezzo";
      h='<div class="mz-l" style="margin-top:0">Dove</div><div class="mz-tipi" id="mz-tipo"><button type="button" data-v="meccanico">Meccanico</button><button type="button" data-v="gommista">Gommista</button><button type="button" data-v="pulizia">Pulizia</button></div>'
        +campo("mz-cosa","Cosa ha fatto",{vuoi:1,testo:1,max:300,es:"Es. pastiglie dei freni"})
        +'<div class="mz-due"><div>'+campo("mz-eur","Costo",{vuoi:1,modo:"decimal",es:"Es. 120,00"})+'</div><div>'+campo("mz-km","Km",{vuoi:1,modo:"numeric",es:kmMezzo?"Es. "+kmMezzo:"Es. 177.117"})+'</div></div>'
        +campoFoto("Ricevuta o fattura",1);
    }else if(V.t==="giro"){
      tit="Giro già fatto"; ok="Salva il giro";
      var o=new Date(), g=[0,1,2,3,4,5,6].map(function(n){var d=new Date(o);d.setDate(d.getDate()-n);return '<option value="'+gg(d)+'">'+(n===0?"Oggi":n===1?"Ieri":e(d.toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long"})))+'</option>';}).join("");
      h='<label class="mz-l" for="mz-chi" style="margin-top:0">Che mezzo</label><select id="mz-chi" class="mz-km">'+(MZ.length>1?'<option value="">— scegli il mezzo —</option>':'')+MZ.map(function(x){return '<option value="'+e(x.id)+'">'+e(x.nome||"Mezzo")+(x.targa?" · "+e(x.targa):"")+'</option>';}).join("")+'</select>'
        +'<label class="mz-l" for="mz-gg">'+I.cal+' Che giorno</label><select id="mz-gg" class="mz-km">'+g+'</select>'
        +'<div class="mz-due"><div>'+campo("mz-da",I.ora+" Partito alle",{tipo:"time"})+'</div><div>'+campo("mz-a",I.ora+" Tornato alle",{tipo:"time"})+'</div></div>'
        +'<div class="mz-due"><div>'+campo("mz-km","Km partenza",{modo:"numeric",v:MZ.length===1&&MZ[0].km!=null?punti(MZ[0].km):"",es:"177.117"})+'</div><div>'+campo("mz-km2","Km arrivo",{modo:"numeric",es:"177.151"})+'</div></div>'
        +'<p class="mz-n" id="mz-nota"></p>'+campoDove()+campoPulito();
    }
    titolo(tit);
    b.innerHTML='<div class="op-h">'+tit+'</div>'
      +'<div class="op-fblocco">'+(m?'<div class="mz-h">'+e(m.nome||"Mezzo")+(m.targa?' <span style="font-weight:600">· '+e(m.targa)+'</span>':'')+'</div>':'')+h
      +'<div class="mz-err" id="mz-err" role="alert"></div>'
      +'<div class="op-btns" style="margin-top:18px"><button type="button" class="op-b" data-mz="annulla">Annulla</button><button type="button" class="op-b p" data-mz="ok" data-testo="'+e(ok)+'">'+e(ok)+'</button></div></div>';
    fotoDisegna(); window.scrollTo(0,0);
    b.querySelector(".op-fblocco").addEventListener("input",function(){var x=el("mz-err");if(x)x.textContent="";});
    var conta=function(){
      var n=el("mz-nota"); if(!n)return;
      var a=V.t==="riporto"?{n:m.aperta.km_uscita!=null?+m.aperta.km_uscita:null}:leggiKm(val("mz-km")), z=leggiKm(val(V.t==="riporto"?"mz-km":"mz-km2"));
      if(V.t==="riporto"&&a.n==null)return;
      var base=V.t==="riporto"?"Alla partenza erano "+punti(a.n)+". ":"";
      if(a.n==null||z.n==null){n.textContent=base;return;}
      n.innerHTML=z.n<a.n?base+"<b>Sono meno di quelli della partenza.</b>":base+"<b>Km fatti: "+punti(z.n-a.n)+"</b>";
    };
    if(V.t==="riporto")el("mz-km").addEventListener("input",conta);
    if(V.t==="giro"){
      el("mz-km").addEventListener("input",conta); el("mz-km2").addEventListener("input",conta);
      el("mz-chi").addEventListener("change",function(){var x=trova(val("mz-chi"));el("mz-km").value=x&&x.km!=null?punti(x.km):"";conta();});
    }
    var f=el("mz-file"); if(f)f.addEventListener("change",function(){
      var una=el("mz-fr").dataset.una, L=[].slice.call(f.files||[]);
      if(una){FOTO.forEach(function(x){URL.revokeObjectURL(x.url);});FOTO=[];L=L.slice(0,1);}
      L.slice(0,4-FOTO.length).forEach(function(x){FOTO.push({f:x,url:URL.createObjectURL(x)});});
      f.value=""; fotoDisegna();
    });
  }
  function fotoDisegna(){
    var r=el("mz-fr"); if(!r)return;
    var piena=FOTO.length>=(r.dataset.una?1:4);
    r.innerHTML=FOTO.map(function(x,i){return '<span class="mz-foto"><img src="'+x.url+'" alt="Foto '+(i+1)+'"><button type="button" data-mz="via-foto" data-i="'+i+'" aria-label="Togli la foto">×</button></span>';}).join("")
      +(piena?'':'<button type="button" class="mz-add" data-mz="foto">'+I.cam+(FOTO.length?"Aggiungi":"Fai la foto")+'</button>');
  }
  async function caricaFoto(mezzo){
    var out=[];
    for(var i=0;i<FOTO.length;i++){
      var x=FOTO[i]; if(x.path&&x.mezzo===mezzo){out.push(x.path);continue;}   /* gia' caricata al giro prima: non si rifa' */
      var f=x.f, nome=f.name||"foto.jpg";
      if(typeof preparaFileUpload==="function"){ var p=await preparaFileUpload(f); if(p.errore)throw new Error(p.errore); f=p.file; nome=p.nome||nome; }
      var path=MIO.impresaId+"/mezzi/"+mezzo+"/"+MIO.operatoreId+"/"+Date.now()+"_"+Math.floor(Math.random()*100000)+"_"+String(nome).replace(/[^a-zA-Z0-9._-]/g,"_").slice(-50);
      var u=await sb.storage.from(BUCKET).upload(path,f,{contentType:f.type||undefined});
      if(u.error)throw new Error("La foto non è partita: controlla la connessione e riprova, oppure toglila.");
      x.path=path; x.mezzo=mezzo; out.push(path);
    }
    return out;
  }
  function scelto(id){ var b=document.querySelector("#"+id+" button.on"); return b?b.dataset.v:""; }
  function errore(t){ var x=el("mz-err2")||el("mz-err"); if(x){x.textContent=t; if(t)try{x.scrollIntoView({block:"center"});}catch(_){}} }
  var RETE="Non è partito: controlla la connessione e riprova.";

  /* il resoconto prima di salvare (uscita e rientro): il modulo resta sotto, «Correggi» ci torna («Annulla» farebbe scattare la domanda di ti-finestra.js) */
  function resoconto(m,km){
    var b=box(), f=b.querySelector(".op-fblocco"), t=V.t, u=m.aperta||{}, k0=t==="riporto"?u.km_uscita:null;
    var g=function(x){return maiu(x.toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long"}));};
    var blocco=function(tt,c){return '<div class="mz-mov"><b>'+tt+'</b>'+c+'</div>';}, viva=function(){return '<div>'+I.cal+' '+e(g(new Date()))+'</div><div>'+I.ora+' <span data-viva="o">'+hm(new Date())+'</span></div>';};
    var lav=el("mz-lav"), dove=[val("mz-perc"),lav&&lav.value?lav.options[lav.selectedIndex].text:"",val("mz-mot")].filter(Boolean).join(" · ");
    var h='<div class="mz-h">'+e(m.nome||"Mezzo")+(m.targa?' · '+e(m.targa):'')+'</div>'
      +(MIO.nome?blocco("Autista",'<div>'+e(MIO.nome)+'</div>'):'')
      +blocco("Partenza",t==="riporto"?'<div>'+I.cal+' '+e(g(new Date(u.uscita_il)))+'</div><div>'+I.ora+' '+e(ora(u.uscita_il))+'</div>':viva())
      +(t==="riporto"?blocco("Arrivo",viva()):'')
      +blocco("Chilometri",'<div>'+(t==="riporto"&&k0!=null?punti(k0)+" → ":"")+(km!=null?punti(km):"non scritti")+'</div>'+(k0!=null&&km!=null?'<div>'+punti(km-k0)+' km fatti</div>':''))
      +(dove?blocco("Percorso e motivo",'<div>'+e(dove)+'</div>'):'')
      +(t==="riporto"?blocco("Mezzo pulito",'<div>'+(el("mz-pulito").checked?"Sì":"No")+'</div>'):'')
      +(FOTO.length?blocco("Foto",'<div>'+FOTO.length+'</div>'):'')
      +'<div class="mz-err" id="mz-err2" role="alert"></div><div class="op-btns" style="margin-top:18px"><button type="button" class="op-b" data-mz="correggi">Correggi</button><button type="button" class="op-b p" data-mz="conf" data-testo="Conferma">Conferma</button></div>';
    var r=document.createElement("div"); r.className="op-fblocco"; r.id="mz-reso"; r.innerHTML=h;
    f.style.display="none"; f.after(r); titolo("Resoconto"); window.scrollTo(0,0);
  }
  function chiudiReso(){ var r=el("mz-reso"); if(!r)return false; r.remove(); box().querySelector(".op-fblocco").style.display=""; titolo(V.t==="riporto"?"Rientro":"Prendo il mezzo"); window.scrollTo(0,0); return true; }

  async function conferma(si){
    if(occ)return;
    var t=V.t, m=t==="giro"?trova(val("mz-chi")):trova(V.id);
    if(!m)return t==="giro"?errore("Scegli che mezzo hai preso"):undefined;
    errore("");
    var km=leggiKm(val("mz-km")), fn, a={_impresa:MIO.impresaId}, unaFoto=false;
    if(km.errore)return errore("Scrivi solo il numero dei km, es. 177.117");
    var kmv=km.vuoto?null:km.n;
    if(t==="prendo"){ fn="gest_mezzo_prendo"; a._mezzo=m.id; a._km=kmv; a._lavoro=val("mz-lav")||null; a._motivo=val("mz-mot")||null; a._percorso=val("mz-perc")||null; }
    else if(t==="riporto"){
      if(kmv!=null&&m.aperta.km_uscita!=null&&kmv<+m.aperta.km_uscita)return errore("Sono meno dei km alla partenza ("+punti(m.aperta.km_uscita)+")");
      fn="gest_mezzo_riporto"; a._uscita=m.aperta.id; a._km=kmv; a._pulito=el("mz-pulito").checked; a._percorso=val("mz-perc"); a._motivo=val("mz-mot");
    }else if(t==="pieno"||t==="spesa"){
      var im=_numIt(val("mz-eur")), scritto=val("mz-eur");
      if(scritto&&(im==null||im<0||/[^\d.,€\s]/.test(scritto)))return errore("Scrivi solo il numero, es. 60 oppure 60,50");
      a._mezzo=m.id; a._importo=im; a._km=kmv; unaFoto=true;
      if(t==="pieno"){
        if(!im)return errore("Scrivi quanto hai pagato");
        var li=_numIt(val("mz-litri")); if(val("mz-litri")&&(li==null||li<=0))return errore("Scrivi solo il numero dei litri, es. 35,4");
        fn="gest_mezzo_pieno"; a._litri=li; a._pagamento=scelto("mz-pag");
      }else{
        fn="gest_mezzo_intervento"; a._tipo=scelto("mz-tipo"); a._cosa=val("mz-cosa")||null;
        if(!a._tipo)return errore("Scegli: meccanico, gommista o pulizia");
      }
    }else{
      var k2=leggiKm(val("mz-km2")), da=val("mz-da"), al=val("mz-a");
      if(k2.errore)return errore("Scrivi solo il numero dei km, es. 177.151");
      if(!da||!al)return errore("Scrivi a che ora sei partito e a che ora sei tornato");
      var d1=new Date(val("mz-gg")+"T"+da), d2=new Date(val("mz-gg")+"T"+al);
      if(d2<=d1)return errore("L'ora del ritorno viene prima della partenza");
      if(d2>new Date(Date.now()+300000))return errore("L'ora del ritorno non è ancora arrivata");
      if(kmv!=null&&k2.n!=null&&k2.n<kmv)return errore("I km d'arrivo sono meno di quelli della partenza");
      fn="gest_mezzo_giro"; a._mezzo=m.id; a._dal=d1.toISOString(); a._al=d2.toISOString(); a._km1=kmv; a._km2=k2.vuoto?null:k2.n;
      a._lavoro=val("mz-lav")||null; a._motivo=val("mz-mot")||null; a._pulito=el("mz-pulito").checked;
    }
    /* km molto piu' avanti: quasi sempre uno zero di troppo, e dopo resta sul mezzo */
    var kmU=a._km2!=null?a._km2:kmv, base=t==="riporto"&&m.aperta.km_uscita!=null?+m.aperta.km_uscita:m.km;
    if(!si&&kmU!=null&&base!=null&&+base>0&&kmU-base>3000&&typeof window.tiChiedi==="function"){
      if(!(await window.tiChiedi("Hai scritto "+punti(kmU)+" km. L'ultima volta erano "+punti(base)+".",{titolo:"I km sono giusti?",si:"Sì, sono giusti",no:"No, li correggo"})))return;
    }
    if(!si&&(t==="prendo"||t==="riporto"))return resoconto(m,kmv);
    occ=true;
    var bt=document.querySelector('#op-p-mezzi [data-mz="'+(si?"conf":"ok")+'"]'); if(bt){bt.disabled=true;bt.textContent="Un attimo…";}
    var libera=function(){occ=false; if(bt){bt.disabled=false;bt.textContent=bt.dataset.testo;}};
    try{
      var F=await caricaFoto(m.id); if(unaFoto)a._foto=F[0]||null; else if(F.length)a._foto=F;
    }catch(x){ libera(); errore(x&&x.message||RETE); return; }
    var r=null; try{ r=await sb.rpc(fn,a); }catch(_){}
    var d=r&&!r.error&&r.data; if(!d){ libera(); errore(RETE); return; }
    if(!d.ok){
      libera();
      errore({gia_fuori:"Questo mezzo l'ha appena preso "+(d.chi||"un collega")+".",
        km_bassi:"Sono meno dei km alla partenza ("+punti(d.km_uscita||0)+").",
        permesso:"Il tuo capo non ti ha dato il permesso «Mezzi».",non_tua:"Questo mezzo non risulta preso da te.",
        non_aperta:"Il rientro era già registrato.",a_noleggio:"Questo mezzo è fuori a noleggio.",mezzo:"Questo mezzo non c'è più.",
        sovrapposto:"In quelle ore il mezzo risulta già fuori: controlla gli orari.",orari:"Controlla il giorno e gli orari.",
        importo:"Controlla l'importo.",litri:"Controlla i litri."}[d.errore]||"Non è andato: riprova.");
      return;
    }
    var kf=d.km_fatti!=null?": "+punti(d.km_fatti)+" km fatti":"";
    var fatto={prendo:"Preso ✔ Adesso "+(m.nome||"il mezzo")+" ce l'hai tu",riporto:"Riportato ✔"+kf,pieno:"Benzina segnata ✔",spesa:(TIPI[a._tipo]||"Spesa")+": segnato ✔",giro:"Giro salvato ✔"+kf}[t];
    await carica().catch(function(){}); occ=false;
    if(t==="pieno"||t==="spesa")apriScheda(m.id,fatto); else { V={t:"lista"}; disegna(fatto); window.scrollTo(0,0); }
  }
  function indietro(){ if(chiudiReso())return; if(V.da==="scheda")apriScheda(V.id); else { V={t:"lista"}; disegna(); window.scrollTo(0,0); } }

  window.opRenderMezzi=async function(){
    var b=box(); if(!b)return;
    V={t:"lista"};
    if(!MZ.length)b.innerHTML='<div class="op-h">Mezzi</div><div class="op-sub">Sto caricando…</div>'; else disegna();
    var l=null; try{ l=await carica(); }catch(_){}
    if(V.t!=="lista")return;   /* intanto ha aperto un modulo: non glielo si toglie da sotto */
    if(l===null){b.innerHTML='<div class="op-h">Mezzi</div><div class="op-sub">Non riesco a leggere i mezzi: controlla la connessione.</div>';return;}
    disegna();
  };
  /* 23 dic 2026 — un modulo o una scheda aperti (js/op-indietro.js, freccia del telefono) */
  window.opMezziDentro=function(){ var b=box(); return !!b&&V.t!=="lista"&&!b.classList.contains("hidden")&&document.body.classList.contains("oh-sez-mezzi"); };
  window.opMezziQuanti=function(){ return MZ.length; };   /* js/op-casa.js, pulsante «Benzina e km» */

  document.addEventListener("click",function(ev){
    if(!ev.target.closest)return;
    /* la freccia «indietro» in alto: da un modulo o da una scheda torna ai mezzi, non alla casa */
    if(ev.target.closest("#oh-back")&&V.t!=="lista"&&box()&&typeof opScheda!=="undefined"&&opScheda==="mezzi"&&document.body.classList.contains("oh-sez")&&!document.body.classList.contains("oh-sez-giornate")){
      ev.preventDefault(); ev.stopImmediatePropagation(); if(!occ)indietro(); return;
    }
    var b=box(); if(!b||!b.contains(ev.target))return;
    var sc=ev.target.closest(".mz-tipi button");
    if(sc){ [].forEach.call(sc.parentNode.children,function(x){x.classList.toggle("on",x===sc);x.setAttribute("aria-pressed",x===sc?"true":"false");}); var er=el("mz-err"); if(er)er.textContent=""; return; }
    var t=ev.target.closest("[data-mz]"); if(!t||occ)return;
    var a=t.getAttribute("data-mz"), id=t.getAttribute("data-id");
    if(a==="scheda")apriScheda(id);
    else if(a==="annulla")indietro();
    else if(a==="ok")conferma();
    else if(a==="conf")conferma(true);
    else if(a==="correggi")chiudiReso();
    else if(a==="prenota")apriPren(id);
    else if(a==="qr")apriQr(id);
    else if(a==="mese"){ var q=new Date(CAL.y,CAL.m+(+t.dataset.n),1); CAL={y:q.getFullYear(),m:q.getMonth(),g:null}; disegnaPren(); }
    else if(a==="giorno"){ CAL.g=t.dataset.g; disegnaPren(); var pb=el("mz-pda"); if(pb)try{pb.closest(".op-fblocco").scrollIntoView({block:"center"});}catch(_){} }
    else if(a==="pren-ok")salvaPren();
    else if(a==="via-pren")viaPren(id);
    else if(a==="foto"){ var f=el("mz-file"); if(f)f.click(); }
    else if(a==="via-foto"){ var x=FOTO.splice(+t.dataset.i,1)[0]; if(x)URL.revokeObjectURL(x.url); fotoDisegna(); }
    else { V={t:a,id:id,da:V.t}; modulo(); }
  },true);

  /* la scheda nasce quando si sa chi e' (MIO.impresaId) e solo se ha il permesso */
  var giri=0;
  async function accendi(){
    if(typeof MIO==="undefined"||!MIO.impresaId||!window.sb&&typeof sb==="undefined"){ if(++giri<120)setTimeout(accendi,500); return; }
    if(typeof puo==="function"&&!puo("mezzi"))return;
    if(studio())return;   /* lo studio non ha i mezzi (voce nascosta) */
    if(box())return;
    var tabs=el("op-tabs"), pl=el("op-p-lavori"); if(!tabs||!pl)return;
    stile();
    var b=document.createElement("button"); b.type="button"; b.dataset.s="mezzi"; b.textContent="Mezzi";
    var primo=tabs.querySelector('[data-s="lavori"]');
    if(primo&&primo.nextSibling)tabs.insertBefore(b,primo.nextSibling); else tabs.appendChild(b);
    b.onclick=function(){ if(typeof opVaiScheda==="function")opVaiScheda("mezzi"); };
    var p=document.createElement("div"); p.id="op-p-mezzi"; p.className="hidden";
    pl.parentNode.insertBefore(p,pl.nextSibling);
    window.dispatchEvent(new Event("op-mezzi-pronti"));   /* js/op-casa.js ridisegna i riquadri */
    try{ await carica(); }catch(_){}
    if(p.classList.contains("hidden"))disegna();
    /* 24 dic 2026 — aperto dal codice QR: dritto alla scheda di quel mezzo, quando la casa e' pronta */
    var qm=(location.search.match(/[?&]mezzo=([\w-]+)/)||[])[1];
    if(qm&&trova(qm)){ (function vai(n){
      if(document.body.classList.contains("oh-on")&&window.opCasaApri){ window.opCasaApri("mezzi"); setTimeout(function(){apriScheda(qm);},50); }
      else if(n<60)setTimeout(function(){vai(n+1);},300);
    })(0); return; }
    /* se ce l'ha lui, la scheda si apre da sola: e' la cosa da fare */
    if(MZ.some(function(m){return m.aperta&&m.aperta.mia;})&&typeof opVaiScheda==="function"&&(typeof opScheda==="undefined"||opScheda==="lavori"))opVaiScheda("mezzi");
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",accendi); else accendi();
})();
