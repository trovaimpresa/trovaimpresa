// js/spazi-citta.js
// Gli spazi pubblicitari IN VENDITA nelle pagine citta' (index.html?citta=X).
//
// Riprende esattamente posizioni e misure del lavoro fatto il 6 set 2026 sulla
// home nazionale (js/locandine-home.js): stesse sezioni, bordo 20 px, ogni
// fascia l'85% di quella sopra, minimo 140 px, spente sotto 1100 px.
//
// Differenza: qui NON ci sono le locandine di TrovaImpresa. Ogni posto e' uno
// spazio da vendere. Se qualcuno l'ha pagato per questa citta' si vede il suo
// banner; se no si vede il segnaposto "questo spazio puo' essere tuo", che
// porta al modulo di acquisto gia' compilato con spazio e citta'.

(function () {
  'use strict';

  // ---- 8 nov 2026: IL CONTATORE DEI LOGHI IN PROVA --------------------------
  // Conta viste e clic di ogni logo (rpc conta_logo, tabella loghi_statistiche).
  // "Visto" = meta' logo sullo schermo per 1 secondo, una volta per visita.
  // ⚠️ Lo STESSO blocco sta in js/loghi-ospiti.js e in js/spazi-citta.js:
  // il primo che parte lo crea, l'altro lo riusa. Se lo cambi, cambia tutti e due.
  window.tiContaLogo = window.tiContaLogo || (function () {
    var URL_RPC = 'https://nacvrsgkyfavykxjxszu.supabase.co/rest/v1/rpc/conta_logo';
    var KEY = 'sb_publishable_TnPNRwYVQu3IlwY4GpZsUg_okv0sI0R';
    var lista = [], orologio = null, inizio = Date.now();
    function manda(id, tipo) {
      try {
        fetch(URL_RPC, {
          method: 'POST',
          headers: { apikey: KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({ p_impresa: Number(id), p_tipo: tipo }),
          keepalive: true
        }).catch(function () {});
      } catch (e) {}
    }
    function giaVisto(id) {
      try {
        var k = 'ti-logo-visto-' + id;
        if (sessionStorage.getItem(k)) return true;
        sessionStorage.setItem(k, '1');
      } catch (e) {}
      return false;
    }
    function aMeta(el) {
      if (!el.isConnected) return false;
      var r = el.getBoundingClientRect();
      if (!r.width || !r.height) return false;
      var H = window.innerHeight || document.documentElement.clientHeight;
      var W = window.innerWidth || document.documentElement.clientWidth;
      var alto = Math.min(r.bottom, H) - Math.max(r.top, 0);
      var largo = Math.min(r.right, W) - Math.max(r.left, 0);
      if (alto <= 0 || largo <= 0) return false;
      return (alto * largo) / (r.width * r.height) >= 0.5;
    }
    function giro() {
      var ora = Date.now();
      lista = lista.filter(function (x) {
        if (!x.el.isConnected) return false;
        if (aMeta(x.el)) {
          if (!x.da) x.da = ora;
          else if (ora - x.da >= 1000) { if (!giaVisto(x.id)) manda(x.id, 'vista'); return false; }
        } else x.da = 0;
        return true;
      });
      if (!lista.length || ora - inizio > 300000) { clearInterval(orologio); orologio = null; }
    }
    return function (el, id) {
      if (!el || !id || el.getAttribute('data-conta-logo')) return;
      el.setAttribute('data-conta-logo', String(id));
      el.addEventListener('click', function () { manda(id, 'clic'); });
      lista.push({ el: el, id: id, da: 0 });
      if (!orologio) orologio = setInterval(giro, 500);
    };
  })();


  var SUPABASE_URL = 'https://nacvrsgkyfavykxjxszu.supabase.co';
  var SUPABASE_ANON_KEY = 'sb_publishable_TnPNRwYVQu3IlwY4GpZsUg_okv0sI0R';

  // Le misure sono quelle del listino (pubblicita.html, MISURE_FASCIA):
  // quello che il cliente compra e' quello che vede.
  var MISURE = { 'hero': 340, 'imprese': 270, 'inserzioni': 210,
                 'guide': 311, 'perche': 264, 'profilo': 170 };
  function misuraDi(sid) { return MISURE[String(sid).split('-')[0]] || 260; }

  // Locandine di TrovaImpresa negli spazi ancora LIBERI (8 set 2026).
  // Uno spazio vuoto non rende niente; una locandina almeno racconta il sito.
  // Stesse immagini e stessi punti della home nazionale (js/locandine-home.js).
  // Se qualcuno compra quello spazio, il suo cartello prende il posto: chi
  // paga viene sempre prima. Sul TELEFONO le locandine non si mettono mai:
  // li' ogni cartello occupa mezzo schermo e va solo a chi ha pagato.
  var BASE_LOC = '/img/locandine/loc-';
  var LOCANDINE = {
    'imprese-sx':    { file: '02-gestionale',  link: '/software-gestionale-imprese-edili' },
    'imprese-dx':    { file: '03-computo',     link: '/software-gestionale-imprese-edili' },
    'inserzioni-sx': { file: '07-bandi',       link: '/bandi' },
    'inserzioni-dx': { file: '08-subappalti',  link: '/subappalto' },
    'profilo-sx-1':  { file: '11-citta',       link: '/citta' },
    'profilo-sx-2':  { file: '04-preventivi',  link: '/software-gestionale-imprese-edili' },
    'profilo-dx-1':  { file: '10-candidature', link: '/candidature-lavoro' },
    'profilo-dx-2':  { file: '12-chi-cerchi',  link: '/cerca-artigiani' },
    // 9 set 2026: questi quattro erano in LOC_EXTRA (locandine e basta).
    // Adesso sono spazi in vendita: la locandina resta come riserva per
    // quando lo spazio e' libero, come per tutti gli altri.
    'guide-sx':      { file: '13-blog',        link: '/blog' },
    'guide-dx':      { file: '06-guide',       link: '/costi-ristrutturazione' },
    'perche-sx':     { file: '09-offerte',     link: '/offerte-lavoro' },
    'perche-dx':     { file: '14-recensioni',  link: '/cerca-imprese' }
  };

  // I due spazi grossi in alto: se nessuno li ha comprati, ci va la locandina.
  var LOC_ALTO = {
    'hero-sx': { file: '01-vetrina', link: '/iscriviti.html' },   // 15 nov: «Iscriviti gratis» porta all'iscrizione vera (prima scorreva solo la pagina)
    'hero-dx': { file: '05-diretto', link: '/cerca-imprese' }
  };

  // Locandine SOLO informative: NON sono spazi in vendita e non entrano nel
  // listino. Stanno nei due punti che la home nazionale usa e che la pagina
  // citta' ha uguali. Servono a non lasciare la pagina spoglia.
  // 9 set 2026 — VUOTO DI PROPOSITO.
  // Qui stavano le quattro locandine non vendibili (guide-costi e why-section).
  // Ora quei quattro posti sono spazi veri, con nome e prezzo, e stanno
  // nell'elenco unico js/spazi-elenco.js insieme a tutti gli altri.
  // La loro locandina e' passata dentro LOCANDINE, qui sopra.
  var LOC_EXTRA = [];

  var BORDO   = 20;                    // distanza dal bordo dello schermo
  var LARGA   = 600;                   // larghezza voluta per le due in alto
  var BORDO_MIN = 6;                   // piu' vicino di cosi' al bordo schermo non si va
  var DISTANZA_MIN = 8;                // distanza minima dal riquadro della pagina
  var SCALINO = 0.85;                 // ogni fascia e' l'85% di quella sopra
  var MINIMA  = 140;                   // sotto questa non si mostra
  var TELEFONO = '(max-width:1100px)';

  // I posti in colonna li detta l'ELENCO UNICO (js/spazi-elenco.js): questa
  // pagina non decide piu' da sola quali cartelli mostrare. La lista qui
  // sotto resta solo come rete di sicurezza se l'elenco non fosse caricato.
  function postiDaElenco() {
    if (!(window.SPAZI_TI && window.SPAZI_TI.diQuestaPagina)) return null;
    var out = [];
    window.SPAZI_TI.diQuestaPagina().forEach(function (v) {
      if (!v.ancora || !v.passo) return;          // passo 0 = i due grossi in alto
      var p = { sez: v.ancora, lato: v.id.indexOf('-sx') >= 0 ? 'sx' : 'dx',
                passo: v.passo, spazio: v.id };
      if (v.pila === 0 || v.pila === 1) p.pila = v.pila;
      out.push(p);
    });
    return out.length ? out : null;
  }

  var POSTI = postiDaElenco() || [
    { sez: '#le-idee',       lato: 'sx', passo: 1, spazio: 'imprese-sx' },
    { sez: '#le-idee',       lato: 'dx', passo: 1, spazio: 'imprese-dx' },
    { sez: '#registrati',    lato: 'sx', passo: 2, spazio: 'inserzioni-sx' },
    { sez: '#registrati',    lato: 'dx', passo: 2, spazio: 'inserzioni-dx' },
    { sez: '.guide-costi-home', lato: 'sx', passo: 3, spazio: 'guide-sx' },
    { sez: '.guide-costi-home', lato: 'dx', passo: 3, spazio: 'guide-dx' },
    { sez: '.why-section',      lato: 'sx', passo: 4, spazio: 'perche-sx' },
    { sez: '.why-section',      lato: 'dx', passo: 4, spazio: 'perche-dx' },
    { sez: '#ti-recensioni', lato: 'sx', passo: 5, pila: 0, spazio: 'profilo-sx-1' },
    { sez: '#ti-recensioni', lato: 'sx', passo: 5, pila: 1, spazio: 'profilo-sx-2' },
    { sez: '#ti-recensioni', lato: 'dx', passo: 5, pila: 0, spazio: 'profilo-dx-1' },
    { sez: '#ti-recensioni', lato: 'dx', passo: 5, pila: 1, spazio: 'profilo-dx-2' }
  ];

  // --- solo pagina citta: serve ?citta= -----------------------------------
  var percorso = window.location.pathname.replace(/index\.html$/, '');
  if (percorso !== '/') return;
  var CITTA = (new URLSearchParams(window.location.search).get('citta') || '').trim();
  if (!CITTA) return;

  // ------------------------------------------------------------------------
  // 8 set 2026 — UN PADRONE SOLO PER PAGINA.
  // Nella pagina citta' gli spazi li riempie SOLO questo file. Con questa
  // bandiera js/pubblicita-spazi.js (piu' vecchio) sa di doversi fare da
  // parte: lui continua a scrivere "Visibile a chi cerca a ...", ma non
  // mette e non toglie piu' nessuna immagine.
  // Il perche': erano in due a decidere e arrivavano in ordine diverso ogni
  // volta. Risultato visto da Alex l'8 set: le due locandine in alto erano
  // il vecchio cartello "SPAZIO PUBBLICITARIO" al posto di quelle giuste.
  // ------------------------------------------------------------------------
  window.SPAZI_CITTA_COMANDA = true;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(avvia, 80); });
  } else {
    setTimeout(avvia, 80);
  }

  var IN_ALTO = ['hero-sx', 'hero-dx'];


  var VENDUTI_ALTO = {};

  // Il vestito del cartello sul telefono: largo quanto lo schermo (max 420),
  // stessa forma 400x260 del riquadro che il cliente ha ritagliato.
  // -----------------------------------------------------------------------
  // 8 set 2026 — FAR CAPIRE CHE SI PUO' CLICCARE.
  // Il cartello non ha niente che dica "toccami": nemmeno Alex sapeva che si
  // cliccava. Niente scritte sopra la grafica del cliente (l'ha pagata lui):
  // si usa il movimento, che sul web vuol dire "questo si preme", piu' una
  // freccina piccola nell'angolo.
  // -----------------------------------------------------------------------
  var cssCartelliMesso = false;
  function stileCartelli() {
    if (cssCartelliMesso) return;
    cssCartelliMesso = true;
    var s = document.createElement('style');
    // ⛔ 8 set 2026, DIFETTO SEGNALATO DA ALEX E CORRETTO.
    // Il primo effetto alzava il cartello con translateY. Ma i due cartelli
    // grossi in alto sono centrati proprio con un translateY(-50%): l'effetto
    // glielo SOSTITUIVA e al passaggio del mouse crollavano di ~170 px.
    // Adesso il cartello non viene mosso mai: si muove solo l'immagine
    // DENTRO al riquadro (che ha overflow:hidden, quindi non esce), piu'
    // l'ombra, che non sposta niente. Provato su tutti e 6: zero spostamento.
    s.textContent =
        '.ti-cliccabile{transition:box-shadow .18s ease}'
      + '.ti-cliccabile img{transition:transform .18s ease}'
      + '.ti-cliccabile:hover{box-shadow:0 10px 26px rgba(0,0,0,.22)}'
      + '.ti-cliccabile:hover img{transform:scale(1.04)}'
      + '.ti-cliccabile:active img{transform:scale(.99)}'
      + '.ti-vendi{position:relative;display:block;flex:none;align-self:stretch;width:100%;box-sizing:border-box;z-index:2;background:#eef1f5;color:#0a2a4d;font-weight:800;'
      + 'font-size:clamp(12px,1vw,17px);letter-spacing:.03em;text-align:center;height:32px;line-height:32px;padding:0 8px;white-space:nowrap;overflow:hidden;cursor:pointer'
      + '}.ti-vendi:hover{background:#e1e7ef}'
      + 'a[data-stato=ospite] .ti-vendi{border-radius:0 0 12px 12px}'
      // 10 dic 2026: fuori dal telefono il nome sta sotto il cartello, nella fascia non serve
      + '.ti-spazio-citta:not(.ti-spazio-tel) .ti-imp-nome{display:none}'
      + '.ti-preso,.ti-preso:hover{background:#e8f5ec;color:#1b5e34;cursor:default;font-size:clamp(11px,.85vw,15px);letter-spacing:0}'
      + '.ti-cliccabile:has(.ti-vendi) .ti-frec{bottom:40px}'
      // 9 dic 2026 (Alex: «si vedono male»): la fascia da 32 px rubava posto
      // all'immagine, che veniva tagliata sopra e sotto (telefono e scritte
      // dei clienti a meta'). Ora l'immagine resta INTERA nella forma 400x260
      // e la fascia sta SOTTO: il cartello e' 32 px piu' alto.
      + '.ti-cliccabile:has(.ti-vendi){height:auto!important;aspect-ratio:auto!important;flex-direction:column!important}'
      + '.ti-cliccabile:has(.ti-vendi)>img{height:auto!important;aspect-ratio:400/260;flex:none}'
      // sul telefono la fascia blu sotto (.hero-banda) sale di 34 px e copriva
      // il fondo del cartello in alto: gli si lascia lo spazio
      + '@media(max-width:1100px){.hero-pub.ti-cliccabile{margin-bottom:46px!important}}'
      + '.ti-frec{position:absolute;right:8px;bottom:8px;width:26px;height:26px;'
      + 'border-radius:50%;background:rgba(255,255,255,.92);'
      + 'box-shadow:0 1px 4px rgba(0,0,0,.25);display:flex;align-items:center;'
      + 'justify-content:center;pointer-events:none}'
      + '.ti-frec svg{width:14px;height:14px;stroke:#0066ff;stroke-width:2.4;'
      + 'fill:none;stroke-linecap:round;stroke-linejoin:round}';
    document.head.appendChild(s);
  }

  // Mette la freccina in un cartello (una volta sola).
  function frecciaSu(a) {
    stileCartelli();
    if (a.className.indexOf('ti-cliccabile') < 0) a.className += ' ti-cliccabile';
    if (a.querySelector('.ti-frec')) return;
    var d = document.createElement('span');
    d.className = 'ti-frec';
    d.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">'
                + '<path d="M7 17L17 7"/><path d="M9 7h8v8"/></svg>';
    a.appendChild(d);
  }

  // 15 nov 2026 (Alex): sulle locandine degli spazi liberi si scrive che lo
  // spazio si compra. La fascia in alto porta al listino gia' sullo spazio e
  // sulla citta' giusti; il resto della locandina porta dove portava prima.
  function bandaVendita(a, spazio) {
    stileCartelli();
    if (a.querySelector('.ti-vendi')) return;
    if (getComputedStyle(a).position === 'static') a.style.position = 'relative';
    var citta = (new URLSearchParams(location.search).get('citta') || '').trim();
    var dove = '/pubblicita?spazio=' + encodeURIComponent(spazio) + (citta ? '&citta=' + encodeURIComponent(citta) : '');
    var b = document.createElement('span');
    b.className = 'ti-vendi';
    b.setAttribute('role', 'link');
    // 1 dic 2026: il link porta all'anteprima col logo dell'impresa
    // (pubblicita.html apre il passo 3 col pacchetto e la citta' gia' scelti)
    // dentro l'anteprima di pubblicita.html il link non serve
    if (window.TI_ANTEPRIMA) { b.textContent = 'Spazio libero'; a.appendChild(b); return; }
    b.textContent = 'Spazio libero \u00b7 Guarda il tuo logo qui \u2192';
    b.setAttribute('data-corto', 'Guarda il tuo logo qui \u2192');
    b.setAttribute('data-cortissimo', 'Il tuo logo qui \u2192');
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); location.href = dove; });
    a.appendChild(b);
    accorciaBanda(b);
  }
  function accorciaBanda(b) {
    var lungo = b.textContent, corto = b.getAttribute('data-corto');
    var cortissimo = b.getAttribute('data-cortissimo');
    function prova() {
      b.textContent = lungo;
      if (b.scrollWidth > b.clientWidth + 1) b.textContent = corto;
      if (cortissimo && b.scrollWidth > b.clientWidth + 1) b.textContent = cortissimo;
    }
    requestAnimationFrame(prova);
    window.addEventListener('resize', prova);
    setTimeout(prova, 1500);
  }

  // 10 dic 2026 (Alex: «quella regalata si vede molto meglio»): la locandina
  // laterale di chi ha pagato prende la stessa forma delle schede regalate —
  // fascia sotto («Vedi l'impresa →», porta alla sua scheda come il resto) e
  // nome + mestiere sotto il cartello. Stessa altezza, stessa riga.
  // 10 dic 2026 (Alex): «foto pulita e i suoi dati li mettiamo sotto la locandina»
  function telBello(t) {
    var n = String(t || '').replace(/[^0-9+]/g, '').replace(/^(\+39|0039)/, '');
    if (!/^[0-9]{6,11}$/.test(n)) return '';
    return n.length === 10 ? n.slice(0, 3) + ' ' + n.slice(3, 6) + ' ' + n.slice(6) : n;
  }
  function bandaImpresa(a, ann, inAlto) {
    stileCartelli();
    if (a.querySelector('.ti-vendi')) return;
    var info = ann.impresa_id && PAGANTI[String(ann.impresa_id)];
    var tel = info ? telBello(info.telefono) : '';
    var b = document.createElement('span');
    b.className = 'ti-vendi ti-vendi-imp';
    // 10 dic 2026 (Alex): «qualunque sia la loro locandina, in basso fuori dalla
    // locandina mettiamo sempre nome e mestiere, in grande, come le regalate».
    // Anche quella grande in alto: al computer sotto c'e' posto. Sul telefono
    // sotto c'e' la fascia blu: li' nome e telefono restano nella fascia.
    var sottoAlto = inAlto && info && !window.matchMedia(TELEFONO).matches;
    if (inAlto && info && !sottoAlto) b.textContent = (info.nome || '') + (tel ? ' \u00b7 \u260e ' + tel : '') + ' \u2192';
    else if (sottoAlto) b.textContent = 'Vedi l\u2019impresa \u2192';
    else {
      // sul telefono il nome sotto non si vede: allora sta nella fascia
      b.innerHTML = '<span class="ti-imp-nome"></span>Vedi l\u2019impresa \u2192';
      if (info) b.firstChild.textContent = (info.nome || '') + ' \u00b7 ';
    }
    a.appendChild(b);
    if (inAlto && !sottoAlto) { b.style.borderRadius = '0 0 12px 12px'; return; }
    if (!info) return;
    a.style.containerType = 'inline-size';
    a.style.setProperty('overflow', 'visible', 'important');
    a.style.background = '#fff';
    var im = a.querySelector(':scope>img');
    if (im) im.style.borderRadius = '12px 12px 0 0';
    b.style.borderRadius = '0 0 12px 12px';
    var tx = document.createElement('div');
    tx.className = 'ti-nome-sotto';
    tx.style.cssText = 'position:absolute;left:0;right:0;top:calc(100% + 6px);text-align:center';
    var nm = document.createElement('div');
    nm.textContent = info.nome || '';
    // quella grande in alto e' piu' larga: il nome viene piu' grande (fino a 34 px)
    nm.style.cssText = 'font-weight:800;color:#0a2a4d;font-size:' + (sottoAlto ? 'clamp(18px,6.4cqw,34px)' : 'clamp(14px,5.2cqw,26px)') + ';line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
    var ms = document.createElement('div');
    ms.textContent = [info.mestiere || '', tel ? '\u260e ' + tel : ''].filter(Boolean).join(' \u00b7 ');
    ms.style.cssText = 'color:#5b6b80;font-size:' + (sottoAlto ? 'clamp(13px,4cqw,20px)' : 'clamp(12px,3.6cqw,18px)') + ';margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
    tx.appendChild(nm); tx.appendChild(ms);
    a.appendChild(tx);
  }

  // 30 nov 2026 (Alex): sotto lo spazio comprato si scrive quando e' stato preso.
  function bandaAcquistato(a, ann) {
    stileCartelli();
    // 9 dic 2026 (Alex): «Acquistato il…» TOLTA. A chi cerca non dice niente e
    // la locandina del cliente sta meglio da sola. Resta la funzione (spenta)
    // nel caso si voglia rimettere: basta togliere la riga qui sotto.
    if (a && ann) return;
    if (!ann || !ann.data_inizio || a.querySelector('.ti-vendi')) return;
    var p = String(ann.data_inizio).slice(0, 10).split('-');
    if (p.length !== 3) return;
    if (getComputedStyle(a).position === 'static') a.style.position = 'relative';
    var b = document.createElement('span');
    b.className = 'ti-vendi ti-preso';
    b.textContent = 'Acquistato il ' + p[2] + '/' + p[1] + '/' + p[0];
    a.appendChild(b);
    var im = a.querySelector(':scope>img');
    if (im) im.style.objectFit = 'cover';   // la fascia toglie 32 px: si taglia un filo, non si schiaccia
  }

  var cssMesso = false;
  function cssTelefono() {
    if (cssMesso) return;
    cssMesso = true;
    var s = document.createElement('style');
    s.textContent = '.ti-spazio-tel{display:block!important;position:relative!important;'
      + 'width:100%;max-width:420px;margin:16px auto;aspect-ratio:400/260;'
      + 'border-radius:12px;overflow:hidden;text-decoration:none;'
      + 'box-shadow:0 2px 12px rgba(0,0,0,.12)}'
      + '.ti-spazio-tel .ti-nome-sotto{display:none}';

    document.head.appendChild(s);
  }

  /* ⛔ 4 nov 2026 — LA PROVA DEI LOGHI (idea di Alex).
     Negli spazi LIBERI della pagina citta' mettiamo, in regalo, il logo delle
     imprese iscritte di quella citta' (nome + mestiere, il clic apre la scheda).
     Chi ha pagato resta sempre davanti: il regalo prende solo i posti liberi.
     Se le imprese sono piu' degli spazi, girano un giorno alla volta.
     Dopo PROVA_LOGHI_FINO gli spazi liberi tornano alle locandine da soli.
     Sul telefono non si vedono (come le locandine: li' solo chi paga). */
  var PROVA_LOGHI_FINO = '2026-12-31'; // 23 nov 2026 (Alex): fine del regalo anticipata al 1° gennaio 2027
  var OSPITI = [];

  async function cercaOspiti() {
    if (new Date().toISOString().slice(0, 10) > PROVA_LOGHI_FINO) return [];
    var c = String(CITTA || '').replace(/[,()*"]/g, '');
    if (!c) return [];
    var url = SUPABASE_URL + '/rest/v1/imprese_pubbliche'
            + '?select=id,nome,mestiere,logo_url'
            + '&or=(citta.ilike.' + encodeURIComponent(c) + ',provincia.ilike.' + encodeURIComponent(c) + '*)'
            + '&logo_url=not.is.null&order=id&limit=200';
    try {
      var r = await fetch(url, { headers: { apikey: SUPABASE_ANON_KEY } });
      if (!r.ok) return [];
      var lista = (await r.json()).filter(function (i) { return i.logo_url && String(i.logo_url).trim(); });
      if (!lista.length) return [];
      // giro: ogni giorno si parte da un'impresa diversa
      var giorno = Math.floor(Date.now() / 86400000);
      var k = giorno % lista.length;
      return lista.slice(k).concat(lista.slice(0, k));
    } catch (e) { return []; }
  }

  function vestiOspite(a, o) {
    // la misura vera la decide sistema() dopo: le scritte si adattano da sole
    // alla larghezza del riquadro (cqw = per cento della larghezza)
    a.style.containerType = 'inline-size';
    var fn = 'clamp(14px,5.2cqw,26px)', fm = 'clamp(12px,3.6cqw,18px)', ft = 'clamp(10px,2.8cqw,14px)';
    a.setAttribute('href', '/profilo-impresa?id=' + encodeURIComponent(o.id));
    a.setAttribute('rel', 'noopener');
    a.setAttribute('data-stato', 'ospite');
    a.style.background = '#fff';
    a.style.border = '1px solid #e3e9f0'; a.style.boxShadow = '0 4px 16px rgba(10,42,77,.08)';
    a.style.boxSizing = 'border-box';
    a.style.textDecoration = 'none';
    var box = document.createElement('div');
    // 15 nov 2026: sotto c'e' la fascia «Spazio da acquistare» (32 px)
    box.style.cssText = 'position:relative;width:100%;aspect-ratio:400/260;text-align:center;font-family:inherit';
    var top = document.createElement('div');
    top.textContent = 'Imprese di ' + CITTA;
    top.style.cssText = 'position:absolute;top:8px;left:8px;z-index:2;font-size:' + ft + ';font-weight:700;color:#5b6b80;background:rgba(255,255,255,.9);padding:3px 8px;border-radius:6px';
    var lg = document.createElement('div');
    // 30 nov 2026 (Alex): foto a tutta larghezza, senza bordi bianchi intorno
    lg.style.cssText = 'position:absolute;left:0;right:0;top:0;height:100%;display:flex;align-items:center;justify-content:center;overflow:hidden;border-radius:0;background:#fff';
    var im = document.createElement('img');
    im.loading = 'lazy'; im.alt = o.nome || 'Impresa'; im.src = o.logo_url;
    im.style.cssText = 'width:100%;height:100%;object-fit:cover';
    lg.appendChild(im);
    // 30 nov 2026: foto lunga e stretta -> bordi tolti, sfondo sfocato, mai tagliata
    if (window.tiAdatta) {
      var misuraRiquadro = function () {
        var w = lg.offsetWidth, h = lg.offsetHeight;
        window.tiAdatta.su(im, o.logo_url, 800, (w > 50 && h > 50) ? Math.max(260, Math.min(560, Math.round(800 * h / w))) : 400);
      };
      // il riquadro ha la sua misura solo quando la scheda e' sulla pagina
      setTimeout(misuraRiquadro, 400);
    }
    var tx = document.createElement('div');
    // 30 nov 2026 (Alex): il nome sta sotto la scheda, non dentro la foto
    tx.className = 'ti-nome-sotto';
    tx.style.cssText = 'position:absolute;left:0;right:0;top:calc(100% + 6px);text-align:center';
    var nm = document.createElement('div');
    nm.textContent = o.nome || 'Impresa';
    nm.style.cssText = 'font-weight:800;color:#0a2a4d;font-size:' + fn + ';line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
    var ms = document.createElement('div');
    ms.textContent = o.mestiere || '';
    ms.style.cssText = 'color:#5b6b80;font-size:' + fm + ';margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
    tx.appendChild(nm); tx.appendChild(ms);
    box.style.borderRadius = '12px 12px 0 0'; box.style.overflow = 'hidden';
    box.appendChild(top); box.appendChild(lg);
    a.appendChild(box);
    a.style.overflow = 'visible';
    a.appendChild(tx);
    window.tiContaLogo(a, o.id);
  }

  /* 6 nov 2026 — MARCHI PARTNER (affiliazione Awin), come nelle guide
     (js/vetrina-guide.js). Servono a dare fiducia, non a guadagnare.
     Numeri presi da Awin -> My Creative -> Vedi dettagli. */
  /* 12 nov 2026 (Alex): «Lampade e' stato messo al posto di uno spazio:
     toglilo da li', dagli la stessa grafica degli altri e rimetti la mia
     locandina». Gli spazi sono delle imprese e delle locandine: i marchi
     stanno ai lati con la loro carta (js/marchi-lati.js). Elenco vuoto. */
  var PARTNER_CITTA = {};
  function vestiPartner(a, P) {
    var base = '.php?s=' + P.s + '&v=' + P.v + '&q=' + P.q + '&r=3137864';
    a.setAttribute('href', 'https://www.awin1.com/cread' + base);
    a.setAttribute('target', '_blank');
    a.setAttribute('rel', 'sponsored noopener');
    a.setAttribute('data-stato', 'partner');
    a.style.background = '#fff';
    a.style.border = '1px solid #e8edf3';
    a.style.boxSizing = 'border-box';
    a.style.containerType = 'inline-size';
    var box = document.createElement('div');
    box.style.cssText = 'position:relative;width:100%;height:100%;display:flex;flex-direction:column;'
      + 'align-items:center;padding:8px 10px 10px;box-sizing:border-box';
    var t = document.createElement('div');
    t.textContent = 'Negozio consigliato';
    t.style.cssText = 'font-size:clamp(10px,2.8cqw,13px);font-weight:700;letter-spacing:.4px;'
      + 'text-transform:uppercase;color:#8a97a6;margin-bottom:6px';
    var im = document.createElement('img');
    im.loading = 'lazy'; im.alt = P.nome;
    im.src = 'https://www.awin1.com/cshow' + base;
    im.style.cssText = 'flex:1;min-height:0;max-width:100%;object-fit:contain;border-radius:8px';
    box.appendChild(t); box.appendChild(im);
    a.appendChild(box);
  }

  async function avvia() {
    var venduti = await cercaVenduti();
    // 10 dic 2026 (Alex): chi ha comprato uno spazio in questa pagina NON
    // compare anche in un posto regalato (Flcostruzioni usciva due volte).
    var paganti = {};
    Object.keys(venduti).forEach(function (k) { if (venduti[k].impresa_id) paganti[String(venduti[k].impresa_id)] = 1; });
    OSPITI = (await cercaOspiti()).filter(function (o) { return !paganti[String(o.id)]; });
    PAGANTI = await nomiPaganti(Object.keys(paganti));
    IN_ALTO.forEach(function (id) { if (venduti[id]) VENDUTI_ALTO[id] = venduti[id]; });
    creaColonna(venduti);
    creaExtra();
    sistema();
    window.addEventListener('resize', sistema);
    window.addEventListener('load', sistema);
    setTimeout(sistema, 600);
    setTimeout(sistema, 1600);
  }

  // 10 dic 2026: nome e mestiere di chi ha pagato, per scriverli SOTTO la sua
  // locandina laterale come nelle schede regalate (stessa altezza, stessa riga).
  var PAGANTI = {};
  async function nomiPaganti(ids) {
    if (!ids.length) return {};
    var url = SUPABASE_URL + '/rest/v1/imprese_pubbliche?select=id,nome,mestiere,telefono&id=in.(' + ids.map(Number).filter(Boolean).join(',') + ')';
    var fuori = {};
    try {
      var r = await fetch(url, { headers: { apikey: SUPABASE_ANON_KEY } });
      if (r.ok) (await r.json()).forEach(function (i) { fuori[String(i.id)] = i; });
    } catch (e) {}
    return fuori;
  }

  // --- chi ha pagato questi spazi in questa citta' -------------------------
  async function cercaVenduti() {
    var oggi = new Date().toISOString().slice(0, 10);
    var ids = POSTI.map(function (p) { return p.spazio; })
                   .concat(IN_ALTO).join(',');
    var url = SUPABASE_URL + '/rest/v1/annunci_pubblicitari'
            + '?select=id,spazio_id,logo_url,link_url,impresa_id,data_inizio'
            + '&spazio_id=in.(' + ids + ')'
            + '&citta=ilike.' + encodeURIComponent(CITTA)
            + '&stato=eq.pagato'
            + '&data_fine=gte.' + oggi;
    var trovati = {};
    try {
      var r = await fetch(url, { headers: { apikey: SUPABASE_ANON_KEY } });
      if (r.ok) {
        (await r.json()).forEach(function (a) { if (a.logo_url) trovati[a.spazio_id] = a; });
      }
    } catch (e) { /* niente rete: restano tutti segnaposto */ }
    return trovati;
  }

  // ------------------------------------------------------------------ adatta
  // Adatta la locandina o il logo del cliente allo spazio che gli diamo.
  // Molti caricano un'immagine con il bordo vuoto intorno (il ritaglio guidato
  // la fa "entrare tutta"): qui quel bordo lo togliamo e il disegno riempie il
  // riquadro. Se per qualsiasi motivo non si riesce, resta l'immagine com'e'.
  function adattaAlloSpazio(im, url) {
    // 30 nov 2026: se c'e' il pezzo comune (js/adatta-immagine.js) fa lui, con
    // sfondo sfocato e disegno intero; altrimenti resta il vecchio sistema.
    if (window.tiAdatta) { window.tiAdatta.su(im, url, 800, 520); return; }
    var prova = new Image();
    prova.crossOrigin = 'anonymous';
    prova.onload = function () {
      try {
        var W = prova.naturalWidth, H = prova.naturalHeight;
        if (!W || !H) return;
        var c = document.createElement('canvas');
        c.width = W; c.height = H;
        var x = c.getContext('2d');
        x.drawImage(prova, 0, 0);
        var d = x.getImageData(0, 0, W, H).data;

        // il colore del bordo lo prendiamo dall'angolo in alto a sinistra
        var r0 = d[0], g0 = d[1], b0 = d[2], T = 12;
        function uguale(i) {
          return Math.abs(d[i] - r0) < T && Math.abs(d[i+1] - g0) < T && Math.abs(d[i+2] - b0) < T;
        }
        function colonnaVuota(cx) {
          for (var y = 0; y < H; y += 2) if (!uguale((y * W + cx) * 4)) return false;
          return true;
        }
        function rigaVuota(cy) {
          for (var xx = 0; xx < W; xx += 2) if (!uguale((cy * W + xx) * 4)) return false;
          return true;
        }
        var sx = 0;      while (sx < W - 1 && colonnaVuota(sx)) sx++;
        var dx = W - 1;  while (dx > sx && colonnaVuota(dx)) dx--;
        var su = 0;      while (su < H - 1 && rigaVuota(su)) su++;
        var giu = H - 1; while (giu > su && rigaVuota(giu)) giu--;

        var lc = dx - sx + 1, hc = giu - su + 1;
        if (lc < W * 0.2 || hc < H * 0.2) return;          // immagine quasi tutta vuota: non tocco
        if (lc > W * 0.97 && hc > H * 0.97) return;        // gia' piena: non serve

        // ritaglio il contenuto e lo rimetto nella forma dello spazio (800x520)
        var FW = 800, FH = 520;
        var out = document.createElement('canvas');
        out.width = FW; out.height = FH;
        var o = out.getContext('2d');
        o.fillStyle = 'rgb(' + r0 + ',' + g0 + ',' + b0 + ')';
        o.fillRect(0, 0, FW, FH);
        // ingrandisce il piu' possibile SENZA tagliare: il nome del cliente
        // non deve mai finire fuori dal riquadro
        var scala = Math.min(FW / lc, FH / hc);
        var nw = lc * scala, nh = hc * scala;
        o.drawImage(prova, sx, su, lc, hc, (FW - nw) / 2, (FH - nh) / 2, nw, nh);
        im.src = out.toDataURL('image/jpeg', 0.92);
      } catch (e) { /* immagine di un altro sito o canvas bloccato: la lascio com'e' */ }
    };
    prova.src = url;
  }

  // -----------------------------------------------------------------------
  // 8 set 2026 — I NUMERI DEL CLIENTE.
  // "Visto" vuol dire visto davvero: il cartello viene contato solo quando
  // entra nello schermo e ci resta almeno un secondo. Non basta che sia in
  // fondo alla pagina dove nessuno arriva. Una vista per visita, non una a
  // ogni volta che scorri su e giu'. I clic si contano tutti.
  // Se il conteggio non parte, il cartello funziona lo stesso: non si blocca
  // mai niente per colpa di un numero.
  // -----------------------------------------------------------------------
  function conta(idAnnuncio, tipo) {
    if (!idAnnuncio) return;
    if (tipo === 'vista') {
      try {
        var k = 'ti-visto-' + idAnnuncio;
        if (sessionStorage.getItem(k)) return;
        sessionStorage.setItem(k, '1');
      } catch (e) { /* browser che non tiene niente: si conta e basta */ }
    }
    try {
      fetch(SUPABASE_URL + '/rest/v1/rpc/conta_annuncio', {
        method: 'POST',
        headers: { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_annuncio: idAnnuncio, p_tipo: tipo }),
        keepalive: true
      }).catch(function () {});
    } catch (e) { /* niente rete: pazienza */ }
  }

  // ⛔ 8 set 2026 — trovato col collaudo dal vivo.
  // Prima si usava IntersectionObserver, il modo automatico del browser per
  // sapere quando una cosa entra nello schermo. Sulla pagina vera non
  // rispondeva: il clic si contava, la vista no. Provato anche con un
  // osservatore nuovo scritto sul momento: stesso silenzio. Quindi non ci si
  // affida piu' a lui — si guarda direttamente dove sta il cartello, mezzo
  // secondo alla volta. Costa niente (i cartelli sono al massimo 10) e
  // funziona su qualunque browser.
  //
  // "Visto" = almeno meta' del cartello sullo schermo per almeno 1 secondo.
  // Si smette di controllare quando sono stati contati tutti, o dopo 5 minuti.
  function metaSulloSchermo(el) {
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    if (getComputedStyle(el).display === 'none') return false;
    var H = window.innerHeight || document.documentElement.clientHeight;
    var W = window.innerWidth  || document.documentElement.clientWidth;
    var alto  = Math.min(r.bottom, H) - Math.max(r.top, 0);
    var largo = Math.min(r.right, W)  - Math.max(r.left, 0);
    if (alto <= 0 || largo <= 0) return false;
    return (alto * largo) / (r.height * r.width) >= 0.5;
  }

  var daGuardare = [];
  var orologio = null;

  function guardaQuando(a, idAnnuncio) {
    a.addEventListener('click', function () { conta(idAnnuncio, 'clic'); });
    a.setAttribute('data-annuncio', idAnnuncio);
    daGuardare.push({ el: a, id: idAnnuncio, da: 0 });
    if (orologio) return;
    var giri = 0;
    orologio = setInterval(function () {
      var ora = Date.now();
      for (var i = daGuardare.length - 1; i >= 0; i--) {
        var v = daGuardare[i];
        if (!metaSulloSchermo(v.el)) { v.da = 0; continue; }
        if (!v.da) { v.da = ora; continue; }
        if (ora - v.da >= 1000) {
          conta(v.id, 'vista');
          daGuardare.splice(i, 1);
        }
      }
      if (!daGuardare.length || ++giri > 600) {
        clearInterval(orologio); orologio = null;
      }
    }, 500);
  }

  function destinazione(ann) {
    return ann.link_url || (ann.impresa_id ? '/profilo-impresa.html?id=' + ann.impresa_id : '#');
  }

  // --- creazione dei riquadri ---------------------------------------------
  function creaColonna(venduti) {
    POSTI.forEach(function (v) {
      if (!document.querySelector(v.sez)) return;
      var a = document.createElement('a');
      a.className = 'ti-spazio-citta pub-link';
      a.setAttribute('data-spazio-id', v.spazio);
      a.setAttribute('data-sez', v.sez);
      a.setAttribute('data-lato', v.lato);
      a.setAttribute('data-passo', v.passo);
      a.setAttribute('data-pila', v.pila === undefined ? -1 : v.pila);
      a.style.cssText = 'position:absolute;display:none;border-radius:12px;overflow:hidden;'
        + 'z-index:5;cursor:pointer;box-shadow:0 2px 12px rgba(0,0,0,.12)';

      var ann = venduti[v.spazio];
      var loc = LOCANDINE[v.spazio];

      // 6 nov 2026: posto libero accanto alle guide -> marchio partner (Awin).
      // Chi paga resta davanti; sul telefono non si vede (stato != venduto).
      if (!ann && PARTNER_CITTA[v.spazio]) {
        vestiPartner(a, PARTNER_CITTA[v.spazio]);
        frecciaSu(a);
        document.body.appendChild(a);
        return;
      }

      // 4 nov 2026: posto libero + prova dei loghi -> il logo di un'impresa
      if (!ann && OSPITI.length) {
        vestiOspite(a, OSPITI.shift());
        bandaVendita(a, v.spazio);   // 15 nov (Alex): anche i loghi in prova dicono che lo spazio si compra
        frecciaSu(a);
        document.body.appendChild(a);
        return;
      }

      // Niente segnaposti "spazio disponibile": o c'e' un cartello pagato,
      // o c'e' una locandina di TrovaImpresa. Mai un riquadro vuoto.
      if (!ann && !loc) return;

      var im = document.createElement('img');
      im.loading = 'lazy';
      im.style.cssText = 'width:100%;height:100%;object-fit:fill;display:block';

      if (ann) {
        a.setAttribute('href', destinazione(ann));
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener noreferrer');
        a.setAttribute('data-stato', 'venduto');
        im.src = ann.logo_url;
        im.alt = 'Pubblicita';
        a.setAttribute('data-annuncio', ann.id || '');
        adattaAlloSpazio(im, ann.logo_url);
      } else {
        a.setAttribute('href', loc.link);
        a.setAttribute('rel', 'noopener');
        a.setAttribute('data-stato', 'locandina');
        a.setAttribute('data-locandina', loc.file);
        im.src = BASE_LOC + loc.file + '.svg';
        im.alt = 'TrovaImpresa';
      }

      a.appendChild(im);
      frecciaSu(a);
      if (!ann) bandaVendita(a, v.spazio); else { bandaAcquistato(a, ann); bandaImpresa(a, ann); }
      document.body.appendChild(a);
      if (ann && ann.id) guardaQuando(a, ann.id);
    });
  }

  // Le 4 locandine informative (non vendibili): stesso vestito delle altre.
  function creaExtra() {
    LOC_EXTRA.forEach(function (v) {
      if (!document.querySelector(v.sez)) return;
      var a = document.createElement('a');
      a.className = 'ti-spazio-citta';
      a.setAttribute('data-sez', v.sez);
      a.setAttribute('data-lato', v.lato);
      a.setAttribute('data-passo', v.passo);
      a.setAttribute('data-pila', -1);
      a.setAttribute('data-stato', 'locandina');
      a.setAttribute('data-locandina', v.file);
      a.setAttribute('href', v.link);
      a.setAttribute('rel', 'noopener');
      a.style.cssText = 'position:absolute;display:none;border-radius:12px;overflow:hidden;'
        + 'z-index:5;cursor:pointer;box-shadow:0 2px 12px rgba(0,0,0,.12)';
      var im = document.createElement('img');
      im.loading = 'lazy';
      im.alt = 'TrovaImpresa';
      im.src = BASE_LOC + v.file + '.svg';
      im.style.cssText = 'width:100%;height:100%;object-fit:fill;display:block';
      a.appendChild(im);
      frecciaSu(a);
      document.body.appendChild(a);
    });
  }

  // Mette la locandina in uno dei due spazi grossi in alto rimasti liberi.
  function vestiAlto(a, loc) {
    // Si controlla l'IMMAGINE vera, non l'etichetta: se qualcun altro l'ha
    // sostituita (succedeva con pubblicita-spazi.js), qui la si rimette.
    var giaMessa = a.querySelector('img[src$="' + loc.file + '.svg"]');
    if (a.getAttribute('data-locandina') === loc.file && giaMessa) return;
    a.innerHTML = '';
    a.setAttribute('data-locandina', loc.file);
    a.setAttribute('data-stato', 'locandina');
    a.setAttribute('href', loc.link);
    a.setAttribute('rel', 'noopener');
    a.removeAttribute('target');
    a.style.setProperty('padding', '0', 'important');
    a.style.setProperty('border', 'none', 'important');
    a.style.setProperty('overflow', 'hidden', 'important');
    a.style.setProperty('border-radius', '12px', 'important');
    var im = document.createElement('img');
    im.alt = 'TrovaImpresa';
    im.src = BASE_LOC + loc.file + '.svg';
    im.style.cssText = 'width:100%;height:100%;object-fit:fill;display:block';
    a.appendChild(im);
    // La freccina si aggancia all'angolo del cartello: serve che il cartello
    // abbia una posizione propria. Se ce l'ha gia' (e' il caso sul computer)
    // non si tocca niente: non si sposta un cartello che sta gia' al posto giusto.
    if (getComputedStyle(a).position === 'static') a.style.position = 'relative';
    frecciaSu(a);
    bandaVendita(a, a.getAttribute('data-spazio-id'));
  }

  // Il cartello di CHI HA PAGATO in uno dei due spazi grossi in alto.
  // Prima lo faceva js/pubblicita-spazi.js; ora sta qui insieme a tutto il
  // resto, cosi' il cliente pagante ha lo stesso trattamento ovunque:
  // immagine adattata allo spazio, freccina, viste e clic contati.
  function vestiAltoVenduto(a, ann) {
    if (a.getAttribute('data-vestito') === String(ann.id)) return;
    a.setAttribute('data-vestito', String(ann.id));
    a.innerHTML = '';
    a.setAttribute('data-stato', 'venduto');
    a.setAttribute('data-annuncio', ann.id || '');
    a.removeAttribute('data-locandina');
    a.setAttribute('href', destinazione(ann));
    a.setAttribute('target', '_blank');
    a.setAttribute('rel', 'noopener noreferrer');
    a.style.setProperty('padding', '0', 'important');
    a.style.setProperty('border', 'none', 'important');
    a.style.setProperty('overflow', 'hidden', 'important');
    a.style.setProperty('border-radius', '12px', 'important');
    var im = document.createElement('img');
    im.alt = 'Pubblicita';
    im.style.cssText = 'width:100%;height:100%;object-fit:fill;display:block';
    im.src = ann.logo_url;
    adattaAlloSpazio(im, ann.logo_url);
    a.appendChild(im);
    if (getComputedStyle(a).position === 'static') a.style.position = 'relative';
    frecciaSu(a);
    bandaAcquistato(a, ann);
    bandaImpresa(a, ann, true);   // 10 dic 2026: nome e telefono sotto la locandina grande
    if (ann.id) guardaQuando(a, ann.id);
  }

  // --- geometria: identica alla home nazionale ----------------------------
  // 1 dic 2026 (lavoro C, ok di Alex sulla foto): sui portatili (1101-1599 px)
  // Guide e Perche' erano piu' larghe delle altre sezioni (1140 e 1220 px) e
  // ai lati non avanzava posto: Medio e Piccolo sparivano (a 1536 px, cioe'
  // monitor 1920 con zoom 125%, spariva il Piccolo). Qui le si porta a 1000 px
  // come le altre sezioni, guide sempre in 4 colonne. A 1920 non cambia niente.
  // Insieme: nessun riquadro sotto MINIMA se il posto c'e' (vedi perPasso).
  function stretteColonna() {
    if (document.getElementById('ti-colonna-citta')) return;
    var st = document.createElement('style');
    st.id = 'ti-colonna-citta';
    st.textContent = '@media (min-width:1101px) and (max-width:1599px){'
      + 'body .guide-costi-home>div{max-width:1000px !important}'
      + 'body .guide-costi-home>div>div[style*="grid-template-columns"]{grid-template-columns:repeat(4,1fr) !important}'
      + 'body .why-section .why-container{max-width:1000px !important}}';
    document.head.appendChild(st);
  }
  function larghezzaSchermo() {
    return document.documentElement.clientWidth || window.innerWidth;
  }

  // larghezza VERA del riquadro visibile: contenuto piu' largo + margine
  // interno e bordo della sezione (prima si contava solo il contenuto e i
  // cartelli finivano sopra il bordo del riquadro)
  function larghezzaRiquadro(el) {
    var largo = el.getBoundingClientRect().width;
    var figli = el.children;
    if (figli.length) {
      largo = 0;
      for (var i = 0; i < figli.length; i++) {
        var w = figli[i].getBoundingClientRect().width;
        if (w > largo) largo = w;
      }
      if (!largo) return el.getBoundingClientRect().width;
      var cs = window.getComputedStyle(el);
      largo += (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0)
             + (parseFloat(cs.borderLeftWidth) || 0) + (parseFloat(cs.borderRightWidth) || 0);
    }
    return largo;
  }

  function spazioLibero(el, margine) {
    return (larghezzaSchermo() - larghezzaRiquadro(el)) / 2 - (margine === undefined ? BORDO * 2 : margine);
  }

  function sistema() {
    stretteColonna();
    var telefono = window.matchMedia(TELEFONO).matches;
    var hero = document.querySelector('.hero-inner');
    var largaOk = hero ? Math.min(LARGA, Math.round(spazioLibero(hero))) : 0;

    // i due in alto: stessa misura e stesso bordo della home nazionale
    IN_ALTO.forEach(function (id) {
      var a = document.querySelector('a.pub-link[data-spazio-id="' + id + '"]');
      if (!a) return;
      // Spazio libero: sul computer ci va la locandina di TrovaImpresa,
      // sul telefono resta vuoto (li' va solo chi ha pagato).
      if (!VENDUTI_ALTO[id]) {
        if (telefono || !LOC_ALTO[id]) { a.style.setProperty('display', 'none', 'important'); return; }
        vestiAlto(a, LOC_ALTO[id]);
      } else {
        vestiAltoVenduto(a, VENDUTI_ALTO[id]);
      }
      if (telefono) { a.style.setProperty('display', 'flex', 'important'); return; }
      if (largaOk < MINIMA) { a.style.setProperty('display', 'none', 'important'); return; }
      a.style.setProperty('display', 'flex', 'important');
      a.style.setProperty('width', largaOk + 'px', 'important');
      a.style.setProperty('max-width', largaOk + 'px', 'important');
      a.style.setProperty(id.indexOf('sx') >= 0 ? 'left' : 'right', BORDO + 'px', 'important');
    });

    var l = document.querySelectorAll('.ti-spazio-citta');

    // --- TELEFONO (8 set 2026) ---------------------------------------------
    // Sotto i 1100 px ai lati non avanza niente: prima il cartello di chi
    // aveva pagato spariva del tutto. Ora scende DENTRO la pagina, largo
    // quanto lo schermo, subito dopo la sezione a cui e' ancorato sul
    // computer: chi compra all'altezza di "Scegli la categoria" si vede li'.
    // Stessa soluzione gia' collaudata il 6 set in js/spazi-laterali.js.
    if (telefono) {
      cssTelefono();
      for (var t = 0; t < l.length; t++) {
        var el = l[t];
        // sul telefono solo chi ha pagato: le locandine restano al computer
        if (el.getAttribute('data-stato') !== 'venduto') {
          el.style.setProperty('display', 'none', 'important');
          continue;
        }
        var sz = document.querySelector(el.getAttribute('data-sez'));
        if (!sz) { el.style.display = 'none'; continue; }
        if (el.getAttribute('data-in-pagina') !== '1') {
          el.setAttribute('data-in-pagina', '1');
          el.removeAttribute('style');
          el.className = 'ti-spazio-citta ti-spazio-tel pub-link ti-cliccabile';
          sz.insertAdjacentElement('afterend', el);
          frecciaSu(el);
        }
      }
      return;
    }
    // Si torna al computer (o si allarga la finestra): i cartelli tornano ai lati.
    for (var t2 = 0; t2 < l.length; t2++) {
      if (l[t2].getAttribute('data-in-pagina') === '1') {
        l[t2].removeAttribute('data-in-pagina');
        l[t2].className = 'ti-spazio-citta pub-link';
        l[t2].style.cssText = 'position:absolute;display:none;border-radius:12px;'
          + 'overflow:hidden;z-index:5;cursor:pointer;box-shadow:0 2px 12px rgba(0,0,0,.12)';
        document.body.appendChild(l[t2]);
      }
    }

    var bordoComune = BORDO;
    var precedente = largaOk;
    var perPasso = {};
    for (var p = 1; p <= 5; p++) {
      var spazio = 99999;
      for (var k = 0; k < l.length; k++) {
        if (parseInt(l[k].getAttribute('data-passo'), 10) !== p) continue;
        var sz = document.querySelector(l[k].getAttribute('data-sez'));
        // la misura venduta non si restringe: si toglie solo il margine minimo
        if (sz) spazio = Math.min(spazio, Math.round(spazioLibero(sz, BORDO_MIN + DISTANZA_MIN)));
      }
      if (spazio === 99999) { perPasso[p] = 0; continue; }
      perPasso[p] = Math.max(0, Math.min(spazio, Math.max(MINIMA, Math.round(precedente * SCALINO))));
      if (perPasso[p] >= MINIMA) precedente = perPasso[p];
    }

    for (var i = 0; i < l.length; i++) {
      var a = l[i];
      var sez = document.querySelector(a.getAttribute('data-sez'));
      var passo = parseInt(a.getAttribute('data-passo'), 10) || 1;
      var L = perPasso[passo] || 0;
      if (!sez || telefono || L < MINIMA) { a.style.display = 'none'; continue; }
      var H = Math.round(L * 260 / 400);
      var r = sez.getBoundingClientRect();
      var centro = r.top + window.scrollY + r.height / 2;
      var pila = parseInt(a.getAttribute('data-pila'), 10);
      a.style.display = 'block';
      a.style.width = L + 'px';
      a.style.height = H + 'px';
      // 9 dic 2026: altezza VERA del cartello = immagine + fascia (32) + nome
      // sotto (schede ospite). Prima la pila contava solo l'immagine e i due
      // cartelli si coprivano.
      var Ht = H + (a.querySelector('.ti-vendi') ? 32 : 0);
      var nomeSotto = a.querySelector('.ti-nome-sotto');
      if (nomeSotto) Ht += nomeSotto.offsetHeight + 6;
      var top = centro - Ht / 2;
      if (pila === 0) top = centro - 7 - Ht;
      if (pila === 1) top = centro + 7;
      a.style.top = Math.round(top) + 'px';
      var lib = (larghezzaSchermo() - larghezzaRiquadro(sez)) / 2;
      var bordo = Math.max(BORDO_MIN, Math.min(BORDO, Math.floor(lib - L - DISTANZA_MIN)));
      if (bordo < bordoComune) bordoComune = bordo;
    }

    // TUTTI alla stessa distanza dal bordo (la piu' stretta che serve): stessa
    // colonna della home, la misura venduta non cambia mai
    for (var j = 0; j < l.length; j++) {
      var c = l[j];
      if (c.style.display === 'none') continue;
      if (c.getAttribute('data-lato') === 'sx') { c.style.left = bordoComune + 'px'; c.style.right = 'auto'; }
      else { c.style.right = bordoComune + 'px'; c.style.left = 'auto'; }
    }
    if (largaOk >= MINIMA) {
      IN_ALTO.forEach(function (id) {
        var h = document.querySelector('a.pub-link[data-spazio-id="' + id + '"]');
        if (h && h.style.display !== 'none') {
          h.style.setProperty(id.indexOf('sx') >= 0 ? 'left' : 'right', bordoComune + 'px', 'important');
        }
      });
    }
  }
})();
