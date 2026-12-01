// =====================================================================
// «MANDA A LUCIA» AUTOMATICO — 1 dicembre 2026 (deciso da Alex: automatico)
//
// Il giorno 1 di ogni mese alle 6:05 di Roma manda a Lucia il mese PRIMA:
// lo stesso pacchetto del tasto «Manda a Lucia» (lib/pacchetto-lucia.js,
// un posto solo), con copia ad Alex (info@trovaimpresa.com).
// Riprova il 2 e il 3 SOLO se il giorno 1 non è partito (quota finita,
// errore, email di Lucia mancante): un mese mandato non riparte mai.
//
// IL REGISTRO (sito_lucia_invii, una riga per mese, mese = chiave unica):
//   in_corso · mandato · vuoto · senza_email · quota · errore
//   ⛔ Prima di mandare la funzione «prende» il mese: inserisce la riga, o la
//      riprende SOLO se è senza_email/quota/errore (o in_corso fermo da 15 min).
//      Se Netlify la lancia due volte insieme, la seconda trova il mese preso.
//   Il tasto a mano, quando manda un mese intero, scrive «mandato» qui.
// Mese vuoto (niente vendite, niente spese): niente email a Lucia, solo un
//   avviso ad Alex. Email di Lucia mancante: niente invio + avviso ad Alex +
//   riga rossa in «Da fare oggi» (gestionale-sito.html).
// ⛔ PRIMO_MESE: novembre 2026 e prima si mandano a mano (deciso: niente
//    invii a Lucia senza l'ok di Alex). Il primo automatico è il 1 gen 2027.
// ⛔ Le due righe vanno insieme: l'import di `schedule` qui sotto e
//    `exports.handler = schedule(...)` in fondo.
// Prima di funzionare vuole: sql/2026-12-01-lucia-invii-mese.sql eseguito.
// =====================================================================
const { schedule } = require('@netlify/functions');
const { createClient } = require('@supabase/supabase-js');
const L = require('./lib/pacchetto-lucia');
const { unaVolta } = require('./lib/una-volta');

const PRIMO_MESE = '2026-12';
const ALEX = 'info@trovaimpresa.com';
const RIPRENDIBILI = ['senza_email', 'quota', 'errore'];
const T = v => String(v == null ? '' : v).trim();

/* prende il mese: true = tocca a me mandarlo */
async function prendiMese(db, mese) {
  const ora = new Date().toISOString();
  const ins = await db.from('sito_lucia_invii').insert({ mese, stato: 'in_corso', origine: 'auto', aggiornato_il: ora }).select('mese');
  if (!ins.error) return true;
  if (ins.error.code !== '23505') { console.error('[lucia-mese] registro', ins.error.message); return false; }
  const ri = await db.from('sito_lucia_invii').update({ stato: 'in_corso', origine: 'auto', aggiornato_il: ora })
    .eq('mese', mese).in('stato', RIPRENDIBILI).select('mese');
  if (ri.data && ri.data.length) return true;
  const fermo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const rf = await db.from('sito_lucia_invii').update({ stato: 'in_corso', origine: 'auto', aggiornato_il: ora })
    .eq('mese', mese).eq('stato', 'in_corso').lt('aggiornato_il', fermo).select('mese');
  return !!(rf.data && rf.data.length);
}

async function avvisaAlex(db, RESEND, chiave, oggetto, testo) {
  if (!(await unaVolta(db, chiave))) return;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + RESEND, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: 'TrovaImpresa <' + L.MITTENTE + '>', to: [ALEX], subject: oggetto,
      html: '<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5">' + testo + '<p><a href="https://trovaimpresa.com/gestionale-sito.html#acq">Apri Acquisti e abbonamenti</a></p></div>' })
  });
  if (!r.ok) console.error('[lucia-mese] avviso ad Alex non partito', r.status);
}

async function handler(event, adesso) {
  const URL_SB = T(process.env.SUPABASE_URL);
  const KEY = T(process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE || process.env.SUPABASE_SERVICE_ROLE_KEY);
  const RESEND = T(process.env.RESEND_API_KEY);
  if (!URL_SB || !KEY || !RESEND) { console.error('[lucia-mese] configurazione mancante'); return { statusCode: 200 }; }
  const db = createClient(URL_SB, KEY, { auth: { persistSession: false } });

  const P = L.meseScorso(adesso || new Date());
  if (P.mese < PRIMO_MESE) { console.log('[lucia-mese] ' + P.mese + ' prima di ' + PRIMO_MESE + ': si manda a mano'); return { statusCode: 200 }; }
  if (!(await prendiMese(db, P.mese))) { console.log('[lucia-mese] ' + P.mese + ' già fatto o in corso'); return { statusCode: 200 }; }

  const chi = await L.trovaFondatore(db);
  if (!chi) {
    await L.segnaMese(db, P.mese, { stato: 'errore', esito: 'Non trovo il gestionale TrovaImpresa di Alex' });
    await avvisaAlex(db, RESEND, 'lucia-' + P.mese + '-nouid', 'Lucia: ' + P.nome + ' non mandato', '<p>Non trovo il reparto «TrovaImpresa» nel tuo gestionale: il mese di <b>' + P.nome + '</b> non è partito.</p>');
    return { statusCode: 200 };
  }
  const lucia = await L.emailLucia(db);
  if (!L.emailOk(lucia)) {
    await L.segnaMese(db, P.mese, { stato: 'senza_email', esito: 'Manca l\'email di Lucia' });
    await avvisaAlex(db, RESEND, 'lucia-' + P.mese + '-senza_email', 'Lucia: manca la sua email',
      '<p>Oggi dovevo mandare a Lucia il mese di <b>' + P.nome + '</b>, ma manca la sua email.</p><p>Scrivila in «Acquisti e abbonamenti» (pulsante «Scrivila»): riprovo da solo domani mattina, oppure lo mandi tu col tasto «Manda a Lucia».</p>');
    return { statusCode: 200 };
  }

  let x;
  try {
    x = await L.mandaPacchetto({ db, uid: chi.uid, lucia, da: P.da, a: P.a, RESEND, replyTo: ALEX, cc: ALEX });
  } catch (e) {
    console.error('[lucia-mese]', e && e.message);
    x = { http: 500, body: { codice: 'errore', error: 'Errore: ' + (e && e.message) } };
  }
  const b = x.body || {};
  if (x.http === 200) {
    await L.segnaMese(db, P.mese, { stato: 'mandato', origine: 'auto', esito: 'Mandato a ' + lucia + ' (copia a te)', vendite: b.vendite, spese: b.spese, mandato_il: new Date().toISOString() });
  } else if (b.codice === 'vuoto') {
    await L.segnaMese(db, P.mese, { stato: 'vuoto', esito: 'Niente vendite e niente spese: non mandato' });
    await avvisaAlex(db, RESEND, 'lucia-' + P.mese + '-vuoto', 'Lucia: ' + P.nome + ' vuoto, non mandato',
      '<p>Nel mese di <b>' + P.nome + '</b> non ci sono vendite né spese nel reparto TrovaImpresa: a Lucia non ho mandato niente.</p><p>Se manca qualcosa, caricalo e mandalo col tasto «Manda a Lucia».</p>');
  } else {
    const stato = b.codice === 'quota' ? 'quota' : 'errore';
    await L.segnaMese(db, P.mese, { stato, esito: T(b.error) || 'Non partito' });
    await avvisaAlex(db, RESEND, 'lucia-' + P.mese + '-' + stato, 'Lucia: ' + P.nome + ' non partito',
      '<p>Il mese di <b>' + P.nome + '</b> non è partito: ' + T(b.error) + '</p><p>Riprovo da solo domani mattina (fino al 3 del mese).</p>');
  }
  return { statusCode: 200 };
}

// ⛔ Va insieme all'import di `schedule` in cima. 5:05 UTC = 6:05 a Roma (7:05 d'estate).
module.exports.handler = schedule('5 5 1-3 * *', (e) => handler(e));
module.exports._prova = { handler, prendiMese, PRIMO_MESE };
