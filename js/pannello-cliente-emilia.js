/* js/pannello-cliente-emilia.js — 26 dic 2026: EMILIA GUARDA LA FOTO, nel pannello del cliente.
   Il cliente mette la foto del problema, Emilia dice cosa sembra e chi serve, sotto c'e' chi lo fa nella sua zona.
   Si carica PRIMA di js/pannello-cliente.js, che le passa gli attrezzi (P).
   Server: emilia-consiglia.mjs, posto 'pannello'. Mestieri e frasi di pericolo: js/emilia-mestieri.js. Marche: js/sa-fare.js.
   ⛔ Tutti quelli del mestiere, dal piu' vicino (scelta di Alex): la marca o il lavoro particolare li porta solo in cima.
   ⛔ Niente parte da solo: «Scrivi» apre il modulo gia' riempito (js/emilia-richiesta.js), lo manda il cliente.
   ⛔ La foto non va nel database: sta in questa scheda del browser per 30 minuti, poi basta. */
(function () {
  'use strict';
  var P, giro = 0, foto = '', scritto = '', citta = '', R = null, TIENI = 'ti_emilia_foto', MAX = 6;
  var M = EmiliaMestieri.M, $ = function (id) { return document.getElementById(id); };
  var STELLA = '<span class="em-st"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M12 1.5c.6 4.7 2.2 8.3 10.5 10.5C14.2 14.2 12.6 17.8 12 22.5 11.4 17.8 9.8 14.2 1.5 12 9.8 9.8 11.4 6.2 12 1.5Z"/></svg></span>';
  var CAM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="4"/></svg>';
  var SBAGLIA = 'Emilia è un\u2019assistente AI: può sbagliare.';
  function e(s) { return P.esc(s); }
  function testa(v, t) { return '<div class="tit"><h2 class="n">' + STELLA + 'Emilia</h2><button type="button" class="ind" data-v="' + v + '">' + t + '</button></div>'; }
  function di(t) { var x = $('e-esito'); if (x) { x.textContent = t; x.className = 'esito no'; } }

  /* ---------- 1. LA FOTO ---------- */
  function chiedi() {
    foto = ''; scritto = ''; citta = P.io().citta;
    P.X.innerHTML = '<div class="em">' + testa('rubrica', 'Torna alla rubrica') + '<form class="cx l" id="e-f"><label class="metti" id="e-metti"></label>' +
      '<label>Vuoi aggiungere due parole?<input id="e-testo" maxlength="300" autocomplete="off" placeholder="Es. perde acqua da ieri"></label><div id="e-dove"></div>' +
      '<button class="b p" type="submit" id="e-via">Chiedi a Emilia</button><p class="esito" id="e-esito" role="status"></p>' +
      '<p class="nota">' + SBAGLIA + ' La foto non la conserviamo: parte solo se scrivi a qualcuno.</p></form></div>';
    cornice(); dove();
    $('e-f').onsubmit = function (ev) { ev.preventDefault(); manda(); };
  }
  function cornice() {
    var z = $('e-metti'); z.className = 'metti' + (foto ? ' c' : '');
    z.innerHTML = (foto ? '<img alt="La tua foto" src="' + foto + '"><span>Cambia foto</span>' : CAM + '<span><span class="solo-pc">Metti</span><span class="solo-tel">Fai</span> una foto del problema</span>') + '<input type="file" accept="image/*" id="e-file">';
    $('e-file').onchange = async function () {
      var f = this.files && this.files[0]; if (!f) return; di('');
      try { foto = await piccola(f); } catch (x) { return di('Questa foto non si apre. Dal telefono salvala come JPG e riprova.'); }
      if ($('e-metti')) cornice();
    };
  }
  function dove() {
    $('e-dove').innerHTML = '<p class="dv">Cerco a <b>' + e(citta) + '</b><button type="button" class="ind" id="e-cambia">Cambia</button></p>';
    $('e-cambia').onclick = function () {
      $('e-dove').innerHTML = '<label>In quale città?<input id="e-citta" maxlength="80" list="e-comuni" autocomplete="off" value="' + e(citta) + '"></label><datalist id="e-comuni">' + ComuneDalTesto.elenco().map(function (c) { return '<option value="' + e(c) + '">'; }).join('') + '</datalist>';
      $('e-citta').focus(); $('e-citta').select();
    };
  }
  /* si ridisegna sempre: pesa poco e perde il punto GPS di casa */
  async function piccola(f) {
    var u = URL.createObjectURL(f), i = new Image();
    try {
      await new Promise(function (ok, no) { i.onload = ok; i.onerror = no; i.src = u; });
      var k = Math.min(1, 1024 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k));
      var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.8);
    } finally { URL.revokeObjectURL(u); }
  }
  async function manda() {
    if ($('e-citta')) { var c = ComuneDalTesto.trova($('e-citta').value); if (!c) return di('Scegli la città dall\u2019elenco.'); citta = c.citta; }
    if (!foto) return di('Metti prima la foto.');
    var g = ++giro, b = $('e-via'), r, d; scritto = $('e-testo').value.trim();
    di(''); b.disabled = true; b.textContent = 'Emilia sta guardando\u2026';
    try {
      r = await fetch('/.netlify/functions/emilia-consiglia', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + await P.gettone() },
        body: JSON.stringify({ posto: 'pannello', testo: scritto, foto: foto }) });
      d = await r.json();
    } catch (x) { d = null; }
    if (g !== giro || !$('e-f')) return;
    b.disabled = false; b.textContent = 'Chiedi a Emilia';
    if (!d || !r.ok || d.error) return di((d && d.error) || 'Emilia non ha risposto. Controlla la connessione e riprova.');
    if (!d.capito) return di('Da questa foto non capisco. Prova più da vicino e con più luce, o scrivi due parole.');
    R = { di: P.chi(), quando: Date.now(), foto: foto, testo: scritto, citta: citta, m: d.mestiere, d: d }; tieni();
    P.vai('emilia=risposta');
  }

  /* ---------- 2. LA RISPOSTA ---------- */
  function tieni() { try { sessionStorage.setItem(TIENI, JSON.stringify(R)); } catch (x) {} }
  function riprendi() {
    try { if (!R) R = JSON.parse(sessionStorage.getItem(TIENI) || 'null'); } catch (x) { R = null; }
    if (R && (R.di !== P.chi() || Date.now() - R.quando > 18e5 || !M[R.m])) R = null;
    return R;
  }
  function risposta() {
    if (!riprendi()) return P.vai('emilia');
    var d = R.d, pr = d.prezzo, per = EmiliaMestieri.PERICOLI[d.pericolo];
    P.X.innerHTML = '<div class="em">' + testa('emilia', 'Un\u2019altra foto') + '<div class="cx l"><div class="vis"><img alt="La tua foto" src="' + e(R.foto) + '"><div>' +
      (d.sembra ? '<p>' + e(d.sembra) + '</p>' : '') + (per ? '<p class="fai">' + per + '</p>' : '') + '<span class="serve" id="e-serve"></span>' +
      (pr ? '<p class="pz" id="e-pz">Prezzo indicativo: ' + e(pr.cifra).replace(/ €/g, '\u00a0€') + ', ' + e(pr.per) + '. <a href="' + e(pr.url) + '">Guarda la guida</a></p>' : '') + '</div></div></div><div id="e-lista" aria-live="polite"></div></div>';
    elenco();
  }
  /* perche' sta in cima: la marca della foto, o il lavoro particolare */
  function adatto(sf) {
    var v = SaFare.leggi(sf), d = R.d, a = d.cosa ? v.marche[d.cosa] || [] : [];
    if (R.m !== d.mestiere) return null;
    if (d.marca && a.some(function (x) { return x.toLowerCase() === d.marca.toLowerCase(); })) return 'Lavora su ' + d.marca;
    if (d.lavoro && v.lavori.indexOf(d.lavoro) > -1) return 'Fa: ' + d.lavoro;
    if (a[0] === '*') return 'Lavora su tutte le marche';
    return null;
  }
  async function elenco(tutti) {
    var g = ++giro, k = M[R.m], z = $('e-lista'), r, sf = {};
    $('e-serve').textContent = 'Ti serve ' + k[0]; if ($('e-pz')) $('e-pz').hidden = R.m !== R.d.mestiere;
    if (!tutti) z.innerHTML = '<p>Cerco\u2026</p>';
    try {
      r = await P.rpc('cliente_cerca', { _voci: k[2], _citta: R.citta, _nome: null });
      if (r.lista.length && (R.d.marca || R.d.cosa || R.d.lavoro)) (await P.marche(r.lista.map(function (i) { return i.id; })).catch(function () { return []; })).forEach(function (i) { sf[i.id] = adatto(i.sa_fare); });
    } catch (x) {
      if (g !== giro || !$('e-lista')) return;
      z.innerHTML = '<div class="cx"><h3>Non riesco a cercare</h3><p>Controlla la connessione e riprova.</p><button type="button" class="b" id="e-rifai">Riprova</button></div>';
      $('e-rifai').onclick = function () { elenco(); }; return;
    }
    if (g !== giro || !$('e-lista')) return;
    var l = r.lista.filter(function (i) { return sf[i.id]; }).concat(r.lista.filter(function (i) { return !sf[i.id]; })), n = l.length;
    var h = '<div class="tit s"><h2>' + e(k[1]) + (r.vicini && n ? ' vicino a ' : ' a ') + e(R.citta) + '</h2></div>';
    if (r.vicini) h += '<div class="no">' + (n ? 'A ' + e(R.citta) + ' non c\u2019è ancora. ' + (n === 1 ? 'Questo è il più vicino.' : 'Questi sono i più vicini.') : 'In zona non c\u2019è ancora. Ti avvisiamo noi quando arriva.') + '</div>';
    h += l.slice(0, tutti ? n : MAX).map(function (i) {
      return P.riga(i, sf[i.id] ? '<span class="mar">' + e(sf[i.id]) + '</span>' : '', '<button type="button" class="b v" data-salva="' + Number(i.id) + '"' + (i.salvato ? ' disabled' : '') + '>' + P.ico(i.salvato ? 'si' : 'piu') + (i.salvato ? 'Salvato' : 'Salva') + '</button>' +
        '<a class="b" href="/profilo-impresa?id=' + Number(i.id) + '&richiesta=1">' + P.ico('msg') + 'Scrivi</a>'); }).join('');
    if (!tutti && n > MAX) h += '<button type="button" class="b v tutti" id="e-tutti">Vedi tutti (' + n + ')</button>';
    if (r.vicini) h += P.avviso({ citta: R.citta, regione: (ComuneDalTesto.trova(R.citta) || {}).regione || null, voci: k[2], chi: k[1] });
    h += '<div class="cx alt"><b>Ti serve qualcun altro?</b><div class="f">' + altri().map(function (a) { return '<button type="button" data-m="' + a[0] + '">' + a[1] + '</button>'; }).join('') + '<button type="button" id="e-altro">Altro</button></div><p class="nota">' + SBAGLIA + '</p></div>';
    z.innerHTML = h;
    if ($('e-tutti')) $('e-tutti').onclick = function () { elenco(true); };
    z.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { R.m = b.dataset.m; tieni(); elenco(); }; });
    $('e-altro').onclick = function () { scrollTo(0, 0); $('q').focus(); };
  }
  function altri() {
    var a = [['idraulico', 'Idraulico'], ['elettricista', 'Elettricista'], ['muratore', 'Muratore'], ['imbianchino', 'Imbianchino'], ['fabbro', 'Fabbro']].filter(function (x) { return x[0] !== R.m; }).slice(0, 4);
    if (R.m !== R.d.mestiere) a = [[R.d.mestiere, M[R.d.mestiere][1]]].concat(a.filter(function (x) { return x[0] !== R.d.mestiere; })).slice(0, 4);
    return a;
  }

  /* ---------- 3. «SCRIVI»: la richiesta pronta va nel modulo ---------- */
  function scrivi() {
    if (!riprendi()) return;
    var q = R.d.richiesta || { titolo: '', descrizione: R.testo }, o = { titolo: q.titolo, descrizione: q.descrizione, lavoro: M[R.m][3], mestiere: '', citta: R.citta, foto: R.foto, quando: Date.now() };
    try { sessionStorage.setItem('emiliaRichiesta', JSON.stringify(o)); }
    catch (x) { try { o.foto = ''; sessionStorage.setItem('emiliaRichiesta', JSON.stringify(o)); } catch (y) {} }
  }

  window.EmiliaFoto = {
    parti: function (attrezzi) { P = attrezzi; },
    apri: function (h) { giro++; if (h === 'emilia=risposta') risposta(); else chiedi(); },
    scrivi: scrivi,
    via: function () { R = null; try { sessionStorage.removeItem(TIENI); sessionStorage.removeItem('emiliaRichiesta'); } catch (x) {} }
  };
})();
