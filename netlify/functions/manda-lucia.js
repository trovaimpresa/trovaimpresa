// =====================================================================
// «MANDA A LUCIA» — 1 dicembre 2026 (gestionale-sito.html)
//
// 1 dic 2026 (sera): con { tipo:'famiglia' } manda invece le SPESE DI FAMIGLIA
// per la dichiarazione (sito_spese_famiglia): elenco + ricevute. Non calcola
// detrazioni: le valuta Lucia.
//
// Manda alla commercialista le SPESE DEL SITO di un periodo (mese o 3 mesi):
// elenco + ricevute (foto/PDF) attaccate. Serve a Lucia per le autofatture /
// reverse charge dei fornitori stranieri. NON calcola tasse e NON fa
// autofatture: prepara solo i documenti.
//
// 1 dic 2026 (B): nel pacchetto del mese ci sono anche le VENDITE (fatture
// emesse del reparto TrovaImpresa) e IN CIMA un PDF riassuntivo
// (lib/riassunto-lucia.js). Il pacchetto del mese sta in lib/pacchetto-lucia.js
// (un posto solo: lo usa anche lucia-mese.js, l'invio automatico del giorno 1).
// { prova:true } = solo all'email di chi chiama. Con { solo_pdf:true } non manda niente: rende il
// PDF (base64) per il pacchetto WhatsApp fatto nel browser.
//
// Chiamata: Authorization: Bearer <gettone>  ·  { da:'AAAA-MM-GG', a:'AAAA-MM-GG' }
// ⛔ Solo il fondatore (stesse email di sono_il_fondatore()).
// ⛔ Destinatario: l'email di Lucia salvata in sito_impostazioni (chiave
//    'lucia_email'), letta dal database, mai dal browser.
// ⛔ Spese: solo del reparto «TrovaImpresa» di chi chiama, non nel Cestino.
// Allegati: al massimo 30 MB in tutto (Resend ne accetta 40); oltre, la
// ricevuta resta fuori e l'email lo dice.
// =====================================================================
const { createClient } = require('@supabase/supabase-js');
const { mandaPacchetto, emailLucia, emailOk, segnaMese, meseIntero } = require('./lib/pacchetto-lucia');

const MITTENTE = 'info@trovaimpresa.com';
const FONDATORI = ['pintoalessio@icloud.com', 'info@trovaimpresa.com'];
const BUCKET = 'gestionale-foto';
const MAX_TOT = 30 * 1024 * 1024;

const H = { 'Content-Type': 'application/json' };
const r = (c, b) => ({ statusCode: c, headers: H, body: JSON.stringify(b) });
const T = v => String(v == null ? '' : v).trim();
const esc = s => T(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dataOk = s => /^\d{4}-\d{2}-\d{2}$/.test(T(s));
const dataIt = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(T(s)); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; };
const eur = n => (Math.round((+n || 0) * 100) / 100).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const nomeFile = s => T(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 80) || 'ricevuta';

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return r(405, { error: 'Metodo non permesso.' });
  const URL_SB = T(process.env.SUPABASE_URL);
  const KEY = T(process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE || process.env.SUPABASE_SERVICE_ROLE_KEY);
  const RESEND = T(process.env.RESEND_API_KEY);
  if (!URL_SB || !KEY || !RESEND) return r(500, { error: 'Configurazione mancante.' });

  const tok = T((event.headers.authorization || event.headers.Authorization || '').replace(/^Bearer\s+/i, ''));
  if (!tok) return r(401, { error: 'Accesso scaduto: ricarica la pagina.' });
  let q; try { q = JSON.parse(event.body || '{}'); } catch { return r(400, { error: 'Dati non validi.' }); }
  const da = T(q.da), a = T(q.a);
  if (!dataOk(da) || !dataOk(a) || da > a) return r(400, { error: 'Periodo non valido.' });

  const db = createClient(URL_SB, KEY, { auth: { persistSession: false } });
  const { data: u, error: eu } = await db.auth.getUser(tok);
  if (eu || !u || !u.user) return r(401, { error: 'Accesso scaduto: ricarica la pagina.' });
  const email = T(u.user.email).toLowerCase();
  if (!FONDATORI.includes(email)) return r(403, { error: 'Solo per il fondatore.' });
  const uid = u.user.id;

  const soloPdf = q.solo_pdf === true;
  /* { prova:true }: il pacchetto vero ma SOLO all'email di chi chiama, con
     «[PROVA]» nell'oggetto. Non segna niente (né spese né registro). */
  const prova = q.prova === true;
  const lucia = await emailLucia(db);
  if (!soloPdf && !prova && !emailOk(lucia)) return r(400, { codice: 'senza_email', error: 'Manca l\'email di Lucia.' });

  if (q.tipo === 'famiglia') {
    if (!emailOk(lucia)) return r(400, { codice: 'senza_email', error: 'Manca l\'email di Lucia.' });
    return famiglia(db, uid, email, lucia, da, a, RESEND);
  }

  /* 1 dic 2026: il cuore sta in lib/pacchetto-lucia.js (lo usa anche
     lucia-mese.js, l'invio automatico del giorno 1) */
  const x = await mandaPacchetto({ db, uid, da, a, RESEND, soloPdf, prova,
    lucia: prova ? email : lucia, replyTo: email, oggettoPrima: prova ? '[PROVA] ' : '' });
  /* un mese intero mandato a mano conta nel registro: il giorno 1 non riparte */
  const mese = meseIntero(da, a);
  if (x.http === 200 && !soloPdf && !prova && mese) {
    await segnaMese(db, mese, { stato: 'mandato', origine: 'a_mano', esito: 'Mandato a mano a ' + lucia, vendite: x.body.vendite, spese: x.body.spese, mandato_il: new Date().toISOString() });
  }
  return r(x.http, x.body);
};

/* ---------- SPESE DI FAMIGLIA PER LA DICHIARAZIONE ---------- */
const CAT = { dentista: 'Dentista', mediche: 'Spese mediche', farmacia: 'Farmacia', sport: 'Sport del bambino', altro: 'Altro' };
const CHI = { io: 'Alessio', moglie: 'Moglie', figlio: 'Figlio' };
async function famiglia(db, uid, email, lucia, da, a, RESEND) {
  const { data: spese, error } = await db.from('sito_spese_famiglia')
    .select('id,data,categoria,chi,importo,note,storage_path')
    .eq('user_id', uid).is('eliminato_il', null).gte('data', da).lte('data', a).order('data', { ascending: true });
  if (error) return r(500, { error: 'Non riesco a leggere le spese.' });
  if (!spese || !spese.length) return r(400, { codice: 'vuoto', error: 'Nessuna spesa in questo periodo.' });
  const allegati = [], conRic = new Set(), fuori = []; let tot = 0;
  for (const s of spese) {
    const p = T(s.storage_path);
    if (!p || !p.startsWith(uid + '/')) continue;
    const { data: blob } = await db.storage.from(BUCKET).download(p);
    if (!blob) continue;
    const buf = Buffer.from(await blob.arrayBuffer());
    const ext = (/\.([a-z0-9]{2,4})$/i.exec(p) || [, 'pdf'])[1].toLowerCase();
    const nome = nomeFile(s.data + '_' + (CAT[s.categoria] || 'spesa') + '_' + (CHI[s.chi] || '')) + '_' + (allegati.length + 1) + '.' + ext;
    if (tot + buf.length > MAX_TOT) { fuori.push(nome); continue; }
    tot += buf.length; conRic.add(s.id);
    allegati.push({ filename: nome, content: buf.toString('base64') });
  }
  const righe = spese.map(s => '<tr><td>' + dataIt(s.data) + '</td><td><b>' + esc(CAT[s.categoria] || s.categoria) + '</b>' + (s.note ? '<br><small>' + esc(s.note) + '</small>' : '') + '</td>'
    + '<td>' + esc(CHI[s.chi] || s.chi) + '</td><td style="text-align:right">' + eur(s.importo) + '</td>'
    + '<td>' + (conRic.has(s.id) ? 'Allegata' : '<b style="color:#c62828">Manca</b>') + '</td></tr>').join('');
  const totale = spese.reduce((t, s) => t + Math.round((+s.importo || 0) * 100), 0) / 100;
  const html = '<div style="font-family:Arial,sans-serif;font-size:15px;color:#0f172a;line-height:1.5">'
    + '<p>Gentile Lucia,</p><p>ti mando le <b>spese di famiglia per la dichiarazione</b> dal <b>' + dataIt(da) + '</b> al <b>' + dataIt(a) + '</b>, con le ricevute in allegato.</p>'
    + '<table cellpadding="8" style="border-collapse:collapse;border:1px solid #e2e8f0;font-size:14px">'
    + '<tr style="background:#f1f5f9"><th align="left">Data</th><th align="left">Spesa</th><th align="left">Per chi</th><th align="right">Importo</th><th align="left">Ricevuta</th></tr>'
    + righe + '<tr><td colspan="3"><b>Totale</b></td><td style="text-align:right"><b>' + eur(totale) + '</b></td><td></td></tr></table>'
    + (fuori.length ? '<p style="color:#c62828">Alcune ricevute erano troppo pesanti per l\'email: te le mando a parte.</p>' : '')
    + '<p>Un cordiale saluto,<br>Alessio Pinto</p></div>';
  const rr = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + RESEND, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: '"Alessio Pinto - TrovaImpresa" <' + MITTENTE + '>', to: [lucia], reply_to: email,
      subject: 'Spese di famiglia per la dichiarazione dal ' + dataIt(da) + ' al ' + dataIt(a),
      html, attachments: allegati.length ? allegati : undefined
    })
  });
  const risp = await rr.json().catch(() => ({}));
  if (!rr.ok) {
    console.error('[manda-lucia] famiglia Resend', rr.status, risp && risp.message);
    if (rr.status === 429) return r(429, { codice: 'quota', error: 'Oggi le email del sito sono finite: riprova domani.' });
    return r(502, { error: 'Il servizio email non l\'ha presa: riprova fra poco.' });
  }
  await db.from('sito_spese_famiglia').update({ mandata_lucia_il: new Date().toISOString() })
    .in('id', spese.map(s => s.id)).eq('user_id', uid);
  return r(200, { ok: true, a: lucia, spese: spese.length, ricevute: allegati.length, mancano: spese.length - conRic.size });
}
