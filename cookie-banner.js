(function () {
  'use strict';

  /* ⛔ 25 set 2026 — IL CONTATORE VISITE SU TUTTE LE PAGINE.
     La dashboard diceva «0 hanno aperto il sito oggi» mentre Search Console
     contava 15-20 clic al giorno da Google. Il motivo: js/conta-visita.js
     stava SOLO sulla home e sulle registrazioni, e chi arriva da Google
     atterra su muratore-roma, sulle guide, sulle schede: nessuno lo contava.
     Questo file invece sta gia' su TUTTE le pagine pubbliche, quindi il
     contatore parte da qui. Un file solo, niente pagine da rigenerare.
     Sta in cima, PRIMA delle uscite del banner: deve partire anche per chi
     ha gia' risposto ai cookie (e' statistica senza cookie).
     Fuori le pagine private: admin, pannelli, login e il programma del
     gestionale — li' ci sono gli iscritti, non i clienti.
     Il doppio conteggio lo blocca conta-visita.js da solo (__tiContaVisita). */
  try {
    var percorso = location.pathname || '/';
    var privata = /^\/(admin|pannello-|login-|gestionale-(app|negozio|noleggio|operatore|config|invito))/i.test(percorso);
    if (!privata && !window.__tiContaVisita && !document.querySelector('script[src*="conta-visita"]')) {
      var contatore = document.createElement('script');
      contatore.src = '/js/conta-visita.js';
      contatore.async = true;
      (document.head || document.documentElement).appendChild(contatore);
    }
  } catch (e) { /* il contatore non deve mai rompere il banner */ }

  /* 20 dic 2026 — il menu in alto con solo «Area clienti ▾» e «Area imprese ▾»
     (js/menu-aree.js). Stesso motivo del contatore: questo file sta gia' su
     tutte le pagine pubbliche. Fuori le pagine private. */
  try {
    var pv = location.pathname || '/';
    if (!/^\/(admin|pannello-|login-|gestionale-(app|negozio|noleggio|operatore|config|invito))/i.test(pv) &&
        !document.querySelector('script[src*="menu-aree"]')) {
      var ma = document.createElement('script');
      ma.src = '/js/menu-aree.js?v=10';
      (document.head || document.documentElement).appendChild(ma);
    }
  } catch (e) {}

  /* 18 dic 2026 (Alex, PageSpeed delle guide): sulle pagine col segno
     data-google-dopo (le guide) annunci, messaggio cookie e Analytics di
     Google partono al PRIMO tocco, scorrimento o rotella del mouse, non
     appena si apre la pagina. Il telefono resta libero all'avvio.
     dopoGoogle(fn): su queste pagine aspetta, sulle altre parte subito. */
  try {
    var mioTag = document.currentScript;
    if (mioTag && mioTag.hasAttribute('data-google-dopo') && !window.__tiGoogleDopo) {
      (function () {
        var q = [], via = 0, ev = ['pointerdown', 'touchstart', 'keydown', 'scroll', 'wheel'], o = { passive: true, capture: true };
        function parti() { if (via) return; via = 1; ev.forEach(function (e) { removeEventListener(e, parti, o); }); var c = q; q = []; c.forEach(function (f) { try { f(); } catch (_) {} }); }
        ev.forEach(function (e) { addEventListener(e, parti, o); });
        window.__tiGoogleDopo = function (f) { if (via) { try { f(); } catch (_) {} } else q.push(f); };
      })();
    }
  } catch (e) {}
  function dopoGoogle(fn) { if (window.__tiGoogleDopo) window.__tiGoogleDopo(fn); else fn(); }

  /* 7 nov 2026 — VIDEO «Cos'è TrovaImpresa» + FASCIA NEGOZI su tutte le pagine
     pubbliche indicizzate. Stessa strada del contatore: un file solo, niente
     pagine da rigenerare. Cosa escludere lo decide js/promo-pagine.js. */
  try {
    if (!window.__tiPromoPagine && !document.querySelector('script[src*="promo-pagine"]')) {
      var promo = document.createElement('script');
      promo.src = '/js/promo-pagine.js?v=12';
      promo.defer = true;
      (document.head || document.documentElement).appendChild(promo);
    }
  } catch (e) { /* mai rompere il banner */ }

  /* ⛔ 23 ott 2026 — GOOGLE ANALYTICS SU TUTTE LE PAGINE PUBBLICHE.
     Il codice G-GQ0HDYPCXE stava solo su 18 pagine (home e professionisti):
     guide, mestiere+citta', forum e schede non venivano contate, e Analytics
     diceva 16 persone a settimana. Stessa strada del contatore qui sopra:
     un file solo, niente pagine da rigenerare.
     Il consenso resta quello di prima: si parte NEGATO e si sblocca solo
     se la persona ha accettato i cookie (qui sotto, o in una visita prima).
     Se la pagina ha gia' il suo codice Analytics, non si carica due volte.
     Fuori le pagine private, come il contatore. */
  try {
    var percorsoGa = location.pathname || '/';
    var privataGa = /^\/(admin|pannello-|login-|gestionale-(app|negozio|noleggio|operatore|config|invito))/i.test(percorsoGa);
    if (!privataGa && !document.querySelector('script[src*="googletagmanager.com/gtag/js"]')) {
      window.dataLayer = window.dataLayer || [];
      if (typeof window.gtag !== 'function') {
        window.gtag = function () { window.dataLayer.push(arguments); };
      }
      window.gtag('consent', 'default', {
        ad_storage: 'denied', ad_user_data: 'denied',
        ad_personalization: 'denied', analytics_storage: 'denied',
        wait_for_update: 500
      });
      var giaAccettato = false;
      try { giaAccettato = localStorage.getItem('cookie_consent') === 'all'; } catch (e2) {}
      if (giaAccettato) {
        window.gtag('consent', 'update', {
          ad_storage: 'granted', ad_user_data: 'granted',
          ad_personalization: 'granted', analytics_storage: 'granted'
        });
      }
      dopoGoogle(function () {
        if (document.querySelector('script[src*="googletagmanager.com/gtag/js"]')) return;
        var ga = document.createElement('script');
        ga.async = true;
        ga.src = 'https://www.googletagmanager.com/gtag/js?id=G-GQ0HDYPCXE';
        (document.head || document.documentElement).appendChild(ga);
      });
      window.gtag('js', new Date());
      window.gtag('config', 'G-GQ0HDYPCXE', { anonymize_ip: true });
    }
  } catch (e) { /* Analytics non deve mai rompere il banner */ }

  var STORAGE_KEY = 'cookie_consent';
  var STORAGE_DATE_KEY = 'cookie_consent_date';
  var EXPIRY_DAYS = 365;

  // Definita subito, prima di ogni uscita anticipata: serve proprio a chi ha
  // gia' dato il consenso, che altrimenti non avrebbe modo di tornare indietro.
  // La revoca dev'essere facile quanto il consenso.
  window.riapriBannerCookie = function () {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(STORAGE_DATE_KEY);
    } catch (e) {}
    location.reload();
  };

  // Evento "Lead" per Meta e Google. Va chiamato quando l'utente completa
  // davvero una richiesta di preventivo o un contatto:
  //   tiLead({ tipo: 'Richiesta preventivo', categoria: 'idraulica' })
  // Definito qui in alto perche' serve anche a chi ha gia' dato il consenso
  // e quindi non arriva in fondo a questo file.
  window.tiLead = function (dati) {
    dati = dati || {};
    var payload = {
      content_name: dati.tipo || 'Richiesta preventivo',
      content_category: dati.categoria || 'generico',
      value: dati.valore || 1,
      currency: 'EUR'
    };
    if (typeof window.fbq === 'function') window.fbq('track', 'Lead', payload);
    if (typeof window.gtag === 'function') window.gtag('event', 'generate_lead', payload);
  };

  /* 15 nov 2026 — IL MESSAGGIO COOKIE LO FA GOOGLE (sulle pagine pubbliche).
     Per mostrare gli annunci AdSense in Italia serve un messaggio cookie
     certificato da Google: e' acceso in AdSense → Privacy e messaggi.
     Due banner uno sopra l'altro non vanno bene, quindi sulle pagine
     pubbliche il nostro banner non si mostra piu': parla Google, e la sua
     risposta si copia qui sotto (Analytics, Meta e la memoria di sempre,
     cookie_consent = 'all' o 'essential').
     Le pagine private (gestionale, pannelli, admin, login) non hanno
     pubblicita': li' resta il nostro banner di prima. */
  var privataCmp = /^\/(admin|pannello-|login-|gestionale-(app|negozio|noleggio|operatore|config|invito))/i.test(location.pathname || '/');
  if (!privataCmp) {
    /* 4 dic 2026 — PAGINE LEGALI SENZA ANNUNCI (Alex: in mezzo ai Termini
       compariva «Trova Fornitori», un'annotazione degli annunci automatici).
       Lo script di Google si carica lo stesso (porta il messaggio cookie e
       «Gestisci i cookie»), ma le richieste di annunci restano FERME.
       Stesso elenco in js/promo-pagine.js. */
    try {
      if (/^\/(termini-condizioni|privacy-policy|cookie-policy)(\.html)?\/?$/i.test(location.pathname || '/')) {
        window.__tiPaginaLegale = true;
        (window.adsbygoogle = window.adsbygoogle || []).pauseAdRequests = 1;
      }
    } catch (e) {}
    /* 9 dic 2026 (Alex): niente annunci Google nemmeno sulla scheda di
       un'impresa — potrebbero mostrare un concorrente. Stesso modo delle
       pagine legali: lo script resta (messaggio cookie), gli annunci no. */
    try {
      if (/^\/profilo-impresa/i.test(location.pathname || '/')) {
        (window.adsbygoogle = window.adsbygoogle || []).pauseAdRequests = 1;
      }
    } catch (e) {}
    try {
      if (!/TrovaImpresaApp-Android/.test(navigator.userAgent)) dopoGoogle(function () {
        if (document.querySelector('script[src*="adsbygoogle.js"]')) return;
        var ads = document.createElement('script');
        ads.async = true;
        ads.crossOrigin = 'anonymous';
        ads.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3621975687116775';
        (document.head || document.documentElement).appendChild(ads);
      });
    } catch (e) {}

    // «Gestisci i cookie» in fondo alla pagina: riapre il messaggio di Google
    window.riapriBannerCookie = function () {
      try {
        window.googlefc = window.googlefc || {};
        if (typeof window.googlefc.showRevocationMessage === 'function') {
          window.googlefc.callbackQueue = window.googlefc.callbackQueue || [];
          window.googlefc.callbackQueue.push(window.googlefc.showRevocationMessage);
          return;
        }
      } catch (e) {}
      try { localStorage.removeItem(STORAGE_KEY); localStorage.removeItem(STORAGE_DATE_KEY); } catch (e) {}
      location.reload();
    };

    var tentativi = 0;
    /* si comincia ad aspettare il messaggio di Google solo quando Google parte */
    dopoGoogle(function aspettaGoogle() {
      if (typeof window.__tcfapi !== 'function') {
        if (++tentativi < 60) setTimeout(aspettaGoogle, 500);   // fino a 30 secondi
        return;
      }
      window.__tcfapi('addEventListener', 2, function (tc, ok) {
        if (!ok || !tc) return;
        if (tc.eventStatus !== 'tcloaded' && tc.eventStatus !== 'useractioncomplete') return;
        var tutto = tc.gdprApplies === false ||
          !!(tc.purpose && tc.purpose.consents && tc.purpose.consents[1]);
        try {
          localStorage.setItem(STORAGE_KEY, tutto ? 'all' : 'essential');
          localStorage.setItem(STORAGE_DATE_KEY, String(Date.now()));
        } catch (e) {}
        if (tutto) { sbloccaAnalytics(); caricaPixel(); }
      });
    });
    return;
  }

  // Se l'utente ha già espresso una scelta, controlla se è scaduta
  try {
    var savedConsent = localStorage.getItem(STORAGE_KEY);
    if (savedConsent) {
      var savedDate = parseInt(localStorage.getItem(STORAGE_DATE_KEY) || '0', 10);
      var daysSince = (Date.now() - savedDate) / (1000 * 60 * 60 * 24);
      if (daysSince < EXPIRY_DAYS) {
        if (savedConsent === 'all') caricaPixel();
        return;
      }
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(STORAGE_DATE_KEY);
    }
  } catch (e) { /* localStorage non disponibile — mostra il banner comunque */ }

  var style = document.createElement('style');
  style.textContent = [
    '#cookie-banner {',
    '  position: fixed; bottom: 0; left: 0; right: 0; z-index: 99999;',
    '  background: #1a1a2e; color: #f0f0f0;',
    '  padding: 24px 32px;',
    '  display: flex; flex-wrap: wrap; align-items: center; gap: 14px;',
    '  box-shadow: 0 -4px 20px rgba(0,0,0,0.3);',
    '  font-family: "Segoe UI", sans-serif; font-size: 16px; line-height: 1.5;',
    '}',
    '#cookie-banner p { flex: 1 1 300px; margin: 0; }',
    '#cookie-banner a { color: #2e78cc; text-decoration: underline; }',
    '#cookie-banner .cb-buttons { display: flex; gap: 10px; flex-wrap: wrap; }',
    '#cookie-banner button {',
    '  cursor: pointer; border: none; border-radius: 6px;',
    '  padding: 14px 28px; font-size: 15px; font-weight: 600; white-space: nowrap;',
    '  transition: opacity .2s;',
    '}',
    '#cookie-banner button:hover { opacity: .85; }',
    '#cb-accept-all { background: #2e78cc; color: #fff; }',
    '#cb-accept-essential { background: transparent; color: #f0f0f0; border: 1px solid #555 !important; }',
    '@media (max-width: 600px) {',
    /* Su telefono il banner deve restare una fascia bassa. Chi arriva dalle
       inserzioni Meta vede prima il pannello "scegli la citta'", non il banner:
       meta' di chi cliccava se ne andava senza mai vedere il sito. */
    '  #cookie-banner { flex-direction: row; flex-wrap: wrap; align-items: center;',
    '    padding: 10px 12px calc(10px + env(safe-area-inset-bottom));',
    '    gap: 8px; font-size: 13px; line-height: 1.35; }',
    '  #cookie-banner p { flex: 1 1 100%; }',
    '  #cookie-banner .cb-buttons { width: 100%; gap: 8px; }',
    '  #cookie-banner button { flex: 1; padding: 11px 8px; font-size: 14px; }',
    '}',
    /* Le barre fisse in basso del sito (preventivo sul profilo, "mostra i risultati"
       nei filtri) stanno anche loro attaccate al fondo: finche' c'e' il banner si
       spostano sopra di lui, invece di finirci sotto e diventare non cliccabili. */
    'body.cb-aperto .cta-bar-mobile, body.cb-aperto .filtri-azioni {',
    '  bottom: var(--cb-altezza, 0px) !important;',
    '}'
  ].join('\n');
  document.head.appendChild(style);

  var banner = document.createElement('div');
  banner.id = 'cookie-banner';
  banner.setAttribute('role', 'dialog');
  banner.setAttribute('aria-live', 'polite');
  banner.setAttribute('aria-label', 'Consenso cookie');
  banner.innerHTML =
    '<p>' +
      'Usiamo <strong>cookie tecnici</strong> e, solo con il tuo consenso, cookie ' +
      '<strong>statistici</strong> (Google Analytics) e di <strong>profilazione</strong> (Meta). ' +
      'Puoi cambiare idea dal link in fondo alla pagina. ' +
      '<a href="/cookie-policy.html">Cookie Policy</a>.' +
    '</p>' +
    '<div class="cb-buttons">' +
      '<button id="cb-accept-all" aria-label="Accetta tutti i cookie">Accetta tutti</button>' +
      '<button id="cb-accept-essential" aria-label="Accetta solo i cookie tecnici">Solo tecnici</button>' +
    '</div>';

  document.body.appendChild(banner);

  /* segna al resto del sito che il banner c'e' e quanto e' alto */
  function segnaAltezza() {
    try {
      document.body.classList.add('cb-aperto');
      document.documentElement.style.setProperty('--cb-altezza', banner.offsetHeight + 'px');
    } catch (e) {}
  }
  segnaAltezza();
  window.addEventListener('resize', segnaAltezza);

  function saveConsent(value) {
    try {
      localStorage.setItem(STORAGE_KEY, value);
      localStorage.setItem(STORAGE_DATE_KEY, String(Date.now()));
    } catch (e) {}
    banner.style.transition = 'opacity .3s';
    banner.style.opacity = '0';
    setTimeout(function () {
      if (banner.parentNode) banner.parentNode.removeChild(banner);
      try {
        document.body.classList.remove('cb-aperto');
        document.documentElement.style.removeProperty('--cb-altezza');
      } catch (e) {}
    }, 320);
  }

  document.getElementById('cb-accept-all').addEventListener('click', function () {
    saveConsent('all');
    sbloccaAnalytics();
    caricaPixel();
  });

  document.getElementById('cb-accept-essential').addEventListener('click', function () {
    saveConsent('essential');
  });

  // Comunica a Google Consent Mode che il consenso e' arrivato. Senza questo
  // Analytics resterebbe bloccato dal blocco 'default: denied' nella pagina.
  function sbloccaAnalytics() {
    if (typeof window.gtag !== 'function') return;
    window.gtag('consent', 'update', {
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'granted',
      analytics_storage: 'granted'
    });
  }

  function caricaPixel() {
    if (window.fbq) return;
    !function(f,b,e,v,n,t,s)
    {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};
    if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
    n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t,s)}(window, document,'script',
    'https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', '4290849067798148');
    fbq('track', 'PageView');
  }
})();
