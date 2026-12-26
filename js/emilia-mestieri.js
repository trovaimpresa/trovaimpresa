/* js/emilia-mestieri.js — 26 dic 2026: CHI CHIAMARE quando Emilia guarda la foto del cliente.
   Un posto solo, letto dal pannello (js/pannello-cliente-emilia.js) e dal server (emilia-consiglia.mjs).
   chiave: [ti serve…, titolo dell'elenco, voci dei mestieri come sono scritte nelle iscrizioni, voce del modulo «Tipo di lavoro»]
   ⛔ Le voci sono confrontate intere da cliente_cerca: vanno scritte lettera per lettera. */
(function (dove) {
  var M = {
    idraulico: ['un idraulico', 'Idraulici', ['Idraulica'], 'Idraulica'],
    caldaista: ['un caldaista o un idraulico', 'Caldaisti e idraulici', ['Climatizzazione / Caldaie', 'Idraulica'], 'Climatizzazione / Caldaie'],
    clima: ['un tecnico dei condizionatori', 'Tecnici dei condizionatori', ['Climatizzazione / Caldaie'], 'Climatizzazione / Caldaie'],
    elettricista: ['un elettricista', 'Elettricisti', ['Impianti elettrici'], 'Impianti elettrici'],
    antennista: ['un antennista', 'Antennisti e allarmi', ['Antennista / Allarmi'], 'Antennista / Allarmi'],
    elettrodomestici: ['un tecnico degli elettrodomestici', 'Tecnici degli elettrodomestici', ['Riparazione elettrodomestici'], 'Riparazione elettrodomestici'],
    fotovoltaico: ['un tecnico del fotovoltaico', 'Tecnici del fotovoltaico', ['Fotovoltaico / Pannelli solari'], 'Fotovoltaico / Pannelli solari'],
    muratore: ['un muratore', 'Muratori', ['Edilizia / Muratura', 'Muratura e strutture', 'Ristrutturazione', 'Ristrutturazione completa', 'Manutenzione edifici', 'Intonacatore'], 'Edilizia / Muratura'],
    ristrutturazione: ['un\u2019impresa edile', 'Imprese edili', ['Ristrutturazione', 'Ristrutturazione completa', 'Edilizia / Muratura', 'Muratura e strutture', 'Costruzione nuova', 'Manutenzione edifici'], 'Ristrutturazione completa'],
    imbianchino: ['un imbianchino', 'Imbianchini', ['Pittura e tinteggiatura'], 'Pittura e tinteggiatura'],
    piastrellista: ['un piastrellista', 'Piastrellisti', ['Pavimenti e piastrelle'], 'Pavimenti e piastrelle'],
    cartongessista: ['un cartongessista', 'Cartongessisti', ['Cartongesso'], 'Cartongesso'],
    tetto: ['chi ripara i tetti', 'Chi ripara i tetti', ['Coperture / Tetti', 'Coperture e tetti', 'Impermeabilizzazione'], 'Coperture / Tetti'],
    cappotto: ['chi fa facciate e cappotti', 'Facciate e cappotti', ['Cappotti termici / Isolamento', 'Facciate e cappotto termico'], 'Cappotti termici / Isolamento'],
    infissi: ['un serramentista', 'Serramentisti', ['Serramenti / Infissi'], 'Serramenti / Infissi'],
    vetraio: ['un vetraio', 'Vetrai', ['Vetraio'], 'Vetraio'],
    fabbro: ['un fabbro', 'Fabbri', ['Fabbro / Cancelli / Recinzioni'], 'Fabbro / Cancelli / Recinzioni'],
    falegname: ['un falegname', 'Falegnami', ['Falegnameria', 'Carpentiere'], 'Falegnameria'],
    tende: ['chi monta tende e zanzariere', 'Tende e zanzariere', ['Tende da sole / Zanzariere'], 'Tende da sole / Zanzariere'],
    marmista: ['un marmista', 'Marmisti', ['Marmi e pietre'], 'Marmi e pietre'],
    stufe: ['chi ripara stufe e camini', 'Stufe e camini', ['Stufe e camini', 'Spurghi / Spazzacamino'], 'Spurghi / Spazzacamino'],
    giardiniere: ['un giardiniere', 'Giardinieri', ['Giardinaggio / Esterni'], 'Giardinaggio / Esterni'],
    spurghi: ['chi fa gli spurghi', 'Spurghi', ['Spurghi / Spazzacamino'], 'Spurghi / Spazzacamino'],
    pulizie: ['chi fa pulizie e disinfestazioni', 'Pulizie e disinfestazioni', ['Pulizie / Disinfestazioni'], 'Pulizie / Disinfestazioni'],
    sgomberi: ['chi fa sgomberi e traslochi', 'Sgomberi e traslochi', ['Sgomberi / Traslochi'], 'Sgomberi / Traslochi'],
    scavi: ['chi fa gli scavi', 'Movimento terra', ['Movimento terra', 'Demolizione', 'Asfalti'], 'Edilizia / Muratura'],
    geometra: ['un geometra', 'Geometri', ['geometra'], ''],
    ingegnere: ['un ingegnere strutturale', 'Ingegneri', ['ingegnere_strutturale', 'ingegnere_civile'], ''],
    architetto: ['un architetto', 'Architetti', ['architetto', 'interior_designer', 'arredatore'], '']
  };
  /* la prima cosa da fare se c'e' un pericolo: frasi NOSTRE, il modello sceglie solo la chiave */
  var PERICOLI = {
    gas: 'Se senti odore di gas: non accendere niente, apri le finestre, esci e chiama il 115.',
    corrente: 'Non toccarlo. Se puoi farlo senza rischi, stacca la corrente dal quadro.',
    acqua: 'Chiudi il rubinetto dell\u2019acqua. Se perde vicino a prese o fili, stacca anche la corrente dal quadro.',
    crollo: 'Stai lontano da quel punto. Se cade qualcosa o la crepa si allarga, esci e chiama il 115.'
  };
  dove.EmiliaMestieri = { M: M, PERICOLI: PERICOLI };
})(typeof window === 'undefined' ? module.exports : window);
