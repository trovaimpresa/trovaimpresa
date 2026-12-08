// =====================================================================
// DATI PER LA FATTURA, DAL LINK — 1 dicembre 2026
//
// La chiama dati-fattura.html?t=<token>. Il token e' fatture_pubblicita.token_dati
// (lo manda lib/fattura-pubblicita.js nell'email all'impresa senza dati).
//   GET  ?t=  → nome, importo, data e quello che sappiamo gia' dell'impresa
//   POST {t, dati} → controlla, salva in dati_fatturazione (impresa_id della
//        riga, MAI uno scritto da fuori) e sveglia le fatture rimaste in attesa.
// ⛔ Il link vale solo finche' l'impresa non ha dati: dopo dice «gia' ricevuti».
// 8 dic 2026: il token puo' venire anche da dati_fattura_inviti (abbonamento
// che sta per rinnovarsi senza dati: lib/rinnovi-dati.js). Allora la pagina
// parla del RINNOVO, e appena i dati sono salvati il rinnovo riparte.
// =====================================================================
const { createClient } = require('@supabase/supabase-js');
const FP = require('./lib/fattura-pubblicita');
const { pivaGiusta, cfGiusto } = require('./lib/controlli-fiscali');

function db() {
  const URL = (process.env.SUPABASE_URL || '').trim();
  const KEY = (process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE || '').trim();
  return createClient(URL, KEY, { auth: { persistSession: false } });
}
const H = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const out = (code, o) => ({ statusCode: code, headers: H, body: JSON.stringify(o) });

/* stessi controlli della pagina (non ci si fida del browser): lib/controlli-fiscali.js */
const t = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
function pulisci(x) {
  x = x || {};
  const tipo = x.tipo === 'privato' ? 'privato' : 'piva';
  const d = {
    tipo, denominazione: t(x.denominazione, 200),
    partita_iva: tipo === 'piva' ? t(x.partita_iva, 13).replace(/^IT/i, '').replace(/\s/g, '') : null,
    codice_fiscale: t(x.codice_fiscale, 16).replace(/\s/g, '').toUpperCase(),
    indirizzo: t(x.indirizzo, 200), cap: t(x.cap, 5), comune: t(x.comune, 100), provincia: t(x.provincia, 2).toUpperCase(),
    codice_sdi: tipo === 'piva' ? (t(x.codice_sdi, 7).toUpperCase() || null) : null,
    pec: tipo === 'piva' ? (t(x.pec, 200) || null) : null
  };
  const e = [];
  if (d.denominazione.length < 2) e.push(tipo === 'piva' ? 'la ragione sociale' : 'nome e cognome');
  if (tipo === 'piva' && !pivaGiusta(d.partita_iva || '')) e.push('la Partita IVA');
  if (!cfGiusto(d.codice_fiscale) || (tipo === 'privato' && d.codice_fiscale.length !== 16)) e.push('il codice fiscale');
  if (d.indirizzo.length < 3) e.push('l\'indirizzo');
  if (!/^[0-9]{5}$/.test(d.cap)) e.push('il CAP');
  if (d.comune.length < 2) e.push('il comune');
  if (!/^[A-Z]{2}$/.test(d.provincia)) e.push('la provincia');
  if (tipo === 'piva') {
    if (d.codice_sdi && !/^[A-Z0-9]{7}$/.test(d.codice_sdi)) e.push('il codice SDI');
    if (d.pec && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.pec)) e.push('la PEC');
    if (!d.codice_sdi && !d.pec) e.push('il codice SDI oppure la PEC');
  }
  return { d, e };
}

exports.handler = async (event) => {
  const metodo = event.httpMethod;
  if (metodo !== 'GET' && metodo !== 'POST') return out(405, { ok: false });
  let corpo = {};
  if (metodo === 'POST') { try { corpo = JSON.parse(event.body || '{}'); } catch (_) { return out(400, { ok: false }); } }
  const tok = String(metodo === 'GET' ? ((event.queryStringParameters || {}).t || '') : (corpo.t || ''));
  if (!/^[0-9a-f-]{36}$/i.test(tok)) return out(404, { ok: false });

  const s = db();
  let { data: q } = await s.from('fatture_pubblicita')
    .select('id,impresa_id,annuncio_id,centesimi,pagato_il,riferimento,stato,fattura_id')
    .eq('token_dati', tok).maybeSingle();
  let inv = null;
  if (!q) {
    ({ data: inv } = await s.from('dati_fattura_inviti').select('token,impresa_id,subscription_id,rinnovo,centesimi,servizio').eq('token', tok).maybeSingle());
    if (!inv) return out(404, { ok: false });
    /* una «riga» finta con le cose che servono sotto: nessun incasso, nessuna fattura */
    q = { id: null, impresa_id: inv.impresa_id, annuncio_id: null, centesimi: inv.centesimi, pagato_il: null, riferimento: 'rinnovo ' + inv.subscription_id, fattura_id: null };
  }
  let impresaId = q.impresa_id;
  if (!impresaId && q.annuncio_id) {
    const { data: a } = await s.from('annunci_pubblicitari').select('impresa_id').eq('id', q.annuncio_id).maybeSingle();
    impresaId = a && a.impresa_id;
  }
  if (!impresaId) return out(404, { ok: false });
  const { data: gia } = await s.from('dati_fatturazione').select('impresa_id').eq('impresa_id', impresaId).maybeSingle();
  if (gia || q.fattura_id) return out(200, { ok: true, gia: true, rinnovo: inv ? true : null });
  const { data: imp } = await s.from('imprese').select('id,nome,nome_attivita,partita_iva,indirizzo,cap,citta,provincia').eq('id', impresaId).maybeSingle();

  if (metodo === 'GET') {
    return out(200, {
      ok: true, nome: (imp && (imp.nome_attivita || imp.nome)) || '',
      rinnovo: inv ? { servizio: inv.servizio || 'abbonamento', data: FP.giornoIt(inv.rinnovo), importo: inv.centesimi ? FP.euro(inv.centesimi / 100) : '' } : null,
      importo: inv ? '' : FP.euro(q.centesimi / 100), data: inv ? '' : FP.giornoIt(FP.giornoRoma(q.pagato_il)),
      profilo: imp ? { nome: imp.nome_attivita || imp.nome, partita_iva: imp.partita_iva, indirizzo: imp.indirizzo, cap: imp.cap, citta: imp.citta, provincia: imp.provincia } : {}
    });
  }

  const { d, e } = pulisci(corpo.dati);
  if (e.length) return out(400, { ok: false, errore: 'Controlla: ' + e.join(', ') + '.' });
  const { error } = await s.from('dati_fatturazione')
    .upsert(Object.assign({ impresa_id: impresaId, aggiornato_il: new Date().toISOString() }, d), { onConflict: 'impresa_id' });
  if (error) { console.error('[dati-fattura] salvataggio:', error.message); return out(500, { ok: false, errore: 'Non riesco a salvare. Riprova tra poco.' }); }

  /* tutte le fatture di questa impresa rimaste ferme per i dati: partono ora */
  const { data: ferme } = await s.from('fatture_pubblicita').select('id').eq('impresa_id', impresaId).eq('stato', 'attesa_dati');
  const ids = Array.from(new Set([q.id].concat((ferme || []).map(r => r.id)).filter(Boolean)));
  for (const id of ids) await FP.sveglia(id);
  /* 8 dic 2026: gli abbonamenti fermati per i dati mancanti ripartono subito */
  let riattivati = [];
  if (process.env.STRIPE_SECRET_KEY) {
    try {
      const stripe = new (require('stripe'))(process.env.STRIPE_SECRET_KEY);
      riattivati = await require('./lib/rinnovi-dati').riattivaImpresa(stripe, s, impresaId);
    } catch (err) { console.error('[dati-fattura] rinnovo non riattivato (ci pensa il giro di ogni ora):', err.message); }
  }
  try {
    await FP.avvisaAlex(s, q, '✅ Dati per la fattura arrivati: ' + ((imp && (imp.nome_attivita || imp.nome)) || ('impresa ' + impresaId)),
      '<p><b>' + FP.esc(d.denominazione) + '</b> ha scritto i dati per la fattura dal link (' + (d.tipo === 'piva' ? 'P.IVA ' + FP.esc(d.partita_iva) : 'privato') + ').</p>'
      + (inv ? '' : '<p>La fattura parte da sola entro un\'ora.</p>')
      + (riattivati.length ? '<p>Il rinnovo è di nuovo attivo: ' + riattivati.map(x => FP.esc(x.servizio) + ' (' + FP.esc(x.quando) + ')').join(', ') + '.</p>' : ''));
  } catch (err) { console.error('[dati-fattura] avviso Alex:', err.message); }
  return out(200, { ok: true, rinnovo: !!inv });
};
