// tools/banco-voto-impresa.mjs — 12 dic 2026
// Prova lo strumento «Che voto ha la tua impresa?» SENZA rete:
//  A) la lettura della pagina (analizza) e il filtro degli indirizzi (edge function)
//  B) il conto del voto (calcolaVoto in js/voto-impresa.js)
// Uso: node tools/banco-voto-impresa.mjs
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';
const R = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const req = createRequire(import.meta.url);
// la funzione edge e' un modulo ES con estensione .js: se ne fa una copia .mjs per Node
import fs from 'fs'; import os from 'os'; import url from 'url';
const copia = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'voto-')), 'voto-impresa.mjs');
fs.copyFileSync(path.join(R, 'netlify/edge-functions/voto-impresa.js'), copia);
const { analizza, pulisciUrl, hostBuono } = await import(url.pathToFileURL(copia).href);
const { calcolaVoto } = req(path.join(R, 'js/voto-impresa.js'));

let ok = 0, ko = 0;
const prova = (n, c) => { if (c) { ok++; console.log('  ✓ ' + n); } else { ko++; console.log('  ✗ ' + n); } };

console.log('A) indirizzi');
prova('www.pippo.it diventa https://www.pippo.it/', pulisciUrl('www.pippo.it')?.href === 'https://www.pippo.it/');
prova('http:// resta http', pulisciUrl('http://pippo.it')?.protocol === 'http:');
prova('niente localhost', pulisciUrl('localhost') === null && pulisciUrl('http://localhost:8080') === null);
prova('niente numeri IP', pulisciUrl('http://127.0.0.1') === null && pulisciUrl('169.254.169.254') === null);
prova('niente indirizzi interni', !hostBuono('server.internal') && !hostBuono('nas.local'));
prova('niente file:// o javascript:', pulisciUrl('file:///etc/passwd') === null && pulisciUrl('javascript:alert(1)') === null);
prova('vuoto = no', pulisciUrl('') === null && pulisciUrl('   ') === null);

console.log('A) lettura pagina');
const BUONO = `<!doctype html><html><head><title>Rossi Ristrutturazioni Roma - bagni e cucine</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="Impresa edile a Roma: ristrutturazione bagni, cucine e appartamenti chiavi in mano. Sopralluogo gratuito.">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"HomeAndConstructionBusiness","name":"Rossi","telephone":"+39 333 1234567","address":{"@type":"PostalAddress","streetAddress":"Via Roma 12"}}</script>
</head><body><h1>Rossi Ristrutturazioni</h1><a href="tel:+393331234567">Chiama</a><img src="a.jpg"><img src="b.jpg"></body></html>`;
const b = analizza(BUONO, 'https://www.rossi.it/');
prova('lucchetto sì', b.lucchetto === true);
prova('telefono adatto sì', b.telefonoAdatto === true);
prova('titolo buono', b.titoloBuono === true);
prova('frase per Google sì', b.descrizione === true);
prova('titolo grande sì', b.h1 === true);
prova('dati per Google sì (attività locale)', b.datiStrutturati && b.attivitaLocale);
prova('telefono trovato', b.telefono === true);
prova('indirizzo trovato (dai dati)', b.indirizzo === true);
prova('2 foto contate', b.immagini === 2);

const BRUTTO = `<html><head><title>Home</title></head><body><p>Benvenuti nel nostro sito. Facciamo lavori.</p>
<!-- <a href="tel:123">vecchio</a> --><script>var t="tel:3331234567"</script><p>P.IVA 01285950570</p></body></html>`;
const c = analizza(BRUTTO, 'http://www.brutto.it/');
prova('senza lucchetto', c.lucchetto === false);
prova('senza viewport = si vede male sul telefono', c.telefonoAdatto === false);
prova('titolo «Home» = Google non capisce', c.titoloBuono === false && c.titolo === 'Home');
prova('niente frase, niente h1, niente dati', !c.descrizione && !c.h1 && !c.datiStrutturati);
prova('il tel: nel commento e nello script NON conta, la P.IVA non è un telefono', c.telefono === false);
prova('niente indirizzo', c.indirizzo === false);

const TESTO = `<html><head><title>Bianchi Impianti Elettrici Rieti</title></head><body>
<p>Chiamaci al 0746 123456</p><p>Via della Pace 14, 02100 Rieti</p></body></html>`;
const t = analizza(TESTO, 'https://bianchi.it/');
prova('telefono fisso scritto nel testo', t.telefono === true);
prova('indirizzo scritto con CAP', t.indirizzo === true);

const JS = `<html><head><title>Admin TrovaImpresa — Muratura a Rieti</title></head><body><div id="app"></div><script src="a.js"></script></body></html>`;
prova('sito fatto col JavaScript: titolo grande «non si sa» (null)', analizza(JS, 'https://x.it/').h1 === null);
prova('pagina con testo e senza h1: manca davvero', analizza('<title>Bianchi Impianti Rieti</title><p>' + 'parola '.repeat(80) + '</p>', 'https://x.it/').h1 === false);
console.log('B) conto del voto');
const tutto = { trovato: true, lucchetto: true, telefonoAdatto: true, telefono: true, indirizzo: true, titoloBuono: true, descrizione: true, h1: true, datiStrutturati: true, velocita: { misurata: true, punteggio: 95, secondi: 1.8 } };
const si = { recensioni: true, foto: true, maps: true }, no = { recensioni: false, foto: false, maps: false };
prova('tutto giusto = 10', calcolaVoto(tutto, si).voto === 10);
prova('tutto giusto, velocità non misurata = 10 lo stesso', calcolaVoto(Object.assign({}, tutto, { velocita: { misurata: false } }), si).voto === 10);
prova('senza sito e tre no = 0', calcolaVoto({ trovato: false }, no).voto === 0);
prova('senza sito e tre sì = 3 (mai di più)', calcolaVoto({ trovato: false }, si).voto === 3);
prova('senza sito: in cima a «Da sistemare» c\'è «Non hai un sito»', calcolaVoto({ trovato: false }, si).ko[0].t === 'Non hai un sito');
const lento = calcolaVoto(Object.assign({}, tutto, { velocita: { misurata: true, punteggio: 30, secondi: 6.2 } }), si);
prova('lento = 8,5 e la riga dice 6,2 secondi', lento.voto === 8.5 && lento.ko.some((x) => /6,2 secondi/.test(x.s)));
const medio = calcolaVoto(Object.assign({}, tutto, { velocita: { misurata: true, punteggio: 70, secondi: 3 } }), si);
prova('un po\' lento = metà punti (9,25 → 9,5)', medio.voto === 9.5);
const esempio = calcolaVoto(Object.assign({}, tutto, { indirizzo: false, titoloBuono: false, titolo: 'Home', velocita: { misurata: true, punteggio: 30, secondi: 6 } }), { recensioni: true, foto: false, maps: true });
prova('esempio della foto: 6,5', esempio.voto === 6.5);
prova('il titolo vero finisce nel consiglio', esempio.ko.some((x) => x.s === 'Il titolo dice solo «Home»'));
prova('voti sempre a mezzi punti', [lento, medio, esempio].every((r) => Number.isInteger(r.voto * 2)));
prova('giudizi giusti', calcolaVoto(tutto, si).giudizio === 'Ottimo: ti trovano bene' && calcolaVoto({ trovato: false }, no).giudizio === 'Perdi molti clienti');

prova('«non si sa» non toglie punti: tutto giusto resta 10', calcolaVoto(Object.assign({}, tutto, { h1: null }), si).voto === 10);
console.log(`\n${ok} ok, ${ko} rotti`);
process.exit(ko ? 1 : 0);
