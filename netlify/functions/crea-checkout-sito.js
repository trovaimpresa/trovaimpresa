// =====================================================================
// 4 dic 2026 — LA CASSA DEL SITO WEB DELLE IMPRESE (TrovaImpresa Studio Web)
// ⚠️ 6 dic 2026 sera, decisione di Alex: il Sito Base NON si vende piu'.
//    Resta solo lo Studio Web (la scala: scheda gratis -> TrovaImpresa Studio Web).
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
  star: { nome: 'TrovaImpresa Studio Web', mese: 2900, anno: 29000 }
};

const rispondi = (codice, corpo) => ({
  statusCode: codice,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(corpo)
});

// 11 dic 2026: stessi controlli del questionario (js/dominio-intestatario.js) —
// FL Costruzioni: sede legale mancante e C.F. con lettere invertite, Aruba l'ha rifiutato.
const CF_D = { '0':1,'1':0,'2':5,'3':7,'4':9,'5':13,'6':15,'7':17,'8':19,'9':21,
  A:1,B:0,C:5,D:7,E:9,F:13,G:15,H:17,I:19,J:21,K:2,L:4,M:18,N:20,O:11,P:3,Q:6,R:8,S:12,T:14,U:16,V:10,W:22,X:25,Y:24,Z:23 };
const CF_FORMA = /^[A-Z]{6}[0-9LMNPQRSTUV]{2}[ABCDEHLMPRST][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]$/;
function cfControllo(cf) {
  let s = 0;
  for (let i = 0; i < 15; i++) { const ch = cf[i]; s += i % 2 === 0 ? CF_D[ch] : (/[0-9]/.test(ch) ? +ch : ch.charCodeAt(0) - 65); }
  return String.fromCharCode(65 + (s % 26));
}
function pivaGiusta(p) {
  p = String(p || '');
  if (!/^[0-9]{11}$/.test(p)) return false;
  let s = 0;
  for (let i = 0; i < 11; i++) { let c = +p[i]; if (i % 2 === 1) { c *= 2; if (c > 9) c -= 9; } s += c; }
  return s % 10 === 0;
}
const lettere = t => String(t || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Z]/g, '');
function tre(t, nome) {
  const l = lettere(t), c = l.replace(/[AEIOU]/g, ''), v = l.replace(/[^AEIOU]/g, '');
  if (nome && c.length > 3) return c[0] + c[2] + c[3];
  return (c + v + 'XXX').slice(0, 3);
}
function cfPersonaGiusto(cf, nome, cognome) {
  cf = String(cf || '');
  return CF_FORMA.test(cf) && cfControllo(cf) === cf[15] && cf.slice(0, 6) === tre(cognome, false) + tre(nome, true);
}
function cfDittaGiusto(cf) {
  cf = String(cf || '');
  return /^[0-9]{11}$/.test(cf) ? pivaGiusta(cf) : (CF_FORMA.test(cf) && cfControllo(cf) === cf[15]);
}
function sulDominio(e, dom) {
  dom = String(dom || '').toLowerCase().replace(/^www\./, '');
  const parte = String(e || '').toLowerCase().split('@')[1] || '';
  return !!dom && (parte === dom || parte.endsWith('.' + dom));
}

// i dati che Aruba vuole: '' = tutto a posto, se no cosa manca
function domManca(d, dominio) {
  if (!d || typeof d !== 'object') return 'tutti';
  const r = d.rapp || {}, t = d.ditta || {};
  const pieno = (v, n) => typeof v === 'string' && v.trim().length >= (n || 2);
  const mailOk = e => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e || '');
  const m = [];
  if (!['societa', 'ditta', 'libero', 'privato'].includes(d.tipo)) m.push('tipo');
  if (d.tipo !== 'privato') {
    if (!pieno(t.ragione)) m.push('ragione sociale');
    if (d.tipo === 'societa' && !pieno(t.forma)) m.push('tipologia società');
    if (!pivaGiusta(t.piva)) m.push('partita IVA');
    if (!cfDittaGiusto(t.cf)) m.push('codice fiscale della ditta');
    if (!pieno(t.indirizzo, 3) || !/^[0-9]{5}$/.test(t.cap || '') || !pieno(t.comune) || !/^[A-Z]{2}$/.test(t.provincia || '')) m.push('sede legale');
  }
  if (!mailOk(d.email)) m.push('email');
  else if (sulDominio(d.email, dominio)) m.push('email (non può finire con @' + String(dominio).replace(/^www\./, '') + ')');
  if (!/^\+393[0-9]{8,9}$/.test(d.cellulare || '')) m.push('cellulare');
  if (!pieno(r.nome) || !pieno(r.cognome)) m.push('nome e cognome');
  else if (!cfPersonaGiusto(r.cf, r.nome, r.cognome)) m.push('codice fiscale (non va d\'accordo con nome e cognome)');
  if (d.tipo === 'societa' || d.tipo === 'privato') {
    if (!pieno(r.indirizzo, 3) || !/^[0-9]{5}$/.test(r.cap || '') || !pieno(r.comune) || !/^[A-Z]{2}$/.test(r.provincia || '')) m.push('residenza');
  }
  if (d.tipo === 'societa' && (!mailOk(r.email) || sulDominio(r.email, dominio) || !pieno(r.telefono, 6))) m.push('email e telefono del legale rappresentante');
  return m.join(', ');
}

exports._domManca = domManca; // per il banco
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

    // 10 dic 2026 — SENZA I DATI PER IL DOMINIO .it NON SI PAGA LO STAR.
    // Aruba li vuole per registrare il dominio (js/dominio-intestatario.js).
    if (sito.piano === 'star') {
      const manca = domManca(sito.intestatario_dominio, sito.dominio);
      if (manca) return rispondi(400, { error: 'Mancano i dati per il dominio (' + manca + '): scrivili nel riquadro «Intestatario del dominio .it» e riprova.' });
    }

    const piano = PIANI[sito.piano];
    if (!piano) return rispondi(400, { error: 'Scegli TrovaImpresa Studio Web nel questionario e riprova.' });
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
