/* =====================================================================
   ✨ 11 dic 2026 — EMILIA SUI SITI STAR (pezzo 5, anteprima approvata da Alex)
   Stesso aspetto di Emilia ovunque: lilla e prugna (#b57edc→#6d2e8f, chiaro
   #f6effb), stellina, nome scritto a mano (Dancing Script = «Emilia Script»).
   Aiuta il CLIENTE a scrivere la richiesta; «Metti nel modulo» riempie il
   modulo «Chiedi un preventivo» (#m-lavoro, #m-citta, #m-fretta, #m-desc).
   ⛔ Non invia niente da sola: la richiesta la manda il cliente col modulo.
   ⛔ MAI prezzi e tetti di messaggi: li fa netlify/functions/emilia-star.mjs.
   12 dic 2026: manda anche il reparto della pagina (window.__sitoReparto, lo mette
   sito.html): Emilia puo' ripetere SOLO il «da …» scritto dall'impresa per quel reparto.
   La chiama sito.html (avvia → window.emiliaStar) solo per siti accesi e per
   il sito di esempio; nell'anteprima del pannello (bozza) non c'e'.
   La chiacchierata resta finché la scheda è aperta (sessionStorage), così
   passando da una pagina all'altra del sito non si perde.
   13 dic 2026: anche sulla SCHEDA PUBBLICA (profilo-impresa.html), voluto da Alex.
   Terzo argomento «opz»: campi = id del modulo della scheda, prima() = apre il
   modulo prima di riempirlo, telefono = px dal fondo sul telefono (sopra la
   barra Chiama/WhatsApp/Preventivo). Senza opz tutto resta come su TrovaImpresa Studio Web.
   15 dic 2026: usa il NUCLEO js/emilia.js (aspetto, bolle, memoria, voce):
   qui resta solo quello che e' dello Studio Web. Se il nucleo non c'e' ancora lo
   carica e poi parte.
   ===================================================================== */
(function () {
  if (window.emiliaStar) return;
  var E = null, G = '', STAR = '';
  function css() {
    return '#em-bolla{position:fixed;right:24px;bottom:24px;z-index:950;width:72px;height:72px;border-radius:50%;border:none;cursor:pointer;background:' + STAR + ' center/56% no-repeat,' + G + ';box-shadow:0 6px 20px rgba(109,46,143,.4);transition:transform .15s}' +
    '#em-bolla:hover{transform:scale(1.06)}' +
    '#em-bolla.nascosta{opacity:0;pointer-events:none;transform:translateY(16px)}' +
    "#em-nome{position:fixed;right:108px;bottom:38px;z-index:950;background:#fff;color:#6d2e8f;border:none;border-radius:24px;padding:8px 20px;font:700 28px 'Emilia Script',cursive;box-shadow:0 4px 14px rgba(0,0,0,.15);cursor:pointer}" +
    '#em-nome small{font:700 16px Inter,system-ui,sans-serif;color:#3f4652;margin-left:8px}' +
    '#em-box{position:fixed;right:24px;bottom:24px;z-index:960;width:440px;height:min(680px,calc(100vh - 48px));background:#fff;border-radius:20px;box-shadow:0 18px 50px rgba(0,0,0,.25);display:none;flex-direction:column;overflow:hidden;font-family:Inter,system-ui,sans-serif;color:#1a1a1a}' +
    'body.em-aperta #em-box{display:flex}body.em-aperta #em-bolla,body.em-aperta #em-nome{display:none}' +
    '#em-head{background:' + G + ';color:#fff;padding:18px 20px;display:flex;align-items:center;gap:14px}' +
    "#em-tit{font:700 38px/1.05 'Emilia Script',cursive}" +
    '#em-sotto{font-size:15px;opacity:.95}' +
    '#em-x{margin-left:auto;background:rgba(255,255,255,.2);border:none;color:#fff;width:42px;height:42px;border-radius:50%;font-size:22px;cursor:pointer;flex:0 0 auto}' +
    '#em-msgs{flex:1;overflow:auto;padding:18px 18px 8px;background:#fbf8fd;display:flex;flex-direction:column;gap:12px}' +
    '.em-pronta{margin-left:44px;background:#fff;border:2px solid #b57edc;border-radius:16px;padding:14px 16px;font-size:16px;line-height:1.5;white-space:pre-wrap}' +
    '.em-pronta b{color:#6d2e8f}' +
    '#em-scrivi{display:flex;gap:10px;padding:12px 14px;border-top:1px solid #eee;background:#fff;margin:0}' +
    '#em-scrivi input{flex:1;min-width:0;font:inherit;font-size:17px;padding:13px 14px;border:1.5px solid #d9c6e8;border-radius:12px;color:#1a1a1a;background:#fff}' +
    '#em-scrivi button{background:#6d2e8f;color:#fff;border:none;border-radius:12px;padding:0 18px;font:800 17px Inter,system-ui,sans-serif;cursor:pointer}' +
    '#em-scrivi button:disabled{opacity:.6;cursor:wait}' +
    '@media(max-width:640px){#em-bolla{right:16px;bottom:16px;width:62px;height:62px}body.con-wa #em-bolla{bottom:92px}#em-nome{display:none}' +
    '#em-box{inset:0;width:auto;height:auto;border-radius:0}#em-tit{font-size:34px}.em-pronta{margin-left:0}}';
  }

  /* il nucleo: se manca si carica, poi si parte (chi chiama non deve aspettare) */
  function colNucleo(fn) {
    if (window.emilia) return fn();
    var s = document.querySelector('script[data-emilia-nucleo]');
    if (!s) {
      s = document.createElement('script'); s.src = '/js/emilia.js'; s.setAttribute('data-emilia-nucleo', '1');
      (document.head || document.documentElement).appendChild(s);
    }
    s.addEventListener('load', function () { if (window.emilia) fn(); });
  }

  window.emiliaStar = function (sito, D, opz) { colNucleo(function () { parti(sito, D, opz); }); };

  function parti(sito, D, opz) {
    if (!sito || document.getElementById('em-bolla')) return;
    E = window.emilia; E.stile(); G = E.G; STAR = E.STELLA;
    var esc = E.esc;
    opz = opz || {};
    var C = Object.assign({ lavoro: 'm-lavoro', citta: 'm-citta', fretta: 'm-fretta', desc: 'm-desc', nome: 'm-nome' }, opz.campi || {});
    var nomeImp = (D && D.impresa && D.impresa.nome) || 'l\'impresa';
    var CHIAVE = 'emilia-star:' + sito;
    var mem = E.memoria(CHIAVE, 30);
    var chat = mem.leggi();
    var salva = function () { mem.salva(chat); };

    var st = document.createElement('style'); st.textContent = css() +
      (opz.telefono ? '@media(max-width:640px){#em-bolla{bottom:' + (+opz.telefono) + 'px}}' : ''); document.head.appendChild(st);
    var bolla = document.createElement('button'); bolla.id = 'em-bolla'; bolla.type = 'button'; bolla.setAttribute('aria-label', 'Apri Emilia, ti aiuta a chiedere il preventivo');
    var nome = document.createElement('button'); nome.id = 'em-nome'; nome.type = 'button'; nome.innerHTML = 'Emilia<small>ti aiuto a chiedere il preventivo</small>';
    var box = document.createElement('div'); box.id = 'em-box'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Emilia');
    box.innerHTML = '<div id="em-head"><div id="em-faccia" class="emn-faccia"></div><div><div id="em-tit">Emilia</div><div id="em-sotto">Ti aiuto a scrivere la richiesta</div></div><button id="em-x" type="button" aria-label="Chiudi">✕</button></div>' +
      '<div id="em-msgs"></div><form id="em-scrivi"><input id="em-in" placeholder="Scrivi qui…" autocomplete="off" maxlength="1500"><button id="em-invia" type="submit">Invia</button></form>';
    document.body.appendChild(nome); document.body.appendChild(bolla); document.body.appendChild(box);
    var msgs = box.querySelector('#em-msgs'), inp = box.querySelector('#em-in'), bt = box.querySelector('#em-invia');

    function disegna() {
      var rep = window.__sitoReparto || '';   /* 12 dic 2026: nella pagina di un reparto Emilia lo sa */
      var h = '<div class="em-m lei emn-lei">Ciao! Sono Emilia. Raccontami il lavoro con parole tue: ti aiuto a scrivere la richiesta' + (rep ? ' per «' + esc(rep) + '»' : '') + ' per ' + esc(nomeImp) + '.</div>';
      chat.forEach(function (m, i) {
        if (m.ruolo === 'io') h += '<div class="em-m io emn-io">' + esc(m.testo) + '</div>';
        else if (m.ruolo === 'err') h += '<div class="em-m lei err emn-lei emn-err">' + esc(m.testo) + '</div>';
        else {
          h += '<div class="em-m lei emn-lei">' + esc(E.leggi(m.testo).testo) + '</div>';
          if (m.pronta) h += '<div class="em-pronta"><b>Lavoro:</b> ' + esc(m.pronta.lavoro) +
            (m.pronta.citta ? '<br><b>Dove:</b> ' + esc(m.pronta.citta) : '') +
            '<br><b>Fretta:</b> ' + esc(m.pronta.fretta) +
            '<br><b>Il lavoro:</b> ' + esc(m.pronta.descrizione) +
            '<button type="button" class="emn-btn" data-metti="' + i + '">Metti nel modulo</button></div>';
        }
      });
      if (bt.disabled) h += '<div class="em-m lei pensa emn-lei emn-pensa">Sto scrivendo…</div>';
      msgs.innerHTML = h;
      msgs.scrollTop = msgs.scrollHeight;
    }
    function apri() { document.body.classList.add('em-aperta'); disegna(); if (window.innerWidth > 640) inp.focus(); }
    function chiudi() { document.body.classList.remove('em-aperta'); }
    bolla.onclick = apri; nome.onclick = apri;
    box.querySelector('#em-x').onclick = chiudi;
    /* sul telefono la stellina si toglie quando a schermo c'e' il modulo o ci sono i
       pulsanti in alto (Preventivo/WhatsApp/Chiama), come WhatsApp fisso: se no ci finisce
       sopra e li copre (12 dic 2026) */
    var guarda = [document.getElementById('modulo'), document.querySelector('.eroe .bottoni, .bottoni')].filter(Boolean), vis0 = [];
    if (guarda.length && 'IntersectionObserver' in window) {
      var io0 = new IntersectionObserver(function (v) {
        v.forEach(function (e) { vis0[guarda.indexOf(e.target)] = e.isIntersecting; });
        bolla.classList.toggle('nascosta', window.innerWidth <= 640 && vis0.some(Boolean));
      }, { threshold: 0.05 });
      guarda.forEach(function (x) { io0.observe(x); });
    }

    function metti(p) {
      if (typeof opz.prima === 'function') { try { opz.prima(); } catch (_) {} }
      var sel = document.getElementById(C.lavoro);
      if (sel) {
        var c = Array.prototype.find.call(sel.options, function (o) { return o.text === p.lavoro; });
        sel.value = c ? c.value : 'Altro';
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      }
      var put = function (id, v) { var el = document.getElementById(id); if (el && v) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); } };
      put(C.citta, p.citta);
      var fr = document.getElementById(C.fretta); if (fr && p.fretta) fr.value = p.fretta;
      put(C.desc, p.descrizione);
      chiudi();
      var mod = opz.prima ? null : (document.getElementById('preventivo') || document.getElementById('modulo'));
      if (mod) mod.scrollIntoView({ behavior: 'smooth', block: 'start' });
      var n = document.getElementById(C.nome);
      if (n && !n.value) setTimeout(function () { n.focus({ preventScroll: true }); }, 600);
    }
    msgs.addEventListener('click', function (e) {
      var b = e.target.closest('[data-metti]'); if (!b) return;
      var m = chat[+b.getAttribute('data-metti')]; if (m && m.pronta) metti(m.pronta);
    });

    box.querySelector('#em-scrivi').addEventListener('submit', async function (e) {
      e.preventDefault(); e.stopPropagation();
      var t = inp.value.trim(); if (!t || bt.disabled) return;
      chat.push({ ruolo: 'io', testo: t }); inp.value = ''; bt.disabled = true; salva(); disegna();
      try {
        var r = await fetch('/.netlify/functions/emilia-star', { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sito: sito, reparto: window.__sitoReparto || '', messaggi: chat.filter(function (m) { return m.ruolo !== 'err'; }).map(function (m) { return { ruolo: m.ruolo, testo: m.testo }; }) }) });
        var d = await r.json().catch(function () { return {}; });
        if (r.ok && d.ok) chat.push({ ruolo: 'lei', testo: d.testo, pronta: d.pronta || null });
        else chat.push({ ruolo: 'err', testo: d.error || 'Emilia non ha risposto. Riprova tra un attimo, oppure usa il modulo.' });
      } catch (_) {
        chat.push({ ruolo: 'err', testo: 'Non c\'è connessione. Riprova tra un attimo.' });
      }
      bt.disabled = false; salva(); disegna();
    }, true);
  }
})();
/* 15 dic 2026: la voce (js/emilia-voce.js) ora la carica il nucleo js/emilia.js */
