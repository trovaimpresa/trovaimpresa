/* js/pannello-cliente.js — 26 dic 2026: il pannello del cliente (vedi pannello-cliente.html).
   ⛔ Niente letture dirette di `imprese`: solo le funzioni cliente_*, che guardano chi e' entrato.
   ⛔ Il telefono arriva solo se l'impresa ha detto si' (imprese.numero_in_rubrica). */
(function () {
  'use strict';
  var sb = supabase.createClient('https://nacvrsgkyfavykxjxszu.supabase.co', 'sb_publishable_TnPNRwYVQu3IlwY4GpZsUg_okv0sI0R');
  var $ = function (id) { return document.getElementById(id); }, X = $('x');
  var io = null, utente = null, filtro = 'tutti', giro = 0, cercato = null;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var P = {
    tel: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
    msg: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>', piu: '<path d="M12 5v14M5 12h14"/>', si: '<path d="M20 6 9 17l-5-5"/>',
    cal: '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 10h18M8 2.5v4M16 2.5v4"/>',
    camp: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a2 2 0 0 0 3.4 0"/>'
  };
  function ico(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + P[k] + '</svg>'; }
  function rpc(nome, dati) {
    return sb.rpc(nome, dati || {}).then(function (r) { if (r.error) throw r.error; return r.data; });
  }
  function bello(s) { s = String(s || '').replace(/_/g, ' '); return s.charAt(0).toUpperCase() + s.slice(1); }
  function mestiere(r) { return bello(r.mestiere) || { impresa: 'Impresa edile', artigiano: 'Artigiano', professionista: 'Professionista' }[r.tipo] || ''; }
  function giorno(iso) {
    var d = new Date(iso), o = new Date(), a = new Date(d.getFullYear(), d.getMonth(), d.getDate()), b = new Date(o.getFullYear(), o.getMonth(), o.getDate());
    var n = Math.round((b - a) / 864e5);
    if (n <= 0) return 'oggi'; if (n === 1) return 'ieri';
    var x = { day: 'numeric', month: 'long' }; if (d.getFullYear() !== o.getFullYear()) x.year = 'numeric';
    return (d.getDate() === 1 || d.getDate() === 8 || d.getDate() === 11 ? 'l\u2019' : 'il ') + d.toLocaleDateString('it-IT', x);
  }
  function tondo(r) {
    if (/^https:\/\//.test(r.logo || '')) return '<div class="t lg"><img src="' + esc(r.logo) + '" alt="" loading="lazy"></div>';
    var p = String(r.nome || '?').split(/\s+/).filter(function (w) { return /[a-zà-ú0-9]/i.test(w); });
    return '<div class="t" aria-hidden="true">' + esc((p[0] || '?').charAt(0) + (p[1] || '').charAt(0)).toUpperCase() + '</div>';
  }
  function riga(r, sotto, tasti) {
    return '<div class="r" data-id="' + Number(r.id) + '">' + tondo(r) + '<div class="d"><b><a href="/profilo-impresa?id=' + Number(r.id) + '">' + esc(r.nome) + '</a></b><span>' +
      esc([mestiere(r), r.citta].filter(Boolean).join(' \u00b7 ')) + (r.km > 0 ? ', a ' + Number(r.km) + ' km' : '') + '</span>' + (sotto ? '<i>' + sotto + '</i>' : '') + '</div><div class="a">' + tasti + '</div></div>';
  }
  function scrivi(r) { return '<a class="b v" href="/profilo-impresa?id=' + Number(r.id) + '&richiesta=1">' + ico('msg') + 'Scrivi</a>'; }
  function guasto(rifai) {
    X.innerHTML = '<div class="cx"><h3>Non riesco a caricare</h3><p>Controlla la connessione e riprova.</p><button type="button" class="b" id="rifai">Riprova</button></div>';
    $('rifai').onclick = rifai;
  }

  /* ---------- LA MIA RUBRICA ---------- */
  var ULTIMO = { salvato: 'Salvato ', preventivo: 'Preventivo chiesto ', telefono: 'Chiamato ', whatsapp: 'WhatsApp ', email: 'Email scritta ' };
  async function rubrica() {
    var g = ++giro, l;
    try { l = await rpc('cliente_rubrica_lista'); } catch (e) { if (g === giro) guasto(rubrica); return; }
    if (g !== giro) return;
    if (!l.length) {
      X.innerHTML = '<div class="tit"><h2>La mia rubrica</h2></div><div class="cx"><h3>Comincia da qui</h3><p>Cerca chi ti serve e premi «Salva». Chi contatti ci entra da solo.</p><div class="ch">' +
        ['Idraulico', 'Elettricista', 'Muratore', 'Imbianchino', 'Geometra'].map(function (t) { return '<button type="button" class="b v" data-cerca="' + t + ' ' + esc(io.citta) + '">' + t + '</button>'; }).join('') + '</div></div>';
      return;
    }
    var F = [['tutti', 'Tutti'], ['impresa', 'Imprese'], ['artigiano', 'Artigiani'], ['professionista', 'Professionisti']];
    var v = l.filter(function (r) { return filtro === 'tutti' || r.tipo === filtro; });
    X.innerHTML = '<div class="tit"><h2>La mia rubrica</h2><div class="f">' + F.map(function (f) {
      return '<button type="button" data-f="' + f[0] + '" aria-pressed="' + (f[0] === filtro) + '"' + (f[0] === filtro ? ' class="on"' : '') + '>' + f[1] + '</button>'; }).join('') + '</div></div>' +
      (v.length ? v.map(function (r) {
        var n = String(r.telefono || '').replace(/[^\d+]/g, '');
        return riga(r, esc((ULTIMO[r.ultimo] || '') + giorno(r.quando)) + '<button type="button" data-togli="' + Number(r.id) + '" aria-label="Togli ' + esc(r.nome) + '">Togli</button>',
          (n.length > 5 ? '<a class="b" data-chiama="' + Number(r.id) + '" href="tel:' + esc(n) + '">' + ico('tel') + 'Chiama</a>' : '') + scrivi(r));
      }).join('') : '<div class="no">Qui non hai ancora salvato nessuno di questo tipo.</div>');
  }

  /* ---------- LA RICERCA: «vetraio Roma» ---------- */
  /* lo stesso lavoro ha nomi diversi fra artigiani e imprese */
  var UGUALI = [['Coperture / Tetti', 'Coperture e tetti'], ['Edilizia / Muratura', 'Muratura e strutture', 'Costruzione nuova'],
    ['Ristrutturazione completa', 'Ristrutturazione'], ['Cappotti termici / Isolamento', 'Facciate e cappotto termico'],
    ['ape', 'consulente_energetico'], ['interior_designer', 'arredatore']];
  var ALTRI = { geologo: 'geologo', arredatore: 'arredatore', 'interior designer': 'interior_designer', 'home stager': 'home_stager', termotecnico: 'termotecnico',
    restauratore: 'restauratore', 'tecnico acustico': 'tecnico_acustico', 'tecnico antincendio': 'tecnico_antincendio', 'progettista 3d': 'progettista_3d' };
  var GENERICI = { 'impresa edile': 'impresa', 'imprese edili': 'impresa', 'ditta edile': 'impresa', impresa: 'impresa', imprese: 'impresa', edile: 'impresa' };
  function lavoro(t) {
    t = ComuneDalTesto.norm(t).replace(/^(cerco|mi serve|serve|voglio|trova|trovami|cercasi)\s+/, '').replace(/^(un|uno|una|il|lo|la|dei|degli)\s+/, '');
    if (!t) return { testo: '', voci: null };
    if (GENERICI[t]) return { testo: t, voci: ['Edilizia / Muratura', 'Muratura e strutture', 'Ristrutturazione', 'Ristrutturazione completa', 'Costruzione nuova', 'Manutenzione edifici'] };
    for (var k in ALTRI) if (t.indexOf(k) > -1) return { testo: t, voci: [ALTRI[k]] };
    var artigiane = RicercaProblema.voci.filter(function (v) { return v.p !== 'cerca-negozi.html'; }), voce = null, punti = 0;
    artigiane.forEach(function (v) { v.k.concat([v.v]).forEach(function (p) {
      p = ComuneDalTesto.norm(p); if (p && (' ' + t + ' ').indexOf(' ' + p + ' ') > -1 && p.length > punti) { punti = p.length; voce = v; } }); });
    if (!voce) { var r = RicercaProblema.riconosci(t); if (r && r.p !== 'cerca-negozi.html') voce = r; }
    if (!voce) return { testo: t, voci: null, ignoto: true };
    var nomi = voce.p === 'cerca-professionisti.html' ? [voce.v.toLowerCase().replace(/ (di )?/g, '_')] : [voce.v];
    UGUALI.forEach(function (u) { if (u.indexOf(nomi[0]) > -1) nomi = nomi.concat(u.filter(function (n) { return n !== nomi[0]; })); });
    return { testo: t.split(' ').length <= 3 ? t : voce.v, voci: nomi };
  }
  function capisci(testo) {
    var l = ComuneDalTesto.leggi(testo, function (r) { return !!lavoro(r).voci; }), w = lavoro(l.resto);
    var qui = l.citta ? l : (ComuneDalTesto.trova(io.citta) || { citta: io.citta, regione: io.regione });
    return { citta: qui.citta, regione: qui.regione || null, lavoro: w };
  }
  async function cerca(testo) {
    var g = ++giro, c = capisci(testo), w = c.lavoro, r, nota = '';
    $('q').value = testo; X.innerHTML = '<p>Cerco\u2026</p>';
    try {
      r = await rpc('cliente_cerca', { _voci: w.voci, _citta: c.citta, _nome: w.ignoto ? w.testo : null });
      if (w.ignoto && !r.lista.length) { nota = 'Non conosco «' + w.testo + '». Ecco chi c\u2019è'; r = await rpc('cliente_cerca', { _voci: null, _citta: c.citta, _nome: null }); w = { testo: '', voci: null }; }
    } catch (e) { if (g === giro) guasto(function () { cerca(testo); }); return; }
    if (g !== giro) return;
    var chi = bello(w.testo) || 'Tutti', n = r.lista.length;
    cercato = { citta: c.citta, regione: c.regione, voci: w.voci, chi: w.testo ? chi : '' };
    var h = '<div class="tit"><h2>' + esc(chi) + (r.vicini && n ? ' vicino a ' : ' a ') + esc(c.citta) + '</h2><button type="button" class="ind" data-v="rubrica">Torna alla rubrica</button></div>';
    if (nota) h += '<div class="no">' + esc(nota) + '</div>';
    if (r.vicini) h += '<div class="no">' + (n ? 'A ' + esc(c.citta) + ' non c\u2019è ancora. ' + (n === 1 ? 'Questo è il più vicino.' : 'Questi sono i più vicini.') : 'In zona non c\u2019è ancora. Ti avvisiamo noi quando arriva.') + '</div>';
    h += r.lista.map(function (i) { return riga(i, '', '<button type="button" class="b' + (i.salvato ? ' v' : '') + '" data-salva="' + Number(i.id) + '"' + (i.salvato ? ' disabled' : '') + '>' + (i.salvato ? ico('si') + 'Salvato' : ico('piu') + 'Salva') + '</button>' + scrivi(i)); }).join('');
    X.innerHTML = h + chiediAvviso();
  }
  function chiediAvviso() {
    return '<div class="av blu"><b>Ti avvisiamo quando arriva qualcuno di nuovo' + (cercato.chi ? ': ' + esc(cercato.chi) : '') + ' a ' + esc(cercato.citta) + '?</b><button type="button" class="b" id="avvisami">' + ico('camp') + 'Sì, avvisami</button></div>';
  }
  async function avvisami(btn) {
    btn.disabled = true;
    var c = cercato, box = btn.parentNode;
    try {
      var ok = true, tipi = c.voci ? ['mestiere'] : ['impresa', 'artigiano', 'professionista'];
      for (var i = 0; i < tipi.length; i++) ok = (await rpc('cliente_avviso_metti', { _citta: c.citta, _regione: c.regione, _tipo: tipi[i], _mestiere: c.voci ? c.voci.join('|') : null, _etichetta: c.chi || null })) && ok;
      if (!ok) throw new Error('no');
      box.innerHTML = '<b style="margin:0">Fatto. Ti scriviamo appena arriva.</b>';
    } catch (e) { btn.disabled = false; btn.insertAdjacentHTML('afterend', '<p class="esito" role="alert">' + esc(/avvisi/.test(e.message || '') ? e.message : 'Non è partito. Riprova.') + '</p>'); }
  }

  /* ---------- LE MIE RICHIESTE ---------- */
  async function richieste() {
    var g = ++giro, l;
    try { l = await rpc('cliente_richieste'); } catch (e) { if (g === giro) guasto(richieste); return; }
    if (g !== giro) return;
    X.innerHTML = '<div class="tit"><h2>Le mie richieste</h2></div>' + (l.length ? l.map(function (r) {
      var fatto = r.risposta ? ['Ti ha risposto', 1] : r.esito === 'non_posso' ? ['Non può', 0] : r.esito ? ['Vi siete parlati', 1] : ['In attesa', 0];
      /* 26 dic 2026 — l'appuntamento: `app` arriva solo se e' ancora in ballo */
      var a = r.app, quando = '';
      if (a) {
        fatto = { proposto: ['Va bene il giorno?', 0], altro_giorno: ['Hai chiesto un altro giorno', 0], fissato: ['Appuntamento fissato', 1] }[a.stato];
        if (a.stato !== 'altro_giorno') { var g = new Date(a.giorno + 'T12:00:00').toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
          quando = '<div class="ap' + (fatto[1] ? ' ok' : '') + '">' + ico('cal') + '<div>' + esc(g.charAt(0).toUpperCase() + g.slice(1)) + ' <em>' + (a.ora.slice(0, 2) === '01' ? 'all\u2019' : 'alle ') + esc(a.ora.replace(/^0/, '')) + '</em></div></div>'; }
      }
      return '<div class="r"><div class="d"><b>' + esc(r.nome || 'Richiesta') + '</b><span>' + esc(bello(r.lavoro)) + '</span><i>Mandata ' + esc(giorno(r.quando)) + '</i>' + quando + '</div><span class="stato' + (fatto[1] ? ' ok' : '') + '">' + fatto[0] + '</span><div class="a"><a class="b' + (a && a.stato === 'proposto' ? '' : ' v') + '" href="/richiesta.html?t=' + encodeURIComponent(r.t) + '">' + (a && a.stato === 'proposto' ? 'Rispondi' : 'Apri') + '</a></div></div>';
    }).join('') : '<div class="no">Non hai ancora chiesto preventivi. Cerca chi ti serve e premi «Scrivi».</div>');
  }

  /* ---------- I MIEI AVVISI ---------- */
  async function avvisi() {
    var g = ++giro, l;
    try { l = await rpc('cliente_avvisi'); } catch (e) { if (g === giro) guasto(avvisi); return; }
    if (g !== giro) return;
    var T = { impresa: 'Imprese', artigiano: 'Artigiani', professionista: 'Professionisti' };
    X.innerHTML = '<div class="tit"><h2>I miei avvisi</h2></div>' + (l.length ? l.map(function (a) {
      return '<div class="r"><div class="d"><b>' + esc(a.etichetta || bello(a.mestiere) || T[a.tipo] || 'Nuovi arrivi') + '</b><span>' + esc(a.citta) + '</span></div><div class="a"><button type="button" class="b v" data-spegni="' + esc(a.id) + '">Togli</button></div></div>';
    }).join('') : '<div class="no">Non hai avvisi. Cerca chi ti serve e premi «Sì, avvisami».</div>');
  }

  /* ---------- IL MIO ACCOUNT ---------- */
  function account() {
    giro++;
    X.innerHTML = '<div class="tit"><h2>Il mio account</h2></div>' +
      '<form class="cx" id="f-dati"><h3>I miei dati</h3><div class="due"><label>Nome<input id="a-nome" maxlength="80" autocomplete="given-name" value="' + esc(io.nome) + '"></label><label>Città<input id="a-citta" maxlength="80" list="comuni" autocomplete="off" value="' + esc(io.citta) + '"></label></div><datalist id="comuni"></datalist><p>Email: <b>' + esc(utente.email) + '</b></p><button class="b" type="submit">Salva</button><p class="esito" role="status"></p></form>' +
      '<form class="cx" id="f-pw"><h3>Cambia password</h3><label>Password nuova<input id="a-pw" type="password" autocomplete="new-password" placeholder="Almeno 8 caratteri"></label><button class="b" type="submit">Cambia</button><p class="esito" role="status"></p></form>' +
      '<div class="cx" id="f-via"><h3>Elimina il mio account</h3><p>Cancelliamo rubrica, la tua casa con foto e PDF, avvisi e dati. Non si torna indietro.</p><button class="b via" type="button" id="via-1">Elimina il mio account</button><p class="esito no" role="alert"></p></div>';
    $('comuni').innerHTML = ComuneDalTesto.elenco().map(function (c) { return '<option value="' + esc(c) + '">'; }).join('');
    function di(f, t, no) { var e = f.querySelector('.esito'); e.textContent = t; e.className = 'esito' + (no ? ' no' : ''); }
    $('f-dati').onsubmit = async function (ev) {
      ev.preventDefault(); var f = this, c = ComuneDalTesto.trova($('a-citta').value), n = $('a-nome').value.trim();
      if (n.length < 2) return di(f, 'Scrivi il tuo nome.', 1);
      if (!c) return di(f, 'Scegli la città dall\u2019elenco.', 1);
      var r = await sb.from('clienti').update({ nome: n, citta: c.citta, provincia: c.provincia, regione: c.regione }).eq('user_id', utente.id).select('nome');
      if (r.error || !r.data || !r.data.length) return di(f, 'Non salvato. Riprova.', 1);
      io.nome = n; io.citta = c.citta; io.regione = c.regione; $('a-citta').value = c.citta; saluta(); di(f, 'Salvato.');
    };
    $('f-pw').onsubmit = async function (ev) {
      ev.preventDefault(); var f = this, p = $('a-pw').value;
      if (p.length < 8) return di(f, 'Servono almeno 8 caratteri.', 1);
      var r = await sb.auth.updateUser({ password: p });
      if (r.error) return di(f, /different/i.test(r.error.message) ? 'È uguale a quella di prima.' : /reauth|recent/i.test(r.error.message) ? 'Per sicurezza esci, rientra e riprova.' : 'Non cambiata. Prova con lettere e numeri.', 1);
      $('a-pw').value = ''; di(f, 'Password cambiata.');
    };
    $('via-1').onclick = function () {
      var b = $('f-via');
      b.innerHTML = '<h3>Sei sicuro?</h3><p>Cancelliamo rubrica, la tua casa con foto e PDF, avvisi e dati. Non si torna indietro.</p><div class="fila"><button class="b via" type="button" id="via-2">Sì, elimina tutto</button><button class="b v" type="button" id="via-no">No, resto</button></div><p class="esito no" role="alert"></p>';
      $('via-no').onclick = account; $('via-no').focus();
      $('via-2').onclick = async function () {
        this.disabled = true; this.textContent = 'Un attimo\u2026';
        try {
          var s = (await sb.auth.getSession()).data.session;
          var r = await fetch('/.netlify/functions/elimina-account', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ access_token: s.access_token }) });
          if (!r.ok) throw new Error('no');
          try { await sb.auth.signOut({ scope: 'local' }); } catch (e) {}
          document.querySelector('.cerca').hidden = true; document.querySelector('.su div').hidden = true; document.querySelector('.m').hidden = true; $('ciao').textContent = 'Account eliminato';
          X.innerHTML = '<div class="cx"><h3>Fatto</h3><p>Abbiamo cancellato i tuoi dati.</p><a class="b" href="/">Vai alla pagina principale</a></div>';
        } catch (e) { this.disabled = false; this.textContent = 'Sì, elimina tutto'; b.querySelector('.esito').textContent = 'Non è riuscito. Riprova fra poco.'; }
      };
    };
  }

  /* ---------- muoversi ---------- */
  LaMiaCasa.parti({ X: X, esc: esc, rpc: rpc, tondo: tondo, mestiere: mestiere, scrivi: scrivi, guasto: guasto, vai: function (h) { vai(h); }, dove: qui, io: function () { return io; },
    deposito: function (n) { return sb.storage.from(n); },
    gettone: async function () { return (await sb.auth.getSession()).data.session.access_token; } });
  /* Emilia guarda la foto (js/pannello-cliente-emilia.js): l'elenco e gli avvisi sono quelli della ricerca */
  EmiliaFoto.parti({ X: X, esc: esc, rpc: rpc, riga: riga, ico: ico, vai: function (h) { vai(h); }, dove: qui, io: function () { return io; }, chi: function () { return utente.id; },
    avviso: function (c) { cercato = c; return chiediAvviso(); },
    marche: function (ids) { return sb.from('imprese_pubbliche').select('id,sa_fare').in('id', ids).then(function (r) { return r.data || []; }); },
    gettone: async function () { return (await sb.auth.getSession()).data.session.access_token; } });
  function qui() { return decodeURIComponent(location.hash.slice(1) || 'rubrica'); }
  var VISTE = { rubrica: rubrica, richieste: richieste, avvisi: avvisi, account: account };
  function mostra() {
    var h = qui(), v = VISTE[h], casa = /^casa(-|$)/.test(h);
    document.querySelectorAll('.m [data-v]').forEach(function (b) { b.classList.toggle('qui', b.dataset.v === (casa ? 'casa' : h)); });
    if (h.indexOf('cerca=') === 0 && h.slice(6).trim()) return cerca(h.slice(6).slice(0, 120));
    if (h !== 'account') $('q').value = '';
    if (casa) { giro++; return LaMiaCasa.apri(h); }
    if (/^emilia(=|$)/.test(h)) { giro++; return EmiliaFoto.apri(h); }
    (v || rubrica)();
  }
  function vai(h) { if (location.hash.slice(1) === encodeURIComponent(h) || (!location.hash && h === 'rubrica')) mostra(); else location.hash = encodeURIComponent(h); if (innerWidth < 900) scrollTo(0, 0); }
  window.addEventListener('hashchange', function () { if (io) mostra(); });
  $('cerca').onsubmit = function (e) { e.preventDefault(); var t = $('q').value.trim(); $('q').blur(); if (io) vai(t ? 'cerca=' + t : 'rubrica'); };
  document.addEventListener('click', async function (e) {
    /* «Scrivi» fuori da Emilia: la richiesta di una foto di prima non deve finire a un altro */
    var sc = e.target.closest('a[href*="richiesta=1"]'); if (sc) { if (sc.closest('.em')) EmiliaFoto.scrivi(); else try { sessionStorage.removeItem('emiliaRichiesta'); } catch (x) {} return; }
    var b = e.target.closest('[data-v],[data-f],[data-cerca],[data-salva],[data-togli],[data-spegni],[data-chiama],#avvisami'); if (!b || !io) return;
    var d = b.dataset;
    if (d.v) return vai(d.v);
    if (d.f) { filtro = d.f; return rubrica(); }
    if (d.cerca) return vai('cerca=' + d.cerca);
    if (b.id === 'avvisami') return avvisami(b);
    if (d.chiama) { rpc('cliente_contatto', { _impresa: Number(d.chiama), _tipo: 'telefono' }).catch(function () {}); return; }
    b.disabled = true;
    try {
      if (d.salva) { if (!(await rpc('cliente_salva', { _impresa: Number(d.salva) }))) throw 0; b.className = 'b v'; b.innerHTML = ico('si') + 'Salvato'; }
      if (d.togli) { if (!(await rpc('cliente_togli', { _impresa: Number(d.togli) }))) throw 0; rubrica(); }
      if (d.spegni) { if (!(await rpc('cliente_avviso_togli', { _id: d.spegni }))) throw 0; avvisi(); }
    } catch (x) { b.disabled = false; b.textContent = 'Riprova'; }
  });
  function saluta() { $('ciao').textContent = io.nome ? 'Ciao ' + io.nome.split(' ')[0] + ', chi ti serve?' : 'Chi ti serve?'; }
  $('btn-esci').addEventListener('click', async function () { EmiliaFoto.via(); try { await sb.auth.signOut(); } catch (e) {} location.href = '/'; });

  /* ---------- il volto nell'app iPhone (dalla 1.0.3): la serratura c'e' gia' nell'app, qui c'e' solo la domanda.
     La www/app-ios.js la fa nei pannelli delle imprese; questa pagina non e' nel suo elenco, quindi la fa da se'. */
  async function volto() {
    var ponte; try { ponte = window.webkit.messageHandlers.tiVolto; } catch (e) {}
    if (!ponte || document.getElementById('ti-volto-domanda')) return;
    try {
      var s = await ponte.postMessage('stato');
      if (!s || s.acceso || !s.disponibile || s.uscire || Date.now() - (Number(localStorage.getItem('ti_volto_no')) || 0) < 7 * 864e5) return;
      var dito = s.tipo === 'impronta', b = document.createElement('div'); b.id = 'ti-volto'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true');
      b.innerHTML = '<div class="blu"><h2>Vuoi entrare ' + (dito ? 'con l\u2019impronta' : 'col volto') + '?</h2><p>La prossima volta apri l\u2019app e sei nella tua rubrica.</p><button type="button" class="b" id="v-si">Attiva</button><button type="button" class="b v" id="v-no">Non ora</button></div>';
      document.body.appendChild(b);
      $('v-no').onclick = function () { try { localStorage.setItem('ti_volto_no', String(Date.now())); } catch (e) {} b.remove(); };
      $('v-si').onclick = async function () { this.disabled = true; var r = await ponte.postMessage('accendi').catch(function () {}); if (r && r.ok) b.remove(); else { this.disabled = false; this.textContent = 'Riprova'; } };
    } catch (e) {}
  }

  /* ---------- chi entra ---------- */
  var partito = false;
  async function entra(sess) {
    if (partito) return;
    /* chi arriva dall'avviso di una scadenza e deve entrare: dopo l'accesso torna a «La mia casa» */
    if (!sess) { try { if (/^#casa/.test(location.hash)) sessionStorage.setItem('ti_cliente_torna', 'casa'); } catch (e) {} location.replace('/login-impresa.html?cliente=1'); return; }
    partito = true; utente = sess.user;
    try { if (!location.hash && sessionStorage.getItem('ti_cliente_torna') === 'casa') history.replaceState(null, '', '#casa'); sessionStorage.removeItem('ti_cliente_torna'); } catch (e) {}
    var r = await sb.from('clienti').select('nome,citta,regione').eq('user_id', utente.id).maybeSingle();
    if (r.error) { partito = false; guasto(function () { entra(sess); }); return; }
    if (!r.data) { location.replace('/entra'); return; }   /* e' un'impresa: al suo pannello */
    io = r.data; saluta(); mostra(); volto();
  }
  sb.auth.onAuthStateChange(function (ev, sess) {
    if (ev === 'INITIAL_SESSION' || ev === 'SIGNED_IN') setTimeout(function () { entra(sess); }, 0);
  });
})();
