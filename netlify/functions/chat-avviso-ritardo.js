/* 26 dic 2026 — I MESSAGGI SCRITTI DURANTE LA PAUSA (collaudo del pannello del cliente)
   chat-avviso.js manda una email ogni 30 minuti per conversazione e per verso. Chi
   scriveva dentro la pausa («va bene giovedi' alle 9») non veniva avvisato MAI.
   Ogni 10 minuti: per gli avvisi di piu' di 30 minuti fa (e meno di 24 ore) si guarda
   se dopo sono arrivati messaggi ancora da leggere; se si', UNA email con quelli dentro.
   - niente se chi deve leggere ha gia' risposto dopo quei messaggi, o li ha letti
   - la riga di chat_avvisi si prende PRIMA di mandare: due giri non fanno due email
   - stesso tetto di chat-avviso.js: 20 avvisi al giorno a una stessa impresa
   ⛔ Le due righe vanno insieme: l'import di `schedule` e `exports.handler = schedule(...)`. */
const { schedule } = require('@netlify/functions');
const { createClient } = require('@supabase/supabase-js');
const chat = require('./chat-avviso');
const PER_GIRO = 20;

/* I messaggi da avvisare, dal piu' vecchio. `msgs` dal piu' nuovo. */
function daAvvisare(msgs, verso, inviato) {
  const chi = verso === 'impresa' ? 'cliente' : 'impresa', fuori = [];
  for (const m of msgs) {
    if (m.mittente !== chi || new Date(m.created_at) <= new Date(inviato)) break;
    if (!m.letto) fuori.unshift(m);
  }
  return fuori;
}

async function giro() {
  const sb = createClient(process.env.SUPABASE_URL || 'https://nacvrsgkyfavykxjxszu.supabase.co', process.env.SUPABASE_SERVICE_KEY);
  const ieri = new Date(Date.now() - 24 * 36e5).toISOString();
  const { data: righe, error } = await sb.from('chat_avvisi').select('conversation_id,verso,inviato_il')
    .lt('inviato_il', new Date(Date.now() - chat._PAUSA_MS).toISOString()).gte('inviato_il', ieri)
    .order('inviato_il', { ascending: true }).limit(500);
  if (error) { console.error('[chat-avviso-ritardo]', error.message); return { statusCode: 500 }; }
  let mandate = 0;
  for (const r of righe || []) {
    if (mandate >= PER_GIRO) break;
    const conv = r.conversation_id, verso = r.verso;
    try {
      const { data: msgs } = await sb.from('chat_messaggi').select('impresa_id,cliente_nome,cliente_email,testo,mittente,created_at,letto')
        .eq('conversation_id', conv).order('created_at', { ascending: false }).limit(50);
      const nuovi = daAvvisare(msgs || [], verso, r.inviato_il);
      if (!nuovi.length) continue;
      const { data: imp } = await sb.from('imprese').select('id, user_id, nome, nome_attivita, email, tipo').eq('id', msgs[0].impresa_id).maybeSingle();
      if (!imp) continue;
      if (verso === 'impresa') {
        const { count } = await sb.from('chat_avvisi').select('conversation_id', { count: 'exact', head: true })
          .eq('verso', 'impresa').like('conversation_id', imp.id + '\\_%').gte('inviato_il', ieri);
        if ((count || 0) > chat._TETTO) continue;   /* questa riga e' gia' nel conto */
      }
      const { data: preso } = await sb.from('chat_avvisi').update({ inviato_il: new Date().toISOString() })
        .eq('conversation_id', conv).eq('verso', verso).eq('inviato_il', r.inviato_il).select('conversation_id');
      if (!preso || !preso.length) continue;
      const esito = await chat._avvisa(sb, { conv, verso, imp, msgs, testo: nuovi.map(m => m.testo).join('\n\n') });
      if (esito === 'mandato') mandate++;
      else if (esito === 'non-partito') await sb.from('chat_avvisi').update({ inviato_il: r.inviato_il }).eq('conversation_id', conv).eq('verso', verso);
    } catch (e) { console.error('[chat-avviso-ritardo]', e.message); }
  }
  console.log('[chat-avviso-ritardo] email mandate:', mandate);
  return { statusCode: 200, body: JSON.stringify({ ok: true, mandate }) };
}

exports.handler = schedule('*/10 * * * *', giro);
exports._giro = giro; /* per il banco */
