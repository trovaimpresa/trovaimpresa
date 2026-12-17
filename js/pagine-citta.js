/* 26 set 2026 — pagine delle citta' e pagine mestiere + citta': le faccine
   delle carte delle guide prezzi diventano icone disegnate, come nel resto
   del sito. Solo aspetto. Va con css/pagine-citta.css. */
(function () {
  var S = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var IC = {
    casa: '<path d="M3 11 12 3l9 8"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    bagno: '<path d="M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M6 12V6a2 2 0 0 1 4 0"/><path d="M7 19l-1 2M17 19l1 2"/>',
    elettrico: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
    idraulico: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z"/>',
    tetto: '<path d="M2 14 12 5l10 9"/><path d="M5 12v2M19 12v2"/><path d="M6 17h12M8 20h8"/>',
    cappotto: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 9h18M3 14h18M9 4v5M15 9v5M9 14v6"/>',
    infissi: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M12 3v18M4 12h16"/>',
    pittura: '<path d="M4 4h13v5H4z"/><path d="M17 6.5h3v5h-8v3"/><path d="M11 14.5h2V21h-2z"/>',
    cucina: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M8 13h.01M12 13h.01M16 13h.01"/>',
    pavimento: '<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
    caldaia: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="11" r="3"/><path d="M9 18h6"/>',
    muro: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 9h18M3 14h18M9 4v5M15 9v5M9 14v6"/>',
    guida: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>'
  };
  var PAROLE = [
    [/bagno|vasca|doccia/, 'bagno'], [/elettric|fotovolta/, 'elettrico'], [/idraul/, 'idraulico'],
    [/tetto/, 'tetto'], [/cappotto|facciata/, 'cappotto'], [/infissi/, 'infissi'], [/imbiancare|pittur/, 'pittura'],
    [/cucina/, 'cucina'], [/pavimento/, 'pavimento'], [/caldaia|condizionatore/, 'caldaia'], [/muro|muratore|cartongesso/, 'muro'],
    [/ristruttur/, 'casa']
  ];
  var FACCINA = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
  function avvio() {
    var carte = document.querySelectorAll('.cat-card');
    for (var i = 0; i < carte.length; i++) {
      var ic = carte[i].querySelector('.cat-icon');
      if (!ic || ic.querySelector('svg') || !FACCINA.test(ic.textContent)) continue;
      var h = (carte[i].getAttribute('href') || '') + ' ' + carte[i].textContent.toLowerCase(), k = 'guida';
      for (var j = 0; j < PAROLE.length; j++) if (PAROLE[j][0].test(h)) { k = PAROLE[j][1]; break; }
      ic.innerHTML = S + IC[k] + '</svg>';
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvio); else avvio();

  /* 6 nov 2026 — nelle 106 pagine «Imprese a <città>» carica anche la fascia
     dei marchi (js/marchi-citta.js). Da qui, così non si toccano 106 file. */
  try {
    if (/^\/imprese-/.test(location.pathname)) {
      var m = document.createElement('script');
      m.src = '/js/marchi-citta.js?v=14';
      m.defer = true;
      document.head.appendChild(m);
    }
  } catch (e) {}
})();

/* 4 nov 2026 — prova dei loghi (fino al 4 feb 2027): carica js/loghi-ospiti.js,
   cosi' le pagine citta' e mestiere non vanno toccate una per una. */
(function () {
  if (window.__loghiOspiti || document.querySelector('script[src*="loghi-ospiti"]')) return;
  function metti() {
    var s = document.createElement('script');
    s.src = '/js/loghi-ospiti.js?v=6';
    s.defer = true;
    document.head.appendChild(s);
  }
  // 30 nov 2026: prima il pezzo che adatta le immagini, poi i loghi
  if (window.tiAdatta) { metti(); return; }
  var a = document.createElement('script');
  a.src = '/js/adatta-immagine.js?v=6';
  a.onload = metti; a.onerror = metti;
  document.head.appendChild(a);
})();

/* 6 dic 2026 — «Visita il sito web» sotto le schede delle imprese che hanno il
   TrovaImpresa Studio Web ACCESO (pagine città e mestiere+città). Una sola chiamata
   (sql/2026-12-06-siti-di-imprese.sql). Serve anche a Google: arriva ai siti
   delle imprese da pagine che conosce già. Errore o nessun sito: niente cambia. */
(function () {
  var URL_RPC = 'https://nacvrsgkyfavykxjxszu.supabase.co/rest/v1/rpc/siti_di_imprese';
  var CHIAVE = 'sb_publishable_TnPNRwYVQu3IlwY4GpZsUg_okv0sI0R';
  function avvio() {
    var carte = [], ids = [];
    Array.prototype.forEach.call(document.querySelectorAll('a[href^="/profilo-impresa?id="]'), function (a) {
      if (a.closest('.ti-sito-carta')) return;
      var m = a.getAttribute('href').match(/[?&]id=(\d+)/);
      if (!m) return;
      carte.push({ a: a, id: m[1] });
      if (ids.indexOf(Number(m[1])) < 0) ids.push(Number(m[1]));
    });
    if (!ids.length) return;
    fetch(URL_RPC, { method: 'POST', headers: { apikey: CHIAVE, 'Content-Type': 'application/json' }, body: JSON.stringify({ _ids: ids.slice(0, 200) }) })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (righe) {
        var siti = {};
        (righe || []).forEach(function (x) { if (x && /^https:\/\/[a-z0-9.-]+\/$/i.test(x.url || '')) siti[String(x.id)] = x.url; });
        carte.forEach(function (c) {
          var url = siti[c.id];
          if (!url || !c.a.parentNode) return;
          var box = document.createElement('div');
          box.className = 'ti-sito-carta';
          /* il link sta DENTRO il riquadro della scheda (in basso), ma non dentro il suo link */
          var cs = getComputedStyle(c.a), pad = (parseFloat(cs.paddingLeft) || 18) + (parseFloat(cs.borderLeftWidth) || 0);
          box.style.cssText = 'position:relative;display:flex;flex-direction:column;min-width:0';
          c.a.parentNode.insertBefore(box, c.a);
          box.appendChild(c.a);
          c.a.style.flex = '1';
          c.a.style.setProperty('padding-bottom', '50px', 'important');
          var l = document.createElement('a');
          l.href = url; l.target = '_blank'; l.rel = 'noopener';
          l.textContent = 'Visita il sito web →';
          l.style.cssText = 'position:absolute;left:' + pad + 'px;bottom:14px;font-size:15px;font-weight:800;color:#0066ff;text-decoration:none;padding:4px 0';
          box.appendChild(l);
        });
      }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvio); else avvio();
})();
