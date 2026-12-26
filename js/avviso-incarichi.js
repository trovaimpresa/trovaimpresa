/* 19 ott 2026 — Stesso avviso di js/avviso-richieste.js, per il pannello professionisti.
   Qui le richieste sono «incarichi» (tabella incarichi_richieste), e la lista si apre
   col pulsante «Rispondi».
   8 nov 2026: la funzione segna_incarico_visto(bigint) non poteva funzionare (gli
   id degli incarichi sono uuid) e la card cercava un id fatto di sole cifre: il
   «Ho visto» non compariva mai. Adesso si scrive direttamente sulla riga (la regola
   del database lo permette solo al professionista a cui e' mandata).
   E lo stato e' UNO SOLO col gestionale («Richieste dal sito»): sta nella colonna
   stato della riga — nuova · vista · preventivo · chiusa — e la risposta mandata
   (risposta_at) vale per tutti e due. */
(function () {
  if (window.__avvisoIncarichiOk) return;
  window.__avvisoIncarichiOk = true;

  var css = [
    '#avviso-richieste{display:none;align-items:center;gap:12px;background:#c0392b;color:#fff;',
    'border-radius:12px;padding:14px 16px;margin:0 0 16px;font-weight:700;font-size:17px;',
    'cursor:pointer;animation:avviso-lampeggia 1s steps(2,start) infinite}',
    '#avviso-richieste.on{display:flex}',
    '#avviso-richieste .av-n{background:#fff;color:#c0392b;border-radius:999px;min-width:34px;height:34px;',
    'display:grid;place-items:center;font-size:18px;flex:0 0 auto}',
    '#avviso-richieste small{display:block;font-weight:400;font-size:14px;opacity:.95}',
    '@keyframes avviso-lampeggia{0%{box-shadow:0 0 0 0 rgba(192,57,43,.7)}50%{box-shadow:0 0 0 10px rgba(192,57,43,0)}100%{box-shadow:0 0 0 0 rgba(192,57,43,0)}}',
    '.prev-card .av-visto{margin-left:8px;background:#eef3ff;color:#0066ff;border:0;border-radius:8px;',
    'padding:8px 12px;font-size:15px;font-weight:700;cursor:pointer}',
    '.prev-card .av-visto:hover{background:#dfe9ff}'
  ].join('');
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  function idImpresa() {
    return (typeof impresaCorrente !== 'undefined' && impresaCorrente && impresaCorrente.id) ? impresaCorrente.id : null;
  }

  async function nonLette() {
    var id = idImpresa();
    if (!id || typeof sb === 'undefined') return [];
    try {
      var r = await sb.from('incarichi_richieste').select('id')
        .eq('professionista_id', id).is('visto_il', null);
      return r.data || [];
    } catch (e) { return []; }
  }

  async function segna(richiestaId) {
    try {
      var r = await sb.from('incarichi_richieste').update({ visto_il: new Date().toISOString() })
        .eq('id', String(richiestaId)).is('visto_il', null).select('id');
      if (r.error) return false;
      if (statiRighe[String(richiestaId)]) statiRighe[String(richiestaId)].visto = true;
      return true;
    } catch (e) { return false; }
  }

  /* ---- lo stato di ogni richiesta, uguale a quello del gestionale ---- */
  var STATI = {
    nuova:      { lab: '🆕 Nuova',            cls: 'badge-nuovo' },
    vista:      { lab: '👁 Vista',            cls: 'badge-inviato' },
    preventivo: { lab: '🧾 Preventivo fatto', cls: 'badge-inviato' },
    chiusa:     { lab: '✔ Chiusa',            cls: 'badge-inviato' },
    risposto:   { lab: '✅ Risposto',          cls: 'badge-inviato' },
    parlato:    { lab: 'Parlato',             cls: 'badge-inviato' },   /* 24 dic 2026: colonna esito */
    non_posso:  { lab: 'Non posso',           cls: 'badge-inviato' }
  };
  var statiRighe = {};   /* id -> {stato, visto, risposto} letti dal database */

  async function leggiStati() {
    var id = idImpresa();
    if (!id || typeof sb === 'undefined') return;
    try {
      var r = await sb.from('incarichi_richieste').select('id,stato,visto_il,risposta_at,created_at,esito,esito_il,non_posso_avviso_at,contatto,telefono,appuntamento').eq('professionista_id', id);
      var m = {};
      ((r && r.data) || []).forEach(function (x) {
        m[String(x.id)] = { stato: x.stato, visto: !!x.visto_il, risposto: !!x.risposta_at,
          quando: x.created_at, esito: x.esito, esitoIl: x.esito_il, avvisato: !!x.non_posso_avviso_at, contatto: x.contatto, telefono: x.telefono, app: x.appuntamento };
      });
      /* 24 dic 2026 — quelle del suo sito web stanno in `preventivi`, e lo stato
         chiusa/preventivo in gest_dalsito (come imprese e artigiani) */
      var p = await sb.from('preventivi_safe').select('id,visto_il,risposta_at,created_at,esito,esito_il,non_posso_avviso_at,contatto,appuntamento,data_preferita').eq('impresa_id', id);
      var righeP = (p && p.data) || [];
      if (righeP.length) {
        var g = await sb.from('gest_dalsito').select('preventivo_id,stato').eq('user_id', impresaCorrente.user_id).in('preventivo_id', righeP.map(function (x) { return x.id; }));
        var gs = {}; ((g && g.data) || []).forEach(function (x) { gs[String(x.preventivo_id)] = x.stato; });
        righeP.forEach(function (x) {
          m[String(x.id)] = { stato: gs[String(x.id)] || '', visto: !!x.visto_il, risposto: !!x.risposta_at,
            quando: x.created_at, esito: x.esito, esitoIl: x.esito_il, avvisato: !!x.non_posso_avviso_at, contatto: x.contatto, app: x.appuntamento, preferita: x.data_preferita };
        });
      }
      statiRighe = m;
    } catch (e) {}
  }

  function statoDi(id) {
    var x = statiRighe[String(id)]; if (!x) return 'nuova';
    var st = (['vista', 'preventivo', 'chiusa'].indexOf(x.stato) >= 0) ? x.stato : 'nuova';
    if (st === 'nuova' && x.visto) st = 'vista';
    if (x.risposto && (st === 'nuova' || st === 'vista')) st = 'risposto';
    if (x.esito && (st === 'nuova' || st === 'vista')) st = x.esito;
    return st;
  }

  /* id di sole cifre = richiesta del suo sito web (tabella preventivi) */
  function tabDi(id) { return /^\d+$/.test(String(id)) ? 'preventivi' : 'incarichi_richieste'; }

  async function scriviStato(id, stato) {
    if (tabDi(id) === 'preventivi') {
      try {
        var g = await sb.from('gest_dalsito').upsert({ user_id: impresaCorrente.user_id, preventivo_id: Number(id), stato: stato, letta_il: new Date().toISOString() },
          { onConflict: 'user_id,preventivo_id' }).select('id');
        if (g.error || !g.data || !g.data.length) { alert('Non sono riuscito a salvare. Riprova.'); return false; }
        try { await sb.rpc('segna_preventivo_visto', { p_id: Number(id) }); } catch (e) {}
        statiRighe[String(id)] = Object.assign(statiRighe[String(id)] || {}, { stato: stato, visto: true });
        return true;
      } catch (e) { alert('Non sono riuscito a salvare. Riprova.'); return false; }
    }
    try {
      var agg = { stato: stato };
      var x = statiRighe[String(id)];
      if (!x || !x.visto) agg.visto_il = new Date().toISOString();
      var r = await sb.from('incarichi_richieste').update(agg).eq('id', String(id)).select('id');
      if (r.error || !r.data || !r.data.length) { alert('Non sono riuscito a salvare. Riprova.'); return false; }
      statiRighe[String(id)] = Object.assign(x || {}, { stato: stato, visto: true });
      return true;
    } catch (e) { alert('Non sono riuscito a salvare. Riprova.'); return false; }
  }

  function sistemaCard(card) {
    var id = idDaCard(card); if (!id) return;
    var badge = card.querySelector('.prev-badge'); if (!badge) return;
    var st = statoDi(id), d = STATI[st] || STATI.nuova;
    badge.textContent = d.lab;
    badge.classList.remove('badge-nuovo', 'badge-inviato'); badge.classList.add(d.cls);
    /* 24 dic 2026 — i tre tasti, uguali a impresa e artigiano (js/richieste-esito.js) */
    var pf = card.querySelector('.prev-footer'), sito = tabDi(id) === 'preventivi';
    if (pf) { pf.style.flexWrap = 'wrap'; pf.style.gap = '8px'; }
    var dt = card.querySelector('.prev-data'); if (dt) dt.style.display = 'none';   /* la data sta sotto i tasti */
    var vecchio = card.querySelector(sito ? '[data-dal-sito]' : '[onclick^="toggleRisposta("]');
    if (vecchio) vecchio.style.display = 'none';
    var hv = card.querySelector('.av-visto'); if (hv) hv.remove();
    var x = statiRighe[String(id)] || {};
    /* 24 dic 2026: se il cliente ha detto come contattarlo c'e' il riquadro «Contatto
       preferito», e i tasti vecchi WhatsApp/Chiama sarebbero doppi. Le richieste di
       prima (senza contatto) li tengono. */
    var az = card.querySelector('.prev-azioni');
    if (az) az.style.display = window.richiestaEsito.come[x.contatto] ? 'none' : 'flex';
    function rispondi() {
      if (sito) { window.apriModal(id); return; }
      var r = document.getElementById('risp-' + id);
      if (r && r.style.display === 'none') window.toggleRisposta(id);
      if (window.richiestaMessaggi) window.richiestaMessaggi(sb, 'incarichi_richieste', id, document.getElementById('risp-msg-' + id), n[0]);   /* 26 dic 2026 */
      setTimeout(function () { var ta = document.getElementById('risp-testo-' + id); if (ta) { ta.scrollIntoView({ block: 'center' }); ta.focus({ preventScroll: true }); } }, 200);
    }
    var n = (card.querySelector('.prev-nome') || {}).textContent || '';
    n = n.replace(/[^\p{L}\p{N}' .-]/gu, ' ').trim().split(/\s+/).filter(Boolean);
    if (n.length > 1 && n[0].length === 1) n.shift();   /* il tondino con l'iniziale */
    async function stato(s2) { if (await scriviStato(id, s2)) { sistemaCard(card); contaDaGuardare(); window.avvisoRichiesteRicontrolla(); } }
    window.richiestaEsito.disegna(card, {
      client: sb, tab: tabDi(id), id: id, nome: n[0], stato: st, quando: x.quando, esitoIl: x.esitoIl, avvisato: x.avvisato, dalSito: sito,
      contatto: x.contatto, recapiti: x.telefono ? async function () { return { telefono: x.telefono }; }
        : !sito ? null : async function () {   /* dal suo sito web: il numero lo da' solo la function, come in richieste-stato.js */
          var t = ((((await sb.auth.getSession()) || {}).data || {}).session || {}).access_token || '';
          var r = await fetch('/.netlify/functions/contatto-preventivo', { method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + t }, body: JSON.stringify({ preventivo_id: Number(id) }) });
          return r.ok ? await r.json() : {};
        },
      app: x.app, preferita: x.preferita, studio: true,   /* 26 dic 2026: js/appuntamento.js */
      dopoApp: function (a) {
        var nuova = !x.risposto || !!x.esito;
        statiRighe[String(id)] = Object.assign(x, { app: a, visto: true, risposto: true, esito: null, esitoIl: null });
        if (nuova && !card.querySelector('.ap-e:not(:empty)')) sistemaCard(card);
        contaDaGuardare(); window.avvisoRichiesteRicontrolla();
      },
      rispondi: rispondi, chiudi: function () { stato('chiusa'); }, riapri: function () { stato('vista'); },
      dopo: function (esito, j) {
        statiRighe[String(id)] = Object.assign(x, { visto: true, esito: esito, esitoIl: j.esito_il || null }, 'avvisato' in j ? { avvisato: j.avvisato } : {});
        sistemaCard(card); contaDaGuardare(); window.avvisoRichiesteRicontrolla();
      }
    });
    /* 24 dic 2026: «Elimina» in fondo alla scheda, a destra, lontano dai tasti che si usano */
    if (pf && pf.querySelector('button[onclick^="eliminaIncarico("]')) {
      pf.style.justifyContent = 'flex-end';
      if (card.lastElementChild !== pf) card.appendChild(pf);
    }
  }

  /* il numerino sulla card del riepilogo: solo quelle ancora da guardare */
  function contaDaGuardare() {
    var b = document.getElementById('badge-prev-card'); if (!b) return;
    var n = 0;
    Object.keys(statiRighe).forEach(function (k) { var st = statoDi(k); if (st === 'nuova' || st === 'vista') n++; });
    b.textContent = n; b.style.display = n > 0 ? 'inline-block' : 'none';
  }

  async function aggiornaTutto() {
    await leggiStati();
    document.querySelectorAll('#lista-preventivi .prev-card').forEach(sistemaCard);
    contaDaGuardare();
  }

  function banner() {
    var b = document.getElementById('avviso-richieste');
    if (b) return b;
    b = document.createElement('div');
    b.id = 'avviso-richieste';
    b.setAttribute('role', 'button');
    b.setAttribute('tabindex', '0');
    b.innerHTML = '<span class="av-n" id="avviso-richieste-n"></span>' +
      '<div><span id="avviso-richieste-t"></span><small>Tocca per vedere le richieste dei clienti</small></div>';
    b.addEventListener('click', function () {
      if (typeof showSectionById === 'function') showSectionById('preventivi');
    });
    var main = document.querySelector('main.main');
    if (main) main.insertBefore(b, main.firstChild);
    return b;
  }

  window.avvisoRichiesteRicontrolla = async function () {
    var lista = await nonLette();
    var b = banner();
    var n = lista.length;
    if (n > 0) {
      b.classList.add('on');
      document.getElementById('avviso-richieste-n').textContent = n;
      document.getElementById('avviso-richieste-t').textContent =
        n === 1 ? 'Hai 1 richiesta da leggere' : 'Hai ' + n + ' richieste da leggere';
    } else {
      b.classList.remove('on');
    }
    return n;
  };

  // Ogni card ha il pulsante «Elimina» con l'id: da lì si ricava la richiesta
  function idDaCard(card) {
    var m = (card.innerHTML || '').match(/eliminaIncarico\('([0-9a-fA-F-]+)'\)/);
    if (m) return m[1];
    var s = card.querySelector('[data-dal-sito]');
    return s ? s.getAttribute('data-dal-sito') : null;
  }

  function decora() {}   /* 24 dic 2026: «Ho visto» non serve piu', ci sono i tre tasti */

  // Aprire «Rispondi» vuol dire averla letta
  var origRisp = window.toggleRisposta;
  if (typeof origRisp === 'function') {
    window.toggleRisposta = async function (richiestaId) {
      await segna(richiestaId);
      var r = await origRisp.apply(this, arguments);
      var c = Array.prototype.slice.call(document.querySelectorAll('#lista-preventivi .prev-card'))
        .filter(function (x) { return idDaCard(x) === String(richiestaId); })[0];
      if (c) { sistemaCard(c); contaDaGuardare(); }
      window.avvisoRichiesteRicontrolla();
      return r;
    };
  }

  var origCarica = window.caricaPreventivi;
  if (typeof origCarica === 'function') {
    window.caricaPreventivi = async function () {
      var r = await origCarica.apply(this, arguments);
      await aggiornaTutto();
      decora();
      window.avvisoRichiesteRicontrolla();
      return r;
    };
  }

  var tentativi = 0;
  var attesa = setInterval(function () {
    tentativi++;
    if (idImpresa()) {
      clearInterval(attesa);
      aggiornaTutto().then(decora);
      window.avvisoRichiesteRicontrolla();
      setInterval(function () { decora(); window.avvisoRichiesteRicontrolla(); }, 60000);
    } else if (tentativi > 120) {
      clearInterval(attesa);
    }
  }, 1000);
})();
