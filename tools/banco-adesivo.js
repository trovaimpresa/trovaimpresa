// Banco dell'adesivo per il cartellone (22 dic 2026): apre i pannelli veri, scarica il PDF vero,
// controlla cosa si conta. Finti: database e CDN. Il codice si LEGGE poi con tools/leggi-codice.py.
// Uso: LIB=/cartella/con/node_modules OUT=/dove node tools/banco-adesivo.js   (qr-code-styling@1.6.0-rc.1, jspdf@2.5.1)
'use strict';
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path'), http = require('http');
const SITO = path.join(__dirname, '..'), LIB = process.env.LIB || '/home/claude/lib', OUT = process.env.OUT || '/tmp';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, r) => {
  const f = path.join(SITO, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(SITO) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('no'); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const IMP = (nome, tipo) => ({ id: 515, user_id: 'u1', nome, nome_attivita: nome, tipo: tipo || 'impresa', citta: 'Rieti', email: 'a@b.it', piano: 'gratis', telefono: '0746000000', vetrina_attiva: true, logo_url: tipo === 'artigiano' ? '/img/logo-rotto.png' : null, personalizzazione: {} });
const STUB = (imp, codice) => `(function(){window.__rpc=[];var I=${JSON.stringify(imp)};
  function cat(t){var o={},uno=t==='imprese'?I:null,l={data:t==='imprese'?[I]:[],error:null,count:0};
   ['select','insert','update','upsert','delete','eq','neq','gt','gte','lt','lte','in','is','like','ilike','not','or','order','limit','range','filter','match','contains','overlaps'].forEach(function(m){o[m]=function(){return o}});
   o.single=o.maybeSingle=function(){return Promise.resolve({data:uno,error:null})};o.then=function(a,b){return Promise.resolve(l).then(a,b)};return o}
  var U={id:'u1',email:'a@b.it',user_metadata:{}},S={user:U,access_token:'x'};
  window.supabase={createClient:function(){return{from:cat,rpc:function(n,a){window.__rpc.push([n,a]);var d=n==='mio_codice'?${codice}:null;return{then:function(x,y){return Promise.resolve({data:d,error:null}).then(x,y)},maybeSingle:function(){return Promise.resolve({data:null,error:null})},single:function(){return Promise.resolve({data:null,error:null})}}},
   auth:{getUser:function(){return Promise.resolve({data:{user:U},error:null})},getSession:function(){return Promise.resolve({data:{session:S},error:null})},onAuthStateChange:function(f){setTimeout(function(){f('INITIAL_SESSION',S)},300);return{data:{subscription:{unsubscribe:function(){}}}}},mfa:{listFactors:function(){return Promise.resolve({data:{totp:[],all:[]},error:null})},getAuthenticatorAssuranceLevel:function(){return Promise.resolve({data:{currentLevel:'aal1',nextLevel:'aal1'},error:null})}},signOut:function(){return Promise.resolve({})}},
   storage:{from:function(){return{getPublicUrl:function(){return{data:{publicUrl:''}}},createSignedUrl:function(){return Promise.resolve({data:null})}}}},
   channel:function(){var c={on:function(){return c},subscribe:function(){return c}};return c},removeChannel:function(){}}}}})();`;
let n = 0, ko = 0; const ok = (t, c, e) => { n++; if (!c) { ko++; console.log('ROSSO', t, e === undefined ? '' : JSON.stringify(e)); } };
async function apri(br, w, imp, codice, senzaRete) {
  const c = await br.newContext({ viewport: { width: w, height: w < 700 ? 812 : 1000 }, deviceScaleFactor: w < 700 ? 2 : 1, isMobile: w < 700, hasTouch: w < 700, acceptDownloads: true, userAgent: 'Mozilla/5.0 Chrome/140' });
  await c.addInitScript('Object.defineProperty(navigator,"webdriver",{get:function(){return false}})');
  const scritte = [];
  await c.route(u => !/^http:\/\/localhost/.test(u.href), r => {
    const u = r.request().url();
    if (/qr-code-styling/.test(u) && !senzaRete) return r.fulfill({ contentType: 'text/javascript', path: LIB + '/node_modules/qr-code-styling/lib/qr-code-styling.js' });
    if (/jspdf/.test(u) && !senzaRete) return r.fulfill({ contentType: 'text/javascript', path: LIB + '/node_modules/jspdf/dist/jspdf.umd.min.js' });
    if (/supabase/.test(u) && /\.js/.test(u)) return r.fulfill({ contentType: 'text/javascript', body: STUB(imp, codice) });
    if (/visite_clienti/.test(u)) { scritte.push(JSON.parse(r.request().postData())); return r.fulfill({ status: 201, body: '' }); }
    return r.abort();
  });
  const p = await c.newPage(); p.errori = []; p.scritte = scritte; p.on('pageerror', e => p.errori.push(e.message)); return p;
}
(async () => {
  await new Promise(k => srv.listen(0, k)); const B = 'http://localhost:' + srv.address().port + '/';
  const br = await chromium.launch();
  const nomi = { impresa: 'Rossi Costruzioni', artigiano: 'Costruzioni edifici residenziali e non residenziali di nicola ieda', professionisti: 'Studio <b>Verdi</b> & Figli' };
  const TIPI = { impresa: 'impresa', artigiano: 'artigiano', professionisti: 'professionista' };
  for (const [q, nome] of Object.entries(nomi)) for (const w of [1440, 375]) {
    const p = await apri(br, w, IMP(nome, TIPI[q]), 3), t = q + ' ' + w + ': ';
    await p.goto(B + 'pannello-' + q + '.html', { waitUntil: 'load' }); await p.waitForTimeout(2500);
    await p.evaluate(() => (0, eval)('apriModalQRCode()'));
    await p.waitForSelector('.ac-foglio svg', { timeout: 15000 }); await p.waitForTimeout(800);
    ok(t + 'una carta sola', await p.locator('.ac-card').count() === 1);
    ok(t + 'quante persone', /^3 persone sono arrivate/.test(await p.locator('.ac-quanti').innerText()));
    ok(t + 'indirizzo del QR', (await p.locator('#qr-url-line').textContent()) === 'https://trovaimpresa.com/q/515');
    ok(t + 'niente scappa di lato', await p.evaluate(() => { const r = document.querySelector('.ac-card').getBoundingClientRect(); return r.right <= innerWidth + 1 && r.left >= -1; }));
    ok(t + 'testi >= 14px', await p.evaluate(() => [...document.querySelectorAll('.ac-card h3,.ac-card p,.ac-card li,.ac-giu,.ac-quanti')].every(e => parseFloat(getComputedStyle(e).fontSize) >= 14)));
    ok(t + 'i nomi stanno nel foglio', await p.evaluate(() => { const s = document.querySelector('.ac-foglio svg'), f = s.getBoundingClientRect(); return [...s.querySelectorAll('text')].every(x => { const r = x.getBoundingClientRect(); return r.left > f.left && r.right < f.right; }); }));
    ok(t + 'niente tag veri dal nome', await p.locator('.ac-foglio b').count() === 0);
    const [d] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), p.locator('.ac-giu').click()]);
    await d.saveAs(path.join(OUT, `adesivo-${q}-${w}.pdf`)); await p.waitForTimeout(300);
    ok(t + 'nome del file', d.suggestedFilename() === 'adesivo-cantiere-trovaimpresa.pdf');
    ok(t + 'contato una volta', await p.evaluate(() => __rpc.filter(x => x[0] === 'profilo_segna' && x[1]._che === 'adesivo').length) === 1);
    if (w === 1440) { const [g] = await Promise.all([p.waitForEvent('download'), p.locator('#sec-qrcode .profilo-card > button').click()]); await g.saveAs(path.join(OUT, `qr-${q}.png`)); }
    ok(t + 'nessun errore', !p.errori.length, p.errori);
    await p.evaluate(() => { document.querySelector('#qrSuccessBox').style.display = 'none'; document.querySelector('.ac-msg').hidden = true; scrollTo(0, 0); });
    await p.screenshot({ path: path.join(OUT, `foto-${q}-${w}.png`), fullPage: w === 375 });
    await p.context().close();
  }
  /* senza rete: lo dice, e non conta */
  let p = await apri(br, 1440, IMP('X'), 0, true); await p.goto(B + 'pannello-impresa.html'); await p.waitForTimeout(2000);
  await p.evaluate(() => (0, eval)('apriModalQRCode()')); await p.waitForTimeout(500);
  await p.locator('.ac-giu').click(); await p.waitForTimeout(800);
  ok('senza rete lo dice', /non è partito/.test(await p.locator('.ac-msg').innerText())); ok('senza rete non conta', await p.evaluate(() => !__rpc.some(x => x[1] && x[1]._che === 'adesivo')));
  ok('zero persone: riga nascosta', await p.locator('.ac-quanti').isHidden()); await p.context().close();
  /* scheda spenta */
  const s = Object.assign(IMP('X'), { vetrina_attiva: false }); p = await apri(br, 1440, s, 0); await p.goto(B + 'pannello-impresa.html'); await p.waitForTimeout(2000);
  await p.evaluate(() => (0, eval)('apriModalQRCode()')); await p.waitForTimeout(800);
  ok('scheda spenta: non si scarica', await p.locator('.ac-giu').isDisabled() && /spenta/.test(await p.locator('.ac-msg').innerText())); await p.context().close();
  /* chi arriva dal codice si conta, una volta; chi arriva normale no */
  p = await apri(br, 375, IMP('X'), 0); await p.goto(B + 'profilo-impresa.html?id=515&da=adesivo'); await p.waitForTimeout(1500); await p.reload(); await p.waitForTimeout(1500);
  ok('codice contato una volta', p.scritte.filter(x => x.tipo === 'codice' && x.impresa_id === 515).length === 1, p.scritte); ok('anche come scheda aperta', p.scritte.filter(x => x.tipo === 'scheda').length === 1); await p.context().close();
  p = await apri(br, 375, IMP('X'), 0); await p.goto(B + 'profilo-impresa.html?id=515'); await p.waitForTimeout(1500);
  ok('visita normale: niente codice', !p.scritte.some(x => x.tipo === 'codice') && p.scritte.length === 1, p.scritte); await p.context().close();
  /* Studio Web: cartello e adesivo del furgone escono ancora */
  p = await apri(br, 1440, IMP('X'), 0); await p.goto(B + 'pannello-impresa.html'); await p.waitForTimeout(1500);
  for (const f of ['sitoCartelloPdf', 'sitoAdesivoPdf', 'sitoLocandinaPdf']) { const [d] = await Promise.all([p.waitForEvent('download'), p.evaluate(f => { window[f]({ nome: 'Edil X', frase: 'Lavori fatti bene', citta: 'Rieti', telefono: '333 1234567', url: 'https://edilx.it', lavori: ['Bagni'] }, f + '.pdf'); }, f)]); await d.saveAs(path.join(OUT, f + '.pdf')); ok('Studio Web ' + f, fs.statSync(path.join(OUT, f + '.pdf')).size > 50000); }
  await br.close(); srv.close(); console.log(ko ? ko + ' ROSSE su ' + n : 'VERDE ' + n + '/' + n); process.exit(ko ? 1 : 0);
})();
