/* =====================================================================
   ADMIN SENZA PASSWORD PER IL FONDATORE — 9 dicembre 2026
   Se il browser e' gia' dentro al sito come info@trovaimpresa.com, il
   pannello Admin manda il gettone della sessione (Authorization: Bearer).
   Qui lo si verifica col server di Supabase (/auth/v1/user): se e' davvero
   il fondatore, con email confermata, nel corpo della chiamata si mettono
   utente e password admin presi da Netlify, cosi' il controllo di sempre
   di ogni funzione admin passa senza cambiarlo.
   Chiunque altro (altro account, gettone finto o scaduto, nessun gettone)
   resta com'era: serve la password Admin.
   Uso: prima riga di ogni handler admin
        event = await require('./lib/admin-fondatore')(event);
   ⚠️ Lo stesso indirizzo sta in admin.html (FONDATORE_ADMIN).
   ⚠️ Sta in "lib": Netlify non la tratta come funzione.
   ===================================================================== */
const FONDATORE = 'info@trovaimpresa.com';

module.exports = async function adminFondatore(event) {
  try {
    const h = (event && event.headers) || {};
    const tok = String(h.authorization || h.Authorization || '').replace(/^Bearer\s+/i, '').trim();
    if (!tok || tok.length > 4000) return event;
    const URL = process.env.SUPABASE_URL || 'https://nacvrsgkyfavykxjxszu.supabase.co';
    const KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE;
    const U = process.env.ADMIN_USER, P = process.env.ADMIN_PASS;
    if (!KEY || !U || !P) return event;

    const r = await fetch(URL + '/auth/v1/user', { headers: { apikey: KEY, Authorization: 'Bearer ' + tok } });
    if (!r.ok) return event;
    const utente = await r.json();
    const mail = String((utente && utente.email) || '').trim().toLowerCase();
    if (mail !== FONDATORE || !utente.email_confirmed_at || !utente.id) return event;

    let corpo = event.body || '';
    if (event.isBase64Encoded) corpo = Buffer.from(corpo, 'base64').toString('utf8');
    let o = {};
    if (corpo) { try { o = JSON.parse(corpo); } catch (e) { return event; } }
    if (!o || typeof o !== 'object' || Array.isArray(o)) return event;
    o.u = U; o.p = P;
    return Object.assign({}, event, { body: JSON.stringify(o), isBase64Encoded: false, _fidato: true });
  } catch (e) {
    return event;
  }
};
