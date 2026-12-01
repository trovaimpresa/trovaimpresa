// BANCO promemoria del 25 per Lucia (1 dic 2026) — lucia-promemoria.js
// Finto Supabase (che APPLICA i filtri) + finto Resend.
// Uso: node tools/banco-lucia-promemoria.js          → deve dire ZERO difetti
//      node tools/banco-lucia-promemoria.js sabota   → ogni sabotaggio DEVE essere accusato
// Serve: npm i --no-save @supabase/supabase-js@2.39.8 @netlify/functions@2.8.1 pdf-lib@1.17.1
const path = require('path');
const fs = require('fs');
const Module = require('module');
const RADICE = path.join(__dirname, '..');

/* ---------------- finto Supabase ---------------- */
function nuovoDb(seed) {
  const T = JSON.parse(JSON.stringify(seed.tabelle));
  const uniche = { sito_lucia_invii: 'mese', email_una_volta: 'chiave', sito_impostazioni: 'chiave' };
  const log = [];
  function q(tab) {
    const f = []; let op = 'select', val = null, single = false, opz = {};
    const B = {
      select() { return B; },
      insert(v) { op = 'insert'; val = v; return B; },
      update(v) { op = 'update'; val = v; return B; },
      upsert(v, o) { op = 'upsert'; val = v; opz = o || {}; return B; },
      eq(c, v) { f.push(r => r[c] === v); return B; },
      in(c, v) { f.push(r => v.includes(r[c])); return B; },
      is(c, v) { f.push(r => (r[c] == null) === (v === null)); return B; },
      not(c, o, v) { f.push(r => !(o === 'is' && v === null ? r[c] == null : false)); return B; },
      gte(c, v) { f.push(r => r[c] >= v); return B; },
      lte(c, v) { f.push(r => r[c] <= v); return B; },
      lt(c, v) { f.push(r => r[c] < v); return B; },
      ilike(c, v) { f.push(r => String(r[c]).toLowerCase() === String(v).toLowerCase()); return B; },
      order() { return B; },
      maybeSingle() { single = true; return B; },
      then(ok, ko) { return Promise.resolve(esegui()).then(ok, ko); }
    };
    function esegui() {
      const rows = (T[tab] = T[tab] || []);
      const k = uniche[tab];
      if (op === 'insert') {
        const v = [].concat(val);
        if (seed.rotta && seed.rotta[tab]) return { data: null, error: { code: '42P01', message: 'tabella non c\'è' } };
        for (const x of v) if (k && rows.some(r => r[k] === x[k])) return { data: null, error: { code: '23505', message: 'doppione' } };
        v.forEach(x => rows.push(Object.assign({}, x))); log.push([tab, 'insert', v]);
        return { data: v, error: null };
      }
      if (op === 'upsert') {
        const x = val; const kk = opz.onConflict || k;
        const r = rows.find(y => y[kk] === x[kk]);
        if (r) Object.assign(r, x); else rows.push(Object.assign({}, x));
        log.push([tab, 'upsert', x]); return { data: [x], error: null };
      }
      const sel = rows.filter(r => f.every(fn => fn(r)));
      if (op === 'update') { sel.forEach(r => Object.assign(r, val)); log.push([tab, 'update', val, sel.length]); return { data: sel.map(r => ({ id: r.id, mese: r.mese })), error: null }; }
      if (single) return { data: sel[0] || null, error: null };
      return { data: sel, error: null };
    }
    return B;
  }
  return {
    T, log,
    from: q,
    rpc: async () => ({ data: null, error: null }),
    auth: {
      admin: { getUserById: async id => ({ data: { user: (seed.utenti || []).find(u => u.id === id) || null } }) },
      getUser: async tok => ({ data: { user: (seed.utenti || []).find(u => u.tok === tok) || null }, error: null })
    },
    storage: { from: () => ({ download: async () => ({ data: null }) }) }
  };
}

/* ---------------- finto Resend ---------------- */
let EMAIL = []; let RESEND_RISPOSTA = 200;
global.fetch = async (url, o) => {
  if (!/api\.resend\.com/.test(url)) throw new Error('fetch inatteso ' + url);
  const b = JSON.parse(o.body);
  if (RESEND_RISPOSTA !== 200) return { ok: false, status: RESEND_RISPOSTA, json: async () => ({ message: 'no' }) };
  EMAIL.push(b);
  return { ok: true, status: 200, json: async () => ({ id: 'em_' + EMAIL.length }) };
};

/* ---------------- moduli finti ---------------- */
let DB = null;
const caricaOrig = Module._load;
Module._load = function (req, parent, isMain) {
  if (req === '@supabase/supabase-js') return { createClient: () => DB };
  if (req === '@netlify/functions') return { schedule: (c, fn) => fn };
  return caricaOrig.apply(this, arguments);
};
process.env.SUPABASE_URL = 'https://finto'; process.env.SUPABASE_SERVICE_KEY = 'k'; process.env.RESEND_API_KEY = 'r';

/* ---------------- sabotaggi ---------------- */
const SAB = process.argv[2] === 'sabota';
const FILE_LIB = path.join(RADICE, 'netlify/functions/lib/pacchetto-lucia.js');
const FILE_FN = path.join(RADICE, 'netlify/functions/lucia-promemoria.js');
const SABOTAGGI = [
  { nome: 'doppio avviso (niente una-volta)', file: FILE_FN, da: "if (!(await unaVolta(db, 'lucia-promemoria-' + P.mese))) {", a: 'if (false) {' },
  { nome: 'mese sbagliato a cavallo d\'anno (UTC)', file: FILE_LIB, da: "timeZone: 'Europe/Rome'", a: "timeZone: 'UTC'" },
  { nome: 'avviso col mese pieno e a posto', file: FILE_FN, da: 'if (!righe.length) return null;', a: "if (!righe.length) righe.push('tutto bene');" },
  { nome: 'conta spese cancellate', file: FILE_LIB, da: "const { data: spese } = await db.from('gest_fatture_fornitori').select('id,da_controllare')\n    .eq('user_id', uid).eq('mestiere_id', rep.id).is('eliminato_il', null)", a: "const { data: spese } = await db.from('gest_fatture_fornitori').select('id,da_controllare')\n    .eq('user_id', uid).eq('mestiere_id', rep.id)" },
  { nome: 'chiave senza mese (un solo avviso per sempre)', file: FILE_FN, da: "'lucia-promemoria-' + P.mese", a: "'lucia-promemoria-'" },
  { nome: 'ignora le vendite', file: FILE_FN, da: 'if (!st.spese && !st.vendite)', a: 'if (!st.spese)' }
];

/* ---------------- dati ---------------- */
const UID = 'u-alex';
function seedBase(extra) {
  const s = {
    utenti: [{ id: UID, email: 'info@trovaimpresa.com' }, { id: 'u-altro', email: 'altro@x.it' }],
    tabelle: {
      gest_mestieri: [{ id: 'rep1', nome: 'TrovaImpresa', user_id: UID, eliminato_il: null }, { id: 'rep2', nome: 'trovaimpresa', user_id: 'u-altro', eliminato_il: null }],
      gest_fatture_fornitori: [], gest_fatture: [], gest_foto: [], email_una_volta: []
    }
  };
  (extra || []).forEach(([t, r]) => s.tabelle[t].push(Object.assign({ eliminato_il: null }, r)));
  return s;
}
const spesa = (id, data, o) => ['gest_fatture_fornitori', Object.assign({ id, user_id: UID, mestiere_id: 'rep1', data, importo: 10, da_controllare: false }, o || {})];
const ric = id => ['gest_foto', { spesa_id: id, user_id: UID }];
const vendita = (id, data) => ['gest_fatture', { id, user_id: UID, mestiere_id: 'rep1', data, numero: 1 }];
const il25 = (y, m) => new Date(Date.UTC(y, m - 1, 25, 5, 20));

/* ---------------- casi ---------------- */
const CASI = [
  { nome: 'mese vuoto → avviso «parte vuoto»', seed: [], ora: il25(2026, 12), email: 1, testo: 'parte vuoto', oggetto: 'non hai caricato spese' },
  { nome: 'mese pieno e a posto → niente', seed: [spesa('s1', '2026-12-03'), ric('s1')], ora: il25(2026, 12), email: 0 },
  { nome: 'solo vendite → niente', seed: [vendita('v1', '2026-12-10')], ora: il25(2026, 12), email: 0 },
  { nome: 'spese del mese prima non contano → vuoto', seed: [spesa('s1', '2026-11-30'), ric('s1')], ora: il25(2026, 12), email: 1, testo: 'parte vuoto' },
  { nome: 'spesa cancellata non conta → vuoto', seed: [spesa('s1', '2026-12-03', { eliminato_il: '2026-12-04' }), ric('s1')], ora: il25(2026, 12), email: 1, testo: 'parte vuoto' },
  { nome: 'spese di un altro utente non contano', seed: [['gest_fatture_fornitori', { id: 'x', user_id: 'u-altro', mestiere_id: 'rep2', data: '2026-12-03', da_controllare: false }]], ora: il25(2026, 12), email: 1, testo: 'parte vuoto' },
  { nome: '2 da controllare + 1 senza ricevuta', seed: [spesa('s1', '2026-12-03', { da_controllare: true }), ric('s1'), spesa('s2', '2026-12-04', { da_controllare: true }), ric('s2'), spesa('s3', '2026-12-05')], ora: il25(2026, 12), email: 1, testo: '2 spese sono da controllare', testo2: '1 spesa è senza ricevuta' },
  { nome: 'ricevuta nel cestino = senza ricevuta', seed: [spesa('s1', '2026-12-03'), ['gest_foto', { spesa_id: 's1', user_id: UID, eliminato_il: '2026-12-05' }]], ora: il25(2026, 12), email: 1, testo: '1 spesa è senza ricevuta' },
  { nome: 'a cavallo d\'anno: 31 dic 23:30 UTC = 1 gen Roma', seed: [spesa('s1', '2026-12-03'), ric('s1')], ora: new Date(Date.UTC(2026, 11, 31, 23, 30)), email: 1, testo: 'gennaio 2027' },
  { nome: 'lanciata due volte → una sola email', seed: [], ora: il25(2027, 1), email: 1, due: true },
  { nome: 'mesi diversi → un avviso ciascuno', seed: [], ora: il25(2027, 1), email: 2, poi: il25(2027, 2) },
  { nome: 'senza reparto → avviso', seed: [], togliReparto: true, ora: il25(2027, 3), email: 1, testo: 'Non trovo il reparto' },
  { nome: 'link ad Acquisti e solo ad Alex', seed: [], ora: il25(2027, 4), email: 1, testo: 'gestionale-sito.html#acq', soloAlex: true }
];

async function giro() {
  for (const k of Object.keys(require.cache)) if (k.includes('netlify/functions')) delete require.cache[k];
  const F = require(path.join(RADICE, "netlify/functions/lucia-promemoria.js"))._prova;
  const difetti = [];
  for (const c of CASI) {
    const sd = seedBase(c.seed);
    if (c.togliReparto) sd.tabelle.gest_mestieri = sd.tabelle.gest_mestieri.filter(r => r.user_id !== UID);
    DB = nuovoDb(sd); EMAIL = [];
    await F.handler({}, c.ora);
    if (c.due) await F.handler({}, c.ora);
    if (c.poi) await F.handler({}, c.poi);
    const tutto = EMAIL.map(e => e.subject + ' ' + e.html).join(' | ');
    const ko = [];
    if (EMAIL.length !== c.email) ko.push('email ' + EMAIL.length + ' invece di ' + c.email);
    if (c.testo && !tutto.includes(c.testo)) ko.push('manca «' + c.testo + '»');
    if (c.testo2 && !tutto.includes(c.testo2)) ko.push('manca «' + c.testo2 + '»');
    if (c.oggetto && !(EMAIL[0] && EMAIL[0].subject.includes(c.oggetto))) ko.push('oggetto sbagliato');
    if (c.soloAlex && !(EMAIL[0] && EMAIL[0].to.length === 1 && EMAIL[0].to[0] === 'info@trovaimpresa.com' && !EMAIL[0].cc)) ko.push('non solo ad Alex');
    if (ko.length) difetti.push(c.nome + ': ' + ko.join(', '));
  }
  return difetti;
}

(async () => {
  if (!SAB) {
    const d = await giro();
    console.log(d.length ? '❌ ' + d.length + ' difetti:\n - ' + d.join('\n - ') : '✅ ZERO difetti (' + CASI.length + ' casi)');
    process.exit(d.length ? 1 : 0);
  }
  let accusati = 0;
  for (const s of SABOTAGGI) {
    const orig = fs.readFileSync(s.file, 'utf8');
    if (orig.split(s.da).length !== 2) { console.log('⚠️ ancora non unica: ' + s.nome); continue; }
    fs.writeFileSync(s.file, orig.replace(s.da, s.a));
    let d;
    try { d = await giro(); } finally { fs.writeFileSync(s.file, orig); }
    if (d.length) { accusati++; console.log('✅ accusato: ' + s.nome + ' (' + d[0] + ')'); } else console.log('❌ NON accusato: ' + s.nome);
  }
  console.log(accusati + '/' + SABOTAGGI.length + ' sabotaggi accusati');
  process.exit(accusati === SABOTAGGI.length ? 0 : 1);
})();
