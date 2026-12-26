/* js/comune-dal-testo.js — 26 dic 2026
   «vetraio Roma» → { citta:'Roma', provincia:'Roma', regione:'Lazio', resto:'vetraio' }.
   Usa l'elenco dei comuni di js/geo-italia.js. Serve alla rubrica del cliente
   (pannello-cliente.html) e all'iscrizione (iscriviti-cliente.html). */
(function (w) {
  'use strict';
  var COMUNI = null;
  function norm(s) {
    return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function carica() {
    if (COMUNI) return COMUNI;
    COMUNI = {};
    var g = w.GEO_ITALIA || {};
    for (var r in g) for (var p in g[r]) if (Array.isArray(g[r][p])) g[r][p].forEach(function (c) {
      var k = norm(c), d = { citta: String(c), provincia: p, regione: r };
      /* due comuni con lo stesso nome: vince quello che da' il nome alla provincia */
      if (!COMUNI[k] || norm(p) === k) COMUNI[k] = d;
    });
    var ALIAS = { 'reggio calabria': 'reggio di calabria', 'reggio emilia': 'reggio nell emilia', 'reggio di calabria': 'reggio calabria', 'reggio nell emilia': 'reggio emilia' };
    for (var a in ALIAS) if (!COMUNI[a] && COMUNI[ALIAS[a]]) COMUNI[a] = COMUNI[ALIAS[a]];
    return COMUNI;
  }
  function trova(nome) { return carica()[norm(nome)] || null; }
  /* conosce(testo) = il testo che resta e' un lavoro? (serve quando la citta' sta all'inizio) */
  function leggi(testo, conosce) {
    var C = carica(), t = norm(testo).split(' ').filter(Boolean), n, i, k;
    function esito(da, a) {
      var prima = t.slice(0, da);
      while (prima.length && /^(a|ad|in|di|da|vicino|zona|citta|provincia|per)$/.test(prima[prima.length - 1])) prima.pop();
      var d = C[t.slice(da, a).join(' ')];
      return { citta: d.citta, provincia: d.provincia, regione: d.regione, resto: prima.concat(t.slice(a)).join(' ').trim() };
    }
    for (n = Math.min(6, t.length); n > 0; n--) { k = t.slice(t.length - n).join(' '); if (C[k]) return esito(t.length - n, t.length); }
    for (n = Math.min(6, t.length - 1); n > 0; n--) for (i = 0; i + n <= t.length; i++) {
      if (!C[t.slice(i, i + n).join(' ')]) continue;
      var dopoA = i > 0 && /^(a|ad|zona)$/.test(t[i - 1]), e = esito(i, i + n);
      if (dopoA || (i === 0 && conosce && conosce(e.resto))) return e;
    }
    return { citta: '', provincia: '', regione: '', resto: t.join(' ') };
  }
  function elenco() { var C = carica(), v = {}, o = []; for (var k in C) if (!v[C[k].citta]) { v[C[k].citta] = 1; o.push(C[k].citta); } return o.sort(function (a, b) { return a.localeCompare(b, 'it'); }); }
  w.ComuneDalTesto = { leggi: leggi, trova: trova, elenco: elenco, norm: norm };
})(window);
