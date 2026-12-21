/* =====================================================================
   CAPITOLATO TROVAIMPRESA PER LE IMPRESE — 19 dicembre 2026
   ---------------------------------------------------------------------
   Lo stesso controllo della pagina clienti (capitolato.html), dentro:
   - il GESTIONALE: Preventivi › Capitolato › linguetta «Controlla il preventivo»
     (js/gest-capitolato.js lo monta in #cap-elenco);
   - i PANNELLI impresa / artigiano / professionisti: scheda «Controlla il tuo
     preventivo» (sezione #sec-capitolato).

   L'impresa carica il SUO preventivo (foto o PDF) — nel gestionale anche uno
   dei suoi preventivi — e riceve:
     1. le voci che MANCANO (giallo);
     2. il PREZZO confrontato col prezzario della Regione (rosso se è più basso)
        — SOLO per gli ENTI PUBBLICI (20 dic 2026, decisione di Alex);
     3. i lavori in ordine e come deve venire;
     4. il PDF del capitolato DA DARE AL CLIENTE: solo lavori e risultato.
        ⛔ Niente «mancano» e niente confronto prezzi nel PDF del cliente:
        sono cose per l'impresa, non per chi paga.
   Nel gestionale c'e' anche «Mettilo nel capitolato del preventivo»: apre la
   finestra del capitolato di sempre con le voci gia' scritte; SALVA L'UTENTE.

   ⛔ Una sola function: netlify/functions/capitolato.mjs (col token: 3 al
      giorno PER UTENTE). Il conto del prezzo sta in js/capitolato.js
      (window.capitolatoConto.confronta): qui non si rifa'.
   ⛔ Testi >= 14 px. Colore solo dove c'e' la parola.

   USO: window.capitolatoImpresa.monta(contenitore, {
          token: async () => 'access_token di Supabase',
          preventivi: async () => [{id, etichetta, testo}]   (facoltativo)
          mettiNelPreventivo: function (id, voci) {...}        (facoltativo)
          nomeImpresa: async () => 'Nome per il PDF'          (facoltativo) })
   ===================================================================== */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;
  if (window.capitolatoImpresa) return;

  var TIPI = { privato: 'Casa privata', condominio: 'Condominio', ente: 'Ente pubblico' };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var migliaia = function (t) { return t.replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  var euro = function (x) { return migliaia(String(Math.round(x))) + ' €'; };
  var euro2 = function (x) { var p = (Math.round(x * 100) / 100).toFixed(2).split('.'); return migliaia(p[0]) + ',' + p[1] + ' €'; };

  /* ---------- i pezzi che servono, caricati al primo uso ---------- */
  var prom = {};
  function script(src, pronto) {
    if (pronto()) return Promise.resolve(true);
    if (prom[src]) return prom[src];
    prom[src] = new Promise(function (ok) {
      var s = document.createElement('script'); s.src = src;
      s.onload = function () { ok(pronto()); };
      s.onerror = function () { delete prom[src]; ok(false); };
      document.head.appendChild(s);
    });
    return prom[src];
  }
  /* 20 dic 2026 — l'elenco delle province (per «In che provincia è il lavoro?») */
  function province() { return script('/js/province-italia.js?v=1', function () { return !!window.PROVINCE_ITALIA; }); }
  function conto() { return script('/js/capitolato.js?v=5', function () { return !!(window.capitolatoConto && window.capitolatoConto.dueFasi); }); }
  function jspdf() { return script('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', function () { return !!(window.jspdf && window.jspdf.jsPDF); }); }

  /* ---------- lo stile (una volta sola) ---------- */
  function stile() {
    if (document.getElementById('ck-stile')) return;
    var st = document.createElement('style'); st.id = 'ck-stile';
    st.textContent = ''
      + '.ck{max-width:1400px}'
      + '.ck-box{background:#fff;border:1px solid #E2E8F0;border-radius:14px;padding:22px 24px;margin-bottom:16px;box-shadow:0 1px 3px rgba(0,0,0,.06);color:#0a2a4d;text-align:left}'
      + '.ck-box h3{margin:0 0 6px;font-size:22px;line-height:1.25;color:#0a2a4d}'
      + '.ck-box p{margin:0 0 14px;font-size:16px;line-height:1.45;color:#475569}'
      + '.ck-tipo{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px}'
      + '.ck-tipo button{padding:10px 18px;border-radius:10px;border:2px solid #CBD5E1;background:#fff;font-size:16px;font-weight:600;color:#0a2a4d;cursor:pointer;font-family:inherit}'
      + '.ck-tipo button.sel{border-color:#0066ff;background:#E6F0FF;color:#0066ff}'
      + '.ck-car{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:14px 22px;border-radius:12px;border:0;background:#0066ff;color:#fff;font-size:17px;font-weight:700;cursor:pointer;font-family:inherit}'
      + '.ck-car:disabled{opacity:.6;cursor:wait}'
      + '.ck-b2{display:inline-flex;align-items:center;justify-content:center;padding:14px 22px;border-radius:12px;border:2px solid #0066ff;background:#fff;color:#0066ff;font-size:17px;font-weight:700;cursor:pointer;font-family:inherit}'
      + '.ck-lab{display:block;font-size:16px;font-weight:700;color:#0a2a4d;margin:0 0 6px}'
      + '.ck-sel{display:block;width:100%;max-width:420px;margin:0 0 16px;padding:11px 14px;border-radius:10px;border:2px solid #CBD5E1;background:#fff;color:#0a2a4d;font-size:16px;font-family:inherit;cursor:pointer}'
      + '.ck-o{margin:18px 0 8px;font-size:16px;font-weight:700;color:#0a2a4d}'
      + '.ck-riga{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-top:1px solid #E2E8F0;font-size:16px;color:#0a2a4d}'
      + '.ck-riga b{font-size:17px}'
      + '.ck-riga button{flex:0 0 auto;padding:9px 16px;border-radius:10px;border:1px solid #CBD5E1;background:#fff;color:#0a2a4d;font-size:15px;font-weight:600;cursor:pointer;font-family:inherit}'
      + '.ck-nota{font-size:15px;color:#64748b;margin-top:12px}'
      + '.ck-av{font-size:16px;font-weight:600;color:#b91c1c;margin-top:12px}'
      + '.ck-man{border:2px solid #f59e0b;background:#FFFBEB}.ck-pezzo{border:2px solid #0066ff;background:#E6F0FF}'
      + '.ck-tutto{border:2px solid #16a34a;background:#F0FDF4}'
      + '.ck-basso{border:2px solid #DC2626;background:#FEF2F2}.ck-basso h3{color:#b91c1c}'
      + '.ck ul,.ck ol{margin:0;padding-left:22px}.ck li{padding:4px 0;font-size:16px;color:#0a2a4d}'
      + '.ck-pr{width:100%;border-collapse:collapse;margin-top:6px}'
      + '.ck-pr th{text-align:left;font-size:14px;color:#64748b;padding:6px 8px;border-bottom:1px solid #E2E8F0;font-weight:600}'
      + '.ck-pr td{padding:9px 8px;border-bottom:1px solid #f1f5f9;color:#0a2a4d;font-size:16px;vertical-align:top}'
      + '.ck-pr small{display:block;font-size:14px;color:#64748b}'
      + '.ck-pr .avv{display:block;color:#b45309;font-weight:700}'
      + '.ck-pr .r{color:#b91c1c;font-weight:700}.ck-pr .m{color:#15803d;font-weight:700}.ck-pr .a{color:#0a2a4d;font-weight:700}'
      + '.ck-metri label{display:block;font-size:16px;margin:10px 0;color:#0a2a4d}'
      + '.ck-metri input{display:block;margin-top:6px;width:180px;max-width:100%;padding:10px 12px;font-size:16px;border:1px solid #CBD5E1;border-radius:10px}'
      + '.ck-pic{font-size:14px;color:#64748b;margin:12px 0 0;padding-left:18px}.ck-pic li{font-size:14px;color:#64748b;padding:2px 0}'
      + '.ck-due{display:grid;grid-template-columns:1fr 1fr;gap:16px}'
      + '.ck-fine{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:10px}'
      + '.ck-attesa{font-size:18px;font-weight:600;color:#0a2a4d}'
      /* 20 dic 2026 — a blocchi: un lavoro per blocco, chiuso, si apre col dito */
      + '.ck-bl{background:#fff;border:1px solid #E2E8F0;border-radius:14px;margin-bottom:12px;box-shadow:0 1px 3px rgba(0,0,0,.06);color:#0a2a4d}'
      + '.ck-bl[open]{border:2px solid #0066ff}'
      + '.ck-bl summary{list-style:none;display:flex;align-items:center;gap:12px;padding:18px 22px;cursor:pointer;font-size:20px;font-weight:700;min-height:44px}'
      + '.ck-bl summary::-webkit-details-marker{display:none}'
      + '.ck-bl summary:before{content:"";flex:0 0 auto;width:10px;height:10px;border-right:3px solid #0066ff;border-bottom:3px solid #0066ff;transform:rotate(-45deg);transition:transform .15s}'
      + '.ck-bl[open] summary:before{transform:rotate(45deg)}'
      + '.ck-bl-nome{flex:1 1 auto;min-width:0}'
      + '.ck-bl-tag{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}'
      + '.ck-bl-tag span{font-size:15px;font-weight:700;padding:5px 12px;border-radius:999px;white-space:nowrap}'
      + '.ck-t-man{background:#FEF3C7;color:#92400e;border:1px solid #f59e0b}.ck-t-ok{background:#F0FDF4;color:#15803d;border:1px solid #16a34a}.ck-t-dom{background:#E6F0FF;color:#0066ff;border:1px solid #0066ff}.ck-t-pezzo{background:#fff;color:#0066ff;border:2px solid #0066ff}'
      + '.ck-bl-dentro{padding:0 18px 6px}'
      + '@media(max-width:700px){.ck-due{grid-template-columns:1fr}.ck-box{padding:16px}.ck-car,.ck-b2{width:100%}'
      + '.ck-riga{flex-wrap:wrap}.ck-riga button{width:100%}.ck-pr th:nth-child(3),.ck-pr td:nth-child(3){display:none}'
      + '.ck-bl summary{flex-wrap:wrap;padding:16px;font-size:18px}.ck-bl-tag{width:100%;justify-content:flex-start;padding-left:22px}.ck-bl-dentro{padding:0 10px 4px}}';
    document.head.appendChild(st);
  }

  /* ---------- il controllo ---------- */
  function monta(box, opts) {
    if (!box) return;
    opts = opts || {};
    stile();
    var S = { tipo: 'privato', provincia: '', ris: null, metri: {}, prevId: null, prevNome: '', lista: null, occupato: false };
    box.classList.add('ck');

    function modulo(avviso) {
      var h = '<div class="ck-box"><h3>Controlla un preventivo</h3>'
        + '<p>Ti diciamo le voci che mancano e ti diamo il capitolato da allegare. Per un ente pubblico, anche il prezzo confrontato col prezzario della Regione.</p>'
        + '<div class="ck-tipo">' + Object.keys(TIPI).map(function (k) { return '<button type="button" data-ck="tipo" data-v="' + k + '"' + (S.tipo === k ? ' class="sel"' : '') + '>' + TIPI[k] + '</button>'; }).join('') + '</div>'
        + '<label class="ck-lab" for="ck-prov">In che provincia è il lavoro?</label>'
        + '<select class="ck-sel" id="ck-prov" data-ck="prov">' + (window.capitolatoConto && window.capitolatoConto.provinceOpzioni ? window.capitolatoConto.provinceOpzioni(S.provincia) : '<option value="">Scegli la provincia</option>') + '</select>'
        + '<input type="file" accept="image/*,application/pdf" multiple hidden data-ck="file">'
        + '<button type="button" class="ck-car" data-ck="carica">&#128247;&#65039; Carica foto o PDF del preventivo</button>';
      if (S.lista && S.lista.length) {
        h += '<div class="ck-o">Oppure uno dei tuoi preventivi:</div>'
          + S.lista.map(function (p) { return '<div class="ck-riga"><span>' + p.etichetta + '</span><button type="button" data-ck="prev" data-id="' + esc(p.id) + '">Controlla</button></div>'; }).join('');
      }
      h += (avviso ? '<div class="ck-av" role="alert">' + esc(avviso) + '</div>' : '')
        + '<div class="ck-nota">Fino a 3 controlli al giorno, gratis.</div></div>';
      box.innerHTML = h;
    }
    function attesa() {
      box.innerHTML = '<div class="ck-box"><div class="ck-attesa">Emilia sta leggendo il preventivo… ci vogliono circa 20 secondi.</div></div>';
    }

    function riquadroPrezzo(r) {
      /* ⛔ 20 dic 2026: il prezzario solo per gli enti pubblici */
      if (r.tipo !== 'ente' || !r.voci || !r.voci.length) return '';
      if (r.confronto === 'manca_regione') return '<div class="ck-box"><h3>Il prezzo</h3><p>' + esc(window.capitolatoConto.fraseMancaRegione(r)) + '</p></div>';
      var c = window.capitolatoConto.confronta(r, S.metri), t = c.tot, h = '', cls = 'ck-box', tit;
      if (r.confronto === 'non_riuscito') return '<div class="ck-box"><h3>Il prezzo</h3><p>Il confronto col prezzario adesso non è riuscito. Il resto è valido.</p></div>';
      if (t.esito) {
        if (t.esito.zona === 'basso') { cls += ' ck-basso'; tit = 'Il tuo prezzo è più basso del ' + Math.abs(t.esito.pct) + '%'; }
        else if (t.esito.zona === 'alto') tit = 'Il tuo prezzo è più alto del ' + t.esito.pct + '%';
        else tit = 'Il tuo prezzo è nella media';
      } else tit = 'Il prezzo';
      h += '<div class="' + cls + '" data-ck="prezzo"><h3>' + esc(tit) + '</h3>';
      /* 21 dic 2026: «IVA inclusa» senza la percentuale → si chiede (stessa cosa della pagina clienti) */
      /* dopo la scelta i tasti restano, con quello scelto acceso: si cambia senza rifare la prova */
      /* 21 dic 2026 (prova dal vivo): i tasti solo se c'e' almeno una voce col prezzario */
      if (r.iva === 'inclusa' && (!r.aliquota_iva || r._ivaScelta) && c.voci.some(function (x) { return x.v.prezzario; })) {
        var ivs = r._ivaScelta ? r.aliquota_iva : 0;
        h += '<p>' + (ivs ? 'Il preventivo dice «IVA inclusa»: abbiamo tolto l\'IVA al ' + ivs + '%. Era un\'altra?' : 'Il preventivo dice «IVA inclusa» ma non quanta. Quale?') + '</p><div class="ck-tipo">'
          + [10, 22].map(function (v) { return '<button type="button" data-ck="iva" data-v="' + v + '"' + (ivs === v ? ' class="sel"' : '') + '>IVA ' + v + '%</button>'; }).join('') + '</div>';
      }
      if (t.esito) {
        h += '<p>Tu ' + euro(t.prev) + ', prezzario Regione ' + esc(r.regione) + ' ' + r.anno + ' ' + euro(t.rif) + ' (senza IVA).'
          + (t.esito.zona === 'basso' ? ' Controlla di non lavorare in perdita.' : '') + '</p>';
        if (t.parziale) h += '<p>Il totale conta solo le voci che si trovano nel prezzario.</p>';
        (t.fuori || []).forEach(function (v) { h += '<p>Nel totale non c\'è «' + esc(v.testo) + '»: la voce del prezzario ' + esc(v.prezzario.avviso) + '.</p>'; });
      } else {
        var perche = { metri: 'Per confrontare il prezzo servono le misure: scrivile qui sotto.', corpo: 'Il preventivo ha un prezzo unico e non tutte le voci sono nel prezzario: il totale non si può confrontare.', nessuna: 'Nel preventivo non abbiamo trovato prezzi da confrontare col prezzario.' };
        h += '<p>' + esc(perche[t.perche] || perche.nessuna) + '</p>';
      }
      if (c.chiediMetri.length) {
        h += '<div class="ck-metri">' + c.chiediMetri.map(function (v) {
          return '<label>' + esc(v.testo) + ' — quanti ' + esc(v.prezzario.unita) + '?<input type="text" inputmode="decimal" data-n="' + v.n + '" value="' + (S.metri[v.n] ? String(S.metri[v.n]).replace('.', ',') : '') + '"></label>';
        }).join('') + '<button type="button" class="ck-b2" data-ck="rifai">Confronta il prezzo</button></div>';
      }
      var righe = c.voci.filter(function (x) { return x.v.prezzario; });
      if (righe.length) {
        h += '<table class="ck-pr"><tr><th>Voce</th><th>Tuo prezzo</th><th>Prezzario</th><th></th></tr>' + righe.map(function (x) {
          var p = x.v.prezzario, e = x.esito;
          var em = !e ? '' : e.zona === 'media' ? '<span class="m">nella media</span>' : e.zona === 'alto' ? '<span class="a">+' + e.pct + '%</span>' : '<span class="r">−' + Math.abs(e.pct) + '%</span>';
          return '<tr><td>' + esc(x.v.testo) + '<small>voce ' + esc(p.codici.join(', ')) + ' · ' + euro2(p.prezzo) + ' al ' + esc(p.unita) + '</small>' + (p.avviso ? '<b class="avv">La voce del prezzario ' + esc(p.avviso) + '</b>' : '') + '</td>'
            + '<td>' + (x.imp != null ? euro(x.imp) : '—') + '</td><td>' + (x.rif != null ? euro(x.rif) : '—') + '</td><td>' + em + '</td></tr>';
        }).join('') + '</table>';
      }
      h += '<ul class="ck-pic"><li>Confronto indicativo, prezzi senza IVA.</li>'
        + '<li>Per un ente pubblico il prezzario della Regione è il riferimento.</li>'
        + '</ul></div>';
      return h;
    }

    /* 20 dic 2026 — A BLOCCHI: un blocco per ogni lavoro del preventivo.
       Con un lavoro solo resta tutto com'era. */
    function bloccoDentro(b, conPrev) {
      var h = '';
      if (b.incompleto) h += '<div class="ck-nota" style="margin:0 0 12px">Emilia non è riuscita a controllare questo lavoro: qui ci sono solo i passaggi.</div>';
      if (conPrev && !b.incompleto) {
        h += b.solo_un_pezzo && b.mancano.length
          /* 21 dic 2026 (punto 8): il preventivo fa solo un pezzo del lavoro */
          ? '<div class="ck-box ck-pezzo"><h3>Il preventivo fa solo una parte del lavoro</h3><p>Se il lavoro è tutto «' + esc(b.lavoro) + '», aggiungi anche queste. Se fai solo una parte, scrivilo nel preventivo: così il cliente non si aspetta il resto.</p><ul>'
            + b.mancano.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul></div>'
          : b.mancano.length
          ? '<div class="ck-box ck-man"><h3>Nel preventivo ' + (b.mancano.length === 1 ? 'manca 1 voce' : 'mancano ' + b.mancano.length + ' voci') + '</h3><p>' + (b.mancano.length === 1 ? 'Aggiungila' : 'Aggiungile') + ': così il cliente non discute dopo.</p><ul>'
            + b.mancano.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul></div>'
          : '<div class="ck-box ck-tutto"><h3>Nel preventivo ci sono tutti i lavori</h3><p>Non manca nessuno dei passaggi qui sotto.</p></div>';
      }
      if (b.da_chiarire && b.da_chiarire.length) {
        h += '<div class="ck-box ck-man"><h3>Il preventivo non dice come verrà fatto</h3><p>Scrivi questi dettagli: così il cliente non si immagina un lavoro diverso.</p><ul>'
          + b.da_chiarire.map(function (d) { return '<li><b>' + esc(d.voce) + '</b> — non dice ' + esc(d.manca) + '.</li>'; }).join('') + '</ul></div>';
      }
      return h;
    }
    function passaggiHtml(b) {
      return '<div class="ck-due"><div class="ck-box"><h3>I lavori, in ordine</h3><ol>' + b.passaggi.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ol></div>'
        + '<div class="ck-box"><h3>Come deve venire</h3><ul>' + b.come_deve_venire.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul></div></div>';
    }
    function etichette(b, conPrev) {
      var t = '';
      if (conPrev && !b.incompleto && b.solo_un_pezzo && b.mancano.length) t += '<span class="ck-t-pezzo">solo una parte</span>';
      else if (conPrev && !b.incompleto) t += b.mancano.length ? '<span class="ck-t-man">' + (b.mancano.length === 1 ? 'manca 1' : 'mancano ' + b.mancano.length) + '</span>' : '<span class="ck-t-ok">c\'è tutto</span>';
      if (b.da_chiarire && b.da_chiarire.length) t += '<span class="ck-t-dom">' + (b.da_chiarire.length === 1 ? '1 da chiarire' : b.da_chiarire.length + ' da chiarire') + '</span>';
      return t;
    }

    function disegna() {
      var r = S.ris, bl = r.blocchi || [], conPrev = !!(r.voci && r.voci.length);
      var h = '<div class="ck-fine"><button type="button" class="ck-b2" data-ck="nuovo">&larr; Controlla un altro preventivo</button></div>';
      if (bl.length === 1) {
        h += bloccoDentro(bl[0], conPrev) + riquadroPrezzo(r) + passaggiHtml(bl[0]);
      } else {
        var man = bl.reduce(function (s, b) { return s + (b.incompleto || b.solo_un_pezzo ? 0 : b.mancano.length); }, 0);
        var pez = bl.filter(function (b) { return !b.incompleto && b.solo_un_pezzo && b.mancano.length; }).length;
        h += '<div class="ck-box' + (conPrev && man ? ' ck-man' : '') + '"><h3>Nel preventivo ci sono ' + bl.length + ' lavori</h3><p>'
          + (conPrev ? (man ? 'In tutto ' + (man === 1 ? 'manca 1 voce' : 'mancano ' + man + ' voci') + '. ' : pez ? '' : 'Non manca nessun passaggio. ') : '')
          + (conPrev && pez ? (pez === 1 ? '1 lavoro è fatto solo in parte. ' : pez + ' lavori sono fatti solo in parte. ') : '') + 'Tocca un lavoro per aprirlo.</p></div>';
        bl.forEach(function (b, i) {
          h += '<details class="ck-bl" data-n="' + i + '"><summary><span class="ck-bl-nome">' + esc(b.lavoro) + '</span><span class="ck-bl-tag">' + etichette(b, conPrev) + '</span></summary>'
            + '<div class="ck-bl-dentro">' + bloccoDentro(b, conPrev) + passaggiHtml(b) + '</div></details>';
        });
        h += riquadroPrezzo(r);
      }
      h += '<div class="ck-fine"><button type="button" class="ck-car" data-ck="pdf">Scarica il capitolato PDF per il cliente</button>'
        + (S.prevId && typeof opts.mettiNelPreventivo === 'function' ? '<button type="button" class="ck-b2" data-ck="metti">Mettilo nel capitolato del preventivo ' + esc(S.prevNome) + '</button>' : '')
        + '</div><div class="ck-nota">Oggi ti ' + (r.restano === 1 ? 'resta 1 controllo.' : 'restano ' + r.restano + ' controlli.') + '</div>';
      box.innerHTML = h;
    }

    async function manda(corpo) {
      if (S.occupato) return;
      S.occupato = true; attesa();
      try { box.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
      var d;
      try {
        var tok = opts.token ? await opts.token() : '';
        if (!tok) { S.occupato = false; return modulo('Sei uscito dal tuo account. Rientra e riprova.'); }
        if (!(await conto())) { S.occupato = false; return modulo('Non riesco a partire: controlla la connessione e riprova.'); }
        if (!S.provincia) { S.occupato = false; return modulo('Scegli in che provincia è il lavoro.'); }
        corpo.tipo = S.tipo; corpo.provincia = S.provincia;
        corpo.fase = 'leggi';
        d = await window.capitolatoConto.dueFasi(corpo, { 'Authorization': 'Bearer ' + tok }, function (msg) {
          box.innerHTML = '<div class="ck-box"><div class="ck-attesa">' + esc(msg) + '</div></div>';
        });
      } catch (e) { d = { error: 'Connessione persa. Riprova.' }; }
      S.occupato = false;
      if (!d || !d.ok) return modulo((d && d.error) || 'Qualcosa non è andato, riprova.');
      S.ris = d; S.metri = {};
      disegna();
    }

    function testoDaVoci() {
      var bl = S.ris.blocchi || [], tanti = bl.length > 1, v = [];
      bl.forEach(function (b) {
        var pre = tanti ? b.lavoro + ' — ' : '';
        v.push({ titolo: pre + (tanti ? 'i lavori, in ordine' : 'I lavori, in ordine'), cosa: b.passaggi.map(function (p, i) { return (i + 1) + '. ' + p; }).join('\n'), materiali: '', compreso: '', escluso: '' });
        v.push({ titolo: pre + (tanti ? 'come deve venire' : 'Come deve venire il lavoro finito'), cosa: b.come_deve_venire.map(function (p) { return '- ' + p; }).join('\n'), materiali: '', compreso: '', escluso: '' });
      });
      return v;
    }

    async function pdf() {
      var r = S.ris; if (!r) return;
      if (!(await jspdf())) { modulo('Il PDF non si è caricato: controlla la connessione.'); return; }
      var L = window.capitolatoConto.latino;
      var doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), y = 18, M = 16, W = 178;
      function riga(t, size, bold, colore) {
        doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size || 11); doc.setTextColor(colore || '#0a2a4d');
        doc.splitTextToSize(L(t), W).forEach(function (l) { if (y > 280) { doc.addPage(); y = 18; } doc.text(l, M, y); y += (size || 11) * 0.45; });
      }
      var nome = '';
      try { nome = opts.nomeImpresa ? String((await opts.nomeImpresa()) || '').trim() : ''; } catch (e) { nome = ''; }
      riga('Capitolato dei lavori', 20, true, '#ff8800'); y += 1;
      if (nome) riga(nome, 13, true);
      riga((r.lavoro || '') + ' - ' + TIPI[r.tipo] + ' - ' + new Date().toLocaleDateString('it-IT'), 12, false); y += 4;
      var bl = r.blocchi || [], tanti = bl.length > 1;
      bl.forEach(function (b) {
        if (tanti) { if (y > 250) { doc.addPage(); y = 18; } riga(b.lavoro, 16, true, '#ff8800'); y += 2; }
        riga('I lavori, in ordine', 14, true); b.passaggi.forEach(function (p, i) { riga((i + 1) + '.  ' + p); }); y += 4;
        riga('Come deve venire il lavoro finito', 14, true); b.come_deve_venire.forEach(function (p) { riga('-  ' + p); }); y += tanti ? 8 : 4;
      });
      y += 6;
      riga('Firma dell\'impresa  ______________________          Firma del cliente  ______________________', 11); y += 6;
      riga('Preparato con TrovaImpresa - trovaimpresa.com', 9, false, '#5f6c7b');
      doc.save('capitolato-' + String(r.lavoro || 'lavori').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.pdf');
    }

    box.addEventListener('click', async function (e) {
      var t = e.target.closest('[data-ck]'); if (!t || !box.contains(t)) return;
      var a = t.getAttribute('data-ck');
      if (a === 'tipo') { S.tipo = t.getAttribute('data-v'); [].forEach.call(box.querySelectorAll('[data-ck="tipo"]'), function (x) { x.classList.toggle('sel', x === t); }); return; }
      if (a === 'carica') { if (!S.provincia) return modulo('Scegli in che provincia è il lavoro.'); var f = box.querySelector('[data-ck="file"]'); if (f) f.click(); return; }
      if (a === 'nuovo') { S.ris = null; S.prevId = null; return modulo(); }
      if (a === 'pdf') return pdf();
      if (a === 'iva') { if (S.ris) { S.ris.aliquota_iva = +t.getAttribute('data-v'); S.ris._ivaScelta = true; disegna(); } return; }
      if (a === 'metti') { if (S.prevId && opts.mettiNelPreventivo) opts.mettiNelPreventivo(S.prevId, testoDaVoci()); return; }
      if (a === 'rifai') {
        [].forEach.call(box.querySelectorAll('.ck-metri input'), function (i) {
          var x = window.numeroItaliano ? window.numeroItaliano(i.value) : parseFloat(String(i.value).replace(/\./g, '').replace(',', '.'));
          if (x > 0) S.metri[i.getAttribute('data-n')] = x; else delete S.metri[i.getAttribute('data-n')];
        });
        disegna();
        var p = box.querySelector('[data-ck="prezzo"]'); if (p) try { p.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (er) {}
        return;
      }
      if (a === 'prev') {
        var id = t.getAttribute('data-id');
        var p2 = (S.lista || []).find(function (x) { return String(x.id) === String(id); });
        if (!p2) return;
        var testo = '';
        try { testo = typeof p2.testo === 'function' ? await p2.testo() : p2.testo; } catch (er) { testo = ''; }
        if (!testo || testo.trim().length < 8) return modulo('Questo preventivo non ha voci da controllare.');
        S.prevId = p2.id; S.prevNome = p2.corto || '';
        return manda({ preventivo: testo });
      }
    });
    box.addEventListener('change', async function (e) {
      var inp = e.target; if (!inp) return;
      if (inp.getAttribute('data-ck') === 'prov') { S.provincia = inp.value; if (window.capitolatoConto) window.capitolatoConto.ricordaProvincia(S.provincia); return; }
      if (inp.getAttribute('data-ck') !== 'file') return;
      if (!S.provincia) { inp.value = ''; return modulo('Scegli in che provincia è il lavoro.'); }
      var fs = [].slice.call(inp.files || [], 0, 4); if (!fs.length) return;
      if (!(await conto())) return modulo('Non riesco a partire: controlla la connessione e riprova.');
      var C = window.capitolatoConto, lista;
      try { lista = await Promise.all(fs.map(function (f) { return /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name) ? C.leggiPdf(f) : C.leggiFoto(f); })); }
      catch (er) { return modulo(er && er.message === 'grande' ? 'Il PDF è troppo grande (più di 4 MB). Prova con le foto delle pagine.' : 'Non riesco ad aprire questo file. Prova con una foto.'); }
      S.prevId = null;
      manda({ file: lista.map(function (x) { return { tipo: x.tipo, dati: x.dati }; }) });
    });

    modulo();
    /* l'elenco delle province arriva un attimo dopo: si ridisegna il modulo con la provincia ricordata */
    province().then(function () { return conto(); }).then(function (ok) {
      if (!ok || S.ris || S.occupato) return;
      S.provincia = S.provincia || window.capitolatoConto.provinciaRicordata();
      modulo();
    });
    if (typeof opts.preventivi === 'function') {
      Promise.resolve().then(opts.preventivi).then(function (l) {
        S.lista = Array.isArray(l) ? l : null;
        if (!S.ris && !S.occupato && S.lista && S.lista.length) modulo();
      }, function () {});
    }
  }

  /* i PANNELLI (impresa, artigiano, professionisti): showSection('capitolato')
     chiama questa. Monta una volta sola dentro #ck-pannello. `sb` e
     `impresaCorrente` sono del pannello (const/let globali della pagina). */
  function pannello() {
    var box = document.getElementById('ck-pannello');
    if (!box || box.getAttribute('data-montato')) return;
    box.setAttribute('data-montato', '1');
    monta(box, {
      token: async function () {
        try { var r = await sb.auth.getSession(); return (r && r.data && r.data.session && r.data.session.access_token) || ''; } catch (e) { return ''; }
      },
      nomeImpresa: function () {
        try { return (impresaCorrente && (impresaCorrente.nome_attivita || impresaCorrente.nome)) || ''; } catch (e) { return ''; }
      }
    });
  }

  window.capitolatoImpresa = { monta: monta, pannello: pannello };
  /* anche quando la scheda si riapre col tasto «indietro» (onpopstate non chiama showSection) */
  function guarda() {
    var sec = document.getElementById('sec-capitolato'); if (!sec || !window.MutationObserver) return;
    new MutationObserver(function () { if (sec.classList.contains('active')) pannello(); }).observe(sec, { attributes: true, attributeFilter: ['class'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', guarda); else guarda();
})();
