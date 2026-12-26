/* Banco di «Manda anche a questa» (24 dic 2026).   node tools/banco-manda-anche.js [cartella-foto]
   Codice VERO di richiesta-manda-anche, richiesta-pagina, richiesta-esito, notifica-preventivo e
   pagina VERA richiesta.html in Chromium. Finti solo database (coi filtri), deposito dei file ed email. */
const Module = require('module'), path = require('path'), http = require('http'), fs = require('fs');
const F = p => path.join(__dirname, '..', 'netlify', 'functions', p), SITO = path.join(__dirname, '..');
let DB, MAIL, COPIE, COPIAKO = false, seq = 100;
const ORE = h => new Date(Date.now() - h * 36e5).toISOString();
function tabella(t) {
  const filtri = []; let op = 'select', dati, uno = false, lim = 1e9;
  const righe = () => (DB[t] || []).filter(r => filtri.every(f => f(r)));
  const q = {
    select() { return q; }, order() { return q; }, limit(n) { lim = n; return q; },
    eq(k, v) { filtri.push(r => String(r[k]) === String(v)); return q; }, ilike(k, v) { filtri.push(r => String(r[k] || '').toLowerCase() === String(v).toLowerCase()); return q; },
    is(k, v) { filtri.push(r => (r[k] ?? null) === v); return q; }, not(k, o, v) { filtri.push(r => (r[k] ?? null) !== v); return q; },
    in(k, v) { filtri.push(r => v.map(String).includes(String(r[k]))); return q; },
    lt(k, v) { filtri.push(r => r[k] != null && r[k] < v); return q; }, gte(k, v) { filtri.push(r => r[k] != null && r[k] >= v); return q; },
    update(d) { op = 'update'; dati = d; return q; }, insert(d) { op = 'insert'; dati = d; return q; }, upsert(d) { op = 'insert'; dati = d; return q; }, delete() { op = 'delete'; return q; },
    maybeSingle() { uno = true; return q; },
    then(a, b) {
      return Promise.resolve().then(() => {
        DB[t] = DB[t] || []; let r;
        if (op === 'update') { r = righe(); r.forEach(x => Object.assign(x, dati)); }
        else if (op === 'insert') {
          const k = t === 'preventivi' ? 'impresa_id' : 'professionista_id';
          if (dati.mandata_da && DB[t].some(x => String(x.mandata_da) === String(dati.mandata_da) && x[k] === dati[k])) return { data: null, error: { code: '23505', message: 'dup' } };
          const n = ++seq; r = [Object.assign({ id: t === 'preventivi' ? n : 'id' + n, token_cliente: '00000000-0000-4000-8000-' + String(n).padStart(12, '0') }, dati)]; DB[t].push(r[0]);
        } else r = righe().slice(0, lim);
        r = r.map(x => Object.assign({}, x)); return { data: uno ? (r[0] || null) : r, error: null };
      }).then(a, b);
    }
  };
  return q;
}
/* chi ha gia' un account (funzione SQL email_ha_account): rotta=true finge il guasto */
let ACCOUNT = [], RPCKO = false;
const finto = { from: tabella, rpc: async (f, a) => f !== 'email_ha_account' || RPCKO ? { data: null, error: { message: 'boom' } } : { data: ACCOUNT.includes(a._email), error: null }, auth: { getUser: async () => ({ data: { user: { id: 'u1' } } }) },
  storage: { from: d => ({ copy: async (da, a) => { if (COPIAKO) return { error: { message: 'boom' } }; COPIE.push([d, da, a]); return { error: null }; } }) } };
const vero = Module._load;
Module._load = function (n, ...x) {
  if (n === '@supabase/supabase-js') return { createClient: () => finto };
  if (n === '@netlify/functions') return { schedule: (c, h) => h };
  if (/resend-riserva$/.test(n)) return async (u, o) => { MAIL.push(JSON.parse(o.body)); return { ok: true, status: 200, text: async () => '{}' }; };
  if (/push-avvisi$/.test(n)) return { avvisaTelefoni: async () => {} };
  return vero.call(this, n, ...x);
};
process.env.SUPABASE_SERVICE_KEY = 'x'; process.env.RESEND_API_KEY = 'x'; process.env.SUPABASE_URL = 'http://finto';
/* notifica-preventivo legge il database con fetch */
global.fetch = async u => { const m = String(u).match(/rest\/v1\/(\w+)\?(\w+)=eq\.(\d+)/); const r = (DB[m[1]] || []).filter(x => String(x[m[2]]) === m[3]).reverse(); return { ok: true, json: async () => r }; };
const log = console.log; console.log = (...a) => { if (!/DEBUG|email mandate/.test(String(a[0]))) log(...a); };
const manda = require(F('richiesta-manda-anche.js')), pag = require(F('richiesta-pagina.js')), esito = require(F('richiesta-esito.js')), due = require(F('richieste-2-giorni.js'));
const { voto } = require(F('lib/mestieri-simili.js'));
const TOK = '11111111-1111-1111-1111-111111111111';
function da_capo(p, i) {
  MAIL = []; COPIE = []; COPIAKO = false;
  const im = (id, nome, mestiere, x) => Object.assign({ id, user_id: 'u' + id, nome_attivita: nome, tipo: 'impresa', citta: 'Rieti', provincia: 'Rieti', email: 'imp' + id + '@x.it', is_test: false, mestiere }, x);
  const tutte = [im(1, 'Edil Rossi', 'Ristrutturazione'), im(2, 'Elettro Neri', 'Impianti elettrici'), im(3, 'Bianchi Ristrutturazioni', 'Ristrutturazione'), im(4, 'Posa Verdi', 'Pavimenti e piastrelle', { citta: 'Cittaducale' }),
    im(5, 'Pavimenti Sabina', 'Altro', { mestieri: ['Pavimenti e piastrelle'], tipo: 'artigiano' }), im(6, 'Lontana', 'Pavimenti e piastrelle', { citta: 'Milano', provincia: 'Milano' }), im(7, 'Edil Gialli', 'Muratura e strutture'),
    im(20, 'Studio Uno', 'geometra', { tipo: 'professionista' }), im(21, 'Studio Due', 'geometra', { tipo: 'professionista' }), im(22, 'Studio Interni', 'interior_designer', { tipo: 'professionista' }),
    im(180, 'PROVA uno', null, { is_test: true }), im(36, 'PROVA due', 'Edilizia / Muratura', { is_test: true })];
  DB = { imprese: tutte, imprese_pubbliche: tutte.filter(x => !x.is_test), gest_dalsito: [], chat_messaggi: [],
    preventivi: [Object.assign({ id: 10, impresa_id: 1, nome: 'Mario Rossi', email: 'mario@c.it', telefono: '3331234567', citta: 'Rieti', tipo_lavoro: 'Pavimenti e piastrelle', categoria_lavoro: 'Pavimenti e piastrelle', descrizione: 'Due stanze, 35 mq.', urgenza: 'Normale', contatto: 'whatsapp',
      allegati: [{ path: 'preventivi/1/9-foto.jpg', nome: 'foto.jpg' }], created_at: ORE(60), arrivata_inviata_at: ORE(60), alternative_inviate_at: ORE(12), token_cliente: TOK, risposta: null }, p)],
    incarichi_richieste: i ? [Object.assign({ id: 'inc1', professionista_id: 20, nome: 'Lia', email: 'lia@c.it', telefono: '', comune: 'Rieti', prestazione: 'CILA', note: 'Bagno', documenti: ['20/1_pianta.pdf'], contatto: 'email', created_at: ORE(60), arrivata_inviata_at: ORE(60), token_cliente: '22222222-2222-2222-2222-222222222222' }, i)] : [] };
}
const M = async (impresa, t = TOK) => { const r = await manda.handler({ httpMethod: 'POST', body: JSON.stringify({ t, impresa }) }); return Object.assign({ code: r.statusCode }, JSON.parse(r.body)); };
const G = async (t = TOK, a) => JSON.parse((await pag.handler({ httpMethod: 'GET', queryStringParameters: { t, a } })).body);
let n = 0, ko = 0; const ok = (c, t) => { n++; if (!c) { ko++; log('ROSSA  ' + t); } };
(async () => {
  const V = (l, m, p) => voto(l, { mestiere: p || 'Ristrutturazione' }, { mestiere: m });
  ok(V('Impianti elettrici', 'Pittura e tinteggiatura') === null, 'elettricista: niente imbianchino'); ok(V('Impianti elettrici', 'Impianti elettrici') === 0, 'elettricista: sì');
  ok(V('Coperture / Tetti', 'Coperture e tetti') === 0, 'tetti scritti in due modi'); ok(V('Pavimenti e piastrelle', 'Ristrutturazione') === 1, 'pavimenti: impresa edile dopo');
  ok(V('Cappotti termici / Isolamento', 'Climatizzazione / Caldaie') === null, 'cappotto non è caldaia'); ok(V('Altro', 'Idraulica', 'Idraulica') === 0 && V('Altro', 'Pittura', 'Idraulica') === null, 'altro: come l’impresa di prima');
  /* ogni lavoro del modulo ha il suo gruppo */
  const opz = fs.readFileSync(path.join(SITO, 'profilo-impresa.html'), 'utf8').match(/id="prev-categoria"[\s\S]*?<\/select>/)[0].match(/<option[^>]*>[^<]+/g).map(x => x.replace(/<[^>]*>/, '').replace('&amp;', '&')).filter(x => !/Seleziona|Altro/.test(x));
  opz.forEach(o => ok(V(o, o, 'Altro') === 0, 'modulo: ' + o)); ok(opz.length > 15, 'lavori letti dal modulo');

  da_capo(); let g = await G(); ok(g.altre.map(x => x.id).join() === '5,4,3', 'ordine: mestiere in città, mestiere in provincia, edile: ' + g.altre.map(x => x.nome)); ok(g.altre[0].mestiere === 'Pavimenti e piastrelle', '«Altro» non si legge');
  g = await G(TOK, '7'); ok(g.altre[0].id === 7 && g.altre.length === 3, 'dal pulsante dell’email: quella per prima'); ok(DB.preventivi.length === 1 && !MAIL.length, 'aprire la pagina non manda niente');
  let r = await M('5'); const N = DB.preventivi[1];
  ok(r.ok && N && N.impresa_id === 5 && N.mandata_da === 10 && N.descrizione === 'Due stanze, 35 mq.' && N.contatto === 'whatsapp' && N.telefono === '3331234567', 'copia completa');
  ok(N.token_cliente !== TOK && !N.risposta && !N.alternative_inviate_at && !N.chat_conv, 'copia: codice suo, niente di vecchio');
  ok(COPIE.length === 1 && COPIE[0][2] === 'preventivi/5/9-foto.jpg' && N.allegati[0].path === 'preventivi/5/9-foto.jpg' && N.allegati[0].nome === 'foto.jpg', 'foto copiata nella sua cartella');
  ok(MAIL.length === 2 && MAIL.some(m => m.to[0] === 'imp5@x.it') && MAIL.some(m => m.to[0] === 'mario@c.it' && m.html.includes(N.token_cliente) && /solo le imprese a cui hai scelto/.test(m.html)), 'due email: impresa scelta e cliente');
  r = await M('5'); ok(r.gia && DB.preventivi.length === 2 && MAIL.length === 2, 'due volte: una sola');
  g = await G(); ok(g.mandate.length === 1 && g.mandate[0].segui.includes(N.token_cliente) && g.altre.length === 2 && !g.altre.some(x => x.id === 5), 'pagina: una mandata e due da scegliere');
  g = await G(N.token_cliente); ok(g.mandate.length === 1 && g.mandate[0].id === 1 && !g.altre.length, 'pagina della copia: vede la prima, propone dopo 2 giorni');
  ok(!/mario@c\.it|3331234567|imp\d@/.test(JSON.stringify(g)), 'la pagina non dà telefono né email');
  for (const x of ['2', '6', '1', '36', '999', 'x', '']) { const q = DB.preventivi.length; r = await M(x); ok(DB.preventivi.length === q, 'non si manda a: ' + x); }
  await Promise.all([M('4'), M('4')]); ok(DB.preventivi.filter(x => x.impresa_id === 4).length === 1, 'doppio tocco insieme');
  await M('3'); r = await M('7'); ok(r.code === 409 && DB.preventivi.length === 4, 'al massimo 3 altre'); g = await G(); ok(g.mandate.length === 3 && !g.altre.length, 'tre mandate: basta');
  MAIL = []; await esito.handler({ httpMethod: 'POST', headers: { authorization: 'Bearer k' }, body: JSON.stringify({ tab: 'preventivi', id: '10', esito: 'riapri' }) });
  DB.preventivi[0].alternative_inviate_at = null; DB.preventivi[1].created_at = ORE(60); await due._giro(); ok(MAIL.length === 1, 'dopo 2 giorni: niente email doppie per le copie');
  ok(MAIL[0].html.includes('?t=' + TOK + '&amp;a=5') && /Manda anche a questa/.test(MAIL[0].html), 'email: il tasto apre la pagina su quella impresa');
  da_capo({ alternative_inviate_at: null, created_at: ORE(5) }); g = await G(); r = await M('5'); ok(!g.altre.length && r.code === 409, 'prima dei 2 giorni: no');
  await esito.handler({ httpMethod: 'POST', headers: { authorization: 'Bearer k' }, body: JSON.stringify({ tab: 'preventivi', id: '10', esito: 'non_posso' }) });
  ok(/Manda anche a questa/.test(MAIL[0].html) && /Posa Verdi/.test(MAIL[0].html) && !/Elettro/.test(MAIL[0].html), 'non posso: email col tasto'); r = await M('5'); ok(r.ok, 'non posso: si manda subito');
  da_capo({ created_at: ORE(60), alternative_inviate_at: null }); DB.preventivi[0].alternative_inviate_at = DB.preventivi[0].created_at; g = await G(); r = await M('5'); ok(!g.altre.length && r.code === 409, 'dal sito Studio Web: mai');
  da_capo({ esito: 'parlato' }); r = await M('5'); ok(r.code === 409, 'si sono sentiti: no'); da_capo({ risposta: 'ok' }); r = await M('5'); ok(r.code === 409, 'ha risposto: no');
  da_capo(); COPIAKO = true; r = await M('5'); ok(r.ok && r.persi === 1 && !DB.preventivi[1].allegati.length, 'file non copiato: parte e lo dice');
  da_capo({ data_preferita: '2020-01-01', note_aggiuntive: 'Sopralluogo: mattina' }); await M('5'); ok(!DB.preventivi[1].data_preferita && !DB.preventivi[1].note_aggiuntive, 'giorno passato: non si copia');
  da_capo({ impresa_id: 180, tipo_lavoro: 'Edilizia / Muratura' }); g = await G(); ok(g.altre.length === 1 && g.altre[0].id === 36, 'da una prova: solo prove'); r = await M('7'); ok(r.code === 409, 'da una prova: mai imprese vere');
  da_capo({}, {}); const TI = '22222222-2222-2222-2222-222222222222'; g = await G(TI); ok(g.altre.length === 1 && g.altre[0].id === 21 && g.professionista && !g.conNumero, 'geometra: solo geometri');
  r = await M('21', TI); const I = DB.incarichi_richieste[1]; ok(r.ok && I.professionista_id === 21 && I.documenti[0] === '21/1_pianta.pdf' && I.note === 'Bagno', 'incarico copiato');
  g = await G(TI); ok(g.mandate.length === 1 && g.mandate[0].segui.includes(I.token_cliente), 'incarichi: il cliente ha il link dell’altra');
  r = await M('5', '33333333-3333-3333-3333-333333333333'); ok(r.code === 404, 'codice inventato');

  /* 26 dic 2026 — l'invito al pannello nella pagina della richiesta */
  const P = async (t = TOK) => { const r = await pag.handler({ httpMethod: 'POST', body: JSON.stringify({ t, a: 'pannello' }) }); return Object.assign({ code: r.statusCode }, JSON.parse(r.body)); };
  da_capo(); g = await G(); ok(g.pannello === true && !/mario@c/.test(JSON.stringify(g)), 'invito: sì a chi non ha account, senza dare l’email'); r = await P(); ok(r.ok && r.email === 'mario@c.it' && r.citta === 'Rieti' && r.nome === 'Mario' && !JSON.stringify(r).includes(TOK), 'invito: email, città e nome');
  ACCOUNT = ['mario@c.it']; g = await G(); r = await P(); ok(g.pannello === false && r.code === 409 && !r.email, 'invito: no a chi ha già un account'); ACCOUNT = [];
  RPCKO = true; g = await G(); r = await P(); ok(g.pannello === false && r.code === 409, 'invito: nel dubbio no'); RPCKO = false;
  r = await P('33333333-3333-3333-3333-333333333333'); ok(r.code === 404 && !r.email, 'invito: codice inventato'); da_capo({ email: '' }); g = await G(); ok(g.pannello === false, 'invito: richiesta senza email');

  /* la pagina vera */
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
  const srv = http.createServer(async (q, s) => {
    const u = new URL(q.url, 'http://x'); let b = ''; for await (const x of q) b += x;
    const f = { 'richiesta-pagina': pag, 'richiesta-manda-anche': manda }[u.pathname.split('/').pop()];
    if (/^\/\.netlify/.test(u.pathname) && f) { const r = await f.handler({ httpMethod: q.method, body: b, queryStringParameters: Object.fromEntries(u.searchParams) }); s.writeHead(r.statusCode, r.headers); return s.end(r.body); }
    const p = path.join(SITO, u.pathname === '/richiesta' ? 'richiesta.html' : u.pathname === '/iscriviti-cliente' ? 'iscriviti-cliente.html' : u.pathname); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { 'Content-Type': /html$/.test(p) ? 'text/html' : /png$/.test(p) ? 'image/png' : /js$/.test(p) ? 'text/javascript' : 'text/plain' }); s.end(fs.readFileSync(p));
  }).listen(0); await new Promise(k => setTimeout(k, 50));
  const br = await chromium.launch(), base = 'http://localhost:' + srv.address().port, foto = process.argv[2];
  for (const mob of [true, false]) {
    const T = mob ? 'telefono: ' : 'computer: ', c = await br.newContext(mob ? { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true } : { viewport: { width: 1920, height: 1080 } });
    const p = await c.newPage(), err = []; p.on('pageerror', e => err.push(e.message)); da_capo();
    const largo = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    await p.goto(base + '/richiesta?t=' + TOK); await p.waitForSelector('.altra'); ok(await p.locator('.altra .anche').count() === 3 && await largo(), T + 'tre imprese');
    await p.locator('.anche').nth(1).click(); await p.locator('.no').click(); ok(await p.locator('.anche').count() === 3 && DB.preventivi.length === 1, T + '«No» non manda');
    await p.locator('.anche').nth(1).click(); await p.locator('.no').click(); await p.locator('.anche').nth(0).click(); ok(/Pavimenti Sabina.*nome, il numero e l’email/.test(await p.locator('.chiedi').textContent()), T + 'dice cosa manda');
    if (foto) await p.screenshot({ path: foto + (mob ? '/tel' : '/pc') + '-chiede.png' });
    await p.locator('.si').click(); await p.waitForSelector('.altra.fatta'); ok(DB.preventivi.length === 2 && DB.preventivi[1].impresa_id === 5 && await p.locator('.anche').count() === 2 && await largo(), T + '«Sì, manda» manda');
    if (foto) await p.screenshot({ path: foto + (mob ? '/tel' : '/pc') + '-mandata.png' });
    await p.locator('.fatta a').click(); await p.waitForFunction(() => /Pavimenti Sabina/.test(document.getElementById('titolo').textContent)); ok(/L’hai mandata anche a/.test(await p.locator('#altre').textContent()), T + 'segui la risposta');
    da_capo(); await p.goto(base + '/richiesta?t=' + TOK + '&a=4'); await p.waitForSelector('.chiedi'); ok(/Posa Verdi/.test(await p.locator('.chiedi').textContent()) && DB.preventivi.length === 1, T + 'dall’email: domanda aperta, niente mandato');
    DB.preventivi[0].risposta = 'ok'; await p.locator('.si').click(); await p.waitForFunction(() => { const e = document.querySelector('.chiedi .err'); return e && e.offsetParent; }); ok(await p.locator('.si').isEnabled(), T + 'errore leggibile e si può riprovare');
    const piccoli = await p.evaluate(() => [...document.querySelectorAll('.altra *')].filter(e => e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 14).length); ok(!piccoli && !err.length, T + 'niente testo piccolo, zero errori ' + err);
    /* l'invito: si tocca, il modulo e' gia' scritto, il codice non finisce da nessuna parte */
    const URLS = []; p.on('request', q => URLS.push(q.url() + ' ' + (q.headers().referer || '')));
    await p.route('**/*', q => { const u = q.request().url(); return u.startsWith(base) && !/cookie-banner|conta-visita/.test(u) ? q.continue() : /supabase-js/.test(u) ? q.fulfill({ contentType: 'text/javascript', body: 'window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{}})}})}' }) : q.abort(); });
    da_capo(); await p.goto(base + '/richiesta?t=' + TOK); await p.waitForSelector('#pann'); ok(await largo(), T + 'invito: non esce di lato'); URLS.length = 0;
    await p.locator('#pann').click(); await p.waitForURL('**/iscriviti-cliente'); await p.waitForTimeout(600);
    ok((await p.evaluate(() => ['nome', 'citta', 'email'].map(x => document.getElementById(x).value).join())) === 'Mario,Rieti,mario@c.it', T + 'invito: modulo già scritto');
    ok(!URLS.some(x => x.includes(TOK)) && await p.evaluate(() => !sessionStorage.length && !document.referrer) && !err.length, T + 'invito: il codice non esce ' + err);
    await p.reload(); ok(await p.inputValue('#email') === '', T + 'invito: si legge una volta sola');
    ACCOUNT = ['mario@c.it']; await p.goto(base + '/richiesta?t=' + TOK); await p.waitForSelector('#manda'); ok(!await p.locator('#pann').count(), T + 'invito: chi ha l’account non lo vede'); ACCOUNT = [];
    await c.close();
  }
  await br.close(); srv.close();
  log(ko ? ko + ' rosse su ' + n : 'BANCO OK: ' + n + ' prove verdi'); process.exit(ko ? 1 : 0);
})().catch(e => { log('ROTTO', e); process.exit(1); });
