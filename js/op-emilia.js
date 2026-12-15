/* =====================================================================
   op-emilia.js — EMILIA nell'app «Giornate di cantiere» (operaio)
   11 dic 2026 — pezzo 6 di Emilia (gli altri: gestionale, pannello admin,
   3 pannelli, sito, Star). Stesso aspetto ovunque: lilla e prugna
   (#b57edc→#6d2e8f, chiaro #f6effb), stellina, nome scritto a mano
   «Emilia Script» (Dancing Script, /fonts/dancing-script-latin-700-normal.woff2).

   · una striscia lilla «Emilia» sotto i riquadri della casa (scelta B di
     Alex) → apre la sezione «emilia» di js/op-casa.js (window.opCasaApri)
   · la chat parla con netlify/functions/emilia-operaio.mjs (Haiku 5.5,
     tetto al giorno per operaio, l'operaio lo riconosce dall'accesso)
   · il segnalino [assistenza] diventa «Sì, mandalo all'assistenza»:
     riga in `supporto_messaggi` («Da Emilia — …», il trigger la mette
     nella Casella di Emilia del pannello admin) + `supporto-avviso`
   · le risposte dell'assistenza (da_admin) compaiono qui, nella chat di
     Emilia, e accendono il numerino rosso sulla striscia
   ⛔ L'AI non scrive mai nel database: spiega dove si clicca e basta.
   ===================================================================== */
(function () {
  "use strict";
  var STELLA = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23fff' d='M12 1.5c.6 4.7 2.2 8.3 10.5 10.5C14.2 14.2 12.6 17.8 12 22.5 11.4 17.8 9.8 14.2 1.5 12 9.8 9.8 11.4 6.2 12 1.5Z'/%3E%3Ccircle cx='19.5' cy='4.5' r='1.6' fill='%23fff'/%3E%3C/svg%3E\") center/58% no-repeat,linear-gradient(135deg,#b57edc,#6d2e8f)";
  var css = ""
    + "@font-face{font-family:'Emilia Script';font-weight:700;font-display:swap;src:url(/fonts/dancing-script-latin-700-normal.woff2) format('woff2')}"
    /* la striscia nella casa, sotto i riquadri (scelta B di Alex, 11 dic 2026) */
    + "#ope-striscia{display:flex;align-items:center;gap:14px;width:100%;margin:0 0 18px;padding:14px 16px;border:1.5px solid #e7d6f3;border-radius:18px;background:#f6effb;font:inherit;cursor:pointer;text-align:left;color:#4a3a5c}"
    + "body:not(.oh-casa) #ope-striscia{display:none!important}"
    + "body.oh-casa #oh-grid{margin-bottom:12px!important}"
    + "#ope-striscia i{width:52px;height:52px;flex:0 0 52px;border-radius:50%;background:" + STELLA + ";box-shadow:0 2px 8px rgba(109,46,143,.3)}"
    + "#ope-striscia b{display:block;font-family:'Emilia Script',cursive;font-size:32px;font-weight:700;color:#6d2e8f;line-height:1}"
    + "#ope-striscia span{display:block;font-size:16px;margin-top:4px}"
    + "#ope-striscia em{margin-left:auto;font-style:normal;background:#e11d48;color:#fff;border-radius:12px;font-size:15px;font-weight:800;padding:2px 9px}"
    /* la sezione: si vede solo quando e' aperta, e quando e' aperta copre le altre */
    + "body:not(.oh-sez-emilia) #op-p-emilia{display:none!important}"
    + "body.oh-sez-emilia [id^='op-p-']:not(#op-p-emilia){display:none!important}"
    + "body.oh-sez-emilia #gv-btn,body.oh-sez-emilia #gv-scrivi,body.oh-sez-emilia #gv-foto{display:none!important}"
    + "body.oh-sez-emilia #oh-tit-t{display:flex;align-items:center;gap:12px;font-family:'Emilia Script',cursive;font-size:40px;color:#6d2e8f;font-weight:700}"
    + "#oh-tit-t .ope-faccia{width:46px;height:46px;flex:0 0 46px;border-radius:50%;background:" + STELLA + ";box-shadow:0 2px 8px rgba(109,46,143,.3)}"
    + "#ope-msgs{display:flex;flex-direction:column;flex-wrap:nowrap!important;gap:12px;background:#fff;border:1px solid #e7d6f3;border-radius:20px;padding:16px;min-height:46vh;max-height:62vh;overflow-y:auto;box-shadow:0 1px 3px rgba(10,42,77,.08)}"
    + ".ope-b{max-width:82%;padding:12px 15px;border-radius:16px;font-size:18px;line-height:1.4;white-space:pre-wrap;word-break:break-word}"
    + ".ope-b.mia{align-self:flex-end;background:#1d4f91;color:#fff;border-bottom-right-radius:6px}"
    + ".ope-b.sua{align-self:flex-start;background:#f6effb;color:#1f1530;position:relative;margin-left:44px;max-width:calc(100% - 60px)!important;border-bottom-left-radius:6px}"
    + ".ope-b.sua::before{content:'';position:absolute;left:-44px;top:0;width:34px;height:34px;border-radius:50%;background:" + STELLA + "}"
    + ".ope-b.ass{align-self:flex-start;background:#eef4ff;color:#0a2a4d;border:1.5px solid #c9dafc}"
    + ".ope-b.ass small{display:block;font-size:14px;font-weight:800;color:#1d4f91;margin-bottom:4px}"
    + ".ope-manda{display:block;width:100%;margin-top:12px;padding:14px;border:0;border-radius:14px;background:#6d2e8f;color:#fff;font:inherit;font-size:18px;font-weight:800;cursor:pointer}"
    + ".ope-manda:disabled{opacity:.6;cursor:wait}"
    + ".ope-fatto{color:#15803d}"
    /* js/gest-bordo-blu.js mette il bordo blu delle card anche alle bolle: alle bolle no */
    + "#ope-msgs .ope-b.ti-bb{border:0!important;box-shadow:none!important}"
    + "#ope-msgs .ope-b.ass.ti-bb{border:1.5px solid #c9dafc!important}"
    + "@media(max-width:700px){#ope-msgs{min-height:38vh;max-height:50vh}}"
    + "#ope-scrivi{margin:14px 0 30px}"
    + "#ope-testo{width:100%;box-sizing:border-box;min-height:96px;border:2px solid #dccbea;border-radius:16px;padding:14px;font:inherit;font-size:19px;resize:vertical;background:#fff}"
    + "#ope-testo:focus{outline:none;border-color:#b57edc}"
    + "#ope-invia{width:100%;margin-top:12px;padding:16px;border:0;border-radius:16px;background:#6d2e8f;color:#fff;font:inherit;font-size:20px;font-weight:800;cursor:pointer}"
    + "#ope-invia:disabled{opacity:.6;cursor:wait}";

  var STORIA = [];          /* le ultime domande e risposte, per il filo del discorso */
  var ASS = [];             /* le righe di supporto_messaggi di questo operaio */
  var nonLetti = 0;

  function $(s) { return document.querySelector(s); }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fondo() { var b = $("#ope-msgs"); if (b) b.scrollTop = b.scrollHeight; }

  function bolla(tipo, testo, html) {
    var box = $("#ope-msgs"); if (!box) return null;
    var d = document.createElement("div"); d.className = "ope-b " + tipo;
    if (html) { d.style.whiteSpace = "normal"; d.innerHTML = testo; } else d.textContent = testo;
    box.appendChild(d); fondo(); return d;
  }

  function sezione() {
    var p = $("#op-p-emilia"); if (p) return p;
    var va = $("#view-agenda"); if (!va) return null;
    p = document.createElement("div"); p.id = "op-p-emilia";
    p.innerHTML = '<div id="ope-msgs" aria-live="polite"></div>'
      + '<div id="ope-scrivi"><textarea id="ope-testo" rows="3" placeholder="Scrivi a Emilia…"></textarea>'
      + '<button type="button" id="ope-invia">Invia</button></div>';
    va.appendChild(p);
    $("#ope-invia").onclick = chiedi;
    $("#ope-testo").addEventListener("keydown", function (ev) { if (ev.key === "Enter" && !ev.shiftKey && window.innerWidth > 700) { ev.preventDefault(); chiedi(); } });
    return p;
  }

  async function sessione() {
    try { var r = await sb.auth.getSession(); return r && r.data && r.data.session; } catch (_) { return null; }
  }

  /* le risposte dell'assistenza: si leggono quando si apre e ogni tanto */
  async function leggiAssistenza() {
    if (typeof sb === "undefined" || !sb) return;
    var s = await sessione(); if (!s) return;
    try {
      var r = await sb.from("supporto_messaggi").select("id,messaggio,da_admin,letto,created_at").eq("user_id", s.user.id).order("created_at", { ascending: true }).limit(60);
      ASS = r.data || [];
      nonLetti = ASS.filter(function (m) { return m.da_admin && !m.letto; }).length;
    } catch (_) {}
  }

  function disegnaAssistenza() {
    var box = $("#ope-msgs"); if (!box) return;
    box.querySelectorAll(".ope-ass").forEach(function (x) { x.remove(); });
    var primo = box.firstChild;
    ASS.forEach(function (m) {
      var d = document.createElement("div");
      d.className = "ope-b ope-ass " + (m.da_admin ? "ass" : "mia");
      if (m.da_admin) d.innerHTML = "<small>Assistenza TrovaImpresa</small>" + esc(m.messaggio);
      else d.textContent = String(m.messaggio || "").replace(/^Da Emilia — /, "Mandato all'assistenza: ");
      box.insertBefore(d, primo);
    });
    fondo();
  }

  async function segnaLetti() {
    var ids = ASS.filter(function (m) { return m.da_admin && !m.letto; }).map(function (m) { return m.id; });
    if (!ids.length) return;
    try { await sb.from("supporto_messaggi").update({ letto: true }).in("id", ids).select("id"); } catch (_) {}
    ASS.forEach(function (m) { if (m.da_admin) m.letto = true; });
    nonLetti = 0;
  }

  async function apri() {
    sezione();
    await leggiAssistenza();
    disegnaAssistenza();
    segnaLetti();
    var t = $("#ope-testo"); if (t && window.innerWidth > 700) t.focus();
  }

  async function chiedi() {
    var t = $("#ope-testo"), b = $("#ope-invia");
    var testo = (t.value || "").trim();
    if (!testo) { t.focus(); return; }
    if (b.disabled) return;
    bolla("mia", testo);
    t.value = "";
    var attesa = bolla("sua", "Sto pensando…");
    b.disabled = true;
    try {
      var s = await sessione();
      if (!s) throw new Error("Accesso scaduto: esci e rientra.");
      var resp = await fetch("/.netlify/functions/emilia-operaio", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + s.access_token },
        body: JSON.stringify({ domanda: testo, storia: STORIA.slice(-6) })
      });
      var data = await resp.json().catch(function () { return null; });
      if (!resp.ok || !data || !data.risposta) {
        attesa.textContent = (data && data.error) || "Non riesco a rispondere adesso. Riprova tra poco.";
        return;
      }
      /* 11 dic 2026 — pulsante sicuro: se chiede «vuoi che lo passi all'assistenza?» senza segnalino, esce lo stesso */
      var conPulsante = /\[assistenza\]/i.test(data.risposta) || /(?:vuoi|devo|posso|preferisci)[^?\n]{0,60}(?:pass|mand|gir|inoltr|segnal)[^?\n]{0,40}assistenza[^?\n]*\?/i.test(data.risposta);
      var pulito = String(data.risposta).replace(/\s*\[assistenza\]\s*/gi, "\n").trim();
      /* l'app operaio non carica js/testo-ai.js: senza, si tiene pre-wrap,
         se no gli a capo dei passi 1. 2. 3. si perdono (visto dal vivo l'11 dic) */
      var conTestoAI = typeof window.testoAI === "function";
      attesa.innerHTML = conTestoAI ? window.testoAI(pulito) : esc(pulito).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
      attesa.style.whiteSpace = conTestoAI ? "normal" : "pre-wrap";
      STORIA.push({ d: testo, r: pulito });
      if (conPulsante) {
        var m = document.createElement("button"); m.type = "button"; m.className = "ope-manda";
        m.textContent = "Sì, mandalo all'assistenza";
        m.onclick = function () { passa(m, testo, pulito); };
        attesa.appendChild(m);
      }
      fondo();
    } catch (e) {
      attesa.textContent = (e && e.message) || "Non c'è campo. Riprova quando torna la rete.";
    } finally {
      b.disabled = false;
    }
  }

  /* ⛔ `.select('id')`: una scrittura fermata torna «riuscita» a vuoto */
  async function passa(btn, domanda, risposta) {
    if (!btn || btn.disabled) return;
    var r = String(risposta || "").trim(); if (r.length > 600) r = r.slice(0, 600) + "…";
    var chi = (typeof MIO !== "undefined" && MIO.nome) ? " (" + MIO.nome + ", app operaio)" : " (app operaio)";
    var msg = "Da Emilia — ho chiesto" + chi + ": «" + String(domanda || "").trim() + "»\nEmilia ha risposto: «" + r + "»\n\nMi serve una mano.";
    var prima = btn.textContent; btn.disabled = true; btn.textContent = "Lo sto mandando…";
    try {
      var s = await sessione(); if (!s) throw new Error("senza sessione");
      /* 11 dic 2026: origine «gestionale», se no nella Casella dell'admin l'operaio usciva «dal sito» */
      var riga = { user_id: s.user.id, da_admin: false, messaggio: msg, letto: false, origine: "gestionale" };
      var ins = await sb.from("supporto_messaggi").insert(riga).select("id");
      if (ins.error && /origine|42703|PGRST204|schema cache/i.test((ins.error.code || "") + " " + (ins.error.message || ""))) { delete riga.origine; ins = await sb.from("supporto_messaggi").insert(riga).select("id"); }
      if (ins.error || !ins.data || !ins.data.length) throw new Error("non scritto");
      try {
        fetch("/.netlify/functions/supporto-avviso", { method: "POST", headers: { "Content-Type": "application/json", "Authorization": "Bearer " + s.access_token }, body: JSON.stringify({ msg_id: ins.data[0].id }) }).catch(function () {});
      } catch (_) {}
      btn.remove();
      bolla("sua", "<b class=\"ope-fatto\">✔️ Fatto.</b> L'ho passato all'assistenza di TrovaImpresa. La risposta arriva qui, da Emilia.", true);
    } catch (e) {
      btn.disabled = false; btn.textContent = prima;
      bolla("sua", "Non sono riuscita a mandarlo. Riprova tra poco.");
    }
  }

  /* la striscia: sta subito sotto i riquadri; si rimette se la casa la sposta */
  function striscia() {
    var g = $("#oh-grid"); if (!g) return;
    var b = $("#ope-striscia");
    if (!b) {
      b = document.createElement("button"); b.type = "button"; b.id = "ope-striscia";
      b.onclick = function () { if (window.opCasaApri) window.opCasaApri("emilia"); };
    }
    if (g.nextSibling !== b) g.parentNode.insertBefore(b, g.nextSibling);
    b.innerHTML = '<i></i><div><b>Emilia</b><span>Non sai dove si clicca? Chiedi a me</span></div>' + (nonLetti ? '<em>' + nonLetti + '</em>' : "");
  }

  window.opEmilia = {
    apri: apri,
    striscia: striscia,
    nonLetti: function () { return nonLetti; }
  };

  /* il link dell'email di risposta porta a #sez-emilia: js/op-casa.js all'avvio
     ripulisce l'indirizzo, quindi si guarda QUI, prima che parta */
  var daLink = location.hash === "#sez-emilia";

  function parti() {
    var st = document.createElement("style"); st.id = "ope-css"; st.textContent = css; document.head.appendChild(st);
    /* il numerino sul riquadro: si guarda all'avvio e ogni 2 minuti */
    var giri = 0;
    (function aspetta() {
      if (typeof MIO === "undefined" || !MIO.uid) { if (++giri < 120) setTimeout(aspetta, 500); return; }
      var conta = function () { leggiAssistenza().then(striscia); };
      conta(); setInterval(conta, 120000);
      if (daLink) setTimeout(function () { if (window.opCasaApri) window.opCasaApri("emilia"); }, 800);
    })();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", parti); else parti();
})();

/* ✦ 16 dic 2026 — pezzo 6: Emilia parla e ascolta (js/emilia-voce.js, un file per tutte le Emilia; senza ?v: resta a cache corta apposta) */
(function(){try{if(window.emiliaVoce||document.querySelector('script[data-emv-file]'))return;var s=document.createElement('script');s.src='/js/emilia-voce.js';s.defer=true;s.setAttribute('data-emv-file','1');(document.head||document.documentElement).appendChild(s);}catch(_){}})();
