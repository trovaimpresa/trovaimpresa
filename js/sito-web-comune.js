/* =====================================================================
   4 dic 2026 — IL SITO WEB DELLE IMPRESE: le cose in comune
   La usano il questionario nei pannelli (js/sito-web-pannello.js) e lo
   stampo del sito (sito.html). Colori, prezzi e limiti stanno QUI e basta:
   se cambiano, cambiano in un posto solo.
   ===================================================================== */
(function () {
  /* 6 dic 2026: da 6 a 16 colori. Le prime 6 chiavi NON si toccano (siti gia' fatti). */
  window.SITO_COLORI = {
    blu:      { nome: 'Blu',      c1: '#0a2a4d', c2: '#e8733a' },
    rosso:    { nome: 'Rosso',    c1: '#7a1f14', c2: '#c9a227' },
    verde:    { nome: 'Verde',    c1: '#1f4d2e', c2: '#d9a13b' },
    grafite:  { nome: 'Grafite',  c1: '#2b2f36', c2: '#f2b705' },
    azzurro:  { nome: 'Azzurro',  c1: '#0b5c8a', c2: '#ff7a45' },
    terra:    { nome: 'Terra',    c1: '#5a3a22', c2: '#d98c3d' },
    notte:    { nome: 'Notte',    c1: '#141b2d', c2: '#d4a73c' },
    bordeaux: { nome: 'Bordeaux', c1: '#5c1a2b', c2: '#d18b47' },
    petrolio: { nome: 'Petrolio', c1: '#0f4c5c', c2: '#e36b3d' },
    bosco:    { nome: 'Bosco',    c1: '#24452f', c2: '#9bbf3f' },
    ardesia:  { nome: 'Ardesia',  c1: '#3d4b5c', c2: '#e8a33d' },
    mattone:  { nome: 'Mattone',  c1: '#8a3a24', c2: '#f0b44c' },
    oliva:    { nome: 'Oliva',    c1: '#4a5320', c2: '#d9822b' },
    prugna:   { nome: 'Prugna',   c1: '#4a2545', c2: '#e0a43a' },
    mare:     { nome: 'Mare',     c1: '#0e5e63', c2: '#f2a541' },
    cantiere: { nome: 'Cantiere', c1: '#1d1d1d', c2: '#f5c400' },
    /* 25 dic 2026 (secondo giro): altri 8 colori forti e 12 pastello, stesse regole di contrasto */
    cobalto:  { nome: 'Cobalto', c1: '#1746a2', c2: '#ffb52e' },
    viola:    { nome: 'Viola', c1: '#4b2a8c', c2: '#ff9f5a' },
    fucsia:   { nome: 'Fucsia', c1: '#8e1f5c', c2: '#ffa9c4' },
    rubino:   { nome: 'Rubino', c1: '#9b1c31', c2: '#f2c9a1' },
    smeraldo: { nome: 'Smeraldo', c1: '#0b6b4b', c2: '#f4c542' },
    ghiaccio: { nome: 'Ghiaccio', c1: '#12395b', c2: '#8fd6f5' },
    lime:     { nome: 'Lime', c1: '#1e2a22', c2: '#a8e05f' },
    fuoco:    { nome: 'Fuoco', c1: '#2a1a1a', c2: '#ff6a4a' },
    /* 25 dic 2026: 12 colori pastello (idea di Alex, foto approvate). c1 regge le scritte
       bianche (contrasto >= 5,7); c2 e' chiaro: non si usa MAI come scritta su bianco.
       ⚠️ COPIA in netlify/functions/sito-immagine.mjs */
    rosa:     { nome: 'Rosa', c1: '#8c4a5c', c2: '#f3c1cb', pastello: true },
    cipria:   { nome: 'Cipria', c1: '#8a5a50', c2: '#f0cdbf', pastello: true },
    pesca:    { nome: 'Pesca', c1: '#94503a', c2: '#ffcfb3', pastello: true },
    corallo:  { nome: 'Corallo', c1: '#a3434a', c2: '#ffb8ae', pastello: true },
    lavanda:  { nome: 'Lavanda', c1: '#5f5590', c2: '#cfc4ee', pastello: true },
    glicine:  { nome: 'Glicine', c1: '#7a4b86', c2: '#e3c2ea', pastello: true },
    polvere:  { nome: 'Polvere', c1: '#48648c', c2: '#bfd3ee', pastello: true },
    acqua:    { nome: 'Acqua', c1: '#2f6a7c', c2: '#b4dfe8', pastello: true },
    menta:    { nome: 'Menta', c1: '#2f6f66', c2: '#b5e3d3', pastello: true },
    salvia:   { nome: 'Salvia', c1: '#4f6b57', c2: '#c5dbc3', pastello: true },
    burro:    { nome: 'Burro', c1: '#7a6128', c2: '#f5e0a3', pastello: true },
    tortora:  { nome: 'Tortora', c1: '#6e5d55', c2: '#dfd0c4', pastello: true },
    confetto: { nome: 'Confetto', c1: '#9c3f6d', c2: '#f9c6dd', pastello: true },
    malva:    { nome: 'Malva', c1: '#6f4a68', c2: '#dcc3d8', pastello: true },
    lilla:    { nome: 'Lilla', c1: '#6a4fa3', c2: '#ddd0fa', pastello: true },
    pervinca: { nome: 'Pervinca', c1: '#4a55a0', c2: '#c8cff7', pastello: true },
    cielo:    { nome: 'Cielo', c1: '#1f6798', c2: '#bfe3fb', pastello: true },
    turchese: { nome: 'Turchese', c1: '#006d77', c2: '#86e3ea', pastello: true },
    pistacchio: { nome: 'Pistacchio', c1: '#55692a', c2: '#d6e6a8', pastello: true },
    limone:   { nome: 'Limone', c1: '#6d600f', c2: '#f8efa0', pastello: true },
    albicocca: { nome: 'Albicocca', c1: '#96521a', c2: '#ffd9a0', pastello: true },
    caramello: { nome: 'Caramello', c1: '#7f4d1c', c2: '#e9c08c', pastello: true },
    sabbia:   { nome: 'Sabbia', c1: '#77603c', c2: '#ecdcbb', pastello: true },
    perla:    { nome: 'Perla', c1: '#565f6b', c2: '#d8dee6', pastello: true }
  };
  /* 6 dic 2026: 4 scritture, file in /fonts (niente Google). Si sceglie in siti_imprese.aspetto.carattere */
  window.SITO_CARATTERI = {
    moderno:    { nome: 'Moderna',    tit: "'Inter'",  testo: "'Inter'",  peso: 800, file: ['inter-latin-400-normal', 'inter-latin-700-normal', 'inter-latin-800-normal'] },
    robusto:    { nome: 'Robusta',    tit: "'Oswald'", testo: "'Inter'",  peso: 600, file: ['inter-latin-400-normal', 'inter-latin-700-normal', 'inter-latin-800-normal', 'oswald-latin-600-normal'] },
    classico:   { nome: 'Classica',   tit: "'Lora'",   testo: "'Inter'",  peso: 700, file: ['inter-latin-400-normal', 'inter-latin-700-normal', 'inter-latin-800-normal', 'lora-latin-700-normal'] },
    amichevole: { nome: 'Amichevole', tit: "'Nunito'", testo: "'Nunito'", peso: 800, file: ['nunito-latin-400-normal', 'nunito-latin-700-normal', 'nunito-latin-800-normal'] },
    /* 7 dic 2026 (funzione 5): altre 4 scritture, solo per i titoli (il testo resta Inter) */
    geometrico: { nome: 'Geometrica', tit: "'Montserrat'", testo: "'Inter'", peso: 800, file: ['inter-latin-400-normal', 'inter-latin-700-normal', 'inter-latin-800-normal', 'montserrat-latin-800-normal'] },
    tecnico:    { nome: 'Tecnica',    tit: "'Robotoslab'", testo: "'Inter'", peso: 700, file: ['inter-latin-400-normal', 'inter-latin-700-normal', 'inter-latin-800-normal', 'robotoslab-latin-700-normal'] },
    elegante:   { nome: 'Elegante',   tit: "'Playfair'", testo: "'Inter'", peso: 700, file: ['inter-latin-400-normal', 'inter-latin-700-normal', 'inter-latin-800-normal', 'playfair-latin-700-normal'] },
    cantiere:   { nome: 'Da cantiere', tit: "'Bebas'", testo: "'Inter'", peso: 400, file: ['inter-latin-400-normal', 'inter-latin-700-normal', 'inter-latin-800-normal', 'bebas-latin-400-normal'] }
  };
  /* 11 dic 2026 (idea 2, come Squarespace): «Com'e' la tua impresa?» — 4 abbinamenti
     gia' pronti di colore e scrittura. Non si salvano: toccarne uno sceglie colore e
     scrittura qui sotto, che restano liberi. Acceso quello che combacia con la scelta. */
  window.SITO_STILI = [
    { k: 'seria',    nome: 'Seria',       colore: 'notte',    carattere: 'classico' },
    { k: 'moderna',  nome: 'Moderna',     colore: 'petrolio', carattere: 'geometrico' },
    { k: 'famiglia', nome: 'Di famiglia', colore: 'terra',    carattere: 'amichevole' },
    { k: 'decisa',   nome: 'Decisa',      colore: 'cantiere', carattere: 'robusto' }
  ];
  /* le regole @font-face della scrittura scelta (si scaricano solo quelle) */
  window.sitoCaratteriCss = function (k) {
    var F = window.SITO_CARATTERI[k] || window.SITO_CARATTERI.moderno;
    return F.file.map(function (f) {
      var p = f.split('-'), fam = p[0].charAt(0).toUpperCase() + p[0].slice(1);
      return "@font-face{font-family:'" + fam + "';font-weight:" + p[2] + ";font-display:swap;src:url(/fonts/" + f + ".woff2) format('woff2')}";
    }).join('');
  };
  /* testo sopra un colore: bianco o scuro, quello che si legge meglio (contrasto >= 3) */
  window.sitoTestoSu = function (hex) {
    var h = String(hex || '').replace('#', '');
    var v = [0, 2, 4].map(function (i) { var c = parseInt(h.substr(i, 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
    var L = 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
    return (1.05 / (L + 0.05)) >= 3 ? '#ffffff' : '#1a1a1a';
  };
  /* 7 dic 2026 (funzione 5): «Il tuo colore». colore = 'mio' e i due colori in aspetto.mio = {c1, c2}.
     Il primo fa da sfondo (scritte bianche) e da scritta (su bianco): se e' troppo chiaro
     lo scuriamo noi finche' si legge (contrasto 4,5 col bianco). Il secondo va bene com'e'. */
  var esa = function (h) { return /^#[0-9a-f]{6}$/i.test(String(h || '')) ? String(h).toLowerCase() : ''; };
  var contrastoBianco = function (hex) {
    var h = hex.replace('#', ''), v = [0, 2, 4].map(function (i) { var c = parseInt(h.substr(i, 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
    return 1.05 / (0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2] + 0.05);
  };
  window.sitoScurisci = function (hex) {
    var h = esa(hex); if (!h) return '';
    for (var giri = 0; giri < 40 && contrastoBianco(h) < 4.5; giri++) {
      h = '#' + [1, 3, 5].map(function (i) { var c = Math.floor(parseInt(h.substr(i, 2), 16) * 0.92); return (c < 16 ? '0' : '') + c.toString(16); }).join('');
    }
    return h;
  };
  window.SITO_MIO_DEF = { c1: '#0a2a4d', c2: '#e8733a' };
  /* il colore vero del sito: uno dei 16, oppure quello scelto a mano */
  /* 25 dic 2026: 48 colori riempivano la pagina. Si vedono i primi, poi «Vedi tutti i colori».
     In fila per Studio Web e «Modifica la tua pagina»: prima questi, poi gli altri; il colore scelto,
     se resterebbe nascosto, passa all'ultimo posto in vista (quanti = quanti se ne vedono). */
  var PRIMI = ['blu', 'rosso', 'verde', 'cantiere', 'azzurro', 'viola', 'fucsia', 'terra', 'rosa', 'lavanda', 'polvere', 'menta', 'burro', 'pesca', 'cielo', 'corallo'];
  window.sitoColoriInFila = function (pastello, scelto, tutti, quanti) {
    var C = window.SITO_COLORI, l = Object.keys(C).filter(function (k) { return !!C[k].pastello === pastello; });
    l = PRIMI.filter(function (k) { return l.indexOf(k) >= 0; }).concat(l.filter(function (k) { return PRIMI.indexOf(k) < 0; }));
    var n = l.indexOf(scelto);
    if (!tutti && n >= quanti) { l.splice(n, 1); l.splice(quanti - 1, 0, scelto); }
    return l;
  };
  window.sitoColore = function (colore, aspetto) {
    if (colore === 'mio') {
      var m = (aspetto && aspetto.mio) || {}, c1 = window.sitoScurisci(m.c1), c2 = esa(m.c2);
      if (c1 && c2) return { nome: 'Il tuo colore', c1: c1, c2: c2, scurito: c1 !== esa(m.c1) };
    }
    return window.SITO_COLORI[colore] || window.SITO_COLORI.blu;
  };
  /* le variabili del sito per un colore: --c1 --c2, --t2 (testo sui pulsanti), --c2s (icone su bianco) */
  /* 24 dic 2026: LA FASCIA PRENDE LA FORMA DELLA FOTO, su computer e telefono: niente bordi.
     Fino al tetto d'altezza (640 px computer, 345 telefono) la foto si vede intera; solo quelle
     piu' alte del tetto vengono riempite e tagliate (l'impresa sceglie cosa tenere con «Sposta»).
     Scrive --cop-r sull'elemento (fra 1,2:1 e 4:1); la usano i 3 pannelli, la scheda e «Modifica». */
  window.sitoFormaFoto = function (el, url) {
    if (el.dataset.forma === String(url || '')) return; el.dataset.forma = url || '';
    el.style.removeProperty('--cop-r'); if (!url) return;
    var im = new Image();
    im.onload = function () { if (el.dataset.forma === url && im.naturalHeight) el.style.setProperty('--cop-r', Math.max(1.2, Math.min(4, im.naturalWidth / im.naturalHeight)).toFixed(3)); };
    im.src = url;
  };
  window.sitoVariabili = function (colore, aspetto) {
    var C = window.sitoColore(colore, aspetto), t2 = window.sitoTestoSu(C.c2);
    return { '--c1': C.c1, '--c2': C.c2, '--t2': t2, '--c2s': t2 === '#ffffff' ? C.c2 : C.c1 };
  };
  /* 6 dic 2026 (gradino 2): la parte in alto del sito. Si sceglie in siti_imprese.aspetto.testata.
     Senza scelta: Base = colore, Star = foto (come prima). Uno stile non del piano torna al suo. */
  window.SITO_TESTATE = {
    colore: { nome: 'Colore pieno', piani: ['star'] },
    foto:   { nome: 'Foto grande',  piani: ['star'] },
    meta:   { nome: 'Foto a metà',  piani: ['star'] },
    logo:   { nome: 'Logo grande',  piani: ['star'] }
  };
  window.sitoTestata = function (piano, k) {
    /* 6 dic 2026 sera: il Sito Base non c'e' piu', ogni sito si disegna da Star */
    var T = window.SITO_TESTATE[k];
    return (T && T.piani.indexOf('star') >= 0) ? k : 'foto';
  };
  /* 6 dic 2026 (gradino 3): le parti del sito fra la parte in alto (sempre prima)
     e «Chiedi un preventivo + contatti» (sempre ultimi). Si sceglie in
     siti_imprese.aspetto.sezioni = [{k:'foto',on:false}, ...].
     Base: solo mostra/nascondi, ordine fisso. Star: anche l'ordine.
     Senza scelta = tutte accese, nell'ordine di sempre. Chiavi uguali nei due piani. */
  window.SITO_SEZIONI = {
    star: [
      { k: 'numeri', nome: 'I numeri' }, { k: 'lavori', nome: 'I nostri servizi' },
      { k: 'recensioni', nome: 'Cosa dicono i clienti' }, { k: 'offerte', nome: 'Le nostre offerte' },
      { k: 'passi', nome: 'Come funziona' }, { k: 'chi', nome: 'Chi siamo' },
      { k: 'foto', nome: 'I nostri lavori (foto)' },
      { k: 'domande', nome: 'Domande frequenti' }, { k: 'documenti', nome: 'Documenti da scaricare' }
    ]
  };
  /* 23 dic 2026: il voto di UNA recensione = media dei 4 voti (qualita', puntualita', prezzo,
     professionalita'). La colonna `stelle` di feedback_clienti e' sempre vuota: con quella
     il sito scriveva «0,0 su 5». Stesso conto in sito_pubblico() su Supabase. */
  window.sitoVoto = function (x) {
    var v = [x.stelle_qualita, x.stelle_puntualita, x.stelle_prezzo, x.stelle_professionalita].map(Number).filter(function (n) { return n > 0; });
    return v.length ? v.reduce(function (a, b) { return a + b; }, 0) / v.length : (Number(x.stelle) || 0);
  };
  /* l'elenco giusto per il piano: [{k, nome, on}] nell'ordine in cui si vedono */
  window.sitoSezioni = function (piano, salvate) {
    var def = window.SITO_SEZIONI.star;   /* 6 dic 2026 sera: solo Studio Web */
    var chiavi = def.map(function (d) { return d.k; });
    var lista = Array.isArray(salvate) ? salvate.filter(function (x) { return x && chiavi.indexOf(x.k) >= 0; }) : [];
    var ordine = [];
    lista.forEach(function (x) { if (ordine.indexOf(x.k) < 0) ordine.push(x.k); });
    /* 7 dic 2026: una parte nuova (offerte, documenti) entra dopo quella che la precede nell'elenco, non in fondo */
    chiavi.forEach(function (k, n) {
      if (ordine.indexOf(k) >= 0) return;
      var j = -1;
      for (var m = n - 1; m >= 0 && j < 0; m--) j = ordine.indexOf(chiavi[m]);
      ordine.splice(j + 1, 0, k);
    });
    return ordine.map(function (k) {
      var d = def[chiavi.indexOf(k)], s = lista.filter(function (x) { return x.k === k; })[0];
      return { k: k, nome: d.nome, on: !(s && s.on === false) };
    });
  };
  /* 6 dic 2026 (gradino 4): i ritocchi, SOLO TrovaImpresa Studio Web. Si salvano in
     siti_imprese.aspetto.tema / .pulsanti / .galleria solo se l'impresa tocca.
     Senza scelta (e sempre nel Base) = come oggi: chiaro, arrotondati, griglia. */
  window.SITO_RITOCCHI = {
    tema:     { chiaro: 'Chiaro', scuro: 'Scuro' },
    pulsanti: { arrotondati: 'Arrotondati', tondi: 'Tondi', squadrati: 'Squadrati' },
    galleria: { griglia: 'A griglia', scorrimento: 'A scorrimento' },
    /* 7 dic 2026 (funzione 5): la forma dei riquadri (servizi, foto, recensioni, domande, contatti) */
    angoli:   { morbidi: 'Morbidi', squadrati: 'Squadrati', tondi: 'Molto tondi' },
    /* 15 dic 2026: card e pulsanti col loro riquadro, oppure solo la scritta.
       25 dic 2026: «Vetro liquido», nel colore scelto (body.vetro in sito.html) */
    bordi:    { con: 'Con il riquadro', scritta: 'Solo la scritta', vetro: 'Vetro liquido' }
  };
  window.sitoRitocchi = function (piano, a) {
    var R = window.SITO_RITOCCHI, star = true, x = a || {};   /* 6 dic 2026 sera: solo Studio Web */
    var scegli = function (k, def) { return (star && R[k][x[k]]) ? x[k] : def; };
    return { tema: scegli('tema', 'chiaro'), pulsanti: scegli('pulsanti', 'arrotondati'), galleria: scegli('galleria', 'griglia'), angoli: scegli('angoli', 'morbidi'), bordi: scegli('bordi', 'con') };
  };
  /* 7 dic 2026 (funzione 5): locandine delle offerte e PDF da scaricare */
  window.SITO_OFFERTE_MAX = { n: 4, t: 60 };
  window.SITO_DOC_MAX = { n: 5, mb: 10, nome: 60 };
  window.SITO_PIANI = {
    star: { nome: 'TrovaImpresa Studio Web', mese: 29, anno: 290, lavori: 12, foto: 8 }   /* 12 dic 2026: reparti da 1 a 12 */
  };
  /* lavori da proporre nel questionario (si aggiungono i mestieri del profilo) */
  window.SITO_LAVORI = {
    edili: ['Ristrutturazioni complete', 'Bagni', 'Cucine', 'Pavimenti', 'Cartongesso', 'Facciate',
            'Tetti', 'Cappotto termico', 'Imbiancature', 'Impianti elettrici', 'Impianti idraulici',
            'Infissi', 'Muratura', 'Manutenzioni'],
    professionista: ['Progettazione', 'Pratiche edilizie', 'Direzione lavori', 'Computi metrici',
            'Certificazione energetica', 'Sicurezza in cantiere', 'Pratiche catastali', 'Bonus edilizi',
            'Perizie', 'Rilievi', 'Sanatorie', 'Collaudi']
  };
  /* 11 dic 2026 — «partenza già pronta»: il mestiere del profilo («Ristrutturazione»,
     «Idraulico», «Piastrellista») diventa il lavoro della lista («Ristrutturazioni complete»,
     «Impianti idraulici», «Pavimenti»): niente doppioni. La descrizione del profilo NON si legge. */
  window.SITO_LAVORI_PAROLE = [
    ['Ristrutturazioni complete', /ristruttur/i], ['Bagni', /\bbagn/i], ['Cucine', /\bcucin/i],
    ['Pavimenti', /paviment|piastrell/i], ['Cartongesso', /cartongess/i], ['Facciate', /facciat/i],
    ['Tetti', /\btett|copertur/i], ['Cappotto termico', /cappotto/i],
    ['Imbiancature', /imbianc|tinteggi|pittur|pittor/i], ['Impianti elettrici', /elettric/i],
    ['Impianti idraulici', /idraul/i], ['Infissi', /infiss|serrament/i],
    ['Muratura', /murat|murator|edilizia/i], ['Manutenzioni', /manutenz|pronto intervento/i]
  ];
  window.sitoLavoroNome = function (t) {
    var x = String(t || '');
    for (var k = 0; k < window.SITO_LAVORI_PAROLE.length; k++) if (window.SITO_LAVORI_PAROLE[k][1].test(x)) return window.SITO_LAVORI_PAROLE[k][0];
    return '';
  };
  /* da «Rossi Ristrutturazioni S.r.l.» a «rossiristrutturazioni» */
  window.sitoIndirizzoDaNome = function (nome) {
    var s = String(nome || '').toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/\b(s\.?r\.?l\.?s?|s\.?n\.?c\.?|s\.?a\.?s\.?|s\.?p\.?a\.?|ditta|di)\b/g, ' ')
      .replace(/[^a-z0-9]+/g, '');
    return s.slice(0, 40);
  };
  window.sitoEsc = function (t) {
    return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };

  /* 6 dic 2026 sera — PAGINE DEI LAVORI (solo TrovaImpresa Studio Web): www.rossi.it/servizi/bagni.
     12 dic 2026 — REPARTI: la pagina c'e' SEMPRE, per ogni reparto scelto (tolta la
     vecchia regola dei 60 lettere). Dati in siti_imprese.pagine:
     { "Bagni": { t: "due righe", v: ["voce"], f: ["url foto"], pd: [...],
                  prezzo: 3500 (euro interi, «da»), giorni: 10 («circa»), r: id recensione } }.
     g = la pagina va su Google (una foto, il prezzo, due righe o un prima/dopo):
     la stessa regola di suGoogle() nel pannello. Senza → noindex e fuori sitemap.
     ⚠️ sitoSlug e sitoPagine sono COPIATE in netlify/edge-functions/sito-host.js
        (banco: tools/banco-sito-pagine.mjs). Se ne cambi una, cambia anche l'altra. */
  window.SITO_PAGINA_MAX = { t: 500, voci: 6, voce: 70, foto: 6 };
  window.sitoSlug = function (t) {
    return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/&/g, ' e ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
  };
  window.sitoPagine = function (sito) {
    var s = sito || {}, P = (s.pagine && typeof s.pagine === 'object') ? s.pagine : {}, visti = {};
    if (s.piano !== 'star') return [];
    return (Array.isArray(s.lavori) ? s.lavori : []).map(function (l) {
      var x = P[l] || {}, slug = window.sitoSlug(l), pr = Number(x.prezzo), gg = Number(x.giorni);
      var y = { lavoro: String(l || '').trim(), slug: slug, t: String(x.t || '').replace(/\s+/g, ' ').trim(),
        v: (Array.isArray(x.v) ? x.v : []).map(function (y) { return String(y || '').trim(); }).filter(Boolean),
        f: (Array.isArray(x.f) ? x.f : []).filter(function (y) { return typeof y === 'string' && /^(https:\/\/|\/img\/)/.test(y); }),
        pd: window.sitoPd(x),
        prezzo: pr > 0 && pr <= 10000000 ? Math.round(pr) : 0,
        giorni: gg >= 1 && gg <= 999 ? Math.round(gg) : 0,
        r: typeof x.r === 'number' && x.r > 0 ? x.r : 0 };
      y.g = !!(y.t || y.f.length || y.prezzo || (Array.isArray(x.pd) ? x.pd : []).some(function (z) { return z && z.p && z.d; }));
      return y;
    }).filter(function (x) {
      if (!x.slug || visti[x.slug]) return false;
      visti[x.slug] = 1; return true;
    });
  };
  /* «3.500 €»: il prezzo «da» scritto all'italiana (sito, pagina, Emilia) */
  window.sitoEuro = function (n) { return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' €'; };
  /* 6 dic 2026 notte — FOTO PRIMA/DOPO (solo Studio Web): pagine[lavoro].pd =
     [{ p: url foto prima, d: url foto dopo, z: zona, e: com'era, a: cosa abbiamo fatto }].
     Si vede SOLO con tutte e due le foto e la zona. Le pagine per ZONA
     (www.rossi.it/servizi/bagni/cittaducale) nascono solo dove c'e' un prima/dopo vero,
     in una zona diversa dalla citta' dell'impresa (quella e' gia' /servizi/bagni).
     ⚠️ sitoPd, sitoPrimaDopo e sitoZone sono COPIATE in sito-host.js come le altre. */
  window.SITO_PD_MAX = { n: 6, z: 40, e: 200 };
  window.sitoPd = function (x) {
    return (Array.isArray(x && x.pd) ? x.pd : []).map(function (y) {
      y = y || {};
      var z = String(y.z || '').replace(/\s+/g, ' ').trim().slice(0, window.SITO_PD_MAX.z);
      return { p: String(y.p || ''), d: String(y.d || ''), z: z, zs: window.sitoSlug(z),
        e: String(y.e || '').replace(/\s+/g, ' ').trim().slice(0, window.SITO_PD_MAX.e),
        a: String(y.a || '').replace(/\s+/g, ' ').trim().slice(0, window.SITO_PD_MAX.e) };
    }).filter(function (y) {
      return /^(https:\/\/|\/img\/)/.test(y.p) && /^(https:\/\/|\/img\/)/.test(y.d) && !!y.zs;
    }).slice(0, window.SITO_PD_MAX.n);
  };
  /* tutti i prima/dopo del sito, lavoro per lavoro (anche dei lavori senza pagina) */
  window.sitoPrimaDopo = function (sito) {
    var s = sito || {}, P = (s.pagine && typeof s.pagine === 'object') ? s.pagine : {}, out = [], visti = {};
    if (s.piano !== 'star') return [];
    (Array.isArray(s.lavori) ? s.lavori : []).forEach(function (l) {
      var slug = window.sitoSlug(l);
      if (!slug || visti[slug]) return;
      visti[slug] = 1;
      window.sitoPd(P[l]).forEach(function (y) { y.lavoro = String(l || '').trim(); y.slug = slug; out.push(y); });
    });
    return out;
  };
  /* le pagine per zona: solo per i lavori che hanno gia' la loro pagina */
  window.sitoZone = function (sito, citta) {
    var c = window.sitoSlug(citta), out = [], visti = {};
    window.sitoPagine(sito).forEach(function (P) {
      P.pd.forEach(function (y) {
        if (y.zs === c) return;
        var k = P.slug + '/' + y.zs;
        if (!visti[k]) { visti[k] = { lavoro: P.lavoro, slug: P.slug, zona: y.z, zs: y.zs, t: P.t, pd: [] }; out.push(visti[k]); }
        visti[k].pd.push(y);
      });
    });
    return out;
  };
  /* 12 dic 2026 — PASSO 5 GOOGLE: l'indirizzo del reparto porta la citta'.
     /servizi/bagni-rieti (reparto) e /servizi/bagni-cittaducale (zona).
     I vecchi /servizi/bagni e /servizi/bagni/cittaducale vanno in 301 sui nuovi.
     Se lo slug finisce gia' con la citta' (o non c'e' citta') non si ripete.
     ⚠️ sitoStrada e sitoCerca sono COPIATE in sito-host.js come le altre. */
  window.sitoStrada = function (slug, citta) {
    var c = window.sitoSlug(citta);
    if (!c || slug === c || slug.slice(-c.length - 1) === '-' + c) return slug;
    return (slug + '-' + c).replace(/-+$/, '');
  };
  /* chi sta in /servizi/<a>[/<b>]: { P, Z, rinvio } — rinvio = la strada nuova
     quando si e' arrivati da un indirizzo vecchio (301). null = non c'e'. */
  window.sitoCerca = function (sito, citta, a, b) {
    a = String(a || '').toLowerCase(); b = String(b || '').toLowerCase();
    var PP = window.sitoPagine(sito), ZZ = window.sitoZone(sito, citta), i;
    var diP = function (slug) { return PP.filter(function (x) { return x.slug === slug; })[0] || null; };
    if (!a) return null;
    if (!b) {
      for (i = 0; i < PP.length; i++) if (window.sitoStrada(PP[i].slug, citta) === a) return { P: PP[i], Z: null, rinvio: '' };
      for (i = 0; i < ZZ.length; i++) if (window.sitoStrada(ZZ[i].slug, ZZ[i].zona) === a) return { P: diP(ZZ[i].slug), Z: ZZ[i], rinvio: '' };
      for (i = 0; i < PP.length; i++) if (PP[i].slug === a) return { P: PP[i], Z: null, rinvio: window.sitoStrada(PP[i].slug, citta) };
      return null;
    }
    for (i = 0; i < ZZ.length; i++) if (ZZ[i].slug === a && ZZ[i].zs === b) return { P: diP(a), Z: ZZ[i], rinvio: window.sitoStrada(a, ZZ[i].zona) };
    return null;
  };
})();
