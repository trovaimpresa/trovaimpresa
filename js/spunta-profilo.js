/* =====================================================================
   LA SPUNTA «PROFILO COMPLETO» (22 dic 2026, deciso con Alex)
   Un file solo per: le 4 pagine di ricerca, la scheda pubblica, i 3 pannelli.

   - Blu scuro #0a2a4d = le 7 voci di «Compila il profilo» ci sono tutte.
     Lo decide il DATABASE (profilo_completo(id), sql/2026-12-22-spunta-profilo.sql):
     nessuno se la puo' accendere da solo, e se si toglie qualcosa sparisce.
   - Ai CLIENTI si vede SOLO la blu: chi non e' completo non ha nessun segno.
   - La GRIGIA la vede solo l'impresa, nel suo pannello, con la fascia
     «Ti manca … per la spunta blu».
   ⛔ Non dire mai «verificata»: nessuno controlla l'impresa.
   ⛔ Non cambia l'ordine dei risultati.
   ===================================================================== */
(function () {
  'use strict';
  var SEGNO = '<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true"><path d="M5.5 12.6l4.3 4.3L18.7 7.6" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function tondo(lato, colore, altro) {
    return '<span style="display:inline-flex;box-sizing:border-box;flex:none;width:' + lato + 'px;height:' + lato + 'px;padding:' + Math.round(lato * 0.16) + 'px;border-radius:50%;background:' + colore + ' !important;' + (altro || '') + '">' + SEGNO + '</span>';
  }

  /* RICERCA: sotto il nome, dentro la carta. Non completa = niente. */
  window.spuntaProfilo = function (i) {
    if (!i || i.profilo_completo !== true) return '';
    return '<span class="ti-spunta" style="display:flex;align-items:center;gap:7px;margin:5px 0 3px;font-size:16px;font-weight:700;color:#0a2a4d;white-space:nowrap">' + tondo(26, '#0a2a4d') + 'Profilo completo</span>';
  };
  /* SCHEDA PUBBLICA: pastiglia bianca, si legge su qualunque colore scelto dall'impresa */
  window.spuntaScheda = function () {
    return '<span class="ti-spunta" style="display:inline-flex;align-items:center;gap:8px;background:#fff;color:#0a2a4d;border-radius:20px;padding:4px 14px 4px 5px;font-size:16px;font-weight:700;line-height:1.2">' + tondo(26, '#0a2a4d') + 'Profilo completo</span>';
  };

  /* ---------- PANNELLI ---------- */
  var hero = document.getElementById('dash-hero');
  if (!hero) return;

  var CSS = '#sp-f{display:flex;align-items:center;gap:26px;flex-wrap:wrap;background:#fff;border:2px solid #0a2a4d;border-radius:20px;padding:24px 30px;margin:20px 0 26px;box-sizing:border-box}'
    + '#sp-f .sp-x{flex:1;min-width:260px}'
    + '#sp-f h3{font-family:"Playfair Display",Georgia,serif;font-size:2rem;line-height:1.2;color:#0a2a4d;margin:0}'
    + '#sp-f p{font-size:19px;color:#1f2d3d;margin:6px 0 0}'
    + '#sp-f .sp-p{display:flex;gap:7px;margin-top:14px;max-width:440px}'
    + '#sp-f .sp-p i{flex:1;height:12px;border-radius:6px;background:#d5dce6}#sp-f .sp-p i.s{background:#0a2a4d}'
    + '#sp-f .sp-b{display:flex;gap:12px;flex-wrap:wrap}'
    + '#sp-f button{font:inherit;font-size:19px;font-weight:800;border:0;border-radius:12px;padding:16px 24px;background:#ff8800;color:#fff;cursor:pointer}#sp-f button:hover{background:#e67a00}'
    + '#sp-n{margin-left:4px}'
    + '@media(max-width:600px){#sp-f{padding:18px 16px;gap:16px}#sp-f .sp-x{min-width:0}#sp-f h3{font-size:1.5rem}#sp-f p{font-size:18px}#sp-f .sp-b{width:100%;flex-direction:column}#sp-f button{width:100%}#sp-n{margin-left:0}}';

  function vai(campo) { return function () { location.href = '/modifica-profilo.html#vai-' + campo; }; }
  function voci(s) {
    var v = [], nf = +s.foto_n || 0;
    if (!s.logo) v.push(['Carica il logo', function () { var b = document.getElementById('input-logo-impresa'); if (b) b.click(); }]);
    if (!s.foto) v.push([nf ? 'Aggiungi ' + (3 - nf) + ' foto' : 'Aggiungi 3 foto', function () { if (typeof window.showSectionById === 'function') { window.showSectionById('foto-lavori'); window.scrollTo(0, 0); } }]);
    if (!s.descrizione) v.push([+s.descrizione_n ? 'Allunga la descrizione' : 'Scrivi la descrizione', vai('descrizione')]);
    if (!s.piva) v.push([s.piva_testo ? 'Controlla la P.IVA' : 'Scrivi la P.IVA', vai('piva')]);
    if (!s.telefono) v.push(['Scrivi il telefono', vai('telefono')]);
    if (!s.citta) v.push(['Scegli la città', vai('citta')]);
    if (!s.mestiere) v.push(['Scegli il mestiere', vai('mestiere')]);
    return v;
  }

  var ultimo = null;
  function segnoNome() {
    var n = document.getElementById('dash-nome-impresa'); if (!n || !ultimo) return;
    var c = ultimo.completo === true, e = document.getElementById('sp-n');
    if (e && e.parentNode === n && e.getAttribute('data-c') === String(c)) return;
    if (e) e.remove();
    e = document.createElement('span'); e.id = 'sp-n'; e.setAttribute('data-c', String(c));
    e.setAttribute('role', 'img'); e.setAttribute('aria-label', c ? 'Profilo completo' : 'Profilo da completare'); e.title = c ? 'Profilo completo' : 'Profilo da completare';
    e.innerHTML = '&nbsp;' + tondo(window.innerWidth <= 600 ? 28 : 34, c ? '#0a2a4d' : '#7f8b9c', 'border:2px solid #fff;vertical-align:middle');
    n.appendChild(e);
  }
  function disegna(s) {
    ultimo = s; segnoNome();
    var f = document.getElementById('sp-f'), v = voci(s);
    if (s.completo === true || !v.length) { if (f) f.remove(); return; }
    if (!document.getElementById('sp-css')) { var st = document.createElement('style'); st.id = 'sp-css'; st.textContent = CSS; document.head.appendChild(st); }
    if (!f) { f = document.createElement('div'); f.id = 'sp-f'; hero.insertAdjacentElement('afterend', f); }
    var p = ''; for (var i = 0; i < 7; i++) p += '<i' + (i < 7 - v.length ? ' class="s"' : '') + '></i>';
    f.innerHTML = tondo(window.innerWidth <= 600 ? 58 : 76, '#7f8b9c') + '<div class="sp-x"><h3>' + (v.length === 1 ? 'Ti manca 1 cosa' : 'Ti mancano ' + v.length + ' cose') + ' per la spunta blu</h3>'
      + '<p>I clienti la vedono accanto al tuo nome.</p><div class="sp-p" aria-hidden="true">' + p + '</div></div><div class="sp-b"></div>';
    var b = f.querySelector('.sp-b');
    v.forEach(function (x) { var k = document.createElement('button'); k.type = 'button'; k.textContent = x[0]; k.addEventListener('click', x[1]); b.appendChild(k); });
  }

  /* lo stato lo legge gia' js/completa-profilo.js (profilo_mio): qui si riusa */
  function rileggi() {
    if (typeof window.tiProfiloAggiorna !== 'function') return;
    Promise.resolve(window.tiProfiloAggiorna()).then(function (s) { if (s && s.vetrina_spenta !== true) disegna(s); }, function () {});
  }
  var giri = 0;
  (function aspetta() {
    var s = window.tiProfilo;
    if (!s) { if (++giri < 80) setTimeout(aspetta, 300); return; }
    if (s.vetrina_spenta === true) return;      /* scheda spenta: i clienti non la vedono, niente spunta */
    disegna(s);
    var n = document.getElementById('dash-nome-impresa');
    if (n) new MutationObserver(segnoNome).observe(n, { childList: true });   /* il pannello riscrive il nome: il segno torna */
    /* dopo il logo, tornando dalle foto o da un'altra scheda: si rilegge */
    var carica = window.caricaLogoImpresa;
    if (typeof carica === 'function') window.caricaLogoImpresa = async function () { var r = await carica.apply(this, arguments); rileggi(); return r; };
    var sec = document.getElementById('sec-dashboard'), era = sec && sec.classList.contains('active');
    if (sec) new MutationObserver(function () { var ora = sec.classList.contains('active'); if (ora && !era) rileggi(); era = ora; }).observe(sec, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('pageshow', function (e) { if (e.persisted) rileggi(); });
  })();
})();
