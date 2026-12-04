/* =====================================================================
   4 dic 2026 — IL SITO WEB DELLE IMPRESE: le cose in comune
   La usano il questionario nei pannelli (js/sito-web-pannello.js) e lo
   stampo del sito (sito.html). Colori, prezzi e limiti stanno QUI e basta:
   se cambiano, cambiano in un posto solo.
   ===================================================================== */
(function () {
  window.SITO_COLORI = {
    blu:     { nome: 'Blu',     c1: '#0a2a4d', c2: '#e8733a' },
    rosso:   { nome: 'Rosso',   c1: '#7a1f14', c2: '#c9a227' },
    verde:   { nome: 'Verde',   c1: '#1f4d2e', c2: '#d9a13b' },
    grafite: { nome: 'Grafite', c1: '#2b2f36', c2: '#f2b705' },
    azzurro: { nome: 'Azzurro', c1: '#0b5c8a', c2: '#ff7a45' },
    terra:   { nome: 'Terra',   c1: '#5a3a22', c2: '#d98c3d' }
  };
  window.SITO_PIANI = {
    base: { nome: 'Sito Base', mese: 9,  anno: 89,  lavori: 3, foto: 6, prova: true },
    star: { nome: 'Sito Star', mese: 19, anno: 189, lavori: 6, foto: 8, prova: false }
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
