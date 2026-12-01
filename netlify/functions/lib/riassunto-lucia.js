// =====================================================================
// IL RIASSUNTO IN PDF PER LUCIA — 1 dicembre 2026
//
// Una pagina (o più) in cima al pacchetto del mese: vendite (fatture
// emesse), spese con fornitore/provenienza/ricevuta, fatture SDI arrivate.
// Lo usano manda-lucia.js (email) e il pacchetto per WhatsApp (solo_pdf).
// ⛔ Non calcola tasse né autofatture: elenca e somma, il resto lo fa Lucia.
// ⛔ Le somme: ogni importo arrotondato a 2 decimali PRIMA di sommare, si
//    somma quello che si stampa.
// =====================================================================
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');

const A4 = [595.28, 841.89];
const M = 40;
const BLU = rgb(0, 0.4, 1), SCURO = rgb(0.04, 0.16, 0.3), GRIGIO = rgb(0.4, 0.45, 0.52), ROSSO = rgb(0.78, 0.16, 0.16), RIGA = rgb(0.89, 0.91, 0.94), CHIARO = rgb(0.95, 0.96, 0.98);
const PROV = { italia: 'Italia', europa: 'Europa (UE)', fuori: 'Fuori Europa' };

const T = v => String(v == null ? '' : v).trim();
const c = n => Math.round((+n || 0) * 100);
/* useGrouping 'always': anche 1.215,67 col punto (l'italiano da solo non lo mette sotto 10.000) */
const eur = n => (c(n) / 100).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' }) + ' €';
const dataIt = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(T(s)); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; };
/* Helvetica standard conosce solo i caratteri «occidentali»: il resto si toglie */
const pulito = s => T(s).normalize('NFC').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-')
  .replace(/[^\x20-\x7E -ÿ€·]/g, '');

async function riassuntoPdf(q) {
  const doc = await PDFDocument.create();
  doc.setTitle('Riassunto TrovaImpresa ' + dataIt(q.da) + ' - ' + dataIt(q.a));
  const F = await doc.embedFont(StandardFonts.Helvetica), FB = await doc.embedFont(StandardFonts.HelveticaBold);
  let pg, y;
  const nuova = () => { pg = doc.addPage(A4); y = A4[1] - M; };
  const scrivi = (t, x, s, f, col, maxW) => {
    t = pulito(t); f = f || F;
    if (maxW && f.widthOfTextAtSize(t, s) > maxW) { while (t.length > 1 && f.widthOfTextAtSize(t + '...', s) > maxW) t = t.slice(0, -1); t = t.trim() + '...'; }
    pg.drawText(t, { x, y, size: s, font: f, color: col || SCURO });
  };
  const destra = (t, xr, s, f, col) => { t = pulito(t); f = f || F; pg.drawText(t, { x: xr - f.widthOfTextAtSize(t, s), y, size: s, font: f, color: col || SCURO }); };
  const spazio = h => { if (y - h < M + 20) { nuova(); } };

  nuova();
  scrivi('Trova', M, 22, FB, SCURO); scrivi('Impresa', M + FB.widthOfTextAtSize('Trova', 22), 22, FB, BLU);
  y -= 26; scrivi('Riassunto per la commercialista', M, 15, FB);
  y -= 20; scrivi('Periodo: dal ' + dataIt(q.da) + ' al ' + dataIt(q.a), M, 12);
  const az = q.azienda || {};
  y -= 16; scrivi([az.nome, az.piva ? 'P.IVA ' + az.piva : '', az.cod_fiscale ? 'C.F. ' + az.cod_fiscale : ''].filter(Boolean).join(' · '), M, 11, F, GRIGIO);

  /* i totali */
  const V = q.vendite || [], S = q.spese || [], SDI = q.sdi || [];
  const totV = V.reduce((t, v) => t + c(v.totale), 0) / 100;
  const totS = S.reduce((t, s) => t + c(s.importo), 0) / 100;
  const totEst = S.filter(s => s.provenienza === 'europa' || s.provenienza === 'fuori').reduce((t, s) => t + c(s.importo), 0) / 100;
  const nBollo = V.filter(v => +v.bollo > 0).length;
  y -= 30;
  pg.drawRectangle({ x: M, y: y - 64, width: A4[0] - 2 * M, height: 78, color: CHIARO });
  const col = (A4[0] - 2 * M) / 3;
  [['Vendite', eur(totV), V.length + (V.length === 1 ? ' fattura' : ' fatture')],
   ['Spese', eur(totS), S.length + (S.length === 1 ? ' spesa' : ' spese')],
   ['Di cui fornitori esteri', eur(totEst), 'Europa e fuori Europa']].forEach((k, i) => {
    const x = M + 14 + i * col;
    scrivi(k[0], x, 11, F, GRIGIO); y -= 22; scrivi(k[1], x, 18, FB); y -= 18; scrivi(k[2], x, 10, F, GRIGIO); y += 40;
  });
  y -= 80;
  const dac = S.filter(s => s.da_controllare).length, senza = S.filter(s => !s.ricevuta).length;
  if (dac) { scrivi(dac + (dac === 1 ? ' spesa arrivata per email non ancora controllata' : ' spese arrivate per email non ancora controllate'), M, 11, FB, ROSSO); y -= 15; }
  if (senza) { scrivi(senza + (senza === 1 ? ' spesa senza ricevuta' : ' spese senza ricevuta'), M, 11, FB, ROSSO); y -= 15; }
  if (nBollo) { scrivi(nBollo + (nBollo === 1 ? ' fattura con bollo da 2 €' : ' fatture con bollo da 2 €'), M, 11); y -= 15; }

  /* una tabella */
  const tabella = (titolo, colonne, righe, totale) => {
    y -= 14; spazio(60);
    scrivi(titolo, M, 13, FB); y -= 8;
    const testa = () => {
      y -= 18; pg.drawRectangle({ x: M, y: y - 6, width: A4[0] - 2 * M, height: 20, color: CHIARO });
      colonne.forEach(k => k.dx ? destra(k.t, M + k.x + k.w, 10, FB, GRIGIO) : scrivi(k.t, M + k.x, 10, FB, GRIGIO));
      y -= 6;
    };
    testa();
    if (!righe.length) { y -= 18; scrivi('Nessuna in questo periodo', M + 6, 10, F, GRIGIO); y -= 6; return; }
    righe.forEach(r => {
      if (y - 22 < M + 20) { nuova(); testa(); }
      y -= 18;
      colonne.forEach((k, i) => {
        const v = r.celle[i], colr = (r.rosso && r.rosso[i]) ? ROSSO : SCURO;
        if (k.dx) destra(v, M + k.x + k.w, 10, k.b ? FB : F, colr); else scrivi(v, M + k.x, 10, k.b ? FB : F, colr, k.w - 6);
      });
      y -= 6; pg.drawLine({ start: { x: M, y }, end: { x: A4[0] - M, y }, thickness: 0.5, color: RIGA });
    });
    if (totale != null) { y -= 18; scrivi('Totale', M + 6, 11, FB); destra(eur(totale), A4[0] - M - 6, 11, FB); y -= 14; }
  };

  tabella('Vendite (fatture emesse)', [
    { t: 'Data', x: 6, w: 70 }, { t: 'Numero', x: 76, w: 70 }, { t: 'Cliente', x: 146, w: 210 },
    { t: 'Stato', x: 356, w: 80 }, { t: 'Totale', x: 436, w: 73, dx: true, b: true }
  ], V.map(v => ({ celle: [dataIt(v.data), (v.tipo === 'nota_credito' ? 'NC ' : '') + v.numero + '/' + v.anno + (+v.bollo > 0 ? ' (bollo)' : ''), v.cliente || '-',
    v.stato === 'pagata' ? 'Pagata' : 'Da incassare', eur(v.totale)] })), totV);

  tabella('Spese (ricevute in allegato)', [
    { t: 'Data', x: 6, w: 70 }, { t: 'Fornitore', x: 76, w: 170 }, { t: 'Provenienza', x: 246, w: 90 },
    { t: 'Ricevuta', x: 336, w: 100 }, { t: 'Importo', x: 436, w: 73, dx: true, b: true }
  ], S.map(s => ({
    celle: [dataIt(s.data), (s.fornitore || '-') + (s.piva ? ' · ' + s.piva : ''), PROV[s.provenienza] || 'Da indicare',
      s.da_controllare ? 'Da controllare' : s.ricevuta ? 'Allegata' : 'Manca', s.importo == null ? '?' : eur(s.importo)],
    rosso: [false, false, !PROV[s.provenienza], !s.ricevuta || s.da_controllare, s.importo == null]
  })), totS);

  if (SDI.length) {
    tabella('Fatture elettroniche arrivate dallo SDI (già nel cassetto fiscale)', [
      { t: 'Data', x: 6, w: 70 }, { t: 'Fornitore', x: 76, w: 260 }, { t: 'Numero', x: 336, w: 100 }, { t: 'Importo', x: 436, w: 73, dx: true, b: true }
    ], SDI.map(x => ({ celle: [dataIt(x.data), x.fornitore_nome || '-', x.numero || '', eur(x.importo)] })), null);
  }

  /* piè di pagina */
  const pagine = doc.getPages();
  pagine.forEach((p, i) => {
    const t = 'Preparato dal gestionale TrovaImpresa il ' + dataIt(new Date().toISOString()) + ' · pagina ' + (i + 1) + ' di ' + pagine.length;
    p.drawText(t, { x: M, y: 22, size: 8, font: F, color: GRIGIO });
  });
  return await doc.save();
}

module.exports = { riassuntoPdf };
