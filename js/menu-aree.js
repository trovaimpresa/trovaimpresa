/* js/menu-aree.js — 20 dic 2026 (chiesto da Alex: «togliamo tutte le scritte, e nelle scritte
   Area clienti e Area imprese facciamo un menu a tendina. Puliamo un po'»).
   Nel menu in alto restano SOLO due voci: «Area clienti ▾» e «Area imprese ▾».
   Ognuna apre una tendina con le funzioni (nome + a cosa serve) e in fondo
   «Vedi tutta l'area» (pagine area-clienti.html / area-imprese.html).
   Vale per tutte le barre del sito: home e citta' (#nav-links), barra «nav-std»
   (Gestionale, Capitolato, Sito web…), Forum / Lavoro Edilizia (.fs-links),
   barra fatta da barra-unica.js (.tb-links) e il menu del telefono (.tbm-panel).
   Le voci vecchie non si cancellano: si nascondono (classe ma-via).
   26 dic 2026 (chiesto da Alex): le due voci sono SEPARATE e COLORATE. Clienti = verde #1a7a48, tutta a
   sinistra; imprese = mattone #b5432a, a destra. Scritte bianche su tutti e due. Sul telefono i due pulsanti stanno in cima al menu, uno a sinistra e uno a destra.
   26 dic 2026 sera (chiesto da Alex): «Accedi» e' la prima voce di tutte e due le tendine, prima di «Iscriviti
   gratis»; l'«Accedi ▾» in alto e gli «Accedi al …» del menu del telefono si nascondono (erano un doppione).
   Si nascondono SOLO dove le due aree ci sono davvero: senza, l'accesso resta com'era.
   La carica cookie-banner.js su tutte le pagine pubbliche. Tutto in try/catch:
   se qualcosa va storto il menu resta com'era. */
(function () {
  'use strict';
  if (window.__menuAree) return;
  window.__menuAree = 1;

  var VECCHIE = /^\/(forum|gestionale|sito-web|bandi|blog|capitolato|lavoro-edilizia|prezzi|pubblicita|area-clienti|area-imprese)$/;

  /* da dentro il gestionale o il forum, l'impresa dopo l'accesso torna li' */
  var QUI = location.pathname;
  var ACCEDI_IMPRESE = '/login-impresa' + (/^\/gestionale/.test(QUI) ? '?redirect=gestionale' : /^\/forum/.test(QUI) ? '?redirect=forum' : '');

  var AREE = [
    { nome: 'Area clienti', cl: 'ma-clienti', tutto: '/area-clienti', voci: [
      ['/login-impresa.html?cliente=1', 'Accedi', 'Hai gi\u00e0 la rubrica? Entra da qui'],
      ['/iscriviti-cliente', 'Iscriviti gratis', 'La tua rubrica con chi ti serve per la casa'],
      ['/pannello-cliente.html', 'La mia rubrica', 'Chi hai salvato e contattato, sempre a portata di mano'],
      ['/cerca-imprese', 'Cerca un\'impresa', 'Trovi chi fa il lavoro e lo chiami tu'],
      ['/capitolato', 'Capitolato', 'Controlla il preventivo: cosa manca prima di firmare'],
      ['/blog', 'Guide e costi', 'Quanto costa un lavoro, coi prezzi veri'],
      ['/calcolatori', 'Calcolatori', 'Una stima del costo in un minuto'],
      ['/bonus-edilizi-2026', 'Bonus edilizi 2026', 'Quanto ti torna indietro dalle tasse'],
      ['/forum', 'Forum Edilizia', 'Fai una domanda, rispondono le imprese']
    ] },
    { nome: 'Area imprese', cl: 'ma-imprese', tutto: '/area-imprese', voci: [
      [ACCEDI_IMPRESE, 'Accedi', 'Sei gi\u00e0 iscritto? Entra da qui'],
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
    'html.ma-ok body #ti-acc-riga,html.ma-ok body #ti-acc-box,html.ma-ok body .tbm-panel .tbm-btn:not(.tbm-pren),html.ma-ok body .navbar .nav-login,html.ma-ok body .navbar.menu-aperto .nav-login{display:none !important}' +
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
    'html body .ma-tendina a.ma-tutto{margin-top:8px !important;text-align:center !important;font:800 18px/1.3 "DM Sans","IBM Plex Sans",sans-serif !important}' +
    /* i due colori: clienti verde, imprese mattone, scritte bianche */
    'html body .ma-voce.ma-voce > a.ma-trig.ma-trig{box-sizing:border-box;border:2px solid transparent !important;border-radius:12px !important;font-weight:800 !important;text-decoration:none !important}' +
    'html body .ma-clienti.ma-voce > a.ma-trig.ma-trig,html body .ma-clienti .ma-tendina a.ma-tutto{background:#1a7a48 !important;color:#fff !important}' +
    'html body .ma-imprese.ma-voce > a.ma-trig.ma-trig,html body .ma-imprese .ma-tendina a.ma-tutto{background:#b5432a !important;color:#fff !important}' +
    'html body .ma-clienti.ma-voce > a.ma-trig.ma-trig:hover,html body .ma-clienti .ma-tendina a.ma-tutto:hover{background:#12603a !important}' +
    'html body .ma-imprese.ma-voce > a.ma-trig.ma-trig:hover,html body .ma-imprese .ma-tendina a.ma-tutto:hover{background:#8f3420 !important}' +
    /* sul Forum la regola delle voci del menu toglieva lo spazio ai lati anche dentro la tendina */
    'html body .ma-tendina.ma-tendina.ma-tendina a.ma-r{padding:11px 14px !important}' +
    'html body .ma-clienti .ma-tendina{border-color:#1a7a48}' +
    'html body .ma-imprese .ma-tendina{border-color:#b5432a}' +
    'html body .ma-imprese .ma-tendina a:not(.ma-tutto):hover,html body .ma-imprese .ma-tendina a:not(.ma-tutto):focus{background:#fbece8 !important}' +
    'html body .ma-clienti .ma-tendina a:not(.ma-tutto):hover,html body .ma-clienti .ma-tendina a:not(.ma-tutto):focus{background:#e8f6ee !important}' +
    /* computer: le due voci vicine, subito dopo il logo, scritte grandi */
    '@media(min-width:1100px){' +
      'html body .ma-casa.ma-casa.ma-casa{justify-content:flex-start !important;column-gap:clamp(24px,2.6vw,56px) !important}' +
      'html body .ma-voce.ma-voce > a.ma-trig.ma-trig{font-size:clamp(18px,1.15vw,22px) !important;padding:10px clamp(14px,1.2vw,24px) !important}' +
      'html body .ma-due{display:contents}' +
      /* scorrendo, js/barra-stretta.js nasconde le voci del menu: questi due pulsanti restano, se no non si trova piu' «Accedi» */
      'html.ti-stretta body .ma-voce.ma-voce > a.ma-trig.ma-trig.ma-trig{display:inline-flex !important}' +
      /* clienti accanto al logo, imprese spinta tutta a destra (prima di Facebook, Instagram e «Accedi ▾») */
      'html body .ma-imprese.ma-voce{margin-left:auto !important}' +
      /* Emilia sta in basso a destra: con la tendina imprese aperta si nasconde, se no copre l'ultima riga */
      'html body:has(.ma-imprese.ma-su) #ti-bolla,html body:has(.ma-imprese.ma-su) #ti-bolla-nome{visibility:hidden !important}' +
    '}' +
    /* telefono: i due pulsanti affiancati, la tendina si apre sotto, larga quanto il menu */
    '@media(max-width:1099px){' +
      'html body .ma-due{display:grid;grid-template-columns:1fr 1fr;gap:0 10px;margin:8px 0 12px}' +
      'html body .ma-voce{display:contents}' +
      'html body .ma-voce.ma-voce > a.ma-trig.ma-trig{display:flex !important;justify-content:center;gap:6px;width:100%;margin:0 !important;padding:14px 4px !important;font-size:clamp(16px,4.8vw,20px) !important;line-height:1.3 !important;grid-row:1}' +
      'html body .ma-tendina{position:static;grid-column:1/-1;grid-row:2;width:auto;max-height:none;box-shadow:none;margin:8px 0 0}' +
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
    box.className = 'ma-voce ' + area.cl;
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
      h += '<a role="menuitem" class="ma-r" href="' + v[0] + '"><b>' + v[1] + '</b><span>' + v[2] + '</span></a>';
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
        tend.style.maxHeight = '';
        var r = tend.getBoundingClientRect();
        /* la tendina non finisce mai sotto il bordo dello schermo */
        if (r.bottom > window.innerHeight - 12) {
          /* sulle pagine «ingrandite» (zoom) i px della tendina valgono di piu': si divide per l'ingrandimento */
          var ingr = r.width / (parseFloat(getComputedStyle(tend).width) || r.width) || 1;
          tend.style.maxHeight = Math.max(240, window.innerHeight - 12 - r.top) / Math.max(1, ingr) + 'px';
        }
        /* senza la barra di scorrimento, se no il bordo destro ci finisce sotto */
        var largo = document.documentElement.clientWidth - 8;
        if (r.right > largo) tend.style.left = (largo - r.right) / Math.max(1, r.width / (parseFloat(getComputedStyle(tend).width) || r.width)) + 'px';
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
    var due = document.createElement('div');
    due.className = 'ma-due';
    /* nel menu del telefono i due pulsanti vanno in cima, prima degli «Accedi» */
    if (casa.classList.contains('tbm-panel')) casa.insertBefore(due, casa.firstChild);
    else prima.parentNode.insertBefore(due, prima);
    AREE.forEach(function (area) {
      var v = vocePerMenu(area, prima);
      /* nelle barre a due righe (Gestionale, Capitolato, Forum) le voci del menu hanno un «order» per stare
         nella riga sotto: le due voci nuove prendono lo stesso */
      if (ordine && ordine !== '0') v.style.order = ordine;
      due.appendChild(v);
    });
    vecchie.forEach(function (a) { a.classList.add('ma-via'); });
    document.documentElement.classList.add('ma-ok');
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
