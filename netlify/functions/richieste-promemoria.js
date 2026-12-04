/* 4 dic 2026 — PROMEMORIA ALL'IMPRESA (decisione di Alessio)
   Ogni ora: le richieste (preventivi + incarichi) arrivate da piu' di 24 ore che
   l'impresa NON ha ancora aperto (visto_il vuoto) e a cui non ha risposto
   ricevono UNA email di promemoria all'impresa. Una volta sola per richiesta.
   - una volta sola: promemoria_inviato_at, preso PRIMA di mandare
   - solo richieste del giro nuovo (arrivata_inviata_at pieno, nato il 28 nov 2026)
   - solo tra 24 e 72 ore: dopo non ha piu' senso (a 48 ore il cliente riceve
     gia' le altre imprese da richieste-2-giorni.js)
   - niente imprese di prova (is_test)
   - massimo 20 email per giro (tetto di Resend gratuito: 100 al giorno in tutto)
   ⛔ Le due righe vanno insieme: l'import di `schedule` e `exports.handler = schedule(...)`. */
const { schedule } = require('@netlify/functions');
const { createClient } = require('@supabase/supabase-js');
const { avvisaTelefoni } = require('./lib/push-avvisi');
const giro = require('./lib/giro-richieste');

const PER_GIRO = 20;

/* L'email, da sola: la usano la funzione e la prova (anteprima). */
function emailPromemoria(c, imp) {
  const studio = c.tab === 'incarichi_richieste' || (imp && imp.tipo === 'professionista');
  const chi = giro.esc(giro.primoNome(c.nome));
  const corpo = '<p>Ciao <b>' + giro.esc(giro.nomeImpresa(imp)) + '</b>,</p>'
    + '<p>ieri <b>' + chi + '</b> ti ha scritto da TrovaImpresa e <b>non hai ancora aperto</b> la sua richiesta'
    + (studio ? ' di incarico' : '') + '.</p>'
    + giro.tabella([['Lavoro', c.lavoro], ['Dove', c.dove]])
    + (c.testo ? giro.riquadro(c.testo) : '')
    + '<p>Chi risponde presto ha più probabilità di prendere il lavoro. Se non ti interessa, rispondi lo stesso con due righe: il cliente lo apprezza.</p>';
  const html = giro.emailPagina('⏰ ' + chi + ' aspetta la tua risposta', corpo,
    'Apri la richiesta', giro.linkPannello(imp, c), null, 'impresa');
  const oggetto = '⏰ ' + giro.primoNome(c.nome).replace(/[<>]/g, '') + ' aspetta la tua risposta'
    + (c.dove ? ' — ' + String(c.dove).replace(/[<>]/g, '') : '');
  return { html, oggetto };
}

async function handler() {
  const sb = createClient(process.env.SUPABASE_URL || 'https://nacvrsgkyfavykxjxszu.supabase.co', process.env.SUPABASE_SERVICE_KEY);
  const prima = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const dopo = new Date(Date.now() - 72 * 3600 * 1000).toISOString();
  let mandate = 0;
  for (const tab of ['preventivi', 'incarichi_richieste']) {
    const { data: righe, error } = await sb.from(tab).select('*')
      .lt('created_at', prima).gte('created_at', dopo)
      .is('visto_il', null).is('promemoria_inviato_at', null).is('risposta_at', null)
      .not('arrivata_inviata_at', 'is', null)
      .order('created_at', { ascending: true }).limit(PER_GIRO);
    if (error) { console.error('[richieste-promemoria]', tab, error.message); continue; }
    for (const r of righe || []) {
      if (mandate >= PER_GIRO) break;
      const c = giro.campi(tab, r);
      const imp = await giro.impresaDi(sb, c.impresaId);
      if (!imp || imp.is_test || !imp.email) continue;
      /* preso prima di mandare: due giri insieme non mandano due email */
      const { data: preso } = await sb.from(tab).update({ promemoria_inviato_at: new Date().toISOString() })
        .eq('id', c.id).is('promemoria_inviato_at', null).select('id');
      if (!preso || !preso.length) continue;
      const { html, oggetto } = emailPromemoria(c, imp);
      const ok = await giro.mandaEmail(imp.email, oggetto, html);
      if (ok) {
        mandate++;
        if (imp.user_id) {
          try {
            await avvisaTelefoni(sb, imp.user_id, 'richieste', {
              titolo: 'Richiesta ancora da aprire',
              testo: giro.primoNome(c.nome) + (c.dove ? ' · ' + c.dove : '') + ' aspetta la tua risposta',
              url: giro.linkPannello(imp, c).replace(giro.SITO, '')
            });
          } catch (e) { console.error('[richieste-promemoria] push:', e.message); }
        }
      } else {
        await sb.from(tab).update({ promemoria_inviato_at: null }).eq('id', c.id);
      }
    }
  }
  console.log('[richieste-promemoria] email mandate:', mandate);
  return { statusCode: 200, body: JSON.stringify({ ok: true, mandate }) };
}

exports.handler = schedule('17 * * * *', handler);
exports._giro = handler; /* per le prove */
exports._email = emailPromemoria; /* per l'anteprima */
