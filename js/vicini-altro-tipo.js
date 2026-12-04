/* vicini-altro-tipo.js — 4 dic 2026
   Ricerca a zero: a Termoli nessuna impresa, ma un artigiano a 26 km (Vasto).
   Prima il cliente vedeva solo «non c'e' nessuno». Adesso, sotto il titolo,
   compaiono gli iscritti dell'ALTRO tipo nel raggio di 100 km
   (cerca-imprese → artigiani, cerca-artigiani → imprese), con le stesse
   schede della pagina. Se non c'e' nessuno nemmeno li', non compare niente.
   Uso: ViciniAltroTipo.monta(idDiv, tipo, mestiere, citta, lat, lng, cardHTML) */
(function () {
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var NOMI = { artigiano: ['artigiano', 'artigiani'], impresa: ['impresa', 'imprese'] };

  async function monta(idDiv, tipo, mestiere, citta, lat, lng, card) {
    var box = document.getElementById(idDiv);
    if (!box || !window.ZonaRicerca || typeof card !== 'function') return;
    if (lat == null || lng == null || typeof supabaseClient === 'undefined') return;
    var lista = [];
    try {
      lista = await ZonaRicerca.vicine(function () {
        var q = supabaseClient.from('imprese_pubbliche').select('*').eq('tipo', tipo);
        if (mestiere && mestiere !== 'tutti') q = q.contains('mestieri', [mestiere]);
        return q;
      }, lat, lng, 100);
    } catch (e) { return; }
    if (!lista.length) return;
    lista = lista.slice(0, 6);
    var n = lista.length, nome = NOMI[tipo] || [tipo, tipo];
    var titolo = (n === 1 ? '1 ' + nome[0] : n + ' ' + nome[1]) + ' vicino a ' + esc(citta);
    box.innerHTML = '<h3 style="font-size:22px;margin:26px 0 14px;text-align:left;color:#0a2a4d">' + titolo + '</h3>'
      + '<div class="results-grid" style="text-align:left">' + lista.map(function (i) { return card(i); }).join('') + '</div>';
  }

  window.ViciniAltroTipo = { monta: monta };
})();
