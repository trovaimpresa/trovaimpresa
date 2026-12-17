/* ============================================================
   EMILIA — l'assistente di TrovaImpresa sul sito. Dall'11 dic 2026 (scelta B di Alex)
   lilla e prugna, stellina al posto della «E», nome scritto a mano (Dancing Script). (era «Assistente
   TrovaImpresa», diventata Emilia l'11 dic 2026: stessa faccia «E»
   del gestionale e dei pannelli). Finestrella interattiva del sito
   Campo libero (AI: ai-orienta) + menu di voci fisse (gratis).
   JS puro, niente dipendenze.
   ============================================================ */

/* >>> CONTROLLA SOLO QUESTI NOMI DI PAGINA <<<
   Se sui tuoi file si chiamano diversamente, correggi qui. */
const PAGINE_REGISTRAZIONE = {
  artigiano:      'registrazione-artigiano.html',
  impresa:        'registrazione-impresa.html',
  negozio:        'registrazione-negozio.html',
  professionista: 'registrazione-professionista.html'
};
const PAGINA_LOGIN_IMPRESA    = 'login-impresa.html';
const PAGINA_LOGIN_CANDIDATO  = 'login-candidato.html';
const PAGINA_PREZZI           = 'prezzi.html';
const PAGINA_CONTATTI         = 'contatti.html';
const PAGINA_OFFERTE_LAVORO   = 'offerte-lavoro.html';
const PAGINA_SUBAPPALTO       = 'subappalto.html';
const PAGINA_SITO_STAR        = 'sito-web.html';

/* Pagine di RICERCA — combaciano con ai-orienta, NON cambiare */
const PAGINE_RICERCA = [
  'cerca-artigiani.html',
  'cerca-imprese.html',
  'cerca-negozi.html',
  'cerca-professionisti.html'
];

/* ============================================================
   16 agosto 2026 — DOVE SI FA VEDERE, E DOVE NO
   L'assistente serve a ORIENTARSI: aiuta chi arriva e non sa dove
   andare. Uno che e' gia' dentro il gestionale, o dentro un modulo di
   registrazione, sa benissimo dove si trova — li' la nuvoletta non
   aiuta, occupa l'angolo in basso a destra e basta (nel gestionale
   copriva il pulsante Salva e la barra in basso del telefono).

   Il paletto sta QUI DENTRO, non nelle pagine: cosi' vale a
   prescindere da chi carica il file, oggi e domani. Se un giorno
   qualcuno lo mette in una pagina nuova, l'assistente decide da solo
   se e' il posto giusto.

   Compare su:
     - la homepage
     - le pagine citta' (imprese-roma, imprese-rieti, ...)
     - le quattro pagine di ricerca, dove uno sta ancora scegliendo
   Ovunque altro: niente.
   ============================================================ */
const ASSISTENTE_DOVE = [
  /^\/?(index\.html)?$/i,               /* la homepage, con o senza index.html */
  /^\/imprese-[^\/]+$/i,                /* le pagine citta' */
  /^\/cerca-(artigiani|imprese|negozi|professionisti)(\.html)?$/i
];
function assistenteQuiCiSta(){
  try{
    /* via lo .html finale e la barra in fondo: /imprese-roma.html, /imprese-roma
       e /imprese-roma/ sono la stessa pagina */
    var pth = location.pathname.replace(/\/+$/, '') || '/';
    var senzaHtml = pth.replace(/\.html$/i, '');
    return ASSISTENTE_DOVE.some(function(r){ return r.test(pth) || r.test(senzaHtml); });
  }catch(e){ return false; }
}

(function () {
  if (window.__assistenteTI) return;
  if (!assistenteQuiCiSta()) return;    /* qui non ci sta: non disegna niente */
  window.__assistenteTI = true;

  const css = `
  @font-face{font-family:'Emilia Script';font-weight:700;font-display:swap;src:url(/fonts/dancing-script-latin-700-normal.woff2) format('woff2')}
  #ti-bolla{position:fixed;bottom:20px;right:20px;z-index:99999;width:68px;height:68px;border-radius:50%;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23fff' d='M12 1.5c.6 4.7 2.2 8.3 10.5 10.5C14.2 14.2 12.6 17.8 12 22.5 11.4 17.8 9.8 14.2 1.5 12 9.8 9.8 11.4 6.2 12 1.5Z'/%3E%3Ccircle cx='19.5' cy='4.5' r='1.6' fill='%23fff'/%3E%3C/svg%3E") center/56% no-repeat,linear-gradient(135deg,#b57edc,#6d2e8f);color:transparent;border:none;cursor:pointer;box-shadow:0 4px 16px rgba(109,46,143,.35);font-family:inherit;font-size:0;font-weight:800;display:flex;align-items:center;justify-content:center;transition:transform .15s}
  #ti-bolla:hover{transform:scale(1.08)}
  /* la home ricolora #ti-bolla in blu scuro con !important: la faccia di Emilia resta sua */
  button#ti-bolla{background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23fff' d='M12 1.5c.6 4.7 2.2 8.3 10.5 10.5C14.2 14.2 12.6 17.8 12 22.5 11.4 17.8 9.8 14.2 1.5 12 9.8 9.8 11.4 6.2 12 1.5Z'/%3E%3Ccircle cx='19.5' cy='4.5' r='1.6' fill='%23fff'/%3E%3C/svg%3E") center/56% no-repeat,linear-gradient(135deg,#b57edc,#6d2e8f) !important}
  #ti-bolla-nome{position:fixed;bottom:34px;right:100px;z-index:99999;background:#fff;color:#6d2e8f;border-radius:22px;padding:8px 18px;font-size:24px;font-weight:700;font-family:'Emilia Script',cursive !important;box-shadow:0 4px 14px rgba(0,0,0,.15);cursor:pointer}
  #ti-bolla-nome.via{display:none}
  #ti-box{position:fixed;top:20px;bottom:20px;right:20px;z-index:99999;width:33vw;min-width:360px;max-width:calc(100vw - 40px);background:#fff;border-radius:16px;box-shadow:0 4px 16px rgba(0,0,0,.18);overflow:hidden;display:none;flex-direction:column;font-family:'Trebuchet MS',sans-serif}
  #ti-box.aperto{display:flex}
  #ti-head{flex:0 0 auto;background:linear-gradient(135deg,#b57edc,#6d2e8f);color:#fff;padding:18px 20px;display:flex;justify-content:space-between;align-items:center}
  #ti-testa{display:flex;align-items:center;gap:14px}
  #ti-faccia{width:52px;height:52px;flex:0 0 52px;border-radius:50%;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%236d2e8f' d='M12 1.5c.6 4.7 2.2 8.3 10.5 10.5C14.2 14.2 12.6 17.8 12 22.5 11.4 17.8 9.8 14.2 1.5 12 9.8 9.8 11.4 6.2 12 1.5Z'/%3E%3Ccircle cx='19.5' cy='4.5' r='1.6' fill='%236d2e8f'/%3E%3C/svg%3E") center/60% no-repeat,#fff;color:transparent;font-weight:800;font-size:0;display:flex;align-items:center;justify-content:center}
  #ti-nome{font-family:'Emilia Script',cursive;font-size:36px;font-weight:700;line-height:1.05}
  #ti-sotto{font-size:15px;opacity:.92;margin-top:3px}
  #ti-punto{display:inline-block;width:9px;height:9px;border-radius:50%;background:#4ade80;margin-right:6px;vertical-align:middle}
  #ti-chiudi{background:none;border:none;color:#fff;font-size:30px;cursor:pointer;line-height:1}
  #ti-body{flex:1 1 auto;padding:20px;overflow-y:auto}
  .ti-msg{position:relative;margin-left:44px;background:#f6effb;border-radius:12px;padding:15px;margin-bottom:12px;font-size:16px;color:#222;line-height:1.5;white-space:pre-wrap}
  .ti-msg::before{content:"";position:absolute;left:-44px;top:0;width:34px;height:34px;border-radius:50%;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23fff' d='M12 1.5c.6 4.7 2.2 8.3 10.5 10.5C14.2 14.2 12.6 17.8 12 22.5 11.4 17.8 9.8 14.2 1.5 12 9.8 9.8 11.4 6.2 12 1.5Z'/%3E%3Ccircle cx='19.5' cy='4.5' r='1.6' fill='%23fff'/%3E%3C/svg%3E") center/58% no-repeat,linear-gradient(135deg,#b57edc,#6d2e8f);color:#fff;font-weight:800;font-size:16px;line-height:34px;text-align:center;white-space:normal}
  .ti-sep{font-size:14px;color:#888;text-align:center;margin:14px 0 6px}
  .ti-btn{display:block;width:100%;background:#6d2e8f;color:#fff;border:none;border-radius:8px;padding:15px;margin-top:9px;font-size:16px;cursor:pointer;font-family:inherit}
  .ti-btn:hover{background:#5a2577}
  .ti-btn.sec{background:#fff;color:#6d2e8f;border:2px solid #b57edc}
  #ti-input{width:100%;box-sizing:border-box;border:2px solid #ddd;border-radius:8px;padding:13px;font-size:16px;font-family:inherit;resize:none}
  .ti-link{display:block;text-align:center;background:#6d2e8f;color:#fff;text-decoration:none;border-radius:8px;padding:15px;margin-top:9px;font-size:16px}
  @media (max-width:600px){#ti-box{top:10px;bottom:10px;right:10px;left:10px;width:auto;min-width:0;max-width:none}#ti-bolla-nome{display:none}#ti-faccia{width:46px;height:46px;flex-basis:46px}#ti-nome{font-size:32px}.ti-msg{margin-left:40px}.ti-msg::before{left:-40px;width:32px;height:32px;line-height:32px;font-size:15px}}
    /* la home (index.html) ricolora testata e pulsanti in blu scuro con !important:
     qui un id in piu' pesa di piu', cosi' Emilia resta lilla e prugna */
  #ti-box #ti-head{background:linear-gradient(135deg,#b57edc,#6d2e8f) !important}
  #ti-box .ti-btn,#ti-box .ti-link{background:#6d2e8f !important}
  #ti-box .ti-btn:hover{background:#5a2577 !important}
  #ti-box .ti-btn.sec{background:#fff !important;color:#6d2e8f !important;border-color:#b57edc !important}
  /* sul telefono il riquadro «Metti TrovaImpresa sul telefono» (js/app-invito.js) copriva Emilia aperta */
  body:has(#ti-box.aperto) #ti-app-invito{display:none !important}
  `;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  const bolla = document.createElement('button');
  bolla.id = 'ti-bolla';
  bolla.setAttribute('aria-label', 'Chiedi a Emilia');
  bolla.textContent = 'E';
  /* 11 dic 2026 — il nome accanto alla faccina (solo computer) */
  const nome = document.createElement('div');
  nome.id = 'ti-bolla-nome';
  nome.textContent = 'Chiedi a Emilia';

  const box = document.createElement('div');
  box.id = 'ti-box';
  box.innerHTML =
    '<div id="ti-head"><div id="ti-testa"><div id="ti-faccia">E</div><div>' +
    '<div id="ti-nome">Emilia</div><div id="ti-sotto"><span id="ti-punto"></span>Assistente di TrovaImpresa</div>' +
    '</div></div>' +
    '<button id="ti-chiudi" aria-label="Chiudi">×</button></div>' +
    '<div id="ti-body"></div>';

  document.body.appendChild(nome);
  document.body.appendChild(bolla);
  document.body.appendChild(box);

  const body = box.querySelector('#ti-body');

  nome.onclick = () => bolla.onclick();
  bolla.onclick = () => {
    box.classList.toggle('aperto');
    nome.classList.toggle('via', box.classList.contains('aperto'));
    if (box.classList.contains('aperto')) schermataIniziale();
  };
  box.querySelector('#ti-chiudi').onclick = () => { box.classList.remove('aperto'); nome.classList.remove('via'); };

  /* ---------- helper (textContent = niente XSS) ---------- */
  function msg(testo) {
    const d = document.createElement('div');
    d.className = 'ti-msg';
    d.textContent = testo;
    body.appendChild(d);
    body.scrollTop = body.scrollHeight;
    return d;
  }
  function pulisci() { body.innerHTML = ''; }
  function btn(testo, onclick, sec) {
    const b = document.createElement('button');
    b.className = 'ti-btn' + (sec ? ' sec' : '');
    b.textContent = testo;
    b.onclick = onclick;
    body.appendChild(b);
    return b;
  }
  function link(testo, href) {
    const a = document.createElement('a');
    a.className = 'ti-link';
    a.href = '/' + href;
    a.textContent = testo;
    body.appendChild(a);
    return a;
  }
  function sep(testo) {
    const d = document.createElement('div');
    d.className = 'ti-sep';
    d.textContent = testo;
    body.appendChild(d);
  }
  /* 16 dic 2026 (unione delle Emilia, passo 4): i segnalini [assistenza] [non-so]
     [portami:…] li toglie il NUCLEO js/emilia.js, uguale per tutte le Emilia.
     Il visitatore non ha accesso: «mandalo all'assistenza» (emilia.passa) qui NON
     c'è. Se il nucleo non è arrivato, si tolgono qui allo stesso modo. */
  function senzaSegnalini(t) {
    if (window.emilia && typeof window.emilia.leggi === 'function') return window.emilia.leggi(t).testo;
    return String(t || '').replace(/\s*\[[a-z-]+(?::[a-z_:]+)?\]\s*/gi, ' ').trim();
  }
  function bottoneIndietro() {
    btn('Torna al menu', schermataIniziale, true);
  }

  /* ---------- Menu iniziale ---------- */
  function schermataIniziale() {
    pulisci();
    msg('Ciao, sono Emilia! Dimmi cosa cerchi, oppure scegli qui sotto.');
    const ta = document.createElement('textarea');
    ta.id = 'ti-input';
    ta.rows = 3;
    ta.placeholder = 'Cosa cerchi? Es: rifare il bagno a Rieti';
    body.appendChild(ta);
    btn('Cerca', () => orienta(ta.value));
    sep('— oppure —');
    btn('Come funziona', ramoComeFunziona, true);
    btn('È gratis cercare?', ramoGratis, true);
    btn('Il gestionale', ramoGestionale, true);
    btn('Computo metrico', ramoComputo, true);
    btn('In quali città siete?', ramoCitta, true);
    btn('Offerte di lavoro', ramoLavoro, true);
    btn('Subappalti', ramoSubappalti, true);
    btn('Registra la tua attività', ramoImpresa, true);
    btn('Un sito per la tua attività', ramoSito, true);
    btn('Prezzi e piani', ramoPrezzi, true);
    btn('Chi paga compare prima?', ramoPremium, true);
    btn('Accedi', ramoAccedi, true);
    btn('Non riesco a entrare', ramoAccount, true);
    btn('Contatti', ramoContatti, true);
    ta.focus();
  }

  /* ---------- Campo libero → AI (ai-orienta) ---------- */
  /* ============================================================
     16 agosto 2026 — «GLI HO CHIESTO DEL GESTIONALE E MI HA PORTATO
     SUL PANNELLO PUBBLICO».
     Il campo libero passa tutto a /.netlify/functions/ai-orienta, che
     sa restituire SOLO le quattro pagine di ricerca. Qualunque cosa
     scrivi — anche «come funziona il gestionale» — torna indietro come
     una ricerca di imprese, e finisci su una pagina che non c'entra.
     Adesso, prima di chiedere all'AI, si guarda se la domanda parla di
     roba del gestionale: in quel caso risponde qui, senza uscire.
     ATTENZIONE alle parole scelte: «preventivo» e «fattura» da sole NON
     ci sono, perche' chi deve rifare il bagno scrive «vorrei un
     preventivo» ed e' giusto che finisca sulla ricerca. Ci sono solo le
     parole che usa chi il gestionale ce l'ha gia' o lo sta cercando.
     ============================================================ */
  const PAROLE_GESTIONALE = /gestional|computo|prezzario|scadenzario|rapportin|software|programma per|app per (le |la |il )?(impres|ditt|aziend|cantier|lavori)|gestire (i |le |il )?(lavori|cantieri|pratiche|clienti)/i;

  const PAROLE_LAVORO  = /cerco lavoro|cerca lavoro|offert[ae] di lavoro|lavorare (come|da|in|per)|assunzion|mi assum|candidat|curriculum/i;
  const PAROLE_SITO    = /sito (web|internet|star)|(un|il|mio|nostro) sito (per|della|del|alla)|sito per (la mia|il mio|la nostra)|dominio|pagina web/i;
  const PAROLE_ACCOUNT = /password|account|non riesco (a|ad) (entrare|accedere)|non (mi fa|riesco a) (entrare|accedere)|login|email di conferma|mail di conferma|eliminare (il )?(mio )?profilo/i;

  /* 17 dic 2026: Emilia del sito ricorda le ultime domande e risposte
     (prima ogni domanda era da sola). Solo in memoria, finche' la pagina e' aperta. */
  var storiaSito = [];
  function ricordaSito(testo, dato) {
    var r = dato && (dato.aiuto || dato.motivo || (dato.pagina ? 'Ti ho mandato a ' + dato.pagina + (dato.citta ? ' (' + dato.citta + ')' : '') : ''));
    if (!r) return;
    storiaSito.push({ d: testo, r: String(r).slice(0, 800) });
    if (storiaSito.length > 6) storiaSito.shift();
  }

  async function orienta(testo) {
    testo = (testo || '').trim();
    if (!testo) return;
    if (/computo/i.test(testo)) { ramoComputo(); return; }
    if (PAROLE_GESTIONALE.test(testo)) { ramoGestionale(); return; }
    /* 11 dic 2026 (grande prova di Emilia): «cerco lavoro», «voglio un sito»
       e «non riesco a entrare» finivano tutti su una ricerca di imprese. */
    if (PAROLE_LAVORO.test(testo))  { ramoLavoro();  return; }
    if (PAROLE_SITO.test(testo))    { ramoSito();    return; }
    if (PAROLE_ACCOUNT.test(testo)) { ramoAccount(); return; }
    pulisci();
    msg('Un attimo, cerco per te...');
    try {
      const r = await fetch('/.netlify/functions/ai-orienta', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ testo, storia: storiaSito.slice(-6) })
      });
      const raw = await r.text();
      const dato = estraiJSON(raw);
      ricordaSito(testo, dato);
      mostraRisultato(dato);
    } catch (e) {
      fallback();
    }
  }
  function estraiJSON(raw) {
    try { return JSON.parse(raw); } catch (e) {}
    const a = raw.indexOf('{'), b = raw.lastIndexOf('}');
    if (a >= 0 && b > a) { try { return JSON.parse(raw.slice(a, b + 1)); } catch (e) {} }
    return null;
  }
  function mostraRisultato(dato) {
    pulisci();
    /* 15 dic 2026: Emilia risponde anche su COME SI USA il sito (manuale comune) */
    if (dato && typeof dato.aiuto === 'string' && dato.aiuto) {
      msg(senzaSegnalini(dato.aiuto));
      if (dato.link && dato.link.url && dato.link.url.charAt(0) === '/') link(dato.link.testo || 'Apri', dato.link.url.slice(1));
      bottoneIndietro();
      return;
    }
    if (!dato || !PAGINE_RICERCA.includes(dato.pagina)) return fallback();
    if (dato.motivo) msg(senzaSegnalini(dato.motivo));
    /* la città la controlla ai-orienta (solo le 106 nostre): qui si mette nel link */
    const dove = dato.citta ? '?citta=' + encodeURIComponent(dato.citta) : '';
    link(dato.citta ? 'Vai alla ricerca a ' + dato.citta : 'Vai alla ricerca', dato.pagina + dove);
    bottoneIndietro();
  }
  function fallback() {
    pulisci();
    msg('Scegli tu la categoria che cerchi:');
    link('Artigiani', 'cerca-artigiani.html');
    link('Imprese', 'cerca-imprese.html');
    link('Negozi', 'cerca-negozi.html');
    link('Professionisti', 'cerca-professionisti.html');
    bottoneIndietro();
  }

  /* ---------- Come funziona ---------- */
  function ramoComeFunziona() {
    pulisci();
    msg('TrovaImpresa ti aiuta a trovare artigiani, imprese, negozi e professionisti edili nella tua città.\n\nScrivi cosa ti serve o scegli una categoria, confronta i profili e contatta chi preferisci.\n\nSei un\'azienda? Registrati: ti diamo una vetrina nella tua zona e il gestionale gratis, con l\'AI compresa, per tenere in ordine lavori, preventivi e fatture.');
    bottoneIndietro();
  }

  /* ---------- È gratis cercare? ---------- */
  function ramoGratis() {
    pulisci();
    msg('Sì! Per chi cerca un\'impresa, un artigiano o un professionista, TrovaImpresa è gratuito. Scrivi cosa ti serve o scegli una categoria e contatta chi preferisci, senza costi.');
    bottoneIndietro();
  }

  /* ---------- In quali città siete? ---------- */
  function ramoCitta() {
    pulisci();
    msg('Siamo in 106 città italiane: tutti i capoluoghi di provincia. Scrivi qui sopra cosa ti serve e la tua città, e ti porto alle imprese e ai professionisti della tua zona.');
    bottoneIndietro();
  }

  /* ---------- Offerte di lavoro ---------- */
  function ramoLavoro() {
    pulisci();
    msg('Cerchi lavoro nell\'edilizia? Le imprese pubblicano qui le loro offerte: le guardi e rispondi gratis.');
    link('Vai alle offerte di lavoro', PAGINA_OFFERTE_LAVORO);
    link('Entra come candidato', PAGINA_LOGIN_CANDIDATO);
    bottoneIndietro();
  }

  /* ---------- Subappalti ---------- */
  function ramoSubappalti() {
    pulisci();
    msg('C\'è una bacheca dedicata a chi cerca e offre subappalti e cottimi nel settore edile. Se sei del mestiere, puoi consultarla o pubblicare.');
    link('Vai ai subappalti', PAGINA_SUBAPPALTO);
    bottoneIndietro();
  }

  /* ---------- Registra la tua attività ---------- */
  function ramoImpresa() {
    pulisci();
    msg('Ottimo! Scegli la categoria della tua attività per registrarti:');
    link('Sono un artigiano', PAGINE_REGISTRAZIONE.artigiano);
    link('Sono un\'impresa', PAGINE_REGISTRAZIONE.impresa);
    link('Ho un negozio', PAGINE_REGISTRAZIONE.negozio);
    link('Sono un professionista', PAGINE_REGISTRAZIONE.professionista);
    bottoneIndietro();
  }

  /* ---------- Il gestionale (base gratis) ---------- */
  function ramoGestionale() {
    pulisci();
    msg('Il gestionale è il programma con cui imprese, artigiani e studi tecnici tengono in ordine il proprio lavoro: lavori e cantieri, preventivi, fatture, clienti, fornitori, calendario, squadra, mezzi, spese e scadenze.\n\nSi apre dal browser, senza installare niente, e funziona anche dal telefono in cantiere.\n\nÈ gratis, per sempre, per chi è iscritto, e l\'AI è compresa: ogni mese 30 crediti AI e 50 messaggi di chat. Se te ne servono di più compri un pacchetto, che non scade.');
    link('Vedi i piani', PAGINA_PREZZI);
    link('Entra nel tuo account', PAGINA_LOGIN_IMPRESA);
    sep('— non sei ancora registrato? —');
    btn('Registra la tua attività', ramoImpresa, true);
    bottoneIndietro();
  }

  /* ---------- Computo metrico (studi tecnici e imprese) ---------- */
  function ramoComputo() {
    pulisci();
    msg('Il computo metrico è dentro il gestionale. Scrivi le lavorazioni con le loro misure — parti uguali, lunghezza, larghezza, altezza — e la quantità la calcola il programma: non si fa più a mano.\n\nI prezzi li prendi dal tuo prezzario (per esempio la tariffa della tua Regione) o li scrivi tu, e puoi applicare un ribasso su tutto. Dal computo finito esce il PDF, e con un clic diventa un preventivo.\n\nÈ compreso nel gestionale, gratis.');
    link('Vedi i piani', PAGINA_PREZZI);
    link('Entra nel tuo account', PAGINA_LOGIN_IMPRESA);
    bottoneIndietro();
  }

  /* ---------- Prezzi e piani ---------- */
  function ramoPrezzi() {
    pulisci();
    msg('Su TrovaImpresa il sito è gratis e uguale per tutti: scheda, foto dei lavori, recensioni, richieste dei clienti e il gestionale con l\'AI (lavori, preventivi, fatture, computo metrico, clienti, scadenze).\n\nSi pagano solo i pacchetti di crediti AI, se un mese te ne servono più di quelli gratis.');
    link('Vedi tutti i dettagli', PAGINA_PREZZI);
    bottoneIndietro();
  }

  /* ---------- Premium: compari prima? ---------- */
  function ramoPremium() {
    pulisci();
    msg('No. Nei risultati sono tutti uguali: ogni attività compare nella sua città, che paghi o no.\n\nL\'unica cosa in cima è la pubblicità, e c\'è sempre scritto «Sponsorizzato».');
    link('Vedi i prezzi', PAGINA_PREZZI);
    bottoneIndietro();
  }

  /* ---------- Un sito per la tua attività (TrovaImpresa Studio Web) ---------- */
  function ramoSito() {
    pulisci();
    msg('Ti facciamo noi il sito della tua attività: TrovaImpresa Studio Web, col tuo dominio .it, logo, locandina e QR. Pensiamo a tutto noi.\n\nLa scheda dentro TrovaImpresa resta gratis.');
    link('Vedi TrovaImpresa Studio Web', PAGINA_SITO_STAR);
    bottoneIndietro();
  }

  /* ---------- Non riesco a entrare ---------- */
  function ramoAccount() {
    pulisci();
    msg('Non riesci a entrare? Apri la pagina di accesso e premi «Hai dimenticato la password?»: ti arriva una mail per farne una nuova.\n\nSe non arriva, guarda nella posta indesiderata. Se ancora non va, scrivici e ti aiutiamo noi.');
    link('Vai all\'accesso', PAGINA_LOGIN_IMPRESA);
    link('Scrivici', PAGINA_CONTATTI);
    bottoneIndietro();
  }

  /* ---------- Accedi ---------- */
  function ramoAccedi() {
    pulisci();
    msg('Hai già un account? Scegli come accedere:');
    link('Sono un\'impresa o un professionista', PAGINA_LOGIN_IMPRESA);
    link('Cerco lavoro (candidato)', PAGINA_LOGIN_CANDIDATO);
    bottoneIndietro();
  }

  /* ---------- Contatti ---------- */
  function ramoContatti() {
    pulisci();
    msg('Hai bisogno di aiuto? Scrivici dalla pagina contatti, ti rispondiamo al più presto.');
    link('Vai ai contatti', PAGINA_CONTATTI);
    bottoneIndietro();
  }
})();

/* ✦ 16 dic 2026 — il NUCLEO di Emilia (js/emilia.js: segnalini, scritta a mano;
   carica lui js/emilia-voce.js, «Parla»). Senza ?v: resta a cache corta apposta.
   Se il nucleo non si carica, la voce si carica da sola come prima.
   L'ASPETTO resta qui (CSS sopra): deve battere i !important di index.html. */
(function(){try{
  if(!window.__assistenteTI)return;
  function voceDaSola(){try{if(window.emiliaVoce||document.querySelector('script[data-emv-file]'))return;var v=document.createElement('script');v.src='/js/emilia-voce.js';v.defer=true;v.setAttribute('data-emv-file','1');(document.head||document.documentElement).appendChild(v);}catch(_){}}
  if(window.emilia||document.querySelector('script[data-emilia-nucleo]'))return;
  var s=document.createElement('script');s.src='/js/emilia.js';s.defer=true;s.setAttribute('data-emilia-nucleo','1');
  s.onerror=voceDaSola;(document.head||document.documentElement).appendChild(s);
}catch(_){}})();
