/* ============================================================
   PANNELLI — RIQUADRO «LA TUA PUBBLICITÀ» (1 dic 2026)
   Codice UGUALE nei tre pannelli (impresa, artigiano, professionisti).
   Al posto dell'email di fine prova (avviso-fine-prova-loghi.js, spenta
   il 30 nov): l'impresa vede nel suo pannello
     - la sua scheda, com'e' nelle pagine della sua citta' (stesso aspetto
       di js/loghi-ospiti.js)
     - quante volte l'hanno vista e cliccata (tabella loghi_statistiche,
       la RLS fa leggere solo le righe sue)
     - «Tieni questo spazio · 5 € al mese» e «Scegli un posto migliore»
   Se ha gia' uno spazio pagato e attivo: «Attiva fino al …».
   Si mette da solo sotto le 4 caselle dei numeri (.dash-stats).
   Usa dalla pagina: sb, impresaCorrente.
   ============================================================ */
(function () {
  'use strict';
  var FINE_PROVA = '2026-12-31';   // stessa data di js/loghi-ospiti.js
  var DAL = '8 novembre'  ;          // primo giorno di loghi_statistiche

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function num(n) { return Number(n || 0).toLocaleString('it-IT'); }
  function oggiTxt() { return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }); }
  function dataIt(s) {
    try { return new Date(s + 'T12:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }); }
    catch (e) { return s; }
  }

  function stile() {
    if (document.getElementById('tp-css')) return;
    var s = document.createElement('style');
    s.id = 'tp-css';
    s.textContent = [
      '.tp-box{background:#fff;border-radius:16px;box-shadow:0 4px 16px rgba(0,0,0,.08);border-top:4px solid #ff8800;padding:24px;margin:0 0 24px;display:flex;gap:28px;align-items:stretch}',
      '.tp-scheda{flex:0 0 300px;box-sizing:border-box;background:#fff;border:2px solid #0a2a4d;border-radius:16px;padding:18px 18px 20px;text-align:center;text-decoration:none;box-shadow:0 6px 20px rgba(10,42,77,.15);display:block}',
      '.tp-scheda .o-t{color:#ff8800;font-weight:800;font-size:15px;letter-spacing:.04em;text-transform:uppercase}',
      '.tp-scheda img{display:block;width:100%;height:150px;object-fit:contain;margin:12px 0}',
      '.tp-scheda .o-vuoto{height:150px;margin:12px 0;border:2px dashed #b8c4d4;border-radius:12px;display:flex;align-items:center;justify-content:center;color:#5f6b7a;font-weight:700;font-size:16px}',
      '.tp-scheda .o-n{color:#0a2a4d;font-weight:800;font-size:20px;line-height:1.25;overflow-wrap:anywhere}',
      '.tp-scheda .o-m{color:#4b5d73;font-size:16px;margin-top:4px}',
      '.tp-scheda .o-v{display:inline-block;margin-top:12px;background:#0066ff;color:#fff;font-weight:700;font-size:16px;padding:9px 18px;border-radius:10px}',
      '.tp-dx{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center}',
      '.tp-tit{font-size:24px;font-weight:800;color:#0a2a4d;margin:0 0 6px}',
      '.tp-dove{font-size:17px;color:#3c4a5c;line-height:1.5;margin:0 0 16px}',
      '.tp-num{display:flex;gap:14px;margin:0 0 16px}',
      '.tp-n{flex:1;border-radius:14px;padding:16px;text-align:center}',
      '.tp-n b{display:block;font-size:40px;font-weight:800;line-height:1}',
      '.tp-n span{display:block;font-size:16px;color:#3c4a5c;margin-top:6px;font-weight:600}',
      '.tp-n.v{background:#eef4ff}.tp-n.v b{color:#0066ff}',
      '.tp-n.c{background:#fff4e6}.tp-n.c b{color:#e06f00}',
      '.tp-vuoto{background:#eef4ff;border-radius:14px;padding:18px;margin:0 0 16px;font-size:18px;font-weight:700;color:#0a2a4d;line-height:1.4}',
      '.tp-nota{font-size:17px;color:#1a1a1a;line-height:1.5;margin:0 0 18px}',
      '.tp-nota.rossa{color:#b3261e;font-weight:700}',
      '.tp-btn{display:flex;gap:12px;flex-wrap:wrap}',
      '.tp-btn a,.tp-btn button{font:inherit;font-size:18px;font-weight:800;border-radius:12px;padding:15px 24px;min-height:52px;cursor:pointer;text-decoration:none;text-align:center;box-sizing:border-box}',
      '.tp-si{background:#ff8800;color:#fff;border:0}',
      '.tp-si:hover{background:#e67a00}',
      '.tp-altro{background:#fff;color:#0066ff;border:2px solid #0066ff}',
      '.tp-altro:hover{background:#eef4ff}',
      '@media (max-width:760px){',
      '.tp-box{flex-direction:column;gap:16px;padding:18px}',
      '.tp-dx{display:contents}',
      '.tp-tit{order:-2;margin:0}',
      '.tp-dove{order:-1;margin:0}',
      '.tp-num,.tp-nota,.tp-vuoto{margin:0}',
      '.tp-scheda{flex:none;width:100%;max-width:340px;margin:0 auto}',
      '.tp-tit{font-size:22px}',
      '.tp-n b{font-size:34px}',
      '.tp-btn a,.tp-btn button{width:100%;font-size:17px;padding:14px 10px}',
      '}',
      'body.theme-dark .tp-box{background:#1e2530}',
      'body.theme-dark .tp-tit,body.theme-dark .tp-nota{color:#f1f4f8}',
      'body.theme-dark .tp-dove{color:#c3ccd8}'
    ].join('\n');
    document.head.appendChild(s);
  }

  function linkPubblicita(citta, pk) {
    var q = [];
    if (pk) q.push('pk=' + encodeURIComponent(pk));
    if (citta) q.push('citta=' + encodeURIComponent(citta));
    return 'pubblicita.html' + (q.length ? '?' + q.join('&') : '');
  }

  function disegna(box, imp, stat, annuncio) {
    var citta = String(imp.citta || '').trim();
    var nome = String(imp.nome_attivita || imp.nome || '').trim() || 'La tua impresa';
    var haLogo = /^https:\/\//.test(String(imp.logo_url || ''));
    var oggi = oggiTxt();
    var inProva = oggi <= FINE_PROVA;

    var scheda = '<a class="tp-scheda" href="/profilo-impresa?id=' + encodeURIComponent(imp.id) + '" target="_blank" rel="noopener">'
      + '<div class="o-t">Imprese di ' + esc(citta || 'la tua città') + '</div>'
      + (haLogo ? '<img src="' + esc(imp.logo_url) + '" alt="Logo ' + esc(nome) + '">' : '<div class="o-vuoto">Il tuo logo</div>')
      + '<div class="o-n">' + esc(nome) + '</div>'
      + (imp.mestiere && imp.mestiere !== 'Altro' ? '<div class="o-m">' + esc(imp.mestiere) + '</div>' : '')
      + '<span class="o-v">Vedi la scheda</span></a>';

    // 1 dic 2026: se non c'e' ancora niente da contare, una frase al posto dei numeri a 0
    var vuoto = !(stat.viste > 0) && !(stat.clic > 0);
    var numeri = vuoto
      ? '<p class="tp-vuoto">I numeri arrivano appena i clienti visitano la tua città.</p>'
      : '<div class="tp-num">'
      + '<div class="tp-n v"><b>' + num(stat.viste) + '</b><span>volte vista</span></div>'
      // 1 dic 2026: «0 volte cliccata» scoraggia → i clic compaiono dal primo
      + (stat.clic > 0 ? '<div class="tp-n c"><b>' + num(stat.clic) + '</b><span>volte cliccata</span></div>' : '')
      + '</div>';

    var dove = '<p class="tp-dove">Così ti vedono i clienti nelle pagine di <b>' + esc(citta || 'la tua città') + '</b>.' + (vuoto ? '' : ' Numeri dall\'' + DAL + '.') + '</p>';
    var nota, bottoni;
    var altro = '<a class="tp-altro" href="' + linkPubblicita(citta) + '">Scegli un posto migliore</a>';

    if (annuncio) {
      nota = '<p class="tp-nota">Il tuo spazio è <b>attivo fino al ' + esc(dataIt(annuncio.data_fine)) + '</b>'
        + (annuncio.rinnovo_auto && !annuncio.disdetto_il ? ' e si rinnova da solo.' : '.') + '</p>';
      bottoni = altro;
    } else if (!haLogo) {
      nota = '<p class="tp-nota rossa">Senza logo la tua scheda non compare.</p>';
      bottoni = '<button type="button" class="tp-si" data-tp="logo">Metti il logo</button>' + altro;
    } else {
      nota = inProva
        ? '<p class="tp-nota">Gratis fino al <b>31 dicembre</b>. Dal 1° gennaio resta solo a chi prende uno spazio.</p>'
        : '<p class="tp-nota rossa">La prova gratis è finita: la tua scheda non compare più.</p>';
      bottoni = '<a class="tp-si" href="' + linkPubblicita(citta, 'piccolo') + '">Tieni questo spazio · 5 € al mese</a>' + altro;
    }

    box.innerHTML = scheda
      + '<div class="tp-dx"><h2 class="tp-tit">La tua pubblicità</h2>' + dove + numeri + nota
      + '<div class="tp-btn">' + bottoni + '</div></div>';

    var img = box.querySelector('.tp-scheda img');
    if (img) img.onerror = function () {
      var d = document.createElement('div'); d.className = 'o-vuoto'; d.textContent = 'Il tuo logo';
      img.replaceWith(d);
    };
    var bl = box.querySelector('[data-tp="logo"]');
    if (bl) bl.onclick = function () {
      var inp = document.getElementById('input-logo-impresa') || document.getElementById('input-logo');
      if (inp) inp.click(); else if (typeof showSection === 'function') showSection('personalizza');
    };
  }

  async function leggi(imp) {
    var stat = { viste: 0, clic: 0 };
    // una riga per giorno: si legge a pezzi da 1000 (limite di Supabase)
    for (var da = 0; ; da += 1000) {
      var r = await sb.from('loghi_statistiche').select('viste,clic')
        .eq('impresa_id', imp.id).order('giorno').range(da, da + 999);
      if (r.error) break;
      (r.data || []).forEach(function (x) { stat.viste += x.viste || 0; stat.clic += x.clic || 0; });
      if (!r.data || r.data.length < 1000) break;
    }
    var annuncio = null;
    try {
      var a = await sb.from('annunci_pubblicitari')
        .select('id,citta,spazio_id,data_fine,rinnovo_auto,disdetto_il,stato')
        .eq('impresa_id', imp.id).eq('stato', 'pagato').gte('data_fine', oggiTxt())
        .order('data_fine', { ascending: false }).limit(1);
      annuncio = (a.data && a.data[0]) || null;
    } catch (e) {}
    return { stat: stat, annuncio: annuncio };
  }

  var fatto = false;
  async function parti() {
    if (fatto) return;
    var imp = (typeof impresaCorrente !== 'undefined') ? impresaCorrente : null;
    // l'id vero dell'impresa e' un numero; prima del caricamento c'e' l'id dell'utente (uuid)
    if (!imp || !/^\d+$/.test(String(imp.id))) return;
    var stats = document.querySelector('#sec-dashboard .dash-stats');
    if (!stats) return;
    fatto = true;
    stile();
    var box = document.getElementById('tp-box');
    if (!box) {
      box = document.createElement('div');
      box.id = 'tp-box';
      box.className = 'tp-box';
      stats.parentNode.insertBefore(box, stats.nextSibling);
    }
    var dati = await leggi(imp);
    disegna(box, imp, dati.stat, dati.annuncio);
  }
  window.tpRidisegna = function () { fatto = false; parti(); };   // dopo il cambio del logo

  var giri = 0;
  var orologio = setInterval(function () {
    giri++;
    parti();
    if (fatto || giri > 60) clearInterval(orologio);
  }, 500);
})();
