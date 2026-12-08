// =====================================================================
// NIENTE DATI PER LA FATTURA = NIENTE RINNOVO — 8 dicembre 2026
// Ogni ora, al minuto 41. Il lavoro vero sta in lib/rinnovi-dati.js.
// Vuole su Netlify: STRIPE_SECRET_KEY, SUPABASE_URL, SUPABASE_SERVICE_KEY,
// RESEND_API_KEY (ci sono gia' tutte).
// =====================================================================
const { schedule } = require('@netlify/functions');
const Stripe = require('stripe');
const FP = require('./lib/fattura-pubblicita');
const R = require('./lib/rinnovi-dati');

const handler = async () => {
  if (!process.env.STRIPE_SECRET_KEY) { console.error('[rinnovi-dati] manca STRIPE_SECRET_KEY'); return { statusCode: 500, body: 'config' }; }
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const fatti = await R.giro(stripe, FP.db());
  if (fatti.length) console.log('[rinnovi-dati]', JSON.stringify(fatti));
  return { statusCode: 200, body: JSON.stringify({ ok: true, righe: fatti.length }) };
};

exports.handler = schedule('41 * * * *', handler);
