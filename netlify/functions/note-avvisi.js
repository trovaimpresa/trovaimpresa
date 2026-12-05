// =====================================================================
// 5 dicembre 2026 — GLI AVVISI DELLE NOTE (agenda dei pannelli)
// Ogni 5 minuti (dalle 5 alle 20 UTC, cioe' dalle 6/7 alle 21/22 in Italia)
// guarda le note con «Avvisami» acceso (note_personali.avvisa) la cui ora
// (avviso_il) e' arrivata e non sono ancora partite (avvisato = false).
// Manda una notifica a TUTTI i telefoni accesi di chi ha scritto la nota
// (gest_avvisi_sera, quelli di Dati azienda). Gratis, niente Resend.
// ⛔ Prima si segna «avvisato», poi si manda: una nota non suona due volte.
// ⛔ Un avviso piu' vecchio di 3 ore (telefono spento, giro saltato) si segna
//    come fatto senza suonare: non ha senso dirti alle 15 «alle 9 devi…».
// ⛔ Non lancia mai un errore per un telefono che non risponde.
// =====================================================================
const { schedule } = require('@netlify/functions');
const { createClient } = require('@supabase/supabase-js');
const { manda } = require('./lib/push-chiavi');

const PANNELLO = { professionista: '/pannello-professionisti.html', artigiano: '/pannello-artigiano.html', negozio: '/pannello-negozio.html' };

const handler = async () => {
  const URL = process.env.SUPABASE_URL, KEY = process.env.SUPABASE_SERVICE_KEY;
  if (!URL || !KEY) return { statusCode: 500, body: 'config' };
  const sb = createClient(URL, KEY);
  const adesso = new Date();
  const r = await sb.from('note_personali').select('id,impresa_id,testo,ora,giorno,allegati,avviso_il')
    .eq('avvisa', true).eq('avvisato', false).lte('avviso_il', adesso.toISOString()).order('avviso_il').limit(200);
  if (r.error) { console.error('note-avvisi:', r.error.message); return { statusCode: 500, body: 'db' }; }
  const note = r.data || [];
  if (!note.length) return { statusCode: 200, body: 'niente' };

  const ids = [...new Set(note.map(n => n.impresa_id))];
  const im = await sb.from('imprese').select('id,user_id,tipo').in('id', ids);
  const chi = {}; (im.data || []).forEach(x => { chi[x.id] = x; });

  let suonate = 0, vecchie = 0, senzaTelefono = 0;
  for (const n of note) {
    // si segna prima: se due giri si incrociano, suona solo chi riesce a segnare
    const c = await sb.from('note_personali').update({ avvisato: true }).eq('id', n.id).eq('avvisato', false).select('id');
    if (c.error || !c.data || !c.data.length) continue;
    if (adesso - new Date(n.avviso_il) > 3 * 3600 * 1000) { vecchie++; continue; }
    const p = chi[n.impresa_id];
    if (!p || !p.user_id) continue;
    const tel = await sb.from('gest_avvisi_sera').select('id,endpoint,p256dh,auth').eq('user_id', p.user_id).eq('attivo', true).limit(10);
    if (tel.error || !tel.data || !tel.data.length) { senzaTelefono++; continue; }
    const ora = String(n.ora || '').slice(0, 5);
    const testo = (n.testo || '').trim() || ((n.allegati || []).length ? 'Nota con allegati' : 'Hai una nota');
    const msg = { titolo: 'Nota delle ' + ora, testo: testo.length > 140 ? testo.slice(0, 137) + '…' : testo, url: PANNELLO[p.tipo] || '/pannello-impresa.html' };
    for (const t of tel.data) {
      try { await manda(sb, t, msg); suonate++; }
      catch (e) {
        if (e.statusCode === 404 || e.statusCode === 410) await sb.from('gest_avvisi_sera').delete().eq('id', t.id);
        else console.error('note-avvisi', t.id, e.statusCode || e.message);
      }
    }
  }
  console.log('note-avvisi', { suonate, vecchie, senzaTelefono });
  return { statusCode: 200, body: JSON.stringify({ suonate, vecchie, senzaTelefono }) };
};

exports.handler = schedule('*/5 5-20 * * *', handler);
