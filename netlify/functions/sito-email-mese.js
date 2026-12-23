// =====================================================================
// 23 dicembre 2026 — L'EMAIL DI OGNI MESE A CHI HA STUDIO WEB ACCESO
// «Il tuo sito a dicembre»: visite, tocchi su Chiama e WhatsApp, richieste
// del mese appena finito. Grafica approvata da Alex dalla foto (senza foto
// del sito). Stessa forma delle altre: mailAvvisi di _avvisi-email.js.
//
// ⛔ SPENTA finche' in sito_impostazioni la chiave 'email_mese_sito' non vale
//    'accesa' (la accende Alex col suo ok). Riga assente o errore = non parte.
// - Gira ogni 10 minuti dalle 7 alle 8:50 UTC nei giorni 1, 2 e 3 del mese:
//   ogni giro lavora al massimo 20 secondi (Netlify taglia a 30) e il giro
//   dopo riprende da dove era rimasto. I giorni 2 e 3 recuperano gli errori.
// - Una volta sola per sito e per mese: riga in siti_email_mese, presa PRIMA
//   di mandare. Se Resend dice di no la riga si toglie e si riprova; se non
//   risponde affatto (forse e' partita) resta 'incerta' e NON si rimanda.
// - Qui non si usa resend-riserva: metterebbe da parte l'email E il giro dopo
//   la rimanderebbe = due email.
// Database: sql/2026-12-23-sito-email-mese.sql · Banco: tools/banco-sito-email-mese.js
// =====================================================================
const { schedule } = require('@netlify/functions');
const { createClient } = require('@supabase/supabase-js');
const { SITO, esc, mailAvvisi } = require('./_avvisi-email');

const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const TEMPO_MS = 20000, PAUSA_MS = 600;

/* il mese appena finito, all'ora di Roma: '2027-01-01' -> '2026-12' */
function mesePrima(adesso) {
  const [a, m] = adesso.toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }).split('-').map(Number);
  return m === 1 ? (a - 1) + '-12' : a + '-' + String(m - 1).padStart(2, '0');
}
/* «a dicembre», ma «ad aprile» e «ad agosto» */
function aMese(ym) { const m = MESI[Number(ym.slice(5)) - 1]; return (m[0] === 'a' ? 'ad ' : 'a ') + m; }
const num = x => String(Number(x) || 0).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const uno = (n, s, p) => Number(n) === 1 ? s : p;

function emailMese(r, ym) {
  const V = Number(r.visite) || 0, T = Number(r.tocchi) || 0, R = Number(r.richieste) || 0, G = Number(r.google) || 0;
  const casa = r.dominio ? 'https://www.' + r.dominio : SITO + '/sito/' + encodeURIComponent(r.indirizzo);
  const cella = (n, t) => '<td width="33%" valign="top" align="center" style="background:#eef4fb;border-radius:12px;padding:18px 6px">'
    + '<div style="font-size:42px;line-height:1;font-weight:800;color:#0066ff">' + num(n) + '</div>'
    + '<div style="font-size:15px;line-height:1.35;font-weight:700;color:#0a2a4d;margin-top:8px">' + t + '</div></td>';
  const vuoto = '<td width="8" style="width:8px;font-size:0">&nbsp;</td>';
  const riga = V < 10 && !R ? 'Mese tranquillo. Manda il link del sito ai tuoi clienti su WhatsApp: è il modo più veloce per farlo vedere.'
    : G ? '<b>' + num(G) + '</b> ' + uno(G, 'visita è arrivata', 'visite sono arrivate') + ' da Google.' : '';
  const cancella = SITO + '/niente-email?sito=' + encodeURIComponent(r.codice);
  const html = mailAvvisi({
    titolo: 'Il tuo sito ' + aMese(ym),
    sub: '<b>' + esc(r.nome) + '</b><br>' + esc(r.dominio || 'trovaimpresa.com/sito/' + r.indirizzo),
    corpo: '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="table-layout:fixed"><tr>'
      + cella(V, uno(V, 'visita', 'visite')) + vuoto
      + cella(T, uno(T, 'tocco', 'tocchi') + ' su Chiama e WhatsApp') + vuoto
      + cella(R, uno(R, 'richiesta', 'richieste') + ' di preventivo') + '</tr></table>'
      + (riga ? '<div style="font-size:17px;line-height:1.5;color:#25384d;text-align:center;padding:16px 6px 4px">' + riga + '</div>' : ''),
    cta: { url: esc(casa + '/#agenda'), testo: 'Vedi le statistiche' },
    cancella
  });
  const oggetto = 'Il tuo sito ' + aMese(ym) + ': ' + num(V) + ' ' + uno(V, 'visita', 'visite') + ', '
    + num(T) + ' ' + uno(T, 'tocco', 'tocchi') + ' su Chiama e WhatsApp, ' + num(R) + ' ' + uno(R, 'richiesta', 'richieste');
  return { html, oggetto, cancella };
}

async function giro(sb, RESEND, adesso, pausa) {
  const { data: imp, error: ei } = await sb.from('sito_impostazioni').select('valore').eq('chiave', 'email_mese_sito').maybeSingle();
  if (ei) { console.error('sito-email-mese: interruttore', ei.message); return { errore: 'db' }; }
  if (!imp || String(imp.valore).trim() !== 'accesa') { console.log('sito-email-mese: spenta'); return { spenta: true }; }

  const ym = mesePrima(adesso), inizio = Date.now();
  const { data: lista, error } = await sb.rpc('siti_email_mese_da_mandare', { p_mese: ym, p_quanti: 50 });
  if (error) { console.error('sito-email-mese: lista', error.message); return { errore: 'db' }; }
  const conto = { ym, mandate: 0, rifiutate: 0, incerte: 0 };
  for (const r of lista || []) {
    if (Date.now() - inizio > TEMPO_MS) break;   // il resto al giro dopo
    const mia = q => q.eq('impresa_id', r.impresa_id).eq('mese', ym);
    const { error: gia } = await sb.from('siti_email_mese').insert({ impresa_id: r.impresa_id, mese: ym });
    if (gia) continue;                           // presa da un altro giro
    const m = emailMese(r, ym);
    let risposta = null;
    try {
      risposta = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + RESEND, 'Content-Type': 'application/json', 'Idempotency-Key': 'sito-mese-' + r.impresa_id + '-' + ym },
        body: JSON.stringify({ from: 'TrovaImpresa <info@trovaimpresa.com>', to: [r.email], subject: m.oggetto, html: m.html,
          headers: { 'List-Unsubscribe': '<' + m.cancella + '>' }, tags: [{ name: 'tipo', value: 'sito_mese' }] }),
        signal: AbortSignal.timeout(8000)
      });
    } catch (e) { console.error('sito-email-mese: nessuna risposta', r.impresa_id, e.message); }
    if (!risposta) { conto.incerte++; await mia(sb.from('siti_email_mese').update({ esito: 'incerta' })); }
    else if (risposta.ok) { conto.mandate++; await mia(sb.from('siti_email_mese').update({ esito: 'mandata' })); }
    else {
      conto.rifiutate++;
      console.error('sito-email-mese: Resend', r.impresa_id, risposta.status, await risposta.text().catch(() => ''));
      await mia(sb.from('siti_email_mese').delete());
    }
    await new Promise(x => setTimeout(x, pausa));
  }
  console.log('sito-email-mese', JSON.stringify(conto));
  return conto;
}

const handler = async () => {
  const URL = (process.env.SUPABASE_URL || '').trim(), KEY = (process.env.SUPABASE_SERVICE_KEY || '').trim(), RESEND = (process.env.RESEND_API_KEY || '').trim();
  if (!URL || !KEY || !RESEND) { console.error('sito-email-mese: configurazione mancante'); return { statusCode: 500, body: 'config' }; }
  const r = await giro(createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } }), RESEND, new Date(), PAUSA_MS);
  return { statusCode: r.errore ? 500 : 200, body: JSON.stringify(r) };
};

exports.handler = schedule('*/10 7-8 1-3 * *', handler);
exports._giro = giro;             /* per il banco */
exports._email = emailMese;
exports._mesePrima = mesePrima;
