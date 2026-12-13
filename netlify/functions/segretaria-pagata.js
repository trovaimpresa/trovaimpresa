// =====================================================================
// LA SEGRETARIA — automatismo n. 1 «Quando il cliente paga» (13 dic 2026)
//
// L'impresa tocca «Ha pagato» su una fattura (Fatture, chat, o «Fatture da
// incassare» in Contabilità). Se ha ACCESO l'interruttore «pagato» nella
// sezione «La tua segretaria», il browser fa lo STESSO PDF di «Crea il PDF»
// (fatturaPdf con {blob:true}), lo mette nel deposito privato e chiama qui:
//   Authorization: Bearer <gettone dell'impresa>
//   { fattura_id, percorso }    (percorso vuoto = solo controllo email)
//
// Copiato da invia-fattura-email.js (stesse regole del 27 set 2026):
//   - chi chiama lo dice il gettone; la fattura deve essere sua e PAGATA;
//   - l'interruttore si legge qui dal database (gest_segretaria), non dal browser;
//   - il DESTINATARIO e' gest_azienda.comm_email, letto dal database;
//   - il TESTO e' fisso, scritto qui; l'importo dalla vista gest_fatture_totali;
//   - il file deve stare nella SUA cartella, essere un PDF vero e < 5 MB;
//     dopo l'invio si cancella dal deposito.
// Una riga nel diario (gest_segretaria_diario) per ogni cosa fatta: anche
// quando NON parte (manca l'email), cosi' l'impresa sa cosa e' successo.
// Una fattura si manda UNA volta sola: se nel diario c'e' gia' «mandata»
// per quella fattura (link_id), non riparte (Ha pagato → Non pagata → Ha pagato).
// TETTI: 20 al giorno per impresa, 150 per tutto il sito (quota Resend).
// Risposte: { ok:true, a, testo } · { ok:true, gia:true } ·
//           { codice:'spenta'|'senza_email'|'impresa'|'sito'|'quota', error }
// =====================================================================
const { createClient } = require('@supabase/supabase-js');

const MITTENTE_EMAIL = 'info@trovaimpresa.com';
const BUCKET = 'gestionale-foto';
const MAX_PDF = 5 * 1024 * 1024;
const TETTO_IMPRESA = 20;
const TETTO_SITO = 150;
const AUTO = 'pagato';

const H = { 'Content-Type': 'application/json' };
const r = (code, body) => ({ statusCode: code, headers: H, body: JSON.stringify(body) });
function T(v) { return String(v == null ? '' : v).trim(); }
function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function pulito(s, max) { return T(s).replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').slice(0, max || 120); }
const emailOk = s => /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[a-z]{2,}$/i.test(T(s));
function dataIt(s) { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(T(s)); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }
// a mano: toLocaleString('it-IT') scrive «1220,00» (senza punto sotto 10.000)
const eur = n => {
  const c = Math.round(Math.abs(+n || 0) * 100);
  const int = String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (n < 0 ? '-' : '') + int + ',' + String(c % 100).padStart(2, '0') + ' €';
};
// ⛔ STESSA REGOLA di invia-fattura-email.js e js/gest-documenti-pdf.js
function nomeFileCliente(nome) {
  const s = String(nome == null ? '' : nome).normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/gi, '-').toLowerCase().slice(0, 80).replace(/^-+|-+$/g, '');
  return s || 'cliente';
}
function inizioGiornoRoma() {
  const ora = new Date();
  const roma = new Date(ora.toLocaleString('en-US', { timeZone: 'Europe/Rome' }));
  const diff = roma.getTime() - ora.getTime();
  const mezzanotte = new Date(roma); mezzanotte.setHours(0, 0, 0, 0);
  return new Date(mezzanotte.getTime() - diff).toISOString();
}

function corpo({ nomeImpresa, commNome, cosa, cliente, importo, pagata }) {
  const p = (t) => '<p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:#12233a">' + t + '</p>';
  return '<!DOCTYPE html><html lang="it"><body style="margin:0;padding:0;background:#f4f7fb">'
    + '<div style="max-width:600px;margin:0 auto;padding:28px 22px;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif">'
    + '<div style="background:#fff;border-radius:14px;padding:30px 28px">'
    + (nomeImpresa ? '<div style="font-size:22px;font-weight:800;color:#0a2a4d;margin-bottom:22px">' + esc(nomeImpresa) + '</div>' : '')
    + p('Buongiorno' + (commNome ? ' ' + esc(commNome) : '') + ',')
    + p('le mando ' + esc(cosa) + (cliente ? ', intestata a <b>' + esc(cliente) + '</b>' : '') + '.')
    + p('Importo: <b>' + esc(importo) + '</b>. Il cliente l\'ha <b>pagata il ' + esc(pagata) + '</b>.')
    + p('La trova in allegato in PDF.')
    + p('Cordiali saluti' + (nomeImpresa ? ',<br><b>' + esc(nomeImpresa) + '</b>' : ''))
    + '<div style="font-size:14px;color:#6b6470;line-height:1.6;border-top:1px solid #eee;padding-top:12px;margin-top:8px">'
    + 'Mandata in automatico da Emilia, la segretaria del gestionale TrovaImpresa. Per rispondere, risponda a questa email.</div>'
    + '</div></div></body></html>';
}

exports.handler = async function (event) {
  if (event.httpMethod !== 'POST') return r(405, { error: 'Metodo non permesso' });
  const URL_SB = T(process.env.SUPABASE_URL);
  const KEY = T(process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE || process.env.SUPABASE_SERVICE_ROLE_KEY);
  const RESEND = T(process.env.RESEND_API_KEY);
  if (!URL_SB || !KEY || !RESEND) return r(500, { error: 'Configurazione mancante.' });

  const h = event.headers || {};
  const token = T((h.authorization || h.Authorization || '').replace(/^Bearer\s+/i, ''));
  if (!token) return r(401, { error: 'Sessione mancante: rientra nel gestionale.' });

  let b = {};
  try { b = JSON.parse(event.body || '{}'); } catch (e) { return r(400, { error: 'Richiesta non valida.' }); }
  const fattId = T(b.fattura_id), percorso = T(b.percorso);
  if (!fattId) return r(400, { error: 'Mancano dati.' });

  const db = createClient(URL_SB, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const togliFile = () => percorso ? db.storage.from(BUCKET).remove([percorso]).catch(() => {}) : Promise.resolve();

  const { data: chi } = await db.auth.getUser(token).catch(() => ({ data: null }));
  const user = chi && chi.user;
  if (!user) { await togliFile(); return r(401, { error: 'Sessione scaduta: rientra nel gestionale.' }); }
  if (percorso && (!percorso.startsWith(user.id + '/email-documenti/') || percorso.includes('..') || !/\.pdf$/i.test(percorso))) {
    return r(400, { error: 'File non valido.' });
  }
  const diario = (testo) => db.from('gest_segretaria_diario')
    .insert({ user_id: user.id, automatismo: AUTO, testo: pulito(testo, 300), link_tipo: 'fattura', link_id: fattId })
    .then(x => { if (x.error) console.error('[segretaria-pagata] diario', x.error.message); });

  try {
    // ---- l'interruttore lo dice il database ----
    const { data: sw } = await db.from('gest_segretaria').select('acceso')
      .eq('user_id', user.id).eq('automatismo', AUTO).maybeSingle();
    if (!sw || !sw.acceso) return r(200, { ok: false, codice: 'spenta', error: 'Automatismo spento.' });

    // ---- la fattura e' sua ed e' pagata? ----
    const { data: f, error: fe } = await db.from('gest_fatture')
      .select('id,user_id,numero,anno,tipo,data,data_pagata,stato,cli_nome,eliminato_il')
      .eq('id', fattId).eq('user_id', user.id).maybeSingle();
    if (fe) return r(500, { error: 'Lettura della fattura non riuscita.' });
    if (!f || f.eliminato_il) return r(404, { error: 'Fattura non trovata.' });
    if (f.stato !== 'pagata' || !f.numero) return r(409, { error: 'La fattura non è segnata pagata.' });

    // ---- gia' mandata? una volta sola ----
    const { data: gia } = await db.from('gest_segretaria_diario').select('id,testo')
      .eq('user_id', user.id).eq('automatismo', AUTO).eq('link_id', fattId).like('testo', '%: mandata alla commercialista%').limit(1);
    if (gia && gia.length) return r(200, { ok: true, gia: true });

    const anno = +f.anno || +(T(f.data).slice(0, 4)) || '';
    const nc = f.tipo === 'nota_credito';
    const numTxt = (nc ? 'Nota di credito' : 'Fattura') + ' n. ' + (+f.numero) + '/' + anno;
    const cliente = pulito(f.cli_nome, 80);
    const { data: tot } = await db.from('gest_fatture_totali').select('totale').eq('fattura_id', fattId).maybeSingle();
    const importo = eur(Math.abs(+(tot && tot.totale) || 0));
    const chiTxt = numTxt + (cliente ? ' di ' + cliente : '') + ' (' + importo + ')';

    // ---- a chi: l'email del commercialista, dal database ----
    const { data: az } = await db.from('gest_azienda').select('nome,email,comm_email,comm_nome,comm_studio').eq('user_id', user.id).maybeSingle();
    const a = T(az && az.comm_email).toLowerCase();
    if (!emailOk(a)) {
      await diario(chiTxt + ' pagata. Non l\'ho mandata alla commercialista: manca la sua email.');
      return r(422, { codice: 'senza_email', error: 'Manca l\'email della commercialista.' });
    }
    if (!percorso) return r(400, { error: 'Manca il PDF.' });

    // ---- i tetti ----
    const da = inizioGiornoRoma();
    const [mie, tutte] = await Promise.all([
      db.from('gest_segretaria_diario').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('automatismo', AUTO).gte('creato', da),
      db.from('gest_segretaria_diario').select('id', { count: 'exact', head: true }).eq('automatismo', AUTO).gte('creato', da)
    ]);
    if (mie.error || tutte.error) return r(500, { error: 'Non riesco a contare le email di oggi.' });
    if ((mie.count || 0) >= TETTO_IMPRESA) {
      await diario(chiTxt + ' pagata. Non l\'ho mandata: oggi ne ho già mandate ' + TETTO_IMPRESA + '. Domani riprova da «Manda al cliente».');
      return r(429, { codice: 'impresa', error: 'Oggi il massimo è ' + TETTO_IMPRESA + '.' });
    }
    if ((tutte.count || 0) >= TETTO_SITO) {
      await diario(chiTxt + ' pagata. Non l\'ho mandata: oggi le email del sito sono finite.');
      return r(429, { codice: 'sito', error: 'Oggi le email del sito sono finite.' });
    }

    // ---- il file ----
    const { data: blob, error: se } = await db.storage.from(BUCKET).download(percorso);
    if (se || !blob) return r(400, { error: 'Il PDF non si trova: riprova.' });
    const buf = Buffer.from(await blob.arrayBuffer());
    if (buf.length > MAX_PDF) return r(413, { error: 'Il PDF pesa troppo per una email (massimo 5 MB).' });
    if (buf.slice(0, 5).toString('latin1') !== '%PDF-') return r(400, { error: 'Il file non è un PDF.' });

    const nomeImpresa = pulito(az && az.nome, 80);
    const commNome = pulito(az && az.comm_nome, 60);
    const risposte = T(az && az.email) || T(user.email);
    const nomeFile = 'fattura-' + (+f.numero) + '-' + anno + '-' + nomeFileCliente(f.cli_nome) + '.pdf';
    const daNome = (nomeImpresa || 'La tua impresa').replace(/["<>\\]/g, '').slice(0, 60);
    const pagata = dataIt(f.data_pagata || new Date().toISOString());
    const cosa = (nc ? 'la nota di credito' : 'la fattura') + ' n. ' + (+f.numero) + '/' + anno + (f.data ? ' del ' + dataIt(f.data) : '');

    const rr = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + RESEND, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: '"' + daNome + '" <' + MITTENTE_EMAIL + '>',
        to: [a],
        reply_to: emailOk(risposte) ? risposte : undefined,
        subject: numTxt + ' pagata' + (nomeImpresa ? ' — ' + nomeImpresa : ''),
        html: corpo({ nomeImpresa, commNome, cosa, cliente, importo, pagata }),
        attachments: [{ filename: nomeFile, content: buf.toString('base64'), content_type: 'application/pdf' }]
      })
    });
    const risp = await rr.json().catch(() => ({}));
    if (!rr.ok) {
      if (rr.status === 429 && /quota/i.test(JSON.stringify(risp))) {
        await diario(chiTxt + ' pagata. Non l\'ho mandata: oggi le email del sito sono finite.');
        return r(429, { codice: 'quota', error: 'Oggi le email del sito sono finite.' });
      }
      console.error('[segretaria-pagata] Resend', rr.status, risp && risp.message);
      return r(502, { error: 'Il servizio email non l\'ha presa: riprova fra poco.' });
    }
    const testo = chiTxt + ' pagata: mandata alla commercialista (' + a + ').';
    await diario(testo);
    return r(200, { ok: true, a, testo });
  } finally {
    await togliFile();
  }
};
exports._corpo = corpo;
