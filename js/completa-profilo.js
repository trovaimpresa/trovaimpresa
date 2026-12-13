/* ============================================================
   completa-profilo.js — TrovaImpresa
   13 dic 2026 — LA FASCIA BLU «IL TUO PROFILO È COMPLETO AL …%»
   È l'UNICO contatore del profilo (deciso da Alex il 13 dic: «uniamoli»).
   Prima ce n'erano quattro diversi (questa fascia a pesi, «La tua scheda è
   completa al X%» di scheda-completa.js, il riquadro di Emilia in
   emilia-requisiti.js, il profilo minimo del gestionale): contavano cose
   diverse e un'impresa al 94% qui non era consigliata dalle AI.

   ADESSO
   - Le voci le decide il database, in UN posto: profilo_mio() →
     profilo_stato() → emilia_requisiti() (sql/2026-12-13-profilo-completo.sql).
     7 voci: P.IVA, 3 foto, logo, descrizione >= 150, telefono, città, mestiere.
     Il sito non si chiede: vale la scheda TrovaImpresa.
   - 100% = sbloccato = consigliato dalle AI. La fascia diventa verde una
     volta e poi sparisce.
   - Sotto il 100% (e senza grazia): Forum, Subappalti, Pubblicità e Sito
     Star nei pannelli hanno il lucchetto. Appena arriva al 100% si aprono
     da soli, senza ricaricare (si ricontrolla ogni 20 s e quando si torna
     sulla pagina).
   - «Emilia la scrive per te»: la descrizione la propone Emilia (ai-claude,
     azione sito-testo, campo descr). Resta lilla finché l'impresa non salva.
   - Esposto: window.tiProfilo (ultimo stato) · window.tiProfiloAggiorna().
   ⛔ Un lucchetto qui è una cortesia del pannello, non un muro: il muro vero
   del gestionale sta in js/profilo-gestionale.js.
   ============================================================ */
(function () {
  'use strict';

  var SUPABASE_URL = 'https://nacvrsgkyfavykxjxszu.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_TnPNRwYVQu3IlwY4GpZsUg_okv0sI0R';
  var DESCR_MIN = 150;

  /* le 7 voci, nell'ordine in cui si mostrano. `a` = cosa fa il clic */
  var VOCI = [
    { k: 'piva',        nome: 'Partita IVA',         a: 'profilo' },
    { k: 'foto',        nome: '3 foto dei lavori',   a: 'foto' },
    { k: 'logo',        nome: 'Logo',                a: 'profilo' },
    { k: 'descrizione', nome: 'Descrizione',         a: 'descr' },
    { k: 'telefono',    nome: 'Telefono',            a: 'profilo' },
    { k: 'citta',       nome: 'Città',               a: 'profilo' },
    { k: 'mestiere',    nome: 'Mestiere',            a: 'profilo' }
  ];

  /* cosa si chiude nei pannelli finché il profilo non è completo */
  var CHIUSI = ['[data-card-id="pubblicita"]', '#ho-pub', '#ho-sito', '[data-card-id="subappalto"]', '#forum-card'];
  /* dentro un riquadro chiuso questi restano cliccabili (un sito già online si modifica sempre) */
  var SEMPRE_APERTI = '#sw-vt-modifica, #sw-vt-link';

  var CSS = [
    '#ti-completa{position:relative;z-index:9999;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;',
    'background:linear-gradient(135deg,#0066ff,#0a2a4d);color:#fff;padding:20px 24px;box-shadow:0 2px 14px rgba(10,42,77,.22)}',
    '#ti-completa.tpc-verde{background:linear-gradient(135deg,#16a34a,#14532d)}',
    '#ti-completa .ti-wrap{max-width:1180px;margin:0 auto;display:flex;flex-wrap:wrap;align-items:center;gap:18px}',
    '#ti-completa .ti-testo{flex:1 1 420px;min-width:0}',
    '#ti-completa .ti-titolo{font-size:22px;font-weight:800;line-height:1.3;margin:0 0 6px}',
    '#ti-completa .ti-barra{height:12px;border-radius:99px;background:rgba(255,255,255,.25);overflow:hidden;margin:10px 0;max-width:520px}',
    '#ti-completa .ti-riemp{height:100%;border-radius:99px;background:#ffb300;transition:width .6s ease}',
    '#ti-completa.tpc-verde .ti-riemp{background:#bbf7d0}',
    '#ti-completa .ti-chips{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:17px;font-weight:700}',
    '#ti-completa .ti-chip{font:inherit;font-size:16px;font-weight:700;color:#fff;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.35);',
    'border-radius:99px;padding:6px 14px;cursor:pointer;white-space:nowrap}',
    '#ti-completa .ti-chip:hover{background:rgba(255,255,255,.28)}',
    '#ti-completa .ti-chip.tpc-em{background:#f6effb;color:#6d2e8f;border-color:#d9c3ec}',
    '#ti-completa .ti-sub{font-size:16px;opacity:.92;line-height:1.5;margin:10px 0 0}',
    '#ti-completa .ti-cta{background:#ff8800;color:#fff;text-decoration:none;font-weight:800;font-size:18px;',
    'padding:14px 26px;border-radius:10px;white-space:nowrap;flex:0 0 auto;box-shadow:0 2px 8px rgba(0,0,0,.18)}',
    '#ti-completa .ti-cta:hover{background:#e67a00}',
    '#ti-completa .ti-x{position:absolute;top:8px;right:10px;background:none;border:0;color:rgba(255,255,255,.75);',
    'font-size:24px;line-height:1;cursor:pointer;padding:4px 8px}',
    '#ti-completa .ti-x:hover{color:#fff}',
    /* la descrizione scritta da Emilia */
    '#tpc-descr{max-width:1180px;margin:0 auto;background:#fff;color:#0f172a;border-radius:14px;padding:20px 22px;margin-top:16px}',
    '#tpc-descr .tpc-d-tit{font-size:20px;font-weight:800;margin:0 0 4px}',
    '#tpc-descr .tpc-d-sub{font-size:16px;color:#475569;margin:0 0 12px}',
    '#tpc-descr textarea{width:100%;box-sizing:border-box;font:inherit;font-size:17px;line-height:1.55;min-height:150px;padding:12px 14px;',
    'border:2px solid #cbd5e1;border-radius:12px;color:#0f172a;background:#fff}',
    '#tpc-descr textarea.tpc-lilla{border-color:#b57edc;background:#f6effb;color:#4a1d63}',
    '#tpc-descr .tpc-d-conta{font-size:15px;font-weight:700;color:#b91c1c;margin-top:6px}',
    '#tpc-descr .tpc-d-conta.ok{color:#15803d}',
    '#tpc-descr .tpc-d-msg{font-size:16px;font-weight:700;margin-top:8px}',
    '#tpc-descr .tpc-d-msg.err{color:#b91c1c}#tpc-descr .tpc-d-msg.ok{color:#15803d}',
    '#tpc-descr .tpc-d-bott{display:flex;flex-wrap:wrap;gap:10px;margin-top:12px}',
    '#tpc-descr .tpc-d-bott button{font:inherit;font-size:17px;font-weight:700;border-radius:10px;padding:12px 20px;min-height:48px;cursor:pointer;border:0}',
    '#tpc-descr .tpc-d-emilia{background:#6d2e8f;color:#fff}',
    '#tpc-descr .tpc-d-salva{background:#0066ff;color:#fff}',
    '#tpc-descr .tpc-d-annulla{background:#fff;color:#0f172a;border:2px solid #cbd5e1 !important}',
    '#tpc-descr button:disabled{opacity:.6;cursor:wait}',
    /* i lucchetti */
    '.tpc-chiuso{position:relative !important;cursor:pointer !important}',
    '.tpc-chiuso>*{opacity:.45;filter:grayscale(.7)}',
    '.tpc-chiuso::after{content:attr(data-tpc);position:absolute;top:10px;right:10px;left:auto;z-index:3;max-width:calc(100% - 20px);',
    'background:#f6effb;color:#6d2e8f;border:2px solid #d9c3ec;border-radius:10px;padding:8px 12px;',
    'font:700 15px/1.3 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;text-align:left;white-space:normal}',
    '#ti-completa.tpc-lampo{animation:tpcLampo .9s ease 2}',
    '@keyframes tpcLampo{50%{box-shadow:0 0 0 6px #ffb300}}',
    '@media(max-width:600px){#ti-completa{padding:16px 14px 18px}#ti-completa .ti-titolo{font-size:19px}',
    '#ti-completa .ti-cta{width:100%;text-align:center;box-sizing:border-box}#tpc-descr .tpc-d-bott button{flex:1 1 100%}',
    /* sul telefono la pastiglia lunga va a capo (prima veniva tagliata a destra) */
    '#ti-completa .ti-chip{white-space:normal;text-align:left;max-width:100%}}'
  ].join('');

  var _sb = null, _stato = null, _uid = null, _ultima = 0, _lucchi = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function dataIt(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); return m ? m[3] + '/' + m[2] : ''; }
  function manca(n) { return n === 1 ? 'ti manca 1 cosa' : 'ti mancano ' + n + ' cose'; }

  /* il conto, in UN posto: lo usa anche il banco */
  function conto(s) {
    var fatte = 0, mancano = [];
    VOCI.forEach(function (v) { if (s && s[v.k] === true) fatte++; else mancano.push(v); });
    return { fatte: fatte, totale: VOCI.length, perc: Math.round(fatte * 100 / VOCI.length), mancano: mancano, completo: mancano.length === 0 };
  }
  window._tpcConto = conto;

  /* il testo della pastiglia: dice cosa manca davvero, non solo il nome */
  function etichetta(v, s) {
    if (v.k === 'foto') { var n = +s.foto_n || 0; return n ? '3 foto dei lavori (ne hai ' + n + ')' : '3 foto dei lavori'; }
    if (v.k === 'descrizione') {
      var d = +s.descrizione_n || 0, m = DESCR_MIN - d;
      return d ? 'Descrizione: ' + (m === 1 ? 'manca 1 lettera' : 'mancano ' + m + ' lettere') + ' (Emilia la scrive per te)' : 'Descrizione (Emilia la scrive per te)';
    }
    if (v.k === 'piva' && s.piva_testo) return 'Partita IVA da controllare';
    return v.nome;
  }

  function stile() {
    if (document.getElementById('tpc-css')) return;
    var st = document.createElement('style'); st.id = 'tpc-css'; st.textContent = CSS; document.head.appendChild(st);
  }

  function chiave() { return 'tpc_verde_' + (_uid || ''); }

  function disegna(s) {
    stile();
    var c = conto(s), barra = document.getElementById('ti-completa');
    var verdeVista = false; try { verdeVista = localStorage.getItem(chiave()) === '1'; } catch (e) {}
    var chiusaOra = false; try { chiusaOra = sessionStorage.getItem('ti_fascia_chiusa') === '1'; } catch (e) {}

    if (c.completo) {
      /* verde UNA volta (anche se l'ha chiusa: e' una bella notizia), poi sparisce */
      if (verdeVista) { if (barra && !barra.classList.contains('tpc-verde')) barra.remove(); return; }
      try { localStorage.setItem(chiave(), '1'); } catch (e) {}
    } else {
      try { localStorage.removeItem(chiave()); } catch (e) {}
      if (chiusaOra) { if (barra) barra.remove(); return; }
    }

    /* niente di nuovo: non si ridisegna (chi sta scrivendo la descrizione non perde il cursore) */
    var firma = JSON.stringify(s);
    if (barra && barra.__firma === firma) return;
    var nuova = !barra;
    if (nuova) { barra = document.createElement('div'); barra.id = 'ti-completa'; }
    var aperto = document.getElementById('tpc-descr');
    if (aperto && !c.completo && s.descrizione !== true) aperto.parentNode.removeChild(aperto); else aperto = null;

    var titolo, sub, chips = '';
    if (c.completo) {
      barra.classList.add('tpc-verde');
      titolo = 'Profilo completo al 100%';
      sub = 'Si è aperto tutto: gestionale, Forum, Subappalti, pubblicità e Sito Star. Emilia ti consiglia ai clienti della tua zona.';
    } else {
      barra.classList.remove('tpc-verde');
      if (s.grazia_fino && !s.esente) titolo = 'Il tuo profilo è completo al ' + c.perc + '%: hai tempo fino al ' + dataIt(s.grazia_fino) + ' per finirlo';
      else if (c.perc >= 70) titolo = 'Il tuo profilo è completo al ' + c.perc + '%: manca pochissimo';
      else titolo = 'Il tuo profilo è completo al ' + c.perc + '%: ti aiutiamo noi, bastano pochi minuti';
      sub = 'Al 100% si apre tutto da solo: gestionale, Forum, Subappalti, pubblicità, Sito Star e Emilia ti consiglia ai clienti.';
      chips = '<div class="ti-chips"><span>Manca:</span>' + c.mancano.map(function (v) {
        return '<button type="button" class="ti-chip' + (v.a === 'descr' ? ' tpc-em' : '') + '" data-tpc-a="' + v.a + '">' +
          (v.a === 'descr' ? '&#10022; ' : '') + esc(etichetta(v, s)) + '</button>';
      }).join('') + '</div>';
    }
    barra.innerHTML =
      '<button class="ti-x" type="button" aria-label="Chiudi">&times;</button>' +
      '<div class="ti-wrap"><div class="ti-testo">' +
        '<p class="ti-titolo">' + esc(titolo) + '</p>' +
        '<div class="ti-barra"><div class="ti-riemp" style="width:' + (nuova ? 0 : c.perc) + '%"></div></div>' +
        chips + '<p class="ti-sub">' + esc(sub) + '</p>' +
      '</div>' + (c.completo ? '' : '<a class="ti-cta" href="/modifica-profilo.html">Completa il profilo &rarr;</a>') + '</div>';
    barra.__firma = firma;
    if (aperto) barra.appendChild(aperto);
    if (nuova) {
      document.body.insertBefore(barra, document.body.firstChild);
      barra.addEventListener('click', clicFascia);
      setTimeout(function () { var r = barra.querySelector('.ti-riemp'); if (r) r.style.width = c.perc + '%'; }, 120);
    }
  }

  function clicFascia(e) {
    var x = e.target.closest('.ti-x');
    if (x) {
      var b = document.getElementById('ti-completa'); if (b) b.remove();
      try { if (!(_stato && conto(_stato).completo)) sessionStorage.setItem('ti_fascia_chiusa', '1'); } catch (er) {}
      return;
    }
    var ch = e.target.closest('[data-tpc-a]'); if (!ch) return;
    var a = ch.getAttribute('data-tpc-a');
    if (a === 'descr') { apriDescrizione(); return; }
    if (a === 'foto') {
      if (typeof window.showSectionById === 'function') window.showSectionById('foto-lavori');
      else if (typeof window.showSection === 'function') window.showSection('foto-lavori', null);
      window.scrollTo(0, 0); return;
    }
    location.href = '/modifica-profilo.html';
  }

  /* ---------- «Emilia la scrive per te» ---------- */
  function apriDescrizione() {
    var barra = document.getElementById('ti-completa');
    if (!barra || document.getElementById('tpc-descr')) return;
    var w = document.createElement('div'); w.id = 'tpc-descr';
    w.innerHTML = '<p class="tpc-d-tit">La descrizione della tua impresa</p>' +
      '<p class="tpc-d-sub">Cosa fai, in che zona lavori, come lavori. La leggono i clienti sulla tua scheda.</p>' +
      '<textarea id="tpc-d-testo" rows="5" maxlength="500" data-no-dettato></textarea>' +
      '<div class="tpc-d-conta"></div><div class="tpc-d-msg" role="status"></div>' +
      '<div class="tpc-d-bott"><button type="button" class="tpc-d-emilia">&#10022; Emilia la scrive per te</button>' +
      '<button type="button" class="tpc-d-salva">Salva</button><button type="button" class="tpc-d-annulla">Annulla</button></div>';
    barra.appendChild(w);
    var ta = w.querySelector('textarea'), conta = w.querySelector('.tpc-d-conta'), msg = w.querySelector('.tpc-d-msg');
    var bEm = w.querySelector('.tpc-d-emilia'), bSa = w.querySelector('.tpc-d-salva');
    function aggiorna() {
      var n = ta.value.trim().length;
      conta.textContent = n >= DESCR_MIN ? n + ' lettere: va bene' : n + ' lettere: ne servono almeno ' + DESCR_MIN;
      conta.className = 'tpc-d-conta' + (n >= DESCR_MIN ? ' ok' : '');
    }
    ta.addEventListener('input', aggiorna);
    w.querySelector('.tpc-d-annulla').onclick = function () { w.remove(); };
    _sb.from('imprese').select('nome,nome_attivita,mestiere,mestieri,citta,descrizione,specializzazioni').eq('user_id', _uid).maybeSingle()
      .then(function (r) { var d = r && r.data; w.__riga = d || {}; if (d && d.descrizione && !ta.value) ta.value = d.descrizione; aggiorna(); });
    aggiorna();

    bEm.onclick = async function () {
      if (bEm.disabled) return;
      var d = w.__riga || {};
      var lavori = [];
      if (Array.isArray(d.mestieri)) lavori = d.mestieri.filter(Boolean);
      if (d.specializzazioni) lavori = lavori.concat(String(d.specializzazioni).split(/[,;\n]/).map(function (x) { return x.trim(); }).filter(Boolean));
      var dati = { campo: 'descr', nome: d.nome_attivita || d.nome || '', mestiere: d.mestiere || lavori[0] || '', citta: d.citta || '',
        lavori: lavori.slice(0, 12), testo: ta.value.trim(), prima: w.__prima || '' };
      bEm.disabled = true; bEm.textContent = 'Emilia sta scrivendo…';
      msg.className = 'tpc-d-msg'; msg.textContent = '';
      try {
        var h = { 'Content-Type': 'application/json' };
        var se = await _sb.auth.getSession(); var tk = se && se.data && se.data.session && se.data.session.access_token;
        if (tk) h.Authorization = 'Bearer ' + tk;
        var r = await fetch('/.netlify/functions/ai-claude', { method: 'POST', headers: h, body: JSON.stringify({ azione: 'sito-testo', prompt: JSON.stringify(dati) }) });
        var j = await r.json().catch(function () { return null; });
        if (r.status === 429) throw new Error('Per oggi hai usato tutti gli aiuti di Emilia. Riprova domani o scrivila tu.');
        if (!r.ok || !j || !j.risposta) throw new Error((j && j.error) || 'Emilia non è riuscita a scrivere. Riprova.');
        var t = String(j.risposta).replace(/\s*\n\s*/g, ' ').trim().slice(0, 500);
        ta.value = t; w.__prima = t; ta.classList.add('tpc-lilla'); aggiorna();
        msg.className = 'tpc-d-msg'; msg.textContent = 'Leggila e cambia quello che vuoi. Poi premi Salva.';
      } catch (er) {
        msg.className = 'tpc-d-msg err'; msg.textContent = (er && er.message) || 'Connessione assente. Riprova.';
      }
      bEm.disabled = false; bEm.innerHTML = '&#10022; Un\'altra proposta';
    };

    bSa.onclick = async function () {
      var testo = ta.value.trim();
      if (testo.length < DESCR_MIN) {
        msg.className = 'tpc-d-msg err';
        msg.textContent = 'Servono almeno ' + DESCR_MIN + ' lettere (ne hai ' + testo.length + '). Scrivi ancora qualcosa o fatti aiutare da Emilia.';
        ta.focus(); return;
      }
      if (bSa.disabled) return;
      bSa.disabled = true; bSa.textContent = 'Salvo…';
      try {
        var r = await _sb.from('imprese').update({ descrizione: testo }).eq('user_id', _uid).select('id');
        if (r.error || !r.data || !r.data.length) throw new Error('nessuna riga');
        ta.classList.remove('tpc-lilla');   /* salvata: torna nera */
        msg.className = 'tpc-d-msg ok'; msg.textContent = '✔ Salvata. I clienti la vedono già sulla tua scheda.';
        setTimeout(function () { var x = document.getElementById('tpc-descr'); if (x) x.remove(); aggiorna_(); }, 1500);
      } catch (er) {
        bSa.disabled = false; bSa.textContent = 'Salva';
        msg.className = 'tpc-d-msg err'; msg.textContent = 'Non sono riuscito a salvare. Controlla la connessione e riprova.';
      }
    };
    w.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(function () { ta.focus(); }, 350);
  }

  /* ---------- i lucchetti ---------- */
  function lucchetti(s) {
    var c = conto(s);
    var chiudi = !s.sbloccato;
    var testo = 'Si apre col profilo completo · ' + manca(c.mancano.length);
    CHIUSI.forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (el) {
        if (chiudi) { el.classList.add('tpc-chiuso'); el.setAttribute('data-tpc', testo); }
        else if (el.classList.contains('tpc-chiuso')) { el.classList.remove('tpc-chiuso'); el.removeAttribute('data-tpc'); }
      });
    });
    /* i riquadri arrivano dopo (forum-card.js, home-ordine.js): finché è chiuso si ripassa */
    clearInterval(_lucchi);
    if (chiudi) _lucchi = setInterval(function () { if (_stato) lucchetti(_stato); }, 2000);
  }
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest && e.target.closest('.tpc-chiuso');
    if (!el || e.target.closest(SEMPRE_APERTI)) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    var b = document.getElementById('ti-completa');
    if (!b) { try { sessionStorage.removeItem('ti_fascia_chiusa'); } catch (er) {} if (_stato) disegna(_stato); b = document.getElementById('ti-completa'); }
    if (b) { window.scrollTo({ top: 0, behavior: 'smooth' }); b.classList.remove('tpc-lampo'); void b.offsetWidth; b.classList.add('tpc-lampo'); }
  }, true);

  /* ---------- lettura dello stato ---------- */
  function aggiorna_() {
    if (!_sb || !_uid) return Promise.resolve(null);
    _ultima = Date.now();
    return Promise.resolve(_sb.rpc('profilo_mio')).then(function (r) {
      var s = r && r.data;
      if (!s || r.error) return null;
      var prima = _stato; _stato = s; window.tiProfilo = s;
      disegna(s); lucchetti(s);
      if (prima && !prima.sbloccato && s.sbloccato) { try { document.dispatchEvent(new CustomEvent('ti-profilo-sbloccato', { detail: s })); } catch (e) {} }
      return s;
    }, function () { return null; });
  }
  window.tiProfiloAggiorna = aggiorna_;

  function avvia() {
    _sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    _sb.auth.getUser().then(function (res) {
      var user = res && res.data && res.data.user;
      if (!user) return;
      _uid = user.id;
      return aggiorna_();
    }).catch(function () { /* la fascia non deve mai disturbare il pannello */ });
    /* si ricontrolla: ogni 20 s finché non è completo, e quando si torna sulla pagina */
    setInterval(function () { if (!document.hidden && _stato && !conto(_stato).completo) aggiorna_(); }, 20000);
    function forse() { if (Date.now() - _ultima > 5000) aggiorna_(); }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) forse(); });
    window.addEventListener('focus', forse);
  }

  var tentativi = 0;
  (function attendi() {
    if (window.supabase && window.supabase.createClient) { avvia(); return; }
    if (++tentativi > 50) return;
    setTimeout(attendi, 100);
  })();
})();
