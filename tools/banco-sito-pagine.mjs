// tools/banco-sito-pagine.mjs — 6 dic 2026 sera (12 dic 2026: REPARTI, la pagina c'e' sempre;
//   PASSO 5 GOOGLE: /servizi/bagni-rieti, 301 dai vecchi indirizzi, JSON-LD Service)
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
const corpo = (src, nome) => { const i = src.indexOf(nome); const a = src.indexOf('{', i); let n = 0, j = a; do { if (src[j] === '{') n++; else if (src[j] === '}') n--; j++; } while (n); return src.slice(a, j).replace(/window\.(sitoSlug|sitoPd|SITO_PD_MAX|sitoPagine|sitoEuro|sitoStrada|sitoZone|sitoCerca)/g, '$1').replace(/\s+/g, ' '); };
prova('sitoSlug: stesso codice nelle due copie', corpo(srcCom, 'window.sitoSlug = function') === corpo(srcFn, 'function sitoSlug('));
prova('sitoPagine: stesso codice nelle due copie', corpo(srcCom, 'window.sitoPagine = function') === corpo(srcFn, 'function sitoPagine('));
prova('sitoPd: stesso codice nelle due copie', corpo(srcCom, 'window.sitoPd = function') === corpo(srcFn, 'function sitoPd('));
prova('sitoPrimaDopo: stesso codice nelle due copie', corpo(srcCom, 'window.sitoPrimaDopo = function') === corpo(srcFn, 'function sitoPrimaDopo('));
prova('sitoZone: stesso codice nelle due copie', corpo(srcCom, 'window.sitoZone = function') === corpo(srcFn, 'function sitoZone('));
prova('stessi limiti del prima/dopo', JSON.stringify(vm.runInNewContext('(' + srcFn.match(/const SITO_PD_MAX = (\{[^}]*\});/)[1] + ')')) === JSON.stringify(win.SITO_PD_MAX));
prova('sitoEuro: stesso codice nelle due copie', corpo(srcCom, 'window.sitoEuro = function') === corpo(srcFn, 'function sitoEuro('));
prova('descrPagina: stesso codice in sito.html', corpo(stampo, 'function descrPagina(') === corpo(srcFn, 'function descrPagina('));
prova('titoloPagina: stesso codice in sito.html', corpo(stampo, 'function titoloPagina(').replace(/var /g, 'const ') === corpo(srcFn, 'function titoloPagina('));
prova('sitoStrada: stesso codice nelle due copie', corpo(srcCom, 'window.sitoStrada = function') === corpo(srcFn, 'function sitoStrada('));
prova('sitoCerca: stesso codice nelle due copie', corpo(srcCom, 'window.sitoCerca = function') === corpo(srcFn, 'function sitoCerca('));
prova('sito.html: i link dei reparti e delle zone usano sitoStrada', /function linkPagina\(slug\) \{ return radice\(\) \+ '\/servizi\/' \+ window\.sitoStrada\(slug, CITTA_LINK\); \}/.test(stampo) && /function linkZona\(slug, zs\) \{ return radice\(\) \+ '\/servizi\/' \+ window\.sitoStrada\(slug, zs\); \}/.test(stampo) && /CITTA_LINK = i\.citta \|\| '';/.test(stampo));
prova('sitoStrada: bagni + Rieti → bagni-rieti', win.sitoStrada('bagni', 'Rieti') === 'bagni-rieti');
prova('sitoStrada: citta\' con accenti e spazi → «bagni-sant-elia-fiumerapido»', win.sitoStrada('bagni', 'Sant’Elia Fiumerapido') === 'bagni-sant-elia-fiumerapido');
prova('sitoStrada: niente citta\' = solo il reparto', win.sitoStrada('bagni', '') === 'bagni');
prova('sitoStrada: la citta\' gia\' nel nome non si ripete', win.sitoStrada('bagni-rieti', 'Rieti') === 'bagni-rieti' && win.sitoStrada('rieti', 'Rieti') === 'rieti');
prova('la regola dei 60 lettere non c\'e\' piu\'', !/SITO_PAGINA_MIN/.test(srcCom + srcFn + stampo));
prova('sitoEuro: 3500 → «3.500 €», 1250000 → «1.250.000 €»', win.sitoEuro(3500) === '3.500 €' && win.sitoEuro(1250000) === '1.250.000 €' && win.sitoEuro(900) === '900 €');
prova('slug: «Edilizia / Muratura» → edilizia-muratura', win.sitoSlug('Edilizia / Muratura') === 'edilizia-muratura');
prova('slug: accenti e &', win.sitoSlug('Più città & Tetti') === 'piu-citta-e-tetti');
const lungo = 'Rifacciamo il bagno completo in circa dieci giorni, con tubi e scarichi nuovi.';
const vuoto = win.sitoPagine({ piano: 'star', lavori: ['Bagni', 'Tetti'], pagine: {} });
prova('sitoPagine: la pagina c\'e\' SEMPRE, anche senza niente', vuoto.length === 2 && vuoto[1].slug === 'tetti');
prova('sitoPagine: reparto vuoto = non su Google (g false)', vuoto[0].g === false);
const mk = x => win.sitoPagine({ piano: 'star', lavori: ['Bagni'], pagine: { Bagni: x } })[0];
prova('sitoPagine: g con una foto, il prezzo, due righe o un prima/dopo', mk({ f: ['https://a/b.jpg'] }).g && mk({ prezzo: 3500 }).g && mk({ t: 'corto' }).g && mk({ pd: [{ p: 'https://a', d: 'https://b' }] }).g);
prova('sitoPagine: giorni da soli NON bastano per Google', mk({ giorni: 10 }).g === false);
prova('sitoPagine: prezzo, giorni e recensione letti', mk({ prezzo: 3500, giorni: 10, r: 7 }).prezzo === 3500 && mk({ giorni: 10 }).giorni === 10 && mk({ r: 7 }).r === 7);
prova('sitoPagine: prezzo/giorni fuori misura = niente', mk({ prezzo: -5 }).prezzo === 0 && mk({ prezzo: 99999999 }).prezzo === 0 && mk({ giorni: 0 }).giorni === 0 && mk({ giorni: 1000 }).giorni === 0 && mk({ prezzo: '3500' }).prezzo === 3500);
prova('sitoPagine: recensione non numero = niente', mk({ r: '7' }).r === 0);
prova('sitoPagine: stesso reparto due volte = una pagina', win.sitoPagine({ piano: 'star', lavori: ['Bagni', 'bagni'] }).length === 1);
prova('sitoPagine: il Base non ha pagine', win.sitoPagine({ piano: 'base', lavori: ['Bagni'], pagine: { Bagni: { t: lungo } } }).length === 0);
prova('sitoPagine: reparto tolto = pagina tolta', !win.sitoPagine({ piano: 'star', lavori: ['Cucine'], pagine: { Bagni: { t: lungo } } }).some(x => x.slug === 'bagni'));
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
const Zb = Zs.filter(z => z.slug === 'bagni');
prova('sitoZone: «Cittaducale» e «cittàducale» = una zona sola con 2 prima/dopo', Zb.length === 1 && Zb[0].zs === 'cittaducale' && Zb[0].pd.length === 2);
prova('sitoZone: anche i reparti con poche righe hanno le zone (la pagina c\'e\' sempre)', Zs.some(z => z.slug === 'pavimenti' && z.zs === 'antrodoco'));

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
const ld = h => [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
const servizio = h => ld(h).find(o => o['@type'] === 'Service');

prova('il server gira anche su /servizi/*', config.path.includes('/servizi/*'));
let r = await apri('https://www.rossi.it/servizi/bagni-rieti'), h = await r.text();
prova('pagina: titolo «Bagni a Rieti — Rossi Srl»', h.includes('<title>Bagni a Rieti — Rossi Srl</title>'));
prova('pagina: canonical sulla pagina', h.includes('<link rel="canonical" href="https://www.rossi.it/servizi/bagni-rieti">'));
prova('pagina: descrizione = le righe dell\'impresa', h.includes('<meta name="description" content="' + lungo + '">'));
prova('pagina: og:url sulla pagina', h.includes('og:url" content="https://www.rossi.it/servizi/bagni-rieti"'));
prova('pagina: JSON-LD dell\'impresa resta sulla home', h.includes('"@id":"https://www.rossi.it/#impresa"'));
let sv = servizio(h);
prova('pagina: JSON-LD Service col nome del reparto e la zona', sv && sv.name === 'Bagni a Rieti' && sv.serviceType === 'Bagni' && sv.areaServed && sv.areaServed.name === 'Rieti');
prova('pagina: Service legato all\'impresa e alla pagina', sv && sv.provider['@id'] === 'https://www.rossi.it/#impresa' && sv.provider.name === 'Rossi Srl' && sv.url === 'https://www.rossi.it/servizi/bagni-rieti');
prova('pagina: senza prezzo scritto NIENTE offerta', sv && !('offers' in sv));
prova('pagina: Service con la foto «dopo» del prima/dopo', sv && JSON.stringify(sv.image) === '["https://x/b.jpg"]');
r = await apri('https://www.rossi.it/servizi/pavimenti-rieti'); h = await r.text();
prova('reparto con poche righe: la pagina c\'e\' (200)', r.status === 200 && h.includes('<title>Pavimenti a Rieti — Rossi Srl</title>'));
prova('reparto con poche righe: va su Google (niente noindex)', !h.includes('<meta name="robots" content="noindex">'));
r = await apri('https://www.rossi.it/servizi/tetti-rieti'); h = await r.text();
prova('reparto vuoto: la pagina c\'e\' (200)', r.status === 200 && h.includes('<title>Tetti a Rieti — Rossi Srl</title>'));
prova('reparto vuoto: noindex', h.includes('<meta name="robots" content="noindex">'));
prova('reparto vuoto: descrizione coi dati veri', h.includes('<meta name="description" content="Tetti a Rieti. Chiedi un preventivo a Rossi Srl.">'));
prova('reparto vuoto (noindex): niente JSON-LD Service', !servizio(h));
r = await apri('https://www.rossi.it/servizi/scale-rieti');
prova('reparto che non c\'e\': 404', r.status === 404);
r = await apri('https://trovaimpresa.com/sito/rossi/servizi/bagni-rieti', ctxSito); h = await r.text();
prova('/sito/nome/servizi/bagni: titolo scritto', h.includes('<title>Bagni a Rieti — Rossi Srl</title>'));
r = await apri('https://www.rossi.it/'); h = await r.text();
prova('home dello Star intatta', h.includes('<link rel="canonical" href="https://www.rossi.it/">') && h.includes('<title>Rossi Srl — Bagni, Pavimenti a Rieti</title>'));
r = await apri('https://trovaimpresa.com/servizi/bagni'); h = await r.text();
prova('trovaimpresa.com/servizi/...: passa intatta', h === HOME);
r = await apri('https://www.rossi.it/sitemap.xml'); h = await r.text();
prova('sitemap: home + la pagina accesa', h.includes('<loc>https://www.rossi.it/</loc>') && h.includes('<loc>https://www.rossi.it/servizi/bagni-rieti</loc>'));
prova('sitemap: il reparto con qualcosa dentro', h.includes('<loc>https://www.rossi.it/servizi/pavimenti-rieti</loc>'));
prova('sitemap: niente indirizzi vecchi', !/servizi\/bagni</.test(h) && !/servizi\/[a-z-]+\/[a-z-]+</.test(h));
prova('sitemap: niente reparti vuoti', !h.includes('tetti'));
prova('sitemap: la pagina della zona', h.includes('<loc>https://www.rossi.it/servizi/bagni-cittaducale</loc>'));
prova('sitemap: la zona della città non si ripete', (h.match(/servizi\/bagni-rieti</g) || []).length === 1);
r = await apri('https://www.rossi.it/servizi/bagni-cittaducale'); h = await r.text();
prova('zona: titolo «Bagni a Cittaducale — Rossi Srl»', h.includes('<title>Bagni a Cittaducale — Rossi Srl</title>'));
prova('zona: canonical sulla zona', h.includes('<link rel="canonical" href="https://www.rossi.it/servizi/bagni-cittaducale">'));
sv = servizio(h);
prova('zona: JSON-LD Service sulla zona', sv && sv.name === 'Bagni a Cittaducale' && sv.areaServed.name === 'Cittaducale' && sv.url === 'https://www.rossi.it/servizi/bagni-cittaducale');
prova('zona: descrizione dal prima/dopo', h.includes('content="Com’era: Piastrelle rotte. Cosa abbiamo fatto: Bagno nuovo."'));
r = await apri('https://www.rossi.it/servizi/bagni/rieti');
prova('vecchia zona = città dell\'impresa: 404', r.status === 404);
r = await apri('https://www.rossi.it/servizi/bagni/poggio');
prova('vecchia zona senza prima/dopo: 404', r.status === 404);
r = await apri('https://www.rossi.it/servizi/bagni-poggio');
prova('zona nuova senza prima/dopo: 404', r.status === 404);
r = await apri('https://www.rossi.it/servizi/pavimenti-antrodoco');
prova('zona di un reparto con poche righe: c\'e\' (la pagina del reparto c\'e\' sempre)', r.status === 200);
r = await apri('https://trovaimpresa.com/sito/rossi/servizi/bagni-cittaducale', ctxSito); h = await r.text();
prova('/sito/nome/servizi/bagni/cittaducale: titolo scritto', h.includes('<title>Bagni a Cittaducale — Rossi Srl</title>'));
prova('titoloZona/descrZona: stesso codice in sito.html', corpo(stampo, 'function titoloZona(') === corpo(srcFn, 'function titoloZona(') && corpo(stampo, 'function descrZona(').replace(/var /g, 'const ') === corpo(srcFn, 'function descrZona('));

// 301 dai vecchi indirizzi
r = await apri('https://www.rossi.it/servizi/bagni?utm=x');
prova('301: /servizi/bagni → /servizi/bagni-rieti (con la coda)', r.status === 301 && r.headers.get('location') === 'https://www.rossi.it/servizi/bagni-rieti?utm=x');
r = await apri('https://www.rossi.it/servizi/bagni/cittaducale');
prova('301: /servizi/bagni/cittaducale → /servizi/bagni-cittaducale', r.status === 301 && r.headers.get('location') === 'https://www.rossi.it/servizi/bagni-cittaducale');
r = await apri('https://www.rossi.it/servizi/bagni/');
prova('301: anche con la barra in fondo', r.status === 301 && r.headers.get('location') === 'https://www.rossi.it/servizi/bagni-rieti');
r = await apri('https://trovaimpresa.com/sito/rossi/servizi/bagni', ctxSito);
prova('301 anche su /sito/nome', r.status === 301 && r.headers.get('location') === 'https://trovaimpresa.com/sito/rossi/servizi/bagni-rieti');
r = await apri('https://www.rossi.it/servizi/tetti');
prova('301 anche per il reparto vuoto (poi noindex)', r.status === 301 && r.headers.get('location') === 'https://www.rossi.it/servizi/tetti-rieti');
const senzaCitta = SITO.impresa.citta; SITO.impresa.citta = '';
r = await apri('https://www.rossi.it/servizi/bagni'); h = await r.text();
prova('impresa senza città: /servizi/bagni resta (niente giro infinito)', r.status === 200 && h.includes('<link rel="canonical" href="https://www.rossi.it/servizi/bagni">'));
SITO.impresa.citta = senzaCitta;

SITO.sito.pagine.Bagni.prezzo = 6500;
r = await apri('https://www.rossi.it/servizi/bagni-rieti'); h = await r.text(); sv = servizio(h);
prova('prezzo scritto: offerta «da» nel Service', sv && sv.offers && sv.offers.priceCurrency === 'EUR' && sv.offers.priceSpecification.minPrice === 6500 && !('price' in sv.offers));
prova('prezzo scritto: descrizione = righe + «A partire da 6.500 €.»', h.includes('content="' + lungo + ' A partire da 6.500 €."'));
const lunghissimo = 'Bagno '.repeat(60).trim();
SITO.sito.pagine.Bagni.t = lunghissimo;
r = await apri('https://www.rossi.it/servizi/bagni-rieti'); h = await r.text();
const dsc = (h.match(/<meta name="description" content="([^"]*)">/) || [])[1] || '';
prova('righe lunghe: descrizione sotto i 160 e il prezzo resta', dsc.length <= 160 && dsc.endsWith('… A partire da 6.500 €.'));
SITO.sito.pagine.Bagni.t = lungo; delete SITO.sito.pagine.Bagni.prezzo;

SITO.sito.pagine.Tetti = { prezzo: 12000, giorni: 1 };
r = await apri('https://www.rossi.it/servizi/tetti-rieti'); h = await r.text();
prova('reparto col solo prezzo: su Google, descrizione «a partire da 12.000 €, in circa 1 giorno»', !h.includes('<meta name="robots" content="noindex">') && h.includes('content="Tetti a Rieti, a partire da 12.000 €, in circa 1 giorno. Chiedi un preventivo a Rossi Srl."'));
r = await apri('https://www.rossi.it/sitemap.xml'); h = await r.text();
prova('sitemap: reparto col solo prezzo dentro', h.includes('servizi/tetti-rieti'));

console.log(`\n${ok} ok, ${ko} rotti`);
process.exit(ko ? 1 : 0);
