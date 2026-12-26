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
      ok(t + '4 righe', righe.join('|') === 'Modifica la tua pagina|Guarda la tua pagina|Le tue recensioni|QR Code profilo', righe);
      ok(t + 'di lato non scappa', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      ok(t + 'i tre pulsanti delle visite', await p.locator('#hr-clienti [data-k=vis] .hr-b:visible').count() === 3);
      const [pop] = await Promise.all([p.context().waitForEvent('page'), p.locator('#hr-clienti .hr-b', { hasText: 'Cerca nella tua città' }).click()]);
      ok(t + 'cerca nella tua citta', /cerca-(imprese|artigiani|professionisti)\.html\?citta=Rieti/.test(pop.url()), pop.url()); await pop.close();
      /* 24 dic 2026: un posto solo. Niente bottoni sulle foto, «Modifica la tua pagina» ben visibile, stesso colore e scritta della scheda */
      ok(t + 'niente personalizza', await p.locator('#btn-personalizza,#btn-copertina,#btn-riposiziona,#btn-logo,#sec-personalizza,[data-card-id=personalizza-pannello]').count() === 0);
      const te = await p.evaluate(() => { const q = s => document.querySelector(s), m = q('.dash-modifica').getBoundingClientRect(), c = q('#dash-cover'), r = c.getBoundingClientRect(); return { alto: m.height, giu: m.top >= r.bottom, bg: getComputedStyle(q('#dash-hero')).backgroundImage, car: getComputedStyle(q('#dash-nome-impresa')).fontFamily, forma: r.width / r.height, cop: getComputedStyle(c).backgroundImage }; });
      ok(t + 'pulsante grande sotto la copertina', te.alto >= 56 && te.giu, te);
      ok(t + 'colore di base della scheda', /rgb\(10, 42, 77\)/.test(te.bg) && /Inter/.test(te.car), te);
      if (w < 700) ok(t + 'la foto si vede tutta', Math.abs(te.forma - 1500 / 900) < .03, te.forma);
      /* pagina visibile: anteprima normale, niente avviso */
      await p.evaluate(() => showSection('anteprima')); await p.waitForTimeout(1500);
      ok(t + 'anteprima normale', !/crea=1/.test(scheda(p).url()) && await p.locator('#anteprima-avviso').count() === 0);
      /* chi chiama le sezioni vecchie finisce nel posto nuovo */
      for (const [che, h] of [['showSectionById("foto-lavori")', 'foto'], ['emiliaPortami("prezzi")', 'prezzi'], ['document.querySelector("[data-card-id=video-azienda]").click()', 'video'], ['emiliaPortami("accesa")', 'accesa'], ['showSection("personalizza")', 'stile']]) {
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
  /* ---- 24 dic 2026: foto in alto e logo, «Cambia» e «Sposta»; il pannello li copia ---- */
  if (!process.env.FOTO) for (const w of [1440, 375]) {
    const t = 'cima ' + w + ': ', p = await apri(br, w, dati('impresa', { personalizzazione: { banner_url: foto(3), colore_header: '#0066ff', scheda: { alto: 'colore' } } }));
    await p.goto(B + 'crea-profilo.html#foto'); await p.waitForSelector('.cm.cop .ft'); await p.waitForTimeout(2500); const f = scheda(p), pos = q => p.evaluate(x => getComputedStyle(document.querySelector('[data-ft=' + x + ']')).backgroundPosition, q);
    ok(t + 'dice che non si vede', /Solo colore/.test(await p.locator('.cm.cop .av').innerText())); await p.locator('.cm.cop [data-x=foto]').click(); await p.waitForTimeout(500);
    ok(t + 'adesso si vede', await p.locator('.cm.cop .av').count() === 0 && await f.locator('#hero-cover').isVisible());
    for (const q of ['cop', 'logo']) {
      await p.locator('.cm.' + q + ' [data-sp]').click(); await p.waitForTimeout(500); const e = p.locator('[data-ft=' + q + ']'); await e.scrollIntoViewIfNeeded(); const r = await e.boundingBox();
      await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await p.mouse.down(); await p.mouse.move(r.x + r.width / 2 + 15, r.y + r.height / 2 + 15, { steps: 4 }); await p.mouse.up();
      const po = await pos(q); ok(t + q + ' spostata', q === 'cop' ? /^50% ([0-4]?\d)%$/.test(po) : /^([0-4]?\d)% 50%$/.test(po), po); await foto1(p, 'sposta-' + q + '-' + w);
      await e.press('ArrowRight'); await e.press('ArrowDown'); ok(t + q + ' anche con le frecce', await pos(q) !== po); await p.locator('.cm.' + q + ' [data-sp=""]').click();
    }
    await p.waitForTimeout(500); ok(t + 'la scheda segue', await f.evaluate(() => getComputedStyle(document.querySelector('#hero-cover')).backgroundPosition) === await pos('cop') && await f.evaluate(() => document.querySelector('#avatar-wrap img').style.objectPosition) === await pos('logo'));
    ok(t + 'niente ancora salvato', await p.evaluate(() => __db().imprese[0].personalizzazione.banner_pos) === undefined);
    await p.locator('.cm.logo input[type=file]').setInputFiles({ name: 'l.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') }); await p.waitForTimeout(1500);
    const lg = await p.evaluate(() => __db().imprese[0].logo_url); ok(t + 'logo nuovo in anteprima, non online', lg === foto(1) && /foto\/2/.test(await f.locator('#avatar-wrap img').getAttribute('src')), lg);
    const cp = await pos('cop'); await p.evaluate(() => { document.querySelector('[data-tab=stile]').click(); document.querySelector('[data-st]').click(); }); await p.locator('#pubblica').click(); await p.waitForTimeout(1500);
    const i = await p.evaluate(() => __db().imprese[0]); ok(t + 'salvato tutto', /foto\/2/.test(i.logo_url) && i.personalizzazione.banner_pos === cp && i.personalizzazione.logo_pos === null && i.personalizzazione.banner_url === foto(3), i.personalizzazione);
    const c1 = await p.evaluate(k => SITO_COLORI[k].c1, i.personalizzazione.scheda.colore); ok(t + 'colore anche per QR e capitolato', i.personalizzazione.colore_header === c1);
    await p.goto(B + 'pannello-impresa.html'); await p.waitForTimeout(3000); const h = await p.evaluate(() => ({ bg: getComputedStyle(document.querySelector('#dash-hero')).backgroundImage, pos: document.querySelector('#dash-cover').style.backgroundPosition, l: document.querySelector('#dash-logo-img').src }));
    const rgb = 'rgb(' + [1, 3, 5].map(n => parseInt(c1.substr(n, 2), 16)).join(', ') + ')'; ok(t + 'il pannello copia', h.bg.includes(rgb) && h.pos === cp && /foto\/2/.test(h.l), h); await p.evaluate(() => scrollTo(0, 0)); await foto1(p, 'pannello-copia-' + w);
    ok(t + 'nessun errore', !p.errori.length, p.errori); await p.context().close();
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
      /* 25 dic 2026: «Vetro liquido» e 48 colori (se ne vedono 16) */
      await vai('stile'); const vt = () => f.evaluate(() => document.body.classList.contains('sn-vetro')); ok(t + 'di base niente vetro', !(await vt()) && await on.locator('[data-k=bordi][data-x=con]').getAttribute('aria-pressed') === 'true');
      await on.locator('[data-k=bordi][data-x=vetro]').click(); await p.waitForTimeout(500); ok(t + 'vetro liquido nella scheda', await vt()); ok(t + 'P. IVA leggibile sul vetro', await f.evaluate(() => [...document.querySelectorAll('.hero-badges .hb')].filter(e => e.offsetParent).every(e => getComputedStyle(e).color !== getComputedStyle(e).backgroundColor)));
      await on.locator('[data-k=bordi][data-x=con]').click(); await p.waitForTimeout(500); ok(t + 'e si toglie', !(await vt()));
      await vai('colore'); ok(t + '16 colori in vista', await on.locator('.cl').count() === 16); await on.locator('[data-tutti]').click(); ok(t + '48 aperti', await on.locator('.cl').count() === 48 && await p.evaluate(() => Object.keys(SITO_COLORI).length) === 48);
      const pr = await on.locator('.cl[aria-pressed=true]').getAttribute('data-x'); await on.locator('.cl[data-x=perla]').click(); await on.locator('[data-tutti]').click(); ok(t + 'il colore scelto resta in vista', await on.locator('.cl').count() === 16 && await on.locator('.cl[data-x=perla][aria-pressed=true]').isVisible()); await on.locator('.cl[data-x=' + pr + ']').click();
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
  /* ---- 26 dic 2026: «Cosa fai», marche e lavori particolari (js/sa-fare.js) ---- */
  const CASI = [['idraulico', 'artigiano', { mestiere: 'Idraulica', mestieri: ['Idraulica'] }], ['edile', 'impresa', { mestiere: 'Ristrutturazione', mestieri: ['Ristrutturazione', 'Pittura e tinteggiatura'] }], ['geometra', 'professionista', { mestiere: 'geometra', mestieri: ['geometra'] }], ['lavatrici', 'artigiano', { mestiere: 'Riparazione elettrodomestici', mestieri: ['Riparazione elettrodomestici'] }]];
  for (const [nome, tipo, ex] of CASI) for (const w of [1440, 375]) {
    const t = 'cosa fai ' + nome + ' ' + w + ': ', p = await apri(br, w, dati(tipo, ex)); await p.goto(B + 'crea-profilo.html#fare'); await p.waitForSelector('.g.on .sf'); await p.waitForTimeout(2500); await foto1(p, `fare-${nome}-${w}`);
    if (!process.env.FOTO) {
      const f = scheda(p), sf = x => p.locator(`.g.on [data-sf="${x}"]`), su = async x => await sf(x).getAttribute('aria-pressed') === 'true', DB = () => p.evaluate(() => __db().imprese[0].sa_fare), sv = async () => (await f.locator('#sn-servizi').innerText()).replace(/\s+/g, ' ');
      const metti = async (k, v, invio) => { await p.locator(`.g.on [data-sfi="${k}"]`).fill(v); if (invio) await p.keyboard.press('Enter'); else await sf('+|' + k).click(); await p.waitForTimeout(300); };
      ok(t + 'si apre qui', await p.locator('.g.on').getAttribute('data-g') === 'fare'); ok(t + 'pubblica spento', await p.locator('#pubblica').isDisabled());
      ok(t + 'di lato non scappa', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)); ok(t + 'tasti >= 44', await p.evaluate(() => [...document.querySelectorAll('.g.on button')].every(e => e.offsetHeight >= 44)));
      ok(t + 'niente di vuoto nella scheda', !/Lavori particolari|Marche/.test(await sv()));
      ok(t + 'marche solo a chi serve', await p.locator('.g.on .sfr').count() === ({ idraulico: 5, lavatrici: 1 }[nome] || 0) && await p.locator('.g.on .piu[data-sf^="a|"]').count() === { idraulico: 11, edile: 16, geometra: 0, lavatrici: 15 }[nome], await p.locator('.g.on .piu').count());
      if (nome === 'idraulico') {
        await sf('m|caldaie|Vaillant').click(); await sf('m|caldaie|Ariston').click(); await p.waitForTimeout(300); ok(t + 'due marche', await su('m|caldaie|Vaillant') && await su('m|caldaie|Ariston') && /Caldaie Vaillant, Ariston/.test(await sv()), await sv());
        await sf('m|caldaie|*').click(); ok(t + 'tutte spegne le altre', await su('m|caldaie|*') && !(await su('m|caldaie|Vaillant'))); await sf('m|caldaie|Baxi').click(); ok(t + 'una spegne tutte', await su('m|caldaie|Baxi') && !(await su('m|caldaie|*')));
        await metti('caldaie', 'vaillant'); ok(t + 'scritta = quella dell elenco', await su('m|caldaie|Vaillant') && await sf('m|caldaie|vaillant').count() === 0);
        await metti('caldaie', 'Cosmogas "X" <b>', true); ok(t + 'marca sua con Invio', /Cosmogas "X" <b>/.test(await sv()), await sv());
        await metti('caldaie', 'www.sito.it'); ok(t + 'niente link', await p.locator('.tst.ko').count() === 1 && !/sito\.it/.test(await sv())); await p.locator('.g.on [data-sfi=caldaie]').fill('');
        await sf('a|elettrodomestici').click(); await sf('m|elettrodomestici|Bosch').click(); await p.waitForTimeout(300); ok(t + 'altro: lavatrici', /Lavatrici, forni e frigoriferi Bosch/.test(await sv()), await sv());
        await p.locator('.g.on [data-sfi=lavori]').fill('Presepi in muratura'); await sf('l|Ricerca perdite').click(); await p.waitForTimeout(300); ok(t + 'quello che scrivo resta', await p.locator('.g.on [data-sfi=lavori]').inputValue() === 'Presepi in muratura');
        await p.locator('#pubblica').click(); await p.waitForTimeout(1500); const d = await DB();
        ok(t + 'salvato, anche lo scritto', JSON.stringify(d) === JSON.stringify({ marche: { caldaie: ['Baxi', 'Vaillant', 'Cosmogas "X" <b>'], elettrodomestici: ['Bosch'] }, lavori: ['Ricerca perdite', 'Presepi in muratura'] }), d);
        await p.reload(); await p.waitForSelector('.g.on .sf'); await p.waitForTimeout(2500); ok(t + 'riaperta: c e tutto', await su('m|caldaie|Baxi') && await su('l|Presepi in muratura') && await p.locator('.g.on .sfr').count() === 6);
        await sf('m|caldaie|Baxi').click(); await sf('l|Ricerca perdite').click(); await p.locator('#pubblica').click(); await p.waitForTimeout(1500); ok(t + 'tolte', !JSON.stringify(await DB()).match(/Baxi|perdite/));
      } else {
        const x = { edile: 'Muri a sassi', lavatrici: 'Lavastoviglie' }[nome] || 'Sanatorie difficili'; if (nome === 'lavatrici') ok(t + 'marche gia aperte', await sf('m|elettrodomestici|Bosch').count() === 1); await sf('l|' + x).click(); await p.waitForTimeout(300); ok(t + 'lavoro in anteprima', (await sv()).includes('Lavori particolari ' + x), await sv());
        if (nome === 'edile') { ok(t + 'vedi altri', await sf('t').count() === 1); await sf('t').click(); ok(t + 'elenco intero', await sf('l|Stucco veneziano').count() === 1 && await sf('t').count() === 0); }
        await p.locator('#pubblica').click(); await p.waitForTimeout(1500); ok(t + 'salvato', JSON.stringify(await DB()) === JSON.stringify({ marche: {}, lavori: [x] }), await DB());
      }
      ok(t + 'nessun errore', !p.errori.length, p.errori);
    }
    await p.context().close();
  }
  /* il cliente apre la scheda: le vede; con dati rotti o vecchi la scheda regge */
  if (!process.env.FOTO) for (const w of [1440, 375]) for (const [nome, v, vede] of [['piena', { marche: { caldaie: ['Vaillant'], clima: ['*'], inventata: ['X'] }, lavori: ['Muri a sassi', '<img src=x>'] }, true], ['vuota', null, false], ['rotta', { marche: 'x', lavori: 5 }, false]]) {
    const t = 'cliente ' + nome + ' ' + w + ': ', p = await apri(br, w, dati('artigiano', { sa_fare: v, mestiere: 'Idraulica', email_confermata: true })); await p.goto(B + 'profilo-impresa.html?id=515'); await p.waitForTimeout(3000);
    const s = (await p.locator('#sn-servizi').innerText()).replace(/\s+/g, ' ');
    ok(t + 'testo', vede ? /Lavori particolari Muri a sassi <img src=x> Marche su cui lavoriamo Caldaie Vaillant Condizionatori Tutte le marche$/.test(s) : !/Lavori particolari|Marche/.test(s), s);
    ok(t + 'di lato non scappa', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)); ok(t + 'nessun errore', !p.errori.length, p.errori);
    if (nome === 'piena') await p.locator('#sn-servizi').screenshot({ path: path.join(OUT, `fare-cliente-${w}.png`) });
    await p.context().close();
  }
  await br.close(); srv.close(); if (!process.env.FOTO) console.log(ko ? ko + ' ROSSE su ' + n : 'VERDE ' + n + '/' + n); process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
