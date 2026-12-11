/* =====================================================================
   DOWNLOAD DELLE APP — IL GIRO DI OGNI GIORNO (11 dic 2026)
   Ogni giorno alle 13:15 UTC (14:15 in Italia) legge i report di Apple e
   scrive in Supabase (tabella download_app) quanti hanno scaricato le 3
   app. A quell'ora il report del giorno prima e' sempre pronto (Apple
   ragiona con l'ora della California).
   Il lavoro vero sta in lib/download-app-apple.js.
   ANDROID: quando l'app sara' su Google Play, qui si aggiunge il giro di
   Google (negozio = 'android', stessa tabella). Il pannello e' gia' pronto.
   ===================================================================== */
/* ⛔ Le due righe vanno insieme: l'import di `schedule` e
   `exports.handler = schedule(...)` in fondo. */
const { schedule } = require('@netlify/functions');
const { createClient } = require('@supabase/supabase-js');
const { giro } = require('./lib/download-app-apple');

async function handler() {
  const url = (process.env.SUPABASE_URL || 'https://nacvrsgkyfavykxjxszu.supabase.co').trim();
  const key = (process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE || '').trim();
  if (!key) return { statusCode: 500, body: 'Chiave Supabase mancante' };
  const supa = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const esito = await giro(supa, 25);
  console.log('download-app-giro', JSON.stringify(esito));
  return { statusCode: 200, body: JSON.stringify(esito) };
}

/* ⛔ Questa riga e l'import di `schedule` in cima vanno sempre insieme. */
exports.handler = schedule('15 13 * * *', handler);
