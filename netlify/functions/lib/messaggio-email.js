// =====================================================================
// IL TESTO DI UN MESSAGGIO, MESSO IN UN'EMAIL — 30 novembre 2026
//
// Usato da admin-supporto.js (una sola impresa) e da
// messaggio-tutte-background.js (invio unico a tante imprese) quando in
// «Scrivi alle imprese» sono spuntati sia «Messaggio nel pannello» sia
// «Email»: l'email E' il messaggio, con sotto il pulsante per rispondere.
//
// Stesse regole di testoInHtml di invia-annuncio.js: una riga vuota =
// paragrafo nuovo; un paragrafo [PULSANTE testo https://...] diventa il
// pulsante arancione; gli indirizzi diventano link veri.
// =====================================================================
const escH = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function cliccabili(html) {
  return html.replace(/https?:\/\/[^\s<]+/g, function (url) {
    let coda = '';
    const m = url.match(/[.,;:!?)\]]+$/);
    if (m) { coda = m[0]; url = url.slice(0, -coda.length); }
    return '<a href="' + url + '" style="color:#0066ff;text-decoration:underline;word-break:break-all">' + url + '</a>' + coda;
  });
}

function paragrafi(testo) {
  return String(testo || '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean).map(p => {
    const b = p.match(/^\[PULSANTE\s+([^\]]+?)\s+(https:\/\/[^\s\]]+)\]$/);
    if (b) {
      return '<div style="text-align:center;margin:8px 0 22px"><a href="' + escH(b[2]) + '" style="display:inline-block;background:#ff8800;color:#ffffff;'
        + 'font-size:18px;font-weight:800;text-decoration:none;padding:16px 30px;border-radius:12px">' + escH(b[1]) + '</a></div>';
    }
    return '<p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:#12233a">' + cliccabili(escH(p).replace(/\n/g, '<br>')) + '</p>';
  }).join('');
}

// piede: il pulsante per rispondere dal pannello (+ eventuale link per togliersi)
function emailMessaggio(testo, togliti) {
  return '<div style="font-family:system-ui,Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px 18px">'
    + '<div style="text-align:center;padding:0 0 18px"><img src="https://trovaimpresa.com/img/logo-email.png" width="220" alt="TrovaImpresa" style="width:220px;max-width:70%;height:auto;border:0;display:block;margin:0 auto"></div>'
    + '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:26px 24px">'
    + paragrafi(testo)
    + '<div style="text-align:center;margin:22px 0 4px"><a href="https://trovaimpresa.com/login-impresa.html" style="display:inline-block;background:#0066ff;color:#fff;text-decoration:none;font-weight:800;font-size:17px;padding:14px 26px;border-radius:12px">Leggi e rispondi dal tuo pannello</a></div>'
    + '</div>'
    + (togliti ? '<p style="font-size:13px;color:#7a8699;margin-top:20px;text-align:center">Non vuoi più ricevere queste email? <a href="' + togliti + '" style="color:#7a8699">Clicca qui</a>.</p>' : '')
    + '</div>';
}

module.exports = { emailMessaggio, paragrafi, escH };
