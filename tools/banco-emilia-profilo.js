// Banco di «Emilia scrive i testi» in «Crea il tuo profilo» (22 dic 2026).
// Gira il codice VERO di ai-claude.js; finti il database e Anthropic. Uso: node tools/banco-emilia-profilo.js
'use strict';
const Module = require('module'), path = require('path');
process.env.SUPABASE_URL = 'https://finto.supabase.co'; process.env.SUPABASE_SERVICE_KEY = 'finto'; process.env.ANTHROPIC_API_KEY = 'finto';
let righe = [], scritte = [];
const finto = { createClient: () => ({ auth: { getUser: async () => ({ data: { user: { id: 'u' } }, error: null }) }, from: t => {
  const f = [], q = { select: () => q, order: () => q, limit: () => q, gte: () => q, maybeSingle: () => q, eq: (c, v) => (f.push(r => r[c] === v), q), neq: (c, v) => (f.push(r => r[c] !== v), q), is: (c, v) => (f.push(r => (r[c] ?? null) === v), q),
    insert: r => { scritte.push(r); return Promise.resolve({ error: null }); },
    then: (a, b) => Promise.resolve(t === 'imprese' ? { data: { id: 9 } } : { count: righe.filter(r => f.every(x => x(r))).length, error: null }).then(a, b) };
  return q; } }) };
const v = Module._load; Module._load = function (r, ...x) { return r === '@supabase/supabase-js' ? finto : v.call(this, r, ...x); };
let risposte = [], chiamate = [];
global.fetch = async (u, o) => { chiamate.push(JSON.parse(o.body)); return { ok: true, status: 200, json: async () => ({ content: [{ type: 'text', text: risposte.shift() }], usage: { input_tokens: 1000, output_tokens: 700 } }) }; };
const { handler } = require(path.join(__dirname, '../netlify/functions/ai-claude.js'));
const { inventate, taglia } = require(path.join(__dirname, '../netlify/functions/lib/emilia-non-inventa.js'));
async function giro(azione, d, r) { risposte = r; chiamate = []; scritte = []; const x = await handler({ httpMethod: 'POST', headers: { authorization: 'Bearer x' }, body: JSON.stringify({ azione, prompt: typeof d === 'string' ? d : JSON.stringify(d) }) }); return { s: x.statusCode, b: JSON.parse(x.body) }; }
let ko = 0, n = 0; function ok(t, c, e) { n++; if (!c) { ko++; console.log('ROSSO', t, JSON.stringify(e)); } }
(async () => {
  const lav = { campo: 'lavoro', nome: 'Edil Prova', testo: 'bagno rifatto' };
  let r = await giro('profilo-testo', lav, ['Bagno rifatto\nAbbiamo rifatto questo bagno. Ti seguiamo passo dopo passo.']);
  ok('titolo e righe', r.s === 200 && r.b.titolo === 'Bagno rifatto' && /^Abbiamo/.test(r.b.descrizione) && chiamate.length === 1, r);
  ok('costo segnato', Math.abs(scritte[0].costo_usd - 0.00045) < 1e-9 && scritte[0].azione === 'profilo-testo', scritte);
  r = await giro('profilo-testo', lav, ['Bagno\nBagno in gres fatto in 10 giorni.', 'Bagno rifatto\nLo abbiamo rifatto noi.']);
  ok('inventa → seconda prova pulita', r.s === 200 && chiamate.length === 2 && /gres/.test(chiamate[1].messages[0].content) && r.b.descrizione === 'Lo abbiamo rifatto noi.', r);
  ok('le due chiamate si pagano tutte e due', Math.abs(scritte[0].costo_usd - 0.0009) < 1e-9, scritte);
  r = await giro('profilo-testo', lav, ['Bagno\nIn marmo.', 'Bagno\nA soli 3000 euro.']);
  ok('inventa due volte → no', r.s === 422 && chiamate.length === 2, r);
  r = await giro('profilo-testo', Object.assign({}, lav, { testo: 'bagno in gres, 10 giorni' }), ['Bagno in gres\nRifatto in 10 giorni.']);
  ok('se lo ha scritto lei passa', r.s === 200 && chiamate.length === 1, r);
  r = await giro('profilo-testo', Object.assign({}, lav, { chi: 'Usiamo solo marmo', lavori: ['Parquet'], citta: 'Rieti' }), ['Bagno rifatto\nFatto da noi.']);
  ok('per la foto niente dal resto del profilo', !/marmo|Parquet|Rieti/.test(chiamate[0].messages[0].content), chiamate[0].messages);
  r = await giro('profilo-testo', { campo: 'lavoro', testo: ' ' }, []); ok('senza parole niente AI', r.s === 400 && !chiamate.length, r);
  r = await giro('profilo-testo', { campo: 'forum', testo: 'x' }, []); ok('campo di altri', r.s === 400 && !chiamate.length, r);
  r = await giro('profilo-testo', { campo: 'frase', nome: 'E', citta: 'Rieti' }, ['Muri e bagni a Rieti, fatti con cura e con la testa, per chi vuole una casa bella e comoda ogni sera']);
  ok('frase entro 90, parola intera', r.b.risposta.length <= 90 && /[a-zà-ù.]$/.test(r.b.risposta) && !/\bo$/.test(r.b.risposta), r);
  const lungo = 'Facciamo tetti. '.repeat(80); r = await giro('profilo-testo', { campo: 'chi', testo: lungo }, ['Facciamo tetti.']);
  ok('chi siamo lungo arriva intero', chiamate[0].messages[0].content.includes(lungo.trim()), 0);
  // i testi veri usciti dal vivo il 22 dic: questi NON devono piu' passare
  [['rifatto bagno', "Bagno rifatto a regola d'arte\nAbbiamo rifatto il bagno da zero. Ti seguiamo dal progetto alla fine dei lavori."],
   ['Bagno piccolo con vasca', "Bagno con vasca rinnovato\nAbbiamo seguito il lavoro del bagno con vasca, dalle tubature alla posa. Ti aiutiamo con ogni fase dell'impianto idraulico."]].forEach(([f, x]) => ok('dal vivo: ' + f, inventate(x, f, true).length, x));
  [['rifatto bagno', 'Bagno rifatto\nQuesto bagno lo abbiamo rifatto noi. Se ne hai uno da rifare, scrivici.'], ['muro in pietra giardino', 'Muro in pietra in giardino\nIl muro in pietra di questo giardino lo abbiamo fatto noi. Ne vuoi uno così? Scrivici.'],
   ['bagno piccolo con vasca', 'Bagno piccolo con vasca\nUn bagno piccolo in cui abbiamo fatto stare la vasca. Se ne hai uno simile, scrivici.'], ['posa pavimento e tinteggiatura', 'Posa del pavimento e tinteggiatura\nLa posa e la tinteggiatura le abbiamo fatte noi.'],
   ['camera soppalco legno 3 giorni', 'Camera con soppalco in legno\nUn lavoro fatto da noi: camera con soppalco in legno, in 3 giorni.']].forEach(([f, x]) => ok('buono: ' + f, !inventate(x, f, true).length, inventate(x, f, true)));
  // i due tetti non si toccano
  righe = Array.from({ length: 30 }, () => ({ impresa_id: 9, azione: 'profilo-testo' }));
  r = await giro('profilo-testo', lav, ['x']); ok('30 testi → stop', r.s === 429 && !chiamate.length, r);
  r = await giro('sito-testo', { campo: 'frase', nome: 'E' }, ['Ciao']); ok('Studio Web va ancora', r.s === 200 && r.b.risposta === 'Ciao', r);
  righe = Array.from({ length: 30 }, () => ({ impresa_id: 9, azione: 'supporto' }));
  r = await giro('sito-testo', { campo: 'frase', nome: 'E' }, ['Ciao']); ok('tetto di prima uguale', r.s === 429, r);
  r = await giro('profilo-testo', lav, ['Bagno rifatto\nFatto da noi.']); ok('profilo va ancora', r.s === 200, r);
  righe = Array.from({ length: 30 }, () => ({ impresa_id: 9, azione: 'profilo-testo', errore: 'giu' }));
  r = await giro('profilo-testo', lav, ['Bagno rifatto\nFatto da noi.']); ok('gli errori non consumano', r.s === 200, r);
  righe = []; r = await giro('sito-testo', { campo: 'chi', nome: 'E' }, ['Lavoriamo da 20 anni il marmo']); ok('Studio Web: nessun filtro nuovo', r.s === 200 && chiamate.length === 1 && chiamate[0].max_tokens === 1200, r);
  // parole normali che NON devono far scattare la serratura
  ['Abbiamo costruito il muro e curato ogni dettaglio.', 'Ora la stanza è comoda.', 'Una vetrina rifatta da noi.', 'Tetto sistemato, casa asciutta.'].forEach(t => ok('falso allarme: ' + t, !inventate(t, '').length, inventate(t, '')));
  [['Piastrelle nuove', 'piastrella rotta'], ['In legno', 'legni']].forEach(([a, b]) => ok('plurali ' + a, !inventate(a, b).length, inventate(a, b)));
  ok('taglia', taglia('uno due tre', 8) === 'uno due', taglia('uno due tre', 8));
  console.log(ko ? ko + ' ROSSE su ' + n : 'VERDE ' + n + '/' + n); process.exit(ko ? 1 : 0);
})();
