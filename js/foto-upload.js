/* ============================================================
   TrovaImpresa — preparazione dei file prima dell'upload
   Usata da: gestionale (bucket gestionale-foto), loghi-imprese,
   foto-lavori, cantieri-foto, registrazione-*.html

   Perché esiste: fino a luglio 2026 le foto andavano su a piena
   risoluzione. Una foto da telefono occupa 3-5 MB, e il piano free di
   Supabase da' 1 GB in tutto: bastavano 200 foto per riempirlo.
   La compressione c'era gia' (compress(), lato lungo 1200) ma la usava
   solo il vecchio flusso locale, non i due percorsi che caricano davvero.
   Ad agosto 2026 è stata agganciata anche a loghi/foto-lavori/cantieri,
   che fino ad allora caricavano il file grezzo (i loghi arrivavano
   a 800-900 KB l'uno).

   Regole (una sola implementazione per tutti i punti di upload):
   - oltre 15 MB si rifiuta, con un messaggio leggibile
   - se NON è un'immagine (il PDF della fattura) passa intatto
   - default: le immagini scendono a 1600px sul lato lungo, JPEG 0.75
     (1600 e non 1200: in cantiere serve leggere i dettagli)
   - per i loghi si passano opzioni diverse (400px, WebP): il JPEG
     perderebbe la trasparenza dei loghi con sfondo trasparente
   - se la compressione fallisce si carica l'originale, non si
     fa fallire l'upload

   Uso base (foto, 1600px JPEG — invariato):
     const p = await preparaFileUpload(file);
     if(p.errore){ toast(p.errore); return; }
     // p.file = Blob (o il File originale), p.nome = nome da usare nel path

   Uso con opzioni (es. loghi, 400px WebP):
     const p = await preparaFileUpload(file, { lato: 400, qualita: 0.82, formato: 'webp' });
   ============================================================ */
(function(){
  var LATO_DEFAULT    = 1600;             /* px sul lato lungo */
  var QUALITA_DEFAULT = 0.75;             /* qualità di default */
  var MAX_BYTE        = 15 * 1024 * 1024; /* 15 MB: file ricevuto dal bucket (dopo la compressione) e PDF */
  var MAX_BYTE_FOTO   = 40 * 1024 * 1024; /* 21 ott 2026: le FOTO possono essere originali piu' grandi, si riducono prima dell'invio */

  function eImmagine(file){
    return !!(file && file.type && file.type.indexOf("image/") === 0);
  }

  /* Il nome cambia estensione: dopo il canvas il contenuto è in un altro
     formato anche se l'originale era .png o .heic. Lasciare la vecchia
     estensione produrrebbe file che il browser poi rifiuta di mostrare. */
  function nomeConEstensione(nome, ext){
    return String(nome || "foto").replace(/\.[^.]+$/, "") + "." + ext;
  }

  function comprimiImmagine(file, lato, qualita, mime){
    return new Promise(function(risolvi, rifiuta){
      var rd = new FileReader(), img = new Image();
      rd.onerror = rifiuta;
      rd.onload = function(){
        img.onerror = rifiuta;   /* HEIC su browser che non lo sa leggere finisce qui */
        img.onload = function(){
          try{
            var w = img.width, h = img.height;
            if(!w || !h) return rifiuta(new Error("immagine senza dimensioni"));
            if(w > h){ if(w > lato){ h = Math.round(h * lato / w); w = lato; } }
            else     { if(h > lato){ w = Math.round(w * lato / h); h = lato; } }
            var cv = document.createElement("canvas");
            cv.width = w; cv.height = h;
            cv.getContext("2d").drawImage(img, 0, 0, w, h);
            cv.toBlob(function(blob){
              if(!blob) return rifiuta(new Error("toBlob vuoto"));
              risolvi(blob);
            }, mime, qualita);
          }catch(e){ rifiuta(e); }
        };
        img.src = rd.result;
      };
      rd.readAsDataURL(file);
    });
  }

  /* Ritorna {errore} oppure {file, nome, compressa, byteOrig, byteFin}.
     opts (tutti facoltativi): { lato, qualita, formato: 'jpeg'|'webp' } */
  async function preparaFileUpload(file, opts){
    if(!file) return { errore: "Nessun file da caricare" };

    var lato    = (opts && opts.lato)    || LATO_DEFAULT;
    var qualita = (opts && opts.qualita) || QUALITA_DEFAULT;
    var formato = (opts && opts.formato) || "jpeg";
    var ext     = formato === "webp" ? "webp" : "jpg";
    var mime    = formato === "webp" ? "image/webp" : "image/jpeg";

    /* il limite vale sull'originale: è li' che si difende la connessione
       di chi carica dal cantiere, non solo lo spazio nel bucket */
    var maxOrig = eImmagine(file) ? MAX_BYTE_FOTO : MAX_BYTE;
    if(file.size > maxOrig){
      return { errore: (eImmagine(file) ? "Foto" : "File") + " troppo grande, massimo " + (eImmagine(file) ? "40" : "15") + " MB" };
    }

    var intatto = { file: file, nome: file.name, compressa: false,
                    byteOrig: file.size, byteFin: file.size };
    /* se la foto non si riduce e il bucket accetta al massimo 15 MB, si dice
       all'utente cosa fare invece di mandare un upload che fallisce */
    function intatto_o_errore(){
      if(eImmagine(file) && file.size > MAX_BYTE){
        return { errore: "Questa foto non si riesce a ridurre e pesa più di 15 MB. Dal telefono salvala come JPG (o fai una foto più piccola) e riprova." };
      }
      return intatto;
    }
    if(!eImmagine(file)) return intatto;   /* PDF della fattura: non si tocca */

    try{
      var blob = await comprimiImmagine(file, lato, qualita, mime);
      /* se il "compresso" pesa di piu' (foto già piccole, o già ottimizzate)
         si tiene l'originale: comprimere due volte peggiora e basta */
      if(!blob || blob.size >= file.size) return intatto_o_errore();
      return { file: blob, nome: nomeConEstensione(file.name, ext), compressa: true,
               byteOrig: file.size, byteFin: blob.size };
    }catch(e){
      return intatto_o_errore();                       /* mai far fallire l'upload per questo */
    }
  }

  window.preparaFileUpload = preparaFileUpload;
})();

/* ============================================================
   22 dicembre 2026 — LA FOTOCAMERA NELLE APP ANDROID
   Dentro le nostre app Android (Capacitor) una casella
   accept="image/*" apre SOLO la galleria: la fotocamera parte soltanto se
   la casella ha «capture», e con «capture» pero' la galleria sparisce.
   Allora prima si chiede: «Scatta una foto» o «Scegli dalla galleria».
   Vale per tutte le caselle con image/* delle pagine che caricano questo
   file (lavori, mezzi, bolle, chat…). Su iPhone e nel browser non cambia
   niente: li' la scelta la da' gia' il telefono.
   Banco: node tools/banco-foto-android.js
   ============================================================ */
(function(){
  if(!/TrovaImpresaApp-Android/.test(navigator.userAgent||"")) return;
  var via = null;                                      /* la casella che stiamo aprendo noi */
  function chiudi(){ var o=document.getElementById("tif-foto"); if(o) o.remove(); }
  function apri(inp, scatta){
    chiudi();
    if(scatta) inp.setAttribute("capture","environment");
    via = inp;
    try{ inp.click(); }finally{ via = null; }
    if(scatta) setTimeout(function(){ inp.removeAttribute("capture"); }, 1500);
  }
  function chiedi(inp){
    chiudi();
    var file = /pdf/.test(inp.accept||"");
    var o = document.createElement("div"); o.id="tif-foto"; o.setAttribute("role","dialog"); o.setAttribute("aria-modal","true"); o.setAttribute("aria-label","Aggiungi una foto");
    o.style.cssText="position:fixed;inset:0;z-index:2147483000;background:rgba(10,42,77,.55);display:flex;align-items:flex-end;justify-content:center";
    var b = "display:flex;align-items:center;justify-content:center;gap:12px;width:100%;min-height:62px;margin:0 0 12px;border-radius:14px;font:800 20px Inter,system-ui,sans-serif;cursor:pointer;";
    var s = '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
    o.innerHTML='<div style="background:#fff;width:100%;max-width:520px;border-radius:22px 22px 0 0;padding:20px 16px calc(12px + env(safe-area-inset-bottom,0px));box-sizing:border-box">'
      +'<button type="button" data-f="scatta" style="'+b+'background:#1a3f7d;color:#fff;border:0">'+s+'<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/></svg>Scatta una foto</button>'
      +'<button type="button" data-f="scegli" style="'+b+'background:#fff;color:#1a3f7d;border:2px solid #1a3f7d">'+s+'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/></svg>'+(file?"Scegli foto o PDF":"Scegli dalla galleria")+'</button>'
      +'<button type="button" data-f="no" style="'+b+'background:none;color:#4b5563;border:0;margin:0;font-weight:700">Annulla</button></div>';
    o.addEventListener("click",function(e){
      e.stopPropagation();
      var t = e.target.closest("[data-f]"), f = t && t.getAttribute("data-f");
      if(f==="scatta") apri(inp,true); else if(f==="scegli") apri(inp,false);
      else if(f==="no" || e.target===o) chiudi();
    });
    document.body.appendChild(o);
    o.querySelector("button").focus();
  }
  document.addEventListener("click",function(e){
    var i = e.target;
    if(!i || i.tagName!=="INPUT" || i.type!=="file" || i===via) return;
    if(i.hasAttribute("capture") || !/image\/\*/.test(i.accept||"")) return;   /* chi chiede gia' la fotocamera, e i loghi */
    e.preventDefault(); e.stopImmediatePropagation();
    chiedi(i);
  },true);
})();
