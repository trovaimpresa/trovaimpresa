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
// (lib/riassunto-lucia.js). Con { solo_pdf:true } non manda niente: rende il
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
const { riassuntoPdf } = require('./lib/riassunto-lucia');

const MITTENTE = 'info@trovaimpresa.com';
const FONDATORI = ['pintoalessio@icloud.com', 'info@trovaimpresa.com'];
const BUCKET = 'gestionale-foto';
const MAX_TOT = 30 * 1024 * 1024;
const REPARTO = 'trovaimpresa';

const H = { 'Content-Type': 'application/json' };
const r = (c, b) => ({ statusCode: c, headers: H, body: JSON.stringify(b) });
const T = v => String(v == null ? '' : v).trim();
const esc = s => T(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dataOk = s => /^\d{4}-\d{2}-\d{2}$/.test(T(s));
const dataIt = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(T(s)); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; };
const eur = n => (Math.round((+n || 0) * 100) / 100).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const PROV = { italia: 'Italia', europa: 'Europa (UE)', fuori: 'Fuori Europa' };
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
  const { data: imp } = await db.from('sito_impostazioni').select('valore').eq('chiave', 'lucia_email').maybeSingle();
  const lucia = T(imp && imp.valore);
  if (!soloPdf && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(lucia)) return r(400, { codice: 'senza_email', error: 'Manca l\'email di Lucia.' });

  if (q.tipo === 'famiglia') return famiglia(db, uid, email, lucia, da, a, RESEND);

  const { data: reparti } = await db.from('gest_mestieri').select('id,nome').eq('user_id', uid).is('eliminato_il', null);
  const rep = (reparti || []).find(x => T(x.nome).toLowerCase() === REPARTO);
  if (!rep) return r(404, { error: 'Reparto «TrovaImpresa» non trovato.' });

  const { data: spese, error: es } = await db.from('gest_fatture_fornitori')
    .select('id,fornitore_id,numero,data,importo,note,pagata_con,abbonamento,da_controllare')
    .eq('user_id', uid).eq('mestiere_id', rep.id).is('eliminato_il', null)
    .gte('data', da).lte('data', a).order('data', { ascending: true });
  if (es) return r(500, { error: 'Non riesco a leggere le spese.' });

  /* le vendite: fatture emesse (con numero) del reparto, con il totale */
  const { data: fatt } = await db.from('gest_fatture').select('id,anno,numero,tipo,data,stato,cli_nome,bollo')
    .eq('user_id', uid).eq('mestiere_id', rep.id).is('eliminato_il', null).not('numero', 'is', null)
    .gte('data', da).lte('data', a).order('data', { ascending: true }).order('numero', { ascending: true });
  const vids = (fatt || []).map(f => f.id);
  const { data: tots } = vids.length ? await db.from('gest_fatture_totali').select('fattura_id,totale_documento').in('fattura_id', vids) : { data: [] };
  const TOT = {}; (tots || []).forEach(t => { TOT[t.fattura_id] = t.totale_documento; });
  const vendite = (fatt || []).map(f => ({ data: f.data, numero: f.numero, anno: f.anno, tipo: f.tipo, cliente: f.cli_nome, totale: TOT[f.id] || 0, stato: f.stato, bollo: f.bollo }));

  if ((!spese || !spese.length) && !vendite.length) return r(400, { codice: 'vuoto', error: 'Nessuna vendita e nessuna spesa in questo periodo.' });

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
  if (soloPdf) return r(200, { ok: true, nome: nomePdf, pdf: pdf.toString('base64') });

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

  const rr = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + RESEND, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: '"Alessio Pinto - TrovaImpresa" <' + MITTENTE + '>',
      to: [lucia], reply_to: email,
      subject: 'Vendite e spese TrovaImpresa dal ' + dataIt(da) + ' al ' + dataIt(a),
      html, attachments: allegati
    })
  });
  const risp = await rr.json().catch(() => ({}));
  if (!rr.ok) {
    console.error('[manda-lucia] Resend', rr.status, risp && risp.message);
    if (rr.status === 429) return r(429, { codice: 'quota', error: 'Oggi le email del sito sono finite: riprova domani.' });
    return r(502, { error: 'Il servizio email non l\'ha presa: riprova fra poco.' });
  }
  const { data: seg } = ids.length ? await db.from('gest_fatture_fornitori').update({ mandata_lucia_il: new Date().toISOString() })
    .in('id', ids).eq('user_id', uid).select('id') : { data: [] };
  return r(200, { ok: true, a: lucia, vendite: vendite.length, spese: spese.length, ricevute: allegati.length - 1, mancano: spese.length - conRic.size, segnate: (seg || []).length });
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
