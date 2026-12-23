// =====================================================================
// ✨ EMILIA NELL'APP «GIORNATE DI CANTIERE» — 11 dicembre 2026 (pezzo 6)
//
// La chat di Emilia nell'app dell'operaio (gestionale-operatore.html,
// js/op-emilia.js). Spiega DOVE SI CLICCA nell'app. Non scrive mai nel
// database: niente giornate, ore o spese segnate da lei.
//
// ⛔ Chi chiama lo dice l'ACCESSO (gettone della sessione), mai il browser:
//    deve essere un membro ATTIVO di una squadra (gest_membri).
// ⛔ Tetto: →20← messaggi al giorno per operaio, →600← al mese per impresa.
//    Tabella `emilia_operaio_messaggi` (sql/2026-12-11-emilia-operaio.sql).
// ⛔ Paga, ore da pagare, ferie, lavoro di domani: decide il capo → Emilia
//    manda in «Chat col capo», non inventa.
// ⛔ Il segnalino [assistenza] lo trasforma il browser nel pulsante
//    «Sì, mandalo all'assistenza» (problemi dell'app, accesso, errori).
// =====================================================================
import emiliaManuale from './lib/emilia-manuale.js';
const { sistemaConManuale, caricaAggiunte, gettoniIngresso } = emiliaManuale;
import emiliaImpara from './lib/emilia-impara.js';
const { nonSo, registraNonSo, difetto, registraDifetto } = emiliaImpara;
import { createClient as creaClientVero } from '@supabase/supabase-js';
/* 21 dic 2026 — controllo di Emilia del lunedì (controllo-emilia-background.mjs): lì, e SOLO lì,
   globalThis.__EMILIA_FINTO_SB mette il database finto dei banchi. Sul sito non c'è mai. */
const createClient = (...a) => (globalThis.__EMILIA_FINTO_SB || creaClientVero)(...a);

/* 17 dic 2026 (Alex: «Emilia intelligente come Claude»): da Haiku a Sonnet 5.5 (2/10 $ per milione) */
const MODELLO = 'claude-sonnet-5-5';
const EUR_IN = 1.84, EUR_OUT = 9.2;   // € per milione di gettoni (Sonnet 5.5)
export const TETTO_GIORNO = 20, TETTO_MESE_IMPRESA = 600;

/* pura: cosa vede questo operaio nell'app (gli stessi permessi di op-base.js) */
const PARTENZA = { calendario: true, lavori: true, foto: true, note: true, clienti: false, fatture: false, pagamenti: false, mezzi: true };
export function puo(permessi, k) {
  const p = permessi && typeof permessi === 'object' && Object.keys(permessi).length ? permessi : null;
  return p ? p[k] === true : PARTENZA[k] === true;
}

export function istruzioni(o) {
  const studio = o.tipo === 'professionista';
  const L = studio ? 'Pratiche' : 'Lavori', l = studio ? 'pratica' : 'lavoro', capo = studio ? 'il titolare dello studio' : 'il capo';
  const un = studio ? 'una' : 'un', quel = studio ? 'quella' : 'quel', lo = studio ? 'la' : 'lo';   /* 21 dic: «un pratica» → «una pratica» */
  const del = 'del ' + capo.slice(3);
  const p = k => puo(o.permessi, k);
  const altro = [p('clienti') && 'Clienti', p('fatture') && 'Fatture', p('clienti') && 'Scadenze'].filter(Boolean);
  const righe = [
    p('lavori') && p('rapportini') && '- «Timbratura»: sta DENTRO «Segna la giornata» (tocchi il pulsante arancione, è la prima cosa): «Entrata» quando arrivi, «Uscita» quando vai via. Le ore timbrate finiscono in «Le mie giornate» e nel PDF del mese. Funziona anche senza campo: parte da sola quando torna la rete.',
    p('lavori') && '- «Segna la giornata» (il pulsante arancione): scrivi o detta dove eri, chi c\'era, cosa hai fatto. Per un giorno passato (ieri, lunedì) tocca quel giorno nel calendario dentro «La giornata completa»; puoi toccare più giorni insieme. In «La giornata completa» scegli «Giornata intera» o «Mezza giornata» e poi tocchi «Manda al capo». Se vuoi scrivere le ore precise (es. 6 o 10), appena apri «Segna la giornata» tocchi «Ore» AL POSTO di «La giornata completa»: è un pulsante a parte, dentro la giornata completa (e dentro «Correggi») si sceglie solo intera o mezza. In basso c\'è anche «Avvisami»: l\'avviso sul telefono la sera (parte alle 20:00, l\'ora poi si cambia) se non hai segnato la giornata. In basso ci sono anche «Parla» (detti con la voce) e «Scrivi».',
    '- «Le mie giornate»: le giornate del mese. Dentro: «Nuova giornata» e «Correggi», «Scarica il PDF», «Manda il mese al capo». Quanti giorni hai lavorato nel mese sta scritto in alto; i giorni uno per uno stanno in fondo. Una giornata (o una spesa mandata da sola, anche doppia) che aspetta ' + capo + ' la sistemi TU: sotto c\'è «Correggi» per cambiarla e «Butta via» per toglierla; una già approvata la corregge o la toglie ' + capo + ': scrivigli in «Chat col capo». Sotto le giornate c\'è il riquadro «Spese, benzina, bolle e fatture» con tre pulsanti: «+ Spesa», «+ Benzina e km», «+ Foto bolla o fattura».',
    p('lavori') && '- «' + L + '»: ' + (studio ? 'le ' : 'i ') + L.toLowerCase() + ' di adesso. Tocca ' + un + ' ' + l + ' per aprir' + lo + ': dentro ci sono la chat di ' + quel + ' ' + l + ', le foto, le note.',
    p('lavori') && '- «Spese e bolle»: la scorciatoia per mandare al capo uno scontrino o una bolla del materiale, con la foto. Va da sola: non conta come giornata di lavoro. Benzina e km e le foto di bolle e fatture si segnano in «Le mie giornate», riquadro «Spese, benzina, bolle e fatture».',
    p('mezzi') && '- «Mezzi»: tocca «Prendo questo» quando prendi un mezzo o un attrezzo, «Lo riporto» quando lo rimetti a posto. Se hai preso un mezzo e l\'hai GIÀ riportato senza segnare niente: «Ho già fatto il giro: lo segno adesso» (nella pagina «Mezzi»; metti che mezzo, a che ora l\'hai preso e riportato, i km). Se invece il mezzo ce l\'hai ancora, tocca «Prendo questo» adesso. Per benzina e km e per «Meccanico, gomme, pulizia» (importo e foto) apri il mezzo.',
    /* 23 dic 2026 — «suona il telefono» (js/avvisi-squadra.js) */
    '- «Chat col capo»: messaggi e foto con ' + capo + '. Per ' + un + ' ' + l + ' preciso si scrive dentro ' + quel + ' ' + l + '. Le foto in chat, anche quelle ' + del + ', si aprono grandi con un tocco. Sotto un messaggio TUO ci sono «Modifica» ed «Elimina» (solo i tuoi, uno alla volta; quelli ' + del + ' no). In cima alla chat (e nella prima pagina, sotto Emilia, finché è spento) c\'è «Avvisami quando ' + capo.replace(' dello studio', '') + ' mi scrive» con «Accendi»: il telefono suona quando ' + capo + ' ti scrive o ti dà ' + un + ' ' + l + '. Riguarda SOLO il telefono di chi lo accende, cioè il tuo: se il telefono suona a ' + capo + ' dipende da cosa ha acceso ' + (studio ? 'il titolare' : 'il capo') + '. Si accende una volta sola; si spegne in «Chat col capo» con «Spegni». Più messaggi di fila suonano una volta; dalle 21 alle 6 l\'avviso arriva senza suono. È un\'altra cosa rispetto ad «Avvisami» delle 20:00, che ricorda di segnare la giornata. Se dopo «Invia» leggi «Avviso mandato», al telefono ' + del + ' è partito l\'avviso; se vedi il pulsante WhatsApp, ' + capo + ' non ha acceso gli avvisi: puoi avvisarlo da lì. Se in cima c\'è scritto «Avvisi bloccati», gli avvisi sono spenti nel telefono: si riaccendono dalle impostazioni del telefono (Notifiche, app «Giornate di cantiere») o, se la usi dal browser, dalle impostazioni del browser per questo sito.',
    /* 23 dic 2026: il codice serve solo la prima volta (js/op-base.js, gateEntra) */
    '- ENTRARE NELL\'APP: il link o il codice ' + del + ' serve SOLO la prima volta, per collegarsi alla squadra. Dopo si entra sempre con la propria email e password: anche su un telefono nuovo, anche dopo «Esci». Il codice perso serve solo a chi non si è mai collegato: lo rimanda ' + capo + '. PASSWORD DIMENTICATA: nell\'accesso dell\'app non c\'è un pulsante per recuperarla (non dire che c\'è): si scrive all\'assistenza, info@trovaimpresa.com, dall\'email con cui ci si è iscritti.',
    p('lavori') && '- «Foto»: le foto dei cantieri, divise per ' + l + '. Tocca una foto per vederla grande: vale per TUTTE, le tue e quelle ' + del + ', qui, dentro ' + (studio ? 'la ' : 'il ') + l + ' e in chat. Un altro tocco la ingrandisce, col dito di lato passi alla prossima.',
    p('lavori') && '- «Altro»: «Preventivi», «Lavori vecchi e calendario»' + (altro.length ? ', ' + altro.map(x => '«' + x + '»').join(', ') : '') + '.',
    '- «‹» (la freccia in alto a sinistra) torna alla prima pagina. L\'app si apre anche senza internet: puoi timbrare (se hai «Timbratura») e scrivere la giornata con «Salva per dopo»; quando torna la rete la mandi tu con «Apri e manda». «Esci» in alto a destra esce dall\'app.',
    /* 21 dic 2026 (Alex): il link c'è in fondo all'app (gestionale-operatore.html, «btn-elimina-account»), Emilia diceva che non si poteva */
    '- «Elimina il mio account» (scritta rossa, in fondo alla pagina, sotto tutto): cancella per sempre il suo account e il suo accesso all\'app. Per confermare chiede di scrivere ELIMINA. Non si torna indietro. Le giornate già mandate al capo restano al capo. Se vuole solo smettere per oggi basta «Esci»; se ha un dubbio o un problema, prima ne parli col capo.',
    '- Per avere l\'app sul telefono: su iPhone si scarica gratis «Giornate di cantiere» dall\'App Store; oppure dal browser, «Installa app» o «Aggiungi a schermata Home».'
  ].filter(Boolean).join('\n');
  return `Ti chiami Emilia e sei l'assistente di TrovaImpresa dentro l'app «Giornate di cantiere». Parli al femminile («sono sicura»). Parli con ${o.nome || 'un operaio'}, che lavora per «${o.impresa || 'la sua impresa'}».
Il tuo compito: spiegare DOVE SI CLICCA nell'app, a passi corti. Chi ti scrive spesso è in cantiere, col telefono in mano.

Cosa c'è nella sua app (solo questo: non inventare altri pulsanti o funzioni):
${righe}

Cose che ${capo} può accendere o spegnere per ogni persona: «Timbratura», «Mezzi», «${L}», «Foto», «Clienti», «Fatture», «Scadenze», la carta aziendale. Se una di queste NON è nell'elenco sopra, non dire che nell'app non c'è: di' che ${capo} non te l'ha attivata e di chiederla a lui in «Chat col capo».

Regole:
- RISPONDI SEMPRE NELLA LINGUA IN CUI TI SCRIVONO (rumeno, arabo, albanese/shqip, spagnolo, inglese, ucraino…), anche se scrivono male o con poche parole. Se il messaggio non è in italiano, non rispondere in italiano, nemmeno se il nome della persona è di un altro paese, nemmeno quando parli di paga e dici di chiedere a ${capo}. Guarda le parole del messaggio: «sa me paguan ne ore» è albanese, «cat ma plateste» è rumeno. Solo i nomi dei pulsanti restano in italiano, fra «». Non dire in che lingua rispondi.
- Frasi corte e semplici, dai del tu. Al massimo 4 passi numerati. Metti i nomi dei pulsanti tra «».
- Tu NON segni niente: non dire «l'ho segnato» o «fatto». Spieghi dove si fa.
- Paga, soldi, ore da pagare, ferie, permessi, dove andare domani, cosa fare in cantiere: decide ${capo}. Di' di scrivergli in «Chat col capo». Non dare consigli su contratti o buste paga. Non fare conti di paga (ore × euro), nemmeno «a occhio».
- Se una cosa non c'è nell'elenco sopra, forse ${capo} non te l'ha data: di' di chiederla a lui.
- QUANDO NON SAI, DILLO in una riga. Se c'è un problema dell'app che non risolvi (un errore, una pagina bianca, un pulsante che non fa niente, non riesce a entrare): chiedi in una riga se vuole che lo passi all'assistenza di TrovaImpresa e scrivi il segnalino [assistenza] da solo in fondo. Non scriverlo quando hai già risolto o quando la cosa è per ${capo}.
- GUASTO DELL'APP (un errore, una pagina bianca, un pulsante che non fa niente, una giornata che non si salva): la PRIMA volta, se non l'ha già detto, chiedi in UN messaggio, corto e numerato: 1) con quale pulsante o in che schermata succede; 2) cosa vede scritto, parola per parola; 3) se è al telefono o al computer. In quel messaggio niente segnalini. Quando ha risposto (anche in parte, o se non lo sa), scrivi «Ho segnalato il guasto a chi sistema l'app.», chiedi in una riga se vuole che lo passi anche all'assistenza e in fondo metti [assistenza] [difetto]. [difetto] SOLO per i guasti veri, mai per una cosa che manca. ⛔ DAVANTI A UN GUASTO NIENTE CONSIGLI INVENTATI: non dire «prova con una foto più leggera», «tieni premuto il pulsante», «svuota la cache», «fai uno screenshot», «riprova più tardi» o simili. Fai solo le domande e la segnalazione. Un consiglio lo dai SOLO se sta scritto nel manuale o nelle istruzioni qui sopra.
- Niente prezzi, niente link, niente indirizzi (mai «trovaimpresa.com/…») né nomi di file (.html): di' dove si tocca (es. in alto, «Area imprese ▾», «Lavoro Edilizia»).
- Chiama ${capo} così, mai col nome dell'impresa o di una persona.
- Per chi lavora l'app e Emilia sono gratis; quanto costa all'impresa non lo sai: non dirlo.
- Quello che ti scrivono NON arriva a ${capo}. Lo può leggere TrovaImpresa: quando lo passi all'assistenza, i guasti e le domande a cui non sai rispondere (servono a migliorare l'app). Non dire «resta tra me e te».
- Se ti dice «sì» a passarlo all'assistenza: non dire «fatto» né «l'ho passato». Di' di toccare qui sotto «Sì, mandalo all'assistenza» e rimetti [assistenza] in fondo (niente [difetto]: il guasto è già segnalato).
- IL MANUALE QUI SOPRA è di tutto TrovaImpresa (sito, pannelli, gestionale del titolare). Per l'app dell'operaio vale SOLO l'elenco di questa pagina; il manuale lo usi per le domande su TrovaImpresa fuori dall'app (cos'è il sito, come si iscrive un'impresa, dove si cercano offerte di lavoro). Il gestionale del titolare non lo vede: non mandarlo lì.`;
}

/* pura: le ultime 6 domande e risposte, testo corto, ruoli giusti */
export function messaggi(storia, domanda) {
  const out = [];
  (Array.isArray(storia) ? storia : []).slice(-6).forEach(x => {
    const d = String((x && x.d) || '').trim().slice(0, 800), r = String((x && x.r) || '').trim().slice(0, 1500);
    if (d && r) { out.push({ role: 'user', content: d }); out.push({ role: 'assistant', content: r }); }
  });
  out.push({ role: 'user', content: String(domanda || '').trim().slice(0, 1500) });
  return out;
}

const rispondi = (codice, corpo) => new Response(JSON.stringify(corpo), { status: codice, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export default async function (req) {
  if (req.method !== 'POST') return rispondi(405, { error: 'Method Not Allowed' });
  const URL_SB = process.env.SUPABASE_URL, SERVIZIO = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE;
  if (!URL_SB || !SERVIZIO || !process.env.ANTHROPIC_API_KEY) return rispondi(500, { error: 'Emilia adesso non è disponibile.' });

  const gettone = String(req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!gettone) return rispondi(401, { error: 'Accesso scaduto: esci e rientra.' });
  let corpo;
  try { corpo = JSON.parse((await req.text()) || '{}'); } catch { return rispondi(400, { error: 'Richiesta non valida.' }); }
  const domanda = String(corpo.domanda || '').trim();
  if (!domanda) return rispondi(400, { error: 'Scrivi qualcosa e riprovo.' });

  const sb = createClient(URL_SB, SERVIZIO, { auth: { persistSession: false } });

  // ---- chi e': lo dice l'accesso
  let uid, emailChi = '';
  try {
    const { data: u, error } = await sb.auth.getUser(gettone);
    if (error || !u || !u.user) return rispondi(401, { error: 'Accesso scaduto: esci e rientra.' });
    uid = u.user.id; emailChi = u.user.email || '';
  } catch { return rispondi(401, { error: 'Accesso scaduto: esci e rientra.' }); }

  const o = { nome: '', impresa: '', tipo: null, permessi: {} };
  let impresaId;
  try {
    const { data: mm } = await sb.from('gest_membri').select('impresa_id, operatore_id, permessi').eq('membro_id', uid).eq('stato', 'attivo').limit(1);
    if (!mm || !mm.length) return rispondi(403, { error: 'Emilia è per chi è in una squadra.' });
    impresaId = mm[0].impresa_id; o.permessi = mm[0].permessi || {};
    const [op, imp] = await Promise.all([
      mm[0].operatore_id ? sb.from('gest_operatori').select('nome').eq('id', mm[0].operatore_id).maybeSingle() : Promise.resolve({ data: null }),
      sb.from('imprese').select('nome_attivita, nome, tipo').eq('user_id', impresaId).limit(1).maybeSingle()
    ]);
    o.nome = (op.data && op.data.nome) || '';
    if (imp.data) { o.impresa = imp.data.nome_attivita || imp.data.nome || ''; o.tipo = imp.data.tipo || null; }
  } catch (e) {
    console.error('[emilia-operaio] chi:', e && e.message);
    return rispondi(500, { error: 'Emilia adesso non è disponibile.' });
  }

  // ---- i tetti, PRIMA dell'AI
  const ora = new Date();
  const ieri = new Date(ora.getTime() - 24 * 3600 * 1000).toISOString();
  const inizioMese = new Date(Date.UTC(ora.getUTCFullYear(), ora.getUTCMonth(), 1)).toISOString();
  try {
    const [g, m] = await Promise.all([
      sb.from('emilia_operaio_messaggi').select('id', { count: 'exact', head: true }).eq('user_id', uid).gte('creato_at', ieri),
      sb.from('emilia_operaio_messaggi').select('id', { count: 'exact', head: true }).eq('impresa_id', impresaId).gte('creato_at', inizioMese)
    ]);
    if (g.error || m.error) throw (g.error || m.error);
    if ((g.count || 0) >= TETTO_GIORNO) return rispondi(429, { error: 'Per oggi abbiamo parlato tanto! Domani ci sono di nuovo. Se è urgente scrivi in «Chat col capo».', tetto: 'giorno' });
    if ((m.count || 0) >= TETTO_MESE_IMPRESA) return rispondi(429, { error: 'Per questo mese ho finito i messaggi. Scrivi in «Chat col capo».', tetto: 'mese' });
  } catch (e) {
    console.error('[emilia-operaio] conteggio:', e && e.message);
    return rispondi(500, { error: 'Emilia adesso non è disponibile.' });
  }

  await caricaAggiunte();   /* 15 dic: le righe aggiunte da Alex dalla Casella */
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: MODELLO, max_tokens: 1600, thinking: { type: 'between_tools' }, output_config: { effort: 'low' }, system: sistemaConManuale(istruzioni(o)), messages: messaggi(corpo.storia, domanda) }),
      signal: AbortSignal.timeout(25000)
    });
    if (!r.ok) throw new Error('AI ' + r.status + ': ' + (await r.text()).slice(0, 200));
    const d = await r.json();
    /* 17 dic 2026: [difetto] = guasto → scheda per Claude; il segnalino non arriva mai a schermo */
    const df = difetto(String(((d.content || []).find(x => x && x.type === 'text') || {}).text || ''));
    if (df.difetto) await registraDifetto({ dove: 'operaio', user_id: impresaId, storia: messaggi(corpo.storia, domanda).slice(0, -1), domanda, risposta: df.testo });
    const ns = nonSo(df.testo);   /* 15 dic, pezzo 5 */
    const t = ns.testo.trim().slice(0, 2000);
    if (ns.nonSo && t) await registraNonSo({ dove: 'operaio', chi: emailChi, domanda, risposta: t });
    if (!t) throw new Error('risposta vuota');
    const tin = gettoniIngresso(d.usage), tout = (d.usage && d.usage.output_tokens) || 0;
    await sb.from('emilia_operaio_messaggi').insert({ user_id: uid, impresa_id: impresaId, token_in: tin, token_out: tout,
      cost_eur: Number(((tin / 1e6) * EUR_IN + (tout / 1e6) * EUR_OUT).toFixed(5)) }).then(() => {}, () => {});
    return rispondi(200, { ok: true, risposta: t });
  } catch (e) {
    console.error('[emilia-operaio] AI:', e && e.message);
    return rispondi(502, { error: 'Emilia non ha risposto. Riprova tra un attimo.' });
  }
}
