// Email di benvenuto inviata alla registrazione.
// 11 ott 2026: grafica nuova «modello C» (vedi piu' sotto, htmlNuovo).
// 3 ott 2026: il gestionale base e' GRATIS PER SEMPRE per ogni iscritto.
// 1 nov 2026: non c'e' piu' il base: il gestionale con AI e' gratis (30 crediti + 50 chat al mese). L'email
// dice solo questo: il sito e' gratuito, gestionale compreso; per usarlo si
// completa la registrazione (profilo); il benvenuto; e che ci si puo' scrivere
// dal sito in qualsiasi momento. Niente prezzi, niente prove, niente regali.
// Body atteso: { nome, email, tipo, premium }
//  - premium: true  -> email "grazie" (chi attiva il piano con assistenza AI e chat)
//  - premium: false/assente -> email di benvenuto

const PANNELLI = {
  impresa: 'pannello-impresa.html',
  professionista: 'pannello-professionisti.html',
  artigiano: 'pannello-artigiano.html',
  negozio: 'pannello-negozio.html',
  candidato: 'pannello-candidato.html'
};

exports.handler = async function(event) {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  let nome, email, tipo, premium;
  try {
    ({ nome, email, tipo, premium } = JSON.parse(event.body));
  } catch {
    return { statusCode: 400, body: 'JSON non valido' };
  }

  if (!email) {
    return { statusCode: 400, body: 'Parametro mancante: email obbligatoria' };
  }

  /* ⛔ 27 settembre 2026 — PORTA CHIUSA AGLI ESTRANEI.
     1. L'email «grazie per il Gestionale» (premium: true) la chiede SOLO il
        webhook di Stripe, dal server: adesso deve presentare la chiave
        interna. Prima chiunque poteva farla partire verso un indirizzo
        qualsiasi.
     2. Il nome arriva dal browser: si disinnesca prima di metterlo
        nell'email (prima ci si poteva scrivere dentro codice HTML).
     3. Piu' sotto: se l'indirizzo non e' di nessun iscritto, NON si manda
        piu' niente (prima «meglio una email in piu'»: era la porta aperta). */
  if (premium) {
    const chiave = (event.headers && (event.headers['x-chiave-interna'] || event.headers['X-Chiave-Interna'])) || '';
    if (!process.env.SUPABASE_SERVICE_KEY || chiave !== process.env.SUPABASE_SERVICE_KEY) {
      return { statusCode: 401, body: 'Non autorizzato' };
    }
  }
  nome = nome == null ? '' : String(nome).slice(0, 120)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  tipo = String(tipo || '').replace(/[^a-z]/g, '');

  // ------------------------------------------------------------------
  //  L'indirizzo arriva come lo ha scritto l'utente. Sul telefono la tastiera
  //  mette da sola la maiuscola iniziale ("Ac.immobiliare@..."), mentre in
  //  Supabase l'email viene salvata tutta minuscola. Il controllo "email gia'
  //  mandata" qui sotto cerca con email=eq., che distingue maiuscole e
  //  minuscole: non trovava la riga, non metteva la spunta benvenuto_inviato
  //  e mandava l'email due volte (una dalla registrazione, una dal primo
  //  accesso, che invece usa l'email minuscola della sessione).
  // ------------------------------------------------------------------
  email = String(email).trim().toLowerCase();

  // ------------------------------------------------------------------
  //  UNA SOLA EMAIL PER ISCRITTO
  //  Prima questa funzione mandava tutte le volte che qualcuno la chiamava,
  //  e la chiamavano in due: la pagina di registrazione (sempre) e la pagina
  //  di accesso al primo ingresso. Risultato: due o tre email uguali.
  //  Ora il controllo sta qui, sul server, e funziona cosi':
  //  provo a "prendermi" il diritto di mandare con un UPDATE che riesce solo
  //  se benvenuto_inviato e' ancora false. Se l'UPDATE non tocca nessuna riga
  //  vuol dire che qualcun altro l'ha gia' fatto, e non mando niente.
  //  Essendo una sola istruzione sul database, due chiamate contemporanee non
  //  possono passare entrambe.
  //  L'email di chi attiva il Gestionale (premium: true) e' un'altra cosa e non
  //  passa da questo controllo.
  // ------------------------------------------------------------------
  const SUPABASE_URL = process.env.SUPABASE_URL || 'https://nacvrsgkyfavykxjxszu.supabase.co';
  const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY;
  let userId = null;   // riempito qui sotto: serve ai bottoni del sondaggio
  /* ⛔ 18 set 2026 — DAL-GESTIONALE: da quale porta e' entrato.
     `vetrina_attiva=false` vuol dire «si e' iscritto da /gestionale»: lo
     scrive il trigger crea_profilo_impresa e non si puo' falsificare dal
     browser. `gest_piano_scelto` e' il prezzo che aveva scelto, e serve a
     scriverglielo nell'email invece di fargli rifare la scelta. */
  let daGestionale = false;
  let pianoScelto = null;
  /* 31 ott 2026 — la spunta benvenuto_inviato non c'era per →19← iscritti di
     luglio-agosto: al loro PRIMO ACCESSO partiva «Nuova iscrizione», e nel
     pannello admin non si trovava fra quelle del giorno (Mahmoud, iscritto il
     27 lug, e' arrivato cosi' il 30 ott). Si guarda quando e' nata la scheda. */
  let iscrittoIl = null;

  if (!premium && SUPABASE_KEY) {
    const sbHeaders = {
      'apikey': SUPABASE_KEY,
      'Authorization': 'Bearer ' + SUPABASE_KEY,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation'
    };
    const emailEnc = encodeURIComponent(email);
    const tabella = tipo === 'candidato' ? 'candidati_lavoro' : 'imprese';

    async function provaAPrendere(tab) {
      const url = SUPABASE_URL + '/rest/v1/' + tab
                + '?email=eq.' + emailEnc + '&benvenuto_inviato=is.false'
                + '&select=' + (tab === 'candidati_lavoro'
                  /* 31 ott 2026: i candidati non hanno vetrina_attiva e gest_piano_scelto:
                     chiederle faceva fallire la PATCH, la spunta non si metteva mai */
                  ? 'id,user_id,created_at'
                  : 'id,user_id,vetrina_attiva,gest_piano_scelto,created_at');
      const r = await fetch(url, {
        method: 'PATCH',
        headers: sbHeaders,
        body: JSON.stringify({ benvenuto_inviato: true })
      });
      if (!r.ok) return null;              // tabella o colonna diversa: non blocco l'invio
      const righe = await r.json();
      /* 11 set 2026: serve anche lo user_id, per i bottoni «come ci hai
         conosciuto?» in fondo all'email. Se non si trova, quel blocco non
         compare e basta: l'email parte lo stesso. */
      if (Array.isArray(righe) && righe.length && righe[0].user_id) userId = righe[0].user_id;
      /* ⚠️ `=== false` e non `!`: la tabella dei candidati questa colonna non
         ce l'ha, e li' il valore arriva `undefined`. Con `!` sarebbero
         finiti tutti i candidati nell'email del gestionale. */
      if (Array.isArray(righe) && righe.length) {
        if (righe[0].vetrina_attiva === false) daGestionale = true;
        if (righe[0].gest_piano_scelto) pianoScelto = righe[0].gest_piano_scelto;
        if (righe[0].created_at) iscrittoIl = new Date(righe[0].created_at);
      }
      return Array.isArray(righe) ? righe.length : 0;
    }
    async function esiste(tab) {
      const r = await fetch(SUPABASE_URL + '/rest/v1/' + tab + '?email=eq.' + emailEnc + '&select=id&limit=1',
                            { headers: sbHeaders });
      if (!r.ok) return false;
      const righe = await r.json();
      return Array.isArray(righe) && righe.length > 0;
    }

    try {
      let presa = await provaAPrendere(tabella);
      // il tipo puo' essere sbagliato o mancante: provo anche l'altra tabella
      if (presa === 0) {
        const altra = tabella === 'imprese' ? 'candidati_lavoro' : 'imprese';
        const p2 = await provaAPrendere(altra);
        if (p2 > 0) presa = p2;
        else if (await esiste(tabella) || await esiste(altra)) {
          // la riga c'e' ma era gia' spuntata: l'email e' gia' partita
          console.log('[benvenuto] gia inviata a', email, '- non rimando');
          return { statusCode: 200, body: JSON.stringify({ ok: true, saltata: true }) };
        }
        // ⛔ 27 set 2026: nessun iscritto con questa email -> non si manda.
        // Prima si mandava lo stesso: chiunque poteva usarla per spedire
        // email firmate TrovaImpresa a indirizzi a caso.
        console.log('[benvenuto] nessun profilo trovato per', email, '- NON mando');
        return { statusCode: 200, body: JSON.stringify({ ok: true, saltata: true, motivo: 'nessun_iscritto' }) };
      }
    } catch (e) {
      // ⛔ 27 set 2026: se non si riesce a controllare, non si manda (prima
      // si mandava «per sicurezza»: era lo stesso buco di sopra).
      console.warn('[benvenuto] controllo non riuscito, non mando:', e && e.message);
      return { statusCode: 503, body: JSON.stringify({ ok: false, motivo: 'controllo_non_riuscito' }) };
    }
  }

  const saluto = nome ? 'Gentile ' + nome + ',' : 'Gentile utente,';
  const pannello = PANNELLI[tipo] || 'login-impresa.html';
  /* ⛔ 18 set 2026 — chi arriva dal gestionale NON va sul pannello del
     marketplace: va dritto al gestionale, dove il muro gli mostra il suo
     prezzo e il bottone per pagare. */
  const linkPannello = 'https://trovaimpresa.com/' + pannello;
  const isCandidato = tipo === 'candidato';

  let subject, corpo, mostraRegalo, ctaTesto;

  // Il pezzo che chiude il benvenuto: si puo' scrivere a noi dal sito, sempre.
  const bloccoAiuto =
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px;">' +
      '<tr><td style="background:#eaf2ff;border-radius:10px;padding:16px 18px;">' +
        '<div style="font-size:15px;font-weight:800;color:#0a2a4d;margin-bottom:6px;">Se hai bisogno, siamo qui</div>' +
        '<div style="font-size:14px;color:#25384d;line-height:1.6;">' +
          'Puoi scriverci in qualsiasi momento <strong>direttamente dal sito</strong>: dentro il tuo pannello apri <strong>&ldquo;Parla con TrovaImpresa&rdquo;</strong> e scegli <strong>&ldquo;Scrivi a noi&rdquo;</strong>. ' +
          'Qualsiasi problema tu abbia, lo risolviamo noi.' +
        '</div>' +
      '</td></tr>' +
    '</table>';

  if (premium) {
    // Upgrade pagato (Stripe): niente scadenza, ringraziamento.
    // 20 set 2026 — via l'emoji dall'oggetto (scelta di Alessio: e' brutto,
    // e un'emoji in oggetto e' anche un segnale che piace poco ai filtri).
    subject = 'Grazie per aver scelto TrovaImpresa';
    mostraRegalo = false;
    ctaTesto = 'Vai al tuo pannello &rarr;';
    corpo =
      '<p style="margin:0 0 16px;">' + saluto + '</p>' +
      '<p style="margin:0 0 16px;">grazie per aver scelto il piano <strong>Gestionale con assistenza AI e chat</strong>.</p>' +
      '<p style="margin:0 0 16px;">Da ora hai in pi&ugrave; l&rsquo;<strong>assistenza AI</strong> che ti compila i moduli e prepara i preventivi, la <strong>Chat con AI</strong> dentro il gestionale e pi&ugrave; visibilit&agrave; nei risultati dei clienti.</p>';
  } else if (isCandidato) {
    // I candidati non hanno il Gestionale: benvenuto semplice.
    subject = 'Benvenuto su TrovaImpresa';
    mostraRegalo = false;
    ctaTesto = 'Completa il tuo profilo &rarr;';
    corpo =
      '<p style="margin:0 0 16px;">' + saluto + '</p>' +
      '<p style="margin:0 0 16px;">grazie per esserti iscritto a <strong>TrovaImpresa.it</strong>.</p>' +
      '<p style="margin:0 0 16px;">Il tuo profilo &egrave; attivo, ma per farti trovare dalle imprese che cercano collaboratori nella tua zona deve essere <strong>completo</strong>: mestiere, esperienza, zona e curriculum. Un profilo a met&agrave; non viene notato.</p>';
  } else if (daGestionale) {
    /* ⛔ 3 OTTOBRE 2026 — L'EMAIL DI CHI VIENE PER IL GESTIONALE.
       Il gestionale e' gratis: niente prezzo da scegliere, niente pagamento.
       Basta completare la registrazione per usarlo. */
    subject = 'Benvenuto: il tuo Gestionale TrovaImpresa \u00e8 pronto';
    mostraRegalo = false;
    ctaTesto = 'Completa la registrazione &rarr;';
    corpo =
      '<p style="margin:0 0 16px;">' + saluto + '</p>' +
      '<p style="margin:0 0 16px;">benvenuto su <strong>TrovaImpresa</strong>. Il tuo account &egrave; pronto e la mail &egrave; confermata.</p>' +
      '<p style="margin:0 0 16px;">Il <strong>gestionale con AI &egrave; gratis, per sempre</strong>: ogni mese hai 30 crediti AI e 50 messaggi di chat compresi. Per usarlo devi solo <strong>completare la registrazione</strong>: ti bastano pochi minuti, dal tuo pannello.</p>' +
      bloccoAiuto;
  } else {
    /* ⛔ 3 OTTOBRE 2026 — IL BENVENUTO: IL SITO E' GRATIS, GESTIONALE COMPRESO.
       Alex: «gli diciamo che il sito e' gratuito sempre, gestionale compreso, ma
       devono completare la registrazione per poterlo usare, niente di piu';
       diamogli il benvenuto e che possono comunicare con noi dentro il sito in
       qualsiasi momento: ogni problema lo risolviamo noi». */
    subject = 'Benvenuto su TrovaImpresa';
    mostraRegalo = true;
    ctaTesto = 'Completa la registrazione &rarr;';
    corpo =
      '<p style="margin:0 0 16px;">' + saluto + '</p>' +
      '<p style="margin:0 0 16px;"><strong>benvenuto su TrovaImpresa.it</strong>, siamo contenti di averti con noi.</p>' +
      '<p style="margin:0 0 16px;">Il sito &egrave; <strong>gratuito, per sempre</strong>, gestionale con AI compreso (30 crediti AI e 50 messaggi di chat ogni mese): niente scadenze, niente carta, nessun addebito.</p>' +
      '<p style="margin:0 0 16px;">Per poter usare tutto devi solo <strong>completare la registrazione</strong>: apri il pannello e compila il profilo. Ti bastano pochi minuti.</p>' +
      bloccoAiuto;
  }

  /* ⛔ 11 settembre 2026 — «COME CI HAI CONOSCIUTO?» DENTRO L'EMAIL.
     La stessa domanda sta gia' nella schermata dopo l'iscrizione, ma li' ha
     raccolto →4← risposte in due mesi: quella pagina la gente la chiude subito
     per andare a leggere la mail. Qui l'iscritto e' gia' dentro e sta gia'
     leggendo: un clic non costa niente e non rovina niente.
     Sei bottoni, un tocco, finisce li'. Se manca lo user_id il blocco non
     compare: meglio niente che un bottone che non scrive. */
  const SONDAGGIO = [
    { v: 'facebook',    t: 'Facebook' },
    { v: 'instagram',   t: 'Instagram' },
    { v: 'google',      t: 'Google' },
    { v: 'passaparola', t: 'Un amico' },
    { v: 'linkedin',    t: 'LinkedIn' },
    { v: 'altro',       t: 'Altro' }
  ];

  function bottoneSondaggio(s) {
    const url = 'https://trovaimpresa.com/.netlify/functions/sondaggio'
              + '?u=' + encodeURIComponent(userId)
              + '&r=' + encodeURIComponent(s.v)
              + '&t=' + encodeURIComponent(tipo || '');
    return '<td style="padding:0 5px 8px 0;">'
      + '<a href="' + url + '" style="display:inline-block;padding:9px 15px;font-size:14px;'
      + 'font-weight:700;color:#0a2a4d;background:#f0f3f7;border:1px solid #dbe3ec;'
      + 'border-radius:999px;text-decoration:none;">' + s.t + '</a></td>';
  }

  const bloccoSondaggio = userId
    ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 20px;border-top:1px solid #e5e7eb;">'
      + '<tr><td style="padding-top:18px;">'
        + '<div style="font-size:15px;font-weight:800;color:#0a2a4d;margin-bottom:10px;">'
          + 'Un&rsquo;ultima curiosit&agrave;: come ci hai conosciuto?</div>'
        + '<div style="font-size:13.5px;color:#5a6b7b;margin-bottom:12px;line-height:1.55;">'
          + 'Un tocco e basta. Mi serve per capire dove farmi trovare dalle persone come te.</div>'
        + '<table role="presentation" cellpadding="0" cellspacing="0"><tr>'
          + SONDAGGIO.slice(0, 3).map(bottoneSondaggio).join('')
        + '</tr><tr>'
          + SONDAGGIO.slice(3).map(bottoneSondaggio).join('')
        + '</tr></table>'
      + '</td></tr></table>'
    : '';

  const fasciaRegalo = mostraRegalo
    ? '<tr><td style="background:#1e8e3e;padding:13px 32px;text-align:center;color:#ffffff;font-size:15px;font-weight:700;">✓ Il sito &egrave; gratis, per sempre &mdash; gestionale compreso</td></tr>'
    : '';

  const htmlVecchio =
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f9;margin:0;padding:24px 0;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Arial,sans-serif;">' +
      '<tr><td align="center">' +
        '<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:14px;overflow:hidden;box-shadow:0 2px 12px rgba(10,42,77,0.08);">' +
          '<tr><td style="background:#ffffff;padding:20px 32px 4px;text-align:center;">' +
            '<a href="https://trovaimpresa.com" style="text-decoration:none"><img src="https://trovaimpresa.com/img/logo-email.png" width="220" alt="TrovaImpresa" style="width:220px;max-width:70%;height:auto;border:0;display:block;margin:0 auto"></a>' +
          '</td></tr>' +
          '<tr><td style="background:#0066ff;padding:26px 32px;text-align:center;">' +
            /* 20 set 2026 — via l'emoji della gru: il sito non le usa piu'.
               Il logo vero sta gia' nella riga qui sopra. */
            '<div style="font-size:22px;font-weight:800;color:#ffffff;letter-spacing:-0.3px;">TrovaImpresa</div>' +
            '<div style="font-size:13px;color:#dbe8ff;margin-top:4px;">Il portale delle imprese e degli artigiani</div>' +
          '</td></tr>' +
          fasciaRegalo +
          '<tr><td style="padding:32px;color:#1a2733;font-size:15px;line-height:1.65;">' +
            corpo +
            '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px auto 22px;"><tr>' +
              '<td align="center" style="border-radius:9px;background:#0066ff;">' +
                '<a href="' + (daGestionale ? 'https://trovaimpresa.com/gestionale-app.html' : linkPannello) + '" style="display:inline-block;padding:14px 30px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:9px;">' + (ctaTesto || 'Vai al tuo pannello &rarr;') + '</a>' +
              '</td>' +
            '</tr></table>' +
            bloccoSondaggio +
            '<p style="margin:0 0 16px;">Resto a disposizione per qualsiasi necessit&agrave; o chiarimento tramite questo indirizzo email.</p>' +
            require('./lib/avviso-sicurezza')('impresa') +
            '<p style="margin:0;">Un cordiale saluto,<br><strong>Il Team di TrovaImpresa.it</strong></p>' +
          '</td></tr>' +
          '<tr><td style="background:#0a2a4d;padding:18px 32px;text-align:center;color:#a9c9f5;font-size:13px;line-height:1.5;">' +
            '&copy; 2026 TrovaImpresa &ndash; Alessio Pinto &ndash; Rieti (RI)<br>' +
            '<a href="mailto:info@trovaimpresa.com" style="color:#a9c9f5;text-decoration:underline;">info@trovaimpresa.com</a> &middot; ' +
            '<a href="https://trovaimpresa.com/privacy-policy.html" style="color:#a9c9f5;text-decoration:underline;">Privacy</a>' +
          '</td></tr>' +
        '</table>' +
      '</td></tr>' +
    '</table>';

  /* ⛔ 11 ottobre 2026 — NUOVO BENVENUTO, «modello C» scelto da Alex.
     Piu' corto, tutto in un colpo d'occhio: GRATIS per sempre, sito, gestionale,
     FORUM (novita'), un solo passo (completa il profilo), «Serve aiuto?» ben
     visibile, «come ci hai conosciuto?». Vale per il benvenuto normale e per
     quello di chi viene dal gestionale. L'email «grazie» del piano a pagamento
     (premium) e quella dei candidati restano com'erano.
     Le 4 icone stanno in img/email/ (PNG: le email non leggono gli SVG).
     Il nome non c'e' piu' nel piede: solo «TrovaImpresa · Rieti (RI)». */
  const IMG = 'https://trovaimpresa.com/img/email/';
  // 28 nov 2026 — RIQUADRO «TROVAIMPRESA SUL TUO IPHONE» (ok di Alessio sull'anteprima).
  // ⛔ Spento finche' l'app non si apre davvero nell'App Store: si accende INSIEME
  //    a ACCESO in js/app-invito.js (il bottone sul sito). Prima il link porterebbe
  //    a «pagina non trovata». Il bottone e' un'immagine (img/email/scarica-app-store.png):
  //    molti programmi di posta non mostrano gli SVG.
  const APP_STORE_ACCESO = true;
  // 11 dic 2026 — le 3 app iPhone: il riquadro grande e' l'app giusta per l'email,
  // sotto una riga per ognuna delle altre due (icone PNG in img/app/).
  const APPS = {
    ti:   { nome: 'TrovaImpresa Italia',  per: 'Cerca imprese e artigiani',      icona: 'https://trovaimpresa.com/img/app/trovaimpresa-192.png', link: 'https://apps.apple.com/it/app/trovaimpresa-italia/id6839027320' },
    gest: { nome: 'Gestionale Edilizia',  per: 'Preventivi, fatture e cantieri', icona: 'https://trovaimpresa.com/img/app/gestionale-192.png',   link: 'https://apps.apple.com/it/app/gestionale-edilizia/id6840325608' },
    gio:  { nome: 'Giornate di cantiere', per: 'L\'app per i tuoi operai',       icona: 'https://trovaimpresa.com/img/app/giornate-icona.png',   link: 'https://apps.apple.com/it/app/giornate-di-cantiere/id6840336480' }
  };
  const rigaApp = (k) => { const a = APPS[k]; return `<tr><td width="52" style="width:52px;padding:6px 0"><img src="${a.icona}" width="44" height="44" alt="" style="display:block;border:0;border-radius:10px;width:44px;height:44px"></td><td style="padding:6px 8px;font-size:15px;line-height:1.3;color:#0a2a4d"><b>${a.nome}</b><br><span style="color:#5f6c7b;font-size:14px">${a.per}</span></td><td align="right" style="padding:6px 0"><a href="${a.link}" style="display:inline-block;background:#000000;color:#ffffff;font-size:14px;font-weight:700;text-decoration:none;padding:9px 14px;border-radius:9px;white-space:nowrap">App Store</a></td></tr>`; };
  const boxApp = (k, titolo, sotto, altre) => APP_STORE_ACCESO
    ? `<tr><td class="pad" style="padding:12px 20px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="background:#0a2a4d;border-radius:16px 16px 0 0;padding:18px 16px"><img src="${APPS[k].icona}" width="64" height="64" alt="" style="display:block;border:2px solid #3d5f86;margin:0 auto 10px;border-radius:15px;width:64px;height:64px"><div style="font-size:19px;font-weight:800;color:#ffffff;line-height:1.2">${titolo}</div><div style="font-size:15px;line-height:1.45;color:#cfe0f7;margin:6px 0 14px">${sotto}</div><a href="${APPS[k].link}"><img src="${IMG}scarica-app-store.png" width="216" height="68" alt="Scarica su App Store" style="display:block;border:0;margin:0 auto;width:216px;height:68px"></a></td></tr><tr><td style="background:#f3f6fa;border-radius:0 0 16px 16px;padding:12px 16px"><div style="font-size:15px;font-weight:800;color:#0a2a4d;margin-bottom:4px">Le altre nostre app</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${altre.map(rigaApp).join('')}</table></td></tr></table></td></tr>
`
    : '';
  const appStore = boxApp('ti', 'TrovaImpresa sul tuo iPhone', 'Il tuo pannello e il gestionale sempre in tasca. Gratis.', ['gest', 'gio']);
  const appStoreGest = boxApp('gest', 'Gestionale Edilizia sul tuo iPhone', 'Preventivi, fatture e cantieri sempre in tasca.', ['gio']);
  const FORUM_URL = 'https://trovaimpresa.com/forum';
  const ctaUrl = daGestionale ? 'https://trovaimpresa.com/gestionale-app.html' : linkPannello;
  const titoloNome = nome ? ', ' + nome : '';

  function pilloleSondaggio() {
    if (!userId) return '';   // senza user_id il bottone non scriverebbe: meglio niente
    const bottoni = SONDAGGIO.map(function (s) {
      const url = 'https://trovaimpresa.com/.netlify/functions/sondaggio'
                + '?u=' + encodeURIComponent(userId)
                + '&r=' + encodeURIComponent(s.v)
                + '&t=' + encodeURIComponent(tipo || '');
      return '<a href="' + url + '" style="display:inline-block;margin:0 3px 6px 0;padding:8px 14px;font-size:14px;'
           + 'font-weight:700;color:#0a2a4d;background:#f0f3f7;border:1px solid #dbe3ec;'
           + 'border-radius:999px;text-decoration:none">' + s.t + '</a>';
    }).join('');
    return '<div style="font-size:14px;font-weight:700;color:#0a2a4d;margin-bottom:8px">'
         + 'Come ci hai conosciuto? Un tocco e basta.</div>' + bottoni;
  }
  const pillole = pilloleSondaggio();

  const htmlNuovo = `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>@media (max-width:480px){.tile{height:auto!important}.nopad{padding:0!important}.col{display:block!important;width:100%!important}.pad{padding-left:14px!important;padding-right:14px!important}.gap{padding:0 0 8px 0!important}.big{font-size:56px!important}}</style></head>
<body style="margin:0;padding:0;background:#e7eef8">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e7eef8;padding:18px 0;font-family:Arial,Helvetica,sans-serif"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:14px;overflow:hidden">

<tr><td align="center" style="padding:16px 24px 6px"><a href="https://trovaimpresa.com"><img src="https://trovaimpresa.com/img/logo-email.png" width="200" alt="TrovaImpresa" style="display:block;border:0;width:200px;max-width:70%;height:auto"></a></td></tr>
<tr><td class="pad" style="padding:6px 24px 14px;text-align:center"><div style="font-size:22px;font-weight:800;color:#0a2a4d">Benvenuto${titoloNome}!</div><div style="font-size:15px;color:#25384d;margin-top:3px">Il tuo account è pronto.</div></td></tr>

<tr><td class="pad" style="padding:0 20px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
  <td class="col gap" width="46%" valign="top" style="padding:0 6px 0 0">
    <table role="presentation" width="100%" height="100%" cellpadding="0" cellspacing="0"><tr><td class="tile" style="height:170px;background:#ff8800;border-radius:16px;padding:22px 16px;text-align:center" valign="middle">
      <div class="big" style="font-size:50px;line-height:1;font-weight:900;color:#0a2a4d">GRATIS</div>
      <div style="font-size:18px;font-weight:800;color:#0a2a4d;margin-top:6px">per sempre</div>
      <div style="font-size:14px;line-height:1.4;color:#0a2a4d;margin-top:10px">Niente scadenze, niente carta, nessun addebito.</div>
    </td></tr></table></td>
  <td class="col nopad" width="54%" valign="top" style="padding:0 0 0 6px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr><td style="background:#0a2a4d;border-radius:14px;padding:12px 14px"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td valign="middle" style="padding-right:12px"><img src="${IMG}icona-sito-bianco.png" width="36" height="36" alt="" style="display:block;border:0"></td><td valign="middle"><div style="font-size:16px;font-weight:800;color:#ffffff">Il sito</div><div style="font-size:13px;line-height:1.35;color:#cfe0f7">Online, con richieste di preventivo.</div></td></tr></table></td></tr>
      <tr><td height="8" style="height:8px;line-height:8px;font-size:8px">&nbsp;</td></tr>
      <tr><td style="background:#0a2a4d;border-radius:14px;padding:12px 14px"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td valign="middle" style="padding-right:12px"><img src="${IMG}icona-gestionale-bianco.png" width="36" height="36" alt="" style="display:block;border:0"></td><td valign="middle"><div style="font-size:16px;font-weight:800;color:#ffffff">Il gestionale</div><div style="font-size:13px;line-height:1.35;color:#cfe0f7">Lavori, clienti, preventivi, fatture.</div></td></tr></table></td></tr>
      <tr><td height="8" style="height:8px;line-height:8px;font-size:8px">&nbsp;</td></tr>
      <tr><td style="background:#e7eef8;border:2px solid #ff8800;border-radius:14px;padding:10px 14px"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td valign="middle" style="padding-right:12px"><img src="${IMG}icona-forum-blu.png" width="36" height="36" alt="" style="display:block;border:0"></td><td valign="middle"><div style="font-size:16px;font-weight:800;color:#0a2a4d">Il forum <span style="background:#ff8800;color:#0a2a4d;font-size:11px;font-weight:800;padding:2px 7px;border-radius:999px;vertical-align:middle">NUOVO</span></div><div style="font-size:13px;line-height:1.35;color:#25384d">Rispondi ai clienti, senza registrarti. <a href="${FORUM_URL}" style="color:#0a2a4d;font-weight:800">Entra &rarr;</a></div></td></tr></table></td></tr>
    </table></td>
</tr></table></td></tr>

<tr><td class="pad" style="padding:12px 20px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="background:#e7eef8;border-radius:16px;padding:18px 16px">
  <div style="font-size:16px;color:#0a2a4d;margin-bottom:12px"><b>Ti manca un solo passo:</b> completa il profilo, bastano pochi minuti.</div>
  <a href="${ctaUrl}" style="display:inline-block;background:#0a2a4d;color:#ffffff;font-size:17px;font-weight:800;text-decoration:none;padding:14px 30px;border-radius:9px">Completa la registrazione &rarr;</a>
</td></tr></table></td></tr>

<tr><td class="pad" style="padding:12px 20px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:#0a2a4d;border-radius:16px;padding:16px 18px">
  <table role="presentation" cellpadding="0" cellspacing="0"><tr>
    <td valign="middle" width="70" style="width:70px;padding-right:14px"><table role="presentation" width="56" cellpadding="0" cellspacing="0" style="width:56px"><tr><td width="56" height="56" align="center" valign="middle" style="width:56px;height:56px;background:#ff8800;border-radius:28px"><img src="${IMG}icona-chat-blu.png" width="32" height="32" alt="" style="display:block;margin:0 auto;border:0"></td></tr></table></td>
    <td valign="middle"><div style="font-size:20px;font-weight:800;color:#ff8800;line-height:1.2">Serve aiuto?</div>
      <div style="font-size:15px;line-height:1.45;color:#ffffff;margin-top:3px">Nel pannello apri <b>&ldquo;Parla con TrovaImpresa&rdquo;</b> e scegli <b>&ldquo;Scrivi a noi&rdquo;</b>. Qualsiasi problema, lo risolviamo noi.</div></td>
  </tr></table>
</td></tr></table></td></tr>

<tr><td class="pad" style="padding:12px 20px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:#e8f1fe;border:2px solid #1877f2;border-radius:16px;padding:16px 18px">
  <div style="font-size:19px;font-weight:800;color:#1877f2;line-height:1.2">Ti trovano anche su Facebook</div>
  <div style="font-size:15px;line-height:1.5;color:#0a2a4d;margin-top:6px">Quando la tua scheda è completa, ti presentiamo sulla pagina Facebook <b>Trova impresa</b>, gratis.</div>
  <div style="font-size:15px;line-height:1.5;color:#0a2a4d;margin-top:6px">Vuoi farti vedere di più? <b>Rispondi a questa email</b> con le foto dei tuoi lavori, la tua locandina o il link del tuo sito: li pubblichiamo noi sulla pagina, gratis.</div>
  <a href="https://www.facebook.com/profile.php?id=61575390415610" style="display:inline-block;margin-top:10px;background:#1877f2;color:#ffffff;font-size:15px;font-weight:800;text-decoration:none;padding:11px 20px;border-radius:9px">Segui la pagina &rarr;</a>
  <a href="https://www.instagram.com/trovaimpresa/" style="display:inline-block;margin-top:10px;margin-left:6px;background:#c13584;color:#ffffff;font-size:15px;font-weight:800;text-decoration:none;padding:11px 20px;border-radius:9px">Instagram &rarr;</a>
</td></tr></table></td></tr>

${appStore}<tr><td class="pad" style="padding:14px 20px 4px;text-align:center">
  ${pillole}
</td></tr>
<tr><td style="padding:12px 20px 0">${require('./lib/avviso-sicurezza')('impresa')}</td></tr>
<tr><td style="padding:6px 20px 16px;text-align:center;font-size:14px;color:#25384d">Il Team di <b>TrovaImpresa</b></td></tr>
<tr><td style="background:#0a2a4d;padding:14px 24px;text-align:center;color:#a9c9f5;font-size:12px;line-height:1.5">&copy; 2026 TrovaImpresa &middot; Rieti (RI) &middot; <a href="mailto:info@trovaimpresa.com" style="color:#a9c9f5">info@trovaimpresa.com</a> &middot; <a href="https://trovaimpresa.com/privacy-policy.html" style="color:#a9c9f5">Privacy</a></td></tr>
</table></td></tr></table></body></html>`;

  /* 11 ott 2026 — benvenuto di chi si iscrive dal GESTIONALE (prodotto separato dal sito):
     niente «sito», niente «forum», niente «gratis». Solo il gestionale. */
  const htmlGest = `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>@media (max-width:480px){.tile{height:auto!important}.nopad{padding:0!important}.col{display:block!important;width:100%!important}.pad{padding-left:14px!important;padding-right:14px!important}.gap{padding:0 0 8px 0!important}.big{font-size:56px!important}.h1{font-size:23px!important}}</style></head><body style="margin:0;padding:0;background:#e7eef8"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e7eef8;padding:18px 0;font-family:Arial,Helvetica,sans-serif"><tr><td align="center"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:14px;overflow:hidden"><tr><td align="center" style="padding:16px 24px 6px"><a href="https://trovaimpresa.com"><img src="${IMG}logo-gestionale.png" width="190" alt="TrovaImpresa" style="display:block;border:0;width:190px;max-width:70%;height:auto"></a></td></tr><tr><td class="pad" style="padding:8px 24px 14px;text-align:center"><div class="h1" style="font-size:26px;line-height:1.2;font-weight:800;color:#0a2a4d">Benvenuto${titoloNome}!</div><div style="font-size:16px;line-height:1.5;color:#25384d;margin-top:6px">Il tuo gestionale è pronto.</div></td></tr><tr><td class="pad" style="padding:0 20px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:#0a2a4d;border-radius:14px;padding:14px 16px"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td valign="middle" style="padding-right:14px"><img src="${IMG}icona-spunta-bianco.png" width="32" height="32" alt="" style="display:block;border:0"></td><td valign="middle"><div style="font-size:17px;font-weight:800;color:#ffffff">Lavori e clienti</div><div style="font-size:14px;line-height:1.35;color:#cfe0f7">Tutto in un posto solo</div></td></tr></table></td></tr><tr><td height="8" style="height:8px;line-height:8px;font-size:8px">&nbsp;</td></tr><tr><td style="background:#0a2a4d;border-radius:14px;padding:14px 16px"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td valign="middle" style="padding-right:14px"><img src="${IMG}icona-spunta-bianco.png" width="32" height="32" alt="" style="display:block;border:0"></td><td valign="middle"><div style="font-size:17px;font-weight:800;color:#ffffff">Preventivi e computo</div><div style="font-size:14px;line-height:1.35;color:#cfe0f7">Pronti da inviare in PDF</div></td></tr></table></td></tr><tr><td height="8" style="height:8px;line-height:8px;font-size:8px">&nbsp;</td></tr><tr><td style="background:#0a2a4d;border-radius:14px;padding:14px 16px"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td valign="middle" style="padding-right:14px"><img src="${IMG}icona-spunta-bianco.png" width="32" height="32" alt="" style="display:block;border:0"></td><td valign="middle"><div style="font-size:17px;font-weight:800;color:#ffffff">Fatture</div><div style="font-size:14px;line-height:1.35;color:#cfe0f7">Scadenze e solleciti</div></td></tr></table></td></tr></table></td></tr><tr><td class="pad" style="padding:12px 20px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="background:#e7eef8;border-radius:16px;padding:18px 16px"><div style="font-size:16px;color:#0a2a4d;margin-bottom:12px"><b>Inizia subito:</b> crea il tuo primo lavoro, bastano pochi minuti.</div><a href="${ctaUrl}" style="display:inline-block;background:#0a2a4d;color:#ffffff;font-size:17px;font-weight:800;text-decoration:none;padding:14px 30px;border-radius:9px">Apri il gestionale &rarr;</a></td></tr></table></td></tr><tr><td class="pad" style="padding:12px 20px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:#0a2a4d;border-radius:16px;padding:16px 18px">
  <table role="presentation" cellpadding="0" cellspacing="0"><tr>
    <td valign="middle" width="70" style="width:70px;padding-right:14px"><table role="presentation" width="56" cellpadding="0" cellspacing="0" style="width:56px"><tr><td width="56" height="56" align="center" valign="middle" style="width:56px;height:56px;background:#ff8800;border-radius:28px"><img src="${IMG}icona-chat-blu.png" width="32" height="32" alt="" style="display:block;margin:0 auto;border:0"></td></tr></table></td>
    <td valign="middle"><div style="font-size:20px;font-weight:800;color:#ff8800;line-height:1.2">Serve aiuto?</div>
      <div style="font-size:15px;line-height:1.45;color:#ffffff;margin-top:3px">Scrivi a <a href="mailto:info@trovaimpresa.com" style="color:#ffffff;font-weight:700">info@trovaimpresa.com</a>. Qualsiasi problema, lo risolviamo noi.</div></td>
  </tr></table>
</td></tr></table></td></tr>

${appStoreGest}<tr><td class="pad" style="padding:14px 20px 4px;text-align:center">
  ${pillole}
</td></tr>
<tr><td style="padding:12px 20px 0">${require('./lib/avviso-sicurezza')('impresa')}</td></tr>
<tr><td style="padding:6px 20px 16px;text-align:center;font-size:14px;color:#25384d">Il Team di <b>TrovaImpresa</b></td></tr>
<tr><td style="background:#0a2a4d;padding:14px 24px;text-align:center;color:#a9c9f5;font-size:12px;line-height:1.5">&copy; 2026 TrovaImpresa Gestionale &middot; Rieti (RI) &middot; <a href="mailto:info@trovaimpresa.com" style="color:#a9c9f5">info@trovaimpresa.com</a> &middot; <a href="https://trovaimpresa.com/privacy-policy.html" style="color:#a9c9f5">Privacy</a></td></tr>
</table></td></tr></table></body></html>`;

  const html = (premium || isCandidato) ? htmlVecchio : (daGestionale ? htmlGest : htmlNuovo);

  try {
    const res = await require('./lib/resend-riserva')('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + process.env.RESEND_API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: 'TrovaImpresa <info@trovaimpresa.com>',
        to: [email],
        reply_to: 'info@trovaimpresa.com',
        subject,
        html
      })
    });

    if (!res.ok) {
      const errBody = await res.text();
      return { statusCode: 500, body: 'Errore Resend: ' + errBody };
    }

    /* 4 nov 2026 — I DOPPIONI. Arif (Roma) si era iscritto due volte, con
       due email diverse: una scheda artigiano piena e una impresa vuota. Poi
       ha scritto →5← volte all'assistenza. Da oggi, a ogni iscrizione nuova,
       si cerca se c'e' gia' qualcuno con lo STESSO TELEFONO (ultime →9← cifre)
       o lo STESSO NOME dell'attivita' (senza spazi e segni). Se si', l'email
       ad Alessio lo dice in rosso. Non blocca niente: avvisa e basta.
       Se il controllo fallisce, l'email parte lo stesso senza avviso. */
    let doppioni = [];
    let ioRiga = null;   // 10 dic 2026: la riga dell'iscritto, per mettere città e telefono nell'email ad Alessio
    if (!premium && SUPABASE_KEY && tipo !== 'candidato') {
      try {
        const h = { 'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + SUPABASE_KEY };
        const r = await fetch(SUPABASE_URL + '/rest/v1/imprese?select=id,email,tipo,nome_attivita,telefono,citta,provincia,partita_iva'
                              + '&or=(is_test.is.null,is_test.eq.false)', { headers: h, signal: AbortSignal.timeout(6000) });
        if (r.ok) {
          const tutte = await r.json();
          const tel = x => String(x || '').replace(/\D/g, '').slice(-9);
          const nom = x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
          const io = tutte.find(x => String(x.email || '').toLowerCase() === String(email).toLowerCase());
          if (io) {
            ioRiga = io;
            const t = tel(io.telefono), n = nom(io.nome_attivita);
            doppioni = tutte.filter(x => x.id !== io.id && (
              (t.length === 9 && tel(x.telefono) === t) ||
              (n.length >= 3 && nom(x.nome_attivita) === n)
            )).slice(0, 5);
          }
        }
      } catch (e) {
        console.warn('[benvenuto] controllo doppioni non riuscito:', e && e.message);
      }
    }
    const escD = x => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const bloccoDoppioni = doppioni.length
      ? '<div style="border:2px solid #b42318;background:#fef3f2;border-radius:10px;padding:12px 16px;margin:12px 0">'
        + '<p style="margin:0 0 6px;color:#b42318;font-weight:700">⚠️ Forse è un doppione. C\'è già:</p>'
        + doppioni.map(x => '<p style="margin:4px 0">• <a href="https://trovaimpresa.com/profilo-impresa?id=' + x.id + '">'
            + escD(x.nome_attivita || 'senza nome') + '</a> — ' + escD(x.tipo || '—') + ' — ' + escD(x.email) + ' (id ' + x.id + ')</p>').join('')
        + '</div>'
      : '';

    // Notifica admin: avvisa info@trovaimpresa.com di ogni nuova iscrizione/upgrade.
    const vecchio = !premium && iscrittoIl && !isNaN(iscrittoIl) && (Date.now() - iscrittoIl.getTime()) > 3 * 24 * 3600 * 1000;
    const dataIscr = vecchio ? iscrittoIl.toLocaleDateString('it-IT', { timeZone: 'Europe/Rome' }) : '';
    try {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + process.env.RESEND_API_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: 'TrovaImpresa <info@trovaimpresa.com>',
          to: ['info@trovaimpresa.com'],
          subject: (doppioni.length ? '⚠️ DOPPIONE? ' : '') + (premium ? '⭐ Ha attivato il Gestionale: '
                   : (vecchio ? '👋 Primo accesso (già iscritto): '
                   : (daGestionale ? '🔔 Nuova iscrizione dal gestionale: ' : '🔔 Nuova iscrizione: ')))
                   + (nome || 'senza nome') + ' (' + (tipo || 'n/d') + ')'
                   + (vecchio ? ' — iscritto il ' + dataIscr : ''),
          html: '<h2>' + (premium ? 'Ha attivato il Gestionale' : (vecchio ? 'Primo accesso di un iscritto' : 'Nuova iscrizione')) + ' su TrovaImpresa</h2>'
                + bloccoDoppioni
                + (vecchio ? '<p><strong>Iscritto il:</strong> ' + dataIscr + ' (non è un iscritto nuovo: è entrato per la prima volta)</p>' : '')
                + '<p><strong>Nome:</strong> ' + (nome || '—') + '</p>'
                + '<p><strong>Email:</strong> ' + email + '</p>'
                + '<p><strong>Tipo:</strong> ' + (tipo || '—') + '</p>'
                + (ioRiga ? '<p><strong>Città:</strong> ' + escD(ioRiga.citta || '—') + (ioRiga.provincia ? ' (' + escD(ioRiga.provincia) + ')' : '') + '</p>'
                  + '<p><strong>Telefono:</strong> ' + escD(ioRiga.telefono || '—') + '</p>'
                  + (ioRiga.partita_iva ? '<p><strong>P.IVA:</strong> ' + escD(ioRiga.partita_iva) + '</p>' : '')
                  + '<p><a href="https://trovaimpresa.com/profilo-impresa?id=' + ioRiga.id + '">Apri la scheda</a> · <a href="https://trovaimpresa.com/admin.html#avvisi">Avvisi nel pannello</a></p>' : '')
                + (premium ? '<p><strong>Gestionale:</strong> sì</p>' : '')
                + (daGestionale && !premium ? '<p><strong>Da:</strong> gestionale (la scheda sul sito resta spenta)</p>' : '')
        })
      });
    } catch (e) {
      // notifica admin fallita: ignorata di proposito
    }

    return { statusCode: 200, body: 'OK' };
  } catch (err) {
    return { statusCode: 500, body: 'Errore: ' + err.message };
  }
};
