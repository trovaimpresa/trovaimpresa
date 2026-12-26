/* ============================================================
   PANNELLI — CHAT CON AI DI ASSISTENZA
   Codice UGUALE nei tre pannelli (impresa, artigiano, professionisti):
   intestazioni, fumetti, svuotamento e invio delle domande alla chat con AI.
   Si carica PRIMA dello script grande della pagina.
   Usa dalla pagina: sb, impresaCorrente, esc e le altre funzioni comuni.
   ============================================================ */

/* ⛔ 21 agosto 2026 — L'AI DEVE SAPERE CHI LA STA CHIAMANDO.
   netlify/functions/ai-claude.js prima si fidava dell'impresa_id scritto
   qui nel browser: con l'id di un altro iscritto (che e' pubblico, la
   vetrina si legge senza account) si potevano bruciare le sue 30 chiamate
   al giorno e scrivergli righe nel pannello. Adesso la function ricava
   l'impresa dall'ACCESSO, e per farlo le serve il gettone della sessione.
   ⚠️ Se una chiamata nuova a ai-claude non passa da qui, torna indietro
   con 401 — ed e' giusto cosi'. */
async function _aiIntestazioni(){
  let token = '';
  try { const s = await sb.auth.getSession(); token = (s && s.data && s.data.session && s.data.session.access_token) || ''; } catch(e){}
  const h = { 'Content-Type': 'application/json' };
  if (token) h['Authorization'] = 'Bearer ' + token;
  return h;
}

// --- CHAT: manda il token vero dell'utente loggato, non la chiave pubblica ---
async function chatHdr(extra){
  let tok = SUPABASE_KEY;
  try{
    const { data: { session } } = await sb.auth.getSession();
    if (session && session.access_token) tok = session.access_token;
  }catch(e){}
  return Object.assign({ 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + tok }, extra || {});
}

/* 6 settembre 2026 - «Chiedi all'AI» con le bolle, come «Scrivi a noi».
   ⚠️ L'AI NON si ricorda le domande di prima: le bolle restano a schermo, ma
   ogni domanda parte da zero. Farle ricordare la conversazione costa di piu'
   a ogni messaggio, ed e' una scelta da prendere a parte. */
function _aiBolla(testo, mia, html) {
  const box = document.getElementById('ai-msgs');
  if (!box) return null;
  const div = document.createElement('div');
  div.style.cssText = 'max-width:78%;padding:9px 13px;border-radius:12px;font-size:14px;line-height:1.4;white-space:pre-wrap;word-break:break-word;'
    + (mia ? 'align-self:flex-end;background:#0066ff;color:#fff'
           : 'align-self:flex-start;background:#fff;color:#111;border:1px solid var(--border)');
  if (!mia) div.className = 'em-bolla';   /* 11 dic 2026: la faccina «E» di Emilia (css/emilia.css) */
  if (html) { div.style.whiteSpace = 'normal'; div.innerHTML = testo; }
  else div.textContent = testo;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
  return div;
}

/* le ultime battute con Emilia (si perdono ricaricando la pagina o con «Svuota») */
var _emiliaStoria = [];

function svuotaChatAI() {
  _emiliaStoria = [];
  const box = document.getElementById('ai-msgs');
  if (box) box.innerHTML = '';
}

async function chiediSupportoAI() {
  const casella = document.getElementById('ai-supporto-prompt');
  const btn = document.getElementById('btn-ai-supporto');
  const testo = (casella.value || '').trim();
  if (!testo) { casella.focus(); return; }
  if (!impresaCorrente || !impresaCorrente.id) {
    alert('Impresa non identificata. Ricarica la pagina.');
    return;
  }
  _aiBolla(testo, true, false);
  casella.value = '';
  const attesa = _aiBolla('Sto pensando…', false, false);
  btn.disabled = true;
  btn.style.opacity = '0.6';
  btn.style.cursor = 'not-allowed';

  function rispondi(t, html) {
    if (attesa) {
      if (html) { attesa.style.whiteSpace = 'normal'; attesa.innerHTML = t; }
      else attesa.textContent = t;
      const box = document.getElementById('ai-msgs');
      if (box) box.scrollTop = box.scrollHeight;
    }
  }

  /* 15 dic 2026 (Alex: «Emilia deve conoscere TUTTO il sito»): niente piu'
     FAQ incollate a ogni messaggio. Il manuale di tutto il sito sta sul server
     (netlify/functions/lib/emilia-manuale.js), in memoria da Anthropic: qui
     si manda solo la domanda, il pannello da cui scrive e le ultime battute. */
  const pannello = /professionisti/.test(location.pathname) ? 'professionista (studio tecnico)'
    : (/artigiano/.test(location.pathname) ? 'artigiano' : 'impresa');
  const promptCompleto = `[Scrive dal pannello: ${pannello}]\n${testo}`;
  const storiaPrima = _emiliaStoria.slice(-12);
  try {
    const resp = await fetch('/.netlify/functions/ai-claude', {
      method: 'POST',
      headers: await _aiIntestazioni(),
      body: JSON.stringify({
        azione: 'supporto',
        impresa_id: impresaCorrente.id,
        prompt: promptCompleto,
        storia: storiaPrima
      })
    });
    const data = await resp.json().catch(() => null);
    if (!resp.ok) {
      rispondi('Errore AI: ' + ((data && data.error) || resp.status), false);
      return;
    }
    if (data && data.risposta) {
      /* 22 agosto 2026 - prima qui si trasformava SOLO il grassetto, e i
         cancelletti dei titoli restavano a schermo. Adesso ci pensa
         js/testo-ai.js, che e' uno solo per tutti e quattro i pannelli.
         ⚠️ Se il file non si fosse caricato si torna al modo di prima,
         cosi' la risposta si legge lo stesso invece di sparire. */
      /* 11 dic 2026 — EMILIA: il segnalino [assistenza] diventa il pulsante
         «Sì, mandalo all'assistenza» (come nel gestionale, js/gest-chat.js). */
      /* 11 dic 2026 — pulsante sicuro: se chiede «vuoi che lo passi all'assistenza?» senza segnalino, esce lo stesso */
      /* 16 dic 2026: il segnalino lo legge il NUCLEO js/emilia.js (uguale per tutte le Emilia) */
      const E = await _emNucleo().catch(function () { return _emRiserva; });
      const conPulsante = E.leggi(data.risposta).assistenza;
      const pulito = String(data.risposta).replace(/\s*\[assistenza\]\s*/gi, '\n').trim();
      /* 16 dic 2026 — «Portami lì»: nella storia i segnalini RESTANO com'erano.
         (Provato dal vivo: se diventavano «(Nome della card)», Emilia copiava
         quella forma nelle risposte dopo e il pulsante non usciva più.) */
      const perStoria = pulito;
      _emiliaStoria.push({ ruolo: 'utente', testo: promptCompleto }, { ruolo: 'emilia', testo: perStoria });
      if (_emiliaStoria.length > 12) _emiliaStoria.splice(0, _emiliaStoria.length - 12);
      /* i segnalini [portami:…] si tolgono dal testo PRIMA di decorarlo (il testo
         passa dall'escape) e si rimettono dopo come pulsanti: segnaposto senza
         caratteri che testoAI tocca */
      const portami = [];
      const senzaSegnalini = pulito.replace(/\s*\[portami:([a-z]+)\]\s*/g, function (m, k) {
        if (!EM_POSTI[k] || portami.length >= 2) return ' ';
        portami.push(k); return '\n@@PORTAMI' + (portami.length - 1) + '@@\n';
      }).trim();
      let html = E.html(senzaSegnalini);
      portami.forEach(function (k, n) {
        const b = '<button type="button" class="em-portami" data-portami="' + k + '">' + (EM_POSTI[k].scrive ? '\u2726 Te la scrivo io: ' : 'Portami lì: ') + escHtml(EM_POSTI[k].nome) + ' →</button>';
        if (html.indexOf('@@PORTAMI' + n + '@@') >= 0) html = html.replace('@@PORTAMI' + n + '@@', b);
        else html += '<br>' + b;
      });
      rispondi(html, true);
      if (attesa) attesa.querySelectorAll('[data-portami]').forEach(function (b) {
        b.onclick = function () { emiliaPortami(b.getAttribute('data-portami')); };
      });
      if (conPulsante && attesa) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'em-manda';
        b.textContent = 'Sì, mandalo all\'assistenza';
        /* 16 dic 2026: all'assistenza va il testo SENZA segnalini ([portami:…] ecc.) */
        b.onclick = function () { emiliaPassa(b, testo, E.leggi(pulito).testo); };
        attesa.appendChild(document.createElement('br'));
        attesa.appendChild(b);
        const box = document.getElementById('ai-msgs');
        if (box) box.scrollTop = box.scrollHeight;
      }
    } else {
      rispondi('Risposta vuota.', false);
    }
  } catch (e) {
    rispondi('Errore di rete: ' + (e && e.message ? e.message : e), false);
  } finally {
    btn.disabled = false;
    btn.style.opacity = '';
    btn.style.cursor = '';
    casella.focus();
  }
}

/* ✨ 16 dic 2026 — «PORTAMI LÌ» (pezzo 2 del piano di Emilia).
   Emilia scrive [portami:POSTO]; qui diventa un pulsante. TABELLA FISSA:
   un posto che non sta qui non diventa pulsante (resta niente). L'elenco dei
   posti sta anche nelle istruzioni di Emilia (netlify/functions/ai-claude.js,
   azione 'supporto', variabile `portami`): chi aggiunge un posto lo aggiunge
   in TUTTI e due.
   card: data-card-id della card del pannello (si «clicca» lei, cosi' fa
         esattamente quello che fa il clic vero, anche se la card e' nascosta);
   box:  un riquadro della pagina principale → ci si va e si illumina;
   url:  una pagina. */
const EM_POSTI = {
  richieste:    { nome: 'Richieste di preventivo', card: 'preventivi-illimitati' },
  recensioni:   { nome: 'Le tue recensioni', card: 'recensioni' },
  crea:         { nome: 'Modifica la tua pagina', url: '/crea-profilo.html' },
  foto:         { nome: 'Le tue foto', url: '/crea-profilo.html#foto' },
  messaggi:     { nome: 'Messaggi', card: 'messaggi' },
  profilo:      { nome: 'Completa il tuo profilo', url: 'modifica-profilo.html' },
  scadenze:     { nome: 'Le tue scadenze', box: '#pan-scad' },
  sitoweb:      { nome: 'Il tuo sito web', box: '#sw-vt' },
  gestionale:   { nome: 'Il tuo gestionale', url: '/gestionale-app.html' },
  prezzi:       { nome: 'I tuoi prezzi', url: '/crea-profilo.html#prezzi' },
  fare:         { nome: 'Cosa fai', url: '/crea-profilo.html#fare' },
  anteprima:    { nome: 'Guarda la tua pagina', card: 'anteprima' },
  personalizza: { nome: 'Modifica la tua pagina', url: '/crea-profilo.html' },   /* nome vecchio: resta per le risposte gia' scritte */
  qr:           { nome: 'QR Code profilo', card: 'qr-profilo' },
  video:        { nome: 'I tuoi video', url: '/crea-profilo.html#video' },
  accesa:       { nome: 'Accendi o spegni la tua pagina', url: '/crea-profilo.html#accesa' },
  visibile:     { nome: 'Visite alla tua pagina', box: '#hr-clienti [data-k="vis"]' },
  pubblicita:   { nome: 'Pubblicità', url: 'pubblicita.html' },
  inserzioni:   { nome: 'Le tue inserzioni', url: 'le-mie-inserzioni.html' },
  forum:        { nome: 'Forum Edilizia', box: '.fx' },
  ricarica:     { nome: 'Ricarica crediti', url: '/ricarica-crediti.html' },
  /* 21 dic 2026 (prove di Emilia): li prometteva («ti ci porto io») ma il
     pulsante non usciva. Stessi nomi in ai-claude.js, azione 'supporto'. */
  lavoro:       { nome: 'Lavoro Edilizia', url: '/lavoro-edilizia' },
  subappalti:   { nome: 'Subappalti', url: '/subappalto.html' },
  bandi:        { nome: 'Bandi e fondi', url: '/bandi.html' },
  /* ✦ 16 dic 2026 — pezzo 3: «Te la scrivo io». Porta al posto e preme lei
     «Emilia la scrive per te» (js/emilia-scrive.js). Salva/pubblica l'impresa. */
  rispondi:     { nome: 'la risposta alla recensione', card: 'recensioni', scrive: '#rec-lista [data-emilia-scrive="risp"]' },
  descrizione:  { nome: 'la descrizione del profilo', url: 'modifica-profilo.html#emilia-descr', scrive: true }
};

function emiliaPortami(k) {
  const p = EM_POSTI[k];
  if (!p) return;
  if (p.url) { location.href = p.url; return; }
  if (p.card) {
    const c = document.querySelector('.dash-quick-card[data-card-id="' + p.card + '"]');
    if (c) {
      c.click();
      if (typeof p.scrive === 'string' && window.emiliaScrive) window.emiliaScrive.premiQuando(p.scrive);
      return;
    }
  }
  /* riquadro della pagina principale (o card che qui non c'e'): si torna lì */
  if (typeof showSection === 'function') showSection('dashboard');
  const el = p.box ? document.querySelector('#sec-dashboard ' + p.box) || document.querySelector(p.box) : null;
  if (!el || el.offsetParent === null) return;
  setTimeout(function () {
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.add('ti-portato');
    setTimeout(function () { el.classList.remove('ti-portato'); }, 3500);
  }, 350);
}

/* ✨ 11 dic 2026 — EMILIA MANDA LEI IL PROBLEMA (come nel gestionale).
   Un clic: la riga va in `supporto_messaggi` col testo «Da Emilia — …»
   (cosi' il trigger la mette anche nella «Casella di Emilia» del pannello
   admin) e l'email parte da `supporto-avviso`. Il messaggio si vede anche
   nella linguetta «Messaggi».
   16 dic 2026: la scrittura la fa il NUCLEO (emilia.passa, con `.select('id')`):
   se non torna la riga, il pulsante resta e si dice di riprovare. */
async function emiliaPassa(b, domanda, risposta) {
  if (!b || b.disabled) return;
  const prima = b.textContent;
  b.disabled = true; b.textContent = 'Lo sto mandando…';
  let fatto = false;
  try { const E = await _emNucleo(); fatto = await E.passa(domanda, risposta, { sb: sb }); } catch (_) {}
  if (fatto) {
    b.remove();
    const ok = _aiBolla('<b class="em-fatto">✔️ Fatto.</b> Ho passato il problema all\'assistenza di TrovaImpresa. Ti rispondono in «Messaggi».<br><button type="button" class="em-apri">Apri Messaggi</button>', false, true);
    const ap = ok && ok.querySelector('.em-apri');
    if (ap) ap.onclick = function () { if (typeof mostraPezzoSupporto === 'function') mostraPezzoSupporto('chat'); if (typeof scrollSupporto === 'function') setTimeout(scrollSupporto, 200); };
  } else {
    b.disabled = false; b.textContent = prima;
    _aiBolla('Non sono riuscita a mandarlo. Riprova, oppure scrivi tu in «Messaggi».', false, false);
  }
}

function escHtml(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

/* ✦ 16 dic 2026 — IL NUCLEO DI EMILIA (js/emilia.js: segnalini, «mandalo
   all'assistenza», voce). Si carica subito; chi lo usa lo aspetta con _emNucleo().
   Senza ?v: resta a cache corta apposta (come js/emilia-voce.js, che carica lui). */
function _emNucleo() {
  if (window.emilia) return Promise.resolve(window.emilia);
  return new Promise(function (ok, no) {
    let s = document.querySelector('script[data-emilia-nucleo]');
    if (!s) {
      s = document.createElement('script'); s.src = '/js/emilia.js'; s.setAttribute('data-emilia-nucleo', '1');
      (document.head || document.documentElement).appendChild(s);
    }
    s.addEventListener('load', function () { window.emilia ? ok(window.emilia) : no(new Error('nucleo')); });
    s.addEventListener('error', function () { no(new Error('nucleo')); });
    setTimeout(function () { window.emilia ? ok(window.emilia) : no(new Error('nucleo')); }, 8000);
  });
}
_emNucleo().catch(function () {});
/* se il nucleo non arrivasse, la risposta si legge lo stesso (senza pulsanti) */
const _emRiserva = {
  leggi: function (t) { return { assistenza: false, testo: String(t || '').replace(/\s*\[[a-z-]+(?::[a-z_:]+)?\]\s*/gi, ' ').trim() }; },
  html: function (t) { return (typeof window.testoAI === 'function') ? window.testoAI(String(t || '')) : escHtml(t).replace(/\n/g, '<br>'); },
  passa: async function () { return false; }
};
