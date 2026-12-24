/* ============================================================
   ✨ CHAT CON AI — la sezione dentro il gestionale
   29 agosto 2026

   Decisa da Alessio il 29 agosto, guardando le tre figure:
   una VOCE NELLA COLONNA DI SINISTRA, sotto Riepilogo, e la chat e' una
   sezione come tutte le altre. Scartati il bottone nella barra in alto
   (la finestra grande copre tutto il gestionale, e mentre chatti non
   vedi piu' la fattura di cui stai parlando) e il bottone accanto a
   «Compila con AI» (bello, ma quel posto esiste solo in 2 sezioni su 20).

   ⛔ LE TRE COSE DA SAPERE PRIMA DI TOCCARE QUESTO FILE

   1) LA VOCE SI ACCENDE SOLO COL PIANO PRO.
      La lampadina la accende `js/gate-gestionale.js`
      (`window._chatPro`), che e' l'unico posto dove si decide chi ha la
      chat. Qui NON si ricontrolla il piano: una regola che sta in due
      posti non si sistema a meta'.
      ⚠️ E se qualcuno accendesse la voce a mano dal browser non
      guadagnerebbe niente: chi decide davvero e' la function, che il
      piano se lo rilegge dal database a ogni messaggio.

   2) I DATI NON LI LEGGE QUESTA PAGINA.
      Qui si manda solo la domanda. A leggere i lavori e le fatture e'
      `netlify/functions/chat-gestionale.js`, che lo fa col gettone
      dell'iscritto e col filtro del reparto. Se questa pagina leggesse
      i dati da sola, il filtro del reparto sarebbe una cosa che si
      cambia dal browser.

   3) IL REPARTO ARRIVA DA `window.curMestiere()`.
      Il gestionale tiene tutto dentro una closure: `sb` e `curMestiere`
      da fuori non si vedono (e' scritto in cima a js/ai-integrazione.js,
      che infatti si arrangia leggendo il titolo della pagina). Per la
      chat il NOME del reparto non basta: serve il suo id. Percio' in
      `gestionale-app.html` c'e' una riga sola che lo espone.
   ============================================================ */
(function () {
  'use strict';

  var FUNZIONE = '/.netlify/functions/chat-gestionale';
  var conversazione = null;
  var inCorso = false;
  var disegnata = false;
  /* ⛔ 30 agosto 2026 — IL «FERMA».
     Mentre risponde, il pulsante «Manda» diventa «Ferma» e taglia
     l'attesa. Non serve un pulsante in piu': il posto e' quello.
     ⚠️ Fermare NON ti ridà il messaggio: la domanda e' gia' partita e
     il conto l'ha gia' fatto il server. Si smette di aspettare, e basta
     — e la riga che compare lo dice, se no uno ci conta sopra. */
  var annulla = null;

  /* ⛔ 30 agosto 2026 — L'ALLEGATO.
     Si tiene qui, gia' pronto da mandare, e si svuota appena e' partito:
     una foto sola per messaggio. Non si salva da nessuna parte — riaprendo
     la chat domani il testo c'e' e la foto no, ed e' scritto sotto la
     casella cosi' nessuno ci resta male.
     ⚠️ Le foto si rimpiccioliscono PRIMA di partire (1568 px, JPEG 0.8):
     e' la misura oltre la quale Claude non guadagna niente e si paga di
     piu'. Lo fa `preparaFileUpload` di js/foto-upload.js, la stessa che
     usa il gestionale per le foto dei lavori: non se ne scrive un'altra. */
  var allegato = null;
  var LATO_FOTO = 1568, QUALITA_FOTO = 0.8;
  var PESO_MAX  = 3 * 1024 * 1024;   /* dopo la cura: 3 MB, il tetto della function */
  var TIPI_BUONI = ['image/jpeg','image/png','image/webp','image/gif','application/pdf'];

  function rigaAllegato(testo, brutta) {
    var d = document.getElementById('chat-allegato');
    if (!d) return;
    d.innerHTML = testo || '';
    d.style.color = brutta ? '#b3261e' : '';
  }

  /* ⛔ 17 nov 2026 (collaudo Chat) — `tieniRiga`: quando il file NON va bene
     (tipo sbagliato, troppo pesante) la riga rossa che lo spiega deve
     RESTARE. Prima qui si svuotava sempre, quindi il motivo spariva
     nell'istante in cui veniva scritto: sceglievi un file e non succedeva
     niente. */
  function scordaAllegato(tieniRiga) {
    allegato = null;
    var c = document.getElementById('chat-file'); if (c) c.value = '';
    if (tieniRiga !== true) rigaAllegato('');
  }

  function pesoScritto(n) {
    return n > 1024 * 1024 ? ((n / 1048576).toFixed(1) + ' MB') : (Math.round(n / 1024) + ' KB');
  }

  /* il file diventa testo (base64), che e' la forma in cui viaggia */
  function inBase64(blob) {
    return new Promise(function (ok, no) {
      var rd = new FileReader();
      rd.onerror = function () { no(new Error('non riesco a leggere il file')); };
      rd.onload = function () {
        var s = String(rd.result || '');
        var virgola = s.indexOf(',');
        ok(virgola >= 0 ? s.slice(virgola + 1) : s);
      };
      rd.readAsDataURL(blob);
    });
  }

  async function prendiAllegato(file) {
    if (!file) return;
    if (typeof window.preparaFileUpload !== 'function') {
      rigaAllegato('Non riesco ad allegare da qui: ricarica la pagina.', true); return;
    }
    rigaAllegato('Preparo il file&hellip;');
    var p = await window.preparaFileUpload(file, { lato: LATO_FOTO, qualita: QUALITA_FOTO, formato: 'jpeg' });
    if (p.errore) { rigaAllegato(esc(p.errore), true); scordaAllegato(true); return; }
    var tipo = (p.file && p.file.type) || file.type || '';
    if (TIPI_BUONI.indexOf(tipo) < 0) {
      /* le foto dell'iPhone in HEIC arrivano qui: il telefono le sa aprire,
         Claude no. Meglio dirlo con parole sue che far partire un messaggio
         che torna indietro con un errore in inglese. */
      rigaAllegato('Questo tipo di file non lo so leggere. Vanno bene le foto JPG, PNG, WEBP e i PDF.', true);
      scordaAllegato(true); return;
    }
    if (p.file.size > PESO_MAX) {
      rigaAllegato('Il file pesa ' + pesoScritto(p.file.size) + ': il massimo &egrave; 3 MB. '
        + (tipo === 'application/pdf' ? 'Prova a mandarne una parte sola.' : 'Rifai la foto pi&ugrave; piccola.'), true);
      scordaAllegato(true); return;
    }
    try {
      var dati = await inBase64(p.file);
      allegato = { tipo: (tipo === 'application/pdf' ? 'pdf' : 'immagine'), media_type: tipo, dati: dati, nome: p.nome || file.name };
      rigaAllegato('Allegato: <b>' + esc(allegato.nome) + '</b> &middot; ' + pesoScritto(p.file.size)
        + ' <button type="button" class="chip" data-scorda="1">Togli</button>');
    } catch (e) {
      rigaAllegato('Non riesco a preparare il file: riprova.', true);
      scordaAllegato(true);
    }
  }

  /* il gettone di sessione: stesso modo di js/ai-integrazione.js —
     il gestionale il suo client Supabase non lo presta a nessuno */
  function gettone() {
    try {
      var k = Object.keys(localStorage).find(function (x) {
        return x.indexOf('sb-') === 0 && x.indexOf('auth-token') >= 0;
      });
      if (!k) return null;
      var v = JSON.parse(localStorage.getItem(k));
      return v && v.access_token ? v.access_token : null;
    } catch (e) { return null; }
  }

  function reparto() {
    try { return (typeof window.curMestiere === 'function') ? window.curMestiere() : null; }
    catch (e) { return null; }
  }

  function sezioneAperta() {
    var b = document.querySelector('nav.tabs [data-tab].active');
    return b ? b.getAttribute('data-tab') : null;
  }

  /* una chiacchierata per volta: se ricarichi la pagina resta la stessa,
     cosi' la chat si ricorda di cosa stavate parlando */
  /* ⛔ 18 nov 2026 — L'ARCHIVIO E' DEL REPARTO (chiesto da Alex).
     La chat che resta aperta si ricorda per reparto: cambiando reparto non
     ti ritrovi davanti la chiacchierata dell'altro. */
  function chiaveConv() { return 'ti_chat_conv:' + (reparto() || '-'); }
  var repartoVisto = null;
  function controllaReparto() {
    var r = reparto();
    if (r === repartoVisto || inCorso) return;
    repartoVisto = r;
    conversazione = null;
    apriChiacchierata(chiacchierata(), true);   /* rilegge anche l'archivio */
  }

  function chiacchierata() {
    if (conversazione) return conversazione;
    try {
      conversazione = sessionStorage.getItem(chiaveConv());
      if (!conversazione) {
        conversazione = (crypto && crypto.randomUUID) ? crypto.randomUUID()
          : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
              var r = Math.random() * 16 | 0;
              return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
            });
        sessionStorage.setItem(chiaveConv(), conversazione);
      }
    } catch (e) { conversazione = String(Date.now()); }
    return conversazione;
  }

  function esc(t) {
    return String(t == null ? '' : t)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  /* ⚠️ NIENTE <br>: `.asst-msg` nel foglio comune ha gia'
     `white-space:pre-wrap`, quindi gli a capo li tiene da solo. Mettendoci
     anche i <br> le righe venivano doppie. Si converte solo il grassetto. */
  /* 10 nov 2026 — visto dal vivo: nella risposta restava scritta una riga
     «---» (il divisore del markdown) e i titoli coi cancelletti. Qui non
     si disegna il markdown: la riga di trattini si toglie, il titolo
     diventa grassetto, e tre a capo di fila tornano due. */
  function pulisciMarkdown(t) {
    return String(t == null ? '' : t)
      .replace(/^[ \t]*(?:-{3,}|\*{3,}|_{3,})[ \t]*$/gm, '')
      .replace(/^[ \t]*#{1,4}[ \t]+(.+?)[ \t]*$/gm, '**$1**')
      /* 28 nov 2026 (controllo finale) — un link scritto alla markdown,
         «[Parla](#)», restava a schermo con parentesi e cancelletto: resta
         solo il nome del pulsante fra «». */
      .replace(/\[([^\]\n:]{1,60})\]\([^)\s]{0,300}\)/g, '«$1»')
      .replace(/\n{3,}/g, '\n\n');
  }
  /* 11 dic 2026 (grande prova) — PULSANTE SICURO: a volte Emilia chiede
     «vuoi che lo passi all'assistenza?» ma dimentica il segnalino, e il
     pulsante non usciva. Se la domanda c'e', il segnalino si aggiunge qui.
     La stessa riga sta in js/pannelli-ai.js e js/op-emilia.js. */
  var CHIEDE_ASSIST = /(?:vuoi|devo|posso|preferisci)[^?\n]{0,60}(?:pass|mand|gir|inoltr|segnal)[^?\n]{0,40}assistenza[^?\n]*\?/i;
  /* ✦ 16 dic 2026 — unione delle 6 Emilia, passo 6: la domanda «vuoi che lo
     passi all'assistenza?» la riconosce il nucleo (js/emilia.js, emilia.leggi),
     uguale per tutte; senza nucleo vale la riga qui sopra. I segnalini qui
     restano DENTRO il testo (i pulsanti stanno dove li mette Emilia): per
     questo non si usa leggi().testo. L'ASPETTO della chat resta di questo file. */
  function chiedeAssistenza(t) {
    if (window.emilia && typeof window.emilia.leggi === 'function') return window.emilia.leggi(t).assistenza;
    return /\[assistenza\]/i.test(t) || CHIEDE_ASSIST.test(t);
  }
  function conSegnalino(t) {
    /* 15 dic 2026, pezzo 5: [non-so] serve solo al server (Casella di Emilia): a schermo mai */
    /* 17 dic 2026: anche [difetto] (scheda per Claude) serve solo al server */
    t = String(t == null ? '' : t).replace(/[ \t]*\[\s*(?:non[\s-]?so|difetto)\s*\][ \t]*/gi, ' ').replace(/[ \t]+$/gm, '');
    return (!/\[assistenza\]/i.test(t) && chiedeAssistenza(t)) ? t + ' [assistenza]' : t;
  }
  function testoRisposta(t) {
    return esc(pulisciMarkdown(conSegnalino(t))).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
      /* 18 nov 2026 — la chat a volte scrive «scadenze» invece di «scad» */
      .replace(/\[apri:scadenze:/g, '[apri:scad:')
      .replace(SEGNALINO, pulsanteApri)
      /* 17 nov 2026 (collaudo Chat) — un [apri:…] di un tipo che qui non si
         sa aprire (visto dal vivo: [apri:scadenze:id]) restava scritto con
         tutto il codice. Si toglie: meglio niente pulsante che una riga di sigle. */
      .replace(/[ \t]*\[apri:[a-z_]{1,20}:[0-9a-fA-F-]{36}\]/g, '')
      .replace(SEGNALINO_VAI, pulsanteVai)
      .replace(SEGNALINO_WA, pulsanteWa).replace(SEGNALINO_PAG, pulsantePagata)
      /* 6 nov 2026 — due segnalini senza id: quando non sa, e quando gli
         racconti la giornata (vedi passaAllAssistenza e dividiRacconto) */
      .replace(/[ \t]*\[assistenza\][ \t]*/g, ' ')   /* 16 dic 2026: niente pulsante, la richiesta parte da sola (prendiInCarico) */
      .replace(/\[racconto\]/g, ' <button class="chip" type="button" data-racconto="1">Dividilo in schede</button>')
      /* 8 ott 2026 — i pulsanti a un tocco stanno TUTTI IN FILA: la chat li
         scrive ognuno su una riga sua e con `white-space:pre-wrap` si
         impilavano uno sotto l'altro. Via gli a capo FRA i pulsanti. */
      .replace(/[ \t]*\n+[ \t]*(<button class="chip (?:wa|ok)")/g, '\n$1')
      .replace(/(<\/button>)\s+(<button class="chip (?:wa|ok)")/g, '$1 $2');
  }

  /* ============================================================
     ⛔ 8 ottobre 2026 — SOLLECITI E PULSANTI A UN TOCCO (gradini 1 e 2)
     ============================================================
     Due segnalini nuovi, come [apri:...]: la chat li scrive, qui diventano
     pulsanti.
       [wa:ID_CLIENTE]    → «Manda su WhatsApp»: prende il messaggio scritto
                            fra «», cerca il telefono del cliente e apre WhatsApp.
       [pagata:ID_FATTURA] → «Segna come pagata».
     ⛔ L'AI NON SEGNA NIENTE. Il pulsante lo preme lui, e a scrivere nel
        database e' il codice di sempre (`fattCambiaStato`, in
        js/gest-fatture.js, tramite `window.chatSegnaPagata`).
     ⚠️ Prima di segnare si RILEGGE lo stato dal database: i pulsanti restano
        nelle chat vecchie, e una fattura gia' pagata non deve essere
        segnata un'altra volta (cambierebbe la data di incasso).
     ⚠️ Gli id devono essere di 36 caratteri come sempre: un segnalino con un
        id inventato resta scritto e non diventa un pulsante. */
  var SEGNALINO_WA  = /\[wa:([0-9a-fA-F-]{36})\]/g;
  /* 16 dic 2026 (Emilia fa le cose) — col giorno, se l'ha detto: [pagata:ID:AAAA-MM-GG] */
  var SEGNALINO_PAG = /\[pagata:([0-9a-fA-F-]{36})(?::(\d{4}-\d{2}-\d{2}))?\]/g;
  function pulsanteWa(tutto, id) {
    return ' <button class="chip wa" type="button" data-wa="' + id + '">Manda su WhatsApp</button>';
  }
  function pulsantePagata(tutto, id, giorno) {
    return ' <button class="chip ok" type="button" data-pagata="' + id + '"' + (giorno ? ' data-giorno="' + giorno + '"' : '') + '>Segna come pagata</button>';
  }

  /* il telefono all'italiana: solo cifre, col 39 davanti se manca */
  function telefonoWa(t) {
    var n = String(t || '').replace(/[^0-9+]/g, '');
    if (n.indexOf('+') === 0) return n.replace(/\D/g, '');
    n = n.replace(/\D/g, '');
    if (n.indexOf('00') === 0) return n.slice(2);
    if (!n) return '';
    if (n.indexOf('39') === 0 && n.length >= 11) return n;
    return '39' + n;
  }

  /* il testo del sollecito: l'ULTIMO pezzo fra «», se c'e'; se no tutta la
     risposta senza i pulsanti. Si lavora su una copia della bolla. */
  function testoSollecito(bolla) {
    var copia = bolla.cloneNode(true);
    Array.prototype.slice.call(copia.querySelectorAll('button')).forEach(function (x) { x.remove(); });
    var tutto = (copia.innerText || copia.textContent || '').trim();
    var pezzi = tutto.match(/«([^»]+)»/g);
    if (pezzi && pezzi.length) return pezzi[pezzi.length - 1].replace(/^«|»$/g, '').trim();
    return tutto;
  }

  async function mandaWhatsApp(b) {
    var bolla = b.closest('.asst-msg'); if (!bolla) return;
    var testo = testoSollecito(bolla);
    if (!testo) { scrivi('ai', 'Non trovo il messaggio da mandare.'); return; }
    /* la finestra si apre SUBITO, prima di aspettare il telefono: dopo
       un'attesa il telefono e Safari bloccano l'apertura (non c'e' piu' il tocco) */
    var w = null;
    try { w = window.open('', '_blank'); } catch (e) {}
    var tel = '';
    try {
      if (window._gc) {
        var r = await window._gc.from('gest_clienti').select('telefono')
          .eq('id', b.getAttribute('data-wa')).maybeSingle();
        if (r && r.data) tel = telefonoWa(r.data.telefono);
      }
    } catch (e) {}
    var url = 'https://wa.me/' + (tel ? tel : '') + '?text=' + encodeURIComponent(testo);
    if (w) { try { w.location.href = url; return; } catch (e) {} }
    window.location.href = url;
  }

  async function segnaPagata(b) {
    if (b.disabled) return;
    var id = b.getAttribute('data-pagata');
    var prima = b.textContent;
    b.disabled = true; b.textContent = 'Un attimo…';
    function chiudi(testo, buono) {
      b.textContent = testo;
      if (buono) { b.className = 'chip fatto'; b.disabled = true; } else { b.disabled = false; }
    }
    try {
      if (!window._gc || typeof window.chatPagataModulo !== 'function') {
        return chiudi('Ricarica la pagina e riprova', false);
      }
      var l = await window._gc.from('gest_fatture').select('stato').eq('id', id).maybeSingle();
      if (!l || !l.data) return chiudi('Fattura non trovata', false);
      if (l.data.stato === 'pagata') return chiudi('✔ Era già pagata', true);
      if (l.data.stato !== 'emessa') return chiudi('Non è una fattura emessa', false);
      /* ⛔ 16 dic 2026 (Emilia fa le cose) — NON si segna al tocco: si apre la
         finestra «Segna pagata» col giorno gia' scritto (lilla). Salva lui; il
         pulsante si spunta quando arriva «chat-fattura-pagata» (js/gest-fatture.js). */
      var esito = await window.chatPagataModulo(id, b.getAttribute('data-giorno') || '');
      if (esito === 'gia') return chiudi('✔ Era già pagata', true);
      chiudi(prima, false);
    } catch (e) { chiudi('Non ci sono riuscito, riprova', false); }
  }

  /* 17 dic 2026 (Emilia, pezzo 6-B) — «MANDA UN SOLLECITO».
     Apre la finestra col messaggio GIA' scritto (js/gest-fattura-manda.js,
     chatSollecito). Non manda niente da solo: lui lo legge, lo cambia se vuole
     e preme WhatsApp / La tua posta / Copia. */
  async function mandaSollecito(b) {
    if (b.disabled) return;
    var prima = b.textContent;
    b.disabled = true; b.textContent = 'Un attimo…';
    try {
      if (typeof window.chatSollecito !== 'function') { b.textContent = 'Ricarica la pagina e riprova'; b.disabled = false; return; }
      await window.chatSollecito(b.getAttribute('data-sollecito'));
      b.textContent = prima; b.disabled = false;
    } catch (e) { b.textContent = 'Non ci sono riuscito, riprova'; b.disabled = false; }
  }

  /* il Salva della finestra «Segna pagata»: si spuntano i pulsanti di quella fattura */
  document.addEventListener('chat-fattura-pagata', function (e) {
    var id = String(e && e.detail || '');
    Array.prototype.forEach.call(document.querySelectorAll('[data-pagata]'), function (b) {
      if (b.getAttribute('data-pagata') === id) { b.textContent = '✔ Segnata pagata'; b.className = 'chip fatto'; b.disabled = true; }
    });
  });

  /* ============================================================
     ⛔ 6 nov 2026 — «PASSA LA DOMANDA ALL'ASSISTENZA» e «DIVIDILO IN SCHEDE»
     ============================================================
     [assistenza] → apre «Assistenza diretta» con il messaggio GIA' SCRITTO
     (la domanda e la risposta della chat). Non parte da solo: lo legge e
     preme «Invia» lui, col codice di sempre (email all'assistenza compresa).
     [racconto] → passa la sua domanda a window.gestParla (js/gest-parla.js),
     lo stesso motore del pulsante «Parla»: giornate, spese e promemoria in
     schede da controllare. Qui non si rifa' niente.
     La domanda si prende dalla bolla SUA che sta subito sopra: cosi'
     funziona anche nelle chat riaperte il giorno dopo. */
  function domandaSopra(b) {
    var bolla = b.closest('.asst-msg'); if (!bolla) return '';
    var x = bolla.previousElementSibling;
    while (x && !(x.classList.contains('asst-msg') && x.classList.contains('mio'))) x = x.previousElementSibling;
    return x ? (x.innerText || x.textContent || '').trim() : '';
  }
  function testoBolla(b) {
    var bolla = b.closest('.asst-msg'); if (!bolla) return '';
    var copia = bolla.cloneNode(true);
    Array.prototype.slice.call(copia.querySelectorAll('button')).forEach(function (x) { x.remove(); });
    return (copia.innerText || copia.textContent || '').trim();
  }
  /* ✨ 11 dic 2026 — EMILIA MANDA LEI IL PROBLEMA (approvato da Alex con le foto).
     Prima il pulsante apriva «Assistenza diretta» col testo gia' scritto e
     l'impresa doveva premere «Invia». Adesso un clic basta: la riga va in
     `supporto_messaggi` (la stessa casella che legge il pannello admin) e
     l'email parte da `supporto-avviso`, come per «Assistenza diretta».
     ⛔ `.select('id')`: una scrittura fermata dai permessi torna «riuscita»
        a vuoto. Se non torna la riga si dice che non e' partito.
     Se qualcosa va storto si torna alla strada vecchia (apre la sezione). */
  function apriAssistenzaConTesto(msg) {
    var v = document.querySelector('nav.tabs button[data-tab="assistenza"]');
    if (!v) { scrivi('ai', 'Apri «Assistenza diretta» in fondo al menu e scrivi lì.'); return; }
    v.click();
    var fine = Date.now() + 4000;
    (function metti() {
      var ta = document.getElementById('asst-testo');
      if (ta) { ta.value = msg; ta.dispatchEvent(new Event('input', { bubbles: true })); ta.focus(); return; }
      if (Date.now() < fine) setTimeout(metti, 150);
    })();
  }
  /* ✨ 16 dic 2026 — EMILIA PRENDE IN CARICO (foto approvate da Alex).
     Prima: Emilia chiedeva «vuoi che lo passi all'assistenza?» e serviva il
     pulsante. Adesso, se non sa, scrive «ho preso in carico la tua
     richiesta» e la domanda parte DA SOLA verso supporto_messaggi (la
     casella che legge il pannello admin, con l'email di supporto-avviso).
     La risposta di Alessio torna qui, scritta da Emilia (risposteNuove).
     «Chiedi una funzione» e «Assistenza diretta» non sono piu' nel menu. */
  var PRESA = 'Ho preso in carico la tua richiesta. A breve ti arriva la risposta, qui da me. Intanto puoi continuare a lavorare.';
  async function prendiInCarico(domanda, risposta, bolla) {
    var q = String(domanda || '').trim(), r = String(risposta || '').trim();
    if (!q) return false;
    if (r.length > 600) r = r.slice(0, 600) + '…';
    var fatto = false;
    try {
      if (window.emilia && typeof window.emilia.passa === 'function') {
        fatto = await window.emilia.passa(q, r, { sb: window._gc, extra: { origine: 'gestionale' } });
      } else {
        var c = window._gc;
        var ses = c && c.auth ? (await c.auth.getSession()).data.session : null;
        if (ses) {
          var msg = 'Da Emilia — ho chiesto: «' + q + '»\nEmilia ha risposto: «' + r + '»\n\nMi serve una mano.';
          var res = await c.from('supporto_messaggi').insert({ user_id: ses.user.id, da_admin: false, messaggio: msg, letto: false, origine: 'gestionale' }).select('id');
          if (!res.error && res.data && res.data.length) {
            fatto = true;
            try {
              fetch('/.netlify/functions/supporto-avviso', { method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + ses.access_token },
                body: JSON.stringify({ msg_id: res.data[0].id }) }).catch(function () {});
            } catch (_) {}
          }
        }
      }
    } catch (_) { fatto = false; }
    if (!fatto) {
      scrivi('ai', 'Non sono riuscita a mandare la tua richiesta: la rete non ha risposto. Riscrivimela fra poco.');
    } else if (bolla && !/preso in carico/i.test(bolla.textContent || '')) {
      /* se Emilia non l'ha gia' detto con le sue parole, lo si dice qui */
      bolla.insertAdjacentHTML('beforeend', '<br><b class="em-fatto">' + PRESA + '</b>');
    }
    try { caricaArchivio(); } catch (_) {}
    return fatto;
  }

  /* LE RISPOSTE DI ALESSIO, SCRITTE DA EMILIA. Le righe da_admin non lette di
     supporto_messaggi compaiono nella chat aperta e diventano «lette». Il
     numerino su «Emilia assistenza» copia quello di #cnt-assistenza (lo tiene
     aggiornato js/gest-richieste-chat.js, ogni 20 s e col collegamento vivo). */
  var leggoRisposte = false;
  function chatInVista() {
    var sez = document.getElementById('chat');
    return !!(sez && sez.classList.contains('active') && !document.hidden);
  }
  function testoSupporto(m) {
    var t = String(m.messaggio || '');
    var x = /^Da Emilia — ho chiesto[^:]*: «([\s\S]*?)»\n/.exec(t);
    return x ? x[1] : t;
  }
  function allegatoSupporto(m) {
    return m.allegato_nome ? '\n<span class="asst-nota">(con un allegato: ' + esc(m.allegato_nome) + ')</span>' : '';
  }
  async function risposteNuove() {
    if (leggoRisposte || !chatInVista() || !window._gc || !window._gc.auth) return;
    leggoRisposte = true;
    try {
      var ses = (await window._gc.auth.getSession()).data.session;
      if (!ses) return;
      var res = await window._gc.from('supporto_messaggi')
        .select('id,messaggio,created_at,allegato_nome')
        .eq('user_id', ses.user.id).eq('da_admin', true).eq('letto', false)
        .order('created_at', { ascending: true }).limit(20);
      if (res.error || !res.data || !res.data.length) return;
      res.data.forEach(function (m) {
        rigaGiorno(m.created_at);
        scrivi('ai', '<b>Ecco la risposta alla tua richiesta.</b>\n' + esc(m.messaggio) + allegatoSupporto(m), null, true);
      });
      var ids = res.data.map(function (m) { return m.id; });
      /* ⛔ .select('id'): una scrittura fermata dai permessi torna «riuscita» a vuoto */
      await window._gc.from('supporto_messaggi').update({ letto: true }).in('id', ids).select('id');
      var c = document.getElementById('cnt-assistenza'); if (c) c.textContent = '';
      contatore();
      try { if (typeof asstLeggi === 'function') asstLeggi(false); } catch (_) {}
    } catch (_) {
    } finally { leggoRisposte = false; }
  }
  function contatore() {
    var da = document.getElementById('cnt-assistenza'), a = document.getElementById('cnt-emilia-ass');
    if (!a) return;
    var n = da ? (da.textContent || '').trim() : '';
    if (a.textContent !== n) a.textContent = n;
    if (da) a.className = da.className;
  }
  setInterval(function () { contatore(); if (chatInVista()) risposteNuove(); }, 4000);

  /* «Le tue richieste»: tutte le domande passate all'assistenza con le risposte,
     come una chat di Emilia (in cima all'elenco delle chat di prima). */
  async function apriRichieste() {
    conversazione = null;
    try { sessionStorage.removeItem(chiaveConv()); } catch (e) {}
    chiacchierata();
    var r = righe(); if (r) r.innerHTML = '';
    if (!window._gc || !window._gc.auth) return;
    try {
      var ses = (await window._gc.auth.getSession()).data.session;
      if (!ses) return;
      var res = await window._gc.from('supporto_messaggi')
        .select('id,messaggio,da_admin,letto,created_at,allegato_nome')
        .eq('user_id', ses.user.id).order('created_at', { ascending: true }).limit(200);
      if (res.error) throw res.error;
      var l = res.data || [];
      if (!l.length) { scrivi('ai', 'Non mi hai ancora chiesto niente che ho dovuto prendere in carico.'); return; }
      l.forEach(function (m) {
        rigaGiorno(m.created_at);
        if (m.da_admin) scrivi('ai', esc(m.messaggio) + allegatoSupporto(m), null, true);
        else scrivi('utente', esc(testoSupporto(m)) + allegatoSupporto(m));
      });
      var nuove = l.filter(function (m) { return m.da_admin && !m.letto; }).map(function (m) { return m.id; });
      if (nuove.length) {
        await window._gc.from('supporto_messaggi').update({ letto: true }).in('id', nuove).select('id');
        var c = document.getElementById('cnt-assistenza'); if (c) c.textContent = '';
        contatore();
      }
    } catch (e) { scrivi('ai', 'Non riesco a rileggere le tue richieste. Riprova fra poco.'); }
    var el = document.querySelectorAll('#chat-elenco .chat-riga');
    Array.prototype.forEach.call(el, function (x) { x.classList.toggle('aperta', x.hasAttribute('data-richieste')); });
  }

  async function passaAllAssistenza(b) {
    if (b.disabled) return;
    var q = domandaSopra(b), r = testoBolla(b);
    if (r.length > 600) r = r.slice(0, 600) + '…';
    var msg = 'Da Emilia — ho chiesto: «' + q + '»\n'
      + 'Emilia ha risposto: «' + r + '»\n\nMi serve una mano.';
    b.disabled = true; var prima = b.textContent; b.textContent = 'Lo sto mandando…';
    /* ✦ 16 dic 2026 — passo 6: manda il nucleo (emilia.passa), stesso messaggio
       e stessa riga (origine «gestionale»). Se il nucleo non c'e' si fa qui. */
    if (window.emilia && typeof window.emilia.passa === 'function') {
      var fatto = await window.emilia.passa(q, r, { sb: window._gc, extra: { origine: 'gestionale' } });
      if (fatto) {
        b.remove();
        var ok1 = scrivi('ai', '<b class="em-fatto">✔️ Fatto.</b> Ho passato il problema all\'assistenza di TrovaImpresa.\nTi rispondono in «Assistenza diretta». Puoi continuare a lavorare.');
        if (ok1) ok1.classList.add('em-ok');
      } else {
        b.disabled = false; b.textContent = prima;
        apriAssistenzaConTesto(msg);
      }
      return;
    }
    try {
      var c = window._gc;
      var ses = c && c.auth ? (await c.auth.getSession()).data.session : null;
      if (!ses) throw new Error('senza sessione');
      var riga = { user_id: ses.user.id, da_admin: false, messaggio: msg, letto: false, origine: 'gestionale' };
      var res = await c.from('supporto_messaggi').insert(riga).select('id');
      if (res.error || !res.data || !res.data.length) throw new Error('non scritto');
      try {
        fetch('/.netlify/functions/supporto-avviso', { method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + ses.access_token },
          body: JSON.stringify({ msg_id: res.data[0].id }) }).catch(function () {});
      } catch (_) {}
      b.remove();
      var ok = scrivi('ai', '<b class="em-fatto">✔️ Fatto.</b> Ho passato il problema all\'assistenza di TrovaImpresa.\nTi rispondono in «Assistenza diretta». Puoi continuare a lavorare.');
      if (ok) ok.classList.add('em-ok');
    } catch (e) {
      b.disabled = false; b.textContent = prima;
      apriAssistenzaConTesto(msg);
    }
  }
  function dividiRacconto(b) {
    var q = domandaSopra(b);
    if (!q) { scrivi('ai', 'Non trovo il racconto: premi «Parla» e raccontalo di nuovo.'); return; }
    if (typeof window.gestParla !== 'function') { scrivi('ai', 'Ricarica la pagina e riprova.'); return; }
    window.gestParla(q);
  }

  /* ============================================================
     ⛔ 29 agosto 2026 — IL PULSANTE «APRILO» (gradino 2)
     ============================================================
     Quando la chat nomina una cosa che ha letto, ci mette dietro un
     segnalino [apri:TIPO:ID]. Qui diventa un pulsante che apre davvero
     quella cosa nel gestionale.
     ⛔ Ad aprirla NON e' questa pagina: e' `window.apriCosa()` dentro
     gestionale-app.html, che usa gli stessi `data-action` dei pulsanti
     che ci sono gia'. Qui si preme un campanello, non si apre la porta.
     ⚠️ L'ID deve essere un id vero (36 caratteri, la forma di sempre): se
     Claude se lo inventasse, il segnalino resta scritto com'e' e non
     diventa un pulsante che porta chissa' dove.
     ⚠️ I tipi sono quattro e non di piu': sono quelli che il gestionale
     sa gia' aprire da soli. */
  var TIPI_APRIBILI = { lav:'Aprilo', prev:'Apri il preventivo', capit:'Apri il capitolato', fatt:'Apri la fattura', cli:'Apri il cliente', comp:'Apri il computo', scad:'Apri la scadenza' };
  var SEGNALINO = /\[apri:(lav|prev|capit|fatt|cli|comp|scad):([0-9a-fA-F-]{36})\]/g;

  /* ============================================================
     ⛔ 10 nov 2026 — «VAI A…»: LA CHAT TI CI PORTA, NON TE LO SPIEGA.
     ============================================================
     Dal collaudo dal vivo: alla domanda sulle bozze la chat rispondeva
     «vai in Fatture → scheda Bozze → …». Giusto, ma sono tre cose da
     trovare. Adesso scrive [vai:fatture:bozze] e qui diventa un pulsante.
     ⛔ ELENCO CHIUSO: una sezione o una scheda che non sta qui sotto non
        diventa un pulsante (il segnalino sparisce e basta).
     ⚠️ Il nome sul pulsante si legge DAL MENU, cosi' lo studio vede
        «Pratiche» e l'artigiano «Lavori e interventi» senza scriverlo due
        volte. Una voce che per questo iscritto non esiste non fa pulsante.
     ⚠️ Le schede (bozze, scadute…) sono le stesse chiavi che usano le
        sezioni: se cambiano la', vanno cambiate anche qui. */
  var SEGNALINO_VAI = /\[vai:([a-z]+)(?::([a-z_]+))?\]/g;
  var VAI = {
    fatture:     { az:'fatt-vista',  v:{ bozze:'Bozze', incassare:'Da incassare', scadute:'Scadute', pagate:'Pagate' } },
    preventivi:  { az:'prev-filtro', v:{ bozza:'Bozze', inviato:'Inviati', accettato:'Accettati', rifiutato:'Rifiutati' } },
    lavori:      { az:'lav-vista',   v:{ ritardo:'In ritardo', oggi:'Oggi', prossimi:'Prossimi', incassare:'Da incassare', archivio:'Archivio' } },
    scadenzario: { az:'scad-vista',  v:{ scadute:'Scadute', prossime:'Prossime', fatte:'Fatte' } },
    riepilogo:{}, computi:{}, clienti:{}, calendario:{}, promemoria:{}, dalsito:{}, giornate:{}, agenda:{},
    squadra:{}, mezzi:{}, attrezzature:{}, fisco:{}, prezzario:{}, sal:{}, fornitori:{},
    carte:{}, report:{}, galleria:{}, mappa:{}, cestino:{}, assistenza:{}, richieste:{},
    cantiere:{}, materiale:{}   /* 23 dic 2026: linguette di «Lavori» (js/gest-studio-unite.js) */
  };
  function voceDelMenu(sez) {
    var b = document.querySelector('nav.tabs button[data-tab="' + sez + '"]');
    if (!b || b.hidden) return null;
    /* 18 nov 2026: «attrezzature» sta dentro «Mezzi e attrezzature» (.mz-dentro): non si vede nel menu ma ci si va */
    /* 18 nov 2026: «promemoria» sta dentro «Scadenze e promemoria» (.sp-dentro), come sopra */
    if (getComputedStyle(b).display === 'none' && !b.classList.contains('mz-dentro') && !b.classList.contains('sp-dentro') && !b.classList.contains('ag-dentro') && !b.classList.contains('st-dentro')) return null;
    return b;
  }
  function pulsanteVai(tutto, sez, vista) {
    var cfg = VAI[sez]; if (!cfg) return '';
    var b = voceDelMenu(sez); if (!b) return '';
    var s = b.querySelector('span');
    var nome = String((s || b).textContent || '').replace(/\s+/g, ' ').trim();
    if (!nome) return '';
    try {   /* 23 dic 2026: allo studio «Cantiere» si chiama «Da fare» e «Materiale» non c'e' */
      if (typeof ruoloUtente !== 'undefined' && ruoloUtente === 'professionista') { if (sez === 'materiale') return ''; if (sez === 'cantiere') nome = 'Da fare'; }
    } catch (e) {}
    var lab = 'Vai a ' + nome, v = '';
    if (vista && cfg.v && cfg.v[vista]) { v = vista; lab += ' · ' + cfg.v[vista]; }
    return ' <button class="chip" type="button" data-vai="' + sez + '"' + (v ? ' data-vai-v="' + v + '"' : '') + '>' + esc(lab) + '</button>';
  }
  function vaiA(btn) {
    var sez = btn.getAttribute('data-vai'), v = btn.getAttribute('data-vai-v');
    var cfg = VAI[sez], b = cfg && voceDelMenu(sez);
    if (!b) { scrivi('ai', 'Questa voce non riesco ad aprirtela da qui: cercala nel menu.'); return; }
    b.click(); window.scrollTo(0, 0);
    if (!v || !cfg.az) return;
    /* la scheda si accende quando la sezione ha finito di disegnarsi */
    var fine = Date.now() + 4000;
    (function prova() {
      var c = document.querySelector('#' + sez + ' [data-action="' + cfg.az + '"][data-v="' + v + '"]');
      if (c) { c.click(); return; }
      if (Date.now() < fine) setTimeout(prova, 200);
    })();
  }
  function pulsanteApri(tutto, tipo, id) {
    var lab = TIPI_APRIBILI[tipo];
    /* 24 nov 2026 (studio, voce Assistente) — allo studio il lavoro e' una
       PRATICA: «Aprilo» accanto a «Rilievo …» stonava. */
    if (tipo === 'lav') { try { if (typeof ruoloUtente !== 'undefined' && ruoloUtente === 'professionista') lab = 'Aprila'; } catch (e) {} }
    if (!lab) return tutto;
    return ' <button class="chip" type="button" data-apri="' + tipo + '" data-apri-id="' + id + '">' + lab + '</button>';
  }

  /* ============================================================
     ⛔ 29 agosto 2026 — IL MODULO GIA' PIENO (gradino 3)
     ============================================================
     Quando la chat capisce che gli stai dicendo di SEGNARE un lavoro,
     la function risponde, oltre al testo, anche con un `modulo`. Qui si
     apre.
     ⛔ Ad aprirlo e a riempirlo NON e' questa pagina: e'
     `AI.compilaLavoroDaChat` dentro js/ai-integrazione.js, che e' la
     STESSA macchina del pulsante «Compila con AI». Qui si preme un
     campanello, come per «Aprilo»: se ricopiassi qui i nomi delle
     caselle, il modulo del lavoro starebbe scritto in due posti, e un
     campo aggiunto domani finirebbe in uno solo dei due.
     ⛔ E non si salva niente: il modulo si apre pieno, a salvare e' lui.
     ⚠️ I moduli sono DUE, il lavoro e il cliente: sono gli stessi che
     conosce la function. Se un domani se ne aggiunge uno di la', va
     aggiunto anche in questa riga qui sotto — se no arriva un modulo e
     non lo apre nessuno. Un tipo che non conosco non apre niente e lo
     dice, invece di aprire il modulo sbagliato.
     ============================================================ */
  var MODULI_APRIBILI = {
    lavoro:    'compilaLavoroDaChat',
    cliente:   'compilaClienteDaChat',
    /* ⛔ 30 agosto 2026 — i due nuovi. Stanno in js/ai-integrazione.js
       insieme agli altri: qui si preme il campanello, non si apre la porta. */
    scadenza:  'compilaScadenzaDaChat',
    promemoria: 'compilaPromemoriaDaChat',   /* 26 nov 2026: col giorno E l'ora */
    fornitore: 'compilaFornitoreDaChat',
    preventivo: 'compilaPreventivoDaChat',
    /* 10 nov 2026 — lavorazioni o prezzi per un computo: si apre la
       schermata di controllo di js/gest-computo-ai.js */
    computo: 'compilaComputoDaChat',
    /* 18 dic 2026 — la fattura gia' pronta di un lavoro o di un preventivo (js/ai-integrazione.js) */
    fattura: 'compilaFatturaDaChat'
  };

  function apriModulo(m) {
    if (!m || !m.campi) return false;
    var quale = MODULI_APRIBILI[m.tipo];
    if (!quale) { scrivi('ai', 'Questo modulo non lo so ancora aprire da qui.'); return false; }
    if (!window.AI || typeof window.AI[quale] !== 'function') {
      scrivi('ai', 'Il modulo non riesco ad aprirtelo: ricarica la pagina e riprova.');
      return false;
    }
    /* 7 nov 2026 — con l'id il modulo e' quello di un lavoro che C'E' GIA'
       (modifica_lavoro): l'id l'ha controllato il server col reparto. */
    return !!window.AI[quale](m.campi, m.id || null);
  }

  /* ------------------------------------------------------------------
     LA SEZIONE
     ⛔ Colori e misure vengono dalle variabili di css/gestionale.css:
        --blu, --sfondo, --bordo, --card, --testo, --testo-2. Niente
        inventato, e niente sotto i 13 px (qui il piu' piccolo e' 14).
     ------------------------------------------------------------------ */
  /* ⛔ IL MODELLO E' LA SEZIONE «ASSISTENZA DIRETTA», copiata riga per riga.
     Prima qui c'erano stili scritti a mano dentro il js: bolle inventate,
     una casella di scrittura di una riga sola, e `.sh-b` che non e' una
     scatola (nel foglio comune e' solo `margin-bottom:14px`, per le
     finestre). Risultato: una sezione che non somigliava a niente del
     gestionale, con un buco bianco in mezzo e la casella staccata in fondo.
     Le classi della chat ESISTONO GIA' in css/gestionale.css — `.asst-wrap`,
     `.asst-msgs`, `.asst-msg mio/suo`, `.asst-scrivi`, `.asst-nota`,
     `.asst-vuoto` — e sono quelle dell'Assistenza diretta.
     ⚠️ La casella di scrittura e' una `<textarea rows="3">`: alta 78 px e la
     si puo' allargare tirandola giu'. */
  function disegna() {
    var sez = document.getElementById('chat');
    if (!sez || disegnata) return;
    disegnata = true;
    sez.innerHTML =
      /* ⚠️ 29 agosto 2026 — NIENTE `.gal-intro` QUI.
         Tutte le altre sezioni hanno la riga di spiegazione sotto il
         titolo, ma qui Alessio l'ha fatta togliere: «questo non serve».
         E ha ragione — la chat si spiega da sola, e quelle quattro righe
         si mangiavano 84 px di altezza proprio dove serve lo spazio.
         Quello che c'era da dire (cosa guarda, quando si ferma) sta nella
         schermata vuota, dentro la chat, dove uno lo legge davvero. */
      '<div class="sec-head"><h2>Emilia</h2></div>'
    + '<div class="asst-wrap">'
    +   '<div class="chat-col">'
    /* ✨ 11 dic 2026 — EMILIA: nome e faccia in cima (approvato da Alex) */
    +     '<div class="em-testa"><div class="em-faccia" aria-hidden="true">E</div>'
    +       '<div><div class="em-nome">Emilia</div><div class="em-sotto"><span class="em-punto"></span>assistente AI di TrovaImpresa</div></div></div>'
    +     '<div class="asst-msgs" id="chat-righe"></div>'
    +     '<div class="asst-scrivi">'
    +       '<textarea id="chat-domanda" rows="3" placeholder="Scrivi a Emilia&hellip;"></textarea>'
    /* ✨ 30 agosto 2026 — IL «+»: una foto della bolla o il PDF della
       fattura del fornitore, cosi' non deve ribattere tutto a mano.
       ⛔ La casella vera del file sta nascosta dentro la <label>: e' il
       modo di sempre di far diventare pulsante un campo file, senza
       inventare stili nuovi. */
    +       '<label class="btn" id="chat-piu" for="chat-file" title="Allega una foto o un PDF" style="cursor:pointer">📎 Foto</label>'
    +       '<input type="file" id="chat-file" accept="image/jpeg,image/png,image/webp,image/gif,application/pdf" style="display:none">'
    +       '<button class="btn btn-primary" type="button" id="chat-manda">Manda</button>'
    +     '</div>'
    +     '<div class="asst-nota" id="chat-allegato"></div>'
    +     '<div class="asst-nota" id="chat-voce"></div>'
    +     '<div class="asst-nota" id="chat-sotto"></div>'
    +     '<div class="asst-nota emilia-avviso">Emilia \u00e8 un\'assistente AI: pu\u00f2 sbagliare.</div>'
    +   '</div>'
    /* ✨ 29 agosto 2026 — le chat di prima, chieste da Alessio */
    +   '<aside class="chat-archivio">'
    /* ✨ 17 dic 2026 — «IL TUO UTILIZZO», chiesto da Alex: due barre come in
       Claude. Una per i messaggi gratis del mese, una per i crediti comprati. */
    +     '<div class="em-uso" id="chat-uso" hidden></div>'
    +     '<button class="btn" type="button" id="chat-nuova">+ Nuova chat</button>'
    +     '<div class="chat-elenco" id="chat-elenco"></div>'
    +   '</aside>'
    + '</div>';

    /* 8 ott 2026 — la chat alta quanto lo schermo (solo computer) */
    function adattaAltezza() {
      if (!sez.classList.contains('active')) return;
      if (window.innerWidth <= 880) { sez.style.height = ''; return; }
      var top = sez.getBoundingClientRect().top;
      sez.style.height = Math.max(420, window.innerHeight - top - 12) + 'px';
    }
    window.addEventListener('resize', adattaAltezza);
    try { new MutationObserver(adattaAltezza).observe(sez, { attributes: true, attributeFilter: ['class'] }); } catch (_) {}
    setTimeout(adattaAltezza, 0);

    /* 8 ott 2026 — LA VOCE. Il pulsante «Parla» e' quello di sempre
       (js/gest-ai-cantiere.js, lo stesso delle richieste e dei moduli): qui
       non si riscrive niente. Il testo detto va nella casella e NON parte da
       solo: lo controlli e premi Manda. Dove il browser non ha il microfono
       (Firefox) il pulsante resta nascosto. */
    try {
      if (window.aiMicrofono && window.aiMicHTML) {
        document.getElementById('chat-piu').insertAdjacentHTML('afterend', window.aiMicHTML('chat-mic'));
        window.aiMicrofono(document.getElementById('chat-mic'),
          document.getElementById('chat-domanda'), document.getElementById('chat-voce'));
      }
    } catch (_) {}

    document.getElementById('chat-manda').addEventListener('click', function () {
      if (inCorso) { if (annulla) annulla.abort(); return; }
      manda();
    });
    /* un ascoltatore solo per tutti i pulsanti «Aprilo», anche quelli che
       arriveranno dopo: sta sulla scatola dei messaggi, non sui pulsanti */
    document.getElementById('chat-righe').addEventListener('click', function (e) {
      var c = e.target.closest('[data-copia]');
      if (c) return copiaRisposta(c);
      var w = e.target.closest('[data-wa]');
      if (w) return mandaWhatsApp(w);
      var so = e.target.closest('[data-sollecito]');
      if (so) return mandaSollecito(so);
      var p = e.target.closest('[data-pagata]');
      if (p) return segnaPagata(p);
      var pa = e.target.closest('[data-passa]');
      if (pa) return passaAllAssistenza(pa);
      var ra = e.target.closest('[data-racconto]');
      if (ra) return dividiRacconto(ra);
      var va = e.target.closest('[data-vai]');
      if (va) return vaiA(va);
      var b = e.target.closest('[data-apri]'); if (!b) return;
      var ok = (typeof window.apriCosa === 'function')
        && window.apriCosa(b.getAttribute('data-apri'), b.getAttribute('data-apri-id'));
      if (!ok) scrivi('ai', 'Non riesco ad aprirtelo da qui: cercalo con la ricerca in alto.');
    });
    document.getElementById('chat-domanda').addEventListener('keydown', function (e) {
      /* Invio manda, Maiuscolo+Invio va a capo: e' come funzionano tutte
         le chat, quindi non si scrive da nessuna parte — si sa. */
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); manda(); }
    });
    aggiornaSotto();
    document.getElementById('chat-file').addEventListener('change', function (e) {
      prendiAllegato(e.target.files && e.target.files[0]);
    });
    document.getElementById('chat-allegato').addEventListener('click', function (e) {
      if (e.target.closest('[data-scorda]')) scordaAllegato();
    });
    document.getElementById('chat-nuova').addEventListener('click', nuovaChat);
    document.getElementById('chat-elenco').addEventListener('click', function (e) {
      var butta = e.target.closest('[data-butta]');
      if (butta) { e.stopPropagation(); return svuotaUna(butta.getAttribute('data-butta')); }
      if (e.target.closest('[data-richieste]')) return apriRichieste();
      var riga = e.target.closest('[data-conv]');
      if (riga) return apriChiacchierata(riga.getAttribute('data-conv'));
    });
    repartoVisto = reparto();
    apriChiacchierata(chiacchierata(), true);
    /* quando torni nella chat da un altro reparto, si rilegge */
    try {
      new MutationObserver(function () { if (sez.classList.contains('active')) { controllaReparto(); setTimeout(risposteNuove, 600); } })
        .observe(sez, { attributes: true, attributeFilter: ['class'] });
    } catch (_) {}
  }

  function righe() { return document.getElementById('chat-righe'); }

  /* ============================================================
     16 dic 2026 — «EMILIA TI CERCA LEI» (pezzo 4)
     Entrando in «Emilia assistenza» con la chat VUOTA, il primo messaggio
     e' suo: le cose da fare oggi, ognuna col suo pulsante.
     ⛔ I dati NON si leggono qui: li prepara il Riepilogo
        (window._tiOggi, js/gest-riepilogo.js) dalle stesse liste della pagina
        di partenza. Qui si scrivono e basta.
     ⛔ Il messaggio NON si salva nella chat (niente riga in gest_chat_messaggi):
        e' una bolla di benvenuto, non una risposta. Cosi' la storia che arriva
        a Emilia non ha messaggi che lei non ha scritto davvero.
     ⚠️ I pulsanti sono quelli di sempre: data-apri (Aprilo, Apri la fattura…)
        e data-pagata (Segna come pagata, apre la finestra col giorno).
     ⚠️ Niente a capo fra un pezzo e l'altro: .asst-msg ha white-space:pre-wrap
        e ogni a capo diventerebbe un buco. */
  var nomeOggi = '', nomeOggiChiesto = false;
  function leggiNomeOggi() {
    if (nomeOggiChiesto || !window._gc) return;
    nomeOggiChiesto = true;
    try {
      window._gc.auth.getSession().then(function (s) {
        var uid = s && s.data && s.data.session && s.data.session.user && s.data.session.user.id;
        if (!uid) return;
        return window._gc.from('imprese').select('nome').eq('user_id', uid).maybeSingle().then(function (r) {
          var n = r && r.data && r.data.nome ? String(r.data.nome).trim().split(/\s+/)[0] : '';
          if (n && n.length <= 20) { nomeOggi = n.charAt(0).toUpperCase() + n.slice(1).toLowerCase(); mostraOggi(); }
        });
      }).catch(function () {});
    } catch (e) {}
  }
  function bottoniOggi(b) {
    return (b || []).map(function (x) {
      if (x.k === 'vai') { if (!VAI[x.sez] || !voceDelMenu(x.sez)) return ''; return '<button class="chip" type="button" data-vai="' + x.sez + '">Vai alle scadenze</button>'; }
      if (x.k === 'sollecito') return '<button class="chip" type="button" data-sollecito="' + esc(x.id) + '">Manda un sollecito</button>';
      if (x.k === 'pagata') return '<button class="chip ok" type="button" data-pagata="' + esc(x.id) + '">Segna come pagata</button>';
      var lab = TIPI_APRIBILI[x.tipo]; if (!lab) return '';
      if (x.tipo === 'lav') { try { if (typeof ruoloUtente !== 'undefined' && ruoloUtente === 'professionista') lab = 'Aprila'; } catch (e) {} }
      return '<button class="chip" type="button" data-apri="' + x.tipo + '" data-apri-id="' + esc(x.id) + '">' + lab + '</button>';
    }).join('');
  }
  function mostraOggi() {
    var r = righe(); if (!r) return;
    /* una chat che ha gia' dei messaggi suoi non si tocca */
    if (r.querySelector('.asst-msg:not([data-oggi]), .asst-giorno')) return;
    var d = window._tiOggi;
    if (!d || String(d.mid) !== String(reparto())) return;     /* i dati di un altro reparto non si usano */
    var vecchio = r.querySelector('[data-oggi]'); if (vecchio) vecchio.remove();
    if (!nomeOggi) leggiNomeOggi();
    var h = new Date().getHours();
    var saluto = (h < 13 ? 'Buongiorno' : (h < 18 ? 'Buon pomeriggio' : 'Buonasera')) + (nomeOggi ? ', ' + nomeOggi : '');
    var html;
    if (!d.righe || !d.righe.length) {
      html = '<div class="em-oggi-tit">' + esc(saluto) + '.</div><div class="em-oggi-sotto">Oggi non c’è niente di scaduto e niente in ritardo. Buon lavoro. Se ti serve qualcosa, scrivimi qui sotto.</div>';
    } else {
      html = '<div class="em-oggi-tit">' + esc(saluto) + '. Oggi ' + (d.tot === 1 ? 'c’è 1 cosa' : 'ci sono ' + d.tot + ' cose') + ' da guardare.</div>'
        + d.righe.map(function (x) {
            return '<div class="em-oggi-riga ' + (x.g === 1 ? 'grave' : 'attesa') + '"><span class="em-oggi-t">' + esc(x.t) + '</span>'
              + (x.d ? '<span class="em-oggi-d">' + esc(x.d) + '</span>' : '') + bottoniOggi(x.b) + '</div>';
          }).join('')
        + (d.altre > 0 ? '<div class="em-oggi-riga attesa"><span class="em-oggi-t">' + (d.altre === 1 ? 'C’è anche un’altra cosa' : 'Ci sono altre ' + d.altre + ' cose') + '</span>'
            + '<button class="chip" type="button" data-vai="riepilogo">Vai al Riepilogo</button></div>' : '')
        + '<div class="em-oggi-fine">Dimmi da quale vuoi partire, o scrivimi qui sotto.</div>';
    }
    var b = scrivi('ai', html);
    if (b) { b.setAttribute('data-oggi', '1'); r.scrollTop = 0; }
  }
  document.addEventListener('ti-oggi-pronto', function () { mostraOggi(); });

  /* ⛔ 30 agosto 2026 — IL «COPIA» SOTTO LE RISPOSTE.
     Serviva a chi si fa scrivere due righe da mandare al cliente: prima
     doveva selezionarle a mano col mouse, e sul telefono era peggio.
     ⚠️ Si mette SOLO sotto le risposte vere (`conCopia`), non sotto gli
     avvisi tipo «non sono riuscito a risponderti»: copiare un errore non
     serve a niente.
     ⚠️ Nessuno stile scritto qui: `chip` e' la stessa classe del pulsante
     «Aprilo», che sta gia' in css/gestionale.css. */
  function scrivi(chi, html, id, conCopia) {
    var r = righe(); if (!r) return null;
    var vuoto = r.querySelector('.asst-vuoto');
    if (vuoto) vuoto.remove();
    var d = document.createElement('div');
    if (id) d.id = id;
    /* ⛔ nessuno stile scritto qui: le classi stanno in css/gestionale.css */
    if (chi === 'utente')      d.className = 'asst-msg mio';
    else if (chi === 'attesa') d.className = 'asst-giorno';
    else                       d.className = 'asst-msg suo';
    d.innerHTML = html;
    if (conCopia) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.setAttribute('data-copia', '1');
      b.textContent = 'Copia';
      d.appendChild(document.createElement('br'));
      d.appendChild(b);
    }
    r.appendChild(d);
    r.scrollTop = r.scrollHeight;
    return d;
  }

  /* copia il testo della risposta, senza i pulsanti che ci stanno dentro.
     ⚠️ Si lavora su una COPIA della bolla: togliere i pulsanti da quella
     vera vorrebbe dire che dopo aver copiato sparisce «Aprilo». */
  function copiaRisposta(bottone) {
    var bolla = bottone.closest('.asst-msg');
    if (!bolla) return;
    var copia = bolla.cloneNode(true);
    Array.prototype.slice.call(copia.querySelectorAll('button')).forEach(function (x) { x.remove(); });
    var testo = (copia.innerText || copia.textContent || '').trim();
    var fatto = function () {
      bottone.textContent = 'Copiato';
      setTimeout(function () { bottone.textContent = 'Copia'; }, 1500);
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(testo).then(fatto, function () { bottone.textContent = 'Non ci riesco'; });
        return;
      }
    } catch (e) {}
    /* ⚠️ la scorciatoia vecchia, per i browser che non hanno il blocco note
       moderno: una casella nascosta, si seleziona e si copia. */
    try {
      var t = document.createElement('textarea');
      t.value = testo; t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove();
      fatto();
    } catch (e) { bottone.textContent = 'Non ci riesco'; }
  }

  /* ⛔ 29 agosto 2026 — LA CHAT VUOTA E' VUOTA.
     Qui c'erano un saluto, la spiegazione di cosa guarda e tre domande di
     esempio da cliccare. Alessio le ha fatte togliere tutte:
     «non servono le spiegazioni, tutti sanno usare una chat».
     Ha ragione: la casella dice gia' cosa fare, e il posto per spiegare
     una cosa non e' la schermata di chi la sta gia' usando. */

  /* ------------------------------------------------------------------
     quanti messaggi gli restano.
     ⛔ Il numero NON sta qui dentro: lo dice `chat_stato` su Supabase,
     che e' lo stesso posto da cui lo legge la function. Se lo scrivessi
     anche qui, un giorno la pagina direbbe «te ne restano 50» mentre il
     server ti scala un credito — due numeri per la stessa cosa.
     ⚠️ Si usa `window._gc`, il collegamento che ha gia' aperto il
     cancello (js/gate-gestionale.js): ha dentro la sessione, e cosi' non
     serve ricopiare qui nessuna chiave.
     ⚠️ Se non arriva, la chat funziona lo stesso: e' una scritta, non
     una serratura. Chi decide davvero e' sempre la function.
     ------------------------------------------------------------------ */
  /* ⛔ 29 agosto: la barra in alto del gestionale e questa riga devono
     dire la STESSA parola. Prima qui c'era scritto «Piano Pro» mentre la
     barra diceva PREMIUM (15 set 2026: adesso i piani si chiamano Gestionale
     e Gestionale AI): due nomi per lo stesso account. Adesso qui il
     nome del piano non si scrive proprio: si dicono solo i messaggi. */
  var modoAssaggio = false;
  var messaggiComprati = 0;   /* 14 set 2026: quelli del pacchetto, a parte */
  function scriviRestanti(n) {
    var sotto = document.getElementById('chat-sotto');
    if (!sotto || typeof n !== 'number') return;
    /* ⚠️ 14 set 2026: `n` e' il totale — i compresi del mese PIU' quelli
       comprati. Tenerli separati a schermo serve: uno deve vedere che il
       pacchetto che ha pagato c'e' ancora, e che il mese prossimo i
       compresi tornano mentre i comprati restano quelli. */
    var comprati = messaggiComprati > 0
      ? ' &middot; piu\' <b>' + messaggiComprati + '</b> ' + (messaggiComprati === 1 ? 'comprato' : 'comprati')
      : '';
    if (modoAssaggio) {
      sotto.innerHTML = 'Prova: ti '
        + (n === 1 ? 'resta <b>1</b> messaggio' : 'restano <b>' + n + '</b> messaggi')
        + ' &middot; con il <b>Gestionale AI</b> ne hai 300 al mese';
      return;
    }
    /* 17 dic 2026: i numeri adesso stanno nel riquadro «Il tuo utilizzo»
       (colonna destra): qui sotto la casella non si ripetono. */
    sotto.innerHTML = '';
    aggiornaUso();
  }

  /* ------------------------------------------------------------------
     ✨ 17 dic 2026 — IL TUO UTILIZZO (due barre, come in Claude)
     ⛔ I numeri li dà `chat_utilizzo` su Supabase (lo stesso conto di
        `chat_stato`, che decide davvero): qui si disegnano e basta.
     Ordine in cui si consumano: 1) messaggi gratis del mese,
     2) crediti comprati (1 messaggio = 1 credito; dentro ci sono anche i
     vecchi pacchetti di messaggi). I gratis tornano il 1° del mese, i
     crediti restano finché non si usano.
     ------------------------------------------------------------------ */
  function barraUso(titolo, usati, tot, numero, nota, rossa) {
    var pc = tot > 0 ? Math.max(0, Math.min(100, Math.round(usati / tot * 100))) : 0;
    return '<div><div class="em-uso-riga"><span>' + titolo + '</span><span class="em-uso-num">' + numero + '</span></div>'
      + '<div class="em-uso-barra' + (rossa ? ' finita' : '') + '"><i style="width:' + pc + '%"></i></div>'
      + '<div class="em-uso-nota">' + nota + '</div></div>';
  }
  async function aggiornaUso() {
    var box = document.getElementById('chat-uso');
    if (!box || !window._gc || !window._gc.rpc) return;
    try {
      var r = await window._gc.rpc('chat_utilizzo', {});
      var u = r && !r.error && r.data;
      if (Array.isArray(u)) u = u[0];
      if (!u || typeof u !== 'object') return;
      var tetto = +u.gratis_tetto || 0, usati = +u.gratis_usati || 0;
      var rest = +u.crediti_restanti || 0, tot = +u.crediti_totale || 0;
      var mesi = ['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
      var quando = '';
      try { var d = new Date(String(u.rinnovo) + 'T12:00:00'); quando = 'il 1\u00b0 ' + mesi[d.getMonth()]; } catch (e) { quando = 'il mese prossimo'; }
      var html = '<div class="em-uso-tit">Il tuo utilizzo</div>';
      if (tetto >= 10000) {
        html += '<div class="em-uso-nota">Messaggi <b>senza limite</b></div>';
      } else {
        html += barraUso('Messaggi gratis', usati, tetto, usati + ' usati su ' + tetto,
                  'Tornano ' + tetto + ' ' + quando, tetto > 0 && usati >= tetto);
        html += barraUso('Crediti comprati', tot - rest, tot,
                  tot > 0 ? (tot - rest) + ' usati su ' + tot : '0',
                  tot > 0 ? 'Restano finch\u00e9 non li usi' : 'Quando finiscono i gratis, ogni messaggio vale 1 credito',
                  tot > 0 && rest <= 0);
        html += '<a class="btn" href="/ricarica-crediti.html">Compra crediti</a>';
      }
      box.innerHTML = html;
      box.hidden = false;
    } catch (e) { /* e' un di piu': la chat funziona lo stesso */ }
  }

  async function aggiornaSotto() {
    if (!window._gc || !window._gc.rpc) return;
    try {
      var r = await window._gc.rpc('chat_stato', {});
      if (r && !r.error && r.data) {
        var s = Array.isArray(r.data) ? r.data[0] : r.data;
        if (s) { modoAssaggio = !!s.assaggio; messaggiComprati = +s.extra || 0; scriviRestanti(s.restanti); }
      }
    } catch (e) { /* niente: e' un di piu' */ }
  }

  /* ============================================================
     ✨ L'ARCHIVIO — le chat di prima
     ⛔ L'elenco e i titoli li fa `chat_elenco` su Supabase: il titolo e'
     la PRIMA DOMANDA che hai scritto tu, tagliata. Non si chiede all'AI
     di dare un nome alle chiacchierate: sarebbe un messaggio pagato per
     ogni chat solo per intitolarla.
     ⛔ E a buttare e' `chat_svuota`, che segna `eliminato_il` e basta: la
     riga resta per il conto dei messaggi del mese, quindi svuotare la
     chat non regala messaggi a nessuno.
     ============================================================ */
  function quandoInParole(iso) {
    try {
      var d = new Date(iso), o = new Date();
      var g = Math.floor((new Date(o.getFullYear(), o.getMonth(), o.getDate())
                        - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
      if (g <= 0) return 'Oggi ' + d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
      if (g === 1) return 'Ieri';
      if (g < 7)   return g + ' giorni fa';
      return d.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch (e) { return ''; }
  }

  /* 18 nov 2026 — ogni chat ha la sua DATA: quando e' stata fatta
     (il primo messaggio), scritta per intero: «17 nov 2026, 21:02». */
  function dataChat(iso) {
    try {
      var d = new Date(iso);
      return d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' })
        + ', ' + d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
    } catch (e) { return ''; }
  }
  /* dentro la chat aperta: una riga col giorno sopra i messaggi di quel giorno */
  function rigaGiorno(iso) {
    var box = righe(); if (!box) return;
    var d = new Date(iso || Date.now()); if (isNaN(d.getTime())) return;
    var g = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    var tutte = box.querySelectorAll('.asst-giorno');
    var ultima = tutte.length ? tutte[tutte.length - 1].getAttribute('data-g') : null;
    if (ultima === g) return;
    var div = document.createElement('div');
    div.className = 'asst-giorno';
    div.setAttribute('data-g', g);
    div.textContent = d.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    box.appendChild(div);
  }

  /* ⛔ 24 dic 2026 — LA RISPOSTA CADUTA PER STRADA. Se la rete cade mentre
     Emilia scrive, il server finisce lo stesso e la salva: a schermo pero'
     usciva «Adesso non riesco a risponderti» e partiva una richiesta
     all'assistenza per una domanda gia' risposta. Qui la si va a riprendere
     dal database, provando ogni 2 secondi (la function dura al massimo 30).
     Torna il testo, oppure '' se non c'e'. `dopo` = da che ora cercare. */
  async function recuperaRisposta(conv, domanda, dopo, quantoMs, fermo) {
    if (!window._gc || !window._gc.from) return '';
    var fineAttesa = Date.now() + quantoMs;
    while (true) {
      if (fermo && fermo.aborted) { var ab = new Error('fermata'); ab.name = 'AbortError'; throw ab; }
      try {
        var res = await window._gc.from('gest_chat_messaggi')
          .select('ruolo,testo,errore,created_at')
          .eq('conversazione_id', conv).is('eliminato_il', null)
          .gte('created_at', new Date(dopo).toISOString())
          .order('created_at', { ascending: false }).order('ruolo', { ascending: true })
          .limit(4);
        var m = (res && !res.error && res.data) || [];
        if (m[0] && m[0].ruolo === 'ai') {
          /* non riuscita davvero: si fa come prima */
          if (m[0].errore) return '';
          /* deve essere la risposta a QUESTA domanda */
          if (m[1] && m[1].ruolo === 'utente' && String(m[1].testo || '').indexOf(domanda) === 0) return m[0].testo || '';
        }
      } catch (e) { /* la rete non e' ancora tornata: si riprova */ }
      if (Date.now() >= fineAttesa) return '';
      await new Promise(function (ok) { setTimeout(ok, 2000); });
    }
  }
  var RECUPERO = 'La connessione &egrave; caduta: recupero la risposta&hellip;';
  /* il modulo non si salva nel database: se diceva di averlo aperto, si avvisa */
  function notaCaduta(testo) {
    return '<br><span class="asst-nota">La connessione era caduta e ho recuperato la risposta.'
      + (/\bapert[oaie]\b|premi «/i.test(testo) ? ' La finestra per&ograve; non si &egrave; aperta: se ti serve, richiedimela.' : '') + '</span>';
  }

  async function caricaArchivio() {
    var box = document.getElementById('chat-elenco');
    if (!box || !window._gc || !window._gc.rpc) return;
    try {
      var r = await window._gc.rpc('chat_elenco', { p_quante: 40, p_mestiere: reparto() });
      if (r && r.error) throw r.error;
      var righe = r.data || [];
      /* 16 dic 2026 — in cima «Le tue richieste» (quelle prese in carico), se ce ne sono */
      var rich = '';
      try {
        var ses = (await window._gc.auth.getSession()).data.session;
        if (ses) {
          var q = await window._gc.from('supporto_messaggi').select('id', { count: 'exact', head: true }).eq('user_id', ses.user.id).eq('da_admin', false);
          var nr = (q && !q.error && q.count) || 0;
          if (nr) rich = '<div class="chat-riga chat-richieste" data-richieste="1"><span class="ct"><span class="cn">Le tue richieste</span>'
            + '<span class="cq">prese in carico da Emilia &middot; ' + nr + (nr === 1 ? ' richiesta' : ' richieste') + '</span></span></div>';
        }
      } catch (_) {}
      if (!righe.length) { box.innerHTML = rich + '<div class="chat-vuoto">Qui compaiono le chat di prima.</div>'; return; }
      var qui = chiacchierata();
      box.innerHTML = rich + righe.map(function (c) {
        return '<div class="chat-riga' + (c.conversazione_id === qui ? ' aperta' : '') + '" data-conv="' + esc(c.conversazione_id) + '">'
          + '<span class="ct"><span class="cn">' + esc(c.titolo) + '</span>'
          + '<span class="cq">' + esc(dataChat(c.iniziata || c.quando)) + ' &middot; ' + (c.messaggi || 0) + ((c.messaggi || 0) === 1 ? ' messaggio' : ' messaggi') + '</span></span>'
          + '<button class="chat-butta" type="button" title="Butta questa chat" data-butta="' + esc(c.conversazione_id) + '">&times;</button>'
          + '</div>';
      }).join('');
    } catch (e) {
      box.innerHTML = '<div class="chat-vuoto">Non riesco a leggere le chat di prima.</div>';
    }
  }

  /* riapre una chiacchierata: i messaggi si rileggono dal database */
  async function apriChiacchierata(conv, zitto) {
    if (!conv) return;
    conversazione = conv;
    try { sessionStorage.setItem(chiaveConv(), conv); } catch (e) {}
    var r = righe(); if (r) r.innerHTML = '';
    if (!window._gc) return;
    try {
      var res = await window._gc.from('gest_chat_messaggi')
        .select('ruolo,testo,created_at')
        .eq('conversazione_id', conv).is('eliminato_il', null)
        /* ⛔ 30 agosto 2026 (sera): le chat vecchie hanno domanda e risposta
           con lo STESSO orario al millesimo, e a parita' di orario Postgres
           le restituisce nell'ordine che gli pare: si riaprivano chat con la
           risposta scritta sopra la domanda. A parita' di orario 'utente'
           deve venire prima di 'ai', e in ordine decrescente sull'alfabeto
           'utente' viene prima. */
        .order('created_at', { ascending: true })
        .order('ruolo', { ascending: false })
        .limit(200);
      if (res && !res.error && res.data) {
        res.data.forEach(function (m) {
          if (!m.testo) return;
          rigaGiorno(m.created_at);
          scrivi(m.ruolo === 'ai' ? 'ai' : 'utente',
                 m.ruolo === 'ai' ? testoRisposta(m.testo) : esc(m.testo),
                 null, m.ruolo === 'ai');
        });
      }
    } catch (e) { if (!zitto) scrivi('ai', 'Non riesco a rileggere questa chat.'); }
    caricaArchivio();
    mostraOggi();
  }

  function nuovaChat() {
    conversazione = null;
    try { sessionStorage.removeItem(chiaveConv()); } catch (e) {}
    chiacchierata();
    var r = righe(); if (r) r.innerHTML = '';
    caricaArchivio();
    mostraOggi();
    var c = document.getElementById('chat-domanda'); if (c) c.focus();
  }

  async function svuotaUna(conv) {
    if (!conv || !window._gc) return;
    /* 11 nov 2026 — collaudo 3.17: la × buttava subito, e la chat NON va
       nel Cestino. Un tocco sbagliato e la perdevi. Adesso chiede, col nome. */
    var riga = document.querySelector('.chat-riga[data-conv="' + (window.CSS && CSS.escape ? CSS.escape(conv) : conv) + '"] .cn');
    var tit = riga ? riga.textContent.trim() : '';
    if (tit.length > 60) tit = tit.slice(0, 57) + '…';
    var dom = 'Buttare la chat' + (tit ? ' «' + tit + '»' : '') + '?';
    var ok = (typeof window.tiChiedi === 'function')
      ? await window.tiChiedi('Non va nel Cestino: non si recupera.', { titolo: dom, si: 'Sì, elimina', no: 'No', rosso: true })
      : window.confirm(dom + ' Non si recupera.');
    if (!ok) return;
    try {
      var r = await window._gc.rpc('chat_svuota', { p_conversazione: conv });
      if (r && r.error) throw r.error;
      if (conv === chiacchierata()) nuovaChat(); else caricaArchivio();
    } catch (e) { scrivi('ai', 'Non sono riuscito a buttarla: riprova.'); }
  }

  async function manda() {
    /* se sta ancora ascoltando, prima lo ferma: se no continuerebbe a scrivere
       nella casella gia' svuotata */
    var micOn = document.getElementById('chat-mic');
    if (micOn && micOn.classList.contains('aic-mic--on')) micOn.click();
    if (inCorso) return;
    var casella = document.getElementById('chat-domanda');
    var domanda = (casella.value || '').trim();
    /* ⛔ con una foto allegata basta la foto: «leggila» lo diciamo noi.
       Chiedere di scrivere qualcosa quando ha gia' allegato la bolla e'
       una porta chiusa in faccia per niente. */
    if (!domanda && allegato) domanda = 'Guarda questo e dimmi cosa c\'è scritto.';
    if (!domanda) return;

    /* ⛔ 30 agosto 2026, DIFETTO TROVATO DA ALESSIO AL PRIMO INVIO VERO.
       L'allegato si vedeva nella bolla del messaggio, ma alla chat arrivava
       un messaggio senza foto: «non vedo nessuna foto allegata».
       Il motivo: `scordaAllegato()` sta attaccato alla riga che disegna la
       bolla, e quella riga viene PRIMA della partenza. Quindi quando si
       costruiva il pacco da mandare, `allegato` era gia' tornato a null.
       Un attimo di troppo, e la foto non partiva mai.
       ⚠️ Adesso l'allegato si mette da parte QUI, prima di qualunque cosa,
       e si manda questa copia. Svuotare la casella resta dov'era. */
    var allegatoDaMandare = allegato;

    var mid = reparto();
    if (!mid) { scrivi('ai', 'Prima entra in un reparto: la chat guarda i dati del reparto in cui sei.'); return; }
    var t = gettone();
    if (!t) { scrivi('ai', 'La sessione è scaduta. Rientra e riprova.'); return; }

    inCorso = true;
    var apertoUnModulo = false;
    var fermato = false;
    casella.value = '';
    annulla = (typeof AbortController === 'function') ? new AbortController() : null;
    var bottoneManda = document.getElementById('chat-manda');
    /* ⛔ NON si spegne piu': mentre risponde deve restare cliccabile,
       se no non c'e' niente da premere per fermarla. */
    bottoneManda.textContent = 'Ferma';
    rigaGiorno();
    scrivi('utente', esc(domanda)
      + (allegatoDaMandare ? '<br><span class="chip">' + esc(allegatoDaMandare.nome) + '</span>' : ''));
    /* si svuota subito: una foto per messaggio, e se ne manda un secondo
       senza accorgersene la pagherebbe due volte */
    scordaAllegato();
    var attesa = scrivi('attesa', 'Sto guardando&hellip;');

    var convQui = chiacchierata(), partita = Date.now(), segnale = annulla ? annulla.signal : null, risposto = false;
    try {
      var r = await fetch(FUNZIONE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + t },
        signal: annulla ? annulla.signal : undefined,
        body: JSON.stringify({
          domanda: domanda,
          conversazione_id: convQui,
          mestiere_id: mid,
          sezione: sezioneAperta(),
          /* 7 nov 2026 — impresa, artigiano o studio: serve alla chat per
             usare le PAROLE giuste (pratiche/lavori). Non apre niente: chi
             e' l'iscritto lo decide il server dal gettone. */
          ruolo: (typeof ruoloUtente !== 'undefined') ? ruoloUtente : null,
          allegato: allegatoDaMandare
        })
      });
      /* ============================================================
         ⛔ 30 agosto 2026 — LA RISPOSTA ARRIVA A PEZZI.
         ============================================================
         La function risponde con un flusso: una riga di JSON per volta,
         separate da un a capo.
             {"pezzo":"...")   una manciata di parole appena scritte
             {"fine":true,...} l'ultima riga: quanti ne restano, il modulo,
                               e l'errore se non e' andata
         ⚠️ Il vecchio modo (la risposta tutta insieme) resta qui sotto e
            funziona ancora: lo usano gli errori del piano e dei crediti,
            che rispondono col loro codice PRIMA che il flusso parta. Cosi'
            se un domani la function tornasse indietro, la chat non si
            accorge di niente.
         ⚠️ Fermare a meta' lascia scritto quello che era gia' arrivato: il
            resto lo trovi riaprendo la chat, perche' il server la finisce
            comunque e la salva intera.
         ============================================================ */
      risposto = true;   /* il server ha risposto: da qui in poi si sa che la domanda e' arrivata */
      var tipo = '';
      try { tipo = r.headers.get('content-type') || ''; } catch (e) {}
      var aPezzi = r.ok && tipo.indexOf('ndjson') >= 0 && r.body && typeof r.body.getReader === 'function';

      if (aPezzi) {
        if (attesa) attesa.remove();
        var bolla = scrivi('ai', '');
        var scatola = righe();
        var lettore = r.body.getReader();
        var dec = new TextDecoder();
        var resto = '', testo = '', fine = null;
        while (true) {
          var p;
          /* se la rete cade qui, non si butta via tutto: si recupera sotto */
          try { p = await lettore.read(); } catch (cad) { if (cad && cad.name === 'AbortError') throw cad; break; }
          if (p.done) break;
          resto += dec.decode(p.value, { stream: true });
          var lin = resto.split('\n');
          resto = lin.pop();
          for (var i = 0; i < lin.length; i++) {
            if (!lin[i]) continue;
            var o; try { o = JSON.parse(lin[i]); } catch (e) { continue; }
            if (typeof o.pezzo === 'string') {
              testo += o.pezzo;
              /* si ridisegna tutta la bolla ogni volta: e' poco testo, e cosi'
                 il grassetto e i pulsanti «Aprilo» si formano da soli appena
                 la riga e' completa */
              bolla.innerHTML = testoRisposta(testo);
              if (scatola) scatola.scrollTop = scatola.scrollHeight;
            }
            if (o.fine) fine = o;
          }
        }
        /* 24 dic 2026 — manca l'ultima riga (`fine`): la rete e' caduta a meta' */
        var recuperata = false;
        if (!fine) {
          bolla.innerHTML = (testo ? testoRisposta(testo) + '<br>' : '') + '<span class="asst-nota">' + RECUPERO + '</span>';
          if (scatola) scatola.scrollTop = scatola.scrollHeight;
          var oraServer = Date.parse(r.headers.get('date') || '');   /* l'orologio del server, non quello del telefono */
          /* la domanda porta l'ora di arrivo, qualche secondo prima: si parte da 30 s indietro */
          var ripresa = await recuperaRisposta(convQui, domanda, (oraServer || partita) - 30000, 40000, segnale);
          if (ripresa) { testo = ripresa; recuperata = true; }
          bolla.innerHTML = testoRisposta(testo) + (recuperata ? notaCaduta(testo)
            : (testo ? '<br><span class="asst-nota">La risposta si &egrave; interrotta qui: la rete &egrave; caduta.</span>' : ''));
          if (testo) caricaArchivio();
        }
        if (!testo) {
          /* 16 dic 2026 — non ha risposto: la domanda la prende in carico lei */
          bolla.innerHTML = 'Adesso non riesco a risponderti.';
          prendiInCarico(domanda, '(nessuna risposta: ' + ((fine && fine.errore) || 'errore') + ')', bolla);
        } else {
          if (/\[assistenza\]/i.test(conSegnalino(testo))) prendiInCarico(domanda, testo.replace(/\[[a-z:_-]+\]/gi, ' '), bolla);
          var cop = document.createElement('button');
          cop.type = 'button'; cop.className = 'chip';
          cop.setAttribute('data-copia', '1'); cop.textContent = 'Copia';
          bolla.appendChild(document.createElement('br'));
          bolla.appendChild(cop);
          /* 8 ott 2026 — «Copia» arriva DOPO l'ultimo pezzo di testo: se non
             si scende ancora, resta tagliato sotto il bordo */
          if (scatola) scatola.scrollTop = scatola.scrollHeight;
        }
        if (fine) {
          /* se l'ha pagato il pacchetto, il pacchetto e' sceso di uno */
          if (fine.come_pagato === 'comprato' && messaggiComprati > 0) messaggiComprati--;
          scriviRestanti(fine.restanti);
          caricaArchivio();
          /* ⛔ il modulo si apre DOPO aver scritto la risposta: se si aprisse
             prima, la finestra coprirebbe la riga che dice cosa ci ha messo. */
          if (fine.modulo) apertoUnModulo = apriModulo(fine.modulo);
        }
        inCorso = false;
        annulla = null;
        bottoneManda.textContent = 'Manda';
        bottoneManda.disabled = false;
        if (!apertoUnModulo) casella.focus();
        return;
      }

      var d = await r.json().catch(function () { return {}; });
      if (attesa) attesa.remove();

      if (r.ok && d.risposta) {
        var bollaR = scrivi('ai', testoRisposta(d.risposta), null, true);
        if (/\[assistenza\]/i.test(conSegnalino(d.risposta))) prendiInCarico(domanda, d.risposta.replace(/\[[a-z:_-]+\]/gi, ' '), bollaR);
        /* se questo messaggio l'ha pagato il pacchetto, il pacchetto e' sceso */
        if (d.come_pagato === 'comprato' && messaggiComprati > 0) messaggiComprati--;
        scriviRestanti(d.restanti);
        caricaArchivio();   /* la chiacchierata nuova compare subito a destra */
        /* ⛔ il modulo si apre DOPO aver scritto la risposta: se si aprisse
           prima, la finestra coprirebbe la riga che dice cosa ci ha messo. */
        if (d.modulo) apertoUnModulo = apriModulo(d.modulo);
      } else if (d.serve_pro) {
        /* la frase la scrive il server: sa se e' un assaggio finito o
           un piano che non c'e'. Qui si aggiunge solo la strada per
           comprare, che e' il pannello: le porte stanno li'. */
        scrivi('ai', esc(d.error || 'La Chat con AI fa parte del Gestionale AI.')
          + (d.assaggio_finito ? (window.GESTIONALE_BASE_APERTO===true ? '<br><a href="/pannello-impresa.html?attiva=chat">Attiva l\'assistenza AI e chat</a>' : '<br><a href="/pannello-impresa.html#dashboard">Attiva il Gestionale AI dal pannello</a>') : ''));
      } else if (d.serve_messaggi || d.serve_crediti) {
        /* ⛔ 14 set 2026: `serve_crediti` e' il nome vecchio, di quando la
           chat mangiava i crediti dell'assistenza. Resta riconosciuto solo
           per il minuto in cui il sito e' pubblicato a meta'. */
        var bollaM = scrivi('ai', esc(d.error)
          + '<br><a href="/ricarica-crediti.html">Compra crediti</a>');
        /* 16 dic 2026 — anche senza messaggi la domanda non si perde: la prende in carico lei */
        prendiInCarico(domanda, '(messaggi del mese finiti)', bollaM);
      } else {
        /* ⚠️ se non ha risposto, il messaggio e' gia' tornato indietro:
           lo fa la function con refund_chat_message. Qui si dice solo che
           non e' andata, e si manda dove c'e' una persona vera. */
        /* 16 dic 2026 — non ha risposto: la domanda la prende in carico lei */
        var bollaE = scrivi('ai', 'Adesso non riesco a risponderti.');
        prendiInCarico(domanda, '(nessuna risposta: ' + (d.error || 'errore') + ')', bollaE);
      }
    } catch (e) {
      if (attesa) attesa.remove();
      if (e && e.name === 'AbortError') {
        fermato = true;
        scrivi('ai', 'Va bene, ho lasciato perdere.<br>'
          + '<span class="asst-nota">Il messaggio era gi&agrave; partito, quindi resta contato.</span>');
      } else {
        /* 24 dic 2026 — la domanda puo' essere arrivata lo stesso: si guarda
           per poco (se non e' mai partita non c'e' niente da aspettare) */
        var bollaC = scrivi('ai', '<span class="asst-nota">' + RECUPERO + '</span>');
        var ripresaC = '';
        if (!risposto) { try { ripresaC = await recuperaRisposta(convQui, domanda, partita - 5000, 14000, segnale); } catch (f) { fermato = true; } }
        if (bollaC) bollaC.innerHTML = ripresaC ? testoRisposta(ripresaC) + notaCaduta(ripresaC)
          : fermato ? 'Va bene, ho lasciato perdere.' : 'Non sono riuscita a risponderti: la rete non ha risposto. Riprova.';
        if (ripresaC) caricaArchivio();
      }
    }

    inCorso = false;
    annulla = null;
    bottoneManda.textContent = 'Manda';
    bottoneManda.disabled = false;
    /* ⛔ 29 agosto 2026 — IL CURSORE NON SI RIPRENDE IL MODULO.
       Se la risposta ha aperto un modulo, il cursore adesso sta nella
       prima casella da controllare: riportarlo qui vorrebbe dire
       trovarsi il modulo aperto davanti e scrivere nella chat dietro.
       Trovato dal banco del ponte, non a occhio: la riga stava in fondo
       a `manda`, cioe' DOPO che il modulo si era gia' aperto. */
    if (!apertoUnModulo) casella.focus();
  }

  /* ------------------------------------------------------------------
     ACCENDI LA VOCE — solo se il cancello ha detto che ha il Gestionale AI.
     `window._chatPro` arriva dopo, quando il cancello ha finito di
     leggere la riga dell'impresa: si aspetta, senza fretta e senza
     restare ad aspettare per sempre.
     ------------------------------------------------------------------ */
  function accendi() {
    var b = document.getElementById('tab-chat');
    if (b) b.style.display = '';
    disegna();
  }

  var tentativi = 0;
  function aspettaIlPiano() {
    /* ⛔ 30 agosto: si accende anche per l'assaggio (10 messaggi in
       tutto), se no chi non ha il piano non sa nemmeno che esiste. */
    if (window._chatPro === true || window._chatAssaggio === true) { accendi(); return; }
    /* deciso: se non ha il Gestionale AI la voce resta spenta e non si dice niente.
       Il posto dove si offre il Gestionale AI e' la pagina dei prezzi, non il menu
       di chi sta lavorando. */
    if (window._chatPro === false && window._chatAssaggio === false) return;
    if (++tentativi > 60) return;           /* ~30 secondi e poi basta */
    setTimeout(aspettaIlPiano, 500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', aspettaIlPiano);
  } else {
    aspettaIlPiano();
  }
})();

/* ✦ 16 dic 2026 — unione delle 6 Emilia, passo 6: il gestionale carica il
   nucleo (js/emilia.js, senza ?v: cache corta apposta), che porta anche la voce.
   Se il nucleo non si carica, la voce si carica da sola come prima. */
(function(){try{
  function voceDaSola(){try{if(window.emiliaVoce||document.querySelector('script[data-emv-file]'))return;var v=document.createElement('script');v.src='/js/emilia-voce.js';v.defer=true;v.setAttribute('data-emv-file','1');(document.head||document.documentElement).appendChild(v);}catch(_){}}
  if(window.emilia||document.querySelector('script[data-emilia-nucleo]'))return;
  var s=document.createElement('script');s.src='/js/emilia.js';s.defer=true;s.setAttribute('data-emilia-nucleo','1');
  s.onerror=voceDaSola;(document.head||document.documentElement).appendChild(s);
}catch(_){}})();
