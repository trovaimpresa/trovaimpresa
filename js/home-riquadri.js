/* =====================================================================
   HOME DEI PANNELLI — I DUE RIQUADRI (18 dic 2026, deciso con Alex)
   Caricato DOPO js/home-ordine.js in pannello-impresa / -artigiano / -professionisti.

   Prima tutte le voci avevano la stessa misura e lo stesso colore e
   «sembravano di poca importanza». Adesso stanno in DUE riquadri grandi
   affiancati, con dentro un elenco che scorre, come «Crescere» (Forum + Lavoro):
     1. I TUOI CLIENTI   preventivi · messaggi · contatti · visite · Emilia
     2. LA TUA VETRINA   guarda la tua pagina · modifica la tua pagina · recensioni · QR
   22 dic 2026 (deciso con Alex): foto, prezzi, video e pagina accesa/spenta si
   fanno dentro «Modifica la tua pagina» (crea-profilo.html); «Personalizza
   pannello» sta sulla copertina; «Visibile nella tua citta'» e' diventata il
   pulsante «Cerca nella tua citta'» nella riga delle visite. Le sezioni vecchie
   (sec-foto-lavori, sec-prezzi, sec-video) restano nella pagina ma chi le chiama
   finisce in crea-profilo.html: vedi DENTRO_PAGINA qui sotto.
   Le cose che portano lavoro hanno il numero GRANDE e il colore:
   rosso se un cliente aspetta, arancione per contatti e visite.

   ⛔ NON crea funzioni nuove: ogni pulsante CLICCA la carta vecchia
   (nascosta, non cancellata), cosi' si aprono le stesse finestre di prima.
   ⛔ I numeri si leggono dalle carte vecchie (che i loro script continuano
   a riempire) e si ricopiano qui ogni volta che cambiano.
   ⛔ Zero non si scrive: trattino e una frase (regola del 2 set 2026).
   ===================================================================== */
(function () {
  'use strict';
  var sec = document.getElementById('sec-dashboard');
  if (!sec || window.__homeRiquadri) return;
  window.__homeRiquadri = true;

  var css = [
    '#ho-due{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:26px;margin:0 0 26px;align-items:stretch}',
    '@media(max-width:1100px){#ho-due{grid-template-columns:minmax(0,1fr)}}',
    '.hr{min-width:0;box-sizing:border-box;display:flex;flex-direction:column;background-color:#0a2a4d;background-image:linear-gradient(rgba(255,255,255,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.05) 1px,transparent 1px),radial-gradient(600px 300px at 92% 0%,rgba(0,102,255,.45),transparent 70%);background-size:34px 34px,34px 34px,auto;border-radius:20px;padding:28px 30px 26px;box-shadow:0 10px 28px rgba(10,42,77,.16);color:#fff}',
    '.hr-testa h3{font-family:"Playfair Display",Georgia,serif;font-size:2.1rem;line-height:1.15;color:#fff;margin:0 0 6px;display:flex;align-items:center;gap:12px;flex-wrap:wrap}',
    '.hr-testa p{color:#cfe0f7;font-size:18px;margin:0}',
    '.hr-pill{background:#e53935;color:#fff;font-family:inherit;font-weight:800;font-size:16px;border-radius:14px;padding:4px 12px}',
    '.hr-lista{flex:1;max-height:600px;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;margin-top:18px;display:grid;grid-template-columns:minmax(0,1fr);align-content:start;gap:12px;padding-right:4px}',
    '.hr-r{display:flex;align-items:center;gap:16px;padding:16px 18px;background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.22);border-radius:16px;min-width:0;cursor:pointer}',
    '.hr-r:hover{background:rgba(255,255,255,.14)}',
    '.hr-r.rosso{border:2px solid #ff5a4f;background:rgba(229,57,53,.18)}',
    '.hr-r.arancio{border-left:8px solid #ff8800}',
    '.hr-ic{flex:none;width:52px;height:52px;border-radius:50%;background:rgba(255,255,255,.12);display:flex;align-items:center;justify-content:center;font-size:26px}',
    '.hr-ic.em{background:#ff8800;color:#fff;font-family:"Playfair Display",Georgia,serif;font-weight:800;font-size:28px}',
    '.hr-n{flex:none;min-width:64px;text-align:center;font-size:46px;line-height:1;font-weight:800;color:#fff}',
    '.hr-r.rosso .hr-n{color:#ff6b61}.hr-r.arancio .hr-n{color:#ff9d2e}',
    '.hr-tx{flex:1;min-width:0}',
    '.hr-tx b{display:block;font-size:21px;color:#fff;line-height:1.25}',
    '.hr-tx small{display:block;font-size:17px;color:#cfe0f7;margin-top:3px;line-height:1.35}',
    '.hr-btns{flex:none;display:flex;gap:10px;flex-wrap:wrap;justify-content:flex-end}',
    '.hr-b{font:inherit;font-size:17px;font-weight:800;border-radius:12px;padding:12px 20px;cursor:pointer;white-space:nowrap;text-decoration:none;border:2px solid rgba(255,255,255,.7);background:transparent;color:#fff}',
    '.hr-b:hover{background:rgba(255,255,255,.12)}',
    '.hr-b.pieno{background:#ff8800;border-color:#ff8800;color:#fff}.hr-b.pieno:hover{background:#e67a00}',
    '.hr-b.rosso{background:#e53935;border-color:#e53935}',
    '.hr-b.wa{background:#25d366;border-color:#25d366;color:#0a2a4d}',
    /* riga grande: le visite e chiedi una recensione, con piu' pulsanti sotto */
    '.hr-r.largo{flex-wrap:wrap}.hr-r.largo .hr-btns{flex:0 0 100%;justify-content:flex-start;padding-left:80px}',
    '.hr-url{display:block;font-size:16px;color:#a9c9f5;word-break:break-all;margin-top:4px;text-decoration:underline}',
    '@media(max-width:600px){.hr{padding:20px 14px}.hr-testa h3{font-size:1.7rem}.hr-r{flex-wrap:wrap;padding:14px}.hr-n{font-size:40px;min-width:52px}.hr-btns,.hr-r.largo .hr-btns{flex:0 0 100%;padding-left:0}.hr-b{flex:1;text-align:center}.hr-lista{max-height:560px}.hr-ic{display:none}.hr-r.largo .hr-btns{padding-left:0}}',
    /* le carte vecchie: nascoste (non cancellate) */
    '#ho-z2 > #ho-oggi-riga,#ho-z2 > #ho-coppia,#ho-z2 > #cr-card,#ho-z2 > .dash-stats,#ho-z2 > .dash-quick-grid{display:none !important}',
    '#ho-tutto #ho-z2 > .ho-tit{display:none}'
  ].join('');
  var st = document.createElement('style'); st.id = 'hr-css'; st.textContent = css; document.head.appendChild(st);

  function $(s, r) { return (r || document).querySelector(s); }
  function carta(id) { return $('[data-card-id="' + id + '"]'); }
  function testo(el) { return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
  function visibile(el) { return !!(el && el.style.display !== 'none' && getComputedStyle(el).display !== 'none'); }
  function numBadge(id) { var b = document.getElementById(id); if (!visibile(b)) return 0; var n = parseInt(testo(b), 10); return isNaN(n) ? 0 : n; }

  function btn(t, cls, fn) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'hr-b' + (cls ? ' ' + cls : ''); b.textContent = t;
    b.addEventListener('click', function (e) { e.stopPropagation(); fn(); });
    return b;
  }
  function clic(sel) { return function () { var el = typeof sel === 'string' ? $(sel) : sel(); if (el) el.click(); }; }
  function riga(k, ic, icCls) {
    var r = document.createElement('div'); r.className = 'hr-r'; r.setAttribute('data-k', k);
    r.innerHTML = '<div class="hr-ic' + (icCls ? ' ' + icCls : '') + '">' + ic + '</div><div class="hr-n"></div><div class="hr-tx"><b></b><small></small></div><div class="hr-btns"></div>';
    return r;
  }
  function riquadro(id, titolo, sotto) {
    var d = document.createElement('div'); d.className = 'hr'; d.id = id;
    d.innerHTML = '<div class="hr-testa"><h3><span></span></h3><p></p></div><div class="hr-lista"></div>';
    d.querySelector('h3 span').textContent = titolo; d.querySelector('p').textContent = sotto;
    return d;
  }

  var due = document.createElement('div'); due.id = 'ho-due';
  var R1 = riquadro('hr-clienti', 'I tuoi clienti', 'Chi ti cerca e chi aspetta una risposta');
  var R2 = riquadro('hr-vetrina', 'La tua pagina', 'Quello che i clienti vedono di te');
  due.appendChild(R1); due.appendChild(R2);
  var L1 = R1.querySelector('.hr-lista'), L2 = R2.querySelector('.hr-lista');

  /* ---------- 1. I TUOI CLIENTI ---------- */
  var rPrev = riga('prev', '📄'); rPrev.addEventListener('click', clic(function () { return carta('preventivi-illimitati'); }));
  rPrev.querySelector('.hr-btns').appendChild(btn('Rispondi', 'pieno', clic(function () { return carta('preventivi-illimitati'); })));
  var rMsg = riga('msg', '💬'); rMsg.addEventListener('click', clic(function () { return carta('messaggi'); }));
  rMsg.querySelector('.hr-btns').appendChild(btn('Leggi', 'pieno', clic(function () { return carta('messaggi'); })));
  var rCon = riga('con', '📞'); rCon.classList.add('arancio');
  var apriCon = function () { if (typeof apriModalContatti === 'function') apriModalContatti(); };
  rCon.addEventListener('click', apriCon);
  rCon.querySelector('.hr-btns').appendChild(btn('Vedi chi', '', apriCon));
  var rVis = riga('vis', '👀'); rVis.classList.add('arancio', 'largo'); rVis.style.cursor = 'default';
  var bv = rVis.querySelector('.hr-btns');
  bv.appendChild(btn('Copia il messaggio', 'pieno', clic(function () { var c = $('#cv-card .cv-btns'); return c && c.children[0]; })));
  var bDove = btn('Vedi dove compari', '', clic(function () { var c = $('#cv-card .cv-btns'); return c && c.children[2]; }));
  /* era la riga «Visibile nella tua citta'»: la ricerca del sito, gia' sulla sua citta' */
  var CERCA = { impresa: 'cerca-imprese.html', artigiano: 'cerca-artigiani.html', professionista: 'cerca-professionisti.html' };
  function suaCitta() { try { return String(impresaCorrente.citta || '').trim(); } catch (e) { return ''; } }
  var bCerca = btn('Cerca nella tua città', '', function () { window.open('/' + (CERCA[impresaCorrente.tipo] || CERCA.impresa) + '?citta=' + encodeURIComponent(suaCitta()), '_blank', 'noopener'); });
  bv.appendChild(bDove); bv.appendChild(bCerca);
  var rEm = riga('em', 'E', 'em'); rEm.addEventListener('click', clic(function () { return carta('supporto'); }));
  rEm.querySelector('.hr-btns').appendChild(btn('Chiedi a Emilia', '', clic(function () { return carta('supporto'); })));
  /* 26 dic 2026 (deciso con Alex) — IL NUMERO NELLA RUBRICA DEI CLIENTI. Nasce NO
     (imprese.numero_in_rubrica); il si' accende «Chiama» nella rubrica di chi ha salvato
     o contattato l'impresa (js/pannello-cliente.js). */
  var rNum = riga('num', '☎️'); rNum.classList.add('largo'); rNum.style.cursor = 'default'; rNum.querySelector('.hr-n').style.display = 'none';
  var bNo = btn('No', '', function () { numero(false); }), bSi = btn('Sì', '', function () { numero(true); });
  rNum.querySelector('.hr-btns').appendChild(bNo); rNum.querySelector('.hr-btns').appendChild(bSi);
  var numErr = '';
  async function numero(si) {
    try {
      if (si && !String(impresaCorrente.telefono || '').trim()) { numErr = 'Prima scrivi il tuo numero in «Modifica profilo»'; return aggiorna(); }
      bNo.disabled = bSi.disabled = true;
      var r = await sb.from('imprese').update({ numero_in_rubrica: si }).eq('id', impresaCorrente.id).select('id');
      if (r.error || !r.data || !r.data.length) throw new Error('no');
      impresaCorrente.numero_in_rubrica = si; numErr = '';
    } catch (e) { numErr = 'Non salvato. Riprova.'; }
    bNo.disabled = bSi.disabled = false; aggiorna();
  }
  [rPrev, rMsg, rCon, rNum, rVis, rEm].forEach(function (r) { L1.appendChild(r); });

  /* ---------- 2. LA TUA VETRINA ---------- */
  function rigaCarta(id, ic, titolo, sotto, bottone) {
    var r = riga(id, ic);
    r.querySelector('.hr-n').style.display = 'none';
    r.querySelector('b').textContent = titolo; r.querySelector('small').textContent = sotto;
    var f = clic(function () { return carta(id); });
    r.addEventListener('click', f);
    r.querySelector('.hr-btns').appendChild(btn(bottone, '', f));
    return r;
  }
  /* 22 dic 2026 — «Guarda la tua pagina» apre la sezione anteprima (dal 18 dic era rimasta senza riga);
     «Modifica la tua pagina» = crea-profilo.html, prima «Crea il tuo profilo» */
  var rAnt = rigaCarta('anteprima', '👀', 'Guarda la tua pagina', 'Come la vedono i clienti', 'Guardala');
  var rCrea = rigaCarta('crea-profilo', '✨', 'Modifica la tua pagina', 'Foto, logo, prezzi, video, colori', 'Modifica');
  rCrea.querySelector('.hr-b').classList.add('pieno');
  var rRec = riga('rec', '⭐'); rRec.classList.add('largo'); rRec.style.cursor = 'default';
  var br = rRec.querySelector('.hr-btns');
  br.appendChild(btn('Chiedila su WhatsApp', 'wa', clic('#cr-wa')));
  br.appendChild(btn('Copia il messaggio', '', clic('#cr-copia')));
  br.appendChild(btn('Vedi le mie recensioni', '', clic(function () { return carta('recensioni'); })));
  var rQr = rigaCarta('qr-profilo', '🔲', 'QR Code profilo', 'Adesivo per il cantiere, biglietti, furgone', 'Apri');
  [rCrea, rAnt, rRec, rQr].forEach(function (r) { L2.appendChild(r); });

  /* ---------- foto, prezzi e video: chiunque li apra (Emilia, spunta blu, scheda completa, link vecchi) ---------- */
  var DENTRO_PAGINA = { 'foto-lavori': 'foto', prezzi: 'prezzi', video: 'video', personalizza: 'stile' };
  if (typeof window.showSection === 'function' && !window.showSection.__pagina) {
    var primaSez = window.showSection;
    window.showSection = function (id) {
      if (DENTRO_PAGINA[id]) { window.location.href = '/crea-profilo.html#' + DENTRO_PAGINA[id]; return; }
      return primaSez.apply(this, arguments);
    };
    window.showSection.__pagina = true; window.showSection.__prezzi = true;
    /* il pannello si e' gia' aperto su un indirizzo vecchio (…#foto-lavori) */
    if (DENTRO_PAGINA[location.hash.slice(1)]) window.location.replace('/crea-profilo.html#' + DENTRO_PAGINA[location.hash.slice(1)]);
  }

  /* ---------- i numeri: copiati dalle carte vecchie ---------- */
  function scrivi(r, n, titolo, sotto, rosso) {
    put(r.querySelector('.hr-n'), n > 0 ? String(n) : '—');
    put(r.querySelector('b'), titolo); put(r.querySelector('small'), sotto);
    r.classList.toggle('rosso', !!rosso);
  }
  function put(el, t) { if (el && el.textContent !== t) el.textContent = t; }
  function persone(righe) {
    var v = {}, senza = 0, n = 0;
    (righe || []).forEach(function (x) { if (x && x.visitatore) { if (!v[x.visitatore]) { v[x.visitatore] = 1; n++; } } else senza++; });
    return n + senza;
  }
  function aggiorna() {
    var p = numBadge('badge-prev-card');
    /* il nome lo prende dalla carta vecchia: nei professionisti e' «Richieste di incarico» */
    var labP = testo($('[data-card-id="preventivi-illimitati"] .dash-quick-label')) || 'Richieste di preventivo';
    scrivi(rPrev, p, p === 1 ? labP.replace(/^Richieste\b/, 'Richiesta') : labP.replace(/^Richiesta\b/, 'Richieste'),
      p > 0 ? (p === 1 ? 'Un cliente aspetta la tua risposta' : p + ' clienti aspettano la tua risposta') : 'Nessun cliente in attesa', p > 0);
    rPrev.querySelector('.hr-b').classList.toggle('rosso', p > 0);
    var m = numBadge('badge-msg-card');
    scrivi(rMsg, m, 'Messaggi', m > 0 ? (m === 1 ? 'Un messaggio da leggere' : m + ' messaggi da leggere') : 'Nessun messaggio nuovo', m > 0);
    rMsg.querySelector('.hr-b').classList.toggle('rosso', m > 0);

    /* contatti: ultimi 30 giorni (non solo il mese in corso) */
    var righe = null; try { righe = (typeof _contattiRighe !== 'undefined') ? _contattiRighe : null; } catch (e) {}
    if (Array.isArray(righe)) {
      var t30 = Date.now() - 30 * 864e5;
      var im = new Date(); im.setDate(1); im.setHours(0, 0, 0, 0);
      var n30 = persone(righe.filter(function (x) { return new Date(x.created_at).getTime() >= t30; }));
      var nm = persone(righe.filter(function (x) { return new Date(x.created_at) >= im; }));
      var tutte = persone(righe);
      scrivi(rCon, n30, 'Chiamate e messaggi',
        n30 > 0 ? ('negli ultimi 30 giorni · questo mese ' + nm + ' · ' + tutte + ' in tutto')
          : (tutte > 0 ? 'Nessuno negli ultimi 30 giorni · ' + tutte + ' in tutto' : 'Ancora nessuno negli ultimi 30 giorni'));
    } else {
      scrivi(rCon, 0, 'Chiamate e messaggi', testo($('#dash-stat-contatti-sub')) || '');
    }

    /* il numero nella rubrica dei clienti: si vede solo quando si sa la risposta */
    var ns; try { ns = impresaCorrente.numero_in_rubrica; } catch (e) {}
    rNum.style.display = typeof ns === 'boolean' ? '' : 'none';
    put(rNum.querySelector('b'), 'Vuoi che i clienti ti chiamino?');
    put(rNum.querySelector('small'), numErr || (ns ? 'Chi ti ha nella sua rubrica vede «Chiama» col tuo numero' : 'Adesso chi ti ha nella sua rubrica può solo scriverti'));
    bSi.classList.toggle('pieno', ns === true); bNo.classList.toggle('pieno', ns === false);
    bSi.setAttribute('aria-pressed', String(ns === true)); bNo.setAttribute('aria-pressed', String(ns === false));

    /* visite alla vetrina */
    var cvv = testo($('#cv-visite')); var mv = cvv.match(/(\d+)\s+person/);
    var nv = mv ? parseInt(mv[1], 10) : 0;
    scrivi(rVis, nv, 'Visite alla tua pagina', nv > 0 ? (nv === 1 ? 'persona ha aperto la tua pagina negli ultimi 30 giorni' : 'persone hanno aperto la tua pagina negli ultimi 30 giorni') : 'Nessuna visita negli ultimi 30 giorni');
    var url = $('#cv-url'); var tx = rVis.querySelector('.hr-tx');
    var a = tx.querySelector('.hr-url');
    if (url && url.href) {
      if (!a) { a = document.createElement('a'); a.className = 'hr-url'; a.target = '_blank'; a.rel = 'noopener'; tx.appendChild(a); }
      if (a.href !== url.href) { a.href = url.href; a.textContent = testo(url); }
    }

    scrivi(rEm, 0, 'Emilia', 'Chiedi a lei, o scrivi a noi');
    rEm.querySelector('.hr-n').style.display = 'none';
    var em = numBadge('ti-num-card'); if (em > 0) { put(rEm.querySelector('small'), 'Hai ' + em + (em === 1 ? ' messaggio' : ' messaggi') + ' da TrovaImpresa'); rEm.classList.add('rosso'); } else rEm.classList.remove('rosso');

    /* vetrina */
    var spenta = /spenta/i.test(testo($('#card-vetrina .dash-quick-label')));
    put(rCrea.querySelector('small'), spenta ? 'È spenta: i clienti non la vedono' : 'Foto, logo, prezzi, video, colori');
    rCrea.classList.toggle('rosso', spenta);
    var nr = parseInt(testo($('#dash-stat-recensioni')), 10) || 0, voto = testo($('#stat-rating'));
    scrivi(rRec, nr, 'Le tue recensioni', nr > 0 ? ('Voto medio ' + voto + ' · chiedine un\u2019altra a chi hai gi\u00e0 servito') : 'Chiedi una recensione a chi hai gi\u00e0 servito');

    /* le carte che il pannello non ha (es. prezzi in un pannello senza prezzi) non si mostrano */
    [[rAnt, 'anteprima'], [rCrea, 'crea-profilo'], [rQr, 'qr-profilo']].forEach(function (x) { x[0].style.display = carta(x[1]) ? '' : 'none'; });
    var cvb = $('#cv-card .cv-btns');
    bDove.style.display = cvb && cvb.children[2] ? '' : 'none';   /* senza pagina della sua zona il pulsante non faceva niente */
    bCerca.style.display = suaCitta() ? '' : 'none';
    rVis.style.display = $('#cv-card') ? '' : 'none';
    rRec.querySelector('.hr-btns').style.display = $('#cr-card') ? '' : 'none';

    var att = p + m; var pill = R1.querySelector('.hr-pill');
    if (att > 0) { if (!pill) { pill = document.createElement('span'); pill.className = 'hr-pill'; R1.querySelector('h3').appendChild(pill); } pill.textContent = att + (att === 1 ? ' aspetta' : ' aspettano'); }
    else if (pill) pill.remove();
  }

  function metti() {
    var z2 = document.getElementById('ho-z2');
    if (!z2) return false;
    var dopo = z2.querySelector('.ho-tit');
    if (due.parentNode !== z2 || due.previousElementSibling !== dopo) z2.insertBefore(due, dopo ? dopo.nextSibling : z2.firstChild);
    return true;
  }

  var prog = false;
  var oss = new MutationObserver(function () {
    if (prog) return; prog = true;
    requestAnimationFrame(function () {
      prog = false; oss.disconnect();
      try { metti(); aggiorna(); } catch (e) { try { console.warn('[home-riquadri]', e); } catch (x) {} }
      oss.takeRecords(); oss.observe(sec, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['style', 'href'] });
    });
  });
  function parti() {
    try { metti(); aggiorna(); } catch (e) { try { console.warn('[home-riquadri]', e); } catch (x) {} }
    oss.observe(sec, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['style', 'href'] });
    /* i contatti stanno in una variabile, non nella pagina: un giro ogni tanto */
    setInterval(function () { try { aggiorna(); } catch (e) {} }, 4000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', parti); else parti();
})();
