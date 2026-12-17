/* =====================================================================
   12 dic 2026 — riquadro «Che voto ha la tua impresa?» nei pannelli
   Impresa, Artigiano, Professionisti (NON nel Negozio, NON sui siti TrovaImpresa Studio Web).
   Sta subito sotto la vetrina «Il tuo sito web» (#sw-vt), stesso blu a quadretti.
   Il controllo vero si fa sulla pagina /voto-impresa: qui si incolla il link
   e si va li', con ?torna= per rientrare nel pannello.
   ⛔ Il voto lo vede solo l'impresa: non si salva, non va sul profilo pubblico.
   ===================================================================== */
(function () {
  'use strict';
  var CSS =
    '.vp{position:relative;background-color:#0a2a4d;background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px);background-size:40px 40px;border-radius:14px;padding:32px 36px;box-shadow:0 12px 30px rgba(10,42,77,.28);color:#fff;font-family:"IBM Plex Sans",system-ui,sans-serif;margin-bottom:24px;text-align:left}' +
    '.vp-testa{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;border-bottom:2px solid rgba(255,255,255,.5);padding-bottom:18px;margin-bottom:22px;flex-wrap:wrap}' +
    '.vp-tit{font-size:42px;font-weight:700;line-height:1.1;color:#fff}' +
    '.vp-sub{font-size:20px;color:#d6e2f4;font-weight:500;margin-top:8px}.vp-sub b{color:#fff}' +
    '.vp-tag{font-family:"IBM Plex Mono",monospace;color:#ff8800;font-size:15px;letter-spacing:2px;font-weight:600;border:1.5px solid #ff8800;border-radius:6px;padding:5px 12px}' +
    '.vp-riga{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:16px}' +
    '.vp-riga input{font:inherit;font-size:22px;padding:17px 18px;border:2px solid #fff;border-radius:10px;color:#0a2a4d;background:#fff;min-width:0;box-sizing:border-box;width:100%}' +
    '.vp-btn{font:inherit;font-size:22px;font-weight:700;background:#ff8800;color:#0a2a4d;border:none;border-radius:8px;padding:18px 34px;cursor:pointer;box-shadow:0 8px 18px rgba(0,0,0,.25)}' +
    '.vp-btn:hover{filter:brightness(1.06)}' +
    '.vp-giu{display:flex;justify-content:space-between;gap:10px 24px;flex-wrap:wrap;margin-top:16px;font-size:19px;color:#d6e2f4}' +
    '.vp-giu a{color:#fff;font-weight:700}' +
    '.vp-avviso{margin:12px 0 0;font-size:19px;font-weight:700;color:#ffb020}' +
    '@media(max-width:700px){.vp{padding:24px 18px}.vp-tit{font-size:32px}.vp-riga{grid-template-columns:1fr}}';

  function vai(dove) {
    var torna = location.pathname;
    location.href = '/voto-impresa?' + dove + '&torna=' + encodeURIComponent(torna);
  }

  function costruisci() {
    if (document.getElementById('vp-voto')) return true;
    var vetrina = document.getElementById('sw-vt');
    var griglia = document.querySelector('#sec-dashboard .dash-quick-grid');
    if (!vetrina && !griglia) return false;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var b = document.createElement('div');
    b.className = 'vp'; b.id = 'vp-voto';
    b.innerHTML =
      '<div class="vp-testa"><div><div class="vp-tit">Che voto ha la tua impresa?</div>' +
        '<div class="vp-sub"><b>Gratis, in 1 minuto.</b> Ti diciamo cosa manca per farti trovare dai clienti.</div></div>' +
        '<span class="vp-tag">LO VEDI SOLO TU</span></div>' +
      '<div class="vp-riga"><input id="vp-link" type="text" inputmode="url" autocomplete="url" placeholder="Incolla il link del tuo sito" aria-label="Il link del tuo sito">' +
        '<button type="button" class="vp-btn" id="vp-via">Scopri il voto</button></div>' +
      '<p class="vp-avviso" id="vp-avviso" hidden></p>' +
      '<div class="vp-giu"><span>Il voto non va sul tuo profilo pubblico.</span><a href="#" id="vp-nosito">Non ho un sito &rarr;</a></div>';
    if (vetrina) vetrina.parentNode.insertBefore(b, vetrina.nextSibling);
    else {
      var titolo = griglia.previousElementSibling;
      var prima = (titolo && titolo.classList.contains('dash-quick-title')) ? titolo : griglia;
      prima.parentNode.insertBefore(b, prima);
    }
    var parti = function () {
      var v = document.getElementById('vp-link').value.trim();
      var a = document.getElementById('vp-avviso');
      if (!v) { a.textContent = 'Scrivi il link del tuo sito, per esempio www.latuaimpresa.it'; a.hidden = false; return; }
      vai('sito=' + encodeURIComponent(v));
    };
    document.getElementById('vp-via').onclick = parti;
    document.getElementById('vp-link').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); parti(); } });
    document.getElementById('vp-nosito').onclick = function (e) { e.preventDefault(); vai('nosito=1'); };
    return true;
  }
  function avvio() {
    if (costruisci()) return;
    var giri = 0, t = setInterval(function () { if (costruisci() || ++giri > 20) clearInterval(t); }, 300);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvio);
  else avvio();
})();
