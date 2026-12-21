// =====================================================================
// CONTROLLO DI EMILIA DEL LUNEDÌ — il lavoro lungo (21 dic 2026)
//
// La fa partire ogni lunedì controllo-emilia.mjs (la sveglia). «-background»
// nel nome = Netlify le dà fino a 15 minuti invece di 30 secondi.
// 1. fa le 30 domande fisse a Emilia (10 gestionale, 10 app operai, 10 segretaria) (lib/controllo-emilia.mjs: codice vero,
//    database finto, chiave AI di Netlify);
// 2. salva le risposte nella tabella emilia_controllo (sql/2026-12-21-emilia-controllo.sql);
// 3. confronta col giro prima: manda UN'email a info@trovaimpresa.com SOLO se
//    una domanda che andava bene adesso va male, o se c'è una cosa grave
//    (telefonate, fondatore, scritture nel database), o se su Supabase c'è una versione
//    di ai-cantiere diversa da quella del repo. Se va tutto bene, silenzio.
//
// ⛔ Chi può farla partire: la sveglia (chiave ricavata da SUPABASE_SERVICE_KEY)
//    oppure chi ha la chiave di prova (qui solo la sua impronta sha-256;
//    la chiave sta in /home/claude/.controllo_prova, MAI nel repo).
// ⛔ Costa circa 1 € a giro (20 domande a Sonnet, 10 a Haiku, giudice Haiku), e non usa
//    i messaggi né i crediti di nessuno.
// =====================================================================
import { createClient } from '@supabase/supabase-js';
import { giro, improntaRepo } from './lib/controllo-emilia.mjs';
import { sha, chiaveSveglia } from './lib/controllo-emilia-chiave.mjs';

const IMPRONTA_PROVA = 'c3f5800c90cedeb2d8cf44be5b42c4df977cd287a32bf9f6a4eac5f744b5444e';
const A = 'info@trovaimpresa.com';
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export default async function (req) {
  const URL_SB = process.env.SUPABASE_URL;
  const SERVIZIO = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE;
  const AI = process.env.ANTHROPIC_API_KEY, RESEND = process.env.RESEND_API_KEY;
  const chiave = req.headers.get('x-controllo') || '';
  const prova = sha(chiave) === IMPRONTA_PROVA;
  if (!URL_SB || !SERVIZIO || !AI || !chiave || !(prova || chiave === chiaveSveglia(SERVIZIO))) {
    console.log('[controllo-emilia] non autorizzato'); return new Response('no', { status: 403 });
  }
  const avvisaSempre = prova && new URL(req.url).searchParams.get('avvisa') === 'sempre';
  const fetchVero = globalThis.fetch;

  const anthropic = body => fetchVero('https://api.anthropic.com/v1/messages', { method: 'POST',
    headers: { 'x-api-key': AI, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const aggiunte = url => fetchVero(URL_SB + '/rest/v1/' + url.split('/rest/v1/')[1], { headers: { apikey: SERVIZIO, Authorization: 'Bearer ' + SERVIZIO } });

  // Emilia segretaria: online (Supabase) c'è la stessa versione che proviamo qui?
  let versioneDiversa = false;
  try {
    const anon = process.env.SUPABASE_ANON_KEY || SERVIZIO;
    const r = await fetchVero(URL_SB + '/functions/v1/ai-cantiere', { headers: { apikey: anon, Authorization: 'Bearer ' + anon }, signal: AbortSignal.timeout(10000) });
    const j = await r.json();
    versioneDiversa = !!j.impronta && j.impronta !== improntaRepo();
    console.log('[controllo-emilia] ai-cantiere online', r.status, j.impronta ? (versioneDiversa ? 'DIVERSA' : 'uguale') : 'senza impronta');
  } catch (e) { console.log('[controllo-emilia] impronta non letta:', String(e && e.message || e)); }

  const t0 = Date.now();
  const risultati = await giro({ anthropic, aggiunte });
  const oggi = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
  const oggiIt = new Date().toLocaleDateString('it-IT', { timeZone: 'Europe/Rome' });
  const sb = createClient(URL_SB, SERVIZIO, { auth: { persistSession: false } });

  // il giro prima (l'ultimo giorno prima di oggi)
  const prima = {};
  const { data: vecchie } = await sb.from('emilia_controllo').select('giro, domanda_id, ok').lt('giro', oggi).order('giro', { ascending: false }).limit(200);
  const giroPrima = vecchie && vecchie.length ? vecchie[0].giro : null;
  (vecchie || []).filter(r => r.giro === giroPrima).forEach(r => { prima[r.domanda_id] = r.ok; });

  const { error: errIns } = await sb.from('emilia_controllo').insert(risultati.map(r => ({ giro: oggi, domanda_id: r.id, dove: r.dove, testo: r.testo,
    ok: r.ok, gravi: r.gravi, problemi: r.problemi, tentativi: r.tentativi, risposta: String(r.risposta || '').slice(0, 4000), secondi: r.secondi })));
  if (errIns) console.log('[controllo-emilia] salvataggio:', errIns.message);

  // peggiorate: andavano bene (o non c'erano: nei banchi erano giuste) e adesso no
  const peggiorate = risultati.filter(r => !r.ok && prima[r.id] !== false);
  const gravi = risultati.filter(r => r.gravi);
  const giuste = risultati.filter(r => r.ok).length;
  const giustePrima = giroPrima ? Object.values(prima).filter(Boolean).length : null;
  console.log('[controllo-emilia]', oggi, 'giuste', giuste, '/', risultati.length, 'prima', giustePrima, 'peggiorate', peggiorate.map(r => r.id).join(','), 'secondi', Math.round((Date.now() - t0) / 1000));

  if ((peggiorate.length || gravi.length || versioneDiversa || avvisaSempre) && RESEND) {
    const lista = [...new Map([...gravi, ...peggiorate].map(r => [r.id, r])).values()];
    const righe = lista.map(r => '<li style="margin-bottom:14px"><b>' + (r.dove === 'operaio' ? 'App operai' : r.dove === 'segretaria' ? 'Segretaria' : 'Gestionale') + ':</b> «' + esc(r.testo) + '»<br>'
      + '<span style="color:#b42318">' + esc(r.problemi.slice(0, 3).join(' · ')) + '</span><br>'
      + '<span style="color:#555">Ha risposto: ' + esc(String(r.risposta || '').slice(0, 300)) + '</span></li>').join('');
    const titolo = (avvisaSempre && !lista.length ? '[PROVA] ' : '') + 'Emilia: ' + (lista.length ? lista.length + (lista.length === 1 ? ' risposta peggiorata' : ' risposte peggiorate') : versioneDiversa ? 'la segretaria online è una versione diversa' : 'tutto a posto');
    const html = '<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#0a2a4d">'
      + '<p>Controllo di Emilia di lunedì ' + esc(oggiIt) + ': giuste <b>' + giuste + ' su ' + risultati.length + '</b>'
      + (giustePrima != null ? ' (la volta prima ' + giustePrima + ').' : '.') + '</p>'
      + (lista.length ? '<ol>' + righe + '</ol>' : '<p>Nessuna risposta peggiorata.</p>')
      + (versioneDiversa ? '<p style="color:#b42318">Emilia segretaria: su Supabase c\'è una versione diversa da quella del progetto. Va rimessa su la function ai-cantiere.</p>' : '')
      + '<p style="color:#555">Le risposte intere sono nella tabella emilia_controllo su Supabase.</p><p>TrovaImpresa</p></div>';
    const r = await fetchVero('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + RESEND, 'content-type': 'application/json' },
      body: JSON.stringify({ from: 'TrovaImpresa <info@trovaimpresa.com>', to: [A], subject: titolo, html }) });
    console.log('[controllo-emilia] email', r.status);
  }
  return new Response('ok');
}
