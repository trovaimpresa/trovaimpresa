/* 26 dic 2026 — I MESSAGGI DENTRO LA RICHIESTA (pannelli e gestionale)
   Quello che il cliente aggiunge dopo («e' al secondo piano senza ascensore») stava solo
   in «Messaggi»: chi apriva la richiesta non lo vedeva e rispondeva senza saperlo.
   richiestaMessaggi(client, tab, id, box, nome): riempie `box` e resta nascosto se non c'e' niente.
   ⛔ Il codice della conversazione dal browser non si legge: i messaggi li da' solo la funzione
   richiesta_messaggi del database, che li segna anche letti (sql/2026-12-26-chat-risposta-e-messaggi.sql). */
(function () {
  if (window.richiestaMessaggi) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function quando(d) {
    var x = new Date(d), ora = x.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
    return (x.toDateString() === new Date().toDateString() ? 'oggi' : x.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })) + ' ' + ora;
  }
  window.richiestaMessaggi = async function (client, tab, id, box, nome) {
    if (!box) return;
    box.style.display = 'none'; box.innerHTML = '';
    var l;
    try { var r = await client.rpc('richiesta_messaggi', { _tab: tab, _id: String(id) }); if (r.error) throw r.error; l = r.data || []; }
    catch (e) { console.error('[richiesta-messaggi]', e && e.message); return; }
    if (!l.length || !box.isConnected) return;
    var chi = String(nome || '').trim().split(/\s+/)[0] || 'Il cliente';
    box.innerHTML = '<div style="font-weight:800;font-size:18px;color:#0a2a4d;margin:14px 0 8px">Messaggi</div>' + l.map(function (m) {
      var tu = m.chi === 'impresa';
      return '<div style="background:' + (tu ? '#fff' : '#e8f1ff') + ';border:1px solid ' + (tu ? '#dbe4ee' : '#c3d9f7') + ';border-radius:12px;padding:10px 14px;margin-bottom:8px;color:#0a2a4d;font-size:18px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere">'
        + '<b>' + esc(tu ? 'Tu' : chi) + '</b> <span style="font-size:15px;color:#4a5a6e">' + esc(quando(m.quando)) + '</span>\n' + esc(m.testo) + '</div>';
    }).join('');
    box.style.display = 'block';
    try { if (typeof window.aggiornaBadgeMessaggi === 'function') window.aggiornaBadgeMessaggi(); } catch (e) {}
  };
})();
