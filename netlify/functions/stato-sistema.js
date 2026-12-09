// ============================================================
// CONTROLLO SALUTE DEL SITO — TrovaImpresa (agosto 2026)
//
// Perche' esiste: quando la chiave di Supabase smette di essere valida,
// niente si lamenta. Le email non partono, i pagamenti non attivano il
// Premium, il pannello admin non scrive — e sembra tutto normale.
// Questa funzione prova davvero le cose importanti e dice cosa non va.
//
// La chiama il pannello admin a ogni accesso e mostra un semaforo.
// ============================================================
const { createClient } = require('@supabase/supabase-js');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json'
};

function trova(nomi) {
  for (const n of nomi) {
    const v = (process.env[n] || '').trim();
    if (v) return { nome: n, valore: v };
  }
  return { nome: null, valore: '' };
}

// 31 ott 2026 — «la chiave e' sbagliata» solo se Supabase lo dice davvero.
// Tutto il resto (pagina 52x di Cloudflare, tempo scaduto, rete) vuol dire
// che il database non risponde, e cambiare le chiavi non serve a niente.
function eChiaveRifiutata(msg) {
  return /invalid api key|jwt|unauthori[sz]ed|invalid.*(key|token)|no api key|401/i.test(msg)
    && !/<html|<!doctype|error code 52\d|web server is down/i.test(msg);
}

// Toglie la pagina HTML che a volte arriva al posto del messaggio, e accorcia.
function pulisci(msg) {
  let t = String(msg || '');
  const codice = t.match(/error code (52\d)/i);
  if (/<html|<!doctype|<[a-z][^>]*>/i.test(t)) {
    t = codice ? ('Cloudflare errore ' + codice[1] + ': il server di Supabase non risponde.') : 'Il server di Supabase non risponde.';
  }
  if (/statement timeout/i.test(t)) t = 'Il database è troppo lento e annulla le richieste.';
  else if (/abort|timeout|timed out/i.test(t)) t = 'Nessuna risposta in 6 secondi.';
  return t.replace(/\s+/g, ' ').trim().slice(0, 160);
}

// Fetch con scadenza: se il database e' bloccato, meglio un avviso chiaro
// in 6 secondi che la funzione intera che scade senza dire niente.
const fetchConScadenza = (input, init = {}) =>
  fetch(input, Object.assign({}, init, { signal: AbortSignal.timeout(6000) }));

exports.handler = async function (event) {
  event = await require('./lib/admin-fondatore')(event); // 9 dic 2026: il fondatore entra col gettone del sito
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: corsHeaders, body: '' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers: corsHeaders, body: JSON.stringify({ error: 'Method Not Allowed' }) };

  const ADMIN_USER = (process.env.ADMIN_USER || '').trim();
  const ADMIN_PASS = process.env.ADMIN_PASS || '';

  let u, p;
  try { ({ u, p } = JSON.parse(event.body || '{}')); }
  catch { return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ error: 'Body JSON non valido.' }) }; }

  /* 27 set 2026: freno sui tentativi (netlify/functions/lib/admin-freno.js) */
  if (await require('./lib/admin-freno')(event, u === ADMIN_USER && p === ADMIN_PASS)) {
    return { statusCode: 429, headers: corsHeaders, body: JSON.stringify({ error: 'Troppi tentativi: riprova fra 15 minuti.' }) };
  }
  if (!ADMIN_USER || !ADMIN_PASS || u !== ADMIN_USER || p !== ADMIN_PASS) {
    return { statusCode: 401, headers: corsHeaders, body: JSON.stringify({ error: 'Credenziali admin non valide.' }) };
  }

  const controlli = [];
  const aggiungi = (nome, ok, dettaglio, cosaFare) =>
    controlli.push({ nome, ok, dettaglio: dettaglio || '', cosa_fare: cosaFare || '' });

  // ---- 1) La chiave di Supabase scrive e legge davvero? ----
  const url = trova(['SUPABASE_URL']);
  const key = trova(['SUPABASE_SERVICE_KEY', 'SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SERVICE_ROLE']);

  if (!url.valore || !key.valore) {
    aggiungi('Database', false,
      'Manca ' + (!url.valore ? 'SUPABASE_URL' : 'la chiave segreta') + ' fra le variabili di Netlify.',
      'Netlify → Site configuration → Environment variables.');
  } else {
    try {
      const sb = createClient(url.valore, key.valore, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: fetchConScadenza } });

      // Lettura semplice: se la chiave non e' valida, qui fallisce.
      const { error: e1 } = await sb.from('imprese').select('id').limit(1);
      if (e1) throw new Error(e1.message);

      // Prova del fuoco: questa vista e' negata a tutti tranne al service_role.
      // Se la leggiamo, la chiave e' davvero quella dei permessi pieni.
      let piena = true, notaPiena = '';
      const { error: e2 } = await sb.from('gest_accessi_riepilogo').select('user_id').limit(1);
      // Se il database e' lento o giu', non e' un problema di permessi.
      if (e2 && !/permission|denied|not allowed|42501/i.test(e2.message || '')) throw new Error(e2.message);
      if (e2) {
        piena = false;
        notaPiena = e2.message;
      }

      if (piena) {
        aggiungi('Database e permessi', true, 'La chiave funziona e ha i permessi pieni.');
      } else {
        aggiungi('Database e permessi', false,
          'Il database risponde, ma la chiave non ha i permessi pieni: ' + notaPiena,
          'Su Netlify SUPABASE_SERVICE_KEY deve contenere la chiave "secret" di Supabase, non quella pubblica.');
      }
    } catch (err) {
      // 31 ott 2026: il database si era bloccato (Disk IO finito) e qui si
      // diceva «Supabase rifiuta la chiave», con dentro la pagina HTML intera
      // di Cloudflare. Il consiglio era sbagliato: la chiave andava benissimo.
      // Adesso si distingue: chiave rifiutata OPPURE database che non risponde.
      const msg = String((err && err.message) || err || '');
      if (eChiaveRifiutata(msg)) {
        aggiungi('Database', false,
          'Supabase rifiuta la chiave: ' + pulisci(msg),
          'Copia la chiave secret da Supabase (Settings → API Keys → Secret keys) e rimettila su Netlify in SUPABASE_SERVICE_KEY e SUPABASE_SERVICE_ROLE. Poi Deploys → Trigger deploy → Clear cache and deploy site.');
      } else {
        aggiungi('Database', false,
          'Il database non risponde (bloccato o spento). Le chiavi non c\'entrano: non toccarle.' + (pulisci(msg) ? ' Dettaglio: ' + pulisci(msg) : ''),
          'Supabase → progetto trovaimpresa → Settings → General → Restart project. Aspetta 3 minuti e ricarica questa pagina. Se succede spesso, guarda in alto su Supabase se c\'è l\'avviso «Disk IO Budget».');
      }
    }
  }

  // ---- 2) Le email partono? ----
  const resend = (process.env.RESEND_API_KEY || '').trim();
  if (!resend) {
    aggiungi('Email', false,
      'Manca RESEND_API_KEY: nessuna email in partenza (benvenuto, notifiche preventivi, avvisi scadenze).',
      'Aggiungi la chiave su Netlify → Environment variables.');
  } else {
    try {
      const r = await fetch('https://api.resend.com/domains', { headers: { Authorization: 'Bearer ' + resend } });
      if (r.status === 401 || r.status === 403) {
        aggiungi('Email', false, 'La chiave delle email non e\' piu\' valida (errore ' + r.status + ').',
          'Rigenera la chiave su Resend e aggiornala su Netlify.');
      } else {
        aggiungi('Email', true, 'Il servizio email risponde.');
      }
    } catch (err) {
      aggiungi('Email', false, 'Non riesco a contattare il servizio email: ' + err.message, 'Riprova fra poco.');
    }
  }

  // ---- 3) I pagamenti? ----
  const stripe = (process.env.STRIPE_SECRET_KEY || '').trim();
  if (!stripe) {
    aggiungi('Pagamenti', false, 'Manca STRIPE_SECRET_KEY: nessun pagamento puo\' essere incassato.',
      'Aggiungi la chiave su Netlify → Environment variables.');
  } else {
    try {
      const r = await fetch('https://api.stripe.com/v1/balance', { headers: { Authorization: 'Bearer ' + stripe } });
      if (r.status === 401) {
        aggiungi('Pagamenti', false, 'Stripe non riconosce piu\' la chiave.',
          'Copia la chiave segreta da Stripe e aggiornala su Netlify.');
      } else {
        aggiungi('Pagamenti', true, 'Stripe risponde.');
      }
    } catch (err) {
      aggiungi('Pagamenti', false, 'Non riesco a contattare Stripe: ' + err.message, 'Riprova fra poco.');
    }
  }

  // ---- 4) Gli avvisi automatici sanno a chi scrivere? ----
  // Non e' un guasto: senza ADMIN_EMAIL i riepiloghi vanno all'indirizzo
  // predefinito, che va benissimo. Va segnato come a posto, non come rosso.
  const mailAvvisi = (process.env.ADMIN_EMAIL || '').trim();
  aggiungi('Avvisi a te', true,
    mailAvvisi ? ('Gli avvisi automatici arrivano a ' + mailAvvisi + '.')
               : 'Gli avvisi automatici arrivano a info@trovaimpresa.com.');

  // ---- 5) Nessuna chiave Supabase VECCHIA? (18 ott 2026) ----
  // Le chiavi vecchie (quelle che iniziano con «eyJ») smettono di funzionare
  // a fine 2026. Qui si guarda ogni variabile di Netlify che puo' contenere
  // una chiave Supabase e si dice di che tipo e': mai il valore.
  const NOMI_CHIAVI = ['SUPABASE_SERVICE_KEY', 'SUPABASE_SERVICE_ROLE', 'SUPABASE_SERVICE_ROLE_KEY',
    'SUPABASE_SECRET_KEY', 'SUPABASE_ANON_KEY', 'SUPABASE_KEY'];
  const vecchie = [], nuove = [];
  for (const n of NOMI_CHIAVI) {
    const v = (process.env[n] || '').trim();
    if (!v) continue;
    if (v.startsWith('eyJ')) vecchie.push(n);
    else nuove.push(n);
  }
  if (vecchie.length) {
    aggiungi('Chiavi Supabase', false,
      'Queste variabili hanno ancora la chiave VECCHIA, che smette di funzionare a fine 2026: ' + vecchie.join(', ') + '.',
      'Supabase → Settings → API Keys: copia la chiave «secret» (sb_secret_…) o, per SUPABASE_ANON_KEY, la «publishable» (sb_publishable_…). Incollala su Netlify al posto di quella vecchia, poi Deploys → Trigger deploy.');
  } else {
    aggiungi('Chiavi Supabase', true,
      'Tutte le chiavi sono quelle nuove (' + (nuove.join(', ') || 'nessuna variabile') + ').');
  }

  const problemi = controlli.filter(c => !c.ok);
  return {
    statusCode: 200, headers: corsHeaders,
    body: JSON.stringify({
      success: true,
      tutto_ok: problemi.length === 0,
      quanti_problemi: problemi.length,
      controlli
    })
  };
};
