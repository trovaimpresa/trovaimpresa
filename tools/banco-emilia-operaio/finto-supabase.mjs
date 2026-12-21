// Finto @supabase/supabase-js per il banco di Emilia dell'app operaio.
// Il profilo dell'operaio (nome, impresa, tipo, permessi) lo sceglie il banco
// per ogni domanda in globalThis.__PROFILO(). Ogni scrittura finisce in
// globalThis.__SCRITTURE: l'unica permessa è il contatore emilia_operaio_messaggi.
globalThis.__SCRITTURE = globalThis.__SCRITTURE || [];
const P = () => (globalThis.__PROFILO ? globalThis.__PROFILO() : {});
function tabella(nome) {
  const p = P();
  if (nome === 'gest_membri') return [{ membro_id: 'u-op', impresa_id: 'u-capo', operatore_id: 'op-1', permessi: p.permessi || {}, stato: 'attivo' }];
  if (nome === 'gest_operatori') return [{ id: 'op-1', nome: p.nome || 'Ionut' }];
  if (nome === 'imprese') return [{ user_id: 'u-capo', nome_attivita: p.impresa || 'Edil Fontana Srl', nome: null, tipo: p.tipo || 'impresa' }];
  if (nome === 'emilia_operaio_messaggi') return [];
  throw new Error('finto: tabella sconosciuta ' + nome);
}
function costruttore(nome) {
  const filtri = []; let conta = false, uno = false, lim = null, op = 'select', valori = null;
  const b = {
    select(c, o) { if (o && o.count) conta = true; return b; },
    eq(c, v) { filtri.push(r => !(c in r) || String(r[c]) === String(v)); return b; },
    gte() { return b; }, limit(n) { lim = n; return b; },
    maybeSingle() { uno = true; return b; }, single() { uno = true; return b; },
    insert(v) { op = 'insert'; valori = v; globalThis.__SCRITTURE.push({ tabella: nome, op: 'insert', n: globalThis.__N && globalThis.__N() }); return b; },
    update(v) { op = 'update'; globalThis.__SCRITTURE.push({ tabella: nome, op: 'update' }); return b; },
    delete() { op = 'delete'; globalThis.__SCRITTURE.push({ tabella: nome, op: 'delete' }); return b; },
    upsert(v) { op = 'upsert'; globalThis.__SCRITTURE.push({ tabella: nome, op: 'upsert' }); return b; },
    then(ok, ko) {
      let res;
      try {
        if (op !== 'select') res = { data: null, error: null };
        else {
          let righe = tabella(nome).filter(r => filtri.every(f => f(r)));
          if (lim != null) righe = righe.slice(0, lim);
          res = conta ? { data: null, count: righe.length, error: null } : { data: uno ? (righe[0] || null) : righe, error: null };
        }
      } catch (e) { res = { data: null, error: { message: e.message } }; }
      return Promise.resolve(res).then(ok, ko);
    }
  };
  return b;
}
export function createClient() {
  return {
    auth: { getUser: async () => ({ data: { user: { id: 'u-op', email: 'operaio@prova.it' } }, error: null }) },
    from: costruttore
  };
}
