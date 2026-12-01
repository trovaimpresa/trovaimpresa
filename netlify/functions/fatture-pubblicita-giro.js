// =====================================================================
// IL GIRO DELLE FATTURE DELLA PUBBLICITA' — 1 dicembre 2026 (pezzo 2)
//
// Ogni ora, al minuto 17. Riprende quello che e' rimasto indietro:
//   - incassi di clienti che non avevano ancora scritto i dati per la
//     fattura (appena li scrivono, la fattura parte);
//   - fatture non partite per un errore (fino a 6 tentativi, poi avvisa Alex);
//   - email col PDF non ancora mandate (Openapi prepara il PDF con calma).
// Il lavoro vero sta in lib/fattura-pubblicita.js.
// =====================================================================
const { schedule } = require('@netlify/functions');
const FP = require('./lib/fattura-pubblicita');

const handler = async () => {
  const fatti = await FP.giro();
  if (fatti.length) console.log('[fattura-pubb] giro:', JSON.stringify(fatti));
  return { statusCode: 200, body: JSON.stringify({ ok: true, righe: fatti.length }) };
};

exports.handler = schedule('17 * * * *', handler);
