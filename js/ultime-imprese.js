/* js/ultime-imprese.js — 15 dic 2026
 * «ULTIME IMPRESE ISCRITTE» nella home (nazionale e pagina citta').
 * Sta dove prima c'erano le guide (chiuse nel riquadro «Clicca e scopri»).
 * Pagina citta': le ultime iscritte di quella citta'. Se ce ne sono meno di 3,
 * si mostrano le ultime di tutta Italia (e il titolo lo dice: niente bugie).
 * Legge la vista pubblica imprese_pubbliche, solo lettura.
 * ⚠️ Gli spazi di lato del «passo 3» (guide-sx / guide-dx) si agganciano a
 * #ultime-imprese: il riquadro deve restare visibile anche quando i dati
 * non arrivano (si vede il titolo e la scritta «Caricamento»).
 */
(function () {
  'use strict';
  var box = document.getElementById('ultime-imprese');
  if (!box) return;

  var URL = 'https://nacvrsgkyfavykxjxszu.supabase.co/rest/v1/imprese_pubbliche';
  var KEY = 'sb_publishable_TnPNRwYVQu3IlwY4GpZsUg_okv0sI0R';
  var QUANTE = 6;
  var CITTA = (new URLSearchParams(location.search).get('citta') || '').trim();

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function urlSicuro(u) { u = String(u || '').trim(); return /^https:\/\//i.test(u) ? u : ''; }
  function prova(i) { return /^\s*prova\b/i.test(i.nome_attivita || i.nome || ''); }
  function quando(d) {
    var t = new Date(d); if (isNaN(t)) return '';
    var giorni = Math.floor((Date.now() - t.getTime()) / 86400000);
    if (giorni <= 0) return 'Iscritta oggi';
    if (giorni === 1) return 'Iscritta ieri';
    if (giorni < 30) return 'Iscritta ' + giorni + ' giorni fa';
    return 'Iscritta il ' + t.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' });
  }

  var st = document.createElement('style');
  st.textContent =
    '.ui-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}' +
    '.ui-c{display:flex;align-items:center;gap:14px;background:#fff;border:1px solid #e3e8ef;border-radius:14px;padding:14px;text-decoration:none;color:#0a2a4d;transition:box-shadow .15s}' +
    '.ui-c:hover{box-shadow:0 6px 18px rgba(10,42,77,.12)}' +
    '.ui-l{flex:0 0 64px;width:64px;height:64px;border-radius:12px;background:#f0f5ff center/contain no-repeat;display:flex;align-items:center;justify-content:center;font-size:28px;font-weight:800;color:#0066ff;overflow:hidden}' +
    '.ui-l img{width:100%;height:100%;object-fit:contain;background:#fff}' +
    '.ui-t{min-width:0}' +
    '.ui-t b{display:block;font-size:17px;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.ui-t span{display:block;font-size:15px;color:#1a2f47;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.ui-t em{display:block;font-style:normal;font-size:14px;color:#5a6b7b;margin-top:3px}' +
    '.ui-b{text-align:center;margin-top:18px}' +
    '@media(max-width:900px){.ui-g{grid-template-columns:repeat(2,minmax(0,1fr))}}' +
    '@media(max-width:600px){.ui-g{grid-template-columns:minmax(0,1fr)}.ui-c:nth-child(n+5){display:none}}';
  document.head.appendChild(st);

  function disegna(lista, tuttaItalia) {
    var dove = tuttaItalia || !CITTA ? 'in Italia' : 'a ' + esc(CITTA);
    var cerca = CITTA && !tuttaItalia ? '/cerca-imprese.html?citta=' + encodeURIComponent(CITTA) : '/cerca-imprese.html';
    box.innerHTML =
      '<section class="hcard" style="--hc:#0066ff;--hb:#f0f5ff;">' +
      '<div class="hcard-h"><span class="hcard-k">Nuove su TrovaImpresa</span><h2>Ultime imprese iscritte ' + dove + '</h2></div>' +
      '<div class="ui-g">' + lista.map(function (i) {
        var nome = String(i.nome_attivita || i.nome || '').trim();
        var logo = urlSicuro(i.logo_url);
        var sotto = [i.mestiere, i.citta].filter(Boolean).map(esc).join(' · ');
        return '<a class="ui-c" href="/profilo-impresa.html?id=' + encodeURIComponent(i.id) + '">' +
          '<span class="ui-l">' + (logo ? '<img src="' + esc(logo) + '" alt="" loading="lazy">' : esc(nome.charAt(0).toUpperCase())) + '</span>' +
          '<span class="ui-t"><b>' + esc(nome) + '</b><span>' + sotto + '</span><em>' + quando(i.created_at) + '</em></span></a>';
      }).join('') + '</div>' +
      '<div class="ui-b"><a class="posto-btn gest-btn" href="' + cerca + '">Vedi tutte le imprese ' + dove + '</a></div>' +
      '</section>';
  }

  function chiedi(filtro) {
    var q = URL + '?select=id,nome_attivita,nome,mestiere,citta,logo_url,created_at' + filtro +
      '&order=created_at.desc&limit=' + (QUANTE + 6);
    return fetch(q, { headers: { apikey: KEY } })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (l) {
        return (l || []).filter(function (i) { return !prova(i) && (i.nome_attivita || i.nome); }).slice(0, QUANTE);
      })
      .catch(function () { return []; });
  }

  (CITTA ? chiedi('&citta=ilike.' + encodeURIComponent(CITTA)) : Promise.resolve([]))
    .then(function (l) {
      if (l.length >= 3) return disegna(l, false);
      return chiedi('').then(function (n) { if (n.length) disegna(n, true); else box.hidden = true; });
    });
})();
