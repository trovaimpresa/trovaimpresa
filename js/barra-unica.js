/* js/barra-unica.js — 10 ott 2026
   Barra in alto UGUALE su tutte le pagine (come la home): riga 1 logo + bottone Accedi,
   linea blu scuro, riga 2 gli stessi link. Solo computer (>=1100px): il telefono non cambia.
   Non tocca home, gestionale e forum (hanno gia' la loro barra uguale). Tutto in try/catch. */
(function () {
  try {
    var SUBITO = !!(document.currentScript && document.currentScript.hasAttribute('data-subito'));
    if (window.__barraUnica) return;
    window.__barraUnica = 1;
    var LINKS = [
      ['/forum', 'Forum'], ['/gestionale', 'Gestionale'], ['/sito-web', 'Sito web'], ['/bandi', 'Bandi e fondi'],
      ['/blog', 'Guide e costi'], ['/capitolato', 'Capitolato'], ['/lavoro-edilizia', 'Lavoro Edilizia'],
      ['/prezzi', 'Prezzi'], ['/pubblicita', 'Pubblicità']
    ];

    /* la voce accesa del menu: le pagine di offerte, candidati e subappalti stanno sotto «Lavoro Edilizia» */
    function voceAccesa(p) {
      return /^\/(offerte-lavoro|offerta-|offerte-registrazione|candidature-lavoro|registrazione-candidato|subappalto|trova-cantieri)/.test(p) ? '/lavoro-edilizia' : p;
    }

    /* ---------- TELEFONO (<1100px): barra uguale su tutte le pagine ---------- */

    var SERVIZIO = /^\/(attiva-profilo|cancella-iscrizione|conferma|conferma-recensione|conferma-richiesta|elimina-profilo|galleria-video|grazie-sondaggio|grazie|iscriviti|modifica-profilo|niente-email|scelte|guida-codice-sdi)$/;
    function paginaServizio(path) {
      if (!SERVIZIO.test(path)) return null;
      var fc = document.body.firstElementChild;
      while (fc && /^(SCRIPT|STYLE|LINK|NOSCRIPT)$/.test(fc.tagName)) fc = fc.nextElementSibling;
      if (fc && (/^(NAV|HEADER)$/.test(fc.tagName) || /(^|\s)(top|testa|logobar|barra)(\s|$)/.test(fc.className || ''))) return fc;
      var d = document.createElement('div');
      document.body.insertBefore(d, document.body.firstChild);
      d.setAttribute('data-tb-nuovo', '1');
      return d;
    }
    function pienaLarghezza(bar) {
      setTimeout(function () { try { var r = bar.getBoundingClientRect(); if (r.left > 1 || r.width < document.documentElement.clientWidth - 4) { bar.style.setProperty('margin-left', (-r.left) + 'px', 'important'); bar.style.setProperty('width', document.documentElement.clientWidth + 'px', 'important'); bar.style.setProperty('max-width', 'none', 'important'); } } catch (e) {} }, 50);
    }

    var CSSM = '' +
      '.tbm{width:100%;align-self:stretch;flex:0 0 auto;position:sticky;top:0;z-index:99990;background:#fff;font-family:"DM Sans",sans-serif;box-shadow:0 2px 8px rgba(10,42,77,.12)}' +
      '.tbm *{box-sizing:border-box}' +
      '.tbm-top{display:flex;align-items:center;justify-content:space-between;padding:8px 14px;border-bottom:3px solid #0a2a4d;background:#fff}' +
      '.tbm-logo{display:block;line-height:0}.tbm-logo img{display:block;width:150px;height:auto}' +
      '.tbm-mn{font:800 18px/1.2 "DM Sans",sans-serif;color:#0a2a4d;background:#fff;border:2px solid #0a2a4d;border-radius:12px;padding:9px 16px;cursor:pointer}' +
      '.tbm-panel{display:none;max-height:calc(100vh - 70px);overflow:auto;padding:6px 14px 18px;background:#fff}' +
      '.tbm.open .tbm-panel{display:block}' +
      '.tbm-panel a.tbm-btn{display:block;text-align:center;margin:10px 0;padding:13px;border:2px solid #0a2a4d;border-radius:12px;background:#fff;color:#0a2a4d;font:800 19px/1.3 "DM Sans",sans-serif;text-decoration:none}' +
      '.tbm-panel a.tbm-l{display:block;padding:13px 4px;border-bottom:1px solid #dde4ee;color:#0a2a4d;font:800 19px/1.3 "DM Sans",sans-serif;text-decoration:none}' +
      '.tbm-panel a.tbm-l.on{border-left:4px solid #ff8800;padding-left:10px}' +
      /* telefoni piccoli (320 e 360 px): logo, Facebook, Instagram e «Menu» stanno in una riga */
      '@media(max-width:374px){.tbm-top{padding:8px 10px}.tbm-logo{flex:0 0 auto}.tbm-logo img{width:112px}.tbm-mn{font-size:16px;padding:9px 9px;white-space:nowrap}html body .tbm-top #ti-soc-riga{margin:0 8px 0 auto;gap:6px}html body .tbm-top #ti-soc-riga a,html body .tbm-top #ti-soc-riga svg{width:30px !important;height:30px !important}}' +
      '';
    var CSSM_PAGINA = '' +
      /* logo bianco centrato nella parte blu, senza riquadro bianco */
      'html body .hb-logo-centro,html body .hg-logo-centro,html body .fs-logo-centro{display:block !important;width:240px !important;max-width:80% !important;height:auto !important;margin:0 auto 16px !important}' +
      'html body:has(.hb-logo-centro) .hero-logo,html body:has(.hg-logo-centro) .hero-logo,html body .fs-card{display:none !important}' +
      'html body .feature-icon{background:#e7eef8 !important}html body .feature-icon svg{stroke:#0a2a4d !important}';

    function telefono() {
      if (document.querySelector('.tbm')) return;
      var forum = document.querySelector('.fs-nav');
      var el = forum || pagina();
      if (!el) el = paginaServizio(location.pathname.replace(/\.html$/, ''));
      if (!el) { var fc = document.body.firstElementChild; if (fc && /(^|\s)(logo|logobar|barra)(\s|$)/.test(fc.className || '')) el = fc; }
      if (!el) return;
      var path = location.pathname.replace(/\.html$/, '');
      /* 28 nov 2026: anche la pagina di accesso aperta dal gestionale (login-impresa?redirect=gestionale,
         la usa l'app iPhone «Gestionale Edilizia») mostra il logo del gestionale. */
      var accessoGest = /^\/login-impresa/.test(path) && /[?&]redirect=gestionale(&|$)/.test(location.search);
      var logo = (/^\/gestionale/.test(path) || accessoGest) ? '/img/trovaimpresa-gestionale-logo.svg' : (/^\/forum/.test(path) ? '/img/trovaimpresa-forum-edilizia-logo.svg' : (/^\/lavoro-edilizia/.test(path) ? '/img/trovaimpresa-lavoro-edilizia-logo.svg' : (/^\/sito-web/.test(path) ? '/img/sito-web/trovaimpresa-sito-web-logo.svg' : '/img/trovaimpresa-logo.svg')));
      var home = /^\/gestionale/.test(path) ? '/gestionale' : (/^\/forum/.test(path) ? '/forum' : (/^\/lavoro-edilizia/.test(path) ? '/lavoro-edilizia' : (/^\/sito-web/.test(path) ? '/sito-web' : '/')));
      var altraCasa = home !== '/' || accessoGest;
      var h = '<div class="tbm-top"><a class="tbm-logo" href="' + home + '"><img src="' + logo + '" alt="TrovaImpresa"></a><button type="button" class="tbm-mn" aria-expanded="false">&#9776; Menu</button></div><div class="tbm-panel">' +
        /* 24 dic 2026 (Alex): nel sito la voce porta al pannello; «Accedi al sito» resta solo dove si e' in un'altra casa */
        (altraCasa ? '<a class="tbm-btn" href="/">Accedi al sito TrovaImpresa</a>' : '<a class="tbm-btn" href="/login-impresa">Accedi al tuo pannello</a>') +
        '<a class="tbm-btn" href="' + (/^\/gestionale/.test(path) ? '/login-impresa?redirect=gestionale' : '/gestionale') + '">Accedi al gestionale</a>' +
        '<a class="tbm-btn" href="' + (/^\/sito-web/.test(path) ? '/login-impresa' : '/sito-web') + '">Accedi al sito web</a>' +
        '<a class="tbm-btn" href="' + (/^\/forum/.test(path) ? '/login-impresa?redirect=forum' : '/forum') + '">Accedi al forum</a>' +
        /* 25 ott 2026: anche Lavoro Edilizia, tranne quando ci sei gia' dentro */
        (/^\/lavoro-edilizia/.test(path) ? '' : '<a class="tbm-btn" href="/lavoro-edilizia">Accedi a Lavoro Edilizia</a>');
      LINKS.forEach(function (l) { h += '<a class="tbm-l' + (voceAccesa(path) === l[0] ? ' on' : '') + '" href="' + l[0] + '">' + l[1] + '</a>'; });
      var pren = document.querySelector('#nav-prenota');
      if (pren) h = h.replace('<div class="tbm-panel">', '<div class="tbm-panel"><a class="tbm-btn tbm-pren" href="#">' + (pren.textContent || 'Prenota').trim() + '</a>');
      h += '</div>';
      var st = document.createElement('style');
      /* 23 dic 2026: la barra .tbm ha la sua forma a QUALSIASI larghezza, se no allargando la finestra il logo diventa gigante */
      st.textContent = CSSM + '@media(max-width:1099px){' + CSSM_PAGINA +
        (forum ? '.fs-nav .fs-logo,.fs-nav .fs-links{display:none !important}' : '') + '}';
      document.head.appendChild(st);
      var bar = document.createElement('div');
      bar.className = 'tbm';
      bar.innerHTML = h;
      var nuovoT = !!el.getAttribute('data-tb-nuovo');
      if (!forum) { if (el.getAttribute('data-tb-nuovo')) el.remove(); else el.style.setProperty('display', 'none', 'important'); }
      document.body.insertBefore(bar, document.body.firstChild);
      if (nuovoT) { bar.style.cssText += ';position:absolute !important;left:0;top:0;width:100% !important;margin:0 !important'; document.body.style.setProperty('padding-top', (bar.offsetHeight + (parseFloat(getComputedStyle(document.body).paddingTop) || 0)) + 'px', 'important'); }
      setTimeout(function () { try { var r = bar.getBoundingClientRect(); if (r.left > 1 || r.width < document.documentElement.clientWidth - 4) { bar.style.setProperty('margin-left', (-r.left) + 'px', 'important'); bar.style.setProperty('width', document.documentElement.clientWidth + 'px', 'important'); bar.style.setProperty('max-width', 'none', 'important'); } } catch (e) {} }, 50);
      var pb = bar.querySelector('.tbm-pren');
      if (pb) pb.addEventListener('click', function (e) { e.preventDefault(); bar.classList.remove('open'); pren.click(); });
      bar.querySelector('.tbm-mn').addEventListener('click', function () {
        var o = bar.classList.toggle('open');
        /* il logo del Gestionale e del Sito web e' piu' alto: il menu finiva sotto lo schermo di 41 px */
        if (o) bar.querySelector('.tbm-panel').style.maxHeight = 'calc(100dvh - ' + bar.querySelector('.tbm-top').offsetHeight + 'px)';
        this.setAttribute('aria-expanded', o ? 'true' : 'false');
        this.innerHTML = o ? '&#10005; Chiudi' : '&#9776; Menu';
      });
    }

    /* 23 dic 2026 — se la finestra passa da stretta a larga (o al contrario) la pagina si ricarica da sola,
       cosi' prende la barra giusta. NON si ricarica se hai gia' scritto qualcosa, se stai stampando,
       se guardi un video a tutto schermo e nelle pagine di conferma (i loro link valgono una volta). */
    (function () {
      if (!window.matchMedia) return;
      var mq = window.matchMedia('(min-width:1100px)'), inizio = mq.matches, scritto = false, stampa = false, t;
      document.addEventListener('input', function () { scritto = true; }, true);
      window.addEventListener('beforeprint', function () { stampa = true; });
      window.addEventListener('afterprint', function () { stampa = false; });
      function cambio() {
        clearTimeout(t);
        t = setTimeout(function () {
          if (mq.matches === inizio || scritto || stampa || document.fullscreenElement || location.hash.indexOf('token') > -1) return;
          if (SERVIZIO.test(location.pathname.replace(/\.html$/, ''))) return;
          /* mai dentro gestionale, app operai, pannelli e admin: li' si perderebbe il lavoro aperto */
          if (/^\/(gestionale-(app|operatore|noleggio)|pannello-|admin|crea-profilo)/.test(location.pathname)) return;
          if (!document.querySelector('.tbm,.tb-bar,#ti-acc-riga')) return; /* qui la barra non c'e': niente da rifare */
          location.reload();
        }, 300);
      }
      if (mq.addEventListener) mq.addEventListener('change', cambio); else mq.addListener(cambio);
    })();

    /* 26 dic 2026: si guarda lo schermo vero (matchMedia), non innerWidth: se la pagina esce di lato innerWidth
       cresce e un tablet da 768 px prendeva la barra del computer */
    if (window.matchMedia ? window.matchMedia('(max-width:1099px)').matches : window.innerWidth < 1100) {
      /* 18 dic 2026 (CLS): la home la chiama subito dopo la <nav> con data-subito, cosi' la barra
         c'e' gia' al primo disegno e non spinge giu' la pagina dopo (PageSpeed: salto 0,19) */
      if (SUBITO && document.querySelector('nav.navbar')) telefono();
      else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', telefono);
      else telefono();
      socialPronta();
      return;
    }

    var CSS = '' +
      '.tb-bar{display:block !important;position:static !important;float:none !important;width:auto !important;max-width:none !important;height:auto !important;min-height:0 !important;margin:0 !important;padding:10px 40px 0 !important;background:#fff !important;border:0 !important;box-shadow:none !important;text-align:left !important;font-family:"DM Sans",sans-serif !important}' +
      '.tb-bar.tb-abs{position:absolute !important;left:0 !important;top:0 !important;width:100% !important;box-sizing:border-box !important}' +
      '.tb-bar .tb-top{display:flex;align-items:center;gap:22px}' +
      '.tb-bar .tb-logo{display:block;width:268px;flex:0 0 268px;margin:0;padding:0}' +
      '.tb-bar .tb-logo img{display:block;width:268px;height:auto;max-width:none;margin:0}' +
      '.tb-bar a.tb-btn{display:inline-block;margin:0;font-size:21px;font-weight:800;line-height:1.35;padding:13px 26px;border-radius:12px;border:2px solid #0a2a4d;background:#fff;color:#0a2a4d;text-decoration:none;white-space:nowrap;font-family:inherit}' +
      '.tb-bar a.tb-btn:hover{background:#0a2a4d;color:#fff}' +
      '.tb-bar .tb-links{display:flex;justify-content:space-between;border-top:3px solid #0a2a4d;margin-top:4px}' +
      '.tb-bar .tb-links a{display:block;margin:0;padding:10px 4px;font-size:clamp(16px,1.05vw,21px);font-weight:800;line-height:1.35;color:#0a2a4d;background:none;border:0;border-radius:0;border-bottom:4px solid transparent;text-decoration:none;white-space:nowrap;font-family:inherit}' +
      '.tb-bar .tb-links a:hover,.tb-bar .tb-links a.on{border-bottom-color:#ff8800}';

    function pagina() {
      var b = document.querySelector('nav.navbar');
      if (b) return b;
      var cand = document.querySelectorAll('header, nav'), i, e;
      for (i = 0; i < cand.length; i++) {
        e = cand[i];
        if (e.closest('main,article,footer,section') ) continue;
        if (e.querySelector('a[href="/"] img, a[href="/"] svg, a[href="/index.html"] img, img[src*="logo"], .logo, .nav-logo, .ti-accedi')) return e;
      }
      return null;
    }

    /* Pagine senza una vera barra (login, registrazioni, landing «per-...», convenzioni): la prima fascia in alto diventa la barra uguale */
    function extra() {
      var f = document.body && document.body.firstElementChild;
      if (!f) return null;
      if (f.matches('.top,.logobar,.barra')) return f;
      if (f.tagName === 'HEADER' && f.querySelector('a[href="/"]')) return f;
      if (f.matches('.logo') && /login-/.test(location.pathname)) {
        var d = document.createElement('div');
        f.parentNode.replaceChild(d, f);
        d.setAttribute('data-abs', '1');
        return d;
      }
      return null;
    }

    function costruisci() {
      if (document.querySelector('.tb-bar,.nav-std,#nav-links,.fs-nav')) return;
      var path = location.pathname.replace(/\.html$/, '');
      var el = pagina() || extra() || paginaServizio(path);
      if (!el) return;
      if (el.getAttribute('data-tb-nuovo')) el.setAttribute('data-abs', '1');
      var accessoGestPc = /^\/login-impresa/.test(path) && /[?&]redirect=gestionale(&|$)/.test(location.search);
      var h = '<div class="tb-top"><a class="tb-logo" href="/"><img src="' + (accessoGestPc ? '/img/trovaimpresa-gestionale-logo.svg' : '/img/trovaimpresa-logo.svg') + '" alt="TrovaImpresa"></a>' +
        '<a class="tb-btn" href="/login-impresa">Accedi al tuo pannello</a><a class="tb-btn" href="/gestionale">Accedi al gestionale</a><a class="tb-btn" href="/sito-web">Accedi al sito web</a><a class="tb-btn" href="/forum">Accedi al forum</a><a class="tb-btn" href="/lavoro-edilizia">Accedi a Lavoro Edilizia</a></div><div class="tb-links">';
      LINKS.forEach(function (l) {
        h += '<a href="' + l[0] + '"' + (voceAccesa(path) === l[0] ? ' class="on"' : '') + '>' + l[1] + '</a>';
      });
      h += '</div>';
      var st = document.createElement('style');
      st.textContent = '@media(max-width:1099px){.tb-bar .tb-logo img{display:block;width:150px;height:auto}}' +
        '@media(min-width:1100px){' + CSS + '}' +
        /* 6 dic 2026: 5 pulsanti (c'e' anche «Accedi al sito web»): sui portatili si stringono, non escono dallo schermo */
        '@media(min-width:1100px) and (max-width:1800px){.tb-bar .tb-top{gap:clamp(6px,.7vw,22px)}.tb-bar .tb-logo,.tb-bar .tb-logo img{width:clamp(150px,13vw,268px);flex-basis:clamp(150px,13vw,268px)}.tb-bar a.tb-btn{font-size:clamp(12px,1.05vw,21px);padding:10px clamp(7px,.75vw,26px)}}';
      document.head.appendChild(st);
      el.className = 'tb-bar';
      var nuovo = el.getAttribute('data-tb-nuovo'); if (el.getAttribute('data-abs')) { el.className = 'tb-bar tb-abs'; if (!nuovo) document.body.style.paddingTop = '230px'; }
      el.removeAttribute('style');
      var bs = getComputedStyle(document.body), pl = parseFloat(bs.paddingLeft) || 0, pt = parseFloat(bs.paddingTop) || 0;
      if (pl > 0 && !el.getAttribute('data-abs')) el.style.setProperty('margin', '-' + pt + 'px -' + pl + 'px 0', 'important');
      var pre = document.getElementById('nav-prenota'); /* Pubblicita': il bottone «Prenota uno spazio» ha una sua funzione, lo sposto nella barra nuova senza toccarlo */
      el.innerHTML = h;
      if (nuovo) { document.body.style.setProperty('padding-top', (el.offsetHeight + (parseFloat(getComputedStyle(document.body).paddingTop) || 0)) + 'px', 'important'); }
      if (pre) { pre.className = 'tb-btn'; pre.removeAttribute('style'); el.querySelector('.tb-top').appendChild(pre); }
    }

    /* 20 dic 2026 — UNA RIGA SOLA SUL COMPUTER (deciso con Alex, come la home): niente striscia
       bianca con logo + 5 «Accedi al …». Logo, menu e un solo «Accedi ▾» stanno nella stessa riga;
       «Accedi ▾» apre l'elenco con gli stessi 5 link. Vale per: la barra fatta qui (.tb-bar), le
       pagine con la barra «nav-std» (Gestionale, Capitolato, Sito web…) e Forum / Lavoro Edilizia
       (.fs-nav). La home ha la sua (index.html, «riga-unica-dic20»). Il telefono non cambia. */
    var CSSR = '@media(min-width:1100px){' +
      'html body .navbar:has(.nav-std){flex-wrap:nowrap !important;padding:10px 40px !important;column-gap:clamp(8px,1vw,22px) !important;border-bottom:3px solid #0a2a4d}' +
      'html body .navbar:has(.nav-std)::after{display:none !important}' +
      'html body .navbar:has(.nav-std) .logo{width:clamp(170px,12vw,230px) !important;flex:0 0 clamp(170px,12vw,230px) !important}' +
      'html body .navbar:has(.nav-std) .logo img{width:100% !important}' +
      'html body .navbar .menu a.btn-accedi{display:none !important}' +
      'html body .navbar .menu a.nav-std{font-size:clamp(15px,.98vw,19px) !important}' +
      'html body .fs-nav .in{flex-wrap:nowrap !important;padding:10px 40px !important;border-bottom:3px solid #0a2a4d}' +
      'html body .fs-nav .in::after{display:none !important}' +
      'html body .fs-logo{width:clamp(170px,12vw,230px) !important;flex:0 0 clamp(170px,12vw,230px) !important}html body .fs-logo img{width:100% !important}' +
      'html body .fs-links a.acc{display:none !important}' +
      'html body .fs-links a:not(.acc):not(.isc){font-size:clamp(15px,.98vw,19px) !important}' +
      'html body .fs-cerca{order:7 !important;margin-left:8px !important;flex:0 1 200px !important;min-width:0 !important}' +
      'html body .fs-links a:not(.acc):not(.isc){padding-left:2px !important;padding-right:2px !important}' +
      'html body .tb-bar{display:flex !important;align-items:center;column-gap:clamp(8px,1vw,22px);padding:10px 40px !important;border-bottom:3px solid #0a2a4d !important}' +
      'html body .tb-bar .tb-top{display:contents}' +
      'html body .tb-bar .tb-logo{order:1;width:clamp(170px,12vw,230px);flex:0 0 clamp(170px,12vw,230px)}html body .tb-bar .tb-logo img{width:100%}' +
      'html body .tb-bar a.tb-btn:not(#nav-prenota){display:none !important}' +
      'html body .tb-bar #nav-prenota{order:3}' +
      'html body .tb-bar .tb-links{order:2;flex:1 1 auto;border-top:0;margin-top:0}' +
      'html body .tb-bar .tb-links a{font-size:clamp(15px,.98vw,19px)}' +
      'html body a#ti-acc-riga{order:9 !important;flex:0 0 auto !important;display:inline-flex !important;align-items:center;gap:8px;margin:0 0 0 8px !important;padding:11px 22px !important;border:2px solid #0a2a4d !important;border-radius:12px !important;background:#fff !important;color:#0a2a4d !important;font:800 19px/1.3 "DM Sans",sans-serif !important;text-decoration:none !important;white-space:nowrap !important;cursor:pointer;text-align:left !important}' +
      'html body a#ti-acc-riga:hover{background:#0a2a4d !important;color:#fff !important}.ti-acc-riga svg{width:17px;height:17px;flex:0 0 auto}' +
      '}' +
      'html body #ti-acc-box{position:absolute !important;z-index:999999;min-width:330px;background:#fff;border:2px solid #0a2a4d;border-radius:12px;box-shadow:0 12px 30px rgba(10,42,77,.22);padding:8px;display:flex;flex-direction:column}' +
      'html body #ti-acc-box[hidden]{display:none !important}' +
      'html body #ti-acc-box a{display:block !important;order:0 !important;margin:0 !important;padding:13px 16px !important;border:0 !important;border-radius:8px !important;background:#fff !important;color:#0a2a4d !important;font:800 19px/1.3 "DM Sans",sans-serif !important;text-align:left !important;text-decoration:none !important;white-space:nowrap !important}' +
      'html body #ti-acc-box a:hover,html body #ti-acc-box a:focus{background:#eaf2ff !important}';
    function rigaUnica() {
      try {
        if (document.getElementById('riga-unica-dic20') || document.querySelector('.ti-acc-riga')) return;
        if (!window.matchMedia('(min-width:1100px)').matches) return;
        var barra = document.querySelector('.tb-bar') || document.querySelector('.navbar:has(.nav-std)') || document.querySelector('.fs-nav .in');
        if (!barra) return;
        var tutti = [].slice.call(barra.querySelectorAll('a')).filter(function (a) { return /^\s*Accedi\b/.test(a.textContent) && a.id !== 'nav-prenota'; });
        if (tutti.length < 3) return;
        var st = document.createElement('style'); st.id = 'riga-unica-css'; st.textContent = CSSR; document.head.appendChild(st);
        var box = document.createElement('div'); box.className = 'ti-acc-box'; box.id = 'ti-acc-box'; box.hidden = true; box.setAttribute('role', 'menu');
        tutti.forEach(function (a) {
          var n = document.createElement('a'); n.href = a.getAttribute('href'); n.setAttribute('role', 'menuitem');
          n.textContent = a.textContent.replace(/\s+/g, ' ').trim().replace(/^Accedi al gestionale\s*Accedi$/, 'Accedi al gestionale');
          box.appendChild(n);
        });
        var trig = document.createElement('a'); trig.href = '/login-impresa'; trig.className = 'ti-acc-riga'; trig.id = 'ti-acc-riga';
        trig.setAttribute('role', 'button'); trig.setAttribute('aria-haspopup', 'true'); trig.setAttribute('aria-expanded', 'false');
        trig.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>Accedi <span aria-hidden="true" style="font-size:.8em">&#9662;</span>';
        var casa = barra.classList.contains('tb-bar') ? barra : tutti[0].parentNode;
        casa.appendChild(trig); casa.appendChild(box);
        function chiudi() { box.hidden = true; trig.setAttribute('aria-expanded', 'false'); }
        function apri() {
          /* l'elenco sta accanto al bottone (stesso genitore): cosi' anche sulle pagine «ingrandite»
             (zoom) si apre proprio sotto, allineato a destra */
          box.hidden = false;
          box.style.left = Math.max(8, trig.offsetLeft + trig.offsetWidth - box.offsetWidth) + 'px';
          box.style.top = (trig.offsetTop + trig.offsetHeight + 8) + 'px';
          trig.setAttribute('aria-expanded', 'true');
        }
        trig.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (box.hidden) apri(); else chiudi(); });
        document.addEventListener('click', function (e) { if (!box.contains(e.target)) chiudi(); });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape') chiudi(); });
        window.addEventListener('scroll', chiudi, { passive: true });
        window.addEventListener('resize', chiudi);
      } catch (e) {}
    }

    /* 20 dic 2026 — via la striscia bianca «Seguici»: Facebook e Instagram vanno nella barra in alto
       (computer: accanto ad «Accedi ▾»; telefono: accanto a «Menu»). Se non c'e' dove metterle,
       la striscia resta com'e'. La home ha le sue (index.html, accanto alle app). */
    function socialInRiga() {
      try {
        var striscia = document.querySelector('.soc-sotto.soc-su');
        if (!striscia || document.getElementById('ti-soc-riga') || document.getElementById('riga-unica-dic20')) return;
        var link = [].slice.call(striscia.querySelectorAll('a[href*="facebook.com"],a[href*="instagram.com"]'));
        if (!link.length) return;
        var pc = window.matchMedia('(min-width:1100px)').matches;
        var dopo = pc ? document.getElementById('ti-acc-riga') : document.querySelector('.tbm-top .tbm-mn');
        if (!dopo) return;
        var sp = document.createElement('span'); sp.id = 'ti-soc-riga';
        link.forEach(function (l) { var c = l.cloneNode(true); [].forEach.call(c.querySelectorAll('[id]'), function (x) { x.id += '-r'; }); c.innerHTML = c.innerHTML.replace(/url\(#([^)]+)\)/g, 'url(#$1-r)'); sp.appendChild(c); });
        dopo.parentNode.insertBefore(sp, dopo);
        var st = document.createElement('style');
        st.textContent = 'html body .soc-sotto.soc-su{display:none !important}' +
          'html body #ti-soc-riga{order:8;flex:0 0 auto;display:inline-flex;align-items:center;gap:10px;margin-left:12px}' +
          'html body #ti-soc-riga a{display:block !important;width:38px !important;height:38px !important;line-height:0;padding:0 !important;margin:0 !important;border:0 !important;background:none !important;flex:0 0 auto !important}' +
          'html body #ti-soc-riga a:hover{transform:scale(1.08)}html body #ti-soc-riga svg{width:38px;height:38px;display:block}' +
          '@media(min-width:1100px) and (max-width:1700px){html body #ti-soc-riga{gap:6px;margin-left:6px}html body #ti-soc-riga a,html body #ti-soc-riga svg{width:30px !important;height:30px !important}html body a#ti-acc-riga{padding:9px 14px !important;font-size:17px !important}html body .tb-bar #nav-prenota{padding:9px 12px !important;font-size:15px !important}}' +
          '@media(max-width:1099px){html body #ti-soc-riga{order:0;margin:0 10px 0 auto;gap:8px}html body #ti-soc-riga a,html body #ti-soc-riga svg{width:34px !important;height:34px !important}}';
        document.head.appendChild(st);
      } catch (e) {}
    }
    function socialPronta() { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', socialInRiga); else socialInRiga(); }

    /* 18 dic 2026 (CLS computer): le guide la chiamano subito dopo la <nav class="navbar"> con
       data-subito: la barra larga c'e' gia' al primo disegno (salto 0,056 -> 0). Non sulla home. */
    if (SUBITO && document.querySelector('nav.navbar') && !/^\/(index(\.html)?)?$/.test(location.pathname)) { costruisci(); rigaUnica(); }
    else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { costruisci(); rigaUnica(); });
    else { costruisci(); rigaUnica(); }
    socialPronta();
  } catch (e) {}
})();
