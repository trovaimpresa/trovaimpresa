/* SOCIAL IN HOME (29 nov 2026, chiesto da Alex: «pubblicizziamo ancora di piu la mia pagina fb e instagram»)
   «Anche piccoli non importa, basta che ci sono: nella navbar». Due simboli
   ORIGINALI (Facebook, Instagram) sotto la barra in alto E prima del footer di index.html e di tutte
   le pagine in sitemap (29 nov 2026: «mettiamolo su tutte le pagine indicizzate»), quindi
   in home nazionale E in home citta' (?citta=X). Link uguali a quelli del footer.
   Ultima scelta di Alex (17:19): «mettili sotto, non proprio li» → una
   striscia sottile SOTTO la barra, uguale su computer e telefono. */
(function () {
  var FB = 'https://www.facebook.com/profile.php?id=61575390415610';
  var IG = 'https://www.instagram.com/trovaimpresa/';
  var ICO_FB = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#1877f2"/><path fill="#fff" d="M16.67 15.47l.53-3.47h-3.33V9.75c0-.95.47-1.88 1.96-1.88h1.51V4.92s-1.37-.23-2.68-.23c-2.74 0-4.53 1.66-4.53 4.67V12H6.07v3.47h3.06V24h3.74v-8.53z"/></svg>';
  var ICO_IG = '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="soc-igg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#f09433"/><stop offset=".3" stop-color="#e6683c"/><stop offset=".55" stop-color="#dc2743"/><stop offset=".78" stop-color="#cc2366"/><stop offset="1" stop-color="#bc1888"/></linearGradient></defs><rect width="24" height="24" rx="6.5" fill="url(#soc-igg)"/><g fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"><rect x="5.2" y="5.2" width="13.6" height="13.6" rx="4"/><circle cx="12" cy="12" r="3.2"/></g><circle cx="16.4" cy="7.6" r="1" fill="#fff"/></svg>';

  function stile() {
    if (document.getElementById('soc-stile')) return;
    var st = document.createElement('style'); st.id = 'soc-stile';
    st.textContent =
      '.soc-giu{border-top:1px solid #e5e9ef;border-bottom:0}.soc-sotto{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px 16px;padding:8px 12px;background:#fff;border-bottom:1px solid #e5e9ef}' +
      '.soc-sotto span.soc-t{font-size:18px;font-weight:700;color:#0a2a4d;text-align:center;line-height:1.3}' +
      '.soc-sotto a{display:block;width:38px;height:38px;line-height:0}' +
      '.soc-sotto a:hover{transform:scale(1.1)}' +
      '.soc-sotto svg{width:38px;height:38px;display:block}';
    document.head.appendChild(st);
  }

  function striscia(n) {
    var d = document.createElement('div');
    d.className = 'soc-sotto soc-' + n;
    d.innerHTML =
      '<span class="soc-t">Seguici: lì pubblichiamo i tuoi lavori e la tua attività</span>' +
      '<a href="' + FB + '" target="_blank" rel="noopener" aria-label="Facebook di TrovaImpresa" title="Facebook">' + ICO_FB + '</a>' +
      '<a href="' + IG + '" target="_blank" rel="noopener" aria-label="Instagram di TrovaImpresa" title="Instagram">' + ICO_IG.split('soc-igg').join('soc-igg-' + n) + '</a>';
    return d;
  }

  function avvia() {
    if (document.querySelector('.soc-giu')) return;
    stile();
    // IN CIMA: sotto la barra (index: nav.navbar; le altre pagine: la <nav> figlia del body)
    // 17 dic 2026: quasi tutte le pagine la hanno GIA' scritta dentro (tools/salti-pagina.js),
    // cosi' la pagina non salta quando arriva. Qui si aggiunge solo dove manca.
    if (!document.querySelector('.soc-su')) {
      var nav = document.querySelector('nav.navbar') || document.querySelector('body > nav') || document.querySelector('body > header');
      var su = striscia('su');
      if (nav) nav.parentNode.insertBefore(su, nav.nextSibling);
      else document.body.insertBefore(su, document.body.firstChild);
    }
    // IN FONDO: prima del footer; se la pagina non ha il footer, in coda alla pagina
    // Altri script (video, reel, locandine) aggiungono blocchi PRIMA del footer anche dopo
    // di noi: la striscia si rimette sempre subito sopra il footer.
    var foot = document.querySelector('body > footer, footer.footer, footer');
    var giu = striscia('giu');
    function inFondo() {
      if (foot && foot.parentNode) {
        if (giu.nextElementSibling !== foot || giu.parentNode !== foot.parentNode) foot.parentNode.insertBefore(giu, foot);
      } else if (document.body.lastElementChild !== giu) {
        document.body.appendChild(giu);
      }
    }
    inFondo();
    var tenere = (foot && foot.parentNode) || document.body;
    if (window.MutationObserver) new MutationObserver(inFondo).observe(tenere, { childList: true });
    window.addEventListener('load', function () { setTimeout(inFondo, 800); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvia); else avvia();
})();
