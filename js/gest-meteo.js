/* js/gest-meteo.js — 20 dic 2026 — AVVISO METEO DEI CANTIERI nel Riepilogo

   «Domani piove a Rieti: hai 2 lavori aperti lì». Le regole stanno in
   js/meteo-regole.js (le stesse dell'email del mattino).
   - Si disegna in #rie-meteo, sopra «Parti da qui», quando il Riepilogo e'
     pronto (evento «ti-oggi-pronto», lanciato da renderRiepilogo).
   - Se il tempo va bene non si vede niente: nessun riquadro a vuoto.
   - La previsione si chiede al massimo una volta ogni 30 minuti per reparto.
   - Se Open-Meteo non risponde, il riquadro semplicemente non c'e'. */
(function () {
  'use strict';
  var CACHE = {};             // chiave reparto -> {ora, righe}
  var MEZZORA = 30 * 60 * 1000;
  var _gira = false;

  function _esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function _oggi() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function _pro() { try { return typeof ruoloUtente !== 'undefined' && ruoloUtente === 'professionista'; } catch (e) { return false; } }

  async function _json(url) {
    var c = new AbortController(); var t = setTimeout(function () { c.abort(); }, 8000);
    try { var r = await fetch(url, { signal: c.signal }); if (!r.ok) throw new Error('meteo ' + r.status); return await r.json(); }
    finally { clearTimeout(t); }
  }

  async function calcola() {
    var R = window.MeteoRegole;
    if (!R || typeof sb === 'undefined' || !sb || typeof sbUid === 'undefined' || !sbUid) return [];
    var mid = (typeof curMestiere === 'function') ? curMestiere() : null;
    var q = sb.from('gest_lavori').select('id,descrizione,dove,stato,dove_lat,dove_lon').eq('user_id', sbUid).neq('stato', 'fatto');
    if (mid) q = q.eq('mestiere_id', mid);
    var rl = await q, ra = await sb.from('gest_azienda').select('citta').eq('user_id', sbUid).maybeSingle();
    var posti = R.raggruppa(rl.data || [], ra && ra.data);
    if (!posti.length) return [];
    /* il posto «azienda» non ha coordinate: si cercano dal nome della citta' */
    for (var i = 0; i < posti.length; i++) {
      if (posti[i].lat != null) continue;
      try {
        var g = await _json(R.urlCitta(posti[i].nome));
        var x = g && g.results && g.results[0];
        if (x) { posti[i].lat = x.latitude; posti[i].lon = x.longitude; }
      } catch (e) { }
    }
    posti = posti.slice(0, 20);
    var conPunto = posti.filter(function (p) { return p.lat != null; });
    var prev = new Map();
    if (conPunto.length) {
      try {
        var j = await _json(R.urlPrevisione(conPunto)); if (j && j.error) throw new Error(j.reason);
        var l1 = Array.isArray(j) ? j : [j];
        conPunto.forEach(function (p, k) { prev.set(p, l1[k]); });
      } catch (e) { }
    }
    /* seconda fonte: wttr.in, un posto alla volta (anche per chi non ha coordinate) */
    for (var w = 0; w < posti.length; w++) {
      var p = posti[w]; if (prev.has(p)) continue;
      try { prev.set(p, R.daWttr(await _json(p.lat != null ? R.urlWttr(p.lat, p.lon) : R.urlWttrCitta(p.nome)))); } catch (e2) { }
    }
    var oggi = _oggi();
    posti.forEach(function (p) { p.previsione = R.leggiPrevisione(prev.get(p), oggi); });
    return R.righe(posti, _pro());
  }

  function disegna(righe) {
    var box = document.getElementById('rie-meteo');
    if (!box) {
      var al = document.getElementById('rie-alert'); if (!al) return;
      box = document.createElement('div'); box.id = 'rie-meteo';
      al.parentNode.insertBefore(box, al);
    }
    if (!righe || !righe.length) { box.innerHTML = ''; return; }
    box.innerHTML = '<div class="rie-oggi rie-meteo">'
      + '<div class="ro-tit">🌦️ Meteo dei cantieri</div>'
      + righe.slice(0, 4).map(function (r) {
          var nomi = r.lavori.slice(0, 3).join(' · ') + (r.lavori.length > 3 ? ' · e altri ' + (r.lavori.length - 3) : '');
          /* 20 dic 2026 (Alessio): sul telefono solo il primo nome + «e altri N» */
          var corti = r.lavori[0] + (r.lavori.length > 1 ? ' · e ' + (r.lavori.length === 2 ? "un altro" : 'altri ' + (r.lavori.length - 1)) : '');
          return '<div class="ro-riga attesa" data-action="rie-go" data-go="lavori">'
            + '<span class="ro-icona-meteo" aria-hidden="true">' + r.icona + '</span>'
            + '<span class="ro-testo">' + _esc(r.titolo)
            + '<span class="ro-dett">' + _esc(r.dett) + '</span>'
            + '<span class="ro-dett ro-nomi-lunghi">' + _esc(nomi) + '</span>'
            + '<span class="ro-dett ro-nomi-corti">' + _esc(corti) + '</span></span>'
            + '<span class="ro-freccia">›</span></div>';
        }).join('')
      + '</div>';
  }

  async function aggiorna() {
    if (_gira) return; _gira = true;
    try {
      var mid = (typeof curMestiere === 'function') ? String(curMestiere()) : '-';
      var c = CACHE[mid];
      if (c && Date.now() - c.ora < MEZZORA) { disegna(c.righe); return; }
      var r = await calcola();
      CACHE[mid] = { ora: Date.now(), righe: r };
      disegna(r);
    } catch (e) { console.warn('[meteo]', e); disegna([]); }
    finally { _gira = false; }
  }

  document.addEventListener('ti-oggi-pronto', aggiorna);
  window.gestMeteoAggiorna = aggiorna;
  window._gestMeteoDisegna = disegna;   // per le prove
})();
