/* js/menu-aree.js — 20 dic 2026 (chiesto da Alex: «togliamo tutte le scritte, e nelle scritte
   Area clienti e Area imprese facciamo un menu a tendina. Puliamo un po'»).
   Nel menu in alto restano SOLO due voci: «Area clienti ▾» e «Area imprese ▾».
   Ognuna apre una tendina con le funzioni (nome + a cosa serve) e in fondo
   «Vedi tutta l'area» (pagine area-clienti.html / area-imprese.html).
   Vale per tutte le barre del sito: home e citta' (#nav-links), barra «nav-std»
   (Gestionale, Capitolato, Sito web…), Forum / Lavoro Edilizia (.fs-links),
   barra fatta da barra-unica.js (.tb-links) e il menu del telefono (.tbm-panel).
   Le voci vecchie non si cancellano: si nascondono (classe ma-via).
   La carica cookie-banner.js su tutte le pagine pubbliche. Tutto in try/catch:
   se qualcosa va storto il menu resta com'era. */
(function () {
  'use strict';
  if (window.__menuAree) return;
  window.__menuAree = 1;

  var VECCHIE = /^\/(forum|gestionale|sito-web|bandi|blog|capitolato|lavoro-edilizia|prezzi|pubblicita|area-clienti|area-imprese)$/;

  var AREE = [
    { nome: 'Area clienti', tutto: '/area-clienti', voci: [
      ['/iscriviti-cliente', 'Iscriviti gratis', 'La tua rubrica con chi ti serve per la casa'],
      ['/pannello-cliente.html', 'La mia rubrica', 'Chi hai salvato e contattato, sempre a portata di mano'],
      ['/cerca-imprese', 'Cerca un\'impresa', 'Trovi chi fa il lavoro e lo chiami tu'],
      ['/capitolato', 'Capitolato', 'Controlla il preventivo: cosa manca prima di firmare'],
      ['/blog', 'Guide e costi', 'Quanto costa un lavoro, coi prezzi veri'],
      ['/calcolatori', 'Calcolatori', 'Una stima del costo in un minuto'],
      ['/bonus-edilizi-2026', 'Bonus edilizi 2026', 'Quanto ti torna indietro dalle tasse'],
      ['/forum', 'Forum Edilizia', 'Fai una domanda, rispondono le imprese']
    ] },
    { nome: 'Area imprese', tutto: '/area-imprese', voci: [
      ['/iscriviti', 'Iscriviti gratis', 'La tua vetrina: i clienti ti trovano'],
      ['/gestionale', 'Gestionale Edilizia', 'Preventivi, lavori e fatture con l\'AI'],
      ['/capitolato', 'Capitolato', 'Controlla il tuo preventivo prima di mandarlo'],
      ['/sito-web', 'Sito web', 'Il sito della tua impresa, fatto da noi'],
      ['/subappalto', 'Subappalti', 'Imprese che cercano imprese e squadre'],
      ['/lavoro-edilizia', 'Lavoro Edilizia', 'Offerte di lavoro e operai disponibili'],
      ['/bandi', 'Bandi e fondi', 'Contributi a fondo perduto e scadenze'],
      ['/forum', 'Forum Edilizia', 'Rispondi ai clienti e fatti conoscere'],
      ['/voto-impresa', 'Che voto ha il tuo sito?', 'Controllo gratis del tuo sito'],
      ['/pubblicita', 'Pubblicit\u00e0', 'Spazi per farti vedere nella tua citt\u00e0'],
      ['/prezzi', 'Prezzi', 'I crediti dell\'AI: non scadono mai']
    ] }
  ];

  var CSS = '' +
    'html body .ma-via{display:none !important}' +
    'html body .ma-voce{position:relative;display:inline-block;flex:0 0 auto}' +
    'html body .ma-voce > a.ma-trig{display:inline-flex !important;align-items:center;gap:8px;cursor:pointer;white-space:nowrap}' +
    'html body .ma-voce > a.ma-trig .ma-fr{font-size:.7em;transition:transform .15s}' +
    'html body .ma-voce.ma-su > a.ma-trig .ma-fr{transform:rotate(180deg)}' +
    'html body .ma-tendina{position:absolute;left:0;top:100%;z-index:999999;width:440px;background:#fff;border:2px solid #0a2a4d;border-radius:12px;box-shadow:0 14px 34px rgba(10,42,77,.25);padding:8px;margin-top:6px;text-align:left;max-height:calc(100vh - 160px);overflow-y:auto}' +
    'html body .ma-tendina[hidden]{display:none !important}' +
    'html body .ma-tendina a{display:block !important;margin:0 !important;padding:11px 14px !important;border:0 !important;border-radius:8px !important;background:#fff !important;color:#0a2a4d !important;text-decoration:none !important;white-space:normal !important;text-align:left !important}' +
    'html body .ma-tendina a:hover,html body .ma-tendina a:focus{background:#eaf2ff !important}' +
    'html body .ma-tendina a b{display:block;font:800 19px/1.25 "DM Sans","IBM Plex Sans",sans-serif;color:#0a2a4d}' +
    'html body .ma-tendina a span{display:block;font:500 15px/1.35 "DM Sans","IBM Plex Sans",sans-serif;color:#33465c;margin-top:2px}' +
    'html body .ma-tendina a.ma-tutto{margin-top:6px !important;border-top:2px solid #e3e8ef !important;border-radius:0 0 8px 8px !important;font:800 18px/1.3 "DM Sans","IBM Plex Sans",sans-serif !important;color:#ff8800 !important}' +
    /* computer: le due voci vicine, subito dopo il logo, scritte grandi */
    '@media(min-width:1100px){' +
      'html body .ma-casa.ma-casa.ma-casa{justify-content:flex-start !important;column-gap:clamp(24px,2.6vw,56px) !important}' +
      'html body .ma-voce.ma-voce > a.ma-trig.ma-trig{font-size:clamp(18px,1.15vw,22px) !important;font-weight:800 !important;color:#0a2a4d !important}' +
      /* dopo le due voci si spinge a destra quello che segue (Facebook, Instagram, «Accedi ▾»), come prima */
      'html body .ma-voce + .ma-voce{margin-right:auto !important}' +
    '}' +
    /* telefono: la tendina si apre sotto la voce, dentro il menu, larga quanto il menu */
    '@media(max-width:1099px){' +
      'html body .ma-voce{display:block;width:100%}' +
      'html body .ma-voce > a.ma-trig{display:flex !important;justify-content:space-between;width:100%;box-sizing:border-box}' +
      'html body .ma-tendina{position:static;width:auto;box-shadow:none;margin:4px 0 10px}' +
    '}';

  function percorso(a) {
    try {
      var u = new URL(a.getAttribute('href') || '', location.href);
      if (u.origin !== location.origin) return '';
      return u.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
    } catch (e) { return ''; }
  }

  function vocePerMenu(area, modello) {
    var box = document.createElement('div');
    box.className = 'ma-voce';
    var t = document.createElement('a');
    t.href = area.tutto;
    t.className = (modello.className || '').replace(/\b(on|active|attiva|nav-gest|nav-forum|nav-bandi|nav-guide|nav-pub|nav-sitoweb)\b/g, '').trim() + ' ma-trig';
    t.setAttribute('role', 'button');
    t.setAttribute('aria-haspopup', 'true');
    t.setAttribute('aria-expanded', 'false');
    t.innerHTML = area.nome + ' <span class="ma-fr" aria-hidden="true">&#9662;</span>';
    var tend = document.createElement('div');
    tend.className = 'ma-tendina';
    tend.hidden = true;
    tend.setAttribute('role', 'menu');
    var h = '';
    area.voci.forEach(function (v) {
      h += '<a role="menuitem" href="' + v[0] + '"><b>' + v[1] + '</b><span>' + v[2] + '</span></a>';
    });
    h += '<a role="menuitem" class="ma-tutto" href="' + area.tutto + '">Vedi tutta l\'' + area.nome + ' &rarr;</a>';
    tend.innerHTML = h;
    box.appendChild(t);
    box.appendChild(tend);

    var timer = null, apertaAlle = 0;
    function apri() {
      apertaAlle = Date.now();
      chiudiTutte(box);
      tend.hidden = false; box.classList.add('ma-su'); t.setAttribute('aria-expanded', 'true');
      if (window.innerWidth >= 1100) {
        tend.style.left = '0px';
        var r = tend.getBoundingClientRect();
        if (r.right > window.innerWidth - 8) tend.style.left = (window.innerWidth - 8 - r.right) + 'px';
      }
    }
    function chiudi() { tend.hidden = true; box.classList.remove('ma-su'); t.setAttribute('aria-expanded', 'false'); }
    box._chiudi = chiudi;
    t.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      /* col mouse la tendina si e' gia' aperta passandoci sopra: il clic subito dopo non la deve richiudere */
      if (tend.hidden) apri(); else if (Date.now() - apertaAlle > 700) chiudi();
    });
    var mouse = window.matchMedia && window.matchMedia('(hover:hover) and (min-width:1100px)');
    box.addEventListener('mouseenter', function () { if (mouse && mouse.matches) { clearTimeout(timer); apri(); } });
    box.addEventListener('mouseleave', function () { if (mouse && mouse.matches) { clearTimeout(timer); timer = setTimeout(chiudi, 250); } });
    return box;
  }

  function chiudiTutte(tranne) {
    [].forEach.call(document.querySelectorAll('.ma-voce'), function (b) { if (b !== tranne && b._chiudi) b._chiudi(); });
  }

  function sistema(casa) {
    if (!casa || casa.getAttribute('data-ma')) return false;
    var vecchie = [].slice.call(casa.querySelectorAll('a')).filter(function (a) {
      if (a.closest('.ma-voce,.ti-acc-box,#ti-acc-box')) return false;
      var testo = (a.textContent || '').trim();
      if (/^(Accedi|Iscriv)/i.test(testo)) return false;
      if (/btn-accedi|nav-login|tb-btn|tbm-btn|\bacc\b|\bisc\b/.test(a.className || '')) return false;
      return VECCHIE.test(percorso(a));
    });
    if (vecchie.length < 3) return false;
    casa.setAttribute('data-ma', '1');
    casa.classList.add('ma-casa');
    var prima = vecchie[0];
    var ordine = '';
    try { ordine = getComputedStyle(prima).order; } catch (e) {}
    AREE.forEach(function (area) {
      var v = vocePerMenu(area, prima);
      /* nelle barre a due righe (Gestionale, Capitolato, Forum) le voci del menu hanno un «order» per stare
         nella riga sotto: le due voci nuove prendono lo stesso */
      if (ordine && ordine !== '0') v.style.order = ordine;
      prima.parentNode.insertBefore(v, prima);
    });
    vecchie.forEach(function (a) { a.classList.add('ma-via'); });
    return true;
  }

  function giro() {
    try {
      ['#nav-links', '.navbar .menu', '.fs-links', '.tb-links', '.tbm-panel', 'nav .menu', 'header nav'].forEach(function (s) {
        [].forEach.call(document.querySelectorAll(s), function (c) {
          if (c.closest('footer,main,article')) return;
          sistema(c);
        });
      });
    } catch (e) {}
  }

  try {
    var st = document.createElement('style');
    st.id = 'menu-aree-css';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
    document.addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('.ma-voce')) chiudiTutte(null); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') chiudiTutte(null); });
    /* le barre le costruiscono altri file (barra-unica.js) dopo l'avvio: si riguarda per qualche secondo */
    var n = 0;
    function ripeti() { giro(); if (++n < 12) setTimeout(ripeti, 400); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ripeti); else ripeti();
  } catch (e) {}
})();
