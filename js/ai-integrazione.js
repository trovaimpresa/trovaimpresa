/* =====================================================================
   TrovaImpresa — Integrazione AI nel gestionale
   NON usa il client `sb` del gestionale (è chiuso in una closure, irraggiungibile):
   legge il token di sessione da localStorage e la chiave anon dall'HTML della pagina.
   Non crea un secondo client: niente warning GoTrueClient.

   INSTALLAZIONE
   1. Salva questo file come  /js/ai-integrazione.js
   2. In gestionale-app.html, subito prima di </body>, aggiungi:
        <script src="/js/ai-integrazione.js"></script>
   3. Fine. Il pulsante compare da solo in basso a destra.
   ===================================================================== */
(function () {
  'use strict';

  // Il gestionale tiene il client Supabase (`sb`) dentro una closure: dall'esterno
  // è irraggiungibile (`typeof sb` === 'undefined'). Quindi NON usiamo `sb`: leggiamo
  // il token di sessione direttamente da localStorage e la chiave anon dall'HTML.
  function getToken(){
    try{
      const k=Object.keys(localStorage).find(x=>x.startsWith('sb-')&&x.includes('auth-token'));
      if(!k) return null;
      const v=JSON.parse(localStorage.getItem(k));
      return v&&v.access_token?v.access_token:null;
    }catch(e){return null;}
  }

  let ANON=null;
  async function getAnon(){
    if(ANON) return ANON;
    /* 1 nov 2026 — IL 401 DI OGNI APERTURA, LA SECONDA VOLTA.
       Da quando il codice della pagina e' stato diviso in js/gest-*.js (1 ott)
       la chiave non sta piu' nell'HTML di gestionale-app.html: sta in
       js/gest-base.js (SUPA_KEY). La ricerca nella pagina non la trovava,
       get_ai_status rispondeva 401 «Invalid API key» e AI.stato restava
       vuoto. Prima si chiede a SUPA_KEY (si vede da qui: e' un const fra
       script classici), poi alla pagina come prima. */
    try{ if(typeof SUPA_KEY==="string"&&SUPA_KEY){ ANON=SUPA_KEY; return ANON; } }catch(e){}
    try{
      /* 28/09/2026 — L'ERRORE 401 DI OGNI APERTURA.
         La chiave pubblica del sito non e' piu' un «eyJ...» ma una
         «sb_publishable_...»: questa ricerca non la trovava piu', mandava
         apikey=null, get_ai_status rispondeva 401 e AI.stato restava vuoto.
         Cosi' «Genera un preventivo» diceva a TUTTI «l'AI non e' nel tuo
         piano». Si cercano tutte e due le forme, la nuova per prima. */
      const html=await (await fetch(location.href,{cache:'no-store'})).text();
      const m=html.match(/sb_publishable_[A-Za-z0-9_-]{10,}/)||html.match(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}/);
      if(m){ANON=m[0];return ANON;}
    }catch(e){}
    return null;
  }

  // Il reparto attivo (prima da `cur.nome`, anch'esso nella closure) lo leggiamo
  // dal primo h1 della pagina; se vuoto o è il titolo del gestionale, stringa vuota.
  function repartoAttivo(){
    const h=document.querySelector('h1');
    const t=h?(h.textContent||'').trim():'';
    if(!t||/gestionale/i.test(t)) return '';
    return t;
  }

  const FUNCTION_URL = 'https://nacvrsgkyfavykxjxszu.supabase.co/functions/v1/ai-generate';
  const RPC_STATUS_URL = 'https://nacvrsgkyfavykxjxszu.supabase.co/rest/v1/rpc/get_ai_status';

  const AI = {
    stato: null,
    pronto: false,
  };
  window.AI = AI;
  AI.apri = apriPannello;              // pulsante "✨ Genera con AI" nei Preventivi
  AI.apriAiuto = apriAiuto;            // voce di menu "Aiuto"
  AI.compilaCliente = compilaCliente;  // pulsante "✨ Compila con AI" nei Condomini/Clienti
  AI.compilaLavoro = compilaLavoro;    // pulsante "✨ Compila con AI" nei Lavori

  /* ------------------------------------------------------------------ */
  /* UTILITY                                                             */
  /* ------------------------------------------------------------------ */
  const euro = n => (Number(n) || 0).toLocaleString('it-IT', {
    style: 'currency', currency: 'EUR'
  });

  // Markdown minimale per le risposte dell'assistente: PRIMA escape dell'HTML
  // (mai innerHTML su testo grezzo), POI **grassetto** e *corsivo*.
  const mdInline = txt => String(txt)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');

  const avviso = msg => {
    if (typeof window.gestToast === 'function') { window.gestToast(msg); return; }
    // fuori dal gestionale: mini-toast a schermo (non solo console)
    let t = document.getElementById('ai-toast');
    if (!t) { t = document.createElement('div'); t.id = 'ai-toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(avviso._t);
    avviso._t = setTimeout(() => t.classList.remove('on'), 3000);
  };

  /* ------------------------------------------------------------------ */
  /* STATO CREDITI                                                       */
  /* ------------------------------------------------------------------ */
  async function caricaStato() {
    const token = getToken();
    if (!token) return null;
    try {
      const anon = await getAnon();
      const res = await fetch(RPC_STATUS_URL, {
        method: 'POST',
        headers: {
          'apikey': anon,
          'Authorization': 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });
      if (!res.ok) { console.warn('[AI] get_ai_status', res.status); return null; }
      AI.stato = await res.json();
      return AI.stato;
    } catch (e) {
      console.warn('[AI] stato non disponibile', e);
      return null;
    }
  }

  /* ------------------------------------------------------------------ */
  /* CHIAMATA ALLA EDGE FUNCTION                                         */
  /* ------------------------------------------------------------------ */
  async function genera(feature, input) {
    const token = getToken();
    if (!token) { avviso('Sessione scaduta, rifai il login'); return null; }

    const res = await fetch(FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + token,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ feature, input }),
    });

    const body = await res.json();

    if (res.status === 402) {
      await caricaStato();
      // L'assistente "Come si fa" è gratuito: niente modale piani, l'errore
      // va mostrato nel pannello stesso (lo gestisce chi ha chiamato genera).
      if (feature === 'assistente') {
        throw new Error(body.reason === 'no_help_credits'
          ? 'Hai esaurito le domande gratuite di questo mese. Riprova il mese prossimo.'
          : (body.error || 'Servizio non disponibile al momento'));
      }
      mostraUpgrade(body.reason);
      return null;
    }
    if (!res.ok) throw new Error(body.error || 'Errore AI');

    if (AI.stato) {
      if (feature === 'assistente') {
        // Per l'assistente il "remaining" del server è il numero di DOMANDE GRATUITE
        // rimaste: va su help_left. NON toccare AI.stato.remaining (crediti preventivi).
        if (typeof body.help_left !== 'undefined') AI.stato.help_left = body.help_left;
        else if (typeof body.remaining !== 'undefined') AI.stato.help_left = body.remaining;
      } else {
        if (typeof body.remaining !== 'undefined') AI.stato.remaining = body.remaining;
        if (typeof body.help_left !== 'undefined') AI.stato.help_left = body.help_left;
      }
    }
    return body.result;
  }

  /* ------------------------------------------------------------------ */
  /* AI.dati — 16 agosto 2026                                            */
  /*                                                                     */
  /* La porta nuova, quella che usa il gestionale per riempire le caselle */
  /* DENTRO il modulo. Qui non si disegna niente: si chiede all'AI e si   */
  /* restituiscono i dati. Le finestre le fa chi chiama.                  */
  /*                                                                     */
  /* Restituisce l'oggetto con i dati, oppure null quando i crediti sono  */
  /* finiti (in quel caso l'avviso l'ha gia' mostrato `genera`).          */
  /* Lancia un errore, con parole comprensibili, in tutti gli altri casi. */
  /* ------------------------------------------------------------------ */
  AI.dati = async function (feature, testo) {
    const risultato = await genera(feature, testo);
    if (risultato === null) return null;
    try {
      return JSON.parse(risultato);
    } catch (e) {
      throw new Error('Non ho capito, prova a riscriverlo con parole tue');
    }
  };

  /* ------------------------------------------------------------------ */
  /* AI.cantiere — 26 settembre 2026                                     */
  /*                                                                     */
  /* La porta verso la funzione «ai-cantiere» (le idee prese dai         */
  /* gestionali stranieri): la foto della fattura del fornitore, il      */
  /* resoconto al cliente, «scrivilo meglio». Stesso biglietto (il token */
  /* dell'iscritto), stessi crediti, stessa finestra quando finiscono.   */
  /*                                                                     */
  /* file = {tipo:'image/jpeg'|'application/pdf', dati:<base64>} o null.  */
  /* Restituisce il testo (o l'oggetto, se json=true); null se i crediti */
  /* sono finiti (l'avviso l'ha gia' mostrato mostraUpgrade).            */
  /* ------------------------------------------------------------------ */
  const CANTIERE_URL = 'https://nacvrsgkyfavykxjxszu.supabase.co/functions/v1/ai-cantiere';
  /* 10 nov 2026: «funzione» = un'altra funzione fatta allo stesso modo
     (es. 'ai-fattura'). Senza, resta ai-cantiere come prima. */
  AI.cantiere = async function (feature, testo, file, json, funzione) {
    const token = getToken();
    if (!token) throw new Error('Sessione scaduta: rientra nel gestionale e riprova.');
    let res;
    try {
      res = await fetch(funzione ? CANTIERE_URL.replace(/ai-cantiere$/, funzione) : CANTIERE_URL, {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ feature: feature, input: testo, file: file || null }),
      });
    } catch (e) {
      throw new Error('Non riesco a raggiungere l\'assistente: controlla la connessione e riprova.');
    }
    const body = await res.json().catch(function () { return {}; });
    if (res.status === 402) { await caricaStato(); mostraUpgrade(body.reason); return null; }
    if (!res.ok) throw new Error(body.error || 'L\'assistente non ha risposto. Riprova fra un attimo.');
    if (AI.stato && typeof body.remaining !== 'undefined') AI.stato.remaining = body.remaining;
    if (!json) return String(body.result || '');
    try { return JSON.parse(body.result); }
    catch (e) { throw new Error('Non ho capito la risposta. Riprova.'); }
  };

  /* ------------------------------------------------------------------ */
  /* AI.didascalia — 20 novembre 2026 (Giornate)                         */
  /* Il lavoro svolto in una giornata, per il cliente, guardando le foto */
  /* prima e dopo e le note. Funzione «ai-didascalia», 1 credito.         */
  /* foto = [{tipo:'image/jpeg', dati:<base64>, quando:'prima'|'dopo'}].  */
  /* Restituisce il testo; null se i crediti sono finiti.                 */
  /* ------------------------------------------------------------------ */
  AI.didascalia = async function (testo, foto) {
    const token = getToken();
    if (!token) throw new Error('Sessione scaduta: rientra nel gestionale e riprova.');
    let res;
    try {
      res = await fetch(CANTIERE_URL.replace(/ai-cantiere$/, 'ai-didascalia'), {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: testo || '', foto: foto || [] }),
      });
    } catch (e) {
      throw new Error('Non riesco a raggiungere l\'assistente: controlla la connessione e riprova.');
    }
    const body = await res.json().catch(function () { return {}; });
    if (res.status === 402) { await caricaStato(); mostraUpgrade(body.reason); return null; }
    if (!res.ok) throw new Error(body.error || 'L\'assistente non ha risposto. Riprova fra un attimo.');
    if (AI.stato && typeof body.remaining !== 'undefined') AI.stato.remaining = body.remaining;
    return String(body.result || '').trim();
  };

  /* ------------------------------------------------------------------ */
  /* AI.capitolato — 16 ottobre 2026                                     */
  /*                                                                     */
  /* La porta verso la funzione «ai-capitolato» (il capitolato scritto a */
  /* parole). Funzione a parte, come ai-cantiere: non tocca ai-generate. */
  /* Stesso biglietto, stessi crediti (1), stessa finestra quando        */
  /* finiscono. Restituisce l'oggetto con le voci; null se i crediti     */
  /* sono finiti (l'avviso l'ha gia' mostrato mostraUpgrade).            */
  /* ------------------------------------------------------------------ */
  /* ------------------------------------------------------------------ */
  /* AI.pratica — 7 novembre 2026 (studio tecnico)                       */
  /* La pratica scritta a parole, o la foto di un documento (ricevuta,   */
  /* visura, lettera del Comune) → le caselle del modulo. 1 credito.     */
  /* file = {tipo, dati:<base64>} o null. Restituisce l'oggetto pulito;  */
  /* null se i crediti sono finiti (l'avviso l'ha gia' dato).            */
  /* ------------------------------------------------------------------ */
  AI.pratica = async function (testo, file) {
    const token = getToken();
    if (!token) throw new Error('Sessione scaduta: rientra nel gestionale e riprova.');
    let res;
    try {
      res = await fetch('/.netlify/functions/ai-pratica', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ testo: testo || '', file: file || null }),
      });
    } catch (e) {
      throw new Error('Non riesco a raggiungere l\'assistente: controlla la connessione e riprova.');
    }
    const body = await res.json().catch(function () { return {}; });
    if (res.status === 402) { await caricaStato(); mostraUpgrade(body.reason); return null; }
    if (!res.ok) throw new Error(body.error || 'L\'assistente non ha risposto. Riprova fra un attimo.');
    if (AI.stato && typeof body.remaining !== 'undefined') AI.stato.remaining = body.remaining;
    return body.dati || {};
  };

  /* 17 nov 2026 — l'AI del cliente (netlify/functions/ai-cliente.mjs): tutte
     le caselle del modulo, non piu' quattro. Stessa forma di AI.pratica. */
  AI.cliente = async function (testo) {
    const token = getToken();
    if (!token) throw new Error('Sessione scaduta: rientra nel gestionale e riprova.');
    let res;
    try {
      res = await fetch('/.netlify/functions/ai-cliente', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ testo: testo || '' }),
      });
    } catch (e) {
      throw new Error('Non riesco a raggiungere l\'assistente: controlla la connessione e riprova.');
    }
    const body = await res.json().catch(function () { return {}; });
    if (res.status === 402) { await caricaStato(); mostraUpgrade(body.reason); return null; }
    if (!res.ok) throw new Error(body.error || 'L\'assistente non ha risposto. Riprova fra un attimo.');
    if (AI.stato && typeof body.remaining !== 'undefined') AI.stato.remaining = body.remaining;
    return body.dati || {};
  };

  const CAPITOLATO_URL = 'https://nacvrsgkyfavykxjxszu.supabase.co/functions/v1/ai-capitolato';
  AI.capitolato = async function (testo, modo) {
    const token = getToken();
    if (!token) throw new Error('Sessione scaduta: rientra nel gestionale e riprova.');
    let res;
    try {
      res = await fetch(CAPITOLATO_URL, {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify(modo ? { input: testo, modo: modo } : { input: testo }),
      });
    } catch (e) {
      throw new Error('Non riesco a raggiungere l\'assistente: controlla la connessione e riprova.');
    }
    const body = await res.json().catch(function () { return {}; });
    if (res.status === 402) { await caricaStato(); mostraUpgrade(body.reason); return null; }
    if (!res.ok) throw new Error(body.error || 'L\'assistente non ha risposto. Riprova fra un attimo.');
    if (AI.stato && typeof body.remaining !== 'undefined') AI.stato.remaining = body.remaining;
    try { return JSON.parse(body.result); }
    catch (e) { throw new Error('Non ho capito la risposta. Riprova.'); }
  };

  /* ------------------------------------------------------------------ */
  /* PANNELLO GENERAZIONE                                                */
  /* ------------------------------------------------------------------ */
  function apriPannello() {
    if (!AI.stato || !AI.stato.has_ai) { mostraUpgrade('plan_without_ai'); return; }
    if (AI.stato.remaining <= 0)       { mostraUpgrade('no_credits');      return; }

    chiudiTutto();

    const reparto = repartoAttivo();
    const ruolo   = 'artigiano';

    const ov = document.createElement('div');
    ov.className = 'ai-ov';
    ov.innerHTML = `
      <div class="ai-box">
        <button class="ai-x" aria-label="Chiudi">&times;</button>
        <div class="ai-occhio">Assistente AI${reparto ? ' · ' + reparto : ''}</div>
        <h3 class="ai-tit">Genera un preventivo</h3>
        <p class="ai-sub">Descrivi il lavoro come lo racconteresti al cliente. Più dettagli dai, più preciso sarà il preventivo.</p>

        <textarea id="ai-in" rows="5" placeholder="Es. Rifacimento bagno 6 mq: demolizione rivestimenti, nuovo impianto idraulico, posa piastrelle pavimento e pareti, sanitari sospesi, box doccia 90x70. Zona Milano."></textarea>

        <div class="ai-fila">
          <span class="ai-crediti">Crediti: <b>${AI.stato.remaining}</b></span>
          <button id="ai-go" class="ai-cta emilia-btn">Genera preventivo</button>
        </div>

        <div id="ai-out"></div>
      </div>`;
    document.body.appendChild(ov);
    /* ⛔ 22 agosto 2026 — LE FINESTRE DELL'AI STANNO FUORI DAL GESTIONALE.
       Si attaccano a document.body, cioe' fuori da #appview e #sheet: il
       traduttore delle parole (studi tecnici: «lavoro» -> «pratica») non le
       ha mai viste, e l'AI parlava da impresa edile a un geometra.
       Visto da Alessio in una foto. Le parole restano in un posto solo
       (_FRASI, nel gestionale): qui si chiede solo di passarci sopra. */
    if(window.gestTraduci)window.gestTraduci(ov);

    ov.querySelector('.ai-x').onclick = chiudiTutto;
    ov.onclick = e => { if (e.target === ov) chiudiTutto(); };
    document.getElementById('ai-in').focus();

    document.getElementById('ai-go').onclick = async () => {
      const inp = document.getElementById('ai-in');
      const btn = document.getElementById('ai-go');
      const out = document.getElementById('ai-out');
      const testo = inp.value.trim();

      if (testo.length < 15) { avviso('Descrivi il lavoro un po\' più nel dettaglio'); return; }

      btn.disabled = true;
      btn.textContent = 'Genero...';
      out.innerHTML = '<div class="ai-load">L\'AI sta preparando il preventivo, 10-15 secondi...</div>';

      try {
        // Contesto: reparto + ruolo aiutano il modello a usare le voci giuste
        const contesto = `[Settore: ${reparto || ruolo}]\n${testo}`;
        const risultato = await genera('preventivo', contesto);
        if (!risultato) { out.innerHTML = ''; return; }
        mostraPreventivo(JSON.parse(risultato));
      } catch (e) {
        out.innerHTML = `<div class="ai-err">${e.message}</div>`;
      } finally {
        btn.disabled = false;
        btn.textContent = 'Genera preventivo';
        const c = document.querySelector('.ai-crediti b');
        if (c && AI.stato) c.textContent = AI.stato.remaining;
      }
    };
  }

  /* ------------------------------------------------------------------ */
  /* ASSISTENTE "COME SI FA" (gratuito)                                  */
  /* ------------------------------------------------------------------ */
  function apriAiuto() {
    chiudiTutto();

    const sezione = (document.querySelector('section.active') || {}).id || 'nessuna';
    const domande = [
      'Come aggiungo un cliente?',
      'Come creo il mio primo lavoro?',
      'Come mando un preventivo al cliente?',
      'Come segno una fattura come pagata?'
    ];
    const helpLeft = (AI.stato && typeof AI.stato.help_left !== 'undefined') ? AI.stato.help_left : '—';

    const ov = document.createElement('div');
    ov.className = 'ai-ov';
    ov.innerHTML = `
      <div class="ai-box">
        <button class="ai-x" aria-label="Chiudi">&times;</button>
        <div class="ai-occhio">Assistente · Come si fa</div>
        <h3 class="ai-tit">Come posso aiutarti?</h3>
        <p class="ai-sub">Chiedi in parole tue, come lo diresti a un collega.</p>

        <div class="ai-help-chips">
          ${domande.map(d => `<button type="button" class="ai-help-chip">${d}</button>`).join('')}
        </div>

        <textarea id="ai-help-in" rows="3" placeholder="Es. Come faccio a..."></textarea>

        <div class="ai-fila">
          <span></span>
          <button id="ai-help-go" class="ai-cta emilia-btn">Chiedi</button>
        </div>

        <div id="ai-help-out"></div>
        <p class="ai-help-foot" id="ai-help-foot">Domande gratuite rimaste questo mese: ${helpLeft}</p>
      </div>`;
    document.body.appendChild(ov);
    if(window.gestTraduci)window.gestTraduci(ov);   /* vedi la nota sopra apriPannello */

    ov.querySelector('.ai-x').onclick = chiudiTutto;
    ov.onclick = e => { if (e.target === ov) chiudiTutto(); };

    const inp = ov.querySelector('#ai-help-in');
    inp.focus();

    // I 4 suggerimenti riempiono la casella
    ov.querySelectorAll('.ai-help-chip').forEach(c => {
      c.onclick = () => { inp.value = c.textContent; inp.focus(); };
    });

    ov.querySelector('#ai-help-go').onclick = async () => {
      const btn = ov.querySelector('#ai-help-go');
      const out = ov.querySelector('#ai-help-out');
      const domanda = inp.value.trim();
      if (domanda.length < 4) { avviso('Scrivi la domanda'); return; }

      btn.disabled = true;
      btn.textContent = 'Chiedo...';
      out.innerHTML = '<div class="ai-load">Sto cercando la risposta...</div>';

      try {
        const contesto = `[Sezione aperta: ${sezione}]\n` + domanda;
        const risposta = await genera('assistente', contesto);
        if (risposta === null) { out.innerHTML = ''; return; }   // es. non loggato: avviso già mostrato
        out.innerHTML = `
          <div class="ai-help-res">
            <div class="ai-help-txt"></div>
            <button id="ai-help-nuovo" class="ai-ghost">Fai un'altra domanda</button>
          </div>`;
        // markdown -> HTML (escape già fatto dentro mdInline); a capo rispettati via pre-wrap CSS
        out.querySelector('.ai-help-txt').innerHTML = mdInline(risposta);
        out.querySelector('#ai-help-nuovo').onclick = () => { out.innerHTML = ''; inp.value = ''; inp.focus(); };
        // aggiorna il footer con le domande gratuite rimaste (help_left)
        const foot = ov.querySelector('#ai-help-foot');
        if (foot && AI.stato && typeof AI.stato.help_left !== 'undefined') {
          foot.textContent = 'Domande gratuite rimaste questo mese: ' + AI.stato.help_left;
        }
      } catch (e) {
        // include il 402 "no_help_credits": messaggio qui dentro, NON la modale piani
        out.innerHTML = '<div class="ai-err"></div>';
        out.querySelector('.ai-err').textContent = (e && e.message) || String(e);
      } finally {
        btn.disabled = false;
        btn.textContent = 'Chiedi';
      }
    };
  }

  /* ------------------------------------------------------------------ */
  /* RENDER PREVENTIVO                                                   */
  /* ------------------------------------------------------------------ */
  function mostraPreventivo(p) {
    const out = document.getElementById('ai-out');
    if (!out) return;

    const voci = Array.isArray(p.voci) ? p.voci : [];
    let totale = 0;

    let capPrima = '';
    const righe = voci.map(v => {
      /* 16 nov 2026 — i capitoli: una riga di titolo quando cambia */
      const cap = String(v.capitolo || '').trim();
      const testa = (cap && cap !== capPrima) ? `<tr><td colspan="5"><strong>${cap}</strong></td></tr>` : '';
      capPrima = cap;
      const q  = Number(v.quantita) || 0;
      const pu = Number(v.prezzo_unitario) || 0;
      const st = q * pu;
      totale += st;
      return testa + `<tr>
        <td>${v.descrizione || ''}</td>
        <td class="n">${q}</td>
        <td class="n">${v.unita || ''}</td>
        <td class="n">${euro(pu)}</td>
        <td class="n b">${euro(st)}</td>
      </tr>`;
    }).join('');

    out.innerHTML = `
      <div class="ai-res">
        <h4>${p.titolo || 'Preventivo'}</h4>
        <div class="ai-tw">
          <table class="ai-tab">
            <thead><tr><th>Descrizione</th><th>Q.tà</th><th>U.M.</th><th>Prezzo</th><th>Totale</th></tr></thead>
            <tbody>${righe}</tbody>
            <tfoot><tr><td colspan="4">Totale imponibile</td><td class="n b">${euro(totale)}</td></tr></tfoot>
          </table>
        </div>
        ${p.note ? `<p class="ai-note">${p.note}</p>` : ''}
        <div class="ai-azioni">
          <button id="ai-salva" class="ai-cta">Salva nel gestionale</button>
          <button id="ai-copia" class="ai-ghost">Copia testo</button>
          <button id="ai-nuovo" class="ai-ghost">Genera un altro</button>
        </div>
        <p class="ai-disc">Prezzi indicativi generati dall'AI. Verificali sempre prima di inviarli al cliente.</p>
      </div>`;

    document.getElementById('ai-salva').onclick = async () => {
      const btn = document.getElementById('ai-salva');
      if (typeof window.gestSalvaPreventivoAI !== 'function') { avviso('Salvataggio disponibile solo nel gestionale'); return; }
      btn.disabled = true;
      const orig = btn.textContent;
      btn.textContent = 'Salvo...';
      try {
        const r = await window.gestSalvaPreventivoAI(p.titolo || 'Preventivo', voci, p.note || null);
        if (r && r.ok) { chiudiTutto(); avviso('Preventivo salvato ✓'); }
        else { avviso('Errore: ' + ((r && r.error) || 'salvataggio non riuscito')); btn.disabled = false; btn.textContent = orig; }
      } catch (e) {
        avviso('Errore: ' + (e.message || e)); btn.disabled = false; btn.textContent = orig;
      }
    };

    document.getElementById('ai-copia').onclick = () => {
      const btn = document.getElementById('ai-copia');
      const txt = [
        p.titolo || 'Preventivo', '',
        ...voci.map(v => `${v.descrizione} — ${v.quantita} ${v.unita || ''} x ${euro(v.prezzo_unitario)} = ${euro((Number(v.quantita)||0) * (Number(v.prezzo_unitario)||0))}`),
        '', `TOTALE IMPONIBILE: ${euro(totale)}`,
        p.note ? '\n' + p.note : ''
      ].join('\n');
      navigator.clipboard.writeText(txt)
        .then(() => { const orig = btn.textContent; btn.textContent = 'Copiato ✓'; setTimeout(() => { btn.textContent = orig; }, 2000); })
        .catch(() => avviso('Copia non riuscita'));
    };

    document.getElementById('ai-nuovo').onclick = () => {
      out.innerHTML = '';
      const i = document.getElementById('ai-in');
      if (i) { i.value = ''; i.focus(); }
    };
  }

  /* ------------------------------------------------------------------ */
  /* MODALE UPGRADE                                                      */
  /* ------------------------------------------------------------------ */
  function mostraUpgrade(motivo) {
    chiudiTutto();

    const rinnovo = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1)
      .toLocaleDateString('it-IT', { day: 'numeric', month: 'long' });

    /* ===== 16 agosto 2026 — PREZZI VERI E PORTE CHE ESISTONO =====
       Qui c'erano due piani che non esistono piu' da nessuna parte:
       «AI 299€/anno» e «AI Pro 599€/anno» (nomi vecchi, mai in vendita). Non sono mai stati in vendita:
       l'AI sta dentro il Gestionale (40 crediti al mese; 100 col Gestionale AI) e i crediti in piu'
       si comprano a pacchetti da /ricarica-crediti.html.

       ⚠️ E soprattutto: due casi su tre mandavano su /abbonamento.html,
       che NON ESISTE. Stesso identico difetto del pulsante «Ricarica
       crediti» di ieri: una finestra data per finita senza provare
       l'ultimo clic. Adesso si va su /prezzi.html, che c'e'.

       I prezzi qui dentro devono restare uguali a quelli di prezzi.html e
       di ricarica-crediti.html: se cambiano li', cambiano anche qui.

       ⛔ 13 settembre 2026 — ERANO RIMASTI I PREZZI VECCHI. Qui dentro
          c'era ancora «49€/anno» e «5€/mese»: i prezzi di prima del
          29 agosto, archiviati su Stripe. Un cliente apriva «Compila
          con AI» e leggeva un prezzo che alla cassa non esiste piu'.
          Adesso 249€/anno e 29€/mese, come prezzi.html e i pannelli.
          LEZIONE: i prezzi stanno in piu' di un posto, e questo file
          non era nell'elenco degli 8 che furono cambiati il 29 ago. */
    const c = motivo === 'no_credits' ? {
      occhio: 'Crediti esauriti',
      tit:    'Hai finito i crediti di questo mese',
      sub:    `Si rinnovano il ${rinnovo}. Se ti servono subito, ricarica: i crediti acquistati non scadono mai.`,
      cta:    'Ricarica crediti',
      href:   '/ricarica-crediti.html',
      piani:  [
        { n: '150 crediti',   p: '19€', d: 'non scadono mai' },
        { n: '400 crediti',   p: '45€', d: 'non scadono mai', top: true },
        { n: '1.000 crediti', p: '99€', d: 'non scadono mai' },
      ],
    } : {
      /* ⛔ 1 NOVEMBRE 2026 — NIENTE PIU' PIANI DA VENDERE.
         Il gestionale con l'AI e' gratis per ogni iscritto (30 crediti al
         mese). Qui si arriva solo se il conto non e' di un'impresa iscritta
         o se e' scaduto un vecchio abbonamento: si manda ai pacchetti. */
      occhio: 'Assistente AI',
      tit:    'L\'AI è gratis per le imprese iscritte',
      sub:    'Ogni mese hai 30 crediti AI e 50 messaggi di chat, gratis. Se ti servono di più, compri un pacchetto: i crediti comprati non scadono mai.',
      cta:    'Vedi i pacchetti',
      href:   '/ricarica-crediti.html',
      piani:  [
        { n: '150 crediti',   p: '19€', d: 'non scadono mai' },
        { n: '400 crediti',   p: '45€', d: 'non scadono mai', top: true },
        { n: '1.000 crediti', p: '99€', d: 'non scadono mai' },
      ],
    };

    const ov = document.createElement('div');
    ov.className = 'ai-ov';
    ov.innerHTML = `
      <div class="ai-box ai-box--sm">
        <button class="ai-x" aria-label="Chiudi">&times;</button>
        <div class="ai-occhio">${c.occhio}</div>
        <h3 class="ai-tit">${c.tit}</h3>
        <p class="ai-sub">${c.sub}</p>
        ${c.piani.length ? `<div class="ai-piani">${c.piani.map(x => `
          <div class="ai-piano ${x.top ? 'top' : ''}">
            ${x.top ? '<span class="ai-tag">Consigliato</span>' : ''}
            <div class="ai-pn">${x.n}</div>
            <div class="ai-pp">${x.p}${x.u ? `<small>${x.u}</small>` : ''}</div>
            <div class="ai-pd">${x.d}</div>
          </div>`).join('')}</div>` : ''}
        <a class="ai-cta ai-cta--full" href="${c.href}">${c.cta}</a>
        <button class="ai-ghost ai-dopo">Più tardi</button>
      </div>`;
    document.body.appendChild(ov);
    if(window.gestTraduci)window.gestTraduci(ov);   /* vedi la nota sopra apriPannello */

    ov.querySelector('.ai-x').onclick    = chiudiTutto;
    ov.querySelector('.ai-dopo').onclick = chiudiTutto;
    ov.onclick = e => { if (e.target === ov) chiudiTutto(); };
  }

  function chiudiTutto() {
    document.querySelectorAll('.ai-ov').forEach(x => x.remove());
  }

  document.addEventListener('keydown', e => { if (e.key === 'Escape') chiudiTutto(); });

  /* ------------------------------------------------------------------ */
  /* COMPILA CON AI — l'AI riempie il form, NON scrive mai nel DB        */
  /* ------------------------------------------------------------------ */
  // confronto tollerante: minuscole, senza accenti, senza spazi ai bordi
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

  // I <select> j-cliente / j-operaio sono popolati in modo asincrono da
  // fillClienti()/fillOperai(): riprovo ogni 200ms per max 3s finché trovo
  // l'opzione col testo corrispondente; se non arriva, lascio il select com'è.
  function impostaSelectQuando(sel, nome, timeoutMs) {
    if (!sel || !nome) return;
    const target = norm(nome);
    const scadenza = Date.now() + (timeoutMs || 3000);
    const prova = () => {
      if (!document.body.contains(sel)) return;   // form chiuso nel frattempo
      const opt = Array.from(sel.options).find(o => norm(o.textContent) === target);
      if (opt) { sel.value = opt.value; return; }
      if (Date.now() < scadenza) setTimeout(prova, 200);
      // scaduto: nessun errore, select invariato
    };
    prova();
  }

  // Pannello generico "descrivi a parole → compilo il form"
  function pannelloCompila(titolo, placeholder, onCompila) {
    chiudiTutto();
    const ov = document.createElement('div');
    ov.className = 'ai-ov';
    ov.innerHTML = `
      <div class="ai-box">
        <button class="ai-x" aria-label="Chiudi">&times;</button>
        <div class="ai-occhio">Assistente · Compila con AI</div>
        <h3 class="ai-tit">${titolo}</h3>
        <p class="ai-sub">Scrivi come parleresti al telefono, ci penso io a mettere le cose al posto giusto.</p>
        <textarea id="ai-comp-in" rows="4" placeholder="${placeholder}"></textarea>
        <div class="ai-fila"><span></span><button id="ai-comp-go" class="ai-cta emilia-btn">Compila il modulo</button></div>
        <div id="ai-comp-out"></div>
      </div>`;
    document.body.appendChild(ov);
    if(window.gestTraduci)window.gestTraduci(ov);   /* vedi la nota sopra apriPannello */

    ov.querySelector('.ai-x').onclick = chiudiTutto;
    ov.onclick = e => { if (e.target === ov) chiudiTutto(); };
    const inp = ov.querySelector('#ai-comp-in');
    inp.focus();

    ov.querySelector('#ai-comp-go').onclick = async () => {
      const btn = ov.querySelector('#ai-comp-go');
      const out = ov.querySelector('#ai-comp-out');
      const testo = inp.value.trim();
      if (testo.length < 8) { avviso('Scrivi qualche dettaglio in più'); return; }

      btn.disabled = true;
      btn.textContent = 'Compilo...';
      out.innerHTML = '<div class="ai-load">Sto leggendo e compilo il modulo...</div>';

      try {
        const ok = await onCompila(testo);
        if (!ok) { out.innerHTML = ''; btn.disabled = false; btn.textContent = 'Compila il modulo'; }
        // se ok === true il pannello è già stato chiuso da onCompila
      } catch (e) {
        // include il JSON.parse fallito: messaggio nel pannello, nessun form aperto
        out.innerHTML = '<div class="ai-err"></div>';
        out.querySelector('.ai-err').textContent = (e && e.message) || String(e);
        btn.disabled = false;
        btn.textContent = 'Compila il modulo';
      }
    };
  }

  /* Numero scritto all'italiana -> numero che <input type="number"> accetta.
     Serve perché l'AI risponde come parla l'utente: "1000 euro", "€ 1.000",
     "1.200,50". Un input numerico rifiuta in SILENZIO tutto cio' che non è un
     numero puro (el.value resta ''), ed è così che l'importo spariva prima di
     arrivare al Salva. Peggio ancora "1.000": l'input lo accetta e lo legge
     come 1 euro, quindi i punti delle migliaia vanno tolti a mano. */
  function numeroIt(val) {
    if (val == null) return '';
    if (typeof val === 'number') return isFinite(val) ? String(val) : '';
    let s = String(val).trim().replace(/[^\d.,-]/g, '');   // via €, spazi, "euro", ecc.
    if (!s) return '';
    const vir = s.lastIndexOf(','), pun = s.lastIndexOf('.');
    if (vir > -1 && pun > -1) {
      // ci sono entrambi: l'ultimo è il separatore decimale, l'altro le migliaia
      s = vir > pun ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    } else if (vir > -1) {
      s = s.replace(',', '.');                             // virgola = decimali
    } else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) {
      s = s.replace(/\./g, '');                            // 1.000 = mille, non 1
    }
    const n = Number(s);
    return isFinite(n) ? String(n) : '';
  }

  // Riempie un input solo se il valore non è vuoto; ritorna l'elemento se compilato
  function riempiCampo(id, val, primoRef) {
    const el = document.getElementById(id);
    if (!el) return null;
    // i campi numerici passano dal normalizzatore, gli altri restano come sono
    const v = el.type === 'number' ? numeroIt(val) : (val == null ? '' : String(val).trim());
    if (v === '') return null;
    el.value = v;
    if (window.emiliaSegna) window.emiliaSegna(el);
    if (primoRef && !primoRef.el) primoRef.el = el;
    return el;
  }

  /* ⚠️ 16 agosto 2026 — QUESTI DUE PULSANTI NON APRONO PIU' UNA FINESTRELLA.
     Aprono il modulo vero con la riga dell'AI gia' pronta: cosi' le due
     strade (il pulsante in cima alla sezione e la riga dentro il modulo)
     finiscono nello stesso posto, e chi scrive vede riempirsi le caselle
     invece di ricevere un modulo pieno di roba che non ha scritto lui.

     La vecchia finestrella resta qui sotto solo come rete di sicurezza:
     serve se il browser ha in memoria una versione vecchia di
     gestionale-app.html e il ponte `gestApriModuloAI` non c'e' ancora.
     In quel caso l'AI continua a funzionare come prima invece di non
     fare niente. */
  /* ⛔ 29 agosto 2026 (sera) — LA STESSA COSA PER IL CLIENTE.
     Vale parola per parola quello che sta scritto sopra `riempiLavoro`:
     le quattro righe stavano chiuse dentro `compilaCliente`, e adesso le
     usano tutte e due le strade — il pulsante «Compila con AI» dei
     Clienti e la chat. Una macchina sola. */
  /* ⛔ 17 nov 2026 (collaudo Chat) — «premi Salva», ma «Salva» non c'e'.
     In un modulo NUOVO il pulsante si chiama «Crea», «Crea lavoro»,
     «Aggiungi»… Qui si LEGGE il nome dal pulsante vero (classe b-save)
     dell'ultima finestra aperta: cosi' l'avviso dice quello che si vede. */
  function nomeSalva() {
    try {
      const tutti = Array.prototype.slice.call(document.querySelectorAll('.b-save'))
        .filter(function (b) { return b.offsetParent !== null; });
      const b = tutti[tutti.length - 1];
      const t = b ? String(b.textContent || '').replace(/\s+/g, ' ').trim() : '';
      return t ? '«' + t + '»' : 'Salva';
    } catch (e) { return 'Salva'; }
  }
  /* una TENDINA si riempie solo con una voce che c'e' davvero (stesse
     lettere, maiuscole a parte). Se non c'e' e `ripiego` esiste, quello. */
  function riempiTendina(id, val, ripiego) {
    const el = document.getElementById(id);
    if (!el || !el.options) return null;
    const norma = function (x) { return String(x == null ? '' : x).trim().toLowerCase(); };
    const cerca = function (v) {
      if (!norma(v)) return null;
      for (let i = 0; i < el.options.length; i++) if (norma(el.options[i].value) === norma(v)) return el.options[i].value;
      return null;
    };
    const giusto = cerca(val) || cerca(ripiego);
    if (giusto === null) return null;
    el.value = giusto;
    if (window.emiliaSegna) window.emiliaSegna(el);
    return el;
  }

  function riempiCliente(d, modifica) {
    if (!d) return false;
    const primo = { el: null };
    riempiCampo('c-nome', d.nome, primo);
    riempiCampo('c-ind', d.indirizzo, primo);
    riempiCampo('c-ref', d.referente, primo);
    riempiCampo('c-tel', d.telefono, primo);
    /* 17 nov 2026 — le caselle in piu' (stesse chiavi di gest-ai-moduli.js) */
    riempiCampo('c-email', d.email, primo);
    riempiCampo('c-cap', d.cap, primo);
    riempiCampo('c-citta', d.citta, primo);
    riempiCampo('c-prov', d.prov, primo);
    riempiCampo('c-piva', d.piva, primo);
    riempiCampo('c-cf', d.cod_fiscale, primo);
    riempiCampo('c-sdi', d.sdi_codice, primo);
    riempiCampo('c-pec', d.pec, primo);
    riempiCampo('c-note', d.note, primo);
    /* il tipo sono i tre pulsanti Privato / Azienda / Condominio */
    try {
      const t = String(d.tipo || '').toLowerCase();
      const b = document.querySelector('#c-tipo-box .tipo-btn[data-t="' + t + '"]');
      if (b && !b.classList.contains('on') && typeof window.setTipoCliente === 'function') window.setTipoCliente(b);
      if (d.piva || d.cod_fiscale || d.sdi_codice || d.pec) {
        const ap = document.getElementById('c-fisc-apri');
        if (ap && ap.style.display !== 'none') ap.click();
      }
    } catch (e) {}

    avvisoFine(modifica);
    if (primo.el) primo.el.focus();
    return true;
  }
  AI.riempiCliente = riempiCliente;

  /* ⛔ 16 dic 2026 — EMILIA FA LE COSE (pezzo 3): APRIRE UNA COSA CHE C'E' GIA'.
     Stessa strada di «Modifica» sul lavoro (vedi compilaLavoroDaChat): si preme
     il pulsante «Modifica» di sempre con un pulsante nascosto, il modulo si apre
     coi dati veri dal database, e qui si cambiano SOLO le caselle dette (lilla,
     js/emilia-caselle.js). A salvare e' lui.
     ⚠️ La finestra chiusa lascia le sue caselle nella pagina: si aspetta una
     casella NUOVA e visibile, se no si riempie quella vecchia. */
  function apriEsistente(azione, id, primaCasella, riempi) {
    const vecchia = document.getElementById(primaCasella);
    const b = document.createElement('button');
    b.type = 'button'; b.hidden = true;
    b.setAttribute('data-action', azione);
    b.setAttribute('data-id', String(id));
    document.body.appendChild(b);
    b.click();
    setTimeout(function () { b.remove(); }, 0);
    let giri = 80;
    (function aspetta() {
      const el = document.getElementById(primaCasella);
      if (!el || el === vecchia || el.offsetParent === null) { if (giri-- > 0) setTimeout(aspetta, 60); return; }
      setTimeout(riempi, 120);
    })();
    return true;
  }
  /* il messaggio in fondo: modulo nuovo o cose cambiate */
  function avvisoFine(modifica) {
    avviso((modifica ? 'Ho cambiato le caselle in lilla: controlla e premi ' : 'Modulo compilato: controlla i dati e premi ') + nomeSalva());
  }
  AI.apriEsistente = apriEsistente;

  /* la porta della chat per il cliente: vedi la nota su AI.compilaLavoroDaChat */
  AI.compilaClienteDaChat = function (d, idEsistente) {
    chiudiTutto();
    if (idEsistente) return apriEsistente('edit-cli', idEsistente, 'c-nome', function () { riempiCliente(d, true); });
    if (typeof window.gestApriModuloAI === 'function') {
      window.gestApriModuloAI('cliente', false);
    } else {
      const apri = document.querySelector('[data-action="new-cli"]');
      if (!apri) return false;
      apri.click();
    }
    return riempiCliente(d);
  };

  /* 8 ott 2026 — la porta della chat per il preventivo: il lavoro vero lo fa
     gest-ai-moduli.js (stessa macchina di «Genera con AI») */
  AI.compilaPreventivoDaChat = function (d) {
    chiudiTutto();
    if (typeof window.gestRiempiPreventivoDaChat !== 'function') return false;
    window.gestRiempiPreventivoDaChat(d);
    return true;
  };

  /* 10 nov 2026 — la porta della chat per il computo: la schermata di
     controllo la apre js/gest-computo-ai.js. Qui non si scrive niente. */
  AI.compilaComputoDaChat = function (d, id) {
    chiudiTutto();
    if (typeof window.gestComputoDaAI !== 'function') return false;
    return !!window.gestComputoDaAI(d, id || null);
  };

  /* 18 dic 2026 — la porta della chat per la fattura: la stessa strada del
     pulsante «Crea fattura» (fattDaUnLavoro / fattDaPreventivoId, che stanno in
     js/gest-fatture.js e arrivano al primo uso). L'id l'ha controllato il server
     col reparto. Qui non si scrive niente: la fattura la salva lui. */
  AI.compilaFatturaDaChat = function (d, id) {
    if (!id || !d) return false;
    var fn = d.da === 'preventivo' ? window.fattDaPreventivoId : (d.da === 'lavoro' ? window.fattDaUnLavoro : null);
    if (typeof fn !== 'function') return false;
    chiudiTutto();
    try { fn(id); } catch (e) { return false; }
    return true;
  };

  function compilaCliente() {
    if (typeof window.gestApriModuloAI === 'function') { window.gestApriModuloAI('cliente'); return; }
    pannelloCompila(
      'Descrivi il cliente',
      'Condominio Le Betulle, via Verdi 12 Milano, amministratore Rossi, 02 1234567',
      async (testo) => {
        const risultato = await genera('dati_cliente', testo);
        if (risultato === null) return false;            // es. non loggato: avviso già mostrato
        let d;
        try { d = JSON.parse(risultato); } catch (e) { throw new Error('Non ho capito, prova a riscriverlo'); }

        chiudiTutto();                                    // chiudi il pannello AI
        const apri = document.querySelector('[data-action=\"new-cli\"]');
        if (apri) apri.click();                           // apre il form Cliente (openSheet, sincrono)

        return riempiCliente(d);
      }
    );
  }

  /* ==================================================================
     ⛔ 29 agosto 2026 (gradino 3) — LA MACCHINA CHE RIEMPIE IL LAVORO
     STA IN UN POSTO SOLO.
     Prima queste otto righe erano chiuse dentro `compilaLavoro`, cioe'
     raggiungibili solo da chi passava dalla finestrella. Adesso la chat
     deve riempire lo stesso identico modulo: se ricopiassi le righe di
     la', la stessa regola starebbe in due posti, e un campo aggiunto
     domani finirebbe in uno solo dei due.
     ⚠️ Il comportamento dei pulsanti «Compila con AI» NON cambia:
     adesso chiamano questa, che fa quello che facevano prima, riga per
     riga, nello stesso ordine.
     ================================================================== */
  function riempiLavoro(d) {
    if (!d) return false;
    const primo = { el: null };
    riempiCampo('j-desc', d.descrizione, primo);
    riempiCampo('j-dove', d.dove, primo);
    riempiCampo('j-data', d.data, primo);
    riempiCampo('j-imp', d.importo, primo);

    // select popolati in modo asincrono: imposta il valore solo quando l'opzione compare
    impostaSelectQuando(document.getElementById('j-cliente'), d.cliente, 3000);
    impostaSelectQuando(document.getElementById('j-operaio'), d.operatore, 3000);
    riempiPratica(d, primo);

    avviso('Modulo compilato: controlla i dati e premi ' + nomeSalva());
    if (primo.el) primo.el.focus();
    return true;
  }
  AI.riempiLavoro = riempiLavoro;

  /* ==================================================================
     ⛔ 7 novembre 2026 — LE CASELLE DELLA PRATICA (studio tecnico)
     Le usa la chat, la riga «Scrivi la pratica a parole» dentro il modulo
     e la foto del documento. Una macchina sola: le caselle stanno qui.
     ⚠️ «Tipo» e «A che punto sta» sono tendine con un elenco CHIUSO: si
        sceglie solo se l'opzione c'e' davvero, se no la casella resta com'e'.
     ⚠️ Nel modulo di un lavoro qualsiasi (impresa, artigiano) queste caselle
        non esistono: riempiCampo torna indietro senza fare niente.
     Restituisce i nomi delle caselle riempite (per dire «ho messo…»).
     ================================================================== */
  const CASELLE_PRATICA = [
    ['j-pr-comune', 'pratica_comune',     'Comune'],
    ['j-pr-prot',   'pratica_protocollo', 'N. protocollo'],
    ['j-pr-data',   'pratica_data_dep',   'Data di deposito'],
    ['j-cat-fog',   'catasto_foglio',     'Foglio'],
    ['j-cat-par',   'catasto_particella', 'Particella'],
    ['j-cat-sub',   'catasto_sub',        'Subalterno']
  ];
  function scegliOpzione(id, val) {
    const el = document.getElementById(id);
    if (!el || val == null || String(val).trim() === '') return null;
    const v = String(val).trim();
    const norm = function (x) { return String(x || '').toLowerCase().normalize('NFD').replace(/[^a-z]/g, ''); };
    const op = Array.prototype.find.call(el.options || [], function (o) { return o.value === v || norm(o.value) === norm(v) || norm(o.textContent) === norm(v); });
    if (!op || !op.value) return null;
    el.value = op.value;
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return el;
  }
  /* 19 nov 2026 (voce Pratiche) — soloVuote: dalla FOTO del documento le
     caselle che hai gia' scritto tu non si toccano (come «Cosa c'e' da fare»
     e «Dove»). Prima un Comune scritto a mano veniva sostituito da quello
     letto nel documento. «A che punto sta» si cambia solo se e' ancora su
     «Da preparare», il tipo solo se non e' stato scelto. */
  function riempiPratica(d, primo, soloVuote) {
    const messi = [];
    if (!d) return messi;
    const pieno = function (id) { const e = document.getElementById(id); return !!(e && String(e.value || '').trim()); };
    if (!(soloVuote && pieno('j-pr-tipo')) && scegliOpzione('j-pr-tipo', d.pratica_tipo)) messi.push('Tipo di pratica');
    const _st = document.getElementById('j-pr-stato');
    if (!(soloVuote && _st && _st.value && _st.value !== 'da_preparare') && scegliOpzione('j-pr-stato', d.pratica_stato)) messi.push('A che punto sta');
    CASELLE_PRATICA.forEach(function (c) {
      if (soloVuote && pieno(c[0])) return;
      let v = d[c[1]];
      if (c[1] === 'pratica_data_dep' && v && !/^\d{4}-\d{2}-\d{2}$/.test(String(v))) return;
      const el = riempiCampo(c[0], v, primo);
      if (el) { el.dispatchEvent(new Event('input', { bubbles: true })); messi.push(c[2]); }
    });
    return messi;
  }
  AI.riempiPratica = riempiPratica;

  /* ==================================================================
     ⛔ LA PORTA DELLA CHAT — gradino 3, 29 agosto 2026.

     La chiama `js/gest-chat.js` quando la function della chat risponde
     con un `modulo`. Qui NON si chiede niente all'AI e non si paga
     niente: il testo l'ha gia' letto Claude dentro la chat, e quello che
     arriva qui sono gia' le caselle pronte.

     ⛔ E non si salva niente: si apre il modulo e basta. A salvare e'
        sempre l'iscritto, col pulsante di sempre. E' la regola che vale
        in tutto il gestionale.

     ⚠️ Il modulo si apre col secondo argomento `false`, cioe' SENZA la
        riga «Compila con AI» spalancata. Quella riga, quando si apre da
        sola, si prende il cursore dopo 60 millesimi di secondo e lo
        toglie dalla prima casella appena riempita. Dalla chat il testo
        l'hai gia' scritto: una seconda casella dove riscriverlo sarebbe
        solo una cosa in mezzo.
     ⚠️ Il ripiego con `new-job` serve se il browser ha in memoria una
        versione vecchia di gestionale-app.html, come per `compilaLavoro`.
     ================================================================== */
  /* ⛔ 30 agosto 2026 — LA SCADENZA E IL FORNITORE DALLA CHAT.
     Stessa forma delle due di sopra: si apre il modulo con il pulsante che
     esiste gia' e si riempiono SOLO le caselle di testo.
     ⚠️ Le tendine (tipo, cliente, mezzo, lavoro) non si toccano: si
     riempiono per id, e un id sbagliato attacca la scadenza alla cosa
     sbagliata senza che nessuno se ne accorga. Le sceglie lui. */
  /* ⛔ 30 agosto 2026, DIFETTO TROVATO AL SECONDO COLLAUDO DAL VIVO.
     Il modulo giusto si apriva, ma arrivava VUOTO e nessuno diceva niente.
     Il motivo: `scadForm` in gestionale-app.html e' `async` — le caselle le
     costruisce DOPO aver letto clienti, mezzi e lavori per le tendine.
     Riempire subito voleva dire scrivere in caselle che non esistevano
     ancora, e `riempiCampo` su una casella che non c'e' non si lamenta:
     torna indietro in silenzio.
     ⚠️ Quindi non si riempie subito: si aspetta che la prima casella
     compaia. Tre secondi al massimo, poi si lascia perdere — meglio un
     modulo vuoto che una pagina che ci prova per sempre.
     ⚠️ `cliForm` e `jobForm` non sono async e infatti hanno sempre
     funzionato: non si toccano. */
  function quandoCompare(id, poi, tentativi) {
    var n = (tentativi == null) ? 50 : tentativi;      /* 50 x 60 ms = 3 secondi */
    /* ⛔ 18 nov 2026 (collaudo dal vivo dopo 29a782f) — la casella deve essere
       quella VISIBILE. Una finestra chiusa lascia le sue caselle nella pagina,
       nascoste: dopo un lavoro aperto e chiuso, la scadenza chiesta alla chat
       si apriva VUOTA, perche' si riempiva la casella vecchia mentre
       `scadForm` (async) costruiva quella nuova. */
    var el = document.getElementById(id);
    if (el && el.offsetParent !== null) { poi(); return; }
    if (n <= 0) return;
    setTimeout(function () { quandoCompare(id, poi, n - 1); }, 60);
  }

  function riempiScadenza(d, modifica) {
    if (!d) return false;
    const primo = { el: null };
    riempiCampo('s-tit', d.titolo, primo);
    /* 17 nov 2026 — il TIPO: la tendina partiva sempre dalla prima voce
       («DURC»), anche per la revisione del furgone. Si sceglie la voce
       detta se c'e' nella tendina, se no «Altro». Mai una voce inventata. */
    /* 16 dic 2026: su una scadenza che c'e' gia' il tipo si tocca solo se detto */
    riempiTendina('s-tipo', d.tipo, modifica ? null : 'Altro');
    riempiCampo('s-data', d.data, primo);
    riempiCampo('s-note', d.note, primo);
    avvisoFine(modifica);
    if (primo.el) primo.el.focus();
    return true;
  }

  function riempiFornitore(d, modifica) {
    if (!d) return false;
    const primo = { el: null };
    riempiCampo('fo-nome', d.nome, primo);
    riempiTendina('fo-cat', d.categoria, null);   /* 17 nov 2026: e' una tendina */
    riempiCampo('fo-tel', d.telefono, primo);
    riempiCampo('fo-email', d.email, primo);
    riempiCampo('fo-ind', d.indirizzo, primo);
    riempiCampo('fo-piva', d.piva, primo);
    avvisoFine(modifica);
    if (primo.el) primo.el.focus();
    return true;
  }

  AI.compilaScadenzaDaChat = function (d, idEsistente) {
    chiudiTutto();
    if (idEsistente) return apriEsistente('edit-scad', idEsistente, 's-tit', function () { riempiScadenza(d, true); });
    if (typeof window.gestApriModuloAI === 'function') {
      window.gestApriModuloAI('scadenza', false);
    } else {
      const apri = document.querySelector('[data-action="new-scad"]');
      if (!apri) return false;
      apri.click();
    }
    quandoCompare('s-tit', function () { riempiScadenza(d); });
    return true;
  };

  /* ⛔ 26 nov 2026 (giro nuovo, sessione 1) — IL PROMEMORIA DALLA CHAT.
     «Ricordami domani alle 9…» apriva una scadenza, che l'ora non ce l'ha.
     Il modulo e' quello vero di js/gest-promemoria.js (azione «new-prom»):
     si preme il suo pulsante, come fa «Modifica» per il lavoro. Non si salva
     niente: a premere «Salva» e' lui. */
  function riempiPromemoria(d, modifica) {
    if (!d) return false;
    const primo = { el: null };
    riempiCampo('p-testo', d.testo, primo);
    riempiCampo('p-data', d.data, primo);
    riempiCampo('p-ora', d.ora, primo);
    riempiCampo('p-note', d.note, primo);
    avvisoFine(modifica);
    if (primo.el) primo.el.focus();
    return true;
  }
  AI.compilaPromemoriaDaChat = function (d, idEsistente) {
    chiudiTutto();
    if (idEsistente) return apriEsistente('edit-prom', idEsistente, 'p-testo', function () { riempiPromemoria(d, true); });
    const vecchia = document.getElementById('p-testo');
    const b = document.createElement('button');
    b.type = 'button'; b.hidden = true;
    b.setAttribute('data-action', 'new-prom');
    document.body.appendChild(b);
    b.click();
    setTimeout(function () { b.remove(); }, 0);
    let giri = 60;
    (function aspetta() {
      const el = document.getElementById('p-testo');
      if (!el || el === vecchia || el.offsetParent === null) { if (giri-- > 0) setTimeout(aspetta, 60); return; }
      riempiPromemoria(d);
    })();
    return true;
  };

  AI.compilaFornitoreDaChat = function (d, idEsistente) {
    chiudiTutto();
    if (idEsistente) return apriEsistente('edit-forn-full', idEsistente, 'fo-nome', function () { riempiFornitore(d, true); });
    if (typeof window.gestApriModuloAI === 'function') {
      window.gestApriModuloAI('fornitore', false);
    } else {
      const apri = document.querySelector('[data-action="new-forn"]');
      if (!apri) return false;
      apri.click();
    }
    quandoCompare('fo-nome', function () { riempiFornitore(d); });
    return true;
  };

  AI.compilaLavoroDaChat = function (d, idEsistente) {
    chiudiTutto();
    /* ⛔ 7 nov 2026 — MODIFICARE un lavoro che c'e' gia'. Si preme lo stesso
       «Modifica» di sempre (data-action edit-job): il modulo si apre coi suoi
       dati veri dal database, e qui si cambiano SOLO le caselle dette.
       A salvare e' lui. */
    if (idEsistente) {
      /* ⚠️ la finestra chiusa lascia le sue caselle nella pagina: si aspetta
         una casella «Cosa c'e' da fare» NUOVA, se no si riempie quella vecchia
         e poi il modulo vero arriva sopra, vuoto (visto nel collaudo dal vivo). */
      const vecchia = document.getElementById('j-desc');
      const b = document.createElement('button');
      b.type = 'button'; b.hidden = true;
      b.setAttribute('data-action', 'edit-job');
      b.setAttribute('data-id', String(idEsistente));
      document.body.appendChild(b);
      b.click();
      setTimeout(function () { b.remove(); }, 0);
      let giri = 80;
      (function aspetta() {
        const el = document.getElementById('j-desc');
        if (!el || el === vecchia) { if (giri-- > 0) setTimeout(aspetta, 60); return; }
        setTimeout(function () {
          const primo = { el: null };
          ['descrizione', 'dove', 'data', 'importo'].forEach(function (k, i) {
            const id = ['j-desc', 'j-dove', 'j-data', 'j-imp'][i];
            const el = riempiCampo(id, d && d[k], primo);
            if (el) el.dispatchEvent(new Event('input', { bubbles: true }));
          });
          riempiPratica(d, primo);
          avviso('Ho cambiato le caselle: controlla e premi ' + nomeSalva());
          if (primo.el) primo.el.focus();
        }, 120);
      })();
      return true;
    }
    if (typeof window.gestApriModuloAI === 'function') {
      window.gestApriModuloAI('lavoro', false);
    } else {
      const apri = document.querySelector('[data-action="new-job"]');
      if (!apri) return false;
      apri.click();
    }
    return riempiLavoro(d);
  };

  function compilaLavoro() {
    if (typeof window.gestApriModuloAI === 'function') { window.gestApriModuloAI('lavoro'); return; }
    pannelloCompila(
      'Descrivi il lavoro',
      'Giovedì prossimo taglio siepe da Le Betulle, ci va Marco, 350 euro',
      async (testo) => {
        const risultato = await genera('dati_lavoro', testo);
        if (risultato === null) return false;
        let d;
        try { d = JSON.parse(risultato); } catch (e) { throw new Error('Non ho capito, prova a riscriverlo'); }

        chiudiTutto();
        const apri = document.querySelector('[data-action="new-job"]');
        if (apri) apri.click();                           // apre il form Lavoro (modalità semplice/supa)

        return riempiLavoro(d);
      }
    );
  }

  /* ------------------------------------------------------------------ */
  /* STILI                                                               */
  /* ------------------------------------------------------------------ */
  function stili() {
    if (document.getElementById('ai-css')) return;
    const s = document.createElement('style');
    s.id = 'ai-css';
    s.textContent = `
#ai-toast{position:fixed;left:50%;bottom:24px;transform:translate(-50%,20px);z-index:9600;
  background:#111827;color:#fff;padding:12px 18px;border-radius:10px;font:600 14px system-ui,-apple-system,Segoe UI,sans-serif;
  box-shadow:0 8px 24px rgba(0,0,0,.3);opacity:0;pointer-events:none;transition:opacity .2s ease,transform .2s ease;max-width:90vw}
#ai-toast.on{opacity:1;transform:translate(-50%,0)}

.ai-ov{position:fixed;inset:0;background:rgba(15,23,42,.55);backdrop-filter:blur(3px);
  display:flex;align-items:center;justify-content:center;z-index:9500;padding:20px;
  font-family:system-ui,-apple-system,Segoe UI,sans-serif;animation:aiF .18s ease;overflow-y:auto}
@keyframes aiF{from{opacity:0}to{opacity:1}}
/* ⚠️ 22 agosto 2026 — LA FINESTRA ERA UN FRANCOBOLLO. Si fermava a 720px:
   su un monitor da 1920 restava un riquadrino in mezzo allo schermo, con la
   risposta dell'AI schiacciata in una colonna stretta. Alessio l'ha guardata
   e ha detto «ingrandiamola». Adesso 1400px: quasi tutta la pagina, con un
   bordo attorno.
   ⛔ .ai-box--sm (440px) viene DOPO e resta piccola: e' la finestrella dei
      messaggi corti, che larga non avrebbe senso.
   ⚠️ Sul telefono non cambia niente: sotto i 1400px vale width:100%. */
.ai-box{background:#fff;border-radius:18px;width:100%;max-width:1400px;padding:30px 28px 24px;
  /* ⚠️ box-sizing:border-box, se no «max-width:1400» vuol dire 1400 di
     CONTENUTO piu' 28+28 di bordo interno: la finestra usciva 1456 e la
     misura scritta non era quella vera. Trovato misurandola in Chromium,
     non leggendo il CSS. */
  box-sizing:border-box;
  position:relative;box-shadow:0 24px 60px rgba(0,0,0,.28);animation:aiU .22s cubic-bezier(.2,.8,.3,1);
  max-height:92vh;overflow-y:auto}
.ai-box--sm{max-width:440px;text-align:center}
@keyframes aiU{from{transform:translateY(16px);opacity:0}to{transform:none;opacity:1}}
.ai-x{position:absolute;top:10px;right:15px;background:none;border:none;font-size:27px;
  line-height:1;color:#9ca3af;cursor:pointer}
.ai-x:hover{color:#111827}
.ai-occhio{font:700 13px/1.2 system-ui;letter-spacing:1.2px;text-transform:uppercase;color:#0f766e;margin-bottom:9px}  /* 16 ago 2026: era 11px, sotto il minimo del progetto */
.ai-tit{font-size:21px;font-weight:750;color:#111827;margin:0 0 8px}
.ai-sub{font-size:14px;line-height:1.55;color:#4b5563;margin:0 0 18px}
#ai-in,#ai-help-in,#ai-comp-in{width:100%;border:1.5px solid #e5e7eb;border-radius:11px;padding:13px;font:14px/1.5 inherit;
  resize:vertical;box-sizing:border-box;color:#111827}
#ai-in:focus,#ai-help-in:focus,#ai-comp-in:focus{outline:none;border-color:#0f766e;box-shadow:0 0 0 3px rgba(15,118,110,.12)}
/* ⚠️ 18 agosto 2026 — QUESTA CLASSE SI CHIAMAVA «.ai-riga», COME QUELLA
   DELLA RIGA AI DENTRO I MODULI DEL GESTIONALE (css/gestionale.css).
   Questo file lo stile se lo inietta a mano dentro <head> QUANDO PARTE,
   cioe' DOPO il foglio di stile: stessa forza, ma arriva dopo, e vinceva
   lui. Risultato: la riga dell'AI dentro il modulo del preventivo
   diventava una fila orizzontale e la casella dove si scrive passava da
   645 a 206 px — una fessura, con dentro un testo lungo.
   Misurato nel browser, non a occhio. Rinominata in «.ai-fila», che qui
   dentro e' solo sua. */
.ai-fila{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:14px;flex-wrap:wrap}
.ai-crediti{font-size:13px;color:#6b7280}
.ai-cta{background:#0f766e;color:#fff;border:none;text-decoration:none;display:inline-block;
  padding:12px 22px;border-radius:10px;font:650 14px inherit;cursor:pointer;transition:background .15s ease}
.ai-cta:hover{background:#115e59}
.ai-cta:disabled{opacity:.6;cursor:default}
.ai-cta--full{display:block;padding:14px;text-align:center;font-size:15px}
.ai-ghost{background:none;border:none;color:#6b7280;font:14px inherit;cursor:pointer;padding:12px}
.ai-ghost:hover{color:#111827}
.ai-dopo{display:block;margin:10px auto 0;font-size:13px}

.ai-load{margin-top:20px;padding:26px;text-align:center;color:#6b7280;font-size:14px;
  background:#f9fafb;border-radius:11px}
.ai-err{margin-top:18px;padding:14px;background:#fef2f2;color:#b91c1c;border-radius:10px;font-size:14px}
.ai-res{margin-top:22px;border-top:1px solid #e5e7eb;padding-top:20px}
.ai-res h4{font-size:17px;font-weight:700;color:#111827;margin:0 0 14px}
.ai-tw{overflow-x:auto;-webkit-overflow-scrolling:touch}
.ai-tab{width:100%;border-collapse:collapse;font-size:13px;min-width:520px}
.ai-tab th{text-align:left;padding:9px 8px;background:#f3f4f6;color:#374151;font-weight:650;
  border-bottom:1.5px solid #e5e7eb;white-space:nowrap}
.ai-tab td{padding:9px 8px;border-bottom:1px solid #f3f4f6;color:#374151;vertical-align:top}
.ai-tab .n{text-align:right;white-space:nowrap}
.ai-tab .b{font-weight:650;color:#111827}
.ai-tab tfoot td{background:#f9fafb;font-weight:700;color:#111827;border-top:1.5px solid #e5e7eb;
  border-bottom:none;font-size:14px}
.ai-note{margin-top:14px;padding:12px;background:#f9fafb;border-radius:9px;font-size:13px;
  line-height:1.55;color:#4b5563}
.ai-azioni{display:flex;align-items:center;gap:8px;margin-top:18px;flex-wrap:wrap}
.ai-disc{margin-top:12px;font-size:13px;color:#9ca3af;line-height:1.5}

.ai-piani{display:flex;gap:11px;margin-bottom:20px}
.ai-piano{flex:1;border:1.5px solid #e5e7eb;border-radius:12px;padding:15px 10px;position:relative;background:#fafafa}
.ai-piano.top{border-color:#0f766e;background:#f0fdfa}
.ai-tag{position:absolute;top:-11px;left:50%;transform:translateX(-50%);background:#0f766e;color:#fff;
  font:700 13px/1.2 system-ui;padding:4px 10px;border-radius:20px;white-space:nowrap;letter-spacing:.4px}
  /* 16 ago 2026: era 9px. Su un'etichetta piccola si nota poco, ma la regola
     del progetto e' che sotto i 13 px non ci va niente, e vale anche qui. */
.ai-pn{font-size:13px;font-weight:650;color:#6b7280;margin-bottom:5px}
.ai-pp{font-size:21px;font-weight:750;color:#111827}
.ai-pp small{font-size:13px;font-weight:500;color:#9ca3af}
.ai-pd{font-size:13px;color:#6b7280;margin-top:5px}

.ai-help-chips{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 16px}
.ai-help-chip{background:#f0fdfa;border:1px solid #ccece6;color:#115e59;border-radius:999px;
  padding:8px 14px;font:600 13px inherit;cursor:pointer;transition:background .15s ease}
.ai-help-chip:hover{background:#d9f3ee}
.ai-help-res{margin-top:20px;border-top:1px solid #e5e7eb;padding-top:18px}
.ai-help-txt{white-space:pre-wrap;font-size:14.5px;line-height:1.6;color:#1f2937}
.ai-help-res .ai-ghost{display:block;margin-top:10px}
.ai-help-foot{margin-top:16px;font-size:13px;color:#9ca3af;text-align:center}

@media(max-width:560px){
  .ai-box{padding:24px 18px 18px;border-radius:14px}
  .ai-piani{flex-direction:column}
}`;
    document.head.appendChild(s);
  }

  /* ------------------------------------------------------------------ */
  /* AVVIO — aspetta che la sessione (token in localStorage) sia pronta  */
  /* ------------------------------------------------------------------ */
  async function avvia() {
    if (AI.pronto) return;
    if (!getToken()) return;       // non loggato: niente AI

    AI.pronto = true;
    stili();
    await caricaStato();
  }

  // Il gestionale carica in modo asincrono: riproviamo finché il token non c'è
  let tentativi = 0;
  const t = setInterval(() => {
    avvia();
    if (AI.pronto || ++tentativi > 40) clearInterval(t);   // max 20 secondi
  }, 500);

  document.addEventListener('DOMContentLoaded', avvia);
})();
