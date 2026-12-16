/* =====================================================================
   12 dic 2026 — «EMILIA TI CONSIGLIA» (lato cliente)
   Nel Forum Edilizia (forum.html) e nella home (index.html): il cliente
   descrive il lavoro o carica una foto, Emilia risponde con i passaggi,
   un prezzo indicativo (SOLO dalle guide «quanto costa») e 2-3 imprese
   della zona che hanno i 4 requisiti (a rotazione, sceglie il cliente).
   Si mette dove c'è <div id="emc-posto"></div>.
   Server: netlify/functions/emilia-consiglia.mjs · requisiti e imprese:
   sql/2026-12-12-emilia-consiglia.sql. Stile di Emilia: lilla e prugna.
   ===================================================================== */
(function () {
  'use strict';
  var CSS = "@font-face{font-family:'Emilia Script';font-weight:700;font-display:swap;src:url(/fonts/dancing-script-latin-700-normal.woff2) format('woff2')}\n.emc{--l:#b57edc;--p:#6d2e8f;--c:#f6effb;font-family:inherit;color:#1f2937;text-align:left;box-sizing:border-box}\n.emc *{box-sizing:border-box}\n.emc-box{background:#fff;border:2px solid #e4d2f2;border-radius:18px;box-shadow:0 12px 34px rgba(109,46,143,.14);overflow:hidden;margin:28px 0}\n.emc-testa{display:flex;align-items:center;gap:16px;padding:22px 30px;background:var(--c);border-bottom:2px solid #e4d2f2}\n.emc-faccia{width:60px;height:60px;flex:0 0 60px;border-radius:50%;background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23fff' d='M12 1.5c.6 4.7 2.2 8.3 10.5 10.5C14.2 14.2 12.6 17.8 12 22.5 11.4 17.8 9.8 14.2 1.5 12 9.8 9.8 11.4 6.2 12 1.5Z'/%3E%3Ccircle cx='19.5' cy='4.5' r='1.6' fill='%23fff'/%3E%3C/svg%3E\") center/58% no-repeat,linear-gradient(135deg,#b57edc,#6d2e8f);box-shadow:0 3px 10px rgba(109,46,143,.3)}\n.emc-nome{font-family:'Emilia Script',cursive;font-size:44px;font-weight:700;color:var(--p);line-height:1}\n.emc-sotto{font-size:19px;color:#5b4a6b;margin-top:4px;font-weight:600}\n.emc-corpo{padding:26px 30px 30px}\n.emc-scrivi{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:12px;margin-bottom:26px}\n.emc-scrivi input{font:inherit;font-size:21px;padding:16px 18px;border:2px solid #d9c3ec;border-radius:12px;min-width:0;width:100%;color:#1f2937}\n.emc-foto-btn{font:inherit;font-size:20px;font-weight:700;border:2px solid var(--p);color:var(--p);background:#fff;border-radius:12px;padding:0 20px;cursor:pointer;white-space:nowrap}\n.emc-via{font:inherit;font-size:21px;font-weight:700;color:#fff;background:linear-gradient(135deg,#b57edc,#6d2e8f);border:0;border-radius:12px;padding:16px 28px;cursor:pointer;white-space:nowrap}\n.emc-chiesto{display:flex;gap:16px;align-items:center;background:#f8fafc;border-radius:14px;padding:14px 16px;margin-bottom:22px;font-size:20px;color:#334155}\n.emc-chiesto img{width:96px;height:72px;object-fit:cover;border-radius:10px;flex:0 0 96px}\n.emc-sembra{font-size:21px;line-height:1.5;margin:0 0 22px;color:#1f2937}\n.emc-sembra b{color:var(--p)}\n.emc-due{display:grid;grid-template-columns:1.25fr 1fr;gap:24px;margin-bottom:26px}\n.emc-tit{font-size:24px;font-weight:800;color:#0a2a4d;margin:0 0 12px}\n.emc-passi{margin:0;padding:0;list-style:none;counter-reset:p}\n.emc-passi li{counter-increment:p;display:flex;gap:14px;font-size:20px;line-height:1.45;padding:9px 0;border-bottom:1px solid #eef0f4}\n.emc-passi li:before{content:counter(p);flex:0 0 34px;height:34px;border-radius:50%;background:var(--c);color:var(--p);font-weight:800;display:flex;align-items:center;justify-content:center;font-size:18px}\n.emc-prezzo{background:var(--c);border:2px solid #e4d2f2;border-radius:16px;padding:22px}\n.emc-cifra{font-size:40px;font-weight:800;color:var(--p);line-height:1.1;margin:6px 0}\n.emc-per{font-size:19px;color:#334155}\n.emc-etichetta{display:inline-block;font-size:16px;font-weight:800;letter-spacing:.5px;color:#fff;background:var(--p);border-radius:6px;padding:4px 10px;text-transform:uppercase}\n.emc-fonte{font-size:17px;margin-top:12px;color:#5b4a6b}.emc-fonte a{color:var(--p);font-weight:700}\n.emc-imp-testa{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap;margin-bottom:12px}\n.emc-giro{font-size:17px;color:#5b6b80}\n.emc-imprese{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:16px}\n.emc-imp{border:2px solid #e5e7eb;border-radius:14px;padding:18px;display:flex;flex-direction:column;gap:10px}\n.emc-imp-alto{display:flex;gap:12px;align-items:center}\n.emc-logo{width:56px;height:56px;border-radius:12px;background:#0a2a4d;color:#fff;font-weight:800;font-size:24px;display:flex;align-items:center;justify-content:center;flex:0 0 56px}\n.emc-imp-nome{font-size:20px;font-weight:800;color:#0a2a4d;line-height:1.2}\n.emc-imp-mest{font-size:17px;color:#5b6b80}\n.emc-bollo{font-size:16px;font-weight:700;color:var(--p);background:var(--c);border-radius:8px;padding:6px 10px;align-self:flex-start}\n.emc-imp-btn{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:auto}\n.emc-imp-btn a{font-size:17px;font-weight:700;text-align:center;padding:12px 6px;border-radius:10px;text-decoration:none}\n.emc-a1{border:2px solid #0a2a4d;color:#0a2a4d}.emc-a2{background:#0066ff;color:#fff}\n.emc-nota{font-size:16px;color:#5b6b80;margin:20px 0 0}\n@media(max-width:700px){\n .emc-testa{padding:16px 18px}.emc-nome{font-size:38px}.emc-sotto{font-size:17px}\n .emc-corpo{padding:18px}\n .emc-scrivi{grid-template-columns:1fr 1fr}.emc-scrivi input{grid-column:1/-1}.emc-foto-btn{padding:14px 10px}\n .emc-due{grid-template-columns:1fr}.emc-imprese{grid-template-columns:1fr}\n .emc-cifra{font-size:34px}\n .emc-chiesto img{width:72px;height:56px;flex-basis:72px}\n}\n\n.emc .emc-sembra{font-size:21px!important;line-height:1.5!important}\n.emc h3.emc-tit{font-size:24px!important;font-weight:800!important;color:#0a2a4d!important}\n.emc .emc-nota,.emc .emc-giro{font-size:16px!important}\n.emc .emc-cifra{white-space:normal;font-size:36px}\n.emc .emc-scrivi>*{width:100%!important;min-width:0!important;max-width:100%!important;margin:0!important;height:auto!important}\n.emc .emc-scrivi input{font-size:20px!important;padding:16px 18px!important;border:2px solid #d9c3ec!important;border-radius:12px!important;background:#fff!important;color:#1f2937!important}\n@media(max-width:700px){.emc .emc-sembra{font-size:19px!important}.emc h3.emc-tit{font-size:22px!important}.emc .emc-cifra{font-size:32px}.emc-chiesto{font-size:18px}}\n.emc{width:100%;max-width:100%;min-width:0}.emc-box,.emc-corpo,.emc-due>*,.emc-imprese>*{min-width:0;max-width:100%}\n@media(max-width:700px){.emc .emc-via,.emc .emc-foto-btn{font-size:18px!important;padding:14px 8px!important}.emc-passi li{font-size:18px}}\n@media(max-width:700px){.emc .emc-scrivi{grid-template-columns:auto minmax(0,1fr)}.emc .emc-cifra{font-size:28px}.emc .emc-prezzo{padding:18px}}\n.emc-risposta[hidden]{display:none!important}\n.emc-anteprima{display:flex;align-items:center;gap:12px;margin:-12px 0 22px;font-size:18px;color:#334155}\n.emc-anteprima img{width:96px;height:72px;object-fit:cover;border-radius:10px}\n.emc-anteprima button{font:inherit;font-size:17px;font-weight:700;color:#b91c1c;background:none;border:0;cursor:pointer;text-decoration:underline}\n.emc-attesa{font-size:20px;color:#6d2e8f;font-weight:700;padding:8px 0}\n.emc-avviso{font-size:19px;font-weight:700;color:#b91c1c;margin:0 0 16px}\n.emc-vuoto{background:#f8fafc;border-radius:14px;padding:18px;font-size:19px;color:#334155}\n.emc-vuoto a{color:#0066ff;font-weight:700}\n.emc-logo img{width:100%;height:100%;object-fit:contain;background:#fff;border-radius:12px}\n.emc-logo.con-img{background:#fff;border:1px solid #e5e7eb}\n.emc-solo{grid-template-columns:1fr}\n.emc-pronta{background:var(--c);border:2px solid #d9c3ec;border-radius:16px;padding:22px;margin-bottom:26px}\n.emc-pronta .emc-tit{color:var(--p)!important}\n.emc-pronta input,.emc-pronta textarea{display:block;width:100%;font:inherit;font-size:20px;color:#4a1d63;background:#fff;border:2px solid #b57edc;border-radius:12px;padding:14px 16px;margin:0 0 12px}\n.emc-pronta input{font-weight:700}\n.emc-pronta textarea{min-height:130px;line-height:1.5;resize:vertical}\n.emc-pronta-info{font-size:18px;color:#5b4a6b}\n.emc-pronta-info b{color:#4a1d63}\n.emc-forum{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;border:2px dashed #d9c3ec;border-radius:14px;padding:16px 18px;margin-top:18px;font-size:19px;color:#334155}\n.emc-forum button{font:inherit;font-size:19px;font-weight:700;color:var(--p);background:#fff;border:2px solid var(--p);border-radius:12px;padding:12px 20px;cursor:pointer}\n@media(max-width:700px){.emc-pronta{padding:16px}.emc-pronta input,.emc-pronta textarea{font-size:18px}.emc-forum{font-size:17px}.emc-forum button{width:100%;font-size:18px}}\n";
  var foto = '';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function $(s, r) { return (r || document).querySelector(s); }

  function cittaPagina() {
    try { if (window.TICitta && window.TICitta.get) { var c = window.TICitta.get(); if (c) return c; } } catch (e) {}
    var a = document.getElementById('sb-citta') || document.getElementById('f-citta');
    if (a && a.value) return a.value.trim();
    try { return new URLSearchParams(location.search).get('citta') || ''; } catch (e) { return ''; }
  }

  function comprimi(file) {
    return new Promise(function (ok) {
      var img = new Image(), u = URL.createObjectURL(file);
      img.onload = function () {
        var k = Math.min(1, 1024 / Math.max(img.width, img.height));
        var c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = function () { URL.revokeObjectURL(u); ok(''); };
      img.src = u;
    });
  }

  function iniziali(n) {
    var p = String(n || '').trim().split(/\s+/).filter(Boolean);
    return ((p[0] || '?').charAt(0) + (p[1] ? p[1].charAt(0) : '')).toUpperCase();
  }
  var COLORI = ['#0a2a4d', '#7b1fa2', '#0066ff'];

  function cartaImpresa(x, i) {
    var logo = x.logo_url
      ? '<div class="emc-logo con-img"><img src="' + esc(x.logo_url) + '" alt="" loading="lazy"></div>'
      : '<div class="emc-logo" style="background:' + COLORI[i % 3] + '">' + esc(iniziali(x.nome)) + '</div>';
    var id = encodeURIComponent(String(x.id));
    return '<div class="emc-imp"><div class="emc-imp-alto">' + logo + '<div><div class="emc-imp-nome">' + esc(x.nome) + '</div>' +
      '<div class="emc-imp-mest">' + esc([x.mestiere, x.citta].filter(Boolean).join(' · ')) + '</div></div></div>' +
      '<span class="emc-bollo">✦ Profilo completo</span>' +
      '<div class="emc-imp-btn"><a class="emc-a1" href="/profilo-impresa?id=' + id + '&da=emilia">Profilo</a>' +
      '<a class="emc-a2" href="/profilo-impresa?id=' + id + '&da=emilia&richiesta=1">Preventivo</a></div></div>';
  }

  /* 16 dic 2026 (unione delle Emilia, passo 5): i segnalini li toglie il NUCLEO
     js/emilia.js (uguale per tutte); senza nucleo si tolgono qui allo stesso modo.
     L'ASPETTO resta qui: le schede di «ti consiglia» sono solo sue. */
  function senzaSegnalini(t) {
    if (window.emilia && typeof window.emilia.leggi === 'function') return window.emilia.leggi(t).testo;
    return String(t == null ? '' : t).replace(/\s*\[[a-z-]+(?::[a-z_:]+)?\]\s*/gi, ' ').trim();
  }
  function disegna(box, d, chiesto) {
    var r = $('.emc-risposta', box);
    if (!d.capito && d.aiuto) {   /* 15 dic 2026: domanda su come si usa il sito */
      r.innerHTML = '<div class="emc-vuoto">' + senzaSegnalini(d.aiuto).split('\n').map(esc).join('<br>') + '</div>';
      return;
    }
    if (!d.capito) {
      r.innerHTML = '<div class="emc-vuoto">Non ho capito il lavoro. Scrivimi cosa vuoi fare in casa, per esempio «rifare il bagno» o «macchia di umidità sul soffitto».</div>';
      return;
    }
    var h = '';
    h += '<div class="emc-chiesto"><span>Hai scritto: <b>' + esc(chiesto || 'una foto') + '</b>' + (foto ? ' · 1 foto' : '') + '</span></div>';
    if (d.sembra) h += '<p class="emc-sembra">' + esc(d.sembra).replace(/sembra/i, '<b>sembra</b>') + (/sembra/i.test(d.sembra) ? ' La conferma la dà l\'impresa al sopralluogo.' : '') + '</p>';
    var passi = (d.passi || []).length ? '<div><h3 class="emc-tit">I passaggi</h3><ol class="emc-passi">' + d.passi.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ol></div>' : '';
    var prezzo = d.prezzo ? '<div class="emc-prezzo"><span class="emc-etichetta">Prezzo indicativo</span><div class="emc-cifra">' + esc(d.prezzo.cifra).replace(/ €/g, '\u00a0€') + '</div>' +
      '<div class="emc-per">' + esc(d.prezzo.per) + '</div><div class="emc-fonte">Dalla guida <a href="' + esc(d.prezzo.url) + '">' + esc(d.prezzo.titolo) + '</a>. Il prezzo vero lo fa l\'impresa dopo il sopralluogo.</div></div>' : '';
    if (passi || prezzo) h += '<div class="emc-due' + (passi && prezzo ? '' : ' emc-solo') + '">' + passi + prezzo + '</div>';
    /* 16 dic 2026 — PEZZO 4: la richiesta pronta. Il cliente la cambia qui;
       «Preventivo» su un'impresa (o «Pubblicala nel Forum») la porta nel modulo.
       Niente parte da sola: la manda il cliente. */
    if (d.richiesta) {
      ultima = { titolo: d.richiesta.titolo, descrizione: d.richiesta.descrizione, lavoro: d.richiesta.lavoro || '', mestiere: d.richiesta.mestiere || '', citta: d.citta || '' };
      h += '<div class="emc-pronta"><h3 class="emc-tit">✦ La tua richiesta è pronta</h3>' +
        '<input type="text" class="emc-pr-tit" maxlength="120" value="' + esc(ultima.titolo) + '" aria-label="Il lavoro in una riga">' +
        '<textarea class="emc-pr-desc" maxlength="1500" aria-label="La richiesta">' + esc(ultima.descrizione) + '</textarea>' +
        '<div class="emc-pronta-info">' + (ultima.lavoro ? 'Lavoro: <b>' + esc(ultima.lavoro) + '</b>' : '') + (ultima.lavoro && ultima.citta ? ' · ' : '') + (ultima.citta ? 'Città: <b>' + esc(ultima.citta) + '</b>' : '') + '</div></div>';
    } else ultima = null;
    if (!d.citta) {
      h += '<div class="emc-vuoto">Scrivimi anche la <b>città</b> (per esempio «… a Rieti»): così ti consiglio le imprese della tua zona.</div>';
    } else if ((d.imprese || []).length >= 2) {
      h += '<div class="emc-imp-testa"><h3 class="emc-tit" style="margin:0">Imprese a ' + esc(d.citta) + ' per ' + esc(d.settore) + '</h3><span class="emc-giro">L\'ordine cambia ogni volta · scegli tu</span></div>';
      h += '<div class="emc-imprese">' + d.imprese.map(cartaImpresa).join('') + '</div>';
    } else {
      h += '<div class="emc-vuoto">A ' + esc(d.citta) + ' non ho ancora imprese da consigliarti per ' + esc(d.settore) + '. <a href="' + esc(d.cerca) + '">Vedi tutte le imprese di ' + esc(d.citta) + ' &rarr;</a></div>';
    }
    if (ultima) h += '<div class="emc-forum"><span>Oppure mettila nel <b>Forum</b>: ti rispondono le imprese della zona.</span><button type="button" class="emc-al-forum">Pubblicala nel Forum</button></div>';
    h += '<p class="emc-nota">Emilia è un\'assistente AI: può sbagliare.</p>';
    r.innerHTML = h;
  }

  /* la richiesta (anche cambiata dal cliente) passa alla pagina dopo nel sessionStorage:
     mai nell'indirizzo. La legge js/emilia-richiesta.js (scheda e Forum). */
  var ultima = null;
  function salvaRichiesta(box) {
    if (!ultima) return false;
    var t = $('.emc-pr-tit', box), x = $('.emc-pr-desc', box);
    var r = { titolo: (t && t.value.trim()) || ultima.titolo, descrizione: (x && x.value.trim()) || ultima.descrizione,
      lavoro: ultima.lavoro, mestiere: ultima.mestiere, citta: ultima.citta, foto: foto || '', quando: Date.now() };
    try { sessionStorage.setItem('emiliaRichiesta', JSON.stringify(r)); }
    catch (e) { try { r.foto = ''; sessionStorage.setItem('emiliaRichiesta', JSON.stringify(r)); } catch (e2) { return false; } }
    return true;
  }

  function chiedi(box) {
    var inp = $('.emc-scrivi input', box), r = $('.emc-risposta', box), btn = $('.emc-via', box);
    var testo = inp.value.trim();
    if (testo.length < 3 && !foto) { r.hidden = false; r.innerHTML = '<p class="emc-avviso">Scrivi il lavoro che vuoi fare, o carica una foto.</p>'; inp.focus(); return; }
    btn.disabled = true; r.hidden = false;
    r.innerHTML = '<div class="emc-attesa">Emilia sta guardando…</div>';
    fetch('/.netlify/functions/emilia-consiglia', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ testo: testo, foto: foto, citta: cittaPagina() })
    }).then(function (x) { return x.json().then(function (j) { return { ok: x.ok, j: j }; }); })
      .then(function (x) {
        btn.disabled = false;
        if (!x.ok || !x.j || x.j.error) { r.innerHTML = '<p class="emc-avviso">' + esc((x.j && x.j.error) || 'Emilia non ha risposto. Riprova tra un attimo.') + '</p>'; return; }
        disegna(box, x.j, testo);
      }).catch(function () { btn.disabled = false; r.innerHTML = '<p class="emc-avviso">Emilia non ha risposto. Riprova tra un attimo.</p>'; });
  }

  function costruisci() {
    var posto = document.getElementById('emc-posto');
    if (!posto || posto.getAttribute('data-fatto')) return;
    posto.setAttribute('data-fatto', '1');
    var st = document.createElement('style'); st.id = 'emc-css'; st.textContent = CSS; document.head.appendChild(st);
    posto.innerHTML = '<div class="emc"><div class="emc-box">' +
      '<div class="emc-testa"><div class="emc-faccia" aria-hidden="true"></div><div><div class="emc-nome">Emilia</div><div class="emc-sotto">ti consiglia — gratis</div></div></div>' +
      '<div class="emc-corpo">' +
      '<div class="emc-scrivi"><input type="text" maxlength="600" placeholder="Descrivi il lavoro, es. rifare il bagno a Rieti" aria-label="Descrivi il lavoro">' +
      '<button type="button" class="emc-foto-btn">📷 Foto</button><button type="button" class="emc-via">Chiedi a Emilia</button></div>' +
      '<input type="file" accept="image/*" class="emc-file" hidden>' +
      '<div class="emc-anteprima" hidden></div>' +
      '<div class="emc-risposta" hidden></div>' +
      '</div></div></div>';
    var box = $('.emc', posto), file = $('.emc-file', box), ant = $('.emc-anteprima', box);
    $('.emc-via', box).onclick = function () { chiedi(box); };
    box.addEventListener('click', function (e) {
      if (e.target.closest('.emc-a2')) { salvaRichiesta(box); return; }
      if (e.target.closest('.emc-al-forum')) {
        salvaRichiesta(box);
        if (window.emiliaRichiesta && document.getElementById('f-comp')) window.emiliaRichiesta.nelForum();
        else location.href = '/forum#scrivi';
      }
    });
    $('.emc-scrivi input', box).addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); chiedi(box); } });
    $('.emc-foto-btn', box).onclick = function () { file.click(); };
    file.onchange = function () {
      var f = file.files && file.files[0]; if (!f) return;
      comprimi(f).then(function (u) {
        foto = u || '';
        if (!foto) { ant.hidden = true; return; }
        ant.hidden = false;
        ant.innerHTML = '<img src="' + foto + '" alt=""><span>Foto pronta</span><button type="button">Togli</button>';
        $('button', ant).onclick = function () { foto = ''; file.value = ''; ant.hidden = true; ant.innerHTML = ''; };
      });
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', costruisci); else costruisci();
})();

/* ✦ 16 dic 2026 — il NUCLEO di Emilia (js/emilia.js: segnalini; carica lui
   js/emilia-voce.js, «Parla»). Senza ?v: resta a cache corta apposta.
   Se il nucleo non si carica, la voce si carica da sola come prima. */
(function(){try{
  function voceDaSola(){try{if(window.emiliaVoce||document.querySelector('script[data-emv-file]'))return;var v=document.createElement('script');v.src='/js/emilia-voce.js';v.defer=true;v.setAttribute('data-emv-file','1');(document.head||document.documentElement).appendChild(v);}catch(_){}}
  if(window.emilia||document.querySelector('script[data-emilia-nucleo]'))return;
  var s=document.createElement('script');s.src='/js/emilia.js';s.defer=true;s.setAttribute('data-emilia-nucleo','1');
  s.onerror=voceDaSola;(document.head||document.documentElement).appendChild(s);
}catch(_){}})();
