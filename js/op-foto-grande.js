/* 23 dic 2026 — LE FOTO SI APRONO A TUTTO SCHERMO (app dell'operaio).
   Le foto del capo erano quadratini da un terzo di schermo e non si toccavano.
   Un tocco apre la foto intera; un altro tocco la ingrandisce; il dito a destra
   o a sinistra passa alla prossima dello stesso gruppo. Vale per: foto del
   lavoro, scheda Foto, chat col capo, preventivi, mezzi. */
(function () {
  "use strict";
  var DOVE = ".foto-grid img,.ch-img img,.op-pth img,.mz-foto.gr img,.gc-th img";
  var ov = null, L = [], n = 0, x0 = null, y0 = null, mosso = false;
  var css = document.createElement("style");
  css.textContent = DOVE + "{cursor:zoom-in}"
    + "#op-fg{position:fixed;inset:0;z-index:950;background:#000;display:flex;flex-direction:column}"
    + "#op-fg .fg-su{display:flex;align-items:center;justify-content:space-between;padding:calc(10px + env(safe-area-inset-top)) 12px 10px;color:#fff;font-size:20px;font-weight:800}"
    + "#op-fg button{display:flex;align-items:center;justify-content:center;gap:8px;min-width:60px;min-height:60px;border:2px solid #fff;border-radius:14px;background:#000;color:#fff;font:inherit;font-size:20px;font-weight:800;cursor:pointer;padding:0 18px}"
    + "#op-fg button svg{width:28px;height:28px}"
    + "#op-fg .fg-c{flex:1;min-height:0;overflow:auto;display:flex;-webkit-overflow-scrolling:touch}"
    + "#op-fg .fg-c img{margin:auto;max-width:100%;max-height:100%;object-fit:contain;display:block}"
    + "#op-fg.gr .fg-c img{max-width:none;max-height:none;width:260%;height:auto}"
    + "#op-fg .fg-giu{display:flex;gap:12px;padding:10px 12px calc(12px + env(safe-area-inset-bottom))}#op-fg .fg-giu button{flex:1}";
  document.head.appendChild(css);
  function sv(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>'; }

  function mostra() {
    ov.classList.remove("gr");
    var im = ov.querySelector(".fg-c img"); im.src = L[n];
    ov.querySelector(".fg-n").textContent = L.length > 1 ? (n + 1) + " di " + L.length : "";
  }
  function vai(d) { if (L.length < 2) return; n = (n + d + L.length) % L.length; mostra(); }
  function chiudi() { if (ov) { ov.remove(); ov = null; } }
  function apri(img) {
    var g = img.closest(".foto-grid,.gc-foto,.ch-fs") || img.parentNode;
    var tutte = Array.prototype.filter.call(g.querySelectorAll("img"), function (x) { return x.src; });
    if (tutte.indexOf(img) < 0) tutte = [img];
    L = tutte.map(function (x) { return x.src; }); n = tutte.indexOf(img);
    chiudi();
    ov = document.createElement("div"); ov.id = "op-fg"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Foto");
    ov.innerHTML = '<div class="fg-su"><button type="button" data-fg="x">' + sv("M19 12H5M12 19l-7-7 7-7") + 'Indietro</button><span class="fg-n"></span></div>'
      + '<div class="fg-c"><img alt="Foto grande"></div>'
      + (L.length > 1 ? '<div class="fg-giu"><button type="button" data-fg="-1" aria-label="Foto prima">' + sv("M15 5l-7 7 7 7") + '</button><button type="button" data-fg="1" aria-label="Foto dopo">' + sv("M9 5l7 7-7 7") + '</button></div>' : "");
    document.body.appendChild(ov); mostra();
    ov.addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-fg]");
      if (b) { var k = b.getAttribute("data-fg"); if (k === "x") chiudi(); else vai(+k); return; }
      if (ev.target.tagName === "IMG" && !mosso) {
        var c = ov.querySelector(".fg-c"), r = ev.target.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width, py = (ev.clientY - r.top) / r.height;
        if (ov.classList.toggle("gr")) { c.scrollLeft = px * c.scrollWidth - c.clientWidth / 2; c.scrollTop = py * c.scrollHeight - c.clientHeight / 2; }
      }
    });
    var c = ov.querySelector(".fg-c");
    c.addEventListener("touchstart", function (ev) { mosso = false; if (ev.touches.length > 1) { x0 = null; return; } x0 = ev.touches[0].clientX; y0 = ev.touches[0].clientY; }, { passive: true });
    c.addEventListener("touchend", function (ev) {
      if (x0 === null || !ov || ov.classList.contains("gr")) return;
      var dx = ev.changedTouches[0].clientX - x0, dy = ev.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { mosso = true; vai(dx < 0 ? 1 : -1); setTimeout(function () { mosso = false; }, 400); }
    }, { passive: true });
  }
  document.addEventListener("click", function (ev) {
    var im = ev.target.closest && ev.target.closest(DOVE); if (!im || !im.src) return;
    ev.preventDefault(); ev.stopPropagation(); apri(im);
  }, true);
  window.opFotoGrande = { aperta: function () { return !!ov; }, chiudi: chiudi };
})();
