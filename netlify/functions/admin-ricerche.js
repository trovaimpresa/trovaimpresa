// «Ricerche e visite» — che cosa fa il CLIENTE sul sito pubblico.
//
// PERCHE' ESISTE. «Chi entra nel sito» (admin-chi-entra.js) guarda gli
// ISCRITTI e il loro pannello. Questa guarda le persone che non sono
// iscritte a niente: quante aprono la scheda di un'impresa, quante
// ricerche fanno, che cosa cercano, dove, e quante volte non trovano
// nessuno. I dati li scrive js/conta-cliente.js in `visite_clienti`.
//
// Stessa protezione delle altre admin-*: utente e password verificati
// lato server, lettura con service_role (la funzione SQL non e' esposta
// ne' ad anon ne' agli utenti loggati).
const { createClient } = require('@supabase/supabase-js');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json'
};

const NOMI_URL = ['SUPABASE_URL', 'VITE_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL'];
const NOMI_KEY = [
  'SUPABASE_SERVICE_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'SERVICE_ROLE_KEY',
  'SUPABASE_SECRET_KEY',
  'SUPABASE_KEY'
];

function trova(nomi) {
  for (const n of nomi) {
    const v = (process.env[n] || '').trim();
    if (v) return v;
  }
  return '';
}

exports.handler = async function (event) {
  event = await require('./lib/admin-fondatore')(event); // 9 dic 2026: il fondatore entra col gettone del sito
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: corsHeaders, body: '' };
  }
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers: corsHeaders, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  const ADMIN_USER = (process.env.ADMIN_USER || '').trim();
  const ADMIN_PASS = process.env.ADMIN_PASS || '';

  let u, p, giorni;
  try {
    ({ u, p, giorni } = JSON.parse(event.body || '{}'));
  } catch {
    return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ error: 'Body JSON non valido.' }) };
  }

  if (!ADMIN_USER || !ADMIN_PASS) {
    return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ error: 'ADMIN_USER / ADMIN_PASS non configurati su Netlify.' }) };
  }
  /* 27 set 2026: freno sui tentativi (netlify/functions/lib/admin-freno.js) */
  if (await require('./lib/admin-freno')(event, u === ADMIN_USER && p === ADMIN_PASS)) {
    return { statusCode: 429, headers: corsHeaders, body: JSON.stringify({ error: 'Troppi tentativi: riprova fra 15 minuti.' }) };
  }
  if (u !== ADMIN_USER || p !== ADMIN_PASS) {
    return { statusCode: 401, headers: corsHeaders, body: JSON.stringify({ error: 'Credenziali admin non valide.' }) };
  }

  const url = trova(NOMI_URL);
  const key = trova(NOMI_KEY);
  if (!url || !key) {
    return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ error: 'Variabili Supabase mancanti su Netlify.' }) };
  }

  // 0 o valori strani = «sempre»: 3650 giorni sono dieci anni, piu' di
  // quanti ne abbia il sito.
  let g = parseInt(giorni, 10);
  if (!Number.isFinite(g) || g <= 0) g = 3650;

  const supabaseAdmin = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false }
  });

  try {
    const { data, error } = await supabaseAdmin.rpc('admin_ricerche_visite', { p_giorni: g });
    if (error) throw error;
    const out = data || {};
    /* 18 dic 2026: clic sui bottoni delle app (js/app-invito.js, tipo 'clic_app') */
    try {
      const da = new Date(Date.now() - g * 86400000).toISOString();
      const { data: righe } = await supabaseAdmin.from('visite_clienti')
        .select('creato_il,cosa,dove,pagina').eq('tipo', 'clic_app').gte('creato_il', da)
        .order('creato_il', { ascending: false }).limit(20000);
      const app = {}, pag = {}, neg = {};
      (righe || []).forEach(r => {
        app[r.cosa || 'altro'] = (app[r.cosa || 'altro'] || 0) + 1;
        neg[r.dove || 'ios'] = (neg[r.dove || 'ios'] || 0) + 1;
        pag[r.pagina || '?'] = (pag[r.pagina || '?'] || 0) + 1;
      });
      const { data: primo } = await supabaseAdmin.from('visite_clienti')
        .select('creato_il').eq('tipo', 'clic_app').order('creato_il', { ascending: true }).limit(1);
      out.app_totale = (righe || []).length;
      out.app_per_app = app;
      out.app_per_negozio = neg;
      out.app_pagine = Object.entries(pag).map(([pagina, n]) => ({ pagina, n })).sort((a, b) => b.n - a.n).slice(0, 10);
      out.app_da = primo && primo[0] ? primo[0].creato_il : null;
    } catch (e) { console.error('[admin-ricerche] clic app:', e.message); }
    return {
      statusCode: 200, headers: corsHeaders,
      body: JSON.stringify({ success: true, data: out })
    };
  } catch (err) {
    console.error('[admin-ricerche] errore:', err.message);
    return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ error: err.message }) };
  }
};
