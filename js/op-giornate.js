/* =====================================================================
   App operaio — LE MIE GIORNATE — 3 novembre 2026

   L'operaio vede quanti giorni ha lavorato nel mese e dove: le stesse
   righe che il capo vede nella sezione «Giornate» del gestionale
   (gest_ore + gest_rapportini). Per segnare la giornata usa il pulsante
   che c'era gia', «Segna la giornata» (rvApri): niente strada nuova.

   ⛔ Vede SOLO le sue ore: le legge da gest_mie_giornate() (sql/
      gest-mie-giornate.sql), che restituisce solo le righe dell'operaio
      collegato. 3 nov 2026, deciso con Alessio: basta il permesso «Lavori»;
      «Rapportini» serve solo per il pulsante «Segna la giornata».
   ⛔ La nota del capo la vede solo se il rapportino l'ha scritto lui
      (regola gest_rapportini_team_read): se no si vede solo il cantiere.
   ===================================================================== */
(function () {
  var MESI = ["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"];
  var GG = ["dom","lun","mar","mer","gio","ven","sab"];
  var mese = null, gira = false;
  var racconta = null;   /* {data, dove, cosa, msg} il modulo «Racconta la tua giornata» aperto */

  function ym(d){ return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0"); }
  function sposta(m,n){ var p=m.split("-").map(Number); var y=p[0], mm=p[1]+n; if(mm<1){mm=12;y--;} if(mm>12){mm=1;y++;} return y+"-"+String(mm).padStart(2,"0"); }
  function nomeMese(m){ var p=m.split("-"); var t=MESI[+p[1]-1]; return t.charAt(0).toUpperCase()+t.slice(1)+" "+p[0]; }
  function giorno(iso){ var d=new Date(iso+"T12:00"); var t=GG[d.getDay()]+" "+d.getDate()+" "+MESI[d.getMonth()]; return t.charAt(0).toUpperCase()+t.slice(1); }
  function e(s){ return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];}); }

  var css = ""
    + "#mie-giornate .mg-mese{display:flex;align-items:center;gap:10px;margin:6px 0 12px}"
    + "#mie-giornate .mg-mese b{flex:1;font-size:22px}"
    + "#mie-giornate .mg-mese button{width:44px;height:44px;border-radius:10px;border:1px solid var(--line);background:#fff;font-size:22px;cursor:pointer}"
    + "#mie-giornate .mg-tot{display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;background:var(--green-l);border-radius:14px;padding:16px;margin:16px 0 12px}#mie-giornate .mg-tot>span{grid-column:1/-1}"
    + "#mg-cal .mc-g{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}#mg-cal .mc-g i{font-style:normal;text-align:center;font-size:15px;font-weight:700;color:#374151;padding:2px 0 4px}"
    + "html body #mg-cal .mc-g button{width:100%;min-width:0!important;min-height:48px;box-sizing:border-box;padding:0;border:2px solid #d5dce6;border-radius:11px;background:#fff;font:inherit;font-size:19px;font-weight:800;color:#0b1220;cursor:pointer}html body #mg-cal .mc-g button.f{color:#6b7280}html body #mg-cal .mc-g button:disabled{color:#a3abb7;border-color:#eceff3;cursor:default}"
    + "html body #mg-cal .mc-g button.ok{background:#dcf3e3;border-color:#1c7a43;color:#0b1220}html body #mg-cal .mc-g button.at{background:#fff1e0;border-color:#f5820d;color:#0b1220}html body #mg-cal .mc-g button.no{background:#fdeaea;border-color:#c62828;color:#0b1220}html body #mg-cal .mc-g button.nl{background:#e3edff;border-color:#5b8def;color:#0b1220;opacity:1}html body #mg-cal .mc-g button.og{box-shadow:0 0 0 3px #1a3f7d}"
    + "#mg-cal .mc-l{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:12px;font-size:16px;color:#1f2937}#mg-cal .mc-l span{display:flex;align-items:center;gap:6px}#mg-cal .mc-l i{width:16px;height:16px;border-radius:5px;border:2px solid;box-sizing:border-box}#mg-cal .mc-l .ok{background:#dcf3e3;border-color:#1c7a43}#mg-cal .mc-l .at{background:#fff1e0;border-color:#f5820d}#mg-cal .mc-l .no{background:#fdeaea;border-color:#c62828}#mg-cal .mc-l .nl{background:#e3edff;border-color:#5b8def}"
    + "#mie-giornate .mg-tot span{display:block;font-size:16px;color:var(--muted)}"
    + "#mie-giornate .mg-tot b{display:block;font-size:40px;line-height:1.1}"
    + "#mie-giornate .mg-r{border-top:1px solid var(--line);padding:10px 0}"
    + "#mie-giornate .mg-r small{display:block;font-size:15px;color:var(--muted);font-weight:bold}"
    + "#mie-giornate .mg-r div{font-size:17px;overflow-wrap:anywhere}"
    + "#mie-giornate .mg-r .mg-tmb{font-size:16px;font-weight:bold;color:#1b5e20;margin-top:3px}"
    + "#mie-giornate .mg-tot .mg-ore-t{margin-top:6px;font-weight:bold;color:#1b5e20}"
    + "#mie-giornate .mg-r.mg-qui{outline:3px solid #1a3f7d;outline-offset:6px;border-radius:8px;border-top-color:transparent;margin:14px 0}#mie-giornate .mg-r.mg-qui.no{outline-color:#b42318}"
    + "#mie-giornate .mg-r .mg-perche{color:#991B1B;font-weight:bold;margin-top:4px}"
    + "#mie-giornate .mg-vuoto{color:var(--muted);font-size:16px;padding:6px 0}"
    + "#mie-giornate .mg-att{display:inline-block;font-size:14px;font-weight:bold;border-radius:6px;padding:2px 8px;margin-left:6px;background:#FEF3C7;color:#92400E}"
    + "#mie-giornate .mg-att.no{background:#FEE2E2;color:#991B1B}"
    + "#mie-giornate .mg-form{display:flex;flex-direction:column;gap:12px;background:#F8FAFC;border:1.5px solid var(--line);border-radius:14px;padding:16px;margin-top:12px}"
    + "#mie-giornate .mg-form label{font-size:15px;font-weight:bold;color:var(--muted)}"
    + "#mie-giornate .mg-form input,#mie-giornate .mg-form textarea{display:block;width:100%;box-sizing:border-box;font:inherit;font-size:17px;padding:12px;border:1.5px solid var(--line);border-radius:10px;margin-top:4px;background:#fff}"
    + "#mie-giornate .mg-form textarea{min-height:100px;resize:vertical}"
    + "#mie-giornate .mg-msg{font-size:16px}#mie-giornate .mg-msg.err{color:#DC2626}#mie-giornate .mg-msg.ok{color:#16A34A}"
    + "#mie-giornate .mg-due{display:flex;gap:10px;flex-wrap:wrap}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function pannello(){
    var p = document.getElementById("mie-giornate");
    if (p) return p;
    /* 7 nov 2026 — collaudo della semplicita' (ok di Alex): «Le mie giornate»
       sta IN FONDO, dopo le schede (Lavori, Foto…). Prima stava subito sotto
       «Segna la giornata» e i lavori di oggi finivano a 1.100 px. */
    var dopo = document.getElementById("op-p-archivio") || document.getElementById("btn-rapido");
    if (!dopo || !dopo.parentNode) return null;
    p = document.createElement("div");
    p.className = "panel hidden"; p.id = "mie-giornate";
    dopo.parentNode.appendChild(p);
    p.addEventListener("click", function (ev) {
      var b = ev.target.closest("button"); if (!b) return;
      if (b.dataset.tical && racconta) { leggiModulo(); window.tiCal.tocca(racconta.st, b.dataset.tical); racconta.data = racconta.st.scelti[0]; disegna(); return; }
      /* 19 dic 2026 — piu' giorni insieme: «Tutta la settimana» / «Un giorno solo» */
      if ((b.dataset.ticalSett || b.dataset.ticalUno) && racconta) { leggiModulo(); if (!racconta.st.scelti.length) { racconta.st.scelti = [racconta.data]; racconta.st.ultimo = racconta.data; } if (b.dataset.ticalSett) window.tiCal.settimana(racconta.st, oggi()); else window.tiCal.uno(racconta.st); racconta.data = racconta.st.scelti[0]; disegna(); return; }
      if (b.dataset.ticalNav && racconta) { leggiModulo(); racconta.calYm = sposta(racconta.calYm || racconta.data.slice(0, 7), +b.dataset.ticalNav); disegna(); return; }
      if (b.dataset.mg === "prev" || b.dataset.mg === "next") { qui = ""; mese = sposta(mese, b.dataset.mg === "next" ? 1 : -1); disegna(); }
      if (b.dataset.g1) { var g1 = b.dataset.g1, c1 = CAL.st[g1];
        if (c1) { qui = g1; p.querySelectorAll(".mg-qui").forEach(function (x) { x.classList.remove("mg-qui", "no"); }); var r1 = segnaQui(); if (r1) r1.scrollIntoView({ behavior: "smooth", block: "center" }); }
        else if (typeof window.opGiornataCompleta === "function") window.opGiornataCompleta("", g1);
        return; }
      if (b.dataset.mg === "segna" && typeof rvApri === "function") rvApri();
      if (b.dataset.mg === "racconta") { apriRacconto(""); }
      if (b.dataset.mg === "annulla") { racconta = null; disegna(); }
      if (b.dataset.mg === "manda") { b.disabled = true; manda(); }
      if (b.dataset.mg === "corr" && window.opProposta) { window.opProposta.correggi(MG_MIE[b.dataset.id]); }
      if (b.dataset.mg === "butta" && window.opProposta) { window.opProposta.butta(b.dataset.id); }
    });
    return p;
  }

  /* 24 dic 2026 (foto approvate da Alex) — IL CALENDARIO COLORATO: verde approvata, arancio
     aspetta il capo, rosso da correggere, azzurro non lavoro. Un giorno segnato porta alla sua
     riga, uno vuoto apre la giornata di quel giorno. */
  var CAL = { mese: "", st: {} };
  function calendario() {
    var box = document.getElementById("mg-cal"); if (!box || !CAL.mese || !window.tiCal) return;
    var NL = window.opNonLavoro && opNonLavoro.presi ? opNonLavoro.presi() || {} : {}, q = CAL.mese.split("-").map(Number), og = oggi();
    var nG = new Date(q[0], q[1], 0).getDate(), off = (new Date(q[0], q[1] - 1, 1).getDay() + 6) % 7, FE = window.tiCal.feste(q[0]), usati = {};
    var NOMI = { ok: "approvata", at: "aspetta il capo", no: "da correggere", nl: "non lavoro" };
    var h = ["lun", "mar", "mer", "gio", "ven", "sab", "dom"].map(function (x) { return "<i>" + x + "</i>"; }).join("");
    for (var i = 0; i < off; i++) h += "<span></span>";
    for (var d = 1; d <= nG; d++) {
      var g = CAL.mese + "-" + String(d).padStart(2, "0"), s = CAL.st[g] || (NL[g] ? "nl" : ""), w = (off + d - 1) % 7; if (s) usati[s] = 1;
      h += '<button type="button" data-g1="' + g + '" class="' + s + (w > 4 || FE[g] ? " f" : "") + (g === og ? " og" : "") + '"' + (s === "nl" || (g > og && !s) ? " disabled" : "") + ' aria-label="' + e(giorno(g)) + (s ? ", " + (s === "nl" ? NL[g] : NOMI[s]) : "") + '">' + d + "</button>";
    }
    var leg = [["ok", "Approvata"], ["at", "Aspetta il capo"], ["no", "Da correggere"], ["nl", "Non lavoro"]].filter(function (x) { return usati[x[0]]; });
    box.innerHTML = '<div class="mc-g">' + h + "</div>" + (leg.length ? '<div class="mc-l">' + leg.map(function (x) { return '<span><i class="' + x[0] + '"></i>' + x[1] + "</span>"; }).join("") + "</div>" : "");
  }
  window.mgCalendario = calendario;

  var MG_MIE = {};
  /* 23 dic 2026 — scontrini mandati da soli: non sono una giornata di lavoro */
  function soloSp(m) { return !!(m && m.extra && m.extra.solo_spese); }
  /* 12 dic 2026 — i giorni gia' segnati dall'operaio, per il CALENDARIO (giorno -> true).
     Li usano «Racconta la tua giornata» qui e «La giornata completa» (window.mgSegnati). */
  var SEGN = {};
  async function segnati(m) {
    if (SEGN[m]) return SEGN[m];
    var pronto = (typeof sb !== "undefined") && sb && typeof MIO !== "undefined" && MIO.impresaId;
    if (!pronto) return {};
    var a = m + "-01", b = sposta(m, 1) + "-01", g = {};
    try {
      var r = await sb.rpc("gest_mie_giornate", { p_impresa: MIO.impresaId, p_da: a, p_a: b });
      (r.data || []).forEach(function (o) { g[o.data] = true; });
      if (MIO.uid) {
        var rp = await sb.from("gest_giornate_proposte").select("data,extra").eq("user_id", MIO.impresaId).eq("membro_id", MIO.uid).eq("stato", "da_vedere").gte("data", a).lt("data", b);
        (rp.data || []).forEach(function (o) { if (!soloSp(o)) g[o.data] = true; });
      }
    } catch (x) {}
    SEGN[m] = g; return g;
  }
  window.mgMese = function () { return mese || ym(new Date()); };

  /* 22 dic 2026 (Alex) — LE TIMBRATURE nelle giornate e nel PDF per il capo.
     giorno -> {t:"7:30 – 12:00, 13:00 – 17:00 · 8h 30m", min}. L'uscita dopo
     mezzanotte vale per il giorno dell'entrata. */
  function hm(d) { return d.getHours() + ":" + String(d.getMinutes()).padStart(2, "0"); }
  function hh(min) { return Math.floor(min / 60) + "h " + String(min % 60).padStart(2, "0") + "m"; }
  function gg(d) { return ym(d) + "-" + String(d.getDate()).padStart(2, "0"); }
  async function timbri(m) {
    var p = m.split("-").map(Number), da = new Date(p[0], p[1] - 1, 1), a = new Date(p[0], p[1], 1, 16), out = {};
    var r = await sb.from("gest_timbrature").select("tipo,quando,ora_telefono").eq("user_id", MIO.impresaId).eq("creato_da", MIO.operatoreId)
      .is("eliminato_il", null).gte("quando", da.toISOString()).lt("quando", a.toISOString()).order("quando", { ascending: true });
    if (r.error) return out;
    var L = (r.data || []).map(function (x) { return { tipo: x.tipo, d: new Date(x.ora_telefono || x.quando) }; }).sort(function (x, y) { return x.d - y.d; });
    var ap = null, metti = function (g, t, min) { if (g.slice(0, 7) !== m) return; var o = out[g] = out[g] || { p: [], min: 0 }; o.p.push(t); o.min += min; };
    var sola = function (d) { metti(gg(d), hm(d) + (gg(d) === oggi() ? " – adesso" : " – uscita non segnata"), 0); };
    L.forEach(function (x) {
      if (x.tipo === "entrata") { if (ap && gg(ap) !== gg(x.d)) sola(ap); if (!ap || gg(ap) !== gg(x.d)) ap = x.d; return; }
      if (ap && x.d - ap < 16 * 3600000) metti(gg(ap), hm(ap) + " – " + hm(x.d), Math.round((x.d - ap) / 60000));
      else { if (ap) sola(ap); metti(gg(x.d), "entrata non segnata – " + hm(x.d), 0); }
      ap = null;
    });
    if (ap) sola(ap);
    Object.keys(out).forEach(function (g) { out[g].t = out[g].p.join(", ") + (out[g].min ? " · " + hh(out[g].min) : ""); });
    return out;
  }
  window.mgSegnati = segnati;
  window.mgSegnatiAzzera = function () { SEGN = {}; };
  async function disegna(){
    var p = pannello(); if (!p) return;
    if (racconta && document.getElementById("mg-data")) leggiModulo();
    var pronto = (typeof sb !== "undefined") && sb && typeof MIO !== "undefined" && MIO.impresaId && MIO.operatoreId;
    var puoi = pronto && typeof puo === "function" && (puo("lavori") || puo("rapportini"));
    var scrive = puoi && puo("rapportini");
    p.classList.toggle("hidden", !puoi);
    if (!puoi || gira) return;
    gira = true;
    try {
      if (!mese) mese = ym(new Date());
      var a = mese + "-01", b = sposta(mese, 1) + "-01";
      var r = await sb.rpc("gest_mie_giornate", { p_impresa: MIO.impresaId, p_da: a, p_a: b });
      if (r.error) {
        /* 22 dic 2026 — senza rete sparivano anche le frecce del mese e i pulsanti: ora resta il mese, con la scritta */
        p.innerHTML = '<div class="label">Le mie giornate</div><div class="mg-mese"><button type="button" data-mg="prev" aria-label="Mese prima">‹</button><b>' + e(nomeMese(mese)) + '</b><button type="button" data-mg="next" aria-label="Mese dopo">›</button></div><div class="mg-vuoto">Manca la rete: non riesco a leggere le giornate.</div>'; return; }
      var ore = r.data || [];
      /* le giornate che ha mandato lui e che il capo non ha ancora approvato */
      var mie = [];
      if (MIO.uid) {
        var rp = await sb.from("gest_giornate_proposte").select("id,data,dove,cosa,stato,lavoro_id,extra")
          .eq("user_id", MIO.impresaId).eq("membro_id", MIO.uid)
          .in("stato", ["da_vedere", "scartata"]).gte("data", a).lt("data", b).order("data", { ascending: false });
        if (!rp.error) mie = rp.data || [];
      }
      var ids = ore.map(function (o) { return o.rapportino_id; }).filter(Boolean);
      var note = {};
      if (ids.length && scrive) {
        var rr = await sb.from("gest_rapportini").select("id,note").in("id", ids);
        (rr.data || []).forEach(function (x) { note[x.id] = x.note || ""; });
      }
      var giorni = {};
      ore.forEach(function (o) { giorni[o.data] = 1; });
      SEGN[mese] = {}; ore.forEach(function (o) { SEGN[mese][o.data] = true; }); mie.forEach(function (m) { if (m.stato === "da_vedere" && !soloSp(m)) SEGN[mese][m.data] = true; });
      var n = Object.keys(giorni).length;
      var T = scrive ? await timbri(mese) : {}, messo = {};
      var tmb = function (d) { if (!T[d] || messo[d]) return ""; messo[d] = 1; return '<div class="mg-tmb">Timbratura ' + e(T[d].t) + '</div>'; };
      var minT = Object.keys(T).reduce(function (s, d) { return s + T[d].min; }, 0);
      /* 24 dic 2026 — giorni e ore: approvate + quelle che aspettano (mezza = 4 ore, mai piu' di 8 al giorno finche' il capo non le guarda) */
      CAL = { mese: mese, st: {} };
      var oreA = 0, oreP = {};
      ore.forEach(function (o) { CAL.st[o.data] = "ok"; oreA += +o.ore || 0; });
      mie.forEach(function (m) { if (soloSp(m)) return; if (m.stato === "scartata") { CAL.st[m.data] = "no"; return; } if (CAL.st[m.data] !== "no") CAL.st[m.data] = "at"; oreP[m.data] = Math.min(8, (oreP[m.data] || 0) + (+(m.extra && m.extra.ore) || 8)); giorni[m.data] = 1; });
      n = Object.keys(giorni).length;
      var oreM = Math.round((oreA + Object.keys(oreP).reduce(function (s, d) { return s + oreP[d]; }, 0)) * 100) / 100;
      var attesa = mie.map(function (m) {
        /* 28 nov 2026 — finche' il capo non l'approva, si corregge o si butta */
        MG_MIE[m.id] = m;
        return { d: m.data, h: '<div class="mg-r"' + (soloSp(m) ? ' data-solo="1"' : '') + ' data-d="' + e(m.data) + '" data-g="' + e(giorno(m.data)) + '"><small>' + e(giorno(m.data)) + (m.stato === "scartata" ? '<span class="mg-att no">il capo l\'ha scartata</span>' : '<span class="mg-att">aspetta il capo</span>') + '</small><div>' + e(m.dove) + (soloSp(m) ? " — solo spese" : (m.cosa ? " — " + e(m.cosa) : "") + (m.extra && +m.extra.ore === 4 ? " (mezza giornata)" : "")) + '</div>' + (m.stato === "scartata" && m.extra && m.extra.motivo ? '<div class="mg-perche">' + (MIO.tipoStudio === "professionista" ? "Il titolare" : "Il capo") + ': «' + e(m.extra.motivo) + '»</div>' : "")
          + (m.stato === "scartata" || soloSp(m) ? "" : tmb(m.data))
          + '<div class="mg-corr"><button type="button" data-mg="corr" data-id="' + e(m.id) + '">Correggi</button><button type="button" data-mg="butta" data-id="' + e(m.id) + '">Butta via</button></div></div>' };
      });
      var righe = ore.map(function (o) {
        var t = note[o.rapportino_id] || "";
        var mezza = (+o.ore || 0) < 8 ? " (" + String(+o.ore).replace(".", ",") + " ore)" : "";
        return { d: o.data, h: '<div class="mg-r" data-d="' + e(o.data) + '" data-g="' + e(giorno(o.data)) + '"><small>' + e(giorno(o.data)) + '</small><div>' + e(o.cantiere || "Cantiere") + (t ? " — " + e(t) : "") + e(mezza) + '</div>' + tmb(o.data) + '</div>' };
      });
      /* timbrato ma senza la giornata: si vede lo stesso, al suo posto */
      Object.keys(T).forEach(function (d) { if (!messo[d]) righe.push({ d: d, h: '<div class="mg-r" data-d="' + e(d) + '" data-g="' + e(giorno(d)) + '"><small>' + e(giorno(d)) + '</small><div>Giornata non segnata</div>' + tmb(d) + '</div>' }); });
      righe = attesa.concat(righe);   /* tutte in fila per giorno, le ultime in cima */
      righe = righe.map(function (x, i) { x.i = i; return x; }).sort(function (x, y) { return y.d.localeCompare(x.d) || x.i - y.i; }).map(function (x) { return x.h; }).join("");
      p.innerHTML = '<div class="label">Le mie giornate</div>'
        + '<div class="mg-mese"><button type="button" data-mg="prev" aria-label="Mese prima">‹</button><b>' + e(nomeMese(mese)) + '</b><button type="button" data-mg="next" aria-label="Mese dopo">›</button></div>'
        + '<div id="mg-cal"></div>'
        + '<div class="mg-tot"><div><span>Giorni</span><b>' + n + '</b></div><div><span>Ore</span><b class="mg-ore">' + String(oreM).replace(".", ",") + '</b></div>' + (minT ? '<span class="mg-ore-t">Ore timbrate: ' + hh(minT) + '</span>' : "") + '</div>'
        + (righe || '<div class="mg-vuoto">Nessuna giornata segnata in questo mese.</div>')
        /* 7 nov 2026 — chi puo' scrivere ha gia' «Segna la giornata» grande in alto:
           qui era un doppione. Resta «Racconta la tua giornata» per chi non puo'. */
        + (scrive || window.opOggi ? ''   /* 24 dic 2026: la casella «Segna la giornata» sta in alto per tutti */
                  : (racconta ? modulo() : '<button type="button" class="btn-fill" data-mg="racconta" style="margin-top:12px">Racconta la tua giornata</button>'));
      calendario();
    } catch (err) {
      p.innerHTML = '<div class="label">Le mie giornate</div><div class="mg-vuoto">Non riesco a leggerle adesso.</div>';
    } finally { gira = false; segnaQui(); if (speseDi !== mese && window.opSpeseMese) { speseDi = mese; setTimeout(window.opSpeseMese, 30); /* dopo che il riquadro e' tornato nella pagina */ } }
  }
  var speseDi = ym(new Date());

  /* ---- 3 nov 2026: l'operaio senza «Rapportini» racconta la SUA giornata.
     Va in gest_giornate_proposte, «aspetta il capo»: il capo la approva in
     Giornate e solo allora diventa una giornata con le ore. ---- */
  function oggi() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function cantieri() {
    var l = (typeof LAVORI !== "undefined" ? LAVORI : []).map(function (x) { return x.descrizione || x.dove; }).filter(Boolean);
    if (window.opCantiere) l = opCantiere.posti().concat(l);   /* i cantieri di «Cantiere» */
    return l.filter(function (v, i) { return l.indexOf(v) === i; });
  }
  function modulo() {
    var c = cantieri();
    var cym = racconta.calYm || racconta.data.slice(0, 7);
    if (!SEGN[cym]) segnati(cym).then(function () { if (racconta) disegna(); });
    return '<div class="mg-form">' + (window.tiCal ? window.tiCal.html({ ym: cym, scelto: racconta.data, scelti: racconta.st.scelti, segnati: SEGN[cym] || {}, max: oggi(), nav: true, multi: true })
        : '<label>Giorno<input type="date" id="mg-data" max="' + oggi() + '" value="' + e(racconta.data) + '"></label>')
      + '<div class="mg-due"><label style="flex:2;min-width:180px">Cantiere<input type="text" id="mg-dove" list="mg-cantieri" value="' + e(racconta.dove) + '" placeholder="Dove hai lavorato"></label></div>'
      + '<datalist id="mg-cantieri">' + c.map(function (x) { return '<option value="' + e(x) + '">'; }).join("") + '</datalist>'
      + '<label>Cosa hai fatto<textarea id="mg-cosa" placeholder="Puoi anche dettarlo col microfono">' + e(racconta.cosa) + '</textarea></label>'
      + '<div class="mg-msg ' + e(racconta.k || "") + '">' + e(racconta.msg || "") + '</div>'
      + '<div class="mg-due"><button type="button" class="btn-fill" id="mg-manda" data-mg="manda">' + (racconta.st.scelti.length > 1 ? "Manda " + racconta.st.scelti.length + " giornate al capo" : "Manda al capo") + '</button>'
      + '<button type="button" class="btn-line" data-mg="annulla" style="flex:0 0 auto">Annulla</button></div></div>';
  }
  function leggiModulo() {
    if (!racconta) return;
    var v = function (id) { var x = document.getElementById(id); return x ? x.value : ""; };
    racconta.data = v("mg-data") || racconta.data; racconta.dove = v("mg-dove").trim(); racconta.cosa = v("mg-cosa").trim();
  }
  function apriRacconto(t) {
    var c = cantieri();
    racconta = { data: oggi(), dove: c.length === 1 ? c[0] : "", cosa: t || "", msg: "", k: "", st: { scelti: [], toccato: false, ultimo: "" } };
    var p = pannello(); if (p) { p.classList.remove("hidden"); }
    mese = mese || oggi().slice(0, 7);
    disegna().then(function () { var p2 = document.getElementById("mie-giornate"); if (p2) p2.scrollIntoView({ behavior: "smooth", block: "start" }); var f = document.getElementById(c.length === 1 ? "mg-cosa" : "mg-dove"); if (f && !t) f.focus(); });
  }
  window.mgRacconta = apriRacconto;
  /* 23 dic 2026 — l'avviso del capo porta a UN giorno: si apre il suo mese, il giorno
     si vede col bordo (rosso se scartato) e la pagina ci scorre sopra. Riprova finche'
     il riquadro e' pronto; un secondo giro perche' le spese arrivano dopo e lo spostano. */
  var qui = "";
  function segnaQui() {
    var p = document.getElementById("mie-giornate"), primo = null; if (!p || !qui) return null;
    /* una riga sola: quella scartata, se c'e' (e' quella da correggere) */
    p.querySelectorAll('.mg-r[data-d="' + qui + '"]').forEach(function (r) { var no = !!r.querySelector(".mg-att.no"); if (!primo || (no && !primo.no)) primo = { r: r, no: no }; });
    if (!primo) return null;
    primo.r.classList.add("mg-qui"); if (primo.no) primo.r.classList.add("no");
    return primo.r;
  }
  window.mgVai = function (d) {
    qui = d; mese = d.slice(0, 7);
    var n = 0, visto = 0;
    (function giro() {
      if (!qui || !document.body.classList.contains("oh-sez-giornate")) return;
      disegna().then(function () {
        var r = segnaQui();
        if (r) { r.scrollIntoView({ block: "center" }); visto++; }
        if (visto < 2 && ++n < 15) setTimeout(giro, visto ? 1200 : 500);
      });
    })();
  };
  window.mgRidisegna = function () { disegna(); };
  async function manda() {
    leggiModulo();
    var err = !/^\d{4}-\d{2}-\d{2}$/.test(racconta.data) ? "Scegli il giorno."
      : racconta.data > oggi() ? "Il giorno non può essere nel futuro."
      : !racconta.dove ? "Scrivi in quale cantiere hai lavorato." : "";
    if (err) { racconta.msg = err; racconta.k = "err"; disegna(); return; }
    /* 19 dic 2026: piu' giorni scelti = una giornata per giorno, stesso cantiere e stesso testo */
    var giorni = racconta.st.scelti.length > 1 ? racconta.st.scelti.filter(function (d) { return d <= oggi(); }) : [racconta.data];
    var r = await sb.from("gest_giornate_proposte").insert(giorni.map(function (d) { return {
      user_id: MIO.impresaId, operatore_id: MIO.operatoreId,
      data: d, dove: racconta.dove.slice(0, 120), cosa: (racconta.cosa || "").slice(0, 2000) || null
    }; })).select("id");
    if (r.error || !r.data || r.data.length !== giorni.length) {
      racconta.msg = "Non mandata: " + ((r.error && r.error.message) || "nessuna riga") + ". Riprova."; racconta.k = "err"; disegna(); return;
    }
    if (window.avvSquadra) window.avvSquadra.suona("giornata", r.data[0].id);
    mese = racconta.data.slice(0, 7);
    racconta = null; SEGN = {};
    await disegna();
    if (typeof toast === "function") { try { var tit = giorni.length > 1 ? giorni.length + " giornate mandate al capo" : "Mandata al capo"; if (typeof window.tiSpunta === "function") window.tiSpunta(tit); else toast(tit + " ✔");
 } catch (x) {} }
  }

  /* parte quando l'app sa chi sei, e si ridisegna quando chiudi
     «Segna la giornata» (la finestra #rv-ov torna nascosta) */
  var tent = 0;
  var t = setInterval(function () {
    tent++;
    if ((typeof MIO !== "undefined" && MIO.operatoreId) || tent > 120) { clearInterval(t); disegna(); setTimeout(disegna, 3000); }
  }, 500);
  try {
    var ov = document.getElementById("rv-ov");
    if (ov) new MutationObserver(function () { if (ov.classList.contains("hidden")) setTimeout(disegna, 800); })
      .observe(ov, { attributes: true, attributeFilter: ["class"] });
  } catch (x) {}
  document.addEventListener("visibilitychange", function () { if (!document.hidden) disegna(); });
})();
