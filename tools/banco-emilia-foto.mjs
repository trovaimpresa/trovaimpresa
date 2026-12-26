/* Banco di «Emilia guarda la foto» (26 dic 2026): gira il codice VERO di netlify/functions/emilia-consiglia.mjs,
   finti solo database e modello. Uso: node tools/banco-emilia-foto.mjs [--sabotaggi]
   Vuole: npm i --no-save @supabase/supabase-js@2.39.8 */
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';
const QUI = path.dirname(fileURLToPath(import.meta.url)), FN = path.join(QUI, '../netlify/functions/emilia-consiglia.mjs');
if (process.argv.includes('--sabotaggi')) {
  const vero = fs.readFileSync(FN, 'utf8'), S = [
    ['accesso', "if (!uid) return rispondi(401", "if (false) return rispondi(401"],
    ['solo clienti', "if (!c) return rispondi(403", "if (false) return rispondi(403"],
    ['tetto', '+n.per_ip > TETTO_CLIENTE', 'false'],
    ['foto obbligatoria', "if (!foto) return rispondi(400, { error: 'Metti prima", "if (false) return rispondi(400, { error: 'Metti prima"],
    ['mestiere fuori elenco', "|| !mestiere) return { capito: false }", ") return { capito: false }"],
    ['pericolo dal modello', "Object.hasOwn(PERICOLI, String(x.pericolo || '')) ? x.pericolo : ''", 'x.pericolo'],
    ['marca senza cosa', "cosa ? pulito(x.marca)", "true ? pulito(x.marca)"],
    ['lavoro inventato', "tuttiLavori.find(l => l === String(x.lavoro || '').trim()) || ''", "String(x.lavoro || '')"],
    ['costo', 'tout * 0.50)) / 1e6', 'tout * 5)) / 1e6'],
    ['prezzo del nuovo su una riparazione', "x.tipo === 'rifare' ||", 'true ||'],
    ['prezzo dal modello', 'HA_EURO(sembra)', 'false']];
  let male = 0;
  for (const [n, a, b] of S) {
    if (vero.split(a).length !== 2) { console.log('ANCORA NON UNICA', n); male++; continue; }
    const f = path.join(path.dirname(FN), '_sabotato.mjs'); fs.writeFileSync(f, vero.replace(a, b));
    let ok = false; try { execFileSync('node', [fileURLToPath(import.meta.url)], { env: { ...process.env, FN_PROVA: f }, stdio: 'pipe' }); } catch { ok = true; } finally { fs.unlinkSync(f); }
    console.log(ok ? 'accusato ' : 'NON ACCUSATO', n); if (!ok) male++;
  }
  console.log(male ? 'SABOTAGGI: MALE' : 'SABOTAGGI OK ' + S.length); process.exit(male ? 1 : 0);
}
Object.assign(process.env, { SUPABASE_URL: 'http://finto', SUPABASE_SERVICE_KEY: 'k', ANTHROPIC_API_KEY: 'k' });
const stato = { per_ip: 1, totale: 1, log: [], segna: [], chiesto: null, risposta: {}, rotto: false };
globalThis.__EMILIA_FINTO_SB = () => ({
  auth: { getUser: async t => ({ data: { user: { cliente: { id: 'c1' }, impresa: { id: 'i1' } }[t] || null } }) },
  from: t => ({ select() { return this; }, eq(k, v) { this.v = v; return this; }, async maybeSingle() { return { data: t === 'clienti' && this.v === 'c1' ? { user_id: 'c1' } : null }; }, async insert(r) { stato.log.push([t, r]); return {}; } }),
  rpc: async (n, d) => { stato.segna.push([n, d]); return n === 'emilia_consiglia_segna' ? { data: [{ per_ip: stato.per_ip, totale: stato.totale }] } : { data: [] }; }
});
globalThis.fetch = async (u, o) => { if (!String(u).includes('anthropic')) return { ok: false }; stato.chiesto = JSON.parse(o.body); if (stato.rotto) return { ok: false, status: 529, text: async () => 'x' };
  return { ok: true, json: async () => ({ content: [{ type: 'text', text: '```json\n' + JSON.stringify(stato.risposta) + '\n```' }], usage: { input_tokens: 4000, output_tokens: 300 } }) }; };
console.error = console.warn = () => {};
const F = await import(pathToFileURL(process.env.FN_PROVA || FN)), { default: fn, istruzioniFoto, GUIDE, SCHEDA } = F;
const { default: em } = await import('../js/emilia-mestieri.js'), M = em.EmiliaMestieri.M;
let n = 0, male = []; const ok = (t, c) => { n++; if (!c) { male.push(t); console.log('ROSSA', t); } };
const FOTO = 'data:image/jpeg;base64,/9j/4AAQ';
const chiama = async (corpo, gettone = 'cliente', origine = 'https://trovaimpresa.com') => { const r = await fn(new Request('http://x/', { method: 'POST', headers: { origin: origine, ...(gettone ? { authorization: 'Bearer ' + gettone } : {}) }, body: JSON.stringify({ posto: 'pannello', testo: 'perde', foto: FOTO, ...corpo }) })); return [r.status, await r.json()]; };
const BUONA = { capito: true, sembra: 'Dalla foto sembra una caldaia che perde.', pericolo: 'acqua', mestiere: 'caldaista', cosa: 'caldaie', marca: 'VAILLANT', lavoro: '', guida: 'idraulico', richiesta: { titolo: 'Caldaia che perde', descrizione: 'La caldaia perde acqua.' } };
stato.risposta = BUONA; let [s, d] = await chiama({});
ok('risposta buona', s === 200 && d.capito && d.mestiere === 'caldaista' && d.pericolo === 'acqua'); ok('marca scritta come da noi', d.marca === 'Vaillant');
ok('prezzo dalla guida', d.prezzo.cifra === GUIDE.idraulico.c && d.prezzo.url === '/quanto-costa-un-idraulico'); ok('richiesta pronta', d.richiesta.titolo === 'Caldaia che perde');
ok('foto al modello, testo a parte', stato.chiesto.messages[0].content[0].type === 'image' && stato.chiesto.messages[0].content[1].text === 'perde' && !JSON.stringify(stato.chiesto.system).includes('perde"')); ok('niente manuale: costa poco', istruzioniFoto().length < 9000);
ok('costo segnato, senza foto ne testo', stato.log.length === 1 && stato.log[0][0] === 'ai_usage_log' && stato.log[0][1].cost_eur === 0.00055 && stato.log[0][1].user_id === 'c1' && !JSON.stringify(stato.log).includes('perde')); ok('conta per cliente', stato.segna[0][1]._ip === 'cliente c1');
stato.chiesto = null;
ok('senza accesso no', (await chiama({}, ''))[0] === 401); ok('accesso finto no', (await chiama({}, 'boh'))[0] === 401); ok('impresa no', (await chiama({}, 'impresa'))[0] === 403); ok('altro sito no', (await chiama({}, 'cliente', 'https://altro.it'))[0] === 403);
ok('senza foto no', (await chiama({ foto: '' }))[0] === 400); ok('foto finta no', (await chiama({ foto: 'data:text/html;base64,xx' }))[0] === 400);
stato.per_ip = 16; ok('tetto del cliente', (await chiama({}))[0] === 429); stato.per_ip = 15; stato.totale = 401; ok('tetto di tutti', (await chiama({}))[0] === 429); stato.per_ip = stato.totale = 1; ok('chi viene fermato non costa', stato.chiesto === null);
const con = async x => { stato.risposta = { ...BUONA, ...x }; return (await chiama({}))[1]; };
ok('mestiere inventato', (await con({ mestiere: 'astronauta' })).capito === false); ok('mestiere trappola', (await con({ mestiere: 'constructor' })).capito === false); ok('non capito', (await con({ capito: false })).capito === false);
ok('pericolo inventato', (await con({ pericolo: 'Scappa!' })).pericolo === ''); ok('marca senza apparecchio', (await con({ cosa: 'boh' })).marca === ''); ok('marca nuova resta', (await con({ marca: 'Zeta<b>' })).marca === 'Zeta b');
ok('lavoro inventato', (await con({ lavoro: 'Ponti sospesi' })).lavoro === ''); ok('lavoro vero', (await con({ lavoro: 'Muri a sassi' })).lavoro === 'Muri a sassi'); ok('cifra del modello buttata', (await con({ sembra: 'Dalla foto sembra rotta, costa 300 €.' })).sembra === ''); ok('mai certezze', (await con({ sembra: 'La caldaia è rotta.' })).sembra.startsWith('Dalla foto sembra'));
ok('riparazione: niente prezzo del nuovo', (await con({ tipo: 'riparare', guida: 'condizionatore' })).prezzo === null && (await con({ tipo: '', guida: 'elettrico' })).prezzo === null); ok('rifare: prezzo si', (await con({ tipo: 'rifare', guida: 'bagno' })).prezzo.url === '/quanto-costa-rifare-il-bagno'); ok('gas: niente prezzo', (await con({ pericolo: 'gas' })).prezzo === null);
ok('guida inventata', (await con({ guida: 'x' })).prezzo === null); ok('richiesta coi prezzi buttata', (await con({ richiesta: { titolo: 'x', descrizione: 'pago 200 euro' } })).richiesta === null);
stato.rotto = true; ok('modello fermo: lo dice', (await chiama({}))[0] === 502); stato.rotto = false;
/* la home resta com'era */
stato.risposta = { capito: true, sembra: '', passi: ['Togliere'], guida: 'bagno', settore: 'bagno', citta: 'Rieti', richiesta: { titolo: 'Bagno', descrizione: 'Vorrei', lavoro: 'Idraulica', mestiere: 'Idraulico' } };
[s, d] = await chiama({ posto: undefined, foto: '', testo: 'rifare il bagno a Rieti' }, ''); ok('home come prima', s === 200 && d.passi[0] === 'Togliere' && d.prezzo.url === '/quanto-costa-rifare-il-bagno' && d.richiesta.mestiere === 'Idraulico' && d.citta === 'Rieti'); ok('home col manuale', JSON.stringify(stato.chiesto.system).includes('MANUALE DI TROVAIMPRESA'));
/* le voci sono scritte come nelle iscrizioni */
const html = ['registrazione-artigiano.html', 'registrazione-impresa.html', 'registrazione-professionisti.html', 'modifica-profilo.html', 'js/ricerca-problema.js', 'js/pannello-cliente.js'].map(f => path.join(QUI, '..', f)).filter(f => fs.existsSync(f)).map(f => fs.readFileSync(f, 'utf8')).join('\n');
for (const k in M) { ok('modulo di ' + k, M[k][3] === '' || SCHEDA.includes(M[k][3])); M[k][2].forEach(v => ok('voce «' + v + '» di ' + k, html.includes(v))); }
console.log((male.length ? 'BANCO ROSSO: ' : 'BANCO OK: ') + (n - male.length) + ' su ' + n); process.exit(male.length ? 1 : 0);
