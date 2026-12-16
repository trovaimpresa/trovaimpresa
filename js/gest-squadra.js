/* ═══ FETTA D · LA SQUADRA ════════════════════════════════════════════
   Staccata da gestionale-app.html il 6 settembre 2026 (righe 5161-5795).

   COSA C'E' DENTRO — la sezione «Squadra» tutta intera, un blocco solo:
   renderDip (l'elenco), le tabelle SQ_RUOLO / MANSIONI / CONTRATTI, gli
   avvisi sui documenti scaduti (dipAvvisi, dipBadge), la lettura dei campi
   della scheda (dipCostoStorto, dipCampiExtra), le voci di menu e le card
   (dipVoci, dipCard), i permessi dell'operatore (PERMS, RUOLO_PRESET,
   applyRuoloPreset, permAvviso), e il modulo della persona da capo a fondo
   (squadraApri, squadraForm, ensureMestiere, squadraAdd, squadraSave,
   dipElimina). Taglio puro: dentro non e' cambiato un carattere.

   COSA NON C'E', E PERCHE'
   - ⛔ `dipCache` RESTA NELLA PAGINA (riga ~831). La leggono anche la
     Galleria e l'Agenda: portarla via qui l'avrebbe tolta a loro.
   - Lo Scadenzario (tipiScadenza, scadCache, scadenzePersone, renderScadenze,
     scadForm, saveScad) resta nella pagina: tiene INSIEME le scadenze delle
     persone e quelle dei mezzi, e il Riepilogo lo legge. E' un aiuto comune,
     non un pezzo della Squadra.
   - `dipForm`/`saveDip` (~riga 8800) sono un'altra cosa: la persona vista
     da dentro un lavoro. Restano dove sono.
   - `fillOperai`, `caricaManodopera`, `costoManodopera`: li usano i lavori
     e i rapportini. Restano nella pagina.

   ⛔ LE DUE REGOLE DI QUESTO FILE
   1. Non e' chiuso dentro niente (niente IIFE): vive nello stesso spazio
      della pagina e vede sb, sbUid, cur, dipCache, esc, toast, $ senza che
      nessuno glieli passi. Per la stessa ragione, un nome dichiarato anche
      nella pagina spegnerebbe TUTTO il gestionale al caricamento (schermo
      bianco).
   2. Al primo livello qui non si puo' USARE niente che stia nella pagina:
      questo file parte PRIMA. SQ_RUOLO, MANSIONI, CONTRATTI, PERMS e
      RUOLO_PRESET sono elenchi scritti a mano, non chiamano niente: per
      questo possono stare al primo livello.

   Il banco che protegge tutto questo:
   prove-claude/banchi-fissi/smontaggio/banco-fette.js
   ═══════════════════════════════════════════════════════════════════════ */

  /* ============================================================
     18 nov 2026 — SQUADRA E AGENDA: UNA VOCE SOLA, DUE LINGUETTE
     (deciso da Alex, foto approvata). Come «Mezzi e attrezzature» e
     «Scadenze e promemoria»: non si cancella niente. Le sezioni #squadra e
     #agenda restano, e resta il pulsante «agenda» del menu, solo che non si
     vede (classe .ag-dentro): chi lo «preme» da fuori (Riepilogo, Chat
     [vai:agenda], #agenda) funziona come prima.
     24 nov 2026 (sì di Alex, foto approvata): anche lo STUDIO TECNICO le
        unisce, «Collaboratori e agenda» (prima, dal 18 nov, separate).
     I numeri: Squadra = persone del reparto, Agenda = lavori da fare.
     Li scrivono renderDip e renderAgenda in window._sqN. */
  function agUnito(){
    try{
      if(!document.querySelector('nav.tabs button[data-tab="agenda"]'))return false;
      return !(typeof tabNascosto==="function"&&(tabNascosto("squadra")||tabNascosto("agenda")));
    }catch(e){ return false; }
  }
  function agUnisci(){
    const pro=(ruoloUtente==='professionista');
    const uni=agUnito(), tutto=pro?"Collaboratori e agenda":"Squadra e agenda", nomeS=pro?"Collaboratori":"Squadra";
    const bS=document.querySelector('nav.tabs button[data-tab="squadra"]'),
          bA=document.querySelector('nav.tabs button[data-tab="agenda"]');
    if(bA)bA.classList.toggle("ag-dentro",uni);
    if(uni&&bA&&bS&&bA.classList.contains("active"))bS.classList.add("active");
    if(bS){const s=bS.querySelector("span");const t=uni?tutto:nomeS;if(s&&s.textContent!==t)s.textContent=t;}
    const N=window._sqN||{};
    let mid=null;try{mid=typeof curMestiere==="function"?curMestiere():null;}catch(e){}
    const nS=(N.sq!=null&&N.sqMid===mid)?N.sq:null, nA=(N.ag!=null&&N.agMid===mid)?N.ag:null;
    const lab=(t,n)=>t+(n!=null?" ("+n+")":"");
    [["squadra",nomeS],["agenda",pro?"Agenda":"Agenda operatore"]].forEach(function(x){
      const sec=document.getElementById(x[0]);if(!sec)return;
      const sh=sec.querySelector(".sec-head");if(!sh)return;
      const h=sh.querySelector("h2");
      {const t=uni?tutto:x[1];if(h&&h.textContent!==t)h.textContent=t;}
      let g=sec.querySelector(".ag-ling");
      const vista=x[0]==="agenda"?document.getElementById("ag-vista"):null;
      if(!uni){
        if(g)g.remove();
        if(vista&&vista.parentNode!==sh){vista.style.margin="";sh.appendChild(vista);}
        return;
      }
      if(!g){g=document.createElement("div");g.className="segm mz-ling ag-ling";sh.after(g);}
      const html='<button type="button" data-ag="squadra"'+(x[0]==="squadra"?' class="on"':'')+'>'+lab(nomeS,nS)+'</button>'
        +'<button type="button" data-ag="agenda"'+(x[0]==="agenda"?' class="on"':'')+'>'+lab("Agenda",nA)+'</button>';
      if(g.innerHTML!==html)g.innerHTML=html;
      /* «Lavori / Ore fatte» scende sotto le linguette */
      if(vista&&vista.previousElementSibling!==g){g.after(vista);vista.style.margin="0 0 16px";}
    });
    if(!uni)return;
    if(nS==null&&!window._sqCaricoS&&typeof sb!=="undefined"&&sb&&sbUid&&typeof cur!=="undefined"&&cur){
      window._sqCaricoS=1;Promise.resolve(renderDip()).catch(function(){}).then(function(){window._sqCaricoS=0;});
    }else if(nA==null&&!window._sqCaricoA&&typeof renderAgenda==="function"&&typeof sb!=="undefined"&&sb&&sbUid&&typeof cur!=="undefined"&&cur){
      window._sqCaricoA=1;Promise.resolve(renderAgenda()).catch(function(){}).then(function(){window._sqCaricoA=0;});
    }
  }
  if(!window.__agAscolto){
    window.__agAscolto=1;
    document.addEventListener("click",function(e){
      const b=e.target.closest&&e.target.closest("[data-ag]");if(!b||b.classList.contains("on"))return;
      const v=document.querySelector('nav.tabs button[data-tab="'+b.getAttribute("data-ag")+'"]');
      if(v)v.click();
    });
  }

  async function renderDip(){
    const box=$("#dip-list");if(!box)return;
    if(!sb){box.style.display="block";box.innerHTML=tabVuoto("Squadra non disponibile","Connessione non riuscita.");return;}
    if(!sbUid){box.style.display="block";box.innerHTML=tabVuoto("Accedi per gestire la squadra","Entra nel pannello per invitare le persone.");return;}
    const _rD=await Promise.all([
      /* 18 nov 2026 (voce Squadra) — ordine fisso: l'ultima persona aggiunta in cima
         (prima non c'era nessun ordine e le schede si scambiavano di posto) */
      /* 28 nov 2026 (Alex: «l'operaio puo' lavorare su piu' reparti, la squadra deve stare fuori»):
         la squadra e' di TUTTA l'azienda, non del reparto. mestiere_id resta solo come reparto di partenza. */
      sb.from("gest_operatori").select("*").eq("user_id",sbUid).order("created_at",{ascending:false}),
      sb.from("gest_membri").select("operatore_id,codice,stato,ruolo,permessi,created_at"),
      sb.from("gest_operatore_documenti").select("*"),
      /* 11 ott 2026 — messaggi della chat generale non ancora letti, per persona */
      sb.from("gest_messaggi").select("operatore_id").eq("autore","operaio").is("letto_il",null).is("lavoro_id",null)
    ]);
    /* 12 nov 2026 — regola 20: senza rete non si dice «Chi lavora con te» vuoto */
    if(letturaKo(_rD[0])){listaNonLetta(box,"la squadra","squadra");return;}
    const [{data:ops},{data:membri},{data:docsAll},{data:msgNuovi}]=_rD;
    /* 18 nov 2026 — il numero della linguetta «Squadra» */
    window._sqN=window._sqN||{};window._sqN.sq=(ops||[]).length;window._sqN.sqMid=curMestiere();
    try{agUnisci();}catch(e){}
    const nB={};(msgNuovi||[]).forEach(function(m){nB[m.operatore_id]=(nB[m.operatore_id]||0)+1;});
    const mB=Object.fromEntries((membri||[]).map(x=>[x.operatore_id,x]));
    const dB={};(docsAll||[]).forEach(function(d){(dB[d.operatore_id]=dB[d.operatore_id]||[]).push(d);});
    /* dipCache alimenta il modulo di modifica: deve contenere tutti i campi della persona */
    dipCache=(ops||[]).map(o=>{const inv=mB[o.id]||{};return Object.assign({},o,{ruolo:inv.ruolo||"operaio",permessi:inv.permessi||{},docs:dB[o.id]||[],acc:invitoStato(inv)});});
    let L=(ops||[]).map(o=>{
      const inv=mB[o.id]||{}, dc=dipCache.find(d=>d.id===o.id)||{};
      const link=inviteLink(inv.codice||"");
      return Object.assign({},o,{ruolo:dc.ruolo||"operaio",docs:dc.docs||[],nuovi:nB[o.id]||0,
        attivo:inv.stato==="attivo",acc:invitoStato(inv),codice:inv.codice||"",link:link,
        wa:"https://wa.me/?text="+encodeURIComponent(sqTestoInvito(link))});
    });
    if(dipQ){const q=dipQ.toLowerCase();
      L=L.filter(o=>[o.nome,o.telefono,o.mansione,sqRuoloNome(o.ruolo)].some(x=>(x||"").toLowerCase().includes(q)));}
    /* 10 nov 2026 — la Squadra fatta come le Giornate: una scheda grande
       per persona coi giorni del mese (js/gest-squadra-giornate.js). Se quel
       file non si e' caricato resta la tabella di prima, qui sotto. */
    if(typeof sqgDisegna==="function"){
      box.className="";
      return sqgDisegna(L,box,dipQ?tabVuotoCerca(dipQ):tabVuoto("Chi lavora con te",
        "Nome, mansione in cantiere e costo orario. Qui metti anche visita medica, formazione sicurezza e documenti: quando una data si avvicina te lo dice l'Assistente, senza che tu debba ricordartelo.",
        _SVGV+'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>',
        {t:"+ Aggiungi la prima persona",a:"new-dip"}));
    }
    renderTabella({
      id:"dip", box:"#dip-list",
      vuoto:dipQ?tabVuotoCerca(dipQ):tabVuoto("Chi lavora con te",
        "Nome, mansione in cantiere e costo orario. Qui metti anche visita medica, formazione sicurezza e documenti: quando una data si avvicina te lo dice l'Assistente, senza che tu debba ricordartelo.",
        _SVGV+'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>',
        {t:"+ Aggiungi la prima persona",a:"new-dip"}),
      colonne:[{lab:"Nome",w:"24%"},{lab:"Mansione",w:"18%",cls:"c-chi"},{lab:"Telefono",w:"18%",cls:"c-chi"},
               {lab:"Documenti",w:"16%"},{lab:"Stato",w:"14%"},{lab:"",w:"10%"}],
      righe:L.map(o=>({
        id:o.id,
        click:{action:"sq-edit",data:{id:o.id}},
        celle:[
          `<span class="c-nome">${esc(o.nome||"—")}</span>`+dipNuovi(o),
          esc(o.mansione||sqRuoloNome(o.ruolo)||"—"),
          esc(o.telefono||"—"),
          dipBadge(o),
          `<span class="stato ${o.attivo?"fatto":(o.codice?"da_fare":"bozza")}">${dipStato(o)}</span>`,
          ""
        ],
        menu:dipVoci(o)
      })),
      cards:()=>L.map(o=>dipCard(o)).join("")
    });
  }
  const SQ_RUOLO={operaio:"Operaio",preposto:"Preposto",segretaria:"Segretaria"};

  /* ---- SCHEDA PERSONA: mansione, costo orario, documenti di sicurezza ----
     La mansione è il mestiere in cantiere (muratore, manovale...), diversa dal
     "ruolo nell'app" che decide solo cosa vede l'operatore sul telefono.
     Il costo orario servira' per il costo della manodopera sui lavori.
     Le scadenze (visita medica, formazione, documenti) generano gli avvisi. */
  const MANSIONI=["Muratore","Manovale","Capocantiere","Carpentiere","Ferraiolo","Piastrellista",
    "Imbianchino","Cartongessista","Elettricista","Idraulico","Fabbro","Falegname","Gruista",
    "Escavatorista","Autista","Operatore macchine","Geometra","Impiegato","Altro"];
  const CONTRATTI=["Tempo indeterminato","Tempo determinato","Apprendistato","Part-time","Stagionale","A chiamata","Collaborazione","Partita IVA (subappalto)","Altro"];
  /* 20 nov 2026 (studio, voce Collaboratori) — LE LISTE DELLO STUDIO.
     Il suggerimento grigio diceva «Es. Disegnatore CAD», ma la tendina offriva
     Muratore, Gruista, Escavatorista. E «Operaio / Preposto» nel ruolo dell'app.
     Per lo studio le voci si scrivono alla fonte: il valore salvato del ruolo
     resta operaio/preposto/segretaria (lo legge l'app del collaboratore e il
     database), cambia solo come si legge. */
  const _sqPro=()=>(typeof ruoloUtente!=="undefined"&&ruoloUtente==='professionista');
  const MANSIONI_PRO=["Geometra","Architetto","Ingegnere","Disegnatore CAD","Praticante","Topografo","Tecnico di cantiere","Certificatore energetico","Segreteria","Amministrazione","Altro"];
  const CONTRATTI_PRO=["Partita IVA","Praticantato / tirocinio","Tempo indeterminato","Tempo determinato","Part-time","Collaborazione","Altro"];
  const SQ_RUOLO_PRO={operaio:"Collaboratore",preposto:"Coordinatore",segretaria:"Segreteria"};
  /* il messaggio WhatsApp dell'invito: allo studio non si entra «in squadra» */
  function sqTestoInvito(link){
    return _sqPro()
      ? "Ciao! Ti ho aggiunto ai collaboratori dello studio. Apri questo link per collegarti: "+link
      : "Ciao! Ti ho aggiunto alla squadra. Apri questo link per collegarti: "+link
        +"\n\nHai l'iPhone? Poi scarica l'app «Giornate di cantiere»: https://apps.apple.com/it/app/giornate-di-cantiere/id6840336480";
  }
  function sqRuoloNome(r){ return (_sqPro()?SQ_RUOLO_PRO[r]:SQ_RUOLO[r])||""; }

  /* ============================================================
     11 ottobre 2026 — ATTESTATI, PATENTINI E CORSI: UNA TABELLA VERA
     ============================================================
     Ogni attestato, patentino o corso e' UNA RIGA SUA nella tabella
     `gest_operatore_documenti` (sql/gest-operatore-documenti.sql): nome,
     numero (facoltativo), data di inizio, data di scadenza, note.
     Se ne aggiungono quanti si vuole; ognuno si riapre, si controlla, si
     modifica o si elimina. Quelli con scadenza fanno avvisi come la visita
     medica (dipAvvisi): scaduto, oppure in scadenza entro 30 giorni.
     ⚠️ Persona NUOVA (non ancora salvata): le righe stanno in memoria
     (_doc.nuovi) e vengono scritte dopo la persona, in squadraAdd.
     ⚠️ Le vecchie voci (colonna jsonb `documenti` e testo `attestati`) NON si
     buttano: se la tabella e' vuota si offre «Importa le voci vecchie».
     ⚠️ Il file parte PRIMA della pagina: qui non si usa niente che stia nella
     pagina a livello alto, e le azioni si agganciano con un ascoltatore
     PROPRIO su data-doc (quelli della pagina, su data-action, sono catene di
     if che lasciano passare solo quello che conoscono). */
  const DOC_SUGGERITI=["Patentino muletto","Piattaforma aerea (PLE)","Primo soccorso","Antincendio",
    "Lavori in quota","Montaggio ponteggi","Spazi confinati","Rischio elettrico (PES/PAV)",
    "Escavatore / terna","Gru","Patente B","Patente C","Patente CQC","Preposto","RLS","Amianto","Formazione specifica","Corso sicurezza"];
  /* 20 nov 2026 — allo studio niente patentino del muletto o della gru */
  const DOC_SUGGERITI_PRO=["Iscrizione all'albo","Polizza RC professionale","Coordinatore sicurezza (CSP/CSE)","Aggiornamento coordinatore sicurezza",
    "Certificatore energetico","Prevenzione incendi (ex 818)","Patentino drone","Primo soccorso","Antincendio","Patente B","Corso sicurezza"];
  const DOC_TAB="gest_operatore_documenti";
  let _doc={opId:null,rows:[],nuovi:[],edit:null,del:null,vecchi:[]};
  function docMappa(d){
    return {id:d.id,tipo:String(d.tipo||"").trim(),numero:String(d.numero||"").trim(),
      inizio:String(d.data_inizio||"").slice(0,10),scadenza:String(d.data_scadenza||"").slice(0,10),
      note:String(d.note||"").trim()};
  }
  function docLista(o){
    if(!o||!Array.isArray(o.docs))return [];
    return o.docs.filter(function(d){return d&&typeof d==="object";}).map(docMappa);
  }
  /* le voci del vecchio sistema, da offrire come importazione */
  function docVecchie(o){
    if(!o)return [];
    let a=o.documenti;
    if(typeof a==="string"){try{a=JSON.parse(a);}catch(_){a=null;}}
    if(Array.isArray(a)&&a.length){
      return a.filter(function(d){return d&&typeof d==="object"&&String(d.tipo||"").trim();}).map(function(d){
        return {tipo:String(d.tipo).trim(),numero:String(d.numero||"").trim(),inizio:"",scadenza:String(d.scadenza||"").trim(),note:""};});
    }
    return String(o.attestati||"").split(/[,;\n]+/).map(function(s){return s.trim();}).filter(Boolean)
      .map(function(n){return {tipo:n,numero:"",inizio:"",scadenza:"",note:""};});
  }
  /* «scaduto» o «scaduta»: si guarda la prima parola. Finisce in -o = maschile
     (Patentino, Attestato, Corso, Primo, Antincendio); altrimenti femminile. */
  function docParticipio(tipo){
    const p=String(tipo||"").trim().split(/\s+/)[0]||"";
    return /o$/i.test(p)||p===""?"scaduto":"scaduta";
  }
  function docData(s){
    const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(s||""));
    return m?m[3]+"/"+m[2]+"/"+m[1]:"";
  }
  function docStato(d){
    if(!d.scadenza)return {t:"Senza scadenza",c:"dt-gr",o:3};
    const oggi=new Date();oggi.setHours(0,0,0,0);
    const x=new Date(d.scadenza+"T00:00:00");
    if(isNaN(x))return {t:"Senza scadenza",c:"dt-gr",o:3};
    const g=Math.round((x-oggi)/86400000);
    if(g<0)return {t:"Scaduto da "+(-g)+" gg",c:"dt-ro",o:0};
    if(g<=30)return {t:"Scade fra "+g+" gg",c:"dt-ar",o:1};
    return {t:"In regola",c:"dt-ve",o:2};
  }
  function docTutti(){
    return _doc.rows.concat(_doc.nuovi).slice().sort(function(a,b){
      const sa=a.scadenza||"9999",sb2=b.scadenza||"9999";
      return sa<sb2?-1:sa>sb2?1:String(a.tipo).localeCompare(String(b.tipo));
    });
  }
  function docBlocco(op){
    return '<div class="field"><label>Attestati, patentini e corsi</label><div id="d-docs-box"></div></div>';
  }
  function docInizia(op){
    _doc={opId:(op&&op.id)||null,rows:docLista(op),nuovi:[],edit:null,del:null,vecchi:docVecchie(op)};
    docRender();
  }
  function docPannello(d){
    d=d||{};
    const v=function(x){return esc(x||"");};
    return '<div class="dt-form">'
      +'<div class="dt-tit">'+(d.id?"Modifica":"Nuovo attestato o corso")+'</div>'
      +'<div class="field"><label>Nome</label><input id="dd-tipo" list="d-doc-sugg" maxlength="80" value="'+v(d.tipo)+'" placeholder="'+(_sqPro()?"Es. Polizza RC professionale":"Es. Patentino muletto")+'"></div>'
      +'<datalist id="d-doc-sugg">'+(_sqPro()?DOC_SUGGERITI_PRO:DOC_SUGGERITI).map(function(s){return '<option value="'+esc(s)+'"></option>';}).join("")+'</datalist>'
      +'<div class="row2">'
      +'<div class="field"><label>Data di inizio</label><input id="dd-ini" type="date" value="'+v(d.inizio)+'"></div>'
      +'<div class="field"><label>Data di scadenza</label><input id="dd-scad" type="date" value="'+v(d.scadenza)+'"></div>'
      +'</div>'
      +'<div class="field"><label>Numero (facoltativo)</label><input id="dd-num" maxlength="40" value="'+v(d.numero)+'" placeholder="Es. MU-2231"></div>'
      +'<div class="field"><label>Note (facoltativo)</label><input id="dd-note" maxlength="200" value="'+v(d.note)+'" placeholder="Es. ente che l\'ha rilasciato"></div>'
      +'<div class="dt-btns"><button type="button" class="btn-primary" data-doc="salva">Salva</button>'
      +'<button type="button" class="btn" data-doc="annulla">Annulla</button></div>'
      +'</div>';
  }
  function docRiga(d){
    const s=docStato(d);
    const sub=[d.numero?("N. "+d.numero):"",d.note,String(d.id).charAt(0)==="n"?"da salvare con la persona":""].filter(Boolean).join(" · ");
    const az=_doc.del===d.id
      ?'<span class="dt-az"><span class="dt-chiedi">Eliminare?</span>'
        +'<button type="button" class="dt-b dt-bdel" data-doc="si" data-did="'+esc(d.id)+'">Si, elimina</button>'
        +'<button type="button" class="dt-b" data-doc="no">No</button></span>'
      :'<span class="dt-az"><button type="button" class="dt-b" data-doc="modifica" data-did="'+esc(d.id)+'">Modifica</button>'
        +'<button type="button" class="dt-b dt-bdel" data-doc="elimina" data-did="'+esc(d.id)+'">Elimina</button></span>';
    return '<div class="dt-r">'
      +'<div class="dt-n"><b>'+esc(d.tipo||"Documento")+'</b>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</div>'
      +'<div class="dt-c" data-l="Inizio">'+(docData(d.inizio)||"—")+'</div>'
      +'<div class="dt-c" data-l="Scade">'+(docData(d.scadenza)||"—")+'</div>'
      +'<div class="dt-s"><span class="dt-st '+s.c+'">'+esc(s.t)+'</span></div>'
      +az+'</div>';
  }
  function docRender(){
    const box=document.getElementById("d-docs-box");if(!box)return;
    const l=docTutti();
    let h="";
    if(!l.length&&_doc.vecchi.length&&_doc.opId&&_doc.edit===null){
      h+='<div class="dt-import">Ci sono <b>'+_doc.vecchi.length+'</b> voci scritte col vecchio sistema ('
        +esc(_doc.vecchi.slice(0,3).map(function(x){return x.tipo;}).join(", "))+(_doc.vecchi.length>3?"...":"")
        +').<button type="button" class="btn" data-doc="importa">Importale nella tabella</button></div>';
    }
    if(l.length){
      h+='<div class="dt"><div class="dt-h"><span>Nome</span><span>Inizio</span><span>Scade</span><span>Stato</span><span></span></div>'
        +l.map(docRiga).join("")+'</div>';
    }else{
      h+='<div class="dt-vuoto">Nessun attestato salvato. Premi il pulsante qui sotto per aggiungere il primo.</div>';
    }
    if(_doc.edit!==null){
      const d=_doc.edit==="nuovo"?null:(l.find(function(x){return String(x.id)===String(_doc.edit);})||null);
      h+=docPannello(d);
    }else{
      h+='<button type="button" class="btn doc-aggiungi" data-doc="nuovo">+ Nuovo attestato o corso</button>';
    }
    h+='<div class="sh-nota">'+(_doc.opId?"Ogni attestato si salva subito.":"Si salvano quando premi Aggiungi.")
      +" Con la data di scadenza ti avvisa l'Assistente, come per la visita medica.</div>";
    box.innerHTML=h;
    if(_doc.edit!==null){const t=document.getElementById("dd-tipo");if(t&&!t.value)t.focus();}
  }
  /* c'e' un attestato scritto nel pannello ma NON salvato? Salvare la persona
     lo perderebbe in silenzio: si ferma e si dice. */
  function docNonSalvato(){
    if(_doc.edit===null)return false;
    return ["#dd-tipo","#dd-num","#dd-ini","#dd-scad","#dd-note"].some(function(s){
      const e=document.querySelector(s);return e&&String(e.value||"").trim()!=="";});
  }
  function docDaDb(r){return {tipo:r.tipo,numero:r.numero||null,data_inizio:r.inizio||null,data_scadenza:r.scadenza||null,note:r.note||null};}
  function docAggCache(){
    if(!_doc.opId||typeof dipCache==="undefined"||!dipCache)return;
    const i=dipCache.findIndex(function(d){return String(d.id)===String(_doc.opId);});
    if(i>=0)dipCache[i]=Object.assign({},dipCache[i],{docs:_doc.rows.map(function(d){
      return {id:d.id,tipo:d.tipo,numero:d.numero,data_inizio:d.inizio||null,data_scadenza:d.scadenza||null,note:d.note};})});
  }
  async function docSalva(){
    const v=function(s){const e=document.querySelector(s);return e?String(e.value||"").trim():"";};
    const tipo=v("#dd-tipo");
    if(!tipo){toast("Scrivi il nome dell'attestato o del corso");return;}
    const ini=v("#dd-ini"),sc=v("#dd-scad");
    if(ini&&sc&&sc<ini){toast("La scadenza non può essere prima dell'inizio");return;}
    const rec={tipo:tipo.slice(0,80),numero:v("#dd-num").slice(0,40),inizio:ini,scadenza:sc,note:v("#dd-note").slice(0,200)};
    const id=_doc.edit;
    if(_doc.opId){
      if(!sb||!sbUid){toast("Devi essere loggato");return;}
      if(id==="nuovo"){
        const {data,error}=await sb.from(DOC_TAB).insert(Object.assign({user_id:sbUid,operatore_id:_doc.opId},docDaDb(rec))).select().single();
        if(error||!data){toast("Non salvato: "+((error&&error.message)||"errore"));return;}
        _doc.rows.push(docMappa(data));
      }else{
        const {data,error}=await sb.from(DOC_TAB).update(docDaDb(rec)).eq("id",id).eq("user_id",sbUid).select();
        if(error){toast("Non salvato: "+error.message);return;}
        if(!data||!data.length){toast("Non salvato: nessuna riga modificata. Riprova.");return;}
        const i=_doc.rows.findIndex(function(x){return String(x.id)===String(id);});
        if(i>=0)_doc.rows[i]=docMappa(data[0]);
      }
      docAggCache();
    }else{
      if(id==="nuovo")_doc.nuovi.push(Object.assign({id:"n"+Date.now()+Math.floor(Math.random()*1000)},rec));
      else{const i=_doc.nuovi.findIndex(function(x){return String(x.id)===String(id);});if(i>=0)_doc.nuovi[i]=Object.assign({id:id},rec);}
    }
    _doc.edit=null;_doc.del=null;docRender();toast("Salvato ✔");
    if(_doc.opId&&typeof renderDip==="function")renderDip();
  }
  async function docElimina(id){
    if(String(id).charAt(0)==="n"||!_doc.opId){
      _doc.nuovi=_doc.nuovi.filter(function(x){return String(x.id)!==String(id);});
      _doc.del=null;docRender();return;
    }
    if(!sb||!sbUid){toast("Devi essere loggato");return;}
    const {data,error}=await sb.from(DOC_TAB).delete().eq("id",id).eq("user_id",sbUid).select("id");
    if(error){toast("Non eliminato: "+error.message);return;}
    if(!data||!data.length){toast("Non eliminato: riprova.");return;}
    _doc.rows=_doc.rows.filter(function(x){return String(x.id)!==String(id);});
    _doc.del=null;docAggCache();docRender();toast("Eliminato");
    if(typeof renderDip==="function")renderDip();
  }
  async function docImporta(){
    if(!_doc.opId||!_doc.vecchi.length||!sb||!sbUid)return;
    const righe=_doc.vecchi.map(function(r){return Object.assign({user_id:sbUid,operatore_id:_doc.opId},docDaDb(r));});
    const {data,error}=await sb.from(DOC_TAB).insert(righe).select();
    if(error||!data){toast("Non importato: "+((error&&error.message)||"errore"));return;}
    data.forEach(function(d){_doc.rows.push(docMappa(d));});
    _doc.vecchi=[];docAggCache();docRender();toast("Importate "+data.length+" voci ✔");
    if(typeof renderDip==="function")renderDip();
  }
  /* scrive in tabella le righe di una persona appena creata (vedi squadraAdd) */
  async function docScriviNuovi(opId){
    if(!_doc.nuovi.length)return null;
    const righe=_doc.nuovi.map(function(r){return Object.assign({user_id:sbUid,operatore_id:opId},docDaDb(r));});
    const {error}=await sb.from(DOC_TAB).insert(righe);
    if(error)return error.message;
    _doc.nuovi=[];return null;
  }
  /* un ascoltatore solo, per sempre */
  if(!window.__docAscolto2){
    window.__docAscolto2=1;
    document.addEventListener("click",function(e){
      const b=e.target.closest&&e.target.closest("[data-doc]");
      if(!b)return;
      const a=b.getAttribute("data-doc"),id=b.getAttribute("data-did");
      if(a==="nuovo"){_doc.edit="nuovo";_doc.del=null;docRender();}
      else if(a==="modifica"){_doc.edit=id;_doc.del=null;docRender();}
      else if(a==="annulla"){_doc.edit=null;docRender();}
      else if(a==="salva")docSalva();
      else if(a==="elimina"){_doc.del=id;docRender();}
      else if(a==="no"){_doc.del=null;docRender();}
      else if(a==="si")docElimina(id);
      else if(a==="importa")docImporta();
    });
    const st=document.createElement("style");
    st.id="doc-stile";
    st.textContent=
      ".dt{border:2px solid #0a2a4d;border-radius:10px;overflow:hidden;margin-bottom:12px;background:#fff}"
      +".dt-h,.dt-r{display:grid;grid-template-columns:minmax(0,2fr) 100px 100px minmax(0,1.3fr) minmax(0,1.5fr);gap:8px;align-items:center;padding:10px 12px}"
      +".dt-h{background:#e7eef8;font-size:15px;font-weight:700;color:#0a2a4d}"
      +".dt-r{border-top:1px solid #d3dce8;font-size:16px}"
      +".dt-n b{display:block;font-size:17px}.dt-n small{display:block;color:#5b6b7e;font-size:14px;margin-top:2px}"
      +".dt-st{display:inline-block;padding:4px 10px;border-radius:999px;font-size:14px;font-weight:700}"
      +".dt-ve{background:#e3f4e6;color:#1b6e2d}.dt-ar{background:#fdf3e3;color:#b26a00}.dt-ro{background:#fdecea;color:#b3261e}.dt-gr{background:#eceff3;color:#5b6b7e}"
      +".dt-az{display:flex;gap:6px;flex-wrap:wrap;align-items:center;justify-content:flex-end}"
      +".dt-b{min-height:40px;padding:0 12px;border:1.5px solid #0a2a4d;border-radius:8px;background:#fff;color:#0a2a4d;font-weight:700;font-size:15px;cursor:pointer}"
      +".dt-bdel{border-color:#d9a3a3;color:#b3261e}"
      +".dt-chiedi{font-weight:700;color:#b3261e;font-size:15px}"
      +".dt-vuoto{padding:14px;border:2px dashed #b7cae6;border-radius:10px;color:#5b6b7e;font-size:16px;margin-bottom:12px}"
      +".dt-import{padding:12px;border:2px solid #ff8800;background:#fff7ec;border-radius:10px;margin-bottom:12px;font-size:16px;display:flex;gap:10px;align-items:center;flex-wrap:wrap}"
      +".dt-form{border:2px solid #ff8800;border-radius:10px;padding:12px;margin-bottom:10px;background:#fffaf3}"
      +".dt-tit{font-weight:700;font-size:18px;margin-bottom:8px;color:#0a2a4d}"
      +".dt-btns{display:flex;gap:10px}.dt-btns .btn,.dt-btns .btn-primary{flex:1;min-height:48px;font-weight:700}"
      +".doc-aggiungi{width:100%;margin:2px 0 8px;min-height:48px;font-weight:700}"
      +"@media(max-width:620px){.dt-h{display:none}.dt-r{grid-template-columns:1fr 1fr;gap:6px 10px}.dt-n,.dt-s,.dt-az{grid-column:1 / -1}.dt-az{justify-content:flex-start}.dt-c::before{content:attr(data-l) \": \";color:#5b6b7e;font-size:14px}}";
    document.head.appendChild(st);
  }

  /* Restituisce le scadenze scadute o vicine (entro 30 giorni) di una persona. */
  function dipAvvisi(o){
    if(!o)return [];
    const oggi=new Date();oggi.setHours(0,0,0,0);
    /* ⚠️ 19 agosto 2026 — «Visita medica scaduto». Il participio era uno
       solo per tutte e quattro, e su due usciva col genere sbagliato.
       Adesso ogni voce si porta dietro il suo: e' l'unico modo, in
       italiano, di non doverci pensare ogni volta che se ne aggiunge una. */
    const voci=[["Visita medica",o.visita_medica_scadenza,"scaduta"],
                ["Formazione sicurezza",o.formazione_scadenza,"scaduta"],
                ["Documento",o.documento_scadenza,"scaduto"],
                ["Permesso di soggiorno",o.permesso_scadenza,"scaduto"]];
    /* 11 ottobre 2026 — gli attestati, i patentini e gli altri documenti della
       lista libera (colonna `documenti`) fanno avvisi come le quattro voci
       fisse: scaduto o in scadenza entro 30 giorni. */
    docLista(o).forEach(function(d){
      if(d.scadenza)voci.push([d.tipo||"Documento",d.scadenza,docParticipio(d.tipo)]);
    });
    const out=[];
    voci.forEach(function(v){
      if(!v[1])return;
      const d=new Date(String(v[1])+"T00:00:00");
      if(isNaN(d))return;
      const g=Math.round((d-oggi)/86400000);
      if(g<0)out.push({lab:v[0],giorni:g,scaduto:true,fin:v[2]||"scaduto"});
      else if(g<=30)out.push({lab:v[0],giorni:g,scaduto:false,fin:v[2]||"scaduto"});
    });
    /* 16 dic 2026 — PATENTE A CREDITI DELLA PERSONA. Ce l'ha solo chi lavora
       con la sua partita IVA (i dipendenti entrano con quella dell'impresa).
       Sotto 15 crediti non entra in cantiere (art. 27 D.Lgs 81/2008):
       avviso gia' sotto 20, come per la patente dell'impresa nel Riepilogo.
       «testo» = la frase pronta, perche' qui non ci sono giorni da contare. */
    const pc=dipPatCrediti(o);
    if(pc!=null&&pc<15)out.push({lab:"Patente a crediti",scaduto:true,fin:"sotto il minimo ("+pc+(pc===1?" credito":" crediti")+")",testo:"Patente a crediti sotto il minimo ("+pc+(pc===1?" credito":" crediti")+")"});
    else if(pc!=null&&pc<20)out.push({lab:"Patente a crediti",scaduto:false,giorni:null,testo:"Patente a crediti quasi al minimo ("+pc+" crediti)"});
    return out;
  }
  /* chi lavora con la sua partita IVA (contratto «Partita IVA (subappalto)») */
  function dipPiva(tc){ return /partita\s*iva/i.test(String(tc||"")); }
  /* i crediti della persona, solo se conta (non allo studio, solo a P.IVA) */
  function dipPatCrediti(o){
    if(!o||_sqPro()||!dipPiva(o.tipo_contratto))return null;
    if(o.pat_crediti==null||o.pat_crediti==="")return null;
    const c=Number(o.pat_crediti); return isFinite(c)?c:null;
  }
  /* la frase di un avviso che non e' «scaduto» */
  function dipAvvTesto(x){ return x.testo||(x.lab+" fra "+x.giorni+" gg"); }
  /* Pallino riassuntivo da mettere in tabella e nelle card. */
  function dipBadge(o){
    const a=dipAvvisi(o);
    if(!a.length)return '<span class="stato fatto">In regola</span>';
    const scaduti=a.filter(function(x){return x.scaduto;});
    if(scaduti.length)return '<span class="stato da_fare" style="background:#fdecea;color:#b3261e" title="'+esc(scaduti.map(function(x){return x.testo||x.lab;}).join(", "))+'">'+((scaduti.length===1&&scaduti[0].testo)?"Patente sotto il minimo":scaduti.length+' scadut'+(scaduti.length>1?'i':'o'))+'</span>';
    return '<span class="stato da_fare" style="background:#fdf3e3;color:#b26a00" title="'+esc(a.map(dipAvvTesto).join(", "))+'">'+(a.every(function(x){return x.testo;})?"Patente quasi al minimo":"In scadenza")+'</span>';
  }
  /* Legge tutti i campi nuovi dal modulo. Vuoto diventa null, non stringa vuota:
     così le colonne data non danno errore su Postgres. */
  /* 13 agosto 2026 — il costo orario scritto male non deve cancellare quello
     buono. _numIt torna null sia per "casella vuota" (legittimo: nessun costo)
     sia per "abc" o "o22,50" (un refuso). I due casi vanno distinti QUI, se no
     un dito scivolato azzerava il costo con il messaggio "Aggiornato ✔" e da
     quel momento i lavori di quella persona perdevano la manodopera. */
  function dipPatLeggi(){
    const e=$("#d-pat-c"); if(!e)return undefined;
    const t=String(e.value||"").trim(); if(t==="")return null;
    const x=Number(t.replace(",","."));
    return (isFinite(x)&&x>=0)?Math.round(x):undefined;   /* scritto male: non si cancella quello buono */
  }
  function dipCostoStorto(){
    const e=$("#d-costo"); if(!e)return "";
    const t=String(e.value||"").trim();
    if(t==="")return "";                       /* vuoto = nessun costo, legittimo */
    const n=_numIt("#d-costo");
    if(n==null)return "Non ho capito il costo orario: scrivilo come 22,50";
    /* un costo orario sotto zero entrerebbe nel margine dei lavori e lo
       gonfierebbe: le altre due caselle dei soldi i negativi li rifiutano gia' */
    if(n<0)return "Il costo orario non può essere negativo";
    /* 20 nov 2026 — la tariffa al cliente, stesse regole */
    const et=$("#d-tariffa"), tt=et?String(et.value||"").trim():"";
    if(tt!==""){ const nt=_numIt("#d-tariffa"); if(nt==null)return "Non ho capito la tariffa: scrivila come 35,00"; if(nt<0)return "La tariffa non può essere negativa"; }
    return "";
  }
  /* 15 nov 2026 (sesto giro, DIFFICILE 7) — il costo orario: due decimali e una
     domanda quando e' troppo alto. «18,555» restava con tre decimali; «1.000»
     (un «1,000» col punto, o un dito scivolato) diventava 1.000 EUR l'ora senza
     dire niente e gonfiava la manodopera di ogni lavoro. La soglia e la domanda
     stanno qui, una volta sola: le usano la scheda della persona e le ore. */
  const COSTO_ORARIO_ALTO=200;
  function costoOrarioTondo(n){
    if(n==null||n==="")return null;
    return (typeof _cent2==="function")?_cent2(n):Math.round((+n)*100)/100;
  }
  async function costoOrarioSicuro(n){
    if(n==null||!(+n>COSTO_ORARIO_ALTO))return true;
    const t=new Intl.NumberFormat("it-IT",{style:"currency",currency:"EUR",minimumFractionDigits:2,useGrouping:true}).format(+n);
    return await tiChiedi("Hai scritto "+t+" l'ora di costo orario. È giusto?",{si:"Sì, è giusto",no:"No, lo correggo"});
  }
  /* se la colonna tariffa_oraria manca (sql/2026-11-20-collaboratori-tariffa.sql
     non eseguito) si riprova senza e lo si dice: la persona non si perde */
  function _senzaTariffa(error,extra){
    if(!/tariffa_oraria/i.test(String(error&&error.message||"")))return false;
    delete extra.tariffa_oraria;
    toast("La tariffa non è salvata: manca l'aggiornamento del database (sql/2026-11-20-collaboratori-tariffa.sql)");
    return true;
  }
  function dipCampiExtra(){
    const v=function(id){const e=$(id);return e?String(e.value||"").trim():"";};
    /* la vecchia n() e' stata tolta: era una terza copia della regola dei
       numeri e per giunta codice morto, perche' la casella era type="number" e
       la virgola non le arrivava mai. Adesso si usa _numIt come dappertutto. */
    const o=function(x){return x===""?null:x;};
    return {
      mansione:o(v("#d-mansione")),
      /* 13 agosto 2026 — era type="number" col placeholder "Es. 22.50": chi
         scriveva 22,50 come si scrive in italiano si vedeva CANCELLARE il costo
         orario (null in colonna) con il messaggio "Aggiornato ✔", e da quel
         momento i suoi lavori perdevano la manodopera dal margine. */
      /* null vuol dire "nessun costo orario", ed e' legittimo se la casella e'
         VUOTA. Se invece dentro c'e' scritto qualcosa che non e' un numero, il
         null e' un refuso: lo intercetta dipCampiOk, qui sotto, se no si
         cancellava il costo con il messaggio "Aggiornato ✔". */
      costo_orario:costoOrarioTondo(_numIt("#d-costo")),
      /* 20 nov 2026 (si' di Alex) — la tariffa al cliente di questa persona:
         vuota = quella dei Dati azienda (orePortaInParcella) */
      tariffa_oraria:($("#d-tariffa")?costoOrarioTondo(_numIt("#d-tariffa")):undefined),
      visita_medica_scadenza:o(v("#d-visita")),
      formazione_scadenza:o(v("#d-formazione")),
      /* 11 ott 2026 — attestati e corsi non passano da qui: hanno la loro tabella */
      documento_numero:o(v("#d-doc-num")),
      documento_scadenza:o(v("#d-doc-scad")),
      permesso_scadenza:o(v("#d-permesso")),
      data_nascita:o(v("#d-nascita")),
      codice_fiscale:o(v("#d-cf").toUpperCase()),
      email:o(v("#d-email")),
      data_assunzione:o(v("#d-assunzione")),
      tipo_contratto:o(v("#d-contratto")),
      emergenza_nome:o(v("#d-emerg-nome")),
      emergenza_telefono:o(v("#d-emerg-tel")),
      /* 16 dic 2026 — patente a crediti della persona (solo P.IVA, non allo studio).
         Casella che non esiste = undefined = la colonna non si tocca. */
      pat_numero:($("#d-pat-n")?o(v("#d-pat-n")):undefined),
      pat_crediti:dipPatLeggi()
    };
  }
  /* Copia link, WhatsApp e Rimuovi accesso esistono solo se la persona ha un
     codice d'invito: senza codice non c'e' niente da mandare né da revocare. */
  /* il pallino «N nuovi» dei messaggi non letti (chat generale) */
  function dipNuovi(o){
    return o&&o.nuovi?' <span class="stato da_fare" style="background:#fdecea;color:#b3261e;margin-left:6px">'+o.nuovi+(o.nuovi===1?' nuovo messaggio':' nuovi messaggi')+'</span>':'';
  }
  /* 14 nov 2026 (quinto giro, n. 5) — LO STATO DELLA PERSONA, in un posto solo.
     Chi nasce da «＋ Un'altra persona…» nelle ore non ha nessun invito: usciva
     «Invitato» lo stesso. Senza codice d'invito adesso dice «Senza invito». */
  /* 20 nov 2026 (voce Collaboratori) — LA SCHEDA DEL TITOLARE.
     Scegliendo «Alex (io)» nelle ore il gestionale crea la persona del
     titolare (cosi' Giornate e margine contano anche le sue ore). Ma poi in
     elenco era una persona qualsiasi: «Collaboratore · Senza invito» e il
     pulsante «Nuovo invito», cioe' il titolare che invita se stesso, e
     «Messaggi» con se stesso. Adesso quella scheda dice «Tu» e non offre
     invito ne' messaggi. Si riconosce dall'id che Giornate tiene da parte
     (_gIo, js/gest-giornate.js). */
  function dipSonoIo(o){
    try{ const io=(typeof _gIo==="function")?_gIo():""; return !!(o&&io&&io!=="-"&&String(io)===String(o.id)); }catch(e){ return false; }
  }
  function dipStato(o){
    if(dipSonoIo(o))return "Tu";
    if(o&&o.acc==="scaduto")return "Invito scaduto";
    if(o&&o.acc==="tolto")return "Accesso tolto";
    if(o&&o.acc==="rifiutato")return "Ha rifiutato l'invito";
    /* 27 nov 2026: «Invitato» lo diceva anche a chi non aveva ancora ricevuto niente (il codice nasce con la persona): adesso dice la cosa vera */
    return o&&o.attivo?"Attivo":(o&&o.codice?"Non è entrato":"Senza invito");
  }
  /* 18 nov 2026 (voce Squadra) — COME STA DAVVERO L'INVITO.
     Il codice d'invito vale 14 giorni e una volta sola (gest_redeem_invito),
     e «Rimuovi accesso» lo spegne. Ma la scheda diceva «Invitato» e offriva
     «Mandagli l'app» anche con l'invito scaduto o tolto: il link mandato non
     apriva niente. Misurato il 18 nov: 5 inviti in attesa su 5 erano scaduti.
     attivo · invitato · scaduto · tolto · senza */
  const INVITO_GIORNI=14;
  function invitoStato(inv){
    if(!inv||!inv.codice)return "senza";
    if(inv.stato==="attivo")return "attivo";
    if(inv.stato==="revocato")return "tolto";
    if(inv.stato==="rifiutato")return "rifiutato"; /* 28 nov 2026: l'operaio ha premuto Rifiuta */
    const t=Date.parse(inv.created_at||"");
    if(!isNaN(t)&&Date.now()-t>INVITO_GIORNI*86400000)return "scaduto";
    return "invitato";
  }
  /* il link serve solo se l'invito e' vivo (o la persona e' gia' dentro) */
  function invitoVivo(o){ return !!(o&&o.codice&&(o.acc===undefined||o.acc==="attivo"||o.acc==="invitato")); }
  /* INVITO NUOVO (ok di Alex, 18 nov): codice nuovo che vale altri 14 giorni,
     per chi ha l'invito scaduto, l'accesso tolto o non l'ha mai avuto.
     La riga di gest_membri resta la stessa (ruolo e permessi non si perdono);
     chi non ce l'ha nasce coi permessi dell'operaio. */
  async function squadraNuovoInvito(id){
    if(!sb||!sbUid){toast("Devi essere loggato");return;}
    const o=(dipCache||[]).find(x=>String(x.id)===String(id))||{};
    const r=await sb.from("gest_membri").select("id,stato").eq("operatore_id",id).eq("impresa_id",sbUid).limit(1);
    if(r.error){toast("Invito non creato: "+r.error.message);return;}
    const codice=sbRand();
    if(r.data&&r.data.length){
      if(r.data[0].stato==="attivo"){toast("Ha già l'app attiva: non serve un invito nuovo");renderDip();return;}
      const u=await sb.from("gest_membri").update({codice,stato:"invitato",membro_id:null,created_at:new Date().toISOString()})
        .eq("id",r.data[0].id).eq("impresa_id",sbUid).select("id");
      if(u.error){toast("Invito non creato: "+u.error.message);return;}
      if(!u.data||!u.data.length){toast("Invito non creato: nessuna riga modificata. Riprova.");return;}
    }else{
      const permessi={};PERMS.forEach(p=>permessi[p.key]=RUOLO_PRESET.operaio.includes(p.key));
      const i=await sb.from("gest_membri").insert({impresa_id:sbUid,operatore_id:id,codice,stato:"invitato",ruolo:"operaio",permessi}).select("id");
      if(i.error){toast("Invito non creato: "+i.error.message);return;}
    }
    await renderDip();
    toast("Invito nuovo pronto: vale "+INVITO_GIORNI+" giorni ✔");
    const link=inviteLink(codice);
    mostraQrInvito(link,o.nome||"","https://wa.me/?text="+encodeURIComponent(sqTestoInvito(link)));
  }
  function dipVoci(o){
    /* il titolare: niente messaggi con se stesso, niente invito a se stesso */
    if(dipSonoIo(o))return [{lab:"✏ Modifica",action:"sq-edit",data:{id:o.id}},{sep:true},{lab:"🗑 Elimina",action:"sq-del",data:{id:o.id},del:true}];
    const v=[{lab:"\ud83d\udcac Messaggi"+(o.nuovi?" ("+o.nuovi+")":""),action:"chat-squadra",data:{id:o.id,nome:o.nome||""}},
             {lab:"✏ Modifica",action:"sq-edit",data:{id:o.id}}];
    const vivo=invitoVivo(o);
    if(vivo){
      v.push({lab:"🔗 Copia link",action:"sq-copy",data:{link:o.link}});
      v.push({lab:"💬 Invia su WhatsApp",action:"sq-wa",data:{wa:o.wa}});
      /* 5 set 2026 — il QR: in cantiere non si scrive un indirizzo a mano e
         non sempre si ha il numero. Si inquadra e si e' dentro. */
      v.push({lab:"📷 Mostra il QR",action:"sq-qr",data:{link:o.link,nome:o.nome||""}});
      v.push({sep:true});
      v.push({lab:"🚫 Rimuovi accesso",action:"sq-revoca",data:{id:o.id,nome:o.nome},del:true});
      /* 30 nov 2026 (Alex: «l'operaio si cancella dalla app, il capo no»): il capo cancella l'ACCOUNT
         dell'operaio che non lavora piu' per lui. Solo se l'app e' attiva (account vero). Lato server: elimina-operaio.js */
      if(o.attivo)v.push({lab:"🗑 Elimina account",action:"sq-del-account",data:{id:o.id,nome:o.nome||""},del:true});
    }
    /* 12 agosto 2026 (sera) — c'era solo «Rimuovi accesso», che toglie la
       password ma lascia la persona in elenco per sempre. */
    if(!vivo){
      /* 18 nov 2026 — invito scaduto, accesso tolto o mai invitata: il link
         vecchio non apre niente, quindi non si offre; si offre quello nuovo */
      v.push({lab:"📨 Nuovo invito",action:"sq-invito",data:{id:o.id}});
      v.push({sep:true});
    }
    v.push({lab:"🗑 Elimina",action:"sq-del",data:{id:o.id},del:true});
    return v;
  }
  function dipCard(o){
    const av=dipAvvisi(o);
    const scaduti=av.filter(x=>x.scaduto);
    /* la barretta dice lo stato dei documenti senza dover leggere:
       rossa se qualcosa è già scaduto, arancione se sta per scadere */
    const tono=scaduti.length?"t-err":(av.length?"t-attesa":(o.attivo?"t-ok":"t-neutro"));
    /* 7 nov 2026 — scaduto = problema vero = rosso (classe nota-scaduta, css in gestionale-stile.css) */
    const nota=scaduti.length
      ? '<span class="nota-scaduta"></span>'+"⚠ "+esc(scaduti.length===1
                 ? (scaduti[0].lab+" "+scaduti[0].fin)
                 : (scaduti.map(x=>x.lab).join(", ")+" scaduti"))
      : (av.length?"⏳ "+esc(av.map(dipAvvTesto).join(", ")):"");
    return schedaJob({
      tono, titolo:esc(o.nome),
      destra:`<span class="stato ${o.attivo?"fatto":"bozza"}">${dipStato(o)}</span>`+dipNuovi(o),
      meta:[o.mansione?"👷 "+esc(o.mansione):"", o.telefono?"📞 "+esc(o.telefono):""],
      nota, azioni:dipVoci(o)
    });
  }
  /* ===== 12 agosto 2026 (sera) — I PERMESSI ADESSO FANNO QUALCOSA =====
     Queste sette caselle si spuntavano e si salvavano, ma nell'app
     dell'operaio (gestionale-operatore.html) se ne leggevano solo TRE: lavori,
     clienti, fatture. Le altre quattro erano decorazione: togliendo la spunta
     a «Pagamenti» l'operaio poteva lo stesso spendere sulla carta aziendale.
     Adesso comandano tutte e sette, e sotto ognuna c'e' scritto cosa fa: una
     casella che non spieghi non la usa nessuno, o si usa male. */
  /* 13 agosto 2026 — le descrizioni dicevano cose che il telefono non faceva.
     «Foto» prometteva «quelle che carichi tu le vede comunque»: vero nell'app,
     falso sul database, dove la regola di lettura chiedeva la spunta. Adesso
     le due cose combaciano (vedi sql/gest-permessi-collaboratori.sql), e qui
     sotto c'e' scritto anche quali caselle da sole non aprono niente. */
  const PERMS=[
    {key:"lavori",    label:"Lavori",     d:"Vede l'agenda e le scadenze, apre i lavori e li segna fatti. Vede anche le sue giornate del mese.", sez:true},
    {key:"clienti",   label:"Clienti",    d:"Vede l'elenco dei clienti con i recapiti.", sez:true},
    {key:"fatture",   label:"Fatture",    d:"Vede le fatture e può allegare la fattura in PDF.", sez:true},
    {key:"pagamenti", label:"Pagamenti",  d:"Vede la sua carta aziendale e registra le spese.", sez:true},
    {key:"calendario",label:"Calendario", d:"Può girare fra i giorni e i mesi. Senza, vede solo oggi. Va insieme a Lavori."},
    {key:"foto",      label:"Foto",       d:"Può aggiungere foto e video. Quelle che carichi tu le vede comunque. Va insieme a Lavori."},
    {key:"note",      label:"Note",       d:"Può scrivere cosa ha fatto sul lavoro. Senza, le legge e basta. Va insieme a Lavori."},
    /* 15 agosto 2026 — il rapportino di fine giornata. Chi ce l'ha scrive le
       ore di TUTTA la squadra su quel lavoro, quindi vede anche i nomi dei
       colleghi (solo i nomi: costo orario, documenti e recapiti restano
       chiusi, vedi sql/gest-squadra-nomi.sql). Va data a chi in cantiere
       tiene il conto delle ore, di solito il capo squadra. */
    {key:"rapportini",label:"Rapportini", d:"Può scrivere il rapportino di fine giornata: le ore di tutta la squadra su quel lavoro, i materiali usati. Vede i nomi dei colleghi, e solo i nomi. Va insieme a Lavori."},
    /* 24 nov 2026 — uscite e rientri dei mezzi dall'app (js/op-mezzi.js) */
    {key:"mezzi",     label:"Mezzi",      d:"Dalla sua app prende un mezzo e lo riporta, scrivendo i km. Vede solo nome, targa, km e chi ce l'ha."}
  ];
  const RUOLO_PRESET={operaio:["calendario","lavori","foto","note","mezzi"],preposto:["calendario","lavori","foto","note","clienti","rapportini","mezzi"],segretaria:["calendario","lavori","foto","note","clienti","fatture","pagamenti"]};
  /* 20 nov 2026 (studio, voce Collaboratori) — I PERMESSI DETTI DA STUDIO.
     Le descrizioni parlavano di «lavori», «squadra», «materiali» e due righe
     dicevano «Va insieme a Lavori» sotto una casella che allo studio si chiama
     «Pratiche». E «Pagamenti» apriva la carta aziendale, che lo studio non ha
     (la voce Carte e' nascosta): la casella si nasconde e il ruolo non la
     accende. Il valore salvato non cambia nome: lo legge l'app. */
  const PERMS_D_PRO={
    lavori:"Vede l'agenda e le scadenze, apre le pratiche che gli assegni e le segna fatte. Vede anche le sue giornate del mese.",
    calendario:"Può girare fra i giorni e i mesi. Senza, vede solo oggi. Va insieme a Pratiche.",
    foto:"Può aggiungere foto e video del sopralluogo. Quelle che carica lui le vede comunque. Va insieme a Pratiche.",
    note:"Può scrivere cosa ha fatto sulla pratica. Senza, le legge e basta. Va insieme a Pratiche.",
    rapportini:"Può scrivere il resoconto della giornata: le ore di chi ci ha lavorato su quella pratica. Vede i nomi dei colleghi, e solo i nomi. Va insieme a Pratiche."
  };
  function permDescr(p){ return (_sqPro()&&PERMS_D_PRO[p.key])||p.d; }
  /* 28 nov 2026 (sessione 9): allo studio «Rapportini» si chiama «Resoconti» (come nelle Giornate) */
  function permNome(p){ return (_sqPro()&&p.key==="rapportini")?"Resoconti":p.label; }
  function permNascosto(k){ return _sqPro()&&(k==="pagamenti"||k==="mezzi"); }
  function applyRuoloPreset(){
    const on=RUOLO_PRESET[$("#d-ruolo").value]||[];
    $$("#d-perms input[data-perm]").forEach(ch=>ch.checked=on.includes(ch.dataset.perm)&&!permNascosto(ch.dataset.perm));
    permAvviso();
  }
  /* l'avviso vivo sotto le caselle: Calendario, Foto e Note da sole non aprono
     nessuna schermata, e chi le aveva soltanto trovava il lucchetto senza che
     questa scheda glielo avesse mai detto. */
  function permAvviso(){
    const box=$("#d-perms-avviso"); if(!box)return;
    const on={};$$("#d-perms input[data-perm]").forEach(ch=>on[ch.dataset.perm]=ch.checked);
    const sezioni=PERMS.filter(p=>p.sez&&on[p.key]).map(permNome);
    const spente=PERMS.filter(p=>!p.sez&&on[p.key]).map(permNome);
    let t="";
    if(!sezioni.length&&!spente.length) t="⚠️ Senza nessuna spunta questa persona apre l'app e trova il lucchetto.";
    else if(!sezioni.length) t="⚠️ "+spente.join(" e ")+": da sole non aprono nessuna schermata. Accendi anche "+(_sqPro()?"<b>Pratiche</b>, Clienti o Fatture":"<b>Lavori</b>, Clienti, Fatture o Pagamenti")+", se no trova il lucchetto.";
    else if(on.pagamenti&&sezioni.length===1) t="Vedrà solo la sua carta aziendale: niente agenda, niente lavori.";
    else if((on.calendario||on.foto||on.note)&&!on.lavori) t=_sqPro()?"Calendario, Foto e Note lavorano dentro la scheda di una pratica: senza <b>Pratiche</b> restano spente.":"Calendario, Foto e Note lavorano dentro la scheda di un lavoro: senza <b>Lavori</b> restano spente.";
    box.innerHTML=t;box.style.display=t?"":"none";
  }
  /* la persona creata da un tentativo il cui invito non è partito: serve a
     non doppiarla al secondo Aggiungi (vedi squadraAdd). Si azzera ogni
     volta che si apre il modulo, così una scheda nuova riparte pulita. */
  let _sqOpAppenaCreato=null;
  /* ============================================================
     APRIRE LA SCHEDA DI UNA PERSONA — 14 agosto 2026 (notte)

     ⚠️ Prima si apriva con quello che c'era in `dipCache`, e dipCache si
     riempie SOLO quando la sezione Squadra viene ridisegnata. Il "render
     pigro" (vedi il clic sui tab) ridisegna una sezione solo se è segnata
     "da rifare": «squadra» non sta fra quelle che si rifanno sempre. Quindi
     entri in Squadra una volta, esci, rientri — e i dati sono ancora quelli
     di quando sei entrato la prima volta.

     Il giro che fa male: cambi il costo orario dal telefono; sul computer la
     scheda mostra ancora quello vecchio perché era già caricata; correggi il
     numero di telefono e premi Aggiorna; e il costo vecchio SI RISCRIVE
     SOPRA a quello nuovo. In silenzio — e il costo orario entra nel margine
     di ogni lavoro.

     Riprodotto il 14 agosto: nel database 18,125 e nella casella 35.

     Adesso, prima di aprirla, la persona si rilegge dal database. È UNA
     lettura sola, e solo quando apri davvero una scheda: non tocca il conto
     delle letture all'ingresso nel reparto.

     Se la rilettura non riesce (rete giù, in cantiere succede) la scheda si
     apre lo stesso con quello che c'è — bloccarla sarebbe peggio — ma lo
     DICE, invece di far credere che quei numeri siano quelli veri.
     ============================================================ */
  async function squadraApri(id){
    const cache=(dipCache||[]).find(d=>String(d.id)===String(id));
    if(!sb||!sbUid)return squadraForm(cache);
    let fresco=null,guasto=false;
    try{
      const {data,error}=await sb.from("gest_operatori").select("*").eq("id",id).maybeSingle();
      if(error)guasto=true;
      else if(data)fresco=data;
      else if(!cache){toast("Persona non trovata");return;}
    }catch(e){guasto=true;}
    let docsFreschi=null;
    if(fresco){
      try{
        const rd=await sb.from("gest_operatore_documenti").select("*").eq("operatore_id",id);
        if(rd.error)guasto=true;else docsFreschi=rd.data||[];
      }catch(e){guasto=true;}
      if(docsFreschi)fresco.docs=docsFreschi;
    }
    if(fresco){
      /* la cache tiene ruolo e permessi, che stanno su gest_membri e non
         arrivano da questa lettura: si parte da quella e ci si sovrascrive
         sopra quello appena letto. */
      const i=(dipCache||[]).findIndex(d=>String(d.id)===String(id));
      if(i>=0)dipCache[i]=Object.assign({},dipCache[i],fresco);
    }
    const op=fresco?Object.assign({},cache||{},fresco):cache;
    if(!op){toast("Persona non trovata");return;}
    squadraForm(op,guasto);
  }
  function squadraForm(op,vecchi){
    _sqOpAppenaCreato=null;
    const isNew=!op;op=op||{};
    const apriSic=(dipAvvisi(op).length||docLista(op).length||docVecchie(op).length)?" open":"";
    /* Modulo lungo -> finestra grande a due colonne, come lavoro e preventivo.
       A sinistra la persona e i suoi documenti, a destra cosa vede sul telefono
       e l'anagrafica. Sotto i 900px torna una colonna sola. */
    openSheetGrande(isNew?"Nuova persona":"Modifica persona",
      `<div class="sh-cols"><div class="sh-col">
${vecchi?`
      <div class="sh-b" style="background:#fff4e5;border:2px solid #ffd9a0">
        <div style="font-size:15px;line-height:1.6;color:#7a4b00">
          <b>Non sono riuscito a rileggere questa persona.</b><br>
          Quello che vedi qui sotto potrebbe essere vecchio: se qualcuno l'ha
          cambiata da un altro telefono, salvando adesso riscriveresti sopra.
          Se puoi, chiudi e riprova quando la connessione torna.
        </div>
      </div>`:""}
      <div class="sh-b">
        <div class="sh-tit">Chi \u00e8</div>
        <div class="field"><label>Nome</label><input id="d-nome" value="${esc(op.nome||"")}" placeholder="Es. Wahid"></div>
        <div class="field"><label>Telefono</label><input id="d-tel" type="tel" value="${esc(op.telefono||"")}" placeholder="Es. 333 1234567"></div>
        <!-- 28 nov 2026 (foto approvata): l'email sale sotto Telefono, serve per l'invito (gest_inviti_per_me) -->
        <div class="field"><label>Email</label><input id="d-email" type="email" value="${esc(op.email||"")}" placeholder="nome@email.it" autocomplete="off"><div style="font-size:14px;color:var(--muted);margin-top:5px">Serve per l'invito: quando si registra nella app trova già il tuo invito.</div></div>
        <div class="row2">
          <div class="field"><label>Mansione in cantiere</label>
            <input id="d-mansione" list="d-mansioni-list" value="${esc(op.mansione||"")}" placeholder="Es. Muratore">
            <datalist id="d-mansioni-list">${(_sqPro()?MANSIONI_PRO:MANSIONI).map(m=>`<option value="${m}"></option>`).join("")}</datalist></div>
          <div class="field"><label>Costo orario (\u20ac)</label>
            <input id="d-costo" type="text" inputmode="decimal" value="${op.costo_orario!=null&&op.costo_orario!==""?esc(_numTesto(op.costo_orario)):""}" placeholder="Es. 22,50" data-euro></div>
        </div>
        <div class="row2">
          <div class="field"><label>Tariffa al cliente (\u20ac l'ora)</label>
            <input id="d-tariffa" type="text" inputmode="decimal" value="${op.tariffa_oraria!=null&&op.tariffa_oraria!==""?esc(_numTesto(op.tariffa_oraria)):""}" placeholder="${_sqPro()?"Es. 35,00":"Es. 30,00"}" data-euro></div>
          <div></div>
        </div>
        <div class="sh-nota">Il <b>costo orario</b> è quanto ti costa un'ora sua. La <b>tariffa</b> è quanto la fai pagare al cliente quando porti le sue ore ${_sqPro()?"nella parcella":"nel preventivo"}: se la lasci vuota vale quella dei Dati azienda.</div>
        ${dipSonoIo(op)?'<div class="sh-nota" style="font-size:15px">Questa scheda sei tu, il titolare: le tue ore entrano nel margine. Tu vedi già tutto, quindi qui non servono invito e permessi.</div>':''}
      </div>

      <div class="sh-b">
        <details${apriSic}>
          <summary class="sh-tit sh-tit--click">${_sqPro()?"\ud83d\udcc4 Documenti e scadenze":"\ud83e\uddba Documenti e sicurezza"}</summary>
          <div class="row2">
            <div class="field"><label>Visita medica \u2014 scade il</label><input id="d-visita" type="date" value="${esc(op.visita_medica_scadenza||"")}"></div>
            <div class="field"><label>Formazione sicurezza \u2014 scade il</label><input id="d-formazione" type="date" value="${esc(op.formazione_scadenza||"")}"></div>
          </div>
          ${docBlocco(op)}
          <div class="row2">
            <div class="field"><label>Documento \u2014 numero</label><input id="d-doc-num" value="${esc(op.documento_numero||"")}" placeholder="Es. CA12345AB"></div>
            <div class="field"><label>Documento \u2014 scade il</label><input id="d-doc-scad" type="date" value="${esc(op.documento_scadenza||"")}"></div>
          </div>
          <div class="field"><label>Permesso di soggiorno \u2014 scade il</label><input id="d-permesso" type="date" value="${esc(op.permesso_scadenza||"")}"></div>
          <div class="sh-nota">Il permesso serve solo per lavoratori extra UE. Lascia vuoto se non serve.</div>
        </details>
      </div>

      </div><div class="sh-col">

      <div class="sh-b"${dipSonoIo(op)?' style="display:none"':''}>
        <div class="sh-tit">Cosa vede sul telefono</div>
        ${(!isNew&&op.acc&&op.acc!=="attivo"&&op.acc!=="invitato")?`<p class="sh-nota" style="margin:0 0 10px;font-size:15px;background:#fff4e5;color:#8a4b00;border-radius:10px;padding:10px 12px">${op.acc==="senza"?"Non ha ancora l'app: ruolo e permessi valgono dopo che premi <b>Nuovo invito</b> sulla sua scheda.":(op.acc==="rifiutato"?"Ha rifiutato l'invito. Se è stato un errore premi <b>Nuovo invito</b> sulla sua scheda.":op.acc==="tolto"?"Le hai tolto l'accesso: dal telefono non entra. Per ridarglielo premi <b>Nuovo invito</b> sulla sua scheda.":"L'invito è scaduto (vale 14 giorni): premi <b>Nuovo invito</b> sulla sua scheda.")}</p>`:""}
        <div class="field"><label>Ruolo nell'app</label><select id="d-ruolo">
          <option value="operaio">${sqRuoloNome("operaio")}</option>
          <option value="preposto">${sqRuoloNome("preposto")}</option>
          <option value="segretaria">${sqRuoloNome("segretaria")}</option></select></div>
        <div class="field"><label>Permessi</label><div id="d-perms">
          ${PERMS.map(p=>`<label class="perm-row"${permNascosto(p.key)?' style="display:none"':''}><span><b>${permNome(p)}</b><small>${permDescr(p)}</small></span><input type="checkbox" data-perm="${p.key}"></label>`).join("")}</div>
          <p class="sh-nota" id="d-perms-avviso" style="margin:10px 0 0;display:none;font-size:15px;background:#fff4e5;color:#8a4b00;border-radius:10px;padding:10px 12px"></p>
          <p class="sh-nota" style="margin:10px 0 0">Decide cosa vede e cosa può fare <b>dal telefono</b>. Le prime ${_sqPro()?"tre":"quattro"} aprono una schermata; le altre quattro cambiano cosa può fare dentro. Il ruolo qui sopra riempie le caselle con la scelta più comune: poi le cambi come vuoi.</p></div>
      </div>

      <div class="sh-b">
        <details>
          <summary class="sh-tit sh-tit--click">\ud83d\udc64 Dati anagrafici e contratto</summary>
          <div class="row2">
            <div class="field"><label>Data di nascita</label><input id="d-nascita" type="date" value="${esc(op.data_nascita||"")}"></div>
            <div class="field"><label>Codice fiscale</label><input id="d-cf" value="${esc(op.codice_fiscale||"")}" style="text-transform:uppercase" placeholder="Es. RSSMRA80A01H501U"></div>
          </div>
          <div class="row2">
            <div class="field"><label>Data di assunzione</label><input id="d-assunzione" type="date" value="${esc(op.data_assunzione||"")}"></div>
            <div class="field"><label>Tipo di contratto</label>
              <input id="d-contratto" list="d-contratti-list" value="${esc(op.tipo_contratto||"")}" placeholder="Es. Tempo indeterminato">
              <datalist id="d-contratti-list">${(_sqPro()?CONTRATTI_PRO:CONTRATTI).map(c=>`<option value="${c}"></option>`).join("")}</datalist></div>
          </div>
          <div class="row2">
            <div class="field"><label>In emergenza chiamare</label><input id="d-emerg-nome" value="${esc(op.emergenza_nome||"")}" placeholder="Es. Maria (moglie)"></div>
            <div class="field"><label>Telefono di emergenza</label><input id="d-emerg-tel" type="tel" value="${esc(op.emergenza_telefono||"")}" placeholder="Es. 333 7654321"></div>
          </div>
        </details>
      </div>
      ${_sqPro()?"":`
      <div class="sh-b" id="d-pat-b"${dipPiva(op.tipo_contratto)?"":' hidden'}>
        <div class="sh-tit">🛡️ Patente a crediti</div>
        <div class="row2">
          <div class="field"><label>Numero patente</label><input id="d-pat-n" value="${esc(op.pat_numero||"")}" placeholder="Come sul portale INL"></div>
          <div class="field"><label>Crediti attuali</label><input type="number" id="d-pat-c" inputmode="numeric" min="0" max="100" value="${op.pat_crediti!=null?op.pat_crediti:""}" placeholder="30" style="max-width:160px"></div>
        </div>
        <div id="d-pat-avv"></div>
        <div class="sh-nota">Esce solo per chi lavora con la sua partita IVA. <b class="az-rosso">Sotto 15 non può entrare in cantiere</b>. Il Riepilogo ti avvisa già sotto 20.</div>
      </div>`}

      </div></div>`,
      ctrTastoHTML('operatore')
      +`<button class="btn b-cancel" data-action="close">Annulla</button>
       <button class="btn-primary b-save" data-action="${isNew?"sq-add":"sq-save"}" data-id="${op.id||""}">${isNew?"Aggiungi":"Salva"}</button>`);
    ctrAscolta('operatore');
    docInizia(isNew?null:op);
    $("#d-ruolo").onchange=applyRuoloPreset;
    /* 16 dic 2026 — patente a crediti: il riquadro c'e' solo per la partita IVA */
    (function(){
      const b=$("#d-pat-b"),c=$("#d-contratto"),n=$("#d-pat-c"),a=$("#d-pat-avv");
      if(!b||!c)return;
      const avv=function(){
        if(!a)return;
        const t=String(n&&n.value||"").trim(),x=Number(t);
        a.innerHTML=(t===""||!isFinite(x))?"":(x<15?'<div class="sqg-avv rosso" style="margin-top:10px">⚠️ Patente sotto il minimo — '+x+(x===1?' credito':' crediti')+'</div>':(x<20?'<div class="sqg-avv giallo" style="margin-top:10px">⚠️ Patente quasi al minimo — '+x+' crediti</div>':""));
      };
      c.addEventListener("input",function(){ b.hidden=!dipPiva(c.value); });
      if(n)n.addEventListener("input",avv);
      avv();
    })();
    $$("#d-perms input[data-perm]").forEach(ch=>ch.addEventListener("change",permAvviso));
    if(isNew){applyRuoloPreset();}
    else{
      /* 14 agosto 2026 — la tendina si tiene il ruolo che trova.
         Prima: `$("#d-ruolo").value = op.ruolo`. Se nel database c'era un
         valore che non e' una delle tre voci (una maiuscola, uno spazio,
         una parola vecchia), il browser non trova l'opzione e mette il
         valore a "": la tendina si apriva IN BIANCO e il primo Salva
         scriveva davvero un ruolo vuoto. E il ruolo conta: "segretaria"
         vede tutte le pratiche dello studio, gli altri solo le proprie.
         Adesso il valore che non conosciamo diventa una voce sua, scritta
         com'e', cosi' si vede e non si perde. */
      if(op.ruolo){
        const _sr=$("#d-ruolo");
        if(_sr&&![..._sr.options].some(o=>o.value===op.ruolo)){
          const _o=document.createElement("option");
          _o.value=op.ruolo;_o.textContent=op.ruolo+" (ruolo non previsto)";
          _sr.insertBefore(_o,_sr.firstChild);
        }
        if(_sr)_sr.value=op.ruolo;
      }
      const perms=op.permessi||{};
      $$("#d-perms input[data-perm]").forEach(ch=>ch.checked=!!perms[ch.dataset.perm]);
      permAvviso();
    }
  }
  async function ensureMestiere(){
    const {data}=await sb.from("gest_mestieri").select("id").limit(1);
    if(data&&data.length)return data[0].id;
    const {data:m,error}=await sb.from("gest_mestieri").insert({user_id:sbUid,nome:"Squadra",icona:"🛠️",colore:"#2e629e",ordine:0}).select().single();
    if(error)throw error;
    return m.id;
  }
  async function squadraAdd(){
    const nome=$("#d-nome").value.trim();if(!nome){campoManca($("#d-nome"),"Manca il nome: scrivilo qui.");return;}
    if(!sbUid){toast("Devi essere loggato");return;}
    const telefono=$("#d-tel")?$("#d-tel").value.trim():"";
    /* 14 agosto 2026 — un ruolo vuoto non si scrive mai (vedi squadraForm) */
    const ruolo=($("#d-ruolo")&&$("#d-ruolo").value)?$("#d-ruolo").value:"operaio";
    const permessi={};$$("#d-perms input[data-perm]").forEach(ch=>permessi[ch.dataset.perm]=ch.checked);
    const mestiere_id=curMestiere();
    if(!mestiere_id){toast("Apri un reparto prima di aggiungere una persona");return;}
    const _costoKo=dipCostoStorto(); if(_costoKo){toast(_costoKo);return;}
    /* DIFFICILE 7: sopra i 200 EUR l'ora prima si chiede */
    if(!(await costoOrarioSicuro(costoOrarioTondo(_numIt("#d-costo"))))){ const _ec=$("#d-costo"); if(_ec){ try{_ec.focus();_ec.select();}catch(_){} } return; }
    if(docNonSalvato()){toast("Hai scritto un attestato ma non l'hai salvato: premi Salva sotto la tabella, oppure Annulla.");return;}
    const extra=dipCampiExtra();
    /* ⚠️ I DOPPIONI QUANDO L'INVITO NON PARTE — 14 agosto 2026.
       Qui si scrive in due tabelle: prima la persona (gest_operatori), poi
       il suo invito (gest_membri). Se la seconda non riesce — la rete che
       cade a metà, il caso di tutti i giorni in cantiere — la persona
       resta scritta e la funzione esce con «Errore invito».
       Chi legge quel messaggio ripreme Aggiungi, ed ecco il DOPPIONE:
       riprodotto, due tentativi = due «Mario Bianchi» in squadra, uno dei
       quali senza accesso. Poi bisogna capire quale eliminare.
       Adesso la persona appena creata si tiene da parte: al secondo
       tentativo non se ne fa un'altra, si riprova solo l'invito. */
    /* 18 nov 2026 (voce Squadra) — IL DOPPIONE, come per i clienti (17 nov).
       Due «Mario Bianchi» in squadra non si distinguono in Giornate e nelle
       tendine «Chi ci va». Avvisa e non blocca: due persone con lo stesso
       nome esistono davvero. Non si chiede al secondo tentativo dello stesso
       salvataggio (_sqOpAppenaCreato). */
    if(!_sqOpAppenaCreato&&typeof window.tiChiedi==="function"){
      const _n=x=>String(x||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\s+/g," ").trim();
      const _gia=(typeof dipCache!=="undefined"?dipCache:[]).find(x=>_n(x.nome)===_n(nome));
      if(_gia){
        const _dove=_gia.telefono&&/\d/.test(_gia.telefono)?"Quella che hai già ha il telefono "+_gia.telefono+".\n":"";
        if(!(await window.tiChiedi(_dove+"Se è la stessa persona, torna indietro e apri la sua scheda.",
          {titolo:"C'è già una persona che si chiama «"+String(_gia.nome).slice(0,80)+"»",si:"È un'altra: aggiungila",no:"Torno indietro"})))return;
      }
    }
    let opId=_sqOpAppenaCreato;
    if(!opId){
      let {data:op,error}=await sb.from("gest_operatori").insert(Object.assign({user_id:sbUid,mestiere_id,nome,telefono:telefono||null},extra)).select().single();
      /* paracadute: colonna della tariffa non ancora nel database */
      if(error&&_senzaTariffa(error,extra)){ ({data:op,error}=await sb.from("gest_operatori").insert(Object.assign({user_id:sbUid,mestiere_id,nome,telefono:telefono||null},extra)).select().single()); }
      if(error){toast("Errore: "+error.message);return;}
      opId=op.id;
      _sqOpAppenaCreato=opId;
    }else{
      /* la persona c'era già dal tentativo di prima: si aggiorna, se nel
         frattempo ha corretto il nome o il telefono */
      await sb.from("gest_operatori").update(Object.assign({nome,telefono:telefono||null},extra)).eq("id",opId).eq("user_id",sbUid);
    }
    const errDoc=await docScriviNuovi(opId);
    if(errDoc){toast("La persona è salvata ma gli attestati no: "+errDoc+". Premi di nuovo Aggiungi per riprovare.");return;}
    const codice=sbRand();
    const {error:e2}=await sb.from("gest_membri").insert({impresa_id:sbUid,operatore_id:opId,codice,stato:"invitato",ruolo,permessi});
    if(e2){
      toast("«"+nome+"» è salvata, ma l'invito non è partito: "+e2.message
        +". Premi di nuovo Aggiungi per riprovare solo l'invito — la persona non viene doppiata.");
      return;
    }
    _sqOpAppenaCreato=null;
    closeSheet();renderDip();toast("Persona aggiunta, invito creato ✔");
  }
  async function squadraSave(id){
    if(!id)return;
    const nome=$("#d-nome").value.trim();if(!nome){campoManca($("#d-nome"),"Manca il nome: scrivilo qui.");return;}
    if(!sbUid){toast("Devi essere loggato");return;}
    const telefono=$("#d-tel")?$("#d-tel").value.trim():"";
    /* 14 agosto 2026 — un ruolo vuoto non si scrive mai (vedi squadraForm) */
    const ruolo=($("#d-ruolo")&&$("#d-ruolo").value)?$("#d-ruolo").value:"operaio";
    const permessi={};$$("#d-perms input[data-perm]").forEach(ch=>permessi[ch.dataset.perm]=ch.checked);
    const _costoKo=dipCostoStorto(); if(_costoKo){toast(_costoKo);return;}
    /* DIFFICILE 7: sopra i 200 EUR l'ora prima si chiede */
    if(!(await costoOrarioSicuro(costoOrarioTondo(_numIt("#d-costo"))))){ const _ec=$("#d-costo"); if(_ec){ try{_ec.focus();_ec.select();}catch(_){} } return; }
    if(docNonSalvato()){toast("Hai scritto un attestato ma non l'hai salvato: premi Salva sotto la tabella, oppure Annulla.");return;}
    const extra=dipCampiExtra();
    let {data:okOp,error}=await sb.from("gest_operatori").update(Object.assign({nome,telefono:telefono||null},extra)).eq("id",id).eq("user_id",sbUid).select("id");
    if(error&&_senzaTariffa(error,extra)){ ({data:okOp,error}=await sb.from("gest_operatori").update(Object.assign({nome,telefono:telefono||null},extra)).eq("id",id).eq("user_id",sbUid).select("id")); }
    if(error){toast("Errore: "+error.message);return;}
    if(!okOp||!okOp.length){toast("Non salvato: nessuna riga modificata. Riprova.");return;}
    const {data:okMem,error:e2}=await sb.from("gest_membri").update({ruolo,permessi}).eq("operatore_id",id).eq("impresa_id",sbUid).select("operatore_id");
    if(e2){toast("Errore permessi: "+e2.message);return;}
    closeSheet();renderDip();
    /* 18 nov 2026 — chi non ha mai avuto un invito non ha la riga dei permessi:
       non e' un errore («Salvato, ma ruolo e permessi non aggiornati» usciva a
       ogni Salva). Si dice cosa manca davvero. */
    if((!okMem||!okMem.length)&&!dipSonoIo({id:id})){toast("Aggiornato ✔ — non ha ancora l'app: ruolo e permessi valgono dopo «Nuovo invito»");return;}
    toast("Aggiornato ✔");
  }

  /* ============================================================
     12 agosto 2026 (sera) — LE PERSONE SI POSSONO ELIMINARE

     Era l'unica anagrafica del gestionale senza «Elimina»: c'era «Rimuovi
     accesso», che toglie la password ma lascia la persona nell'elenco per
     sempre. Chi ha avuto dieci operai in tre anni si ritrova dieci schede da
     scorrere ogni volta, e le loro scadenze — visita medica, formazione,
     permesso di soggiorno — continuano a comparire in cima al Riepilogo come
     se fossero ancora in ditta. Per questo la categoria «Persone» del Cestino
     non si e' mai riempita: non si poteva mettere via niente.

     COSA NON SI TOCCA, e perche':
       - le ORE registrate restano. Sono il costo della manodopera dei lavori
         gia' chiusi: cancellarle cambierebbe il margine di lavori vecchi.
       - le FOTO e i VIDEO che ha caricato restano: sono la storia del cantiere.
       - i LAVORI a suo nome restano, ma perdono il nome di chi li seguiva.
     Tutto questo si dice PRIMA, coi numeri veri, non dopo.
     ============================================================ */
  async function dipElimina(id){
    if(!sb||!sbUid){toast("Devi essere loggato");return;}
    const o=(dipCache||[]).find(x=>String(x.id)===String(id))||{};
    const nome=o.nome||"questa persona";
    let ore=0,lav=0,file=0,incerto=false;
    const _n=async function(tab,col,val){
      try{
        const {count,error}=await sb.from(tab).select("id",{count:"exact",head:true})
          .eq("user_id",sbUid).eq(col,val);
        if(error){incerto=true;return 0;}
        return count||0;
      }catch(e){incerto=true;return 0;}
    };
    /* ha l'accesso dal telefono? Non ci si puo' fidare di dipCache: li' dentro
       il codice d'invito non viene copiato, quindi si guarda la tabella vera.
       Si tiene da parte anche lo stato di adesso: se piu' avanti l'eliminazione
       fallisce bisogna rimettere l'accesso ESATTAMENTE com'era (poteva essere
       "invitato", non per forza "attivo"). */
    let statoPrima=null, membroLetto=false, statoLetto=false;
    const _haAccesso=async function(){
      try{
        const {data:m,error}=await sb.from("gest_membri").select("operatore_id,stato")
          .eq("impresa_id",sbUid).eq("operatore_id",id).limit(1);
        /* se la tabella degli accessi non esiste proprio (gestionale vecchio,
           nessuno e' mai stato invitato) allora la risposta e' certa: nessun
           accesso. Se invece e' la rete a non rispondere non si sa niente, e
           piu' sotto l'eliminazione si ferma: dire "nessun accesso" per non
           aver potuto guardare e' il modo di lasciare dentro un ex operaio. */
        if(error){ membroLetto=_tabellaAssente(error); return false; }
        membroLetto=true;
        if(!(m&&m.length))return false;
        /* statoLetto e non "se statoPrima non e' vuoto": una riga con stato
           NULL o "" e' comunque una riga da rimettere com'era, e con il solo
           controllo sul valore l'accesso non tornava e il messaggio diceva
           che era tornato. */
        statoPrima=(m[0].stato==null)?null:String(m[0].stato);
        statoLetto=true;
        return statoPrima!=="revocato";
      }catch(e){ return false; }
    };
    /* ⚠️ DUE NUMERI SBAGLIATI IN UN MESSAGGIO SOLO — 14 agosto 2026 (notte).
       È il messaggio su cui si decide se eliminare una persona: se i numeri
       non sono veri, la decisione si prende al buio.

       1) LE ORE erano le RIGHE. _n() conta le righe con count:"exact": dodici
          registrazioni da otto ore diventavano «12 ore registrate» invece di
          96. Adesso si sommano le ore vere.

       2) LE FOTO DAL TELEFONO non si contavano MAI. L'app dell'operaio scrive
          `operatore: MIO.nome` — il NOME, «Wahid» — mentre qui si cercava
          `operatore = <uuid della persona>`. Due cose diverse: il conto
          tornava zero sempre, ed è proprio dal telefono che se ne caricano
          di più. Adesso si cerca per nome (e per id, per la roba vecchia). */
    const _sommaOre=async function(){
      try{
        const {data,error}=await sb.from("gest_ore").select("ore")
          .eq("user_id",sbUid).eq("operatore_id",id);
        if(error){incerto=true;return 0;}
        return (data||[]).reduce((t,r)=>t+(+r.ore||0),0);
      }catch(e){incerto=true;return 0;}
    };
    const _nFile=async function(tab){
      try{
        const q=[];
        if(nome)q.push('operatore.eq."'+String(nome).replace(/"/g,'')+'"');
        q.push("operatore.eq."+String(id));
        const {count,error}=await sb.from(tab).select("id",{count:"exact",head:true})
          .eq("user_id",sbUid).or(q.join(","));
        if(error){incerto=true;return 0;}
        return count||0;
      }catch(e){incerto=true;return 0;}
    };
    /* ⚠️ 20 nov 2026 (studio, voce Collaboratori) — LE SCADENZE DELLA PERSONA.
       Come per la pratica (19 nov) e il mezzo (14 ago): col Cestino il «set
       null» del database non scatta mai, e le scadenze aperte di una persona
       buttata via (la polizza, il corso, la visita) restavano vive: nello
       Scadenzario «(persona non più in squadra)» e l'email del mattino
       continuava ad avvisare. Adesso vanno nel Cestino con lei e tornano su
       con lei (CEST_FIGLI.gest_operatori in gest-cestino.js). Quelle gia'
       «fatte» restano dove sono: sono storia. */
    const _nScad=async function(){
      try{
        const {count,error}=await sb.from("gest_scadenze").select("id",{count:"exact",head:true})
          .eq("user_id",sbUid).eq("operatore_id",id).neq("stato","fatta");
        if(error)return 0;
        return count||0;
      }catch(e){ return 0; }
    };
    const [a,b,c,d,acc,nSc]=await Promise.all([
      _sommaOre(),
      _n("gest_lavori","operatore_id",id),
      _nFile("gest_foto"),
      _nFile("gest_video"),
      _haAccesso(),
      _nScad()
    ]);
    ore=a;lav=b;file=c+d;
    const voci=[];
    /* «96 ore» e non «96,00 ore»: le ore si scrivono come si dicono */
    if(ore) voci.push(_numTesto(Math.round(ore*100)/100)+(ore===1?" ora registrata":" ore registrate")+(_sqPro()?" — servono al margine delle pratiche e alla parcella":" — servono al margine dei lavori"));
    if(file)voci.push(file+(file===1?" foto o video caricato":" foto e video caricati"));
    if(lav) voci.push(lav+(lav===1?" lavoro a suo nome, che resterà senza nessuno assegnato"
                                  :" lavori a suo nome, che resteranno senza nessuno assegnato"));
    let msg="Eliminare «"+nome+"» "+(_sqPro()?"dai collaboratori dello studio":"dalla squadra")+"?\n\n";
    if(voci.length){
      msg+="Quello che ha fatto RESTA dov'è:\n"+voci.map(v=>"  •  "+v).join("\n")+"\n\n";
    }
    if(nSc&&_cestOn())msg+=(nSc===1?"Ha 1 scadenza aperta: va nel cestino insieme a lei.":"Ha "+nSc+" scadenze aperte: vanno nel cestino insieme a lei.")+"\n\n";
    if(incerto)msg+="ATTENZIONE: non sono riuscito a controllare tutto, la connessione non ha risposto.\n\n";
    if(acc)msg+="Perde anche l'accesso al gestionale dal telefono.\n\n";
    msg+=fraseCestino()+"\n\nContinuare?";
    if(!(await gconfirm(msg)))return;
    /* ===== 12 agosto 2026 (notte) — L'ACCESSO DAL TELEFONO =====
       Prima qui c'era una riga sola, dentro un try/catch che non serviva a
       niente: Supabase su errore NON lancia, restituisce {error}, e quell'error
       non lo leggeva nessuno. Due guai opposti, tutti e due provati:
       1) se la revoca falliva, la persona finiva nel Cestino, il messaggio
          diceva "Persona messa nel Cestino ✔" e la riga in gest_membri restava
          ATTIVA: dal telefono continuava a entrare e a leggere tutto. E siccome
          spariva dall'elenco, la voce "Rimuovi accesso" non era piu'
          raggiungibile: non c'era piu' modo di fermarla.
       2) se invece falliva la cancellazione, l'accesso era gia' stato tolto ma
          il messaggio diceva "Non eliminata": il titolare leggeva "non e'
          successo niente" e l'operaio la mattina dopo non entrava.
       Adesso: la revoca si controlla davvero e, se non riesce, NON si elimina
       nessuno. E se e' la cancellazione a fallire, l'accesso torna com'era. */
    if(!membroLetto){
      tiAvviso("Non ho eliminato «"+nome+"».\n\nNon sono riuscito a controllare se ha l'accesso "
        +"al gestionale dal telefono: la connessione non ha risposto.\n\nNon elimino nessuno "
        +"finché non lo so: se ce l'avesse, resterebbe dentro e tu non la vedresti più in "
        +"elenco per fermarla. Riprova fra un momento.");
      return;
    }
    if(acc){
      const rev=await sb.from("gest_membri").update({stato:"revocato"})
        .eq("operatore_id",id).eq("impresa_id",sbUid).select("operatore_id");
      if(rev&&rev.error){
        tiAvviso("Non ho eliminato «"+nome+"».\n\nNon sono riuscito a togliergli l'accesso dal "
          +"telefono: "+(rev.error.message||"la connessione non ha risposto")+"\n\nSe la "
          +"eliminassi adesso, continuerebbe a entrare dal telefono e tu non la vedresti "
          +"più in elenco per fermarla. Riprova fra un momento.");
        return;
      }
      if(!(rev&&rev.data&&rev.data.length)){
        tiAvviso("Non ho eliminato «"+nome+"».\n\nHo provato a togliergli l'accesso dal telefono "
          +"ma non ho trovato nessuna riga da cambiare. Prima usa «🚫 Rimuovi accesso» sulla "
          +"sua scheda, controlla che diventi «Accesso tolto», poi rielimina.");
        return;
      }
    }
    const {data:ok,error}=await sb.from("gest_operatori").delete().eq("id",id).eq("user_id",sbUid).select("id");
    /* la cancellazione non e' andata: l'accesso l'avevo gia' tolto, lo rimetto
       com'era, se no la persona resta in squadra ma fuori dal telefono senza
       che nessuno lo sappia */
    const _rimettiAccesso=async function(){
      if(!acc||!statoLetto)return true;
      try{
        const r=await sb.from("gest_membri").update({stato:statoPrima})
          .eq("operatore_id",id).eq("impresa_id",sbUid).select("operatore_id");
        return !!(r&&!r.error&&r.data&&r.data.length);
      }catch(e){ return false; }
    };
    if(error||!ok||!ok.length){
      const tornato=await _rimettiAccesso();
      const perche=error?(error.message||"errore"):"non ho trovato nessuna riga da eliminare";
      tiAvviso("«"+nome+"» NON è stata eliminata: "+perche+"\n\n"
        +(tornato
          ? "L'accesso dal telefono è rimasto com'era. Riprova fra un momento."
          : "⚠️ ATTENZIONE: le avevo già tolto l'accesso dal telefono e non sono riuscito a "
            +"rimetterlo. La persona è ancora in squadra ma dal telefono non entra. Sulla "
            +"sua scheda premi «Nuovo invito»."));
      return;
    }
    /* col Cestino acceso questa «delete» scrive solo la data: tornano su con lei */
    let _scVia=0;
    if(nSc&&_cestOn()){
      try{ const rs=await sb.from("gest_scadenze").delete().eq("user_id",sbUid).eq("operatore_id",id).neq("stato","fatta").select("id"); _scVia=(rs&&rs.data||[]).length; }catch(_){}
    }
    renderDip();
    rinfresca("riepilogo","agenda","squadra","scadenzario","galleria","lavori");
    toast(_cestOn()?("Persona messa nel Cestino ✔"+(_scVia?(" con "+_scVia+(_scVia===1?" scadenza":" scadenze")):"")+" — la rimetti a posto da lì"):"Persona eliminata");
  }
