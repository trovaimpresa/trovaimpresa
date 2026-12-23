  /* ============================================================
     I PEZZI COMUNI — 13 dicembre 2026
     ============================================================
     Il gestionale si apre più leggero: i file pesanti (per primo
     gest-computo-pdf.js) non si scaricano più all'apertura, arrivano
     al primo uso (il caricatore sta in fondo a questo file).

     Ma alcune cose di quei file le usano ANCHE gli altri, e subito:
     l'unità di misura scritta bene sullo schermo, il prezzo in lettere,
     la riga «prezzi presi dal prezzario» del computo, il pulsante che
     apre la finestra per scegliere il file (deve partire dentro il clic,
     se no il browser la blocca). Quelle stanno qui, sempre caricate.

     ⛔ TAGLIO PURO: i pezzi sotto sono copiati da gest-computo-pdf.js
        senza cambiare un carattere. Là al loro posto c'è una riga che
        dice dove sono finiti.
     ⛔ Niente doppioni: un const con lo stesso nome in due file fa
        saltare il secondo file intero.
     ============================================================ */
  /* ============================================================
     IL PREZZO SCRITTO IN LETTERE — 18 agosto 2026

     Sulla lista di gara ogni prezzo va scritto due volte: in cifre e in
     lettere. Se le due non combaciano, in gara vale QUELLA IN LETTERE —
     quindi qui uno zero di troppo non e' un dettaglio grafico, e' un
     prezzo diverso.

     Si scrive come si scrive in Italia: tutto attaccato, e i centesimi
     dopo la barra. «18,50» -> «diciotto/50». «1.234,00» -> «milleduecento-
     trentaquattro/00».
     ============================================================ */
  const _LU=["zero","uno","due","tre","quattro","cinque","sei","sette","otto","nove","dieci",
    "undici","dodici","tredici","quattordici","quindici","sedici","diciassette","diciotto","diciannove"];
  const _LD=["","","venti","trenta","quaranta","cinquanta","sessanta","settanta","ottanta","novanta"];

  function _lettereFino999(n){
    if(n===0) return "";
    if(n<20) return _LU[n];
    if(n<100){
      const d=Math.floor(n/10), u=n%10;
      let s=_LD[d];
      /* «ventuno», non «ventiuno»; «ventotto», non «ventiotto» */
      if(u===1||u===8) s=s.slice(0,-1);
      return s+(u?_LU[u]:"");
    }
    const c=Math.floor(n/100), r=n%100;
    let cento=(c===1?"cento":_LU[c]+"cento");
    const resto=_lettereFino999(r);
    /* «centotto», non «centootto»; «centottanta», non «centoottanta».
       La o finale di cento cade davanti a una parola che comincia per o. */
    if(resto.charAt(0)==="o") cento=cento.slice(0,-1);
    return cento+resto;
  }
  function _lettereIntero(n){
    n=Math.floor(Math.abs(n));
    if(n===0) return "zero";
    if(n>=1e9) return String(n);          /* oltre il miliardo non serve a nessuno */
    let out="";
    const mil=Math.floor(n/1e6), mila=Math.floor((n%1e6)/1000), resto=n%1000;
    if(mil) out+=(mil===1?"unmilione":_lettereIntero(mil)+"milioni");
    if(mila) out+=(mila===1?"mille":_lettereIntero(mila)+"mila");
    if(resto) out+=_lettereFino999(resto);
    return out;
  }
  /* «18,50» -> «diciotto/50» — come lo scrivono i computi di gara */
  function prezzoInLettere(v){
    const n=Math.round((+v||0)*100);
    const seg=n<0?"meno ":"";
    const a=Math.abs(n);
    const euro=Math.floor(a/100), cent=a%100;
    return seg+_lettereIntero(euro)+"/"+String(cent).padStart(2,"0");
  }
  /* per il totale: «diconsi euro ...» tutto a parole, centesimi compresi */
  function euroInLettere(v){
    const n=Math.round((+v||0)*100), a=Math.abs(n);
    const euro=Math.floor(a/100), cent=a%100;
    return (n<0?"meno ":"")+_lettereIntero(euro)+"/"+String(cent).padStart(2,"0");
  }

  function compApriFile(){
    const f=$("#comp-file"); if(!f) return;
    f.value="";
    /* ⚠️ 20 agosto 2026 — due strade, una porta sola. Il geometra manda
       l'Excel o il PDF, e chi carica non deve sapere la differenza: la
       riconosce il gestionale dal nome del file. */
    f.onchange=function(){
      const file=f.files&&f.files[0]; if(!file)return;
      if(/\.pdf$/i.test(file.name||"")) compImportaPdf(file);
      else compImporta(file);
    };
    f.click();
  }

  let compPrzEsito="", compPrzEsitoId=null;

  /* le unità si confrontano appiattite: «m2», «mq», «M²» sono la stessa cosa,
     «mq/cm» e «m³» no. Nel dubbio si preferisce dire «diverse» e non riempire. */
  function _uniPiatta(u){
    let s=_ppPiatto(String(u==null?"":u)).replace(/\s+/g,"").replace(/\./g,"");
    s=s.replace(/²/g,"2").replace(/³/g,"3");
    if(s==="mq")s="m2";
    if(s==="mc")s="m3";
    if(s==="ml")s="m";
    if(s==="n"||s==="nr"||s==="num"||s==="pz"||s==="pezzi"||s==="pezzo")s="cad";
    if(s==="kilogrammi"||s==="kg")s="kg";
    return s;
  }

  /* ⚠️ 21 agosto 2026 — «m²» E «mq» NELLA STESSA LISTA.
     Visto da Alessio: una lavorazione diceva «20,46 m²» e quella sotto
     «174,06 mq». La prima scelta dalla tendina, la seconda arrivata da un
     prezzario importato. Sono la stessa unita' scritta in due modi, e sullo
     stesso schermo sembrano due cose diverse.
     Sul foglio stampato era gia' a posto dal 22 agosto (_umPdf, che va
     nell'altro verso: jSPDF il quadratino non lo sa disegnare).

     ⛔ SI CAMBIA SOLO QUELLO CHE SI LEGGE, MAI QUELLO CHE C'E' NEL DATABASE.
        La casella U.M. della scheda continua a mostrare quello che l'utente
        (o il prezzario) ha scritto: li' si sta correggendo un dato, e un dato
        non si riscrive alle spalle di chi lo guarda.
     ⛔ E SOLO m2/m3. «ml» e «m» si appiattiscono tutte e due su «m», ma per
        chi legge NON sono la stessa parola: quelle si lasciano com'erano.
        Un'unita' che non e' in tabella si scrive come l'ha scritta lui. */
  const UM_SCHERMO={m2:"m²",m3:"m³"};
  function _umSchermo(u){
    const t=String(u==null?"":u).trim();
    if(!t)return "";
    return UM_SCHERMO[_uniPiatta(t)]||t;
  }

  /* ============================================================
     I PEZZI DEL COMPUTO CHE SERVONO SEMPRE — 13 dicembre 2026
     ============================================================
     Da oggi anche gest-computo.js arriva al primo uso. Ma una parte
     di quel file la usano tanti altri (preventivi, fatture, SAL,
     Cestino, Riepilogo, ricerca, voce, Chat con AI) e subito, senza
     aspettare: i numeri scritti all'italiana (_numIt, _numTesto...),
     le percentuali, l'elenco delle unità di misura, la ricerca nel
     prezzario, i riepiloghi del computo, le variabili che tengono il
     computo aperto, il menu «Altro» (lo usa anche il Capitolato).
     Quelli stanno qui sotto, sempre caricati.

     ⛔ TAGLIO PURO: copiati da gest-computo.js senza cambiare un
        carattere, nello stesso ordine. Là al loro posto c'è una riga
        «[13 dic 2026 → js/gest-comune.js]».
     ⛔ Niente doppioni: un let/const con lo stesso nome in due file fa
        saltare il secondo file intero.
     ============================================================ */
  let compCache=[], compTot={}, compCli={}, compFiltro="tutti", compTabellaOk=true;
  /* ⛔ 22 agosto 2026 — DOVE SI MANDA CHI LEGGE QUESTO MESSAGGIO.
     La stessa frase stava scritta a mano in DODICI punti dentro cinque file,
     e diceva tutta la stessa cosa: «esegui sql/gest-computo-metrico.sql».
     Da ieri quel file ha una guardia: su un database dove le viste nuove ci
     sono gia' si RIFIUTA di partire, e fa bene (rilanciandolo i prezzi
     costruiti con l'analisi tornerebbero indietro in silenzio). Quindi chi
     legge va mandato anche sull'altro file, se no sbatte contro un muro.
     ⛔ Una frase che sta in dodici posti non si sistema a meta': adesso sta
     qui, e i dodici punti la vengono a prendere. */
  const COMP_SQL_TESTO="esegui sql/gest-computo-metrico.sql su Supabase (SQL Editor -> Run) e ricarica la pagina. Se ti risponde «FERMO QUI», esegui invece sql/gest-analisi-prezzi.sql.";
  const COMP_SQL_HTML ="esegui <b>sql/gest-computo-metrico.sql</b> su Supabase (SQL Editor &rarr; Run) e ricarica la pagina. Se ti risponde &laquo;FERMO QUI&raquo;, esegui invece <b>sql/gest-analisi-prezzi.sql</b>.";
  /* ⚠️ niente «window.COMP_SQL_TESTO = ...»: questo file non e' chiuso
     dentro niente, quindi un const scritto qui lo vedono gia' tutti gli
     altri script della pagina. L'avevo aggiunto, e il sabotaggio che lo
     toglieva restava muto: erano due righe che non facevano niente. */

  /* la tabella non c'e' ancora: lo si dice, invece di restare a girare */
  function _compManca(err){
    const m=(err&&(err.message||err.details||""))||"";
    /* ⛔ 4 settembre 2026 — NON OGNI ERRORE CHE NOMINA «gest_comput» E' UNA
       TABELLA CHE MANCA. Un salvataggio rifiutato per una chiave esterna
       («violates foreign key constraint "gest_computi_mestiere_id_fkey"»)
       nomina la tabella nel nome del vincolo, e qui diventava «esegui
       sql/gest-computo-metrico.sql»: Alessio avrebbe rieseguito una
       migrazione gia' fatta, e il difetto vero (un reparto che non esiste
       piu') restava invisibile. Un vincolo violato e' un errore SUI DATI,
       non sullo schema: si dice com'e'. */
    const codice=String((err&&err.code)||"");
    if(/violates|foreign key|duplicate key|null value|check constraint/i.test(m)
       || /^235\d\d$/.test(codice)) return false;
    return /gest_comput|gest_prezzi_propri/i.test(m) || /schema cache|does not exist|relation/i.test(m);
  }
  /* le azioni del computo: le stesse nel menu "..." e sui pulsanti della scheda */
  /* 16 nov 2026 — LE PAROLE SEMPLICI del computo, solo per impresa e
     artigiano (lista «prima → dopo» approvata da Alessio). Lo studio tecnico
     tiene le sue. Sui fogli stampati restano le parole ufficiali.
       Ribasso → Sconto · Acconti (SAL) → Acconti a lavoro fatto ·
       Cronoprogramma → Calendario dei lavori · Crea la variante → Fai una
       copia per le modifiche · Scarica l'analisi dei prezzi → Scarica come
       è fatto ogni prezzo · Lista da far prezzare → Foglio senza prezzi ·
       Lavori pubblici → Gara pubblica */
  function _cpar(studio,semplice){ return ruoloUtente==='professionista'?studio:semplice; }
  function compVoci(c){
    return [{lab:"✏ Apri il computo",action:"edit-computo",data:{id:c.id}},
            /* ⚠️ 22 agosto 2026 — QUI C'ERA SCRITTO SOLO «Scarica il PDF».
               Con l'analisi dei prezzi qui sotto sarebbero diventati due
               pulsanti che non dicono cosa scaricano, sulla stessa fila.
               E' l'inciampo del 21 agosto, quando ce n'erano tre tutti
               chiamati «Scarica il PDF»: il nome di un pulsante si guarda
               sulla schermata intera, non da solo. */
            /* ⚠️ 29 agosto 2026 — anche questo nome lo deve chiedere a _cm():
               a un'impresa edile e a un artigiano quel foglio si chiama
               «computo da prezzare». Era l'undicesimo posto. */
            {lab:"📄 Scarica il "+(typeof _cm==="function"?_cm('uno'):"computo metrico"),action:"comp-pdf",data:{id:c.id}}]
           /* ⚠️ 20 agosto 2026 — LA LISTA C'E' ANCHE SUI LAVORI PRIVATI.
              Fino a ieri compariva solo sui «Lavori pubblici», con la nota che
              su un privato «non serve a niente». Non era vero, e l'ha detto
              Alessio: e' il foglio con le due colonne dei prezzi VUOTE, quello
              che si manda a un subappaltatore per farsi fare i prezzi da lui.
              E' lo stesso documento che il geometra manda all'impresa.
              Cambia solo il nome: in una gara si chiama cosi', fra privati no. */
           .concat([{lab:(c.tipo==="pubblico"?"🏛 Lista per la gara":_cpar("📋 Lista da far prezzare","📋 Foglio senza prezzi")),
                     action:"comp-gara",data:{id:c.id}}])
           /* 22 agosto 2026 — l'analisi dei prezzi: il foglio che in una gara
              si consegna quando una lavorazione non sta nel prezzario. Sta in
              fila con gli altri documenti del computo perche' e' un documento
              del computo, non di una lavorazione: l'allegato e' uno solo, con
              dentro tutte le lavorazioni col prezzo costruito. */
           .concat([{lab:_cpar("🧮 Scarica l'analisi dei prezzi","🧮 Scarica come è fatto ogni prezzo"),action:"comp-analisi",data:{id:c.id}}])
           .concat([
            /* 16 agosto 2026 — «Crea il preventivo» stava solo in fondo alla
               finestra. Adesso che le azioni del documento stanno in alto,
               sta in fila con le altre, se no era l'unica rimasta sotto. */
            {lab:(ruoloUtente==='professionista'?"→ Fai la parcella su questo computo":"→ Crea il preventivo"),action:"comp-prev",data:{id:c.id}},
            {lab:"⧉ Duplica",action:"comp-dup",data:{id:c.id}}])
           /* 20 agosto 2026 — LA VARIANTE. E' una copia, ma che si RICORDA
              da dove viene: cosi' puo' dire cosa e' cambiato.
              ⛔ Su una variante non si offre di rifarne un'altra: una
              variante della variante non e' piu' un confronto, e' una
              catena in cui non si capisce piu' rispetto a cosa. */
           .concat(c.variante_di?[]:[{lab:_cpar("± Crea la variante","± Fai una copia per le modifiche"),action:"comp-variante",data:{id:c.id}}])
           .concat([{lab:"🗑 Elimina",action:"del-computo",data:{id:c.id},del:true}]);
  }
  /* il menu «Altro» si apre e si chiude da qui: un clic sul tasto lo apre,
     qualunque altro clic (anche su una voce del menu) lo chiude */
  document.addEventListener("click",function(e){
    const b=e.target&&e.target.closest?e.target.closest(".co-altro-b"):null;
    document.querySelectorAll(".co-altro.aperto").forEach(function(m){
      if(!b||m!==b.parentElement){ m.classList.remove("aperto"); const t=m.querySelector(".co-altro-b"); if(t)t.setAttribute("aria-expanded","false"); }
    });
    if(b){ const m=b.parentElement; const on=m.classList.toggle("aperto"); b.setAttribute("aria-expanded",on?"true":"false"); }
  });
  document.addEventListener("keydown",function(e){
    if(e.key!=="Escape")return;
    const m=document.querySelector(".co-altro.aperto");
    if(m){ m.classList.remove("aperto"); e.stopPropagation(); }
  },true);
  /* ============================================================
     LE LAVORAZIONI E LE LORO MISURE
     ============================================================
     Il computo e' fatto a quattro livelli e le schermate sono DUE, non una:

       scheda del COMPUTO      -> l'elenco delle lavorazioni, in sola lettura,
                                  coi subtotali per capitolo
       scheda della LAVORAZIONE -> la voce (codice, descrizione, unita', prezzo)
                                  e sotto le sue MISURE

     Perche' due e non una: una sola schermata con tre livelli di modifica
     dentro diventa illeggibile, sul telefono impossibile. Cosi' si fa una
     cosa per volta, e il pulsante "Torna al computo" riporta indietro.

     LA QUANTITA' NON SI SCRIVE MAI. La somma delle misure la fa il database
     (vista gest_computo_voci_calc). Qui si legge e si mostra.
     ============================================================ */
  let compVociCompId=null, compCapCache=[], compVociCache=[], compMisCache=[], compVoceId=null, compCapNuovo=false;
  /* quale capitolo si sta rinominando in questo momento (null = nessuno) */
  let compCapEdit=null;
  /* 16 nov 2026 — SPOSTARE PIU' LAVORAZIONI INSIEME IN UN CAPITOLO.
     Prima si apriva una lavorazione alla volta e si sceglieva il capitolo dalla
     tendina: su un computo importato da ottanta righe era un pomeriggio.
     «Sposta più lavorazioni» accende le caselle: tocchi le righe, scegli il
     capitolo, «Sposta». Le frecce e la × in quel momento non ci sono: cosi' un
     tocco sbagliato non cancella e non riordina niente. */
  let compSelModo=false;
  const compSel=new Set();
  /* ===== 11 agosto 2026 — COME SI LEGGE UN NUMERO SCRITTO A MANO =====
     Prima qui c'era una riga sola: cambia la virgola in punto e leggi. Con
     "3,20" funzionava. Con un PREZZO no, e questa funzione i prezzi li legge
     davvero (prezzo unitario della lavorazione e prezzo del prezzario):

        scrivi 1.250,00  ->  diventava 1,25
        scrivi 1 250,00  ->  diventava 1

     Un computo da 12.500 euro usciva da 12,50, e non se ne accorgeva nessuno
     finche' non lo guardava il cliente.

     LA REGOLA, in una riga: l'ULTIMO fra virgola e punto e' quello dei
     decimali, tutti gli altri sono separatori delle migliaia.

       1.250,00  -> l'ultimo e' la virgola -> 1250
       1,250.00  -> l'ultimo e' il punto   -> 1250   (file in inglese)
       3,20      -> una virgola sola       -> 3,20
       3.20      -> un punto solo, 2 cifre -> 3,20
       1.250     -> un punto solo, 3 cifre -> 1250   (migliaia)
       0.500     -> comincia per zero      -> 0,50   (mai migliaia dopo lo 0)

     Sta in un posto solo apposta: la usano sia i moduli (_numIt) sia
     l'importazione del prezzario (_pzNum). Due copie della stessa regola si
     disallineano, ed e' li' che si nascondono i difetti. */
  function _numeroIt(testo){
    /* via euro, spazi normali, spazi insecabili e apostrofi delle migliaia */
    let t=String(testo==null?"":testo).replace(/[€\s '’]/g,"").trim();
    if(t==="")return null;
    const vir=t.lastIndexOf(","), pun=t.lastIndexOf(".");
    if(vir>=0&&pun>=0){
      if(vir>pun) t=t.replace(/\./g,"").replace(/,/g,".");   /* italiano */
      else        t=t.replace(/,/g,"");                      /* inglese  */
    }else if(vir>=0){
      /* piu' virgole e nessun punto = migliaia all'inglese (1,250,000) */
      t=((t.split(",").length-1)>1) ? t.replace(/,/g,"") : t.replace(",",".");
    }else if(pun>=0){
      const punti=t.split(".").length-1;
      const dopo=t.length-pun-1;
      /* prima dell'ultimo punto: se comincia per zero non sono migliaia
         (0.500 e' mezzo metro, non cinquecento) */
      const prima=t.slice(0,pun).replace(/\./g,"");
      const zeroDavanti=prima==="0"||prima==="-0"||/^-?0/.test(prima);
      if(punti>1||(dopo===3&&!zeroDavanti)) t=t.replace(/\./g,"");
    }
    const n=parseFloat(t);
    return isFinite(n)?n:null;
  }
  /* come _numIt ma per un campo dentro una riga (quantita' e prezzo delle
     voci di fattura e preventivo): stessa regola italiana, 2,5 = 2.5 */
  function _numRiga(riga,cls,seVuoto){
    const el=riga&&riga.querySelector(cls);
    const n=_numeroIt((el&&el.value)||"");
    return (n==null||!isFinite(n))?(seVuoto||0):n;
  }
  /* i numeri si scrivono come in cantiere: 3,20 va bene come 3.20 */
  function _numIt(sel){
    return _numeroIt(($(sel)&&$(sel).value)||"");
  }
  /* ===== 12 agosto 2026 (sera) — I NUMERI CON LA VIRGOLA =====
     Dieci caselle importanti erano type="number": sconto, bollo, spese e
     ritenuta della fattura, importo e ore del lavoro, spese del preventivo,
     importo del movimento carta, euro e litri del rifornimento.
     Su tastiera italiana si scrive «12,5»: una casella type=number con la
     virgola dentro non restituisce NIENTE, e quel numero spariva senza un
     messaggio — uno sconto di 12,50 € diventava zero e la fattura usciva
     sbagliata, senza che nessuno se ne accorgesse.
     Adesso sono caselle di testo col tastierino numerico (inputmode="decimal")
     lette da _numIt, e il numero torna scritto con la virgola, come lo ha
     scritto lui. _numTesto e' quello che lo rimette nella casella. */
  function _numTesto(v){
    if(v==null||v==="")return "";
    const n=+v;
    if(!isFinite(n))return "";
    /* 13 agosto 2026 — via la CODA della virgola mobile, non i decimali veri.
       Prima usciva il numero cosi' com'era e una somma si portava dietro la
       coda: 0,1 + 0,2 finiva nella casella come "0,30000000000000004", con la
       riga sotto che diceva "0,3 h". Diciotto cifre in una casella, e due
       numeri diversi per la stessa cosa nella stessa schermata.
       ⚠️ Il primo tentativo arrotondava al CENTESIMO, e quello era peggio del
       male: le quantita' sono numeric(12,3) (metri quadri, metri cubi, ore),
       quindi 12,345 diventava 12,35 solo ad APRIRE la fattura, e risalvando si
       fissava — su 100 € a unita' sono 50 centesimi di documento cambiati
       senza toccare niente. Sei decimali tolgono la coda binaria e non
       toccano nessun dato vero: le colonne piu' fini che abbiamo sono a
       quattro (i prezzi dei prezzari). */
    return String(Math.round(n*1e6)/1e6).replace(".",",");
  }
  /* un PREZZO si scrive sempre con ALMENO due decimali: 18,50 e non 18,5.
     _misTesto taglia gli zeri in coda — giusto per una misura, sbagliato qui.
     13 agosto 2026 — ma "almeno due", non "esattamente due": questa funzione
     riempie anche le caselle del Computo e del Prezzario, dove la colonna e'
     numeric(14,4) perche' i prezzari regionali i quattro decimali li usano.
     Con toFixed(2) bastava aprire una voce da 12,3456 e risalvarla per
     ritrovarsela a 12,35, senza aver toccato niente. */
  function _prezzoTesto(v){
    const n=Math.round((+v||0)*1e4)/1e4;
    let t=n.toFixed(4);
    while(t.endsWith("0")&&t.charAt(t.length-3)!==".")t=t.slice(0,-1);
    return t.replace(".",",");
  }
  /* ⚠️ UN PREZZO SI SCRIVE CON DUE DECIMALI — 14 agosto 2026 (notte).
     Le caselle del prezzo di riga (fatture e preventivi) usavano _numTesto,
     che taglia gli zeri in coda: un prezzo di 18,50 € si rileggeva «18,5».
     Sbagliato non e' il conto — il numero e' lo stesso — ma quello che si
     legge: su un documento che va al cliente un prezzo si scrive sempre con
     i centesimi, come su qualsiasi listino di questo mondo.
     _prezzoTesto esiste dal 13 agosto apposta («almeno due decimali, ma non
     esattamente due, che i prezzari regionali ne usano quattro»): qui non
     veniva usata. E' la stessa storia del «1,00 parti» del Computo, al
     contrario: la funzione giusta c'e', e nel posto sbagliato se ne usa
     un'altra.
     Il campo vuoto resta vuoto: «0,00» in una riga nuova sarebbe rumore. */
  function _prezzoCasella(v){
    return (v==null||v==="")?"":_prezzoTesto(v);
  }
  /* le misure si rileggono con la virgola e SEMPRE con due decimali: in un
     computo si scrive 3,20 e non 3,2, come su carta. Il terzo decimale compare
     solo se serve davvero (1,255), perche' in cantiere si misura al millimetro.
     Prima tagliava tutti gli zeri in coda e usciva "lung. 3,2". */
  function _misTesto(v){
    /* 13 agosto 2026 — il minimo restano DUE decimali (3,20 e non 3,2), ma il
       massimo non e' piu' tre: questa funzione riempie anche la casella della
       quantita' di una voce di computo, e gest_computo_voci.quantita e'
       numeric(16,5) — la colonna piu' fine di tutto il gestionale. Con tre
       decimali fissi bastava aprire una voce da 0,44825 e risalvarla per
       ritrovarsela a 0,448, senza aver toccato niente. */
    const n=Math.round((+v||0)*1e5)/1e5;
    let s=n.toFixed(5);
    while(s.endsWith("0")&&s.charAt(s.length-3)!==".")s=s.slice(0,-1);
    return s.replace(".",",");
  }
  /* La stessa misura, ma per le scritte che si LEGGONO e basta: tre decimali,
     come si e' sempre visto. _misTesto ne tiene cinque perche' riempie anche la
     casella della quantita' a corpo, dove i cinque servono per non perdere
     niente riaprendo; ma nell'elenco delle misure il valore lo calcola il
     database e nessuno lo riscrive, quindi le cifre in piu' sono solo rumore su
     una schermata fatta per leggersi a colpo d'occhio — e la regola e' meno
     confusione, non piu' precisione. */
  function _misLetta(v){
    /* identica alla _misTesto di prima, virgola per virgola: queste tre scritte
       devono restare ESATTAMENTE come si sono sempre lette. Niente Math.round
       davanti: cambierebbe i mezzi millimetri (6,7725 diventava 6,772 e non
       6,773), e qui non sto correggendo niente, sto solo non cambiando. */
    const n=+v||0;
    let s=n.toFixed(3);
    if(s.charAt(s.length-1)==="0")s=s.slice(0,-1);
    /* 16 nov 2026 — col punto delle migliaia: si leggeva «1210,50 m²» accanto
       a un prezzo scritto «1.210,50 €». Solo qui, che e' una scritta da
       leggere: nelle caselle (_misTesto) il punto non ci va. */
    const parti=s.split(".");
    parti[0]=parti[0].replace(/\B(?=(\d{3})+(?!\d))/g,".");
    return parti.join(",");
  }
  const UNITA=["m","m²","m³","kg","q","t","cad","n.","corpo","ora","giorno","l"];
  /* ⚠️ IL RIEMPIMENTO AUTOMATICO DI CHROME VA SPENTO SUL COMPUTO. 10 agosto 2026.
     Difetto vero, visto dal vivo: scrivendo "porta" nella descrizione della
     misura, Chrome proponeva la tendina grigia e — cliccandola — riempiva DA
     SOLO anche lunghezza e altezza con i valori di una misura di settimane
     prima. Risultato: una porta alta 2,70 invece di 2,10, e un computo
     sbagliato senza un solo messaggio d'errore. E' successo tre volte di fila.
     Su un preventivo un valore di troppo si vede; su un computo metrico no,
     perche' i numeri sono tutti plausibili.

     Non basta autocomplete="off": Chrome lo ignora quando riconosce il campo
     dal nome o dall'id. Per questo ogni campo prende anche un NOME A CASO a
     ogni disegno: cosi' non somiglia a niente che Chrome abbia in memoria e
     non ha niente da proporre. */
  function _noAuto(){
    return ' autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"'
      +' name="n'+Math.random().toString(36).slice(2,10)+'"';
  }
  /* una percentuale si scrive corta: 10 e non 10,000; 10,5 resta 10,5 */
  function _pct(n){
    const s=(+n||0).toFixed(3).replace(/0+$/,"").replace(/\.$/,"");
    return s.replace(".",",");
  }
  /* ============================================================
     IL RIEPILOGO DEI SOLDI — UNA FORMULA SOLA, IN TRE POSTI
     ============================================================
     L'elenco dei computi, la scheda del computo e il PDF devono dire lo stesso
     numero. Prima il RIBASSO non lo applicava nessuno dei tre: lo scrivevi nel
     modulo, si salvava, e non succedeva niente — il totale restava quello pieno.
     Su una gara e' la differenza fra vincere e non vincere, e a schermo non si
     vedeva niente di strano.

     Adesso il conto sta SOLO qui dentro. Chi ha bisogno di un totale chiama
     questa: non si riscrive la formula da nessun'altra parte. E' la stessa
     lezione delle fatture, dove la stessa formula in tre posti dava tre numeri.

     Gli ONERI DELLA SICUREZZA non sono soggetti a ribasso: e' la regola delle
     gare pubbliche. Si tolgono dal totale, il ribasso si applica sul resto, poi
     si rimettono. Sui lavori privati sono zero e la formula torna a essere il
     semplice sconto sul totale. */
  function compRiepilogoDa(lordo,sicurezza,manodopera,comp){
    const c2=n=>Math.round((+n||0)*100)/100;
    const L=c2(lordo);
    /* ⚠️ GLI ONERI FANTASMA — 14 agosto 2026.
       I due campi di gara (costo del personale e oneri della sicurezza) si
       vedono SOLO sui computi «Lavori pubblici». Se poi il computo torna
       «privato», spariscono dal modulo ma restano scritti nelle voci —
       compVoceSalva li lascia apposta, per non azzerare il lavoro fatto.
       Qui pero' venivano sommati lo stesso, e lo sconto finiva calcolato su
       (totale − oneri) invece che sul totale.
       Riprodotto nel browser: computo privato da 100.000 con 5.000 di oneri
       rimasti e sconto 20% → il gestionale scriveva 81.000 invece di 80.000.
       Mille euro di differenza, e nella schermata non c'era nessun numero
       che li spiegasse: il campo che li causa non si vede piu'.
       «Non soggetti a ribasso» e' una regola delle GARE PUBBLICHE. Su un
       lavoro privato quei numeri non contano, punto. */
    const pubblico=!!(comp&&comp.tipo==="pubblico");
    let S=pubblico?c2(sicurezza):0;
    /* e non possono essere piu' del totale: con oneri piu' grandi del lordo
       la parte ribassabile diventava negativa e lo sconto FACEVA SALIRE il
       conto (100 di lavori con 500 di oneri e sconto 10% → netto 140). */
    if(S>L)S=L;
    if(S<0)S=0;
    const MO=pubblico?c2(manodopera):0;
    /* lo sconto sta fra 0 e 100: sopra il 100 il totale andava sotto zero
       (sconto 150% su 1.000 → −500 €, cioe' i soldi li dai tu al cliente),
       sotto zero era un aumento travestito da sconto (−10% → 1.100 €).
       Il paracadute sta qui perche' i numeri storti possono essere gia'
       scritti nel database; al salvataggio c'e' anche l'avviso. */
    let perc=(comp&&comp.ribasso_perc!=null&&comp.ribasso_perc!=="")?(+comp.ribasso_perc||0):0;
    if(!isFinite(perc))perc=0;
    if(perc<0)perc=0;
    if(perc>100)perc=100;
    const soggetto=c2(L-S);
    const ribasso=c2(soggetto*perc/100);
    return {lordo:L, perc:perc, ribasso:ribasso, netto:c2(soggetto-ribasso+S),
            sicurezza:S, manodopera:MO};
  }
  /* la stessa cosa partendo dalle voci gia' calcolate (vista gest_computo_voci_calc) */
  /* ⚠️ 6 set 2026 — I COSTI DELLA SICUREZZA ARRIVANO DA DUE STRADE.
     1. la VECCHIA: la casella «oneri della sicurezza» dentro ogni lavorazione.
        Resta viva per i computi gia' scritti — toglierla farebbe sparire una
        cifra senza dirlo a nessuno.
     2. la NUOVA, quella giusta: un CAPITOLO marcato «costi della sicurezza»,
        con dentro le voci vere della Parte S del prezzario (recinzione al m²,
        ponteggio cad, mensa al mese). E' cosi' che si fa in una gara: i costi
        della sicurezza sono un computo a parte, non un pezzetto spalmato
        dentro l'intonaco.
     Le due strade si SOMMANO, e il totale non si ribassa (ci pensa
     compRiepilogoDa). La stessa somma sta anche nella vista
     gest_computo_totali, che serve l'elenco e il PDF: se una delle due
     cambia, cambiano tutte e due — sql/capitolo-costi-sicurezza.sql. */
  function compRiepilogo(voci,comp,caps){
    const V=voci||[];
    const CAPS=caps||compCapCache||[];
    const capSic={};
    CAPS.forEach(function(c){ if(c&&c.sicurezza)capSic[String(c.id)]=true; });
    const inSic=function(v){ return !!(v&&v.capitolo_id&&capSic[String(v.capitolo_id)]); };
    return compRiepilogoDa(
      V.reduce((s,v)=>s+(+v.importo||0),0),
      V.reduce((s,v)=>s+(+v.oneri_sicurezza||0)+(inSic(v)?(+v.importo||0):0),0),
      V.reduce((s,v)=>s+(+v.importo||0)*(+v.incidenza_manodopera||0)/100,0),
      comp);
  }
  /* \u26d4 18 settembre 2026 \u2014 IL RIBASSO SI GUARDA INSIEME ALLA CIFRA CHE CAMBIA.
     Questa pagina si chiama \u00abRibasso e totale\u00bb e il totale non c'era: si
     scriveva la percentuale e per sapere quanto veniva bisognava salvare,
     uscire e guardarlo nell'elenco. Chi deve decidere quanto ribassare
     decideva al buio \u2014 ed \u00e8 l'unico numero che gli serve.
     \u26a0\ufe0f IL CONTO NON \u00c8 NUOVO e non se ne fa uno secondo: \u00e8 lo stesso
        compRiepilogo che scrive il fondo delle Lavorazioni, letto da
        qeBaseA() che prende il ribasso APPENA SCRITTO e non quello salvato.
        Un conto solo, due schermi: se cambia la regola, cambiano tutti e due.
     \u26a0\ufe0f Le classi qe-a/qe-r sono quelle del quadro economico: stessa
        grafica, nessun colore scritto a mano. */
  function compRibConto(){
    const box=$("#co-rib-conto"); if(!box)return;
    let r=null; try{ r=qeBaseA(); }catch(e){ r=null; }
    if(!r){ box.innerHTML=""; return; }
    /* 16 nov 2026 \u2014 nei lavori pubblici i costi della sicurezza non si
       ribassano: qui si leggeva \u00abTotale 4.096,03 \u00b7 Ribasso 10% \u2212 374,60\u00bb e
       con la calcolatrice il 10% non tornava (350 \u20ac erano sicurezza). Adesso
       le righe sono le stesse del fondo delle Lavorazioni: i lavori, la
       sicurezza che non si ribassa, lo sconto sui soli lavori, il totale. */
    const _s=r.sicurezza||0, _l=Math.round((r.lordo-_s)*100)/100;
    box.innerHTML='<div class="qe-a">'
      +'<div class="qe-r"><span>Totale dei lavori</span><b>'+eur2(_s?_l:r.lordo)+'</b></div>'
      +(_s?'<div class="qe-r"><span>Costi della sicurezza, non soggetti a ribasso</span><b>'+eur2(_s)+'</b></div>':'')
      +(r.perc?'<div class="qe-r"><span>'+_cpar('Ribasso','Sconto')+' '+esc(_numTesto(r.perc))+'%'+(_s?' (solo sui lavori)':'')+'</span><b>\u2212 '+eur2(r.ribasso)+'</b></div>':'')
      +'<div class="qe-r qe-r--tot"><span>Totale del computo</span><b>'+eur2(r.netto)+'</b></div>'
      +(r.manodopera?'<div class="qe-r qe-r--dicui"><span>di cui costo del personale</span><b>'+eur2(r.manodopera)+'</b></div>':'')
      +'</div>';
  }
  /* il Totale A si legge SEMPRE dal modulo aperto, non dalla riga salvata: il
     ribasso lo puoi aver appena scritto e non ancora salvato, e un quadro
     economico che si basa sul numero di ieri è peggio di uno vuoto. */
  function qeBaseA(){
    const e=$("#co-rib");
    let rib=null;
    if(e){const n=_numeroIt(e.value); rib=(n==null||!isFinite(n))?null:n;}
    const mie=(String(compVociCompId||"")===String(ctrComputoId||""))?(compVociCache||[]):[];
    return compRiepilogo(mie,{tipo:segVal("co-tipo")||"privato", ribasso_perc:rib});
  }
  function qeLetto(){
    const out=[];
    $$("#co-qe-righe [data-qe]").forEach(function(d){
      const el=d.querySelector(".qe-d");
      const desc=el?el.value.trim():"";
      if(!desc)return;
      const leggi=function(cls){
        const x=d.querySelector(cls);
        const n=_numeroIt((x&&x.value)||"");
        return (n==null||!isFinite(n))?null:n;
      };
      const p=leggi(".qe-p");
      out.push({d:desc, e:(p!=null)?null:leggi(".qe-e"), p:p});
    });
    return out;
  }
  /* ============================================================
     20 agosto 2026 — LA BARRA DEL COMPUTO: cambiare pagina
     ============================================================
     compPag(n)          -> mostra la pagina n (tutti i suoi blocchi)
     compNavAggiorna(q)  -> con q lavorazioni decide quali voci sono accese

     ⛔ NON si ridisegna niente: si accende e si spegne la classe "on".
        Le caselle del modulo devono restare nel documento anche mentre
        guardi un'altra pagina, se no saveComputo le legge vuote e ti
        cancella quello che non hai davanti (titolo, ribasso, note...).

     Una voce spenta NON e' muta: dice perche' e' spenta (data-perche).
     Un pulsante che non fa niente e non spiega e' peggio di un pulsante
     che non c'e'. */
  function compPag(n,forza){
    const nav=$("#co-nav"); if(!nav)return;
    const b=nav.querySelector('.conav-v[data-p="'+n+'"]');
    if(!b)return;
    if(!forza&&b.classList.contains("spento")){
      toast(b.dataset.perche||"Prima serve salvare il computo.");
      return;
    }
    $$("#co-nav .conav-v").forEach(function(x){x.classList.toggle("on",x===b);});
    $$(".copag").forEach(function(x){x.classList.toggle("on",String(x.dataset.p)===String(n));});
    /* il conto del ribasso si riscrive ogni volta che si entra nella sua
       pagina: le lavorazioni possono essere cambiate mentre eri altrove */
    if(String(n)==="3"){ try{ compRibConto(); }catch(e){} }
    /* si torna in cima: cambiando voce restando a meta' pagina sembra che
       non sia successo niente */
    const corpo=document.querySelector("#sheet .sh-body");
    if(corpo)corpo.scrollTop=0;
    /* 11 nov 2026 — collaudo 3.7: sul telefono la fila dei passi scorre di
       lato e restava ferma all'inizio: al passo 6 non si vedeva dove eri.
       Adesso il passo aperto si mette al centro della fila. */
    try{ nav.scrollLeft=Math.max(0,b.offsetLeft-(nav.clientWidth-b.offsetWidth)/2); }catch(e){}
  }
  /* ---- il prezzario personale (tabella gest_prezzi_propri) ---- */
  /* ⚠️ LA RICERCA NON PUO' ESSERE "LETTERA PER LETTERA". 10 agosto 2026.
     Prima il filtro era un ilike sul testo esatto. Provandolo dal vivo: la voce
     salvata si chiamava "demolizione di tramezz-I", si e' cercato "tramezz-O" e
     non usciva niente — con la voce li' dentro. In cantiere nessuno si ricorda
     se l'aveva scritta al singolare o al plurale, e un prezzario che non trova
     quello che ci hai messo dentro e' peggio che non averlo.

     Adesso: le voci si tirano giu' una volta sola quando si apre la scheda e si
     filtrano QUI. Ogni parola cercata viene ridotta alla RADICE (via la vocale
     finale: tramezzo/tramezzi -> "tramezz", intonaco/intonaci -> "intonac") e
     si tolgono gli accenti. Le parole possono stare in qualsiasi ordine.

     IL LIMITE: si tengono in memoria le 500 voci piu' usate. Se il prezzario
     fosse piu' grande, per le altre si va a chiedere al database. Meglio dirlo
     che far finta che il limite non ci sia. */
  let ppCache=[], ppTutte=[], ppTimer=null, ppTetto=false, ppFonteScelta=null, ppGiro=0;
  function _ppPiatto(t){
    return String(t||"").toLowerCase()
      .replace(/[àáâä]/g,"a").replace(/[èéêë]/g,"e").replace(/[ìíîï]/g,"i")
      .replace(/[òóôö]/g,"o").replace(/[ùúûü]/g,"u");
  }
  /* la radice: via la vocale finale, ma solo da parole abbastanza lunghe.
     "muro"->"mur", "tramezzi"->"tramezz", ma "m2" e "kg" restano interi */
  function _ppRadice(w){ return (w.length>=4 && /[aeio]$/.test(w)) ? w.slice(0,-1) : w; }
  function _ppFiltra(elenco,q){
    const parole=_ppPiatto(q).split(/[^a-z0-9.]+/).filter(Boolean).map(_ppRadice);
    if(!parole.length)return elenco.slice();
    return elenco.filter(x=>{
      const testo=_ppPiatto((x.codice||"")+" "+(x.descrizione||"")+" "+(x.categoria||""));
      return parole.every(p=>testo.indexOf(p)>=0);
    });
  }
  /* ============================================================
     ⛔ 24 nov 2026 — collaudo del Prezzario (studio): I PREZZI TUOI
     SPARIVANO SOTTO LA TARIFFA REGIONALE.
     ============================================================
     Trovato dal vivo: un geometra scrive i suoi onorari (APE 250 € a corpo,
     CILA 1.200 €, rilievo 400 € al giorno) e nel preventivo, cercando «APE»,
     «CILA» o «rilievo», uscivano 8 voci della Tariffa del Lazio (piezometri,
     apparecchi cilindrici…) e i suoi NO. E nella voce Prezzario la sua
     «demolizione di tramezzi» stava alla posizione 109 di «demolizione»:
     la tariffa e' arrivata dopo, quindi e' piu' «nuova» e passava davanti.
     Adesso: le voci TUE (fonte «mio», o vuota come prima del 18 nov) si
     cercano a parte e stanno in cima; poi quelle dove la parola cercata e'
     una parola intera («APE», non «cAPEzzale»); poi il resto, come prima. */
  function _ppMia(x){ return !!x&&(!x.fonte||x.fonte==="mio"); }
  /* mette in fila: prima le tue, poi la parola intera, poi il resto (ordine di prima) */
  function _ppMieiPrima(L,q){
    const parole=_ppPiatto(q||"").split(/[^a-z0-9]+/).filter(w=>w.length>=2);
    const intera=x=>{
      if(!parole.length)return 0;
      const t=" "+_ppPiatto((x.codice||"")+" "+(x.descrizione||"")+" "+(x.categoria||"")).replace(/[^a-z0-9]+/g," ")+" ";
      /* corta (APE, CILA, DL): parola intera; lunga: l'inizio della parola
         senza la vocale finale (rilievo / rilievi) */
      return parole.every(p=>p.length<5?t.indexOf(" "+p+" ")>=0:t.indexOf(" "+_ppRadice(p))>=0)?0:1;
    };
    return (L||[]).map((x,i)=>[x,_ppMia(x)?0:1,intera(x),i])
      .sort((a,b)=>(a[1]-b[1])||(a[2]-b[2])||(a[3]-b[3])).map(z=>z[0]);
  }
  /* unione senza doppioni: prima A, poi quello di B che manca */
  function _ppUnisci(A,B){
    const ids=new Set(), out=[];
    (A||[]).concat(B||[]).forEach(function(x){ const k=String(x.id); if(!ids.has(k)){ids.add(k);out.push(x);} });
    return out;
  }
  /* ⛔ 18 nov 2026 — LE TARIFFE SI CHIEDONO AL DATABASE, NON ALLA MEMORIA.
     ppFonti() le prende dalle 500 voci piu' usate: una tariffa appena
     importata (tutte le voci usate 0 volte) non c'era, e nella tendina
     «Prezzario» del computo non si poteva scegliere. Provato dal vivo.
     Supabase non ha il «distinct»: si chiede UNA voce di una tariffa che
     non si conosce ancora, finche' non ne resta nessuna (le tariffe sono
     poche: una richiesta per tariffa). */
  let ppFontiDb=null;

/* ============================================================
     I PEZZI DEL SAL E DEL PREZZARIO CHE SERVONO SEMPRE — 13 dicembre 2026
     ============================================================
     Da oggi anche gest-sal-prezzario.js arriva al primo uso. Questi
     pochi li usano altri file SUBITO (Riepilogo e scadenze dello
     studio per i conti del SAL; l'importazione del computo per i
     numeri delle celle Excel): stanno qui, sempre caricati.
     Taglio puro: il testo è lo stesso di prima.
     ============================================================ */
  /* I conti di un SAL, partendo dalla riga della vista gest_sal_totali.
     Il ribasso lo applica compRiepilogoDa, qui non si tocca. */
  function salConti(t,comp){
    const c2=n=>Math.round((+n||0)*100)/100;
    if(!t)t={};
    const oggi = compRiepilogoDa(t.maturato, t.oneri_sicurezza, t.importo_manodopera, comp);
    const prima= compRiepilogoDa(t.maturato_precedente, t.oneri_sicurezza_precedenti, t.manodopera_precedente, comp);
    const lordo = c2(oggi.netto - prima.netto);
    let perc = +t.ritenuta_perc||0;
    if(!isFinite(perc)||perc<0)perc=0;
    if(perc>100)perc=100;
    const ritenuta = c2(lordo * perc / 100);
    return { maturato:oggi.netto, precedente:prima.netto, lordo:lordo,
             perc:perc, ritenuta:ritenuta, netto:c2(lordo-ritenuta) };
  }

  /* ⛔ 18 nov 2026 (collaudo SAL) — prima cambiava solo la PRIMA virgola in
     punto: «1.200,5» diventava «1.200.5» e parseFloat leggeva 1,2. Un acconto
     da 1.200 metri usciva da 22 €. Adesso passa dalla regola unica
     _numeroIt (js/gest-computo.js): l'ultimo fra virgola e punto e' quello
     dei decimali. La usa anche gest-computo-pdf.js (quantita' e prezzi). */
  function _numDa(v){
    const n=(typeof _numeroIt==="function")?_numeroIt(v)
      :parseFloat(String(v==null?"":v).trim().replace(/\s/g,"").replace(",","."));
    return (n!=null&&isFinite(n))?n:0;
  }

  /* 11 agosto 2026 — un tempo qui c'era una regola a parte, e sbagliava il
     caso piu' comune dei file delle Regioni: "1.250" senza virgola diventava
     1,25. Adesso si usa la STESSA regola dei moduli (_numeroIt): una sola, in
     un posto solo. Due copie della stessa regola si disallineano. */
  function _pzNum(v){
    if(v==null)return null;
    if(typeof v==="number")return isFinite(v)?v:null;
    return _numeroIt(v);
  }
  /* ⛔ 16 nov 2026 — LE CELLE NUMERICHE DI UN EXCEL VERO SI LEGGONO «CRUDE».
     Il file si legge come TESTO (cosi' i codici restano «1.10» e non 1,1), ma
     una cella che in Excel e' un NUMERO arriva scritta all'inglese: 12,345 m²
     diventa il testo «12.345», che la regola italiana legge dodicimila. Una
     quantita' o un prezzo con tre decimali entrava mille volte piu' grande
     (provato: 12,345 m² → 12.345; 22,125 € → 22.125 €).
     Per i file Excel veri (.xlsx/.xls, non i CSV: li' il numero «crudo» lo
     indovina la libreria e sbaglia la virgola) si rilegge il foglio coi
     valori veri, e per quantita', prezzo e manodopera si prende quello. */
  function _pzCrude(ws,u8){
    const eExcel=u8&&((u8[0]===0x50&&u8[1]===0x4B)||(u8[0]===0xD0&&u8[1]===0xCF));
    if(!eExcel)return null;
    try{ return XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:""}); }catch(e){ return null; }
  }
  function _pzNumCella(crude,i,c,testo){
    const v=(crude&&crude[i])?crude[i][c]:null;
    if(typeof v==="number"&&isFinite(v)){
      /* una percentuale («23,46%») in Excel vale 0,2346: si riporta a 23,46 */
      if(String(testo==null?"":testo).indexOf("%")>=0)return Math.round(v*100*1e6)/1e6;
      return v;
    }
    return _pzNum(testo);
  }

  /* 11 agosto 2026 — L'ORDINE DI QUESTI CONTROLLI CONTA, ED ERA SBAGLIATO.
     L'unita' di misura veniva cercata PRIMA del prezzo, e cercava la parola
     "unit": cosi' la colonna «Prezzo unitario» finiva presa per la colonna
     dell'unita' di misura, il prezzo non si trovava piu' e si importava un
     prezzario intero con TUTTI I PREZZI A ZERO. Ed e' la dicitura piu' comune
     nei prezzari regionali.
     Adesso: prima la manodopera (che dice "incidenza", non "prezzo"), poi il
     prezzo; e l'unita' di misura si rifiuta di riconoscere un'intestazione
     che parla di soldi.
     Aggiunto anche «Cod.» abbreviato: prima si cercava "codic" con cinque
     lettere e un'intestazione «Cod.» restava senza colonna. */
  function _pzCol(intest){
    const C={};
    /* 12 agosto 2026 (sera) — l'elenco delle parole che vogliono dire "soldi"
       era corto: i prezzari regionali scrivono anche «€», «€/U.M.», «EUR»,
       «P.U.», «Prezzo unitario in euro», «Elenco prezzi». Se nessuna veniva
       riconosciuta, la colonna del prezzo non si trovava e TUTTE le voci
       entravano a 0,00 € senza un messaggio (piu' sotto adesso c'e' anche il
       controllo finale che se ne accorge comunque). */
    const soldi=/prezzo|importo|costo|euro|valore|€|\beur\b|^p\.?\s?u\.?$|unitar|tariffa unitaria|elenco prezzi/;
    intest.forEach((t,i)=>{
      const x=_ppPiatto(String(t||"")).trim();
      if(C.descrizione==null&&/descriz|lavoraz|denominaz|oggetto/.test(x))C.descrizione=i;
      else if(C.codice==null&&/^cod\b|^cod\.|codic|tariff|articol|^art\b|^art\.|n\.?\s?art|^voce\b/.test(x))C.codice=i;
      else if(C.mano==null&&/manodoper|incidenz|^mano\b/.test(x))C.mano=i;
      else if(C.prezzo==null&&soldi.test(x))C.prezzo=i;
      else if(C.unita==null&&!soldi.test(x)&&/^u\.?\s?m\.?$|^unita|unita di misura|^misura$|^um$/.test(x))C.unita=i;
      else if(C.categoria==null&&/categor|capitol|gruppo|famigl/.test(x))C.categoria=i;
      /* ⚠️ 18 agosto 2026 — la quantita' serve solo all'importazione dentro un
         COMPUTO (il prezzario non ce l'ha, e infatti la ignora). Sta in fondo
         all'elenco apposta: «quantita» non deve rubare la colonna a nessuno,
         e soprattutto non deve farsi confondere con i soldi. */
      else if(C.quantita==null&&!soldi.test(x)&&/quantit|^q\.?ta\.?$|^qta$|^somman/.test(x))C.quantita=i;
    });
    return C;
  }

/* ============================================================
     I PEZZI DEI DOCUMENTI PDF CHE SERVONO SEMPRE — 13 dicembre 2026
     ============================================================
     Da oggi anche gest-documenti-pdf.js arriva al primo uso. Questi
     li usano altri file SUBITO: il nome del file del cliente lo chiede
     la finestra «Invia al cliente» (gest-invia-cliente.js, mailNomeFile);
     i pagamenti della conferma d'ordine li legge il capitolato.
     Taglio puro: il testo è lo stesso di prima.
     ============================================================ */
  /* 15 nov 2026 (sesto giro, n. 4) — il pezzo del nome del file che viene dal
     cliente. ⛔ STESSA REGOLA in tre posti: il PDF (prevPdf, qui sotto), la
     finestra «Invia al cliente» (mailNomeFile in js/gest-invia-cliente.js, che
     chiama questa) e l'email (nomeFileCliente in
     netlify/functions/invia-preventivo-email.js). Gli accenti non spariscono
     («Niccolò» → «niccolo»), massimo 80 lettere, niente trattino in testa o in
     coda. Se la tocchi, tocca anche quella del server: tools/banco-email-pdf.js
     le confronta. */
  function nomeFileCliente(nome){
    const s=String(nome==null?"":nome).normalize("NFD").replace(/[\u0300-\u036f]/g,"")
      .replace(/[^a-z0-9]+/gi,"-").toLowerCase().slice(0,80).replace(/^-+|-+$/g,"");
    return s||"cliente";
  }
  const ORD_PAGAMENTI=[
    ["30-40-30","30% alla firma, 40% a metà lavori, 30% alla fine"],
    ["50-50",   "50% alla firma, 50% alla fine dei lavori"],
    ["saldo",   "Tutto alla fine dei lavori"],
    ["sal",     "A stati di avanzamento, come da accordi"],
    ["accordi", "Come indicato nelle condizioni particolari"]
  ];
  const ORD_PAG_TESTO={
    "30-40-30":"Il corrispettivo sarà pagato per il 30% alla sottoscrizione della presente, per il 40% a metà dell'esecuzione delle opere e per il restante 30% alla fine dei lavori.",
    "50-50":   "Il corrispettivo sarà pagato per il 50% alla sottoscrizione della presente e per il restante 50% alla fine dei lavori.",
    "saldo":   "Il corrispettivo sarà pagato in un'unica soluzione alla fine dei lavori.",
    "sal":     "Il corrispettivo sarà pagato per stati di avanzamento dei lavori, secondo quanto concordato fra le parti.",
    "accordi": "Il corrispettivo sarà pagato secondo quanto indicato nelle condizioni particolari."
  };



/* ============================================================
     I PEZZI DELLA GALLERIA E DELLA MAPPA CHE SERVONO SEMPRE — 13 dicembre 2026
     ============================================================
     Da oggi gest-galleria-mappa.js arriva al primo uso. Questi li usano
     altri file SUBITO: le firme delle foto e la foto grande (Esc, Chiudi)
     la pagina del lavoro; il nome di chi ha caricato la foto il lavoro;
     i km dall'ufficio il Riepilogo, l'Agenda e le Pratiche; mpVista e
     mpLayer il cambio di reparto (gest-ingresso.js).
     Taglio puro: il testo è lo stesso di prima.
     ============================================================ */
  function _galPro(){return ruoloUtente==='professionista';}

  /* 19 nov 2026 — la foto a tutto schermo si chiude anche col tasto Esc.
     «capture» e stop: se la foto e' stata aperta da dentro un lavoro, Esc
     chiude la foto e basta, non anche la finestra del lavoro sotto. */
  document.addEventListener("keydown",function(e){
    const lb=document.getElementById("lightbox");
    if(!lb||!lb.classList.contains("open"))return;
    if(e.key==="Escape"){e.preventDefault();e.stopPropagation();galChiudiVedi();return;}
    /* le frecce della tastiera: foto prima / dopo, solo se aperta dalla Galleria */
    if(lb.classList.contains("lb-gal")&&(e.key==="ArrowLeft"||e.key==="ArrowRight")){
      e.preventDefault();e.stopPropagation();galSposta(e.key==="ArrowLeft"?-1:1);
    }
  },true);
  function galChiudiVedi(){
    const lb=$("#lightbox");if(!lb)return;
    lb.querySelectorAll("video").forEach(v=>{try{v.pause();}catch(e){}});
    lb.querySelectorAll(".lb-x").forEach(e=>e.remove());
    const img=$("#lb-img");if(img)img.style.display="";
    lb.classList.remove("open","lb-gal");
  }

  /* ===== 12 agosto 2026 (sera) — IL NOME DI CHI HA FATTO LA FOTO =====
     Questa funzione leggeva db().dipendenti: l'archivio LOCALE del primo
     gestionale, quello che sta nel browser. Da quando la squadra vive su
     Supabase quell'elenco resta vuoto per sempre, quindi il nome non usciva
     mai — e al suo posto veniva stampato l'ID della persona, cioe' una
     striscia di lettere e numeri sopra la miniatura e dentro la tendina
     «chi l'ha caricata».
     Adesso legge la squadra vera (dipCache, da gest_operatori) e, se proprio
     non trova il nome, NON stampa un codice: non stampa niente. */
  const galNomiOp={};      /* riserva: id -> nome, letta una volta dal database */
  function galNomeOp(v){
    if(!v)return "";
    if(v==="Capo")return _galPro()?"Io":"Capo";
    const d=(dipCache||[]).find(x=>String(x.id)===String(v));
    if(d&&d.nome)return d.nome;
    return galNomiOp[String(v)]||"";
  }

  const galFirmaTs={};
  const GAL_FIRMA_MS=50*60*1000;
  async function galFirma(bucket,righe,cache){
    if(!sb||!righe||!righe.length)return;
    const ora=Date.now();
    const daFare=righe.filter(function(r){
      return !(cache[r.id]&&(ora-(galFirmaTs[r.id]||0)<GAL_FIRMA_MS));
    });
    if(!daFare.length)return;
    try{
      const {data,error}=await sb.storage.from(bucket)
        .createSignedUrls(daFare.map(r=>r.storage_path),3600);
      if(error||!data)return;
      /* le risposte tornano nello stesso ordine delle richieste; il path e' il
         controllo di sicurezza, cosi' non si attacca l'indirizzo alla foto
         sbagliata se un giorno l'ordine cambiasse */
      data.forEach(function(x,i){
        const r=daFare[i];
        if(!x||!r||x.error||!x.signedUrl)return;
        if(x.path&&String(x.path)!==String(r.storage_path))return;
        cache[r.id]=x.signedUrl; galFirmaTs[r.id]=ora;
      });
    }catch(e){}
  }

  /* 12 agosto 2026 (sera) — da v2 a v3: la memoria vecchia va buttata.
     Dentro ci sono i punti calcolati con mezzo indirizzo (senza CAP e comune) e
     gli indirizzi segnati "non trovato" per colpa di un errore 429 del servizio
     mappe. Tenerla vorrebbe dire correggere il codice e continuare a leggere i
     numeri sbagliati di ieri. Cambiando nome si riparte puliti: la prima
     apertura della Mappa ci mette qualche secondo in piu', una volta sola. */
  const MP_CACHE_KEY="ti_mappa_cache_v3";
  let mpCache=null, mpVista="aperti", mpLayer=null;

  function mpLeggiCache(){
    if(mpCache)return mpCache;
    try{mpCache=JSON.parse(localStorage.getItem(MP_CACHE_KEY)||"{}");}catch(e){mpCache={};}
    if(!mpCache.punti)mpCache.punti={};
    return mpCache;
  }
  function mpSalvaCache(){try{localStorage.setItem(MP_CACHE_KEY,JSON.stringify(mpCache));}catch(e){}}
  function mpChiave(s){return String(s||"").toLowerCase().replace(/\s+/g," ").trim();}
  /* 25 nov 2026 (Tappa 3 n. 4) — i km dall'ufficio di una pratica/lavoro, per
     l'Agenda e le Pratiche: quelli salvati nella riga (dove_km) o, se mancano,
     quelli che la Mappa ha già calcolato su questo telefono. null = non si sa. */
  window.mpKmDi=function(l){
    try{
      if(!l||!String(l.dove||"").trim())return null;
      if(l.dove_km!=null&&l.dove_km!=="")return +l.dove_km;
      const C=mpLeggiCache(), k=C.km&&C.km[mpChiave(String(l.dove).trim())];
      return (k!=null)?+k:null;
    }catch(e){return null;}
  };
  window.mpKmTesto=function(km){return km==null?"":mpFormattaKm(km);};
  /* true = ha l'indirizzo, niente km, e la Mappa non l'ha mai cercato */
  window.mpKmDaCercare=function(l){
    try{
      if(!l||!String(l.dove||"").trim()||mpKmDi(l)!=null)return false;
      const C=mpLeggiCache(); return !(C.provati&&C.provati[mpChiave(String(l.dove).trim())]);
    }catch(e){return false;}
  };

  function mpFormattaKm(km){
    if(km==null)return "—";
    return (km<10?(Math.round(km*10)/10).toString().replace(".",","):Math.round(km))+" km";
  }

/* ============================================================
   I PEZZI CHE ARRIVANO AL PRIMO USO — 13 dicembre 2026
   ============================================================
   Il gestionale scaricava ~100 file js a ogni apertura, anche quelli
   che quel giorno non servono. Sul telefono in cantiere, con poco
   segnale, è tempo perso. Adesso i pezzi pesanti arrivano solo quando
   servono:
     · appena si apre la loro sezione (Computo, SAL, Prezzario):
       si scaricano in silenzio, così al clic sono già pronti;
     · oppure al primo clic su una loro funzione: il pulsante aspetta
       il file e poi fa quello che deve.

   COME FUNZIONA
   Per ogni funzione del pezzo c'è un «segnaposto» con lo stesso nome.
   Chi la chiama (un pulsante, un altro file) chiama il segnaposto, che
   scarica il file e passa la palla alla funzione vera. Quando il file
   arriva, le sue funzioni prendono il posto dei segnaposto.

   ⛔ IN «fn» VANNO SOLO FUNZIONI CHE RESTITUISCONO UNA PROMESSA (async)
      o che nessuno usa per il valore. Quello che serve SUBITO a un altro
      file (un numero, una scritta, una variabile) NON può arrivare dopo:
      va in cima a questo file, sempre caricato.
   ⛔ PRIMA DI METTERE UN FILE QUI: cercare in TUTTI i js e in
      gestionale-app.html chi usa le sue funzioni e le sue variabili.
   ⛔ Se il file cambia, cambiare anche il numero dopo «?v=» qui sotto,
      se no il telefono tiene la copia vecchia.
   ============================================================ */
(function(){
  /* «prima»: i pezzi che devono essere arrivati PRIMA di questo
     (gest-computo-pdf.js usa le funzioni di gest-computo.js) */
  var PEZZI={
    "computo":{
      src:"/js/gest-computo.js?v=c41e637006",
      fn:["renderComputi","computoForm","compGeometraApri","compSelTocca","compSelSposta",
          "qeAggiorna","cronoFuoriMetti","cronoSalva","renderCompVoci","compVoceSposta",
          "compCapRinomina","compCapSalva","compCapDel","compVoceDel","compVoceForm",
          "_ppCercaDb","_ppCercaMiei","ppCaricaFonti","ppCarica","ppCerca","ppUsa","ppDel","ppSalva",
          "compMisAdd","compMisEdit","compMisAnnulla","compMisDel",
          "anAdd","anEdit","anAnnulla","anDel","compVoceSalva","compTornaAlComputo"],
      sezioni:["computi","sal","prezzario"]
    },
    "computo-pdf":{
      src:"/js/gest-computo-pdf.js?v=4b4753de8e",
      prima:["computo"],
      fn:["compImporta","compImportaPdf","_compScriviVoci","compPdfMetti","compPrezziDaPrezzario",
          "computoListaGara","computoPdf","cronoPdf","variantePdf","analisiPdf"],
      sezioni:["computi","sal","prezzario"]
    },
    /* 13 dic 2026 — gli acconti (SAL) e il prezzario. Le sue funzioni che
       servono SUBITO ad altri (salConti, _numDa, _pzNum, _pzCrude,
       _pzNumCella, _pzCol) stanno in cima a questo file. Si scarica anche
       con la sezione Computo: dentro il computo c'è la pagina degli acconti. */
    "sal-prezzario":{
      src:"/js/gest-sal-prezzario.js?v=e4d024e0ac",
      fn:["renderSalList","renderSalTutti","salNuovo","salApriComputo","salApriDaElenco",
          "salDaPratica","salTorna","salForm","salSalva","salElimina","salAFattura",
          "salFatturaCon","salPdf","salCertificatoPdf",
          "renderPrezzario","prezzoForm","savePrezzo","delPrezzo","pzApriFile",
          "pzAnnullaImport","pzEsegui","computoAPreventivo","computoAParcella"],
      sezioni:["computi","sal","prezzario"]
    },
    /* 13 dic 2026 — il capitolato. Nessuno usa i suoi pezzi SUBITO: fuori
       escono solo renderCapitolati (voce «Capitolato» del menu) e
       window.gestCapitolato (lo usano i banchi, dopo caricaPezzo). Il pulsante
       «📋 Capitolato» (Preventivi, Computo, Chat con AI) lo regge il «ponte»
       qui sotto: al primo clic scarica il file e apre il capitolato. */
    "capitolato":{
      src:"/js/gest-capitolato.js?v=e1ba184b26",
      fn:["renderCapitolati"],
      sezioni:["capitolati"]
    },
    /* 13 dic 2026 — i documenti PDF del cliente (preventivo, lettera
       d'incarico, conferma d'ordine, verbale di sopralluogo). Sono tutte
       funzioni async chiamate al clic (dispatcher di gest-finestre-eventi.js,
       gest-preventivi.js, gest-invia-cliente.js). Quello che serve SUBITO
       (nomeFileCliente, ORD_PAGAMENTI, ORD_PAG_TESTO) sta più su, qui. */
    "documenti-pdf":{
      src:"/js/gest-documenti-pdf.js?v=3c1c886453",
      fn:["prevPdf","incaricoForm","incaricoPdf","ordineForm","ordinePdf","verbaleForm","verbalePdf"],
      sezioni:["preventivi"]
    },
    /* 13 dic 2026 — il POS guidato. Fuori esce solo posApri (async, al clic
       su «⛑️ Fai il POS»: dispatcher di gest-finestre-eventi.js; la scheda
       del lavoro in gest-riepilogo-schede.js guarda solo che esista).
       posPdf lo usa solo il file stesso. I suoi ascoltatori (input, change,
       click) lavorano solo a POS aperto: nessun ponte. Si scarica in
       silenzio quando si apre Lavori o la pagina del lavoro. */
    "pos":{
      src:"/js/gest-pos.js?v=9b5602d2ba",
      fn:["posApri"],
      sezioni:["lavori","lavoro-foto"]
    },
    /* 13 dic 2026 — il computo con Emilia (lavorazioni e prezzi proposti
       dalla chat). Fuori escono solo due cose, e tutte e due hanno il loro
       «ponte» più giù: window.gestComputoDaAI (la chiama la chat, e USA
       SUBITO il sì/no che restituisce) e i pulsanti «Aggiungi con Emilia» /
       «Metti i prezzi con Emilia» (data-action comp-ai e comp-ai-prezzi,
       disegnati da gest-computo.js). Per questo «fn» è vuoto.
       Usa le funzioni del computo e _compScriviVoci: arrivano prima. */
    "computo-ai":{
      src:"/js/gest-computo-ai.js?v=5a285e2978",
      prima:["computo","computo-pdf"],
      fn:[],
      sezioni:["computi"]
    },
    /* 13 dic 2026 — le fatture (elenco, modulo, salvataggio, PDF, file per
       lo SDI). Quello che serve SUBITO ad altri file (i conti per il
       Riepilogo, il regime forfettario per i preventivi, fattCache,
       fattAzienda...) sta in js/gest-fatture-conti.js, sempre caricato.
       In «fn» solo funzioni chiamate al clic o con await (dispatcher di
       gest-finestre-eventi.js, ricerca, chat, ricevute di pagamento, SAL,
       «Manda al cliente», SDI). Restano fuori, apposta, quelle che
       restituiscono SUBITO un valore (fattRigaHtml, fattTotaleLive,
       fattXmlControllo, fattXmlCostruisci): si usano solo da una fattura
       già aperta, cioè a file già arrivato. */
    "fatture":{
      src:"/js/gest-fatture.js?v=fb15bf08f4",
      fn:["renderFatture","fattForm","saveFattura","fattCambiaStato","eliminaFattura",
          "fattNuovaScegli","fattDaLavoriScegli","fattDaLavoriConferma",
          "fattDaPreventivoScegli","fattDaPreventivoConferma","fattDaPreventivoId","fattDaUnLavoro",
          "fattNotaCredito","fattDuplica","fattAcconto","fattBuchiOk",
          "fatturaPdf","fatturaXml","chatSegnaPagata","fattAperteDi","chatPagataModulo","chatPagataSalva"],
      sezioni:["fatture"]
    },
    /* 13 dic 2026 — la Galleria e la Mappa. Quello che serve SUBITO ad
       altri file (firme delle foto, foto grande, km dall'ufficio, nome di
       chi ha caricato, mpVista/mpLayer) sta più su, qui. In «fn» solo
       funzioni chiamate al clic (dispatcher di gest-finestre-eventi.js,
       «Il giro di questo giorno» del Calendario) o il cui valore nessuno usa.
       mpApriGiro: il Calendario guarda solo che esista. Leaflet lo scarica
       la Mappa da sola, quando serve. */
    "galleria-mappa":{
      src:"/js/gest-galleria-mappa.js?v=b24864cf54",
      fn:["renderGalleria","renderMappa","galApriPratica","galVedi","galSposta","galScarica",
          "galCarica","galCaricaLavori","galUploadForm","galDelFoto","galDelVideo","galPdfPratica",
          "mpApri","mpStrada","mpApriGiro"],
      sezioni:["galleria","mappa"]
    },
    /* 13 dic 2026 — i conti delle tasse di «Contabilità». Li usano solo i
       file della Contabilità (gest-fisco.js, -confronto, -vivere, -ai) e
       solo da dentro la Contabilità: nessuno li usa all'apertura. In «fn»
       le tre async che gest-fisco.js chiama da fuori (con await). Le altre
       (ftAnno, ftStima, ftScadenze...) sono sincrone: «Quanto ti resta» e
       «Chiedi all'AI» aspettano il file in renderFisco() prima di usarle.
       gestionale-sito.html non carica questo file: lì resta caricato normale. */
    "fisco-tasse":{
      src:"/js/gest-fisco-tasse.js?v=d9aa3df7f7",
      fn:["fiscoTasse","ftCarica","ftNolFatture"],
      sezioni:["fisco"]
    }
  };
  var promesse={};
  function caricaPezzo(nome){
    var P=PEZZI[nome]; if(!P) return Promise.resolve(false);
    if(P.pronto) return Promise.resolve(true);
    if(promesse[nome]) return promesse[nome];
    var prima=(P.prima||[]).map(caricaPezzo);
    promesse[nome]=Promise.all(prima).then(function(esiti){
      /* se non è arrivato il pezzo di cui ha bisogno, questo non si carica:
         le sue funzioni chiamerebbero cose che non ci sono */
      if(esiti.indexOf(false)>=0){ delete promesse[nome]; return false; }
      return new Promise(function(risolvi){
        var s=document.createElement("script");
        s.src=P.src;
        s.onload=function(){
          P.pronto=true; risolvi(true);
          /* chi aspetta questo pezzo (es. i numeri sulle linguette «Computo e SAL») */
          try{ document.dispatchEvent(new CustomEvent("pezzo-pronto",{detail:nome})); }catch(e){}
        };
        /* senza linea: si riprova al clic dopo */
        s.onerror=function(){ s.remove(); delete promesse[nome]; risolvi(false); };
        document.head.appendChild(s);
      });
    });
    return promesse[nome];
  }
  window.caricaPezzo=caricaPezzo;
  /* il pezzo è già arrivato? (senza scaricarlo) */
  window.pezzoPronto=function(nome){ return !!(PEZZI[nome]&&PEZZI[nome].pronto); };

  Object.keys(PEZZI).forEach(function(nome){
    PEZZI[nome].fn.forEach(function(n){
      if(typeof window[n]==="function") return;   /* già in casa */
      var segnaposto=async function(){
        var ok=await caricaPezzo(nome);
        var vera=window[n];
        if(!ok||typeof vera!=="function"||vera===segnaposto){
          if(typeof toast==="function") toast("⚠️ Questa parte non si è caricata: controlla la linea e riprova.");
          return;
        }
        return vera.apply(this,arguments);
      };
      window[n]=segnaposto;
    });
  });

  /* IL PONTE DEL CAPITOLATO — il pulsante «📋 Capitolato» (data-action
     «prev-capitolato») lo ascolta gest-capitolato.js. Finché il file non è
     arrivato lo prende questo: scarica il file e apre il capitolato.
     Dopo, se ne occupa solo il file (qui si esce subito). Se si clicca due
     volte mentre scarica, si apre una volta sola: l'ultimo cliccato. */
  var capAspetta=null;
  document.addEventListener("click",function(e){
    var t=e.target&&e.target.closest?e.target.closest('[data-action="prev-capitolato"]'):null;
    if(!t||PEZZI.capitolato.pronto) return;
    var prima=capAspetta!==null;
    capAspetta=t.dataset.id;
    if(prima) return;
    caricaPezzo("capitolato").then(function(ok){
      var id=capAspetta; capAspetta=null;
      if(ok&&window.gestCapitolato&&typeof window.gestCapitolato.apri==="function") return window.gestCapitolato.apri(id);
      if(typeof toast==="function") toast("⚠️ Il capitolato non si è caricato: controlla la linea e riprova.");
    });
  });

  /* I PONTI DEL COMPUTO CON EMILIA (gest-computo-ai.js)
     1. window.gestComputoDaAI — la chat la chiama e usa SUBITO il sì/no
        (se è sì, non rimette il cursore nella casella). Un segnaposto
        normale darebbe una promessa, cioè sempre «sì». Qui il sì/no si
        decide subito con le stesse regole del file, poi si scarica il file
        e si passa la palla alla funzione vera (che rifà i suoi controlli).
        Quando il file arriva, la sua funzione prende il posto di questa. */
  if(typeof window.gestComputoDaAI!=="function"){
    var caiPonte=function(campi,id){
      if(!campi) return false;
      var ok=(Array.isArray(campi.prezzi)&&campi.prezzi.length)?!!id
            :(Array.isArray(campi.voci)&&campi.voci.length>0);
      caricaPezzo("computo-ai").then(function(arrivato){
        var vera=window.gestComputoDaAI;
        if(arrivato&&typeof vera==="function"&&vera!==caiPonte) return vera(campi,id);
        if(ok&&typeof toast==="function") toast("⚠️ Il computo con Emilia non si è caricato: controlla la linea e riprova.");
      });
      return ok;
    };
    window.gestComputoDaAI=caiPonte;
  }
  /* 2. i pulsanti «Aggiungi con Emilia» e «Metti i prezzi con Emilia».
        Finché il file non c'è li prende questo: scarica il file e ripreme
        lo stesso pulsante, che a quel punto lo sente il file. Due clic
        mentre scarica: vale l'ultimo. Dopo, qui si esce subito. */
  var caiAspetta=null;
  document.addEventListener("click",function(e){
    var t=e.target&&e.target.closest?e.target.closest('[data-action="comp-ai"],[data-action="comp-ai-prezzi"]'):null;
    if(!t||PEZZI["computo-ai"].pronto) return;
    var prima=caiAspetta!==null;
    caiAspetta=t;
    if(prima) return;
    caricaPezzo("computo-ai").then(function(ok){
      var b=caiAspetta; caiAspetta=null;
      if(!ok){ if(typeof toast==="function") toast("⚠️ Il computo con Emilia non si è caricato: controlla la linea e riprova."); return; }
      if(!b.isConnected) b=document.querySelector('[data-action="'+b.dataset.action+'"]');
      if(b) b.click();
    });
  });

  /* si scarica appena si apre la sezione che lo usa (anche se la apre la
     Chat con AI, una scheda del Riepilogo o il ritorno alla pagina) */
  function guarda(){
    Object.keys(PEZZI).forEach(function(nome){
      PEZZI[nome].sezioni.forEach(function(id){
        var sec=document.getElementById(id); if(!sec) return;
        var prova=function(){ if(sec.classList.contains("active")) caricaPezzo(nome); };
        prova();
        new MutationObserver(prova).observe(sec,{attributes:true,attributeFilter:["class"]});
      });
    });
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",guarda);
  else guarda();
})();
