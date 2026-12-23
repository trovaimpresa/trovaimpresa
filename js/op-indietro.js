/* 23 dic 2026 — LA FRECCIA INDIETRO DEL TELEFONO CHIUDE LA FINESTRA, NON L'APP.
   Prima, con «Segna la giornata», una foto o un lavoro aperto, la freccia
   indietro usciva dall'app e quello che si stava scrivendo spariva.
   Come funziona: quando c'e' qualcosa aperto sopra la pagina si mette un segno
   nella storia del browser ({opStrato:1}). La freccia consuma il segno e qui si
   chiude SOLO lo strato piu' alto, con lo stesso pulsante che toccherebbe lui
   (cosi' la domanda «Chiudere senza mandare?» resta).
   ⛔ Va caricato PRIMA di js/op-casa.js: il suo popstate deve arrivare dopo. */
(function () {
  "use strict";
  var salta = false;
  function id(x) { return document.getElementById(x); }
  function su(e) { return !!e && !e.hidden && !e.classList.contains("hidden") && getComputedStyle(e).display !== "none"; }
  function tocca(b) { return function () { b.click(); }; }

  /* lo strato piu' alto aperto adesso: torna la funzione che lo chiude, o null */
  function strato() {
    var t = id("tif-ov"), b;
    if (t && (b = t.querySelector(".tif-no") || t.querySelector(".tif-si"))) return tocca(b);
    if (window.opFotoGrande && window.opFotoGrande.aperta()) return window.opFotoGrande.chiudi;
    var g = id("gv-bolla");
    if (su(g) && (b = g.querySelector('[data-gv="chiudi"]'))) return tocca(b);
    var r = id("rv-ov");
    if (su(r)) { b = id("rv-indietro"); return tocca(su(b) ? b : id("rv-x")); }
    if (su(id("view-lavoro")) && su(id("app"))) return tocca(id("btn-back"));
    if (window.opCantiere && window.opCantiere.dentro() && su(id("oh-back"))) return tocca(id("oh-back"));   /* un lavoro aperto in «Cantiere» */
    if (window.opMezziDentro && window.opMezziDentro() && su(id("oh-back"))) return tocca(id("oh-back"));
    return null;
  }
  function segno() { return !!(history.state && history.state.opStrato); }
  function controlla() {
    if (salta) return;
    var s = strato();
    if (s && !segno()) history.pushState({ opStrato: 1 }, "", location.href);
    else if (!s && segno()) { salta = true; history.back(); }
  }
  window.addEventListener("popstate", function (ev) {
    if (salta) { salta = false; ev.stopImmediatePropagation(); setTimeout(controlla, 0); return; }
    var s = strato();
    if (s) { ev.stopImmediatePropagation(); s(); setTimeout(controlla, 60); return; }
    /* un segno rimasto sotto (la pagina e' cambiata mentre era aperto): si va oltre */
    if (segno()) { ev.stopImmediatePropagation(); history.back(); }
  });
  document.addEventListener("click", function () { setTimeout(controlla, 120); }, true);
  setInterval(controlla, 500);
  window.opStrato = strato;   /* per il banco */
})();
