/* =====================================================================
   NOTE-AGENDA — 5 dicembre 2026 — uguale nei 3 pannelli
   (pannello-impresa, pannello-artigiano, pannello-professionisti)

   Le NOTE della «La tua giornata» diventano una vera agenda:
   - ogni nota ha un GIORNO (si sceglie cliccando il calendario della giornata)
   - sul calendario un pallino nei giorni che hanno note
   - si scrive, si DETTA a voce («Parla»), si REGISTRA un vocale e lo si riascolta
   - si allegano FOTO e PDF
   - si modifica, si elimina (con i suoi file), si cerca
   - in cima sempre le ULTIME note

   Tabella: note_personali (giorno, allegati jsonb, updated_at) — sql/note-agenda.sql
   File: bucket PRIVATO «note-allegati», cartella = id utente (auth.uid()).
   Niente alert()/confirm(): messaggi e conferma dentro il riquadro.
   Sostituisce caricaNote / aggiungiNota / eliminaNota di pannelli-comuni.js.
   ===================================================================== */
(function () {
  'use strict';
  var BUCKET = 'note-allegati';
  var MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  var MAX_FILE = 15 * 1024 * 1024;

  var S = {
    note: [], urls: {}, giorno: null /* giorno scelto sul calendario, null = tutte */,
    modifica: null /* nota in modifica */, pronti: [] /* allegati non ancora salvati */,
    conferma: null, cerca: '', uid: null, occupato: false,
    rec: null, recChunks: [], recTimer: null, recSec: 0, sr: null, srAttivo: false
  };
  var el = {};

  function esc(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function due(n) { return (n < 10 ? '0' : '') + n; }
  function chiaveGiorno(d) { return d.getFullYear() + '-' + due(d.getMonth() + 1) + '-' + due(d.getDate()); }
  function oggiChiave() { return chiaveGiorno(new Date()); }
  function parteGiorno(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function giornoLungo(k) {
    var d = parteGiorno(k);
    var nome = d.toLocaleDateString('it-IT', { weekday: 'long' });
    return nome + ' ' + d.getDate() + ' ' + MESI[d.getMonth()] + (d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : '');
  }
  function etichettaGiorno(k) { return k === oggiChiave() ? 'oggi, ' + giornoLungo(k) : giornoLungo(k); }
  function mmss(s) { return Math.floor(s / 60) + ':' + due(s % 60); }
  function nomeSicuro(n) { return String(n || 'file').replace(/[^a-zA-Z0-9._-]/g, '_').slice(-60); }
  function kb(n) { return n > 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }

  /* ---------- stile ---------- */
  function stile() {
    if (document.getElementById('na-stile')) return;
    var s = document.createElement('style'); s.id = 'na-stile';
    s.textContent = [
      '.na-box{display:flex;flex-direction:column;min-width:0}',
      '.na-box [hidden],.na-nota [hidden]{display:none !important}',
      '#sec-dashboard .ti-giornata .tg-cal{display:flex;flex-direction:column}',
      '#sec-dashboard .ti-giornata .tg-cal #cal-griglia{flex:1 1 auto;grid-auto-rows:minmax(46px,1fr)}',
      '.na-box .na-testa{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:16px;font-weight:700;color:#0a2a4d;text-transform:none;letter-spacing:0}',
      '.na-box .na-testa button{font-size:15px;color:#0066ff;background:none;border:0;cursor:pointer;font-weight:700;padding:6px 4px;min-height:36px}',
      '.tg-note.na-box #widget-note{min-height:84px !important;width:100%;box-sizing:border-box}',
      '.na-barra{display:flex;flex-wrap:wrap;gap:8px}',
      '.na-btn{font-family:inherit;font-size:16px;font-weight:700;min-height:44px;padding:8px 14px;border-radius:12px;border:1.5px solid #d5dde8;background:#fff;color:#0a2a4d;cursor:pointer;display:inline-flex;align-items:center;gap:8px}',
      '.na-btn svg{width:20px;height:20px;flex:0 0 20px}',
      '.na-btn:hover{border-color:#0066ff;color:#0066ff}',
      '.na-btn.na-on{background:#dc2626;border-color:#dc2626;color:#fff}',
      '.na-btn.na-primario{background:#0066ff;border-color:#0066ff;color:#fff}',
      '.na-btn.na-primario:hover{background:#0052cc;color:#fff}',
      '.na-btn.na-rosso{background:#fff;border-color:#dc2626;color:#dc2626}',
      '.na-btn[disabled]{opacity:.55;cursor:default}',
      '.na-azioni{display:flex;flex-wrap:wrap;gap:8px}',
      '.na-quando{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px}',
      '.na-quando label{display:inline-flex;align-items:center;gap:8px;font-size:16px;font-weight:700;color:#0a2a4d;cursor:pointer}',
      '.na-quando input[type=time]{font-family:inherit;font-size:18px;min-height:44px;padding:6px 10px;border-radius:12px;border:1.5px solid #d5dde8;color:#0a2a4d;outline:none}',
      '.na-quando input[type=checkbox]{width:24px;height:24px;margin:0;cursor:pointer}',
      '.na-hint{font-size:14px;color:#5f6b7a;margin-top:-4px}',
      '.na-ora{color:#0066ff}',
      '.na-msg{font-size:15px;font-weight:600;color:#0a2a4d;min-height:0}',
      '.na-msg.na-err{color:#dc2626}',
      '.na-chips{display:flex;flex-direction:column;gap:6px}',
      '.na-chip{display:flex;align-items:center;gap:8px;border:1px solid #e3e8ef;border-radius:12px;padding:6px 8px;background:#f8fafc;font-size:15px;color:#0a2a4d;min-width:0}',
      '.na-chip img{width:44px;height:44px;object-fit:cover;border-radius:8px;flex:0 0 44px}',
      '.na-chip audio{height:36px;flex:1;min-width:0}',
      '.na-chip .na-nome{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.na-chip button{border:0;background:none;color:#dc2626;font-size:20px;cursor:pointer;min-width:36px;min-height:36px;font-weight:700}',
      '.na-cerca{width:100%;box-sizing:border-box;font-family:inherit;font-size:16px;min-height:44px;padding:8px 12px;border-radius:12px;border:1.5px solid #d5dde8;outline:none}',
      '.na-lista{display:flex;flex-direction:column;gap:8px;max-height:260px;overflow-y:auto}',
      '.na-vuota{font-size:16px;color:#5f6b7a;text-align:center;padding:10px}',
      '.na-nota{background:#fffbea;border:1px solid #f0e3a0;border-radius:12px;padding:10px 12px;font-size:16px;color:#1a1a1a;line-height:1.45}',
      '.na-nota .na-data{font-size:15px;font-weight:700;color:#0a2a4d;margin-bottom:4px}',
      '.na-nota .na-testo{white-space:pre-wrap;word-break:break-word}',
      '.na-nota .na-mod{font-size:14px;color:#5f6b7a;margin-top:4px}',
      '.na-allegati{display:flex;flex-direction:column;gap:6px;margin-top:8px}',
      '.na-foto{display:flex;flex-wrap:wrap;gap:6px}',
      '.na-foto a{display:block;width:84px;height:84px;border-radius:10px;overflow:hidden;border:1px solid #e3e8ef}',
      '.na-foto img{width:100%;height:100%;object-fit:cover;display:block}',
      '.na-nota audio{width:100%;height:40px}',
      '.na-pdf{display:inline-flex;align-items:center;gap:8px;font-size:15px;font-weight:700;color:#0066ff;text-decoration:none;border:1px solid #cfe0ff;background:#eef4ff;border-radius:10px;padding:8px 10px;max-width:100%}',
      '.na-pdf span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.na-nota .na-az{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}',
      '.na-nota .na-az .na-btn{min-height:40px;font-size:15px;padding:6px 12px}',
      '.na-conf{font-weight:700;color:#b91c1c;margin-top:8px}',
      '#cal-griglia > div.na-giorno{position:relative;cursor:pointer}',
      '#cal-griglia > div.na-giorno.na-sel{box-shadow:inset 0 0 0 3px #0066ff;border-radius:8px}',
      '#cal-griglia .na-pallino{position:absolute;bottom:3px;left:50%;margin-left:-5px;width:10px;height:10px;border-radius:50%;background:#f59e0b;border:1.5px solid #fff;pointer-events:none}' +
      '#cal-griglia .na-pallino.na-sop{background:#0066ff}#cal-griglia .na-pallino.na-due{margin-left:-12px}#cal-griglia .na-pallino.na-sop.na-due{margin-left:2px}' +
      '.na-sopr{border:2px solid #0066ff;background:#f0f6ff;border-radius:12px;padding:12px 14px;margin-bottom:10px}' +
      '.na-sopr .na-testo{font-weight:800;color:#0a2a4d}'
    ].join('\n');
    document.head.appendChild(s);
  }

  /* ---------- costruzione del riquadro ---------- */
  var ICONE = {
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v1a7 7 0 0 1-14 0v-1"/><path d="M12 18v4"/></svg>',
    rec: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="7"/></svg>',
    stop: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
    clip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.5l-8.5 8.5a5 5 0 0 1-7-7L14 5.5a3.4 3.4 0 0 1 5 5L10.5 19a1.8 1.8 0 0 1-2.5-2.5L15 9.5"/></svg>'
  };
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var REC_OK = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);

  function costruisci() {
    var ta = document.getElementById('widget-note');
    if (!ta) return false;
    var box = ta.closest('.tg-note') || ta.parentNode;
    if (box.classList.contains('na-box')) return true;
    box.classList.add('na-box');
    box.style.gap = '10px';
    var vecchiBtn = box.querySelector('button[onclick="aggiungiNota()"]');
    var vecchiaLista = document.getElementById('lista-note');
    if (vecchiBtn) vecchiBtn.remove();
    if (vecchiaLista) vecchiaLista.remove();
    ta.setAttribute('data-no-dettato', '');
    ta.setAttribute('placeholder', 'Scrivi una nota…');
    ta.removeAttribute('onkeydown');

    var testa = document.createElement('div'); testa.className = 'na-testa';
    testa.innerHTML = '<span id="na-giorno-txt"></span><button type="button" id="na-tutte" hidden>Mostra tutte</button>';
    box.insertBefore(testa, ta);

    var quando = document.createElement('div'); quando.className = 'na-quando';
    quando.innerHTML = '<label>Ora <input type="time" id="na-ora" aria-label="Ora della nota"></label>' +
      '<label><input type="checkbox" id="na-avvisa"> Avvisami sul telefono</label>';
    var hint = document.createElement('div'); hint.className = 'na-hint'; hint.id = 'na-hint'; hint.hidden = true;
    hint.textContent = 'L\u2019avviso arriva sul telefono con le notifiche accese (Gestionale \u2192 Dati azienda).';
    box.insertBefore(quando, ta.nextSibling); box.insertBefore(hint, quando.nextSibling);

    var barra = document.createElement('div'); barra.className = 'na-barra';
    barra.innerHTML =
      (SR ? '<button type="button" class="na-btn" id="na-parla">' + ICONE.mic + '<span>Parla</span></button>' : '') +
      (REC_OK ? '<button type="button" class="na-btn" id="na-vocale">' + ICONE.rec + '<span>Vocale</span></button>' : '') +
      '<button type="button" class="na-btn" id="na-file">' + ICONE.clip + '<span>Foto / PDF</span></button>' +
      '<input type="file" id="na-input" accept="image/*,application/pdf" multiple hidden>';
    box.insertBefore(barra, hint.nextSibling);

    var chips = document.createElement('div'); chips.className = 'na-chips'; chips.id = 'na-chips';
    var msg = document.createElement('div'); msg.className = 'na-msg'; msg.id = 'na-msg'; msg.setAttribute('role', 'status');
    var az = document.createElement('div'); az.className = 'na-azioni';
    az.innerHTML = '<button type="button" class="na-btn na-primario" id="na-salva">Salva nota</button><button type="button" class="na-btn" id="na-annulla" hidden>Annulla</button>';
    var cerca = document.createElement('input'); cerca.type = 'search'; cerca.className = 'na-cerca'; cerca.id = 'na-cerca'; cerca.placeholder = 'Cerca nelle note'; cerca.setAttribute('aria-label', 'Cerca nelle note');
    var lista = document.createElement('div'); lista.className = 'na-lista'; lista.id = 'na-lista';
    [chips, msg, az, cerca, lista].forEach(function (e) { box.appendChild(e); });

    el = {
      box: box, ta: ta, ora: quando.querySelector('#na-ora'), avvisa: quando.querySelector('#na-avvisa'), hint: hint, giornoTxt: testa.querySelector('#na-giorno-txt'), tutte: testa.querySelector('#na-tutte'),
      parla: barra.querySelector('#na-parla'), vocale: barra.querySelector('#na-vocale'), file: barra.querySelector('#na-file'),
      input: barra.querySelector('#na-input'), chips: chips, msg: msg, salva: az.querySelector('#na-salva'),
      annulla: az.querySelector('#na-annulla'), cerca: cerca, lista: lista
    };
    collega();
    return true;
  }

  function dire(testo, errore) {
    if (!el.msg) return;
    el.msg.textContent = testo || '';
    el.msg.className = 'na-msg' + (errore ? ' na-err' : '');
  }

  /* ---------- collegamenti ---------- */
  function collega() {
    el.tutte.addEventListener('click', function () { scegliGiorno(null); });
    el.avvisa.addEventListener('change', function () {
      el.hint.hidden = !el.avvisa.checked;
      if (el.avvisa.checked && !el.ora.value) { dire('Scegli l\u2019ora dell\u2019avviso.', true); el.ora.focus(); }
      else dire('');
    });
    el.ora.addEventListener('input', function () { if (!el.ora.value) { el.avvisa.checked = false; el.hint.hidden = true; } });
    el.salva.addEventListener('click', salva);
    el.annulla.addEventListener('click', annullaModifica);
    el.cerca.addEventListener('input', function () { S.cerca = el.cerca.value.trim().toLowerCase(); disegnaLista(); });
    el.file.addEventListener('click', function () { el.input.click(); });
    el.input.addEventListener('change', function () { aggiungiFile(Array.prototype.slice.call(el.input.files)); el.input.value = ''; });
    if (el.parla) el.parla.addEventListener('click', dettaToggle);
    if (el.vocale) el.vocale.addEventListener('click', vocaleToggle);
    el.lista.addEventListener('click', clicLista);
    el.chips.addEventListener('click', function (e) {
      var b = e.target.closest('[data-togli]'); if (!b) return;
      S.pronti.splice(+b.getAttribute('data-togli'), 1); disegnaChips();
    });
    /* calendario: clic su un giorno */
    var gr = document.getElementById('cal-griglia');
    if (gr) {
      gr.addEventListener('click', function (e) {
        var c = e.target; while (c && c.parentNode !== gr) c = c.parentNode;
        if (!c) return;
        var k = chiaveDaCella(c); if (!k) return;
        scegliGiorno(S.giorno === k ? null : k);
      });
      new MutationObserver(function () { if (!S.sistemo) segnaCalendario(); }).observe(gr, { childList: true });
      var lab = document.getElementById('cal-label');
      if (lab) new MutationObserver(function () { if (!S.sistemo) segnaCalendario(); }).observe(lab, { childList: true, characterData: true, subtree: true });
    }
  }

  function chiaveDaCella(c) {
    var n = parseInt((c.textContent || '').trim(), 10);
    if (!n) return null;
    var lab = document.getElementById('cal-label'); if (!lab) return null;
    var m = (lab.textContent || '').trim().toLowerCase().match(/^([a-zà-ù]+)\s+(\d{4})$/);
    if (!m) return null;
    var mi = MESI.indexOf(m[1]); if (mi < 0) return null;
    return m[2] + '-' + due(mi + 1) + '-' + due(n);
  }

  function segnaCalendario() {
    var gr = document.getElementById('cal-griglia'); if (!gr) return;
    S.sistemo = true;
    var con = {}; S.note.forEach(function (n) { con[n.giorno] = true; });
    var sop = {}; (S.sopr || []).forEach(function (x) { sop[x.giorno] = true; });
    Array.prototype.forEach.call(gr.children, function (c) {
      var k = chiaveDaCella(c);
      Array.prototype.forEach.call(c.querySelectorAll('.na-pallino'), function (x) { x.remove(); });
      c.classList.remove('na-giorno', 'na-sel');
      if (!k) return;
      c.classList.add('na-giorno');
      c.setAttribute('title', 'Note di questo giorno');
      if (k === S.giorno) c.classList.add('na-sel');
      if (con[k]) { var p = document.createElement('i'); p.className = 'na-pallino' + (sop[k] ? ' na-due' : ''); c.appendChild(p); }
      if (sop[k]) { var q = document.createElement('i'); q.className = 'na-pallino na-sop' + (con[k] ? ' na-due' : ''); c.appendChild(q); c.setAttribute('title', con[k] ? 'Note e sopralluogo di questo giorno' : 'Sopralluogo di questo giorno'); }
    });
    setTimeout(function () { S.sistemo = false; }, 0);
  }

  function scegliGiorno(k) {
    S.giorno = k; S.conferma = null;
    disegnaTesta(); segnaCalendario(); disegnaLista();
  }

  function disegnaTesta() {
    var k = S.modifica ? S.modifica.giorno : (S.giorno || oggiChiave());
    el.giornoTxt.textContent = (S.modifica ? 'Modifica nota del ' : 'Nota per ') + etichettaGiorno(k);
    el.tutte.hidden = !S.giorno;
    el.salva.textContent = S.modifica ? 'Salva modifiche' : 'Salva nota';
    el.annulla.hidden = !S.modifica;
  }

  /* ---------- dati ---------- */
  async function ricarica() {
    if (!el.lista) return;
    var imp = (typeof impresaCorrente !== 'undefined') ? impresaCorrente : null;
    if (!imp || !imp.id) return;
    var r = await sb.from('note_personali').select('id,testo,giorno,ora,avvisa,avvisato,allegati,created_at,updated_at')
      .eq('impresa_id', imp.id).order('giorno', { ascending: false }).order('created_at', { ascending: false }).limit(1000);
    if (r.error) { dire('Non riesco a leggere le note: ' + r.error.message, true); return; }
    S.note = (r.data || []).slice().sort(function (a, b) { return a.giorno < b.giorno ? 1 : a.giorno > b.giorno ? -1 : (a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : 0); });
    var paths = []; S.note.forEach(function (n) { (n.allegati || []).forEach(function (a) { if (a.path && !S.urls[a.path]) paths.push(a.path); }); });
    if (paths.length) {
      try {
        var u = await sb.storage.from(BUCKET).createSignedUrls(paths, 3600);
        (u.data || []).forEach(function (x) { if (x.signedUrl) S.urls[x.path] = x.signedUrl; });
      } catch (e) { /* le foto non si vedono, il testo si */ }
    }
    await caricaSopralluoghi();
    disegnaTesta(); segnaCalendario(); disegnaLista();
  }

  /* 6 dic 2026 (si' di Alex) — I SOPRALLUOGHI CHIESTI DAL SITO.
     Il cliente sceglie il giorno nel modulo di TrovaImpresa Studio Web («Voglio anche un
     sopralluogo») o della scheda pubblica: sta in preventivi.data_preferita.
     Sul calendario un pallino BLU (le note restano arancio), nell'elenco la
     riga «Sopralluogo chiesto: Nome · mattina» con «Apri la richiesta» (apriModal).
     Lo stesso nel Calendario del gestionale (calSopralluoghi). */
  async function caricaSopralluoghi() {
    var imp = (typeof impresaCorrente !== 'undefined') ? impresaCorrente : null;
    S.sopr = [];
    if (!imp || !imp.id) return;
    try {
      var prof = imp.tipo === 'professionista';
      var r = await sb.from('preventivi_safe').select('id,nome,cognome,data_preferita,note_aggiuntive,appuntamento')
        .eq('impresa_id', imp.id).or('data_preferita.not.is.null,appuntamento.not.is.null');
      var L = (r && r.data) || [];
      /* 26 dic 2026 — gli incarichi dei professionisti: solo con l'appuntamento */
      if (prof) { var q = await sb.from('incarichi_richieste').select('id,nome,appuntamento').eq('professionista_id', imp.id).not('appuntamento', 'is', null); L = L.concat((q && q.data) || []); }
      S.sopr = L.filter(function (x) { return !x.appuntamento || window.TiAppuntamento.calendario(x.appuntamento, '', prof); }).map(function (x) {
        if (x.appuntamento) { var c = window.TiAppuntamento.calendario(x.appuntamento, [x.nome, x.cognome].filter(Boolean).join(' ') || 'cliente', prof); return { id: x.id, giorno: c.giorno, titolo: c.testo }; }
        var f = String(x.note_aggiuntive || '').match(/sopralluogo:\s*(mattina|pomeriggio)/i);
        return { id: x.id, giorno: String(x.data_preferita).slice(0, 10),
          titolo: 'Sopralluogo chiesto: ' + ([x.nome, x.cognome].filter(Boolean).join(' ') || 'cliente') + (f ? ' \u00b7 ' + f[1].toLowerCase() : '') };
      });
    } catch (e) { S.sopr = []; }
  }

  async function utente() {
    if (S.uid) return S.uid;
    var r = await sb.auth.getUser();
    S.uid = r && r.data && r.data.user ? r.data.user.id : null;
    return S.uid;
  }

  /* ---------- elenco ---------- */
  function visibili() {
    var q = S.cerca;
    return S.note.filter(function (n) {
      if (q) return (n.testo || '').toLowerCase().indexOf(q) >= 0 || (n.allegati || []).some(function (a) { return (a.nome || '').toLowerCase().indexOf(q) >= 0; });
      return !S.giorno || n.giorno === S.giorno;
    });
  }

  function htmlAllegati(n) {
    var tutti = n.allegati || []; if (!tutti.length) return '';
    var foto = '', altro = '';
    tutti.forEach(function (a) {
      var url = S.urls[a.path];
      if (!url) { altro += '<div class="na-mod">' + esc(a.nome || 'file') + ' (non disponibile ora)</div>'; return; }
      if (a.tipo === 'image') foto += '<a href="' + esc(url) + '" target="_blank" rel="noopener" title="' + esc(a.nome) + '"><img src="' + esc(url) + '" alt="' + esc(a.nome) + '" loading="lazy"></a>';
      else if (a.tipo === 'audio') altro += '<audio controls preload="none" src="' + esc(url) + '" aria-label="Vocale"></audio>';
      else altro += '<a class="na-pdf" href="' + esc(url) + '" target="_blank" rel="noopener"><span>📄 ' + esc(a.nome || 'documento.pdf') + '</span></a>';
    });
    return '<div class="na-allegati">' + (foto ? '<div class="na-foto">' + foto + '</div>' : '') + altro + '</div>';
  }

  function htmlSopr() {
    if (S.cerca) return '';
    var oggi = oggiChiave();
    return (S.sopr || []).filter(function (x) { return S.giorno ? x.giorno === S.giorno : x.giorno >= oggi; })
      .sort(function (a, b) { return a.giorno < b.giorno ? -1 : a.giorno > b.giorno ? 1 : 0; })
      .map(function (x) {
        return '<div class="na-nota na-sopr"><div class="na-data">' + esc(giornoLungo(x.giorno)) + '</div><div class="na-testo">' + esc(x.titolo) + '</div>' +
          '<div class="na-az"><button type="button" class="na-btn" data-sopr="' + esc(String(x.id)) + '">Apri la richiesta</button></div></div>';
      }).join('');
  }

  function disegnaLista() {
    if (!el.lista) return;
    var v = visibili(), sp = htmlSopr();
    if (!v.length) {
      el.lista.innerHTML = sp + '<div class="na-vuota">' + (S.cerca ? 'Nessuna nota trovata' : S.giorno ? 'Nessuna nota in questo giorno' : 'Nessuna nota') + '</div>';
      return;
    }
    el.lista.innerHTML = v.map(function (n) {
      var mod = (n.updated_at && n.created_at && new Date(n.updated_at) - new Date(n.created_at) > 60000)
        ? '<div class="na-mod">Modificata il ' + new Date(n.updated_at).toLocaleString('it-IT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + '</div>' : '';
      var az = S.conferma === n.id
        ? '<div class="na-conf">Eliminare questa nota' + ((n.allegati || []).length ? ' e i suoi file' : '') + '?</div><div class="na-az"><button type="button" class="na-btn na-rosso" data-si="' + n.id + '">Sì, elimina</button><button type="button" class="na-btn" data-no="1">No</button></div>'
        : '<div class="na-az"><button type="button" class="na-btn" data-mod="' + n.id + '">Modifica</button><button type="button" class="na-btn na-rosso" data-del="' + n.id + '">Elimina</button></div>';
      var ora5 = n.ora ? String(n.ora).slice(0, 5) : '';
      var oraTxt = ora5 ? ' <span class="na-ora">\u00b7 ore ' + esc(ora5) + (n.avvisa ? (n.avvisato ? ' \u00b7 avviso inviato' : ' \u00b7 con avviso') : '') + '</span>' : '';
      return '<div class="na-nota"><div class="na-data">' + esc(giornoLungo(n.giorno)) + oraTxt + '</div>' +
        (n.testo ? '<div class="na-testo">' + esc(n.testo) + '</div>' : '') + htmlAllegati(n) + mod + az + '</div>';
    }).join('');
    if (sp) el.lista.innerHTML = sp + el.lista.innerHTML;
  }

  function trova(id) { return S.note.filter(function (n) { return String(n.id) === String(id); })[0]; }

  function clicLista(e) {
    var so = e.target.closest && e.target.closest('[data-sopr]');
    if (so && /-/.test(so.getAttribute('data-sopr'))) {   /* un incarico: non ha la finestra, si va alla sua scheda */
      try { showSectionById('preventivi'); } catch (x) {}
      var sch = document.getElementById('risp-' + so.getAttribute('data-sopr')); sch = sch && sch.closest('.prev-card');
      if (sch) setTimeout(function () { sch.scrollIntoView({ block: 'center' }); }, 150);
      return;
    }
    if (so) { if (typeof apriModal === 'function') apriModal(Number(so.getAttribute('data-sopr')) || so.getAttribute('data-sopr')); return; }
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-mod')) return iniziaModifica(trova(b.getAttribute('data-mod')));
    if (b.hasAttribute('data-del')) { S.conferma = b.getAttribute('data-del'); return disegnaLista(); }
    if (b.hasAttribute('data-no')) { S.conferma = null; return disegnaLista(); }
    if (b.hasAttribute('data-si')) return elimina(trova(b.getAttribute('data-si')));
  }

  /* ---------- allegati in attesa ---------- */
  function disegnaChips() {
    el.chips.innerHTML = S.pronti.map(function (p, i) {
      var corpo;
      if (p.tipo === 'image') corpo = '<img src="' + esc(p.anteprima || S.urls[p.path] || '') + '" alt=""><span class="na-nome">' + esc(p.nome) + '</span>';
      else if (p.tipo === 'audio') corpo = '<audio controls src="' + esc(p.anteprima || S.urls[p.path] || '') + '"></audio>';
      else corpo = '<span class="na-nome">📄 ' + esc(p.nome) + '</span>';
      return '<div class="na-chip">' + corpo + '<button type="button" data-togli="' + i + '" aria-label="Togli">×</button></div>';
    }).join('');
  }

  function riduci(file) {
    return new Promise(function (ok) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var m = 1600, w = im.width, h = im.height, f = Math.min(1, m / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.round(w * f); c.height = Math.round(h * f);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { ok(b || file); }, 'image/jpeg', 0.82);
      };
      im.onerror = function () { URL.revokeObjectURL(url); ok(file); };
      im.src = url;
    });
  }

  async function aggiungiFile(files) {
    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      var isImg = /^image\//.test(f.type), isPdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
      if (!isImg && !isPdf) { dire('«' + f.name + '»: si possono allegare solo foto e PDF.', true); continue; }
      if (f.size > MAX_FILE * (isImg ? 4 : 1)) { dire('«' + f.name + '» è troppo grande (massimo 15 MB).', true); continue; }
      var blob = isImg ? await riduci(f) : f;
      var nome = isImg ? f.name.replace(/\.[^.]+$/, '') + (blob.type === 'image/jpeg' ? '.jpg' : f.name.slice(f.name.lastIndexOf('.'))) : f.name;
      S.pronti.push({ nuovo: true, blob: blob, nome: nome, tipo: isImg ? 'image' : 'pdf', mime: blob.type || f.type, size: blob.size, anteprima: isImg ? URL.createObjectURL(blob) : '' });
      dire('');
    }
    disegnaChips();
  }

  /* ---------- dettato (Parla) ---------- */
  function aggiungiTesto(t) {
    t = (t || '').trim(); if (!t) return;
    var v = el.ta.value;
    el.ta.value = v + (v && !/\s$/.test(v) ? ' ' : '') + t;
  }
  function dettaToggle() {
    if (S.srAttivo && S.sr) { S.sr.stop(); return; }
    try {
      var r = new SR(); r.lang = 'it-IT'; r.continuous = true; r.interimResults = false;
      r.onresult = function (e) { for (var i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) aggiungiTesto(e.results[i][0].transcript); };
      r.onerror = function (e) { dire(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'Il microfono è bloccato: consentilo nelle impostazioni del browser.' : 'Non ti ho sentito, riprova.', true); };
      r.onend = function () { S.srAttivo = false; el.parla.classList.remove('na-on'); el.parla.querySelector('span').textContent = 'Parla'; };
      S.sr = r; S.srAttivo = true; r.start();
      el.parla.classList.add('na-on'); el.parla.querySelector('span').textContent = 'Fermati'; dire('Parla, ti ascolto…');
    } catch (err) { dire('Il dettato non parte su questo browser.', true); }
  }
  window.noteAgendaParla = function (t) { aggiungiTesto(t); };

  /* ---------- vocale (registrazione) ---------- */
  async function vocaleToggle() {
    if (S.rec && S.rec.state === 'recording') { S.rec.stop(); return; }
    try {
      var flusso = await navigator.mediaDevices.getUserMedia({ audio: true });
      var tipi = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      var tipo = tipi.filter(function (t) { return MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t); })[0] || '';
      var rec = tipo ? new MediaRecorder(flusso, { mimeType: tipo }) : new MediaRecorder(flusso);
      S.rec = rec; S.recChunks = []; S.recSec = 0;
      rec.ondataavailable = function (e) { if (e.data && e.data.size) S.recChunks.push(e.data); };
      rec.onstop = function () {
        clearInterval(S.recTimer); flusso.getTracks().forEach(function (t) { t.stop(); });
        el.vocale.classList.remove('na-on'); el.vocale.innerHTML = ICONE.rec + '<span>Vocale</span>';
        var mime = rec.mimeType || tipo || 'audio/webm';
        var blob = new Blob(S.recChunks, { type: mime });
        if (!blob.size) { dire('Non ho registrato niente, riprova.', true); return; }
        var est = /mp4/.test(mime) ? 'm4a' : /ogg/.test(mime) ? 'ogg' : 'webm';
        S.pronti.push({ nuovo: true, blob: blob, nome: 'Vocale ' + mmss(S.recSec) + '.' + est, tipo: 'audio', mime: mime, size: blob.size, durata: S.recSec, anteprima: URL.createObjectURL(blob) });
        dire('Vocale pronto: riascoltalo e premi Salva.'); disegnaChips();
      };
      rec.start();
      el.vocale.classList.add('na-on'); el.vocale.innerHTML = ICONE.stop + '<span>Stop 0:00</span>'; dire('Sto registrando…');
      S.recTimer = setInterval(function () {
        S.recSec++; var sp = el.vocale.querySelector('span'); if (sp) sp.textContent = 'Stop ' + mmss(S.recSec);
        if (S.recSec >= 600 && rec.state === 'recording') rec.stop();
      }, 1000);
    } catch (err) {
      dire(err && err.name === 'NotAllowedError' ? 'Il microfono è bloccato: consentilo nelle impostazioni del browser.' : 'Non riesco a usare il microfono.', true);
    }
  }

  /* ---------- salva / modifica / elimina ---------- */
  function iniziaModifica(n) {
    if (!n) return;
    S.modifica = n; S.conferma = null;
    el.ta.value = n.testo || '';
    el.ora.value = n.ora ? String(n.ora).slice(0, 5) : ''; el.avvisa.checked = !!n.avvisa; el.hint.hidden = !n.avvisa;
    S.pronti = (n.allegati || []).map(function (a) { return Object.assign({ nuovo: false }, a); });
    disegnaChips(); disegnaTesta(); disegnaLista(); dire('');
    el.ta.focus(); try { el.box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* ok */ }
  }
  function annullaModifica() { S.modifica = null; svuota(); disegnaTesta(); dire(''); }
  function svuota() {
    el.ta.value = ''; el.ora.value = ''; el.avvisa.checked = false; el.hint.hidden = true; S.pronti.forEach(function (p) { if (p.anteprima && p.nuovo) URL.revokeObjectURL(p.anteprima); }); S.pronti = []; disegnaChips();
  }

  async function salva() {
    if (S.occupato) return;
    var imp = (typeof impresaCorrente !== 'undefined') ? impresaCorrente : null;
    if (!imp || !imp.id) { dire('Aspetta un attimo: sto caricando il tuo profilo.', true); return; }
    var testo = el.ta.value.trim();
    if (!testo && !S.pronti.length) { dire('Scrivi qualcosa o allega un file.', true); return; }
    var oraV = el.ora.value || null, avvisaV = !!(oraV && el.avvisa.checked);
    if (el.avvisa.checked && !oraV) { dire('Scegli l\u2019ora dell\u2019avviso.', true); el.ora.focus(); return; }
    if (avvisaV) {
      var gk = S.modifica ? S.modifica.giorno : (S.giorno || oggiChiave());
      var q = parteGiorno(gk); var hm = oraV.split(':'); q.setHours(+hm[0], +hm[1], 0, 0);
      if (q.getTime() <= Date.now()) { dire('Quell\u2019ora \u00e8 gi\u00e0 passata: scegli un\u2019ora pi\u00f9 avanti o togli l\u2019avviso.', true); el.ora.focus(); return; }
    }
    if (S.rec && S.rec.state === 'recording') S.rec.stop();
    S.occupato = true; el.salva.disabled = true; dire('Salvo…');
    var caricati = [];
    try {
      var uid = await utente(); if (!uid) throw new Error('accesso scaduto, ricarica la pagina');
      var id = S.modifica ? S.modifica.id : (window.crypto && crypto.randomUUID ? crypto.randomUUID() : null);
      var finale = [];
      for (var i = 0; i < S.pronti.length; i++) {
        var p = S.pronti[i];
        if (!p.nuovo) { finale.push({ path: p.path, nome: p.nome, tipo: p.tipo, size: p.size, durata: p.durata }); continue; }
        var path = uid + '/' + (id || 'nota') + '/' + Date.now() + '-' + i + '-' + nomeSicuro(p.nome);
        var up = await sb.storage.from(BUCKET).upload(path, p.blob, { contentType: p.mime || 'application/octet-stream', upsert: false });
        if (up.error) throw new Error(up.error.message);
        caricati.push(path);
        finale.push({ path: path, nome: p.nome, tipo: p.tipo, size: p.size, durata: p.durata });
      }
      var res;
      if (S.modifica) {
        res = await sb.from('note_personali').update({ testo: testo, allegati: finale, ora: oraV, avvisa: avvisaV, avvisato: false, updated_at: new Date().toISOString() }).eq('id', S.modifica.id).select('id');
        if (res.error) throw new Error(res.error.message);
        if (!res.data || !res.data.length) throw new Error('la nota non si è salvata (permesso negato)');
        var tenuti = finale.map(function (a) { return a.path; });
        var tolti = (S.modifica.allegati || []).map(function (a) { return a.path; }).filter(function (p) { return tenuti.indexOf(p) < 0; });
        if (tolti.length) sb.storage.from(BUCKET).remove(tolti);
      } else {
        var riga = { impresa_id: imp.id, testo: testo, giorno: S.giorno || oggiChiave(), ora: oraV, avvisa: avvisaV, allegati: finale };
        if (id) riga.id = id;
        res = await sb.from('note_personali').insert(riga).select('id');
        if (res.error) throw new Error(res.error.message);
        if (!res.data || !res.data.length) throw new Error('la nota non si è salvata (permesso negato)');
      }
      S.modifica = null; svuota(); await ricarica(); dire('Nota salvata ✓');
      setTimeout(function () { if (el.msg && el.msg.textContent === 'Nota salvata ✓') dire(''); }, 2500);
    } catch (err) {
      if (caricati.length) sb.storage.from(BUCKET).remove(caricati);
      dire('Non si è salvata: ' + (err && err.message ? err.message : 'errore'), true);
    } finally { S.occupato = false; el.salva.disabled = false; }
  }

  async function elimina(n) {
    if (!n) return;
    var r = await sb.from('note_personali').delete().eq('id', n.id).select('id');
    if (r.error || !r.data || !r.data.length) { dire('Non riesco a eliminare: ' + (r.error ? r.error.message : 'permesso negato'), true); return; }
    var paths = (n.allegati || []).map(function (a) { return a.path; });
    if (paths.length) { try { await sb.storage.from(BUCKET).remove(paths); } catch (e) { /* il file resta orfano, la nota no */ } }
    if (S.modifica && S.modifica.id === n.id) { S.modifica = null; svuota(); }
    S.conferma = null; await ricarica(); dire('Nota eliminata');
    setTimeout(function () { if (el.msg && el.msg.textContent === 'Nota eliminata') dire(''); }, 2000);
  }

  /* ---------- avvio ---------- */
  window.caricaNote = ricarica;
  window.aggiungiNota = salva;
  window.eliminaNota = function (id) { var n = trova(id); if (n) { S.conferma = n.id; disegnaLista(); } };

  var prove = 0;
  (function avvia() {
    var pronto = typeof sb !== 'undefined' && sb && typeof impresaCorrente !== 'undefined' && impresaCorrente && impresaCorrente.id && document.getElementById('widget-note');
    if (!pronto) { if (++prove < 300) setTimeout(avvia, 400); return; }
    stile();
    if (!costruisci()) return;
    disegnaTesta(); disegnaLista();
    ricarica();
  })();
})();
