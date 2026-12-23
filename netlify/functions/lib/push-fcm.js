// =====================================================================
// 12 dicembre 2026 — GLI AVVISI DENTRO LE APP ANDROID (Firebase FCM)
// Come push-apns.js per l'iPhone: il telefono sta in gest_avvisi_sera con
//   endpoint = 'fcm://<nome tecnico dell'app>/<token del telefono>'
// e manda() di push-chiavi.js vede 'fcm://' e passa di qui.
//
// Chiave: il file .json della chiave Firebase, incollato INTERO da Alex
// nella tabella app_chiavi_fcm (riga id=1, colonna «chiave») — vedi
// sql/app-chiavi-fcm.sql. Mai in un file.
// ⛔ Non su Netlify: le variabili delle funzioni hanno un tetto di 4 KB in
//    tutto e la chiave da sola ne pesa quasi 2 (la pubblicazione fallirebbe).
// (Se un giorno ci fossero FCM_PROJECT_ID / FCM_CLIENT_EMAIL /
//  FCM_PRIVATE_KEY su Netlify, valgono quelle.)
// ⛔ Firebase vuole un gettone di Google (OAuth) che dura 1 ora: si fa qui
//    con il crypto di Node, senza librerie (come push-chiavi.js).
// =====================================================================
const crypto = require('crypto');

const APP_OK = ['com.trovaimpresa.app', 'com.trovaimpresa.gestionale', 'com.trovaimpresa.giornate'];
let oauthCache = null;

const b64u = b => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

let conf = null;   // { progetto, email, chiave } letta una volta
async function leggiConf(sb) {
  if (conf) return conf;
  if (process.env.FCM_PROJECT_ID && process.env.FCM_CLIENT_EMAIL && process.env.FCM_PRIVATE_KEY) {
    conf = { progetto: process.env.FCM_PROJECT_ID, email: process.env.FCM_CLIENT_EMAIL, chiave: process.env.FCM_PRIVATE_KEY };
  } else if (sb) {
    const r = await sb.from('app_chiavi_fcm').select('chiave').eq('id', 1).maybeSingle();
    if (r.error) throw new Error('fcm chiave: ' + r.error.message);
    let j = null; try { j = JSON.parse(String((r.data && r.data.chiave) || '').trim()); } catch (e) { j = null; }
    if (j && j.project_id && j.client_email && j.private_key) conf = { progetto: j.project_id, email: j.client_email, chiave: j.private_key };
  }
  return conf;
}

function chiavePem() {
  /* Si tiene solo il «corpo» (base64) e si rifanno le righe BEGIN/END,
     comunque sia incollata (anche con le virgolette e i \n del JSON). */
  const k = String((conf && conf.chiave) || '')
    .replace(/\\n/g, '\n')
    .replace(/-----(BEGIN|END)[A-Z ]*-----/g, '')
    .replace(/[^A-Za-z0-9+/=]/g, '');
  if (!k) return null;
  return '-----BEGIN PRIVATE KEY-----\n' + k.match(/.{1,64}/g).join('\n') + '\n-----END PRIVATE KEY-----\n';
}
function progetto() { return String((conf && conf.progetto) || '').trim().replace(/^"|"$/g, ''); }
function email() { return String((conf && conf.email) || '').trim().replace(/^"|"$/g, ''); }
function pronta() { return !!(progetto() && email() && chiavePem()); }

async function gettoneGoogle() {
  const ora = Math.floor(Date.now() / 1000);
  if (oauthCache && oauthCache.scade - ora > 300) return oauthCache.t;
  const h = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const p = b64u(JSON.stringify({
    iss: email(), scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token', iat: ora, exp: ora + 3600
  }));
  let firma;
  try { firma = crypto.sign('RSA-SHA256', Buffer.from(h + '.' + p), crypto.createPrivateKey(chiavePem())); }
  catch (e) { throw new Error('fcm chiave: FCM_PRIVATE_KEY non leggibile (' + e.message + ')'); }
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + h + '.' + p + '.' + b64u(firma)
  });
  const b = await r.json().catch(() => ({}));
  if (!r.ok || !b.access_token) throw new Error('fcm accesso ' + r.status + ': ' + (b.error_description || b.error || 'Google non ha dato il gettone'));
  oauthCache = { t: b.access_token, scade: ora + (b.expires_in || 3600) };
  return oauthCache.t;
}

// 'fcm://com.trovaimpresa.gestionale/dK3...:APA91b...' -> { app, token }
// ⛔ Il token di Firebase ha maiuscole, «:», «-» e «_»: non si cambia.
function leggiEndpoint(endpoint) {
  const m = /^fcm:\/\/([a-z0-9.]+)\/([A-Za-z0-9:_-]{20,400})$/.exec(String(endpoint || ''));
  if (!m || !APP_OK.includes(m[1])) return null;
  return { app: m[1], token: m[2] };
}
function faiEndpoint(app, token) {
  const t = String(token || '');
  if (!APP_OK.includes(app) || !/^[A-Za-z0-9:_-]{20,400}$/.test(t)) return null;
  return 'fcm://' + app + '/' + t;
}

// Stessa forma di mandaApns(): errore con statusCode 410 quando il
// telefono non c'e' piu' (cosi' chi chiama lo cancella).
async function mandaFcm(sb, endpoint, dati) {
  const d = leggiEndpoint(endpoint);
  if (!d) { const e = new Error('fcm: telefono non valido'); e.statusCode = 410; throw e; }
  await leggiConf(sb);
  if (!pronta()) throw new Error('fcm: manca la chiave Firebase (tabella app_chiavi_fcm)');
  const tok = await gettoneGoogle();
  const corpo = {
    message: {
      token: d.token,
      notification: { title: dati.titolo || 'TrovaImpresa', body: dati.testo || '' },
      data: { url: String(dati.url || '/gestionale-app.html') },
      android: { priority: 'HIGH', ttl: (dati.ttl || 10800) + 's', notification: {
        /* 23 dic 2026: muto = canale «avvisi_muti» (js/gest-avvisi-telefono.js), senza suono */
        ...(dati.muto ? { channel_id: 'avvisi_muti' } : { channel_id: 'avvisi', sound: 'default' }),
        ...(dati.tag ? { tag: String(dati.tag) } : {}) } }
    }
  };
  const r = await fetch('https://fcm.googleapis.com/v1/projects/' + encodeURIComponent(progetto()) + '/messages:send', {
    method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo)
  });
  if (r.ok) return 200;
  const b = await r.json().catch(() => ({}));
  const err = b.error || {};
  const codice = ((err.details || []).find(x => x.errorCode) || {}).errorCode || err.status || '';
  const e = new Error('fcm ' + r.status + ': ' + (codice || err.message || ''));
  // UNREGISTERED = app tolta o token vecchio; token storto = 400 INVALID_ARGUMENT sul token
  e.statusCode = (codice === 'UNREGISTERED' || r.status === 404 || (r.status === 400 && /token/i.test(err.message || ''))) ? 410 : r.status;
  throw e;
}

module.exports = { mandaFcm, faiEndpoint, leggiEndpoint, pronta, APP_OK };
