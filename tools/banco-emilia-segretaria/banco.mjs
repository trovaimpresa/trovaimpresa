// Banco di EMILIA SEGRETARIA, «Chiedi all'AI» (21 dic 2026).
// Gira il codice VERO: js/gest-fisco*.js prepara la domanda coi numeri (contesto.mjs),
// supabase/functions/ai-cantiere/index.ts la manda all'AI. Finti solo database e crediti.
// La chiamata ad Anthropic passa dalla Edge Function «emilia-banco» (chiave in
// /home/claude/.banco_segreto, MAI nel repo). Le lettere sono PDF veri (pdf.mjs).
// Uso: TZ=Europe/Rome node tools/banco-emilia-segretaria/banco.mjs <domande.json> <uscita.json> [parallelo] [n,n,n]
// PROVA=1: niente AI, risponde un finto (per controllare solo il giro).
import { register } from 'node:module';
import fs from 'node:fs';
import { richiesta, OGGI } from './contesto.mjs';
import { letteraPdf } from './pdf.mjs';
register('./aggancio.mjs', import.meta.url);
process.env.TZ = 'Europe/Rome';
const [IN, OUT, PAR, SOLO] = process.argv.slice(2);
const PROVA = !!process.env.PROVA;
const SEGRETO = PROVA ? '' : fs.readFileSync('/home/claude/.banco_segreto', 'utf8').trim();
const PROXY = 'https://nacvrsgkyfavykxjxszu.supabase.co/functions/v1/emilia-banco';
const vero = globalThis.fetch;
globalThis.fetch = async (url, o = {}) => {
  if (String(url) !== 'https://api.anthropic.com/v1/messages') throw new Error('banco: indirizzo non previsto ' + url);
  const b = JSON.parse(o.body); b.system = b.system.replaceAll(new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }), OGGI);
  if (PROVA) return Response.json({ content: [{ type: 'text', text: b.system.startsWith('Leggi la lettera') ? '{"leggibile":true}' : 'risposta finta' }], usage: {} });
  for (let t = 0; t < 5; t++) {
    const r = await vero(PROXY, { method: 'POST', headers: { 'content-type': 'application/json', 'x-banco': SEGRETO }, body: JSON.stringify(b) });
    if (r.status === 429 || r.status >= 500) { await r.text().catch(() => {}); await new Promise(s => setTimeout(s, 5000 * (t + 1))); continue; }
    return r;
  }
  return new Response('troppi tentativi', { status: 500 });
};
let servi; globalThis.Deno = { env: { get: () => 'finto' }, serve: f => { servi = f; } };
await import('../../supabase/functions/ai-cantiere/index.ts');

async function una(q) {
  const corpo = q.lettera
    ? { feature: 'spiega_lettera', input: 'Spiegami questa lettera in parole semplici.', file: { tipo: 'application/pdf', dati: letteraPdf(q.lettera) } }
    : await richiesta(q);
  const t0 = Date.now();
  const r = await servi(new Request('https://x/ai-cantiere', { method: 'POST', headers: { authorization: 'Bearer finto', 'content-type': 'application/json' }, body: JSON.stringify(corpo) }));
  const j = await r.json();
  return { n: q.n, gruppo: q.gruppo, profilo: q.profilo, testo: q.testo, stato: r.status, secondi: Math.round((Date.now() - t0) / 100) / 10, risposta: String(j.result || j.error || ''), giusto: q.giusto, contesto: corpo.input };
}
let qs = JSON.parse(fs.readFileSync(IN, 'utf8'));
if (SOLO) { const s = SOLO.split(',').map(Number); qs = qs.filter(q => s.includes(q.n)); }
const out = []; let i = 0;
await Promise.all(Array.from({ length: +(PAR || 4) }, async () => {
  while (i < qs.length) { const q = qs[i++]; try { out.push(await una(q)); } catch (e) { out.push({ n: q.n, gruppo: q.gruppo, testo: q.testo, stato: 0, risposta: '', errore: String(e && e.stack || e) }); } process.stderr.write('.'); }
}));
out.sort((a, b) => a.n - b.n);
if (globalThis.__SCRITTURE.length) console.error('\n⛔ SCRITTURE:', globalThis.__SCRITTURE);
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
console.error('\nfatte', out.length, 'errori', out.filter(o => o.stato !== 200).length);
