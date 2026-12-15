// js/spazi-elenco.js
// ============================================================================
// L'ELENCO UNICO DEGLI SPAZI PUBBLICITARI  —  8 settembre 2026
// ============================================================================
//
// QUESTO FILE E' L'UNICO POSTO dove e' scritto quale cartello va in quale
// pagina. Il listino (pubblicita.html) e le pagine che mostrano i cartelli
// leggono tutte da qui. Se una cosa non e' scritta qui dentro, non esiste.
//
// PERCHE' ESISTE
// Il 7 settembre 2026 un cliente (Service House, Torino) ha comprato lo
// spazio "imprese-dx" e il suo cartello e' finito in 161 pagine sbagliate,
// mentre nella pagina dove doveva stare non c'era. Il motivo: nessuno aveva
// mai scritto da nessuna parte dove andasse ogni spazio. Lo decideva una riga
// incollata a mano dentro l'HTML, pagina per pagina. Bastava copiare una
// pagina vecchia per copiare anche l'errore.
//
// LE REGOLE
// 1. Gli spazi sono 10 e sono questi. Non se ne inventano di nuovi: il
//    listino e i pagamenti Stripe sono costruiti su questi.
// 2. Ogni spazio dice in QUALI pagine si vede. Se si vede in due posti, qui
//    ci sono due righe: cosi' il listino lo puo' dire al cliente invece di
//    nasconderglielo.
// 3. Chi mostra i cartelli chiede a questo file "cosa va nella mia pagina?"
//    e non lo decide da solo.
//
// COME SI CAMBIA
// Per spostare un cartello da una pagina all'altra si cambia SOLO questo
// file. Non si tocca l'HTML delle pagine.
// ============================================================================

(function () {
  'use strict';

  /* 22 set 2026 — IL REGALO DELLE GUIDE.
     Ogni spazio comprato esce ANCHE di lato alle guide, al blog e ai bandi,
     a chi le legge da quella citta'. Non e' uno spazio in piu' da comprare:
     e' compreso. La frase sta qui una volta sola e finisce in fondo a ogni
     riga del listino, cosi' non si puo' dimenticare di dirlo a qualcuno. */
  var REGALO = ' \u2014 e in regalo anche di lato alle guide e al blog, a chi legge dalla tua citt\u00e0';

  // --- le 4 fasce, dalla piu' cara alla piu' economica ----------------------
  // "dove" e' la frase che il CLIENTE legge nel listino: deve dire il vero,
  // compreso quando lo stesso cartello si vede in piu' di una pagina.
  var FASCE = {
    hero:       { nome: 'Hero — banner in alto', prezzo: 20, misura: 340, larga: 'A',
                  dove: 'In cima alla pagina della tua città' },
    imprese:    { nome: "Trova un'impresa",      prezzo: 17, misura: 270, larga: 'B',
                  dove: 'Nella pagina della tua città, di lato a «Cerchi idee per casa?», subito sotto la ricerca' },
    inserzioni: { nome: 'Inserzioni lavoro',     prezzo: 15, misura: 210, larga: 'C',
                  dove: 'Accanto alle offerte di lavoro e nella pagina della tua città' },
    guide:      { nome: 'Guide e costi',         prezzo: 13, misura: 311, larga: 'C',
                  dove: 'Nella pagina della tua città, accanto a «Ultime imprese iscritte»' },
    perche:     { nome: 'Perché TrovaImpresa',    prezzo: 10, misura: 264, larga: 'E',
                  dove: 'Nella pagina della tua città, a metà pagina' },
    profiloAlto:  { nome: 'Recensioni — cartello alto',  prezzo: 7, misura: 170, larga: 'C',
                  dove: 'Nelle schede delle imprese e nella pagina della tua città' },
    profiloBasso: { nome: 'Recensioni — cartello basso', prezzo: 5, misura: 170, larga: 'C',
                  dove: 'Nelle schede delle imprese e nella pagina della tua città' }
  };

  /* 27 nov 2026 — LE FASCE LARGHE (js/fasce-citta.js).
     Ogni spazio comprato esce ANCHE in una fascia larga dentro la pagina
     della citta', che si vede su computer, telefono e app. Quale fascia lo
     decide la fascia di prezzo (campo «larga» qui sopra). Il listino lo deve
     dire, se no il cliente clicca «Prendi questo spazio» sulla fascia grande
     e qui legge di un cartellino di lato: le due cose non coincidevano. */
  var LARGHE = {
    A: { dove: 'in cima alla pagina, sopra la ricerca', turno: false },
    B: { dove: 'sotto \u00abCerchi idee per casa?\u00bb', turno: false },
    C: { dove: 'pi\u00f9 in basso nella pagina', turno: true },
    // 15 dic 2026: la fascia E sta a meta' pagina, dove prima c'era «Perché scegliere»
    E: { dove: 'a met\u00e0 pagina', turno: false }
  };
  function fraseLarga(k) {
    var L = LARGHE[FASCE[k].larga];
    if (!L) return '';
    return 'In pi\u00f9 la fascia larga ' + FASCE[k].larga + ' ' + L.dove
      + (L.turno ? ', a turno con gli altri spazi della citt\u00e0' : '')
      + ': si vede anche sul telefono e nell\u2019app';
  }

  // --- dove si vede ogni spazio --------------------------------------------
  // pagina : il file. 'index.html' con citta:true vuol dire index.html?citta=X
  // dove   : la frase che legge il CLIENTE nel listino. Deve dire il vero.
  // ancora : a quale pezzo della pagina si aggancia (solo pagina citta')
  var SPAZI = [
    { id: 'hero-sx', fascia: 'hero', lato: 'Sinistra', pagine: [
      { pagina: 'index.html', citta: true, dove: 'In cima alla pagina della tua città, a sinistra', ancora: '.hero-inner', passo: 0 }
    ]},
    { id: 'hero-dx', fascia: 'hero', lato: 'Destra', pagine: [
      { pagina: 'index.html', citta: true, dove: 'In cima alla pagina della tua città, a destra', ancora: '.hero-inner', passo: 0 }
    ]},

    { id: 'imprese-sx', fascia: 'imprese', lato: 'Sinistra', pagine: [
      { pagina: 'index.html', citta: true, dove: 'Nella pagina della tua città, accanto a «Cerchi idee per casa?», subito sotto la ricerca', ancora: '#le-idee', passo: 1 }
    ]},
    { id: 'imprese-dx', fascia: 'imprese', lato: 'Destra', pagine: [
      { pagina: 'index.html', citta: true, dove: 'Nella pagina della tua città, accanto a «Cerchi idee per casa?», subito sotto la ricerca', ancora: '#le-idee', passo: 1 }
    ]},

    // ATTENZIONE: questi due si vedono in DUE posti. Non e' un errore, e'
    // come funziona oggi — e adesso il listino lo dice al cliente.
    { id: 'inserzioni-sx', fascia: 'inserzioni', lato: 'Sinistra', pagine: [
      { pagina: 'offerte-lavoro.html', dove: 'Accanto alle offerte di lavoro della tua città' },
      { pagina: 'index.html', citta: true, dove: 'e nella pagina della tua città, accanto a «Prendi il tuo spazio»', ancora: '#registrati', passo: 2 }
    ]},
    { id: 'inserzioni-dx', fascia: 'inserzioni', lato: 'Destra', pagine: [
      { pagina: 'offerte-lavoro.html', dove: 'Accanto alle offerte di lavoro della tua città' },
      { pagina: 'index.html', citta: true, dove: 'e nella pagina della tua città, accanto a «Prendi il tuo spazio»', ancora: '#registrati', passo: 2 }
    ]},

    // 9 set 2026 — I QUATTRO POSTI CHE C'ERANO GIA' E NESSUNO POTEVA COMPRARE.
    // Erano disegnati in js/spazi-citta.js dentro LOC_EXTRA come locandine
    // informative: si vedevano ma non avevano nome, quindi niente listino,
    // niente prezzo, niente Stripe. Ora sono spazi veri come tutti gli altri.
    // Se nessuno li compra ci resta la locandina, esattamente come prima.
    { id: 'guide-sx', fascia: 'guide', lato: 'Sinistra', pagine: [
      { pagina: 'index.html', citta: true, dove: 'Nella pagina della tua città, accanto a «Ultime imprese iscritte»', ancora: '#ultime-imprese', passo: 3 }
    ]},
    { id: 'guide-dx', fascia: 'guide', lato: 'Destra', pagine: [
      { pagina: 'index.html', citta: true, dove: 'Nella pagina della tua città, accanto a «Ultime imprese iscritte»', ancora: '#ultime-imprese', passo: 3 }
    ]},

    { id: 'perche-sx', fascia: 'perche', lato: 'Sinistra', pagine: [
      { pagina: 'index.html', citta: true, dove: 'Nella pagina della tua città, a metà pagina', ancora: '#ti-spazio-meta', passo: 4 }
    ]},
    { id: 'perche-dx', fascia: 'perche', lato: 'Destra', pagine: [
      { pagina: 'index.html', citta: true, dove: 'Nella pagina della tua città, a metà pagina', ancora: '#ti-spazio-meta', passo: 4 }
    ]},

    { id: 'profilo-sx-1', fascia: 'profiloAlto', lato: 'Sinistra 1', pagine: [
      { pagina: 'profilo-impresa.html', dove: 'Nelle schede delle imprese della tua città' },
      { pagina: 'index.html', citta: true, dove: 'e nella pagina della tua città, accanto alle recensioni', ancora: '#ti-recensioni', passo: 5, pila: 0 }
    ]},
    { id: 'profilo-sx-2', fascia: 'profiloBasso', lato: 'Sinistra 2', pagine: [
      { pagina: 'profilo-impresa.html', dove: 'Nelle schede delle imprese della tua città' },
      { pagina: 'index.html', citta: true, dove: 'e nella pagina della tua città, accanto alle recensioni', ancora: '#ti-recensioni', passo: 5, pila: 1 }
    ]},
    { id: 'profilo-dx-1', fascia: 'profiloAlto', lato: 'Destra 1', pagine: [
      { pagina: 'profilo-impresa.html', dove: 'Nelle schede delle imprese della tua città' },
      { pagina: 'index.html', citta: true, dove: 'e nella pagina della tua città, accanto alle recensioni', ancora: '#ti-recensioni', passo: 5, pila: 0 }
    ]},
    { id: 'profilo-dx-2', fascia: 'profiloBasso', lato: 'Destra 2', pagine: [
      { pagina: 'profilo-impresa.html', dove: 'Nelle schede delle imprese della tua città' },
      { pagina: 'index.html', citta: true, dove: 'e nella pagina della tua città, accanto alle recensioni', ancora: '#ti-recensioni', passo: 5, pila: 1 }
    ]}
  ];

  // --- come si chiede qualcosa all'elenco -----------------------------------

  function nomeFilePagina() {
    var f = window.location.pathname.split('/').pop();
    if (!f || f.indexOf('.') < 0) f = 'index.html';   // "/" e "/citta" -> index
    return f;
  }

  function haCitta() {
    return !!(new URLSearchParams(window.location.search).get('citta') || '').trim();
  }

  // Gli spazi che vanno nella pagina in cui stiamo adesso.
  // Restituisce [{ id, fascia, lato, prezzo, misura, ancora, passo, pila }]
  function diQuestaPagina() {
    var file = nomeFilePagina(), conCitta = haCitta(), out = [];
    SPAZI.forEach(function (s) {
      s.pagine.forEach(function (p) {
        if (p.pagina !== file) return;
        if (p.citta && !conCitta) return;      // index.html senza ?citta= = home nazionale
        if (!p.citta && conCitta && file === 'index.html') return;
        out.push({
          id: s.id, fascia: s.fascia, lato: s.lato,
          prezzo: FASCE[s.fascia].prezzo, misura: FASCE[s.fascia].misura,
          ancora: p.ancora || null, passo: p.passo === undefined ? null : p.passo,
          pila: p.pila === undefined ? -1 : p.pila
        });
      });
    });
    return out;
  }

  // Solo gli id, per chi deve interrogare il database.
  function idDiQuestaPagina() {
    return diQuestaPagina().map(function (s) { return s.id; });
  }

  // La frase da mostrare al cliente nel listino: tutte le pagine dove si vedra'.
  function doveSiVede(id) {
    var s = null;
    SPAZI.forEach(function (x) { if (x.id === id) s = x; });
    if (!s) return '';
    return s.pagine.map(function (p) { return p.dove; }).join(', ');
  }

  function fasciaDi(id) {
    var s = null;
    SPAZI.forEach(function (x) { if (x.id === id) s = x; });
    return s ? FASCE[s.fascia] : null;
  }

  function prezzoDi(id) { var f = fasciaDi(id); return f ? f.prezzo : null; }
  function misuraDi(id) { var f = fasciaDi(id); return f ? f.misura : 260; }

  function latoDi(id) {
    var s = null;
    SPAZI.forEach(function (x) { if (x.id === id) s = x; });
    return s ? s.lato : id;
  }

  function nomeFascia(id) { var f = fasciaDi(id); return f ? f.nome : id; }

  // Le 4 fasce per il listino, ognuna coi suoi spazi.
  function perIlListino() {
    var ordine = ['hero', 'imprese', 'inserzioni', 'guide', 'perche', 'profiloAlto', 'profiloBasso'], out = [];
    ordine.forEach(function (k) {
      var ids = SPAZI.filter(function (s) { return s.fascia === k; })
                     .map(function (s) { return s.id; });
      out.push({
        chiave: k, nome: FASCE[k].nome, prezzo: FASCE[k].prezzo,
        misura: FASCE[k].misura, spazi: ids,
        larga: FASCE[k].larga, fraseLarga: fraseLarga(k),
        desc: FASCE[k].dove + '. ' + fraseLarga(k) + REGALO
      });
    });
    return out;
  }

  /* 1 dic 2026 — I 3 PACCHETTI (scelta di Alex del 30 nov).
     Al cliente si mostrano 3 scelte chiare invece di 14 posizioni. Ogni
     pacchetto e' UNA fascia che esiste gia' (stessi spazi, stessi prezzi,
     stesso Stripe): cambia solo come si presenta. Il lato (sinistra/destra)
     non lo sceglie il cliente: prende quello libero nella sua citta'.
     «riga» = quale riga del disegnino si colora (0 = in cima). */
  var PACCHETTI = [
    { chiave: 'piccolo', nome: 'Piccolo', fascia: 'profiloBasso', riga: 3,
      dove: 'Accanto alle recensioni delle imprese',
      telefono: 'Sul telefono: in una fascia larga, a turno' },
    { chiave: 'medio', nome: 'Medio', fascia: 'perche', riga: 2, consigliato: true,
      dove: 'A metà pagina, accanto alla fascia larga',
      telefono: 'Sul telefono: fascia larga a metà pagina' },
    { chiave: 'grande', nome: 'Grande', fascia: 'hero', riga: 0,
      dove: 'In cima alla pagina della tua città',
      telefono: 'Sul telefono: fascia larga in cima alla pagina' }
  ];
  function pacchetti() {
    return PACCHETTI.map(function (p) {
      return {
        chiave: p.chiave, nome: p.nome, riga: p.riga, consigliato: !!p.consigliato,
        dove: p.dove, telefono: p.telefono, fascia: p.fascia,
        prezzo: FASCE[p.fascia].prezzo,
        spazi: SPAZI.filter(function (s) { return s.fascia === p.fascia; })
                    .map(function (s) { return s.id; })
      };
    });
  }
  // Il pacchetto di uno spazio (o null se lo spazio non sta in un pacchetto)
  function pacchettoDi(id) {
    var f = null;
    SPAZI.forEach(function (x) { if (x.id === id) f = x.fascia; });
    var p = null;
    PACCHETTI.forEach(function (x) { if (x.fascia === f) p = x; });
    return p ? p.nome : null;
  }

  window.SPAZI_TI = {
    aggiornato: '2026-12-01',
    pacchetti: pacchetti,
    pacchettoDi: pacchettoDi,
    LARGHE: LARGHE,
    larghaDi: function (id) { var f = fasciaDi(id); return f ? f.larga : null; },
    FASCE: FASCE,
    SPAZI: SPAZI,
    diQuestaPagina: diQuestaPagina,
    idDiQuestaPagina: idDiQuestaPagina,
    doveSiVede: doveSiVede,
    prezzoDi: prezzoDi,
    misuraDi: misuraDi,
    latoDi: latoDi,
    nomeFascia: nomeFascia,
    perIlListino: perIlListino,
    nomeFilePagina: nomeFilePagina
  };
})();
