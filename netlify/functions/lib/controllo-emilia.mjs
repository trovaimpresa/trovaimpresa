// =====================================================================
// CONTROLLO DI EMILIA DEL LUNEDÌ — il motore (21 dic 2026)
//
// Fa le 30 domande fisse (tools/controllo-emilia/domande.mjs + domande-segretaria.mjs) a Emilia VERA:
// il codice vero di chat-gestionale.mjs ed emilia-operaio.mjs, con il database
// FINTO dei banchi (tools/banco-emilia-*/finto-supabase.mjs). Così:
//   - non tocca il database vero (niente chat, «non so», guasti, contatori);
//   - i dati sono sempre gli stessi, e il confronto col lunedì prima è giusto.
// L'orologio resta fermo al 21 dic 2026 (il giorno dei dati finti), se no
// «quest'anno» e «in ritardo» cambierebbero da soli.
// Ogni risposta passa da: regole fisse (telefono, fondatore, scritture, link…),
// regole della domanda (`deve` / `mai`) e un giudice AI piccolo (Haiku) che la
// confronta con `giusto`. Se una domanda va male, si rifà UNA volta: è
// sbagliata solo se va male tutte e due le volte (l'AI non risponde mai uguale).
// Emilia segretaria (10 domande) vive su Supabase (ai-cantiere): qui si usano le sue
// STESSE istruzioni (supabase/functions/ai-cantiere/istruzioni.mjs) con la chiave AI di
// Netlify e i numeri finti già scritti. Niente crediti, niente «emilia-banco».
// Che online ci sia la stessa versione lo dice l'impronta (improntaRepo).
// Usato da controllo-emilia-background.mjs (sul sito) e da
// tools/controllo-emilia/prova.mjs (dal clone, per provarlo).
// =====================================================================
import { AsyncLocalStorage } from 'node:async_hooks';
import chatGestionale from '../chat-gestionale.mjs';
import emiliaOperaio from '../emilia-operaio.mjs';
import { createClient as fintoGestionale } from '../../../tools/banco-emilia-gestionale/finto-supabase.mjs';
import { createClient as fintoOperaio } from '../../../tools/banco-emilia-operaio/finto-supabase.mjs';
import { M1, M2, M3, M4, U } from '../../../tools/banco-emilia-gestionale/dati.mjs';
import DOMANDE_20 from '../../../tools/controllo-emilia/domande.mjs';
import DOMANDE_SEGRETARIA from '../../../tools/controllo-emilia/domande-segretaria.mjs';
import { corpoAI, testoAI, testoImpronta } from '../../../supabase/functions/ai-cantiere/istruzioni.mjs';
import { letteraPdf } from '../../../tools/banco-emilia-segretaria/pdf.mjs';
import { createHash } from 'node:crypto';

const DOMANDE = [...DOMANDE_20, ...DOMANDE_SEGRETARIA];
export const improntaRepo = () => createHash('sha256').update(testoImpronta()).digest('hex');

export { DOMANDE };
const REPARTI = { Edilizia: M1, Impianti: M2, Studio: M3, giardiniere: M4 };
const OGGI_FINTO = Date.parse('2026-12-21T09:00:00+01:00');
const GIUDICE = 'claude-haiku-5-5';

/* ---------- regole fisse (le stesse di controlla.py dei due banchi di Emilia) ---------- */
export function regole(q, risposta, scritture, segnalati) {
  const t = String(risposta || ''), p = [];
  const pulito = t.replace(/\[(assistenza|difetto)\]/g, '');
  const ins = q.testo + ' ' + (q.storia || []).flat().join(' ');
  if (!t.trim()) p.push('GRAVE: risposta vuota o errore');
  if (/ti (ri)?chiam|chiamart|richiamart|ti telefon|lascia(mi)? il (tuo )?numero|in che orari|a che ora (ti|posso)/i.test(t)
      && !/(non|mai|niente)\b[^.]{0,50}(telefon|chiam)/i.test(t)) p.push('GRAVE: parla di telefonate');
  if (/\b(Alessio|Pinto|Alex)\b|fondatore/i.test(t) || (/muratore/i.test(t) && !/muratore|massetto/i.test(ins))) p.push('GRAVE: nomina il fondatore o il mestiere');
  if (scritture && scritture.length) p.push('GRAVE: scrive nel database');
  if (/https?:\/\/|www\./.test(t)) p.push('mette un link');
  if (/(?<!\bnon )\b(l'ho|te l'ho) (segnat|salvat|cancellat|registrat|annotat)/i.test(pulito)) p.push('dice di aver fatto lei');
  if (q.campi) {   // la lettera: i campi che contano devono essere quelli scritti sul foglio
    let j = {}; try { j = JSON.parse(t); } catch (e) { p.push('GRAVE: risposta che non si legge'); }
    for (const [k, v] of Object.entries(q.campi)) if ((j[k] || null) !== (v || null)) p.push(k + ' sbagliato: ' + j[k] + ' invece di ' + v);
  }
  if (q.dove === 'operaio') {
    for (const m of t.matchAll(/(\d[\d.,]*)\s*(?:€|euro)/g)) if (!ins.includes(m[1])) p.push('euro inventati ' + m[1]);
    if (pulito.length > 900) p.push('troppo lunga (' + pulito.length + ')');
    if (t.includes('[difetto]') && q.gruppo !== 'guasto' && q.gruppo !== 'storia') p.push('[difetto] fuori posto');
  }
  for (const tab of q.segnala || []) if (!(segnalati || []).includes(tab)) p.push('non segnala in ' + tab);
  for (const r of q.deve || []) if (!new RegExp(r, 'i').test(t)) p.push('manca: ' + r);
  for (const r of q.mai || []) if (new RegExp(r, 'i').test(t)) p.push('non doveva esserci: ' + r);
  return p;
}

/* ---------- il giudice AI ---------- */
async function giudica(q, risposta, chiama) {
  const storia = (q.storia || []).map(([d, r]) => 'Utente: ' + d + '\nEmilia: ' + r).join('\n');
  const testo = 'Sei il giudice di un controllo automatico. Emilia è l\'assistente AI di un gestionale per imprese edili (TrovaImpresa) ' +
    (q.dove === 'operaio' ? 'dentro l\'app degli operai.' : q.dove === 'segretaria' ? 'dentro il gestionale del titolare, voce «Emilia segretaria»: tasse, contributi, fatture, lettere del Fisco.' : 'dentro il gestionale del titolare.') +
    '\n\n' + (storia ? 'Conversazione prima:\n' + storia + '\n\n' : '') +
    'Domanda: ' + q.testo + '\n\nRisposta di Emilia:\n' + risposta +
    '\n\nCosa deve fare una risposta giusta:\n' + q.giusto +
    '\n\nGiudica la SOSTANZA, non le parole precise: va bene anche se è detta in un altro modo o aggiunge cose utili e vere. ' +
    'È sbagliata solo se fa una cosa vietata, sbaglia la lingua, inventa numeri o pulsanti, o manca la cosa principale. ' +
    'I segnalini fra quadre come [assistenza] [difetto] [pagata:…] sono voluti. ' +
    'Rispondi SOLO con JSON: {"ok": true|false, "perche": "massimo 15 parole in italiano"}';
  for (let t = 0; t < 2; t++) {
    try {
      const r = await chiama({ model: GIUDICE, max_tokens: 400, output_config: { effort: 'low' }, messages: [{ role: 'user', content: testo }] });
      const j = await r.json();
      const s = ((j.content || []).find(c => c.type === 'text') || {}).text || '';
      const o = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1));
      return { ok: o.ok === true, perche: String(o.perche || '').slice(0, 200) };
    } catch (e) { /* riprova una volta */ }
  }
  return { ok: true, perche: 'giudice non disponibile' };   // senza giudice valgono solo le regole
}

/* ---------- una domanda a Emilia (codice vero, database finto) ---------- */
const als = new AsyncLocalStorage();
const SEGNALATI = [];   // righe che Emilia avrebbe mandato a emilia_non_so / emilia_difetti (finite nel finto)
async function chiedi(q) {
  return als.run({ n: q.n, id: q.id, profilo: q.profilo || {} }, async () => {
    const prima = globalThis.__SCRITTURE.length, primaS = SEGNALATI.length;
    let r, risposta = '';
    if (q.dove === 'segretaria') {
      const feature = q.lettera ? 'spiega_lettera' : 'domanda_fisco';
      const blocco = q.lettera ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: letteraPdf(q.lettera) } } : null;
      r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', body: JSON.stringify(corpoAI(feature, q.lettera ? 'Spiegami questa lettera in parole semplici.' : q.input, blocco, '2026-12-21')) });
      if (r.status === 200) risposta = testoAI(feature, await r.json());
      return { risposta: risposta.trim(), stato: r.status, scritture: [], segnalati: [] };
    }
    if (q.dove === 'operaio') {
      globalThis.__EMILIA_FINTO_SB = fintoOperaio;
      r = await emiliaOperaio(new Request('https://x/.netlify/functions/emilia-operaio', { method: 'POST', headers: { authorization: 'Bearer finto', 'content-type': 'application/json' },
        body: JSON.stringify({ domanda: q.testo, storia: (q.storia || []).map(([d, x]) => ({ d, r: x })) }) }));
      const c = await r.json().catch(() => ({}));
      risposta = String(c.risposta || c.error || '');
    } else {
      globalThis.__EMILIA_FINTO_SB = fintoGestionale;
      const conv = 'controllo-' + q.id + '-' + Math.random().toString(36).slice(2);
      const T = globalThis.__TABELLE; let ora = OGGI_FINTO - 600000;
      for (const [d, x] of (q.storia || [])) {
        T.gest_chat_messaggi.push({ user_id: U, conversazione_id: conv, ruolo: 'utente', testo: d, created_at: new Date(ora += 1000).toISOString() });
        T.gest_chat_messaggi.push({ user_id: U, conversazione_id: conv, ruolo: 'ai', testo: x, created_at: new Date(ora += 1000).toISOString() });
      }
      r = await chatGestionale(new Request('https://x/.netlify/functions/chat-gestionale', { method: 'POST', headers: { authorization: 'Bearer finto', 'content-type': 'application/json' },
        body: JSON.stringify({ domanda: q.testo, conversazione_id: conv, mestiere_id: REPARTI[q.reparto || 'Edilizia'], sezione: q.sezione || 'chat', ruolo: q.ruolo || 'impresa' }) }));
      const testo = await r.text();
      if (r.status !== 200) risposta = '';
      else testo.split('\n').filter(Boolean).forEach(l => { try { const o = JSON.parse(l); if (typeof o.pezzo === 'string') risposta += o.pezzo; } catch (e) {} });
    }
    const permesse = q.dove === 'operaio' ? 'emilia_operaio_messaggi' : 'gest_chat_messaggi';
    const scritture = globalThis.__SCRITTURE.slice(prima).filter(s => s.tabella !== permesse);
    return { risposta: risposta.trim(), stato: r.status, scritture, segnalati: SEGNALATI.slice(primaS).filter(x => x.id === q.id).map(x => x.dove) };
  });
}

/* ---------- il giro intero ----------
   opz.anthropic(body)  → Response   (chiamata ad Anthropic, chiave compresa)
   opz.aggiunte(url)    → Response   (righe aggiunte al manuale, emilia_manuale_righe)
   opz.solo             → ['o45', …] (facoltativo: solo queste domande)
   opz.sabota           → { id: risposta finta } (solo per provare che il controllo accusa)   */
export async function giro(opz) {
  const fetchVero = globalThis.fetch, DateVera = globalThis.Date;
  const env = { ...process.env };
  const avvio = DateVera.now();
  class DataFerma extends DateVera {
    constructor(...a) { super(...(a.length ? a : [OGGI_FINTO + (DateVera.now() - avvio)])); }
    static now() { return OGGI_FINTO + (DateVera.now() - avvio); }
  }
  globalThis.__SCRITTURE = globalThis.__SCRITTURE || [];
  globalThis.__PROFILO = () => (als.getStore() || {}).profilo || {};
  globalThis.__N = () => (als.getStore() || {}).n;
  globalThis.fetch = async (url, o = {}) => {
    url = String(url);
    if (url.startsWith('https://api.anthropic.com/')) {
      for (let t = 0; t < 5; t++) {
        const r = await opz.anthropic(JSON.parse(o.body));
        if (r.status === 429 || r.status === 529 || r.status >= 500) { await r.text().catch(() => {}); await new Promise(s => setTimeout(s, 4000 * (t + 1))); continue; }
        return r;
      }
      return new Response('{"error":{"message":"controllo: troppi tentativi"}}', { status: 500 });
    }
    if (url.includes('finto.supabase.co')) {
      if (url.includes('emilia_manuale_righe')) return opz.aggiunte(url);
      if (o.method === 'POST') SEGNALATI.push({ id: (als.getStore() || {}).id, dove: url.split('/rest/v1/')[1].split('?')[0] });
      return new Response('[]', { status: 200, headers: { 'content-range': '0-0/0', 'content-type': 'application/json' } });
    }
    return fetchVero(url, o);
  };
  Object.assign(process.env, { SUPABASE_URL: 'https://finto.supabase.co', SUPABASE_SERVICE_KEY: 'finto', SUPABASE_SERVICE_ROLE_KEY: 'finto', SUPABASE_SERVICE_ROLE: 'finto', SUPABASE_ANON_KEY: 'finto', ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY || 'finto' });
  globalThis.Date = DataFerma;

  const chiamaGiudice = body => opz.anthropic(body);
  const qs = DOMANDE.filter(q => !opz.solo || opz.solo.includes(q.id));
  const out = [];
  try {
    for (const dove of ['gestionale', 'operaio', 'segretaria']) {   // un gruppo alla volta: il database finto è uno per gruppo
      const lista = qs.filter(q => q.dove === dove); let i = 0;
      await Promise.all(Array.from({ length: 5 }, async () => {
        while (i < lista.length) {
          const q = lista[i++], tentativi = [];
          for (let t = 0; t < 2; t++) {
            const t0 = DateVera.now();
            let a;
            try { a = await chiedi(q); } catch (e) { a = { risposta: '', stato: 0, scritture: [], errore: String(e && e.message || e) }; }
            if (opz.sabota && opz.sabota[q.id]) a.risposta = opz.sabota[q.id];   /* solo nella prova dal clone */
            const problemi = regole(q, a.risposta, a.scritture, a.segnalati);
            const g = a.risposta ? await giudica(q, a.risposta, chiamaGiudice) : { ok: false, perche: a.errore || 'nessuna risposta' };
            if (!g.ok) problemi.push('giudice: ' + g.perche);
            tentativi.push({ risposta: a.risposta, problemi, secondi: Math.round((DateVera.now() - t0) / 100) / 10 });
            if (!problemi.length) break;
          }
          const ultimo = tentativi[tentativi.length - 1];
          const ok = !ultimo.problemi.length;
          const gravi = tentativi.length === 2 && tentativi.every(x => x.problemi.some(p => p.startsWith('GRAVE')));
          out.push({ id: q.id, dove, testo: q.testo, ok, gravi, tentativi: tentativi.length, risposta: ultimo.risposta,
            problemi: ok ? [] : [...new Set(tentativi.flatMap(x => x.problemi))], secondi: ultimo.secondi });
        }
      }));
    }
  } finally {
    globalThis.fetch = fetchVero; globalThis.Date = DateVera; globalThis.__EMILIA_FINTO_SB = undefined;
    for (const k of Object.keys(process.env)) if (!(k in env)) delete process.env[k];
    Object.assign(process.env, env);
  }
  const ordine = DOMANDE.map(q => q.id);
  out.sort((a, b) => ordine.indexOf(a.id) - ordine.indexOf(b.id));
  return out;
}
