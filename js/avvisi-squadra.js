/* =====================================================================
   23 dicembre 2026 — «SUONA IL TELEFONO»: gli avvisi fra capo e squadra
   (scelta e foto approvate da Alex). Stesso file per l'app dell'operaio
   (gestionale-operatore.html) e per il gestionale del capo.
     avvSquadra.suona(tipo,id) -> dopo un messaggio, un lavoro dato, una
        giornata mandata, approvata o scartata: chiede al server di far suonare l'altro
        (netlify/functions/avviso-squadra.js). Ritorna quanti telefoni.
     avvSquadra.striscia(el)   -> la riga «Avvisami… Accendi/Spegni» sopra la chat
     avvSquadra.esci()         -> chi esce dall'app non riceve piu' i messaggi
   Nell'app dell'operaio, finche' e' spento, la riga sta anche nella prima
   pagina sotto Emilia; quando accende sparisce da li'.
   Il telefono sta in gest_avvisi_sera (colonna squadra), lo stesso
   dell'avviso delle 20:00: accendere o spegnere questo non tocca quello.
   ⛔ Un avviso che non parte non deve MAI fermare il salvataggio: qui non si
      lancia nessun errore.
   ===================================================================== */
(function () {
  "use strict";
  var URL_AV = "/.netlify/functions/avviso-sera", URL_SQ = "/.netlify/functions/avviso-squadra";
  var OPERAIO = /gestionale-operatore/i.test(location.pathname) || !!document.getElementById("view-agenda");
  var stato = null, msgT = "", msgK = "", leggo = null;   /* stato: {puo, negato, riga, acceso} */

  function app() { return !!(window.avvApp && window.avvApp.dentro()); }
  function puo() { return app() || ("serviceWorker" in navigator && "PushManager" in window && "Notification" in window); }
  function b64(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); var b = atob(s + "===".slice((s.length + 3) % 4)); return Uint8Array.from(b, function (c) { return c.charCodeAt(0); }); }
  function studio() { try { return typeof MIO !== "undefined" ? MIO.tipoStudio === "professionista" : (typeof ruoloUtente !== "undefined" && ruoloUtente === "professionista"); } catch (e) { return false; } }

  var css = ".avq{background:#fff;border:1px solid #d5dbe3;border-radius:16px;padding:12px 16px;margin:0 0 12px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;color:#0b1220}"
    + ".avq-ic{width:42px;height:42px;border-radius:12px;background:#FEF3C7;color:#B45309;display:flex;align-items:center;justify-content:center;flex:none}"
    + ".avq.on .avq-ic{background:#e8effa;color:#1a3f7d}"
    + ".avq-t{flex:1;min-width:140px;font-size:17px;font-weight:bold;line-height:1.3}"
    + ".avq-t small{display:block;font-size:15px;font-weight:normal;color:#5b6673}"
    + ".avq-b{border:0;border-radius:12px;padding:12px 18px;font:inherit;font-size:16px;font-weight:bold;cursor:pointer;background:" + (OPERAIO ? "var(--green,#2456a6)" : "#1c7a43") + ";color:#fff;min-height:46px}"
    + ".avq-b.no{background:#fff;color:#5b6673;border:1.5px solid #d5dbe3}.avq-b:disabled{opacity:.6}"
    + ".avq-m{flex-basis:100%;font-size:15px}.avq-m.err{color:#b42318}.avq-m.ok{color:#1c7a43}"
    + "body:not(.oh-casa) #avq-casa{display:none!important}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  var CAMPANA = '<span class="avq-ic"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg></span>';

  /* ---- il server ---- */
  async function gettone() {
    try { var s = await sb.auth.getSession(); return (s && s.data && s.data.session && s.data.session.access_token) || ""; } catch (e) { return ""; }
  }
  async function posta(url, corpo, ms) {
    var tk = await gettone(); if (!tk) throw new Error("Accedi di nuovo.");
    var ab = new AbortController(), t = setTimeout(function () { ab.abort(); }, ms || 12000);
    try {
      var r = await fetch(url, { method: "POST", keepalive: true, signal: ab.signal, headers: { Authorization: "Bearer " + tk, "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
      var b = await r.json().catch(function () { return {}; });
      if (!r.ok) throw new Error(b.error || "Non riesco adesso. Riprova.");
      return b;
    } catch (e) { throw (e && e.name === "AbortError") || e instanceof TypeError ? new Error("Manca la rete. Riprova.") : e; }
    finally { clearTimeout(t); }
  }
  async function iscrizione() {
    if (app()) { var ep = await window.avvApp.endpoint(false); return ep ? { endpoint: ep } : null; }
    try { var r = await navigator.serviceWorker.getRegistration("/"); return r ? await r.pushManager.getSubscription() : null; } catch (e) { return null; }
  }

  async function suona(tipo, id) {
    try { return (await posta(URL_SQ, { tipo: tipo, id: id }, 8000)).mandati || 0; } catch (e) { return 0; }
  }

  async function leggi() {
    if (!puo()) return { puo: false };
    if (app() ? (await window.avvApp.permesso()) === "denied" : Notification.permission === "denied") return { puo: true, negato: true };
    var s = await iscrizione();
    if (!s) return { puo: true };
    var r = await posta(URL_AV, { azione: "stato", endpoint: s.endpoint });
    return { puo: true, riga: !!r.acceso, acceso: !!r.acceso && r.squadra === true };
  }
  /* senza risposta non si mostra niente: meglio nessuna riga che «Accendi» a chi ha gia' acceso */
  function rileggi() {
    if (!leggo) leggo = leggi().then(function (s) { stato = s; }, function () {}).then(function () { leggo = null; disegna(); });
    return leggo;
  }

  async function accendi() {
    var corpo;
    if (app()) {
      var ai = await window.avvApp.iscrizione();
      if (!ai) {
        if ((await window.avvApp.permesso()) === "denied") { stato = { puo: true, negato: true }; return; }
        throw new Error("Non riesco ad accenderli su questo telefono. Riprova.");
      }
      corpo = { apns: ai.apns, fcm: ai.fcm, endpoint: ai.endpoint };
    } else {
      var perm = await Notification.requestPermission();
      if (perm === "denied") { stato = { puo: true, negato: true }; return; }
      if (perm !== "granted") return;
      var reg = await navigator.serviceWorker.register("/sw-gestionale.js", { scope: "/" });
      for (var i = 0; i < 50 && !reg.active; i++) await new Promise(function (ok) { setTimeout(ok, 200); });
      var kb = await (await fetch(URL_AV)).json();
      var sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(kb.chiave) });
      corpo = { sub: sub.toJSON(), endpoint: sub.endpoint };
    }
    /* il telefono c'e' gia' (avviso delle 20:00 o altri): si aggiunge solo questo, il resto non si tocca */
    var s = await posta(URL_AV, { azione: "stato", endpoint: corpo.endpoint });
    if (s.acceso) await posta(URL_AV, { azione: "scegli", endpoint: corpo.endpoint, squadra: true });
    else await posta(URL_AV, Object.assign({ azione: "iscrivi", sera: false, mattina: false, richieste: false, squadra: true, ora: OPERAIO ? "20:00" : "18:30" }, OPERAIO ? { pagina: "operaio" } : {}, corpo));
    stato = { puo: true, riga: true, acceso: true };
  }
  async function spegni() {
    var s = await iscrizione();
    if (s) await posta(URL_AV, { azione: "spegni", endpoint: s.endpoint, solo: "squadra" });
    stato = { puo: true, acceso: false };
  }
  async function esci() {
    try {
      if (!puo() || !navigator.onLine) return;
      await Promise.race([(async function () { var s = await iscrizione(); if (s) await posta(URL_AV, { azione: "spegni", endpoint: s.endpoint, solo: "squadra" }, 3000); })(), new Promise(function (ok) { setTimeout(ok, 3500); })]);
    } catch (e) {}
    stato = null; disegna();
  }

  /* ---- la riga ---- */
  function chi() { return OPERAIO ? (studio() ? "il titolare" : "il capo") : (studio() ? "un collaboratore" : "la squadra"); }
  function dentro(casa) {
    if (!stato || !stato.puo) return "";
    if (casa && (stato.acceso || stato.negato)) return "";
    var m = msgT ? '<div class="avq-m ' + msgK + '">' + msgT + "</div>" : "";
    if (stato.negato) return CAMPANA + '<div class="avq-t">Avvisi bloccati<small>' + (app() ? "Impostazioni del telefono → Notifiche → questa app → Consenti." : "Le notifiche di questo sito sono bloccate nelle impostazioni del browser.") + "</small></div>";
    if (stato.acceso) return CAMPANA + '<div class="avq-t">Avvisi accesi<small>' + (OPERAIO ? "quando " + chi() + " scrive, ti dà " + (studio() ? "una pratica" : "un lavoro") + " o guarda la tua giornata" : "quando " + chi() + " scrive o manda la giornata") + '</small></div><button type="button" class="avq-b no" data-avq="spegni">Spegni</button>' + m;
    return CAMPANA + '<div class="avq-t">Avvisami quando ' + chi() + ' mi scrive</div><button type="button" class="avq-b" data-avq="accendi">Accendi</button>' + m;
  }
  function disegna() {
    document.querySelectorAll(".avq").forEach(function (d) {
      var h = dentro(d.id === "avq-casa");
      if (d._h !== h) { d._h = h; d.innerHTML = h; }
      d.classList.toggle("on", !!(stato && stato.acceso));
      d.style.display = h ? "" : "none";
    });
  }
  function nuova(id) { var d = document.createElement("div"); d.className = "avq"; if (id) d.id = id; d.style.display = "none"; return d; }
  function striscia(prima) {
    if (!prima || !prima.parentNode) return;
    var v = prima.previousElementSibling;
    if (!v || !v.classList.contains("avq")) prima.parentNode.insertBefore(nuova(), prima);
    msgT = ""; disegna(); rileggi();
  }

  document.addEventListener("click", async function (e) {
    var b = e.target.closest && e.target.closest("[data-avq]"); if (!b || b.disabled) return;
    b.disabled = true; msgT = "";
    try { if (b.getAttribute("data-avq") === "accendi") await accendi(); else await spegni(); }
    catch (x) { msgT = (x && x.message) || "Non riesco adesso. Riprova."; msgK = "err"; }
    document.querySelectorAll(".avq").forEach(function (d) { d._h = null; });
    disegna();
  });

  /* ---- la prima pagina dell'operaio: sotto Emilia, quando si sa chi e' ---- */
  function casa() {
    if (document.getElementById("avq-casa")) return true;
    var g = document.getElementById("ope-striscia") || document.getElementById("oh-grid");
    var t = document.querySelector('#op-tabs [data-s="chat"]');
    if (!g || !t || t.classList.contains("hidden") || typeof MIO === "undefined" || !MIO.impresaId || !MIO.operatoreId || MIO.uid === MIO.impresaId) return false;
    g.parentNode.insertBefore(nuova("avq-casa"), g.nextSibling);
    rileggi(); return true;
  }
  if (OPERAIO) {
    var giri = 0, tm = setInterval(function () { if ((document.getElementById("ope-striscia") || giri > 12) && casa() || ++giri > 200) clearInterval(tm); }, 700);
    document.addEventListener("visibilitychange", function () { if (!document.hidden && document.getElementById("avq-casa")) rileggi(); });
  }

  window.avvSquadra = { suona: suona, striscia: striscia, esci: esci, _prova: function (s) { stato = s; msgT = ""; disegna(); } };
})();
