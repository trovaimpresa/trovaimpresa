// [SPOSTATO] gest-preventivi.js: era dentro gest-core.js, righe 9229-10132, spostato identico.
  /* 24 nov 2026 (studio, voce Richieste dal sito): allo studio i segnaposto della parcella
     parlano di prestazioni, non di tramezzi e bagni. */
  const _pvStudio=()=>typeof ruoloUtente!=="undefined"&&ruoloUtente==="professionista";
  /* ============================================================
     16 agosto 2026 — LE NOTE DEL PREVENTIVO, UNA PER RIGA
     Prima era una casella sola con dentro tutto: per togliere una
     condizione bisognava cercarla in mezzo al testo e cancellarla a mano,
     stando attenti a non portarsi via la riga di sopra.
     Adesso ogni nota ha la sua riga, con la × per buttarla via e il «+»
     per aggiungerne una.
     NON cambia niente nel database: sulla colonna «note» si continua a
     scrivere il solito testo, con un a capo fra una nota e l'altra. Cosi'
     i preventivi gia' fatti si riaprono senza perdere niente e il PDF
     resta identico.
     ============================================================ */
  function prevNotaRigaHtml(txt){
    return '<div class="nota-riga" data-nota>'
      +'<textarea class="nt-txt" rows="2" placeholder="Es. Prezzi validi 30 giorni">'+esc(txt||"")+'</textarea>'
      +'<button type="button" class="rdel" data-action="prev-nota-del" title="Togli questa nota">&times;</button></div>';
  }
  function prevNoteRighe(note){
    const righe=String(note||"").split("\n").map(function(x){return x.trim();}).filter(Boolean);
    if(!righe.length)return prevNotaRigaHtml("");
    return righe.map(prevNotaRigaHtml).join("");
  }
  function prevNoteLette(){
    const out=[];
    $$("#pv-note-lista [data-nota] .nt-txt").forEach(function(t){
      const v=(t.value||"").trim(); if(v)out.push(v);
    });
    return out.length?out.join("\n"):null;
  }
  /* ============================================================
     19 agosto 2026 — I CAPITOLI DENTRO IL PREVENTIVO
     ============================================================
     Un computo si legge per capitoli: «1 Demolizioni», «2 Opere murarie», e
     dentro ognuno le sue lavorazioni. Il preventivo che ne nasceva era un
     elenco piatto: gli 87 righi di un computo vero arrivavano al cliente
     tutti attaccati, senza un titolo che dicesse dove finisce una parte e
     dove comincia l'altra.

     Una RIGA DI CAPITOLO è una riga di preventivo come le altre, con
     sezione = true. Regola che non si tocca: una riga di capitolo ha
     SEMPRE qta 0 e prezzo 0.

     Non è pignoleria, è la rete di sicurezza. In sette posti diversi il
     totale del preventivo si fa con impRiga(r.qta,r.prezzo) — il ||1
     serve alle righe scritte a mano, dove quantità vuota vuol dire "una".
     Con qta 0 e prezzo 0 quel conto fa 1 × 0 = 0: anche il punto del
     gestionale che non sa niente dei capitoli somma zero e non sbaglia
     un centesimo. Se un domani una riga di capitolo nascesse con un
     prezzo dentro, quel prezzo finirebbe nel totale che firma il cliente.

     LA COLONNA POTREBBE NON ESSERCI: chi non ha ancora eseguito
     sql/gest-preventivo-sezioni.sql non deve ritrovarsi il preventivo
     rotto. _scriviRighePrev riprova senza i capitoli e lo dice. */
  function _rigaSezione(r){ return !!(r&&r.sezione); }
  /* la colonna «sezione» manca: PostgREST risponde 42703 (undefined column) */
  function _eSezioneMancante(e){
    if(!e)return false;
    const t=(String(e.message||"")+" "+String(e.code||"")+" "+String(e.details||"")).toLowerCase();
    /* ⛔ 4 settembre 2026 — un 23502 («null value in column sezione») NON e'
       la colonna che manca: e' una riga scritta senza la chiave (il difetto
       del ribasso). Se il ripiego lo inghiotte, i capitoli spariscono in
       silenzio e la colpa va a una migrazione gia' fatta. Si lascia uscire
       l'errore vero. */
    if(t.indexOf("23502")>=0 || t.indexOf("null value")>=0) return false;
    return t.indexOf("sezione")>=0 || t.indexOf("42703")>=0;
  }
  /* ⚠️⚠️ 19 agosto 2026 — LE CHIAVI DEVONO COMBACIARE. Difetto vero, visto
     sul sito con Alessio davanti: il computo aveva il suo capitolo, il
     preventivo nasceva senza, e il banco era VERDE.

     Il perché sta dentro supabase-js. Quando gli si passa un ELENCO di
     righe, lui mette in fondo all'indirizzo ?columns=<unione di TUTTE le
     chiavi che trova> (PostgrestQueryBuilder.insert). PostgREST poi scrive
     OGNI riga con quell'elenco di colonne, e le righe a cui una chiave
     manca se la prendono a NULL: il DEFAULT della colonna NON entra in
     gioco. Su «sezione boolean NOT NULL default false» quel NULL fa saltare
     tutta la scrittura con il 23502 — e il messaggio del 23502 nomina
     «sezione», quindi finiva dritto nel ripiego qui sotto, che toglie i
     capitoli e li dà per persi. Risultato: 88 righe, zero titoli, e un
     avviso che diceva «manca l'aggiornamento del database» mentre la
     colonna c'era eccome.

     LA REGOLA, in una riga: chi scrive righe di preventivo mette «sezione»
     su TUTTE, mai su alcune sì e altre no.

     Il banco adesso lo prova: il finto Supabase rifiuta le righe con le
     chiavi diverse esattamente come quello vero.

     Scrive le voci di un preventivo. Torna {error, persi}: «persi» sono i
     capitoli lasciati fuori perché la colonna non c'è ancora — le
     lavorazioni si salvano lo stesso, che è la cosa che conta. */
  /* 13 nov 2026 — la colonna «unita» manca (42703 che la nomina) */
  function _eUnitaMancante(e){
    if(!e)return false;
    const t=(String(e.message||"")+" "+String(e.code||"")+" "+String(e.details||"")).toLowerCase();
    if(t.indexOf("23502")>=0)return false;
    return t.indexOf("unita")>=0;
  }
  let _prevUnitaPersa=false;
  async function _scriviRighePrev(righe){
    /* ⛔ «unita» su TUTTE le righe (stessa regola di «sezione»: le chiavi
       devono combaciare). E se la colonna non c'e' ancora, si salva senza:
       le voci non si perdono, si perde solo la parola accanto alla quantita'. */
    righe=(righe||[]).map(r=>Object.assign({},r,{unita:(r.unita!=null&&String(r.unita).trim())?prevUnita(r.unita):null}));
    _prevUnitaPersa=false;
    {
      const r0=await sb.from("gest_preventivo_righe").insert(righe);
      if(!r0.error)return {error:null,persi:0};
      if(_eUnitaMancante(r0.error)){
        _prevUnitaPersa=righe.some(r=>r.unita);
        righe=righe.map(r=>{const x=Object.assign({},r);delete x.unita;return x;});
      }else if(!_eSezioneMancante(r0.error))return {error:r0.error,persi:0};
    }
    if(!righe||!righe.length)return {error:null,persi:0};
    const {error}=await sb.from("gest_preventivo_righe").insert(righe);
    if(!error)return {error:null,persi:0};
    if(!_eSezioneMancante(error))return {error:error,persi:0};
    const senza=righe.filter(r=>!_rigaSezione(r))
                     .map(r=>{const x=Object.assign({},r);delete x.sezione;return x;});
    if(!senza.length)return {error:error,persi:0};
    const r2=await sb.from("gest_preventivo_righe").insert(senza);
    return {error:r2.error, persi:r2.error?0:(righe.length-senza.length)};
  }
  const AVVISO_SEZIONI="I capitoli non sono stati salvati: manca l'aggiornamento del database "
    +"(esegui sql/gest-preventivo-sezioni.sql su Supabase). Le lavorazioni ci sono tutte.";

  /* ===== 13 nov 2026 (lista «MANCA», n. 3) — L'UNITA' DI MISURA E IL TOTALE DI RIGA =====
     Una voce diceva «85,5 · 32,40» e basta: 85,5 che cosa? E quanto fa la
     riga si leggeva solo sul PDF. Adesso ogni voce ha la sua unita' (la
     STESSA tendina del computo: m, m², m³, kg, cad, ora…) e a destra il suo
     totale, che cambia mentre scrivi.
     ⛔ Il totale di riga NON e' un conto nuovo: e' impRiga(), quello di sempre.
     ⛔ L'unita' non entra in nessun conto: e' una parola accanto alla quantita'.
     Colonna: gest_preventivo_righe.unita (sql/2026-11-13-preventivo-unita.sql).
     Se la colonna non c'e' ancora, _scriviRighePrev salva senza e lo dice. */
  const PREV_UNITA=(typeof UNITA!=="undefined")?UNITA:["m","m²","m³","kg","q","t","cad","n.","corpo","ora","giorno","l"];
  /* porta un'unita' scritta in qualunque modo («mq», «M2», «ore») a quella
     della tendina; una che non conosce resta com'e' (al massimo 12 lettere) */
  function prevUnita(u){
    const s=String(u==null?"":u).trim(); if(!s)return "";
    if(PREV_UNITA.indexOf(s)>=0)return s;
    const piatta=x=>(typeof _uniPiatta==="function")?_uniPiatta(x):String(x).toLowerCase().replace(/\s+/g,"");
    const k=piatta(s);
    if(k==="ore"||k==="h")return "ora";
    if(k==="giorni"||k==="gg"||k==="giornata"||k==="giornate")return "giorno";
    if(k==="acorpo"||k==="ac")return "corpo";
    for(let i=0;i<PREV_UNITA.length;i++){ if(piatta(PREV_UNITA[i])===k)return PREV_UNITA[i]; }
    return s.slice(0,12);
  }
  /* come si legge accanto alla quantita': «85,5 m²», «1 a corpo» */
  function prevUnitaTesto(u){ const s=prevUnita(u); return s==="corpo"?"a corpo":s; }
  /* la quantita' con la sua unita', per chi la scrive a schermo */
  function prevQtaTesto(r){ const u=prevUnitaTesto(r&&r.unita); return _numTesto(+(r&&r.qta)||1)+(u?" "+u:""); }
  /* e per il foglio stampato: «mq» e «mc», come nel computo (_umPdf) */
  function prevUnitaPdf(u){ const s=prevUnitaTesto(u); return (s&&typeof _umPdf==="function")?_umPdf(s):s; }
  function prevUnitaOpts(u){
    const s=prevUnita(u);
    return '<option value="">unità</option>'
      +PREV_UNITA.map(x=>'<option value="'+esc(x)+'"'+(x===s?" selected":"")+'>'+esc(x==="corpo"?"a corpo":x)+'</option>').join("")
      +((s&&PREV_UNITA.indexOf(s)<0)?'<option value="'+esc(s)+'" selected>'+esc(s)+'</option>':"");
  }
  function prevRigaTotTesto(d){
    const pz=d.querySelector(".pr-prezzo");
    if(!pz||!String(pz.value||"").trim())return "";
    return "= "+eur2(impRiga(_numRiga(d,".pr-qta",1),_numRiga(d,".pr-prezzo",0)));
  }
  /* ============================================================
     18 nov 2026 — «€ PRENDI DAL PREZZARIO» DENTRO IL PREVENTIVO
     ============================================================
     Chiesto da Alessio dopo il collaudo del Prezzario (foto approvata):
     prima una voce del prezzario arrivava nel preventivo SOLO passando dal
     computo. Adesso si cerca qui e si tocca. Stessa ricerca del computo
     (_ppFiltra in memoria + _ppCercaDb con tutte le parole, js/gest-computo.js).
     Il prezzo entra come una FOTO: se domani lo cambi nel prezzario, il
     preventivo non cambia. */
  let prevPzCache=[], prevPzTimer=null, prevPzGiro=0;
  function prevPzApri(){
    const box=$("#prev-pz");if(!box)return;
    const vedi=(box.style.display==="none");
    box.style.display=vedi?"":"none";
    const c=$("#prev-pz-cerca");
    if(vedi&&c){
      if(!c._agganciato){c._agganciato=true;c.oninput=function(){clearTimeout(prevPzTimer);prevPzTimer=setTimeout(prevPzCerca,350);};}
      c.focus();prevPzCerca();
    }
  }
  async function prevPzCerca(){
    const box=$("#prev-pz-lista");if(!box)return;
    const giro=++prevPzGiro;
    if(!ppTutte.length){ const e=await ppCarica(); if(e){box.innerHTML='<p class="fatt-empty">Non riesco a leggere il prezzario.</p>';return;} }
    const q=String(($("#prev-pz-cerca")&&$("#prev-pz-cerca").value)||"").trim();
    let L=_ppFiltra(ppTutte,q);
    /* ⛔ 24 nov 2026 (collaudo del Prezzario dello studio): cercando «APE»,
       «CILA» o «rilievo» uscivano 8 voci della Tariffa del Lazio e gli onorari
       del geometra NO (le 8 piu' usate erano tutte della tariffa). Adesso le
       voci TUE si cercano sempre a parte e stanno in cima; poi la parola
       intera; poi il resto. Vale per tutte le facce: il prezzo tuo prima. */
    const mie=await _ppCercaMiei(q,q?40:20);
    if(q&&ppTetto){
      const db=await _ppCercaDb(q,null,40);
      L=_ppUnisci(L,db);
    }
    if(giro!==prevPzGiro)return;   /* nel frattempo ha scritto altro */
    L=_ppMieiPrima(_ppUnisci(mie,L),q);
    prevPzCache=L.slice(0,8);
    if(!ppTutte.length){box.innerHTML='<p class="fatt-empty">Il prezzario è vuoto: le voci le scrivi nella voce Prezzario del menu.</p>';return;}
    if(!prevPzCache.length){box.innerHTML='<p class="fatt-empty">Nessuna voce con questa parola.</p>';return;}
    box.innerHTML=prevPzCache.map(x=>
      '<div class="spesa-row" data-action="prev-pz-usa" data-id="'+esc(String(x.id))+'" style="cursor:pointer;align-items:flex-start">'
      /* 24 nov 2026: .ti-orig = testo del prezzario, il traduttore dello studio
         non lo tocca («Rilievo in cantiere» diventava «Rilievo in pratica») */
      +'<span><span class="ti-orig">'+(x.codice?'<b>'+esc(x.codice)+'</b> · ':'')+esc(x.descrizione||"(senza descrizione)")+'</span>'
      +'<small class="sp-forn">'+eur2(x.prezzo_unitario)+(x.unita?(prevUnita(x.unita)==="corpo"?" ":" / ")+esc(prevUnitaTesto(x.unita)):"")
      +((+x.usata_volte)?(" · usata "+(+x.usata_volte)+((+x.usata_volte===1)?" volta":" volte")):"")
      +(x.fonte?(" · "+(x.fonte==="mio"?"prezzo tuo":esc(x.fonte))):"")
      +'</small></span><b></b></div>').join("")
      /* 24 nov 2026: senza parola diceva «Ne ho trovate 500» (le voci in
         memoria) su un prezzario da 12.764: un numero falso. Senza parola non
         si conta; con la tariffa grande si dice «più di». */
      +((L.length>prevPzCache.length)?'<div class="sh-nota">'
        +(q?('Ne ho trovate '+((ppTetto&&L.length>=40)?'più di '+L.length:L.length)+': qui sopra prima i prezzi tuoi, poi quelli che usi di più. Scrivi una parola in più per restringere.')
           :'Qui sopra prima i prezzi tuoi, poi quelli che usi di più. Scrivi una parola per cercare.')
        +'</div>':'');
  }
  function prevPzUsa(id){
    const x=prevPzCache.find(v=>String(v.id)===String(id));if(!x)return;
    const righe=$("#prev-righe");if(!righe)return;
    const nuova={descrizione:x.descrizione||"",qta:1,unita:x.unita||"",prezzo:+x.prezzo_unitario||0};
    /* se l'ultima riga e' ancora vuota (il preventivo nuovo ne ha una) si
       riempie quella, invece di lasciare una riga vuota sopra */
    const tutte=righe.querySelectorAll(".prev-riga:not(.prev-riga-cap)");
    const ult=tutte.length?tutte[tutte.length-1]:null;
    const vuota=ult&&!String((ult.querySelector(".pr-desc")||{}).value||"").trim()&&!String((ult.querySelector(".pr-prezzo")||{}).value||"").trim();
    let d;
    if(vuota){ ult.insertAdjacentHTML("afterend",prevRigaHtml(nuova)); d=ult.nextElementSibling; ult.remove(); }
    else{ righe.insertAdjacentHTML("beforeend",prevRigaHtml(nuova)); d=righe.lastElementChild; }
    try{ prevTotaleLive(); }catch(e){}
    sb.from("gest_prezzi_propri").update({usata_volte:(+x.usata_volte||0)+1}).eq("id",x.id).eq("user_id",sbUid).then(function(){},function(){});
    x.usata_volte=(+x.usata_volte||0)+1;
    const q=d&&d.querySelector(".pr-qta"); if(q){q.focus();try{q.select();}catch(e){}}
    toast("Voce presa dal prezzario ✔ Scrivi la quantità");
  }
  function prevRigaHtml(r){
    r=r||{};prevRigheCount++;
    /* la riga di capitolo si scrive e si cancella come tutte le altre: una
       casella sola, larga, e la × dove sta sempre. Non ha né quantità né
       prezzo, e quello che non c'è non si può sbagliare. */
    if(_rigaSezione(r)){
      return `<div class="prev-riga prev-riga-cap" data-riga data-sezione>
      <input class="pr-desc" placeholder="${_pvStudio()?"Es. Progettazione":"Es. Opere murarie"}" value="${esc(r.descrizione||"")}">
      <button type="button" class="rdel" data-action="prev-riga-del">×</button></div>`;
    }
    return `<div class="prev-riga" data-riga>
      <textarea class="pr-desc" rows="1" data-no-dettato placeholder="${_pvStudio()?"Es. Redazione APE con sopralluogo":"Es. Demolizione tramezzo"}">${esc(r.descrizione||"")}</textarea>
      <input class="pr-qta" type="text" inputmode="decimal" placeholder="Es. 12" aria-label="Quantità" value="${_numTesto(r.qta!=null?r.qta:1)}">
      <select class="pr-um" aria-label="Unità di misura">${prevUnitaOpts(r.unita)}</select>
      <input class="pr-prezzo" type="text" inputmode="decimal" placeholder="Prezzo" aria-label="Prezzo di una unità" value="${_prezzoCasella(r.prezzo)}" data-euro>
      <div class="pr-tot" aria-label="Totale della voce">${(r.prezzo==null||r.prezzo==="")?"":"= "+eur2(impRiga(r.qta!=null?r.qta:1,r.prezzo))}</div>
      <button type="button" class="rdel" data-action="prev-riga-del" aria-label="Togli questa voce">×</button></div>`;
  }
  /* ============================================================
     ⛔ 22 agosto 2026 — IL TOTALE E' LA SOMMA DI QUELLO CHE SI STAMPA
     ============================================================
     Segnalato da Alessio: su un preventivo vero il totale in fondo non era
     la somma delle righe stampate — ballavano tre centesimi, e poi la
     fattura non tornava.

     Il motivo: ogni riga si STAMPA arrotondata al centesimo, ma nel totale
     entrava il numero intero, con tutti i decimali.
     Esempio: 2,5 x 12,345 = 30,8625. Sul foglio si legge «30,86», nel totale
     entrava 30,8625. Con dieci righe cosi' il cliente somma con la
     calcolatrice e non trova lo stesso numero.

     ⛔ La regola: l'importo di una riga si arrotonda PRIMA di sommarlo. E'
     la stessa cosa gia' fatta il 20 agosto sul computo («l'importo si fa con
     LO STESSO prezzo di sopra, non con un altro»).

     ⚠️ E STA IN UN POSTO SOLO. Prima quel conto era scritto a mano in
     QUATTORDICI punti: l'elenco, il Riepilogo, il modulo, il PDF, la
     parcella, l'IVA, il verbale, l'esportazione. Quattordici occasioni per
     dimenticarsene una. Adesso chi somma chiede a `impRiga()`.

     ⚠️ `qta` vuota vale 1 (una voce «a corpo» non ha una quantita'), e il
     prezzo vuoto vale 0: erano gia' cosi', non si cambia. */
  function impRiga(qta,prezzo){
    return _centMult((+qta||1),(+prezzo||0));
  }
  /* 7 nov 2026 — COLLAUDO DELLA SEMPLICITA': L'IVA DEL PREVENTIVO IN UN POSTO SOLO.
     Prima la stessa formula (IVA arrotondata al centesimo, poi sommata) era
     scritta a mano in SEI punti: modulo, elenco, PDF, Invia al cliente e due
     volte nella conferma d'ordine. Davano gia' lo stesso numero (provato su
     12 preventivi veri e 7 casi a mano), ma bastava cambiarne uno.
     ⛔ Solo per impresa e artigiano: lo studio ha calcolaParcella().
     iva_perc vuota = «non indicata»: totale = imponibile, come sempre. */
  /* 10 nov 2026 — LO SCONTO DEL PREVENTIVO (chiesto da Spazio Giardino).
     Il terzo numero e' lo sconto in euro, gia' calcolato da prevSconto():
     si toglie dalla somma delle voci PRIMA dell'IVA, come nella fattura.
     Chi non passa lo sconto (o passa 0) ha i conti identici a prima.
     `voci` = somma delle voci, `imponibile` = voci meno sconto. */
  function prevContiImpresa(somma,ivaPerc,sconto){
    const sc=+sconto||0;
    const imponibile=sc?_cent2(somma-sc):somma;
    const conIva=!(ivaPerc==null||ivaPerc==="");
    const perc=conIva?(+ivaPerc||0):0;
    const iva=conIva?_centPerc(imponibile,perc):0;
    return {voci:somma,sconto:sc,imponibile:imponibile,conIva:conIva,perc:perc,iva:iva,
            totale:conIva?_cent2(imponibile+iva):imponibile};
  }
  /* Lo sconto in EURO di un preventivo, dalla somma delle voci.
     ⛔ La stessa regola sta nella vista gest_preventivi_totali
        (sql/2026-11-10-sconto-preventivi-e-ricevute.sql): se cambi qui,
        cambia anche li'.
     · sconto_perc > 0 → la percentuale, arrotondata al centesimo
     · altrimenti      → gli euro fissi di «sconto»
     · mai sotto zero e mai piu' grande delle voci (un preventivo negativo
       non esiste). Lo studio (parcella) non ha lo sconto. */
  function prevSconto(somma,p){
    p=p||{};
    if(typeof ruoloUtente!=="undefined"&&ruoloUtente==='professionista')return 0;
    const perc=+p.sconto_perc||0;
    let s=perc>0?_centPerc(somma,perc):_cent2(+p.sconto||0);
    if(!(s>0))return 0;
    if(s>somma)s=somma;
    return s;
  }
  /* come si scrive lo sconto sul foglio: «Sconto 10%» o «Sconto» */
  function prevScontoEtichetta(p){
    const perc=+(p&&p.sconto_perc)||0;
    return perc>0?"Sconto "+_pct(perc)+"%":"Sconto";
  }
  /* 19 nov 2026 — L'ACCONTO DEL PREVENTIVO (chiesto da Spazio Giardino).
     Si calcola sul TOTALE per il cliente (dopo sconto e IVA): e' quello che
     il cliente paga alla firma. acconto_perc > 0 vince, se no gli euro di
     «acconto». Mai sotto zero, mai piu' del totale. Lo studio no (parcella).
     Non cambia NESSUN totale: aggiunge solo due righe sotto il totale. */
  function prevAcconto(totale,p){
    p=p||{};
    if(typeof ruoloUtente!=="undefined"&&ruoloUtente==='professionista')return 0;
    const perc=+p.acconto_perc||0;
    let a=perc>0?_centPerc(totale,perc):_cent2(+p.acconto||0);
    if(!(a>0))return 0;
    if(a>totale)a=totale;
    return a;
  }
  function prevAccontoEtichetta(p){
    const perc=+(p&&p.acconto_perc)||0;
    return perc>0?"Acconto alla firma ("+_pct(perc)+"%)":"Acconto alla firma";
  }
  /* le due righe sotto il totale, o nessuna: [[etichetta,euro],[«Saldo a fine lavori»,euro]] */
  function prevAccontoRighe(totale,p){
    const a=prevAcconto(totale,p); if(!a)return [];
    return [[prevAccontoEtichetta(p),a],["Saldo a fine lavori",_cent2(totale-a)]];
  }
  function prevHaAcconto(p){ return !!p&&((+p.acconto_perc||0)>0||(+p.acconto||0)>0); }
  /* la somma delle voci, saltando i capitoli: per chi ha le righe in mano */
  function prevSommaVoci(righe){
    let t=0;(righe||[]).forEach(function(r){ if(!_rigaSezione(r))t+=impRiga(r.qta,r.prezzo); });
    return t;
  }
  /* il totale da mostrare in un elenco: voci meno sconto, piu' IVA se c'e' */
  function prevTotaleCliente(somma,p){
    return prevContiImpresa(somma,p&&p.iva_perc,prevSconto(somma,p)).totale;
  }

  function prevTotaleLive(){
    /* le righe di capitolo si saltano apposta. Senza il salto il conto
       tornerebbe comunque (non hanno .pr-qta né .pr-prezzo, quindi 1 × 0),
       ma è meglio che qui si legga la regola invece di fidarsi di un caso. */
    let t=0;$$("#prev-righe [data-riga]").forEach(d=>{
      if(d.hasAttribute("data-sezione"))return;
      /* 13 nov 2026 — il totale della riga, accanto alla riga (stesso impRiga) */
      const tr=d.querySelector(".pr-tot"); if(tr)tr.textContent=prevRigaTotTesto(d);
      t+=impRiga(_numRiga(d,".pr-qta",1),_numRiga(d,".pr-prezzo",0));});
    const el=$("#prev-somma");if(el)el.textContent="Totale: "+eur2(t);
    return t;
  }
  /* ===== 6 agosto 2026 — LA PARCELLA (solo studi professionali) =====
     Il preventivo di un'impresa è la somma delle voci e basta. La parcella no:
       compenso  ->  + cassa (sul compenso)  ->  IVA su (compenso+cassa+spese)
       ->  - ritenuta 20% (SOLO sul compenso)  =  da incassare
     La cassa è il "contributo integrativo": 4% Inarcassa (architetti e ingegneri),
     5% Cassa Geometri e Periti. La ritenuta si applica SOLO se il cliente è
     sostituto d'imposta (azienda, professionista, condominio): con un privato no.
     Le spese (bolli, diritti) entrano nell'IVA ma NON nella base della ritenuta.
     Colonne DB: sql/gest-parcella-professionisti.sql
     Riferimento del calcolo: Fiscozen, "Calcolo fattura con cassa professionale". */
  function calcolaParcella(compenso, cassaPerc, ivaPerc, conRitenuta, ritPerc, spese){
    compenso=+compenso||0; spese=+spese||0;
    cassaPerc=+cassaPerc||0; ivaPerc=+ivaPerc||0; ritPerc=+ritPerc||0;
    /* ===== 16 agosto 2026 — IL PREVENTIVO E LA FATTURA DICEVANO DUE NUMERI =====
       Su una parcella su quattro (26,78% misurato su 200.000 casi) il totale
       del preventivo e quello della fattura nata da lui differivano di uno o
       due centesimi. Il cliente firma 12.757,18 e riceve una fattura da
       12.757,19: sembra una sciocchezza, ma e' il numero su cui si discute.

       La causa: la FATTURA arrotonda al centesimo mano a mano (glielo impone
       il file per lo SDI, dove ogni voce e' scritta a due decimali), il
       preventivo arrotondava solo alla fine.

       Si e' portato il preventivo a seguire la fattura, mai il contrario: la
       fattura non si puo' toccare, e' quella che va all'Agenzia. L'ordine qui
       sotto e' lo STESSO di `fattBasi`, riga per riga.
       ⚠️ Se un giorno si tocca fattBasi, va toccata anche questa: c'e' la
       prova `prove/banco_conti.js` che le confronta su 200.000 parcelle. */
    const r2=n=>_cent2(n);
    const cassa      = _centPerc(compenso,cassaPerc);
    /* ===== 13 agosto 2026 — ANCHE QUI LE SPESE ESCONO DALL'IVA =====
       La casella del preventivo dice "Spese (bolli, diritti, copie)": sono le
       spese anticipate in nome e per conto del cliente, escluse dalla base
       imponibile per l'art. 15 del DPR 633/72. L'IVA non ci va.
       Prima ce la metteva, e da quando la FATTURA ha imparato la regola giusta
       i due documenti si erano scollati: il cliente firmava un preventivo da
       5.527 € e si vedeva arrivare una fattura da 5.494. Adesso tornano.
       Attenzione: "imponibile" qui resta la somma di tutto quello che si
       addebita, perche' e' il numero che si legge sul preventivo; l'IVA pero'
       si calcola su baseIva, che le spese non le contiene. */
    const baseIva    = r2(r2(compenso) + cassa);
    const imponibile = r2(baseIva + spese);
    const iva        = _centPerc(baseIva,ivaPerc);
    const ritenuta   = conRitenuta ? r2(compenso)*ritPerc/100 : 0;  /* solo sul compenso */
    const totale     = imponibile + iva - ritenuta;
    /* 13 nov 2026 (lista «MANCA», n. 18) — il TOTALE DEL DOCUMENTO: imponibile
       + IVA, prima di togliere la ritenuta. E' la cifra della fattura; il netto
       e' quello che arriva sul conto. Si legge da qui, non si rifa' altrove. */
    return {compenso:r2(compenso),cassa:r2(cassa),spese:r2(spese),baseIva:r2(baseIva),
            imponibile:r2(imponibile),
            iva:r2(iva),documento:r2(r2(imponibile)+r2(iva)),ritenuta:r2(ritenuta),totale:r2(totale)};
  }
  /* ===== 19 nov 2026 (collaudo dello studio) — LA CASSA CHE USI DAVVERO =====
     Ogni parcella nuova nasceva al 4% (Inarcassa), anche per un geometra che
     ha sempre messo il 5%: toccava correggerla ogni volta, e chi non se ne
     accorgeva mandava al cliente una cifra sbagliata. Adesso si prende
     l'ultima percentuale che hai usato (parcelle, poi fatture); il 4% resta
     solo per la primissima. */
  function prevCassaSolita(){
    const P=(typeof prevCache!=="undefined"&&prevCache?prevCache:[])
      .filter(x=>(+x.cassa_perc||0)>0)
      .sort((a,b)=>String(b.created_at||b.data||"").localeCompare(String(a.created_at||a.data||"")));
    if(P.length)return +P[0].cassa_perc;
    const u=(typeof fattUltimaCassa==="function")?fattUltimaCassa():null;
    return (u&&u.perc>0)?u.perc:4;
  }
  /* i dati della parcella di una parcella NUOVA che non passa dal modulo
     (es. «Genera con AI»): gli stessi che il modulo proporrebbe */
  function prevParcellaNuova(){
    const forf=(typeof fattForfettario==="function")&&fattForfettario();
    return {cassa_perc:prevCassaSolita(), iva_perc:forf?0:22, ritenuta:false, ritenuta_perc:20, spese_forfait:0};
  }
  function bloccoParcella(p){
    if(ruoloUtente!=='professionista')return "";
    p=p||{};
    /* ⛔ 19 nov 2026 — le proposte (cassa solita, IVA 22%) valgono SOLO per
       una parcella nuova. Una gia' salvata senza cassa o senza IVA (nata dal
       computo, o di prima) si riapre con quello che ha: prima si riapriva
       col 4% e il 22%, il modulo diceva 516,66 € mentre elenco e PDF
       dicevano 407,20 €, e salvando senza toccare niente il totale cambiava. */
    const giaSalvata=!!p.id;
    const cassa=p.cassa_perc!=null?p.cassa_perc:(giaSalvata?0:prevCassaSolita());
    const iva=p.iva_perc!=null?p.iva_perc:(giaSalvata?0:22);
    const rit=!!p.ritenuta;
    const spese=p.spese_forfait!=null?p.spese_forfait:"";
    /* ===== 12 agosto 2026 (sera) — LA CASSA AL 2% SPARIVA IN FATTURA =====
       Qui c'erano quattro percentuali fisse (0, 2, 4, 5%) e in fattura ce
       n'erano altre: il 2% non esisteva di la', quindi passando il preventivo
       in fattura la tendina non trovava la sua voce, ripartiva da «Nessuna
       cassa» e quei soldi sparivano dal documento senza dire niente. Su una
       parcella da 10.000 € sono 200 €.
       Adesso qui si scrive la PERCENTUALE, come in fattura: qualunque numero
       passa di la' intero, e non ci sono piu' due elenchi da tenere allineati.
       Quale cassa sia lo si dice in fattura, che e' l'unico posto dove serve
       (lo vuole il file elettronico). */
    /* ===== 12 agosto 2026 (sera) — IL FORFETTARIO =====
       In regime forfettario (RF19) non si applica l'IVA e non si subisce la
       ritenuta d'acconto: la fattura lo sapeva gia' e metteva tutto a zero, il
       preventivo no. Risultato: il cliente riceveva un preventivo con l'IVA al
       22% e poi una fattura piu' bassa, per lo stesso lavoro. Adesso i due
       documenti dicono lo stesso numero, e il perche' e' scritto sotto. */
    const forf=fattForfettario();
    const ivaVera=forf?0:iva;
    const opzIva=(forf
        ? [[0,"Niente IVA (forfettario)"]]
        : [[22,"22% — ordinaria"],[10,"10% — agevolata"],[0,"0% — esente / forfettario"]])
      .map(o=>`<option value="${o[0]}" ${(+ivaVera===o[0])?"selected":""}>${o[1]}</option>`).join("");
    return `
      <div class="field" style="border-top:1px solid var(--linea,#e5e7eb);padding-top:14px;margin-top:14px">
        <label style="font-size:15px;font-weight:800;color:var(--blu,#0066ff)">🧾 Parcella</label>
      </div>
      <div class="row2">
        <div class="field"><label>Contributo cassa (%)</label><input type="text" inputmode="decimal" id="pv-cassa" value="${_numTesto(cassa)}" placeholder="Es. 4" autocomplete="off"></div>
        <div class="field"><label>IVA</label><select id="pv-iva">${opzIva}</select></div>
      </div>
      <div class="field"><label>Spese (bolli, diritti, copie)</label><input type="text" id="pv-spese" inputmode="decimal" value="${_numTesto(spese)}" placeholder="0" data-euro></div>
      <!-- 28 nov 2026 (giro nuovo, sessione 7): in forfettario la casella della
           ritenuta non serve (non si applica) e si vedeva storta: resta nella
           pagina, nascosta, e il perche' lo dice il riquadro qui sotto. -->
      <div class="field"${forf?' style="display:none"':''}>
        <label style="display:flex;align-items:flex-start;gap:10px;font-weight:600;cursor:pointer">
          <input type="checkbox" id="pv-rit" ${(!forf&&rit)?"checked":""} ${forf?"disabled":""} style="width:18px;height:18px;margin-top:2px;flex-shrink:0">
          <span>Applica la ritenuta d'acconto del 20%</span>
        </label>
        <p style="font-size:15px;color:var(--testo-2,#475569);line-height:1.55;margin:8px 0 0">
          ${forf
            ? "In regime forfettario la ritenuta d'acconto <strong>non si applica</strong>: sulla fattura va scritto che il compenso non &egrave; soggetto a ritenuta."
            : "Va messa solo se il cliente &egrave; <strong>azienda, professionista o condominio</strong>. Se il cliente &egrave; un privato, lasciala vuota."}
        </p>
      </div>
      ${forf?`<p class="sh-nota" style="border-left:4px solid var(--blu,#0066ff);padding-left:10px;margin-top:12px">
        <b>Sei in regime forfettario.</b> Niente IVA e niente ritenuta: il preventivo dice
        gi&agrave; lo stesso numero della fattura. Ricorda il <b>bollo da 2 &euro;</b> quando
        il totale supera i 77,47 &euro; &mdash; si aggiunge al momento della fattura.</p>`:""}
      <div id="pv-riepilogo" class="prev-somma" style="text-align:left;line-height:1.9"></div>`;
  }
  /* Riscrive il riepilogo della parcella ogni volta che si tocca qualcosa */
  function aggiornaRiepilogoParcella(){
    if(ruoloUtente!=='professionista')return;
    const box=$("#pv-riepilogo"); if(!box)return;
    let compenso=0;
    $$("#prev-righe [data-riga]").forEach(d=>{
      compenso += impRiga(_numRiga(d,".pr-qta",1),_numRiga(d,".pr-prezzo",0));
    });
    const c=calcolaParcella(compenso, _numIt("#pv-cassa")||0, $("#pv-iva")?$("#pv-iva").value:0,
      $("#pv-rit")?$("#pv-rit").checked:false, 20, _numIt("#pv-spese")||0);
    const riga=(et,val,neg)=>`<div style="display:flex;justify-content:space-between;gap:12px"><span>${et}</span><strong>${neg?"− ":""}${eur2(val)}</strong></div>`;
    box.innerHTML =
      riga("Compenso", c.compenso) +
      (c.cassa?riga("Cassa previdenziale", c.cassa):"") +
      (c.spese?riga("Spese", c.spese):"") +
      `<div style="border-top:1px solid var(--linea,#e5e7eb);margin:6px 0"></div>` +
      /* 13 agosto 2026 — non e' piu' "Imponibile IVA": le spese anticipate
         stanno dentro questo numero ma l'IVA non ce l'hanno (art. 15), quindi
         chi provasse a farci sopra il 22% non tornerebbe. */
      (parcImpNome(c)?riga(parcImpNome(c), c.imponibile):"") +
      /* 13 nov 2026 (quarto giro) — sopra c'e' «Totale imponibile 1.056,00» e
         l'IVA e' contata su 1.040 (le spese sono fuori IVA): sembrava un
         errore. Con le spese la riga dice su quanto e' contata. */
      (c.iva?riga(c.spese?("IVA (su "+eur2(c.baseIva)+": le spese sono fuori IVA)"):"IVA", c.iva):"") +
      /* 13 nov 2026 (n. 18) — con la ritenuta, prima il totale del documento */
      (c.ritenuta?`<div style="display:flex;justify-content:space-between;gap:12px"><span><strong>Totale documento</strong></span><strong>${eur2(c.documento)}</strong></div>`:"") +
      (c.ritenuta?riga("Ritenuta d'acconto", c.ritenuta, true):"") +
      `<div style="border-top:2px solid var(--blu,#0066ff);margin:6px 0"></div>` +
      `<div style="display:flex;justify-content:space-between;gap:12px;font-size:17px"><span><strong>Da incassare</strong></span><strong>${eur2(c.totale)}</strong></div>`;
  }
  function leggiCampiParcella(){
    if(ruoloUtente!=='professionista')return {};
    /* rete di sicurezza: in forfettario si salva zero comunque, anche se il
       modulo fosse rimasto aperto da prima del cambio di regime */
    const forf=fattForfettario();
    return {
      cassa_perc:_numIt("#pv-cassa")||0,
      iva_perc:forf?0:(+($("#pv-iva")?$("#pv-iva").value:0)||0),
      ritenuta:forf?false:($("#pv-rit")?$("#pv-rit").checked:false),
      ritenuta_perc:20,
      spese_forfait:_numIt("#pv-spese")||0
    };
  }
  function eColonnaParcellaMancante(err){
    const m=(err&&err.message)||"";
    return /cassa_perc|iva_perc|ritenuta|spese_forfait|sconto|acconto/i.test(m) && /column|schema cache/i.test(m);
  }
  /* 10 nov 2026 — se manca SOLO lo sconto (SQL del 10 nov non ancora
     eseguito) si toglie solo lo sconto: l'IVA, che c'e', si salva lo stesso. */
  function senzaCampiParcella(obj,err){
    const o=Object.assign({},obj);
    const m=(err&&err.message)||"";
    /* 19 nov 2026 — «ritenuta_perc|...» non contiene «acconto»: la ritenuta
       d'acconto si chiama «ritenuta», quindi /acconto/ trova solo l'acconto */
    const soloSconto=/sconto|acconto/i.test(m)&&!/cassa_perc|iva_perc|ritenuta|spese_forfait/i.test(m);
    (soloSconto?["sconto","sconto_perc","acconto","acconto_perc"]
               :["cassa_perc","iva_perc","ritenuta","ritenuta_perc","spese_forfait","sconto","sconto_perc","acconto","acconto_perc"])
      .forEach(k=>delete o[k]);
    return o;
  }

  /* ===== 9 agosto 2026 — L'IVA nel preventivo di imprese e artigiani =====
     La FATTURA dell'impresa aveva già l'IVA riga per riga; il PREVENTIVO no:
     mostrava solo la somma delle voci e il PDF se la cavava con "prezzi IVA
     esclusa". Ma un cliente privato ragiona sul totale finito: un preventivo
     di 10.000 che in fattura diventa 11.000 è una lite sicura.
     Riusa la colonna `iva_perc` che c'e' gia' (la usa la parcella): nessun SQL.
     Retrocompatibile: sui preventivi vecchi iva_perc è vuota e allora tutto
     resta esattamente come prima, "IVA esclusa".
     In edilizia il 10% è il caso più comune (ristrutturazione), il 4% la
     prima casa: le stesse aliquote già usate dalle fatture (IVA_SCELTE). */
  /* 10 nov 2026 — cosa si e' perso davvero riprovando senza le colonne che
     mancano. Prima l'avviso partiva sempre; adesso parte solo se c'era
     qualcosa di scritto (uno sconto vuoto che non si salva non e' una perdita). */
  function prevCosaPerso(obj,err){
    const tolto=senzaCampiParcella(obj,err);
    const persi=Object.keys(obj).filter(k=>!(k in tolto)&&obj[k]!=null&&obj[k]!==""&&obj[k]!==false&&obj[k]!==0);
    if(!persi.length)return "";
    if(ruoloUtente==='professionista')return "Salvato, ma i dati della parcella NON ci sono: manca la migrazione SQL";
    if(persi.every(k=>/^sconto/.test(k)))return "Salvato, ma lo sconto NON è stato registrato: manca un aggiornamento del database";
    if(persi.every(k=>/^(sconto|acconto)/.test(k)))return "Salvato, ma l'acconto NON è stato registrato: manca un aggiornamento del database";
    return "Salvato, ma l'aliquota IVA NON è stata registrata: manca un aggiornamento del database";
  }
  function bloccoIvaImpresa(p){
    if(ruoloUtente==='professionista')return "";   /* loro hanno la parcella */
    p=p||{};
    const val=(p.iva_perc==null||p.iva_perc==="")?"":String(+p.iva_perc);
    /* 27 nov 2026 (giro nuovo, sessione 2) — in forfettario l'IVA non si mette:
       la casella dice «Niente IVA». Un preventivo vecchio con l'IVA la tiene
       (non si cambia da solo), e il controllo avvisa. */
    const _forf=(typeof fattForfettario==="function")&&fattForfettario();
    const opz=(_forf
        ? [["","Niente IVA — sei in regime forfettario"]].concat(val&&val!=="0"?[[val,val+"% — da togliere: in forfettario l'IVA non si applica"]]:[])
        : [["","— non indicata (prezzi IVA esclusa)"],["22","22% — ordinaria"],
           ["10","10% — ristrutturazione"],["4","4% — prima casa"],["0","0% — non applicata"]])
      .map(o=>'<option value="'+o[0]+'" '+(o[0]===val?'selected':'')+'>'+o[1]+'</option>').join("");
    /* 10 nov 2026 \u2014 LO SCONTO (chiesto da Spazio Giardino): in % o in euro.
       Si salva in sconto_perc (la %) o in sconto (gli euro): uno solo dei due. */
    const scPerc=+p.sconto_perc||0, scEur=+p.sconto||0;
    const scTipo=scPerc>0?"perc":(scEur>0?"eur":"perc");
    const scVal=scPerc>0?_pct(scPerc):(scEur>0?_pct(scEur):"");
    /* 19 nov 2026 — l'acconto: stessa forma dello sconto (% o euro) */
    const acPerc=+p.acconto_perc||0, acEur=+p.acconto||0;
    const acTipo=acPerc>0?"perc":(acEur>0?"eur":"perc");
    const acVal=acPerc>0?_pct(acPerc):(acEur>0?_pct(acEur):"");
    return '<div class="field" style="border-top:1px solid var(--linea,#e5e7eb);padding-top:14px;margin-top:14px">'
      +'<label style="font-size:15px;font-weight:800;color:var(--blu,#0066ff)">\ud83d\udcb6 IVA, sconto, acconto e totale</label>'
      +'</div>'
      +'<div class="field"><label for="pv-sconto">Sconto</label>'
      +'<div class="ctr-riga" style="display:flex;gap:10px"><input id="pv-sconto" type="text" inputmode="decimal" placeholder="Es. 10" value="'+esc(scVal)+'" style="flex:1">'
      +'<select id="pv-sconto-tipo" style="max-width:120px"><option value="perc" '+(scTipo==="perc"?"selected":"")+'>%</option><option value="eur" '+(scTipo==="eur"?"selected":"")+'>\u20ac</option></select></div>'
      +'<div class="campo-aiuto">Lascia vuoto se non fai sconto.</div></div>'
      +'<div class="field"><label>Aliquota IVA</label><select id="pv-iva-imp">'+opz+'</select>'
      +(_forf?'<div class="campo-aiuto">In forfettario il totale che vede il cliente è già quello finito: niente IVA sopra.</div></div>'
             :'<div class="campo-aiuto">Scegliendo un\'aliquota, sul PDF il cliente vede anche il <b>totale finito</b>. Lasciandola su "non indicata" il preventivo resta come prima.</div></div>')
      +'<div class="field"><label for="pv-acconto">Acconto alla firma</label>'
      +'<div class="ctr-riga" style="display:flex;gap:10px"><input id="pv-acconto" type="text" inputmode="decimal" placeholder="Es. 30" value="'+esc(acVal)+'" style="flex:1">'
      +'<select id="pv-acconto-tipo" style="max-width:120px"><option value="perc" '+(acTipo==="perc"?"selected":"")+'>%</option><option value="eur" '+(acTipo==="eur"?"selected":"")+'>\u20ac</option></select></div>'
      +'<div class="campo-aiuto">Lascia vuoto se non chiedi acconto. Sul PDF esce sotto il totale, col saldo.</div></div>'
      +'<div id="pv-riep-imp" class="prev-somma" style="text-align:left;line-height:1.9"></div>';
  }
  function aggiornaRiepilogoIvaImpresa(){
    if(ruoloUtente==='professionista')return;
    const box=$("#pv-riep-imp"); if(!box)return;
    const sel=$("#pv-iva-imp");
    let somma=0;
    $$("#prev-righe [data-riga]").forEach(d=>{
      if(d.hasAttribute("data-sezione"))return;
      somma += impRiga(_numRiga(d,".pr-qta",1),_numRiga(d,".pr-prezzo",0));
    });
    const scDati=leggiScontoModulo();
    const sconto=prevSconto(somma,scDati);
    const conIva=!!(sel&&sel.value!=="");
    const acDati=leggiAccontoModulo();
    /* niente IVA, niente sconto e niente acconto: il riquadro resta vuoto, come prima */
    if(!conIva&&!sconto&&!prevHaAcconto(acDati)){box.innerHTML="";return;}
    /* il totale si somma sull'IVA GIA' arrotondata ai centesimi, se no le due
       righe non tornano: imponibile 1.000,05 + IVA 100,01 fa 1.100,06, non
       1.100,05. Il cliente che rifa' la somma a mano trova l'errore. */
    const _pc=prevContiImpresa(somma,conIva?sel.value:null,sconto);
    const riga=(et,v,st)=>'<div style="display:flex;justify-content:space-between;gap:12px'+(st||"")+'"><span>'+et+'</span><strong>'+v+'</strong></div>';
    let h="";
    if(sconto){
      h+=riga("Totale voci",eur2(somma));
      h+=riga(prevScontoEtichetta(scDati),"− "+eur2(sconto),";color:#15803d");
    }
    if(conIva){
      h+=riga("Imponibile",eur2(_pc.imponibile));
      h+=riga("IVA "+_pct(_pc.perc)+"%",eur2(_pc.iva));
    }
    h+='<div style="border-top:2px solid var(--blu,#0066ff);margin:6px 0"></div>'
      +'<div style="display:flex;justify-content:space-between;gap:12px;font-size:17px"><span><strong>'
      +(conIva?'Totale per il cliente':((typeof fattForfettario==="function"&&fattForfettario())?(sconto?'Totale scontato':'Totale'):(sconto?'Totale scontato (IVA esclusa)':'Totale (IVA esclusa)')))+'</strong></span><strong>'+eur2(_pc.totale)+'</strong></div>';
    const acR=prevAccontoRighe(_pc.totale,acDati);
    if(acR.length){
      h+='<div style="margin-top:10px">'+acR.map(function(r){return riga(esc(r[0]),eur2(r[1]));}).join("")+'</div>';
    }
    box.innerHTML=h;
  }
  /* lo sconto scritto nel modulo, nella forma del database */
  function leggiScontoModulo(){
    const inp=$("#pv-sconto"), tipo=$("#pv-sconto-tipo");
    if(!inp)return {sconto:null,sconto_perc:null};
    const v=_numIt("#pv-sconto")||0;
    if(!(v>0))return {sconto:null,sconto_perc:null};
    if(tipo&&tipo.value==="eur")return {sconto:_cent2(v),sconto_perc:null};
    return {sconto:null,sconto_perc:Math.min(v,100)};
  }
  /* 19 nov 2026 — l'acconto scritto nel modulo, nella forma del database */
  function leggiAccontoModulo(){
    const inp=$("#pv-acconto"), tipo=$("#pv-acconto-tipo");
    if(!inp)return {};
    const v=_numIt("#pv-acconto")||0;
    if(!(v>0))return {acconto:null,acconto_perc:null};
    if(tipo&&tipo.value==="eur")return {acconto:_cent2(v),acconto_perc:null};
    return {acconto:null,acconto_perc:Math.min(v,100)};
  }
  function leggiCampiIvaImpresa(){
    if(ruoloUtente==='professionista')return {};
    const sel=$("#pv-iva-imp");
    if(!sel)return {};
    return Object.assign({iva_perc: sel.value===""?null:(+sel.value||0)},leggiScontoModulo(),leggiAccontoModulo());
  }

  async function prevForm(p,preset,aiApri){
    const isNew=!p;p=p||{};
    /* precompilato: stessa idea di fattForm(f,preset). Vale solo sui nuovi. */
    if(isNew&&preset)p=Object.assign({},preset);
    let cl=[],righe=[];
    if(sb&&sbUid){
      /* 19 nov 2026 — anche il TIPO: il controllo della ritenuta (privato /
         azienda / condominio) lo legge dalla tendina, non da cliCache, che
         poteva essere vecchia o non avere il cliente appena creato */
      const {data}=await sb.from("gest_clienti").select("id,nome,tipo").eq("user_id",sbUid).or(_cliOr(curMestiere())).order("nome");cl=data||[];
      /* 12 agosto 2026 (sera) — serve sapere il REGIME FISCALE: un forfettario
         non mette l'IVA e non subisce la ritenuta. Prima il preventivo non
         guardava i dati dell'azienda, proponeva il 22% a tutti, e chi e' in
         forfettario mandava al cliente un preventivo con l'IVA che poi in
         fattura spariva: due numeri diversi per lo stesso lavoro. */
      if(!fattAzienda){
        const {data:_az}=await sb.from("gest_azienda").select("*").eq("user_id",sbUid).maybeSingle();
        fattAzienda=_az||null;
      }
      /* stessa rete di sicurezza della fattura: savePrev cancella le voci e le
         riscrive, quindi un modulo aperto vuoto per colpa della rete
         svuoterebbe il preventivo con un bel "Salvato" verde. */
      /* 22 agosto 2026 — una parcella NUOVA puo' nascere gia' con le sue
         righe: e' il pulsante «Porta le ore nella parcella». Prima le righe
         si leggevano solo da un preventivo che esisteva gia', quindi un
         precompilato poteva portare il cliente e il titolo ma non le voci. */
      if(isNew&&preset&&preset._righe&&preset._righe.length){
        righe=preset._righe;
      }
      if(p.id){
        const {data:rr,error:erP}=await sb.from("gest_preventivo_righe").select("*").eq("preventivo_id",p.id).order("ordine");
        if(erP){
          toast("Non riesco a leggere le voci del preventivo: "+(erP.message||"il database non risponde")
                +". Non apro il modulo, se no rischi di svuotarlo. Riprova fra un attimo.");
          return;
        }
        righe=rr||[];
      }
    }
    const cliOpts=cl.map(c=>`<option value="${c.id}" data-tipo="${esc(c.tipo||"")}" ${c.id===p.cliente_id?"selected":""}>${esc(c.nome)}</option>`).join("");
    /* Modulo lungo -> modale grande: a sinistra l'intestazione del preventivo,
       a destra le voci di costo, che sono la parte che ha bisogno di spazio. */
    openSheetGrande(isNew?"Nuovo preventivo":"Preventivo N. "+p.numero,
      /* 16 agosto 2026 — questa finestra non aveva le zone (le schede bianche
         con la riga blu) perche' dentro aveva campi sciolti invece dei
         blocchi .sh-b, che le altre finestre hanno gia'. Ora ce li ha:
         «Che preventivo e'», «Le voci di costo» e il conto. */
      `<div class="sh-cols"><div class="sh-col">
      <div class="sh-b">
      <div class="sh-tit">Che preventivo è</div>
      ${isNew?aiRigaHTML('preventivo'):''}
      <div class="field"><label>Titolo</label><input id="pv-tit" value="${esc(p.titolo||"")}" placeholder="${_pvStudio()?"Es. Pratica CILA per ristrutturazione":"Es. Rifacimento bagno completo"}"></div>
      <div class="row2">
        <!-- ⛔ 22 agosto 2026 — IL CLIENTE NUOVO SENZA USCIRE DAL PREVENTIVO.
             Segnalato da Alessio con la pagina davanti: nella scheda del
             LAVORO c'e' «+ Aggiungi nuovo cliente», nel preventivo no. Ti
             toccava uscire, creare il cliente e ricominciare.
             ⛔ NIENTE APICI ROVESCI QUI DENTRO: questo commento sta dentro
             una stringa a template di JavaScript, e un apice rovescio la
             chiude — il file smette di funzionare tutto insieme, in
             silenzio. E' la SECONDA volta oggi.
             ⚠️ Il pulsante del lavoro (quick-cli) apre il modulo del
             cliente AL POSTO di questo e avvisa che quello che hai scritto
             va perso: su un lavoro sono tre caselle, su un preventivo sono
             dieci voci. Qui non si puo' fare cosi'.
             ⛔ E niente finestre sopra: si scrive il NOME e basta, nella
             riga dove stava la tendina. Il resto della scheda cliente
             (telefono, indirizzo) si completa dopo, dai Clienti. -->
        <div class="field"><label>Cliente</label>
          <select id="pv-cli"><option value="">— nessuno —</option>${cliOpts}</select>
          <div id="pv-cli-nuovo" style="display:none;margin-top:8px">
            <div class="spesa-add" style="margin:0">
              <input id="pv-cli-nome" placeholder="Nome del cliente (es. Rossi Mario)" autocomplete="off">
              <button type="button" class="btn" data-action="pv-cli-salva">Aggiungi</button>
              <button type="button" class="btn b-cancel" data-action="pv-cli-annulla">Annulla</button>
            </div>
            <div class="campo-aiuto">Basta il nome: telefono e indirizzo li metti dopo, dai Clienti.</div>
          </div>
          <button type="button" class="btn-ghost quick-add" id="pv-cli-apri" data-action="pv-cli-nuovo">+ Nuovo cliente</button></div>
        <div class="field"><label>Data</label><input type="date" id="pv-data" value="${p.data||todayStr()}"></div></div>
      <div class="field"><label>Note (compaiono sul PDF)</label>
        <div id="pv-note-lista">${prevNoteRighe(p.note)}</div>
        <button type="button" class="btn-ghost quick-add" data-action="prev-nota-add">+ Aggiungi nota</button>
        <div class="campo-aiuto">Una nota per riga. Sul PDF escono una sotto l'altra, nell'ordine in cui stanno qui.</div></div>
      </div>
      </div><div class="sh-col">
      <div class="sh-b">
      <div class="sh-tit">Le voci di costo</div>
      ${p._noteOre?`<div class="sh-nota" style="margin-top:0">⏱ ${esc(p._noteOre)}</div>`:""}
      <div class="field">
        <div id="prev-righe">${(righe.length?righe:[{}]).map(r=>prevRigaHtml(r)).join("")}</div>
        <button type="button" class="btn-ghost quick-add" data-action="prev-riga-add">+ Aggiungi voce</button>
        <button type="button" class="btn-ghost quick-add" data-action="prev-pz-apri">€ Prendi dal prezzario</button>
        <div id="prev-pz" class="sh-b" style="display:none;margin-top:10px">
          <div class="field"><label>Cerca nel tuo prezzario</label><input id="prev-pz-cerca" autocomplete="off" placeholder="${_pvStudio()?"Es. rilievo, APE":"Es. intonaco, tramezzo"}"></div>
          <div id="prev-pz-lista"></div>
          <div class="sh-nota">Tocca una voce: entra nel preventivo con descrizione e prezzo. La quantità la scrivi tu.</div>
        </div>
        <button type="button" class="btn-ghost quick-add" data-action="prev-cap-add">+ Aggiungi capitolo</button>
        ${bloccoDecreto()}
        <div class="prev-somma" id="prev-somma">Totale: ${eur2(righe.reduce((s,r)=>s+impRiga(r.qta,r.prezzo),0))}</div></div>
      </div>
      <div class="sh-b">
      ${bloccoParcella(p)}
      ${bloccoIvaImpresa(p)}
      </div>
      </div></div>`,
      `${ctrTastoHTML('preventivo')}
       <button class="btn b-cancel" data-action="close">Annulla</button>
       <button class="btn-primary b-save" data-action="save-prev" data-id="${p.id||""}">${isNew?"Crea preventivo":"Salva"}</button>`);
    $("#prev-righe").addEventListener("input",prevTotaleLive);
    /* parcella: il riepilogo si ricalcola sia cambiando le voci sia le percentuali */
    if(ruoloUtente==='professionista'){
      $("#prev-righe").addEventListener("input",aggiornaRiepilogoParcella);
      ["pv-cassa","pv-iva","pv-spese","pv-rit"].forEach(function(id){
        const el=$("#"+id); if(el)el.addEventListener("change",aggiornaRiepilogoParcella);
        if(el&&el.tagName==="INPUT"&&el.type!=="checkbox")el.addEventListener("input",aggiornaRiepilogoParcella);
      });
      aggiornaRiepilogoParcella();
      dpAscolta();
    }else{
      /* imprese e artigiani: il totale con l'IVA si aggiorna mentre si scrive */
      $("#prev-righe").addEventListener("input",aggiornaRiepilogoIvaImpresa);
      const selIva=$("#pv-iva-imp");
      if(selIva)selIva.addEventListener("change",aggiornaRiepilogoIvaImpresa);
      /* 10 nov 2026 — lo sconto: il conto si rifà mentre si scrive */
      const scIn=$("#pv-sconto"), scTi=$("#pv-sconto-tipo");
      if(scIn)scIn.addEventListener("input",aggiornaRiepilogoIvaImpresa);
      if(scTi)scTi.addEventListener("change",aggiornaRiepilogoIvaImpresa);
      /* 19 nov 2026 — l'acconto: idem */
      const acIn=$("#pv-acconto"), acTi=$("#pv-acconto-tipo");
      if(acIn)acIn.addEventListener("input",aggiornaRiepilogoIvaImpresa);
      if(acTi)acTi.addEventListener("change",aggiornaRiepilogoIvaImpresa);
      aggiornaRiepilogoIvaImpresa();
    }
    /* la riga dell'AI si accende per ultima, quando le caselle ci sono gia' */
    if(isNew)aiRigaVia('preventivo',!!aiApri);
    /* il controllore vale sui preventivi NUOVI e su quelli GIA' FATTI:
       il momento in cui serve davvero e' un attimo prima di «Scarica PDF» */
    ctrAscolta('preventivo');
  }
  /* ⛔ 22 agosto 2026 — crea il cliente col solo NOME e lo sceglie subito.
     Niente finestre, niente uscita dal preventivo, niente perdita di quello
     che hai gia' scritto. */
  async function pvCliSalva(){
    const campo=$("#pv-cli-nome"), sel=$("#pv-cli");
    if(!campo||!sel)return;
    const nome=String(campo.value||"").trim();
    if(!nome){toast("Scrivi il nome del cliente");campo.focus();return;}
    if(!sb||!sbUid){toast("Devi essere loggato");return;}
    /* ⚠️ se un cliente con quello stesso nome c'e' gia', NON se ne crea un
       secondo: si sceglie quello. Due «Rossi Mario» in rubrica sono un
       guaio che si scopre mesi dopo, sulle fatture. */
    const uguale=(cliCache||[]).find(c=>_aiNorm(c.nome)===_aiNorm(nome));
    if(uguale){
      sel.value=uguale.id;
      sel.dispatchEvent(new Event("change",{bubbles:true}));
      $("#pv-cli-nuovo").style.display="none";
      const ap0=$("#pv-cli-apri"); if(ap0)ap0.style.display="";
      toast("Quel cliente c'era già: l'ho scelto");
      return;
    }
    /* 19 dic 2026 — se il nome e' quello della richiesta dal sito (messo da
       Emilia), il cliente nasce col telefono e l'email della richiesta, come
       con «Crea il preventivo». Nome cambiato = altra persona: solo il nome. */
    const riga={user_id:sbUid,mestiere_id:curMestiere(),nome:nome,tipo:"privato"};
    if(campo.dataset.dalsitoNome&&campo.dataset.dalsitoNome===nome){
      riga.telefono=campo.dataset.dalsitoTel||null; riga.email=campo.dataset.dalsitoEmail||null;
      riga.citta=campo.dataset.dalsitoCitta||null; riga.indirizzo=campo.dataset.dalsitoVia||null;
    }
    const {data,error}=await sb.from("gest_clienti")
      .insert(riga)
      .select("id,nome");
    if(error){toast("Non sono riuscito a creare il cliente: "+error.message);return;}
    if(!data||!data.length){toast("Cliente non creato: nessuna riga scritta. Riprova.");return;}
    const c=data[0];
    cliCache.push({id:c.id,nome:c.nome||nome,tipo:"privato"});
    /* la nuova opzione si mette in ordine alfabetico, come l'elenco */
    const opt=document.createElement("option");
    opt.value=c.id; opt.textContent=c.nome||nome; opt.dataset.tipo="privato";
    let messo=false;
    for(let i=1;i<sel.options.length;i++){
      if(_aiNorm(sel.options[i].textContent)>_aiNorm(opt.textContent)){sel.insertBefore(opt,sel.options[i]);messo=true;break;}
    }
    if(!messo)sel.appendChild(opt);
    sel.value=c.id;
    sel.dispatchEvent(new Event("change",{bubbles:true}));
    $("#pv-cli-nuovo").style.display="none";
    const ap=$("#pv-cli-apri"); if(ap)ap.style.display="";
    rinfresca("clienti");
    toast("Cliente aggiunto ✔");
  }

  async function savePrev(id){
    if(!sbUid){toast("Devi essere loggato");return;}
    const titolo=$("#pv-tit").value.trim();if(!titolo){campoManca($("#pv-tit"),"Manca il titolo del preventivo: scrivilo qui.");return;}
    /* 18 nov 2026: il modulo aperto da «Richieste dal sito» porta il numero della richiesta */
    const _daSito=(!id&&$("#pv-tit").dataset.dalsito)||"";
    const righe=[];
    $$("#prev-righe [data-riga]").forEach((d,i)=>{
      const el=d.querySelector(".pr-desc");
      const descrizione=el?el.value.trim():"";
      if(!descrizione)return;
      /* «sezione» si scrive su TUTTE le righe, non solo sui capitoli: in una
         scrittura di piu' righe insieme le chiavi devono combaciare (vedi
         _scriviRighePrev). Se la colonna non c'è ancora, _scriviRighePrev
         riscrive senza e lo dice. */
      if(d.hasAttribute("data-sezione")){
        righe.push({descrizione,qta:0,prezzo:0,unita:null,sezione:true,ordine:i});
        return;
      }
      const um=d.querySelector(".pr-um");
      righe.push({descrizione,qta:_numRiga(d,".pr-qta",1),prezzo:_numRiga(d,".pr-prezzo",0),unita:(um&&prevUnita(um.value))||null,sezione:false,ordine:i});
    });
    /* un preventivo fatto di soli titoli non è un preventivo */
    if(!righe.filter(r=>!_rigaSezione(r)).length){campoManca($("#prev-righe [data-riga]:not([data-sezione]) .pr-desc"),"Manca almeno una voce: scrivi qui cosa fai.");return;}
    const cliente_id=$("#pv-cli").value||null, data=$("#pv-data").value||todayStr(), note=prevNoteLette();
    let pid=id, vecchieVoci=[];
    const parcella=Object.assign({},leggiCampiParcella(),leggiCampiIvaImpresa());
    let avvisoParcella=false;
    if(id){
      const mod=Object.assign({titolo,cliente_id,data,note},parcella);
      let {data:okPrev,error}=await sb.from("gest_preventivi").update(mod).eq("id",id).eq("user_id",sbUid).select("id");
      if(error&&eColonnaParcellaMancante(error)){
        const rip=await sb.from("gest_preventivi").update(senzaCampiParcella(mod,error)).eq("id",id).eq("user_id",sbUid).select("id");
        if(!rip.error)avvisoParcella=prevCosaPerso(mod,error);
        okPrev=rip.data;error=rip.error;
      }
      if(error){toast("Errore: "+error.message);return;}
      if(!okPrev||!okPrev.length){toast("Non salvato: nessuna riga modificata. Riprova.");return;}
      /* come per le fatture: prima si scrivono le nuove voci, poi si tolgono le
         vecchie. Al contrario, un inserimento andato male lasciava il
         preventivo COMPLETAMENTE VUOTO e non c'era modo di recuperarlo. */
      const {data:veccP,error:eVecP}=await sb.from("gest_preventivo_righe").select("id").eq("preventivo_id",id).eq("user_id",sbUid);
      if(eVecP){toast("Non riesco a leggere le voci di prima: "+eVecP.message);return;}
      vecchieVoci=(veccP||[]).map(r=>r.id);
    }else{
      /* ===== 13 agosto 2026 — IL NUMERO NON GUARDAVA NE' L'ANNO NE' IL REPARTO
         Era un contatore unico che cresceva e basta: a gennaio non ripartiva da
         1, e due reparti si passavano la stessa serie (il giardiniere faceva il
         n.40 perche' l'edile era arrivato al 39). Le fatture ripartono da 1 ogni
         anno; i preventivi adesso ripartono da 1 ogni anno DENTRO OGNI REPARTO,
         che e' la promessa scritta sulla pagina di scelta: «ogni reparto e'
         separato». Si continua a guardare anche nel Cestino, se no eliminato
         l'ultimo il prossimo riprende lo stesso numero. */
      const _annoPrev=String(data||todayStr()).slice(0,4);
      const _midPrev=curMestiere();
      let numero=prevCache.filter(p=>String(p.data||"").slice(0,4)===_annoPrev)
                          .reduce((m,p)=>Math.max(m,+p.numero||0),0)+1;
      try{
        const _sbP=(sb.raw||sb.from.bind(sb));
        const {data:maxP,error:eP}=await _sbP("gest_preventivi").select("numero")
          .eq("user_id",sbUid).eq("mestiere_id",_midPrev)
          .gte("data",_annoPrev+"-01-01").lte("data",_annoPrev+"-12-31")
          .order("numero",{ascending:false}).limit(1);
        /* se la lettura non riesce non si tira a indovinare: dare per buono
           «0+1» vorrebbe dire un preventivo n.1 a dicembre, sopra uno che c'e' gia' */
        if(eP){toast("Numero non assegnato: "+eP.message);return;}
        const nMax=(maxP&&maxP[0]&&+maxP[0].numero)||0;
        if(nMax+1>numero)numero=nMax+1;
      }catch(e){toast("Numero non assegnato: riprova");return;}
      const nuovo=Object.assign({user_id:sbUid,mestiere_id:curMestiere(),titolo,cliente_id,data,note,numero,stato:"bozza"},parcella);
      let {data:np,error}=await sb.from("gest_preventivi").insert(nuovo).select().single();
      if(error&&eColonnaParcellaMancante(error)){
        const rip=await sb.from("gest_preventivi").insert(senzaCampiParcella(nuovo,error)).select().single();
        if(!rip.error)avvisoParcella=prevCosaPerso(nuovo,error);
        np=rip.data;error=rip.error;
      }
      if(error){toast("Errore: "+error.message);return;}
      pid=np.id;
    }
    const {error:e2,persi:persiSez}=await _scriviRighePrev(righe.map(r=>({...r,user_id:sbUid,preventivo_id:pid})));
    if(e2){toast("Errore voci: "+e2.message+" — quelle di prima sono ancora al loro posto.");return;}
    if(vecchieVoci.length){
      const {error:eDelP}=await sb.from("gest_preventivo_righe").delete().in("id",vecchieVoci).eq("user_id",sbUid);
      if(eDelP){toast("Le voci nuove sono salvate, ma le vecchie non si sono cancellate: adesso sono doppie. Riapri e salva di nuovo.");return;}
    }
    if(_daSito&&typeof window.dsPrevSalvato==="function"){ try{ await window.dsPrevSalvato(_daSito,pid); }catch(e){} }
    closeSheet();rinfresca("preventivi","riepilogo");
    toast(persiSez?AVVISO_SEZIONI:(_prevUnitaPersa?"Preventivo salvato, ma le unità di misura no: riprova fra qualche minuto.":(avvisoParcella||(id?"Preventivo aggiornato ✔":"Preventivo creato ✔"))));
  }
  /* Ponte per js/ai-integrazione.js: salva un preventivo generato dall'AI.
     Riusa curMestiere() e la stessa formula del numero progressivo di savePrev. */
  window.gestSalvaPreventivoAI = async function(titolo, voci, note, extra){
    try{
      if(!sbUid) return {ok:false, error:"Non sei loggato"};
      titolo=(titolo||"").trim();
      if(!titolo) return {ok:false, error:"Titolo mancante"};
      /* 16 nov 2026 — i capitoli dell'AI («capitolo» sulle voci) diventano
         righe di capitolo, come quelle di «+ Aggiungi capitolo» */
      const righe=[]; let capPrima="";
      (Array.isArray(voci)?voci:[]).forEach(v=>{
        let desc=String((v&&v.descrizione)||"").trim();
        if(!desc)return;
        if(+v.quantita===0&&!(+v.prezzo_unitario))return;   /* voce «che non serve» */
        const cap=String((v&&v.capitolo)||"").trim();
        if(cap&&cap!==capPrima)righe.push({user_id:sbUid, descrizione:cap, qta:0, prezzo:0, unita:null, sezione:true, ordine:righe.length});
        capPrima=cap;
        /* 13 nov 2026 — l'unita' ha la sua colonna: non va piu' in coda alla descrizione */
        righe.push({user_id:sbUid, descrizione:desc, qta:+v.quantita||1, prezzo:+v.prezzo_unitario||0, unita:v.unita?prevUnita(v.unita):null, sezione:false, ordine:righe.length});
      });
      if(!righe.filter(r=>!r.sezione).length) return {ok:false, error:"Nessuna voce valida"};
      /* ===== 13 agosto 2026 — IL NUMERO NON GUARDAVA NE' L'ANNO NE' IL REPARTO
         Era un contatore unico che cresceva e basta: a gennaio non ripartiva da
         1, e due reparti si passavano la stessa serie (il giardiniere faceva il
         n.40 perche' l'edile era arrivato al 39). Le fatture ripartono da 1 ogni
         anno; i preventivi adesso ripartono da 1 ogni anno DENTRO OGNI REPARTO,
         che e' la promessa scritta sulla pagina di scelta: «ogni reparto e'
         separato». Si continua a guardare anche nel Cestino, se no eliminato
         l'ultimo il prossimo riprende lo stesso numero. */
      const _annoPrev=todayStr().slice(0,4);
      const _midPrev=curMestiere();
      let numero=prevCache.filter(p=>String(p.data||"").slice(0,4)===_annoPrev)
                          .reduce((m,p)=>Math.max(m,+p.numero||0),0)+1;
      try{
        const _sbP=(sb.raw||sb.from.bind(sb));
        const {data:maxP,error:eP}=await _sbP("gest_preventivi").select("numero")
          .eq("user_id",sbUid).eq("mestiere_id",_midPrev)
          .gte("data",_annoPrev+"-01-01").lte("data",_annoPrev+"-12-31")
          .order("numero",{ascending:false}).limit(1);
        if(eP) return {ok:false, error:"Numero non assegnato: "+eP.message};
        const nMax=(maxP&&maxP[0]&&+maxP[0].numero)||0;
        if(nMax+1>numero)numero=nMax+1;
      }catch(e){ return {ok:false, error:"Numero non assegnato: riprova"}; }
      /* 19 nov 2026 — allo studio la parcella dell'AI nasce con cassa e IVA
         come una fatta a mano (prima senza: elenco e modulo dicevano due cifre) */
      const _nuovoAI=Object.assign({user_id:sbUid,mestiere_id:curMestiere(),titolo,note:note||null,data:todayStr(),stato:"bozza",numero},
        ruoloUtente==='professionista'?prevParcellaNuova():{});
      /* 13 dic 2026 — dal preventivo gratis (js/preventivo-gratis-ponte.js) arriva anche l'IVA scelta */
      if(ruoloUtente!=='professionista'&&extra&&extra.iva_perc!=null&&extra.iva_perc!=="")_nuovoAI.iva_perc=+extra.iva_perc||0;
      if(extra&&extra.cliente_id)_nuovoAI.cliente_id=extra.cliente_id;   /* 24 dic 2026: dal preventivo guidato (js/gest-casa.js) */
      let {data:np,error}=await sb.from("gest_preventivi").insert(_nuovoAI).select().single();
      if(error&&eColonnaParcellaMancante(error)){
        ({data:np,error}=await sb.from("gest_preventivi").insert(senzaCampiParcella(_nuovoAI,error)).select().single());
      }
      if(error) return {ok:false, error:error.message};
      const {error:e2}=await _scriviRighePrev(righe.map(r=>({...r,preventivo_id:np.id})));
      if(e2) return {ok:false, error:e2.message};
      rinfresca("preventivi","riepilogo");
      return {ok:true, id:np.id};
    }catch(e){ return {ok:false, error:(e&&e.message)||String(e)}; }
  };
  window.gestToast = function(m){ toast(m); };
  /* ===== 9 agosto 2026 — il preventivo accettato non deve fare doppioni =====
     Prima creava SEMPRE una riga nuova. Il percorso normale di un tecnico è:
     apre la pratica (con Comune, protocollo, catastali) -> fa la parcella ->
     il cliente accetta. Risultato: due pratiche per lo stesso incarico, quella
     buona coi dati e una vuota, che era poi l'unica agganciata alla fattura.
     Adesso, se c'e' già una pratica aperta per quel cliente, chiede. */
  /* ============================================================
     9 ott 2026 — «CONTROLLO PRIMA DI MANDARE»
     ============================================================
     Prima di fare il PDF (cioè prima che il preventivo parta) si guardano
     poche cose a regole fisse: niente AI, niente crediti, istantaneo.
     ⛔ NON BLOCCA MAI: se c'è qualcosa da vedere si apre una finestra con
        «Sistemo» e «Mando lo stesso». Se è tutto a posto, non si vede niente
        e il PDF parte come prima. */
  function _pcParole(t){
    return String(t||"").toLowerCase().replace(/[^a-zà-ú0-9 ]/g," ").split(/\s+/).filter(w=>w.length>=4);
  }
  async function prevControllaEManda(id){
    let avvisi=[], ok=[];
    try{
      const p=prevCache.find(x=>x.id===id); if(!p)return prevPdf(id);
      const pro=(ruoloUtente==='professionista');
      const {data:rr}=await sb.from("gest_preventivo_righe").select("descrizione,qta,prezzo,sezione").eq("preventivo_id",id).order("ordine");
      const righe=(rr||[]).filter(r=>!r.sezione);
      const senza=righe.filter(r=>!(+r.prezzo>0)||!(+r.qta>0));
      if(senza.length)avvisi.push(["Una voce è senza prezzo o senza quantità"+(senza.length>1?" ("+senza.length+" voci)":""),
        "«"+String(senza[0].descrizione||"").slice(0,50)+"»"]);
      else if(righe.length)ok.push("Tutte le voci hanno quantità e prezzo");
      /* confronto col prezzario: prima i TUOI prezzi, poi il prezzario caricato
         (es. Tariffa Regione Lazio). Si cerca per parole della voce, non si
         scaricano migliaia di righe. Solo se la voce somiglia DAVVERO. */
      let strani=0;
      const _rad=w=>w.length>6?w.slice(0,w.length-1):w;
      for(const r of righe.slice(0,12)){
        if(strani>=3||!(+r.prezzo>0))continue;
        const w=[...new Set(_pcParole(r.descrizione).filter(x=>x.length>=5))].slice(0,5);
        if(w.length<1)continue;
        const {data:cand}=await sb.from("gest_prezzi_propri").select("descrizione,unita,prezzo_unitario,fonte")
          .eq("user_id",sbUid).is("eliminato_il",null)
          .or(w.map(x=>"descrizione.ilike.%"+_rad(x)+"%").join(",")).limit(40);
        let best=null,bs=0;
        (cand||[]).forEach(function(x){
          if(!(+x.prezzo_unitario>0))return;
          const dw=String(x.descrizione).toLowerCase();
          const comuni=w.filter(a=>dw.indexOf(_rad(a))>=0).length;
          const sc=comuni/w.length;
          const mio=(x.fonte==="mio"||!x.fonte);   /* 18 nov 2026: senza fonte = prezzo suo */
          const pt=sc+(mio?0.5:0)-String(x.descrizione).length/5000;   /* a parità, la voce tua e la più corta */
          if(sc>=(w.length>=2?0.8:1)&&pt>bs){bs=pt;best=x;}
        });
        if(!best)continue;
        const mio=(best.fonte==="mio"||!best.fonte), rapp=(+r.prezzo)/(+best.prezzo_unitario);
        const lo=mio?0.6:0.5, hi=mio?1.7:2;
        if(rapp<lo||rapp>hi){
          strani++;
          avvisi.push(["«"+String(r.descrizione).slice(0,40)+"» costa "+eur2(+r.prezzo),
            (mio?"Di solito la fai pagare ":"Il prezzario indica circa ")+eur2(+best.prezzo_unitario)+(best.unita?" al "+best.unita:"")
            +" ("+String(best.descrizione).slice(0,50)+")"+(mio?"":" — controlla che sia la stessa lavorazione")]);
        }
      }
      const note=String(p.note||"");
      if(!/valid|giorni|scad/i.test(note))avvisi.push(["Manca la validità dell'offerta","Scrivi per quanti giorni vale il prezzo (aggiungi una nota)"]);
      if(!pro&&!/esclus|non compres|a carico|escluso/i.test(note))avvisi.push(["Nessuna nota su cosa è escluso","Es. materiali, smaltimento, ponteggio (aggiungi una nota)"]);
      if(!p.cliente_id)avvisi.push(["Manca il cliente","Scegli a chi è intestato il preventivo"]);
      else{
        const {data:c}=await sb.from("gest_clienti").select("email,telefono,tipo").eq("id",p.cliente_id).maybeSingle();
        if(c&&!String(c.email||"").trim()&&!String(c.telefono||"").trim())
          avvisi.push(["Il cliente non ha né telefono né email","Come glielo mandi? Aggiungili nella scheda cliente"]);
        else if(c)ok.push("Il cliente ha un recapito");
        /* 19 nov 2026 — la parcella: ritenuta solo col cliente sostituto
           d'imposta (stessa regola del controllo nel modulo) */
        if(pro&&c&&c.tipo&&!fattForfettario()){
          if(p.ritenuta&&c.tipo==="privato")
            avvisi.push(["La ritenuta d'acconto c'è, ma il cliente è un privato","Con un privato non si applica: togli la spunta nella parcella"]);
          else if(!p.ritenuta&&(c.tipo==="azienda"||c.tipo==="condominio"||c.tipo==="ente"))
            avvisi.push(["Manca la ritenuta d'acconto","Il cliente è "+(c.tipo==="condominio"?"un condominio":(c.tipo==="ente"?"un ente pubblico":"un'azienda"))+": di norma la ritenuta del 20% va applicata"]);
        }
      }
    }catch(e){ return prevPdf(id); }   /* un controllo che si rompe non deve fermare il preventivo */
    if(!avvisi.length){ toast("Controllo fatto: tutto a posto ✔"); return prevPdf(id); }
    const riga=(ic,t,d,cl)=>'<div style="display:flex;gap:12px;padding:13px 14px;border-radius:12px;margin-bottom:10px;font-size:19px;'
      +(cl==="w"?'background:#fff4e0;border:1px solid #f0c36d':'background:#eaf7ef')+'"><span style="font-size:24px">'+ic+'</span><div>'+esc(t)
      +(d?'<small style="display:block;color:#586574;font-size:16px;margin-top:2px">'+esc(d)+'</small>':'')+'</div></div>';
    openSheetGrande("Controllo prima di mandare",
      '<div class="sh-b">'+avvisi.map(a=>riga("⚠️",a[0],a[1],"w")).join("")+ok.map(t=>riga("✅",t,"","o")).join("")+'</div>',
      '<button class="btn-primary b-save" type="button" id="pc-sistemo">Sistemo</button>'
      +'<button class="btn" type="button" id="pc-lostesso">Mando lo stesso</button>');
    const A=$("#pc-sistemo"),B=$("#pc-lostesso");
    if(A)A.onclick=function(){closeSheet(); const p=prevCache.find(x=>x.id===id); if(p)prevForm(p);};
    if(B)B.onclick=function(){closeSheet(); prevPdf(id);};
  }

  async function prevToLavoro(id){
    const p=prevCache.find(x=>x.id===id);if(!p||!sbUid)return;
    const pro=ruoloUtente==='professionista';
    const PAR=pro?"pratica":"lavoro";

    /* le pratiche non chiuse dello stesso cliente: sono le candidate */
    let candidate=[];
    if(p.cliente_id){
      const {data:cand}=await sb.from("gest_lavori").select("id,descrizione,data_prevista,importo")
        .eq("user_id",sbUid).eq("mestiere_id",curMestiere())
        .eq("cliente_id",p.cliente_id).neq("stato","fatto")
        .order("data_prevista",{ascending:false}).limit(20);
      candidate=cand||[];
    }
    const {data:rr}=await sb.from("gest_preventivo_righe").select("descrizione,qta,prezzo").eq("preventivo_id",id).order("ordine");
    /* 10 nov 2026 — con lo sconto, l'importo del lavoro e' quello SCONTATO
       (sempre IVA esclusa): e' la cifra che il cliente ha accettato. */
    const _somma=(rr||[]).reduce((s,r)=>s+impRiga(r.qta,r.prezzo),0);
    const _scLav=prevSconto(_somma,p);
    const tot=_scLav?_cent2(_somma-_scLav):_somma;

    if(!candidate.length){
      if(!(await gconfirm("Il cliente ha accettato? Creo "+(pro?"la pratica":"il lavoro")+" dal preventivo N. "+p.numero+".")))return;
      return _prevCreaLavoro(id,p,tot);
    }
    /* c'e' già qualcosa aperto per quel cliente: si sceglie */
    openSheetGrande("Preventivo N. "+p.numero+" accettato",
      '<div class="sh-b">'
      +'<div class="sh-tit">A quale '+PAR+' lo collego?</div>'
      +'<p class="sh-nota" style="margin-top:0">Per questo cliente hai gi&agrave; '+(candidate.length===1?('una '+PAR+' aperta'):(candidate.length+' '+(pro?'pratiche aperte':'lavori aperti')))+'. Collegando il preventivo a '+(pro?'quella giusta':'quello giusto')+' non nascono doppioni.</p>'
      +'<div class="field"><label>'+(pro?'Pratica':'Lavoro')+'</label><select id="ptl-sel">'
      +  candidate.map(function(l){return '<option value="'+l.id+'">'+esc(l.descrizione||"(senza nome)")+(l.data_prevista?" — "+fdate(l.data_prevista):"")+'</option>';}).join("")
      +  '<option value="">— creane '+(pro?'una nuova':'uno nuovo')+' —</option>'
      +'</select></div>'
      +'<p class="sh-nota" style="margin-bottom:0">'+(pro
          ?'Il compenso del preventivo ('+eur2(tot)+') — senza cassa, spese e IVA — diventa l\'importo della pratica.'
          :'Il totale delle voci del preventivo'+(_scLav?' meno lo sconto':'')+' ('+eur2(tot)+')'+((typeof fattForfettario==="function"&&fattForfettario())?'':', IVA esclusa,')+' diventa l\'importo del lavoro.')+'</p>'
      +'</div>',
      '<button class="btn b-cancel" data-action="close">Annulla</button>'
      +'<button class="btn-primary b-save" data-action="ptl-conferma" data-id="'+esc(String(id))+'" data-tot="'+tot+'">Collega</button>');
  }
  async function prevToLavoroConferma(id,tot){
    const p=prevCache.find(x=>x.id===id);if(!p)return;
    const scelto=$("#ptl-sel")?$("#ptl-sel").value:"";
    closeSheet();
    if(!scelto)return _prevCreaLavoro(id,p,tot);
    /* si aggancia a quella che esiste, senza toccarne i dati della pratica */
    const {error:eUp}=await sb.from("gest_lavori").update({importo:tot}).eq("id",scelto).eq("user_id",sbUid);
    if(eUp){toast("Errore: "+eUp.message);return;}
    const {data:okAcc,error:eAcc}=await sb.from("gest_preventivi").update({stato:"accettato",lavoro_id:scelto}).eq("id",id).eq("user_id",sbUid).select("id");
    rinfresca("preventivi","lavori","riepilogo");
    if(eAcc||!okAcc||!okAcc.length){toast("Collegato, ma il preventivo non risulta accettato: aggiornagli lo stato a mano");return;}
    if(typeof window.tiSpunta==="function")window.tiSpunta("Preventivo accettato",{sotto:"Collegato al lavoro"});else toast("Preventivo collegato ✔");
  }
  async function _prevCreaLavoro(id,p,tot){
    /* 21 ott 2026 — il lavoro nasceva senza indirizzo anche quando il cliente
       ce l'aveva: la Mappa restava vuota e il «Dove» andava riscritto a mano.
       Adesso si prende dalla scheda del cliente. */
    let dove="";
    if(p.cliente_id){
      const {data:c}=await sb.from("gest_clienti").select("indirizzo,cap,citta,prov").eq("id",p.cliente_id).eq("user_id",sbUid).maybeSingle();
      if(c){
        const luogo=[c.cap,c.citta].filter(x=>x&&String(x).trim()).join(" ")+(c.prov?" ("+c.prov+")":"");
        dove=[c.indirizzo,luogo].map(x=>String(x||"").trim()).filter(Boolean).join(", ");
      }
    }
    /* 19 nov 2026 (collaudo dello studio) — la PRATICA nasce senza data (come
       una pratica nuova dal modulo: con oggi, domani era gia' «In ritardo») e
       «Da preparare», cosi' il filtro «A che punto sta» la conta. */
    const _pro=ruoloUtente==='professionista';
    const _nuovo={user_id:sbUid,mestiere_id:curMestiere(),stato:"da_fare",
      /* 27 nov 2026 — anche il lavoro nasce senza data: con la data di oggi il
         giorno dopo era gia' «In ritardo». Sta in «Prossimi», la data la metti tu. */
      descrizione:p.titolo,dove:dove,data_prevista:null,cliente_id:p.cliente_id,importo:tot};
    if(_pro)_nuovo.pratica_stato="da_preparare";
    let {data:lav,error}=await sb.from("gest_lavori").insert(_nuovo).select("id").single();
    if(error&&_pro&&/pratica_stato/i.test(error.message||"")){
      delete _nuovo.pratica_stato;
      ({data:lav,error}=await sb.from("gest_lavori").insert(_nuovo).select("id").single());
    }
    if(error){toast("Errore: "+error.message);return;}
    const {data:okAcc,error:eAcc}=await sb.from("gest_preventivi").update({stato:"accettato",lavoro_id:lav.id}).eq("id",id).eq("user_id",sbUid).select("id");
    rinfresca("preventivi","lavori","riepilogo");
    if(eAcc||!okAcc||!okAcc.length){toast("Creato, ma il preventivo non risulta accettato: aggiornagli lo stato a mano");return;}
    const _msgL=ruoloUtente==='professionista'?"Pratica creata dal preventivo":"Lavoro creato dal preventivo";
    /* 28 nov 2026 (giro nuovo, sessione 7) — la spunta porta dentro la pratica
       appena nata: prima si restava nei Preventivi senza sapere dov'era finita. */
    if(typeof window.tiSpunta==="function")window.tiSpunta("Preventivo accettato",{sotto:_msgL,bott:_pro?"Apri la pratica":"Apri il lavoro",vai:()=>{try{window.apriCosa?window.apriCosa("lav",lav.id):null;}catch(_){}}});else toast(_msgL+" ✔");
  }

  /* ===== 9 agosto 2026 — CREDITI FORMATIVI (CFP) =====
     Ingegneri, architetti, geometri e periti sono OBBLIGATI a fare corsi ogni
     anno per restare iscritti all'albo. Quasi tutti perdono il conto e a
     dicembre si trovano scoperti. Qui si segna un corso alla volta e il
     gestionale dice a che punto sei e quanti te ne mancano.
     Nessun mestiere_id: l'obbligo è della PERSONA iscritta all'albo, non del
     reparto, quindi i corsi si vedono uguali da tutti i reparti.
     Tabella: sql/gest-ore-e-crediti.sql. Se manca, la sezione lo dice. */
  const CRED_TIPI=["Aggiornamento professionale","Deontologia","Sicurezza",
                   "Corso abilitante","Seminario / convegno","Altro"];
  let credCache=[], credAnno=null, credObiettivo=30, credReg=null;

  /* ===== 20 nov 2026 (si' di Alex, foto prima) — COME CONTA IL TUO ORDINE =====
     Geometri e architetti contano i crediti su TRE anni, non su uno: il
     riquadro diceva «ti mancano 15,5 per chiudere il 2026» a chi aveva 48,5
     su 60 del triennio. Adesso si sceglie l'Ordine (riempie i numeri) e si
     possono cambiare: vale il regolamento del proprio Ordine.
     Numeri controllati il 20 nov 2026: geometri 60 in 3 anni (6 deontologia),
     architetti 60 in 3 anni (12 deontologia), ingegneri almeno 30.
     Colonne: gest_azienda.cfp_ordine / cfp_periodo (1 o 3) / cfp_inizio /
     cfp_deont (sql/2026-11-20-crediti-triennio-attestato.sql). Periodo vuoto
     = conto dell'anno con cfp_obiettivo, come prima. */
  const CRED_ORDINI={
    geometri:  {lab:"Collegio dei Geometri",   periodo:3, ob:60, deont:6},
    architetti:{lab:"Ordine degli Architetti", periodo:3, ob:60, deont:12},
    ingegneri: {lab:"Ordine degli Ingegneri",  periodo:1, ob:30, deont:null},
    periti:    {lab:"Periti industriali",      periodo:null},
    altro:     {lab:"Altro",                   periodo:null}
  };
  function credRegolaDa(az){
    const r={
      ordine:(az&&az.cfp_ordine)||"",
      periodo:(az&&+az.cfp_periodo===3)?3:1,
      obiettivo:(az&&+az.cfp_obiettivo>0)?+az.cfp_obiettivo:30,
      inizio:(az&&+az.cfp_inizio>1990)?+az.cfp_inizio:null,
      deont:(az&&az.cfp_deont!=null&&az.cfp_deont!==""&&+az.cfp_deont>=0)?+az.cfp_deont:null
    };
    if(r.periodo===3&&!r.inizio)r.inizio=+todayStr().slice(0,4);
    return r;
  }
  async function credLeggiRegola(){
    try{
      const {data:az,error}=await sb.from("gest_azienda").select("*").eq("user_id",sbUid).maybeSingle();
      if(error)return credRegolaDa(null);
      return credRegolaDa(az);
    }catch(e){ return credRegolaDa(null); }
  }
  /* gli anni del periodo che contiene «anno» */
  function credPeriodoDi(reg,anno){
    anno=+anno;
    if(reg.periodo!==3)return {da:anno,a:anno};
    const da=reg.inizio+3*Math.floor((anno-reg.inizio)/3);
    return {da:da,a:da+2};
  }
  /* UN conto solo: lo usano la sezione, il Riepilogo e lo Scadenzario.
     Un corso con la data nel futuro e' «in programma»: non conta ancora. */
  function credConto(corsi,reg,anno){
    const oggi=todayStr(), p=credPeriodoDi(reg,anno);
    const dentro=c=>{const y=+String(c.data||"").slice(0,4);return y>=p.da&&y<=p.a;};
    const L=(corsi||[]).filter(dentro);
    const fatto=c=>String(c.data||"")<=oggi;
    const LF=L.filter(fatto);
    const somma=A=>A.reduce((t,c)=>t+(+c.crediti||0),0);
    const fatti=Math.round(somma(LF)*100)/100;
    const deont=Math.round(somma(LF.filter(c=>c.tipo==="Deontologia"))*100)/100;
    const perAnno={};
    for(let y=p.da;y<=p.a;y++)perAnno[y]=0;
    LF.forEach(function(c){const y=+String(c.data).slice(0,4);perAnno[y]=Math.round(((perAnno[y]||0)+(+c.crediti||0))*100)/100;});
    const mancano=Math.max(0,Math.round((reg.obiettivo-fatti)*100)/100);
    const mancaDeont=reg.deont!=null?Math.max(0,Math.round((reg.deont-deont)*100)/100):0;
    const scade=p.a+"-12-31";
    const giorni=Math.round((new Date(scade+"T12:00:00")-new Date(oggi+"T12:00:00"))/864e5);
    /* l'avviso si accende da ottobre dell'ultimo anno del periodo */
    const avviso=oggi>=(p.a+"-10-01")&&oggi<=scade&&(mancano>0||mancaDeont>0);
    return {da:p.da,a:p.a,fatti:fatti,deont:deont,inProgramma:Math.round(somma(L.filter(c=>!fatto(c)))*100)/100,
      perAnno:perAnno,mancano:mancano,mancaDeont:mancaDeont,scade:scade,giorni:giorni,avviso:avviso};
  }
  function credOrdineLab(reg){ const o=CRED_ORDINI[reg.ordine]; return (o&&reg.ordine!=="altro")?o.lab:""; }

  async function renderCrediti(){
    const box=$("#cred-list");if(!box)return;
    if(!sb||!sbUid){box.innerHTML="";return;}
    const {data,error}=await sb.from("gest_crediti")
      .select("*").eq("user_id",sbUid)
      .order("data",{ascending:false});
    if(error){
      $("#cred-riass").innerHTML="";
      /* 12 nov 2026 (terzo giro) — regole 20 e 23: senza rete niente «esegui
         il file sql»; quella frase resta solo se la tabella manca davvero. */
      const _credManca=/42P01|PGRST205|does not exist|schema cache/i.test(String(error.code||"")+" "+String(error.message||""));
      if(!_credManca&&typeof nonLettaHTML==="function"){box.innerHTML=nonLettaHTML("i crediti formativi","crediti");return;}
      box.innerHTML=tabVuoto("Serve un aggiornamento del database",
        "Per tenere il registro dei crediti formativi esegui sql/gest-ore-e-crediti.sql su Supabase (SQL Editor → Run). Poi ricarica la pagina.",
        _SVGV+'<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>');
      return;
    }
    credCache=data||[];
    const reg=await credLeggiRegola();
    credReg=reg; credObiettivo=reg.obiettivo;

    const anni=[...new Set(credCache.map(c=>String(c.data||"").slice(0,4)).filter(Boolean))].sort().reverse();
    const annoOggi=todayStr().slice(0,4);
    if(!credAnno)credAnno=anni.includes(annoOggi)?annoOggi:(anni[0]||annoOggi);
    const L=credCache.filter(c=>String(c.data||"").slice(0,4)===credAnno);
    const _oggiCr=todayStr();
    const _giaFatto=c=>String(c.data||"")<=_oggiCr;
    const K=credConto(credCache,reg,credAnno);
    const _n2=v=>String(Math.round(v*100)/100).replace(".",",");
    const perc=reg.obiettivo?Math.min(100,Math.round(K.fatti/reg.obiettivo*100)):0;
    const tri=reg.periodo===3;
    const ordLab=credOrdineLab(reg);

    /* i crediti per tipo del periodo (12 ago 2026: il campo «Tipo» non lo contava nessuno) */
    const perTipo={};
    credCache.filter(c=>{const y=+String(c.data||"").slice(0,4);return y>=K.da&&y<=K.a&&_giaFatto(c);})
      .forEach(function(c){const t=(c.tipo||"Altro");perTipo[t]=(perTipo[t]||0)+(+c.crediti||0);});
    const rigaTipi=Object.keys(perTipo).filter(t=>perTipo[t]>0).sort((a,b)=>perTipo[b]-perTipo[a])
      .map(t=>'<span class="cred-tipo">'+esc(t)+': <b>'+_n2(perTipo[t])+'</b></span>').join("");
    const rigaAnni=tri?Object.keys(K.perAnno).map(y=>'<span class="cred-tipo">'+y+': <b>'+_n2(K.perAnno[y])+'</b></span>').join(""):"";

    const aPosto=K.mancano===0&&K.mancaDeont===0;
    const tono=aPosto?"ok":(K.avviso?"err":"attesa");
    const titolo=tri?("Triennio "+K.da+" – "+K.a+(ordLab?" · "+ordLab:"")):(ordLab?("Il "+credAnno+" · "+ordLab):"");
    let msg;
    if(K.giorni<0){
      msg=aPosto?((tri?"Triennio "+K.da+" – "+K.a:"Il "+credAnno)+": eri a posto.")
        :((tri?"Triennio "+K.da+" – "+K.a:"Il "+credAnno)+" chiuso: mancavano <b>"+_n2(K.mancano)+" crediti</b>.");
    }else if(K.mancano===0){
      msg=tri?"Crediti del triennio raggiunti.":"Obiettivo "+credAnno+" raggiunto: sei a posto.";
    }else{
      msg="Ti mancano <b>"+_n2(K.mancano)+" crediti</b> entro il <b>"+fdate(K.scade)+"</b>"
        +(K.giorni>=0?" (fra "+K.giorni+(K.giorni===1?" giorno":" giorni")+")":"")+".";
    }
    if(reg.deont!=null){
      msg+='<br>Deontologia: <b>'+_n2(K.deont)+' di '+_n2(reg.deont)+'</b>'
        +(K.mancaDeont>0?' — te ne '+(K.mancaDeont===1?'manca':'mancano')+' <b>'+_n2(K.mancaDeont)+'</b>.':' ✓');
    }else if(K.deont===0&&K.fatti>0){
      msg+='<br>Attenzione: non hai <b>nessun credito di Deontologia</b>. Quasi tutti gli Ordini ne chiedono una quota a parte: controlla il regolamento del tuo.';
    }
    if(K.inProgramma>0)msg+='<br>In programma: <b>'+_n2(K.inProgramma)+' CFP</b> di corsi non ancora fatti. Li conto il giorno del corso.';

    $("#cred-riass").innerHTML=
      '<div class="cred-box cred-'+tono+'">'
      +(titolo?'<div class="cred-per">'+esc(titolo)+'</div>':'')
      +'<div class="cred-testa"><div class="cred-num">'+_n2(K.fatti)+' <small>di '+_n2(reg.obiettivo)+' CFP</small></div>'
      /* 28 nov 2026 (sessione 9): senza Ordine scelto il conto e' quello di partenza (30 l'anno, la
         regola degli ingegneri): un geometra vedeva «0 di 30». Prima la domanda. */
      +'<button type="button" class="'+(reg.ordine?'btn':'btn-primary')+' cred-cambia" data-action="cred-traguardo">'+(reg.ordine?'Come conta il tuo Ordine':'Scegli il tuo Ordine')+'</button></div>'
      +(reg.ordine?'':'<div class="cred-msg cred-ordine">Ogni Ordine conta i crediti in modo diverso: geometri e architetti <b>60 in tre anni</b>, ingegneri <b>30 l\'anno</b>. Scegli il tuo e il conto qui sotto si mette a posto da solo.</div>')
      +'<div class="cred-barra"><span style="width:'+perc+'%"></span></div>'
      +'<div class="cred-msg">'+msg+'</div>'
      +(rigaAnni?'<div class="cred-tipi">'+rigaAnni+'</div>':'')
      +(rigaTipi?'<div class="cred-tipi">'+rigaTipi+'</div>':'')
      +'<div class="cred-anni">'+(anni.length?anni:[annoOggi]).map(function(a){
          return '<button type="button" class="chip'+(a===credAnno?' on':'')+'" data-action="cred-anno" data-v="'+a+'">'+a+'</button>';
        }).join("")+'</div>'
      +'</div>';

    const attBtn=c=>c.attestato_path
      ? {lab:"📎 Attestato",action:"cred-att",data:{id:c.id}}
      : {lab:"+ Attestato",action:"edit-cred",data:{id:c.id}};
    renderTabella({
      id:"cred", box:"#cred-list",
      viste:"#cred-viste", visteDef:[], vista:"", conta:{}, azioneVista:"",
      vuoto:tabVuoto("Nessun corso segnato nel "+credAnno,
        "Ogni volta che fai un corso segnalo qui con la data e i crediti: a dicembre sai già se sei a posto, senza rincorrere gli attestati.",
        _SVGV+'<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
        {t:"+ Segna il primo corso",a:"new-cred"}),
      colonne:[{lab:"Corso",w:"38%"},{lab:"Ente",w:"24%",cls:"c-chi"},
               {lab:"Tipo",w:"18%",cls:"c-cli"},{lab:"Crediti",w:"10%"},{lab:"Quando",w:"10%"}],
      righe:L.map(function(c){
        return {
          id:c.id,
          click:{action:"edit-cred",data:{id:c.id}},
          celle:[
            '<span class="lav-bar '+(_giaFatto(c)?'fatto':'in_corso')+'"></span><span class="c-nome">'+esc(c.titolo||"Corso")+'</span>'
              +(c.attestato_path?' <span title="Attestato allegato">📎</span>':'')
              +(_giaFatto(c)?'':' <span class="stato" style="background:var(--info-bg);color:var(--info)">In programma</span>'),
            esc(c.ente||"—"),
            esc(c.tipo||"—"),
            '<b>'+String(+c.crediti||0).replace(".",",")+'</b>',
            fdate(c.data)
          ],
          menu:[
            {lab:"✏ Modifica",action:"edit-cred",data:{id:c.id}},
            attBtn(c),
            {lab:"🗑 Elimina",action:"del-cred",data:{id:c.id},del:true}
          ]
        };
      }),
      cards:()=>L.map(function(c){
        return schedaJob({
          tono:"t-ok", titolo:esc(c.titolo||"Corso")+(c.attestato_path?' <span title="Attestato allegato">📎</span>':''),
          destra:_giaFatto(c)
            ?'<span class="stato" style="background:var(--ok-bg);color:var(--ok)">'+String(+c.crediti||0).replace(".",",")+' CFP</span>'
            :'<span class="stato" style="background:var(--info-bg);color:var(--info)">In programma · '+String(+c.crediti||0).replace(".",",")+' CFP</span>',
          meta:[c.ente?"🏛 "+esc(c.ente):"", c.tipo?"📚 "+esc(c.tipo):"", "📅 "+fdate(c.data)],
          nota:c.note?"📝 "+esc(c.note):"",
          azioni:[
            {lab:"✏ Modifica",action:"edit-cred",data:{id:c.id}},
            attBtn(c),
            {lab:"🗑 Elimina",action:"del-cred",data:{id:c.id},del:true}
          ]});
      }).join("")
    });
  }

  /* ===== 20 nov 2026 — «COME CONTA IL TUO ORDINE» (era «Cambia il traguardo») ===== */
  async function credTraguardo(){
    const reg=credReg||await credLeggiRegola();
    const anno=credAnno||todayStr().slice(0,4);
    const ordOpts='<option value="">— scegli —</option>'+Object.keys(CRED_ORDINI).map(k=>
      '<option value="'+k+'"'+(reg.ordine===k?' selected':'')+'>'+esc(CRED_ORDINI[k].lab)+'</option>').join("");
    openSheetGrande("Come conta il tuo Ordine",
      '<div class="sh-cols"><div class="sh-col">'
      +'<div class="sh-b">'
      +'<div class="sh-tit">Il tuo Ordine</div>'
      +'<div class="field"><label>Sei iscritto a</label><select id="cr-ord">'+ordOpts+'</select></div>'
      +'<div class="field"><label>Come si contano i crediti</label><select id="cr-per">'
      +'<option value="3"'+(reg.periodo===3?' selected':'')+'>In tre anni (triennio)</option>'
      +'<option value="1"'+(reg.periodo!==3?' selected':'')+'>Ogni anno</option></select></div>'
      +'<div class="row2">'
      +'<div class="field" id="cr-ini-f"><label>Il triennio comincia nel</label><input type="text" inputmode="numeric" id="cr-ini"'+_noAuto()+' value="'+(reg.inizio||anno)+'"></div>'
      +'<div class="field"><label>Crediti da fare</label><input type="text" inputmode="decimal" id="cr-trag"'+_noAuto()+' value="'+String(reg.obiettivo).replace(".",",")+'"></div>'
      +'</div>'
      +'<div class="field"><label>Di cui di Deontologia</label><input type="text" inputmode="decimal" id="cr-deo"'+_noAuto()+' value="'+(reg.deont!=null?String(reg.deont).replace(".",","):"")+'" placeholder="Lascia vuoto se non serve" style="max-width:220px"></div>'
      +'<p class="sh-nota" style="margin-bottom:0">Scegliendo l\'Ordine i numeri si mettono da soli: geometri e architetti <b>60 in tre anni</b>, ingegneri <b>almeno 30</b>. Puoi cambiarli: vale il regolamento del tuo Ordine.</p>'
      +'</div>'
      +'</div><div class="sh-col">'
      +'<div class="sh-b">'
      +'<div class="sh-tit" id="cr-trag-tit"></div>'
      +'<div class="prev-somma" id="cr-trag-conto" style="text-align:left;line-height:1.9"></div>'
      +'</div>'
      +'</div></div>',
      '<button class="btn b-cancel" data-action="close">Annulla</button>'
      +'<button class="btn-primary b-save" data-action="save-cred-traguardo">Salva</button>');
    const leggi=function(){
      const per=+($("#cr-per")||{}).value===3?3:1;
      const ini=parseInt(($("#cr-ini")||{}).value,10);
      const ob=_numIt("#cr-trag"), deTxt=(($("#cr-deo")||{}).value||"").trim(), de=_numIt("#cr-deo");
      return {ordine:($("#cr-ord")||{}).value||"", periodo:per, inizio:(ini>1990&&ini<2200)?ini:+anno,
        obiettivo:(ob>0?ob:0), deont:(deTxt===""?null:de)};
    };
    const conto=function(){
      const box=$("#cr-trag-conto"); if(!box)return;
      const r=leggi();
      const f=$("#cr-ini-f"); if(f)f.style.display=r.periodo===3?"":"none";
      const K=credConto(credCache,Object.assign({},r,{obiettivo:r.obiettivo||0,deont:(r.deont!=null&&r.deont>=0)?r.deont:null}),anno);
      const n=v=>String(Math.round(v*100)/100).replace(".",",");
      const riga=(a,b)=>'<div style="display:flex;justify-content:space-between;gap:12px"><span>'+a+'</span><strong>'+b+'</strong></div>';
      const t=$("#cr-trag-tit"); if(t)t.textContent=r.periodo===3?("Il triennio "+K.da+" – "+K.a):("Il "+anno);
      box.innerHTML=riga("Crediti fatti",n(K.fatti)+" CFP")
        +riga("Traguardo",r.obiettivo>0?n(r.obiettivo)+" CFP":"—")
        +riga(r.obiettivo>0&&K.mancano===0?"Sei a posto":"Ti mancano",r.obiettivo>0?(K.mancano===0?"✓":n(K.mancano)+" CFP"):"—")
        +(r.deont!=null&&r.deont>=0?riga("Deontologia",n(K.deont)+" di "+n(r.deont)):"")
        +riga("Scade il",fdate(K.scade));
    };
    conto();
    const sel=$("#cr-ord");
    if(sel)sel.addEventListener("change",function(){
      const o=CRED_ORDINI[sel.value];
      if(o&&o.periodo){
        $("#cr-per").value=String(o.periodo);
        $("#cr-trag").value=String(o.ob);
        $("#cr-deo").value=o.deont!=null?String(o.deont):"";
      }
      conto();
    });
    ["#cr-per","#cr-ini","#cr-trag","#cr-deo"].forEach(function(q){
      const el=$(q); if(el){el.addEventListener("input",conto);el.addEventListener("change",conto);}
    });
  }
  let _credTragSalvo=false;
  async function saveCredTraguardo(){
    if(!sbUid){toast("Devi essere loggato");return;}
    if(_credTragSalvo)return;
    const _manca=(sel,dice)=>{ if(typeof campoManca==="function")campoManca(sel,dice); else toast(dice); };
    const per=+($("#cr-per")||{}).value===3?3:1;
    const ini=parseInt(($("#cr-ini")||{}).value,10);
    const ob=_numIt("#cr-trag");
    const deTxt=(($("#cr-deo")||{}).value||"").trim(), de=_numIt("#cr-deo");
    if(!(ob>0&&ob<1000)){_manca("#cr-trag","Mancano i crediti da fare: scrivi un numero, per esempio 60.");return;}
    if(per===3&&!(ini>1990&&ini<2200)){_manca("#cr-ini","Scrivi l'anno in cui comincia il triennio, per esempio 2026.");return;}
    if(deTxt!==""&&(de==null||de<0||de>ob)){_manca("#cr-deo","La deontologia va scritta con un numero, non più alto dei crediti da fare.");return;}
    const row={user_id:sbUid,cfp_obiettivo:Math.round(ob),cfp_periodo:per,cfp_inizio:per===3?ini:null,
      cfp_deont:deTxt===""?null:de,cfp_ordine:($("#cr-ord")||{}).value||null};
    _credTragSalvo=true;
    try{
      const {data,error}=await sb.from("gest_azienda").upsert(row,{onConflict:"user_id"}).select("user_id");
      if(error){toast("Errore: "+error.message);return;}
      if(!data||!data.length){toast("Non salvato: nessuna riga modificata");return;}
      credReg=null;
      closeSheet();renderCrediti();
      if(typeof rinfresca==="function")rinfresca("riepilogo","scadenzario");
      toast(per===3?("Salvato: "+row.cfp_obiettivo+" CFP in tre anni ✔"):("Salvato: "+row.cfp_obiettivo+" CFP all'anno ✔"));
    }finally{_credTragSalvo=false;}
  }

  /* ===== 20 nov 2026 (si' di Alex) — L'ATTESTATO DEL CORSO =====
     Un PDF o una foto, nel deposito «gestionale-foto», cartella
     <utente>/attestati/ (chiusa ai collaboratori: gest_puo_file). Il file si
     carica DOPO aver salvato il corso: se non entra, il corso resta e lo si dice. */
  const CRED_ATT_MAX=10*1024*1024;
  let credAttTogli=false;
  function credAttestatoHTML(c){
    const ha=c&&c.attestato_path;
    return '<div class="field"><label>Attestato (PDF o foto)</label>'
      +(ha?'<div id="cr-att-ora" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px">'
        +'<span style="font-size:15px">📎 '+esc(c.attestato_nome||"attestato")+'</span>'
        +'<button type="button" class="btn" data-action="cred-att" data-id="'+esc(String(c.id))+'">Apri</button>'
        +'<button type="button" class="btn" id="cr-att-togli">Togli</button></div>':'')
      +'<input type="file" id="cr-att" accept="application/pdf,image/*">'
      +'<p class="sh-nota" style="margin:6px 0 0">'+(ha?'Sceglierne un altro sostituisce questo.':'Così, se l\'Ordine te lo chiede, lo trovi qui.')+'</p>'
      +'</div>';
  }
  function credAttEstensione(f){
    const m=/\.([a-z0-9]{1,5})$/i.exec(f.name||""); if(m)return m[1].toLowerCase();
    if(/pdf/.test(f.type))return "pdf"; if(/png/.test(f.type))return "png"; return "jpg";
  }
  function credAttControlla(f){
    if(!f)return null;
    if(!f.size)return "Il file è vuoto.";
    if(f.size>CRED_ATT_MAX)return "Il file è troppo grande: al massimo 10 MB.";
    if(!(/^application\/pdf$|^image\//.test(f.type)||/\.(pdf|jpe?g|png|webp|heic)$/i.test(f.name||"")))return "Va bene un PDF o una foto.";
    return null;
  }
  async function credAttSalva(id,vecchio){
    const inp=$("#cr-att"), f=inp&&inp.files&&inp.files[0];
    if(f){
      const path=sbUid+"/attestati/"+id+"-"+Date.now()+"."+credAttEstensione(f);
      const {error:up}=await sb.storage.from("gestionale-foto").upload(path,f,{contentType:f.type||undefined});
      if(up)return "Corso salvato, ma l'attestato non è entrato: "+((typeof traduciErrore==="function")?traduciErrore(up.message):up.message);
      const {data:ok,error:e2}=await sb.from("gest_crediti").update({attestato_path:path,attestato_nome:String(f.name||"attestato").slice(0,120)})
        .eq("id",id).eq("user_id",sbUid).select("id");
      if(e2||!ok||!ok.length){ try{await sb.storage.from("gestionale-foto").remove([path]);}catch(_){} return "Corso salvato, ma l'attestato non è entrato: riprova."; }
      if(vecchio){ try{await sb.storage.from("gestionale-foto").remove([vecchio]);}catch(_){} }
      return null;
    }
    if(credAttTogli&&vecchio){
      const {data:ok,error}=await sb.from("gest_crediti").update({attestato_path:null,attestato_nome:null})
        .eq("id",id).eq("user_id",sbUid).select("id");
      if(error||!ok||!ok.length)return "Corso salvato, ma l'attestato non è stato tolto: riprova.";
      try{await sb.storage.from("gestionale-foto").remove([vecchio]);}catch(_){}
    }
    return null;
  }
  async function credApriAttestato(id){
    let c=credCache.find(x=>String(x.id)===String(id));
    if(!c||!c.attestato_path){
      const {data}=await sb.from("gest_crediti").select("*").eq("id",id).eq("user_id",sbUid).maybeSingle();
      c=data;
    }
    if(!c||!c.attestato_path){toast("Questo corso non ha l'attestato.");return;}
    const w=window.open("","_blank");
    const {data,error}=await sb.storage.from("gestionale-foto").createSignedUrl(c.attestato_path,3600);
    if(error||!data||!data.signedUrl){ if(w)w.close(); toast("Non riesco ad aprire l'attestato: riprova."); return; }
    if(w)w.location.href=data.signedUrl; else location.href=data.signedUrl;
  }
  /* aperto da fuori (ricerca in alto, Scadenzario): credCache puo' essere vuota */
  async function credApri(id){
    let c=credCache.find(x=>String(x.id)===String(id));
    if(!c){
      const {data,error}=await sb.from("gest_crediti").select("*").eq("id",id).eq("user_id",sbUid).maybeSingle();
      if(error||!data){toast("Non trovo questo corso: forse è nel Cestino.");return;}
      c=data;
    }
    return credForm(c);
  }

  function credForm(c){
    const isNew=!c;c=c||{};
    credAttTogli=false;
    const tipoOpts=CRED_TIPI.map(t=>'<option value="'+esc(t)+'" '+(t===c.tipo?'selected':'')+'>'+esc(t)+'</option>').join("");
    openSheetGrande(isNew?"Nuovo corso":"Modifica corso",
      '<div class="sh-cols"><div class="sh-col">'
      +'<div class="sh-b">'
      +'<div class="sh-tit">Il corso</div>'
      +'<div class="field"><label>Titolo</label><input id="cr-tit" value="'+esc(c.titolo||"")+'" placeholder="Es. Aggiornamento sicurezza 40 ore"></div>'
      +'<div class="field"><label>Ente che lo ha organizzato</label><input id="cr-ente" value="'+esc(c.ente||"")+'" placeholder="Es. Collegio dei Geometri di Rieti"></div>'
      +'<div class="field"><label>Tipo</label><select id="cr-tipo">'+tipoOpts+'</select></div>'
      +'</div>'
      +'</div><div class="sh-col">'
      +'<div class="sh-b">'
      +'<div class="sh-tit">Quando e quanto</div>'
      +'<div class="row2">'
      +'<div class="field"><label>Data</label><input type="date" id="cr-data" value="'+(c.data||todayStr())+'"></div>'
      /* 12 agosto 2026 (sera) — casella di testo letta da _numIt: «2,5» e «2.5» vanno bene tutti e due */
      +'<div class="field"><label>Crediti (CFP)</label><input type="text" inputmode="decimal" id="cr-cfp"'+_noAuto()+' value="'+(c.crediti!=null?String(c.crediti).replace(".",","):"")+'" placeholder="Es. 2,5"></div></div>'
      +credAttestatoHTML(c)
      +'<div class="field"><label>Note</label><textarea id="cr-note" placeholder="Numero attestato, dove l\'hai salvato...">'+esc(c.note||"")+'</textarea></div>'
      +'<p class="sh-nota" style="margin-bottom:0">Il traguardo si cambia in cima alla sezione, con «Come conta il tuo Ordine».</p>'
      +'</div>'
      +'</div></div>',
      ctrTastoHTML('corso')
      +'<button class="btn b-cancel" data-action="close">Annulla</button>'
      +'<button class="btn-primary b-save" data-action="save-cred" data-id="'+(c.id||"")+'">'+(isNew?"Aggiungi":"Salva")+'</button>');
    ctrAscolta('corso');
    const tg=$("#cr-att-togli");
    if(tg)tg.addEventListener("click",function(){
      credAttTogli=true;
      const o=$("#cr-att-ora"); if(o)o.innerHTML='<span style="font-size:15px;color:var(--testo-2)">L\'attestato si toglie quando premi «Salva».</span>';
    });
  }

  let _credSalvo=false;
  async function saveCred(id){
    if(!sbUid){toast("Devi essere loggato");return;}
    if(_credSalvo)return;
    const titolo=$("#cr-tit").value.trim();
    /* 20 nov 2026 — la casella sbagliata diventa rossa (prima solo un
       messaggio), e i crediti non si salvano piu' negativi o a zero per
       sbaglio: «-3» e «due» passavano e diventavano -3 e 0. */
    const _manca=(sel,dice)=>{ if(typeof campoManca==="function")campoManca(sel,dice); else toast(dice); };
    if(!titolo){_manca("#cr-tit","Manca il titolo del corso.");return;}
    if(!$("#cr-data").value){_manca("#cr-data","Manca la data del corso. Senza, non entra in nessun anno.");return;}
    const _cfpTxt=($("#cr-cfp").value||"").trim(), _cfp=_numIt("#cr-cfp");
    if(!_cfpTxt){_manca("#cr-cfp","Mancano i crediti. Se il corso non ne dà, scrivi 0.");return;}
    if(_cfp==null){_manca("#cr-cfp","Scrivi i crediti con un numero: per esempio 2,5.");return;}
    if(_cfp<0){_manca("#cr-cfp","I crediti non possono essere sotto zero.");return;}
    const _f=$("#cr-att")&&$("#cr-att").files&&$("#cr-att").files[0];
    const _fErr=credAttControlla(_f);
    if(_fErr){_manca("#cr-att",_fErr);return;}
    const row={titolo, ente:$("#cr-ente").value.trim()||null,
      tipo:$("#cr-tipo")?$("#cr-tipo").value:null,
      data:$("#cr-data").value,
      crediti:_cfp,
      note:$("#cr-note").value.trim()||null};
    const vecchio=id?((credCache.find(x=>String(x.id)===String(id))||{}).attestato_path||null):null;
    _credSalvo=true;
    try{
      const {data,error}=id
        ?await sb.from("gest_crediti").update(row).eq("id",id).eq("user_id",sbUid).select("id")
        :await sb.from("gest_crediti").insert(Object.assign({user_id:sbUid},row)).select("id");
      if(error){toast("Errore: "+error.message);return;}
      if(!data||!data.length){toast("Non salvato: nessuna riga modificata");return;}
      const errAtt=await credAttSalva(data[0].id,vecchio);
      /* l'anno mostrato segue il corso appena segnato, se no sembra sparito */
      credAnno=String(row.data).slice(0,4);
      closeSheet();renderCrediti();
      if(typeof rinfresca==="function")rinfresca("riepilogo","scadenzario");
      if(errAtt)toast(errAtt);
      else toast(id?"Aggiornato ✔":"Corso segnato ✔");
    }finally{_credSalvo=false;}
  }
  /* funzione a parte: il gestore dei clic di questo blocco NON è async,
     quindi l'await deve stare qui dentro */
  async function delCred(id){
    if(!sbUid){toast("Devi essere loggato");return;}
    /* 13 nov 2026 (quarto giro) — la domanda dice QUALE corso */
    const _cr=credCache.find(x=>String(x.id)===String(id));
    if(!(await window.chiediVia(_cr&&_cr.titolo?("il corso «"+String(_cr.titolo).slice(0,80)+"»"):"questo corso",true,"Lo riprendi dal Cestino quando vuoi.")))return;
    const {data,error}=await sb.from("gest_crediti").delete().eq("id",id).eq("user_id",sbUid).select("id");
    if(error){toast("Errore: "+error.message);return;}
    if(!data||!data.length){toast("Non eliminato: nessuna riga rimossa");return;}
    renderCrediti();
    if(typeof rinfresca==="function")rinfresca("riepilogo","scadenzario");
    toast((window.cestinoAttivo&&window.cestinoAttivo())?"Corso nel cestino: lo riprendi da lì":"Corso eliminato");
  }


/* 7 nov 2026 — la descrizione della voce va a capo invece di essere tagliata
   (era una casella di una riga: le descrizioni lunghe del prezzario non si
   leggevano). Cresce da sola; Invio non va a capo, come prima. */
(function(){
  function alza(t){
    /* stessa grandezza delle caselle quantita' e prezzo accanto */
    const q=t.parentElement&&t.parentElement.querySelector(".pr-qta");
    if(q){ try{ t.style.fontSize=getComputedStyle(q).fontSize; }catch(_){} }
    t.style.height="auto"; t.style.height=(t.scrollHeight+2)+"px";
  }
  document.addEventListener("input",function(e){ const t=e.target; if(t&&t.matches&&t.matches("textarea.pr-desc"))alza(t); });
  document.addEventListener("keydown",function(e){ const t=e.target; if(e.key==="Enter"&&t&&t.matches&&t.matches("textarea.pr-desc"))e.preventDefault(); });
  new MutationObserver(function(){
    document.querySelectorAll("textarea.pr-desc:not([data-alto])").forEach(function(t){ t.setAttribute("data-alto","1"); requestAnimationFrame(function(){alza(t);}); });
  }).observe(document.documentElement,{childList:true,subtree:true});
})();
