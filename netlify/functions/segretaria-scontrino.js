// =====================================================================
// LA SEGRETARIA — automatismo n. 2 «Foto dello scontrino o della fattura»
// (13 dic 2026). Copiata da segretaria-pagata.js (stesse regole).
//
// L'impresa fotografa lo scontrino dalla card «scontrino» (accesa). La pagina
// (js/gest-segretaria.js, segScoSegna) segna la spesa in gest_spese, mette la
// STESSA foto nel deposito privato e chiama qui:
//   Authorization: Bearer <gettone dell'impresa>
//   { spesa_id, percorso }     (percorso vuoto = manca l'email, solo diario)
//
//   - chi chiama lo dice il gettone; la spesa deve essere sua e non nel Cestino;
//   - l'interruttore si legge qui dal database (gest_segretaria), non dal browser;
//   - il DESTINATARIO e' gest_azienda.comm_email, letto dal database;
//   - il TESTO e' fisso, scritto qui: importo, giorno e fornitore dal database;
//   - il file deve stare nella SUA cartella email-documenti/, essere davvero
//     una foto (jpg/png/webp) o un PDF, < 5 MB; dopo l'invio si cancella.
// Una riga nel diario per ogni scontrino, anche quando NON parte.
// Una spesa si manda UNA volta sola (diario con link_id = spesa).
// TETTI: 20 scontrini al giorno per impresa; 150 email al giorno per tutto
// il sito, contando insieme «pagato» e «scontrino» (la quota Resend e' una).
// Risposte: { ok:true, a, testo } · { ok:true, gia:true } ·
//           { codice:'spenta'|'senza_email'|'impresa'|'sito'|'quota', error }
// =====================================================================
const { createClient } = require('@supabase/supabase-js');

const MITTENTE_EMAIL = 'info@trovaimpresa.com';
const BUCKET = 'gestionale-foto';
const MAX_FILE = 5 * 1024 * 1024;
const TETTO_IMPRESA = 20;
const TETTO_SITO = 150;
const AUTO = 'scontrino';
const EMAIL_AUTO = ['pagato', 'scontrino'];

const H = { 'Content-Type': 'application/json' };
const r = (code, body) => ({ statusCode: code, headers: H, body: JSON.stringify(body) });
function T(v) { return String(v == null ? '' : v).trim(); }
function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function pulito(s, max) { return T(s).replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').slice(0, max || 120); }
const emailOk = s => /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[a-z]{2,}$/i.test(T(s));
function dataIt(s) { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(T(s)); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }
const eur = n => {
  const c = Math.round(Math.abs(+n || 0) * 100);
  const int = String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (n < 0 ? '-' : '') + int + ',' + String(c % 100).padStart(2, '0') + ' €';
};
function nomeFile(s) {
  const x = String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/gi, '-').toLowerCase().slice(0, 60).replace(/^-+|-+$/g, '');
  return x || 'spesa';
}
function inizioGiornoRoma() {
  const ora = new Date();
  const roma = new Date(ora.toLocaleString('en-US', { timeZone: 'Europe/Rome' }));
  const diff = roma.getTime() - ora.getTime();
  const mezzanotte = new Date(roma); mezzanotte.setHours(0, 0, 0, 0);
  return new Date(mezzanotte.getTime() - diff).toISOString();
}
// che cos'e' il file: lo dicono i primi byte, non il nome
function tipoVero(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF) return { mime: 'image/jpeg', est: 'jpg' };
  if (buf.slice(0, 8).toString('hex') === '89504e470d0a1a0a') return { mime: 'image/png', est: 'png' };
  if (buf.slice(0, 4).toString('latin1') === 'RIFF' && buf.slice(8, 12).toString('latin1') === 'WEBP') return { mime: 'image/webp', est: 'webp' };
  if (buf.slice(0, 5).toString('latin1') === '%PDF-') return { mime: 'application/pdf', est: 'pdf' };
  return null;
}

function corpo({ nomeImpresa, commNome, fornitore, cosa, importo, giorno }) {
  const p = (t) => '<p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:#12233a">' + t + '</p>';
  return '<!DOCTYPE html><html lang="it"><body style="margin:0;padding:0;background:#f4f7fb">'
    + '<div style="max-width:600px;margin:0 auto;padding:28px 22px;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif">'
    + '<div style="background:#fff;border-radius:14px;padding:30px 28px">'
    + (nomeImpresa ? '<div style="font-size:22px;font-weight:800;color:#0a2a4d;margin-bottom:22px">' + esc(nomeImpresa) + '</div>' : '')
    + p('Buongiorno' + (commNome ? ' ' + esc(commNome) : '') + ',')
    + p('le mando una spesa' + (fornitore ? ' da <b>' + esc(fornitore) + '</b>' : '') + (giorno ? ' del ' + esc(giorno) : '') + '.')
    + p('Importo: <b>' + esc(importo) + '</b>.' + (cosa ? ' ' + esc(cosa) + '.' : ''))
    + p('La foto dello scontrino (o della fattura) è in allegato.')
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
  const spesaId = T(b.spesa_id), percorso = T(b.percorso);
  if (!spesaId) return r(400, { error: 'Mancano dati.' });

  const db = createClient(URL_SB, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const togliFile = () => percorso ? db.storage.from(BUCKET).remove([percorso]).catch(() => {}) : Promise.resolve();

  const { data: chi } = await db.auth.getUser(token).catch(() => ({ data: null }));
  const user = chi && chi.user;
  if (!user) { await togliFile(); return r(401, { error: 'Sessione scaduta: rientra nel gestionale.' }); }
  if (percorso && (!percorso.startsWith(user.id + '/email-documenti/') || percorso.includes('..') || !/\.(jpe?g|png|webp|pdf)$/i.test(percorso))) {
    return r(400, { error: 'File non valido.' });
  }
  const diario = (testo) => db.from('gest_segretaria_diario')
    .insert({ user_id: user.id, automatismo: AUTO, testo: pulito(testo, 300), link_tipo: 'spesa', link_id: spesaId })
    .then(x => { if (x.error) console.error('[segretaria-scontrino] diario', x.error.message); });

  try {
    // ---- l'interruttore lo dice il database ----
    const { data: sw } = await db.from('gest_segretaria').select('acceso')
      .eq('user_id', user.id).eq('automatismo', AUTO).maybeSingle();
    if (!sw || !sw.acceso) return r(200, { ok: false, codice: 'spenta', error: 'Automatismo spento.' });

    // ---- la spesa e' sua? ----
    const { data: s, error: se0 } = await db.from('gest_spese')
      .select('id,user_id,lavoro_id,descrizione,importo,data,fornitore_id,eliminato_il')
      .eq('id', spesaId).eq('user_id', user.id).maybeSingle();
    if (se0) return r(500, { error: 'Lettura della spesa non riuscita.' });
    if (!s || s.eliminato_il) return r(404, { error: 'Spesa non trovata.' });

    // ---- gia' mandata? una volta sola ----
    const { data: gia } = await db.from('gest_segretaria_diario').select('id')
      .eq('user_id', user.id).eq('automatismo', AUTO).eq('link_id', spesaId).like('testo', '%mandata alla commercialista%').limit(1);
    if (gia && gia.length) return r(200, { ok: true, gia: true });

    // ---- di chi e', cosa, su quale lavoro (tutto dal database) ----
    const [{ data: fo }, { data: lv }] = await Promise.all([
      s.fornitore_id ? db.from('gest_fornitori').select('nome').eq('id', s.fornitore_id).eq('user_id', user.id).maybeSingle() : Promise.resolve({ data: null }),
      db.from('gest_lavori').select('descrizione,dove').eq('id', s.lavoro_id).eq('user_id', user.id).maybeSingle()
    ]);
    const pezzi = T(s.descrizione).split(' — ');
    const fornitore = pulito((fo && fo.nome) || (pezzi.length > 1 ? pezzi[pezzi.length - 1] : ''), 80);
    const cosa = pulito(pezzi.length > 1 ? pezzi.slice(0, -1).join(' — ') : s.descrizione, 120);
    const importo = eur(+s.importo || 0);
    const giorno = dataIt(s.data);
    const lavoro = pulito(lv && (lv.descrizione || lv.dove), 80);
    const chiTxt = 'Spesa di ' + importo + (fornitore ? ' da ' + fornitore : '') + (lavoro ? ' segnata su «' + lavoro + '»' : ' segnata');

    // ---- a chi: l'email del commercialista, dal database ----
    const { data: az } = await db.from('gest_azienda').select('nome,email,comm_email,comm_nome').eq('user_id', user.id).maybeSingle();
    const a = T(az && az.comm_email).toLowerCase();
    if (!emailOk(a)) {
      await diario(chiTxt + '. Non l\'ho mandata alla commercialista: manca la sua email.');
      return r(422, { codice: 'senza_email', error: 'Manca l\'email della commercialista.' });
    }
    if (!percorso) return r(400, { error: 'Manca la foto.' });

    // ---- i tetti ----
    const da = inizioGiornoRoma();
    const [mie, tutte] = await Promise.all([
      db.from('gest_segretaria_diario').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('automatismo', AUTO).gte('creato', da),
      db.from('gest_segretaria_diario').select('id', { count: 'exact', head: true }).in('automatismo', EMAIL_AUTO).gte('creato', da)
    ]);
    if (mie.error || tutte.error) return r(500, { error: 'Non riesco a contare le email di oggi.' });
    if ((mie.count || 0) >= TETTO_IMPRESA) {
      await diario(chiTxt + '. Non l\'ho mandata: oggi ne ho già mandate ' + TETTO_IMPRESA + '.');
      return r(429, { codice: 'impresa', error: 'Oggi il massimo è ' + TETTO_IMPRESA + '.' });
    }
    if ((tutte.count || 0) >= TETTO_SITO) {
      await diario(chiTxt + '. Non l\'ho mandata: oggi le email del sito sono finite.');
      return r(429, { codice: 'sito', error: 'Oggi le email del sito sono finite.' });
    }

    // ---- il file ----
    const { data: blob, error: se } = await db.storage.from(BUCKET).download(percorso);
    if (se || !blob) return r(400, { error: 'La foto non si trova: riprova.' });
    const buf = Buffer.from(await blob.arrayBuffer());
    if (buf.length > MAX_FILE) return r(413, { error: 'La foto pesa troppo per una email (massimo 5 MB).' });
    const tv = tipoVero(buf);
    if (!tv) return r(400, { error: 'Il file non è una foto né un PDF.' });

    const nomeImpresa = pulito(az && az.nome, 80);
    const commNome = pulito(az && az.comm_nome, 60);
    const risposte = T(az && az.email) || T(user.email);
    const daNome = (nomeImpresa || 'La tua impresa').replace(/["<>\\]/g, '').slice(0, 60);
    const file = 'scontrino-' + nomeFile(fornitore) + '-' + T(s.data || '').slice(0, 10) + '.' + tv.est;

    const rr = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + RESEND, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: '"' + daNome + '" <' + MITTENTE_EMAIL + '>',
        to: [a],
        reply_to: emailOk(risposte) ? risposte : undefined,
        subject: 'Spesa' + (giorno ? ' del ' + giorno : '') + ' — ' + importo + (nomeImpresa ? ' — ' + nomeImpresa : ''),
        html: corpo({ nomeImpresa, commNome, fornitore, cosa, importo, giorno }),
        attachments: [{ filename: file, content: buf.toString('base64'), content_type: tv.mime }]
      })
    });
    const risp = await rr.json().catch(() => ({}));
    if (!rr.ok) {
      if (rr.status === 429 && /quota/i.test(JSON.stringify(risp))) {
        await diario(chiTxt + '. Non l\'ho mandata: oggi le email del sito sono finite.');
        return r(429, { codice: 'quota', error: 'Oggi le email del sito sono finite.' });
      }
      console.error('[segretaria-scontrino] Resend', rr.status, risp && risp.message);
      return r(502, { error: 'Il servizio email non l\'ha presa: riprova fra poco.' });
    }
    const testo = chiTxt + ', mandata alla commercialista (' + a + ').';
    await diario(testo);
    return r(200, { ok: true, a, testo });
  } finally {
    await togliFile();
  }
};
exports._corpo = corpo;
exports._tipoVero = tipoVero;
