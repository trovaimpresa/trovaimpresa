/* 13 dic 2026 — EMILIA: le caselle che scrive lei (scelta di Alex, con le foto).
   Quando Emilia riempie una casella: fondo lilla chiaro, bordo lilla, testo
   prugna e sotto «✦ scritto da Emilia» (stile in css/gestionale-stile.css,
   classi .emilia-scritto e .emilia-tag).
   - se l'utente corregge a mano QUELLA casella, torna normale subito;
   - quando l'utente salva (pulsante .b-save o «Salva/Crea/Aggiungi…»),
     tutte le caselle della finestra tornano normali.
   Chi riempie le caselle chiama window.emiliaSegna(el): lo fanno
   ai-integrazione.js (riempiCampo/riempiTendina), gest-ai-moduli.js
   (_aiIllumina), gest-ai-cantiere.js e gest-acquisti.js. */
(function () {
  if (typeof window === 'undefined' || window.emiliaSegna) return;
  function torna(el) {
    el.classList.remove('emilia-scritto');
    var t = el._emiliaTag;
    if (t && t.parentNode) t.parentNode.removeChild(t);
    el._emiliaTag = null;
  }
  window.emiliaSegna = function (el) {
    if (!el || !el.classList) return;
    var tipo = String(el.type || '').toLowerCase();
    if (tipo === 'hidden' || tipo === 'checkbox' || tipo === 'radio' || tipo === 'file') return;
    el.classList.add('emilia-scritto');
    if (!el._emiliaTag || !el._emiliaTag.isConnected) {
      var t = document.createElement('span');
      t.className = 'emilia-tag';
      t.textContent = '✦ scritto da Emilia';
      el.insertAdjacentElement('afterend', t);
      el._emiliaTag = t;
    }
    if (!el._emiliaAscolta) {
      el._emiliaAscolta = 1;
      var aMano = function (e) { if (e.isTrusted && el.classList.contains('emilia-scritto')) torna(el); };
      el.addEventListener('input', aMano);
      el.addEventListener('change', aMano);
    }
  };
  window.emiliaPulisci = function (dove) {
    var box = dove && dove.querySelectorAll ? dove : document;
    Array.prototype.forEach.call(box.querySelectorAll('.emilia-scritto'), torna);
  };
  var SALVA = /^(salva|crea|aggiungi|conferma|registra|metti dentro)/i;
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('button,input[type=submit]') : null;
    if (!b) return;
    var t = String(b.textContent || b.value || '').replace(/\s+/g, ' ').trim();
    if (!b.classList.contains('b-save') && !SALVA.test(t)) return;
    var box = b.closest('.sheet,form,.modal,section') || document;
    setTimeout(function () { window.emiliaPulisci(box); }, 0);
  }, true);
  document.addEventListener('submit', function (e) { window.emiliaPulisci(e.target); }, true);
})();
