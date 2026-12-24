/* ============================================================
   PANNELLI — LA TESTATA E' QUELLA DELLA PAGINA PUBBLICA
   Codice UGUALE nei tre pannelli (impresa, artigiano, professionisti).
   24 dic 2026, deciso da Alex («ne facciamo uno e basta»): «Personalizza
   pannello» non c'e' piu'. Copertina, logo, colore e scritte si scelgono in
   «Modifica la tua pagina» (crea-profilo.html) e il pannello li copia.
   Dai salvataggi vecchi si legge solo colore_header (chi l'aveva scelto lo
   tiene); nome_pannello, font, sfondo, tema scuro e misura non si usano piu'.
   Si carica PRIMA dello script grande della pagina.
   Usa dalla pagina: sb, impresaCorrente; da js/sito-web-comune.js: i colori.
   ============================================================ */

function applicaBannerHero(url) {
  const cover = document.getElementById('dash-cover');
  if (!cover) return;
  cover.style.backgroundImage = url ? `url("${url}")` : '';
  cover.classList.toggle('ha-banner', !!url);
  cover.style.display = url ? '' : 'none';   /* senza foto niente fascia vuota */
  window.sitoFormaFoto(cover, url);
}
/* ⛔ _posSicura E' SCRITTA DUE VOLTE, qui e in profilo-impresa.html, e devono
   restare identiche carattere per carattere: se una accettasse un valore che
   l'altra rifiuta, l'impresa vedrebbe un'inquadratura e il cliente un'altra,
   e la pagina funzionerebbe lo stesso — nessuno se ne accorgerebbe.
   banco-riposiziona.js confronta l'impronta md5 delle due copie.
   ⚠️ Quello che entra qui finisce dentro uno STILE: si accettano solo due
   numeri da 0 a 100 con la percentuale, tutto il resto diventa «50% 50%». */
function _posSicura(p){
  var m=/^(\d{1,3})% (\d{1,3})%$/.exec(String(p==null?'':p).trim());
  if(!m)return '50% 50%';
  var x=parseInt(m[1],10), y=parseInt(m[2],10);
  if(!(x>=0&&x<=100&&y>=0&&y<=100))return '50% 50%';
  return x+'% '+y+'%';
}
function applicaPosCopertina(pos){
  var cover=document.getElementById('dash-cover');
  if(!cover)return;
  var p=_posSicura(pos);
  /* la posizione va scritta su TUTTI E DUE: la fascia disegna lo sfondo e
     `.cover-img` gli sta sopra con la stessa immagine ereditata. Scriverla su
     uno solo lascia l'altro tagliato dal centro. */
  cover.style.backgroundPosition=p;
  var ci=cover.querySelector('.cover-img');
  if(ci)ci.style.backgroundPosition=p;
}
function applicaPosLogo(pos){
  var img=document.getElementById('dash-logo-img');
  if(img)img.style.objectPosition=_posSicura(pos);
}
/* lo stesso colore che vede il cliente (js/scheda-nuova.js, veste) */
function applicaAspettoPagina(pers) {
  const hero = document.getElementById('dash-hero'), nome = document.getElementById('dash-nome-impresa');
  if (!hero) return;
  const s = (pers && pers.scheda) || {};
  const c1 = window.SITO_COLORI[s.colore] ? window.SITO_COLORI[s.colore].c1
    : window.sitoScurisci(pers.colore_header || '') || window.SITO_COLORI.blu.c1;
  hero.style.background = `linear-gradient(135deg, ${c1}, color-mix(in srgb, ${c1} 70%, black))`;
  const k = window.SITO_CARATTERI[s.car] ? s.car : 'moderno', F = window.SITO_CARATTERI[k];
  let f = document.getElementById('dash-font');
  if (!f) { f = document.createElement('style'); f.id = 'dash-font'; document.head.appendChild(f); }
  f.textContent = window.sitoCaratteriCss(k);
  if (nome) { nome.style.setProperty('font-family', F.tit, 'important'); nome.style.setProperty('font-weight', F.peso, 'important'); }
}
function applicaPersonalizzazioneDashboard() {
  const pers = (impresaCorrente && impresaCorrente.personalizzazione) || {};
  applicaAspettoPagina(pers);
  applicaBannerHero(pers.banner_url || impresaCorrente.foto_copertina_url || '');
  applicaPosCopertina(pers.banner_pos);
  applicaPosLogo(pers.logo_pos);
  const sidebarLogo = document.querySelector('.sidebar-logo');
  if (sidebarLogo) {
    const small = sidebarLogo.querySelector('small');
    const smallHtml = small ? small.outerHTML : '';
    const haCustomLogo = impresaCorrente.logo_url && impresaCorrente.logo_url !== '/img/logo.png';
    sidebarLogo.innerHTML = haCustomLogo
      ? `<img src="${impresaCorrente.logo_url}" style="max-height:40px;width:auto">${smallHtml}`
      : smallHtml;
  }
}
async function salvaCardOrdine() {
  const card_ordine = Array.from(document.querySelectorAll('.dash-quick-grid [data-card-id]')).map(el => el.dataset.cardId);
  const personalizzazione = { ...(impresaCorrente.personalizzazione || {}), card_ordine };
  await sb.from('imprese').update({ personalizzazione }).eq('id', impresaCorrente.id);
  impresaCorrente.personalizzazione = personalizzazione;
}
