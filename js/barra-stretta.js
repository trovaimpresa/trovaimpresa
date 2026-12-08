/* js/barra-stretta.js — 8 dic 2026 (chiesto da Alex: «il sito si vede molto poco» sul portatile)
   Solo computer (>=1100px). La barra in alto resta ferma mentre si scorre e si mangiava un terzo dello schermo.
   In cima alla pagina: barra grande come prima. Appena si scende: resta logo piccolo + i 5 «Accedi»,
   sparisce la riga del menu (idea A scelta da Alex). Si torna grande solo in cima.
   Vale per le barre ferme: nav.navbar con .nav-std (/gestionale, /sito-web) e .fs-nav (/forum, /lavoro-edilizia). */
(function () {
  try {
    if (window.__barraStretta) return;
    window.__barraStretta = 1;
    var css = '@media(min-width:1100px){' +
      'html.ti-stretta body nav.navbar{padding-top:6px !important;padding-bottom:6px !important;box-shadow:0 3px 10px rgba(10,42,77,.15)}' +
      'html.ti-stretta body nav.navbar::after,html.ti-stretta body nav.navbar .menu a.nav-std{display:none !important}' +
      'html.ti-stretta body nav.navbar .logo,html.ti-stretta body nav.navbar .logo img{width:150px !important;flex-basis:150px !important}' +
      'html.ti-stretta body nav.navbar .menu a.btn-accedi{font-size:18px !important;padding:9px 20px !important}' +
      'html.ti-stretta body .fs-nav{box-shadow:0 3px 10px rgba(10,42,77,.15)}' +
      'html.ti-stretta body .fs-nav .in{padding-top:6px !important;padding-bottom:6px !important}' +
      'html.ti-stretta body .fs-nav .in::after,html.ti-stretta body .fs-links a:not(.acc):not(.isc){display:none !important}' +
      'html.ti-stretta body .fs-logo,html.ti-stretta body .fs-logo img{width:150px !important;flex-basis:150px !important}' +
      'html.ti-stretta body .fs-links a.acc{font-size:18px !important;padding:9px 16px !important}' +
      'html.ti-stretta body nav.navbar,html.ti-stretta body .fs-nav .in{flex-wrap:nowrap !important;column-gap:14px !important}' +
      'html.ti-stretta body .fs-cerca{flex:1 1 120px !important;min-width:120px !important}' +
      '}' +
      /* portatili: i 5 bottoni stanno su una riga sola */
      '@media(min-width:1100px) and (max-width:1700px){' +
      'html.ti-stretta body nav.navbar .menu a.btn-accedi,html.ti-stretta body .fs-links a.acc{font-size:16px !important;padding:8px 12px !important}' +
      'html.ti-stretta body nav.navbar,html.ti-stretta body .fs-nav .in{column-gap:10px !important}' +
      '}';
    var st = document.createElement('style');
    st.id = 'barra-stretta';
    st.textContent = css;
    document.head.appendChild(st);

    var html = document.documentElement;
    function barra() { return document.querySelector('nav.navbar .nav-std') ? document.querySelector('nav.navbar') : document.querySelector('.fs-nav'); }
    function giro() {
      if (window.innerWidth < 1100) { html.classList.remove('ti-stretta'); return; }
      var b = barra();
      if (!b) return;
      var y = window.scrollY || 0;
      var stretta = html.classList.contains('ti-stretta');
      if (!stretta && y > 300) {
        /* la barra sta nel flusso: quando si stringe il testo salirebbe di colpo. Lo tengo fermo. */
        var prima = b.getBoundingClientRect().height;
        html.classList.add('ti-stretta');
        var dopo = b.getBoundingClientRect().height;
        if (prima > dopo) window.scrollBy(0, -(prima - dopo));
      } else if (stretta && y < 10) {
        html.classList.remove('ti-stretta');
      }
    }
    var attesa = false;
    window.addEventListener('scroll', function () {
      if (attesa) return;
      attesa = true;
      requestAnimationFrame(function () { attesa = false; giro(); });
    }, { passive: true });
    window.addEventListener('resize', giro);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', giro); else giro();
  } catch (e) {}
})();
