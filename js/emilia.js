/* =====================================================================
   ✦ 15 dic 2026 — IL NUCLEO DI EMILIA (un file per tutte le Emilia)
   Prima ogni Emilia (Star, app operaio, pannelli, nuvoletta del sito,
   «ti consiglia», gestionale) si disegnava e leggeva i segnalini a modo suo.
   Qui sta la parte UGUALE per tutte; ogni posto tiene solo le sue cose
   (dove sta, quale function chiama, «Metti nel modulo», l'archivio…).
   Si unisce un posto alla volta (piano approvato da Alex il 15 dic 2026).

   window.emilia:
   · stile()            mette UNA volta colori lilla/prugna, scritta a mano,
                        faccina e bolle (classi emn-*: non toccano le vecchie)
   · esc(t)             testo sicuro per lo schermo
   · leggi(t, tab)      toglie i segnalini e dice cosa c'era:
                        { testo, assistenza, nonso, portami:[k], vai:[{v,s}] }
                        tab = tabella dei posti «portami» (senza: niente pulsanti)
   · html(t)            testo dell'AI → html (grassetto, a capo), escape prima
   · memoria(chiave,n)  { leggi(), salva(lista) } nella scheda aperta (sessionStorage)
   · passa(dom,risp,o)  manda all'assistenza (supporto_messaggi «Da Emilia — …»
                        + supporto-avviso). o.sb = client Supabase, o.chi = «(Mario,
                        app operaio)» dopo «ho chiesto», o.extra = colonne in piu'
                        (es. origine): se il database non le ha, si riprova senza.
                        Torna true/false.
   ⛔ Server: le function restano separate (permessi e tetti diversi).
   ⛔ Senza ?v: resta a cache corta apposta (come js/emilia-voce.js).
   ===================================================================== */
(function () {
  if (window.emilia) return;

  var LILLA = '#b57edc', PRUGNA = '#6d2e8f', CHIARO = '#f6effb';
  var G = 'linear-gradient(135deg,' + LILLA + ',' + PRUGNA + ')';
  function stella(col) {
    return "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='" + col + "' d='M12 1.5c.6 4.7 2.2 8.3 10.5 10.5C14.2 14.2 12.6 17.8 12 22.5 11.4 17.8 9.8 14.2 1.5 12 9.8 9.8 11.4 6.2 12 1.5Z'/%3E%3Ccircle cx='19.5' cy='4.5' r='1.6' fill='" + col + "'/%3E%3C/svg%3E\")";
  }
  var STELLA = stella('%23fff'), STELLA_P = stella('%236d2e8f');

  var CSS =
    "@font-face{font-family:'Emilia Script';font-weight:700;font-display:swap;src:url(/fonts/dancing-script-latin-700-normal.woff2) format('woff2')}" +
    '.emn-faccia{display:inline-block;width:54px;height:54px;flex:0 0 54px;border-radius:50%;background:' + STELLA_P + ' center/60% no-repeat,#fff}' +
    ".emn-nome{font-family:'Emilia Script',cursive;font-weight:700;color:" + PRUGNA + '}' +
    '.emn-lei,.emn-io{max-width:85%;font-size:17px;line-height:1.5;padding:12px 15px;border-radius:16px;white-space:pre-wrap;word-wrap:break-word;box-sizing:border-box}' +
    '.emn-lei{position:relative;margin-left:44px;background:' + CHIARO + ';color:#1f1530;border-top-left-radius:4px;align-self:flex-start}' +
    '.emn-lei::before{content:"";position:absolute;left:-44px;top:0;width:34px;height:34px;border-radius:50%;background:' + STELLA + ' center/58% no-repeat,' + G + '}' +
    '.emn-io{align-self:flex-end;background:' + PRUGNA + ';color:#fff;border-top-right-radius:4px}' +
    '.emn-lei.emn-err{background:#fdecea;color:#8a1f15}' +
    '.emn-lei.emn-pensa{color:' + PRUGNA + ';font-weight:700}' +
    '.emn-btn{display:block;width:100%;margin-top:12px;background:' + PRUGNA + ';color:#fff;border:none;border-radius:12px;padding:14px;font:800 17px Inter,system-ui,sans-serif;cursor:pointer;box-sizing:border-box}' +
    '.emn-btn:hover{background:#5a2577}.emn-btn:disabled{opacity:.6;cursor:wait}' +
    '.emn-btn.emn-sec{background:#fff;color:' + PRUGNA + ';border:2px solid ' + LILLA + '}' +
    '.emn-fatto{color:#15803d}' +
    '@media(max-width:640px){.emn-lei,.emn-io{font-size:16px}}';

  var messo = false;
  function stile() {
    if (messo) return; messo = true;
    var s = document.createElement('style'); s.setAttribute('data-emilia', 'nucleo'); s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* segnalini: [assistenza] [non-so] [portami:posto] [vai:voce(:sotto)] */
  var CHIEDE_ASS = /(?:vuoi|devo|posso|preferisci)[^?\n]{0,60}(?:pass|mand|gir|inoltr|segnal)[^?\n]{0,40}assistenza[^?\n]*\?/i;
  function leggi(t, tab) {
    var out = { testo: '', assistenza: false, nonso: false, portami: [], vai: [] };
    var s = String(t == null ? '' : t);
    out.assistenza = /\[assistenza\]/i.test(s) || CHIEDE_ASS.test(s);
    out.nonso = /\[non-so\]/i.test(s);
    s = s.replace(/\s*\[assistenza\]\s*/gi, '\n').replace(/\s*\[non-so\]\s*/gi, ' ').replace(/\s*\[difetto\]\s*/gi, ' ');
    s = s.replace(/\s*\[portami:([a-z]+)\]\s*/g, function (m, k) {
      if (tab && tab[k] && out.portami.indexOf(k) < 0 && out.portami.length < 2) out.portami.push(k);
      return ' ';
    });
    s = s.replace(/\s*\[vai:([a-z]+)(?::([a-z_]+))?\]\s*/g, function (m, v, sotto) {
      if (out.vai.length < 3) out.vai.push({ v: v, s: sotto || '' });
      return ' ';
    });
    out.testo = s.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    return out;
  }

  function html(t) {
    if (typeof window.testoAI === 'function') return window.testoAI(String(t || ''));
    return esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
  }

  function memoria(chiave, n) {
    n = n || 30;
    return {
      leggi: function () { try { return JSON.parse(sessionStorage.getItem(chiave) || '[]') || []; } catch (_) { return []; } },
      salva: function (l) { try { sessionStorage.setItem(chiave, JSON.stringify((l || []).slice(-n))); } catch (_) {} }
    };
  }

  /* ⛔ `.select('id')`: una scrittura fermata dai permessi torna «riuscita» a vuoto */
  async function passa(domanda, risposta, o) {
    o = o || {};
    var sb = o.sb || window.sb || window._gc;
    if (!sb || !sb.auth) return false;
    var r = String(risposta || '').trim();
    if (r.length > 600) r = r.slice(0, 600) + '…';
    var msg = 'Da Emilia — ho chiesto' + (o.chi ? ' ' + o.chi : '') + ': «' + String(domanda || '').trim() + '»\n'
      + 'Emilia ha risposto: «' + r + '»\n\nMi serve una mano.';
    try {
      var se = await sb.auth.getSession();
      var session = se && se.data && se.data.session;
      if (!session) return false;
      var riga = Object.assign({ user_id: session.user.id, da_admin: false, messaggio: msg, letto: false }, o.extra || {});
      var w = await sb.from('supporto_messaggi').insert(riga).select('id');
      if (w.error && o.extra && /origine|42703|PGRST204|schema cache/i.test((w.error.code || '') + ' ' + (w.error.message || ''))) {
        Object.keys(o.extra).forEach(function (k) { delete riga[k]; });
        w = await sb.from('supporto_messaggi').insert(riga).select('id');
      }
      if (w.error || !w.data || !w.data.length) return false;
      try {
        fetch('/.netlify/functions/supporto-avviso', { method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + session.access_token },
          body: JSON.stringify({ msg_id: w.data[0].id }) }).catch(function () {});
      } catch (_) {}
      return true;
    } catch (_) { return false; }
  }

  window.emilia = {
    LILLA: LILLA, PRUGNA: PRUGNA, CHIARO: CHIARO, G: G, STELLA: STELLA, STELLA_P: STELLA_P,
    stile: stile, esc: esc, leggi: leggi, html: html, memoria: memoria, passa: passa
  };

  /* la voce (pezzo 6) arriva col nucleo: chi carica emilia.js ha anche «Parla» */
  try {
    if (!window.emiliaVoce && !document.querySelector('script[data-emv-file]')) {
      var v = document.createElement('script'); v.src = '/js/emilia-voce.js'; v.defer = true; v.setAttribute('data-emv-file', '1');
      (document.head || document.documentElement).appendChild(v);
    }
  } catch (_) {}
})();
