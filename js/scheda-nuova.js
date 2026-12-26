/* =====================================================================
   21 dic 2026 — LA SCHEDA NUOVA, COME UN MINI SITO (profilo-impresa.html)
   Prende la scheda di sempre e la rimette in ordine: prima i lavori, poi cosa
   fa, chi e', recensioni, contatti. I moduli (preventivo, chat, recensioni) sono
   gli stessi di prima, solo spostati: qui non si rifa' niente di loro.

   Le scelte dell'impresa stanno in imprese.personalizzazione.scheda:
     { colore, car, bordi:'con'|'vetro', alto:'foto'|'meta'|'colore', frase,
       sez:[['lavori',1],...], prima:{ <id foto>: url } }
   Chi non ha scelto niente ha la scheda gia' bella coi suoi dati.
   ⛔ Le recensioni si possono spostare ma NON nascondere: servono al cliente.

   La stessa pagina fa da anteprima viva dentro «Crea il tuo profilo»
   (crea-profilo.html): con ?crea=1, e solo dentro una cornice di trovaimpresa,
   i dati arrivano dalla pagina madre invece che dal database.
   ===================================================================== */
(function () {
  var P = {
    doc: '<path d="M7 3h7l4 4v14H7zM10 12h5M10 16h5"/>', msg: '<path d="M4 5h16v11H9l-5 4z"/>',
    pos: '<path d="M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    fr: '<path d="M5 12h14M13 6l6 6-6 6"/>', ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>'
  };
  function ic(k) { return '<svg class="sni" viewBox="0 0 24 24" aria-hidden="true">' + P[k] + '</svg>'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(id) { return document.getElementById(id); }
  function http(u) { return /^https?:\/\//i.test(String(u || '')) ? String(u) : ''; }

  /* le parti che l'impresa puo' spostare (e, tranne le recensioni, nascondere) */
  window.SN_SEZIONI = [['lavori', 'I nostri lavori'], ['servizi', 'Cosa facciamo'], ['prezzi', 'I nostri prezzi'], ['chi', 'Chi siamo'], ['video', 'I nostri video'], ['rec', 'Recensioni'], ['cert', 'Certificazioni'], ['dove', 'Dove siamo']];
  window.snSezioni = function (salvate) {
    var chiavi = window.SN_SEZIONI.map(function (s) { return s[0]; }), out = [];
    (Array.isArray(salvate) ? salvate : []).forEach(function (s) {
      if (Array.isArray(s) && chiavi.indexOf(s[0]) >= 0 && !out.some(function (x) { return x[0] === s[0]; })) out.push([s[0], s[0] === 'rec' || s[1] ? 1 : 0]);
    });
    chiavi.forEach(function (k, n) { if (!out.some(function (x) { return x[0] === k; })) out.splice(Array.isArray(salvate) && salvate.length ? out.length : n, 0, [k, 1]); });
    return out;
  };
  /* dove sta ogni parte nella pagina di sempre */
  var DOVE = { lavori: ['card-foto-lavori'], servizi: ['sn-servizi'], prezzi: ['card-prezzi-impresa'], chi: ['card-info'], video: ['card-video-lavori'], rec: ['recensioni'], cert: ['card-certificazioni', 'card-prodotti-marchi', 'card-vetrina-prodotti'], dove: ['card-mappa-profilo'] };

  var D = null, S = {}, pronto = false, tutte = false;

  function titolo(id, testo) {
    var c = $(id), t = c && c.querySelector('.card-title'); if (t) t.textContent = testo;
  }
  function prof() { return !!window._incaricoProf; }
  function cta(cls, testo) { return '<button type="button" class="sn-cta ' + (cls || '') + '" data-sn="prev">' + ic('doc') + testo + '</button>'; }

  /* una volta sola: si costruiscono i pezzi nuovi e si spostano quelli vecchi */
  function monta() {
    if (pronto) return; pronto = true;
    var col = document.querySelector('.col-sinistra'), info = $('card-info');
    var sv = document.createElement('div'); sv.className = 'card'; sv.id = 'sn-servizi';
    sv.innerHTML = '<div class="card-title">Cosa facciamo</div>';
    ['info-mestieri-wrap', 'info-prest-wrap', 'info-spec-wrap'].forEach(function (i) { var e = $(i); if (e) sv.appendChild(e); });
    col.appendChild(sv);
    /* recensioni: prima si leggono, il modulo si apre col pulsante */
    var rec = $('recensioni'), altri = $('rec-altri'), form = $('rec-tab-form');
    if (rec && altri && form) {
      rec.insertBefore(altri, form); altri.classList.remove('card');
      var b = document.createElement('button'); b.type = 'button'; b.className = 'sn-lk'; b.id = 'sn-apri-rec'; b.dataset.sn = 'rec';
      b.innerHTML = 'Lascia la tua recensione ' + ic('fr'); rec.insertBefore(b, form);
      form.classList.add('sn-nas');
      if (location.hash === '#recensioni') apriRec();
    }
    /* chat: si apre col pulsante, o da sola se la conversazione c'e' gia' */
    var chat = $('card-chat-impresa'), fin = $('chat-window');
    if (chat && fin) {
      chat.classList.add('sn-nas');
      var guarda = function () { if (fin.style.display !== 'none') chat.classList.remove('sn-nas'); };
      guarda(); new MutationObserver(guarda).observe(fin, { attributes: true, attributeFilter: ['style'] });
    }
    var fine = document.createElement('div'); fine.className = 'sn-fine'; fine.id = 'sn-fine';
    fine.innerHTML = '<h2>Hai un lavoro da fare?</h2>' + cta('', prof() ? 'Affida un incarico' : 'Chiedi un preventivo') + '<button type="button" class="sn-cta bianco" data-sn="chat">' + ic('msg') + (prof() ? 'Scrivi al professionista' : 'Scrivi all’impresa') + '</button>';
    col.appendChild(fine);
    /* in alto: il preventivo per primo */
    var hc = $('hero-contatti');
    if (hc) { hc.classList.remove('vuoto'); hc.insertAdjacentHTML('afterbegin', cta('', prof() ? 'Affida un incarico' : 'Chiedi un preventivo')); }
    var nome = $('profile-name');
    if (nome) nome.insertAdjacentHTML('afterend', '<p class="sn-frase" id="sn-frase" hidden></p>');
    /* valutazione e recensioni si vedono solo quando c'e' un numero vero */
    var num = $('hero-num');
    if (num) {
      var conta = function () {
        var n = 0;
        num.querySelectorAll('.hn').forEach(function (h) { var v = h.querySelector('.hn-n').textContent.trim(), no = !v || v === '—' || v === '0'; if (h.classList.contains('sn-no') !== no) h.classList.toggle('sn-no', no); if (!no) n++; });
        if (num.classList.contains('sn-no') !== !n) num.classList.toggle('sn-no', !n);
      };
      conta(); new MutationObserver(conta).observe(num, { subtree: true, childList: true, characterData: true });
      var et = $('stat-anni') && $('stat-anni').parentNode.querySelector('.hn-l'); if (et) et.textContent = 'anni di lavoro';
    }
    /* sul telefono la barra in fondo compare quando i pulsanti in alto non si vedono piu' */
    if (hc && window.IntersectionObserver) new IntersectionObserver(function (v) { document.body.classList.toggle('sn-su', v[0].isIntersecting); }, { rootMargin: '0px 0px -10px 0px' }).observe(hc);
    /* le carte che arrivano dopo (prezzi, video, mappa) si accendono da sole: si rifanno le fasce */
    
    ['card-prezzi-impresa', 'card-video-lavori', 'card-foto-lavori', 'card-mappa-profilo', 'card-certificazioni', 'card-prodotti-marchi', 'card-vetrina-prodotti', 'card-guide-prezzi'].forEach(function (i) { var e = $(i); if (e) new MutationObserver(fasce).observe(e, { attributes: true, attributeFilter: ['style'] }); });
    titolo('card-foto-lavori', prof() ? 'I miei lavori' : 'I nostri lavori'); titolo('card-info', 'Chi siamo'); titolo('recensioni', 'Recensioni');
    titolo('card-prezzi-impresa', 'I nostri prezzi'); titolo('card-mappa-profilo', 'Dove siamo'); titolo('card-video-lavori', 'I nostri video'); titolo('scrivi-title', '');
    if (info) { var l = info.querySelector('#info-desc-wrap .info-label'); if (l) l.classList.add('sn-nas'); }
  }

  function apriRec() { var f = $('rec-tab-form'), b = $('sn-apri-rec'); if (f) f.classList.remove('sn-nas'); if (b) b.classList.add('sn-nas'); }

  /* 26 dic 2026 — marche e lavori particolari, dentro «Cosa facciamo» (js/sa-fare.js) */
  function saFare() {
    var sv = $('sn-servizi'), v = window.SaFare && window.SaFare.leggi(D && D.sa_fare); if (!sv || !v) return;
    [['sn-lav', 'Lavori particolari', v.lavori.map(function (l) { return '<div class="cat"><span></span> ' + esc(l) + '</div>'; }).join('')],
     ['sn-mar', 'Marche su cui lavoriamo', Object.keys(v.marche).map(function (k) { return '<div class="sn-ma"><b>' + esc(window.SaFare.COSE[k][0]) + '</b><span>' + esc(v.marche[k][0] === '*' ? 'Tutte le marche' : v.marche[k].join(', ')) + '</span></div>'; }).join('')]].forEach(function (x) {
      var e = $(x[0]); if (!e) { e = document.createElement('div'); e.className = 'info-section'; e.id = x[0]; sv.appendChild(e); }
      e.style.display = x[2] ? '' : 'none'; e.innerHTML = '<div class="info-label">' + (prof() && x[0] === 'sn-mar' ? 'Marche su cui lavoro' : x[1]) + '</div><div class="' + (x[0] === 'sn-lav' ? 'cats' : 'sn-mm') + '">' + x[2] + '</div>';
    });
  }
  /* l'ordine delle parti */
  function ordina() {
    var col = document.querySelector('.col-sinistra'), lista = window.snSezioni(S.sez), fuori = [];
    lista.forEach(function (s) { DOVE[s[0]].forEach(function (id) { var e = $(id); if (!e) return; e.classList.toggle('sn-nas', !s[1]); fuori.push(e); }); });
    var cp = document.querySelector('.contacts-card'); if (cp) fuori.push(cp);
    ['card-guide-prezzi', 'card-chat-impresa', 'sn-fine'].forEach(function (id) { var e = $(id); if (e) fuori.push(e); });
    /* si spostano solo se l'ordine e' cambiato: la mappa e la chat non si ricaricano per niente */
    var ora = Array.prototype.filter.call(col.children, function (e) { return fuori.indexOf(e) >= 0; });
    if (ora.length !== fuori.length || ora.some(function (e, i) { return e !== fuori[i]; })) fuori.forEach(function (e) { col.appendChild(e); });
    fasce();
  }
  /* una fascia bianca e una colorata, contando solo le parti che si vedono */
  function fasce() {
    var col = document.querySelector('.col-sinistra'), n = 0; if (!col) return;
    var sv = $('sn-servizi');
    if (sv) {
      var g = ['info-mestieri-wrap', 'info-prest-wrap', 'info-spec-wrap', 'sn-lav', 'sn-mar'].map($).filter(function (e) { return e && e.style.display !== 'none'; });
      sv.style.display = g.length ? '' : 'none';
      /* un gruppo solo: il titolo grande basta */
      g.forEach(function (e) { var l = e.querySelector('.info-label'); if (l) l.classList.toggle('sn-nas', g.length === 1); });
      sv.querySelectorAll('.cat > span:first-child').forEach(function (e) { if (!e.dataset.sni) { e.dataset.sni = '1'; e.innerHTML = ic('ok'); } });
    }
    Array.prototype.forEach.call(col.children, function (e) {
      if (e.id === 'sn-fine' || e.classList.contains('riga-rec') || getComputedStyle(e).display === 'none') return;
      var pari = n++ % 2 === 1; if (e.classList.contains('sn-pari') !== pari) e.classList.toggle('sn-pari', pari);
    });
  }

  /* ---- colori, scritte e parte in alto: si puo' rifare quante volte si vuole ---- */
  function veste() {
    var pers = (D && D.personalizzazione) || {}, b = document.body, h = $('hero-section');
    var colore = S.colore, asp = S;
    /* chi aveva gia' scelto un colore in «Personalizza pannello» (tolto il 24 dic 2026) lo tiene */
    if (!colore && /^#[0-9a-f]{6}$/i.test(pers.colore_header || '')) { colore = 'mio'; asp = { mio: { c1: pers.colore_header, c2: '#ff8800' } }; }
    var V = window.sitoVariabili(colore || 'blu', asp), F = window.SITO_CARATTERI[S.car] || window.SITO_CARATTERI.moderno;
    Object.keys(V).forEach(function (k) { b.style.setProperty(k, V[k]); });
    b.style.setProperty('--ft', F.tit); b.style.setProperty('--fp', F.peso);
    var f = $('sn-font'); if (!f) { f = document.createElement('style'); f.id = 'sn-font'; document.head.appendChild(f); }
    var css = window.sitoCaratteriCss(window.SITO_CARATTERI[S.car] ? S.car : 'moderno'); if (f.textContent !== css) f.textContent = css;
    b.classList.toggle('sn-vetro', S.bordi === 'vetro');
    if (S.bordi === 'vetro' && h && !h.querySelector('.sn-goccia')) h.insertAdjacentHTML('beforeend', '<i class="sn-goccia sg1" aria-hidden="true"></i><i class="sn-goccia sg2" aria-hidden="true"></i>');
    var n = $('profile-name'); ['font-family', 'color'].forEach(function (p) { n.style.removeProperty(p); });
    var fr = $('sn-frase'); if (fr) { fr.textContent = String(S.frase || '').slice(0, 90); fr.hidden = !fr.textContent; }
    /* senza logo: le iniziali, coi colori scelti */
    var av = $('avatar-wrap');
    if (av && !av.querySelector('img')) {
      var ini = (n.textContent || '').replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/).slice(0, 2).map(function (w) { return w[0] || ''; }).join('').toUpperCase();
      if (ini) { av.textContent = ini; av.classList.add('sn-ini'); av.style.display = ''; }
    }
    var ct = $('profile-city');
    if (ct && D) { var lu = [D.citta, (D.provincia && String(D.provincia).toLowerCase() !== String(D.citta || '').toLowerCase()) ? D.provincia : ''].filter(Boolean).join(', '); if (lu) ct.innerHTML = '<span>' + ic('pos') + esc(lu) + '</span>'; }
    copertina();
  }
  /* la copertina dell'impresa; se non l'ha messa, la sua prima foto; se non ha foto, solo colore */
  function copertina() {
    var pers = (D && D.personalizzazione) || {}, hc = $('hero-cover'), h = $('hero-section'), b = document.body;
    var sua = http(pers.banner_url) || http(D && D.foto_copertina_url), u = sua || ((window.fotoLavori || [])[0] || {}).u || '';
    var alto = u ? (S.alto === 'meta' || S.alto === 'colore' ? S.alto : 'foto') : 'colore';
    ['foto', 'meta', 'colore'].forEach(function (k) { b.classList.toggle('sn-' + k, k === alto); });
    h.classList.toggle('sn-cop', !!u && alto !== 'colore');
    hc.classList.toggle('ha-copertina', !!u);
    if (u) {
      var v = 'url("' + u.replace(/["\\\n]/g, encodeURIComponent) + '")'; if (hc.dataset.u !== u) { hc.style.backgroundImage = v; hc.dataset.u = u; }
      var dove = sua ? window._posSicura(pers.banner_pos) : 'center', ci = hc.querySelector('.cover-img'); hc.style.backgroundPosition = dove; if (ci) ci.style.backgroundPosition = dove;
      window.sitoFormaFoto(hc, u);
    }
  }

  /* ---- le foto dei lavori: grandi, col prima e dopo ---- */
  window.snFoto = function () {
    var g = $('foto-lavori-grid'), L = window.fotoLavori || []; if (!g || !L.length || !document.body.classList.contains('sn')) return;
    var pr = (S.prima && typeof S.prima === 'object') ? S.prima : {}, quante = tutte ? L.length : Math.min(L.length, 6);
    g.classList.toggle('uno', L.length === 1);
    g.innerHTML = L.slice(0, quante).map(function (l, i) {
      var t = l.titolo || '', p = http(pr[l.id]);
      var foto = p
        ? '<div class="sn-pd"><img src="' + esc(l.u) + '" alt="' + esc((t || 'Lavoro') + ', dopo') + '" loading="lazy"><div class="a"><img src="' + esc(p) + '" alt="' + esc((t || 'Lavoro') + ', prima') + '" loading="lazy"></div><div class="l"></div><em class="p">Prima</em><em class="d">Dopo</em><input type="range" min="0" max="100" value="50" aria-label="' + esc('Prima e dopo' + (t ? ': ' + t : '')) + '"></div>'
        : '<button type="button" class="sn-f" data-sn="foto" data-n="' + i + '" aria-label="' + esc('Ingrandisci ' + (t || 'la foto')) + '"><img src="' + esc(l.u) + '" alt="' + esc(t || 'Lavoro') + '" loading="lazy"></button>';
      return '<article>' + foto + (t ? '<h3 class="sn-tit">' + esc(t) + '</h3>' : '') + (l.descrizione ? '<p class="sn-des">' + esc(l.descrizione) + '</p>' : '') +
        '<button type="button" class="sn-lk" data-sn="cosi" data-n="' + i + '">Voglio un lavoro così ' + ic('fr') + '</button></article>';
    }).join('');
    var c = $('card-foto-lavori'), m = $('sn-piu');
    if (L.length > quante) { if (!m) { m = document.createElement('button'); m.type = 'button'; m.id = 'sn-piu'; m.className = 'sn-cta sn-piu'; m.dataset.sn = 'tutte'; c.appendChild(m); } m.textContent = 'Vedi tutte le ' + L.length + ' foto'; }
    else if (m) m.remove();
    copertina(); fasce();
  };

  /* «Voglio un lavoro così»: apre la richiesta di sempre, col lavoro gia' scritto */
  function cosi(i) {
    var l = (window.fotoLavori || [])[i]; if (!l || typeof window.apriRichiesta !== 'function') return;
    window.apriRichiesta();
    var campo = $(prof() ? 'inc-note' : 'prev-descrizione'), frase = 'Vorrei un lavoro come questo: ' + (l.titolo ? '«' + l.titolo + '»' : 'la foto numero ' + (i + 1) + ' della vostra scheda') + '.';
    if (!campo) return;
    var v = campo.value.trim();
    if (!v || /^Vorrei un lavoro come questo: [^\n]*$/.test(v)) { campo.value = frase + '\n'; campo.dispatchEvent(new Event('input', { bubbles: true })); }
  }

  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-sn]');
    if (window.snAnteprima && !(b && (b.dataset.sn === 'tutte')) && !(ev.target.type === 'range')) { ev.preventDefault(); ev.stopPropagation(); return; }
    if (!b) return;
    var k = b.dataset.sn;
    if (k === 'prev') window.apriRichiesta();
    else if (k === 'cosi') cosi(+b.dataset.n);
    else if (k === 'foto') window.apriLightbox(+b.dataset.n);
    else if (k === 'tutte') { tutte = true; window.snFoto(); }
    else if (k === 'rec') { apriRec(); $('rec-tab-form').scrollIntoView({ block: 'start', behavior: 'smooth' }); }
    else if (k === 'chat') { var c = $('card-chat-impresa'); c.classList.remove('sn-nas'); fasce(); c.scrollIntoView({ block: 'start', behavior: 'smooth' }); }
  }, true);
  document.addEventListener('input', function (ev) { if (ev.target.type === 'range' && ev.target.parentNode.classList.contains('sn-pd')) ev.target.parentNode.style.setProperty('--x', ev.target.value + '%'); });

  /* la chiama caricaProfilo quando i dati ci sono */
  window.schedaNuova = function (d) {
    try {
      if (!d || d.tipo === 'negozio' || !window.sitoVariabili) return;
      D = d; var s = (d.personalizzazione || {}).scheda; S = (s && typeof s === 'object') ? s : {};
      document.body.classList.add('sn');
      monta(); veste(); if (window.snExtra) window.snExtra(); saFare(); ordina(); window.snFoto();
      if (typeof window.adattaNomeHero === 'function') window.adattaNomeHero();
    } catch (e) { console.error('scheda nuova:', e); }
  };

  /* ---- anteprima viva dentro «Crea il tuo profilo» ---- */
  var dentro = false; try { dentro = window.parent !== window && window.parent.location.origin === location.origin; } catch (e) {}
  if (dentro && new URLSearchParams(location.search).get('crea') === '1') {
    window.__barraUnica = 1; window.__menuAree = 1;   /* niente barra del sito dentro l'anteprima */
    document.addEventListener('DOMContentLoaded', function () { document.body.classList.add('sn-crea'); });
    var primo; window.snAnteprima = new Promise(function (r) { primo = r; });
    var foto = function (L) { window.fotoLavori = (L || []).filter(function (l) { return http(l.u); }); window.fotoLavoriUrls = window.fotoLavori.map(function (l) { return l.u; }); };
    /* 22 dic 2026: anche prezzi e video arrivano dalla pagina madre. Si ridisegnano solo se cambiano,
       se no i filmati ricomincerebbero a ogni lettera scritta */
    var visti = {}, metti = function (k, v, fn) { var t = JSON.stringify(v || []); if (visti[k] === t || typeof window[fn] !== 'function') return; visti[k] = t; window[fn](v || []); }, ultimo = null;
    window.snExtra = function () { if (ultimo) { metti('prezzi', ultimo.prezzi, 'mostraPrezziImpresa'); metti('video', ultimo.video, 'mostraVideoLavori'); } };
    window.addEventListener('message', function (ev) {
      if (ev.origin !== location.origin || ev.source !== window.parent || !ev.data || ev.data.ti !== 'sn') return;
      var m = ultimo = ev.data; window._snLavori = m.lavori;
      if (primo) { primo(m.d); primo = null; if (!D) return; }
      if (!D) return;
      foto(m.lavori);
      var c = $('card-foto-lavori'); c.style.display = window.fotoLavori.length ? '' : 'none';
      $('profile-name').textContent = m.d.nome_attivita || m.d.nome || 'Scheda impresa';
      var av = $('avatar-wrap'), im = av.querySelector('img'), lg = http(m.d.logo_url);
      if (lg) { if (!im) { av.innerHTML = '<img alt="logo">'; av.classList.remove('sn-ini'); av.style.display = ''; im = av.firstChild; } if (im.getAttribute('src') !== lg) im.src = lg; im.style.objectPosition = window._posSicura((m.d.personalizzazione || {}).logo_pos); }
      else if (av.classList.contains('sn-ini')) av.textContent = '';
      $('profile-desc').textContent = m.d.descrizione || ''; $('info-desc-wrap').style.display = m.d.descrizione ? '' : 'none';
      window.schedaNuova(m.d);
      if (m.vai) { var e = m.vai === 'su' ? document.body : $(DOVE[m.vai] && DOVE[m.vai][0]); if (e) e.scrollIntoView({ block: 'start' }); }
    });
    window.parent.postMessage({ ti: 'sn-pronta' }, location.origin);
  }
})();
