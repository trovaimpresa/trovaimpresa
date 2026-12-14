// 14 dic 2026 — «ENTRATE SUL CONTO» (gestionale contabilità sito, solo il fondatore).
// I bonifici che Stripe manda sul conto di Alessio = soldi di TrovaImpresa.
// Sul conto Crédit Agricole arriva anche lo stipendio: questa lista dice
// quali entrate sono del sito, cosi' non si mischiano.
// Chiede: POST { access_token }  ->  { ok, bonifici:[{id,euro,arrivo,stato,banca,ultime4}] }
// Legge da Stripe (sola lettura). VUOLE SU NETLIFY: STRIPE_SECRET_KEY,
// SUPABASE_URL, SUPABASE_SERVICE_KEY (o SUPABASE_SERVICE_ROLE).
const Stripe = require('stripe');
const { createClient } = require('@supabase/supabase-js');

const FONDATORI = ['pintoalessio@icloud.com', 'info@trovaimpresa.com'];
const corsHeaders = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
function risposta(code, obj) { return { statusCode: code, headers: corsHeaders, body: JSON.stringify(obj) }; }

exports.handler = async function (event) {
  if (event.httpMethod !== 'POST') return risposta(405, { error: 'Method Not Allowed' });
  const SUPABASE_URL = (process.env.SUPABASE_URL || '').trim();
  const SERVICE_KEY = (process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE || '').trim();
  const CHIAVE = (process.env.STRIPE_SECRET_KEY || '').trim();
  if (!SUPABASE_URL || !SERVICE_KEY || !CHIAVE) return risposta(500, { error: 'Configurazione mancante su Netlify.' });

  let q; try { q = JSON.parse(event.body || '{}'); } catch { return risposta(400, { error: 'Dati non validi.' }); }
  if (!q.access_token) return risposta(400, { error: 'Mancano dei dati.' });
  const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
  const { data: u, error: eu } = await db.auth.getUser(q.access_token);
  if (eu || !u || !u.user) return risposta(401, { error: 'Accesso scaduto: ricarica la pagina.' });
  if (FONDATORI.indexOf(String(u.user.email || '').toLowerCase()) < 0) return risposta(403, { error: 'Solo per il fondatore.' });

  try {
    const stripe = Stripe(CHIAVE);
    const da = Math.floor(Date.UTC(new Date().getUTCFullYear() - 1, 0, 1) / 1000);   /* dall'anno scorso */
    const out = [];
    for await (const p of stripe.payouts.list({ limit: 100, created: { gte: da }, expand: ['data.destination'] })) {
      if (p.currency !== 'eur') continue;
      const d = p.destination && typeof p.destination === 'object' ? p.destination : {};
      out.push({
        id: p.id,
        euro: p.amount / 100,
        arrivo: new Date(p.arrival_date * 1000).toISOString().slice(0, 10),
        stato: p.status,                       /* paid | in_transit | pending | failed | canceled */
        banca: d.bank_name || '',
        ultime4: d.last4 || '',
        vecchio: !!d.deleted,                  /* conto tolto da Stripe (Finom, chiuso il 28 nov 2026) */
        conto_id: typeof p.destination === 'string' ? p.destination : (d.id || '')
      });
      if (out.length >= 500) break;
    }
    return risposta(200, { ok: true, bonifici: out });
  } catch (e) {
    return risposta(502, { error: 'Stripe non risponde: riprova fra poco.' });
  }
};
