/* =====================================================================
   4 dic 2026 — SITO STAR: IL LOGO E LA LOCANDINA (da uno stampo)
   Niente lavoro a mano: il logo nasce da 3 stampi (modello 1, 2, 3) con
   la scritta, la riga sotto e l'icona del mestiere scelte dall'impresa,
   nei colori del suo sito (SITO_COLORI). La locandina è un A4 con logo,
   lavori, telefono e QR verso il sito, scaricabile in PDF.
   La usano: il questionario nei pannelli (js/sito-web-pannello.js) e lo
   stampo del sito (sito.html). Le icone dei lavori stanno QUI e basta.
   ===================================================================== */
(function () {
  'use strict';
  var esc = function (t) {
    return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };

  /* ---------- icone a linea (24x24) ---------- */
  var I = {
    wa: '<path d="M3 21l1.7-5A9 9 0 1 1 8 19.3z"/><path d="M9 9.5c.3 2 2.4 4.2 4.5 4.6l1.2-1.2 2 1-.4 1.6c-3.6.6-8.3-3.9-7.7-7.6L10.2 7l1 2z"/>',
    tel: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.7a2 2 0 0 1-.4 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.5 2.7.6a2 2 0 0 1 1.7 2z"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    fb: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
    ig: '<rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/>',
    ok: '<path d="M20 6 9 17l-5-5"/>',
    star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
    orologio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    sx: '<path d="m15 18-6-6 6-6"/>', dx: '<path d="m9 18 6-6-6-6"/>',   /* frecce della galleria (6 dic) */
    /* per i lavori */
    martello: '<path d="m15 12-8.5 8.5a2.1 2.1 0 0 1-3-3L12 9"/><path d="M17.6 6.4 22 10.8l-3 3-4.4-4.4"/><path d="m11 8 3-3 5 5-3 3z"/>',
    bagno: '<path d="M4 12h16v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M6 12V5a2 2 0 0 1 4 0"/><path d="M7 20l-1 2M17 20l1 2"/>',
    pavimento: '<rect x="3" y="3" width="18" height="18" rx="1"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
    tetto: '<path d="M2 12 12 4l10 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    fulmine: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    goccia: '<path d="M12 2.7S5 10 5 14.5a7 7 0 0 0 14 0C19 10 12 2.7 12 2.7z"/>',
    pennello: '<path d="M18 3H6v6h12z"/><path d="M12 9v4"/><path d="M10 13h4v8h-4z"/>',
    muro: '<rect x="2" y="4" width="20" height="16" rx="1"/><path d="M2 9h20M2 15h20M8 4v5M16 4v5M12 9v6M6 15v5M18 15v5"/>',
    finestra: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M12 3v18M4 12h16"/>',
    palazzo: '<path d="M4 21V5l8-3 8 3v16"/><path d="M9 21v-5h6v5"/><path d="M8 8h2M14 8h2M8 12h2M14 12h2"/>',
    cucina: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><circle cx="8" cy="6" r=".5"/><circle cx="12" cy="6" r=".5"/><path d="M8 13h8v5H8z"/>',
    righello: '<path d="M21.3 8.7 8.7 21.3a1 1 0 0 1-1.4 0l-4.6-4.6a1 1 0 0 1 0-1.4L15.3 2.7a1 1 0 0 1 1.4 0l4.6 4.6a1 1 0 0 1 0 1.4z"/><path d="m7.5 10.5 2 2M10.5 7.5l2 2M13.5 4.5l2 2M4.5 13.5l2 2"/>',
    foglio: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"/><path d="M14 2v5h5"/><path d="M8 13h8M8 17h6"/>',
    casco: '<path d="M2 18a1 1 0 0 0 1 1h18a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1z"/><path d="M10 10V5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5"/><path d="M4 15v-3a6 6 0 0 1 6-6M14 6a6 6 0 0 1 6 6v3"/>',
    chiave: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>'
  };
  window.SITO_ICONE = I;
  /* le icone che l'impresa può scegliere per il logo (in quest'ordine) */
  window.SITO_ICONE_LOGO = ['martello', 'muro', 'palazzo', 'tetto', 'bagno', 'cucina', 'pavimento', 'pennello',
    'fulmine', 'goccia', 'finestra', 'chiave', 'casco', 'righello', 'foglio'];

  window.sitoIconaLavoro = function (t) {
    t = String(t || '').toLowerCase();
    var regole = [[/bagn|sanitar/, 'bagno'], [/pavim|piastrel|parquet/, 'pavimento'], [/tett|copertur|grondai/, 'tetto'],
      [/elettric/, 'fulmine'], [/idraul|tubi|caldai|termo/, 'goccia'], [/imbianc|pittur|tinteg|verniciat/, 'pennello'],
      [/muratur|cartongess|demoliz|muro|murator/, 'muro'], [/infiss|finestr|serrament|porte/, 'finestra'],
      [/faccia|cappotto|ristruttur|condomin|edil/, 'palazzo'], [/cucin/, 'cucina'], [/progett|rilievo|direzion|collaud|architett|ingegner|geometr/, 'righello'],
      [/pratic|catast|certific|perizi|bonus|sanatori|comput/, 'foglio'], [/sicurezz/, 'casco'], [/manutenz|riparaz|fabbr/, 'chiave']];
    for (var i = 0; i < regole.length; i++) if (regole[i][0].test(t)) return regole[i][1];
    return 'martello';
  };

  window.sitoIniziali = function (n) {
    var p = String(n || '').replace(/[^A-Za-zÀ-ÿ0-9 ]/g, ' ').split(/\s+/).filter(function (x) { return x && !/^(srl|snc|sas|spa|di|e|la|il)$/i.test(x); });
    return ((p[0] || '?')[0] + (p[1] ? p[1][0] : '')).toUpperCase();
  };

  /* ---------- misura del testo (nel browser col canvas, se no a stima) ---------- */
  var FONT = 'Arial, Helvetica, sans-serif';
  var _cv = null;
  function largo(t, size, peso, spazio) {
    t = String(t || '');
    var w = 0;
    try {
      if (!_cv && typeof document !== 'undefined') _cv = document.createElement('canvas').getContext('2d');
      if (_cv) { _cv.font = (peso || 700) + ' ' + size + 'px ' + FONT; w = _cv.measureText(t).width; }
    } catch (e) { w = 0; }
    if (!w) {
      for (var i = 0; i < t.length; i++) {
        var c = t[i];
        w += size * (/[il.,'!|: ]/.test(c) ? 0.3 : /[mwMW]/.test(c) ? 0.92 : /[A-Z0-9]/.test(c) ? 0.7 : 0.58);
      }
    }
    return w + (spazio || 0) * Math.max(0, t.length - 1);
  }
  /* rimpicciolisce il carattere finché il testo sta in «max» (non sotto «min») */
  function adatta(t, size, max, min, peso, spazio) {
    while (size > min && largo(t, size, peso, spazio) > max) size -= 1;
    return size;
  }
  /* va a capo per stare in «max» (righe al massimo «righe») */
  function aCapo(t, size, max, righe, peso) {
    var parole = String(t || '').split(/\s+/).filter(Boolean), out = [], r = '';
    parole.forEach(function (p) {
      var prova = r ? r + ' ' + p : p;
      if (r && largo(prova, size, peso) > max) { out.push(r); r = p; } else r = prova;
    });
    if (r) out.push(r);
    if (out.length > righe) { out = out.slice(0, righe); out[righe - 1] = out[righe - 1].replace(/\s*\S*$/, '') + '…'; }
    return out;
  }
  function icona(nome, x, y, lato, colore, spessore) {
    var k = lato / 24;
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')" fill="none" stroke="' + colore +
      '" stroke-width="' + (spessore || 1.8) + '" stroke-linecap="round" stroke-linejoin="round">' + (I[nome] || I.martello) + '</g>';
  }

  /* =====================================================================
     IL LOGO — o = { modello:1|2|3, scritta, sotto, icona, c1, c2 }
     Torna un <svg> completo (con viewBox), che si allarga a piacere.
     ===================================================================== */
  /* 25 dic 2026: il colore dei pulsanti e' un pastello (tutti e tre i valori alti)?
     Su bianco non si legge: scritte e icone passano al colore principale. */
  function leggibile(c1, c2) {
    var h = String(c2).replace('#', '');
    var v = [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); });
    var L = v.reduce(function (t, x, i) { x /= 255; return t + [0.2126, 0.7152, 0.0722][i] * (x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)); }, 0);
    return Math.min.apply(null, v) >= 144 || L >= 0.5 ? c1 : c2;   /* anche i colori vivi troppo chiari (lime, ghiaccio, giallo) */
  }
  window.sitoLogoSvg = function (o) {
    var c1 = o.c1 || '#0a2a4d', c2 = o.c2 || '#e8733a', cs = o.testo ? c2 : leggibile(c1, c2);
    /* 6 dic 2026 (gradino 4): sul sito scuro la scritta del logo e' bianca (o.testo) */
    var tx = o.testo || c1;
    var scritta = String(o.scritta || '').trim() || 'La tua impresa';
    var sotto = String(o.sotto || '').trim();
    var ico = I[o.icona] ? o.icona : 'martello';
    var m = Number(o.modello) || 1, w, h, dentro = '';

    if (m === 2) {
      /* STEMMA: tondo con l'icona sopra, la scritta sotto, tutto al centro */
      var s2 = adatta(scritta, 46, 620, 26, 800);
      var t2 = sotto.toUpperCase(), z2 = adatta(t2, 20, 620, 13, 700, 3);
      w = Math.max(150, largo(scritta, s2, 800), t2 ? largo(t2, z2, 700, 3) : 0) + 24;
      h = t2 ? 222 : 186;
      var cx = w / 2;
      dentro = '<circle cx="' + cx + '" cy="62" r="58" fill="' + c1 + '"/>' +
        '<circle cx="' + cx + '" cy="62" r="49" fill="none" stroke="' + c2 + '" stroke-width="4"/>' +
        icona(ico, cx - 30, 32, 60, '#fff', 2) +
        '<text x="' + cx + '" y="' + (138 + s2 * 0.72) + '" text-anchor="middle" font-family="' + FONT + '" font-weight="800" font-size="' + s2 + '" fill="' + tx + '">' + esc(scritta) + '</text>' +
        (t2 ? '<text x="' + cx + '" y="' + (h - 12) + '" text-anchor="middle" font-family="' + FONT + '" font-weight="700" font-size="' + z2 + '" letter-spacing="3" fill="' + cs + '">' + esc(t2) + '</text>' : '');
    } else if (m === 3) {
      /* INIZIALI: le lettere nel cerchio, una riga di colore, il nome in maiuscolo */
      var ini = window.sitoIniziali(scritta);
      var up = scritta.toUpperCase(), s3 = adatta(up, 40, 600, 24, 800, 1);
      var t3 = sotto, z3 = adatta(t3, 21, 600, 13, 700);
      w = 140 + Math.max(largo(up, s3, 800, 1), t3 ? largo(t3, z3, 700) : 0) + 12;
      h = 112;
      dentro = '<circle cx="56" cy="56" r="50" fill="#fff" stroke="' + c1 + '" stroke-width="7"/>' +
        '<text x="56" y="' + (56 + (ini.length > 1 ? 15 : 17)) + '" text-anchor="middle" font-family="' + FONT + '" font-weight="800" font-size="' + (ini.length > 1 ? 42 : 48) + '" fill="' + c1 + '">' + esc(ini) + '</text>' +
        '<rect x="124" y="16" width="5" height="80" rx="2.5" fill="' + c2 + '"/>' +
        (t3
          ? '<text x="142" y="' + (54) + '" font-family="' + FONT + '" font-weight="800" font-size="' + s3 + '" letter-spacing="1" fill="' + tx + '">' + esc(up) + '</text>' +
            '<text x="142" y="' + (54 + z3 + 14) + '" font-family="' + FONT + '" font-weight="700" font-size="' + z3 + '" fill="' + cs + '">' + esc(t3) + '</text>'
          : '<text x="142" y="' + (56 + s3 * 0.36) + '" font-family="' + FONT + '" font-weight="800" font-size="' + s3 + '" letter-spacing="1" fill="' + tx + '">' + esc(up) + '</text>');
    } else {
      /* CLASSICO: quadrato col l'icona del mestiere, il nome a fianco */
      var s1 = adatta(scritta, 46, 600, 26, 800);
      var t1 = sotto.toUpperCase(), z1 = adatta(t1, 18, 600, 12, 700, 2.5);
      w = 132 + Math.max(largo(scritta, s1, 800), t1 ? largo(t1, z1, 700, 2.5) : 0) + 12;
      h = 112;
      dentro = '<rect x="2" y="2" width="108" height="108" rx="26" fill="' + c1 + '"/>' +
        '<rect x="74" y="74" width="30" height="30" rx="10" fill="' + c2 + '"/>' +
        icona(ico, 24, 22, 62, '#fff', 2) +
        (t1
          ? '<text x="132" y="' + (58) + '" font-family="' + FONT + '" font-weight="800" font-size="' + s1 + '" fill="' + tx + '">' + esc(scritta) + '</text>' +
            '<text x="133" y="' + (58 + z1 + 16) + '" font-family="' + FONT + '" font-weight="700" font-size="' + z1 + '" letter-spacing="2.5" fill="' + cs + '">' + esc(t1) + '</text>'
          : '<text x="132" y="' + (56 + s1 * 0.36) + '" font-family="' + FONT + '" font-weight="800" font-size="' + s1 + '" fill="' + tx + '">' + esc(scritta) + '</text>');
    }
    w = Math.ceil(w);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" role="img" aria-label="' + esc(scritta) + '">' + dentro + '</svg>';
  };

  /* il pezzo interno di un svg (per metterlo dentro un altro svg, es. la locandina) */
  function svgDentro(svg) {
    var vb = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg) || [0, 100, 100];
    return { w: +vb[1], h: +vb[2], corpo: svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') };
  }

  /* =====================================================================
     LA LOCANDINA A4 — o = { logo:{...} | null, nome, frase, citta, lavori[],
       telefono, whatsapp (bool), url, qr (dataURL png | ''), c1, c2 }
     Misure in decimi di millimetro: 2100 x 2970.
     ===================================================================== */
  window.sitoLocandinaSvg = function (o) {
    var c1 = o.c1 || '#0a2a4d', c2 = o.c2 || '#e8733a', W = 2100, H = 2970, p = [];
    p.push('<rect width="' + W + '" height="' + H + '" fill="#fff"/>');

    /* 1. in alto il logo (o il nome, se il logo non c'è) */
    if (o.logo) {
      var L = svgDentro(window.sitoLogoSvg(o.logo));
      var k = Math.min(1700 / L.w, 520 / L.h), lw = L.w * k, lh = L.h * k;
      p.push('<g transform="translate(' + ((W - lw) / 2) + ' ' + (60 + (560 - lh) / 2) + ') scale(' + k + ')">' + L.corpo + '</g>');
    } else {
      var sn = adatta(o.nome, 170, 1800, 90, 800);
      p.push('<text x="' + W / 2 + '" y="420" text-anchor="middle" font-family="' + FONT + '" font-weight="800" font-size="' + sn + '" fill="' + c1 + '">' + esc(o.nome) + '</text>');
    }

    /* 2. la fascia col colore: la frase in grande */
    var fr = String(o.frase || o.nome || '').trim();
    var sf = 118, righe = aCapo(fr, sf, 1800, 2, 800);
    while (righe.length > 1 && sf > 92 && righe.some(function (r) { return largo(r, sf, 800) > 1800; })) { sf -= 4; righe = aCapo(fr, sf, 1800, 2, 800); }
    var fy = 680, fh = 140 + righe.length * sf * 1.18 + (o.citta ? 90 : 0);
    p.push('<rect x="0" y="' + fy + '" width="' + W + '" height="' + fh + '" fill="' + c1 + '"/>');
    p.push('<rect x="0" y="' + (fy + fh) + '" width="' + W + '" height="18" fill="' + c2 + '"/>');
    righe.forEach(function (r, i) {
      p.push('<text x="' + W / 2 + '" y="' + (fy + 70 + sf * 0.9 + i * sf * 1.18) + '" text-anchor="middle" font-family="' + FONT + '" font-weight="800" font-size="' + sf + '" fill="#fff">' + esc(r) + '</text>');
    });
    if (o.citta) {
      var cy = fy + fh - 70, ct = o.citta, cw = largo(ct, 62, 700) + 80;
      p.push(icona('pin', W / 2 - cw / 2 - 10, cy - 54, 64, c2, 2.2));
      p.push('<text x="' + (W / 2 + 40) + '" y="' + cy + '" text-anchor="middle" font-family="' + FONT + '" font-weight="700" font-size="62" fill="#fff">' + esc(ct) + '</text>');
    }

    /* 3. i lavori, su due colonne */
    var lav = (o.lavori || []).filter(Boolean).slice(0, 6);
    var ly = fy + fh + 18 + 130;
    if (lav.length) {
      p.push('<text x="' + W / 2 + '" y="' + ly + '" text-anchor="middle" font-family="' + FONT + '" font-weight="800" font-size="76" fill="' + c1 + '">I nostri lavori</text>');
      var col = lav.length > 3 ? 2 : 1, perCol = Math.ceil(lav.length / col);
      var colW = col === 2 ? 880 : 1300, x0 = col === 2 ? 130 : (W - colW) / 2;
      lav.forEach(function (l, i) {
        var cc = Math.floor(i / perCol), rr = i % perCol;
        var x = x0 + cc * (colW + 80), y = ly + 80 + rr * 210;
        var sl = adatta(l, 74, colW - 210, 44, 700);
        p.push('<circle cx="' + (x + 72) + '" cy="' + (y + 72) + '" r="72" fill="' + c2 + '"/>');
        p.push(icona(window.sitoIconaLavoro(l), x + 26, y + 26, 92, leggibile(c1, c2) === c1 ? c1 : '#fff', 2));
        p.push('<text x="' + (x + 180) + '" y="' + (y + 72 + sl * 0.35) + '" font-family="' + FONT + '" font-weight="700" font-size="' + sl + '" fill="#1a1a1a">' + esc(l) + '</text>');
      });
    }

    /* 4. in fondo: telefono grande e QR verso il sito */
    var by = 2130, bh = H - by;
    p.push('<rect x="0" y="' + by + '" width="' + W + '" height="' + bh + '" fill="' + c1 + '"/>');
    var tx = 140;
    p.push('<text x="' + tx + '" y="' + (by + 190) + '" font-family="' + FONT + '" font-weight="700" font-size="66" fill="' + c2 + '">' + (o.telefono ? (o.whatsapp ? 'Chiamaci o scrivici su WhatsApp' : 'Chiamaci') : 'Chiedi un preventivo') + '</text>');
    if (o.telefono) {
      var st = adatta(o.telefono, 150, 1050, 90, 800);
      p.push(icona(o.whatsapp ? 'wa' : 'tel', tx, by + 270, 120, '#fff', 2));
      p.push('<text x="' + (tx + 160) + '" y="' + (by + 380) + '" font-family="' + FONT + '" font-weight="800" font-size="' + st + '" fill="#fff">' + esc(o.telefono) + '</text>');
    }
    if (o.url) {
      var u = String(o.url).replace(/^https?:\/\//, '').replace(/\/$/, '');
      var su = adatta(u, 58, 1080, 36, 700);
      p.push('<text x="' + tx + '" y="' + (by + 560) + '" font-family="' + FONT + '" font-weight="700" font-size="' + su + '" fill="#fff">' + esc(u) + '</text>');
    }
    p.push('<text x="' + tx + '" y="' + (by + 690) + '" font-family="' + FONT + '" font-weight="400" font-size="46" fill="#fff" opacity=".75">Preventivo chiaro, voce per voce</text>');
    /* il QR in un riquadro bianco */
    var qx = 1360, qy = by + 110, ql = 600;
    p.push('<rect x="' + qx + '" y="' + qy + '" width="' + ql + '" height="' + (ql + 110) + '" rx="40" fill="#fff"/>');
    if (o.qr) p.push('<image x="' + (qx + 40) + '" y="' + (qy + 40) + '" width="' + (ql - 80) + '" height="' + (ql - 80) + '" href="' + esc(o.qr) + '"/>');
    else p.push('<rect x="' + (qx + 40) + '" y="' + (qy + 40) + '" width="' + (ql - 80) + '" height="' + (ql - 80) + '" fill="#eef2f7"/>');
    p.push('<text x="' + (qx + ql / 2) + '" y="' + (qy + ql + 50) + '" text-anchor="middle" font-family="' + FONT + '" font-weight="700" font-size="44" fill="' + c1 + '">Inquadra e guarda i lavori</text>');

    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">' + p.join('') + '</svg>';
  };

  /* ---------- le librerie si caricano solo quando servono ---------- */
  function carica(src, pronto) {
    return new Promise(function (ok, ko) {
      if (pronto()) return ok();
      var s = document.createElement('script');
      s.src = src; s.onload = function () { ok(); }; s.onerror = function () { ko(new Error('libreria')); };
      document.head.appendChild(s);
    });
  }
  /* 6 dic 2026 — statistiche di TrovaImpresa Studio Web: il QR porta «?da=qr» in coda, cosi' il sito
     sa che la visita arriva dalla locandina/cartello/adesivo (contaSito in sito.html).
     Il testo stampato sotto il QR resta l'indirizzo pulito. */
  function conQr(url) {
    var u = String(url || '');
    return /^https?:\/\//.test(u) && !/[?&]da=/.test(u) ? u + (u.indexOf('?') < 0 ? '?' : '&') + 'da=qr' : u;
  }
  window.sitoQrPng = async function (url, colore, margine) {
    await carica('https://cdn.jsdelivr.net/npm/qr-code-styling@1.6.0-rc.1/lib/qr-code-styling.js', function () { return !!window.QRCodeStyling; });
    var q = new window.QRCodeStyling({
      width: 800, height: 800, type: 'canvas', data: conQr(url), margin: margine || 0,
      qrOptions: { errorCorrectionLevel: 'M' },
      dotsOptions: { color: colore || '#0a2a4d', type: 'rounded' },
      cornersSquareOptions: { color: colore || '#0a2a4d', type: 'extra-rounded' },
      backgroundOptions: { color: '#ffffff' }
    });
    var blob = await q.getRawData('png');
    return await new Promise(function (ok) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.readAsDataURL(blob); });
  };

  /* svg -> immagine -> PDF A4 da stampare */
  window.sitoLocandinaPdf = async function (o, nomeFile) {
    if (o.url && !o.qr) o.qr = await window.sitoQrPng(o.url, o.c1);
    await carica('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', function () { return !!(window.jspdf && window.jspdf.jsPDF); });
    var svg = window.sitoLocandinaSvg(o);
    var img = await new Promise(function (ok, ko) {
      var im = new Image();
      im.onload = function () { ok(im); }; im.onerror = function () { ko(new Error('immagine')); };
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
    var cv = document.createElement('canvas');
    cv.width = 2480; cv.height = 3508;   /* A4 a 300 dpi */
    var g = cv.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
    g.drawImage(img, 0, 0, cv.width, cv.height);
    var pdf = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    pdf.addImage(cv.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, 297);
    pdf.save(nomeFile || 'locandina.pdf');
    return true;
  };

  /* =====================================================================
     5 dic 2026 — IL CARTELLO DI CANTIERE e L'ADESIVO PER IL FURGONE
     Stessi dati e stessi colori della locandina. o = { logo|null, nome,
     frase, citta, mestiere, telefono, whatsapp (bool), url, qr (dataURL), c1, c2 }
     ===================================================================== */
  /* il nome a capo senza mai tagliarlo: rimpicciolisce finché sta in «righe» righe (e in «alto») */
  function nomeARighe(nome, size, min, max, righe, alto) {
    var sz = size, r;
    for (; sz > min; sz -= 4) {
      r = aCapo(nome, sz, max, 12, 800);
      if (r.length <= righe && r.length * sz * 1.1 <= alto && r.every(function (x) { return largo(x, sz, 800) <= max; })) return { size: sz, righe: r };
    }
    return { size: min, righe: aCapo(nome, min, max, righe, 800) };
  }

  window.sitoCartelloSvg = function (o) {
    var c1 = o.c1 || '#0a2a4d', c2 = o.c2 || '#e8733a', W = 2100, H = 2970, p = [];
    p.push('<rect width="' + W + '" height="' + H + '" fill="#fff"/>');
    /* 1. in alto: «Lavori in corso» e il nome, grandi */
    var nr = nomeARighe(o.nome, 210, 100, 1850, 3, 560), sf = nr.size, righe = nr.righe;
    var th = 330 + righe.length * sf * 1.15 + (o.citta ? 120 : 0);
    p.push('<rect width="' + W + '" height="' + th + '" fill="' + c1 + '"/>');
    p.push('<rect y="' + th + '" width="' + W + '" height="22" fill="' + c2 + '"/>');
    p.push('<text x="' + W / 2 + '" y="200" text-anchor="middle" font-family="' + FONT + '" font-weight="800" font-size="104" fill="' + c2 + '">LAVORI IN CORSO</text>');
    righe.forEach(function (r, i) {
      p.push('<text x="' + W / 2 + '" y="' + (300 + sf * 0.9 + i * sf * 1.15) + '" text-anchor="middle" font-family="' + FONT + '" font-weight="800" font-size="' + sf + '" fill="#fff">' + esc(r) + '</text>');
    });
    if (o.citta) {
      var sub = [o.mestiere, o.citta].filter(Boolean).join(' · ');
      p.push('<text x="' + W / 2 + '" y="' + (th - 55) + '" text-anchor="middle" font-family="' + FONT + '" font-weight="700" font-size="74" fill="#fff" opacity=".9">' + esc(sub) + '</text>');
    }
    /* 2. il logo (se c'è) oppure la frase */
    var y0 = th + 22 + 80;
    if (o.logo) {
      var L = svgDentro(window.sitoLogoSvg(o.logo));
      var k = Math.min(1500 / L.w, 400 / L.h), lw = L.w * k, lh = L.h * k;
      p.push('<g transform="translate(' + ((W - lw) / 2) + ' ' + y0 + ') scale(' + k + ')">' + L.corpo + '</g>');
      y0 += lh + 40;
    } else if (o.frase) {
      var ff = 88, fr = aCapo(o.frase, ff, 1700, 2, 700);
      fr.forEach(function (r, i) {
        p.push('<text x="' + W / 2 + '" y="' + (y0 + ff * 0.9 + i * ff * 1.2) + '" text-anchor="middle" font-family="' + FONT + '" font-weight="700" font-size="' + ff + '" fill="' + c1 + '">' + esc(r) + '</text>');
      });
      y0 += fr.length * ff * 1.2 + 40;
    }
    /* 3. il QR grande, per chi passa */
    var by = 2420, qy = y0 + 50, ql = Math.min(1100, by - 70 - 150 - qy), qx = (W - ql) / 2;
    p.push('<rect x="' + (qx - 40) + '" y="' + (qy - 40) + '" width="' + (ql + 80) + '" height="' + (ql + 80) + '" rx="44" fill="#fff" stroke="' + c1 + '" stroke-width="14"/>');
    if (o.qr) p.push('<image x="' + qx + '" y="' + qy + '" width="' + ql + '" height="' + ql + '" href="' + esc(o.qr) + '"/>');
    else p.push('<rect x="' + qx + '" y="' + qy + '" width="' + ql + '" height="' + ql + '" fill="#eef2f7"/>');
    p.push('<text x="' + W / 2 + '" y="' + (qy + ql + 140) + '" text-anchor="middle" font-family="' + FONT + '" font-weight="800" font-size="76" fill="' + c1 + '">Inquadra e guarda i nostri lavori</text>');
    /* 4. in fondo: telefono e indirizzo */
    p.push('<rect y="' + by + '" width="' + W + '" height="' + (H - by) + '" fill="' + c1 + '"/>');
    if (o.telefono) {
      var st = adatta(o.telefono, 210, 1450, 100, 800), iw = 170, tw = largo(o.telefono, st, 800), tx = (W - (iw + 40 + tw)) / 2;
      p.push(icona(o.whatsapp ? 'wa' : 'tel', tx, by + 120, iw, c2, 2));
      p.push('<text x="' + (tx + iw + 40) + '" y="' + (by + 120 + 150) + '" font-family="' + FONT + '" font-weight="800" font-size="' + st + '" fill="#fff">' + esc(o.telefono) + '</text>');
    }
    if (o.url) {
      var u = String(o.url).replace(/^https?:\/\//, '').replace(/\/$/, ''), su = adatta(u, 70, 1800, 40, 700);
      p.push('<text x="' + W / 2 + '" y="' + (H - 85) + '" text-anchor="middle" font-family="' + FONT + '" font-weight="700" font-size="' + su + '" fill="#fff" opacity=".85">' + esc(u) + '</text>');
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">' + p.join('') + '</svg>';
  };

  /* adesivo per il furgone: 30 x 10 cm, orizzontale */
  window.sitoAdesivoSvg = function (o) {
    var c1 = o.c1 || '#0a2a4d', c2 = o.c2 || '#e8733a', W = 3000, H = 1000, p = [];
    p.push('<rect width="' + W + '" height="' + H + '" fill="#fff"/>');
    var bh = 130;
    p.push('<rect y="' + (H - bh - 22) + '" width="' + W + '" height="22" fill="' + c2 + '"/>');
    p.push('<rect y="' + (H - bh) + '" width="' + W + '" height="' + bh + '" fill="' + c1 + '"/>');
    var sub = [o.mestiere, o.citta].filter(Boolean).join(' · ');
    var lx = 110, lmax = 1900;
    /* nome (o logo) */
    var yFine = 80 + 360;
    if (o.logo) {
      var L = svgDentro(window.sitoLogoSvg(o.logo));
      var k = Math.min(lmax / L.w, 360 / L.h), lw = L.w * k, lh = L.h * k;
      p.push('<g transform="translate(' + lx + ' ' + (70 + (360 - lh) / 2) + ') scale(' + k + ')">' + L.corpo + '</g>');
    } else {
      var nr = nomeARighe(o.nome, 170, 70, lmax, 3, 330), sn = nr.size, rg = nr.righe;
      rg.forEach(function (r, i) {
        p.push('<text x="' + lx + '" y="' + (80 + sn * 0.9 + i * sn * 1.1) + '" font-family="' + FONT + '" font-weight="800" font-size="' + sn + '" fill="' + c1 + '">' + esc(r) + '</text>');
      });
      yFine = 80 + rg.length * sn * 1.1;
    }
    if (sub && !o.logo) p.push('<text x="' + lx + '" y="' + (yFine + 70) + '" font-family="' + FONT + '" font-weight="700" font-size="74" fill="' + leggibile(c1, c2) + '">' + esc(sub) + '</text>');
    /* telefono */
    if (o.telefono) {
      var st = adatta(o.telefono, 190, lmax - 190, 100, 800);
      var ty = Math.max(yFine + 150, 560);
      p.push(icona(o.whatsapp ? 'wa' : 'tel', lx, ty, 150, leggibile(c1, c2), 2));
      p.push('<text x="' + (lx + 190) + '" y="' + (ty + 125) + '" font-family="' + FONT + '" font-weight="800" font-size="' + st + '" fill="' + c1 + '">' + esc(o.telefono) + '</text>');
    }
    if (o.url) {
      var u = String(o.url).replace(/^https?:\/\//, '').replace(/\/$/, ''), su = adatta(u, 64, 2300, 36, 700);
      p.push('<text x="' + lx + '" y="' + (H - bh / 2 + 22) + '" font-family="' + FONT + '" font-weight="700" font-size="' + su + '" fill="#fff">' + esc(u) + '</text>');
    }
    /* QR a destra */
    var ql = 600, qx = W - 110 - ql - 40, qy = 90;
    p.push('<rect x="' + (qx - 40) + '" y="' + (qy - 20) + '" width="' + (ql + 80) + '" height="' + (ql + 130) + '" rx="40" fill="#fff" stroke="' + c1 + '" stroke-width="12"/>');
    if (o.qr) p.push('<image x="' + qx + '" y="' + qy + '" width="' + ql + '" height="' + ql + '" href="' + esc(o.qr) + '"/>');
    else p.push('<rect x="' + qx + '" y="' + qy + '" width="' + ql + '" height="' + ql + '" fill="#eef2f7"/>');
    p.push('<text x="' + (qx + ql / 2) + '" y="' + (qy + ql + 78) + '" text-anchor="middle" font-family="' + FONT + '" font-weight="800" font-size="50" fill="' + c1 + '">Inquadra e guarda</text>');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">' + p.join('') + '</svg>';
  };

  /* svg -> PDF (cartello A4 verticale, adesivo 300 x 100 mm) */
  async function pdfDaSvg(svg, wmm, hmm, nomeFile) {
    await carica('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', function () { return !!(window.jspdf && window.jspdf.jsPDF); });
    var img = await new Promise(function (ok, ko) {
      var im = new Image();
      im.onload = function () { ok(im); }; im.onerror = function () { ko(new Error('immagine')); };
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
    var cv = document.createElement('canvas');
    cv.width = Math.round(wmm / 25.4 * 300); cv.height = Math.round(hmm / 25.4 * 300);
    var g = cv.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
    g.drawImage(img, 0, 0, cv.width, cv.height);
    var pdf = new window.jspdf.jsPDF({ orientation: wmm > hmm ? 'landscape' : 'portrait', unit: 'mm', format: [wmm, hmm] });
    pdf.addImage(cv.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, wmm, hmm);
    pdf.save(nomeFile);
    return true;
  }
  window.sitoCartelloPdf = async function (o, nomeFile) {
    if (o.url && !o.qr) o.qr = await window.sitoQrPng(o.url, o.c1);
    return pdfDaSvg(window.sitoCartelloSvg(o), 210, 297, nomeFile || 'cartello-cantiere.pdf');
  };
  window.sitoAdesivoPdf = async function (o, nomeFile) {
    if (o.url && !o.qr) o.qr = await window.sitoQrPng(o.url, o.c1);
    return pdfDaSvg(window.sitoAdesivoSvg(o), 300, 100, nomeFile || 'adesivo-furgone.pdf');
  };
  /* 22 dic 2026 — attrezzi in prestito a js/adesivo-cantiere.js (l'adesivo gratis dei pannelli) */
  window.sitoAttrezzi = { esc: esc, nomeARighe: nomeARighe, pdfDaSvg: pdfDaSvg, carica: carica, FONT: FONT };

})();
