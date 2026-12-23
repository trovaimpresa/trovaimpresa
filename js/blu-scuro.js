/* ============================================================
   blu-scuro.js — 10 ottobre 2026
   Toglie l'azzurro (#0066ff e parenti) da TUTTE le pagine e mette
   il blu scuro del logo (#0a2a4d). Legge i colori VERI che il browser
   usa (non il codice), quindi funziona anche sui colori scritti dentro
   le pagine. Non tocca il fiore e il resto arancione, ne' le scritte
   chiare sui fondi scuri.
   Si inserisce UNA volta sola in Netlify (Snippet injection, prima di </head>):
     <script src="/js/blu-scuro.js"></script>
   NON DEVE MAI ROMPERE LA PAGINA: tutto dentro try/catch.
   ============================================================ */
(function () {
  'use strict';
  try {
    if (window.__bluScuro) return;
    window.__bluScuro = true;

    var BLU = 'rgb(10, 42, 77)', BLU_SCURO = 'rgb(7, 32, 59)', GRIGIO = 'rgb(238, 241, 245)', BORDO = 'rgb(217, 222, 230)';
    // azzurri forti -> blu scuro
    var FORTI = {
      'rgb(0, 102, 255)': BLU, 'rgb(0, 82, 204)': BLU_SCURO, 'rgb(0, 71, 179)': BLU, 'rgb(0, 68, 221)': BLU,
      'rgb(29, 78, 216)': BLU, 'rgb(37, 99, 235)': BLU, 'rgb(30, 64, 175)': BLU, 'rgb(30, 58, 138)': BLU,
      'rgb(59, 130, 246)': BLU, 'rgb(0, 87, 217)': BLU, 'rgb(0, 78, 204)': BLU, 'rgb(0, 51, 153)': BLU
    };
    // azzurri chiarissimi (fondi e bordi delle scatoline) -> grigio freddo
    var CHIARI_SFONDO = {
      'rgb(234, 242, 255)': GRIGIO, 'rgb(232, 241, 255)': GRIGIO, 'rgb(219, 234, 254)': GRIGIO, 'rgb(238, 245, 255)': GRIGIO,
      'rgb(240, 245, 255)': GRIGIO, 'rgb(219, 232, 255)': GRIGIO, 'rgb(227, 238, 255)': GRIGIO, 'rgb(239, 246, 255)': GRIGIO,
      'rgb(224, 236, 255)': GRIGIO, 'rgb(229, 240, 255)': GRIGIO
    };
    var CHIARI_BORDO = {
      'rgb(191, 219, 254)': BORDO, 'rgb(207, 224, 255)': BORDO, 'rgb(214, 228, 255)': BORDO, 'rgb(188, 212, 255)': BORDO,
      'rgb(219, 232, 255)': BORDO, 'rgb(188, 211, 247)': BORDO, 'rgb(143, 181, 255)': BLU
    };
    var FORTI_RE = /rgb\(0, 102, 255\)|rgb\(0, 82, 204\)|rgb\(0, 71, 179\)|rgb\(0, 68, 221\)|rgb\(29, 78, 216\)|rgb\(37, 99, 235\)/g;

    var LATI = ['Top', 'Right', 'Bottom', 'Left'];

    /* 9 nov 2026 — i colori messi qui restavano attaccati anche quando
       l'elemento cambiava classe (bottone acceso -> spento): «30 giorni»
       in admin restava blu scuro con la scritta scura, illeggibile.
       Adesso ci si ricorda cosa si e' messo; se la classe cambia lo si
       toglie e si ricalcola sul colore vero del CSS. */
    var MESSI = new WeakMap();
    /* 10 nov 2026 — IL PULSANTE «INVIA» DIVENTAVA BIANCO SU GRIGIO.
       In admin il pulsante ha scritto `background:var(--verde)`. Qui sopra,
       cambiando sezione, si TOGLIEVA il colore messo da noi con
       removeProperty('background-color'): ma quando il colore del pagina
       arriva da una variabile, togliere un pezzo di «background» si porta
       via TUTTO il «background» scritto dalla pagina. Restava il grigio del
       browser con la scritta bianca sopra: «Invia» non si leggeva.
       Adesso, prima di mettere un colore, ci si segna com'era scritto
       (anche la forma lunga con la variabile) e lo si rimette uguale. */
    var CORTE = {
      'background-color': ['background'], 'background-image': ['background'],
      'border-top-color': ['border-top', 'border-color', 'border'], 'border-right-color': ['border-right', 'border-color', 'border'],
      'border-bottom-color': ['border-bottom', 'border-color', 'border'], 'border-left-color': ['border-left', 'border-color', 'border']
    };
    function ricorda(st, prop) {
      var r = { p: prop, v: st.getPropertyValue(prop), pri: st.getPropertyPriority(prop), sh: null, shv: '' };
      if (!r.v && CORTE[prop]) {
        for (var i = 0; i < CORTE[prop].length; i++) {
          var sv = st.getPropertyValue(CORTE[prop][i]);
          if (sv && /var\(/.test(sv)) { r.sh = CORTE[prop][i]; r.shv = sv; r.pri = st.getPropertyPriority(CORTE[prop][i]); break; }
        }
      }
      return r;
    }
    /* toglie i colori messi da qui (rifai = togli + rimetti) */
    function togli(el) {
      var messi = MESSI.get(el);
      if (messi) {
        var st = el.style, k, r;
        for (k = 0; k < messi.length; k++) { r = messi[k]; if (!r.sh) { if (r.v) st.setProperty(r.p, r.v, r.pri); else st.removeProperty(r.p); } }
        for (k = 0; k < messi.length; k++) { r = messi[k]; if (r.sh) st.setProperty(r.sh, r.shv, r.pri); }
        MESSI.delete(el);
      }
    }
    function rifai(el) { togli(el); fix(el); }

    /* 18 dic 2026 — PIU' LEGGERO (PageSpeed: «Total Blocking Time»).
       Prima si leggeva il colore di un elemento e subito lo si cambiava, poi
       il seguente: ogni cambio costringeva il browser a ricalcolare gli stili
       di tutta la pagina prima della lettura dopo (centinaia di volte).
       Adesso si LEGGONO prima tutti i colori (un ricalcolo solo) e poi si
       SCRIVONO tutti insieme. Il risultato a schermo e' lo stesso.
       I due giri di controllo dopo (1,2 s e «load») vanno a pezzetti da
       ~30 ms, cosi' non bloccano il telefono. */
    function salta(el) {
      if (el.nodeType !== 1) return true;
      var tag = el.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'IMG' || tag === 'HEAD' || tag === 'META' || tag === 'LINK') return true;
      /* 7 nov 2026 — i pulsanti a scelta (.seg) cambiano colore quando li
         tocchi: se qui si fissa il blu di quello acceso, quando si spegne
         resta blu scuro con la scritta scura sopra, e non si legge piu'.
         Il loro blu scuro lo da' il CSS (css/gestionale.css, .seg button.on). */
      if (el.closest && el.closest('.seg')) return true;
      return false;
    }
    /* legge: restituisce l'elenco [proprieta', valore] da mettere (o null) */
    function leggi(el) {
      if (salta(el)) return null;
      var cs = window.getComputedStyle(el), v, i, out = null;
      function m(prop, val) { (out || (out = [])).push(prop, val); }
      v = FORTI[cs.color]; if (v) m('color', v);
      v = FORTI[cs.backgroundColor] || CHIARI_SFONDO[cs.backgroundColor];
      if (v) m('background-color', v);
      var bi = cs.backgroundImage;
      if (bi && bi !== 'none' && FORTI_RE.test(bi)) { FORTI_RE.lastIndex = 0; m('background-image', bi.replace(FORTI_RE, BLU)); }
      FORTI_RE.lastIndex = 0;
      /* senza nessun bordo (il caso piu' comune) si saltano le 4 letture:
         un bordo con stile «none» ha sempre larghezza 0 */
      if (cs.borderStyle !== 'none') for (i = 0; i < 4; i++) {
        var L = LATI[i];
        if (parseFloat(cs['border' + L + 'Width']) > 0) {
          var c = cs['border' + L + 'Color'];
          v = FORTI[c] || CHIARI_BORDO[c];
          if (v) m('border-' + L.toLowerCase() + '-color', v);
        }
      }
      if (el.tagName === 'svg' || el.ownerSVGElement) {
        v = FORTI[cs.fill]; if (v) m('fill', v);
        v = FORTI[cs.stroke]; if (v) m('stroke', v);
      }
      return out;
    }
    /* scrive quello che leggi() ha trovato */
    function scrivi(el, da) {
      var st = el.style, messi = MESSI.get(el) || [];
      for (var k = 0; k < da.length; k += 2) {
        var prop = da[k], gia = false;
        for (var q = 0; q < messi.length; q++) if (messi[q].p === prop) gia = true;
        if (!gia) messi.push(ricorda(st, prop));
        st.setProperty(prop, da[k + 1], 'important');
      }
      MESSI.set(el, messi);
    }
    function fix(el) {
      var da; try { da = leggi(el); } catch (e) { return; }
      if (da) scrivi(el, da);
    }
    /* un gruppo di elementi: prima tutte le letture, poi tutte le scritture */
    /* color, fill e stroke passano ai figli: se un genitore ha un colore
       nuovo ancora da scrivere, lo si scrive PRIMA di leggere il figlio
       (come faceva il giro vecchio), cosi' il figlio lo eredita e non si
       ritrova un colore fisso che poi non segue piu' il genitore (es. :hover). */
    var EREDITA = { 'color': 1, 'fill': 1, 'stroke': 1 };
    function gruppo(els) {
      var cambi = [], padri = [], i, j, da, el, p, scarica;
      function svuota() {
        for (var k = 0; k < cambi.length; k += 2) { try { scrivi(cambi[k], cambi[k + 1]); } catch (e) {} }
        cambi = []; padri = [];
      }
      for (i = 0; i < els.length; i++) {
        el = els[i];
        if (padri.length) {
          scarica = false;
          for (p = el.parentNode; p && p.nodeType === 1 && !scarica; p = p.parentNode)
            for (j = 0; j < padri.length; j++) if (padri[j] === p) { scarica = true; break; }
          if (scarica) svuota();
        }
        try {
          da = leggi(el);
          if (da) {
            cambi.push(el, da);
            for (j = 0; j < da.length; j += 2) if (EREDITA[da[j]]) { padri.push(el); break; }
          }
        } catch (e) {}
      }
      svuota();
    }
    function tutto(root) {
      gruppo((root || document).querySelectorAll('*'));
    }
    /* stesso lavoro di tutto(), ma a pezzetti: tra un pezzo e l'altro il
       telefono resta libero di rispondere ai tocchi */
    var aPezzi = 0;
    function tuttoAPezzi() {
      var mio = ++aPezzi;
      var els = document.querySelectorAll('*'), i = 0;
      (function pezzo() {
        if (mio !== aPezzi) return;            // e' partito un giro piu' nuovo
        var fine = Date.now() + 30, blocco = [];
        while (i < els.length) {
          blocco.push(els[i++]);
          if ((blocco.length & 63) === 0 && Date.now() > fine) break;
        }
        gruppo(blocco);
        if (i < els.length) setTimeout(pezzo, 0);
      })();
    }

    var timer = null, coda = [];
    function programma(nodi) {
      for (var i = 0; i < nodi.length; i++) coda.push(nodi[i]);
      if (timer) return;
      timer = setTimeout(function () {
        timer = null; var c = coda; coda = [];
        var els = [];
        for (var i = 0; i < c.length; i++) {
          var n = c[i]; if (n.nodeType !== 1 || !n.isConnected) continue;
          els.push(n); var f = n.querySelectorAll('*');
          for (var j = 0; j < f.length; j++) els.push(f[j]);
        }
        gruppo(els);
      }, 120);
    }

    function avvia() {
      tutto(document);
      try {
        new MutationObserver(function (muts) {
          for (var i = 0; i < muts.length; i++) {
            var m = muts[i];
            if (m.type === 'attributes') { try { var f = [m.target].concat(Array.prototype.slice.call(m.target.querySelectorAll('*'))); for (var j = 0; j < f.length; j++) togli(f[j]); gruppo(f); } catch (e) {} }
            else if (m.addedNodes && m.addedNodes.length) programma(m.addedNodes);
          }
        }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
      } catch (e) {}
      setTimeout(tuttoAPezzi, 1200);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvia);
    else avvia();
    window.addEventListener('load', tuttoAPezzi);
  } catch (e) { /* mai rompere la pagina */ }
})();

/* 10 ott 2026: carica anche la barra uguale per tutte le pagine (solo computer) */
(function () {
  try {
    if (!window.__barraCaricata) {
      window.__barraCaricata = 1;
      var s = document.createElement('script');
      s.src = '/js/barra-unica.js?v=10';
      document.head.appendChild(s);
    }
  } catch (e) {}
})();
