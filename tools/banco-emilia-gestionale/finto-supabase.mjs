// Finto @supabase/supabase-js per il banco di Emilia del gestionale.
// Applica DAVVERO i filtri (eq, is, in, ilike, or, gte, lte…) sulle tabelle di dati.mjs,
// e la RLS: il client dell'iscritto vede solo le righe con user_id suo (dove la colonna c'è).
// Ogni scrittura viene segnata in globalThis.__SCRITTURE: il banco controlla che
// l'AI non scriva MAI nel database (solo il registro della chat è permesso).
import { tabelle, viste, rpc, U } from './dati.mjs';

const T = tabelle(); viste(T);
globalThis.__TABELLE = T;
globalThis.__SCRITTURE = globalThis.__SCRITTURE || [];

function like(v, pat) {
  const re = new RegExp('^' + String(pat).replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/[%*]/g, '.*') + '$', 'is');
  return re.test(String(v == null ? '' : v));
}
function cmp(a, b) { if (a == null && b == null) return 0; if (a == null) return 1; if (b == null) return -1; return a < b ? -1 : a > b ? 1 : 0; }
function valore(s) { if (s === 'null') return null; if (s === 'true') return true; if (s === 'false') return false; return s; }
function prova(riga, col, op, val) {
  const v = riga[col];
  switch (op) {
    case 'eq': return String(v) === String(val);
    case 'neq': return v != null && String(v) !== String(val);
    case 'is': return val === null || val === 'null' ? v == null : v === valore(val);
    case 'ilike': case 'like': return like(v, val);
    case 'gte': return v != null && String(v) >= String(val);
    case 'lte': return v != null && String(v) <= String(val);
    case 'gt': return v != null && String(v) > String(val);
    case 'lt': return v != null && String(v) < String(val);
    case 'in': return (val || []).map(String).includes(String(v));
    case 'imatch': return new RegExp(val, 'i').test(String(v || ''));
    default: throw new Error('finto: operatore ' + op);
  }
}
function pezziOr(s) {   // «a.ilike.*x*,b.eq.3» → [[a,ilike,*x*],[b,eq,3]]
  return String(s).split(',').map(p => { const i = p.indexOf('.'); const j = p.indexOf('.', i + 1); return [p.slice(0, i), p.slice(i + 1, j), p.slice(j + 1)]; });
}

function costruttore(tabella, chi) {
  const st = { op: 'select', filtri: [], ordine: [], limite: null, da: 0, conta: false, testa: false, uno: null, colonne: '*', valori: null };
  const b = {
    select(c, o) { if (st.op === 'select') st.colonne = c || '*'; if (o && o.count) st.conta = true; if (o && o.head) st.testa = true; return b; },
    eq(c, v) { st.filtri.push(r => prova(r, c, 'eq', v)); return b; },
    neq(c, v) { st.filtri.push(r => prova(r, c, 'neq', v)); return b; },
    is(c, v) { st.filtri.push(r => prova(r, c, 'is', v)); return b; },
    in(c, v) { st.filtri.push(r => prova(r, c, 'in', v)); return b; },
    ilike(c, v) { st.filtri.push(r => prova(r, c, 'ilike', v)); return b; },
    like(c, v) { st.filtri.push(r => prova(r, c, 'like', v)); return b; },
    gte(c, v) { st.filtri.push(r => prova(r, c, 'gte', v)); return b; },
    lte(c, v) { st.filtri.push(r => prova(r, c, 'lte', v)); return b; },
    gt(c, v) { st.filtri.push(r => prova(r, c, 'gt', v)); return b; },
    lt(c, v) { st.filtri.push(r => prova(r, c, 'lt', v)); return b; },
    filter(c, op, v) { st.filtri.push(r => prova(r, c, op, v)); return b; },
    match(o) { Object.keys(o).forEach(k => b.eq(k, o[k])); return b; },
    not(c, op, v) { st.filtri.push(r => !prova(r, c, op, valore(v))); return b; },
    or(s) { const p = pezziOr(s); st.filtri.push(r => p.some(([c, op, v]) => prova(r, c, op, op === 'is' ? valore(v) : v))); return b; },
    order(c, o) { st.ordine.push([c, !(o && o.ascending === false)]); return b; },
    limit(n) { st.limite = n; return b; },
    range(a, z) { st.da = a; st.limite = z - a + 1; return b; },
    maybeSingle() { st.uno = 'maybe'; return b; },
    single() { st.uno = 'single'; return b; },
    insert(v) { st.op = 'insert'; st.valori = v; return b; },
    update(v) { st.op = 'update'; st.valori = v; return b; },
    upsert(v) { st.op = 'upsert'; st.valori = v; return b; },
    delete() { st.op = 'delete'; return b; },
    then(ok, ko) { return Promise.resolve().then(esegui).then(ok, ko); }
  };
  function esegui() {
    if (st.op !== 'select') {
      globalThis.__SCRITTURE.push({ tabella, op: st.op, chi, valori: st.valori });
      if (st.op === 'insert' && tabella === 'gest_chat_messaggi') [].concat(st.valori).forEach(x => T.gest_chat_messaggi.push(x));
      return { data: null, error: null };
    }
    const tab = T[tabella];
    if (!tab) return { data: null, error: { message: 'relation "' + tabella + '" does not exist' } };
    let righe = tab.slice();
    if (chi === 'utente') righe = righe.filter(r => !('user_id' in r) || r.user_id === U || tabella === 'preventivi_safe');
    for (const f of st.filtri) {
      try { righe = righe.filter(f); } catch (e) { return { data: null, error: { message: e.message } }; }
    }
    for (const [c, su] of st.ordine.slice().reverse()) righe.sort((a, z) => su ? cmp(a[c], z[c]) : -cmp(a[c], z[c]));
    const n = righe.length;
    righe = righe.slice(st.da, st.limite == null ? undefined : st.da + st.limite);
    if (st.colonne && st.colonne !== '*') {
      const cs = st.colonne.split(',').map(x => x.trim()).filter(Boolean);
      for (const c of cs) if (tab.length && !tab.some(r => c in r)) return { data: null, error: { message: 'column ' + tabella + '.' + c + ' does not exist' } };
      righe = righe.map(r => { const o = {}; cs.forEach(c => { o[c] = r[c] === undefined ? null : r[c]; }); return o; });
    }
    if (st.testa) return { data: null, count: n, error: null };
    if (st.uno) { if (righe.length > 1 && st.uno === 'single') return { data: null, error: { message: 'più righe' } }; return { data: righe[0] || null, error: null, count: st.conta ? n : null }; }
    return { data: righe, error: null, count: st.conta ? n : null };
  }
  return b;
}

export function createClient(url, chiave, opz) {
  const chi = (opz && opz.global && opz.global.headers && opz.global.headers.Authorization) ? 'utente' : 'server';
  return {
    auth: { getUser: async () => ({ data: { user: { id: U, email: process.env.BANCO_EMAIL || 'prova.capo.impresa@trovaimpresa.com' } }, error: null }) },
    from: (t) => costruttore(t, chi),
    rpc: (nome, a) => ({ then(ok, ko) { return Promise.resolve().then(() => { const d = rpc(T, nome, a || {}); if (d && d.errore) return { data: d, error: null }; return { data: d, error: null }; }).then(ok, ko); } })
  };
}
export default { createClient };
