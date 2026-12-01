// =====================================================================
// FATTURA DELLA PUBBLICITA', SUBITO — 1 dicembre 2026 (pezzo 2)
//
// La sveglia il campanello di Stripe (stripe-webhook-pubblicita.js) dopo
// ogni incasso. E' una funzione «background» (nome che finisce in
// -background): Netlify risponde subito 202 e la lascia lavorare fino a
// 15 minuti, cosi' il campanello non aspetta Openapi, il PDF e l'email.
//
// ⛔ Si apre solo con la chiave interna (nasce dalla service key):
//    nessuno da fuori puo' far partire fatture.
// Il lavoro vero sta in lib/fattura-pubblicita.js.
// =====================================================================
const crypto = require('crypto');
const FP = require('./lib/fattura-pubblicita');

function uguali(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'no' };
  const h = event.headers || {};
  if (!uguali(h['x-chiave'] || '', FP.chiaveInterna())) return { statusCode: 401, body: 'no' };
  let id = null;
  try { id = JSON.parse(event.body || '{}').id; } catch (_) {}
  if (!id) return { statusCode: 400, body: 'id' };
  try {
    const r = await FP.lavora(id);
    console.log('[fattura-pubb] riga', id, JSON.stringify(r));
  } catch (e) {
    console.error('[fattura-pubb] riga', id, 'errore:', e.message);
  }
  return { statusCode: 200, body: 'ok' };
};
