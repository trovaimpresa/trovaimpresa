// I testi dei post per la pagina Facebook «Trova impresa» (20 novembre 2026).
// Un posto solo: li usano fb-testo.js (la pagina con «Copia» e «Apri Facebook»)
// e fb-riepilogo.js (l'email del mattino ad Alessio).
//
// ⛔ Nel post NON vanno telefono ed email: per i subappalti stanno dietro un
//    clic sulla pagina dell'annuncio (scelta di Alex del 6 set 2026).
const SITO = 'https://trovaimpresa.com';

const pulisci = s => String(s ?? '').replace(/\s+/g, ' ').trim();
const taglia = (s, n) => { s = pulisci(s); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; };
const primaRiga = s => String(s ?? '').split(/\r?\n/).map(x => x.trim()).find(Boolean) || '';
const hashtag = s => pulisci(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const maiuscola = s => { s = pulisci(s); return s ? s[0].toUpperCase() + s.slice(1) : s; };

const linkSubappalto = id => `${SITO}/subappalto-annuncio?id=${encodeURIComponent(id)}`;
const linkOfferta = id => `${SITO}/offerta-lavoro.html?id=${encodeURIComponent(id)}`;
const linkImpresa = id => `${SITO}/profilo-impresa?id=${encodeURIComponent(id)}`;

function testoSubappalto(a) {
  const link = linkSubappalto(a.id);
  const righe = [
    a.tipo === 'cerca' ? '🔎 Cercasi subappaltatori' : '🏗️ Impresa disponibile per subappalti',
    a.nome_impresa ? `👷 ${pulisci(a.nome_impresa)}` : null,
    a.lavoro ? `🔧 ${taglia(primaRiga(a.lavoro), 160)}` : null,
    a.citta ? `📍 ${taglia(a.citta, 80)}` : null,
    '',
    // 23 nov 2026: Facebook fa il riquadro con l'ULTIMO link del testo
    // (visto incollando: usciva «iscriviti» invece dell'impresa).
    // Quindi il link vero va sempre in fondo, prima degli hashtag.
    'Pubblica anche tu un subappalto o un\'offerta di lavoro, gratis:',
    `${SITO}/lavoro-edilizia`,
    '',
    '👉 Leggi l\'annuncio e contatta direttamente l\'impresa:',
    link,
    '',
    '#subappalti #edilizia #lavoroedilizia #trovaimpresa'
  ];
  return { titolo: `Subappalto — ${pulisci(a.nome_impresa) || 'senza nome'}`, testo: righe.filter(r => r !== null).join('\n'), link };
}

function testoOfferta(o) {
  const link = linkOfferta(o.id);
  const c = pulisci(o.citta), p = pulisci(o.provincia);
  const dove = c && p ? `${c} (${p})` : (c || p);
  const righe = [
    '💼 Offerta di lavoro in edilizia',
    o.titolo ? `🔧 ${taglia(o.titolo, 120)}` : null,
    o.nome_azienda ? `👷 ${pulisci(o.nome_azienda)}` : null,
    dove ? `📍 ${dove}` : null,
    o.tipo_contratto ? `📄 ${taglia(o.tipo_contratto, 60)}` : null,
    o.stipendio ? `💶 ${taglia(o.stipendio, 60)}` : null,
    '',
    // 23 nov 2026: Facebook fa il riquadro con l'ULTIMO link del testo
    // (visto incollando: usciva «iscriviti» invece dell'impresa).
    // Quindi il link vero va sempre in fondo, prima degli hashtag.
    'Altri subappalti e offerte di lavoro, gratis:',
    `${SITO}/lavoro-edilizia`,
    '',
    '👉 Leggi l\'offerta e candidati:',
    link,
    '',
    '#lavoro #edilizia #offertedilavoro #trovaimpresa'
  ];
  return { titolo: `Offerta di lavoro — ${pulisci(o.titolo) || 'senza titolo'}`, testo: righe.filter(r => r !== null).join('\n'), link };
}

const TIPI = { impresa: 'Impresa edile', artigiano: 'Artigiano', professionista: 'Studio tecnico', negozio: 'Negozio' };

function testoIscritto(i) {
  const link = linkImpresa(i.id);
  const nome = pulisci(i.nome_attivita) || pulisci(i.nome);
  const mestiere = maiuscola(i.mestiere) || TIPI[i.tipo] || '';
  const citta = pulisci(i.citta);
  const tagCitta = hashtag(citta);
  const righe = [
    '🏗️ Nuovo su TrovaImpresa!',
    nome ? `👷 ${nome}` : null,
    mestiere ? `🔧 ${mestiere}` : null,
    citta ? `📍 ${citta}${i.provincia && pulisci(i.provincia) !== citta ? ' (' + pulisci(i.provincia) + ')' : ''}` : null,
    '',
    // 23 nov 2026: Facebook fa il riquadro con l'ULTIMO link del testo
    // (visto incollando: usciva «iscriviti» invece dell'impresa).
    // Quindi il link vero va sempre in fondo, prima degli hashtag.
    'Hai un\'impresa o sei un artigiano? La tua vetrina su TrovaImpresa è gratis:',
    `${SITO}/iscriviti`,
    '',
    '👉 Guarda la scheda e chiedi un preventivo, gratis:',
    link,
    '',
    '#edilizia #artigiani' + (tagCitta ? ' #' + tagCitta : '') + ' #trovaimpresa'
  ];
  return { titolo: `Nuovo iscritto — ${nome || 'senza nome'}`, testo: righe.filter(r => r !== null).join('\n'), link };
}

// I marchi della pubblicita' della home (Awin). Stessi id e frasi di
// js/locandine-home.js e js/marchio-in-guida.js: se ne entra uno nuovo,
// va aggiunto anche qui. Rowenta e Moulinex no (c'entrano poco coi lavori).
const AWIN_ME = '3137864';
const MARCHI = {
  plenitude: { id: 9529,   nome: 'Plenitude',  tag: 'plenitude', frase: 'Plenitude (gruppo Eni): luce e gas per la casa, fotovoltaico, climatizzatori e caldaie con installazione.' },
  vevor:     { id: 118433, nome: 'Vevor',      tag: 'vevor',     frase: 'Betoniere, ponteggi, attrezzi e macchinari da cantiere a buon prezzo.' },
  gagliardi: { id: 54303,  nome: 'Gagliardi',  tag: 'gagliardi', frase: 'Materiale elettrico, idraulico e videosorveglianza di marca, con spedizione rapida.' },
  trotec:    { id: 115365, nome: 'Trotec',     tag: 'trotec',    frase: 'Deumidificatori, misuratori di umidità e utensili per chi lavora in casa e in cantiere.' },
  vonroc:    { id: 126387, nome: 'Vonroc',     tag: 'vonroc',    frase: 'Trapani, smerigliatrici e utensili elettrici per casa e giardino.' },
  lampade:   { id: 10404,  nome: 'Lampade.it', tag: 'lampade',   frase: 'Lampade, faretti e illuminazione per ogni stanza, anche a LED.' },
  comet:     { id: 23030,  nome: 'Comet',      tag: 'comet',     frase: 'Elettrodomestici, climatizzatori e illuminazione per la casa nuova.' },
  kasanova:  { id: 17198,  nome: 'Kasanova',   tag: 'kasanova',  frase: 'Casalinghi, cucina e arredo per completare la casa dopo i lavori.' }
};
// ⛔ Plenitude NO: nel suo programma Awin c'e' scritto «Le attivita' sui social
// (Instagram e Facebook) sono assolutamente vietate» (controllato il 20 nov 2026).
const GIRO = ['vevor', 'gagliardi', 'trotec', 'vonroc', 'lampade', 'comet', 'kasanova'];
// il marchio del giorno: uno diverso ogni giorno, in giro
function marchioDelGiorno(d = new Date()) {
  const g = Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / 864e5);
  return GIRO[g % GIRO.length];
}

function testoMarchio(chiave) {
  const m = MARCHI[chiave];
  if (!m) return null;
  // link corto: netlify.toml lo gira su Awin (con clickref=facebook, per sapere da dove arriva)
  const link = `${SITO}/vai/${chiave}`;
  const righe = [
    `🛠️ ${m.nome}`,
    m.frase,
    '',
    // 23 nov 2026: Facebook fa il riquadro con l'ULTIMO link del testo
    // (visto incollando: usciva «iscriviti» invece dell'impresa).
    // Quindi il link vero va sempre in fondo, prima degli hashtag.
    'Stai facendo lavori? Trova l\'impresa o l\'artigiano giusto, gratis:',
    SITO,
    '',
    '👉 Guarda le offerte:',
    link,
    '',
    `Pubblicità · link affiliato #adv #${m.tag} #casa #edilizia #trovaimpresa`
  ];
  return { titolo: `Pubblicità — ${m.nome}`, testo: righe.join('\n'), link };
}

// 20 nov 2026 (Alex: «inseriamo il gestionale?»): ogni giorno anche una cosa
// del gestionale, a giro. Il link porta alla pagina che la spiega.
// ⛔ Scrivere solo cose che il gestionale fa DAVVERO oggi.
const GESTIONALE = {
  preventivo: { titolo: 'Il preventivo in 2 minuti', pagina: '/gestionale',
    righe: ['📝 Il preventivo in 2 minuti, anche dal telefono', 'Scrivi o detta il lavoro: l\'AI prepara le voci, tu metti i tuoi prezzi.', 'Il cliente lo apre da un link e lo firma col dito.'] },
  fattura: { titolo: 'La fattura elettronica', pagina: '/software-fatturazione-elettronica-edilizia',
    righe: ['🧾 Fattura elettronica allo SDI con un clic', 'Dal preventivo accettato nasce la fattura: niente da riscrivere.', 'Ti avvisa anche quando un cliente è in ritardo coi pagamenti.'] },
  computo: { titolo: 'Il computo metrico', pagina: '/software-computo-metrico',
    righe: ['📐 Computo metrico col prezzario della tua regione', 'Misure, capitoli, stati di avanzamento (SAL) e PDF pronti da firmare.', 'Legge anche il computo che ti manda il geometra, in Excel o PDF.'] },
  giornate: { titolo: 'Le giornate di cantiere', pagina: '/app-rapportini-cantiere',
    righe: ['📸 Le giornate di cantiere, con le foto prima e dopo', 'Chi c\'era, cosa avete fatto, le spese del giorno.', 'Al cliente mandi un PDF con il lavoro fatto e le foto.'] },
  scadenze: { titolo: 'Le scadenze', pagina: '/gestionale',
    righe: ['⏰ Non perdere più una scadenza', 'DURC, revisioni dei mezzi, assicurazioni, fatture dei fornitori.', 'La mattina ti arriva un\'email con quello che scade.'] },
  operai: { titolo: 'L\'app per gli operai', pagina: '/software-gestione-ore-operai',
    righe: ['👷 L\'app per i tuoi operai', 'Vedono i lavori del giorno, timbrano le ore e mandano le foto.', 'Tu vedi tutto dal gestionale, senza telefonate.'] },
  mezzi: { titolo: 'Mezzi e attrezzature', pagina: '/software-gestione-mezzi-attrezzature',
    righe: ['🚚 Mezzi e attrezzature sotto controllo', 'Chi ha cosa, in quale cantiere, quando va fatta la revisione.', 'Anche i pieni e i chilometri, mezzo per mezzo.'] },
  cantieri: { titolo: 'I cantieri e i conti', pagina: '/software-gestione-cantieri',
    righe: ['🏗️ Ogni cantiere coi suoi conti', 'Spese, fatture dei fornitori e ore: vedi subito quanto guadagni.', 'Calendario e mappa dei cantieri, anche sul telefono.'] }
};
const GIRO_GEST = Object.keys(GESTIONALE);
function gestionaleDelGiorno(d = new Date()) {
  const g = Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / 864e5);
  return GIRO_GEST[g % GIRO_GEST.length];
}
function testoGestionale(chiave) {
  const x = GESTIONALE[chiave];
  if (!x) return null;
  const link = SITO + x.pagina;
  const righe = [
    ...x.righe,
    '',
    '✅ Gratis per sempre per chi si iscrive a TrovaImpresa, senza carta di credito.',
    '👉 Provalo:',
    link,
    '',
    '#gestionale #edilizia #imprese #artigiani #trovaimpresa'
  ];
  return { titolo: `Gestionale — ${x.titolo}`, testo: righe.join('\n'), link };
}

// 28 nov 2026 (Alex: «da oggi pubblichiamo anche qualcosa che riguarda il mio
// sito, il gestionale, il forum, il subappalto, lavori offerte e candidature»).
// Un post IN PIU' alle 13, deciso dal GIORNO DELLA SETTIMANA (Alex: «giovedì
// unisci sub offerte e candidature così venerdì e sabato continuo con sito e
// gestionale»):
//   lun sito (per chi cerca)   mar gestionale        mer forum (chiedi)
//   gio lavoro: subappalti + offerte + candidature, in un post solo
//   ven sito (per chi lavora)  sab gestionale (2ª)
//   dom sito per i clienti, 2ª versione (Alex 28 nov: «domenica sempre sito ma
//       per i clienti che cercano una impresa»)
// Il post «gestionale del giorno» delle 19 resta com'e' (una funzione a giro).
// ⛔ Scrivere solo cose che il sito fa DAVVERO oggi.
const SEZIONI = {
  sito_clienti: { titolo: 'Il sito — per chi cerca', pagina: '/', tag: '#ristrutturazione #casa',
    righe: ['🏠 Devi fare dei lavori in casa?', 'Su TrovaImpresa trovi imprese, artigiani e professionisti della tua città.', 'Guardi le foto dei loro lavori e li contatti direttamente: nessun intermediario.', 'Gratis, senza registrarti.'],
    invito: '👉 Cerca nella tua città:' },
  sito_clienti_2: { titolo: 'Il sito — trova l\'impresa', pagina: '/', tag: '#ristrutturazione #lavoridicasa',
    righe: ['🔨 Cerchi un muratore, un idraulico, un elettricista?', 'Scrivi la tua città su TrovaImpresa e vedi chi lavora vicino a te, con le foto dei lavori fatti.', 'Chiedi il preventivo direttamente all\'impresa che scegli.', 'Gratis, senza registrarti.'],
    invito: '👉 Trova l\'impresa nella tua città:' },
  gestionale: { titolo: 'Il gestionale gratis', pagina: '/gestionale', tag: '#gestionale #imprese',
    righe: ['📱 Il gestionale per chi lavora in edilizia, gratis', 'Preventivi, fatture, cantieri, operai e scadenze in un posto solo, anche dal telefono.', 'Lo hai gratis per sempre iscrivendoti a TrovaImpresa, senza carta di credito.'],
    invito: '👉 Scopri il gestionale:' },
  forum_clienti: { titolo: 'Il forum — chiedi', pagina: '/forum', tag: '#forum #casa',
    righe: ['💬 Hai un dubbio sui lavori di casa?', 'Scrivilo nel Forum Edilizia, anche con una foto.', 'Ti rispondono le imprese e gli artigiani della tua zona.', 'Gratis, senza registrarti.'],
    invito: '👉 Fai la tua domanda:' },
  lavoro: { titolo: 'Subappalti, offerte e candidature', pagina: '/lavoro-edilizia', tag: '#subappalti #lavoro #offertedilavoro',
    righe: ['👷 Lavoro in edilizia, tutto in un posto:', '🏗️ Subappalti: imprese che cercano una squadra, e squadre libere.', '💼 Offerte di lavoro: muratori, manovali, elettricisti, tecnici.', '🙋 Candidature: chi cerca lavoro carica il CV e le imprese lo trovano.', 'Pubblichi e guardi gratis, contatti diretti senza intermediari.'],
    invito: '👉 Subappalti e offerte di lavoro:' },
  sito_imprese: { titolo: 'Il sito — per chi lavora', pagina: '/iscriviti', tag: '#artigiani #imprese',
    righe: ['🏗️ Hai un\'impresa o sei un artigiano?', 'Su TrovaImpresa hai la tua vetrina con le foto dei tuoi lavori: i clienti della tua zona ti trovano e ti scrivono.', 'In più il gestionale e il forum.', 'Tutto gratis, senza carta di credito.'],
    invito: '👉 Iscriviti gratis:' },
  gestionale_2: { titolo: 'Il gestionale — dal cantiere', pagina: '/prova-il-gestionale', tag: '#gestionale #cantiere',
    righe: ['🏗️ Basta fogli e quaderni in furgone', 'Con il gestionale di TrovaImpresa il preventivo lo fai dal telefono, in cantiere.', 'Il cliente lo firma da un link, e dal preventivo nasce la fattura.', 'Gratis per chi si iscrive.'],
    invito: '👉 Provalo:' },
  forum_imprese: { titolo: 'Il forum — rispondi', pagina: '/forum', tag: '#forum #artigiani',
    righe: ['💬 Nel Forum Edilizia ci sono persone che chiedono un consiglio sui lavori di casa.', 'Rispondi tu: chi legge vede chi sei e cosa sai fare.', 'È un modo gratis per farti conoscere da nuovi clienti.'],
    invito: '👉 Leggi le domande:' }
};
// indice = giorno della settimana a Roma (0 = domenica)
const SETTIMANA = ['sito_clienti_2', 'sito_clienti', 'gestionale', 'forum_clienti', 'lavoro', 'sito_imprese', 'gestionale_2'];
const GIORNI = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
function sezioneDelGiorno(d = new Date()) {
  const g = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'Europe/Rome' }).format(d);
  return SETTIMANA[GIORNI[g]];
}
function testoSezione(chiave) {
  const x = SEZIONI[chiave];
  if (!x) return null;
  const link = x.pagina === '/' ? SITO : SITO + x.pagina;
  const righe = [
    ...x.righe,
    '',
    // il link vero in fondo, prima degli hashtag (vedi la nota del 23 nov)
    x.invito,
    link,
    '',
    `#edilizia ${x.tag} #trovaimpresa`
  ];
  return { titolo: `TrovaImpresa — ${x.titolo}`, testo: righe.join('\n'), link };
}

// 15 dic 2026 (Alex: «iniziamo a pubblicizzare anche il sito star»).
// Un post IN PIU' alle 19, il lunedi', il mercoledi' e il venerdi'
// (accanto a quello del gestionale). Quattro testi a giro.
// ⛔ Scrivere solo cose che TrovaImpresa Studio Web fa DAVVERO oggi (vedi /sito-web).
const STAR = {
  fatto: { titolo: 'Il sito fatto da noi',
    righe: ['🌐 Il sito della tua impresa, fatto da noi', 'Tu rispondi a qualche domanda: testi, lavori e foto li mettiamo noi.', 'Col tuo nome .it e la tua email (info@tuonome.it) compresi.', '29 € al mese, disdici quando vuoi, senza penali.'] },
  hosting: { titolo: 'Hosting o TrovaImpresa Studio Web?',
    righe: ['🤔 Un hosting costa poco perché ti dà uno spazio vuoto: il sito lo devi fare tu.', 'TrovaImpresa Studio Web è il sito già fatto: una pagina per ogni lavoro, foto prima e dopo, modulo preventivi, Chiama e WhatsApp.', 'E a Google e Bing lo mandiamo noi.'] },
  logo: { titolo: 'Logo, locandina e QR',
    righe: ['🎨 Con TrovaImpresa Studio Web anche logo, locandina e QR', 'Tre proposte di logo fatte sulla tua attività, una locandina A4 coi tuoi lavori da stampare e il QR per furgone e cantiere.', 'Tutto compreso, insieme al sito.'] },
  numeri: { titolo: 'Il sito che ti porta richieste',
    righe: ['📊 Un sito che ti dice quanto lavora per te', 'Vedi quante visite, richieste e chiamate ti porta.', 'I clienti chiedono il preventivo o prenotano il sopralluogo dal sito, e la richiesta arriva solo a te.'] }
};
const GIRO_STAR = Object.keys(STAR);
const GIORNI_STAR = [1, 3, 5]; // lun, mer, ven (ora di Roma)
function starDelGiorno(d = new Date()) {
  const wd = GIORNI[new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'Europe/Rome' }).format(d)];
  if (!GIORNI_STAR.includes(wd)) return null;
  const g = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(d);
  const sett = Math.floor((Math.floor(Date.parse(g + 'T12:00:00Z') / 864e5) + 3) / 7); // settimane da lunedi'
  return GIRO_STAR[(sett * 3 + GIORNI_STAR.indexOf(wd)) % GIRO_STAR.length];
}
function testoStar(chiave) {
  const x = STAR[chiave];
  if (!x) return null;
  const link = SITO + '/sito-web';
  const righe = [
    ...x.righe,
    '',
    '✅ Per imprese, artigiani e professionisti iscritti a TrovaImpresa (l\'iscrizione è gratis).',
    // il link vero in fondo, prima degli hashtag (vedi la nota del 23 nov)
    '👉 Guarda un sito TrovaImpresa Studio Web vero e i prezzi:',
    link,
    '',
    '#sitoweb #imprese #artigiani #edilizia #trovaimpresa'
  ];
  return { titolo: `TrovaImpresa Studio Web — ${x.titolo}`, testo: righe.join('\n'), link };
}

// 23 nov 2026 (Alex): la VETRINA — ogni giorno un'impresa con le foto dei suoi
// lavori, scelta a turno da fb_vetrina_del_giorno() su Supabase. Regalo a
// tutti fino al 31/12/2026, poi solo a chi ha uno spazio pagato.
function testoVetrina(i, foto) {
  const link = linkImpresa(i.id);
  const nome = pulisci(i.nome_attivita) || pulisci(i.nome);
  const mestiere = maiuscola(i.mestiere) || TIPI[i.tipo] || '';
  const citta = pulisci(i.citta);
  const tagCitta = hashtag(citta), tagMest = hashtag(i.mestiere);
  const righe = [
    '📣 Vetrina TrovaImpresa',
    '',
    nome ? `👷 ${nome}` : null,
    mestiere ? `🔧 ${mestiere}` : null,
    citta ? `📍 ${citta}${i.provincia && pulisci(i.provincia) !== citta ? ' (' + pulisci(i.provincia) + ')' : ''}` : null,
    '',
    foto && foto.length ? 'Ecco alcuni dei suoi lavori 👇' : null,
    // il link vero in fondo (vedi la nota del 23 nov sopra)
    '👉 Guarda la scheda e chiedi un preventivo, gratis:',
    link,
    '',
    '#edilizia' + (tagMest ? ' #' + tagMest : '') + (tagCitta ? ' #' + tagCitta : '') + ' #trovaimpresa'
  ];
  return { titolo: `Vetrina — ${nome || 'senza nome'}`, testo: righe.filter(r => r !== null).join('\n'), link, foto: foto || [] };
}

// 28 nov 2026 — INSTAGRAM (Alex: «facciamo la stessa cosa lì»).
// Su Instagram i link nel testo non si cliccano: si toglie ogni indirizzo e
// resta UNA sola riga d'invito («… link nella bio»), quella dell'ultimo link
// (il link vero, vedi la nota del 23 nov). Le altre righe-invito si tolgono.
// Ogni post deve avere un'immagine: le Vetrine usano le foto dei lavori
// ritagliate 4:5 da Supabase; gli altri le immagini fisse di img/instagram/.
const IG_URL = /^https?:\/\/\S+$/;
function testoInstagram(testo) {
  const r = String(testo || '').split('\n');
  const inviti = [];
  r.forEach((x, i) => { if (IG_URL.test(x.trim()) && i > 0) inviti.push(i - 1); });
  const ultimo = inviti.length ? inviti[inviti.length - 1] : -1;
  const out = [];
  r.forEach((x, i) => {
    if (IG_URL.test(x.trim())) return;
    if (inviti.includes(i)) {
      if (i !== ultimo) return;
      out.push(x.replace(/[:\s]+$/, '') + ': link nella bio 👆');
      return;
    }
    out.push(x);
  });
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 2200);
}
const IG_FISSE = `${SITO}/img/instagram`;
// le foto delle Vetrine ritagliate 4:5 (Instagram rifiuta foto piu' alte di 4:5)
function fotoInstagram(u) {
  const m = String(u || '').match(/^(https:\/\/[^/]+\/storage\/v1)\/object\/public\/(.+?)(\?.*)?$/);
  return m ? `${m[1]}/render/image/public/${m[2]}?width=640&height=800&resize=cover&quality=85&format=origin` : u;
}
// 28 nov 2026 (Alex): su Instagram SOLO il sito, un pezzo alla volta.
// Vetrine, marchi e il resto restano su Facebook: per loro niente immagine
// Instagram, quindi Make salta il ramo di Instagram.
// 2 dic 2026 (Alex, scelta B): su Instagram anche la Vetrina del MATTINO,
// con le foto dei lavori ritagliate 4:5 (max 10, limite del carosello).
function immaginiInstagram(tipo, id, foto) {
  if (tipo === 'vet') return (foto || []).slice(0, 10).map(fotoInstagram);
  // 15 dic 2026: il post di TrovaImpresa Studio Web va anche su Instagram, sempre con la stessa locandina
  if (tipo === 'sta') return [`${IG_FISSE}/sito/sito-star.jpg`];
  return tipo === 'igs' && IG_SITO.some(x => x.id === id) ? [`${IG_FISSE}/sito/${id}.jpg`] : [];
}
const IG_TAG = '#trovaimpresa #edilizia #ristrutturazione #lavoriincasa #artigiani #impreseedili';
// L'ordine e' il giro: due al giorno (mattina e sera), poi si ricomincia.
// L'immagine di ognuno sta in /img/instagram/sito/<id>.jpg
const IG_SITO = [
  { id: 'cosa', righe: ['🏠 Cos\'è TrovaImpresa?', '', 'Il sito dove trovi artigiani, imprese edili e professionisti della tua città.', 'Cerchi, guardi la scheda dell\'impresa e la contatti tu. Nessun intermediario.', '', '✅ Per chi cerca è sempre gratis.'] },
  { id: 'trova', righe: ['🔎 Ti serve un\'impresa? Bastano 3 passi:', '', '1️⃣ Scegli chi ti serve: artigiano, impresa o professionista', '2️⃣ Scegli il lavoro e la città', '3️⃣ Contatti tu l\'impresa, direttamente', '', 'Niente provvigioni, niente giri strani.'] },
  { id: 'scheda', righe: ['📋 Ogni impresa ha la sua scheda.', '', 'Ci trovi i mestieri, la zona dove lavora, le foto dei lavori già fatti e le recensioni dei clienti.', '', 'Così scegli guardando i fatti, non solo un nome.'] },
  { id: 'preventivo', righe: ['📝 Chiedi un preventivo gratis.', '', 'Apri la scheda dell\'impresa, scrivi cosa ti serve e la richiesta arriva direttamente a lei.', '', 'Senza impegno: decidi tu se andare avanti.'] },
  { id: 'citta', righe: ['📍 TrovaImpresa è in tutta Italia.', '', 'Ci sono tutti i capoluoghi di provincia: da Roma a Milano, da Napoli a Torino, da Bari a Rieti.', '', 'Scegli la tua città e vedi chi lavora vicino a te.'] },
  { id: 'mestieri', righe: ['🧰 Che lavoro ti serve?', '', 'Muratori, idraulici, elettricisti, imbianchini, piastrellisti, cartongessisti, serramentisti, geometri e tanti altri.', '', 'Scegli il mestiere e trovi chi lo fa nella tua zona.'] },
  { id: 'vetrina', righe: ['🏗️ Hai un\'impresa o sei un artigiano?', '', 'Su TrovaImpresa hai la tua vetrina online, gratis: i clienti della tua zona ti trovano, vedono i tuoi lavori e ti scrivono direttamente.', '', 'Una vetrina in più, sempre aperta.'] },
  { id: 'iscrizione', righe: ['✍️ Iscriversi è facile.', '', 'Nome, mestiere, città: in 2 minuti la tua impresa è online.', 'Con l\'iscrizione hai anche il gestionale e il forum.', '', '✅ Tutto gratis, senza carta di credito.'] },
  { id: 'gestionale', righe: ['💼 Il gestionale per imprese edili e artigiani.', '', 'Preventivi, fatture, cantieri, squadra e scadenze in un posto solo. Funziona anche dal telefono.', '', '✅ Gratis per chi si iscrive a TrovaImpresa.'] },
  // 2 dic 2026: seconda locandina del gestionale, esce il sabato sera
  { id: 'gestionale-2', righe: ['📱 Basta fogli e quaderni nel furgone.', '', 'Con il gestionale di TrovaImpresa il preventivo lo fai dal telefono, in cantiere.', 'Il cliente lo firma da un link e dal preventivo nasce la fattura.', '', '✅ Gratis per chi si iscrive a TrovaImpresa.'] },
  { id: 'forum', righe: ['💬 Un problema in casa o un lavoro da fare?', '', 'Nel Forum Edilizia di TrovaImpresa fai la tua domanda e ti rispondono imprese e artigiani veri.', '', 'Gratis, anche senza iscriverti.'] },
  { id: 'lavoro', righe: ['👷 Subappalti e lavoro in edilizia.', '', 'Le imprese trovano subappaltatori, squadre e operai.', 'Chi cerca lavoro trova gli annunci della sua zona.', '', '✅ Pubblicare e cercare è gratis.'] },
  { id: 'guide', righe: ['💶 Quanto costa rifare il bagno? E imbiancare casa?', '', 'Nelle guide di TrovaImpresa trovi i prezzi veri dei lavori, con i calcolatori.', '', 'Prima di chiamare un\'impresa, sai già quanto spendi.'] },
  { id: 'emilia', righe: ['✨ Non sai da dove iniziare? Chiedi a Emilia.', '', 'Scrivi il lavoro o manda una foto: ti dice i passaggi da fare.', 'Alle imprese scrive anche i testi del profilo.'] },
  { id: 'capitolato', righe: ['📄 Controlla il preventivo prima di firmare.', '', 'Carichi il preventivo ricevuto e vedi quali lavori mancano e come deve venire il lavoro finito.', '', '✅ Gratis, senza registrarti.'] },
  { id: 'voto', righe: ['⭐ Che voto ha il tuo sito?', '', 'Controllo gratis per imprese, artigiani e professionisti: velocità sul telefono, Google e cosa sistemare, in parole semplici.'] },
  { id: 'bandi', righe: ['💰 Bandi e fondi perduti.', '', 'Per imprese edili e artigiani: bandi raccolti con importi, scadenze e link ufficiali per fare domanda.'] },
  { id: 'sito-star', righe: ['🌐 TrovaImpresa Studio Web: il sito della tua impresa, fatto da noi.', '', 'Dominio .it, email, una pagina per ogni lavoro, logo, locandina e QR compresi.', '', '29 € al mese, disdici quando vuoi.'] }
];
// quale tocca: conta i giorni (ora di Roma), 2 per giorno, sera = il secondo
function igSitoDelTurno(turno, d = new Date()) {
  const g = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(d);
  const n = Math.floor(Date.parse(g + 'T12:00:00Z') / 864e5) * 2 + (turno === 3 ? 1 : 0);
  return IG_SITO[(n + 9) % IG_SITO.length]; // +9: il primo, la sera del 28 nov, e' «cosa»
}
// 2 dic 2026 (Alex, scelta B): la SERA su Instagram una locandina decisa dal
// giorno della settimana, come su Facebook:
//   lun sito  mar gestionale  mer forum  gio subappalti+offerte (lavoro)
//   ven sito  sab gestionale (la seconda, gestionale-2)  dom sito per chi cerca un'impresa
// Nei giorni «sito» le locandine girano; la domenica solo quelle per i clienti.
const IG_SITO_TUTTE = ['cosa', 'trova', 'scheda', 'preventivo', 'citta', 'mestieri', 'vetrina', 'iscrizione', 'guide'];
const IG_SITO_CLIENTI = ['cosa', 'trova', 'scheda', 'preventivo', 'citta', 'mestieri', 'guide'];
const IG_SERA = ['dom', 'sito', 'gestionale', 'forum', 'lavoro', 'sito', 'gestionale-2']; // sab: la seconda del gestionale
function igSeraDelGiorno(d = new Date()) {
  const g = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(d);
  const n = Math.floor(Date.parse(g + 'T12:00:00Z') / 864e5);
  const wd = GIORNI[new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'Europe/Rome' }).format(d)];
  const tipo = IG_SERA[wd];
  const id = tipo === 'dom' ? IG_SITO_CLIENTI[n % IG_SITO_CLIENTI.length]
    : tipo === 'sito' ? IG_SITO_TUTTE[n % IG_SITO_TUTTE.length] : tipo;
  return IG_SITO.find(x => x.id === id);
}
// 25 dic 2026 (Alex: «Munerotto deve uscire ma una volta a settimana», «su
// Instagram mettiamo anche le tante funzioni del sito»): la MATTINA Instagram
// non segue piu' la Vetrina di Facebook (usciva sempre lui), ha il suo giro:
//   lun Munerotto · mar gio sab una funzione del sito · mer ven dom un'altra impresa
const IG_FISSA = 419; // Munerotto Silvio impianti
const IG_FUNZIONI = ['emilia', 'sito-star', 'capitolato', 'gestionale', 'voto', 'forum', 'bandi', 'gestionale-2', 'guide'];
function igMattina(d = new Date()) {
  const g = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(d);
  const n = Math.floor(Date.parse(g + 'T12:00:00Z') / 864e5);
  const wd = GIORNI[new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'Europe/Rome' }).format(d)];
  if (wd === 1) return { fissa: IG_FISSA };
  if (![2, 4, 6].includes(wd)) return { altra: true };
  // conta i mar/gio/sab passati, partendo da sabato 26 dic 2026
  const passati = n - Math.floor(Date.parse('2026-12-26T12:00:00Z') / 864e5);
  const k = Math.floor(passati / 7) * 3 + ({ 6: 0, 2: 1, 4: 2 })[wd];
  const L = IG_FUNZIONI.length;
  let id = IG_FUNZIONI[((k % L) + L) % L];
  if (id.split('-')[0] === igSeraDelGiorno(d).id.split('-')[0]) id = IG_FUNZIONI[(((k + 1) % L) + L) % L]; // mai due uguali lo stesso giorno
  return { funzione: IG_SITO.find(x => x.id === id) };
}
function testoIgSito(x) {
  return [...x.righe, '', '👉 trovaimpresa.com: link nella bio 👆', '', IG_TAG].join('\n');
}

module.exports = { igMattina, IG_FISSA, IG_SITO, igSitoDelTurno, igSeraDelGiorno, testoIgSito, testoInstagram, immaginiInstagram, testoVetrina, SITO, MARCHI, GIRO, marchioDelGiorno, testoSubappalto, testoOfferta, testoIscritto, testoMarchio, GESTIONALE, gestionaleDelGiorno, testoGestionale, SEZIONI, sezioneDelGiorno, testoSezione, STAR, starDelGiorno, testoStar };
