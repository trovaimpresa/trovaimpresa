/* 24 dic 2026 — «MANDA ANCHE A QUESTA» (ok di Alessio sulla foto)
   POST { t, impresa }  t = il codice della pagina del cliente, impresa = a chi mandarla
   La stessa richiesta (testo, foto, contatto preferito) diventa una richiesta NUOVA
   per l'altra impresa: ha il suo codice, le sue email, la sua conversazione.
   ⛔ Parte solo quando il CLIENTE tocca «Sì, manda»: aprire il link dell'email non manda niente.
   ⛔ Solo a un'impresa fra quelle che la pagina gli propone, mai piu' di ALTRE_MAX,
      una volta sola per impresa (indice unico su mandata_da + impresa).
   ⛔ Mai dalle richieste del sito Studio Web (soloQuesta). */
const { createClient } = require('@supabase/supabase-js');
const giro = require('./lib/giro-richieste');

const H = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };
const out = (code, obj) => ({ statusCode: code, headers: H, body: JSON.stringify(obj) });
const COPIA = {
  preventivi: ['nome', 'cognome', 'email', 'telefono', 'tipo_lavoro', 'categoria_lavoro', 'descrizione', 'citta', 'via', 'piano', 'mq', 'note_aggiuntive', 'urgenza', 'budget', 'contatto'],
  incarichi_richieste: ['richiedente_user_id', 'nome', 'email', 'telefono', 'prestazione', 'comune', 'urgenza', 'note', 'contatto']
};

/* I file stanno nella cartella dell'impresa di prima, che l'altra non puo' aprire: si copiano nella sua.
   Se uno non passa la richiesta parte lo stesso, e il cliente lo legge. */
async function copiaFile(sb, deposito, percorsi, nuovo) {
  return Promise.all(percorsi.map(async da => {
    const a = nuovo(String(da).split('/').pop());
    try {
      const { error } = await sb.storage.from(deposito).copy(da, a);
      /* «esiste gia'» = secondo tentativo dopo un invio interrotto: il file c'e' */
      if (error && !/exist|duplicate/i.test(error.message || '')) throw error;
      return a;
    } catch (e) { console.error('[richiesta-manda-anche] file:', e.message); return null; }
  }));
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return out(405, { error: 'Metodo non consentito' });
  if (!process.env.SUPABASE_SERVICE_KEY) return out(500, { error: 'Configurazione mancante' });
  let b; try { b = JSON.parse(event.body || '{}') || {}; } catch { return out(400, { error: 'Dati non validi' }); }
  const a = String(b.impresa || '');
  if (!/^\d{1,12}$/.test(a)) return out(400, { error: 'Dati non validi' });
  const sb = createClient(process.env.SUPABASE_URL || 'https://nacvrsgkyfavykxjxszu.supabase.co', process.env.SUPABASE_SERVICE_KEY);
  try {
    const c = await giro.daToken(sb, b.t);
    if (!c) return out(404, { error: 'Link non valido' });
    if (!c.email) return out(400, { error: 'Per mandarla serve l’email nella richiesta.' });
    const gruppo = await giro.gruppo(sb, c);
    if (gruppo.some(g => String(g.impresaId) === a)) return out(200, { ok: true, gia: true });
    if (!giro.siPropone(c, await giro.haRisposto(sb, c))) return out(409, { error: 'Questa richiesta ora non si può mandare ad altre imprese.' });
    if (gruppo.length >= giro.ALTRE_MAX) return out(409, { error: 'L’hai già mandata a ' + giro.ALTRE_MAX + ' altre imprese. Aspetta le loro risposte.' });
    const imp = await giro.impresaDi(sb, c.impresaId);
    const scelta = (await giro.alternative(sb, c, imp, 500, gruppo)).find(x => String(x.id) === a);
    if (!scelta) return out(409, { error: 'Questa impresa ora non è disponibile. Scegline un’altra.' });

    const { data: r } = await sb.from(c.tab).select('*').eq('id', c.id).maybeSingle();
    if (!r) return out(404, { error: 'Link non valido' });
    const inc = c.tab === 'incarichi_richieste', riga = { mandata_da: c.radice, created_at: new Date().toISOString() };
    COPIA[c.tab].forEach(k => { if (r[k] != null) riga[k] = r[k]; });
    riga[inc ? 'professionista_id' : 'impresa_id'] = Number(a);
    let persi = 0;
    if (inc) {
      const doc = (r.documenti || []).filter(p => typeof p === 'string' && p.indexOf(c.impresaId + '/') === 0 && !p.includes('..'));
      const n = (await copiaFile(sb, 'documenti-incarichi', doc, f => a + '/' + f)).filter(Boolean);
      riga.documenti = n; persi = doc.length - n.length;
    } else {
      let al = r.allegati; try { if (typeof al === 'string') al = JSON.parse(al); } catch { al = []; }
      al = (Array.isArray(al) ? al : []).filter(x => x && typeof x.path === 'string' && x.path.indexOf('preventivi/' + c.impresaId + '/') === 0 && !x.path.includes('..'));
      const n = await copiaFile(sb, 'preventivi-allegati', al.map(x => x.path), f => 'preventivi/' + a + '/' + f);
      riga.allegati = al.map((x, i) => n[i] && Object.assign({}, x, { path: n[i] })).filter(Boolean);
      persi = al.length - riga.allegati.length;
      riga.condivisibile = false;
      /* il giorno del sopralluogo resta solo se deve ancora venire */
      if (r.data_preferita && r.data_preferita > new Date().toISOString().slice(0, 10)) riga.data_preferita = r.data_preferita;
      else delete riga.note_aggiuntive;
    }
    const { error } = await sb.from(c.tab).insert(riga);
    if (error) {
      if (error.code === '23505') return out(200, { ok: true, gia: true });
      if (error.code === 'P0001') return out(429, { error: error.message });
      throw error;
    }
    /* le stesse email di sempre: una all'impresa, una al cliente col link per seguirla */
    let avviso = 'no';
    try {
      const n = await require('./notifica-preventivo').handler({ httpMethod: 'POST', headers: {}, body: JSON.stringify({
        impresa_id: Number(a), nome: r.nome, email_cliente: r.email, telefono: r.telefono, descrizione: c.testo, citta: c.dove, categoria_lavoro: c.lavoro,
        data_preferita: riga.data_preferita || null, urgenza: r.urgenza || null, budget: r.budget || null, allegati: (riga.allegati || riga.documenti || []).length }) });
      avviso = n.statusCode === 200 ? 'mandato' : String(n.statusCode);
      if (n.statusCode !== 200) console.error('[richiesta-manda-anche] avviso:', n.statusCode, n.body);
    } catch (e) { console.error('[richiesta-manda-anche] avviso:', e.message); }
    return out(200, { ok: true, avviso, persi });
  } catch (e) {
    console.error('[richiesta-manda-anche]', e.message);
    return out(500, { error: 'Non è partita. Riprova.' });
  }
};
