/* =====================================================================
   23 dicembre 2026 — L'APP DELL'OPERAIO SI APRE ANCHE SENZA INTERNET
   Vale SOLO per /gestionale-operatore (scope messo da js/op-senza-rete.js).
   Le notifiche restano a sw-gestionale.js: qui niente «push».

   Regola unica: PRIMA LA RETE, sempre. La copia sul telefono serve solo se la
   rete non c'e' o non risponde entro ATTESA. Cosi' nessuno resta con l'app
   vecchia dopo una pubblicazione.
   ⛔ Mai i dati: database, accesso, foto private e functions non passano di qui.
   ===================================================================== */
var DISPENSA = 'operaio-v1', PAGINA = '/gestionale-operatore.html', ATTESA = 4000;
var FUORI = ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com', 'unpkg.com'];
var SEMPRE = ['https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'];   /* il PDF del mese */

function buona(u) {
  if (u.origin === self.location.origin) return /\.(js|css|woff2?|ttf|png|svg|jpe?g|webp|ico|json)$/i.test(u.pathname) && u.pathname.indexOf('/.netlify/') !== 0;
  return FUORI.indexOf(u.hostname) >= 0;
}
/* la copia: tiene una sola versione per file (via quelle col ?v= di prima) */
async function metti(chiave, r) {
  if (!r || !r.ok) return;
  var c = await caches.open(DISPENSA);
  if (chiave.indexOf(self.location.origin) === 0) {
    var vecchie = await c.keys(chiave, { ignoreSearch: true });
    for (var i = 0; i < vecchie.length; i++) if (vecchie[i].url !== chiave) await c.delete(vecchie[i]);
  }
  /* una risposta arrivata da un rinvio non si puo' usare per aprire una pagina: si rifa' pulita */
  await c.put(chiave, r.redirected ? new Response(await r.blob(), { status: 200, headers: r.headers }) : r);
}
async function prendi(url) {
  var u = new URL(url, self.location.origin);
  var r = await fetch(u.href, { mode: 'cors', credentials: 'omit' });
  await metti(u.href, r.clone());
  return r;
}
async function riempi(l) {
  await Promise.all(l.map(function (x) { return prendi(x).catch(function () {}); }));
}

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil((async function () {
    var r = await fetch(PAGINA, { cache: 'no-cache' }), t = await r.clone().text(), l = [], m;
    await metti(self.location.origin + PAGINA, r);
    var re = /<(?:script|link|img)[^>]*?(?:src|href)="([^"]+)"/g;
    while ((m = re.exec(t))) { var u = new URL(m[1].replace(/&amp;/g, '&'), self.location.origin); if (buona(u) || FUORI.indexOf(u.hostname) >= 0) l.push(u.href); }
    await riempi(l.concat(SEMPRE));
  })());
});
self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    var k = await caches.keys();
    await Promise.all(k.filter(function (x) { return x.indexOf('operaio-') === 0 && x !== DISPENSA; }).map(function (x) { return caches.delete(x); }));
    await self.clients.claim();
  })());
});
/* la pagina dice cosa ha caricato dopo (pezzi chiamati dal codice, caratteri) */
self.addEventListener('message', function (e) {
  if (!e.data || e.data.tipo !== 'tieni' || !Array.isArray(e.data.file)) return;
  e.waitUntil((async function () {
    var c = await caches.open(DISPENSA), l = [];
    for (var i = 0; i < e.data.file.length && i < 200; i++) {
      try { var u = new URL(e.data.file[i]); if (buona(u) && !(await c.match(u.href))) l.push(u.href); } catch (x) {}
    }
    await riempi(l);
  })());
});

self.addEventListener('fetch', function (e) {
  var q = e.request; if (q.method !== 'GET') return;
  var u = new URL(q.url), pag = q.mode === 'navigate';
  if (pag ? u.pathname.replace(/\.html$/, '') !== PAGINA.replace(/\.html$/, '') : !buona(u)) return;
  var chiave = pag ? self.location.origin + PAGINA : u.href;
  e.respondWith((async function () {
    var c = await caches.open(DISPENSA);
    var copia = await c.match(chiave) || (u.origin === self.location.origin ? await c.match(chiave, { ignoreSearch: true }) : null);
    var rete = fetch(q).then(function (r) {
      if (r.ok) e.waitUntil(metti(chiave, r.clone()).catch(function () {}));
      return r;
    });
    if (!copia) return rete;
    var tempo = new Promise(function (ok) { setTimeout(function () { ok(null); }, ATTESA); });
    try { var r = await Promise.race([rete, tempo]); if (r && (r.ok || r.type === 'opaque' || r.type === 'opaqueredirect')) return r; } catch (x) {}
    rete.catch(function () {});
    return copia;
  })());
});
