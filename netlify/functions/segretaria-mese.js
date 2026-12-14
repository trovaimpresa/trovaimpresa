// =====================================================================
// LA SEGRETARIA — automatismo n. 6 «A fine mese» (13 dic 2026)
//
// Dal 1° del mese, la prima volta che l'impresa apre il gestionale con
// l'interruttore «mese» acceso (o tocca «Manda adesso il riassunto»), la
// pagina chiama qui:
//   Authorization: Bearer <gettone dell'impresa>
//   { mese:'AAAA-MM', tasse:[{d,cosa,imp}] }
// Il mese deve essere QUELLO PRIMA di oggi (ora di Roma): niente altri mesi.
//
// Le ENTRATE e le SPESE le legge qui dal database (non dal browser):
//   - entrate = fatture PAGATE in quel mese (data_pagata), gest_fatture +
//     nol_fatture, importo = totale della vista gest_fatture_totali
//     (lo stesso dell'email di «Quando il cliente paga»);
//   - spese = le stesse 4 fonti di «Le tue tasse» (ftSpese in
//     js/gest-fisco-tasse.js): gest_spese, movimenti «spesa» delle carte
//     senza fattura del fornitore, pieni pagati senza carta, fatture dei
//     fornitori. Foto = gest_foto.gest_spesa_id (spese) e gest_foto.spesa_id
//     (fatture dei fornitori), link firmato 30 giorni.
// Le TASSE IN ARRIVO le calcola la pagina (ftScadenze, «Le tue tasse"):
//   qui si puliscono e si tengono solo quelle dei prossimi 3 mesi.
//
// UNA VOLTA SOLA per mese: nel diario link_tipo 'mese', link_id 'AAAA-MM'.
// Senza email della commercialista: una riga nel diario, una volta sola.
// Mese vuoto (niente entrate e niente spese): nessuna email a vuoto.
// TETTO: 150 email al giorno per tutto il sito (pagato+scontrino+mese).
// Risposte: { ok:true, a, mese, entrate, spese, tasse, testo } ·
//           { ok:true, gia:true } · { ok:false, codice:'spenta'|'senza_email'|'vuoto'|'sito'|'quota', error }
// =====================================================================
const { createClient } = require('@supabase/supabase-js');

const MITTENTE_EMAIL = 'info@trovaimpresa.com';
const BUCKET = 'gestionale-foto';
const TETTO_SITO = 150;
const DURATA = 30 * 24 * 3600;           // link delle foto: 30 giorni
const AUTO = 'mese';
const EMAIL_AUTO = ['pagato', 'scontrino', 'mese'];
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

const H = { 'Content-Type': 'application/json' };
const r = (code, body) => ({ statusCode: code, headers: H, body: JSON.stringify(body) });
function T(v) { return String(v == null ? '' : v).trim(); }
function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function pulito(s, max) { return T(s).replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').slice(0, max || 120); }
const emailOk = s => /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[a-z]{2,}$/i.test(T(s));
// a mano: toLocaleString('it-IT') scrive «1220,00» (senza punto sotto 10.000)
const eur = n => {
  const c = Math.round(Math.abs(+n || 0) * 100);
  const int = String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return ((+n || 0) < 0 && c ? '-' : '') + int + ',' + String(c % 100).padStart(2, '0') + ' €';
};
// soldi: ogni importo a 2 decimali PRIMA di sommare (si somma quello che si stampa)
const c2 = n => Math.round((+n || 0) * 100) / 100;
const somma = a => Math.round(a.reduce((s, x) => s + Math.round(c2(x.importo) * 100), 0)) / 100;
function giorno(s, conAnno) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(T(s)); if (!m) return '';
  return (+m[3] === 1 ? '1°' : +m[3]) + ' ' + MESI[+m[2] - 1] + (conAnno ? ' ' + m[1] : '');
}
/* «il 4 novembre» ma «l'8 novembre», «l'11 novembre» */
function ilGiorno(s, conAnno) { const g = giorno(s, conAnno); return (/^(8|11) /.test(g) ? 'l\'' : 'il ') + g; }
function oggiRoma() { return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }); }
function mesePrima(oggi) {
  const y = +oggi.slice(0, 4), m = +oggi.slice(5, 7);
  return m === 1 ? (y - 1) + '-12' : y + '-' + String(m - 1).padStart(2, '0');
}
function piuGiorni(ds, n) { const d = new Date(ds + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function inizioGiornoRoma() {
  const ora = new Date();
  const roma = new Date(ora.toLocaleString('en-US', { timeZone: 'Europe/Rome' }));
  const diff = roma.getTime() - ora.getTime();
  const mezzanotte = new Date(roma); mezzanotte.setHours(0, 0, 0, 0);
  return new Date(mezzanotte.getTime() - diff).toISOString();
}
/* le tasse dalla pagina: solo date vere dei prossimi 3 mesi, testi corti, al massimo 10 */
function pulisciTasse(lista, oggi) {
  const fino = piuGiorni(oggi, 92);
  return (Array.isArray(lista) ? lista : []).map(x => ({
    d: T(x && x.d).slice(0, 10), cosa: pulito(x && x.cosa, 140),
    imp: x && x.imp != null && isFinite(+x.imp) && +x.imp > 0 ? c2(x.imp) : null
  })).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x.d) && x.d >= oggi && x.d <= fino && x.cosa)
    .sort((a, b) => a.d < b.d ? -1 : 1).slice(0, 10);
}

function corpo({ nomeImpresa, commNome, meseNome, entrate, spese, tasse, senzaProfilo }) {
  const p = t => '<p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:#12233a">' + t + '</p>';
  const tit = (ic, t, tot) => '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-bottom:2px solid #0a2a4d;margin:26px 0 4px"><tr>'
    + '<td style="font-size:18px;font-weight:800;color:#0a2a4d;padding-bottom:6px">' + ic + ' ' + t + '</td>'
    + '<td align="right" style="font-size:18px;font-weight:800;color:#0a2a4d;white-space:nowrap;padding-bottom:6px">' + tot + '</td></tr></table>';
  const riga = (a, b, sotto) => '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-bottom:1px solid #eef1f5"><tr>'
    + '<td style="padding:10px 0 0;font-size:16px;color:#12233a;font-weight:700">' + a + '</td>'
    + '<td align="right" valign="top" style="padding:10px 0 0 12px;font-size:16px;color:#12233a;white-space:nowrap">' + b + '</td></tr>'
    + '<tr><td colspan="2" style="padding:2px 0 10px;font-size:14px;color:#6b6470">' + sotto + '</td></tr></table>';
  const nota = t => '<div style="font-size:14px;color:#6b6470;margin:8px 0 4px">' + t + '</div>';
  let h = '<!DOCTYPE html><html lang="it"><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0;background:#f4f7fb">'
    + '<div style="max-width:600px;margin:0 auto;padding:28px 14px;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif">'
    + '<div style="background:#fff;border-radius:14px;padding:28px 22px">'
    + (nomeImpresa ? '<div style="font-size:22px;font-weight:800;color:#0a2a4d;margin-bottom:22px">' + esc(nomeImpresa) + '</div>' : '')
    + p('Gentile' + (commNome ? ' ' + esc(commNome) : '') + ',')
    + p('le mando il riassunto di <b>' + esc(meseNome) + '</b>: le fatture incassate, le spese con le foto e le tasse in arrivo.');
  h += tit('💶', 'Entrate', eur(entrate.tot));
  h += entrate.righe.length
    ? entrate.righe.map(e => riga(esc(e.cliente || 'Cliente'), eur(e.importo), esc(e.cosa) + ' · pagata ' + esc(ilGiorno(e.pagata)))).join('')
    : nota('Nessuna fattura pagata in questo mese.');
  h += tit('🧾', 'Spese', eur(spese.tot));
  h += spese.righe.length
    ? spese.righe.map(s => riga(esc(s.cosa), eur(s.importo), esc(giorno(s.data)) + (s.dove ? ' · ' + esc(s.dove) : '')
        + (s.link ? ' · <a href="' + esc(s.link) + '" style="color:#0066ff;font-weight:700">Vedi la foto</a>'
          : s.serveFoto ? ' · <span style="color:#9b1c1c;font-weight:700">senza foto</span>' : ''))).join('')
      + nota('Le foto si aprono per 30 giorni. Le fatture elettroniche le trova anche nel cassetto fiscale.')
    : nota('Nessuna spesa segnata in questo mese.');
  h += tit('📅', 'Tasse in arrivo', '');
  h += tasse.length
    ? tasse.map(t => riga(esc(t.cosa), t.imp != null ? eur(t.imp) : '—', 'Entro ' + esc(ilGiorno(t.d, true)))).join('')
      + nota('Cifre calcolate dal gestionale sugli incassi: da controllare.')
    : nota(senzaProfilo ? 'Le tasse in arrivo non ci sono: l\'impresa non ha ancora compilato il profilo fiscale nel gestionale.' : 'Nessuna scadenza nei prossimi 3 mesi.');
  h += '<div style="height:12px"></div>'
    + p('Un cordiale saluto' + (nomeImpresa ? ',<br><b>' + esc(nomeImpresa) + '</b>' : '.'))
    + '<div style="font-size:14px;color:#6b6470;line-height:1.6;border-top:1px solid #eee;padding-top:12px;margin-top:8px">'
    + 'Mandata da Emilia, la segretaria del gestionale TrovaImpresa, per conto di ' + esc(nomeImpresa || 'questa impresa') + '. '
    + 'Per rispondere, risponda a questa email.</div>'
    + '</div></div></body></html>';
  return h;
}

/* entrate e spese del mese, dal database (con la chiave di servizio, filtrate per utente) */
async function leggiMese(db, uid, mese) {
  // ⛔ niente «-31»: il 31 novembre non esiste e Postgres rifiuta la data. Si usa «prima del 1° del mese dopo».
  const da = mese + '-01';
  const y = +mese.slice(0, 4), m = +mese.slice(5, 7);
  const dopo = (m === 12 ? (y + 1) + '-01' : y + '-' + String(m + 1).padStart(2, '0')) + '-01';
  const [rF, rN, rS, rC, rR, rFF] = await Promise.all([
    db.from('gest_fatture').select('id,numero,anno,tipo,data,data_pagata,cli_nome').eq('user_id', uid)
      .eq('stato', 'pagata').is('eliminato_il', null).gte('data_pagata', da).lt('data_pagata', dopo),
    db.from('nol_fatture').select('id,numero,data,pagata_il,cliente,totale').eq('user_id', uid)
      .eq('stato', 'pagata').is('eliminato_il', null).gte('pagata_il', da).lt('pagata_il', dopo),
    db.from('gest_spese').select('id,descrizione,importo,data,lavoro_id,fornitore_id').eq('user_id', uid)
      .is('eliminato_il', null).gte('data', da).lt('data', dopo),
    db.from('gest_carte_movimenti').select('id,tipo,importo,causale,data,created_at,fattura_forn_id,lavoro_id').eq('user_id', uid)
      .eq('tipo', 'spesa').is('fattura_forn_id', null).gte('created_at', piuGiorni(da, -40)),
    db.from('gest_rifornimenti').select('id,importo,data,distributore,movimento_id,mezzo_id').eq('user_id', uid)
      .is('movimento_id', null).gte('data', da).lt('data', dopo),
    db.from('gest_fatture_fornitori').select('id,numero,importo,data,fornitore_id,lavoro_id').eq('user_id', uid)
      .is('eliminato_il', null).gte('data', da).lt('data', dopo)
  ]);
  const err = [rF, rN, rS, rC, rR, rFF].find(x => x.error);
  if (err) throw new Error(err.error.message);
  const F = rF.data || [];
  const tot = {};
  if (F.length) {
    const { data: t, error } = await db.from('gest_fatture_totali').select('fattura_id,totale').in('fattura_id', F.map(f => f.id));
    if (error) throw new Error(error.message);
    (t || []).forEach(x => { tot[x.fattura_id] = +x.totale || 0; });
  }
  const entrate = F.map(f => ({
    cliente: pulito(f.cli_nome, 80), importo: c2(tot[f.id]), pagata: f.data_pagata,
    cosa: (f.tipo === 'nota_credito' ? 'Nota di credito ' : 'Fattura ') + (f.numero ? (+f.numero || f.numero) + '/' + (f.anno || T(f.data).slice(0, 4)) : '')
  })).concat((rN.data || []).map(n => ({
    cliente: pulito(n.cliente, 80), importo: c2(n.totale), pagata: n.pagata_il,
    cosa: 'Fattura noleggio ' + T(n.numero)
  }))).sort((x, y) => T(x.pagata) < T(y.pagata) ? 1 : -1);   // in cima le ultime

  // nomi: lavori, fornitori, mezzi
  const S = rS.data || [], C = (rC.data || []).filter(m => { const d = T(m.data || T(m.created_at).slice(0, 10)); return d >= da && d < dopo; });
  const R = rR.data || [], FF = rFF.data || [];
  const idLav = [...new Set(S.concat(C, FF).map(x => x.lavoro_id).filter(Boolean))];
  const idFor = [...new Set(S.concat(FF).map(x => x.fornitore_id).filter(Boolean))];
  const idMez = [...new Set(R.map(x => x.mezzo_id).filter(Boolean))];
  // ⛔ 14 dic 2026: la foto di una spesa (gest_spese, scontrino n. 2) sta in
  //    gest_foto.gest_spesa_id; quella di una fattura del fornitore in
  //    gest_foto.spesa_id (che punta a gest_fatture_fornitori).
  const idFotoS = S.map(x => x.id), idFotoF = FF.map(x => x.id);
  const [lv, fo, mz, ft, ftS] = await Promise.all([
    idLav.length ? db.from('gest_lavori').select('id,descrizione,dove').eq('user_id', uid).in('id', idLav) : { data: [] },
    idFor.length ? db.from('gest_fornitori').select('id,nome').eq('user_id', uid).in('id', idFor) : { data: [] },
    idMez.length ? db.from('gest_mezzi').select('id,nome,targa').eq('user_id', uid).in('id', idMez) : { data: [] },
    idFotoF.length ? db.from('gest_foto').select('spesa_id,storage_path,created_at').eq('user_id', uid).in('spesa_id', idFotoF).is('eliminato_il', null).order('created_at', { ascending: false }) : { data: [] },
    idFotoS.length ? db.from('gest_foto').select('gest_spesa_id,storage_path,created_at').eq('user_id', uid).in('gest_spesa_id', idFotoS).is('eliminato_il', null).order('created_at', { ascending: false }) : { data: [] }
  ]);
  const nome = (rows, id, f) => { const x = (rows.data || []).find(y => y.id === id); return x ? f(x) : ''; };
  const lavN = id => pulito(nome(lv, id, x => x.descrizione || x.dove), 60);
  const forN = id => pulito(nome(fo, id, x => x.nome), 60);
  const mezN = id => pulito(nome(mz, id, x => x.nome || x.targa), 40);
  const foto = {};
  (ft.data || []).forEach(x => { if (!foto[x.spesa_id] && T(x.storage_path).startsWith(uid + '/')) foto[x.spesa_id] = x.storage_path; });
  (ftS.data || []).forEach(x => { if (!foto[x.gest_spesa_id] && T(x.storage_path).startsWith(uid + '/')) foto[x.gest_spesa_id] = x.storage_path; });

  const spese = []
    .concat(S.map(s => ({ id: s.id, cosa: pulito(s.descrizione || forN(s.fornitore_id) || 'Spesa', 90), importo: c2(s.importo), data: s.data, dove: lavN(s.lavoro_id), serveFoto: true })))
    .concat(C.map(m => ({ id: null, cosa: pulito(m.causale || 'Spesa con la carta', 90), importo: c2(m.importo), data: m.data || T(m.created_at).slice(0, 10), dove: lavN(m.lavoro_id) || 'pagata con la carta' })))
    .concat(R.map(x => ({ id: null, cosa: 'Carburante' + (x.distributore ? ' — ' + pulito(x.distributore, 50) : ''), importo: c2(x.importo), data: x.data, dove: mezN(x.mezzo_id) })))
    .concat(FF.map(f => ({ id: f.id, cosa: 'Fattura ' + (forN(f.fornitore_id) || 'del fornitore') + (f.numero ? ' n. ' + pulito(f.numero, 20) : ''), importo: c2(f.importo), data: f.data, dove: lavN(f.lavoro_id) })))
    .sort((x, y) => T(x.data) < T(y.data) ? 1 : -1);    // in cima le ultime
  spese.forEach(s => { s.percorso = s.id ? foto[s.id] || null : null; });
  return { entrate, spese };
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

  const oggi = oggiRoma(), mese = mesePrima(oggi);
  if (T(b.mese) !== mese) return r(400, { error: 'Si può mandare solo il mese scorso.' });
  const meseNome = MESI[+mese.slice(5, 7) - 1] + ' ' + mese.slice(0, 4);

  const db = createClient(URL_SB, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: chi } = await db.auth.getUser(token).catch(() => ({ data: null }));
  const user = chi && chi.user;
  if (!user) return r(401, { error: 'Sessione scaduta: rientra nel gestionale.' });
  const diario = testo => db.from('gest_segretaria_diario')
    .insert({ user_id: user.id, automatismo: AUTO, testo: pulito(testo, 300), link_tipo: 'mese', link_id: mese })
    .then(x => { if (x.error) console.error('[segretaria-mese] diario', x.error.message); });

  // ---- l'interruttore lo dice il database ----
  const { data: sw } = await db.from('gest_segretaria').select('acceso').eq('user_id', user.id).eq('automatismo', AUTO).maybeSingle();
  if (!sw || !sw.acceso) return r(200, { ok: false, codice: 'spenta', error: 'Automatismo spento.' });

  // ---- una volta sola per mese (anche il «non l'ho mandato») ----
  const { data: gia } = await db.from('gest_segretaria_diario').select('id,testo')
    .eq('user_id', user.id).eq('automatismo', AUTO).eq('link_id', mese).order('creato', { ascending: false }).limit(5);
  const giaMandato = (gia || []).some(x => /alla commercialista \(/.test(x.testo));
  if (giaMandato) return r(200, { ok: true, gia: true, mese });

  const Mese = meseNome.charAt(0).toUpperCase() + meseNome.slice(1);
  const { data: az } = await db.from('gest_azienda').select('nome,email,comm_email,comm_nome').eq('user_id', user.id).maybeSingle();
  const a = T(az && az.comm_email).toLowerCase();
  if (!emailOk(a)) {
    if (!(gia || []).some(x => /manca la sua email/.test(x.testo))) await diario('Riassunto di ' + meseNome + ': non l\'ho mandato alla commercialista, manca la sua email.');
    return r(200, { ok: false, codice: 'senza_email', error: 'Manca l\'email della commercialista.', mese });
  }

  let M;
  try { M = await leggiMese(db, user.id, mese); }
  catch (e) { console.error('[segretaria-mese] lettura', e.message); return r(500, { error: 'Non riesco a leggere i conti del mese: riprova.' }); }
  const entTot = somma(M.entrate), spTot = somma(M.spese);
  if (!M.entrate.length && !M.spese.length) {
    if (!(gia || []).some(x => /niente da mandare/.test(x.testo))) await diario(Mese + ': nessuna fattura pagata e nessuna spesa, niente da mandare alla commercialista.');
    return r(200, { ok: false, codice: 'vuoto', error: 'Mese vuoto.', mese });
  }
  const tasse = pulisciTasse(b.tasse, oggi);
  const senzaProfilo = !!b.senza_profilo;

  // ---- il tetto del sito ----
  const da = inizioGiornoRoma();
  const tutte = await db.from('gest_segretaria_diario').select('id', { count: 'exact', head: true }).in('automatismo', EMAIL_AUTO).gte('creato', da);
  if (tutte.error) return r(500, { error: 'Non riesco a contare le email di oggi.' });
  if ((tutte.count || 0) >= TETTO_SITO) return r(200, { ok: false, codice: 'sito', error: 'Oggi le email del sito sono finite: riprovo domani.', mese });

  // ---- i link delle foto (30 giorni) ----
  for (const s of M.spese) {
    if (!s.percorso) continue;
    const { data: su } = await db.storage.from(BUCKET).createSignedUrl(s.percorso, DURATA).catch(() => ({ data: null }));
    s.link = su && su.signedUrl || null;
  }
  const nomeImpresa = pulito(az && az.nome, 80);
  const commNome = pulito(az && az.comm_nome, 60);
  const risposte = T(az && az.email) || T(user.email);
  const daNome = (nomeImpresa || 'La tua impresa').replace(/["<>\\]/g, '').slice(0, 60);

  const rr = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + RESEND, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: '"' + daNome + '" <' + MITTENTE_EMAIL + '>',
      to: [a],
      reply_to: emailOk(risposte) ? risposte : undefined,
      subject: 'Riassunto di ' + meseNome + (nomeImpresa ? ' — ' + nomeImpresa : ''),
      html: corpo({ nomeImpresa, commNome, meseNome, entrate: { righe: M.entrate, tot: entTot }, spese: { righe: M.spese, tot: spTot }, tasse, senzaProfilo })
    })
  });
  const risp = await rr.json().catch(() => ({}));
  if (!rr.ok) {
    if (rr.status === 429 && /quota/i.test(JSON.stringify(risp))) return r(200, { ok: false, codice: 'quota', error: 'Oggi le email del sito sono finite: riprovo domani.', mese });
    console.error('[segretaria-mese] Resend', rr.status, risp && risp.message);
    return r(502, { error: 'Il servizio email non l\'ha preso: riprova fra poco.' });
  }
  const senza = M.spese.filter(s => s.serveFoto && !s.link);
  const conFoto = M.spese.filter(s => s.link).length;
  const plur = (n, uno, tanti) => n + ' ' + (n === 1 ? uno : tanti);
  const testo = 'Riassunto di ' + meseNome + ' alla commercialista (' + a + '): ' + plur(M.entrate.length, 'fattura pagata', 'fatture pagate') + ' (' + eur(entTot) + '), '
    + plur(M.spese.length, 'spesa', 'spese') + ' (' + eur(spTot) + '), ' + plur(tasse.length, 'tassa in arrivo', 'tasse in arrivo') + '.';
  await diario(testo);
  return r(200, {
    ok: true, a, mese, testo,
    entrate: { n: M.entrate.length, tot: entTot },
    spese: { n: M.spese.length, tot: spTot, conFoto, senza: senza.slice(0, 8).map(s => ({ cosa: s.cosa, data: s.data, importo: s.importo })), senzaN: senza.length },
    tasse
  });
};
exports._corpo = corpo;
exports._pulisciTasse = pulisciTasse;
exports._mesePrima = mesePrima;
exports._leggiMese = leggiMese;
