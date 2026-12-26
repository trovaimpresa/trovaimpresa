// =====================================================================
// 15-16 dic 2026 — EMILIA CONOSCE I DATI DELL'ISCRITTO (pezzo 1 del piano)
//
// Usato da ai-claude.js, azione 'supporto' (la chat di Emilia nei pannelli
// impresa, artigiano, professionisti).
//
// ⛔ SOLO LETTURA, SOLO SUL SERVER. L'impresa e' quella ricavata dal gettone
//    dell'accesso (ai-claude.js, passo 2): MAI un id mandato dal browser.
//    Qui non si scrive niente nel database.
// ⛔ Ogni lettura ha un tetto di tempo: se una non risponde, Emilia risponde
//    lo stesso senza quel pezzo (meglio una riga in meno che un errore).
// ⚠️ I 4 requisiti di «Emilia può consigliarti» e le 7 voci del profilo
//    vengono dalle funzioni del database (emilia_requisiti, profilo_stato):
//    UN posto solo, le stesse che usano le card del pannello.
// =====================================================================

const ap = require('./appuntamenti');
const TEMPO = 3000;

function conTempo(p, ms) {
  let t;
  const scaduta = new Promise((_, no) => { t = setTimeout(() => no(new Error('tempo')), ms); if (t && t.unref) t.unref(); });
  return Promise.race([Promise.resolve(p), scaduta]).finally(() => clearTimeout(t));
}
async function prova(p) {
  try { const r = await conTempo(p, TEMPO); return (r && !r.error) ? r : null; } catch (e) { return null; }
}

const pulisci = (s, n) => String(s == null ? '' : s).replace(/[\[\]\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n || 60);

function dataIt(d) {
  if (!d) return '';
  const x = new Date(String(d).length <= 10 ? d + 'T12:00:00Z' : d);
  if (isNaN(x)) return '';
  return x.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Rome' });
}
function oggiRoma() {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }); // AAAA-MM-GG
}
function piuGiorni(ymd, n) {
  const d = new Date(ymd + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/* Legge tutto in parallelo e restituisce il blocco di testo per Emilia. */
async function datiPannello(supabase, impresaId) {
  const imp = await prova(supabase.from('imprese')
    .select('id, user_id, nome, citta, mestiere, tipo')
    .eq('id', impresaId).maybeSingle());
  const i = imp && imp.data;
  if (!i) return '';
  const uid = i.user_id;
  const oggi = oggiRoma();

  const [req, stato, prev, dalsito, rec, fotoTot, scad, sito, ctt, app1, app2] = await Promise.all([
    prova(supabase.rpc('emilia_requisiti', { _id: impresaId })),
    prova(supabase.rpc('profilo_stato', { _id: impresaId })),
    prova(supabase.from('preventivi')
      .select('id, nome, tipo_lavoro, citta, created_at')
      .eq('impresa_id', impresaId).is('risposta', null).is('risposta_at', null).is('esito', null)   /* 26 dic: risposta_at, chi ha scritto in chat o proposto un giorno ha risposto; 24 dic 2026: ne' «Ci ho parlato» ne' «Non posso» */
      .order('created_at', { ascending: false }).limit(40)),
    uid ? prova(supabase.from('gest_dalsito').select('preventivo_id, stato').eq('user_id', uid)) : null,
    prova(supabase.from('feedback_clienti')
      .select('nome_cliente, stelle, created_at, risposta_impresa')
      .eq('impresa_id', impresaId)
      .order('created_at', { ascending: false }).limit(60)),
    uid ? prova(supabase.from('lavori_foto').select('id', { count: 'exact', head: true }).eq('owner_id', uid)) : null,
    uid ? prova(supabase.from('gest_scadenze')
      .select('titolo, data_scadenza')
      .eq('user_id', uid).eq('stato', 'aperta').is('eliminato_il', null)
      .lte('data_scadenza', piuGiorni(oggi, 30))
      .order('data_scadenza', { ascending: true }).limit(8)) : null,
    prova(supabase.from('siti_imprese')
      .select('stato, dominio, indirizzo, piano, periodo, prova_fino, attivato_il, sospeso_il')
      .eq('impresa_id', impresaId)
      .order('created_at', { ascending: false }).limit(1)),
    /* 21 dic 2026 (caso MAR 2000): i tocchi dei clienti su Chiama/WhatsApp/Email/Sito
       della scheda, ultimi 60 giorni. Senza, Emilia diceva «potrebbero essere visite». */
    prova(supabase.from('contatti')
      .select('tipo, visitatore, created_at')
      .eq('impresa_id', impresaId)
      .gte('created_at', piuGiorni(oggi, -60) + 'T00:00:00Z')
      .order('created_at', { ascending: false }).limit(200)),
    /* 26 dic 2026: gli appuntamenti coi clienti (lib/appuntamenti.js) */
    prova(supabase.from('preventivi').select('nome, appuntamento').eq('impresa_id', impresaId).not('appuntamento', 'is', null).limit(60)),
    prova(supabase.from('incarichi_richieste').select('nome, appuntamento').eq('professionista_id', impresaId).not('appuntamento', 'is', null).limit(60))
  ]);

  const righe = [];
  righe.push(`Oggi è il ${dataIt(oggi)}. Impresa: ${pulisci(i.nome, 80)}${i.citta ? ' (' + pulisci(i.citta, 40) + ')' : ''}${i.mestiere ? ', ' + pulisci(i.mestiere, 40) : ''}.`);

  /* richieste di preventivo senza risposta (né dal pannello né chiuse o fatte nel gestionale) */
  if (prev && Array.isArray(prev.data)) {
    const chiuse = new Set(((dalsito && dalsito.data) || [])
      .filter(d => d.stato === 'chiusa' || d.stato === 'preventivo').map(d => String(d.preventivo_id)));
    const aperte = prev.data.filter(p => !chiuse.has(String(p.id)));
    if (!aperte.length) righe.push('Richieste di preventivo senza risposta: nessuna.');
    else {
      righe.push(`Richieste di preventivo senza risposta: ${aperte.length}. Le più recenti: ` +
        aperte.slice(0, 3).map(p => `${pulisci(p.nome, 30) || 'un cliente'}, ${pulisci(p.tipo_lavoro, 50) || 'lavoro non scritto'}${p.citta ? ', ' + pulisci(p.citta, 30) : ''}, arrivata il ${dataIt(p.created_at)}`).join(' · ') + '.');
    }
  }

  const apps = [].concat((app1 && app1.data) || [], (app2 && app2.data) || []).filter(x => ap.vivo(x.appuntamento))
    .sort((a, b) => (a.appuntamento.giorno + a.appuntamento.ora < b.appuntamento.giorno + b.appuntamento.ora ? -1 : 1));
  if (!apps.length && app1 && Array.isArray(app1.data)) righe.push('Appuntamenti coi clienti in programma: nessuno.');
  if (apps.length) righe.push(`Appuntamenti coi clienti: ` + apps.slice(0, 5).map(x => {
    const a = x.appuntamento, chi = pulisci(x.nome, 30) || 'un cliente';
    return a.stato === 'fissato' ? `${chi}, FISSATO ${ap.quando(a)}` : a.stato === 'proposto' ? `${chi}, proposto ${ap.quando(a)}, il cliente non ha ancora risposto`
      : `${chi} non può ${ap.dettoGiorno(a.giorno)} e preferisce ${ap.vuole(a.vuole)}: va scelta l'ora`; }).join(' · ') + '.');

  /* recensioni senza risposta */
  if (rec && Array.isArray(rec.data)) {
    const tutte = rec.data;
    const senza = tutte.filter(r => !String(r.risposta_impresa || '').trim());
    righe.push(`Recensioni ricevute: ${tutte.length}${tutte.length >= 60 ? ' o più' : ''}; senza la tua risposta: ${senza.length}` +
      (senza.length ? '. Le più recenti: ' + senza.slice(0, 3).map(r => `${pulisci(r.nome_cliente, 30) || 'un cliente'} (${r.stelle || '?'} stelle, ${dataIt(r.created_at)})`).join(' · ') : '') + '.');
  }

  /* il profilo (le 7 voci) e i 4 requisiti di «Emilia può consigliarti» */
  const r = req && req.data;
  const s = stato && stato.data;
  if (r) {
    const manca7 = [];
    if (!r.telefono) manca7.push('telefono');
    if (!r.piva) manca7.push(r.piva_testo ? 'partita IVA da controllare (deve avere 11 cifre)' : 'partita IVA');
    if (!r.logo) manca7.push('logo');
    if (!r.descrizione) manca7.push(r.descrizione_n ? `descrizione più lunga (ne ha ${r.descrizione_n} lettere su 150)` : 'descrizione');
    if (!r.foto) manca7.push(`3 foto dei lavori (ne ha ${+r.foto_n || 0})`);
    if (!r.citta) manca7.push('città');
    if (!r.mestiere) manca7.push('mestiere');
    righe.push(`Profilo: ${7 - manca7.length} cose su 7` + (manca7.length ? ` — mancano: ${manca7.join(', ')}` : ' — completo') + '.' +
      (s && s.sbloccato === false ? ' Il pannello è ancora chiuso dalla pagina «Compila il tuo profilo» (si apre con 6 su 7).' : ''));
    const prof = r.logo && r.descrizione && r.telefono && r.citta && r.mestiere;
    const manca4 = [];
    if (!r.piva) manca4.push('partita IVA');
    if (!r.foto) manca4.push('almeno 3 foto dei lavori');
    if (!prof) manca4.push('profilo completo');
    if (!r.sito) manca4.push('un sito internet');
    righe.push(`Per essere consigliata da Emilia ai clienti: ${4 - manca4.length} su 4` + (manca4.length ? ` — manca: ${manca4.join(', ')}` : ' — tutto in ordine, Emilia la consiglia') + '.');
  }

  /* foto */
  if (r || fotoTot) {
    const tot = fotoTot && typeof fotoTot.count === 'number' ? fotoTot.count : null;
    righe.push(`Foto dei lavori: ${r ? (+r.foto_n || 0) + ' visibili ai clienti' : ''}${tot != null ? (r ? ', ' : '') + tot + ' caricate in tutto' : ''}.`);
  }

  /* scadenze (aperte, già scadute o nei prossimi 30 giorni) */
  if (scad && Array.isArray(scad.data)) {
    if (!scad.data.length) righe.push('Scadenze aperte nei prossimi 30 giorni: nessuna.');
    else righe.push('Scadenze aperte, già passate o nei prossimi 30 giorni: ' +
      scad.data.map(x => `${pulisci(x.titolo, 50)} il ${dataIt(x.data_scadenza)}${x.data_scadenza < oggi ? ' (GIÀ SCADUTA)' : (x.data_scadenza === oggi ? ' (OGGI)' : '')}`).join(' · ') + '.');
  }

  /* «Chiamate e messaggi»: chi ha toccato i tasti della scheda */
  if (ctt && Array.isArray(ctt.data)) {
    const NOMI = { telefono: 'Chiama', whatsapp: 'WhatsApp', email: 'Email', sito: 'Sito' };
    const persone = new Set(ctt.data.map((x, k) => x.visitatore || ('n' + k))).size;
    if (!ctt.data.length) righe.push('«Chiamate e messaggi» negli ultimi 60 giorni: nessun cliente ha toccato i tasti della scheda.');
    else righe.push(`«Chiamate e messaggi» negli ultimi 60 giorni: ${persone} ${persone === 1 ? 'persona ha' : 'persone hanno'} toccato i tasti della scheda. I più recenti: ` +
      ctt.data.slice(0, 5).map(x => `tasto «${NOMI[x.tipo] || 'contatto'}» il ${dataIt(x.created_at)}`).join(' · ') +
      '. Nome e numero di questi clienti il sito NON li ha: chi tocca «Chiama» telefona dal suo telefono. Il numero si trova nelle chiamate ricevute (o su WhatsApp) di quei giorni.');
  }

  /* TrovaImpresa Studio Web */
  if (sito && Array.isArray(sito.data)) {
    const w = sito.data[0];
    if (!w) righe.push('TrovaImpresa Studio Web: non l\'ha ancora chiesto.');
    else if (w.stato === 'attivo') righe.push(`TrovaImpresa Studio Web: online${w.dominio ? ' su ' + pulisci(w.dominio, 60) : ''}${w.piano || w.periodo ? ' (' + pulisci(w.periodo || w.piano, 20) + ')' : ''}${w.attivato_il ? ', attivo dal ' + dataIt(w.attivato_il) : ''}.`);
    else righe.push(`TrovaImpresa Studio Web: iniziato ma non ancora online (stato «${pulisci(w.stato, 20)}»)${w.prova_fino ? ', anteprima fino al ' + dataIt(w.prova_fino) : ''}.`);
  }

  return 'I DATI DI QUESTO ISCRITTO, letti adesso dal database (solo lettura). ' +
    'Usali SOLO quando servono alla domanda («cosa mi manca?», «ho richieste?», «come sta il mio profilo?», «ho scadenze?»). ⛔ Se la domanda NON è su queste cose, NON nominarli affatto: niente «visto che sei qui», «intanto hai…», niente proposte di scrivere risposte o descrizioni (21 dic 2026). ' +
    'I numeri e i nomi li prendi SOLO da qui, mai inventati. Se chiede una cosa sua che qui non c\'è, di\' che da qui non la vedi e portalo dove si guarda. ' +
    'Le scadenze si correggono nel gestionale, non da qui. Tu non puoi cambiare niente: lo fa lui.\n- ' + righe.join('\n- ');
}

module.exports = { datiPannello };
