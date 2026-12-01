// =====================================================================
// IL PACCHETTO DEL MESE PER LUCIA — un posto solo (1 dicembre 2026)
//
// Lo usano in DUE:
//   - manda-lucia.js   il tasto «Manda a Lucia» in gestionale-sito.html
//   - lucia-mese.js    l'invio AUTOMATICO il giorno 1 di ogni mese
// ⛔ La logica (cosa si legge, il PDF, l'email) sta SOLO qui: non copiarla.
//
// mandaPacchetto() → { http, body }: le stesse risposte di sempre del tasto.
// Registro dei mesi (sito_lucia_invii, sql/2026-12-01-lucia-invii-mese.sql):
// un mese mandato non riparte da solo una seconda volta.
// =====================================================================
const { riassuntoPdf } = require('./riassunto-lucia');

const MITTENTE = 'info@trovaimpresa.com';
const FONDATORI = ['pintoalessio@icloud.com', 'info@trovaimpresa.com'];
const BUCKET = 'gestionale-foto';
const MAX_TOT = 30 * 1024 * 1024;
const REPARTO = 'trovaimpresa';

const T = v => String(v == null ? '' : v).trim();
const esc = s => T(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dataIt = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(T(s)); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; };
const eur = n => (Math.round((+n || 0) * 100) / 100).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const PROV = { italia: 'Italia', europa: 'Europa (UE)', fuori: 'Fuori Europa' };
const nomeFile = s => T(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 80) || 'ricevuta';
const emailOk = s => /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(T(s));
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

/* ---------- date (giorno di Roma) ---------- */
function giornoRoma(d) {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d || new Date());
  const v = k => p.find(x => x.type === k).value;
  return v('year') + '-' + v('month') + '-' + v('day');
}
/* il mese PRIMA di oggi a Roma: { mese:'AAAA-MM', da, a, nome } */
function meseScorso(d) {
  const [y, m] = giornoRoma(d).split('-').map(Number);
  const yy = m === 1 ? y - 1 : y, mm = m === 1 ? 12 : m - 1;
  return periodoDelMese(yy + '-' + String(mm).padStart(2, '0'));
}
function periodoDelMese(mese) {
  const [y, m] = mese.split('-').map(Number);
  const ult = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const mm = String(m).padStart(2, '0');
  return { mese, da: y + '-' + mm + '-01', a: y + '-' + mm + '-' + String(ult).padStart(2, '0'), nome: MESI[m - 1] + ' ' + y };
}
/* da..a è un mese intero? → 'AAAA-MM', altrimenti null */
function meseIntero(da, a) {
  const m = /^(\d{4}-\d{2})-01$/.exec(T(da));
  if (!m) return null;
  return periodoDelMese(m[1]).a === T(a) ? m[1] : null;
}

/* ---------- il fondatore (per la funzione automatica: nessuno ha fatto l'accesso) ---------- */
async function trovaFondatore(db) {
  const { data: cand } = await db.from('gest_mestieri').select('id,nome,user_id').ilike('nome', REPARTO).is('eliminato_il', null);
  for (const c of (cand || [])) {
    const { data: gu } = await db.auth.admin.getUserById(c.user_id);
    const em = T(gu && gu.user && gu.user.email).toLowerCase();
    if (FONDATORI.includes(em)) return { uid: c.user_id, email: em };
  }
  return null;
}

async function emailLucia(db) {
  const { data: imp } = await db.from('sito_impostazioni').select('valore').eq('chiave', 'lucia_email').maybeSingle();
  return T(imp && imp.valore);
}

/* ---------- il registro dei mesi ---------- */
async function segnaMese(db, mese, campi) {
  const { error } = await db.from('sito_lucia_invii').upsert(Object.assign({ mese, aggiornato_il: new Date().toISOString() }, campi), { onConflict: 'mese' });
  if (error) console.error('[lucia] registro', mese, error.message);
}

/* ---------- il reparto «TrovaImpresa» di chi manda (un posto solo) ---------- */
async function repartoSito(db, uid) {
  const { data: reparti } = await db.from('gest_mestieri').select('id,nome').eq('user_id', uid).is('eliminato_il', null);
  return (reparti || []).find(x => T(x.nome).toLowerCase() === REPARTO) || null;
}

/* ---------- come sta un mese (per il promemoria del 25) ----------
   → null se manca il reparto, altrimenti { spese, vendite, daControllare, senzaRicevuta } */
async function statoMese(db, uid, da, a) {
  const rep = await repartoSito(db, uid);
  if (!rep) return null;
  const { data: spese } = await db.from('gest_fatture_fornitori').select('id,da_controllare')
    .eq('user_id', uid).eq('mestiere_id', rep.id).is('eliminato_il', null).gte('data', da).lte('data', a);
  const { data: fatt } = await db.from('gest_fatture').select('id')
    .eq('user_id', uid).eq('mestiere_id', rep.id).is('eliminato_il', null).not('numero', 'is', null).gte('data', da).lte('data', a);
  const ids = (spese || []).map(x => x.id);
  const { data: foto } = ids.length ? await db.from('gest_foto').select('spesa_id')
    .eq('user_id', uid).in('spesa_id', ids).is('eliminato_il', null) : { data: [] };
  const conRic = new Set((foto || []).map(f => f.spesa_id));
  return {
    spese: ids.length, vendite: (fatt || []).length,
    daControllare: (spese || []).filter(x => x.da_controllare).length,
    senzaRicevuta: ids.filter(id => !conRic.has(id)).length
  };
}

/* ---------- IL PACCHETTO: vendite + spese + ricevute + PDF riassunto ---------- */
// o = { db, uid, lucia, da, a, RESEND, replyTo, cc, soloPdf }
async function mandaPacchetto(o) {
  const { db, uid, da, a, RESEND } = o;
  const R = (http, body) => ({ http, body });

  const rep = await repartoSito(db, uid);
  if (!rep) return R(404, { codice: 'reparto', error: 'Reparto «TrovaImpresa» non trovato.' });

  const { data: spese, error: es } = await db.from('gest_fatture_fornitori')
    .select('id,fornitore_id,numero,data,importo,note,pagata_con,abbonamento,da_controllare')
    .eq('user_id', uid).eq('mestiere_id', rep.id).is('eliminato_il', null)
    .gte('data', da).lte('data', a).order('data', { ascending: true });
  if (es) return R(500, { codice: 'lettura', error: 'Non riesco a leggere le spese.' });

  /* le vendite: fatture emesse (con numero) del reparto, con il totale */
  const { data: fatt } = await db.from('gest_fatture').select('id,anno,numero,tipo,data,stato,cli_nome,bollo')
    .eq('user_id', uid).eq('mestiere_id', rep.id).is('eliminato_il', null).not('numero', 'is', null)
    .gte('data', da).lte('data', a).order('data', { ascending: true }).order('numero', { ascending: true });
  const vids = (fatt || []).map(f => f.id);
  const { data: tots } = vids.length ? await db.from('gest_fatture_totali').select('fattura_id,totale_documento').in('fattura_id', vids) : { data: [] };
  const TOT = {}; (tots || []).forEach(t => { TOT[t.fattura_id] = t.totale_documento; });
  const vendite = (fatt || []).map(f => ({ data: f.data, numero: f.numero, anno: f.anno, tipo: f.tipo, cliente: f.cli_nome, totale: TOT[f.id] || 0, stato: f.stato, bollo: f.bollo }));

  if ((!spese || !spese.length) && !vendite.length) return R(400, { codice: 'vuoto', error: 'Nessuna vendita e nessuna spesa in questo periodo.' });

  const fids = [...new Set(spese.map(s => s.fornitore_id).filter(Boolean))];
  const { data: forn } = fids.length ? await db.from('gest_fornitori').select('id,nome,piva,provenienza').in('id', fids) : { data: [] };
  const F = {}; (forn || []).forEach(f => { F[f.id] = f; });
  const ids = spese.map(s => s.id);
  const { data: foto } = ids.length ? await db.from('gest_foto').select('spesa_id,storage_path,nome_file')
    .eq('user_id', uid).in('spesa_id', ids).is('eliminato_il', null) : { data: [] };

  /* le fatture elettroniche ricevute (fornitori italiani): solo nell'elenco */
  const { data: sdi } = await db.from('gest_fatture_ricevute').select('fornitore_nome,numero,data,importo')
    .eq('user_id', uid).gte('data', da).lte('data', a).order('data', { ascending: true });

  /* IL RIASSUNTO IN PDF (in cima) */
  const { data: az } = await db.from('gest_azienda').select('nome,piva,cod_fiscale').eq('user_id', uid).maybeSingle();
  const fotoDi = new Set((foto || []).map(f => f.spesa_id));
  const pdf = Buffer.from(await riassuntoPdf({
    da, a, azienda: az || {}, vendite, sdi: sdi || [],
    spese: spese.map(s => { const f = F[s.fornitore_id] || {}; return { data: s.data, fornitore: f.nome, piva: f.piva, provenienza: f.provenienza, importo: s.importo, ricevuta: fotoDi.has(s.id), da_controllare: !!s.da_controllare }; })
  }));
  const nomePdf = '00_Riassunto_TrovaImpresa_' + da + '_' + a + '.pdf';
  if (o.soloPdf) return R(200, { ok: true, nome: nomePdf, pdf: pdf.toString('base64') });

  // le ricevute: si scaricano dal deposito e si attaccano (dopo il riassunto)
  const allegati = [{ filename: nomePdf, content: pdf.toString('base64') }]; const fuori = []; const conRic = new Set(); let tot = pdf.length;
  for (const f of (foto || [])) {
    const p = T(f.storage_path);
    if (!p.startsWith(uid + '/')) continue;
    const { data: blob } = await db.storage.from(BUCKET).download(p);
    if (!blob) continue;
    const buf = Buffer.from(await blob.arrayBuffer());
    const s = spese.find(x => x.id === f.spesa_id);
    const forNome = s && F[s.fornitore_id] ? F[s.fornitore_id].nome : 'spesa';
    const ext = (/\.([a-z0-9]{2,4})$/i.exec(p) || [, 'pdf'])[1].toLowerCase();
    const nome = nomeFile((s ? s.data : '') + '_' + forNome) + '_' + allegati.length + '.' + ext;
    if (tot + buf.length > MAX_TOT) { fuori.push(nome); continue; }
    tot += buf.length; conRic.add(f.spesa_id);
    allegati.push({ filename: nome, content: buf.toString('base64') });
  }

  const righe = spese.map(s => {
    const f = F[s.fornitore_id] || {};
    return '<tr><td>' + dataIt(s.data) + '</td><td><b>' + esc(f.nome || '—') + '</b>' + (f.piva ? '<br><small>' + esc(f.piva) + '</small>' : '') + '</td>'
      + '<td>' + esc(PROV[f.provenienza] || 'Da indicare') + '</td><td style="text-align:right">' + eur(s.importo) + '</td>'
      + '<td>' + (conRic.has(s.id) ? 'Allegata' : '<b style="color:#c62828">Manca</b>') + '</td></tr>';
  }).join('');
  const totale = spese.reduce((t, s) => t + Math.round((+s.importo || 0) * 100), 0) / 100;
  const totV = vendite.reduce((t, v) => t + Math.round((+v.totale || 0) * 100), 0) / 100;
  const venditeHtml = '<p style="margin:18px 0 6px"><b>Vendite (fatture emesse)</b></p>'
    + (vendite.length
      ? '<table cellpadding="8" style="border-collapse:collapse;border:1px solid #e2e8f0;font-size:14px">'
        + '<tr style="background:#f1f5f9"><th align="left">Data</th><th align="left">Numero</th><th align="left">Cliente</th><th align="left">Stato</th><th align="right">Totale</th></tr>'
        + vendite.map(v => '<tr><td>' + dataIt(v.data) + '</td><td>' + (v.tipo === 'nota_credito' ? 'NC ' : '') + esc(v.numero) + '/' + esc(v.anno) + (+v.bollo > 0 ? ' (bollo)' : '') + '</td><td>' + esc(v.cliente || '—') + '</td>'
          + '<td>' + (v.stato === 'pagata' ? 'Pagata' : 'Da incassare') + '</td><td style="text-align:right">' + eur(v.totale) + '</td></tr>').join('')
        + '<tr><td colspan="4"><b>Totale</b></td><td style="text-align:right"><b>' + eur(totV) + '</b></td></tr></table>'
      : '<p>Nessuna fattura emessa in questo periodo.</p>');
  const sdiHtml = (sdi && sdi.length)
    ? '<p style="margin:22px 0 6px"><b>Fatture elettroniche arrivate dallo SDI</b> (le trovi già nel cassetto fiscale):</p><ul>'
      + sdi.map(x => '<li>' + dataIt(x.data) + ' · ' + esc(x.fornitore_nome) + ' · n. ' + esc(x.numero) + ' · ' + eur(x.importo) + '</li>').join('') + '</ul>'
    : '';
  const html = '<div style="font-family:Arial,sans-serif;font-size:15px;color:#0f172a;line-height:1.5">'
    + '<p>Gentile Lucia,</p><p>ti mando vendite e spese di TrovaImpresa dal <b>' + dataIt(da) + '</b> al <b>' + dataIt(a) + '</b>. Il primo allegato è il riassunto in PDF, poi le ricevute.</p>'
    + venditeHtml
    + '<p style="margin:18px 0 6px"><b>Spese</b></p>'
    + (!spese.length ? '<p>Nessuna spesa in questo periodo.</p>' : '<table cellpadding="8" style="border-collapse:collapse;border:1px solid #e2e8f0;font-size:14px">'
    + '<tr style="background:#f1f5f9"><th align="left">Data</th><th align="left">Fornitore</th><th align="left">Provenienza</th><th align="right">Importo</th><th align="left">Ricevuta</th></tr>'
    + righe + '<tr><td colspan="3"><b>Totale</b></td><td style="text-align:right"><b>' + eur(totale) + '</b></td><td></td></tr></table>')
    + (fuori.length ? '<p style="color:#c62828">Alcune ricevute erano troppo pesanti per l\'email: te le mando a parte.</p>' : '')
    + sdiHtml
    + '<p>Un cordiale saluto,<br>Alessio Pinto · TrovaImpresa.com</p></div>';

  const corpo = {
    from: '"Alessio Pinto - TrovaImpresa" <' + MITTENTE + '>',
    to: [o.lucia], reply_to: o.replyTo || MITTENTE,
    subject: (o.oggettoPrima || '') + 'Vendite e spese TrovaImpresa dal ' + dataIt(da) + ' al ' + dataIt(a),
    html, attachments: allegati
  };
  if (o.cc && T(o.cc).toLowerCase() !== T(o.lucia).toLowerCase()) corpo.cc = [o.cc];
  const rr = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + RESEND, 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo)
  });
  const risp = await rr.json().catch(() => ({}));
  if (!rr.ok) {
    console.error('[lucia] Resend', rr.status, risp && risp.message);
    if (rr.status === 429) return R(429, { codice: 'quota', error: 'Oggi le email del sito sono finite: riprova domani.' });
    return R(502, { codice: 'resend', error: 'Il servizio email non l\'ha presa: riprova fra poco.' });
  }
  let segnate = 0;
  if (!o.prova && ids.length) {
    const { data: seg } = await db.from('gest_fatture_fornitori').update({ mandata_lucia_il: new Date().toISOString() })
      .in('id', ids).eq('user_id', uid).select('id');
    segnate = (seg || []).length;
  }
  return R(200, { ok: true, a: o.lucia, vendite: vendite.length, spese: spese.length, ricevute: allegati.length - 1, mancano: spese.length - conRic.size, segnate, id_email: risp && risp.id });
}

module.exports = { mandaPacchetto, repartoSito, statoMese, trovaFondatore, emailLucia, segnaMese, meseScorso, periodoDelMese, meseIntero, giornoRoma, emailOk, FONDATORI, MITTENTE, MESI };
