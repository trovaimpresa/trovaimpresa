// =====================================================================
// 4 dic 2026 — LA CASSA DEL SITO WEB DELLE IMPRESE (Sito Star)
// ⚠️ 6 dic 2026 sera, decisione di Alex: il Sito Base NON si vende piu'.
//    Resta solo lo Star (la scala: scheda gratis -> Sito Star).
//
// La chiama il pulsante «Attiva il sito» del questionario nei pannelli
// (js/sito-web-pannello.js). Il questionario e' GIA' salvato in
// `siti_imprese`: qui si legge da li', non dal browser.
//
// ⚠️ CHI PAGA SI LEGGE DAL TOKEN, mai da un'email mandata dal browser
//    (stessa regola di portale-clienti.js e crea-checkout-crediti.js).
// ⚠️ I PREZZI STANNO QUI E IN js/sito-web-comune.js (SITO_PIANI): se
//    cambiano, vanno cambiati in TUTTI E DUE (il banco li confronta).
//    Non servono prezzi creati prima su Stripe: si mandano con
//    `price_data` (il connettore Stripe di Claude e' in sola lettura).
// ⚠️ 4 dic 2026 sera, decisione di Alex: NIENTE MESE GRATIS. Chi apre il
//    questionario vuole il sito: si paga da subito, carta sempre.
//    (Il webhook e il pannello sanno ancora leggere `prova_fino`: resta vuoto.)
// ⚠️ `metadata.prodotto` = 'sito-star' va sulla sessione E
//    sull'abbonamento: il webhook lo guarda PRIMA del ramo «premium»,
//    se no un sito pagato diventerebbe un gestionale premium.
// =====================================================================
const Stripe = require('stripe');
const { createClient } = require('@supabase/supabase-js');

const PIANI = {
  star: { nome: 'Sito Star', mese: 2900, anno: 29000 }
};

const rispondi = (codice, corpo) => ({
  statusCode: codice,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(corpo)
});

exports.handler = async (event) => {
  try {
    if (event.httpMethod !== 'POST') return rispondi(405, { error: 'Metodo non consentito' });

    const intestazione = event.headers.authorization || event.headers.Authorization || '';
    const token = intestazione.startsWith('Bearer ') ? intestazione.slice(7).trim() : '';
    if (!token) return rispondi(401, { error: 'Devi essere collegato.' });

    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
    const { data: chi, error: erroreChi } = await supabase.auth.getUser(token);
    const utente = chi && chi.user;
    if (erroreChi || !utente || !utente.id) return rispondi(401, { error: 'La sessione è scaduta. Rientra e riprova.' });

    const { data: sito } = await supabase.from('siti_imprese')
      .select('*').eq('user_id', utente.id).maybeSingle();
    if (!sito) return rispondi(400, { error: 'Prima rispondi alle domande del sito.' });
    if (sito.stato === 'attivo') return rispondi(400, { error: 'Il tuo sito è già acceso.' });

    const { data: impresa } = await supabase.from('imprese')
      .select('id, email, nome_attivita, nome, stripe_customer_id')
      .eq('id', sito.impresa_id).maybeSingle();
    if (!impresa) return rispondi(400, { error: 'Profilo non trovato.' });

    // 8 dic 2026 — SENZA DATI PER LA FATTURA NON SI PAGA (come la pubblicita').
    // Lucia: fattura elettronica a ogni incasso. Il questionario li chiede
    // (js/dati-fattura-modulo.js), ma si guarda nel database, non nel browser.
    const { data: fatt } = await supabase.from('dati_fatturazione')
      .select('impresa_id').eq('impresa_id', impresa.id).maybeSingle();
    if (!fatt) return rispondi(400, { error: 'Mancano i dati per la fattura: scrivili qui sopra e riprova.' });

    const piano = PIANI[sito.piano];
    if (!piano) return rispondi(400, { error: 'Scegli il Sito Star nel questionario e riprova.' });
    const annuale = sito.periodo === 'anno';

    let corpo = {};
    try { corpo = JSON.parse(event.body || '{}'); } catch (e) { corpo = {}; }
    const ritorno = typeof corpo.ritorno === 'string' && corpo.ritorno.startsWith('https://trovaimpresa.com/')
      ? corpo.ritorno.split('?')[0].split('#')[0]
      : 'https://trovaimpresa.com/pannello-impresa.html';

    const email = impresa.email || utente.email;
    const indirizzo = sito.piano === 'star' && sito.dominio ? 'www.' + sito.dominio : sito.indirizzo + '.trovaimpresa.com';
    const meta = {
      prodotto: 'sito-' + sito.piano,
      sito_id: sito.id,
      impresa_id: String(impresa.id),
      user_id: utente.id,
      email: email || '',
      indirizzo
    };

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const dati = {
      mode: 'subscription',
      line_items: [{
        quantity: 1,
        price_data: {
          currency: 'eur',
          unit_amount: annuale ? piano.anno : piano.mese,
          recurring: { interval: annuale ? 'year' : 'month' },
          product_data: { name: piano.nome + ' — ' + indirizzo }
        }
      }],
      allow_promotion_codes: true,
      client_reference_id: utente.id,
      metadata: meta,
      subscription_data: { metadata: meta },
      success_url: ritorno + '?sito=ok#sito-web',
      cancel_url: ritorno + '?sito=annullato#sito-web'
    };
    if (impresa.stripe_customer_id) dati.customer = impresa.stripe_customer_id;
    else if (email) dati.customer_email = email;

    const session = await stripe.checkout.sessions.create(dati);
    return rispondi(200, { url: session.url });
  } catch (err) {
    console.error('[checkout sito]', err && err.message);
    return rispondi(500, { error: 'Il pagamento non si apre. Riprova tra un momento.' });
  }
};
