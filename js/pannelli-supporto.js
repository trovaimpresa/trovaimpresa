/* ============================================================
   PANNELLI — ANTEPRIMA PUBBLICA E ASSISTENZA
   Codice UGUALE nei tre pannelli (impresa, artigiano, professionisti):
   anteprima della scheda pubblica (computer/telefono) e chat di
   assistenza (messaggi, allegati, invio).
   Si carica PRIMA dello script grande della pagina.
   Usa dalla pagina: sb, impresaCorrente.
   ============================================================ */

// === ANTEPRIMA PUBBLICA: iframe del profilo pubblico dell'utente loggato ===
function caricaAnteprima() {
  if (!impresaCorrente || impresaCorrente.id == null) return;
  const base = 'profilo-impresa.html?id=' + encodeURIComponent(impresaCorrente.id);
  anteprimaNascosta().then(function (perche) {
    /* pagina che i clienti non vedono (spenta, di prova, email da confermare): la scheda
       pubblica direbbe «non e' piu' disponibile». La si mostra lo stesso, coi dati dati da
       qui (?crea=1, come in crea-profilo.html), e lo si dice. 22 dic 2026 */
    const url = perche ? base + '&crea=1' : base;
    const ifr = document.getElementById('anteprima-iframe');
    if (ifr && ifr.getAttribute('src') !== url) ifr.src = url;
    const nt = document.getElementById('anteprima-newtab');
    if (nt) { nt.href = base; nt.style.setProperty('display', perche ? 'none' : '', perche ? 'important' : ''); }
    anteprimaAvviso(perche);
  });
}
/* '' = i clienti la vedono; se no la frase da mostrare. Si chiede alla stessa vista che usano
   le ricerche e la scheda (imprese_pubbliche): cosi' la risposta e' sempre quella vera. */
async function anteprimaNascosta() {
  try {
    const { data, error } = await sb.from('imprese_pubbliche').select('id').eq('id', impresaCorrente.id);
    if (error || (data && data.length)) return '';
    const { data: mie } = await sb.from('imprese').select('*').eq('id', impresaCorrente.id).limit(1);
    const io = (mie && mie[0]) || impresaCorrente;
    if (io.vetrina_attiva === false) return 'La tua pagina è spenta: i clienti non la vedono.';
    if (io.is_test) return 'Questo è un account di prova: i clienti non vedono questa pagina.';
    if (!io.email_confermata) return 'I clienti non la vedono ancora: conferma la tua email.';
    return 'I clienti non vedono questa pagina.';
  } catch (e) { return ''; }
}
function anteprimaAvviso(testo) {
  const wrap = document.getElementById('anteprima-frame-wrap');
  if (!wrap) return;
  let a = document.getElementById('anteprima-avviso');
  /* «Ecco come i clienti vedono…» sopra un avviso che dice il contrario: si spegne */
  const intro = document.querySelector('#sec-anteprima .profilo-card > p');
  if (intro) intro.style.display = testo ? 'none' : '';
  if (!testo) { if (a) a.remove(); return; }
  if (!a) { a = document.createElement('div'); a.id = 'anteprima-avviso'; wrap.parentNode.insertBefore(a, wrap); }
  a.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:12px;background:#a61b1b;color:#fff;border-radius:12px;padding:12px 18px;margin:0 0 14px;font-size:18px;font-weight:700;line-height:1.35';
  a.textContent = testo;
  if (/spenta/.test(testo)) {
    const b = document.createElement('a');
    b.href = '/crea-profilo.html#accesa'; b.textContent = 'Accendi';
    b.style.cssText = 'margin-left:auto;background:#ff8800;color:#0a2a4d;border-radius:10px;padding:11px 22px;font-weight:800;text-decoration:none';
    a.appendChild(b);
  }
}
/* la scheda dentro la cornice dice «sono pronta»: le si danno i dati dell'impresa */
window.addEventListener('message', async function (ev) {
  const ifr = document.getElementById('anteprima-iframe');
  if (!ifr || ev.origin !== location.origin || ev.source !== ifr.contentWindow || !ev.data || ev.data.ti !== 'sn-pronta') return;
  try {
    const io = impresaCorrente;
    const r = await Promise.all([
      sb.from('imprese').select('*').eq('id', io.id).limit(1),
      sb.from('lavori_foto').select('*').eq('owner_id', io.user_id).eq('pubblico', true).order('ordine', { ascending: false }).order('created_at', { ascending: false }),
      sb.from('prezzi_impresa').select('*').eq('owner_id', io.user_id).order('ordine', { ascending: true }).order('created_at', { ascending: true }),
      sb.from('video_lavori').select('*').eq('impresa_id', io.id).order('created_at', { ascending: false })
    ]);
    ifr.contentWindow.postMessage({ ti: 'sn', d: (r[0].data && r[0].data[0]) || io,
      lavori: (r[1].data || []).filter(l => l.foto).map(l => ({ id: l.id, u: l.foto, titolo: l.titolo || '', descrizione: l.descrizione || '' })),
      prezzi: r[2].data || [], video: r[3].data || [], vai: '' }, location.origin);
  } catch (e) { console.error('anteprima:', e); }
});
function ricaricaAnteprima() {
  const ifr = document.getElementById('anteprima-iframe');
  if (ifr && ifr.src) { ifr.src = ifr.src; } else { caricaAnteprima(); }
}
/* ⛔ 5 SETTEMBRE 2026 — PERCHE' QUI C'E' `width` E NON `max-width`.
   Il tasto «📱 Mobile» non faceva niente: la casella restava larga uguale.
   Non era colpa di questa funzione, che la sua riga la scriveva davvero
   (`style.maxWidth` diventava `390px`). Era `css/mobile.css`:

       @media (max-width: 768px) {
         body *:not(#cal-griglia):not(.calendar-header) {
           max-width: 100% !important;

   Quel `!important` batte anche lo stile scritto sull'elemento, quindi sotto
   i →768← px di finestra il `max-width` veniva annullato. Con `width` la
   regola non c'entra piu' e la casella diventa davvero →390← px; sul telefono
   vero (schermo piu' stretto di 390) resta comunque quel `max-width:100%` a
   impedire che esca dallo schermo.
   ⚠️ Misurato dal vivo prima di cambiare: con `max-width` →465← px, con
   `width` →390← px, a parita' di tutto. */
function anteprimaDevice(mode) {
  const wrap = document.getElementById('anteprima-frame-wrap');
  if (wrap) wrap.style.width = (mode === 'mobile') ? '390px' : '100%';
  const d = document.getElementById('anteprima-btn-desktop');
  const m = document.getElementById('anteprima-btn-mobile');
  if (d) { d.style.background = (mode === 'desktop') ? '#7c3aed' : '#f3f0fa'; d.style.color = (mode === 'desktop') ? '#fff' : '#7c3aed'; }
  if (m) { m.style.background = (mode === 'mobile') ? '#7c3aed' : '#f3f0fa'; m.style.color = (mode === 'mobile') ? '#fff' : '#7c3aed'; }
}

// === SUPPORTO: chat con TrovaImpresa (tabella supporto_messaggi) ===
let _supportoChan = null;
async function caricaSupporto() {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return;
  const box = document.getElementById('supporto-msgs');
  if (box) box.innerHTML = '';
  /* ⛔ 5 SETTEMBRE 2026 — quello che l'iscritto ha svuotato non si rivede
     QUI, ma non e' stato cancellato: l'assistenza conserva tutto. E se
     l'assistenza risponde dopo, la risposta si vede lo stesso. */
  let _daQuando = null;
  try {
    const { data: nas } = await sb.from('supporto_nascoste')
      .select('quando').eq('user_id', user.id).maybeSingle();
    if (nas && nas.quando) _daQuando = Date.parse(nas.quando);
  } catch (e) { _daQuando = null; }   /* un errore non deve nascondere niente */
  const { data } = await sb.from('supporto_messaggi')
    .select('*').eq('user_id', user.id).order('created_at', { ascending: true });
  (data || [])
    .filter(m => {
      if (_daQuando == null || isNaN(_daQuando)) return true;
      const t = Date.parse(m && m.created_at);
      return isNaN(t) ? true : t > _daQuando;
    })
    .forEach(renderSupportoMsg);
  scrollSupporto();
  /* 30 nov 2026: «letto» solo quando la linguetta Messaggi e' davvero aperta */
  if (tiLinguettaAperta()) segnaLettiTI();
  if (!_supportoChan) {
    _supportoChan = sb.channel('supporto-' + user.id)
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'supporto_messaggi', filter: 'user_id=eq.' + user.id },
        function (payload) {
          renderSupportoMsg(payload.new); scrollSupporto();
          if (payload.new && payload.new.da_admin && tiLinguettaAperta()) segnaLettiTI();
        })
      .on('postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'supporto_messaggi', filter: 'user_id=eq.' + user.id },
        function (payload) { supportoSegnaLetto(payload.new); supportoTestoCambiato(payload.new); })
      .on('postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'supporto_messaggi', filter: 'user_id=eq.' + user.id },
        function (payload) { supportoTogliBolla(payload.old && payload.old.id); })
      .subscribe();
  }
}
function renderSupportoMsg(m) {
  const box = document.getElementById('supporto-msgs');
  if (!box || !m) return;
  const mine = !m.da_admin;
  const div = document.createElement('div');
  div.style.cssText = 'max-width:78%;padding:9px 13px;border-radius:12px;font-size:14px;line-height:1.4;white-space:pre-wrap;word-break:break-word;'
    + (mine ? 'align-self:flex-end;background:#0066ff;color:#fff' : 'align-self:flex-start;background:#fff;color:#111;border:1px solid var(--border)');
  if (m.id != null) div.setAttribute('data-msg-id', String(m.id));
  if (!mine && !m.letto) {
    const nu = document.createElement('div');
    nu.className = 'ti-nuovo';
    nu.textContent = 'Nuovo';
    div.appendChild(nu);
  }
  const tx = document.createElement('span');
  tx.className = 'sp-testo';
  supportoMettiTesto(tx, m.messaggio || '', !mine);
  div.appendChild(tx);
  if (m.allegato) div.appendChild(supportoAllegatoEl(m));
  /* 7 ott 2026 - la spunta sui messaggi MIEI: «Inviato» appena scritto, «Letto» quando l'assistenza apre la conversazione */
  if (mine) {
    const sp = document.createElement('div');
    sp.className = 'sp-spunta';
    sp.style.cssText = 'font-size:12px;margin-top:6px;text-align:right';
    supportoSpunta(sp, !!m.letto);
    div.appendChild(sp);
    if (m.id != null) {
      const az = document.createElement('div');
      az.className = 'ti-azioni';
      az.innerHTML = '<button type="button" class="ti-az">Modifica</button><button type="button" class="ti-az">Cancella</button>';
      az.children[0].onclick = function () { modificaMioMsg(String(m.id)); };
      az.children[1].onclick = function () { cancellaMioMsg(String(m.id)); };
      div.appendChild(az);
    }
  }
  if (m.modificato_il) supportoSegnaModificato(div);
  box.appendChild(div);
}
/* quando l'assistenza legge, la spunta passa a «Letto» senza ricaricare la pagina */
/* 7 ott 2026: spunta colorata come WhatsApp - grigia «Inviato», blu «Letto» (sul fondo bianco si legge su qualunque bolla) */
function supportoSpunta(el, letto) {
  el.innerHTML = '<span></span>';
  const sp = el.firstChild;
  sp.textContent = letto ? '\u2713\u2713 Letto' : '\u2713 Inviato';
  sp.style.cssText = letto ? 'display:inline-block;background:#fff;border:1px solid rgba(0,0,0,.12);border-radius:10px;padding:1px 8px;font-weight:800;color:#0a84ff' : 'display:inline-block;background:#fff;border:1px solid rgba(0,0,0,.12);border-radius:10px;padding:1px 8px;font-weight:800;color:#6b7280';
}
function supportoSegnaLetto(m) {
  if (!m || m.id == null || !m.letto || m.da_admin) return;
  const el = document.querySelector('#supporto-msgs [data-msg-id="' + String(m.id) + '"] .sp-spunta');
  if (el) supportoSpunta(el, true);
}

// 3 settembre 2026 — allegati: bucket privato «supporto-allegati», cartella <uid>/.
// Il link per vederlo e' firmato (vale un'ora) e si chiede al momento.
function supportoAllegatoEl(m) {
  const a = document.createElement('a');
  a.target = '_blank'; a.rel = 'noopener';
  a.style.cssText = 'display:block;margin-top:8px;color:inherit;font-weight:700;text-decoration:underline;font-size:15.5px';
  const img = /^image\//.test(m.allegato_tipo || '') || /\.(jpe?g|png|webp|gif|heic)$/i.test(m.allegato || '');
  a.textContent = img ? 'Carico la foto…' : (m.allegato_nome || 'allegato');
  sb.storage.from('supporto-allegati').createSignedUrl(m.allegato, 3600).then(function (r) {
    if (!r || !r.data || !r.data.signedUrl) { a.textContent = 'Allegato non leggibile'; return; }
    a.href = r.data.signedUrl;
    if (img) {
      a.textContent = '';
      const im = document.createElement('img');
      im.src = r.data.signedUrl; im.alt = m.allegato_nome || 'foto'; im.loading = 'lazy';
      im.style.cssText = 'display:block;max-width:100%;max-height:260px;border-radius:10px;border:1px solid rgba(0,0,0,.08);cursor:zoom-in';
      a.appendChild(im);
    }
  });
  return a;
}
let _supportoFile = null;
function supportoFileCambiato() {
  const i = document.getElementById('supporto-file');
  const f = i && i.files && i.files[0];
  const chip = document.getElementById('supporto-chip');
  if (!f) { _supportoFile = null; if (chip) { chip.hidden = true; chip.innerHTML = ''; } return; }
  if (!(/^image\//.test(f.type) || f.type === 'application/pdf')) { alert('Puoi allegare solo foto, screenshot o PDF'); i.value = ''; _supportoFile = null; return; }
  _supportoFile = f;
  if (chip) {
    chip.hidden = false;
    chip.innerHTML = '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap"></span>'
      + '<button type="button" onclick="supportoTogliFile()" title="Togli" style="font-size:18px;line-height:1;border:none;background:none;color:#5b6b80;cursor:pointer;padding:0 4px">×</button>';
    chip.querySelector('span').textContent = f.name;
  }
}
function supportoTogliFile() { const i = document.getElementById('supporto-file'); if (i) i.value = ''; supportoFileCambiato(); }
function scrollSupporto() {
  const box = document.getElementById('supporto-msgs');
  if (box) box.scrollTop = box.scrollHeight;
}
async function inviaSupporto() {
  const inp = document.getElementById('supporto-input');
  let txt = (inp && inp.value || '').trim();
  if (!txt && !_supportoFile) return;
  const { data: { user } } = await sb.auth.getUser();
  if (!user) { alert('Sessione scaduta, accedi di nuovo.'); return; }
  // l'allegato si carica PRIMA di scrivere la riga: se fallisce non parte niente
  let allegato = null, allegatoNome = null, allegatoTipo = null;
  if (_supportoFile) {
    const prep = window.preparaFileUpload ? await preparaFileUpload(_supportoFile, { lato: 1600, qualita: 0.8 }) : { file: _supportoFile, nome: _supportoFile.name };
    if (prep.errore) { alert(prep.errore); return; }
    const pulito = String(prep.nome || 'allegato').replace(/[^a-zA-Z0-9._-]+/g, '_').slice(-80);
    const path = user.id + '/' + Date.now() + '-' + pulito;
    const tipo = (prep.file && prep.file.type) || _supportoFile.type || 'application/octet-stream';
    const up = await sb.storage.from('supporto-allegati').upload(path, prep.file, { contentType: tipo, upsert: false });
    if (up.error) { alert('Allegato non caricato: ' + up.error.message); return; }
    allegato = path; allegatoNome = _supportoFile.name; allegatoTipo = tipo;
    if (!txt) txt = /^image\//.test(tipo) ? 'Ti mando una foto' : 'Ti mando un file';
  }
  inp.value = '';
  const { data: nuovo, error } = await sb.from('supporto_messaggi')
    .insert({ user_id: user.id, da_admin: false, messaggio: txt, letto: false,
              allegato: allegato, allegato_nome: allegatoNome, allegato_tipo: allegatoTipo }).select('id');
  if (error) { alert('Errore invio: ' + error.message); inp.value = txt; return; }
  /* 30 nov 2026 — avviso ad Alex: stessa funzione del gestionale (supporto-avviso).
     Passa solo il numero del messaggio e il gettone; se non parte, il messaggio e' salvato lo stesso. */
  try {
    const { data: { session } } = await sb.auth.getSession();
    if (session && nuovo && nuovo[0]) fetch('/.netlify/functions/supporto-avviso', { method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + session.access_token },
      body: JSON.stringify({ msg_id: nuovo[0].id }) }).catch(() => {});
  } catch (_) {}
  supportoTogliFile();
}
/* ⛔ 5 SETTEMBRE 2026 — PRIMA QUESTO BOTTONE CANCELLAVA ANCHE LA COPIA
   DELL'ASSISTENZA. Faceva `delete from supporto_messaggi where user_id = ...`:
   spariva tutto anche all'admin, che perdeva la richiesta E la risposta che
   aveva dato. Stesso difetto della chat coi clienti, altro tavolo.
   Adesso si segna solo fino a quando l'iscritto non vuole piu' vedere. */
async function svuotaSchermataSupporto() {
  if (!confirm('La schermata si svuota per te. I messaggi NON vengono cancellati: l\'assistenza conserva la sua copia, e se ti risponde la risposta la vedi lo stesso. Vuoi continuare?')) return;
  const { data: { user } } = await sb.auth.getUser();
  if (!user) { alert('Sessione scaduta, accedi di nuovo.'); return; }
  const { error } = await sb.from('supporto_nascoste')
    .upsert({ user_id: user.id, quando: new Date().toISOString() }, { onConflict: 'user_id' });
  if (error) { alert('Non sono riuscito a svuotarla. Riprova fra poco.'); return; }
  const box = document.getElementById('supporto-msgs');
  if (box) box.innerHTML = '';
}


/* =====================================================================
   30 nov 2026 — MESSAGGI DA TROVAIMPRESA (uguale nei 3 pannelli)
   - numero rosso sulla card, sulla linguetta «Messaggi» e barra che
     lampeggia in cima alla Home: «Hai N messaggi da TrovaImpresa»
   - l'impresa modifica e cancella SOLO i suoi messaggi (lo garantisce
     anche il database: sql/messaggi-pannello.sql)
   ⛔ niente emoji nei testi: iconizza() dei pannelli le porta via.
   ===================================================================== */
(function () {
  if (document.getElementById('ti-msg-stile')) return;
  const st = document.createElement('style');
  st.id = 'ti-msg-stile';
  st.textContent = ''
    + '@keyframes tiLamp{0%,100%{opacity:1}50%{opacity:.25}}'
    + '@keyframes tiBanda{0%,100%{background:#c0392b}50%{background:#e8513f}}'
    + '.ti-banda{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;margin:0 0 18px;padding:18px 22px;border-radius:14px;color:#fff;cursor:pointer;font-size:20px;font-weight:800;background:#c0392b;animation:tiBanda 1.4s ease-in-out infinite}'
    + '.ti-banda-btn{background:#fff;color:#c0392b;border:none;border-radius:10px;padding:11px 20px;font-size:17px;font-weight:800;cursor:pointer;font-family:inherit}'
    + '.ti-num{display:none;background:#c0392b;color:#fff;font-size:15px;font-weight:800;min-width:22px;height:22px;padding:0 7px;border-radius:11px;line-height:22px;text-align:center;box-sizing:border-box;margin-left:8px;vertical-align:middle;animation:tiLamp 1.1s ease-in-out infinite}'
    + '.ti-num-card{display:none;position:absolute;top:8px;right:8px;background:#c0392b;color:#fff;font-size:15px;font-weight:800;min-width:22px;height:22px;padding:0 7px;border-radius:11px;line-height:22px;text-align:center;box-sizing:border-box;animation:tiLamp 1.1s ease-in-out infinite}'
    + '.sup-ling button.on .ti-num{background:#fff;color:#c0392b}'
    + '.ti-azioni{display:flex;gap:8px;justify-content:flex-end;margin-top:6px}'
    + '.ti-az{background:rgba(255,255,255,.18);color:#fff;border:1px solid rgba(255,255,255,.55);border-radius:8px;padding:3px 10px;font-size:14px;font-weight:700;cursor:pointer;font-family:inherit}'
    + '.ti-az:hover{background:rgba(255,255,255,.32)}'
    + '.ti-nuovo{display:table;background:#c0392b;color:#fff;font-size:13px;font-weight:800;border-radius:7px;padding:1px 8px;margin-bottom:5px}'
    + '.ti-modif{font-size:13px;opacity:.85;font-style:italic;margin-left:6px}'
    + '.ti-edit textarea{width:100%;box-sizing:border-box;min-height:90px;padding:10px;border-radius:10px;border:none;font-size:16px;font-family:inherit;color:#12233a;resize:vertical}'
    + '.ti-edit .ti-az.salva{background:#fff;color:#0066ff;border-color:#fff}'
    /* css/mobile.css mette flex-wrap:wrap a tutti i flex: la chat si spezzava in due colonne sul telefono */
    + '#supporto-msgs{flex-wrap:nowrap !important}'
    + '@media (prefers-reduced-motion:reduce){.ti-banda,.ti-num,.ti-num-card{animation:none}}';
  document.head.appendChild(st);
})();

let _tiNonLetti = 0, _tiChanSempre = null, _tiContaTimer = null;

function tiLinguettaAperta() {
  const sez = document.getElementById('sec-supporto');
  const pz = document.getElementById('sup-chat');
  return !!(sez && pz && sez.classList.contains('active') && pz.classList.contains('on'));
}

function disegnaNumeroTI() {
  const n = _tiNonLetti;
  const testo = n > 99 ? '99+' : String(n);
  ['ti-num-card', 'ti-num-tab'].forEach(function (id) {
    const el = document.getElementById(id);
    if (el) { el.textContent = testo; el.style.display = n > 0 ? 'inline-block' : 'none'; }
  });
  const banda = document.getElementById('ti-banda');
  if (banda) {
    banda.style.display = n > 0 ? 'flex' : 'none';
    const t = document.getElementById('ti-banda-testo');
    if (t) t.textContent = n === 1 ? 'Hai 1 messaggio da TrovaImpresa' : 'Hai ' + n + ' messaggi da TrovaImpresa';
  }
}

async function contaMessaggiTI() {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return;
  try {
    const { count, error } = await sb.from('supporto_messaggi')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id).eq('da_admin', true).eq('letto', false);
    if (!error) { _tiNonLetti = count || 0; disegnaNumeroTI(); }
  } catch (e) { /* il numero non deve mai fermare il pannello */ }
  if (!_tiChanSempre) {
    const ricontaPoco = function () { clearTimeout(_tiContaTimer); _tiContaTimer = setTimeout(contaMessaggiTI, 400); };
    _tiChanSempre = sb.channel('ti-numero-' + user.id)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'supporto_messaggi', filter: 'user_id=eq.' + user.id }, ricontaPoco)
      .subscribe();
  }
}

async function segnaLettiTI() {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return;
  _tiNonLetti = 0; disegnaNumeroTI();
  try {
    await sb.from('supporto_messaggi').update({ letto: true })
      .eq('user_id', user.id).eq('da_admin', true).eq('letto', false).select('id');
  } catch (e) {}
}

/* ✨ 11 dic 2026 — il riquadro «Messaggi da TrovaImpresa» e' diventato «Emilia»
   (chiesto da Alex). Se c'e' una risposta nuova dell'assistenza si apre
   «Messaggi», cosi' non si perde; se no si apre Emilia. La banda che
   lampeggia continua ad aprire «Messaggi» (apriMessaggiTI). */
function apriEmiliaTI() {
  if (_tiNonLetti > 0) { apriMessaggiTI(); return; }
  showSection('supporto', document.querySelector('.dash-quick-card[data-card-id="supporto"]'));
  mostraPezzoSupporto('ai');
}
function apriMessaggiTI() {
  showSection('supporto', document.querySelector('.dash-quick-card[data-card-id="supporto"]'));
  mostraPezzoSupporto('chat');
  setTimeout(scrollSupporto, 300);
}

function supportoBolla(id) {
  return document.querySelector('#supporto-msgs [data-msg-id="' + String(id) + '"]');
}
function supportoSegnaModificato(div) {
  if (!div || div.querySelector('.ti-modif')) return;
  const tx = div.querySelector('.sp-testo');
  const sp = document.createElement('span');
  sp.className = 'ti-modif';
  sp.textContent = '(modificato)';
  if (tx) tx.after(sp); else div.appendChild(sp);
}
/* 1 dic 2026 — nei messaggi di TrovaImpresa i link a trovaimpresa.com si cliccano
   (es. il modulo «Dati per la fattura»). Niente innerHTML: solo nodi. */
function supportoMettiTesto(tx, testo, daTrovaImpresa) {
  tx.setAttribute('data-testo', testo);
  tx.textContent = '';
  if (!daTrovaImpresa) { tx.textContent = testo; return; }
  const pezzi = String(testo).split(/(https:\/\/trovaimpresa\.com\/[^\s<>"']*)/);
  pezzi.forEach(function (p, i) {
    if (i % 2 === 0) { if (p) tx.appendChild(document.createTextNode(p)); return; }
    const a = document.createElement('a');
    a.href = p; a.target = '_blank'; a.rel = 'noopener';
    a.textContent = /\/dati-fattura\.html/.test(p) ? 'Scrivi i dati per la fattura' : p;
    a.style.cssText = 'display:inline-block;background:#ff8800;color:#fff;font-weight:700;text-decoration:none;padding:10px 18px;border-radius:10px;margin:4px 0;word-break:break-all';
    tx.appendChild(a);
  });
}
function supportoTestoCambiato(m) {
  if (!m || m.id == null) return;
  const div = supportoBolla(m.id);
  if (!div || div.querySelector('.ti-edit')) return;
  const tx = div.querySelector('.sp-testo');
  if (tx && typeof m.messaggio === 'string' && tx.getAttribute('data-testo') !== m.messaggio) supportoMettiTesto(tx, m.messaggio, !!m.da_admin);
  if (m.modificato_il) supportoSegnaModificato(div);
}
function supportoTogliBolla(id) {
  if (id == null) return;
  const div = supportoBolla(id);
  if (div) div.remove();
}

function modificaMioMsg(id) {
  const div = supportoBolla(id);
  if (!div || div.querySelector('.ti-edit')) return;
  const tx = div.querySelector('.sp-testo');
  const prima = tx ? tx.textContent : '';
  const az = div.querySelector('.ti-azioni');
  const mo = div.querySelector('.ti-modif');
  if (tx) tx.style.display = 'none';
  if (az) az.style.display = 'none';
  if (mo) mo.style.display = 'none';
  const ed = document.createElement('div');
  ed.className = 'ti-edit';
  ed.innerHTML = '<textarea data-no-dettato></textarea><div class="ti-azioni"><button type="button" class="ti-az">Annulla</button><button type="button" class="ti-az salva">Salva</button></div>';
  const ta = ed.querySelector('textarea');
  ta.value = prima;
  div.insertBefore(ed, tx ? tx.nextSibling : div.firstChild);
  ta.focus();
  const chiudi = function () { ed.remove(); if (tx) tx.style.display = ''; if (az) az.style.display = ''; if (mo) mo.style.display = ''; };
  ed.querySelectorAll('button')[0].onclick = chiudi;
  ed.querySelectorAll('button')[1].onclick = async function () {
    const nuovo = ta.value.trim();
    if (!nuovo) { alert('Il messaggio non può essere vuoto.'); return; }
    if (nuovo === prima) { chiudi(); return; }
    const { data, error } = await sb.from('supporto_messaggi')
      .update({ messaggio: nuovo }).eq('id', id).eq('da_admin', false).select('id');
    if (error || !data || !data.length) { alert('Non sono riuscito a salvare. Riprova fra poco.'); return; }
    if (tx) tx.textContent = nuovo;
    chiudi();
    supportoSegnaModificato(div);
  };
}

async function cancellaMioMsg(id) {
  const ok = window.tiChiedi
    ? await tiChiedi('Vuoi cancellare questo messaggio? Sparisce anche per TrovaImpresa.', { si: 'Cancella', no: 'Annulla', rosso: true })
    : confirm('Vuoi cancellare questo messaggio? Sparisce anche per TrovaImpresa.');
  if (!ok) return;
  const { data, error } = await sb.from('supporto_messaggi')
    .delete().eq('id', id).eq('da_admin', false).select('id');
  if (error || !data || !data.length) { alert('Non sono riuscito a cancellarlo. Riprova fra poco.'); return; }
  supportoTogliBolla(id);
}
