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
  var PEZZI={
    "computo-pdf":{
      src:"/js/gest-computo-pdf.js?v=13dic-lazy",
      fn:["compImporta","compImportaPdf","_compScriviVoci","compPdfMetti","compPrezziDaPrezzario",
          "computoListaGara","computoPdf","cronoPdf","variantePdf","analisiPdf"],
      sezioni:["computi","sal","prezzario"]
    }
  };
  var promesse={};
  function caricaPezzo(nome){
    var P=PEZZI[nome]; if(!P) return Promise.resolve(false);
    if(P.pronto) return Promise.resolve(true);
    if(promesse[nome]) return promesse[nome];
    promesse[nome]=new Promise(function(risolvi){
      var s=document.createElement("script");
      s.src=P.src;
      s.onload=function(){ P.pronto=true; risolvi(true); };
      /* senza linea: si riprova al clic dopo */
      s.onerror=function(){ s.remove(); delete promesse[nome]; risolvi(false); };
      document.head.appendChild(s);
    });
    return promesse[nome];
  }
  window.caricaPezzo=caricaPezzo;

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
