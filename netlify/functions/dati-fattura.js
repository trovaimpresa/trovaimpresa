// =====================================================================
// DATI PER LA FATTURA, DAL LINK — 1 dicembre 2026
//
// La chiama dati-fattura.html?t=<token>. Il token e' fatture_pubblicita.token_dati
// (lo manda lib/fattura-pubblicita.js nell'email all'impresa senza dati).
//   GET  ?t=  → nome, importo, data e quello che sappiamo gia' dell'impresa
//   POST {t, dati} → controlla, salva in dati_fatturazione (impresa_id della
//        riga, MAI uno scritto da fuori) e sveglia le fatture rimaste in attesa.
// ⛔ Il link vale solo finche' l'impresa non ha dati: dopo dice «gia' ricevuti».
// =====================================================================
const { createClient } = require('@supabase/supabase-js');
const FP = require('./lib/fattura-pubblicita');

function db() {
  const URL = (process.env.SUPABASE_URL || '').trim();
  const KEY = (process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE || '').trim();
  return createClient(URL, KEY, { auth: { persistSession: false } });
}
const H = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const out = (code, o) => ({ statusCode: code, headers: H, body: JSON.stringify(o) });

/* stessi controlli della pagina (non ci si fida del browser) */
function pivaGiusta(p) {
  if (!/^[0-9]{11}$/.test(p)) return false;
  let s = 0;
  for (let i = 0; i < 11; i++) { let c = +p[i]; if (i % 2 === 1) { c *= 2; if (c > 9) c -= 9; } s += c; }
  return s % 10 === 0;
}
function cfGiusto(cf) {
  cf = String(cf || '').toUpperCase();
  if (/^[0-9]{11}$/.test(cf)) return pivaGiusta(cf);
  if (!/^[A-Z0-9]{16}$/.test(cf)) return false;
  const d = { '0':1,'1':0,'2':5,'3':7,'4':9,'5':13,'6':15,'7':17,'8':19,'9':21,
    A:1,B:0,C:5,D:7,E:9,F:13,G:15,H:17,I:19,J:21,K:2,L:4,M:18,N:20,O:11,P:3,Q:6,R:8,S:12,T:14,U:16,V:10,W:22,X:25,Y:24,Z:23 };
  let s = 0;
  for (let i = 0; i < 15; i++) { const ch = cf[i]; s += i % 2 === 0 ? d[ch] : (/[0-9]/.test(ch) ? +ch : ch.charCodeAt(0) - 65); }
  return String.fromCharCode(65 + (s % 26)) === cf[15];
}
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
  const { data: q } = await s.from('fatture_pubblicita')
    .select('id,impresa_id,annuncio_id,centesimi,pagato_il,riferimento,stato,fattura_id')
    .eq('token_dati', tok).maybeSingle();
  if (!q) return out(404, { ok: false });
  let impresaId = q.impresa_id;
  if (!impresaId && q.annuncio_id) {
    const { data: a } = await s.from('annunci_pubblicitari').select('impresa_id').eq('id', q.annuncio_id).maybeSingle();
    impresaId = a && a.impresa_id;
  }
  if (!impresaId) return out(404, { ok: false });
  const { data: gia } = await s.from('dati_fatturazione').select('impresa_id').eq('impresa_id', impresaId).maybeSingle();
  if (gia || q.fattura_id) return out(200, { ok: true, gia: true });
  const { data: imp } = await s.from('imprese').select('id,nome,nome_attivita,partita_iva,indirizzo,cap,citta,provincia').eq('id', impresaId).maybeSingle();

  if (metodo === 'GET') {
    return out(200, {
      ok: true, nome: (imp && (imp.nome_attivita || imp.nome)) || '',
      importo: FP.euro(q.centesimi / 100), data: FP.giornoIt(FP.giornoRoma(q.pagato_il)),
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
  const ids = Array.from(new Set([q.id].concat((ferme || []).map(r => r.id))));
  for (const id of ids) await FP.sveglia(id);
  try {
    await FP.avvisaAlex(s, q, '✅ Dati per la fattura arrivati: ' + ((imp && (imp.nome_attivita || imp.nome)) || ('impresa ' + impresaId)),
      '<p><b>' + FP.esc(d.denominazione) + '</b> ha scritto i dati per la fattura dal link (' + (d.tipo === 'piva' ? 'P.IVA ' + FP.esc(d.partita_iva) : 'privato') + ').</p>'
      + '<p>La fattura parte da sola entro un\'ora.</p>');
  } catch (err) { console.error('[dati-fattura] avviso Alex:', err.message); }
  return out(200, { ok: true });
};
