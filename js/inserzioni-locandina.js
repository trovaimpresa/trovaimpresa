/* 10 dic 2026 — «Le tue inserzioni»: la locandina si sistema da sola il piu' possibile.
   - Sistemala da solo: carica una foto, scegli dalle tue foto, sposta e ingrandisci,
     guarda come si vede nello spazio vero (computer e telefono).
   - Fatelo voi: descrizione obbligatoria -> Alessio prepara 4 proposte ->
     il cliente ne sceglie una (va online da sola) o chiede di rifarle.
   Usa le variabili della pagina: sb, currentUser, currentImpresa, _tutti, carica(). */
(function () {
  var MIN_NOTA = 15;
  var _foto = null;          // foto dell'impresa (una volta sola)
  var _info = null;          // nome, mestiere, telefono per l'anteprima
  var _attesa = {};          // id -> { blob, url } immagine scelta, non ancora online
  var _vista = {};           // id -> 'pc' | 'tel'
  var _psel = {};            // id -> proposta scelta (1..4)

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function trova(id) { return (_tutti || []).find(function (x) { return String(x.id) === String(id); }); }
  function haProposte(a) { return a.sistemazione_richiesta_il && !a.sistemazione_fatta_il && Array.isArray(a.sistemazione_proposte) && a.sistemazione_proposte.length; }
  function telBello(t) {
    t = String(t || '').replace(/[^\d]/g, '').replace(/^39(?=\d{9,10}$)/, '');
    return t.length >= 9 ? t.slice(0, 3) + ' ' + t.slice(3, 6) + ' ' + t.slice(6) : t;
  }

  function info() {
    if (_info) return Promise.resolve(_info);
    var base = { nome: currentImpresa.nome_attivita || currentImpresa.nome || '' };
    return sb.from('imprese_pubbliche').select('nome,mestiere,telefono').eq('id', currentImpresa.id).maybeSingle()
      .then(function (r) { _info = (r && r.data) || base; return _info; })
      .catch(function () { _info = base; return _info; });
  }

  // ------------------------------------------------------------- HTML della scheda
  window.locandinaHTML = function (a) {
    var h = '<div class="ins-largo">';
    if (haProposte(a)) h += proposteHTML(a);
    h += daSoloHTML(a);
    if (!haProposte(a)) h += fateloVoiHTML(a);
    return h + '</div>';
  };

  function daSoloHTML(a) {
    function tasto(az, ic, t) { return '<button type="button" class="tasto" data-azione="' + az + '" data-id="' + a.id + '" id="t-' + az + '-' + a.id + '"><span class="ic">' + ic + '</span>' + t + '</button>'; }
    return '<div class="sez sez-blu"><div class="sez-t">✏️ Sistemala da solo</div><div class="sez-s">Cambi quando vuoi. Va online subito.</div>'
      + '<div class="tasti">' + tasto('carica', '📷', 'Carica una foto') + tasto('galleria', '🖼️', 'Scegli dalle tue foto')
      + tasto('ritaglia', '✋', 'Sposta e ingrandisci') + tasto('guarda', '👁️', 'Guarda come si vede') + '</div>'
      + '<div id="pan-' + a.id + '"></div><div id="rit-' + a.id + '"></div><div id="ante-' + a.id + '"></div></div>';
  }

  function fateloVoiHTML(a) {
    var inCorso = a.sistemazione_richiesta_il && !a.sistemazione_fatta_il;
    var h = '<div class="sez sez-ar"><div class="sez-t">🪄 Non hai tempo? Fatelo voi</div>';
    if (inCorso) {
      return h + '<div class="avviso-ar">⏳ Richiesta inviata. Ti mandiamo 4 proposte per email.</div>'
        + (a.sistemazione_nota ? '<div class="hai-scritto">Hai scritto: «' + esc(a.sistemazione_nota) + '»</div>' : '') + '</div>';
    }
    if (a.sistemazione_fatta_il) h += '<div class="avviso-ok">✅ La tua locandina è stata sistemata da noi. Se vuoi cambiarla ancora, scrivici qui sotto.</div>';
    return h + '<div class="sez-s">Ti prepariamo <b>4 proposte</b>, gratis. Tu scegli quella che ti piace.</div>'
      + '<label class="lab" for="snota-' + a.id + '">Cosa vuoi nella locandina? <i>*</i></label>'
      + '<textarea id="snota-' + a.id + '" data-conta="' + a.id + '" rows="3" maxlength="500" placeholder="Es.: foto del bagno rifatto, scritta «Ristrutturazioni chiavi in mano», colori blu e bianco"></textarea>'
      + '<div class="cont" id="sconta-' + a.id + '">0 / 500</div>'
      + '<div class="errore" id="serr-' + a.id + '" style="display:none">⚠️ Scrivi cosa vuoi (almeno ' + MIN_NOTA + ' lettere): senza, non sappiamo cosa prepararti.</div>'
      + '<div class="riga-azioni"><button class="btn btn-ar" data-azione="sistema" data-id="' + a.id + '" id="sbtn-' + a.id + '">Invia la richiesta</button></div></div>';
  }

  function proposteHTML(a) {
    var p = a.sistemazione_proposte, s = _psel[a.id];
    var h = '<div class="sez sez-verde"><div class="sez-t">🎉 Le tue ' + p.length + ' proposte sono pronte</div><div class="sez-s">Tocca quella che ti piace. Va online subito.</div><div class="prop">';
    p.forEach(function (u, i) {
      var n = i + 1;
      h += '<button type="button" class="pc' + (s === n ? ' sel' : '') + '" data-azione="psel" data-id="' + a.id + '" data-n="' + n + '">'
        + '<img src="' + esc(u) + '" alt="Proposta ' + n + '" loading="lazy"><span class="pc-n">Proposta ' + n + ' <span class="radio"></span></span></button>';
    });
    return h + '</div><div class="riga-azioni"><button class="btn btn-verde" data-azione="pscegli" data-id="' + a.id + '" id="pbtn-' + a.id + '"' + (s ? '' : ' disabled') + '>'
      + (s ? '✅ Metti online la n. ' + s : 'Tocca una proposta') + '</button>'
      + '<button class="btn btn-out btn-out-ar" data-azione="prifai" data-id="' + a.id + '">✋ Nessuna, cambiate questo…</button></div>'
      + '<div class="sez sez-ar" id="prif-box-' + a.id + '" style="display:none"><label class="lab" for="prif-' + a.id + '">Cosa dobbiamo cambiare? <i>*</i></label>'
      + '<textarea id="prif-' + a.id + '" rows="2" maxlength="480" placeholder="Es.: la 2 mi piace ma metti il telefono più grande"></textarea>'
      + '<div class="errore" id="prif-err-' + a.id + '" style="display:none">⚠️ Scrivi cosa cambiare (almeno ' + MIN_NOTA + ' lettere).</div>'
      + '<div class="riga-azioni"><button class="btn btn-ar" data-azione="prifmanda" data-id="' + a.id + '">Rifate le proposte</button></div></div>'
      + '<div class="msg" id="pmsg-' + a.id + '"></div></div>';
  }

  // ------------------------------------------------------------- anteprima nello spazio vero
  // Sotto la locandina, fuori dall'immagine: nome grande e mestiere (come sul sito).
  function anteprima(id, src, nuova) {
    var a = trova(id), box = document.getElementById('ante-' + id);
    if (!a || !box) return;
    var modo = _vista[id] || (window.matchMedia('(max-width:640px)').matches ? 'tel' : 'pc');
    info().then(function (inf) {
      var alto = /^hero-/.test(a.spazio_id);
      var mio = '<div class="pg-mio' + (alto ? ' alto' : '') + '"><img src="' + esc(src) + '" alt="">'
        + '<div class="pg-fascia">Vedi l\'impresa →</div></div>'
        + '<div class="pg-nome">' + esc(inf.nome || '') + '</div>'
        + (inf.mestiere ? '<div class="pg-mest">' + esc(inf.mestiere) + '</div>' : '')
        + '<div class="freccia-qui">⬆ la tua</div>';
      var vuoto = '<div class="pg-blk"></div>';
      var barra = '<div class="pg-barra">trovaimpresa.com/' + esc(String(a.citta || '').toLowerCase()) + '</div>';
      var pagina;
      if (modo === 'tel') {
        pagina = '<div class="pagina tel">' + barra + (alto ? mio + vuoto + vuoto : vuoto + mio + vuoto) + '</div>';
      } else {
        var lato = '<div class="pg-col">' + mio + '</div>', altro = '<div class="pg-col">' + vuoto + '</div>';
        var centro = '<div class="pg-col"><div class="pg-blk" style="height:70px"></div>' + vuoto + vuoto + '</div>';
        pagina = '<div class="pagina">' + barra + (/-sx/.test(a.spazio_id) ? lato + centro + altro : altro + centro + lato) + '</div>';
      }
      box.innerHTML = '<div class="ante"><div class="ante-t"><b>👁️ Così la vedono i clienti a ' + esc(a.citta || '') + '</b>'
        + '<span class="sw"><button type="button" data-azione="vista" data-modo="pc" data-id="' + id + '" class="' + (modo === 'pc' ? 'on' : '') + '">💻 Computer</button>'
        + '<button type="button" data-azione="vista" data-modo="tel" data-id="' + id + '" class="' + (modo === 'tel' ? 'on' : '') + '">📱 Telefono</button></span></div>'
        + pagina
        + (nuova ? '<div class="riga-azioni"><button class="btn" data-azione="metti" data-id="' + id + '" id="mbtn-' + id + '">✅ Metti online questa</button>'
                 + '<button class="btn btn-out" data-azione="annulla" data-id="' + id + '">Annulla</button><span class="msg" id="mmsg-' + id + '"></span></div>' : '')
        + '</div>';
      box.dataset.src = src; box.dataset.nuova = nuova ? '1' : '';
      box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }

  function accendi(id, az) {
    ['carica', 'galleria', 'ritaglia', 'guarda'].forEach(function (x) {
      var b = document.getElementById('t-' + x + '-' + id); if (b) b.classList.toggle('on', x === az);
    });
  }
  function pulisci(id) {
    ['pan-', 'rit-', 'ante-'].forEach(function (p) { var e = document.getElementById(p + id); if (e) e.innerHTML = ''; });
    if (_attesa[id]) { URL.revokeObjectURL(_attesa[id].url); delete _attesa[id]; }
  }
  function pronta(id, blob) {
    if (_attesa[id]) URL.revokeObjectURL(_attesa[id].url);
    _attesa[id] = { blob: blob, url: URL.createObjectURL(blob) };
    anteprima(id, _attesa[id].url, true);
  }

  // ------------------------------------------------------------- pulsanti
  // «Sposta e ingrandisci» lo apre gia' la pagina (apriRitaglio): qui si pulisce prima e si accende il tasto
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-azione="ritaglia"]');
    if (!b) return;
    var id = b.dataset.id;
    ['pan-', 'ante-'].forEach(function (p) { var x = document.getElementById(p + id); if (x) x.innerHTML = ''; });
    accendi(id, 'ritaglia');
  }, true);

  document.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-azione]');
    if (!b || !b.dataset.id) return;
    var id = b.dataset.id, az = b.dataset.azione, a = trova(id);
    if (!a) return;
    if (az === 'carica') {
      pulisci(id); accendi(id, az);
      document.getElementById('pan-' + id).innerHTML = '<div class="pan"><label class="f" for="cfile-' + id + '">Scegli la foto (PNG o JPG) — si adatta da sola allo spazio</label>'
        + '<input type="file" id="cfile-' + id + '" data-carica="' + id + '" accept="image/png,image/jpeg"></div>';
      document.getElementById('cfile-' + id).click();
    } else if (az === 'galleria') {
      pulisci(id); accendi(id, az); galleria(id);
    } else if (az === 'foto') {
      usaFoto(id, b.dataset.url, b);
    } else if (az === 'guarda') {
      pulisci(id); accendi(id, az);
      if (!a.logo_url) { document.getElementById('ante-' + id).innerHTML = '<p class="msg" style="margin-top:12px">Non hai ancora un\'immagine: caricane una.</p>'; return; }
      anteprima(id, a.logo_url, false);
    } else if (az === 'vista') {
      _vista[id] = b.dataset.modo;
      var box = document.getElementById('ante-' + id);
      anteprima(id, box.dataset.src, !!box.dataset.nuova);
    } else if (az === 'metti') {
      metti(id, b);
    } else if (az === 'annulla') {
      pulisci(id); accendi(id, '');
    } else if (az === 'psel') {
      _psel[id] = Number(b.dataset.n);
      b.parentNode.querySelectorAll('.pc').forEach(function (c) { c.classList.toggle('sel', c === b); });
      var pb = document.getElementById('pbtn-' + id); pb.disabled = false; pb.textContent = '✅ Metti online la n. ' + _psel[id];
    } else if (az === 'pscegli') {
      scegli(id, b);
    } else if (az === 'prifai') {
      var bx = document.getElementById('prif-box-' + id);
      bx.style.display = bx.style.display === 'none' ? 'block' : 'none';
      if (bx.style.display === 'block') document.getElementById('prif-' + id).focus();
    } else if (az === 'prifmanda') {
      var tx = document.getElementById('prif-' + id), t = tx.value.trim();
      if (t.length < MIN_NOTA) { document.getElementById('prif-err-' + id).style.display = 'block'; tx.classList.add('err'); tx.focus(); return; }
      mandaRichiesta(id, 'DA CAMBIARE: ' + t, b, 'rifare');
    }
  });

  document.addEventListener('change', function (e) {
    var inp = e.target.closest('input[data-carica]'); if (!inp) return;
    var id = inp.dataset.carica, f = inp.files[0]; if (!f) return;
    if (!/^image\/(png|jpe?g)$/.test(f.type)) { alert('Formato non valido: usa PNG o JPG.'); return; }
    (window.tiAdatta ? window.tiAdatta.file(f, 800, 520) : Promise.reject(new Error('no')))
      .then(function (bl) { pronta(id, bl); })
      .catch(function () { ridimensionaImmagine(f, 1200).then(function (r) { pronta(id, r.blob); }); });
  });

  document.addEventListener('input', function (e) {
    var t = e.target; if (!t.dataset || !t.dataset.conta) return;
    var id = t.dataset.conta;
    var c = document.getElementById('sconta-' + id); if (c) c.textContent = t.value.length + ' / 500';
    if (t.value.trim().length >= MIN_NOTA) { t.classList.remove('err'); var er = document.getElementById('serr-' + id); if (er) er.style.display = 'none'; }
  });

  // ------------------------------------------------------------- galleria
  function galleria(id) {
    var pan = document.getElementById('pan-' + id);
    pan.innerHTML = '<p class="msg" style="margin-top:12px">Carico le tue foto…</p>';
    var p = _foto ? Promise.resolve(_foto) : sb.rpc('foto_per_locandina').then(function (r) { if (r.error) throw r.error; _foto = r.data || []; return _foto; });
    p.then(function (lista) {
      if (!lista.length) { pan.innerHTML = '<p class="msg" style="margin-top:12px">Non hai ancora foto nel profilo. Usa «Carica una foto».</p>'; return; }
      pan.innerHTML = '<div class="galleria">' + lista.map(function (u, i) {
        return '<button type="button" class="gfoto" data-azione="foto" data-id="' + id + '" data-url="' + esc(u) + '"><img src="' + esc(u) + '" alt="Foto ' + (i + 1) + '" loading="lazy"></button>';
      }).join('') + '</div>';
    }).catch(function () { pan.innerHTML = '<p class="msg" style="margin-top:12px;color:#c92a2a">Non riesco a leggere le tue foto. Riprova tra poco.</p>'; });
  }

  function usaFoto(id, url, btn) {
    btn.parentNode.querySelectorAll('.gfoto').forEach(function (g) { g.classList.toggle('sel', g === btn); });
    var img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = function () {
      var c = window.tiAdatta && window.tiAdatta.canvas(img, 800, 520);
      if (!c) {
        c = document.createElement('canvas'); c.width = 800; c.height = 520;
        var k = Math.max(800 / img.width, 520 / img.height);
        c.getContext('2d').drawImage(img, (800 - img.width * k) / 2, (520 - img.height * k) / 2, img.width * k, img.height * k);
      }
      c.toBlob(function (bl) { if (bl) pronta(id, bl); }, 'image/jpeg', 0.9);
    };
    img.onerror = function () { alert('Questa foto non si riesce ad aprire. Provane un\'altra.'); };
    img.src = url;
  }

  // ------------------------------------------------------------- va online
  async function metti(id, btn) {
    var x = _attesa[id]; if (!x) return;
    var msg = document.getElementById('mmsg-' + id);
    btn.disabled = true; btn.textContent = 'Metto online…';
    try {
      var path = currentUser.id + '/pub_' + Date.now() + '.jpg';
      var up = await sb.storage.from('loghi-pubblicita').upload(path, x.blob, { contentType: 'image/jpeg' });
      if (up.error) throw new Error('Caricamento non riuscito: ' + up.error.message);
      var url = sb.storage.from('loghi-pubblicita').getPublicUrl(path).data.publicUrl;
      var res = await sb.from('annunci_pubblicitari').update({ logo_url: url }).eq('id', id).eq('impresa_id', currentImpresa.id).select('id');
      if (res.error) throw new Error(res.error.message);
      if (!res.data || !res.data.length) throw new Error('Modifica non consentita su questa inserzione.');
      delete _attesa[id];
      await carica();
      var m2 = document.getElementById('msg-' + id); if (m2) { m2.textContent = '✅ Fatto: la nuova locandina è già online.'; m2.style.color = '#1a7f43'; }
    } catch (e) {
      btn.disabled = false; btn.textContent = '✅ Metti online questa';
      if (msg) { msg.textContent = '❌ ' + e.message; msg.style.color = '#c92a2a'; }
    }
  }

  async function scegli(id, btn) {
    var n = _psel[id]; if (!n) return;
    btn.disabled = true; btn.textContent = 'Metto online…';
    try {
      var r = await sb.rpc('scegli_proposta_locandina', { p_annuncio: id, p_n: n });
      if (r.error) throw new Error(r.error.message);
      if (!r.data || !r.data.ok) throw new Error('Scelta non riuscita. Ricarica la pagina e riprova.');
      fetch('/.netlify/functions/richiesta-sistemazione-locandina', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
        body: JSON.stringify({ annuncio_id: id, tipo: 'scelta' })
      });
      delete _psel[id];
      await carica();
      var m2 = document.getElementById('msg-' + id); if (m2) { m2.textContent = '✅ Fatto: la proposta n. ' + n + ' è già online.'; m2.style.color = '#1a7f43'; }
    } catch (e) {
      btn.disabled = false; btn.textContent = '✅ Metti online la n. ' + n;
      var m = document.getElementById('pmsg-' + id); if (m) { m.textContent = '❌ ' + e.message; m.style.color = '#c92a2a'; }
    }
  }

  async function mandaRichiesta(id, nota, btn, tipo) {
    var testo = btn.textContent;
    btn.disabled = true; btn.textContent = 'Invio…';
    try {
      var r = await sb.rpc('chiedi_sistemazione_locandina', { p_annuncio: id, p_nota: nota });
      if (r.error) throw new Error(r.error.message);
      if (!r.data || !r.data.ok) throw new Error(r.data && r.data.motivo === 'nota_corta' ? 'Scrivi cosa vuoi (almeno ' + MIN_NOTA + ' lettere).' : 'Richiesta non consentita su questa inserzione.');
      fetch('/.netlify/functions/richiesta-sistemazione-locandina', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
        body: JSON.stringify({ annuncio_id: id, tipo: tipo || 'nuova' })
      });
      await carica();
    } catch (e) {
      alert('Richiesta non riuscita: ' + e.message);
      btn.disabled = false; btn.textContent = testo;
    }
  }

  // «Invia la richiesta» di Fatelo voi (data-azione="sistema": la chiama la pagina)
  window.chiediSistemazione = function (id, btn) {
    var t = document.getElementById('snota-' + id);
    var nota = t ? t.value.trim() : '';
    if (nota.length < MIN_NOTA) {
      var er = document.getElementById('serr-' + id); if (er) er.style.display = 'block';
      if (t) { t.classList.add('err'); t.focus(); }
      return;
    }
    mandaRichiesta(id, nota, btn, 'nuova');
  };
})();
