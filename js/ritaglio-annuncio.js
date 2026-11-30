/*
 * 30 nov 2026 — «SPOSTA E INGRANDISCI» per le pubblicita' gia' online
 * (Alex: «non aspettiamo che lo chiedano»). Il cliente vede la sua immagine
 * dentro un riquadro della forma dello spazio (400x260): la trascina, la
 * ingrandisce, sceglie lo sfondo (sfocato o bianco) e salva. Esce un JPEG
 * 800x520, uguale a quello del modulo d'acquisto.
 *
 * Uso:  tiRitaglio.apri(contenitore, urlImmagine, function (blob) { ...salva... })
 * Il contenitore si svuota e si riempie con l'editor. Annulla lo svuota.
 */
(function () {
  'use strict';

  function el(tag, css, testo) {
    var e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (testo != null) e.textContent = testo;
    return e;
  }
  var BTN = 'border:1px solid #c3cfdd;background:#fff;color:#0a2a4d;border-radius:8px;padding:9px 12px;font:inherit;font-size:14px;font-weight:700;cursor:pointer;';
  var BTN_ARANCIO = 'border:0;background:#ff8800;color:#fff;border-radius:8px;padding:10px 16px;font:inherit;font-size:15px;font-weight:800;cursor:pointer;';

  function apri(box, url, salva) {
    box.innerHTML = '';
    var st = { nw: 0, nh: 0, base: 1, s: 1, x: 0, y: 0, sfocato: false, pronto: false };

    var guida = el('div', 'font-size:14px;color:#4b5d73;margin:6px 0 8px', 'Trascina l’immagine per spostarla, usa la barra per ingrandirla.');
    var frame = el('div', 'position:relative;width:100%;max-width:400px;aspect-ratio:400/260;overflow:hidden;border:1px solid #cfd8e3;border-radius:10px;background:#fff;touch-action:none;cursor:grab');
    var bg = el('div', 'position:absolute;inset:0;background-position:center;background-size:cover;filter:blur(14px);transform:scale(1.3);opacity:.75');
    bg.style.backgroundImage = 'url("' + String(url).replace(/"/g, '%22') + '")';
    var im = new Image();
    im.crossOrigin = 'anonymous'; im.alt = '';
    im.style.cssText = 'position:absolute;left:0;top:0;transform-origin:0 0;max-width:none;user-select:none;-webkit-user-drag:none;pointer-events:none';
    frame.appendChild(bg); frame.appendChild(im);

    var riga = el('div', 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px;max-width:400px');
    var etZoom = el('span', 'font-size:14px;color:#4b5d73', 'Ingrandisci');
    var zoom = el('input', 'flex:1;min-width:120px'); zoom.type = 'range'; zoom.min = 100; zoom.max = 400; zoom.value = 100;
    riga.appendChild(etZoom); riga.appendChild(zoom);

    var riga2 = el('div', 'display:flex;flex-wrap:wrap;gap:8px;margin-top:10px');
    var bEntra = el('button', BTN, 'Falla entrare tutta'); bEntra.type = 'button';
    var bRiempi = el('button', BTN, 'Riempi il riquadro'); bRiempi.type = 'button';
    var bSfondo = el('button', BTN, 'Sfondo: bianco'); bSfondo.type = 'button';
    riga2.appendChild(bEntra); riga2.appendChild(bRiempi); riga2.appendChild(bSfondo);

    var riga3 = el('div', 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px');
    var bSalva = el('button', BTN_ARANCIO, 'Salva'); bSalva.type = 'button';
    var bAnnulla = el('button', BTN, 'Annulla'); bAnnulla.type = 'button';
    var msg = el('span', 'font-size:14px;font-weight:700');
    riga3.appendChild(bSalva); riga3.appendChild(bAnnulla); riga3.appendChild(msg);

    [guida, frame, riga, riga2, riga3].forEach(function (n) { box.appendChild(n); });

    function misure() { return { w: frame.clientWidth, h: frame.clientHeight }; }

    function centra(modo) {
      var m = misure();
      if (!m.w || !m.h || !st.nw) return false;
      st.base = (modo === 'riempi') ? Math.max(m.w / st.nw, m.h / st.nh) : Math.min(m.w / st.nw, m.h / st.nh);
      st.s = 1; zoom.value = 100;
      st.x = (m.w - st.nw * st.base) / 2;
      st.y = (m.h - st.nh * st.base) / 2;
      return true;
    }

    function disegna() {
      if (!st.pronto) return;
      var m = misure(), sc = st.base * st.s;
      var lw = st.nw * sc, lh = st.nh * sc;
      // niente buchi se l'immagine e' piu' grande del riquadro; centrata se e' piu' piccola
      st.x = (lw >= m.w) ? Math.min(0, Math.max(m.w - lw, st.x)) : (m.w - lw) / 2;
      st.y = (lh >= m.h) ? Math.min(0, Math.max(m.h - lh, st.y)) : (m.h - lh) / 2;
      im.style.width = st.nw + 'px';
      im.style.height = st.nh + 'px';
      im.style.transform = 'translate(' + st.x + 'px,' + st.y + 'px) scale(' + sc + ')';
      bg.style.display = st.sfocato ? 'block' : 'none';
    }

    im.onload = function () {
      st.nw = im.naturalWidth; st.nh = im.naturalHeight; st.pronto = true;
      if (centra()) disegna();
    };
    im.onerror = function () { msg.style.color = '#c92a2a'; msg.textContent = 'Non riesco a caricare l’immagine.'; };
    im.src = url;

    var giu = false, px = 0, py = 0;
    frame.addEventListener('pointerdown', function (e) {
      giu = true; px = e.clientX; py = e.clientY; frame.style.cursor = 'grabbing';
      try { frame.setPointerCapture(e.pointerId); } catch (x) { /* ok */ }
    });
    frame.addEventListener('pointermove', function (e) {
      if (!giu) return;
      st.x += e.clientX - px; st.y += e.clientY - py; px = e.clientX; py = e.clientY; disegna();
    });
    function su() { giu = false; frame.style.cursor = 'grab'; }
    frame.addEventListener('pointerup', su);
    frame.addEventListener('pointercancel', su);

    zoom.addEventListener('input', function () {
      var m = misure(), vecchia = st.s; st.s = zoom.value / 100;
      var f = st.s / vecchia;
      st.x = m.w / 2 - (m.w / 2 - st.x) * f;
      st.y = m.h / 2 - (m.h / 2 - st.y) * f;
      disegna();
    });
    bEntra.addEventListener('click', function () { if (centra('entra')) disegna(); });
    bRiempi.addEventListener('click', function () { if (centra('riempi')) disegna(); });
    bSfondo.addEventListener('click', function () {
      st.sfocato = !st.sfocato;
      bSfondo.textContent = 'Sfondo: ' + (st.sfocato ? 'sfocato' : 'bianco');
      disegna();
    });
    bAnnulla.addEventListener('click', function () { box.innerHTML = ''; });

    bSalva.addEventListener('click', function () {
      if (!st.pronto) { msg.style.color = '#c92a2a'; msg.textContent = 'Aspetta che si carichi l’immagine.'; return; }
      try {
        var m = misure();
        var cv = document.createElement('canvas'); cv.width = 800; cv.height = 520;
        var g = cv.getContext('2d');
        g.fillStyle = '#ffffff'; g.fillRect(0, 0, 800, 520);
        if (st.sfocato && window.tiAdatta && window.tiAdatta.sfondo) window.tiAdatta.sfondo(g, im, 800, 520);
        var kx = 800 / m.w, ky = 520 / m.h, sc = st.base * st.s;
        g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
        g.drawImage(im, 0, 0, st.nw, st.nh, st.x * kx, st.y * ky, st.nw * sc * kx, st.nh * sc * ky);
        bSalva.disabled = true; bSalva.textContent = 'Salvo…'; msg.textContent = '';
        cv.toBlob(function (b) {
          if (!b) { bSalva.disabled = false; bSalva.textContent = 'Salva'; msg.style.color = '#c92a2a'; msg.textContent = 'Non riesco a salvare.'; return; }
          Promise.resolve(salva(b)).catch(function (e) {
            bSalva.disabled = false; bSalva.textContent = 'Salva';
            msg.style.color = '#c92a2a'; msg.textContent = '❌ ' + (e && e.message || 'Non riesco a salvare.');
          });
        }, 'image/jpeg', 0.9);
      } catch (e) { msg.style.color = '#c92a2a'; msg.textContent = 'Non riesco a salvare.'; }
    });
  }

  window.tiRitaglio = { apri: apri };
})();
