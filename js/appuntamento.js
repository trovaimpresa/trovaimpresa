/* 26 dic 2026 — L'APPUNTAMENTO, lato impresa (foto approvata da Alessio).
   Un disegno solo per i 3 pannelli (js/richieste-esito.js) e per il gestionale (dsApri in
   js/gest-richieste-chat.js). Le mosse le fa netlify/functions/appuntamento.js; la colonna
   `appuntamento` dal browser si legge soltanto. Il cliente ha la sua parte in richiesta.html.
   TiAppuntamento.disegna(box, o) con o:
     client, tab, id, nome (del cliente), app (la colonna), preferita (data_preferita),
     studio (professionista: «appuntamento» e non «sopralluogo»), fermo (richiesta chiusa: niente
     «Fissa»), dopo(app) quando e' cambiato qualcosa. */
(function () {
  if (window.TiAppuntamento) return;
  var css = ['.ap{margin-top:14px;border-radius:12px;padding:16px 18px;font-size:19px;line-height:1.4;color:#0a2a4d;background:#eef2f7;border:2px solid #d5deea;text-align:left}',
    '.ap-r{display:flex;gap:12px;align-items:flex-start}.ap-r svg{width:28px;height:28px;flex:none;margin-top:1px}.ap-r>div{min-width:0;overflow-wrap:anywhere}',
    '.ap b.g{display:block;font-size:23px;line-height:1.25;font-weight:800}.ap .s{display:block;font-size:18px;margin-top:3px}',
    '.ap.att{background:#fff7ed;border-color:#ffb566}.ap.ok{background:#eaf6ee;border-color:#8fcfa5;color:#14532d}',
    '.ap-t{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}',
    '.ap-t button,.ap-apri{min-height:54px;border-radius:12px;font:800 18px/1.2 "DM Sans",system-ui,sans-serif;padding:10px 20px;border:2px solid #0a2a4d;background:#fff;color:#0a2a4d;cursor:pointer;display:inline-flex;justify-content:center;align-items:center;text-align:center;gap:10px}',
    '.ap-t button.p{background:#ff8800;border-color:#ff8800;color:#fff}.ap-t button.r{background:#c0392b;border-color:#c0392b;color:#fff}.ap-t button:disabled{opacity:.55;cursor:default}',
    '.ap-t button:focus-visible,.ap-apri:focus-visible,.ap input:focus-visible{outline:3px solid #ff8800;outline-offset:2px}',
    '.ap-apri{width:100%;margin-top:12px;min-height:60px;font-size:20px}.ap-apri svg{width:24px;height:24px;flex:none}',
    '.ap-c{display:grid;grid-template-columns:1.4fr 1fr;gap:12px;margin-top:14px}.ap-c label{font-weight:700;font-size:18px;display:block;min-width:0;color:inherit;margin:0;text-transform:none;letter-spacing:0}',
    '.ap-c input{display:block;width:100%;min-width:0;box-sizing:border-box;margin-top:6px;min-height:56px;border:2px solid #b9c7d8;border-radius:12px;padding:10px 14px;font:600 20px system-ui,sans-serif;color:#0a2a4d;background:#fff}',
    '.re-box:has(.ap-g) .re-tre,.re-box:has(.ap-g) .re-sotto{display:none}',
    '.ap-e{margin-top:12px;font-weight:700;font-size:18px;color:#a61b1b}.ap-e:empty{display:none}',
    '@media(max-width:700px){.ap{padding:14px}.ap-t button{flex:1 1 auto;padding:10px 12px}.ap-c{grid-template-columns:1fr}}'].join('');
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var CAL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 10h18M8 2.5v4M16 2.5v4"/></svg>';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* i giorni sono testo 'AAAA-MM-GG': si leggono a mezzogiorno, cosi' il fuso non li sposta */
  function giorno(g, senzaMese) { return new Date(g + 'T12:00:00').toLocaleDateString('it-IT', senzaMese ? { weekday: 'long', day: 'numeric' } : { weekday: 'long', day: 'numeric', month: 'long' }); }
  function ora(o) { var h = Number(String(o).slice(0, 2)); return (h === 1 ? 'all\u2019' : 'alle ') + h + String(o).slice(2); }
  function oggi() { return new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Rome' }).slice(0, 10); }
  function grande(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  /* uguale a vivo() del server e appuntamento_vivo() del database */
  function vivo(a) {
    if (!a || ['proposto', 'altro_giorno', 'fissato'].indexOf(a.stato) < 0) return false;
    var v = (a.vuole && a.vuole.giorno) || '';
    return (v > a.giorno ? v : a.giorno) >= oggi();
  }
  /* per i calendari: { giorno, testo } se quel giorno e' occupato, null se no.
     Il giorno chiesto dal cliente (data_preferita) vale solo finche' non c'e' un appuntamento. */
  function calendario(a, nome, studio) {
    if (!a || (a.stato !== 'fissato' && a.stato !== 'proposto') || (a.stato === 'proposto' && !vivo(a))) return null;
    return { giorno: a.giorno, ora: a.ora, fissato: a.stato === 'fissato',
      testo: (studio ? 'Appuntamento' : 'Sopralluogo') + (a.stato === 'proposto' ? ' da confermare' : '') + ': ' + nome + ' \u00b7 ' + String(a.ora).replace(/^0/, '') };
  }

  async function chiama(o, dati) {
    try {
      var s = await o.client.auth.getSession(), tk = s && s.data && s.data.session && s.data.session.access_token;
      if (!tk) return { errore: 'Rientra e riprova.' };
      var r = await fetch('/.netlify/functions/appuntamento', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tk },
        body: JSON.stringify(Object.assign({ tab: o.tab, id: String(o.id) }, dati)) });
      var j = await r.json().catch(function () { return {}; });
      return r.ok && j.ok ? j : { errore: j.error || 'Non sono riuscito a salvare. Riprova.' };
    } catch (e) { return { errore: 'Non sono riuscito a salvare. Controlla la rete e riprova.' }; }
  }

  function disegna(box, o, avviso) {
    var a = o.app || null, v = vivo(a), chi = esc(o.nome || 'il cliente'), cosa = o.studio ? 'un appuntamento' : 'il sopralluogo';
    function su(sel, fn) { var b = box.querySelector(sel); if (b) b.onclick = function (e) { e.stopPropagation(); fn(); }; }
    function carta(cl, titolo, sotto, tasti) {
      box.innerHTML = '<div class="ap ' + cl + '"><div class="ap-r">' + CAL + '<div><b class="g">' + titolo + '</b>' + (sotto ? '<span class="s">' + sotto + '</span>' : '') + '</div></div>'
        + (tasti ? '<div class="ap-t">' + tasti + '</div>' : '') + '<div class="ap-e" role="alert">' + esc(avviso || '') + '</div></div>';
    }
    async function manda(dati) {
      var bt = box.querySelectorAll('button'); bt.forEach(function (b) { b.disabled = true; });
      var j = await chiama(o, dati);
      if (j.errore) { bt.forEach(function (b) { b.disabled = false; }); var e = box.querySelector('.ap-e'); if (e) e.textContent = j.errore; return; }
      o.app = j.appuntamento;
      disegna(box, o, j.avvisato ? '' : 'Salvato, ma l\u2019email a ' + (o.nome || 'questo cliente') + ' non è partita: avvisalo tu.');
      if (o.dopo) o.dopo(o.app);
    }
    function modulo() {
      var g = a && v ? (a.stato === 'altro_giorno' ? a.vuole.giorno : a.giorno) : String(o.preferita || '').slice(0, 10);
      if (!(g >= oggi())) g = '';
      var fascia = v && a.stato === 'altro_giorno' ? grande(giorno(a.vuole.giorno)) + ', di ' + a.vuole.quando : '';
      box.innerHTML = '<div class="ap"><div class="ap-r">' + CAL + '<div><b class="g">Quando ' + (o.studio ? 'vedi ' : 'vai da ') + chi + '?</b>' + (fascia ? '<span class="s">Preferisce: ' + esc(fascia.toLowerCase()) + '</span>' : '') + '</div></div>'
        + '<div class="ap-c"><label>Giorno<input type="date" class="ap-g" min="' + oggi() + '" value="' + esc(g) + '"></label><label>Ora<input type="time" class="ap-o" step="300" value="' + (v && a.stato !== 'altro_giorno' ? esc(a.ora) : '') + '"></label></div>'
        + '<div class="ap-t"><button type="button" class="p ap-si">Proponi a ' + chi + '</button><button type="button" class="ap-no">Torna indietro</button></div><div class="ap-e" role="alert"></div></div>';
      box.querySelectorAll('input').forEach(function (i) { i.oninput = function () { box.querySelector('.ap-e').textContent = ''; }; });
      su('.ap-si', function () {
        var G = box.querySelector('.ap-g').value, O = box.querySelector('.ap-o').value;
        if (!G || !O) { box.querySelector('.ap-e').textContent = !G ? 'Scegli il giorno.' : 'Scegli l\u2019ora.'; box.querySelector(!G ? '.ap-g' : '.ap-o').focus(); return; }
        manda({ a: 'proponi', giorno: G, ora: O.slice(0, 5) });
      });
      su('.ap-no', function () { disegna(box, o); });
    }
    function chiediAnnulla() {
      carta('', 'Vuoi annullare?', 'Avvisiamo noi ' + chi + '.', '<button type="button" class="r ap-si">Sì, annulla</button><button type="button" class="ap-no">Torna indietro</button>');
      su('.ap-si', function () { manda({ a: 'annulla' }); }); su('.ap-no', function () { disegna(box, o); });
    }
    /* i campi e il vuoto della carta non devono aprire la richiesta che sta sotto */
    box.onclick = function (e) { e.stopPropagation(); };
    var due = '<button type="button" class="ap-sp">Sposta</button><button type="button" class="ap-an">Annulla</button>';
    if (v) {
      var Q = grande(giorno(a.giorno)) + ' ' + ora(a.ora);
      if (a.stato === 'proposto') carta('', Q, 'Aspetti la risposta di ' + chi, due);
      else if (a.stato === 'fissato') carta('ok', Q, chi + ' ha detto sì' + (a.dove ? ' \u00b7 ' + esc(a.dove) : ''), due);
      else carta('att', chi + ' non può ' + giorno(a.giorno, true), 'Preferisce ' + giorno(a.vuole.giorno) + ', di ' + esc(a.vuole.quando), '<button type="button" class="p ap-sp">Scegli l\u2019ora</button><button type="button" class="ap-an">Annulla</button>');
      su('.ap-sp', modulo); su('.ap-an', chiediAnnulla);
      return;
    }
    if (o.fermo) { box.innerHTML = ''; return; }
    var prima = !a ? '' : a.stato === 'annullato' ? (a.da === 'cliente' ? chi + ' ha annullato ' : 'Hai annullato ') + giorno(a.giorno)
      : a.stato === 'fissato' ? (o.studio ? 'Appuntamento' : 'Sopralluogo') + ' di ' + giorno(a.giorno) : a.stato === 'proposto' ? chi + ' non ha risposto per ' + giorno(a.giorno) : '';
    box.innerHTML = (prima ? '<div class="s" style="margin-top:14px;font-size:17px;color:#3b4a5c">' + prima + '</div>' : '')
      + '<button type="button" class="ap-apri">' + CAL + (prima ? 'Fissa un altro giorno' : 'Fissa ' + cosa) + '</button>' + (avviso ? '<div class="ap-e" role="alert">' + esc(avviso) + '</div>' : '');
    su('.ap-apri', modulo);
  }
  window.TiAppuntamento = { disegna: disegna, vivo: vivo, calendario: calendario, giorno: giorno, ora: ora };
})();
