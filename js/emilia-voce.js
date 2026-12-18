/* =====================================================================
   ✦ 16 dic 2026 — EMILIA PARLA (pezzo 6 del piano «potenziare Emilia»)

   Un file solo per TUTTE le Emilia: gestionale (Chat con AI), pannelli
   (Parla con TrovaImpresa), nuvoletta del sito, TrovaImpresa Studio Web e scheda
   pubblica, app operaio (Giornate), «Emilia ti consiglia» (home e Forum).

   - «🎤 Parla»: premi, parli, quando ti fermi la domanda PARTE DA SOLA
     (come una telefonata) e Emilia risponde ANCHE A VOCE.
   - «🔊 Ascolta»: legge a voce l'ultima risposta (anche se hai scritto).
     Mentre parla diventa «■ Basta».
   - Gratis: riconoscimento e voce sono del browser/telefono. Niente passa
     dai nostri server, niente crediti.
   - Dove il browser non sa ascoltare (Firefox, alcune app) «Parla» non
     compare; dove non sa parlare non compare «Ascolta».

   ⛔ Non si tocca il modo in cui ogni Emilia manda e disegna: qui si
      riempie la SUA casella e si preme il SUO pulsante, e si legge la SUA
      ultima risposta. La tabella POSTI dice dove sta ogni cosa: chi cambia
      gli id di una chat di Emilia la aggiorna QUI.
   ⛔ Leggere a voce non salva e non manda niente a nessuno.
   Prova senza microfono (browser dell'app): window.emiliaVoce.prova('testo')
   fa come se l'avessi detto; window.emiliaVoce.detto = cosa ha letto.
   ===================================================================== */
(function () {
  if (window.emiliaVoce) return;
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  var TTS = ('speechSynthesis' in window) && typeof window.SpeechSynthesisUtterance === 'function';
  var PENSA = /^\s*(sto pensando|sto scrivendo|un attimo|emilia sta guardando)/i;

  /* ---------- DOVE STA OGNI EMILIA ---------- */
  function testoDi(el) {
    if (!el) return '';
    var c = el.cloneNode(true);
    Array.prototype.forEach.call(c.querySelectorAll('button,script,style,input,textarea,.emv-x'), function (x) { x.remove(); });
    /* le righe di un elenco o di un paragrafo non si attaccano («si fa:1. Apri…»): un a capo dopo ognuna */
    Array.prototype.forEach.call(c.querySelectorAll('li,p,div,br,h1,h2,h3,h4,tr,ol,ul'), function (x) { x.appendChild(document.createTextNode('\n')); });
    return c.textContent || '';
  }
  function ultimo(lista, sel) {
    var l = lista.querySelectorAll(sel); return l.length ? l[l.length - 1] : null;
  }
  var POSTI = [
    { nome: 'gestionale', casella: '#chat-domanda', invia: '#chat-manda', lista: '#chat-righe', lei: '.asst-msg.suo',
      mic: function (c) { var v = document.getElementById('chat-mic'); if (v) v.style.display = 'none';
        /* 16 dic 2026: con le 3 scelte i pulsanti vanno su una riga loro SOTTO la casella (dentro la riga schiacciavano la casella a 30 px) */
        var r = c.closest('.asst-scrivi'); return r ? { dopo: r, riga: true } : { dopo: document.getElementById('chat-piu') }; } },
    { nome: 'pannelli', casella: '#ai-supporto-prompt', invia: '#btn-ai-supporto', lista: '#ai-msgs', lei: '.em-bolla',
      mic: function (c, inv) { return { dopo: inv.parentNode, riga: true }; } },
    { nome: 'operaio', casella: '#ope-testo', invia: '#ope-invia', lista: '#ope-msgs', lei: '.ope-b.sua',
      mic: function (c, inv) { return { prima: inv, riga: true }; } },
    { nome: 'star', casella: '#em-in', invia: '#em-invia', lista: '#em-msgs', lei: '.em-m.lei:not(.pensa)',
      mic: function (c) { return { primaDi: c.form, riga: true }; } },
    { nome: 'consiglia', casella: '.emc-scrivi input', invia: '.emc-via', lista: '.emc-risposta',
      risposta: function (lista) {
        if (lista.hidden || lista.querySelector('.emc-attesa')) return null;
        var p = [];
        Array.prototype.forEach.call(lista.querySelectorAll('.emc-sembra,.emc-passi li,.emc-prezzo .emc-etichetta,.emc-prezzo .emc-cifra,.emc-prezzo .emc-per,.emc-vuoto,.emc-avviso'), function (x) { p.push(testoDi(x)); });
        if (lista.querySelector('.emc-pronta')) p.push('Ti ho preparato la richiesta: la trovi qui sotto, puoi cambiarla.');
        return p.length ? { el: lista.firstElementChild, testo: p.join('. ') } : null;
      },
      mic: function (c) { return { dopo: c.parentNode, riga: true }; } },
    { nome: 'sito', casella: '#ti-input', invia: function (c) { var b = c.nextElementSibling; return b && b.classList.contains('ti-btn') ? b : null; }, lista: '#ti-body',
      risposta: function (lista) {
        var m = lista.querySelectorAll('.ti-msg'); if (!m.length) return null;
        if (lista.querySelector('#ti-input')) return null;   /* e' ancora il menu iniziale */
        var p = []; Array.prototype.forEach.call(m, function (x) { p.push(testoDi(x)); });
        return { el: m[0], testo: p.join('. ') };
      },
      mic: function (c, inv) { return { prima: inv, riga: true, senzaAscolta: true }; } }
  ];

  /* ---------- LO STILE (lilla di Emilia) ---------- */
  var MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v1a7 7 0 0 1-14 0v-1"/><path d="M12 18v4"/></svg>';
  var CASSA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>';
  var STOP = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
  var css = ''
    + '.emv{display:inline-flex;gap:8px;align-items:stretch;flex:0 0 auto}'
    + '.emv.emv-riga{display:flex;width:100%;margin:12px 0 0}'
    + '.emv.emv-riga .emv-b{flex:1}'
    + '.emv-b{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;min-width:48px;padding:0 16px;border-radius:12px;'
    +   'border:2px solid #b57edc;background:#fff;color:#6d2e8f;font:inherit;font-size:17px;font-weight:800;cursor:pointer;white-space:nowrap;box-sizing:border-box}'
    + '.emv-b svg{width:22px;height:22px;flex:0 0 22px}'
    + '.emv-b:hover{background:#f6effb}'
    + '.emv-b.emv-on{background:linear-gradient(135deg,#b57edc,#6d2e8f);border-color:#6d2e8f;color:#fff}'
    + '.emv-b.emv-on svg{animation:emvPulsa 1s ease-in-out infinite}'
    + '@keyframes emvPulsa{50%{opacity:.35}}'
    + '.emc .emv-riga{margin:-12px 0 26px}'
    + '.emc .emv-b{font-size:19px;min-height:54px}'
    + '#em-box .emv-riga{margin:0;padding:12px 14px 0;border-top:1px solid #eee;background:#fff;box-sizing:border-box}'
    + '#em-box .emv-riga+#em-scrivi{border-top:0}'
    + '@media(max-width:880px){#chat .emv{display:flex;width:100%}#chat .emv-b{flex:1}}'
    + '#ope-scrivi .emv-b{min-height:56px;font-size:19px;border-radius:16px}'
    + '#ti-body .emv-riga{margin:10px 0 0}'
    + '#chat .emv-riga{margin:8px 0 0}'
    /* 16 dic 2026: le 3 scelte di Alex (come usare Emilia) */
    + '.emv.emv-con-modi{display:flex;flex-direction:column;align-items:stretch;gap:8px;width:100%;flex:1 1 100%}'
    /* 16 dic 2026 — nella chat del gestionale la colonna e' verticale: «flex:1 1 100%» qui si mangiava
       tutta l'altezza e lasciava ai messaggi →48← px. Nella colonna i tre pulsanti restano alti quanto servono. */
    + '#chat .chat-col > .emv{flex:0 0 auto}'
    + '#em-box > .emv{flex:0 0 auto}'   /* 18 dic 2026: lo stesso per la chat dei siti e delle schede */
    + '.emv-modi{display:flex;gap:6px;width:100%}'
    + '.emv-m{flex:1 1 0;display:flex;align-items:center;justify-content:center;gap:6px;min-height:48px;padding:6px 8px;border-radius:12px;border:2px solid #e7d6f3;'
    +   'background:#fff;color:#6d2e8f;font:inherit;font-size:15px;font-weight:700;line-height:1.15;cursor:pointer;text-align:center;box-sizing:border-box}'
    + '.emv-m svg{width:20px;height:20px;flex:0 0 20px}'
    + '.emv-m:hover{background:#f6effb}'
    + '.emv-m[aria-checked=true]{background:#6d2e8f;border-color:#6d2e8f;color:#fff}'
    + '.emv-b[hidden]{display:none!important}'
    + '.emv-az{display:flex;gap:8px;width:100%}.emv-az .emv-b{flex:1}.emv-az:empty{display:none}'
    + '@media(max-width:480px){.emv-m{flex-direction:column;gap:2px;font-size:14px;padding:6px 4px}}';
  var st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);

  /* ---------- LA VOCE DI EMILIA ---------- */
  var voceScelta = null;
  function puntiVoce(x) {
    var n = x.name || '', p = 0;
    if (/natural|neural/i.test(n)) p += 100;                 /* Edge: «Isabella Online (Natural)» */
    else if (/premium|migliorat|enhanced/i.test(n)) p += 90; /* iPhone e Mac: voci scaricate */
    else if (/google/i.test(n)) p += 80;                     /* Chrome: «Google italiano» */
    else if (/siri/i.test(n)) p += 70;
    if (/alice|federica|paola|isabella|elsa|carla|emma|female|donna/i.test(n)) p += 10;
    if (/cosimo|luca|diego|giuseppe|male\b/i.test(n)) p -= 5;
    if (/^it-IT$/i.test(x.lang || '')) p += 2;
    return p;
  }
  function scegliVoce() {
    if (!TTS) return null;
    var v = speechSynthesis.getVoices().filter(function (x) { return /^it/i.test(x.lang); });
    if (!v.length) return null;
    /* 16 dic 2026 (Alex: «molto robotica»): si prende la voce MIGLIORE, non la prima.
       Elsa e Cosimo (Windows di serie) sono le ultime. */
    voceScelta = v.slice().sort(function (a, b) { return puntiVoce(b) - puntiVoce(a); })[0];
    return voceScelta;
  }
  if (TTS) { scegliVoce(); try { speechSynthesis.addEventListener('voiceschanged', scegliVoce); } catch (_) {} }

  function perVoce(t) {
    return String(t || '')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/[←-⇿➔➡]/g, ' ')
      .replace(/\p{Extended_Pictographic}|️|✦/gu, '')
      .replace(/[*_#`>|]+/g, ' ')
      .replace(/\s*\n+\s*/g, '. ')
      .replace(/(\d)\s*[-–]\s*(\d)/g, '$1 a $2')
      .replace(/(\d)\s*€/g, '$1 euro').replace(/€\s*(\d)/g, '$1 euro ')
      .replace(/\s*\.\s*(\.\s*)+/g, '. ')
      .replace(/([:;,!?])\s*\.(\s|$)/g, '$1 ')
      .replace(/\s{2,}/g, ' ').trim();
  }
  function pezzi(t) {
    var frasi = t.match(/[^.!?;:]+[.!?;:]*/g) || [t], out = [], cur = '';
    frasi.forEach(function (f) {
      if ((cur + f).length > 180 && cur) { out.push(cur.trim()); cur = ''; }
      cur += f;
    });
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  var parlaOra = false, tuttiAscolta = [];
  /* 16 dic 2026 — IL CONTATORE DI EMILIA: ogni domanda mandata con «Scrivi e
     ascolta» o «Parla e ascolta» lascia un segno (solo il nome del posto) a
     netlify/functions/emilia-segna.js. Niente nomi, niente testi. Se non
     arriva non succede niente. */
  function segna(P) {
    try {
      fetch('/.netlify/functions/emilia-segna', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ posto: P.nome }), keepalive: true }).catch(function () {});
    } catch (_) {}
  }
  /* ---------- COME USARE EMILIA (16 dic 2026, scelta di Alex) ----------
     3 pulsanti in tutte le Emilia: «Scrivi e leggi» (come prima), «Scrivi e
     ascolta» (scrivi, la risposta si legge a voce da sola), «Parla e ascolta»
     (tutto a voce). Uno solo per tutte, resta sul dispositivo (localStorage). */
  var MODI = [
    { k: 'leggi', t: 'Scrivi e leggi', ico: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>' },
    { k: 'ascolta', t: 'Scrivi e ascolta', ico: CASSA },
    { k: 'parla', t: 'Parla e ascolta', ico: MIC }
  ];
  function leggiModo() {
    var m = ''; try { m = localStorage.getItem('emiliaModo') || ''; } catch (_) {}
    if (m === 'parla' && !SR) m = 'ascolta';
    return /^(leggi|ascolta|parla)$/.test(m) ? m : 'leggi';
  }
  var modoOra = leggiModo(), tuttiModi = [];
  function mettiModo(m) {
    modoOra = m; try { localStorage.setItem('emiliaModo', m); } catch (_) {}
    if (m === 'leggi') zitta();
    tuttiModi.forEach(function (f) { f(); });
  }
  function aggiornaAscolta() {
    tuttiAscolta.forEach(function (b) {
      b.classList.toggle('emv-on', parlaOra);
      b.innerHTML = parlaOra ? STOP + '<span>Basta</span>' : CASSA + '<span>Ascolta</span>';
      b.setAttribute('aria-label', parlaOra ? 'Basta, ferma la voce' : 'Ascolta la risposta di Emilia');
      b.title = parlaOra ? 'Ferma la voce' : 'Ascolta la risposta';
    });
  }
  function zitta() {
    if (TTS) { try { speechSynthesis.cancel(); } catch (_) {} }
    parlaOra = false; aggiornaAscolta();
  }
  function di(testo) {
    var t = perVoce(testo);
    if (!t) return;
    api.detto.push(t); if (api.detto.length > 20) api.detto.shift();
    if (!TTS) return;
    zitta();
    var lista = pezzi(t), v = voceScelta || scegliVoce();
    parlaOra = true; aggiornaAscolta();
    lista.forEach(function (p, i) {
      var u = new SpeechSynthesisUtterance(p);
      u.lang = 'it-IT'; if (v) u.voice = v; u.rate = 1; u.pitch = 1;
      if (i === lista.length - 1) { u.onend = u.onerror = function () { parlaOra = false; aggiornaAscolta(); }; }
      speechSynthesis.speak(u);
    });
  }
  /* sull'iPhone la voce parte solo se il primo «parla» nasce da un tocco */
  var sbloccata = false;
  function sblocca() {
    if (sbloccata || !TTS) return; sbloccata = true;
    try { var u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (_) {}
  }

  /* ---------- UNA EMILIA COLLEGATA ---------- */
  function trova(sel, radice) { return typeof sel === 'string' ? (radice || document).querySelector(sel) : null; }

  function rispostaDi(P, lista) {
    if (P.risposta) return P.risposta(lista);
    var el = ultimo(lista, P.lei); if (!el) return null;
    var t = testoDi(el);
    return t.trim() ? { el: el, testo: t } : null;
  }

  function collega(P, casella) {
    if (casella.dataset.emv) return;
    var inv = typeof P.invia === 'function' ? P.invia(casella) : (P.nome === 'consiglia' ? casella.parentNode.querySelector(P.invia) : trova(P.invia));
    if (!inv) return;
    casella.dataset.emv = '1';
    casella.setAttribute('data-no-dettato', '');     /* niente secondo microfono di js/gest-dettato.js */
    var dove = P.mic(casella, inv) || {};
    if (!TTS) return;                                /* senza voce niente scelte: si scrive e si legge */
    var box = document.createElement('div');
    box.className = 'emv emv-con-modi' + (dove.riga ? ' emv-riga' : '');
    box.setAttribute('data-emv', P.nome);
    var modi = document.createElement('div'); modi.className = 'emv-modi'; modi.setAttribute('role', 'radiogroup'); modi.setAttribute('aria-label', 'Come vuoi usare Emilia');
    MODI.forEach(function (m) {
      if (m.k === 'parla' && !SR) return;
      var b = document.createElement('button'); b.type = 'button'; b.className = 'emv-m'; b.setAttribute('role', 'radio'); b.setAttribute('data-modo', m.k);
      b.innerHTML = m.ico + '<span>' + m.t + '</span>';
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); sblocca(); mettiModo(m.k); });
      modi.appendChild(b);
    });
    box.appendChild(modi);
    var az = document.createElement('div'); az.className = 'emv-az'; box.appendChild(az);
    var bMic = null, bAsc = null;
    if (SR) {
      bMic = document.createElement('button'); bMic.type = 'button'; bMic.className = 'emv-b emv-mic';
      az.appendChild(bMic);
    }
    bAsc = document.createElement('button'); bAsc.type = 'button'; bAsc.className = 'emv-b emv-asc';
    az.appendChild(bAsc); tuttiAscolta.push(bAsc);
    /* cosa si vede in ogni modo: leggi = niente; ascolta = «Ascolta»; parla = «Parla» + «Ascolta» */
    function mostraModo() {
      Array.prototype.forEach.call(modi.children, function (b) { b.setAttribute('aria-checked', b.getAttribute('data-modo') === modoOra ? 'true' : 'false'); });
      if (bMic) bMic.hidden = modoOra !== 'parla';
      bAsc.hidden = modoOra === 'leggi';
    }
    tuttiModi.push(mostraModo); mostraModo();
    if (dove.primaDi && dove.primaDi.parentNode) dove.primaDi.parentNode.insertBefore(box, dove.primaDi);
    else if (dove.dopo && dove.dopo.parentNode) dove.dopo.parentNode.insertBefore(box, dove.dopo.nextSibling);
    else inv.parentNode.insertBefore(box, inv);
    /* 18 dic 2026 — dove i pezzi della chat stanno IN COLONNA (#em-box dei siti Studio Web e
       delle schede pubbliche, e ogni altra chat fatta cosi') «flex:1 1 100%» di .emv-con-modi
       si mangiava tutta l'altezza: ai messaggi restavano →26← px, sul telefono E sul computer.
       Stesso difetto sistemato il 16 dic solo per #chat. Qui vale per tutte: in colonna i tre
       pulsanti restano alti quanto servono. */
    try { if (/^column/.test(getComputedStyle(box.parentNode).flexDirection)) box.style.flex = '0 0 auto'; } catch (e) {}
    aggiornaAscolta();

    var stato = { P: P, casella: casella, inv: inv, rec: null, ascolto: false, aspetta: null };
    var placeholder0 = casella.getAttribute('placeholder') || '';
    function etichettaMic() {
      if (!bMic) return;
      bMic.classList.toggle('emv-on', stato.ascolto);
      bMic.innerHTML = stato.ascolto ? STOP + '<span>Ho finito</span>' : MIC + '<span>Parla</span>';
      bMic.setAttribute('aria-label', stato.ascolto ? 'Ho finito di parlare' : 'Parla con Emilia');
      bMic.title = stato.ascolto ? 'Ho finito' : 'Parla con Emilia: ti risponde anche a voce';
      bMic.setAttribute('aria-pressed', stato.ascolto ? 'true' : 'false');
    }
    etichettaMic();
    function avviso(t) { casella.setAttribute('placeholder', t || placeholder0); }

    function manda() {
      var lista = trova(P.lista) || (P.nome === 'consiglia' ? casella.closest('.emc').querySelector(P.lista) : null);
      var r = lista ? rispostaDi(P, lista) : null;
      stato.aspetta = { lista: lista, el: r && r.el, testo: r ? r.testo : '', quando: Date.now() };
      guardaRisposta(stato);
      segna(P);
      inv.click();
    }

    /* «Scrivi e ascolta» / «Parla e ascolta»: anche chi SCRIVE e manda col suo
       pulsante o con Invio si sente la risposta (manda() segna da sé: niente doppioni) */
    function scrittaMandata() {
      if (modoOra === 'leggi' || stato.aspetta) return;
      sblocca();
      var lista = trova(P.lista) || (P.nome === 'consiglia' ? casella.closest('.emc').querySelector(P.lista) : null);
      var r = lista ? rispostaDi(P, lista) : null;
      stato.aspetta = { lista: lista, el: r && r.el, testo: r ? r.testo : '', quando: Date.now() };
      guardaRisposta(stato);
      segna(P);
    }
    inv.addEventListener('click', function () { if ((casella.value || '').trim()) scrittaMandata(); }, true);
    casella.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && (casella.value || '').trim()) scrittaMandata(); }, true);

    if (bMic) bMic.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      sblocca(); zitta();
      if (stato.ascolto) { try { stato.rec.stop(); } catch (_) {} return; }
      var rec; try { rec = new SR(); } catch (_) { avviso('Il microfono non parte: scrivi qui.'); return; }
      rec.lang = 'it-IT'; rec.continuous = false; rec.interimResults = true;
      var base = casella.value.replace(/\s+$/, ''), finale = '';
      rec.onresult = function (ev) {
        var provv = '';
        for (var i = ev.resultIndex; i < ev.results.length; i++) {
          var r = ev.results[i];
          if (r.isFinal) finale += (finale ? ' ' : '') + r[0].transcript.trim(); else provv += r[0].transcript;
        }
        casella.value = [base, finale, provv.trim()].filter(Boolean).join(' ');
        casella.dispatchEvent(new Event('input', { bubbles: true }));
      };
      var errore = '';
      rec.onerror = function (ev) {
        errore = ev.error;
        var m = { 'not-allowed': 'Il microfono è bloccato: scrivi qui.', 'service-not-allowed': 'Il microfono è bloccato: scrivi qui.',
          'no-speech': 'Non ho sentito niente. Riprova parlando più vicino.', 'audio-capture': 'Non trovo il microfono: scrivi qui.',
          'network': 'Per capire la voce serve internet.' };
        avviso(m[ev.error] || 'Il microfono si è fermato. Riprova.');
      };
      rec.onend = function () {
        stato.ascolto = false; stato.rec = null; etichettaMic();
        if (!errore && finale.trim()) { avviso(''); manda(); }
      };
      try { rec.start(); } catch (_) { avviso('Il microfono non parte. Riprova fra un attimo.'); return; }
      stato.rec = rec; stato.ascolto = true; avviso('Ti ascolto…'); etichettaMic();
    });

    if (bAsc) bAsc.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      sblocca();
      if (parlaOra) { zitta(); return; }
      var lista = trova(P.lista) || (P.nome === 'consiglia' ? casella.closest('.emc').querySelector(P.lista) : null);
      var r = lista ? rispostaDi(P, lista) : null;
      if (r && !PENSA.test(r.testo)) di(r.testo);
    });

    collegati.push(stato);
  }

  /* dopo una domanda DETTA: aspetta la risposta nuova, ferma da 1,2 s, e la legge */
  function guardaRisposta(stato) {
    var a = stato.aspetta; if (!a || !a.lista) return;
    var tic = null, ult = '', fine = Date.now() + 60000;
    var ob = new MutationObserver(function () { clearTimeout(tic); tic = setTimeout(controlla, 1200); });
    ob.observe(a.lista, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class'] });
    function controlla() {
      if (stato.aspetta !== a) { ob.disconnect(); return; }
      if (Date.now() > fine) { ob.disconnect(); stato.aspetta = null; return; }
      /* sta ancora rispondendo (pulsante spento o «Ferma»): si riguarda fra poco */
      if (stato.inv.disabled || /^\s*ferma\s*$/i.test(stato.inv.textContent || '')) { tic = setTimeout(controlla, 600); return; }
      var r = rispostaDi(stato.P, a.lista);
      if (!r || PENSA.test(r.testo)) return;
      var nuova = (r.el !== a.el && r.testo !== a.testo) || (r.el === a.el && r.testo !== a.testo);
      if (!nuova) return;
      if (r.testo !== ult) { ult = r.testo; clearTimeout(tic); tic = setTimeout(controlla, 1200); return; }
      ob.disconnect(); stato.aspetta = null;
      di(r.testo);
    }
  }

  /* ---------- SI COLLEGA DA SOLO dove compare una Emilia ---------- */
  var collegati = [];
  function giro() {
    POSTI.forEach(function (P) {
      Array.prototype.forEach.call(document.querySelectorAll(P.casella), function (c) {
        if (P.nome === 'consiglia' && !c.closest('.emc')) return;
        if (P.nome === 'sito' && !c.closest('#ti-body')) return;
        try { collega(P, c); } catch (_) {}
      });
    });
  }
  var t0 = null;
  function presto() { if (t0) return; t0 = setTimeout(function () { t0 = null; giro(); }, 80); }
  function parti() { giro(); try { new MutationObserver(presto).observe(document.body, { childList: true, subtree: true }); } catch (_) {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', parti); else parti();
  document.addEventListener('visibilitychange', function () { if (document.hidden) zitta(); });

  var api = {
    detto: [],
    di: di, zitta: zitta,
    sa: { ascoltare: !!SR, parlare: TTS },
    /* PROVA: come se avessi detto «testo» nell'Emilia che si vede ora */
    prova: function (testo, nome) {
      var s = collegati.filter(function (x) { return document.body.contains(x.casella) && (!nome || x.P.nome === nome) && x.casella.offsetParent !== null; }).pop()
        || collegati.filter(function (x) { return document.body.contains(x.casella) && (!nome || x.P.nome === nome); }).pop();
      if (!s) return false;
      s.casella.value = testo; s.casella.dispatchEvent(new Event('input', { bubbles: true }));
      var lista = trova(s.P.lista) || (s.P.nome === 'consiglia' ? s.casella.closest('.emc').querySelector(s.P.lista) : null);
      var r = lista ? rispostaDi(s.P, lista) : null;
      s.aspetta = { lista: lista, el: r && r.el, testo: r ? r.testo : '', quando: Date.now() };
      guardaRisposta(s); segna(s.P); s.inv.click();
      return s.P.nome;
    }
  };
  window.emiliaVoce = api;
})();
