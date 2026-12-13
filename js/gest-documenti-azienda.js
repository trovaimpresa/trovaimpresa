/* ============================================================
   DOCUMENTI DELL'AZIENDA — 1 dic 2026
   Certificato P.IVA, assicurazione, DURC, visura, contratti: i fogli
   che servono ogni volta che un cliente o una gara li chiede.

   ⛔ Non c'e' un deposito nuovo: stesso bucket «gestionale-foto» e stessa
      tabella gest_foto dei documenti del cliente e del fornitore.
      Riga: tipo = 'doc_azienda', nome_file = il nome che scrive l'utente,
      categoria, scadenza (facoltativa).
   ⛔ Sono documenti PERSONALI (codice fiscale dentro): i file stanno nella
      cartella <utente>/documenti/, chiusa ai collaboratori (come
      «attestati»), e si aprono solo con un link firmato a tempo.
   ⛔ La scadenza non e' un'altra cosa: e' una riga di gest_scadenze con
      documento_id. Cosi' compare da sola in Scadenzario, Calendario e
      nell'email del mattino, come mezzi e fornitori.
   Sql: sql/2026-12-01-documenti-azienda.sql
   Nomi: tutto comincia con «docAz» (due const uguali in due file rompono
   il secondo file).
   ============================================================ */
let docAzCache=[];
const DOC_AZ_CAT=["Partita IVA","Dichiarazioni dei redditi","Assicurazione","DURC","Visura camerale","Contratti","Lettere e multe","Altro"];

function docAzIcona(d){
  const p=String(d&&d.storage_path||"").toLowerCase();
  return /\.pdf$/.test(p)?"📕":/\.(jpg|jpeg|png|webp|heic)$/.test(p)?"🖼️":"📄";
}
function docAzData(s){
  return s?new Date(s).toLocaleDateString("it-IT",{day:"numeric",month:"long",year:"numeric"}):"";
}
/* «fra 3 settimane» va bene vicino; lontano si scrive la data intera */
function docAzQuando(ds){
  if(!ds)return "nessuna";
  const oggi=todayStr(), q=quando(ds);
  const lontana=ds>_giorniDopo(oggi,60);
  return (ds<oggi?"scaduto ":"")+(lontana?docAzData(ds+"T12:00:00"):q.testo);
}
function docAzFinitoFra(ds,giorni){
  /* true se la data cade entro N giorni da oggi (e non e' gia' passata) */
  if(!ds)return false;
  const oggi=todayStr(), lim=_giorniDopo(oggi,giorni);
  return ds>=oggi&&ds<=lim;
}

async function renderDocumenti(){
  const box=$("#doc-az-list");if(!box)return;
  if(!cur){box.innerHTML="";return;}
  if(!sb||!sbUid){box.innerHTML="";return;}
  const r=await sb.from("gest_foto").select("id,storage_path,nome_file,categoria,scadenza,created_at")
    .eq("user_id",sbUid).eq("tipo","doc_azienda").order("created_at",{ascending:false});
  if(letturaKo(r)){listaNonLetta(box,"i documenti","documenti");return;}
  docAzCache=r.data||[];
  if(!docAzCache.length){
    box.innerHTML=tabVuoto("I tuoi documenti",
      "Partita IVA, assicurazione, DURC, visura, contratti: li tieni qui e li ritrovi quando servono.",
      _SVGV+'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h5"/></svg>',
      {t:"+ Aggiungi il primo documento",a:"new-docaz"});
    tabBottoneTesta(box,false);
    return;
  }
  tabBottoneTesta(box,true);
  const oggi=todayStr();
  box.innerHTML=docAzCache.map(d=>{
    const nome=d.nome_file||"Documento";
    const scaduto=d.scadenza&&d.scadenza<oggi;
    const presto=docAzFinitoFra(d.scadenza,30);
    return `<div class="card ${scaduto?"t-err":presto?"t-attesa":"t-neutro"}" data-action="apri-docaz" data-id="${esc(String(d.id))}" style="cursor:pointer">
      <div class="c-head"><h3>${docAzIcona(d)} ${esc(nome)}</h3></div>
      <div class="c-lab">${esc(d.categoria||"Altro")}</div>
      <div class="c-righe">
        <div class="c-r"><span class="c-rt">Scadenza</span><span class="c-rv">${esc(docAzQuando(d.scadenza))}</span></div>
        <div class="c-r"><span class="c-rt">Caricato il</span><span class="c-rv">${esc(docAzData(d.created_at))}</span></div>
      </div>
      <div class="card-acts">${schedaUnPulsante([
        {lab:"Apri",action:"apri-docaz",data:{id:d.id}},
        {lab:"✏ Modifica",action:"edit-docaz",data:{id:d.id}},
        {lab:"🗑 Elimina",action:"del-docaz",data:{id:d.id},del:true}
      ])}</div></div>`;
  }).join("");
}

function docAzForm(d){
  const isNew=!d;d=d||{};
  const cats=DOC_AZ_CAT.slice();
  if(d.categoria&&cats.indexOf(d.categoria)<0)cats.unshift(d.categoria);
  openSheetGrande(isNew?"Nuovo documento":"Modifica documento",
    `<div class="sh-cols"><div class="sh-col">
      <div class="sh-b">
        <div class="sh-tit">Il documento</div>
        <div class="field"><label>Nome</label><input id="da-nome" value="${esc(d.nome_file||"")}" placeholder="Es. Certificato partita IVA"></div>
        <div class="field"><label>Categoria</label><select id="da-cat">${cats.map(c=>`<option ${(d.categoria||"Altro")===c?"selected":""}>${esc(c)}</option>`).join("")}</select></div>
        <div class="field"><label>Scade il (se scade)</label><input id="da-scad" type="date" value="${esc(d.scadenza||"")}"></div>
      </div>
    </div><div class="sh-col">
      <div class="sh-b">
        <div class="sh-tit">${isNew?"Il file":"Il file (lascia vuoto per tenere quello che c'è)"}</div>
        <div class="field"><input id="da-file" type="file" accept=".pdf,image/*"></div>
        <p class="sh-nota">PDF o foto. Solo tu li vedi.</p>
      </div>
    </div></div>`,
    `<button class="btn b-cancel" data-action="close">Annulla</button>
     <button class="btn-primary b-save" data-action="save-docaz" data-id="${esc(String(d.id||""))}">${isNew?"Salva":"Salva"}</button>`);
  /* 1 dic 2026 — scelto il file, nome e categoria li propone docNomeDaFile
     (js/doc-nome-file.js, lo stesso della contabilita' del sito). Solo se il
     nome e' vuoto e la categoria non l'ha toccata l'utente. */
  const fEl=$("#da-file"), cEl=$("#da-cat");
  let catToccata=!isNew;
  if(cEl)cEl.addEventListener("change",()=>{catToccata=true;});
  if(fEl)fEl.addEventListener("change",()=>{
    const f=fEl.files&&fEl.files[0]; if(!f||!window.docNomeDaFile)return;
    const g=window.docNomeDaFile(f.name), n=$("#da-nome");
    if(n&&!n.value.trim()&&g.nome)n.value=g.nome;
    if(cEl&&!catToccata&&g.categoria)cEl.value=g.categoria;
  });
}

/* la scadenza del documento = una riga di gest_scadenze (documento_id) */
async function docAzScadenza(docId,nome,categoria,data){
  const gia=await sb.from("gest_scadenze").select("id,data_scadenza,stato").eq("user_id",sbUid).eq("documento_id",docId);
  if(gia.error)return "la scadenza però non è salvata";
  const riga=(gia.data||[])[0];
  if(!data){
    if(riga){
      const x=await sb.from("gest_scadenze").delete().eq("id",riga.id).eq("user_id",sbUid).select("id");
      if(x.error)return "la scadenza vecchia non si è tolta";
    }
    return "";
  }
  if(riga){
    const x=await sb.from("gest_scadenze").update({titolo:nome,tipo_pratica:categoria,data_scadenza:data,stato:"aperta",avvisi:null}).eq("id",riga.id).eq("user_id",sbUid).select("id");
    if(x.error||!x.data||!x.data.length)return "la scadenza però non è aggiornata";
    return "";
  }
  const x=await sb.from("gest_scadenze").insert({user_id:sbUid,mestiere_id:curMestiere(),titolo:nome,tipo_pratica:categoria,
    data_scadenza:data,stato:"aperta",avvisa:true,documento_id:docId}).select("id");
  if(x.error||!x.data||!x.data.length)return "la scadenza però non è salvata";
  return "";
}

async function docAzSalva(id){
  if(!sbUid){toast("Devi essere loggato");return;}
  const nomeEl=$("#da-nome"), fileEl=$("#da-file");
  const nome=((nomeEl||{}).value||"").trim();
  const cat=($("#da-cat")||{}).value||"Altro";
  const scad=($("#da-scad")||{}).value||"";
  const file=fileEl&&fileEl.files&&fileEl.files[0];
  if(!nome){campoManca(nomeEl,"Manca il nome: scrivilo qui.");return;}
  if(!id&&!file){campoManca(fileEl,"Manca il file: sceglilo qui.");return;}
  const btn=document.querySelector('[data-action="save-docaz"]');
  if(btn){btn.disabled=true;btn.textContent="Salvo...";}
  try{
    let path=null, nomeFile=null;
    if(file){
      if(!file.size){toast("Il file è vuoto (0 byte)");return;}
      const p=await preparaFileUpload(file);
      if(p.errore){toast("Non caricato: "+p.errore);return;}
      const safe=String(p.nome||"documento").replace(/[^a-zA-Z0-9._-]/g,"_");
      path=sbUid+"/documenti/"+Date.now()+"_"+safe;
      const up=await sb.storage.from("gestionale-foto").upload(path,p.file);
      if(up.error){toast("Non caricato: "+(typeof traduciErrore==="function"?traduciErrore(up.error.message):up.error.message));return;}
    }
    let docId=id, vecchio=null, msgScad="";
    if(id){
      const prima=docAzCache.find(x=>String(x.id)===String(id));
      vecchio=prima&&prima.storage_path;
      const patch={nome_file:nome,categoria:cat,scadenza:scad||null};
      if(path)patch.storage_path=path;
      const u=await sb.from("gest_foto").update(patch).eq("id",id).eq("user_id",sbUid).select("id");
      if(u.error||!u.data||!u.data.length){
        if(path)await _fileOrfano("gestionale-foto",path);
        toast("Non salvato: "+(u.error?u.error.message:"nessuna riga cambiata"));return;
      }
      if(path&&vecchio&&!(window.cestinoAttivo&&window.cestinoAttivo()))await sb.storage.from("gestionale-foto").remove([vecchio]);
    }else{
      const ins=await sb.from("gest_foto").insert({user_id:sbUid,tipo:"doc_azienda",operatore:"Capo",storage_path:path,
        nome_file:nome,categoria:cat,scadenza:scad||null}).select("id");
      if(ins.error||!ins.data||!ins.data.length){
        await _fileOrfano("gestionale-foto",path);
        toast("Non salvato: "+(ins.error?ins.error.message:"riprova"));return;
      }
      docId=ins.data[0].id;
    }
    msgScad=await docAzScadenza(docId,nome,cat,scad);
    closeSheet();renderDocumenti();
    try{ renderScadenze(); rinfresca("calendario","riepilogo","scadenzario"); }catch(e){}
    toast(msgScad?("Documento salvato, "+msgScad):"Documento salvato ✔");
    /* 13 dic 2026 — arrivato dal pacchetto del cantiere (segretaria n. 5): Emilia lo riapre */
    if(window.segCanTorna&&typeof window.segCanDopoDoc==="function")window.segCanDopoDoc();
  }finally{
    if(btn){btn.disabled=false;btn.textContent="Salva";}
  }
}

/* la scheda: si legge, e da qui si apre il file. Modifica ed Elimina le porta
   dentro il pulsante «Apri» della card (schedaUnPulsante), come nelle Carte. */
function docAzScheda(id){
  const d=docAzCache.find(x=>String(x.id)===String(id));
  if(!d){toast("Documento non trovato");return;}
  openSheetGrande(docAzIcona(d)+" "+esc(d.nome_file||"Documento")+'<span class="tipo-tag">'+esc(d.categoria||"Altro")+'</span>',
    `<div class="sh-b">
      <div class="sh-tit">Il documento</div>
      ${_rigaDato("Categoria",d.categoria||"Altro")}
      ${_rigaDato("Scadenza",docAzQuando(d.scadenza))}
      ${_rigaDato("Caricato il",docAzData(d.created_at))}
      <div style="margin-top:14px"><button class="btn-primary" data-action="file-docaz" data-id="${esc(String(d.id))}">Apri il file</button></div>
    </div>`,
    `<button class="btn b-cancel" data-action="close">Chiudi</button>`);
}

async function docAzApri(id){
  const d=docAzCache.find(x=>String(x.id)===String(id));
  if(!d||!d.storage_path){toast("Documento non trovato");return;}
  /* link firmato a tempo: 5 minuti, poi non vale piu' */
  const su=await sb.storage.from("gestionale-foto").createSignedUrl(d.storage_path,300);
  if(su.data&&su.data.signedUrl)window.open(su.data.signedUrl,"_blank");
  else toast("Non riesco ad aprire il documento");
}

async function docAzElimina(id){
  const d=docAzCache.find(x=>String(x.id)===String(id));
  if(!d){toast("Documento non trovato");return;}
  if(!(await window.chiediVia("«"+String(d.nome_file||"documento").slice(0,80)+"»",true,"Lo riprendi dal Cestino quando vuoi.")))return;
  /* prima la sua scadenza (va nel Cestino con lui e torna con lui), poi il documento */
  try{ await sb.from("gest_scadenze").delete().eq("documento_id",id).eq("user_id",sbUid); }catch(e){}
  const x=await sb.from("gest_foto").delete().eq("id",id).eq("user_id",sbUid).select("id");
  if(x.error){toast("Errore: "+x.error.message);return;}
  if(!x.data||!x.data.length){toast("Non eliminato: nessuna riga rimossa");return;}
  /* col Cestino il file NON si tocca: se no il ripristino darebbe un file rotto */
  if(d.storage_path&&!(window.cestinoAttivo&&window.cestinoAttivo()))await sb.storage.from("gestionale-foto").remove([d.storage_path]);
  renderDocumenti();
  try{ renderScadenze(); rinfresca("calendario","riepilogo","scadenzario"); }catch(e){}
  toast((window.cestinoAttivo&&window.cestinoAttivo())?"Documento nel cestino: lo riprendi da lì":"Documento eliminato");
}

/* i pulsanti: li smista gest-finestre-eventi.js (una riga, finale «-docaz») */
window.docAzAzione=function(a,t,id){
  if(a==="new-docaz")return docAzForm(null);
  if(a==="edit-docaz")return docAzForm(docAzCache.find(x=>String(x.id)===String(id)));
  if(a==="save-docaz")return docAzSalva(id||null);
  if(a==="apri-docaz")return docAzScheda(id);
  if(a==="file-docaz")return docAzApri(id);
  if(a==="del-docaz")return docAzElimina(id);
};
