/* =====================================================================
   HOME DEI PANNELLI — L'ORDINE (5 dic 2026, deciso con Alex)
   Caricato in pannello-impresa / pannello-artigiano / pannello-professionisti.

   NON crea funzioni nuove e NON ne toglie: sposta i blocchi che ci sono gia'
   dentro #sec-dashboard in tre zone, e nasconde i doppioni.
     1. OGGI          riga di 4 carte · gestionale · «La tua giornata» chiusa
     2. LA MIA VETRINA novita' prezzi · scheda + vetrina online affiancate ·
                       statistiche · carte · «Il tuo sito web» compatto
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
    /* Il tuo sito web: compatto */
    '#sw-vt.ho-compatto{display:flex;flex-wrap:wrap;align-items:center;gap:16px 32px;padding:22px 30px !important}',
    '#sw-vt.ho-compatto .sw-vt-logo,#sw-vt.ho-compatto .sw-vt-sub,#sw-vt.ho-compatto .sw-vt-piani,#sw-vt.ho-compatto .sw-vt-fidati{display:none !important}',
    '#sw-vt.ho-compatto .sw-vt-testa{border:0;padding:0;margin:0;flex:0 0 auto}',
    '#sw-vt.ho-compatto .sw-vt-tit{font-size:30px}',
    '#sw-vt.ho-compatto .sw-vt-giu{margin:0 0 0 auto;gap:0}',
    '#sw-vt.ho-compatto .sw-vt-btn{font-size:20px;padding:14px 28px}',
    '#sw-vt .ho-sw-fascia{display:none;flex:1 1 auto;flex-wrap:wrap;align-items:center;gap:10px 14px}',
    '#sw-vt.ho-compatto:not(.attivo) .ho-sw-fascia{display:flex}',
    '#sw-vt .ho-sw-p{font-size:19px;color:#fff;border:2px solid rgba(255,255,255,.55);border-radius:8px;padding:10px 16px;font-weight:600;white-space:nowrap}',
    '#sw-vt .ho-sw-p b{font-size:22px}',
    '#sw-vt .ho-sw-p.star{border-color:#ff8800}',
    '#sw-vt .ho-sw-piani-btn{font:inherit;font-size:17px;font-weight:700;color:#d6e2f4;background:none;border:0;text-decoration:underline;cursor:pointer;padding:6px 4px}',
    '#sw-vt:not(.ho-compatto) .ho-sw-piani-btn.chiudi{display:inline-block;margin-top:14px}',
    '#sw-vt .ho-sw-piani-btn.chiudi{display:none}',
    '@media(max-width:700px){#sw-vt.ho-compatto .sw-vt-giu{margin-left:0;width:100%}#sw-vt.ho-compatto .sw-vt-btn{width:100%}}',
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
  var z1 = zona('ho-z1', 'Oggi'), z2 = zona('ho-z2', 'La mia vetrina'), z3 = zona('ho-z3', 'Crescere');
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
      hero.parentNode.insertBefore(z1, hero.nextSibling);
      z1.parentNode.insertBefore(z2, z1.nextSibling);
      z2.parentNode.insertBefore(z3, z2.nextSibling);
      z1.appendChild(oggiRiga);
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
    if (giornata && giornata.parentNode !== z1) z1.appendChild(giornata);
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
      $('#sec-dashboard .dash-stats'), grid1, document.getElementById('sw-vt')];
    seq2.forEach(function (el) { if (el && el.parentNode !== z2) z2.appendChild(el); });
    if (titoloOrig && titoloOrig.parentNode !== z2) z2.appendChild(titoloOrig);
    if (fascia0 && fascia0.parentNode !== z2) z2.appendChild(fascia0);
    var sc = document.getElementById('scheda-completa'), cvc = document.getElementById('cv-card');
    [sc, cvc].forEach(function (el) { if (el && el.parentNode !== coppia) coppia.appendChild(el); });
    if (sc && cvc && sc.nextElementSibling !== cvc && sc.parentNode === coppia && cvc.parentNode === coppia) coppia.appendChild(cvc);   /* prima la scheda, poi la vetrina online */
    var cr = document.getElementById('cr-card');
    if (cr && cr.parentNode !== z2) z2.appendChild(cr);
    /* ordine dentro la zona: vfb, novita, coppia, cr, stat, griglia, sito web */
    var voluto = [document.getElementById('vfb-pan'), document.getElementById('novita-prezzi'), coppia, cr,
      $('#sec-dashboard .dash-stats'), fascia0, titoloOrig, grid1, document.getElementById('sw-vt')].filter(function (e) { return e && e.parentNode === z2; });
    var fuori = voluto.some(function (e, i) { return z2.children[i + 1] !== e; });
    if (fuori) voluto.forEach(function (e) { z2.appendChild(e); });

    /* sito web compatto */
    var vt = document.getElementById('sw-vt');
    if (vt && !vt.getAttribute('data-ho')) {
      vt.setAttribute('data-ho', '1');
      vt.classList.add('ho-compatto');
      var P = window.SITO_PIANI;
      var fascia = document.createElement('div'); fascia.className = 'ho-sw-fascia';
      if (P && P.base && P.star) {
        fascia.innerHTML = '<span class="ho-sw-p">' + P.base.nome + ' &middot; <b>' + P.base.mese + ' &euro;</b> al mese</span>' +
          '<span class="ho-sw-p star">' + P.star.nome + ' &middot; <b>' + P.star.mese + ' &euro;</b> al mese</span>';
      }
      var apri = document.createElement('button'); apri.type = 'button'; apri.className = 'ho-sw-piani-btn'; apri.textContent = 'Vedi i due piani';
      apri.addEventListener('click', function () { vt.classList.remove('ho-compatto'); });
      fascia.appendChild(apri);
      var testa = $('.sw-vt-testa', vt);
      if (testa) testa.parentNode.insertBefore(fascia, testa.nextSibling); else vt.appendChild(fascia);
      var chiudi = document.createElement('button'); chiudi.type = 'button'; chiudi.className = 'ho-sw-piani-btn chiudi'; chiudi.textContent = 'Chiudi i piani';
      chiudi.addEventListener('click', function () { vt.classList.add('ho-compatto'); });
      vt.appendChild(chiudi);
    }

    /* ---- 3. CRESCERE ---- */
    var tp = document.getElementById('tp-box');
    var sz = document.getElementById('sub-zona');
    var fc = document.getElementById('forum-card');
    var lc = document.getElementById('lavoro-card');
    if (tp && tp.parentNode !== z3) z3.appendChild(tp);
    if (sz) sz.classList.add('ho-nascosto');   /* stessa lista dei subappalti c'e' gia' in «Lavoro»: uno solo */
    if (fc && fc.parentNode !== fl) fl.appendChild(fc);
    if (lc && lc.parentNode !== fl) fl.appendChild(lc);
    if (fl.children.length && fl.parentNode !== z3) z3.appendChild(fl);
    var v3 = [tp, fl].filter(function (e) { return e && e.parentNode === z3; });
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
