// =====================================================================
// 4 dic 2026 — RICHIAMO A CHI NON E' MAI ENTRATO NEL PANNELLO
// (riga 4 del piano di dicembre)
//
// Ogni mattina alle 6:00 UTC (7:00 in inverno, ora italiana):
// - GIRO 1: a chi non e' mai entrato (richiamo_mai_entrati, vedi
//   sql/2026-12-04-entra-diretto.sql) e non ha ancora avuto la prima email:
//   «Entra nel tuo pannello», pulsante personale senza password.
// - GIRO 2: a chi ha avuto la prima email da almeno 3 giorni e ANCORA non e'
//   entrato: stessa cosa, con un pulsante nuovo (quello vecchio si spegne).
// Dopo il giro 2 basta: nessuno riceve piu' di due email.
// Chi si iscrive in futuro e non entra mai entra da solo nel giro (dopo 3 giorni).
//
// TETTO: dal 5 dic 2026 Resend e' sul piano Pro (nessun tetto al giorno,
// 50.000 al mese). Il vecchio tetto di 50 al giorno e' tolto il 10 dic:
// si scrive a TUTTI quelli che oggi tocca. Resta un freno di sicurezza
// (TETTO_GIORNO) contro un errore che mandasse migliaia di email.
// Prima il giro 2 (ha una data), poi il giro 1 dal piu' vecchio iscritto.
//
// UNA VOLTA SOLA AL GIORNO: il 10 dic Netlify ha fatto partire la funzione
// due volte a 13 secondi di distanza: 17 imprese hanno avuto la mail doppia.
// Ora all'inizio si scrive in sito_impostazioni la chiave del giorno
// ('richiamo_pannello_fatto_AAAA-MM-GG', chiave primaria): se c'e' gia',
// il secondo giro si ferma subito.
//
// SPEGNERE: in sito_impostazioni la chiave 'richiamo_pannello' = 'spento'.
//
// ⛔ Le due righe vanno insieme: l'import di `schedule` qui sotto e
//    `exports.handler = schedule(...)` in fondo.
// =====================================================================
const { schedule } = require('@netlify/functions');
const { createClient } = require('@supabase/supabase-js');
const { testoInHtml } = require('./invia-annuncio');
const { nuovoLinkEntra, impronta } = require('./lib/entra-diretto');

const TETTO_GIORNO = 1000;        // freno di sicurezza (Resend Pro: nessun tetto al giorno)
const MENO_IL_LUNEDI = 0;
const GIORNI_FRA_I_GIRI = 3;
const MITTENTE = 'TrovaImpresa <info@trovaimpresa.com>';
const COPIA_A = 'info@trovaimpresa.com';

const OGGETTO = {
  1: '[NOME], il tuo pannello su TrovaImpresa ti aspetta',
  2: 'Il tuo pulsante per entrare è ancora qui'
};
function testo(giro, nome, link) {
  const ciao = 'Gentile ' + (nome || 'impresa') + ',';
  const pulsante = '[PULSANTE Entra nel tuo pannello ' + link + ']';
  const fine = 'Il pulsante è solo per te, vale una volta sola e dura 7 giorni.\n\nUn cordiale saluto,\nIl Team di TrovaImpresa.com';
  if (giro === 2) {
    return ciao + '\n\nqualche giorno fa ti abbiamo mandato il pulsante per entrare nel tuo pannello. '
      + 'Non l\'hai ancora usato: forse la mail è finita in mezzo alle altre.\n\n'
      + 'Eccolo di nuovo. Un clic e sei dentro, senza password.\n\n' + pulsante + '\n\n' + fine;
  }
  return ciao + '\n\nti sei iscritto a TrovaImpresa ma non sei ancora entrato nel tuo pannello.\n\n'
    + 'Dal pannello metti logo e foto dei tuoi lavori, ricevi le richieste dei clienti della tua zona e usi il gestionale gratis.\n\n'
    + 'Per entrare non serve la password: basta un clic.\n\n' + pulsante + '\n\n' + fine;
}

/* mezzanotte di oggi a Roma, in UTC (stessa di invia-coda-email.js) */
function inizioGiornoRoma() {
  const ora = new Date();
  const roma = new Date(ora.toLocaleString('en-US', { timeZone: 'Europe/Rome' }));
  const diff = roma.getTime() - ora.getTime();
  const mezzanotte = new Date(roma); mezzanotte.setHours(0, 0, 0, 0);
  return new Date(mezzanotte.getTime() - diff).toISOString();
}

// sceglie chi riceve oggi: prima il giro 2, poi il giro 1 (gia' in ordine di iscrizione)
function sceltaDiOggi(lista, posto, adesso) {
  const soglia = adesso - GIORNI_FRA_I_GIRI * 86400000;
  const g2 = lista.filter(p => p.giro1_il && !p.giro2_il && new Date(p.giro1_il).getTime() <= soglia)
    .map(p => Object.assign({}, p, { giro: 2 }));
  const g1 = lista.filter(p => !p.giro1_il).map(p => Object.assign({}, p, { giro: 1 }));
  return g2.concat(g1).slice(0, Math.max(0, posto));
}

const handler = async () => {
  const URL = (process.env.SUPABASE_URL || '').trim();
  const KEY = (process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE || '').trim();
  const RESEND = (process.env.RESEND_API_KEY || '').trim();
  if (!URL || !KEY || !RESEND) { console.error('richiamo-pannello: configurazione mancante'); return { statusCode: 500, body: 'config' }; }
  const sb = createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } });

  // 0. interruttore
  const { data: imp } = await sb.from('sito_impostazioni').select('valore').eq('chiave', 'richiamo_pannello').limit(1);
  if (imp && imp[0] && String(imp[0].valore).trim() === 'spento') { console.log('richiamo-pannello: spento'); return { statusCode: 200, body: 'spento' }; }

  // 0b. una volta sola al giorno (vedi in cima)
  const giorno = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
  const { error: gia } = await sb.from('sito_impostazioni')
    .insert({ chiave: 'richiamo_pannello_fatto_' + giorno, valore: new Date().toISOString() });
  if (gia) { console.log('richiamo-pannello: gia\' partito oggi', gia.message); return { statusCode: 200, body: 'gia-fatto' }; }
  await sb.from('sito_impostazioni').delete().like('chiave', 'richiamo_pannello_fatto_%').neq('chiave', 'richiamo_pannello_fatto_' + giorno);

  // 1. quante email sono gia' partite oggi (stesso conto di invia-coda-email.js)
  const { data: giaOggi, error: eg } = await sb.from('admin_email_inviate').select('quanti').gte('created_at', inizioGiornoRoma());
  if (eg) { console.error('richiamo-pannello: storico', eg.message); return { statusCode: 500, body: 'db' }; }
  let usate = (giaOggi || []).reduce((t, r) => t + (Number(r.quanti) || 0), 0);
  const { count: riserva } = await sb.from('email_riserva').select('id', { count: 'exact', head: true }).gte('inviata_il', inizioGiornoRoma());
  usate += riserva || 0;
  const lunedi = new Date().toLocaleDateString('en-US', { timeZone: 'Europe/Rome', weekday: 'short' }) === 'Mon';
  const posto = TETTO_GIORNO - (lunedi ? MENO_IL_LUNEDI : 0) - usate - 1;   // -1: la copia per Alessio
  if (posto <= 0) { console.log('richiamo-pannello: tetto pieno', { usate }); return { statusCode: 200, body: 'pieno' }; }

  // 2. chi non e' mai entrato
  const { data: lista, error: el } = await sb.rpc('richiamo_mai_entrati');
  if (el) { console.error('richiamo-pannello: lista', el.message); return { statusCode: 500, body: 'db' }; }
  const oggi = sceltaDiOggi(lista || [], posto, Date.now());
  if (!oggi.length) { console.log('richiamo-pannello: nessuno da richiamare oggi'); return { statusCode: 200, body: 'nessuno' }; }

  // 3. un giro alla volta
  let totale = 0, copia = null;
  for (const giro of [2, 1]) {
    const gruppo = oggi.filter(p => p.giro === giro);
    if (!gruppo.length) continue;
    const mail = [], impronte = [];
    for (const p of gruppo) {
      try {
        const link = await nuovoLinkEntra(sb, p, giro);
        impronte.push(impronta(link.split('?t=')[1]));
        mail.push({ p, link,
          oggetto: OGGETTO[giro].replace('[NOME]', p.nome || 'Gentile impresa'),
          html: testoInHtml(testo(giro, p.nome, link), p.email) });
      } catch (e) { console.error('richiamo-pannello: codice non creato', e.message); }
    }
    if (!mail.length) continue;

    const r = await fetch('https://api.resend.com/emails/batch', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + RESEND, 'Content-Type': 'application/json' },
      body: JSON.stringify(mail.map(m => ({ from: MITTENTE, to: [m.p.email], subject: m.oggetto, html: m.html,
        tags: [{ name: 'tipo', value: 'richiamo_' + giro }] })))
    });
    const risposta = await r.json().catch(() => ({}));
    if (!r.ok) {
      // le email NON sono partite: si tolgono i codici appena creati, cosi'
      // domani queste persone sono ancora «da mandare» e non «gia' mandate»
      console.error('richiamo-pannello: Resend ha rifiutato', r.status, risposta && risposta.message);
      await sb.from('accessi_diretti').delete().in('impronta', impronte);
      break;
    }
    totale += mail.length;
    try {
      await sb.from('admin_email_inviate').insert({
        modo: 'programmata', gruppo: 'richiamo_' + giro, oggetto: OGGETTO[giro],
        testo: testo(giro, '[NOME]', 'https://trovaimpresa.com/entra-pannello.html?t=(personale)'),
        quanti: mail.length, destinatari: mail.map(m => m.p.email)
      });
    } catch (e) { console.error('richiamo-pannello: storico non salvato', e.message); }
    if (!copia) copia = { giro, m: mail[0], quanti: mail.length };
  }

  // 4. la copia di controllo per Alessio — col pulsante SPENTO (quello vero
  //    farebbe entrare lui nel pannello di un altro)
  if (copia) {
    try {
      const html = testoInHtml(testo(copia.giro, copia.m.p.nome, 'https://trovaimpresa.com/entra-pannello.html?t=copia-di-controllo'), COPIA_A);
      const fascia = '<div style="background:#fff4e5;border:2px solid #ff8800;border-radius:12px;padding:14px 18px;'
        + 'margin:16px auto;max-width:600px;font-family:system-ui,Arial,sans-serif;font-size:16px;color:#12233a">'
        + '<b>Copia di controllo — richiamo al pannello</b><br>Oggi partite: <b>' + totale + '</b> &middot; '
        + 'mai entrati nel pannello (prima di oggi): <b>' + (lista || []).length + '</b><br>'
        + 'Questa e\' la mail arrivata a ' + copia.m.p.email + ' (qui il pulsante non fa entrare)</div>';
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + RESEND, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: MITTENTE, to: [COPIA_A], subject: '[Copia] ' + copia.m.oggetto,
          html: html.replace(/<body([^>]*)>/, '<body$1>' + fascia) })
      });
    } catch (e) { console.error('richiamo-pannello: copia non mandata', e.message); }
  }

  console.log('richiamo-pannello', { usate_prima: usate, mandate: totale });
  return { statusCode: 200, body: JSON.stringify({ mandate: totale }) };
};

// ⛔ Va insieme all'import di `schedule` in cima.
// Ogni giorno alle 6:00 UTC = 7:00 in inverno, 8:00 in estate (ora italiana):
// prima delle email programmate (7:30 UTC), che contano anche queste.
exports.handler = schedule('0 6 * * *', handler);
exports._prova = { sceltaDiOggi, testo, OGGETTO };
