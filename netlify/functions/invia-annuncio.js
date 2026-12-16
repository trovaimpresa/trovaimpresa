const crypto = require('crypto');
// ============================================================
// SCRIVI A TUTTI — TrovaImpresa (agosto 2026)
//
// Manda la stessa email a un gruppo di iscritti, ma personalizzata:
// ognuno riceve il proprio nome e la propria data di scadenza.
//
// Segnaposto utilizzabili nel testo e nell'oggetto:
//   [NOME]      nome dell'attivita' (o "utente" se manca)
//   [SCADENZA]  data di scadenza del Premium, scritta all'italiana
//   [CITTA]     citta' dell'impresa
//   [VETRINA]   link alla sua scheda pubblica (esiste sempre)
//   [PAGINA]    link alla pagina mestiere+citta' dove compare
//   [ATTIVA]    link per attivare la scheda (gruppo «non confermati»)
//
// Gruppi: 'completi' | 'incompleti' | 'senza_foto' (+ '_1' / '_2': divisa in due giorni) | 'tutti' | 'prova'
// 'prova' manda solo ad Alessio, per vedere com'e' venuta prima di
// spedirla a tutti. Usare SEMPRE quello prima dell'invio vero.
//
// L'invio passa dall'endpoint "batch" di Resend, che accetta al massimo
// 100 email per chiamata. Da 100 in su la lista viene SPEZZATA in gruppi
// da 100 e mandata un gruppo alla volta, con una pausa fra uno e l'altro
// per non sbattere contro il limite di velocita' di Resend.
//
// ⚠️ 12 set 2026 — PERCHE' E' STATO CAMBIATO.
// Con →102← iscritti il primo invio a tutti si e' fermato con «Troppi
// destinatari in una volta (102). Il massimo e' 100»: il limite di Resend
// era stato usato come tetto nostro. Adesso il tetto nostro e'
// MAX_DESTINATARI (alto, si ragiona per migliaia di iscritti) e il limite
// di Resend lo gestisce lo spezzettamento, che da fuori non si vede.
// ============================================================
const { createClient } = require('@supabase/supabase-js');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json'
};

const MITTENTE = 'TrovaImpresa <info@trovaimpresa.com>';
const EMAIL_PROVA = 'info@trovaimpresa.com';   // 2 nov 2026: era pintoalessio@icloud.com
/* Quanti ne accetta Resend in UNA chiamata batch: e' un limite loro. */
const PER_LOTTO = 100;
/* Quanti ne accettiamo NOI in un invio solo. Sta qui per non far partire
   per sbaglio una campagna enorme, non perche' Resend non ce la faccia:
   1000 email = 10 chiamate = pochi secondi, dentro il tempo massimo di
   una funzione Netlify. Se un giorno gli iscritti saranno di piu', questo
   numero va alzato E l'invio va spostato su una funzione «background»,
   che di tempo ne ha 15 minuti invece di 10 secondi. */
const MAX_DESTINATARI = 1000;
const PAUSA_FRA_LOTTI_MS = 600;
/* 8 nov 2026: quante email programmate partono al giorno (deve restare
   uguale a TETTO_GIORNO di invia-coda-email.js). */
const TETTO_GIORNO = 1000; // 16 dic 2026: Resend Pro, niente tetto dei 100 (era 50 dal 9 nov)

function aspetta(ms) { return new Promise(r => setTimeout(r, ms)); }

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function dataIta(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d)) return '';
  return d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
}

// Il testo arriva scritto a mano, con le righe vuote fra i paragrafi.
// Qui diventa HTML leggibile, senza che Alessio debba scrivere tag.
// stesso calcolo della funzione SQL codice_disiscrizione()
function codiceDisiscrizione(email) {
  return crypto.createHash('sha256')
    .update(String(email || '').trim().toLowerCase() + 'ti-niente-email-2026')
    .digest('hex');
}

/* ⚠️ 12 set 2026 — I LINK NON ERANO CLICCABILI.
   Nella campagna del 12 set i due indirizzi ([PAGINA] e [VETRINA])
   uscivano come testo semplice dentro il paragrafo. Alcuni programmi di
   posta li rendono cliccabili da soli, altri NO: chi legge da li' vede
   un indirizzo che non si puo' toccare e non apre niente. Su una mail
   il cui scopo e' far aprire due pagine, e' il difetto peggiore possibile.
   Qui ogni indirizzo che comincia per http diventa un vero <a href>,
   blu e sottolineato, cliccabile ovunque.
   ⚠️ Si linkifica DOPO esc(), quindi dentro l'href finisce il testo gia'
   messo al sicuro (&amp; al posto di &): in HTML e' la forma giusta.
   ⚠️ La punteggiatura finale (punto, virgola, parentesi) resta FUORI dal
   link, se no il link si porta dietro il punto e la pagina non esiste. */
function cliccabili(html) {
  return html.replace(/https?:\/\/[^\s<]+/g, function (url) {
    let coda = '';
    const m = url.match(/[.,;:!?)\]]+$/);
    if (m) { coda = m[0]; url = url.slice(0, -coda.length); }
    return '<a href="' + url + '" style="color:#0066ff;text-decoration:underline;word-break:break-all">' + url + '</a>' + coda;
  });
}

/* 11 dic 2026 — LE 3 APP IPHONE dentro le campagne. Un paragrafo con
   scritto solo [APP] diventa questo riquadro. Quando arrivano le app
   Android basta riempire «play» e compare il bottone Google Play. */
const APP_EMAIL = [
  { nome: 'TrovaImpresa Italia',  per: 'Il tuo pannello e le richieste dei clienti', icona: 'https://trovaimpresa.com/img/app/trovaimpresa-192.png', ios: 'https://apps.apple.com/it/app/trovaimpresa-italia/id6839027320', play: '' },
  { nome: 'Gestionale Edilizia',  per: 'Preventivi, fatture e cantieri',             icona: 'https://trovaimpresa.com/img/app/gestionale-192.png',   ios: 'https://apps.apple.com/it/app/gestionale-edilizia/id6840325608', play: '' },
  { nome: 'Giornate di cantiere', per: 'L\'app per i tuoi operai',                    icona: 'https://trovaimpresa.com/img/app/giornate-icona.png',   ios: 'https://apps.apple.com/it/app/giornate-di-cantiere/id6840336480', play: '' }
];
function riquadroApp() {
  const una = a => '<tr><td align="center" style="background:#ffffff;border-radius:14px;padding:18px 14px">'
    + '<img src="' + a.icona + '" width="72" height="72" alt="" style="display:block;border:0;margin:0 auto 10px;border-radius:16px;width:72px;height:72px">'
    + '<div style="font-size:19px;font-weight:800;color:#0a2a4d;line-height:1.25">' + esc(a.nome) + '</div>'
    + '<div style="font-size:15px;color:#5f6c7b;line-height:1.4;margin:4px 0 12px">' + esc(a.per) + '</div>'
    + '<a href="' + a.ios + '"><img src="https://trovaimpresa.com/img/email/scarica-app-store.png" width="180" height="57" alt="Scarica su App Store" style="display:block;border:0;margin:0 auto;width:180px;height:57px"></a>'
    + (a.play ? '<a href="' + a.play + '" style="display:inline-block;margin-top:8px;background:#000;color:#fff;font-size:14px;font-weight:700;text-decoration:none;padding:9px 14px;border-radius:9px">Google Play</a>' : '')
    + '</td></tr><tr><td style="height:12px;font-size:0;line-height:0">&nbsp;</td></tr>';
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 22px">'
    + '<tr><td style="background:#0a2a4d;border-radius:16px;padding:18px 14px 6px">'
    + '<div style="text-align:center;font-size:20px;font-weight:800;color:#ffffff;margin:0 0 4px">Le nostre app per iPhone</div>'
    + '<div style="text-align:center;font-size:15px;color:#cfe0f7;margin:0 0 14px">Gratis, entri con la stessa email del sito</div>'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + APP_EMAIL.map(una).join('') + '</table>'
    + '</td></tr></table>';
}

function testoInHtml(testo, emailDest) {
  const paragrafi = String(testo || '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
  const corpo = paragrafi
    .map(p => {
      /* 8 nov 2026 — il PULSANTE arancione. Un paragrafo scritto cosi':
           [PULSANTE Apri il gestionale https://trovaimpresa.com/...]
         diventa un bottone grande. Solo indirizzi https: niente javascript:. */
      /* 11 dic 2026 — [APP] da solo su una riga: il riquadro blu con le 3 app
         iPhone (icona, nome, a cosa serve, bottone App Store). Stessi link e
         icone di js/app-invito.js e dell'email di benvenuto. */
      if (p === '[APP]') return riquadroApp();
      const b = p.match(/^\[PULSANTE\s+([^\]]+?)\s+(https:\/\/[^\s\]]+)\]$/);
      if (b) {
        return '<div style="text-align:center;margin:8px 0 22px">'
          + '<a href="' + esc(b[2]).replace(/"/g, '&quot;') + '" style="display:inline-block;background:#ff8800;color:#ffffff;'
          + 'font-size:18px;font-weight:800;text-decoration:none;padding:16px 30px;border-radius:12px">'
          + esc(b[1]) + '</a></div>';
      }
      return '<p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:#12233a">' + cliccabili(esc(p).replace(/\n/g, '<br>')) + '</p>';
    })
    .join('');
  return '<!DOCTYPE html><html><body style="margin:0;padding:0;background:#f4f7fb">'
    + '<div style="max-width:600px;margin:0 auto;padding:28px 22px;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif">'
    +   '<div style="text-align:center;padding:0 0 18px"><a href="https://trovaimpresa.com" style="text-decoration:none"><img src="https://trovaimpresa.com/img/logo-email.png" width="220" alt="TrovaImpresa" style="width:220px;max-width:70%;height:auto;border:0;display:block;margin:0 auto"></a></div>'
    + '<div style="background:#fff;border-radius:14px;padding:30px 28px">'
    + '<div style="font-size:22px;font-weight:800;color:#0a2a4d;margin-bottom:22px">'
    + '<span style="color:#0066ff">Trova</span><span style="color:#0a2a4d">Impresa</span></div>'
    + corpo
    + '</div>'
    + '<div style="text-align:center;font-size:13px;color:#5b6b80;padding:18px 10px;line-height:1.6">'
    + 'TrovaImpresa.it &middot; Rieti (RI)<br>'
    + 'Ricevi questa email perche&#39; sei iscritto a TrovaImpresa.it<br>'
    + '<a href="https://trovaimpresa.com/niente-email?e=' + encodeURIComponent(emailDest || '')
    + '&c=' + codiceDisiscrizione(emailDest)
    + '" style="color:#5b6b80">Non vuoi piu&#39; ricevere queste email? Togliti con un clic</a>'
    + '</div></div></body></html>';
}


/* ============================================================
   IL LINK DELLA SUA VETRINA — 12 settembre 2026

   Un'impresa iscritta non sa di stare su /muratore-roma: lo sa
   solo chi guarda il sito da dentro. Questi due segnaposto le
   mettono in mano il link, dritto, dentro l'email.

     [VETRINA]  la sua scheda pubblica — esiste SEMPRE
     [PAGINA]   la pagina mestiere+citta' dove compare

   ⚠️ [PAGINA] si scrive solo se la citta' e' fra quelle che hanno
   le pagine generate: per tutte le altre si torna alla scheda, che
   non sbaglia mai. Meglio un link in meno che un link nel vuoto.
   Quando genera-mestiere-citta.js aggiunge citta', aggiungerle qui.
   ============================================================ */
const CITTA_CON_PAGINE = {
  'roma': 'roma', 'milano': 'milano', 'torino': 'torino', 'napoli': 'napoli',
  'rieti': 'rieti', 'palermo': 'palermo', 'genova': 'genova', 'bologna': 'bologna',
  'firenze': 'firenze', 'bari': 'bari', 'catania': 'catania', 'verona': 'verona',
  'venezia': 'venezia', 'messina': 'messina', 'padova': 'padova', 'trieste': 'trieste',
  'brescia': 'brescia', 'parma': 'parma', 'modena': 'modena', 'reggio emilia': 'reggio-emilia',
  'agrigento': 'agrigento', 'alessandria': 'alessandria', 'ancona': 'ancona', 'aosta': 'aosta',
  'arezzo': 'arezzo', 'ascoli piceno': 'ascoli-piceno', 'asti': 'asti', 'avellino': 'avellino',
  'barletta': 'barletta', 'belluno': 'belluno', 'benevento': 'benevento', 'bergamo': 'bergamo',
  'biella': 'biella', 'bolzano': 'bolzano', 'brindisi': 'brindisi', 'cagliari': 'cagliari',
  'caltanissetta': 'caltanissetta', 'campobasso': 'campobasso', 'caserta': 'caserta', 'catanzaro': 'catanzaro',
  'chieti': 'chieti', 'como': 'como', 'cosenza': 'cosenza', 'cremona': 'cremona',
  'crotone': 'crotone', 'cuneo': 'cuneo', 'enna': 'enna', 'fermo': 'fermo',
  'ferrara': 'ferrara', 'foggia': 'foggia', 'forlì': 'forlì', 'frosinone': 'frosinone',
  'gorizia': 'gorizia', 'grosseto': 'grosseto', 'imperia': 'imperia', 'isernia': 'isernia',
  'l\'aquila': 'l-aquila', 'la spezia': 'la-spezia', 'latina': 'latina', 'lecce': 'lecce',
  'lecco': 'lecco', 'livorno': 'livorno', 'lodi': 'lodi', 'lucca': 'lucca',
  'macerata': 'macerata', 'mantova': 'mantova', 'massa': 'massa', 'matera': 'matera',
  'monza': 'monza', 'novara': 'novara', 'nuoro': 'nuoro', 'oristano': 'oristano',
  'pavia': 'pavia', 'perugia': 'perugia', 'pesaro': 'pesaro', 'pescara': 'pescara',
  'piacenza': 'piacenza', 'pisa': 'pisa', 'pistoia': 'pistoia', 'pordenone': 'pordenone',
  'potenza': 'potenza', 'prato': 'prato', 'ragusa': 'ragusa', 'ravenna': 'ravenna',
  'reggio calabria': 'reggio-calabria', 'rimini': 'rimini', 'rovigo': 'rovigo', 'salerno': 'salerno',
  'sassari': 'sassari', 'savona': 'savona', 'siena': 'siena', 'siracusa': 'siracusa',
  'sondrio': 'sondrio', 'taranto': 'taranto', 'teramo': 'teramo', 'terni': 'terni',
  'trapani': 'trapani', 'trento': 'trento', 'treviso': 'treviso', 'udine': 'udine',
  'varese': 'varese', 'verbania': 'verbania', 'vercelli': 'vercelli', 'vibo valentia': 'vibo-valentia',
  'vicenza': 'vicenza', 'viterbo': 'viterbo'
};

/* Quello che l'impresa ha scritto nel suo profilo -> la pagina giusta.
   Copiato dal campo `db` di genera-mestiere-citta.js: se cambia li',
   va cambiato anche qui. */
const MESTIERE_PAGINA = {
  'ristrutturazione': 'impresa-edile', 'ristrutturazione completa': 'impresa-edile',
  'costruzione nuova': 'impresa-edile',
  'edilizia / muratura': 'muratore', 'muratura e strutture': 'muratore',
  'idraulica': 'idraulico',
  'impianti elettrici': 'elettricista', 'antennista / allarmi': 'elettricista',
  'pittura e tinteggiatura': 'imbianchino',
  'pavimenti e piastrelle': 'piastrellista',
  'cartongesso': 'cartongessista',
  'serramenti / infissi': 'serramentista', 'tende da sole / zanzariere': 'serramentista',
  'vetraio': 'serramentista',
  'climatizzazione / caldaie': 'termoidraulico',
  'fotovoltaico / pannelli solari': 'installatore-fotovoltaico',
  'coperture e tetti': 'rifacimento-tetti', 'coperture / tetti': 'rifacimento-tetti',
  'geometra': 'geometra', 'architetto': 'architetto',
  'ingegnere_strutturale': 'ingegnere-strutturale', 'ingegnere strutturale': 'ingegnere-strutturale',
  'consulente_energetico': 'certificato-energetico', 'certificatore energetico': 'certificato-energetico',
  'termotecnico': 'certificato-energetico',
  'direttore_lavori': 'direttore-lavori', 'direttore dei lavori': 'direttore-lavori',
  'interior_designer': 'interior-designer', 'interior designer': 'interior-designer',
  'arredatore': 'interior-designer'
};

function linkVetrina(imp) {
  return 'https://trovaimpresa.com/profilo-impresa?id=' + encodeURIComponent(imp.id);
}


/* ⚠️ 12 set 2026 — LA PROVINCIA CHE NON SI CHIAMA COME IL CAPOLUOGO.
   genera-mestiere-citta.js pesca le imprese con `provincia ilike 'Monza%'`:
   quindi una ditta di Besana in Brianza (provincia «Monza e della Brianza»)
   FINISCE DAVVERO dentro muratore-monza. Qui invece si cercava la provincia
   tale e quale nell'elenco, «Monza e della Brianza» non c'era, e la stessa
   impresa riceveva il link della scheda invece che quello della pagina dove
   sta. Stessa storia per «Forli'-Cesena» e «Massa-Carrara».
   La cura: se la provincia non si trova identica, si cerca una citta'
   dell'elenco con cui la provincia COMINCIA — la stessa regola del
   generatore, cosi' i due non possono piu' dire cose diverse.
   ⚠️ Restano fuori le province che non cominciano col nome del capoluogo
   («Verbano-Cusio-Ossola» per Verbania, «Sud Sardegna»): quelle imprese non
   compaiono nemmeno nelle pagine, quindi il link alla scheda e' corretto. */
function dallaProvincia(prov) {
  if (!prov) return null;
  for (const nome in CITTA_CON_PAGINE) {
    if (prov === nome || prov.startsWith(nome + ' ') || prov.startsWith(nome + '-')) {
      return CITTA_CON_PAGINE[nome];
    }
  }
  return null;
}

function linkPagina(imp) {
  /* ⚠️ 12 set 2026 — LA PROVINCIA CONTA.
     Le pagine mestiere+citta' pescano le imprese per citta' O PROVINCIA:
     una ditta di Portici compare dentro muratore-napoli. Guardando solo
     la citta' la mandavamo alla scheda invece che alla pagina dove sta
     davvero. Quindi: prima la citta', e se non basta la provincia. */
  const citta = String(imp.citta || '').trim().toLowerCase();
  const prov  = String(imp.provincia || '').trim().toLowerCase();
  const slugCitta = CITTA_CON_PAGINE[citta] || CITTA_CON_PAGINE[prov] || dallaProvincia(prov);
  if (!slugCitta) return linkVetrina(imp);

  const voci = []
    .concat(Array.isArray(imp.mestieri) ? imp.mestieri : [])
    .concat(imp.mestiere ? [imp.mestiere] : [])
    .map(v => String(v).toLowerCase().trim());

  for (const v of voci) {
    if (MESTIERE_PAGINA[v]) return 'https://trovaimpresa.com/' + MESTIERE_PAGINA[v] + '-' + slugCitta;
  }
  return 'https://trovaimpresa.com/imprese-' + slugCitta;
}

/* 4 nov 2026 — la pagina della CITTA' (index.html?citta=X) dove gira il logo
   dell'impresa nella prova dei loghi. Se la citta' non e' un capoluogo si usa
   il capoluogo della sua provincia, come fanno le pagine. */
function linkPaginaCitta(imp) {
  const citta = String(imp.citta || '').trim().toLowerCase();
  const prov  = String(imp.provincia || '').trim().toLowerCase();
  let chiave = CITTA_CON_PAGINE[citta] ? citta : (CITTA_CON_PAGINE[prov] ? prov : '');
  if (!chiave) {
    const slug = dallaProvincia(prov);
    if (slug) chiave = Object.keys(CITTA_CON_PAGINE).find(k => CITTA_CON_PAGINE[k] === slug) || '';
  }
  if (!chiave) return 'https://trovaimpresa.com/';
  const nome = chiave.replace(/(^|[\s'-])([a-zà-ù])/g, (m, a, b) => a + b.toUpperCase());
  return 'https://trovaimpresa.com/?citta=' + encodeURIComponent(nome);
}

/* 13 nov 2026 — [ATTIVA] col link DIRETTO. Prima il pulsante portava a
   conferma.html?attiva=1, dove l'iscritto doveva premere un altro tasto e
   aspettare una SECONDA mail con il codice. Alex: «perche' bisogna aspettare
   una seconda email?». Ora il codice lo chiediamo noi a Supabase
   (admin/generate_link, tipo magiclink: aprirlo conferma anche l'email) e lo
   mettiamo gia' nel pulsante: un clic e il profilo e' attivo.
   ⚠️ Il codice scade (tempo «Email OTP Expiration» di Supabase). Se lo apre
   tardi, conferma.html con prom=1 NON dice «link scaduto»: mostra la vecchia
   casella «Mandami il link di attivazione». Mai un vicolo cieco.
   Le campagne PROGRAMMATE si salvano col link vecchio: lo cambia
   invia-coda-email.js nel momento in cui la mail parte (lib/link-attiva.js). */
const { linkVecchio, linkDiretti } = require('./lib/link-attiva');
function linkAttivaVecchio(imp) { return linkVecchio(imp.email); }

function riempi(testo, imp, diretti) {
  const nome = (imp.nome_attivita || imp.nome || '').trim() || 'utente';
  return String(testo || '')
    .replace(/\[NOME\]/g, nome)
    .replace(/\[SCADENZA\]/g, dataIta(imp.premium_scadenza))
    .replace(/\[CITTA\]/g, (imp.citta || '').trim())
    .replace(/\[VETRINA\]/g, linkVetrina(imp))
    .replace(/\[PAGINA\]/g, linkPagina(imp))
    // 4 nov 2026: link per chi non ha mai confermato l'email (casella gia' scritta)
    .replace(/\[PAGINA_CITTA\]/g, linkPaginaCitta(imp))
    // 4 nov 2026: dove si entra per caricare il logo (porta al pannello dopo il login)
    .replace(/\[PANNELLO\]/g, 'https://trovaimpresa.com/login-impresa.html')
    .replace(/\[ATTIVA\]/g, (diretti && diretti[String(imp.email || '').toLowerCase()]) || linkAttivaVecchio(imp));
}

exports.handler = async function (event) {
  event = await require('./lib/admin-fondatore')(event); // 9 dic 2026: il fondatore entra col gettone del sito
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers: corsHeaders, body: '' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers: corsHeaders, body: JSON.stringify({ error: 'Method Not Allowed' }) };

  const ADMIN_USER = (process.env.ADMIN_USER || '').trim();
  const ADMIN_PASS = process.env.ADMIN_PASS || '';
  const RESEND = (process.env.RESEND_API_KEY || '').trim();

  let u, p, gruppo, oggetto, testo, solo_conteggio, azione, parte_dal, campagna_id, impresa_id, cerca, user_ids, con_ids;
  try { ({ u, p, gruppo, oggetto, testo, solo_conteggio, azione, parte_dal, campagna_id, impresa_id, cerca, user_ids, con_ids } = JSON.parse(event.body || '{}')); }
  catch { return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ error: 'Body JSON non valido.' }) }; }

  /* 27 set 2026: freno sui tentativi (netlify/functions/lib/admin-freno.js) */
  if (await require('./lib/admin-freno')(event, u === ADMIN_USER && p === ADMIN_PASS)) {
    return { statusCode: 429, headers: corsHeaders, body: JSON.stringify({ error: 'Troppi tentativi: riprova fra 15 minuti.' }) };
  }
  if (!ADMIN_USER || !ADMIN_PASS || u !== ADMIN_USER || p !== ADMIN_PASS) {
    return { statusCode: 401, headers: corsHeaders, body: JSON.stringify({ error: 'Credenziali admin non valide.' }) };
  }

  const SUPABASE_URL = (process.env.SUPABASE_URL || '').trim();
  const SUPABASE_KEY = (process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE || '').trim();
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ error: 'Configurazione database mancante.' }) };
  }

  const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

  // ---- storico: le email gia' mandate (pannello "Email inviate") ----
  if (azione === 'storico') {
    const { data, error: e } = await sb.from('admin_email_inviate')
      .select('id, created_at, modo, gruppo, oggetto, testo, quanti, destinatari')
      .order('created_at', { ascending: false })
      .limit(100);
    if (e) return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ error: 'Lettura storico: ' + e.message }) };
    return { statusCode: 200, headers: corsHeaders, body: JSON.stringify({ success: true, email: data || [] }) };
  }

  /* ============================================================
     8 nov 2026 — LE EMAIL PROGRAMMATE (50 al giorno)
     'programmate' = elenco delle campagne in coda, con quante partite
     'ferma'       = ferma una campagna: chi non l'ha ancora ricevuta
                     non la riceve piu'. Quelle partite restano partite.
     La spedizione vera la fa ogni mattina invia-coda-email.js.
     ============================================================ */
  if (azione === 'programmate') {
    const { data: camp, error: ec } = await sb.from('email_campagne')
      .select('id, created_at, oggetto, testo, gruppo, parte_dal, totale, stato')
      .order('parte_dal', { ascending: false }).order('id', { ascending: false }).limit(30);
    if (ec) return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ error: 'Lettura programmate: ' + ec.message }) };
    const ids = (camp || []).map(c => c.id);
    const conti = {};
    if (ids.length) {
      const { data: righe, error: er } = await sb.from('email_coda')
        .select('campagna_id, stato').in('campagna_id', ids).limit(100000);
      if (er) return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ error: 'Lettura coda: ' + er.message }) };
      for (const r of righe || []) {
        const c = conti[r.campagna_id] || (conti[r.campagna_id] = { attesa: 0, inviata: 0, errore: 0, saltata: 0 });
        c[r.stato] = (c[r.stato] || 0) + 1;
      }
    }
    return { statusCode: 200, headers: corsHeaders, body: JSON.stringify({
      success: true, per_giorno: TETTO_GIORNO,
      campagne: (camp || []).map(c => Object.assign({}, c, { conti: conti[c.id] || { attesa: 0, inviata: 0, errore: 0, saltata: 0 } }))
    }) };
  }
  if (azione === 'ferma') {
    const id = Number(campagna_id);
    if (!id) return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ error: 'Campagna mancante.' }) };
    const { data: tolte, error: e1 } = await sb.from('email_coda')
      .update({ stato: 'saltata', errore: 'fermata da admin' })
      .eq('campagna_id', id).eq('stato', 'attesa').select('id');
    if (e1) return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ error: 'Non riesco a fermarla: ' + e1.message }) };
    const { data: c2, error: e2 } = await sb.from('email_campagne')
      .update({ stato: 'fermata' }).eq('id', id).select('id');
    if (e2 || !c2 || !c2.length) return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ error: 'Campagna non trovata.' }) };
    return { statusCode: 200, headers: corsHeaders, body: JSON.stringify({ success: true, tolte: (tolte || []).length }) };
  }

  // ---- 30 nov 2026: «Una sola impresa» — la ricerca per nome o email ----
  // Qui si trovano TUTTE le imprese (anche chi ha tolto le email promozionali
  // o non ha confermato): a una persona sola si scrive apposta, a mano.
  if (azione === 'cerca_imprese') {
    const q = String(cerca || '').trim().replace(/[%,()*\\]/g, ' ').slice(0, 60);
    if (q.length < 2) return { statusCode: 200, headers: corsHeaders, body: JSON.stringify({ success: true, imprese: [] }) };
    const { data, error: ec } = await sb.from('imprese')
      .select('id, user_id, nome, nome_attivita, email, citta, email_promo, is_test')
      .or('nome.ilike.%' + q + '%,nome_attivita.ilike.%' + q + '%,email.ilike.%' + q + '%')
      .order('created_at', { ascending: false }).limit(20);
    if (ec) return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ error: ec.message }) };
    return { statusCode: 200, headers: corsHeaders, body: JSON.stringify({ success: true, imprese: (data || []).filter(i => i.email) }) };
  }

  // ---- chi riceve ----
  const { data: tutte, error } = await sb.from('imprese')
    .select('id, user_id, nome, nome_attivita, email, citta, provincia, tipo, mestiere, mestieri, piano, premium_scadenza, is_test, email_promo, vetrina_attiva, logo_url')
    .eq('is_test', false)
    /* 4 nov 2026: il gruppo «non_confermati» e' l'unico che scrive a chi
       NON ha confermato l'email (per invitarlo ad attivare la scheda). */
    .eq('email_confermata', gruppo !== 'non_confermati')
    // chi si e' tolto dalle email promozionali non riceve piu' nulla da qui
    // (7 set 2026). Le email di servizio partono da altre funzioni.
    .neq('email_promo', false);
  if (error) {
    return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ error: 'Lettura imprese: ' + error.message }) };
  }

  const conEmail = (tutte || []).filter(i => i.email && i.email.includes('@'));
  const completo = i => !!(i.nome_attivita && String(i.nome_attivita).trim());

  let destinatari;
  if (gruppo === 'una') {
    // 30 nov 2026 — una sola impresa, scelta da Alex: si legge da sola,
    // senza i filtri dei gruppi qui sopra
    if (!/^\d+$/.test(String(impresa_id || ''))) {
      return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ error: 'Scegli prima l\'impresa.' }) };
    }
    const { data: una, error: eu } = await sb.from('imprese')
      .select('id, user_id, nome, nome_attivita, email, citta, provincia, tipo, mestiere, mestieri, piano, premium_scadenza, is_test, email_promo, vetrina_attiva, logo_url')
      .eq('id', impresa_id).limit(1);
    if (eu) return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ error: eu.message }) };
    destinatari = (una || []).filter(i => i.email && i.email.includes('@'));
    if (!destinatari.length) return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ error: 'Questa impresa non ha un\'email.' }) };
  } else if (gruppo === 'scelte') {
    // 30 nov 2026 — «Quelle che scelgo» in «Scrivi alle imprese»: le spunte
    // arrivano come user_id; passano solo imprese che starebbero anche in «tutti»
    const scelte = new Set((Array.isArray(user_ids) ? user_ids : []).map(String));
    destinatari = conEmail.filter(i => i.user_id && scelte.has(String(i.user_id)));
  } else if (gruppo === 'prova') {
    const io = conEmail.find(i => (i.email || '').toLowerCase() === EMAIL_PROVA)
      || { nome_attivita: 'Impresa di prova', email: EMAIL_PROVA, citta: 'Rieti', premium_scadenza: new Date().toISOString() };
    destinatari = [io];
  } else if (gruppo === 'completi') {
    destinatari = conEmail.filter(completo);
  } else if (gruppo === 'incompleti') {
    destinatari = conEmail.filter(i => !completo(i));
  } else if (gruppo === 'senza_foto' || gruppo === 'senza_foto_1' || gruppo === 'senza_foto_2') {
    // 18 ott 2026 — chi ha la scheda online ma nessuna foto dei lavori
    // pubblica: la scheda c'e', ma a un cliente non dice niente.
    // Le foto stanno in `lavori_foto` (owner_id = user_id dell'impresa).
    const { data: foto, error: ef } = await sb.from('lavori_foto')
      .select('owner_id').eq('pubblico', true).limit(20000);
    if (ef) {
      return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ error: 'Lettura foto: ' + ef.message }) };
    }
    const conFoto = new Set((foto || []).map(f => String(f.owner_id)));
    destinatari = conEmail.filter(i => completo(i) && i.vetrina_attiva !== false
      && i.user_id && !conFoto.has(String(i.user_id)));
    // 28 ott 2026 — Resend gratuito manda 100 email al giorno (contando anche
    // quelle ricevute): un gruppo grande si spedisce in DUE giorni. La divisione
    // e' per id pari / dispari e non «i primi N», cosi' resta la stessa anche se
    // nel frattempo qualcuno carica una foto: nessuno la riceve due volte.
    if (gruppo === 'senza_foto_1') destinatari = destinatari.filter(i => Number(i.id) % 2 === 0);
    if (gruppo === 'senza_foto_2') destinatari = destinatari.filter(i => Number(i.id) % 2 !== 0);
  } else if (gruppo === 'con_logo') {
    // 4 nov 2026 — chi ha il logo: e' chi gira gratis negli spazi della sua citta'
    destinatari = conEmail.filter(i => i.logo_url && String(i.logo_url).trim() && i.vetrina_attiva !== false);
  } else if (gruppo === 'senza_logo') {
    // 4 nov 2026 — chi NON ha il logo: gli si dice che, se lo carica, anche lui
    // gira gratis negli spazi della sua citta' fino al 4 feb 2027
    destinatari = conEmail.filter(i => !(i.logo_url && String(i.logo_url).trim()) && i.vetrina_attiva !== false);
  } else if (gruppo === 'tutti_1' || gruppo === 'tutti_2' || gruppo === 'tutti_3') {
    // 1 nov 2026 — tutti gli iscritti, divisi in tre per id (resto 0, 1, 2):
    // Resend gratuito manda 100 email al giorno, cosi' si spedisce in tre
    // mattine e nessuno la riceve due volte.
    const parte = Number(gruppo.slice(-1)) - 1;
    destinatari = conEmail.filter(i => Number(i.id) % 3 === parte);
  } else {
    destinatari = conEmail;
  }

  // Il pannello chiede prima quanti sono, per farli vedere ad Alessio
  // insieme all'anteprima, prima di spedire davvero.
  if (solo_conteggio) {
    const primo = destinatari[0];
    return {
      statusCode: 200, headers: corsHeaders,
      body: JSON.stringify({
        success: true,
        quanti: destinatari.length,
        // 30 nov 2026: chi riceve anche il messaggio nel pannello (gruppo + messaggio)
        ids: con_ids ? destinatari.map(i => i.user_id).filter(Boolean) : undefined,
        anteprima: primo ? {
          a: primo.email,
          oggetto: riempi(oggetto, primo),
          testo: riempi(testo, primo)
        } : null
      })
    };
  }

  if (!oggetto || !String(oggetto).trim() || !testo || !String(testo).trim()) {
    return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ error: 'Oggetto o testo mancante.' }) };
  }
  // ---- 8 nov 2026: PROGRAMMA invece di spedire subito ----
  if (azione === 'programma') {
    if (gruppo === 'prova' || gruppo === 'una') {
      return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ error: gruppo === 'una' ? 'A una sola impresa si manda subito, non si programma.' : 'La prova si manda subito, non si programma.' }) };
    }
    if (!destinatari.length) {
      return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ error: 'Nessun destinatario in questo gruppo.' }) };
    }
    const oggi = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
    let giorno = /^\d{4}-\d{2}-\d{2}$/.test(String(parte_dal || '')) ? String(parte_dal) : oggi;
    if (giorno < oggi) giorno = oggi;
    // una persona sola volta, anche se la sua email compare due volte
    const visti = new Set();
    const unici = destinatari.filter(i => {
      const k = String(i.email).trim().toLowerCase();
      if (visti.has(k)) return false; visti.add(k); return true;
    });
    const { data: camp, error: ec } = await sb.from('email_campagne').insert({
      oggetto: String(oggetto), testo: String(testo), gruppo,
      parte_dal: giorno, totale: unici.length
    }).select('id').single();
    if (ec || !camp) return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ error: 'Non riesco a salvarla: ' + (ec ? ec.message : 'nessuna riga') }) };
    const righe = unici.map(i => ({
      campagna_id: camp.id,
      impresa_id: i.id || null,
      email: String(i.email).trim(),
      oggetto: riempi(oggetto, i),
      html: testoInHtml(riempi(testo, i), i.email)
    }));
    for (let k = 0; k < righe.length; k += 500) {
      const { error: ei } = await sb.from('email_coda').insert(righe.slice(k, k + 500));
      if (ei) {
        // meglio niente che una campagna a meta': si butta via tutta
        await sb.from('email_campagne').delete().eq('id', camp.id);
        return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ error: 'Non riesco a metterla in coda: ' + ei.message }) };
      }
    }
    return { statusCode: 200, headers: corsHeaders, body: JSON.stringify({
      success: true, programmate: righe.length, parte_dal: giorno,
      giorni: Math.ceil(righe.length / TETTO_GIORNO), per_giorno: TETTO_GIORNO
    }) };
  }

  if (!RESEND) {
    return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ error: 'Manca RESEND_API_KEY: le email non possono partire.' }) };
  }
  if (!destinatari.length) {
    return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ error: 'Nessun destinatario in questo gruppo.' }) };
  }
  if (destinatari.length > MAX_DESTINATARI) {
    return {
      statusCode: 400, headers: corsHeaders,
      body: JSON.stringify({ error: 'Troppi destinatari in una volta (' + destinatari.length + '). Il massimo e\' ' + MAX_DESTINATARI + '.' })
    };
  }

  // ---- invio, un gruppo da 100 alla volta ----
  const diretti = /\[ATTIVA\]/.test(String(testo) + String(oggetto))
    ? await linkDiretti(destinatari.map(i => i.email), SUPABASE_URL, SUPABASE_KEY) : null;
  const lotto = destinatari.map(i => ({
    from: MITTENTE,
    to: [i.email],
    subject: riempi(oggetto, i, diretti),
    html: testoInHtml(riempi(testo, i, diretti), i.email)
  }));

  const gruppi = [];
  for (let i = 0; i < lotto.length; i += PER_LOTTO) gruppi.push(lotto.slice(i, i + PER_LOTTO));

  let inviate = 0;
  const partiti = [];

  try {
    for (let g = 0; g < gruppi.length; g++) {
      if (g > 0) await aspetta(PAUSA_FRA_LOTTI_MS);
      const r = await fetch('https://api.resend.com/emails/batch', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + RESEND, 'Content-Type': 'application/json' },
        body: JSON.stringify(gruppi[g])
      });
      const risposta = await r.json().catch(() => ({}));
      if (!r.ok) {
        /* ⚠️ Se si rompe a meta' NON si puo' dire «non e' partita»: i gruppi
           prima di questo sono gia' usciti davvero. Si dice quante sono
           partite, se no si rimanda tutto due volte alle stesse persone. */
        const motivo = (risposta && risposta.message) || ('errore ' + r.status);
        const messaggio = inviate > 0
          ? 'Partite ' + inviate + ' email su ' + lotto.length + ', poi Resend si e\' fermato: ' + motivo
            + '. Le prime ' + inviate + ' NON vanno rimandate.'
          : 'Resend ha rifiutato l\'invio: ' + motivo;
        if (inviate > 0) {
          try {
            await sb.from('admin_email_inviate').insert({
              modo: gruppo === 'prova' ? 'prova' : 'vero',
              gruppo, oggetto: String(oggetto), testo: String(testo),
              quanti: inviate, destinatari: partiti
            });
          } catch (e) { console.error('[invia-annuncio] storico non salvato:', e.message); }
        }
        return { statusCode: 502, headers: corsHeaders, body: JSON.stringify({ error: messaggio, inviate }) };
      }
      const quante = Array.isArray(risposta.data) ? risposta.data.length : gruppi[g].length;
      inviate += quante;
      for (const m of gruppi[g]) partiti.push(m.to[0]);
    }

    // Archivio: ogni invio resta scritto, prova compresa, cosi' Alessio
    // ritrova cosa ha mandato, a chi e quando. Un errore qui non deve
    // far sembrare fallito un invio che invece e' partito.
    try {
      await sb.from('admin_email_inviate').insert({
        modo: gruppo === 'prova' ? 'prova' : 'vero',
        gruppo,
        oggetto: String(oggetto),
        testo: String(testo),
        quanti: inviate,
        destinatari: partiti
      });
    } catch (e) { console.error('[invia-annuncio] storico non salvato:', e.message); }

    return {
      statusCode: 200, headers: corsHeaders,
      body: JSON.stringify({
        success: true,
        inviate,
        gruppi: gruppi.length,
        destinatari: partiti
      })
    };
  } catch (err) {
    return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ error: 'Errore di rete verso Resend: ' + err.message + (inviate > 0 ? ' — ma ' + inviate + ' email erano gia\' partite, non rimandarle.' : ''), inviate }) };
  }
};

// 30 nov 2026: le stesse parole magiche servono ai messaggi nel pannello (admin-supporto.js)
exports.riempi = riempi;
// 4 dic 2026: la stessa veste delle email la usa anche richiamo-pannello.js
exports.testoInHtml = testoInHtml;
exports.linkPaginaCitta = linkPaginaCitta;
