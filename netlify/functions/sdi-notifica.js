// ============================================================
// LA RISPOSTA DELLO SDI — TrovaImpresa (29 settembre 2026)
//
// Quando lo SDI risponde su una fattura partita col gestionale
// (consegnata, scartata, non consegnata...), Openapi chiama questo
// indirizzo. Qui:
//   1. si controlla che a chiamare sia davvero Openapi (il segreto
//      nell'intestazione, che nasce dalla chiave: vedi sdi.js);
//   2. si prende il codice della fattura dal messaggio;
//   3. NON ci si fida del messaggio: si richiede l'esito a Openapi
//      e si scrive quello nella fattura.
// ============================================================
const crypto = require('crypto');
const { createClient } = require('@supabase/supabase-js');
const FP = require('./lib/fattura-pubblicita');
const SCARTI = require('./lib/sdi-scarti');

function segretoNotifica(token) {
  return crypto.createHash('sha256').update(String(token) + '|trovaimpresa-sdi-notifica').digest('hex');
}
function uguali(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
/* cerca il codice della fattura dovunque stia nel messaggio */
function trovaUuid(o, d) {
  if (!o || typeof o !== 'object' || (d || 0) > 5) return null;
  if (typeof o.invoice_uuid === 'string') return o.invoice_uuid;
  if (o.invoice && typeof o.invoice.uuid === 'string') return o.invoice.uuid;
  for (const k of Object.keys(o)) {
    const r = trovaUuid(o[k], (d || 0) + 1);
    if (r) return r;
  }
  return null;
}
function statoDaNotifiche(lista) {
  const ord = (Array.isArray(lista) ? lista : []).slice()
    .sort((a, b) => String(a.created_at || '').localeCompare(String(b.created_at || '')));
  let stato = null, esito = null;
  ord.forEach(n => {
    const t = String(n.type || '').toUpperCase();
    if (t === 'RC') { stato = 'consegnata'; esito = 'Lo SDI l\'ha recapitata: il cliente ce l\'ha.'; }
    else if (t === 'MC') { stato = 'non_consegnata'; esito = 'Lo SDI non e\' riuscito a consegnarla al cliente: la trova nel suo cassetto fiscale. Per te la fattura e\' emessa.'; }
    else if (t === 'NS') { stato = 'scartata'; esito = n.message || 'Lo SDI ha scartato la fattura.'; }
    else if (t === 'DT') { stato = 'consegnata'; esito = 'Termini scaduti: la fattura vale come consegnata.'; }
    else if (t === 'NE') { stato = /EC02|rifiut/i.test(n.message || '') ? 'scartata' : 'consegnata'; esito = n.message || 'Esito del cliente.'; }
    else if (t === 'AT') { stato = 'non_consegnata'; esito = n.message || 'Attestazione di trasmissione con impossibilita\' di recapito.'; }
  });
  return { stato, esito };
}

async function avvisaScarto(db, f, esito) {
  const { data: az } = await db.from('gest_azienda').select('user_id').eq('email', FP.EMAIL_ALEX).maybeSingle();
  if (!az || String(az.user_id) !== String(f.user_id)) return;   /* solo le fatture di Alex */
  const sp = SCARTI.spiega(esito);
  const entro = FP.giornoIt(FP.giornoRoma(Date.now() + 5 * 86400000));
  const html = FP.LOGO
    + '<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.6;color:#0a2a4d;max-width:560px;margin:0 auto">'
    + '<p>Lo SDI ha <b style="color:#c62828">scartato</b> la fattura n. <b>' + FP.esc(f.numero) + '/' + FP.esc(f.anno) + '</b> del ' + FP.giornoIt(f.data)
    + ' a <b>' + FP.esc(f.cli_nome || '') + '</b>.</p>'
    + '<p><b>Perché:</b> ' + FP.esc(sp.cosa) + '.</p>'
    + '<p><b>Cosa fare:</b> ' + FP.esc(sp.fare) + '</p>'
    + (sp.cliente ? '<p>Hai tempo fino al <b>' + entro + '</b>. Se è l\'impresa a correggere i suoi dati dal pannello, la fattura riparte da sola entro un\'ora e ti avviso.</p>'
      + '<p style="text-align:center;margin:24px 0"><a href="https://trovaimpresa.com/gestionale-sito.html" style="background:#0066ff;color:#fff;text-decoration:none;font-weight:bold;font-size:17px;padding:14px 26px;border-radius:12px;display:inline-block">Apri le fatture ai clienti</a></p>' : '')
    + '<p style="color:#888;font-size:14px">Risposta dello SDI: ' + FP.esc(String(esito || '').slice(0, 400)) + '</p></div>';
  const r = await FP.email(FP.EMAIL_ALEX, '❌ Fattura n. ' + f.numero + '/' + f.anno + ' scartata dallo SDI', html);
  if (!r.ok) console.error('[sdi-notifica] email scarto non partita:', r.motivo);
}

exports.handler = async function (event) {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method Not Allowed' };
  const SUPABASE_URL = (process.env.SUPABASE_URL || '').trim();
  const SERVICE_KEY  = (process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE || '').trim();
  const TOKEN        = (process.env.OPENAPI_SDI_TOKEN || '').trim();
  const BASE         = (process.env.OPENAPI_SDI_URL || '').trim().replace(/\/+$/, '');
  if (!SUPABASE_URL || !SERVICE_KEY || !TOKEN || !BASE) return { statusCode: 500, body: 'config' };

  const h = event.headers || {};
  const auth = String(h.authorization || h.Authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (!auth || !uguali(auth, segretoNotifica(TOKEN))) return { statusCode: 401, body: 'no' };

  let corpo = {};
  try { corpo = JSON.parse(event.body || '{}'); } catch (_) { return { statusCode: 400, body: 'json' }; }
  const uuid = trovaUuid(corpo);
  if (!uuid) return { statusCode: 200, body: 'ok' };   /* niente da fare, ma non far ripetere */

  const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
  let TAB = 'gest_fatture';
  let { data: f } = await db.from(TAB).select('id,user_id,numero,anno,data,cli_nome,sdi_stato').eq('sdi_uuid', uuid).maybeSingle();
  if (!f) { TAB = 'nol_fatture'; ({ data: f } = await db.from(TAB).select('id,sdi_stato').eq('sdi_uuid', uuid).maybeSingle()); }
  if (!f) return { statusCode: 200, body: 'ok' };

  const r = await fetch(BASE + '/invoices_notifications/' + encodeURIComponent(uuid), {
    headers: { 'Authorization': 'Bearer ' + TOKEN, 'Accept': 'application/json' }
  });
  let j = null; try { j = await r.json(); } catch (_) {}
  const lista = j && Array.isArray(j.data) ? j.data : (Array.isArray(j) ? j : []);
  const s = statoDaNotifiche(lista);
  if (s.stato) {
    /* 8 dic 2026: lo scarto si scrive in parole semplici, con la frase dello SDI dietro */
    let esitoScritto = s.esito;
    if (s.stato === 'scartata') {
      const sp = SCARTI.spiega(s.esito);
      esitoScritto = (sp.codice || sp.cliente ? sp.cosa.charAt(0).toUpperCase() + sp.cosa.slice(1) + '. Lo SDI dice: ' : '') + String(s.esito || '').slice(0, 400);
    }
    await db.from(TAB).update({
      sdi_stato: s.stato, sdi_esito: esitoScritto, sdi_aggiornata_il: new Date().toISOString()
    }).eq('id', f.id);
    /* 8 dic 2026 — LO SDI HA SCARTATO UNA FATTURA DI ALEX: email subito,
       col motivo in parole semplici e cosa fare (c'e' tempo 5 giorni).
       Solo la prima volta che diventa «scartata» (Openapi chiama piu' volte). */
    if (s.stato === 'scartata' && f.sdi_stato !== 'scartata' && TAB === 'gest_fatture') {
      try { await avvisaScarto(db, f, s.esito); }
      catch (e) { console.error('[sdi-notifica] avviso scarto:', e.message); }
    }
  }
  return { statusCode: 200, body: 'ok' };
};
