/* =====================================================================
   13 dicembre 2026 — APP OPERAIO «GIORNATE DI CANTIERE»: L'AVVISO DELLA SERA
   Chiesto da Alex: «verso le 8 di sera, se non ho salvato la giornata,
   mi arriva un avviso».
   Il motore c'era gia' (gestionale del capo): netlify/functions/avviso-sera.js
   (accendi/spegni) + avviso-sera-giro.js (ogni 15 minuti guarda chi non ha
   segnato la giornata e suona). Qui solo la scheda nell'app dell'operaio,
   sotto «Segna la giornata»:
     · spento  -> una riga + «Accendi»
     · acceso  -> «Avviso alle [20:00]» + «Spegni»
   Dentro le app iPhone/Android gli avvisi li porta Apple/Google
   (window.avvApp, js/gest-avvisi-telefono.js); nel browser il web push
   (sw-gestionale.js). L'iscrizione porta pagina:'operaio', cosi' il tocco
   sull'avviso apre questa pagina e non il gestionale del capo.
   ===================================================================== */
(function () {
  var URL_AV = '/.netlify/functions/avviso-sera';
  var ORA_BASE = '20:00';
  var stato = null;   /* {puo, negato, acceso, ora} */
  var msgT = '', msgK = '';

  function app() { return !!(window.avvApp && window.avvApp.dentro()); }
  function puo() { return app() || ('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window); }
  function iphone() { return /iphone|ipad|ipod/i.test(navigator.userAgent); }
  function b64(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); var b = atob(s + '==='.slice((s.length + 3) % 4)); return Uint8Array.from(b, function (c) { return c.charCodeAt(0); }); }

  var css = ''
    + '.oas{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px 16px;margin:0 0 12px;box-shadow:0 1px 6px rgba(0,0,0,.05);display:flex;align-items:center;gap:12px;flex-wrap:wrap}'
    + '.oas-ic{width:42px;height:42px;border-radius:12px;background:#FEF3C7;color:#B45309;display:flex;align-items:center;justify-content:center;flex:none}'
    + '.oas.on .oas-ic{background:var(--green-l);color:var(--green-d)}'
    + '.oas-t{flex:1;min-width:170px;font-size:17px;font-weight:bold;line-height:1.3}'
    + '.oas-t small{display:block;font-size:15px;font-weight:normal;color:var(--muted)}'
    + '.oas select{font:inherit;font-size:17px;font-weight:bold;padding:6px 8px;border:1.5px solid var(--line);border-radius:10px;background:#fff;color:var(--text)}'
    + '.oas-b{border:0;border-radius:12px;padding:12px 18px;font-size:16px;font-weight:bold;cursor:pointer;background:var(--green);color:#fff;min-height:46px}'
    + '.oas-b.no{background:#fff;color:var(--muted);border:1.5px solid var(--line)}'
    + '.oas-m{flex-basis:100%;font-size:15px}.oas-m.err{color:#DC2626}.oas-m.ok{color:#16A34A}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var CAMPANA = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>';

  function ore() {
    var v = ['18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00', '21:30'], o = (stato && stato.ora) || ORA_BASE;
    if (v.indexOf(o) < 0) v.push(o);
    return v.sort().map(function (x) { return '<option' + (x === o ? ' selected' : '') + '>' + x + '</option>'; }).join('');
  }

  function scheda() {
    var c = document.getElementById('op-avviso-sera');
    if (c) return c;
    /* 22 dic 2026 (Alex) — sta dentro «Segna la giornata», non piu' sulla prima pagina */
    var dove = document.getElementById('rv-sotto');
    if (!dove) return null;
    c = document.createElement('div');
    c.id = 'op-avviso-sera'; c.className = 'oas hidden';
    dove.appendChild(c);
    return c;
  }

  function disegna() {
    var c = scheda(); if (!c) return;
    /* si vede solo a chi puo' segnare la giornata (stesso pulsante «Segna la giornata») */
    var bottone = document.getElementById('btn-rapido');
    var vede = bottone && !bottone.classList.contains('hidden') && stato && stato.puo;
    c.classList.toggle('hidden', !vede);
    if (!vede) return;
    var m = msgT ? '<div class="oas-m ' + msgK + '">' + msgT + '</div>' : '';
    if (stato.negato) {
      c.className = 'oas';
      c.innerHTML = '<span class="oas-ic">' + CAMPANA + '</span><div class="oas-t">Avviso della sera bloccato<small>'
        + (app() ? 'Impostazioni del telefono → Notifiche → Giornate → Consenti.' : 'Le notifiche per questo sito sono bloccate nelle impostazioni del telefono.')
        + '</small></div>' + m;
      return;
    }
    if (stato.acceso) {
      c.className = 'oas on';
      c.innerHTML = '<span class="oas-ic">' + CAMPANA + '</span><div class="oas-t">Avviso alle <select id="oas-ora" aria-label="Ora dell\'avviso">' + ore() + '</select>'
        + '<small>se non hai segnato la giornata</small></div><button type="button" class="oas-b no" data-oas="spegni">Spegni</button>' + m;
      return;
    }
    c.className = 'oas';
    c.innerHTML = '<span class="oas-ic">' + CAMPANA + '</span><div class="oas-t">Avvisami alle 20:00<small>se non ho segnato la giornata</small></div>'
      + '<button type="button" class="oas-b" data-oas="accendi">Accendi</button>' + m;
  }

  async function gettone() {
    try { var s = await sb.auth.getSession(); return s && s.data && s.data.session ? s.data.session.access_token : ''; } catch (e) { return ''; }
  }
  async function iscrizione() {
    if (app()) { var ep = await window.avvApp.endpoint(false); return ep ? { endpoint: ep } : null; }
    try { var r = await navigator.serviceWorker.getRegistration('/'); return r ? await r.pushManager.getSubscription() : null; } catch (e) { return null; }
  }
  async function chiama(corpo) {
    var tk = await gettone(); if (!tk) throw new Error('Accedi di nuovo.');
    var r = await fetch(URL_AV, { method: 'POST', headers: { Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
    var b = await r.json().catch(function () { return {}; });
    if (!r.ok) throw new Error(b.error || 'Non riesco adesso. Riprova.');
    return b;
  }

  async function leggi() {
    if (!puo()) return { puo: false };
    if (app() ? (await window.avvApp.permesso()) === 'denied' : Notification.permission === 'denied') return { puo: true, negato: true };
    var s = await iscrizione();
    if (!s) return { puo: true, acceso: false };
    try {
      var r = await chiama({ azione: 'stato', endpoint: s.endpoint });
      return { puo: true, acceso: !!r.acceso && r.sera !== false, ora: r.ora || ORA_BASE };
    } catch (e) { return { puo: true, acceso: false }; }
  }

  async function accendi() {
    msgT = ''; var ora = ORA_BASE;
    if (app()) {
      var ai = await window.avvApp.iscrizione();
      if (!ai) {
        if ((await window.avvApp.permesso()) === 'denied') { stato = { puo: true, negato: true }; disegna(); return; }
        throw new Error('Non riesco ad accendere l\'avviso su questo telefono. Riprova.');
      }
      var ra = await chiama({ azione: 'iscrivi', apns: ai.apns, fcm: ai.fcm, endpoint: ai.endpoint, ora: ora, sera: true, pagina: 'operaio' });
      stato = { puo: true, acceso: true, ora: ra.ora || ora };
    } else {
      if (iphone() && !window.navigator.standalone) throw new Error('Su iPhone l\'avviso funziona dall\'app «Giornate di cantiere».');
      var perm = await Notification.requestPermission();
      if (perm !== 'granted') { stato = { puo: true, negato: true }; disegna(); return; }
      var reg = await navigator.serviceWorker.register('/sw-gestionale.js', { scope: '/' });
      for (var i = 0; i < 50 && !reg.active; i++) await new Promise(function (ok) { setTimeout(ok, 200); });   /* 23 dic 2026: non «ready», nell'app operaio c'e' anche sw-operaio.js */
      var kr = await fetch(URL_AV); var kb = await kr.json();
      var sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(kb.chiave) });
      var r = await chiama({ azione: 'iscrivi', sub: sub.toJSON(), ora: ora, sera: true, pagina: 'operaio' });
      stato = { puo: true, acceso: true, ora: r.ora || ora };
    }
    msgT = 'Acceso. Se alle ' + stato.ora + ' la giornata non c\'è, il telefono ti avvisa.'; msgK = 'ok';
    disegna();
  }

  async function spegni() {
    var s = await iscrizione();
    if (s) await chiama({ azione: 'spegni', endpoint: s.endpoint, solo: 'sera' });
    stato = { puo: true, acceso: false }; msgT = 'Spento.'; msgK = 'ok'; disegna();
  }

  document.addEventListener('click', async function (e) {
    var b = e.target.closest('[data-oas]'); if (!b) return;
    b.disabled = true;
    try { if (b.dataset.oas === 'accendi') await accendi(); else await spegni(); }
    catch (x) { msgT = x.message || 'Non riesco adesso. Riprova.'; msgK = 'err'; disegna(); }
  });
  document.addEventListener('change', async function (e) {
    if (!e.target || e.target.id !== 'oas-ora') return;
    var o = e.target.value;
    try { await chiama({ azione: 'ora', ora: o }); stato.ora = o; msgT = 'Ora cambiata: ' + o + '.'; msgK = 'ok'; }
    catch (x) { msgT = x.message; msgK = 'err'; }
    disegna();
  });

  /* il pulsante «Segna la giornata» compare dopo l'accesso: si aspetta lui */
  async function parti() {
    var bt = document.getElementById('btn-rapido');
    if (!bt || bt.classList.contains('hidden') || typeof sb === 'undefined' || !sb) { setTimeout(parti, 800); return; }
    stato = await leggi(); disegna();
  }
  window.opAvvisoSeraProva = function (s) { stato = s; msgT = ''; disegna(); };  /* solo per le anteprime */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', parti); else parti();
})();
