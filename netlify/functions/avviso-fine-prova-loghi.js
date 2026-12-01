// netlify/functions/avviso-fine-prova-loghi.js
//
// 30 NOVEMBRE 2026 — «LA TUA SCHEDA GRATIS FINISCE IL 31 DICEMBRE»
//
// Dal 4 novembre le imprese con il logo compaiono GRATIS nelle pagine della
// loro citta' (js/loghi-ospiti.js, FINE_PROVA = 2026-12-31). Il 1° gennaio
// la scheda sparisce da sola. Senza avviso l'impresa non sa ne' che c'era,
// ne' che puo' tenerla: questa funzione glielo dice UNA volta, con i suoi
// numeri veri (tabella loghi_statistiche).
//
// COME FUNZIONA
// - Gira ogni mattina alle 6:00 UTC, ma lavora UN giorno solo: il primo
//   fra il 7 e il 20 dicembre 2026 in cui parte. Poi non fa piu' niente
//   (chiave in email_una_volta).
// - Non manda niente lei: mette le email nella CODA (email_campagne +
//   email_coda). Le manda invia-coda-email.js alle 7:30 UTC, al massimo 50
//   al giorno, cosi' le conferme d'iscrizione non restano senza posto su
//   Resend. Con ~150 imprese ci vogliono 3 mattine: tutte entro il 10 dic.
// - Salta chi si e' tolto dalle email (email_promo = false: lo fa anche la
//   coda) e chi ha gia' uno spazio pagato e attivo.
//
// ⛔ Le due righe vanno insieme: l'import di `schedule` qui sotto e
//    `exports.handler = schedule(...)` in fondo.

const crypto = require('crypto');
const { schedule } = require('@netlify/functions');
const { createClient } = require('@supabase/supabase-js');
const { unaVolta } = require('./lib/una-volta');

const DAL = '2026-12-07';
const AL = '2026-12-20';
const CHIAVE = 'campagna-fine-prova-loghi-2026';

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// stesso calcolo di invia-annuncio.js e della funzione SQL codice_disiscrizione()
function codiceDisiscrizione(email) {
  return crypto.createHash('sha256')
    .update(String(email || '').trim().toLowerCase() + 'ti-niente-email-2026')
    .digest('hex');
}

function numero(n) { return Number(n || 0).toLocaleString('it-IT'); }

function oggettoPer(imp) {
  return imp.viste > 0
    ? 'La tua scheda su TrovaImpresa è stata vista ' + numero(imp.viste) + ' volte'
    : 'La tua scheda gratis su TrovaImpresa finisce il 31 dicembre';
}

function htmlPer(imp) {
  const nome = esc(imp.nome);
  const citta = esc(imp.citta);
  const link = 'https://trovaimpresa.com/pubblicita.html' + (imp.citta ? '?citta=' + encodeURIComponent(imp.citta) : '');
  const P = 'margin:0 0 16px;font-size:16px;line-height:1.7;color:#12233a';
  // tabella e non flex: Outlook (anche quello di Alessio) non conosce flex
  const casella = (n, testo, fondo, colore) =>
    '<td width="50%" style="background:' + fondo + ';border-radius:12px;padding:16px;text-align:center">'
    + '<div style="font-size:34px;font-weight:800;color:' + colore + ';line-height:1">' + numero(n) + '</div>'
    + '<div style="font-size:14px;color:#4b5d73;margin-top:6px">' + testo + '</div></td>';
  const numeri = imp.viste > 0
    ? '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:separate;border-spacing:10px 0;margin:4px 0 22px"><tr>'
      + casella(imp.viste, 'volte vista', '#eef4ff', '#0066ff')
      + casella(imp.clic, 'volte cliccata', '#fff4e6', '#ff8800')
      + '</tr></table>'
    : '';
  return '<!DOCTYPE html><html><body style="margin:0;padding:0;background:#f4f7fb">'
    + '<div style="max-width:600px;margin:0 auto;padding:28px 22px;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif">'
    + '<div style="text-align:center;padding:0 0 18px"><a href="https://trovaimpresa.com" style="text-decoration:none"><img src="https://trovaimpresa.com/img/logo-email.png" width="220" alt="TrovaImpresa" style="width:220px;max-width:70%;height:auto;border:0;display:block;margin:0 auto"></a></div>'
    + '<div style="background:#fff;border-radius:14px;padding:30px 28px">'
    + '<p style="' + P + '">Ciao <strong>' + nome + '</strong>,</p>'
    + '<p style="' + P + '">da novembre la tua scheda è nella pagina'
    +   (citta ? ' di <strong>' + citta + '</strong>' : ' della tua città') + ' su TrovaImpresa, <strong>gratis</strong>.'
    +   (imp.viste > 0 ? ' Ecco quanto l\'hanno vista i clienti:' : '') + '</p>'
    + numeri
    + '<p style="' + P + '">Il regalo finisce il <strong>31 dicembre</strong>. Dal 1° gennaio la scheda resta solo a chi prende uno spazio: <strong>da 5 € al mese</strong>, si rinnova da solo e disdici quando vuoi.</p>'
    + '<p style="' + P + '">Non hai una locandina? <strong>Te la prepariamo noi, gratis.</strong></p>'
    + '<div style="text-align:center;margin:8px 0 22px"><a href="' + esc(link) + '" style="display:inline-block;background:#ff8800;color:#ffffff;font-size:18px;font-weight:800;text-decoration:none;padding:16px 30px;border-radius:12px">Tieni la tua scheda</a></div>'
    + '<p style="margin:0;font-size:16px;line-height:1.7;color:#12233a">Alessio<br>TrovaImpresa</p>'
    + '</div>'
    + '<div style="text-align:center;font-size:13px;color:#5b6b80;padding:18px 10px;line-height:1.6">'
    + 'TrovaImpresa.it &middot; Alessio Pinto &middot; Rieti (RI)<br>'
    + 'Ricevi questa email perch&eacute; sei iscritto a TrovaImpresa.it<br>'
    + '<a href="https://trovaimpresa.com/niente-email?e=' + encodeURIComponent(imp.email || '')
    + '&c=' + codiceDisiscrizione(imp.email) + '" style="color:#5b6b80">Non vuoi pi&ugrave; ricevere queste email? Togliti con un clic</a>'
    + '</div></div></body></html>';
}

async function preparaDestinatari(sb) {
  const { data: imprese, error } = await sb.from('imprese')
    .select('id,email,nome_attivita,nome,citta,logo_url,email_promo')
    .like('logo_url', 'https://%')
    .not('email', 'is', null);
  if (error) throw error;

  const oggi = new Date().toISOString().slice(0, 10);
  const { data: paganti } = await sb.from('annunci_pubblicitari')
    .select('impresa_id').eq('stato', 'pagato').gte('data_fine', oggi);
  const pagano = new Set((paganti || []).map(a => a.impresa_id));

  // una riga per impresa per giorno: a dicembre sono migliaia, e Supabase ne
  // da' al massimo 1000 per volta. Si leggono a pezzi, se no i numeri escono bassi.
  const stat = [];
  for (let da = 0; ; da += 1000) {
    const { data: pezzo, error: es } = await sb.from('loghi_statistiche')
      .select('impresa_id,viste,clic').order('impresa_id').order('giorno').range(da, da + 999);
    if (es) throw es;
    stat.push(...(pezzo || []));
    if (!pezzo || pezzo.length < 1000) break;
  }
  const somme = {};
  stat.forEach(r => {
    const s = somme[r.impresa_id] || (somme[r.impresa_id] = { viste: 0, clic: 0 });
    s.viste += r.viste || 0; s.clic += r.clic || 0;
  });

  const visti = new Set();
  return (imprese || []).filter(i => {
    const k = String(i.email || '').trim().toLowerCase();
    if (!k || visti.has(k) || i.email_promo === false || pagano.has(i.id)) return false;
    visti.add(k); return true;
  }).map(i => ({
    id: i.id, email: String(i.email).trim(),
    nome: (i.nome_attivita || i.nome || '').trim() || 'ciao',
    citta: (i.citta || '').trim(),
    viste: (somme[i.id] || {}).viste || 0,
    clic: (somme[i.id] || {}).clic || 0
  }));
}

const handler = async function () {
  // ⛔ 30 nov 2026: SPENTA per decisione di Alex (piano base Resend, a dicembre
  // niente email). Al posto dell'email: riquadro «La tua pubblicità» nel pannello.
  // Per riaccenderla: SPENTA = false.
  const SPENTA = true;
  if (SPENTA) return { statusCode: 200, body: 'spenta (decisione 30 nov 2026)' };

  const oggi = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
  if (oggi < DAL || oggi > AL) return { statusCode: 200, body: 'non e\' il periodo' };

  const sb = createClient(process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } });

  if (!(await unaVolta(sb, CHIAVE))) return { statusCode: 200, body: 'gia\' fatta' };

  const lista = await preparaDestinatari(sb);
  if (!lista.length) return { statusCode: 200, body: 'nessuno' };

  const { data: camp, error: ec } = await sb.from('email_campagne').insert({
    oggetto: 'La tua scheda gratis finisce il 31 dicembre',
    testo: 'Avviso automatico di fine prova delle schede (avviso-fine-prova-loghi.js)',
    gruppo: 'loghi-in-prova', parte_dal: oggi, totale: lista.length
  }).select('id').single();
  if (ec || !camp) {
    // si toglie la chiave, cosi' domani riprova
    await sb.from('email_una_volta').delete().eq('chiave', CHIAVE);
    return { statusCode: 500, body: 'campagna non salvata: ' + (ec ? ec.message : '') };
  }
  const righe = lista.map(i => ({
    campagna_id: camp.id, impresa_id: i.id, email: i.email,
    oggetto: oggettoPer(i), html: htmlPer(i)
  }));
  const { error: ei } = await sb.from('email_coda').insert(righe);
  if (ei) {
    await sb.from('email_campagne').delete().eq('id', camp.id);
    await sb.from('email_una_volta').delete().eq('chiave', CHIAVE);
    return { statusCode: 500, body: 'coda non salvata: ' + ei.message };
  }
  return { statusCode: 200, body: JSON.stringify({ ok: true, in_coda: righe.length }) };
};

module.exports = { htmlPer, oggettoPer, preparaDestinatari };
// ⛔ Va insieme all'import di `schedule` in cima.
module.exports.handler = schedule('0 6 * * *', handler);
