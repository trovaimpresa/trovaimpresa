exports.handler = async function(event) {
  event = await require('./lib/admin-fondatore')(event); // 9 dic 2026: il fondatore entra col gettone del sito
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  /* ⛔ 27 settembre 2026 — la usa SOLO il pannello admin (sezione Lead).
     Prima chiunque poteva chiamarla con un'email qualsiasi e far partire
     un'email firmata TrovaImpresa: adesso servono utente e password admin,
     come per tutte le altre funzioni admin-*. */
  let nome, email, citta, u, p;
  try {
    ({ nome, email, citta, u, p } = JSON.parse(event.body || '{}'));
  } catch {
    return { statusCode: 400, body: 'JSON non valido' };
  }
  const ADMIN_USER = (process.env.ADMIN_USER || '').trim();
  const ADMIN_PASS = process.env.ADMIN_PASS || '';
  /* 27 set 2026: freno sui tentativi (netlify/functions/lib/admin-freno.js) */
  if (await require('./lib/admin-freno')(event, u === ADMIN_USER && p === ADMIN_PASS)) {
    return { statusCode: 429,  body: JSON.stringify({ error: 'Troppi tentativi: riprova fra 15 minuti.' }) };
  }
  if (!ADMIN_USER || !ADMIN_PASS || u !== ADMIN_USER || p !== ADMIN_PASS) {
    return { statusCode: 401, body: 'Non autorizzato' };
  }
  const esc = v => String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  nome = esc(nome); citta = esc(citta);

  if (!nome || !email) {
    return { statusCode: 400, body: 'Parametri mancanti: nome ed email sono obbligatori' };
  }

  const linkAttivazione = 'https://trovaimpresa.com/attiva-profilo.html?email=' + encodeURIComponent(email);

  const html = `
    <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#333">
        <div style="text-align:center;padding:16px 0 20px">
          <a href="https://trovaimpresa.com" style="text-decoration:none">
            <img src="https://trovaimpresa.com/img/logo-email.png" width="220" alt="TrovaImpresa"
                 style="width:220px;max-width:70%;height:auto;border:0;display:block;margin:0 auto">
          </a>
        </div>
      <div style="background:linear-gradient(135deg,#FF6B35,#b84a0a);padding:28px 24px;text-align:center;border-radius:12px 12px 0 0">
        <h1 style="color:white;margin:0;font-size:22px">🚀 TrovaImpresa</h1>
      </div>
      <div style="padding:32px 24px;background:#fff;border:1px solid #eee;border-top:none;border-radius:0 0 12px 12px">
        <p style="font-size:16px;margin-bottom:16px">Ciao <strong>${nome}</strong>!</p>
        <p style="font-size:14px;line-height:1.6;margin-bottom:16px">
          Abbiamo pre-inserito gratuitamente il tuo profilo su <strong>TrovaImpresa</strong>,
          il portale dedicato alle imprese edili, artigiani e professionisti italiani.
        </p>
        <p style="font-size:14px;line-height:1.6;margin-bottom:24px">
          Il tuo profilo è già visibile dai clienti${citta ? ' nella zona di <strong>' + citta + '</strong>' : ''}.
          Per gestirlo, aggiungere foto, ricevere preventivi e molto altro,
          completa la registrazione cliccando il bottone qui sotto — è gratis!
        </p>
        <div style="text-align:center;margin-bottom:28px">
          <a href="${linkAttivazione}"
             style="display:inline-block;background:#FF6B35;color:white;padding:14px 32px;border-radius:8px;font-size:15px;font-weight:700;text-decoration:none">
            ✅ Attiva il tuo profilo gratuito →
          </a>
        </div>
        <p style="font-size:13px;color:#999;border-top:1px solid #eee;padding-top:16px;margin:0">
          Se il bottone non funziona, copia questo link nel browser:<br>
          <a href="${linkAttivazione}" style="color:#FF6B35;word-break:break-all">${linkAttivazione}</a>
        </p>
      </div>
      <p style="text-align:center;font-size:13px;color:#bbb;margin-top:12px">
        TrovaImpresa — <a href="https://trovaimpresa.com" style="color:#bbb">trovaimpresa.com</a>
      </p>
    </div>
  `;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + process.env.RESEND_API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: 'TrovaImpresa <info@trovaimpresa.com>',
        to: [email],
        subject: '🏗️ Ti abbiamo trovato un posto su TrovaImpresa!',
        html
      })
    });

    if (!res.ok) {
      const errBody = await res.text();
      return { statusCode: 500, body: 'Errore Resend: ' + errBody };
    }

    return { statusCode: 200, body: JSON.stringify({ ok: true }) };
  } catch (err) {
    return { statusCode: 500, body: 'Errore: ' + err.message };
  }
};
