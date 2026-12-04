// =====================================================================
// 4 dic 2026 — «ENTRA NEL TUO PANNELLO»: il controllo del codice
//
// La pagina entra-pannello.html manda qui il codice del pulsante (POST,
// mai nell'indirizzo dei log). Qui:
// 1. si brucia il codice (usa_accesso_diretto: una volta sola, non scaduto);
// 2. si chiede a Supabase un accesso «magiclink» fresco per quella persona
//    (dura pochi minuti, lo usa subito la pagina con verifyOtp);
// 3. si dice alla pagina quale pannello aprire (stessi di login-impresa.html).
// Se il codice non va: risposta { ok:false } e basta — nessun dettaglio su
// chi fosse, cosi' chi prova codici a caso non impara niente.
// =====================================================================
const { createClient } = require('@supabase/supabase-js');
const { impronta } = require('./lib/entra-diretto');

const H = {
  'Access-Control-Allow-Origin': 'https://trovaimpresa.com',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store'
};
const PANNELLI = {
  artigiano: '/pannello-artigiano.html',
  impresa: '/pannello-impresa.html',
  negozio: '/pannello-negozio.html',
  professionista: '/pannello-professionisti.html'
};
const no = () => ({ statusCode: 200, headers: H, body: JSON.stringify({ ok: false }) });

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: H, body: '' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers: H, body: '{}' };

  let t = '';
  try { t = String(JSON.parse(event.body || '{}').t || ''); } catch (e) { return no(); }
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(t)) return no();

  const URL = (process.env.SUPABASE_URL || '').trim();
  const KEY = (process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE || '').trim();
  if (!URL || !KEY) return { statusCode: 500, headers: H, body: JSON.stringify({ ok: false, errore: 'config' }) };
  const sb = createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } });

  // 1. il codice si brucia qui, nello stesso colpo in cui si controlla
  let persona = null;
  try {
    const { data, error } = await sb.rpc('usa_accesso_diretto', { p_impronta: impronta(t) });
    if (error) throw error;
    persona = (data || [])[0] || null;
  } catch (e) {
    console.error('entra-diretto: rpc', e.message);
    return { statusCode: 500, headers: H, body: JSON.stringify({ ok: false, errore: 'db' }) };
  }
  if (!persona) return no();

  // 2. accesso fresco da Supabase (conferma anche l'email, se non lo era)
  let hash = '';
  try {
    const r = await fetch(URL + '/auth/v1/admin/generate_link', {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'magiclink', email: persona.email })
    });
    const j = await r.json().catch(() => ({}));
    hash = j.hashed_token || (j.properties && j.properties.hashed_token) || '';
    if (!r.ok || !hash) throw new Error('generate_link ' + r.status);
  } catch (e) {
    console.error('entra-diretto: link', e.message);
    // il codice era buono: lo si rimette in piedi, cosi' la persona puo' riprovare
    try { await sb.from('accessi_diretti').update({ usato_il: null }).eq('impronta', impronta(t)); } catch (_) {}
    return { statusCode: 500, headers: H, body: JSON.stringify({ ok: false, errore: 'link' }) };
  }

  // 3. quale pannello
  let pannello = '/pannello-impresa.html';
  try {
    const { data: imp } = await sb.from('imprese').select('tipo').eq('user_id', persona.user_id).limit(1);
    pannello = PANNELLI[imp && imp[0] && imp[0].tipo] || pannello;
  } catch (e) { /* resta il pannello impresa */ }

  return { statusCode: 200, headers: H, body: JSON.stringify({ ok: true, token_hash: hash, pannello }) };
};
