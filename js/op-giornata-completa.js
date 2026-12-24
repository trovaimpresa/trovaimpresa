/* =====================================================================
   10 nov 2026 — L'OPERAIO FA TUTTO DAL TELEFONO: «LA GIORNATA COMPLETA»
   Dentro «Segna la giornata» c'e' una scelta in piu', la prima:
       La giornata completa — foto, spese e bolla: la controlla il capo
   In una schermata sola: il giorno, cosa hai fatto, le FOTO, le SPESE e
   la BOLLA (o fattura) fotografata. «Manda al capo» la mette in
   gest_giornate_proposte («aspetta il capo»): nel gestionale, in
   Giornate → Da approvare, il capo vede tutto e con «Approva» entra nei
   conti (js/gest-giornata-completa.js). Prima di «Approva» non entra niente.
   · basta il permesso «Lavori» (come «Racconta la tua giornata»);
   · i file vanno in gestionale-foto, <impresa>/giornate/<operatore>/...
     (sql/giornata-completa.sql: l'operaio vede e carica solo la sua cartella)
   · il motore di «Segna la giornata» (js/op-rapido-voce.js) non e' toccato:
     si aggiunge una voce a RV_TIPI e si avvolge rvDisegna.
   ===================================================================== */
(function () {
  if (typeof RV_TIPI === "undefined" || typeof rvDisegna !== "function") return;

  var MAX_FOTO = 12, MAX_SPESE = 10, MAX_BOLLE = 6;
  var GC = null;   /* {data, dove, cosa, foto:[{file,url}], spese:[{importo,cosa}], bolle:[{file,url,nome,pdf}], msg, k, invio} */

  /* la scelta nuova, prima di tutte; e via l'emoji dalla voce «Racconta» */
  RV_TIPI.unshift({ k: "completa", lab: "La giornata completa", sub: "Foto, spese e bolla: la controlla il capo", perm: "lavori" });
  RV_TIPI.forEach(function (t) { if (t.lab) t.lab = t.lab.replace(/^\S*\u{1F399}\S*\s*/u, ""); });

  function oggi() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function e(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function nuovo(cosa) { return { era: "",  data: oggi(), dove: "", cosa: cosa || "", foto: [], spese: [], bolle: [], msg: "", k: "", invio: false }; }

  var IC = {
    cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>',
    euro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'
  };

  var st = document.createElement("style");
  st.textContent =
    ".gc-sez{border-top:1px solid var(--line);padding-top:14px;margin-top:14px}" +
    ".gc-tit{display:flex;align-items:center;gap:10px;font-size:18px;font-weight:800;color:#0b1220;margin-bottom:10px}" +
    ".gc-tit svg{width:26px;height:26px;color:#1a3f7d;flex:0 0 auto}" +
    ".gc-lab{display:block;font-size:16px;font-weight:700;color:#1f2937;margin:12px 0 4px}" +
    ".gc-in{display:block;width:100%;box-sizing:border-box;font:inherit;font-size:17px;padding:13px;border:1.5px solid var(--line);border-radius:12px;background:#fff}" +
    "textarea.gc-in{min-height:96px;resize:vertical}" +
    "input.gc-in[type=date]{-webkit-appearance:none;appearance:none;min-width:0;max-width:100%;text-align:left;min-height:52px}" +
    ".gc-gia{font-size:15px;color:#334155;margin:4px 0 6px}" +
    ".mg-corr{display:flex;gap:8px;margin-top:8px}.mg-corr button{flex:1;padding:10px;border-radius:10px;font:inherit;font-size:16px;font-weight:800;cursor:pointer;border:1.5px solid #1a3f7d;background:#fff;color:#1a3f7d}.mg-corr button[data-mg=butta]{border-color:#e5b3b0;color:#b3261e}" +
    ".gc-salva{display:block;width:100%;margin-top:10px;padding:15px;border:2px solid #1a3f7d;border-radius:14px;background:#fff;color:#1a3f7d;font:inherit;font-size:18px;font-weight:800;cursor:pointer}" +
    ".gc-foto{display:flex;flex-wrap:wrap;gap:10px}" +
    ".gc-th{position:relative;width:84px;height:84px;border-radius:12px;overflow:hidden;background:#e5e9ee;border:1px solid var(--line)}" +
    ".gc-th img{width:100%;height:100%;object-fit:cover;display:block}" +
    ".gc-th .gc-pdf{display:flex;align-items:center;justify-content:center;width:100%;height:100%;font-weight:800;color:#b3261e;background:#fff}" +
    ".gc-via{position:absolute;top:4px;right:4px;width:32px!important;height:32px!important;min-width:0!important;min-height:0!important;border-radius:50%;border:none;background:rgba(0,0,0,.6);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;box-sizing:border-box}" +
    ".gc-via svg{width:16px;height:16px}" +
    ".gc-add{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:56px;margin-top:10px;border:2px dashed #1a3f7d;border-radius:14px;background:#f4f7fc;color:#1a3f7d;font:inherit;font-size:17px;font-weight:800;cursor:pointer}" +
    ".gc-add svg{width:24px;height:24px}" +
    ".gc-sp{display:flex;gap:8px;align-items:center;margin-bottom:8px}" +
    ".gc-sp .gc-in{margin:0}" +
    ".gc-sp .gc-imp{flex:0 0 110px}" +
    ".gc-sp .gc-cosa{flex:1;min-width:0}" +
    ".gc-sp .gc-via{position:static;flex:0 0 44px;width:44px!important;height:44px!important;background:#fdeaea;color:#b3261e}" +
    ".gc-tot{font-size:17px;font-weight:800;text-align:right;margin-top:4px}" +
    ".gc-mz{display:grid;grid-template-columns:1fr 1fr;gap:10px}.gc-mz button{min-height:54px;border:1.5px solid #0a2a4d;border-radius:12px;background:#fff;color:#0a2a4d;font:inherit;font-size:17px;font-weight:700;cursor:pointer}.gc-mz button.on{background:#0a2a4d;color:#fff}" +
    ".gc-giorno{display:block;width:100%;min-height:48px;margin-top:16px;border:0;background:none;color:#0a2a4d;font:inherit;font-size:17px;font-weight:700;text-align:left;cursor:pointer}.gc-giorno u{font-weight:600;margin-left:8px;color:#1f4fa3}" +
    ".gc-posti{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.gc-posti button{min-height:50px;max-width:100%;padding:10px 14px;border:1.5px solid #0a2a4d;border-radius:12px;background:#fff;color:#0a2a4d;font:inherit;font-size:17px;font-weight:700;text-align:left;overflow-wrap:anywhere;cursor:pointer}.gc-posti button.on{background:#0a2a4d;color:#fff}" +
    ".gc-msg{font-size:17px;margin-top:12px}.gc-msg.err{color:#b3261e;font-weight:700}" +
    ".gc-nota{font-size:16px;color:#1f2937;margin-top:8px;line-height:1.45}";
  document.head.appendChild(st);

  function leggi() {
    if (!GC) return;
    var v = function (id) { var x = document.getElementById(id); return x ? x.value : null; };
    if (v("gc-data") != null) GC.data = v("gc-data") || GC.data;
    if (v("gc-dove") != null) GC.dove = v("gc-dove");
    if (v("gc-cosa") != null) GC.cosa = v("gc-cosa");
    GC.spese.forEach(function (s, i) {
      if (v("gc-imp-" + i) != null) s.importo = v("gc-imp-" + i);
      if (v("gc-sc-" + i) != null) s.cosa = v("gc-sc-" + i);
    });
  }

  function euro(n) { return (+n || 0).toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €"; }
  function numero(t) { return typeof _numIt === "function" ? _numIt(t) : parseFloat(String(t || "").replace(",", ".")); }

  /* 12 dic 2026 — CALENDARIO del mese al posto della casella «Giorno» (niente giorni futuri) */
  function gcCal() {
    if (!window.tiCal) return '<label class="gc-lab" for="gc-data">Giorno</label><input class="gc-in" id="gc-data" type="date" max="' + oggi() + '" value="' + e(GC.data) + '">';
    var ym = GC.calYm || GC.data.slice(0, 7), seg = GC.segn && GC.segn[ym];
    if (!seg && typeof window.mgSegnati === "function") { GC.segn = GC.segn || {}; GC.segn[ym] = {}; window.mgSegnati(ym).then(function (g) { if (GC) { GC.segn[ym] = g; if (RV.tipo === "completa" && RV.passo === 3) { leggi(); modulo(); } } }); }
    var st = gcSt();
    return '<div style="margin-top:12px">' + window.tiCal.html({ ym: ym, scelto: GC.data, scelti: st ? st.scelti : null, segnati: seg || {}, max: oggi(), nav: true, multi: !!st }) + '</div>';
  }
  /* 19 dic 2026 — PIU' GIORNI INSIEME (stesso lavoro, si scrive una volta).
     Non quando si corregge una giornata gia' mandata (GC.propId): quella e' una sola. */
  function gcSt() {
    if (!GC || GC.propId || GC.solo) return null;
    if (!GC.st) GC.st = { scelti: [], toccato: false, ultimo: "" };
    return GC.st;
  }
  /* 23 dic 2026 (Alex) — MEZZA GIORNATA: prima «Approva» metteva sempre 8 ore */
  function mezzaHTML() {
    return '<div class="gc-lab" id="gc-mz-l">Quanto</div><div class="gc-mz" role="group" aria-labelledby="gc-mz-l">'
      + '<button type="button" data-gc="intera" aria-pressed="' + (!GC.mezza) + '"' + (GC.mezza ? '' : ' class="on"') + '>Giornata intera</button>'
      + '<button type="button" data-gc="mezza" aria-pressed="' + (!!GC.mezza) + '"' + (GC.mezza ? ' class="on"' : '') + '>Mezza giornata</button></div>';
  }
  /* 23 dic 2026 (Alex) — SOLO SCONTRINI E BOLLE: vanno al capo da soli, senza ore.
     Prima «Spese e bolle» mandava una giornata intera: il capo la approvava (8 ore)
     e quella vera della sera restava bloccata. extra.solo_spese = true. */
  function moduloSolo(corpo, tit) {
    tit.textContent = "Spese e bolle";
    var nome = RV.lavoro && typeof rvNomeLavoro === "function" ? rvNomeLavoro(RV.lavoro) : "";
    var tot = GC.spese.reduce(function (s, x) { var n = numero(x.importo); return s + (n > 0 ? n : 0); }, 0);
    corpo.innerHTML = (nome ? '<div class="rv-nota">' + e(nome) + '</div>'
        : '<label class="gc-lab" for="gc-dove">Cantiere</label><input class="gc-in" id="gc-dove" type="text" value="' + e(GC.dove) + '" placeholder="Per quale cantiere">' + postiHTML())
      + bolleHTML() + speseHTML(tot)
      + (GC.altroG ? gcCal() : '<button type="button" class="gc-giorno" data-gc="giorno">' + (GC.data === oggi() ? "Oggi" : e(GC.data.split("-").reverse().join("/"))) + ' <u>Cambia giorno</u></button>')
      + piedeHTML("Manda al capo");
  }
  /* 23 dic 2026 — GLI ULTIMI POSTI: un tocco invece di riscrivere il cantiere ogni volta.
     Stanno sul telefono (gli ultimi 3 mandati o salvati, in cima l'ultimo). */
  var POSTI = "op_posti_v1";
  function posti() { try { var p = JSON.parse(localStorage.getItem(POSTI) || "null"); return p && p.op === MIO.operatoreId ? p.l : []; } catch (x) { return []; } }
  function postoTieni(t) {
    t = String(t || "").trim(); if (!t) return;
    var l = posti().filter(function (x) { return x.toLowerCase() !== t.toLowerCase(); }); l.unshift(t);
    try { localStorage.setItem(POSTI, JSON.stringify({ op: MIO.operatoreId, l: l.slice(0, 3) })); } catch (x) {}
  }
  function postiHTML() {
    /* prima i cantieri di oggi mandati dal capo (js/op-cantiere.js), poi gli ultimi posti */
    var l = (window.opCantiere ? opCantiere.posti() : []).concat(posti()).filter(function (x, i, t) { return t.findIndex(function (y) { return y.toLowerCase() === x.toLowerCase(); }) === i; }).slice(0, 4);
    if (!l.length) return "";
    return '<div class="gc-posti">' + l.map(function (x) { return '<button type="button" data-gc="posto" data-p="' + e(x) + '"' + (x === GC.dove ? ' class="on"' : '') + '>' + e(x) + '</button>'; }).join("") + '</div>';
  }
  function bolleHTML() {
    return '<div class="gc-sez"><div class="gc-tit">' + IC.doc + (GC.solo ? 'Foto dello scontrino o della bolla' : 'Bolla o fattura') + (GC.bolle.length ? " (" + GC.bolle.length + ")" : "") + '</div>'
      + (GC.gia && GC.gia.bolle.length ? '<div class="gc-gia">Già mandate: ' + GC.gia.bolle.length + ' (restano)</div>' : "")
      + (GC.bolle.length ? '<div class="gc-foto">' + GC.bolle.map(function (f, i) { return '<div class="gc-th">' + (f.pdf ? '<div class="gc-pdf">PDF</div>' : '<img alt="" src="' + e(f.url) + '">') + '<button type="button" class="gc-via" data-gc="via-bolla" data-i="' + i + '" aria-label="Togli la bolla">' + IC.x + '</button></div>'; }).join("") + '</div>' : "")
      + (GC.bolle.length < MAX_BOLLE ? '<button type="button" class="gc-add" data-gc="bolla">' + (GC.solo ? IC.cam + 'Fai la foto' : IC.doc + 'Fotografa la bolla') + '</button>' : "")
      + '</div>';
  }
  function speseHTML(tot) {
    return '<div class="gc-sez"><div class="gc-tit">' + IC.euro + 'Spese</div>'
      + GC.spese.map(function (s, i) {
          return '<div class="gc-sp"><input class="gc-in gc-imp" id="gc-imp-' + i + '" type="text" inputmode="decimal" placeholder="€" value="' + e(s.importo) + '">'
            + '<input class="gc-in gc-cosa" id="gc-sc-' + i + '" type="text" placeholder="Per cosa? (es. viti)" value="' + e(s.cosa) + '">'
            + '<button type="button" class="gc-via" data-gc="via-spesa" data-i="' + i + '" aria-label="Togli la spesa">' + IC.x + '</button></div>';
        }).join("")
      + (GC.spese.length > 1 && tot > 0 ? '<div class="gc-tot">Totale ' + euro(tot) + '</div>' : "")
      + (GC.spese.length < MAX_SPESE ? '<button type="button" class="gc-add" data-gc="spesa">' + IC.euro + (GC.solo && GC.spese.length ? "Un'altra spesa" : "Aggiungi una spesa") + '</button>' : "")
      + '</div>';
  }
  function piedeHTML(testo) {
    return '<div class="gc-msg ' + e(GC.k) + '">' + e(opItaliano(GC.msg)) + '</div>'
      + '<button type="button" class="rv-ok" id="gc-manda"' + (GC.invio ? " disabled" : "") + '>' + (GC.invio ? "Mando…" : (GC.propId ? "Rimanda corretta al capo" : testo)) + '</button>'
      + (GC.invio || GC.propId ? '' : '<button type="button" class="gc-salva" id="gc-salva">💾 Salva per dopo</button>')
      + '<div class="gc-nota">' + (GC.solo ? "Non conta come giornata di lavoro." : "Finché il capo non dice sì, la puoi correggere.") + '</div>';
  }
  function modulo() {
    var corpo = document.getElementById("rv-corpo"), tit = document.getElementById("rv-tit");
    if (!corpo || !GC) return;
    if (GC.solo) return moduloSolo(corpo, tit);
    tit.textContent = "La giornata completa";
    var nome = RV.lavoro && typeof rvNomeLavoro === "function" ? rvNomeLavoro(RV.lavoro) : "";
    var tot = GC.spese.reduce(function (s, x) { var n = numero(x.importo); return s + (n > 0 ? n : 0); }, 0);
    corpo.innerHTML =
      (nome ? '<div class="rv-nota">' + e(nome) + '</div>'
            : '<label class="gc-lab" for="gc-dove">Cantiere</label><input class="gc-in" id="gc-dove" type="text" value="' + e(GC.dove) + '" placeholder="Dove hai lavorato">' + postiHTML())
      + gcCal()
      + mezzaHTML()
      + '<label class="gc-lab" for="gc-cosa">Cosa hai fatto</label><textarea class="gc-in" id="gc-cosa" placeholder="Puoi anche dettarlo col microfono della tastiera">' + e(GC.cosa) + '</textarea>'

      + '<div class="gc-sez"><div class="gc-tit">' + IC.cam + 'Foto del lavoro' + (GC.foto.length ? " (" + GC.foto.length + ")" : "") + '</div>'
      + (GC.gia && GC.gia.foto.length ? '<div class="gc-gia">Già mandate: ' + GC.gia.foto.length + ' foto (restano)</div>' : "")
      + (GC.foto.length ? '<div class="gc-foto">' + GC.foto.map(function (f, i) { return '<div class="gc-th"><img alt="" src="' + e(f.url) + '"><button type="button" class="gc-via" data-gc="via-foto" data-i="' + i + '" aria-label="Togli la foto">' + IC.x + '</button></div>'; }).join("") + '</div>' : "")
      + (GC.foto.length < MAX_FOTO ? '<button type="button" class="gc-add" data-gc="foto">' + IC.cam + 'Aggiungi foto</button>' : "")
      + '</div>'

      + speseHTML(tot) + bolleHTML()
      + piedeHTML(GC.st && GC.st.scelti.length > 1 ? "Manda " + GC.st.scelti.length + " giornate al capo" : "Manda al capo");
  }

  /* rvDisegna avvolta: al passo 3 della «giornata completa» c'e' il modulo;
     al passo 2 senza lavori si va dritti al modulo col cantiere da scrivere */
  /* 22 dic 2026 — chiudere con la X butta DAVVERO la giornata aperta (dopo la
     domanda): prima restava li' nascosta, e una giornata nuova andava sopra
     quella vecchia che si stava correggendo. */
  function foto1() { return JSON.stringify([!!GC.mezza, GC.data, GC.dove, GC.cosa, GC.spese, GC.foto.length, GC.bolle.length, GC.st ? GC.st.scelti : []]); }
  function segnaEra() { if (GC) GC.era = foto1(); }
  var _pieno = window.rvPieno;
  window.rvPieno = function () {
    if (RV.tipo !== "completa" || !GC) return _pieno();
    leggi();
    if (GC.era) return GC.era !== foto1();
    return !!(String(GC.dove).trim() || String(GC.cosa).trim() || GC.foto.length || GC.bolle.length || GC.spese.some(function (s) { return String(s.importo).trim() || String(s.cosa).trim(); }));
  };
  window.rvButta = function () { GC = null; };

  /* la timbratura e l'avviso delle 20:00 stanno nella prima schermata di «Segna la giornata» */
  function pezzi() {
    var ov = document.getElementById("rv-ov"); if (!ov) return;
    var sola = typeof puo === "function" && RV_TIPI.filter(function (t) { return puo(t.perm); }).length <= 1;
    ov.classList.toggle("rv-prima", RV.passo === 1);
    ov.classList.toggle("rv-avviso", RV.passo === 1 || (sola && RV.tipo === "completa" && !(GC && (GC.propId || GC.bozzaId))));
  }
  var _disegna = rvDisegna;
  window.rvDisegna = function () { var r = disegnaRv.apply(this, arguments); pezzi(); return r; };
  function disegnaRv() {
    if (RV.tipo === "completa" && RV.passo === 2 && typeof rvLavori === "function" && !rvLavori().length) { RV.passo = 3; RV.lavoro = null; }
    if (RV.tipo === "completa" && RV.passo === 3) {
      var back = document.getElementById("rv-indietro"); if (back) back.classList.toggle("hidden", !(typeof rvLavori === "function" && rvLavori().length));   /* senza lavori non c'e' un passo prima: la freccia non faceva niente */
      if (!GC) GC = nuovo("");
      return modulo();
    }
    var unaSola = typeof puo === "function" && RV_TIPI.filter(function (t) { return puo(t.perm); }).length === 1;
    if (RV.tipo === "completa" && RV.passo === 2) {
      var r2 = _disegna.apply(this, arguments);
      var bk = document.getElementById("rv-indietro"); if (bk && unaSola) bk.classList.add("hidden");
      /* 28 nov 2026 — il capo a volte lo dice a voce: «vai li' e sistema».
         Il posto non e' nell'elenco: lo scrive l'operaio, il capo approvando
         la giornata lo trova gia' fra i suoi lavori */
      var cp = document.getElementById("rv-corpo");
      if (cp && !cp.querySelector("[data-gc-nuovo]")) {
        var nb = document.createElement("button"); nb.type = "button"; nb.className = "rv-scelta"; nb.setAttribute("data-gc-nuovo", "1");
        nb.innerHTML = "📍 Un posto nuovo<small>Te l'ha detto il capo a voce: scrivi tu dove</small>";
        nb.onclick = function (ev) { ev.stopPropagation(); RV.lavoro = null; RV.autoLavoro = false; RV.passo = 3; window.rvDisegna(); };
        cp.appendChild(nb);
      }
      return r2;
    }
    if (RV.passo === 2 && GC && GC.solo) { }
    /* 23 dic 2026 — tornando alla prima schermata foto e spese restano: si buttavano senza chiedere */
    else if (RV.passo <= 1 && !(GC && (GC.cosa || (RV.tipo === "completa" && window.rvPieno())))) GC = null;
    /* se l'unica cosa che puo' segnare e' la giornata completa, niente scelta da fare */
    if (RV.passo === 1 && unaSola && puo("lavori")) {
      RV.tipo = "completa";
      var solo = typeof rvUnicoDiOggi === "function" ? rvUnicoDiOggi() : null;
      if (solo) { RV.lavoro = solo; RV.passo = 3; RV.autoLavoro = true; } else { RV.lavoro = null; RV.passo = 2; RV.autoLavoro = false; }
      return window.rvDisegna();
    }
    return _disegna.apply(this, arguments);
  }
  try { rvDisegna = window.rvDisegna; } catch (x) {}

  function scegli(accetta, multi, poi) {
    var f = document.createElement("input");
    f.type = "file"; f.accept = accetta; f.multiple = !!multi; f.style.display = "none";
    document.body.appendChild(f);
    f.onchange = function () { var l = Array.from(f.files || []); f.remove(); if (l.length) poi(l); };
    f.click();
  }

  document.getElementById("rv-corpo").addEventListener("click", function (ev) {
    if (!(RV.tipo === "completa" && GC)) return;
    var tc = ev.target.closest("[data-tical],[data-tical-nav]");
    if (tc) { leggi(); var s0 = gcSt(); if (tc.dataset.tical) { if (s0) { window.tiCal.tocca(s0, tc.dataset.tical); GC.data = s0.scelti[0]; } else GC.data = tc.dataset.tical; } else GC.calYm = window.tiCal.sposta(GC.calYm || GC.data.slice(0, 7), +tc.dataset.ticalNav); modulo(); return; }
    var tw = ev.target.closest("[data-tical-sett],[data-tical-uno]"), s1 = tw && gcSt();
    if (s1) { leggi(); if (!s1.scelti.length) { s1.scelti = [GC.data]; s1.ultimo = GC.data; } if (tw.dataset.ticalSett) window.tiCal.settimana(s1, oggi()); else window.tiCal.uno(s1); GC.data = s1.scelti[0]; modulo(); return; }
    var b = ev.target.closest("[data-gc]"); if (!b && !ev.target.closest("#gc-manda") && !ev.target.closest("#gc-salva")) return;
    leggi();
    if (ev.target.closest("#gc-manda")) { manda(); return; }
    if (ev.target.closest("#gc-salva")) { salvaBozza(); return; }
    var a = b.dataset.gc, i = +b.dataset.i;
    if (a === "intera" || a === "mezza") { GC.mezza = a === "mezza"; modulo(); return; }
    if (a === "posto") { GC.dove = b.dataset.p; modulo(); return; }
    if (a === "giorno") { GC.altroG = true; modulo(); return; }
    if (a === "foto") {
      scegli("image/*", true, function (l) {
        l.slice(0, MAX_FOTO - GC.foto.length).forEach(function (f) { GC.foto.unshift({ file: f, url: URL.createObjectURL(f) }); });
        GC.msg = ""; modulo();
      });
      return;
    }
    if (a === "bolla") {
      scegli("image/*,application/pdf", true, function (l) {
        l.slice(0, MAX_BOLLE - GC.bolle.length).forEach(function (f) {
          var pdf = f.type === "application/pdf" || /\.pdf$/i.test(f.name || "");
          GC.bolle.unshift({ file: f, url: pdf ? "" : URL.createObjectURL(f), nome: f.name, pdf: pdf });
        });
        GC.msg = ""; modulo();
      });
      return;
    }
    if (a === "spesa") { GC.spese.push({ importo: "", cosa: "" }); modulo(); var x = document.getElementById("gc-imp-" + (GC.spese.length - 1)); if (x) x.focus(); return; }
    if (a === "via-foto") { GC.foto.splice(i, 1); modulo(); return; }
    if (a === "via-bolla") { GC.bolle.splice(i, 1); modulo(); return; }
    if (a === "via-spesa") { GC.spese.splice(i, 1); modulo(); return; }
  });

  async function carica(file, cartella, comprimi) {
    var f = file, nome = file.name || "file";
    if (comprimi && typeof preparaFileUpload === "function") {
      var p = await preparaFileUpload(file);
      if (p.errore) throw new Error(p.errore);
      f = p.file; nome = p.nome || nome;
    }
    var safe = String(nome).replace(/[^a-zA-Z0-9._-]/g, "_").slice(-60);
    var path = MIO.impresaId + "/giornate/" + MIO.operatoreId + "/" + Date.now() + "_" + Math.floor(Math.random() * 100000) + "_" + safe;
    var up = await sb.storage.from("gestionale-foto").upload(path, f);
    if (up.error) throw new Error("file non caricato (" + up.error.message + ")");
    return { path: path, nome: nome, tipo: f.type || file.type || "" };
  }

  async function manda() {
    var sbagliato = "";
    var dove = RV.lavoro && typeof rvNomeLavoro === "function" ? rvNomeLavoro(RV.lavoro) : String(GC.dove || "").trim();
    var spese = [];
    GC.spese.forEach(function (s) {
      var vuota = !String(s.importo || "").trim() && !String(s.cosa || "").trim();
      if (vuota) return;
      var n = numero(s.importo);
      if (!(n > 0) || n > 100000) { sbagliato = sbagliato || "Una spesa non ha un importo giusto (es. 12,50)."; return; }
      spese.push({ importo: Math.round(n * 100) / 100, cosa: String(s.cosa || "").trim().slice(0, 200) || "Spesa" });
    });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(GC.data)) sbagliato = "Scegli il giorno.";
    else if (GC.data > oggi()) sbagliato = "Il giorno non può essere nel futuro.";
    else if (!dove) sbagliato = "Scrivi in quale cantiere hai lavorato.";
    if (!sbagliato && GC.solo && !spese.length && !GC.bolle.length && !(GC.gia && GC.gia.bolle.length)) sbagliato = "Fai la foto o scrivi una spesa.";
    if (sbagliato) { GC.msg = sbagliato; GC.k = "err"; modulo(); return; }
    if (!MIO || !MIO.impresaId || !MIO.operatoreId) { GC.msg = "Non sei collegato a una squadra: chiedi al capo di rimandarti l'invito."; GC.k = "err"; modulo(); return; }

    GC.invio = true; GC.msg = ""; modulo();
    try {
      var foto = [], bolle = [];
      for (var i = GC.foto.length - 1; i >= 0; i--) foto.push(GC.foto[i].su || (GC.foto[i].su = await carica(GC.foto[i].file, "foto", true)));   /* gia' su al tentativo prima: non si rifa' */
      for (var j = GC.bolle.length - 1; j >= 0; j--) bolle.push(GC.bolle[j].su || (GC.bolle[j].su = await carica(GC.bolle[j].file, "bolle", !GC.bolle[j].pdf)));
      var riga = {
        user_id: MIO.impresaId, operatore_id: MIO.operatoreId,
        lavoro_id: RV.lavoro ? RV.lavoro.id : null,
        data: GC.data, dove: dove.slice(0, 120), cosa: String(GC.cosa || "").trim().slice(0, 2000) || null,
        extra: Object.assign(GC.solo ? { solo_spese: true } : GC.mezza ? { ore: 4 } : {}, { spese: spese, foto: (GC.gia ? GC.gia.foto : []).concat(foto), bolle: (GC.gia ? GC.gia.bolle : []).concat(bolle) })
      };
      var r;
      if (GC.propId) { riga.stato = "da_vedere"; r = await sb.from("gest_giornate_proposte").update(riga).eq("id", GC.propId).select("id"); }
      else {
        /* 19 dic 2026: piu' giorni = una giornata per giorno; foto, spese e bolle solo sul primo */
        var gg = (gcSt() && GC.st.scelti.length > 1) ? GC.st.scelti.filter(function (d) { return d <= oggi(); }) : [GC.data];
        var righe = gg.map(function (d, k) { var x = Object.assign({}, riga, { data: d }); if (k) x.extra = Object.assign(GC.mezza ? { ore: 4 } : {}, { spese: [], foto: [], bolle: [] }); return x; });
        r = await sb.from("gest_giornate_proposte").insert(righe).select("id");
        if (!r.error && r.data && r.data.length !== righe.length) r = { error: { message: "arrivate " + r.data.length + " su " + righe.length } };
        GC.nGiorni = gg.length;
      }
      if (r.error || !r.data || !r.data.length) throw new Error((r.error && r.error.message) || "non arrivata");
    } catch (err) {
      GC.invio = false; GC.msg = "Non mandata: " + err.message + ". Riprova: quello che hai scritto è ancora qui."; GC.k = "err"; modulo();
      return;
    }
    /* anche quando corregge: il server avvisa il capo solo se l'aveva scartata */
    if (window.avvSquadra) window.avvSquadra.suona("giornata", r.data[0].id);
    if (!RV.lavoro) postoTieni(dove);
    var pezzi = [];
    if (GC.foto.length) pezzi.push(GC.foto.length + " foto");
    if (spese.length) pezzi.push(spese.length === 1 ? "1 spesa" : spese.length + " spese");
    if (GC.bolle.length) pezzi.push(GC.bolle.length === 1 ? "1 bolla" : GC.bolle.length + " bolle");
    var nG = GC.nGiorni || 1, bz = GC.bozzaId, eraSolo = GC.solo; GC = null;
    if (bz) bozzaVia(bz);
    if (typeof rvChiudi === "function") rvChiudi();
    try { if (window.mgSegnatiAzzera) window.mgSegnatiAzzera(); if (window.mgRidisegna) window.mgRidisegna(); if (window.opSpeseMese) window.opSpeseMese(); } catch (x) {}
    var tit = eraSolo ? "Spese mandate al capo" : nG > 1 ? nG + " giornate mandate al capo" : "Mandata al capo";
    if (typeof window.tiSpunta === "function") window.tiSpunta(tit, pezzi.length ? { sotto: "Con " + pezzi.join(", ") } : null);
    else if (typeof toast === "function") toast(tit + (pezzi.length ? ", con " + pezzi.join(", ") : ""));

  }

  /* 28 nov 2026 — «Salva per dopo»: la giornata resta sul telefono (foto e
     bolle comprese) finche' l'operaio non la manda. Sta in IndexedDB, che
     tiene anche i file; nel database non va niente finche' non si manda. */
  function bozzeDb() {
    return new Promise(function (ok, no) {
      var r = indexedDB.open("ti-giornate-bozze", 1);
      r.onupgradeneeded = function () { r.result.createObjectStore("bozze", { keyPath: "id" }); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); };
    });
  }
  function bozzeTx(modo, fn) {
    return bozzeDb().then(function (db) {
      return new Promise(function (ok, no) {
        var t = db.transaction("bozze", modo), st = t.objectStore("bozze"), res = fn(st);
        t.oncomplete = function () { ok(res && res.result !== undefined ? res.result : res); };
        t.onerror = function () { no(t.error); };
      });
    });
  }
  function chi() { return (MIO && (MIO.uid || "")) + "|" + (MIO && MIO.impresaId || ""); }
  async function salvaBozza() {
    leggi();
    var id = GC.bozzaId || ("b" + Date.now());
    var riga = {
      id: id, chi: chi(), salvata: Date.now(), data: GC.data, dove: GC.dove || "", cosa: GC.cosa || "", mezza: !!GC.mezza, solo: !!GC.solo,
      lavoroId: RV.lavoro ? RV.lavoro.id : null,
      lavoroNome: RV.lavoro && typeof rvNomeLavoro === "function" ? rvNomeLavoro(RV.lavoro) : "",
      spese: GC.spese.map(function (x) { return { importo: x.importo, cosa: x.cosa }; }),
      foto: GC.foto.map(function (f) { return { blob: f.file, nome: f.file && f.file.name || "foto.jpg" }; }),
      bolle: GC.bolle.map(function (f) { return { blob: f.file, nome: f.nome || "bolla", pdf: !!f.pdf }; })
    };
    try { await bozzeTx("readwrite", function (st) { return st.put(riga); }); }
    catch (err) { GC.msg = "Non salvata sul telefono: " + (err && err.message || "spazio pieno") + "."; GC.k = "err"; modulo(); return; }
    if (!RV.lavoro) postoTieni(GC.dove);
    GC = null;
    if (typeof rvChiudi === "function") rvChiudi();
    if (typeof window.tiSpunta === "function") window.tiSpunta("Salvata sul telefono", { sotto: "La trovi in Le mie giornate → Da mandare" });
    else if (typeof toast === "function") toast("Salvata: la trovi in Le mie giornate → Da mandare");
    if (window.opBozzeDisegna) window.opBozzeDisegna();
  }
  function bozzaVia(id) { return bozzeTx("readwrite", function (st) { return st.delete(id); }).catch(function () {}).then(function () { if (window.opBozzeDisegna) window.opBozzeDisegna(); }); }
  function bozzeLista() {
    return bozzeTx("readonly", function (st) { return st.getAll(); })
      .then(function (l) { var c = chi(); return (l || []).filter(function (x) { return x.chi === c; }).sort(function (a, b) { return b.salvata - a.salvata; }); })
      .catch(function () { return []; });
  }
  async function bozzaApri(id) {
    var l = await bozzeLista(), z = l.filter(function (x) { return x.id === id; })[0]; if (!z) return;
    if (typeof rvApri !== "function") return;
    rvApri();
    GC = nuovo(z.cosa); GC.mezza = !!z.mezza; GC.solo = !!z.solo; GC.bozzaId = z.id; GC.data = z.data || GC.data; GC.dove = z.dove || "";
    GC.spese = (z.spese || []).map(function (x) { return { importo: x.importo, cosa: x.cosa }; });
    GC.foto = (z.foto || []).filter(function (f) { return f.blob; }).map(function (f) { var file = f.blob instanceof File ? f.blob : new File([f.blob], f.nome || "foto.jpg", { type: f.blob.type || "image/jpeg" }); return { file: file, url: URL.createObjectURL(file) }; });
    GC.bolle = (z.bolle || []).filter(function (f) { return f.blob; }).map(function (f) { var file = f.blob instanceof File ? f.blob : new File([f.blob], f.nome || "bolla", { type: f.blob.type || "" }); return { file: file, url: f.pdf ? "" : URL.createObjectURL(file), nome: f.nome, pdf: !!f.pdf }; });
    RV.tipo = "completa";
    var lv = (typeof LAVORI !== "undefined" ? LAVORI : []).filter(function (x) { return String(x.id) === String(z.lavoroId); })[0];
    RV.lavoro = lv || null; RV.autoLavoro = !!lv; RV.passo = 3;
    if (!lv && z.lavoroNome && !GC.dove) GC.dove = z.lavoroNome;
    segnaEra();
    window.rvDisegna();
  }
  window.opBozze = { lista: bozzeLista, apri: bozzaApri, via: bozzaVia };

  /* 28 nov 2026 — correggere una giornata gia' mandata, finche' il capo non
     l'ha approvata: si riapre il modulo con quello che c'era; foto e bolle
     gia' mandate restano, se ne possono aggiungere altre */
  function propCorreggi(m) {
    if (!m || typeof rvApri !== "function") return;
    var x = m.extra || {};
    if (x.fatte_ore || x.fatte_spese) { if (typeof toast === "function") toast("Il capo la sta già approvando: scrivigli in chat."); return; }
    rvApri();
    GC = nuovo(m.cosa || ""); GC.solo = !!x.solo_spese; GC.mezza = +x.ore === 4; GC.propId = m.id; GC.data = m.data || GC.data; GC.dove = m.dove || "";
    GC.spese = (x.spese || []).map(function (s) { return { importo: String(s.importo).replace(".", ","), cosa: s.cosa || "" }; });
    GC.gia = { foto: x.foto || [], bolle: x.bolle || [] };
    RV.tipo = "completa";
    var lv = (typeof LAVORI !== "undefined" ? LAVORI : []).filter(function (l) { return String(l.id) === String(m.lavoro_id); })[0];
    RV.lavoro = lv || null; RV.autoLavoro = !!lv; RV.passo = 3;
    segnaEra();
    window.rvDisegna();
  }
  async function propButta(id) {
    var si = typeof window.tiChiedi === "function" ? await window.tiChiedi("Buttare via questa giornata mandata al capo?", { si: "Butta via", no: "Tienila", rosso: true }) : confirm("Buttare via questa giornata?");
    if (!si) return;
    var r = await sb.from("gest_giornate_proposte").delete().eq("id", id).select("id");
    if (r.error || !r.data || !r.data.length) { if (typeof toast === "function") toast("Non buttata: " + ((r.error && r.error.message) || "forse il capo l'ha già approvata")); return; }
    if (typeof toast === "function") toast("Giornata buttata via");
    try { if (window.mgSegnatiAzzera) window.mgSegnatiAzzera(); if (window.mgRidisegna) window.mgRidisegna(); if (window.opSpeseMese) window.opSpeseMese(); } catch (x) {}
  }
  window.opProposta = { correggi: propCorreggi, butta: propButta };

  /* la freccia «‹» rifà la schermata: prima si tiene quello che ha scritto */
  var ind = document.getElementById("rv-indietro");
  if (ind) ind.addEventListener("click", function (ev) {
    if (RV.tipo !== "completa") return;
    leggi();
    /* 23 dic 2026 — senza lavori da scegliere la «‹» girava a vuoto (3 → 2 → 3): qui si esce, o si torna alla prima */
    var senza = typeof rvLavori === "function" && !rvLavori().length;
    var sola = RV_TIPI.filter(function (t) { return puo(t.perm); }).length <= 1;
    var fine = GC && (GC.solo || (GC.propId && senza));
    if ((fine && (RV.passo === 2 || senza)) || (RV.passo === 3 && senza && sola)) { ev.stopImmediatePropagation(); rvEsci(false); return; }
    if (RV.passo === 3 && senza) RV.passo = 2;
  }, true);

  /* «Racconta la tua giornata» (Le mie giornate) e la voce di «Parla»
     portano qui: un posto solo per mandare la giornata al capo */
  /* «Spese e bolle», «+ Foto bolla», «+ Benzina»: solo scontrini, niente ore */
  window.opSoloSpese = function (cosa) { apri("", { cosa: cosa || "" }); };   /* pagina «Spese e bolle» */
  function apri(testo, solo, giorno) {
    if (typeof rvApri !== "function") return;
    rvApri();
    GC = nuovo(testo || "");
    if (solo) { GC.solo = true; GC.spese = [{ importo: "", cosa: solo.cosa }]; segnaEra(); }
    RV.tipo = "completa";
    if (giorno && giorno <= oggi()) GC.data = giorno;   /* 24 dic 2026: un giorno passato, dal calendario o da «Giorno dimenticato» */
    var uno = GC.data === oggi() && typeof rvUnicoDiOggi === "function" ? rvUnicoDiOggi() : null;
    if (uno) { RV.lavoro = uno; RV.passo = 3; RV.autoLavoro = true; } else { RV.lavoro = null; RV.passo = 2; RV.autoLavoro = false; }
    window.rvDisegna();
  }
  window.opGiornataCompleta = function (t, giorno) { apri(t, null, giorno); };
  window.mgRacconta = window.opGiornataCompleta;
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest && ev.target.closest('#mie-giornate [data-mg="racconta"]');
    if (!b) return;
    ev.stopPropagation(); ev.preventDefault();
    apri("");
  }, true);
})();
