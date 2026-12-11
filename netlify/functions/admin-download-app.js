/* =====================================================================
   DOWNLOAD DELLE APP — LETTURA PER IL PANNELLO ADMIN (11 dic 2026)
   Ritorna le righe di download_app (iPhone e, quando ci sara', Android)
   e lo stato dell'ultimo giro. Con { giro: true } prima rilegge Apple
   (bottone «Aggiorna»), cosi' non si aspetta il giro del giorno dopo.
   Stessa protezione delle altre funzioni admin: fondatore col gettone
   del sito, oppure utente + password admin.
   ===================================================================== */
const { createClient } = require('@supabase/supabase-js');
const { giro, mancano } = require('./lib/download-app-apple');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Content-Type': 'application/json'
};
const risp = (code, obj) => ({ statusCode: code, headers: corsHeaders, body: JSON.stringify(obj) });

function spiega(errore) {
  if (!errore) return '';
  if (/^Mancano su Netlify/.test(errore)) {
    return 'Il contatore non è ancora collegato ad Apple. ' + errore.replace(/</g, '&lt;') + '.';
  }
  return 'L\'ultima lettura da Apple non è andata: ' + errore.replace(/</g, '&lt;');
}

exports.handler = async function (event) {
  event = await require('./lib/admin-fondatore')(event); // 9 dic 2026: il fondatore entra col gettone del sito
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: corsHeaders, body: '' };
  if (event.httpMethod !== 'POST') return risp(405, { error: 'Method Not Allowed' });

  const ADMIN_USER = (process.env.ADMIN_USER || '').trim();
  const ADMIN_PASS = process.env.ADMIN_PASS || '';
  let corpo;
  try { corpo = JSON.parse(event.body || '{}'); } catch { return risp(400, { error: 'Body JSON non valido.' }); }
  const { u, p } = corpo;
  if (!ADMIN_USER || !ADMIN_PASS) return risp(500, { error: 'ADMIN_USER / ADMIN_PASS non configurati su Netlify.' });
  if (await require('./lib/admin-freno')(event, u === ADMIN_USER && p === ADMIN_PASS)) {
    return risp(429, { error: 'Troppi tentativi: riprova fra 15 minuti.' });
  }
  if (u !== ADMIN_USER || p !== ADMIN_PASS) return risp(401, { error: 'Credenziali admin non valide.' });

  const url = (process.env.SUPABASE_URL || 'https://nacvrsgkyfavykxjxszu.supabase.co').trim();
  const key = (process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE || '').trim();
  if (!key) return risp(500, { error: 'Chiave Supabase mancante su Netlify.' });
  const supa = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  try {
    let esitoGiro = null;
    if (corpo.giro) esitoGiro = await giro(supa, 12);

    const { data: righe, error } = await supa
      .from('download_app').select('giorno, app, negozio, download')
      .order('giorno', { ascending: false }).limit(5000);
    if (error) throw error;
    const { data: stati } = await supa.from('download_app_stato').select('*');
    const ios = (stati || []).find(s => s.negozio === 'ios') || {};

    let avviso = '';
    if (ios.errore) avviso = spiega(ios.errore);
    else if (!ios.ultimo_giro && mancano().length) avviso = spiega('Mancano su Netlify: ' + mancano().join(', '));

    return risp(200, {
      success: true,
      righe: righe || [],
      aggiornato: ios.ultimo_ok || null,
      avviso,
      giro: esitoGiro
    });
  } catch (e) {
    return risp(500, { error: String(e.message || e) });
  }
};
