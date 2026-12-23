/* =====================================================================
   12 dic 2026 — IL CALENDARIO DEL MESE (al posto della casella «Giorno»)
   Copiato dalla pagina personale «Giornate di cantiere» di Alex.
   Un posto solo per gestionale (Giornate) e app dell'operaio.
     tiCal.html({ym, scelto, segnati, max, nav})  -> HTML del calendario
       ym      "AAAA-MM" il mese da disegnare
       scelto  "AAAA-MM-GG" il giorno scelto (pieno arancio)
       segnati {"AAAA-MM-GG": "Wahid, Luis"} giorni gia' segnati (verdi col pallino)
       max     "AAAA-MM-GG" i giorni dopo non si toccano (app operaio: niente futuro)
       nav     true = frecce ‹ › proprie (data-tical-nav="-1|1")
     Ogni giorno e' <button data-tical="AAAA-MM-GG">: il clic lo gestisce chi lo usa.
   19 dic 2026 — PIU' GIORNI INSIEME (stesso lavoro, si scrive una volta):
       scelti  ["AAAA-MM-GG",...] i giorni scelti (al posto di «scelto»)
       multi   true = sotto il calendario «Tutta la settimana» (data-tical-sett)
               e, con piu' giorni, «Un giorno solo» (data-tical-uno)
     23 dic 2026 — «Non lavoro» (js/op-non-lavoro.js):
       nonLavoro {"AAAA-MM-GG":"ferie"} giorni azzurri; bloccati {"AAAA-MM-GG":1} non
       si toccano; leggenda:false e festeSotto:false tolgono le righe sotto
     tiCal.periodo(["AAAA-MM-GG",...]) -> «lun 28 – mer 30 dicembre»
     tiCal.tocca(st,d) / tiCal.settimana(st,max) / tiCal.uno(st) cambiano
     st={scelti:[],toccato:false,ultimo:""}: il primo tocco sostituisce il
     giorno di partenza, i tocchi dopo aggiungono o tolgono.
   Oggi: bordo arancio grosso + «oggi». Domeniche e feste: rosse, elenco sotto.
   ===================================================================== */
(function () {
  if (window.tiCal) return;
  var MESI = ["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"];
  var GG = ["dom","lun","mar","mer","gio","ven","sab"];
  function ymd(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function data(iso) { var d = new Date(iso + "T12:00"); return GG[d.getDay()] + " " + d.getDate() + " " + MESI[d.getMonth()] + " " + d.getFullYear(); }
  function pasqua(y) { var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; return new Date(y, Math.floor(n / 31) - 1, (n % 31) + 1); }
  /* feste nazionali (il gestionale lo usano imprese di tutta Italia: niente patrono di una citta') */
  function feste(y) {
    var f = {}, add = function (dt, n) { f[ymd(dt)] = n; }, p = pasqua(y);
    add(new Date(y, 0, 1), "Capodanno"); add(new Date(y, 0, 6), "Epifania"); add(p, "Pasqua"); add(new Date(y, p.getMonth(), p.getDate() + 1), "Pasquetta");
    add(new Date(y, 3, 25), "Festa della Liberazione"); add(new Date(y, 4, 1), "Festa del lavoro"); add(new Date(y, 5, 2), "Festa della Repubblica");
    add(new Date(y, 7, 15), "Ferragosto"); add(new Date(y, 10, 1), "Ognissanti"); add(new Date(y, 11, 8), "Immacolata");
    add(new Date(y, 11, 25), "Natale"); add(new Date(y, 11, 26), "Santo Stefano");
    return f;
  }
  var css = ""
    + ".tical{display:flex;flex-direction:column;gap:10px;width:100%;max-width:680px}"
    + ".tical-lab{font-size:14px;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:.04em}"
    + ".tical-nav{display:flex;align-items:center;gap:10px}"
    + ".tical-nav b{flex:1;font-size:20px;text-transform:capitalize;color:#0f172a}"
    + ".tical-nav button{width:44px;height:44px;border-radius:10px;border:1px solid #e2e8f0;background:#fff;font-size:22px;cursor:pointer;color:#0f172a}"
    + ".tical-box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;padding:8px}"
    + ".tical-h,.tical-g{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px}"
    + ".tical-h{margin-bottom:6px}"
    + ".tical-h span{text-align:center;font-weight:700;font-size:14px;color:#475569;text-transform:uppercase}"
    + ".tical-h span.fest{color:#dc2626}"
    + ".tical .cg{position:relative;aspect-ratio:1/1;min-height:44px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#fff;border:2px solid #e2e8f0;border-radius:12px;font:inherit;font-weight:800;font-size:20px;font-variant-numeric:tabular-nums;padding:0;line-height:1;color:#0f172a;cursor:pointer}"
    + ".tical .cg.fest{color:#dc2626}"
    + ".tical .cg.fatto{background:#dcfce7;border-color:#86efac;color:#15803d}"
    + ".tical .cg.nl{background:#e3edff;border-color:#8fb4f5;color:#0b4fc0}.tical .cg.nl:disabled{opacity:1}"
    + ".tical .cg i{position:absolute;top:5px;right:5px;width:8px;height:8px;border-radius:50%;background:currentColor}"
    + ".tical .cg small{font-size:14px;font-weight:700;text-transform:lowercase;letter-spacing:0;margin-top:2px;line-height:1}"
    + ".tical .cg.oggi{border:4px solid #ff8800;box-shadow:0 0 0 3px #ffedd5}"
    + ".tical .cg.scelto{background:#ff8800;border-color:#ff8800;color:#fff}"
    + ".tical .cg:disabled{opacity:.35;cursor:default}"
    + ".tical-leg{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:15px;color:#475569}"
    + ".tical-leg span{display:flex;align-items:center;gap:6px}"
    + ".tical-leg i{width:18px;height:18px;border-radius:5px;display:inline-block;box-sizing:border-box}"
    + ".tical-leg .l-oggi{border:3px solid #ff8800}.tical-leg .l-fatto{background:#dcfce7;border:2px solid #15803d}.tical-leg .l-fest{background:#fff;border:2px solid #dc2626}"
    + ".tical-feste{display:flex;flex-direction:column;gap:2px;font-size:16px;color:#dc2626}"
    + ".tical-feste b{display:inline-block;min-width:26px}"
    + ".tical-sel{font-size:17px;color:#0f172a}.tical-sel b{text-transform:capitalize}"
    + ".tical-ok{color:#15803d;font-weight:700}"
    + ".tical-az{display:flex;flex-wrap:wrap;gap:8px}"
    + ".tical-az button{min-height:44px;padding:10px 14px;border-radius:10px;border:1px solid #e2e8f0;background:#fff;font:inherit;font-size:16px;font-weight:700;color:#0f172a;cursor:pointer}"
    + ".tical-gia{display:block;color:#dc2626;font-weight:700;margin-top:4px}"
    + "@media (min-width:900px){.tical .cg{font-size:23px}}";
  var st = document.createElement("style"); st.id = "tical-css"; st.textContent = css; document.head.appendChild(st);

  function html(o) {
    o = o || {};
    var oggi = ymd(new Date()), ym = o.ym || oggi.slice(0, 7), sc = (o.scelti && o.scelti.length) ? o.scelti.slice().sort() : (o.scelto ? [o.scelto] : []), scelto = sc[0] || "", segn = o.segnati || {}, NL = o.nonLavoro || {}, BL = o.bloccati || {}, max = o.max || "";
    var p = ym.split("-").map(Number), y = p[0], m = p[1], FE = feste(y);
    var nG = new Date(y, m, 0).getDate(), off = (new Date(y, m - 1, 1).getDay() + 6) % 7, c = "";
    for (var i = 0; i < off; i++) c += "<span></span>";
    for (var d = 1; d <= nG; d++) {
      var iso = ym + "-" + String(d).padStart(2, "0"), dom = (off + d - 1) % 7 === 6, fa = !!segn[iso], dopo = (max && iso > max) || !!BL[iso];
      var cl = ["cg"]; if (dom || FE[iso]) cl.push("fest"); if (fa) cl.push("fatto"); if (NL[iso]) cl.push("nl"); if (iso === oggi) cl.push("oggi"); if (sc.indexOf(iso) >= 0) cl.push("scelto");
      var lab = data(iso) + (iso === oggi ? ", oggi" : "") + (FE[iso] ? ", " + FE[iso] : "") + (fa ? ", già segnata" : "") + (NL[iso] ? ", non lavoro: " + NL[iso] : "");
      c += '<button type="button" class="' + cl.join(" ") + '" data-tical="' + iso + '" aria-pressed="' + (sc.indexOf(iso) >= 0) + '" aria-label="' + esc(lab) + '"' + (dopo ? " disabled" : "") + ">" + d + (iso === oggi ? "<small>oggi</small>" : "") + (fa ? "<i></i>" : "") + "</button>";
    }
    var fm = Object.keys(FE).filter(function (k) { return k.slice(0, 7) === ym; }).sort();
    var gia = scelto && segn[scelto];
    var giaD = sc.filter(function (k) { return !!segn[k]; });
    return '<div class="tical">'
      + (o.nav ? '<div class="tical-nav"><button type="button" data-tical-nav="-1" aria-label="Mese prima">‹</button><b>' + esc(MESI[m - 1] + " " + y) + '</b><button type="button" data-tical-nav="1" aria-label="Mese dopo">›</button></div>' : '<div class="tical-lab">' + (o.multi ? "Giorno — tocca anche più giorni" : "Giorno") + '</div>')
      + '<div class="tical-box"><div class="tical-h">' + ["lun","mar","mer","gio","ven","sab","dom"].map(function (g, i) { return "<span" + (i === 6 ? ' class="fest"' : "") + ">" + g + "</span>"; }).join("") + '</div><div class="tical-g">' + c + "</div></div>"
      + (o.leggenda === false ? "" : '<div class="tical-leg"><span><i class="l-oggi"></i>Oggi</span><span><i class="l-fatto"></i>Già segnata</span><span><i class="l-fest"></i>Domenica e feste</span></div>')
      + (fm.length && o.festeSotto !== false ? '<div class="tical-feste">' + fm.map(function (k) { return "<span><b>" + (+k.slice(8)) + "</b> " + esc(FE[k]) + "</span>"; }).join("") + "</div>" : "")
      + (sc.length > 1
        ? '<div class="tical-sel">Scelti <strong>' + sc.length + " giorni</strong>: " + esc(sc.map(corto).join(", "))
          + (giaD.length ? '<span class="tical-gia">⚠ Già segnati: ' + giaD.map(function (k) { return +k.slice(8); }).join(", ") + "</span>" : "") + "</div>"
        : (scelto ? '<div class="tical-sel">Scelto: <b>' + esc(data(scelto)) + "</b>" + (gia ? ' <span class="tical-ok">✔ già segnata' + (gia === true || gia === 1 ? "" : ": " + esc(gia)) + "</span>" : "") + "</div>" : ""))
      + (o.multi ? '<div class="tical-az"><button type="button" data-tical-sett="1">📅 Tutta la settimana (lun–ven)</button>' + (sc.length > 1 ? '<button type="button" data-tical-uno="1">↺ Un giorno solo</button>' : "") + "</div>" : "")
      + "</div>";
  }
  function sposta(ym, n) { var p = ym.split("-").map(Number), y = p[0], m = p[1] + n; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } return y + "-" + String(m).padStart(2, "0"); }
  function corto(iso) { var d = new Date(iso + "T12:00"); return GG[d.getDay()] + " " + d.getDate(); }
  /* 19 dic 2026 — piu' giorni scelti: st = {scelti:[], toccato:false, ultimo:""} */
  function metti(st, a) { var u = {}; st.scelti = a.filter(function (x) { if (u[x]) return false; u[x] = 1; return true; }).sort(); }
  function tocca(st, d) {
    if (!st.toccato) { st.toccato = true; metti(st, [d]); }
    else if (st.scelti.indexOf(d) >= 0) { if (st.scelti.length > 1) metti(st, st.scelti.filter(function (x) { return x !== d; })); }
    else metti(st, st.scelti.concat([d]));
    st.ultimo = d; return st;
  }
  function settimana(st, max) {
    var base = st.ultimo || st.scelti[0] || ymd(new Date()), d = new Date(base + "T12:00");
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    var FE = feste(d.getFullYear()), out = [];
    for (var k = 0; k < 5; k++) { var iso = ymd(d); if (!FE[iso] && !(max && iso > max)) out.push(iso); d.setDate(d.getDate() + 1); }
    st.toccato = true; metti(st, out.length ? out : [base]); if (!st.ultimo) st.ultimo = base; return st;
  }
  /* giorni -> parole: quelli di fila insieme, il mese una volta sola se e' lo stesso */
  function periodo(gg) {
    var g = (gg || []).slice().sort(), f = [];
    g.forEach(function (d) { var u = f[f.length - 1]; if (u) { var x = new Date(u[1] + "T12:00"); x.setDate(x.getDate() + 1); if (ymd(x) === d) { u[1] = d; return; } } f.push([d, d]); });
    var mese = function (d) { return " " + MESI[+d.slice(5, 7) - 1]; };
    return f.map(function (u, i) {
      var dopo = f[i + 1], fine = !dopo || dopo[0].slice(0, 7) !== u[1].slice(0, 7);
      return corto(u[0]) + (u[0] === u[1] ? "" : (u[0].slice(0, 7) === u[1].slice(0, 7) ? "" : mese(u[0])) + " – " + corto(u[1])) + (fine || (dopo && dopo[0].slice(0, 7) !== dopo[1].slice(0, 7)) ? mese(u[1]) : "");
    }).join(", ");
  }
  function uno(st) { metti(st, [st.ultimo || st.scelti[0] || ymd(new Date())]); return st; }
  window.tiCal = { html: html, periodo: periodo, feste: feste, pasqua: pasqua, oggi: function () { return ymd(new Date()); }, sposta: sposta, tocca: tocca, settimana: settimana, uno: uno };

})();
