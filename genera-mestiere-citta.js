/* ============================================================
   genera-mestiere-citta.js
   TrovaImpresa — esegui con:  node genera-mestiere-citta.js

   Crea una pagina <mestiere>-<citta>.html per ogni incrocio
   fra MESTIERI e CITTA, piu' sitemap-mestieri.xml.

   COME E' FATTA LA PAGINA (deciso il 30 agosto 2026)
   Il contenuto NON e' l'elenco delle imprese: e' la risposta alla
   domanda («quanto costa un idraulico a Roma, quando chiamarlo, cosa
   chiedere nel preventivo»), presa dalle guide prezzi del sito. Le
   imprese stanno in fondo, e se in quella citta' non ce n'e' nessuna
   di quel mestiere la pagina regge lo stesso: al posto dell'elenco
   compare l'invito a lasciare la richiesta.
   Il motivo e' nei numeri: al 30 agosto le imprese con email
   confermata sono 80, e gli incroci mestiere+citta' con almeno tre
   imprese sono DUE. Aspettare che il database si riempia vorrebbe
   dire non fare mai queste pagine.

   ⚠️ I PREZZI QUI DENTRO SONO COPIATI DALLE GUIDE DEL SITO, non
   inventati. Se cambi una guida, cambia anche la riga qui sotto:
   il campo `guida` dice da quale file viene ogni cifra.

   Rilancialo quando vuoi: sovrascrive le pagine senza problemi.
   Richiede Node 18+ (fetch nativo).
   ============================================================ */
'use strict';

const fs = require('fs');
const path = require('path');

const OUT = __dirname;
const BASE = 'https://trovaimpresa.com';
const TODAY = new Date().toISOString().slice(0, 10);

// Stessa chiave pubblica gia' usata da genera-imprese-citta.js
const SUPABASE_URL = 'https://nacvrsgkyfavykxjxszu.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_TnPNRwYVQu3IlwY4GpZsUg_okv0sI0R';

/* ⚠️ 12 set 2026 — IL TETTO E CHI RESTA FUORI.
   Una pagina mostra al massimo MAX_IMPRESE cartellini. Finche' in una
   citta' ce ne sono meno di cosi', li mostra tutti e non cambia niente.
   Quando saranno di piu' — e l'obiettivo sono migliaia di iscritti —
   qualcuno deve restare fuori dai cartellini, e se restasse fuori DALLA
   PAGINA sarebbe una promessa rotta: la mail del 12 set ha detto a tutti
   «hai una pagina tua». Percio' la pagina si divide in due:
     · IN EVIDENZA — fino a IN_EVIDENZA cartellini grandi, i Premium prima
     · TUTTI GLI ALTRI — un elenco compatto di nomi cliccabili, dove
       c'e' DAVVERO tutto il resto, free compresi
   Cosi' nessuno sparisce, e il Premium ha una ragione visibile per
   esistere invece di essere solo un cartellino viola. */
const SCADENZA_MS = 8000;    // quanto si aspetta la rete, per citta'
const MAX_IMPRESE = 12;      // quanti cartellini grandi al massimo
const IN_EVIDENZA = 6;       // quanti cartellini quando la citta' e' piena
const MAX_ELENCO = 60;       // quanti nomi nell'elenco compatto

/* ============================================================
   I MESTIERI
   `db` = come sono scritti nel database (colonna mestiere o
   dentro l'array mestieri). Servono per pescare le imprese giuste.
   `slug` = come lo cerca la gente su Google, che NON e' come si
   chiama nel database: nel database c'e' «impianti elettrici»,
   la gente scrive «elettricista».
   ============================================================ */
const TABELLA_ARCHITETTO = `
  <h2>Quanto dice la legge: il decreto Parametri</h2>
  <p>Esiste una tariffa ufficiale dello Stato per architetti e ingegneri: il <strong>decreto Parametri</strong> (DM 17 giugno 2016). Non è obbligatoria fra privati, ma è il riferimento che usano le gare pubbliche e i tribunali. Serve a capire se una parcella è in linea o fuori scala.</p>
  <div class="tab-wrap">
  <table class="prezzi">
    <tr><th>Importo dei lavori</th><th>Progetto</th><th>Direzione lavori</th><th>Totale</th></tr>
      <tr><td>20.000 €</td><td>1.256 €</td><td>1.340 €</td><td><strong>2.596 €</strong> &nbsp;<span style="color:#888;font-weight:400">(13,0%)</span></td></tr>
      <tr><td>50.000 €</td><td>2.308 €</td><td>2.462 €</td><td><strong>4.769 €</strong> &nbsp;<span style="color:#888;font-weight:400">(9,5%)</span></td></tr>
      <tr><td>100.000 €</td><td>3.705 €</td><td>3.952 €</td><td><strong>7.657 €</strong> &nbsp;<span style="color:#888;font-weight:400">(7,7%)</span></td></tr>
      <tr><td>200.000 €</td><td>6.030 €</td><td>6.432 €</td><td><strong>12.462 €</strong> &nbsp;<span style="color:#888;font-weight:400">(6,2%)</span></td></tr>
  </table>
  </div>
  <p class="nota-fonte">Calcolo secondo il DM 17 giugno 2016: compenso = V × G × Q × P, con P = 0,03 + 10/V<sup>0,4</sup>. Qui G = 0,95 (edilizia residenziale corrente, categoria E.06) e Q secondo la tavola Z-2: 0,230 progetto definitivo, 0,070 esecutivo, 0,320 direzione lavori. Esclusi cassa previdenziale, IVA e spese.</p>
  <p>Nota che la percentuale <strong>scende</strong> man mano che i lavori crescono: su un cantiere piccolo il lavoro del progettista non si dimezza, e per questo incide di più.</p>
`;

const TABELLA_DIRETTORE_LAVORI = `
  <h2>Quanto dice la legge: il decreto Parametri</h2>
  <p>La direzione lavori ha una tariffa ufficiale: il <strong>decreto Parametri</strong> (DM 17 giugno 2016). Non è obbligatoria fra privati, ma è il riferimento delle gare pubbliche e dei tribunali. Serve a capire se quello che ti chiedono è in linea.</p>
  <div class="tab-wrap">
  <table class="prezzi">
    <tr><th>Importo dei lavori</th><th>Direzione lavori</th><th>Incidenza</th></tr>
      <tr><td>20.000 €</td><td><strong>1.340 €</strong></td><td><span style="color:#888">6,7% dei lavori</span></td></tr>
      <tr><td>50.000 €</td><td><strong>2.462 €</strong></td><td><span style="color:#888">4,9% dei lavori</span></td></tr>
      <tr><td>100.000 €</td><td><strong>3.952 €</strong></td><td><span style="color:#888">4,0% dei lavori</span></td></tr>
      <tr><td>200.000 €</td><td><strong>6.432 €</strong></td><td><span style="color:#888">3,2% dei lavori</span></td></tr>
  </table>
  </div>
  <p class="nota-fonte">Calcolo secondo il DM 17 giugno 2016: compenso = V × G × Q × P, con P = 0,03 + 10/V<sup>0,4</sup>, G = 0,95 (categoria E.06) e Q = 0,320 (tavola Z-2, direzione lavori). Esclusi cassa previdenziale, IVA e spese.</p>
  <p>Su lavori piccoli la percentuale sale, su quelli grandi scende. È il motivo per cui una direzione lavori al 2% su un bagno non esiste, e una al 5% su una villa è fuori mercato.</p>
`;

const TAB_LAZIO_PIASTRELLISTA = `
  <h2>Il listino ufficiale: la Tariffa della Regione Lazio</h2>
  <p>Le Regioni pubblicano un <strong>prezziario ufficiale</strong> delle lavorazioni edili, quello che si usa negli appalti pubblici e nelle perizie. Non è un prezzo di mercato — di solito sta più in alto, perché comprende tutto quello che un preventivo privato a volte dimentica — ma è il metro per capire se una cifra è seria.</p>
  <div class="tab-wrap">
  <table class="prezzi">
    <tr><th>Lavorazione</th><th>Tariffa Regione Lazio 2023</th></tr>
      <tr><td>Demolizione del vecchio pavimento</td><td>15,21 €/mq</td></tr>
      <tr><td>Gres porcellanato 30×30 / 40×40</td><td>60,68 – 62,20 €/mq</td></tr>
      <tr><td>Gres porcellanato 60×60</td><td>93,29 €/mq</td></tr>
      <tr><td>Parquet in rovere</td><td>94,30 – 148,44 €/mq</td></tr>
      <tr><td>Battiscopa in legno</td><td>16,17 €/m</td></tr>
  </table>
  </div>
  <p class="nota-fonte">Voci della Tariffa dei prezzi della Regione Lazio 2023 (DGR 101/2023), Parte A. Ogni Regione ha il suo prezziario e fra una e l'altra ci sono differenze: fuori dal Lazio prendi questi numeri come ordine di grandezza, non come listino della tua zona.</p>
  <p><a href="/quanto-costa-posare-il-pavimento" style="color:#0066ff;font-weight:700;">Il conto completo su una casa tipo, voce per voce →</a></p>
`;

const TAB_LAZIO_IMBIANCHINO = `
  <h2>Il listino ufficiale: la Tariffa della Regione Lazio</h2>
  <p>Le Regioni pubblicano un <strong>prezziario ufficiale</strong> delle lavorazioni edili, quello che si usa negli appalti pubblici e nelle perizie. Non è un prezzo di mercato — di solito sta più in alto, perché comprende tutto quello che un preventivo privato a volte dimentica — ma è il metro per capire se una cifra è seria.</p>
  <div class="tab-wrap">
  <table class="prezzi">
    <tr><th>Lavorazione</th><th>Tariffa Regione Lazio 2023</th></tr>
      <tr><td>Idropittura lavabile, 3 mani</td><td>12,17 €/mq</td></tr>
      <tr><td>Tempera, 2 mani</td><td>6,33 €/mq</td></tr>
      <tr><td>Raschiatura della vecchia tinta</td><td>5,42 €/mq</td></tr>
      <tr><td>Rasatura delle pareti</td><td>10,83 €/mq</td></tr>
      <tr><td>Fissativo di fondo</td><td>3,16 €/mq</td></tr>
  </table>
  </div>
  <p class="nota-fonte">Voci della Tariffa dei prezzi della Regione Lazio 2023 (DGR 101/2023), Parte A. Ogni Regione ha il suo prezziario e fra una e l'altra ci sono differenze: fuori dal Lazio prendi questi numeri come ordine di grandezza, non come listino della tua zona.</p>
  <p><a href="/quanto-costa-imbiancare-casa" style="color:#0066ff;font-weight:700;">Il conto completo su una casa tipo, voce per voce →</a></p>
`;

const TAB_LAZIO_SERRAMENTISTA = `
  <h2>Il listino ufficiale: la Tariffa della Regione Lazio</h2>
  <p>Le Regioni pubblicano un <strong>prezziario ufficiale</strong> delle lavorazioni edili, quello che si usa negli appalti pubblici e nelle perizie. Non è un prezzo di mercato — di solito sta più in alto, perché comprende tutto quello che un preventivo privato a volte dimentica — ma è il metro per capire se una cifra è seria.</p>
  <div class="tab-wrap">
  <table class="prezzi">
    <tr><th>Lavorazione</th><th>Tariffa Regione Lazio 2023</th></tr>
      <tr><td>Infisso in PVC, 2 camere</td><td>444 – 521 €/mq</td></tr>
      <tr><td>Infisso in PVC, 5 camere</td><td>561 – 602 €/mq</td></tr>
      <tr><td>Alluminio a taglio termico</td><td>714 – 933 €/mq</td></tr>
      <tr><td>Legno lamellare</td><td>1.262 – 1.398 €/mq</td></tr>
      <tr><td>Smontaggio del vecchio infisso</td><td>17,61 – 24,82 €/mq</td></tr>
  </table>
  </div>
  <p class="nota-fonte">Voci della Tariffa dei prezzi della Regione Lazio 2023 (DGR 101/2023), Parte A. Ogni Regione ha il suo prezziario e fra una e l'altra ci sono differenze: fuori dal Lazio prendi questi numeri come ordine di grandezza, non come listino della tua zona.</p>
  <p><a href="/quanto-costa-cambiare-gli-infissi" style="color:#0066ff;font-weight:700;">Il conto completo su una casa tipo, voce per voce →</a></p>
`;

const TAB_LAZIO_IMPRESA_EDILE = `
  <h2>Il listino ufficiale: la Tariffa della Regione Lazio</h2>
  <p>Le Regioni pubblicano un <strong>prezziario ufficiale</strong> delle lavorazioni edili, quello che si usa negli appalti pubblici e nelle perizie. Non è un prezzo di mercato — di solito sta più in alto, perché comprende tutto quello che un preventivo privato a volte dimentica — ma è il metro per capire se una cifra è seria.</p>
  <div class="tab-wrap">
  <table class="prezzi">
    <tr><th>Lavorazione</th><th>Tariffa Regione Lazio 2023</th></tr>
      <tr><td>Cappotto in polistirene (EPS)</td><td>128,67 €/mq</td></tr>
      <tr><td>Cappotto in lana di roccia</td><td>126,68 €/mq</td></tr>
      <tr><td>Cappotto in lana di vetro</td><td>131,09 €/mq</td></tr>
      <tr><td>Tinteggiatura finale al quarzo</td><td>11,69 €/mq</td></tr>
  </table>
  </div>
  <p class="nota-fonte">Voci della Tariffa dei prezzi della Regione Lazio 2023 (DGR 101/2023), Parte A. Ogni Regione ha il suo prezziario e fra una e l'altra ci sono differenze: fuori dal Lazio prendi questi numeri come ordine di grandezza, non come listino della tua zona.</p>
  <p><a href="/quanto-costa-cappotto-termico" style="color:#0066ff;font-weight:700;">Il conto completo su una casa tipo, voce per voce →</a></p>
`;

const TAB_STRUTTURE = `
  <h2>Quanto dice la legge: il decreto Parametri</h2>
  <p>Anche per le strutture esiste una tariffa ufficiale dello Stato, il <strong>decreto Parametri</strong> (DM 17 giugno 2016). Il conto non si fa sul valore della casa ma sul valore delle <em>sole opere strutturali</em>: la trave, il rinforzo, il consolidamento. Ecco i casi più comuni in una casa.</p>
  <div class="tab-wrap">
  <table class="prezzi">
    <tr><th>Intervento</th><th>Valore delle opere</th><th>Progetto e calcoli</th><th>Direzione lavori</th><th>Totale</th></tr>
      <tr><td>Apertura di un muro portante, con trave</td><td>5.000 €</td><td>515 €</td><td>652 €</td><td><strong>1.167 €</strong></td></tr>
      <tr><td>Rinforzo o rifacimento di un solaio</td><td>15.000 €</td><td>1.041 €</td><td>1.319 €</td><td><strong>2.360 €</strong></td></tr>
      <tr><td>Ampliamento o soppalco</td><td>30.000 €</td><td>1.640 €</td><td>2.078 €</td><td><strong>3.718 €</strong></td></tr>
      <tr><td>Sopraelevazione</td><td>80.000 €</td><td>3.177 €</td><td>4.024 €</td><td><strong>7.201 €</strong></td></tr>
  </table>
  </div>
  <p class="nota-fonte">Calcolo secondo il DM 17 giugno 2016: compenso = V × G × Q × P, con P = 0,03 + 10/V<sup>0,4</sup>, G = 0,95 (categoria S.03, strutture in cemento armato con azioni sismiche) e Q della tavola Z-2 per le strutture: 0,180 progetto definitivo, 0,120 esecutivo, 0,380 direzione lavori. Esclusi cassa previdenziale, IVA, diritti di deposito e indagini sui materiali.</p>
  <p>Le cifre della tabella sono il <strong>minimo di riferimento</strong>: sul mercato un tecnico può chiedere di più, soprattutto quando la struttura è vecchia e servono saggi per capire com'è fatta davvero.</p>
`;

const MESTIERI = [
  {
    slug: 'impresa-edile', nome: 'Impresa edile', articolo: "un'",
    db: ['ristrutturazione', 'ristrutturazione completa', 'costruzione nuova'],
    guida: '/quanto-costa-ristrutturare-casa', guidaNome: 'Quanto costa ristrutturare casa',
    prezzo: 'da 400 a 1.800 €/mq',
    prezzoDettaglio: 'Una ristrutturazione leggera (tinteggiature, pavimenti, qualche impianto) sta fra 350 e 600 €/mq. Una ristrutturazione completa, con impianti e bagni rifatti da zero, sale a 600–800 €/mq. Su un appartamento di 100 mq significa circa 60.000–80.000 € chiavi in mano.',
    tabella: TAB_LAZIO_IMPRESA_EDILE,
    quando: [
      'Ristrutturazione completa di un appartamento o di una casa',
      'Lavori strutturali: abbattere muri, aprire vani, consolidare solai',
      'Nuova costruzione o ampliamento',
      'Coordinamento di più artigiani su un unico cantiere'
    ],
    chiedere: [
      'Il preventivo voce per voce, con quantità e prezzo unitario: un preventivo con scritto solo «ristrutturazione: 60.000 €» non si può confrontare con niente',
      'Cosa è escluso — spesso mancano smaltimento macerie, ponteggi e allacci',
      'Se il prezzo comprende i materiali o solo la manodopera',
      'Il DURC in regola e la copertura assicurativa del cantiere'
    ],
    faq: [
      { d: 'Quanto ci vuole per ristrutturare un appartamento?', r: 'Per un appartamento di 100 mq da ristrutturare completamente si va dai 3 ai 5 mesi. I ritardi più frequenti non sono in cantiere ma nei permessi e nei tempi di consegna dei materiali.' },
      { d: 'Meglio un\'impresa unica o i singoli artigiani?', r: 'L\'impresa unica costa un po\' di più ma coordina i mestieri e risponde di tutto il cantiere. I singoli artigiani costano meno solo se hai tempo e competenza per fare tu da coordinatore.' },
      { d: 'Serve un progetto per ristrutturare?', r: 'Per lavori interni senza modifiche strutturali spesso basta una CILA. Se tocchi muri portanti, prospetti o volumi serve un tecnico e una pratica più impegnativa.' }
    ]
  },
  {
    slug: 'idraulico', nome: 'Idraulico', articolo: 'un ',
    db: ['idraulica'],
    guida: '/quanto-costa-un-idraulico', guidaNome: 'Quanto costa un idraulico',
    prezzo: '70–150 € a intervento',
    prezzoDettaglio: 'Una chiamata singola per una riparazione sta fra 70 e 150 €, diritto di chiamata compreso. Rifare l\'impianto idraulico di un appartamento è un\'altra cosa: si va da 2.000 a 5.000 €.',
    quando: [
      'Perdite, tubi rotti, scarichi otturati',
      'Sostituzione di sanitari, rubinetteria, box doccia',
      'Rifacimento completo dell\'impianto idraulico',
      'Allacci di lavatrice, lavastoviglie, addolcitore'
    ],
    chiedere: [
      'Se il diritto di chiamata è compreso nel prezzo o si somma',
      'Quanto costa l\'ora e da che minuto parte il conteggio',
      'Il supplemento per l\'intervento urgente, di sera o festivo',
      'La garanzia sul lavoro fatto e sui pezzi sostituiti'
    ],
    faq: [
      { d: 'Quanto costa un idraulico per una perdita?', r: 'Per una perdita semplice, raggiungibile senza rompere, si sta fra 70 e 150 € compreso il diritto di chiamata. Se bisogna aprire il muro per arrivare al tubo il conto sale, perché entrano in gioco anche muratura e ripristino.' },
      { d: 'Quanto costa un idraulico di domenica?', r: 'L\'intervento festivo o notturno costa in genere dal 50 al 100% in più della tariffa normale. È una maggiorazione da farsi dire al telefono prima che l\'idraulico esca di casa, non dopo.' },
      { d: 'Come capisco se un preventivo idraulico è gonfiato?', r: 'Fatti scrivere ore di manodopera e materiali separati. Se il preventivo è una cifra unica senza dettaglio, chiedi il dettaglio: chi lavora onesto non ha problemi a darlo.' }
    ]
  },
  {
    slug: 'elettricista', nome: 'Elettricista', articolo: 'un ',
    db: ['impianti elettrici', 'antennista / allarmi'],
    guida: '/quanto-costa-rifare-impianto-elettrico', guidaNome: 'Quanto costa rifare l\'impianto elettrico',
    prezzo: '50–130 €/mq',
    prezzoDettaglio: 'Rifare l\'impianto elettrico costa fra 50 e 130 €/mq secondo il livello: impianto base, oppure impianto con più punti luce, domotica e predisposizioni. Su un appartamento di 90 mq si va indicativamente dai 4.500 ai 12.000 €.',
    quando: [
      'Impianto vecchio, senza messa a terra o senza salvavita',
      'Ristrutturazione: l\'impianto si rifà quando i muri sono già aperti',
      'Certificazione di conformità per vendita o affitto',
      'Aggiunta di punti luce, prese, videocitofono, allarme'
    ],
    chiedere: [
      'Se è compresa la dichiarazione di conformità (DM 37/08): senza quella l\'impianto non è vendibile né affittabile',
      'Quanti punti luce e quante prese sono nel prezzo — è la voce che fa saltare i preventivi',
      'Se il ripristino di tracce e muri è compreso o lo fa il muratore',
      'La marca del quadro e dei frutti: fra una marca economica e una buona ballano centinaia di euro'
    ],
    faq: [
      { d: 'Ogni quanto va rifatto l\'impianto elettrico?', r: 'Non c\'è una scadenza di legge, ma un impianto anteriore al 1990 quasi sempre non è a norma: manca la messa a terra o il salvavita. Se hai quello, il rifacimento non è un capriccio.' },
      { d: 'Posso rifare l\'impianto senza rompere i muri?', r: 'Sì, con le canaline esterne o passando dai controsoffitti. Costa meno e sporca meno, ma si vede: è una scelta pratica in un ufficio, meno in casa.' },
      { d: 'La dichiarazione di conformità è obbligatoria?', r: 'Sì, per ogni impianto nuovo o rifatto. È il documento che ti serve per vendere, affittare e per l\'assicurazione in caso di incendio. Chiedila sempre prima di pagare il saldo.' }
    ]
  },
  {
    slug: 'imbianchino', nome: 'Imbianchino', articolo: 'un ',
    db: ['pittura e tinteggiatura'],
    guida: '/quanto-costa-imbiancare-casa', guidaNome: 'Quanto costa imbiancare casa',
    prezzo: '5–15 €/mq',
    prezzoDettaglio: 'Imbiancare costa da 5 a 15 €/mq di superficie dipinta. Una stanza singola sta fra 250 e 600 €, un appartamento intero fra 1.000 e 2.500 €.',
    tabella: TAB_LAZIO_IMBIANCHINO,
    quando: [
      'Tinteggiatura di casa dopo un trasloco o una ristrutturazione',
      'Muri con muffa, macchie di umidità o crepe da stuccare',
      'Rifacimento di facciate e parti comuni',
      'Finiture particolari: veneziano, spatolato, effetto decorativo'
    ],
    chiedere: [
      'Se il prezzo comprende protezione dei pavimenti e dei mobili',
      'Quante mani di pittura sono previste: due è lo standard, una sola si vede',
      'Se stuccatura e carteggiatura sono comprese o si pagano a parte',
      'La marca della pittura e la resa dichiarata al metro quadro'
    ],
    faq: [
      { d: 'Quanto costa imbiancare una stanza?', r: 'Una stanza di dimensioni normali sta fra 250 e 600 €, secondo l\'altezza dei soffitti e da quanta preparazione servono i muri. Muri già lisci e sani stanno al minimo, muri con crepe e macchie salgono.' },
      { d: 'Meglio imbiancare prima o dopo aver montato i mobili?', r: 'Prima, sempre. Imbiancare una casa piena costa di più perché va protetto e spostato tutto, e il risultato vicino ai battiscopa e agli angoli è quasi sempre peggiore.' },
      { d: 'Quanto tempo ci vuole per imbiancare un appartamento?', r: 'Un appartamento di 80–100 mq vuoto si fa in 3–5 giorni lavorativi comprese le mani di attesa. Con la casa arredata si allunga di un paio di giorni.' }
    ]
  },
  {
    slug: 'muratore', nome: 'Muratore', articolo: 'un ',
    db: ['edilizia / muratura', 'muratura e strutture'],
    guida: '/quanto-costa-un-muratore-al-giorno', guidaNome: 'Quanto costa un muratore al giorno',
    prezzo: '210–280 € al giorno',
    prezzoDettaglio: 'Una giornata di muratore costa fra 210 e 280 €, secondo la zona e se è titolare o operaio. È il prezzo della manodopera: materiali, smaltimento e noleggi si sommano.',
    quando: [
      'Tramezzi, aperture di vani, chiusura di porte e finestre',
      'Massetti, intonaci, ripristini',
      'Piccole opere strutturali e consolidamenti',
      'Assistenza muraria agli impianti — le tracce e i ripristini'
    ],
    chiedere: [
      'Se il prezzo è a giornata o a misura: sopra i pochi giorni conviene quasi sempre a misura',
      'Chi porta via le macerie e se lo smaltimento è compreso',
      'Se il ponteggio o il trabattello è nel prezzo',
      'Quante persone sono in squadra: «210 € al giorno» per due persone è un\'altra cosa'
    ],
    faq: [
      { d: 'Conviene pagare un muratore a giornata o a lavoro finito?', r: 'A giornata va bene per lavori piccoli o imprevedibili, dove non si sa quanto ci vorrà. Per un lavoro definito conviene il prezzo a misura o a corpo: sai la cifra prima di cominciare e non paghi i tempi morti.' },
      { d: 'Quanto costa abbattere un muro?', r: 'Dipende soprattutto da una cosa: se è portante o no. Un tramezzo si abbatte con poche centinaia di euro compresa la rimozione. Un muro portante richiede il tecnico, la pratica e la trave: si passa a diverse migliaia.' },
      { d: 'Il muratore fa anche gli impianti?', r: 'No, e diffida di chi dice di sì. Impianto elettrico e idraulico vanno fatti da chi può rilasciare la dichiarazione di conformità. Il muratore fa le tracce e i ripristini attorno.' }
    ]
  },
  {
    slug: 'piastrellista', nome: 'Piastrellista', articolo: 'un ',
    db: ['pavimenti e piastrelle'],
    guida: '/quanto-costa-posare-il-pavimento', guidaNome: 'Quanto costa posare il pavimento',
    prezzo: '35–110 €/mq',
    prezzoDettaglio: 'La posa costa fra 35 e 110 €/mq, materiale escluso. Il gres in formato normale sta in basso; formati grandi, posa diagonale e spina ungherese salgono verso l\'alto.',
    tabella: TAB_LAZIO_PIASTRELLISTA,
    quando: [
      'Nuovo pavimento in gres, ceramica, cotto o marmo',
      'Rivestimento di bagno e cucina',
      'Posa sopra il pavimento esistente, senza demolire',
      'Terrazzi e balconi, dove serve anche l\'impermeabilizzazione'
    ],
    chiedere: [
      'Se demolizione del vecchio pavimento e smaltimento sono compresi',
      'Se il massetto è compreso o si paga a parte — è la voce dimenticata più spesso',
      'Come si calcola lo sfrido: il 10% è normale, sulla posa diagonale sale',
      'Chi paga se una piastrella si rompe in posa'
    ],
    faq: [
      { d: 'Si può posare il gres sopra il vecchio pavimento?', r: 'Sì, se il vecchio è ben ancorato e le altezze delle porte lo permettono. Si risparmiano demolizione e smaltimento, che sono una fetta grossa del conto. Il pavimento sale di circa 1 cm.' },
      { d: 'Perché i formati grandi costano di più da posare?', r: 'Perché una lastra da 120x120 non la muove una persona sola, richiede il piano perfettamente in bolla e attrezzi specifici. La posa può costare quanto il materiale.' },
      { d: 'Quanto sfrido devo mettere in conto?', r: 'Il 10% sulla posa dritta, il 15% su quella diagonale o a spina. Compra tutto insieme e tieni qualche scatola da parte: lo stesso lotto a distanza di mesi non si trova più uguale.' }
    ]
  },
  {
    slug: 'cartongessista', nome: 'Cartongessista', articolo: 'un ',
    db: ['cartongesso'],
    guida: '/quanto-costa-parete-cartongesso', guidaNome: 'Quanto costa una parete in cartongesso',
    prezzo: '60–85 €/mq posata',
    prezzoDettaglio: 'Una parete divisoria in cartongesso costa 60–85 €/mq posata. Con isolamento acustico o termico si sale a 95–120 €/mq. Un controsoffitto parte da circa 50 €/mq.',
    quando: [
      'Dividere una stanza senza opere murarie',
      'Controsoffitti, per abbassare o per nascondere impianti',
      'Nicchie, librerie, velette per l\'illuminazione',
      'Contropareti isolanti contro freddo o rumore'
    ],
    chiedere: [
      'Che tipo di lastra: idrorepellente in bagno, ignifuga dove serve, standard altrove',
      'Se l\'isolante dentro la parete è compreso e con che spessore',
      'Se la stuccatura è finita a livello Q3 o Q4, cioè pronta da pitturare',
      'Se i rinforzi per appendere pensili e televisori sono previsti'
    ],
    faq: [
      { d: 'Il cartongesso regge i mobili appesi?', r: 'Sì, se il rinforzo è stato messo in fase di montaggio. Va detto prima: aggiungere un rinforzo a parete chiusa significa riaprirla. Dì al cartongessista dove andranno pensili e TV.' },
      { d: 'Il cartongesso isola dai rumori?', r: 'Da solo poco. Isola bene quando dentro c\'è lana minerale e le lastre sono doppie e sfalsate. Una parete fatta così ferma davvero le voci fra due stanze.' },
      { d: 'Si può usare il cartongesso in bagno?', r: 'Sì, con lastre idrorepellenti (quelle verdi) e impermeabilizzazione sotto le piastrelle nella zona doccia. Con la lastra standard, in bagno, il problema arriva.' }
    ]
  },
  {
    slug: 'serramentista', nome: 'Serramentista', articolo: 'un ',
    db: ['serramenti / infissi', 'tende da sole / zanzariere', 'vetraio'],
    guida: '/quanto-costa-cambiare-gli-infissi', guidaNome: 'Quanto costa cambiare gli infissi',
    prezzo: '250–600 €/mq',
    prezzoDettaglio: 'Gli infissi nuovi costano da 250 a 600 €/mq secondo il materiale: PVC in basso, alluminio a taglio termico in mezzo, legno e legno-alluminio in alto. Il prezzo è posato, vecchio infisso rimosso.',
    tabella: TAB_LAZIO_SERRAMENTISTA,
    quando: [
      'Finestre vecchie che disperdono calore o non chiudono bene',
      'Sostituzione per accedere alle detrazioni fiscali',
      'Porte blindate, persiane, tapparelle, zanzariere',
      'Isolamento acustico su strade rumorose'
    ],
    chiedere: [
      'Il valore Uw dell\'infisso finito, non solo del vetro: è quello che conta per le detrazioni',
      'Se si posa in sostituzione sul telaio vecchio o si smura tutto',
      'Chi fa il ripristino di intonaco e tinteggiatura attorno',
      'Se la pratica ENEA per la detrazione la fa il serramentista'
    ],
    faq: [
      { d: 'Meglio PVC, alluminio o legno?', r: 'Il PVC isola bene e costa meno, ma nei formati grandi e sui colori scuri ha limiti. L\'alluminio a taglio termico è il più stabile e il più caro. Il legno è il più bello e quello che richiede più manutenzione.' },
      { d: 'Posso montare i nuovi infissi senza rompere?', r: 'Sì, con la posa in sostituzione sul telaio esistente, se quello vecchio è sano e in squadra. Si perde qualche centimetro di luce, ma si evitano opere murarie e ripristini.' },
      { d: 'Le detrazioni sugli infissi valgono ancora?', r: 'Le regole cambiano ogni anno con la legge di bilancio, quindi va verificato al momento dell\'ordine. Quello che serve sempre: bonifico parlante, pratica ENEA entro i termini e i requisiti di trasmittanza rispettati.' }
    ]
  },
  {
    slug: 'termoidraulico', nome: 'Termoidraulico', articolo: 'un ',
    db: ['climatizzazione / caldaie'],
    guida: '/quanto-costa-sostituire-la-caldaia', guidaNome: 'Quanto costa sostituire la caldaia',
    prezzo: '1.800–2.500 € la caldaia installata',
    prezzoDettaglio: 'Una caldaia a condensazione costa 1.800–2.500 € installata. Una pompa di calore va da 5.000 a 9.000 €, un impianto ibrido da 7.000 a 10.000 €. Installare un condizionatore sta fra 800 e 1.500 €.',
    quando: [
      'Caldaia guasta o vecchia, con consumi alti',
      'Passaggio a pompa di calore o impianto ibrido',
      'Installazione di climatizzatori e split',
      'Manutenzione annuale e controllo fumi'
    ],
    chiedere: [
      'Se smontaggio e smaltimento della vecchia caldaia sono compresi',
      'Se sono comprese la messa a norma dello scarico fumi e la pratica in Comune',
      'Cosa copre la garanzia e per quanti anni',
      'Il costo della manutenzione annuale, che è ricorrente e va nel conto'
    ],
    faq: [
      { d: 'Conviene ancora una caldaia a gas?', r: 'Costa meno all\'acquisto, ma la caldaia a solo gas non gode più delle detrazioni ed è destinata a uscire di scena. Se la casa è isolata bene, la pompa di calore costa di più oggi e meno ogni mese.' },
      { d: 'Ogni quanto va fatta la manutenzione della caldaia?', r: 'La manutenzione va fatta secondo quanto dice il costruttore, di solito ogni anno. Il controllo dei fumi ha una sua scadenza separata, in genere ogni due o quattro anni secondo il tipo di apparecchio.' },
      { d: 'Quanto ci vuole per sostituire una caldaia?', r: 'Se la nuova va nella stessa posizione e gli attacchi combaciano, mezza giornata. Se cambia posizione, tipo di scarico o si passa a condensazione da un impianto vecchio, si va su una giornata piena o due.' }
    ]
  },
  {
    slug: 'installatore-fotovoltaico', nome: 'Installatore fotovoltaico', articolo: 'un ',
    db: ['fotovoltaico / pannelli solari'],
    guida: '/quanto-costa-impianto-fotovoltaico', guidaNome: 'Quanto costa un impianto fotovoltaico',
    prezzo: '1.500–2.500 €/kWp chiavi in mano',
    prezzoDettaglio: 'Un impianto costa 1.500–2.500 € per kWp chiavi in mano: un 3 kW sta fra 5.000 e 7.000 €, un 6 kW fra 8.500 e 13.000 €. La batteria di accumulo aggiunge 800–1.300 € per ogni kWh.',
    quando: [
      'Impianto fotovoltaico su tetto di casa o capannone',
      'Aggiunta di una batteria di accumulo a un impianto esistente',
      'Colonnina di ricarica per l\'auto elettrica',
      'Manutenzione, lavaggio pannelli, sostituzione inverter'
    ],
    chiedere: [
      'La produzione annua stimata in kWh e su quali dati è calcolata',
      'Se pratiche GSE, allaccio e comunicazioni sono comprese',
      'La garanzia sui pannelli, quella sull\'inverter e quella sulla posa: sono tre cose diverse',
      'Chi interviene se in futuro il tetto perde nel punto degli ancoraggi'
    ],
    faq: [
      { d: 'In quanti anni si ripaga il fotovoltaico?', r: 'Con un buon autoconsumo si sta in genere fra i 6 e i 9 anni. La variabile che conta di più non è il prezzo dei pannelli: è quanta energia consumi mentre l\'impianto produce, cioè di giorno.' },
      { d: 'Conviene la batteria di accumulo?', r: 'Conviene se sei fuori casa di giorno e consumi la sera. Se invece hai già un consumo diurno alto, i soldi della batteria rendono di più spesi in qualche pannello in più.' },
      { d: 'Serve un permesso per il fotovoltaico?', r: 'Per gli impianti sul tetto di casa, aderenti alla falda, in genere si rientra nell\'edilizia libera. Cambiano le cose nei centri storici e sui vincoli paesaggistici: lì va verificato prima di ordinare.' }
    ]
  },
  {
    slug: 'rifacimento-tetti', nome: 'Rifacimento tetti', articolo: 'il ',
    db: ['coperture e tetti', 'coperture / tetti'],
    guida: '/quanto-costa-rifare-il-tetto', guidaNome: 'Quanto costa rifare il tetto',
    prezzo: '80–350 €/mq',
    prezzoDettaglio: 'Rifare il tetto costa da 80 a 350 €/mq. La differenza sta in cosa si tocca: solo il manto di copertura in basso, tutto il pacchetto con isolamento e struttura in legno in alto.',
    quando: [
      'Infiltrazioni e tegole rotte o spostate',
      'Rifacimento del manto di copertura',
      'Coibentazione del tetto per ridurre i consumi',
      'Lattoneria: grondaie, pluviali, scossaline'
    ],
    chiedere: [
      'Se il ponteggio è compreso: su un tetto è una voce pesante, non un dettaglio',
      'Se c\'è amianto e chi lo smaltisce — richiede ditta autorizzata e costi a parte',
      'Che guaina o membrana traspirante viene messa sotto il manto',
      'La garanzia sulle infiltrazioni e quanti anni dura'
    ],
    faq: [
      { d: 'Ogni quanto va rifatto un tetto?', r: 'Un tetto in tegole ben fatto dura 40–50 anni. Prima di quello si fanno manutenzioni: tegole spostate, grondaie, piccoli ripristini. Se le infiltrazioni tornano in punti diversi, però, è il segnale che il rifacimento conviene più delle toppe.' },
      { d: 'Si può isolare il tetto senza rifarlo tutto?', r: 'Sì, isolando dall\'interno, sotto falda. Costa meno ma ruba altezza al sottotetto e non risolve i ponti termici come farebbe il cappotto sopra. Se il manto è comunque da rifare, conviene fare tutto insieme.' },
      { d: 'Cosa cambia se sul tetto c\'è l\'amianto?', r: 'Cambia parecchio: la rimozione va fatta da una ditta iscritta all\'albo gestori ambientali, con piano di lavoro presentato alla ASL. Non è un lavoro da fare in economia, e il costo dello smaltimento va sempre chiesto a parte.' }
    ]
  },
  /* ============================================================
     I PROFESSIONISTI — aggiunti il 12 set 2026
     Perche': su Google la gente cerca la PRATICA, non la categoria
     («CILA Roma», «accatastamento», «quanto costa un APE»). C'e' chi
     ha costruito un sito intero solo su «geometra + Roma».
     `ruolo: 'professionista'` cambia le parole (incarico/onorario) e
     manda la ricerca su cerca-professionisti invece che cerca-imprese.
     `tipo` e' il valore del filtro sul sito; `db` e' cio' che sta
     scritto nella colonna `mestiere` del database.
     ⚠️ I prezzi marcati DA CONFERMARE aspettano i numeri di Alessio.
     ============================================================ */
  {
    slug: 'geometra', nome: 'Geometra', articolo: 'un ', ruolo: 'professionista', tipo: 'geometra',
    db: ['geometra'],
    guida: '/come-leggere-un-preventivo-edile', guidaNome: 'Come leggere un preventivo edile',
    prezzo: '300–800 € a pratica',
    prezzoDettaglio: 'Una pratica edilizia semplice sta fra 300 e 800 €, secondo il tipo di pratica e il Comune. Accatastamenti, visure e rilievi si pagano a parte, e i diritti da versare al Catasto non sono compresi nell\'onorario.',
    quando: [
      'CILA e SCIA per una ristrutturazione',
      'Accatastamenti, variazioni catastali e visure',
      'Rilievi dello stato di fatto e computi metrici',
      'Verifica della conformità prima di comprare o vendere casa'
    ],
    chiedere: [
      'Se nell\'onorario sono compresi i diritti e i bolli da versare al Comune e al Catasto',
      'Quanto tempo serve per la pratica, e da quando partono i lavori',
      'Chi paga se la pratica va integrata perché mancava un documento',
      'Se il sopralluogo è compreso o si paga a parte'
    ],
    faq: [
      { d: 'Geometra o architetto: chi mi serve?', r: 'Per pratiche, catasto e ristrutturazioni senza opere strutturali il geometra basta e costa meno. L\'architetto serve quando c\'è un progetto da disegnare, un vincolo, o si cambia la distribuzione degli spazi.' },
      { d: 'Cosa cambia fra CILA e SCIA?', r: 'La CILA copre la manutenzione straordinaria senza toccare le strutture: si presenta e si parte. La SCIA serve quando si interviene su parti strutturali o si cambia la sagoma: costa di più e richiede più documenti.' },
      { d: 'La casa non è conforme al catasto: cosa succede?', r: 'Va sanata prima di vendere o di aprire un cantiere. Il geometra verifica lo scostamento e presenta la variazione. Scoprirlo dopo il compromesso è il modo più caro di accorgersene.' }
    ]
  },
  {
    slug: 'architetto', nome: 'Architetto', articolo: 'un ', ruolo: 'professionista', tipo: 'architetto',
    db: ['architetto'],
    guida: '/quanto-costa-ristrutturare-casa', guidaNome: 'Quanto costa ristrutturare casa',
    prezzo: '6–12% del valore dei lavori',
    tabella: TABELLA_ARCHITETTO,
    prezzoDettaglio: 'La parcella si calcola in percentuale sull\'importo dei lavori: più il progetto è piccolo, più la percentuale sale. Progetto, pratiche e direzione lavori sono tre voci diverse e vanno chieste separate.',
    quando: [
      'Ristrutturazione con cambio di distribuzione degli spazi',
      'Progetto d\'interni, arredo su misura, scelta dei materiali',
      'Immobili sotto vincolo o in centro storico',
      'Pratiche in Comune quando serve un progetto disegnato'
    ],
    chiedere: [
      'Cosa comprende esattamente la parcella: progetto, pratiche, direzione lavori o tutto',
      'Se le tavole di progetto restano tue e puoi usarle con un\'altra impresa',
      'Quante revisioni del progetto sono comprese prima che si paghino a parte',
      'Se segue anche il cantiere o solo il disegno'
    ],
    faq: [
      { d: 'Serve davvero l\'architetto per ristrutturare?', r: 'Per rifare un bagno o imbiancare, no. Serve quando si spostano muri, si cambia la pianta, c\'è un vincolo, o quando il risultato estetico conta quanto quello tecnico.' },
      { d: 'Quanto incide la parcella sul costo totale?', r: 'Su una ristrutturazione media la progettazione pesa attorno al 10%. Su lavori piccoli la percentuale sale, perché il lavoro del progettista non si dimezza col dimezzarsi del cantiere.' },
      { d: 'Posso far fare il progetto a uno e i lavori a un altro?', r: 'Sì, ed è la situazione normale. Chiedi però per iscritto che le tavole siano tue: senza quella riga, cambiare impresa a metà strada diventa complicato.' }
    ]
  },
  {
    slug: 'ingegnere-strutturale', nome: 'Ingegnere strutturale', articolo: 'un ', ruolo: 'professionista', tipo: 'ingegnere_strutturale',
    db: ['ingegnere_strutturale', 'ingegnere strutturale'],
    guida: '/quanto-costa-abbattere-un-muro', guidaNome: 'Quanto costa abbattere un muro',
    prezzo: 'da 600 € a pratica',
    prezzoDettaglio: 'Una verifica semplice parte da circa 600 €. Una pratica per aprire un muro portante, con calcoli e deposito, sta di solito fra 1.000 e 2.500 €. I progetti complessi — solai da rinforzare, consolidamenti, sopraelevazioni — arrivano a 7.500 € e oltre. Il deposito in Genio Civile e i diritti non sono compresi nell\'onorario.',
    tabella: TAB_STRUTTURE,
    fonte: 'Fasce rilevate a settembre 2026 sui preventivi pubblicati dai portali di settore per la progettazione strutturale (600–7.500 €).',
    quando: [
      'Abbattimento di un muro portante e inserimento della trave',
      'Ampliamenti, soppalchi, nuove aperture nei muri portanti',
      'Verifiche sismiche e interventi di consolidamento',
      'Sopraelevazioni e cambi di destinazione con aumento dei carichi'
    ],
    chiedere: [
      'Se il deposito della pratica e i diritti sono compresi o si pagano a parte',
      'Se servono saggi o prove sui materiali, e quanto costano',
      'Chi firma il collaudo a fine lavori',
      'Quanto tempo serve per l\'autorizzazione prima che il cantiere possa partire'
    ],
    faq: [
      { d: 'Quando serve per forza l\'ingegnere strutturale?', r: 'Ogni volta che si tocca un elemento portante: muri, solai, travi, pilastri. Non è una scelta ma un obbligo, e senza la pratica depositata l\'impresa seria non comincia.' },
      { d: 'Come faccio a sapere se un muro è portante?', r: 'Non si capisce a occhio né bussando. Serve il tecnico, che guarda i disegni depositati e fa le verifiche. Buttare giù un muro portante per sbaglio è il danno più caro che si possa fare in casa.' },
      { d: 'Quanto tempo serve per la pratica sismica?', r: 'Dipende dal Comune e dalla zona sismica: da poche settimane a qualche mese. Vale la pena farla partire prima di fissare l\'inizio del cantiere.' }
    ]
  },
  {
    slug: 'certificato-energetico', nome: 'Certificato energetico (APE)', articolo: 'un ', ruolo: 'professionista', tipo: 'consulente_energetico',
    db: ['consulente_energetico', 'certificatore energetico', 'termotecnico'],
    guida: '/quanto-costa-cappotto-termico', guidaNome: 'Quanto costa il cappotto termico',
    prezzo: '130–300 €',
    prezzoDettaglio: 'Un APE per un appartamento costa fra 130 e 300 €, secondo la metratura e la città. Il sopralluogo è quasi sempre compreso: diffida di chi lo fa senza venire a vedere casa.',
    quando: [
      'Vendita o affitto di un immobile: senza APE il rogito non si fa',
      'Fine lavori dopo una ristrutturazione importante',
      'Accesso ai bonus e alle detrazioni energetiche',
      'Capire quanto rendono davvero cappotto, infissi o pompa di calore'
    ],
    chiedere: [
      'Se il sopralluogo è compreso — un APE fatto solo sulle carte è a rischio di nullità',
      'In quanti giorni viene consegnato e registrato in Regione',
      'Se la registrazione e i diritti regionali sono compresi',
      'Se il tecnico è abilitato e iscritto all\'elenco regionale dei certificatori'
    ],
    faq: [
      { d: 'Quanto dura l\'APE?', r: 'Dieci anni, ma decade prima se fai lavori che cambiano le prestazioni dell\'edificio: cappotto, infissi nuovi, caldaia sostituita.' },
      { d: 'Un APE da 50 € conviene?', r: 'Quasi sempre è fatto senza sopralluogo, e un APE senza sopralluogo può essere annullato con sanzione. Il risparmio di oggi diventa il problema del rogito.' },
      { d: 'Chi lo paga, chi vende o chi compra?', r: 'Per legge lo paga chi vende o chi affitta: è un documento che deve esserci prima di mettere l\'immobile sul mercato, non dopo.' }
    ]
  },
  {
    slug: 'direttore-lavori', nome: 'Direttore dei lavori', articolo: 'un ', ruolo: 'professionista', tipo: 'direttore_lavori',
    db: ['direttore_lavori', 'direttore dei lavori'],
    guida: '/come-leggere-un-preventivo-edile', guidaNome: 'Come leggere un preventivo edile',
    prezzo: '2–5% dell\'importo dei lavori',
    tabella: TABELLA_DIRETTORE_LAVORI,
    prezzoDettaglio: 'La direzione lavori si paga in percentuale sull\'importo del cantiere. È la voce che molti tagliano per risparmiare, ed è spesso quella che avrebbe fatto risparmiare di più.',
    quando: [
      'Ristrutturazioni importanti, dove le imprese in cantiere sono più di una',
      'Lavori con pratiche edilizie o con detrazioni fiscali da rendicontare',
      'Quando non puoi seguire il cantiere di persona',
      'Ogni volta che servono stati di avanzamento prima di pagare'
    ],
    chiedere: [
      'Quante visite in cantiere sono comprese, e ogni quanto',
      'Se firma anche gli stati di avanzamento che autorizzano i pagamenti',
      'Se è la stessa persona che ha fatto il progetto o è indipendente dall\'impresa',
      'Cosa succede se trova un lavoro fatto male: chi paga il rifacimento'
    ],
    faq: [
      { d: 'È obbligatorio il direttore dei lavori?', r: 'Lo è per legge quando c\'è una pratica edilizia con opere strutturali. Fuori da quei casi non è obbligatorio, ma è chi controlla che il lavoro pagato sia il lavoro fatto.' },
      { d: 'Può essere l\'impresa a nominarlo?', r: 'Meglio di no. Il direttore dei lavori tutela chi paga: se lo sceglie l\'impresa, controlla sé stessa. Nominalo tu, anche quando te lo propone lei.' },
      { d: 'Serve anche per lavori piccoli?', r: 'Per un bagno no. Da una ristrutturazione completa in su, la percentuale che costa si ripaga al primo errore che evita o al primo pagamento che blocca.' }
    ]
  },
  {
    slug: 'interior-designer', nome: 'Interior designer', articolo: 'un ', ruolo: 'professionista', tipo: 'interior_designer',
    db: ['interior_designer', 'interior designer', 'arredatore'],
    guida: '/quanto-costa-rifare-la-cucina', guidaNome: 'Quanto costa rifare la cucina',
    prezzo: '375–1.450 € a progetto',
    prezzoDettaglio: 'Una consulenza breve, con un paio di incontri e le indicazioni su colori e materiali, parte da circa 200 €. Un progetto completo di casa arriva a 5.000 €. È il lavoro di progettazione: mobili e posa si pagano a parte.',
    fonte: 'Fasce rilevate a settembre 2026 sui preventivi pubblicati dai portali di settore per l\'interior design (200–5.000 €).',
    quando: [
      'Casa nuova o appena comprata da arredare da zero',
      'Ristrutturazione dove conta come viene, non solo che funzioni',
      'Cucine e bagni su misura, dove ogni centimetro va deciso prima',
      'Scelta di colori, luci, materiali e arredi coordinati'
    ],
    chiedere: [
      'Cosa consegna: disegni, render, elenco dei materiali, computo degli arredi',
      'Quante revisioni sono comprese nel prezzo',
      'Se prende provvigioni dai fornitori che consiglia — chiedilo, e chiedilo per iscritto',
      'Se segue anche la posa e il coordinamento dei fornitori'
    ],
    faq: [
      { d: 'Che differenza c\'è con l\'architetto?', r: 'L\'architetto è abilitato e può firmare pratiche e progetti strutturali. L\'interior designer lavora su spazi, arredi e finiture: se servono pratiche in Comune, serve comunque un tecnico abilitato.' },
      { d: 'Conviene per una casa piccola?', r: 'Spesso proprio lì conviene di più: su pochi metri quadri un errore di distribuzione si paga tutti i giorni, e non si corregge senza rifare.' },
      { d: 'Prende provvigioni dai negozi?', r: 'Alcuni sì. Non è di per sé un male, ma va detto prima: sapere come guadagna chi ti consiglia è il modo più semplice di capire quanto è libero il consiglio.' }
    ]
  }
];

/* ============================================================
   LE CITTA' DEL PRIMO GIRO
   Si parte da cinque: quattro grandi piu' Rieti, che e' casa.
   Per allargare basta aggiungere righe qui e rilanciare lo script:
   le pagine nuove nascono e i link fra le citta' si allargano da soli.
   ⚠️ Ogni citta' qui dentro deve avere la sua pagina imprese-<slug>.html
   gia' in cartella, se no il link in fondo alla pagina porta nel vuoto
   e il controllo prima di pubblicare si ferma.
   ============================================================ */
const CITTA = [
  /* ⚠️ 12 set 2026 — TERZO GIRO: da 20 a TUTTE E 106 LE CITTA'.
     Perche': su 102 iscritti veri, 53 stavano in una citta' senza pagine
     e nella mail ricevevano solo il link della vetrina. Ora ogni impresa
     italiana, ovunque stia, ha la sua pagina mestiere+citta'.
     Ogni riga qui sotto ha la sua imprese-<slug>.html in cartella e il suo
     paragrafo «Il settore edile a ...» diverso da tutti gli altri:
     controllati tutti e 106 uno per uno prima di scrivere questo elenco.
     ⚠️ Se si aggiunge una citta' qui, va aggiunta anche in
     netlify/functions/invia-annuncio.js e js/condividi-vetrina.js. */
  { slug: 'roma', nome: 'Roma', regione: 'Lazio' },
  { slug: 'milano', nome: 'Milano', regione: 'Lombardia' },
  { slug: 'torino', nome: 'Torino', regione: 'Piemonte' },
  { slug: 'napoli', nome: 'Napoli', regione: 'Campania' },
  { slug: 'rieti', nome: 'Rieti', regione: 'Lazio' },
  { slug: 'palermo', nome: 'Palermo', regione: 'Sicilia' },
  { slug: 'genova', nome: 'Genova', regione: 'Liguria' },
  { slug: 'bologna', nome: 'Bologna', regione: 'Emilia-Romagna' },
  { slug: 'firenze', nome: 'Firenze', regione: 'Toscana' },
  { slug: 'bari', nome: 'Bari', regione: 'Puglia' },
  { slug: 'catania', nome: 'Catania', regione: 'Sicilia' },
  { slug: 'verona', nome: 'Verona', regione: 'Veneto' },
  { slug: 'venezia', nome: 'Venezia', regione: 'Veneto' },
  { slug: 'messina', nome: 'Messina', regione: 'Sicilia' },
  { slug: 'padova', nome: 'Padova', regione: 'Veneto' },
  { slug: 'trieste', nome: 'Trieste', regione: 'Friuli-Venezia Giulia' },
  { slug: 'brescia', nome: 'Brescia', regione: 'Lombardia' },
  { slug: 'parma', nome: 'Parma', regione: 'Emilia-Romagna' },
  { slug: 'modena', nome: 'Modena', regione: 'Emilia-Romagna' },
  { slug: 'reggio-emilia', nome: 'Reggio Emilia', regione: 'Emilia-Romagna' },

  /* le altre 86, in ordine alfabetico */
  { slug: 'agrigento', nome: 'Agrigento', regione: 'Sicilia' },
  { slug: 'alessandria', nome: 'Alessandria', regione: 'Piemonte' },
  { slug: 'ancona', nome: 'Ancona', regione: 'Marche' },
  { slug: 'aosta', nome: 'Aosta', regione: 'Valle d\'Aosta' },
  { slug: 'arezzo', nome: 'Arezzo', regione: 'Toscana' },
  { slug: 'ascoli-piceno', nome: 'Ascoli Piceno', regione: 'Marche' },
  { slug: 'asti', nome: 'Asti', regione: 'Piemonte' },
  { slug: 'avellino', nome: 'Avellino', regione: 'Campania' },
  { slug: 'barletta', nome: 'Barletta', regione: 'Puglia' },
  { slug: 'belluno', nome: 'Belluno', regione: 'Veneto' },
  { slug: 'benevento', nome: 'Benevento', regione: 'Campania' },
  { slug: 'bergamo', nome: 'Bergamo', regione: 'Lombardia' },
  { slug: 'biella', nome: 'Biella', regione: 'Piemonte' },
  { slug: 'bolzano', nome: 'Bolzano', regione: 'Trentino-Alto Adige' },
  { slug: 'brindisi', nome: 'Brindisi', regione: 'Puglia' },
  { slug: 'cagliari', nome: 'Cagliari', regione: 'Sardegna' },
  { slug: 'caltanissetta', nome: 'Caltanissetta', regione: 'Sicilia' },
  { slug: 'campobasso', nome: 'Campobasso', regione: 'Molise' },
  { slug: 'caserta', nome: 'Caserta', regione: 'Campania' },
  { slug: 'catanzaro', nome: 'Catanzaro', regione: 'Calabria' },
  { slug: 'chieti', nome: 'Chieti', regione: 'Abruzzo' },
  { slug: 'como', nome: 'Como', regione: 'Lombardia' },
  { slug: 'cosenza', nome: 'Cosenza', regione: 'Calabria' },
  { slug: 'cremona', nome: 'Cremona', regione: 'Lombardia' },
  { slug: 'crotone', nome: 'Crotone', regione: 'Calabria' },
  { slug: 'cuneo', nome: 'Cuneo', regione: 'Piemonte' },
  { slug: 'enna', nome: 'Enna', regione: 'Sicilia' },
  { slug: 'fermo', nome: 'Fermo', regione: 'Marche' },
  { slug: 'ferrara', nome: 'Ferrara', regione: 'Emilia-Romagna' },
  { slug: 'foggia', nome: 'Foggia', regione: 'Puglia' },
  { slug: 'forlì', nome: 'Forlì', regione: 'Emilia-Romagna' },
  { slug: 'frosinone', nome: 'Frosinone', regione: 'Lazio' },
  { slug: 'gorizia', nome: 'Gorizia', regione: 'Friuli-Venezia Giulia' },
  { slug: 'grosseto', nome: 'Grosseto', regione: 'Toscana' },
  { slug: 'imperia', nome: 'Imperia', regione: 'Liguria' },
  { slug: 'isernia', nome: 'Isernia', regione: 'Molise' },
  { slug: 'l-aquila', nome: 'L\'Aquila', regione: 'Abruzzo' },
  { slug: 'la-spezia', nome: 'La Spezia', regione: 'Liguria' },
  { slug: 'latina', nome: 'Latina', regione: 'Lazio' },
  { slug: 'lecce', nome: 'Lecce', regione: 'Puglia' },
  { slug: 'lecco', nome: 'Lecco', regione: 'Lombardia' },
  { slug: 'livorno', nome: 'Livorno', regione: 'Toscana' },
  { slug: 'lodi', nome: 'Lodi', regione: 'Lombardia' },
  { slug: 'lucca', nome: 'Lucca', regione: 'Toscana' },
  { slug: 'macerata', nome: 'Macerata', regione: 'Marche' },
  { slug: 'mantova', nome: 'Mantova', regione: 'Lombardia' },
  { slug: 'massa', nome: 'Massa', regione: 'Toscana' },
  { slug: 'matera', nome: 'Matera', regione: 'Basilicata' },
  { slug: 'monza', nome: 'Monza', regione: 'Lombardia' },
  { slug: 'novara', nome: 'Novara', regione: 'Piemonte' },
  { slug: 'nuoro', nome: 'Nuoro', regione: 'Sardegna' },
  { slug: 'oristano', nome: 'Oristano', regione: 'Sardegna' },
  { slug: 'pavia', nome: 'Pavia', regione: 'Lombardia' },
  { slug: 'perugia', nome: 'Perugia', regione: 'Umbria' },
  { slug: 'pesaro', nome: 'Pesaro', regione: 'Marche' },
  { slug: 'pescara', nome: 'Pescara', regione: 'Abruzzo' },
  { slug: 'piacenza', nome: 'Piacenza', regione: 'Emilia-Romagna' },
  { slug: 'pisa', nome: 'Pisa', regione: 'Toscana' },
  { slug: 'pistoia', nome: 'Pistoia', regione: 'Toscana' },
  { slug: 'pordenone', nome: 'Pordenone', regione: 'Friuli-Venezia Giulia' },
  { slug: 'potenza', nome: 'Potenza', regione: 'Basilicata' },
  { slug: 'prato', nome: 'Prato', regione: 'Toscana' },
  { slug: 'ragusa', nome: 'Ragusa', regione: 'Sicilia' },
  { slug: 'ravenna', nome: 'Ravenna', regione: 'Emilia-Romagna' },
  { slug: 'reggio-calabria', nome: 'Reggio Calabria', regione: 'Calabria' },
  { slug: 'rimini', nome: 'Rimini', regione: 'Emilia-Romagna' },
  { slug: 'rovigo', nome: 'Rovigo', regione: 'Veneto' },
  { slug: 'salerno', nome: 'Salerno', regione: 'Campania' },
  { slug: 'sassari', nome: 'Sassari', regione: 'Sardegna' },
  { slug: 'savona', nome: 'Savona', regione: 'Liguria' },
  { slug: 'siena', nome: 'Siena', regione: 'Toscana' },
  { slug: 'siracusa', nome: 'Siracusa', regione: 'Sicilia' },
  { slug: 'sondrio', nome: 'Sondrio', regione: 'Lombardia' },
  { slug: 'taranto', nome: 'Taranto', regione: 'Puglia' },
  { slug: 'teramo', nome: 'Teramo', regione: 'Abruzzo' },
  { slug: 'terni', nome: 'Terni', regione: 'Umbria' },
  { slug: 'trapani', nome: 'Trapani', regione: 'Sicilia' },
  { slug: 'trento', nome: 'Trento', regione: 'Trentino-Alto Adige' },
  { slug: 'treviso', nome: 'Treviso', regione: 'Veneto' },
  { slug: 'udine', nome: 'Udine', regione: 'Friuli-Venezia Giulia' },
  { slug: 'varese', nome: 'Varese', regione: 'Lombardia' },
  { slug: 'verbania', nome: 'Verbania', regione: 'Piemonte' },
  { slug: 'vercelli', nome: 'Vercelli', regione: 'Piemonte' },
  { slug: 'vibo-valentia', nome: 'Vibo Valentia', regione: 'Calabria' },
  { slug: 'vicenza', nome: 'Vicenza', regione: 'Veneto' },
  { slug: 'viterbo', nome: 'Viterbo', regione: 'Lazio' }
];

/* ============================================================
   AIUTI
   ============================================================ */
function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function nomeFile(m, c) { return `${m.slug}-${c.slug}.html`; }
function urlPagina(m, c) { return `${BASE}/${m.slug}-${c.slug}`; }

/* ============================================================
   IL PEZZO SCRITTO SU MISURA PER OGNI CITTA'
   12 set 2026. Le pagine mestiere avevano lo stesso identico testo
   in ogni citta': cambiava solo il nome. Con 5 citta' passa, con 20
   o con 106 diventa un muro di pagine gemelle e Google le scarta.
   La cura era gia' in casa: dentro ogni imprese-<slug>.html c'e' il
   riquadro id="settore-locale", un paragrafo diverso per ognuna delle
   106 citta'. Da qui lo leggiamo e lo portiamo dentro la pagina mestiere.
   Se il riquadro non c'e' (citta' nuova, file ancora da generare) la
   funzione torna stringa vuota e la pagina esce come prima: niente si
   rompe, si perde solo quel pezzo.
   ============================================================ */
const cacheLocale = {};
function paragrafoLocale(c) {
  if (cacheLocale[c.slug] !== undefined) return cacheLocale[c.slug];
  let testo = '';
  try {
    const f = path.join(OUT, `imprese-${c.slug}.html`);
    if (fs.existsSync(f)) {
      const html = fs.readFileSync(f, 'utf8');
      const blocco = html.match(/id="settore-locale"[\s\S]*?<\/div>/);
      if (blocco) {
        const paragrafi = blocco[0].match(/<p>[\s\S]*?<\/p>/g) || [];
        testo = paragrafi.join('\n  ');
      }
    }
  } catch (e) { testo = ''; }
  cacheLocale[c.slug] = testo;
  return testo;
}

function sezioneLocale(m, c) {
  const testo = paragrafoLocale(c);
  if (!testo) return '';
  return `
  <h2>Il settore edile a ${esc(c.nome)}</h2>
  ${testo}
`;
}

/* Le imprese di quella citta', filtrate poi per mestiere qui in JS:
   il mestiere sta sia nella colonna `mestiere` sia dentro l'array
   `mestieri`, e filtrarlo su due campi dal lato server e' piu'
   fragile che filtrarlo qui. Stesso filtro citta'/provincia di
   genera-imprese-citta.js (29 ago: "Enna" non deve prendere "Ravenna"). */
/* ⚠️ 30 ago 2026 — LA RETE DI SCORTA.
   Dal PC di Alessio la shell non arriva su internet, quindi la
   chiamata a Supabase fallisce con «fetch failed». Per non restare
   bloccati, se la rete non c'e' lo script legge dati-imprese.json,
   una fotografia delle imprese salvata in cartella.
   Quando la rete c'e' (dal browser, da Netlify, da un'altra macchina)
   vince sempre il dato fresco: il file e' solo la scorta.
   Per rifare la fotografia: rilancia lo script da dove la rete c'e',
   oppure fatti riscrivere il file. La data dentro dice quanto e' vecchio. */

/* --- dove mandare chi vuole iscriversi, secondo il tipo di voce --- */
const IMPRESE = ['impresa-edile', 'rifacimento-tetti'];
function regUrl(m) {
  if (m.ruolo === 'professionista') return '/registrazione-professionista.html';
  if (IMPRESE.includes(m.slug)) return '/registrazione-impresa.html';
  return '/registrazione-artigiano.html';
}
/* ⛔ 24 set 2026 — LE 1.802 PAGINE PORTANO AL GESTIONALE.
   Chi legge «Muratore a Roma» e' anche un muratore che cerca lavoro: in
   fondo, dove gli si chiede di iscriversi, adesso c'e' anche il link al
   gestionale del SUO mestiere, con le parole che la gente cerca su Google
   («gestionale per muratori»). Cosi' ogni pagina gestionale-<mestiere>
   riceve 106 link dal sito invece di zero.
   ⚠️ Le pagine di arrivo sono quelle di genera-pagine-gestionale.js:
      se una cambia nome, va cambiata anche qui. */
const GESTIONALE = {
  'impresa-edile':             ['/software-gestionale-imprese-edili', 'gestionale per imprese edili'],
  'idraulico':                 ['/gestionale-idraulici', 'gestionale per idraulici'],
  'elettricista':              ['/gestionale-elettricisti', 'gestionale per elettricisti'],
  'imbianchino':               ['/gestionale-imbianchini', 'gestionale per imbianchini'],
  'muratore':                  ['/gestionale-muratori', 'gestionale per muratori'],
  'piastrellista':             ['/gestionale-piastrellisti', 'gestionale per piastrellisti'],
  'cartongessista':            ['/gestionale-cartongessisti', 'gestionale per cartongessisti'],
  'serramentista':             ['/gestionale-serramentisti', 'gestionale per serramentisti'],
  'termoidraulico':            ['/gestionale-termoidraulici', 'gestionale per termoidraulici'],
  'installatore-fotovoltaico': ['/gestionale-installatori-fotovoltaico', 'gestionale per installatori fotovoltaico'],
  'rifacimento-tetti':         ['/gestionale-rifacimento-tetti', 'gestionale per chi rifà tetti'],
  'geometra':                  ['/gestionale-geometri', 'gestionale per geometri'],
  'architetto':                ['/gestionale-architetti', 'gestionale per architetti'],
  'ingegnere-strutturale':     ['/gestionale-ingegneri-strutturali', 'gestionale per ingegneri strutturali'],
  'certificato-energetico':    ['/gestionale-certificatori-energetici', 'gestionale per certificatori energetici'],
  'direttore-lavori':          ['/gestionale-direttori-lavori', 'gestionale per direttori dei lavori'],
  'interior-designer':         ['/gestionale-interior-designer', 'gestionale per interior designer']
};
function bloccoGestionale(m) {
  const g = GESTIONALE[m.slug];
  if (!g) return '';
  const cosa = m.ruolo === 'professionista'
    ? 'incarichi, scadenze delle pratiche, parcelle e fatture'
    : 'preventivi, lavori, ore, spese e fatture';
  return `
    <div class="gest-link" style="margin:24px auto 0;max-width:560px;padding-top:18px;border-top:1px solid rgba(255,255,255,.35);font-size:0.98rem;line-height:1.6;color:rgba(255,255,255,.92);">
      <b style="color:#fff;">I clienti li hai già?</b> ${cosa.charAt(0).toUpperCase() + cosa.slice(1)}: tutto nel <a href="${g[0]}" style="color:#fff;font-weight:800;text-decoration:underline;text-underline-offset:3px;">${g[1]}</a>.
    </div>`;
}
function regTesto(m) {
  if (m.ruolo === 'professionista') return 'Sono un professionista &mdash; iscrivimi gratis';
  if (IMPRESE.includes(m.slug)) return 'Ho un&rsquo;impresa &mdash; iscrivimi gratis';
  return 'Sono ' + m.articolo + m.nome.toLowerCase() + ' &mdash; iscrivimi gratis';
}
function regNav(m) {
  // corto apposta: su telefono le parole lunghe uscivano dallo schermo
  return 'Registrati';
}

const FILE_SCORTA = path.join(OUT, 'dati-imprese.json');
let scorta = null;
let usataScorta = false;

function caricaScorta() {
  if (scorta) return scorta;
  if (!fs.existsSync(FILE_SCORTA)) return null;
  try {
    scorta = JSON.parse(fs.readFileSync(FILE_SCORTA, 'utf8'));
    return scorta;
  } catch (e) {
    console.error(`✗ dati-imprese.json illeggibile: ${e.message}`);
    return null;
  }
}

async function impreseCitta(citta) {
  const filtro = `or=(citta.ilike."${citta}",provincia.ilike."${citta}*")`;
  const url = `${SUPABASE_URL}/rest/v1/imprese_pubbliche?select=id,user_id,nome,mestiere,mestieri,tipo,citta,regione,valutazione_media,piano,profilo_completo,descrizione,anni_esperienza,sopralluogo_gratuito,aperto_sabato,risponde_24h&${encodeURI(filtro)}&limit=200`;
  /* ⚠️ 12 set 2026 — LO SCRIPT NON DEVE PIU' POTERSI PIANTARE.
     Senza scadenza, se la rete non risponde (non rifiuta: proprio non
     risponde) `fetch` aspetta per sempre e lo script resta fermo su una
     citta' senza dire niente. E' successo davvero, sul PC di Alessio,
     dopo la prima citta'. Con la scadenza qui sotto, dopo SCADENZA_MS
     la chiamata muore da sola, si cade su dati-imprese.json e si va
     avanti: peggio che va, le pagine escono con la scorta. */
  try {
    const res = await fetch(url, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
      signal: AbortSignal.timeout(SCADENZA_MS)
    });
    if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
    return await res.json();
  } catch (e) {
    const s = caricaScorta();
    if (!s || !s.citta || !(citta in s.citta)) throw e;
    usataScorta = true;
    return s.citta[citta];
  }
}


/* ============================================================
   LE PAROLE GIUSTE PER CHI LEGGE
   12 set 2026. Un artigiano fa un PREVENTIVO, un tecnico accetta
   un INCARICO e chiede un ONORARIO. Sul sito i professionisti
   hanno gia' la loro terminologia: qui la rispettiamo, se no la
   pagina suona sbagliata a chi quel mondo lo conosce.
   Una voce senza `ruolo` resta un artigiano, come prima.
   ============================================================ */
function parole(m) {
  if (m.ruolo === 'professionista') {
    return {
      preventivo: 'incarico',
      ilPreventivo: "L'incarico",
      unPreventivo: 'un incarico',
      preventivi: 'incarichi',
      chiediUn: 'Chiedi un preventivo di onorario',
      cercaUrl: (c) => `/cerca-professionisti.html?citta=${encodeURIComponent(c.nome)}${m.tipo ? '&tipo=' + m.tipo : ''}`,
      cercaTutti: (c) => `Vedi tutti i professionisti a ${esc(c.nome)}`,
      sonoQui: 'Questi professionisti della zona di',
      siOccupano: 'si occupano di questo tipo di incarichi. Visita i profili per vedere le referenze e chiedere un preventivo di onorario.',
      apriProfilo: 'Apri il profilo per referenze e preventivo di onorario.',
      gratuiti: 'Primo contatto gratuito.'
    };
  }
  return {
    preventivo: 'preventivo',
    ilPreventivo: 'Il preventivo',
    unPreventivo: 'un preventivo',
    preventivi: 'preventivi',
    chiediUn: 'Chiedi un preventivo',
    cercaUrl: (c) => `/cerca-imprese?citta=${encodeURIComponent(c.nome)}`,
    cercaTutti: (c) => `Vedi tutte le imprese a ${esc(c.nome)}`,
    sonoQui: 'Queste attività della zona di',
    siOccupano: 'si occupano di questo tipo di lavori. Visita i profili per vedere foto dei lavori, recensioni e chiedere un preventivo gratuito.',
    apriProfilo: 'Apri il profilo per foto, recensioni e preventivo gratuito.',
    gratuiti: 'Preventivi gratuiti.'
  };
}

function combacia(impresa, mestiere) {
  const voci = []
    .concat(Array.isArray(impresa.mestieri) ? impresa.mestieri : [])
    .concat(impresa.mestiere ? [impresa.mestiere] : [])
    .map(v => String(v).toLowerCase().trim());
  return mestiere.db.some(d => voci.includes(d));
}

/* ============================================================
   ⛔ 25 set 2026 — CHI FA ANCHE QUESTO LAVORO.
   Il 25 set su →1.802← pagine →1.689← dicevano «non c'e' ancora
   nessuno». Anche muratore-roma, mentre a Roma c'erano 5 imprese di
   ristrutturazione iscritte: chi fa ristrutturazioni fa anche muratura,
   ma combacia() cercava solo chi aveva scritto «muratura».
   Per Google una pagina vuota ripetuta 1.689 volte e' una fotocopia
   senza valore: non la indicizza. Una pagina con imprese vere si'.
   Qui sotto: per ogni mestiere, quali ALTRE voci del database fanno
   anche quel lavoro. Solo accoppiamenti veri di cantiere: un'impresa
   di ristrutturazione fa tramezzi, massetti, piastrelle, cartongesso
   e tinteggiature. NON fa l'impianto elettrico o idraulico (serve la
   dichiarazione di conformita'), quindi quelli restano esclusi.
   Nella pagina prima vengono gli specialisti, poi questi.
   ============================================================ */
const GENERALISTI = ['ristrutturazione', 'ristrutturazione completa', 'costruzione nuova', 'edilizia / muratura', 'muratura e strutture'];
const FANNO_ANCHE = {
  'muratore': GENERALISTI,
  'impresa-edile': GENERALISTI,
  'piastrellista': GENERALISTI,
  'cartongessista': GENERALISTI,
  'imbianchino': GENERALISTI,
  'termoidraulico': ['idraulica'],
  'idraulico': ['climatizzazione / caldaie']
};
function vociDi(impresa) {
  return []
    .concat(Array.isArray(impresa.mestieri) ? impresa.mestieri : [])
    .concat(impresa.mestiere ? [impresa.mestiere] : [])
    .map(v => String(v).toLowerCase().trim());
}
function faAnche(impresa, mestiere) {
  const lista = FANNO_ANCHE[mestiere.slug];
  if (!lista || combacia(impresa, mestiere)) return false;
  const voci = vociDi(impresa);
  if (lista.some(d => voci.includes(d))) return true;
  // Un'«impresa» iscritta con «Altro» e' comunque un'impresa edile.
  return lista === GENERALISTI && impresa.tipo === 'impresa';
}
/* L'etichetta sotto il nome: per chi «fa anche» si mostra la voce che
   lo porta qui (es. «Ristrutturazione completa»), non il mestiere
   principale («Pittura»): se no sotto «Muratore a Roma» comparirebbe
   un imbianchino e il cliente non capirebbe perche'. */
function etichettaPer(impresa, mestiere) {
  const lista = FANNO_ANCHE[mestiere.slug] || [];
  const tutte = []
    .concat(Array.isArray(impresa.mestieri) ? impresa.mestieri : [])
    .concat(impresa.mestiere ? [impresa.mestiere] : []);
  const giusta = tutte.find(v => lista.includes(String(v).toLowerCase().trim()));
  return giusta || impresa.mestiere || impresa.tipo || 'Edilizia';
}

/* Le imprese della stessa REGIONE, per la riga «Vicino a <citta>».
   Una chiamata per regione, tenuta in memoria. Se la rete non c'e'
   la riga semplicemente non esce: la pagina funziona lo stesso. */
const cacheRegioni = {};
async function impreseRegione(regione) {
  if (regione in cacheRegioni) return cacheRegioni[regione];
  const url = `${SUPABASE_URL}/rest/v1/imprese_pubbliche?select=id,nome,mestiere,mestieri,tipo,citta,regione,piano&regione=eq.${encodeURIComponent(regione)}&limit=500`;
  try {
    const res = await fetch(url, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
      signal: AbortSignal.timeout(SCADENZA_MS)
    });
    if (!res.ok) throw new Error(String(res.status));
    cacheRegioni[regione] = await res.json();
  } catch (e) {
    /* 4 nov 2026: senza rete si prende la regione dalla scorta, se no
       il riquadro «Vicino a ...» spariva da tutte le pagine. */
    const s = caricaScorta();
    cacheRegioni[regione] = (s && s.regioni && s.regioni[regione]) || [];
    if (s && s.regioni) usataScorta = true;
  }
  return cacheRegioni[regione];
}

/* Cartellino impresa: copiato da genera-imprese-citta.js, cosi' le
   schede sono identiche a quelle delle pagine citta'. */
function cartellino(i, etichetta) {
  const badge = ''; /* 24 ott 2026: niente piu' targhetta Premium, il sito e' uguale per tutti */
  /* 22 dic 2026: la spunta blu «Profilo completo» (js/spunta-profilo.js). Chi non e' completo: niente. */
  const spunta = i.profilo_completo === true
    ? '<span style="display:flex;align-items:center;gap:7px;margin:5px 0 3px;font-size:16px;font-weight:700;color:#0a2a4d;"><span style="display:inline-flex;box-sizing:border-box;flex:none;width:26px;height:26px;padding:4px;border-radius:50%;background:#0a2a4d;"><svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true"><path d="M5.5 12.6l4.3 4.3L18.7 7.6" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>Profilo completo</span>' : '';
  const rating = i.valutazione_media > 0 ? `<svg style="width:1.05em;height:1.05em;vertical-align:-.15em;display:inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/></svg> ${Number(i.valutazione_media).toFixed(1)}` : '<svg style="width:1.05em;height:1.05em;vertical-align:-.15em;display:inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/></svg> Nuova';
  const desc = i.descrizione
    ? `<p style="font-size:0.85rem;color:#666;margin:6px 0 0;line-height:1.4;">${esc(String(i.descrizione).slice(0, 300))}${i.descrizione.length > 300 ? '…' : ''}</p>` : '';
  return `    <a href="/profilo-impresa?id=${esc(i.id)}" style="display:block;background:white;border-radius:12px;padding:18px;box-shadow:0 2px 12px rgba(0,0,0,0.07);text-decoration:none;color:#1a1a1a;">
      <div style="font-weight:700;font-size:1rem;">${esc(i.nome || 'Impresa')}${badge}${spunta}</div>
      <div style="font-size:0.85rem;color:#555;margin-top:4px;"><svg style="width:1.05em;height:1.05em;vertical-align:-.15em;display:inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 18a1 1 0 0 0 1 1h18a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1z"/><path d="M10 10V5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5"/><path d="M4 15v-3a6 6 0 0 1 6-6"/><path d="M14 6a6 6 0 0 1 6 6v3"/></svg> ${esc(etichetta || i.mestiere || i.tipo || 'Edilizia')} · <svg style="width:1.05em;height:1.05em;vertical-align:-.15em;display:inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg> ${esc(i.citta || '')} · ${rating}</div>${desc}
    </a>`;
}

/* ⚠️ 12 set 2026 — CHI STA IN CIMA, E LA GIOSTRA DEI PREMIUM.
   I Premium vanno prima dei free: e' quello che il Premium compra.
   Ma se la cima fosse SEMPRE la stessa, in una citta' con 40 Premium
   ne pagherebbero 40 e se ne vedrebbero 6, sempre gli stessi sei.
   Percio' fra i Premium il punto di partenza GIRA: cambia ogni
   settimana e cambia da pagina a pagina, cosi' ognuno passa in cima
   a turno e nessuno resta per sempre in fondo.
   I free restano sotto, in ordine di voto: quello e' merito, non turno. */
function settimana(d) {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  return Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7);
}
const SETTIMANA = settimana(new Date());

function ordina(lista, chiave) {
  const perVoto = (a, b) => (b.valutazione_media || 0) - (a.valutazione_media || 0);
  /* 24 ott 2026: niente piu' Premium davanti. Tutti uguali, in ordine di voto. */
  return lista.slice().sort(perVoto);
}

/* Il blocco delle imprese. Se non ce n'e' nessuna la pagina NON
   resta con un buco: al posto dell'elenco va l'invito a lasciare
   la richiesta. E' il motivo per cui queste pagine possono nascere
   prima che il database sia pieno. */
function rigaVicini(m, c, vicini) {
  if (!vicini || !vicini.length) return '';
  return `
    <h3 style="font-family:'Playfair Display',serif;font-size:1.15rem;color:#0a2a4d;margin:30px 0 12px;">Vicino a ${esc(c.nome)}, ${c.regione === "Valle d'Aosta" ? 'in' : 'nella regione'} ${esc(c.regione)}</h3>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px 18px;margin-bottom:18px;">
${vicini.slice(0, 24).map(i => `      <a href="/profilo-impresa?id=${esc(i.id)}" style="color:#12233a;text-decoration:none;padding:7px 0;border-bottom:1px solid #e7ecf3;font-size:0.95rem;">${esc(i.nome || 'Impresa')} <span style="color:#5b6b80;font-size:.85rem">· ${esc(i.citta || '')}</span></a>`).join('\n')}
    </div>`;
}

function bloccoImprese(m, c, imprese, vicini) {
  const P = parole(m);
  const vicinato = rigaVicini(m, c, vicini);
  if (!imprese.length) {
    return `  <div class="section" id="imprese-locali">
    <h2>${esc(m.nome)} a ${esc(c.nome)}: lascia la tua richiesta</h2>
    <p>Su TrovaImpresa non c'è ancora ${esc(m.articolo)}${esc(m.nome.toLowerCase())} iscritto a ${esc(c.nome)}. Lascia lo stesso la richiesta: la giriamo ${m.ruolo === 'professionista' ? 'ai professionisti della zona che si occupano di pratiche simili' : 'alle imprese della zona che si occupano di lavori simili'} e a chi si iscrive nei giorni successivi.</p>${vicinato}
    <p style="text-align:center;margin-top:20px;"><a href="${P.cercaUrl(c)}" class="hero-btn" style="display:inline-block;">${P.cercaTutti(c)} →</a></p>
  </div>`;
  }

  /* Sotto il tetto: tutti a cartellino, come prima.
     Sopra: i primi IN_EVIDENZA a cartellino, il resto in elenco. */
  const pieno = imprese.length > MAX_IMPRESE;
  const grandi = pieno ? imprese.slice(0, IN_EVIDENZA) : imprese;
  const altri  = pieno ? imprese.slice(IN_EVIDENZA, MAX_ELENCO) : [];
  const avanzano = pieno ? Math.max(0, imprese.length - MAX_ELENCO) : 0;

  const items = grandi.map(i => cartellino(i, i._etichetta)).join('\n');

  const elenco = altri.length ? `
    <h3 style="font-family:'Playfair Display',serif;font-size:1.15rem;color:#0a2a4d;margin:30px 0 12px;">Tutti gli altri a ${esc(c.nome)}</h3>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px 18px;margin-bottom:18px;">
${altri.map(i => `      <a href="/profilo-impresa?id=${esc(i.id)}" style="color:#12233a;text-decoration:none;padding:7px 0;border-bottom:1px solid #e7ecf3;font-size:0.95rem;">${esc(i.nome || 'Impresa')}${i.piano === 'premium' ? ' <svg style="width:1.05em;height:1.05em;vertical-align:-.15em;display:inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20"/><path d="m12 21 4-12-3-6"/><path d="m12 21-4-12 3-6"/></svg>' : ''}${i.verificata ? ' <span style="color:#0066ff;">✓</span>' : ''}</a>`).join('\n')}
    </div>${avanzano ? `
    <p style="font-size:0.9rem;color:#5b6b80;">…e altri ${avanzano} su TrovaImpresa a ${esc(c.nome)}.</p>` : ''}` : '';

  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${m.nome} a ${c.nome}`,
    numberOfItems: grandi.length + altri.length,
    itemListElement: grandi.concat(altri).map((i, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: i.nome || 'Impresa',
      url: `${BASE}/profilo-impresa?id=${i.id}`
    }))
  };
  return `  <div class="section" id="imprese-locali">
    <h2>${esc(m.nome)} a ${esc(c.nome)}: chi trovi su TrovaImpresa</h2>
    <p>${P.apriProfilo}</p>${pieno ? `
    <p style="font-size:0.9rem;color:#5b6b80;">I primi in evidenza; sotto trovi tutti gli altri.</p>` : ''}
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px;margin:24px 0;">
${items}
    </div>${elenco}${vicinato}
    <p style="text-align:center;"><a href="${P.cercaUrl(c)}" style="color:#0066ff;font-weight:700;">${P.cercaTutti(c)} →</a></p>
  </div>
  <script type="application/ld+json">
${JSON.stringify(itemList, null, 2)}
  </script>`;
}

/* Lo stile: copiato pari pari dalle pagine citta' (imprese-*.html),
   cosi' queste pagine sono indistinguibili da quelle. Nessun colore
   e nessuna misura inventati. */
const STILE = `<style>
  :root { --verde:#0066ff; --arancio:#e8733a; }
  * { margin:0; padding:0; box-sizing:border-box; }
  body { font-family:'DM Sans',sans-serif; background:#f4f6f9; color:#1a1a1a; }
  nav { background:white; padding:14px 24px; box-shadow:0 2px 12px rgba(0,0,0,0.06); display:flex; align-items:center; }
  /* 21 set 2026 — il logo VERO al posto della scritta "TrovaImpresa".
     Qui prima c'era solo testo: proprio su queste pagine, che sono quelle
     che la gente trova da Google, il marchio non si vedeva mai. */
  .nav-logo { text-decoration:none; display:flex; align-items:center; }
  .nav-logo img { height:52px; width:auto; display:block; }
  /* la fascia bianca col logo grande, come nella home e nelle guide */
  .ti-logo-grande { background:#fff; text-align:center; padding:22px 20px 20px; border-bottom:1px solid #eef2f7; }
  .ti-logo-grande img { max-width:330px; width:70%; height:auto; display:block; margin:0 auto; }
  @media(max-width:600px){
    .nav-logo img { height:42px; }
    .ti-logo-grande { padding:14px 16px 12px; }
    .ti-logo-grande img { max-width:230px; width:78%; }
  }
  .nav-btns { margin-left:auto; display:flex; gap:10px; }
  .btn-outline { border:2px solid var(--verde); color:var(--verde); padding:10px 22px; border-radius:25px; font-weight:600; text-decoration:none; font-size:1rem; }
  .btn-fill { background:var(--arancio); color:white; padding:10px 22px; border-radius:25px; font-weight:600; text-decoration:none; font-size:1rem; }
  .hero { background:linear-gradient(135deg, #0a2a4d, #0066ff); color:white; padding:60px 24px; text-align:center; }
  .hero h1 { font-family:'Playfair Display',serif; font-size:clamp(1.8rem,4vw,3rem); margin-bottom:16px; }
  .hero p { font-size:1.25rem; opacity:0.9; max-width:600px; margin:0 auto 32px; }
  .hero-btn { background:var(--arancio); color:white; padding:16px 36px; border-radius:30px; font-weight:700; text-decoration:none; font-size:1.22rem; }

  /* riparazione: il bottone arancione si rompeva quando il testo andava a capo (telefono, pagine dei tecnici) */
  .hero-btn { display:inline-block; max-width:100%; line-height:1.35; }
  .hero-iscriviti { margin-top:18px; padding-top:18px; border-top:1px solid rgba(255,255,255,.28); }
  .hero-iscriviti p { margin:0 0 10px; font-size:1.08rem; opacity:.95; }
  .hero-iscriviti a { display:inline-block; background:#fff; color:#0a2a4d; padding:14px 28px; border-radius:30px; font-weight:700; text-decoration:none; font-size:1.1rem; }
  .hero-iscriviti a:hover { background:#eaf2ff; }
  .hero-iscriviti small { display:block; margin-top:9px; font-size:0.8rem; opacity:.85; }
  @media(max-width:600px){ .hero-iscriviti a{ display:block; } }

  .section { max-width:900px; margin:0 auto; padding:48px 24px; }
  .section h2 { font-family:'Playfair Display',serif; font-size:2.1rem; color:var(--verde); margin-bottom:16px; }
  .section h3 { font-size:1.2rem; color:#0a2a4d; margin:22px 0 8px; }
  .section p { color:#555; line-height:1.72; margin-bottom:18px; font-size:1.12rem; }
  .section ul { margin:0 0 18px; padding-left:22px; }
  .section li { color:#555; line-height:1.72; font-size:1.12rem; margin-bottom:8px; }
  .prezzo-box { background:white; border-radius:16px; border-top:4px solid var(--arancio); box-shadow:0 4px 16px rgba(0,0,0,0.08); padding:24px; margin:8px 0 28px; }
  .prezzo-cifra { font-family:'Playfair Display',serif; font-size:2.3rem; color:#0a2a4d; margin-bottom:8px; }
  .prezzo-box p:last-child { margin-bottom:0; }
  /* 12 set 2026 — la tabella del decreto Parametri.
     Su telefono scorre di lato dentro .tab-wrap invece di rompere la pagina. */
  .tab-wrap { overflow-x:auto; margin:8px 0 14px; }
  table.prezzi { width:100%; border-collapse:collapse; background:white; border-radius:12px; overflow:hidden; box-shadow:0 2px 12px rgba(0,0,0,0.07); font-size:1.03rem; }
  table.prezzi th { background:#0a2a4d; color:white; text-align:left; padding:12px 14px; font-size:0.88rem; white-space:nowrap; }
  table.prezzi td { padding:12px 14px; border-top:1px solid #eef1f5; color:#444; white-space:nowrap; }
  .nota-fonte { font-size:0.95rem; color:#888; line-height:1.55; }
  .prezzo-box .nota-fonte { margin-top:10px; }
  .categorie { display:grid; grid-template-columns:repeat(auto-fill,minmax(180px,1fr)); gap:16px; margin:32px 0; }
  .cat-card { background:white; border-radius:12px; padding:20px; text-align:center; box-shadow:0 2px 12px rgba(0,0,0,0.07); text-decoration:none; color:#1a1a1a; }
  .cat-icon { font-size:2rem; margin-bottom:8px; }
  .cat-name { font-weight:600; font-size:1.05rem; }
  .cta-box { background:linear-gradient(135deg,#0a2a4d,#0066ff); color:white; border-radius:20px; padding:48px 32px; text-align:center; margin:40px 0; }
  /* ⚠️ 30 ago 2026 — il "color:white" qui sotto NON e' un colore nuovo:
     e' quello che .cta-box dichiara gia' due righe sopra. Va ripetuto
     perche' il riquadro sta dentro un <div class="section">, e
     ".section h2 {color:var(--verde)}" e ".section p {color:#555}"
     hanno la stessa forza di ".cta-box h2/p": vincevano loro, e il
     titolo usciva blu su blu col testo grigio su blu, illeggibile.
     Visto guardando la figura della pagina, non il codice. */
  .cta-box h2 { font-family:'Playfair Display',serif; font-size:1.8rem; margin-bottom:12px; color:white; }
  .cta-box p { opacity:0.9; margin-bottom:24px; color:white; }
  footer { background:#1a1a1a; color:#999; text-align:center; padding:24px; font-size:0.85rem; }
  footer a { color:#999; text-decoration:none; }
</style>`;

/* ⚠️ 4 nov 2026 — PAGINE MENO UGUALI FRA LORO (AdSense ha rifiutato il sito
   per «violazioni delle norme»; le pagine fatte con lo stesso stampo sono il
   rischio piu' grosso). Ogni pagina adesso porta cose che stanno SOLO li':
   i comuni della provincia (da js/geo-italia.js, lo stesso elenco della
   registrazione), quelli dove lavorano davvero gli iscritti, il prezzario
   della sua Regione, e le altre citta' solo della stessa regione invece
   dell'elenco di 105 link uguale dappertutto. */
let _geo = null;
function geo() {
  if (_geo) return _geo;
  try {
    const vm = require('vm');
    const ctx = { window: {} };
    vm.runInNewContext(fs.readFileSync(path.join(OUT, 'js', 'geo-italia.js'), 'utf8'), ctx);
    _geo = ctx.window.GEO_ITALIA || {};
  } catch (e) { _geo = {}; }
  return _geo;
}
function comuniProvincia(c) {
  const g = geo();
  const reg = g[c.regione] || {};
  const ALIAS = { 'Reggio Emilia': "Reggio nell'Emilia", 'Verbania': 'Verbano-Cusio-Ossola' };
  if (ALIAS[c.nome] && reg[ALIAS[c.nome]]) return { provincia: ALIAS[c.nome], comuni: reg[ALIAS[c.nome]] };
  if (reg[c.nome]) return { provincia: c.nome, comuni: reg[c.nome] };
  const k = Object.keys(reg).find(p => p.toLowerCase().startsWith(c.nome.toLowerCase()));
  return k ? { provincia: k, comuni: reg[k] } : null;
}
function nomePrezzario(c) {
  if (c.nome === 'Trento') return 'l’Elenco prezzi della Provincia autonoma di Trento';
  if (c.nome === 'Bolzano') return 'l’Elenco prezzi della Provincia autonoma di Bolzano';
  return `il Prezzario regionale ${c.regione === "Valle d'Aosta" ? 'della Valle d’Aosta' : c.regione === 'Lazio' || c.regione === 'Piemonte' || c.regione === 'Molise' || c.regione === 'Veneto' || c.regione === 'Trentino-Alto Adige' ? 'del ' + c.regione : 'della ' + c.regione}`;
}
function rigaPrezzario(m, c) {
  if (m.ruolo === 'professionista') return '';
  return ` Il riferimento ufficiale a ${esc(c.nome)} è ${esc(nomePrezzario(c))}.`;
}
function sezioneComuni(m, c, imprese) {
  const pv = comuniProvincia(c);
  if (!pv || !pv.comuni || !pv.comuni.length) return '';
  const norm = s => String(s || '').trim().toLowerCase();
  const tutti = pv.comuni;
  const dove = [...new Set(imprese.map(i => i.citta).filter(Boolean))]
    .map(x => tutti.find(k => norm(k) === norm(x)) || x)
    .sort((a, b) => a.localeCompare(b, 'it'));
  const chi = m.ruolo === 'professionista' ? 'i professionisti' : 'le imprese';
  const rigaDove = dove.length
    ? `<p>${chi.charAt(0).toUpperCase() + chi.slice(1)} qui sopra hanno sede a: <strong>${dove.map(esc).join(', ')}</strong>.</p>`
    : '';
  return `
  <div class="section" id="comuni-provincia" style="padding:32px 0 0;">
    <h2>${esc(m.nome)} in provincia di ${esc(pv.provincia)}</h2>
    ${rigaDove}
    
    <p><a href="/imprese-${c.slug}#comuni-provincia" style="color:#0066ff;font-weight:700;">Vedi tutti i ${tutti.length} comuni della provincia di ${esc(pv.provincia)} →</a></p>
  </div>`;
}

/* 8 dic 2026: i gradi giorno e le zone stanno in clima-citta.js (li usa anche genera-imprese-citta.js) */
const { GRADI_GIORNO, ZONE_CLIMA, zonaDa, migliaia, elencoE } = require('./clima-citta');

function sezioneClima(m, c) {
  const gg = GRADI_GIORNO[c.nome];
  if (!gg) return '';
  const z = zonaDa(gg), Z = ZONE_CLIMA[z];
  const nome = esc(c.nome);
  const stagione = Z.da
    ? `Il riscaldamento si può accendere dal ${Z.da} al ${Z.a}, per ${Z.ore} ore al giorno (DPR 74/2013).`
    : 'In zona F non ci sono limiti di periodo né di ore per il riscaldamento (DPR 74/2013).';
  /* confronto con gli altri capoluoghi della stessa regione: vero e diverso per ogni citta' */
  const altri = CITTA.filter(x => x.regione === c.regione && x.nome !== c.nome && GRADI_GIORNO[x.nome]);
  const piuFredde = altri.filter(x => GRADI_GIORNO[x.nome] > gg).sort((a, b) => GRADI_GIORNO[b.nome] - GRADI_GIORNO[a.nome]).map(x => x.nome);
  const piuMiti = altri.filter(x => GRADI_GIORNO[x.nome] < gg).sort((a, b) => GRADI_GIORNO[a.nome] - GRADI_GIORNO[b.nome]).map(x => x.nome);
  let confronto = '';
  if (altri.length) {
    if (!piuFredde.length) confronto = `È il capoluogo più freddo della regione: più di ${esc(elencoE(piuMiti.slice(0, 3)))}.`;
    else if (!piuMiti.length) confronto = `È il capoluogo più mite della regione: meno freddo di ${esc(elencoE(piuFredde.slice(0, 3)))}.`;
    else confronto = `Nella regione è più fredda di ${esc(elencoE(piuMiti.slice(0, 2)))} e più mite di ${esc(elencoE(piuFredde.slice(0, 2)))}.`;
  }
  const lungo = gg > 2100, corto = gg <= 1400;
  const fuori = Z.fuoriDa ? `fra il ${Z.fuoriDa} e il ${Z.fuoriA}` : 'nei mesi più caldi';
  const CONSIGLIO = {
    termoidraulico: `Per la caldaia vuol dire una cosa pratica: il controllo e la pulizia falli prima del ${Z.da || 'freddo'}. Dopo quella data i tecnici della zona sono pieni e una caldaia ferma resta ferma per giorni.`,
    idraulico: `Se il lavoro tocca l'impianto di riscaldamento o la caldaia, a ${nome} conviene farlo ${fuori}, quando la casa può restare qualche giorno senza.`,
    serramentista: lungo
      ? `Con ${migliaia(gg)} gradi giorno la stagione fredda è lunga: un infisso che disperde qui si paga in bolletta ogni inverno. Chiedi sempre la trasmittanza (Uw) del serramento montato, non solo del vetro.`
      : corto
        ? `Qui l'inverno è corto: oltre al freddo conta che il vetro tenga fuori il caldo d'estate. Chiedi un vetro con controllo solare sulle finestre esposte a sud e a ovest.`
        : `Con ${migliaia(gg)} gradi giorno l'isolamento degli infissi pesa sulla bolletta: chiedi sempre la trasmittanza (Uw) del serramento montato, non solo del vetro.`,
    'impresa-edile': lungo
      ? `In una ristrutturazione a ${nome} l'isolamento (cappotto, infissi, sottotetto) rende più che al sud: la stagione del riscaldamento dura ${Z.da ? 'circa sei mesi' : 'tutto l’anno'}.`
      : `Se la ristrutturazione lascia la casa senza riscaldamento per qualche settimana, a ${nome} conviene programmarla ${fuori}.`,
    'rifacimento-tetti': lungo
      ? `Con ${migliaia(gg)} gradi giorno il calore che scappa dal tetto si sente: quando lo rifai, è il momento giusto per aggiungere l'isolante sotto il manto.`
      : `Qui l'inverno è mite, ma un tetto non isolato d'estate scalda le stanze sotto: quando lo rifai, l'isolante serve anche contro il caldo.`,
    'certificato-energetico': `Nel calcolo dell'APE entrano i gradi giorno del comune: per questo la stessa casa, a ${nome} o in un comune più freddo della provincia, consuma in modo diverso sulla carta.`
  };
  const consiglio = CONSIGLIO[m.slug] !== undefined ? CONSIGLIO[m.slug]
    : (m.slug === 'installatore-fotovoltaico' ? '' : `Lavori che lasciano la casa senza riscaldamento (bagno, impianti, pavimenti) a ${nome} conviene farli ${fuori}.`);
  return `
  <div class="section" id="clima-citta" style="padding:8px 0 0;">
    <h2>Il clima a ${nome} e i lavori in casa</h2>
    <p>${nome} è in <strong>zona climatica ${z}</strong>, con <strong>${migliaia(gg)} gradi giorno</strong> (DPR 412/1993). ${stagione} ${confronto}</p>
    ${consiglio ? `<p>${consiglio}</p>` : ''}
  </div>`;
}

function sezioneNumeri(m, c, imprese) {
  if (!imprese || imprese.length < 2) return '';
  const P = m.ruolo === 'professionista' ? 'profili' : 'imprese e artigiani';
  const n = imprese.length;
  const comuni = new Set(imprese.map(i => String(i.citta || '').trim().toLowerCase()).filter(Boolean)).size;
  const sop = imprese.filter(i => i.sopralluogo_gratuito === true).length;
  const h24 = imprese.filter(i => i.risponde_24h === true).length;
  const sab = imprese.filter(i => i.aperto_sabato === true).length;
  const anni = imprese.map(i => Number(i.anni_esperienza)).filter(x => x > 0);
  const pezzi = [];
  if (sop) pezzi.push(`${sop} offrono il sopralluogo gratuito`);
  if (h24) pezzi.push(`${h24} rispondono entro 24 ore`);
  if (sab) pezzi.push(`${sab} lavorano anche il sabato`);
  const media = anni.length >= 2 ? Math.round(anni.reduce((a, b) => a + b, 0) / anni.length) : 0;
  return `
  <div class="section" id="in-numeri" style="padding:32px 0 0;">
    <h2>${esc(m.nome)} a ${esc(c.nome)} in numeri</h2>
    <p>Su TrovaImpresa, in questa pagina, ci sono <strong>${n} ${P}</strong>${comuni > 1 ? ` con sede in <strong>${comuni} comuni</strong> della provincia` : ''}.${pezzi.length ? ` Di questi, ${elencoE(pezzi)}.` : ''}${media ? ` Chi ha indicato gli anni di mestiere ne ha in media <strong>${media}</strong> (da ${Math.min(...anni)} a ${Math.max(...anni)}).` : ''}</p>
  </div>`;
}

let _forum = null;
async function forumDomande() {
  if (_forum) return _forum;
  const q = 'select=slug,titolo,mestiere,citta,n_risposte&indicizzabile=eq.true&stato=in.(pubblicata,chiusa)&n_risposte=gt.0&order=confermato_il.desc&limit=500';
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/bacheca_richieste?${q}`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
      signal: AbortSignal.timeout(SCADENZA_MS)
    });
    if (!r.ok) throw new Error('forum ' + r.status);
    _forum = await r.json();
  } catch (e) {
    const s = caricaScorta();
    _forum = (s && Array.isArray(s.forum)) ? s.forum.filter(x => x.n_risposte > 0) : [];
  }
  return _forum;
}
function domandeForum(m, c, tutte) {
  const norm = s => String(s || '').trim().toLowerCase();
  const nomi = new Set([norm(m.nome), ...(m.db || []).map(norm)]);
  const delMestiere = x => nomi.has(norm(x.mestiere));
  const qui = tutte.filter(x => norm(x.citta) === norm(c.nome));
  /* 20 dic 2026: solo le domande di QUESTA citta'. Prima, se non ce n'erano,
     si prendevano quelle di altre citta': le stesse 4 su tutte le pagine. */
  const scelte = [...qui.filter(delMestiere), ...qui.filter(x => !delMestiere(x))];
  const viste = new Set();
  const lista = scelte.filter(x => !viste.has(x.slug) && viste.add(x.slug)).slice(0, 4);
  if (!lista.length) return '';
  return `
    <p style="margin:0 0 8px;font-weight:700;color:#12233a;">Domande già fatte da ${esc(c.nome)} nel Forum:</p>
    <ul style="margin:0 0 16px;padding-left:20px;line-height:1.7;">
${lista.map(x => `      <li><a href="/forum-richiesta?s=${encodeURIComponent(x.slug)}" style="color:#b8470f;">${esc(x.titolo)}</a>${norm(x.citta) === norm(c.nome) ? ` <span style="color:#5b6b80;font-size:.9rem;">· ${esc(c.nome)}</span>` : ''}</li>`).join('\n')}
    </ul>`;
}


/* 8 dic 2026: ogni citta' mostra una SCELTA diversa delle voci fisse del
   mestiere (quando serve, cosa chiedere, domande frequenti), sempre la
   stessa per quella pagina. Il testo e' quello di sempre: cambia solo
   quali voci escono, cosi' due citta' non hanno lo stesso blocco intero. */
function semeDi(t) { let h = 2166136261; for (const ch of String(t)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function scegli(arr, k, chiave) {
  if (!Array.isArray(arr) || arr.length <= k) return arr || [];
  const n = arr.length, start = semeDi(chiave) % n;
  const idx = new Set(); for (let i = 0; i < k; i++) idx.add((start + i * (semeDi(chiave + i) % 2 + 1)) % n);
  let j = start; while (idx.size < k) { idx.add(j % n); j++; }
  return arr.filter((_, i) => idx.has(i));
}
/* 20 dic 2026 — I PEZZI VERI DI OGNI PAGINA. Due pagine dello stesso
   mestiere in citta' diverse erano uguali al 63%: cambiava solo il nome
   della citta'. Adesso ogni pagina su Google porta le foto dei lavori e le
   recensioni delle imprese che ci sono DENTRO, come le pagine citta'.
   Le funzioni sono quelle di genera-imprese-citta.js (non riscritte).
   Un pezzo senza dati non esce. Le recensioni si leggono una volta per
   impresa, anche se l'impresa sta in piu' pagine. */
const CITTA_GEN = require('./genera-imprese-citta.js');
const _recImpresa = new Map();
async function recensioniDi(imprese) {
  const tutte = [];
  for (const i of imprese) {
    if (!(Number(i.valutazione_media) > 0)) continue;
    const k = String(i.id);
    if (!_recImpresa.has(k)) _recImpresa.set(k, await CITTA_GEN.recensioniDelleImprese([i]));
    tutte.push(..._recImpresa.get(k));
  }
  tutte.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  return tutte.slice(0, 3);
}
async function pezziVeri(m, c, imprese) {
  const nome = m.nome.toLowerCase();
  const foto = await CITTA_GEN.fotoDelleImprese(imprese);
  const rec = await recensioniDi(imprese);
  const f = CITTA_GEN.bloccoFoto(c.nome, foto)
    .replace(/<h2>Lavori fatti dalle imprese di [^<]*<\/h2>/, `<h2>${esc(m.nome)} a ${esc(c.nome)}: i lavori fatti</h2>`)
    .replace('id="lavori-citta"', 'id="lavori-mestiere"');
  const r = CITTA_GEN.bloccoRecensioni(c.nome, rec)
    .replace(/<h2>Cosa dicono i clienti a [^<]*<\/h2>/, `<h2>Cosa dicono i clienti a ${esc(c.nome)}</h2>`)
    .replace('id="recensioni-citta"', 'id="recensioni-mestiere"');
  return { html: f + r, nFoto: foto.length, nRec: rec.length };
}

/* 20 dic 2026: la riga sotto il titolo dice chi c'e' davvero (prima era
   uguale in tutte le citta', cambiava solo il nome). */
/* 20 dic 2026: nel riquadro prezzo solo la prima frase; il resto sta nella guida */
function primaFrase(t) { const s = String(t || ''); const k = s.search(/[.!?](\s|$)/); return k > 0 && k < s.length - 1 ? s.slice(0, k + 1) : s; }
function rigaHero(m, c, imprese) {
  const P = parole(m);
  const n = imprese.length;
  const chi = m.ruolo === 'professionista' ? (n === 1 ? 'profilo' : 'profili') : (n === 1 ? 'impresa' : 'fra imprese e artigiani');
  const norm = s => String(s || '').trim().toLowerCase();
  const comuni = [...new Set(imprese.map(i => String(i.citta || '').trim()).filter(Boolean))];
  const fuori = comuni.filter(x => norm(x) !== norm(c.nome));
  const dove = fuori.length ? `, con sede ${comuni.length > fuori.length ? `in città e a ` : 'a '}${elencoE(fuori.slice(0, 3).map(esc))}${fuori.length > 3 ? ` e in altri ${fuori.length - 3} comuni` : ''}` : '';
  if (!n) return `${esc(m.prezzo)}. ${P.gratuiti}`;
  return `${n === 1 ? (m.ruolo === 'professionista' ? '1 profilo' : "Un'impresa") : `${n} ${chi}`} a ${esc(c.nome)} e provincia${dove}. ${P.gratuiti}`;
}

function costruisciPagina(m, c, imprese, vicini, forum, pezzi) {
  const chiave = m.slug + '|' + c.slug;
  const faqScelte = scegli(m.faq, 1, chiave + 'f');   // 20 dic 2026: 1 (era 2), meno testo uguale fra citta'
  const P = parole(m);
  const url = urlPagina(m, c);
  const titolo = `${m.nome} a ${c.nome}: prezzi ${TODAY.slice(0, 4)} ${m.ruolo === 'professionista' ? 'e studi' : 'e imprese'} | TrovaImpresa`;
  const descr = `${m.nome} a ${c.nome}: ${m.prezzo}, quando serve e cosa chiedere. Confronta i profili della zona e chiedi ${P.unPreventivo}.`;

  const schemaLocal = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: `${m.nome} a ${c.nome} — TrovaImpresa`,
    url: url,
    description: descr,
    areaServed: { '@type': 'City', name: c.nome },
    parentOrganization: { '@type': 'Organization', name: 'TrovaImpresa', url: BASE }
  };
  const schemaFaq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqScelte.map(f => ({
      '@type': 'Question',
      name: f.d,
      acceptedAnswer: { '@type': 'Answer', text: f.r }
    }))
  };
  const schemaBc = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE}/` },
      { '@type': 'ListItem', position: 2, name: `Imprese a ${c.nome}`, item: `${BASE}/imprese-${c.slug}` },
      { '@type': 'ListItem', position: 3, name: `${m.nome} a ${c.nome}`, item: url }
    ]
  };

  const quando = scegli(m.quando, 1, chiave + 'q').map(v => `      <li>${v}</li>`).join('\n');
  const chiedere = scegli(m.chiedere, 2, chiave + 'c').map(v => `      <li>${v}</li>`).join('\n');
  const faqHtml = faqScelte.map(f => `    <h3>${f.d}</h3>\n    <p>${f.r}</p>`).join('\n');
  /* ⚠️ 30 ago 2026 — questi link puntano SOLO alle città che questo
     script genera davvero. La prima versione usava l'elenco `vicine`
     delle pagine città, e mandava su pagine come /idraulico-frosinone
     che non esistono: il controllo prima di pubblicare le avrebbe
     fermate tutte. Quando aggiungi una città a CITTA, i link si
     allargano da soli. */
  /* 4 nov 2026: solo le citta' della STESSA regione (prima erano tutte e 105,
     un blocco identico su 1.802 pagine). */
  const vicine = CITTA.filter(x => x.slug !== c.slug && x.regione === c.regione && PIENE.has(nomeFile(m, x)))
    .map(x => `<a href="/${m.slug}-${x.slug}">${esc(x.nome)}</a>`)
    .join(' · ');
  const altriMestieri = MESTIERI.filter(x => x.slug !== m.slug && (x.ruolo || '') === (m.ruolo || '') && PIENE.has(nomeFile(x, c)))
    .map(x => `<a href="/${x.slug}-${c.slug}">${x.nome}</a>`)
    .join(' · ');

  return `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="canonical" href="${url}">${imprese.length >= MIN_IN_GOOGLE ? '' : imprese.length ? `
<!-- 20 dic 2026: una sola impresa. La stessa impresa stava gia' sulla pagina
     citta' e su altre pagine mestiere: Google le vedeva come copie e le
     scartava tutte («scansionata, ma non indicizzata»). La pagina resta per
     chi ci arriva dal sito; torna su Google da sola con la seconda impresa. -->
<meta name="robots" content="noindex, follow">` : `
<!-- 25 set 2026: nessuna impresa di ${esc(c.nome)} per questo lavoro. La pagina resta
     per chi ci arriva dal sito, ma Google non la mette in indice finche' non
     si iscrive qualcuno: 1.689 pagine vuote tutte uguali gli facevano credere
     che il sito fosse fatto di fotocopie. Alla prossima rigenerazione, se nel
     frattempo qualcuno si e' iscritto, questa riga sparisce da sola. -->
<meta name="robots" content="noindex, follow">`}
<title>${esc(titolo)}</title>
<meta name="description" content="${esc(descr)}">
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;600;700&family=Playfair+Display:wght@700&display=swap" rel="stylesheet">
${STILE}
<link rel="stylesheet" href="/css/mobile.css?v=3">
<link rel="stylesheet" href="/css/pagine-citta.css?v=1">
<script type="application/ld+json">
${JSON.stringify(schemaLocal, null, 2)}
</script>
<script type="application/ld+json">
${JSON.stringify(schemaFaq, null, 2)}
</script>
<script type="application/ld+json">
${JSON.stringify(schemaBc, null, 2)}
</script>
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(titolo)}">
<meta property="og:description" content="${esc(descr)}">
<meta property="og:image" content="${BASE}/logo.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<!-- App sul telefono (15 nov 2026) -->
<link rel="manifest" href="/manifest-sito.json">
<link rel="apple-touch-icon" href="/img/app/trovaimpresa-180.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="TrovaImpresa">
</head>
<body>
<nav>
  <a href="/" class="nav-logo"><img src="/img/trovaimpresa-logo.svg" alt="TrovaImpresa"></a>
  <div class="nav-btns">
    <a href="/login-impresa.html" class="btn-outline">Entra (Imprese)</a>
    <a href="${regUrl(m)}" class="btn-fill">${regNav(m)}</a>
  </div>
</nav>

<!-- 21 set 2026 — logo grande come nella home -->
<div class="ti-logo-grande">
  <a href="/"><img src="/img/trovaimpresa-logo.svg" alt="TrovaImpresa" width="1240" height="600"></a>
</div>

<div class="hero">
  <h1>${esc(m.nome)} a ${esc(c.nome)}</h1>
  <p>${rigaHero(m, c, imprese)}</p>
  <a href="${P.cercaUrl(c)}" class="hero-btn"><svg style="width:1.05em;height:1.05em;vertical-align:-.15em;display:inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg> ${P.chiediUn} a ${esc(c.nome)}</a>
  <div class="hero-iscriviti">
    <a href="${regUrl(m)}">${regTesto(m)}</a>
  </div>
</div>

<div class="section">
  <h2>Quanto costa ${esc(m.articolo)}${esc(m.nome.toLowerCase())} a ${esc(c.nome)}</h2>
  <div class="prezzo-box">
    <div class="prezzo-cifra">${esc(m.prezzo)}</div>
    <p>${primaFrase(m.prezzoDettaglio)}</p>
    <p style="margin-bottom:0;"><a href="${m.guida}" style="color:#0066ff;font-weight:700;">${esc(m.guidaNome)}: la guida completa →</a></p>
    ${m.fonte ? `<p style="margin:10px 0 0;font-size:0.82rem;color:#888;">${esc(m.fonte)}</p>` : ''}
  </div>
  <p>${m.ruolo === 'professionista' ? 'Medie di mercato' : 'Medie nazionali, dalle nostre guide'}.${rigaPrezzario(m, c)}</p>
${sezioneLocale(m, c)}
${sezioneClima(m, c)}
${m.tabella && (c.regione === 'Lazio' || !/Regione Lazio/.test(m.tabella)) ? m.tabella : ''}

  <h2>Quando serve ${esc(m.articolo)}${esc(m.nome.toLowerCase())}</h2>
  <ul>
${quando}
  </ul>

  <h2>Cosa chiedere prima di firmare</h2>
  <ul>
${chiedere}
  </ul>

  <h2>Domande frequenti</h2>
${faqHtml}
</div>

<div class="section" style="padding-top:0;">
${bloccoImprese(m, c, imprese, vicini)}
${pezzi ? pezzi.html : ''}
${sezioneNumeri(m, c, imprese)}
${sezioneComuni(m, c, imprese)}
</div>

<!-- 27 ott 2026: il riquadro «Avvisami gratis» per i clienti (lo disegna js/avvisi-clienti.js) -->
<div style="max-width:1000px;margin:0 auto;padding:8px 0 0;box-sizing:border-box"><div id="avvisi-clienti-qui" data-citta="${esc(c.nome)}" data-mestiere="${esc(m.db.join('|'))}" data-etichetta="${esc(m.nome)}"></div></div>

<div class="section" style="padding-top:0;">
  <!-- forum-riquadro -->
  <div id="forum-riquadro" style="margin:0 0 32px;padding:22px 22px 24px;border-radius:16px;background:#fff4ec;border:2px solid #e8733a;">
    <div style="font-size:.8rem;font-weight:800;letter-spacing:.06em;color:#b8470f;text-transform:uppercase;margin-bottom:6px;">Forum Edilizia</div>
    <h2 style="margin:0 0 8px;font-size:1.5rem;color:#12233a;font-family:inherit;">Hai un lavoro da fare a ${esc(c.nome)}? Chiedi alle imprese</h2>
${domandeForum(m, c, forum || [])}
    <a href="/forum#scrivi" style="display:inline-block;background:#e8733a;color:#fff;font-weight:700;text-decoration:none;padding:13px 26px;border-radius:30px;">Scrivi nel Forum Edilizia →</a>
  </div>

  <div class="section" id="altri-mestieri" style="padding:0;">
    ${altriMestieri ? `<h2>${m.ruolo === 'professionista' ? 'Altri professionisti' : 'Altri mestieri'} a ${esc(c.nome)}</h2>
    <p style="line-height:2.1;">${altriMestieri}</p>` : ''}
    <p><a href="/imprese-${c.slug}">Tutte le imprese e gli artigiani a ${esc(c.nome)} →</a></p>
  </div>

  ${vicine ? `<div class="section" id="stesso-mestiere-altrove" style="padding:32px 0 0;">
    <h2>${esc(m.nome)} in altre città ${c.regione === "Valle d'Aosta" ? 'della Valle d’Aosta' : 'della regione ' + esc(c.regione)}</h2>
    <p style="line-height:2.1;">${vicine}</p>
  </div>` : ''}

  <div class="cta-box">
    <h2>Sei ${esc(m.articolo)}${esc(m.nome.toLowerCase())} a ${esc(c.nome)}?</h2>
    <a href="${regUrl(m)}" style="background:#e8733a;color:white;padding:14px 32px;border-radius:30px;font-weight:700;text-decoration:none;font-size:1rem;">Registrati gratis →</a>
${bloccoGestionale(m)}
  </div>
</div>

<footer>
  <p>© ${TODAY.slice(0, 4)} TrovaImpresa — <a href="/">Home</a> | <a href="/cerca-imprese.html">Cerca imprese</a> | <a href="${regUrl(m)}">Registrati gratis</a></p>
</footer>
<script src="/cookie-banner.js"></script>
<script src="/js/modal-fullscreen.js" defer></script>
<script src="/js/spazi-laterali.js" data-spazi="imprese-sx,imprese-dx" data-citta="${esc(c.nome)}"></script>
<!-- 21 set 2026: conta i clic sui pulsanti, per sapere quali citta' e quali
     mestieri portano davvero gente dentro il sito. Si vede nel pannello
     admin, in «Ricerche e visite». -->
<script src="/js/conta-clic-guide.js" defer></script>
<script src="/js/pagine-citta.js?v=1" defer></script>
<script src="/js/avvisi-clienti.js" defer></script>
<script src="/js/app-invito.js" defer></script>
</body>
</html>`;
}

/* ============================================================
   VIA
   ============================================================ */
/* ⚠️ 4 nov 2026 — LE PAGINE VUOTE NON SI SCRIVONO PIU'.
   Erano 1.513 su 1.802, gia' nascoste a Google dal 25 set, ma il
   controllore di AdSense le vedeva lo stesso. Adesso: prima un giro per
   sapere quali pagine hanno imprese (PIENE), poi si scrivono solo quelle
   e si cancellano le vecchie rimaste vuote. I link fra pagine guardano
   PIENE, cosi' nessuno punta a una pagina che non c'e'.
   Chi arriva a un indirizzo cancellato va a /imprese-<citta>
   (regole in netlify.toml, non forzate: se la pagina rinasce, vince lei). */
const PIENE = new Set();
/* 20 dic 2026: su Google solo le pagine con almeno 2 imprese. Con una sola,
   la pagina era la fotocopia della pagina citta' (stessa impresa, stesso
   testo): 218 pagine su 415. Restano online in noindex e tornano da sole. */
const MIN_IN_GOOGLE = 2;

(async () => {
  const generate = [];
  const inIndice = [];   // solo le pagine con imprese della citta' vanno nella sitemap
  let conImprese = 0, senzaImprese = 0;
  const lavoro = [];

  for (const c of CITTA) {
    let tutte;
    try {
      tutte = await impreseCitta(c.nome);
    } catch (e) {
      console.error(`✗ ${c.nome}: ${e.message}`);
      continue;
    }

    for (const m of MESTIERI) {
      /* prima gli specialisti, poi chi fa anche questo lavoro */
      const specialisti = ordina(tutte.filter(i => combacia(i, m)), nomeFile(m, c));
      const anche = ordina(tutte.filter(i => faAnche(i, m)), nomeFile(m, c))
        .map(i => Object.assign({}, i, { _etichetta: etichettaPer(i, m) }));
      const imprese = specialisti.concat(anche);
      const qui = new Set(tutte.map(i => String(i.id)));
      const regione = await impreseRegione(c.regione);
      const vicini = regione.filter(i => !qui.has(String(i.id)) && i.citta && (combacia(i, m) || faAnche(i, m)));
      /* il taglio NON si fa piu' qui: lo decide bloccoImprese, che
         sopra un certo numero divide fra cartellini ed elenco. */

      const file = nomeFile(m, c);
      if (imprese.length) { PIENE.add(file); lavoro.push([m, c, imprese, vicini, file]); }
      else {
        senzaImprese++;
        const vecchia = path.join(OUT, file);
        if (fs.existsSync(vecchia)) { fs.unlinkSync(vecchia); console.log(`× ${file}: nessuna impresa, pagina tolta`); }
      }
    }
  }

  const forum = await forumDomande();
  let nFoto = 0, nRec = 0;
  for (const [m, c, imprese, vicini, file] of lavoro) {
    /* i pezzi veri solo sulle pagine che stanno su Google (le altre: noindex, non toccate) */
    const pezzi = imprese.length >= MIN_IN_GOOGLE ? await pezziVeri(m, c, imprese) : null;
    if (pezzi) { nFoto += pezzi.nFoto ? 1 : 0; nRec += pezzi.nRec ? 1 : 0; }
    fs.writeFileSync(path.join(OUT, file), require('./tools/fascia-studio-web.js').metti(costruisciPagina(m, c, imprese, vicini, forum, pezzi)), 'utf8'); // 17 dic 2026: fascia Studio Web in fondo
    generate.push(file);
    if (imprese.length >= MIN_IN_GOOGLE) inIndice.push(file);
    conImprese++;
    console.log(`✓ ${file}: ${imprese.length} imprese`);
  }

  // Sitemap separata: non tocca sitemap.xml ne' sitemap-seo.xml
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${inIndice.map(u => `  <url><loc>${BASE}/${encodeURI(u.replace(/\.html$/, ''))}</loc><lastmod>${TODAY}</lastmod></url>`).join('\n')}
</urlset>
`;
  fs.writeFileSync(path.join(OUT, 'sitemap-mestieri.xml'), sitemap, 'utf8');

  console.log('');
  console.log('='.repeat(60));
  if (usataScorta) {
    const q = caricaScorta();
    console.log(`⚠️  Internet non raggiungibile: usato dati-imprese.json del ${q && q.fotografia_del ? q.fotografia_del : '?'}`);
  }
  console.log(`Scritte ${generate.length} pagine con imprese (su ${MESTIERI.length * CITTA.length} possibili)`);
  console.log(`Senza imprese, non scritte: ${senzaImprese}`);
  console.log(`In Google (sitemap): ${inIndice.length} — con una sola impresa, noindex: ${generate.length - inIndice.length}`);
  console.log(`Pagine su Google con foto dei lavori: ${nFoto} — con recensioni: ${nRec}`);
  console.log('Scritta anche sitemap-mestieri.xml');
  console.log('='.repeat(60));
})();
