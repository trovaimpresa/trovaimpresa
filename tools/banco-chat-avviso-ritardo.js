/* Banco: i messaggi scritti nella pausa di 30 minuti (26 dic 2026).  node tools/banco-chat-avviso-ritardo.js */
const Module = require('module'), path = require('path'); let DB, MAIL = [], MAILOK = true, n = 0, ko = 0;
const ok = (c, t) => { n++; if (!c) { ko++; console.log('ROSSA  ' + t); } }, MIN = m => new Date(Date.now() - m * 6e4).toISOString();
const T = t => { const f = []; let uno, d, op, lim = 1e9, giu; const q = { select: () => q, order(k, o) { giu = o && o.ascending === false; return q; }, limit(x) { lim = x; return q; }, like(k, v) { f.push(r => r[k].startsWith(v.replace('\\_%', '_'))); return q; },
  gte(k, v) { f.push(r => r[k] >= v); return q; }, lt(k, v) { f.push(r => r[k] < v); return q; }, eq(k, v) { f.push(r => String(r[k]) === String(v)); return q; }, maybeSingle() { uno = 1; return q; },
  update(x) { op = 'u'; d = x; return q; }, upsert(x) { op = 'p'; d = x; return q; },
  then(a, b) { DB[t] = DB[t] || []; let r; if (op === 'p') { const c = DB[t].find(x => x.conversation_id === d.conversation_id && x.verso === d.verso); c ? Object.assign(c, d) : DB[t].push(d); r = []; }
    else { r = DB[t].filter(x => f.every(g => g(x))); if (op) r.forEach(x => Object.assign(x, d)); if (giu) r = r.slice().sort((x, y) => x.created_at < y.created_at ? 1 : -1); r = r.slice(0, lim).map(x => ({ ...x })); }
    return Promise.resolve({ data: uno ? r[0] || null : r, error: null, count: r.length }).then(a, b); } }; return q; };
const vero = Module._load; Module._load = function (m, ...x) {
  if (m === '@supabase/supabase-js') return { createClient: () => ({ from: T }) };
  if (m === '@netlify/functions') return { schedule: (c, f) => f };
  if (/resend-riserva$/.test(m)) return async (u, o) => { if (MAILOK) MAIL.push(JSON.parse(o.body)); return { ok: MAILOK, status: 500, text: async () => '' }; };
  return vero.call(this, m, ...x); };
process.env.RESEND_API_KEY = 'x'; const rit = require('../netlify/functions/chat-avviso-ritardo.js');
const C = '1_lia@c.it_123456789012', TOK = '11111111-1111-1111-1111-111111111111';
const msg = (mittente, min, testo, letto = false) => ({ conversation_id: C, impresa_id: 1, cliente_nome: 'Lia', cliente_email: 'lia@c.it', testo, mittente, letto, created_at: MIN(min) });
const prepara = (verso, inviato, ...m) => { DB = { imprese: [{ id: 1, user_id: 'u1', nome: 'Edil', email: 'e@x.it', tipo: 'impresa' }], preventivi: [{ id: 5, chat_conv: C, token_cliente: TOK, email: 'lia@c.it', impresa_id: 1 }], incarichi_richieste: [],
  chat_avvisi: [{ conversation_id: C, verso, inviato_il: MIN(inviato) }], chat_messaggi: m }; };
const va = async () => { MAIL = []; await rit._giro(); return MAIL; };
(async () => {
  console.log = (l => (...a) => /chat-avviso-ritardo/.test(a[0]) || l(...a))(console.log); console.error = () => {};
  prepara('impresa', 40, msg('cliente', 41, 'uno'), msg('cliente', 35, 'giovedi alle 9'), msg('cliente', 33, 'grazie'));
  let m = await va(); ok(m.length === 1 && m[0].to[0] === 'e@x.it' && /giovedi alle 9/.test(m[0].html) && /grazie/.test(m[0].html) && !/>uno/.test(m[0].html), 'impresa: una email con i messaggi della pausa');
  ok((await va()).length === 0, 'il giro dopo non la rimanda');
  prepara('cliente', 40, msg('cliente', 50, 'x', true), msg('impresa', 41, 'a', true), msg('impresa', 35, 'arrivo alle 10'));
  m = await va(); ok(m.length === 1 && m[0].to[0] === 'lia@c.it' && m[0].html.includes(TOK) && /arrivo alle 10/.test(m[0].html), 'cliente: email col suo link');
  prepara('impresa', 20, msg('cliente', 10, 'x')); ok(!(await va()).length, 'dentro la pausa: niente');
  prepara('impresa', 40, msg('cliente', 35, 'x', true)); ok(!(await va()).length, 'gia letto: niente');
  prepara('impresa', 40, msg('cliente', 35, 'x'), msg('impresa', 34, 'ok')); ok(!(await va()).length, 'ha gia risposto: niente');
  prepara('impresa', 1500, msg('cliente', 1490, 'x')); ok(!(await va()).length, 'piu di 24 ore: niente');
  prepara('impresa', 40, msg('cliente', 35, 'x')); MAILOK = false; await va(); MAILOK = true; ok((await va()).length === 1, 'email non partita: riprova al giro dopo');
  prepara('impresa', 40, msg('cliente', 35, 'x')); for (let i = 0; i < 20; i++) DB.chat_avvisi.push({ conversation_id: '1_altro' + i, verso: 'impresa', inviato_il: MIN(5) }); ok(!(await va()).length, 'tetto di 20 al giorno');
  console.log(ko ? ko + ' rosse su ' + n : 'BANCO OK: ' + n + ' prove verdi'); process.exit(ko ? 1 : 0);
})();
