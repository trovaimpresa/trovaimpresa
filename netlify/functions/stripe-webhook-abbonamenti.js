// =====================================================================
// STRIPE — ABBONAMENTI (Gestionale, add-on) e RICARICHE DI CREDITI AI
//
// 14 agosto 2026 (notte) — aggiunta la RIGA DELL'INCASSO, e basta.
//
// Prima questo file faceva una cosa sola: metteva una spunta sul profilo
// (`premium_pagato = true`, oppure `gestionale_attivo = true`). Funziona,
// ma di quel pagamento non restava scritto NIENTE: non l'importo, non la
// data, non il numero della transazione. Non era un dato che spariva
// quando la persona si cancellava — non veniva proprio mai scritto.
//
// Adesso ogni incasso lascia una riga in `public.pagamenti`, con la
// funzione `registra_pagamento` (sta in sql/pagamenti.sql: la regola sta
// in un posto solo, e vale anche per la pubblicita').
//
// ⚠️ LA REGOLA CHE NON SI TOCCA
// Se la riga non si riesce a scrivere, L'ATTIVAZIONE SI FA LO STESSO.
// Uno ha pagato: deve avere quello che ha pagato, punto. Non gli si nega
// l'abbonamento perche' noi non siamo riusciti a prendere nota. E' la stessa
// regola di elimina-account.js, vista dall'altra parte: la persona viene
// prima della statistica.
//
// ⚠️ E NON SI RISPONDE MAI «ERRORE» PER COLPA DELLA RIGA.
// Se a Stripe si risponde con un errore, Stripe RIMANDA lo stesso avviso.
// Rimandarlo perche' non siamo riusciti a scrivere una riga di appunti
// vuol dire rifare l'attivazione a ripetizione per niente.
//
// ---------------------------------------------------------------------
// 16 agosto 2026 — LE RICARICHE DI CREDITI AI (Blocco 0)
//
// Qui sopra c'e' scritto «non si risponde mai errore». Per i crediti vale
// il contrario, ed e' voluto: se i crediti NON sono arrivati, a Stripe si
// risponde errore APPOSTA, cosi' riprova. Sono due cose diverse:
//   - la riga contabile e' un appunto nostro. Se manca, pazienza.
//   - i crediti sono la merce. Se non arrivano, uno ha pagato per niente.
//
// ⚠️ E il doppio avviso? Stripe rimanda lo stesso evento piu' volte, e
//    adesso lo fara' di sicuro, perche' gli stiamo chiedendo di riprovare.
//    A tenere il conto e' il database: `add_credits_pack` accredita una
//    volta sola per numero di transazione, e la seconda volta risponde
//    'already_processed'. Qui quella risposta vale come «tutto a posto».
// =====================================================================
const Stripe = require('stripe');
const { createClient } = require('@supabase/supabase-js');
const FATTURA = require('./lib/fattura-pubblicita');   /* 8 dic 2026: fattura elettronica a ogni incasso */

// ---------------------------------------------------------------------
// prende nota dell'incasso. NON LANCIA MAI: qualunque cosa vada storta
// qui dentro, chi ha pagato deve andare avanti lo stesso.
// ---------------------------------------------------------------------
// =====================================================================
// L'ALLARME AD ALESSIO                              5 settembre 2026
// =====================================================================
// ⛔ Prima queste tre `update` non leggevano la risposta. Se una falliva,
// il cliente aveva PAGATO e il gestionale (o l'abbonamento) non gli si
// accendeva — e non lo sapeva nessuno: ne' lui, ne' Alessio. Il log di
// Netlify lo si guarda dopo, e «dopo» qui vuol dire un cliente che ha
// pagato e aspetta.
//
// Adesso succedono due cose insieme:
//   1. si risponde ERRORE a Stripe, che riprova da solo per ~3 giorni
//      (e' il meccanismo `tuttoBene` che questo file gia' usava per i
//      crediti: una regola sola, in un posto solo)
//   2. parte questa mail, subito
// Se una delle riprove va a buon fine, le mail smettono da sole.
//
// ⚠️ Non lancia MAI un'eccezione: un allarme che rompe il webhook e'
// peggio del guasto che segnala.
// =====================================================================
// ⚠️ scritta IDENTICA a quella delle altre 21 email, a capo compresi: il
// banco `banco-logo-email.js` calcola l'impronta del tag <img> e pretende
// una sola impronta in tutte. Riscrivendola "a modo mio", tutta su una
// riga, il banco e' diventato subito rosso — ed e' il suo mestiere.
const LOGO_EMAIL = `<div style="text-align:center;padding:16px 0 20px">
  <a href="https://trovaimpresa.com" style="text-decoration:none">
    <img src="https://trovaimpresa.com/img/logo-email.png" width="220" alt="TrovaImpresa"
         style="width:220px;max-width:70%;height:auto;border:0;display:block;margin:0 auto">
  </a>
</div>`;

async function avvisaAlessio(oggetto, righe, cosaFare, sottotitolo, buono) {
  sottotitolo = sottotitolo || 'Il pagamento &egrave; arrivato. Quello che doveva succedere dopo, no.';
  // 10 dic 2026: buono = una bella notizia (sito pagato): riquadro verde, niente riga «Stripe riprova»
  try {
    const chiave = (process.env.RESEND_API_KEY || '').trim();
    if (!chiave) { console.error('[ALLARME] RESEND_API_KEY manca: mail non partita —', oggetto); return; }

    const elenco = Object.keys(righe || {})
      .map(function (k) {
        return '<tr><td style="padding:6px 12px 6px 0;color:#6b7a8d;font-size:14px;white-space:nowrap">' + k
             + '</td><td style="padding:6px 0;font-size:14px;color:#12233a"><b>'
             + String(righe[k] == null ? '—' : righe[k]).replace(/&/g,'&amp;').replace(/</g,'&lt;')
             + '</b></td></tr>';
      }).join('');

    const html = '<div style="font-family:sans-serif;max-width:560px;margin:0 auto;color:#333">'
      + LOGO_EMAIL
      + '<div style="background:' + (buono ? '#e7f6ec;border:1px solid #b9e2c6' : '#fdecec;border:1px solid #f5c6c6') + ';border-radius:12px;padding:18px 20px">'
      + '<div style="font-size:18px;font-weight:800;color:' + (buono ? '#1e7a3c' : '#c0392b') + ';margin:0 0 6px">' + oggetto + '</div>'
      + '<div style="font-size:14px;color:' + (buono ? '#24543a' : '#7a3b34') + '">' + sottotitolo + '</div>'
      + '</div>'
      + '<table style="margin:18px 0;border-collapse:collapse">' + elenco + '</table>'
      + '<div style="background:#fff8ec;border:1px solid #f0d9b0;border-radius:10px;padding:14px 16px;font-size:14px;line-height:1.6;color:#6b5330">'
      + '<b>Cosa fare</b><br>' + cosaFare + '</div>'
      + (buono ? '' : '<p style="font-size:13px;color:#7a8798;line-height:1.6;margin-top:18px">'
      + 'Stripe riprova da solo per circa 3 giorni. Se una riprova riesce, questa mail smette di arrivare.'
      + '</p>') + '</div>';

    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + chiave, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'TrovaImpresa <info@trovaimpresa.com>',
        to: ['info@trovaimpresa.com'],
        subject: oggetto
      , html })
    });
    if (!r.ok) console.error('[ALLARME] mail non partita, stato ' + r.status + ' —', oggetto);
  } catch (e) {
    console.error('[ALLARME] mail non partita:', e && e.message, '—', oggetto);
  }
}

// ---------------------------------------------------------------------
// 8 dic 2026 — LA FATTURA ELETTRONICA DI OGNI INCASSO (come la pubblicita').
// Lucia: fattura a ogni pagamento, anche al privato. Si mette in coda in
// `fatture_pubblicita` (stessa coda, stessi conti, stesso gestionale di
// Alex, reparto «TrovaImpresa»: la vede nella Contabilita' del sito) e si
// sveglia chi la fa (lib/fattura-pubblicita.js). Senza dati per la
// fattura resta «attesa_dati» e all'impresa parte il link per scriverli.
// ⛔ Mai due fatture per lo stesso incasso: il riferimento e' unico.
// ⛔ Se qualcosa va storto qui NON si risponde errore a Stripe: ci pensa
//    il giro di ogni ora, e Alex riceve l'avviso.
// ---------------------------------------------------------------------
const VOCI_FATTURA = {
  'crediti-ai':    'Pacchetto crediti AI del gestionale TrovaImpresa',
  'messaggi-chat': 'Pacchetto messaggi della Chat con AI del gestionale TrovaImpresa',
  'invii-sdi':     'Pacchetto invii di fatture elettroniche (SDI) del gestionale TrovaImpresa',
  'gestionale':    'Abbonamento al gestionale TrovaImpresa',
  'premium':       'Abbonamento Premium a TrovaImpresa',
  'premium-ai':    'Abbonamento Premium AI al gestionale TrovaImpresa'
};
async function fatturaIncasso(supabase, dati) {
  try {
    if (!dati || !(dati.centesimi > 0) || !dati.riferimento) return;
    /* i rinnovi della PUBBLICITA' arrivano anche qui (invoice.paid): la loro
       fattura la fa stripe-webhook-pubblicita.js, con lo spazio giusto */
    if (dati.annuncio_id) return;
    let impresa = null;
    const campi = 'id, email, user_id';
    if (dati.impresa_id) ({ data: impresa } = await supabase.from('imprese').select(campi).eq('id', dati.impresa_id).maybeSingle());
    if (!impresa && dati.user_id) ({ data: impresa } = await supabase.from('imprese').select(campi).eq('user_id', dati.user_id).limit(1).maybeSingle());
    if (!impresa && dati.email) ({ data: impresa } = await supabase.from('imprese').select(campi).ilike('email', dati.email).limit(1).maybeSingle());
    let voce = VOCI_FATTURA[dati.prodotto] || 'Servizio TrovaImpresa';
    if (dati.prodotto === 'sito-star' || dati.prodotto === 'sito-base') {
      let sito = null;
      if (impresa) ({ data: sito } = await supabase.from('siti_imprese').select('dominio, indirizzo, periodo').eq('impresa_id', impresa.id).maybeSingle());
      const dove = sito ? (sito.dominio ? 'www.' + sito.dominio : 'trovaimpresa.com/sito/' + sito.indirizzo) : '';
      voce = 'Sito web «' + (dati.prodotto === 'sito-base' ? 'Sito Base' : 'TrovaImpresa Studio Web') + '» realizzato e gestito da TrovaImpresa'
        + (dove ? ' (' + dove + ')' : '')
        + (sito && sito.periodo === 'anno' ? ' - abbonamento annuale' : ' - abbonamento mensile');
    }
    if (dati.crediti > 0 && VOCI_FATTURA[dati.prodotto] && dati.prodotto !== 'gestionale' && !/^premium/.test(dati.prodotto)) {
      voce += ' (' + dati.crediti + ')';
    }
    const id = await FATTURA.segnaIncasso({
      riferimento: dati.riferimento, centesimi: dati.centesimi, quando: dati.quando || null,
      impresaId: impresa ? impresa.id : null, descrizione: voce
    });
    if (!id) {
      await avvisaAlessio('Incasso SENZA fattura in coda', {
        'Cosa': dati.prodotto, 'Quanto': (dati.centesimi / 100).toFixed(2) + ' EUR',
        'Chi': dati.email || '-', 'Riferimento Stripe': dati.riferimento
      }, 'La fattura di questo incasso non si è messa in coda. Falla a mano dalla Contabilità del sito (Fatture ai clienti → Fattura a mano).');
      return;
    }
    if (!impresa) {
      await avvisaAlessio('Incasso: non so di quale impresa è', {
        'Cosa': dati.prodotto, 'Quanto': (dati.centesimi / 100).toFixed(2) + ' EUR',
        'Chi': dati.email || '-', 'Riferimento Stripe': dati.riferimento
      }, 'La fattura è in coda ma ferma: scrivi tu i dati del cliente dalla Contabilità del sito (Fatture ai clienti).');
    }
    await FATTURA.sveglia(id);
  } catch (e) {
    console.error('[fattura] incasso ' + (dati && dati.riferimento) + ':', e && e.message);
  }
}

async function segnaIncasso(supabase, dati) {
  if (dati && dati.centesimi > 0) await fatturaIncasso(supabase, dati);
  try {
    if (!dati || dati.centesimi == null || !dati.riferimento) {
      console.warn('[pagamenti] niente da segnare:', JSON.stringify(dati || {}));
      return;
    }
    const { data, error } = await supabase.rpc('registra_pagamento', {
      p_prodotto:    dati.prodotto,
      p_centesimi:   dati.centesimi,
      p_riferimento: dati.riferimento,
      p_email:       dati.email || null,
      p_impresa_id:  dati.impresa_id || null,
      p_valuta:      dati.valuta || 'eur',
      p_tipo_evento: dati.tipo_evento || null,
      p_quando:      dati.quando || null
    });
    if (error) {
      // il caso piu' probabile: sql/pagamenti.sql non e' ancora stato
      // lanciato. Si scrive nel log e si tira dritto.
      console.error('[pagamenti] NON segnato:', error.message);
    } else if (data && data.ok === false) {
      console.log('[pagamenti] gia segnato (' + data.reason + '):', dati.riferimento);
    } else {
      console.log('[pagamenti] segnato:', dati.prodotto, dati.centesimi, dati.riferimento);
    }
  } catch (e) {
    console.error('[pagamenti] eccezione:', e.message);
  }
}

// ---------------------------------------------------------------------
// LA RICARICA DEI CREDITI AI
//
// Restituisce true  = a Stripe si puo' rispondere «ok».
//              false = i crediti NON sono arrivati: Stripe deve riprovare.
//
// ⚠️ Il numero di crediti si legge dai metadata scritti dal SERVER in
//    crea-checkout-crediti.js. Dal browser non arriva niente.
// ⚠️ Il riferimento del pagamento e' l'id della sessione: e' lo stesso
//    anche quando Stripe rimanda l'avviso, ed e' quello che impedisce il
//    doppio accredito.
// ---------------------------------------------------------------------
// ⚠️ 14 SETTEMBRE 2026 — LA STESSA FUNZIONE SERVE DUE CASSE.
//    `prodotto: 'crediti-ai'`    -> add_credits_pack -> credits_extra (assistenza)
//    `prodotto: 'messaggi-chat'` -> add_chat_pack    -> chat_extra    (chat)
//    Il numero arriva sempre da `meta.crediti`, scritto dal server in
//    crea-checkout-crediti.js: cambia solo dove lo si mette.
async function accreditaCrediti(supabase, s, ev) {
  const meta    = s.metadata || {};
  const email   = meta.email || s.customer_email || null;
  const userId  = meta.user_id || s.client_reference_id || null;
  const crediti = parseInt(meta.crediti, 10);
  const perChat = (meta.prodotto === 'messaggi-chat');
  const perSdi  = (meta.prodotto === 'invii-sdi');
  const etich   = perSdi ? '[sdi]' : perChat ? '[messaggi]' : '[crediti]';
  const parola  = perSdi ? 'invii SDI' : perChat ? 'messaggi' : 'crediti';

  // ⚠️ IL CASO CHE NON DEVE ACCREDITARE NIENTE.
  // Con la carta `payment_status` e' 'paid' subito. Con i pagamenti che
  // ci mettono giorni (bonifico, addebito) l'avviso arriva prima con
  // 'unpaid': se accreditassimo qui, uno avrebbe i crediti senza aver
  // pagato. Quando poi paga davvero arriva
  // `checkout.session.async_payment_succeeded`, e li' si accredita.
  if (s.payment_status !== 'paid') {
    console.log(etich + ' avviso ricevuto ma non pagato (' + s.payment_status + '):', s.id);
    return true;   // non e' un errore: non c'e' niente da fare
  }

  // l'incasso si segna comunque, anche se poi l'accredito va storto
  await segnaIncasso(supabase, {
    prodotto: perSdi ? 'invii-sdi' : perChat ? 'messaggi-chat' : 'crediti-ai', centesimi: s.amount_total, riferimento: s.id,
    email, valuta: s.currency, tipo_evento: ev.type, user_id: userId, crediti,
    quando: ev.created ? new Date(ev.created * 1000).toISOString() : null
  });

  if (!userId || !(crediti > 0)) {
    // dato mancante: riprovare non servirebbe a niente, il dato non
    // arrivera' mai. Si risponde ok e si urla nel log.
    console.error(etich + ' AVVISO SENZA DESTINATARIO — sessione ' + s.id +
                  ' user_id=' + userId + ' quanti=' + meta.crediti +
                  ' — questa persona ha pagato e NON ha ricevuto i ' + parola + '.');
    return true;
  }

  const { data, error } = perSdi
    ? await supabase.rpc('sdi_accredita_pacchetto', {
        p_user_id:           userId,
        p_invii:             crediti,
        p_amount_eur:        (s.amount_total || 0) / 100,
        p_payment_reference: s.id
      })
    : perChat
    ? await supabase.rpc('add_chat_pack', {
        p_user_id:           userId,
        p_messaggi:          crediti,
        p_amount_eur:        (s.amount_total || 0) / 100,
        p_payment_provider:  'stripe',
        p_payment_reference: s.id
      })
    : await supabase.rpc('add_credits_pack', {
        p_user_id:           userId,
        p_credits:           crediti,
        p_amount_eur:        (s.amount_total || 0) / 100,
        p_payment_provider:  'stripe',
        p_payment_reference: s.id
      });

  if (error) {
    console.error(etich + ' accredito fallito, faccio riprovare Stripe:', error.message);
    return false;
  }
  if (data && data.ok === false) {
    if (data.reason === 'already_processed') {
      // e' il caso normale del doppio avviso: ci sono gia'.
      console.log(etich + ' gia accreditati:', s.id);
      return true;
    }
    console.error(etich + ' accredito rifiutato (' + data.reason + '), faccio riprovare Stripe:', s.id);
    return false;
  }

  console.log(etich + ' accreditati ' + crediti + ' ' + parola + ' a ' + userId + ' (' + s.id + ')');
  return true;
}

// ---------------------------------------------------------------------
// 4 dic 2026 — IL SITO WEB DELLE IMPRESE (prodotto 'sito-base' | 'sito-star')
// 6 dic 2026 sera: il Base non si vende piu'; il ramo 'sito-base' resta per sicurezza (decisione di Alex).
//
// Pagato (o partita la prova gratis del Base) -> il sito si ACCENDE:
// `siti_imprese.stato = 'attivo'`. Lo trova per `sito_id` dei metadata
// (scritti dal server in crea-checkout-sito.js, mai dal browser).
// ⚠️ Nella prova gratis `payment_status` e' 'no_payment_required' e
//    l'importo e' 0: il sito si accende lo stesso, l'incasso no.
// ⚠️ Se il database non risponde: errore a Stripe (riprova) + mail ad Alessio.
// ---------------------------------------------------------------------
// 10 dic 2026 — i dati per registrare il .it su Aruba, nell'ordine del modulo di Aruba.
// Arrivano da siti_imprese.intestatario_dominio (questionario) + dati_fatturazione.
// 11 dic 2026: la ditta (ragione sociale, tipologia, P.IVA, C.F., SEDE LEGALE) sta in d.ditta;
// per chi l'ha scritta prima si ripiega sui Dati per la fattura.
const TIPO_ARUBA = { societa: 'Azienda / ente / associazione', ditta: 'Ditta individuale', libero: 'Libero professionista', privato: 'Persona fisica' };
function datiAruba(d, f) {
  if (!d) return { 'Dati per Aruba': 'MANCANO: chiedili all\'impresa (riquadro «Intestatario del dominio .it» nel pannello)' };
  const r = d.rapp || {}, o = {};
  o['— DATI PER ARUBA —'] = '';
  o['Tipo intestatario'] = TIPO_ARUBA[d.tipo] || d.tipo;
  if (d.tipo !== 'privato') {
    const t = d.ditta || {}, ff = f || {}, x = (a, b) => a || b || 'MANCA';
    o['Ragione sociale'] = x(t.ragione, ff.denominazione);
    if (d.tipo === 'societa') o['Tipologia società'] = x(t.forma);
    o['Sede legale: provincia'] = x(t.provincia, ff.provincia);
    o['Sede legale: comune'] = x(t.comune, ff.comune);
    o['Sede legale: CAP'] = x(t.cap, ff.cap);
    o['Sede legale: indirizzo'] = x(t.indirizzo, ff.indirizzo);
    o['Partita IVA'] = x(t.piva, ff.partita_iva);
    o['Codice fiscale ditta'] = x(t.cf, ff.codice_fiscale);
  }
  o['Email'] = d.email;
  o['Cellulare'] = d.cellulare;
  const chi = d.tipo === 'societa' ? 'Legale rappr.' : (d.tipo === 'privato' ? 'Intestatario' : 'Titolare');
  o[chi + ': nome'] = r.nome;
  o[chi + ': cognome'] = r.cognome;
  o[chi + ': codice fiscale'] = r.cf;
  if (d.tipo === 'societa' || d.tipo === 'privato') {
    o[chi + ': residenza provincia'] = r.provincia;
    o[chi + ': residenza comune'] = r.comune;
    o[chi + ': residenza CAP'] = r.cap;
    o[chi + ': residenza indirizzo'] = r.indirizzo;
  }
  if (d.tipo === 'societa') {
    o[chi + ': email'] = r.email;
    o[chi + ': telefono'] = r.telefono;
  }
  return o;
}

async function attivaSito(supabase, stripe, s, ev) {
  const meta = s.metadata || {};
  const pagato = s.payment_status === 'paid' || s.payment_status === 'no_payment_required';
  if (!pagato) {
    console.log('[sito] avviso ricevuto ma non pagato (' + s.payment_status + '):', s.id);
    return true;
  }
  if (!meta.sito_id) {
    console.error('[sito] AVVISO SENZA sito_id — sessione ' + s.id);
    await avvisaAlessio('Sito pagato ma non so quale', {
      'Chi': meta.email || s.customer_email, 'Riferimento Stripe': s.id
    }, 'Apri Supabase &rarr; tabella <b>siti_imprese</b>, trova il sito di questa email e metti <b>stato = attivo</b>.');
    return true;
  }
  let provaFino = null;
  const abb = typeof s.subscription === 'string' ? s.subscription : (s.subscription && s.subscription.id) || null;
  if (abb) {
    try {
      const sub = await stripe.subscriptions.retrieve(abb);
      if (sub && sub.trial_end) provaFino = new Date(sub.trial_end * 1000).toISOString();
    } catch (e) { console.warn('[sito] abbonamento non letto:', e && e.message); }
  }
  const campi = {
    stato: 'attivo', sospeso_il: null, attivato_il: new Date().toISOString(),
    stripe_abbonamento: abb, prova_fino: provaFino
  };
  if (provaFino) campi.prova_usata = true;
  if (typeof s.customer === 'string' && s.customer) campi.stripe_customer = s.customer;
  const up = await supabase.from('siti_imprese').update(campi).eq('id', meta.sito_id).select('id, piano, dominio, indirizzo');
  if (up.error || !up.data || !up.data.length) {
    const err = (up.error && up.error.message) || 'nessuna riga aggiornata';
    console.error('[PAGATO MA NON ACCESO] sito ' + meta.sito_id + ':', err);
    await avvisaAlessio('Sito pagato ma NON acceso', {
      'Chi': meta.email, 'Sito': meta.indirizzo, 'Riferimento Stripe': s.id, 'Errore del database': err
    }, 'Apri Supabase &rarr; tabella <b>siti_imprese</b>, riga con id <b>' + meta.sito_id + '</b>: metti <b>stato = attivo</b>.');
    return false;
  }
  // il «cliente» Stripe serve al portale (carta e disdetta): se l'impresa non ce l'ha, glielo scriviamo
  if (typeof s.customer === 'string' && s.customer && meta.impresa_id) {
    await supabase.from('imprese').update({ stripe_customer_id: s.customer })
      .eq('id', meta.impresa_id).is('stripe_customer_id', null);
  }
  if (s.amount_total > 0) {
    await segnaIncasso(supabase, {
      prodotto: meta.prodotto, centesimi: s.amount_total, riferimento: s.id,
      email: meta.email, impresa_id: meta.impresa_id ? Number(meta.impresa_id) : null,
      valuta: s.currency, tipo_evento: ev.type,
      quando: ev.created ? new Date(ev.created * 1000).toISOString() : null
    });
  }
  // il lavoro che (per ora) resta a mano ad Alessio: il nome del sito su Netlify e, per lo Studio Web, il dominio
  const riga = up.data[0];
  // 10 dic 2026: per lo Studio Web, nella mail tutti i dati che Aruba vuole, pronti da copiare
  let aruba = {};
  if (riga.piano === 'star') {
    try {
      const [dom, fatt] = await Promise.all([
        supabase.from('siti_imprese').select('intestatario_dominio').eq('id', meta.sito_id).maybeSingle(),
        meta.impresa_id ? supabase.from('dati_fatturazione').select('*').eq('impresa_id', Number(meta.impresa_id)).maybeSingle() : Promise.resolve({ data: null })
      ]);
      aruba = datiAruba(dom.data && dom.data.intestatario_dominio, fatt.data);
    } catch (e) { aruba = { 'Dati per Aruba': 'non letti (' + (e && e.message) + '): guardali nel pannello admin, Siti web' }; }
  }
  // 10 dic 2026: UNA sola email «ha pagato» (prima ne arrivavano 2: questa e quella degli avvisi).
  // Dentro anche impresa, città, telefono e quanto ha pagato.
  let imp = null;
  if (meta.impresa_id) {
    try {
      const r = await supabase.from('imprese').select('nome_attivita, nome, citta, telefono')
        .eq('id', Number(meta.impresa_id)).maybeSingle();
      imp = r.data || null;
    } catch (e) { imp = null; }
  }
  await avvisaAlessio('Qualcuno ha pagato il sito web! ' + (riga.dominio || meta.indirizzo || riga.indirizzo), Object.assign({
    'Impresa': imp ? (imp.nome_attivita || imp.nome || '—') : '—',
    'Città': imp ? (imp.citta || '—') : '—',
    'Telefono': imp ? (imp.telefono || '—') : '—',
    'Email': meta.email, 'Piano': meta.prodotto,
    'Pagato': s.amount_total > 0 ? (s.amount_total / 100).toFixed(2).replace('.', ',') + ' €' : '—',
    'Prova gratis fino al': provaFino ? provaFino.slice(0, 10) : 'no',
    'Indirizzo': meta.indirizzo, 'Dominio': riga.dominio || '—'
  }, aruba), riga.piano === 'star'
    ? 'Compra il dominio <b>' + riga.dominio + '</b> (Aruba) e aggiungi <b>www.' + riga.dominio + '</b> su Netlify &rarr; Domain management. Finch&eacute; non c\'&egrave;, il sito si apre da <b>trovaimpresa.com/sito/' + riga.indirizzo + '</b>.'
    : 'Su Netlify &rarr; Domain management aggiungi <b>' + riga.indirizzo + '.trovaimpresa.com</b>. Intanto il sito si apre gi&agrave; da <b>trovaimpresa.com/sito/' + riga.indirizzo + '</b>.',
    'Il sito &egrave; acceso. Ora tocca a te il dominio.', true);
  return true;
}

// spegne (pausa) il sito: disdetta, prova finita senza carta, rimborso
async function sospendiSito(supabase, meta, abbId) {
  let q = supabase.from('siti_imprese').update({ stato: 'sospeso', sospeso_il: new Date().toISOString() });
  if (meta && meta.sito_id) q = q.eq('id', meta.sito_id);
  else if (abbId) q = q.eq('stripe_abbonamento', abbId);
  else return 'NIENTE: non so quale sito';
  const r = await q.select('id');
  if (r.error) return 'NON RIUSCITO: ' + r.error.message;
  return r.data && r.data.length ? 'sito messo in pausa' : 'NIENTE: sito non trovato';
}

exports.handler = async (event) => {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
  let ev;
  try {
    ev = stripe.webhooks.constructEvent(event.body, event.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET_ABBONAMENTI);
  } catch (e) {
    return { statusCode: 400, body: 'Webhook error' };
  }

  // se resta false, a Stripe si risponde errore e lui riprova
  let tuttoBene = true;
  let motivoErrore = 'crediti non accreditati';

  if (ev.type === 'checkout.session.completed' ||
      ev.type === 'checkout.session.async_payment_succeeded') {
    const s = ev.data.object;
    const email = s.metadata && s.metadata.email;
    const prodotto = s.metadata && s.metadata.prodotto;

    // ⚠️ QUESTO CONTROLLO VA PER PRIMO.
    // Una ricarica di crediti porta con se' l'email, e senza questa riga
    // finirebbe nel ramo qui sotto: 19 euro di crediti diventerebbero un
    // abbonamento regalato.
    if (prodotto === 'sito-base' || prodotto === 'sito-star') {
      // ⚠️ 4 dic 2026: il sito va PRIMA del ramo «premium» (porta l'email)
      if (!(await attivaSito(supabase, stripe, s, ev))) { tuttoBene = false; motivoErrore = 'sito non acceso'; }

    } else if (prodotto === 'crediti-ai' || prodotto === 'messaggi-chat' || prodotto === 'invii-sdi') {
      tuttoBene = await accreditaCrediti(supabase, s, ev);

    } else if (email && prodotto === 'gestionale') {
      // Add-on Gestionale attivato: NON tocca il piano pagato.
      const campiGest = { gestionale_attivo: true, gestionale_scadenza: null };
      if (typeof s.customer === 'string' && s.customer) campiGest.stripe_customer_id = s.customer;
      const upGest = await supabase.from('imprese').update(campiGest).eq('email', email);
      if (upGest.error) {
        tuttoBene = false;
        motivoErrore = 'gestionale non acceso';
        console.error('[PAGATO MA NON ACCESO] gestionale, ' + email + ':', upGest.error.message);
        await avvisaAlessio('Pagamento ricevuto, gestionale NON acceso', {
          'Chi': email, 'Cosa aveva comprato': 'Add-on Gestionale',
          'Quanto': (s.amount_total / 100).toFixed(2) + ' ' + String(s.currency || 'eur').toUpperCase(),
          'Riferimento Stripe': s.id, 'Errore del database': upGest.error.message
        }, 'Apri Supabase &rarr; tabella <b>imprese</b>, cerca questa email e metti a mano '
         + '<b>gestionale_attivo = true</b> e <b>gestionale_scadenza = vuoto</b>. '
         + 'Poi avvisa il cliente che &egrave; tutto a posto.');
      }
      await segnaIncasso(supabase, {
        prodotto: 'gestionale', centesimi: s.amount_total, riferimento: s.id,
        email, valuta: s.currency, tipo_evento: ev.type,
        quando: ev.created ? new Date(ev.created * 1000).toISOString() : null
      });
    } else if (email) {
      // Pagamento ricevuto: abbonamento pagato, senza scadenza (azzero l'eventuale scadenza del regalo)
      //
      // 29 agosto 2026 — I DUE PIANI.
      // `prodotto` arriva dal checkout. 'premium-ai' e' il piano da 39/349:
      // l'unica cosa in piu' e' la chat con l'AI, che si accende con
      // `chat_pro` — la stessa colonna che guardano il cancello del
      // gestionale e la funzione `chat_stato` su Supabase.
      // ⚠️ Chi compra il Gestionale liscio NON viene toccato su chat_pro: se
      //    ce l'aveva acceso, non glielo spegniamo dentro un pagamento.
      const conAI = (prodotto === 'premium-ai');
      const campi = { piano: 'premium', premium_scadenza: null, premium_pagato: true };
      if (conAI) { campi.chat_pro = true; campi.chat_pro_scadenza = null; }
      // ⚠️ il «cliente» di Stripe si prende NOTA QUI, che e' l'unico
      // momento in cui ce l'abbiamo in mano. Serve al portale clienti
      // (cambio piano e disdetta): senza, lo si dovrebbe cercare per
      // email ogni volta, e due account con la stessa email sono un
      // guaio che si paga in soldi.
      if (typeof s.customer === 'string' && s.customer) campi.stripe_customer_id = s.customer;
      const upPrem = await supabase.from('imprese').update(campi).eq('email', email);
      if (upPrem.error) {
        tuttoBene = false;
        motivoErrore = 'premium non acceso';
        console.error('[PAGATO MA NON ACCESO] ' + (conAI ? 'premium-ai' : 'premium') + ', ' + email + ':', upPrem.error.message);
        await avvisaAlessio('Pagamento ricevuto, abbonamento NON acceso', {
          'Chi': email, 'Cosa aveva comprato': conAI ? 'Gestionale AI' : 'Gestionale',
          'Quanto': (s.amount_total / 100).toFixed(2) + ' ' + String(s.currency || 'eur').toUpperCase(),
          'Riferimento Stripe': s.id, 'Errore del database': upPrem.error.message
        }, 'Apri Supabase &rarr; tabella <b>imprese</b>, cerca questa email e metti a mano '
         + '<b>piano = premium</b>, <b>premium_pagato = true</b>, <b>premium_scadenza = vuoto</b>'
         + (conAI ? ' e <b>chat_pro = true</b>' : '') + '. Poi avvisa il cliente.');
      }
      await segnaIncasso(supabase, {
        prodotto: conAI ? 'premium-ai' : 'premium', centesimi: s.amount_total, riferimento: s.id,
        email, valuta: s.currency, tipo_evento: ev.type,
        quando: ev.created ? new Date(ev.created * 1000).toISOString() : null
      });

      // Email di conferma dell'attivazione (best-effort, non blocca il webhook)
      try {
        const { data: row } = await supabase.from('imprese').select('nome, tipo').eq('email', email).single();
        await fetch('https://trovaimpresa.com/.netlify/functions/invia-email-benvenuto', {
          method: 'POST',
          /* 27 set 2026: la chiave interna dice «sono il server, non un estraneo» */
          headers: { 'Content-Type': 'application/json', 'x-chiave-interna': process.env.SUPABASE_SERVICE_KEY || '' },
          body: JSON.stringify({ nome: row && row.nome, email, tipo: row && row.tipo, premium: true })
        });
      } catch (e) {
        console.warn('Email premium fallita:', e);
      }
    }
  }

  // Pagamento lento che poi non e' andato a buon fine: non si accredita
  // niente. Sta qui solo per lasciarne traccia nel log.
  if (ev.type === 'checkout.session.async_payment_failed') {
    const s = ev.data.object;
    const pr = s.metadata && s.metadata.prodotto;
    if (pr === 'crediti-ai' || pr === 'messaggi-chat' || pr === 'invii-sdi') {
      console.log('[' + pr + '] pagamento non riuscito, nessun accredito:', s.id);
    }
  }

  // -------------------------------------------------------------------
  // I RINNOVI
  //
  // ⚠️ Un abbonamento che si rinnova NON rifa' `checkout.session.completed`:
  // quello succede solo la prima volta. L'anno dopo Stripe manda
  // `invoice.paid`, e basta. Senza questo pezzo si registrerebbe il primo
  // pagamento e nessuno di quelli dopo — che e' il modo piu' facile di
  // avere una contabilita' che sembra a posto e non lo e'.
  //
  // ⚠️ PERCHE' FUNZIONI, l'avviso «invoice.paid» va acceso anche dalla
  // parte di Stripe (Dashboard > Developers > Webhooks > l'endpoint degli
  // abbonamenti > Select events). Se non lo si accende, questo codice non
  // fa danni: semplicemente non arriva mai niente.
  //
  // ⚠️ Le ricariche di crediti non passano di qui: sono pagamenti singoli,
  // non abbonamenti, e non generano nessuna fattura ricorrente.
  // -------------------------------------------------------------------
  if (ev.type === 'invoice.paid' || ev.type === 'invoice.payment_succeeded') {
    const inv = ev.data.object;
    const meta = (inv.subscription_details && inv.subscription_details.metadata)
      || (inv.parent && inv.parent.subscription_details && inv.parent.subscription_details.metadata) || {};   /* 27 nov 2026: API nuove di Stripe */
    // ⚠️ la PRIMA fattura di un abbonamento arriva insieme al checkout: si
    // salta, se no lo stesso incasso finisce dentro due volte con due
    // numeri diversi (la sessione e la fattura) e l'«unique» non se ne
    // accorge, perche' per lui sono due pagamenti diversi.
    const primaFattura = inv.billing_reason === 'subscription_create';
    const email = (inv.metadata && inv.metadata.email) || meta.email || inv.customer_email || null;
    const prodotto = (inv.metadata && inv.metadata.prodotto) || meta.prodotto || null;
    if (!primaFattura && inv.amount_paid != null && inv.amount_paid > 0) {
      await segnaIncasso(supabase, {
        prodotto: (prodotto === 'gestionale' || prodotto === 'premium-ai' || prodotto === 'sito-base' || prodotto === 'sito-star') ? prodotto : 'premium',
        centesimi: inv.amount_paid, riferimento: inv.id,
        email, valuta: inv.currency, tipo_evento: ev.type,
        annuncio_id: meta.annuncio_id || (inv.metadata && inv.metadata.annuncio_id) || null,
        impresa_id: meta.impresa_id ? Number(meta.impresa_id) : null, user_id: meta.user_id || null,
        quando: ev.created ? new Date(ev.created * 1000).toISOString() : null
      });
    }
  }

  // -------------------------------------------------------------------
  // IL RIMBORSO
  //
  // ⛔ 5 settembre 2026 — IL BUCO CHE C'ERA QUI: non c'era niente.
  // Il webhook ascoltava 5 avvisi e nessuno riguardava i rimborsi. La
  // parola «refund» nel sito non compariva. Risultato: si ridavano i
  // soldi, il cliente si teneva quello che aveva comprato, e il registro
  // incassi continuava a contare quell'incasso. Lo si e' scoperto da un
  // rimborso di prova di Alessio del 16 agosto: 19,00 euro segnati e 150
  // crediti ancora sul suo account, tre settimane dopo.
  //
  // ⚠️ IL RIMBORSO DA SOLO NON DICE NIENTE. L'avviso `charge.refunded`
  // porta l'addebito, non la spesa: niente email, niente prodotto,
  // niente crediti. Quei dati stanno nella SESSIONE di pagamento, e la
  // sessione si ritrova da Stripe partendo dal `payment_intent`.
  //
  // ⚠️ RIMBORSO PARZIALE: non si toglie NIENTE in automatico. Uno che si
  // fa ridare meta' non e' uno che rinuncia: decide Alessio, e intanto
  // gli arriva la mail.
  // -------------------------------------------------------------------
  if (ev.type === 'charge.refunded') {
    const ch = ev.data.object;
    const pi = typeof ch.payment_intent === 'string'
      ? ch.payment_intent
      : (ch.payment_intent && ch.payment_intent.id) || null;
    const parziale = (ch.amount_refunded || 0) < (ch.amount || 0);

    let ses = null;
    if (pi) {
      try {
        const elenco = await stripe.checkout.sessions.list({ payment_intent: pi, limit: 1 });
        ses = (elenco && elenco.data && elenco.data[0]) || null;
      } catch (e) {
        console.error('[rimborso] sessione di partenza non ritrovata:', e && e.message);
      }
    }
    const meta     = (ses && ses.metadata) || {};
    const email    = meta.email || (ch.billing_details && ch.billing_details.email) || ch.receipt_email || null;
    const prodotto = meta.prodotto || null;
    const quando   = ev.created ? new Date(ev.created * 1000).toISOString() : null;

    // 1) I CONTI. Il rimborso si SEGNA, in negativo. La riga del
    //    pagamento NON si cancella: la storia deve restare leggibile.
    await segnaIncasso(supabase, {
      prodotto: prodotto || 'sconosciuto',
      centesimi: -(ch.amount_refunded || 0),
      riferimento: 'rimborso-' + ch.id,
      email, valuta: ch.currency, tipo_evento: ev.type, quando
    });

    // 2) SI TOGLIE QUELLO CHE ERA STATO DATO
    let tolto = 'niente';
    if (parziale) {
      tolto = 'niente: il rimborso e\' parziale (' + ((ch.amount_refunded || 0) / 100).toFixed(2)
            + ' su ' + ((ch.amount || 0) / 100).toFixed(2) + ')';

    } else if (prodotto === 'crediti-ai') {
      const crediti = parseInt(meta.crediti, 10);
      const uid = meta.user_id || (ses && ses.client_reference_id) || null;
      if (!uid || !(crediti > 0)) {
        tolto = 'NIENTE: non so a chi togliere i crediti';
        console.error('[rimborso] crediti senza destinatario, charge ' + ch.id);
      } else {
        const { data: esito, error: errCr } = await supabase.rpc('togli_crediti_rimborso', {
          p_user_id: uid, p_credits: crediti,
          p_amount_eur: (ch.amount_refunded || 0) / 100,
          p_riferimento: 'rimborso-' + ch.id
        });
        if (errCr) {
          tuttoBene = false; motivoErrore = 'crediti non tolti';
          tolto = 'NON RIUSCITO: ' + errCr.message;
          console.error('[rimborso] crediti NON tolti:', errCr.message);
        } else if (esito && esito.ok === false) {
          tolto = esito.reason === 'already_processed'
            ? 'gia\' fatto con un avviso precedente'
            : 'NON RIUSCITO: ' + esito.reason;
          if (esito.reason !== 'already_processed') { tuttoBene = false; motivoErrore = 'crediti non tolti'; }
        } else {
          tolto = 'tolti ' + (esito && esito.tolti) + ' crediti su ' + crediti;
          if (esito && esito.non_recuperati > 0) {
            tolto += ' — ' + esito.non_recuperati + ' erano gia\' stati spesi e restano spesi';
          }
        }
      }

    } else if (prodotto === 'invii-sdi') {
      // ⚠️ 8 ott 2026 — un pacchetto di invii rimborsato NON deve toccare il
      // piano della persona (senza questo ramo finiva nel «premium» e la
      // rimetteva al piano free). Gli invii possono essere gia' partiti
      // verso lo SDI e non si richiamano: decide Alessio, a mano.
      tolto = 'NIENTE: pacchetto invii SDI rimborsato, tolgo gli invii a mano su Supabase (tabella sdi_crediti) se servono';

    } else if (prodotto === 'sito-base' || prodotto === 'sito-star') {
      // 4 dic 2026: un sito rimborsato va in pausa; il piano dell'impresa non si tocca
      tolto = await sospendiSito(supabase, meta, null);
      if (/^NON RIUSCITO/.test(tolto)) { tuttoBene = false; motivoErrore = 'sito non sospeso dopo il rimborso'; }

    } else if (prodotto === 'gestionale' && email) {
      const up = await supabase.from('imprese')
        .update({ gestionale_attivo: false }).eq('email', email);
      if (up.error) {
        tuttoBene = false; motivoErrore = 'gestionale non spento dopo il rimborso';
        tolto = 'NON RIUSCITO: ' + up.error.message;
      } else tolto = 'gestionale spento';

    } else if (!ses) {
      // ⛔ 5 set — IL DIFETTO CHE HA TROVATO IL BANCO.
      // Se la sessione di partenza non si ritrova, `prodotto` e' vuoto ma
      // l'email arriva lo stesso dall'addebito. Cosi' com'era, il codice
      // finiva nel ramo qui sotto e rimetteva la persona al piano FREE
      // A INDOVINARE — anche se il rimborso era di 19 euro di crediti e
      // l'abbonamento l'aveva pagato a parte. Togliere per sbaglio quello
      // che uno ha pagato e' peggio del buco che stiamo tappando.
      tolto = 'NIENTE: non ho ritrovato il pagamento di partenza, non tolgo a indovinare';

    } else if (email) {
      // premium e premium-ai (e i vecchi senza `prodotto` nei metadata,
      // ma solo se la sessione l'ho ritrovata davvero)
      const up = await supabase.from('imprese').update({
        piano: 'free', premium_pagato: false, chat_pro: false, chat_pro_scadenza: null
      }).eq('email', email);
      if (up.error) {
        tuttoBene = false; motivoErrore = 'premium non spento dopo il rimborso';
        tolto = 'NON RIUSCITO: ' + up.error.message;
      } else tolto = 'tornato al piano free';

    } else {
      tolto = 'NIENTE: non so di chi fosse questo pagamento';
    }

    // 3) ALESSIO LO DEVE SAPERE SEMPRE. Un rimborso e' soldi che escono:
    //    non e' una cosa da leggere nel registro fra tre settimane.
    console.log('[rimborso] ' + ch.id + ' — ' + tolto);
    await avvisaAlessio('Rimborso: ' + ((ch.amount_refunded || 0) / 100).toFixed(2) + ' '
      + String(ch.currency || 'eur').toUpperCase(), {
      'Chi': email || 'non si sa',
      'Cosa aveva comprato': prodotto || 'non si sa',
      'Rimborsato': ((ch.amount_refunded || 0) / 100).toFixed(2) + ' su '
                  + ((ch.amount || 0) / 100).toFixed(2),
      'Cosa ha fatto il sito': tolto,
      'Riferimento Stripe': ch.id
    }, parziale
      ? 'Il rimborso &egrave; <b>parziale</b>, quindi il sito non ha tolto niente apposta. '
      + 'Se vuoi togliergli quello che aveva comprato, fallo a mano su Supabase.'
      : 'Se sopra c\'&egrave; scritto NON RIUSCITO o NIENTE, tocca a te su Supabase. '
      + 'Se invece dice cosa ha tolto, non devi fare nulla: &egrave; gi&agrave; a posto.',
      'Soldi usciti. Qui sotto c\'&egrave; scritto che cosa ha fatto il sito da solo.');
  }

  // -------------------------------------------------------------------
  // LA DISDETTA
  //
  // ⛔ 29 agosto 2026 — IL BUCO CHE C'ERA QUI.
  // Prima questo pezzo spegneva SOLO l'add-on gestionale. Chi disdiceva
  // restava abbonato per sempre: Stripe smetteva di incassare e il
  // sito continuava a dargli tutto. Adesso torna free davvero.
  //
  // ⚠️ Stripe manda questo avviso alla FINE del periodo gia' pagato, non
  //    nel momento in cui la persona clicca «disdici»: fino a quel giorno
  //    ha pagato, e fino a quel giorno tiene quello che ha pagato.
  // ⚠️ Gli abbonamenti nati prima del 29 agosto non hanno `prodotto` nei
  //    metadata: se manca, si considera il Gestionale.
  // -------------------------------------------------------------------
  if (ev.type === 'customer.subscription.deleted') {
    const sub = ev.data.object;
    const email = sub.metadata && sub.metadata.email;
    const prodotto = (sub.metadata && sub.metadata.prodotto) || 'premium';

    if (prodotto === 'sito-base' || prodotto === 'sito-star') {
      // ⚠️ 4 dic 2026: PRIMA di tutto. Senza questo ramo la disdetta del sito
      // finiva nell'ultimo «else» e rimetteva l'impresa al piano free.
      // Arriva anche quando la prova gratis finisce senza carta.
      const esito = await sospendiSito(supabase, sub.metadata || {}, sub.id);
      console.log('[disdetta] sito: ' + esito);
      if (/^NON RIUSCITO/.test(esito)) { tuttoBene = false; motivoErrore = 'sito non sospeso'; }
    } else if (!email) {
      console.error('[disdetta] abbonamento disdetto SENZA email nei metadata:', sub.id);
    } else if (prodotto === 'gestionale') {
      // ⚠️ qui il verso e' l'opposto: se fallisce, uno che ha disdetto
      // continua ad avere il gestionale gratis. Non lo vede nessuno
      // guardando lo schermo, si vede solo sul conto a fine anno.
      const upDis = await supabase.from('imprese').update({ gestionale_attivo: false }).eq('email', email);
      if (upDis.error) {
        tuttoBene = false;
        motivoErrore = 'gestionale non spento';
        console.error('[disdetta] gestionale NON spento per ' + email + ':', upDis.error.message);
      } else {
        console.log('[disdetta] gestionale spento:', email);
      }
    } else {
      // Gestionale e Gestionale AI: si torna al piano free e si spegne la chat AI.
      const { error } = await supabase.from('imprese').update({
        piano:             'free',
        premium_pagato:    false,
        chat_pro:          false,
        chat_pro_scadenza: null,
        disdetto_piano_il: new Date().toISOString()
      }).eq('email', email);
      if (error) console.error('[disdetta] NON riuscita per ' + email + ':', error.message);
      else console.log('[disdetta] ' + prodotto + ' chiuso, tornato free:', email);
    }
  }

  if (!tuttoBene) {
    // ⚠️ APPOSTA. Stripe riprova per circa tre giorni, e ogni volta
    // `add_credits_pack` fa un tentativo pulito. Se non ce la fa nemmeno
    // dopo, Stripe ti manda un'email: e' il modo giusto di accorgersene.
    return { statusCode: 500, body: motivoErrore };
  }
  return { statusCode: 200, body: 'ok' };
};
