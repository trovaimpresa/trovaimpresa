/* 24 dic 2026 — I TRE TASTI SULLA RICHIESTA DEL CLIENTE (foto approvata da Alessio)
   «Rispondi a Mario» · «Ci ho parlato» · «Non posso», uguali nei pannelli
   impresa, artigiano (richieste-stato.js) e professionisti (avviso-incarichi.js).
   Qui c'e' SOLO il disegno e la chiamata a netlify/functions/richiesta-esito.js;
   lo stato lo decide chi chiama. Il gestionale usa la stessa function
   (dsEsito in js/gest-richieste-chat.js).

   richiestaEsito.disegna(card, o) con o:
     tab ('preventivi' | 'incarichi_richieste'), id, nome, stato, quando (arrivo),
     esitoIl, avvisato, dalSito (arrivata dal sito dell'impresa: niente altre imprese),
     contatto ('telefono' | 'whatsapp' | 'email', come vuole essere contattato),
     recapiti() -> { telefono, email } (solo quando si tocca il tasto),
     app, preferita, studio, dopoApp(app): l'appuntamento (js/appuntamento.js),
     rispondi(), emilia() (facoltativa), chiudi(), riapri(), dopo(esito, risposta) */
(function () {
  if (window.richiestaEsito) return;
  var css = [
    '.re-box{container-type:inline-size}',
    '@container (max-width:640px){.re-tre button{font-size:17px !important;padding:8px 6px !important;gap:6px !important}.re-tre button svg{width:20px;height:20px}}',
    '@container (min-width:440px) and (max-width:640px){.re-box .re-tre{grid-template-columns:1.2fr 1.12fr .9fr;gap:8px}.re-box .re-chiedi .re-tre{grid-template-columns:1fr 1fr}}',
    '.re-tre{display:grid;grid-template-columns:1.35fr 1fr 1fr;gap:12px;margin-top:16px}',
    '.re-tre button{min-height:60px;border-radius:12px;font:800 20px/1.2 "DM Sans",system-ui,sans-serif;cursor:pointer;padding:10px 14px;display:flex;align-items:center;justify-content:center;gap:10px}',
    '.re-tre button:disabled{opacity:.55;cursor:default}',
    '.re-box svg{width:24px;height:24px;flex:none;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}',
    '.re-tre .a{background:#ff8800;color:#fff;border:2px solid #ff8800}',
    '.re-tre .b{background:#0a2a4d;color:#fff;border:2px solid #0a2a4d}',
    '.re-tre .c{background:#fff;color:#0a2a4d;border:2px solid #0a2a4d}',
    '.re-sotto{display:flex;flex-wrap:wrap;gap:6px 24px;align-items:center;margin-top:14px;font-size:16px;color:#3b4a5c}',
    '.re-sotto b{color:#9a3412}',
    '.re-link{background:none;border:0;color:#0a2a4d;font:700 16px system-ui,sans-serif;padding:8px 0;text-decoration:underline;cursor:pointer}',
    '.re-link.viola{color:#6b2c91}',
    '.re-come{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;margin-top:14px;padding:12px 16px;border-radius:12px;background:#e8f1ff;color:#0a2a4d;font-size:19px;line-height:1.35}',
    '.re-come span{flex:1 1 220px}',
    '.re-come button{min-height:52px;border:0;border-radius:12px;padding:8px 20px;background:#0a2a4d;color:#fff;font:800 18px/1.2 "DM Sans",system-ui,sans-serif;cursor:pointer}',
    '.re-come button.wa{background:#167c3f}',
    '.re-riga{display:flex;align-items:center;gap:10px;margin-top:14px;background:#eef2f7;color:#0a2a4d;border-radius:12px;padding:12px 16px;font-weight:700;font-size:18px;line-height:1.35}',
    '.re-riga.ok{background:#eaf6ee;color:#14532d}',
    '.re-riga .re-link{margin-left:auto;color:inherit;white-space:nowrap}',
    '.re-chiedi{margin-top:16px;background:#f3f6fa;border-radius:12px;padding:16px;font-size:18px;line-height:1.45;color:#0a2a4d}',
    '.re-chiedi .re-tre{grid-template-columns:1fr 1fr;margin-top:12px}',
    'body #lista-preventivi .prev-card .prev-nome{font-size:24px !important;font-weight:700}',
    'body #lista-preventivi .prev-card .prev-info,body #lista-preventivi .prev-card .prev-info span{font-size:18px !important}',
    'body #lista-preventivi .prev-card .prev-desc{font-size:19px !important;line-height:1.5}',
    'body.theme-dark .re-sotto,body.theme-dark .re-sotto .re-link{color:#e5e5e5}',
    'body.theme-dark .re-sotto b{color:#ffb37a}',
    '@media(max-width:700px){.re-tre{grid-template-columns:1fr 1fr}.re-tre .a{grid-column:1/-1}.re-tre button{font-size:17px;padding:8px 6px;gap:6px;min-height:58px}.re-tre svg{width:20px;height:20px}.re-chiedi .re-tre .a{grid-column:auto}}'
  ].join('');
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var IC = {
    r: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>',
    s: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    n: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'
  };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function giorno(d) { try { return new Date(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' }); } catch (e) { return ''; } }
  /* «Arrivata oggi · ti restano 2 giorni per rispondere» */
  function arrivo(q) {
    if (!q) return '';
    var ore = (Date.now() - new Date(q).getTime()) / 36e5;
    var oggi = new Date(q).toDateString() === new Date().toDateString();
    return '<span>Arrivata ' + (oggi ? 'oggi' : 'il ' + giorno(q))
      + (ore < 24 ? ' · <b>ti restano 2 giorni per rispondere</b>' : ore < 48 ? ' · <b>ti resta 1 giorno per rispondere</b>' : '') + '</span>';
  }

  /* la chiamata: { ok, errore, esito, avvisato } */
  async function salva(client, tab, id, esito) {
    try {
      var s = await client.auth.getSession();
      var tk = s && s.data && s.data.session && s.data.session.access_token;
      if (!tk) return { ok: false, errore: 'Rientra nel pannello e riprova.' };
      var r = await fetch('/.netlify/functions/richiesta-esito', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + tk },
        body: JSON.stringify({ tab: tab, id: String(id), esito: esito })
      });
      var j = await r.json().catch(function () { return {}; });
      if (!r.ok || !j.ok) return { ok: false, errore: j.error || 'Non sono riuscito a salvare. Riprova.' };
      return j;
    } catch (e) { return { ok: false, errore: 'Non sono riuscito a salvare. Controlla la rete e riprova.' }; }
  }

  /* COME VUOLE ESSERE CONTATTATO (24 dic 2026, lo sceglie il cliente nel modulo) */
  var COME = { telefono: 'Telefono', whatsapp: 'WhatsApp', email: 'Email' };
  /* stessa regola di dsTelWa (gestionale): un fisso non ha WhatsApp, un 3… prende il 39 */
  function numeroWa(t) {
    var raw = String(t || '').trim(), d = raw.replace(/\D/g, '');
    if (/^(\+|00)/.test(raw)) d = d.replace(/^00/, '');
    else if (!/^393\d{8,9}$/.test(d) && /^3/.test(d)) d = '39' + d;
    return (!d || /^(39)?0/.test(d)) ? '' : d;
  }
  function come(card, o) {
    var v = card.querySelector('.re-come'); if (v) v.remove();
    if (!COME[o.contatto] || o.stato === 'chiusa' || o.stato === 'non_posso') return;
    var r = document.createElement('div'); r.className = 're-come';
    r.innerHTML = '<span>Contatto preferito: <b>' + COME[o.contatto] + '</b></span>'
      + (o.contatto === 'email' || !o.recapiti ? '' : (o.contatto === 'whatsapp' ? '<button type="button" class="wa">Apri WhatsApp</button>' : '')
        + '<button type="button">Chiama</button>');   /* chi sceglie WhatsApp si puo' anche chiamare */
    r.addEventListener('click', function (e) { e.stopPropagation(); });
    r.querySelectorAll('button').forEach(function (b) { b.addEventListener('click', async function () {
      /* la finestra si apre subito, se no il browser la blocca; il numero arriva dopo */
      var inWa = b.className === 'wa', w = inWa ? window.open('', '_blank') : null, tel = '';
      b.disabled = true;
      try { tel = String(((await o.recapiti()) || {}).telefono || '').trim(); } catch (e) {}
      b.disabled = false;
      var wa = numeroWa(tel), url = inWa && wa ? 'https://wa.me/' + wa : '';
      if (!tel) { if (w) w.close(); alert('Non riesco a leggere il numero. Riprova.'); return; }
      r.querySelector('span').innerHTML = 'Contatto preferito: <b>' + COME[o.contatto] + '</b> · <b>' + esc(tel) + '</b>';
      if (url) { if (w) w.location.href = url; else location.href = url; }
      else { if (w) w.close(); location.href = 'tel:' + tel.replace(/[^\d+]/g, ''); }
    }); });
    var box = card.querySelector('.re-box'); card.insertBefore(r, box);
  }

  /* 26 dic 2026 — l'appuntamento: sotto i tre tasti se la richiesta e' da fare, sopra «Hai risposto» se c'e' gia' */
  function appunt(card, box, o) {
    if (!window.TiAppuntamento) return;
    var q = document.createElement('div'); q.className = 're-app';
    var tre = box.querySelector('.re-tre');
    if (tre) tre.insertAdjacentElement('afterend', q); else if (window.TiAppuntamento.vivo(o.app)) box.insertBefore(q, box.firstChild); else { var r = box.querySelector('.re-riga'); r.insertAdjacentElement('afterend', q); }
    window.TiAppuntamento.disegna(q, { client: o.client, tab: o.tab, id: o.id, nome: o.nome, app: o.app, preferita: o.preferita, studio: o.studio,
      fermo: o.stato === 'chiusa' || o.stato === 'non_posso', dopo: function (a) { o.app = a; if (o.dopoApp) o.dopoApp(a); } });
  }

  function disegna(card, o) { stato(card, o); appunt(card, card.querySelector('.re-box'), o); }
  function stato(card, o) {
    var box = card.querySelector('.re-box');
    if (!box) { box = document.createElement('div'); box.className = 're-box'; card.appendChild(box); box.addEventListener('click', function (e) { e.stopPropagation(); }); }
    come(card, o);
    var chi = esc(o.nome || 'il cliente');
    function su(cls, fn) { var b = box.querySelector(cls); if (b) b.addEventListener('click', fn); }
    async function manda(esito) {
      box.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
      var j = await salva(o.client, o.tab, o.id, esito);
      if (!j.ok) { alert(j.errore); disegna(card, o); return; }
      o.dopo(j.esito || null, j);
    }
    if (o.stato === 'nuova' || o.stato === 'vista') {
      box.innerHTML = '<div class="re-tre"><button type="button" class="a re-r">' + IC.r + 'Rispondi a ' + chi + '</button>'
        + '<button type="button" class="b re-p">' + IC.s + 'Ci ho parlato</button><button type="button" class="c re-n">' + IC.n + 'Non posso</button></div>'
        + '<div class="re-sotto">' + arrivo(o.quando)
        + (o.emilia ? '<button type="button" class="re-link viola re-e">Scrivila con Emilia</button>' : '')
        + '<button type="button" class="re-link re-c">Segna chiusa</button></div>';
      su('.re-r', o.rispondi); su('.re-e', o.emilia); su('.re-c', o.chiudi);
      su('.re-p', function () { manda('parlato'); });
      su('.re-n', function () {
        box.innerHTML = '<div class="re-chiedi">Avvisiamo <b>' + chi + '</b> che non puoi seguire il lavoro'
          + (o.dalSito ? '' : ' e proponiamo altri nomi della zona') + '. Va bene?'
          + '<div class="re-tre"><button type="button" class="b re-si">Sì, non posso</button><button type="button" class="c re-no">Torna indietro</button></div></div>';
        su('.re-si', function () { manda('non_posso'); });
        su('.re-no', function () { disegna(card, o); });
      });
      return;
    }
    if (o.stato === 'parlato' || o.stato === 'non_posso') {
      box.innerHTML = o.stato === 'parlato'
        ? '<div class="re-riga ok">' + IC.s + '<span>Ci hai parlato' + (o.esitoIl ? ' il ' + giorno(o.esitoIl) : '') + '</span><button type="button" class="re-link re-v">Cambia</button></div>'
        : '<div class="re-riga"><span>Hai detto che non puoi.' + (o.avvisato ? ' Abbiamo avvisato ' + chi + '.' : '') + '</span><button type="button" class="re-link re-v">Cambia</button></div>';
      su('.re-v', function () { manda('riapri'); });
      return;
    }
    if (o.stato === 'chiusa') {
      box.innerHTML = '<div class="re-riga"><span>Chiusa</span><button type="button" class="re-link re-v">Riapri</button></div>';
      su('.re-v', o.riapri); return;
    }
    /* risposto · preventivo fatto */
    box.innerHTML = '<div class="re-riga ok">' + IC.s + '<span>' + (o.stato === 'preventivo' ? 'Preventivo fatto' : 'Hai risposto') + '</span>'
      + '<button type="button" class="re-link re-a">Apri</button></div>'
      + '<div class="re-sotto">' + (o.quando ? '<span>Arrivata il ' + giorno(o.quando) + '</span>' : '') + '<button type="button" class="re-link re-c">Segna chiusa</button></div>';
    su('.re-a', o.apri || o.rispondi); su('.re-c', o.chiudi);
  }

  window.richiestaEsito = { disegna: disegna, salva: salva, come: COME };
})();
