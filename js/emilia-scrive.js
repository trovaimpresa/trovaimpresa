/* ============================================================
   ✦ EMILIA SCRIVE AL POSTO TUO — 16 dic 2026 (pezzo 3 del piano di Emilia)
   Un solo file per tutti i posti dove Emilia scrive un testo:
     risp      risposta a una recensione   (js/pannelli-recensioni.js, 3 pannelli)
     descr     descrizione del profilo     (modifica-profilo.html)
     forum     risposta nel Forum Edilizia (js/forum.js)
     annuncio  descrizione di Compra e vendi (js/compra-vendi.js)
   Il pulsante e' <button data-emilia-scrive="CAMPO" data-per="#id-casella">.
   La pagina registra cosa mandare: window.emiliaScrive.dati.CAMPO = function (bottone) { return {...} }
   (se torna una stringa = messaggio d'errore da mostrare, niente AI).
   ⛔ REGOLA FISSA: Emilia RIEMPIE la casella e basta. Non salva e non
      pubblica: preme l'utente («Pubblica risposta», «Salva modifiche»…).
      La casella resta lilla finché non salva (la pagina ridisegna o toglie
      la classe `em-scritto`).
   Le regole di scrittura stanno nel server (netlify/functions/ai-claude.js,
   azione 'sito-testo'): qui viaggiano solo i dati.
   ============================================================ */
(function () {
  'use strict';
  if (window.emiliaScrive) return;
  var STELLA = '✦';
  var api = window.emiliaScrive = { dati: {} };

  /* stile: lilla e prugna come il resto di Emilia (css/emilia.css) */
  var st = document.createElement('style');
  st.textContent =
    '.em-scrive{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:10px 18px;border:none;border-radius:10px;' +
    'background:#6d2e8f;color:#fff;font-family:inherit;font-size:15px;font-weight:700;cursor:pointer;line-height:1.2}' +
    '.em-scrive:hover{background:#5a2477}.em-scrive:disabled{opacity:.65;cursor:wait}' +
    'textarea.em-scritto{border-color:#b57edc !important;background:#f6effb !important;color:#4a1d63 !important}' +
    '.em-scrive-nota{display:block;flex-basis:100%;margin-top:6px;font-size:14px;color:#6d2e8f}' +
    '.em-scrive-nota.err{color:#b91c1c}';
  (document.head || document.documentElement).appendChild(st);

  function token() {
    try {
      var k = Object.keys(localStorage).filter(function (x) { return /^sb-.*-auth-token$/.test(x); })[0];
      var s = k ? JSON.parse(localStorage.getItem(k)) : null;
      s = s && (s.access_token ? s : s.currentSession);
      return s && s.access_token ? Promise.resolve(s.access_token) : null;
    } catch (_) { return null; }
  }
  function prendiToken() {
    /* nei pannelli c'e' il client `sb` della pagina: rinfresca lui la sessione */
    try {
      if (typeof sb !== 'undefined' && sb && sb.auth && sb.auth.getSession) {
        return sb.auth.getSession().then(function (r) { return r && r.data && r.data.session ? r.data.session.access_token : token(); });
      }
    } catch (_) {}
    return token() || Promise.resolve(null);
  }

  function nota(b, testo, err) {
    var n = b.parentNode && b.parentNode.querySelector('.em-scrive-nota');
    if (!n) { n = document.createElement('span'); n.className = 'em-scrive-nota'; b.parentNode.appendChild(n); }
    n.className = 'em-scrive-nota' + (err ? ' err' : '');
    n.textContent = testo || '';
  }

  function casella(b) {
    var sel = b.getAttribute('data-per');
    if (sel) { var c = document.querySelector(sel); if (c) return c; }
    /* senza indirizzo: la casella piu' vicina salendo dal pulsante */
    for (var el = b.parentNode; el && el !== document.body; el = el.parentNode) {
      var t = el.querySelector && el.querySelector('textarea');
      if (t) return t;
    }
    return null;
  }

  api.scrivi = function (b) {
    if (!b || b.disabled) return;
    var campo = b.getAttribute('data-emilia-scrive');
    var ta = casella(b), fn = api.dati[campo];
    if (!ta || typeof fn !== 'function') return;
    var d = fn(b);
    if (typeof d === 'string') { nota(b, d, true); return; }
    if (!d) return;
    d.campo = campo;
    d.testo = ta.value.trim();
    d.prima = b.__prima || '';
    d.max = parseInt(ta.getAttribute('maxlength'), 10) || 0;
    var etichetta = b.innerHTML;
    b.disabled = true; b.textContent = 'Emilia sta scrivendo…'; nota(b, '');
    prendiToken().then(function (tk) {
      if (!tk) throw new Error('Per farti aiutare da Emilia devi essere entrato con la tua impresa.');
      return fetch('/.netlify/functions/ai-claude', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tk },
        body: JSON.stringify({ azione: 'sito-testo', prompt: JSON.stringify(d) })
      });
    }).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (j) {
        if (r.status === 429) throw new Error('Per oggi hai usato tutti gli aiuti di Emilia. Riprova domani o scrivilo tu.');
        if (r.status === 401 || r.status === 404) throw new Error('Emilia scrive solo per chi è entrato con la sua impresa.');
        if (!r.ok || !j || !j.risposta) throw new Error((j && j.error) || 'Emilia non è riuscita a scrivere. Riprova.');
        var max = parseInt(ta.getAttribute('maxlength'), 10) || 2000;
        ta.value = String(j.risposta).replace(/\s*\n\s*/g, ' ').trim().slice(0, max);
        b.__prima = ta.value;
        ta.classList.add('em-scritto');
        ta.dispatchEvent(new Event('input', { bubbles: true }));
        etichetta = STELLA + ' Un\'altra proposta';
        nota(b, 'Scritta da Emilia: controllala, poi ' + (b.getAttribute('data-poi') || 'salva') + '.');
      });
    }).catch(function (e) {
      nota(b, (e && e.message) || 'Connessione assente. Riprova.', true);
    }).then(function () { b.disabled = false; b.innerHTML = etichetta; });
  };

  /* un solo ascoltatore per tutta la pagina: i pulsanti nascono e muoiono coi ridisegni */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-emilia-scrive]');
    if (!b) return;
    e.preventDefault();
    api.scrivi(b);
  });

  /* il pulsante, uguale dappertutto */
  api.bottone = function (campo, per, poi) {
    return '<button type="button" class="em-scrive" data-emilia-scrive="' + campo + '"' +
      (per ? ' data-per="' + per + '"' : '') + (poi ? ' data-poi="' + poi + '"' : '') + '>' + STELLA + ' Emilia la scrive per te</button>';
  };

  /* dalla chat di Emilia («Te la scrivo io»): appena il pulsante compare, lo preme lei.
     Si cerca per →6← secondi (le recensioni arrivano dal database). */
  api.premiQuando = function (selettore) {
    var t0 = Date.now();
    (function giro() {
      var b = document.querySelector(selettore);
      if (b && b.offsetParent !== null) {
        b.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(function () { api.scrivi(b); }, 400);
        return;
      }
      if (Date.now() - t0 < 6000) setTimeout(giro, 250);
    })();
  };
})();
