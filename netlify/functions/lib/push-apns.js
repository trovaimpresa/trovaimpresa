// =====================================================================
// 12 dicembre 2026 — GLI AVVISI DENTRO LE APP iPhone (APNs di Apple)
// Le app (TrovaImpresa Italia, Gestionale Edilizia, Giornate di cantiere)
// non hanno il web push di Safari: gli avvisi li porta Apple (APNs).
// Il telefono sta in gest_avvisi_sera come tutti gli altri, con
//   endpoint = 'apns://<bundle id dell'app>/<token del telefono>'
// cosi' tutte le funzioni che leggono la tabella (avvisaTelefoni, giro
// della sera, note-avvisi...) non cambiano: manda() di push-chiavi.js
// vede 'apns://' e passa di qui.
//
// Chiave (variabili Netlify, la mette Alex — mai in un file):
//   APNS_KEY_ID  = 972ZUL52SK
//   APNS_TEAM_ID = TAA8U3CV4C
//   APNS_KEY     = il contenuto del file AuthKey_972ZUL52SK.p8
// ⛔ Apple vuole HTTP/2 (fetch di Node non lo fa): si usa http2 di Node.
// ⛔ Il «gettone» firmato (JWT) va rifatto fra 20 e 60 minuti: piu' spesso
//    Apple risponde TooManyProviderTokenUpdates. Qui dura 50 minuti.
// =====================================================================
const http2 = require('http2');
const crypto = require('crypto');

const APP_OK = ['com.trovaimpresa.app', 'com.trovaimpresa.gestionale', 'com.trovaimpresa.giornate'];
const HOST_PROD = 'https://api.push.apple.com';
const HOST_PROVA = 'https://api.sandbox.push.apple.com';
let jwtCache = null;

const b64u = b => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

function chiaveP8() {
  /* 12 dic 2026: la casella di Netlify e' su una riga sola e cambia gli a
     capo in spazi. Qui si tiene solo il «corpo» della chiave (base64) e si
     rifanno le righe BEGIN/END come le vuole Node, comunque sia incollata. */
  const k = String(process.env.APNS_KEY || '')
    .replace(/\\n/g, '\n')
    .replace(/-----(BEGIN|END)[A-Z ]*-----/g, '')
    .replace(/[^A-Za-z0-9+/=]/g, '');
  if (!k) return null;
  return '-----BEGIN PRIVATE KEY-----\n' + k.match(/.{1,64}/g).join('\n') + '\n-----END PRIVATE KEY-----\n';
}

function pronta() { return !!(process.env.APNS_KEY_ID && process.env.APNS_TEAM_ID && chiaveP8()); }

function gettone() {
  const ora = Math.floor(Date.now() / 1000);
  if (jwtCache && ora - jwtCache.iat < 50 * 60) return jwtCache.t;
  const h = b64u(JSON.stringify({ alg: 'ES256', kid: process.env.APNS_KEY_ID }));
  const p = b64u(JSON.stringify({ iss: process.env.APNS_TEAM_ID, iat: ora }));
  let firma;
  try { firma = crypto.sign('sha256', Buffer.from(h + '.' + p), { key: crypto.createPrivateKey(chiaveP8()), dsaEncoding: 'ieee-p1363' }); }
  catch (e) { throw new Error('apns chiave: APNS_KEY non leggibile (' + e.message + ')'); }
  jwtCache = { iat: ora, t: h + '.' + p + '.' + b64u(firma) };
  return jwtCache.t;
}

// 'apns://com.trovaimpresa.gestionale/abc123...' -> { topic, token }
function leggiEndpoint(endpoint) {
  const m = /^apns:\/\/([a-z0-9.]+)\/([0-9a-f]{32,200})$/i.exec(String(endpoint || ''));
  if (!m || !APP_OK.includes(m[1])) return null;
  return { topic: m[1], token: m[2].toLowerCase() };
}
function faiEndpoint(topic, token) {
  const t = String(token || '').toLowerCase();
  if (!APP_OK.includes(topic) || !/^[0-9a-f]{32,200}$/.test(t)) return null;
  return 'apns://' + topic + '/' + t;
}

function unaChiamata(host, topic, token, corpo, dati) {
  return new Promise((ok, ko) => {
    let c;
    let tok;
    try { tok = gettone(); } catch (e) { return ko(e); }
    try { c = http2.connect(host); } catch (e) { return ko(new Error('apns rete: ' + e.message)); }
    const fine = (f, v) => { try { c.close(); } catch (_) {} f(v); };
    c.on('error', e => fine(ko, new Error('apns rete: ' + e.message)));
    c.setTimeout(10000, () => fine(ko, new Error('apns: tempo scaduto')));
    const req = c.request({
      ':method': 'POST', ':path': '/3/device/' + token,
      authorization: 'bearer ' + tok,
      'apns-topic': topic, 'apns-push-type': 'alert', 'apns-priority': '10',
      'apns-expiration': String(Math.floor(Date.now() / 1000) + (dati.ttl || 10800)),
      'content-type': 'application/json',
      /* 23 dic 2026: stesso tag = l'avviso nuovo prende il posto del vecchio */
      ...(dati.tag ? { 'apns-collapse-id': String(dati.tag).slice(0, 64) } : {})
    });
    let stato = 0, testo = '';
    req.on('response', h => { stato = h[':status']; });
    req.setEncoding('utf8');
    req.on('data', d => { testo += d; });
    req.on('end', () => fine(ok, { stato, testo }));
    req.on('error', e => fine(ko, new Error('apns rete: ' + e.message)));
    req.end(corpo);
  });
}

// Stessa forma di manda() del web push: lancia un errore con statusCode
// 410 quando il telefono non c'e' piu' (cosi' chi chiama lo cancella).
async function mandaApns(endpoint, dati) {
  const d = leggiEndpoint(endpoint);
  if (!d) { const e = new Error('apns: telefono non valido'); e.statusCode = 410; throw e; }
  if (!pronta()) throw new Error('apns: mancano APNS_KEY_ID / APNS_TEAM_ID / APNS_KEY su Netlify');
  const corpo = JSON.stringify({
    aps: { alert: { title: dati.titolo || 'TrovaImpresa', body: dati.testo || '' }, ...(dati.muto ? { 'interruption-level': 'passive' } : { sound: 'default' }) },
    url: dati.url || '/gestionale-app.html'
  });
  let r = await unaChiamata(HOST_PROD, d.topic, d.token, corpo, dati);
  let motivo = ''; try { motivo = JSON.parse(r.testo || '{}').reason || ''; } catch (_) {}
  // un'app installata da Xcode ha il token «di prova»: si riprova li' una volta
  if (r.stato === 400 && motivo === 'BadDeviceToken') {
    r = await unaChiamata(HOST_PROVA, d.topic, d.token, corpo, dati);
    try { motivo = JSON.parse(r.testo || '{}').reason || ''; } catch (_) { motivo = ''; }
  }
  if (r.stato === 200) return 200;
  const e = new Error('apns ' + r.stato + ': ' + motivo);
  e.statusCode = (r.stato === 410 || motivo === 'BadDeviceToken' || motivo === 'Unregistered' || motivo === 'DeviceTokenNotForTopic') ? 410 : r.stato;
  throw e;
}

module.exports = { mandaApns, faiEndpoint, leggiEndpoint, pronta, APP_OK };
