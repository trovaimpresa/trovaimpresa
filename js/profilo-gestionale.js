/* =====================================================================
   profilo-gestionale.js — 13 dic 2026
   IL GESTIONALE SI GUARDA MA NON SI USA finché il profilo non è completo
   (decisione di Alex del 13 dic; il rischio che qualcuno se ne vada gli è
   stato detto). Sostituisce lo schermo del «profilo minimo» di
   gate-gestionale.js (7 voci diverse): adesso le voci sono UNE, quelle di
   profilo_mio() nel database (sql/2026-12-13-profilo-completo.sql), le
   stesse della fascia blu dei pannelli.

   COME
   - Si entra sempre e si gira dappertutto. Se profilo_mio().sbloccato è
     falso, ogni SCRITTURA (insert/update/upsert/delete su qualunque tabella,
     caricamento di file) risponde con un errore finto, come fa già il
     Cestino (cestino.js): il gestionale mostra il suo messaggio e in più
     esce l'avviso «Per usarlo completa il profilo». Nessuna delle sue
     chiamate va toccata.
   - In alto una striscia lilla dice cosa manca, con il tasto per il pannello.
   - Si ricontrolla ogni 20 s e quando si torna sulla pagina: appena il
     profilo è completo, tutto si apre da solo, senza ricaricare.
   - Mai chiusi: imprese di prova / fondatore (esente), chi è in grazia,
     chi ha la scheda pubblica spenta (vetrina_spenta: è entrato solo per il
     gestionale, deciso il 14 nov).
   ⛔ È un muro nel browser: le letture restano tutte aperte (deve poter
   guardare) e il database non sa niente di questo blocco.
   ===================================================================== */
(function () {
  'use strict';
  var stato = null, chiuso = false, montato = false, ultima = 0;
  var SCRIVE = ['insert', 'update', 'upsert', 'delete'];
  var FILE = ['upload', 'update', 'remove', 'move', 'copy', 'uploadToSignedUrl'];
  var MSG = 'Per usare il gestionale completa il profilo.';

  function client() { try { if (typeof sb !== 'undefined' && sb && sb.from) return sb; } catch (e) {} return null; }
  function letto() { return window._gc || client(); }

  /* il finto builder (come cestino.js): si attaccano .eq/.select ecc. e alla fine {data:null,error} */
  var METODI = ['select', 'eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'like', 'ilike', 'is', 'in', 'not', 'or', 'and', 'filter',
    'match', 'contains', 'containedBy', 'overlaps', 'order', 'limit', 'range', 'abortSignal', 'throwOnError', 'csv', 'geojson', 'returns'];
  function bloccato() {
    var risposta = { data: null, error: { message: MSG, code: 'PROFILO_INCOMPLETO' }, count: null, status: 403, statusText: 'Forbidden' };
    var b = {};
    METODI.forEach(function (m) { b[m] = function () { return b; }; });
    b.single = b.maybeSingle = function () { return b; };
    b.then = function (ok, ko) { return Promise.resolve(risposta).then(ok, ko); };
    b.catch = function (f) { return Promise.resolve(risposta).catch(f); };
    b.finally = function (f) { return Promise.resolve(risposta).finally(f); };
    return b;
  }

  var _avvisatoIl = 0;
  function avvisa() {
    if (Date.now() - _avvisatoIl < 4000) return;
    _avvisatoIl = Date.now();
    var n = stato ? (stato.totale || 7) - (stato.fatte || 0) : 0;
    var t = 'Puoi guardare il gestionale, ma per usarlo serve il profilo completo' + (n ? ': ' + (n === 1 ? 'ti manca 1 cosa.' : 'ti mancano ' + n + ' cose.') : '.');
    var s = document.getElementById('tpg-striscia');
    if (s) { s.classList.remove('tpg-lampo'); void s.offsetWidth; s.classList.add('tpg-lampo'); }
    if (typeof window.tiAvviso === 'function') { try { window.tiAvviso(t); return; } catch (e) {} }
  }

  function avvolgiQuery(q) {
    if (!q) return q;
    SCRIVE.forEach(function (m) {
      if (typeof q[m] !== 'function') return;
      var vero = q[m];
      q[m] = function () { if (chiuso) { avvisa(); return bloccato(); } return vero.apply(q, arguments); };
    });
    return q;
  }
  function avvolgiFile(f) {
    if (!f) return f;
    FILE.forEach(function (m) {
      if (typeof f[m] !== 'function') return;
      var vero = f[m];
      f[m] = function () { if (chiuso) { avvisa(); return Promise.resolve({ data: null, error: { message: MSG } }); } return vero.apply(f, arguments); };
    });
    return f;
  }
  /* una volta sola per client (quello della pagina `sb` e quello del cancello `_gc`): da lì in poi decide `chiuso` */
  function montaUno(c) {
    if (!c || typeof c.from !== 'function' || c.__tpg) return;
    c.__tpg = true;
    var from = c.from;
    c.from = function () { return avvolgiQuery(from.apply(c, arguments)); };
    if (typeof c.raw === 'function') { var raw = c.raw; c.raw = function () { return avvolgiQuery(raw.apply(c, arguments)); }; }
    if (c.storage && typeof c.storage.from === 'function') {
      var sf = c.storage.from.bind(c.storage);
      c.storage.from = function () { return avvolgiFile(sf.apply(null, arguments)); };
    }
  }
  function monta() { montaUno(client()); montaUno(window._gc); montato = true; }

  function pannello(tipo) {
    return tipo === 'professionista' ? '/pannello-professionisti.html' : tipo === 'artigiano' ? '/pannello-artigiano.html' : '/pannello-impresa.html';
  }
  function dataIt(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); return m ? m[3] + '/' + m[2] : ''; }

  var CSS = '#tpg-striscia{position:sticky;top:0;z-index:9000;background:#f6effb;border-bottom:2px solid #d9c3ec;color:#0a2a4d;' +
    'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;padding:12px 18px}' +
    '#tpg-striscia .tpg-w{max-width:1200px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;font-size:18px;line-height:1.4}' +
    '#tpg-striscia b{color:#6d2e8f}' +
    '#tpg-striscia a{background:#0066ff;color:#fff;text-decoration:none;font-weight:800;font-size:17px;padding:11px 20px;border-radius:10px;white-space:nowrap}' +
    '#tpg-striscia.tpg-grazia{background:#fff7ed;border-color:#fed7aa}#tpg-striscia.tpg-grazia b{color:#9a3412}' +
    '#tpg-striscia.tpg-lampo{animation:tpgL .8s ease 2}@keyframes tpgL{50%{background:#e9d5ff}}' +
    '@media(max-width:600px){#tpg-striscia .tpg-w{font-size:16px}#tpg-striscia a{flex:1 1 100%;text-align:center}}';

  function striscia(s) {
    var el = document.getElementById('tpg-striscia');
    var n = (s.totale || 7) - (s.fatte || 0);
    var testo = null, grazia = false;
    if (chiuso) testo = '<b>Puoi guardare il gestionale.</b> Per usarlo completa il profilo: ' + (n === 1 ? 'ti manca 1 cosa.' : 'ti mancano ' + n + ' cose.');
    else if (s.grazia_fino && !s.completo && !s.esente) { grazia = true; testo = '<b>Completa il profilo entro il ' + dataIt(s.grazia_fino) + '.</b> Dopo, per usare il gestionale servirà il profilo completo: ' + (n === 1 ? 'ti manca 1 cosa.' : 'ti mancano ' + n + ' cose.'); }
    if (!testo) { if (el) el.remove(); return; }
    if (!document.getElementById('tpg-css')) { var st = document.createElement('style'); st.id = 'tpg-css'; st.textContent = CSS; document.head.appendChild(st); }
    if (!el) { el = document.createElement('div'); el.id = 'tpg-striscia'; el.setAttribute('role', 'status'); document.body.insertBefore(el, document.body.firstChild); }
    el.className = grazia ? 'tpg-grazia' : '';
    el.innerHTML = '<div class="tpg-w"><span>' + testo + '</span><a href="' + pannello(s.tipo) + '">Completa il profilo</a></div>';
  }

  /* la regola, in UN posto: il banco la legge da qui */
  function deveChiudere(s) {
    if (!s) return false;
    if (s.vetrina_spenta === true) return false;
    return s.sbloccato !== true;
  }
  window._tpgDeveChiudere = deveChiudere;

  function aggiorna() {
    var c = letto(); if (!c || typeof c.rpc !== 'function') return Promise.resolve(null);
    ultima = Date.now();
    return Promise.resolve(c.rpc('profilo_mio')).then(function (r) {
      var s = r && r.data;
      if (!s || r.error) return null;
      var eraChiuso = chiuso;
      stato = s; window.tiProfilo = s;
      chiuso = deveChiudere(s);
      if (chiuso) monta();
      striscia(s);
      if (eraChiuso && !chiuso && typeof window.tiAvviso === 'function') {
        try { window.tiAvviso('Profilo completo: il gestionale è tutto tuo.'); } catch (e) {}
      }
      return s;
    }, function () { return null; });
  }
  window.tpgAggiorna = aggiorna;
  window.tpgChiuso = function () { return chiuso; };

  var tentativi = 0;
  function avvio() {
    var c = letto();
    if (!c || !c.auth) { if (++tentativi < 60) setTimeout(avvio, 500); return; }
    c.auth.getSession().then(function (r) {
      if (!(r && r.data && r.data.session)) { if (++tentativi < 60) setTimeout(avvio, 1000); return; }
      aggiorna();
      setInterval(function () { if (!document.hidden && (chiuso || (stato && stato.grazia_fino))) aggiorna(); }, 20000);
      function forse() { if (Date.now() - ultima > 5000) aggiorna(); }
      document.addEventListener('visibilitychange', function () { if (!document.hidden) forse(); });
      window.addEventListener('focus', forse);
    }, function () { if (++tentativi < 60) setTimeout(avvio, 1000); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvio); else avvio();
})();
