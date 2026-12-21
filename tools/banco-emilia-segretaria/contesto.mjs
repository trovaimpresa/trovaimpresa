// Il testo che il browser manda DAVVERO ad ai-cantiere: gira il codice VERO di
// js/gest-fisco*.js (fiContesto e fiManda) con un database finto (profili.mjs) e
// l'orologio fermo al 21 dic 2026. Niente copie a mano dei conti.
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import PROFILI from './profili.mjs';
const JS = n => fs.readFileSync(fileURLToPath(new URL('../../js/' + n, import.meta.url)), 'utf8');
export const OGGI = '2026-12-21';
const FERMO = Date.parse(OGGI + 'T10:00:00+01:00');

function tabelle(p) {
  const tot = p.fatture.map(f => ({ fattura_id: f.id, segno: 1, resto: f._t.totale, ...f._t }));
  return { gest_fisco_profilo: p.profilo ? [p.profilo] : [], gest_azienda: [p.azienda], gest_fatture: p.fatture, gest_fatture_totali: tot,
    gest_clienti: p.clienti, gest_solleciti: p.solleciti, gest_spese: p.spese, gest_carte_movimenti: [], gest_rifornimenti: [], gest_fatture_fornitori: [], nol_fatture: [] };
}
function fintoSb(T, scritture) {
  return { from(nome) {
    if (!(nome in T)) throw new Error('finto: tabella sconosciuta ' + nome);
    let righe = T[nome], uno = false;
    const f = t => { righe = righe.filter(t); return b; };
    const b = { select: () => b, order: () => b, eq: (c, v) => c === 'user_id' ? b : f(r => r[c] === v), in: (c, v) => f(r => v.includes(r[c])),
      is: (c, v) => f(r => (r[c] ?? null) === v), not: (c, o, v) => f(r => (r[c] ?? null) !== v), gte: (c, v) => f(r => !(c in r) || String(r[c]) >= v),
      maybeSingle: () => { uno = true; return b; }, then: (ok, ko) => Promise.resolve({ data: uno ? (righe[0] || null) : righe, error: null }).then(ok, ko) };
    for (const op of ['insert', 'update', 'delete', 'upsert']) b[op] = () => { scritture.push(nome + ' ' + op); return b; };
    return b;
  } };
}
// solo le righe d'aiuto che servono, prese dai file veri
function aiuti() {
  const prendi = (file, re) => { const m = JS(file).match(re); if (!m) throw new Error('non trovo ' + re + ' in ' + file); return m[0]; };
  return [
    prendi('gest-base.js', /const eur=n=>.*?;\n/), prendi('gest-base.js', /const fdate=d=>\{.*?\};\n/), prendi('gest-base.js', /const todayStr=\(\)=>\{[\s\S]*?\};\n/),
    prendi('gest-schede-clienti.js', /function _giorniA\(ds\)\{.*?\}\n/), GD()
  ].join('\n');
  function GD() { for (const n of fs.readdirSync(fileURLToPath(new URL('../../js/', import.meta.url)))) { const m = n.startsWith('gest-') && JS(n).match(/function _giorniDopo\([\s\S]*?\n?\}\n/); if (m) return m[0]; } throw new Error('non trovo _giorniDopo'); }
}
let CODICE = null;
/** domanda → il corpo che parte verso ai-cantiere: {feature, input} */
export async function richiesta(q) {
  const p = PROFILI[q.profilo || 'forf']; if (!p) throw new Error('profilo ' + q.profilo);
  const scritture = []; let partita = null;
  const DV = Date;
  class DataFerma extends DV { constructor(...a) { super(...(a.length ? a : [FERMO])); } static now() { return FERMO; } }
  const ta = { value: q.testo, focus() {} };
  const finestra = { addEventListener() {}, AI: { cantiere: async (feature, input) => { partita = { feature, input }; return 'ok'; } } };
  const amb = { window: finestra, document: { addEventListener() {}, querySelector: () => null }, Date: DataFerma, Intl, console,
    $: s => s === '#fi-in' ? ta : null, sb: fintoSb(tabelle(p), scritture), sbUid: 'u1', ruoloUtente: p.ruolo, toast() {}, esc: String, __storia: [] };
  vm.createContext(amb);
  CODICE = CODICE || [aiuti(), ...['gest-fisco.js', 'gest-fisco-tasse.js', 'gest-fisco-vivere.js', 'gest-fisco-ai.js'].map(JS)].join('\n;\n');
  for (const [d, r] of q.storia || []) { amb.__storia.push({ chi: 'io', testo: d }); amb.__storia.push(r && typeof r === 'object' ? { chi: 'ai', lettera: r } : { chi: 'ai', testo: r }); }
  vm.runInContext(CODICE + '\n;fiDisegna=()=>{}; fiStoria=__storia; globalThis.__manda=fiManda;', amb);
  await amb.__manda();
  if (!partita) throw new Error('fiManda non ha mandato niente');
  if (/Numeri dell'utente: non disponibili/.test(partita.input)) throw new Error('fiContesto ha fallito');
  if (scritture.length) throw new Error('il browser ha scritto: ' + scritture);
  return partita;
}
if (process.argv[1] === fileURLToPath(import.meta.url))
  for (const k of Object.keys(PROFILI)) console.log('######## ' + k + '\n' + (await richiesta({ profilo: k, testo: 'prova domanda' })).input + '\n');
