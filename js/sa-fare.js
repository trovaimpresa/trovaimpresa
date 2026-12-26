/* =====================================================================
   26 dic 2026 — «COSA SAI FARE»: marche e lavori particolari
   Un posto solo per le liste. Le usano «Modifica la tua pagina» (js/crea-profilo.js)
   e la scheda pubblica (js/scheda-nuova.js).
   Si salva in imprese.sa_fare = { marche: { caldaie: ['Vaillant'] , clima: ['*'] }, lavori: ['Muri a sassi'] }
   '*' = tutte le marche. Le marche si chiedono solo per le cose che si rompono o si installano.
   ⛔ «Lavora su queste marche» non vuol dire centro assistenza autorizzato: non scriverlo mai.
   ===================================================================== */
(function () {
  var COSE = {
    caldaie: ['Caldaie', ['Vaillant', 'Ariston', 'Immergas', 'Baxi', 'Beretta', 'Riello', 'Ferroli', 'Bosch', 'Viessmann', 'Hermann Saunier Duval', 'Sime', 'Unical']],
    clima: ['Condizionatori', ['Daikin', 'Mitsubishi Electric', 'Samsung', 'LG', 'Panasonic', 'Hisense', 'Haier', 'Toshiba', 'Fujitsu', 'Midea', 'Argo', 'Olimpia Splendid']],
    scaldabagni: ['Scaldabagni', ['Ariston', 'Vaillant', 'Rinnai', 'Ferroli', 'Baxi', 'Beretta', 'Immergas', 'Bosch']],
    pellet: ['Stufe a pellet', ['Edilkamin', 'MCZ', 'Palazzetti', 'Piazzetta', 'Extraflame', 'Thermorossi', 'Ravelli', 'Cadel']],
    pompe: ['Pompe e autoclavi', ['Grundfos', 'DAB', 'Lowara', 'Pedrollo', 'Calpeda', 'Ebara', 'Wilo']],
    bagno: ['Rubinetti e sanitari', ['Grohe', 'Ideal Standard', 'Geberit', 'Hansgrohe', 'Pozzi Ginori', 'Paffoni', 'Nobili', 'Duravit']],
    elettrodomestici: ['Lavatrici, forni e frigoriferi', ['Bosch', 'Whirlpool', 'Indesit', 'Hotpoint', 'Candy', 'Electrolux', 'AEG', 'Samsung', 'LG', 'Miele', 'Siemens', 'Beko', 'Haier', 'Smeg']],
    prese: ['Prese, interruttori e quadri', ['BTicino', 'Vimar', 'Gewiss', 'ABB', 'Schneider Electric', 'Legrand', 'Hager']],
    citofoni: ['Citofoni', ['BTicino', 'Urmet', 'Comelit', 'Vimar Elvox', 'Fermax']],
    cancelli: ['Cancelli automatici', ['FAAC', 'Came', 'Nice', 'BFT', 'Beninca', 'Ditec', 'Roger']],
    allarmi: ['Allarmi e telecamere', ['Ajax', 'Bentel', 'Hikvision', 'Dahua', 'Inim', 'Ksenia', 'Tecnoalarm']],
    solare: ['Fotovoltaico', ['SolarEdge', 'Huawei', 'Fronius', 'SMA', 'Enphase', 'ZCS Azzurro', 'Sungrow', 'Growatt']],
    tettofin: ['Finestre per tetti', ['Velux', 'Fakro', 'Roto']],
    serrature: ['Serrature e porte blindate', ['Cisa', 'Mottura', 'Dierre', 'Iseo', 'Yale', 'Securemme', 'Gardesa']],
    tapparelle: ['Tapparelle e tende a motore', ['Somfy', 'Nice', 'Came', 'FAAC', 'Bubendorff']],
    irrigazione: ['Irrigazione', ['Rain Bird', 'Hunter', 'Gardena', 'Claber', 'Toro']]
  };
  var LAVORI = {
    edile: ['Muri a sassi', 'Mattoni a vista', 'Archi e volte', 'Muri a secco', 'Camini', 'Canne fumarie', 'Forni a legna', 'Scale in muratura', 'Aperture nei muri portanti', 'Umidità nei muri', 'Case antiche', 'Rinforzo antisismico'],
    tetti: ['Tetti in legno', 'Coppi vecchi recuperati', 'Tetti in pietra', 'Gronde in rame', 'Linee vita', 'Infiltrazioni dal tetto'],
    impermeabile: ['Terrazzi che perdono', 'Terrazzi senza togliere le piastrelle', 'Cantine umide', 'Piscine'],
    cappotto: ['Cappotto interno', 'Cappotto in sughero', 'Facciate antiche', 'Lavori su fune', 'Balconi da ripristinare'],
    pavimenti: ['Mosaico', 'Cementine', 'Cotto antico', 'Marmo da lucidare', 'Lastre grandi', 'Parquet a spina', 'Parquet da levigare', 'Resina', 'Microcemento'],
    pittura: ['Stucco veneziano', 'Marmorino', 'Pittura a calce', 'Muffa', 'Decorazioni a mano', 'Persiane e legno', 'Ringhiere', 'Carta da parati'],
    cartongesso: ['Controsoffitti curvi', 'Librerie su misura', 'Velette con luci', 'Pareti antirumore', 'Pareti per il bagno'],
    idraulico: ['Ricerca perdite', 'Tubi vecchi da cambiare', 'Riscaldamento a pavimento', 'Bagno per disabili', 'Scarichi otturati', 'Addolcitori', 'Piscine'],
    clima: ['Canalizzati', 'Pompe di calore', 'Ricarica gas', 'Lavaggio e pulizia'],
    elettrico: ['Impianti vecchi da rifare', 'Casa domotica', 'Colonnine auto', 'Luci LED su misura', 'Luci da giardino', 'Quadri industriali', 'Ricerca guasti'],
    allarmi: ['Antenne condominiali', 'Telecamere', 'Rete internet in casa'],
    elettrodomestici: ['Lavastoviglie', 'Asciugatrici', 'Piani a induzione', 'Cappe da cucina', 'Elettrodomestici da incasso', 'Congelatori', 'Ricarica gas dei frigoriferi', 'Schede elettroniche'],
    solare: ['Batterie di accumulo', 'Pulizia pannelli', 'Impianti vecchi da riparare'],
    infissi: ['Persiane vecchie', 'Finestre antiche in legno', 'Finestre ad arco', 'Inferriate', 'Verande', 'Porte blindate'],
    vetro: ['Vetri rotti', 'Box doccia su misura', 'Parapetti in vetro', 'Vetrate artistiche'],
    tende: ['Tende a motore', 'Pergole', 'Zanzariere su misura', 'Cambio telo'],
    fabbro: ['Ferro battuto', 'Porte bloccate', 'Scale in ferro', 'Cancelli su misura', 'Ringhiere antiche', 'Soppalchi in ferro'],
    legno: ['Mobili antichi', 'Porte antiche', 'Scale in legno', 'Cucine su misura', 'Armadi a muro', 'Tarli'],
    marmi: ['Marmo da lucidare', 'Scale in marmo', 'Camini in pietra', 'Piani cucina'],
    giardino: ['Alberi alti', 'Muri a secco', 'Prato a rotoli', 'Laghetti', 'Palme', 'Siepi grandi'],
    terra: ['Posti stretti', 'Demolizioni', 'Fognature', 'Fosse biologiche', 'Rocce da rompere'],
    spurghi: ['Fosse biologiche', 'Canne fumarie', 'Scarichi otturati', 'Video ispezioni'],
    pulizie: ['Dopo il cantiere', 'Vetri alti', 'Case dopo un incendio', 'Vespe e calabroni', 'Topi', 'Tarli'],
    sgomberi: ['Pianoforti', 'Cantine piene', 'Scala esterna', 'Mobili antichi'],
    prof: ['Sanatorie difficili', 'Case antiche', 'Centri storici', 'Vincolo paesaggistico', 'Cambio d’uso', 'Dividere una casa in due', 'Successioni', 'Confini', 'Perizie per il tribunale', 'Case in legno', 'Barriere architettoniche', 'Bonus edilizi', 'Piccoli spazi', 'Immagini 3D']
  };
  /* stesse parole di netlify/functions/lib/mestieri-simili.js */
  var GRUPPI = [['edile', /ristruttur|edilizia|muratur|murator|costruzion|manutenzione edif|cottimist/], ['elettrico', /elettric/], ['allarmi', /antenn|allarm/], ['elettrodomestici', /elettrodomestic/], ['solare', /fotovolt|solari/], ['idraulico', /idraul/], ['clima', /climatizz|caldai|condizionator/], ['cappotto', /cappott|isolament|facciat/], ['pittura', /pittur|tinteggi|imbianc/], ['pavimenti', /paviment|piastrell|parquet/], ['tetti', /copertur|\btett[oi]\b|lattoner/], ['impermeabile', /impermeabil/], ['cartongesso', /cartongess/], ['infissi', /serrament|infiss|finestr/], ['vetro', /vetrai|\bvetr[io]\b/], ['tende', /tende|zanzar/], ['fabbro', /fabbr|cancell|recinzion/], ['legno', /falegnam/], ['marmi', /marm|pietr/], ['giardino', /giardin/], ['terra', /movimento terra|scav/], ['spurghi', /spurgh|spazzacamin/], ['pulizie', /puliz|disinfest/], ['sgomberi', /sgomber|trasloch/]];
  /* le cose che si propongono subito, mestiere per mestiere */
  var SUBITO = { idraulico: ['caldaie', 'scaldabagni', 'bagno', 'pompe', 'pellet'], clima: ['caldaie', 'clima', 'scaldabagni', 'pellet'], elettrico: ['prese', 'citofoni', 'cancelli', 'allarmi', 'clima', 'solare'], allarmi: ['allarmi', 'citofoni'], elettrodomestici: ['elettrodomestici'], solare: ['solare'], tetti: ['tettofin'], infissi: ['tapparelle', 'serrature', 'tettofin'], tende: ['tapparelle'], fabbro: ['serrature', 'cancelli'], giardino: ['irrigazione'] };
  function uno(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  function gruppi(d) {
    if (d.tipo === 'professionista') return ['prof'];
    var t = [d.mestiere].concat(Array.isArray(d.mestieri) ? d.mestieri : []).map(function (s) { return String(s || '').toLowerCase().replace(/_/g, ' '); });
    var g = GRUPPI.filter(function (x) { return t.some(function (s) { return x[1].test(s); }); }).map(function (x) { return x[0]; });
    return g.length ? g : ['edile'];
  }
  function tieni(v) { return uno((Array.isArray(v) ? v : []).filter(function (x) { return typeof x === 'string' && x.trim(); }).map(function (x) { return x.trim().slice(0, 40); })).slice(0, 40); }
  /* anche il server legge queste liste (emilia-consiglia.mjs: Emilia guarda la foto del cliente) */
  (typeof window === 'undefined' ? module.exports : window).SaFare = {
    COSE: COSE,
    tuttiLavori: uno([].concat.apply([], Object.keys(LAVORI).map(function (g) { return LAVORI[g]; }))),
    leggi: function (v) { v = v && typeof v === 'object' ? v : {}; var m = {}; Object.keys(COSE).forEach(function (k) { var a = tieni((v.marche || {})[k]); if (a.length) m[k] = a.indexOf('*') >= 0 ? ['*'] : a; }); return { marche: m, lavori: tieni(v.lavori) }; },
    cose: function (d) { return uno([].concat.apply([], gruppi(d).map(function (g) { return SUBITO[g] || []; }))); },
    lavori: function (d) { return uno([].concat.apply([], gruppi(d).map(function (g) { return LAVORI[g] || []; }))); }
  };
})();
