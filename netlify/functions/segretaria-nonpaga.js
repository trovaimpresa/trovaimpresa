// =====================================================================
// LA SEGRETARIA — automatismo n. 7 «Quando il cliente non paga» (14 dic 2026)
//
// All'ingresso nel gestionale, se l'interruttore «nonpaga» e' ACCESO, la
// pagina (segNonPaga in js/gest-segretaria.js) guarda le fatture scadute
// (fpCaricaAperte di «Farsi pagare») e per ognuna che tocca chiama qui:
//   Authorization: Bearer <gettone dell'impresa>
//   { fattura_id, passo: 1|2, testo }   testo = fpTesto(f, passo) di js/gest-fisco.js
//
// Qui, con le regole di sempre (copiato da segretaria-finito.js):
//   - chi chiama lo dice il gettone; la fattura deve essere sua, EMESSA,
//     non nel Cestino, con numero, e con soldi ancora da incassare
//     (colonna «resto» di gest_fatture_totali, tolti gli acconti);
//   - l'interruttore si legge dal database, non dal browser;
//   - IL PASSO LO DECIDE IL SERVER con la stessa regola della pagina
//     (passoGiusto = COPIA di segNpProssimo): se la pagina chiede un passo
//     diverso → 409, non si manda niente;
//   - il DESTINATARIO e' l'email del cliente in anagrafica, dal database;
//   - il testo arriva dalla pagina (i testi di «Farsi pagare», un posto solo)
//     ma deve contenere il numero della fattura, max 2000 caratteri, ed e'
//     mandato come testo semplice (niente html);
//   - le email partono solo dalle 8 alle 20 (ora di Roma): fuori orario
//     'orario' e la pagina riprova la volta dopo;
//   - una volta sola per fattura e passo: c'e' gia' in gest_solleciti → 'gia';
//   - mandata: riga in gest_solleciti (passo, canale email, testo) → «Farsi
//     pagare» la vede; e riga nel diario.
// Senza email: 'whatsapp' (col telefono) o 'nessun_contatto'; la riga nel
// diario una volta sola (link_id «fattura:passo»). Il passo su WhatsApp lo
// segna la pagina quando l'impresa preme «Manda su WhatsApp».
// TETTI: 20 email al giorno per impresa, 150 per tutto il sito (quota Resend).
// Gratis: l'AI non lavora.
// Risposte: { ok:true, esito:'email'|'whatsapp'|'nessun_contatto'|'orario'|'impresa'|'sito'|'quota'|'non_partita', a?, gia? }
//           { ok:false, codice:'spenta'|'non_tocca'|... }
// =====================================================================
const { createClient } = require('@supabase/supabase-js');

const MITTENTE_EMAIL = 'info@trovaimpresa.com';
const TETTO_IMPRESA = 20;
const TETTO_SITO = 150;
const AUTO = 'nonpaga';
// ⛔ COPIA di SEG_NP_SOGLIA / SEG_NP_PAUSA / segNpProssimo (js/gest-segretaria.js)
const SOGLIA = [0, 7, 15, 30];
const PAUSA = 7;
function passoGiusto(rit, p, dal) {
  rit = +rit || 0; p = +p || 0; dal = dal == null ? null : +dal;
  if (rit < SOGLIA[1] || p >= 3) return 0;
  if (p === 0) return rit >= SOGLIA[3] ? 3 : 1;
  if (dal != null && dal < PAUSA) return 0;
  const n = p + 1;
  return rit >= SOGLIA[n] ? n : 0;
}

const H = { 'Content-Type': 'application/json' };
const r = (code, body) => ({ statusCode: code, headers: H, body: JSON.stringify(body) });
function T(v) { return String(v == null ? '' : v).trim(); }
function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function pulito(s, max) { return T(s).replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').slice(0, max || 120); }
const emailOk = s => /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[a-z]{2,}$/i.test(T(s));
const uuidOk = s => /^[0-9a-f-]{36}$/i.test(T(s));
const eur = n => {
  const c = Math.round(Math.abs(+n || 0) * 100);
  const int = String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (n < 0 ? '-' : '') + int + ',' + String(c % 100).padStart(2, '0') + ' €';
};
function oraRoma(adesso) {
  const d = adesso || new Date();
  const p = {};
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hour12: false })
    .formatToParts(d).forEach(x => { p[x.type] = x.value; });
  return { giorno: p.year + '-' + p.month + '-' + p.day, ora: (+p.hour) % 24 };
}
function giorniFra(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(String(a).slice(0, 10) + 'T12:00:00Z')) / 864e5); }
function piuGiorni(ds, n) { const d = new Date(String(ds).slice(0, 10) + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function inizioGiornoRoma() {
  const ora = new Date();
  const roma = new Date(ora.toLocaleString('en-US', { timeZone: 'Europe/Rome' }));
  const diff = roma.getTime() - ora.getTime();
  const mezzanotte = new Date(roma); mezzanotte.setHours(0, 0, 0, 0);
  return new Date(mezzanotte.getTime() - diff).toISOString();
}
function corpo(testo, nomeImpresa) {
  const paragrafi = String(testo).split(/\n/).map(x => x.trim()).filter(Boolean)
    .map(x => '<p style="margin:0 0 12px;font-size:16px;line-height:1.7;color:#12233a">' + esc(x) + '</p>').join('');
  return '<!DOCTYPE html><html lang="it"><body style="margin:0;padding:0;background:#f4f7fb">'
    + '<div style="max-width:600px;margin:0 auto;padding:28px 22px;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif">'
    + '<div style="background:#fff;border-radius:14px;padding:30px 28px">' + paragrafi
    + '<div style="font-size:14px;color:#6b6470;line-height:1.6;border-top:1px solid #eee;padding-top:12px;margin-top:16px">'
    + 'Messaggio mandato dal gestionale TrovaImpresa per conto di ' + esc(nomeImpresa || 'questa impresa') + '. Per rispondere, risponda a questa email.</div>'
    + '</div></div></body></html>';
}

exports.passoGiusto = passoGiusto;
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
  const fattId = T(b.fattura_id), passo = +b.passo;
  const testo = String(b.testo == null ? '' : b.testo).replace(/\r/g, '').trim();
  if (!uuidOk(fattId) || (passo !== 1 && passo !== 2)) return r(400, { error: 'Mancano dati.' });
  if (!testo || testo.length > 2000) return r(400, { error: 'Testo non valido.' });

  const db = createClient(URL_SB, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: chi } = await db.auth.getUser(token).catch(() => ({ data: null }));
  const user = chi && chi.user;
  if (!user) return r(401, { error: 'Sessione scaduta: rientra nel gestionale.' });

  // ---- l'interruttore lo dice il database ----
  const { data: sw } = await db.from('gest_segretaria').select('acceso')
    .eq('user_id', user.id).eq('automatismo', AUTO).maybeSingle();
  if (!sw || !sw.acceso) return r(200, { ok: false, codice: 'spenta', error: 'Automatismo spento.' });

  // ---- la fattura e' sua, emessa, con soldi da incassare? ----
  const { data: f, error: fe } = await db.from('gest_fatture')
    .select('id,user_id,numero,anno,data,scadenza,stato,cliente_id,cli_nome,eliminato_il')
    .eq('id', fattId).eq('user_id', user.id).maybeSingle();
  if (fe) return r(500, { error: 'Lettura della fattura non riuscita.' });
  if (!f || f.eliminato_il || f.numero == null) return r(404, { error: 'Fattura non trovata.' });
  if (f.stato !== 'emessa') return r(409, { ok: false, codice: 'non_tocca', error: 'La fattura non è da incassare.' });
  const { data: tot } = await db.from('gest_fatture_totali').select('totale,resto,segno').eq('fattura_id', fattId).maybeSingle();
  const importo = tot && (+tot.segno || 1) > 0 ? (tot.resto != null ? (+tot.resto || 0) : (+tot.totale || 0)) : 0;
  if (!(importo > 0)) return r(409, { ok: false, codice: 'non_tocca', error: 'Non c\'è niente da incassare.' });
  const num = f.numero + '/' + (f.anno || String(f.data || '').slice(0, 4));
  if (testo.indexOf(num) < 0) return r(400, { error: 'Il testo non parla di questa fattura.' });

  // ---- il passo lo decide il server ----
  const { data: az } = await db.from('gest_azienda').select('nome,email,giorni_pagamento').eq('user_id', user.id).maybeSingle();
  const gg = (+(az && az.giorni_pagamento)) || 30;
  const roma = oraRoma();
  const scad = f.scadenza || piuGiorni(f.data, gg);
  const ritardo = giorniFra(scad, roma.giorno);
  const { data: sol, error: se } = await db.from('gest_solleciti').select('passo,inviato_il')
    .eq('user_id', user.id).eq('fattura_id', fattId).is('eliminato_il', null).order('inviato_il', { ascending: true });
  if (se) return r(500, { error: 'Lettura dei solleciti non riuscita.' });
  const fatto = (sol || []).reduce((m, s) => Math.max(m, +s.passo || 0), 0);
  const ultimo = (sol || []).length ? sol[sol.length - 1] : null;
  const dal = ultimo ? giorniFra(oraRoma(new Date(ultimo.inviato_il)).giorno, roma.giorno) : null;
  if ((sol || []).some(s => +s.passo === passo)) return r(200, { ok: true, gia: true, esito: 'email' });
  if (passoGiusto(ritardo, fatto, dal) !== passo) return r(409, { ok: false, codice: 'non_tocca', error: 'Non è il momento di questo passo.' });

  // ---- il cliente (dal database) ----
  let cli = null;
  if (f.cliente_id) {
    const { data: c } = await db.from('gest_clienti').select('nome,email,telefono,eliminato_il')
      .eq('id', f.cliente_id).eq('user_id', user.id).maybeSingle();
    if (c && !c.eliminato_il) cli = c;
  }
  const cliNome = pulito((cli && cli.nome) || f.cli_nome, 70) || 'il cliente';
  const nomePasso = passo === 1 ? 'Messaggio gentile' : 'Sollecito';
  const riga = 'fattura ' + num + ', ' + eur(importo);
  const link = fattId + ':' + passo;
  const diario = (t) => db.from('gest_segretaria_diario')
    .insert({ user_id: user.id, automatismo: AUTO, testo: pulito(t, 300), link_tipo: 'fattura', link_id: link })
    .then(x => { if (x.error) console.error('[segretaria-nonpaga] diario', x.error.message); });
  const giaDetto = async () => {
    const { data } = await db.from('gest_segretaria_diario').select('id').eq('user_id', user.id)
      .eq('automatismo', AUTO).eq('link_id', link).limit(1);
    return !!(data && data.length);
  };

  const a = T(cli && cli.email).toLowerCase();
  if (!emailOk(a)) {
    const tel = pulito(cli && cli.telefono, 30);
    const esito = tel.replace(/\D/g, '').length >= 6 ? 'whatsapp' : 'nessun_contatto';
    const gia = await giaDetto();
    if (!gia) await diario(esito === 'whatsapp'
      ? nomePasso + ' pronto per ' + cliNome + ' (' + riga + '): mandalo su WhatsApp, non ha l\'email.'
      : nomePasso + ' non mandato a ' + cliNome + ' (' + riga + '): non ha né email né telefono.');
    return r(200, { ok: true, esito, gia });
  }

  // ---- l'orario: le email ai clienti solo di giorno ----
  if (roma.ora < 8 || roma.ora >= 20) return r(200, { ok: true, esito: 'orario' });

  // ---- i tetti ----
  const da = inizioGiornoRoma();
  const [mie, tutte] = await Promise.all([
    db.from('gest_segretaria_diario').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('automatismo', AUTO).like('testo', '%per email%').gte('creato', da),
    db.from('gest_segretaria_diario').select('id', { count: 'exact', head: true }).eq('automatismo', AUTO).like('testo', '%per email%').gte('creato', da)
  ]);
  if (mie.error || tutte.error) return r(500, { error: 'Non riesco a contare le email di oggi.' });
  if ((mie.count || 0) >= TETTO_IMPRESA) return r(200, { ok: true, esito: 'impresa' });
  if ((tutte.count || 0) >= TETTO_SITO) return r(200, { ok: true, esito: 'sito' });

  const nomeImpresa = pulito(az && az.nome, 80);
  const risposte = T(az && az.email) || T(user.email);
  const daNome = (nomeImpresa || 'La tua impresa').replace(/["<>\\]/g, '').slice(0, 60);
  const rr = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + RESEND, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: '"' + daNome + '" <' + MITTENTE_EMAIL + '>',
      to: [a],
      reply_to: emailOk(risposte) ? risposte : undefined,
      subject: (passo === 2 ? 'Sollecito di pagamento' : 'Promemoria') + ' fattura n. ' + num,
      html: corpo(testo, nomeImpresa),
      text: testo
    })
  });
  const risp = await rr.json().catch(() => ({}));
  if (!rr.ok) {
    const quota = rr.status === 429 && /quota/i.test(JSON.stringify(risp));
    if (!quota) console.error('[segretaria-nonpaga] Resend', rr.status, risp && risp.message);
    return r(200, { ok: true, esito: quota ? 'quota' : 'non_partita' });
  }
  const q = await db.from('gest_solleciti').insert({ user_id: user.id, fattura_id: fattId, passo, canale: 'email', testo: testo.slice(0, 20000) }).select('id');
  if (q.error) console.error('[segretaria-nonpaga] sollecito', q.error.message);
  await diario(nomePasso + ' mandato a ' + cliNome + ' per email (' + a + '): ' + riga + ', scaduta da ' + ritardo + ' giorni.');
  return r(200, { ok: true, esito: 'email', a });
};
