// =====================================================================
// CONTROLLI FISCALI — 8 dicembre 2026
// La cifra di controllo della PARTITA IVA e la lettera finale del CODICE
// FISCALE, per i server (dati-fattura.js, fattura-a-mano.js).
// ⛔ La stessa regola sta anche in: js/dati-fattura-modulo.js (pannelli),
//    dati-fattura.html (link), js/ctr-regole.js (gestionale) e nel database
//    (public.piva_giusta / public.cf_giusto, sql/2026-12-08-fatture-2027.sql).
//    Se si cambia qui, si cambia ovunque.
// =====================================================================
function pivaGiusta(p) {
  p = String(p == null ? '' : p);
  if (!/^[0-9]{11}$/.test(p)) return false;
  let s = 0;
  for (let i = 0; i < 11; i++) { let c = +p[i]; if (i % 2 === 1) { c *= 2; if (c > 9) c -= 9; } s += c; }
  return s % 10 === 0;
}
const DISPARI = { '0':1,'1':0,'2':5,'3':7,'4':9,'5':13,'6':15,'7':17,'8':19,'9':21,
  A:1,B:0,C:5,D:7,E:9,F:13,G:15,H:17,I:19,J:21,K:2,L:4,M:18,N:20,O:11,P:3,Q:6,R:8,S:12,T:14,U:16,V:10,W:22,X:25,Y:24,Z:23 };
function cfGiusto(cf) {
  cf = String(cf == null ? '' : cf).toUpperCase();
  if (/^[0-9]{11}$/.test(cf)) return pivaGiusta(cf);
  if (!/^[A-Z0-9]{16}$/.test(cf)) return false;
  let s = 0;
  for (let i = 0; i < 15; i++) { const ch = cf[i]; s += i % 2 === 0 ? DISPARI[ch] : (/[0-9]/.test(ch) ? +ch : ch.charCodeAt(0) - 65); }
  return String.fromCharCode(65 + (s % 26)) === cf[15];
}
module.exports = { pivaGiusta, cfGiusto };
