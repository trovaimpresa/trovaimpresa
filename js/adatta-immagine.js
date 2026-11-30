/*
 * 30 nov 2026 — ADATTA L'IMMAGINE ALLO SPAZIO (un pezzo solo per tutti).
 *
 * Una foto lunga e stretta, o una locandina con le strisce nere ai lati, in
 * uno spazio largo restava piccola. Qui:
 *   1) si tolgono i bordi tutti dello stesso colore (strisce nere, bianco);
 *   2) un logo su fondo bianco entra INTERO nello spazio, mai tagliato;
 *   3) una foto o una locandina si ingrandisce fino a riempire tutto lo spazio,
 *      senza bordi ne' sfumature (decisione di Alex, 30 nov 2026).
 *
 * Uso:   tiAdatta.canvas(img, 800, 520)     -> canvas, o null se non riesce
 *        tiAdatta.su(imgEl, url, 800, 520)  -> cambia imgEl.src quando e' pronto
 *        tiAdatta.file(file, 800, 520)      -> Promise<Blob JPEG> (per i caricamenti)
 * Se qualcosa va storto (immagine di un altro sito, browser vecchio) non fa
 * niente e l'immagine resta com'era.
 */
(function () {
  'use strict';
  var T = 12;   // quanto puo' variare il colore del bordo per contare "uguale"

  function misura(src) {
    return { w: src.naturalWidth || src.videoWidth || src.width, h: src.naturalHeight || src.videoHeight || src.height };
  }

  // Trova il riquadro del disegno vero, senza i bordi di un solo colore.
  function trovaContenuto(src, W, H) {
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);      // il trasparente conta come bianco
    x.drawImage(src, 0, 0, W, H);
    var d = x.getImageData(0, 0, W, H).data;
    var r0 = d[0], g0 = d[1], b0 = d[2];
    function uguale(i) {
      return Math.abs(d[i] - r0) < T && Math.abs(d[i + 1] - g0) < T && Math.abs(d[i + 2] - b0) < T;
    }
    function colonnaVuota(cx) { for (var y = 0; y < H; y += 2) if (!uguale((y * W + cx) * 4)) return false; return true; }
    function rigaVuota(cy) { for (var xx = 0; xx < W; xx += 2) if (!uguale((cy * W + xx) * 4)) return false; return true; }
    var sx = 0;      while (sx < W - 1 && colonnaVuota(sx)) sx++;
    var dx = W - 1;  while (dx > sx && colonnaVuota(dx)) dx--;
    var su = 0;      while (su < H - 1 && rigaVuota(su)) su++;
    var gi = H - 1;  while (gi > su && rigaVuota(gi)) gi--;
    var lc = dx - sx + 1, hc = gi - su + 1;
    if (lc < W * 0.2 || hc < H * 0.2) { sx = 0; su = 0; lc = W; hc = H; }   // quasi tutta vuota: non tocco
    // Quanto del disegno e' quasi bianco? Un logo su fondo bianco e' tutto chiaro
    // (si lascia il bianco pulito); una foto con le strisce bianche intorno no
    // (si riempie con la foto sfocata).
    var bianchi = 0, tot = 0;
    for (var yy = su; yy < su + hc; yy += 3) {
      for (var xx2 = sx; xx2 < sx + lc; xx2 += 3) {
        var k = (yy * W + xx2) * 4; tot++;
        if (d[k] > 235 && d[k + 1] > 235 && d[k + 2] > 235) bianchi++;
      }
    }
    return { sx: sx, su: su, lc: lc, hc: hc, chiaro: (r0 > 235 && g0 > 235 && b0 > 235), bianco: tot ? bianchi / tot : 1 };
  }

  // Sfondo sfocato: si rimpicciolisce molto e si riallarga (sfocatura che
  // funziona su tutti i browser, anche iPhone, senza filtri speciali).
  function sfondoSfocato(g, src, c, FW, FH) {
    var k = Math.max(FW / c.lc, FH / c.hc);
    var cw = FW / k, ch = FH / k;
    var ox = c.sx + (c.lc - cw) / 2, oy = c.su + (c.hc - ch) / 2;
    var w1 = Math.max(12, Math.round(FW / 10)), h1 = Math.max(12, Math.round(FH / 10));
    var w2 = Math.max(6, Math.round(FW / 40)), h2 = Math.max(6, Math.round(FH / 40));
    var a = document.createElement('canvas'); a.width = w1; a.height = h1;
    var ag = a.getContext('2d'); ag.imageSmoothingQuality = 'high';
    ag.drawImage(src, ox, oy, cw, ch, 0, 0, w1, h1);
    var b = document.createElement('canvas'); b.width = w2; b.height = h2;
    var bg = b.getContext('2d'); bg.imageSmoothingQuality = 'high';
    bg.drawImage(a, 0, 0, w1, h1, 0, 0, w2, h2);
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(b, 0, 0, w2, h2, 0, 0, FW, FH);
    g.fillStyle = 'rgba(255,255,255,.28)';   // un velo chiaro: il disegno davanti resta il protagonista
    g.fillRect(0, 0, FW, FH);
  }

  function canvas(src, FW, FH) {
    try {
      var m = misura(src);
      if (!m.w || !m.h) return null;
      // per cercare i bordi basta una copia piccola (max 400 px di lato lungo)
      var rid = Math.min(1, 400 / Math.max(m.w, m.h));
      var AW = Math.max(1, Math.round(m.w * rid)), AH = Math.max(1, Math.round(m.h * rid));
      var cp = trovaContenuto(src, AW, AH);
      // riporto il riquadro alla misura vera dell'immagine
      var c = { sx: cp.sx / rid, su: cp.su / rid, lc: cp.lc / rid, hc: cp.hc / rid, chiaro: cp.chiaro, bianco: cp.bianco };
      var out = document.createElement('canvas');
      out.width = FW; out.height = FH;
      var g = out.getContext('2d');
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, FW, FH);
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      var logoSuBianco = c.chiaro && c.bianco >= 0.3;   // logo: pieno di bianco
      var rapporto = (c.lc / c.hc) / (FW / FH);          // 1 = stessa forma dello spazio
      if (logoSuBianco) {
        // logo su fondo bianco: entra intero, mai tagliato
        var s1 = Math.min(FW / c.lc, FH / c.hc) * 0.97;   // un filo d aria: le lettere non toccano il bordo
        var w1 = c.lc * s1, h1 = c.hc * s1;
        g.drawImage(src, c.sx, c.su, c.lc, c.hc, (FW - w1) / 2, (FH - h1) / 2, w1, h1);
      } else {
        // foto o locandina: ingrandita fino a riempire tutto lo spazio, niente bordi.
        // Se e' piu' alta che larga si taglia tenendo la parte un po' sopra il centro.
        var k = Math.max(FW / c.lc, FH / c.hc);
        var cw = FW / k, ch = FH / k;
        var ox = c.sx + (c.lc - cw) / 2;
        var oy = c.su + (c.hc - ch) * (c.hc > c.lc ? 0.4 : 0.5);
        g.drawImage(src, ox, oy, cw, ch, 0, 0, FW, FH);
      }
      return out;
    } catch (e) { return null; }
  }

  function carica(url, cross) {
    return new Promise(function (ok, ko) {
      var p = new Image();
      if (cross) p.crossOrigin = 'anonymous';
      p.onload = function () { ok(p); };
      p.onerror = function () { ko(new Error('immagine non caricata')); };
      p.src = url;
    });
  }

  // Cambia imgEl.src con la versione adattata, appena pronta.
  function su(imgEl, url, FW, FH) {
    if (!imgEl || !url) return;
    carica(url, true).then(function (p) {
      var out = canvas(p, FW, FH);
      if (out) imgEl.src = out.toDataURL('image/jpeg', 0.92);
    }).catch(function () { /* resta l'immagine com'era */ });
  }

  // Da un file scelto dal cliente a un JPEG gia' della misura dello spazio.
  function file(f, FW, FH) {
    var url = URL.createObjectURL(f);
    return carica(url, false).then(function (p) {
      var out = canvas(p, FW, FH);
      URL.revokeObjectURL(url);
      if (!out) throw new Error('adattamento non riuscito');
      return new Promise(function (ok, ko) {
        out.toBlob(function (b) { b ? ok(b) : ko(new Error('adattamento non riuscito')); }, 'image/jpeg', 0.9);
      });
    });
  }

  // Solo lo sfondo sfocato di tutta l'immagine (serve all'editor «Sposta e ingrandisci»).
  function sfondo(g, src, FW, FH) {
    try {
      var m = misura(src);
      if (!m.w || !m.h) return false;
      sfondoSfocato(g, src, { sx: 0, su: 0, lc: m.w, hc: m.h }, FW, FH);
      return true;
    } catch (e) { return false; }
  }

  window.tiAdatta = { canvas: canvas, su: su, file: file, sfondo: sfondo };
})();
