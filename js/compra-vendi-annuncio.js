/* TrovaImpresa — la pagina di un annuncio di «Compra e vendi» (compra-vendi-annuncio.html?id=UUID) — 13 dic 2026.
   Legge una riga di materiali_annunci (la regola materiali_select fa leggere ad anon solo gli annunci aperti).
   Titolo, descrizione e canonical si scrivono da qui, come in subappalto-annuncio.
   L'email NON e' nell'HTML: compare solo cliccando «Mostra email» (scelta di Alex del 6 set per i subappalti). */
(function () {
  'use strict';
  var SB_URL = 'https://nacvrsgkyfavykxjxszu.supabase.co';
  var SB_KEY = 'sb_publishable_TnPNRwYVQu3IlwY4GpZsUg_okv0sI0R';
  var sb = window.supabase.createClient(SB_URL, SB_KEY);
  var TIPI = { vendo: 'Vendo', regalo: 'Regalo', noleggio: 'Noleggio' };

  function $(s) { return document.querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  /* 1500 → «1.500», 1500.5 → «1.500,50» (toLocaleString in italiano non mette il punto sotto i 10.000) */
  function euroIt(n) {
    n = Number(n); var t = Math.round(n * 100) % 100 ? n.toFixed(2) : n.toFixed(0);
    var p = t.split('.'); return p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (p[1] ? ',' + p[1] : '');
  }
  function oggi() { return new Date().toISOString().slice(0, 10); }
  function fotoBuona(u) { return typeof u === 'string' && u.indexOf(SB_URL + '/storage/v1/object/public/compra-vendi/') === 0; }
  function prezzo(m) {
    if (m.tipo === 'regalo') return 'Gratis';
    if (m.prezzo == null) return 'Prezzo da concordare';
    return euroIt(m.prezzo) + ' €' + (m.prezzo_unita && m.prezzo_unita !== 'totale' ? ' ' + m.prezzo_unita : '');
  }
  function fa(iso) {
    var s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 3600) return Math.max(1, Math.round(s / 60)) + ' min fa';
    if (s < 86400) { var o = Math.round(s / 3600); return o + (o === 1 ? ' ora fa' : ' ore fa'); }
    if (s < 172800) return 'ieri';
    return Math.round(s / 86400) + ' giorni fa';
  }
  function telLink(t) { return 'tel:' + String(t || '').replace(/[^\d+]/g, ''); }

  function nonC() {
    document.title = 'Annuncio non più disponibile | TrovaImpresa';
    var r = document.createElement('meta'); r.name = 'robots'; r.content = 'noindex,follow'; document.head.appendChild(r);
    $('#cv-annuncio').innerHTML = '<div class="f-vuoto"><b>Questo annuncio non è più online.</b><br>Chi l\'ha pubblicato l\'ha chiuso, oppure è scaduto.<br><br>' +
      '<a href="/lavoro-edilizia?s=mat#annunci" style="color:#0a2a4d;font-weight:800">Guarda gli altri annunci di Compra e vendi</a></div>';
  }

  function disegna(m) {
    var foto = (m.foto || []).filter(fotoBuona);
    var tipo = TIPI[m.tipo] || 'Vendo', genere = m.genere === 'materiale' ? 'Materiale' : 'Attrezzatura';
    var dove = [m.citta, m.regione].filter(Boolean).join(', ');
    var titoloPagina = m.titolo + ' — ' + tipo + ' a ' + (m.citta || 'Italia');
    document.title = titoloPagina + ' | TrovaImpresa';
    var d = $('#cv-desc'); if (d) d.setAttribute('content', (tipo + ': ' + m.titolo + ' a ' + (m.citta || '') + '. ' + prezzo(m) + '. ' + (m.descrizione || '')).slice(0, 155));
    var nome = m.nome_impresa || 'Impresa';
    $('#cv-annuncio').innerHTML = '<article class="ma">' +
      '<div class="ma-foto">' + (foto.length ? '<img id="cv-grande" src="' + esc(foto[0]) + '" alt="' + esc(m.titolo) + '">' : '<span>Senza foto</span>') + '</div>' +
      (foto.length > 1 ? '<div class="ma-mini">' + foto.map(function (f, i) { return '<button type="button" data-f="' + esc(f) + '"' + (i ? '' : ' class="on"') + ' aria-label="Foto ' + (i + 1) + '"><img src="' + esc(f) + '" alt=""></button>'; }).join('') + '</div>' : '') +
      '<div class="f-ph" style="padding-top:14px"><div class="f-av">' + esc(nome.charAt(0).toUpperCase()) + '</div><b>' + esc(nome) + '</b> · ' + esc(fa(m.created_at)) +
      (m.citta ? ' · ' + esc(m.citta) : '') + ' <span class="f-chip le-et-' + esc(m.tipo) + '">' + tipo + '</span> <span class="f-chip">' + genere + '</span></div>' +
      '<h1>' + esc(m.titolo) + '</h1>' +
      '<div class="le-prezzo' + (m.tipo === 'regalo' ? ' gratis' : '') + '">' + esc(prezzo(m)) + '</div>' +
      (m.descrizione ? '<div class="ma-tx">' + esc(m.descrizione) + '</div>' : '') +
      '<div class="ma-dati">' + (dove ? '<span>📍 ' + esc(dove) + '</span>' : '') +
      '<span>Pubblicato il ' + esc(new Date(m.created_at).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })) + '</span></div>' +
      '<div class="ma-cont">' + (m.telefono ? '<a class="tel" href="' + esc(telLink(m.telefono)) + '">📞 Chiama ' + esc(m.telefono) + '</a>' : '') +
      '<button type="button" class="mail" id="cv-mail">✉️ Mostra email</button></div>' +
      '<div class="ma-chi">Pubblicato da ' + (m.impresa_id ? '<a href="/profilo-impresa?id=' + encodeURIComponent(m.impresa_id) + '">' + esc(nome) + '</a>' : '<b>' + esc(nome) + '</b>') + ' — impresa iscritta a TrovaImpresa</div>' +
      '<div class="ma-avv">TrovaImpresa non vende e non garantisce: l\'accordo è tra le due imprese. Prima di pagare, guarda la merce.</div></article>';
    var mini = document.querySelector('.ma-mini');
    if (mini) mini.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-f]'); if (!b) return;
      $('#cv-grande').src = b.getAttribute('data-f');
      mini.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
    });
    $('#cv-mail').addEventListener('click', function () {
      var b = this;
      sb.from('materiali_annunci').select('email').eq('id', m.id).maybeSingle().then(function (r) {
        var e = r.data && r.data.email;
        if (!e) { b.textContent = 'Email non disponibile'; b.disabled = true; return; }
        var a = document.createElement('a'); a.className = 'mail'; a.href = 'mailto:' + e; a.textContent = '✉️ ' + e;
        b.replaceWith(a);
      });
    });
    try { sb.rpc('materiali_visita', { p_id: m.id }).then(function () {}, function () {}); } catch (x) {}
    /* altri annunci nella stessa regione (o gli ultimi, se la regione non c'e') */
    var q = sb.from('materiali_annunci').select('id,titolo,citta').eq('attivo', true).gte('scade_il', oggi()).neq('id', m.id)
      .order('created_at', { ascending: false }).limit(5);
    if (m.regione) q = q.eq('regione', m.regione);
    q.then(function (r) {
      var l = r.data || []; if (!l.length) return;
      var box = $('#cv-altri');
      box.innerHTML = '<h3>' + (m.regione ? 'Altri annunci in zona' : 'Altri annunci') + '</h3>' +
        l.map(function (x) { return '<a href="/compra-vendi-annuncio?id=' + encodeURIComponent(x.id) + '">' + esc(x.titolo) + (x.citta ? ' — ' + esc(x.citta) : '') + '</a>'; }).join('');
      box.hidden = false;
    });
  }

  var id = new URLSearchParams(location.search).get('id');
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) { nonC(); return; }
  sb.from('materiali_annunci').select('id,tipo,genere,titolo,descrizione,prezzo,prezzo_unita,citta,regione,telefono,foto,nome_impresa,impresa_id,attivo,scade_il,created_at')
    .eq('id', id).maybeSingle().then(function (r) {
      var m = r.data;
      if (!m || !m.attivo || m.scade_il < oggi()) return nonC();
      disegna(m);
    }, nonC);
})();
