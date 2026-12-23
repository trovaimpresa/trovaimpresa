// BANCO dell'email di ogni mese di Studio Web (23 dic 2026)
// Finto Supabase + finto Resend: non parte nessuna email vera.
// Uso: node tools/banco-sito-email-mese.js          → ZERO difetti
//      node tools/banco-sito-email-mese.js sabota    → ogni sabotaggio DEVE essere accusato
// (@netlify/functions e supabase-js sono finti: non serve npm install)
const path = require('path'), fs = require('fs'), Module = require('module');
const FILE = path.join(__dirname, '..', 'netlify', 'functions', 'sito-email-mese.js');
const vero = Module._load;
Module._load = function (n, ...x) {
  if (n === '@netlify/functions') return { schedule: (c, h) => Object.assign(h, { cron: c }) };
  if (n === '@supabase/supabase-js') return { createClient: () => { throw new Error('niente database vero nel banco'); } };
  return vero.call(this, n, ...x);
};
function carica(cambia) {
  let c = fs.readFileSync(FILE, 'utf8');
  if (cambia) { const [a, b] = cambia; if (c.split(a).length !== 2) throw new Error('ancora non unica: ' + a); c = c.replace(a, () => b); }
  const m = new Module(FILE, null); m.filename = FILE; m.paths = Module._nodeModulePaths(path.dirname(FILE)); m._compile(c, FILE); return m.exports;
}
const S = (id, x) => Object.assign({ impresa_id: id, email: 'i' + id + '@prova.it', nome: 'Rossi & <b>Figli</b>', dominio: 'rossi.it', indirizzo: 'rossi', codice: '00000000-0000-4000-8000-00000000000' + id, visite: 95, tocchi: 2, richieste: 2, google: 6 }, x);
function finto(o) {
  const db = { invii: [], chiesto: null };
  const sb = {
    rpc: async (n, p) => { db.chiesto = [n, p]; if (o.rpcErr) return { error: { message: 'x' } };
      return { data: o.siti.filter(s => o.vecchiaLista || !db.invii.some(i => i.impresa_id === s.impresa_id && i.mese === p.p_mese)) }; },
    from: t => {
      const f = []; let op, v;
      const B = { select: () => (op = op || 'select', B), eq: (c, x) => (f.push(r => r[c] === x), B),
        insert: x => (op = 'insert', v = x, B), update: x => (op = 'update', v = x, B), delete: () => (op = 'delete', B),
        maybeSingle: async () => o.impErr ? { error: { message: 'x' } } : { data: o.valore == null ? null : { valore: o.valore } },
        then: (ok, ko) => Promise.resolve().then(() => {
          if (op === 'insert') { if (db.invii.some(i => i.impresa_id === v.impresa_id && i.mese === v.mese)) return { error: { message: 'doppia' } }; db.invii.push({ esito: 'in_corso', ...v }); }
          if (op === 'update') db.invii.filter(r => f.every(g => g(r))).forEach(r => Object.assign(r, v));
          if (op === 'delete') db.invii = db.invii.filter(r => !f.every(g => g(r)));
          return { error: null };
        }).then(ok, ko) };
      return B;
    }
  };
  return { sb, db };
}
async function prove(M) {
  const male = []; let n = 0; const ok = (c, t) => { n++; if (!c) male.push(t); };
  const posta = []; let risp = () => ({ ok: true, status: 200, text: async () => '' });
  global.fetch = async (u, o) => { const r = risp(posta.length); posta.push({ u, h: o.headers, b: JSON.parse(o.body) }); return r; };
  const l = console.log, e = console.error; console.log = console.error = () => {};
  const D = new Date('2027-01-01T07:00:00Z');
  try {
    ok(M._mesePrima(D) === '2026-12', 'gennaio -> dicembre dell\'anno prima');
    ok(M._mesePrima(new Date('2027-03-31T22:30:00Z')) === '2027-03', 'mezzanotte e mezza del 1 aprile a Roma -> marzo');
    for (const o of [{ valore: null }, { valore: 'spenta' }, { valore: 'forse' }, { valore: 'accesa', impErr: true }]) {
      const F = finto({ siti: [S(1)], ...o }); await M._giro(F.sb, 'k', D, 0); ok(posta.length === 0 && !F.db.invii.length, 'spenta non manda: ' + JSON.stringify(o)); posta.length = 0;
    }
    { const F = finto({ siti: [S(1)], valore: 'accesa', rpcErr: true }); const r = await M._giro(F.sb, 'k', D, 0); ok(r.errore === 'db', 'elenco che non risponde: errore detto'); }
    let F = finto({ siti: [S(1), S(2)], valore: 'accesa' });
    await M._giro(F.sb, 'k', D, 0);
    ok(posta.length === 2, 'accesa manda a tutti e due'); ok(F.db.chiesto && F.db.chiesto[1].p_mese === '2026-12', 'chiede il mese giusto');
    ok(posta[0] && posta[0].b.to[0] === 'i1@prova.it' && posta[1].b.html.includes('00000000002'), 'a ognuno la sua');
    ok(F.db.invii.every(i => i.esito === 'mandata'), 'segnate mandate');
    await M._giro(F.sb, 'k', D, 0); ok(posta.length === 2, 'il giro dopo non rimanda');
    posta.length = 0; F = finto({ siti: [S(1)], valore: 'accesa', vecchiaLista: true }); F.db.invii.push({ impresa_id: 1, mese: '2026-12' });
    await M._giro(F.sb, 'k', D, 0); ok(posta.length === 0, 'due giri insieme: una sola email');
    posta.length = 0; risp = i => i ? { ok: true, status: 200, text: async () => '' } : { ok: false, status: 429, text: async () => 'quota' };
    F = finto({ siti: [S(1), S(2)], valore: 'accesa' }); await M._giro(F.sb, 'k', D, 0);
    ok(F.db.invii.length === 1 && F.db.invii[0].impresa_id === 2, 'rifiutata: si libera solo quella'); await M._giro(F.sb, 'k', D, 0); ok(posta.length === 3 && F.db.invii.length === 2, 'rifiutata: si riprova');
    posta.length = 0; risp = () => { posta.push(0); throw new Error('timeout'); };
    F = finto({ siti: [S(1)], valore: 'accesa' }); await M._giro(F.sb, 'k', D, 0); await M._giro(F.sb, 'k', D, 0);
    ok(posta.length === 1 && F.db.invii[0].esito === 'incerta', 'senza risposta: mai due volte');
    const m = M._email(S(1), '2026-12');
    ok(m.oggetto === 'Il tuo sito a dicembre: 95 visite, 2 tocchi su Chiama e WhatsApp, 2 richieste', 'oggetto');
    ok(m.html.includes('Rossi &amp; &lt;b&gt;Figli') , 'nome messo al sicuro'); ok(m.html.includes('https://www.rossi.it/#agenda'), 'pulsante sul suo sito');
    ok(m.html.includes('<b>6</b> visite sono arrivate da Google'), 'riga Google'); ok(/niente-email\?sito=0{8}-/.test(m.html), 'link per togliersi');
    ok(!/Alessio|Alex|tel:/.test(m.html), 'niente nome e niente telefono');
    const u = M._email(S(1, { visite: 1, tocchi: 1, richieste: 1, google: 1 }), '2027-04');
    ok(u.oggetto === 'Il tuo sito ad aprile: 1 visita, 1 tocco su Chiama e WhatsApp, 1 richiesta', 'singolari e «ad aprile»'); ok(u.html.includes('visita è arrivata da Google'), 'una visita da Google');
    ok(M._email(S(1, { visite: 4, tocchi: 0, richieste: 0, google: 0 }), '2026-12').html.includes('Mese tranquillo'), 'mese fermo');
    ok(M._email(S(1, { visite: 12345 }), '2026-12').oggetto.includes('12.345'), 'punto delle migliaia');
    ok(M._email(S(1, { dominio: null }), '2026-12').html.includes('https://trovaimpresa.com/sito/rossi/#agenda'), 'senza dominio');
  } catch (x) { male.push('errore: ' + x.message); }
  console.log = l; console.error = e; return { n, male };
}
(async () => {
  if (process.argv[2] !== 'sabota') {
    const r = await prove(carica()); r.male.forEach(x => console.log('❌ ' + x));
    console.log(r.male.length ? r.male.length + ' DIFETTI' : 'ZERO difetti', 'su', r.n, 'prove'); process.exit(r.male.length ? 1 : 0);
  }
  const SAB = [["!== 'accesa'", "=== 'spenta'"], ['if (gia) continue;', ''], ["update({ esito: 'incerta' })", 'delete()'],
    ["await mia(sb.from('siti_email_mese').delete());", ''], ["m === 1 ? (a - 1) + '-12'", "m === 1 ? a + '-12'"], ["esc(r.nome)", 'r.nome'],
    ["timeZone: 'Europe/Rome'", "timeZone: 'UTC'"], ["m[0] === 'a'", "m[0] === 'x'"], ["if (error) { console.error('sito-email-mese: lista'", "if (false) { console.error('sito-email-mese: lista'"]];
  let ciechi = 0;
  for (const s of SAB) { const r = await prove(carica(s)); if (!r.male.length) { ciechi++; console.log('❌ NON accusato: ' + s[0]); } }
  console.log(SAB.length - ciechi + ' sabotaggi accusati su ' + SAB.length); process.exit(ciechi ? 1 : 0);
})();
