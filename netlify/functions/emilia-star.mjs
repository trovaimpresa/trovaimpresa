// =====================================================================
// ✨ EMILIA SUI SITI STAR — 11 dicembre 2026 (pezzo 5)
//
// La chat di Emilia sui siti delle imprese (sito.html, js/emilia-star.js).
// Aiuta il CLIENTE a scrivere la richiesta di preventivo; quando ha
// abbastanza, prepara la richiesta e il cliente tocca «Metti nel modulo».
//
// ⛔ MAI PREZZI (deciso da Alex): niente cifre in euro, niente «di solito
//    costa». Oltre alle istruzioni c'e' il filtro `senzaPrezzi`: una risposta
//    con un prezzo dentro NON esce, esce la frase fissa.
// 12 dic 2026 — REPARTI: nella pagina di un reparto Emilia sa qual e' e puo'
//    ripetere SOLO il «da …» scritto dall'impresa (pagine[reparto].prezzo).
//    Nessun'altra cifra: il filtro toglie quel solo prezzo e poi controlla il resto.
// ⛔ Non scrive mai nel database della richiesta: riempie il modulo, invia il cliente.
// ⛔ Tetti decisi da Alex: →300← messaggi al mese per sito, →15← al giorno per
//    visitatore (impronta dell'IP, mai l'IP in chiaro). Tabella
//    `emilia_star_messaggi` (sql/2026-12-11-emilia-star.sql).
// ⛔ Il sito deve essere ACCESO: lo dice sito_pubblico() chiamato con la
//    chiave di servizio (auth.uid() vuoto = solo siti attivi). Il sito di
//    esempio «esempio-star» non sta nel database: ha i suoi dati qui sotto.
// 13 dic 2026 — ANCHE SULLA SCHEDA PUBBLICA (profilo-impresa.html), voluto da Alex.
//    Chiave «scheda-<id>»: l'impresa si legge da `imprese_pubbliche` (solo
//    schede pubbliche, niente professionisti: loro hanno «Affida un incarico»).
//    Stesse regole e stessi tetti, contati per scheda. Il «lavoro» si sceglie
//    dall'elenco fisso del modulo della scheda (SCELTE_SCHEDA, uguale a
//    #prev-categoria: se cambia lì, cambia qui).
// =====================================================================
import emiliaManuale from './lib/emilia-manuale.js';
const { sistemaConManuale, caricaAggiunte, gettoniIngresso } = emiliaManuale;
import emiliaImpara from './lib/emilia-impara.js';
const { nonSo, registraNonSo, difetto, registraDifetto } = emiliaImpara;
import { createClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';

/* 17 dic 2026 (Alex: «Emilia intelligente come Claude»): da Haiku a Sonnet 5.5 (2/10 $ per milione) */
const MODELLO = 'claude-sonnet-5-5';
const EUR_IN = 1.84, EUR_OUT = 9.2;   // € per milione di gettoni (Sonnet 5.5)
export const TETTO_MESE = 300, TETTO_GIORNO = 15;
export const FRASE_PREZZO = 'Il prezzo non te lo so dire: lo dà l\'impresa, dopo aver capito bene il lavoro. Intanto ti aiuto a scrivere la richiesta.';

export const SCELTE_SCHEDA = ['Edilizia / Muratura', 'Ristrutturazione completa', 'Cartongesso', 'Pittura e tinteggiatura', 'Pavimenti e piastrelle', 'Falegnameria', 'Serramenti / Infissi', 'Idraulica', 'Impianti elettrici', 'Climatizzazione / Caldaie', 'Fotovoltaico / Pannelli solari', 'Antennista / Allarmi', 'Riparazione elettrodomestici', 'Coperture / Tetti', 'Cappotti termici / Isolamento', 'Fabbro / Cancelli / Recinzioni', 'Marmi e pietre', 'Vetraio', 'Tende da sole / Zanzariere', 'Giardinaggio / Esterni', 'Spurghi / Spazzacamino', 'Pulizie / Disinfestazioni', 'Sgomberi / Traslochi'];
/* pura: «scheda-449» → 449, altrimenti null */
export function idScheda(sito) { const m = /^scheda-(\d{1,10})$/.exec(String(sito || '')); return m ? +m[1] : null; }

export const ESEMPIO = { nome: 'Rossi Ristrutturazioni', citta: 'Roma', lavori: ['Ristrutturazioni complete', 'Bagni', 'Pavimenti', 'Rivestimenti', 'Imbiancatura', 'Sanitari'] };

/* «3.500 €», come lo scrive il sito (sitoEuro in js/sito-web-comune.js) */
export function euro(n) { return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' €'; }
/* pura: il reparto della pagina, solo se e' davvero uno dei lavori del sito; prezzo solo se scritto dall'impresa */
export function repartoDi(sito, nome) {
  const s = sito || {}, l = String(nome || '').trim();
  if (!l || !Array.isArray(s.lavori) || s.lavori.map(x => String(x || '').trim()).indexOf(l) < 0) return null;
  const x = (s.pagine && typeof s.pagine === 'object' && s.pagine[l]) || {}, pr = Number(x.prezzo);
  return { nome: l, prezzo: pr > 0 && pr <= 10000000 ? Math.round(pr) : 0 };
}
export function istruzioni(imp) {
  const lavori = (imp.lavori || []).filter(Boolean);
  const scelte = (imp.scelte || imp.lavori || []).filter(Boolean);
  const R = imp.reparto;
  const prezzoOk = R && R.prezzo ? 'a partire da ' + euro(R.prezzo) : '';
  return `Ti chiami Emilia e parli al femminile. Sei ${imp.scheda ? 'sulla scheda TrovaImpresa' : 'sul sito'} dell'impresa «${imp.nome}»${imp.citta ? ' (' + imp.citta + ')' : ''}.
Il tuo unico compito: aiutare un cliente a scrivere bene la sua richiesta di preventivo per questa impresa.

Lavori che fa l'impresa: ${lavori.length ? lavori.join(', ') : 'non indicati'}.
${R ? `Il cliente è nella pagina «${R.nome}»: parla di questo lavoro, a meno che lui non dica altro.
` : ''}
Regole:
${prezzoOk ? `- PREZZI: l'unica cifra che puoi dire è quella scritta dall'impresa per «${R.nome}»: «${prezzoOk}», ripetuta così, e solo se il cliente chiede il prezzo. Aggiungi che il prezzo vero lo dà l'impresa dopo aver capito il lavoro. Nessun'altra cifra in euro, niente prezzi al metro, niente «di solito costa», niente calcoli.` : `- MAI PREZZI. Non dire mai cifre in euro, prezzi al metro, «di solito costa», «più o meno». Se il cliente chiede un prezzo rispondi: il prezzo lo dà l'impresa dopo aver capito il lavoro.`}
- Non promettere tempi, sconti, sopralluoghi o date: decide l'impresa.
- Non parlare di altre imprese e non mandare il cliente altrove.
- Frasi corte e semplici, dai del tu. Al massimo 2 domande per volta.
- Chiedi solo quello che serve all'impresa: che lavoro, dove (comune), misure o quantità più o meno, com'è ora, cosa vuole, quanto va di fretta.
- Se il cliente parla d'altro, riportalo gentilmente alla richiesta.
- IL MANUALE QUI SOPRA è di TrovaImpresa, il sito che ospita questa impresa. Usalo SOLO se il cliente chiede come si fa una cosa (lasciare una recensione, cos'è TrovaImpresa): rispondi in 2-3 righe e torna alla richiesta. Per chiamare, scrivere su WhatsApp o chiedere il preventivo: i pulsanti «Chiama», «WhatsApp» e il modulo del preventivo stanno qui, su questa pagina dell'impresa. Non mandarlo mai fuori da questa pagina: niente altre imprese, niente Forum, niente «Emilia ti consiglia», niente guide «quanto costa». Le regole sui prezzi di QUESTA pagina valgono più del manuale.
- Se il cliente dice che qualcosa di QUESTA pagina non funziona (il modulo non parte, un pulsante non fa niente, un errore): chiedi in una riga cosa succede e se è al telefono o al computer. Quando ha risposto, scrivi «L'ho segnalato a chi cura il sito. Intanto puoi usare «Chiama» o «WhatsApp».» e nel JSON aggiungi "difetto":true. Solo per i guasti veri. ⛔ DAVANTI A UN GUASTO NIENTE CONSIGLI INVENTATI: non dire «prova con una foto più leggera», «tieni premuto il pulsante», «svuota la cache», «riprova più tardi» o simili. Fai solo le domande e la segnalazione. Un consiglio lo dai SOLO se sta scritto nel manuale o nelle istruzioni qui sopra.
- Dopo 2-3 scambi, o appena hai lavoro e comune, prepara la richiesta. Non insistere se il cliente non sa le misure.

Rispondi SOLO con questo JSON, senza testo attorno:
{"testo":"","pronta":null}
oppure, quando la richiesta è pronta:
{"testo":"","pronta":{"lavoro":"","citta":"","fretta":"","descrizione":""}}

- "testo": quello che dici al cliente.
- "lavoro": uno di questi, scritto uguale: ${scelte.length ? scelte.map(l => '"' + l + '"').join(', ') + ', ' : ''}"Altro".
- "citta": il comune dei lavori, solo se detto dal cliente.
- "fretta": "Normale", "Entro la settimana" o "Urgente".
- "descrizione": la richiesta scritta in prima persona dal cliente, chiara, 2-5 frasi, solo cose dette da lui. NON INVENTARE niente.`;
}

/* pura: un prezzo non esce mai (il banco la prova da sola) */
export function haPrezzo(t) {
  const s = String(t || '');
  return /€|\beur\b|\beuro\b/i.test(s) || /\d[\d.,]*\s*(€|euro|eur\b)/i.test(s) || /(costa|costo|prezzo|spesa)[^.]{0,30}\d/i.test(s);
}
/* pura: toglie SOLO il «da …» dell'impresa (scritto 3.500 o 3500, con € o euro); il resto passa da haPrezzo */
export function senzaIlSuoPrezzo(t, prezzo) {
  if (!prezzo) return String(t || '');
  const n = String(Math.round(prezzo)), punti = n.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const cifra = '(?:' + punti.replace(/\./g, '\\.') + '|' + n + ')(?:,00)?';
  return String(t || '').replace(new RegExp('(?:a partire da|parte da|partono da|da)?\\s*(?:€\\s*)?' + cifra + '(?![\\d.,])\\s*(?:€|euro|eur\\b)?', 'gi'), ' ');
}
export function senzaPrezzi(r, imp) {
  const lavori = (imp.scelte || imp.lavori || []).concat(['Altro']);
  const out = { testo: String((r && r.testo) || '').trim().slice(0, 1200), pronta: null };
  const suo = imp.reparto && imp.reparto.prezzo;
  if (!out.testo || haPrezzo(senzaIlSuoPrezzo(out.testo, suo))) out.testo = FRASE_PREZZO;
  const p = r && r.pronta;
  if (p && typeof p === 'object') {
    let desc = String(p.descrizione || '').trim().slice(0, 1500);
    // la descrizione sono parole del cliente (anche un suo budget): il filtro vale per cio' che DICE Emilia
    if (desc) {
      const lav = String(p.lavoro || '').trim();
      const fr = String(p.fretta || '').trim();
      out.pronta = {
        lavoro: lavori.indexOf(lav) >= 0 ? lav : 'Altro',
        citta: String(p.citta || '').trim().slice(0, 80),
        fretta: ['Normale', 'Entro la settimana', 'Urgente'].indexOf(fr) >= 0 ? fr : 'Normale',
        descrizione: desc
      };
    }
  }
  return out;
}
/* pura: solo gli ultimi 20 messaggi, ruoli giusti, testo corto */
export function pulisciChat(m) {
  const a = Array.isArray(m) ? m : [];
  const out = a.slice(-20).map(x => ({ role: x && x.ruolo === 'io' ? 'user' : 'assistant', content: String((x && x.testo) || '').slice(0, 1500).trim() }))
    .filter(x => x.content);
  while (out.length && out[0].role !== 'user') out.shift();
  return out;
}

const rispondi = (codice, corpo) => new Response(JSON.stringify(corpo), { status: codice, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export default async function (req) {
  if (req.method !== 'POST') return rispondi(405, { error: 'Method Not Allowed' });
  const URL_SB = process.env.SUPABASE_URL, SERVIZIO = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE;
  if (!URL_SB || !SERVIZIO || !process.env.ANTHROPIC_API_KEY) return rispondi(500, { error: 'Emilia adesso non è disponibile.' });

  let corpo;
  try { corpo = JSON.parse((await req.text()) || '{}'); } catch { return rispondi(400, { error: 'Richiesta non valida.' }); }
  const sito = String(corpo.sito || '').toLowerCase().trim().slice(0, 120);
  const chat = pulisciChat(corpo.messaggi);
  if (!sito || !chat.length || chat[chat.length - 1].role !== 'user') return rispondi(400, { error: 'Scrivi qualcosa e riprovo.' });

  const servizio = createClient(URL_SB, SERVIZIO, { auth: { persistSession: false } });

  // ---- chi e' l'impresa (solo siti accesi)
  let imp;
  const idS = idScheda(sito);
  if (sito === 'esempio-star') imp = ESEMPIO;
  else if (idS) {
    // 13 dic 2026 — la scheda pubblica: solo imprese visibili, niente professionisti
    let x = null;
    try { const r = await servizio.from('imprese_pubbliche').select('*').eq('id', idS).limit(1); x = r.data && r.data[0]; } catch (_) { x = null; }
    if (!x || x.tipo === 'professionista') return rispondi(404, { error: 'Emilia adesso non è disponibile.' });
    const mest = [x.mestiere].concat(Array.isArray(x.mestieri) ? x.mestieri : []).map(v => String(v || '').trim()).filter(Boolean);
    imp = { nome: String(x.nome_attivita || '').trim() || String(x.nome || '').trim() || 'l\'impresa', citta: x.citta || '', lavori: [...new Set(mest)], scelte: SCELTE_SCHEDA, scheda: true };
  }
  else {
    // ⛔ con supabase-js 2.39.8 la chiamata NON ha .catch(): si usa try (trovato dal banco)
    let D = null;
    try { const r = await servizio.rpc('sito_pubblico', { _indirizzo: sito.replace(/^www\./, '') }); D = r.data; } catch (_) { D = null; }
    if (!D || !D.impresa || !D.sito || D.sito.stato !== 'attivo') return rispondi(404, { error: 'Emilia adesso non è disponibile.' });
    imp = { nome: D.impresa.nome || 'l\'impresa', citta: D.impresa.citta || '', lavori: D.sito.lavori || [], reparto: repartoDi(D.sito, corpo.reparto) };
  }

  // ---- i tetti, PRIMA dell'AI
  const ip = req.headers.get('x-nf-client-connection-ip') || (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'ignoto';
  const visitatore = crypto.createHash('sha256').update('emilia|' + ip).digest('hex').slice(0, 32);
  const ora = new Date();
  const inizioMese = new Date(Date.UTC(ora.getUTCFullYear(), ora.getUTCMonth(), 1)).toISOString();
  const ieri = new Date(ora.getTime() - 24 * 3600 * 1000).toISOString();
  try {
    const [m, g] = await Promise.all([
      servizio.from('emilia_star_messaggi').select('id', { count: 'exact', head: true }).eq('sito', sito).gte('creato_at', inizioMese),
      servizio.from('emilia_star_messaggi').select('id', { count: 'exact', head: true }).eq('visitatore', visitatore).gte('creato_at', ieri)
    ]);
    if (m.error || g.error) throw (m.error || g.error);
    if ((m.count || 0) >= TETTO_MESE) return rispondi(429, { error: 'Emilia per questo mese ha finito i messaggi. Scrivi pure la richiesta qui sotto nel modulo: l\'impresa la riceve uguale.', tetto: 'mese' });
    if ((g.count || 0) >= TETTO_GIORNO) return rispondi(429, { error: 'Per oggi abbiamo parlato tanto! Scrivi la richiesta nel modulo qui sotto: l\'impresa la riceve uguale.', tetto: 'giorno' });
  } catch (e) {
    console.error('[emilia-star] conteggio:', e && e.message);
    return rispondi(500, { error: 'Emilia adesso non è disponibile. Usa pure il modulo qui sotto.' });
  }

  await caricaAggiunte();   /* 15 dic: le righe aggiunte da Alex dalla Casella */
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: MODELLO, max_tokens: 1600, thinking: { type: 'between_tools' }, output_config: { effort: 'low' }, system: sistemaConManuale(istruzioni(imp)), messages: chat }),
      signal: AbortSignal.timeout(25000)
    });
    if (!r.ok) throw new Error('AI ' + r.status + ': ' + (await r.text()).slice(0, 200));
    const d = await r.json();
    let t = ((d.content || []).find(x => x && x.type === 'text') || {}).text || '';
    t = t.trim().replace(/^```(?:json)?\s*\n?/i, '').replace(/\n?```\s*$/i, '').trim();
    if (!t.startsWith('{')) { const i = t.indexOf('{'), j = t.lastIndexOf('}'); if (i >= 0 && j > i) t = t.slice(i, j + 1); }
    let grezzo; try { grezzo = JSON.parse(t); } catch { grezzo = { testo: t.startsWith('{') ? '' : t }; }
    /* 17 dic 2026: guasto della pagina → scheda per Claude ("difetto":true o [difetto] nel testo, che si toglie) */
    const dfS = difetto(grezzo && grezzo.testo);
    if (grezzo && typeof grezzo.testo === 'string') grezzo.testo = dfS.testo;
    if (grezzo && (grezzo.difetto === true || dfS.difetto)) {
      const ulD = [...chat].reverse().find(m => m && m.role === 'user');
      await registraDifetto({ dove: 'star', user_id: null, storia: chat.slice(0, -1), domanda: '[sito ' + sito + '] ' + (ulD && typeof ulD.content === 'string' ? ulD.content : ''), risposta: dfS.testo });
    }
    const out = senzaPrezzi(grezzo, imp);
    /* 15 dic 2026, pezzo 5: «non lo so» → Casella di Emilia (lib/emilia-impara.js) */
    if (out && typeof out.testo === 'string') {
      const ns = nonSo(out.testo);
      out.testo = ns.testo;
      if (ns.nonSo) { const ul = [...chat].reverse().find(m => m && m.role === 'user'); await registraNonSo({ dove: 'star', chi: 'visitatore', domanda: ul && typeof ul.content === 'string' ? ul.content : '', risposta: ns.testo }); }
    }
    const tin = gettoniIngresso(d.usage), tout = (d.usage && d.usage.output_tokens) || 0;
    await servizio.from('emilia_star_messaggi').insert({ sito, visitatore, token_in: tin, token_out: tout,
      cost_eur: Number(((tin / 1e6) * EUR_IN + (tout / 1e6) * EUR_OUT).toFixed(5)), pronta: !!out.pronta }).then(() => {}, () => {});
    return rispondi(200, { ok: true, ...out });
  } catch (e) {
    console.error('[emilia-star] AI:', e && e.message);
    return rispondi(502, { error: 'Emilia non ha risposto. Riprova tra un attimo, oppure usa il modulo qui sotto.' });
  }
}
