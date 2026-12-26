/* js/admin-clienti.js — 26 dic 2026 (chiesto da Alex)
   Pannello admin, voce «Clienti»: tre linguette. «Registrati» (chi ha il pannello), «Da invitare»
   (riceve gli avvisi, email confermata, non ha il pannello) e «Avvisi» (l'elenco di prima, resta in admin.html).
   I dati arrivano da netlify/functions/admin-clienti.js. L'invito parte solo premendo il pulsante, una volta per email. */
(function () {
  'use strict';
  var D = { registrati: [], invitare: [], max: 40 }, vista = 'registrati', errore = '', manda = false;
  var $ = function (id) { return document.getElementById(id); };

  async function chiama(corpo) {
    var r = await fetch('/.netlify/functions/admin-clienti', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({ u: adminU, p: adminP }, corpo)) });
    var j = await r.json().catch(function () { return {}; });
    if (!r.ok || !j.ok) throw new Error(j.error || 'operazione non riuscita');
    return j;
  }
  function quando(v) {
    if (!v) return 'mai';
    var g = Math.round((new Date(new Date().toDateString()) - new Date(new Date(v).toDateString())) / 86400000);
    return g <= 0 ? 'oggi' : g === 1 ? 'ieri' : fmtDataLav(v);
  }
  /* 26 dic 2026 — l'account da cliente di Alex (clienti.del_fondatore): si vede con «Sei tu», non si conta */
  var veri = function () { return D.registrati.filter(function (r) { return !r.tu; }); };
  window.clientiSeiTu = function (email) { return D.registrati.some(function (r) { return r.tu && r.email === String(email || '').toLowerCase().trim(); }); };
  var daMandare = function () { return D.invitare.filter(function (r) { return !r.invitato; }); };

  window.clientiRegistratiEmail = function () { return D.registrati.map(function (r) { return { email: r.email, creato_il: r.creato }; }); };

  window.caricaClientiAdmin = async function () {
    try { D = await chiama({ a: 'lista' }); errore = ''; } catch (e) { errore = e.message; }
    disegna();
  };
  window.clientiVista = function (v) { vista = v; $('cli-search').value = ''; disegna(); };
  window.clientiCerca = function () { disegna(); };

  function disegna() {
    if (!$('cli-numeri')) return;
    var avvisi = vista === 'avvisi';
    document.querySelectorAll('#cli-ling button').forEach(function (b) { b.classList.toggle('on', b.dataset.cli === vista); });
    $('cli-vista').hidden = avvisi; $('cli-avvisi').hidden = !avvisi;
    var no = errore ? '–' : null, tot = veri().length, dim = daMandare().length;
    $('cli-n-reg').textContent = no || tot;
    $('cli-n-inv').textContent = no || dim;
    var gg = function (n) { var da = new Date(new Date().toDateString()) - n * 86400000; return veri().filter(function (r) { return new Date(r.creato) >= da; }).length; };
    var carta = function (e, v) { return '<div class="u-num"><div class="v">' + v + '</div><div class="e">' + e + '</div></div>'; };
    $('cli-numeri').innerHTML = carta('Registrati', no || tot) + carta('Oggi', no || gg(0)) + carta('Ultimi 7 giorni', no || gg(6)) + carta('Da invitare', no || dim);
    if (avvisi) return;

    var q = $('cli-search').value.toLowerCase().trim(), corpo = $('cli-corpo'), testa = $('cli-testa'), tutti = $('cli-tutti');
    var cerca = function (l, f) { return q ? l.filter(function (r) { return f(r).join(' ').toLowerCase().indexOf(q) > -1; }) : l; };
    tutti.hidden = true;
    if (vista === 'registrati') {
      testa.innerHTML = '<tr><th>Nome</th><th>Email</th><th>Città</th><th>Stato</th><th>In rubrica</th><th>La mia casa</th><th>Ultimo accesso</th><th>Iscritto il</th></tr>';
      var l = cerca(D.registrati, function (r) { return [r.nome, r.email, r.citta]; });
      $('cli-count').textContent = errore ? '–' : q ? l.length + ' su ' + D.registrati.length : tot + (tot === 1 ? ' cliente registrato' : ' clienti registrati');
      if (errore) return vuotoLav(corpo, 8, '⚠️', 'Errore caricamento: ' + esc(errore));
      if (!l.length) return vuotoLav(corpo, 8, '👤', q ? 'Nessun cliente trovato' : 'Ancora nessun cliente registrato');
      corpo.innerHTML = l.map(function (r) {
        return '<tr><td><strong>' + (esc(r.nome) || '–') + '</strong>' + (r.tu ? ' <span class="badge badge-att">Sei tu</span>' : '') + (r.invito ? '<br><small style="color:var(--light)">dall\'invito</small>' : '') + '</td><td>' + esc(r.email) + '</td>' +
          '<td style="white-space:nowrap">📍 ' + (esc(r.citta) || '–') + '</td>' +
          '<td style="white-space:nowrap"><span class="badge ' + (r.confermato ? 'badge-v">✅ Attivo' : 'badge-att">Da confermare') + '</span></td>' +
          '<td style="text-align:center">' + Number(r.rubrica) + '</td><td style="text-align:center">' + (r.casa ? 'Sì' : '–') + '</td>' +
          '<td style="white-space:nowrap">' + quando(r.accesso) + '</td><td style="white-space:nowrap">' + fmtDataLav(r.creato) + '</td></tr>';
      }).join('');
      return;
    }
    testa.innerHTML = '<tr><th>Email</th><th>Città</th><th>Cosa cerca</th><th>Invito</th><th>Azioni</th></tr>';
    var v = cerca(D.invitare, function (r) { return [r.email, r.citta].concat(r.cosa); });
    var inv = D.invitare.length - dim;
    $('cli-count').textContent = errore ? '–' : dim + ' da invitare · ' + inv + (inv === 1 ? ' invitato' : ' invitati');
    if (errore) return vuotoLav(corpo, 5, '⚠️', 'Errore caricamento: ' + esc(errore));
    if (!v.length) return vuotoLav(corpo, 5, '✉️', q ? 'Nessun cliente trovato' : 'Nessuno da invitare');
    tutti.hidden = dim < 2 || !!q; tutti.disabled = manda;
    tutti.textContent = manda ? 'Un attimo…' : '✉️ Invita tutti e ' + dim;
    corpo.innerHTML = v.map(function (r) {
      return '<tr><td><strong>' + esc(r.email) + '</strong></td><td>📍 ' + (esc(r.citta) || '–') + '</td><td>' + r.cosa.map(esc).join('<br>') + '</td>' +
        '<td><span class="badge ' + (r.invitato ? 'badge-v">Mandato ' + quando(r.invitato) : 'badge-att">Non mandato') + '</span></td>' +
        '<td>' + (r.invitato ? '' : '<button type="button" class="action-btn btn-dettagli" data-invita="' + esc(r.email) + '"' + (manda ? ' disabled' : '') + '>✉️ Invita</button>') + '</td></tr>';
    }).join('');
  }

  async function invita(lista) {
    if (manda || !lista.length) return;
    if (!confirm(lista.length === 1 ? 'Mandare l\'invito a ' + lista[0] + '?' : 'Mandare l\'invito a ' + lista.length + ' clienti?')) return;
    manda = true; disegna();
    var falliti = 0, guasto = '';
    try {
      for (var i = 0; i < lista.length; i += D.max) falliti += (await chiama({ a: 'invita', email: lista.slice(i, i + D.max) })).falliti.length;
    } catch (e) { guasto = e.message; }
    manda = false;
    await window.caricaClientiAdmin();
    if (guasto) alert('Errore: ' + guasto);
    else if (falliti) alert(falliti === 1 ? 'Un invito non è partito: riprova fra poco.' : falliti + ' inviti non sono partiti: riprova fra poco.');
  }
  window.clientiInvitaTutti = function () { invita(daMandare().map(function (r) { return r.email; })); };
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-invita]');
    if (b) invita([b.getAttribute('data-invita')]);
  });
})();
