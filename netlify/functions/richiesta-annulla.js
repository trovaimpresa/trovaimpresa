/* 5 dic 2026 — IL CLIENTE ANNULLA LA SUA RICHIESTA DI PREVENTIVO
   POST {t}  ->  t = il codice segreto della richiesta (token_cliente): chi ce l'ha e' il cliente.
   Dal sito dell'impresa (sito.html, subito dopo l'invio) e dalla pagina richiesta.html.

   Cosa fa, in ordine:
     1. trova la richiesta dal codice (solo tabella `preventivi`)
     2. se l'impresa ha GIA' risposto non si annulla (c'e' una conversazione che e' anche sua)
     3. toglie i file allegati dal deposito privato «preventivi-allegati»
     4. toglie la conversazione ancora senza risposta (se il cliente aveva scritto qualcosa)
     5. cancella la richiesta
     6. scrive una breve email all'impresa, che aveva gia' ricevuto «Rispondi a ...»
   ⛔ Mai restituire dati del cliente o dell'impresa: si risponde solo ok / errore. */
const { createClient } = require('@supabase/supabase-js');
const giro = require('./lib/giro-richieste');

const H = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };
const out = (code, obj) => ({ statusCode: code, headers: H, body: JSON.stringify(obj) });

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return out(405, { error: 'Metodo non permesso' });
  if (!process.env.SUPABASE_SERVICE_KEY) return out(500, { error: 'Configurazione mancante' });
  let t = '';
  try { t = String((JSON.parse(event.body || '{}') || {}).t || ''); } catch (e) { return out(400, { error: 'Richiesta non valida' }); }
  const sb = createClient(process.env.SUPABASE_URL || 'https://nacvrsgkyfavykxjxszu.supabase.co', process.env.SUPABASE_SERVICE_KEY);
  try {
    const c = await giro.daToken(sb, t);
    if (!c || c.tab !== 'preventivi') return out(404, { error: 'Richiesta non trovata: forse è già stata annullata.' });

    const { data: riga } = await sb.from('preventivi').select('id,risposta,stato,allegati,chat_conv').eq('id', c.id).maybeSingle();
    if (!riga) return out(404, { error: 'Richiesta non trovata: forse è già stata annullata.' });

    /* già risposto = la risposta c'e' scritta, oppure nella conversazione ha scritto l'impresa */
    if (require('./lib/appuntamenti').vivo(c.app)) return out(409, { error: 'C’è un appuntamento: annulla prima quello.' });
    let risposto = !!(riga.risposta && String(riga.risposta).trim()) || riga.stato === 'risposto';
    if (!risposto && riga.chat_conv) {
      const { data: m } = await sb.from('chat_messaggi').select('id').eq('conversation_id', riga.chat_conv).eq('mittente', 'impresa').limit(1);
      risposto = !!(m && m.length);
    }
    if (risposto) return out(409, { error: 'L’impresa ti ha già risposto: ora puoi scriverle dalla pagina della tua richiesta, nell’email.' });

    /* 3. i file */
    let lista = riga.allegati;
    try { if (typeof lista === 'string') lista = JSON.parse(lista); } catch (e) { lista = []; }
    const percorsi = (Array.isArray(lista) ? lista : []).map(a => a && a.path).filter(p => typeof p === 'string' && p.indexOf('preventivi/') === 0 && p.indexOf('..') === -1);
    if (percorsi.length) {
      const { error: eF } = await sb.storage.from('preventivi-allegati').remove(percorsi);
      if (eF) console.error('[richiesta-annulla] file non tolti:', eF.message);
    }
    /* 4. la conversazione senza risposta */
    if (riga.chat_conv) await sb.from('chat_messaggi').delete().eq('conversation_id', riga.chat_conv);

    /* 5. la richiesta: si controlla che la riga sia davvero sparita */
    const { data: tolta, error: eD } = await sb.from('preventivi').delete().eq('id', c.id).select('id');
    if (eD || !tolta || !tolta.length) {
      console.error('[richiesta-annulla] riga non cancellata:', eD && eD.message);
      return out(500, { error: 'Non sono riuscito ad annullarla. Riprova tra un momento.' });
    }

    /* 6. l'avviso all'impresa (best effort: se non parte, la richiesta e' comunque sparita) */
    try {
      const imp = await giro.impresaDi(sb, c.impresaId);
      if (imp && imp.email) {
        const nomeC = giro.primoNome(c.nome);
        const corpo = '<p>Gentile ' + giro.esc(giro.nomeImpresa(imp)) + ',</p>'
          + '<p><b>' + giro.esc(nomeC) + '</b> ha annullato la richiesta di preventivo che ti aveva mandato. Non c’è più bisogno di rispondere.</p>'
          + giro.tabella([['Lavoro', c.lavoro], ['Dove', c.dove]])
          + '<p>La richiesta non è più nel tuo pannello.</p>';
        await giro.mandaEmail(String(imp.email).trim(), '❌ ' + String(nomeC).replace(/[<>]/g, '') + ' ha annullato la richiesta',
          giro.emailPagina('Richiesta annullata', corpo, 'Apri il pannello', giro.SITO + '/' + (giro.PANNELLI[imp.tipo] || 'pannello-artigiano.html') + '#preventivi', '', 'impresa'));
      }
    } catch (e) { console.error('[richiesta-annulla] email all\'impresa:', e.message); }

    return out(200, { ok: true });
  } catch (e) {
    console.error('[richiesta-annulla]', e.message);
    return out(500, { error: 'Non sono riuscito ad annullarla. Riprova tra un momento.' });
  }
};
