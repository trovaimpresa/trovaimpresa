/* ============================================================
   I CONTI DELLE FATTURE — SEMPRE CARICATI — 13 dicembre 2026
   ============================================================
   Era la prima metà di js/gest-fatture.js. Il resto delle fatture
   (elenco, modulo, salvataggio, PDF, file per lo SDI) adesso arriva
   al primo uso: lo scarica js/gest-comune.js (pezzo «fatture»).

   Qui resta quello che serve SUBITO ad altri file, anche senza aprire
   Fatture: il Riepilogo (fattConti, fattGia, fattSegno, fattImponibile,
   fattIncassoReddito, fattAccontiLeggi), i preventivi e i documenti
   (fattForfettario, parcImpNome, fattUltimaCassa, fattAziendaPronta),
   il Cestino (FATT_TIPO_LAB), «Manda al cliente» (fattScadenza, fattModo,
   fattIban, fattAnno), lo SDI (fattNumero), la ricerca (fattNum), e le
   variabili che più file leggono e scrivono (fattCache, fattAzienda,
   fattCliCache, fatturaPdfCache, fattVista).

   ⛔ È UN TAGLIO PURO: dentro le funzioni non è cambiato un carattere.
   ⛔ Qui NON si mette niente che chiami le funzioni dell'altra metà:
      all'apertura l'altra metà non c'è ancora.
   ⛔ Le variabili (let/const) stanno SOLO qui: se si ripetono in
      gest-fatture.js, quel file non parte più.
   ============================================================ */
  /* ================= FATTURE =================
     Fino al 2 agosto la fattura non esisteva: erano tre caselle attaccate al
     lavoro (fatt_stato, num_fatt, data_fatt_emessa). Una fattura per lavoro,
     una riga sola, niente IVA, niente acconti, niente nota di credito — e
     senza l'IVA riga per riga il file XML per lo SDI non si poteva nemmeno
     cominciare.

     Ora la fattura è una cosa a se': gest_fatture + gest_fattura_righe, sullo
     stampo dei preventivi, più la tabella ponte gest_fattura_lavori che
     permette di mettere più lavori nella stessa fattura.

     La casella fatt_stato sul lavoro NON è stata cancellata: adesso è
     un riflesso. Quando una fattura passa a emessa o pagata, i lavori che ci
     stanno dentro si aggiornano da soli. Così Lavori, Report, Riepilogo ed
     Esporta continuano a funzionare esattamente come prima.
     ========================================== */

  const FATT_VISTE=[
    {k:"tutte",    lab:"Tutte"},
    {k:"bozze",    lab:"Bozze"},
    {k:"incassare",lab:"Da incassare"},
    {k:"scadute",  lab:"Scadute", err:true},
    {k:"pagate",   lab:"Pagate"}
  ];
  /* le aliquote che usa un'impresa edile: 22 ordinaria, 10 manutenzione e
     ristrutturazione, 4 prima casa, 0 quando l'IVA non si applica */
  const IVA_SCELTE=[22,10,4,0];
  /* Le casse dei tecnici, col codice che lo SDI vuole nel file elettronico.
     TC03 = Cassa Geometri, TC04 = Inarcassa (ingegneri e architetti),
     TC17 = EPPI (periti industriali), TC22 = INPS gestione separata.
     ⚠️ Da far confermare al commercialista la prima volta. */
  /* 12 agosto 2026 (sera) — FATT_CASSE non si usa piu': le cinque combinazioni
     fisse "percentuale + cassa" sono diventate due campi separati (vedi il
     commento lungo qui sotto). La togliamo invece di lasciarla a fare
     confusione: era anche la ragione per cui il 2% spariva. */
  /* ============================================================
     12 agosto 2026 (sera) — LA CASSA: QUALE, E QUANTO

     Prima era UNA tendina sola che teneva insieme due cose diverse: la cassa
     («chi») e la percentuale («quanto»). Cinque combinazioni fisse, e basta.
     Da lì venivano due guai veri:
       - il preventivo offriva il 2%, la tendina della fattura non ce l'aveva,
         e passando in fattura quei soldi sparivano dal documento;
       - se la cassa non era scritta, il file per lo SDI tirava a indovinare e
         metteva TC22 (INPS) su una parcella di un geometra.
     Adesso sono due campi: la cassa la scegli dall'elenco ufficiale, la
     percentuale la scrivi tu — perché il contributo integrativo cambia da
     cassa a cassa e nel tempo, e non è una cosa che il gestionale può
     indovinare al posto tuo. Il primo valore proposto è quello dell'ULTIMA
     fattura che hai fatto: viene dai tuoi dati, non da un'ipotesi mia.

     L'elenco è quello delle specifiche della fattura elettronica (v1.2.2),
     codice per codice.
     ============================================================ */
  const FATT_CASSE_TIPI=[
    ["TC01","TC01 — Cassa forense (avvocati)"],
    ["TC02","TC02 — Cassa dottori commercialisti"],
    ["TC03","TC03 — Cassa Geometri"],
    ["TC04","TC04 — Inarcassa (ingegneri e architetti)"],
    ["TC05","TC05 — Cassa del notariato"],
    ["TC06","TC06 — Cassa ragionieri e periti commerciali"],
    ["TC07","TC07 — ENASARCO (agenti e rappresentanti)"],
    ["TC08","TC08 — ENPACL (consulenti del lavoro)"],
    ["TC09","TC09 — ENPAM (medici)"],
    ["TC10","TC10 — ENPAF (farmacisti)"],
    ["TC11","TC11 — ENPAV (veterinari)"],
    ["TC12","TC12 — ENPAIA (impiegati dell'agricoltura)"],
    ["TC13","TC13 — Fondo spedizionieri e agenzie marittime"],
    ["TC14","TC14 — INPGI (giornalisti)"],
    ["TC15","TC15 — ONAOSI (orfani sanitari)"],
    ["TC16","TC16 — CASAGIT (giornalisti)"],
    ["TC17","TC17 — EPPI (periti industriali)"],
    ["TC18","TC18 — EPAP (pluricategoriale)"],
    ["TC19","TC19 — ENPAB (biologi)"],
    ["TC20","TC20 — ENPAPI (infermieri)"],
    ["TC21","TC21 — ENPAP (psicologi)"],
    ["TC22","TC22 — INPS (gestione separata)"]
  ];
  /* l'ultima cassa e l'ultima percentuale che ha usato davvero: si leggono
     dalle sue fatture, così la prossima è già compilata e non deve ricordarsi
     niente. Se non ne ha ancora fatte, i campi restano vuoti. */
  function fattUltimaCassa(){
    const F=(typeof fattCache!=="undefined"&&fattCache)?fattCache:[];
    const conCassa=F.filter(x=>x&&(+x.cassa_perc||0)>0&&x.cassa_tipo)
      .sort((a,b)=>String(b.data||"").localeCompare(String(a.data||"")));
    if(conCassa.length)return {tipo:conCassa[0].cassa_tipo, perc:+conCassa[0].cassa_perc||0};
    return {tipo:"", perc:0};
  }
  /* 10% è l'aliquota della ristrutturazione: giusta per un'impresa edile,
     sbagliata per uno studio tecnico, che di norma fattura al 22%.
     Prima era 10 per tutti e un geometra emetteva fatture con l'IVA sbagliata
     senza accorgersene (9 agosto 2026). */
  const IVA_DEF_EDILE=10, IVA_DEF_STUDIO=22;
  const ivaDefault=()=>ruoloUtente==='professionista'?IVA_DEF_STUDIO:IVA_DEF_EDILE;
  const FATT_TIPI=[["fattura","Fattura"],["acconto","Fattura di acconto"],["nota_credito","Nota di credito"]];
  const FATT_STATO_LAB={bozza:"Bozza",emessa:"Emessa, da incassare",pagata:"Pagata",annullata:"Annullata"};
  const FATT_TIPO_LAB={fattura:"Fattura",acconto:"Acconto",nota_credito:"Nota di credito"};

  let fattCache=[], fattRighe={}, fattLavori={}, fattCliCache=[], fattLavLiberi=[];
  let fattAzienda=null, fatturaPdfCache={}, fattVista="tutte", fattRigheCount=0;

  /* in regime forfettario non si applica IVA: il gestionale toglie la colonna,
     mette la dicitura di legge sul PDF e propone il bollo da 2 euro */
  /* ===== 17 nov 2026 — UNA FATTURA SI CONTA COL REGIME CHE AVEVA QUANDO E' NATA =====
     Chi passa da ordinario a forfettario (o il contrario) ha fatture vecchie
     ancora aperte. Il conto guardava il regime di OGGI: una fattura emessa con
     l'IVA al 22% diventava senza IVA nella sezione Fatture (1.850) e restava
     con l'IVA nel Riepilogo (2.345), perche' li' i Dati azienda non erano
     ancora letti. Adesso:
       · una fattura COL NUMERO che si ricorda il suo regime usa quello,
         dappertutto (fattBasi) — e uguale fa il database (gest_fattura_conti,
         sql/2026-11-17-fattura-regime-suo.sql);
       · una bozza segue il regime di oggi: verra' emessa oggi;
       · mentre il modulo di una fattura gia' emessa e' APERTO, tutto il modulo
         (colonna IVA, note, conto, salvataggio) lavora col regime di quella
         fattura. Vale solo a modulo aperto: chiuso, torna il regime di oggi. */
  let _fattForfModulo=null, _fattForfDisegno=false;
  function fattForfettario(){
    if(_fattForfModulo!==null){
      /* mentre il modulo si sta disegnando, oppure e' aperto a schermo */
      if(_fattForfDisegno)return _fattForfModulo;
      const e=document.getElementById("fa-cli");
      if(e&&e.offsetParent)return _fattForfModulo;
    }
    return (fattAzienda&&fattAzienda.regime_fiscale)==="RF19";
  }
  /* 27 nov 2026 (giro nuovo, sessione 3) — I DATI AZIENDA PRIMA DEI CONTI.
     Entrando da Lavori (Fatture mai aperta) fattAzienda era ancora vuota:
     «Crea fattura» copiava l'IVA 22% di un preventivo vecchio e il bollo da
     2 € non si metteva, anche in forfettario. Chi decide IVA o bollo chiama
     prima questa. */
  /* 27 nov 2026 (giro nuovo, sessione 7) — LA RIGA DELL'IMPONIBILE NELLA PARCELLA.
     In forfettario «Imponibile IVA» non vuol dire niente (l'IVA non c'e') e
     ripeteva lo stesso numero del netto: la riga non si scrive. Una regola,
     cinque posti (modulo, PDF, lettera d'incarico a schermo e in PDF, pagina
     del cliente): tutti chiedono qui. null = riga da saltare. */
  function parcImpNome(cp,forf){
    if(forf===undefined)forf=fattForfettario();
    if(forf&&!(cp&&cp.iva))return null;
    return (cp&&cp.spese)?"Totale imponibile":"Imponibile IVA";
  }
  window.parcImpNome=parcImpNome;
  async function fattAziendaPronta(){
    if(fattAzienda||!sb||!sbUid)return;
    try{
      const {data,error}=await sb.from("gest_azienda").select("*").eq("user_id",sbUid).maybeSingle();
      if(!error)fattAzienda=data||null;
    }catch(_){}
  }
  function fattForfDi(f){
    return (f&&f.numero&&f.regime_fiscale)?(f.regime_fiscale==="RF19"):fattForfettario();
  }
  /* 19 nov 2026 (studio, voce Fatture) — IL REGIME DA SCRIVERE NEL FILE.
     PDF, controllo e file per lo SDI leggevano «regime della fattura, se no
     quello di oggi», mentre i conti (fattBasi) leggono «regime della fattura
     SOLO se ha il numero». Una bozza salvata in ordinario e riaperta da
     forfettario usciva nel PDF con la colonna IVA 22%, il riepilogo a 0% e
     senza la dicitura del forfettario; nel file per lo SDI righe al 22% e
     riepilogo N2.2: scarto sicuro. Adesso la regola e' UNA, quella dei conti. */
  function fattRegimeDi(f){
    return (f&&f.numero&&f.regime_fiscale)?f.regime_fiscale:(((fattAzienda||{}).regime_fiscale)||"");
  }

  /* i conti della fattura. Sono gli stessi della vista gest_fatture_totali su
     Supabase: qui li rifaccio in locale perché le righe le ho già lette per
     disegnare la scheda, e una lettura in meno è una lettura in meno. */
  /* l'aliquota che comanda: quella su cui sta più imponibile. Serve per
     applicare l'IVA anche alla cassa e alle spese, che non sono righe. */
  function fattAliquotaPrevalente(R){
    const per={};
    (R||[]).forEach(r=>{const a=+r.iva||0;per[a]=(per[a]||0)+(+r.qta||0)*(+r.prezzo||0);});
    const chiavi=Object.keys(per);
    if(!chiavi.length)return 0;
    return +chiavi.sort((a,b)=>per[b]-per[a])[0];
  }
  /* ===== 9 agosto 2026 — I CONTI DELLA FATTURA =====
     Adesso sono ESATTAMENTE quelli della parcella (vedi calcolaParcella):
       compenso  ->  + cassa (sul solo compenso)  ->  + spese
       ->  IVA su tutto  ->  - ritenuta (sul SOLO compenso)
     Prima mancava la cassa (un geometra non poteva fatturare il suo 5%) e la
     ritenuta veniva calcolata su tutto l'imponibile: se metteva in fattura
     bolli e diritti, gli trattenevano il 20% anche su quelli. */
  /* ============================================================
     12 agosto 2026 — LO SCONTO, E I CONTI IN UN POSTO SOLO

     Lo sconto toglieva i soldi dal TOTALE ma non dall'imponibile: l'IVA
     restava calcolata sul prezzo pieno. Su una fattura da 15.000 con 500 di
     sconto voleva dire tre cose, tutte sbagliate:
       - al cliente venivano addebitati 70 euro di IVA che non doveva pagare
       - il PDF diceva "imponibile 15.000" e il foglio Excel 14.500
       - nel file per lo SDI la somma dei riepiloghi (17.100) non tornava con
         il totale del documento (16.600): motivo di scarto

     Adesso lo sconto si toglie dall'IMPONIBILE, ripartito in proporzione fra
     le aliquote, e l'IVA si calcola su quello che il cliente paga davvero.
     Nel file per lo SDI le basi partono gia' scontate, quindi il totale del
     documento e' esattamente la somma dei riepiloghi (piu' il bollo, che si
     dichiara a parte): il conto non puo' piu' non tornare.

     Questa funzione e' l'UNICO posto dove si fa il conto. La usano la scheda,
     il PDF, il file per lo SDI, l'anteprima nel modulo, il Report e l'Excel.
     Se viene voglia di riscrivere la formula da qualche altra parte: e' cosi'
     che erano nati i tre numeri diversi di prima.
     ============================================================ */
  /* ===== 12 agosto 2026 (notte) — LO SCONTO ADESSO STA ANCHE SULLE RIGHE =====
     La mattina del 12 lo sconto era stato tolto dagli imponibili dei riepiloghi
     e, giustamente, era sparito il <ScontoMaggiorazione> di documento. Ma le
     RIGHE del file per lo SDI erano rimaste col prezzo pieno, e nel file non
     c'era piu' niente che spiegasse la differenza:

        <PrezzoTotale>10000.00</PrezzoTotale>            <- la riga
        <ImponibileImporto>9000.00</ImponibileImporto>   <- il riepilogo

     mille euro che non tornano e che nessun campo dichiara. Il commercialista
     apre la fattura e trova un buco.
     Adesso lo sconto si ripartisce riga per riga, in proporzione: ogni riga
     porta il suo <ScontoMaggiorazione> e il PrezzoTotale gia' scontato, e i
     riepiloghi sono la SOMMA di quelle righe, non un conto fatto a parte. Cosi'
     il file torna comunque lo si legga, e il totale del documento non cambia di
     un centesimo rispetto a prima.
     Le quote sono arrotondate al centesimo e l'ultima riga assorbe il resto: la
     somma delle quote fa esattamente lo sconto scritto nel modulo.
     Sul PDF che legge il cliente lo sconto resta dov'era, una riga sola sotto
     il totale: e' piu' chiaro da leggere e i numeri sono gli stessi. */
  function fattBasi(f,R,forf){
    if(forf===undefined)forf=fattForfDi(f);
    const c2=n=>_cent2(n);
    /* arrotondamento al centesimo PER DIFETTO: serve dove un tetto non deve mai
       superare il valore vero (lo sconto di una riga).
       Quell'1e-9 non e' un vezzo: in virgola mobile 0,29 x 100 fa
       28,999999999999996, e Math.floor da solo restituirebbe 28 — cioe' 0,28.
       Succedeva sul 4,6% degli importi a due decimali, e su una fattura
       azzerata dallo sconto si portava via un centesimo: totale 0,01 € invece
       di zero. Un miliardesimo e' mille volte piu' piccolo di un millesimo di
       centesimo: non puo' far salire un tetto sopra il valore vero. */
    const _giu2=n=>_centGiu(n);
    const RR=R||[];
    let compenso=0;
    const linee=RR.map(function(r){
      /* ⛔ 22 agosto 2026 — L'IMPORTO DELLA RIGA SI ARROTONDA SUBITO.
         Stesso difetto trovato sul preventivo: la riga si STAMPA arrotondata
         al centesimo, ma nel totale entrava il numero intero con tutti i
         decimali. 2,5 x 12,345 = 30,8625: sul foglio «30,86», nel totale
         30,8625. Il cliente somma le righe con la calcolatrice e non trova
         lo stesso numero.
         ⚠️ E qui pesa il doppio: `PrezzoTotale` nel file per lo SdI e' a due
         decimali, mentre `ImponibileImporto` del riepilogo nasceva da questa
         somma non arrotondata. Due numeri che devono combaciare, e potevano
         non combaciare. Stessa ragione per cui la cassa, tre righe sotto, si
         arrotonda subito. */
      const imp=_centMult((+r.qta||0),(+r.prezzo||0));
      compenso+=imp;
      return {iva:forf?0:(+r.iva||0), pieno:imp, sconto:0, totale:imp};
    });
    /* la cassa si arrotonda SUBITO al centesimo, non alla fine: nel file per lo
       SDI <ImportoContributoCassa> e' scritto a due decimali, e se qui dentro
       ne portasse cinque il riepilogo non tornerebbe con la somma delle righe
       piu' la cassa dichiarata — un centesimo fuori su 234 fatture su 60.000 */
    const cassa=_centPerc(compenso,(+f.cassa_perc||0));
    /* ===== 13 agosto 2026 — LE DUE SPESE =====
       Fino a ieri c'era una casella sola, "Spese", e finiva nell'imponibile con
       l'IVA della fattura. Il commercialista: le spese anticipate in nome e per
       conto del cliente (bolli, diritti, visure, con la ricevuta intestata a
       lui e zero ricarico) sono ESCLUSE dalla base imponibile — art. 15, comma
       1, n. 3 del DPR 633/72 — e vanno in una riga a IVA 0 con natura N1.
       Su 150 € di spese sono 33 € di IVA in meno.
       Le trasferte, il carburante e i materiali non sono art. 15: quelli hanno
       la loro casella, prendono l'IVA normale ed entrano nella base della
       ritenuta.
         spese     = anticipate art. 15  (fuori IVA, fuori cassa, fuori ritenuta)
         speseIva  = rimborso spese vive (IVA normale, dentro la ritenuta)
       Sulla cassa del rimborso imponibile il commercialista ha confermato:
       il contributo integrativo si calcola SOLO sul compenso professionale, i
       rimborsi di spese vive restano fuori. Cosi' com'e' e' giusto.

       ⚠️ LE FATTURE GIA' EMESSE NON SI TOCCANO. Una fattura accettata dallo SDI
       non si puo' correggere a posteriori: se il gestionale le ricalcolasse,
       non tornerebbe piu' ne' col file mandato all'Agenzia ne' col bonifico del
       cliente. Percio' ogni fattura si porta dietro il regime con cui e' NATA
       (spese_regime), scritto una volta alla creazione e mai piu' toccato.
       Senza quel segno = fattura vecchia = conto di prima, identico. */
    const art15=(f.spese_regime==="art15");
    const spese=+f.spese||0;                     /* anticipate */
    const speseIva=art15?(+f.spese_iva||0):0;    /* rimborso imponibile (solo dal nuovo regime) */
    const aliqPrev=forf?0:fattAliquotaPrevalente(RR);
    const pieno=compenso+cassa+spese+speseIva;
    /* uno sconto piu' grande del lavoro non esiste: si ferma li', se no
       uscirebbero imponibili negativi e il file verrebbe scartato.
       Col regime nuovo lo sconto sta tutto sulle righe del lavoro (e' la
       scelta fatta il 12 agosto: non tocca la cassa), quindi si ferma al
       compenso; con quello vecchio si comporta come si e' sempre comportato. */
    const sconto=Math.min(Math.max(+f.sconto||0,0),art15?compenso:pieno);
    /* Lo sconto si toglie dalle RIGHE, che sono l'unico posto dove si puo'
       dichiarare. Se e' piu' grande di tutte le righe messe insieme (capita
       solo con una parcella fatta di sola cassa e spese) l'avanzo si toglie
       dalla parte cassa+spese, che riga non e'. */
    const scRighe=Math.min(sconto,compenso);
    linee.forEach(function(l){
      /* lo sconto di una riga non puo' essere negativo ne' piu' grande della
         riga: senza questi due paletti uscivano PrezzoTotale negativi (con le
         quantita' a decimali dei computi: 0,448 x 3,13) e righe scontate "al
         contrario", cioe' con il prezzo totale piu' alto di quantita x prezzo */
      /* il tetto e' il pieno arrotondato PER DIFETTO al centesimo: con c2 il
         tetto poteva stare mezzo centesimo SOPRA il valore della riga e il
         prezzo totale usciva a -0,01 (qta 16,95 x 1.699,90 = 28.813,305).
         Per difetto invece lo sconto scritto nel file non supera mai la riga,
         qualunque cosa faccia l'arrotondamento. */
      const q=(compenso>0)?_centMulDiv(scRighe,l.pieno,compenso):0;
      l.sconto=Math.max(0,Math.min(q,_giu2(l.pieno)));
    });
    /* Il resto dell'arrotondamento si mette sulle righe piu' capienti, non
       sempre sull'ultima: sull'ultima, se era piccola, sfondava. Si gira finche'
       c'e' resto e finche' qualcuna ha ancora spazio. */
    let avanzo=c2(scRighe-linee.reduce((s,l)=>c2(s+l.sconto),0));
    if(avanzo){
      const ordine=linee.map((l,i)=>i).sort((a,b)=>linee[b].pieno-linee[a].pieno);
      for(const i of ordine){
        if(!avanzo)break;
        const l=linee[i];
        const nuovo=Math.max(0,Math.min(c2(l.sconto+avanzo),_giu2(l.pieno)));
        avanzo=c2(avanzo-(nuovo-l.sconto));
        l.sconto=nuovo;
      }
    }
    /* quello che non e' entrato nelle righe (sconto piu' grande di tutte le
       righe messe insieme, o righe tutte piene) si toglie dalla parte
       cassa+spese, che riga non e'. Non puo' essere negativo e non puo' essere
       piu' grande di cassa+spese: se no si toglieva da un secchio vuoto e
       usciva un IMPONIBILE NEGATIVO, cioe' una fattura che vale meno di zero. */
    const _dato=linee.reduce((s,l)=>c2(s+l.sconto),0);
    /* Col regime NUOVO scResto non deve esistere: lo sconto tocca solo le
       righe, punto. Se lo si lasciava vivo, i centesimi che il tetto per
       difetto non riesce a distribuire (succede con le quantita' a tre decimali
       dei computi) venivano tolti dal secchio del 22% mentre la riga delle
       spese, che sta nel secchio art. 15, veniva scritta al netto: due
       riepiloghi sbagliati in due direzioni opposte, su tre fatture su quattro.
       Adesso lo sconto DICHIARATO e' quello davvero distribuito sulle righe:
       non puo' valere piu' di quanto e' stato applicato.
       Sulle fatture VECCHIE si comporta come si e' sempre comportato.
       ⚠️ Sulle vecchie resta un caso che non si puo' chiudere: se lo sconto e'
       cosi' grosso da sfondare anche le spese, l'avanzo va a togliere dal
       riepilogo mentre la cassa continua a dichiarare il suo importo pieno nel
       suo blocco. Per sistemarlo bisognerebbe o ridurre un dato fiscale gia'
       dichiarato, o limitare lo sconto al compenso anche sulle vecchie — e
       quello cambierebbe i totali di fatture gia' mandate allo SDI, che e'
       proprio la cosa che non si fa. Riguarda solo fatture nate prima del
       13 agosto 2026 con uno sconto che azzera la parcella. */
    const scResto=art15?0:Math.min(Math.max(0,c2(sconto-_dato)),c2(cassa+spese));
    const scontoVero=art15?_dato:sconto;
    linee.forEach(function(l){ l.totale=c2(l.pieno-l.sconto); });

    /* I riepiloghi non si contano piu' per sola ALIQUOTA ma per aliquota +
       NATURA: da oggi la stessa fattura puo' avere due righe a zero che voglio
       dire cose diverse — le prestazioni di un forfettario (N2.2, "non
       soggetta") e le spese anticipate (N1, "escluse ex art. 15"). Metterle
       nello stesso mucchio sarebbe una dichiarazione falsa. */
    const natLinea=forf?"N2.2":"";
    const basi={};   /* "aliquota|natura" -> {al, nat, imp} */
    const _metti=function(al,nat,imp){
      const k=al+"|"+nat;
      if(!basi[k])basi[k]={al:+al,nat:nat,imp:0};
      basi[k].imp=c2(basi[k].imp+imp);
    };
    linee.forEach(function(l){ _metti(l.iva,natLinea,l.totale); });
    /* cassa e rimborso spese non sono righe ma fanno imponibile: vanno
       sull'aliquota che comanda, quella su cui sta piu' roba */
    if(cassa)   _metti(aliqPrev,natLinea,cassa);
    if(speseIva)_metti(aliqPrev,natLinea,speseIva);
    if(spese)   art15 ? _metti(0,"N1",spese) : _metti(aliqPrev,natLinea,spese);
    if(scResto) _metti(aliqPrev,natLinea,-scResto);

    const righe=Object.keys(basi).map(k=>basi[k])
      .sort((a,b)=>(b.al-a.al)||(a.nat<b.nat?-1:a.nat>b.nat?1:0))
      .map(function(b){
        const imponibile=Math.max(0,c2(b.imp));
        return {aliquota:b.al, natura:b.nat, imponibile:imponibile, imposta:_centPerc(imponibile,b.al)};
      });
    /* i totali sono la somma dei riepiloghi GIA' ARROTONDATI: cosi' il totale
       del documento non puo' discostarsi nemmeno di un centesimo da quello che
       lo SDI ricalcola riga per riga */
    const imponibile=c2(righe.reduce((s,r)=>s+r.imponibile,0));
    const iva=c2(righe.reduce((s,r)=>s+r.imposta,0));
    /* il compenso che RESTA dopo lo sconto: e' la base della ritenuta (vedi
       fattConti). Si somma dalle righe gia' scontate, non si ricalcola a parte. */
    const compensoNetto=c2(linee.reduce((s,l)=>c2(s+l.totale),0));
    return {righe:righe,linee:linee,compenso:compenso,compensoNetto:compensoNetto,
            cassa:cassa,spese:spese,speseIva:speseIva,
            art15:art15,scResto:scResto,aliqPrev:aliqPrev,natLinea:natLinea,
            sconto:scontoVero,pieno:pieno,imponibile:imponibile,iva:iva};
  }
  /* ===== 12 agosto 2026 — LA NOTA DI CREDITO =====
     Una nota di credito e' un documento che TOGLIE soldi: annulla o riduce una
     fattura gia' emessa. Il gestionale la sapeva stampare (TD04 nel file per
     lo SDI) ma poi la SOMMAVA come se fosse un incasso in piu'.
     In pratica: fattura 10.000 + IVA e nota di credito 2.000 + IVA facevano
     dire "Da incassare 14.640 €" invece di 9.760 €. Quasi 4.900 euro di
     differenza con due soli documenti, sul numero che si guarda ogni giorno.

     Il documento in se' resta POSITIVO — sul PDF e nel file per lo SDI gli
     importi di una nota di credito si scrivono positivi, e' il tipo del
     documento a dire che vanno sottratti. Quindi il segno non si tocca nei
     conti del documento: si aggiunge a parte, e lo usano solo i totali.
     Regola semplice: se stai SOMMANDO piu' documenti, usa i valori "firmati".
     Se stai mostrando o stampando UN documento, usa quelli normali. */
  function fattSegno(f){ return (f&&f.tipo==="nota_credito")?-1:1; }
  /* righeDate: serve al Riepilogo, che le sue righe le ha gia' in mano e non
     puo' pescarle da fattRighe (quella cache si riempie solo aprendo la sezione
     Fatture). Prima il Riepilogo si riscriveva la formula del netto per conto
     suo — quarta copia — e in due giorni si e' scollata due volte. */
  function fattConti(f,righeDate){
    /* stesso ordine che usa il file per lo SDI: da quando ogni riga porta il
       suo sconto, "la riga numero 3" deve voler dire la stessa cosa nei due
       posti, se no prezzi e sconti finiscono su righe diverse */
    const R=(righeDate||fattRighe[f.id]||[]).slice().sort((a,b)=>(+a.ordine||0)-(+b.ordine||0));
    const b=fattBasi(f,R);
    const segno=fattSegno(f);
    /* ===== 13 agosto 2026 — LA BASE DELLA RITENUTA =====
       Il commercialista, sulla domanda dello sconto: «la ritenuta va calcolata
       sull'imponibile AL NETTO dello sconto. Applicarla sul lordo originario
       creerebbe un credito d'imposta fittizio per te e un versamento sbagliato
       da parte del cliente.»
       Qui c'era b.compenso, cioe' il lordo. Fino all'11 agosto tornava lo
       stesso, perche' lo sconto non riduceva l'imponibile; dalla mattina del 12
       l'imponibile ha cominciato a scendere e la base della ritenuta e' rimasta
       ferma. Su 10.000 con 2.000 di sconto il file dichiarava 2.000 di ritenuta
       invece di 1.600: 400 € di netto sbagliati, e nessuno dei controlli
       incrociati poteva accorgersene, perche' schermo, PDF, XML, Riepilogo e
       Excel leggevano tutti lo stesso numero sbagliato.
       Dentro ci va anche il rimborso delle spese vive (trasferte, carburante,
       materiali), che e' soggetto a ritenuta. Restano fuori la cassa e le
       spese anticipate art. 15: non sono compenso, sono soldi del cliente.
       ⚠️ Le fatture nate prima del 13 agosto tengono la base di allora: sono
       gia' state mandate allo SDI e il cliente ha gia' versato quella cifra
       all'Erario. Il segno e' lo stesso delle spese, spese_regime. */
    const baseRit=b.art15?((b.compensoNetto||0)+(b.speseIva||0)):b.compenso;
    /* 11 nov 2026 — collaudo 3.6: la ritenuta si chiude al centesimo, come
       la stampano PDF e file per lo SDI. Con 4% e 20% non cambia niente
       (il terzo decimale non e' mai 5); con un'aliquota strana il netto a
       schermo poteva scostarsi di 1 centesimo da «totale meno ritenuta». */
    const ritenuta=_cent2(baseRit*(+f.ritenuta_perc||0)/100);
    /* Due numeri diversi, e mescolarli è un errore che lo SDI vede subito:
       - totale     = quanto vale il documento (imponibile scontato + IVA + bollo)
       - daPagare   = quanto ti bonifica davvero il cliente, tolta la ritenuta
       La ritenuta non è uno sconto: è una parte del tuo compenso che il
       cliente versa allo Stato al posto tuo. Il documento vale lo stesso. */
    const totale=b.imponibile+b.iva+(+f.bollo||0);
    /* 24 nov 2026 — ente pubblico con scissione dei pagamenti (art. 17-ter):
       il documento vale lo stesso, ma l'IVA la versa l'ente all'Erario.
       A te arriva il totale meno l'IVA (e meno la ritenuta). In forfettario
       l'IVA e' zero: non cambia niente. Stessa regola in gest_fattura_conti. */
    const scissione=!!f.scissione&&(+b.iva||0)>0;
    const daPagare=totale-ritenuta-(scissione?b.iva:0);
    return {scissione:scissione,compenso:b.compenso,cassa:b.cassa,spese:b.spese,speseIva:b.speseIva,art15:b.art15,
            aliqPrev:b.aliqPrev,natLinea:b.natLinea,scResto:b.scResto,
            sconto:b.sconto,pieno:b.pieno,righeIva:b.righe,linee:b.linee,
            imponibile:b.imponibile,iva:b.iva,ritenuta:ritenuta,totale:totale,daPagare:daPagare,
            /* per i TOTALI: la nota di credito entra col meno */
            segno:segno, totaleFirmato:totale*segno, daPagareFirmato:daPagare*segno,
            imponibileFirmato:b.imponibile*segno};
  }
  /* ===== 9 agosto 2026 — l'imponibile di una fattura, in UN POSTO SOLO =====
     Report ed Excel lo ricalcolavano sommando solo qta*prezzo: senza la cassa
     previdenziale e senza le spese, quindi per uno studio con la cassa al 5%
     ogni numero usciva più basso del vero.
     12 agosto 2026: adesso chiama fattBasi, la stessa che usano scheda, PDF e
     file per lo SDI, quindi lo sconto e gli arrotondamenti sono identici
     ovunque. IVA esclusa: l'IVA non è tua. */
  function fattImponibile(f,righeDellaFattura){
    /* col segno: questa funzione la chiamano solo Riepilogo, Report ed Excel,
       che SOMMANO piu' fatture. Una nota di credito deve abbassare il totale,
       e nel foglio Excel deve comparire col meno, com'e' giusto che sia. */
    return fattBasi(f,righeDellaFattura||[]).imponibile*fattSegno(f);
  }
  /* ===== 25 nov 2026 — IL CONTRIBUTO CASSA NON È UN INCASSO TUO =====
     Il contributo integrativo di una cassa privata (CIPAG, Inarcassa…) il
     cliente lo paga e tu lo giri alla cassa: non è reddito e nel forfettario
     non conta per la soglia. La rivalsa INPS 4% (TC22, Gestione Separata)
     invece è compenso. Quindi l'«Incassato» di Report, Assistente e Tasse
     è l'imponibile MENO la cassa, salvo TC22. (Verificato con Alex il 25 nov,
     fonti in CLAUDE.md.) */
  function fattCassaFuori(f){ const t=String((f&&f.cassa_tipo)||"").trim().toUpperCase(); return t!=="TC22"; }
  function fattIncassoReddito(f,righeDellaFattura){
    const b=fattBasi(f,righeDellaFattura||[]);
    let v=+b.imponibile||0;
    if(fattCassaFuori(f))v-=(+b.cassa||0);
    /* 26 nov 2026 — anche le spese anticipate art. 15 (diritti, bolli, visure
       pagati per il cliente) non sono tue: escono dall'incassato. Sì di Alex. */
    if(b.art15)v-=(+b.spese||0);
    return v*fattSegno(f);
  }
  function fattNumero(f){
    return fattNum(f);
  }
  /* 13 nov 2026 (lista «MANCA», n. 1) — la scadenza, il modo di pagamento e
     l'IBAN stanno SULLA fattura. Una fattura di prima non li ha: vale la
     regola di sempre (data + i giorni dei Dati azienda, bonifico se c'e'
     l'IBAN). ⛔ Chi vuole sapere «entro quando» chiama fattScadenza, e basta. */
  const FATT_MODI=[["bonifico","Bonifico","MP05"],["contanti","Contanti","MP01"],["assegno","Assegno","MP02"],
                   ["carta","Carta / POS","MP08"],["riba","Ri.Ba. (ricevuta bancaria)","MP12"]];
  function fattScadenza(f,gg){ return f.scadenza||(f.data?_giorniDopo(f.data,gg):""); }
  function fattModo(f){
    const az=fattAzienda||{};
    const m=f.modo_pagamento||((f.iban||az.iban)?"bonifico":"");
    return FATT_MODI.find(x=>x[0]===m)||null;
  }
  function fattIban(f){ return String(f.iban||(fattAzienda||{}).iban||"").trim(); }
  /* ===== 17 nov 2026 — GLI ACCONTI GIA' RICEVUTI SI VEDONO IN FATTURE =====
     L'acconto su una fattura si segna dal 13 nov con una «Ricevuta di
     pagamento» legata alla fattura (gest_ricevute_pagamento.fattura_id). Ma
     qui non lo sapeva nessuno: «Da incassare» contava la fattura intera, e
     la carta non diceva quanto restava. Adesso si legge UNA volta, qui, e lo
     usano l'elenco, i riquadri, il Riepilogo e «Manda al cliente».
     Niente tabella nuova e niente formula nuova: resto = fattConti − ricevute. */
  let fattAcconti={};
  async function fattAccontiLeggi(){
    const m={};
    if(!sb||!sbUid)return m;
    const {data,error}=await sb.from("gest_ricevute_pagamento").select("fattura_id,importo,data")
      .eq("user_id",sbUid).not("fattura_id","is",null);
    if(error)throw error;
    (data||[]).forEach(r=>{
      const k=String(r.fattura_id); const x=(m[k]=m[k]||{tot:0,righe:[]});
      x.tot=_cent2(x.tot+(+r.importo||0)); x.righe.push({data:r.data,importo:+r.importo||0});
    });
    return m;
  }
  /* quanto e' gia' entrato su questa fattura (mai piu' del suo netto) */
  function fattGia(f,c,mappa){
    if(!f||fattSegno(f)<0)return 0;
    const a=(mappa||fattAcconti)[String(f.id)];
    return a?Math.min(a.tot,Math.max(0,+c.daPagare||0)):0;
  }

  /* ============================================================
     L'ANNO CHE MANCAVA — 18 agosto 2026

     Su una fattura senza la colonna `anno` (le bozze vecchie, nate prima
     che quella colonna esistesse) usciva «Fattura n. 12/undefined» —
     addosso al documento, nel titolo della finestra, nel messaggio di
     conferma e nella causale del PDF. Cinque posti, tutti con lo stesso
     `f.numero+"/"+f.anno`.

     L'anno pero' c'e' sempre: sta dentro la DATA. Quindi si legge da li'
     quando la colonna e' vuota, e «undefined» non si vede piu' da
     nessuna parte.
     ⚠️ Non si tira a indovinare con l'anno di oggi: una fattura del 2025
        riaperta nel 2026 diventerebbe «12/2026», cioe' un numero che non
        e' mai esistito. Se non c'e' ne' anno ne' data, si scrive «—».
     ============================================================ */
  function fattAnno(f){
    f=f||{};
    if(f.anno) return String(f.anno);
    const d=String(f.data||"");
    return /^\d{4}/.test(d) ? d.slice(0,4) : "—";
  }
  /* «n. 12/2026», oppure «bozza senza numero» */
  function fattNum(f){
    f=f||{};
    return f.numero ? ("n. "+f.numero+"/"+fattAnno(f)) : "bozza senza numero";
  }
