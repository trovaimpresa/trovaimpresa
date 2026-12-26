/* =====================================================================
   ADMIN-APERTURA — 19 dicembre 2026
   Il pannello admin ci metteva ~15 s ad aprirsi: faceva partire ~30
   chiamate separate alle funzioni admin-*, e OGNUNA rifaceva da capo
   i controlli (gettone del fondatore su Supabase, freno, client) e si
   portava dietro il suo avvio a freddo.

   Adesso il pannello raggruppa le LETTURE in un pacco solo e le manda qui.
   Qui: UN controllo d'identità (fondatore col gettone, oppure utente e
   password admin col freno di sempre), poi si chiamano DENTRO questa
   stessa funzione le funzioni admin-* di sempre, tutte insieme.
   Il codice che calcola i numeri NON cambia: stessi numeri di prima.

   ⛔ Solo letture. L'elenco qui sotto dice quali chiamate possono entrare
      nel pacco: tutto il resto (salvare, cancellare, mandare) va diretto
      alla sua funzione come prima. Lo stesso elenco sta in admin.html
      (ADMIN_LETTURE): se ne cambi uno, cambia anche l'altro.
   ===================================================================== */
const SUPP_LETTURE = ['list', 'difetti_lista', 'emilia_contatore', 'emilia_lista', 'nonso_lista', 'imprese_messaggi', 'scrivi_a_scelte'];

/* nome della funzione → [come si carica, quando è una lettura] */
const FUNZIONI = {
  'admin-dati':                   [() => require('./admin-dati'),                   b => b.action === 'list'],
  'admin-supporto':               [() => require('./admin-supporto'),               b => SUPP_LETTURE.indexOf(b.action) > -1],
  'admin-avvisi':                 [() => require('./admin-avvisi'),                 b => ['bolli', 'crediti', 'siti'].indexOf(b.azione) > -1],
  'admin-forum':                  [() => require('./admin-forum'),                  b => b.action === 'list'],
  'admin-abbandoni':              [() => require('./admin-abbandoni'),              b => !b.elimina],
  'admin-visite':                 [() => require('./admin-visite'),                 () => true],
  'admin-cruscotto':              [() => require('./admin-cruscotto'),              () => true],
  'admin-utilizzo':               [() => require('./admin-utilizzo'),               () => true],
  'admin-chi-entra':              [() => require('./admin-chi-entra'),              () => true],
  'admin-ricerche':               [() => require('./admin-ricerche'),               () => true],
  'admin-arrivi':                 [() => require('./admin-arrivi'),                 () => true],
  'admin-clienti-cercano':        [() => require('./admin-clienti-cercano'),        () => true],
  'admin-clienti-categoria':      [() => require('./admin-clienti-categoria'),      () => true],
  'admin-clienti':                [() => require('./admin-clienti'),                b => b.a === 'lista'],
  'admin-download-app':           [() => require('./admin-download-app'),           () => true],
  'admin-statistiche-pubblicita': [() => require('./admin-statistiche-pubblicita'), () => true],
  'admin-pagamenti':              [() => require('./admin-pagamenti'),              () => true]
};
const MAX_CHIAMATE = 40;

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Content-Type': 'application/json'
};
const esci = (s, o) => ({ statusCode: s, headers, body: JSON.stringify(o) });

exports.handler = async function (event) {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' };
  if (event.httpMethod !== 'POST') return esci(405, { error: 'Method Not Allowed' });

  /* 1) chi sei — UNA volta sola per tutto il pacco */
  event = await require('./lib/admin-fondatore')(event);
  const U = process.env.ADMIN_USER || '', P = process.env.ADMIN_PASS || '';
  if (!U || !P) return esci(500, { error: 'ADMIN_USER / ADMIN_PASS non configurati su Netlify.' });
  let o;
  try { o = JSON.parse(event.body || '{}'); } catch (e) { return esci(400, { error: 'Body JSON non valido.' }); }
  const giusta = o.u === U && o.p === P;
  /* il freno serve contro chi prova password: il fondatore verificato col
     gettone non sta provando niente (vedi lib/admin-freno.js) */
  if (await require('./lib/admin-freno')(event, giusta)) return esci(429, { error: 'Troppi tentativi: riprova fra 15 minuti.' });
  if (!giusta) return esci(401, { error: 'Credenziali admin non valide.' });

  /* 2) il pacco */
  const chiamate = Array.isArray(o.chiamate) ? o.chiamate : [];
  if (!chiamate.length || chiamate.length > MAX_CHIAMATE) return esci(400, { error: 'Pacco vuoto o troppo grande.' });

  const testate = {};
  const h0 = event.headers || {};
  ['x-nf-client-connection-ip', 'x-forwarded-for', 'user-agent', 'referer', 'origin'].forEach(k => { if (h0[k]) testate[k] = h0[k]; });

  const risposte = await Promise.all(chiamate.map(async (c) => {
    try {
      const voce = c && FUNZIONI[c.fn];
      const b = (c && c.body && typeof c.body === 'object' && !Array.isArray(c.body)) ? c.body : null;
      if (!voce || !b || !voce[1](b)) return { s: 400, b: JSON.stringify({ error: 'Chiamata non ammessa nel pacco.' }) };
      const corpo = Object.assign({}, b, { u: U, p: P });
      const ev = {
        httpMethod: 'POST', path: '/.netlify/functions/' + c.fn,
        headers: Object.assign({}, testate), queryStringParameters: {},
        body: JSON.stringify(corpo), isBase64Encoded: false,
        _fidato: true   /* identità già controllata qui sopra: niente freno */
      };
      const r = await voce[0]().handler(ev, {});
      let corpoR = (r && r.body) || '';
      if (r && r.isBase64Encoded) corpoR = Buffer.from(corpoR, 'base64').toString('utf8');
      return { s: (r && r.statusCode) || 200, b: corpoR };
    } catch (e) {
      console.error('[admin-apertura]', c && c.fn, e.message);
      return { s: 500, b: JSON.stringify({ error: e.message }) };
    }
  }));
  return esci(200, { success: true, risposte });
};
