/* 11 ottobre 2026 — LE SCHEDE DELL'AGENDA: Lavori · Foto · Archivio
   Prima la prima schermata mischiava tutto: lavori di oggi, calendario, foto
   dentro ogni lavoro. Adesso ogni cosa ha la sua scheda e non si mischia.
   · Lavori   = quelli di adesso. ROSSO = da fare, VERDE = fatto (da poco).
   · Foto     = per cantiere, «Prima» (dal capo) e «Dopo» (le tue) separate.
   · Archivio = i lavori fatti da piu' di 7 giorni + il calendario di prima.
   ⚠️ Non tocca il database ne' i permessi: legge LAVORI (gia' caricato da
   loadLavori) e gest_foto. Il motore di prima (openLavoro, scriviLavoro,
   «Segna come fatto») resta quello. */
const OP_GIORNI_VERDE=7;
let opScheda="lavori";
const OP_MAPPA='<svg class="ti-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';

function opFatto(l){const v=(l.stato||"").toLowerCase();return v.includes("fatt")||v.includes("complet");}
/* un lavoro fatto resta in «Lavori» per 7 giorni (cosi' vedi il verde), poi va in Archivio */
function opVecchio(l){
  if(!opFatto(l))return false;
  const d=l.data_fatto||l.data_prevista;
  if(!d)return true;
  const lim=new Date();lim.setDate(lim.getDate()-OP_GIORNI_VERDE);
  return d<ymd(lim);
}
/* il titolo e' il cliente; se non c'e', l'indirizzo; se manca anche quello, l'inizio della descrizione */
function opTitolo(l){
  const cl=CLIENTI[l.cliente_id];
  if(cl&&cl.nome)return cl.nome;
  if(l.dove)return l.dove;
  return l.descrizione?l.descrizione.slice(0,40):"Lavoro";
}
/* 19 nov 2026 (sì di Alex) — L'INDIRIZZO INTERO E «PORTAMI LÌ»
   Prima l'operaio riceveva mezzo indirizzo (solo la via del cliente, senza CAP
   e comune) e «Apri mappa» faceva vedere un punto, senza navigatore.
   Adesso: indirizzo intero (come la Mappa del gestionale), e se la Mappa ha
   gia' trovato il cantiere (gest_lavori.dove_lat/dove_lon/dove_geo) si va a
   QUEL punto. Se l'indirizzo e' cambiato dopo, il punto non vale e si usa il testo. */
function opIndCliente(cl){
  if(!cl)return "";
  const via=(cl.indirizzo||"").trim();
  const coda=[(cl.cap||"").trim(),(cl.citta||"").trim()].filter(Boolean).join(" ");
  const pr=(cl.prov||"").trim();
  if(!coda&&!pr)return via;
  return [via,coda+(pr?" ("+pr.toUpperCase()+")":"")].filter(Boolean).join(", ");
}
function opDove(l){const cl=CLIENTI[l.cliente_id];return (l.dove||"").trim()||opIndCliente(cl);}
function opPuntoOk(l){
  const n=s=>String(s||"").toLowerCase().replace(/\s+/g," ").trim();
  if(!(l&&l.dove_lat!=null&&l.dove_lon!=null&&!!l.dove_geo))return false;
  const g=n(l.dove_geo), d=n(opDove(l));
  /* 24 nov 2026 — cliente estero: il gestionale mette in coda il paese
     («…, Svizzera», paeseCoda) e qui no. Se il lavoro non ha un «Dove» suo,
     vale anche l'indirizzo del cliente seguito dal paese. */
  return g===d||(!(l.dove||"").trim()&&!!d&&g.indexOf(d+", ")===0&&g.slice(d.length+2).indexOf(",")<0);
}
function opSuIphone(){const s=navigator.userAgent||"";return /iPhone|iPad|iPod/i.test(s)||(/Macintosh/.test(s)&&navigator.maxTouchPoints>1);}
/* il punto di partenza lo mette il telefono, che sa dov'e' */
function opStradaUrl(l){
  const dove=opDove(l), ok=opPuntoOk(l);
  const dest=ok?(l.dove_lat+","+l.dove_lon):dove;
  if(opSuIphone())return "https://maps.apple.com/?daddr="+encodeURIComponent(dest)+"&dirflg=d";
  return "https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(dest);
}
function opKm(l){
  if(!opPuntoOk(l)||l.dove_km==null)return "";
  const k=+l.dove_km;
  return (k<10?String(Math.round(k*10)/10).replace(".",","):Math.round(k))+" km dall'ufficio";
}
function opMappaUrl(dove){return "https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(dove);}

function opCard(l,conFoto){
  const fatto=opFatto(l), dove=opDove(l);
  const n=(conFoto&&conFoto[l.id])||0;
  const cosa=l.descrizione?`<div class="op-cosa">${esc(l.descrizione.length>140?l.descrizione.slice(0,140)+"…":l.descrizione)}</div>`:"";
  return `<div class="op-card ${fatto?"v":"r"}" data-id="${l.id}">
    <div class="op-t">${esc(opTitolo(l))}</div>
    ${dove&&opTitolo(l)!==dove?`<div class="op-dove">${esc(dove)}${opKm(l)?` <span class="op-km">· ${opKm(l)}</span>`:""}</div>`:(opKm(l)?`<div class="op-dove"><span class="op-km">${opKm(l)}</span></div>`:"")}
    ${cosa}
    <span class="op-st ${fatto?"g":"r"}">${fatto?"FATTO":"DA FARE"}</span>
    <div class="op-btns">
      ${dove?`<a class="op-b p" href="${esc(opStradaUrl(l))}" target="_blank" rel="noopener" data-mappa="1">${OP_MAPPA} Portami lì</a>`:""}
      ${n?`<button type="button" class="op-b" data-foto="${l.id}">Foto (${n})</button>`:""}
      <button type="button" class="op-b op-apri">Apri il lavoro ›</button>
    </div></div>`;
}
function opLegaCard(box){
  box.querySelectorAll(".op-card").forEach(c=>c.onclick=e=>{
    if(e.target.closest("[data-mappa]"))return;
    const f=e.target.closest("[data-foto]");
    if(f){opVaiScheda("foto");return;}
    openLavoro(c.dataset.id);
  });
}

async function opConta(){
  const ids=(LAVORI||[]).map(l=>l.id);
  if(!ids.length)return {};
  const {data}=await sb.from("gest_foto").select("lavoro_id").in("lavoro_id",ids).is("eliminato_il",null).in("tipo",["da_fare","fatto","lavoro"]);
  const m={};(data||[]).forEach(f=>{m[f.lavoro_id]=(m[f.lavoro_id]||0)+1;});
  return m;
}

function opVaiScheda(s){
  opScheda=s;
  document.querySelectorAll("#op-tabs [data-s]").forEach(b=>b.classList.toggle("on",b.dataset.s===s));
  ["lavori","mezzi","foto","preventivi","chat","archivio"].forEach(k=>{const p=document.getElementById("op-p-"+k);if(p)p.classList.toggle("hidden",k!==s);});
  if(s==="foto")opRenderFoto();
  if(s==="mezzi"&&window.opRenderMezzi)opRenderMezzi();
  if(s==="preventivi"&&window.opRenderPrev)opRenderPrev();
  if(s==="chat"&&window.opRenderChat)opRenderChat();
  if(s==="archivio"){renderCal();renderDay();opRenderArchivio();}
}

let _opGiro=0;
async function opRender(){
  const giro=++_opGiro;   /* 22 dic 2026: un giro vecchio, finito tardi, rimetteva l'elenco di prima */
  const box=document.getElementById("op-lista");if(!box)return;
  const vivi=(LAVORI||[]).filter(l=>!opVecchio(l));
  /* rossi in cima, poi verdi; dentro ogni gruppo per data */
  vivi.sort((a,b)=>(opFatto(a)-opFatto(b))||String(a.data_prevista||"").localeCompare(String(b.data_prevista||"")));
  const nRossi=vivi.filter(l=>!opFatto(l)).length;
  const sub=document.getElementById("op-sub");
  if(sub)sub.textContent=vivi.length?(nRossi?(nRossi+(nRossi===1?" lavoro da fare":" lavori da fare")):"Tutto fatto"):"";
  box.innerHTML=vivi.length?vivi.map(l=>opCard(l,null)).join("")+opBtnNuovo():'<div class="empty-state">'+(MIO.lavoriKo?"Manca la rete: non riesco a leggere i lavori.":etic("Il capo non ti ha ancora dato lavori: quando lo fa, li trovi qui."))+'</div>'+opBtnNuovo();
  opLegaCard(box);
  try{
    const m=await opConta();
    if(giro!==_opGiro)return;
    box.innerHTML=vivi.length?vivi.map(l=>opCard(l,m)).join("")+opBtnNuovo():box.innerHTML;
    opLegaCard(box);
  }catch(_){}
  const arc=document.getElementById("op-n-arch");
  if(arc){const n=(LAVORI||[]).filter(opVecchio).length;arc.textContent=n?"("+n+")":"";}
  if(opScheda==="foto")opRenderFoto();
  if(opScheda==="preventivi"&&window.opRenderPrev)opRenderPrev();
  else if(window.opPrevConta)opPrevConta();
  if(window.opChatBadge)opChatBadge();
}

async function opRenderFoto(){
  const box=document.getElementById("op-foto-lista");if(!box)return;
  const vivi=(LAVORI||[]).filter(l=>!opVecchio(l));
  if(!vivi.length&&!(window.opBozze&&(await window.opBozze.lista()).length)){box.innerHTML='<div class="empty-state">'+etic("Il capo non ti ha ancora dato lavori: le foto si fanno dentro un lavoro.")+'</div>'+opBtnNuovo();return;}
  /* 28 nov 2026 — una foto va sempre su un lavoro: prima si sceglie quale */
  const testa=!puo("foto")?'':'<button type="button" class="op-b p" id="op-foto-nuova" style="width:100%;font-size:18px;padding:14px;margin-bottom:14px">📷 Fai una foto</button><div id="op-foto-scegli" class="hidden"></div>';
  box.innerHTML=testa+'<div class="empty-state">Carico le foto…</div>';
  const legaTesta=()=>{
    const b=document.getElementById("op-foto-nuova"), sc=document.getElementById("op-foto-scegli");
    if(!b||!sc)return;
    b.onclick=async()=>{
      /* 28 nov 2026 — dove la salvo? i lavori, le giornate salvate sul
         telefono e un posto nuovo: la foto non resta mai senza casa */
      const bz=window.opBozze?await window.opBozze.lista():[];
      if(vivi.length===1&&!bz.length){opApriFoto(vivi[0].id);return;}
      sc.classList.toggle("hidden");
      const sub=l=>(l.descrizione&&l.descrizione!==opTitolo(l)?l.descrizione.slice(0,70):(opDove(l)!==opTitolo(l)?opDove(l):""));
      const btn=(attr,t,s2)=>`<button type="button" class="op-b" ${attr} style="width:100%;margin-bottom:8px;text-align:left;font-size:17px;padding:14px">${esc(t)}${s2?`<br><span style="font-weight:500;color:#475569">${esc(s2)}</span>`:""}</button>`;
      sc.innerHTML='<div class="op-flab" style="font-size:18px;margin-bottom:8px">Dove la salvo?</div>'
        +(vivi.length?'<div class="op-flab" style="margin:6px 0">'+etic("I tuoi lavori")+'</div>'+vivi.map(l=>btn(`data-fl="${l.id}"`,opTitolo(l),sub(l))).join(""):"")
        +(bz.length?'<div class="op-flab" style="margin:10px 0 6px">Giornate salvate, da mandare</div>'+bz.map(z=>btn(`data-fz="${esc(z.id)}"`,(z.lavoroNome||z.dove||"Cantiere da scrivere"),(z.cosa||"").slice(0,70))).join(""):"")
        +btn('data-fn="1"',"📍 Un posto nuovo","Te l'ha detto il capo a voce");
      sc.querySelectorAll("[data-fl]").forEach(x=>x.onclick=()=>opApriFoto(x.dataset.fl));
      sc.querySelectorAll("[data-fz]").forEach(x=>x.onclick=()=>window.opBozze.apri(x.dataset.fz));
      sc.querySelectorAll("[data-fn]").forEach(x=>x.onclick=()=>window.opGiornataCompleta&&window.opGiornataCompleta(""));
    };
  };
  const ids=vivi.map(l=>l.id);
  const {data}=await sb.from("gest_foto").select("lavoro_id,tipo,storage_path").in("lavoro_id",ids).is("eliminato_il",null).in("tipo",["da_fare","fatto","lavoro"]).order("created_at",{ascending:false});
  const per={};(data||[]).forEach(f=>{(per[f.lavoro_id]=per[f.lavoro_id]||[]).push(f);});
  const conFoto=vivi.filter(l=>per[l.id]);
  if(!conFoto.length){box.innerHTML=testa+'<div class="empty-state">Ancora nessuna foto.</div>';legaTesta();return;}
  const paths=[...new Set((data||[]).map(f=>f.storage_path))];
  const {data:urls}=await sb.storage.from("gestionale-foto").createSignedUrls(paths,3600);
  const mappa={};(urls||[]).forEach(u=>{if(u&&u.path&&u.signedUrl)mappa[u.path]=u.signedUrl;});
  const grid=arr=>arr.length?'<div class="foto-grid">'+arr.map(f=>mappa[f.storage_path]?`<img src="${mappa[f.storage_path]}" alt="">`:"").join("")+'</div>':'<div class="op-nofoto">Nessuna</div>';
  box.innerHTML=testa+conFoto.map(l=>{
    const prima=per[l.id].filter(f=>f.tipo==="da_fare"), corso=per[l.id].filter(f=>f.tipo==="lavoro"), fin=per[l.id].filter(f=>f.tipo==="fatto");
    return `<div class="op-fblocco"><div class="op-t">${esc(opTitolo(l))}</div>
      <div class="op-flab">Dal capo</div>${grid(prima)}
      <div class="op-flab">Lavori in corso</div>${grid(corso)}
      <div class="op-flab">Lavoro finito</div>${grid(fin)}
      <button type="button" class="op-b" data-apri="${l.id}" style="margin-top:10px;width:100%">Apri il lavoro</button></div>`;
  }).join("");
  legaTesta();
  box.querySelectorAll("[data-apri]").forEach(b=>b.onclick=()=>openLavoro(b.dataset.apri));
}
/* 28 nov 2026 — il capo l'ha detto a voce: l'operaio scrive lui il posto,
   con foto e spese, dentro «La giornata completa» */
function opBtnNuovo(){
  return '<button type="button" class="op-b p" onclick="opGiornataCompleta&&opGiornataCompleta(\'\')" style="width:100%;font-size:18px;padding:14px;margin-top:12px">📍 '+etic("Lavoro in un posto nuovo")+'</button><div class="op-sub" style="margin-top:6px">'+etic("Te l'ha detto il capo a voce? Scrivi dove, cosa hai fatto, foto e spese: lo mandi al capo.")+'</div>';
}
/* apre il lavoro e scende alle foto */
function opApriFoto(id){
  openLavoro(id);
  setTimeout(()=>{const p=document.getElementById("lv-foto-corso")||document.getElementById("lv-foto");if(p)p.closest(".panel").scrollIntoView({behavior:"smooth",block:"start"});},400);
}

function opRenderArchivio(){
  const box=document.getElementById("op-arch-lista");if(!box)return;
  const v=(LAVORI||[]).filter(opVecchio).sort((a,b)=>String(b.data_fatto||b.data_prevista||"").localeCompare(String(a.data_fatto||a.data_prevista||"")));
  box.innerHTML=v.length?v.map(l=>opCard(l,null)).join(""):'<div class="empty-state">Nessun lavoro vecchio.</div>';
  opLegaCard(box);
}

document.querySelectorAll("#op-tabs [data-s]").forEach(b=>b.onclick=()=>opVaiScheda(b.dataset.s));
window.opRender=opRender;
