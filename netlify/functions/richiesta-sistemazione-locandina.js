// 30 nov 2026 — Il cliente ha chiesto «sistemateci voi la locandina»:
// avvisa Alex per email. La richiesta vera e' gia' scritta nel database dalla
// funzione chiedi_sistemazione_locandina (che controlla che l'annuncio sia suo);
// qui si manda solo l'avviso, e solo se la richiesta e' di pochi minuti fa
// (cosi' nessuno puo' usare questo indirizzo per mandare posta a caso).
const { createClient } = require('@supabase/supabase-js');

exports.handler = async function (event) {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method Not Allowed' };
  let id, tipo;
  try { const b = JSON.parse(event.body || '{}'); id = b.annuncio_id; tipo = b.tipo || 'nuova'; } catch { return { statusCode: 400, body: 'JSON non valido' }; }
  if (!id) return { statusCode: 400, body: 'annuncio_id mancante' };

  const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
  const { data: a } = await sb.from('annunci_pubblicitari')
    .select('id,spazio_id,citta,logo_url,sistemazione_richiesta_il,sistemazione_nota,sistemazione_fatta_il,sistemazione_scelta,impresa_id').eq('id', id).maybeSingle();
  if (!a || !a.sistemazione_richiesta_il) return { statusCode: 404, body: 'nessuna richiesta' };
  // 10 dic 2026: «scelta» = il cliente ha scelto una delle 4 proposte (va gia' online da sola)
  const scelta = tipo === 'scelta';
  if (scelta && !(a.sistemazione_scelta && a.sistemazione_fatta_il)) return { statusCode: 404, body: 'nessuna scelta' };
  const quando = scelta ? a.sistemazione_fatta_il : a.sistemazione_richiesta_il;
  if (Date.now() - new Date(quando).getTime() > 10 * 60 * 1000) {
    return { statusCode: 200, body: JSON.stringify({ ok: true, saltata: true }) };
  }
  const { data: i } = await sb.from('imprese').select('nome_attivita,nome,email,telefono').eq('id', a.impresa_id).maybeSingle();
  const nome = (i && (i.nome_attivita || i.nome)) || 'Impresa';
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const html = `
  <div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#333">
    <div style="background:#0a2a4d;padding:22px 24px;border-radius:12px 12px 0 0">
      <h1 style="color:#fff;margin:0;font-size:21px">${scelta ? '✅ Ha scelto la proposta n. ' + esc(a.sistemazione_scelta) : tipo === 'rifare' ? '✋ Proposte da rifare' : '🪄 Locandina da sistemare'}</h1>
    </div>
    <div style="padding:24px;background:#fff;border:1px solid #eee;border-top:none;border-radius:0 0 12px 12px">
      <p style="margin:0 0 14px;font-size:16px"><b>${esc(nome)}</b> ${scelta ? 'ha scelto la proposta n. <b>' + esc(a.sistemazione_scelta) + '</b>: è già online, non devi fare niente.' : tipo === 'rifare' ? 'non ha scelto nessuna delle 4 proposte: chiede di rifarle.' : 'ti chiede di sistemargli la locandina: prepara 4 proposte.'}</p>
      <table style="width:100%;font-size:14px;border-collapse:collapse">
        <tr><td style="padding:8px 0;color:#666;width:120px">Spazio</td><td>${esc(a.spazio_id)} · ${esc(a.citta)}</td></tr>
        <tr><td style="padding:8px 0;color:#666">Email</td><td>${esc(i && i.email)}</td></tr>
        <tr><td style="padding:8px 0;color:#666">Telefono</td><td>${esc((i && i.telefono) || '—')}</td></tr>
        <tr><td style="padding:8px 0;color:#666">Cosa vuole</td><td>${esc(a.sistemazione_nota || '—')}</td></tr>
      </table>
      <p style="margin:16px 0 8px"><a href="${esc(a.logo_url)}" style="color:#0066ff">${scelta ? 'Apri la locandina scelta (già online)' : 'Apri la sua immagine attuale'}</a></p>
      <p style="text-align:center;margin-top:22px"><a href="https://trovaimpresa.com/admin.html" style="display:inline-block;background:#ff8800;color:#fff;padding:13px 26px;border-radius:8px;font-weight:700;text-decoration:none">Apri il pannello admin →</a></p>
    </div>
  </div>`;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: 'TrovaImpresa <info@trovaimpresa.com>', to: ['info@trovaimpresa.com'], subject: (scelta ? 'Ha scelto la proposta n. ' + a.sistemazione_scelta + ' - ' : tipo === 'rifare' ? 'Proposte da rifare - ' : 'Locandina da sistemare - ') + nome, html })
    });
    if (!r.ok) return { statusCode: 500, body: 'Errore Resend: ' + (await r.text()) };
    return { statusCode: 200, body: JSON.stringify({ ok: true }) };
  } catch (e) { return { statusCode: 500, body: 'Errore: ' + e.message }; }
};
