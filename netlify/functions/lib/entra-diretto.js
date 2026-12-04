/* 4 dic 2026 — IL PULSANTE «ENTRA NEL TUO PANNELLO» (senza password)
   Crea il codice personale da mettere nel pulsante delle email di richiamo.
   - Il codice e' 32 byte a caso (impossibile da indovinare).
   - Nel database va solo la sua impronta sha256 (sql/2026-12-04-entra-diretto.sql).
   - Vale una volta sola e scade dopo GIORNI_VALIDO giorni.
   - Un codice nuovo spegne quelli vecchi non usati della stessa persona.
   Chi lo usa: richiamo-pannello.js (manda) e entra-diretto.js (controlla). */
const crypto = require('crypto');

const GIORNI_VALIDO = 7;
const PAGINA = 'https://trovaimpresa.com/entra-pannello.html';

function impronta(codice) {
  return crypto.createHash('sha256').update(String(codice || '')).digest('hex');
}

// sb = client Supabase con service_role
async function nuovoLinkEntra(sb, persona, giro) {
  const codice = crypto.randomBytes(32).toString('base64url');
  const ora = new Date();
  // spegne i codici vecchi non usati (resta valido solo l'ultimo mandato)
  await sb.from('accessi_diretti').update({ scade_il: ora.toISOString() })
    .eq('user_id', persona.user_id).is('usato_il', null).gt('scade_il', ora.toISOString());
  const { error } = await sb.from('accessi_diretti').insert({
    user_id: persona.user_id,
    email: persona.email,
    impronta: impronta(codice),
    giro: giro,
    scade_il: new Date(ora.getTime() + GIORNI_VALIDO * 86400000).toISOString()
  });
  if (error) throw new Error('accessi_diretti: ' + error.message);
  return PAGINA + '?t=' + codice;
}

module.exports = { nuovoLinkEntra, impronta, GIORNI_VALIDO, PAGINA };
