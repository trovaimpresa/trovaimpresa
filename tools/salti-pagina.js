/*
  tools/salti-pagina.js — 17 dic 2026
  «La pagina salta mentre si carica» (Google: Cumulative Layout Shift →0,28←
  sul telefono, deve stare sotto →0,1←). Due colpevoli, misurati con PageSpeed:
    1. il LOGO GRANDE (div.ti-logo-grande) senza misura: il telefono non sa
       quanto è alto finché non lo scarica, poi spinge giù tutta la pagina.
       → gli si scrive width="1240" height="600" (le misure del disegno svg).
       Il CSS (width:70%; height:auto) resta quello: la misura serve solo a
       tenere il posto giusto da subito.
    2. la STRISCIA «Seguici» (js/social-home.js) aggiunta DOPO che la pagina
       si è già vista. → la striscia di sopra si scrive già dentro la pagina,
       fra i segni STRISCIA-SOCIAL, con il suo stile. social-home.js la trova
       e non la rimette (quella in fondo la aggiunge lui come prima).
  Si può rifare quante volte si vuole.
  Uso:  node tools/salti-pagina.js            (sistema tutte le pagine)
        node tools/salti-pagina.js --togli    (toglie la striscia scritta)
  Se cambi la striscia in js/social-home.js, cambiala anche qui (STRISCIA).
*/
const fs = require('fs');
const path = require('path');

const FB = 'https://www.facebook.com/profile.php?id=61575390415610';
const IG = 'https://www.instagram.com/trovaimpresa/';
const ICO_FB = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#1877f2"/><path fill="#fff" d="M16.67 15.47l.53-3.47h-3.33V9.75c0-.95.47-1.88 1.96-1.88h1.51V4.92s-1.37-.23-2.68-.23c-2.74 0-4.53 1.66-4.53 4.67V12H6.07v3.47h3.06V24h3.74v-8.53z"/></svg>';
const ICO_IG = '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="soc-igg-su" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#f09433"/><stop offset=".3" stop-color="#e6683c"/><stop offset=".55" stop-color="#dc2743"/><stop offset=".78" stop-color="#cc2366"/><stop offset="1" stop-color="#bc1888"/></linearGradient></defs><rect width="24" height="24" rx="6.5" fill="url(#soc-igg-su)"/><g fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"><rect x="5.2" y="5.2" width="13.6" height="13.6" rx="4"/><circle cx="12" cy="12" r="3.2"/></g><circle cx="16.4" cy="7.6" r="1" fill="#fff"/></svg>';
const STILE = '.soc-giu{border-top:1px solid #e5e9ef;border-bottom:0}.soc-sotto{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px 16px;padding:8px 12px;background:#fff;border-bottom:1px solid #e5e9ef}' +
  '.soc-sotto span.soc-t{font-size:18px;font-weight:700;color:#0a2a4d;text-align:center;line-height:1.3}' +
  '.soc-sotto a{display:block;width:38px;height:38px;line-height:0}' +
  '.soc-sotto a:hover{transform:scale(1.1)}' +
  '.soc-sotto svg{width:38px;height:38px;display:block}';
const STRISCIA = '<!-- STRISCIA-SOCIAL inizio -->\n<style id="soc-stile">' + STILE + '</style>' +
  '<div class="soc-sotto soc-su"><span class="soc-t">Seguici: lì pubblichiamo i tuoi lavori e la tua attività</span>' +
  '<a href="' + FB + '" target="_blank" rel="noopener" aria-label="Facebook di TrovaImpresa" title="Facebook">' + ICO_FB + '</a>' +
  '<a href="' + IG + '" target="_blank" rel="noopener" aria-label="Instagram di TrovaImpresa" title="Instagram">' + ICO_IG + '</a></div>\n' +
  '<!-- STRISCIA-SOCIAL fine -->';
const RE = /\n?<!-- STRISCIA-SOCIAL inizio -->[\s\S]*?<!-- STRISCIA-SOCIAL fine -->/g;

function togli(html) { return html.replace(RE, ''); }

function logo(html) {
  return html.replace(/(<div class="ti-logo-grande"[^>]*>\s*<a[^>]*>\s*)<img src="\/img\/trovaimpresa-logo\.svg" alt="TrovaImpresa">/g,
    '$1<img src="/img/trovaimpresa-logo.svg" alt="TrovaImpresa" width="1240" height="600">');
}

/* Dove la mette social-home.js: subito dopo nav.navbar, se no dopo la <nav>
   figlia del body. Qui: la prima <nav class="navbar">, se no la prima <nav>
   (senza classe o con solo lo stile) che sta prima del <main>/contenuto.
   Pagine con altre forme: si lasciano a social-home.js come prima. */
function striscia(html) {
  html = togli(html);
  if (!/\/js\/social-home\.js/.test(html)) return html;
  const corpo = html.search(/<body[\s>]/);
  if (corpo < 0) return html;
  let m = /<nav class="navbar"[^>]*>/.exec(html.slice(corpo));
  if (!m) m = /<nav(?:\s+style="[^"]*")?>/.exec(html.slice(corpo));
  if (!m) return html;
  const inizio = corpo + m.index;
  const prima = html.slice(corpo, inizio);
  if (/<main[\s>]/.test(prima)) return html;
  // la <nav> dentro un <header>: social-home.js la mette dopo il </header>
  const dentroHeader = (prima.match(/<header[\s>]/g) || []).length > (prima.match(/<\/header>/g) || []).length;
  const chiude = dentroHeader ? '</header>' : '</nav>';
  const fine = html.indexOf(chiude, inizio);
  if (fine < 0) return html;
  const dopo = fine + chiude.length;
  return html.slice(0, dopo) + '\n' + STRISCIA + html.slice(dopo);
}

function metti(html) { return striscia(logo(html)); }

module.exports = { metti, togli, logo, striscia, STRISCIA };

if (require.main === module) {
  const radice = path.join(__dirname, '..');
  const via = process.argv.includes('--togli');
  let n = 0, conStriscia = 0;
  for (const f of fs.readdirSync(radice).filter(f => f.endsWith('.html'))) {
    const p = path.join(radice, f);
    const a = fs.readFileSync(p, 'utf8');
    const b = via ? togli(a) : metti(a);
    if (b.includes('STRISCIA-SOCIAL inizio')) conStriscia++;
    if (b !== a) { fs.writeFileSync(p, b, 'utf8'); n++; }
  }
  console.log((via ? 'tolta da ' : 'sistemate ') + n + ' pagine; striscia scritta in ' + conStriscia);
}
