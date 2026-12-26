/* js/pannello-cliente-condominio.js — 26 dic 2026: «Condominio» dentro «La mia casa» (piccolo condominio senza amministratore).
   Si carica PRIMA di js/pannello-cliente-casa.js, che gli passa gli attrezzi (A).
   Dati: solo le funzioni cliente_condominio* di sql/2026-12-26-cliente-condominio.sql.
   Soldi sempre in CENTESIMI interi; la divisione si fa SOLO in parti(), il database controlla che la somma torni.
   Le regole di legge scritte qui (codice civile): 1129 = oltre 8 proprietari serve l'amministratore; 1123 = si paga in base
   al valore, salvo accordo di tutti; 1124 = riparare scale e ascensore: meta' a valore, meta' per altezza del piano. */
(function () {
  'use strict';
  var A, D, giro = 0, $ = function (id) { return document.getElementById(id); };
  var EURO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6a7 7 0 1 0 0 12M4 10h9M4 14h9"/></svg>',
    MANDA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></svg>';

  /* ---------- i conti ---------- */
  function cent(t) { var n = numeroItaliano(String(t).trim()); return n === null || !isFinite(n) ? null : Math.round(Number((n * 100).toPrecision(15))); }
  function eu(c) { return (c / 100).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' }) + ' €'; }
  /* pesi = [[id, peso]]. I centesimi che avanzano vanno a chi ha il resto piu' grande: la somma fa sempre il totale */
  function parti(tot, pesi) {
    var w = pesi.map(function (p) { return Math.round(p[1] * 1000); }), s = w.reduce(function (a, b) { return a + b; }, 0), o = {};
    var q = w.map(function (x) { return Math.floor(tot * x / s); }), r = tot - q.reduce(function (a, b) { return a + b; }, 0);
    w.map(function (x, i) { return [tot * x - q[i] * s, i]; }).sort(function (a, b) { return b[0] - a[0] || a[1] - b[1]; }).slice(0, r).forEach(function (z) { q[z[1]]++; });
    pesi.forEach(function (p, i) { o[p[0]] = q[i]; }); return o;
  }
  /* chi deve di piu' paga chi avanza di piu': meno passaggi possibili */
  function giri(chi) {
    var s = chi.map(function (c) { return { id: c.id, n: c.saldo }; }), o = [];
    for (var k = 0; k < 20; k++) {
      s.sort(function (a, b) { return b.n - a.n; }); var su = s[0], giu = s[s.length - 1], c = Math.min(su.n, -giu.n); if (!(c > 0)) break;
      o.push({ da: giu.id, a: su.id, cent: c }); su.n -= c; giu.n += c;
    }
    return o;
  }
  function chi(id) { return D.chi.filter(function (c) { return String(c.id) === String(id); })[0] || { nome: '?' }; }
  function voci() { return D.chi.map(function (c) { return [c.id, c.io ? 'Io' : A.e(c.nome)]; }); }
  function coiMillesimi() { return D.chi.every(function (c) { return c.mill > 0; }) && D.chi.reduce(function (s, c) { return s + Math.round(c.mill * 1000); }, 0) === 1000000; }
  function unito(t) { return '<span class="un">' + t + '</span>'; }
  function torna() { return '<button type="button" class="ind" data-v="casa-condominio">Torna al condominio</button>'; }

  async function leggi(poi) {
    var g = ++giro, w = A.dove();
    try { D = await A.rpc('cliente_condominio_leggi'); } catch (er) { if (g === giro && A.dove() === w) A.guasto(function () { leggi(poi); }); return; }
    if (g === giro && A.dove() === w) poi();
  }

  /* ---------- IL CONTO ---------- */
  function conto() {
    if (!D.dividi) {
      A.X(A.testa('casa-condominio') + '<div class="cx"><h3>Siete in pochi, senza amministratore?</h3><p>Segna qui le spese in comune: vedi subito chi deve dare a chi.</p><button type="button" class="b" data-v="casa-condominio=chi">Comincia</button></div>');
      return;
    }
    var g = giri(D.chi), io = D.chi[0];
    A.X(A.testa('casa-condominio') + (D.mosse.length ? '<div class="cx co"><h3>Chi deve dare a chi</h3>' + (g.length ? g.map(function (x, i) {
      var da = chi(x.da), a = chi(x.a);
      return '<div class="gi"><span><b>' + (da.io ? 'Tu devi dare' : A.e(da.nome) + ' deve dare') + '</b> ' + unito(a.io ? 'a te' : 'a ' + A.e(a.nome)) + '</span><strong>' + eu(x.cent) + '</strong><button type="button" class="b v" data-pag="' + i + '">' + A.ico('si') + 'Pagato</button></div>';
    }).join('') : '<p>Siete pari: nessuno deve niente.</p>') + '<div class="fila"><button type="button" class="b" id="c-manda">' + MANDA + 'Manda il conto agli altri</button></div><p class="esito" id="c-esito" role="status"></p></div>' : '') +
      '<div class="tit sp"><h2>Le spese</h2><button type="button" class="b" data-v="casa-condominio=spesa">' + A.ico('piu') + 'Aggiungi una spesa</button></div>' +
      (D.mosse.length ? D.mosse.map(function (m) {
        var da = chi(m.da), a = m.a && chi(m.a), apri = '<div class="a"><button type="button" class="b v" data-v="casa-condominio=' + Number(m.id) + '">Apri</button></div></div>';
        if (a) return '<div class="r"><div class="t ok">' + A.ico('si') + '</div><div class="d"><b>' + (da.io ? 'Hai dato ' : A.e(da.nome) + ' ha dato ') + unito(eu(m.cent)) + ' ' + unito(a.io ? 'a te' : 'a ' + A.e(a.nome)) + '</b><i>' + A.bella(m.data) + '</i></div>' + apri;
        var mia = m.quote[io.id];
        return '<div class="r"><div class="t">' + EURO + '</div><div class="d"><b>' + A.e(m.titolo) + '</b><span>' + eu(m.cent) + ', ' + unito(da.io ? 'hai pagato tu' : 'ha pagato ' + A.e(da.nome)) + '</span><i>' + A.bella(m.data) + (mia ? ', ' + unito('la tua parte ' + eu(mia)) : '') + '</i></div>' + apri;
      }).join('') : '<div class="no">La luce del cortile, le grondaie, lo spurgo: scrivi la prima.</div>') +
      '<button type="button" class="ind" data-v="casa-condominio=chi">Chi siamo e come dividiamo</button>');
    if ($('c-manda')) $('c-manda').onclick = function () { manda(g); };
    A.el.querySelectorAll('[data-pag]').forEach(function (b) {
      b.onclick = async function () {
        var x = g[b.dataset.pag];
        if (!b.dataset.sicuro) { b.dataset.sicuro = 1; b.textContent = 'Sì, pagato'; return; }
        b.disabled = true;
        try { if (!await A.rpc('cliente_condominio_pagato', { _da: x.da, _a: x.a, _cent: x.cent, _data: A.oggi() })) throw 0; leggi(conto); } catch (er) { b.disabled = false; A.di(A.perche(er), 1); }
      };
    });
  }
  /* il messaggio per i vicini: nomi veri, mai «tu» o «io» */
  function testo(g) {
    var sp = D.mosse.filter(function (m) { return !m.a; }), r = ['*Il conto del condominio*, ' + A.bella(A.oggi()), ''];
    r = r.concat(sp.slice(0, 10).map(function (m) { return '- ' + m.titolo + ', ' + A.bella(m.data) + ': ' + eu(m.cent) + ', ha pagato ' + chi(m.da).nome; }));
    if (sp.length > 10) r.push('- e altre ' + (sp.length - 10) + ' spese di prima');
    r.push(''); r = r.concat(g.length ? g.map(function (x) { return chi(x.da).nome + ' deve dare ' + eu(x.cent) + ' a ' + chi(x.a).nome; }) : ['Siamo pari: nessuno deve niente.']);
    return r.join('\n');
  }
  async function manda(g) {
    var t = testo(g);
    if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ text: t }); return; } catch (er) { if (er && er.name === 'AbortError') return; } }
    if (!window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank')) location.href = 'https://wa.me/?text=' + encodeURIComponent(t);
  }

  /* ---------- UNA SPESA ---------- */
  function spesa(id) {
    if (!D.dividi) return A.vai('casa-condominio');
    var m = id ? D.mosse.filter(function (x) { return String(x.id) === String(id); })[0] : { da: D.chi[0].id, come: D.dividi, data: A.oggi(), quote: null };
    if (!m) return A.vai('casa-condominio');
    if (m.a) return pagato(m);
    var fra = m.quote ? Object.keys(m.quote) : D.chi.map(function (c) { return String(c.id); }), mill = coiMillesimi(), mie = m.come === 'io' ? Object.assign({}, m.quote) : {}, prima = '', stesso = null;
    A.X('<div class="tit"><h2>' + (id ? A.e(m.titolo) : 'Aggiungi una spesa') + '</h2>' + torna() + '</div><form class="cx" id="c-f"><label>Per cosa?<input id="c-tit" maxlength="80" autocomplete="off" placeholder="Es. Pulizia delle grondaie" value="' + A.e(m.titolo || '') + '"></label>' +
      '<div class="due"><label>Quando<input id="c-data" type="date" max="' + A.oggi() + '" value="' + A.e(m.data) + '"></label><label>Quanto<input id="c-euro" type="text" inputmode="decimal" autocomplete="off" value="' + (m.cent ? eu(m.cent).replace(' €', '') : '') + '"></label></div>' +
      A.scelta('da', 'Chi ha pagato?', voci(), m.da) + A.scelta('fra', 'Fra chi si divide?', voci().map(function (v) { return [String(v[0]), v[1]]; }), fra, 1) +
      A.scelta('come', 'Come la dividete?', (mill ? [['millesimi', 'Coi millesimi']] : []).concat([['uguali', 'In parti uguali'], ['io', 'Scrivo io']]), m.come === 'millesimi' && !mill ? 'uguali' : m.come) +
      '<p class="lg" id="c-lg" hidden>Riparare le scale o l\u2019ascensore: per legge metà si divide coi millesimi e metà in base al piano (articolo 1124 del codice civile). Se è il vostro caso, premi «Scrivo io».</p>' +
      '<div class="dentro qt" id="c-q" hidden></div><div class="fila"><button class="b" type="submit">Salva</button>' + (id ? '<button type="button" class="b via" id="c-via">Togli</button>' : '') + '</div><p class="esito" id="c-esito" role="status"></p></form>');
    /* le parti di adesso. Una spesa aperta e non toccata nei soldi tiene le parti di quando fu scritta */
    function stato() { return [cent($('c-euro').value), A.preso('fra').join(), A.preso('come')].join('|'); }
    function calcola() {
      var c = cent($('c-euro').value), f = A.preso('fra'), k = A.preso('come'); if (!(c > 0) || !f.length) return null;
      if (m.quote && stato() === stesso) return m.quote;
      return parti(c, f.map(function (i) { return [i, k === 'millesimi' ? chi(i).mill : 1]; }));
    }
    function quote() {
      var q = calcola(), k = A.preso('come'), z = $('c-q'), firma = k + '|' + A.preso('fra').join() + '|' + !!q;
      $('c-lg').hidden = !/\b(scala|scale|ascensore)\b/i.test($('c-tit').value) || k === 'io';
      z.hidden = !q; if (!q) { prima = ''; z.innerHTML = ''; return; }
      if (k === 'io') {
        if (firma !== prima) z.innerHTML = A.preso('fra').map(function (i) { return '<label>' + (chi(i).io ? 'Io' : A.e(chi(i).nome)) + '<input type="text" inputmode="decimal" autocomplete="off" data-q="' + i + '" value="' + (mie[i] != null ? eu(mie[i]).replace(' €', '') : '') + '"></label>'; }).join('') + '<p id="c-resta" role="status"></p>';
        prima = firma; var s = somma(), c = cent($('c-euro').value);
        $('c-resta').textContent = s === null ? 'Scrivi le parti in numeri.' : s === c ? 'Torna: fa ' + eu(c) + '.' : s < c ? 'Mancano ' + eu(c - s) + '.' : 'Ci sono ' + eu(s - c) + ' di troppo.'; return;
      }
      prima = firma; z.innerHTML = Object.keys(q).map(function (i) { return '<div><span>' + (chi(i).io ? 'Io' : A.e(chi(i).nome)) + '</span><b>' + eu(q[i]) + '</b></div>'; }).join('');
    }
    function somma() { var s = 0, no = false; $('c-q').querySelectorAll('[data-q]').forEach(function (x) { var v = x.value.trim() ? cent(x.value) : 0; if (v === null || v < 0) no = true; else { mie[x.dataset.q] = v; s += v; } }); return no ? null : s; }
    stesso = stato(); quote();
    $('c-f').addEventListener('input', function () { A.di(''); quote(); });
    $('c-f').addEventListener('click', function (ev) { if (ev.target.closest('[data-val]')) setTimeout(function () { if ($('c-q')) quote(); }, 0); });
    $('c-f').onsubmit = async function (ev) {
      ev.preventDefault(); var b = this.querySelector('[type=submit]'), t = $('c-tit').value.trim(), c = cent($('c-euro').value), k = A.preso('come'), q;
      if (t.length < 2) return A.di('Scrivi per cosa è la spesa.', 1);
      if (!$('c-data').value) return A.di('Scegli quando è stata pagata.', 1);
      if (!(c > 0) || c > 99999999) return A.di('Scrivi quanto è costata, per esempio 240,00.', 1);
      if (!A.preso('fra').length) return A.di('Scegli fra chi si divide.', 1);
      if (k === 'io') { if (somma() !== c) return A.di('Le parti insieme devono fare ' + eu(c) + '.', 1); q = {}; A.preso('fra').forEach(function (i) { q[i] = mie[i] || 0; }); } else q = calcola();
      b.disabled = true;
      try { if (!await A.rpc('cliente_condominio_spesa', { _id: id ? m.id : null, _titolo: t, _data: $('c-data').value, _cent: c, _da: Number(A.preso('da')), _come: k, _quote: q })) throw 0; A.vai('casa-condominio'); }
      catch (er) { b.disabled = false; A.di(A.perche(er), 1); }
    };
    if (id) via(m);
  }
  function pagato(m) {
    var da = chi(m.da), a = chi(m.a);
    A.X('<div class="tit"><h2>Pagato</h2>' + torna() + '</div><div class="cx"><h3>' + (da.io ? 'Hai dato ' : A.e(da.nome) + ' ha dato ') + eu(m.cent) + ' ' + (a.io ? 'a te' : 'a ' + A.e(a.nome)) + '</h3><p>' + A.bella(m.data) + '</p><div class="fila"><button type="button" class="b via" id="c-via">Togli</button></div><p class="esito" id="c-esito" role="status"></p></div>');
    via(m);
  }
  function via(m) {
    $('c-via').onclick = async function () {
      if (!this.dataset.sicuro) { this.dataset.sicuro = 1; this.textContent = 'Sì, toglilo'; return; }
      this.disabled = true;
      try { if (!await A.rpc('cliente_condominio_togli', { _id: m.id })) throw 0; A.vai('casa-condominio'); } catch (er) { this.disabled = false; A.di(A.perche(er), 1); }
    };
  }

  /* ---------- CHI SIETE ---------- */
  function famiglie() {
    var R = D.chi.map(function (c) { return { id: c.id, nome: c.nome, mill: c.mill == null ? '' : String(c.mill).replace('.', ',') }; }), quanti = R.length || null;
    if (!R.length) R.push({ nome: A.io().nome || '', mill: '' });
    A.X('<div class="tit"><h2>Il tuo condominio</h2>' + torna() + '</div><form class="cx" id="c-f">' +
      A.scelta('quanti', 'Quanti proprietari siete?', [2, 3, 4, 5, 6, 7, 8].map(function (n) { return [n, n]; }).concat([[9, 'Più di 8']]), quanti) +
      '<div id="c-oltre" class="dentro" hidden><p>Con più di 8 proprietari la legge vuole un amministratore (articolo 1129 del codice civile).</p></div>' +
      '<div id="c-resto" hidden>' + A.scelta('div', 'Come dividete le spese?', [['millesimi', 'Coi millesimi'], ['uguali', 'In parti uguali']], D.dividi) +
      '<div class="dentro" id="c-ug" hidden><p>Va bene se siete tutti d\u2019accordo. Se no, per legge si paga in base al valore di ogni casa: i millesimi (articolo 1123 del codice civile).</p></div><div id="c-n"></div><div class="fila"><button class="b" type="submit">Salva</button></div></div><p class="esito" id="c-esito" role="status"></p></form>');
    function tieni() { $('c-n').querySelectorAll('[data-i]').forEach(function (x) { R[x.dataset.i][x.dataset.k] = x.value; }); }
    function disegna() {
      tieni(); var n = Number(A.preso('quanti')), k = A.preso('div'), h = '';
      $('c-oltre').hidden = n !== 9; $('c-resto').hidden = !n || n === 9; $('c-ug').hidden = k !== 'uguali'; A.di('');
      if (n && n < 9 && k) for (var i = 0; i < n; i++) {
        R[i] = R[i] || { nome: '', mill: '' };
        h += '<div class="ri' + (k === 'uguali' ? ' so' : '') + '"><label>' + (i ? 'Proprietario ' + (i + 1) : 'Tu') + '<input data-i="' + i + '" data-k="nome" maxlength="40" autocomplete="off" placeholder="' + (i ? 'Basta il nome' : 'Il tuo nome') + '" value="' + A.e(R[i].nome) + '"></label>' +
          (k === 'millesimi' ? '<label>Millesimi<input data-i="' + i + '" data-k="mill" type="text" inputmode="decimal" autocomplete="off" value="' + A.e(R[i].mill) + '"></label>' : '') + '</div>';
      }
      $('c-n').innerHTML = h;
    }
    disegna(); $('c-f').addEventListener('click', function (ev) { if (ev.target.closest('[data-val]')) setTimeout(function () { if ($('c-n')) disegna(); }, 0); });
    $('c-f').onsubmit = async function (ev) {
      ev.preventDefault(); tieni(); var n = Number(A.preso('quanti')), k = A.preso('div'), b = this.querySelector('[type=submit]'), s = 0, l = [];
      if (!n || n === 9) return; if (!k) return A.di('Scegli come dividete le spese.', 1);
      for (var i = 0; i < n; i++) {
        var x = { nome: R[i].nome.trim() }; if (R[i].id) x.id = R[i].id;
        if (!x.nome) return A.di('Scrivi il nome di tutti.', 1);
        if (k === 'millesimi') { x.mill = numeroItaliano(String(R[i].mill).trim()); if (!(x.mill > 0)) return A.di('Scrivi i millesimi di tutti.', 1); s += Math.round(x.mill * 1000); }
        l.push(x);
      }
      if (k === 'millesimi' && s !== 1000000) return A.di('I millesimi insieme devono fare 1000: adesso fanno ' + (s / 1000).toLocaleString('it-IT', { maximumFractionDigits: 3, useGrouping: false }) + '.', 1);
      b.disabled = true;
      try { if (!await A.rpc('cliente_condominio_salva', { _dividi: k, _chi: l })) throw 0; A.vai('casa-condominio'); } catch (er) { b.disabled = false; A.di(A.perche(er), 1); }
    };
  }

  window.IlCondominio = {
    apri: function (h, a) { A = a; var k = h.slice(16); leggi(k === 'chi' ? famiglie : k === 'spesa' ? function () { spesa(); } : k ? function () { spesa(k); } : conto); },
    conti: { parti: parti, giri: giri, cent: function (t) { return cent(t); } }
  };
})();
