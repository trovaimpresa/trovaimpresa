// =====================================================================
// NIENTE DATI PER LA FATTURA = NIENTE RINNOVO — 8 dicembre 2026
//
// Regola di Alex: chi non ha scritto i dati per la fattura non ha il
// servizio, ne' il rinnovo. Ogni abbonamento Stripe (pubblicita', sito,
// Premium...) che si rinnova entro GIORNI giorni, di un'impresa SENZA
// dati_fatturazione:
//   1. su Stripe: «annulla a fine periodo» (cancel_at_period_end) e il
//      segno metadata.stop_dati_fattura = '1' (cosi' si sa che l'abbiamo
//      fermato noi e non il cliente);
//   2. all'impresa: email + messaggio nel pannello col link per scrivere i dati
//      (dati-fattura.html?t=<token di dati_fattura_inviti>);
//   3. ad Alex: un'email con l'elenco.
// Se l'impresa poi scrive i dati (dal link o dal pannello) PRIMA della fine
// del periodo, il rinnovo riparte da solo: riattiva() toglie l'annullamento.
// Solo gli abbonamenti col NOSTRO segno: una disdetta del cliente o di Alex
// non si tocca mai.
//
// Si salta: rinnovo a 0 € (sconto 100%: niente fattura), l'impresa di Alex.
// Pubblicita': si allinea anche annunci_pubblicitari.rinnovo_auto, se no il
// promemoria dei 7 giorni direbbe «si rinnova» (controlla-scadenze-pubblicita).
// Chi la chiama: rinnovi-senza-dati.js (ogni ora) e dati-fattura.js (subito,
// appena l'impresa scrive i dati dal link).
// =====================================================================
const FP = require('./fattura-pubblicita');

const GIORNI = 8;                 /* prima del promemoria dei 7 giorni della pubblicita' */
const SEGNO = 'stop_dati_fattura';
const NOMI = {
  'sito-star': 'TrovaImpresa Studio Web', 'sito-base': 'Sito Base', 'premium': 'Premium',
  'premium-ai': 'Premium AI', 'gestionale': 'Gestionale'
};

function fineperiodo(sub) {
  const t = sub.current_period_end
    || (sub.items && sub.items.data && sub.items.data[0] && sub.items.data[0].current_period_end) || 0;
  return t ? t * 1000 : 0;
}
function giornoDi(ms) { return FP.giornoRoma(new Date(ms)); }

/* di quale impresa e' l'abbonamento (stesse strade dei due webhook) */
async function trovaImpresa(s, sub) {
  const m = sub.metadata || {};
  const campi = 'id,nome,nome_attivita,email,user_id';
  let imp = null;
  if (m.impresa_id) ({ data: imp } = await s.from('imprese').select(campi).eq('id', Number(m.impresa_id)).maybeSingle());
  let ann = null;
  if (m.annuncio_id) {
    ({ data: ann } = await s.from('annunci_pubblicitari').select('id,impresa_id,spazio_id,citta').eq('id', m.annuncio_id).maybeSingle());
    if (!imp && ann && ann.impresa_id) ({ data: imp } = await s.from('imprese').select(campi).eq('id', ann.impresa_id).maybeSingle());
  }
  if (!ann) ({ data: ann } = await s.from('annunci_pubblicitari').select('id,impresa_id,spazio_id,citta').eq('stripe_subscription_id', sub.id).maybeSingle());
  if (!imp && ann && ann.impresa_id) ({ data: imp } = await s.from('imprese').select(campi).eq('id', ann.impresa_id).maybeSingle());
  if (!imp && m.user_id) ({ data: imp } = await s.from('imprese').select(campi).eq('user_id', m.user_id).limit(1).maybeSingle());
  if (!imp && m.email) ({ data: imp } = await s.from('imprese').select(campi).ilike('email', String(m.email).trim().replace(/[%_\\]/g, '\\$&')).order('id').limit(1).maybeSingle());
  if (!imp && typeof sub.customer === 'string') ({ data: imp } = await s.from('imprese').select(campi).eq('stripe_customer_id', sub.customer).limit(1).maybeSingle());
  return { imp, ann };
}
function nomeServizio(sub, ann) {
  const m = sub.metadata || {};
  if (ann) return 'spazio pubblicitario «' + FP.nomeSpazio(ann.spazio_id) + '»' + (ann.citta ? ' a ' + ann.citta : '');
  return 'abbonamento «' + (NOMI[m.prodotto] || 'Premium') + '»';
}
/* quanto paghera' al rinnovo (con gli sconti): 0 = niente fattura */
async function prossimoImporto(stripe, sub) {
  try {
    if (stripe.invoices.retrieveUpcoming) { const u = await stripe.invoices.retrieveUpcoming({ subscription: sub.id }); return u.amount_due; }
    if (stripe.invoices.createPreview) { const u = await stripe.invoices.createPreview({ subscription: sub.id }); return u.amount_due; }
  } catch (e) { console.error('[rinnovi-dati] importo del rinnovo', sub.id, e.message); }
  const it = sub.items && sub.items.data && sub.items.data[0];
  return it && it.price ? (it.price.unit_amount || 0) * (it.quantity || 1) : null;
}

/* il link personale per scrivere i dati (uno per abbonamento e rinnovo) */
async function invito(s, imp, sub, fine, centesimi, servizio) {
  const riga = { impresa_id: imp.id, subscription_id: sub.id, rinnovo: giornoDi(fine), centesimi: centesimi == null ? null : centesimi, servizio };
  await s.from('dati_fattura_inviti').upsert(riga, { onConflict: 'subscription_id,rinnovo', ignoreDuplicates: true });
  const { data } = await s.from('dati_fattura_inviti').select('token').eq('subscription_id', sub.id).eq('rinnovo', riga.rinnovo).maybeSingle();
  return data ? 'https://trovaimpresa.com/dati-fattura.html?t=' + data.token : null;
}

function testoImpresa(nome, servizio, quando, importo, link) {
  return {
    righe: [
      'Gentile ' + (nome || 'cliente') + ',',
      'il tuo ' + servizio + ' si rinnova il ' + quando + (importo ? ' (' + importo + ')' : '') + '.',
      'A ogni pagamento ti facciamo la fattura elettronica, e per farla ci servono i tuoi dati: Partita IVA (o codice fiscale) e indirizzo. Non li abbiamo ancora.',
      'Senza i dati il rinnovo non parte: resta tutto attivo fino al ' + quando + ', poi si ferma, senza nessun addebito.',
      'Per tenerlo ti basta un minuto: scrivi i dati e il rinnovo riparte da solo.'
    ],
    link
  };
}
async function avvisaImpresa(s, imp, servizio, quando, importo, link) {
  const nome = String(imp.nome_attivita || imp.nome || '').trim();
  const t = testoImpresa(nome, servizio, quando, importo, link);
  let email = false, msg = false;
  if (imp.email && link) {
    const html = FP.LOGO
      + '<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.6;color:#0a2a4d;max-width:560px;margin:0 auto">'
      + t.righe.map(r => '<p>' + FP.esc(r) + '</p>').join('')
      + '<p style="text-align:center;margin:26px 0"><a href="' + link + '" style="background:#ff8800;color:#fff;text-decoration:none;font-weight:bold;font-size:18px;padding:15px 30px;border-radius:12px;display:inline-block">Scrivi i dati per la fattura</a></p>'
      + '<p>Per sicurezza trovi questo stesso messaggio anche nel tuo pannello di TrovaImpresa, alla voce «Messaggi».</p>'
      + '<p>Un cordiale saluto,<br>Il Team di TrovaImpresa.com</p></div>';
    email = (await FP.email(imp.email, 'Per rinnovare il tuo ' + servizio.replace(/«|»/g, '') + ' ci servono i dati per la fattura', html)).ok;
  }
  if (imp.user_id && link) {
    const testo = t.righe.join('\n\n') + '\n\nScrivili qui:\n' + link + '\n\nUn cordiale saluto,\nIl Team di TrovaImpresa.com';
    const { data, error } = await s.from('supporto_messaggi').insert({ user_id: imp.user_id, da_admin: true, messaggio: testo, letto: false, origine: 'sito' }).select('id');
    if (error) console.error('[rinnovi-dati] messaggio nel pannello:', error.message);
    msg = !!(data && data.length);
  }
  return { email, msg };
}

async function allineaAnnuncio(s, ann, rinnova) {
  if (!ann) return;
  const campi = rinnova ? { rinnovo_auto: true, disdetto_il: null } : { rinnovo_auto: false, disdetto_il: new Date().toISOString() };
  const { error } = await s.from('annunci_pubblicitari').update(campi).eq('id', ann.id);
  if (error) console.error('[rinnovi-dati] annuncio', ann.id, error.message);
}

/* ---------- riattiva gli abbonamenti fermati da noi, se ora i dati ci sono ---------- */
async function riattiva(stripe, s, sub, imp, ann) {
  await stripe.subscriptions.update(sub.id, { cancel_at_period_end: false, metadata: { [SEGNO]: '' } });
  await allineaAnnuncio(s, ann, true);
  return { abbonamento: sub.id, impresa: imp.id, nome: imp.nome_attivita || imp.nome, cosa: 'riattivato', servizio: nomeServizio(sub, ann), quando: FP.giornoIt(giornoDi(fineperiodo(sub))) };
}

/* chiamata da dati-fattura.js appena l'impresa scrive i dati dal link */
async function riattivaImpresa(stripe, s, impresaId) {
  const fatti = [];
  const { data: inv } = await s.from('dati_fattura_inviti').select('subscription_id').eq('impresa_id', impresaId);
  const ids = Array.from(new Set((inv || []).map(x => x.subscription_id)));
  for (const id of ids) {
    try {
      const sub = await stripe.subscriptions.retrieve(id);
      if (!sub || !['active', 'trialing'].includes(sub.status) || !sub.cancel_at_period_end || (sub.metadata || {})[SEGNO] !== '1') continue;
      const { imp, ann } = await trovaImpresa(s, sub);
      if (!imp || String(imp.id) !== String(impresaId)) continue;
      fatti.push(await riattiva(stripe, s, sub, imp, ann));
    } catch (e) { console.error('[rinnovi-dati] riattiva', id, e.message); }
  }
  return fatti;
}

/* ---------- IL GIRO ---------- */
async function giro(stripe, s, adesso) {
  const ora = adesso || Date.now();
  const fatti = [];
  const subs = [];
  for (const stato of ['active', 'trialing']) {
    let pagina = await stripe.subscriptions.list({ status: stato, limit: 100 });
    for (let giri = 0; giri < 30; giri++) {
      subs.push(...(pagina.data || []));
      if (!pagina.has_more || !pagina.data.length) break;
      pagina = await stripe.subscriptions.list({ status: stato, limit: 100, starting_after: pagina.data[pagina.data.length - 1].id });
    }
  }
  for (const sub of subs) {
    try {
      const m = sub.metadata || {};
      const fine = fineperiodo(sub);
      const nostro = m[SEGNO] === '1';
      if (sub.cancel_at_period_end && !nostro) continue;          /* disdetto dal cliente o da Alex: non si tocca */
      if (!sub.cancel_at_period_end && (!fine || fine - ora > GIORNI * 86400000 || fine < ora)) continue;
      const { imp, ann } = await trovaImpresa(s, sub);
      if (!imp) {
        if (sub.cancel_at_period_end) continue;
        if (m.ti_avviso_dati === String(fine)) continue;           /* Alex lo sa gia' */
        await stripe.subscriptions.update(sub.id, { metadata: { ti_avviso_dati: String(fine) } });
        fatti.push({ abbonamento: sub.id, cosa: 'senza_impresa', email: m.email || '', quando: FP.giornoIt(giornoDi(fine)) });
        continue;
      }
      if (String(imp.email || '').trim().toLowerCase() === FP.EMAIL_ALEX) continue;   /* l'impresa di Alex */
      const { data: d } = await s.from('dati_fatturazione').select('impresa_id').eq('impresa_id', imp.id).maybeSingle();
      if (sub.cancel_at_period_end) {                              /* fermato da noi: i dati sono arrivati? */
        if (d) fatti.push(await riattiva(stripe, s, sub, imp, ann));
        continue;
      }
      if (d) continue;
      const cent = await prossimoImporto(stripe, sub);
      if (cent === 0) continue;                                    /* rinnovo gratis: niente fattura */
      const servizio = nomeServizio(sub, ann);
      const quando = FP.giornoIt(giornoDi(fine));
      const importo = cent ? FP.euro(cent / 100) : '';
      await stripe.subscriptions.update(sub.id, { cancel_at_period_end: true, metadata: { [SEGNO]: '1' } });
      await allineaAnnuncio(s, ann, false);
      const link = await invito(s, imp, sub, fine, cent, servizio);
      const av = await avvisaImpresa(s, imp, servizio, quando, importo, link);
      fatti.push({ abbonamento: sub.id, impresa: imp.id, nome: imp.nome_attivita || imp.nome, email: imp.email, cosa: 'fermato', servizio, quando, importo, avvisata: av.email || av.msg });
    } catch (e) {
      console.error('[rinnovi-dati] abbonamento', sub.id, e.message);
      fatti.push({ abbonamento: sub.id, cosa: 'errore', motivo: e.message });
    }
  }
  /* gli errori si ripetono ogni ora finche' non passano: ad Alex una volta al giorno (alle 8) */
  const oraRoma = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: '2-digit', hour12: false }).format(new Date(ora));
  const daDire = fatti.filter(x => x.cosa !== 'errore' || oraRoma === 8);
  if (daDire.length) await avvisaAlex(daDire);
  return fatti;
}

async function avvisaAlex(fatti) {
  const riga = (x) => {
    if (x.cosa === 'fermato') return '<li>⛔ <b>' + FP.esc(x.nome) + '</b> — ' + FP.esc(x.servizio) + (x.importo ? ', ' + FP.esc(x.importo) : '') + '. Non ha i dati per la fattura: il rinnovo del <b>' + FP.esc(x.quando) + '</b> è annullato. '
      + (x.avvisata ? 'L\'impresa è avvisata (email e pannello).' : '<b>Non sono riuscito ad avvisarla</b>' + (x.email ? ' (' + FP.esc(x.email) + ')' : '') + '.') + '</li>';
    if (x.cosa === 'riattivato') return '<li>✅ <b>' + FP.esc(x.nome) + '</b> — ha scritto i dati: il rinnovo del ' + FP.esc(x.quando) + ' (' + FP.esc(x.servizio) + ') è di nuovo attivo.</li>';
    if (x.cosa === 'senza_impresa') return '<li>❓ Abbonamento ' + FP.esc(x.abbonamento) + (x.email ? ' (' + FP.esc(x.email) + ')' : '') + ' si rinnova il ' + FP.esc(x.quando) + ', ma non so di quale impresa è. Guardalo su Stripe.</li>';
    return '<li>⚠️ Abbonamento ' + FP.esc(x.abbonamento) + ': errore (' + FP.esc(x.motivo) + '). Riprovo fra un\'ora.</li>';
  };
  const html = FP.LOGO + '<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.6;color:#0a2a4d;max-width:600px;margin:0 auto">'
    + '<p>Rinnovi e dati per la fattura:</p><ul>' + fatti.map(riga).join('') + '</ul>'
    + '<p style="color:#666">Regola: niente dati per la fattura = niente rinnovo. Se l\'impresa li scrive prima della scadenza, il rinnovo riparte da solo.</p></div>';
  const n = fatti.filter(x => x.cosa === 'fermato').length;
  await FP.email(FP.EMAIL_ALEX, n ? '⛔ ' + n + (n === 1 ? ' rinnovo fermato' : ' rinnovi fermati') + ': mancano i dati per la fattura' : 'Rinnovi e dati per la fattura', html);
}

module.exports = { giro, riattivaImpresa, trovaImpresa, fineperiodo, GIORNI, SEGNO };
