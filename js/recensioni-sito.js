/* ============================================================
   TrovaImpresa · Recensioni del sito (widget auto-iniettante)
   Si aggancia da solo alla pagina: crea stile + blocco + logica.
   Rileva la città dalla URL (es. imprese-milano.html -> "milano").
   ============================================================ */
(function () {
  "use strict";

  // ---- Config ----
  var SUPABASE_URL  = "https://nacvrsgkyfavykxjxszu.supabase.co";
  var SUPABASE_ANON = "sb_publishable_TnPNRwYVQu3IlwY4GpZsUg_okv0sI0R";

  // Evita doppia inizializzazione se lo script finisce due volte in pagina
  if (window.__tiRecensioniLoaded) return;
  window.__tiRecensioniLoaded = true;

  // ---- Rileva il nome pagina dalla URL ----
  function rilevaPagina() {
    var p = (location.pathname || "").toLowerCase();
    var file = p.substring(p.lastIndexOf("/") + 1).replace(".html", "");
    if (!file || file === "index") return "home";
    var m = file.match(/^imprese-(.+)$/);
    if (m) return m[1];
    return file;
  }
  var PAGE = rilevaPagina();

  // ---- CSS ----
  var css = ''
    + '#ti-recensioni{--tir-accent:#e67e22;--tir-star:#f5a623;--tir-bg:#fafafa;--tir-card:#fff;--tir-border:#e6e6e6;--tir-text:#2b2b2b;--tir-muted:#777;'
    + 'background:var(--tir-bg);border-top:1px solid var(--tir-border);padding:40px 16px;color:var(--tir-text);'
    + 'font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}'
    + '#ti-recensioni *{box-sizing:border-box}'
    + '#ti-recensioni .tir-wrap{max-width:960px;margin:0 auto}'
    + '#ti-recensioni .tir-head{display:flex;gap:24px;align-items:center;flex-wrap:wrap;margin-bottom:24px}'
    + '#ti-recensioni .tir-score{text-align:center;min-width:120px}'
    + '#ti-recensioni .tir-avg{font-size:44px;font-weight:800;line-height:1;display:block}'
    + '#ti-recensioni .tir-stars{color:var(--tir-star);letter-spacing:2px;font-size:18px}'
    + '#ti-recensioni .tir-count{display:block;color:var(--tir-muted);font-size:13px;margin-top:4px}'
    + '#ti-recensioni .tir-title h2{margin:0 0 6px;font-size:30px;line-height:1.2}'
    + '#ti-recensioni .tir-title p{margin:0;color:var(--tir-muted);font-size:19px}'
    + '#ti-recensioni .tir-form{background:var(--tir-card);border:1px solid var(--tir-border);border-radius:12px;padding:20px;margin-bottom:28px}'
    + '#ti-recensioni .tir-rate{display:flex;gap:4px;margin-bottom:14px}'
    + '#ti-recensioni .tir-star{background:none;border:none;cursor:pointer;font-size:32px;line-height:1;color:#d9d9d9;padding:0;transition:color .1s}'
    + '#ti-recensioni .tir-star.on,#ti-recensioni .tir-star.hover{color:var(--tir-star)}'
    + '#ti-recensioni .tir-input{width:100%;border:1px solid var(--tir-border);border-radius:8px;padding:10px 12px;margin-bottom:12px;font-size:15px;font-family:inherit}'
    + '#ti-recensioni .tir-input:focus{outline:none;border-color:var(--tir-accent)}'
    + '#ti-recensioni .tir-hp{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}'
    + '#ti-recensioni .tir-actions{display:flex;align-items:center;gap:14px;flex-wrap:wrap}'
    + '#ti-recensioni .tir-submit{background:var(--tir-accent);color:#fff;border:none;border-radius:8px;padding:11px 22px;font-size:15px;font-weight:600;cursor:pointer}'
    + '#ti-recensioni .tir-submit:hover{filter:brightness(.95)}'
    + '#ti-recensioni .tir-submit:disabled{opacity:.6;cursor:default}'
    + '#ti-recensioni .tir-msg{font-size:14px}'
    + '#ti-recensioni .tir-msg.ok{color:#2e537d}#ti-recensioni .tir-msg.err{color:#c0392b}'
    + '#ti-recensioni .tir-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px}'
    + '#ti-recensioni .tir-review{background:var(--tir-card);border:1px solid var(--tir-border);border-radius:12px;padding:16px}'
    + '#ti-recensioni .tir-review-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}'
    + '#ti-recensioni .tir-review-stars{color:var(--tir-star);font-size:15px;letter-spacing:1px}'
    /* 29 agosto 2026 - mai sotto i 13 px (era 12) */
    + '#ti-recensioni .tir-review-date{color:var(--tir-muted);font-size:13px}'
    + '#ti-recensioni .tir-review-name{font-weight:600;font-size:14px;margin-bottom:4px}'
    + '#ti-recensioni .tir-review-text{font-size:14px;line-height:1.45;color:#444;margin:0;white-space:pre-wrap;word-break:break-word}'
    /* 8 set 2026 — la riga dei voti senza commento. Prima la pagina scriveva
       "5 recensioni" e ne faceva vedere una sola (le altre non avevano testo):
       il numero non tornava e sembrava un sito che non usa nessuno. */
    + '#ti-recensioni .tir-altri{margin-top:16px;border-top:1px solid var(--tir-border);'
    +   'padding-top:14px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;font-size:14px;color:#555}'
    + '#ti-recensioni .tir-altri b{color:#0a2a4d}'
    + '#ti-recensioni .tir-altri .v{color:var(--tir-star);letter-spacing:1px}'
    + '#ti-recensioni .tir-altri .q{color:var(--tir-muted)}'
    /* 31 ott 2026 - il modulo con stelle e nome e' stato tolto: i pareri nuovi
       si chiedono su Trustpilot (G2 per il gestionale sta dentro il gestionale), dove li vedono
       anche Google e le AI. Restano visibili il voto medio e i pareri gia' arrivati. */
    + '#ti-recensioni .tir-invito{background:var(--tir-card);border:2px solid var(--tir-accent);border-radius:14px;padding:26px;margin-bottom:28px}'
    + '#ti-recensioni .tir-invito p{margin:0 0 20px;font-size:18px;line-height:1.55;color:#333;max-width:65ch}'
    + '#ti-recensioni .tir-bott{display:flex;gap:14px;flex-wrap:wrap}'
    + '#ti-recensioni .tir-bott a{display:inline-flex;flex-direction:column;justify-content:center;min-height:60px;padding:12px 26px;border-radius:10px;'
    +   'font-size:19px;font-weight:700;text-decoration:none;color:#fff;line-height:1.2}'
    + '#ti-recensioni .tir-bott a small{font-size:14px;font-weight:500;opacity:.9;margin-top:3px}'
    + '#ti-recensioni .tir-bott .tp{background:var(--tir-accent)}'
    + '#ti-recensioni .tir-bott a:hover{filter:brightness(1.12)}'
    + '#ti-recensioni .tir-bott a:focus-visible{outline:3px solid #0066ff;outline-offset:2px}'
    + '@media(max-width:520px){#ti-recensioni .tir-bott a{width:100%;text-align:center;align-items:center}#ti-recensioni .tir-invito{padding:20px}}'
    + '@media(max-width:520px){#ti-recensioni .tir-head{justify-content:center;text-align:center}#ti-recensioni .tir-title h2{font-size:25px}}';

  // ---- HTML del blocco ----
  var html = ''
    + '<div class="tir-wrap">'
    +   '<div class="tir-head">'
    +     '<div class="tir-score">'
    +       '<span class="tir-avg" id="tir-avg">–</span>'
    +       '<div class="tir-stars" id="tir-avg-stars">★★★★★</div>'
    +       '<span class="tir-count" id="tir-count">Caricamento…</span>'
    +     '</div>'
    +     '<div class="tir-title">'
    +       '<h2>La tua recensione per noi è molto importante</h2>'
    +       '<p>Bastano pochi clic.</p>'
    +     '</div>'
    +   '</div>'
    +   '<div class="tir-invito">'
    +     '<p>Una tua recensione su Trustpilot fa conoscere TrovaImpresa a più persone. Il sito cresce, e più clienti trovano le imprese iscritte e mandano loro richieste di preventivo.</p>'
    +     '<div class="tir-bott">'
    +       '<a class="tp" href="https://it.trustpilot.com/evaluate/trovaimpresa.com" target="_blank" rel="noopener">Recensisci il sito su Trustpilot</a>'
    +     '</div>'
    +   '</div>'
    +   '<div class="tir-list" id="tir-list"></div>'
    +   '<div class="tir-altri" id="tir-altri" style="display:none"></div>'
    + '</div>';

  // ---- Inserisce stile + blocco nella pagina ----
  function inserisci() {
    var style = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);

    var sec = document.createElement("section");
    sec.id = "ti-recensioni";
    sec.setAttribute("aria-label", "Recensioni del sito");
    sec.innerHTML = html;

    // Sulla home sta subito dopo lo spazio a meta' pagina (15 dic: prima «Perché scegliere»); altrove sopra il footer
    var why = document.getElementById("ti-spazio-meta") || document.querySelector(".why-section");
    var footer = document.querySelector("footer");
    if (why && why.parentNode) why.parentNode.insertBefore(sec, why.nextSibling);
    else if (footer && footer.parentNode) footer.parentNode.insertBefore(sec, footer);
    else document.body.appendChild(sec);

    avvia(sec);
  }

  // ---- Carica supabase-js se non c'è, poi avvia ----
  function assicuraSupabase(cb) {
    if (window.supabase && window.supabase.createClient) return cb();
    var s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
    s.onload = cb;
    document.head.appendChild(s);
  }

  // ---- Logica del widget ----
  function avvia() {
    assicuraSupabase(function () {
      var sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON);
      var $ = function (id) { return document.getElementById(id); };
      var stars = function (n) { return "★★★★★☆☆☆☆☆".slice(5 - n, 10 - n); };
      var esc = function (s) {
        return (s || "").replace(/[&<>"']/g, function (m) {
          return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[m];
        });
      };
      var fmtDate = function (d) {
        return new Date(d).toLocaleDateString("it-IT", { day: "2-digit", month: "short", year: "numeric" });
      };

      // Il codice AggregateRating per Google è stato tolto apposta:
      // Google non accetta le recensioni che un sito raccoglie su se stesso
      // per mostrare le stelline nei risultati, e in certi casi penalizza.
      // Il riquadro delle valutazioni resta e funziona come prima.
      function injettaSchemaGoogle() { /* volutamente vuota */ }

      var selected = 0;
      var rate = $("tir-rate");
      // 31 ott 2026 - il modulo non c'e' piu': senza, qui sotto non si aggancia niente
      var starBtns = rate ? [].slice.call(rate.querySelectorAll(".tir-star")) : [];
      var paint = function (n) {
        starBtns.forEach(function (b) { b.classList.toggle("on", +b.dataset.v <= n); });
      };
      starBtns.forEach(function (b) {
        b.addEventListener("mouseenter", function () {
          starBtns.forEach(function (x) { x.classList.toggle("hover", +x.dataset.v <= +b.dataset.v); });
        });
        b.addEventListener("mouseleave", function () {
          starBtns.forEach(function (x) { x.classList.remove("hover"); });
        });
        b.addEventListener("click", function () { selected = +b.dataset.v; paint(selected); });
      });

      // 24 set 2026 — stesse regole del trigger nel database
      function sembraAnnuncio(testo) {
        var t = (testo || "").toLowerCase().replace(/trovaimpresa\.com/g, "trovaimpresa");
        return /(\+?\d[ .\/-]?){7,}/.test(t)
          || /(https?:\/\/|www\.|\.(com|it|net|org|eu|info|biz|me|shop|store|online)\b)/.test(t)
          || /[a-z0-9._%+-]+ ?(@|\(at\)) ?[a-z0-9.-]+\.[a-z]{2,}/.test(t)
          || /(sono (un |una |un')?(artigian|idraulic|elettricist|murator|imbianchin|pittor|piastrellist|carpentier|falegnam|fabbr|geometr|architett|ingegner|impresa|ditta|giardinier)|cerco lavoro|cerchiamo lavoro|offro lavor|offro serviz|disponibil[ei] per lavor|chiamatemi|chiamami|contattatemi|contattami|scrivetemi|scrivimi|whatsapp|telegram|preventiv[io] gratuit|prezzi modic|prezzi economic|vendo |affitto )/.test(t);
      }

      function load() {
        sb.from("site_reviews")
          .select("rating, comment, author_name, created_at")
          .eq("approved", true)
          .order("created_at", { ascending: false })
          .limit(30)
          .then(function (res) {
            if (res.error) { $("tir-count").textContent = "Recensioni non disponibili."; return; }
            var list = res.data || [];
            if (list.length) {
              var avg = list.reduce(function (s, r) { return s + r.rating; }, 0) / list.length;
              $("tir-avg").textContent = avg.toFixed(1).replace(".", ",");
              $("tir-avg-stars").textContent = stars(Math.round(avg));
              $("tir-count").textContent = list.length + (list.length === 1 ? " recensione" : " recensioni");
              injettaSchemaGoogle(avg, list.length);
            } else {
              $("tir-avg").textContent = "–";
              $("tir-count").textContent = "Nessuna recensione, sii il primo!";
            }
            // 8 set 2026 — chi ha lasciato il nome o un commento ha il suo
            // riquadro; gli altri voti valgono lo stesso e finiscono nella
            // riga qui sotto, cosi' il numero scritto in alto torna sempre.
            var conNome = list.filter(function (r) {
              return (r.comment || "").trim() || (r.author_name || "").trim();
            });
            var senzaNome = list.filter(function (r) {
              return !((r.comment || "").trim() || (r.author_name || "").trim());
            });
            var box = $("tir-altri");
            if (box) {
              if (senzaNome.length) {
                var mesi = senzaNome.map(function (r) {
                  var d = new Date(r.created_at);
                  return d.toLocaleDateString("it-IT", { month: "long", year: "numeric" });
                });
                var unico = mesi.every(function (m) { return m === mesi[0]; }) ? mesi[0] : "";
                box.innerHTML = '<b>Altri ' + senzaNome.length + ' vot' + (senzaNome.length === 1 ? 'o' : 'i') + ':</b>'
                  + senzaNome.map(function (r) { return '<span class="v">' + stars(r.rating) + '</span>'; }).join("")
                  + (unico ? '<span class="q">' + unico + '</span>' : '');
                box.style.display = "flex";
              } else {
                box.innerHTML = "";
                box.style.display = "none";
              }
            }
            $("tir-list").innerHTML = conNome.map(function (r) {
              return '<div class="tir-review">'
                + '<div class="tir-review-top"><span class="tir-review-stars">' + stars(r.rating) + '</span>'
                + '<span class="tir-review-date">' + fmtDate(r.created_at) + '</span></div>'
                + '<div class="tir-review-name">' + (esc(r.author_name) || "Anonimo") + '</div>'
                + ((r.comment || "").trim()
                    ? '<p class="tir-review-text">' + esc(r.comment) + '</p>'
                    : '')
                + '</div>';
            }).join("");
          });
      }

      if ($("tir-form")) $("tir-form").addEventListener("submit", function (e) {
        e.preventDefault();
        var msg = $("tir-msg");
        msg.className = "tir-msg";
        if ($("tir-website").value) return;
        if (!selected) { msg.textContent = "Seleziona un voto con le stelle."; msg.classList.add("err"); return; }
        // 8 set 2026 — il nome adesso serve: senza, la pagina si riempiva di
        // "Anonimo". Il commento resta facoltativo: se si obbliga anche
        // quello, la gente non vota piu'.
        if (!$("tir-name").value.trim()) {
          msg.textContent = "Scrivi il tuo nome per lasciare la valutazione.";
          msg.classList.add("err");
          $("tir-name").focus();
          return;
        }
        // 24 set 2026 — il 15 settembre qualcuno ha usato il riquadro per
        // farsi pubblicita'. Qui si ferma subito chi scrive telefoni, siti,
        // email o frasi da annuncio. Il blocco vero sta nel database
        // (trigger site_reviews_filtro): questo serve solo a spiegarlo gentilmente.
        if (sembraAnnuncio($("tir-name").value + " " + $("tir-comment").value)) {
          msg.textContent = "Qui si lascia solo un parere sul sito: niente numeri di telefono, siti, email o annunci.";
          msg.classList.add("err");
          return;
        }
        var last = 0;
        try { last = +localStorage.getItem("tir_last") || 0; } catch (x) {}
        if (Date.now() - last < 60000) {
          msg.textContent = "Hai già inviato una valutazione da poco. Grazie!";
          msg.classList.add("err"); return;
        }
        var btn = $("tir-submit");
        btn.disabled = true; btn.textContent = "Invio…";
        sb.from("site_reviews").insert({
          rating: selected,
          comment: $("tir-comment").value.trim() || null,
          author_name: $("tir-name").value.trim() || null,
          page: PAGE
        }).then(function (res) {
          btn.disabled = false; btn.textContent = "Invia valutazione";
          if (res.error) {
            msg.textContent = /recensione_non_ammessa/.test(res.error.message || "")
              ? "Qui si lascia solo un parere sul sito: niente numeri di telefono, siti, email o annunci."
              : "Ops, qualcosa è andato storto. Riprova.";
            msg.classList.add("err"); return;
          }
          try { localStorage.setItem("tir_last", Date.now()); } catch (x) {}
          // 24 set 2026 — le recensioni nuove escono solo dopo l'ok dall'admin
          msg.textContent = "Grazie! La tua valutazione apparirà dopo un breve controllo.";
          msg.classList.add("ok");
          $("tir-form").reset(); selected = 0; paint(0);
          load();
        });
      });

      load();
    });
  }

  // ---- Avvio quando la pagina è pronta ----
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", inserisci);
  } else {
    inserisci();
  }
})();
