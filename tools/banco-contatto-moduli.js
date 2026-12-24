/* Banco «Come vuoi essere contattato?» fuori dalla scheda pubblica (24 dic 2026).
   node tools/banco-contatto-moduli.js   — pagine VERE (sito.html, professionisti.html) in Chromium;
   finti solo il database e le function. SABOTA=1|2|3|4 per i sabotaggi (deve diventare rosso). */
const http = require('http'), fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const SITO = path.join(__dirname, '..'), SAB = process.env.SABOTA || '';
const GUASTI = { 1: ["come === 'email' ? '' : v('m-tel')", "v('m-tel')"], 2: ["contatto: come, citta", "citta"], 3: ["if (!come) return no(", "if (false) return no("], 4: ["legaSopr(); legaCome();", "legaSopr();"] };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.startsWith('/sito/')) u = '/sito.html'; const f = path.join(SITO, u);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  let c = fs.readFileSync(f);
  if (SAB && u === '/sito.html') { const [a, b] = GUASTI[SAB]; c = c.toString(); if (c.split(a).length !== 2) throw new Error('ancora non unica: ' + a); c = c.replace(a, b); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(c); });
const D = { impresa: { id: 77, nome: 'PROVA Rossi Edilizia', citta: 'Rieti', tipo: 'impresa', telefono: '3331112222', email: 'a@b.it' },
  sito: { piano: 'star', indirizzo: 'rossi', frase: 'Case a Rieti.', chi_siamo: 'Siamo di Rieti.', lavori: ['Bagni', 'Tetti'], stato: 'attivo', colore: 'blu', foto: [], pagine: { Bagni: { t: 'Rifacciamo il bagno completo.', v: ['Doccia'], f: [] } }, contatti: { telefono: { on: true, numero: '3331112222' } } }, recensioni: [], foto: [] };
const LIB = `window.__INS=[];window.__SENZA=false;(()=>{const mk=()=>{let d,op;const p=new Proxy({},{get(o,k){if(k==='then')return(a,b)=>{let r={data:[],error:null};if(op){if(window.__SENZA&&'contatto' in d)r={data:null,error:{message:"Could not find the 'contatto' column"}};else window.__INS.push(JSON.parse(JSON.stringify(d)))}return Promise.resolve(r).then(a,b)};if(k==='insert')return x=>{op=1;d=x;return p};return()=>p}});return p};
window.supabase={createClient:()=>({from:mk,rpc:n=>Promise.resolve({data:/sito_pubblico/.test(n)?${JSON.stringify(D)}:null,error:null}),auth:{getUser:async()=>({data:{user:null}}),getSession:async()=>({data:{session:null}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},storage:{from:()=>({upload:async()=>({error:null})})}})}})();`;
let n = 0, ko = 0; const ok = (c, t) => { n++; if (!c) { ko++; console.log('ROSSA  ' + t); } };
(async () => {
  await new Promise(k => srv.listen(0, k)); const br = await chromium.launch(), host = 'localhost:' + srv.address().port, base = 'http://' + host;
  async function apri(u, w) {
    const c = await br.newContext({ viewport: { width: w, height: 812 } });
    await c.route(x => x.host !== host, r => /supabase-js/.test(r.request().url()) ? r.fulfill({ contentType: 'text/javascript', body: LIB }) : /rpc\/sito_pubblico/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: JSON.stringify(D) }) : r.abort());
    const p = await c.newPage(); p.err = []; p.notif = []; p.on('pageerror', e => p.err.push(e.message));
    await c.route('**/.netlify/**', r => { if (/notifica-preventivo/.test(r.request().url())) p.notif.push(JSON.parse(r.request().postData())); r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }); });
    await p.goto(base + u, { waitUntil: 'domcontentloaded' }); return p;
  }
  for (const w of [1440, 375, 320]) for (const [T0, u, rep] of [['prima pagina', '/sito/rossi', 0], ['reparto', '/sito/rossi/servizi/bagni-rieti', 1]]) {
    const T = w + ' ' + T0 + ': ', p = await apri(u, w); await p.waitForSelector('#modulo');
    const invia = async () => { await p.click('#m-invia'); await p.waitForTimeout(250); }, esito = () => p.textContent('#m-esito'), sce = k => p.click('#m-come label:has([value=' + k + '])'), ins = () => p.evaluate(() => (window.__INS || []));
    if (rep) await p.fill('#m-mq', '6');
    await invia(); ok(/come vuoi/.test(await esito()), T + 'senza scelta si ferma: ' + await esito());
    await sce('telefono'); await p.fill('#m-nome', 'Mario'); await p.fill('#m-email', 'mario@esempio.it'); await invia(); ok(/numero/.test(await esito()), T + 'telefono senza numero si ferma');
    await sce('whatsapp'); ok(/WhatsApp/.test(await p.textContent('#m-tel-riga label')), T + 'il campo dice WhatsApp');
    await p.fill('#m-tel', '3331234567'); await sce('email'); ok(!(await p.isVisible('#m-tel')), T + 'con Email il numero sparisce');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('#m-come label')].every(l => { const s = l.querySelector('span').getBoundingClientRect(), b = l.getBoundingClientRect(); return s.left >= b.left && s.right <= b.right; })), T + 'niente esce dai bordi');
    await p.click('#m-svuota'); ok(await p.isVisible('#m-tel') && !(await p.evaluate(() => document.querySelector('[name=m-contatto]:checked'))), T + '«Svuota» rimette tutto');
    await sce('whatsapp'); await p.fill('#m-tel', '3331234567'); await sce('email'); await p.fill('#m-nome', 'Mario'); await p.fill('#m-email', 'mario@esempio.it'); await invia();
    let x = await ins(); ok(x.length === 1 && x[0].contatto === 'email' && x[0].telefono === '' && x[0].alternative_inviate_at && x[0].citta === 'Rieti' && x[0].tipo_lavoro === 'Bagni', T + 'email: parte senza numero ' + JSON.stringify(x));
    ok(p.notif.length === 1 && p.notif[0].telefono === '' && p.notif[0].email_cliente, T + "l'avviso all'impresa parte");
    /* annulla e nuova richiesta: il modulo torna e i tasti funzionano ancora */
    await p.click('#m-annulla'); await p.click('#m-si'); await p.click('#m-nuova'); ok(await p.isVisible('#m-tel'), T + 'la seconda volta il numero si rivede');
    await sce('email'); ok(!(await p.isVisible('#m-tel')), T + 'la seconda volta i tasti funzionano');
    await sce('whatsapp'); if (rep) await p.fill('#m-mq', '6'); await p.fill('#m-nome', 'Lia'); await p.fill('#m-tel', '3331234567'); await p.fill('#m-email', 'lia@esempio.it'); await p.evaluate(() => { window.__SENZA = true; }); await invia();
    x = await ins(); ok(x.length === 2 && !('contatto' in x[1]) && x[1].telefono === '3331234567' && x[1].alternative_inviate_at && x[1].token_cliente, T + 'senza la colonna parte lo stesso e resta «niente altre imprese»');
    ok(!p.err.length, T + 'errori: ' + p.err.join(' | ')); await p.context().close();
  }
  { const p = await apri('/professionisti.html?incarico=180&citta=Rieti', 375); await p.waitForURL(/profilo-impresa/, { timeout: 8000 }).catch(() => {}); /* la scheda toglie «richiesta=1» dall'indirizzo quando apre il modulo */ ok(/profilo-impresa\.html\?id=180&(richiesta=1&)?citta=Rieti$/.test(p.url()), 'professionisti: il link vecchio apre il modulo della scheda: ' + p.url()); await p.context().close(); }
  { const p = await apri('/professionisti.html', 1440); await p.waitForTimeout(800); ok(/professionisti/.test(p.url()) && await p.isVisible('#cittaInput'), 'professionisti: la ricerca resta'); console.log('professionisti, errori js:', p.err.join(' | ') || 'nessuno'); await p.context().close(); }
  await br.close(); srv.close(); console.log(ko ? ko + ' ROSSE su ' + n : 'TUTTO VERDE: ' + n + ' prove'); process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
