// =====================================================================
// PERCHE' LO SDI HA SCARTATO LA FATTURA, IN PAROLE SEMPLICI — 8 dic 2026
//
// Lo SDI risponde con un codice (es. «00305») e una frase tecnica.
// Qui si traduce per Alex: cosa non va e cosa fare.
// `cliente: true` = e' un dato del cliente sbagliato: si sistema con
// «Correggi e rimanda» (gestionale-sito.html → Fatture ai clienti).
// Se il codice non c'e' in elenco, si riconoscono le parole della frase;
// se nemmeno quelle, si mostra la frase dello SDI com'e'.
// =====================================================================
const CODICI = {
  '00305': { cliente: true, cosa: 'la Partita IVA del cliente non esiste per l\'Agenzia delle Entrate' },
  '00306': { cliente: true, cosa: 'il codice fiscale del cliente non esiste per l\'Agenzia delle Entrate' },
  '00311': { cliente: true, cosa: 'il codice destinatario (codice SDI) del cliente non esiste' },
  '00312': { cliente: true, cosa: 'il codice destinatario (codice SDI) del cliente non è attivo' },
  '00417': { cliente: true, cosa: 'mancano sia la Partita IVA sia il codice fiscale del cliente' },
  '00404': { cliente: false, cosa: 'lo SDI ha già ricevuto una fattura con lo stesso numero e la stessa data: è un doppione',
             fare: 'Non rimandarla. Controlla nella lista che quella con lo stesso numero sia «consegnata». Se hai dubbi, chiedi a Lucia.' },
  '00409': { cliente: false, cosa: 'la stessa fattura è stata mandata due volte',
             fare: 'Non rimandarla: controlla nella lista che l\'altra sia partita.' },
  '00403': { cliente: false, cosa: 'la data della fattura è nel futuro' },
  '00423': { cliente: false, cosa: 'i conti dentro la fattura non tornano (prezzo per quantità)' },
  '00200': { cliente: false, cosa: 'il file della fattura non è scritto come lo vuole lo SDI' },
  '00001': { cliente: false, cosa: 'il nome del file della fattura non va bene' },
  '00002': { cliente: false, cosa: 'il nome del file è già stato usato per un\'altra fattura' }
};
const PAROLE = [
  { re: /CessionarioCommittente.*IdFiscaleIVA|IdFiscaleIVA.*CessionarioCommittente|partita iva.*(cliente|cessionario|committente)/i, codice: '00305' },
  { re: /CessionarioCommittente.*CodiceFiscale|CodiceFiscale.*CessionarioCommittente/i, codice: '00306' },
  { re: /CodiceDestinatario/i, codice: '00311' }
];

function spiega(messaggio) {
  const m = String(messaggio || '');
  const cod = (m.match(/\b00\d{3}\b/) || [])[0];
  let voce = cod && CODICI[cod];
  if (!voce) { const p = PAROLE.find(x => x.re.test(m)); if (p) voce = CODICI[p.codice]; }
  if (!voce) {
    return { cliente: false, cosa: m ? 'lo SDI dice: «' + m.slice(0, 300) + '»' : 'lo SDI non ha detto il motivo',
             fare: 'Non è un dato del cliente: non rimandarla da solo. Scrivi a Claude il motivo qui sopra e la sistemiamo insieme.' };
  }
  return {
    cliente: !!voce.cliente, codice: cod || null, cosa: voce.cosa,
    fare: voce.fare || (voce.cliente
      ? 'Correggi il dato del cliente e rimandala: Contabilità del sito → Fatture ai clienti → sulla fattura rossa premi «Correggi e rimanda». Parte con lo stesso numero e la stessa data.'
      : 'Non è un dato del cliente: non rimandarla da solo. Scrivi a Claude il motivo e la sistemiamo insieme.')
  };
}
module.exports = { spiega, CODICI };
