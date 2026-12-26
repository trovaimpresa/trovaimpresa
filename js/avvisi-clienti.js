/* ============================================================
   js/avvisi-clienti.js — 27 ottobre 2026
   Il riquadro blu «Avvisami quando arriva» (prima: «Sei un cliente e non hai trovato…»)
   sotto i risultati di cerca-imprese / cerca-artigiani / cerca-professionisti.

   Si mette con:  <script src="/js/avvisi-clienti.js" data-tipo="artigiano" defer></script>
   data-tipo = impresa | artigiano | professionista

   La tendina dei lavori NON e' scritta qui: si copia dal filtro che la pagina
   ha gia' (#mestiereSelect o #professioneSelect). Cosi' negli artigiani ci sono
   solo artigiani, nelle imprese solo imprese, nei professionisti solo
   professionisti (decisione di Alex: se no si mischiano e la tendina diventa
   gigante). E se un giorno si aggiunge un mestiere al filtro, compare anche qui.

   26 dic 2026 (deciso con Alex): il riquadro E' L'ISCRIZIONE DEL CLIENTE. Niente piu'
   email qui: si sceglie comune e lavoro e si va su iscriviti-cliente.html, che accende
   l'avviso quando il cliente conferma l'email (chi e' gia' dentro lo accende subito).
   Le mail le manda sempre avvisi-invio.js ogni ora. avvisi-iscrivi.js resta solo per chi
   ha ancora la pagina vecchia aperta.
   26 dic 2026 sera (foto approvata da Alex): chi e' gia' entrato come cliente su questo
   browser legge «Ciao Nome» e il bottone «Avvisami»; tutti gli altri «Registrati, è gratis».
   Lo decide testi(), che si rifa' anche tornando indietro (pageshow). Banco: tools/banco-avvisi-riquadro.py
   ============================================================ */
(function () {
  'use strict';
  var script = document.currentScript;
  var TIPO = (script && script.getAttribute('data-tipo')) || 'impresa';
  var TUTTI = TIPO === 'professionista' ? 'Tutte le professioni' : 'Tutti i lavori';

  var CSS = '' +
    '.avvisi-box{margin:34px 0 10px;background:#0a2a4d;background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px);background-size:40px 40px;border-radius:22px;padding:38px 44px;color:#fff;display:flex;gap:36px;align-items:center;box-shadow:0 10px 30px rgba(10,42,77,.18);box-sizing:border-box}' +
    '.avvisi-box *{box-sizing:border-box}' +
    '.avvisi-ico{flex:0 0 86px;width:86px;height:86px;border-radius:50%;background:#ff8800;display:flex;align-items:center;justify-content:center}' +
    '.avvisi-ico svg{width:46px;height:46px;stroke:#fff}' +
    '.avvisi-testo{flex:1;min-width:0}' +
    '.avvisi-testo h3{margin:0 0 8px;font-size:30px;line-height:1.2;color:#fff !important;font-weight:800}' +
    '.avvisi-box .avvisi-testo p{margin:0 !important;font-size:20px !important;line-height:1.45 !important;color:#fff !important;font-weight:600}' +
    '.avvisi-form{display:flex;gap:12px;margin-top:20px;flex-wrap:wrap}' +
    '.avvisi-form input,.avvisi-form select{font-size:19px;padding:16px 18px;border-radius:12px;border:0;color:#0a2a4d;background:#fff;font-family:inherit;margin:0}' +
    '.avvisi-form .av-citta{flex:0 0 200px;min-width:0;font-weight:600}' +
    '.avvisi-form select{flex:0 0 230px;min-width:0;font-weight:600;padding:16px 14px;cursor:pointer}' +
    '.avvisi-form button{font-size:20px;font-weight:800;padding:16px 30px;border-radius:12px;border:0;background:#ff8800;color:#fff;cursor:pointer;font-family:inherit}' +
    '.avvisi-form button[disabled]{opacity:.6;cursor:wait}' +
    '.avvisi-noimp{margin:0 0 16px;background:#fff3e0;color:#0a2a4d;border-radius:12px;padding:12px 16px;font-size:18px;font-weight:700;line-height:1.4}' +
    '.avvisi-noimp[hidden]{display:none}' +
    '.avvisi-noimp a{color:#c25e00;font-weight:800;text-decoration:underline;white-space:nowrap}' +
    '.avvisi-nota{margin-top:12px;font-size:16px;color:#fff;opacity:.85}' +
    '.avvisi-box .avvisi-testo p.avvisi-frase{margin-top:16px !important}' +
    '.avvisi-err{margin-top:12px;font-size:17px;font-weight:700;color:#ffb35c}' +
    '.avvisi-fatto{margin-top:18px;background:#fff;color:#0a2a4d;border-radius:14px;padding:18px 20px;font-size:19px;font-weight:700;line-height:1.45}' +
    '@media(max-width:700px){.avvisi-box{flex-direction:column;align-items:flex-start;padding:26px 20px;gap:16px;margin:24px 0}.avvisi-ico{flex-basis:64px;width:64px;height:64px}.avvisi-ico svg{width:34px;height:34px}.avvisi-testo h3{font-size:24px}.avvisi-box .avvisi-testo p{font-size:18px !important}#avvisi-clienti-qui .avvisi-box{margin:24px 12px}.avvisi-form input,.avvisi-form button,.avvisi-form select,.avvisi-form .av-citta{width:100%;flex:1 1 100%}}';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(id) { return document.getElementById(id); }

  /* chi e' entrato su questo browser, se e' un CLIENTE (imprese e altri: null). Serve solo alle scritte:
     chi e' davvero dentro lo controlla iscriviti-cliente.js */
  function clienteDentro() {
    try {
      var u = JSON.parse(localStorage.getItem('sb-nacvrsgkyfavykxjxszu-auth-token') || 'null'); u = u && (u.user || (u.currentSession && u.currentSession.user));
      var m = u && u.user_metadata; if (!m || m.tipo !== 'cliente') return null;
      var n = String(m.nome || '').trim().split(/\s+/)[0].slice(0, 20);
      if (n && n === n.toUpperCase()) n = n.charAt(0) + n.slice(1).toLowerCase();
      return { nome: n };
    } catch (e) { return null; }
  }

  function monta() {
    // pagine mestiere+citta' (piastrellista-roma...): il generatore lascia un posto
    // <div id="avvisi-clienti-qui" data-citta data-mestiere data-etichetta>
    var qui = $('avvisi-clienti-qui');
    var ris = qui || $('risultati');
    if (!ris || $('avvisi-box')) return;
    var MESTIERE = qui ? {
      citta: qui.getAttribute('data-citta') || '',
      db: qui.getAttribute('data-mestiere') || '',
      etichetta: qui.getAttribute('data-etichetta') || ''
    } : null;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

    var filtro = MESTIERE ? null : ($('mestiereSelect') || $('professioneSelect'));
    var opzioni = '<option value="">' + TUTTI + '</option>';
    if (filtro) {
      for (var k = 0; k < filtro.options.length; k++) {
        var o = filtro.options[k];
        if (!o.value || o.value === 'tutti' || o.value === 'tutte') continue;
        opzioni += '<option value="' + esc(o.value) + '">' + esc(o.textContent.trim()) + '</option>';
      }
    }
    var box = document.createElement('div');
    box.id = 'avvisi-box';
    box.className = 'avvisi-box';
    box.innerHTML =
      '<div class="avvisi-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg></div>' +
      '<div class="avvisi-testo">' +
        '<h3></h3>' +
        '<div class="avvisi-noimp">Questo riquadro è per i clienti. Sei un\'impresa, un artigiano o un professionista? <a href="/iscriviti.html">Iscrivi la tua attività gratis &rarr;</a></div>' +
        '<form class="avvisi-form" novalidate>' +
          '<input class="av-citta" type="text" maxlength="80" placeholder="Il tuo comune" aria-label="Il tuo comune" autocomplete="off" list="av-comuni">' +
          (MESTIERE ? '' : '<select class="av-mest" aria-label="Lavoro">' + opzioni + '</select>') +
          '<button type="submit"></button>' +
        '</form>' +
        '<div class="avvisi-err" role="alert" hidden></div>' +
        '<p class="avvisi-frase"></p>' +
        '<div class="avvisi-nota">Gli avvisi li spegni quando vuoi.</div>' +
      '</div>';
    if (qui) qui.appendChild(box); else ris.parentNode.insertBefore(box, ris.nextSibling);

    // 16 dic 2026: il comune si sceglie dall'elenco dei comuni d'Italia (js/geo-italia.js),
    // non si scrive a mano: arrivavano «ABDELiLiM» o «Mogliano 62010 italy», che non combaciano mai.
    var COMUNI = {};
    (function () {
      var g = window.GEO_ITALIA; if (!g) return;
      var dl = document.createElement('datalist'); dl.id = 'av-comuni'; var h = [];
      for (var r in g) for (var p in g[r]) if (Array.isArray(g[r][p])) g[r][p].forEach(function (c) {
        var k = String(c).toLowerCase().trim();
        if (!COMUNI[k]) { COMUNI[k] = c; h.push('<option value="' + esc(c) + '">'); }
      });
      dl.innerHTML = h.join(''); box.appendChild(dl);
    })();
    function comuneVero(t) {
      if (!window.GEO_ITALIA) return t;                 // pagine senza elenco: si accetta com'e'
      return COMUNI[String(t || '').toLowerCase().trim()] || '';
    }

    var fCitta = box.querySelector('.av-citta'), fMest = box.querySelector('.av-mest'),
        form = box.querySelector('form'), btn = box.querySelector('button'), err = box.querySelector('.avvisi-err');
    var cittaToccata = false, mestToccato = false;

    // la citta' e il lavoro seguono la ricerca della pagina, finche' il cliente non li cambia lui
    function segui() {
      if (MESTIERE) { if (!cittaToccata && !fCitta.value) fCitta.value = MESTIERE.citta; return; }
      var ci = $('cittaInput');
      if (!cittaToccata && ci && ci.value.trim()) fCitta.value = ci.value.trim();
      if (!mestToccato && filtro) {
        var v = filtro.value;
        if (v === 'tutti' || v === 'tutte') v = '';
        fMest.value = v;
        if (fMest.value !== v) fMest.value = ''; // valore che la tendina non ha
      }
    }
    segui();
    fCitta.addEventListener('input', function () { cittaToccata = true; });
    if (fMest) fMest.addEventListener('change', function () { mestToccato = true; });
    var ci = $('cittaInput');
    if (ci) { ci.addEventListener('change', segui); ci.addEventListener('input', segui); }
    if (filtro) filtro.addEventListener('change', segui);
    // i filtri della pagina cambiano anche da codice (chip, link): si ricontrolla ogni tanto
    if (!MESTIERE) setInterval(segui, 1500);

    window.addEventListener('pageshow', function () { btn.disabled = false; testi(); });
    /* le scritte: diverse per chi e' gia' dentro come cliente */
    function testi() {
      var c = clienteDentro(), lav = MESTIERE && MESTIERE.etichetta ? ': <b style="color:#ffb35c">' + esc(MESTIERE.etichetta) + '</b>' : '';
      box.querySelector('h3').textContent = (c && c.nome ? 'Ciao ' + c.nome + ', non' : 'Non') + ' hai trovato quello che ti interessa?';
      box.querySelector('.avvisi-noimp').hidden = !!c;
      box.querySelector('.avvisi-frase').innerHTML = (!c ? 'Registrati gratis: ti' : MESTIERE ? 'Sei già registrato: ti' : 'Sei già registrato: scegli il lavoro e ti') +
        ' avvisiamo noi quando arriva qualcuno nella tua città' + lav + '.';
      btn.textContent = c ? 'Avvisami' : 'Registrati, è gratis';
    }
    testi();
    function errore(t) { err.textContent = t; err.hidden = !t; }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      errore('');
      var citta = fCitta.value.trim();
      if (citta.length < 2) { errore('Scrivi il tuo comune.'); fCitta.focus(); return; }
      var vero = comuneVero(citta);
      if (!vero) { errore('Scegli il tuo comune dall\'elenco che compare mentre scrivi.'); fCitta.focus(); return; }
      citta = vero; fCitta.value = vero;
      btn.disabled = true; btn.textContent = 'Un attimo…';
      var p = new URLSearchParams({ citta: citta, tipo: MESTIERE ? 'mestiere' : TIPO,
        mestiere: MESTIERE ? MESTIERE.db : fMest.value,
        etichetta: MESTIERE ? MESTIERE.etichetta : (fMest.value ? fMest.options[fMest.selectedIndex].textContent.trim() : ''),
        origine: location.pathname.replace(/^\//, '').replace(/\.html$/, '').slice(0, 60) });
      location.href = '/iscriviti-cliente?' + p.toString();
    });
  }

  /* 16 dic 2026: Emilia della nuvoletta porta qui con «#avvisi» (chi chiede di
     essere avvisato): il riquadro nasce dopo il caricamento, quindi ci si scende da qui */
  function scendi() {
    if (location.hash.indexOf('#avvisi') !== 0) return;
    /* i risultati arrivano DOPO e spingono giu' il riquadro: si riprova per 8 s,
       e ci si ferma appena chi legge scorre o tocca da se' */
    var toccato = false, fine = Date.now() + 8000;
    function stop() { toccato = true; }
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (e) { window.addEventListener(e, stop, { once: true, passive: true }); });
    (function prova() {
      if (toccato) return;
      var b = $('avvisi-box');
      if (b) { var t = b.getBoundingClientRect().top; if (t < 0 || t > innerHeight * 0.5) b.scrollIntoView({ block: 'center' }); }
      if (Date.now() < fine) setTimeout(prova, 400);
    })();
  }
  function parti() { monta(); scendi(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', parti);
  else parti();
})();
