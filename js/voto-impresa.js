/* =====================================================================
   12 dic 2026 — «CHE VOTO HA LA TUA IMPRESA?» — la pagina /voto-impresa
   Passi: 1) link del sito  2) tre domande  3) voto su 10 con cosa manca.
   I controlli li fa netlify/edge-functions/voto-impresa.js (/api/voto-impresa).
   ⛔ Il voto NON si salva da nessuna parte: lo vede solo chi l'ha chiesto.
   ⛔ Il conto del voto sta in calcolaVoto(): e' puro, lo prova
      tools/banco-voto-impresa.mjs. Se si cambiano i pesi, si cambia il banco.
   Dai pannelli si arriva con ?sito=...&torna=/pannello-xxx.html (o ?nosito=1).
   ===================================================================== */
(function () {
  'use strict';

  // ---------- IL CONTO (puro) ----------
  // Pesi su 10: lucchetto 1 · telefono 1 · velocita' 1,5 · numero di telefono 1 ·
  // indirizzo 0,5 · Google 2 (titolo, frase, titolo grande, dati: 0,5 l'uno) ·
  // domande 3 (recensioni, foto, scheda Google: 1 l'una).
  // Velocita' non misurata: si conta sul resto e si riporta su 10.
  // Senza sito: contano solo le domande (massimo 3).
  function calcolaVoto(d, r) {
    r = r || {};
    var ok = [], ko = [];
    var punti = 0, massimo = 0;
    function voce(peso, buona, siTesto, noTesto, noSotto, siSotto) {
      if (buona === null) return; // non si sa (sito fatto col JavaScript): non conta
      massimo += peso;
      if (buona) { punti += peso; ok.push({ t: siTesto, s: siSotto || '' }); }
      else ko.push({ t: noTesto, s: noSotto || '' });
    }
    var conSito = !!(d && d.trovato);
    if (conSito) {
      voce(1, d.lucchetto, 'Ha il lucchetto', 'Manca il lucchetto', 'Il browser scrive «Non sicuro» e il cliente si spaventa', 'Il sito è sicuro');
      voce(1, d.telefonoAdatto, 'Si vede bene sul telefono', 'Sul telefono si vede male', 'Le scritte vengono piccole: bisogna allargare con le dita');
      var v = d.velocita;
      if (v && v.misurata) {
        var sec = v.secondi ? ' in ' + numero(v.secondi) + ' secondi' : '';
        massimo += 1.5;
        if (v.punteggio >= 90) { punti += 1.5; ok.push({ t: 'Veloce sul telefono', s: 'Si apre' + sec }); }
        else if (v.punteggio >= 50) { punti += 0.75; ko.push({ t: 'Sul telefono è un po’ lento', s: 'Si apre' + sec }); }
        else ko.push({ t: 'Sul telefono è lento', s: 'Si apre' + sec + ': chi aspetta se ne va' });
      }
      voce(1, d.telefono, 'Telefono ben visibile', 'Non si trova il telefono', 'Il cliente non sa come chiamarti');
      voce(0.5, d.indirizzo, 'Indirizzo visibile', 'Manca l’indirizzo', 'Il cliente non sa dove lavori');
      voce(0.5, d.titoloBuono, 'Il titolo dice cosa fai', 'Google non capisce cosa fai',
        d.titolo ? 'Il titolo dice solo «' + d.titolo.slice(0, 40) + '»' : 'La pagina non ha un titolo');
      voce(0.5, d.descrizione, 'Ha la frase per Google', 'Manca la frase per Google', 'È la riga che Google mostra sotto il tuo nome');
      voce(0.5, d.h1, 'Ha il titolo grande in pagina', 'Manca il titolo grande in pagina', 'Chi apre il sito non capisce subito cosa fai');
      voce(0.5, d.datiStrutturati, 'Google sa che sei un’impresa', 'Mancano i dati per Google', 'Nome, indirizzo e telefono scritti apposta per Google');
    } else {
      ko.push({ t: 'Non hai un sito', s: 'Chi ti cerca su Google trova le altre imprese' });
    }
    voce(1, r.recensioni === true, 'Recensioni dei clienti', 'Mancano le recensioni', 'Il cliente si fida di chi ha già lavorato bene');
    voce(1, r.foto === true, 'Foto dei tuoi lavori', 'Mancano le foto dei lavori', 'Il cliente vuole vedere cosa sai fare');
    voce(1, r.maps === true, 'Scheda su Google Maps', 'Manca la scheda su Google Maps', 'Chi cerca «impresa vicino a me» non ti trova');

    var voto;
    if (conSito) voto = massimo > 0 ? (punti / massimo) * 10 : 0;
    else voto = punti; // senza sito: al massimo 3
    voto = Math.round(voto * 2) / 2; // mezzi voti
    if (voto > 10) voto = 10;
    return { voto: voto, ok: ok, ko: ko, conSito: conSito, giudizio: giudizio(voto) };
  }
  function giudizio(v) {
    if (v >= 9) return 'Ottimo: ti trovano bene';
    if (v >= 7.5) return 'Buono, manca poco';
    if (v >= 6) return 'Buono, ma perdi clienti';
    if (v >= 4) return 'Da sistemare: perdi clienti';
    return 'Perdi molti clienti';
  }
  function numero(n) { return String(n).replace('.', ','); }

  if (typeof module !== 'undefined' && module.exports) module.exports = { calcolaVoto: calcolaVoto };
  if (typeof window === 'undefined') return;
  window.calcolaVoto = calcolaVoto;

  // ---------- LA PAGINA ----------
  var $ = function (id) { return document.getElementById(id); };
  var stato = { dati: null, velocita: null, attesaVel: null, risposte: {}, nosito: false, url: '' };
  var q = new URLSearchParams(location.search);
  var torna = q.get('torna');
  if (torna && !/^\/pannello-(impresa|artigiano|professionisti)(\.html)?$/.test(torna)) torna = null;

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function mostra(id) { var el = $(id); el.hidden = false; setTimeout(function () { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); }
  function avviso(t) { var a = $('vt-avviso'); a.textContent = t; a.hidden = !t; }

  function parti() {
    var testo = $('vt-link').value.trim();
    if (!testo) { avviso('Scrivi il link del tuo sito, per esempio www.latuaimpresa.it'); $('vt-link').focus(); return; }
    avviso('');
    var b = $('vt-via');
    b.disabled = true; b.textContent = 'Sto guardando il tuo sito…';
    stato.nosito = false; stato.dati = null; stato.velocita = null; stato.url = testo;
    var base = '/api/voto-impresa?url=' + encodeURIComponent(testo);
    // la velocita' parte subito, insieme: ci mette di piu'
    stato.attesaVel = fetch(base + '&parte=velocita').then(function (r) { return r.json(); })
      .catch(function () { return { misurata: false }; })
      .then(function (v) { stato.velocita = v; return v; });
    fetch(base).then(function (r) { return r.json(); }).catch(function () { return { trovato: false, motivo: 'rete' }; })
      .then(function (d) {
        b.disabled = false; b.textContent = 'Scopri il voto';
        if (d.errore === 'indirizzo-non-valido') { avviso('Questo link non va bene. Scrivilo così: www.latuaimpresa.it'); return; }
        if (!d.trovato) { avviso('Non riesco ad aprire il sito. Controlla il link e riprova.'); return; }
        stato.dati = d;
        $('vt-dom-tit').textContent = 'Ancora tre cose, poi il voto';
        mostra('domande-voto');
      });
  }

  function senzaSito(e) {
    if (e) e.preventDefault();
    avviso('');
    stato.nosito = true; stato.dati = null; stato.attesaVel = null; stato.url = '';
    $('vt-dom-tit').textContent = 'Nessun problema: tre domande e hai il voto';
    mostra('domande-voto');
  }

  function rispondi(chi, valore, bottone) {
    stato.risposte[chi] = valore;
    bottone.parentNode.querySelectorAll('button').forEach(function (x) { x.classList.toggle('sel', x === bottone); x.setAttribute('aria-pressed', x === bottone ? 'true' : 'false'); });
    if (['recensioni', 'foto', 'maps'].every(function (k) { return typeof stato.risposte[k] === 'boolean'; })) finisci();
  }

  function finisci() {
    if (!stato.nosito && !stato.dati) return;
    mostra('risultato');
    if (!stato.nosito && stato.velocita === null && stato.attesaVel) {
      $('vt-ris-dentro').innerHTML = '<p class="vt-attesa">Ancora qualche secondo: Google sta misurando quanto è veloce il tuo sito sul telefono…</p>';
      $('vt-porte').hidden = true;
      stato.attesaVel.then(disegna);
    } else disegna();
  }

  function disegna() {
    var d = stato.nosito ? { trovato: false } : Object.assign({}, stato.dati, { velocita: stato.velocita });
    var R = calcolaVoto(d, stato.risposte);
    var host = '';
    try { host = new URL(stato.dati.url).hostname; } catch (_e) {}
    $('vt-ris-tit').textContent = stato.nosito ? 'Il tuo voto' : 'Il voto di ' + host;
    var li = function (x) { return '<li>' + esc(x.t) + (x.s ? '<small>' + esc(x.s) + '</small>' : '') + '</li>'; };
    var nota = (!stato.nosito && !(stato.velocita && stato.velocita.misurata))
      ? '<p class="vt-giu">La velocità adesso Google non ce l’ha data: il voto è fatto sugli altri punti.</p>' : '';
    $('vt-ris-dentro').innerHTML =
      '<div class="vt-ris">' +
        '<div class="vt-voto"><div class="vt-cerchio"><div>' + numero(R.voto) + '<small>su 10</small></div></div><p>' + esc(R.giudizio) + '</p></div>' +
        '<div class="vt-col ok"><h3>Va bene</h3>' + (R.ok.length ? '<ul>' + R.ok.map(li).join('') + '</ul>' : '<p class="vt-vuoto">Ancora niente: si parte da qui.</p>') + '</div>' +
        '<div class="vt-col no"><h3>Da sistemare</h3>' + (R.ko.length ? '<ul>' + R.ko.map(li).join('') + '</ul>' : '<p class="vt-vuoto">Niente da sistemare. Bravo!</p>') + '</div>' +
      '</div>' + nota;
    $('vt-porte').hidden = false;
  }

  function avvio() {
    if (!$('vt-via')) return;
    $('vt-via').onclick = parti;
    $('vt-link').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); parti(); } });
    $('vt-nosito').onclick = senzaSito;
    document.querySelectorAll('[data-dom]').forEach(function (b) {
      b.onclick = function () { rispondi(b.getAttribute('data-dom'), b.getAttribute('data-val') === 'si', b); };
    });
    if (torna) {
      // arrivato dal pannello: niente «Iscriviti», si torna al pannello
      $('vt-p1').textContent = 'Torna al tuo pannello';
      $('vt-p1').href = torna;
      $('vt-p2').href = torna + '#sito-web';
    }
    if (q.get('nosito')) senzaSito();
    else if (q.get('sito')) { $('vt-link').value = q.get('sito'); parti(); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvio);
  else avvio();
})();
