// =====================================================================
// ELIMINA OPERAIO — il capo cancella l'ACCOUNT di un suo operaio
// (30 nov 2026, richiesta di Alex: «l'operaio si puo' cancellare dalla
// app ma non puo' farlo il capo, se non lavora piu' per lui»)
//
// Come elimina-account.js la cancellazione vera e' auth.admin.deleteUser:
// su gest_membri.membro_id c'e' la cascata, e le ORE, le FOTO e i LAVORI
// del capo restano (stanno sotto l'id del capo, non dell'operaio).
//
// ⛔ LE PROTEZIONI (l'operaio e' una persona vera, non un dato del capo):
//  1. chi chiama deve essere il CAPO di quella riga di gest_membri
//     (impresa_id = id di chi chiama). Mai un id preso dal browser.
//  2. la persona deve avere un account (membro_id pieno), e non essere
//     il capo stesso.
//  3. se quell'account e' ANCHE una ditta (ha una riga in `imprese`) o
//     lavora anche per un ALTRO capo (altra riga in gest_membri),
//     l'account NON si cancella: si toglie solo l'accesso a QUESTO capo
//     (stato = 'revocato'). Cancellarlo farebbe sparire il lavoro di altri.
//  4. `solo_controllo`: dice cosa succederebbe, senza toccare niente.
// =====================================================================
const { createClient } = require('@supabase/supabase-js');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json'
};
function rispondi(codice, corpo) {
  return { statusCode: codice, headers: corsHeaders, body: JSON.stringify(corpo) };
}

exports.handler = async function (event) {
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: corsHeaders, body: '' };
  if (event.httpMethod !== 'POST') return rispondi(405, { error: 'Method Not Allowed' });

  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    console.error('[elimina-operaio] env vars mancanti');
    return rispondi(500, { error: 'Configurazione server mancante.' });
  }

  let access_token, operatore_id, solo_controllo;
  try {
    ({ access_token, operatore_id, solo_controllo } = JSON.parse(event.body || '{}'));
  } catch {
    return rispondi(400, { error: 'Body JSON non valido.' });
  }
  if (!access_token) return rispondi(401, { error: 'Token mancante.' });
  if (!operatore_id || typeof operatore_id !== 'string') return rispondi(400, { error: 'Persona mancante.' });

  const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

  try {
    // 1) chi chiama: il capo
    const { data: { user }, error: userErr } = await admin.auth.getUser(access_token);
    if (userErr || !user) return rispondi(401, { error: 'Token non valido o scaduto.' });

    // 2) la riga d'accesso di QUESTO capo con QUELLA persona
    const { data: righe, error: rErr } = await admin
      .from('gest_membri')
      .select('id,membro_id,stato')
      .eq('impresa_id', user.id)
      .eq('operatore_id', operatore_id);
    if (rErr) {
      console.error('[elimina-operaio] lettura gest_membri:', rErr.message);
      return rispondi(500, { error: 'Non riesco a controllare la squadra. Riprova.' });
    }
    const conAccount = (righe || []).filter(function (r) { return r.membro_id; });
    if (!conAccount.length) {
      return rispondi(404, { error: 'nessun_account',
        messaggio: 'Questa persona non ha un account: non c’e’ niente da cancellare.' });
    }
    const membroId = conAccount[0].membro_id;
    if (membroId === user.id) {
      return rispondi(400, { error: 'sei_tu', messaggio: 'Non puoi cancellare il tuo account da qui.' });
    }

    // 3) l'account e' solo di questo operaio?
    const { data: sueDitte, error: iErr } = await admin
      .from('imprese').select('id').eq('user_id', membroId).limit(1);
    const { data: altriCapi, error: aErr } = await admin
      .from('gest_membri').select('id').eq('membro_id', membroId).neq('impresa_id', user.id).limit(1);
    if (iErr || aErr) {
      console.error('[elimina-operaio] controllo altri legami:', (iErr || aErr).message);
      // se non so, NON cancello: meglio un fermo che un account di altri perso
      return rispondi(503, { error: 'controllo_non_riuscito',
        messaggio: 'Non riesco a controllare l’account in questo momento. Riprova fra poco.' });
    }
    const condiviso = !!((sueDitte && sueDitte.length) || (altriCapi && altriCapi.length));

    if (solo_controllo === true) {
      return rispondi(200, { ok: true, controllo: true, account_condiviso: condiviso });
    }

    // 4a) account condiviso: si toglie solo l'accesso a questo capo
    if (condiviso) {
      const { error: revErr } = await admin.from('gest_membri')
        .update({ stato: 'revocato' })
        .eq('impresa_id', user.id).eq('operatore_id', operatore_id);
      if (revErr) {
        console.error('[elimina-operaio] revoca fallita:', revErr.message);
        return rispondi(500, { error: 'Errore: ' + revErr.message });
      }
      console.log('[elimina-operaio] account condiviso, solo accesso tolto:', membroId, 'capo', user.id);
      return rispondi(200, { success: true, account_eliminato: false, accesso_tolto: true });
    }

    // 4b) account solo suo: si cancella (cascata su gest_membri.membro_id)
    const { error: delErr } = await admin.auth.admin.deleteUser(membroId);
    if (delErr) {
      console.error('[elimina-operaio] deleteUser fallito:', delErr.message);
      return rispondi(500, { error: 'Errore eliminazione account: ' + delErr.message });
    }
    console.log('[elimina-operaio] account operaio eliminato:', membroId, 'capo', user.id);
    return rispondi(200, { success: true, account_eliminato: true });
  } catch (err) {
    console.error('[elimina-operaio] eccezione:', err.message);
    return rispondi(500, { error: err.message });
  }
};
