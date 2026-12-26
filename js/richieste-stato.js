/* 8 nov 2026 — UNA RICHIESTA, UNO STATO SOLO (pannello <-> gestionale)
   Le richieste di preventivo dal sito si vedono in due posti: nel pannello
   (card «Richiesta di preventivo») e nel gestionale («Richieste dal sito»).
   Prima ognuno aveva il suo stato: chiusa nel gestionale = ancora «Nuovo» nel
   pannello. Adesso tutti e due leggono e scrivono lo stesso stato, nella
   tabella `gest_dalsito` (una riga per utente e richiesta):
     nuova · vista · preventivo (preventivo fatto) · chiusa
   e la risposta mandata dal pannello (`preventivi.risposta`) vale per tutti e due.

   Qui, nei pannelli impresa e artigiano: avvolge caricaPreventivi() e
   apriModal() della pagina, senza cambiarle. Dopo che la lista e' disegnata:
   - il bollino della card dice lo stato vero;
   - ci sono i tre tasti di js/richieste-esito.js (24 dic 2026);
   - il numerino delle richieste da guardare non conta chiuse e preventivi fatti.
   Aprire una richiesta = averla vista (come nel gestionale). */
(function () {
  var STATI = {
    nuova:      { lab: "🆕 Nuovo",            cls: "badge-nuovo" },
    vista:      { lab: "👁 Vista",            cls: "badge-inviato" },   /* non «nuovo»: se no avviso-richieste.js ci rimette «Ho visto» */
    preventivo: { lab: "🧾 Preventivo fatto", cls: "badge-inviato" },
    chiusa:     { lab: "✔ Chiusa",            cls: "badge-inviato" },
    risposto:   { lab: "✅ Risposto",          cls: "badge-inviato" },
    parlato:    { lab: "Parlato",             cls: "badge-inviato" },   /* 24 dic 2026: preventivi.esito */
    non_posso:  { lab: "Non posso",           cls: "badge-inviato" }
  };
  var mappa = {};   /* id richiesta -> stato in gest_dalsito */
  var visti = {};   /* id richiesta -> true se gia' letta («Ho visto», preventivi.visto_il) */
  var righe = {};   /* id richiesta -> riga letta (arrivo, esito, da dove arriva) */

  /* `sb` e `impresaCorrente` sono const/let della pagina: non stanno su window,
     ma da un altro script classico si vedono per nome (stesso spazio globale) */
  function client() { try { return (typeof sb !== "undefined" && sb) || null; } catch (e) { return null; } }
  function utente() { try { return (typeof impresaCorrente !== "undefined" && impresaCorrente && impresaCorrente.user_id) || null; } catch (e) { return null; } }
  function idDaCard(card) {
    var m = String(card.getAttribute("onclick") || "").match(/apriModal\((\d+)\)/);
    return m ? m[1] : null;
  }

  async function leggiStati(ids) {
    var sb = client(), uid = utente();
    if (!sb || !uid || !ids.length) return {};
    try {
      var r = await sb.from("gest_dalsito").select("preventivo_id,stato").eq("user_id", uid).in("preventivo_id", ids.map(Number));
      var m = {};
      ((r && r.data) || []).forEach(function (x) { m[String(x.preventivo_id)] = x.stato; });
      var v = await sb.from("preventivi_safe").select("id,visto_il,risposta_at,created_at,descrizione,esito,esito_il,non_posso_avviso_at,contatto,appuntamento,data_preferita").in("id", ids.map(Number));
      visti = {}; righe = {};
      ((v && v.data) || []).forEach(function (x) { if (x.visto_il) visti[String(x.id)] = true; righe[String(x.id)] = x; });
      return m;
    } catch (e) { return {}; }
  }

  async function segna(id, stato) {
    var sb = client(), uid = utente();
    if (!sb || !uid) return false;
    try {
      var r = await sb.from("gest_dalsito")
        .upsert({ user_id: uid, preventivo_id: Number(id), stato: stato, letta_il: new Date().toISOString() }, { onConflict: "user_id,preventivo_id" })
        .select("id");
      if (r.error || !r.data || !r.data.length) { alert("Non sono riuscito a salvare. Riprova."); return false; }
      mappa[String(id)] = stato;
      /* qualunque stato vuol dire anche «letta»: si spegne l'avviso rosso */
      if (!visti[String(id)]) {
        try { await sb.rpc("segna_preventivo_visto", { p_id: Number(id) }); visti[String(id)] = true; } catch (e) {}
        try { if (window.avvisoRichiesteRicontrolla) window.avvisoRichiesteRicontrolla(); } catch (e) {}
      }
      return true;
    } catch (e) { alert("Non sono riuscito a salvare. Riprova."); return false; }
  }

  /* lo stato da mostrare: la risposta mandata vince su «nuova/vista» */
  function statoDi(card) {
    var id = idDaCard(card), st = mappa[String(id)] || (visti[String(id)] ? "vista" : "nuova");
    if ((st === "nuova" || st === "vista") && (card.getAttribute("data-risposto") === "1" || (righe[String(id)] || {}).risposta_at)) return "risposto";
    var es = (righe[String(id)] || {}).esito;
    if (es && (st === "nuova" || st === "vista")) return es;
    return st;
  }

  function sistemaCard(card) {
    var id = idDaCard(card); if (!id) return;
    var badge = card.querySelector(".prev-badge"); if (!badge) return;
    /* la pagina scrive «Risposto» quando c'e' la risposta: lo ricordiamo */
    if (!card.hasAttribute("data-risposto")) card.setAttribute("data-risposto", /Risposto/.test(badge.textContent) ? "1" : "0");
    var st = statoDi(card), d = STATI[st] || STATI.nuova;
    badge.textContent = d.lab;
    badge.classList.remove("badge-nuovo", "badge-inviato"); badge.classList.add(d.cls);
    /* 24 dic 2026 — I TRE TASTI (js/richieste-esito.js): «Rispondi a Mario»,
       «Ci ho parlato», «Non posso». Prendono il posto dei quattro sparsi nel
       piede della card, che resta nella pagina ma non si vede. */
    var pf = card.querySelector(".prev-footer"); if (pf) pf.style.display = "none";
    var x = righe[String(id)] || {};
    window.richiestaEsito.disegna(card, {
      client: client(), tab: "preventivi", id: id, nome: nomeCard(card), stato: st, quando: x.created_at,
      esitoIl: x.esito_il, avvisato: !!x.non_posso_avviso_at, dalSito: /\(Richiesta arrivata dal /.test(x.descrizione || ""),
      contatto: x.contatto,
      app: x.appuntamento, preferita: x.data_preferita,
      /* proporre un giorno vale come risposta: via i tre tasti; l'email non partita la dice la carta, quindi non si ridisegna quella */
      dopoApp: function (a) { var ora = new Date().toISOString(), nuova = !x.risposta_at || !!x.esito;
        righe[String(id)] = Object.assign(x, { appuntamento: a, risposta_at: x.risposta_at || ora, esito: null, esito_il: null }); visti[String(id)] = true;
        if (nuova && !card.querySelector(".ap-e:not(:empty)")) sistemaCard(card);
        contaDaGuardare();
        try { if (window.avvisoRichiesteRicontrolla) window.avvisoRichiesteRicontrolla(); } catch (e) {}
      },
      recapiti: async function () {   /* il numero lo da' solo la function, alla sua impresa */
        var s = await client().auth.getSession();
        var r = await fetch("/.netlify/functions/contatto-preventivo", { method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": "Bearer " + s.data.session.access_token }, body: JSON.stringify({ preventivo_id: Number(id) }) });
        return r.ok ? r.json() : null;
      },
      rispondi: function () { window.rispondiA(id); },
      emilia: function () { window.apriModal(Number(id)); },
      apri: function () { window.apriModal(Number(id)); },
      chiudi: async function () { if (await segna(id, "chiusa")) { sistemaCard(card); contaDaGuardare(); } },
      riapri: async function () { if (await segna(id, "vista")) { sistemaCard(card); contaDaGuardare(); } },
      dopo: function (esito, j) {
        righe[String(id)] = Object.assign(x, { esito: esito, esito_il: j.esito_il || null }, "avvisato" in j ? { non_posso_avviso_at: j.avvisato ? (x.non_posso_avviso_at || j.esito_il) : null } : {});
        visti[String(id)] = true; if (!mappa[String(id)]) mappa[String(id)] = "vista";
        sistemaCard(card); contaDaGuardare();
        try { if (window.avvisoRichiesteRicontrolla) window.avvisoRichiesteRicontrolla(); } catch (e) {}
      }
    });
  }

  function nomeCard(card) {
    var n = card.querySelector(".prev-nome");
    var t = n ? n.textContent.replace(/[^\p{L}\p{N}' .-]/gu, " ").trim() : "";
    /* 28 nov 2026 (collaudo dal vivo): davanti al nome c'e' il tondino con
       l'iniziale («P PROVA CONTROLLORE»): la lettera sola non e' il nome */
    var w = t.split(/\s+/).filter(Boolean);
    if (w.length > 1 && w[0].length === 1) w.shift();
    return w[0] || "il cliente";
  }

  /* Apre la richiesta con la casella della risposta GIA' aperta (niente AI obbligatoria). */
  window.rispondiA = async function (id) {
    try {
      if (typeof showSectionById === "function" && !document.querySelector("#sec-preventivi.active")) showSectionById("preventivi");
    } catch (e) {}
    await window.apriModal(Number(id));
    var ov = document.getElementById("modal-overlay"); if (!ov) return;
    var h2 = ov.querySelector(".modal-ai-header h2"), pp = ov.querySelector(".modal-ai-header p");
    var c = Array.prototype.slice.call(document.querySelectorAll("#lista-preventivi .prev-card")).filter(function (x) { return idDaCard(x) === String(id); })[0];
    var chi = c ? nomeCard(c) : "il cliente";
    if (h2) { if (!h2.dataset.orig) h2.dataset.orig = h2.textContent; h2.textContent = "Rispondi a " + chi; }
    if (pp) { if (!pp.dataset.orig) pp.dataset.orig = pp.textContent; pp.textContent = "Scrivi la risposta: a " + chi + " arriva un'email e la legge sulla pagina della sua richiesta. Il prezzo è facoltativo."; }
    var g = document.getElementById("prev-generato"); if (g) g.classList.add("show");
    var ta = document.getElementById("prev-testo");
    if (ta) { ta.placeholder = "Es. Buongiorno, possiamo passare giovedì mattina per vedere il lavoro. Le va bene?"; setTimeout(function () { try { ta.focus(); } catch (e) {} }, 150); }
    var b = document.getElementById("btn-invia-prev");
    if (b && b.style.display !== "none" && !/Già inviato/.test(b.textContent)) b.textContent = "📤 Manda la risposta a " + chi;
  };

  /* il link dell'email «Rispondi a Mario»: pannello-xxx.html?richiesta=ID apre proprio quella */
  var daAprire = (function () { try { return new URLSearchParams(location.search).get("richiesta"); } catch (e) { return null; } })();
  function apriDaLink() {
    if (!daAprire || !/^\d{1,15}$/.test(daAprire)) return;
    var id = daAprire; daAprire = null;
    try { history.replaceState(history.state, "", location.pathname + location.hash); } catch (e) {}
    window.rispondiA(id);
  }

  /* il numerino arancione sulla card del riepilogo: solo quelle ancora da guardare */
  function contaDaGuardare() {
    var b = document.getElementById("badge-prev-card"); if (!b) return;
    var n = 0;
    document.querySelectorAll("#lista-preventivi .prev-card").forEach(function (c) {
      var st = statoDi(c); if (st === "nuova" || st === "vista") n++;
    });
    b.textContent = n; b.style.display = n > 0 ? "inline-block" : "none";
  }

  async function dopoLista() {
    var cards = Array.prototype.slice.call(document.querySelectorAll("#lista-preventivi .prev-card"));
    var ids = cards.map(idDaCard).filter(Boolean);
    mappa = await leggiStati(ids);
    cards.forEach(sistemaCard);
    contaDaGuardare();
    apriDaLink();
  }

  function avvolgi() {
    if (typeof window.caricaPreventivi === "function" && !window.caricaPreventivi._rs) {
      var orig = window.caricaPreventivi;
      window.caricaPreventivi = async function () {
        var r = await orig.apply(this, arguments);
        try { await dopoLista(); } catch (e) {}
        return r;
      };
      window.caricaPreventivi._rs = true;
    }
    if (typeof window.apriModal === "function" && !window.apriModal._rs) {
      var origM = window.apriModal;
      window.apriModal = async function (pid) {
        var r = await origM.apply(this, arguments);
        /* aperta normalmente: la testata torna quella dell'AI */
        try {
          var ov = document.getElementById("modal-overlay");
          var h2 = ov && ov.querySelector(".modal-ai-header h2"), pp = ov && ov.querySelector(".modal-ai-header p");
          if (h2 && h2.dataset.orig) h2.textContent = h2.dataset.orig;
          if (pp && pp.dataset.orig) pp.textContent = pp.dataset.orig;
        } catch (e) {}
        try {
          /* aprirla = averla vista (solo se e' davvero sua e ancora «nuova») */
          if (window._isMiaRichiesta !== false && !mappa[String(pid)]) {
            if (await segna(pid, "vista")) {
              var c = Array.prototype.slice.call(document.querySelectorAll("#lista-preventivi .prev-card")).filter(function (x) { return idDaCard(x) === String(pid); })[0];
              if (c) { sistemaCard(c); contaDaGuardare(); }
            }
          }
        } catch (e) {}
        return r;
      };
      window.apriModal._rs = true;
    }
  }
  avvolgi();
  /* «✓ Ho visto» di avviso-richieste.js: vale anche per il gestionale */
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".av-visto"); if (!b) return;
    var card = b.closest(".prev-card"), id = card && idDaCard(card); if (!id) return;
    setTimeout(async function () {
      visti[String(id)] = true;
      if (!mappa[String(id)]) await segna(id, "vista");
      sistemaCard(card); contaDaGuardare();
    }, 400);
  }, true);
  /* se la lista e' gia' stata disegnata prima di noi, la sistemiamo subito */
  var tent = 0, t = setInterval(function () {
    tent++;
    if (document.querySelector("#lista-preventivi .prev-card") && utente()) { clearInterval(t); dopoLista(); }
    else if (tent > 40) clearInterval(t);
  }, 500);
})();
