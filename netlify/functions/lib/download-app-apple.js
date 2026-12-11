/* =====================================================================
   DOWNLOAD DELLE APP — LETTURA DEI REPORT DI APPLE (11 dic 2026)
   Usata da download-app-giro.js (ogni giorno) e da admin-download-app.js
   (bottone «Aggiorna» del pannello). Sta in "lib": Netlify non la tratta
   come funzione.

   COME FUNZIONA
   App Store Connect API → Sales and Trends, report DAILY / SALES / SUMMARY.
   Ogni report e' un file .gz con una riga per app e per paese. Si contano
   solo i download NUOVI («Product Type Identifier» che comincia per 1:
   1, 1F, 1T, 1E...). Non si contano gli aggiornamenti (7...) ne' chi
   riscarica un'app gia' presa (3...).

   VARIABILI SU NETLIFY (bastano quelle di un gruppo di nomi):
     APPLE_ISSUER_ID     (o APP_STORE_CONNECT_ISSUER_ID)
     APPLE_KEY_ID        (o APP_STORE_CONNECT_KEY_IDENTIFIER)
     APPLE_PRIVATE_KEY   (o APP_STORE_CONNECT_PRIVATE_KEY) — il testo del
                          file .p8, da -----BEGIN a END----- compresi
     APPLE_VENDOR_NUMBER — App Store Connect → Pagamenti e rapporti
                          finanziari, il numero grigio in alto a sinistra
   ⚠️ La chiave deve avere ruolo Admin, Finance o Sales: con «App Manager»
      (quella tipica di Codemagic) Apple risponde 403.
   ===================================================================== */
const crypto = require('crypto');
const zlib = require('zlib');

/* Apple Identifier → nostra sigla (stessa di js/app-invito.js) */
const APP_APPLE = { '6839027320': 'ti', '6840325608': 'gest', '6840336480': 'gio' };
const SIGLE = ['ti', 'gest', 'gio'];
/* Primo giorno da leggere: prima di questa data le app non erano in vendita */
const INIZIO = '2026-11-20';

function env(...nomi) {
  for (const n of nomi) { const v = (process.env[n] || '').trim(); if (v) return v; }
  return '';
}

function chiavi() {
  let p8 = env('APPLE_PRIVATE_KEY', 'APP_STORE_CONNECT_PRIVATE_KEY');
  if (p8 && !p8.includes('BEGIN')) {            // incollata in base64
    try { p8 = Buffer.from(p8, 'base64').toString('utf8'); } catch (_) {}
  }
  p8 = p8.replace(/\\n/g, '\n');                // incollata con \n scritti
  if (p8 && !/\n/.test(p8.replace(/-----[A-Z ]+-----/g, ''))) {
    // tutta su una riga: si rimettono gli a capo
    const corpo = p8.replace(/-----[A-Z ]+-----/g, '').replace(/\s+/g, '');
    p8 = '-----BEGIN PRIVATE KEY-----\n' + corpo.match(/.{1,64}/g).join('\n') + '\n-----END PRIVATE KEY-----\n';
  }
  return {
    issuer: env('APPLE_ISSUER_ID', 'APP_STORE_CONNECT_ISSUER_ID'),
    kid: env('APPLE_KEY_ID', 'APP_STORE_CONNECT_KEY_IDENTIFIER', 'APP_STORE_CONNECT_KEY_ID'),
    p8,
    vendor: env('APPLE_VENDOR_NUMBER', 'APP_STORE_CONNECT_VENDOR_NUMBER').replace(/\D/g, '')
  };
}

function mancano() {
  const c = chiavi(), m = [];
  if (!c.issuer) m.push('APPLE_ISSUER_ID');
  if (!c.kid) m.push('APPLE_KEY_ID');
  if (!c.p8) m.push('APPLE_PRIVATE_KEY');
  if (!c.vendor) m.push('APPLE_VENDOR_NUMBER');
  return m;
}

function b64url(x) { return Buffer.from(x).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_'); }

function gettone(c) {
  const ora = Math.floor(Date.now() / 1000);
  const testa = b64url(JSON.stringify({ alg: 'ES256', kid: c.kid, typ: 'JWT' }));
  const corpo = b64url(JSON.stringify({ iss: c.issuer, iat: ora, exp: ora + 15 * 60, aud: 'appstoreconnect-v1' }));
  const firma = crypto.sign('sha256', Buffer.from(testa + '.' + corpo), { key: c.p8, dsaEncoding: 'ieee-p1363' });
  return testa + '.' + corpo + '.' + b64url(firma);
}

/* Legge un giorno. Ritorna {ti:n, gest:n, gio:n}, oppure null se Apple
   non ha ancora pronto il report di quel giorno. */
async function leggiGiorno(c, tok, giorno) {
  let ultimo = '';
  for (const versione of ['1_1', '1_0']) {
    const url = 'https://api.appstoreconnect.apple.com/v1/salesReports'
      + '?filter[frequency]=DAILY&filter[reportType]=SALES&filter[reportSubType]=SUMMARY'
      + '&filter[vendorNumber]=' + c.vendor + '&filter[reportDate]=' + giorno + '&filter[version]=' + versione;
    const r = await fetch(url, { headers: { Authorization: 'Bearer ' + tok, Accept: 'application/a-gzip' } });
    if (r.ok) {
      const buf = Buffer.from(await r.arrayBuffer());
      let testo;
      try { testo = zlib.gunzipSync(buf).toString('utf8'); } catch (_) { testo = buf.toString('utf8'); }
      return contaDownload(testo);
    }
    const t = await r.text().catch(() => '');
    ultimo = r.status + ' ' + t.slice(0, 600);
    if (r.status === 404) {
      // «There were no sales for the date specified» → giorno con zero download
      if (/no sales/i.test(t)) return { ti: 0, gest: 0, gio: 0 };
      // «not available yet» → domani si riprova
      if (/not available|not yet/i.test(t)) return null;
      return { ti: 0, gest: 0, gio: 0 };
    }
    if (r.status === 401) throw new Error('Apple non riconosce la chiave (401): Issuer ID, Key ID o file .p8 sbagliati.');
    if (r.status === 403) throw new Error('Apple dice che la chiave non puo\' leggere i report (403): serve una chiave con ruolo Admin, Finance o Sales.');
    // 400: si prova l'altra versione del report; se falliscono tutte e due
    // si mostra la frase ESATTA di Apple (11 dic 2026: il primo giro diceva
    // «Vendor number» anche quando il problema era un altro).
  }
  let frase = ultimo;
  try {
    const j = JSON.parse(ultimo.replace(/^\d+\s/, ''));
    frase = ultimo.slice(0, 3) + ' ' + (j.errors || []).map(e => e.detail || e.title).join(' | ');
  } catch (_) {}
  throw new Error('Apple risponde: ' + frase);
}

function contaDownload(testo) {
  const n = { ti: 0, gest: 0, gio: 0 };
  const righe = testo.split(/\r?\n/).filter(Boolean);
  if (!righe.length) return n;
  const col = righe[0].split('\t');
  const iId = col.indexOf('Apple Identifier'), iU = col.indexOf('Units'), iT = col.indexOf('Product Type Identifier');
  if (iId < 0 || iU < 0 || iT < 0) throw new Error('Il report di Apple ha colonne diverse dal previsto.');
  for (const riga of righe.slice(1)) {
    const v = riga.split('\t');
    const sigla = APP_APPLE[String(v[iId] || '').trim()];
    const tipo = String(v[iT] || '').trim();
    if (!sigla || !/^1/.test(tipo)) continue;
    n[sigla] += Math.max(0, parseInt(v[iU], 10) || 0);
  }
  return n;
}

function isoGiorno(d) { return d.toISOString().slice(0, 10); }

/* Il giro: legge i giorni che mancano (e rilegge sempre gli ultimi 3,
   perche' Apple a volte corregge). Al massimo `limite` giorni per volta,
   cosi' la funzione non supera il tempo che Netlify concede. */
async function giro(supa, limite = 20) {
  const ora = new Date().toISOString();
  const m = mancano();
  if (m.length) {
    const errore = 'Mancano su Netlify: ' + m.join(', ');
    await supa.from('download_app_stato').upsert({ negozio: 'ios', ultimo_giro: ora, errore });
    return { ok: false, errore };
  }
  const c = chiavi();
  try {
    const { data: fatti } = await supa.from('download_app').select('giorno').eq('negozio', 'ios');
    const letti = new Set((fatti || []).map(r => r.giorno));
    const giorni = [];
    const ieri = new Date(); ieri.setUTCHours(0, 0, 0, 0); ieri.setUTCDate(ieri.getUTCDate() - 1);
    for (let d = new Date(ieri); isoGiorno(d) >= INIZIO; d.setUTCDate(d.getUTCDate() - 1)) {
      const g = isoGiorno(d);
      const recente = (ieri - d) / 86400000 < 3;
      if (recente || !letti.has(g)) giorni.push(g);
      if (giorni.length >= limite) break;
    }
    const tok = gettone(c);
    let scritti = 0;
    for (const g of giorni) {
      const n = await leggiGiorno(c, tok, g);
      if (!n) continue;
      const righe = SIGLE.map(s => ({ giorno: g, app: s, negozio: 'ios', download: n[s], aggiornato: ora }));
      const { error } = await supa.from('download_app').upsert(righe);
      if (error) throw new Error('Supabase: ' + error.message);
      scritti++;
    }
    await supa.from('download_app_stato').upsert({ negozio: 'ios', ultimo_giro: ora, ultimo_ok: ora, errore: null });
    return { ok: true, giorni_letti: scritti };
  } catch (e) {
    const errore = String(e.message || e).slice(0, 500);
    await supa.from('download_app_stato').upsert({ negozio: 'ios', ultimo_giro: ora, errore });
    return { ok: false, errore };
  }
}

module.exports = { giro, mancano, contaDownload, APP_APPLE };
