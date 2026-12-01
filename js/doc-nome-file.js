/* =====================================================================
   doc-nome-file.js — 1 dic 2026
   Quando si sceglie il file di un documento (Documenti della contabilita'
   del sito e del gestionale), propone il NOME e la CATEGORIA guardando il
   nome del file. Un posto solo: lo usano js/gestionale-sito.js e
   js/gest-documenti-azienda.js.
     «730_T2608…_PNTLSS79R23D508T.pdf»  →  nome «730», Dichiarazioni dei redditi
     «CUK_T2603….pdf»                   →  nome «CU»,  Dichiarazioni dei redditi
   ⛔ E' solo una proposta: il nome si cambia, la categoria si cambia col clic.
   ⛔ Toglie dal nome i codici lunghi (protocolli, codice fiscale): non
      servono a riconoscere il documento.
   ===================================================================== */
(function () {
  'use strict';
  var REGOLE = [
    [/^(730|cu|cuk|unico|redditi|dichiarazione|dichiarazioni|isee|f24)$/i, 'Dichiarazioni dei redditi'],
    [/^durc$/i, 'DURC'],
    [/^visura$/i, 'Visura camerale'],
    [/^(polizza|assicurazione|rc)$/i, 'Assicurazione'],
    [/^(piva|attribuzione|aa9)$/i, 'Partita IVA'],
    [/^(contratto|contratti)$/i, 'Contratti']
  ];
  window.docNomeDaFile = function (nomeFile) {
    var base = String(nomeFile || '').replace(/\.[a-z0-9]{2,5}$/i, '');
    var pezzi = base.split(/[\s_\-.()]+/).filter(Boolean);
    var categoria = '';
    pezzi.forEach(function (p) {
      if (categoria) return;
      var r = REGOLE.find(function (x) { return x[0].test(p); });
      if (r) categoria = r[1];
    });
    if (!categoria && /partita[\s_.-]*iva|p[\s_.]*iva\b/i.test(base)) categoria = 'Partita IVA';
    /* via i codici: pezzi lunghi con cifre dentro, e il codice fiscale */
    var buoni = pezzi.filter(function (p) {
      if (/^[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z]$/i.test(p)) return false;
      return !(p.length >= 10 && /\d/.test(p));
    }).map(function (p) { return /^cuk$/i.test(p) ? 'CU' : p; });
    var nome = (buoni.length ? buoni.join(' ') : base.replace(/[_]+/g, ' ')).replace(/\s+/g, ' ').trim().slice(0, 80);
    return { nome: nome, categoria: categoria };
  };
})();
