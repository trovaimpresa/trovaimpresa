// =====================================================================
// 8 novembre 2026 — LE EMAIL PROGRAMMATE: AL MASSIMO 50 AL GIORNO
//
// Resend gratis manda →100← email al giorno IN TUTTO il sito, conferme
// d'iscrizione comprese. Se una campagna le prende tutte, chi si iscrive
// dopo non riceve il link e non puo' attivarsi.
// Quindi dall'admin («Scrivi a tutti» → «Programma») le email finiscono
// nella tabella email_coda, gia' personalizzate, e questa funzione ogni
// mattina ne manda al massimo TETTO_GIORNO (dal 16 dic 2026: →1000←, Resend Pro).
//
// - Parte solo da campagne con parte_dal <= oggi, prima la piu' vecchia:
//   cosi' Alessio puo' programmare un argomento diverso per ogni settimana.
// - Toglie dal tetto le email gia' mandate OGGI a mano da «Invia a tutti»
//   (tabella admin_email_inviate): il tetto vale per tutte e due le strade.
// - Chi nel frattempo si e' tolto dalle email (imprese.email_promo = false)
//   viene saltato.
// - Ogni giro si scrive in admin_email_inviate (modo 'programmata'), cosi'
//   compare in «Email inviate».
//
// ⛔ Le due righe vanno insieme: l'import di `schedule` qui sotto e
//    `exports.handler = schedule(...)` in fondo. Se ne resta una sola
//    Netlify si rifiuta di pubblicare il sito.
// =====================================================================
const { schedule } = require('@netlify/functions');
const { linkDiretti, haLinkVecchio, mettiDiretto } = require('./lib/link-attiva');
const { createClient } = require('@supabase/supabase-js');

/* 16 dic 2026 — Resend e' sul piano Pro dal 5 dic: niente piu' tetto dei
   100 al giorno. Alex ha scelto di mandare una campagna intera in una
   mattina. Resta un freno alto contro gli errori (come richiamo-pannello.js).
   Resend accetta al massimo →100← email per chiamata batch: si manda a
   pezzi da PER_LOTTO, e la copia di controllo parte UNA volta sola. */
const TETTO_GIORNO = 1000;        // uguale a TETTO_GIORNO di invia-annuncio.js
const PER_LOTTO = 100;            // massimo di Resend per una chiamata batch
/* 9 nov 2026: con 70 il tetto di Resend e' stato superato (105 su 100):
   oltre alle programmate partono iscrizioni, conferme, prove e le email
   RICEVUTE (Resend conta anche quelle). Alex ha chiesto di mandarne meno.
   Il LUNEDI' ne partono 10 in meno, perche' alle 5:30 UTC escono anche
   i riepiloghi settimanali del gestionale (riepilogo-lunedi.js). */
const MENO_IL_LUNEDI = 10;
const MITTENTE = 'TrovaImpresa <info@trovaimpresa.com>';
/* 8 nov 2026: ogni giorno che parte qualcosa, una COPIA va ad Alessio
   (la prima mail del giro, con in cima quante ne sono partite). */
const COPIA_A = 'info@trovaimpresa.com';

function oggiRoma() {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }); // AAAA-MM-GG
}
/* mezzanotte di oggi a Roma, in UTC (inverno +1, estate +2) */
function inizioGiornoRoma() {
  const ora = new Date();
  const roma = new Date(ora.toLocaleString('en-US', { timeZone: 'Europe/Rome' }));
  const diff = roma.getTime() - ora.getTime();
  const mezzanotte = new Date(roma); mezzanotte.setHours(0, 0, 0, 0);
  return new Date(mezzanotte.getTime() - diff).toISOString();
}

const handler = async () => {
  const URL = (process.env.SUPABASE_URL || '').trim();
  const KEY = (process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE || '').trim();
  const RESEND = (process.env.RESEND_API_KEY || '').trim();
  if (!URL || !KEY || !RESEND) { console.error('invia-coda-email: configurazione mancante'); return { statusCode: 500, body: 'config' }; }
  const sb = createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const oggi = oggiRoma();

  // 1. quante ne sono gia' partite oggi da «Scrivi a tutti» (a mano o da qui)
  const { data: giaOggi, error: eg } = await sb.from('admin_email_inviate')
    .select('quanti').gte('created_at', inizioGiornoRoma());
  if (eg) { console.error('invia-coda-email: storico', eg.message); return { statusCode: 500, body: 'db' }; }
  let usate = (giaOggi || []).reduce((t, r) => t + (Number(r.quanti) || 0), 0);
  /* 9 nov 2026: contano anche le email rimaste indietro ieri e rimandate
     stamattina da invia-riserva.js (tabella email_riserva) */
  {
    const { count: riserva } = await sb.from('email_riserva').select('id', { count: 'exact', head: true })
      .gte('inviata_il', inizioGiornoRoma());
    usate += riserva || 0;
  }
  const lunedi = new Date().toLocaleDateString('en-US', { timeZone: 'Europe/Rome', weekday: 'short' }) === 'Mon';
  const tetto = TETTO_GIORNO - (lunedi ? MENO_IL_LUNEDI : 0);
  const posto = tetto - usate - 1;   // -1: la copia di controllo per Alessio
  if (posto <= 0) { console.log('invia-coda-email: tetto gia\' pieno oggi', { usate }); return { statusCode: 200, body: 'pieno' }; }

  // 2. le campagne attive gia' partite, dalla piu' vecchia
  const { data: camp, error: ec } = await sb.from('email_campagne')
    .select('id, oggetto, testo, gruppo').eq('stato', 'attiva').lte('parte_dal', oggi)
    .order('parte_dal', { ascending: true }).order('id', { ascending: true });
  if (ec) { console.error('invia-coda-email: campagne', ec.message); return { statusCode: 500, body: 'db' }; }

  let resto = posto, totale = 0;
  for (const c of camp || []) {
    if (resto <= 0) break;
    let primaDiQuesta = null, partiteQuesta = 0, rifiutata = false;
    const visti = new Set();
    while (resto > 0) {
    const { data: righe, error: er } = await sb.from('email_coda')
      .select('id, email, oggetto, html').eq('campagna_id', c.id).eq('stato', 'attesa')
      .order('id', { ascending: true }).limit(Math.min(resto, PER_LOTTO));
    if (er) { console.error('invia-coda-email: coda', er.message); rifiutata = true; break; }
    if (!righe || !righe.length) break;
    // freno: se torna una riga gia' vista (stato non aggiornato) ci si ferma, niente giro infinito
    if (righe.some(r => visti.has(r.id))) { console.error('invia-coda-email: righe ripetute, mi fermo'); rifiutata = true; break; }
    righe.forEach(r => visti.add(r.id));

    {
      // chi si e' tolto dalle email nel frattempo viene saltato
      const emails = righe.map(r => r.email);
      const { data: tolti } = await sb.from('imprese').select('email').in('email', emails).eq('email_promo', false);
      const nonVuole = new Set((tolti || []).map(t => String(t.email).toLowerCase()));
      const daSaltare = righe.filter(r => nonVuole.has(String(r.email).toLowerCase()));
      const daMandare = righe.filter(r => !nonVuole.has(String(r.email).toLowerCase()));
      if (daSaltare.length) {
        await sb.from('email_coda').update({ stato: 'saltata', errore: 'si e\' tolto dalle email' })
          .in('id', daSaltare.map(r => r.id));
      }

      if (daMandare.length) {
        /* 13 nov 2026 — [ATTIVA]: il codice di attivazione si crea ADESSO, mentre la
           mail parte (creato al momento della programmazione sarebbe gia' scaduto).
           La copia per Alessio resta col link vecchio: con quello diretto, aprendola
           attiverebbe il profilo di un altro. */
        let diretti = {};
        const conAttiva = daMandare.filter(m => haLinkVecchio(m.html)).map(m => m.email);
        if (conAttiva.length) {
          try { diretti = await linkDiretti(conAttiva, URL, KEY); } catch (e) { diretti = {}; }
        }
        const r = await fetch('https://api.resend.com/emails/batch', {
          method: 'POST',
          headers: { 'Authorization': 'Bearer ' + RESEND, 'Content-Type': 'application/json' },
          body: JSON.stringify(daMandare.map(m => ({ from: MITTENTE, to: [m.email], subject: m.oggetto,
            html: mettiDiretto(m.html, diretti[String(m.email).toLowerCase()]) })))
        });
        const risposta = await r.json().catch(() => ({}));
        if (!r.ok) {
          // non si segna niente come inviato: domani si riprova
          console.error('invia-coda-email: Resend ha rifiutato', r.status, risposta && risposta.message);
          rifiutata = true;
          break;
        }
        await sb.from('email_coda').update({ stato: 'inviata', inviata_il: new Date().toISOString() })
          .in('id', daMandare.map(m => m.id));
        try {
          await sb.from('admin_email_inviate').insert({
            modo: 'programmata', gruppo: c.gruppo, oggetto: c.oggetto, testo: c.testo,
            quanti: daMandare.length, destinatari: daMandare.map(m => m.email)
          });
        } catch (e) { console.error('invia-coda-email: storico non salvato', e.message); }
        totale += daMandare.length;
        resto -= daMandare.length;

        if (!primaDiQuesta) primaDiQuesta = daMandare[0];
        partiteQuesta += daMandare.length;
      }
    }

    }  // fine dei lotti di questa campagna

    if (primaDiQuesta) {
      // la copia di controllo per Alessio (se fallisce, pazienza: le mail vere sono partite)
      try {
        const { count: mancano } = await sb.from('email_coda').select('id', { count: 'exact', head: true })
          .eq('campagna_id', c.id).eq('stato', 'attesa');
        const fascia = '<div style="background:#fff4e5;border:2px solid #ff8800;border-radius:12px;padding:14px 18px;'
          + 'margin:16px auto;max-width:600px;font-family:system-ui,Arial,sans-serif;font-size:16px;color:#12233a">'
          + '<b>Copia di controllo</b><br>Oggi partite: <b>' + partiteQuesta + '</b> &middot; '
          + 'ancora da mandare: <b>' + (mancano || 0) + '</b><br>Questa e\' la mail arrivata a ' + primaDiQuesta.email + '</div>';
        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: { 'Authorization': 'Bearer ' + RESEND, 'Content-Type': 'application/json' },
          body: JSON.stringify({ from: MITTENTE, to: [COPIA_A], subject: '[Copia] ' + primaDiQuesta.oggetto,
            html: primaDiQuesta.html.replace(/<body([^>]*)>/, '<body$1>' + fascia) })
        });
      } catch (e) { console.error('invia-coda-email: copia non mandata', e.message); }
    }
    if (rifiutata) break;   // i lotti gia' partiti sono segnati: domani si riprende da dove si e' fermata

    // finita? (nessuna riga piu' in attesa)
    const { count } = await sb.from('email_coda').select('id', { count: 'exact', head: true })
      .eq('campagna_id', c.id).eq('stato', 'attesa');
    if (count === 0) await sb.from('email_campagne').update({ stato: 'finita' }).eq('id', c.id);
  }

  console.log('invia-coda-email', oggi, { usate_prima: usate, mandate: totale });
  return { statusCode: 200, body: JSON.stringify({ oggi, mandate: totale }) };
};

// ⛔ Va insieme all'import di `schedule` in cima.
// Ogni giorno alle 7:30 UTC = 8:30 in inverno, 9:30 in estate (ora italiana).
exports.handler = schedule('30 7 * * *', handler);
