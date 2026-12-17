/* 17 dic 2026 — Le 4 proposte di locandina le fa il SITO, da solo (niente Alex, niente attesa).
   Uso: locandineAuto({nome, mestiere, citta, logoUrl, nota, voci (da Emilia, opzionale), variante}) -> Promise<Blob[4]> (PNG 800x520).
   Le voci vengono dalla descrizione scritta dal cliente (una per riga / virgola). variante 0,1,2…
   cambia i colori: «Rifate le proposte» = variante successiva. Niente telefono sopra l'immagine
   (i dati stanno sotto la locandina, deciso il 10 dic). */
(function () {
  var W = 800, H = 520, FF = 'Montserrat, "Segoe UI", Arial, sans-serif';
  var TAVOLE = [
    { blu: '#0a2a4d', blu2: '#0f3a68', griglia: '#10345c', acc: '#ff8800', chiaro: '#9fe3f5', gA: '#26bed6', gB: '#143c78' },
    { blu: '#14392b', blu2: '#1c4d3a', griglia: '#1a4535', acc: '#f5b301', chiaro: '#bff0d4', gA: '#2fb57a', gB: '#0f4a35' },
    { blu: '#3a1450', blu2: '#4d1c69', griglia: '#45195f', acc: '#ff8800', chiaro: '#e3c9f5', gA: '#a35be0', gB: '#3a1450' }
  ];
  function pulisci(t) { return String(t || '').replace(/\s+/g, ' ').trim(); }
  function voci(nota, mestiere) {
    var out = [], visti = {};
    String(nota || '').split(/[\n;,.•·]+/).forEach(function (p) {
      p = pulisci(p).replace(/^(e|ed|anche)\s+/i, '');
      if (p.length < 3 || p.length > 38) return;
      var k = p.toLowerCase(); if (visti[k]) return; visti[k] = 1;
      out.push(p.charAt(0).toUpperCase() + p.slice(1));
    });
    if (!out.length && mestiere) out.push(pulisci(mestiere));
    return out.slice(0, 6);
  }
  function carica(url) {
    return new Promise(function (ok) {
      if (!url) return ok(null);
      var i = new Image(); i.crossOrigin = 'anonymous';
      i.onload = function () { ok(i); }; i.onerror = function () { ok(null); };
      i.src = url + (/^data:/.test(url) ? '' : (url.indexOf('?') < 0 ? '?' : '&') + 'c=1');
    });
  }
  function tela() { var c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; }
  function rr(x, a, b, w, h, r, f) { x.beginPath(); x.roundRect(a, b, w, h, r); x.fillStyle = f; x.fill(); }
  function font(x, sz, wt) { x.font = wt + ' ' + sz + 'px ' + FF; }
  function T(x, t, a, b, sz, wt, col, al) { font(x, sz, wt); x.fillStyle = col; x.textAlign = al || 'left'; x.textBaseline = 'top'; x.fillText(t, a, b); }
  // scrive una riga che ci sta sempre: rimpicciolisce il carattere fino a farcela
  function TF(x, t, a, b, sz, wt, col, al, maxw) {
    while (sz > 16) { font(x, sz, wt); if (x.measureText(t).width <= maxw) break; sz -= 1; }
    T(x, t, a, b, sz, wt, col, al);
  }
  // va a capo (max righe) rimpicciolendo poco: mai testo minuscolo
  function adatta(x, t, maxw, sz, wt, maxR) {
    for (; sz >= 17; sz -= 1) {
      font(x, sz, wt); var righe = [], cur = '';
      t.split(' ').forEach(function (p) { var prova = cur ? cur + ' ' + p : p; if (x.measureText(prova).width <= maxw || !cur) cur = prova; else { righe.push(cur); cur = p; } });
      righe.push(cur);
      if (righe.length <= maxR && righe.every(function (r) { return x.measureText(r).width <= maxw; })) return { righe: righe, sz: sz };
    }
    return { righe: [t], sz: 17 };
  }
  function grid(x, col) { x.strokeStyle = col; x.lineWidth = 1; for (var i = 0; i <= W; i += 40) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); } for (var j = 0; j <= H; j += 40) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke(); } }
  // il logo: intero, mai tagliato; se manca, una sigla in un cerchio
  function logo(x, L, nome, bx, by, bw, bh, fondo, col) {
    if (L) {
      var w = bw, h = w * L.naturalHeight / L.naturalWidth; if (h > bh) { h = bh; w = h * L.naturalWidth / L.naturalHeight; }
      x.drawImage(L, bx + (bw - w) / 2, by + (bh - h) / 2, w, h);
    } else {
      var d = Math.min(bw, bh), cx = bx + bw / 2, cy = by + bh / 2;
      x.beginPath(); x.arc(cx, cy, d / 2, 0, 7); x.fillStyle = fondo; x.fill();
      var s = pulisci(nome).split(' ').filter(Boolean).slice(0, 2).map(function (p) { return p.charAt(0).toUpperCase(); }).join('');
      T(x, s || '★', cx, cy - d * 0.27, Math.round(d * 0.5), 800, col, 'center');
    }
  }
  function schedaLogo(x, L, nome, bx, by, bw, bh, t) {
    rr(x, bx, by, bw, bh, 18, '#f5f5f5'); logo(x, L, nome, bx + 12, by + 10, bw - 24, bh - 20, t.blu, '#fff');
  }
  // 4 stili ------------------------------------------------------------------
  function stile1(d, t) { // blu a quadretti: logo in alto + caselle con le voci
    var c = tela(), x = c[1]; x.fillStyle = t.blu; x.fillRect(0, 0, W, H); grid(x, t.griglia);
    schedaLogo(x, d.L, d.nome, 30, 24, 740, 214, t);
    var v = d.voci, n = Math.min(v.length, 6), cols = n > 4 ? 3 : 2, righe = Math.ceil(n / cols), cw = (740 - (cols - 1) * 10) / cols, ch = Math.min(100, (226 - (righe - 1) * 10) / righe);
    v.slice(0, n).forEach(function (s, i) {
      var cx = 30 + (i % cols) * (cw + 10), cy = 258 + Math.floor(i / cols) * (ch + 10);
      rr(x, cx, cy, cw, ch, 14, t.blu2); x.fillStyle = t.acc; x.fillRect(cx + 14, cy + ch / 2 - 22, 5, 44);
      var a = adatta(x, s, cw - 52, 26, 700, 2), h = a.righe.length * a.sz * 1.15, y0 = cy + (ch - h) / 2;
      a.righe.forEach(function (r, k) { T(x, r, cx + 32, y0 + k * a.sz * 1.15, a.sz, 700, '#fff'); });
    });
    if (!n) TF(x, d.nome, 400, 340, 40, 800, '#fff', 'center', 700);
    return c[0];
  }
  function stile2(d, t) { // bianca pulita
    var c = tela(), x = c[1]; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = t.gA; x.fillRect(0, 0, W, 12); x.fillStyle = t.blu; x.fillRect(0, H - 12, W, 12);
    logo(x, d.L, d.nome, 60, 34, 680, 250, t.blu, '#fff');
    TF(x, d.nome, 400, 300, 30, 800, t.blu, 'center', 700);
    var riga = d.voci.slice(0, 3).join('  ·  '), riga2 = d.voci.slice(3, 6).join('  ·  ');
    if (riga) TF(x, riga, 400, 346, 26, 700, '#4b5d73', 'center', 740);
    if (riga2) TF(x, riga2, 400, 384, 24, 600, '#4b5d73', 'center', 740);
    rr(x, 230, 436, 340, 48, 24, t.acc); TF(x, d.citta ? d.citta : 'Chiedi un preventivo', 400, 447, 22, 800, '#fff', 'center', 300);
    return c[0];
  }
  function stile3(d, t) { // diviso: titolo a sinistra, logo a destra
    var c = tela(), x = c[1]; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
    x.save(); x.beginPath(); x.rect(0, 0, 400, H); x.clip(); x.fillStyle = t.blu; x.fillRect(0, 0, 400, H); grid(x, t.griglia); x.restore();
    var parole = pulisci(d.nome).split(' '), m = Math.ceil(parole.length / 2), r1 = parole.slice(0, m).join(' '), r2 = parole.slice(m).join(' ');
    TF(x, r1.toUpperCase(), 34, 38, 46, 800, '#fff', 'left', 340); if (r2) TF(x, r2.toUpperCase(), 34, 96, 46, 800, '#fff', 'left', 340);
    x.fillStyle = t.acc; x.fillRect(34, 168, 100, 6);
    d.voci.slice(0, 4).forEach(function (s, j) { TF(x, s, 34, 194 + j * 50, 30, 700, t.chiaro, 'left', 340); });
    if (d.citta) T(x, d.citta, 34, 452, 22, 800, t.acc);
    schedaLogo(x, d.L, d.nome, 430, 100, 340, 300, t);
    return c[0];
  }
  function stile4(d, t) { // sfumato come i colori del logo
    var c = tela(), x = c[1], g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, t.gA); g.addColorStop(1, t.gB); x.fillStyle = g; x.fillRect(0, 0, W, H);
    rr(x, 40, 36, 260, 260, 24, '#f5f5f5'); logo(x, d.L, d.nome, 52, 48, 236, 236, t.blu, '#fff');
    var parole = pulisci(d.nome).split(' '), m = Math.ceil(parole.length / 2);
    TF(x, parole.slice(0, m).join(' ').toUpperCase(), 330, 44, 34, 800, '#fff', 'left', 430);
    if (parole.slice(m).length) TF(x, parole.slice(m).join(' ').toUpperCase(), 330, 90, 34, 800, '#fff', 'left', 430);
    if (d.mestiere) TF(x, d.mestiere, 330, 146, 24, 600, t.chiaro, 'left', 430);
    if (d.citta) TF(x, d.citta, 330, 190, 26, 800, '#fff', 'left', 430);
    rr(x, 40, 322, 720, 160, 20, '#fff');
    var v = d.voci.slice(0, 6), n = v.length, y0 = 322 + (160 - Math.min(3, Math.ceil(n / 2)) * 46) / 2 + 2;
    v.forEach(function (s, i) { var col = i % 2, riga = Math.floor(i / 2); TF(x, '✓ ' + s, 62 + col * 350, y0 + riga * 46, 25, 700, t.blu, 'left', 322); });
    return c[0];
  }
  var STILI = [stile1, stile2, stile3, stile4];
  function aBlob(c) { return new Promise(function (ok) { c.toBlob(ok, 'image/png'); }); }

  window.locandineAuto = async function (d) {
    var t = TAVOLE[(d.variante || 0) % TAVOLE.length];
    var L = await carica(d.logoUrl);
    var dati = { L: L, nome: pulisci(d.nome) || 'La tua impresa', mestiere: pulisci(d.mestiere), citta: pulisci(d.citta), voci: (Array.isArray(d.voci) && d.voci.length) ? d.voci.slice(0, 6).map(pulisci) : voci(d.nota, d.mestiere) };
    // la 2ª variante parte da un altro stile, cosi' «rifate» non rimanda le stesse 4 nello stesso ordine
    var ordine = STILI.map(function (_, i) { return STILI[(i + (d.variante || 0)) % 4]; });
    return Promise.all(ordine.map(function (f) { return aBlob(f(dati, t)); }));
  };
  window.locandineAuto._voci = voci;
})();
