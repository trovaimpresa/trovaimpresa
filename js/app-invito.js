/* 30 nov 2026 — dentro le app iPhone lo zoom .88 (messo il 28 nov) allargava la pagina
   oltre lo schermo: l'accesso e le altre pagine scorrevano a destra e sinistra, come era
   successo ieri nel gestionale. Adesso niente zoom e niente scorrimento laterale.
   Da Safari e dal computer il sito resta com'e'. */
try { if (/TrovaImpresaApp/i.test(navigator.userAgent)) { var _st = document.createElement('style'); _st.textContent = 'html{zoom:1!important}html,body{overflow-x:hidden!important;max-width:100vw;overscroll-behavior-x:none}'; document.head.appendChild(_st); } } catch (e) {}
/* 15 nov 2026 — L'INVITO A METTERE L'APP SUL TELEFONO
   Una striscia in basso, SOLO sul telefono:
   - sul sito: «Metti TrovaImpresa sul telefono» (icona con la i)
   - nel gestionale e nelle sue pagine: «Metti il Gestionale sul telefono» (icona coi petali)
   Non compare: sul computer, dentro l'app gia' installata, a chi l'ha chiusa
   con la X (non torna piu'), dentro i browser di Facebook/Instagram/WhatsApp
   (li' non si puo' installare niente).
   Aspetta che il banner dei cookie sia chiuso, per non coprirlo.
   iPhone: «Come si fa» apre i 3 passaggi (Condividi -> Aggiungi alla Home).
   Android (Chrome): «Installa» fa comparire la finestra di installazione vera.
   Per vederla sul computer, per prova: aggiungere ?prova-app=1 all'indirizzo. */
(function () {
  var prova = /[?&]prova-app=1/.test(location.search);
  // Gestionale o sito? Lo decide l'app che la pagina fa installare (il manifest):
  // cosi' le pagine che presentano il Gestionale invitano al Gestionale.
  var gest = !!document.querySelector('link[rel=manifest][href="/manifest.json"],link[rel=manifest][href="/manifest-noleggio.json"]');
  var CHIAVE = gest ? 'ti-app-invito-gestionale' : 'ti-app-invito-sito';
  var ua = navigator.userAgent || '';
  var iphone = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var android = /Android/.test(ua);
  var dentroSocial = /FBAN|FBAV|FB_IAB|Instagram|Line\/|WhatsApp/i.test(ua);
  var installata = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  /* 11 dic 2026 — ora le app vere sono sull'App Store: su iPhone l'invito non fa piu'
     «aggiungi alla Home» ma porta all'App Store (ok di Alessio sull'anteprima).
     Chiave nuova: chi aveva chiuso il vecchio invito vede una volta il nuovo.
     Su Android resta il vecchio invito finche' le app non sono su Google Play. */
  var dentroApp = /TrovaImpresaApp/i.test(ua);
  var appStore = iphone || prova;
  if (appStore) CHIAVE = CHIAVE.replace('ti-app-invito', 'ti-appstore-invito');
  var linkStore = gest ? 'https://apps.apple.com/it/app/gestionale-edilizia/id6840325608'
                       : 'https://apps.apple.com/it/app/trovaimpresa-italia/id6839027320';
  var nomeApp = gest ? 'Gestionale Edilizia' : 'TrovaImpresa Italia';
  var mela = '<svg width="22" height="22" viewBox="0 0 24 24" fill="#fff" aria-hidden="true" style="vertical-align:-4px;margin-right:8px"><path d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.8 1.2 1.8 2.6 3.1 2.5 1.3-.1 1.7-.8 3.2-.8s1.9.8 3.2.8c1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8-.1 0-2.5-1-2.5-4.2zM13.9 5c.7-.8 1.1-1.9 1-3-1 0-2.2.7-2.9 1.5-.6.7-1.2 1.8-1 2.9 1.1.1 2.2-.6 2.9-1.4z"/></svg>';
  var chiusa = false;
  try { chiusa = localStorage.getItem(CHIAVE) === '1'; } catch (e) {}

  if (!prova && (dentroApp || installata || chiusa || dentroSocial || !(iphone || android))) return;

  var nome = gest ? 'il Gestionale' : 'TrovaImpresa';
  var icona = gest ? '/img/app/gestionale-192.png' : '/img/app/trovaimpresa-192.png';
  var promptAndroid = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); promptAndroid = e; });

  var css = ''
    + '#ti-app-invito{position:fixed;left:10px;right:10px;bottom:10px;z-index:2147483000;background:#0a2a4d;'
    + 'background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px);'
    + 'background-size:40px 40px;color:#fff;border-radius:18px;padding:14px;border:2px solid #ff8800;box-shadow:0 8px 28px rgba(0,0,0,.45);'
    + 'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;max-width:520px;margin:0 auto;box-sizing:border-box}'
    /* 16 nov 2026 — con un modulo aperto l'invito copriva «Annulla» e «Salva»
       (computo, e le schede del Noleggio a 360 px): finche' c'e' una finestra
       aperta l'invito si fa da parte, e torna quando la chiudi. */
    + 'body:has(.overlay.open) #ti-app-invito,body:has(.tif-ov) #ti-app-invito{display:none}'
    /* 11 dic 2026 (prova di Emilia): a 375 px copriva la chat di Emilia nei pannelli e nel gestionale */
    + 'body:has(#sec-supporto.active) #ti-app-invito,body:has(section#chat.active) #ti-app-invito{display:none}'
    /* 15 dic 2026: nel Forum a 375 px copriva «Città» della richiesta. Con la
       richiesta aperta, o mentre si scrive in una casella qualsiasi, si fa da parte. */
    + 'body:has(#f-comp.aperto) #ti-app-invito,body:has(input:focus,textarea:focus,select:focus) #ti-app-invito{display:none}'
    + '#ti-app-invito .r{display:flex;align-items:center;gap:12px}'
    + '#ti-app-invito img.ic{width:56px;height:56px;border-radius:13px;flex:none;border:1px solid rgba(255,255,255,.25)}'
    + '#ti-app-invito .t{flex:1;min-width:0}'
    + '#ti-app-invito .t b{display:block;font-size:19px;line-height:1.25}'
    + '#ti-app-invito .t span{display:block;font-size:16px;opacity:.85;margin-top:3px}'
    + '#ti-app-invito .x{background:none;border:0;color:#fff;font-size:32px;line-height:1;padding:0 4px;min-width:50px;min-height:50px!important;opacity:.85;flex:none;align-self:flex-start}'
    + '#ti-app-invito .bt{display:block;width:100%;margin-top:12px;background:#ff8800;color:#fff;border:0;border-radius:12px;font-size:18px;font-weight:700;padding:13px;min-height:50px!important}'
    + '#ti-app-invito ol{margin:14px 0 0;padding:0 0 0 24px;font-size:17px;line-height:1.5}'
    + '#ti-app-invito ol li{margin:6px 0}'
    + '#ti-app-invito ol svg{vertical-align:-4px;margin:0 2px}';

  var condividi = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m8 7 4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';

  function mostra() {
    if (document.getElementById('ti-app-invito')) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var d = document.createElement('div');
    d.id = 'ti-app-invito';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-label', 'Metti ' + nome + ' sul telefono');
    if (appStore) {
      d.setAttribute('aria-label', 'Scarica l\'app ' + nomeApp);
      d.innerHTML = '<div class="r"><img class="ic" src="' + icona + '" alt="">'
        + '<div class="t"><b>Scarica l\'app ' + nomeApp + '</b><span>Gratis per iPhone</span></div>'
        + '<button class="x" type="button" aria-label="Chiudi">&times;</button></div>'
        + '<a class="bt" href="' + linkStore + '" style="text-align:center;text-decoration:none;box-sizing:border-box">' + mela + 'Scarica dall\'App Store</a>';
    } else
    d.innerHTML = '<div class="r"><img class="ic" src="' + icona + '" alt="">'
      + '<div class="t"><b>Metti ' + nome + ' sul telefono</b><span>Si apre come un\'app, con un tocco</span></div>'
      + '<button class="x" type="button" aria-label="Chiudi">&times;</button></div>'
      + '<button class="bt" type="button">' + (android && !iphone && !prova ? 'Installa' : 'Come si fa') + '</button>';
    document.body.appendChild(d);
    // 11 dic 2026: spazio in fondo alla pagina, cosi' l'invito non copre piu' l'ultima riga
    // (es. «Torna a TrovaImpresa» nella pagina d'accesso del gestionale)
    var pbPrima = document.body.style.paddingBottom;
    var pbBase = parseFloat(getComputedStyle(document.body).paddingBottom) || 0;
    document.body.style.paddingBottom = (pbBase + d.offsetHeight + 20) + 'px';
    function via() { document.body.style.paddingBottom = pbPrima; d.remove(); }

    d.querySelector('.x').onclick = function () {
      try { localStorage.setItem(CHIAVE, '1'); } catch (e) {}
      via();
    };
    if (appStore) return;
    d.querySelector('.bt').onclick = function () {
      var bt = this;
      if (promptAndroid) {
        promptAndroid.prompt();
        promptAndroid.userChoice.then(function (r) { if (r && r.outcome === 'accepted') via(); });
        return;
      }
      if (d.querySelector('ol')) { via(); return; }
      var ol = document.createElement('ol');
      ol.innerHTML = (iphone || prova)
        ? '<li>Tocca <b>Condividi</b> ' + condividi + ' nella barra di Safari</li>'
          + '<li>Tocca <b>«Aggiungi alla schermata Home»</b></li>'
          + '<li>Tocca <b>«Aggiungi»</b> in alto a destra</li>'
        : '<li>Tocca i <b>tre puntini</b> in alto a destra</li>'
          + '<li>Tocca <b>«Installa app»</b> o <b>«Aggiungi a schermata Home»</b></li>';
      d.insertBefore(ol, bt);
      bt.textContent = 'Ho capito';
    };
  }

  // Aspetta che il banner dei cookie sia chiuso, poi un attimo ancora.
  var giri = 0;
  function quando() {
    var cookie = document.querySelector('.fc-consent-root, .fc-dialog-container');
    var visibile = cookie && cookie.offsetParent !== null;
    if (visibile && giri++ < 120) return setTimeout(quando, 1000);
    setTimeout(mostra, prova ? 0 : 3000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', quando); else quando();
})();

/* 28 nov 2026 — IL BOTTONE «SCARICA SU APP STORE»
   Un solo posto per tutto il sito: questo file e' gia' caricato da tutte le
   pagine (home, forum, subappalti, gestionale, guide, blog...), quindi il
   bottone si mette da qui e non pagina per pagina.
   Dove compare:
   - in ogni elemento con data-app-store (in cima e nella fascia in mezzo della home);
   - nella fascia della home con data-app-store-sez (resta nascosta finche' e' spento);
   - nel piede di ogni pagina che ha un <footer> (nella home: sotto i dati di Alessio);
   - nel gestionale: in fondo al menu a sinistra (solo sul computer).
   Non compare dentro l'app (sarebbe assurdo: ce l'hai gia').
   ⛔ ACCESO = false finche' Apple non finisce la verifica «operatore commerciale»
      e l'app non si apre davvero nell'App Store. Prima porterebbe a «pagina non trovata».
   Per vederlo da spento, per prova: aggiungere ?prova-appstore=1 all'indirizzo. */
/* 11 dic 2026 — LE 3 APP IPHONE (ok di Alessio sull'anteprima)
   ti   = TrovaImpresa Italia   → pagine del sito
   gest = Gestionale Edilizia   → pagine del gestionale e menu del gestionale
   gio  = Giornate di cantiere  → operai, squadra, invito operaio
   Nel piede di ogni pagina: «Le nostre app» con tutte e 3 (prima quella della pagina).
   data-app-store="gest" / "gio" sceglie l'app; vuoto = l'app della pagina.
   data-app-tutte = le 3 app grandi (fascia della home). */
(function () {
  var ACCESO = true;
  var prova = /[?&]prova-appstore=1/.test(location.search);
  if (!ACCESO && !prova) return;
  var dentroApp = (window.Capacitor && typeof Capacitor.isNativePlatform === 'function' && Capacitor.isNativePlatform())
    || !!(window.webkit && webkit.messageHandlers && webkit.messageHandlers.bridge)
    || navigator.standalone === true
    || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);

  var APPS = {
    ti:   { nome: 'TrovaImpresa Italia',  per: 'Cerca imprese e artigiani',      icona: '/img/app/trovaimpresa-192.png', link: 'https://apps.apple.com/it/app/trovaimpresa-italia/id6839027320', play: '' },
    gest: { nome: 'Gestionale Edilizia',  per: 'Preventivi, fatture e cantieri', icona: '/img/app/gestionale-192.png',   link: 'https://apps.apple.com/it/app/gestionale-edilizia/id6840325608', play: '' },
    gio:  { nome: 'Giornate di cantiere', per: "L'app per i tuoi operai",        icona: '/img/app/giornate-icona.png',   link: 'https://apps.apple.com/it/app/giornate-di-cantiere/id6840336480', play: '' }
  };
  function appPagina() {
    var p = location.pathname.toLowerCase().replace(/\.html$/, '');
    if (/^\/(gestionale-invito|gestionale-operatore|software-gestione-ore-operai|app-rapportini-cantiere)/.test(p)) return 'gio';
    if (/^\/(gestionale|software-|programma-preventivi|prova-il-gestionale|quanto-costa-un-gestionale|migliori-gestionali)/.test(p)) return 'gest';
    return 'ti';
  }
  var PAG = appPagina();
  /* ANDROID: quando un'app e' su Google Play, scrivere il suo link in «play»
     (es. 'https://play.google.com/store/apps/details?id=com.trovaimpresa.app'):
     accanto ad App Store compare da solo il bottone Google Play. */
  var PLAY = '<svg width="30" height="33" viewBox="0 0 512 512" aria-hidden="true"><path fill="#00d7fe" d="M48 59l217 197L48 453c-10-6-16-17-16-31V90c0-14 6-25 16-31z"/><path fill="#ffce00" d="M353 175l66 38c27 15 27 55 0 70l-66 38-88-65z"/><path fill="#00f076" d="M48 59c8-5 19-6 30 0l275 116-88 81z"/><path fill="#f63448" d="M265 256l88 65L78 453c-11 6-22 5-30 0z"/></svg>';
  function badgePlay(k) {
    var a = APPS[k] || APPS[PAG];
    if (!a.play) return '';
    return '<a class="ti-appstore ti-play" href="' + a.play + '" target="_blank" rel="noopener" aria-label="Scarica ' + a.nome + ' su Google Play">'
      + PLAY + '<span><small>Disponibile su</small><b>Google Play</b></span></a>';
  }
  function badges(k) { return '<div class="ti-appb">' + badge(k) + badgePlay(k) + '</div>'; }

  var MELA = '<svg width="34" height="40" viewBox="0 0 384 512" aria-hidden="true"><path fill="#fff" d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"/></svg>';
  function badge(k) {
    var a = APPS[k] || APPS[PAG];
    return '<a class="ti-appstore" href="' + a.link + '" target="_blank" rel="noopener" aria-label="Scarica ' + a.nome + ' su App Store">'
      + MELA + '<span><small>Scarica su</small><b>App Store</b></span></a>';
  }
  function scheda(k) {
    var a = APPS[k];
    return '<div class="ti-app1"><div class="ti-app1-t"><img src="' + a.icona + '" alt="" width="56" height="56" loading="lazy">'
      + '<div><b>' + a.nome + '</b><small>' + a.per + '</small></div></div>' + badges(k) + '</div>';
  }
  /* 11 dic 2026 — le 3 app in piccolo, dove prima c'era un solo bottone */
  function mini() {
    var ord = [PAG].concat(['ti', 'gest', 'gio'].filter(function (k) { return k !== PAG; }));
    return '<div class="ti-app3-mini">' + ord.map(function (k) {
      var a = APPS[k];
      return '<div class="ti-appm"><div class="ti-appm-t"><img src="' + a.icona + '" alt="" width="28" height="28" loading="lazy"><b>' + a.nome + '</b></div>' + badges(k) + '</div>';
    }).join('') + '</div>';
  }
  function tutte() {
    var ord = [PAG].concat(['ti', 'gest', 'gio'].filter(function (k) { return k !== PAG; }));
    return '<div class="ti-app3">' + ord.map(scheda).join('') + '</div>';
  }

  var css = ''
    + '.ti-appstore{display:inline-flex;align-items:center;gap:12px;background:#000;color:#fff!important;border:1px solid #a6a6a6;border-radius:12px;padding:10px 22px 10px 16px;text-decoration:none!important;line-height:1;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;box-sizing:border-box}'
    + '.ti-appstore:hover{background:#1a1a1a}'
    + '.ti-appstore span{display:flex;flex-direction:column;gap:4px;text-align:left}'
    + '.ti-appstore small{font-size:14px;color:#fff}'
    + '.ti-appstore b{font-size:28px;font-weight:600;color:#fff;letter-spacing:-.5px}'
    + '.ti-appstore-piede{margin:22px 0 4px;text-align:center}'
    + '.ti-appstore-piede .tit{display:block;font-weight:700;font-size:17px;margin-bottom:12px}'
    + '.footer .footer-section .ti-appstore-piede{text-align:left}'
    + '.ti-app3{display:flex;flex-wrap:wrap;justify-content:center;gap:18px 28px}'
    + '.ti-app1{display:flex;flex-direction:column;align-items:flex-start;gap:10px;text-align:left}'
    + '.ti-app1-t{display:flex;align-items:center;gap:12px}'
    + '.ti-app1-t img{width:56px;height:56px;border-radius:13px;box-shadow:0 2px 8px rgba(0,0,0,.2);flex:0 0 auto}'
    + '.ti-app1-t b{display:block;font-size:17px;line-height:1.2}'
    + '.ti-app1-t small{display:block;font-size:14px;opacity:.8;margin-top:2px}'
    + '.footer .footer-section .ti-app3{flex-direction:column;align-items:flex-start}'
    + '.ti-app3-grande .ti-app3{justify-content:center;gap:26px 60px;margin-top:22px}'
    + '.ti-app3-grande .ti-app1{align-items:center;text-align:center}'
    + '.ti-app3-grande .ti-app1-t{flex-direction:column;gap:10px}'
    + '.ti-app3-grande .ti-app1-t img{width:96px;height:96px;border-radius:22px;box-shadow:0 0 0 2px rgba(255,255,255,.35),0 10px 24px rgba(0,0,0,.35)}'
    + '.ti-app3-grande .ti-app1-t b{font-size:22px;color:#fff}'
    + '.ti-app3-grande .ti-app1-t small{font-size:15px;color:#cfe0f7;opacity:1}'
    + '.ti-appstore-hero{margin-top:22px}'
    + '.ti-appb{display:flex;flex-wrap:wrap;gap:8px}'
    + '.ti-app3-grande .ti-appb{justify-content:center}'
    + '.ti-app3-mini{display:flex;flex-wrap:wrap;gap:12px 16px}'
    + '.ti-appm{display:flex;flex-direction:column;align-items:flex-start;gap:6px}'
    + '.ti-appm-t{display:flex;align-items:center;gap:7px}'
    + '.ti-appm-t img{width:28px;height:28px;border-radius:7px;flex:0 0 auto;box-shadow:0 0 0 1px rgba(255,255,255,.3)}'
    + '.ti-appm-t b{font-size:14px;font-weight:700;line-height:1.1;white-space:nowrap}'
    + '.ti-appm .ti-appstore{gap:8px;padding:6px 14px 6px 10px;border-radius:9px}'
    + '.ti-appm .ti-appstore svg{width:20px;height:24px}'
    + '.ti-appm .ti-appstore span{gap:2px}'
    + '.ti-appm .ti-appstore small{font-size:11px}'
    + '.ti-appm .ti-appstore b{font-size:18px;letter-spacing:-.3px}'
    + '.hb-app .ti-appm-t b,.ti-appstore-hero .ti-appm-t b,.ti-appstore-menu .ti-appm-t b{color:#fff}'
    + '.ti-appstore-menu .ti-app3-mini{flex-direction:column;gap:10px}'
    + '.ti-appstore-menu{margin:16px 2px 6px}'
    + '.ti-appstore-menu > .ti-appstore{gap:9px;padding:8px 16px 8px 12px;border-radius:10px}'
    + '.ti-appstore-menu > .ti-appstore svg{width:26px;height:31px}'
    + '.ti-appstore-menu > .ti-appstore small{font-size:13px}'
    + '.ti-appstore-menu > .ti-appstore b{font-size:21px}'
    + '@media(max-width:900px){.ti-appstore-menu{display:none}}'
    + '.ti-sq-app{display:flex;align-items:center;flex-wrap:wrap;gap:14px 20px;background:#0a2a4d;color:#fff;border-radius:16px;padding:16px 18px;margin:0 0 16px}'
    + '.ti-sq-app img{width:60px;height:60px;border-radius:14px;flex:0 0 auto;box-shadow:0 0 0 2px rgba(255,255,255,.35)}'
    + '.ti-sq-app .t{flex:1 1 220px}.ti-sq-app .t b{display:block;font-size:19px}.ti-sq-app .t small{display:block;font-size:15px;color:#cfe0f7;margin-top:3px;line-height:1.4}'
    + '.ti-sq-app .wa{display:inline-flex;align-items:center;min-height:50px;padding:0 18px;border-radius:12px;background:#25d366;color:#fff!important;font-weight:800;font-size:16px;text-decoration:none!important}'
    + '.hb-app:not(:empty){margin-top:22px}'
    + '[data-app-store-sez]{display:none}'
    + '.ti-appstore-on [data-app-store-sez]{display:block}';

  /* la scheda «Giornate di cantiere» in cima alla Squadra del gestionale (la lista nasce dopo) */
  function squadra() {
    var lista = document.getElementById('dip-list');
    if (!lista || !lista.parentNode || lista.parentNode.querySelector('.ti-sq-app')) return;
    var a = APPS.gio;
    var testo = "Scarica l'app «Giornate di cantiere» per segnare le giornate dal telefono: " + a.link;
    var d = document.createElement('div');
    d.className = 'ti-sq-app';
    d.innerHTML = '<img src="' + a.icona + '" alt=""><div class="t"><b>L\'app per i tuoi operai</b>'
      + '<small>«Giornate di cantiere» sull\'iPhone: timbrano, segnano la giornata e ti mandano le foto.</small></div>'
      + badge('gio') + '<a class="wa" href="https://wa.me/?text=' + encodeURIComponent(testo) + '" target="_blank" rel="noopener">Mandala su WhatsApp</a>';
    lista.parentNode.insertBefore(d, lista);
  }

  function metti() {
    if (document.documentElement.classList.contains('ti-appstore-on')) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    document.documentElement.classList.add('ti-appstore-on');

    // la scheda della Squadra vale anche dentro l'app Gestionale Edilizia
    if (document.querySelector('aside.side')) { squadra(); setInterval(squadra, 1500); }
    if (dentroApp && !prova) return;

    // 1. i posti segnati nella pagina
    var posti = document.querySelectorAll('[data-app-store]');
    for (var i = 0; i < posti.length; i++) {
      var quale = posti[i].getAttribute('data-app-store');
      posti[i].innerHTML = quale ? badge(quale) : mini();   // vuoto = le 3 app in piccolo
    }
    var grandi = document.querySelectorAll('[data-app-tutte]');
    for (var g = 0; g < grandi.length; g++) { grandi[g].classList.add('ti-app3-grande'); grandi[g].innerHTML = tutte(); }

    // 2. pagine del gestionale: il bottone sotto i pulsanti in cima
    if (PAG === 'gest') {
      var bott = document.querySelector('.hero .bottoni');
      if (bott && !document.querySelector('.ti-appstore-hero')) {
        var h = document.createElement('div'); h.className = 'ti-appstore-hero'; h.innerHTML = mini();
        bott.parentNode.insertBefore(h, bott.nextSibling);
      }
    }

    // 3. il piede della pagina: «Le nostre app»
    var blocco = '<span class="tit">Le nostre app</span>' + tutte();
    var tuttiF = document.querySelectorAll('footer');
    var piede = tuttiF[tuttiF.length - 1];
    if (piede) {
      var d = document.createElement('div');
      d.className = 'ti-appstore-piede';
      d.innerHTML = blocco;
      var colonna = piede.querySelector('.footer-section');
      if (colonna) colonna.appendChild(d);
      else {
        var basso = piede.querySelector('.bot, .footer-bottom');
        if (basso) piede.insertBefore(d, basso); else piede.appendChild(d);
      }
    } else if (!document.querySelector('aside.side')) {
      // pagine senza <footer> (es. guida-codice-sdi): in fondo al <main>
      var corpo = document.querySelector('main');
      if (corpo) {
        var d2 = document.createElement('div');
        d2.className = 'ti-appstore-piede';
        d2.innerHTML = blocco;
        corpo.appendChild(d2);
      }
    }

    // 4. il menu a sinistra del gestionale: Gestionale Edilizia
    var menu = document.querySelector('aside.side');
    if (menu && !menu.querySelector('.ti-appstore-menu')) {
      var m = document.createElement('div');
      m.className = 'ti-appstore-menu';
      m.innerHTML = mini();
      menu.appendChild(m);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', metti); else metti();
})();

/* ============================================================
   18 dic 2026 — CONTATORE DEI CLIC SULLE APP (chiesto da Alessio)
   Ogni clic su un bottone «Scarica su App Store» (e, quando ci saranno,
   «Google Play») scrive una riga in visite_clienti (tipo = 'clic_app'):
   QUALE app (cosa), QUALE negozio (dove: ios/android), da QUALE pagina.
   Non e' il numero dei download (quello sta su App Store Connect):
   dice quante persone vanno verso le app e da dove partono.
   Si vede nel pannello admin, «Ricerche e visite». Niente cookie, niente IP.
   Non deve mai rompere la pagina ne' rallentare il clic.
   ============================================================ */
(function () {
  try {
    if (window.__contaClicApp) return;
    window.__contaClicApp = 1;
    var ua = (navigator && navigator.userAgent) || '';
    if (/bot|crawl|spider|slurp|preview|headless|lighthouse|pingdom|gtmetrix|semrush|ahrefs/i.test(ua) || navigator.webdriver) return;
    var URL_DB = 'https://nacvrsgkyfavykxjxszu.supabase.co';
    var CHIAVE = 'sb_publishable_TnPNRwYVQu3IlwY4GpZsUg_okv0sI0R';
    function quale(h) {
      if (/id6839027320|com\.trovaimpresa\.app\b/.test(h)) return 'ti';
      if (/id6840325608|com\.trovaimpresa\.gestionale/.test(h)) return 'gest';
      if (/id6840336480|com\.trovaimpresa\.giornate/.test(h)) return 'gio';
      return 'altro';
    }
    document.addEventListener('click', function (ev) {
      try {
        var a = ev.target && ev.target.closest && ev.target.closest('a[href*="apps.apple.com"],a[href*="play.google.com"]');
        if (!a) return;
        var h = a.getAttribute('href') || '';
        var sessione = null;
        try { sessione = sessionStorage.getItem('ti_visita'); } catch (e) {}
        var largh = null; try { largh = window.innerWidth || null; } catch (e) {}
        fetch(URL_DB + '/rest/v1/visite_clienti', {
          method: 'POST', keepalive: true,
          headers: { 'apikey': CHIAVE, 'Authorization': 'Bearer ' + CHIAVE, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
          body: JSON.stringify({
            tipo: 'clic_app',
            cosa: quale(h),
            dove: /play\.google\.com/.test(h) ? 'android' : 'ios',
            pagina: String(location.pathname || '').slice(0, 200) || null,
            sessione: sessione ? String(sessione).slice(0, 60) : null,
            telefono: largh !== null ? largh < 768 : null
          })
        })['catch'](function () {});
      } catch (e) {}
    }, true);
  } catch (e) {}
})();
