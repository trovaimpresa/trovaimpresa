/* TrovaImpresa — «Compra e vendi» dentro Lavoro Edilizia — 13 dicembre 2026.
   Il riquadro in cima alla terza porta di lavoro-edilizia.html (#le-comp-mat):
     · chi non e' entrato vede «Per pubblicare entra con la tua impresa»
     · l'impresa iscritta compila: vendo/regalo/noleggio, cosa, foto (fino a 4), prezzo, citta', telefono
     · sotto, «I tuoi annunci» con Chiudi e Rinnova (30 giorni)
   Nome dell'impresa ed email li mette il DATABASE (trigger materiali_annunci_prima), non questa pagina.
   Le foto vanno nel deposito «compra-vendi», nella cartella col proprio id. Gli id sono UUID: solo data-*. */
(function () {
  'use strict';
  var box, sb, utente = null, impresa = null, foto = [], miei = [];

  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function dataIt(d) { return new Date(d + 'T12:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long' }); }
  function oggi() { return new Date().toISOString().slice(0, 10); }
  /* «1.500,50» · «1500,5» · «1.500» · «350 €» → numero; vuoto → null; scritto male → NaN */
  function numero(t) {
    t = String(t || '').replace(/[\s€]/g, '');
    if (!t) return null;
    if (t.indexOf(',') > -1) t = t.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
  }

  var RIGA = '<div class="f-comp-riga"><div class="f-av">📦</div><button type="button" class="f-box" data-cv="apri">Hai materiali avanzati o attrezzi fermi? Pubblicali qui</button>' +
    '<button type="button" class="f-cam" data-cv="apri" aria-label="Aggiungi foto">📷</button></div>';

  function ritorno() { return encodeURIComponent('/lavoro-edilizia?s=mat#annunci'); }

  function htmlOspite() {
    return '<div class="f-form" style="display:block;text-align:center;padding:10px">' +
      '<h3 style="font-size:22px;color:#0a2a4d;margin:4px 0 8px">Per pubblicare entra con la tua impresa</h3>' +
      '<p style="font-size:17px;color:#42546b;margin:0 0 14px">Guardare è libero. Per pubblicare serve essere iscritti: è gratis e ci vuole un minuto.</p>' +
      '<div class="f-azioni-form" style="justify-content:center"><a class="f-btn" href="/registrazione-impresa.html" style="text-decoration:none">Iscriviti gratis</a>' +
      '<a class="f-b" href="/login-impresa.html?redirect=compra-vendi" style="justify-content:center;font-size:17px">Sono già iscritto, entra</a></div></div>';
  }
  function htmlSenzaScheda() {
    return '<div class="f-form" style="display:block;text-align:center;padding:10px">' +
      '<h3 style="font-size:22px;color:#0a2a4d;margin:4px 0 8px">Per pubblicare serve la scheda della tua impresa</h3>' +
      '<p style="font-size:17px;color:#42546b;margin:0 0 14px">Sei entrato, ma il tuo account non ha ancora una scheda d\'impresa. Si fa gratis in un minuto.</p>' +
      '<div class="f-azioni-form" style="justify-content:center"><a class="f-btn" href="/registrazione-impresa.html" style="text-decoration:none">Crea la scheda gratis</a></div></div>';
  }
  function htmlModulo() {
    var tel = (impresa && (impresa.telefono || impresa.whatsapp)) || '';
    var citta = (impresa && impresa.citta) || '';
    return '<form class="f-form" id="cv-form" novalidate>' +
      '<h3 style="font-size:22px;color:#0a2a4d;margin:4px 0 4px">Pubblica materiali o attrezzature</h3>' +
      '<label>Cosa vuoi fare?</label><div class="le-tipo-sc" id="cv-tipo">' +
      '<label class="on"><input type="radio" name="cv-t" value="vendo" checked>Vendo</label>' +
      '<label><input type="radio" name="cv-t" value="regalo">Regalo</label>' +
      '<label><input type="radio" name="cv-t" value="noleggio">Noleggio</label></div>' +
      '<label for="cv-genere">È un materiale o un\'attrezzatura?</label><select id="cv-genere"><option value="attrezzatura">Attrezzatura o macchinario</option><option value="materiale">Materiale</option></select>' +
      '<label for="cv-titolo">Cosa offri</label><input type="text" id="cv-titolo" maxlength="120" placeholder="Es. Betoniera 350 litri a scoppio">' +
      '<label for="cv-desc">Descrizione</label><textarea id="cv-desc" maxlength="2000" placeholder="Com\'è, quanto è stata usata, dove si ritira"></textarea>' +
      (window.emiliaScrive ? '<div style="margin:8px 0 4px">' + window.emiliaScrive.bottone('annuncio', '#cv-desc', 'premi «Pubblica l\'annuncio»') + '</div>' : '') +
      '<label>Foto (fino a 4)</label><div class="f-foto-zona" data-cv="foto" role="button" tabindex="0">📷 Aggiungi le foto<small>La prima è quella che si vede nell\'elenco</small></div>' +
      '<input type="file" id="cv-file" accept="image/*" multiple hidden><div class="f-anteprime" id="cv-ante"></div>' +
      '<div id="cv-prezzo-box"><div class="le-prezzo-riga"><div><label for="cv-prezzo">Prezzo (€)</label><input type="text" inputmode="decimal" id="cv-prezzo" placeholder="Es. 350"></div>' +
      '<div><label for="cv-unita">Il prezzo è</label><select id="cv-unita"><option value="totale">Totale</option><option value="al giorno">Al giorno</option><option value="alla settimana">Alla settimana</option>' +
      '<option value="al mese">Al mese</option><option value="al pezzo">Al pezzo</option><option value="al metro quadro">Al metro quadro</option></select></div></div>' +
      '<p class="le-nota">Vuota = prezzo da concordare.</p></div>' +
      '<div class="f-due"><div><label for="cv-citta">Città</label><input type="text" id="cv-citta" maxlength="80" value="' + esc(citta) + '"></div>' +
      '<div><label for="cv-tel">Telefono</label><input type="text" id="cv-tel" inputmode="tel" maxlength="30" value="' + esc(tel) + '"></div></div>' +
      '<p class="le-nota">Nome dell\'impresa ed email li prendiamo dalla tua scheda: <b>' + esc(impresa.nome_attivita || impresa.nome || '') + '</b>.</p>' +
      '<div class="f-privacy">L\'annuncio resta online 30 giorni. Lo chiudi o lo rinnovi qui sotto, in «I tuoi annunci».</div>' +
      '<div class="f-azioni-form"><button type="submit" class="f-btn" id="cv-invia">Pubblica l\'annuncio</button>' +
      '<button type="button" class="f-btn-2" data-cv="chiudi">Annulla</button></div><div class="f-msg" id="cv-msg"></div></form>';
  }
  /* ✦ 16 dic 2026 — «Emilia la scrive per te» (js/emilia-scrive.js): la descrizione
     dell'annuncio, solo con quello che l'impresa ha scritto. Pubblica l'impresa. */
  if (window.emiliaScrive) window.emiliaScrive.dati.annuncio = function () {
    var titolo = $('#cv-titolo') ? $('#cv-titolo').value.trim() : '';
    if (titolo.length < 3) { var t = $('#cv-titolo'); if (t) t.focus(); return 'Scrivi prima «Cosa offri»: Emilia parte da lì.'; }
    var tipo = (box.querySelector('input[name="cv-t"]:checked') || {}).value || 'vendo';
    return { nome: (impresa && (impresa.nome_attivita || impresa.nome)) || '', tipo: tipo,
      genere: $('#cv-genere') ? $('#cv-genere').value : '', cosa: titolo, citta: $('#cv-citta') ? $('#cv-citta').value.trim() : '' };
  };

  function htmlMiei() {
    if (!miei.length) return '';
    var o = oggi();
    return '<div class="le-miei"><h4>I tuoi annunci</h4>' + miei.map(function (m) {
      var scaduto = m.scade_il < o, stato = !m.attivo ? 'Chiuso' : scaduto ? 'Scaduto il ' + dataIt(m.scade_il) : 'Online fino al ' + dataIt(m.scade_il);
      var vicino = !m.attivo || scaduto || (new Date(m.scade_il) - new Date(o)) / 864e5 <= 7;
      return '<div class="le-mio"><b>' + esc(m.titolo) + '<br><small>' + esc(stato) + ' · ' + (m.visite || 0) + (m.visite === 1 ? ' visita' : ' visite') + '</small></b>' +
        (m.attivo && !scaduto ? '<a class="f-b" href="/compra-vendi-annuncio?id=' + encodeURIComponent(m.id) + '">Vedi</a>' : '') +
        (vicino ? '<button type="button" data-cv="rinnova" data-id="' + esc(m.id) + '">' + (m.attivo && !scaduto ? 'Rinnova 30 giorni' : 'Rimetti online') + '</button>' : '') +
        (m.attivo && !scaduto ? '<button type="button" class="rosso" data-cv="togli" data-id="' + esc(m.id) + '">Chiudi</button>' : '') + '</div>';
    }).join('') + '</div>';
  }

  function disegna(aperto) {
    box.classList.toggle('aperto', !!aperto);
    var dentro = '';
    if (aperto) dentro = !utente ? htmlOspite() : !impresa ? htmlSenzaScheda() : htmlModulo();
    box.innerHTML = RIGA + dentro + (utente && impresa ? htmlMiei() : '');
    foto = [];
    if (aperto) { var t = $('#cv-titolo'); if (t) t.focus(); }
  }

  function caricaMiei() {
    if (!utente) return Promise.resolve();
    return sb.from('materiali_annunci').select('id,titolo,attivo,scade_il,visite,created_at').eq('user_id', utente.id)
      .order('created_at', { ascending: false }).limit(50).then(function (r) { miei = r.data || []; });
  }

  function comprimi(file) {
    return new Promise(function (ok) {
      var img = new Image(), u = URL.createObjectURL(file);
      img.onload = function () {
        var k = Math.min(1, 1600 / Math.max(img.width, img.height));
        var c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function (b) { URL.revokeObjectURL(u); ok(b); }, 'image/jpeg', 0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(u); ok(null); };
      img.src = u;
    });
  }
  function anteprime() {
    $('#cv-ante').innerHTML = foto.map(function (f, i) {
      return '<div><img src="' + URL.createObjectURL(f) + '" alt=""><button type="button" data-cv="togli-foto" data-i="' + i + '" aria-label="Togli la foto">×</button></div>';
    }).join('');
  }
  function msg(t, tipo) { var m = $('#cv-msg'); if (m) { m.className = 'f-msg ' + (tipo || ''); m.textContent = t || ''; } }

  function invia(ev) {
    ev.preventDefault();
    var tipo = (box.querySelector('input[name="cv-t"]:checked') || {}).value || 'vendo';
    var titolo = $('#cv-titolo').value.trim(), citta = $('#cv-citta').value.trim(), tel = $('#cv-tel').value.trim();
    var prezzo = tipo === 'regalo' ? null : numero($('#cv-prezzo').value);
    if (titolo.length < 3) return msg('Scrivi cosa offri (almeno 3 lettere).', 'err');
    if (citta.length < 2) return msg('Scrivi la città dove si ritira.', 'err');
    if (prezzo !== null && isNaN(prezzo)) return msg('Il prezzo va scritto con i numeri, per esempio 350 oppure 1.500,50.', 'err');
    var btn = $('#cv-invia'); btn.disabled = true; msg(foto.length ? 'Carico le foto…' : 'Pubblico…');
    var caricate = [], catena = Promise.resolve();
    foto.slice(0, 4).forEach(function (f) {
      catena = catena.then(function () {
        return comprimi(f).then(function (blob) {
          if (!blob) return;
          var percorso = utente.id + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg';
          return sb.storage.from('compra-vendi').upload(percorso, blob, { contentType: 'image/jpeg' }).then(function (r) {
            if (r.error) throw r.error;
            caricate.push(sb.storage.from('compra-vendi').getPublicUrl(percorso).data.publicUrl);
          });
        });
      });
    });
    catena.then(function () {
      return sb.from('materiali_annunci').insert({
        tipo: tipo, genere: $('#cv-genere').value, titolo: titolo, descrizione: $('#cv-desc').value.trim() || null,
        prezzo: prezzo, prezzo_unita: $('#cv-unita').value, citta: citta,
        regione: (window.tiRegioneDi && window.tiRegioneDi(citta)) || null, telefono: tel || null, foto: caricate
      }).select('id');
    }).then(function (r) {
      if (r.error || !r.data || !r.data.length) throw (r.error || new Error('nessuna riga'));
      return caricaMiei().then(function () {
        disegna(false);
        box.insertAdjacentHTML('afterbegin', '<div class="f-ok-box"><div style="font-size:2.4rem">✅</div><h3>Annuncio pubblicato</h3><p>Resta online 30 giorni. Lo trovi qui sotto, in «I tuoi annunci».</p></div>');
        if (window.tiRicaricaAnnunci) window.tiRicaricaAnnunci();
      });
    }).catch(function () {
      btn.disabled = false; msg('Non sono riuscito a pubblicare. Controlla la connessione e riprova.', 'err');
    });
  }

  function cambia(id, campi) {
    return sb.from('materiali_annunci').update(campi).eq('id', id).select('id').then(function (r) {
      if (r.error || !r.data || !r.data.length) throw new Error('non aggiornato');
      return caricaMiei();
    }).then(function () { disegna(box.classList.contains('aperto')); if (window.tiRicaricaAnnunci) window.tiRicaricaAnnunci(); })
      .catch(function () { if (window.tiAvviso) window.tiAvviso('Non ci sono riuscito. Riprova fra poco.'); });
  }

  function avvia() {
    box = $('#le-comp-mat'); sb = window.tiSbLavoro;
    if (!box || !sb) return;
    disegna(false);
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cv]'); if (!b) return;
      var a = b.getAttribute('data-cv');
      if (a === 'apri') return disegna(true);
      if (a === 'chiudi') return disegna(false);
      if (a === 'foto') return $('#cv-file').click();
      if (a === 'togli-foto') { foto.splice(+b.getAttribute('data-i'), 1); return anteprime(); }
      if (a === 'rinnova') { b.disabled = true; return cambia(b.getAttribute('data-id'), { scade_il: oggi(), attivo: true }); }
      if (a === 'togli') { b.disabled = true; return cambia(b.getAttribute('data-id'), { attivo: false }); }
    });
    box.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.getAttribute('data-cv') === 'foto') { e.preventDefault(); $('#cv-file').click(); }
    });
    box.addEventListener('change', function (e) {
      if (e.target.id === 'cv-file') {
        foto = foto.concat([].slice.call(e.target.files || []).filter(function (f) { return /^image\//.test(f.type); })).slice(0, 4);
        e.target.value = ''; anteprime();
      }
      if (e.target.name === 'cv-t') {
        box.querySelectorAll('#cv-tipo label').forEach(function (l) { l.classList.toggle('on', l.querySelector('input').checked); });
        $('#cv-prezzo-box').hidden = e.target.value === 'regalo';
      }
    });
    box.addEventListener('submit', function (e) { if (e.target.id === 'cv-form') invia(e); });
    /* chi e' entrato: la sua impresa e i suoi annunci */
    sb.auth.getSession().then(function (r) {
      var s = r.data && r.data.session; if (!s) return;
      utente = s.user;
      return sb.from('imprese').select('id,nome_attivita,nome,telefono,whatsapp,citta').eq('user_id', utente.id).order('id').limit(1)
        .then(function (ri) { impresa = (ri.data && ri.data[0]) || null; return caricaMiei(); })
        .then(function () { disegna(false); });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvia); else avvia();
})();
