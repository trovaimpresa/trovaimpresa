// tools/banco-sito-meta.mjs — 4 dic 2026
// Prova la funzione sito-host.js (titolo e descrizione dei siti delle imprese)
// SENZA Netlify: finge context, Supabase e la pagina.
// Uso:  node tools/banco-sito-meta.mjs
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const radice = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const fileFn = path.join(radice, 'netlify/edge-functions/sito-host.js');
const stampo = fs.readFileSync(path.join(radice, 'sito.html'), 'utf8');
const HOME = '<html><head><title>Home TrovaImpresa</title></head></html>';

let ok = 0, ko = 0;
const prova = (nome, cond) => { if (cond) { ok++; console.log('  ✓ ' + nome); } else { ko++; console.log('  ✗ ' + nome); } };

// 1) le due copie di titoloDescr devono essere identiche
const pesca = s => (s.match(/function titoloDescr\(D\)\{[\s\S]*?\n\}/) || [''])[0];
const srcFn = fs.readFileSync(fileFn, 'utf8');
prova('titoloDescr uguale in sito-host.js e sito.html', pesca(srcFn) && pesca(srcFn) === pesca(stampo));

// 2) la funzione vera, con Deno e fetch finti
globalThis.Deno = { env: { get: () => undefined } };
const DATI = {
  provacollaudo: { sito: { piano: 'base', indirizzo: 'provacollaudo', stato: 'attivo', frase: 'Sito di prova "del" collaudo', lavori: ['Ristrutturazioni', 'Bagni'] },
                   impresa: { nome: 'Rossi & Figli', citta: 'Rieti', copertina: 'https://x.it/c.jpg' }, foto_lavori: [] },
  'rossi.it':    { sito: { piano: 'star', indirizzo: 'rossi', dominio: 'rossi.it', stato: 'attivo', frase: '', lavori: [] },
                   impresa: { nome: 'Rossi Srl', citta: '' }, foto_lavori: ['https://x.it/f.jpg'] },
  bozza:         { sito: { piano: 'base', indirizzo: 'bozza', stato: 'bozza', lavori: [] }, impresa: { nome: 'B' } }
};
let chiamateSupabase = 0;
globalThis.fetch = async (_u, o) => {
  chiamateSupabase++;
  const k = JSON.parse(o.body)._indirizzo;
  return new Response(JSON.stringify(DATI[k] ?? null), { status: 200, headers: { 'content-type': 'application/json' } });
};
// node non carica .js con export: se ne fa una copia .mjs al volo
const os = await import('node:os');
const copia = path.join(os.tmpdir(), 'sito-host-banco-' + Date.now() + '.mjs');
fs.writeFileSync(copia, srcFn);
const { default: fn } = await import(url.pathToFileURL(copia).href);
fs.unlinkSync(copia);
const pagina = h => new Response(h, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
const ctx = { next: async () => pagina(HOME), rewrite: async () => pagina(stampo) };
const ctxSito = { next: async () => pagina(stampo), rewrite: async () => pagina(stampo) };
const apri = async (indirizzo, c = ctx) => (await fn(new Request(indirizzo), c)).text();

let h = await apri('https://provacollaudo.trovaimpresa.com/');
prova('sottodominio: titolo scritto', h.includes('<title>Rossi &amp; Figli — Ristrutturazioni, Bagni a Rieti</title>'));
prova('sottodominio: descrizione scritta', h.includes('<meta name="description" content="Sito di prova &quot;del&quot; collaudo. Ristrutturazioni, Bagni a Rieti. Chiedi un preventivo.">'));
prova('sottodominio: canonical giusto', h.includes('<link rel="canonical" href="https://provacollaudo.trovaimpresa.com/">'));
prova('sottodominio: foto anteprima', h.includes('og:image" content="https://x.it/c.jpg"'));
prova('una sola description', (h.match(/name="description"/g) || []).length === 1);

h = await apri('https://www.rossi.it/');
prova('Star: titolo', h.includes('<title>Rossi Srl</title>'));
prova('Star: canonical sul dominio con www', h.includes('href="https://www.rossi.it/"'));
prova('Star: foto dai lavori', h.includes('og:image" content="https://x.it/f.jpg"'));

h = await apri('https://trovaimpresa.com/sito/provacollaudo', ctxSito);
prova('/sito/nome: titolo scritto', h.includes('<title>Rossi &amp; Figli — Ristrutturazioni, Bagni a Rieti</title>'));

h = await apri('https://bozza.trovaimpresa.com/');
prova('bozza: stampo intatto', h.includes('<title>Sito</title>') && !h.includes('canonical'));
h = await apri('https://nessuno.trovaimpresa.com/');
prova('sito inesistente: stampo intatto', h.includes('<title>Sito</title>'));

const prima = chiamateSupabase;
for (const u of ['https://trovaimpresa.com/', 'https://www.trovaimpresa.com/', 'https://trovaimpresa.it/', 'https://trovaimpresa.netlify.app/']) {
  h = await apri(u);
  prova('home intatta su ' + new URL(u).hostname, h === HOME);
}
prova('la home non chiama Supabase', chiamateSupabase === prima);

globalThis.fetch = async () => { throw new Error('Supabase giu'); };
h = await apri('https://provacollaudo.trovaimpresa.com/');
prova('Supabase giu: stampo esce com e', h.includes('<title>Sito</title>'));

console.log(`\n${ok} ok, ${ko} rotti`);
process.exit(ko ? 1 : 0);
