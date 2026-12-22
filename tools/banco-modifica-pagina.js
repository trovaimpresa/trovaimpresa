// Banco di «Modifica la tua pagina» e della vetrina dei 3 pannelli (22 dic 2026).
// Apre le pagine VERE; finto solo il database, che applica i filtri e tiene quello che si scrive (anche cambiando pagina).
// Uso: OUT=/dove node tools/banco-modifica-pagina.js            SITO=/altra/copia FOTO=1 → solo le foto
'use strict';
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path'), http = require('http');
const SITO = process.env.SITO || path.join(__dirname, '..'), OUT = process.env.OUT || '/tmp';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, r) => {
  const f = path.join(SITO, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(SITO) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('no'); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const TINTE = ['7a9e7e', 'b08968', '6c8ead', 'a26769'];
const foto = i => 'https://finto.supabase.co/foto/' + i + '.svg';
function dati(tipo, extra) {
  return {
    imprese: [Object.assign({ id: 515, user_id: 'u1', nome: 'Rossi Costruzioni', nome_attivita: 'Rossi Costruzioni', tipo, citta: 'Rieti', provincia: 'Rieti', regione: 'Lazio', email: 'a@b.it', telefono: '0746000000', partita_iva: '01285950570', piano: 'free', descrizione: 'Ristrutturiamo case e bagni. '.repeat(6), mestiere: 'Ristrutturazione', mestieri: ['Ristrutturazione'], vetrina_attiva: true, is_test: false, email_confermata: true, logo_url: foto(1), personalizzazione: { banner_url: foto(3) }, created_at: '2026-08-01' }, extra)],
    lavori_foto: [['a', 'Bagno completo', true, 0, 4], ['b', 'Tetto rifatto', true, 0, 3], ['c', 'Facciata', false, 0, 2], ['d', '', true, 0, 1]].map(([id, titolo, pubblico, ordine, g], i) => ({ id, owner_id: 'u1', titolo, descrizione: titolo ? 'Lavoro fatto a Rieti.' : '', pubblico, ordine, foto: id === 'd' ? '' : foto(i), created_at: '2026-10-0' + g })),
    prezzi_impresa: [['p1', 'Rifacimento bagno completo', 6000, 'lavoro', 0], ['p2', 'Tinteggiatura', 8.5, 'mq', 1]].map(([id, voce, prezzo, unita, ordine]) => ({ id, owner_id: 'u1', voce, prezzo, unita, a_partire_da: true, nota: null, ordine, created_at: '2026-10-01' })),
    video_lavori: [{ id: 7, impresa_id: 515, video_url: 'https://youtu.be/abcdefghijk', descrizione: 'Un cantiere', created_at: '2026-10-01' }],
    altro: [{ id: 1, owner_id: 'altri' }]
  };
}
const STUB = db => `(function(){var K='__db',DB=JSON.parse(sessionStorage.getItem(K)||'null')||${JSON.stringify(db)};
 function tieni(){sessionStorage.setItem(K,JSON.stringify(DB))} tieni();window.__db=function(){return JSON.parse(sessionStorage.getItem(K))};window.__chiamate=[];
 function T(t){DB=JSON.parse(sessionStorage.getItem(K));if(t==='imprese_pubbliche')return DB.imprese.filter(function(x){return x.vetrina_attiva!==false&&!x.is_test&&x.email_confermata});return DB[t]||(DB[t]=[])}
 function cat(t){var f=[],o={},op='select',val,ord=[],lim=0,uno=false,forse=false;
  function gira(){if(op!=='select')window.__chiamate.push([op,t,val]);if(window.__rompi===t&&op!=='select')return{data:null,error:{message:'rotto'}};var R=T(t),ok=function(r){return f.every(function(x){return x(r)})},out;
   if(op==='insert'){out=[].concat(val).map(function(v){var r=Object.assign({id:t==='video_lavori'?Date.now():'n'+Math.random().toString(36).slice(2),created_at:new Date().toISOString()},t==='prezzi_impresa'?{owner_id:'u1'}:{},v);R.push(r);return r});tieni()}
   else if(op==='update'){out=R.filter(ok);out.forEach(function(r){Object.assign(r,val)});tieni()}
   else if(op==='delete'){out=R.filter(ok);DB[t]=R.filter(function(r){return!ok(r)});tieni()}
   else{out=R.filter(ok).slice();ord.slice().reverse().forEach(function(k){out.sort(function(a,b){var x=a[k[0]],y=b[k[0]];return(x<y?-1:x>y?1:0)*(k[1]?1:-1)})});if(lim)out=out.slice(0,lim)}
   out=JSON.parse(JSON.stringify(out));return{data:uno?(out[0]||null):out,error:null,count:out.length}}
  ['neq','gt','gte','lt','lte','in','is','like','ilike','not','or','range','filter','match','contains','overlaps'].forEach(function(m){o[m]=function(){return o}});
  o.select=function(){return o};o.eq=function(c,v){f.push(function(r){return String(r[c])===String(v)});return o};o.order=function(c,x){ord.push([c,!x||x.ascending!==false]);return o};o.limit=function(n){lim=n;return o};
  ['insert','update','upsert','delete'].forEach(function(m){o[m]=function(v){op=m;val=v;return o}});o.single=o.maybeSingle=function(){uno=true;return Promise.resolve(gira())};
  o.then=function(a,b){return new Promise(function(k){setTimeout(function(){k(gira())},20)}).then(a,b)};return o}
 var U={id:'u1',email:'a@b.it',user_metadata:{}},S={user:U,access_token:'x'},n=0;
 window.supabase={createClient:function(){return{from:cat,rpc:function(q,a){var d=q==='mie_visite_scheda'?[{ultimi_30:12}]:q==='scheda_impresa'?(T('imprese_pubbliche').filter(function(x){return x.id==a._id})[0]||null):null;return{then:function(x,y){return Promise.resolve({data:d,error:null}).then(x,y)},catch:function(){},maybeSingle:function(){return Promise.resolve({data:d,error:null})},single:function(){return Promise.resolve({data:d,error:null})}}},
  auth:{getUser:function(){return Promise.resolve({data:{user:U},error:null})},getSession:function(){return Promise.resolve({data:{session:S},error:null})},onAuthStateChange:function(f){setTimeout(function(){f('INITIAL_SESSION',S)},300);return{data:{subscription:{unsubscribe:function(){}}}}},mfa:{listFactors:function(){return Promise.resolve({data:{totp:[],all:[]},error:null})},getAuthenticatorAssuranceLevel:function(){return Promise.resolve({data:{currentLevel:'aal1',nextLevel:'aal1'},error:null})}},signOut:function(){return Promise.resolve({})}},
  storage:{from:function(){return{upload:function(){return Promise.resolve({data:{},error:null})},getPublicUrl:function(){return{data:{publicUrl:'https://finto.supabase.co/foto/2.svg?n='+(++n)}}},createSignedUrl:function(){return Promise.resolve({data:null})}}}},
  channel:function(){var c={on:function(){return c},subscribe:function(){return c}};return c},removeChannel:function(){}}}}})();`;
let n = 0, ko = 0; const ok = (t, c, e) => { n++; if (!c) { ko++; console.log('ROSSO', t, e === undefined ? '' : JSON.stringify(e)); } };
async function apri(br, w, db) {
  const mob = w < 700, c = await br.newContext({ viewport: { width: w, height: mob ? 812 : 1000 }, deviceScaleFactor: mob ? 2 : 1, isMobile: mob, hasTouch: mob, userAgent: 'Mozilla/5.0 Chrome/140' });
  await c.route(u => !/^http:\/\/localhost/.test(u.href), r => {
    const u = r.request().url();
    if (/supabase/.test(u) && /\.js/.test(u)) return r.fulfill({ contentType: 'text/javascript', body: STUB(db) });
    if (/finto\.supabase\.co\/foto/.test(u)) { const i = +u.match(/foto\/(\d)/)[1]; return r.fulfill({ contentType: 'image/svg+xml', body: `<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="900"><rect width="1500" height="900" fill="#${TINTE[i]}"/><path d="M200 900V450l300-220 300 220v450zM900 900V560h400v340z" fill="#fff" opacity=".35"/></svg>` }); }
    if (/rpc\/scheda_impresa/.test(u)) { const i = db.imprese[0]; return r.fulfill({ contentType: 'application/json', body: JSON.stringify(i.vetrina_attiva !== false && !i.is_test ? i : null) }); }
    if (/rest\/v1\/imprese_pubbliche/.test(u)) { const i = db.imprese[0]; return r.fulfill({ contentType: 'application/json', body: JSON.stringify(i.vetrina_attiva !== false && !i.is_test ? [i] : []) }); }
    if (/rest\/v1\/prezzi_impresa/.test(u)) return r.fulfill({ contentType: 'application/json', body: JSON.stringify(db.prezzi_impresa) });
    if (/rest\/v1/.test(u)) return r.fulfill({ contentType: 'application/json', body: '[]' });
    return r.abort();
  });
  const p = await c.newPage(); p.errori = []; p.on('pageerror', e => p.errori.push(e.message)); p.finestre = []; p.on('dialog', async d => { p.finestre.push(d.type()); await d.accept(); }); return p;
}
const FILE = { impresa: 'impresa', artigiano: 'artigiano', professionista: 'professionisti' };
(async () => {
  await new Promise(k => srv.listen(0, k)); const B = 'http://localhost:' + srv.address().port + '/', br = await chromium.launch();
  const foto1 = (p, nome) => p.screenshot({ path: path.join(OUT, nome + '.png') });
  const scheda = p => p.frames().find(f => /profilo-impresa/.test(f.url()));
  for (const [tipo, file] of Object.entries(FILE)) for (const w of tipo === 'impresa' ? [1920, 1440, 375] : [1440, 375]) {
    const t = file + ' ' + w + ': ', p = await apri(br, w, dati(tipo));
    await p.goto(B + 'pannello-' + file + '.html'); await p.waitForTimeout(3500);
    await p.evaluate(() => scrollTo(0, 0)); await foto1(p, `cop-${file}-${w}`);
    const r = p.locator('#ho-due'); await r.scrollIntoViewIfNeeded(); await p.waitForTimeout(400); await r.screenshot({ path: path.join(OUT, `vetrina-${file}-${w}.png`) });
    if (!process.env.FOTO) {
      const righe = await p.evaluate(() => [...document.querySelectorAll('#hr-vetrina .hr-r')].filter(e => e.offsetParent).map(e => e.querySelector('b').textContent));
      ok(t + '4 righe', righe.join('|') === 'Guarda la tua pagina|Modifica la tua pagina|Le tue recensioni|QR Code profilo', righe);
      ok(t + 'di lato non scappa', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      ok(t + 'i tre pulsanti delle visite', await p.locator('#hr-clienti [data-k=vis] .hr-b:visible').count() === 3);
      const [pop] = await Promise.all([p.context().waitForEvent('page'), p.locator('#hr-clienti .hr-b', { hasText: 'Cerca nella tua città' }).click()]);
      ok(t + 'cerca nella tua citta', /cerca-(imprese|artigiani|professionisti)\.html\?citta=Rieti/.test(pop.url()), pop.url()); await pop.close();
      /* il pulsante sulla copertina non si accavalla e apre la sezione */
      ok(t + 'pulsanti copertina staccati', await p.evaluate(() => { const b = ['btn-personalizza', 'btn-riposiziona', 'btn-copertina'].map(i => document.getElementById(i)).filter(e => e.offsetParent).map(e => e.getBoundingClientRect()), c = document.getElementById('dash-cover').getBoundingClientRect(); return b.length > 1 && b.every((x, i) => x.top >= c.top && b.every((y, j) => i === j || x.right <= y.left || y.right <= x.left || x.bottom <= y.top || y.bottom <= x.top)); }));
      await p.locator('#btn-personalizza').click(); await p.waitForTimeout(400); ok(t + 'personalizza si apre', await p.locator('#sec-personalizza').isVisible());
      await p.evaluate(() => showSection('dashboard')); await p.waitForTimeout(300);
      await p.evaluate(() => (0, eval)('avviaRiposiziona()')); await p.waitForTimeout(800); ok(t + 'mentre si riposiziona sparisce', await p.locator('#btn-personalizza').isHidden()); await p.evaluate(() => (0, eval)('annullaRiposiziona()')); ok(t + 'e poi torna', await p.locator('#btn-personalizza').isVisible());
      /* pagina visibile: anteprima normale, niente avviso */
      await p.evaluate(() => showSection('anteprima')); await p.waitForTimeout(1500);
      ok(t + 'anteprima normale', !/crea=1/.test(scheda(p).url()) && await p.locator('#anteprima-avviso').count() === 0);
      /* chi chiama le sezioni vecchie finisce nel posto nuovo */
      for (const [che, h] of [['showSectionById("foto-lavori")', 'foto'], ['emiliaPortami("prezzi")', 'prezzi'], ['document.querySelector("[data-card-id=video-azienda]").click()', 'video'], ['emiliaPortami("accesa")', 'accesa']]) {
        await p.evaluate(x => { setTimeout(() => (0, eval)(x), 0); }, che); await p.waitForURL(/crea-profilo/); await p.waitForSelector('.g.on');
        ok(t + che, await p.locator('.g.on').getAttribute('data-g') === h && p.url().endsWith('#' + h), p.url()); await p.goto(B + 'pannello-' + file + '.html'); await p.waitForTimeout(1500);
      }
      ok(t + 'link in modifica-profilo', (fs.readFileSync(path.join(SITO, 'modifica-profilo.html'), 'utf8').match(/href="\/crea-profilo\.html#foto"/g) || []).length === 3);
      ok(t + 'nessun errore', !p.errori.length, p.errori);
    }
    await p.context().close();
  }
  /* ---- pagina spenta e account di prova ---- */
  for (const [nome, ex, frase] of [['spenta', { vetrina_attiva: false }, /spenta/], ['prova', { is_test: true }, /account di prova/]]) for (const w of [1440, 375]) {
    const t = nome + ' ' + w + ': ', p = await apri(br, w, dati('impresa', ex)); await p.goto(B + 'pannello-impresa.html'); await p.waitForTimeout(3000);
    if (nome === 'spenta') { const r = p.locator('#hr-vetrina'); await r.scrollIntoViewIfNeeded(); await r.screenshot({ path: path.join(OUT, `vetrina-spenta-${w}.png`) }); }
    await p.evaluate(() => showSection('anteprima')); await p.waitForTimeout(3000); await p.evaluate(() => scrollTo(0, 0)); await foto1(p, `anteprima-${nome}-${w}`);
    if (!process.env.FOTO) {
      const f = scheda(p); ok(t + 'si vede il nome', /Rossi Costruzioni/.test(await f.locator('#profile-name').innerText()));
      ok(t + 'niente «non disponibile»', !/non è più disponibile/.test(await f.locator('body').innerText()));
      ok(t + 'avviso giusto', frase.test(await p.locator('#anteprima-avviso').innerText())); ok(t + '2 foto, prezzi e video', await f.locator('#foto-lavori-grid article').count() === 2 && await f.locator('#pzs-lista li').count() === 2 && await f.locator('#video-lavori-grid iframe').count() === 1);
      ok(t + 'nuova scheda nascosta', await p.locator('#anteprima-newtab').isHidden()); await p.evaluate(() => (0, eval)('ricaricaAnteprima()')); await p.waitForTimeout(2000); ok(t + 'ricarica va', /Rossi/.test(await scheda(p).locator('#profile-name').innerText())); ok(t + 'nessun errore', !p.errori.length, p.errori);
    }
    await p.context().close();
  }
  /* ---- «Modifica la tua pagina» ---- */
  for (const w of [1440, 375]) {
    const t = 'pagina ' + w + ': ', p = await apri(br, w, dati('impresa')); await p.goto(B + 'crea-profilo.html'); await p.waitForSelector('#tabs button'); await p.waitForTimeout(2500);
    const vai = async k => { const b = p.locator(`[data-tab=${k}]`); if (await b.count()) await b.click(); await p.waitForTimeout(700); }, on = p.locator('.g.on');
    for (const k of ['stile', 'foto', 'prezzi', 'video', 'accesa']) { await vai(k); await foto1(p, `pagina-${k}-${w}`); }
    if (!process.env.FOTO) {
      const f = scheda(p), art = () => f.locator('#foto-lavori-grid article h3').allInnerTexts(), DB = () => p.evaluate(() => __db()), scr = () => p.evaluate(() => __chiamate.filter(c => c[1] !== 'profilo').length);
      ok(t + 'testi >= 14px', await p.evaluate(() => [...document.querySelectorAll('.pan *')].filter(e => e.offsetParent && [...e.childNodes].some(c => c.nodeType === 3 && c.textContent.trim())).every(e => parseFloat(getComputedStyle(e).fontSize) >= 14)));
      ok(t + 'pubblica spento', await p.locator('#pubblica').isDisabled());
      await vai('foto'); ok(t + 'foto: anche la nascosta e quella vuota', await on.locator('.lv').count() === 4); ok(t + 'il cliente ne vede 2', (await art()).join() === 'Bagno completo,Tetto rifatto', await art());
      ok(t + 'una sola «Prima foto»', await on.locator('b.st').count() === 1);
      await on.locator('[data-a="prima:1"]').click(); await p.waitForTimeout(500); ok(t + 'per prima in anteprima', (await art())[0] === 'Tetto rifatto', await art());
      await on.locator('[data-pub="2"]').check(); await p.waitForTimeout(400); ok(t + 'nascosta → si vede', (await art()).length === 3);
      await on.locator('[data-a="foto-no:1"]').click(); await p.waitForTimeout(400); ok(t + 'tolta dall anteprima', !(await art()).includes('Bagno completo')); await on.locator('[data-a="foto-si:1"]').click(); await p.waitForTimeout(400); ok(t + 'rimessa', (await art()).includes('Bagno completo'));
      await on.locator('[data-a="foto-no:3"]').click();
      ok(t + 'prima di pubblicare il database e uguale', await scr() === 0, await p.evaluate(() => __chiamate));
      await vai('prezzi'); await on.locator('[data-a="pz-nuovo"]').click(); await p.waitForTimeout(500); ok(t + 'la casella nuova ha il cursore', await p.evaluate(() => document.activeElement.dataset.pz) === '2:voce');
      await p.keyboard.type('Muretto'); await on.locator('[data-pz="2:testo"]').fill('abc'); await p.waitForTimeout(500); await p.locator('#pubblica').click(); await p.waitForTimeout(400); ok(t + 'prezzo sbagliato fermato', /Muretto/.test(await p.locator('#tst').innerText()) && await scr() === 0); await foto1(p, 'pagina-errore-' + w);
      await on.locator('[data-pz="2:testo"]').fill('1.500,50'); await on.locator('[data-pz="0:testo"]').fill('6500'); await on.locator('[data-a="pz-su:2"]').click(); await p.waitForTimeout(700);
      const pz = await f.locator('#pzs-lista li').allInnerTexts(); ok(t + 'prezzi in anteprima', pz.length === 3 && /6\.500/.test(pz[0]) && /Muretto/.test(pz[1]) && /1\.500,50/.test(pz[1]), pz);
      await on.locator('[data-a="pz-idea:2"]').click(); await p.waitForTimeout(400); ok(t + 'idea', await on.locator('[data-pz="3:voce"]').inputValue() === 'Posa pavimento'); await on.locator('[data-a="pz-no:3"]').click();
      await on.locator('[data-a="pz-no:2"]').click();
      await vai('video'); await on.locator('[data-a="vi-nuovo"]').click(); await on.locator('[data-vi="0:video_url"]').fill('https://facebook.com/x'); await p.locator('#pubblica').click(); await p.waitForTimeout(400); ok(t + 'link sbagliato fermato', /YouTube o Vimeo/.test(await p.locator('#tst').innerText()) && await scr() === 0);
      await on.locator('[data-vi="0:video_url"]').fill('https://vimeo.com/123456'); await on.locator('[data-vi="0:descrizione"]').fill('Il tetto'); await on.locator('[data-vi="1:descrizione"]').fill('Cambiata'); await p.waitForTimeout(700); ok(t + 'due video in anteprima', await f.locator('#video-lavori-grid iframe').count() === 2);
      /* una scrittura che va male: si dice, niente si perde, e la seconda volta riesce */
      await p.evaluate(() => { __rompi = 'video_lavori'; }); await p.locator('#pubblica').click(); await p.waitForTimeout(1200); ok(t + 'errore detto', /i video/.test(await p.locator('#tst').innerText()) && await p.locator('#pubblica').isEnabled());
      await p.evaluate(() => { __rompi = ''; }); await p.locator('#pubblica').click(); await p.waitForTimeout(1500); ok(t + 'pubblicato', /è online/.test(await p.locator('#tst').innerText()), await p.locator('#tst').innerText());
      const d = await DB(), lf = d.lavori_foto.slice().sort((a, b) => b.ordine - a.ordine || (a.created_at < b.created_at ? 1 : -1));
      ok(t + 'foto salvate', lf.length === 3 && lf[0].id === 'b' && lf.find(x => x.id === 'c').pubblico === true && !lf.some(x => x.id === 'd'), lf);
      const pp = d.prezzi_impresa.slice().sort((a, b) => a.ordine - b.ordine); ok(t + 'prezzi salvati', pp.length === 2 && pp[0].prezzo === 6500 && pp[1].voce === 'Muretto' && pp[1].prezzo === 1500.5 && pp[1].owner_id === 'u1' && !('testo' in pp[1]) && !('nuovo' in pp[1]), pp);
      ok(t + 'video salvati', d.video_lavori.length === 2 && d.video_lavori.some(v => v.descrizione === 'Cambiata' && v.id === 7) && d.video_lavori.some(v => v.video_url === 'https://vimeo.com/123456' && v.impresa_id === 515), d.video_lavori);
      ok(t + 'pubblica di nuovo spento', await p.locator('#pubblica').isDisabled());
      /* foto nuova dopo una stella: deve venire dietro o davanti secondo quello che si vede */
      await vai('foto'); await on.locator('[data-f=nuovo]').setInputFiles({ name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') }); await p.waitForTimeout(1000);
      await on.locator('[data-t="0"]').fill('Nuovo'); await on.locator('[data-a="prima:2"]').click(); await p.waitForTimeout(400); const attesi = await art(); await p.locator('#pubblica').click(); await p.waitForTimeout(1500); await p.reload(); await p.waitForSelector('.g.on'); await p.waitForTimeout(2500); await vai('foto');
      ok(t + 'ordine uguale dopo aver ricaricato', (await scheda(p).locator('#foto-lavori-grid article h3').allInnerTexts()).join() === attesi.join() && attesi.includes('Nuovo'), [attesi, await scheda(p).locator('#foto-lavori-grid article h3').allInnerTexts()]);
      /* spegni e riaccendi */
      await vai('accesa'); await on.locator('[data-a=spegni]').click(); await p.waitForTimeout(300); await foto1(p, 'pagina-spegni-' + w); await p.locator('dialog[open] [data-u=no]').click(); ok(t + 'lascia stare non scrive', (await DB()).imprese[0].vetrina_attiva === true);
      await on.locator('[data-a=spegni]').click(); await p.locator('dialog[open] [data-u=si]').click(); await p.waitForTimeout(600); ok(t + 'spenta', (await DB()).imprese[0].vetrina_attiva === false && await p.locator('#spe').isVisible()); await p.waitForTimeout(3500); await foto1(p, 'pagina-spenta-' + w);
      await vai('colore'); await on.locator('[data-x]').nth(3).click(); await p.locator('#pubblica').click(); await p.waitForTimeout(1200); ok(t + 'pubblica da spenta: non dice online', /spenta/.test(await p.locator('#tst').innerText()) && (await DB()).imprese[0].vetrina_attiva === false);
      await p.locator('#spe button').click(); await p.locator('dialog[open] [data-u=si]').click(); await p.waitForTimeout(600); ok(t + 'riaccesa', (await DB()).imprese[0].vetrina_attiva === true && await p.locator('#spe').isHidden());
      ok(t + 'niente finestre grigie', !p.finestre.filter(x => x !== 'beforeunload').length, p.finestre); ok(t + 'nessun errore', !p.errori.length, p.errori);
    }
    await p.context().close();
  }
  await br.close(); srv.close(); if (!process.env.FOTO) console.log(ko ? ko + ' ROSSE su ' + n : 'VERDE ' + n + '/' + n); process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
