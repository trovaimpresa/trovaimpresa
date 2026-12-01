// =====================================================================
// PROMEMORIA DEL 25 — 1 dicembre 2026 (deciso da Alex: «le spese si
// caricano da sole», punto 3)
//
// Il 25 di ogni mese alle 6:20 di Roma guarda il mese IN CORSO nel reparto
// «TrovaImpresa» di Alex. Se il giorno 1 il pacchetto per Lucia
// (lucia-mese.js) partirebbe vuoto o incompleto, scrive ad Alex:
//   - niente spese e niente vendite → «il 1° a Lucia parte vuoto»;
//   - spese «da controllare» o senza ricevuta → quante sono.
// Tutto a posto → nessuna email.
// UNA email per mese al massimo (lib/una-volta.js, chiave
// 'lucia-promemoria-AAAA-MM'): se Netlify la lancia due volte, parte una sola.
// I conti stanno in lib/pacchetto-lucia.js (statoMese): un posto solo.
// ⛔ Le due righe vanno insieme: l'import di `schedule` qui sotto e
//    `module.exports.handler = schedule(...)` in fondo.
// =====================================================================
const { schedule } = require('@netlify/functions');
const { createClient } = require('@supabase/supabase-js');
const L = require('./lib/pacchetto-lucia');
const { unaVolta } = require('./lib/una-volta');

const ALEX = 'info@trovaimpresa.com';
const LINK = 'https://trovaimpresa.com/gestionale-sito.html#acq';
const T = v => String(v == null ? '' : v).trim();
const n = (q, uno, tanti) => q + ' ' + (q === 1 ? uno : tanti);

/* che cosa dire ad Alex: null = niente */
function messaggio(st, nome) {
  if (!st) return { oggetto: 'Lucia: non trovo il reparto TrovaImpresa', righe: ['Non trovo il reparto «TrovaImpresa» nel tuo gestionale: il 1° non potrò mandare <b>' + nome + '</b> a Lucia.'] };
  if (!st.spese && !st.vendite) return { oggetto: 'Questo mese non hai caricato spese', righe: ['Questo mese (<b>' + nome + '</b>) non hai caricato spese: il 1° a Lucia parte vuoto.', 'Inoltra le fatture dei fornitori a contabilita@trovaimpresa.com, oppure caricale tu.'] };
  const righe = [];
  if (st.daControllare) righe.push(n(st.daControllare, 'spesa è', 'spese sono') + ' da controllare (riga rossa «Controlla»).');
  if (st.senzaRicevuta) righe.push(n(st.senzaRicevuta, 'spesa è', 'spese sono') + ' senza ricevuta.');
  if (!righe.length) return null;
  return { oggetto: 'Lucia: ' + nome + ' da sistemare prima del 1°', righe: ['Il 1° mando a Lucia <b>' + nome + '</b>. Prima sistema:'].concat(righe) };
}

async function handler(event, adesso) {
  const URL_SB = T(process.env.SUPABASE_URL);
  const KEY = T(process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE || process.env.SUPABASE_SERVICE_ROLE_KEY);
  const RESEND = T(process.env.RESEND_API_KEY);
  if (!URL_SB || !KEY || !RESEND) { console.error('[lucia-promemoria] configurazione mancante'); return { statusCode: 200 }; }
  const db = createClient(URL_SB, KEY, { auth: { persistSession: false } });

  const P = L.periodoDelMese(L.giornoRoma(adesso || new Date()).slice(0, 7));
  const chi = await L.trovaFondatore(db);
  const st = chi ? await L.statoMese(db, chi.uid, P.da, P.a) : null;
  const m = messaggio(st, P.nome);
  if (!m) { console.log('[lucia-promemoria] ' + P.mese + ' a posto'); return { statusCode: 200 }; }
  if (!(await unaVolta(db, 'lucia-promemoria-' + P.mese))) { console.log('[lucia-promemoria] ' + P.mese + ' già avvisato'); return { statusCode: 200 }; }

  const html = '<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5">' +
    m.righe.map(r => '<p>' + r + '</p>').join('') +
    '<p><a href="' + LINK + '">Apri Acquisti e abbonamenti</a></p></div>';
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + RESEND, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: 'TrovaImpresa <' + L.MITTENTE + '>', to: [ALEX], subject: m.oggetto, html })
  });
  if (!r.ok) console.error('[lucia-promemoria] email non partita', r.status);
  return { statusCode: 200 };
}

// ⛔ Va insieme all'import di `schedule` in cima. 5:20 UTC = 6:20 a Roma.
module.exports.handler = schedule('20 5 25 * *', (e) => handler(e));
module.exports._prova = { handler, messaggio };
