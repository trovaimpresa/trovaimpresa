/* Banco dell'APPUNTAMENTO (26 dic 2026).   node tools/banco-appuntamento.js [cartella-foto] [--sabotaggi]
   Codice VERO di appuntamento, appuntamenti-promemoria, richiesta-pagina, richiesta-annulla; pagine VERE
   richiesta.html, i 3 pannelli, pannello-cliente.html e il gestionale in Chromium. Finti solo database (coi filtri),
   gettoni, email e telefoni. Il database vero si prova con tools/banco-appuntamento.sql. */
const Module = require('module'), path = require('path'), http = require('http'), fs = require('fs');
const SITO = path.join(__dirname, '..'), F = p => path.join(SITO, 'netlify', 'functions', p);
const FOTO = process.argv.slice(2).find(x => x[0] !== '-');
let DB, MAIL, TEL, MAILOK = true, ORA = null;
const val = (r, k) => k.split('->>').reduce((o, p) => o == null ? null : o[p], r);
function tabella(t) {
  const fi = []; let op = 'select', dati, uno = false, lim = 1e9;
  const su = (k, f) => { fi.push(r => f(val(r, k) ?? null)); return q; };
  const q = { select() { return q; }, order() { return q; }, limit(n) { lim = n; return q; },
    eq: (k, v) => su(k, x => String(x) === String(v)), ilike: (k, v) => su(k, x => String(x || '').toLowerCase() === String(v).toLowerCase()), is: (k, v) => su(k, x => x === v),
    not: (k, o, v) => su(k, x => x !== v), in: (k, v) => su(k, x => v.map(String).includes(String(x))), or: () => q,
    lt: (k, v) => su(k, x => x != null && x < v), gte: (k, v) => su(k, x => x != null && x >= v),
    filter: (k, o, v) => su(k, x => x != null && (o === 'eq' ? String(x) === String(v) : o === 'gte' ? x >= v : false)),
    update(d) { op = 'update'; dati = d; return q; }, insert(d) { op = 'insert'; dati = d; return q; }, upsert(d) { op = 'insert'; dati = d; return q; }, delete() { op = 'delete'; return q; },
    maybeSingle() { uno = true; return q; }, single() { uno = true; return q; },
    then(a, b) { return Promise.resolve().then(() => {
      DB[t] = DB[t] || []; let r = DB[t].filter(x => fi.every(f => f(x)));
      if (op === 'update') r.forEach(x => Object.assign(x, dati));
      else if (op === 'insert') { if (dati.chiave && DB[t].some(x => x.chiave === dati.chiave)) return { data: null, error: { code: '23505', message: 'dup' } }; r = [Object.assign({}, dati)]; DB[t].push(r[0]); }
      else if (op === 'delete') DB[t] = DB[t].filter(x => !r.includes(x));
      r = r.slice(0, lim).map(x => JSON.parse(JSON.stringify(x))); return { data: uno ? r[0] || null : r, count: r.length, error: null };
    }).then(a, b); } };
  return q;
}
const finto = { from: tabella, rpc: async () => ({ data: true, error: null }), storage: { from: () => ({ remove: async () => ({}) }) }, auth: { getUser: async t => ({ data: { user: { tk1: { id: 'u1' }, tk2: { id: 'u2' } }[t] || null } }) } };
const vero = Module._load;
Module._load = function (n, ...x) {
  if (n === '@supabase/supabase-js') return { createClient: () => finto };
  if (n === '@netlify/functions') return { schedule: (c, h) => h };
  if (/resend-riserva$/.test(n)) return async (u, o) => { if (MAILOK) MAIL.push(JSON.parse(o.body)); return { ok: MAILOK, status: 500, text: async () => '' }; };
  if (/push-avvisi$/.test(n)) return { avvisaTelefoni: async (s, u, campo, m) => { TEL.push(Object.assign({ u, campo }, m)); return 1; } };
  return vero.call(this, n, ...x);
};
process.env.SUPABASE_SERVICE_KEY = 'x'; process.env.RESEND_API_KEY = 'x';
const log = console.log; console.log = (...a) => { if (!/^\[appuntamenti/.test(String(a[0]))) log(...a); }; console.error = () => {};
const carica = p => { delete require.cache[require.resolve(F(p))]; return require(F(p)); };
const ap = require(F('lib/appuntamenti.js')); let mossa = carica('appuntamento.js'), prom = carica('appuntamenti-promemoria.js'), pag = carica('richiesta-pagina.js'), ann = carica('richiesta-annulla.js');
const T1 = '11111111-1111-1111-1111-111111111111', T2 = '22222222-2222-2222-2222-222222222222', T3 = '33333333-3333-3333-3333-333333333333', INC = '44444444-4444-4444-4444-444444444444';
const G = n => ap.piuGiorni(ap.roma().giorno, n), ORE = h => new Date(Date.now() - h * 36e5).toISOString();
function da_capo(p, i) {
  MAIL = []; TEL = []; MAILOK = true;
  const imp = (id, u, x) => Object.assign({ id, user_id: u, nome: 'Impresa ' + id, nome_attivita: 'Impresa ' + id, tipo: 'impresa', citta: 'Rieti', provincia: 'RI', email: 'imp' + id + '@x.it' }, x);
  DB = { imprese: [imp(1, 'u1', { nome_attivita: 'Edil Rossi' }), imp(2, 'u2'), imp(3, 'u1', { tipo: 'professionista', nome_attivita: 'Studio Neri' })], imprese_pubbliche: [], chat_messaggi: [], email_una_volta: [], gest_dalsito: [],
    preventivi: [Object.assign({ id: 10, impresa_id: 1, nome: 'Mario Bianchi', email: 'mario@c.it', citta: 'Rieti', tipo_lavoro: 'Rifare il bagno', descrizione: 'Togliere la vasca.', created_at: ORE(5), arrivata_inviata_at: ORE(5), token_cliente: T1, contatto: 'telefono', appuntamento: null, risposta_at: null, esito: null }, p),
      { id: 11, impresa_id: 1, nome: 'Senza email', email: '', token_cliente: T3, appuntamento: null, created_at: ORE(5) }],
    incarichi_richieste: [Object.assign({ id: INC, professionista_id: 3, nome: 'Lia', email: 'lia@c.it', comune: 'Rieti', prestazione: 'CILA', stato: 'nuova', created_at: ORE(5), token_cliente: T2, appuntamento: null, risposta_at: null, esito: null }, i)] };
}
const P = () => DB.preventivi[0], I = () => DB.incarichi_richieste[0];
const post = async (b, tk) => { const r = await mossa.handler({ httpMethod: 'POST', headers: tk ? { authorization: 'Bearer ' + tk } : {}, body: JSON.stringify(b) }); return Object.assign({ code: r.statusCode }, JSON.parse(r.body)); };
const impr = (a, x, tk) => post(Object.assign({ tab: 'preventivi', id: '10', a }, x), tk === undefined ? 'tk1' : tk), cli = (a, x) => post(Object.assign({ t: T1, a }, x));
const get = async t => JSON.parse((await pag.handler({ httpMethod: 'GET', queryStringParameters: { t } })).body);
const A = x => Object.assign({ stato: 'fissato', giorno: G(5), ora: '09:30', dove: 'Via Roma 12', da: 'cliente', il: ORE(30), oggi: G(-2), n: 1 }, x);
const a_chi = () => MAIL.map(m => m.to[0]).sort().join(' ');
let n = 0, ko = 0; const ok = (c, t) => { n++; if (!c) { ko++; log('ROSSA  ' + t); } };

async function server() {
  da_capo({ esito: 'non_posso' }); let r = await impr('proponi', { giorno: G(5), ora: '09:30' });
  ok(r.ok && P().appuntamento.stato === 'proposto' && r.avvisato, 'propone'); ok(P().risposta_at && P().stato === 'risposto' && !P().esito && P().visto_il, 'proporre vale come risposta');
  ok(a_chi() === 'imp1@x.it mario@c.it', 'propone: email a tutti e due'); ok(!TEL.length, 'propone lui: niente avviso sul suo telefono');
  const mc = MAIL.find(m => m.to[0] === 'mario@c.it'); ok(mc.html.includes('/richiesta?t=' + T1) && mc.html.includes(ap.quando(P().appuntamento)), 'email al cliente: il suo link, giorno e ora'); ok(!MAIL.find(m => m.to[0] === 'imp1@x.it').html.includes(T1), 'il codice del cliente non va all’impresa');
  let g = await get(T1); ok(g.appuntamento.vivo && g.appuntamento.stato === 'proposto' && g.risposto && !g.altre.length && !g.puoAnnullare && !g.conVia, 'pagina: c’è la proposta, niente altre imprese');
  ok(JSON.parse((await ann.handler({ httpMethod: 'POST', body: JSON.stringify({ t: T1 }) })).body).error, 'con l’appuntamento la richiesta non si annulla');
  r = await impr('proponi', { giorno: G(5), ora: '09:30' }); ok(r.code === 409, 'stessa proposta due volte: no');
  MAIL = []; r = await cli('va_bene', { giorno: G(5), ora: '10:30', dove: 'Via Roma 12' }); ok(r.code === 409 && P().appuntamento.stato === 'proposto', 'sì a un’ora che non è più quella: no');
  r = await cli('va_bene', { giorno: G(5), ora: '09:30', dove: ' ' }); ok(r.code === 400, 'senza indirizzo: no'); r = await cli('va_bene', { giorno: G(5), ora: '09:30', dove: 'www.truffa.com via' }); ok(r.code === 400, 'link nell’indirizzo: no'); ok(!MAIL.length, 'sbagli: nessuna email');
  r = await cli('va_bene', { giorno: G(5), ora: '09:30', dove: 'Via <b>Roma</b> 12' }); ok(r.ok && P().appuntamento.stato === 'fissato' && a_chi() === 'imp1@x.it mario@c.it', 'va bene: fissato, email a tutti e due');
  ok(!MAIL.some(m => /<b>Roma/.test(m.html)), 'l’indirizzo non diventa codice'); ok(TEL.length === 1 && TEL[0].u === 'u1' && TEL[0].campo === 'richieste' && !JSON.stringify(TEL).includes(T1), 'va bene: avviso sul telefono dell’impresa');
  r = await cli('va_bene', { giorno: G(5), ora: '09:30', dove: 'Via Roma 12' }); ok(r.code === 409, 'va bene due volte: no');
  MAIL = []; r = await impr('proponi', { giorno: G(6), ora: '15:00' }); ok(r.ok && P().appuntamento.stato === 'proposto' && P().appuntamento.dove && /spostare/.test(MAIL.find(m => m.to[0] === 'mario@c.it').subject), 'l’impresa sposta: il cliente deve ridire di sì, l’indirizzo resta');
  MAIL = []; TEL = []; r = await cli('altro', { giorno: G(8), quando: 'sera' }); ok(r.code === 400, 'né mattina né pomeriggio: no'); r = await cli('altro', { giorno: G(-1), quando: 'mattina' }); ok(r.code === 400, 'giorno passato: no');
  r = await cli('altro', { giorno: G(8), quando: 'pomeriggio' }); ok(r.ok && P().appuntamento.stato === 'altro_giorno' && P().appuntamento.vuole.giorno === G(8) && MAIL.length === 2 && TEL.length === 1, 'non posso: altro giorno, avvisati');
  r = await cli('va_bene', { giorno: G(6), ora: '15:00', dove: 'Via Roma 12' }); ok(r.code === 409, 'dopo «non posso» il vecchio giorno non si conferma');
  r = await impr('proponi', { giorno: G(8), ora: '15:30' }); ok(r.ok && !P().appuntamento.vuole, 'sceglie l’ora: nuova proposta');
  MAIL = []; TEL = []; r = await cli('annulla'); ok(r.ok && P().appuntamento.stato === 'annullato' && MAIL.length === 2 && TEL.length === 1, 'annulla il cliente'); g = await get(T1); ok(!g.appuntamento.vivo, 'pagina: annullato');
  r = await cli('annulla'); ok(r.code === 409, 'annulla due volte: no'); r = await impr('proponi', { giorno: G(9), ora: '08:00' }); ok(r.ok, 'dopo l’annullo si può proporre ancora');
  MAIL = []; TEL = []; r = await impr('annulla'); ok(r.ok && MAIL.length === 2 && !TEL.length, 'annulla l’impresa');

  da_capo(); for (const [x, t] of [[{ giorno: G(-1), ora: '10:00' }, 'ieri'], [{ giorno: G(0), ora: '00:00' }, 'oggi ma già passata'], [{ giorno: '2027-02-31', ora: '10:00' }, '31 febbraio'], [{ giorno: G(5), ora: '25:00' }, 'ora 25'], [{ giorno: G(5) }, 'senza ora'], [{ giorno: G(400), ora: '10:00' }, 'fra più di un anno']]) { r = await impr('proponi', x); ok(r.code === 400 && !P().appuntamento, 'no: ' + t); }
  r = await impr('proponi', { giorno: G(5), ora: '09:30' }, 'tk2'); ok(r.code === 403 && !P().appuntamento, 'un’altra impresa: no'); r = await impr('proponi', { giorno: G(5), ora: '09:30' }, null); ok(r.code === 401, 'senza accesso: no');
  r = await impr('va_bene', { giorno: G(5), ora: '09:30' }); ok(r.code === 400, 'l’impresa non può dire di sì al posto del cliente'); r = await cli('proponi', { giorno: G(5), ora: '09:30' }); ok(r.code === 400, 'il cliente non propone');
  r = await impr('proponi', { giorno: G(5), ora: '09:30', id: '11' }); ok(r.code === 400 && /email/.test(r.error), 'cliente senza email: lo dice'); r = await post({ t: 'boh', a: 'annulla' }); ok(r.code === 404, 'codice finto: no');
  for (const x of [{ tab: 'imprese' }, { tab: 'constructor' }, { id: '10 or 1' }]) { r = await impr('annulla', x); ok(r.code === 400, 'dati strani: ' + JSON.stringify(x)); } ok(!MAIL.length, 'tutti i no: nessuna email');
  MAILOK = false; r = await impr('proponi', { giorno: G(5), ora: '09:30' }); ok(r.ok && r.avvisato === false, 'email non partita: lo dice');
  da_capo({ appuntamento: A({ oggi: G(0), n: 12 }) }); r = await cli('annulla'); ok(r.code === 429, 'freno: 12 mosse al giorno');
  da_capo({ appuntamento: A({ stato: 'proposto' }) }); const due = await Promise.all([cli('va_bene', { giorno: G(5), ora: '09:30', dove: 'Via Roma 12' }), impr('annulla')]); ok(due.filter(x => x.ok).length === 1 && MAIL.length === 2, 'due mosse insieme: ne passa una');
  da_capo({ stato: 'preventivo', risposta_at: ORE(9) }); await impr('proponi', { giorno: G(5), ora: '09:30' }); ok(P().stato === 'preventivo' && P().risposta_at === ORE(9).slice(0, 24) || P().stato === 'preventivo', '«preventivo fatto» resta');
  da_capo(); r = await impr('proponi', { giorno: G(5), ora: '09:30', tab: 'incarichi_richieste', id: INC }); ok(r.ok && I().stato === 'risposta_inviata' && /appuntamento/.test(MAIL.find(m => m.to[0] === 'lia@c.it').html) && !/sopralluogo/i.test(JSON.stringify(MAIL)), 'professionista: propone, e si dice «appuntamento»');
  r = await post({ t: T2, a: 'va_bene', giorno: G(5), ora: '09:30', dove: '' }); ok(r.ok && I().appuntamento.stato === 'fissato', 'studio: l’indirizzo può mancare');

  da_capo({ appuntamento: A({ giorno: G(1) }) }, { appuntamento: A({ giorno: G(1) }) }); await prom._giro(); ok(MAIL.length === 4 && TEL.length === 2 && MAIL.every(m => /^⏰ Domani/.test(m.subject)), 'il giorno prima: tutti e due, preventivi e incarichi'); await prom._giro(); ok(MAIL.length === 4, 'il giorno prima: una volta sola');
  P().appuntamento.ora = '11:00'; await prom._giro(); ok(MAIL.length === 6, 'spostato: il promemoria riparte');
  for (const [x, t] of [[{ giorno: G(2) }, 'fra due giorni'], [{ giorno: G(0) }, 'oggi'], [{ giorno: G(1), stato: 'annullato' }, 'annullato'], [{ giorno: G(1), il: ORE(1) }, 'fissato un’ora fa'], [{ giorno: G(1), stato: 'proposto', il: ORE(5) }, 'proposto da 5 ore'], [{ giorno: G(-1), stato: 'proposto' }, 'proposta scaduta']]) { da_capo({ appuntamento: A(x) }); await prom._giro(); ok(!MAIL.length, 'promemoria, niente se ' + t); }
  da_capo({ appuntamento: A({ stato: 'proposto' }) }); await prom._giro(); await prom._giro(); ok(a_chi() === 'mario@c.it' && /aspetta/.test(MAIL[0].subject), 'non risponde da un giorno: un sollecito, solo a lui');
  da_capo({ appuntamento: A({ giorno: G(1) }) }); MAILOK = false; await prom._giro(); ok(!DB.email_una_volta.length, 'promemoria non partito: ci riprova'); MAILOK = true; await prom._giro(); ok(MAIL.length === 2, 'e al giro dopo parte');
}

/* ---------- le pagine vere ---------- */
async function pagine() {
  const { chromium } = require('playwright'), src = fs.readFileSync(path.join(SITO, 'tools/banco-pannelli-scadenze.py'), 'utf8');
  const FINTO = src.split("FINTO = '''")[1].split("'''")[0].replace("L.filter(function(r){return !(k in r)||String(r[k])===String(v)})", "L.filter(function(r){return !(k in r)||String(r[k])===String(v)})");
  const srv = http.createServer(async (q, s) => {
    const u = new URL(q.url, 'http://x'); let c = ''; for await (const x of q) c += x;
    const fn = { '/.netlify/functions/appuntamento': mossa, '/.netlify/functions/richiesta-pagina': pag }[u.pathname];
    if (fn) { const r = await fn.handler({ httpMethod: q.method, headers: q.headers, body: c, queryStringParameters: Object.fromEntries(u.searchParams) }); s.writeHead(r.statusCode, r.headers); return s.end(r.body); }
    if (u.pathname.startsWith('/.netlify/')) { s.writeHead(200, { 'Content-Type': 'application/json' }); return s.end('{}'); }
    fs.readFile(path.join(SITO, decodeURIComponent(u.pathname)), (e, d) => { s.writeHead(e ? 404 : 200, { 'Content-Type': { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' }[path.extname(u.pathname)] || 'application/octet-stream' }); s.end(d); });
  }); await new Promise(r => srv.listen(0, r)); const B = 'http://localhost:' + srv.address().port;
  const br = await chromium.launch(); let er = [];
  const apri = async (w, url, finto, dopo) => { const c = await br.newContext({ viewport: { width: w, height: 900 }, isMobile: w < 500, hasTouch: w < 500, locale: 'it-IT', timezoneId: 'Europe/Rome' }), p = await c.newPage(); p.on('pageerror', e => er.push(url + ' ' + e.message));
    await p.route('**/*', x => { const u = x.request().url(); return /supabase-js/.test(u) ? x.fulfill({ contentType: 'text/javascript', body: finto || '' }) : u.startsWith(B) ? x.continue() : x.abort(); }); await p.goto(B + url, { waitUntil: 'domcontentloaded' }); return p; };
  const misura = async (p, sel, t) => { const m = await p.evaluate(s => { const b = document.querySelector(s); return { lato: document.documentElement.scrollWidth - document.documentElement.clientWidth, piccoli: [].slice.call(b.querySelectorAll('*')).filter(e => e.innerText && parseFloat(getComputedStyle(e).fontSize) < 14).length, fuori: [].slice.call(b.querySelectorAll('button,input')).filter(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().height < 44).filter(e => !e.classList.contains('lin')).length }; }, sel); ok(m.lato <= 0 && !m.piccoli && !m.fuori, t + ' misure ' + JSON.stringify(m)); };
  const foto = async (p, nome, sel) => { if (FOTO) await (sel ? p.locator(sel).first() : p).screenshot(Object.assign({ path: path.join(FOTO, nome + '.png') }, sel ? {} : { fullPage: true })); };
  for (const w of [1440, 375]) {
    /* il cliente */
    da_capo({ appuntamento: A({ stato: 'proposto', dove: undefined }) }); let p = await apri(w, '/richiesta.html?t=' + T1); await p.waitForSelector('#app .si');
    ok(!DB.preventivi[0].appuntamento.dove && P().appuntamento.stato === 'proposto' && !MAIL.length, w + ' aprire la pagina non conferma niente'); await misura(p, '#app', w + ' cliente'); await foto(p, 'cliente-1-' + w);
    await p.click('#app .si'); ok(await p.locator('#app .err').innerText() === 'Scrivi l’indirizzo.', w + ' manca l’indirizzo: lo dice'); await p.fill('#ap-d', 'Via Roma 12'); await p.click('#app .si'); await p.waitForSelector('#app .ap.ok');
    ok(P().appuntamento.stato === 'fissato' && /Via Roma 12/.test(await p.innerText('#app')), w + ' va bene'); await foto(p, 'cliente-3-' + w); ok(!/In attesa|Ancora nessuna risposta/i.test(await p.innerText('#corpo')), w + ' niente «in attesa»');
    await p.click('#app .sp'); await p.click('#app .a'); ok(/giorno/.test(await p.innerText('#app .err')), w + ' sposta senza giorno'); await p.fill('#ap-g', G(9)); await p.click('#app .a'); ok(/mattina/.test(await p.innerText('#app .err')), w + ' sposta senza fascia'); await p.click('[data-q=pomeriggio]'); await misura(p, '#app', w + ' cliente altro giorno'); await foto(p, 'cliente-2-' + w); await p.click('#app .a'); await p.waitForFunction(() => /Hai chiesto un altro giorno/.test(document.getElementById('app').innerText));
    ok(P().appuntamento.vuole.quando === 'pomeriggio', w + ' altro giorno'); await foto(p, 'cliente-4-' + w); await p.click('#app .an'); await p.click('#app .no'); ok(P().appuntamento.stato === 'altro_giorno', w + ' «No» non annulla'); await p.click('#app .an'); await p.click('#app .ro'); await p.waitForFunction(() => /annullato/.test(document.getElementById('app').innerText)); ok(P().appuntamento.stato === 'annullato', w + ' annulla'); await p.context().close();
    da_capo({ via: 'Via Verdi 3', appuntamento: A({ stato: 'proposto', dove: undefined }) }); p = await apri(w, '/richiesta.html?t=' + T1); await p.waitForSelector('#ap-d'); ok(await p.inputValue('#ap-d') === 'Via Verdi 3, Rieti', w + ' la via che aveva già scritto c’è'); await p.context().close();
    da_capo(); p = await apri(w, '/richiesta.html?t=' + T1); await p.waitForSelector('.stato'); ok(!await p.locator('#app').count() && /in attesa/.test(await p.innerText('.stato')), w + ' senza appuntamento la pagina è quella di prima'); await p.context().close();
    /* l'impresa: i 3 pannelli */
    for (const [pan, tipo] of [['impresa', 'impresa'], ['artigiano', 'artigiano'], ['professionisti', 'professionista']]) {
      const st = tipo === 'professionista', D = w + ' ' + pan + ' '; da_capo({ data_preferita: G(4) }); if (st) { DB.imprese[0].tipo = tipo; I().professionista_id = 1; P().id = 10; }
      const E = Object.assign({ id: 1, user_id: 'u1', tipo, nome: 'Edil', nome_attivita: 'Edil', email: 'p@p.it', telefono: '333', citta: 'Rieti', mestiere: 'geometra', descrizione: 'x'.repeat(160), piano: 'free', gestionale_attivo: true, personalizzazione: {}, created_at: '2026-10-01T10:00:00Z', partita_iva: '01234567890', email_confermata: true });
      const altre = [A({ stato: 'proposto' }), A({}), A({ stato: 'altro_giorno', vuole: { giorno: G(7), quando: 'mattina' } })].map((a, k) => Object.assign({}, P(), { id: 20 + k, nome: ['Lucia', 'Paolo', 'Anna'][k], appuntamento: a, risposta_at: ORE(3), created_at: ORE(20 + k), data_preferita: G(3) }));
      const db = { imprese: [E], imprese_pubbliche: [E], preventivi: [P()].concat(altre), preventivi_safe: [P()].concat(altre), incarichi_richieste: st ? [Object.assign({ documenti: [], telefono: '' }, I())] : [], note_agenda: [] };
      p = await apri(w, '/pannello-' + pan + '.html', FINTO.replace('%s', JSON.stringify(db)).replace("access_token:'t'", "access_token:'tk1'"));
      await p.waitForFunction(() => document.querySelectorAll('.re-app').length > 3, null, { timeout: 20000 }).catch(() => {}); await p.evaluate(() => showSectionById('preventivi')); await p.waitForTimeout(700);
      const card = nome => p.locator('#lista-preventivi .prev-card', { has: p.locator('.prev-nome', { hasText: nome }) }), testo = async x => (await card(x).locator('.re-app').innerText()).replace(/\s+/g, ' ');
      ok(/Aspetti la risposta di Lucia/.test(await testo('Lucia')) && /Paolo ha detto sì · Via Roma 12/.test(await testo('Paolo')) && /Anna non può/.test(await testo('Anna')) && /Preferisce .*mattina/.test(await testo('Anna')), D + 'i tre stati');
      ok(!/Sopralluogo chiesto/.test(await card('Paolo').innerText()) && /Sopralluogo chiesto/.test(await card('Mario').innerText()), D + 'il giorno chiesto si vede solo senza appuntamento');
      const chi = st ? 'Lia' : 'Mario', M = card(chi); ok(await M.locator('.re-tre').count() && (await M.locator('.ap-apri').innerText()) === (st ? 'Fissa un appuntamento' : 'Fissa il sopralluogo'), D + 'il pulsante, coi tre tasti'); await foto(p, 'pannello-' + pan + '-' + w, '#lista-preventivi');
      await M.locator('.ap-apri').click(); ok(await M.locator('.ap-g').inputValue() === (st ? '' : G(4)), D + 'parte dal giorno chiesto dal cliente'); await M.locator('.ap-g').fill(G(5)); await M.locator('.ap-si').click(); ok(/ora/.test(await M.locator('.ap-e').innerText()), D + 'manca l’ora: lo dice'); await M.locator('.ap-o').fill('09:30'); await foto(p, 'modulo-' + pan + '-' + w, '#lista-preventivi .prev-card:has(.ap-g)');
      await M.locator('.ap-si').click(); await p.waitForFunction(c => [].some.call(document.querySelectorAll('.re-app'), e => e.innerText.includes('Aspetti la risposta di ' + c)), chi, { timeout: 5000 }).catch(() => {});
      const R = st ? I() : P(); ok(R.appuntamento && R.appuntamento.stato === 'proposto' && R.appuntamento.ora === '09:30', D + 'proposta salvata davvero'); ok(!await M.locator('.re-tre').count() && /Hai risposto/.test(await M.innerText()), D + 'i tre tasti lasciano il posto a «Hai risposto»');
      await M.locator('.ap-an').click(); await M.locator('.ap-si').click(); await p.waitForTimeout(500); ok(R.appuntamento.stato === 'annullato' && /Fissa un altro giorno/.test(await M.innerText()), D + 'annulla');
      await misura(p, '#lista-preventivi .re-app', D); ok(!await p.locator('#modal-overlay.show').count(), D + 'toccare i tasti non apre la richiesta'); await p.context().close();
    }
    /* il pannello del cliente */
    const L = [['proposto', 1], ['fissato', 1], ['altro_giorno', 1], [null, 0]].map(([s, x], k) => ({ t: T1, nome: 'Ditta ' + k, lavoro: 'Tetto', quando: ORE(9), esito: null, risposta: !!x, app: s && { stato: s, giorno: G(5), ora: '01:05' } }));
    p = await apri(w, '/pannello-cliente.html#richieste', FINTO.replace('%s', JSON.stringify({ clienti: [{ user_id: 'u1', nome: 'Mario', citta: 'Rieti' }] })).replace("data:n==='profilo_mio'?P:null", "data:n==='cliente_richieste'?" + JSON.stringify(L) + ':null')); await p.waitForSelector('#x .r');
    const r = await p.$$eval('#x .r', x => x.map(e => e.innerText.replace(/\s+/g, ' '))); ok(/all’1:05 Va bene il giorno\? Rispondi/.test(r[0]) && /Appuntamento fissato Apri/.test(r[1]) && /altro giorno Apri/.test(r[2]) && /In attesa Apri/.test(r[3]) && !/alle/.test(r[3]), w + ' «Le mie richieste» ' + r.join(' | ')); await misura(p, '#x', w + ' pannello cliente'); await foto(p, 'mie-richieste-' + w); await p.context().close();
  }
  ok(!er.length, 'errori nelle pagine: ' + er.slice(0, 3).join(' / ')); await br.close(); srv.close();
}

/* ---------- il gestionale vero (attrezzi di tools/banco-gestionale.js), impresa e studio ---------- */
async function gestionale() {
  const G0 = require('./banco-gestionale.js'), srv = await G0.servi(), B = 'http://127.0.0.1:' + srv.address().port, br = await G0.chromium.launch(), g = G(2);
  for (const w of [1440, 375]) for (const studio of [false, true]) {
    const D = w + ' gestionale ' + (studio ? 'studio ' : 'impresa '); da_capo({}, {}); DB.imprese.forEach(x => { x.user_id = 'u1'; });
    const riga = (id, nome, a, x) => Object.assign({ id, nome, cognome: '', citta: 'Rieti', tipo_lavoro: 'Bagno', categoria_lavoro: 'Bagno', descrizione: 'Togliere la vasca.', created_at: ORE(9), impresa_id: 1, data_preferita: null, note_aggiuntive: null, visto_il: ORE(2), risposta_at: a ? ORE(1) : null, esito: null, contatto: null, appuntamento: a }, x);
    G0.DATI.preventivi = studio ? [] : [riga(10, 'Mario', null, { data_preferita: G(3) }), riga(20, 'Paolo', A({ giorno: g })), riga(21, 'Lucia', A({ giorno: g, ora: '08:00', stato: 'proposto' })), riga(22, 'Anna', A({ giorno: g, stato: 'annullato' }), { data_preferita: g })];
    G0.DATI.incarichi_richieste = studio ? [{ id: INC, professionista_id: 1, nome: 'Lia', email: 'l@c.it', prestazione: 'CILA', comune: 'Rieti', created_at: ORE(9), stato: 'nuova', documenti: [], appuntamento: null }, { id: INC.replace(/4/g, '5'), professionista_id: 1, nome: 'Ugo', prestazione: 'APE', comune: 'Rieti', created_at: ORE(9), stato: 'risposta_inviata', risposta_at: ORE(1), documenti: [], appuntamento: A({ giorno: g }) }] : [];
    const c = await br.newContext({ viewport: { width: w, height: 900 }, isMobile: w < 500, hasTouch: w < 500, timezoneId: 'Europe/Rome', locale: 'it-IT' }), p = await c.newPage(); await G0.collega(p, { rete: true, scritture: [] });
    await p.route('**/.netlify/functions/appuntamento', async x => { const r = await mossa.handler({ httpMethod: 'POST', headers: { authorization: 'Bearer tk1' }, body: x.request().postData() }); await x.fulfill({ status: r.statusCode, contentType: 'application/json', body: r.body }); });
    await p.goto(B + '/gestionale-app.html' + (studio ? '?vedi=professionista' : ''), { waitUntil: 'domcontentloaded' }); await G0.PAGINE.app.entra(p); if (studio) await p.evaluate(() => { ruoloUtente = 'professionista'; });
    const vai = async t => { await p.evaluate(t => document.querySelector('nav.tabs button[data-tab="' + t + '"]').click(), t); await p.waitForTimeout(1500); };
    await vai('calendario'); if (new Date(g + 'T12:00').getMonth() !== new Date().getMonth()) { await p.evaluate(() => { cal.setDate(1); cal.setMonth(cal.getMonth() + 1); return renderCal(); }); await p.waitForTimeout(800); }
    const C = (await p.innerText('#calendario')).replace(/\s+/g, ' ');
    if (studio) ok(/Appuntamento: Ugo · 9:30/.test(C), D + 'calendario: l’appuntamento dell’incarico'); else ok(/Sopralluogo: Paolo · 9:30/.test(C) && /Sopralluogo da confermare: Lucia · 8:00/.test(C) && !/Anna/.test(C), D + 'calendario: fissato e da confermare, non l’annullato'); await foto1(p, 'calendario-' + (studio ? 'studio-' : '') + w);
    await vai('dalsito'); await p.evaluate(() => { const b = [].find.call(document.querySelectorAll('#ds-viste [data-action]'), x => /Tutte/.test(x.innerText)); if (b) b.click(); }); await p.waitForTimeout(900); const E = await p.innerText('#ds-list'); ok((studio ? /Appuntamento .*9:30/ : /Sopralluogo .*9:30/).test(E), D + 'elenco: la riga dell’appuntamento');
    await p.evaluate(id => dsApri(id), studio ? INC : '10'); await p.waitForSelector('#ds-app .ap-apri'); await p.click('#ds-app .ap-apri'); ok(await p.inputValue('#ds-app .ap-g') === (studio ? '' : G(3)), D + 'parte dal giorno chiesto'); await p.fill('#ds-app .ap-g', G(5)); await p.fill('#ds-app .ap-o', '10:00'); await foto1(p, 'scheda-' + (studio ? 'studio-' : '') + w); await p.click('#ds-app .ap-si'); await p.waitForTimeout(900);
    const R = studio ? I() : P(); ok(R.appuntamento && R.appuntamento.ora === '10:00' && /Aspetti la risposta/.test(await p.innerText('#ds-app')), D + 'proposta dalla scheda'); const m = await p.evaluate(() => { const b = document.getElementById('ds-app').getBoundingClientRect(); return { lato: document.documentElement.scrollWidth - innerWidth, dx: b.right <= innerWidth }; }); ok(m.lato <= 0 && m.dx, D + 'sta nello schermo ' + JSON.stringify(m));
    const er = await p.evaluate(() => window.__bancoErr.filter(e => !/fetch|network/i.test(e))); ok(!er.length, D + er.slice(0, 2).join(' / ')); await c.close();
  }
  await br.close(); srv.close();
}
const foto1 = async (p, nome) => { if (FOTO) await p.screenshot({ path: path.join(FOTO, nome + '.png') }); };

(async () => {
  if (process.argv.includes('--sabotaggi')) {
    const S = [['appuntamento.js', "String(imp.user_id) !== String(u.user.id)", 'false'], ['appuntamento.js', "b.giorno !== prima.giorno || b.ora !== prima.ora", 'false'], ['appuntamento.js', "prima ? q.filter('appuntamento->>il', 'eq', prima.il) : q.is('appuntamento', null)", 'q'],
      ['appuntamento.js', "nuovo.n > TETTO", 'false'], ['appuntamento.js', "if (haLink(via))", 'if (false)'], ['appuntamento.js', "chi === 'cliente' && imp.user_id ?", 'imp.user_id ?'], ['appuntamento.js', "o <= r.ora", 'false'], ['appuntamento.js', "agg.risposta_at = nuovo.il;", ''],
      ['appuntamenti-promemoria.js', "(stato === 'fissato' ? 3 : 24)", '0'], ['appuntamenti-promemoria.js', "if (!ok) {", 'if (false) {'], ['appuntamenti-promemoria.js', "'eq', domani", "'gte', oggi"], ['appuntamenti-promemoria.js', "+ a.giorno + ' ' + a.ora +", "+"]];
    let male = 0; const o = log; for (const [f, da, a] of S) { const v = fs.readFileSync(F(f), 'utf8'); if (v.split(da).length !== 2) { log('ancora non unica: ' + da); male++; continue; }
      const m = new Module(F(f), null); m.filename = F(f); m.paths = Module._nodeModulePaths(path.dirname(F(f))); m._compile(v.replace(da, a), F(f)); const prima = [mossa, prom]; if (f === 'appuntamento.js') mossa = m.exports; else prom = m.exports; n = ko = 0; const w = process.stdout.write; process.stdout.write = () => true; try { await server(); } catch (e) { ko++; } process.stdout.write = w; [mossa, prom] = prima; log((ko ? 'ACCUSATO ' + ko : 'NON ACCUSATO') + '  ' + da.slice(0, 70)); if (!ko) male++; }
    process.exit(male ? 1 : 0);
  }
  await server(); log('server: ' + (n - ko) + '/' + n); await pagine(); await gestionale(); log(ko ? ko + ' rosse su ' + n : 'BANCO OK: ' + n + ' prove verdi'); process.exit(ko ? 1 : 0);
})().catch(e => { log('ROTTO', e); process.exit(1); });
