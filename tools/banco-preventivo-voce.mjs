// Banco del PREVENTIVO A VOCE DAL CANTIERE (19 dic 2026, punto 3 di Emilia).
// Prende i pezzi VERI da js/gest-ai-moduli.js e js/gest-voce.js e li fa
// girare con finti AI, modulo e listino.
//   node tools/banco-preventivo-voce.mjs            → tutto verde
//   SABOTA=tuo   node tools/banco-preventivo-voce.mjs → deve venire ROSSO
//   SABOTA=detto node tools/banco-preventivo-voce.mjs → deve venire ROSSO
//   SABOTA=rotta node tools/banco-preventivo-voce.mjs → deve venire ROSSO
import fs from 'fs';
const SAB = process.env.SABOTA || '';
let mod = fs.readFileSync(new URL('../js/gest-ai-moduli.js', import.meta.url), 'utf8');
let voce = fs.readFileSync(new URL('../js/gest-voce.js', import.meta.url), 'utf8');
function cambia(s, a, b) { if (s.split(a).length !== 2) throw new Error('ancora del sabotaggio non unica: ' + a); return s.replace(a, b); }
if (SAB === 'tuo') mod = cambia(mod, '&&(miei||[]).some(x=>Math.abs((+x.prezzo_unitario)-p)<0.005);', ';');
if (SAB === 'detto') mod = cambia(mod, '&&x.w.some(y=>w.indexOf(y)>=0))) v._fonte="detto";', ')) v._fonte="detto";');
if (SAB === 'rotta') voce = cambia(voce, 'if (t && !tuttiDetti && lavoroDetto(', 'if (false && t && !tuttiDetti && lavoroDetto(');

function pezzo(s, inizio, fine) {
  const i = s.indexOf(inizio); if (i < 0) throw new Error('non trovo ' + inizio);
  const j = s.indexOf(fine, i); if (j < 0) throw new Error('non trovo la fine di ' + inizio);
  return s.slice(i, j);
}
let verdi = 0, rossi = 0;
function ok(c, nome) { if (c) { verdi++; console.log('  ✔', nome); } else { rossi++; console.log('  ✘ ROSSO:', nome); } }

/* ---------------- 1. gestPreventivoDaDettato ---------------- */
const parcella = mod.match(/const PARCELLA_CONTESTO = [\s\S]*?;\n/)[0];
const verifica = pezzo(mod, 'function aiPzVerifica(', 'function aiPzEtichetta(');
const contesto = pezzo(mod, 'function aiPzContesto(', 'function aiPzVerifica(');
const dett = pezzo(mod, 'function aiParole(', '\n  };') + '\n  };';
function fabbrica(ruolo, miei, risposta) {
  const S = { testoAI: null, aperto: 0, riempito: null };
  const window = { AI: { dati: async (f, t) => { S.feature = f; S.testoAI = t; return typeof risposta === 'function' ? risposta() : JSON.parse(JSON.stringify(risposta)); } } };
  const titolo = { value: '', dispatchEvent() {} };
  const env = {
    window, ruoloUtente: ruolo, aiPzMiei: null,
    aiPzCaricaMiei: async () => miei,
    prevForm: async () => { S.aperto++; },
    $: (q) => q === '#pv-tit' ? titolo : null,
    _aiIllumina() {}, Event: class {},
    aiRiempiPreventivo: (d) => { S.riempito = d; },
  };
  const f = new Function(...Object.keys(env), parcella + contesto + verifica + dett + '\nreturn window.gestPreventivoDaDettato;');
  return { fn: f(...Object.values(env)), S, titolo };
}
const MIEI = [{ descrizione: 'Pavimento in gres posato', unita: 'mq', prezzo_unitario: 52 }];
const RISP = { titolo: 'Rifacimento bagno', iva: 10, voci: [
  { descrizione: 'Pavimento in gres posato', unita: 'mq', quantita: 6, prezzo_unitario: 52, fonte: 'tuo' },
  { descrizione: 'Rivestimento', unita: 'mq', quantita: 20, prezzo_unitario: 60, fonte: 'tuo' },     // «tuo» falso
  { descrizione: 'Massetto del bagno', unita: 'mq', quantita: 6, prezzo_unitario: 18 },             // detto, senza «fonte»
  { descrizione: 'Demolizione', unita: 'mq', quantita: 6, prezzo_unitario: 15, fonte: 'detto' },    // «detto» falso
  { descrizione: 'Battiscopa', unita: 'ml', quantita: 10, prezzo_unitario: 18, fonte: 'detto' },    // stesso prezzo, altra voce
] };
console.log('1) gestPreventivoDaDettato');
{
  const { fn, S, titolo } = fabbrica('impresa', MIEI, RISP);
  const r = await fn('preventivo bagno sei metri quadri massetto a diciotto euro', [{ descrizione: 'Massetto', prezzo: 18 }]);
  ok(r === true, 'apre il preventivo');
  ok(S.feature === 'preventivo', 'usa la feature «preventivo» (come Genera con AI)');
  ok(/I PREZZI DELL'IMPRESA[\s\S]*Pavimento in gres posato \| mq \| 52/.test(S.testoAI), 'il suo listino va all\'AI');
  ok(/PREZZI DETTI/.test(S.testoAI), 'i prezzi detti vanno all\'AI');
  ok(/bagno sei metri quadri/.test(S.testoAI), 'quello che ha detto va all\'AI');
  const v = S.riempito.voci;
  ok(v[0]._fonte === 'tuo', 'prezzo del suo listino = «✔ prezzo tuo»');
  ok(v[1]._fonte === 'ges', '«tuo» non nel listino = «del gestionale»');
  ok(v[2]._fonte === 'detto', 'prezzo detto = «✔ prezzo detto da te»');
  ok(v[3]._fonte === 'ges', '«detto» ma non detto = «del gestionale»');
  ok(v[4]._fonte === 'ges', 'stesso prezzo detto ma altra lavorazione = «del gestionale»');
  ok(S.aperto === 1 && titolo.value === 'Rifacimento bagno', 'modulo aperto una volta, col titolo');
}
{
  const { fn, S } = fabbrica('impresa', MIEI, { titolo: 'x', voci: [{ descrizione: 'Pittura', unita: 'mq', quantita: 1, prezzo_unitario: 0 }] });
  await fn('pittura pareti', []);
  ok(S.riempito.voci[0].prezzo_unitario === null, 'prezzo 0 → casella vuota (si vede che manca)');
  ok(/MISURE MANCANTI/.test(S.testoAI), 'con listino: «metti il suo prezzo anche senza misura»');
}
{
  const { fn, S } = fabbrica('impresa', [], RISP);
  await fn('bagno sei metri', []);
  ok(!/I PREZZI DELL'IMPRESA/.test(S.testoAI) && !/PREZZI DETTI/.test(S.testoAI), 'senza listino e senza prezzi detti: niente blocchi vuoti');
  ok(S.riempito.voci.every(x => x._fonte === 'ges'), 'senza listino: tutti «del gestionale»');
}
{
  const { fn, S } = fabbrica('professionista', MIEI, RISP);
  await fn('CILA bagno per Rossi', []);
  ok(/STUDIO TECNICO/.test(S.testoAI) && !/I PREZZI DELL'IMPRESA/.test(S.testoAI), 'studio: parcella, niente listino');
}
{
  const { fn, S } = fabbrica('impresa', MIEI, null);
  ok((await fn('bagno sei metri', [])) === null && S.aperto === 0, 'crediti finiti: null e niente modulo');
}
{
  const { fn, S } = fabbrica('impresa', MIEI, { titolo: 'x', voci: [] });
  ok((await fn('bagno sei metri', [])) === false && S.aperto === 0, 'nessuna voce: false (si apre quello di prima)');
}

/* ---------------- 2. la voce: quando si passa dalla strada nuova ---------------- */
console.log('2) gest-voce.js — apri()');
const normS = voce.match(/function norm\(s\) \{[^\n]*\n/)[0];
const lav = pezzo(voce, 'var VUOTE =', '  var DATA =');
const apri = pezzo(voce, 'async function apri(r, t) {', '  /* ---------------- noleggio');
async function prova(campi, detto, esitoNuovo = true) {
  const S = { nuovo: null, vecchio: null };
  const window = {
    AI: { compilaPreventivoDaChat: (d) => { S.vecchio = d; return true; } },
    gestPreventivoDaDettato: async (t, detti) => { S.nuovo = { t, detti }; return esitoNuovo; },
  };
  const env = { window, lavora: false, etichetta() {}, disegnaPenso() {}, chiudiBolla() {}, disegnaMsg(m) { S.msg = m; },
    aspetta: async () => null, tendina() {}, avvisa() {}, sezioni: () => [], vaiA() {}, PORTE: {}, pulisci: (x) => x };
  const f = new Function(...Object.keys(env), normS + lav + apri + '\nreturn apri;');
  await f(...Object.values(env))({ azione: 'preventivo', campi: campi }, detto);
  return S;
}
{
  const S = await prova({ titolo: 'Rifacimento bagno - Rossi', cliente: 'Rossi', voci: [{ descrizione: 'Massetto', unita: 'm²', quantita: 6 }] }, 'preventivo rifacimento bagno per Rossi massetto sei metri');
  ok(S.nuovo && !S.vecchio, 'lavoro senza prezzi → strada nuova (i suoi prezzi)');
  ok(S.nuovo && /massetto sei metri/.test(S.nuovo.t), 'passa la frase intera detta');
}
{
  const S = await prova({ titolo: 'Bagno - Rossi', cliente: 'Rossi', voci: [{ descrizione: 'Massetto', quantita: 6, prezzo_unitario: 18 }, { descrizione: 'Pavimento', quantita: 6 }] }, 'bagno massetto a diciotto e pavimento');
  ok(S.nuovo && S.nuovo.detti.length === 1 && S.nuovo.detti[0].prezzo === 18 && S.nuovo.detti[0].descrizione === 'Massetto', 'qualche prezzo detto → strada nuova coi prezzi detti');
}
{
  const S = await prova({ titolo: 'Bagno', voci: [{ descrizione: 'Massetto', quantita: 6, prezzo_unitario: 18 }] }, 'massetto sei metri a diciotto');
  ok(!S.nuovo && S.vecchio, 'tutti i prezzi detti → come prima (niente credito in piu\')');
}
{
  const S = await prova({ titolo: 'Preventivo - Mario Rossi', cliente: 'Mario Rossi', voci: [] }, 'fammi un preventivo per Mario Rossi');
  ok(!S.nuovo && S.vecchio, 'nessun lavoro detto → preventivo vuoto come prima');
}
{
  const S = await prova({ titolo: 'Rifacimento bagno - Rossi', cliente: 'Rossi', voci: [] }, 'preventivo rifacimento bagno sei metri per Rossi');
  ok(S.nuovo && !S.vecchio, 'lavoro solo nel titolo → strada nuova');
}
{
  const S = await prova({ titolo: 'Rifacimento bagno', voci: [{ descrizione: 'Massetto' }] }, 'bagno massetto', false);
  ok(S.nuovo && S.vecchio, 'se la strada nuova non riesce → si apre quello di prima');
}

console.log(rossi ? `\n✘ ${rossi} ROSSE, ${verdi} verdi` : `\n✔ BANCO OK: ${verdi} verdi`);
process.exit(rossi ? 1 : 0);
