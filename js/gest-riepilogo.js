/* ═══ FETTA B · IL RIEPILOGO ═══════════════════════════════════════════
   Staccata da gestionale-app.html il 6 settembre 2026 (righe 4113-4856).

   COSA C'E' DENTRO
   Una funzione sola: renderRiepilogo() — la prima schermata del gestionale,
   quella che si apre appena entri. Disegna tutte le schede del riepilogo:
   lavori in ritardo, preventivi fermi, scadenze dei mezzi e delle persone,
   i totali. E' un blocco unico di 744 righe, tagliato senza toccare
   nemmeno un carattere di quello che c'e' dentro.

   COSA NON C'E', E PERCHE'
   - rieCard, rieIco, _plur, _rieMale, rieVuotoTotale, TIPI_NON_FOTO,
     _nonFoto/_nonFotoSql: restano nella pagina. Sono gli aiuti che
     disegnano le schede, li chiama anche renderContatori. Portarli via
     li avrebbe tolti a chi li usa.
   - renderPrevAttesa e le icone _ICO_*: stanno subito sotto nella pagina,
     ma le usa anche il Report. Restano dove sono.
   - Il filtro sulla FASE del noleggio (fuori/rientrato) sta in DUE posti:
     qui dentro e in js/gest-report.js. Sono gemelli: se si cambia la
     regola in uno, va cambiata anche nell'altro. Si erano gia' scollati
     una volta.

   ⛔ LE DUE REGOLE DI QUESTO FILE
   1. Non e' chiuso dentro niente (niente IIFE): vive nello stesso spazio
      della pagina e vede sb, sbUid, esc, eur2, toast, $ senza che nessuno
      glieli passi. Per la stessa ragione, un nome dichiarato anche nella
      pagina spegnerebbe TUTTO il gestionale al caricamento (schermo bianco).
   2. Al primo livello qui non si puo' USARE niente che stia nella pagina:
      questo file parte PRIMA. Nominare una cosa della pagina dentro la
      funzione va bene (quando gira, la pagina e' partita). Il 6 settembre
      un `const X = _SVGV + '...'` in cima a un altro file staccato ha
      spento Galleria e Mappa senza nessun messaggio d'errore.

   Il banco che protegge tutto questo:
   prove-claude/banchi-fissi/smontaggio/banco-fette.js
   ═══════════════════════════════════════════════════════════════════════ */

  /* ---- «FOTOGRAFA»: scegli cosa stai fotografando ---- */
  const RIE_IC={
    "🧾":'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
    "📦":'<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
    "✉️":'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/>',
    "💬":'<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.6 8.6 0 0 1-3.8-.9L3 21l1.9-5.2A8.4 8.4 0 1 1 21 11.5z"/>'
  };
  function _rieStudio(){ try{ return typeof ruoloUtente!=="undefined"&&ruoloUtente==='professionista'; }catch(e){ return false; } }
  function rieFotoScegli(){
    const c=(id,ic,t,d)=>'<button type="button" id="'+id+'" style="display:flex;flex-wrap:nowrap!important;gap:14px;align-items:center;width:100%;text-align:left;'
      +'border:2px solid #d9dfe7;border-radius:14px;padding:16px;margin-bottom:12px;background:#fff;font-size:21px;font-weight:700;cursor:pointer">'
      /* 6 nov 2026: icone disegnate, non emoji (sul telefono le emoji mandavano a capo la scritta) */
      +'<span style="flex:0 0 auto;width:34px;height:34px;color:#0a2a4d"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(RIE_IC[ic]||"")+'</svg></span><span style="flex:1 1 auto;min-width:0">'+t+'<small style="display:block;font-weight:400;font-size:16px;color:#586574;margin-top:2px">'+d+'</small></span></button>';
    openSheetGrande("Cosa stai fotografando?",
      '<div class="sh-b"><p style="margin:0 0 14px;font-size:18px">Scegli, poi scatta o scegli la foto. L\'AI legge e riempie tutto. Costa 1 credito.</p>'
      /* 24 nov 2026 (studio, voce Assistente) — lo studio non riceve bolle di
         materiale: la «Bolla del cantiere» diventava «Bolla della pratica». */
      +c("pf-forn","🧾",_rieStudio()?"Fattura di un fornitore":"Fattura o bolla di un fornitore","Compila da sola la fattura da pagare")
      +(typeof window.gestParlaFoto==="function"&&!_rieStudio()?c("pf-bolla","📦","Bolla del cantiere","Diventa una spesa del cantiere"):"")
      +c("pf-lett","✉️","Lettera del Fisco o dell'INPS","Te la spiega in parole semplici")
      +c("pf-altro","💬","Altro: scrivi alla chat","La chat guarda la foto e ti risponde")+'</div>',
      '<button class="btn b-cancel" data-action="close">Chiudi</button>');
    const F=document.getElementById("pf-forn"),L=document.getElementById("pf-lett"),A=document.getElementById("pf-altro");
    if(F)F.onclick=async function(){
      closeSheet();
      try{ await fornForm(null); }catch(e){ toast("Non riesco ad aprire il modulo, riprova"); return; }
      setTimeout(function(){ const cam=document.getElementById("ff-foto-cam"); if(cam)cam.click(); },300);
    };
    /* 6 nov 2026 — la foto della bolla che prima stava nel pulsante fisso «Foto» */
    const B=document.getElementById("pf-bolla");
    if(B)B.onclick=function(){
      closeSheet();
      const inp=document.createElement("input"); inp.type="file"; inp.accept="image/*"; inp.setAttribute("capture","environment"); inp.style.display="none";
      document.body.appendChild(inp);
      inp.onchange=function(){ const f=inp.files&&inp.files[0]; inp.remove(); if(f&&typeof window.gestParlaFoto==="function")window.gestParlaFoto(f); };
      inp.click();
    };
    if(L)L.onclick=function(){
      const inp=document.createElement("input"); inp.type="file"; inp.accept="image/*,application/pdf"; inp.style.display="none";
      document.body.appendChild(inp);
      inp.onchange=function(){ const f=inp.files&&inp.files[0]; inp.remove(); if(f)rieFotoLettera(f); };
      inp.click();
    };
    if(A)A.onclick=function(){
      closeSheet();
      const t=document.querySelector('nav.tabs button[data-tab="chat"]');
      if(t){t.click();window.scrollTo(0,0);}else toast("La chat è nel piano con assistenza AI");
    };
  }
  async function rieFotoLettera(file){
    if(!window.AI||typeof window.AI.cantiere!=="function"||typeof _aicBase64!=="function"||typeof fiLetteraHtml!=="function"){
      toast("L'assistente non si è caricato: ricarica la pagina (F5)");return;}
    let blob=file, tipo=file.type||"";
    if(tipo!=="application/pdf"){
      const p=typeof preparaFileUpload==="function"?await preparaFileUpload(file,{lato:1800,qualita:0.85}):{file:file};
      if(p.errore){toast(p.errore);return;}
      blob=p.file; tipo=(p.compressa||!file.type)?"image/jpeg":file.type;
      if(["image/jpeg","image/png","image/webp"].indexOf(tipo)<0){
        if(/heic|heif/i.test(file.type||file.name||"")){toast("Questa foto è in un formato che non riesco a leggere (HEIC). Fai una foto nuova dal pulsante.");return;}
        tipo="image/jpeg";
      }
    }
    if(blob.size>5*1024*1024){toast("Il file è troppo grande: massimo 5 MB. Fotografa solo la prima pagina.");return;}
    toast("Sto leggendo la lettera… (10 secondi)");
    let d=null;
    try{
      const dati=await _aicBase64(blob);
      d=await window.AI.cantiere("spiega_lettera","Spiegami questa lettera in parole semplici.",{tipo:tipo,dati:dati},true);
    }catch(e){toast((e&&e.message)||"Non ci sono riuscito. Riprova fra un attimo.");return;}
    if(!d)return;   /* crediti finiti: la finestra l'ha già mostrata l'AI */
    if(d.leggibile===false){toast("Non riesco a leggerla: la foto è sfocata o non è una lettera. Rifalla dritta, con più luce.");return;}
    /* 13 dic 2026 — segretaria n. 4 accesa: Emilia la mette nei Documenti e segna la scadenza (js/gest-segretaria.js) */
    if(typeof window.segLetAccesa==="function"&&typeof window.segLetteraFatta==="function"&&await window.segLetAccesa()){await window.segLetteraFatta(d,blob,tipo);return;}
    openSheetGrande("La tua lettera, spiegata",'<div class="sh-b">'+fiLetteraHtml(d)+'</div>',
      '<button class="btn b-cancel" data-action="close">Chiudi</button>');
  }

  /* ---- 9 ott 2026 — IL PULSANTE «✨ AI»: un punto solo per tutte le funzioni AI.
     Sta in basso a destra su ogni pagina del gestionale. Non costa niente da
     solo: i crediti si usano quando poi chiedi qualcosa. Si nasconde dentro la
     chat e quando c'è una finestra aperta. Compare solo con l'AI nel piano. ---- */
  function rieChiediOggi(){
    const t=document.querySelector('nav.tabs button[data-tab="chat"]'); if(!t)return;
    t.click(); window.scrollTo(0,0);
    setTimeout(function(){
      const c=document.getElementById("chat-domanda"), m=document.getElementById("chat-manda");
      if(!c||!m)return;
      c.value="Guarda le mie fatture da incassare, le scadenze, i lavori e le richieste dal sito: cosa devo fare oggi, in ordine di importanza? Dammi al massimo 3 cose.";
      m.click();
    },600);
  }
  let _fabFatto=false;
  function rieFabAI(n){
    if(_fabFatto)return;
    n=(typeof n==="number")?n:0;
    /* c'è se l'AI è nel piano (has_ai) OPPURE se nel menu c'è già la Chat con AI */
    const _haChat=!!document.querySelector('nav.tabs button[data-tab="chat"]');
    const _haAI=!!(window.AI&&window.AI.stato&&window.AI.stato.has_ai);
    if(!_haChat&&!_haAI){
      if(n<90)setTimeout(function(){rieFabAI(n+1);},2000);   /* riprova per 3 minuti */
      return;
    }
    _fabFatto=true;
    const voce=(id,ic,t,d)=>'<button type="button" id="'+id+'" style="display:flex;gap:14px;align-items:center;width:100%;text-align:left;border:0;background:#fff;'
      +'padding:14px;border-radius:12px;font-size:20px;font-weight:700;cursor:pointer;color:#1c2733"><span style="font-size:28px">'+ic+'</span><span>'+t
      +'<small style="display:block;font-weight:400;font-size:15px;color:#586574">'+d+'</small></span></button>';
    const chatOk=!!document.querySelector('nav.tabs button[data-tab="chat"]');
    const box=document.createElement("div"); box.id="rie-fab-box";
    box.innerHTML='<div id="rie-fab-menu" style="display:none;position:fixed;right:22px;bottom:96px;width:min(380px,calc(100vw - 44px));background:#fff;border-radius:18px;padding:10px;box-shadow:0 10px 36px rgba(0,0,0,.35);z-index:800">'
      +(chatOk?voce("rf-chat","💬","Chiedi alla chat","Domande, fatture, soldi")+voce("rf-oggi","🎯","Cosa faccio oggi?","L'AI guarda i tuoi dati e ti dice le 3 cose"):"")
      +voce("rf-prev","📝","Genera un preventivo","Descrivi il lavoro a voce o a testo")
      +voce("rf-foto","📷","Fotografa","Fattura del fornitore o lettera")
      +'</div><button type="button" id="rie-fab" class="emilia-btn emilia-fab" aria-label="Emilia" style="position:fixed;right:22px;bottom:22px;z-index:800"><b>Emilia</b></button>';
    document.body.appendChild(box);
    const menu=document.getElementById("rie-fab-menu"), fab=document.getElementById("rie-fab");
    const chiudi=()=>{menu.style.display="none";};
    fab.onclick=function(e){e.stopPropagation();menu.style.display=menu.style.display==="none"?"block":"none";};
    menu.onclick=function(e){e.stopPropagation();};
    document.addEventListener("click",chiudi);
    const on=(id,fn)=>{const b=document.getElementById(id); if(b)b.onclick=function(){chiudi();fn();};};
    on("rf-chat",function(){const t=document.querySelector('nav.tabs button[data-tab="chat"]');if(t){t.click();window.scrollTo(0,0);}});
    on("rf-oggi",rieChiediOggi);
    on("rf-prev",function(){if(window.AI&&typeof window.AI.apri==="function")window.AI.apri();});
    on("rf-foto",rieFotoScegli);
    /* si nasconde dentro la chat e quando c'è una finestra aperta */
    setInterval(function(){
      const nasc=!!document.querySelector("#chat.active")||!!document.querySelector("#overlay.open")||!!document.querySelector(".ai-ov");
      box.style.display=nasc?"none":"block";
    },700);
  }

  async function renderRiepilogo(){
    /* 6 nov 2026 — il pulsante fisso «✨ AI» non si accende piu': sul telefono
       copriva la voce «Fatture» della barra in basso, e insieme a «Parla» e
       «Foto» faceva tre pulsanti sopra il lavoro. Le sue quattro voci ci sono
       gia' altrove: Chat con AI (menu), «Chiedi all'AI cosa fare oggi» (qui
       sopra), Genera con AI (Preventivi), Fotografa (qui sopra). */
    /* try{ rieFabAI(); }catch(e){ console.warn("[fab AI]",e); } */
    if(typeof fattAziendaPronta==="function"){ try{ await fattAziendaPronta(); }catch(_){ } }   /* 27 nov sera: regime giusto per «IVA esclusa» */
    const G=$("#rie-grid");if(!G)return;
    if($("#rie-alert"))$("#rie-alert").innerHTML="";
    if(!sb||!sbUid||!cur){rieVuotoTotale();return;}
    const mid=curMestiere();
    const oggi=todayStr(), lim7=_giorniDopo(oggi,7), lim30=_giorniDopo(oggi,30);

    /* ============================================================
       ⚠️ 19 agosto 2026 — LE SEI ANDATE E RITORNI

       Le letture del Riepilogo erano ventiquattro, ma il problema non
       erano quelle: erano le SEI ONDATE. Sei volte «chiedo, aspetto la
       risposta, poi chiedo la prossima» — e su una linea da cantiere
       ogni attesa e' un pezzo di secondo in cui non si vede niente,
       uno dopo l'altro, prima ancora del primo numero.

       Tre di quelle ondate non aspettavano NESSUNA delle altre: le
       carte (tutte, anche quelle nel Cestino), i fornitori e i computi.
       Stavano dopo solo perche' erano scritte dopo.

       Adesso PARTONO SUBITO, qui, insieme alla prima ondata, e si
       aspettano piu' giu' dove servono. ⚠️ Nessuna lettura in piu' e
       nessuna in meno, nessun try spostato, nessun `if` tolto: cambia
       solo QUANDO partono. Le due ondate che restano sono quelle che
       aspettano davvero (servono gli id dei lavori e delle fatture).
       Da sei andate e ritorni a due.

       ⚠️ IL PEZZO DELICATO: fornitori e computi hanno una loro rete —
       se la migrazione non e' stata eseguita, la scheda non compare e
       il Riepilogo resta intero. Metterle dentro la Promise.all della
       prima ondata avrebbe fatto scattare l'errore GROSSO («Non riesco
       a leggere i dati») a chi non ha eseguito un file SQL: schermata
       vuota per una scheda in meno. Per questo si avviano a parte e si
       aspettano dentro il loro try, com'erano.
       ============================================================ */
    /* una lettura avviata e non ancora aspettata non deve poter urlare da
       sola: qui qualunque inciampo diventa un {error} da guardare dopo */
    const _avvia=p=>Promise.resolve(p).catch(e=>({error:e||new Error("lettura non riuscita")}));
    /* ⚠️ sb.raw vede anche le carte nel Cestino: le spese fatte con una carta
       poi eliminata sono uscite davvero e restano nei costi (13 agosto) */
    const _sbCarte=(sb.raw||sb.from.bind(sb));
    const pCarteTutte=_avvia(_sbCarte("gest_carte").select("id")
      .eq("user_id",sbUid).eq("mestiere_id",mid));
    const pForn=Promise.all([
      _avvia(sb.from("gest_fatture_fornitori").select("fornitore_id,importo,scadenza,stato").eq("user_id",sbUid).eq("mestiere_id",mid)),
      _avvia(sb.from("gest_fornitori").select("id,nome").eq("user_id",sbUid).eq("mestiere_id",mid))
    ]);
    /* i computi si leggono SOLO per gli studi tecnici, come prima: agli altri
       la sezione non c'e', e due letture inutili sono due letture inutili */
    /* ⚠️ 20 agosto 2026 — prima partiva SOLO per gli studi tecnici. Da oggi
       il computo ce l'hanno anche le imprese, e senza questa lettura la loro
       scheda del Riepilogo non sarebbe mai comparsa: la sezione nel menu e
       nessuna scheda che ci porta. Una regola che sta in due posti non si
       sistema a meta'. */
    /* ⛔ 22 agosto 2026 — all'artigiano il computo e' spento: le sue due
       letture non partono nemmeno. Stessa fonte del menu (tabNascosto), non
       un secondo elenco. Il risultato si aspetta solo dentro lo stesso `if`. */
    const pComputi=tabNascosto("computi")?null:Promise.all([
      /* ⚠️ «tipo» SERVE, anche se qui non si mostra — 14 agosto 2026.
         Da oggi compRiepilogoDa guarda il tipo del computo: gli oneri
         della sicurezza restano fuori dal ribasso solo sui lavori
         pubblici. Senza questa colonna il Riepilogo li avrebbe contati
         come «privato» e avrebbe scritto una cifra diversa da quella
         dell'elenco per lo stesso computo. Due schermate, due numeri:
         e' il difetto delle fatture del 13 agosto, in un'altra stanza. */
      _avvia(sb.from("gest_computi").select("id,numero,titolo,stato,data,ribasso_perc,tipo").eq("user_id",sbUid).eq("mestiere_id",mid)
        .order("data",{ascending:false})),
      _avvia(sb.from("gest_computo_totali").select("computo_id,importo,oneri_sicurezza,importo_manodopera").eq("user_id",sbUid))
    ]);
    /* le scadenze delle persone (visita medica, formazione, documento,
       permesso): una lettura sola, e non aspetta niente nemmeno lei */
    /* 24 nov 2026 (studio, Scadenze e promemoria) — anche la scadenza delle
       carte e i crediti formativi che mancano: lo Scadenzario e il pallino del
       menu li contano, la scheda «Scadenze» qui no (numeri diversi). */
    const pScadPers=Promise.all([
      scadenzePersone(mid),
      (typeof scadenzeCarte==="function"?scadenzeCarte(mid):Promise.resolve([])).catch(()=>[]),
      (typeof scadenzeCrediti==="function"?scadenzeCrediti():Promise.resolve([])).catch(()=>[])
    ]).then(a=>a[0].concat(a[1],a[2]));

    /* ---- primo giro di letture: tutto quello che non dipende dagli id dei lavori ---- */
    /* se una lettura fallisce NON si fa finta di niente: prima il Riepilogo
       mostrava "Tutto in ordine" con tutti zeri, come se i dati fossero spariti */
    let erroreLettura=false, erroreLettura2=false;
    let L=[],CLI=[],PV=[],OPE=[],MZ=[],MZS=[],SC=[],CA=[],CAS=[],AZ=null,FT=[],FL=[],RIFR=[],FFO=[],NOLR=[];
    try{
      const r=await Promise.all([
        sb.from("gest_lavori").select("id,descrizione,dove,stato,data_prevista,data_fatto,importo,fatt_stato,ore,cliente_id,operatore_id,pratica_stato").eq("user_id",sbUid).eq("mestiere_id",mid),
        /* 24 nov 2026 (collaudo Mappa dello studio) — anche l'indirizzo: la
           scheda Mappa conta le pratiche «con un indirizzo», e quelle che
           usano l'indirizzo del cliente qui risultavano senza (4 invece di 5). */
        sb.from("gest_clienti").select("id,nome,indirizzo,cap,citta,prov,paese").eq("user_id",sbUid).or(_cliOr(mid)),
        sb.from("gest_preventivi").select("*").eq("user_id",sbUid).eq("mestiere_id",mid),
        sb.from("gest_operatori").select("id,nome,tipo_contratto,pat_crediti").eq("user_id",sbUid),
        sb.from("gest_mezzi").select("id,nome,targa,categoria").eq("user_id",sbUid).or(_cliOr(mid)),
        sb.from("gest_mezzi_scadenze").select("mezzo_id,aperte,scadute,prossima_data,prossimo_titolo").eq("user_id",sbUid),
        sb.from("gest_scadenze").select("id,titolo,data_scadenza,stato,mezzo_id").eq("user_id",sbUid).eq("mestiere_id",mid),
        sb.from("gest_carte").select("id,nome,stato").eq("user_id",sbUid).eq("mestiere_id",mid),
        sb.from("gest_carte_saldo").select("carta_id,saldo").eq("user_id",sbUid),
        sb.from("gest_azienda").select("*").eq("user_id",sbUid).maybeSingle(),
        sb.from("gest_fatture").select("*").eq("user_id",sbUid).eq("mestiere_id",mid),
        /* i lavori già dentro una fattura, anche solo in bozza: è così che
           la sezione Fatture decide chi e' "da fatturare". Il Riepilogo usava
           invece fatt_stato, che resta "none" finche' la fattura non viene
           emessa: le due schermate si contraddicevano. (9/8/2026) */
        sb.from("gest_fattura_lavori").select("lavoro_id").eq("user_id",sbUid),
        /* i pieni pagati in contanti e le fatture dei fornitori: sono costi
           veri e prima non entravano nell'utile (9/8/2026) */
        /* 13 agosto 2026 — mancava il filtro sul reparto: i pieni di TUTTI i
           reparti finivano nei costi del reparto che stavi guardando. Con due
           reparti, il gasolio dell'uno abbassava l'utile dell'altro. La riga
           qui sotto (fatture fornitori) il filtro ce l'aveva gia'.
           ⚠️ Si prendono anche quelli SENZA reparto: sono i pieni registrati
           prima che la colonna esistesse, e farli sparire dai costi vorrebbe
           dire alzare l'utile di un'impresa che non ha toccato niente. Quelli
           restano contati in tutti i reparti finche' non gli si da' un reparto. */
        sb.from("gest_rifornimenti").select("importo,data,movimento_id")
          .eq("user_id",sbUid).or("mestiere_id.eq."+mid+",mestiere_id.is.null"),
        sb.from("gest_fatture_fornitori").select("importo,data,lavoro_id").eq("user_id",sbUid).eq("mestiere_id",mid),
        /* ⛔ 24 agosto 2026 — il noleggio e' uscito dal reparto, ma un mezzo
           taggato a QUESTO reparto e' un noleggio interno vero: conta come
           spesa qui, come se l'avessi preso da un fornitore esterno. */
        sb.from("nol_noleggi").select("importo,data_uscita,fase").eq("user_id",sbUid).eq("mestiere_id",mid)
      ]);
      L=r[0].data||[];CLI=r[1].data||[];PV=r[2].data||[];OPE=r[3].data||[];
      MZ=r[4].data||[];MZS=r[5].data||[];SC=r[6].data||[];CA=r[7].data||[];CAS=r[8].data||[];
      AZ=r[9].data||null;FT=r[10].data||[];FL=(r[11]&&r[11].data)||[];
      RIFR=(((r[12]&&r[12].data)||[])).filter(x=>!x.movimento_id);   /* quelli con carta sono già in CM */
      FFO=((r[13]&&r[13].data)||[]);
      NOLR=((r[14]&&r[14].data)||[]);
      const conErrore=r.find(x=>x&&x.error);
      if(conErrore)erroreLettura=true;
    }catch(e){erroreLettura=true;}

    if(erroreLettura){
      const ra0=$("#rie-alert");
      if(ra0)ra0.innerHTML='<div class="rie-errore"><b>Non riesco a leggere i dati.</b> '
        +'Forse la connessione fa i capricci: i numeri non sono aggiornati, ma i tuoi dati sono al sicuro. '
        +'<button class="btn" data-action="rie-riprova">Riprova</button></div>';
      G.innerHTML='<div class="rc-caricamento">Dati non caricati. Premi Riprova qui sopra.</div>';
      return;
    }

    const ids=L.map(l=>l.id);
    const cliMap=Object.fromEntries(CLI.map(c=>[c.id,c.nome||""]));
    const opeMap=Object.fromEntries(OPE.map(o=>[o.id,o.nome||""]));
    /* la manodopera ha bisogno dei lavori, quindi prima non poteva partire —
       ma non ha bisogno di NIENT'ALTRO: parte adesso e cammina insieme al
       secondo giro, invece di aspettare che finisca. Le sue tre letture non
       sono un'ondata in piu': sono dentro la stessa.
       ⚠️ caricaManodopera si mangia i suoi errori da sola e torna sempre
       qualcosa: lasciarla correre senza aspettarla non lascia grida in giro. */
    const pMd=caricaManodopera(mid,L);

    /* ---- secondo giro: quello che ha bisogno degli id dei lavori ---- */
    let SP=[],nFoto=0,nVideo=0,PR=[],CM=[],FR=[];
    try{
      const attesaIds=PV.filter(p=>p.stato==="bozza"||p.stato==="inviato").map(p=>p.id);
      /* ===== 13 agosto 2026 — LA CARTA ELIMINATA CHE ALZAVA L'UTILE =====
         `CA` sono le carte VIVE: passa dal Cestino. Quindi i movimenti si
         chiedevano solo per quelle, e mettendo una carta nel Cestino tutte le
         spese gia' fatte con quella carta sparivano dai costi: l'utile del
         mese saliva da solo, senza che nessuno avesse toccato un lavoro.
         Ma quei soldi sono usciti davvero. Si legge dalla porta di servizio
         (sb.raw), come si fa per le tariffe delle persone eliminate dal
         13 agosto: mettere in ordine le carte non riscrive la storia. */
      const {data:carteTutte}=await pCarteTutte;   /* partita in cima, qui si aspetta */
      const carteIds=(carteTutte||[]).map(c=>c.id);
      const q=await Promise.all([
        ids.length?sb.from("gest_spese").select("importo,data,lavoro_id").eq("user_id",sbUid).in("lavoro_id",ids):Promise.resolve({data:[]}),
        ids.length?sb.from("gest_foto").select("id",{count:"exact",head:true}).eq("user_id",sbUid).in("lavoro_id",ids).not("tipo","in",_nonFotoSql):Promise.resolve({count:0}),
        ids.length?sb.from("gest_video").select("id",{count:"exact",head:true}).eq("user_id",sbUid).in("lavoro_id",ids):Promise.resolve({count:0}),
        attesaIds.length?sb.from("gest_preventivo_righe").select("preventivo_id,qta,prezzo").in("preventivo_id",attesaIds):Promise.resolve({data:[]}),
        carteIds.length?sb.from("gest_carte_movimenti").select("tipo,importo,data,created_at,carta_id,lavoro_id,fattura_forn_id").eq("user_id",sbUid).in("carta_id",carteIds):Promise.resolve({data:[]}),
        FT.length?sb.from("gest_fattura_righe").select("fattura_id,qta,prezzo,iva").eq("user_id",sbUid).in("fattura_id",FT.map(f=>f.id)):Promise.resolve({data:[]})
      ]);
      SP=q[0].data||[];nFoto=q[1].count||0;nVideo=q[2].count||0;PR=q[3].data||[];
      CM=(q[4].data||[]).filter(m=>m.tipo==="spesa"&&!m.fattura_forn_id);   /* 25 nov: la fattura del fornitore pagata con la carta conta una volta */FR=q[5].data||[];
      if(q.find(x=>x&&x.error))erroreLettura2=true;
    }catch(e){erroreLettura2=true;}

    /* Fornitori: tabelle nuove (sql/gest-fornitori.sql). Lettura separata e
       tollerante: se la migrazione non è stata eseguita, il Riepilogo non va
       in errore e la scheda semplicemente non compare. */
    let FFOR=[],FORNI=[],fornTabOk=true;
    try{
      const [rff2,rfo2]=await pForn;               /* partita in cima, qui si aspetta */
      if(rff2.error||rfo2.error)fornTabOk=false;else{FFOR=rff2.data||[];FORNI=rfo2.data||[];}
    }catch(e){fornTabOk=false;}

    /* ---- calcoli (identici a prima) ---- */
    const aperti   = L.filter(l=>l.stato!=="fatto");
    const ritardo  = aperti.filter(l=>inRitardo(l.stato,l.data_prevista,l.pratica_stato));
    /* Stessa definizione della sezione Fatture: "da incassare" sono le fatture
       che hai EMESSO e che non ti hanno pagato. I lavori finiti non ancora
       fatturati sono un'altra cosa e li conto a parte: prima finivano qui dentro
       e il numero del Riepilogo non tornava con quello di Fatture. */
    /* i conti delle fatture arrivano dalle fatture vere, non più dalle
       caselle sul lavoro: una fattura può tenerne dentro tre, e ha l'IVA. */
    const fattRigheRie={};
    FR.forEach(r=>{ (fattRigheRie[r.fattura_id]=fattRigheRie[r.fattura_id]||[]).push(r); });
    /* 12 agosto 2026 — qui c'era la QUARTA copia della formula, scritta a mano,
       e si dimenticava la cassa previdenziale e le spese. Su una parcella con
       cassa 4% e 150 di spese la sezione Fatture diceva 2.053 e il Riepilogo
       1.800: 253 euro di differenza per una fattura sola, sul numero che vedi
       appena apri il gestionale. Adesso chiama la stessa fattBasi di tutti gli
       altri, quindi la domanda "quanto devo incassare" ha una risposta sola. */
    /* col segno: una nota di credito abbassa il "da incassare", non lo alza */
    /* 13 agosto 2026 — qui la formula del netto era RISCRITTA A MANO: la quarta
       copia. Oggi, cambiando la base della ritenuta, si e' scollata e il
       Riepilogo diceva 400 € meno del vero su tre fatture su quattro. Adesso
       chiama fattConti come tutti gli altri: di copie ne resta UNA. */
    /* 17 nov 2026 — tolti gli acconti gia' ricevuti (le ricevute legate alla
       fattura): stesso conto della sezione Fatture, letto dalla stessa funzione */
    let _accRie={}; try{ _accRie=await fattAccontiLeggi(); }catch(e){ _accRie={}; }
    const totaleFatt=f=>{const c=fattConti(f,fattRigheRie[f.id]||[]);return c.daPagareFirmato-fattGia(f,c,_accRie);};
    const daInc    = FT.filter(f=>f.stato==="emessa");
    const totDaInc = daInc.reduce((s,f)=>s+totaleFatt(f),0);
    /* "da fatturare" = lavori finiti con un importo che non stanno ancora
       dentro nessuna fattura. Qui basta il flag sul lavoro, che la fattura
       tiene aggiornato da sola. */
    const _giaInFatt=new Set(FL.map(x=>String(x.lavoro_id)));
    const daFatt   = L.filter(l=>l.stato==="fatto"&&!_giaInFatt.has(String(l.id))&&(l.fatt_stato||"none")==="none"&&+l.importo>0);
    const totDaFatt= daFatt.reduce((s,l)=>s+(+l.importo||0),0);
    const ggPag    = (AZ&&+AZ.giorni_pagamento)||30;
    const scadenza = f=>f.scadenza||(f.data?_giorniDopo(f.data,ggPag):"");
    /* una nota di credito non e' un credito: non puo' essere scaduta */
    const scadute  = daInc.filter(f=>{const sc=scadenza(f);return fattSegno(f)>0&&sc&&sc<oggi;});
    /* 9 agosto 2026 — l'utile si fa sull'IMPONIBILE, non sul totale incassato.
       Prima: incassato con dentro l'IVA meno spese al netto, quindi l'utile
       usciva gonfiato di tutta l'IVA — che non è tua, la giri allo Stato.
       Il Report usa la stessa formula (fattImponibile), così le due
       schermate smettono di dare due utili diversi sugli stessi dati. */
    /* 19 nov 2026 — STESSA REGOLA DEL REPORT: chi non ha NESSUNA fattura in
       questo reparto segna l'incasso sul lavoro («pagata» + data fatto). Prima
       il Report diceva novembre +1.200,50 e il Riepilogo «0,00 € incassati» e
       un utile di −410,50: due numeri per lo stesso mese. */
    const incMese  = FT.length
      ? FT.filter(f=>f.stato==="pagata"&&thisMonth(f.data_pagata||f.data))
          .reduce((s,f)=>s+(typeof fattIncassoReddito==="function"?fattIncassoReddito:fattImponibile)(f,(fattRigheRie&&fattRigheRie[f.id])||[]),0)   /* 25 nov: senza cassa */
      : L.filter(l=>l.fatt_stato==="pagata"&&thisMonth(l.data_fatto)).reduce((s,l)=>s+(+l.importo||0),0);
    let oreMese  = L.filter(l=>thisMonth(l.data_fatto)||thisMonth(l.data_prevista)).reduce((s,l)=>s+(+l.ore||0),0);
    const speseLav = SP.filter(x=>thisMonth(x.data)).reduce((s,x)=>s+(+x.importo||0),0);
    /* anche le spese delle carte entrano nel conto: prima erano invisibili
       e l'utile risultava più alto del vero */
    const speseCarte= CM.filter(m=>thisMonth(m.data||(m.created_at||"").slice(0,10))).reduce((s,m)=>s+(+m.importo||0),0);
    /* 9 agosto 2026 — gli stessi costi che conta il Report: se no il Riepilogo
       dice un utile e il Report un altro. RIF = pieni pagati in contanti
       (quelli con carta stanno già in CM), FFO = fatture dei fornitori. */
    const speseRif  = RIFR.filter(r=>thisMonth(r.data)).reduce((s,r)=>s+(+r.importo||0),0);
    const speseForn = FFO.filter(f=>thisMonth(f.data)).reduce((s,f)=>s+(+f.importo||0),0);
    /* ⛔ 24 agosto 2026 — noleggio interno di questo reparto: la data che conta
       e' l'uscita del mezzo, come per i lavori.
       ⛔ 6 settembre 2026 — UN MEZZO PRENOTATO NON E' UNA SPESA. Prima il conto
       prendeva ogni noleggio con l'uscita in questo mese, anche quelli in fase
       «prenotato», cioe' mezzi promessi ma ancora fermi in piazzale: l'utile
       del mese risultava piu' basso del vero per soldi mai usciti. Adesso
       contano solo i mezzi usciti davvero («fuori») e quelli gia' rientrati.
       Le fasi sono tre: prenotato · fuori · rientrato. */
    const nolReale  = x => (x.fase || 'fuori') !== 'prenotato';
    const speseNol  = NOLR.filter(x=>nolReale(x) && thisMonth(x.data_uscita)).reduce((s,x)=>s+(+x.importo||0),0);
    const speseMese = speseLav+speseCarte+speseRif+speseForn+speseNol;
    /* 11 nov 2026 — «IL TUO MESE» in cima all'Assistente: lo STESSO incassato
       del Report qui sotto (incMese), i preventivi accettati QUESTO mese
       (accettato_il; per quelli vecchi senza data, la data del preventivo) e
       le giornate con la stessa regola della sezione Giornate (giorGruppi). */
    try{
      const accMese=PV.filter(p=>p.stato==="accettato"&&thisMonth(String(p.accettato_il||p.data||"").slice(0,10))).length;
      window._tiMese={inc:incMese,acc:accMese,gg:null,mid:mid};
      if(typeof window.assMese==="function") window.assMese();
      (async()=>{
        try{
          const m=todayStr().slice(0,7), a=m+"-01";
          const d=new Date(+m.slice(0,4),+m.slice(5,7),1), b=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-01";
          const ro=await sb.from("gest_ore").select("id,data,lavoro_id,rapportino_id").eq("user_id",sbUid).eq("mestiere_id",mid).gte("data",a).lt("data",b);
          if(ro.error||typeof giorGruppi!=="function") return;
          const ids=[...new Set((ro.data||[]).map(o=>o.rapportino_id).filter(Boolean))];
          const rap={};
          if(ids.length){ const rr=await sb.from("gest_rapportini").select("id,eliminato_il").in("id",ids); if(rr.error) return; (rr.data||[]).forEach(r=>{rap[r.id]=r;}); }
          if(!window._tiMese||window._tiMese.mid!==mid) return;
          window._tiMese.gg=Object.keys(giorGruppi(ro.data||[],rap)).length;
          if(typeof window.assMese==="function") window.assMese();
        }catch(_){}
      })();
    }catch(_){}
    const utile     = incMese-speseMese;
    /* la scheda Report compare quando c'e' stato ALMENO UN movimento di soldi,
       anche di mesi passati: una fattura pagata, una spesa, un movimento di
       carta, un pieno, una fattura di un fornitore. Non basta l'utile del mese:
       un'impresa che ha incassato a maggio e a giugno niente deve continuare a
       vedere la sua scheda Report. */
    const _ciSonoSoldi = FT.some(f=>f.stato==="pagata") || L.some(l=>l.fatt_stato==="pagata") || SP.length>0 || CM.length>0
                       || RIFR.length>0 || FFO.length>0 || NOLR.some(nolReale);

    /* lavori in perdita: il calcolo resta identico, cambia solo dove si vede
       (ora è una riga dentro "Da sistemare oggi", più in basso) */
    const spPerL={};SP.forEach(x=>{spPerL[x.lavoro_id]=(spPerL[x.lavoro_id]||0)+(+x.importo||0);});
    CM.forEach(m=>{if(m.lavoro_id)spPerL[m.lavoro_id]=(spPerL[m.lavoro_id]||0)+(+m.importo||0);});   /* 25 nov: carta → lavoro */
    /* 12 agosto 2026 — lo stesso conto della scheda del lavoro e del Report:
       importo − spese − fatture dei fornitori − manodopera. Prima qui si
       guardavano solo le spese, quindi un lavoro che nella sua scheda era in
       perdita di 1.200 € nel Riepilogo non veniva segnalato mai. */
    const ffPerL={};FFO.forEach(x=>{if(x.lavoro_id)ffPerL[x.lavoro_id]=(ffPerL[x.lavoro_id]||0)+(+x.importo||0);});
    const mdRie=await pMd;                        /* partita piu' su, qui si aspetta */
    /* 24 nov 2026 — il rimborso spese in fattura entra anche qui (come scheda e Report) */
    let rimL={};try{if(typeof rimborsiInFattura==="function")rimL=await rimborsiInFattura(L.filter(l=>ffPerL[l.id]||spPerL[l.id]).map(l=>l.id));}catch(e){}
    const _margL=l=>margineLavoro(l.importo,spPerL[l.id],ffPerL[l.id],mdRie.per[String(l.id)],rimL[String(l.id)]);
    const inPerdita=L.filter(l=>((+l.importo||0)>0||spPerL[l.id]||ffPerL[l.id]||mdRie.per[String(l.id)])&&_margL(l)<0);
    /* 3 nov 2026 — «STAI ANDANDO IN PERDITA»: un lavoro NON finito che ha gia'
       speso l'80% (o piu') di quello che vale, ma non e' ancora sotto zero.
       Stesso conto di sopra (margineLavoro): si avvisa PRIMA, mentre si e'
       ancora in tempo, non a lavoro chiuso. */
    const LIMITE_PERDITA=0.8;
    const _spesoL=l=>(+l.importo||0)-_margL(l);
    const quasiPerdita=L.filter(l=>l.stato!=="fatto"&&(+l.importo||0)>0&&_margL(l)>=0&&_spesoL(l)>=LIMITE_PERDITA*(+l.importo))
                        .sort((a,b)=>_spesoL(b)/b.importo-_spesoL(a)/a.importo);

    /* preventivi in attesa (+ totale di ognuno) */
    const attesa=PV.filter(p=>p.stato==="bozza"||p.stato==="inviato")
                   .sort((a,b)=>String(a.data||"9999").localeCompare(String(b.data||"9999")));
    rieprevCache=attesa;
    const totPrev={};PR.forEach(r=>{totPrev[r.preventivo_id]=(totPrev[r.preventivo_id]||0)+impRiga(r.qta,r.prezzo);});
    /* 9 agosto 2026 — anche qui il numero che vede il cliente, come nella
       lista Preventivi e nel PDF: tre schermate, un numero solo. */
    PV.forEach(function(p){
      const base=totPrev[p.id]||0;
      if(ruoloUtente==='professionista'){
        totPrev[p.id]=calcolaParcella(base,p.cassa_perc,p.iva_perc,!!p.ritenuta,p.ritenuta_perc||20,p.spese_forfait).totale;
      }else{
        /* 10 nov 2026 — meno lo sconto, piu' l'IVA: la formula e' una sola */
        totPrev[p.id]=prevTotaleCliente(base,p);
      }
    });

    /* prossimi lavori, ordinati per data */
    const pross=aperti.slice().sort((a,b)=>(a.data_prevista||"9999").localeCompare(b.data_prevista||"9999"));
    /* calendario: cosa c'e' nei prossimi 7 giorni */
    const set7=aperti.filter(l=>l.data_prevista&&l.data_prevista>=oggi&&l.data_prevista<=lim7)
                     .sort((a,b)=>a.data_prevista.localeCompare(b.data_prevista));
    /* agenda: lavori aperti raggruppati per operatore */
    /* 20 nov 2026 (collaudo Agenda) — una persona nel Cestino contava ancora:
       la scheda diceva «Operatore · 4 lavori» senza nome. Adesso conta solo
       chi c'e' (opeMap); i suoi lavori sono «senza nessuno», come nell'Agenda. */
    const perOpe={};aperti.forEach(l=>{if(l.operatore_id&&(l.operatore_id in opeMap))perOpe[l.operatore_id]=(perOpe[l.operatore_id]||0)+1;});
    const opeOrd=Object.keys(perOpe).sort((a,b)=>perOpe[b]-perOpe[a]);
    /* 20 nov 2026 (si' di Alex) — quanti lavori/pratiche aperti non hanno nessuno
       (anche quelli di una persona nel Cestino). Si dice solo se c'e' una squadra. */
    const senzaNessuno=OPE.length?aperti.filter(l=>!l.operatore_id||!(l.operatore_id in opeMap)).length:0;
    /* ===== 12 agosto 2026 — MEZZI E STRUMENTI SONO DUE COSE DIVERSE =====
       Stanno nella stessa tabella, distinti dalla colonna "categoria", e qui
       il Riepilogo li contava insieme: la scheda diceva "2 mezzi in azienda",
       ci cliccavi sopra ed entrando nei Mezzi ne trovavi 1. L'altro era la
       stazione totale. E la verifica del ponteggio scaduta compariva come
       "1 mezzo con scadenza passata", portandoti nei Mezzi.

       Ma la cosa grave era per il PROFESSIONISTA. La sezione Strumenti
       promette TRE VOLTE "il Riepilogo ti avvisa prima che scadano" (e gli
       aiuti una quarta). Non era vero: la scheda Strumenti nel Riepilogo non
       esisteva, e l'unica che leggeva quelle scadenze — la scheda Mezzi — per
       lui e' nascosta. Un ingegnere con la stazione totale fuori taratura non
       lo scopriva mai dalla prima pagina, e una misura presa con uno strumento
       fuori taratura non vale. */
    const _pro=(ruoloUtente==='professionista');
    const _attr=m=>m&&m.categoria==="attrezzatura";
    const MZveicoli=MZ.filter(m=>!_attr(m));
    const MZstrum  =MZ.filter(_attr);
    const mzNome=Object.fromEntries(MZ.map(m=>[m.id,m.nome||"Mezzo"]));
    const _scadDi=elenco=>{
      const ids=new Set(elenco.map(m=>m.id));
      return MZS.filter(v=>ids.has(v.mezzo_id)&&(v.scadute>0||(v.prossima_data&&v.prossima_data<=lim30)))
                .sort((a,b)=>String(a.prossima_data||"9999").localeCompare(String(b.prossima_data||"9999")));
    };
    /* 20 nov 2026 (voce Strumenti) — con una taratura scaduta e una
       manutenzione fra 10 giorni la riga diceva «Stazione totale · Manutenzione
       strumento»: prossimo_titolo e' la PROSSIMA, non quella passata. Se c'e'
       una scaduta, il nome e' il suo (la piu' vecchia ancora aperta). */
    const _oggiMz=todayStr();
    const _titMz=v=>{
      if(v.scadute>0){
        const x=SC.filter(r=>String(r.mezzo_id)===String(v.mezzo_id)&&r.stato!=="fatta"&&r.data_scadenza&&r.data_scadenza<_oggiMz)
                  .sort((a,b)=>a.data_scadenza.localeCompare(b.data_scadenza))[0];
        if(x)return x.titolo||"Scadenza";
      }
      return v.prossimo_titolo||"";
    };
    const mzAvvisa=_scadDi(MZveicoli);
    /* 24 nov 2026 (studio, voce Assistente) — la scheda diceva «1 con
       scadenza vicina» e sotto «scaduta». Adesso: «1 con scadenza passata»,
       e se ce ne sono anche di vicine «2 da guardare · 1 passata». */
    const _mzLab=el=>{const p=el.filter(v=>v.scadute>0).length;
      return p===el.length ? p+(p===1?" con scadenza passata":" con scadenze passate")
                           : el.length+" da guardare · "+p+(p===1?" passata":" passate");};
    const stAvvisa=_scadDi(MZstrum);
    /* squadra: quanti lavori aperti ha ciascuno */
    /* carte: saldo per carta */
    const saldoMap=Object.fromEntries(CAS.map(x=>[x.carta_id,+x.saldo||0]));
    const carteAtt=CA.filter(c=>c.stato!=="chiusa");
    const saldoTot=carteAtt.reduce((s,c)=>s+(saldoMap[c.id]||0),0);
    /* condomini: quanti lavori aperti per ciascuno */
    const perCli={};aperti.forEach(l=>{if(l.cliente_id)perCli[l.cliente_id]=(perCli[l.cliente_id]||0)+1;});
    const cliOrd=Object.keys(perCli).sort((a,b)=>perCli[b]-perCli[a]);
    /* scadenzario */
    /* 12 agosto 2026 — anche le scadenze delle PERSONE (visita medica,
       formazione sicurezza, documento, permesso di soggiorno). Prima il
       Riepilogo leggeva solo gest_scadenze: per un'impresa edile mancavano
       proprio quelle che portano le sanzioni, e lo Scadenzario intanto
       prometteva che "quelle gia' passate finiscono in cima al Riepilogo". */
    const SCP=await pScadPers;                    /* partita in cima, qui si aspetta */
    const scTutte=SC.concat(SCP);
    const scAperte=scTutte.filter(x=>x.stato!=="fatta"&&x.data_scadenza&&x.data_scadenza<=lim30)
                     .sort((a,b)=>a.data_scadenza.localeCompare(b.data_scadenza));

    /* ---- "Da sistemare oggi": la scorciatoia in cima ----
       Non calcola niente di nuovo: raccoglie i numeri già contati qui sopra
       e li mette in fila dal più urgente. Le schede sotto restano identiche.
       Se non c'e' niente di scaduto o in ritardo, lo dice e basta. */
    const lavOggi = aperti.filter(l=>l.data_prevista===oggi);
    /* le scadenze legate a un mezzo (revisione, assicurazione...) sono le stesse
       righe che la vista gest_mezzi_scadenze conta per i Mezzi: le tolgo da qui,
       altrimenti la stessa cosa comparirebbe due volte con parole diverse. */
    const scScadute = scAperte.filter(x=>x.data_scadenza<oggi&&!x.mezzo_id);
    const mzScaduti = mzAvvisa.filter(v=>v.scadute>0);
    const limVecchio = _giorniDopo(oggi,-7);
    const prevFermi = attesa.filter(p=>p.data&&String(p.data)<limVecchio);
    const totScadute = scadute.reduce((s,f)=>s+totaleFatt(f),0);

    const DA=[];
    const _proRie=(ruoloUtente==='professionista');
    const nn=(n,uno,tanti)=>n+" "+(n===1?uno:tanti);
    if(scadute.length)   DA.push({g:1,male:1,t:nn(scadute.length,"fattura scaduta","fatture scadute"),
                                  d:"Non ti hanno ancora pagato: "+eur(totScadute),go:"fatture"});
    /* 24 nov 2026 (giro dello studio) — anche la fattura di un FORNITORE scaduta
       sale qui: prima stava solo nella scheda Fornitori, rossa ma in fondo. */
    try{
      const _ffScad=(fornTabOk?FFOR:[]).filter(f=>f.stato!=="pagata"&&f.scadenza&&f.scadenza<oggi);
      if(_ffScad.length)DA.push({g:1,male:1,t:nn(_ffScad.length,"fattura di un fornitore scaduta","fatture di fornitori scadute"),
        d:"Da pagare: "+eur(_ffScad.reduce((t,f)=>t+(+f.importo||0),0)),go:"fornitori"});
    }catch(e){}
    if(daFatt.length)    DA.push({g:2,male:1,t:nn(daFatt.length,"lavoro finito da fatturare","lavori finiti da fatturare"),
                                  d:(daFatt.length===1?"Vale ":"Valgono ")+eur(totDaFatt)+(daFatt.length===1?" e non è ancora in nessuna fattura":" e non sono ancora in nessuna fattura"),go:"fatture"});
    /* 7 nov 2026 — LE FATTURE IN BOZZA DIMENTICATE. Una bozza non e' «da
       incassare» (non e' emessa) e non e' «da fatturare» (il lavoro e' gia'
       dentro una fattura): quei soldi non comparivano da nessuna parte.
       Visto sul reparto giardiniere di Alex: 2 bozze, 2.082,10 €, ferme da
       70 e 97 giorni, con «Da incassare 0» e «Da fatturare 0».
       Si avvisa solo dopo 7 giorni: una bozza di ieri e' lavoro in corso. */
    const limBozza = _giorniDopo(oggi,-7);
    const bozzeFerme = FT.filter(f=>f.stato==="bozza"&&fattSegno(f)>0&&String(f.data||String(f.created_at||"").slice(0,10)||oggi)<limBozza);
    if(bozzeFerme.length){
      const totBozze=bozzeFerme.reduce((s,f)=>s+totaleFatt(f),0);
      const piuVecchia=bozzeFerme.reduce((m,f)=>{const d=String(f.data||String(f.created_at||"").slice(0,10));return (!m||d<m)?d:m;},"");
      const gg=piuVecchia?Math.round((new Date(oggi)-new Date(piuVecchia))/86400000):0;
      const da=gg>=60?("più di "+Math.floor(gg/30)+" mesi"):(gg+" giorni");
      DA.push({g:2,male:1,t:nn(bozzeFerme.length,"fattura in bozza mai mandata","fatture in bozza mai mandate"),
               d:eur2(totBozze)+(bozzeFerme.length>1?", la più vecchia ferma da ":" fermi da ")+da,go:"fatture"});   /* 12 nov 2026 (terzo giro): «fermi da più di 3 mesi» valeva solo per la più vecchia */
    }
    /* 24 nov 2026 (studio, voce Assistente, consiglio fatto col si' di Alex) —
       le INTEGRAZIONI chieste dal Comune sono la cosa piu' urgente dello studio:
       se non si mandano in tempo la pratica si archivia. Prima le vedeva solo la
       chat. La riga porta alle Pratiche gia' filtrate su «Integrazioni richieste». */
    const integr=_proRie?aperti.filter(l=>l.pratica_stato==="integrazioni"):[];
    if(integr.length)    DA.push({g:1,male:1,t:nn(integr.length,"pratica con integrazioni da mandare al Comune","pratiche con integrazioni da mandare al Comune"),
                                  d:(integr[0].descrizione||"Pratica")+(integr.length>1?" e altre":""),act:"rie-integr"});
    if(ritardo.length)   DA.push({g:1,male:1,t:nn(ritardo.length,"lavoro in ritardo","lavori in ritardo"),
                                  d:"La data prevista è già passata",go:"lavori"});
    if(scScadute.length) DA.push({g:1,male:1,t:nn(scScadute.length,"scadenza passata","scadenze passate"),
                                  d:(scScadute[0].titolo||"Scadenza")+(scScadute[0]._persona?" · "+scScadute[0]._nome:"")+(scScadute.length>1?" e altre":""),go:"scadenzario"});
    /* ⛔ 18 settembre 2026 — NON allo studio tecnico: i Mezzi gli sono
       nascosti dal menu (TAB_NASCOSTI_PRO), quindi la riga lo invitava a
       cliccare per andare in una sezione che per lui non esiste.
       Le tarature dei suoi strumenti restano: sono la riga qui sotto. */
    /* 24 nov 2026 — il tagliando a km (sql/2026-11-24-mezzi-tagliando-km.sql):
       passato = rosso, entro 1.000 km = da guardare. I km sono quelli del mezzo,
       aggiornati dalle uscite e dai rientri. Se la lettura fallisce, niente riga. */
    if(!_pro){
      let _tg=[];
      try{
        const rt=await sb.from("gest_mezzi").select("id,nome,km_attuali,tagliando_ogni_km,tagliando_ultimo_km")
          .eq("user_id",sbUid).or(_cliOr(mid)).not("tagliando_ogni_km","is",null).not("tagliando_ultimo_km","is",null).not("km_attuali","is",null);
        _tg=((rt&&!rt.error&&rt.data)||[]).map(m=>Object.assign({},m,{manca:(+m.tagliando_ultimo_km)+(+m.tagliando_ogni_km)-(+m.km_attuali)}))
          .filter(m=>m.manca<=1000).sort((a,b)=>a.manca-b.manca);
      }catch(e){}
      if(_tg.length){
        const _km=n=>String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g,".")+" km";
        const _pass=_tg.filter(m=>m.manca<0).length;
        DA.push({g:_pass?1:2,male:1,
          t:_pass?nn(_pass,"mezzo col tagliando passato","mezzi col tagliando passato"):nn(_tg.length,"mezzo col tagliando vicino","mezzi col tagliando vicino"),
          d:(_tg[0].nome||"Mezzo")+" · "+(_tg[0].manca<0?"passato di "+_km(_tg[0].manca):"fra "+_km(_tg[0].manca))+(_tg.length>1?" e altri":""),go:"mezzi"});
      }
    }
    if(!_pro && mzScaduti.length) DA.push({g:1,male:1,t:nn(mzScaduti.length,"mezzo con scadenza passata","mezzi con scadenza passata"),
                                  d:(mzNome[mzScaduti[0].mezzo_id]||"Mezzo")+(_titMz(mzScaduti[0])?" · "+_titMz(mzScaduti[0]):""),go:"mezzi"});
    /* strumenti e attrezzature: riga loro, e porta nella sezione giusta.
       Per lo studio tecnico e' l'avviso della taratura, quello promesso. */
    const stScaduti = stAvvisa.filter(v=>v.scadute>0);
    if(stScaduti.length) DA.push({g:1,male:1,
      t:nn(stScaduti.length, _pro?"strumento con scadenza passata":"attrezzatura con scadenza passata",
                             _pro?"strumenti con scadenza passata":"attrezzature con scadenza passata"),
      d:(mzNome[stScaduti[0].mezzo_id]||(_pro?"Strumento":"Attrezzatura"))+(_titMz(stScaduti[0])?" · "+_titMz(stScaduti[0]):""),
      go:"attrezzature"});
    if(inPerdita.length) DA.push({g:1,male:1,t:nn(inPerdita.length,"lavoro in perdita","lavori in perdita"),
                                  d:"Fra spese, fornitori e manodopera esce più di quello che entra",go:"report"});
    if(quasiPerdita.length){ const q=quasiPerdita[0];
      DA.push({g:1,male:1,t:nn(quasiPerdita.length,"lavoro sta per andare in perdita","lavori stanno per andare in perdita"),
        d:(q.descrizione||q.dove||"Lavoro")+": hai già speso il "+Math.round(_spesoL(q)/q.importo*100)+"% di quello che vale",go:"lavori"}); }
    /* patente a crediti: sotto 15 l'impresa non può operare in cantiere,
       quindi avviso già a 20 per dare il tempo di recuperarli. */
    const patC = AZ&&AZ.pat_crediti!=null ? +AZ.pat_crediti : null;
    /* la patente a crediti serve a chi entra in cantiere: uno studio tecnico
       non ce l'ha, e vedersi un allarme rosso su un adempimento che non lo
       riguarda fa solo perdere fiducia nel resto degli avvisi (9/8/2026) */
    const _patNo=(ruoloUtente==='professionista');
    if(!_patNo&&patC!=null&&patC<15)      DA.push({g:1,male:1,t:"Patente a crediti sotto il minimo — "+patC+(patC===1?" credito":" crediti"),
                                  d:"Sotto 15 crediti non si può operare in cantiere",act:"rie-azienda"});
    else if(!_patNo&&patC!=null&&patC<20) DA.push({g:2,t:"Patente a crediti quasi al minimo — "+patC+" crediti",
                                  d:"Il minimo per operare in cantiere è 15",act:"rie-azienda"});
    /* 16 dic 2026 — la patente a crediti di chi lavora con la sua partita IVA
       (Squadra, contratto «Partita IVA (subappalto)»): stesse soglie */
    if(!_patNo){
      const _pv=OPE.filter(o=>/partita\s*iva/i.test(String(o.tipo_contratto||""))&&o.pat_crediti!=null&&isFinite(+o.pat_crediti));
      const _sotto=_pv.filter(o=>+o.pat_crediti<15), _quasi=_pv.filter(o=>+o.pat_crediti>=15&&+o.pat_crediti<20);
      if(_sotto.length)DA.push({g:1,male:1,t:nn(_sotto.length,"persona in squadra con la patente sotto il minimo","persone in squadra con la patente sotto il minimo"),
        d:_sotto.map(o=>(o.nome||"Senza nome")+" ("+o.pat_crediti+")").join(", ")+": sotto 15 crediti non può entrare in cantiere",go:"squadra"});
      if(_quasi.length)DA.push({g:2,t:nn(_quasi.length,"persona in squadra con la patente quasi al minimo","persone in squadra con la patente quasi al minimo"),
        d:_quasi.map(o=>(o.nome||"Senza nome")+" ("+o.pat_crediti+")").join(", ")+": il minimo per il cantiere è 15",go:"squadra"});
    }
    if(lavOggi.length)   DA.push({g:2,t:nn(lavOggi.length,"lavoro in programma oggi","lavori in programma oggi"),
                                  d:(lavOggi[0].descrizione||"Lavoro")+(lavOggi.length>1?" e altri":""),go:"lavori"});
    /* ⚠️ 21 agosto 2026 — IL TITOLO DICEVA UNA COSA E LA SCHEDA UN'ALTRA.
       Qui c'era «1 preventivo senza risposta», e due centimetri sotto la
       scheda Preventivi diceva «2 in attesa di risposta». Non sono numeri
       sbagliati — sono due conti diversi: uno e' «fermo da piu' di una
       settimana», l'altro «in attesa» — ma sullo stesso schermo, con le
       stesse parole e numeri diversi, sembra un errore del gestionale.
       ⛔ Il titolo adesso dice DA QUANTO, che e' quello che lo distingue. */
    if(prevFermi.length) DA.push({g:2,male:1,t:nn(prevFermi.length,"preventivo fermo da più di una settimana","preventivi fermi da più di una settimana"),
                                  /* ⚠️ 21 agosto 2026 — con UNO si leggeva "Fermi ... vanno sollecitati".
                                     Il titolo il singolare ce l'aveva (nn), la riga sotto no. Visto da
                                     Alessio in una foto. Stessa famiglia di "le 1 righe rimaste uguali". */
                                  d:prevFermi.length===1
                                      ? "Forse va sollecitato"
                                      : "Forse vanno sollecitati",go:"preventivi"});

    /* 11 nov 2026 — BOLLE CONTRO FATTURE: se in una fattura di un fornitore
       c'e' merce in piu' o che non e' in nessuna bolla (questo mese o il
       mese scorso), lo dice qui. Stessa bfConfronta di «Acquisti del mese»;
       si legge con acqCaricaMese, cioe' le stesse righe che vedi aprendolo.
       Senza bolle fotografate non si dice niente. */
    if(typeof bfConfronta==="function"&&typeof acqCaricaMese==="function"){
      try{
        const _m0=todayStr().slice(0,7), _d=new Date(+_m0.slice(0,4),+_m0.slice(5,7)-2,1);
        const _m1=_d.getFullYear()+"-"+String(_d.getMonth()+1).padStart(2,"0");
        for(const _m of [_m0,_m1]){
          if(await acqCaricaMese(_m)) continue;
          const _bf=bfConfronta(acqRighe,acqFornNomi).filter(f=>f.problemi&&f.nBolle&&f.nFatture);
          const _n=_bf.reduce((s,f)=>s+f.problemi,0);
          if(!_n) continue;
          DA.push({g:1,male:1,t:nn(_n,"cosa in fattura non torna con le bolle","cose in fattura non tornano con le bolle")+(_m===_m1?" (mese scorso)":""),
            d:_bf.map(f=>f.nome).slice(0,3).join(", "),act:"rie-bolle",mese:_m});
          break;
        }
      }catch(_){}
    }

    /* dati azienda mancanti: va in cima a tutto il resto. Senza nome e partita
       IVA i PDF di preventivi e fatture escono senza intestazione, quindi è la
       prima cosa da fare appena ci si iscrive. */
    if(!AZ||!(AZ.nome||"").trim()||!(AZ.piva||"").trim()){
      DA.unshift({g:2,pri:0,t:"Completa i dati della tua azienda",
                  d:"Nome e partita IVA compaiono in cima a ogni preventivo e fattura",act:"rie-azienda"});
    }

    /* ⛔ 18 settembre 2026 — PRIMA LE GRAVI, E NIENTE SPARISCE IN SILENZIO.
       Due difetti in una riga sola, trovati insieme:
       1. la fascia diceva «N cose che chiedono attenzione» e ne disegnava 5.
          Con undici voci — e ci si arriva — sei sparivano senza che niente
          lo dicesse. È la stessa cosa del controllo del computo: dire che
          c'è qualcosa e non far vedere dove.
       2. non veniva ordinata: il campo `g` (1 grave, 2 attesa) serviva solo
          al colore. Le voci uscivano nell'ordine in cui sono scritte qui
          sopra, quindi «Patente a crediti sotto il minimo» — l'unica che
          dice all'impresa che in cantiere non ci puo' entrare — poteva
          restare fuori dalle prime cinque, spinta giù da cose meno gravi.
       Adesso: prima le gravi (pri, se c'è, se no g), l'ordine dentro il
       gruppo resta quello scritto, e le altre si aprono qui sotto senza
       cambiare pagina. */
    /* \u26a0\ufe0f LO ZERO NON \u00c8 VUOTO. Qui la prima volta c'era `(...)||9`: con
       `pri:0` \u2014 i dati azienda, che devono stare in cima \u2014 JavaScript legge
       lo zero come vuoto e ci metteva 9, cio\u00e8 in fondo. Visto in anteprima
       prima di toccare i file. Niente `||` sui numeri che possono valere 0. */
    const _quantoUrge=function(x){
      const v=(x&&x.pri!=null)?x.pri:(x?x.g:null);
      return (v==null||isNaN(+v))?9:(+v);
    };
    DA.sort(function(a,b){ return _quantoUrge(a)-_quantoUrge(b); });

    /* ============================================================
       16 dic 2026 — «EMILIA TI CERCA LEI» (pezzo 4)
       Le cose da fare OGGI, con id e pulsanti, per il primo messaggio di
       Emilia in «Emilia assistenza» (js/gest-chat.js, mostraOggi).
       ⛔ NON calcola niente di nuovo: usa le liste gia' fatte qui sopra
       (scadute, ritardo, prevFermi, scScadute, integr), cosi' i numeri
       sono gli stessi della pagina di partenza. La chat si limita a scriverli.
       ⚠️ I pulsanti sono quelli che la chat sa gia' fare: data-apri (lav,
       prev, fatt, scad) data-pagata e data-sollecito. Un tipo nuovo va insegnato li'.
       ============================================================ */
    try{
      const _nomeCli=id=>{const c=CLI.find(x=>String(x.id)===String(id));return c&&c.nome?String(c.nome).trim():"";};
      const _gg=(n,u,t)=>n+" "+(n===1?u:t);
      const _corto=t=>{t=String(t||"").replace(/\s+/g," ").trim();return t.length>60?t.slice(0,57).trim()+"…":t;};
      const _R=[];                       /* {g, t, d, b:[{k:'apri'|'pagata', tipo, id}], cat} */
      const _n={f:0,l:0,p:0,s:0,i:0,b:0,t:0};
      scadute.slice().sort((a,b)=>String(a.data||"").localeCompare(String(b.data||""))).forEach((f,i)=>{
        _n.f++; if(i>=3)return;
        const sc=scadenza(f), gg=sc?Math.max(-_giorniA(sc),0):0, cn=_nomeCli(f.cliente_id);
        _R.push({g:1,cat:"f",t:"Fattura "+(f.numero?("n. "+f.numero+"/"+fattAnno(f)):"senza numero")+(cn?" · "+cn:"")+" · "+eur(totaleFatt(f)),
                 d:gg?"Scaduta da "+_gg(gg,"giorno","giorni"):"Scade oggi",
                 b:[{k:"apri",tipo:"fatt",id:f.id},{k:"pagata",id:f.id},{k:"sollecito",id:f.id}]});
      });
      /* 17 dic 2026 (Emilia, pezzo 6-A) — «FATTURA EMESSA DA PIU' DI 30 GIORNI, NON PAGATA».
         ⛔ NON duplica la scheda rossa: una fattura e' «scaduta» (lista scadute, sopra)
         quando passa la sua scadenza, di solito data + 30 giorni. Qui entrano SOLO
         quelle che hanno piu' di 30 giorni dalla data ma NON sono ancora scadute
         (pagamento a 60/90 giorni, o scadenza scritta a mano piu' in la'). Chi paga a
         30 giorni le ha gia' tutte nella scheda rossa, col pulsante «Manda un sollecito». */
      const _idScad=new Set(scadute.map(f=>String(f.id)));
      const _lim30f=_giorniDopo(oggi,-30);
      daInc.filter(f=>!_idScad.has(String(f.id))&&fattSegno(f)>0&&f.data&&String(f.data)<_lim30f&&totaleFatt(f)>0)
        .sort((a,b)=>String(a.data).localeCompare(String(b.data))).forEach((f,i)=>{
        _n.t++; if(i>=2)return;
        const gg=Math.max(-_giorniA(f.data),0), cn=_nomeCli(f.cliente_id)||String(f.cli_nome||"").trim();
        _R.push({g:2,cat:"t",t:"Fattura emessa da più di 30 giorni, non pagata"+(cn?" · "+cn:"")+" · "+eur(totaleFatt(f)),
                 d:"Emessa da "+_gg(gg,"giorno","giorni")+"; non è ancora scaduta",
                 b:[{k:"apri",tipo:"fatt",id:f.id},{k:"sollecito",id:f.id}]});
      });
      integr.forEach((l,i)=>{ _n.i++; if(i>=2)return;
        _R.push({g:1,cat:"i",t:"Integrazioni da mandare al Comune: "+_corto(l.descrizione||"Pratica"),d:"Se non le mandi in tempo la pratica si archivia",b:[{k:"apri",tipo:"lav",id:l.id}]}); });
      ritardo.filter(l=>!(_proRie&&l.pratica_stato==="integrazioni")).forEach((l,i)=>{
        _n.l++; if(i>=2)return;
        const gg=l.data_prevista?Math.max(-_giorniA(l.data_prevista),0):0;
        _R.push({g:1,cat:"l",t:(_proRie?"Pratica":"Lavoro")+" in ritardo: "+_corto(l.descrizione||l.dove||"senza nome"),
                 d:gg?"Era prevista "+_gg(gg,"giorno","giorni")+" fa":"La data prevista è passata",b:[{k:"apri",tipo:"lav",id:l.id}]});
      });
      const _sc7=scAperte.filter(x=>!x.mezzo_id&&x.data_scadenza>=oggi&&x.data_scadenza<=lim7);
      scScadute.forEach((x,i)=>{ _n.s++; if(i>=2)return;
        const gg=Math.max(-_giorniA(x.data_scadenza),0);
        _R.push({g:1,cat:"s",t:"Scadenza passata: "+(x.titolo||"Scadenza")+(x._persona?" · "+x._nome:""),d:gg?"Da "+_gg(gg,"giorno","giorni"):"",b:x.id&&!x._persona?[{k:"apri",tipo:"scad",id:x.id}]:[{k:"vai",sez:"scadenzario"}]}); });
      prevFermi.forEach((p,i)=>{ _n.p++; if(i>=2)return;
        const gg=p.data?Math.max(-_giorniA(p.data),0):0, cn=_nomeCli(p.cliente_id);
        _R.push({g:2,cat:"p",t:(_proRie?"Parcella ferma: ":"Preventivo fermo: ")+(cn||"senza cliente")+" · "+eur(totPrev[p.id]||0),
                 d:gg?"Fermo da "+_gg(gg,"giorno","giorni"):"",b:[{k:"apri",tipo:"prev",id:p.id}]});
      });
      /* 17 dic 2026 (Emilia, pezzo 5-A) — LE FATTURE IN BOZZA FERME (da piu' di 7 giorni:
         bozzeFerme, calcolata sopra) entrano nel primo messaggio: la piu' vecchia prima. */
      bozzeFerme.slice().sort((a,b)=>String(a.data||String(a.created_at||"").slice(0,10)).localeCompare(String(b.data||String(b.created_at||"").slice(0,10)))).forEach((f,i)=>{
        _n.b++; if(i>=2)return;
        const dB=String(f.data||String(f.created_at||"").slice(0,10)), gg=dB?Math.max(-_giorniA(dB),0):0, cn=_nomeCli(f.cliente_id)||String(f.cli_nome||"").trim();
        _R.push({g:2,cat:"b",t:"Fattura in bozza"+(cn?" · "+cn:"")+" · "+eur(totaleFatt(f)),
                 d:gg?"Ferma da "+_gg(gg,"giorno","giorni"):"",b:[{k:"apri",tipo:"fatt",id:f.id}]});
      });
      _sc7.forEach((x,i)=>{ _n.s++; if(i>=2)return;
        const gg=_giorniA(x.data_scadenza);
        let dt=""; try{dt=new Date(x.data_scadenza+"T12:00:00").toLocaleDateString("it-IT",{day:"numeric",month:"long"});}catch(e){}
        _R.push({g:2,cat:"s",t:"Scadenza "+(gg===0?"oggi":(gg===1?"domani":"fra "+gg+" giorni"))+": "+(x.titolo||"Scadenza")+(x._persona?" · "+x._nome:""),d:dt,b:!x._persona?[{k:"apri",tipo:"scad",id:x.id}]:[{k:"vai",sez:"scadenzario"}]}); });
      const _ord=_R.filter(r=>r.g===1).concat(_R.filter(r=>r.g!==1));
      const _tot=_n.f+_n.i+_n.l+_n.p+_n.s+_n.b+_n.t;
      window._tiOggi={mid:String(mid),pro:_proRie,tot:_tot,righe:_ord.slice(0,5),altre:Math.max(_tot-Math.min(_ord.length,5),0),ora:Date.now()};
      document.dispatchEvent(new CustomEvent("ti-oggi-pronto"));
    }catch(e){ window._tiOggi=null; }

    /* ⛔ QUALI SEZIONI VANNO MALE: si prende da qui e da nessun'altra parte,
       cioe' dalla stessa lista che leggi nella fascia. «Lavoro in programma
       oggi» NON e' un guaio, e infatti non ha il segno «male». */
    _rieMale=new Set(DA.filter(x=>x.male&&x.go&&+x.g===1).map(x=>x.go));
    /* 7 nov 2026 — g:2 e' «da guardare», non «va male»: pallino AMBRA.
       Se la stessa sezione ha anche un guaio vero, vince il rosso. */
    _rieAttesa=new Set(DA.filter(x=>x.male&&x.go&&+x.g!==1&&!_rieMale.has(x.go)).map(x=>x.go));
    _rieMotivo={};
    DA.forEach(function(x){ if(x.male&&x.go&&!_rieMotivo[x.go]) _rieMotivo[x.go]=x.t; });

    const ra=$("#rie-alert");
    if(ra){
      if(!DA.length){
        ra.innerHTML='<div class="rie-oggi tutto-ok">'
          + '<div class="ro-tit"><span class="ro-pallino"></span>Tutto in ordine</div>'
          + '<div class="ro-sotto">Niente di scaduto e niente in ritardo. Buon lavoro.</div>'
          + '</div>';
      }else{
        /* 9 ott 2026 — «PARTI DA QUI»: la prima voce della lista, in grande, col
           pulsante per andarci. Non legge niente di nuovo (usa DA) e non costa
           crediti. Il secondo pulsante apre la chat già con la domanda. */
        const _p=DA[0];
        /* 6 nov 2026 — le frasi sotto che non aggiungono niente al titolo
           («5 lavori in ritardo» / «La data prevista è già passata») non si
           scrivono. Restano quelle che dicono QUALE (il nome della persona,
           del mezzo). */
        const _VUOTE=new Set(["La data prevista è già passata","Il giorno che avevi segnato è già passato",
          "Un cliente ti ha scritto dalla tua pagina su TrovaImpresa","Forse vanno sollecitati"]);
        const _dett=x=>_VUOTE.has(String(x||"").trim())?"":(x||"");
        const _chatOk=!!document.querySelector('nav.tabs button[data-tab="chat"]');
        /* 6 nov 2026: bordo e scritta blu scuro come il resto del gestionale (prima viola) */
        const _parti='<div class="rie-parti" style="background:#fff;border:2px solid #0a2a4d;border-radius:16px;padding:20px;margin-bottom:16px">'
          + '<div style="font-size:15px;font-weight:700;letter-spacing:.04em;color:#0066ff">PARTI DA QUI</div>'
          + '<div style="font-size:26px;font-weight:700;margin:6px 0 4px">'+esc(_p.t)+'</div>'
          + (_dett(_p.d)?'<div style="font-size:18px;color:#586574;margin-bottom:12px">'+esc(_dett(_p.d))+'</div>':'<div style="margin-bottom:12px"></div>')
          + '<button type="button" class="btn-primary" style="font-size:19px;padding:13px 20px;margin:4px 8px 0 0" '
          +   (_p.act?'data-action="'+_p.act+'"'+(_p.mese?' data-mese="'+_p.mese+'"':''):'data-action="rie-go" data-go="'+_p.go+'"')+'>Vai a sistemare</button>'
          + (_chatOk?'<button type="button" class="btn emilia-btn" id="rie-chiedi-ai" style="font-size:19px;padding:13px 20px;margin:4px 0 0">Chiedi a Emilia cosa fare oggi</button>':'')
          + '</div>';
        /* 6 nov 2026 — la prima cosa sta gia' grande in «Parti da qui»:
           nella lista sotto non si ripete. Prima «5 lavori in ritardo» era
           scritto due volte una sotto l'altra (e una terza nella scheda). */
        const _RS=DA.slice(1);
        ra.innerHTML=_parti+(!_RS.length?'':'<div class="rie-oggi">'
          + '<div class="ro-tit"><span class="ro-pallino"></span>'+(_RS.length===1?"Poi c'è anche":"Poi ci sono anche")+'</div>'
          + '<div class="ro-sotto">'+(_RS.length===1?"Un'altra cosa che chiede attenzione.":_RS.length+" altre cose che chiedono attenzione.")+' Clicca una riga per andarci.</div>'
          + _RS.map(function(r,i){
              return '<div class="ro-riga '+(r.g===1?"grave":"attesa")+'"'
            +   (i>=5?' data-ro-piu="1" style="display:none"':'')+' '
            +   (r.act?'data-action="'+r.act+'"'+(r.mese?' data-mese="'+r.mese+'"':''):'data-action="rie-go" data-go="'+r.go+'"')+'>'
            +   '<span class="ro-testo">'+esc(r.t)+(_dett(r.d)?'<span class="ro-dett">'+esc(_dett(r.d))+'</span>':'')+'</span>'
            +   '<span class="ro-freccia">›</span>'
            + '</div>';}).join("")
          + (_RS.length>5
              ? '<div class="ro-riga attesa" id="ro-piu-tasto" data-action="rie-piu">'
                + '<span class="ro-testo">'+((_RS.length-5)===1?"Vedi l'altra":'Vedi le altre '+(_RS.length-5))+'</span>'
                + '<span class="ro-freccia">›</span></div>'
              : '')
          + '</div>');
      }
      /* 9 ott 2026 — «FOTOGRAFA»: un solo punto d'ingresso per le foto.
         Non decide l'AI che foto è (costerebbe un credito in più): scegli tu. */
      ra.insertAdjacentHTML("afterbegin",
        '<button type="button" class="btn-primary" id="rie-foto" style="display:none;font-size:19px;font-weight:700;padding:13px 20px;margin-bottom:14px">📷 Fotografa</button>');
      /* 7 nov 2026 — il pulsante resta (nascosto) per chi lo chiama per id:
         in vista c'e' la scorciatoia «Fotografa un foglio» dell'Assistente. */
      const _bF=ra.querySelector("#rie-foto");
      if(_bF)_bF.onclick=rieFotoScegli;
      const _bAI=ra.querySelector("#rie-chiedi-ai");
      if(_bAI)_bAI.onclick=function(){
        const t=document.querySelector('nav.tabs button[data-tab="chat"]'); if(!t)return;
        t.click(); window.scrollTo(0,0);
        setTimeout(function(){
          const c=document.getElementById("chat-domanda"), m=document.getElementById("chat-manda");
          if(!c||!m)return;
          c.value="Guarda le mie fatture da incassare, le scadenze, i lavori e le richieste dal sito: cosa devo fare oggi, in ordine di importanza? Dammi al massimo 3 cose.";
          m.click();
        },600);
      };
      /* il secondo giro di letture è andato male: i numeri di spese, foto e
         totali possono essere incompleti. Meglio dirlo che far finta di niente. */
      if(erroreLettura2)ra.insertAdjacentHTML("afterbegin",
        '<div class="rie-errore"><b>Alcuni numeri non si sono caricati</b> (spese, foto o totali): '
        +'quello che vedi può essere incompleto. '
        +'<button class="btn" data-action="rie-riprova">Riprova</button></div>');
      /* 19 settembre 2026 — le richieste dal sito e i promemoria passati.
         I loro numeri li ha gestionale-app.html, che può averli già pronti
         o non ancora: chiama lui questa stessa funzione quando arrivano.
         Chi finisce per ultimo completa la fascia. */
      try{ if(window.rieVociExtra)window.rieVociExtra(); }catch(e){}
    }

    /* ---- le 12 schede, nello stesso ordine del menu ---- */
    const C=[];

    C.push(rieCard({
      tab:"lavori", titolo:_lav(), n:aperti.length, dati:L.length>0,
      lab: ritardo.length? ritardo.length+" in ritardo":_plur(aperti.length,"lavoro aperto","lavori aperti"),
      tono: ritardo.length?"err":(aperti.length?"attesa":"ok"),
      vuoto:"Nessun lavoro aperto",
      /* 24 nov 2026 (studio, voce Assistente) — una pratica depositata o in
         istruttoria con la data passata diceva «9 giorni fa», come una in
         ritardo: Pratiche e Calendario dicono «Al Comune». */
      righe: pross.slice(0,2).map(l=>{const q=quando(l.data_prevista);
        const _com=_pro&&(l.pratica_stato==="depositata"||l.pratica_stato==="istruttoria")&&l.data_prevista&&l.data_prevista<oggi;
        return{
        t:l.descrizione||"Lavoro", v:_com?"Al Comune":q.testo, cls:inRitardo(l.stato,l.data_prevista,l.pratica_stato)?"q-passato":(_com?"":q.classe),
        action:"edit-job", id:l.id};})
    }));

    C.push(rieCard({
      tab:"preventivi", titolo:"Preventivi", n:attesa.length, dati:PV.length>0,
      /* 12 nov 2026 — una bozza mai mandata non aspetta nessuna risposta */
      lab:(attesa.length&&attesa.every(p=>p.stato==="bozza"))?_plur(attesa.length,"bozza da mandare","bozze da mandare")
          :(attesa.some(p=>p.stato==="bozza")?"da mandare o in attesa di risposta":"in attesa di risposta"), tono:attesa.length?"attesa":"ok",
      vuoto:"Nessun preventivo in attesa",
      righe: attesa.slice(0,2).map(p=>({
        t:p.titolo||"Preventivo", v:totPrev[p.id]?eur(totPrev[p.id]):"",
        action:"rie-prev", id:p.id}))
    }));

    C.push(rieCard({
      tab:"fatture", titolo:"Fatture", n:eur(totDaInc), dati:(FT.length>0||daFatt.length>0),
      lab: scadute.length
            ? "da incassare · "+scadute.length+(scadute.length===1?" fattura scaduta":" fatture scadute")
            : "da incassare · da fatturare "+eur(totDaFatt),
      tono: scadute.length?"err":(totDaInc>0?"attesa":"ok"),
      vuoto: totDaFatt>0?("Da fatturare: "+eur(totDaFatt)):"Nessuna fattura da incassare",
      righe: daInc.slice()
              .sort((a,b)=>String(a.data||"").localeCompare(String(b.data||"")))
              .slice(0,2).map(f=>{
        const sc=scadenza(f), fuori=sc&&sc<oggi;
        const g=f.data?-_giorniA(f.data):null;
        return {t:"Fattura "+(f.numero?("n. "+f.numero+"/"+fattAnno(f)):"senza numero"),
                v:eur(totaleFatt(f))+(g!=null?" · "+g+" gg":""),
                cls:fuori?"q-passato":"",
                action:"rie-go-fatture", id:f.id};
      })
    }));

    C.push(rieCard({
      tab:"calendario", titolo:"Calendario", n:set7.length, dati:L.some(l=>!!l.data_prevista),
      lab:"nei prossimi 7 giorni", tono:set7.length?"info":"neutro",
      vuoto:"Nessun impegno questa settimana",
      righe: set7.slice(0,2).map(l=>{const q=quando(l.data_prevista);return{
        t:l.descrizione||"Lavoro", v:q.testo, cls:q.classe, action:"edit-job", id:l.id};})
    }));

    if(!tabNascosto("agenda"))C.push(rieCard({
      tab:"agenda", titolo:"Agenda", n:opeOrd.length, dati:L.some(l=>!!l.operatore_id)||senzaNessuno>0,
      lab:_plur(opeOrd.length,"operatore con lavori assegnati","operatori con lavori assegnati"), tono:opeOrd.length?"info":"neutro",
      labNota:senzaNessuno?(senzaNessuno+(ruoloUtente==='professionista'?(senzaNessuno===1?" pratica senza nessuno":" pratiche senza nessuno"):(senzaNessuno===1?" lavoro senza nessuno":" lavori senza nessuno"))):"",
      vuoto:"Nessun lavoro assegnato",
      righe: opeOrd.slice(0,2).map(k=>({
        t:opeMap[k]||"Operatore", v:perOpe[k]+(perOpe[k]===1?" lavoro":" lavori")}))
    }));

    /* il professionista ha Mezzi, Attrezzature e Carte nascosti nel menu:
       le loro schede non devono comparire nemmeno nel Riepilogo, altrimenti
       un clic lo porta in una sezione "fantasma" senza voce di menu */
    /* ⛔ 22 agosto 2026: l'elenco non sta piu' qui dentro — lo dice
       tabNascosto(), che lo dice anche al menu. Vale per lo studio tecnico
       (mezzi, carte) e per l'artigiano (squadra, agenda, carte, e le quattro
       da appalti). */
    const _proNascosto=tabNascosto;
    if(!_proNascosto("mezzi"))C.push(rieCard({
      tab:"mezzi", titolo:"Mezzi", n:MZveicoli.length, dati:MZveicoli.length>0,
      /* 24 nov 2026 — «con scadenza vicina» anche quando era gia' passata */
      lab: mzAvvisa.some(v=>v.scadute>0)? _mzLab(mzAvvisa)
          : mzAvvisa.length? mzAvvisa.length+(mzAvvisa.length===1?" con scadenza vicina":" con scadenze vicine")
                          : (MZveicoli.length===1?"mezzo in azienda":"mezzi in azienda"),
      tono: mzAvvisa.some(v=>v.scadute>0)?"err":(mzAvvisa.length?"attesa":"ok"),
      vuoto: MZveicoli.length?"Nessuna scadenza in arrivo":"Nessun mezzo registrato",
      righe: mzAvvisa.slice(0,2).map(v=>{const q=quando(v.prossima_data);return{
        t:mzNome[v.mezzo_id]+(_titMz(v)?" · "+_titMz(v):""),
        v:v.scadute>0?"scaduta":q.testo, cls:v.scadute>0?"q-passato":q.classe};})
    }));

    /* la scheda che mancava: Strumenti per lo studio, Attrezzature per
       l'impresa. Le tarature e le verifiche periodiche si vedono da qui. */
    C.push(rieCard({
      tab:"attrezzature", titolo: _pro?"Strumenti":"Attrezzature", n:MZstrum.length, dati:MZstrum.length>0,
      lab: stAvvisa.some(v=>v.scadute>0)? _mzLab(stAvvisa)
          : stAvvisa.length? stAvvisa.length+(stAvvisa.length===1?" con scadenza vicina":" con scadenze vicine")
                          : (_pro?"strumenti dello studio":"attrezzature in azienda"),
      tono: stAvvisa.some(v=>v.scadute>0)?"err":(stAvvisa.length?"attesa":"ok"),
      vuoto: MZstrum.length?"Nessuna taratura o verifica in arrivo"
                           :(_pro?"Nessuno strumento registrato":"Nessuna attrezzatura registrata"),
      righe: stAvvisa.slice(0,2).map(v=>{const q=quando(v.prossima_data);return{
        t:mzNome[v.mezzo_id]+(_titMz(v)?" · "+_titMz(v):""),
        v:v.scadute>0?"scaduta":q.testo, cls:v.scadute>0?"q-passato":q.classe};})
    }));

    /* 21 nov 2026 (studio, voce Report) — LE ORE DEL MESE COME IL REPORT. La
       scheda guardava solo la casella «ore» del lavoro: con le ore scritte riga
       per riga («Registro delle ore», Giornate) diceva «0 h questo mese» mentre
       il Report diceva 5 h per la stessa persona. Stessa regola del Report e
       della manodopera: se un lavoro ha righe di ore valgono quelle (contate
       col loro giorno), se no vale la sua casella. Se la lettura cade resta il
       conto di prima. */
    if(!tabNascosto("squadra")&&L.length){
      try{
        const ro=await sb.from("gest_ore").select("lavoro_id,ore,data").eq("user_id",sbUid).in("lavoro_id",L.map(l=>l.id));
        if(!ro.error){
          const conRighe=new Set((ro.data||[]).map(o=>String(o.lavoro_id)));
          oreMese=(ro.data||[]).filter(o=>thisMonth(o.data)).reduce((s,o)=>s+(+o.ore||0),0)
                 +L.filter(l=>!conRighe.has(String(l.id))&&(thisMonth(l.data_fatto)||thisMonth(l.data_prevista))).reduce((s,l)=>s+(+l.ore||0),0);
        }
      }catch(_){}
    }
    if(!tabNascosto("squadra"))C.push(rieCard({
      tab:"squadra", titolo:"Squadra", n:OPE.length, dati:OPE.length>0,
      lab:_plur(OPE.length,"persona in squadra","persone in squadra")+" · "+String(Math.round(oreMese*10)/10).replace(".",",")+" h questo mese",   /* 20 nov 2026: «2,5 h», non «2.5 h» */
      tono:"neutro", vuoto:"Nessun operatore registrato",
      righe: OPE.slice(0,2).map(o=>({
        t:o.nome||"Operatore",
        v:(perOpe[o.id]||0)+((perOpe[o.id]||0)===1?" lavoro":" lavori")}))
    }));

    if(fornTabOk){
      const ffAp2=FFOR.filter(f=>f.stato!=="pagata");
      const totFf=ffAp2.reduce((sm,f)=>sm+(+f.importo||0),0);
      const ffRit=ffAp2.filter(f=>f.scadenza&&f.scadenza<oggi);
      const ffOrd=ffAp2.filter(f=>f.scadenza).sort((a,b)=>a.scadenza.localeCompare(b.scadenza));
      const fornNome=Object.fromEntries(FORNI.map(x=>[String(x.id),x.nome||"Fornitore"]));
      C.push(rieCard({
        tab:"fornitori", titolo:"Fornitori", n:eur(totFf), dati:(FFOR.length>0||FORNI.length>0),
        lab: ffRit.length? ffRit.length+(ffRit.length===1?" fattura scaduta":" fatture scadute"):"da pagare ai fornitori",
        tono: ffRit.length?"err":(ffAp2.length?"attesa":"ok"),
        vuoto:"Nessuna fattura da pagare",
        righe: ffOrd.slice(0,2).map(f=>{const q2=quando(f.scadenza);return{
          t:fornNome[String(f.fornitore_id)]||"Fornitore",
          v:q2.testo+" · "+eur(f.importo),
          cls:f.scadenza<oggi?"q-passato":q2.classe};})
      }));
    }

    if(!_proNascosto("carte"))C.push(rieCard({
      tab:"carte", titolo:"Carte", n:eur(saldoTot), dati:CA.length>0,
      lab:(function(){const nb=carteAtt.filter(c=>c.stato==="bloccata").length, n=carteAtt.length;
        return "saldo di "+n+(n===1?" carta":" carte")+(nb?" ("+nb+(nb===1?" bloccata)":" bloccate)"):"");})(),
      tono: saldoTot<0?"err":"neutro", vuoto:"Nessuna carta attiva",
      righe: carteAtt.slice(0,2).map(c=>({
        t:c.nome||"Carta", v:eur(saldoMap[c.id]||0),
        cls:(saldoMap[c.id]||0)<0?"q-passato":""}))
    }));

    C.push(rieCard({
      tab:"clienti", titolo:"Clienti", n:CLI.length, dati:CLI.length>0,
      lab:_plur(CLI.length,"cliente in anagrafica","clienti in anagrafica"), tono:"neutro",
      /* 24 nov 2026 (studio, voce Assistente) — «1 cliente in anagrafica» e
         sotto «Nessun cliente registrato»: le righe sono i clienti con
         qualcosa APERTO, e se non ce n'era nessuno la scheda si smentiva. */
      vuoto:CLI.length?(_pro?"Nessuna pratica aperta":"Nessun lavoro aperto"):"Nessun cliente registrato",
      righe: cliOrd.slice(0,2).map(k=>({
        t:cliMap[k]||"Cliente",
        v:perCli[k]+(perCli[k]===1?" lavoro aperto":" lavori aperti")}))
    }));

    /* ===== 10 agosto 2026 — la scheda dei Computi metrici =====
       Il Riepilogo ha una scheda per ogni voce del menu, e questa mancava: la
       sezione c'era ma dal Riepilogo non si arrivava.
       Si legge SOLO per gli studi tecnici (gli altri non hanno la sezione) e
       dentro un try: se sql/gest-computo-metrico.sql non e' stato eseguito la
       scheda non compare e il Riepilogo resta intero — meglio una scheda in
       meno che un Riepilogo rotto. */
    if(!tabNascosto("computi")){
      try{
        const [rCo,rTo]=await pComputi;            /* partita in cima, qui si aspetta */
        if(!rCo.error){
          const CO=rCo.data||[];
          /* anche qui il numero e' quello NETTO: il Riepilogo, l'elenco dei
             computi, la scheda e il PDF devono dire tutti la stessa cifra */
          const totDi={};(rTo&&rTo.data||[]).forEach(r=>{totDi[r.computo_id]=r;});
          const impDi={};CO.forEach(c=>{const t=totDi[c.id]||{};
            impDi[c.id]=compRiepilogoDa(t.importo,t.oneri_sicurezza,t.importo_manodopera,c).netto;});
          const bozze=CO.filter(c=>c.stato==="bozza");
          C.push(rieCard({
            /* ⚠️ il titolo lo scrive rieCard, non il menu: se cambiassi solo
               la voce del menu qui resterebbe la parola del tecnico. */
            tab:"computi", titolo:_cm('nome'), n:CO.length, dati:CO.length>0,
            lab: CO.length===1?(_cm('uno')+" nel reparto"):(_cm('tanti')+" nel reparto"),
            tono: bozze.length?"attesa":(CO.length?"ok":"neutro"),
            vuoto:"Nessun "+_cm('uno'),
            righe: CO.slice(0,2).map(c=>({
              t:(c.numero?("N. "+c.numero+" — "):"")+(c.titolo||"Computo"),
              v:eur(impDi[c.id]||0)}))
          }));

          /* ===== 20 agosto 2026 — la scheda degli STATI DI AVANZAMENTO =====
             Ogni voce del menu ha la sua scheda, e questa e' nata insieme alla
             sezione. Try suo: se sql/gest-sal.sql non fosse stato eseguito la
             scheda non compare e il Riepilogo resta intero.
             ⚠️ Solo i SAL dei computi DI QUESTO REPARTO, e solo di computi
             vivi: e' la stessa regola dell'elenco (renderSalTutti). */
          try{
            const [rSa,rSt]=await Promise.all([
              sb.from("gest_sal").select("*").eq("user_id",sbUid).order("data",{ascending:false}),
              sb.from("gest_sal_totali").select("*").eq("user_id",sbUid)
            ]);
            if(!rSa.error&&!rSt.error){
              const compDi={};CO.forEach(c=>{compDi[String(c.id)]=c;});
              const totSa={};(rSt.data||[]).forEach(t=>{totSa[String(t.sal_id)]=t;});
              const SA=(rSa.data||[]).filter(x=>!!compDi[String(x.computo_id)]);
              /* ⚠️ «va male» qui vuol dire SOLDI NON CHIESTI: un SAL emesso e'
                 un conto gia' consegnato al committente, e finche' non diventa
                 fattura quei soldi non li ha chiesti nessuno. Un SAL in BOZZA
                 non e' un problema: e' un lavoro ancora in corso. */
              /* 20 nov 2026 — allo studio i SAL non si fatturano (li fattura
                 l'impresa): niente allarme «non ancora fatturati» */
              const daFatt2=(ruoloUtente==='professionista')?[]:SA.filter(x=>x.stato==="emesso"&&!x.fattura_id);
              C.push(rieCard({
                tab:"sal", titolo:(ruoloUtente==='professionista'?"Stati di avanzamento":"Acconti a lavoro fatto"), n:SA.length, dati:SA.length>0,
                lab: daFatt2.length
                      ? daFatt2.length+(daFatt2.length===1?" emesso e non ancora fatturato":" emessi e non ancora fatturati")
                      : _plur(SA.length,"stato di avanzamento","stati di avanzamento"),
                tono: daFatt2.length?"attesa":(SA.length?"ok":"neutro"),
                stato: daFatt2.length>0?"attesa":"bene",
                vuoto:(ruoloUtente==='professionista'?"Nessuno stato di avanzamento":"Nessun acconto"),
                /* i conti passano da salConti + compRiepilogoDa, come nell'elenco,
                   nella scheda e nel PDF: nessuna formula copiata */
                righe: SA.slice(0,2).map(x=>({
                  t:(ruoloUtente==='professionista'?"SAL":"Acconto")+" n. "+(x.numero||"")+" — "+((compDi[String(x.computo_id)]||{}).titolo||"Computo"),
                  v:eur2(salConti(totSa[String(x.id)],compDi[String(x.computo_id)]||{}).netto)}))
              }));
            }
          }catch(_){}
        }
      }catch(_){}
    }

    C.push(rieCard({
      tab:"scadenzario", titolo:"Scadenze", n:scAperte.length, dati:scTutte.length>0,
      lab:_plur(scAperte.length,"scadenza entro 30 giorni","scadenze entro 30 giorni"),
      tono: scAperte.some(x=>x.data_scadenza<oggi)?"err":(scAperte.length?"attesa":"ok"),
      /* rosso gia' a sette giorni: una scadenza che scade lunedi' non si
         sistema lunedi'. Trenta giorni invece sono ancora tempo. */
      /* 7 nov 2026 — scaduta = rosso; entro 7 giorni = ambra («in scadenza»,
         come dice la regola dei colori della guida del gestionale). */
      stato: scAperte.some(x=>x.data_scadenza<oggi)?"male":(scAperte.some(x=>x.data_scadenza<=lim7)?"attesa":"bene"),
      vuoto:"Nessuna scadenza in arrivo",
      righe: scAperte.slice(0,2).map(x=>{const q=quando(x.data_scadenza);return{
        t:(x.titolo||"Scadenza")+(x._persona?" · "+x._nome:""), v:x.data_scadenza<oggi?"scaduta":q.testo,
        cls:x.data_scadenza<oggi?"q-passato":q.classe};})
    }));

    C.push(rieCard({
      tab:"report", titolo:"Report", n:eur(utile), dati:_ciSonoSoldi,
      lab:"utile di questo mese (incassato − spese)",
      tono: utile<0?"err":(utile>0?"ok":"neutro"),
      vuoto:"Nessun movimento questo mese",
      /* ⛔ 24 agosto 2026 — rieCard mostra solo le PRIME DUE righe (slice(0,2)):
         una terza voce come riga a se' non si sarebbe mai vista quando
         c'erano gia' rifornimenti o fatture fornitori. Il noleggio interno
         va nella riga "Spese", sempre visibile, come lavori e carte.

         ⛔ 4 settembre 2026 — LA RIGA DELLE SPESE SI LEGGEVA AL CONTRARIO.
         Diceva: «Spese: lavori 0,00 € · carte · noleggio 250,00 €   0,00 €».
         Il numero a destra erano le CARTE, ma la scritta finiva con la parola
         «noleggio» e il suo importo: chiunque legge crede che i 250 € siano
         le carte e che a destra ci sia il noleggio. In piu' le due righe
         «Rifornimenti» e «Fatture dei fornitori» non si vedevano MAI (la
         terza e la quarta riga vengono tagliate), quindi la scheda mostrava
         un utile che comprendeva spese che non nominava nemmeno.
         Adesso: a sinistra tutte le voci con il loro importo, a destra il
         TOTALE delle spese — quello che, tolto dall'incassato, fa l'utile
         grande in cima alla scheda. Nessun conto nuovo: speseMese e' lo
         stesso di sempre. */
      righe:[{t:(typeof _repIncNome==="function"?_repIncNome("Incassato questo mese"):"Incassato questo mese (IVA esclusa)"),v:eur(incMese),fisso:1},   /* 27 nov sera: in forfettario niente «IVA esclusa», stessa regola del Report */
             (function(){
               const voci=[];
               if(speseLav)  voci.push("lavori "+eur(speseLav));
               if(speseCarte)voci.push("carte "+eur(speseCarte));
               if(speseNol)  voci.push("noleggio "+eur(speseNol));
               if(speseRif)  voci.push("rifornimenti "+eur(speseRif));
               if(speseForn) voci.push("fornitori "+eur(speseForn));
               return {t: voci.length?("Spese: "+voci.join(" · ")):"Spese di questo mese",
                       v: eur(speseMese), fisso:1};
             })()]
    }));

    C.push(rieCard({
      tab:"galleria", titolo:"Galleria", n:(nFoto+nVideo), dati:(nFoto+nVideo)>0,
      lab:_plur(nFoto+nVideo,"foto o video caricato","foto e video caricati"), tono:"neutro",
      vuoto:"Nessuna foto o video caricato",
      righe:(nFoto+nVideo)?[{t:"Foto",v:String(nFoto),fisso:1},{t:"Video",v:String(nVideo),fisso:1}]:[]
    }));

    /* Mappa: quanti cantieri hanno un indirizzo e le distanze già calcolate.
       Qui non chiamo nessun servizio esterno: leggo solo quello che la sezione
       Mappa ha già messo da parte, altrimenti aprire il Riepilogo diventerebbe
       lento e consumerebbe le richieste del servizio gratuito. */
    const conIndirizzo=aperti.filter(l=>{
      const c=CLI.find(x=>x.id===l.cliente_id);
      return (l.dove||"").trim()||(c&&cliIndirizzo(c).trim());
    });
    let mpNote=[];
    try{
      /* 12 agosto 2026 (sera) — il nome era scritto a mano e restava a v2
         mentre la Mappa e' passata a v3: il Riepilogo leggeva la memoria
         VECCHIA, cioe' le distanze sbagliate di prima. Adesso e' la stessa
         costante per tutti e due, quindi non si possono piu' scollare. */
      const C=JSON.parse(localStorage.getItem(MP_CACHE_KEY)||"{}");
      /* 24 nov 2026 (collaudo Mappa dello studio) — si guardano SOLO le
         pratiche aperte di questo reparto, cercando i km del loro indirizzo.
         Prima si prendevano tutti i km messi da parte dall'ultima Mappa:
         con «Tutti» la piu' vicina era una pratica FATTA (0,7 km) e la piu'
         lontana un lavoro chiuso di 129 km, mentre le due aperte erano a
         0,9 e 1 km. */
      const KM=C.km||{};
      const km=conIndirizzo.map(l=>{
        const c=CLI.find(x=>x.id===l.cliente_id);
        const ind=(l.dove||"").trim()||cliIndirizzo(c).trim();
        return KM[mpChiave(ind)];
      }).filter(v=>typeof v==="number").sort((a,b)=>a-b);
      if(km.length){
        const pro=ruoloUtente==='professionista';
        mpNote=[{t:"Il cantiere più vicino",v:mpFormattaKm(km[0]),fisso:1},
                {t:pro?"La più lontana":"Il più lontano",v:mpFormattaKm(km[km.length-1]),fisso:1}];
        /* 24 nov 2026 — con UNA distanza sola la scheda diceva due volte
           «21 km» (più vicina e più lontana): basta una riga */
        if(km.length===1) mpNote=[{t:pro?"La pratica a":"Il cantiere a",v:mpFormattaKm(km[0]),fisso:1}];
      }
    }catch(e){}
    C.push(rieCard({
      tab:"mappa", titolo:"Mappa", n:conIndirizzo.length, dati:conIndirizzo.length>0,
      lab:_plur(conIndirizzo.length,"cantiere aperto con un indirizzo","cantieri aperti con un indirizzo"), tono:"neutro",
      vuoto:"Apri la Mappa per calcolare le distanze",
      righe:mpNote
    }));

    /* ===== 26 settembre 2026 — LE QUATTRO SEZIONI CHE MANCAVANO =====
       Regola di Alessio: ogni sezione del menu che hai usato compare nel
       Riepilogo; se non l'hai mai usata non si vede. Mancavano Richieste dal
       sito, Promemoria, Prezzario e Crediti formativi.
       Ognuna legge per conto suo dentro un try: se una tabella non risponde
       (o manca la migrazione) sparisce solo quella scheda, non il Riepilogo.
       Promemoria, prezzario e crediti sono della PERSONA, non del reparto:
       stessa eccezione dei pallini del menu (renderContatori). */
    const _menuVisto=t=>{const b=document.querySelector('nav.tabs button[data-tab="'+t+'"]');
      return !!b && b.style.display!=="none" && !tabNascosto(t);};
    if(_menuVisto("dalsito")){
      try{
        const DS=(typeof dsCache!=="undefined"&&dsCache.length)?dsCache:((await dsCarica())||[]);
        const nuove=DS.filter(r=>r._stato==="nuova").length;
        C.push(rieCard({
          tab:"dalsito", titolo:"Richieste dal sito", n:nuove, dati:DS.length>0,
          lab:nuove?_plur(nuove,"richiesta da leggere","richieste da leggere"):"tutte lette",
          tono:"neutro", stato:nuove>0?"attesa":"bene", motivo:"Da aprire e rispondere", righe:[]
        }));
      }catch(e){}
    }
    if(_menuVisto("promemoria")){
      try{
        const {data:PR,error:ePr}=await sb.from("promemoria").select("data,stato")
          .eq("user_id",sbUid).is("eliminato_il",null);
        if(!ePr&&PR&&PR.length){
          const ap=PR.filter(x=>x.stato!=="fatto");
          const pass=ap.filter(x=>x.data&&x.data<oggi).length;
          C.push(rieCard({
            tab:"promemoria", titolo:"Promemoria", n:ap.length, dati:true,
            lab:pass?(pass+(pass===1?" già passato":" già passati")):"da fare",
            tono:"neutro", male:pass>0, motivo:"Da guardare o segnare fatto", righe:[]
          }));
        }
      }catch(e){}
    }
    if(_menuVisto("prezzario")){
      try{
        /* 28 nov 2026 (sessione 10) — contava anche le righe della tariffa
           regionale caricata: «12.764 voci nel tuo prezzario» con 2 prezzi suoi.
           Adesso solo i prezzi suoi (fonte vuota o «mio»), come «I tuoi prezzi». */
        const {count:nPz,error:ePz}=await sb.from("gest_prezzi_propri").select("id",{count:"exact",head:true})
          .eq("user_id",sbUid).is("eliminato_il",null).or("fonte.is.null,fonte.eq.mio");
        if(!ePz&&nPz>0)C.push(rieCard({
          tab:"prezzario", titolo:"Prezzario", n:nPz.toLocaleString("it-IT",{useGrouping:true}), dati:true,
          lab:_plur(nPz,"prezzo tuo","prezzi tuoi"), tono:"neutro", male:false, righe:[]
        }));
      }catch(e){}
    }
    if(_menuVisto("crediti")){
      try{
        const {data:CR,error:eCr}=await sb.from("gest_crediti").select("data,crediti,tipo").eq("user_id",sbUid);
        if(!eCr&&CR&&CR.length){
          /* 20 nov 2026 — lo STESSO conto della sezione (credConto): anno o
             triennio come dice l'Ordine, i corsi futuri non contano, e da
             ottobre dell'ultimo anno la scheda si accende se mancano crediti */
          const reg=(typeof credRegolaDa==="function")?credRegolaDa(AZ):null;
          const K=reg?credConto(CR,reg,oggi.slice(0,4)):null;
          const fatti=K?K.fatti:CR.filter(c=>String(c.data||"").slice(0,4)===oggi.slice(0,4)&&String(c.data||"")<=oggi).reduce((t,c)=>t+(+c.crediti||0),0);
          const ob=reg?reg.obiettivo:((AZ&&+AZ.cfp_obiettivo>0)?+AZ.cfp_obiettivo:30);
          const _n2=v=>String(Math.round(v*100)/100).replace(".",",");
          C.push(rieCard({
            tab:"crediti", titolo:"Crediti formativi", n:_n2(fatti), dati:true,
            lab:"su "+_n2(ob)+(reg&&reg.periodo===3?" del triennio "+K.da+"\u2013"+K.a:" di quest\u2019anno"),
            tono:"neutro", male:!!(K&&K.avviso),
            motivo:(K&&K.avviso)?("Ne mancano "+_n2(K.mancano||K.mancaDeont)+" entro il "+fdate(K.scade)):"", righe:[]
          }));
        }
      }catch(e){}
    }

    /* Stesso ordine del menu a sinistra: chi cerca «Fornitori» lo trova
       nello stesso posto in tutte e due. */
    const _ordMenu=[...document.querySelectorAll("nav.tabs button[data-tab]")].map(b=>b.dataset.tab);
    const _pos=h=>{const m=/data-go="([a-z]+)"/.exec(h||"");const i=m?_ordMenu.indexOf(m[1]):-1;return i<0?999:i;};
    C.sort((a,b)=>_pos(a)-_pos(b));

    /* ===== 15 agosto 2026 — il reparto nuovo =====
       Se non c'e' NIENTE dentro, non si mostra una griglia vuota: si spiega
       come funziona e si offrono i due primi passi. Il riquadro «Tutto in
       ordine» qui sopra resta come prima. */
    const CV=C.filter(Boolean);
    /* 6 nov 2026 — IN VISTA SOLO LE PRIME 4 SCHEDE (in ordine di menu:
       Clienti, Preventivi, Lavori, Fatture — per lo studio Computo e Pratiche).
       Prima erano fino a 17 caselle una sotto l'altra. Le altre non spariscono:
       «Vedi tutte le schede» le apre qui, senza cambiare pagina. */
    const RIE_IN_VISTA=4;
    const _cvHtml=CV.map(function(h,i){
      return i<RIE_IN_VISTA ? h : h.replace('<div class="rie-card ','<div data-rie-extra="1" class="rc-extra rie-card ');
    }).join("")
      + (CV.length>RIE_IN_VISTA
         ? '<button type="button" class="btn rie-tutte" id="rie-tutte" style="grid-column:1/-1;justify-self:start;font-size:18px;font-weight:700;padding:13px 20px;min-height:50px">'
           + 'Vedi tutte le schede ('+CV.length+')</button>'
         : '');
    /* la regola sta nel foglio con !important: le schede hanno un display
       loro con !important, e uno style scritto sull'elemento perderebbe */
    if(!document.getElementById("rie-extra-stile")){
      const st=document.createElement("style"); st.id="rie-extra-stile";
      st.textContent="#riepilogo #rie-grid .rie-card.rc-extra{display:none!important}";
      document.head.appendChild(st);
    }
    G.innerHTML = CV.length ? _cvHtml
      : '<div class="rie-benvenuto">'
      +   '<div class="rb-tit">Questo reparto è ancora vuoto</div>'
      +   '<div class="rb-txt">Le schede qui sotto compaiono da sole, una alla volta, '
      +     'man mano che inserisci qualcosa. Registra un cliente e compare la scheda '
      +     'Clienti, fai un preventivo e compare quella dei Preventivi.</div>'
      +   '<div class="rb-txt">Si comincia da qui:</div>'
      +   '<div class="rb-bottoni">'
      +     '<button class="btn add" data-action="new-cli" data-tipo="privato">+ Il primo cliente</button>'
      +     '<button class="btn add" data-action="new-prev">+ Il primo preventivo</button>'
      +   '</div>'
      + '</div>';
    const _bT=document.getElementById("rie-tutte");
    if(_bT)_bT.onclick=function(){
      const ex=G.querySelectorAll('[data-rie-extra]');
      const apri=!!(ex[0]&&ex[0].classList.contains("rc-extra"));
      ex.forEach(function(e){ e.classList.toggle("rc-extra",!apri); });
      _bT.textContent=apri?"Mostra meno schede":"Vedi tutte le schede ("+CV.length+")";
    };
  }
