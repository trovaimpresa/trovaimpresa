/* =====================================================================
   21 dic 2026 — «CREA IL TUO PROFILO» (crea-profilo.html)
   L'impresa sceglie, la scheda vera dentro la cornice cambia subito.
   Dove si salva (solo con «Pubblica»):
     imprese.personalizzazione.scheda  → stile, colore, ordine, frase, foto «prima»
     imprese.personalizzazione.banner_url → la foto in alto (la stessa di sempre)
     imprese.nome_attivita / descrizione  → solo se cambiati
     lavori_foto → titoli, lavori nuovi, tolti, «Metti per prima», «Si vede»
     imprese.sa_fare → «Cosa fai»: marche e lavori particolari (26 dic 2026, liste in js/sa-fare.js)
     prezzi_impresa, video_lavori → 22 dic 2026: prima stavano in tre sezioni del pannello
   Unica cosa che vale SUBITO, con la sua domanda: pagina accesa/spenta (imprese.vetrina_attiva).
   Le foto si caricano appena scelte (deposito foto-lavori, cartella dell'impresa),
   ma finche' non si pubblica nessuna pagina le usa.
   Colori, scritte e stili: js/sito-web-comune.js. Le parti: js/scheda-nuova.js.
   ===================================================================== */
(function () {
  var sb = window.supabase.createClient('https://nacvrsgkyfavykxjxszu.supabase.co', 'sb_publishable_TnPNRwYVQu3IlwY4GpZsUg_okv0sI0R');
  var PAN = { impresa: 'pannello-impresa.html', artigiano: 'pannello-artigiano.html', professionista: 'pannello-professionisti.html' };
  var I = { mov: '<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>', su: '<path d="M6 15l6-6 6 6"/>', giu: '<path d="M6 9l6 6 6-6"/>', cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', piu: '<path d="M12 5v14M5 12h14"/>', ste: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/>' };
  function ic(k) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + I[k] + '</svg>'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(id) { return document.getElementById(id); }
  function sfondo(u) { return u ? "background-image:url('" + esc(String(u).replace(/['\\\n]/g, encodeURIComponent)) + "')" : ''; }

  var uid = null, D = null, S = {}, L = [], PZ = [], VI = [], pzMossi = false, tab = 'stile', sporco = false, inCorso = 0, salvo = false, pronta = false, tuttiColori = false;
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

  var TAB = [['stile', 'Stile', 'Com’è la tua impresa?'], ['colore', 'Colore', 'Il tuo colore'], ['foto', 'Foto', 'Le tue foto'], ['fare', 'Cosa fai', 'Cosa sai fare'], ['testi', 'Nome', 'Nome e presentazione'], ['prezzi', 'Prezzi', 'I tuoi prezzi'], ['video', 'Video', 'I tuoi video'], ['car', 'Scritte', 'Il tipo di scritta'], ['alto', 'In alto', 'La parte in alto'], ['sez', 'Sezioni', 'Sposta o nascondi'], ['accesa', 'Accesa', 'Chi vede la tua pagina']];
  function spenta() { return D.vetrina_attiva === false; }
  /* quello che il cliente vedrebbe adesso: fuori le righe tolte, quelle a meta' e le foto nascoste */
  function http(u) { return /^https?:\/\//i.test(u || ''); }
  function sivede(l) { return !l.via && l.pubblico !== false && http(l.foto); }
  function pzBuono(p) { return !p.via && String(p.voce || '').trim().length >= 2 && p.prezzo > 0 && p.prezzo < 10000000; }
  function viVuoto(v) { return !String(v.video_url || '').trim() && !String(v.descrizione || '').trim(); }
  function viBuono(v) { return !v.via && !!window.estraiVideoEmbed(String(v.video_url || '').trim()); }
  function pzVuoto(p) { return p.nuovo && !String(p.voce || '').trim() && !String(p.testo || '').trim() && !String(p.nota || '').trim(); }

  var tm; function dico(t, ko) { var e = $('tst'); e.textContent = t; e.className = 'tst on' + (ko ? ' ko' : ''); clearTimeout(tm); tm = setTimeout(function () { e.className = 'tst'; }, ko ? 6000 : 3000); }
  function fermo(t, link, scritta) { var v = $('velo'); v.hidden = false; v.innerHTML = '<div><p>' + esc(t) + '</p>' + (link ? '<a href="' + link + '">' + esc(scritta) + '</a>' : '') + '</div>'; }

  /* ---- la scheda dentro la cornice ---- */
  function manda(vai) {
    if (!pronta) return;
    var d = Object.assign({}, D, { personalizzazione: Object.assign({}, D.personalizzazione, { scheda: S }) });
    $('scheda').contentWindow.postMessage({ ti: 'sn', d: d, lavori: L.filter(sivede).map(function (l) { return { id: l.id, u: l.foto, titolo: l.titolo || '', descrizione: l.descrizione || '' }; }),
      prezzi: PZ.filter(pzBuono).map(function (p) { return { voce: p.voce, prezzo: p.prezzo, unita: p.unita, a_partire_da: p.a_partire_da, nota: p.nota }; }),
      video: VI.filter(viBuono).map(function (v) { return { video_url: String(v.video_url).trim(), descrizione: v.descrizione || '' }; }), vai: vai || '' }, location.origin);
  }
  window.addEventListener('message', function (ev) {
    if (ev.origin !== location.origin || ev.source !== $('scheda').contentWindow || !ev.data || ev.data.ti !== 'sn-pronta') return;
    pronta = true; manda(); if (parte()) setTimeout(function () { manda(parte()); }, 1200);   /* arrivato con #prezzi: la scheda si mostra li' */
  });
  function parte() { return { foto: 'lavori', prezzi: 'prezzi', video: 'video', fare: 'servizi' }[tab] || ''; }
  function centra() { var z = $('tabs').querySelector('[aria-selected=true]'); $('tabs').scrollLeft = z.offsetLeft - ($('tabs').clientWidth - z.offsetWidth) / 2; }
  function cambiato(vai) { sporco = true; stato(); manda(vai); }
  function stato() { var b = $('pubblica'); b.disabled = salvo || inCorso > 0 || !sporco; b.textContent = salvo ? 'Salvo…' : inCorso ? 'Carico…' : 'Pubblica'; $('spe').hidden = !spenta(); }

  /* ---- il pannello delle scelte ---- */
  function coloreOra() {
    if (window.SITO_COLORI[S.colore]) return window.SITO_COLORI[S.colore];
    var m = window.sitoScurisci((D.personalizzazione || {}).colore_header || ''); return m ? { c1: m, c2: '#ff8800' } : window.SITO_COLORI.blu;
  }
  function op(k, v, m, n, su) { return '<button type="button" class="op" data-k="' + k + '" data-x="' + v + '" aria-pressed="' + (su === v) + '">' + m + esc(n) + '</button>'; }
  function posto(u, etichetta, dati) { return '<label class="' + (u ? 'pieno' : '') + '" style="' + sfondo(u) + '"><input type="file" accept="image/*" data-f="' + dati + '" aria-label="' + esc(etichetta) + '"><b>' + ic('cam') + esc(etichetta) + '</b></label>'; }
  /* ---- 24 dic 2026: foto in alto e LOGO, con «Cambia» e «Sposta» ----
     Prima il logo e il «riposiziona» stavano solo nel pannello. SP = quale delle due si sta spostando. */
  var SP = null, FORMA = {};
  function urlCima(q) { return http((q === 'cop' ? (D.personalizzazione || {}).banner_url || D.foto_copertina_url : D.logo_url)) ? (q === 'cop' ? (D.personalizzazione || {}).banner_url || D.foto_copertina_url : D.logo_url) : ''; }
  function posCima(q) { var m = /^(\d{1,3})% (\d{1,3})%$/.exec((D.personalizzazione || {})[q === 'cop' ? 'banner_pos' : 'logo_pos'] || ''); return m && +m[1] <= 100 && +m[2] <= 100 ? [+m[1], +m[2]] : [50, 50]; }
  function cima(q) {
    var u = urlCima(q), nome = q === 'cop' ? 'Foto in alto' : 'Logo', p = posCima(q), su = SP === q;
    if (!u) return '<div class="cm ' + q + '"><b class="et">' + nome + '</b><div class="up uno">' + posto('', q === 'cop' ? 'Metti la foto' : 'Metti', q) + '</div></div>';
    return '<div class="cm ' + q + (su ? ' su' : '') + '"><b class="et">' + nome + '</b><div class="ft" data-ft="' + q + '"' + (su ? ' tabindex="0" role="group" aria-label="Trascina la foto, o usa le frecce"' : '') + ' style="' + sfondo(u) + ';background-position:' + p[0] + '% ' + p[1] + '%"></div>' +
      '<div class="bb">' + (su ? '<button type="button" class="mv ok" data-sp="">Fatto</button><span class="tr">Trascina la foto</span>'
        : '<label class="mv">' + ic('cam') + 'Cambia<input type="file" accept="image/*" data-f="' + q + '" aria-label="Cambia: ' + nome + '"></label><button type="button" class="mv" data-sp="' + q + '">' + ic('mov') + 'Sposta</button>') + '</div>' +
      (q === 'cop' && S.alto === 'colore' ? '<p class="av">I clienti non la vedono: hai scelto «Solo colore».</p><button type="button" class="mv" data-k="alto" data-x="foto">Falla vedere</button>' : '') + '</div>';
  }
  function misura(q) { var u = urlCima(q); if (FORMA[u]) return Promise.resolve(FORMA[u]); return new Promise(function (k, no) { var im = new Image(); im.onload = function () { k(FORMA[u] = [im.naturalWidth, im.naturalHeight]); }; im.onerror = no; im.src = u; }); }
  function sborda(q, e) { var f = FORMA[urlCima(q)], w = e.clientWidth, h = e.clientHeight; if (!f) return [0, 0]; var s = Math.max(w / f[0], h / f[1]); return [f[0] * s - w, f[1] * s - h]; }
  async function sposta(q) {
    if (!q) { SP = null; pannello(); return; }
    try { await misura(q); } catch (e) { dico('Non riesco a leggere la foto. Riprova.', true); return; }
    var e = document.querySelector('[data-ft=' + q + ']'), s = e ? sborda(q, e) : [0, 0];
    if (s[0] < 2 && s[1] < 2) { dico('Si vede già tutta: non c’è niente da spostare'); return; }
    SP = q; pannello(); e = document.querySelector('[data-ft=' + q + ']'); if (e) e.focus({ preventScroll: true });
  }
  function metti(q, x, y) {
    var p = [x, y].map(function (n) { return Math.max(0, Math.min(100, Math.round(n))); }), t = p[0] + '% ' + p[1] + '%', c = q === 'cop' ? 'banner_pos' : 'logo_pos', agg = {}; agg[c] = t;
    D.personalizzazione = Object.assign({}, D.personalizzazione, agg); D[q === 'cop' ? '_cpos' : '_lpos'] = true;
    var e = document.querySelector('[data-ft=' + q + ']'); if (e) e.style.backgroundPosition = t; cambiato('');
  }
  var dr = null;
  document.addEventListener('pointerdown', function (ev) { var e = SP && ev.target.closest('[data-ft=' + SP + ']'); if (!e) return; ev.preventDefault(); dr = { x: ev.clientX, y: ev.clientY, p: posCima(SP), s: sborda(SP, e) }; });
  document.addEventListener('pointermove', function (ev) { if (!dr || !SP) return; metti(SP, dr.s[0] > 1 ? dr.p[0] - (ev.clientX - dr.x) / dr.s[0] * 100 : dr.p[0], dr.s[1] > 1 ? dr.p[1] - (ev.clientY - dr.y) / dr.s[1] * 100 : dr.p[1]); });
  ['pointerup', 'pointercancel'].forEach(function (n) { document.addEventListener(n, function () { dr = null; }); });
  document.addEventListener('keydown', function (ev) { var k = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[ev.key]; if (!k || !SP || !ev.target.closest('[data-ft]')) return; ev.preventDefault(); var p = posCima(SP); metti(SP, p[0] + k[0], p[1] + k[1]); });
  /* una cosa tolta resta li', da rimettere, finche' non si pubblica */
  function tolto(t, a) { return '<div class="lv tolto"><span>' + esc(t) + '</span><button type="button" data-a="' + a + '">Rimetti</button></div>'; }
  function idee() { return D.tipo === 'professionista' ? IDEE_P : IDEE; }
  var IDEE = ['Rifacimento bagno completo', 'Tinteggiatura', 'Posa pavimento', 'Rifacimento tetto', 'Impianto elettrico', 'Cappotto termico'], IDEE_P = ['Pratica CILA', 'Pratica SCIA', 'Attestato APE', 'Rilievo e planimetria', 'Direzione lavori', 'Perizia tecnica'];
  /* 26 dic 2026 — «Cosa fai»: marche e lavori particolari. Le liste stanno in js/sa-fare.js */
  var SF = null, sfAperta = null, sfTutti = false;
  function sfTasto(a, t, su) { return '<button type="button" class="sf" data-sf="' + esc(a) + '" aria-pressed="' + !!su + '">' + esc(t) + '</button>'; }
  function sfAltro(k, scritta) { return '<div class="sfa"><input type="text" maxlength="40" data-sfi="' + k + '" placeholder="' + scritta + '" aria-label="' + scritta + '"><button type="button" data-sf="+|' + k + '">Aggiungi</button></div>'; }
  function fare() {
    var C = window.SaFare.COSE, mie = window.SaFare.cose(D), cose = mie.concat(Object.keys(SF.marche).filter(function (k) { return mie.indexOf(k) < 0; }));
    if (sfAperta && cose.indexOf(sfAperta) < 0) cose.push(sfAperta);
    var pro = D.tipo === 'professionista', altre = Object.keys(C).filter(function (k) { return cose.indexOf(k) < 0; });
    var righe = cose.map(function (k) {
      var su = SF.marche[k] || [], tutte = su[0] === '*', ap = sfAperta === k;
      return '<div class="sfr' + (ap ? ' ap' : '') + '"><button type="button" class="sft" data-sf="a|' + k + '" aria-expanded="' + ap + '"><span><b>' + C[k][0] + '</b>' + (su.length ? '<i>' + esc(tutte ? 'Tutte le marche' : su.join(', ')) + '</i>' : '') + '</span>' + ic(ap ? 'su' : 'giu') + '</button>' +
        (ap ? '<div class="sfl">' + sfTasto('m|' + k + '|*', 'Tutte le marche', tutte) + C[k][1].concat(su.filter(function (m) { return m !== '*' && C[k][1].indexOf(m) < 0; })).map(function (m) { return sfTasto('m|' + k + '|' + m, m, !tutte && su.indexOf(m) >= 0); }).join('') + '</div>' + sfAltro(k, 'Un’altra marca') : '') + '</div>';
    }).join('');
    var marche = pro ? '' : (cose.length ? '<b class="et2">Su quali marche lavori?</b>' + righe : '') + '<b class="et2">' + (cose.length ? 'Lavori anche su altro?' : 'Ripari o installi qualcosa?') + '</b><div class="sfl">' + altre.map(function (k) { return '<button type="button" class="sf piu" data-sf="a|' + k + '">' + ic('piu') + C[k][0] + '</button>'; }).join('') + '</div>';
    var tuttiL = window.SaFare.lavori(D), L1 = tuttiL.concat(SF.lavori.filter(function (l) { return tuttiL.indexOf(l) < 0; })), vedo = sfTutti ? L1 : L1.filter(function (l, i) { return i < 14 || SF.lavori.indexOf(l) >= 0; });
    var lavori = '<b class="et2">Quali lavori particolari fai?</b><div class="sfl">' + vedo.map(function (l) { return sfTasto('l|' + l, l, SF.lavori.indexOf(l) >= 0); }).join('') + (vedo.length < L1.length ? '<button type="button" class="sf piu" data-sf="t">Vedi altri ' + (L1.length - vedo.length) + '</button>' : '') + '</div>' + sfAltro('lavori', 'Un altro lavoro');
    return mie.length ? marche + lavori : lavori + marche;
  }
  /* una scritta non e' una marca: niente link ne' numeri di telefono */
  function sfMale(v) { return /https?:|www\.|@|\.(it|com|net|org|eu)\b|\d[\d ./-]{6,}/i.test(v); }
  /* ridisegna tenendo quello che si stava scrivendo e il tasto appena toccato */
  function sfDisegna(a, tolta) {
    var t = {}; [].forEach.call(document.querySelectorAll('[data-sfi]'), function (e) { if (e.dataset.sfi !== tolta) t[e.dataset.sfi] = e.value; });
    pannello();
    [].forEach.call(document.querySelectorAll('[data-sfi]'), function (e) { if (t[e.dataset.sfi]) e.value = t[e.dataset.sfi]; });
    var b = tolta ? document.querySelector('[data-sfi="' + tolta + '"]') : [].filter.call(document.querySelectorAll('[data-sf]'), function (e) { return e.dataset.sf === a; })[0]; if (b) b.focus({ preventScroll: true });
  }
  function sfFai(a) {
    var p = a.split('|'), i, v;
    if (p[0] === 'a') { sfAperta = sfAperta === p[1] ? '' : p[1]; sfDisegna(a); return; }
    if (p[0] === 't') { sfTutti = true; sfDisegna(a); return; }
    if (p[0] === '+') {
      var c = document.querySelector('[data-sfi="' + p[1] + '"]'); v = c.value.replace(/[|*]/g, ' ').replace(/\s+/g, ' ').trim(); if (v.length < 2) { c.focus(); return; }
      if (sfMale(v)) { dico('Qui va solo il nome, senza link e senza numeri di telefono', true); c.focus(); return false; }
      var lista = p[1] === 'lavori' ? window.SaFare.lavori(D) : window.SaFare.COSE[p[1]][1], gia = lista.filter(function (x) { return x.toLowerCase() === v.toLowerCase(); })[0]; v = gia || v;
      if (p[1] === 'lavori') { if (SF.lavori.indexOf(v) < 0) SF.lavori.push(v); } else { var q = (SF.marche[p[1]] || []).filter(function (m) { return m !== '*'; }); if (q.indexOf(v) < 0) q.push(v); SF.marche[p[1]] = q; }
    } else if (p[0] === 'l') { i = SF.lavori.indexOf(p[1]); if (i < 0) SF.lavori.push(p[1]); else SF.lavori.splice(i, 1); }
    else { var m = SF.marche[p[1]] || []; if (p[2] === '*') m = m[0] === '*' ? [] : ['*']; else { m = m.filter(function (x) { return x !== '*'; }); i = m.indexOf(p[2]); if (i < 0) m.push(p[2]); else m.splice(i, 1); } if (m.length) SF.marche[p[1]] = m; else delete SF.marche[p[1]]; }
    D.sa_fare = SF; D._fare = true; sfDisegna(a, p[0] === '+' ? p[1] : ''); cambiato('servizi');
  }
  function pannello() {
    var prima = L.filter(sivede)[0], C = coloreOra(), car = window.SITO_CARATTERI[S.car] ? S.car : 'moderno', sez = window.snSezioni(S.sez), alto = S.alto || 'foto', noColore = !window.SITO_COLORI[S.colore] && !(D.personalizzazione || {}).colore_header;
    var H = {
      stile: '<div class="gr g4 sc">' + window.SITO_STILI.map(function (s) { var c = window.SITO_COLORI[s.colore], f = window.SITO_CARATTERI[s.carattere]; return '<button type="button" class="op" data-st="' + s.k + '" aria-pressed="' + (S.colore === s.colore && S.car === s.carattere) + '"><div class="m" style="background:' + c.c1 + ';color:#fff;font-family:' + f.tit + ';font-weight:' + f.peso + '">Abc<i style="background:' + c.c2 + '"></i></div>' + esc(s.nome) + '</button>'; }).join('') + '</div>' +
        /* 25 dic 2026: lo stesso «Vetro liquido» di Studio Web (body.sn-vetro in css/scheda-nuova.css) */
        '<b class="et2">L’effetto</b><div class="gr g2">' + op('bordi', 'con', '<div class="m ve" style="background:' + C.c1 + '"><b style="background:#fff;color:' + C.c1 + '">Abc</b></div>', 'Normale', S.bordi === 'vetro' ? 'vetro' : 'con') +
        op('bordi', 'vetro', '<div class="m ve liq" style="--a:' + C.c1 + ';--b:' + C.c2 + '"><b style="color:' + C.c1 + '">Abc</b></div>', 'Vetro liquido', S.bordi) + '</div>',
      colore: [false, true].map(function (past) { return (past ? '<b class="et2">Pastello</b>' : '') + '<div class="gr g8">' + window.sitoColoriInFila(past, S.colore, tuttiColori, 8).slice(0, tuttiColori ? 99 : 8).map(function (k) { var c = window.SITO_COLORI[k]; return '<button type="button" class="cl" data-k="colore" data-x="' + k + '" title="' + c.nome + '" aria-label="' + c.nome + '" aria-pressed="' + (S.colore === k || (noColore && k === 'blu')) + '" style="background:linear-gradient(135deg,' + c.c1 + ' 62%,' + c.c2 + ' 62%)"></button>'; }).join('') + '</div>'; }).join('') +
        '<button type="button" class="tutti" data-tutti="1" aria-expanded="' + tuttiColori + '">' + (tuttiColori ? 'Vedi meno colori' : 'Vedi tutti i colori (' + Object.keys(window.SITO_COLORI).length + ')') + '</button>',
      car: '<div class="gr g4 sc">' + Object.keys(window.SITO_CARATTERI).map(function (k) { var f = window.SITO_CARATTERI[k]; return op('car', k, '<div class="m" style="background:#e7eef8;color:#0a2a4d;font-size:30px;font-family:' + f.tit + ';font-weight:' + f.peso + '">Casa</div>', f.nome, car); }).join('') + '</div>',
      alto: '<div class="gr g3 sc">' + [['foto', 'Foto grande', 'linear-gradient(#7fb0d0 58%,' + C.c1 + ' 58%)'], ['meta', 'Foto a metà', 'linear-gradient(90deg,' + C.c1 + ' 50%,#7fb0d0 50%)'], ['colore', 'Solo colore', C.c1]].map(function (a) { return op('alto', a[0], '<div class="m" style="background:' + a[2] + '"></div>', a[1], alto); }).join('') + '</div>',
      foto: '<div class="cima">' + cima('cop') + cima('logo') + '</div><b class="et2">I tuoi lavori</b>' +
        '<label class="ag">' + ic('piu') + 'Aggiungi un lavoro<input type="file" accept="image/*" data-f="nuovo"></label>' +
        L.map(function (l, n) {
          if (l.via) return tolto('Foto tolta' + (l.titolo ? ': ' + l.titolo : ''), 'foto-si:' + n);
          return '<div class="lv' + (l.pubblico === false ? ' off' : '') + '"><div class="up">' + posto((S.prima || {})[l.id], 'Prima', 'prima:' + n) + posto(l.foto, 'Dopo', 'dopo:' + n) + '</div>' +
            '<input type="text" data-t="' + n + '" maxlength="80" placeholder="Che lavoro è? Es. Bagno completo" aria-label="Titolo del lavoro" value="' + esc(l.titolo) + '"' + lilla('l:' + l.id) + '>' +
            '<textarea data-d="' + n + '" rows="2" maxlength="600" placeholder="Due righe sul lavoro" aria-label="Due righe sul lavoro"' + lilla('l:' + l.id) + '>' + esc(l.descrizione) + '</textarea>' + emRiga('l:' + l.id) +
            '<label class="ck"><input type="checkbox" data-pub="' + n + '"' + (l.pubblico === false ? '' : ' checked') + '>I clienti la vedono</label>' +
            '<div class="az">' + (l === prima ? '<b class="st">' + ic('ste') + 'Prima foto</b>' : l.pubblico === false ? '' : '<button type="button" class="st" data-a="prima:' + n + '">' + ic('ste') + 'Metti per prima</button>') +
            '<button type="button" class="tg" ' + (l.nuovo ? 'data-tl="' + n + '"' : 'data-a="foto-no:' + n + '"') + '>Togli il lavoro</button>' + ((S.prima || {})[l.id] ? '<button type="button" class="tg" data-tp="' + n + '">Togli il «prima»</button>' : '') + '</div></div>';
        }).join(''),
      fare: fare(),
      prezzi: PZ.map(function (p, n) {
          if (p.via) return tolto('Prezzo tolto: ' + p.voce, 'pz-si:' + n);
          return '<div class="lv"><label class="cp">Il lavoro<input type="text" data-pz="' + n + ':voce" maxlength="120" placeholder="Es. ' + idee()[0] + '" value="' + esc(p.voce) + '"></label>' +
            '<div class="due"><label class="cp">Prezzo in euro<input type="text" inputmode="decimal" data-pz="' + n + ':testo" placeholder="Es. 6000" value="' + esc(p.testo) + '"></label><label class="cp">Come si conta<select data-pz="' + n + ':unita">' + Object.keys(window.PREZZI_UNITA).map(function (u) { return '<option value="' + u + '"' + (p.unita === u ? ' selected' : '') + '>' + window.PREZZI_UNITA[u] + '</option>'; }).join('') + '</select></label></div>' +
            '<label class="ck"><input type="checkbox" data-pz="' + n + ':a_partire_da"' + (p.a_partire_da ? ' checked' : '') + '>Scrivi «da» davanti al prezzo</label>' +
            '<label class="cp">Una riga in più, se vuoi<input type="text" data-pz="' + n + ':nota" maxlength="200" placeholder="Es. ' + (D.tipo === 'professionista' ? 'Diritti di segreteria esclusi' : 'Sanitari e piastrelle esclusi') + '" value="' + esc(p.nota) + '"></label>' +
            '<div class="az"><button type="button" class="fr" data-a="pz-su:' + n + '" aria-label="Sposta su"' + (n ? '' : ' disabled') + '>' + ic('su') + '</button><button type="button" class="fr" data-a="pz-giu:' + n + '" aria-label="Sposta giù"' + (n < PZ.length - 1 ? '' : ' disabled') + '>' + ic('giu') + '</button><button type="button" class="tg" data-a="pz-no:' + n + '">Togli il prezzo</button></div></div>';
        }).join('') + (PZ.filter(function (p) { return !p.via; }).length < 40 ? '<button type="button" class="ag" data-a="pz-nuovo">' + ic('piu') + 'Aggiungi un prezzo</button><div class="idee">' + idee().filter(function (t) { return !PZ.some(function (p) { return !p.via && p.voce === t; }); }).map(function (t) { return '<button type="button" data-a="pz-idea:' + idee().indexOf(t) + '">' + t + '</button>'; }).join('') + '</div>' : '<p class="nt">Hai 40 prezzi, il massimo.</p>'),
      video: '<button type="button" class="ag" data-a="vi-nuovo">' + ic('piu') + 'Aggiungi un video</button>' + VI.map(function (v, n) {
          if (v.via) return tolto('Video tolto' + (v.descrizione ? ': ' + v.descrizione : ''), 'vi-si:' + n);
          return '<div class="lv"><label class="cp">Il link del video (YouTube o Vimeo)<input type="url" data-vi="' + n + ':video_url" placeholder="https://www.youtube.com/watch?v=…" value="' + esc(v.video_url) + '"></label>' +
            '<textarea data-vi="' + n + ':descrizione" rows="2" maxlength="600" placeholder="Due righe sul video" aria-label="Due righe sul video">' + esc(v.descrizione) + '</textarea><div class="az"><button type="button" class="tg" data-a="vi-no:' + n + '">Togli il video</button></div></div>';
        }).join(''),
      accesa: '<div class="acc' + (spenta() ? ' no' : '') + '"><b>' + (spenta() ? 'La tua pagina è spenta' : 'La tua pagina è accesa') + '</b><p>' + (spenta() ? 'Non esci nelle ricerche. Il gestionale funziona lo stesso.' : D.is_test ? 'Questo è un account di prova: i clienti non la vedono.' : 'I clienti ti trovano nelle ricerche e possono scriverti.') + '</p><button type="button" class="bt ' + (spenta() ? 'o' : 'sp') + '" data-a="' + (spenta() ? 'accendi' : 'spegni') + '">' + (spenta() ? 'Accendi la pagina' : 'Spegni la pagina') + '</button></div>',
      sez: sez.map(function (s, n) { var nome = window.SN_SEZIONI.filter(function (x) { return x[0] === s[0]; })[0][1]; return '<div class="sz' + (s[1] ? '' : ' off') + '"><span>' + esc(nome) + '</span><button type="button" data-m="' + n + ',-1" aria-label="Sposta su ' + esc(nome) + '"' + (n ? '' : ' disabled') + '>' + ic('su') + '</button><button type="button" data-m="' + n + ',1" aria-label="Sposta giù ' + esc(nome) + '"' + (n < sez.length - 1 ? '' : ' disabled') + '>' + ic('giu') + '</button>' + (s[0] === 'rec' ? '<button type="button" class="on" disabled>Fissa</button>' : '<button type="button" class="on" data-o="' + n + '">' + (s[1] ? 'Si vede' : 'Nascosta') + '</button>') + '</div>'; }).join(''),
      testi: '<label class="fld">Nome<input type="text" data-i="nome" maxlength="80" value="' + esc(D.nome_attivita || D.nome) + '"></label><label class="fld">Una frase su di te<input type="text" data-i="frase" maxlength="90" placeholder="Es. Bagni e facciate a Rieti da 20 anni" value="' + esc(S.frase) + '"' + lilla('frase') + '></label>' + emRiga('frase') + '<label class="fld">Chi siamo<textarea data-i="descrizione" maxlength="3000"' + lilla('chi') + '>' + esc(D.descrizione) + '</textarea></label>' + emRiga('chi')
    };
    var sc = document.querySelector('.g.on .sc'), sx = sc ? sc.scrollLeft : 0, on = document.querySelector('.g.on'), gy = on ? on.scrollTop : 0, py = $('pan').scrollTop;
    $('tabs').innerHTML = TAB.map(function (t) { return '<button type="button" role="tab" data-tab="' + t[0] + '" aria-selected="' + (t[0] === tab) + '">' + (t[0] === 'accesa' && spenta() ? 'Spenta' : t[1]) + '</button>'; }).join('');
    $('gg').innerHTML = TAB.map(function (t) { return '<section class="g' + (t[0] === tab ? ' on' : '') + '" data-g="' + t[0] + '"><h2>' + t[2] + '</h2>' + H[t[0]] + '</section>'; }).join('');
    sc = document.querySelector('.g.on .sc'); if (sc) sc.scrollLeft = sx; on = document.querySelector('.g.on'); if (on) on.scrollTop = gy; $('pan').scrollTop = py;
  }

  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('button'); if (!b || !D) return; var d = b.dataset;
    if (b.id === 'guarda' || b.id === 'modifica') { document.body.classList.toggle('ved', b.id === 'guarda'); manda('su'); return; }
    if (b.id === 'pubblica') { pubblica(); return; }
    if (d.em) { var k = b.closest('[data-emk]').dataset.emk; if (d.em === 'si') emUsa(k); else if (d.em === 'no') { delete EM[k]; disegnaEm({ k: k }); } else emChiedi(k, d.em === 'altra'); return; }
    if (d.sp != null) { sposta(d.sp); return; }
    if (d.tutti) { tuttiColori = !tuttiColori; pannello(); return; }
    if (d.tab) { tab = d.tab; SP = null; pannello(); $('gg').querySelector('.g.on').scrollTop = 0; $('pan').scrollTop = 0; if (parte()) manda(parte()); centra(); return; }
    if (d.sf) { sfFai(d.sf); return; }
    if (d.a) { fai(d.a.split(':')[0], +d.a.split(':')[1]); return; }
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

  /* i pulsanti di foto, prezzi, video e pagina accesa/spenta (22 dic 2026) */
  function fai(che, n) {
    var vai = /^pz/.test(che) ? 'prezzi' : /^vi/.test(che) ? 'video' : 'lavori', fuoco = '';
    if (che === 'accendi' || che === 'spegni') { chiediVetrina(che === 'accendi'); return; }
    if (che === 'foto-no') L[n].via = true; else if (che === 'foto-si') L[n].via = false;
    else if (che === 'prima') { var l = L.splice(n, 1)[0]; l.ordine = L.reduce(function (x, y) { return Math.max(x, +y.ordine || 0); }, 0) + 1; l.toccato = true; L.unshift(l); setTimeout(function () { document.querySelector('.g.on').scrollTop = 0; $('pan').scrollTop = 0; }, 0); }
    else if (che === 'pz-nuovo' || che === 'pz-idea') { PZ.push({ nuovo: true, voce: che === 'pz-idea' ? idee()[n] : '', testo: '', prezzo: NaN, unita: 'lavoro', a_partire_da: true, nota: '' }); fuoco = '[data-pz="' + (PZ.length - 1) + (che === 'pz-idea' ? ':testo"]' : ':voce"]'); }
    else if (che === 'pz-no') { if (PZ[n].nuovo) PZ.splice(n, 1); else PZ[n].via = true; } else if (che === 'pz-si') PZ[n].via = false;
    else if (che === 'pz-su' || che === 'pz-giu') { var j = n + (che === 'pz-su' ? -1 : 1), p = PZ[n]; PZ[n] = PZ[j]; PZ[j] = p; pzMossi = true; }
    else if (che === 'vi-nuovo') { VI.unshift({ nuovo: true, video_url: '', descrizione: '' }); fuoco = '[data-vi="0:video_url"]'; }
    else if (che === 'vi-no') { if (VI[n].nuovo) VI.splice(n, 1); else VI[n].via = true; } else if (che === 'vi-si') VI[n].via = false;
    pannello(); cambiato(fuoco ? '' : vai);
    if (fuoco) { var e = document.querySelector(fuoco); e.focus({ preventScroll: true }); e.closest('.lv').scrollIntoView({ block: 'center' }); }
  }

  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && D && e.target.dataset && e.target.dataset.sfi) { e.preventDefault(); sfFai('+|' + e.target.dataset.sfi); } });
  var tt; document.addEventListener('input', function (ev) {
    var t = ev.target, d = t.dataset, q; if (!D) return;
    if (d.sfi) { if (t.value.trim()) { sporco = true; stato(); } return; }
    if (d.pub) { L[d.pub].pubblico = t.checked; L[d.pub].toccato = true; pannello(); cambiato('lavori'); return; }
    if (d.pz) { q = d.pz.split(':'); var p = PZ[q[0]]; p[q[1]] = t.type === 'checkbox' ? t.checked : t.value; if (q[1] === 'testo') p.prezzo = window.prezzoLeggi(t.value); p.toccato = true; clearTimeout(tt); tt = setTimeout(function () { cambiato('prezzi'); }, 400); sporco = true; stato(); return; }
    if (d.vi) { q = d.vi.split(':'); VI[q[0]][q[1]] = t.value; VI[q[0]].toccato = true; clearTimeout(tt); tt = setTimeout(function () { cambiato('video'); }, 400); sporco = true; stato(); return; }
    if (d.i === 'frase') S.frase = t.value.trim(); else if (d.i === 'nome') D.nome_attivita = t.value; else if (d.i === 'descrizione') D.descrizione = t.value;
    else if (d.t) { L[d.t].titolo = t.value; L[d.t].toccato = true; } else if (d.d) { L[d.d].descrizione = t.value; L[d.d].toccato = true; } else return;
    /* «scrivimelo» diventa «sistemalo» appena c'e' qualcosa di scritto */
    var ke = d.i === 'frase' ? 'frase' : d.i === 'descrizione' ? 'chi' : d.t || d.d ? 'l:' + L[d.t || d.d].id : '', ee = ke && emTrova(ke);
    if (ee && !(EM[ke] || {}).attesa) { if (EM[ke]) EM[ke].err = ''; var pk = ee.querySelector('.em-ko'); if (pk) pk.remove(); ee.querySelector('.em-bt span').textContent = emTesto(ke) ? 'Emilia, sistemalo tu' : 'Emilia, scrivimelo tu'; }
    clearTimeout(tt); tt = setTimeout(function () { cambiato(); }, 250);
    sporco = true; stato();
  });

  /* ---- le foto ---- */
  async function carica(file, logo) {
    var p = await window.preparaFileUpload(file, logo ? { lato: 400, qualita: 0.85, formato: 'webp' } : undefined);
    if (p.errore) throw new Error(p.errore);
    if (!p.compressa && !/^image\/(jpeg|png|webp|gif)$/.test(file.type)) throw new Error('Questa foto non si riesce a leggere. Salvala come JPG e riprova.');
    /* il logo ha il suo deposito; nome nuovo ogni volta: quello online cambia solo con «Pubblica» */
    var est = p.compressa ? (logo ? 'webp' : 'jpg') : file.type.split('/')[1].replace('jpeg', 'jpg');
    var dep = logo ? 'loghi-imprese' : 'foto-lavori', dove = (logo ? uid + '/logo-' : D.id + '/') + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.' + est;
    var r = await sb.storage.from(dep).upload(dove, p.file, { upsert: false, contentType: p.compressa ? (logo ? 'image/webp' : 'image/jpeg') : file.type, cacheControl: '31536000' });
    if (r.error) throw new Error('La foto non è partita. Controlla la connessione e riprova.');
    return sb.storage.from(dep).getPublicUrl(dove).data.publicUrl;
  }
  document.addEventListener('change', async function (ev) {
    var t = ev.target, f = t.dataset.f, file = t.files && t.files[0]; if (!f || !file || !D) return;
    /* il lavoro si tiene per riferimento: mentre carica, l'elenco puo' cambiare */
    var p = f.split(':'), lav = L[p[1]];
    inCorso++; stato(); dico('Carico la foto…');
    try {
      var u = await carica(file, f === 'logo');
      if (f === 'cop') { D.personalizzazione = Object.assign({}, D.personalizzazione, { banner_url: u, banner_pos: null }); D._cop = true; if (S.alto === 'colore') S.alto = 'foto'; }
      else if (f === 'logo') { D.logo_url = u; D.personalizzazione = Object.assign({}, D.personalizzazione, { logo_pos: null }); D._logo = D._lpos = true; }
      else if (f === 'nuovo') L.unshift({ id: 'nuovo-' + Date.now(), foto: u, titolo: '', descrizione: '', nuovo: true, ordine: maxOrdine() });
      else if (p[0] === 'prima') { S.prima = Object.assign({}, S.prima); S.prima[lav.id] = u; }
      else { lav.foto = u; lav.fotoNuova = true; }
      dico('Foto messa'); inCorso--; pannello(); cambiato(f === 'cop' || f === 'logo' ? 'su' : 'lavori');
    } catch (e) { inCorso--; stato(); t.value = ''; dico(e.message || 'La foto non è partita, riprova.', true); }
  });

  /* ---- «Pubblica» ---- */
  async function riga(q, che) { var r = await q; if (r.error || !r.data || !r.data.length) { console.error(che, r.error); throw new Error('Non sono riuscito a salvare ' + che + '. Riprova.'); } return r.data[0]; }
  async function pubblica() {
    if (salvo || inCorso || !sporco) return;
    var nome = String(D.nome_attivita || '').trim();
    if (!nome && D._nome) { dico('Manca il nome dell’impresa', true); return; }
    /* prima di scrivere si guarda che prezzi e video siano interi: se no si salverebbe a meta' */
    PZ = PZ.filter(function (p) { return !pzVuoto(p); }); VI = VI.filter(function (v) { return !(v.nuovo && viVuoto(v)); });
    var male = PZ.filter(function (p) { return !p.via && !pzBuono(p); })[0];
    if (male) { tab = 'prezzi'; pannello(); dico(String(male.voce || '').trim().length < 2 ? 'Scrivi che lavoro è, vicino al prezzo' : 'Scrivi il prezzo di «' + male.voce.trim() + '» solo coi numeri, per esempio 6000', true); punta('[data-pz="' + PZ.indexOf(male) + (String(male.voce || '').trim().length < 2 ? ':voce"]' : ':testo"]')); return; }
    male = VI.filter(function (v) { return !v.via && (v.nuovo || v.toccato) && !viBuono(v); })[0];
    if (male) { tab = 'video'; pannello(); dico('Questo link non va: copia quello di un video YouTube o Vimeo', true); punta('[data-vi="' + VI.indexOf(male) + ':video_url"]'); return; }
    /* scritto ma senza premere «Aggiungi»: si aggiunge da solo */
    for (var ks = [].map.call(document.querySelectorAll('[data-sfi]'), function (e) { return e.value.trim().length > 1 ? e.dataset.sfi : ''; }).filter(Boolean), kn = 0; kn < ks.length; kn++) if (sfFai('+|' + ks[kn]) === false) { tab = 'fare'; sfDisegna(''); centra(); return; }
    clearTimeout(tt); salvo = true; stato();
    try {
      /* prima i lavori: un «prima» si aggancia all'id vero della foto */
      for (var i = L.length - 1; i >= 0; i--) {
        var l = L[i];
        if (l.via) { await togli(sb.from('lavori_foto').delete().eq('id', l.id).eq('owner_id', uid), 'le foto'); if (S.prima) delete S.prima[l.id]; L.splice(i, 1); }
        else if (l.nuovo) {
          var n = await riga(sb.from('lavori_foto').insert({ owner_id: uid, foto: l.foto, titolo: String(l.titolo || '').trim(), descrizione: String(l.descrizione || '').trim(), pubblico: l.pubblico !== false, ordine: l.ordine != null ? +l.ordine : maxOrdine() }).select('*'), 'il lavoro nuovo');
          if (S.prima && S.prima[l.id]) { S.prima[n.id] = S.prima[l.id]; delete S.prima[l.id]; }
          var ek = EM['l:' + l.id]; if (ek) { delete EM[ek.k]; ek.k = 'l:' + n.id; EM[ek.k] = ek; }
          L[i] = n;
        } else if (l.toccato || l.fotoNuova) {
          await riga(sb.from('lavori_foto').update({ titolo: String(l.titolo || '').trim(), descrizione: String(l.descrizione || '').trim(), foto: l.foto, pubblico: l.pubblico !== false, ordine: +l.ordine || 0 }).eq('id', l.id).eq('owner_id', uid).select('id'), 'le foto');
          l.toccato = l.fotoNuova = false;
        }
      }
      /* i prezzi: prima quelli tolti (il tetto di 40 lo conta il database), poi gli altri */
      for (i = PZ.length - 1; i >= 0; i--) if (PZ[i].via) { await togli(sb.from('prezzi_impresa').delete().eq('id', PZ[i].id).eq('owner_id', uid), 'i prezzi'); PZ.splice(i, 1); }
      var ultimo = PZ.reduce(function (x, p) { return p.nuovo ? x : Math.max(x, +p.ordine || 0); }, -1);
      for (i = 0; i < PZ.length; i++) {
        var p = PZ[i], ord = pzMossi ? i : p.nuovo ? ++ultimo : +p.ordine || 0;
        if (!p.nuovo && !p.toccato && ord === (+p.ordine || 0)) continue;
        var r1 = { voce: p.voce.trim(), prezzo: p.prezzo, unita: p.unita, a_partire_da: !!p.a_partire_da, nota: String(p.nota || '').trim() || null, ordine: ord };
        PZ[i] = prezzo(await riga(p.nuovo ? sb.from('prezzi_impresa').insert(r1).select('*') : sb.from('prezzi_impresa').update(r1).eq('id', p.id).eq('owner_id', uid).select('*'), 'i prezzi'));
      }
      pzMossi = false;
      for (i = VI.length - 1; i >= 0; i--) {
        var v = VI[i], r2 = { video_url: String(v.video_url || '').trim(), descrizione: String(v.descrizione || '').trim() };
        if (v.via) { await togli(sb.from('video_lavori').delete().eq('id', v.id).eq('impresa_id', D.id), 'i video'); VI.splice(i, 1); }
        else if (v.nuovo) VI[i] = await riga(sb.from('video_lavori').insert(Object.assign({ impresa_id: D.id }, r2)).select('*'), 'i video');
        else if (v.toccato) VI[i] = await riga(sb.from('video_lavori').update(r2).eq('id', v.id).eq('impresa_id', D.id).select('*'), 'i video');
      }
      /* si riparte da quello che c'e' ADESSO nel database: il pannello puo' aver salvato altro */
      var ora = await riga(sb.from('imprese').select('personalizzazione').eq('id', D.id), 'il profilo');
      var P = Object.assign({}, ora.personalizzazione, { scheda: S });
      if (D._cop) P.banner_url = D.personalizzazione.banner_url;
      if (D._cop || D._cpos) P.banner_pos = D.personalizzazione.banner_pos;
      if (D._lpos) P.logo_pos = D.personalizzazione.logo_pos;
      /* QR del profilo e foglio del capitolato prendono il colore da qui */
      if (window.SITO_COLORI[S.colore]) P.colore_header = window.SITO_COLORI[S.colore].c1;
      var agg = { personalizzazione: P };
      if (D._logo) agg.logo_url = D.logo_url;
      if (D._fare) agg.sa_fare = window.SaFare.leggi(SF);
      if (nome && nome !== D._nome) agg.nome_attivita = nome;
      if (String(D.descrizione || '').trim() !== D._descr) agg.descrizione = String(D.descrizione || '').trim();
      await riga(sb.from('imprese').update(agg).eq('id', D.id).select('id'), 'il profilo');
      D.personalizzazione = P; D._cop = D._cpos = D._logo = D._lpos = D._fare = false; SP = null; D._nome = nome || D._nome; D._descr = String(D.descrizione || '').trim();
      LILLA = {}; sporco = false; dico(spenta() ? 'Salvato. La pagina è spenta: i clienti non la vedono' : D.is_test ? 'Salvato' : 'Fatto: la tua pagina è online'); segna('pubblicata');
    } catch (e) { dico(e.message || 'Non sono riuscito a salvare. Riprova.', true); }
    salvo = false; stato(); pannello(); manda();
  }
  async function togli(q, che) { var r = await q; if (r.error) { console.error(che, r.error); throw new Error('Non sono riuscito a togliere ' + che + '. Riprova.'); } }
  function punta(sel) { var e = document.querySelector(sel); if (e) { e.focus({ preventScroll: true }); e.closest('.lv').scrollIntoView({ block: 'center' }); } }
  /* il prezzo si scrive come testo («1.500», «35,50») e si tiene anche come numero */
  function prezzo(p) { p.prezzo = Number(p.prezzo); p.testo = String(p.prezzo).replace('.', ','); return p; }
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
  /* pagina accesa / spenta: vale subito, quindi si chiede (le parole di js/pannelli-contatore.js) */
  var dlv = document.createElement('dialog'); dlv.className = 'esci'; dlv.setAttribute('aria-labelledby', 'vet-t'); document.body.appendChild(dlv);
  function chiediVetrina(accendi) {
    dlv.innerHTML = accendi ? '<h2 id="vet-t">Accendi la tua pagina?</h2><p>Esci nelle ricerche e i clienti possono scriverti. È gratis.</p><button type="button" class="bt o" data-u="si">Accendi la pagina</button><button type="button" class="bt" data-u="no">Lascia stare</button>'
      : '<h2 id="vet-t">Spegni la tua pagina?</h2><p>Sparisci dalle ricerche e il codice sul cartellone non porta più da te. Foto, recensioni e messaggi restano, e il gestionale funziona come prima.</p><button type="button" class="bt" data-u="no">Lasciala accesa</button><button type="button" class="bt via" data-u="si">Spegni la pagina</button>';
    dlv.dataset.su = accendi ? '1' : ''; dlv.showModal();
  }
  dlv.addEventListener('click', async function (e) {
    var u = e.target.dataset.u; if (!u) return; dlv.close(); if (u !== 'si') return;
    var su = dlv.dataset.su === '1';
    try {
      var r = await riga(sb.from('imprese').update({ vetrina_attiva: su }).eq('id', D.id).select('vetrina_attiva'), 'la modifica'); D.vetrina_attiva = r.vetrina_attiva;
      var senza = su && (!String(D.citta || '').trim() || !(String(D.mestiere || '').trim() || (Array.isArray(D.mestieri) && D.mestieri.filter(Boolean).length) || String(D.tipo_professionista || '').trim()));
      dico(!su ? 'La tua pagina è spenta' : senza ? 'Pagina accesa. Mancano mestiere o città: scrivili in «Completa il tuo profilo»' : 'La tua pagina è accesa');
    } catch (x) { dico('Non sono riuscito a cambiarla. Riprova fra un minuto.', true); }
    stato(); pannello();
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
    SF = window.SaFare.leggi(D.sa_fare); sfAperta = window.SaFare.cose(D)[0] || '';
    var f = await sb.from('lavori_foto').select('*').eq('owner_id', uid).order('ordine', { ascending: false }).order('created_at', { ascending: false });
    if (f.error) { fermo('Non riesco a caricare le tue foto. Controlla la connessione.', location.pathname, 'Riprova'); return; }
    L = f.data || [];   /* 22 dic 2026: anche le nascoste e le righe rimaste senza foto, cosi' si possono togliere */
    var q = await Promise.all([sb.from('prezzi_impresa').select('*').eq('owner_id', uid).order('ordine', { ascending: true }).order('created_at', { ascending: true }), sb.from('video_lavori').select('*').eq('impresa_id', D.id).order('created_at', { ascending: false })]);
    if (q[0].error || q[1].error) { fermo('Non riesco a caricare prezzi e video. Controlla la connessione.', location.pathname, 'Riprova'); return; }
    PZ = (q[0].data || []).map(prezzo); VI = q[1].data || [];
    /* dal pannello e da Emilia si arriva gia' nel posto giusto: #foto, #prezzi, #video, #accesa */
    var h = location.hash.slice(1); if (TAB.some(function (t) { return t[0] === h; })) tab = h;
    pannello(); stato(); $('velo').hidden = true; centra(); segna('aperta');
    $('scheda').src = '/profilo-impresa.html?id=' + encodeURIComponent(D.id) + '&crea=1';
  }
  var via = false;
  sb.auth.onAuthStateChange(function (ev, ses) {
    if (via) return;
    if (ses && ses.user) { via = true; setTimeout(function () { parti(ses.user); }, 0); }
    else if (ev === 'INITIAL_SESSION') fermo('Per creare il tuo profilo devi entrare nel tuo account.', '/login-impresa.html?redirect=crea-profilo', 'Accedi');
  });
})();
