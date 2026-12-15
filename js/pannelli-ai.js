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
  const storiaPrima = _emiliaStoria.slice(-6);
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
      const conPulsante = /\[assistenza\]/i.test(data.risposta) || /(?:vuoi|devo|posso|preferisci)[^?\n]{0,60}(?:pass|mand|gir|inoltr|segnal)[^?\n]{0,40}assistenza[^?\n]*\?/i.test(data.risposta);
      const pulito = String(data.risposta).replace(/\s*\[assistenza\]\s*/gi, '\n').trim();
      _emiliaStoria.push({ ruolo: 'utente', testo: promptCompleto }, { ruolo: 'emilia', testo: pulito });
      if (_emiliaStoria.length > 12) _emiliaStoria.splice(0, _emiliaStoria.length - 12);
      rispondi((typeof window.testoAI === 'function')
        ? window.testoAI(pulito)
        : escHtml(pulito).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'), true);
      if (conPulsante && attesa) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'em-manda';
        b.textContent = 'Sì, mandalo all\'assistenza';
        b.onclick = function () { emiliaPassa(b, testo, pulito); };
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

/* ✨ 11 dic 2026 — EMILIA MANDA LEI IL PROBLEMA (come nel gestionale).
   Un clic: la riga va in `supporto_messaggi` col testo «Da Emilia — …»
   (cosi' il trigger la mette anche nella «Casella di Emilia» del pannello
   admin, sql/2026-12-11-emilia-casella.sql) e l'email parte da
   `supporto-avviso`. Il messaggio si vede anche nella linguetta «Messaggi».
   ⛔ `.select('id')`: una scrittura fermata dai permessi torna «riuscita» a
      vuoto. Se non torna la riga, il pulsante resta e si dice di riprovare. */
async function emiliaPassa(b, domanda, risposta) {
  if (!b || b.disabled) return;
  let r = String(risposta || '').trim();
  if (r.length > 600) r = r.slice(0, 600) + '…';
  const msg = 'Da Emilia — ho chiesto: «' + String(domanda || '').trim() + '»\n'
    + 'Emilia ha risposto: «' + r + '»\n\nMi serve una mano.';
  const prima = b.textContent;
  b.disabled = true; b.textContent = 'Lo sto mandando…';
  try {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) throw new Error('senza sessione');
    const { data: nuovo, error } = await sb.from('supporto_messaggi')
      .insert({ user_id: session.user.id, da_admin: false, messaggio: msg, letto: false })
      .select('id');
    if (error || !nuovo || !nuovo.length) throw new Error('non scritto');
    try {
      fetch('/.netlify/functions/supporto-avviso', { method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + session.access_token },
        body: JSON.stringify({ msg_id: nuovo[0].id }) }).catch(function () {});
    } catch (_) {}
    b.remove();
    const ok = _aiBolla('<b class="em-fatto">✔️ Fatto.</b> Ho passato il problema all\'assistenza di TrovaImpresa. Ti rispondono in «Messaggi».<br><button type="button" class="em-apri">Apri Messaggi</button>', false, true);
    const ap = ok && ok.querySelector('.em-apri');
    if (ap) ap.onclick = function () { if (typeof mostraPezzoSupporto === 'function') mostraPezzoSupporto('chat'); if (typeof scrollSupporto === 'function') setTimeout(scrollSupporto, 200); };
  } catch (e) {
    b.disabled = false; b.textContent = prima;
    _aiBolla('Non sono riuscita a mandarlo. Riprova, oppure scrivi tu in «Messaggi».', false, false);
  }
}

function escHtml(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
