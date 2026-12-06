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
    cantiere: { nome: 'Cantiere', c1: '#1d1d1d', c2: '#f5c400' }
  };
  /* 6 dic 2026: 4 scritture, file in /fonts (niente Google). Si sceglie in siti_imprese.aspetto.carattere */
  window.SITO_CARATTERI = {
    moderno:    { nome: 'Moderna',    tit: "'Inter'",  testo: "'Inter'",  peso: 800, file: ['inter-latin-400-normal', 'inter-latin-700-normal', 'inter-latin-800-normal'] },
    robusto:    { nome: 'Robusta',    tit: "'Oswald'", testo: "'Inter'",  peso: 600, file: ['inter-latin-400-normal', 'inter-latin-700-normal', 'inter-latin-800-normal', 'oswald-latin-600-normal'] },
    classico:   { nome: 'Classica',   tit: "'Lora'",   testo: "'Inter'",  peso: 700, file: ['inter-latin-400-normal', 'inter-latin-700-normal', 'inter-latin-800-normal', 'lora-latin-700-normal'] },
    amichevole: { nome: 'Amichevole', tit: "'Nunito'", testo: "'Nunito'", peso: 800, file: ['nunito-latin-400-normal', 'nunito-latin-700-normal', 'nunito-latin-800-normal'] }
  };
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
  /* le variabili del sito per un colore: --c1 --c2, --t2 (testo sui pulsanti), --c2s (icone su bianco) */
  window.sitoVariabili = function (colore) {
    var C = window.SITO_COLORI[colore] || window.SITO_COLORI.blu, t2 = window.sitoTestoSu(C.c2);
    return { '--c1': C.c1, '--c2': C.c2, '--t2': t2, '--c2s': t2 === '#ffffff' ? C.c2 : C.c1 };
  };
  /* 6 dic 2026 (gradino 2): la parte in alto del sito. Si sceglie in siti_imprese.aspetto.testata.
     Senza scelta: Base = colore, Star = foto (come prima). Uno stile non del piano torna al suo. */
  window.SITO_TESTATE = {
    colore: { nome: 'Colore pieno', piani: ['base', 'star'] },
    foto:   { nome: 'Foto grande',  piani: ['base', 'star'] },
    meta:   { nome: 'Foto a metà',  piani: ['star'] },
    logo:   { nome: 'Logo grande',  piani: ['star'] }
  };
  window.sitoTestata = function (piano, k) {
    var T = window.SITO_TESTATE[k], p = piano === 'star' ? 'star' : 'base';
    return (T && T.piani.indexOf(p) >= 0) ? k : (p === 'star' ? 'foto' : 'colore');
  };
  /* 6 dic 2026 (gradino 3): le parti del sito fra la parte in alto (sempre prima)
     e «Chiedi un preventivo + contatti» (sempre ultimi). Si sceglie in
     siti_imprese.aspetto.sezioni = [{k:'foto',on:false}, ...].
     Base: solo mostra/nascondi, ordine fisso. Star: anche l'ordine.
     Senza scelta = tutte accese, nell'ordine di sempre. Chiavi uguali nei due piani. */
  window.SITO_SEZIONI = {
    base: [
      { k: 'lavori', nome: 'I lavori che facciamo' }, { k: 'foto', nome: 'Foto dei cantieri' },
      { k: 'chi', nome: 'Chi siamo' }, { k: 'recensioni', nome: 'Cosa dicono i clienti' }
    ],
    star: [
      { k: 'numeri', nome: 'I numeri' }, { k: 'lavori', nome: 'I nostri servizi' },
      { k: 'passi', nome: 'Come funziona' }, { k: 'chi', nome: 'Chi siamo' },
      { k: 'foto', nome: 'I nostri lavori (foto)' }, { k: 'recensioni', nome: 'Cosa dicono i clienti' },
      { k: 'domande', nome: 'Domande frequenti' }
    ]
  };
  /* l'elenco giusto per il piano: [{k, nome, on}] nell'ordine in cui si vedono */
  window.sitoSezioni = function (piano, salvate) {
    var def = window.SITO_SEZIONI[piano === 'star' ? 'star' : 'base'];
    var chiavi = def.map(function (d) { return d.k; });
    var lista = Array.isArray(salvate) ? salvate.filter(function (x) { return x && chiavi.indexOf(x.k) >= 0; }) : [];
    var ordine = [];
    if (piano === 'star') lista.forEach(function (x) { if (ordine.indexOf(x.k) < 0) ordine.push(x.k); });
    chiavi.forEach(function (k) { if (ordine.indexOf(k) < 0) ordine.push(k); });
    return ordine.map(function (k) {
      var d = def[chiavi.indexOf(k)], s = lista.filter(function (x) { return x.k === k; })[0];
      return { k: k, nome: d.nome, on: !(s && s.on === false) };
    });
  };
  /* 6 dic 2026 (gradino 4): i ritocchi, SOLO Sito Star. Si salvano in
     siti_imprese.aspetto.tema / .pulsanti / .galleria solo se l'impresa tocca.
     Senza scelta (e sempre nel Base) = come oggi: chiaro, arrotondati, griglia. */
  window.SITO_RITOCCHI = {
    tema:     { chiaro: 'Chiaro', scuro: 'Scuro' },
    pulsanti: { arrotondati: 'Arrotondati', tondi: 'Tondi', squadrati: 'Squadrati' },
    galleria: { griglia: 'A griglia', scorrimento: 'A scorrimento' }
  };
  window.sitoRitocchi = function (piano, a) {
    var R = window.SITO_RITOCCHI, star = piano === 'star', x = a || {};
    var scegli = function (k, def) { return (star && R[k][x[k]]) ? x[k] : def; };
    return { tema: scegli('tema', 'chiaro'), pulsanti: scegli('pulsanti', 'arrotondati'), galleria: scegli('galleria', 'griglia') };
  };
  window.SITO_PIANI = {
    base: { nome: 'Sito Base', mese: 9,  anno: 89,  lavori: 3, foto: 6 },
    star: { nome: 'Sito Star', mese: 29, anno: 290, lavori: 6, foto: 8 }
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
})();
