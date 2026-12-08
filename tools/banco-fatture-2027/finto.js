// finto Supabase (filtri veri) + finto Stripe + finto fetch (Resend, Openapi)
const Module = require('module');
const DB = { tabelle: {} };
function T(n) { return DB.tabelle[n] = DB.tabelle[n] || []; }
let uid = 1;
function q(nome) {
  const st = { f: [], op: 'select', campi: null, val: null, single: false, maybe: false, sel: false, onConflict: null, ignore: false, ord: null, lim: null };
  const api = {
    select(c) { if (st.op === 'select') st.campi = c; else st.sel = true; return api; },
    eq(k, v) { st.f.push(r => String(r[k]) === String(v) && r[k] != null); return api; },
    is(k, v) { st.f.push(r => (r[k] == null) === (v === null)); return api; },
    gte(k, v) { st.f.push(r => r[k] != null && String(r[k]) >= String(v)); return api; },
    gt(k, v) { st.f.push(r => r[k] != null && r[k] > v); return api; },
    in(k, a) { st.f.push(r => a.map(String).includes(String(r[k]))); return api; },
    ilike(k, v) { const re = new RegExp('^' + String(v).replace(/\\([%_\\])/g, '$1').replace(/[.*+?^${}()|[\]]/g, '\\$&') + '$', 'i'); st.f.push(r => re.test(String(r[k] || ''))); return api; },
    not() { return api; },
    or(expr) { // solo la forma usata dal giro
      st.f.push(r => ['da_fare', 'attesa_dati', 'errore'].includes(r.stato) || (r.stato === 'inviata' && !r.email_cliente_il)); return api; },
    order() { return api; }, limit(n) { st.lim = n; return api; },
    maybeSingle() { st.maybe = true; return api; }, single() { st.single = true; return api; },
    update(v) { st.op = 'update'; st.val = v; return api; },
    insert(v) { st.op = 'insert'; st.val = v; return api; },
    upsert(v, o) { st.op = 'upsert'; st.val = v; st.onConflict = o && o.onConflict; st.ignore = o && o.ignoreDuplicates; return api; },
    then(ok, ko) { return Promise.resolve(esegui()).then(ok, ko); }
  };
  function esegui() {
    const t = T(nome);
    if (DB.check && DB.check[nome] && (st.op === 'insert' || st.op === 'upsert' || st.op === 'update')) {
      const prova = st.op === 'update' ? Object.assign({}, t.filter(r => st.f.every(f => f(r)))[0] || {}, st.val) : st.val;
      const e = DB.check[nome](prova); if (e) return { data: null, error: { message: e } };
    }
    if (st.op === 'insert') { const rows = [].concat(st.val).map(r => Object.assign({ id: r.id || ('id' + (uid++)) }, r)); t.push(...rows); return { data: st.sel ? rows : null, error: null }; }
    if (st.op === 'upsert') {
      const r = st.val; const keys = String(st.onConflict || 'id').split(',');
      const g = t.find(x => keys.every(k => String(x[k]) === String(r[k])));
      if (g) { if (!st.ignore) Object.assign(g, r); }
      else t.push(Object.assign({ id: 'id' + (uid++), token: require('crypto').randomUUID() }, r));
      return { data: null, error: null };
    }
    let rows = t.filter(r => st.f.every(f => f(r)));
    if (st.op === 'update') { rows.forEach(r => Object.assign(r, st.val)); return { data: st.sel ? rows.map(r => ({ id: r.id })) : null, error: null }; }
    if (st.lim) rows = rows.slice(0, st.lim);
    rows = rows.map(r => Object.assign({}, r));
    if (st.maybe || st.single) return { data: rows[0] || null, error: null };
    return { data: rows, error: null };
  }
  return api;
}
const client = { from: q, rpc: async (n, a) => (DB.rpc && DB.rpc[n] ? DB.rpc[n](a) : { data: null, error: { message: 'rpc ' + n } }), auth: { getUser: async () => DB.utente || { data: null, error: 'no' } } };
const orig = Module._load;
Module._load = function (r, p, i) {
  if (r === '@supabase/supabase-js') return { createClient: () => client };
  return orig.apply(this, arguments);
};
// fetch finto
const POSTA = [], OPENAPI = [];
DB.openapi = { invia: () => ({ ok: true, uuid: 'sdi-' + (uid++) }) };
global.fetch = async (url, o) => {
  o = o || {};
  if (/resend/.test(url)) { POSTA.push(JSON.parse(o.body)); return { ok: true, status: 200, text: async () => '' }; }
  if (/\/invoices_download\//.test(url)) return { ok: true, status: 200, arrayBuffer: async () => Buffer.from('%PDF-1.4 finto') };
  if (/\/invoices$/.test(url) && o.method === 'POST') { OPENAPI.push(o.body); const r = DB.openapi.invia(o.body); const corpo = r.ok ? { data: { uuid: r.uuid } } : { message: 'rifiutata' }; return { ok: r.ok, status: r.ok ? 200 : 422, json: async () => corpo, text: async () => JSON.stringify(corpo) }; }
  if (/invoices_notifications/.test(url)) return { ok: true, json: async () => ({ data: DB.notifiche || [] }) };
  if (/fattura-pubblicita-background/.test(url)) { DB.svegliate = (DB.svegliate || []).concat([JSON.parse(o.body).id]); return { ok: true }; }
  return { ok: true, status: 200, json: async () => ({}), text: async () => '' };
};
// Stripe finto
function stripeFinto() {
  const S = { subs: [], aggiornati: [], prossimo: {} };
  S.subscriptions = {
    list: async ({ status }) => ({ data: S.subs.filter(x => x.status === status).map(x => JSON.parse(JSON.stringify(x))), has_more: false }),
    retrieve: async id => JSON.parse(JSON.stringify(S.subs.find(x => x.id === id))),
    update: async (id, v) => { const x = S.subs.find(y => y.id === id); S.aggiornati.push([id, JSON.parse(JSON.stringify(v))]);
      if ('cancel_at_period_end' in v) x.cancel_at_period_end = v.cancel_at_period_end;
      if (v.metadata) for (const k in v.metadata) { if (v.metadata[k] === '') delete x.metadata[k]; else x.metadata[k] = v.metadata[k]; }
      return x; }
  };
  S.invoices = { retrieveUpcoming: async ({ subscription }) => ({ amount_due: S.prossimo[subscription] != null ? S.prossimo[subscription] : 2900 }) };
  return S;
}
process.env.SUPABASE_URL = 'https://finto.supabase.co'; process.env.SUPABASE_SERVICE_KEY = 'k';
process.env.RESEND_API_KEY = 're'; process.env.OPENAPI_SDI_TOKEN = 'tok'; process.env.OPENAPI_SDI_URL = 'https://invoice.openapi.com';
module.exports = { DB, T, POSTA, OPENAPI, stripeFinto, client };
