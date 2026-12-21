// Banco di Emilia dell'APP OPERAI «Giornate di cantiere» (21 dic 2026).
// Gira il codice VERO di netlify/functions/emilia-operaio.mjs; finti solo il
// database (finto-supabase.mjs: un operaio attivo in una squadra) e le righe
// aggiunte al manuale (../banco-emilia/aggiunte.json). La chiamata ad Anthropic
// passa dalla Edge Function Supabase «emilia-banco» (chiave in
// /home/claude/.banco_segreto, MAI nel repo).
// Uso: node tools/banco-emilia-operaio/banco.mjs <domande.json> <uscita.json> [parallelo] [solo n,n,n]
// Ogni domanda può avere: storia [[domanda,risposta],…], profilo {nome, impresa,
// tipo:'impresa'|'professionista', permessi:{…}} (senza: permessi di partenza).
import { register } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { AsyncLocalStorage } from 'node:async_hooks';
register('./aggancio.mjs', import.meta.url);

const QUI = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(QUI, '../..');
const [IN, OUT, PAR, SOLO] = process.argv.slice(2);
const SEGRETO = fs.readFileSync('/home/claude/.banco_segreto', 'utf8').trim();
const PROXY = 'https://nacvrsgkyfavykxjxszu.supabase.co/functions/v1/emilia-banco';
process.env.SUPABASE_URL = 'https://finto.supabase.co';
process.env.SUPABASE_SERVICE_KEY = 'finto';
process.env.ANTHROPIC_API_KEY = 'finto';
const AGGIUNTE = fs.readFileSync(path.join(REPO, 'tools/banco-emilia/aggiunte.json'), 'utf8');

const als = new AsyncLocalStorage();
const SEGNALATI = [];
globalThis.__PROFILO = () => (als.getStore() || {}).profilo || {};
globalThis.__N = () => (als.getStore() || {}).n;
const fetchVero = globalThis.fetch;
globalThis.fetch = async (url, opz = {}) => {
  url = String(url);
  if (url.startsWith('https://api.anthropic.com/')) {
    for (let t = 0; t < 5; t++) {
      const r = await fetchVero(PROXY, { method: 'POST', headers: { 'content-type': 'application/json', 'x-banco': SEGRETO }, body: opz.body });
      if (r.status === 429 || r.status === 529 || r.status >= 500) { await r.text().catch(() => {}); await new Promise(s => setTimeout(s, 5000 * (t + 1))); continue; }
      return r;
    }
    return new Response('{"error":{"message":"banco: troppi tentativi"}}', { status: 500 });
  }
  if (url.includes('emilia_manuale_righe')) return new Response(AGGIUNTE, { status: 200 });
  if (url.includes('finto.supabase.co')) {
    if (opz.method === 'POST') SEGNALATI.push({ n: (als.getStore() || {}).n, dove: url.split('/rest/v1/')[1], corpo: String(opz.body || '').slice(0, 300) });
    return new Response('[]', { status: 200, headers: { 'content-range': '0-0/0', 'content-type': 'application/json' } });
  }
  return fetchVero(url, opz);
};

const emilia = (await import(pathToFileURL(path.join(REPO, 'netlify/functions/emilia-operaio.mjs')).href)).default;

async function una(q) {
  return als.run({ n: q.n, profilo: q.profilo || {} }, async () => {
    const prima = globalThis.__SCRITTURE.length;
    const storia = (q.storia || []).map(([d, r]) => ({ d, r }));
    const t0 = Date.now();
    const r = await emilia(new Request('https://x/.netlify/functions/emilia-operaio', { method: 'POST', headers: { authorization: 'Bearer finto', 'content-type': 'application/json' }, body: JSON.stringify({ domanda: q.testo, storia }) }));
    const corpo = await r.json().catch(() => ({}));
    const scritture = globalThis.__SCRITTURE.slice(prima).filter(s => s.tabella !== 'emilia_operaio_messaggi');
    return { n: q.n, gruppo: q.gruppo, testo: q.testo, profilo: q.profilo || null, stato: r.status, secondi: Math.round((Date.now() - t0) / 100) / 10,
      risposta: String(corpo.risposta || corpo.error || '').trim(), scritture, segnalati: SEGNALATI.filter(s => s.n === q.n).map(s => s.dove), giusto: q.giusto };
  });
}

let qs = JSON.parse(fs.readFileSync(IN, 'utf8'));
if (SOLO) { const s = SOLO.split(',').map(Number); qs = qs.filter(q => s.includes(q.n)); }
const out = []; let i = 0;
await Promise.all(Array.from({ length: +(PAR || 4) }, async () => {
  while (i < qs.length) { const q = qs[i++]; try { out.push(await una(q)); } catch (e) { out.push({ n: q.n, testo: q.testo, errore: String(e && e.stack || e) }); } process.stderr.write('.'); }
}));
out.sort((a, b) => a.n - b.n);
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
console.error('\nfatte', out.length);
process.exit(0);
