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
const corpo = (src, nome) => { const i = src.indexOf(nome); const a = src.indexOf('{', i); let n = 0, j = a; do { if (src[j] === '{') n++; else if (src[j] === '}') n--; j++; } while (n); return src.slice(a, j).replace(/window\.(sitoSlug|SITO_PAGINA_MIN|sitoPd|SITO_PD_MAX|sitoPagine)/g, '$1').replace(/\s+/g, ' '); };
prova('sitoSlug: stesso codice nelle due copie', corpo(srcCom, 'window.sitoSlug = function') === corpo(srcFn, 'function sitoSlug('));
prova('sitoPagine: stesso codice nelle due copie', corpo(srcCom, 'window.sitoPagine = function') === corpo(srcFn, 'function sitoPagine('));
prova('sitoPd: stesso codice nelle due copie', corpo(srcCom, 'window.sitoPd = function') === corpo(srcFn, 'function sitoPd('));
prova('sitoPrimaDopo: stesso codice nelle due copie', corpo(srcCom, 'window.sitoPrimaDopo = function') === corpo(srcFn, 'function sitoPrimaDopo('));
prova('sitoZone: stesso codice nelle due copie', corpo(srcCom, 'window.sitoZone = function') === corpo(srcFn, 'function sitoZone('));
prova('stessi limiti del prima/dopo', JSON.stringify(vm.runInNewContext('(' + srcFn.match(/const SITO_PD_MAX = (\{[^}]*\});/)[1] + ')')) === JSON.stringify(win.SITO_PD_MAX));
prova('stessa soglia di lettere', new RegExp('SITO_PAGINA_MIN = ' + win.SITO_PAGINA_MIN + ';').test(srcFn));
prova('slug: «Edilizia / Muratura» → edilizia-muratura', win.sitoSlug('Edilizia / Muratura') === 'edilizia-muratura');
prova('slug: accenti e &', win.sitoSlug('Più città & Tetti') === 'piu-citta-e-tetti');
const lungo = 'Rifacciamo il bagno completo in circa dieci giorni, con tubi e scarichi nuovi.';
prova('sitoPagine: sotto 60 lettere niente pagina', win.sitoPagine({ piano: 'star', lavori: ['Bagni'], pagine: { Bagni: { t: 'corto' } } }).length === 0);
prova('sitoPagine: il Base non ha pagine', win.sitoPagine({ piano: 'base', lavori: ['Bagni'], pagine: { Bagni: { t: lungo } } }).length === 0);
prova('sitoPagine: lavoro tolto = pagina tolta', win.sitoPagine({ piano: 'star', lavori: ['Cucine'], pagine: { Bagni: { t: lungo } } }).length === 0);
prova('sitoPagine: foto non https scartate', JSON.stringify(win.sitoPagine({ piano: 'star', lavori: ['Bagni'], pagine: { Bagni: { t: lungo, f: ['https://a/b.jpg', 'javascript:x', 'http://c'] } } })[0].f) === '["https://a/b.jpg"]');

// 1b) prima/dopo e zone
const fP = 'https://x.supabase.co/a.jpg', fD = 'https://x.supabase.co/b.jpg';
const PD = { piano: 'star', lavori: ['Bagni', 'Pavimenti'], pagine: {
  Bagni: { t: lungo, pd: [ { p: fP, d: fD, z: 'Cittaducale', e: 'rotto', a: 'rifatto' }, { p: fP, d: fD, z: 'Rieti' },
    { p: fP, d: '', z: 'Contigliano' }, { p: fP, d: fD, z: '' }, { p: 'javascript:x', d: fD, z: 'Poggio' }, { p: fP, d: fD, z: 'cittàducale' } ] },
  Pavimenti: { t: 'corto', pd: [ { p: fP, d: fD, z: 'Antrodoco' } ] } } };
prova('sitoPd: servono tutte e due le foto e la zona', win.sitoPd(PD.pagine.Bagni).length === 3);
prova('sitoPd: foto non https scartate', win.sitoPd({ pd: [{ p: 'http://a', d: fD, z: 'X' }] }).length === 0);
prova('sitoPd: al massimo 6', win.sitoPd({ pd: Array(9).fill({ p: fP, d: fD, z: 'X' }) }).length === 6);
prova('sitoPrimaDopo: anche dei lavori senza pagina', win.sitoPrimaDopo(PD).length === 4 && win.sitoPrimaDopo(PD)[3].lavoro === 'Pavimenti');
prova('sitoPrimaDopo: il Base niente', win.sitoPrimaDopo(Object.assign({}, PD, { piano: 'base' })).length === 0);
const Zs = win.sitoZone(PD, 'Rieti');
prova('sitoZone: niente zona della città dell\'impresa', !Zs.some(z => z.zs === 'rieti'));
prova('sitoZone: «Cittaducale» e «cittàducale» = una zona sola con 2 prima/dopo', Zs.length === 1 && Zs[0].zs === 'cittaducale' && Zs[0].pd.length === 2);
prova('sitoZone: niente zone dei lavori senza pagina', !Zs.some(z => z.slug === 'pavimenti'));

// 2) il server
globalThis.Deno = { env: { get: () => undefined } };
const SITO = { sito: { piano: 'star', indirizzo: 'rossi', dominio: 'rossi.it', stato: 'attivo', frase: 'Frase', lavori: ['Bagni', 'Pavimenti', 'Tetti'],
  pagine: { Bagni: { t: lungo, v: ['Tubi'], f: [], pd: [{ p: 'https://x/a.jpg', d: 'https://x/b.jpg', z: 'Cittaducale', e: 'Piastrelle rotte.', a: 'Bagno nuovo.' }, { p: 'https://x/a.jpg', d: 'https://x/b.jpg', z: 'Rieti' }] },
    Pavimenti: { t: 'troppo corto', pd: [{ p: 'https://x/a.jpg', d: 'https://x/b.jpg', z: 'Antrodoco' }] } } },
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
prova('sitemap: la pagina della zona', h.includes('<loc>https://www.rossi.it/servizi/bagni/cittaducale</loc>'));
prova('sitemap: niente zona della città', !h.includes('servizi/bagni/rieti'));
r = await apri('https://www.rossi.it/servizi/bagni/cittaducale'); h = await r.text();
prova('zona: titolo «Bagni a Cittaducale — Rossi Srl»', h.includes('<title>Bagni a Cittaducale — Rossi Srl</title>'));
prova('zona: canonical sulla zona', h.includes('<link rel="canonical" href="https://www.rossi.it/servizi/bagni/cittaducale">'));
prova('zona: descrizione dal prima/dopo', h.includes('content="Com’era: Piastrelle rotte. Cosa abbiamo fatto: Bagno nuovo."'));
r = await apri('https://www.rossi.it/servizi/bagni/rieti');
prova('zona = città dell\'impresa: 404', r.status === 404);
r = await apri('https://www.rossi.it/servizi/bagni/poggio');
prova('zona senza prima/dopo: 404', r.status === 404);
r = await apri('https://www.rossi.it/servizi/pavimenti/antrodoco');
prova('zona di un lavoro senza pagina: 404', r.status === 404);
r = await apri('https://trovaimpresa.com/sito/rossi/servizi/bagni/cittaducale', ctxSito); h = await r.text();
prova('/sito/nome/servizi/bagni/cittaducale: titolo scritto', h.includes('<title>Bagni a Cittaducale — Rossi Srl</title>'));
prova('titoloZona/descrZona: stesso codice in sito.html', corpo(stampo, 'function titoloZona(') === corpo(srcFn, 'function titoloZona(') && corpo(stampo, 'function descrZona(').replace(/var /g, 'const ') === corpo(srcFn, 'function descrZona('));

console.log(`\n${ok} ok, ${ko} rotti`);
process.exit(ko ? 1 : 0);
