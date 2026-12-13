#!/usr/bin/env node
/* =====================================================================
   LA CACHE LUNGA DEI FILE DEL GESTIONALE — 13 dicembre 2026

   PERCHE'
   Fino a oggi Netlify mandava ogni file .js con «max-age=0»: a ogni
   apertura del gestionale il telefono richiedeva al server i ~95 file
   uno per uno («e' cambiato?»). Con la cache lunga il telefono li tiene
   per un anno e non chiede piu' niente.

   IL PERICOLO
   Un file tenuto un anno che nel frattempo cambia resta VECCHIO sul
   telefono. Per questo il nome con cui la pagina lo chiede cambia ogni
   volta che cambia il file: /js/gest-base.js?v=<impronta>, dove
   l'impronta sono i primi 10 caratteri dello SHA-1 del contenuto.
   File cambiato = impronta nuova = il telefono lo scarica di nuovo.

   ⚠️ Le regole di Netlify (_headers) NON sanno leggere il ?v=: valgono
   per il percorso del file e basta. Per questo la cache lunga si da'
   SOLO ai file di questo elenco, e TUTTE le pagine che li chiamano
   vengono riscritte da qui col ?v= giusto (anche quelle che non ce
   l'avevano: pannelli, registrazione, ricarica crediti...).

   CHI LO LANCIA
   - Netlify, a ogni pubblicazione, PRIMA del controllo (netlify.toml):
     se qualcuno ha cambiato un file e si e' scordato di lanciarlo,
     le impronte giuste le mette lui. Il sito online e' sempre giusto.
   - Chi lavora, prima del commit, cosi' il repo e' uguale al sito:
         node tools/versioni-js.js          (aggiorna)
         node tools/versioni-js.js --prova  (dice solo cosa cambierebbe;
                                             esce con 1 se c'e' da fare)

   QUALI FILE
   Quelli che gestionale-app.html carica coi suoi <script src="/js/...">
   piu' i pezzi che arrivano al primo uso (PEZZI in js/gest-comune.js).
   Un file nuovo messo nel gestionale entra da solo, senza toccare qui.
   Fuori apposta: ESCLUSI qui sotto.
   ===================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const RADICE = process.env.VERSIONI_RADICE || path.resolve(__dirname, '..');

/* js/app-invito.js lo caricano ~710 pagine pubbliche: ogni sua modifica
   riscriverebbe 710 file. Resta con la cache corta, come prima. */
const ESCLUSI = new Set(['js/app-invito.js']);

/* Cartelle che Netlify non serve come pagine (o che non sono del sito). */
const FUORI = /^(node_modules|\.git|\.netlify|backup|_to_delete|www|android|ios|tools|netlify|docs|sql|supabase)(\/|$)/;

const UN_ANNO = 'public, max-age=31536000, immutable';

function leggi(rel) { return fs.readFileSync(path.join(RADICE, rel), 'utf8'); }

/* L'impronta non deve dipendere dagli a-capo: la cartella di Alex ha
   CRLF (Windows), il repo e Netlify LF. Stesso file = stessa impronta. */
function impronta(rel) {
  const t = leggi(rel).replace(/\r\n/g, '\n');
  return crypto.createHash('sha1').update(t).digest('hex').slice(0, 10);
}

function elencoFile() {
  const pagina = leggi('gestionale-app.html');
  const nomi = new Set();
  for (const m of pagina.matchAll(/<script\b[^>]*\bsrc="\/(js\/[^"?]+\.js)(?:\?[^"]*)?"/g)) nomi.add(m[1]);
  for (const m of leggi('js/gest-comune.js').matchAll(/\bsrc\s*:\s*"\/(js\/[^"?]+\.js)(?:\?[^"]*)?"/g)) nomi.add(m[1]);
  return [...nomi].filter(n => !ESCLUSI.has(n) && fs.existsSync(path.join(RADICE, n))).sort();
}

function* pagineDelSito(dir = RADICE, rel = '') {
  for (const v of fs.readdirSync(dir, { withFileTypes: true })) {
    const r = rel ? rel + '/' + v.name : v.name;
    if (FUORI.test(r)) continue;
    if (v.isDirectory()) yield* pagineDelSito(path.join(dir, v.name), r);
    else if (/\.(html|js|mjs)$/.test(v.name)) yield r;
  }
}

function esc(s) { return s.replace(/[.*+?^${}()|[\]\\\/-]/g, '\\$&'); }

function costruisciHeaders(elenco) {
  const righe = [
    '# =====================================================================',
    '# FILE SCRITTO DA tools/versioni-js.js — NON TOCCARE A MANO',
    '# Cache di un anno SOLO per i file del gestionale chiamati con ?v=<impronta>.',
    '# Perche\' e come: leggi l\'inizio di tools/versioni-js.js.',
    '# =====================================================================',
    ''
  ];
  for (const n of elenco) righe.push('/' + n, '  Cache-Control: ' + UN_ANNO, '');
  return righe.join('\n');
}

function main() {
  const prova = process.argv.includes('--prova');
  const elenco = elencoFile();
  if (elenco.length < 50) {   // gestionale-app.html illeggibile o cambiato di forma: meglio fermarsi
    console.error('⛔ versioni-js: trovati solo ' + elenco.length + ' file del gestionale. Qualcosa non torna.');
    return 1;
  }
  const reGlobale = new RegExp('(\\bsrc\\s*[=:]\\s*(["\']))\\/(' + elenco.map(esc).join('|') + ')(?:\\?[^"\']*)?(\\2)', 'g');
  /* Riscrive i caricamenti dei file dell'elenco:
     src="/js/x.js"  src:'/js/x.js?v=vecchio'  s.src = "/js/x.js"  →  ?v=<impronta>
     (gruppi: inizio, apice d'apertura, nome, apice di chiusura) */
  /* Un file che nomina SE STESSO (succede nei commenti «come si usa»)
     non si tocca: la sua impronta dipenderebbe da se stessa e non si
     fermerebbe mai. */
  const rifai = (t, imp, chi) => t.replace(reGlobale, (tutto, inizio, _a, nome, apice) => {
    const v = nome !== chi && imp.get(nome); return v ? inizio + '/' + nome + '?v=' + v + apice : tutto;
  });

  const pagine = [...pagineDelSito()];
  const originali = new Map();
  const nuovi = new Map();
  for (const p of pagine) { const t = leggi(p); if (reGlobale.test(t)) originali.set(p, t); reGlobale.lastIndex = 0; }
  for (const [p, t] of originali) nuovi.set(p, t);

  /* Si gira finche' le impronte non cambiano piu': js/gest-comune.js
     contiene le impronte dei pezzi, quindi la sua cambia quando cambia
     un pezzo. Se dopo 10 giri si muove ancora, due file si chiamano a
     vicenda e l'impronta non si puo' fare: ci si ferma. */
  const improntaDi = n => nuovi.has(n)
    ? crypto.createHash('sha1').update(nuovi.get(n).replace(/\r\n/g, '\n')).digest('hex').slice(0, 10)
    : impronta(n);
  let imp = new Map(elenco.map(n => [n, improntaDi(n)]));
  let fermo = false;
  for (let giro = 0; giro < 10; giro++) {
    for (const [p, t] of nuovi) nuovi.set(p, rifai(t, imp, p));
    const dopo = new Map(elenco.map(n => [n, improntaDi(n)]));
    if (elenco.every(n => dopo.get(n) === imp.get(n))) { fermo = true; break; }
    imp = dopo;
  }
  if (!fermo) { console.error('⛔ versioni-js: le impronte non si fermano (due file si caricano a vicenda?).'); return 1; }

  const cambiati = [...nuovi].filter(([p, t]) => t !== originali.get(p)).map(([p]) => p);
  const headers = costruisciHeaders(elenco);
  const headersVecchio = fs.existsSync(path.join(RADICE, '_headers')) ? leggi('_headers').replace(/\r\n/g, '\n') : '';
  const headersCambia = headersVecchio !== headers;

  if (prova) {
    console.log('versioni-js: ' + elenco.length + ' file con cache lunga; da riscrivere: ' + cambiati.length + (headersCambia ? ' + _headers' : ''));
    cambiati.forEach(p => console.log('  · ' + p));
    return (cambiati.length || headersCambia) ? 1 : 0;
  }
  for (const p of cambiati) fs.writeFileSync(path.join(RADICE, p), nuovi.get(p));
  if (headersCambia) fs.writeFileSync(path.join(RADICE, '_headers'), headers);
  console.log('versioni-js: ' + elenco.length + ' file con cache lunga; riscritti ' + cambiati.length + (headersCambia ? ' + _headers' : '') + '.');
  return 0;
}

if (require.main === module) process.exit(main());
module.exports = { elencoFile, impronta, ESCLUSI };
