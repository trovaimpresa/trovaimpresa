// I CLIENTI NEL PANNELLO ADMIN (26 dic 2026) — admin.html, js/admin-clienti.js
//   a = 'lista'   → chi si e' registrato e chi e' da invitare (funzione SQL admin_clienti)
//   a = 'invita'  → { email: [..] } manda l'invito a farsi il pannello, UNA volta sola per email.
// L'indirizzo a cui scrivere si prende SEMPRE dall'elenco del database, mai da quello che arriva:
// da qui non si puo' scrivere a uno qualunque.
const { createClient } = require('@supabase/supabase-js');
const { SITO, esc, mailAvvisi, invia, linkCancella, cosaCerca } = require('./_avvisi-email');

const H = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Content-Type': 'application/json' };
const risposta = (code, obj) => ({ statusCode: code, headers: H, body: JSON.stringify(obj) });
const MAX = 40; // per giro: Netlify taglia a 30 secondi

function elencoCitta(avvisi) {
  const c = [...new Set((avvisi || []).map(a => String(a.citta || '').trim()).filter(Boolean))].slice(0, 3);
  return c.length > 1 ? c.slice(0, -1).join(', ') + ' e ' + c[c.length - 1] : (c[0] || '');
}

function mailInvito(r) {
  const riga = (t, s) => '<tr><td style="padding:12px 14px;border:2px solid #1a7a48;border-radius:10px;font-size:17px;line-height:1.4;color:#0a2a4d;background:#ffffff"><b>' + t + '</b><br>' + s + '</td></tr><tr><td height="8" style="height:8px;line-height:8px;font-size:8px">&nbsp;</td></tr>';
  const citta = elencoCitta(r.avvisi);
  return {
    oggetto: 'Il tuo pannello su TrovaImpresa è pronto',
    html: mailAvvisi({
      titolo: 'Il tuo pannello è pronto',
      sub: 'Ricevi già i nostri avvisi' + (citta ? ' su ' + esc(citta) : '') + '. Ora puoi avere anche il tuo pannello, gratis: ti basta scegliere una password.',
      corpo: '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' +
        riga('La tua rubrica', 'Imprese, artigiani e professionisti salvati, sempre a portata di mano') +
        riga('La mia casa', 'Caldaia, scadenze e lavori fatti, con l&rsquo;avviso prima che scadano') +
        riga('I tuoi avvisi', 'Li trovi gi&agrave; dentro, li cambi quando vuoi') + '</table>',
      /* dopo il # : cosi' il codice non finisce nelle statistiche del sito */
      cta: { url: SITO + '/iscriviti-cliente#invito=' + r.token, testo: 'Crea il mio pannello &rarr;' },
      sotto: 'Se non ti interessa non devi fare niente: gli avvisi continuano come prima.',
      cancella: linkCancella(r.token)
    })
  };
}

exports.handler = async function (event) {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: H, body: '' };
  if (event.httpMethod !== 'POST') return risposta(405, { error: 'Method Not Allowed' });
  event = await require('./lib/admin-fondatore')(event);
  const { SUPABASE_URL, SUPABASE_SERVICE_KEY, ADMIN_USER, ADMIN_PASS, RESEND_API_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY || !ADMIN_USER || !ADMIN_PASS) return risposta(500, { error: 'Configurazione server mancante.' });
  let b;
  try { b = JSON.parse(event.body || '{}') || {}; } catch (e) { return risposta(400, { error: 'Richiesta non valida.' }); }
  const giusto = b.u === ADMIN_USER && b.p === ADMIN_PASS;
  if (await require('./lib/admin-freno')(event, giusto)) return risposta(429, { error: 'Troppi tentativi: riprova fra 15 minuti.' });
  if (!giusto) return risposta(401, { error: 'Credenziali admin non valide.' });

  const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, { auth: { persistSession: false } });
  try {
    const { data, error } = await sb.rpc('admin_clienti');
    if (error) throw error;

    if (b.a === 'lista') {
      return risposta(200, { ok: true, registrati: data.registrati, max: MAX,
        invitare: data.invitare.map(r => ({ email: r.email, creato: r.creato, invitato: r.invitato, citta: elencoCitta(r.avvisi), cosa: [...new Set((r.avvisi || []).map(cosaCerca))].slice(0, 3) })) });
    }

    if (b.a === 'invita') {
      if (!RESEND_API_KEY) return risposta(500, { error: 'Email non configurate.' });
      const chi = new Set((Array.isArray(b.email) ? b.email : []).map(x => String(x).trim().toLowerCase()));
      const lista = data.invitare.filter(r => chi.has(r.email) && !r.invitato).slice(0, MAX);
      const mandati = [], falliti = [];
      for (const r of lista) {
        /* prima si segna, poi si manda: due clic vicini non fanno due email */
        const ora = new Date().toISOString();
        const { data: presi, error: e1 } = await sb.from('avvisi_clienti').update({ invitato_il: ora })
          .ilike('email', r.email.replace(/[\\%_]/g, '\\$&')).is('invitato_il', null).select('id');
        if (e1) throw e1;
        if (!presi || !presi.length) continue;
        try {
          const m = mailInvito(r);
          await invia(RESEND_API_KEY, r.email, m.oggetto, m.html, linkCancella(r.token));
          mandati.push(r.email);
        } catch (e) {
          console.error('[admin-clienti] invito:', e.message);
          falliti.push(r.email);
          await sb.from('avvisi_clienti').update({ invitato_il: null }).in('id', presi.map(x => x.id));
        }
        await new Promise(k => setTimeout(k, 550)); // Resend: al massimo 2 al secondo
      }
      return risposta(200, { ok: true, mandati, falliti });
    }
    return risposta(400, { error: 'Azione non valida.' });
  } catch (e) {
    console.error('[admin-clienti]', e);
    return risposta(500, { error: 'Errore. Riprova fra poco.' });
  }
};
exports.mailInvito = mailInvito;
