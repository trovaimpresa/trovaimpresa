/* =====================================================================
   21 dic 2026 — «CREA IL TUO PROFILO» (crea-profilo.html)
   L'impresa sceglie, la scheda vera dentro la cornice cambia subito.
   Dove si salva (solo con «Pubblica»):
     imprese.personalizzazione.scheda  → stile, colore, ordine, frase, foto «prima»
     imprese.personalizzazione.banner_url → la foto in alto (la stessa di sempre)
     imprese.nome_attivita / descrizione  → solo se cambiati
     lavori_foto → titoli cambiati e lavori nuovi
   Le foto si caricano appena scelte (deposito foto-lavori, cartella dell'impresa),
   ma finche' non si pubblica nessuna pagina le usa.
   Colori, scritte e stili: js/sito-web-comune.js. Le parti: js/scheda-nuova.js.
   ===================================================================== */
(function () {
  var sb = window.supabase.createClient('https://nacvrsgkyfavykxjxszu.supabase.co', 'sb_publishable_TnPNRwYVQu3IlwY4GpZsUg_okv0sI0R');
  var PAN = { impresa: 'pannello-impresa.html', artigiano: 'pannello-artigiano.html', professionista: 'pannello-professionisti.html' };
  var I = { su: '<path d="M6 15l6-6 6 6"/>', giu: '<path d="M6 9l6 6 6-6"/>', cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', piu: '<path d="M12 5v14M5 12h14"/>' };
  function ic(k) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + I[k] + '</svg>'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(id) { return document.getElementById(id); }
  function sfondo(u) { return u ? "background-image:url('" + esc(String(u).replace(/['\\\n]/g, encodeURIComponent)) + "')" : ''; }

  var uid = null, D = null, S = {}, L = [], tab = 'stile', sporco = false, inCorso = 0, salvo = false, pronta = false;
  /* ---- 22 dic 2026 — EMILIA SCRIVE I TESTI ----
     Nata dal «Scrivimelo tu» di Studio Web (js/sito-web-pannello.js): stessa proposta sotto il campo,
     stessi pulsanti. Emilia PROPONE e basta: nel campo entra con «Usa questo», online con «Pubblica».
     Le regole (niente materiali, tempi, prezzi inventati) e il tetto al giorno stanno nel server:
     netlify/functions/ai-claude.js, azione 'profilo-testo'.
     EM[chiave] = la proposta di quel campo; chiave = 'frase', 'chi' o 'l:' + id del lavoro.
     Si ridisegna SOLO il suo riquadro (disegnaEm): rifare tutto il pannello toglierebbe
     il cursore a chi intanto sta scrivendo da un'altra parte. */
  var EM = {}, LILLA = {};
  var STELLA = '<svg class="em-st" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.5c.6 4.7 2.2 8.3 10.5 10.5C14.2 14.2 12.6 17.8 12 22.5 11.4 17.8 9.8 14.2 1.5 12 9.8 9.8 11.4 6.2 12 1.5Z"/></svg>';
  function emLavoro(k) { return L.filter(function (l) { return 'l:' + l.id === k; })[0]; }
  function emTesto(k) {
    if (k === 'frase') return String(S.frase || '').trim();
    if (k === 'chi') return String(D.descrizione || '').trim();
    var l = emLavoro(k); return l ? [l.titolo, l.descrizione].map(function (x) { return String(x || '').trim(); }).filter(Boolean).join('. ') : '';
  }
  function emDentro(k) {
    var p = EM[k] || {}, h = '<button type="button" class="em-bt" data-em="chiedi"' + (p.attesa ? ' disabled' : '') + '>' + STELLA + '<span>' + (p.attesa ? 'Emilia sta scrivendo…' : emTesto(k) ? 'Emilia, sistemalo tu' : 'Emilia, scrivimelo tu') + '</span></button>';
    if (p.err) h += '<p class="em-ko" role="alert">' + esc(p.err) + '</p>';
    if (p.testo || p.titolo) h += '<div class="em-box"><b class="em-tit">Emilia ti propone</b>' + (p.titolo ? '<p class="em-t">' + esc(p.titolo) + '</p>' : '') + (p.testo ? '<p>' + esc(p.testo) + '</p>' : '') +
      '<div class="em-bot"><button type="button" class="si" data-em="si">Usa questo</button><button type="button" data-em="altra"' + (p.attesa ? ' disabled' : '') + '>Un’altra</button><button type="button" class="no" data-em="no">No<i>, grazie</i></button></div>' +
      '<small>Emilia è un’AI: può sbagliare, controlla.</small></div>';
    return h;
  }
  function emRiga(k) { return '<div class="em" data-emk="' + esc(k) + '">' + emDentro(k) + '</div>'; }
  function emTrova(k) { return [].filter.call(document.querySelectorAll('[data-emk]'), function (e) { return e.dataset.emk === k; })[0]; }
  function disegnaEm(p, vedi) { var e = emTrova(p.k); if (!e) return; e.innerHTML = emDentro(p.k); var x = e.querySelector('.em-box') || e; if (vedi && e.offsetParent) x.scrollIntoView({ block: window.innerWidth <= 900 && x !== e ? 'start' : 'nearest' }); }
  async function emChiedi(k, altra) {
    var vecchia = EM[k] || {}; if (vecchia.attesa) return;
    var testo = emTesto(k), lav = k.indexOf('l:') === 0;
    /* p resta lo stesso oggetto anche se, mentre Emilia scrive, il lavoro nuovo prende l'id vero */
    var p = EM[k] = { k: k };
    if (lav && !testo) { p.err = 'Scrivi due parole su questo lavoro, al resto ci pensa Emilia.'; disegnaEm(p, true); var i = emTrova(k).parentNode.querySelector('input[type=text]'); if (i) i.focus(); return; }
    p.attesa = true; if (altra) { p.titolo = vecchia.titolo; p.testo = vecchia.testo; } disegnaEm(p);
    var mest = Array.isArray(D.mestieri) ? D.mestieri.filter(Boolean) : [];
    if (D.specializzazioni) mest = mest.concat(String(D.specializzazioni).split(/[,;\n]/).map(function (x) { return x.trim(); }).filter(Boolean));
    var dati = { campo: lav ? 'lavoro' : k, nome: D.nome_attivita || D.nome || '', mestiere: D.mestiere || mest[0] || '', testo: testo, prima: altra ? [vecchia.titolo, vecchia.testo].filter(Boolean).join('. ') : '' };
    if (!lav) { dati.citta = D.citta || ''; dati.lavori = mest.slice(0, 12); if (k === 'frase') dati.chi = String(D.descrizione || '').slice(0, 600); else dati.frase = S.frase || ''; }
    try {
      var se = await sb.auth.getSession(), tk = se.data && se.data.session && se.data.session.access_token;
      if (!tk) throw new Error('La sessione è scaduta. Rientra e riprova.');
      var manda1 = function () { return fetch('/.netlify/functions/ai-claude', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tk }, body: JSON.stringify({ azione: 'profilo-testo', prompt: JSON.stringify(dati) }) }); };
      var r = await manda1(); if (!r.ok && !/json/.test(r.headers.get('content-type') || '')) r = await manda1();   /* non ha risposto la nostra function ma la rete in mezzo (visto dal vivo il 22 dic): si riprova una volta da soli */
      var j = await r.json().catch(function () { return null; });
      if (r.status === 429) throw new Error('Per oggi Emilia ha scritto abbastanza. Torna domani, o scrivilo tu.');
      if (!r.ok || !j || !j.risposta) throw new Error(((r.status === 422 || r.status === 401) && j && j.error) || 'Emilia non è riuscita a scrivere. Riprova.');
      p.titolo = lav ? j.titolo : ''; p.testo = lav ? j.descrizione : j.risposta;
    } catch (e) { p.err = e instanceof TypeError ? 'Connessione assente. Riprova.' : e.message; }
    p.attesa = false; disegnaEm(p, true);
  }
  function emUsa(k) {
    var p = EM[k], l = emLavoro(k); if (!p) return;
    if (k === 'frase') S.frase = p.testo; else if (k === 'chi') D.descrizione = p.testo;
    else if (l) { l.titolo = p.titolo; l.descrizione = p.testo; l.toccato = true; }
    LILLA[k] = true; delete EM[k]; pannello(); cambiato(k === 'frase' ? 'su' : l ? 'lavori' : 'chi');
  }
  function lilla(k) { return LILLA[k] ? ' class="em-scritto"' : ''; }
  /* i numeri per l'admin: chi apre e chi pubblica (sql/2026-12-22-profilo-uso.sql). Se non va, la pagina non se ne accorge */
  function segna(che) { sb.rpc('profilo_segna', { _che: che }).then(function (r) { if (r.error) console.warn('[crea-profilo] conteggio', r.error.message); }, function () {}); }

  var TAB = [['stile', 'Stile', 'Com’è la tua impresa?'], ['colore', 'Colore', 'Il tuo colore'], ['foto', 'Foto', 'Le tue foto'], ['testi', 'Nome', 'Nome e presentazione'], ['car', 'Scritte', 'Il tipo di scritta'], ['alto', 'In alto', 'La parte in alto'], ['sez', 'Sezioni', 'Sposta o nascondi']];

  var tm; function dico(t, ko) { var e = $('tst'); e.textContent = t; e.className = 'tst on' + (ko ? ' ko' : ''); clearTimeout(tm); tm = setTimeout(function () { e.className = 'tst'; }, ko ? 6000 : 3000); }
  function fermo(t, link, scritta) { var v = $('velo'); v.hidden = false; v.innerHTML = '<div><p>' + esc(t) + '</p>' + (link ? '<a href="' + link + '">' + esc(scritta) + '</a>' : '') + '</div>'; }

  /* ---- la scheda dentro la cornice ---- */
  function manda(vai) {
    if (!pronta) return;
    var d = Object.assign({}, D, { personalizzazione: Object.assign({}, D.personalizzazione, { scheda: S }) });
    $('scheda').contentWindow.postMessage({ ti: 'sn', d: d, lavori: L.map(function (l) { return { id: l.id, u: l.foto, titolo: l.titolo || '', descrizione: l.descrizione || '' }; }), vai: vai || '' }, location.origin);
  }
  window.addEventListener('message', function (ev) {
    if (ev.origin !== location.origin || ev.source !== $('scheda').contentWindow || !ev.data || ev.data.ti !== 'sn-pronta') return;
    pronta = true; manda();
  });
  function cambiato(vai) { sporco = true; stato(); manda(vai); }
  function stato() { var b = $('pubblica'); b.disabled = salvo || inCorso > 0 || !sporco; b.textContent = salvo ? 'Salvo…' : inCorso ? 'Carico…' : 'Pubblica'; }

  /* ---- il pannello delle scelte ---- */
  function coloreOra() {
    if (window.SITO_COLORI[S.colore]) return window.SITO_COLORI[S.colore];
    var m = window.sitoScurisci((D.personalizzazione || {}).colore_header || ''); return m ? { c1: m, c2: '#ff8800' } : window.SITO_COLORI.blu;
  }
  function op(k, v, m, n, su) { return '<button type="button" class="op" data-k="' + k + '" data-x="' + v + '" aria-pressed="' + (su === v) + '">' + m + esc(n) + '</button>'; }
  function posto(u, etichetta, dati) { return '<label class="' + (u ? 'pieno' : '') + '" style="' + sfondo(u) + '"><input type="file" accept="image/*" data-f="' + dati + '" aria-label="' + esc(etichetta) + '"><b>' + ic('cam') + esc(etichetta) + '</b></label>'; }
  function pannello() {
    var C = coloreOra(), car = window.SITO_CARATTERI[S.car] ? S.car : 'moderno', sez = window.snSezioni(S.sez), alto = S.alto || 'foto', noColore = !window.SITO_COLORI[S.colore] && !(D.personalizzazione || {}).colore_header;
    var H = {
      stile: '<div class="gr g4 sc">' + window.SITO_STILI.map(function (s) { var c = window.SITO_COLORI[s.colore], f = window.SITO_CARATTERI[s.carattere]; return '<button type="button" class="op" data-st="' + s.k + '" aria-pressed="' + (S.colore === s.colore && S.car === s.carattere) + '"><div class="m" style="background:' + c.c1 + ';color:#fff;font-family:' + f.tit + ';font-weight:' + f.peso + '">Abc<i style="background:' + c.c2 + '"></i></div>' + esc(s.nome) + '</button>'; }).join('') + '</div>',
      colore: '<div class="gr g8">' + Object.keys(window.SITO_COLORI).map(function (k) { var c = window.SITO_COLORI[k]; return '<button type="button" class="cl" data-k="colore" data-x="' + k + '" title="' + c.nome + '" aria-label="' + c.nome + '" aria-pressed="' + (S.colore === k || (noColore && k === 'blu')) + '" style="background:linear-gradient(135deg,' + c.c1 + ' 62%,' + c.c2 + ' 62%)"></button>'; }).join('') + '</div>',
      car: '<div class="gr g4 sc">' + Object.keys(window.SITO_CARATTERI).map(function (k) { var f = window.SITO_CARATTERI[k]; return op('car', k, '<div class="m" style="background:#e7eef8;color:#0a2a4d;font-size:30px;font-family:' + f.tit + ';font-weight:' + f.peso + '">Casa</div>', f.nome, car); }).join('') + '</div>',
      alto: '<div class="gr g3 sc">' + [['foto', 'Foto grande', 'linear-gradient(#7fb0d0 58%,' + C.c1 + ' 58%)'], ['meta', 'Foto a metà', 'linear-gradient(90deg,' + C.c1 + ' 50%,#7fb0d0 50%)'], ['colore', 'Solo colore', C.c1]].map(function (a) { return op('alto', a[0], '<div class="m" style="background:' + a[2] + '"></div>', a[1], alto); }).join('') + '</div>',
      foto: '<div class="up uno">' + posto((D.personalizzazione || {}).banner_url || D.foto_copertina_url, 'Foto in alto', 'cop') + '</div>' +
        '<label class="ag">' + ic('piu') + 'Aggiungi un lavoro<input type="file" accept="image/*" data-f="nuovo"></label>' +
        L.map(function (l, n) {
          return '<div class="lv"><div class="up">' + posto((S.prima || {})[l.id], 'Prima', 'prima:' + n) + posto(l.foto, 'Dopo', 'dopo:' + n) + '</div>' +
            '<input type="text" data-t="' + n + '" maxlength="80" placeholder="Che lavoro è? Es. Bagno completo" aria-label="Titolo del lavoro" value="' + esc(l.titolo) + '"' + lilla('l:' + l.id) + '>' +
            '<textarea data-d="' + n + '" rows="2" maxlength="600" placeholder="Due righe sul lavoro" aria-label="Due righe sul lavoro"' + lilla('l:' + l.id) + '>' + esc(l.descrizione) + '</textarea>' + emRiga('l:' + l.id) +
            ((S.prima || {})[l.id] ? '<button type="button" class="tg" data-tp="' + n + '">Togli il «prima»</button>' : '') + (l.nuovo ? '<button type="button" class="tg" data-tl="' + n + '">Togli il lavoro</button>' : '') + '</div>';
        }).join(''),
      sez: sez.map(function (s, n) { var nome = window.SN_SEZIONI.filter(function (x) { return x[0] === s[0]; })[0][1]; return '<div class="sz' + (s[1] ? '' : ' off') + '"><span>' + esc(nome) + '</span><button type="button" data-m="' + n + ',-1" aria-label="Sposta su ' + esc(nome) + '"' + (n ? '' : ' disabled') + '>' + ic('su') + '</button><button type="button" data-m="' + n + ',1" aria-label="Sposta giù ' + esc(nome) + '"' + (n < sez.length - 1 ? '' : ' disabled') + '>' + ic('giu') + '</button>' + (s[0] === 'rec' ? '<button type="button" class="on" disabled>Fissa</button>' : '<button type="button" class="on" data-o="' + n + '">' + (s[1] ? 'Si vede' : 'Nascosta') + '</button>') + '</div>'; }).join(''),
      testi: '<label class="fld">Nome<input type="text" data-i="nome" maxlength="80" value="' + esc(D.nome_attivita || D.nome) + '"></label><label class="fld">Una frase su di te<input type="text" data-i="frase" maxlength="90" placeholder="Es. Bagni e facciate a Rieti da 20 anni" value="' + esc(S.frase) + '"' + lilla('frase') + '></label>' + emRiga('frase') + '<label class="fld">Chi siamo<textarea data-i="descrizione" maxlength="3000"' + lilla('chi') + '>' + esc(D.descrizione) + '</textarea></label>' + emRiga('chi')
    };
    var sc = document.querySelector('.g.on .sc'), sx = sc ? sc.scrollLeft : 0, on = document.querySelector('.g.on'), gy = on ? on.scrollTop : 0, py = $('pan').scrollTop;
    $('tabs').innerHTML = TAB.map(function (t) { return '<button type="button" role="tab" data-tab="' + t[0] + '" aria-selected="' + (t[0] === tab) + '">' + t[1] + '</button>'; }).join('');
    $('gg').innerHTML = TAB.map(function (t) { return '<section class="g' + (t[0] === tab ? ' on' : '') + '" data-g="' + t[0] + '"><h2>' + t[2] + '</h2>' + H[t[0]] + '</section>'; }).join('');
    sc = document.querySelector('.g.on .sc'); if (sc) sc.scrollLeft = sx; on = document.querySelector('.g.on'); if (on) on.scrollTop = gy; $('pan').scrollTop = py;
  }

  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b || !D) return; var d = b.dataset;
    if (b.id === 'guarda' || b.id === 'modifica') { document.body.classList.toggle('ved', b.id === 'guarda'); manda('su'); return; }
    if (b.id === 'pubblica') { pubblica(); return; }
    if (d.em) { var k = b.closest('[data-emk]').dataset.emk; if (d.em === 'si') emUsa(k); else if (d.em === 'no') { delete EM[k]; disegnaEm({ k: k }); } else emChiedi(k, d.em === 'altra'); return; }
    if (d.tab) { tab = d.tab; pannello(); $('gg').querySelector('.g.on').scrollTop = 0; var z = $('tabs').querySelector('[aria-selected=true]'); $('tabs').scrollLeft = z.offsetLeft - ($('tabs').clientWidth - z.offsetWidth) / 2; return; }
    var vai = 'su';
    if (d.st) { var s = window.SITO_STILI.filter(function (x) { return x.k === d.st; })[0]; S.colore = s.colore; S.car = s.carattere; }
    else if (d.k) S[d.k] = d.x;
    else if (d.m) { var m = d.m.split(','), i = +m[0], j = i + (+m[1]), z2 = window.snSezioni(S.sez), t = z2[i]; z2[i] = z2[j]; z2[j] = t; S.sez = z2; vai = t[0]; }
    else if (d.o) { var z3 = window.snSezioni(S.sez); z3[d.o][1] = z3[d.o][1] ? 0 : 1; S.sez = z3; vai = z3[d.o][1] ? z3[d.o][0] : ''; }
    else if (d.tp) { delete S.prima[L[d.tp].id]; vai = 'lavori'; }
    else if (d.tl) { var via = L.splice(+d.tl, 1)[0]; if (S.prima) delete S.prima[via.id]; vai = 'lavori'; }
    else return;
    pannello(); cambiato(vai);
  });

  var tt; document.addEventListener('input', function (ev) {
    var t = ev.target, d = t.dataset; if (!D) return;
    if (d.i === 'frase') S.frase = t.value.trim(); else if (d.i === 'nome') D.nome_attivita = t.value; else if (d.i === 'descrizione') D.descrizione = t.value;
    else if (d.t) { L[d.t].titolo = t.value; L[d.t].toccato = true; } else if (d.d) { L[d.d].descrizione = t.value; L[d.d].toccato = true; } else return;
    /* «scrivimelo» diventa «sistemalo» appena c'e' qualcosa di scritto */
    var ke = d.i === 'frase' ? 'frase' : d.i === 'descrizione' ? 'chi' : d.t || d.d ? 'l:' + L[d.t || d.d].id : '', ee = ke && emTrova(ke);
    if (ee && !(EM[ke] || {}).attesa) { if (EM[ke]) EM[ke].err = ''; var pk = ee.querySelector('.em-ko'); if (pk) pk.remove(); ee.querySelector('.em-bt span').textContent = emTesto(ke) ? 'Emilia, sistemalo tu' : 'Emilia, scrivimelo tu'; }
    clearTimeout(tt); tt = setTimeout(function () { cambiato(); }, 250);
    sporco = true; stato();
  });

  /* ---- le foto ---- */
  async function carica(file) {
    var p = await window.preparaFileUpload(file);
    if (p.errore) throw new Error(p.errore);
    if (!p.compressa && !/^image\/(jpeg|png|webp|gif)$/.test(file.type)) throw new Error('Questa foto non si riesce a leggere. Salvala come JPG e riprova.');
    var est = p.compressa ? 'jpg' : file.type.split('/')[1].replace('jpeg', 'jpg');
    var dove = D.id + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.' + est;
    var r = await sb.storage.from('foto-lavori').upload(dove, p.file, { upsert: false, contentType: p.compressa ? 'image/jpeg' : file.type, cacheControl: '31536000' });
    if (r.error) throw new Error('La foto non è partita. Controlla la connessione e riprova.');
    return sb.storage.from('foto-lavori').getPublicUrl(dove).data.publicUrl;
  }
  document.addEventListener('change', async function (ev) {
    var t = ev.target, f = t.dataset.f, file = t.files && t.files[0]; if (!f || !file || !D) return;
    /* il lavoro si tiene per riferimento: mentre carica, l'elenco puo' cambiare */
    var p = f.split(':'), lav = L[p[1]];
    inCorso++; stato(); dico('Carico la foto…');
    try {
      var u = await carica(file);
      if (f === 'cop') { D.personalizzazione = Object.assign({}, D.personalizzazione, { banner_url: u, banner_pos: null }); D._cop = true; if (S.alto === 'colore') S.alto = 'foto'; }
      else if (f === 'nuovo') L.unshift({ id: 'nuovo-' + Date.now(), foto: u, titolo: '', descrizione: '', nuovo: true });
      else if (p[0] === 'prima') { S.prima = Object.assign({}, S.prima); S.prima[lav.id] = u; }
      else { lav.foto = u; lav.fotoNuova = true; }
      dico('Foto messa'); inCorso--; pannello(); cambiato(f === 'cop' ? 'su' : 'lavori');
    } catch (e) { inCorso--; stato(); t.value = ''; dico(e.message || 'La foto non è partita, riprova.', true); }
  });

  /* ---- «Pubblica» ---- */
  async function riga(q, che) { var r = await q; if (r.error || !r.data || !r.data.length) { console.error(che, r.error); throw new Error('Non sono riuscito a salvare ' + che + '. Riprova.'); } return r.data[0]; }
  async function pubblica() {
    if (salvo || inCorso || !sporco) return;
    var nome = String(D.nome_attivita || '').trim();
    if (!nome && D._nome) { dico('Manca il nome dell’impresa', true); return; }
    clearTimeout(tt); salvo = true; stato();
    try {
      /* prima i lavori: un «prima» si aggancia all'id vero della foto */
      for (var i = L.length - 1; i >= 0; i--) {
        var l = L[i];
        if (l.nuovo) {
          var n = await riga(sb.from('lavori_foto').insert({ owner_id: uid, foto: l.foto, titolo: String(l.titolo || '').trim(), descrizione: String(l.descrizione || '').trim(), pubblico: true, ordine: maxOrdine() }).select('*'), 'il lavoro nuovo');
          if (S.prima && S.prima[l.id]) { S.prima[n.id] = S.prima[l.id]; delete S.prima[l.id]; }
          var ek = EM['l:' + l.id]; if (ek) { delete EM[ek.k]; ek.k = 'l:' + n.id; EM[ek.k] = ek; }
          L[i] = n;
        } else if (l.toccato || l.fotoNuova) {
          await riga(sb.from('lavori_foto').update({ titolo: String(l.titolo || '').trim(), descrizione: String(l.descrizione || '').trim(), foto: l.foto }).eq('id', l.id).eq('owner_id', uid).select('id'), 'le foto');
          l.toccato = l.fotoNuova = false;
        }
      }
      /* si riparte da quello che c'e' ADESSO nel database: il pannello puo' aver salvato altro */
      var ora = await riga(sb.from('imprese').select('personalizzazione').eq('id', D.id), 'il profilo');
      var P = Object.assign({}, ora.personalizzazione, { scheda: S });
      if (D._cop) { P.banner_url = D.personalizzazione.banner_url; P.banner_pos = null; }
      var agg = { personalizzazione: P };
      if (nome && nome !== D._nome) agg.nome_attivita = nome;
      if (String(D.descrizione || '').trim() !== D._descr) agg.descrizione = String(D.descrizione || '').trim();
      await riga(sb.from('imprese').update(agg).eq('id', D.id).select('id'), 'il profilo');
      D.personalizzazione = P; D._cop = false; D._nome = nome || D._nome; D._descr = String(D.descrizione || '').trim();
      LILLA = {}; sporco = false; dico('Fatto: la tua scheda è online'); segna('pubblicata');
    } catch (e) { dico(e.message || 'Non sono riuscito a salvare. Riprova.', true); }
    salvo = false; stato(); pannello(); manda();
  }
  /* chi ha usato «Metti per prima» ha ordini sopra lo zero: il lavoro nuovo deve comunque venire in cima */
  function maxOrdine() { var m = L.reduce(function (x, l) { return Math.max(x, +l.ordine || 0); }, 0); return m ? m + 1 : 0; }
  /* «Pannello» con modifiche non pubblicate: la finestra nostra al posto di quella di Chrome */
  var dlg = document.createElement('dialog'); dlg.className = 'esci'; dlg.setAttribute('aria-labelledby', 'esci-t');
  dlg.innerHTML = '<h2 id="esci-t">Hai modifiche non pubblicate</h2><p>I clienti non le vedono ancora.</p><button type="button" class="bt o" data-u="pub">Pubblica e torna al pannello</button><button type="button" class="bt" data-u="resta">Resta qui</button><button type="button" class="bt via" data-u="via">Esci senza pubblicare</button>';
  document.body.appendChild(dlg);
  $('ind').addEventListener('click', function (e) { if (!sporco || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); dlg.showModal(); });
  dlg.addEventListener('click', async function (e) {
    var u = e.target.dataset.u; if (!u) return;
    dlg.close();
    if (u === 'via') { sporco = false; location.href = $('ind').href; }
    else if (u === 'pub') { if (inCorso) { dico('Aspetta: la foto si sta ancora caricando', true); return; } await pubblica(); if (!sporco) location.href = $('ind').href; }
  });
  window.addEventListener('beforeunload', function (e) { if (sporco) { e.preventDefault(); e.returnValue = ''; } });

  /* ---- partenza ---- */
  var css = document.createElement('style'); css.textContent = Object.keys(window.SITO_CARATTERI).map(window.sitoCaratteriCss).join(''); document.head.appendChild(css);
  async function parti(u) {
    uid = u.id;
    var r = await sb.from('imprese').select('*').eq('user_id', uid).order('id').limit(1);
    if (r.error) { fermo('Non riesco a caricare il tuo profilo. Controlla la connessione.', location.pathname, 'Riprova'); return; }
    if (!r.data || !r.data.length) { fermo('Con questo account non c’è una scheda impresa.', '/iscriviti', 'Iscriviti gratis'); return; }
    D = r.data[0]; D._nome = String(D.nome_attivita || '').trim(); D._descr = String(D.descrizione || '').trim(); $('ind').href = '/' + (PAN[D.tipo] || PAN.impresa);
    var s = (D.personalizzazione || {}).scheda; S = s && typeof s === 'object' ? JSON.parse(JSON.stringify(s)) : {};
    var f = await sb.from('lavori_foto').select('*').eq('owner_id', uid).eq('pubblico', true).order('ordine', { ascending: false }).order('created_at', { ascending: false });
    if (f.error) { fermo('Non riesco a caricare le tue foto. Controlla la connessione.', location.pathname, 'Riprova'); return; }
    L = (f.data || []).filter(function (l) { return /^https?:\/\//i.test(l.foto || ''); });
    pannello(); stato(); $('velo').hidden = true; segna('aperta');
    $('scheda').src = '/profilo-impresa.html?id=' + encodeURIComponent(D.id) + '&crea=1';
  }
  var via = false;
  sb.auth.onAuthStateChange(function (ev, ses) {
    if (via) return;
    if (ses && ses.user) { via = true; setTimeout(function () { parti(ses.user); }, 0); }
    else if (ev === 'INITIAL_SESSION') fermo('Per creare il tuo profilo devi entrare nel tuo account.', '/login-impresa.html?redirect=crea-profilo', 'Accedi');
  });
})();
