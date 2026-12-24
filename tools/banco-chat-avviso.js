/* Banco: l'avviso della chat col link segreto va solo all'email della richiesta (24 dic 2026).  node tools/banco-chat-avviso.js */
const Module = require('module'), path = require('path'); let DB, MAIL = [], n = 0, ko = 0;
const ok = (c, t) => { n++; if (!c) { ko++; console.log('ROSSA  ' + t); } };
const T = t => { const f = []; let uno, w; const q = { select: () => q, order: () => q, limit: () => q, like: () => q, gte: () => q, upsert: () => { w = 1; return q; }, eq(k, v) { f.push(r => String(r[k]) === String(v)); return q; }, maybeSingle() { uno = 1; return q; },
  then(a, b) { const r = w ? [] : (DB[t] || []).filter(x => f.every(g => g(x))); return Promise.resolve({ data: uno ? r[0] || null : r, error: null, count: 0 }).then(a, b); } }; return q; };
const vero = Module._load; Module._load = function (m, ...x) {
  if (m === '@supabase/supabase-js') return { createClient: () => ({ from: T, auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) } }) };
  if (/resend-riserva$/.test(m)) return async (u, o) => { MAIL.push(JSON.parse(o.body)); return { ok: true }; };
  return vero.call(this, m, ...x); };
process.env.RESEND_API_KEY = 'x'; const av = require(path.join(__dirname, '../netlify/functions/chat-avviso.js'));
const C = '1_lia@c.it_123456789012', TOK = '11111111-1111-1111-1111-111111111111', ora = new Date().toISOString();
const msg = (mittente, email) => ({ conversation_id: C, impresa_id: 1, cliente_nome: 'Lia', cliente_email: email, testo: 'Ciao', mittente, created_at: ora });
const va = async () => { MAIL = []; const r = await av.handler({ httpMethod: 'POST', headers: { authorization: 'Bearer k' }, body: JSON.stringify({ conv: C }) }); return JSON.parse(r.body).avviso; };
(async () => {
  for (const tab of ['preventivi', 'incarichi_richieste']) {
    DB = { imprese: [{ id: 1, user_id: 'u1', nome: 'Studio', email: 's@x.it', tipo: 'professionista' }], [tab]: [{ id: 5, chat_conv: C, token_cliente: TOK, email: 'lia@c.it', impresa_id: 1, professionista_id: 1 }] };
    DB.chat_messaggi = [msg('impresa', 'lia@c.it'), msg('cliente', 'lia@c.it')]; ok(await va() === 'mandato' && MAIL[0].to[0] === 'lia@c.it' && MAIL[0].html.includes(TOK), tab + ': al cliente col link');
    DB.chat_messaggi = [msg('impresa', 'x'), msg('cliente', 'ladro@x.it'), msg('cliente', 'lia@c.it')]; await va(); ok(MAIL.length === 1 && MAIL[0].to[0] === 'lia@c.it', tab + ': messaggio finto, va sempre al cliente vero');
  }
  DB.incarichi_richieste = []; DB.chat_messaggi = [msg('impresa', 'z'), msg('cliente', 'zoe@c.it')]; ok(await va() === 'mandato' && MAIL[0].to[0] === 'zoe@c.it' && /profilo-impresa/.test(MAIL[0].html), 'chat normale come prima');
  console.log(ko ? ko + ' rosse su ' + n : 'BANCO OK: ' + n + ' prove verdi'); process.exit(ko ? 1 : 0);
})();
