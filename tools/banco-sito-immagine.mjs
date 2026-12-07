// tools/banco-sito-immagine.mjs — 6 dic 2026
// Banco di netlify/functions/sito-immagine.mjs (icona e anteprima dei siti):
//  1. COLORI e iniziali() sono uguali alle copie del sito (sito-web-comune.js, sito-logo.js)
//  2. l'anteprima PNG esce 1200x630 e l'icona 180x180, con wasm e scritture di /sito-file
//  3. un nome «cattivo» non rompe l'SVG
// Uso:  node tools/banco-sito-immagine.mjs   (scrive le prove in /tmp/banco-sito-immagine)
import fs from 'fs'; import http from 'http'; import path from 'path'; import vm from 'vm';
import { COLORI, iniziali, anteprimaSvg, iconaSvg, inPng, scurisci, coloriDi } from '../netlify/functions/sito-immagine.mjs';

let rossi = 0; const ok = (c, t) => { console.log((c ? '  ok  ' : '  ✗✗  ') + t); if (!c) rossi++; };
const radice = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

// 1. le copie
const win = {}; vm.runInNewContext(fs.readFileSync(radice + '/js/sito-web-comune.js', 'utf8'), { window: win, document: { createElement: () => ({}) } });
const C = win.SITO_COLORI || {};
const C_SCUR = win.sitoScurisci ? win.sitoScurisci('#5fb3e8') : 'manca sitoScurisci';
ok(Object.keys(C).sort().join() === Object.keys(COLORI).sort().join(), 'stessi nomi di colore di SITO_COLORI (' + Object.keys(C).length + ')');
ok(Object.keys(C).every(k => C[k].c1 === COLORI[k][0] && C[k].c2 === COLORI[k][1]), 'stessi codici colore');
const w2 = {}; try { vm.runInNewContext(fs.readFileSync(radice + '/js/sito-logo.js', 'utf8'), { window: w2, document: { createElement: () => ({ getContext: () => null }) } }); } catch (_e) { }
const nomi = ['Rossi Ristrutturazioni', 'Edil Sole Srl', 'di Mario e Figli', 'Àrte & Casa', '', 'X'];
ok(typeof w2.sitoIniziali === 'function' && nomi.every(n => w2.sitoIniziali(n) === iniziali(n)), 'iniziali() uguale a sitoIniziali');

// 2. le immagini, con i file veri di /sito-file serviti in locale
const srv = http.createServer((q, r) => { try { r.end(fs.readFileSync(radice + '/sito-file/' + path.basename(q.url))); } catch (_e) { r.statusCode = 404; r.end(); } });
await new Promise(f => srv.listen(0, f));
const base = 'http://127.0.0.1:' + srv.address().port + '/';
const dim = b => [b.readUInt32BE(16), b.readUInt32BE(20)];
const D = { sito: { colore: 'verde', lavori: ['Impianti elettrici', 'Domotica'] }, impresa: { nome: 'Elettrotecnica Fratelli Di Giovanbattista Srl', citta: 'Civitavecchia' } };
const out = '/tmp/banco-sito-immagine'; fs.mkdirSync(out, { recursive: true });
const a = Buffer.from(await inPng(anteprimaSvg(D), 1200, base)); fs.writeFileSync(out + '/anteprima.png', a);
ok(dim(a).join('x') === '1200x630', 'anteprima 1200x630 (' + Math.round(a.length / 1024) + ' kB)');
const i = Buffer.from(await inPng(iconaSvg(D), 180, base)); fs.writeFileSync(out + '/icona.png', i);
ok(dim(i).join('x') === '180x180', 'icona 180x180');
srv.close();

// 3. nome cattivo
const brutto = { sito: { colore: 'nessuno', lavori: ['<b>'] }, impresa: { nome: 'Rossi </text><script>x</script> & C', citta: '"Roma"' } };
const s = anteprimaSvg(brutto);
ok(!/<script/.test(s) && (s.match(/<text/g) || []).length === (s.match(/<\/text>/g) || []).length, 'nome cattivo: niente tag infilati');
ok(/#0a2a4d/.test(s), 'colore sconosciuto: torna il blu');
// 7 dic 2026: «Il tuo colore» — stessa regola di js/sito-web-comune.js (sitoScurisci)
ok(coloriDi({ colore: 'mio', aspetto: { mio: { c1: '#123456', c2: '#f5c400' } } }).join() === '#123456,#f5c400', 'il tuo colore scuro: resta com\'e\'');
ok(coloriDi({ colore: 'mio', aspetto: { mio: { c1: '#5fb3e8', c2: '#f5c400' } } })[0] !== '#5fb3e8', 'il tuo colore chiaro: si scurisce');
ok(coloriDi({ colore: 'mio', aspetto: {} }).join() === COLORI.blu.join(), 'il tuo colore senza colori: torna il blu');
ok(scurisci('#5fb3e8') === C_SCUR, 'scurisci: stesso risultato del pannello (' + C_SCUR + ')');

console.log(rossi ? `\n${rossi} DIFETTI` : '\nZERO difetti — prove in ' + out);
process.exit(rossi ? 1 : 0);
