// =====================================================================
// 🔌 IL PONTE — L'APP DI TROVAIMPRESA DENTRO CLAUDE E CHATGPT (13 dic 2026)
//
// È un «server MCP»: Claude e ChatGPT lo chiamano da soli quando qualcuno
// chiede «idraulico a Rieti». Indirizzi:
//   https://trovaimpresa.com/mcp/claude    ← connettore di Claude
//   https://trovaimpresa.com/mcp/chatgpt   ← app di ChatGPT
//   https://trovaimpresa.com/mcp           ← chiunque altro
// L'indirizzo dice SOLO chi chiama (per contare e per il canale nei link).
//
// Due attrezzi, solo lettura:
//   cerca_imprese(mestiere, citta, provincia?, lavoro?) → 2-3 imprese a
//      rotazione (mai una sola) + link alla scheda + eventuale prezzo indicativo
//   scheda_impresa(id) → i dati pubblici di quell'impresa
//
// ⛔ REGOLE (uguali a «Emilia ti consiglia», 12 dic):
//   · le imprese le sceglie il DATABASE: ai_app_imprese / ai_app_scheda in
//     sql/2026-12-13-app-ai.sql (vista imprese_pubbliche + 4 requisiti);
//   · MAI telefono, email, WhatsApp, via, P.IVA, sito: il contatto passa
//     dalla scheda su trovaimpresa.com (così resta tracciato: utm_source
//     app-claude / app-chatgpt → canale «App Claude» / «App ChatGPT»);
//   · prezzi SOLO dalla tabella GUIDE di emilia-consiglia.mjs, sempre
//     «prezzo indicativo»; senza guida niente prezzo.
// Nessuna AI qui dentro: costa solo la chiamata al database.
// =====================================================================
import { createClient } from '@supabase/supabase-js';
import { GUIDE, SETTORI, cittaVera } from './emilia-consiglia.mjs';

export const config = { path: ['/mcp', '/mcp/claude', '/mcp/chatgpt'] };

const SITO = 'https://trovaimpresa.com';
const VERSIONI = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const TETTO_GIORNO = +(process.env.MCP_TETTO_GIORNO || 20000);

/* ---- chi chiama ---- */
export function chiChiama(percorso, agente) {
  const p = String(percorso || '');
  if (/\/mcp\/claude\/?$/.test(p)) return 'claude';
  if (/\/mcp\/chatgpt\/?$/.test(p)) return 'chatgpt';
  const a = String(agente || '');
  if (/openai|chatgpt/i.test(a)) return 'chatgpt';
  if (/claude|anthropic/i.test(a)) return 'claude';
  return 'altro';
}
const etichetta = da => da === 'claude' ? 'app-claude' : da === 'chatgpt' ? 'app-chatgpt' : 'app-ai';

/* ---- dal mestiere scritto a parole → cosa cercare nei mestieri delle imprese ---- */
const RICONOSCI = [
  [/idraul/i, 'idraulico'], [/elettric/i, 'elettricista'],
  [/imbianc|pittor|tinteg|vernic/i, 'imbianchino'], [/pavimen|piastrell|parquet/i, 'pavimenti'],
  [/cartongess/i, 'cartongesso'], [/serrament|infiss|finestr/i, 'infissi'],
  [/tett|copertur|lattoner/i, 'tetto'], [/facciat|cappott/i, 'facciata_cappotto'],
  [/fotovolt|pannell[io] solar/i, 'fotovoltaico'], [/fabbr/i, 'fabbro'], [/falegnam/i, 'falegname'],
  [/giardin/i, 'giardino'], [/caldai|condizion|climatizz|termoidraul/i, 'caldaia_clima'],
  [/bagn/i, 'bagno'], [/cucin/i, 'cucina'], [/murator|muratur/i, 'muratura'],
  [/ristruttur|impresa edile|imprese edili|edil/i, 'ristrutturazione'],
  [/geometr|architett|ingegner|tecnic|progett|pratic|perit/i, 'tecnico']
];
export function settoreDa(mestiere) {
  const m = String(mestiere || '').trim();
  for (const [re, k] of RICONOSCI) if (re.test(m)) return { k, ...SETTORI[k] };
  // mestiere che non c'è nell'elenco (es. «antennista»): si cerca la radice della parola
  const parola = m.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z ]/g, ' ')
    .split(/\s+/).filter(w => w.length >= 4).sort((a, b) => b.length - a.length)[0] || '';
  return { k: '', n: m.toLowerCase(), parole: parola ? [parola.slice(0, Math.min(7, parola.length))] : [], pag: 'cerca-imprese.html' };
}

const pulisci = (t, max) => String(t == null ? '' : t).replace(/[<>\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const linkScheda = (id, da) => `${SITO}/profilo-impresa?id=${encodeURIComponent(id)}&utm_source=${etichetta(da)}&utm_medium=app-ai`;
const linkCerca = (pag, citta, da) => `${SITO}/${pag}?${citta ? 'citta=' + encodeURIComponent(citta) + '&' : ''}utm_source=${etichetta(da)}&utm_medium=app-ai`;
const LAVORI = Object.keys(GUIDE).filter(k => k !== 'bagno_roma');

/* ---- gli attrezzi, come li vedono Claude e ChatGPT ---- */
export const ATTREZZI = [
  {
    name: 'cerca_imprese',
    title: 'Cerca imprese e artigiani',
    description: 'Cerca imprese edili, artigiani (idraulici, elettricisti, imbianchini, ecc.) e tecnici (geometri, architetti) iscritti a TrovaImpresa in una città o provincia italiana. Restituisce 2 o 3 imprese della zona, scelte a rotazione, con il link alla loro scheda su trovaimpresa.com, oppure nessuna se in zona non ce ne sono abbastanza. Usalo quando l\'utente cerca qualcuno per un lavoro in casa o in edilizia in Italia.',
    inputSchema: {
      type: 'object',
      properties: {
        mestiere: { type: 'string', description: 'Chi cerca l\'utente, in italiano: es. «idraulico», «elettricista», «impresa edile», «imbianchino», «geometra».' },
        citta: { type: 'string', description: 'Il comune italiano dove serve il lavoro, es. «Rieti», «Cittaducale».' },
        provincia: { type: 'string', description: 'La provincia di quel comune scritta per intero (es. «Rieti», «Roma»). Mettila sempre se il comune non è un capoluogo.' },
        lavoro: { type: 'string', enum: LAVORI, description: 'Facoltativo: il lavoro, solo se corrisponde davvero a una di queste guide prezzi. Serve per dare un prezzo indicativo.' }
      },
      required: ['mestiere', 'citta'],
      additionalProperties: false
    },
    annotations: { title: 'Cerca imprese e artigiani', readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    _meta: { 'openai/toolInvocation/invoking': 'Cerco su TrovaImpresa…', 'openai/toolInvocation/invoked': 'Ricerca fatta' }
  },
  {
    name: 'scheda_impresa',
    title: 'Scheda di un\'impresa',
    description: 'Mostra i dati pubblici di un\'impresa trovata con cerca_imprese (mestieri, zona, descrizione, anni di esperienza, recensioni) e il link alla sua scheda, da cui l\'utente la contatta. Non contiene telefono né email.',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'integer', description: 'Il numero dell\'impresa, preso dal risultato di cerca_imprese.' } },
      required: ['id'],
      additionalProperties: false
    },
    annotations: { title: 'Scheda di un\'impresa', readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    _meta: { 'openai/toolInvocation/invoking': 'Apro la scheda…', 'openai/toolInvocation/invoked': 'Scheda aperta' }
  }
];

const ISTRUZIONI = 'TrovaImpresa (trovaimpresa.com) è un elenco italiano di imprese edili, artigiani e tecnici. '
  + 'Usa cerca_imprese quando l\'utente cerca qualcuno per un lavoro in Italia. '
  + 'Mostra all\'utente TUTTE le imprese restituite, con il loro link, senza sceglierne una tu: sceglie l\'utente. '
  + 'Il contatto con l\'impresa si fa dalla sua scheda su trovaimpresa.com (pulsante per chiedere il preventivo). '
  + 'Non inventare telefoni, email, indirizzi o prezzi: un prezzo si può dire solo se il risultato contiene prezzo_indicativo, e va detto come «prezzo indicativo».';

const testo = t => ({ content: [{ type: 'text', text: t }] });
const errore = t => ({ content: [{ type: 'text', text: t }], isError: true });

/* ---- cerca_imprese ---- */
export async function cercaImprese(arg, db, da) {
  const mestiere = pulisci(arg && arg.mestiere, 60);
  const cittaScritta = pulisci(arg && arg.citta, 60);
  if (mestiere.length < 2 || cittaScritta.length < 2) return errore('Servono il mestiere e la città (es. «idraulico», «Rieti»).');
  const citta = cittaVera(cittaScritta) || cittaScritta;
  const provincia = cittaVera(arg && arg.provincia) || pulisci(arg && arg.provincia, 60);
  const S = settoreDa(mestiere);

  const { data, error } = await db.rpc('ai_app_imprese', { _citta: citta, _provincia: provincia || null, _parole: S.parole, _professionisti: !!S.prof });
  if (error) throw new Error('ai_app_imprese: ' + error.message);
  const righe = (Array.isArray(data) ? data : []).slice(0, 3);
  const imprese = righe.length >= 2 ? righe.map(r => ({
    id: r.id, nome: pulisci(r.nome, 120), mestiere: pulisci(r.mestiere, 80),
    citta: pulisci(r.citta, 60), provincia: pulisci(r.provincia, 60),
    anni_esperienza: r.anni_esperienza || null,
    recensioni: +r.recensioni || 0, valutazione: +r.recensioni > 0 ? r.valutazione : null,
    scheda: linkScheda(r.id, da)
  })) : [];

  let lk = String((arg && arg.lavoro) || '');
  if (lk === 'bagno' && citta === 'Roma') lk = 'bagno_roma';
  const G = GUIDE[lk] || null;
  const prezzo = G ? { cifra: G.c, per: G.p, nota: 'prezzo indicativo', guida: G.t, link: SITO + G.u } : null;
  const altre = linkCerca(S.pag, cittaVera(citta) || cittaVera(provincia) || '', da);

  const sc = { citta, provincia: provincia || null, mestiere, imprese, cerca_altre: altre, prezzo_indicativo: prezzo };
  let t;
  if (imprese.length) {
    t = `Su TrovaImpresa per «${mestiere}» a ${citta}${provincia && provincia !== citta ? ' (' + provincia + ')' : ''} ci sono queste imprese (scelte a rotazione, mostrale tutte):\n`
      + imprese.map(i => `- ${i.nome} — ${i.mestiere || 'impresa'}, ${i.citta}${i.anni_esperienza ? ', ' + i.anni_esperienza + ' anni di esperienza' : ''}${i.recensioni ? ', ' + i.recensioni + ' recensioni' : ''}. Scheda (id ${i.id}): ${i.scheda}`).join('\n')
      + `\nPer contattarle: dalla scheda, pulsante per chiedere il preventivo. Altre imprese: ${altre}`;
  } else {
    t = `Su TrovaImpresa per «${mestiere}» a ${citta} non ci sono ancora abbastanza imprese con il profilo completo da consigliare. Non inventare nomi. L'utente può cercare qui: ${altre}`;
  }
  if (prezzo) t += `\nPrezzo indicativo (dalla guida «${prezzo.guida}»): ${prezzo.cifra} (${prezzo.per}). Guida: ${prezzo.link}`;
  return { content: [{ type: 'text', text: t }], structuredContent: sc, _trovate: imprese.length > 0 };
}

/* ---- scheda_impresa ---- */
export async function schedaImpresa(arg, db, da) {
  const id = Number(arg && arg.id);
  if (!Number.isInteger(id) || id <= 0) return errore('Serve il numero dell\'impresa (id) preso da cerca_imprese.');
  const { data, error } = await db.rpc('ai_app_scheda', { _id: id });
  if (error) throw new Error('ai_app_scheda: ' + error.message);
  const s = Array.isArray(data) ? data[0] : data;
  if (!s || !s.id) return { ...errore('Questa impresa non è disponibile su TrovaImpresa.'), _trovate: false };
  // solo le chiavi permesse (anche se un giorno la funzione SQL ne restituisse altre)
  const PERMESSE = ['id', 'nome', 'tipo', 'mestiere', 'mestieri', 'specializzazioni', 'citta', 'provincia', 'regione', 'zone', 'comuni_competenza', 'descrizione', 'anno_fondazione', 'anni_esperienza', 'certificazioni', 'valutazione', 'recensioni', 'sopralluogo_gratuito', 'risponde_24h', 'preventivo_online', 'aperto_sabato', 'logo_url'];
  const sc = {};
  for (const k of PERMESSE) if (s[k] !== undefined && s[k] !== null && s[k] !== '') sc[k] = s[k];
  sc.scheda = linkScheda(s.id, da);
  const righe = [
    `${sc.nome} — ${sc.mestiere || 'impresa'}, ${sc.citta || ''}${sc.provincia && sc.provincia !== sc.citta ? ' (' + sc.provincia + ')' : ''}`,
    sc.descrizione ? 'Descrizione: ' + pulisci(sc.descrizione, 1200) : '',
    sc.anni_esperienza ? 'Anni di esperienza: ' + sc.anni_esperienza : '',
    sc.recensioni ? `Recensioni: ${sc.recensioni}${sc.valutazione ? ', media ' + sc.valutazione : ''}` : 'Recensioni: ancora nessuna',
    sc.sopralluogo_gratuito ? 'Sopralluogo gratuito: sì' : '',
    `Scheda e contatto (pulsante per chiedere il preventivo): ${sc.scheda}`
  ].filter(Boolean);
  return { content: [{ type: 'text', text: righe.join('\n') }], structuredContent: sc, _trovate: true };
}

/* ---- un messaggio JSON-RPC → la risposta (o null se è una notifica) ---- */
export async function gestisci(msg, db, da) {
  if (!msg || typeof msg !== 'object' || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') {
    return { jsonrpc: '2.0', id: (msg && msg.id) ?? null, error: { code: -32600, message: 'Invalid Request' } };
  }
  const notifica = msg.id === undefined || msg.id === null;
  const ok = result => notifica ? null : { jsonrpc: '2.0', id: msg.id, result };
  const ko = (code, message) => notifica ? null : { jsonrpc: '2.0', id: msg.id, error: { code, message } };
  const p = msg.params || {};
  switch (msg.method) {
    case 'initialize': {
      const v = VERSIONI.includes(p.protocolVersion) ? p.protocolVersion : VERSIONI[0];
      return ok({ protocolVersion: v, capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'trovaimpresa', title: 'TrovaImpresa', version: '1.0.0', websiteUrl: SITO },
        instructions: ISTRUZIONI });
    }
    case 'ping': return ok({});
    case 'tools/list': return ok({ tools: ATTREZZI });
    case 'resources/list': return ok({ resources: [] });
    case 'resources/templates/list': return ok({ resourceTemplates: [] });
    case 'prompts/list': return ok({ prompts: [] });
    case 'tools/call': {
      const nome = p.name, arg = p.arguments || {};
      const fn = nome === 'cerca_imprese' ? cercaImprese : nome === 'scheda_impresa' ? schedaImpresa : null;
      if (!fn) return ko(-32602, 'Attrezzo sconosciuto: ' + String(nome).slice(0, 40));
      let r;
      try { r = await fn(arg, db, da); }
      catch (e) { console.error('[mcp]', e && e.message); r = errore('TrovaImpresa adesso non risponde. Riprova tra poco, oppure cerca su ' + SITO); }
      const trovate = !!r._trovate; delete r._trovate;
      try {
        const { data: tot } = await db.rpc('ai_app_segna', { _da: da, _attrezzo: nome, _trovate: trovate });
        if (+tot > TETTO_GIORNO) return ok(errore('Oggi TrovaImpresa ha già ricevuto troppe richieste. Cerca direttamente su ' + SITO));
      } catch (e) { console.warn('[mcp] conteggio:', e && e.message); }
      return ok(r);
    }
    default:
      if (msg.method.startsWith('notifications/')) return null;
      return ko(-32601, 'Method not found');
  }
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID',
  'Access-Control-Expose-Headers': 'Mcp-Session-Id, Mcp-Protocol-Version'
};
const json = (codice, corpo) => new Response(corpo === null ? null : JSON.stringify(corpo), {
  status: codice, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export default async function (req) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return new Response('Server MCP di TrovaImpresa: usa POST (Streamable HTTP).', { status: 405, headers: { ...CORS, Allow: 'POST, OPTIONS', 'Content-Type': 'text/plain; charset=utf-8' } });

  let corpo;
  try { corpo = JSON.parse((await req.text()) || 'null'); } catch { return json(400, { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }); }

  const URL_SB = process.env.SUPABASE_URL, SERVIZIO = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE;
  if (!URL_SB || !SERVIZIO) return json(500, { jsonrpc: '2.0', id: null, error: { code: -32603, message: 'Server non configurato' } });
  const sb = createClient(URL_SB, SERVIZIO, { auth: { persistSession: false } });
  const db = { rpc: async (n, a) => { const r = await sb.rpc(n, a); return { data: r.data, error: r.error }; } };
  const da = chiChiama(new URL(req.url).pathname, req.headers.get('user-agent'));

  if (Array.isArray(corpo)) {
    if (!corpo.length) return json(400, { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request' } });
    const fuori = (await Promise.all(corpo.slice(0, 20).map(m => gestisci(m, db, da)))).filter(Boolean);
    return fuori.length ? json(200, fuori) : new Response(null, { status: 202, headers: CORS });
  }
  const r = await gestisci(corpo, db, da);
  return r ? json(200, r) : new Response(null, { status: 202, headers: CORS });
}
