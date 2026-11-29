/* 8 nov 2026: al computer i marchi li sposta ai lati js/marchi-lati.js
   (caricato da qui); questa fascia resta per il telefono.
   6 nov 2026 — FASCIA MARCHI nelle 106 pagine città (imprese-<città>).
   Stessa fascia della home (index.html, #ti-marchi): loghi dei negozi
   presi da Awin, per dare fiducia. Titolo onesto, NON «partner».
   Va subito PRIMA di «Quanto costano i lavori» (#costi-lavori), cioè dopo
   l'elenco delle imprese: scelta di Alex del 6 nov, «più spazio ai marchi»,
   ma le imprese restano per prime. Gira solo nelle pagine /imprese-…
   La carica js/pagine-citta.js (già presente in tutte le 106 pagine).
   Per aggiungere un marchio: una riga in MARCHI (id Awin = awinmid) e il
   logo in /img/marchi/. Tenere uguale l'elenco della home. */
(function () {
  'use strict';
  var MARCHI = [
    { id: 118433, nome: 'Vevor',     logo: 'vevor.webp',      w: 168, h: 60, cosa: 'Attrezzi e macchinari da cantiere', c: '#ff5023' },
    { id: 23030, nome: 'Comet',      logo: 'comet.webp',      w: 120, h: 60, cosa: 'Elettrodomestici e illuminazione', c: '#e30613' },
    { id: 23309, nome: 'Rowenta',    logo: 'rowenta.webp',    w: 168, h: 65, cosa: 'Piccoli elettrodomestici', c: '#8a9bb0' },
    { id: 9450,  nome: 'Moulinex',   logo: 'moulinex.webp',   w: 168, h: 93, cosa: 'Cucina e casa', c: '#d0021b' },
    { id: 10404, nome: 'Lampade.it', logo: 'lampade-it.webp', w: 168, h: 59, cosa: 'Lampade e luci', c: '#e5233b' },
    { id: 115365, nome: 'Trotec',    logo: 'trotec.webp',     w: 168, h: 22, cosa: 'Deumidificatori, misuratori e utensili', c: '#ffe200' },
    { id: 126387, nome: 'Vonroc',    logo: 'vonroc.webp',     w: 168, h: 84, cosa: 'Elettroutensili per casa e giardino', c: '#35beae' },
    { id: 17198, nome: 'Kasanova',  logo: 'kasanova.webp',   w: 168, h: 25, cosa: 'Casalinghi e arredo', c: '#ff00a4' },
    { id: 54303, nome: 'Gagliardi', logo: 'gagliardi.webp',  w: 168, h: 44, cosa: 'Materiale elettrico e idraulico', c: '#1f2bb8' },
    { id: 9529,  nome: 'Plenitude', logo: 'eni-plenitude.webp', w: 168, h: 54, cosa: 'Luce, gas e fotovoltaico', c: '#009e62' }
  ];
  var AWIN_ME = '3137864';

  var CSS =
    // 29 nov 2026: fascia e carte pulite (Alex: «troppo gonfie, non in linea col sito»)
    '#ti-marchi-citta{background:#f4f7fb !important;border:1px solid #e3e9f0 !important;' +
      'border-radius:16px !important;padding:36px 28px !important;color:#0a2a4d}' +
    '#ti-marchi-citta.ti-marchi-fuori{box-sizing:border-box;max-width:1100px;margin:44px auto;font-family:inherit}' +
    '#ti-marchi-citta *{box-sizing:border-box}' +
    '#ti-marchi-citta h2,#ti-marchi-citta > p{border:0 !important;background:none !important;padding-left:0;padding-right:0}' +
    '#ti-marchi-citta h2::before,#ti-marchi-citta h2::after{display:none !important;content:none !important}' +
    '#ti-marchi-citta h2{margin:0 0 8px;line-height:1.2;color:#0a2a4d !important;text-align:center;font-size:28px;font-weight:800}' +
    '#ti-marchi-citta > p{margin:0;color:#5a6b7b !important;text-align:center;font-size:17px;font-weight:500}' +
    '#ti-marchi-citta .tmc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:18px;margin-top:22px}' +
    '#ti-marchi-citta .tmc-card{display:flex;flex-direction:column;align-items:center;text-align:center;text-decoration:none;' +
      'color:#0a2a4d;background:#fff;border:1px solid #e3e9f0;border-radius:14px;overflow:hidden;box-shadow:0 4px 16px rgba(10,42,77,.08);transition:box-shadow .2s}' +
    '#ti-marchi-citta .tmc-card:hover{box-shadow:0 8px 24px rgba(10,42,77,.15)}' +
    '#ti-marchi-citta .tmc-card::before{content:"Negozio consigliato";display:block;width:100%;color:#8a97a6;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;padding:14px 8px 0}' +
    '#ti-marchi-citta .tmc-top{display:flex;align-items:center;justify-content:center;width:100%;padding:8px 18px 2px}' +
    '#ti-marchi-citta .tmc-logo{display:flex;align-items:center;justify-content:center;width:100%;height:72px}' +
    '#ti-marchi-citta .tmc-logo img{width:72%;max-height:60px;height:auto;object-fit:contain}' +
    '#ti-marchi-citta .tmc-nome{font-weight:800;font-size:19px;margin:6px 12px 2px}' +
    '#ti-marchi-citta .tmc-cosa{font-size:14px;color:#5a6b7b;margin:0 12px 12px}' +
    '#ti-marchi-citta .tmc-btn{display:block;margin:auto 18px 16px;align-self:stretch;background:#eaf2ff;color:#0066ff;font-weight:800;font-size:15px;padding:10px 8px;border-radius:999px}' +
    '#ti-marchi-citta .tmc-card:hover .tmc-btn{background:#d6e6ff}' +
    '@media (max-width:760px){#ti-marchi-citta{padding:26px 14px !important}#ti-marchi-citta.ti-marchi-fuori{margin:30px 12px}#ti-marchi-citta h2{font-size:22px}#ti-marchi-citta > p{font-size:15px}' +
      '#ti-marchi-citta .tmc-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}' +
      '#ti-marchi-citta .tmc-card::before{font-size:11px;padding-top:10px}' +
      '#ti-marchi-citta .tmc-top{padding:6px 10px 2px}#ti-marchi-citta .tmc-logo{height:56px}' +
      '#ti-marchi-citta .tmc-cosa{display:none}#ti-marchi-citta .tmc-nome{font-size:16px;margin:4px 8px 8px}' +
      '#ti-marchi-citta .tmc-btn{font-size:13px;padding:9px 2px;margin:0 8px 12px;white-space:nowrap}' +
      /* 12 nov: con 5 marchi l'ultimo resta solo: prende tutta la riga */
      '#ti-marchi-citta .tmc-card:last-child:nth-child(odd){grid-column:1/-1;justify-self:center;width:calc(50% - 6px)}}';

  function avvio() {
    try {
      if (document.getElementById('ti-marchi-citta') || document.getElementById('ti-marchi')) return;
      /* 7 nov 2026: nelle 106 città sta prima di «Quanto costano i lavori»;
         in tutte le altre pagine pubbliche (la carica js/promo-pagine.js)
         sta prima del <footer>, dopo il riquadro del video. */
      var cittaPag = /^\/imprese-/.test(location.pathname);
      var prima = cittaPag ? document.getElementById('costi-lavori') : document.querySelector('footer');
      /* 12 nov 2026: le pagine senza <footer> (es. guida-codice-sdi) la
         mettono in fondo, invece di restarne senza. Le citta' no. */
      if (!prima && cittaPag) return;

      var st = document.createElement('style');
      st.textContent = CSS;
      document.head.appendChild(st);

      var carte = MARCHI.map(function (m) {
        return '<a class="tmc-card" href="https://www.awin1.com/cread.php?awinmid=' + m.id + '&amp;awinaffid=' + AWIN_ME +
          '" style="--c:' + m.c + '" target="_blank" rel="sponsored nofollow noopener">' +
          '<span class="tmc-top"><span class="tmc-logo"><img src="/img/marchi/' + m.logo + '" alt="' + m.nome + '" width="' + m.w +
          '" height="' + m.h + '" loading="lazy"></span></span>' +
          '<span class="tmc-nome">' + m.nome + '</span><span class="tmc-cosa">' + m.cosa + '</span>' +
          '<span class="tmc-btn">Vai al negozio →</span></a>';
      }).join('');

      var sez = document.createElement('div');
      sez.className = cittaPag ? 'section' : 'ti-marchi-fuori';
      sez.id = 'ti-marchi-citta';
      sez.innerHTML = '<h2>Materiali ed elettrodomestici dai migliori negozi</h2>' +
        '<p>Finiti i lavori, arreda e attrezza casa dai marchi che conosci.</p>' +
        '<div class="tmc-grid">' + carte + '</div>';
      if (prima) prima.parentNode.insertBefore(sez, prima); else document.body.appendChild(sez);
      /* 8 nov 2026: al computer i marchi vanno ai lati, separati (scelta di
         Alex). La fascia resta per il telefono e per chi non trova posto. */
      if (!document.querySelector('script[src*="marchi-lati"]')) {
        var ml = document.createElement('script');
        ml.src = '/js/marchi-lati.js?v=14';
        ml.defer = true;
        document.head.appendChild(ml);
      }
    } catch (e) { /* la pagina non si rompe mai per questa fascia */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvio); else avvio();
})();
