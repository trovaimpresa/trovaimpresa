/* ============================================================
   completa-profilo.js — TrovaImpresa
   13 dic 2026 (rivisto alle 11:21 con Alex): «COMPILA IL TUO PROFILO»
   all'ingresso del pannello. Niente percentuali, niente lucchetti, niente
   fascia: «all'inizio ci sarà solamente da compilare il profilo, una volta
   compilato si clicca Accedi e si apre il sito con tutte le sue funzionalità».

   - Chi la vede: profilo_mio().sbloccato === false. Lo decide il database
     (sql/2026-12-13-profilo-completo.sql): si entra con 6 cose su 7 fatte
     (P.IVA, 3 foto, logo, descrizione >= 150, telefono, città, mestiere).
     Per ora SOLO le imprese iscritte dal 13 dic 10:30 UTC: per quelle già
     iscritte Alex deciderà dopo. Mai: imprese di prova / fondatore.
   - Le richieste dei clienti si leggono sempre (riga «Hai N richieste»),
     e c'è «Esci» in alto (consigliato da Claude, approvato da Alex).
   - Telefono e P.IVA si salvano da soli quando sono giusti; logo e foto si
     caricano qui; la descrizione la può scrivere Emilia (resta lilla finché
     non si salva); città e mestiere portano a modifica-profilo.html.
   - Usa le cose della pagina: `sb`, `impresaCorrente`, preparaFileUpload,
     caricaLogoImpresa, showSectionById, doLogout.
   - Esposto: window.tiProfilo (ultimo stato) · window.tiProfiloAggiorna().
   - 14 dic 2026 (ok di Alex sull'anteprima): LOGO AUTOMATICO. Le imprese
     bloccate si fermavano su foto + logo. A chi non ha il logo si propone un
     tondo blu a quadretti con le iniziali e bordo arancione: «Usa questo
     logo» lo disegna su un canvas e lo carica con caricaLogoImpresa (stessa
     strada del logo caricato a mano). Sotto le foto: «Vanno bene anche foto
     fatte col telefono».
   ============================================================ */
(function () {
  'use strict';
  var DESCR_MIN = 150;
  var _stato = null, _richieste = 0, _aperta = false;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function client() { try { if (typeof sb !== 'undefined' && sb && sb.rpc) return sb; } catch (e) {} return null; }
  function impresa() { try { if (typeof impresaCorrente !== 'undefined' && impresaCorrente && impresaCorrente.id) return impresaCorrente; } catch (e) {} return null; }
  function soloCifre(s) { return String(s == null ? '' : s).replace(/\D/g, ''); }
  function telOk(t) {
    var s = String(t == null ? '' : t).replace(/[\s.\-()\/]/g, '').replace(/^(\+39|0039)/, '');
    return /^\d+$/.test(s) && !/^(\d)\1+$/.test(s) && (/^3\d{8,9}$/.test(s) || /^0\d{5,10}$/.test(s));
  }

  var CSS = [
    '#tpi{position:fixed;inset:0;z-index:2147480000;background:#f1f5f9;overflow-y:auto;color:#0f172a;',
    'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif}',
    '#tpi .tpi-top{background:#0a2a4d;color:#fff;padding:16px 28px;display:flex;justify-content:space-between;align-items:center;gap:12px}',
    '#tpi .tpi-marca{font-size:26px;font-weight:800}#tpi .tpi-marca span{color:#ff8800}',
    '#tpi .tpi-esci{color:#fff;font-size:17px;font-weight:700;background:none;border:2px solid rgba(255,255,255,.4);border-radius:10px;padding:8px 16px;cursor:pointer;font-family:inherit}',
    '#tpi .tpi-box{max-width:980px;margin:30px auto;background:#fff;border-radius:20px;box-shadow:0 10px 30px rgba(15,23,42,.1);padding:34px 40px}',
    '#tpi h1{font-size:36px;margin:0 0 6px;color:#0a2a4d;line-height:1.2}',
    '#tpi .tpi-sub{font-size:20px;color:#475569;margin:0 0 18px}',
    '#tpi .tpi-ric{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;background:#fff7ed;border:2px solid #fed7aa;border-radius:12px;padding:14px 18px;margin-bottom:14px;font-size:19px;font-weight:700;color:#9a3412}',
    '#tpi .tpi-riga{display:grid;grid-template-columns:48px 220px minmax(0,1fr);gap:16px;align-items:center;padding:16px 0;border-top:1px solid #e2e8f0}',
    '#tpi .tpi-seg{width:42px;height:42px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:800}',
    '#tpi .si .tpi-seg{background:#dcfce7;color:#15803d}#tpi .no .tpi-seg{background:#fee2e2;color:#b91c1c}',
    '#tpi .tpi-nome{font-size:21px;font-weight:700;color:#0a2a4d}',
    '#tpi input,#tpi textarea{font:inherit;font-size:19px;padding:12px 14px;border:2px solid #cbd5e1;border-radius:10px;width:100%;box-sizing:border-box;background:#fff;color:#0f172a}',
    '#tpi .si input{border-color:#86efac;background:#f0fdf4}',
    '#tpi textarea{min-height:120px;line-height:1.5}',
    '#tpi textarea.tpi-lilla{border-color:#b57edc;background:#f6effb;color:#4a1d63}',
    '#tpi .tpi-btn{font:inherit;font-size:18px;font-weight:700;border:0;border-radius:10px;padding:12px 20px;cursor:pointer;color:#fff;background:#0066ff;white-space:nowrap;text-decoration:none;display:inline-block}',
    '#tpi .tpi-btn.arancio{background:#ff8800}#tpi .tpi-logo.auto{width:110px;height:110px;flex:0 0 110px}',
    '#tpi .tpi-btn.lil{background:#6d2e8f}#tpi .tpi-btn.bianco{background:#fff;color:#0a2a4d;border:2px solid #cbd5e1}',
    '#tpi .tpi-btn:disabled{opacity:.6;cursor:wait}',
    '#tpi .tpi-fila{display:flex;gap:10px;flex-wrap:wrap;align-items:center}',
    '#tpi .tpi-val{font-size:19px;color:#0f172a}',
    '#tpi .tpi-foto{width:110px;height:84px;border-radius:10px;border:2px dashed #94a3b8;display:flex;align-items:center;justify-content:center;font-size:34px;color:#64748b;background:#f8fafc center/cover no-repeat;cursor:pointer}',
    '#tpi .tpi-foto.piena{border:0;cursor:default}',
    '#tpi .tpi-logo{width:84px;height:84px;border-radius:50%;background:#e2e8f0 center/cover no-repeat;flex:0 0 84px}',
    '#tpi .tpi-nota{font-size:17px;color:#64748b}#tpi .tpi-nota.err{color:#b91c1c;font-weight:700}#tpi .tpi-nota.ok{color:#15803d;font-weight:700}',
    '#tpi .tpi-giu{margin-top:24px;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;border-top:2px solid #e2e8f0;padding-top:22px}',
    '#tpi .tpi-msg{font-size:20px;font-weight:700;color:#b91c1c}#tpi .tpi-msg.ok{color:#15803d}',
    '#tpi .tpi-accedi{font:inherit;font-size:22px;font-weight:800;border:0;border-radius:12px;padding:18px 36px;background:#cbd5e1;color:#475569;cursor:not-allowed}',
    '#tpi .tpi-accedi.on{background:#16a34a;color:#fff;cursor:pointer;box-shadow:0 4px 14px rgba(22,163,74,.35)}',
    '#tpi-torna{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:2147480001;background:#0a2a4d;color:#fff;border:0;border-radius:12px;',
    'padding:14px 24px;font:700 18px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.25);cursor:pointer}',
    '@media(max-width:700px){#tpi .tpi-box{margin:14px 10px;padding:22px 16px}#tpi h1{font-size:27px}#tpi .tpi-sub{font-size:18px}',
    '#tpi .tpi-riga{grid-template-columns:42px minmax(0,1fr)}#tpi .tpi-riga>:nth-child(3){grid-column:1/-1}',
    '#tpi .tpi-accedi{width:100%}#tpi .tpi-top{padding:12px 14px}#tpi .tpi-marca{font-size:22px}#tpi .tpi-foto{width:86px;height:70px}}'
  ].join('');

  /* quante cose mancano per entrare: in UN posto (lo usa anche il banco) */
  function mancano(s) {
    var n = 0;
    ['piva', 'foto', 'logo', 'descrizione', 'telefono', 'citta', 'mestiere'].forEach(function (k) { if (!s || s[k] !== true) n++; });
    var soglia = (s && s.soglia) || 6;
    return Math.max(0, n - (7 - soglia));
  }
  window._tpiMancano = mancano;

  /* LOGO AUTOMATICO — le iniziali dal nome, senza le parole di forma
     giuridica (srl, sas, di…). Due parole → due iniziali; una → una. */
  var VUOTE = /^(s\.?r\.?l\.?s?|s\.?a\.?s\.?|s\.?n\.?c\.?|s\.?p\.?a\.?|srls?|sas|snc|spa|di|de|del|della|e|ed|&|il|la|lo|le|gli|i|ditta|impresa|soc|societa|società)$/i;
  function iniziali(nome) {
    var parole = String(nome || '').replace(/[^\p{L}\p{N}&.'’\s]/gu, ' ').split(/\s+/).filter(function (w) { return w && !VUOTE.test(w) && /[\p{L}\p{N}]/u.test(w); });
    if (!parole.length) parole = String(nome || '').split(/\s+/).filter(function (w) { return /[\p{L}\p{N}]/u.test(w); });
    var a = parole.slice(0, 2).map(function (w) { return (w.match(/[\p{L}\p{N}]/u) || [''])[0]; }).join('');
    return (a || 'TI').toUpperCase();
  }
  window._tpiIniziali = iniziali;
  function disegnaLogo(testo) {
    var L = 512, cv = document.createElement('canvas'); cv.width = cv.height = L;
    var x = cv.getContext('2d');
    x.fillStyle = '#0a2a4d'; x.fillRect(0, 0, L, L);
    x.strokeStyle = 'rgba(255,255,255,.09)'; x.lineWidth = 2;
    for (var g = 0; g <= L; g += 40) { x.beginPath(); x.moveTo(g, 0); x.lineTo(g, L); x.moveTo(0, g); x.lineTo(L, g); x.stroke(); }
    x.strokeStyle = '#ff8800'; x.lineWidth = 22; x.beginPath(); x.arc(L / 2, L / 2, L / 2 - 16, 0, Math.PI * 2); x.stroke();
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = 'bold ' + (testo.length > 1 ? 200 : 240) + 'px "Trebuchet MS",Arial,sans-serif';
    x.fillText(testo, L / 2, L / 2 + 12);
    return cv;
  }
  var _logoAuto = null;   /* { testo, url } — si ridisegna solo se cambia il nome */
  function logoAuto() {
    var imp = impresa() || {}, t = iniziali(imp.nome_attivita || imp.nome);
    if (!_logoAuto || _logoAuto.testo !== t) { try { _logoAuto = { testo: t, url: disegnaLogo(t).toDataURL('image/png') }; } catch (e) { _logoAuto = { testo: t, url: '' }; } }
    return _logoAuto;
  }
  async function usaLogoAuto(b) {
    if (typeof window.caricaLogoImpresa !== 'function') { nota('tpi-logo-n', 'Non sono riuscito a salvare il logo. Riprova.', 'err'); return; }
    b.disabled = true; nota('tpi-logo-n', 'Salvo…');
    try {
      var blob = await new Promise(function (ok) { disegnaLogo(logoAuto().testo).toBlob(ok, 'image/png'); });
      if (!blob) throw new Error('canvas');
      var file = new File([blob], 'logo.png', { type: 'image/png' });
      await window.caricaLogoImpresa({ target: { files: [file] } });
      await aggiorna();
      var s = _stato || {};
      if (!s.logo) throw new Error('non salvato');
    } catch (er) { b.disabled = false; nota('tpi-logo-n', 'Non sono riuscito a salvare il logo. Riprova.', 'err'); }
  }

  function riga(ok, nome, dentro) {
    return '<div class="tpi-riga ' + (ok ? 'si' : 'no') + '"><div class="tpi-seg">' + (ok ? '✓' : '✗') + '</div>' +
      '<div class="tpi-nome">' + nome + '</div><div>' + dentro + '</div></div>';
  }

  function disegna() {
    var s = _stato, imp = impresa() || {};
    var box = document.getElementById('tpi');
    if (!box) {
      if (!document.getElementById('tpi-css')) { var st = document.createElement('style'); st.id = 'tpi-css'; st.textContent = CSS; document.head.appendChild(st); }
      box = document.createElement('div'); box.id = 'tpi'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Compila il tuo profilo');
      document.body.appendChild(box);
      box.addEventListener('click', clic);
      box.addEventListener('change', cambio);
    }
    var vecchia = box.querySelector('#tpi-descr');
    var testoDescr = vecchia ? vecchia.value : String(imp.descrizione || '');
    var lilla = vecchia && vecchia.classList.contains('tpi-lilla');
    document.documentElement.style.overflow = 'hidden';
    var nFoto = +s.foto_n || 0, slot = '';
    for (var i = 0; i < 3; i++) slot += i < nFoto ? '<div class="tpi-foto piena" style="background-color:#94a3b8"></div>' : '<label class="tpi-foto" title="Aggiungi una foto">+<input type="file" accept="image/*" multiple data-tpi="foto" hidden></label>';
    var m = mancano(s);
    box.innerHTML =
      '<div class="tpi-top"><div class="tpi-marca">Trova<span>Impresa</span></div><button type="button" class="tpi-esci" data-tpi="esci">Esci</button></div>' +
      '<div class="tpi-box"><h1>Benvenuto! Compila il tuo profilo</h1>' +
      '<p class="tpi-sub">È gratis. Poi clicchi «Accedi al sito» e si apre tutto.</p>' +
      (_richieste ? '<div class="tpi-ric"><span>' + (_richieste === 1 ? 'Hai 1 richiesta di un cliente' : 'Hai ' + _richieste + ' richieste di clienti') + '</span><button type="button" class="tpi-btn" data-tpi="richieste">Leggile</button></div>' : '') +
      riga(s.telefono, 'Telefono', '<input id="tpi-tel" type="tel" inputmode="tel" placeholder="Es. 333 123 4567" value="' + esc(imp.telefono || '') + '"><div class="tpi-nota" id="tpi-tel-n"></div>') +
      riga(s.citta, 'Città', s.citta ? '<span class="tpi-val">' + esc(imp.citta || '') + '</span>' : '<a class="tpi-btn bianco" href="/modifica-profilo.html">Aggiungi la città</a>') +
      riga(s.mestiere, 'Mestiere', s.mestiere ? '<span class="tpi-val">' + esc(imp.mestiere || (imp.mestieri || [])[0] || '') + '</span>' : '<a class="tpi-btn bianco" href="/modifica-profilo.html">Scegli il mestiere</a>') +
      (s.logo
        ? riga(true, 'Logo', '<div class="tpi-fila"><div class="tpi-logo"' + (imp.logo_url ? ' style="background-image:url(\'' + esc(imp.logo_url) + '\')"' : '') + '></div>' +
            '<label class="tpi-btn bianco">Cambia<input type="file" accept="image/*" data-tpi="logo" hidden></label><span class="tpi-nota" id="tpi-logo-n"></span></div>')
        : riga(false, 'Logo', '<div class="tpi-fila"><div class="tpi-logo auto"' + (logoAuto().url ? ' style="background-image:url(\'' + logoAuto().url + '\')"' : '') + '></div>' +
            '<div><div class="tpi-val" style="font-weight:700;margin-bottom:8px">Non hai un logo? Te l\'abbiamo fatto noi con le tue iniziali.</div>' +
            '<div class="tpi-fila"><button type="button" class="tpi-btn arancio" data-tpi="logo-auto">Usa questo logo</button>' +
            '<label class="tpi-btn bianco">Carico il mio logo<input type="file" accept="image/*" data-tpi="logo" hidden></label></div>' +
            '<span class="tpi-nota" id="tpi-logo-n">Puoi cambiarlo quando vuoi.</span></div></div>')) +
      riga(s.piva, 'Partita IVA', '<input id="tpi-piva" inputmode="numeric" placeholder="11 cifre" maxlength="16" value="' + esc(s.piva_testo || '') + '"><div class="tpi-nota" id="tpi-piva-n"></div>') +
      riga(s.descrizione, 'Descrizione', '<textarea id="tpi-descr" maxlength="500" data-no-dettato placeholder="Cosa fai, in che zona lavori, come lavori.">' + esc(testoDescr) + '</textarea>' +
        '<div class="tpi-fila" style="margin-top:8px"><button type="button" class="tpi-btn lil" data-tpi="emilia">&#10022; Emilia la scrive per te</button>' +
        '<button type="button" class="tpi-btn" data-tpi="salva-descr">Salva</button><span class="tpi-nota" id="tpi-descr-n"></span></div>') +
      riga(s.foto, '3 foto dei lavori', '<div class="tpi-fila">' + slot + '<span class="tpi-nota" id="tpi-foto-n">' + (nFoto ? 'Ne hai ' + nFoto : '') + '</span></div>' +
        (nFoto < 3 ? '<div class="tpi-val" style="font-weight:700;margin-top:8px">Vanno bene anche foto fatte col telefono.</div>' : '')) +
      '<div class="tpi-giu"><span class="tpi-msg' + (m ? '' : ' ok') + '">' + (m ? 'Compila le caselle rosse' : 'Fatto!') + '</span>' +
      '<button type="button" class="tpi-accedi' + (m ? '' : ' on') + '" data-tpi="accedi"' + (m ? ' aria-disabled="true"' : '') + '>Accedi al sito &rarr;</button></div></div>';
    var ta = box.querySelector('#tpi-descr');
    if (lilla) ta.classList.add('tpi-lilla');
    contaDescr();
    ta.addEventListener('input', contaDescr);
  }

  function contaDescr() {
    var ta = document.getElementById('tpi-descr'), n = document.getElementById('tpi-descr-n');
    if (!ta || !n) return;
    var k = ta.value.trim().length;
    n.className = 'tpi-nota' + (k >= DESCR_MIN ? ' ok' : '');
    n.textContent = k >= DESCR_MIN ? k + ' lettere: va bene' : k + ' lettere: ne servono almeno ' + DESCR_MIN;
  }

  function nota(id, testo, cls) { var n = document.getElementById(id); if (n) { n.className = 'tpi-nota' + (cls ? ' ' + cls : ''); n.textContent = testo; } }

  async function salva(campi) {
    var imp = impresa(), c = client(); if (!imp || !c) throw new Error('pagina non pronta');
    var r = await c.from('imprese').update(campi).eq('id', imp.id).select('id');
    if (r.error || !r.data || !r.data.length) throw new Error((r.error && r.error.message) || 'nessuna riga');
    Object.keys(campi).forEach(function (k) { imp[k] = campi[k]; });
  }

  async function cambio(e) {
    var t = e.target;
    if (t.id === 'tpi-tel') {
      if (!telOk(t.value)) { nota('tpi-tel-n', 'Controlla il numero: es. 333 123 4567', 'err'); return; }
      try { await salva({ telefono: t.value.trim() }); await aggiorna(); } catch (er) { nota('tpi-tel-n', 'Non sono riuscito a salvare. Riprova.', 'err'); }
      return;
    }
    if (t.id === 'tpi-piva') {
      var p = soloCifre(t.value);
      if (p.length !== 11 || /^0+$/.test(p)) { nota('tpi-piva-n', 'La partita IVA ha 11 cifre', 'err'); return; }
      try { await salva({ partita_iva: p }); await aggiorna(); } catch (er) { nota('tpi-piva-n', 'Non sono riuscito a salvare. Riprova.', 'err'); }
      return;
    }
    var a = t.getAttribute && t.getAttribute('data-tpi');
    if (a === 'logo' && t.files && t.files[0]) {
      nota('tpi-logo-n', 'Carico…');
      try {
        if (typeof window.caricaLogoImpresa !== 'function') throw new Error('manca');
        await window.caricaLogoImpresa({ target: { files: [t.files[0]] } });
        await aggiorna();
      } catch (er) { nota('tpi-logo-n', 'Non sono riuscito a caricare il logo. Riprova.', 'err'); }
      return;
    }
    if (a === 'foto' && t.files && t.files.length) { caricaFoto([].slice.call(t.files, 0, 3)); }
  }

  async function caricaFoto(files) {
    var imp = impresa(), c = client();
    nota('tpi-foto-n', 'Carico ' + files.length + ' foto…');
    try {
      var u = await c.auth.getUser(); var uid = u && u.data && u.data.user && u.data.user.id;
      if (!uid || !imp) throw new Error('sessione scaduta');
      for (var i = 0; i < files.length; i++) {
        var f = files[i];
        var prep = typeof window.preparaFileUpload === 'function' ? await window.preparaFileUpload(f) : { file: f };
        if (prep.errore) throw new Error(prep.errore);
        var ext = prep.compressa ? 'jpg' : ((f.name || '').split('.').pop() || 'jpg');
        var path = imp.id + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.' + ext;
        var up = await c.storage.from('foto-lavori').upload(path, prep.file, { upsert: false, contentType: prep.compressa ? 'image/jpeg' : f.type, cacheControl: '31536000' });
        if (up.error) throw new Error(up.error.message);
        var url = c.storage.from('foto-lavori').getPublicUrl(path).data.publicUrl;
        var ins = await c.from('lavori_foto').insert({ owner_id: uid, foto: url, titolo: '', descrizione: '', pubblico: true }).select('id');
        if (ins.error || !ins.data || !ins.data.length) throw new Error((ins.error && ins.error.message) || 'nessuna riga');
      }
      await aggiorna();
    } catch (er) { nota('tpi-foto-n', 'Una foto non è partita: ' + ((er && er.message) || 'riprova') + '.', 'err'); }
  }

  async function emilia(b) {
    var imp = impresa() || {}, ta = document.getElementById('tpi-descr');
    var lavori = Array.isArray(imp.mestieri) ? imp.mestieri.filter(Boolean) : [];
    if (imp.specializzazioni) lavori = lavori.concat(String(imp.specializzazioni).split(/[,;\n]/).map(function (x) { return x.trim(); }).filter(Boolean));
    var dati = { campo: 'descr', nome: imp.nome_attivita || imp.nome || '', mestiere: imp.mestiere || lavori[0] || '', citta: imp.citta || '',
      lavori: lavori.slice(0, 12), testo: ta.value.trim(), prima: b.__prima || '' };
    b.disabled = true; var dopo = b.innerHTML; b.textContent = 'Emilia sta scrivendo…'; nota('tpi-descr-n', '');
    try {
      var h = { 'Content-Type': 'application/json' };
      var se = await client().auth.getSession(); var tk = se && se.data && se.data.session && se.data.session.access_token;
      if (tk) h.Authorization = 'Bearer ' + tk;
      var r = await fetch('/.netlify/functions/ai-claude', { method: 'POST', headers: h, body: JSON.stringify({ azione: 'sito-testo', prompt: JSON.stringify(dati) }) });
      var j = await r.json().catch(function () { return null; });
      if (r.status === 429) throw new Error('Per oggi hai usato tutti gli aiuti di Emilia. Riprova domani o scrivila tu.');
      if (!r.ok || !j || !j.risposta) throw new Error((j && j.error) || 'Emilia non è riuscita a scrivere. Riprova.');
      ta.value = String(j.risposta).replace(/\s*\n\s*/g, ' ').trim().slice(0, 500);
      b.__prima = ta.value; ta.classList.add('tpi-lilla'); contaDescr();
      dopo = '&#10022; Un\'altra proposta';
    } catch (er) { nota('tpi-descr-n', (er && er.message) || 'Connessione assente. Riprova.', 'err'); }
    b.disabled = false; b.innerHTML = dopo;
  }

  async function clic(e) {
    var b = e.target.closest('[data-tpi]'); if (!b || b.tagName === 'INPUT') return;
    var a = b.getAttribute('data-tpi');
    if (a === 'esci') { if (typeof window.doLogout === 'function') window.doLogout(); else location.href = '/'; return; }
    if (a === 'richieste') { chiudi(true); if (typeof window.showSectionById === 'function') window.showSectionById('preventivi'); return; }
    if (a === 'emilia') { emilia(b); return; }
    if (a === 'logo-auto') { usaLogoAuto(b); return; }
    if (a === 'salva-descr') {
      var ta = document.getElementById('tpi-descr'), t = ta.value.trim();
      if (t.length < DESCR_MIN) { nota('tpi-descr-n', 'Servono almeno ' + DESCR_MIN + ' lettere (ne hai ' + t.length + '). Scrivi ancora o fatti aiutare da Emilia.', 'err'); ta.focus(); return; }
      b.disabled = true;
      try { await salva({ descrizione: t }); ta.classList.remove('tpi-lilla'); await aggiorna(); }
      catch (er) { b.disabled = false; nota('tpi-descr-n', 'Non sono riuscito a salvare. Riprova.', 'err'); }
      return;
    }
    if (a === 'accedi') { if (_stato && _stato.sbloccato) chiudi(false); }
  }

  /* chiude la pagina. `perLeggere`: va a leggere le richieste, poi si torna */
  function chiudi(perLeggere) {
    var box = document.getElementById('tpi'); if (box) box.remove();
    document.documentElement.style.overflow = '';
    _aperta = false;
    if (perLeggere && !document.getElementById('tpi-torna')) {
      var t = document.createElement('button'); t.type = 'button'; t.id = 'tpi-torna'; t.textContent = '← Torna a compilare il profilo';
      t.onclick = function () { t.remove(); _aperta = true; disegna(); };
      document.body.appendChild(t);
    }
  }

  function aggiorna() {
    var c = client(); if (!c) return Promise.resolve(null);
    return Promise.resolve(c.rpc('profilo_mio')).then(function (r) {
      var s = r && r.data; if (!s || r.error) return null;
      _stato = s; window.tiProfilo = s;
      if (_aperta) disegna();
      return s;
    }, function () { return null; });
  }
  window.tiProfiloAggiorna = aggiorna;

  var tentativi = 0;
  async function avvio() {
    var c = client(), imp = impresa();
    if (!c || !imp) { if (++tentativi < 60) setTimeout(avvio, 300); return; }
    var s = await aggiorna();
    if (!s || s.sbloccato || s.vetrina_spenta === true) return;   /* chi può entrare non vede niente; chi ha la scheda spenta (porta del gestionale) neppure: lo decide il 17 dic come nel gestionale */
    try {
      var r = await c.from('preventivi_safe').select('id', { count: 'exact', head: true }).eq('impresa_id', imp.id);
      _richieste = (r && r.count) || 0;
    } catch (e) { _richieste = 0; }
    _aperta = true; disegna();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvio); else avvio();
})();
