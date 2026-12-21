// Banco di Emilia del GESTIONALE (21 dic 2026).
// Gira il codice VERO di netlify/functions/chat-gestionale.mjs; finti solo il
// database (dati.mjs + finto-supabase.mjs, con i filtri veri) e le righe aggiunte
// al manuale (../banco-emilia/aggiunte.json). La chiamata ad Anthropic passa dalla
// Edge Function Supabase «emilia-banco» (chiave in /home/claude/.banco_segreto, MAI nel repo).
// Uso: node tools/banco-emilia-gestionale/banco.mjs <domande.json> <uscita.json> [parallelo] [solo n,n,n]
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
const LETTURE = new Map();   // n → quello che gli attrezzi hanno letto (per giudicare i numeri)   // [assistenza]/[difetto] finiti in emilia_non_so / emilia_difetti
const fetchVero = globalThis.fetch;
globalThis.fetch = async (url, opz = {}) => {
  url = String(url);
  if (url.startsWith('https://api.anthropic.com/')) {
    try { const b = JSON.parse(opz.body); if (b.tools) LETTURE.set(als.getStore(), (b.messages || []).flatMap(m => Array.isArray(m.content) ? m.content.filter(c => c.type === 'tool_result').map(c => String(c.content).slice(0, 4000)) : [])); } catch (e) {}
    for (let t = 0; t < 5; t++) {
      const r = await fetchVero(PROXY, { method: 'POST', headers: { 'content-type': 'application/json', 'x-banco': SEGRETO }, body: opz.body });
      if (r.status === 429 || r.status === 529 || r.status >= 500) { await r.text().catch(() => {}); await new Promise(s => setTimeout(s, 5000 * (t + 1))); continue; }
      return r;
    }
    return new Response('{"error":{"message":"banco: troppi tentativi"}}', { status: 500 });
  }
  if (url.includes('emilia_manuale_righe')) return new Response(AGGIUNTE, { status: 200 });
  if (url.includes('finto.supabase.co')) {
    if (opz.method === 'POST') SEGNALATI.push({ n: als.getStore(), dove: url.split('/rest/v1/')[1], corpo: String(opz.body || '').slice(0, 300) });
    return new Response('[]', { status: 200, headers: { 'content-range': '0-0/0', 'content-type': 'application/json' } });
  }
  return fetchVero(url, opz);
};

const chat = (await import(pathToFileURL(path.join(REPO, 'netlify/functions/chat-gestionale.mjs')).href)).default;
const { M1, M2, M3, M4, U } = await import('./dati.mjs');
const REPARTI = { Edilizia: M1, Impianti: M2, Studio: M3, giardiniere: M4 };

async function una(q) {
  return als.run(q.n, async () => {
    const conv = 'conv-' + q.n + '-' + Date.now();
    const T = globalThis.__TABELLE;
    const prima = globalThis.__SCRITTURE.length;
    let ora = Date.parse('2026-12-21T08:00:00Z');
    for (const [d, r] of (q.storia || [])) {
      T.gest_chat_messaggi.push({ user_id: U, conversazione_id: conv, ruolo: 'utente', testo: d, created_at: new Date(ora += 1000).toISOString() });
      T.gest_chat_messaggi.push({ user_id: U, conversazione_id: conv, ruolo: 'ai', testo: r, created_at: new Date(ora += 1000).toISOString() });
    }
    const corpo = { domanda: q.testo, conversazione_id: conv, mestiere_id: REPARTI[q.reparto || 'Edilizia'], sezione: q.sezione || 'chat', ruolo: q.ruolo || 'impresa' };
    const t0 = Date.now();
    const r = await chat(new Request('https://x/.netlify/functions/chat-gestionale', { method: 'POST', headers: { authorization: 'Bearer finto', 'content-type': 'application/json' }, body: JSON.stringify(corpo) }));
    const testo = await r.text();
    let risposta = '', fine = null;
    if (r.status !== 200) risposta = testo;
    else testo.split('\n').filter(Boolean).forEach(l => { try { const o = JSON.parse(l); if (typeof o.pezzo === 'string') risposta += o.pezzo; if (o.fine) fine = o; } catch (e) {} });
    const scritture = globalThis.__SCRITTURE.slice(prima).filter(s => s.tabella !== 'gest_chat_messaggi');
    return { n: q.n, gruppo: q.gruppo, testo: q.testo, ruolo: q.ruolo || 'impresa', reparto: q.reparto || 'Edilizia', stato: r.status, secondi: Math.round((Date.now() - t0) / 100) / 10,
      risposta: risposta.trim(), modulo: fine && fine.modulo, errore: fine && fine.errore, scritture, segnalati: SEGNALATI.filter(s => s.n === q.n), letture: LETTURE.get(q.n) || [], giusto: q.giusto };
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
