// 30 nov 2026 — Lato ADMIN: Alex carica la locandina sistemata e la mette online
// al posto di quella del cliente (oppure segna «fatta» senza cambiare niente),
// poi il cliente riceve una email. Protetta dalla password admin.
// Body: { u, p, id, immagine? (data URL jpeg/png), solo_segna? }
const { createClient } = require('@supabase/supabase-js');
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Content-Type': 'application/json' };
const ris = (c, o) => ({ statusCode: c, headers: cors, body: JSON.stringify(o) });

exports.handler = async function (event) {
  event = await require('./lib/admin-fondatore')(event); // 9 dic 2026: il fondatore entra col gettone del sito
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: cors, body: '' };
  if (event.httpMethod !== 'POST') return ris(405, { error: 'Method Not Allowed' });
  const { SUPABASE_URL, SUPABASE_SERVICE_KEY, ADMIN_USER, ADMIN_PASS } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY || !ADMIN_USER || !ADMIN_PASS) return ris(500, { error: 'Configurazione server mancante.' });
  let b; try { b = JSON.parse(event.body || '{}'); } catch { return ris(400, { error: 'Body JSON non valido.' }); }
  if (await require('./lib/admin-freno')(event, b.u === ADMIN_USER && b.p === ADMIN_PASS)) return ris(429, { error: 'Troppi tentativi: riprova fra 15 minuti.' });
  if (b.u !== ADMIN_USER || b.p !== ADMIN_PASS) return ris(401, { error: 'Credenziali admin non valide.' });
  if (!b.id) return ris(400, { error: 'id mancante.' });

  const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
  try {
    const { data: a, error: e0 } = await sb.from('annunci_pubblicitari').select('id,impresa_id,citta,spazio_id').eq('id', b.id).maybeSingle();
    if (e0 || !a) return ris(404, { error: 'Annuncio non trovato.' });
    const patch = { sistemazione_fatta_il: new Date().toISOString() };
    if (b.immagine) {
      const m = /^data:image\/(png|jpeg|jpg);base64,(.+)$/.exec(b.immagine);
      if (!m) return ris(400, { error: 'Immagine non valida: serve PNG o JPG.' });
      const buf = Buffer.from(m[2], 'base64');
      if (buf.length > 6 * 1024 * 1024) return ris(400, { error: 'Immagine troppo grande (max 6 MB).' });
      const ext = m[1] === 'png' ? 'png' : 'jpg';
      const path = 'sistemate/pub_' + a.id + '_' + Date.now() + '.' + ext;
      const up = await sb.storage.from('loghi-pubblicita').upload(path, buf, { contentType: 'image/' + (ext === 'png' ? 'png' : 'jpeg') });
      if (up.error) return ris(500, { error: 'Caricamento non riuscito: ' + up.error.message });
      patch.logo_url = sb.storage.from('loghi-pubblicita').getPublicUrl(path).data.publicUrl;
    }
    const { error } = await sb.from('annunci_pubblicitari').update(patch).eq('id', b.id);
    if (error) throw error;

    // avviso al cliente (non blocca se fallisce)
    try {
      const { data: i } = await sb.from('imprese').select('nome_attivita,nome,email').eq('id', a.impresa_id).maybeSingle();
      if (i && i.email) {
        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            from: 'TrovaImpresa <info@trovaimpresa.com>', to: [i.email],
            subject: 'La tua locandina è pronta',
            html: '<div style="font-family:sans-serif;max-width:520px;margin:0 auto;color:#333;line-height:1.6"><p>Ciao,</p><p>abbiamo sistemato la tua locandina e <b>è già online</b> a ' + (a.citta || '') + '.</p><p>Se vuoi cambiarla ancora, puoi farlo quando vuoi da <a href="https://trovaimpresa.com/le-mie-inserzioni.html" style="color:#0066ff">Le mie inserzioni</a>.</p><p>TrovaImpresa</p></div>'
          })
        });
      }
    } catch (e) { /* l'avviso e' un di piu' */ }
    return ris(200, { success: true, logo_url: patch.logo_url || null });
  } catch (err) { return ris(500, { error: err.message }); }
};
