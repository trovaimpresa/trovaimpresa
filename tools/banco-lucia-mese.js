// BANCO «Manda a Lucia» automatico (1 dic 2026)
// Finto Supabase (che APPLICA i filtri) + finto Resend. Prova lucia-mese.js
// e manda-lucia.js (stesso pacchetto: lib/pacchetto-lucia.js).
// Uso: node tools/banco-lucia-mese.js          → deve dire ZERO difetti
//      node tools/banco-lucia-mese.js sabota    → ogni sabotaggio DEVE essere accusato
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
    storage: { from: () => ({ download: async p => ({ data: (seed.file || {})[p] ? { arrayBuffer: async () => Buffer.from(seed.file[p]) } : null }) }) }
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
const FILE_FN = path.join(RADICE, 'netlify/functions/lucia-mese.js');
const SABOTAGGI = [
  { nome: 'doppio invio: riprende anche «mandato»', file: FILE_FN, da: "const RIPRENDIBILI = ['senza_email', 'quota', 'errore'];", a: "const RIPRENDIBILI = ['senza_email', 'quota', 'errore', 'mandato'];" },
  { nome: 'mese sbagliato a cavallo d\'anno', file: FILE_LIB, da: 'const yy = m === 1 ? y - 1 : y,', a: 'const yy = y,' },
  { nome: 'email mancante: manda lo stesso', file: FILE_FN, da: 'if (!L.emailOk(lucia)) {', a: 'if (false) {' },
  { nome: 'senza copia ad Alex', file: FILE_FN, da: 'replyTo: ALEX, cc: ALEX', a: 'replyTo: ALEX' },
  { nome: 'mese vuoto: manda lo stesso a Lucia', file: FILE_LIB, da: "if ((!spese || !spese.length) && !vendite.length) return R(400", a: "if (false) return R(400" },
  { nome: 'il tasto a mano non scrive il registro', file: path.join(RADICE, 'netlify/functions/manda-lucia.js'), da: "if (x.http === 200 && !soloPdf && !prova && mese) {", a: "if (false) {" },
  { nome: 'prova va a Lucia', file: path.join(RADICE, 'netlify/functions/manda-lucia.js'), da: 'lucia: prova ? email : lucia', a: 'lucia: lucia' },
  { nome: 'ora di Roma ignorata (UTC)', file: FILE_LIB, da: "timeZone: 'Europe/Rome'", a: "timeZone: 'UTC'" },
  { nome: 'avviso ad Alex ogni volta', file: FILE_FN, da: 'if (!(await unaVolta(db, chiave))) return;', a: '' }
];

/* ---------------- dati ---------------- */
const UID = 'u-alex';
function seedBase(over) {
  return Object.assign({
    utenti: [{ id: UID, email: 'info@trovaimpresa.com', tok: 'TOK' }, { id: 'u-altro', email: 'altro@x.it', tok: 'TOK2' }],
    file: { [UID + '/fornitori/f1/a.pdf']: 'PDFRICEVUTA' },
    tabelle: {
      sito_impostazioni: [{ chiave: 'lucia_email', valore: 'lucia@studio.it' }],
      gest_mestieri: [{ id: 'rep1', nome: 'TrovaImpresa', user_id: UID, eliminato_il: null }, { id: 'rep2', nome: 'trovaimpresa', user_id: 'u-altro', eliminato_il: null }],
      gest_fatture_fornitori: [
        { id: 's1', user_id: UID, mestiere_id: 'rep1', fornitore_id: 'f1', data: '2026-12-15', importo: 12.2, eliminato_il: null },
        { id: 's2', user_id: UID, mestiere_id: 'rep1', fornitore_id: 'f1', data: '2027-01-02', importo: 5, eliminato_il: null },
        { id: 's3', user_id: UID, mestiere_id: 'rep1', fornitore_id: 'f1', data: '2026-11-30', importo: 7, eliminato_il: null }
      ],
      gest_fatture: [{ id: 'v1', user_id: UID, mestiere_id: 'rep1', anno: 2026, numero: 1, data: '2026-12-09', stato: 'pagata', cli_nome: 'Silvio', bollo: 0, eliminato_il: null }],
      gest_fatture_totali: [{ fattura_id: 'v1', totale_documento: 10 }],
      gest_fornitori: [{ id: 'f1', nome: 'Netlify', piva: '', provenienza: 'fuori' }],
      gest_foto: [{ spesa_id: 's1', user_id: UID, storage_path: UID + '/fornitori/f1/a.pdf', nome_file: 'a.pdf', eliminato_il: null }],
      gest_fatture_ricevute: [], gest_azienda: [{ user_id: UID, nome: 'Alessio Pinto', piva: '01285950570' }],
      sito_lucia_invii: [], email_una_volta: []
    }
  }, over || {});
}

/* ---------------- i casi ---------------- */
const difetti = [];
const ok = (cond, msg) => { if (!cond) difetti.push(msg); };
const G = s => new Date(s);
const nuovo = () => { for (const k of Object.keys(require.cache)) if (k.includes(path.join('netlify', 'functions'))) delete require.cache[k]; return require(FILE_FN)._prova; };
const nuovaMano = () => require(path.join(RADICE, 'netlify/functions/manda-lucia.js')).handler;
const aLucia = () => EMAIL.filter(e => e.to.includes('lucia@studio.it'));
const aAlexSolo = () => EMAIL.filter(e => e.to.includes('info@trovaimpresa.com'));
const reg = m => DB.T.sito_lucia_invii.find(r => r.mese === m);

async function casi() {
  let F;
  // 1. 1 gen 2027 alle 6:05 di Roma → dicembre 2026, una sola email a Lucia con copia ad Alex
  DB = nuovoDb(seedBase()); EMAIL = []; RESEND_RISPOSTA = 200; F = nuovo();
  await F.handler({}, G('2027-01-01T05:05:00Z'));
  ok(aLucia().length === 1, '1: a Lucia deve partire UNA email (partite ' + aLucia().length + ')');
  const e = aLucia()[0] || {};
  ok(/01\/12\/2026 al 31\/12\/2026/.test(e.subject || ''), '1: mese sbagliato a cavallo d\'anno: ' + e.subject);
  ok((e.cc || []).includes('info@trovaimpresa.com'), '1: manca la copia ad Alex');
  ok((e.attachments || []).length === 2, '1: allegati attesi 2 (PDF + ricevuta), sono ' + (e.attachments || []).length);
  ok(reg('2026-12') && reg('2026-12').stato === 'mandato', '1: registro non dice «mandato»');
  ok(DB.T.gest_fatture_fornitori.find(s => s.id === 's1').mandata_lucia_il, '1: spesa di dicembre non segnata mandata');
  ok(!DB.T.gest_fatture_fornitori.find(s => s.id === 's2').mandata_lucia_il, '1: segnata una spesa di gennaio');
  ok(!/2026-11/.test(JSON.stringify(e.html)) && !/30\/11\/2026/.test(e.html || ''), '1: dentro c\'è novembre');

  // 2. doppio invio: Netlify la rilancia (stesso giorno, poi il 2 e il 3) → niente di nuovo
  await F.handler({}, G('2027-01-01T05:06:00Z'));
  await F.handler({}, G('2027-01-02T05:05:00Z'));
  await F.handler({}, G('2027-01-03T05:05:00Z'));
  ok(aLucia().length === 1, '2: DOPPIO INVIO a Lucia (' + aLucia().length + ' email)');

  // 3. due lanci in parallelo
  DB = nuovoDb(seedBase()); EMAIL = []; F = nuovo();
  await Promise.all([F.handler({}, G('2027-01-01T05:05:00Z')), F.handler({}, G('2027-01-01T05:05:00Z')), F.handler({}, G('2027-01-01T05:05:01Z'))]);
  ok(aLucia().length === 1, '3: lanci in parallelo → ' + aLucia().length + ' email a Lucia');

  // 4. ora di Roma: 31 gen 23:30 UTC = 1 feb 00:30 a Roma → gennaio 2027
  DB = nuovoDb(seedBase()); EMAIL = []; F = nuovo();
  await F.handler({}, G('2027-01-31T23:30:00Z'));
  ok(reg('2027-01') && !reg('2026-12'), '4: ora di Roma: atteso gennaio 2027, registro ' + JSON.stringify(DB.T.sito_lucia_invii.map(r => r.mese)));

  // 5. email di Lucia mancante: niente a Lucia, avviso ad Alex UNA volta, poi riprova quando c'è
  DB = nuovoDb(seedBase()); DB.T.sito_impostazioni = []; EMAIL = []; F = nuovo();
  await F.handler({}, G('2027-01-01T05:05:00Z'));
  ok(EMAIL.filter(x => !x.to.includes('info@trovaimpresa.com')).length === 0, '5: senza email è partito qualcosa a qualcuno');
  ok(aAlexSolo().length === 1 && /manca la sua email/.test(aAlexSolo()[0].subject), '5: avviso ad Alex mancante');
  ok(reg('2026-12') && reg('2026-12').stato === 'senza_email', '5: registro non dice «senza_email»');
  await F.handler({}, G('2027-01-02T05:05:00Z'));
  ok(aAlexSolo().length === 1, '5: avviso ad Alex ripetuto (' + aAlexSolo().length + ')');
  DB.T.sito_impostazioni = [{ chiave: 'lucia_email', valore: 'lucia@studio.it' }];
  await F.handler({}, G('2027-01-03T05:05:00Z'));
  ok(aLucia().length === 1 && reg('2026-12').stato === 'mandato', '5: scritta l\'email, il 3 non è ripartito');

  // 6. mese vuoto: niente a Lucia, avviso ad Alex
  DB = nuovoDb(seedBase()); EMAIL = []; F = nuovo();
  await F.handler({}, G('2027-03-01T05:05:00Z'));
  ok(aLucia().length === 0, '6: mese vuoto mandato a Lucia');
  ok(reg('2027-02') && reg('2027-02').stato === 'vuoto', '6: registro non dice «vuoto»');
  ok(aAlexSolo().length === 1 && /vuoto/.test(aAlexSolo()[0].subject), '6: avviso del mese vuoto mancante');

  // 7. quota Resend finita il giorno 1 → riprova il 2
  DB = nuovoDb(seedBase()); EMAIL = []; F = nuovo(); RESEND_RISPOSTA = 429;
  await F.handler({}, G('2027-01-01T05:05:00Z'));
  ok(reg('2026-12').stato === 'quota', '7: quota non segnata');
  RESEND_RISPOSTA = 200;
  await F.handler({}, G('2027-01-02T05:05:00Z'));
  ok(aLucia().length === 1 && reg('2026-12').stato === 'mandato', '7: dopo la quota non è ripartito il 2');

  // 8. novembre 2026 e prima: NON automatico
  DB = nuovoDb(seedBase()); EMAIL = []; F = nuovo();
  await F.handler({}, G('2026-12-02T05:05:00Z'));
  ok(EMAIL.length === 0 && DB.T.sito_lucia_invii.length === 0, '8: novembre 2026 partito da solo');

  // 9. il tasto a mano manda dicembre intero → scrive «mandato» → il giorno 1 non riparte
  DB = nuovoDb(seedBase()); EMAIL = []; F = nuovo(); let H = nuovaMano();
  let rr = await H({ httpMethod: 'POST', headers: { authorization: 'Bearer TOK' }, body: JSON.stringify({ da: '2026-12-01', a: '2026-12-31' }) });
  ok(rr.statusCode === 200, '9: tasto a mano non riuscito ' + rr.body);
  ok(reg('2026-12') && reg('2026-12').stato === 'mandato' && reg('2026-12').origine === 'a_mano', '9: il tasto a mano non scrive il registro');
  await F.handler({}, G('2027-01-01T05:05:00Z'));
  ok(aLucia().length === 1, '9: mandato a mano e poi di nuovo in automatico (' + aLucia().length + ')');
  // un periodo che non è un mese intero (trimestre) non scrive il registro del mese
  DB = nuovoDb(seedBase()); EMAIL = []; H = nuovaMano();
  await H({ httpMethod: 'POST', headers: { authorization: 'Bearer TOK' }, body: JSON.stringify({ da: '2026-10-01', a: '2026-12-31' }) });
  ok(DB.T.sito_lucia_invii.length === 0, '9: un trimestre ha scritto il registro di un mese');

  // 10. invio di PROVA: solo all'email di chi chiama, niente segnato
  DB = nuovoDb(seedBase()); EMAIL = []; H = nuovaMano();
  rr = await H({ httpMethod: 'POST', headers: { authorization: 'Bearer TOK' }, body: JSON.stringify({ da: '2026-12-01', a: '2026-12-31', prova: true }) });
  ok(rr.statusCode === 200, '10: prova non riuscita ' + rr.body);
  ok(aLucia().length === 0 && EMAIL.length === 1 && EMAIL[0].to[0] === 'info@trovaimpresa.com' && /^\[PROVA\]/.test(EMAIL[0].subject), '10: la prova non è andata solo ad Alex: ' + JSON.stringify(EMAIL.map(x => x.to)));
  ok(DB.T.sito_lucia_invii.length === 0 && !DB.T.gest_fatture_fornitori.some(s => s.mandata_lucia_il), '10: la prova ha segnato qualcosa');

  // 11. il tasto a mano di uno che non è il fondatore → 403
  DB = nuovoDb(seedBase()); EMAIL = []; H = nuovaMano();
  rr = await H({ httpMethod: 'POST', headers: { authorization: 'Bearer TOK2' }, body: JSON.stringify({ da: '2026-12-01', a: '2026-12-31' }) });
  ok(rr.statusCode === 403 && EMAIL.length === 0, '11: un altro utente ha mandato a Lucia');

  // 12. in_corso fermo (funzione morta a metà) da 20 minuti → si riprende; da 2 minuti → no
  DB = nuovoDb(seedBase()); EMAIL = []; F = nuovo();
  DB.T.sito_lucia_invii.push({ mese: '2026-12', stato: 'in_corso', aggiornato_il: new Date(Date.now() - 2 * 60000).toISOString() });
  await F.handler({}, G('2027-01-01T05:05:00Z'));
  ok(aLucia().length === 0, '12: ripreso un in_corso fresco (doppio invio possibile)');
  DB.T.sito_lucia_invii[0].aggiornato_il = new Date(Date.now() - 20 * 60000).toISOString();
  await F.handler({}, G('2027-01-02T05:05:00Z'));
  ok(aLucia().length === 1, '12: in_corso fermo da 20 min non ripreso');
}

/* ---------------- giro ---------------- */
(async () => {
  if (!SAB) {
    await casi();
    console.log(difetti.length ? 'DIFETTI ' + difetti.length + ':\n - ' + difetti.join('\n - ') : 'ZERO difetti (12 casi)');
    process.exit(difetti.length ? 1 : 0);
  }
  let presi = 0;
  for (const s of SABOTAGGI) {
    const orig = fs.readFileSync(s.file, 'utf8');
    const n = orig.split(s.da).length - 1;
    if (n !== 1) { console.log('ANCORA NON UNICA (' + n + '): ' + s.nome); continue; }
    fs.writeFileSync(s.file, orig.replace(s.da, s.a));
    difetti.length = 0;
    try { await casi(); } catch (e) { difetti.push('eccezione ' + e.message); }
    fs.writeFileSync(s.file, orig);
    if (difetti.length) { presi++; console.log('ACCUSATO  ' + s.nome + '  → ' + difetti[0]); }
    else console.log('NON ACCUSATO  ' + s.nome);
  }
  console.log(presi + '/' + SABOTAGGI.length + ' sabotaggi accusati');
  process.exit(presi === SABOTAGGI.length ? 0 : 1);
})();
