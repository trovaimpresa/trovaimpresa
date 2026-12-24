/* ═══ 24 dicembre 2026 — LA PRIMA SCHERMATA E IL PREVENTIVO GUIDATO ════════
   Misurato quel giorno: 86 imprese vere hanno aperto il gestionale, 62 una
   volta sola, 9 hanno salvato qualcosa. I conti andavano, la partenza no.
   (Foto approvate da Alex.)

   COSA FA
   - Entrando in un reparto si vede «Cosa vuoi fare?»: 4 pulsanti grandi
     (Preventivo, Lavoro, Giornata, Fattura; per lo studio Preventivo,
     Pratica, Scadenza, Fattura), «Parla» e «Tutto il resto».
   - «Tutto il resto» NON ha un elenco scritto a mano: legge il menu vero
     (voci accese in quel momento). Una voce nuova ci finisce da sola.
   - «Preventivo» fa una domanda per volta: per chi, che lavoro, quanto.
     Salva con window.gestSalvaPreventivoAI (stesso numero, stesse righe).
   - Chi ha gia' dei dati trova sotto i pulsanti le sue ultime cose.

   COM'E' FATTO
   E' un riquadro (div, NON section: ogni section e' una sezione) dentro
   .main. Con body.casa-su il menu e la sezione sotto si nascondono, non si
   spengono: le finestre si aprono sopra. Si chiude da solo appena si va in
   una sezione, da qualunque strada.
   Lo chiama enterPanel() in js/gest-ingresso.js. Banco: tools/banco-casa.js
   ═════════════════════════════════════════════════════════════════════════ */
(function () {
  function S(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  var I = {
    prev: S('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/>'),
    lav: S('<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>'),
    gio: S('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M9 16l2 2 4-4"/>'),
    fat: S('<path d="M5 2v20l2.5-1.5L10 22l2-1.5L14 22l2.5-1.5L19 22V2l-2.5 1.5L14 2l-2 1.5L10 2 7.5 3.5z"/><path d="M9 8h6M9 12h6"/>'),
    sca: S('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M5 3 2 6M22 6l-3-3"/>'),
    pra: S('<path d="M3 7a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
    mic: S('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
    menu: S('<path d="M4 6h16M4 12h16M4 18h16"/>'),
    cerca: S('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
    ind: S('<path d="M19 12H5M12 19l-7-7 7-7"/>'),
    cli: S('<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M17 4a4 4 0 0 1 0 8M22 21a7 7 0 0 0-4-6"/>'),
    wa: S('<path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 21l2.1-5.4A8.5 8.5 0 1 1 21 11.5z"/>')
  };
  /* i gruppi di «Tutto il resto»: solo per l'ordine. Chi non c'e' va in «Altro» */
  var GRUPPI = [
    ["Ogni giorno", ["riepilogo", "clienti", "calendario", "scadenzario", "preventivi", "lavori", "giornate", "fatture"]],
    ["Squadra e mezzi", ["squadra", "mezzi", "attrezzature", "fornitori", "carte"]],
    ["Soldi e carte", ["segretaria", "report", "prezzario", "documenti", "crediti"]],
    ["Altro", ["chat", "galleria", "mappa", "cestino"]]
  ];

  /* il telefono ha html{zoom:.88} (e l'app iPhone .main{zoom:.88}): qui si torna a misura vera */
  var css = ''
    /* app iPhone: il menu di lato qui non c'e', il suo posto si riprende */
    + '@media(max-width:880px){html.ti-app body.casa-su #appview{padding-left:0!important}html.ti-app body.casa-su #appview .main{width:calc(100vw/.88)!important}}'
    + '@media(max-width:600px){#appview #casa{zoom:1.1364}}#appview #casa .dt-mic{display:none!important}#appview #casa .dt-box>textarea{padding-right:15px!important}'
    + '#casa{display:none}body.casa-su #casa{display:block}'
    /* la barra in alto del menu si vede solo sotto gli 881 px. Nell'app iPhone resta com'era: li' c'e' «Inizio» nel menu */
    + '#appview .side .back.back-casa{display:none}html:not(.ti-app) #appview .side .back[data-action="home"]{display:none}html:not(.ti-app) #appview .side .back.back-casa{display:block;width:auto!important;padding:0 12px;font-size:17px;font-weight:700;white-space:nowrap}'
    + 'body.casa-su #appview .side,body.casa-su #appview .topbar,body.casa-su #appview .main>.wrap,body.casa-su #barra-basso,body.casa-su #gv-btn,body.casa-su #gv-foto,body.casa-su #gv-scrivi{display:none!important}'
    + 'body.casa-su:not(.casa-cerca) #ct-barra{display:none!important}'
    + '#casa{min-height:100vh;color:var(--testo,#0a1626);font-family:inherit}#appview #casa *{box-sizing:border-box}#appview #casa svg{width:1em;height:1em;flex:none}'
    + '#appview #casa .cs-t{background-color:#0a2a4d;background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px);background-size:40px 40px;color:#fff;padding:14px 18px;padding-top:calc(14px + env(safe-area-inset-top,0px));display:flex;align-items:center;gap:12px}'
    + '#appview #casa .cs-t b{flex:1;min-width:0;font-size:21px;line-height:1.2;font-weight:700;overflow-wrap:anywhere}'
    + '#appview #casa .cs-tb{background:none;color:#fff;border:1.5px solid #ffffff88;border-radius:10px;min-height:46px;padding:0 13px;display:flex;align-items:center;gap:8px;font-size:17px;font-weight:600;line-height:1;font-family:inherit;cursor:pointer}#appview #casa .cs-tb svg{font-size:22px}'
    + '#appview #casa .cs-c{width:100%;max-width:1036px;margin:0 auto;padding:16px 18px 40px;display:flex;flex-direction:column;gap:13px}'
    + '#appview #casa h1{font-size:25px;line-height:1.2;font-weight:800;margin:2px 0 0;color:inherit}#appview #casa h2{font-size:19px;font-weight:800;margin:4px 0 -3px;color:inherit}'
    + '#appview #casa .cs-g{display:grid;grid-template-columns:1fr 1fr;gap:12px}'
    + '#appview #casa .cs-q{background:#fff;border:2px solid #0a2a4d;border-radius:18px;min-height:142px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;font-family:inherit;font-size:21px;font-weight:700;color:#0a2a4d;cursor:pointer}#appview #casa .cs-q svg{font-size:52px}'
    + '#appview #casa .cs-q.uno{background:#0a2a4d;color:#fff}#appview #casa .cs-g.bassi .cs-q{min-height:104px;gap:6px;font-size:19px}#appview #casa .cs-g.bassi .cs-q svg{font-size:38px}'
    + '#appview #casa .cs-w{width:100%;border:2px solid #0a2a4d;border-radius:14px;min-height:58px;background:#fff;color:#0a2a4d;font-family:inherit;font-size:19px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:10px;padding:8px 14px;cursor:pointer}#appview #casa .cs-w svg{font-size:25px}#appview #casa .cs-w.p{background:#0a2a4d;color:#fff}#appview #casa .cs-w:disabled{opacity:.6}'
    + '#appview #casa .cs-due{display:grid;gap:12px}'
    + '#appview #casa .cs-h{display:flex;align-items:center;justify-content:space-between;gap:10px}#appview #casa .cs-h h2{margin:0}'
    + '#appview #casa .cs-lk{background:none;border:0;font-family:inherit;font-size:17px;font-weight:700;color:#0a2a4d;text-decoration:underline;min-height:44px;padding:6px 4px;cursor:pointer}'
    + '#appview #casa .cs-r{width:100%;text-align:left;background:#fff;border:2px solid #0a2a4d;border-radius:14px;padding:11px 14px;min-height:54px;display:flex;align-items:center;gap:10px;font-family:inherit;font-size:17px;font-weight:600;line-height:1.25;color:#0a1626;cursor:pointer}#appview #casa .cs-r>span:first-child{flex:1;min-width:0;overflow-wrap:anywhere}'
    + '#appview #casa .cs-e{font-size:15px;font-weight:700;border-radius:8px;padding:5px 9px;white-space:nowrap}#appview #casa .ro{background:#fde2e2;color:#a31515}#appview #casa .am{background:#fef0c7;color:#7a4300}#appview #casa .bl{background:#dbeafe;color:#1d4ed8}#appview #casa .ve{background:#dcfce7;color:#166534}'
    + '#appview #casa .cs-l{display:grid;grid-template-columns:1fr 1fr;gap:8px}#appview #casa .cs-v{text-align:left;background:#fff;border:1.5px solid #0a2a4d;border-radius:11px;min-height:48px;padding:5px 10px;font-family:inherit;font-size:16px;font-weight:600;display:flex;align-items:center;justify-content:space-between;gap:6px;line-height:1.15;color:#0a2a4d;cursor:pointer}'
    + '#appview #casa .cs-p{display:flex;gap:7px}#appview #casa .cs-p i{flex:1;height:9px;border-radius:9px;background:#c4d2e5}#appview #casa .cs-p i.s{background:#0066ff}'
    + '#appview #casa .cs-n{font-size:17px;font-weight:600;color:#33445c}'
    + '#appview #casa .cs-i{width:100%;background:#fff;border:2.5px solid #0066ff;border-radius:14px;min-height:66px;padding:15px;font-family:inherit;font-size:22px;font-weight:600;line-height:1.35;color:#0a1626}#appview #casa textarea.cs-i{min-height:150px;resize:vertical}#appview #casa .cs-i.eu{font-size:32px}'
    + '#appview #casa .cs-eu{position:relative}#appview #casa .cs-eu .cs-i{padding-right:52px}#appview #casa .cs-eu span{position:absolute;right:18px;top:14px;font-size:30px;font-weight:700;color:#33445c;pointer-events:none}'
    + '#appview #casa .cs-f{background:#fff;border:2px solid #0a2a4d;border-radius:16px;padding:17px}#appview #casa .cs-f p{margin:0 0 12px;font-size:16px;color:#33445c}#appview #casa .cs-f p:last-child{margin:0}#appview #casa .cs-f b{display:block;font-size:20px;line-height:1.3;color:#0a1626;overflow-wrap:anywhere;white-space:pre-line}'
    + '@media(min-width:800px){#appview #casa .cs-t{padding:14px 40px}#appview #casa .cs-t b{font-size:26px}#appview #casa .cs-c{padding-top:34px;gap:22px}#appview #casa h1{font-size:38px}#appview #casa h2{font-size:25px}#appview #casa .cs-g{grid-template-columns:repeat(4,1fr);gap:20px}#appview #casa .cs-g .cs-q,#appview #casa .cs-g.bassi .cs-q{min-height:210px;font-size:27px;gap:16px}#appview #casa .cs-g .cs-q svg,#appview #casa .cs-g.bassi .cs-q svg{font-size:78px}'
    +   '#appview #casa .cs-r{font-size:21px;padding:17px 20px}#appview #casa .cs-e{font-size:18px}#appview #casa .cs-due{grid-template-columns:1fr 1fr;gap:20px}#appview #casa .cs-w{min-height:70px;font-size:22px}#appview #casa .cs-i{font-size:27px}#appview #casa .cs-n{font-size:21px}#appview #casa .cs-lk{font-size:20px}#appview #casa .cs-l{grid-template-columns:repeat(4,1fr);gap:12px}#appview #casa .cs-v{font-size:19px;min-height:62px;padding:8px 16px}#appview #casa .cs-f b{font-size:26px}#appview #casa .cs-f p{font-size:19px}}';
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  var box = null, vista = "", chiave = "", secPrima = "", giro = 0;
  var G = null;            /* il preventivo che si sta scrivendo: resta finche' non si salva */
  var salvo = false;

  function e(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pro() { return typeof ruoloUtente !== "undefined" && ruoloUtente === "professionista"; }
  function su() { return document.body.classList.contains("casa-su"); }
  function voce(t) { return document.querySelector('nav.tabs button[data-tab="' + t + '"]'); }
  function attiva() { var s = document.querySelector("#appview section.active"); return s ? s.id : ""; }
  function vai(t) { var b = voce(t); chiudi(); if (b) b.click(); }
  function testa(tit, indietro) {
    return '<div class="cs-t">' + (indietro ? '<button type="button" class="cs-tb" data-casa="' + indietro + '">' + I.ind + 'Indietro</button>' : '')
      + '<b class="cm-testo">' + e(tit) + '</b>'
      + (indietro ? '' : '<button type="button" class="cs-tb" data-casa="cerca" aria-label="Cerca un nome">' + I.cerca + '</button>') + '</div>';
  }
  function disegna(v, html) { var mic = box.querySelector(".dt-mic--on"); if (mic) mic.click(); vista = v; if (v !== "casa") document.body.classList.remove("casa-cerca"); box.innerHTML = html; window.scrollTo(0, 0); }

  /* ---------- la prima schermata ---------- */
  function casa(righe) {
    var nome = (document.getElementById("tb-panel-name") || {}).textContent || "Il tuo gestionale";
    var b = pro() ? [["prev", "Preventivo"], ["pra", "Pratica"], ["sca", "Scadenza"], ["fat", "Fattura"]]
                  : [["prev", "Preventivo"], ["lav", "Lavoro"], ["gio", "Giornata"], ["fat", "Fattura"]];
    var ha = !!righe;
    return testa(nome) + '<div class="cs-c"><h1>Cosa vuoi fare?</h1><div class="cs-g' + (ha ? ' bassi' : '') + '">'
      + b.map(function (x, i) { return '<button type="button" class="cs-q cm-testo' + (!ha && !i ? ' uno' : '') + '" data-casa="' + x[0] + '">' + I[x[0]] + x[1] + '</button>'; }).join("") + '</div>'
      + (righe || '')
      + '<div class="cs-due">' + (document.getElementById("gv-btn") ? '<button type="button" class="cs-w" data-casa="parla">' + I.mic + 'Parla</button>' : '')
      + '<button type="button" class="cs-w" data-casa="resto">' + I.menu + 'Tutto il resto</button></div></div>';
  }
  function riga(testo, stato, col, az, id) {
    return '<button type="button" class="cs-r" data-casa="' + az + '" data-id="' + e(id || "") + '"><span class="cm-testo">' + e(testo) + '</span><span class="cs-e ' + col + '">' + stato + '</span></button>';
  }
  async function leTueCose() {
    var mid = curMestiere(), oggi = todayStr();
    function q(t, c) { return sb.from(t).select(c).eq("user_id", sbUid).eq("mestiere_id", mid).is("eliminato_il", null).order("created_at", { ascending: false }); }
    var r = await Promise.all([
      q("gest_fatture", "id,numero,cli_nome,data,scadenza,tipo,stato").eq("stato", "emessa").limit(20),
      q("gest_preventivi", "id,numero,titolo,stato").in("stato", ["bozza", "inviato"]).limit(3),
      q("gest_lavori", "id,descrizione,stato,data_prevista").neq("stato", "fatto").limit(3),
      sb.from("gest_azienda").select("giorni_pagamento").eq("user_id", sbUid).maybeSingle()
    ]);
    if (r.slice(0, 3).some(function (x) { return x.error; })) throw new Error("lettura");
    var gg = (r[3].data && +r[3].data.giorni_pagamento) || 30, out = [];
    var ds = voce("dalsito"), nd = ds && ds.querySelector(".tab-cnt"), n = nd ? parseInt(nd.textContent, 10) : 0;
    if (n > 0) out.push(riga(n === 1 ? "1 richiesta dal sito" : n + " richieste dal sito", "Da leggere", "ro", "v-dalsito"));
    (r[0].data || []).filter(function (f) { return !/nota|credito/i.test(f.tipo || ""); }).slice(0, 2).forEach(function (f) {
      var s = fattScadenza(f, gg), tardi = s && s < oggi;
      out.push(riga("Fattura " + (f.numero || "") + (f.cli_nome ? " · " + f.cli_nome : ""), tardi ? "Da incassare" : "In attesa", tardi ? "ro" : "am", "o-fatt", f.id));
    });
    (r[1].data || []).slice(0, 2).forEach(function (p) {
      var bz = p.stato === "bozza";
      out.push(riga("Preventivo " + (p.numero || "") + (p.titolo ? " · " + p.titolo : ""), bz ? "Da mandare" : "In attesa", bz ? "ro" : "am", "o-prev", p.id));
    });
    (r[2].data || []).slice(0, 2).forEach(function (l) {
      var corso = l.stato === "in_corso", tardi = !corso && l.data_prevista && l.data_prevista < oggi;
      out.push(riga(l.descrizione || (pro() ? "Pratica" : "Lavoro"), corso ? "In corso" : (tardi ? "In ritardo" : "Da iniziare"), corso ? "bl" : (tardi ? "ro" : "am"), "o-lav", l.id));
    });
    if (!out.length) return "";
    /* prima quello che c'e' da fare (rosso), poi il resto, ognuno con le ultime in cima */
    out = out.filter(function (x) { return x.indexOf('cs-e ro') > 0; }).concat(out.filter(function (x) { return x.indexOf('cs-e ro') < 0; }));
    return '<div class="cs-h"><h2>Le tue cose</h2><button type="button" class="cs-lk" data-casa="v-riepilogo">Vedi tutto</button></div>' + out.join("");
  }
  async function inizio() {
    var mio = ++giro, prima = vista === "casa";
    if (!prima) disegna("casa", casa(""));
    var h;
    try { h = await leTueCose(); }
    catch (_) { h = '<div class="rie-errore cs-f"><p><b>Non riesco a leggere le tue cose</b>I tuoi dati sono al sicuro.</p><button type="button" class="cs-w" data-casa="inizio">Riprova</button></div>'; }
    if (mio !== giro || vista !== "casa" || !su()) return;
    box.innerHTML = casa(h);
  }

  /* ---------- tutto il resto: il menu vero, letto adesso ---------- */
  function resto() {
    var c = Array.prototype.filter.call(document.querySelectorAll("nav.tabs button[data-tab]"), function (b) {
      return b.getAttribute("aria-hidden") !== "true" && getComputedStyle(b).display !== "none";
    }), preso = {};
    function v(b) {
      var s = b.querySelector("span:not(.tab-cnt)"), n = b.querySelector(".tab-cnt"), num = n ? n.textContent.trim() : "";
      preso[b.dataset.tab] = 1;
      return '<button type="button" class="cs-v" data-casa="v-' + b.dataset.tab + '"><span>' + e((s || b).textContent.trim()) + '</span>' + (num ? '<span class="cs-e ' + (n.classList.contains("err") ? "ro" : "am") + '">' + e(num) + '</span>' : '') + '</button>';
    }
    var h = GRUPPI.map(function (g, i) {
      var l = g[1].map(function (t) { return c.filter(function (b) { return b.dataset.tab === t; })[0]; }).filter(Boolean).map(v).join("");
      if (i === GRUPPI.length - 1) {
        l += c.filter(function (b) { return !preso[b.dataset.tab]; }).map(v).join("");
        [["azienda", pro() ? "Dati studio" : "Dati azienda"], ["commercialista", "Commercialista"], ["noleggio", "Noleggio"], ["export-json", "Salva una copia dei dati"], ["export-excel", "Scarica per Excel"]].forEach(function (x) {
          if (x[0] === "noleggio" && pro()) return;
          l += '<button type="button" class="cs-v" data-action="' + x[0] + '">' + x[1] + '</button>';
        });
        l += '<button type="button" class="cs-v" data-casa="ricarica">Ricarica crediti</button><button type="button" class="cs-v" data-action="home">Reparti e account</button>';
      }
      return l ? '<h2 class="ma-gruppo-casa">' + (pro() && g[0] === "Squadra e mezzi" ? "Collaboratori e strumenti" : g[0]) + '</h2><div class="cs-l">' + l + '</div>' : '';
    }).join("");
    disegna("resto", testa("Tutto il resto", "inizio") + '<div class="cs-c">' + h + '</div>');
  }

  /* ---------- il preventivo, una domanda per volta ---------- */
  function forf() { return typeof fattForfettario === "function" && fattForfettario(); }
  /* i Dati azienda dicono se sei forfettario: senza, a Fatture mai aperta non si sa */
  function azienda() { return typeof fattAziendaPronta === "function" ? fattAziendaPronta() : null; }
  function sottoPrezzo() {
    if (!pro()) return forf() ? "Senza IVA" : "IVA esclusa";
    var p = {}; try { p = prevParcellaNuova(); } catch (_) {}
    var x = [+p.cassa_perc > 0 ? "cassa" : "", +p.iva_perc > 0 ? "IVA" : ""].filter(Boolean);
    return x.length ? "più " + x.join(" e ") : "";
  }
  function passo(k, dom, corpo, sotto) {
    disegna("p" + k, testa("Preventivo", k === 1 ? "inizio" : "p" + (k - 1)) + '<div class="cs-c"><div class="cs-p" aria-hidden="true">' + [1, 2, 3, 4].map(function (i) { return '<i' + (i <= k ? ' class="s"' : '') + '></i>'; }).join("") + '</div>'
      + '<div class="cs-n">' + k + ' di 4</div><h1 class="cm-testo">' + dom + '</h1>' + corpo + (sotto || '<button type="button" class="cs-w p" data-casa="avanti">Avanti</button>') + '</div>');
    var i = box.querySelector(".cs-i"); if (i) try { i.focus({ preventScroll: true }); } catch (_) {}
  }
  function p1() {
    passo(1, "Per chi è?", '<input class="cs-i" id="cs-chi" type="text" maxlength="120" autocomplete="off" placeholder="Nome del cliente" aria-label="Nome del cliente" value="' + e(G.chi) + '"><div id="cs-cli"></div>');
    clienti();
  }
  async function clienti() {
    try {
      if (!G.lista) {
        var r = await sb.from("gest_clienti").select("id,nome").eq("user_id", sbUid).eq("mestiere_id", curMestiere()).is("eliminato_il", null).order("created_at", { ascending: false }).limit(300);
        if (r.error) return;               /* senza elenco si scrive il nome: niente blocco */
        if (!G) return; G.lista = r.data || [];
      }
      var d = document.getElementById("cs-cli"); if (!d || !G.lista.length || vista !== "p1") return;
      if (!G.aperta) { d.innerHTML = '<button type="button" class="cs-w" data-casa="cli-apri">' + I.cli + 'I tuoi clienti</button>'; return; }
      var f = G.scelto ? "" : (document.getElementById("cs-chi").value || "").trim().toLowerCase();
      var l = G.lista.filter(function (c) { return !f || String(c.nome || "").toLowerCase().indexOf(f) >= 0; }).slice(0, 8);
      d.innerHTML = l.length ? '<div class="cs-due">' + l.map(function (c) { return '<button type="button" class="cs-r" data-casa="cli" data-id="' + e(c.id) + '"><span class="cm-testo">' + e(c.nome) + '</span></button>'; }).join("") + '</div>' : '';
    } catch (_) {}
  }
  function p2() {
    passo(2, pro() ? "Cosa devi fare?" : "Che lavoro devi fare?", '<textarea class="cs-i" id="cs-lav" maxlength="1500" placeholder="' + (pro() ? "Es. pratica CILA per ristrutturazione" : "Es. rifare il bagno, piastrelle e sanitari nuovi") + '" aria-label="Il lavoro">' + e(G.lav) + '</textarea><div id="cs-voce"></div>');
    setTimeout(voceTasto, 350);
  }
  /* il microfono e' quello di js/gest-dettato.js: qui ha solo un tasto grande con la parola */
  function voceTasto() {
    var d = document.getElementById("cs-voce"), m = box && box.querySelector(".dt-mic"); if (!d || !m) return;
    var t = m.classList.contains("dt-mic--on") ? "Ho finito di parlare" : "Dillo a voce";
    if (d.textContent !== t) d.innerHTML = '<button type="button" class="cs-w" data-casa="detta">' + I.mic + t + '</button>';
  }
  function p3() {
    var s = sottoPrezzo();
    passo(3, "Quanto chiedi?", '<div class="cs-eu"><input class="cs-i eu" id="cs-eur" type="text" inputmode="decimal" data-euro autocomplete="off" placeholder="0" aria-label="Prezzo in euro" value="' + e(G.eurT) + '"><span>€</span></div>' + (s ? '<div class="cs-n">' + s + '</div>' : ''),
      '<button type="button" class="cs-w p" data-casa="avanti">Avanti</button><button type="button" class="cs-lk" data-casa="voci">Dividi il prezzo in più voci</button>');
  }
  function p4() {
    var s = sottoPrezzo();
    passo(4, "Va bene così?", '<div class="cs-f"><p>Cliente<b class="cm-testo">' + e(G.chi) + '</b></p><p>' + (pro() ? "Incarico" : "Lavoro") + '<b class="cm-testo">' + e(G.lav) + '</b></p><p>Prezzo<b>' + e(eur(G.eur)) + (s ? ' · ' + s : '') + '</b></p></div>',
      '<button type="button" class="cs-w p" data-casa="salva-manda">' + I.wa + 'Salva e manda</button><button type="button" class="cs-w" data-casa="salva">Salva e basta</button><button type="button" class="cs-lk" data-casa="voci">' + (pro() ? "Cambia cassa, IVA o spese" : (forf() ? "Aggiungi sconto o acconto" : "Aggiungi IVA, sconto o acconto")) + '</button>');
  }
  function pronto(id, ok) {
    disegna("pronto", testa("Preventivo", "inizio") + '<div class="cs-c"><h1>Preventivo salvato</h1><div class="cs-f"><p>Per<b class="cm-testo">' + e(G.chi) + '</b></p><p>Prezzo<b>' + e(eur(G.eur)) + '</b></p></div>'
      + (ok ? '<button type="button" class="cs-w p" data-action="inv-wa">' + I.wa + 'Manda su WhatsApp</button>' : '')
      + '<button type="button" class="cs-w" data-action="prev-invia" data-id="' + e(id) + '">Email o PDF</button><button type="button" class="cs-lk" data-casa="inizio">Torna all\'inizio</button></div>');
    G = null;
  }
  /* legge la casella del passo aperto; false = manca qualcosa (la casella diventa rossa) */
  function leggi(anche) {
    function manca(id, t) { if (anche) return true; campoManca(id, t); return false; }
    var x;
    if (vista === "p1") {
      x = document.getElementById("cs-chi").value.trim();
      if (x !== G.chi) { G.cid = null; }
      G.chi = x; if (!x) return manca("#cs-chi", "Manca il cliente: scrivilo qui.");
    }
    if (vista === "p2") { G.lav = document.getElementById("cs-lav").value.trim(); if (!G.lav) return manca("#cs-lav", "Manca il lavoro: scrivilo qui."); }
    if (vista === "p3") {
      G.eurT = document.getElementById("cs-eur").value.trim(); x = _numeroIt(G.eurT);
      G.eur = x > 0 ? Math.round(x * 100) / 100 : 0;
      if (!G.eur) return manca("#cs-eur", "Manca il prezzo: scrivilo qui.");
    }
    return true;
  }
  function titolo(t) {
    t = t.split(/[\n,.;:]/)[0].trim().length > 3 ? t.split(/[\n,.;:]/)[0].trim() : t.replace(/\s+/g, " ");
    return t.length > 60 ? t.slice(0, 60).replace(/\s+\S*$/, "") : t;
  }
  async function salva(poi) {
    if (salvo) return; salvo = true;
    Array.prototype.forEach.call(box.querySelectorAll("button"), function (b) { b.disabled = true; });
    try {
      if (!G.cid) {
        /* stesso nome gia' in rubrica = stesso cliente; se no si crea, privato, col solo nome */
        var gia = (G.lista || []).filter(function (c) { return String(c.nome || "").trim().toLowerCase() === G.chi.toLowerCase(); })[0];
        if (gia) G.cid = gia.id;
        else {
          var c = await sb.from("gest_clienti").insert({ user_id: sbUid, mestiere_id: curMestiere(), nome: G.chi, tipo: "privato" }).select("id").single();
          if (c.error) throw c.error;
          G.cid = c.data.id;               /* se poi il preventivo non va, al secondo giro non ne nasce un altro */
        }
      }
      var r = await window.gestSalvaPreventivoAI(titolo(G.lav), [{ descrizione: G.lav, quantita: 1, prezzo_unitario: G.eur, unita: "a corpo" }], null, { cliente_id: G.cid });
      if (!r || !r.ok) throw new Error((r && r.error) || "");
      if (typeof rinfresca === "function") rinfresca("clienti");
      if (poi === "voci") { G = null; await inizio(); await ctApriPrev(r.id); }
      else if (poi === "manda") { var ok = false; try { ok = await window.gestInviaPrepara(r.id); } catch (_) {} pronto(r.id, ok === true); }
      else { G = null; toast("Preventivo salvato ✔"); inizio(); }
    } catch (x) {
      console.error("[casa] preventivo non salvato", x);
      toast("Non salvato: controlla la connessione e riprova. Quello che hai scritto è ancora qui.");
      Array.prototype.forEach.call(box.querySelectorAll("button"), function (b) { b.disabled = false; });
    } finally { salvo = false; }
  }

  /* ---------- aprire e chiudere ---------- */
  function mostra() {
    var main = document.querySelector("#appview .main"); if (!main) return;
    if (!box) {
      box = document.createElement("div"); box.id = "casa"; main.insertBefore(box, main.firstChild);
      /* chi cambia sezione da un'altra strada (ricerca, Emilia, «torna ai lavori») chiude la casa */
      var o = new MutationObserver(function () { if (su() && attiva() !== secPrima) chiudi(); });
      Array.prototype.forEach.call(document.querySelectorAll("#appview section"), function (s) { o.observe(s, { attributes: true, attributeFilter: ["class"] }); });
      /* chiusa una finestra si rileggono «le tue cose» */
      var ov = document.getElementById("overlay"), era = false;
      if (ov) new MutationObserver(function () { var ora = ov.classList.contains("open"); if (era && !ora && su() && vista === "casa") inizio(); era = ora; }).observe(ov, { attributes: true, attributeFilter: ["class"] });
      /* il ruolo si sa dopo qualche istante, e il microfono pure */
      setInterval(function () { if (vista === "p2") voceTasto(); var k = pro() + "|" + !!document.getElementById("gv-btn"); if (k !== chiave) { chiave = k; if (su() && vista === "casa") inizio(); } }, 500);
    }
    var sd = document.querySelector(".side"); if (sd) sd.classList.remove("open");
    secPrima = attiva(); vista = "";
    document.body.classList.remove("casa-cerca"); document.body.classList.add("casa-su");
    inizio();
  }
  function chiudi() { document.body.classList.remove("casa-su", "casa-cerca"); }
  window.casaMostra = mostra; window.casaChiudi = chiudi;
  /* il reparto si e' aperto prima che arrivasse questo file (rete lenta): la
     casa si apre adesso, ma solo se si e' ancora li', sul Riepilogo */
  if (window.casaInAttesa && attiva() === "riepilogo" && document.getElementById("appview").style.display !== "none") mostra();
  window.casaInAttesa = false;

  document.addEventListener("click", function (ev) {
    var n = ev.target.closest && ev.target.closest("nav.tabs button[data-tab]");
    if (n && su()) chiudi();
  }, true);
  document.addEventListener("click", async function (ev) {
    var b = ev.target.closest && ev.target.closest("[data-casa]"); if (!b) return;
    var a = b.dataset.casa, id = b.dataset.id;
    if (a === "torna") return mostra();                       /* la freccia in alto, dalle sezioni */
    if (a === "inizio") { if (/^p[1-3]$/.test(vista) && G) leggi(true); vista = ""; return inizio(); }
    if (a === "cerca") { if (document.body.classList.toggle("casa-cerca")) { var q = document.getElementById("ct-q"); if (q) q.focus(); } return; }
    if (a === "resto") return resto();
    if (a === "ricarica") { location.href = "/ricarica-crediti.html"; return; }
    if (a === "parla") { var g = document.getElementById("gv-btn"); if (g) g.click(); return; }
    if (a === "detta") { var dm = box.querySelector(".dt-mic"); if (dm) dm.click(); setTimeout(voceTasto, 50); return; }
    if (a.indexOf("v-") === 0) return vai(a.slice(2));
    if (a === "prev") { if (!G) G = { chi: "", lav: "", eurT: "", eur: 0, cid: null, lista: null, aperta: false }; G.lista = null; return p1(); }
    if (a === "lav" || a === "pra") return jobForm(null, "", null, true);
    if (a === "sca") return scadForm(null);
    if (a === "gio") return vai("giornate");
    if (a === "fat") { vai("fatture"); try { await RENDER_TAB.fatture(); fattNuovaScegli(); } catch (_) { toast("Non riesco ad aprire le fatture: riprova"); } return; }
    if (a === "o-prev") return ctApriPrev(id);
    if (a === "o-fatt") return ctApriFatt(id);
    if (a === "o-lav") return lavoroApri(id);
    if (!G) return;
    if (a === "cli-apri") { G.aperta = true; return clienti(); }
    if (a === "cli") { var c = (G.lista || []).filter(function (x) { return String(x.id) === String(id); })[0]; if (c) { G.chi = c.nome; G.cid = c.id; document.getElementById("cs-chi").value = c.nome; p2(); } return; }
    if (a === "p1" || a === "p2" || a === "p3") { leggi(true); return { p1: p1, p2: p2, p3: p3 }[a](); }
    if (a === "avanti") {
      if (!leggi()) return;
      var qui = vista;
      if (qui === "p2") { await azienda(); if (vista !== qui || !G) return; }
      ({ p1: p2, p2: p3, p3: p4 }[qui])(); return;
    }
    if (a === "voci") { leggi(true); return salva("voci"); }
    if (a === "salva") return salva("");
    if (a === "salva-manda") return salva("manda");
  });
  document.addEventListener("input", function (ev) { if (ev.target.id === "cs-chi" && G && G.lista) { G.aperta = true; clienti(); } });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter" && /^cs-(chi|eur)$/.test(ev.target.id || "")) { ev.preventDefault(); var b = box.querySelector('[data-casa="avanti"]'); if (b) b.click(); }
  });
})();
