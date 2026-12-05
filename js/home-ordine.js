/* =====================================================================
   HOME DEI PANNELLI — L'ORDINE (5 dic 2026, deciso con Alex)
   Caricato in pannello-impresa / pannello-artigiano / pannello-professionisti.

   NON crea funzioni nuove e NON ne toglie: sposta i blocchi che ci sono gia'
   dentro #sec-dashboard in tre zone, e nasconde i doppioni.
     1. OGGI          riga di 4 carte · gestionale · «La tua giornata» chiusa
     2. LA MIA VETRINA novita' prezzi · scheda + vetrina online affiancate ·
                       statistiche · carte · «Il tuo sito web» (com era)
     3. CRESCERE      pubblicita' · subappalti zona · forum + lavoro affiancati

   ⛔ Perche' un osservatore: molti js aggiungono i loro blocchi in ritardo
   (prezzi, scheda, vetrina online, pubblicita', subappalti, sito web...).
   Ogni volta che ne arriva uno, `ordina()` lo mette al suo posto. `ordina()`
   e' idempotente: se e' tutto a posto non tocca niente.
   ⛔ Il «doppione» si NASCONDE, non si cancella: i suoi pulsanti restano
   nel documento e i link nuovi li cliccano (stesse funzioni di prima).
   ⛔ L'ordine personale delle carte (card_ordine + Sortable) resta: la griglia
   «vetrina» e' la prima griglia di prima, con le sue carte.
   ===================================================================== */
(function () {
  'use strict';
  var sec = document.getElementById('sec-dashboard');
  if (!sec || window.__homeOrdine) return;
  window.__homeOrdine = true;

  /* ---------- stile ---------- */
  var css = [
    /* copertina piu' bassa (solo schermi larghi: sul telefono resta com'e') */
    '@media(min-width:821px){#sec-dashboard .dash-cover{aspect-ratio:auto !important;height:400px !important;min-height:0 !important;max-height:400px !important}}',
    '#sec-dashboard #scheda-completa .sc-sub,#sec-dashboard #cv-card .cv-sub,#sec-dashboard #cr-card .cr-sub,#sec-dashboard #cr-card .cr-msg{display:none !important}',
    /* ZONA VENDITA: pubblicita + sito web (i due che fanno guadagnare) */
    '#ho-promo{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px;margin-bottom:22px;align-items:stretch}',
    '@media(max-width:980px){#ho-promo{grid-template-columns:minmax(0,1fr)}}',
    '.ho-tile{border-radius:18px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 10px 28px rgba(10,42,77,.16);min-width:0}',
    '.ho-th{padding:26px 30px 22px;color:#fff}',
    '.ho-kick{font-size:15px;font-weight:800;letter-spacing:2.5px;text-transform:uppercase;margin:0 0 8px;opacity:.95}',
    '.ho-th h3{font-size:34px;line-height:1.12;font-weight:800;margin:0 0 10px;color:#fff}',
    '.ho-th p{font-size:19px;line-height:1.45;margin:0;color:rgba(255,255,255,.95)}',
    '#ho-pub .ho-th .ho-kick{color:#ff9d2e}',
    '#ho-pub .tp-box{box-shadow:none !important;border-top:0 !important;border-radius:14px !important;margin:0 30px 26px !important;padding:24px !important;flex:1;flex-wrap:wrap}',
    '#ho-pub .tp-box .tp-tit{display:none}',
    '@media(max-width:1750px){#ho-pub .tp-box{flex-direction:column !important;flex-wrap:nowrap !important;gap:18px !important}#ho-pub .tp-scheda{flex:0 0 auto !important;width:300px;max-width:100%;align-self:flex-start}}',
    '#ho-pub .tp-box{background:rgba(10,42,77,.82) !important;border:2px solid rgba(255,255,255,.55) !important}',
    '#ho-pub .tp-dove,#ho-pub .tp-nota{color:#fff}#ho-pub .tp-nota.rossa{color:#ffb4ab}',
    '#ho-pub .tp-vuoto{background:rgba(255,255,255,.12);color:#fff}',
    '#ho-pub .ho-links{border-top-color:rgba(255,255,255,.3)}',
    '#ho-pub .ho-link{background:transparent;color:#fff;border-color:rgba(255,255,255,.7)}',
    '#ho-pub .tp-altro{background:transparent;color:#fff;border-color:rgba(255,255,255,.7)}',
    '#ho-pub,#ho-sito{background-color:#0a2a4d;background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px);background-size:40px 40px;color:#fff}',
    '#ho-pub .ho-th,#ho-sito .ho-th{background:none}',
    '#ho-sito .ho-th .ho-kick{color:#ff9d2e}',
    '.ho-sc{padding:0 30px 26px;display:flex;flex-direction:column;gap:14px;flex:1}',
    '.ho-piano{display:flex;align-items:center;justify-content:space-between;gap:16px;border:2px solid rgba(255,255,255,.55);border-radius:12px;padding:16px 20px;background:rgba(10,42,77,.82)}',
    '.ho-piano.star{border-color:#ff8800;box-shadow:0 0 0 2px #ff8800}',
    '.ho-piano b{display:block;font-size:24px;color:#fff}.ho-piano span{display:block;font-size:17px;color:#d6e2f4;margin-top:3px}',
    '.ho-piano .ho-pr{font-size:30px;font-weight:800;color:#fff;white-space:nowrap;text-align:right}.ho-piano .ho-pr small{font-size:17px;font-weight:500;color:#d6e2f4}',
    '.ho-piano .ho-pr em{display:block;font-style:normal;font-size:18px;font-weight:600;color:#d6e2f4;margin-top:2px}',
    '.ho-sc ul{list-style:none;margin:4px 0 0;padding:0;display:grid;gap:8px}',
    '.ho-sc li{font-size:18px;color:#fff;display:flex;gap:10px;align-items:flex-start}.ho-sc li::before{content:"\\2713";color:#ff8800;font-weight:800}',
    '.ho-sc-giu{display:flex;align-items:center;gap:14px 22px;flex-wrap:wrap;margin-top:auto;padding-top:6px}',
    '.ho-cta{font:inherit;font-size:22px;font-weight:800;background:#ff8800;color:#0a2a4d;border:0;border-radius:10px;padding:18px 34px;cursor:pointer;box-shadow:0 8px 18px rgba(0,0,0,.25)}',
    '.ho-cta:hover{filter:brightness(1.06)}',
    '.ho-piani-btn{font:inherit;font-size:18px;font-weight:700;color:#d6e2f4;background:none;border:0;text-decoration:underline;cursor:pointer;padding:6px 4px}',
    '#ho-sw-aperto{margin-bottom:22px}',
    '#ho-sw-aperto > #sw-vt{margin-bottom:0}',
    '#ho-sw-aperto.ho-chiuso{display:none}',
    /* La mia vetrina e Oggi: un solo riquadro blu, come pubblicita e sito web */
    '#ho-tutto .ho-zona{background-color:#0a2a4d;background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px);background-size:40px 40px;border-radius:18px;box-shadow:0 10px 28px rgba(10,42,77,.16)}',
    '#ho-tutto{margin-top:26px}#ho-tutto .ho-zona{padding:26px 30px 14px}',
    /* dentro i riquadri blu: card blu con scritte bianche */
    '#ho-z2 #scheda-completa,#ho-z2 #cv-card,#ho-z2 #cr-card,#ho-z2 .dash-stat-card,#ho-z2 .dash-quick-card,#ho-oggi-riga .dash-quick-card,#ho-oggi-riga .dash-stat-card{background:rgba(10,42,77,.82) !important;border:2px solid rgba(255,255,255,.5) !important;box-shadow:none !important}',
    '#ho-z2 #scheda-completa{border-left:9px solid #ff8800 !important}#ho-z2 #cv-card{border-left:9px solid #ff8800 !important}#ho-z2 #cr-card{border-left:9px solid #25d366 !important}',
    '#ho-z2 :is(#scheda-completa,#cv-card,#cr-card,.dash-stat-card,.dash-quick-card) :is(p,span,div,b,strong,label,h2,h3,h4,small,li,i,em):not(button):not(a),#ho-oggi-riga :is(p,span,div,b,strong,h3,h4,small):not(button):not(a){color:#fff !important}',
    '#ho-z2#ho-z2 [class*="icon"],#ho-z2#ho-z2 [class*="icon"] *{color:#0066ff !important}#ho-oggi-riga#ho-oggi-riga [class*="icon"],#ho-oggi-riga#ho-oggi-riga [class*="icon"] *{color:#0066ff !important}',
    '#ho-z2 .cv-link{background:rgba(255,255,255,.12) !important;color:#fff !important;border-color:rgba(255,255,255,.4) !important}',
    '#ho-z2 .cv-visite b,#ho-z2 .cv-visite{color:#fff !important}#ho-z2 .cv-visite b{color:#ff9d2e !important}',
    '#ho-z2 .sc-barra{background:rgba(255,255,255,.2) !important}',
    '#ho-z2 .sc-item,#ho-z2 .sc-riga{background:rgba(255,255,255,.08) !important;border-color:rgba(255,255,255,.35) !important}',
    '#ho-z2 .cv-b.sec,#ho-z2 .cr-b.sec{background:transparent !important;color:#fff !important;border:2px solid rgba(255,255,255,.7) !important}',
    '#ho-tutto .ho-zona > .ho-tit{color:#fff;font-size:34px;line-height:1.12;margin:0 0 22px;padding-bottom:18px;border-bottom:3px solid #fff}',
    '#ho-pub .ho-th,#ho-sito .ho-th{margin:0 30px 22px;padding:26px 0 18px;border-bottom:2px solid rgba(255,255,255,.5)}',
    '#ho-oggi-riga{padding:0}',
    /* un solo riquadro con tutte le zone, divise da linee bianche */
    '#ho-tutto .ho-zona{margin:0 0 26px}',
    '#ho-tutto .ho-tile{box-shadow:none;border:2px solid rgba(255,255,255,.5)}',
    /* Oggi: stesse linee bianche, gestionale e giornata dentro lo stesso riquadro */
    '#ho-z1 > .gest-c,#ho-z1 > .ti-giornata{margin-top:48px !important}',
    '#ho-z1 > .gest-c::before,#ho-z1 > .ti-giornata::before{content:"";position:absolute;left:0;right:0;top:-25px;height:3px;background:#fff}',
    '#ho-z1 > .gest-c,#ho-z1 > .ti-giornata{position:relative}',
    '#ho-z1 > .gest-c{background:none !important;box-shadow:none !important;padding-left:0 !important;padding-right:0 !important;padding-top:0 !important;margin-bottom:0 !important}',
    '#ho-z1 .ti-giornata.ho-chiusa{background:rgba(10,42,77,.82) !important;border:2px solid rgba(255,255,255,.5) !important;box-shadow:none !important}',
    '#ho-z1 .ti-giornata.ho-chiusa .tg-titolo,#ho-z1 .ti-giornata.ho-chiusa .tg-titolo *{color:#fff !important}',
    /* linee bianche che dividono le parti dentro «La mia vetrina» */
    '#ho-z2 > #cr-card,#ho-z2 > .dash-stats,#ho-z2 > .dash-quick-grid:not(.ho-nascosto){position:relative;margin-top:48px !important}',
    '#ho-z2 > #cr-card::before,#ho-z2 > .dash-stats::before,#ho-z2 > .dash-quick-grid:not(.ho-nascosto)::before{content:"";position:absolute;left:0;right:0;top:-25px;height:3px;background:#fff}',
    '#ho-z2 > #cr-card::before{left:-11px !important;right:-2px !important}',
    '#ho-z2 > .dash-quick-grid::before,#ho-z2 > .dash-stats::before{left:0 !important;right:0 !important}',
    '@media(max-width:600px){#ho-tutto .ho-zona{padding:18px 14px 6px}#ho-tutto .ho-zona > .ho-tit{font-size:28px}}',
    '#ho-z2 > #ho-oggi-riga{margin:0 0 24px !important;padding-bottom:24px;border-bottom:3px solid #fff}',
    '#ho-z1 > .ho-tit{display:none}',
    '#ho-z1 > .gest-c{margin-top:0 !important}#ho-z1 > .gest-c::before{display:none}',
    '#ho-tutto > .ti-giornata{margin:0 0 26px !important}',
    '#ho-tutto > .ti-giornata.ho-chiusa{background:#0a2a4d !important;border:0 !important;box-shadow:0 10px 28px rgba(10,42,77,.16) !important}',
    '#ho-tutto > .ti-giornata.ho-chiusa .tg-titolo,#ho-tutto > .ti-giornata.ho-chiusa .tg-titolo *{color:#fff !important}',
    '#ho-tutto > .ti-giornata.ho-chiusa .tg-titolo::after{border-color:#fff !important}',
    /* pubblicita e sito web: due riquadri blu separati, come prima */
    '#ho-tutto #ho-zv{background:none !important;box-shadow:none !important;padding:0 !important}',
    '#ho-tutto #ho-zv > .ho-tit{color:#0a2a4d;font-size:20px;border:0;padding:0;margin:0 0 12px}',
    '#ho-tutto #ho-zv .ho-tile{border:0;box-shadow:0 10px 28px rgba(10,42,77,.16)}',
    '#ho-tutto #ho-promo{gap:26px}',
    /* La mia vetrina: ogni parte nel suo riquadro blu, separati da spazio chiaro */
    '#ho-tutto #ho-z2{background:none !important;box-shadow:none !important;padding:0 !important}',
    '#ho-tutto #ho-z2 > .ho-tit{color:#0a2a4d;font-size:20px;border:0;padding:0;margin:0 0 12px}',
    '#ho-z2 > #ho-oggi-riga,#ho-z2 > .dash-stats,#ho-z2 > .dash-quick-grid:not(.ho-nascosto){background-color:#0a2a4d !important;background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px) !important;background-size:40px 40px !important;border-radius:18px !important;box-shadow:0 10px 28px rgba(10,42,77,.16) !important;padding:22px !important;margin:0 0 26px !important;border:0 !important}',
    '#ho-z2 > #cr-card::before,#ho-z2 > .dash-stats::before,#ho-z2 > .dash-quick-grid::before{display:none !important}',
    '#ho-z2 > #cr-card{margin:0 0 26px !important}#ho-z2 > #ho-coppia{gap:26px !important;margin:0 0 26px !important}',
    '#ho-z2 #scheda-completa,#ho-z2 #cv-card,#ho-z2 #cr-card{background-color:#0a2a4d !important;background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px) !important;background-size:40px 40px !important;border-radius:18px !important;box-shadow:0 10px 28px rgba(10,42,77,.16) !important;border-top:0 !important;border-right:0 !important;border-bottom:0 !important}',
    /* Crescere: Forum e Lavoro nei loro riquadri, come prima */
    '#ho-tutto #ho-z3{background:none !important;box-shadow:none !important;padding:0 !important}',
    '#ho-tutto #ho-z3 > .ho-tit{color:#0a2a4d;font-size:20px;border:0;padding:0;margin:0 0 12px}',
    '#ho-tutto #ho-fl{gap:26px}',
    '.ho-nascosto{display:none !important}',
    '#ho-coppia:empty,#ho-fl:empty{display:none}',
    '#ho-fl > *{display:flex;flex-direction:column}#ho-fl > * > *{flex:1}',
    '.ho-zona{margin-bottom:8px}',
    '.ho-tit{font-size:20px;font-weight:800;color:#0a2a4d;margin:26px 0 12px}',
    /* riga Oggi */
    '#ho-oggi-riga{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-bottom:20px}',
    '#ho-oggi-riga > *{margin:0 !important;min-width:0}',
    '#ho-oggi-riga .dash-quick-card{height:100%;box-sizing:border-box}',
    '#ho-oggi-riga .dash-stat-card{height:100%;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;border-radius:14px;background:#fff;border:1px solid #e3e8ef;border-top:3px solid #0066ff;padding:16px 20px}',
    '@media(max-width:1100px){#ho-oggi-riga{grid-template-columns:repeat(2,minmax(0,1fr))}}',
    '@media(max-width:520px){#ho-oggi-riga{grid-template-columns:minmax(0,1fr)}}',
    /* coppie affiancate */
    '#ho-coppia,#ho-fl{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,440px),1fr));gap:20px;margin-bottom:20px;align-items:stretch}',
    '#ho-coppia > *,#ho-fl > *{margin:0 !important;min-width:0;box-sizing:border-box}',
    /* statistiche: ora sono 3 */
    '#sec-dashboard .dash-stats{grid-template-columns:repeat(3,minmax(0,1fr)) !important}',
    /* carte della vetrina su 4 colonne (schermi larghi) */
    '@media(min-width:1400px){#ho-z2 .dash-quick-grid{grid-template-columns:repeat(4,minmax(0,1fr)) !important}}',
    /* La tua giornata: chiusa su una riga */
    '.ti-giornata.ho-chiusa{padding-top:14px !important;padding-bottom:14px !important}',
    '.ti-giornata.ho-chiusa .tg-titolo{margin-bottom:0 !important}',
    '.ti-giornata.ho-chiusa .cal-section-grid{display:none !important}',
    '.ti-giornata .tg-titolo{display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;user-select:none}',
    '.ti-giornata .tg-titolo::after{content:"";width:12px;height:12px;border-right:3px solid #0a2a4d;border-bottom:3px solid #0a2a4d;transform:rotate(45deg);margin:-6px 6px 0 0;transition:transform .15s}',
    '.ti-giornata:not(.ho-chiusa) .tg-titolo::after{transform:rotate(-135deg);margin-top:6px}',
    /* link dentro le carte (pubblicita', subappalti, lavoro) */
    '.ho-links{display:flex;flex-wrap:wrap;align-items:flex-start;align-self:end;gap:10px 12px;margin:16px 0 0;padding-top:16px;border-top:1px solid #e3e8ef;grid-column:1/-1;width:100%;box-sizing:border-box}',
    '.ho-link{font:inherit;font-size:16px;font-weight:700;color:#0052cc;background:#fff;border:1.5px solid #0052cc;border-radius:10px;padding:10px 18px;cursor:pointer}',
    '.ho-link:hover{background:#eef4ff}',
    '#tp-box{flex-wrap:wrap}',
    '#tp-box > .ho-links,.lx > .ho-links{flex:0 0 100%}',
    '.lx .ho-links{border-top-color:rgba(255,255,255,.35)}',
    '.lx .ho-link{background:transparent;color:#fff;border-color:rgba(255,255,255,.75)}',
    '.lx .ho-link:hover{background:rgba(255,255,255,.12)}'
  ].join('');
  var st = document.createElement('style'); st.id = 'ho-css'; st.textContent = css; document.head.appendChild(st);

  /* ---------- le tre zone ---------- */
  function zona(id, titolo) {
    var z = document.createElement('div'); z.id = id; z.className = 'ho-zona';
    var t = document.createElement('div'); t.className = 'ho-tit'; t.textContent = titolo;
    z.appendChild(t); return z;
  }
  var z1 = zona('ho-z1', 'Oggi'), zv = zona('ho-zv', 'Fatti scegliere dai clienti'), z2 = zona('ho-z2', 'La mia vetrina'), z3 = zona('ho-z3', 'Crescere');
  var tutto = document.createElement('div'); tutto.id = 'ho-tutto';
  var promo = document.createElement('div'); promo.id = 'ho-promo';
  var tilePub = document.createElement('div'); tilePub.id = 'ho-pub'; tilePub.className = 'ho-tile';
  var tileSito = document.createElement('div'); tileSito.id = 'ho-sito'; tileSito.className = 'ho-tile';
  var swAperto = document.createElement('div'); swAperto.id = 'ho-sw-aperto'; swAperto.className = 'ho-chiuso';
  var swAperto_ok = false;
  var oggiRiga = document.createElement('div'); oggiRiga.id = 'ho-oggi-riga';
  var coppia = document.createElement('div'); coppia.id = 'ho-coppia';
  var fl = document.createElement('div'); fl.id = 'ho-fl';

  function $(s, r) { return (r || document).querySelector(s); }
  function carta(id) { return $('[data-card-id="' + id + '"]'); }

  /* un pulsante che «clicca» il doppione nascosto: stessa funzione di prima */
  function link(testo, origine) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'ho-link'; b.textContent = testo;
    b.addEventListener('click', function (e) { e.stopPropagation(); if (typeof origine === 'function') origine(); });
    return b;
  }
  function clicca(el) { return function () { if (el) el.click(); }; }
  function metiLinks(box, chiave, fabbrica) {
    if (!box || box.querySelector('.ho-links[data-k="' + chiave + '"]')) return;
    var d = document.createElement('div'); d.className = 'ho-links'; d.setAttribute('data-k', chiave);
    fabbrica().forEach(function (b) { if (b) d.appendChild(b); });
    if (d.children.length) box.appendChild(d);
  }

  var DEFAULT_VET = ['foto-lavori', 'prezzi', 'recensioni', 'qr-profilo', 'personalizza-pannello', 'video-azienda', 'visibile', 'vetrina'];
  var DOPPIONI = ['mio-profilo', 'anteprima', 'pubblicita', 'le-mie-inserzioni', 'lista-attesa-pubblicita', 'lavoro', 'subappalto', 'miei-subappalti'];

  var giaGiornata = false;

  function ordina() {
    var hero = document.getElementById('dash-hero');
    if (!hero) return;

    /* le zone stanno subito dopo la copertina, una volta sola */
    if (!z1.parentNode) {
      hero.parentNode.insertBefore(tutto, hero.nextSibling);
      tutto.appendChild(z1); tutto.appendChild(zv); tutto.appendChild(z2); tutto.appendChild(z3);
      zv.appendChild(promo); zv.appendChild(swAperto);
      z2.appendChild(oggiRiga);
    }

    /* ---- 1. OGGI ---- */
    var contatti = document.getElementById('dash-stat-contatti');
    var statContatti = contatti && contatti.closest('.dash-stat-card');
    [carta('preventivi-illimitati'), carta('messaggi'), carta('supporto'), statContatti].forEach(function (el) {
      if (el && el.parentNode !== oggiRiga) oggiRiga.appendChild(el);
    });
    var gest = $('#sec-dashboard .gest-c');
    var giornata = $('#sec-dashboard .ti-giornata');
    if (gest && gest.parentNode !== z1) z1.appendChild(gest);
    /* la giornata fuori dal gestionale: riquadro suo, subito dopo */
    if (giornata && z1.nextSibling !== giornata) tutto.insertBefore(giornata, z1.nextSibling);
    if (giornata && !giaGiornata) {
      giaGiornata = true;
      giornata.classList.add('ho-chiusa');
      var tt = $('.tg-titolo', giornata);
      if (tt) {
        tt.setAttribute('role', 'button'); tt.setAttribute('tabindex', '0');
        var apriChiudi = function () { giornata.classList.toggle('ho-chiusa'); tt.setAttribute('aria-expanded', giornata.classList.contains('ho-chiusa') ? 'false' : 'true'); };
        tt.setAttribute('aria-expanded', 'false');
        tt.addEventListener('click', apriChiudi);
        tt.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); apriChiudi(); } });
      }
    }

    /* ---- 2. LA MIA VETRINA ---- */
    var grid1 = $('#sec-dashboard .dash-quick-grid');
    var ordPers = (typeof impresaCorrente !== 'undefined' && impresaCorrente && impresaCorrente.personalizzazione && impresaCorrente.personalizzazione.card_ordine) || null;
    if (grid1) {
      /* le carte che servono alla vetrina vengono nella prima griglia (che resta quella col Sortable) */
      DEFAULT_VET.forEach(function (id) {
        var c = carta(id);
        if (c && c.parentNode !== grid1) {
          if (Array.isArray(ordPers) && ordPers.length) grid1.appendChild(c); else grid1.appendChild(c);
        }
      });
      /* l'ordine buono (se Alex non ha mai trascinato le carte) */
      if (!(Array.isArray(ordPers) && ordPers.length)) {
        var ordine = DEFAULT_VET.map(carta).filter(function (c) { return c && c.parentNode === grid1; });
        var giusto = true; ordine.forEach(function (c, i) { if (grid1.children[i] !== c) giusto = false; });
        if (!giusto) ordine.forEach(function (c) { grid1.appendChild(c); });
      }
      /* il resto della prima griglia (messaggi, supporto, anteprima) e' gia' uscito o si nasconde */
      Array.prototype.forEach.call(grid1.querySelectorAll('[data-card-id]'), function (c) {
        var id = c.getAttribute('data-card-id');
        if (DEFAULT_VET.indexOf(id) === -1 && c.parentNode === grid1) c.classList.add('ho-nascosto');
      });
    }
    var grid2 = document.querySelectorAll('#sec-dashboard .dash-quick-grid')[1];
    /* titoli e seconda griglia di prima: non servono piu' */
    Array.prototype.forEach.call(sec.querySelectorAll('.dash-quick-title'), function (t) { t.classList.add('ho-nascosto'); });
    /* ⛔ il titolo «Gestisci il tuo profilo pubblico» (nascosto) deve restare
       subito PRIMA della prima griglia: la carta «Scheda pubblica accesa/spenta»
       e la fascia rossa della scheda spenta lo cercano (script nel pannello). */
    var titoloOrig = null;
    Array.prototype.forEach.call(sec.querySelectorAll('.dash-quick-title'), function (t) { if (!titoloOrig && /Gestisci il tuo profilo/i.test(t.textContent || '')) titoloOrig = t; });
    if (grid2) grid2.classList.add('ho-nascosto');
    DOPPIONI.forEach(function (id) { var c = carta(id); if (c) c.classList.add('ho-nascosto'); });

    var fascia0 = document.getElementById('fascia-vetrina');
    var seq2 = [document.getElementById('vfb-pan'), document.getElementById('novita-prezzi'), coppia,
      $('#sec-dashboard .dash-stats'), grid1];
    seq2.forEach(function (el) { if (el && el.parentNode !== z2) z2.appendChild(el); });
    if (titoloOrig && titoloOrig.parentNode !== z2) z2.appendChild(titoloOrig);
    if (fascia0 && fascia0.parentNode !== z2) z2.appendChild(fascia0);
    var sc = document.getElementById('scheda-completa'), cvc = document.getElementById('cv-card');
    [sc, cvc].forEach(function (el) { if (el && el.parentNode !== coppia) coppia.appendChild(el); });
    if (sc && cvc && sc.nextElementSibling !== cvc && sc.parentNode === coppia && cvc.parentNode === coppia) coppia.appendChild(cvc);   /* prima la scheda, poi la vetrina online */
    var nov = document.getElementById('novita-prezzi'); if (nov) nov.classList.add('ho-nascosto');   /* e' gia' nelle card «I tuoi prezzi» */
    var cr = document.getElementById('cr-card');
    if (cr && cr.parentNode !== z2) z2.appendChild(cr);
    /* ordine dentro la zona: vfb, novita, coppia, cr, stat, griglia */
    var voluto = [oggiRiga, document.getElementById('vfb-pan'), document.getElementById('novita-prezzi'), coppia, cr,
      $('#sec-dashboard .dash-stats'), fascia0, titoloOrig, grid1].filter(function (e) { return e && e.parentNode === z2; });
    var fuori = voluto.some(function (e, i) { return z2.children[i + 1] !== e; });
    if (fuori) voluto.forEach(function (e) { z2.appendChild(e); });


    /* ---- ZONA VENDITA: pubblicita + sito web ---- */
    var tp0 = document.getElementById('tp-box');
    if (!tilePub.firstChild) {
      var h = document.createElement('div'); h.className = 'ho-th';
      h.innerHTML = '<div class="ho-kick">Pubblicit&agrave;</div><h3></h3><p>Chi cerca un&rsquo;impresa nella tua citt&agrave; vede la tua scheda con il tuo logo.</p>';
      tilePub.appendChild(h);
    }
    if (tp0) {
      if (tp0.parentNode !== tilePub) tilePub.appendChild(tp0);
      var cb = tp0.querySelector('.tp-dove b');
      var h3 = tilePub.querySelector('h3'); var tx = 'Il tuo logo nelle pagine di ' + (cb ? cb.textContent : 'la tua città');
      if (h3 && h3.textContent !== tx) h3.textContent = tx;
    }
    var vt = document.getElementById('sw-vt');
    if (vt && vt.parentNode !== swAperto) swAperto.appendChild(vt);
    var attivo = !!(vt && vt.classList.contains('attivo'));
    if (!tileSito.firstChild) {
      var P = window.SITO_PIANI;
      var hs = document.createElement('div'); hs.className = 'ho-th';
      hs.innerHTML = '<div class="ho-kick">Sito web</div><h3>Un sito tutto tuo, fatto da noi</h3><p>Rispondi a 8 domande e il sito &egrave; pronto, con i tuoi lavori e le tue foto.</p>';
      tileSito.appendChild(hs);
      var sc2 = document.createElement('div'); sc2.className = 'ho-sc';
      var base = (P && P.base) || { nome: 'Sito Base', mese: 9 }, star = (P && P.star) || { nome: 'Sito Star', mese: 29 };
      sc2.innerHTML =
        '<div class="ho-piano"><div><b>' + base.nome + '</b><span>La tua pagina per farti trovare</span></div><div class="ho-pr">' + base.mese + ' &euro;<small> al mese</small>' + (base.anno ? '<em>oppure ' + base.anno + ' &euro; all&rsquo;anno</em>' : '') + '</div></div>' +
        '<div class="ho-piano star"><div><b>' + star.nome + '</b><span>Il tuo sito vero, col tuo nome .it</span></div><div class="ho-pr">' + star.mese + ' &euro;<small> al mese</small>' + (star.anno ? '<em>oppure ' + star.anno + ' &euro; all&rsquo;anno</em>' : '') + '</div></div>' +
        '<ul><li>Perfetto sul telefono</li><li>Pulsanti WhatsApp e Chiama</li><li>Modulo &laquo;Chiedi un preventivo&raquo; nella tua pagina</li></ul>';
      var giu = document.createElement('div'); giu.className = 'ho-sc-giu';
      var cta = document.createElement('button'); cta.type = 'button'; cta.className = 'ho-cta'; cta.textContent = 'Crea il tuo sito';
      cta.addEventListener('click', function () { var b = document.querySelector('#sw-vt .sw-vt-btn'); if (b) b.click(); });
      var pb = document.createElement('button'); pb.type = 'button'; pb.className = 'ho-piani-btn'; pb.textContent = 'Vedi i due piani con le anteprime';
      pb.addEventListener('click', function () {
        var chiuso = swAperto.classList.toggle('ho-chiuso');
        pb.textContent = chiuso ? 'Vedi i due piani con le anteprime' : 'Chiudi le anteprime';
      });
      giu.appendChild(cta); giu.appendChild(pb); sc2.appendChild(giu);
      tileSito.appendChild(sc2);
    }
    /* sito gia' attivo: si vede la scheda vera del sito, a tutta larghezza, al posto del riquadro */
    if (attivo) { swAperto.classList.remove('ho-chiuso'); if (tileSito.parentNode === promo) promo.removeChild(tileSito); }
    else if (tileSito.parentNode !== promo) promo.appendChild(tileSito);
    var vp = [tilePub, tileSito].filter(function (e) { return e.parentNode === promo; });
    if (tilePub.parentNode !== promo) promo.insertBefore(tilePub, promo.firstChild);
    if (promo.firstChild !== tilePub) promo.insertBefore(tilePub, promo.firstChild);
    promo.style.gridTemplateColumns = attivo ? 'minmax(0,1fr)' : '';

    /* ---- 3. CRESCERE ---- */
    var tp = document.getElementById('tp-box');
    var sz = document.getElementById('sub-zona');
    var fc = document.getElementById('forum-card');
    var lc = document.getElementById('lavoro-card');
    if (sz) sz.classList.add('ho-nascosto');   /* stessa lista dei subappalti c'e' gia' in «Lavoro»: uno solo */
    if (fc && fc.parentNode !== fl) fl.appendChild(fc);
    if (lc && lc.parentNode !== fl) fl.appendChild(lc);
    if (fl.children.length && fl.parentNode !== z3) z3.appendChild(fl);
    var v3 = [fl].filter(function (e) { return e && e.parentNode === z3; });
    if (v3.some(function (e, i) { return z3.children[i + 1] !== e; })) v3.forEach(function (e) { z3.appendChild(e); });

    /* link dentro le carte: cliccano i doppioni nascosti (stesse funzioni) */
    metiLinks(tp, 'pub', function () {
      return [link('Le tue inserzioni', clicca(carta('le-mie-inserzioni'))), link('Lista d’attesa', clicca(carta('lista-attesa-pubblicita')))];
    });
    var lx = lc && (lc.querySelector('.lx') || lc);
    metiLinks(lx, 'lav', function () {
      var l = carta('lavoro'); var a = l ? l.querySelectorAll('a') : [];
      var sub = carta('subappalto'); var b = sub ? sub.querySelectorAll('a') : [];
      return [link('Le mie offerte', clicca(a[0])), link('Candidature', clicca(a[1])),
        link('Cerco subappaltatori', clicca(b[0])), link('Sono subappaltatore', clicca(b[1])),
        carta('miei-subappalti') ? link('I tuoi subappalti', clicca(carta('miei-subappalti'))) : null];
    });
  }

  /* ---------- l'osservatore ---------- */
  var programmato = false;
  var oss = new MutationObserver(function () {
    if (programmato) return; programmato = true;
    requestAnimationFrame(function () {
      programmato = false;
      oss.disconnect();
      try { ordina(); } catch (e) { try { console.warn('[home-ordine]', e); } catch (x) {} }
      oss.takeRecords();
      oss.observe(sec, { childList: true, subtree: true });
    });
  });
  function parti() { try { ordina(); } catch (e) { try { console.warn('[home-ordine]', e); } catch (x) {} } oss.observe(sec, { childList: true, subtree: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', parti); else parti();
})();
