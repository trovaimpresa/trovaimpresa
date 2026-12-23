/* ============================================================
   CANTIERE — i lavori da fare che il capo manda alla squadra
   23 dic 2026, idea di Alex, foto approvate. Linguetta «Cantiere» dentro
   Lavori (js/gest-studio-unite.js); allo studio si chiama «Da fare».
   Tabella gest_compiti: tanti lavori da fare dentro un lavoro (= cantiere),
   ognuno con giorno, persone e foto sue (gest_foto.compito_id).
   L'operaio li legge e segna iniziato/finito in js/op-cantiere.js.
     Oggi   = quelli di oggi + quelli rimasti indietro + i finiti di oggi
     Domani = chi va dove domani (la sera alle 19 arriva l'avviso alla squadra:
              netlify/functions/avviso-domani.js)
   ⛔ Un lavoro dato alla vecchia maniera (gest_lavori.operatore_id) senza
      lavori da fare dentro si vede anche qui, e «Apri» apre il lavoro.
   Nomi: tutto comincia con «cantr».
   Sql: sql/2026-12-23-cantiere-lavori-da-fare.sql
   ============================================================ */
let cantrManca={}; let cantrCache=[], cantrLav=[], cantrFoto={}, cantrNomi={}, cantrApp={}, cantrVista="oggi", cantrMostra=60, cantrF=null, cantrGiro=0;

function _cantrPro(){ return typeof ruoloUtente!=="undefined"&&ruoloUtente==="professionista"; }
function _cantrG(n){ return _giorniDopo(todayStr(),n); }
function _cantrGiornoDi(t){ const d=new Date(t); return isNaN(d)?"":d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
function _cantrData(s){ const d=new Date(String(s).slice(0,10)+"T12:00:00"); return isNaN(d)?"":d.toLocaleDateString("it-IT",{weekday:"long",day:"numeric",month:"long"}); }
function _cantrQuando(s){ return s===_cantrG(0)?"oggi":s===_cantrG(1)?"domani":s===_cantrG(-1)?"ieri":_cantrData(s); }
function _cantrOra(t){ const d=new Date(t); if(!t||isNaN(d))return ""; return _cantrGiornoDi(t)===_cantrG(0)?d.getHours()+":"+String(d.getMinutes()).padStart(2,"0"):_cantrQuando(_cantrGiornoDi(t)); }
/* il titolo e' la prima frase (uguale in js/op-cantiere.js) */
function _cantrTit(t){
  const r=String(t||"").trim().split(/\n/)[0].trim(), p=r.match(/^(.{4,80}?)[.;:!?](\s|$)/), x=p?p[1]:r;
  return x.length>80?x.slice(0,78).trim()+"…":x;
}
function _cantrErr(e){ const m=String((e&&e.message)||"riprova"); return typeof traduciErrore==="function"?traduciErrore(m):m; }

async function renderCantiere(){
  const box=$("#cantr-list"); if(!box)return;
  if(!cur||!sb||!sbUid){box.innerHTML="";return;}
  const giro=++cantrGiro;
  if(_cantrPro()){const b=document.querySelector('#cantiere [data-action="new-cantr"]');if(b)b.textContent="+ Cosa da fare";}
  const R=await Promise.all([
    sb.from("gest_compiti").select("*").eq("user_id",sbUid).order("created_at",{ascending:false}).limit(1000),
    sb.from("gest_lavori").select("id,descrizione,dove,stato,data_prevista,data_fatto,cliente_id,operatore_id,created_at").eq("user_id",sbUid).eq("mestiere_id",curMestiere()).order("created_at",{ascending:false}),
    sb.from("gest_operatori").select("id,nome").eq("user_id",sbUid).order("nome"),
    sb.from("gest_membri").select("operatore_id,stato").eq("impresa_id",sbUid),
    sb.from("gest_foto").select("id,compito_id").eq("user_id",sbUid).not("compito_id","is",null).limit(5000),
    typeof nlvDelGiorno==="function"?nlvDelGiorno(_cantrG(1)):{}   /* chi domani non lavora (js/gest-non-lavoro.js) */
  ]);
  if(giro!==cantrGiro)return;
  if(letturaKo(R[0],R[1],R[2])){listaNonLetta(box,"i lavori da fare","cantiere","#cantr-viste");return;}
  cantrLav=R[1].data||[];
  const qui={}; cantrLav.forEach(l=>{qui[l.id]=l;});
  cantrCache=(R[0].data||[]).filter(c=>qui[c.lavoro_id]);
  cantrNomi={}; (R[2].data||[]).forEach(o=>{cantrNomi[o.id]=o.nome||"Senza nome";});
  cantrApp={}; ((R[3]&&R[3].data)||[]).forEach(m=>{if(m.stato==="attivo"&&m.operatore_id)cantrApp[m.operatore_id]=1;});
  cantrFoto={}; ((R[4]&&R[4].data)||[]).forEach(f=>{cantrFoto[f.compito_id]=(cantrFoto[f.compito_id]||0)+1;});
  cantrManca=R[5]||{};
  cantrDisegna();
}

/* le righe: lavori da fare + lavori dati alla vecchia maniera */
function cantrRighe(){
  const con={}, L={}; cantrLav.forEach(l=>{L[l.id]=l;});
  const R=cantrCache.map(c=>{con[c.lavoro_id]=1;return {id:c.id,lav:L[c.lavoro_id],testo:c.testo,giorno:c.giorno,stato:c.stato,inizio:c.iniziato_il,fine:c.finito_il,persone:c.persone||[],foto:cantrFoto[c.id]||0,nato:c.created_at};});
  cantrLav.forEach(l=>{
    if(con[l.id]||!l.operatore_id)return;
    const f=l.stato==="fatto";
    R.push({vecchio:1,id:l.id,lav:l,testo:l.descrizione||"Lavoro",giorno:l.data_prevista||"",stato:f?"finito":l.stato==="in_corso"?"iniziato":"da_fare",inizio:null,fine:null,fineG:f?(l.data_fatto||l.data_prevista||""):"",persone:[l.operatore_id],foto:0,nato:l.created_at||""});
  });
  return R;
}
function cantrDel(r,v){
  const oggi=_cantrG(0);
  if(v==="tutti")return true;
  if(v==="domani")return r.stato!=="finito"&&r.giorno===_cantrG(1);
  if(r.stato==="finito")return (r.vecchio?r.fineG:_cantrGiornoDi(r.fine)||r.giorno)===oggi;
  return !r.giorno||r.giorno<=oggi||r.stato==="iniziato";
}
function cantrStato(r){
  const h=r.stato==="finito"?_cantrOra(r.fine):r.stato==="iniziato"?_cantrOra(r.inizio):"";
  return r.stato==="finito"?'<span class="cc-st g">Finito'+(h?" "+esc(h):"")+'</span>':r.stato==="iniziato"?'<span class="cc-st b">Iniziato'+(h?" "+esc(h):"")+'</span>':'<span class="cc-st r">Da fare</span>';
}
function _cantrCli(l){ try{const c=(typeof cliCache!=="undefined"?cliCache:[]).find(x=>String(x.id)===String(l.cliente_id));return c||null;}catch(e){return null;} }
function _cantrDove(l){ if((l.dove||"").trim())return l.dove.trim(); const c=_cantrCli(l); try{return c&&typeof cliIndirizzo==="function"?cliIndirizzo(c).trim():"";}catch(e){return "";} }
function _cantrNomeLav(l){ return (l&&(l.descrizione||(_cantrCli(l)||{}).nome||l.dove))||(_cantrPro()?"Pratica":"Cantiere"); }

function cantrDisegna(){
  const box=$("#cantr-list"), vs=$("#cantr-viste"); if(!box)return;
  const T=cantrRighe();
  if(!T.length){
    if(vs)vs.innerHTML="";
    box.innerHTML=tabVuoto(_cantrPro()?"Da fare":"Cantiere",_cantrPro()?"Scrivi cosa c'è da fare e a chi tocca: arriva sul telefono del collaboratore.":"Scrivi cosa c'è da fare e chi ci va: arriva sul telefono dell'operaio.",
      _SVGV+'<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',{t:_cantrPro()?"+ Cosa da fare":"+ Lavoro da fare",a:"new-cantr"});
    tabBottoneTesta(box,false); return;
  }
  tabBottoneTesta(box,true);
  const conta=v=>T.filter(r=>cantrDel(r,v)).length;
  if(vs)vs.innerHTML=[["oggi","Oggi"],["domani","Domani"],["tutti","Tutti"]].map(x=>'<button class="vista'+(cantrVista===x[0]?" on":"")+'" data-action="vista-cantr" data-v="'+x[0]+'">'+x[1]+'<span class="v-cnt">'+conta(x[0])+'</span></button>').join("");
  const P={iniziato:0,da_fare:1,finito:2};
  let R=T.filter(r=>cantrDel(r,cantrVista));
  R.sort(cantrVista==="tutti"?(a,b)=>String(b.nato).localeCompare(String(a.nato)):(a,b)=>(P[a.stato]-P[b.stato])||String(b.nato).localeCompare(String(a.nato)));
  const altre=cantrVista==="tutti"?Math.max(0,R.length-cantrMostra):0; if(altre)R=R.slice(0,cantrMostra);
  let h="";
  if(cantrVista==="domani"){
    /* chi non ha niente per domani: solo chi usa l'app, o chi un lavoro l'ha gia' avuto */
    const occ={}; R.forEach(r=>r.persone.forEach(p=>{occ[p]=1;}));
    const noti={}; T.forEach(r=>r.persone.forEach(p=>{noti[p]=1;}));
    const liberi=Object.keys(cantrNomi).filter(p=>!occ[p]&&(cantrApp[p]||noti[p])&&!(cantrManca[p]&&!cantrManca[p].mezza)).map(p=>cantrNomi[p]);
    const via=Object.keys(cantrManca).filter(p=>cantrNomi[p]).map(p=>cantrNomi[p]+" ("+cantrManca[p].cosa+")");
    if(via.length)h+='<div class="cc-lib"><b>Non '+(via.length>1?"lavorano":"lavora")+' domani:</b> '+esc(via.join(", "))+'</div>';
    if(liberi.length)h+='<div class="cc-lib"><b>Senza lavoro domani:</b> '+esc(liberi.join(", "))+'</div>';
  }
  const G=new Map(); R.forEach(r=>{if(!G.has(r.lav.id))G.set(r.lav.id,[]);G.get(r.lav.id).push(r);});
  h+=[...G.values()].map(g=>{
    const l=g[0].lav, c=_cantrCli(l), dv=_cantrDove(l), nome=g[0].vecchio?((c&&c.nome)||dv||_cantrNomeLav(l)):_cantrNomeLav(l), sotto=[c&&c.nome!==nome?c.nome:"",dv!==nome?dv:""].filter(Boolean).join(" · ");
    return '<div class="cc"><div class="cc-n">'+esc(nome)+'</div>'+(sotto?'<div class="cc-d">'+esc(sotto)+'</div>':"")
      +g.map(r=>{
        const chi=r.persone.map(p=>cantrNomi[p]).filter(Boolean).join(", "), gg=r.stato!=="finito"&&r.giorno&&(cantrVista==="tutti"||(cantrVista==="oggi"&&r.giorno!==_cantrG(0)))?((r.giorno<_cantrG(0)?"da ":"")+_cantrQuando(r.giorno)):"";
        return '<div class="cc-r"><div class="cc-t">'+esc(_cantrTit(r.testo))+(gg?'<small>'+esc(gg.charAt(0).toUpperCase()+gg.slice(1))+'</small>':"")+'</div><div class="cc-chi'+(chi?"":" no")+'">'+esc(chi||"Nessuno")+'</div>'+cantrStato(r)
          +'<span class="cc-nf">'+(r.foto?"Foto "+r.foto:"")+'</span><button type="button" class="btn btn-sm ja" data-action="'+(r.vecchio?"edit-job":"apri-cantr")+'" data-id="'+esc(r.id)+'">Apri</button></div>';
      }).join("")+'</div>';
  }).join("");
  if(!R.length)h+='<div class="lav-vuoto"><h3>'+(cantrVista==="domani"?"Per domani ancora niente":"Per oggi niente")+'</h3></div>';
  if(altre)h+='<button type="button" class="btn" data-action="altre-cantr">Mostra altri '+Math.min(60,altre)+'</button>';
  box.style.display="block"; box.innerHTML=h;
}

/* ---- la finestra: nuovo e modifica ---- */
function cantrForm(c){
  const pro=_cantrPro(), nuovo=!c, oggi=_cantrG(0);
  cantrPulisci();
  cantrF={id:c?c.id:null,giorno:c?c.giorno:(cantrVista==="domani"?_cantrG(1):oggi),altro:false,persone:c?(c.persone||[]).filter(p=>cantrNomi[p]):[],stato:c?c.stato:"da_fare",nuove:[],foto:null,lavNuovo:false};
  if(!nuovo&&cantrF.giorno!==oggi&&cantrF.giorno!==_cantrG(1))cantrF.altro=true;
  const cant=cantrLav.filter(l=>l.stato!=="fatto"||(c&&l.id===c.lavoro_id));
  /* senza scelta: l'ultimo cantiere a cui si e' mandato qualcosa */
  const scelto=c?c.lavoro_id:((cantrCache.find(x=>cant.some(l=>l.id===x.lavoro_id))||{}).lavoro_id||(cant.length===1?cant[0].id:""));
  const chi=Object.keys(cantrNomi);
  const inizio=c&&c.iniziato_il?[cantrNomi[c.iniziato_da]||"",_cantrOra(c.iniziato_il)].filter(Boolean).join(", "):"", fine=c&&c.finito_il?[cantrNomi[c.finito_da]||"",_cantrOra(c.finito_il)].filter(Boolean).join(", "):"";
  const sin='<div class="sh-b"><div class="sh-tit">'+(pro?"Cosa c'è da fare":"Il lavoro")+'</div>'
    +'<div class="field"><label>'+(pro?"Pratica":"Cantiere")+'</label><select id="cantr-lav"><option value="">— scegli —</option>'
    +cant.map(l=>'<option value="'+esc(l.id)+'"'+(l.id===scelto?" selected":"")+'>'+esc([_cantrNomeLav(l),_cantrDove(l)].filter(Boolean).join(" · ").slice(0,110))+'</option>').join("")
    +(pro?"":'<option value="nuovo">+ Cantiere nuovo</option>')+'</select></div>'
    +'<div id="cantr-nuovo" hidden><div class="field"><label>Nome del cantiere</label><input id="cantr-nome" placeholder="Es. Casa Rossi"></div><div class="field"><label>Dove</label><input id="cantr-dove" placeholder="Es. Via Roma 12, Rieti"></div></div>'
    +'<div class="field"><label>Cosa c\'è da fare</label><textarea id="cantr-testo" style="min-height:150px" maxlength="4000" placeholder="'+(pro?"Es. Portare la CILA in Comune":"Es. Fugare le piastrelle del bagno. Fuga grigio chiaro.")+'">'+esc(c?c.testo:"")+'</textarea></div></div>';
  const qc='<div class="sh-b"><div class="sh-tit">'+(pro?"Quando e chi lo fa":"Quando e chi")+'</div><div class="field"><label>Giorno</label><div class="cc-ch" id="cantr-giorni"></div></div>'
    +'<div class="field"><label>'+(pro?"Chi lo fa":"Chi ci va")+'</label>'+(chi.length?'<div class="cc-ch" id="cantr-chi"></div>':'<div class="sh-nota">'+(pro?"Non hai ancora collaboratori.":"Non hai ancora nessuno in squadra.")+'</div>')+'</div>'
    +(nuovo?"":'<div class="field"><label>A che punto è</label><div class="cc-ch" id="cantr-stati"></div></div>')+'</div>';
  const des=nuovo?qc+'<div class="sh-b"><div class="sh-tit">Foto</div><div class="cc-fg" id="cantr-f-da_fare"></div></div>'
    :'<div class="sh-b"><div class="sh-tit">Le tue foto</div><div class="cc-fg" id="cantr-f-da_fare"></div></div>'
     +'<div class="sh-b"><div class="sh-tit">Iniziato'+(inizio?" · "+esc(inizio):"")+'</div><div class="cc-fg" id="cantr-f-lavoro"></div></div>'
     +'<div class="sh-b"><div class="sh-tit">Finito'+(fine?" · "+esc(fine):"")+'</div><div class="cc-fg" id="cantr-f-fatto"></div></div>';
  openSheetGrande(nuovo?(pro?"Cosa da fare":"Lavoro da fare"):esc(_cantrTit(c.testo)),
    '<div class="sh-cols"><div class="sh-col">'+sin+(nuovo?"":qc)+'</div><div class="sh-col">'+des+'</div></div>',
    (nuovo?"":'<button class="btn b-cancel cantr-del" data-action="del-cantr" data-id="'+esc(c.id)+'">Elimina</button>')
    +'<button class="btn b-cancel" data-action="close">Annulla</button><button class="btn-primary b-save" data-action="save-cantr">'+(nuovo?"Manda":"Salva")+'</button>');
  const s=$("#cantr-lav"); if(s){s.addEventListener("change",cantrLavCambia);if(!cant.length&&!pro){s.value="nuovo";cantrLavCambia();}}
  cantrScelte(); cantrFotoDisegna();
  if(c)cantrFotoLeggi(c.id);
}
function cantrLavCambia(){ const s=$("#cantr-lav"), n=$("#cantr-nuovo"); if(n&&s)n.hidden=s.value!=="nuovo"; }
function cantrScelte(){
  const f=cantrF; if(!f)return;
  const b=(a,v,t,on)=>'<button type="button" data-action="'+a+'" data-v="'+esc(v)+'" class="'+(on?"on":"")+'" aria-pressed="'+!!on+'">'+t+'</button>';
  const g=$("#cantr-giorni");
  if(g)g.innerHTML=b("giorno-cantr",_cantrG(0),"Oggi",!f.altro&&f.giorno===_cantrG(0))+b("giorno-cantr",_cantrG(1),"Domani",!f.altro&&f.giorno===_cantrG(1))+b("giorno-cantr","altro","Altro giorno",f.altro)
    +(f.altro?'<input type="date" id="cantr-data" value="'+esc(f.giorno)+'">':"");
  const d=$("#cantr-data"); if(d)d.addEventListener("change",()=>{f.giorno=d.value;});
  const c=$("#cantr-chi"); if(c)c.innerHTML=Object.keys(cantrNomi).map(p=>b("chi-cantr",p,(f.persone.includes(p)?"✓ ":"")+esc(cantrNomi[p]),f.persone.includes(p))).join("");
  const s=$("#cantr-stati"); if(s)s.innerHTML=[["da_fare","Da fare"],["iniziato","Iniziato"],["finito","Finito"]].map(x=>b("stato-cantr",x[0],x[1],f.stato===x[0])).join("");
}

/* ---- le foto di QUESTO lavoro ---- */
function cantrPulisci(){ if(cantrF)cantrF.nuove.forEach(n=>{try{URL.revokeObjectURL(n.url);}catch(e){}}); cantrF=null; }
async function cantrFotoLeggi(id){
  const r=await sb.from("gest_foto").select("id,tipo,storage_path,operatore,created_at").eq("user_id",sbUid).eq("compito_id",id).order("created_at",{ascending:false});
  if(!cantrF||cantrF.id!==id)return;
  if(r.error){toast("Non riesco a leggere le foto: "+_cantrErr(r.error));return;}
  const L=r.data||[]; await galFirma("gestionale-foto",L,fotoCache);
  if(!cantrF||cantrF.id!==id)return;
  cantrF.foto=L; cantrFotoDisegna();
}
function cantrFotoDisegna(){
  const f=cantrF; if(!f)return;
  ["da_fare","lavoro","fatto"].forEach(t=>{
    const box=$("#cantr-f-"+t); if(!box)return;
    const L=(f.foto||[]).filter(x=>x.tipo===t);
    box.innerHTML=(t==="da_fare"?f.nuove.map((n,i)=>'<div class="cc-fo"><img src="'+esc(n.url)+'" alt=""><button type="button" class="cc-x" data-action="fotovia-cantr" data-i="'+i+'" aria-label="Togli la foto">×</button></div>').join(""):"")
      +L.map(x=>'<div class="cc-fo">'+(fotoCache[x.id]?'<img src="'+esc(fotoCache[x.id])+'" alt="" data-action="view-foto" data-id="'+esc(x.id)+'">':'<div class="cc-rotta">Foto</div>')+'<button type="button" class="cc-x" data-action="fotodel-cantr" data-id="'+esc(x.id)+'" aria-label="Elimina la foto">×</button></div>').join("")
      +(t==="da_fare"?'<button type="button" class="cc-piu" data-action="foto-cantr">+ Foto</button>':(!L.length?'<div class="cc-nof">'+(f.foto?"Nessuna foto":"")+'</div>':""));
  });
}
function cantrFotoScegli(){
  let i=document.getElementById("cantr-file");
  if(!i){i=document.createElement("input");i.type="file";i.id="cantr-file";i.accept="image/*";i.multiple=true;i.style.display="none";document.body.appendChild(i);
    i.addEventListener("change",()=>{if(!cantrF)return;[...(i.files||[])].forEach(x=>cantrF.nuove.push({file:x,url:URL.createObjectURL(x)}));cantrFotoDisegna();});}
  i.value=""; i.click();
}
async function cantrFotoElimina(id){
  if(!(await window.chiediVia("questa foto",true,"La riprendi dal Cestino quando vuoi.")))return;
  const x=await sb.from("gest_foto").delete().eq("id",id).eq("user_id",sbUid).select("id");
  if(x.error||!x.data||!x.data.length){toast("Foto non eliminata: "+_cantrErr(x.error));return;}
  if(cantrF&&cantrF.foto){cantrF.foto=cantrF.foto.filter(f=>f.id!==id);cantrFotoDisegna();}
  toast("Foto eliminata ✔"); rinfresca("cantiere","galleria");
}

async function cantrSalva(){
  const f=cantrF; if(!f||f.salvo)return;
  const s=$("#cantr-lav"), t=$("#cantr-testo"), testo=((t||{}).value||"").trim(), pro=_cantrPro();
  const nome=(($("#cantr-nome")||{}).value||"").trim();
  if(!s||!s.value){campoManca(s,pro?"Scegli la pratica.":"Scegli il cantiere.");return;}
  if(s.value==="nuovo"&&!nome){campoManca($("#cantr-nome"),"Scrivi il nome del cantiere.");return;}
  if(!testo){campoManca(t,"Scrivi cosa c'è da fare.");return;}
  if(!f.giorno){campoManca($("#cantr-data"),"Scegli il giorno.");return;}
  if(!f.persone.length&&Object.keys(cantrNomi).length&&!(await tiChiedi("Non hai scelto nessuno: non arriva a nessun telefono.",{si:"Salva lo stesso",no:"Scelgo chi"})))return;
  if(cantrF!==f||f.salvo)return;
  f.salvo=true;
  const btn=document.querySelector('[data-action="save-cantr"]'), bt=btn&&btn.textContent; if(btn){btn.disabled=true;btn.textContent="Un attimo…";}
  try{
    let lav=s.value;
    if(lav==="nuovo"){
      const n=await sb.from("gest_lavori").insert({user_id:sbUid,mestiere_id:curMestiere(),descrizione:nome,dove:(($("#cantr-dove")||{}).value||"").trim(),stato:"da_fare"}).select("id");
      if(n.error||!n.data||!n.data.length){toast("Non salvato: "+_cantrErr(n.error));return;}
      lav=n.data[0].id;
      /* se il passo dopo non va, riprovando non nasce un secondo cantiere uguale */
      const o=document.createElement("option");o.value=lav;o.textContent=nome;s.appendChild(o);s.value=lav;cantrLavCambia();
    }
    const adesso=new Date().toISOString(), v=f.id?cantrCache.find(c=>c.id===f.id):null;
    const riga={lavoro_id:lav,testo:testo,giorno:f.giorno,persone:f.persone};
    if(v&&f.stato!==v.stato){
      riga.stato=f.stato;
      if(f.stato==="da_fare")Object.assign(riga,{iniziato_il:null,iniziato_da:null,finito_il:null,finito_da:null});
      else if(f.stato==="iniziato")Object.assign(riga,{finito_il:null,finito_da:null},v.iniziato_il?{}:{iniziato_il:adesso,iniziato_da:null});
      else Object.assign(riga,{finito_il:adesso,finito_da:null});
    }
    /* suona solo se cambia qualcosa che l'operaio deve sapere */
    const cambiato=!v||v.lavoro_id!==lav||v.testo!==testo||v.giorno!==f.giorno||f.nuove.length||f.persone.some(p=>!(v.persone||[]).includes(p));
    if(cambiato)riga.modificato_il=adesso;
    const r=f.id?await sb.from("gest_compiti").update(riga).eq("id",f.id).eq("user_id",sbUid).select("id")
      :await sb.from("gest_compiti").insert(Object.assign({user_id:sbUid},riga)).select("id");
    if(r.error||!r.data||!r.data.length){toast("Non salvato: "+_cantrErr(r.error));return;}
    const id=f.id=r.data[0].id;
    let ko=0;
    for(const [i,n] of [...f.nuove].entries()){
      if(btn)btn.textContent="Foto "+(i+1)+" di "+f.nuove.length;
      const p=await preparaFileUpload(n.file); if(p.errore){ko++;continue;}
      const path=sbUid+"/"+lav+"/"+Date.now()+"_"+i+"_"+p.nome.replace(/[^a-zA-Z0-9._-]/g,"_");
      const u=await sb.storage.from("gestionale-foto").upload(path,p.file); if(u.error){ko++;continue;}
      const x=await sb.from("gest_foto").insert({user_id:sbUid,lavoro_id:lav,compito_id:id,tipo:"da_fare",operatore:"Capo",storage_path:path});
      if(x.error){await _fileOrfano("gestionale-foto",path);ko++;}
    }
    const senza=f.persone.filter(p=>!cantrApp[p]).map(p=>cantrNomi[p]);
    if(cambiato&&f.stato!=="finito"&&f.persone.length&&window.avvSquadra)window.avvSquadra.suona("compito",id);
    if(f.giorno===_cantrG(1))cantrVista="domani"; else if(f.giorno>_cantrG(1))cantrVista="tutti"; else if(!v)cantrVista="oggi";
    cantrPulisci(); closeSheet(); rinfresca("cantiere","lavori","galleria");
    toast((v?"Salvato ✔":f.persone.length?"Mandato ✔":"Salvato ✔")+(ko?" Ma "+(ko===1?"una foto non è salita":ko+" foto non sono salite")+": riaprilo e rimettile.":"")
      +(!v&&senza.length?" "+senza.join(", ")+(senza.length===1?" non ha":" non hanno")+" l'app: diglielo a voce.":""));
  }finally{ f.salvo=false; if(btn){btn.disabled=false;btn.textContent=bt;} }
}

async function cantrElimina(id){
  const c=cantrCache.find(x=>x.id===id); if(!c)return;
  if(!(await window.chiediVia("«"+_cantrTit(c.testo)+"»",true,"Lo riprendi dal Cestino, con le sue foto.")))return;
  const x=await sb.from("gest_compiti").delete().eq("id",id).eq("user_id",sbUid).select("id");
  if(x.error||!x.data||!x.data.length){toast("Non eliminato: "+_cantrErr(x.error));return;}
  /* le sue foto vanno e tornano con lui (CEST_FIGLI in js/gest-cestino.js) */
  await sb.from("gest_foto").delete().eq("compito_id",id).eq("user_id",sbUid).select("id");
  cantrPulisci(); closeSheet(); rinfresca("cantiere","galleria"); toast("Nel cestino: lo riprendi da lì");
}

/* i pulsanti: li smista gest-finestre-eventi.js (una riga, finale «-cantr») */
window.cantrAzione=function(a,t,id){
  const f=cantrF, v=t.dataset.v;
  if(a==="new-cantr")return cantrForm(null);
  if(a==="apri-cantr"){const c=cantrCache.find(x=>x.id===id);return c?cantrForm(c):null;}
  if(a==="vista-cantr"){cantrVista=v;cantrMostra=60;return cantrDisegna();}
  if(a==="altre-cantr"){cantrMostra+=60;return cantrDisegna();}
  if(a==="save-cantr")return cantrSalva();
  if(a==="del-cantr")return cantrElimina(id);
  if(a==="fotodel-cantr")return cantrFotoElimina(id);
  if(!f)return;
  if(a==="giorno-cantr"){f.altro=v==="altro";if(!f.altro)f.giorno=v;cantrScelte();if(f.altro){const d=$("#cantr-data");if(d&&d.showPicker)try{d.showPicker();}catch(e){}}return;}
  if(a==="chi-cantr"){f.persone=f.persone.includes(v)?f.persone.filter(p=>p!==v):f.persone.concat([v]);return cantrScelte();}
  if(a==="stato-cantr"){f.stato=v;return cantrScelte();}
  if(a==="foto-cantr")return cantrFotoScegli();
  if(a==="fotovia-cantr"){const n=f.nuove.splice(+t.dataset.i,1)[0];if(n)URL.revokeObjectURL(n.url);return cantrFotoDisegna();}
};

(function(){
  const s=document.createElement("style");
  s.textContent=".cc{background:#fff;border:2px solid #0a2a4d;border-radius:14px;padding:20px 22px;margin-bottom:18px}"
   +".cc-n{font-size:22px;font-weight:800;color:#0a2a4d;overflow-wrap:anywhere}.cc-d{font-size:17px;color:#2b3b4e;margin-top:3px;overflow-wrap:anywhere}"
   +".cc-lib{background:#fff;border:2px solid #0a2a4d;border-radius:14px;padding:14px 22px;margin-bottom:18px;font-size:17px;color:#0b1220}"
   +".cc-r{display:grid;grid-template-columns:minmax(0,1fr) 200px 210px 80px auto;gap:14px;align-items:center;border-top:1.5px solid #dfe5ec;padding:14px 0 0;margin-top:14px;font-size:17px;color:#0b1220}"
   +".cc-t{font-size:19px;font-weight:700;overflow-wrap:anywhere}.cc-t small{display:block;font-size:16px;font-weight:600;color:#475569;margin-top:2px}.cc-chi{overflow-wrap:anywhere}.cc-chi.no{color:#64707c}"
   +".cc-st{justify-self:start;font-weight:700;font-size:16px;border-radius:99px;padding:8px 14px}.cc-st.r{background:#fff1d6;color:#8a5200}.cc-st.b{background:#e0ebfb;color:#0b3f8f}.cc-st.g{background:#dff3e5;color:#1a6a34}"
   +".cc-fg{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.cc-fo{position:relative}.cc-fo img,.cc-rotta{width:100%;aspect-ratio:1;object-fit:cover;border-radius:12px;display:flex;align-items:center;justify-content:center;background:#dfe7f1;color:#475569;cursor:zoom-in}"
   +".cc-x{position:absolute;top:0;right:0;width:40px;height:40px;border:0;border-radius:0 12px 0 12px;background:rgba(10,42,77,.86);color:#fff;font-size:24px;line-height:1;cursor:pointer}"
   +".cc-piu{aspect-ratio:1;border:2px dashed #0066ff;border-radius:12px;background:transparent;font:inherit;font-weight:800;color:#0066ff;font-size:17px;cursor:pointer}.cc-nof{grid-column:1/-1;font-size:17px;color:#475569}"
   +".cc-ch{display:flex;gap:10px;flex-wrap:wrap}.cc-ch button{border:1.5px solid #b9c6d6;background:#fff;border-radius:12px;padding:14px 20px;font:inherit;font-size:18px;font-weight:700;color:#0a2a4d;cursor:pointer}.cc-ch button.on{background:#0a2a4d;border-color:#0a2a4d;color:#fff}.cc-ch input[type=date]{width:auto;flex:1 1 200px}"
   +".gal-lavoro{font-size:18px;font-weight:700;color:#0a2a4d;margin:16px 0 10px}.thumbs:empty{display:none}.cantr-del{color:#b3261e!important}#cantr-list .btn.ja{font-size:16px;padding:10px 16px}"
   +"@media(max-width:880px){.cc{padding:16px}.cc-lib{padding:14px 16px}.cc-r{grid-template-columns:auto 1fr auto;gap:8px 12px}.cc-t,.cc-chi{grid-column:1/-1}.cc-n{font-size:20px}.cc-fg{grid-template-columns:repeat(3,1fr)}.cantr-del~.b-save{grid-column:1/-1;flex-basis:100%!important}}";
  document.head.appendChild(s);
})();
