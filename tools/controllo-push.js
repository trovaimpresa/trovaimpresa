#!/usr/bin/env node
/* =====================================================================
   IL CONTROLLO PRIMA DI PUBBLICARE — 16 agosto 2026

   Gira su Netlify a ogni push, PRIMA che il sito vada online. Se trova
   qualcosa di rotto, la pubblicazione si ferma e il sito resta com'era.

   Nasce da un fatto: in due giorni tre pulsanti hanno portato su pagine
   che non esistevano — «Ricarica crediti», «Vedi i piani», e prima
   ancora un link nel gestionale. Nessuno prova l'ultimo clic, e finora
   non c'era niente che lo provasse al posto nostro.

   ⚠️ LA REGOLA DI QUESTO FILE: se non e' SICURO che sia un errore, non
   ferma niente. Un controllo che grida al lupo per sbaglio viene spento
   dopo tre volte, e allora non protegge piu' da niente. Quello che e'
   solo sospetto finisce fra gli avvisi, che si leggono e non bloccano.

   COME SI LANCIA A MANO (dalla cartella del progetto)
       node tools/controllo-push.js

   Esce con 1 se c'e' qualcosa di rotto, con 0 se e' tutto a posto.
   ===================================================================== */
'use strict';

const fs   = require('fs');
const path = require('path');
const vm   = require('vm');

const RADI = process.env.CONTROLLO_RADI || path.resolve(__dirname, '..');

/* ------------------------------------------------------------------ */
/* Quello che si guarda con l'occhio severo: qui la regola dei 13 px   */
/* e' scritta nel progetto, e vale.                                     */
/* ------------------------------------------------------------------ */
/* 30 set 2026: il codice della pagina gestionale-app.html sta in PIU' pezzi (js/gest-base.js ... js/gest-avvio.js: il vecchio js/gest-core.js e' stato diviso il 1 ott 2026).
   ⚠️ Ogni pezzo nuovo va aggiunto QUI, UNA volta sola, nello stesso ordine dei tag script:
   da qui lo prendono le tre liste sotto e il controllo delle finestre. Se se ne dimentica uno,
   i suoi controlli spariscono in silenzio. */
const PEZZI_GEST_CORE = [
  'js/gest-base.js',
  'js/gest-reparti.js',
  'js/gest-ingresso.js',
  'js/gest-ai-moduli.js',
  'js/gest-riepilogo-schede.js',
  'js/gest-schede-clienti.js',
  'js/gest-carte-documenti.js',
  'js/gest-richieste-chat.js',
  'js/gest-scadenze-pratiche.js',
  'js/gest-commercialista.js',
  'js/gest-elimina-reparto.js',
  'js/gest-ore-spese.js',
  'js/gest-preventivi.js',
  'js/gest-cestino.js',
  'js/gest-ricerca.js',
  'js/gest-finestre-eventi.js',
  'js/gest-avvio.js'
];

const FILE_GESTIONALE = [
  'gestionale-app.html',
  ...PEZZI_GEST_CORE,   /* 29 set 2026: il codice che stava dentro gestionale-app.html. Va guardato uguale: senza questa riga i testi sotto i 13 px li' dentro non si vedrebbero piu' */
  'gestionale-operatore.html',
  'js/op-base.js',
  'js/op-agenda-giorno.js',
  'js/op-spese-foto.js',
  'js/op-rapido-voce.js',
  'js/op-rapportini.js',
  'js/op-salvataggio-lavoro.js',
  'js/op-timbratura.js',
  'js/op-avvio.js',   /* 1 ott 2026: ultimo pezzo dell'app operaio (era op-core.js, ora diviso in js/op-*.js). Va guardato uguale */
  /* ⛔ 25 agosto 2026 — il noleggio entra nella lista OGGI, che e' il giorno
     giusto: le sue diciotto misure sotto i 13 px sono state sistemate tutte,
     quindi entra a ZERO e il tetto qui sotto non si muove. Da domani, se
     qualcuno ci riscrive dentro un font piccolo, la pubblicazione si ferma
     invece di lasciarlo passare.
     ⚠️ gestionale-negozio.html NON e' entrato: ne ha ancora una quarantina,
     e metterlo dentro adesso vorrebbe dire alzare il tetto — cioe' il
     contrario di quello che serve. Entrera' quando saranno sistemate. */
  'gestionale-noleggio.html',
  'js/nol-base.js',
  'js/nol-navigazione-riepilogo.js',
  'js/nol-numeri-conto-mezzi.js',
  'js/nol-card-righe-stampa.js',
  'js/nol-schede.js',
  'js/nol-cauzione-contratti.js',
  'js/nol-verbale-rendimento.js',
  'js/nol-fatture.js',
  'js/nol-firme-documenti.js',
  'js/nol-salva-noleggio.js',
  'js/nol-lavori-fatture-pdf.js',
  'js/nol-cestino.js',
  'js/nol-media-documenti.js',
  'js/nol-registratore-calendario.js',
  'js/nol-giornata-squadra-promemoria.js',
  'js/nol-moduli-azienda-agenda.js',
  'js/nol-pannello-azioni.js',
  'js/nol-supporto.js',
  'js/nol-listini-barre.js',
  'js/nol-avvio.js',   /* 1 ott 2026: ultimo pezzo del noleggio (era nol-core.js, ora diviso in js/nol-*.js). Va guardato uguale */
  /* ⛔ 26 agosto 2026 — e adesso entra anche il NEGOZIO, alla stessa
     condizione del noleggio: le sue 43 misure sotto i 13 px sono state
     portate tutte a 13, quindi entra a ZERO e il tetto qui sotto resta
     dov'e'. Provate in tre modi (il foglio, gli elementi finti per sapere
     chi vince fra i fogli, e quello che si vede davvero a schermo) piu'
     una quarta prova che nessuna scritta finisca tagliata dal suo
     riquadro: ingrandire un testo puo' farlo uscire, ed e' successo con
     «CATEGORIA FERRAMENTA» nella barra a sinistra. */
  'gestionale-negozio.html',
  'ricarica-crediti.html',
  'css/gestionale.css',
  'js/ai-integrazione.js',
  'js/aiuti.js'
];

/* Indirizzi che esistono anche se non sono file: li fa Netlify. */
const FINTI_MA_VERI = new Set([
  '/', '/.netlify/functions', '/sitemap-offerte.xml'
]);

const errori = [];
const avvisi = [];
function errore(file, cosa){ errori.push({ file, cosa }); }
function avviso(file, cosa){ avvisi.push({ file, cosa }); }

/* ---------------------------------------------------------------------
   13 settembre 2026 — LA MEMORIA DI QUELLO CHE HO GIA' LETTO

   Questo controllo gira a OGNI pubblicazione su Netlify, e le
   pubblicazioni sono la voce che si mangia il 99% dei crediti del piano
   (7.095 su 7.159 in un mese, 473 deploy).

   Il file rileggeva da capo TUTTE le pagine del sito CINQUE volte di
   fila, una per ogni controllo. Finche' le pagine erano 200 non si
   sentiva. Dal 12 settembre, con le 1.802 pagine mestiere+citta', sono
   diventate 2.000: 38 secondi a ogni pubblicazione.

   Qui sotto: si legge una volta sola e ci si ricorda il risultato.
   Nessun controllo e' stato tolto: si guardano esattamente gli stessi
   file, con gli stessi occhi. E' sicuro perche' questo script NON scrive
   niente (zero writeFileSync): il disco non cambia mentre lui gira.
   --------------------------------------------------------------------- */
const _giaLetti  = new Map();   // percorso -> contenuto
const _giaVisti  = new Map();   // percorso -> c'e' / non c'e'
const _giaElenco = new Map();   // estensioni -> elenco dei file

function leggi(p){
  if (_giaLetti.has(p)) return _giaLetti.get(p);
  const testo = fs.readFileSync(path.join(RADI, p), 'utf8');
  _giaLetti.set(p, testo);
  return testo;
}
function esiste(p){
  if (_giaVisti.has(p)) return _giaVisti.get(p);
  let c;
  try { c = fs.existsSync(path.join(RADI, p)); } catch(e){ c = false; }
  _giaVisti.set(p, c);
  return c;
}

/* Tutti gli .html della radice piu' quelli nelle sottocartelle vere. */
function tuttiIFile(ext){
  const chiave = ext.join('|');
  if (_giaElenco.has(chiave)) return _giaElenco.get(chiave);
  const fuori = [];
  // 'Claude outputs' e' dove il computer salva i file che manda Claude:
  // non e' roba del sito (dal 5 set e' anche in .gitignore), e lasciarla
  // qui dentro voleva dire un avviso finto a ogni controllo. Un avviso
  // finto ripetuto insegna a saltare gli avvisi.
  const salta = new Set(['node_modules', '.git', 'backup', '_to_delete', 'prove-claude',
                         'www', 'android', 'docs', '__pycache__', 'Nuova cartella',
                         'Claude outputs']);
  (function gira(dir, rel){
    let voci = [];
    try { voci = fs.readdirSync(dir, { withFileTypes: true }); } catch(e){ return; }
    for (const v of voci){
      if (v.name.startsWith('.')) continue;
      const r = rel ? rel + '/' + v.name : v.name;
      if (v.isDirectory()){ if (!salta.has(v.name)) gira(path.join(dir, v.name), r); }
      else if (ext.some(e => v.name.endsWith(e))) fuori.push(r);
    }
  })(RADI, '');
  _giaElenco.set(chiave, fuori);
  return fuori;
}

/* ------------------------------------------------------------------ */
/* 1. I LINK CHE PORTANO NEL VUOTO                                     */
/*    E' il controllo per cui questo file esiste.                       */
/* ------------------------------------------------------------------ */
function redirectDiNetlify(){
  const via = new Set();
  if (!esiste('netlify.toml')) return via;
  const t = leggi('netlify.toml');
  const re = /from\s*=\s*"([^"]+)"/g;
  let m;
  while ((m = re.exec(t)) !== null) via.add(m[1]);
  return via;
}

/* ⚠️ Un rinvio che porta su una pagina che non esiste e' lo stesso difetto
   dei pulsanti: la persona clicca e finisce nel vuoto, solo con un passaggio
   in mezzo. Aggiunto il 16 agosto insieme ai due rinvii per /registrazione
   e /disdetta.html. */
function controllaDoveVannoIRinvii(){
  if (!esiste('netlify.toml')) return;
  const t = leggi('netlify.toml');
  const blocchi = t.split('[[redirects]]').slice(1);
  for (const b of blocchi){
    const da = (b.match(/from\s*=\s*"([^"]+)"/) || [])[1];
    const a  = (b.match(/to\s*=\s*"([^"]+)"/) || [])[1];
    if (!da || !a) continue;
    if (/^(https?:|#)/i.test(a)) continue;          // fuori dal sito, o un'ancora
    /* 20 dic 2026: «forl%C3%AC» sul disco e' «forlì»: si decodifica prima di cercare il file */
    let meta = a.split('#')[0].split('?')[0].replace(/^\//, '');
    try { meta = decodeURIComponent(meta); } catch (_e) {}
    if (!meta) continue;                            // "/" e "/#registrati"
    if (a.indexOf('/.netlify/') === 0) continue;    // lo serve Netlify
    /* 4 nov 2026: «/imprese-:splat» porta a una pagina diversa per ogni
       indirizzo. Basta che esista almeno un file con quell'inizio. */
    if (meta.indexOf(':splat') !== -1) {
      const testa = meta.split(':splat')[0];
      if (fs.readdirSync(RADI).some(f => f.startsWith(testa) && f.endsWith('.html'))) continue;
    }
    if (esiste(meta) || esiste(meta + '.html')) continue;
    errore('netlify.toml', 'il rinvio da ' + da + ' porta a ' + a + ', che non esiste');
  }
}

function controllaLink(){
  const redirect = redirectDiNetlify();
  const html = tuttiIFile(['.html']);

  for (const f of html){
    let t;
    try { t = leggi(f); } catch(e){ continue; }

    const re = /(?:href|src)\s*=\s*"([^"]*)"/g;
    let m;
    const visti = new Set();
    while ((m = re.exec(t)) !== null){
      let via = m[1].trim();

      // roba costruita dal codice: non si puo' sapere, e non si indovina
      /* ⚠️ Gli indirizzi costruiti dal codice ('<a href="' + x + '">') qui
         arrivano a pezzi: non si possono controllare, e indovinare vuol dire
         gridare al lupo. Se dentro c'e' un apice o un piu', si lascia stare. */
      if (!via) continue;
      if (/\$\{|['"`]|\+/.test(via)) continue;
      if (/^(https?:|mailto:|tel:|data:|javascript:|#|\/\/)/i.test(via)) continue;
      if (via.indexOf('{{') >= 0) continue;

      via = via.split('#')[0].split('?')[0];
      if (!via) continue;
      if (redirect.has(via) || FINTI_MA_VERI.has(via)) continue;
      if (via.indexOf('/.netlify/') === 0) continue;

      const chiave = via;
      if (visti.has(chiave)) continue;
      visti.add(chiave);

      // relativo alla cartella del file che lo nomina
      const dentro = via.indexOf('/') === 0
        ? via.slice(1)
        : path.posix.join(path.posix.dirname(f), via);

      if (esiste(dentro)) continue;
      if (esiste(dentro + '.html')) continue;          // indirizzi puliti, senza .html
      if (redirect.has('/' + dentro)) continue;

      errore(f, 'porta a una pagina che non esiste: ' + m[1]);
    }
  }
}

/* ------------------------------------------------------------------ */
/* 1b. LA ROBA CHE NON DEVE STARE ONLINE                               */
/*                                                                      */
/* ⚠️ `publish = "."` pubblica TUTTA la cartella, non solo le pagine.   */
/*    Il 18 agosto 2026 si e' scoperto che chiunque poteva scaricare     */
/*    CLAUDE.md, lo schema del database, il codice delle funzioni e un   */
/*    csv con nomi, telefoni ed email di imprese vere. Le chiavi no      */
/*    (stanno nelle variabili di Netlify), ma tutto il resto si'.        */
/*                                                                      */
/*    Si chiude con delle regole in netlify.toml che rispondono 404.     */
/*    Questo controllo guarda che quell'elenco resti COMPLETO: se        */
/*    domani nasce una cartella o un file da tenere fuori e nessuno lo   */
/*    aggiunge, la pubblicazione si ferma invece di metterlo a vista.    */
/*                                                                      */
/*    ⚠️ La regola deve avere tutte e tre le cose: status 404, force     */
/*    true e una pagina esistente. Senza `force` Netlify serve il file   */
/*    vero e la regola non fa NIENTE — sembra chiusa e non lo e'.        */
/* ------------------------------------------------------------------ */
const CARTELLE_PRIVATE = ['sql', 'tools', 'netlify', 'supabase', 'docs', 'backup'];
const CODE_PRIVATE     = ['.md', '.sql', '.csv', '.py', '.txt', '.json'];
/* Questi hanno un'estensione da tenere fuori ma sono fatti apposta per
   stare online: sono i file che leggono Google e i motori. */
/* ⚠️ 23 agosto 2026 — manifest.json e' entrato in questo elenco.
   E' un .json, e i .json qui sono roba da tenere fuori; ma questo e'
   proprio il file che il telefono legge per trasformare il gestionale in
   un'icona sulla schermata Home. Se lo chiudiamo con un 404, l'icona non
   si puo' piu' aggiungere. Dentro non c'e' niente di riservato: nome,
   colori e i disegni delle icone. */
/* ⚠️ 19 set 2026 — c670...040.txt e' la chiave di IndexNow, il campanello
   che avvisa Bing quando pubblichiamo. Dentro c'e' solo la chiave, che non
   e' un segreto: serve a dimostrare che il sito e' nostro, e Bing la deve
   poter leggere. Se si cambia chiave, va cambiato anche questo nome e
   quello dentro tools/indexnow.js. */
/* ⚠️ 29 set 2026 — manifest-noleggio.json: lo stesso del manifest.json, per il
   Noleggio (icona sulla schermata Home). Senza questa riga il controllo lo
   scambiava per un file privato e fermava la pubblicazione. */
/* ⚠️ 10 nov 2026 — manifest-operaio.json: l'icona dell'app dell'operaio. */
/* ⚠️ 20 nov 2026 — manifest-operaio-studio.json: la stessa app, col nome «Studio» per i collaboratori di uno studio tecnico (js/op-studio.js). */
/* ⚠️ 15 nov 2026 — manifest-sito.json: l'icona dell'app di tutto il sito (TrovaImpresa sul telefono). */
const PUBBLICI_APPOSTA = new Set(['robots.txt', 'ads.txt', 'llms.txt', 'manifest.json', 'manifest-noleggio.json', 'manifest-operaio.json', 'manifest-operaio-studio.json', 'manifest-sito.json',
                                  'c670fbe9c5c6a2205488dd36e94bd040.txt']);
/* Attrezzi da riga di comando: non li carica nessuna pagina, ma hanno
   l'estensione .js come i file veri del sito, quindi vanno detti a mano. */
const ATTREZZI_PRIVATI = ['genera-imprese-citta.js', 'genera-seo-pagine.js'];

function rinviiChiusi(){
  /* Restituisce gli indirizzi che netlify.toml chiude DAVVERO:
     status 404 + force true + una pagina che esiste. */
  const chiusi = new Set();
  if (!esiste('netlify.toml')) return chiusi;
  const blocchi = leggi('netlify.toml').split('[[redirects]]').slice(1);
  for (const b of blocchi){
    const da = (b.match(/from\s*=\s*"([^"]+)"/) || [])[1];
    const a  = (b.match(/to\s*=\s*"([^"]+)"/) || [])[1];
    const st = (b.match(/status\s*=\s*(\d+)/) || [])[1];
    const fz = /force\s*=\s*true/.test(b);
    if (!da || !a || st !== '404' || !fz) continue;
    const meta = a.replace(/^\//, '');
    if (!esiste(meta)) continue;
    chiusi.add(da);
  }
  return chiusi;
}

function controllaRobaPrivata(){
  if (!esiste('netlify.toml')) return;
  const chiusi = rinviiChiusi();
  const scoperti = [];

  for (const c of CARTELLE_PRIVATE){
    if (!esiste(c)) continue;                       // la cartella non c'e': niente da chiudere
    if (!chiusi.has('/' + c + '/*')) scoperti.push('/' + c + '/*');
  }

  let voci = [];
  try { voci = fs.readdirSync(RADI, { withFileTypes: true }); } catch(e){ voci = []; }
  for (const v of voci){
    if (!v.isFile()) continue;
    if (v.name.startsWith('.')) continue;           // .gitignore e compagnia: Netlify non li serve
    if (PUBBLICI_APPOSTA.has(v.name)) continue;
    const daChiudere = CODE_PRIVATE.some(e => v.name.toLowerCase().endsWith(e))
                       || ATTREZZI_PRIVATI.indexOf(v.name) >= 0;
    if (!daChiudere) continue;
    if (!chiusi.has('/' + v.name)) scoperti.push('/' + v.name);
  }

  if (scoperti.length)
    errore('netlify.toml',
      'questa roba finirebbe online e chiunque potrebbe scaricarla: ' + scoperti.join(' · ')
      + '. Va aggiunta come rinvio con status = 404 e force = true (vedi il blocco '
      + '"LA ROBA CHE NON DEVE STARE ONLINE" in netlify.toml)');
}

/* ------------------------------------------------------------------ */
/* 2. I BLOCCHI <script> CHE NON SI LEGGONO                            */
/*    Un errore di sintassi qui vuol dire pagina bianca.                */
/* ------------------------------------------------------------------ */
function controllaScript(){
  for (const f of tuttiIFile(['.html'])){
    let t;
    try { t = leggi(f); } catch(e){ continue; }
    const re = /<script([^>]*)>([\s\S]*?)<\/script>/gi;
    let m, n = 0;
    while ((m = re.exec(t)) !== null){
      const attr = m[1] || '', corpo = m[2] || '';
      n++;
      if (/\bsrc\s*=/.test(attr)) continue;
      if (/type\s*=\s*"[^"]*json/i.test(attr)) continue;     // lo schema si controlla dopo
      if (/type\s*=\s*"module"/i.test(attr)) continue;       // import/export: vm non li legge
      if (!corpo.trim()) continue;
      try { new vm.Script(corpo, { filename: f + ' (script ' + n + ')' }); }
      catch(e){ errore(f, 'il blocco <script> n.' + n + ' ha un errore di sintassi: ' + e.message); }
    }
  }
  for (const f of tuttiIFile(['.js'])){
    if (f.indexOf('node_modules') >= 0) continue;
    let t;
    try { t = leggi(f); } catch(e){ continue; }
    if (/^\s*(import|export)\s/m.test(t)) continue;
    try { new vm.Script(t, { filename: f }); }
    catch(e){ errore(f, 'errore di sintassi: ' + e.message); }
  }
}

/* ------------------------------------------------------------------ */
/* 2-bis. LE PAGINE TRONCATE                                           */
/*    ⛔ 5 SETTEMBRE 2026 — PERCHE' ESISTE.                            */
/*    `gestionale-config.html` e' finito ONLINE con uno <script> aperto */
/*    e mai chiuso: il browser si mangia tutto il resto del file come   */
/*    fosse codice, il blocco non gira, e sotto il titolo resta lo      */
/*    SCHERMO BIANCO. Il controllo qui sopra non poteva vederlo: il suo */
/*    motivo `<script...>...</script>` trova solo i blocchi CHIUSI, e   */
/*    uno aperto e mai chiuso per lui non esiste proprio.               */
/*                                                                      */
/*    Il modo giusto: si tolgono dal file tutti i blocchi CHIUSI, e si  */
/*    guarda se resta un `<script`. Se resta, quello e' aperto e basta. */
/*    ⚠️ Non si contano e basta le aperture contro le chiusure: un      */
/*    `<script>` scritto dentro un COMMENTO farebbe scattare un allarme */
/*    falso (succede davvero in offerta-lavoro.html).                   */
/* ------------------------------------------------------------------ */
function controllaPagineTroncate(){
  for (const f of tuttiIFile(['.html'])){
    let t;
    try { t = leggi(f); } catch(e){ continue; }

    // via i blocchi <script>...</script> completi: quello che resta e' aperto
    const resto = t.replace(/<script\b[\s\S]*?<\/script\s*>/gi, '');
    if (/<script\b/i.test(resto)){
      errore(f, 'c\'e\' uno <script> APERTO E MAI CHIUSO: il browser si mangia '
              + 'il resto del file e la pagina resta bianca. Il file e\' troncato: '
              + 'va ripreso dall\'ultima versione buona, non indovinato');
    }

    // ⛔ IL FILE FINISCE A META' TAG. Questo non e' un avviso, e' un errore:
    // un `<` senza il suo `>` vuol dire che la scrittura si e' interrotta a
    // meta'. E' cosi' che le →5← pagine di registrazione sono rimaste
    // tagliate dal →15← luglio al →5← settembre senza che nessuno se ne
    // accorgesse: il browser chiude i tag da solo, quindi la pagina sembra
    // sana. Guardo solo l'ULTIMO `<` del file: se dopo non c'e' un `>`,
    // il file e' monco. Non da' falsi allarmi sui pezzi di pagina (tipo
    // demo-arcade.html), che finiscono con un tag chiuso.
    const ultimo = t.lastIndexOf('<');
    if (ultimo > -1 && t.indexOf('>', ultimo) === -1){
      errore(f, 'il file FINISCE A META\' TAG (...' + t.slice(ultimo).trim().slice(0, 30)
              + '): la scrittura si e\' interrotta. Riprendilo dall\'ultima versione '
              + 'buona con  node tools/cerca-coda-buona.js  — non indovinare la coda');
    }

    // e la chiusura della pagina. Solo un avviso: una pagina senza </html>
    // il browser la chiude da sola e funziona lo stesso — ma e' il segno che
    // qualcosa e' stato tagliato, ed e' cosi' che si nasconde un file troncato.
    if (!/<\/html\s*>/i.test(t)){
      avviso(f, 'manca la chiusura </html>: la pagina funziona lo stesso, ma '
              + 'spesso vuol dire che il file e\' stato tagliato. Guardalo');
    }
  }
}

/* ------------------------------------------------------------------ */
/* 3. LO SCHEMA PER GOOGLE                                             */
/*    Un JSON rotto e Google butta via il riquadro senza dire niente.   */
/* ------------------------------------------------------------------ */
function controllaSchema(){
  for (const f of tuttiIFile(['.html'])){
    let t;
    try { t = leggi(f); } catch(e){ continue; }
    const re = /<script[^>]*type\s*=\s*"application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi;
    let m, n = 0;
    while ((m = re.exec(t)) !== null){
      n++;
      // ⚠️ articolo.html ha il riquadro VUOTO e lo riempie il codice quando
      //    la pagina si apre: un blocco vuoto non e' uno schema rotto.
      if (!m[1].trim()) continue;
      try { JSON.parse(m[1]); }
      catch(e){ errore(f, 'lo schema per Google n.' + n + ' non e\' JSON valido: ' + e.message); }
    }
  }
}

/* ------------------------------------------------------------------ */
/* 4. IL TESTO SOTTO I 13 PX, NEL GESTIONALE                           */
/*    Regola del progetto, scritta per la dislessia di chi lo usa.      */
/* ------------------------------------------------------------------ */
/* ⚠️ Oggi nel gestionale ci sono ancora 28 misure sotto i 13 px (il
   calendario, e qualche riga vecchia). Fermare la pubblicazione per quelle
   vorrebbe dire bloccare il sito fin da subito, e questo controllo verrebbe
   spento il giorno stesso. Quindi si fa un SOFFITTO: quelle di oggi si
   elencano fra gli avvisi, ma se il numero SALE la pubblicazione si ferma.
   Il difetto non si allarga mentre nessuno guarda, e il numero si abbassa
   a mano ogni volta che se ne sistema una. */
/* ⛔ 25 agosto 2026 — DA 28 A ZERO.
   Le ventotto erano venticinque in css/gestionale.css e tre in
   gestionale-app.html: la pastiglia di stato a 11 px, il cartellino sopra le
   foto a 9, il nome dell'operatore a 10, le intestazioni delle tabelle e la
   legenda dei reparti a 12, le etichette dentro il grafico a 11.
   Sono state sistemate tutte, quindi il soffitto adesso e' ZERO: da oggi la
   prima misura sotto i 13 px che entra nel gestionale FERMA la pubblicazione,
   invece di nascondersi in mezzo a ventisette gia' note. */
const TETTO_PICCOLI = 0;

function controllaMisure(){
  const trovati = [];
  for (const f of FILE_GESTIONALE){
    if (!esiste(f)) continue;
    leggi(f).split('\n').forEach((r, i) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(r)) return;            // commenti: non si vedono
      let m;
      const re = /font-size\s*:\s*([0-9]+(?:\.[0-9]+)?)(px|rem)/g;
      while ((m = re.exec(r)) !== null){
        const px = m[2] === 'rem' ? parseFloat(m[1]) * 16 : parseFloat(m[1]);
        if (px < 13) trovati.push(f + ' riga ' + (i+1) + ': ' + px + ' px');
      }
      const re2 = /font\s*:\s*[^;{}"']*?\b([0-9]+(?:\.[0-9]+)?)px/g;
      while ((m = re2.exec(r)) !== null){
        if (parseFloat(m[1]) < 13) trovati.push(f + ' riga ' + (i+1) + ': ' + m[1] + ' px');
      }
    });
  }
  if (trovati.length > TETTO_PICCOLI){
    errore('il gestionale',
      'i testi sotto i 13 px sono passati da ' + TETTO_PICCOLI + ' a ' + trovati.length +
      '. Quelli nuovi: ' + trovati.slice(TETTO_PICCOLI).join(' · '));
  } else if (trovati.length){
    avviso('il gestionale', trovati.length + ' testi sotto i 13 px, gia\' noti '
      + '(il tetto e\' ' + TETTO_PICCOLI + ': se ne sistemi qualcuno, abbassalo in tools/controllo-push.js)');
  }
}

/* ------------------------------------------------------------------ */
/* 5. LE FINESTRELLE PICCOLE SUI MODULI                                */
/*    Regola fissa di Alessio: i moduli vanno in openSheetGrande.       */
/* ------------------------------------------------------------------ */
function controllaFinestre(){
  const f = 'gestionale-app.html';
  if (!esiste(f)) return;
  /* 29 set 2026: il codice della pagina sta nei pezzi js/gest-*.js (PEZZI_GEST_CORE), si guarda insieme */
  const t = leggi(f) + PEZZI_GEST_CORE.map(p => esiste(p) ? '\n' + leggi(p) : '').join('');
  // solo le chiamate con il testo diretto: `openSheet(\`...`
  const quante = (t.match(/openSheet\(`/g) || []).length;
  if (quante > 1)
    errore(f, 'ci sono ' + quante + ' finestrelle piccole (openSheet) sui moduli: '
             + 'ne e\' ammessa una sola, la vista del giorno del calendario');
}

/* ------------------------------------------------------------------ */
/* 8. GLI AGGIORNAMENTI DEL DATABASE CHE NON SONO IN ELENCO            */
/*    19 settembre 2026                                                 */
/* ------------------------------------------------------------------ */
/* Il gestionale ha un controllo che mi avvisa se nel database manca un
   aggiornamento: js/fondatore.js manda l'elenco di quello che si aspetta
   (la variabile PROVE) e il database risponde con quello che non c'e'.
   Gira solo per me, una domanda sola, e il 19 settembre copriva 36 file
   sql su 36.

   Ha un punto debole solo, ed e' umano: quell'elenco lo aggiorno A MANO.
   Il giorno che scrivo un file sql nuovo e mi dimentico la sua riga, il
   controllo continua a dire «tutto a posto» — controllando una cosa in
   meno. Un guardiano che non sa di dover guardare una porta e' peggio di
   nessun guardiano, perche' ti fa stare tranquillo.

   Questo pezzo chiude quel buco: al push confronta l'elenco con la
   cartella sql/ e dice quello che manca.

   COSA FERMA LA PUBBLICAZIONE (sono sicuri, non sospetti):
     · un file sql che il gestionale NOMINA nei suoi messaggi, che crea
       davvero qualcosa nel database, e che in PROVE non c'e';
     · un file elencato in PROVE che nella cartella sql/ non esiste piu'.
   COSA E' SOLO UN AVVISO (potrebbe avere ragione il codice):
     · un file in elenco che crea piu' roba di quella controllata;
     · una riga di PROVE che quel file non crea (magari arriva da un altro
       file: e' il caso di promemoria.eliminato_il, che sta in PROVE sotto
       gest-cestino.sql ma nasce altrove. Vero e innocuo).

   ⚠️ SI GUARDA SOLO IL GESTIONALE. Il noleggio, il negozio e il pannello
      hanno i loro file sql e non passano da PROVE: metterli qui vorrebbe
      dire fermare la pubblicazione per una cosa che nessuno ha promesso
      di controllare. Se un giorno anche loro avranno il loro elenco, si
      aggiunge il loro nome qui sotto. */
const FILE_CHE_NOMINANO_SQL = [
  'gestionale-app.html',
  ...PEZZI_GEST_CORE,
  'js/fondatore.js',
  'js/cestino.js'
];

/* legge la variabile PROVE dentro js/fondatore.js senza far girare il file */
function elencoAtteso(){
  if (!esiste('js/fondatore.js')) return null;
  let t;
  try { t = leggi('js/fondatore.js'); } catch(e){ return null; }
  const m = t.match(/var\s+PROVE\s*=\s*(\{[\s\S]*?\n\s*\});/);
  if (!m) return null;
  try { return vm.runInNewContext('(' + m[1] + ')'); } catch(e){ return null; }
}

/* quello che un file sql crea davvero: colonne, tabelle, viste, funzioni */
function cosaCreaIlFile(testoSql){
  const fuori = new Set();
  let m;
  /* ⚠️ un ALTER TABLE puo' aggiungere PIU' colonne in una volta sola:
     «alter table x add column a, add column b, add column c;». Leggendo solo
     la prima si perdevano 54 colonne su 151 — fra cui promemoria.eliminato_il,
     che mi ha fatto scrivere la riga sbagliata la prima volta. Quindi si
     prende TUTTA l'istruzione, fino al punto e virgola, e dentro si cercano
     tutte le sue «add column». */
  const alt = /alter\s+table\s+(?:if\s+exists\s+)?(?:public\.)?"?([a-z0-9_]+)"?\b([\s\S]*?);/gi;
  while ((m = alt.exec(testoSql)) !== null){
    const tabella = m[1];
    const dentro = m[2];
    const col = /add\s+column\s+(?:if\s+not\s+exists\s+)?"?([a-z0-9_]+)"?/gi;
    let c;
    while ((c = col.exec(dentro)) !== null) fuori.add(tabella + '.' + c[1]);
  }
  const tab = /create\s+table\s+(?:if\s+not\s+exists\s+)?(?:public\.)?"?([a-z0-9_]+)"?/gi;
  while ((m = tab.exec(testoSql)) !== null) if (m[1] !== 'if') fuori.add(m[1]);
  const vis = /create\s+(?:or\s+replace\s+)?view\s+(?:if\s+not\s+exists\s+)?(?:public\.)?"?([a-z0-9_]+)"?/gi;
  while ((m = vis.exec(testoSql)) !== null) fuori.add(m[1]);
  const fun = /create\s+(?:or\s+replace\s+)?function\s+(?:public\.)?"?([a-z0-9_]+)"?/gi;
  while ((m = fun.exec(testoSql)) !== null) fuori.add(m[1] + '()');
  return fuori;
}

/* Le due cose che un file sql crea ma che in PROVE NON devono esserci.
   Senza questo elenco, il controllo le segnalerebbe a ogni push: e un avviso
   finto ripetuto insegna a saltare gli avvisi — e' la regola di questo file. */
const FUORI_APPOSTA = {
  'gest_note.eliminato_il':
    'tolta il 9/8/2026: il cestino rompeva il salvataggio delle note del calendario (il perche\' sta in js/cestino.js)',
  'nol_mezzi.eliminato_il':
    'quella tabella non esiste piu\' dal 4/9/2026: l\'anagrafica dei mezzi e\' una sola (sql/mezzi-una-lista-sola.sql)'
};

function controllaAggiornamentiDatabase(){
  const PROVE = elencoAtteso();
  if (!PROVE){
    /* non si ferma niente: se il file cambia forma, il controllo si tira
       indietro e lo dice. Un controllo che non sa leggere non ha il
       diritto di bloccare una pubblicazione. */
    avviso('js/fondatore.js', 'non riesco a leggere l\'elenco PROVE: il controllo degli aggiornamenti del database non ha girato');
    return;
  }

  /* 1. i file sql che il gestionale nomina nei suoi messaggi */
  const nominati = new Set();
  const suoi = FILE_CHE_NOMINANO_SQL.slice();
  for (const f of tuttiIFile(['.js'])) if (/^js\/gest-/.test(f)) suoi.push(f);
  for (const f of suoi){
    if (!esiste(f)) continue;
    let t;
    try { t = leggi(f); } catch(e){ continue; }
    (t.match(/sql\/[A-Za-z0-9_.-]+\.sql/g) || []).forEach(s => {
      const nome = s.slice(4);
      /* i nomi finti negli esempi dei commenti non esistono nella cartella:
         si scartano da soli, senza un elenco di eccezioni da mantenere */
      if (esiste('sql/' + nome)) nominati.add(nome);
    });
  }

  /* 2. un file nominato che crea qualcosa e non e' in elenco: si ferma */
  const inElenco = new Set(Object.keys(PROVE));
  const scoperti = [];
  for (const nome of nominati){
    if (inElenco.has(nome)) continue;
    let t;
    try { t = leggi('sql/' + nome); } catch(e){ continue; }
    const crea = cosaCreaIlFile(t);
    if (crea.size) scoperti.push(nome + ' (crea ' + [...crea].slice(0, 4).join(', ')
                                + (crea.size > 4 ? ', …' : '') + ')');
  }
  if (scoperti.length)
    errore('js/fondatore.js',
      'questi file sql sono nominati dal gestionale ma NON sono in PROVE, quindi nessuno controlla che siano stati eseguiti: '
      + scoperti.join(' · ') + ' — aggiungi una riga per ognuno.');

  /* 3. un file in elenco che non esiste piu': si ferma */
  const spariti = [...inElenco].filter(n => !esiste('sql/' + n));
  if (spariti.length)
    errore('js/fondatore.js',
      'PROVE elenca file sql che nella cartella sql/ non ci sono: ' + spariti.join(', '));

  /* 4. copertura parziale e righe orfane: solo avvisi */
  for (const nome of inElenco){
    if (!esiste('sql/' + nome)) continue;
    let t;
    try { t = leggi('sql/' + nome); } catch(e){ continue; }
    const crea = cosaCreaIlFile(t);
    const controllati = new Set(String(PROVE[nome] || '').split(/\s+/).filter(Boolean));
    const fuori = [...crea].filter(x => !controllati.has(x) && !FUORI_APPOSTA[x]);
    if (fuori.length)
      avviso('js/fondatore.js', nome + ': crea anche ' + fuori.join(', ')
             + ' — in PROVE non ci sono (se servono al gestionale, aggiungili)');
    const orfane = [...controllati].filter(x => !crea.has(x));
    if (orfane.length)
      avviso('js/fondatore.js', nome + ': in PROVE c\'è ' + orfane.join(', ')
             + ' ma questo file non le crea (arrivano da un altro file? controlla)');
  }
}

/* ------------------------------------------------------------------ */
/* AVVISI — si leggono, non fermano niente                             */
/* ------------------------------------------------------------------ */
function guardaGliAccenti(){
  const parole = ['e','puo','piu','perche','gia','cosi','sara','cioe','pero','citta',
                  'qualita','verita','novita','liberta','potra','dara','fara','avra'];
  const re = new RegExp('>\\s*[^<>]*?(?:^|[\\s(«"])(' + parole.join('|') + ")'(?=[\\s.,;:!?])", 'i');
  for (const f of tuttiIFile(['.html'])){
    let t;
    try { t = leggi(f); } catch(e){ continue; }
    let n = 0;
    t.split('\n').forEach(r => { if (re.test(r)) n++; });
    if (n) avviso(f, n + ' righe con un accento scritto con l\'apostrofo (guardale)');
  }
}

/* ------------------------------------------------------------------ */
function main(){
  const t0 = Date.now();
  controllaLink();
  controllaDoveVannoIRinvii();
  controllaRobaPrivata();
  controllaScript();
  controllaPagineTroncate();
  controllaSchema();
  controllaMisure();
  controllaFinestre();
  controllaAggiornamentiDatabase();
  guardaGliAccenti();

  const secondi = ((Date.now() - t0) / 1000).toFixed(1);
  console.log('');
  console.log('='.repeat(70));
  console.log('CONTROLLO PRIMA DI PUBBLICARE — ' + secondi + ' secondi');
  console.log('='.repeat(70));

  if (avvisi.length){
    console.log('');
    console.log('DA GUARDARE (non ferma la pubblicazione): ' + avvisi.length);
    avvisi.slice(0, 40).forEach(a => console.log('  · ' + a.file + ' — ' + a.cosa));
    if (avvisi.length > 40) console.log('  · ...e altri ' + (avvisi.length - 40));
  }

  if (!errori.length){
    console.log('');
    console.log('Tutto a posto: il sito puo\' andare online.');
    console.log('='.repeat(70));
    return 0;
  }

  console.log('');
  console.log('⛔ LA PUBBLICAZIONE SI FERMA — ' + errori.length + ' cose rotte:');
  console.log('');
  const perFile = {};
  errori.forEach(e => { (perFile[e.file] = perFile[e.file] || []).push(e.cosa); });
  Object.keys(perFile).sort().forEach(f => {
    console.log('  ' + f);
    perFile[f].forEach(c => console.log('      ' + c));
  });
  console.log('');
  console.log('Il sito online NON e\' cambiato: e\' rimasto quello di prima.');
  console.log('='.repeat(70));
  return 1;
}

process.exit(main());
