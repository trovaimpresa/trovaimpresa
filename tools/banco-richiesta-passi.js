/* Banco del modulo a passi del cliente (24 dic 2026).
   node tools/banco-richiesta-passi.js   — pagina VERA profilo-impresa.html in Chromium (telefono e computer);
   finti solo il database e le function. Serve playwright. */
const http = require('http'), fs = require('fs'), path = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const SITO = path.join(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { const f = path.join(SITO, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const LIB = `window.__INS=[];window.__SENZA=false;const mk=t=>{let op,d;const p=new Proxy({},{get(o,k){if(k==='then')return(a,b)=>{if(op==='i'){if(window.__SENZA&&'contatto' in d)return Promise.resolve({data:null,error:{message:"Could not find the 'contatto' column"}}).then(a,b);window.__INS.push([t,JSON.parse(JSON.stringify(d))])}return Promise.resolve({data:[],error:null,count:0}).then(a,b)};if(k==='insert')return x=>{op='i';d=x;return p};return()=>p}});return p};
window.supabase={createClient:()=>({from:mk,rpc:()=>mk('rpc'),auth:{getUser:async()=>({data:{user:null}}),getSession:async()=>({data:{session:null}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},storage:{from:()=>({upload:async()=>({error:null}),getPublicUrl:()=>({data:{publicUrl:''}})})},channel:()=>({on(){return this},subscribe(){return this}}),removeChannel(){}})};`;
let n = 0, ko = 0; const ok = (c, t) => { n++; if (!c) { ko++; console.log('ROSSA  ' + t); } };
(async () => {
  await new Promise(k => srv.listen(0, k)); const br = await chromium.launch(), base = 'http://localhost:' + srv.address().port;
  async function apri(tipo, mob, extra, dopo) {
    const c = await br.newContext(mob ? { viewport: { width: 375, height: 740 }, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } });
    const imp = Object.assign({ id: 180, user_id: 'u', nome: 'Edil Rossi', nome_attivita: 'Edil Rossi', tipo, mestiere: 'Ristrutturazione', prestazioni: tipo === 'professionista' ? ['CILA e SCIA', 'Rilievi'] : [], citta: 'Rieti', provincia: 'RI' }, extra);
    await c.route(u => u.host !== 'localhost:' + srv.address().port, r => /supabase-js/.test(r.request().url()) ? r.fulfill({ contentType: 'text/javascript', body: LIB })
      : /scheda_impresa/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: JSON.stringify(imp) }) : r.abort());
    await c.route('**/.netlify/**', r => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
    if (dopo) await dopo(c);
    const p = await c.newPage(); p.err = []; p.on('pageerror', e => p.err.push(e.message));
    await p.goto(base + '/profilo-impresa.html?id=180', { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => document.getElementById('profile-name').dataset.pronto === '1', null, { timeout: 15000 });
    await p.waitForTimeout(500); await p.evaluate(() => apriRichiesta()); return p;
  }
  const passo = p => p.evaluate(() => [...document.querySelectorAll('.prev-section.open .rp-passo')].findIndex(x => x.offsetParent) + 1);
  const testo = (p, s) => p.evaluate(s => { const e = document.querySelector(s); return e && e.offsetParent ? e.textContent.trim() : ''; }, s);
  const ins = p => p.evaluate(() => window.__INS.filter(x => /^(preventivi|incarichi_richieste)$/.test(x[0])));
  for (const mob of [true, false]) for (const [tipo, I, tab] of [['impresa', 'prev', 'preventivi'], ['professionista', 'inc', 'incarichi_richieste']]) {
    const T = (mob ? 'telefono ' : 'computer ') + tipo + ': ', R = '#rp-' + I + ' ', dove = I === 'inc' ? '#inc-comune' : '#prev-citta', nota = I === 'inc' ? '#inc-note' : '#prev-descrizione';
    const p = await apri(tipo, mob);
    ok(await passo(p) === 1, T + 'si apre alla domanda 1');
    await p.click(R + '.rp-avanti'); ok(await passo(p) === 1 && /Scegli/.test(await testo(p, '#' + I + '-msg')), T + 'senza lavoro non va avanti');
    await p.click('#' + I + '-chips .rp-chip'); await p.waitForTimeout(350); ok(await passo(p) === 2, T + 'il tasto del lavoro porta alla 2');
    ok(await testo(p, '#' + I + '-msg') === '', T + "l'errore sparisce");
    await p.fill(nota, 'vedi www.truffa.com'); await p.click(R + '.rp-avanti'); ok(await passo(p) === 2, T + 'il link si ferma subito');
    await p.fill(nota, 'Bagno da rifare'); await p.click(R + '.rp-avanti'); ok(await passo(p) === 3, T + 'alla 3');
    await p.fill(dove, ''); await p.click(R + '.rp-avanti'); ok(await passo(p) === 3, T + 'senza città non va avanti');
    await p.fill(dove, 'Rieti'); await p.click('#' + I + '-fretta .rp-chip:last-child'); await p.click(R + '.rp-avanti'); ok(await passo(p) === 4, T + 'alla 4');
    await p.goBack(); await p.waitForTimeout(150); ok(await passo(p) === 3 && await p.inputValue(dove) === 'Rieti', T + 'il tasto indietro del telefono torna alla 3 e tiene i dati');
    await p.click(R + '.rp-indietro'); await p.waitForTimeout(150); ok(await passo(p) === 2, T + '«Indietro» torna alla 2');
    await p.click(R + '.rp-avanti'); await p.click(R + '.rp-avanti'); ok(await passo(p) === 4, T + 'di nuovo alla 4');
    ok(!(await testo(p, R + '.btn-sub')) && !(await p.isVisible('#' + I + '-nome')), T + 'prima si sceglie il contatto');
    await p.click('#' + I + '-come label:nth-child(3)'); ok(!(await p.isVisible('#' + I + '-telefono')), T + 'con Email il numero non si chiede');
    await p.click('#' + I + '-come label:nth-child(1)'); ok(await p.isVisible('#' + I + '-telefono'), T + 'con Telefono il numero torna');
    await p.fill('#' + I + '-nome', 'Mario Rossi'); await p.fill('#' + I + '-email', 'mario@esempio.it'); await p.click(R + '.btn-sub');
    ok((await ins(p)).length === 0 && /numero/.test(await testo(p, '#' + I + '-msg')), T + 'senza numero non parte');
    await p.click('#' + I + '-come label:nth-child(3)'); await p.click(R + '.btn-sub'); await p.waitForTimeout(400);
    const x = await ins(p); ok(x.length === 1 && x[0][0] === tab && x[0][1].contatto === 'email' && x[0][1].telefono === '' && /rgent|alta/.test(x[0][1].urgenza), T + 'parte una riga sola, giusta: ' + JSON.stringify(x));
    if (I === 'prev') { ok(await p.isVisible('#prev-arrivata'), T + 'dice «arrivata»'); await p.click('#prev-arrivata-torna'); await p.waitForTimeout(300); await p.evaluate(() => apriRichiesta()); ok(await passo(p) === 1 && !(await p.evaluate(() => contattoScelto('prev') || document.getElementById('prev-nome').value)), T + 'la seconda volta riparte vuoto dalla 1'); }
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), T + 'niente scappa di lato');
    ok(!p.err.length, T + 'errori: ' + p.err.join(' | ')); await p.context().close();
  }
  { const p = await apri('impresa', true, { mestiere: 'Impianti elettrici' }); ok(await p.evaluate(() => document.querySelectorAll('#prev-chips .rp-chip').length) === 1, "l'elettricista mostra solo il suo lavoro"); await p.context().close(); }
  { const p = await apri('impresa', true);   /* Emilia ha gia' scritto la richiesta */
    await p.evaluate(() => { sessionStorage.setItem('emiliaRichiesta', JSON.stringify({ lavoro: 'Cartongesso', citta: 'Terni', descrizione: 'Una parete', quando: Date.now() })); emiliaRichiesta.nellaScheda(); });
    await p.waitForTimeout(700); ok(await passo(p) === 2 && await p.inputValue('#prev-descrizione') === 'Una parete' && await p.inputValue('#prev-categoria') === 'Cartongesso', 'Emilia: si apre sul testo scritto da lei');
    await p.click('#rp-prev .rp-avanti'); await p.click('#rp-prev .rp-avanti'); ok(await passo(p) === 4, 'Emilia: poi due tocchi e si arriva al contatto'); await p.context().close(); }
  { const p = await apri('impresa', true, {}, c => c.route('**/js/richiesta-passi.js*', r => r.abort()));   /* file che non arriva */
    await p.evaluate(() => { window.__SENZA = true; }); await p.selectOption('#prev-categoria', 'Cartongesso'); await p.fill('#prev-citta', 'Rieti'); await p.click('#prev-come label:nth-child(2)');
    await p.fill('#prev-nome', 'Lia'); await p.fill('#prev-telefono', '3331234567'); await p.fill('#prev-email', 'lia@esempio.it'); await p.click('#sec-preventivo .btn-sub'); await p.waitForTimeout(400);
    const x = await ins(p); ok(x.length === 1 && !('contatto' in x[0][1]) && x[0][1].allegati, 'senza il file dei passi e senza la colonna la richiesta parte lo stesso'); await p.context().close(); }
  await br.close(); srv.close(); console.log(ko ? ko + ' ROSSE su ' + n : 'TUTTO VERDE: ' + n + ' prove'); process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
