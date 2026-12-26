/* js/pannello-cliente-casa.js — 26 dic 2026: «La mia casa» nel pannello del cliente.
   Scadenze · Lavori fatti · La casa. Si carica PRIMA di js/pannello-cliente.js, che le passa gli attrezzi (P).
   Dati: solo le funzioni cliente_* di sql/2026-12-26-cliente-casa.sql (guardano chi e' entrato).
   ⛔ I tempi non li inventiamo: la caldaia ha «ogni quanto» scelto dal cliente, le altre la data la mette lui. */
(function () {
  'use strict';
  var P, D = null, giro = 0, $ = function (id) { return document.getElementById(id); };
  var IC = {
    caldaia: '<path d="M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-6 1-10z"/>',
    condizionatori: '<path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17M9 4l3 3 3-3M9 20l3-3 3 3"/>',
    tetto: '<path d="M2 13 12 4l10 9M6 10v10h12V10"/>',
    solare: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
    cancello: '<path d="M4 21V7M20 21V7M4 10c5-4 11-4 16 0M4 18h16M8 9v9M12 8v10M16 9v9"/>',
    altra: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    casa: '<path d="M3 11 12 3l9 8"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    lente: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>', si: '<path d="M20 6 9 17l-5-5"/>', piu: '<path d="M12 5v14M5 12h14"/>',
    tel: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
    camp: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a2 2 0 0 0 3.4 0"/>'
  };
  function ico(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + '</svg>'; }
  function e(s) { return P.esc(s); }
  function X(h) { P.X.innerHTML = '<div class="casa">' + h + '</div>'; }
  /* le date del database sono «2027-01-20»: si leggono a mano, niente fusi orari */
  function dt(s) { var p = String(s).split('-'); return new Date(+p[0], p[1] - 1, +p[2]); }
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function oggi() { var o = new Date(); return new Date(o.getFullYear(), o.getMonth(), o.getDate()); }
  function mancano(s) { return Math.round((dt(s) - oggi()) / 864e5); }
  function bella(s) { var d = dt(s), x = { day: 'numeric', month: 'long' }; if (d.getFullYear() !== oggi().getFullYear() && Math.abs(mancano(s)) > 180) x.year = 'numeric'; return d.toLocaleDateString('it-IT', x); }
  function il(s) { var g = dt(s).getDate(); return (g === 8 || g === 11 ? 'l\u2019' : 'il ') + bella(s); }
  function quando(s) {
    var n = mancano(s);
    if (n < 0) return '<span class="tardi">Scaduto ' + il(s) + '</span>';
    return '<span>Entro ' + il(s) + (n === 0 ? ', oggi' : n === 1 ? ', domani' : n <= 60 ? ', fra ' + n + ' giorni' : '') + '</span>';
  }
  function euro(n) { return Number(n).toLocaleString('it-IT', { minimumFractionDigits: Number(n) % 1 ? 2 : 0, maximumFractionDigits: 2, useGrouping: 'always' }) + ' €'; }
  function testa(k) {
    return '<div class="tit"><h2>La mia casa</h2><div class="f">' + [['casa', 'Scadenze'], ['casa-lavori', 'Lavori fatti'], ['casa-scheda', 'La casa']].map(function (t) {
      return '<button type="button" data-v="' + t[0] + '" aria-pressed="' + (t[0] === k) + '"' + (t[0] === k ? ' class="on"' : '') + '>' + t[1] + '</button>'; }).join('') + '</div></div>';
  }
  function scelta(nome, titolo, voci, su, piu) {
    return '<div class="dm" role="group" aria-label="' + titolo + '"' + (piu ? ' data-piu="1"' : '') + ' data-scelta="' + nome + '"><b>' + titolo + '</b><div class="f">' + voci.map(function (v) {
      var on = piu ? (su || []).indexOf(v[0]) > -1 : String(su) === String(v[0]);
      return '<button type="button" data-val="' + v[0] + '" aria-pressed="' + on + '"' + (on ? ' class="on"' : '') + '>' + v[1] + '</button>'; }).join('') + '</div></div>';
  }
  function preso(nome) {
    var g = P.X.querySelector('[data-scelta="' + nome + '"]'); if (!g) return null;
    var v = [].map.call(g.querySelectorAll('.on'), function (b) { return b.dataset.val; });
    return g.dataset.piu ? v : (v.length ? v[0] : null);
  }
  function di(t, no) { var x = $('c-esito'); if (x) { x.textContent = t; x.className = 'esito' + (no ? ' no' : ''); } }
  function perche(er) { return er && er.code === 'P0001' ? er.message : 'Non salvato. Controlla la connessione e riprova.'; }
  function trova(l, id) { return l.filter(function (x) { return String(x.id) === String(id); })[0]; }
  async function leggi(poi) {
    var g = ++giro;
    try { D = await P.rpc('cliente_casa_leggi'); } catch (er) { if (g === giro) P.guasto(function () { leggi(poi); }); return; }
    if (g === giro && /^casa/.test(P.dove())) poi();
  }

  /* ---------- LE SCADENZE ---------- */
  var CERCA = { caldaia: 'caldaia', condizionatori: 'condizionatori', solare: 'pannelli solari', cancello: 'cancello', tetto: 'tetto' };
  function cosaCerca(s) { return s.chiave === 'caldaia' && D.casa && D.casa.caldaia === 'pellet' ? 'stufa' : CERCA[s.chiave]; }
  function scadenze() {
    if (!D.casa) return scheda();
    X(testa('casa') + D.scadenze.map(function (s) {
      var chi = s.chi, n = chi ? String(chi.telefono || '').replace(/[^\d+]/g, '') : '', sotto = [], tasti = '';
      if (s.data) {
        if (chi) {
          sotto.push('Dalla tua rubrica: ' + e(chi.nome));
          tasti = (n.length > 5 ? '<a class="b" data-chiama="' + Number(chi.id) + '" href="tel:' + e(n) + '">' + ico('tel') + 'Chiama</a>' : '') + P.scrivi(chi);
        } else if (s.chiave) tasti = '<button type="button" class="b" data-cerca="' + cosaCerca(s) + ' ' + e(P.io().citta) + '">' + ico('lente') + 'Trova chi lo fa</button>';
        tasti += '<button type="button" class="b v' + (n.length > 5 ? ' int' : '') + '" data-v="casa-lavoro=fatto:' + s.id + '">' + ico('si') + 'Fatto</button>';
      } else tasti = '<button type="button" class="b v" data-v="casa-scadenza=' + s.id + '">Scegli la data</button>';
      if (!s.data && s.chiave === 'caldaia' && !s.ogni) sotto.push('Chiedi al tecnico ogni quanto va controllata');
      return '<div class="r" data-sc="' + s.id + '"><div class="t">' + ico(s.chiave || 'altra') + '</div><div class="d"><b>' + e(s.titolo) + '</b>' + (s.data ? quando(s.data) : '<span>Quando te lo ricordiamo?</span>') +
        (sotto.length || s.data ? '<i>' + sotto.join('') + (s.data ? '<button type="button" data-v="casa-scadenza=' + s.id + '" aria-label="Cambia: ' + e(s.titolo) + '"' + (sotto.length ? '' : ' style="padding-left:0"') + '>Cambia</button>' : '') + '</i>' : '') + '</div><div class="a">' + tasti + '</div></div>';
    }).join('') + '<div class="giu"><button type="button" class="b v" data-v="casa-scadenza=nuova">' + ico('piu') + 'Aggiungi una scadenza</button></div><div class="av blu" id="c-avvisi"></div>');
    avvisi();
  }
  function scadenza(id) {
    var nuova = id === 'nuova', s = nuova ? {} : trova(D.scadenze, id); if (!s) return P.vai('casa');
    X('<div class="tit"><h2>' + (nuova ? 'Aggiungi una scadenza' : e(s.titolo)) + '</h2><button type="button" class="ind" data-v="casa">Torna alle scadenze</button></div><form class="cx" id="c-f">' +
      (s.chiave ? '' : '<label>Cosa ti ricordiamo?<input id="c-tit" maxlength="80" autocomplete="off" value="' + e(s.titolo || '') + '"></label>') +
      '<label>Quando?<input id="c-data" type="date" min="' + iso(oggi()) + '" value="' + e(s.data || '') + '"></label>' +
      scelta('ogni', 'Si ripete?', [['', 'No'], ['12', 'Ogni anno'], ['24', 'Ogni 2 anni'], ['48', 'Ogni 4 anni']], s.ogni || '') +
      '<div class="fila"><button class="b" type="submit">Salva</button>' + (nuova || (s.chiave && !s.data) ? '' : '<button type="button" class="b via" id="c-via">' + (s.chiave ? 'Non ricordarmelo' : 'Togli') + '</button>') + '</div><p class="esito" id="c-esito" role="status"></p></form>');
    $('c-f').onsubmit = async function (ev) {
      ev.preventDefault(); var d = $('c-data').value, b = this.querySelector('[type=submit]');
      if (!s.chiave && $('c-tit').value.trim().length < 2) return di('Scrivi cosa ti dobbiamo ricordare.', 1);
      if (!d) return di('Scegli la data.', 1);
      b.disabled = true;
      try { if (!await P.rpc('cliente_scadenza_salva', { _id: nuova ? null : s.id, _titolo: s.chiave ? null : $('c-tit').value, _data: d, _ogni: Number(preso('ogni')) || null })) throw 0; P.vai('casa'); }
      catch (er) { b.disabled = false; di(perche(er), 1); }
    };
    if ($('c-via')) $('c-via').onclick = async function () {
      this.disabled = true;
      try { if (!await P.rpc('cliente_scadenza_togli', { _id: s.id })) throw 0; P.vai('casa'); } catch (er) { this.disabled = false; di(perche(er), 1); }
    };
  }

  /* ---------- I LAVORI FATTI ---------- */
  function lavori() {
    X(testa('casa-lavori') + '<div class="giu sopra"><button type="button" class="b" data-v="casa-lavoro=nuovo">' + ico('piu') + 'Aggiungi un lavoro</button></div>' + (D.lavori.length ? D.lavori.map(function (l) {
      var chi = l.chi === 'io' ? 'Fatto da me' : [l.nome, l.citta].filter(Boolean).join(', ');
      return '<div class="r">' + (l.nome ? P.tondo({ nome: l.nome, logo: l.logo }) : '<div class="t">' + ico('casa') + '</div>') + '<div class="d"><b>' + e(l.titolo) + '</b>' + (chi ? '<span>' + (l.impresa ? '<a href="/profilo-impresa?id=' + Number(l.impresa) + '">' + e(chi) + '</a>' : e(chi)) + '</span>' : '') +
        '<i>' + bella(l.data) + (l.spesa != null ? ' \u00b7 ' + euro(l.spesa) : '') + '</i></div><div class="a"><button type="button" class="b v" data-v="casa-lavoro=' + l.id + '">Apri</button></div></div>';
    }).join('') : '<div class="no">Qui restano scritti i lavori fatti in casa: cosa, quando e chi li ha fatti.</div>'));
  }
  function lavoro(cosa) {
    var sc = null, l = { chi: 'impresa' }, scelta1 = null;
    if (cosa.indexOf('fatto:') === 0) {
      sc = trova(D.scadenze, cosa.slice(6)); if (!sc) return P.vai('casa');
      l = { titolo: sc.titolo, data: iso(oggi()), chi: 'impresa' }; if (sc.chi) scelta1 = { id: sc.chi.id, nome: sc.chi.nome };
    } else if (cosa !== 'nuovo') {
      l = trova(D.lavori, cosa); if (!l) return P.vai('casa-lavori');
      if (l.impresa) scelta1 = { id: l.impresa, nome: l.nome, citta: l.citta, logo: l.logo };
      else if (l.chi === 'impresa') l = Object.assign({}, l, { chi: 'altro' });   /* l'impresa non e' piu' su TrovaImpresa: resta il nome */
    }
    var torna = sc ? ['casa', 'Torna alle scadenze'] : ['casa-lavori', 'Torna ai lavori'];
    X('<div class="tit"><h2>' + (sc ? 'Fatto!' : l.id ? 'Lavoro fatto' : 'Aggiungi un lavoro') + '</h2><button type="button" class="ind" data-v="' + torna[0] + '">' + torna[1] + '</button></div><form class="cx" id="c-f">' +
      '<label>Cosa è stato fatto<input id="c-tit" maxlength="120" autocomplete="off" value="' + e(l.titolo || '') + '"></label>' +
      '<div class="due"><label>Quando<input id="c-data" type="date" max="' + iso(oggi()) + '" value="' + e(l.data || '') + '"></label><label>Quanto hai speso (se vuoi)<input id="c-euro" type="text" inputmode="decimal" autocomplete="off" value="' + (l.spesa != null ? euro(l.spesa).replace(' €', '') : '') + '"></label></div>' +
      scelta('chi', 'Chi l\u2019ha fatto?', [['impresa', 'Un\u2019impresa di TrovaImpresa'], ['altro', 'Qualcun altro'], ['io', 'L\u2019ho fatto io']], l.chi) +
      '<div id="c-chi"></div><div class="fila"><button class="b" type="submit">Salva</button>' + (l.id ? '<button type="button" class="b via" id="c-via">Togli</button>' : '') + '</div><p class="esito" id="c-esito" role="status"></p></form>');
    function chi() {
      var k = preso('chi'), z = $('c-chi');
      if (k === 'io') { z.innerHTML = ''; return; }
      if (k === 'altro') { z.innerHTML = '<label>Come si chiama? (se vuoi)<input id="c-nome" maxlength="80" autocomplete="off" value="' + e(l.chi === 'altro' ? l.nome || '' : '') + '"></label>'; return; }
      if (scelta1) {
        z.innerHTML = '<div class="sel">' + P.tondo(scelta1) + '<div class="d"><b>' + e(scelta1.nome) + '</b>' + (scelta1.citta ? '<span>' + e(scelta1.citta) + '</span>' : '') + '</div><button type="button" class="ind" id="c-cambia">Cambia</button></div>';
        $('c-cambia').onclick = function () { scelta1 = null; chi(); $('c-cerca').focus(); }; return;
      }
      z.innerHTML = '<label>Scrivi il nome<input id="c-cerca" maxlength="80" autocomplete="off" placeholder="Impresa, artigiano o professionista"></label><div id="c-lista" aria-live="polite"></div>';
      var t, n = 0;
      $('c-cerca').oninput = function () {
        clearTimeout(t); var q = this.value.trim(), g = ++n; if (q.length < 2) { $('c-lista').innerHTML = ''; return; }
        t = setTimeout(async function () {
          var r; try { r = await P.rpc('cliente_trova_impresa', { _nome: q }); } catch (er) { r = null; }
          var z2 = $('c-lista'); if (g !== n || !z2) return;
          z2.innerHTML = r === null ? '<p>Non riesco a cercare. Riprova.</p>' : r.length ? r.map(function (i, k) {
            return '<button type="button" class="sel" data-k="' + k + '">' + P.tondo(i) + '<span class="d"><b>' + e(i.nome) + '</b><span>' + e([P.mestiere(i), i.citta].filter(Boolean).join(' \u00b7 ')) + '</span></span></button>'; }).join('')
            : '<p>Non lo trovo. Se non è su TrovaImpresa, premi «Qualcun altro».</p>';
          z2.onclick = function (ev) { var b = ev.target.closest('[data-k]'); if (b) { scelta1 = r[b.dataset.k]; chi(); } };
        }, 250);
      };
      $('c-cerca').onkeydown = function (ev) { if (ev.key === 'Enter') ev.preventDefault(); };
    }
    chi(); P.X.querySelector('[data-scelta="chi"]').addEventListener('click', function () { setTimeout(chi, 0); });
    $('c-f').onsubmit = async function (ev) {
      ev.preventDefault(); var k = preso('chi'), sp = $('c-euro').value.trim(), n = sp ? numeroItaliano(sp) : null, b = this.querySelector('[type=submit]');
      if ($('c-tit').value.trim().length < 2) return di('Scrivi cosa è stato fatto.', 1);
      if (!$('c-data').value) return di('Scegli quando è stato fatto.', 1);
      if (sp && (n === null || n < 0)) return di('Scrivi la spesa in numeri, per esempio 1.500,00.', 1);
      if (k === 'impresa' && !scelta1) return di('Scegli il nome dall\u2019elenco, oppure premi «Qualcun altro».', 1);
      b.disabled = true;
      try {
        if (!await P.rpc('cliente_lavoro_salva', { _id: l.id || null, _titolo: $('c-tit').value, _data: $('c-data').value, _spesa: n, _chi: k, _impresa: k === 'impresa' ? scelta1.id : null, _nome: k === 'altro' ? $('c-nome').value : null, _scadenza: sc ? sc.id : null })) throw 0;
        P.vai(torna[0]);
      } catch (er) { b.disabled = false; di(perche(er), 1); }
    };
    if ($('c-via')) $('c-via').onclick = async function () {
      if (!this.dataset.sicuro) { this.dataset.sicuro = 1; this.textContent = 'Sì, toglilo'; return; }
      this.disabled = true;
      try { if (!await P.rpc('cliente_lavoro_togli', { _id: l.id })) throw 0; P.vai('casa-lavori'); } catch (er) { this.disabled = false; di(perche(er), 1); }
    };
  }

  /* ---------- LA CASA ---------- */
  function scheda() {
    var c = D.casa || {}, k = trovaCaldaia() || {};
    X(testa('casa-scheda') + '<form class="cx" id="c-f">' +
      scelta('tipo', 'Dove vivi?', [['appartamento', 'Appartamento'], ['indipendente', 'Casa indipendente'], ['villa', 'Villa']], c.tipo) +
      scelta('possesso', 'La casa è', [['mia', 'Mia'], ['affitto', 'In affitto']], c.possesso) +
      scelta('caldaia', 'Che caldaia hai?', [['gas', 'A gas'], ['pellet', 'A pellet o legna'], ['gasolio', 'A gasolio'], ['condominio', 'Del condominio'], ['no', 'Non ce l\u2019ho']], c.caldaia) +
      '<div class="dentro" id="c-cal" hidden><label>Ultimo controllo<input id="c-ult" type="date" max="' + iso(oggi()) + '" value="' + e(k.ultimo || '') + '"></label>' +
      scelta('ogni', 'Ogni quanto va controllata?', [['12', '1 anno'], ['24', '2 anni'], ['48', '4 anni'], ['', 'Non lo so']], D.casa ? (k.ogni || '') : null) + '<p>Di solito è scritto sul foglio che ti ha lasciato il tecnico.</p></div>' +
      scelta('tetto', 'Il tetto chi lo cura?', [['io', 'Io'], ['condominio', 'Il condominio'], ['padrone', 'Il padrone di casa']], c.tetto) +
      scelta('altro', 'Cos\u2019altro hai?', [['condizionatori', 'Condizionatori'], ['solare', 'Pannelli solari'], ['cancello', 'Cancello automatico']], c.altro, 1) +
      '<button class="b" type="submit">Salva</button><p class="esito" id="c-esito" role="status"></p></form>');
    function cal() { $('c-cal').hidden = ['gas', 'pellet', 'gasolio'].indexOf(preso('caldaia')) < 0; }
    cal(); $('c-f').addEventListener('click', function () { setTimeout(function () { if ($('c-cal')) cal(); }, 0); });
    $('c-f').onsubmit = async function (ev) {
      ev.preventDefault(); var b = this.querySelector('[type=submit]'), v = { _tipo: preso('tipo'), _possesso: preso('possesso'), _caldaia: preso('caldaia'), _tetto: preso('tetto'), _altro: preso('altro') || [] };
      if (!v._tipo || !v._possesso || !v._caldaia || !v._tetto) return di('Manca una risposta: ' + (!v._tipo ? 'dove vivi' : !v._possesso ? 'se la casa è tua' : !v._caldaia ? 'la caldaia' : 'il tetto') + '.', 1);
      var si = !$('c-cal').hidden; v._ultimo = si && $('c-ult').value || null; v._ogni = si && Number(preso('ogni')) || null;
      b.disabled = true;
      try { if (!await P.rpc('cliente_casa_salva', v)) throw 0; P.vai('casa'); } catch (er) { b.disabled = false; di(perche(er), 1); }
    };
  }
  function trovaCaldaia() { return D.scadenze.filter(function (s) { return s.chiave === 'caldaia'; })[0]; }

  /* ---------- GLI AVVISI: email e telefono (js/gest-avvisi-telefono.js + netlify/functions/avviso-sera.js, colonna «casa») ---------- */
  var URL_AV = '/.netlify/functions/avviso-sera', TEL = null;
  function app() { return !!(window.avvApp && window.avvApp.dentro()); }
  function cellulare() { return app() || /android|iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /macintosh/i.test(navigator.userAgent)); }
  function puo() { return app() || ('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window); }
  function b64(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); var b = atob(s + '==='.slice((s.length + 3) % 4)); return Uint8Array.from(b, function (c) { return c.charCodeAt(0); }); }
  async function chiama(corpo) {
    var r = await fetch(URL_AV, { method: 'POST', headers: { Authorization: 'Bearer ' + await P.gettone(), 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
    var b = await r.json().catch(function () { return {}; }); if (!r.ok) throw new Error(b.error || 'no'); return b;
  }
  async function mioEndpoint() {
    try {
      if (app()) return await window.avvApp.endpoint(false);
      var r = await navigator.serviceWorker.getRegistration('/'), s = r && await r.pushManager.getSubscription(); return s ? s.endpoint : null;
    } catch (er) { return null; }
  }
  async function avvisi() {
    if (TEL === null) {
      TEL = false;
      if (cellulare() && puo()) { var ep = await mioEndpoint(); if (ep) try { TEL = !!(await chiama({ azione: 'stato', endpoint: ep })).casa; } catch (er) {} }
    }
    disegna();
  }
  function disegna(msg) {
    var z = $('c-avvisi'); if (!z) return; var em = D.casa.avviso_email;
    z.innerHTML = '<b>' + (TEL ? (em ? 'Ti avvisiamo per email e su questo telefono.' : 'Ti avvisiamo su questo telefono.') : (em ? 'Ti avvisiamo per email. Vuoi l\u2019avviso anche sul telefono?' : 'Gli avvisi per email sono spenti. Li vuoi sul telefono?')) + '</b><div class="fila">' +
      (TEL ? '<button type="button" class="b v" id="c-tel-no">Spegni sul telefono</button>' : '<button type="button" class="b" id="c-tel">' + ico('camp') + 'Sì, anche sul telefono</button>') +
      '<button type="button" class="ind" id="c-em">' + (em ? 'Spegni le email' : 'Accendi le email') + '</button></div><p class="esito" id="c-av-msg" role="status">' + e(msg || '') + '</p>';
    $('c-em').onclick = async function () { this.disabled = true; try { if (!await P.rpc('cliente_casa_email', { _si: !em })) throw 0; D.casa.avviso_email = !em; disegna(); } catch (er) { disegna('Non è riuscito. Riprova.'); } };
    if (TEL) $('c-tel-no').onclick = async function () { this.disabled = true; try { await chiama({ azione: 'spegni', solo: 'casa', endpoint: await mioEndpoint() }); TEL = false; disegna(); } catch (er) { disegna('Non è riuscito. Riprova.'); } };
    else $('c-tel').onclick = accendi;
  }
  async function accendi() {
    if (!cellulare()) return disegna('Apri questa pagina dal telefono e premi lo stesso tasto.');
    if (!puo()) return disegna(/iphone|ipad|ipod|macintosh/i.test(navigator.userAgent) ? 'Su iPhone apri l\u2019app TrovaImpresa e premi lo stesso tasto.' : 'Prova da Chrome, oppure dall\u2019app TrovaImpresa.');
    $('c-tel').disabled = true;
    var dati = { azione: 'iscrivi', casa: true }, negato = 'Gli avvisi sono bloccati: accendili dalle impostazioni del telefono e riprova.';
    try {
      var gia = await mioEndpoint(), st = gia ? await chiama({ azione: 'stato', endpoint: gia }).catch(function () { return {}; }) : {};
      if (st.acceso) { await chiama({ azione: 'scegli', casa: true, endpoint: gia }); TEL = true; return disegna(); }
      dati.sera = dati.mattina = dati.richieste = dati.squadra = false;
      if (app()) {
        var a = await window.avvApp.iscrizione(); if (!a) return disegna((await window.avvApp.permesso()) === 'denied' ? negato : 'Non è riuscito. Riprova.');
        dati.apns = a.apns; dati.fcm = a.fcm;
      } else {
        if (await Notification.requestPermission() !== 'granted') return disegna(negato);
        var reg = await navigator.serviceWorker.register('/sw-gestionale.js', { scope: '/' });
        for (var i = 0; i < 50 && !reg.active; i++) await new Promise(function (ok) { setTimeout(ok, 200); });
        var k = await (await fetch(URL_AV)).json();
        dati.sub = (await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(k.chiave) })).toJSON();
      }
      await chiama(dati); TEL = true; disegna();
    } catch (er) { disegna('Non è riuscito. Riprova.'); }
  }

  window.LaMiaCasa = {
    parti: function (p) { P = p; P.X.addEventListener('click', function (ev) {
      var b = ev.target.closest('.casa [data-val]'); if (!b) return; var g = b.closest('[data-scelta]'), su = !b.classList.contains('on');
      if (!g.dataset.piu) { g.querySelectorAll('.on').forEach(function (x) { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); }); su = true; }
      b.classList.toggle('on', su); b.setAttribute('aria-pressed', su);
    }); },
    apri: function (h) {
      leggi(h === 'casa-lavori' ? lavori : h === 'casa-scheda' ? scheda : h.indexOf('casa-lavoro=') === 0 ? function () { lavoro(h.slice(12)); } : h.indexOf('casa-scadenza=') === 0 ? function () { scadenza(h.slice(14)); } : scadenze);
    }
  };
})();
