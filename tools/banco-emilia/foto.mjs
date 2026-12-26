/* Emilia guarda la foto, col modello VERO (26 dic 2026). Uso: node tools/banco-emilia/foto.mjs <cartella foto> <casi.json> [giri]
   casi: [{foto, testo, vuole:[mestieri giusti] | null = non deve capire, pericolo?, cosa?, marca?}]. Passa da emilia-banco (vedi LEGGIMI.md). Le foto non stanno nel repo. */
import fs from 'node:fs';
const [DIR, CASI, GIRI] = process.argv.slice(2), K = fs.readFileSync('/home/claude/.banco_segreto', 'utf8').trim();
Object.assign(process.env, { SUPABASE_URL: 'http://finto', SUPABASE_SERVICE_KEY: 'k', ANTHROPIC_API_KEY: 'k' }); let costi = [];
globalThis.__EMILIA_FINTO_SB = () => ({ auth: { getUser: async () => ({ data: { user: { id: 'c1' } } }) }, rpc: async () => ({ data: [{ per_ip: 1, totale: 1 }] }),
  from: () => ({ select() { return this; }, eq() { return this; }, async maybeSingle() { return { data: { user_id: 'c1' } }; }, async insert(r) { costi.push(r); return {}; } }) });
const vero = fetch; globalThis.fetch = (u, o) => vero('https://nacvrsgkyfavykxjxszu.supabase.co/functions/v1/emilia-banco', { method: 'POST', headers: { 'content-type': 'application/json', 'x-banco': K }, body: o.body });
const { default: fn } = await import('../../netlify/functions/emilia-consiglia.mjs'); let bene = 0, tot = 0;
for (let g = 0; g < (+GIRI || 1); g++) await Promise.all(JSON.parse(fs.readFileSync(CASI, 'utf8')).map(async c => {
  const foto = 'data:image/jpeg;base64,' + fs.readFileSync(DIR + '/' + c.foto + '.jpg').toString('base64');
  const r = await fn(new Request('http://x', { method: 'POST', headers: { origin: 'https://trovaimpresa.com', authorization: 'Bearer x' }, body: JSON.stringify({ posto: 'pannello', testo: c.testo || '', foto }) })), d = await r.json(), m = [];
  if (c.vuole ? !c.vuole.includes(d.mestiere) : d.capito !== false) m.push('MESTIERE'); for (const k of ['pericolo', 'cosa', 'marca']) if (k in c && d[k] !== c[k]) m.push(k.toUpperCase());
  tot++; if (!m.length) bene++;
  console.log((m.length ? '✗ ' + m : '✓') + ' ' + c.foto + ' «' + (c.testo || '') + '» → ' + (d.capito ? [d.mestiere, d.pericolo, d.cosa, d.marca, d.lavoro, d.prezzo && d.prezzo.url].map(x => x || '-').join(' | ') + '\n    ' + d.sembra + '\n    ' + (d.richiesta ? d.richiesta.titolo + ' // ' + d.richiesta.descrizione : 'SENZA RICHIESTA') : JSON.stringify(d)));
}));
const e = costi.map(x => x.cost_eur); console.log(`${bene} su ${tot} · costo medio ${(e.reduce((a, b) => a + b, 0) / e.length).toFixed(6)} €, il più caro ${Math.max(...e)} €`);
