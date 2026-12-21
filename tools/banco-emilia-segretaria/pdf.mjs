// Una lettera scritta (righe di testo) → PDF vero di una pagina, in base64. Senza librerie.
export function letteraPdf(righe) {
  const es = s => s.replace(/[\\()]/g, '\\$&');
  const testo = 'BT /F1 12 Tf 60 780 Td 22 TL ' + righe.map(r => '(' + es(r) + ") Tj T*").join(' ') + ' ET';
  const ogg = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    '<< /Length ' + Buffer.byteLength(testo, 'latin1') + ' >>\nstream\n' + testo + '\nendstream',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'];
  let out = '%PDF-1.4\n'; const pos = [];
  ogg.forEach((o, i) => { pos.push(Buffer.byteLength(out, 'latin1')); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
  const x = Buffer.byteLength(out, 'latin1');
  out += 'xref\n0 6\n0000000000 65535 f \n' + pos.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer << /Size 6 /Root 1 0 R >>\nstartxref\n' + x + '\n%%EOF';
  return Buffer.from(out, 'latin1').toString('base64');
}
