// tools/banco-sito-pagine.mjs — 6 dic 2026 sera
// Prova le PAGINE DEI LAVORI del Sito Star (www.rossi.it/servizi/bagni):
//   - sitoSlug/sitoPagine uguali in js/sito-web-comune.js e in sito-host.js
//   - titolo, canonical, 404 e sitemap scritti dal server (sito-host.js)
// Uso:  node tools/banco-sito-pagine.mjs
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import os from 'node:os';
import vm from 'node:vm';

const radice = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const srcFn = fs.readFileSync(path.join(radice, 'netlify/edge-functions/sito-host.js'), 'utf8');
const srcCom = fs.readFileSync(path.join(radice, 'js/sito-web-comune.js'), 'utf8');
const stampo = fs.readFileSync(path.join(radice, 'sito.html'), 'utf8');
const HOME = '<html><head><title>Home TrovaImpresa</title></head></html>';
let ok = 0, ko = 0;
const prova = (nome, cond) => { if (cond) { ok++; console.log('  ✓ ' + nome); } else { ko++; console.log('  ✗ ' + nome); } };

// 1) le due copie fanno la stessa cosa
const win = {}; vm.runInNewContext(srcCom, { window: win });
const corpo = (src, nome) => { const i = src.indexOf(nome); const a = src.indexOf('{', i); let n = 0, j = a; do { if (src[j] === '{') n++; else if (src[j] === '}') n--; j++; } while (n); return src.slice(a, j).replace(/window\.(sitoSlug|SITO_PAGINA_MIN)/g, '$1').replace(/\s+/g, ' '); };
prova('sitoSlug: stesso codice nelle due copie', corpo(srcCom, 'window.sitoSlug = function') === corpo(srcFn, 'function sitoSlug('));
prova('sitoPagine: stesso codice nelle due copie', corpo(srcCom, 'window.sitoPagine = function') === corpo(srcFn, 'function sitoPagine('));
prova('stessa soglia di lettere', new RegExp('SITO_PAGINA_MIN = ' + win.SITO_PAGINA_MIN + ';').test(srcFn));
prova('slug: «Edilizia / Muratura» → edilizia-muratura', win.sitoSlug('Edilizia / Muratura') === 'edilizia-muratura');
prova('slug: accenti e &', win.sitoSlug('Più città & Tetti') === 'piu-citta-e-tetti');
const lungo = 'Rifacciamo il bagno completo in circa dieci giorni, con tubi e scarichi nuovi.';
prova('sitoPagine: sotto 60 lettere niente pagina', win.sitoPagine({ piano: 'star', lavori: ['Bagni'], pagine: { Bagni: { t: 'corto' } } }).length === 0);
prova('sitoPagine: il Base non ha pagine', win.sitoPagine({ piano: 'base', lavori: ['Bagni'], pagine: { Bagni: { t: lungo } } }).length === 0);
prova('sitoPagine: lavoro tolto = pagina tolta', win.sitoPagine({ piano: 'star', lavori: ['Cucine'], pagine: { Bagni: { t: lungo } } }).length === 0);
prova('sitoPagine: foto non https scartate', JSON.stringify(win.sitoPagine({ piano: 'star', lavori: ['Bagni'], pagine: { Bagni: { t: lungo, f: ['https://a/b.jpg', 'javascript:x', 'http://c'] } } })[0].f) === '["https://a/b.jpg"]');

// 2) il server
globalThis.Deno = { env: { get: () => undefined } };
const SITO = { sito: { piano: 'star', indirizzo: 'rossi', dominio: 'rossi.it', stato: 'attivo', frase: 'Frase', lavori: ['Bagni', 'Pavimenti', 'Tetti'],
  pagine: { Bagni: { t: lungo, v: ['Tubi'], f: [] }, Pavimenti: { t: 'troppo corto' } } },
  impresa: { nome: 'Rossi Srl', citta: 'Rieti' }, foto_lavori: [] };
globalThis.fetch = async (_u, o) => {
  const k = JSON.parse(o.body)._indirizzo;
  return new Response(JSON.stringify(k === 'rossi' || k === 'rossi.it' ? SITO : null), { status: 200, headers: { 'content-type': 'application/json' } });
};
const copia = path.join(os.tmpdir(), 'sito-host-pagine-' + Date.now() + '.mjs');
fs.writeFileSync(copia, srcFn);
const { default: fn, config } = await import(url.pathToFileURL(copia).href);
fs.unlinkSync(copia);
const pagina = h => new Response(h, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
const ctx = { next: async () => pagina(HOME), rewrite: async () => pagina(stampo) };
const ctxSito = { next: async () => pagina(stampo), rewrite: async () => pagina(stampo) };
const apri = (u, c = ctx) => fn(new Request(u), c);

prova('il server gira anche su /servizi/*', config.path.includes('/servizi/*'));
let r = await apri('https://www.rossi.it/servizi/bagni'), h = await r.text();
prova('pagina: titolo «Bagni a Rieti — Rossi Srl»', h.includes('<title>Bagni a Rieti — Rossi Srl</title>'));
prova('pagina: canonical sulla pagina', h.includes('<link rel="canonical" href="https://www.rossi.it/servizi/bagni">'));
prova('pagina: descrizione = le righe dell\'impresa', h.includes('<meta name="description" content="' + lungo + '">'));
prova('pagina: og:url sulla pagina', h.includes('og:url" content="https://www.rossi.it/servizi/bagni"'));
prova('pagina: JSON-LD dell\'impresa resta sulla home', h.includes('"@id":"https://www.rossi.it/#impresa"'));
r = await apri('https://www.rossi.it/servizi/pavimenti'); h = await r.text();
prova('pagina con meno di 60 lettere: 404', r.status === 404);
prova('pagina con meno di 60 lettere: noindex, niente canonical', h.includes('noindex') && !h.includes('canonical'));
r = await apri('https://www.rossi.it/servizi/tetti');
prova('lavoro senza righe: 404', r.status === 404);
r = await apri('https://trovaimpresa.com/sito/rossi/servizi/bagni', ctxSito); h = await r.text();
prova('/sito/nome/servizi/bagni: titolo scritto', h.includes('<title>Bagni a Rieti — Rossi Srl</title>'));
r = await apri('https://www.rossi.it/'); h = await r.text();
prova('home dello Star intatta', h.includes('<link rel="canonical" href="https://www.rossi.it/">') && h.includes('<title>Rossi Srl — Bagni a Rieti</title>'));
r = await apri('https://trovaimpresa.com/servizi/bagni'); h = await r.text();
prova('trovaimpresa.com/servizi/...: passa intatta', h === HOME);
r = await apri('https://www.rossi.it/sitemap.xml'); h = await r.text();
prova('sitemap: home + la pagina accesa', h.includes('<loc>https://www.rossi.it/</loc>') && h.includes('<loc>https://www.rossi.it/servizi/bagni</loc>'));
prova('sitemap: niente pagine spente', !h.includes('pavimenti') && !h.includes('tetti'));

console.log(`\n${ok} ok, ${ko} rotti`);
process.exit(ko ? 1 : 0);
