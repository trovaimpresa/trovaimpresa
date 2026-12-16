// =====================================================================
// 16 dic 2026 — IL CONTATORE DI EMILIA: il «segno» della voce.
// js/emilia-voce.js manda qui UNA riga ogni volta che una domanda parte
// con «Scrivi e ascolta» o «Parla e ascolta». Si scrive solo
// posto + giorno + quante (emilia_voce_giorno): niente nomi, niente IP,
// niente testo della domanda. Il tetto di 5000 al giorno per posto
// sta nella funzione SQL emilia_voce_segna.
// Il pannello admin lo legge da admin-supporto.js (azione emilia_contatore).
// =====================================================================
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json'
};
const POSTI = ['sito', 'pannelli', 'gestionale', 'star', 'operaio', 'consiglia'];

exports.handler = async function (event) {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: cors, body: '' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers: cors, body: JSON.stringify({ ok: false }) };
  let posto = '';
  try { posto = String(JSON.parse(event.body || '{}').posto || ''); } catch (_) {}
  if (POSTI.indexOf(posto) < 0) return { statusCode: 400, headers: cors, body: JSON.stringify({ ok: false }) };
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE;
  if (!url || !key) return { statusCode: 500, headers: cors, body: JSON.stringify({ ok: false }) };
  try {
    const r = await fetch(url + '/rest/v1/rpc/emilia_voce_segna', {
      method: 'POST',
      headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ _posto: posto })
    });
    return { statusCode: r.ok ? 200 : 502, headers: cors, body: JSON.stringify({ ok: r.ok }) };
  } catch (e) {
    console.warn('[emilia-segna]', e && e.message);
    return { statusCode: 502, headers: cors, body: JSON.stringify({ ok: false }) };
  }
};
