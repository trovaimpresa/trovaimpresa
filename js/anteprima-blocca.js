// js/anteprima-blocca.js — 1 dic 2026
// La pagina della citta' aperta DENTRO l'anteprima di pubblicita.html
// (index.html?citta=X&anteprima=1, dentro un riquadro) non deve contare
// niente: non e' una visita vera. Qui si fermano, solo in quel caso:
//   - le scritture verso il database (visite, clic, viste dei loghi)
//   - Google Analytics e la pubblicita' Google (niente annunci finti)
// Fuori dal riquadro, o senza «anteprima=1», questo file non fa niente.
// Va caricato PER PRIMO nella <head> di index.html.
(function () {
  'use strict';
  try {
    if (new URLSearchParams(location.search).get('anteprima') !== '1') return;
    if (window.top === window) return;              // solo dentro il riquadro
  } catch (e) { return; }
  window.TI_ANTEPRIMA = true;

  var FERMA = /googletagmanager|googlesyndication|pagead2|doubleclick|google-analytics|facebook|clarity|hotjar/i;
  new MutationObserver(function (lista) {
    lista.forEach(function (m) {
      m.addedNodes.forEach(function (n) {
        if (n.nodeType !== 1) return;
        if (n.tagName === 'SCRIPT' && n.src && FERMA.test(n.src)) { n.type = 'javascript/blocked'; n.remove(); }
        else if (n.tagName === 'INS' && /adsbygoogle/.test(n.className)) { n.remove(); }
      });
    });
  }).observe(document.documentElement, { childList: true, subtree: true });

  // ogni scrittura (POST, PATCH...) finisce qui e non parte; le letture si'
  var vero = window.fetch;
  window.fetch = function (u, o) {
    var metodo = String((o && o.method) || (u && u.method) || 'GET').toUpperCase();
    var url = String((u && u.url) || u || '');
    var lettura = metodo === 'GET' || metodo === 'HEAD' ||
      (/\/rest\/v1\/rpc\//.test(url) && !/conta|visit|clic|registra|segna/i.test(url));
    if (!lettura) return Promise.resolve(new Response('null', { status: 200, headers: { 'Content-Type': 'application/json' } }));
    return vero.apply(this, arguments);
  };
  try { navigator.sendBeacon = function () { return true; }; } catch (e) {}

  // niente finestre e banner sopra la pagina nell'anteprima
  var st = document.createElement('style');
  st.textContent = '.ti-ads,ins.adsbygoogle,#cookie-banner,.cookie-banner,[id*="cookie"]{display:none!important}';
  (document.head || document.documentElement).appendChild(st);
})();
