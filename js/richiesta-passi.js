/* 24 dic 2026 — LA RICHIESTA DEL CLIENTE A PASSI (foto approvata da Alessio)
   Scheda dell'impresa (profilo-impresa.html): i moduli «Preventivo gratuito»
   (pre = 'prev') e «Affida un incarico» (pre = 'inc') si vedono una domanda per
   volta. I campi, gli id, i controlli (controllaRichiesta) e l'invio stanno nella
   pagina: qui c'e' solo quale passo si vede e i tasti grandi al posto delle tendine.
   ⛔ Se questo file non arriva si vede il modulo intero e funziona lo stesso.

   richiestaPassi.apri(pre)   all'apertura del modulo
   richiestaPassi.mostra(id)  va al passo che contiene quel campo (errore all'invio)
   richiestaPassi.daCapo(pre) torna al passo 1 e toglie la scelta del contatto
   richiestaPassi.chiudi()    alla chiusura
   richiestaPassi.tasti()     ridisegna i tasti (le prestazioni arrivano dopo) */
(function () {
  if (window.richiestaPassi) return;
  var M = {}, aperto = null;
  function $(i) { return document.getElementById(i); }

  /* ---- tasti grandi al posto di una tendina ---- */
  function tasti(box, sel, voci, dopo) {
    if (!box || !sel) return;
    box.innerHTML = '';
    voci.forEach(function (v) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'rp-chip'; b.textContent = v[1]; b.setAttribute('data-v', v[0]);
      b.addEventListener('click', function () { sel.value = v[0]; accendi(box, sel); if (dopo) dopo(); });
      box.appendChild(b);
    });
    box.style.display = voci.length ? '' : 'none';
    var l = /-chips$/.test(box.id) && voci.length && document.querySelector('label[for="' + sel.id + '"]');
    if (l) l.textContent = sel.id === 'inc-prestazione' ? 'Oppure scegli un’altra prestazione' : 'Oppure scegli un altro lavoro';
    accendi(box, sel);
  }
  function accendi(box, sel) {
    if (!box || !sel) return;
    Array.prototype.forEach.call(box.children, function (b) {
      var si = b.getAttribute('data-v') === sel.value;
      b.classList.toggle('on', si); b.setAttribute('aria-pressed', si ? 'true' : 'false');
    });
  }

  /* I lavori da mostrare per primi: quelli di QUESTA impresa; chi fa ristrutturazioni o
     non ha detto il mestiere vede i piu' chiesti. Tutti gli altri restano nella tendina. */
  var COME = { 'ristrutturazione': 'Ristrutturazione completa', 'muratura e strutture': 'Edilizia / Muratura', 'costruzione nuova': 'Edilizia / Muratura',
    'coperture e tetti': 'Coperture / Tetti', 'facciate e cappotto termico': 'Cappotti termici / Isolamento', 'idraulico': 'Idraulica', 'elettricista': 'Impianti elettrici' };
  var COMUNI = ['Ristrutturazione completa', 'Edilizia / Muratura', 'Pittura e tinteggiatura', 'Pavimenti e piastrelle', 'Coperture / Tetti', 'Cartongesso'];
  function lavori(sel) {
    var ci = Array.prototype.map.call(sel.options, function (o) { return o.text; }), su = [], largo = true;
    (window._rpMestieri || []).forEach(function (m) {
      m = String(m).trim(); var v = COME[m.toLowerCase()] || m;
      if (v !== 'Altro' && ci.indexOf(v) >= 0 && su.indexOf(v) < 0) su.push(v);
    });
    if (su.length) largo = su.some(function (v) { return v === COMUNI[0] || v === COMUNI[1]; });
    if (largo) COMUNI.forEach(function (v) { if (su.indexOf(v) < 0) su.push(v); });
    return su.slice(0, 6).map(function (v) { return [v, v]; });
  }

  function rifaiTasti() {
    var p = M.prev, i = M.inc;
    if (p) tasti($('prev-chips'), $('prev-categoria'), lavori($('prev-categoria')), function () { avantiDa(p, 0); });
    if (i) {
      var sue = (window._prestProf || []).slice(0, 6).map(function (v) { return [String(v), String(v)]; });
      tasti($('inc-chips'), $('inc-prestazione'), sue, function () { avantiDa(i, 0); });
    }
    [['prev-fretta', 'prev-urgenza'], ['inc-fretta', 'inc-urgenza']].forEach(function (x) {
      var s = $(x[1]); if (!s) return;
      tasti($(x[0]), s, Array.prototype.map.call(s.options, function (o) { return [o.value, o.text]; }));
      s.style.display = 'none';
    });
  }

  /* ---- i passi ---- */
  function avantiDa(m, n) { if (m.n === n) setTimeout(function () { if (m.n === n) avanti(m); }, 180); }
  function msg(m, t) {
    var e = $(m.pre + '-msg'); if (!e) return;
    e.textContent = t || ''; e.style.display = t ? 'block' : 'none';
    if (t) { e.style.background = '#fff0f0'; e.style.color = '#c0392b'; }
  }
  function pulisci(m) { m.box.querySelectorAll('.errore').forEach(function (x) { x.classList.remove('errore'); }); msg(m, ''); }

  function vai(m, n, fuoco) {
    n = Math.max(0, Math.min(m.passi.length - 1, n)); m.n = n;
    var ultimo = n === m.passi.length - 1;
    m.passi.forEach(function (p, i) { p.classList.toggle('on', i === n); });
    m.num.textContent = 'Domanda ' + (n + 1) + ' di ' + m.passi.length;
    m.barra.style.width = ((n + 1) / m.passi.length * 100) + '%';
    m.ind.style.display = n ? '' : 'none';
    m.av.style.display = ultimo ? 'none' : '';
    m.fine.style.display = ''; dati(m);
    accendi($(m.pre + '-chips'), $(m.pre === 'inc' ? 'inc-prestazione' : 'prev-categoria'));
    accendi($(m.pre + '-fretta'), $(m.pre + '-urgenza'));
    if (fuoco) {
      window.scrollTo(0, 0);
      var h = m.passi[n].querySelector('.rp-dom'); if (h) try { h.focus({ preventScroll: true }); } catch (e) {}
    }
  }
  /* nome, numero, email si vedono dopo aver scelto; con «Email» il numero non serve */
  function dati(m) {
    var c = m.box.querySelector('input[name="' + m.pre + '-contatto"]:checked'), v = c ? c.value : '';
    $(m.pre + '-dati').style.display = v ? '' : 'none';
    var r = $(m.pre + '-telefono-riga'); r.style.display = v === 'email' ? 'none' : '';
    if (r.parentNode) r.parentNode.style.gridTemplateColumns = v === 'email' ? '1fr' : '';
    r.querySelector('label').textContent = v === 'whatsapp' ? 'Il tuo numero WhatsApp' : 'Il tuo numero';
    m.invia.style.display = (m.n === m.passi.length - 1 && v) ? '' : 'none';
  }
  function avanti(m) {
    pulisci(m);
    var male = window.controllaRichiesta(m.pre, m.passi[m.n]);
    if (male) {
      msg(m, male[0]); var e = $(male[1]);
      if (e) { e.classList.add('errore'); try { e.focus({ preventScroll: true }); } catch (x) {} }
      return;
    }
    try { history.pushState(Object.assign({}, history.state, { rp: m.n + 1 }), ''); m.storia++; } catch (x) {}
    vai(m, m.n + 1, true);
  }
  function indietro(m) { pulisci(m); if (m.storia > 0) history.back(); else vai(m, m.n - 1, true); }

  /* il tasto «indietro» del telefono torna alla domanda di prima, non esce dalla scheda */
  window.addEventListener('popstate', function (e) {
    var m = aperto; if (!m || !m.storia) return;
    m.storia--; pulisci(m); vai(m, (e.state && e.state.rp) || 0, true);
  });

  function monta(pre) {
    var box = $('rp-' + pre); if (!box || typeof window.controllaRichiesta !== 'function') return;
    var m = M[pre] = { pre: pre, box: box, n: 0, storia: 0, passi: Array.prototype.slice.call(box.querySelectorAll('.rp-passo')) };
    box.classList.add('rp-passi');
    var t = document.createElement('div'); t.className = 'rp-testa';
    t.innerHTML = '<div class="rp-num" aria-live="polite"></div><div class="rp-barra"><i></i></div>';
    box.insertBefore(t, box.firstChild);
    m.num = t.firstChild; m.barra = t.querySelector('i');
    m.invia = box.querySelector('.btn-sub'); m.fine = box.querySelector('.rp-fine');
    var r = document.createElement('div'); r.className = 'rp-tasti';
    r.innerHTML = '<button type="button" class="rp-indietro">Indietro</button><button type="button" class="rp-avanti">Avanti</button>';
    m.invia.parentNode.insertBefore(r, m.invia); r.appendChild(m.invia);
    m.ind = r.children[0]; m.av = r.children[1];
    m.ind.addEventListener('click', function () { indietro(m); });
    m.av.addEventListener('click', function () { avanti(m); });
    box.querySelectorAll('input[name="' + pre + '-contatto"]').forEach(function (x) { x.addEventListener('change', function () { pulisci(m); dati(m); }); });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target.tagName === 'INPUT' && /text|tel|email|date/.test(e.target.type)) { e.preventDefault(); if (m.n < m.passi.length - 1) avanti(m); else m.invia.click(); }
    });
    var lav = $(pre === 'inc' ? 'inc-prestazione' : 'prev-categoria');
    lav.addEventListener('change', function () { accendi($(pre + '-chips'), lav); });
    vai(m, 0);
  }
  monta('prev'); monta('inc'); rifaiTasti();

  /* Emilia (js/emilia-star.js, js/emilia-richiesta.js) riempie i campi da sola: si va
     alla domanda col testo che ha scritto, cosi' il cliente lo legge e poi va avanti */
  var de = $('prev-descrizione');
  if (de && M.prev) ['input', 'change'].forEach(function (ev) {
    de.addEventListener(ev, function (e) { if (!e.isTrusted && aperto === M.prev && de.value.trim()) setTimeout(function () { vai(M.prev, 1); }, 0); });
  });

  /* i nomi dei file scelti, nel modulo dell'incarico (l'altro ha mostraAllegatiScelti) */
  var fi = $('inc-file');
  if (fi) fi.addEventListener('change', function () {
    var l = $('inc-file-lista'); l.textContent = '';
    Array.prototype.forEach.call(fi.files || [], function (f) {
      var d = document.createElement('div'); d.style.cssText = 'font-size:16px;line-height:1.6;color:' + (f.size > 10485760 ? '#c0392b' : '#333');
      d.textContent = f.name + (f.size > 10485760 ? ' — troppo grande, il massimo è 10 MB' : ''); l.appendChild(d);
    });
    l.style.display = l.children.length ? 'block' : 'none';
  });

  window.richiestaPassi = {
    apri: function (pre) { var m = M[pre]; if (!m) return; aperto = m; m.storia = 0; rifaiTasti(); vai(m, m.n); },
    chiudi: function () { var m = aperto; aperto = null; if (m && m.storia > 0) { var k = m.storia; m.storia = 0; try { history.go(-k); } catch (e) {} } },
    mostra: function (id) {
      var m = aperto; if (!m || !id) return;
      m.passi.forEach(function (p, i) { if (p.querySelector('#' + id)) vai(m, i); });
    },
    daCapo: function (pre) {
      var m = M[pre]; if (!m) return;
      m.box.querySelectorAll('input[name="' + pre + '-contatto"]').forEach(function (x) { x.checked = false; });
      $(pre === 'inc' ? 'inc-prestazione' : 'prev-categoria').value = '';
      var f = m.box.querySelector('input[type=file]'); if (f) { f.value = ''; f.dispatchEvent(new Event('change')); }
      pulisci(m); vai(m, 0);
    },
    tasti: rifaiTasti
  };
})();
