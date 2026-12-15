/* =====================================================================
   12 dic 2026 — riquadro «Emilia può consigliarti ai clienti» (13 dic: titolo neutro, scelto da Alex) nei pannelli
   Impresa, Artigiano, Professionisti (subito sopra «Che voto ha la tua impresa?»).
   I requisiti li decide il database: emilia_miei_requisiti() in
   sql/2026-12-12-emilia-consiglia.sql (UN posto, lo usa anche Emilia per
   scegliere le imprese). Qui si disegnano e basta.
   Foto e sito sono le stesse voci del voto: dicono la stessa cosa.
   ===================================================================== */
(function () {
  'use strict';
  var CSS = "@font-face{font-family:'Emilia Script';font-weight:700;font-display:swap;src:url(/fonts/dancing-script-latin-700-normal.woff2) format('woff2')}.emr{background:var(--c,#f6effb);border:2px solid #d9c3ec;border-radius:16px;padding:30px 34px;margin-bottom:24px;color:#1f2937;font-family:\"IBM Plex Sans\",system-ui,sans-serif;text-align:left;box-shadow:0 12px 30px rgba(109,46,143,.14)}\n.emr-testa{display:flex;justify-content:space-between;align-items:center;gap:20px;flex-wrap:wrap;border-bottom:2px solid #d9c3ec;padding-bottom:18px;margin-bottom:18px}\n.emr-sx{display:flex;gap:16px;align-items:center}\n.emr-tit{font-size:40px;font-weight:700;line-height:1.1;color:#0a2a4d}\n.emr-tit span{font-family:'Emilia Script',cursive;color:#6d2e8f;font-size:50px}\n.emr-sub{font-size:20px;color:#5b4a6b;margin-top:6px;font-weight:500}\n.emr-conto{text-align:right}\n.emr-num{font-size:44px;font-weight:800;color:#6d2e8f;line-height:1}\n.emr-num small{font-size:22px;color:#5b4a6b}\n.emr-barra{width:220px;height:14px;background:#fff;border-radius:8px;overflow:hidden;margin-top:8px;border:1px solid #d9c3ec}\n.emr-barra i{display:block;height:100%;background:linear-gradient(90deg,#b57edc,#6d2e8f)}\n.emr-riga{display:grid;grid-template-columns:52px minmax(0,1fr) auto;gap:16px;align-items:center;background:#fff;border-radius:12px;padding:16px 18px;margin-bottom:10px}\n.emr-seg{width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:800}\n.emr-si .emr-seg{background:#dcfce7;color:#15803d}.emr-no .emr-seg{background:#fee2e2;color:#b91c1c}\n.emr-cosa{font-size:22px;font-weight:700;color:#0a2a4d}\n.emr-dett{font-size:18px;color:#475569;margin-top:2px}\n.emr-no .emr-dett{color:#b91c1c;font-weight:600}\n.emr-btn{font:inherit;font-size:19px;font-weight:700;color:#fff;background:#6d2e8f;border:0;border-radius:10px;padding:13px 22px;cursor:pointer;white-space:nowrap}\n.emr-ok{font-size:18px;font-weight:700;color:#15803d;white-space:nowrap}\n.emr-giu{display:flex;justify-content:space-between;gap:10px 24px;flex-wrap:wrap;margin-top:16px;font-size:19px;color:#5b4a6b}\n.emr-giu a{color:#6d2e8f;font-weight:700}\n@media(max-width:700px){.emr{padding:22px 16px}.emr-tit{font-size:30px}.emr-tit span{font-size:40px}.emr-conto{text-align:left}\n .emr-riga{grid-template-columns:44px minmax(0,1fr);padding:14px}.emr-riga .emr-btn,.emr-riga .emr-ok{grid-column:1/-1}\n .emr-seg{width:40px;height:40px}.emr-cosa{font-size:20px}}\n.emr-faccia{width:64px;height:64px;flex:0 0 64px;border-radius:50%;background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23fff' d='M12 1.5c.6 4.7 2.2 8.3 10.5 10.5C14.2 14.2 12.6 17.8 12 22.5 11.4 17.8 9.8 14.2 1.5 12 9.8 9.8 11.4 6.2 12 1.5Z'/%3E%3Ccircle cx='19.5' cy='4.5' r='1.6' fill='%23fff'/%3E%3C/svg%3E\") center/58% no-repeat,linear-gradient(135deg,#b57edc,#6d2e8f);box-shadow:0 3px 10px rgba(109,46,143,.3)}\n.emr-tutto .emr-num{color:#15803d}\n@media(max-width:700px){.emr-sx{align-items:flex-start}.emr-faccia{width:52px;height:52px;flex-basis:52px}}\n";
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function client() { try { if (typeof sb !== 'undefined' && sb && sb.rpc) return sb; } catch (e) {} return window._gc || null; }

  function riga(ok, cosa, dett, btn, azione) {
    return '<div class="emr-riga ' + (ok ? 'emr-si' : 'emr-no') + '"><div class="emr-seg">' + (ok ? '✓' : '✗') + '</div>' +
      '<div><div class="emr-cosa">' + cosa + '</div><div class="emr-dett">' + dett + '</div></div>' +
      (ok ? '<span class="emr-ok">Fatto</span>' : '<button type="button" class="emr-btn" data-emr="' + azione + '">' + btn + '</button>') + '</div>';
  }

  function disegna(r) {
    var mancaProf = [];
    if (!r.logo) mancaProf.push('il logo');
    if (!r.descrizione) mancaProf.push(r.descrizione_n ? 'la descrizione più lunga (ne hai ' + r.descrizione_n + ' lettere su 150)' : 'la descrizione della tua impresa');
    if (!r.telefono) mancaProf.push('il telefono');
    if (!r.citta) mancaProf.push('la città');
    if (!r.mestiere) mancaProf.push('il mestiere');
    var prof = mancaProf.length === 0;
    var n = (r.piva ? 1 : 0) + (r.foto ? 1 : 0) + (prof ? 1 : 0) + (r.sito ? 1 : 0);
    var fotoN = +r.foto_n || 0;
    var h = '<div class="emr-testa"><div class="emr-sx"><div class="emr-faccia" aria-hidden="true"></div>' +
      '<div><div class="emr-tit">' + (n === 4 ? '<span>Emilia</span> ti consiglia ai clienti' : '<span>Emilia</span> può consigliarti ai clienti') + '</div>' +
      '<div class="emr-sub">' + (n === 4 ? 'Hai tutto in ordine: Emilia ti consiglia ai clienti della tua zona. Gratis.' : 'Emilia consiglia ai clienti della tua zona solo le imprese con tutto in ordine. Gratis.') + '</div></div></div>' +
      '<div class="emr-conto"><div class="emr-num">' + n + ' <small>su 4</small></div><div class="emr-barra"><i style="width:' + (n * 25) + '%"></i></div></div></div>';
    h += riga(r.piva, 'Partita IVA', r.piva ? esc(r.piva_testo) : (r.piva_testo ? 'Da controllare: deve avere 11 cifre' : 'Manca la partita IVA'), 'Scrivi la partita IVA', 'profilo');
    h += riga(r.foto, 'Almeno 3 foto dei tuoi lavori', r.foto ? 'Ne hai ' + fotoN : (fotoN ? 'Ne hai ' + fotoN + ': ' + (3 - fotoN === 1 ? 'ne manca 1' : 'ne mancano ' + (3 - fotoN)) : 'Non hai ancora foto'), 'Carica le foto', 'foto');
    h += riga(prof, 'Profilo completo', prof ? 'Logo, descrizione, telefono, città e mestiere' : 'Manca: ' + mancaProf.join(', '), 'Completa il profilo', 'profilo');
    h += riga(r.sito, 'Un sito internet', r.sito ? esc(r.sito_testo) : 'Va bene qualsiasi sito', 'Scrivi il tuo sito', 'profilo');
    h += '<div class="emr-giu"><span>' + (n === 4 ? 'Tutto in ordine.' : (4 - n === 1 ? 'Ti manca 1 cosa.' : 'Ti mancano ' + (4 - n) + ' cose.')) + '</span>' +
      '<a href="voto-impresa.html" data-emr="voto">Che voto ha il tuo sito? &rarr;</a></div>';
    return { html: h, tutto: n === 4 };
  }

  function azione(a) {
    if (a === 'foto') {
      if (typeof showSectionById === 'function') { showSectionById('foto-lavori'); window.scrollTo(0, 0); }
      return;
    }
    if (a === 'profilo') { location.href = 'modifica-profilo.html'; return; }
    /* 15 dic 2026: il riquadro del voto (#vp-voto) non c'è più nei pannelli → la pagina del voto */
    if (a === 'voto') { var v = document.getElementById('vp-voto'); if (v) v.scrollIntoView({ behavior: 'smooth', block: 'start' }); else location.href = 'voto-impresa.html'; }
  }

  var tentativi = 0;
  function avvio() {
    var c = client();
    /* 15 dic 2026: #vp-voto non c'è più → subito sotto «Il tuo sito web» (#sw-vt), senza aspettare 6 s */
    var dove = document.getElementById('vp-voto') || document.getElementById('sw-vt');
    if (!c || !dove) { if (++tentativi < 40) setTimeout(avvio, 300); return; }
    if (document.getElementById('emr')) return;
    Promise.resolve(c.rpc('emilia_miei_requisiti')).then(function (res) {
      var r = res && res.data;
      if (document.getElementById('emr')) return;
      if (!r) { if (++tentativi < 40) setTimeout(avvio, 500); return; }
      if (!document.getElementById('emr-css')) { var st = document.createElement('style'); st.id = 'emr-css'; st.textContent = CSS; document.head.appendChild(st); }
      var d = disegna(r);
      var b = document.createElement('div'); b.className = 'emr' + (d.tutto ? ' emr-tutto' : ''); b.id = 'emr'; b.innerHTML = d.html;
      b.addEventListener('click', function (e) { var t = e.target.closest('[data-emr]'); if (!t) return; e.preventDefault(); azione(t.getAttribute('data-emr')); });
      var voto = document.getElementById('vp-voto');
      if (voto) voto.parentNode.insertBefore(b, voto); else dove.parentNode.insertBefore(b, dove.nextSibling);
    }, function (e) { console.warn('[emilia-requisiti]', e && e.message); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvio); else avvio();
})();
