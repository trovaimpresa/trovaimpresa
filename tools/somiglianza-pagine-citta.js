/**
 * tools/somiglianza-pagine-citta.js — 20 dic 2026
 * Quanto si somigliano fra loro le pagine città (imprese-<città>.html)?
 *
 * Come conta: prende il testo che si legge (dal titolo H1 al piè di pagina,
 * senza script, stili e tag), mette «X» al posto del nome della città,
 * lo spezza in gruppi di 5 parole di fila. Per ogni coppia di pagine:
 * quanti gruppi della prima stanno anche nella seconda. Il numero finale
 * è la media su tutte le coppie di pagine che stanno su Google (senza noindex).
 *
 * Uso:   node tools/somiglianza-pagine-citta.js            (pagine città)
 *        node tools/somiglianza-pagine-citta.js --mestiere (pagine mestiere+città)
 *        aggiungi --tutte per contare anche le pagine in noindex
 *        aggiungi --contenuto per non contare pubblicità e inviti uguali
 *        aggiungi --pezzi per vedere i blocchi uguali in più pagine
 */
const fs = require('fs');
const path = require('path');
const DIR = path.join(__dirname, '..');
const MESTIERE = process.argv.includes('--mestiere');
const TUTTE = process.argv.includes('--tutte');
const PEZZI = process.argv.includes('--pezzi');
const N = 5;
/* --contenuto: toglie i blocchi pubblicitari e gli inviti uguali per forza
   in tutte le pagine (come fa Google col menu e il piè di pagina): la fascia
   Studio Web, il riquadro «Sei un artigiano…?», gli spazi AdSense. */
const CONTENUTO = process.argv.includes('--contenuto');

function testo(html) {
  let h = html;
  const a = h.indexOf('<h1');
  const f = h.lastIndexOf('<footer');
  if (a > 0) h = h.slice(a, f > a ? f : undefined);
  if (CONTENUTO) h = h
    .replace(/<!-- FASCIA-STUDIO-WEB inizio -->[\s\S]*?<!-- FASCIA-STUDIO-WEB fine -->/g, ' ')
    .replace(/<div class="cta-box">[\s\S]*?<\/div>/g, ' ')
    .replace(/<div class="ti-ads">[\s\S]*?<\/div>/g, ' ');
  return h
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;|’/g, "'")
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ').trim();
}
function nomeCitta(html, file) {
  const m = html.match(/<h1>\s*(?:Imprese Edili e Artigiani a|[^<]*? a)\s*([^<]+?)\s*<\/h1>/);
  return m ? m[1] : file;
}
function gruppi(t, citta) {
  const re = new RegExp(citta.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
  const w = t.replace(re, 'X').toLowerCase().split(/[^a-zàèéìòù0-9x]+/i).filter(Boolean);
  const s = new Set();
  for (let i = 0; i + N <= w.length; i++) s.add(w.slice(i, i + N).join(' '));
  return s;
}

const files = fs.readdirSync(DIR).filter(f => MESTIERE
  ? (/^[a-z-]+-[a-z-]+\.html$/.test(f) && !f.startsWith('imprese-') && fs.readFileSync(path.join(DIR, f), 'utf8').includes('"@type": "BreadcrumbList"') && /\/imprese-[a-z-]+"/.test(fs.readFileSync(path.join(DIR, f), 'utf8')) && fs.readFileSync(path.join(DIR, f), 'utf8').includes('LocalBusiness'))
  : /^imprese-.+\.html$/.test(f));

const pagine = [];
for (const f of files) {
  const html = fs.readFileSync(path.join(DIR, f), 'utf8');
  if (!TUTTE && /<meta name="robots" content="noindex/i.test(html)) continue;
  if (MESTIERE && !/<h1>[^<]* a [^<]+<\/h1>/.test(html)) continue;
  const t = testo(html);
  const cit = nomeCitta(html, f);
  const slugC = cit.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
  pagine.push({ f, m: f.replace('-' + slugC + '.html', ''), s: gruppi(t, cit), car: t.length });
}

let somma = 0, coppie = 0, max = 0, maxC = '';
for (let i = 0; i < pagine.length; i++) {
  for (let j = 0; j < pagine.length; j++) {
    if (i === j) continue;
    /* pagine mestiere: si confronta lo stesso mestiere in citta' diverse
       (muratore-roma con muratore-milano), che e' il caso delle copie */
    if (MESTIERE && pagine[i].m !== pagine[j].m) continue;
    const A = pagine[i].s, B = pagine[j].s;
    if (!A.size) continue;
    let c = 0; for (const g of A) if (B.has(g)) c++;
    const r = c / A.size;
    somma += r; coppie++;
    if (r > max) { max = r; maxC = pagine[i].f + ' ~ ' + pagine[j].f; }
  }
}
const media = coppie ? somma / coppie : 0;
const car = pagine.reduce((a, p) => a + p.car, 0) / (pagine.length || 1);
console.log(`${MESTIERE ? 'Pagine mestiere' : 'Pagine città'} contate: ${pagine.length}${TUTTE ? ' (anche noindex)' : ' (solo su Google)'}${CONTENUTO ? ' — solo il contenuto, senza pubblicità e inviti' : ' — tutto il testo'}`);
console.log(`Testo medio per pagina: ${Math.round(car)} caratteri`);
console.log(`Testo uguale fra due pagine, in media: ${(media * 100).toFixed(1)}%`);
console.log(`La coppia più simile: ${(max * 100).toFixed(1)}%  (${maxC})`);

if (PEZZI) {
  const conta = new Map();
  for (const p of pagine) for (const g of p.s) conta.set(g, (conta.get(g) || 0) + 1);
  const comuni = [...conta].filter(([, n]) => n >= pagine.length * 0.8).length;
  console.log(`Gruppi di ${N} parole presenti in almeno l'80% delle pagine: ${comuni}`);
}
