/*
  tools/fascia-studio-web.js — 17 dic 2026
  La fascia «TrovaImpresa Studio Web» (copia di quella della home, #pub-sito)
  in fondo alle pagine indicizzate: guide «quanto costa», mestiere+città,
  città (imprese-*), pagine del gestionale (sitemap-gestionale.xml).
  Sta fra i segni FASCIA-STUDIO-WEB, subito prima del <footer>.
  Si può rifare quante volte si vuole: toglie la vecchia e rimette la nuova.

  Uso:  node tools/fascia-studio-web.js          (mette/aggiorna in tutte)
        node tools/fascia-studio-web.js --togli  (la toglie da tutte)
  I generatori (genera-mestiere-citta.js, genera-pagine-gestionale.js)
  chiamano metti(html) prima di scrivere la pagina.
  Per cambiare la fascia: si cambia BLOCCO qui sotto e si rifà girare.
*/
const fs = require('fs');
const path = require('path');

const BLOCCO = `<!-- FASCIA-STUDIO-WEB inizio -->
<link rel="stylesheet" href="/css/pubblicita-incrociata.css?v=5">
<style>#pub-sito .pb-ill-s img{display:block;width:100%;height:auto;border-radius:14px;border:6px solid #fff;box-shadow:0 20px 50px rgba(0,0,0,.35)}#pub-sito .pb-logo{display:flex;align-items:center;justify-content:center;width:320px;height:185px;padding:16px 28px;box-sizing:border-box;margin-bottom:18px}#pub-sito .pb-logo img{width:100%;height:100%;object-fit:contain}#pub-sito h2{font-size:34px;line-height:1.14;letter-spacing:-.8px;margin:0 0 12px;padding:0;border:0;color:#fff}#pub-sito p{font-size:18px;line-height:1.5;color:#d6e3f5;margin:0 0 22px;max-width:520px}@media(max-width:860px){#pub-sito h2{font-size:27px}}@media(max-width:600px){#pub-sito{padding-top:10px;padding-bottom:10px}#pub-sito h2{font-size:22px}#pub-sito .pb-logo{width:200px;height:116px;padding:10px 18px}}</style>
<section class="pb pb-forum pb-gest-blu" id="pub-sito"><div class="pb-w pb-in">
  <div class="pb-t">
    <div class="pb-logo"><img src="/img/sito-web/trovaimpresa-sito-web-logo-bianco.svg" alt="TrovaImpresa Studio Web"></div>
    <h2>Il sito della tua impresa. Lo facciamo noi.</h2>
    <p>TrovaImpresa Studio Web col tuo dominio .it e la tua email, una pagina per ogni lavoro, logo, locandina e QR. Online in 48 ore.</p>
    <a class="pb-btn o" href="/sito-web">Scopri TrovaImpresa Studio Web</a> <a class="pb-btn v" href="/sito?s=esempio-star" target="_blank" rel="noopener">Guarda un esempio</a>
  </div>
  <div class="pb-ill pb-ill-g pb-ill-s" aria-hidden="true"><img src="/img/sito-web/esempio-star.webp" width="1600" height="1000" alt="" loading="lazy"></div>
</div></section>
<!-- FASCIA-STUDIO-WEB fine -->`;

const RE = /\n?<!-- FASCIA-STUDIO-WEB inizio -->[\s\S]*?<!-- FASCIA-STUDIO-WEB fine -->\n?/g;

function togli(html) { return html.replace(RE, '\n'); }
function metti(html) {
  html = togli(html);
  const i = html.search(/<footer[\s>]/);
  if (i < 0) return html;
  return html.slice(0, i) + BLOCCO + '\n' + html.slice(i);
}

function pagine(radice) {
  const tutti = new Set(fs.readdirSync(radice).filter(f => f.endsWith('.html')));
  const out = new Set();
  for (const f of tutti) if (/^quanto-costa-.*\.html$/.test(f) || /^imprese-.*\.html$/.test(f)) out.add(f);
  for (const sm of ['sitemap-mestieri.xml', 'sitemap-gestionale.xml']) {
    const p = path.join(radice, sm);
    if (!fs.existsSync(p)) continue;
    for (const m of fs.readFileSync(p, 'utf8').matchAll(/<loc>https:\/\/trovaimpresa\.com\/([^<]+)<\/loc>/g)) {
      const f = m[1].replace(/\.html$/, '') + '.html';
      if (tutti.has(f)) out.add(f);
    }
  }
  return [...out].sort();
}

module.exports = { metti, togli, BLOCCO, pagine };

if (require.main === module) {
  const radice = path.join(__dirname, '..');
  const via = process.argv.includes('--togli');
  let n = 0, senza = [];
  for (const f of pagine(radice)) {
    const p = path.join(radice, f);
    const prima = fs.readFileSync(p, 'utf8');
    if (!/<footer[\s>]/.test(prima)) { senza.push(f); continue; }
    const dopo = via ? togli(prima) : metti(prima);
    if (dopo !== prima) { fs.writeFileSync(p, dopo, 'utf8'); n++; }
  }
  console.log((via ? 'tolta da ' : 'messa/aggiornata in ') + n + ' pagine');
  if (senza.length) console.log('senza <footer> (saltate): ' + senza.join(', '));
}
