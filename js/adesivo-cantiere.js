/* =====================================================================
   22 dic 2026 — L'ADESIVO GRATIS PER IL CARTELLONE DEL CANTIERE
   Sta in «QR Code profilo» dei tre pannelli (impresa, artigiano,
   professionisti). Un foglio A4 in PDF: «Guarda i nostri lavori», il
   codice, il nome dell'impresa, il logo TrovaImpresa.
   Non e' l'adesivo per il furgone di Studio Web (js/sito-logo.js):
   da li' prende solo gli attrezzi (window.sitoAttrezzi).

   IL CODICE porta a trovaimpresa.com/q/<id>, che netlify.toml gira alla
   scheda con «da=adesivo». ⛔ L'indirizzo /q/ e' STAMPATO sui cartelloni:
   non si toglie e non si cambia mai (si puo' cambiare dove porta).

   SI CONTA: chi scarica (profilo_segna('adesivo')) e chi arriva dal
   codice (js/conta-cliente.js, tipo 'codice'). Numeri in Admin →
   Messaggi → «Quante domande». SQL: sql/2026-12-22-adesivo.sql
   ===================================================================== */
(function () {
  'use strict';
  var BLU = '#0a2a4d', ARANCIO = '#ff8800', W = 2100, H = 2970;   /* decimi di mm: A4 */

  window.adesivoUrl = function (id) { return 'https://trovaimpresa.com/q/' + id; };

  /* il codice disegnato a quadretti DENTRO il foglio: niente immagini annidate
     (l'iPhone a volte le lascia bianche quando il foglio diventa PDF) */
  function codiceSvg(url, x, y, lato) {
    var q = new window.QRCodeStyling({ width: 300, height: 300, type: 'canvas', data: url, qrOptions: { errorCorrectionLevel: 'Q' } })._qr;
    var n = q.getModuleCount(), m = lato / n, d = '';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) {
      if (!q.isDark(r, c)) continue;
      var c0 = c; while (c + 1 < n && q.isDark(r, c + 1)) c++;
      d += 'M' + c0 + ' ' + r + 'h' + (c - c0 + 1) + 'v1h-' + (c - c0 + 1) + 'z';
    }
    return '<path transform="translate(' + x + ' ' + y + ') scale(' + m + ')" d="' + d + '" fill="' + BLU + '" shape-rendering="crispEdges"/>';
  }

  /* o = { nome, url, logo: <testo del file svg del logo TrovaImpresa> } */
  window.adesivoCantiereSvg = function (o) {
    var T = window.sitoAttrezzi, F = ' font-family="' + T.FONT + '" font-weight="800" text-anchor="middle"', p = [], X = W / 2;
    p.push('<rect width="' + W + '" height="' + H + '" fill="#fff"/>');
    /* la fascia blu in alto */
    p.push('<path d="M80 160a80 80 0 0 1 80-80H1940a80 80 0 0 1 80 80V660H80z" fill="' + BLU + '"/><rect x="80" y="660" width="1940" height="24" fill="' + ARANCIO + '"/>');
    p.push('<text x="' + X + '" y="335"' + F + ' font-size="238" fill="#fff">Guarda i</text>');
    p.push('<text x="' + X + '" y="580"' + F + ' font-size="238" fill="#fff">nostri lavori</text>');
    /* il codice: intorno resta bianco per 4 quadretti, se no il telefono fatica */
    p.push(codiceSvg(o.url, 415, 862, 1270));
    p.push('<text x="' + X + '" y="2272"' + F + ' font-size="104" fill="' + BLU + '">Inquadra col telefono</text>');
    /* chi e' */
    var nr = T.nomeARighe(o.nome, 140, 56, 1760, 2, 190), s = nr.size, y0 = nr.righe.length > 1 ? 2392 : 2432;
    nr.righe.forEach(function (r, i) {
      p.push('<text x="' + X + '" y="' + (y0 + i * s * 1.12) + '"' + F + ' font-size="' + s + '" fill="' + BLU + '">' + T.esc(r) + '</text>');
    });
    /* il logo TrovaImpresa, vero, preso dal file del sito */
    if (o.logo) {
      var dentro = o.logo.replace(/<!--[\s\S]*?-->/g, '').replace(/<(metadata|defs)>[\s\S]*?<\/\1>/g, '').replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
      var k = 0.64;   /* il disegno sta fra x -200 e 1040, y 106 e 560 */
      p.push('<g transform="translate(' + (X - 420 * k) + ' ' + (2550 - 106 * k) + ') scale(' + k + ')">' + dentro + '</g>');
    }
    /* il bordo da ritagliare */
    p.push('<rect x="80" y="80" width="1940" height="2810" rx="80" fill="none" stroke="' + BLU + '" stroke-width="16"/>');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">' + p.join('') + '</svg>';
  };

  async function prepara() {
    var i = impresaCorrente, l = '';
    await _caricaQRCodeStylingLib();
    var r = await fetch('/img/trovaimpresa-logo.svg'); if (r.ok) l = await r.text();
    return window.adesivoCantiereSvg({ nome: String(i.nome_attivita || i.nome || '').trim() || 'La tua impresa', url: window.adesivoUrl(i.id), logo: l });
  }

  async function scarica(b, msg) {
    b.disabled = true; var t = b.innerHTML; b.textContent = 'Preparo il PDF…'; msg.hidden = true;
    try {
      await window.sitoAttrezzi.pdfDaSvg(await prepara(), 210, 297, 'adesivo-cantiere-trovaimpresa.pdf');
      msg.textContent = 'Scaricato. Stampalo e attaccalo al cartellone.'; msg.className = 'ac-msg ac-ok';
      try { sb.rpc('profilo_segna', { _che: 'adesivo' }).then(function () {}, function () {}); } catch (e) {}
    } catch (e) {
      console.error('adesivo:', e);
      msg.textContent = 'Il PDF non è partito. Controlla la connessione e riprova.'; msg.className = 'ac-msg ac-ko';
    }
    msg.hidden = false; b.disabled = false; b.innerHTML = t;
  }

  var CSS = '#sec-qrcode .ac-card{display:grid;grid-template-columns:360px minmax(0,1fr);gap:18px 32px;align-items:center;background:#fff;border-radius:18px;padding:28px;margin-bottom:22px;box-shadow:0 12px 32px rgba(10,42,77,.08);border:1px solid #e3e8ef}' +
    '#sec-qrcode .ac-foglio{background:#eef3fa;border-radius:18px;padding:22px;min-height:340px;display:flex;align-items:center;justify-content:center}' +
    '#sec-qrcode .ac-foglio svg{width:100%;max-width:250px;height:auto;display:block;border-radius:6px;box-shadow:0 8px 24px rgba(10,42,77,.18)}' +
    '#sec-qrcode .ac-card h3{font-size:24px;font-weight:800;color:#0f172a;margin:0 0 8px;line-height:1.25}' +
    '#sec-qrcode .ac-card p{font-size:17px;color:#334155;line-height:1.6;margin:0 0 16px}' +
    '#sec-qrcode .ac-card ul{list-style:none;padding:0;margin:0 0 20px;display:grid;gap:10px}' +
    '#sec-qrcode .ac-card li{font-size:16px;font-weight:700;color:#0a2a4d;background:#f5f8fc;border:1px solid #e3e8ef;border-radius:14px;padding:12px 14px}' +
    '#sec-qrcode .ac-giu{width:100%;background:#0066ff;color:#fff;border:0;border-radius:12px;font:inherit;font-size:18px;font-weight:700;padding:16px;cursor:pointer}' +
    '#sec-qrcode .ac-giu:disabled{opacity:.7;cursor:default}' +
    '#sec-qrcode .ac-quanti{font-size:17px;font-weight:700;color:#0a2a4d;margin:16px 0 0}' +
    '#sec-qrcode .ac-ok,#sec-qrcode .ac-ko{font-size:16px;font-weight:700;margin-top:12px;border-radius:12px;padding:12px 14px}' +
    '#sec-qrcode .ac-ok{background:#e7f5ec;color:#14532d}#sec-qrcode .ac-ko{background:#fdecea;color:#9b1c1c}' +
    '@media(max-width:900px){#sec-qrcode .ac-card{grid-template-columns:minmax(0,1fr);padding:18px}#sec-qrcode .ac-foglio{min-height:0;padding:18px}#sec-qrcode .ac-foglio svg{max-width:220px}}';

  /* la chiama apriModalQRCode() ogni volta che si apre la sezione */
  window.adesivoApri = async function () {
    var sez = document.getElementById('sec-qrcode'), card = sez && sez.querySelector('.profilo-card');
    if (!card || !impresaCorrente) return;
    var a = sez.querySelector('.ac-card');
    if (!a) {
      var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
      a = document.createElement('div'); a.className = 'ac-card';
      a.innerHTML = '<div class="ac-foglio"></div><div><h3>Adesivo per il cartellone del cantiere</h3>' +
        '<p>Chi passa inquadra il codice e vede i tuoi lavori.</p>' +
        '<ul><li>Foglio A4, su carta adesiva</li><li>Per leggerlo da più lontano: in copisteria, in A3</li></ul>' +
        '<button type="button" class="ac-giu">Scarica il PDF</button><div class="ac-msg" hidden></div><div class="ac-quanti" hidden></div></div>';
      card.parentNode.insertBefore(a, card);
      var b = a.querySelector('.ac-giu'), m = a.querySelector('.ac-msg');
      b.addEventListener('click', function () { scarica(b, m); });
    }
    if (impresaCorrente.vetrina_attiva === false) {   /* scheda spenta: il codice porterebbe a una pagina vuota */
      var mm = a.querySelector('.ac-msg'); a.querySelector('.ac-giu').disabled = true;
      mm.textContent = 'La tua scheda pubblica è spenta: accendila, poi scarica l’adesivo.'; mm.className = 'ac-msg ac-ko'; mm.hidden = false;
    }
    try { a.querySelector('.ac-foglio').innerHTML = await prepara(); } catch (e) { console.error('adesivo:', e); }
    try {
      var r = await sb.rpc('mio_codice'), n = r && !r.error ? Number(r.data) || 0 : 0, q = a.querySelector('.ac-quanti');
      q.hidden = !n; q.textContent = n === 1 ? '1 persona è arrivata dal tuo codice' : n + ' persone sono arrivate dal tuo codice';
    } catch (e) { /* senza numero la carta serve lo stesso */ }
  };
})();
