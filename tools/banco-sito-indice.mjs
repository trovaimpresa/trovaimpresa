// tools/banco-sito-indice.mjs — 6 dic 2026
// Prova robots.txt e sitemap dei siti delle imprese (sito-host.js) con Supabase finto.
// Uso:  node tools/banco-sito-indice.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import url from 'node:url';

const radice = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const src = fs.readFileSync(path.join(radice, 'netlify/edge-functions/sito-host.js'), 'utf8');
let ok = 0, ko = 0;
const prova = (n, c) => { if (c) { ok++; console.log('  ✓ ' + n); } else { ko++; console.log('  ✗ ' + n); } };

globalThis.Deno = { env: { get: () => undefined } };
const DATI = {
  rossi:      { sito: { piano: 'base', indirizzo: 'rossi', stato: 'attivo', lavori: [] }, impresa: { nome: 'Rossi' } },
  'rossi.it': { sito: { piano: 'star', indirizzo: 'rossistar', dominio: 'rossi.it', stato: 'attivo', lavori: [] }, impresa: { nome: 'Rossi Srl' } },
  // trappola: se la funzione leggesse i nostri indirizzi, troverebbe un sito acceso
  'trovaimpresa.com':           { sito: { piano: 'base', indirizzo: 'trappola', stato: 'attivo', lavori: [] }, impresa: { nome: 'T' } },
  'trovaimpresa.netlify.app':   { sito: { piano: 'base', indirizzo: 'trappola', stato: 'attivo', lavori: [] }, impresa: { nome: 'T' } },
  bozza:      { sito: { piano: 'base', indirizzo: 'bozza', stato: 'bozza', lavori: [] }, impresa: { nome: 'B' } }
};
const ELENCO = [
  { indirizzo: 'rossi', dominio: null, piano: 'base', aggiornato: '2026-12-06T10:00:00+00:00' },
  { indirizzo: 'rossistar', dominio: 'rossi.it', piano: 'star', aggiornato: '2026-12-05T10:00:00+00:00' },
  { indirizzo: 'x&y', dominio: null, piano: 'base', aggiornato: 'ieri' }
];
let giu = false;
globalThis.fetch = async (u, o) => {
  if (giu) throw new Error('giu');
  const b = JSON.parse(o.body || '{}');
  const corpo = String(u).endsWith('/sito_elenco') ? ELENCO : (DATI[b._indirizzo] ?? null);
  return new Response(JSON.stringify(corpo), { status: 200, headers: { 'content-type': 'application/json' } });
};
const copia = path.join(os.tmpdir(), 'sito-host-indice-' + Date.now() + '.mjs');
fs.writeFileSync(copia, src);
const { default: fn } = await import(url.pathToFileURL(copia).href);
fs.unlinkSync(copia);
const PASSA = 'PASSA-INTATTO';
const ctx = { next: async () => new Response(PASSA, { headers: { 'content-type': 'text/plain' } }), rewrite: async () => new Response('<title>Sito</title>', { headers: { 'content-type': 'text/html' } }) };
const apri = async u => { const r = await fn(new Request(u), ctx); return { r, t: await r.text() }; };

let x = await apri('https://www.rossi.it/robots.txt');
prova('Star robots: Allow e sitemap propria', x.t.includes('Allow: /') && x.t.includes('Sitemap: https://www.rossi.it/sitemap.xml'));
prova('Star robots: anche l elenco unico', x.t.includes('Sitemap: https://trovaimpresa.com/sitemap-siti.xml'));
prova('Star robots: testo semplice', x.r.headers.get('content-type').startsWith('text/plain'));
x = await apri('https://www.rossi.it/sitemap.xml');
prova('Star sitemap: un indirizzo con www', x.t.includes('<loc>https://www.rossi.it/</loc>') && (x.t.match(/<url>/g) || []).length === 1);
prova('Star sitemap: xml', x.r.headers.get('content-type').startsWith('application/xml'));
prova('niente cache lunga sul sito', /max-age=0/.test(x.r.headers.get('cache-control')));

x = await apri('https://trovaimpresa.com/sito-robots/rossi');
prova('Base robots: sitemap sul sottodominio', x.t.includes('Sitemap: https://rossi.trovaimpresa.com/sitemap.xml') && !x.t.includes('sitemap-siti'));
x = await apri('https://trovaimpresa.com/sito-sitemap/rossi');
prova('Base sitemap: sottodominio', x.t.includes('<loc>https://rossi.trovaimpresa.com/</loc>'));

x = await apri('https://trovaimpresa.com/sito-robots/bozza');
prova('bozza: passa intatto', x.t === PASSA);
x = await apri('https://trovaimpresa.com/sito-sitemap/nessuno');
prova('sito inesistente: passa intatto', x.t === PASSA);
x = await apri('https://www.sconosciuto.it/robots.txt');
prova('dominio sconosciuto: passa intatto', x.t === PASSA);

for (const u of ['https://trovaimpresa.com/robots.txt', 'https://trovaimpresa.com/sitemap.xml', 'https://www.trovaimpresa.com/robots.txt', 'https://trovaimpresa.netlify.app/robots.txt']) {
  x = await apri(u);
  prova('nostro intatto: ' + u.replace('https://', ''), x.t === PASSA);
}

x = await apri('https://trovaimpresa.com/sitemap-siti.xml');
prova('elenco: 3 indirizzi', (x.t.match(/<loc>/g) || []).length === 3);
prova('elenco: Base e Star con l indirizzo giusto', x.t.includes('<loc>https://rossi.trovaimpresa.com/</loc>') && x.t.includes('<loc>https://www.rossi.it/</loc>'));
prova('elenco: ultimi in cima (ordine del database)', x.t.indexOf('rossi.trovaimpresa.com') < x.t.indexOf('www.rossi.it'));
prova('elenco: lastmod solo se e una data', x.t.includes('<lastmod>2026-12-06</lastmod>') && !x.t.includes('ieri'));
prova('elenco: simboli scritti sicuri', x.t.includes('x&amp;y') && !x.t.includes('x&y.'));
prova('elenco: cache un\'ora', /max-age=3600/.test(x.r.headers.get('cache-control')));

giu = true;
x = await apri('https://www.rossi.it/robots.txt');
prova('Supabase giu: robots passa intatto', x.t === PASSA);
x = await apri('https://trovaimpresa.com/sitemap-siti.xml');
prova('Supabase giu: elenco dice 503', x.r.status === 503);

console.log(`\n${ok} ok, ${ko} rotti`);
process.exit(ko ? 1 : 0);
