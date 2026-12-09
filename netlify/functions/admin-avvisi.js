// =====================================================================
// PANNELLO ADMIN — AVVISI e SITI WEB (8 dicembre 2026)
//
//   { u, p, azione:'avvisi' }  -> ultimi 150 avvisi + quanti non letti
//   { u, p, azione:'letti' }   -> segna tutti gli avvisi come letti
//   { u, p, azione:'siti' }    -> chi è entrato / ha iniziato / ha pagato il sito
//   { u, p, azione:'crediti' } -> chi ha comprato i pacchetti di crediti AI (9 dic)
//
// Stessa protezione di admin-chi-entra.js: utente e password verificati qui,
// lettura col service role (le tabelle non sono leggibili da nessun altro).
// =====================================================================
const { createClient } = require('@supabase/supabase-js');

const H = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json'
};
const out = (c, b) => ({ statusCode: c, headers: H, body: JSON.stringify(b) });

function trova(nomi) {
  for (const n of nomi) { const v = (process.env[n] || '').trim(); if (v) return v; }
  return '';
}

exports.handler = async function (event) {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: H, body: '' };
  if (event.httpMethod !== 'POST') return out(405, { error: 'Method Not Allowed' });

  const ADMIN_USER = (process.env.ADMIN_USER || '').trim();
  const ADMIN_PASS = process.env.ADMIN_PASS || '';
  let b;
  try { b = JSON.parse(event.body || '{}'); } catch { return out(400, { error: 'Body JSON non valido.' }); }
  if (!ADMIN_USER || !ADMIN_PASS) return out(500, { error: 'ADMIN_USER / ADMIN_PASS non configurati su Netlify.' });
  if (await require('./lib/admin-freno')(event, b.u === ADMIN_USER && b.p === ADMIN_PASS)) {
    return out(429, { error: 'Troppi tentativi: riprova fra 15 minuti.' });
  }
  if (b.u !== ADMIN_USER || b.p !== ADMIN_PASS) return out(401, { error: 'Credenziali admin non valide.' });

  const url = trova(['SUPABASE_URL', 'VITE_SUPABASE_URL']);
  const key = trova(['SUPABASE_SERVICE_KEY', 'SUPABASE_SERVICE_ROLE_KEY', 'SERVICE_ROLE_KEY', 'SUPABASE_SECRET_KEY']);
  if (!url || !key) return out(500, { error: 'Variabili Supabase mancanti su Netlify.' });
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  try {
    if (b.azione === 'letti') {
      const { error } = await sb.from('avvisi_admin').update({ letto: true }).eq('letto', false);
      if (error) throw error;
      return out(200, { success: true });
    }
    // 9 dic 2026: voce «Crediti AI» — chi ha comprato i pacchetti di crediti
    if (b.azione === 'crediti') {
      const { data, error } = await sb.rpc('admin_crediti_ai');
      if (error) throw error;
      return out(200, { success: true, data: data || [] });
    }
    if (b.azione === 'siti') {
      const { data, error } = await sb.rpc('admin_siti_web');
      if (error) throw error;
      return out(200, { success: true, data: data || [] });
    }
    const { data, error } = await sb.from('avvisi_admin')
      .select('id, tipo, titolo, testo, letto, created_at')
      .order('created_at', { ascending: false }).limit(150);
    if (error) throw error;
    const { count } = await sb.from('avvisi_admin').select('id', { count: 'exact', head: true }).eq('letto', false);
    return out(200, { success: true, data: data || [], non_letti: count || 0 });
  } catch (err) {
    console.error('[admin-avvisi] errore:', err.message);
    return out(500, { error: err.message });
  }
};
