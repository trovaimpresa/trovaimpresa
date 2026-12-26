/* =====================================================================
   16 dic 2026 — PEZZO 4 di Emilia: LA RICHIESTA PRONTA arriva nel modulo.
   «Emilia ti consiglia» (js/emilia-consiglia.js, home e Forum) scrive la
   richiesta del cliente e la lascia in sessionStorage 'emiliaRichiesta'
   (mai nell'indirizzo). Qui la si mette nel modulo:
   - scheda dell'impresa (profilo-impresa.html, «Richiedi preventivo»):
     lavoro, città, descrizione e la foto (26 dic 2026: il cliente la vede in elenco e la
     può togliere); per i professionisti lo stesso in «Affida un incarico»;
   - Forum (forum.html, «Scrivi la tua richiesta»): titolo, testo,
     mestiere, città e la foto data a Emilia.
   Caselle lilla con «✦ scritto da Emilia» finché il cliente non le tocca.
   ⛔ Non invia niente: la richiesta la manda il cliente. Dura 30 minuti,
   così può mandarla a 2-3 imprese di fila; poi si butta.
   ===================================================================== */
(function () {
  if (window.emiliaRichiesta) return;
  var CHIAVE = 'emiliaRichiesta', DURATA = 30 * 60 * 1000;
  var CSS = '.emr-scritto{border-color:#b57edc!important;background:#f6effb!important;color:#4a1d63!important}' +
    '.emr-tag{display:block;margin:6px 0 4px;font-size:15px;font-weight:700;color:#6d2e8f}';

  function leggi() {
    try {
      var r = JSON.parse(sessionStorage.getItem(CHIAVE) || 'null');
      if (!r || !r.descrizione || !(Date.now() - (+r.quando || 0) < DURATA)) { sessionStorage.removeItem(CHIAVE); return null; }
      return r;
    } catch (e) { return null; }
  }
  function stile() {
    if (document.getElementById('emr-css')) return;
    var s = document.createElement('style'); s.id = 'emr-css'; s.textContent = CSS; document.head.appendChild(s);
  }
  function segna(el) {
    if (!el) return;
    stile();
    el.classList.add('emr-scritto');
    if (!el._emrTag) {
      var t = document.createElement('span'); t.className = 'emr-tag'; t.textContent = '✦ scritto da Emilia';
      el.insertAdjacentElement('afterend', t); el._emrTag = t;
    }
    var via = function () { el.classList.remove('emr-scritto'); if (el._emrTag) { el._emrTag.remove(); el._emrTag = null; } el.removeEventListener('input', via); };
    el.addEventListener('input', via);
  }
  function metti(id, v) {
    var el = document.getElementById(id); if (!el || !v) return null;
    if (el.tagName === 'SELECT') {
      var o = Array.prototype.find.call(el.options, function (x) { return x.text === v || x.value === v; });
      if (!o) return null; el.value = o.value;
    } else el.value = v;
    el.dispatchEvent(new Event('change', { bubbles: true }));
    segna(el); return el;
  }
  function aFoto(u) {
    try {
      var b = atob(u.split(',')[1]), a = new Uint8Array(b.length);
      for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
      return new File([a], 'foto-emilia.jpg', { type: 'image/jpeg' });
    } catch (e) { return null; }
  }

  /* la foto data a Emilia, gia' fra gli allegati: chi riceve la richiesta vede il problema */
  function allega(id, u) {
    var i = document.getElementById(id), f = u ? aFoto(u) : null; if (!i || !f || (i.files && i.files.length)) return;
    try { var t = new DataTransfer(); t.items.add(f); i.files = t.files; i.dispatchEvent(new Event('change')); } catch (e) {}
  }
  function nellIncarico(r) {
    var s = document.getElementById('sec-incarico'), n = document.getElementById('inc-note');
    if (!s || !s.classList.contains('open') || !n || n.value.trim()) return false;
    metti('inc-comune', r.citta); metti('inc-note', r.descrizione); allega('inc-file', r.foto);
    return true;
  }

  /* scheda dell'impresa: il modulo deve essere già aperto (showPreventivo) */
  function nellaScheda() {
    var r = leggi(); if (!r) return false;
    var sec = document.getElementById('sec-preventivo');
    if (!sec || !sec.classList.contains('open')) return nellIncarico(r);   /* professionisti: «Affida un incarico», altro modulo */
    var d = document.getElementById('prev-descrizione');
    if (d && d.value.trim()) return false;                       /* il cliente ha già scritto: non si tocca */
    metti('prev-categoria', r.lavoro);
    metti('prev-citta', r.citta);
    allega('prev-allegati-file', r.foto);
    metti('prev-descrizione', r.descrizione);
    var n = document.getElementById('prev-nome');
    if (n && !n.value) setTimeout(function () { try { n.focus({ preventScroll: true }); } catch (e) {} }, 500);
    return true;
  }

  /* Forum: apre la casella «Scrivi la tua richiesta» e la riempie */
  function nelForum() {
    var r = leggi(), comp = document.getElementById('f-comp'); if (!r || !comp) return false;
    comp.classList.add('aperto');
    var t = document.getElementById('f-titolo');
    if (t && t.value.trim()) { comp.scrollIntoView({ behavior: 'smooth', block: 'start' }); return false; }
    metti('f-titolo', r.titolo);
    metti('f-testo', r.descrizione);
    metti('f-mestiere', r.mestiere);
    metti('f-citta', r.citta);
    if (r.foto && typeof window.forumAggiungiFoto === 'function') { var f = aFoto(r.foto); if (f) window.forumAggiungiFoto(f); }
    comp.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return true;
  }

  window.emiliaRichiesta = { leggi: leggi, nellaScheda: nellaScheda, nelForum: nelForum };
})();
