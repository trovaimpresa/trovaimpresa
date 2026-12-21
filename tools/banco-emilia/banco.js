// Banco di Emilia (21 dic 2026). Gira il codice VERO di ai-claude.js (supporto)
// e ai-orienta.js; solo il database e' finto e la chiamata ad Anthropic passa
// dal passaggio di prova emilia-banco su Supabase. Niente scrive nel database.
// Uso: node banco.js <repo> <domande.json> <uscita.json> [parallelo]
'use strict';
const Module = require('module');
const fs = require('fs');
const path = require('path');
const [REPO, IN, OUT, PAR] = process.argv.slice(2);
const SEGRETO = fs.readFileSync('/home/claude/.banco_segreto', 'utf8').trim();
const PROXY = 'https://nacvrsgkyfavykxjxszu.supabase.co/functions/v1/emilia-banco';
process.env.SUPABASE_URL = 'https://finto.supabase.co';
process.env.SUPABASE_SERVICE_KEY = 'finto';
process.env.ANTHROPIC_API_KEY = 'finto';

const AGGIUNTE = JSON.parse(fs.readFileSync(path.join(__dirname, 'aggiunte.json'), 'utf8'));
const DATI = JSON.parse(fs.readFileSync(path.join(__dirname, 'dati-impresa.json'), 'utf8'));

// ---- il database finto ----
function catena(tabella) {
  const ris = () => {
    if (tabella === 'imprese') return { data: { id: 900, user_id: 'u-900', nome: DATI.nome, citta: DATI.citta, mestiere: DATI.mestiere, tipo: 'impresa', piano: null }, error: null };
    if (tabella === 'ai_richieste') return { count: 0, data: null, error: null };
    if (tabella === 'preventivi') return { data: DATI.prev, error: null };
    if (tabella === 'gest_dalsito') return { data: [], error: null };
    if (tabella === 'feedback_clienti') return { data: DATI.rec, error: null };
    if (tabella === 'lavori_foto') return { count: DATI.foto, data: null, error: null };
    if (tabella === 'gest_scadenze') return { data: DATI.scad, error: null };
    if (tabella === 'siti_imprese') return { data: DATI.sito, error: null };
    if (tabella === 'contatti') return { data: DATI.ctt, error: null };
    return { data: [], error: null };
  };
  const p = new Proxy({}, {
    get(_, k) {
      if (k === 'then') { const r = ris(); return (ok, ko) => Promise.resolve(r).then(ok, ko); }
      return () => p;
    }
  });
  return p;
}
const finto = {
  createClient() {
    return {
      auth: { getUser: async () => ({ data: { user: { id: 'u-900', email: 'prova@finto.it' } }, error: null }) },
      from: (t) => catena(t),
      rpc: async (nome) => {
        if (nome === 'emilia_requisiti') return { data: DATI.req, error: null };
        if (nome === 'profilo_stato') return { data: DATI.stato, error: null };
        if (nome === 'ai_orienta_segna') return { data: { per_ip: 1, totale: 1 }, error: null };
        return { data: null, error: null };
      }
    };
  }
};
const vecchio = Module._load;
Module._load = function (req, ...r) { if (req === '@supabase/supabase-js') return finto; return vecchio.call(this, req, ...r); };

// ---- fetch: Anthropic → passaggio di prova; database → finto ----
const ULTIMO = new Map();   // id domanda → testo grezzo del modello
let corrente = null;
const { AsyncLocalStorage } = require('async_hooks');
const als = new AsyncLocalStorage();
const fetchVero = global.fetch;
global.fetch = async (url, opz = {}) => {
  url = String(url);
  if (url.startsWith('https://api.anthropic.com/')) {
    const body = JSON.parse(opz.body);
    for (let t = 0; t < 4; t++) {
      const r = await fetchVero(PROXY, { method: 'POST', headers: { 'content-type': 'application/json', 'x-banco': SEGRETO }, body: JSON.stringify(body) });
      const txt = await r.text();
      if (r.status === 429 || r.status === 529 || r.status >= 500) { await new Promise(s => setTimeout(s, 4000 * (t + 1))); continue; }
      try {
        const j = JSON.parse(txt);
        const id = als.getStore();
        if (id != null && body.system) ULTIMO.set(id, ((j.content || []).find(x => x.type === 'text') || {}).text || '');
      } catch (e) {}
      return new Response(txt, { status: r.status, headers: { 'content-type': 'application/json' } });
    }
    return new Response('{"error":{"message":"banco: troppi tentativi"}}', { status: 500 });
  }
  if (url.includes('emilia_manuale_righe')) return new Response(JSON.stringify(AGGIUNTE), { status: 200 });
  if (url.includes('finto.supabase.co')) return new Response('[]', { status: 200, headers: { 'content-range': '0-0/0' } });
  return fetchVero(url, opz);
};

const pannello = require(path.join(REPO, 'netlify/functions/ai-claude.js')).handler;
const sito = require(path.join(REPO, 'netlify/functions/ai-orienta.js')).handler;

async function una(q) {
  return als.run(q.n, async () => {
    let ev;
    if (q.dove === 'P') {
      const storia = (q.storia || []).flatMap(([d, r]) => [{ ruolo: 'utente', testo: d }, { ruolo: 'emilia', testo: r }]);
      ev = { httpMethod: 'POST', headers: { authorization: 'Bearer finto' }, body: JSON.stringify({ azione: 'supporto', prompt: '[Scrive dal pannello: impresa]\n' + q.testo, storia }) };
      const r = await pannello(ev);
      const b = JSON.parse(r.body || '{}');
      return { n: q.n, dove: q.dove, testo: q.testo, stato: r.statusCode, risposta: b.risposta || b.error || '', grezzo: ULTIMO.get(q.n) || '' };
    }
    const storia = (q.storia || []).map(([d, r]) => ({ d, r }));
    ev = { httpMethod: 'POST', headers: { origin: 'https://trovaimpresa.com', 'x-nf-client-connection-ip': '1.2.3.4' }, body: JSON.stringify({ testo: q.testo, storia }) };
    const r = await sito(ev);
    return { n: q.n, dove: q.dove, testo: q.testo, stato: r.statusCode, risposta: r.body, grezzo: ULTIMO.get(q.n) || '' };
  });
}

(async () => {
  const qs = JSON.parse(fs.readFileSync(IN, 'utf8'));
  const out = []; let i = 0;
  const n = +(PAR || 4);
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < qs.length) { const q = qs[i++]; try { out.push(await una(q)); } catch (e) { out.push({ n: q.n, testo: q.testo, errore: String(e && e.stack || e) }); } process.stderr.write('.'); }
  }));
  out.sort((a, b) => a.n - b.n);
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
  console.error('\nfatte', out.length);
})();
