// =====================================================================
// GLI AVVISI AD ALESSIO — L'EMAIL (8 dicembre 2026)
//
// Prende le righe di `avvisi_admin` non ancora spedite e le manda TUTTE
// INSIEME in UNA email a info@trovaimpresa.com.
// La chiama pg_cron ogni 10 minuti, solo quando c'è qualcosa da spedire
// (sql/2026-12-08-avvisi-admin.sql).
//
// ⛔ Al massimo UNA email ogni 30 minuti (Resend ne manda 100 al giorno in
//    tutto il sito). Eccezione: se qualcuno HA PAGATO parte subito.
// ⛔ Dal browser non arriva niente: cosa spedire lo dice il database.
// =====================================================================
const { createClient } = require('@supabase/supabase-js');

const LOGO_EMAIL = `<div style="text-align:center;padding:16px 0 20px">
  <a href="https://trovaimpresa.com" style="text-decoration:none">
    <img src="https://trovaimpresa.com/img/logo-email.png" width="220" alt="TrovaImpresa"
         style="width:220px;max-width:70%;height:auto;border:0;display:block;margin:0 auto">
  </a>
</div>`;

const COLORI = {
  sito_pagato:   ['#e7f6ec', '#1e7a3c'],
  sito_iniziato: ['#fff6e0', '#9a6b00'],
  sito_entrato:  ['#eef4ff', '#0a2a4d'],
  sito_sospeso:  ['#fdecec', '#c0392b'],
  impresa_nuova: ['#eef4ff', '#0066ff'],
  crediti_comprati: ['#e7f6ec', '#1e7a3c']   /* 9 dic 2026: pacchetti comprati */
};

const esc = t => String(t == null ? '' : t)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function chiaveSupabase() {
  for (const n of ['SUPABASE_SERVICE_KEY', 'SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SERVICE_ROLE', 'SERVICE_ROLE_KEY']) {
    const v = (process.env[n] || '').trim();
    if (v) return v;
  }
  return '';
}

exports.handler = async function () {
  const url = (process.env.SUPABASE_URL || '').trim();
  const key = chiaveSupabase();
  const resend = (process.env.RESEND_API_KEY || '').trim();
  if (!url || !key || !resend) return { statusCode: 500, body: 'variabili mancanti' };

  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  let { data: righe, error } = await sb.from('avvisi_admin')
    .select('id, tipo, titolo, testo, created_at')
    .eq('email_inviata', false)
    .order('created_at', { ascending: false })
    .limit(60);
  if (error) { console.error('[avvisi-admin] lettura:', error.message); return { statusCode: 500, body: error.message }; }
  if (!righe || !righe.length) return { statusCode: 200, body: 'niente da spedire' };

  // 10 dic 2026 — UNA email per evento. Questi avvisi restano nel pannello ma
  // l'email la manda già un'altra function, con più dati:
  //   impresa_nuova -> invia-email-benvenuto.js («🔔 Nuova iscrizione», col controllo doppioni)
  //   sito_pagato   -> stripe-webhook-abbonamenti.js («Qualcuno ha pagato il sito web!», coi dati per Aruba)
  const SOLO_PANNELLO = ['impresa_nuova', 'sito_pagato'];
  const soloPannello = righe.filter(r => SOLO_PANNELLO.indexOf(r.tipo) >= 0);
  if (soloPannello.length) {
    await sb.from('avvisi_admin').update({ email_inviata: true })
      .in('id', soloPannello.map(x => x.id));
  }
  righe = righe.filter(r => SOLO_PANNELLO.indexOf(r.tipo) < 0);
  if (!righe.length) return { statusCode: 200, body: 'niente da spedire (solo pannello)' };

  // 9 dic 2026: anche chi compra un pacchetto (crediti AI, messaggi, invii SDI) ha pagato: parte subito
  const PAGATO = ['sito_pagato', 'crediti_comprati'];
  const urgente = righe.some(r => PAGATO.indexOf(r.tipo) >= 0);
  if (!urgente) {
    const { data: ultima } = await sb.from('avvisi_admin')
      .select('email_il').not('email_il', 'is', null)
      .order('email_il', { ascending: false }).limit(1);
    const t = ultima && ultima[0] && new Date(ultima[0].email_il).getTime();
    if (t && Date.now() - t < 30 * 60 * 1000) return { statusCode: 200, body: 'aspetto: email partita da meno di 30 minuti' };
  }

  const quando = d => new Date(d).toLocaleString('it-IT', {
    timeZone: 'Europe/Rome', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
  });

  const blocchi = righe.map(r => {
    const [sfondo, colore] = COLORI[r.tipo] || ['#f4f6f9', '#0a2a4d'];
    return '<div style="background:' + sfondo + ';border-radius:12px;padding:14px 16px;margin:0 0 10px">'
      + '<div style="font-size:17px;font-weight:800;color:' + colore + '">' + esc(r.titolo) + '</div>'
      + '<div style="font-size:15px;color:#24364d;line-height:1.5;margin-top:4px">' + esc(r.testo) + '</div>'
      + '<div style="font-size:13px;color:#7a8798;margin-top:6px">' + quando(r.created_at) + '</div>'
      + '</div>';
  }).join('');

  const pagati = righe.filter(r => r.tipo === 'sito_pagato').length;
  const pacchetti = righe.filter(r => r.tipo === 'crediti_comprati');
  const oggetto = pagati
    ? 'Qualcuno ha pagato il sito web! (' + righe.length + ' avvisi)'
    : pacchetti.length
    ? (righe.length === 1 ? pacchetti[0].titolo : 'Qualcuno ha comprato un pacchetto! (' + righe.length + ' avvisi)')
    : (righe.length === 1 ? righe[0].titolo : righe.length + ' nuovi avvisi da TrovaImpresa');

  const html = '<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#0a2a4d">'
    + LOGO_EMAIL + blocchi
    + '<div style="text-align:center;margin:22px 0 6px">'
    + '<a href="https://trovaimpresa.com/admin.html#' + (pagati || righe.some(r => /^sito_/.test(r.tipo)) ? 'siti-web' : pacchetti.length ? 'crediti-ai' : 'imprese') + '" style="background:#0066ff;color:#fff;text-decoration:none;font-weight:800;font-size:16px;padding:13px 26px;border-radius:10px;display:inline-block">Apri nel pannello</a>'
    + '</div></div>';

  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + resend, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: 'TrovaImpresa <info@trovaimpresa.com>',
      to: ['info@trovaimpresa.com'],
      subject: oggetto,
      html
    })
  });
  if (!r.ok) {
    const t = await r.text().catch(() => '');
    console.error('[avvisi-admin] email non partita', r.status, t);
    return { statusCode: 502, body: 'email non partita' };
  }
  await sb.from('avvisi_admin')
    .update({ email_inviata: true, email_il: new Date().toISOString() })
    .in('id', righe.map(x => x.id));
  return { statusCode: 200, body: 'spediti ' + righe.length };
};
