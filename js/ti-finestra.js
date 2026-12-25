/* =====================================================================
   ti-finestra.js — TrovaImpresa (11 novembre 2026)

   LA FINESTRA NOSTRA, al posto di quelle grigie del browser
   (alert e confirm). Grande, in italiano, coi pulsanti chiari.
   UNA funzione sola, usata da tutti i gestionali:

     await tiChiedi("Elimino il cliente?", {si:"Sì, elimina", no:"No", rosso:true})
       → true se preme «Sì», false se preme «No» o chiude
     await tiChiedi("Scarto?", {scrivi:"Perché? (se vuoi)"})   (23 dic 2026)
       → con una casella: {testo:"…"} (anche vuoto) se preme «Sì», false se no
     await tiAvviso("Salvato.")              → si chiude con «Ho capito»

   In piu', LA DOMANDA PRIMA DI USCIRE (Alessio, 10 nov 2026):
   se in un modulo hai scritto qualcosa e premi «Indietro» o «Annulla»,
   prima di buttare via tutto chiede «Hai scritto qualcosa: esco senza
   salvare?». Solo se c'e' DAVVERO qualcosa di scritto da te.
   Vale per i moduli di tutti i gestionali (finestre #sheet e moduli
   dentro la pagina dell'app operaio).
   ===================================================================== */
(function () {
  'use strict';
  if (window.tiChiedi) return;

  var CSS = ''
    + '#tif-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(10,42,77,.55);display:flex;align-items:center;justify-content:center;padding:18px}'
    + '#tif-box{background:#fff;color:#0f172a;border-radius:18px;max-width:560px;width:100%;padding:28px 26px 22px;'
    +   'box-shadow:0 18px 60px rgba(0,0,0,.35);font-family:"IBM Plex Sans",Inter,system-ui,sans-serif}'
    + '#tif-box h3{margin:0 0 10px;font-size:23px;line-height:1.3;font-weight:800}'
    + '#tif-box p{margin:0;font-size:19px;line-height:1.5;white-space:pre-line;color:#334155}'
    + '#tif-az{display:flex;gap:12px;justify-content:flex-end;margin-top:24px;flex-wrap:wrap}'
    + '#tif-az button{font:inherit;font-size:19px;font-weight:700;min-height:54px;padding:0 24px;border-radius:12px;cursor:pointer}'
    + '#tif-box textarea{display:block;width:100%;box-sizing:border-box;min-height:96px;font:inherit;font-size:19px;line-height:1.4;padding:14px;border:1.5px solid #c9d4e3;border-radius:12px;color:#0f172a;background:#fff;resize:vertical}'
    + '#tif-scrivi{margin-top:14px}'
    + '.tif-no{background:#fff;color:#0a2a4d;border:1.5px solid #c9d4e3}'
    + '.tif-si{background:#0066ff;color:#fff;border:0}'
    + '.tif-si.tif-rosso{background:#dc2626}'
    + '#tif-az button:focus-visible{outline:3px solid #ff8800;outline-offset:2px}'
    + '@media(max-width:600px){#tif-box{padding:22px 18px 18px}#tif-az{flex-direction:column-reverse}#tif-az button{width:100%}}';

  function stile() {
    if (document.getElementById('tif-css')) return;
    var s = document.createElement('style'); s.id = 'tif-css'; s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }
  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /* il messaggio vecchio aveva spesso un titolo nella prima riga: se e'
     corta e c'e' altro dopo, diventa il titolo grande */
  function dividi(testo, titolo) {
    testo = String(testo == null ? '' : testo).trim();
    if (titolo) return { t: titolo, c: testo };
    var a = testo.split('\n');
    if (a.length > 1 && a[0].length <= 80) return { t: a[0], c: a.slice(1).join('\n').trim() };
    if (testo.length <= 90) return { t: testo, c: '' };
    return { t: '', c: testo };
  }

  var coda = Promise.resolve();
  function apri(testo, o) {
    o = o || {};
    var lavoro = coda.then(function () {
      return new Promise(function (fine) {
        stile();
        var d = dividi(testo, o.titolo);
        var ov = document.createElement('div');
        ov.id = 'tif-ov';
        ov.setAttribute('role', 'alertdialog'); ov.setAttribute('aria-modal', 'true');
        ov.innerHTML = '<div id="tif-box">'
          + (d.t ? '<h3>' + esc(d.t) + '</h3>' : '')
          + (d.c ? '<p>' + esc(d.c) + '</p>' : '')
          + (o.scrivi ? '<div id="tif-scrivi"><textarea maxlength="' + (o.max || 300) + '" placeholder="' + esc(o.scrivi) + '" aria-label="' + esc(o.scrivi) + '"></textarea></div>' : '')
          + '<div id="tif-az">'
          + (o.solo ? '' : '<button type="button" class="tif-no">' + esc(o.no || 'No') + '</button>')
          + '<button type="button" class="tif-si' + (o.rosso ? ' tif-rosso' : '') + '">' + esc(o.si || (o.solo ? 'Ho capito' : 'Sì')) + '</button>'
          + '</div></div>';
        var prima = document.activeElement;
        function chiudi(v) {
          if (v && o.scrivi) v = { testo: ov.querySelector('textarea').value.trim() };
          document.removeEventListener('keydown', tasti, true);
          if (ov.parentNode) ov.parentNode.removeChild(ov);
          try { if (prima && prima.focus) prima.focus(); } catch (e) {}
          fine(v);
        }
        function tasti(e) {
          if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); chiudi(o.solo ? true : false); }
          if (e.key === 'Enter' && document.activeElement && document.activeElement.closest && document.activeElement.closest('#tif-box')) return;
        }
        ov.addEventListener('click', function (e) {
          e.stopPropagation();
          if (e.target === ov) return chiudi(o.solo ? true : false);
          if (e.target.closest('.tif-si')) return chiudi(true);
          if (e.target.closest('.tif-no')) return chiudi(false);
        });
        document.addEventListener('keydown', tasti, true);
        document.body.appendChild(ov);
        var b = ov.querySelector(o.rosso ? '.tif-no' : '.tif-si') || ov.querySelector('button');
        if (b) b.focus();
      });
    });
    coda = lavoro.catch(function () {});
    return lavoro;
  }

  window.tiChiedi = function (testo, o) { return apri(testo, o); };
  window.tiAvviso = function (testo, o) { o = o || {}; o.solo = true; return apri(testo, o); };

  /* =================================================================
     LA DOMANDA PRIMA DI USCIRE
     ================================================================= */
  var CAMPI = 'input,textarea,select,[contenteditable="true"]';
  /* segno le caselle in cui l'utente ha scritto davvero, con la tastiera
     o col dettato (gli eventi «input» veri). Quelle riempite dal codice
     all'apertura non contano. */
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!t || !t.matches || !t.matches(CAMPI)) return;
    if (t.closest('#tif-box,#gv-bolla,#ass-box,.chat-wrap,#chat')) return;
    if (t.type === 'search' || /cerca/i.test(t.placeholder || '') || /cerca|search|filtro/i.test(t.id || '')) return;
    t.setAttribute('data-ti-scritto', '1');
  }, true);
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t && t.matches && t.matches('input[type=file]') && t.files && t.files.length) t.setAttribute('data-ti-scritto', '1');
  }, true);

  function haScritto(dove) {
    if (!dove) return false;
    var c = dove.querySelectorAll('[data-ti-scritto]');
    for (var i = 0; i < c.length; i++) {
      var e = c[i];
      if (!e.isConnected) continue;
      if (e.type === 'file') { if (e.files && e.files.length) return true; continue; }
      if (e.type === 'checkbox' || e.type === 'radio') return true;
      var v = e.isContentEditable ? e.textContent : e.value;
      if (String(v || '').trim() !== '') return true;
    }
    return false;
  }
  function pulisci(dove) {
    if (!dove) return;
    var c = dove.querySelectorAll('[data-ti-scritto]');
    for (var i = 0; i < c.length; i++) c[i].removeAttribute('data-ti-scritto');
  }

  /* dove sta il modulo di questo pulsante: la finestra #sheet, oppure il
     primo contenitore che ha dentro delle caselle (moduli dell'app operaio) */
  function moduloDi(b) {
    var s = b.closest('#sheet');
    if (s) return s;
    var p = b.parentElement;
    while (p && p !== document.body) {
      if (p.querySelector(CAMPI)) return p;
      p = p.parentElement;
    }
    return null;
  }
  function eUscita(b) {
    if (b.matches('[data-action="close"],.sh-back,.ti-back')) return true;
    /* dentro le finestre del gestionale si esce SOLO da questi: un «Annulla»
       con un'altra azione chiude un pezzetto del modulo, non il modulo */
    if (b.closest('#sheet')) return false;
    var t = (b.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
    return t === 'annulla' || t === 'indietro';
  }
  function eSalva(b) {
    var t = (b.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
    return /^(salva|invia|manda|crea|registra)/.test(t) || b.matches('.btn-primary[data-action^="save"]');
  }

  var lascia = null;   /* il clic gia' confermato, che deve passare */
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('button,a,[role=button],[data-action]');
    if (!b || b.closest('#tif-box')) return;
    if (b === lascia) { lascia = null; return; }
    var dove = moduloDi(b);
    if (!dove) return;
    if (eSalva(b)) { setTimeout(function () { pulisci(dove); }, 0); return; }
    if (!eUscita(b) || !haScritto(dove)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    apri('Quello che hai scritto non è ancora salvato. Se esci, lo perdi.', {
      titolo: 'Hai scritto qualcosa: esco senza salvare?',
      si: 'Sì, esco', no: 'No, resto qui', rosso: true
    }).then(function (ok) {
      if (!ok) return;
      pulisci(dove);
      lascia = b; b.click();
    });
  }, true);

  /* clic sul grigio fuori dalla finestra: stessa domanda */
  document.addEventListener('click', function (e) {
    if (!e.target || e.target.id !== 'overlay') return;
    var s = document.getElementById('sheet');
    if (!haScritto(s)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    apri('Quello che hai scritto non è ancora salvato. Se esci, lo perdi.', { titolo: 'Hai scritto qualcosa: esco senza salvare?', si: 'Sì, esco', no: 'No, resto qui', rosso: true })
      .then(function (ok) {
        if (!ok) return;
        pulisci(s);
        var o = document.getElementById('overlay'); if (o) o.classList.remove('open');
      });
  }, true);


  /* 11 nov 2026 — LA SPUNTA. Quando incassi una fattura o chiudi un lavoro
     compare per un attimo una spunta verde che si disegna. Sobria: niente
     coriandoli, non blocca niente (i clic passano), sparisce da sola.
     Chi ha chiesto al telefono «riduci il movimento» la vede ferma. */
  /* 11 nov 2026 (2) — anche la X ROSSA: tiSpunta(testo,{rosso:true,
     sotto:'una riga in piu', vai:funzione, bott:'Guarda'}). Con «vai» la
     finestrella NON sparisce da sola: resta finche' non tocchi un pulsante
     (una cosa che non torna non deve scappare via in un secondo). */
  window.tiSpunta = function (testo, o) {
    o = o || {};
    try {
      if (!document.getElementById('ti-spunta-css2')) {
        var st = document.createElement('style'); st.id = 'ti-spunta-css2';
        st.textContent = '.ti-spunta{position:fixed;left:50%;top:42%;z-index:100000;transform:translate(-50%,-50%) scale(.9);opacity:0;pointer-events:none;'
          + 'background:#fff;border-radius:22px;box-shadow:0 18px 50px rgba(10,42,77,.22);padding:28px 40px 24px;display:flex;flex-direction:column;align-items:center;gap:12px;max-width:min(440px,calc(100vw - 32px));box-sizing:border-box;text-align:center;'
          + 'font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;transition:opacity .22s ease-out,transform .22s ease-out}'
          + '.ti-spunta.su{opacity:1;transform:translate(-50%,-50%) scale(1)}'
          + '.ti-spunta.clic{pointer-events:auto}'
          + '.ti-spunta svg{width:84px;height:84px}'
          + '.ti-spunta circle{fill:#1e8e3e}.ti-spunta.rosso circle{fill:#c62828}'
          + '.ti-spunta path{fill:none;stroke:#fff;stroke-width:5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:40;stroke-dashoffset:40;animation:ti-spunta-tira .45s .12s ease-out forwards}'
          + '.ti-spunta b{font-size:22px;font-weight:800;color:#0b1220;line-height:1.25}'
          + '.ti-spunta span{font-size:17px;color:#334155;line-height:1.35}'
          + '.ti-spunta .ti-sp-bt{display:flex;gap:10px;margin-top:6px}'
          + '.ti-spunta button{font:inherit;font-size:17px;font-weight:700;border-radius:10px;padding:11px 20px;cursor:pointer;border:2px solid #0a2a4d;background:#fff;color:#0a2a4d}'
          + '.ti-spunta button.pri{background:#c62828;border-color:#c62828;color:#fff}'
          + '@keyframes ti-spunta-tira{to{stroke-dashoffset:0}}'
          + '@media(prefers-reduced-motion:reduce){.ti-spunta{transition:none}.ti-spunta path{animation:none;stroke-dashoffset:0}}';
        document.head.appendChild(st);
      }
      var v = document.querySelector('.ti-spunta'); if (v) v.remove();
      var d = document.createElement('div'); d.className = 'ti-spunta' + (o.rosso ? ' rosso' : '') + (o.vai ? ' clic' : '');
      d.setAttribute('role', o.rosso ? 'alert' : 'status');
      d.innerHTML = '<svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="26"/>'
        + (o.rosso ? '<path d="M18 18l16 16"/><path d="M34 18L18 34"/>' : '<path d="M15 27l7 7 15-16"/>') + '</svg><b></b>'
        + (o.sotto ? '<span></span>' : '')
        + (o.vai ? '<div class="ti-sp-bt"><button type="button" class="pri" data-sp="vai"></button><button type="button" data-sp="no">Chiudi</button></div>' : '');
      d.querySelector('b').textContent = testo || 'Fatto';
      if (o.sotto) d.querySelector('span').textContent = o.sotto;
      var via = function () { d.classList.remove('su'); setTimeout(function () { d.remove(); }, 260); };
      if (o.vai) {
        d.querySelector('[data-sp="vai"]').textContent = o.bott || 'Guarda';
        d.addEventListener('click', function (e) { var b = e.target.closest('[data-sp]'); if (!b) return; via(); if (b.dataset.sp === 'vai') o.vai(); });
      }
      document.body.appendChild(d);
      requestAnimationFrame(function () { d.classList.add('su'); });
      if (!o.vai) setTimeout(via, o.durata || 1300);
    } catch (_) {}
  };

  window.tiModuloScritto = haScritto;
  window.tiModuloPulito = pulisci;
})();

/* =====================================================================
   25 dic 2026 — LA TASTIERA DEL TELEFONO NON COPRE «SALVA».
   La tastiera si apre SOPRA la pagina: il fondo della finestra, con dentro
   «Annulla / Salva», finiva sotto. Qui la finestra aperta si accorcia
   fino al bordo della tastiera, e torna intera quando si chiude.
   La cornice resta alta fino in fondo (si allarga il suo bordo di sotto):
   su iPhone fra i tasti e la tastiera c'e' una fascia, e li' spuntava la
   pagina dietro. Sotto la finestra grande il fondo e' bianco pieno.
   ⚠️ Le misure si prendono con una «sonda» (un quadro invisibile grande
   quanto lo schermo) perche' il gestionale ha lo zoom (.88, e 1.2 nel
   noleggio): cosi' i conti tornano senza sapere quanto vale.
   Dove la tastiera accorcia gia' la pagina da sola non fa niente.
   ===================================================================== */
(function () {
  'use strict';
  var vv = window.visualViewport;
  if (!vv || window.__tiTastiera) return;
  window.__tiTastiera = true;
  var QUALI = '#overlay,.ai-ov,#tif-ov', sonda = null, attesa = 0, su = false;
  function scrive() {
    var a = document.activeElement;
    return !!a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
  }
  function pulisci() {
    su = false;
    document.querySelectorAll(QUALI).forEach(function (o) {
      if (!o.__tast) return;
      ['top', 'padding-bottom', 'background'].forEach(function (k) { o.style.removeProperty(k); }); o.__tast = false;
    });
  }
  function misura() {
    attesa = 0;
    if (!document.body) return;
    /* telefono, casella aperta, pagina non ingrandita con le dita */
    if (!scrive() || Math.abs(vv.scale - 1) > .05 || Math.min(screen.width, screen.height) > 600) { if (su) pulisci(); return; }
    if (!sonda) {
      sonda = document.createElement('div');
      sonda.setAttribute('aria-hidden', 'true');
      sonda.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;visibility:hidden;pointer-events:none;z-index:-1';
      document.body.appendChild(sonda);
    }
    var cs = getComputedStyle(sonda), L = parseFloat(cs.width), H = parseFloat(cs.height);
    if (!L || !H || !vv.width) return;
    var k = L / vv.width, sopra = Math.max(0, vv.offsetTop * k), sotto = H - (vv.offsetTop + vv.height) * k;
    if (sopra + sotto < 100 * k) { if (su) pulisci(); return; }
    var prima = !su; su = true;
    document.querySelectorAll(QUALI).forEach(function (o) {
      if (!o.offsetWidth) return;
      if (!o.__tast) { o.__tast = true; var c = getComputedStyle(o); o.__alto = parseFloat(c.top) || 0; o.__sotto = parseFloat(c.paddingBottom) || 0; }
      if (sopra > o.__alto) o.style.setProperty('top', sopra + 'px', 'important'); else o.style.removeProperty('top');
      o.style.setProperty('padding-bottom', (o.__sotto + Math.max(0, sotto)) + 'px', 'important');
      if (o.id === 'overlay') o.style.setProperty('background', '#fff', 'important');
    });
    var a = document.activeElement;
    if (prima && a.closest && a.closest(QUALI)) requestAnimationFrame(function () { try { a.scrollIntoView({ block: 'center' }); } catch (_) {} });
  }
  function dopo() { if (!attesa) attesa = requestAnimationFrame(misura); }
  vv.addEventListener('resize', dopo);
  vv.addEventListener('scroll', dopo);
  document.addEventListener('focusin', dopo);
  document.addEventListener('focusout', function () { setTimeout(dopo, 60); });
})();
