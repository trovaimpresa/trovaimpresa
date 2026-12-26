/* Banco dei tre tasti sulle richieste dei clienti (24 dic 2026).
   node tools/banco-richieste-esito.js
   Gira il codice VERO di richiesta-esito, richieste-2-giorni, richieste-promemoria e
   richiesta-pagina; finti solo database (coi filtri applicati) ed email. */
const Module = require('module'), path = require('path');
const F = p => path.join(__dirname, '..', 'netlify', 'functions', p);
let DB, MAIL, MAILOK = true;
const ORE = h => new Date(Date.now() - h * 36e5).toISOString();
function tabella(t) {
  const filtri = []; let op = 'select', dati, uno = false, lim = 1e9, opz = {};
  const righe = () => (DB[t] || []).filter(r => filtri.every(f => f(r)));
  const q = {
    select() { return q; }, order() { return q; }, limit(n) { lim = n; return q; },
    eq(k, v) { filtri.push(r => String(r[k]) === String(v)); return q; }, ilike(k, v) { filtri.push(r => String(r[k] || '').toLowerCase() === String(v).toLowerCase()); return q; },
    is(k, v) { filtri.push(r => (r[k] ?? null) === v); return q; }, not(k, o, v) { filtri.push(r => (r[k] ?? null) !== v); return q; },
    in(k, v) { filtri.push(r => v.map(String).includes(String(r[k]))); return q; },
    lt(k, v) { filtri.push(r => r[k] != null && r[k] < v); return q; }, gte(k, v) { filtri.push(r => r[k] != null && r[k] >= v); return q; },
    update(d) { op = 'update'; dati = d; return q; }, insert(d) { op = 'insert'; dati = d; return q; },
    upsert(d, o) { op = 'upsert'; dati = d; opz = o || {}; return q; }, delete() { op = 'delete'; return q; },
    maybeSingle() { uno = true; return q; }, single() { uno = true; return q; },
    then(a, b) {
      return Promise.resolve().then(() => {
        DB[t] = DB[t] || []; let r;
        if (op === 'update') { r = righe(); r.forEach(x => Object.assign(x, dati)); }
        else if (op === 'insert') { r = [Object.assign({}, dati)]; DB[t].push(r[0]); }
        else if (op === 'upsert') {
          const ks = String(opz.onConflict || 'id').split(','), c = DB[t].find(x => ks.every(k => String(x[k]) === String(dati[k])));
          if (c) { if (!opz.ignoreDuplicates) Object.assign(c, dati); r = [c]; } else { r = [Object.assign({}, dati)]; DB[t].push(r[0]); }
        } else r = righe().slice(0, lim);
        r = r.map(x => Object.assign({}, x));
        return { data: uno ? (r[0] || null) : r, error: null };
      }).then(a, b);
    }
  };
  return q;
}
const finto = { rpc: async () => ({ data: true, error: null }), from: tabella, auth: { getUser: async t => ({ data: { user: { tk1: { id: 'u1' }, tk2: { id: 'u2' } }[t] || null } }) } };
const vero = Module._load;
Module._load = function (n, ...x) {
  if (n === '@supabase/supabase-js') return { createClient: () => finto };
  if (n === '@netlify/functions') return { schedule: (c, h) => h };
  if (/resend-riserva$/.test(n)) return async (u, o) => { if (MAILOK) MAIL.push(JSON.parse(o.body)); return { ok: MAILOK, status: 500, text: async () => '' }; };
  if (/push-avvisi$/.test(n)) return { avvisaTelefoni: async () => {} };
  return vero.call(this, n, ...x);
};
process.env.SUPABASE_SERVICE_KEY = 'x'; process.env.RESEND_API_KEY = 'x';
const esitoF = require(F('richiesta-esito.js')), due = require(F('richieste-2-giorni.js')), prom = require(F('richieste-promemoria.js')), pag = require(F('richiesta-pagina.js'));
const TOK = '11111111-1111-1111-1111-111111111111', INC = '22222222-2222-2222-2222-222222222222';
function da_capo(p, i) {
  MAIL = []; MAILOK = true;
  const imp = (id, u, x) => Object.assign({ id, user_id: u, nome: 'Impresa ' + id, tipo: 'impresa', citta: 'Rieti', provincia: 'RI', email: 'imp' + id + '@x.it', is_test: false }, x);
  DB = { imprese: [imp(1, 'u1'), imp(2, 'u2'), imp(3, 'u3', { tipo: 'professionista' })], gest_dalsito: [], chat_messaggi: [],
    imprese_pubbliche: [imp(1, 'u1'), imp(5, 'x', { nome: 'Vicina', mestiere: 'Coperture e tetti' }), imp(6, 'x', { nome: 'Vicina due', mestiere: 'Ristrutturazione' })],
    preventivi: [Object.assign({ id: 10, impresa_id: 1, nome: 'Mario Rossi', email: 'mario@c.it', citta: 'Rieti', tipo_lavoro: 'Tetto', descrizione: 'Perde', created_at: ORE(5), arrivata_inviata_at: ORE(5), token_cliente: TOK }, p)],
    incarichi_richieste: i ? [Object.assign({ id: INC, professionista_id: 3, nome: 'Lia', email: 'lia@c.it', comune: 'Rieti', prestazione: 'CILA', stato: 'nuova', created_at: ORE(5), arrivata_inviata_at: ORE(5) }, i)] : [] };
}
const chiama = async (esito, o = {}) => { const r = await esitoF.handler({ httpMethod: 'POST', headers: { authorization: 'Bearer ' + (o.tk || 'tk1') }, body: JSON.stringify({ tab: o.tab || 'preventivi', id: o.id || '10', esito }) }); return Object.assign({ code: r.statusCode }, JSON.parse(r.body)); };
const P = () => DB.preventivi[0]; let n = 0, ko = 0;
const ok = (c, t) => { n++; if (!c) { ko++; console.log('ROSSA  ' + t); } };
(async () => {
  da_capo(); let r = await chiama('parlato');
  ok(r.ok && P().esito === 'parlato' && P().esito_il && P().visto_il, 'parlato si salva e la segna vista'); ok(!MAIL.length, 'parlato: nessuna email');
  ok(DB.gest_dalsito.length === 1 && DB.gest_dalsito[0].stato === 'vista', 'parlato: vista anche nel gestionale');
  P().created_at = ORE(60); await due._giro(); ok(!MAIL.length, 'parlato: dopo 2 giorni niente «non ti ha risposto»');
  P().visto_il = ORE(40); await prom._giro(); ok(!MAIL.length, 'parlato: niente promemoria');
  let g = JSON.parse((await pag.handler({ httpMethod: 'GET', queryStringParameters: { t: TOK } })).body);
  ok(g.esito === 'parlato' && !g.altre.length, 'pagina del cliente: parlato, niente altre imprese');
  r = await chiama('riapri'); ok(r.ok && P().esito === null, 'Cambia toglie l’esito');
  await due._giro(); ok(MAIL.length === 1, 'riaperta e vecchia di 2 giorni: le altre imprese partono');

  da_capo(); r = await chiama('non_posso');
  ok(r.ok && r.avvisato && MAIL.length === 1 && MAIL[0].to[0] === 'mario@c.it', 'non posso: una email al cliente');
  ok(/Vicina/.test(MAIL[0].html) && !/Impresa 1<\/div>/.test(MAIL[0].html), 'non posso: dentro ci sono le altre imprese, non lei');
  ok(!/imp5@|imp6@/.test(JSON.stringify(MAIL)), 'non posso: niente email alle altre imprese');
  g = JSON.parse((await pag.handler({ httpMethod: 'GET', queryStringParameters: { t: TOK } })).body); ok(g.esito === 'non_posso' && g.altre.length === 2, 'pagina del cliente: non può + altre');
  await chiama('riapri'); await chiama('non_posso'); ok(MAIL.length === 1, 'non posso due volte: l’email parte una volta sola');
  P().created_at = ORE(60); await chiama('riapri'); await due._giro(); ok(MAIL.length === 1, 'le altre imprese non arrivano due volte');

  da_capo({ alternative_inviate_at: ORE(5) }); r = await chiama('non_posso'); ok(MAIL.length === 1 && !/Vicina|Forum Edilizia/.test(MAIL[0].html), 'dal sito dell’impresa: avviso senza altre imprese');
  da_capo({ arrivata_inviata_at: null }); r = await chiama('non_posso'); ok(r.ok && !r.avvisato && !MAIL.length, 'richiesta di prima del giro nuovo: niente email');
  da_capo({ created_at: ORE(24 * 20) }); r = await chiama('non_posso'); ok(r.ok && !MAIL.length, 'richiesta di 20 giorni: niente email');
  da_capo(); MAILOK = false; r = await chiama('non_posso'); ok(r.ok && !r.avvisato && !P().non_posso_avviso_at && !P().alternative_inviate_at, 'email non partita: non risulta mandata');
  da_capo(); r = await chiama('non_posso', { tk: 'tk2' }); ok(r.code === 403 && !P().esito && !MAIL.length, 'un’altra impresa non può toccarla');
  r = await chiama('parlato', { tk: 'boh' }); ok(r.code === 401 && !P().esito, 'senza accesso: no');
  for (const x of [{ tab: 'imprese' }, { id: '10 or 1' }, { tab: 'constructor' }]) { r = await chiama('parlato', x); ok(r.code === 400, 'dati strani: ' + JSON.stringify(x)); }
  da_capo({ risposta_at: ORE(1) }); r = await chiama('non_posso'); ok(r.code === 409 && !MAIL.length, 'già risposto: no');
  da_capo({}, {}); DB.imprese[2].user_id = 'u1'; r = await chiama('parlato', { tab: 'incarichi_richieste', id: INC }); ok(r.ok && DB.incarichi_richieste[0].esito === 'parlato' && !DB.gest_dalsito.length, 'professionista: parlato');

  da_capo({ created_at: ORE(30), visto_il: ORE(26) }); await prom._giro();
  ok(MAIL.length === 1 && MAIL[0].to[0] === 'imp1@x.it' && /non hai ancora risposto/.test(MAIL[0].html), 'aperta da 26 ore: promemoria all’impresa'); await prom._giro(); ok(MAIL.length === 1, 'promemoria una volta sola');
  da_capo({ created_at: ORE(30) }); await prom._giro(); ok(MAIL.length === 1 && /non hai ancora aperto/.test(MAIL[0].html), 'mai aperta: il promemoria di prima');
  da_capo({ created_at: ORE(30), visto_il: ORE(3) }); await prom._giro(); ok(!MAIL.length, 'aperta da 3 ore: ancora niente');
  da_capo({ created_at: ORE(24 * 9), visto_il: ORE(26) }); await prom._giro(); ok(!MAIL.length, 'vecchia di 9 giorni: niente');
  da_capo({ created_at: ORE(30), visto_il: ORE(26) }); DB.gest_dalsito.push({ user_id: 'u1', preventivo_id: 10, stato: 'chiusa' }); await prom._giro(); ok(!MAIL.length, 'chiusa: niente promemoria');
  da_capo({ created_at: ORE(30), visto_il: ORE(26), chat_conv: 'k' }); DB.chat_messaggi.push({ id: 1, conversation_id: 'k', mittente: 'impresa' }); await prom._giro(); ok(!MAIL.length, 'ha scritto in chat: niente promemoria');
  console.log(ko ? ko + ' rosse su ' + n : 'BANCO OK: ' + n + ' prove verdi'); process.exit(ko ? 1 : 0);
})();
