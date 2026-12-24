/* =====================================================================
   op-oggi.js — «LE MIE GIORNATE», LA PARTE IN ALTO (24 dic 2026, foto
   approvate da Alex). Il pulsante arancione «Segna la giornata» non sta piu'
   nella prima pagina: qui dentro ci sono timbratura, «Come ieri», avviso della
   sera, la casella per raccontare la giornata e il «Giorno dimenticato».
   Il mese (calendario, giorni, elenco, PDF) resta in js/op-giornate.js.
   ⛔ Non rifa' niente: SPOSTA i pezzi veri (#tmb-card, #ci-btn, #rv-sotto).
      #btn-rapido resta nella pagina, nascosto: dice chi puo' segnare.
   GIORNO DIMENTICATO: lun-ven, niente feste, ultimi 14 giorni fino a ieri,
   e solo DOPO il primo giorno segnato (chi e' appena entrato non si assilla).
   Non conta se c'e' una giornata (anche scartata o salvata da mandare) o una
   richiesta di «Non lavoro». «Non c'era lavoro» resta solo su questo telefono.
   ===================================================================== */
(function () {
  "use strict";
  var DIM = "op_dimenticati_v1", G = [], SCART = 0, scelta = false, giro = 0;
  var MESI = ["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"];
  var GG = ["Domenica","Lunedì","Martedì","Mercoledì","Giovedì","Venerdì","Sabato"];
  function el(i) { return document.getElementById(i); }
  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function fa(n) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return iso(d); }
  function nome(g) { var d = new Date(g + "T12:00"); return GG[d.getDay()] + " " + d.getDate() + " " + MESI[d.getMonth()]; }
  function pronto() { return typeof MIO !== "undefined" && !!sb && MIO.impresaId && MIO.operatoreId && typeof puo === "function" && (puo("lavori") || puo("rapportini")); }
  function conAI() { return puo("rapportini") && typeof rvApri === "function"; }

  var css = "#oh-oggi{display:none}body.oh-sez-giornate #oh-oggi{display:block}"
    + ".og-c{background:#fff;border-radius:20px;padding:16px;margin:0 0 16px;box-shadow:0 1px 3px rgba(10,42,77,.08)}.og-c>h3{margin:0 0 12px;font-size:21px;color:#0a2a4d}"
    + "#og-oggi .tmb{margin:0;padding:0;border:0!important;box-shadow:none;background:none}#og-oggi .tmb-tit,#og-oggi .tmb-vuoto{display:none}"
    + "#og-oggi:not(:has(#tmb-card:not(.hidden))):not(:has(#ci-btn)):not(:has(.oas:not(.hidden))){display:none}"
    + "#og-ieri #ci-btn{display:flex!important;margin-top:12px}#og-oggi #rv-sotto:not(:empty){margin-top:12px}"
    + ".og-b{display:block;width:100%;box-sizing:border-box;margin-top:12px;padding:16px 10px;border:2px solid #1a3f7d;border-radius:16px;background:#fff;color:#1a3f7d;font:inherit;font-size:19px;font-weight:800;cursor:pointer}.og-b.p{background:#1a3f7d;color:#fff}"
    + "#og-dim{border:2px solid #f5820d}#og-dim p{margin:0;font-size:19px;line-height:1.4;color:#0b1220}#og-dim small{display:block;margin-top:12px;font-size:16px;color:#475569}.og-2{display:flex;gap:10px}.og-2 .og-b{flex:1;min-width:0}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function monta() {
    var b = el("oh-oggi"); if (b) return b;
    var va = el("view-agenda"); if (!va || !pronto()) return null;
    b = document.createElement("div"); b.id = "oh-oggi";
    b.innerHTML = '<div class="og-c" id="og-oggi"><h3 id="og-tit"></h3><div id="og-tmb"></div><div id="og-ieri"></div></div>'
      + '<div class="og-c" id="og-segna"><h3>Segna la giornata</h3><textarea id="oh-mg-testo" aria-label="Racconta la giornata" placeholder="Scrivi o detta: «Oggi a Campoloniano, 8 ore, rifatto il tetto»"></textarea>'
      + '<button type="button" id="oh-mg-ai" class="emilia-btn">Compila la giornata</button><button type="button" class="og-b" id="oh-mg-mano">Scrivila a mano, con foto e spese</button></div>'
      + '<div id="og-bozze"></div><div class="og-c" id="og-dim" style="display:none"></div>';
    var mg = el("mie-giornate"); if (mg && mg.parentNode === va) va.insertBefore(b, mg); else va.appendChild(b);
    if (el("tmb-card")) el("og-tmb").appendChild(el("tmb-card"));
    if (el("rv-sotto")) el("og-oggi").appendChild(el("rv-sotto"));
    b.addEventListener("click", clic);
    return b;
  }
  function clic(ev) {
    var x = ev.target.closest("button"); if (!x) return;
    var t = el("oh-mg-testo"), d = x.dataset.og;
    if (x.id === "oh-mg-mano") { window.opGiornataCompleta(t.value.trim()); t.value = ""; return; }
    if (x.id === "oh-mg-ai") {
      var testo = t.value.trim();
      if (!testo) { toast("Scrivi o detta prima com'è andata la giornata"); t.focus(); return; }
      racconta(testo); t.value = ""; return;
    }
    if (!d || !G.length) return;
    if (d === "segna") window.opGiornataCompleta("", G[0]);
    if (d === "no") { scelta = true; dim(); }
    if (d === "torna") { scelta = false; dim(); }
    if (d === "ferie") { scelta = false; dim(); window.opNonLavoro.vai(G[0]); }
    if (d === "niente") { var l = zitti(); l.push(G[0]); try { localStorage.setItem(DIM, JSON.stringify({ uid: MIO.uid, l: l.slice(-60) })); } catch (e) {} scelta = false; G.shift(); dim(); casa(); }
  }
  /* «Compila» e «Scrivi»: il racconto con l'AI; senza il permesso, la giornata a mano */
  function racconta(testo) {
    if (!conAI()) { window.opGiornataCompleta(testo || ""); return; }
    rvApri();
    setTimeout(function () { var v = document.querySelector('#rv-corpo [data-tipo="voce"]'); if (v) { if (testo) RV.detto = testo; v.click(); } else window.opGiornataCompleta(testo || ""); }, 60);   /* il testo PRIMA del tocco, se no la casella esce vuota */
  }
  function zitti() { try { var z = JSON.parse(localStorage.getItem(DIM) || "null"); return z && z.uid === MIO.uid ? z.l : []; } catch (e) { return []; } }
  function casa() { if (document.body.classList.contains("oh-casa") && window.opCasaDisegna) window.opCasaDisegna(); }

  function dim() {
    var c = el("og-dim"); if (!c) return;
    c.style.display = G.length ? "" : "none"; if (!G.length) { c.innerHTML = ""; return; }
    var nl = window.opNonLavoro && opNonLavoro.serve();
    c.innerHTML = '<h3>Giorno dimenticato</h3><p><b>' + nome(G[0]) + '</b>: non hai segnato niente.</p>'
      + (scelta ? (nl ? '<button type="button" class="og-b p" data-og="ferie">Ferie, permesso o malattia</button>' : '') + '<button type="button" class="og-b" data-og="niente">Non c\'era lavoro</button><button type="button" class="og-b" data-og="torna">Torna indietro</button>'
        : '<div class="og-2"><button type="button" class="og-b p" data-og="segna">Segnalo</button><button type="button" class="og-b" data-og="no">Non ho lavorato</button></div>')
      + (G.length > 1 && !scelta ? '<small>' + (G.length === 2 ? "Ce n'è un altro." : "Ce ne sono altri " + (G.length - 1) + ".") + '</small>' : '');
  }
  async function cerca() {
    if (!pronto() || !monta()) return;
    var mio = ++giro, da = fa(-30), r, p;
    try {
      r = await sb.rpc("gest_mie_giornate", { p_impresa: MIO.impresaId, p_da: da, p_a: fa(1) });
      p = await sb.from("gest_giornate_proposte").select("data,stato,extra").eq("user_id", MIO.impresaId).eq("membro_id", MIO.uid).gte("data", da).lte("data", fa(0));
    } catch (e) { return; }
    if (mio !== giro || !r || r.error || !p || p.error) return;   /* senza rete non si accusa nessuno */
    var P = (p.data || []).filter(function (x) { return !(x.extra && x.extra.solo_spese); }), C = {};
    (r.data || []).forEach(function (x) { C[x.data] = 1; });
    P.forEach(function (x) { C[x.data] = 1; });
    var bz = window.opBozze ? await window.opBozze.lista() : [];
    if (mio !== giro) return;
    bz.forEach(function (x) { if (!x.solo) C[x.data] = 1; });
    SCART = P.filter(function (x) { return x.stato === "scartata"; }).length;
    var primo = Object.keys(C).sort()[0], NL = window.opNonLavoro && opNonLavoro.serve() ? opNonLavoro.presi() : {}, Z = zitti(), out = [];
    if (primo && NL) for (var n = -1; n >= -14; n--) {
      var g = fa(n), d = new Date(g + "T12:00"), s = d.getDay();
      if (g <= primo || s === 0 || s === 6 || C[g] || NL[g] || Z.indexOf(g) >= 0 || window.tiCal.feste(d.getFullYear())[g]) continue;
      out.push(g);
    }
    if (out[0] !== G[0]) scelta = false;
    G = out; dim(); casa();
  }
  function apri() {
    if (!monta()) return;
    var d = new Date(); el("og-tit").textContent = "Oggi, " + nome(iso(d)).toLowerCase();
    el("oh-mg-ai").style.setProperty("display", conAI() ? "" : "none", "important");
    if (typeof tmbDisegna === "function") tmbDisegna();
    if (window.opComeIeri && opComeIeri.rifai) opComeIeri.rifai();
    dim(); cerca();
  }
  window.opOggi = { apri: apri, monta: monta, cerca: cerca, racconta: racconta, quanti: function () { return G.length + SCART; } };
  var _rid = window.mgRidisegna;
  window.mgRidisegna = function () { if (_rid) _rid(); cerca(); };
  var ov = el("rv-ov"); if (ov) new MutationObserver(function () { if (ov.classList.contains("hidden")) setTimeout(cerca, 900); }).observe(ov, { attributes: true, attributeFilter: ["class"] });
  document.addEventListener("visibilitychange", function () { if (!document.hidden && el("oh-oggi")) { if (document.body.classList.contains("oh-sez-giornate")) apri(); else cerca(); } });
})();
