// =====================================================================
// FATTURA A MANO — 1 dicembre 2026 (gestionale-sito.html, «Fatture ai clienti»)
//
// Due cose, solo per il fondatore:
//   azione 'nuova' → una fattura nuova scritta da Alex (un incasso fuori da
//                    Stripe: bonifico, carta a mano). Entra nella STESSA coda
//                    delle fatture della pubblicita' (fatture_pubblicita) con
//                    dati_cliente e descrizione: stesso numero, stessi conti
//                    (il bollo sta dentro quello che ha pagato il cliente),
//                    stesso invio allo SDI, stessa email col PDF.
//   azione 'dati'  → una riga della coda ferma su «aspetta i dati»: Alex scrive
//                    lui i dati del cliente e la fattura riparte.
//   azione 'correggi' (8 dic 2026) → fattura SCARTATA dallo SDI: Alex corregge
//                    i dati del cliente e la fattura si rimanda con lo stesso
//                    numero e la stessa data (entro 5 giorni dallo scarto).
//                    Il lavoro vero: lib/fattura-pubblicita.js correggi().
// ⛔ Non si calcola niente qui: i conti li fa lib/fattura-pubblicita.js (conti()).
// ⛔ Il numero lo da' il database (crea_fattura_pubblicita).
// Chiamata: Authorization: Bearer <gettone> · JSON
// =====================================================================
const crypto = require('crypto');
const { createClient } = require('@supabase/supabase-js');
const FP = require('./lib/fattura-pubblicita');
const { pivaGiusta, cfGiusto } = require('./lib/controlli-fiscali');

const FONDATORI = ['pintoalessio@icloud.com', 'info@trovaimpresa.com'];
const H = { 'Content-Type': 'application/json' };
const r = (c, b) => ({ statusCode: c, headers: H, body: JSON.stringify(b) });
const T = (v, n) => String(v == null ? '' : v).trim().slice(0, n || 200);
const pul = v => String(v || '').replace(/^IT(?=\d{11}$)/i, '').replace(/[^0-9A-Za-z]/g, '').toUpperCase();

/* i dati del cliente: controllati qui, come li controlla il modulo */
function datiCliente(c) {
  c = c || {};
  const tipo = c.tipo === 'privato' ? 'privato' : 'piva';
  const d = {
    tipo, denominazione: T(c.denominazione, 200), partita_iva: tipo === 'piva' ? pul(c.partita_iva) : '',
    codice_fiscale: pul(c.codice_fiscale), indirizzo: T(c.indirizzo, 120), cap: T(c.cap, 5),
    comune: T(c.comune, 80), provincia: T(c.provincia, 2).toUpperCase(),
    codice_sdi: pul(c.codice_sdi).slice(0, 7), pec: T(c.pec, 120), email: T(c.email, 120)
  };
  if (!d.denominazione) return { errore: 'Manca il nome del cliente.' };
  if (tipo === 'piva' && !/^\d{11}$/.test(d.partita_iva)) return { errore: 'La partita IVA deve avere 11 cifre.' };
  if (tipo === 'piva' && !pivaGiusta(d.partita_iva)) return { errore: 'La partita IVA non è giusta: c\'è una cifra sbagliata (controllala sulla visura o sulla fattura del cliente).' };
  if (tipo === 'privato' && !/^[A-Z0-9]{16}$/.test(d.codice_fiscale)) return { errore: 'Il codice fiscale deve avere 16 caratteri.' };
  /* 8 dic 2026: anche l'ultima lettera del codice fiscale (o la cifra di controllo, se e' di 11 cifre) */
  if (d.codice_fiscale && !cfGiusto(d.codice_fiscale)) return { errore: 'Il codice fiscale non è giusto: c\'è una lettera o una cifra sbagliata.' };
  if (!d.indirizzo || !/^\d{5}$/.test(d.cap) || !d.comune) return { errore: 'Manca l\'indirizzo completo (via, CAP, città).' };
  if (d.codice_sdi && d.codice_sdi.length !== 7) return { errore: 'Il codice destinatario ha 7 caratteri.' };
  if (d.email && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(d.email)) return { errore: 'L\'email del cliente non è giusta.' };
  if (d.pec && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(d.pec)) return { errore: 'La PEC del cliente non è giusta.' };
  return { d };
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return r(405, { error: 'Metodo non permesso.' });
  const URL_SB = T(process.env.SUPABASE_URL, 300);
  const KEY = T(process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE || process.env.SUPABASE_SERVICE_ROLE_KEY, 500);
  if (!URL_SB || !KEY) return r(500, { error: 'Configurazione mancante.' });
  const tok = T((event.headers.authorization || event.headers.Authorization || '').replace(/^Bearer\s+/i, ''), 4000);
  if (!tok) return r(401, { error: 'Accesso scaduto: ricarica la pagina.' });
  let q; try { q = JSON.parse(event.body || '{}'); } catch { return r(400, { error: 'Dati non validi.' }); }

  const db = createClient(URL_SB, KEY, { auth: { persistSession: false } });
  const { data: u, error: eu } = await db.auth.getUser(tok);
  if (eu || !u || !u.user) return r(401, { error: 'Accesso scaduto: ricarica la pagina.' });
  if (!FONDATORI.includes(T(u.user.email).toLowerCase())) return r(403, { error: 'Solo per il fondatore.' });

  const dc = datiCliente(q.cliente);
  if (dc.errore) return r(400, { error: dc.errore });

  if (q.azione === 'dati') {
    const { data: riga } = await db.from('fatture_pubblicita').select('id,stato,fattura_id').eq('id', T(q.coda_id, 60)).maybeSingle();
    if (!riga) return r(404, { error: 'Riga non trovata.' });
    if (riga.fattura_id) return r(400, { error: 'Questa fattura è già fatta.' });
    const { data: ok, error } = await db.from('fatture_pubblicita')
      .update({ dati_cliente: dc.d, stato: 'da_fare', errore: null, tentativi: 0 }).eq('id', riga.id).select('id');
    if (error || !ok || !ok.length) return r(500, { error: 'Non si è salvato. Riprova.' });
    await FP.sveglia(riga.id);
    return r(200, { ok: true, id: riga.id });
  }

  if (q.azione === 'correggi') {
    const { data: f } = await db.from('gest_fatture').select('*').eq('id', T(q.fattura_id, 60)).maybeSingle();
    if (!f) return r(404, { error: 'Fattura non trovata.' });
    const { data: riga } = await db.from('fatture_pubblicita').select('*').eq('fattura_id', f.id).maybeSingle();
    if (!riga) return r(400, { error: 'Questa fattura non è partita dalla Contabilità del sito: rimandala dal gestionale.' });
    const esito = await FP.correggi(db, riga, f, dc.d, 'da Alex', dc.d);
    if (!esito.ok) return r(400, { error: esito.motivo });
    return r(200, { ok: true, id: riga.id, numero: esito.numero });
  }

  if (q.azione === 'nuova') {
    const desc = T(q.descrizione, 1000);
    const cent = Math.round(+q.centesimi || 0);
    const pagato = T(q.pagato_il, 10);
    if (!desc) return r(400, { error: 'Scrivi cosa fatturi.' });
    if (!(cent > 0) || cent > 10000000) return r(400, { error: 'Scrivi quanto ha pagato il cliente.' });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(pagato) || pagato > new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date())) return r(400, { error: 'La data del pagamento non va bene.' });
    const modo = q.modo === 'carta' ? 'carta' : 'bonifico';
    const { data: riga, error } = await db.from('fatture_pubblicita').insert({
      riferimento: 'mano-' + crypto.randomUUID(), centesimi: cent, pagato_il: pagato + 'T12:00:00+01:00',
      periodo_da: pagato, dati_cliente: dc.d, descrizione: desc, modo
    }).select('id').single();
    if (error || !riga) return r(500, { error: 'Non si è salvata. Riprova.' });
    await FP.sveglia(riga.id);
    return r(200, { ok: true, id: riga.id });
  }
  return r(400, { error: 'Azione sconosciuta.' });
};
