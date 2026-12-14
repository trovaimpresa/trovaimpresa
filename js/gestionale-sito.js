/* =====================================================================
   gestionale-sito.js — IL GESTIONALE DEL SITO (1 dicembre 2026)
   «Gestionale TrovaImpresa Alessio»: solo per il fondatore, voce per voce,
   con scritto per chi serve ogni voce.

   ⛔ NON e' un gestionale nuovo: legge e scrive LE STESSE tabelle del
      gestionale normale, nel reparto «TrovaImpresa» (gest_mestieri.nome).
      Quello che c'e' di la' si vede qui, e viceversa.
   VOCI
     casa  Da fare oggi             riassunto di tutte le voci
     fatt  Fatture ai clienti       gest_fatture (reparto) + coda fatture_pubblicita
     spazi Spazi venduti            annunci_pubblicitari (pagato)
     acq   Acquisti e abbonamenti   gest_fornitori + gest_fatture_fornitori + gest_foto
                                    (spesa_id) · «Manda a Lucia» (manda-lucia.js)
                                    e «Scarica il pacchetto» (zip nel browser)
     f24   F24 e bollo              bollo da 2 € delle fatture emesse, per trimestre
     fam   Spese di famiglia        sito_spese_famiglia (per la dichiarazione, Per Lucia)
     doc   Documenti                gest_foto tipo doc_azienda + gest_scadenze (documento_id)
     az    Dati azienda             gest_azienda (gli stessi del gestionale)
   1 dic 2026 (sera): la pagina basta da sola, niente porte verso
   gestionale-app.html. Fattura a mano: netlify/functions/fattura-a-mano.js
   (stessa coda e stessi conti della pubblicita'). PDF: sdi.js azione «pdf».
   ⛔ Elenchi: in cima le ULTIME cose salvate.
   ⛔ Domande: tiChiedi/tiAvviso (js/ti-finestra.js), mai confirm/alert.
   ⛔ Regole fiscali: NON se ne inventano. Il modello F24 lo manda Lucia
      ogni trimestre (risposta del 1 dic, docs/da-confermare-al-commercialista.md).
   ===================================================================== */
(function () {
  'use strict';
  var SU = 'https://nacvrsgkyfavykxjxszu.supabase.co';
  var SK = 'sb_publishable_TnPNRwYVQu3IlwY4GpZsUg_okv0sI0R';
  var FONDATORI = ['pintoalessio@icloud.com', 'info@trovaimpresa.com'];
  var BUCKET = 'gestionale-foto';
  var SOGLIA_BOLLO = 77.47;
  var PROV = { italia: 'Italia', europa: 'Europa', fuori: 'Fuori Europa' };
  var PROV_CL = { italia: 't-it', europa: 't-ue', fuori: 't-fuori' };
  /* i fornitori che Alessio usa davvero: la provenienza e' solo una proposta,
     si cambia col clic (fa fede la ricevuta). Anthropic: da scegliere. */
  var SOLITI = [
    ['Anthropic', ''], ['Supabase', 'fuori'], ['Netlify', 'fuori'], ['Stripe', 'europa'],
    ['Openapi', 'italia'], ['Facebook (Meta)', 'europa'], ['Resend', 'fuori'],
    ['Aruba', 'italia'], ['Cloudflare', 'fuori']
  ];

  var sb = null, uid = null, emailUtente = '', tok = '';
  var REP = null;           /* id del reparto «TrovaImpresa» */
  var D = {};               /* i dati letti */
  var voceOra = 'casa';
  var main = document.getElementById('main');
  /* js/gest-fisco-tasse.js (i conti delle tasse, gli stessi del gestionale)
     chiede todayStr(): qui la da' questa pagina */
  if (typeof window.todayStr !== 'function') window.todayStr = function () { return oggi(); };

  /* ---------- piccoli attrezzi ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function cent(n) { return Math.round((+n || 0) * 100); }
  /* 2 dic 2026: il punto delle migliaia anche a 4 cifre («6.089,47», non «6089,47»):
     toLocaleString in italiano lo salta sotto i 10.000 */
  function eur(n) { var c = cent(n), neg = c < 0; c = Math.abs(c); return (neg ? '-' : '') + String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + String(c % 100).padStart(2, '0') + ' €'; }
  var MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  function dIt(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? (+m[3]) + ' ' + MESI[+m[2] - 1].slice(0, 3) + ' ' + m[1] : ''; }
  function oggi() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
  function giorniA(s) { if (!s) return null; return Math.round((new Date(s + 'T12:00:00') - new Date(oggi() + 'T12:00:00')) / 86400000); }
  function ultimoGiorno(a, m) { return new Date(a, m, 0).getDate(); }   /* m 1-12 */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function chiedi(t, o) { return window.tiChiedi ? window.tiChiedi(t, o) : Promise.resolve(window.confirm(t)); }
  function avvisa(t) { return window.tiAvviso ? window.tiAvviso(t) : Promise.resolve(); }
  function perchi(cl, t) { return '<span class="perchi ' + cl + '">' + t + '</span>'; }
  function badge(id, n) { var e = document.getElementById('n-' + id); if (e) e.textContent = n ? String(n) : ''; }

  /* ---------- l'entrata ---------- */
  function schermo(html) { main.innerHTML = '<div class="cent"><div class="box">' + html + '</div></div>'; }
  async function avvio() {
    if (!window.supabase) return setTimeout(avvio, 150);
    sb = window.supabase.createClient(SU, SK);
    var s = await sb.auth.getSession();
    var ses = s && s.data && s.data.session;
    if (!ses) {
      schermo('<h2>Entra prima nel gestionale</h2><p>Accedi con <b>info@trovaimpresa.com</b>, poi riapri questa pagina dal pannello admin.</p><p style="margin-top:16px"><a class="btn" href="/login-impresa.html?redirect=gestionale">Accedi</a></p>');
      return;
    }
    uid = ses.user.id; emailUtente = String(ses.user.email || '').toLowerCase(); tok = ses.access_token;
    if (FONDATORI.indexOf(emailUtente) < 0) { schermo('<h2>Questa pagina è solo per il fondatore</h2><p>Sei entrato come ' + esc(emailUtente) + '.</p>'); return; }
    sb.auth.onAuthStateChange(function (_e, x) { if (x && x.access_token) tok = x.access_token; });
    var r = await sb.from('gest_mestieri').select('id,nome').eq('user_id', uid).is('eliminato_il', null);
    var rep = (r.data || []).find(function (x) { return String(x.nome || '').trim().toLowerCase() === 'trovaimpresa'; });
    if (!rep) { schermo('<h2>Manca il reparto «TrovaImpresa»</h2><p>Nel gestionale completo crea un reparto che si chiama esattamente <b>TrovaImpresa</b>.</p>'); return; }
    REP = rep.id;
    document.querySelectorAll('.voce').forEach(function (b) { b.addEventListener('click', function () { vai(b.dataset.v); }); });
    var v = (location.hash || '').replace('#', '');
    await carica();
    vai(['casa', 'fatt', 'entr', 'spazi', 'acq', 'fam', 'f24', 'doc', 'note', 'az'].indexOf(v) >= 0 ? v : 'casa');
  }

  /* ---------- lettura di tutto ---------- */
  async function carica() {
    var anno = new Date().getFullYear();
    var q = await Promise.all([
      sb.from('gest_fatture').select('id,anno,numero,tipo,data,stato,data_pagata,cli_nome,cli_piva,cli_cod_fiscale,cli_indirizzo,cli_cap,cli_citta,cli_prov,cli_sdi,cli_pec,bollo,sdi_uuid,sdi_stato,sdi_esito,sdi_ambiente,sdi_aggiornata_il,sdi_inviata_il,created_at').eq('user_id', uid).eq('mestiere_id', REP).is('eliminato_il', null).order('created_at', { ascending: false }).limit(300),
      sb.from('gest_fatture_totali').select('fattura_id,totale_documento').eq('user_id', uid).eq('mestiere_id', REP),
      sb.from('fatture_pubblicita').select('id,impresa_id,centesimi,pagato_il,stato,fattura_id,errore,creata_il,dati_cliente,descrizione').order('creata_il', { ascending: false }).limit(200),
      sb.from('annunci_pubblicitari').select('id,spazio_id,citta,impresa_id,prezzo,data_inizio,data_fine,stato,rinnovo_auto,disdetto_il,created_at').eq('stato', 'pagato').order('created_at', { ascending: false }),
      sb.from('gest_fornitori').select('id,nome,piva,provenienza').eq('user_id', uid).eq('mestiere_id', REP).is('eliminato_il', null),
      sb.from('gest_fatture_fornitori').select('id,fornitore_id,numero,data,importo,note,pagata_con,abbonamento,mandata_lucia_il,created_at,da_controllare,arrivata_email').eq('user_id', uid).eq('mestiere_id', REP).is('eliminato_il', null).order('data', { ascending: false }).order('created_at', { ascending: false }).limit(500),
      sb.from('gest_foto').select('id,spesa_id,storage_path,nome_file').eq('user_id', uid).not('spesa_id', 'is', null).is('eliminato_il', null),
      sb.from('gest_fatture_ricevute').select('id,fornitore_nome,numero,data,importo,ambiente,ricevuta_il,vista,sbloccata').eq('user_id', uid).order('ricevuta_il', { ascending: false }).limit(200),
      sb.from('gest_foto').select('id,nome_file,categoria,scadenza,storage_path,created_at').eq('user_id', uid).eq('tipo', 'doc_azienda').is('eliminato_il', null).order('created_at', { ascending: false }),
      sb.from('sito_impostazioni').select('chiave,valore'),
      sb.from('sito_spese_famiglia').select('id,data,categoria,chi,importo,note,storage_path,nome_file,mandata_lucia_il,created_at').eq('user_id', uid).is('eliminato_il', null).order('data', { ascending: false }).order('created_at', { ascending: false }).limit(1000),
      sb.from('gest_azienda').select('*').eq('user_id', uid).maybeSingle(),
      /* 1 dic 2026 — «Quanto mettere da parte»: il profilo di Tasse e fisco e
         le fatture PAGATE di TUTTI i reparti (le tasse sono della partita IVA,
         non del reparto: come js/gest-fisco-tasse.js ftCarica) */
      sb.from('gest_fisco_profilo').select('*').eq('user_id', uid).maybeSingle(),
      sb.from('gest_fatture').select('id,numero,anno,stato,data,data_pagata,cli_nome,cassa_tipo,spese,spese_regime,bollo').eq('user_id', uid).eq('stato', 'pagata').is('eliminato_il', null).gte('data', (anno - 1) + '-01-01'),
      /* 1 dic 2026 — «Manda a Lucia» automatico (lucia-mese.js): l'ultimo mese del registro */
      sb.from('sito_lucia_invii').select('mese,stato,origine,esito,mandato_il,aggiornato_il').order('mese', { ascending: false }).limit(3),
      sb.from('sito_note').select('id,titolo,testo,ricorda_il,fatta,created_at').eq('user_id', uid).is('eliminato_il', null).order('created_at', { ascending: false }).limit(500),
      /* 2 dic 2026 — i bolli da 2 € di TUTTE le fatture emesse (il bollo e'
         della partita IVA, non del reparto), dall'anno scorso: cosi' a gennaio
         si vede ancora il 4° trimestre da pagare */
      sb.from('gest_fatture').select('id,numero,data,bollo').eq('user_id', uid).gt('bollo', 0).not('numero', 'is', null).is('eliminato_il', null).gte('data', (anno - 1) + '-01-01'),
      /* 9 dic 2026 — i trimestri del bollo gia' pagati con l'F24 («L'ho pagato») */
      sb.from('bolli_pagati').select('anno,trimestre,pagato_il')
    ]);
    D.fatture = q[0].data || [];
    D.tot = {}; (q[1].data || []).forEach(function (t) { D.tot[t.fattura_id] = t.totale_documento; });
    D.coda = q[2].data || [];
    D.spazi = q[3].data || [];
    D.forn = {}; (q[4].data || []).forEach(function (f) { D.forn[f.id] = f; });
    D.spese = q[5].data || [];
    /* in cima le ULTIME: per data, poi per quando e' stata scritta */
    D.spese.sort(function (x, y) { return String(y.data || '').localeCompare(String(x.data || '')) || String(y.created_at || '').localeCompare(String(x.created_at || '')); });
    D.ric = {}; (q[6].data || []).forEach(function (f) { (D.ric[f.spesa_id] = D.ric[f.spesa_id] || []).push(f); });
    D.sdi = q[7].data || [];
    D.doc = q[8].data || [];
    D.imp = {}; (q[9].data || []).forEach(function (x) { D.imp[x.chiave] = x.valore; });
    D.fam = q[10].data || [];
    D.az = q[11].error ? null : (q[11].data || {});
    D.fisco = q[12].error ? null : (q[12].data || null);
    D.incF = q[13].data || [];
    D.luciaReg = q[14].error ? [] : (q[14].data || []);
    D.note = q[15].error ? [] : (q[15].data || []);   /* 2 dic: note e promemoria */
    D.bolliTutti = typeof ftBolli === 'function' ? ftBolli(q[16].data || []) : {};
    /* 9 dic 2026: un trimestre segnato «pagato» non e' piu' una scadenza:
       D.bolli (quello che va alle scadenze) lo ha a zero, D.bolliTutti no. */
    D.bPag = {}; (q[17].error ? [] : (q[17].data || [])).forEach(function (r) { D.bPag[r.anno + '-' + r.trimestre] = r.pagato_il; });
    D.bolli = {};
    Object.keys(D.bolliTutti).forEach(function (k) {
      var x = D.bolliTutti[k] || {};
      D.bolli[k] = D.bPag[k] ? Object.assign({}, x, { eur: 0, n: 0 }) : x;
    });
    D.incT = {};
    if (D.incF.length) {
      var rt = await sb.from('gest_fatture_totali').select('fattura_id,imponibile,cassa').in('fattura_id', D.incF.map(function (f) { return f.id; }));
      (rt.data || []).forEach(function (t) { D.incT[t.fattura_id] = t; });
    }
    /* i nomi delle imprese che hanno comprato (coda + spazi) */
    var ids = {}; D.coda.concat(D.spazi).forEach(function (x) { if (x.impresa_id) ids[x.impresa_id] = 1; });
    D.imprese = {};
    var lista = Object.keys(ids);
    if (lista.length) {
      var ri = await sb.from('imprese').select('id,nome,citta').in('id', lista);
      (ri.data || []).forEach(function (i) { D.imprese[i.id] = i; });
    }
    /* SDI vero o di prova? lo dice la funzione sdi (azione «ambiente») */
    /* SDI vero o di prova: si chiede UNA volta, non a ogni salvataggio (2 dic) */
    if (D.ambiente === undefined) try {
      var ra = await fetch('/.netlify/functions/sdi', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ azione: 'ambiente', access_token: tok }) });
      var ja = await ra.json(); D.ambiente = ja && ja.ambiente || null;
    } catch (e) { D.ambiente = null; }
    if (D.ambiente === undefined) D.ambiente = null;
    /* 14 dic 2026 — «Entrate sul conto»: i bonifici di Stripe (soldi del sito) */
    if (D.bonifici === undefined || D.bonificiErr) await caricaBonifici();
    D.anno = anno;
    conta();
  }

  /* ---------- i numeri rossi del menu ---------- */
  function scartate() { return D.fatture.filter(function (f) { return f.sdi_stato === 'scartata'; }); }
  function codaAperta() { return D.coda.filter(function (c) { return c.stato !== 'inviata'; }); }
  function spazioScade(s) { var g = giorniA(s.data_fine); return !s.rinnovo_auto && g != null && g <= 14; }
  function speseSenzaRic() { return D.spese.filter(function (s) { return !D.ric[s.id]; }); }
  /* 1 dic 2026: spese arrivate per email con qualcosa di incerto (spese-email-background.js) */
  function speseDaControllare() { return D.spese.filter(function (s) { return s.da_controllare; }); }
  /* «Manda a Lucia» automatico: la riga dell'esito (1 dic 2026) */
  function giornoLocale(t) { var d = new Date(t); if (isNaN(d)) return ''; d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
  function luciaUltimo() { return D.luciaReg && D.luciaReg[0] || null; }
  function luciaKo() { var u = luciaUltimo(); return !D.imp.lucia_email || !!(u && ['senza_email', 'quota', 'errore'].indexOf(u.stato) >= 0); }
  function nomeMese(m) { var p = String(m || '').split('-'); return p.length === 2 ? cap(MESI[+p[1] - 1]) + ' ' + p[0] : m; }
  function luciaRighe() {
    var h = '';
    if (!D.imp.lucia_email) h += '<p class="rosso">Manca l\'email di Lucia: il 1° del mese non parte niente</p>';
    var u = luciaUltimo(); if (!u) return h;
    var nm = nomeMese(u.mese);
    if (u.stato === 'mandato') h += '<p class="verde">' + nm + ': mandato a Lucia il ' + dIt(giornoLocale(u.mandato_il || u.aggiornato_il)) + (u.origine === 'a_mano' ? ' (a mano)' : '') + '</p>';
    else if (u.stato === 'vuoto') h += '<p>' + nm + ': niente da mandare</p>';
    else if (u.stato === 'in_corso') h += '<p>' + nm + ': in partenza</p>';
    else h += '<p class="rosso">' + nm + ': non mandato a Lucia' + (u.stato === 'senza_email' ? '' : ' · ' + esc(u.esito || '')) + '</p>';
    return h;
  }
  function conta() {
    var nf = codaAperta().length + scartate().length + (D.ambiente === 'test' ? 1 : 0);
    var ns = D.spazi.filter(spazioScade).length;
    var na = speseSenzaRic().length + speseDaControllare().length + (luciaKo() ? 1 : 0);
    var nd = D.doc.filter(function (d) { var g = giorniA(d.scadenza); return g != null && g <= 30; }).length;
    var nfa = D.fam.filter(function (x) { return !x.storage_path; }).length;
    var nsdi = D.sdi.filter(function (x) { return !x.vista; }).length;
    var nn = noteDaFare().length;
    badge('fatt', nf); badge('spazi', ns); badge('acq', na + nsdi); badge('doc', nd); badge('fam', nfa); badge('note', nn);
    var nb = bolliDaPagare().filter(function (x) { var g = giorniA(x.entro); return g != null && g <= 15; }).length;
    badge('f24', nb);
    badge('casa', nf + ns + na + nsdi + nd + nfa + nn + nb);
  }

  /* ---------- navigazione ---------- */
  function vai(v) {
    voceOra = v;
    document.querySelectorAll('.voce').forEach(function (b) { b.classList.toggle('on', b.dataset.v === v); });
    if (history.replaceState) history.replaceState(null, '', '#' + v);
    ({ casa: vCasa, fatt: vFatt, entr: vEntr, spazi: vSpazi, acq: vAcq, fam: vFam, f24: vF24, doc: vDoc, note: vNote, az: vAz })[v]();
    window.scrollTo(0, 0);
  }

  /* ---------- DA FARE OGGI ---------- */
  function vCasa() {
    var ca = codaAperta(), att = D.spazi.length, sca = D.spazi.filter(spazioScade), sr = speseSenzaRic();
    var meseScorso = periodoMese(-1);
    var regMs = (D.luciaReg || []).filter(function (x) { return x.mese === meseScorso.da.slice(0, 7); })[0];
    var nonMandate = regMs ? 0 : D.spese.filter(function (s) { return s.data >= meseScorso.da && s.data <= meseScorso.a && !s.mandata_lucia_il; }).length;
    var bp = bolliDaPagare()[0];
    var docVic = D.doc.filter(function (d) { var g = giorniA(d.scadenza); return g != null && g <= 30; });
    var h = '<h1>Da fare oggi</h1><div style="height:18px"></div>';
    if (D.ambiente === 'test') h += '<div class="avviso err">Le fatture vanno allo SDI di PROVA: non valgono. Su Netlify va messo l\'indirizzo vero di Openapi.</div>';
    h += htmlScadenze();
    h += '<div class="griglia">';
    h += box('fatt', 'Fatture ai clienti', perchi('p-cli', 'Per i clienti'),
      (scartate().length ? '<p class="rosso">' + scartate().length + (scartate().length === 1 ? ' fattura scartata dallo SDI: correggi e rimanda' : ' fatture scartate dallo SDI: correggi e rimanda') + '</p>' : '')
      + (ca.length ? '<p class="rosso">' + ca.length + (ca.length === 1 ? ' fattura da sistemare' : ' fatture da sistemare') + '</p>' + ca.slice(0, 2).map(function (c) { return '<p>' + esc(nomeImp(c.impresa_id)) + ' · ' + eur(c.centesimi / 100) + ' · ' + statoCoda(c.stato) + '</p>'; }).join('')
        : scartate().length ? ''
        : '<p class="verde">Tutto a posto</p>') + (function () { var n = D.fatture.filter(function (f) { return f.numero && String(f.data || '').slice(0, 4) === String(D.anno); }).length; return '<p>' + n + (n === 1 ? ' fattura' : ' fatture') + ' nel ' + D.anno + '</p>'; })());
    h += boxEntrate();
    h += box('spazi', 'Spazi venduti', perchi('p-te', 'Per te'),
      '<p>' + att + (att === 1 ? ' spazio attivo' : ' spazi attivi') + '</p>' + (sca.length ? '<p class="rosso">' + sca.length + ' scade presto senza rinnovo</p>' : (att ? '<p class="verde">Nessuno in scadenza</p>' : '')));
    var dc = speseDaControllare().length;
    h += box('acq', 'Acquisti e abbonamenti', perchi('p-lucia', 'Per Lucia'),
      (dc ? '<p class="rosso">' + dc + (dc === 1 ? ' spesa arrivata per email da controllare' : ' spese arrivate per email da controllare') + '</p>' : '')
      + (sr.length ? '<p class="rosso">' + sr.length + (sr.length === 1 ? ' ricevuta da caricare' : ' ricevute da caricare') + '</p>' : (D.spese.length ? '<p class="verde">Ricevute tutte caricate</p>' : '<p>Ancora nessuna spesa</p>'))
      + luciaRighe()
      + (nonMandate ? '<p>' + cap(MESI[meseScorso.m - 1]) + ': non ancora mandato a Lucia</p>' : ''));
    var famNo = D.fam.filter(function (x) { return !x.storage_path; }).length;
    h += box('fam', 'Spese di famiglia', perchi('p-lucia', 'Per Lucia · dichiarazione'),
      (famNo ? '<p class="rosso">' + famNo + (famNo === 1 ? ' ricevuta da caricare' : ' ricevute da caricare') + '</p>' : '')
      + '<p>' + D.fam.length + (D.fam.length === 1 ? ' spesa' : ' spese') + ' salvate</p>');
    h += box('f24', 'F24 e bollo', perchi('p-stato', 'Per lo Stato'),
      (function () { var S = salvadanaio(); return S && S.ok ? '<p>Da parte per le tasse: <b>' + eur(S.adesso) + '</b> (' + S.su100 + ' € ogni 100 incassati)</p>' : ''; })()
      + (function () { var C = contoAnno(); return C.stato === 'vicino' ? '<p class="giallo">Ti avvicini alla soglia del forfettario</p>' : C.stato === 'sopra' || C.stato === 'fuori' ? '<p class="rosso">Soglia del forfettario superata: chiama Lucia</p>' : ''; })()
      + (bp ? '<p' + (giorniA(bp.entro) <= 15 ? ' class="rosso"' : '') + '>Bollo da pagare: <b>' + eur(bp.euro) + '</b> entro il ' + dIt(bp.entro) + '</p>' : '<p>Nessun bollo da pagare</p>'));
    h += box('doc', 'Documenti', perchi('p-te', 'Per te'),
      '<p>' + D.doc.length + (D.doc.length === 1 ? ' documento' : ' documenti') + '</p>' + (docVic.length ? '<p class="rosso">' + docVic.length + ' in scadenza entro 30 giorni</p>' : '<p>Nessuna scadenza vicina</p>'));
    var ndf = noteDaFare();
    h += box('note', 'Note e promemoria', perchi('p-te', 'Per te'),
      (ndf.length ? '<p class="rosso">' + ndf.length + (ndf.length === 1 ? ' promemoria per oggi' : ' promemoria per oggi') + '</p>' + ndf.slice(0, 2).map(function (n) { return '<p>' + esc(n.titolo) + '</p>'; }).join('') : '')
      + '<p>' + D.note.length + (D.note.length === 1 ? ' nota' : ' note') + '</p>');
    main.innerHTML = h + '</div>';
    main.querySelectorAll('[data-vai]').forEach(function (b) { b.addEventListener('click', function () { vai(b.dataset.vai); }); });
  }
  /* ---------- PROSSIME SCADENZE (2 dic 2026) ----------
     Tutto quello che ha una data, in UNA lista, in ordine di giorno:
     tasse, contributi e bollo (ftScadenze di js/gest-fisco-tasse.js: le
     regole stanno li', qui non se ne scrivono), documenti che scadono,
     promemoria delle note, spazi venduti che finiscono senza rinnovo.
     Si vedono i prossimi 60 giorni; se non c'e' niente, la prossima. */
  var SCAD_GIORNI = 60;
  function scadenzeTutte() {
    var l = [], o = oggi();
    var p = D.fisco;
    if (p && typeof ftScadenze === 'function' && typeof ftStima === 'function') {
      var S = salvadanaio(), st = S && S.st ? S.st : ftStima(p, 0);
      try {
        ftScadenze(p, st, { bollo: D.bolli }, true).forEach(function (x) {
          var euro = x.imp != null && +x.imp > 0 ? cent(x.imp) / 100 : null;
          if (/^Bollo/.test(x.cosa) && !euro) return;   /* il bollo solo se ci sono fatture col bollo */
          l.push({ d: x.d, cosa: x.cosa, euro: euro, vai: 'f24' });
        });
      } catch (e) {}
    } else {
      bolliDaPagare().forEach(function (b) { l.push({ d: b.entro, cosa: 'Bollo delle fatture', euro: b.euro, vai: 'f24' }); });
    }
    D.doc.forEach(function (d) { if (d.scadenza && d.scadenza >= o) l.push({ d: d.scadenza, cosa: 'Scade: ' + (d.nome_file || 'documento'), euro: null, vai: 'doc' }); });
    (D.note || []).forEach(function (n) { if (n.ricorda_il && !n.fatta) l.push({ d: n.ricorda_il < o ? o : n.ricorda_il, cosa: n.titolo, euro: null, vai: 'note', gia: n.ricorda_il <= o, tardi: n.ricorda_il < o }); });
    D.spazi.forEach(function (s) { if (spazioScade(s) && s.data_fine >= o) l.push({ d: s.data_fine, cosa: 'Finisce lo spazio di ' + nomeImp(s.impresa_id) + (s.citta ? ' a ' + s.citta : ''), euro: null, vai: 'spazi' }); });
    return l.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
  }
  function htmlScadenze() {
    var tutte = scadenzeTutte();
    var vicine = tutte.filter(function (x) { return giorniA(x.d) <= SCAD_GIORNI; });
    var h = '<div class="box scad" style="cursor:default;margin-bottom:18px"><h2>Prossime scadenze</h2>';
    if (!vicine.length) {
      h += '<p style="margin:8px 0 0">Niente nei prossimi ' + SCAD_GIORNI + ' giorni.' + (tutte[0] ? ' La prossima: <b>' + dIt(tutte[0].d) + '</b> · ' + esc(tutte[0].cosa) : '') + '</p>';
      return h + '</div>';
    }
    h += vicine.map(function (x) {
      var g = giorniA(x.d), rossa = x.gia || g <= 15;
      var quando = x.tardi ? 'Da fare' : x.gia || g === 0 ? 'Oggi' : g === 1 ? 'Domani' : dIt(x.d);
      return '<button type="button" class="scad-riga" data-vai="' + x.vai + '"><span class="scad-d' + (rossa ? ' rosso' : '') + '">' + quando + '</span><span class="scad-c">' + esc(x.cosa) + '</span><span class="scad-e">' + (x.euro ? eur(x.euro) : '') + '</span></button>';
    }).join('');
    return h + '</div>';
  }
  function box(v, tit, pc, corpo) { return '<button type="button" class="box" data-vai="' + v + '"><h2>' + tit + '</h2>' + pc + corpo + '</button>'; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function nomeImp(id) { var i = D.imprese[id]; return i ? (i.nome || ('Impresa ' + id)) : ('Impresa ' + id); }
  function statoCoda(s) { return s === 'attesa_dati' ? 'aspetta i dati del cliente' : s === 'errore' ? 'errore, da guardare' : s === 'da_fare' ? 'si fa da sola fra poco' : s; }

  /* ---------- FATTURE AI CLIENTI ---------- */
  var BTN_P = 'style="min-height:42px;padding:6px 14px;font-size:16px"';
  function vFatt() {
    var h = '<h1>Fatture ai clienti</h1>' + perchi('p-cli', 'Per i clienti');
    if (D.ambiente === 'test') h += '<div class="avviso err">Le fatture vanno allo SDI di PROVA: non valgono. Su Netlify va messo l\'indirizzo vero di Openapi.</div>';
    h += '<div class="barra"><button type="button" class="btn" id="fa-nuova">+ Nuova fattura</button></div><div id="fa-modulo"></div>';
    var ca = codaAperta();
    if (ca.length) {
      h += '<div class="mese">Da sistemare</div>';
      h += ca.map(function (c) {
        var chi = c.dati_cliente && c.dati_cliente.denominazione ? c.dati_cliente.denominazione : nomeImp(c.impresa_id);
        return '<div class="riga"><div class="chi"><b>' + esc(chi) + '</b><small>Pagato il ' + dIt(String(c.pagato_il || '').slice(0, 10)) + ' · ' + (c.descrizione ? esc(c.descrizione) : 'pubblicità') + '</small></div>'
          + '<span class="tag ' + (c.stato === 'errore' ? 't-no' : 't-att') + '">' + esc(statoCoda(c.stato)) + '</span><div class="soldi">' + eur(c.centesimi / 100) + '</div>'
          + (c.stato === 'attesa_dati' || c.stato === 'errore' ? '<button type="button" class="btn b2" ' + BTN_P + ' data-coda="' + esc(c.id) + '">Scrivi tu i dati</button>' : '') + '</div>';
      }).join('');
    }
    h += '<div class="mese">Fatte</div>';
    if (!D.fatture.length) h += '<div class="vuoto">Ancora nessuna fattura. Si fanno da sole a ogni pagamento della pubblicità.</div>';
    h += D.fatture.map(function (f) {
      var sdi = f.sdi_stato ? (/consegn|accett|inviat/i.test(f.sdi_stato) ? 't-ok' : /scart|error/i.test(f.sdi_stato) ? 't-no' : 't-att') : 't-grigio';
      var pag = !f.numero ? '' : (f.stato === 'pagata' ? '<span class="tag t-ok">Pagata</span>' : '<span class="tag t-att">Da incassare</span>');
      /* 8 dic 2026: scartata dallo SDI → il motivo e «Correggi e rimanda» (entro 5 giorni, stesso numero) */
      var scartata = f.sdi_stato === 'scartata';
      var bott = (scartata ? '<button type="button" class="btn" ' + BTN_P + ' data-fcorr="' + esc(f.id) + '">Correggi e rimanda</button>' : '')
        + (f.sdi_uuid ? '<button type="button" class="btn b2" ' + BTN_P + ' data-fpdf="' + esc(f.id) + '">PDF</button>' : '')
        + (f.numero && f.stato !== 'pagata' && f.tipo !== 'nota_credito' ? '<button type="button" class="btn b2" ' + BTN_P + ' data-fpag="' + esc(f.id) + '">Segna pagata</button>' : '');
      return '<div class="riga"><div class="chi"><b>' + (f.numero ? 'N. ' + f.numero + '/' + f.anno + ' · ' : 'Bozza · ') + esc(f.cli_nome || '—') + '</b><small>' + dIt(f.data) + (f.bollo > 0 ? ' · con bollo 2 €' : '') + '</small>'
        + (scartata && f.sdi_esito ? '<small style="display:block;color:var(--err);font-weight:700">Perché: ' + esc(f.sdi_esito) + '</small>' : '') + '</div>'
        + pag + '<span class="tag ' + sdi + '">' + (f.sdi_stato ? 'SDI: ' + esc(f.sdi_stato) : 'Non inviata allo SDI') + (f.sdi_ambiente === 'test' ? ' (prova)' : '') + '</span>'
        + '<div class="soldi">' + (D.tot[f.id] != null ? eur(D.tot[f.id]) : '') + '</div>' + bott + '</div>';
    }).join('');
    main.innerHTML = h;
    document.getElementById('fa-nuova').addEventListener('click', function () { moduloFattura(null); });
    main.querySelectorAll('[data-coda]').forEach(function (b) { b.addEventListener('click', function () { moduloFattura(D.coda.find(function (c) { return String(c.id) === b.dataset.coda; })); }); });
    main.querySelectorAll('[data-fpdf]').forEach(function (b) { b.addEventListener('click', function () { pdfFattura(b.dataset.fpdf, b); }); });
    main.querySelectorAll('[data-fcorr]').forEach(function (b) { b.addEventListener('click', function () { moduloFattura(null, D.fatture.find(function (f) { return String(f.id) === b.dataset.fcorr; })); }); });
    main.querySelectorAll('[data-fpag]').forEach(function (b) { b.addEventListener('click', function () { segnaPagata(b.dataset.fpag); }); });
  }
  /* il file arriva in base64 dalle funzioni: si scarica col nome giusto */
  function scaricaB64(nome, tipo, b64) {
    var bin = atob(b64), arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([arr], { type: tipo })); a.download = nome;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  async function sdiChiama(corpo) {
    try {
      var r = await fetch('/.netlify/functions/sdi', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ access_token: tok }, corpo)) });
      var j = await r.json().catch(function () { return {}; });
      if (!r.ok || j.error) return { error: (j && j.error) || 'Non risponde: riprova fra poco.', codice: j && j.codice };
      return j;
    } catch (e) { return { error: 'Non risponde: controlla la connessione.' }; }
  }
  async function conBottone(btn, testo, fn) {
    var old = btn.textContent; btn.disabled = true; btn.textContent = testo;
    try { return await fn(); } finally { btn.disabled = false; btn.textContent = old; }
  }
  async function pdfFattura(id, btn) {
    var r = await conBottone(btn, 'Preparo…', function () { return sdiChiama({ azione: 'pdf', fattura_id: id }); });
    if (r.error) { await avvisa(r.error); return; }
    scaricaB64(r.nome, r.tipo, r.base64);
  }
  async function segnaPagata(id) {
    var f = D.fatture.find(function (x) { return String(x.id) === String(id); }); if (!f) return;
    if (!(await chiedi('La fattura N. ' + f.numero + '/' + f.anno + ' di ' + (f.cli_nome || '') + ' è stata pagata oggi?', { si: 'Sì, pagata', no: 'No' }))) return;
    var r = await sb.from('gest_fatture').update({ stato: 'pagata', data_pagata: oggi() }).eq('id', id).eq('user_id', uid).select('id');
    if (r.error || !r.data || !r.data.length) { await avvisa('Non si è salvata. Riprova.'); return; }
    await carica(); vFatt();
  }

  /* il modulo: fattura nuova (c = null) oppure i dati di un incasso fermo (c = riga della coda)
     oppure (8 dic 2026) fx = fattura SCARTATA dallo SDI da correggere e rimandare */
  function moduloFattura(c, fx) {
    var box = document.getElementById('fa-modulo'); if (!box) return;
    var d = (c && c.dati_cliente) || {};
    if (fx) {
      var cq = D.coda.find(function (x) { return String(x.fattura_id) === String(fx.id); });
      var em = cq && cq.dati_cliente && cq.dati_cliente.email;
      d = { tipo: fx.cli_piva ? 'piva' : 'privato', denominazione: fx.cli_nome, partita_iva: fx.cli_piva, codice_fiscale: fx.cli_cod_fiscale,
        indirizzo: fx.cli_indirizzo, cap: fx.cli_cap, comune: fx.cli_citta, provincia: fx.cli_prov,
        codice_sdi: fx.cli_sdi && fx.cli_sdi !== '0000000' ? fx.cli_sdi : '', pec: fx.cli_pec, email: em || '' };
      c = { correggi: fx };
    }
    var corr = c && c.correggi;
    var st = { tipo: d.tipo === 'privato' ? 'privato' : 'piva', modo: 'bonifico' };
    var C = function (id, lab, val, ph, extra) { return '<div class="campo" id="' + id + '-box"><label for="' + id + '">' + lab + '</label><input id="' + id + '" value="' + esc(val || '') + '" placeholder="' + esc(ph || '') + '"' + (extra || '') + '><div class="err-campo" id="' + id + '-e"></div></div>'; };
    box.innerHTML = '<div class="modulo"><h2>' + (corr ? 'Correggi i dati del cliente · Fattura N. ' + corr.numero + '/' + corr.anno : c ? 'I dati per la fattura di ' + esc(nomeImp(c.impresa_id)) + ' · ' + eur(c.centesimi / 100) : 'Nuova fattura') + '</h2>'
      + (corr ? '<div class="avviso err" style="margin-bottom:14px">Lo SDI l\'ha scartata. ' + (corr.sdi_esito ? 'Perché: ' + esc(corr.sdi_esito) + '. ' : '') + 'Cambia il dato sbagliato: riparte con lo stesso numero e la stessa data.</div>' : '')
      + '<div class="cols">'
      + '<div class="campo"><label>Il cliente è</label><div class="scelte" id="fa-tipo"><button type="button" data-t="piva">Ditta con partita IVA</button><button type="button" data-t="privato">Privato</button></div></div>'
      + C('fa-nome', 'Nome o ragione sociale', d.denominazione, 'Es. Edilizia Bianchi Srl')
      + C('fa-piva', 'Partita IVA', d.partita_iva, '11 cifre', ' inputmode="numeric" maxlength="13"')
      + C('fa-cf', 'Codice fiscale', d.codice_fiscale, 'Per il privato: obbligatorio', ' maxlength="16" style="text-transform:uppercase"')
      + C('fa-ind', 'Via e numero', d.indirizzo, 'Es. Via Roma 10')
      + '<div class="campo"><label for="fa-cap">CAP · Città · Provincia</label><div style="display:grid;grid-template-columns:1fr 2fr 1fr;gap:8px"><input id="fa-cap" value="' + esc(d.cap || '') + '" placeholder="00100" inputmode="numeric" maxlength="5"><input id="fa-citta" value="' + esc(d.comune || '') + '" placeholder="Roma"><input id="fa-prov" value="' + esc(d.provincia || '') + '" placeholder="RM" maxlength="2" style="text-transform:uppercase"></div><div class="err-campo" id="fa-cap-e"></div></div>'
      + C('fa-sdi', 'Codice destinatario (facoltativo)', d.codice_sdi, '7 caratteri', ' maxlength="7" style="text-transform:uppercase"')
      + C('fa-pec', 'PEC (facoltativa)', d.pec, 'nome@pec.it', ' type="email"')
      + C('fa-email', 'Email per mandargli il PDF (facoltativa)', d.email, 'nome@ditta.it', ' type="email" inputmode="email"')
      + (c ? '' : C('fa-desc', 'Cosa fatturi', '', 'Es. Spazio pubblicitario a Roma, dicembre 2026')
        + C('fa-euro', 'Quanto ha pagato il cliente (euro)', '', 'Es. 150,00', ' inputmode="decimal"')
        + '<div class="campo"><label for="fa-data">Pagato il</label><input id="fa-data" type="date" value="' + oggi() + '" max="' + oggi() + '"><div class="err-campo" id="fa-data-e"></div></div>'
        + '<div class="campo"><label>Come ha pagato</label><div class="scelte" id="fa-modo"><button type="button" data-m="bonifico">Bonifico</button><button type="button" data-m="carta">Carta</button></div></div>')
      + '</div>'
      + (c ? '' : '<div class="avviso info" style="margin-top:16px">Come per la pubblicità: sopra 77,47 € il bollo da 2 € sta dentro quello che ha pagato. Il numero lo dà il gestionale, poi parte da sola allo SDI.</div>')
      + '<div class="err-campo" id="fa-e" style="margin-top:10px"></div>'
      + '<div class="az"><button type="button" class="btn b2" id="fa-annulla">Annulla</button><button type="button" class="btn" id="fa-salva">' + (corr ? 'Salva e rimanda allo SDI' : c ? 'Salva e fai la fattura' : 'Fai la fattura') + '</button></div></div>';
    function segna() {
      box.querySelectorAll('#fa-tipo button').forEach(function (b) { b.classList.toggle('on', b.dataset.t === st.tipo); });
      box.querySelectorAll('#fa-modo button').forEach(function (b) { b.classList.toggle('on', b.dataset.m === st.modo); });
      document.getElementById('fa-piva-box').style.display = st.tipo === 'piva' ? '' : 'none';
    }
    segna();
    box.querySelectorAll('#fa-tipo button').forEach(function (b) { b.onclick = function () { st.tipo = b.dataset.t; segna(); }; });
    box.querySelectorAll('#fa-modo button').forEach(function (b) { b.onclick = function () { st.modo = b.dataset.m; segna(); }; });
    pulisciErrori(box);
    ctrAttacca('fattura', box, {
      regole: function (L) { return CtrRegole.cliente(L, { perSdi: true, scegliAzienda: 'in «Il cliente è» scegli «Ditta con partita IVA»' }).concat(c ? [] : CtrRegole.incasso(L)); },
      mappa: { 'c-nome': 'fa-nome', 'c-piva': 'fa-piva', 'c-cf': 'fa-cf', 'c-ind': 'fa-ind', 'c-cap': 'fa-cap', 'c-citta': 'fa-citta', 'c-prov': 'fa-prov',
        'c-sdi': 'fa-sdi', 'c-pec': 'fa-pec', 'c-email': 'fa-email', desc: 'fa-desc', euro: 'fa-euro', data: 'fa-data' },
      tipo: function () { return st.tipo === 'piva' ? 'azienda' : 'privato'; }, ai: !c, subito: !!c });
    document.getElementById('fa-annulla').onclick = function () { box.innerHTML = ''; };
    document.getElementById('fa-salva').onclick = function () { salvaFattura(c, st, this); };
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    document.getElementById('fa-nome').focus();
  }
  async function salvaFattura(c, st, btn) {
    var v = function (id) { var e = document.getElementById(id); return e ? e.value.trim() : ''; };
    var ok = true;
    function e(id, t) { var x = document.getElementById(id); if (x) x.textContent = t; if (t) ok = false; }
    ['fa-nome-e', 'fa-piva-e', 'fa-cf-e', 'fa-ind-e', 'fa-cap-e', 'fa-sdi-e', 'fa-pec-e', 'fa-email-e', 'fa-desc-e', 'fa-euro-e', 'fa-data-e', 'fa-e'].forEach(function (id) { e(id, ''); });
    ok = true;
    var cli = { tipo: st.tipo, denominazione: v('fa-nome'), partita_iva: v('fa-piva').replace(/\s/g, ''), codice_fiscale: v('fa-cf').toUpperCase().replace(/\s/g, ''),
      indirizzo: v('fa-ind'), cap: v('fa-cap'), comune: v('fa-citta'), provincia: v('fa-prov').toUpperCase(), codice_sdi: v('fa-sdi').toUpperCase(), pec: v('fa-pec'), email: v('fa-email') };
    var mail = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
    if (!cli.denominazione) e('fa-nome-e', 'Scrivi il nome del cliente.');
    if (st.tipo === 'piva' && !/^(IT)?\d{11}$/i.test(cli.partita_iva)) e('fa-piva-e', 'La partita IVA ha 11 cifre.');
    if (st.tipo === 'privato' && !/^[A-Z0-9]{16}$/.test(cli.codice_fiscale)) e('fa-cf-e', 'Il codice fiscale ha 16 caratteri.');
    if (cli.codice_fiscale && !/^([A-Z0-9]{16}|\d{11})$/.test(cli.codice_fiscale)) e('fa-cf-e', 'Il codice fiscale ha 16 caratteri (o 11 cifre per una ditta).');
    if (!cli.indirizzo) e('fa-ind-e', 'Scrivi la via.');
    if (!/^\d{5}$/.test(cli.cap) || !cli.comune) e('fa-cap-e', 'Scrivi CAP (5 cifre) e città.');
    if (cli.codice_sdi && cli.codice_sdi.length !== 7) e('fa-sdi-e', 'Il codice destinatario ha 7 caratteri.');
    if (cli.pec && !mail.test(cli.pec)) e('fa-pec-e', 'La PEC non è giusta.');
    if (cli.email && !mail.test(cli.email)) e('fa-email-e', 'L\'email non è giusta.');
    var corpo = { cliente: cli };
    if (c && c.correggi) { corpo.azione = 'correggi'; corpo.fattura_id = c.correggi.id; }
    else if (c) { corpo.azione = 'dati'; corpo.coda_id = c.id; }
    else {
      var euro = leggiEuro(v('fa-euro')), data = v('fa-data');
      if (!v('fa-desc')) e('fa-desc-e', 'Scrivi cosa fatturi.');
      if (!(euro > 0)) e('fa-euro-e', 'Scrivi quanto ha pagato, es. 150,00');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || data > oggi()) e('fa-data-e', 'Scegli il giorno del pagamento (non nel futuro).');
      corpo.azione = 'nuova'; corpo.descrizione = v('fa-desc'); corpo.centesimi = cent(euro); corpo.pagato_il = data; corpo.modo = st.modo;
    }
    if (!ok) { ctrBlocco('fattura'); return; }
    if (c && c.correggi && !(await chiedi('Rimando la fattura N. ' + c.correggi.numero + '/' + c.correggi.anno + ' allo SDI coi dati nuovi di ' + cli.denominazione + '?\nStesso numero e stessa data. Al cliente arriva il PDF corretto.', { si: 'Sì, rimandala', no: 'No, controllo' }))) return;
    if (!c && !(await chiedi('Faccio la fattura a ' + cli.denominazione + ' per ' + eur(corpo.centesimi / 100) + '?\nParte allo SDI e non si può cancellare: si corregge solo con una nota di credito.', { si: 'Sì, falla', no: 'No, controllo' }))) return;
    var r = await conBottone(btn, 'Preparo…', async function () {
      try {
        var x = await fetch('/.netlify/functions/fattura-a-mano', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify(corpo) });
        var j = await x.json().catch(function () { return {}; });
        return x.ok && j.ok ? j : { error: (j && j.error) || 'Non è partita. Riprova fra poco.' };
      } catch (er) { return { error: 'Non è partita: controlla la connessione.' }; }
    });
    if (r.error) { e('fa-e', r.error); return; }
    await avvisa(c && c.correggi ? 'Fatto. La fattura riparte allo SDI coi dati nuovi: fra qualche minuto vedi la risposta nella lista.' : 'Fatto. La fattura si prepara da sola e va allo SDI: fra un minuto la vedi in «Fatte».');
    await carica(); vFatt();
    setTimeout(async function () { if (voceOra === 'fatt') { await carica(); if (voceOra === 'fatt') vFatt(); } }, 20000);
  }

  /* ---------- SPAZI VENDUTI ---------- */
  function vSpazi() {
    var h = '<h1>Spazi venduti</h1>' + perchi('p-te', 'Per te');
    if (!D.spazi.length) h += '<div class="vuoto">Nessuno spazio attivo in questo momento.</div>';
    h += D.spazi.map(function (s) {
      var g = giorniA(s.data_fine), rin = s.rinnovo_auto && !s.disdetto_il;
      var tag = rin ? '<span class="tag t-ok">Si rinnova da solo il ' + dIt(s.data_fine) + '</span>'
        : (g != null && g <= 14 ? '<span class="tag t-no">Scade il ' + dIt(s.data_fine) + '</span>' : '<span class="tag t-grigio">Scade il ' + dIt(s.data_fine) + '</span>');
      return '<div class="riga"><div class="chi"><b>' + esc(nomeImp(s.impresa_id)) + '</b><small>' + esc(s.citta || '') + ' · ' + esc(s.spazio_id || '') + ' · dal ' + dIt(s.data_inizio) + '</small></div>'
        + tag + '<div class="soldi">' + (s.prezzo != null ? eur(s.prezzo) + '<small style="font-size:14px;font-weight:600"> /mese</small>' : '') + '</div></div>';
    }).join('');
    main.innerHTML = h;
  }

  /* ---------- ENTRATE SUL CONTO (14 dic 2026) ----------
     Sul conto Crédit Agricole arrivano lo stipendio E i bonifici di Stripe.
     I bonifici di Stripe sono i soldi di TrovaImpresa: qui si contano a parte,
     cosi' non si mischiano. Li legge netlify/functions/stripe-bonifici.js. */
  async function caricaBonifici() {
    try {
      var r = await fetch('/.netlify/functions/stripe-bonifici', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ access_token: tok }) });
      var j = await r.json().catch(function () { return {}; });
      if (!r.ok || !j.ok) { D.bonifici = []; D.bonificiErr = (j && j.error) || 'Stripe non risponde: riprova fra poco.'; return; }
      D.bonifici = (j.bonifici || []).slice().sort(function (x, y) { return String(y.arrivo).localeCompare(String(x.arrivo)); });
      D.bonificiErr = '';
    } catch (e) { D.bonifici = []; D.bonificiErr = 'Stripe non risponde: controlla la connessione.'; }
  }
  function bonValido(b) { return b.stato === 'paid' || b.stato === 'in_transit' || b.stato === 'pending'; }
  function bonConto(b) {
    if (b.vecchio) return 'Conto Finom (chiuso)';
    return (b.banca ? String(b.banca).toLowerCase().replace(/(^|\s)\S/g, function (x) { return x.toUpperCase(); }) : 'Conto') + (b.ultime4 ? ' ••••' + b.ultime4 : '');
  }
  function bonSomma(fn) { return (D.bonifici || []).filter(function (b) { return bonValido(b) && fn(b); }).reduce(function (t, b) { return t + cent(b.euro); }, 0) / 100; }
  function boxEntrate() {
    var anno = String(D.anno || new Date().getFullYear()), mese = oggi().slice(0, 7);
    var tAnno = bonSomma(function (b) { return !b.vecchio && b.arrivo.slice(0, 4) === anno; });
    var tMese = bonSomma(function (b) { return !b.vecchio && b.arrivo.slice(0, 7) === mese; });
    return box('entr', 'Entrate sul conto', perchi('p-te', 'Per te'),
      D.bonificiErr ? '<p class="rosso">Stripe non risponde</p>'
        : '<p>Da TrovaImpresa nel ' + anno + ': <b>' + eur(tAnno) + '</b></p><p>Questo mese: <b>' + eur(tMese) + '</b></p>');
  }
  function vEntr() {
    var anno = String(D.anno || new Date().getFullYear()), mese = oggi().slice(0, 7);
    var h = '<h1>Entrate sul conto</h1>' + perchi('p-te', 'Per te');
    if (D.bonificiErr) {
      h += '<div class="avviso err">' + esc(D.bonificiErr) + '</div><div class="barra"><button type="button" class="btn b2" id="bo-riprova">Riprova</button></div>';
      main.innerHTML = h;
      document.getElementById('bo-riprova').onclick = async function () { var t = this; t.disabled = true; await caricaBonifici(); if (voceOra === 'entr') vEntr(); };
      return;
    }
    var L = D.bonifici || [];
    var tAnno = bonSomma(function (b) { return !b.vecchio && b.arrivo.slice(0, 4) === anno; });
    var tMese = bonSomma(function (b) { return !b.vecchio && b.arrivo.slice(0, 7) === mese; });
    var tVecchio = bonSomma(function (b) { return b.vecchio && b.arrivo.slice(0, 4) === anno; });
    h += '<div class="box" style="cursor:default;margin-bottom:22px"><h2>Soldi di TrovaImpresa arrivati sul conto</h2>'
      + '<div class="salva-due" style="margin-top:14px"><div class="salva-ora"><small>Nel ' + anno + '</small><b>' + eur(tAnno) + '</b></div>'
      + '<div><small>' + cap(MESI[+mese.slice(5) - 1]) + '</small><b>' + eur(tMese) + '</b></div></div>'
      + '<p style="margin-top:14px">Tutto il resto che entra sul conto è lo stipendio.</p>'
      + (tVecchio ? '<p style="color:var(--testo-2)">Altri ' + eur(tVecchio) + ' nel ' + anno + ' erano arrivati sul conto Finom (chiuso).</p>' : '')
      + '</div>';
    if (!L.length) { main.innerHTML = h + '<div class="vuoto">Ancora nessun bonifico da Stripe.</div>'; return; }
    var gruppi = [], ultimo = '';
    L.forEach(function (b) { var m = b.arrivo.slice(0, 7); if (m !== ultimo) { gruppi.push({ m: m, r: [] }); ultimo = m; } gruppi[gruppi.length - 1].r.push(b); });
    gruppi.forEach(function (g) {
      var tot = g.r.filter(bonValido).reduce(function (t, b) { return t + cent(b.euro); }, 0) / 100;
      h += '<div class="mese">' + nomeMese(g.m) + ' · ' + eur(tot) + '</div>';
      h += g.r.map(function (b) {
        var tag = b.stato === 'paid' ? '<span class="tag t-ok">Arrivato</span>'
          : bonValido(b) ? '<span class="tag t-att">In arrivo</span>'
          : '<span class="tag t-no">Non arrivato</span>';
        return '<div class="riga' + (bonValido(b) ? '' : ' riga-rossa') + '"><div class="chi"><b>Bonifico Stripe</b><small>' + esc(bonConto(b)) + ' · ' + dIt(b.arrivo) + '</small></div>'
          + tag + '<div class="soldi">' + eur(b.euro) + '</div></div>';
      }).join('');
    });
    main.innerHTML = h;
  }

  /* ---------- ACQUISTI E ABBONAMENTI ---------- */
  function periodoMese(sposta) {
    var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + (sposta || 0));
    var a = d.getFullYear(), m = d.getMonth() + 1;
    return { m: m, anno: a, da: a + '-' + pad(m) + '-01', a: a + '-' + pad(m) + '-' + pad(ultimoGiorno(a, m)), nome: MESI[m - 1] };
  }
  function periodoTrim(sposta) {
    var d = new Date(); var t = Math.floor(d.getMonth() / 3) + (sposta || 0), a = d.getFullYear();
    while (t < 0) { t += 4; a--; }
    var m1 = t * 3 + 1, m3 = m1 + 2;
    return { t: t + 1, anno: a, da: a + '-' + pad(m1) + '-01', a: a + '-' + pad(m3) + '-' + pad(ultimoGiorno(a, m3)), nome: MESI[m1 - 1] + '–' + MESI[m3 - 1] };
  }
  /* 2 dic 2026: «tutto l'anno» = l'anno scorso a gennaio e febbraio (quando
     Lucia prepara la dichiarazione), poi l'anno in corso */
  function periodoAnno() {
    var a = D.anno - (+oggi().slice(5, 7) <= 2 ? 1 : 0);
    return { anno: a, da: a + '-01-01', a: a + '-12-31', nome: 'tutto il' };
  }
  /* ---------- filtro di Acquisti (2 dic 2026): anno + cerca ----------
     Il filtro cambia solo l'elenco, non i conti in alto. */
  var FA = { anno: '', cerca: '' };
  function speseFiltrate() {
    var c = FA.cerca.trim().toLowerCase();
    return D.spese.filter(function (s) {
      if (FA.anno && String(s.data || '').slice(0, 4) !== FA.anno) return false;
      if (!c) return true;
      var f = D.forn[s.fornitore_id] || {};
      return [f.nome, s.note, s.numero, s.pagata_con, String(s.importo || '').replace('.', ',')].join(' ').toLowerCase().indexOf(c) >= 0;
    });
  }
  function htmlElencoSpese() {
    var l = speseFiltrate(), h = '';
    if (D.spese.length && !l.length) return '<div class="vuoto">Nessuna spesa trovata.</div>';
    var gruppi = {}, ordine = [];
    l.forEach(function (s) { var k = String(s.data || '').slice(0, 7); if (!gruppi[k]) { gruppi[k] = []; ordine.push(k); } gruppi[k].push(s); });
    ordine.forEach(function (k) {
      var g = gruppi[k], tot = g.reduce(function (t, s) { return t + cent(s.importo); }, 0) / 100;
      var mm = /^(\d{4})-(\d{2})/.exec(k);
      h += '<div class="mese">' + (mm ? cap(MESI[+mm[2] - 1]) + ' ' + mm[1] : 'Senza data') + ' · ' + g.length + (g.length === 1 ? ' spesa' : ' spese') + ' · ' + eur(tot) + '</div>';
      h += g.map(rigaSpesa).join('');
    });
    if (FA.anno || FA.cerca.trim()) {
      var t = l.reduce(function (x, s) { return x + cent(s.importo); }, 0) / 100;
      h = '<p style="margin:14px 0 0;font-weight:700">' + l.length + (l.length === 1 ? ' spesa' : ' spese') + ' · ' + eur(t) + '</p>' + h;
    }
    return h;
  }
  function legaElencoSpese(dove) {
    dove.querySelectorAll('[data-spesa]').forEach(function (b) { b.addEventListener('click', function () { moduloSpesa(D.spese.find(function (s) { return s.id === b.dataset.spesa; })); }); });
    dove.querySelectorAll('[data-apri]').forEach(function (b) { b.addEventListener('click', function () { apriFile(b.dataset.apri); }); });
  }
  function vAcq(apriModulo) {
    var ms = periodoMese(-1), ts = periodoTrim(-1);
    var h = '<h1>Acquisti e abbonamenti</h1>' + perchi('p-lucia', 'Per Lucia');
    h += '<div class="barra"><button type="button" class="btn" id="acq-nuova">+ Aggiungi una spesa</button>'
      + '<button type="button" class="btn b2" data-lucia="mese">Manda a Lucia: ' + ms.nome + '</button>'
      + '<button type="button" class="btn b2" data-lucia="trim">Manda a Lucia: ' + ts.nome + '</button>'
      + '<button type="button" class="btn b2" data-lucia="anno">Manda a Lucia: tutto il ' + periodoAnno().anno + '</button></div>';
    h += '<div id="acq-modulo"></div>';
    var ndc = speseDaControllare().length;
    if (ndc) h += '<div class="avviso err" style="margin-bottom:14px">' + ndc + (ndc === 1 ? ' spesa arrivata per email da controllare' : ' spese arrivate per email da controllare') + '</div>';
    h += '<p style="margin:0 0 6px;color:var(--testo-2);font-size:16px">Email di Lucia: <b id="lucia-em">' + (D.imp.lucia_email ? esc(D.imp.lucia_email) : 'non ancora scritta') + '</b> · <button type="button" class="btn b2" style="min-height:38px;padding:4px 12px;font-size:15px" id="lucia-cambia">' + (D.imp.lucia_email ? 'Cambia' : 'Scrivila') + '</button></p>';
    h += '<p style="margin:0 0 6px;color:var(--testo-2);font-size:16px">Il 1° di ogni mese il mese prima parte da solo, con copia a te.</p>' + luciaRighe().replace(/<p class="(rosso|verde)">/g, '<p class="$1" style="margin:0 0 6px;font-size:16px">').replace(/<p>/g, '<p style="margin:0 0 6px;font-size:16px">');
    h += htmlAbbonamenti();
    if (!D.spese.length && !D.sdi.length) h += '<div class="vuoto" style="margin-top:16px">Ancora nessuna spesa. Premi «+ Aggiungi una spesa» e carica la ricevuta (foto o PDF).</div>';
    /* raggruppate per mese, le ultime in cima; sopra il filtro (anno + cerca) */
    if (D.spese.length) {
      var anni = []; D.spese.forEach(function (s) { var y = String(s.data || '').slice(0, 4); if (y && anni.indexOf(y) < 0) anni.push(y); });
      anni.sort().reverse();
      h += '<div class="filtro-spese"><div class="scelte" id="fs-anno"><button type="button" data-a="">Tutte</button>' + anni.map(function (y) { return '<button type="button" data-a="' + y + '">' + y + '</button>'; }).join('') + '</div>'
        + '<input id="fs-cerca" type="search" placeholder="Cerca: fornitore, nota, importo" value="' + esc(FA.cerca) + '" aria-label="Cerca nelle spese"></div>';
    }
    h += '<div id="elenco-spese">' + htmlElencoSpese() + '</div>';
    if (D.sdi.length) {
      h += '<div class="mese">Fatture elettroniche arrivate dallo SDI (fornitori italiani)</div>';
      h += D.sdi.map(function (x) {
        return '<div class="riga"><div class="chi"><b>' + esc(x.fornitore_nome || '—') + '</b><small>' + dIt(x.data) + ' · n. ' + esc(x.numero || '') + '</small></div>'
          + (x.vista ? '<span class="tag t-grigio">Vista</span>' : '<span class="tag t-no">Nuova</span>') + '<span class="tag t-it">Italia</span><div class="soldi">' + eur(x.importo) + '</div>'
          + '<button type="button" class="btn b2" ' + BTN_P + ' data-ric="' + esc(x.id) + '" data-fmt="pdf">PDF</button>'
          + '<button type="button" class="btn b2" ' + BTN_P + ' data-ric="' + esc(x.id) + '" data-fmt="xml">XML</button>'
          + (x.vista ? '' : '<button type="button" class="btn b2" ' + BTN_P + ' data-ricvista="' + esc(x.id) + '">Segna vista</button>') + '</div>';
      }).join('');
    }
    main.innerHTML = h;
    document.getElementById('acq-nuova').addEventListener('click', function () { moduloSpesa(null); });
    document.getElementById('lucia-cambia').addEventListener('click', scriviLucia);
    main.querySelectorAll('[data-lucia]').forEach(function (b) { b.addEventListener('click', function () { mandaLucia(b.dataset.lucia === 'mese' ? periodoMese(-1) : b.dataset.lucia === 'anno' ? periodoAnno() : periodoTrim(-1), b); }); });
    legaElencoSpese(main);
    var ridisegna = function () { var el = document.getElementById('elenco-spese'); if (!el) return; el.innerHTML = htmlElencoSpese(); legaElencoSpese(el); };
    var segnaAnno = function () { main.querySelectorAll('#fs-anno button').forEach(function (b) { b.classList.toggle('on', b.dataset.a === FA.anno); }); };
    segnaAnno();
    main.querySelectorAll('#fs-anno button').forEach(function (b) { b.addEventListener('click', function () { FA.anno = b.dataset.a; segnaAnno(); ridisegna(); }); });
    var fc = document.getElementById('fs-cerca'); if (fc) fc.addEventListener('input', function () { FA.cerca = fc.value; ridisegna(); });
    main.querySelectorAll('[data-ric]').forEach(function (b) { b.addEventListener('click', function () { fileRicevuta(b.dataset.ric, b.dataset.fmt, b); }); });
    main.querySelectorAll('[data-ricvista]').forEach(function (b) { b.addEventListener('click', function () { vistaRicevuta(b.dataset.ricvista, b); }); });
    if (apriModulo) moduloSpesa(apriModulo === true ? null : apriModulo);
  }
  /* ---------- QUANTO COSTA IL SITO AL MESE (2 dic 2026) ----------
     Le spese segnate «abbonamento» degli ultimi 3 mesi interi, fornitore
     per fornitore (in cima i piu' cari). In alto: il totale diviso 3.
     Niente medie inventate: un abbonamento annuale pagato in questi 3 mesi
     pesa tutto qui, ed e' giusto vederlo. Chi non paga da piu' di 45 giorni
     si vede grigio: forse e' disdetto. */
  function abbonamenti() {
    var inizio = periodoMese(-3).da, fine = periodoMese(-1).a, per = {};
    D.spese.forEach(function (s) {
      if (!s.abbonamento || !s.data || s.data < inizio) return;
      var k = s.fornitore_id || '?', x = per[k] || (per[k] = { forn: k, tot: 0, n: 0, ultimo: '' });
      if (s.data > x.ultimo) x.ultimo = s.data;
      if (s.data <= fine) { x.tot += cent(s.importo); x.n++; }
    });
    var l = Object.keys(per).map(function (k) { var x = per[k]; x.tot = x.tot / 100; x.vecchio = giorniA(x.ultimo) < -45; return x; })
      .filter(function (x) { return x.tot > 0; }).sort(function (a, b) { return b.tot - a.tot; });
    var tot = l.reduce(function (t, x) { return t + cent(x.tot); }, 0) / 100;
    return { l: l, tot: tot, mese: Math.round(cent(tot) / 3) / 100, nome: MESI[+inizio.slice(5, 7) - 1] + '–' + MESI[+fine.slice(5, 7) - 1] };
  }
  function htmlAbbonamenti() {
    var A = abbonamenti(); if (!A.l.length) return '';
    var h = '<div class="box" style="cursor:default;margin:16px 0 8px"><h2>Quanto costa il sito al mese</h2>'
      + '<div class="salva-grande" style="margin:8px 0 4px">Circa <b class="salva-n">' + eur(A.mese) + '</b> al mese</div>'
      + '<p style="margin:0 0 12px;color:var(--testo-2)">Abbonamenti di ' + A.nome + ': ' + eur(A.tot) + ' in tutto</p>';
    h += '<table class="trim">' + A.l.map(function (x) {
      var f = D.forn[x.forn] || {};
      return '<tr' + (x.vecchio ? ' style="color:var(--testo-2)"' : '') + '><td><b>' + esc(f.nome || '—') + '</b><br><small style="font-size:15px;color:var(--testo-2)">' + x.n + (x.n === 1 ? ' pagamento' : ' pagamenti') + ' · l\'ultimo il ' + dIt(x.ultimo) + (x.vecchio ? ' · disdetto?' : '') + '</small></td><td style="white-space:nowrap;text-align:right"><b>' + eur(x.tot) + '</b></td></tr>';
    }).join('') + '</table>';
    return h + '</div>';
  }
  function rigaSpesa(s) {
    var f = D.forn[s.fornitore_id] || {}, r = D.ric[s.id];
    var prov = f.provenienza ? '<span class="tag ' + PROV_CL[f.provenienza] + '">' + PROV[f.provenienza] + '</span>' : '<span class="tag t-no">Provenienza?</span>';
    var ric = r ? '<button type="button" class="tag t-ok" style="border:none;cursor:pointer" data-apri="' + esc(r[0].storage_path) + '">Ricevuta ✓</button>' : '<span class="tag t-no">Manca la ricevuta</span>';
    var luc = (s.da_controllare ? '<span class="tag t-no">Da controllare</span>' : '') + (s.arrivata_email ? '<span class="tag t-grigio">Arrivata per email</span>' : '') + (s.mandata_lucia_il ? '<span class="tag t-grigio">Mandata a Lucia</span>' : '');
    var sotto = [dIt(s.data), s.pagata_con, s.abbonamento ? 'abbonamento' : '', s.note].filter(Boolean).map(esc).join(' · ');
    return '<div class="riga' + (s.da_controllare ? ' riga-rossa' : '') + '"><div class="chi"><b>' + esc(f.nome || '—') + '</b><small>' + sotto + '</small></div>' + prov + ric + luc
      + '<div class="soldi">' + (s.importo == null ? '<span class="rosso">? €</span>' : eur(s.importo)) + '</div><button type="button" class="btn ' + (s.da_controllare ? '' : 'b2') + '" style="min-height:42px;padding:6px 14px;font-size:16px" data-spesa="' + s.id + '">' + (s.da_controllare ? 'Controlla' : 'Modifica') + '</button></div>';
  }

  /* le fatture arrivate dallo SDI: PDF/XML (sdi.js «ric_file») e «vista» */
  async function fileRicevuta(id, fmt, btn) {
    var r = await conBottone(btn, 'Preparo…', async function () {
      var x = await sdiChiama({ azione: 'ric_file', ricevuta_id: id, formato: fmt === 'xml' ? 'xml' : 'pdf' });
      if (x.codice === 'da_sbloccare') {
        var sb1 = await sdiChiama({ azione: 'ric_sblocca', ricevuta_id: id });
        if (sb1.error) return sb1;
        x = await sdiChiama({ azione: 'ric_file', ricevuta_id: id, formato: fmt === 'xml' ? 'xml' : 'pdf' });
      }
      return x;
    });
    if (r.error) { await avvisa(r.error); return; }
    scaricaB64(r.nome, r.tipo, r.base64);
    var x = D.sdi.find(function (y) { return String(y.id) === String(id); });
    if (x && !x.vista) { await sdiChiama({ azione: 'ric_vista', ricevuta_id: id }); x.vista = true; conta(); if (voceOra === 'acq') vAcq(); }
  }
  async function vistaRicevuta(id, btn) {
    var r = await conBottone(btn, '…', function () { return sdiChiama({ azione: 'ric_vista', ricevuta_id: id }); });
    if (r.error) { await avvisa(r.error); return; }
    var x = D.sdi.find(function (y) { return String(y.id) === String(id); }); if (x) x.vista = true;
    conta(); vAcq();
  }

  /* il modulo: nuova spesa o modifica */
  function moduloSpesa(s) {
    var box = document.getElementById('acq-modulo'); if (!box) return;
    var f = s ? (D.forn[s.fornitore_id] || {}) : {};
    var st = { prov: f.provenienza || '', con: s ? (s.pagata_con || '') : 'Carta Crédit Agricole', abb: s ? !!s.abbonamento : true, file: null };
    var nomi = Object.keys(D.forn).map(function (k) { return D.forn[k].nome; });
    SOLITI.forEach(function (x) { if (nomi.indexOf(x[0]) < 0) nomi.push(x[0]); });
    var daC = s && s.da_controllare;
    var cosa = daC ? ((/da controllare: ([^·]+)/.exec(s.note || '') || [, ''])[1].trim()) : '';
    box.innerHTML = '<div class="modulo"><h2>' + (daC ? 'Controlla la spesa arrivata per email' : s ? 'Modifica la spesa' : 'Nuova spesa') + '</h2>'
      + (daC ? '<div class="avviso err" style="margin:0 0 14px">Guarda la ricevuta e controlla' + (cosa ? ': <b>' + esc(cosa) + '</b>' : ' i dati') + '. Poi premi «Conferma».' + (D.ric[s.id] ? ' <button type="button" class="btn b2" style="min-height:38px;padding:4px 12px;font-size:15px;margin-left:6px" id="sp-vedi">Apri la ricevuta</button>' : '') + '</div>' : '')
      + '<div class="cols">'
      + '<div class="campo"><label for="sp-chi">Chi (il fornitore)</label><input id="sp-chi" list="sp-chi-l" autocomplete="off" value="' + esc(f.nome || '') + '" placeholder="Es. Netlify"><datalist id="sp-chi-l">' + nomi.map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist><div class="err-campo" id="sp-chi-e"></div></div>'
      + '<div class="campo"><label for="sp-euro">Quanto (euro)</label><input id="sp-euro" inputmode="decimal" value="' + (s && s.importo != null ? String(s.importo).replace('.', ',') : '') + '" placeholder="Es. 19,00"><div class="err-campo" id="sp-euro-e"></div></div>'
      + '<div class="campo"><label for="sp-data">Quando</label><input id="sp-data" type="date" value="' + esc(s ? s.data : oggi()) + '"><div class="err-campo" id="sp-data-e"></div></div>'
      + '<div class="campo"><label>Da dove viene il fornitore</label><div class="scelte" id="sp-prov">' + ['italia', 'europa', 'fuori'].map(function (p) { return '<button type="button" data-p="' + p + '">' + PROV[p] + '</button>'; }).join('') + '</div><div class="err-campo" id="sp-prov-e"></div></div>'
      + '<div class="campo"><label>Pagata con</label><div class="scelte" id="sp-con">' + modiPagamento(st.con).map(function (p) { return '<button type="button" data-c="' + p + '">' + p + '</button>'; }).join('') + '</div></div>'
      + '<div class="campo"><label>È un abbonamento?</label><div class="scelte" id="sp-abb"><button type="button" data-a="1">Sì, ogni mese/anno</button><button type="button" data-a="0">No, una volta</button></div></div>'
      + '<div class="campo"><label for="sp-file">Ricevuta o fattura (foto o PDF)</label><input id="sp-file" type="file" accept="application/pdf,image/*"><div class="err-campo" id="sp-file-e"></div>'
      + (s && D.ric[s.id] ? '<div style="margin-top:6px;font-size:15px;color:var(--ok);font-weight:700">Ricevuta già caricata: se ne scegli un\'altra si aggiunge.</div>' : '') + '</div>'
      + '<div class="campo"><label for="sp-note">Nota (facoltativa)</label><input id="sp-note" value="' + esc(s ? (s.note || '') : '') + '" placeholder="Es. piano Pro"></div>'
      + '</div><div class="az">' + (s ? '<button type="button" class="btn rosso-b" id="sp-elim">Elimina</button>' : '')
      + '<button type="button" class="btn b2" id="sp-annulla">Annulla</button><button type="button" class="btn" id="sp-salva">' + (daC ? 'Conferma' : 'Salva') + '</button></div></div>';
    function segna() {
      box.querySelectorAll('#sp-prov button').forEach(function (b) { b.classList.toggle('on', b.dataset.p === st.prov); });
      box.querySelectorAll('#sp-con button').forEach(function (b) { b.classList.toggle('on', b.dataset.c === st.con); });
      box.querySelectorAll('#sp-abb button').forEach(function (b) { b.classList.toggle('on', (b.dataset.a === '1') === st.abb); });
    }
    segna();
    box.querySelectorAll('#sp-prov button').forEach(function (b) { b.onclick = function () { st.prov = b.dataset.p; segna(); document.getElementById('sp-prov-e').textContent = ''; }; });
    box.querySelectorAll('#sp-con button').forEach(function (b) { b.onclick = function () { st.con = b.dataset.c; segna(); }; });
    box.querySelectorAll('#sp-abb button').forEach(function (b) { b.onclick = function () { st.abb = b.dataset.a === '1'; segna(); }; });
    var chi = document.getElementById('sp-chi');
    chi.addEventListener('change', function () {
      var n = chi.value.trim().toLowerCase();
      var g = Object.keys(D.forn).map(function (k) { return D.forn[k]; }).find(function (x) { return String(x.nome).toLowerCase() === n; });
      var so = SOLITI.find(function (x) { return x[0].toLowerCase() === n; });
      if (g && g.provenienza) st.prov = g.provenienza; else if (so && so[1]) st.prov = so[1];
      segna();
    });
    document.getElementById('sp-file').addEventListener('change', function (e) { st.file = e.target.files && e.target.files[0] || null; document.getElementById('sp-file-e').textContent = ''; });
    document.getElementById('sp-annulla').onclick = async function () {
      if ((chi.value.trim() && !s) || st.file) { if (!(await chiedi('Hai scritto qualcosa: esco senza salvare?', { si: 'Sì, esci', no: 'No, resto' }))) return; }
      box.innerHTML = '';
    };
    document.getElementById('sp-salva').onclick = function () { salvaSpesa(s, st, this); };
    if (s) document.getElementById('sp-elim').onclick = function () { eliminaSpesa(s); };
    var bv = document.getElementById('sp-vedi'); if (bv) bv.onclick = function () { apriFile(D.ric[s.id][0].storage_path); };
    ctrAttacca('spesa', box, {
      regole: function (L) { return CtrRegole.spesa(L, { haRicevuta: !!(s && D.ric[s.id]),
        doppione: function (chi, euro, data) { return spesaUguale(s, chi, euro, data); },
        meseMandato: function (d) { return !(s && s.mandata_lucia_il) && meseGiaMandato(d); } }); },
      mappa: { chi: 'sp-chi', euro: 'sp-euro', data: 'sp-data', prov: 'sp-prov', abb: 'sp-abb', file: 'sp-file' },
      valori: { prov: function () { return st.prov; }, abb: function () { return st.abb ? '1' : '0'; }, file: function () { return st.file ? 'si' : ''; } },
      subito: !!daC });
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (!s) chi.focus();
  }
  /* 2 dic 2026: le carte (anche Amex e Nexi) + quelle gia' scritte nelle spese */
  var PAGA_CON = ['Carta Crédit Agricole', 'Conto Crédit Agricole', 'American Express', 'Nexi', 'Carta privata'];
  function modiPagamento(ora) {
    var l = PAGA_CON.slice();
    D.spese.forEach(function (s) { if (s.pagata_con && l.indexOf(s.pagata_con) < 0) l.push(s.pagata_con); });
    if (ora && l.indexOf(ora) < 0) l.push(ora);
    if (l.indexOf('Altro') < 0) l.push('Altro');
    return l;
  }
  /* per l'assistenza della spesa: una spesa uguale (stesso fornitore e
     importo, entro 3 giorni) e un mese gia' mandato a Lucia */
  function spesaUguale(s, chi, euro, data) {
    var n = String(chi).toLowerCase(), c = cent(euro), t = new Date(data + 'T12:00:00');
    var x = D.spese.find(function (y) {
      if (s && String(y.id) === String(s.id)) return false;
      var f = D.forn[y.fornitore_id];
      return f && String(f.nome).toLowerCase() === n && cent(y.importo) === c && Math.abs(Math.round((new Date(y.data + 'T12:00:00') - t) / 864e5)) <= 3;
    });
    return x ? { data: x.data, euro: x.importo } : null;
  }
  function meseGiaMandato(d) { return (D.luciaReg || []).some(function (x) { return x.mese === String(d).slice(0, 7) && x.stato === 'mandato'; }); }
  function leggiEuro(t) {
    t = String(t || '').trim().replace(/\s|€/g, '');
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '');
    t = t.replace(',', '.');
    if (!/^\d+(\.\d{1,2})?$/.test(t)) return NaN;
    return Math.round(parseFloat(t) * 100) / 100;
  }
  async function salvaSpesa(s, st, btn) {
    var nome = document.getElementById('sp-chi').value.trim(), euro = leggiEuro(document.getElementById('sp-euro').value),
      data = document.getElementById('sp-data').value, note = document.getElementById('sp-note').value.trim();
    var ok = true;
    function e(id, t) { document.getElementById(id).textContent = t; if (t) ok = false; }
    e('sp-chi-e', nome ? '' : 'Scrivi chi è il fornitore.');
    e('sp-euro-e', euro > 0 ? '' : 'Scrivi quanto hai pagato, es. 19,00');
    e('sp-data-e', /^\d{4}-\d{2}-\d{2}$/.test(data) ? '' : 'Scegli la data.');
    e('sp-prov-e', st.prov ? '' : 'Scegli da dove viene: guarda l\'indirizzo sulla ricevuta.');
    if (st.file && !/^(application\/pdf|image\/)/.test(st.file.type)) e('sp-file-e', 'Va bene solo una foto o un PDF.');
    if (st.file && st.file.size > 10 * 1024 * 1024) e('sp-file-e', 'Il file pesa più di 10 MB: fanne una foto più leggera.');
    if (!ok) { ctrBlocco('spesa'); return; }
    btn.disabled = true; btn.textContent = 'Salvo…';
    try {
      /* il fornitore: si riusa se c'e' gia' (stesso nome), se no si crea */
      var forn = Object.keys(D.forn).map(function (k) { return D.forn[k]; }).find(function (x) { return String(x.nome).toLowerCase() === nome.toLowerCase(); });
      if (!forn) {
        var rf = await sb.from('gest_fornitori').insert({ user_id: uid, mestiere_id: REP, nome: nome, categoria: 'Servizi del sito', provenienza: st.prov }).select('id,nome,piva,provenienza').single();
        if (rf.error) throw rf.error;
        forn = rf.data; D.forn[forn.id] = forn;
      } else if (forn.provenienza !== st.prov) {
        var ru = await sb.from('gest_fornitori').update({ provenienza: st.prov }).eq('id', forn.id).eq('user_id', uid).select('id');
        if (!ru.error && ru.data && ru.data.length) forn.provenienza = st.prov;
      }
      var riga = { fornitore_id: forn.id, data: data, importo: euro, note: note || null, pagata_con: st.con || null, abbonamento: !!st.abb };
      if (s && s.da_controllare) { riga.da_controllare = false; riga.note = (note || '').replace(/\s*·?\s*da controllare: [^·]*/, '').trim() || null; }
      var idSpesa;
      if (s) {
        var rm = await sb.from('gest_fatture_fornitori').update(riga).eq('id', s.id).eq('user_id', uid).select('id');
        if (rm.error) throw rm.error;
        if (!rm.data || !rm.data.length) throw new Error('La modifica non è passata.');
        idSpesa = s.id;
      } else {
        var rn = await sb.from('gest_fatture_fornitori').insert(Object.assign({ user_id: uid, mestiere_id: REP, stato: 'pagata', data_pagata: data }, riga)).select('id').single();
        if (rn.error) throw rn.error;
        idSpesa = rn.data.id;
      }
      if (st.file) {
        var ext = st.file.type === 'application/pdf' ? 'pdf' : (/png/.test(st.file.type) ? 'png' : 'jpg');
        var nf = String(st.file.name || 'ricevuta').replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60) + '.' + ext;
        var path = uid + '/fornitori/' + forn.id + '/' + Date.now() + '_' + nf;
        var up = await sb.storage.from(BUCKET).upload(path, st.file, { contentType: st.file.type });
        if (up.error) throw new Error('La spesa è salvata, ma la ricevuta non si è caricata: riprova da «Modifica».');
        var ins = await sb.from('gest_foto').insert({ user_id: uid, fornitore_id: forn.id, spesa_id: idSpesa, tipo: 'doc_fornitore', operatore: 'Capo', storage_path: path, nome_file: nf, size_byte: st.file.size });
        if (ins.error) { try { await sb.storage.from(BUCKET).remove([path]); } catch (x) {} throw new Error('La spesa è salvata, ma la ricevuta non si è attaccata: riprova da «Modifica».'); }
      }
      await carica(); vAcq();
    } catch (err) {
      btn.disabled = false; btn.textContent = 'Salva';
      await avvisa((err && err.message) || 'Non sono riuscito a salvare. Riprova.');
      await carica(); vAcq();
    }
  }
  async function eliminaSpesa(s) {
    var f = D.forn[s.fornitore_id] || {};
    if (!(await chiedi('Elimino la spesa di ' + (f.nome || '') + ' da ' + eur(s.importo) + '?\nVa nel Cestino del gestionale: da lì si può riprendere.', { si: 'Sì, elimina', no: 'No', rosso: true }))) return;
    var r = await sb.from('gest_fatture_fornitori').update({ eliminato_il: new Date().toISOString() }).eq('id', s.id).eq('user_id', uid).select('id');
    if (r.error || !r.data || !r.data.length) await avvisa('Non sono riuscito a eliminarla. Riprova.');
    await carica(); vAcq();
  }
  async function apriFile(path) {
    var w = window.open('', '_blank');
    var r = await sb.storage.from(BUCKET).createSignedUrl(path, 300);
    if (r.error || !r.data) { if (w) w.close(); await avvisa('Non riesco ad aprire il file.'); return; }
    if (w) w.location = r.data.signedUrl; else location.href = r.data.signedUrl;
  }
  async function scriviLucia() {
    var box = document.getElementById('acq-modulo');
    box.innerHTML = '<div class="modulo"><h2>L\'email di Lucia</h2><div class="campo"><label for="lu-em">Email</label><input id="lu-em" type="email" inputmode="email" value="' + esc(D.imp.lucia_email || '') + '" placeholder="nome@studio.it"><div class="err-campo" id="lu-e"></div></div>'
      + '<div class="az"><button type="button" class="btn b2" id="lu-no">Annulla</button><button type="button" class="btn" id="lu-si">Salva</button></div></div>';
    document.getElementById('lu-em').focus();
    document.getElementById('lu-no').onclick = function () { box.innerHTML = ''; };
    document.getElementById('lu-si').onclick = async function () {
      var em = document.getElementById('lu-em').value.trim();
      if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(em)) { document.getElementById('lu-e').textContent = 'Scrivi un\'email giusta, es. lucia@studio.it'; return; }
      var r = await sb.from('sito_impostazioni').upsert({ chiave: 'lucia_email', valore: em, aggiornato_il: new Date().toISOString() }).select('chiave');
      if (r.error || !r.data || !r.data.length) { document.getElementById('lu-e').textContent = 'Non si è salvata. Riprova.'; return; }
      D.imp.lucia_email = em; vAcq();
    };
  }

  /* «Manda a Lucia»: un riquadro con DUE strade (email · pacchetto per WhatsApp) */
  async function mandaLucia(p, btn) {
    var l = D.spese.filter(function (s) { return s.data >= p.da && s.data <= p.a; });
    var v = venditeDi(p);
    if (!l.length && !v.length) { await avvisa('In ' + p.nome + ' ' + p.anno + ' non ci sono né vendite né spese.'); return; }
    var senza = l.filter(function (s) { return !D.ric[s.id]; }).length;
    var dac = l.filter(function (s) { return s.da_controllare; }).length;
    var tot = l.reduce(function (t, s) { return t + cent(s.importo); }, 0) / 100;
    var totV = v.reduce(function (t, f) { return t + cent(D.tot[f.id]); }, 0) / 100;
    var box = document.getElementById('acq-modulo');
    box.innerHTML = '<div class="modulo"><h2>Manda a Lucia: ' + p.nome + ' ' + p.anno + '</h2>'
      + '<p style="margin:0 0 6px;font-size:18px">Vendite: ' + v.length + (v.length === 1 ? ' fattura' : ' fatture') + ' · <b>' + eur(totV) + '</b></p>'
      + '<p style="margin:0 0 6px;font-size:18px">Spese: ' + l.length + (l.length === 1 ? ' spesa' : ' spese') + ' · <b>' + eur(tot) + '</b></p>'
      + (dac ? '<p class="rosso" style="margin:0 0 6px">' + dac + (dac === 1 ? ' spesa è ancora da controllare' : ' spese sono ancora da controllare') + '</p>' : '')
      + (!l.length ? '' : senza ? '<p class="rosso" style="margin:0 0 6px">' + senza + (senza === 1 ? ' spesa è senza ricevuta' : ' spese sono senza ricevuta') + '</p>' : '<p class="verde" style="margin:0 0 6px">Tutte con la ricevuta</p>')
      + '<p style="margin:0 0 6px">In cima: il riassunto in PDF</p>'
      + (D.imp.lucia_email ? '<p style="margin:0">L\'email va a <b>' + esc(D.imp.lucia_email) + '</b></p>' : '<p class="giallo" style="margin:0">Per l\'email prima scrivi l\'indirizzo di Lucia (pulsante «Scrivila»).</p>')
      + '<div class="az"><button type="button" class="btn b2" id="lu-annulla">Annulla</button>'
      + '<button type="button" class="btn b2" id="lu-zip">Scarica per WhatsApp</button>'
      + (D.imp.lucia_email ? '<button type="button" class="btn" id="lu-email">Manda l\'email</button>' : '') + '</div></div>';
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    document.getElementById('lu-annulla').onclick = function () { box.innerHTML = ''; };
    document.getElementById('lu-zip').onclick = function () { pacchetto(p, l, this); };
    var be = document.getElementById('lu-email');
    if (be) be.onclick = function () { mandaEmail(p, this); };
  }
  /* le vendite del periodo: fatture emesse (con numero) del reparto TrovaImpresa */
  function venditeDi(p) {
    return D.fatture.filter(function (f) { return f.numero && f.data >= p.da && f.data <= p.a; })
      .sort(function (x, y) { return String(x.data).localeCompare(String(y.data)) || (x.numero - y.numero); });
  }
  async function mandaEmail(p, btn) {
    var old = btn.textContent; btn.disabled = true; btn.textContent = 'Invio…';
    try {
      var r = await fetch('/.netlify/functions/manda-lucia', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ da: p.da, a: p.a }) });
      var j = await r.json().catch(function () { return {}; });
      if (!r.ok || !j.ok) { btn.disabled = false; btn.textContent = old; await avvisa((j && j.error) || 'Non è partita. Riprova fra poco.'); return; }
      await avvisa('Mandata a ' + j.a + ' con il riassunto in PDF.\n' + j.vendite + (j.vendite === 1 ? ' vendita, ' : ' vendite, ') + j.spese + (j.spese === 1 ? ' spesa, ' : ' spese, ') + j.ricevute + (j.ricevute === 1 ? ' ricevuta attaccata.' : ' ricevute attaccate.') + (j.mancano ? '\n' + j.mancano + ' senza ricevuta.' : ''));
    } catch (e) { btn.disabled = false; btn.textContent = old; await avvisa('Non è partita: controlla la connessione e riprova.'); return; }
    await carica(); vAcq();
  }
  function carica_lib(src, nome) {
    return new Promise(function (ok, ko) {
      if (window[nome]) return ok(window[nome]);
      var s = document.createElement('script'); s.src = src; s.onload = function () { ok(window[nome]); }; s.onerror = ko; document.head.appendChild(s);
    });
  }
  async function pacchetto(p, l, btn) {
    var old = btn.textContent; btn.disabled = true; btn.textContent = 'Preparo…';
    try {
      var JSZip = await carica_lib('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js', 'JSZip');
      var zip = new JSZip();
      /* in cima il riassunto in PDF (lo fa manda-lucia.js con solo_pdf: non manda niente) */
      var rp = await fetch('/.netlify/functions/manda-lucia', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ da: p.da, a: p.a, solo_pdf: true }) });
      var jp = await rp.json().catch(function () { return {}; });
      if (!rp.ok || !jp.pdf) throw new Error('riassunto');
      zip.file(jp.nome, jp.pdf, { base64: true });
      var vend = venditeDi(p), rv = [['Data', 'Numero', 'Cliente', 'Stato', 'Totale', 'Bollo']];
      vend.forEach(function (f) { rv.push([f.data, f.numero + '/' + f.anno, f.cli_nome || '', f.stato === 'pagata' ? 'Pagata' : 'Da incassare', (cent(D.tot[f.id]) / 100).toFixed(2).replace('.', ','), f.bollo > 0 ? 'sì' : '']); });
      zip.file('elenco-vendite.csv', '\ufeff' + rv.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(';'); }).join('\r\n'));
      var righe = [['Data', 'Fornitore', 'Partita IVA', 'Provenienza', 'Importo', 'Pagata con', 'Ricevuta']];
      for (var i = 0; i < l.length; i++) {
        var s = l[i], f = D.forn[s.fornitore_id] || {}, fr = D.ric[s.id] || [];
        righe.push([s.data, f.nome || '', f.piva || '', PROV[f.provenienza] || 'Da indicare', s.importo == null ? '?' : (cent(s.importo) / 100).toFixed(2).replace('.', ','), s.pagata_con || '', s.da_controllare ? 'da controllare' : fr.length ? 'sì' : 'manca']);
        for (var k = 0; k < fr.length; k++) {
          var u = await sb.storage.from(BUCKET).createSignedUrl(fr[k].storage_path, 120);
          if (u.error || !u.data) continue;
          var b = await (await fetch(u.data.signedUrl)).blob();
          var ext = (/\.([a-z0-9]{2,4})$/i.exec(fr[k].storage_path) || [, 'pdf'])[1];
          zip.file((s.data + '_' + (f.nome || 'spesa')).replace(/[^a-zA-Z0-9._-]+/g, '_') + '_' + (k + 1) + '.' + ext, b);
        }
      }
      var csv = '﻿' + righe.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(';'); }).join('\r\n');
      zip.file('elenco-spese.csv', csv);
      var blob = await zip.generateAsync({ type: 'blob' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = 'trovaimpresa-' + p.da + '_' + p.a + '.zip';
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
      await avvisa('Pacchetto scaricato: lo trovi nei Download.\nMandalo a Lucia su WhatsApp come documento.');
    } catch (e) { await avvisa('Non sono riuscito a preparare il pacchetto. Riprova.'); }
    btn.disabled = false; btn.textContent = old;
  }

  /* ---------- F24 E BOLLO ---------- */
  function trimestreDi(d) { return Math.floor((+String(d).slice(5, 7) - 1) / 3) + 1; }
  /* 2 dic 2026 — i bolli per trimestre li conta ftBolli e la data «entro»
     la da' ftBolloEntro (js/gest-fisco-tasse.js): la regola sta in UN posto.
     Righe: i 4 trimestri di quest'anno + il 4° dell'anno scorso finche' non
     e' scaduto (a gennaio e febbraio si paga ancora). */
  function bolloRighe() {
    var B = D.bolliTutti || D.bolli || {}, Y = D.anno, l = [], P = D.bPag || {};
    var entro = function (y, n) { return typeof ftBolloEntro === 'function' ? ftBolloEntro(B, y, n) : ''; };
    var e4 = entro(Y - 1, 4), x4 = B[(Y - 1) + '-4'] || {};
    if (e4 && (e4 >= oggi() || (!P[(Y - 1) + '-4'] && x4.eur > 0))) l.push({ y: Y - 1, t: 4, n: x4.n || 0, euro: cent(x4.eur) / 100, entro: e4, pagato: P[(Y - 1) + '-4'] || null });
    [1, 2, 3, 4].forEach(function (t) { var x = B[Y + '-' + t] || {}; l.push({ y: Y, t: t, n: x.n || 0, euro: cent(x.eur) / 100, entro: entro(Y, t), pagato: P[Y + '-' + t] || null }); });
    return l;
  }
  /* quelli con dei soldi e non ancora scaduti, per data: il primo e' il prossimo */
  function bolliDaPagare() {
    var g = {};
    bolloRighe().forEach(function (r) { if (!(r.euro > 0) || !r.entro || r.pagato) return;   /* 9 dic: anche se scaduto, finche' non e' pagato */ g[r.entro] = (cent(g[r.entro] || 0) + cent(r.euro)) / 100; });
    return Object.keys(g).sort().map(function (d) { return { entro: d, euro: g[d] }; });
  }
  /* ---------- QUANTO METTERE DA PARTE PER LE TASSE (1 dic 2026) ----------
     I conti NON si rifanno qui: sono quelli di «Tasse e fisco» del gestionale
     (js/gest-fisco-tasse.js: ftStima, ftProiezione, ftScadenze, ftCassaFuori,
     ftArt15), con il profilo di gest_fisco_profilo.
     Gli incassi: le fatture PAGATE di tutti i reparti, piu' la pubblicita'
     gia' pagata con la carta ma senza fattura ancora (fatture_pubblicita
     senza fattura_id, es. chi non ha ancora scritto i dati).
     ⛔ Il giorno dell'incasso della pubblicita' e' quello del pagamento
     (pagato_il), non quello in cui nasce la fattura: un incasso del
     28 dicembre con la fattura fatta a gennaio e' dell'anno del pagamento. */
  function giornoRoma(ts) { try { return new Date(ts).toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }); } catch (e) { return String(ts || '').slice(0, 10); } }
  function incassiAnno() {
    var Y = String(D.anno), righe = [], legate = {};
    D.coda.forEach(function (c) { if (c.fattura_id) legate[c.fattura_id] = c; });
    (D.incF || []).forEach(function (f) {
      var c = legate[f.id], t = D.incT[f.id] || {};
      var giorno = c && c.pagato_il ? giornoRoma(c.pagato_il) : String(f.data_pagata || '');
      if (giorno.slice(0, 4) !== Y) return;
      var euro = ftIncasso(f, t);   /* 5 dic: col bollo */
      righe.push({ data: giorno, chi: f.cli_nome || (c ? nomeImp(c.impresa_id) : '—'), euro: cent(euro) / 100, nota: 'Fattura N. ' + f.numero + '/' + f.anno });
    });
    D.coda.forEach(function (c) {
      if (c.fattura_id || !c.pagato_il || !(+c.centesimi > 0)) return;
      var giorno = giornoRoma(c.pagato_il); if (giorno.slice(0, 4) !== Y) return;
      var tot = cent(c.centesimi / 100) / 100, bollo = 0;   /* 5 dic: il bollo da 2 € e' un incasso, non si toglie */
      righe.push({ data: giorno, chi: nomeImp(c.impresa_id), euro: cent(tot - bollo) / 100, nota: 'pagata, fattura ancora da fare', rossa: true });
    });
    righe.sort(function (a, b) { return String(b.data).localeCompare(String(a.data)); });
    return { righe: righe, tot: righe.reduce(function (t, r) { return t + cent(r.euro); }, 0) / 100 };
  }
  function salvadanaio() {
    if (typeof ftStima !== 'function') return { ok: false, perche: 'conti' };
    var p = D.fisco; if (!p) return { ok: false, perche: 'profilo' };
    var inc = incassiAnno();
    var pr = ftProiezione(inc.tot).val;
    var st = ftStima(p, pr), ora = ftStima(p, inc.tot);
    if (!st.calcolabile && st.totale == null) return { ok: false, perche: 'societa', inc: inc, p: p };
    if (!(pr > 0)) return { ok: false, perche: 'zero', inc: inc, p: p };
    var su100 = Math.ceil(st.totale / pr * 100);
    /* si somma quello che si stampa: contributi e imposta a 2 decimali, poi il totale */
    var adesso = ora.calcolabile ? (cent(ora.contrib.tot) + cent(ora.imposta)) / 100 : cent(ora.totale) / 100;
    var S = { ok: true, p: p, inc: inc, st: st, ora: ora, su100: su100, adesso: adesso };
    if (p.regime === 'forfettario' && st.calcolabile) {
      var altro = ftStima(Object.assign({}, p, { aliquota_5: !p.aliquota_5 }), pr);
      S.altro = { aliq: altro.aliquota, su100: Math.ceil(altro.totale / pr * 100) };
    }
    try { S.quando = ftScadenze(p, st, { bollo: D.bolli }, true).filter(function (x) { return /acconto|saldo/i.test(x.cosa); }).slice(0, 3); } catch (e) { S.quando = []; }
    return S;
  }
  /* ---------- IL CONTO DELL'ANNO (2 dic 2026) ----------
     Incassi (gli stessi del salvadanaio) − spese del sito − tasse da parte
     = quanto ti resta. Per il forfettario la barra della soglia: i numeri
     FT_SOGLIA_FORF e FT_USCITA_FORF stanno SOLO in js/gest-fisco-tasse.js
     (oggi 85.000 e 100.000; la Legge di bilancio 2027 forse li cambia:
     si cambiano li' e valgono qui e nel gestionale delle imprese). */
  function contoAnno() {
    var S = salvadanaio(), inc = S && S.inc ? S.inc : incassiAnno();
    var Y = String(D.anno);
    var spese = D.spese.filter(function (x) { return String(x.data || '').slice(0, 4) === Y; })
      .reduce(function (t, x) { return t + cent(x.importo); }, 0) / 100;
    var tasse = S && S.ok ? S.adesso : null;
    var resta = (cent(inc.tot) - cent(spese) - cent(tasse || 0)) / 100;
    var C = { inc: inc.tot, spese: spese, tasse: tasse, resta: resta };
    var p = D.fisco;
    if (p && p.regime === 'forfettario' && typeof ftSoglia === 'function') {
      /* 2 dic 2026 — la regola della soglia sta in js/gest-fisco-tasse.js (ftSoglia), la stessa di «Contabilità» */
      var Sg = ftSoglia(inc.tot);
      C.soglia = Sg.soglia; C.uscita = Sg.uscita; C.pr = cent(Sg.pr) / 100; C.su = Sg.su; C.stato = Sg.stato;
    }
    return C;
  }
  function htmlSoglia(C) {
    if (!C.soglia) return '';
    var col = C.stato === 'ok' ? 'var(--ok)' : C.stato === 'vicino' ? 'var(--attesa)' : 'var(--err)';
    var frase = C.stato === 'ok' ? '<p class="verde" style="margin:8px 0 0">Lontano dalla soglia</p>'
      : C.stato === 'vicino' ? '<p class="giallo" style="margin:8px 0 0">Ti stai avvicinando alla soglia: dillo a Lucia</p>'
      : C.stato === 'sopra' ? '<p class="rosso" style="margin:8px 0 0">Sopra ' + eur(C.soglia) + ': dall\'anno prossimo passi all\'ordinario. Chiama Lucia prima di dicembre.</p>'
      : '<p class="rosso" style="margin:8px 0 0">Sopra ' + eur(C.uscita) + ' esci dal forfettario subito. Chiama Lucia adesso.</p>';
    return '<div style="margin-top:18px"><b>Soglia del forfettario</b>: hai incassato ' + eur(C.inc) + ' su ' + eur(C.soglia)
      + '<div class="soglia-barra" role="img" aria-label="' + C.su + ' per cento della soglia"><span style="width:' + Math.max(C.su, 1) + '%;background:' + col + '"></span></div>'
      + '<p style="margin:6px 0 0;color:var(--testo-2)">Se continui così, a fine anno: <b>' + eur(C.pr) + '</b></p>' + frase
      /* 5 dic 2026 — da forfettario conta il giorno del pagamento, non la data della fattura */
      + '<p style="margin:8px 0 0;color:var(--testo-2)">Conta il giorno in cui ti pagano: una fattura di dicembre pagata a gennaio va sull\'anno dopo.</p></div>';
  }
  function htmlConto() {
    var C = contoAnno();
    var h = '<div class="box" style="cursor:default;margin-bottom:28px"><h2>Il conto del ' + D.anno + '</h2>';
    h += '<table class="trim" style="margin:14px 0 0"><tr><td>Incassato</td><td style="white-space:nowrap;text-align:right"><b>' + eur(C.inc) + '</b></td></tr>'
      + '<tr><td>Spese del sito</td><td style="white-space:nowrap;text-align:right"><b>− ' + eur(C.spese) + '</b></td></tr>'
      + '<tr><td>Tasse da mettere da parte</td><td style="white-space:nowrap;text-align:right"><b>' + (C.tasse != null ? '− ' + eur(C.tasse) : '—') + '</b></td></tr>'
      + '<tr style="background:var(--ok-bg)"><td><b>Ti resta</b></td><td style="white-space:nowrap;text-align:right"><b class="' + (C.resta < 0 ? 'rosso' : 'verde') + '" style="font-size:22px">' + eur(C.resta) + '</b></td></tr></table>';
    return h + htmlSoglia(C) + '</div>';
  }
  function htmlSalvadanaio() {
    var S = salvadanaio();
    var h = '<div class="box salva" style="cursor:default;margin-bottom:28px"><h2>Quanto mettere da parte per le tasse</h2>';
    if (!S.ok) {
      if (S.perche === 'profilo') h += '<p>Manca il profilo fiscale: senza non posso fare i conti.</p><p style="margin-top:12px"><button type="button" class="btn" data-profilo="1">Scrivi il profilo fiscale</button></p>';
      else if (S.perche === 'zero') h += '<p>Nel ' + D.anno + ' ancora nessun incasso: appena entra il primo, qui ti dico quanto mettere da parte.</p>';
      else if (S.perche === 'societa') h += '<p>Per una società il conto lo fa Lucia: chiedile quanti euro mettere da parte su ogni 100.</p>';
      else h += '<p class="rosso">I conti delle tasse non si sono caricati: ricarica la pagina.</p>';
      return h + '</div>';
    }
    var p = S.p, o = S.ora;
    h += '<div class="salva-grande">Su ogni <b>100 €</b> che incassi, metti da parte <b class="salva-n">' + S.su100 + ' €</b></div>';
    /* 2 dic: «Incassato» e «Da parte adesso» stanno nel «Conto dell'anno» qui sopra */
    if (o.calcolabile) {
      var cassa = p.cassa === 'separata' ? 'Contributi INPS Gestione Separata (' + String(FT_GS).replace('.', ',') + '%)' : 'Contributi INPS';
      h += '<table class="trim" style="margin:16px 0"><tr><td>' + cassa + '</td><td style="white-space:nowrap"><b>' + eur(o.contrib.tot) + '</b></td></tr>'
        + '<tr><td>Imposta ' + (o.aliquota != null ? o.aliquota + '%' : '') + (p.regime === 'forfettario' ? ' (forfettario, sul ' + (+p.coeff || 78) + '% degli incassi)' : '') + '</td><td style="white-space:nowrap"><b>' + eur(o.imposta) + '</b></td></tr>'
        + '<tr><td><b>Totale da parte</b></td><td style="white-space:nowrap"><b>' + eur(S.adesso) + '</b></td></tr></table>';
    }
    if (S.altro) {
      h += '<div class="campo" style="margin:6px 0 4px"><label>Imposta (da chiedere a Lucia)</label><div class="scelte" id="sv-aliq">'
        + [15, 5].map(function (a) { return '<button type="button" data-a="' + a + '" class="' + ((p.aliquota_5 ? 5 : 15) === a ? 'on' : '') + '">' + a + '%</button>'; }).join('') + '</div></div>'
        + '<p style="color:var(--testo-2);margin:6px 0 0">Con il ' + S.altro.aliq + '%: ' + S.altro.su100 + ' € ogni 100.' + (p.cassa === 'separata' ? ' Se Lucia ti dice che la Gestione Separata per te è al 24% (perché sei anche dipendente), ne metti da parte un po\' meno.' : '') + '</p>';
    }
    if (S.quando && S.quando.length) {
      h += '<p style="margin:18px 0 6px"><b>Si pagano con l\'F24 che ti manda Lucia:</b></p>' + S.quando.map(function (x) { return '<p style="margin:0 0 4px">' + dIt(x.d) + ' · ' + esc(x.cosa) + (x.cod ? ' · <span style="color:var(--testo-2)">codice F24 ' + esc(x.cod) + '</span>' : '') + '</p>'; }).join('');
    }
    if (S.inc.righe.length) {
      h += '<p style="margin:18px 0 8px"><b>Gli incassi che conto</b></p>' + S.inc.righe.map(function (r) {
        return '<div class="riga' + (r.rossa ? ' riga-rossa' : '') + '" style="cursor:default"><div class="chi"><b>' + esc(r.chi) + '</b><small>' + dIt(r.data) + ' · ' + esc(r.nota) + '</small></div><div class="soldi">' + eur(r.euro) + '</div></div>';
      }).join('');
    }
    h += '<p style="color:var(--testo-2);font-size:15px;margin:14px 0 0">È una stima con le regole del 2026. Il conto vero lo fa Lucia.</p>';
    return h + '</div>';
  }
  async function salvaAliquota(a, btn) {
    if (!D.fisco) return;
    btn.disabled = true;
    var r = await sb.from('gest_fisco_profilo').update({ aliquota_5: a === 5, aggiornato_il: new Date().toISOString() }).eq('user_id', uid).select('user_id');
    btn.disabled = false;
    if (r.error || !(r.data || []).length) { await avvisa('Non sono riuscito a salvare. Riprova.'); return; }
    D.fisco.aliquota_5 = a === 5; conta(); vF24();
  }
  function vF24() {
    var b = bolloRighe(), ora = trimestreDi(oggi());
    var h = '<h1>F24 e bollo</h1>' + perchi('p-stato', 'Per lo Stato');
    h += htmlProfiloRiga() + '<div id="pf-modulo"></div>';
    h += htmlConto();
    h += htmlSalvadanaio();
    h += '<h2 style="font-size:22px;margin:0 0 10px">Il bollo da 2 €</h2>';
    h += '<p style="margin:0 0 16px">Il bollo da 2 € delle fatture sopra 77,47 € si paga con l\'F24. Qui si contano da sole le fatture. Se lo fai pagare al cliente, quei 2 € diventano un tuo incasso.</p>';
    h += '<table class="trim bollo"><tr><th>Trimestre</th><th>Fatture col bollo</th><th>Da pagare</th><th>Entro il</th></tr>'
      + b.map(function (q) {
        var adesso = q.y === D.anno && q.t === ora, passato = q.entro && q.entro < oggi(), vicino = q.euro > 0 && !q.pagato && giorniA(q.entro) <= 15;
        /* 9 dic 2026 (Alex): «L'ho pagato» qui nella contabilita', non nel pannello admin */
        var pag = !(q.euro > 0) ? '' : q.pagato
          ? '<span class="verde">Pagato il ' + dIt(String(q.pagato).slice(0, 10)) + '</span><br><button type="button" class="btn b2" style="min-height:36px;padding:4px 12px;font-size:15px;margin-top:6px" data-bollo="' + q.y + '-' + q.t + '" data-pagato="0">Annulla</button>'
          : '<button type="button" class="btn" style="min-height:44px;padding:6px 16px;font-size:16px;margin-top:8px" data-bollo="' + q.y + '-' + q.t + '" data-pagato="1">L\'ho pagato</button>';
        return '<tr' + (adesso ? ' style="background:#F8FAFF"' : '') + '><td><b>' + q.t + '° trimestre' + (q.y !== D.anno ? ' ' + q.y : '') + '</b>' + (adesso ? ' (adesso)' : '') + (typeof ftCodBollo === 'function' ? '<br><span style="color:var(--testo-2)">codice F24 ' + ftCodBollo(q.t) + '</span>' : '') + '</td><td>' + q.n + '</td><td><b>' + eur(q.euro) + '</b>' + (pag ? '<br>' + pag : '') + '</td>'
          + '<td' + (vicino || (passato && q.euro > 0 && !q.pagato) ? ' class="rosso"' : passato ? ' style="color:var(--testo-2)"' : '') + '>' + (q.entro ? dIt(q.entro) + (passato ? ' (passato)' : '') : '') + '</td>'
          + '</tr>';
      }).join('') + '</table>';
    h += '<div class="avviso info" style="margin-top:18px">Il modello F24 da pagare te lo manda Lucia ogni 3 mesi.</div>';
    main.innerHTML = h;
    main.querySelectorAll('[data-profilo]').forEach(function (bt) { bt.addEventListener('click', moduloProfilo); });
    main.querySelectorAll('#sv-aliq button').forEach(function (bt) { bt.addEventListener('click', function () { if (!bt.classList.contains('on')) salvaAliquota(+bt.dataset.a, bt); }); });
    main.querySelectorAll('[data-bollo]').forEach(function (bt) { bt.addEventListener('click', function () { segnaBollo(bt); }); });
  }
  /* 9 dic 2026 — «L'ho pagato» / «Annulla» sul bollo di un trimestre.
     Tabella bolli_pagati: la scrive solo il fondatore (RLS sono_il_fondatore). */
  async function segnaBollo(bt) {
    var k = bt.dataset.bollo.split('-'), anno = +k[0], trim = +k[1], si = bt.dataset.pagato === '1';
    bt.disabled = true;
    var r = si
      ? await sb.from('bolli_pagati').upsert({ anno: anno, trimestre: trim, pagato_il: new Date().toISOString() }).select('anno')
      : await sb.from('bolli_pagati').delete().eq('anno', anno).eq('trimestre', trim).select('anno');
    if (r.error || !(r.data && r.data.length)) {
      bt.disabled = false;
      if (typeof tiAvviso === 'function') tiAvviso('Non salvato. Riprova tra poco.'); return;
    }
    await carica(); vF24();
  }

  /* ---------- IL PROFILO FISCALE (2 dic 2026) ----------
     Prima si scriveva solo in «Tasse e fisco» del gestionale: adesso anche
     qui (la pagina basta da sola). STESSA tabella gest_fisco_profilo, STESSE
     domande e STESSI elenchi (FT_FORME, FT_CASSE, FT_COEFF di
     js/gest-fisco-tasse.js): una societa' non ha il forfettario, l'ordinario
     chiede l'IVA, l'INPS artigiani/commercianti lo sconto del 35%. */
  function etich(l, v) { var r = (l || []).find(function (x) { return x[0] === v; }); return r ? r[1] : ''; }
  function htmlProfiloRiga() {
    var p = D.fisco; if (!p || typeof FT_FORME === 'undefined') return '';
    var soc = p.forma === 'societa_persone' || p.forma === 'srl';
    var pezzi = [etich(FT_FORME, p.forma).split(' (')[0],
      soc ? '' : (p.regime === 'forfettario' ? 'forfettario ' + (p.aliquota_5 ? '5%' : '15%') + (p.coeff ? ' · coefficiente ' + String(+p.coeff).replace('.', ',') + '%' : '') : 'ordinario'),
      etich(FT_CASSE, p.cassa)].filter(Boolean);
    return '<p style="margin:0 0 18px;font-size:16px;color:var(--testo-2)">Il tuo profilo: <b style="color:var(--testo)">' + esc(pezzi.join(' · ')) + '</b> · <button type="button" class="btn b2" style="min-height:38px;padding:4px 12px;font-size:15px" data-profilo="1">Cambia</button></p>';
  }
  function leggiNum(t) {
    t = String(t || '').trim().replace(/\s|%|€/g, '');
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '');
    t = t.replace(',', '.');
    return /^\d+(\.\d+)?$/.test(t) ? parseFloat(t) : null;
  }
  function moduloProfilo() {
    var box = document.getElementById('pf-modulo'); if (!box || typeof FT_FORME === 'undefined') return;
    var p = D.fisco || {}, az = D.az || {};
    var coeffDef = p.coeff ? String(+p.coeff) : '78';
    var st = { forma: p.forma || 'professionista', regime: p.regime || (az.regime_fiscale === 'RF01' ? 'ordinario' : 'forfettario'), cassa: p.cassa || 'separata',
      coeff: FT_COEFF.some(function (x) { return x[0] === coeffDef; }) ? coeffDef : 'altro', a5: !!p.aliquota_5, r35: !!p.riduzione35, iva: p.iva || 'trimestrale' };
    var sc = function (id, l, attr) { return '<div class="scelte" id="' + id + '">' + l.map(function (x) { return '<button type="button" data-' + attr + '="' + esc(x[0]) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>'; };
    box.innerHTML = '<div class="modulo"><h2>Il tuo profilo fiscale</h2><div class="cols">'
      + '<div class="campo" style="grid-column:1/-1"><label>Che attività hai?</label>' + sc('pf-forma', FT_FORME, 'v') + '</div>'
      + '<div class="campo pf-indiv"><label>Che regime hai?</label>' + sc('pf-regime', [['forfettario', 'Forfettario (niente IVA in fattura)'], ['ordinario', 'Ordinario (con IVA)']], 'v') + '</div>'
      + '<div class="campo"><label>Dove paghi i contributi?</label>' + sc('pf-cassa', FT_CASSE, 'v') + '</div>'
      + '<div class="campo"><label for="pf-anno">In che anno hai aperto la partita IVA?</label><input id="pf-anno" inputmode="numeric" maxlength="4" value="' + esc(p.anno_inizio || '') + '" placeholder="Es. 2026"><div class="err-campo" id="pf-anno-e"></div></div>'
      + '<div class="campo pf-forf"><label>Che lavoro fai? (il coefficiente)</label>' + sc('pf-coeff', FT_COEFF.concat([['altro', 'Altro: lo scrivo io']]), 'v')
      + '<input id="pf-coeff-altro" inputmode="decimal" style="margin-top:8px" value="' + esc(st.coeff === 'altro' && p.coeff ? String(+p.coeff).replace('.', ',') : '') + '" placeholder="Es. 67"><div class="err-campo" id="pf-coeff-altro-e"></div></div>'
      + '<div class="campo pf-forf"><label>Imposta</label>' + sc('pf-a5', [['15', '15%'], ['5', '5% (primi 5 anni)']], 'v') + '</div>'
      + '<div class="campo pf-forf pf-inps"><label>Sconto del 35% sui contributi INPS?</label>' + sc('pf-r35', [['0', 'No'], ['1', 'Sì, ce l\'ho']], 'v') + '</div>'
      + '<div class="campo pf-ord"><label>Ogni quanto paghi l\'IVA?</label>' + sc('pf-iva', [['trimestrale', 'Ogni 3 mesi'], ['mensile', 'Ogni mese']], 'v') + '</div>'
      + '<div class="campo pf-ord pf-indiv"><label for="pf-spese">Spese dell\'anno, circa (facoltativo)</label><input id="pf-spese" inputmode="decimal" value="' + esc(p.spese_anno != null ? String(p.spese_anno).replace('.', ',') : '') + '" placeholder="Es. 12.000"><div class="err-campo" id="pf-spese-e"></div></div>'
      + '<div class="campo"><label for="pf-perc">Lucia ti ha detto una % da mettere da parte? (facoltativo)</label><input id="pf-perc" inputmode="decimal" value="' + esc(p.perc_commercialista != null ? String(p.perc_commercialista).replace('.', ',') : '') + '" placeholder="Es. 30"><div class="err-campo" id="pf-perc-e"></div></div>'
      + '</div><div class="err-campo" id="pf-e" style="margin-top:10px"></div><div class="az"><button type="button" class="btn b2" id="pf-annulla">Annulla</button><button type="button" class="btn" id="pf-salva">Salva</button></div></div>';
    function segna() {
      var soc = st.forma === 'societa_persone' || st.forma === 'srl', reg = soc ? 'ordinario' : st.regime, inps = st.cassa === 'artigiani' || st.cassa === 'commercianti';
      var acc = { 'pf-forma': st.forma, 'pf-regime': st.regime, 'pf-cassa': st.cassa, 'pf-coeff': st.coeff, 'pf-a5': st.a5 ? '5' : '15', 'pf-r35': st.r35 ? '1' : '0', 'pf-iva': st.iva };
      Object.keys(acc).forEach(function (id) { box.querySelectorAll('#' + id + ' button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === acc[id]); }); });
      var vedi = function (cl, si) { box.querySelectorAll(cl).forEach(function (e) { e.style.display = si ? '' : 'none'; }); };
      /* l'ordine conta: una casella puo' avere piu' classi, vince l'ultima che la spegne */
      vedi('.pf-forf', reg === 'forfettario'); vedi('.pf-ord', reg === 'ordinario');
      if (soc) vedi('.pf-indiv', false); else vedi('.pf-indiv:not(.pf-forf):not(.pf-ord)', true);
      if (reg === 'forfettario') vedi('.pf-inps', inps);
      document.getElementById('pf-coeff-altro').style.display = st.coeff === 'altro' ? '' : 'none';
    }
    var chiavi = { 'pf-forma': 'forma', 'pf-regime': 'regime', 'pf-cassa': 'cassa', 'pf-coeff': 'coeff', 'pf-iva': 'iva' };
    Object.keys(chiavi).forEach(function (id) { box.querySelectorAll('#' + id + ' button').forEach(function (b) { b.onclick = function () { st[chiavi[id]] = b.dataset.v; segna(); }; }); });
    box.querySelectorAll('#pf-a5 button').forEach(function (b) { b.onclick = function () { st.a5 = b.dataset.v === '5'; segna(); }; });
    box.querySelectorAll('#pf-r35 button').forEach(function (b) { b.onclick = function () { st.r35 = b.dataset.v === '1'; segna(); }; });
    segna(); pulisciErrori(box);
    ctrAttacca('profilo', box, { regole: function (L) { return CtrRegole.profilo(L, { annoOra: D.anno }); },
      mappa: { anno: 'pf-anno', a5: 'pf-a5', coeffAltro: 'pf-coeff-altro', spese: 'pf-spese', perc: 'pf-perc' },
      valori: { regime: function () { return (st.forma === 'societa_persone' || st.forma === 'srl') ? 'ordinario' : st.regime; },
        a5: function () { return st.a5 ? '5' : '15'; }, coeff: function () { return st.coeff; } } });
    document.getElementById('pf-annulla').onclick = function () { box.innerHTML = ''; };
    document.getElementById('pf-salva').onclick = function () { salvaProfilo(st, this); };
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  async function salvaProfilo(st, btn) {
    var ok = true;
    function e(id, t) { var x = document.getElementById(id); if (x) x.textContent = t; if (t) ok = false; }
    ['pf-anno-e', 'pf-coeff-altro-e', 'pf-spese-e', 'pf-perc-e', 'pf-e'].forEach(function (id) { e(id, ''); }); ok = true;
    var soc = st.forma === 'societa_persone' || st.forma === 'srl', regime = soc ? 'ordinario' : st.regime;
    var annoT = document.getElementById('pf-anno').value.trim(), anno = annoT ? +annoT : null;
    if (annoT && !(/^\d{4}$/.test(annoT) && anno >= 1950 && anno <= D.anno)) e('pf-anno-e', 'Scrivi l\'anno con 4 cifre, es. 2026.');
    var coeff = null;
    if (regime === 'forfettario') {
      coeff = st.coeff === 'altro' ? leggiNum(document.getElementById('pf-coeff-altro').value) : +st.coeff;
      if (!(coeff > 0 && coeff <= 100)) e('pf-coeff-altro-e', 'Scrivi il coefficiente: un numero da 1 a 100.');
    }
    var speseT = document.getElementById('pf-spese').value.trim(), spese = speseT ? leggiNum(speseT) : null;
    if (speseT && spese == null) e('pf-spese-e', 'Scrivi un numero, es. 12.000');
    var percT = document.getElementById('pf-perc').value.trim(), perc = percT ? leggiNum(percT) : null;
    if (percT && !(perc != null && perc >= 0 && perc <= 100)) e('pf-perc-e', 'Scrivi un numero da 0 a 100.');
    if (!ok) { ctrBlocco('profilo'); return; }
    var riga = { user_id: uid, forma: st.forma, regime: regime, cassa: st.cassa, anno_inizio: anno, coeff: coeff,
      aliquota_5: regime === 'forfettario' && st.a5, riduzione35: regime === 'forfettario' && st.r35 && (st.cassa === 'artigiani' || st.cassa === 'commercianti'),
      iva: regime === 'ordinario' ? st.iva : null, spese_anno: regime === 'ordinario' && !soc ? spese : null, perc_commercialista: perc, aggiornato_il: new Date().toISOString() };
    var r = await conBottone(btn, 'Salvo…', function () { return sb.from('gest_fisco_profilo').upsert(riga, { onConflict: 'user_id' }).select('user_id'); });
    if (r.error || !r.data || !r.data.length) { e('pf-e', (r.error && r.error.message) || 'Non si è salvato. Riprova.'); return; }
    D.fisco = riga; conta(); vF24();
    if (window.tiSpunta) window.tiSpunta('Profilo salvato');
  }

  /* ---------- L'ASSISTENZA NEI MODULI (passo 7, 2 dic 2026) ----------
     Come «IL CONTROLLORE» del gestionale (js/gest-ai-moduli.js): una casella
     scritta male diventa ROSSA «DA CORREGGERE», una da vedere ARANCIO «DA
     GUARDARE», una scritta bene VERDE. Si accende uscendo dalla casella e
     col tasto «Controlla che sia giusto». Mentre batti non succede niente.
     ⛔ Le regole NON stanno qui: stanno in js/ctr-regole.js (CtrRegole), le
        stesse del gestionale. Qui c'e' solo la macchina che le mostra.
     ⛔ Avvisa e basta. Il Salva ferma solo quello che fermava gia' prima
        (le cose senza cui non si salva, o lo SDI rifiuta la fattura).
     L'AI solo col suo tasto, solo nella fattura a mano: 1 credito. */
  var CTR_PAROLA = { rosso: 'DA CORREGGERE', arancio: 'DA GUARDARE' };
  var CTRM = {};
  function ctrEl(m, campo) { return document.getElementById((m.mappa && m.mappa[campo]) || campo); }
  function ctrSiVede(el) { return !!(el && el.getClientRects().length); }
  function ctrLista(m) {
    var L = {
      get: function (k) {
        if (m.valori && m.valori[k]) return String(m.valori[k]() || '').trim();
        var e = ctrEl(m, k); return e && e.value != null ? String(e.value).trim() : '';
      },
      tipo: function () { return m.tipo ? m.tipo() : 'privato'; }
    };
    var l = [];
    try { l = m.regole(L) || []; } catch (e) { console.warn('[controllore]', e); l = []; }
    return l.map(function (s) { return s && { el: ctrEl(m, s.campo), grave: s.grave, dice: s.dice }; })
      .filter(function (s) { return s && s.el && m.box.contains(s.el) && ctrSiVede(s.el); });
  }
  function ctrCampo(el) { return (el.closest && el.closest('.campo')) || el.parentNode; }
  function ctrTogli(el) {
    if (!el) return;
    el.classList.remove('ctr-rosso', 'ctr-arancio', 'ctr-verde');
    ctrCampo(el).querySelectorAll('.ctr-msg').forEach(function (x) { if (x.dataset.per === el.id) x.remove(); });
  }
  function ctrSegna(s) {
    s.el.classList.add('ctr-' + s.grave);
    var msg = document.createElement('div');
    msg.className = 'ctr-msg ctr-msg--' + s.grave; msg.dataset.per = s.el.id;
    var mk = document.createElement('span'); mk.className = 'ctr-mk'; mk.textContent = CTR_PAROLA[s.grave] || '';
    var tx = document.createElement('span'); tx.className = 'ctr-msg-t'; tx.textContent = s.dice;   /* testo, mai HTML */
    msg.appendChild(mk); msg.appendChild(tx);
    var campo = ctrCampo(s.el), err = campo.querySelector(':scope > .err-campo');
    campo.insertBefore(msg, err || null);
  }
  /* verde = «scritto bene», non «giusto»: 50 € al posto di 500 € resta verde */
  function ctrVerde(el, l) {
    if (!el || el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA') return;
    var ty = (el.type || '').toLowerCase();
    if (ty === 'file' || ty === 'checkbox' || ty === 'radio' || ty === 'hidden' || ty === 'search') return;
    if (!String(el.value || '').trim() || l.some(function (s) { return s.el === el; })) { el.classList.remove('ctr-verde'); return; }
    el.classList.add('ctr-verde');
  }
  function ctrBarra(m, l) {
    var mod = m.box, az = mod.querySelector('.az'); if (!az) return;
    var b = mod.querySelector('.via-libera');
    if (!b) {
      b = document.createElement('button'); b.type = 'button'; b.className = 'via-libera';
      b.addEventListener('click', function () { if (!b.classList.contains('si')) ctrGuardaTutto(m); });
      az.parentNode.insertBefore(b, az);
    }
    l = l || ctrLista(m);
    var rossi = l.filter(function (s) { return s.grave === 'rosso'; }).length, altri = l.length - rossi;
    b.classList.remove('si', 'no', 'forse');
    if (!l.length) { b.classList.add('si'); b.textContent = '✓ Via libera: tutto scritto bene'; return; }
    var pezzi = [];
    if (rossi) pezzi.push(rossi + ' da correggere');
    if (altri) pezzi.push(altri + ' da guardare');
    b.classList.add(rossi ? 'no' : 'forse');
    b.textContent = '✗ ' + pezzi.join(', ') + ' — tocca qui per vederle' + (rossi ? '' : '. Puoi salvare lo stesso');
  }
  /* uscendo da una casella si guarda quella; e si rifanno i segni gia'
     accesi, perche' una scelta ne cambia un'altra (il fornitore sceglie
     da dove viene, il privato non ha la partita IVA) */
  function ctrGuardaUna(m, el) {
    if (!el || !el.id) return;
    var l = ctrLista(m);
    var gia = Array.prototype.slice.call(m.box.querySelectorAll('.ctr-rosso,.ctr-arancio'));
    if (gia.indexOf(el) < 0) gia.push(el);
    gia.forEach(function (x) { ctrTogli(x); l.filter(function (s) { return s.el === x; }).forEach(ctrSegna); ctrVerde(x, l); });
    ctrBarra(m, l);
  }
  function ctrGuardaTutto(m) {
    m.box.querySelectorAll('.ctr-msg').forEach(function (x) { x.remove(); });
    m.box.querySelectorAll('.ctr-rosso,.ctr-arancio,.ctr-verde').forEach(function (x) { x.classList.remove('ctr-rosso', 'ctr-arancio', 'ctr-verde'); });
    var l = ctrLista(m);
    l.forEach(ctrSegna);
    m.box.querySelectorAll('input,textarea').forEach(function (e) { ctrVerde(e, l); });
    ctrBarra(m, l);
    if (!l.length) { if (window.tiSpunta) window.tiSpunta('Tutto scritto bene'); return l; }
    var primo = m.box.querySelector('.ctr-msg');
    if (primo) primo.scrollIntoView({ block: 'center', behavior: 'smooth' });
    return l;
  }
  /* il Salva si e' fermato (le stesse cose di prima): si accende tutto, e
     dove c'e' gia' la scritta rossa del Salva non se ne mette una seconda */
  function ctrBlocco(tipo) {
    var m = CTRM[tipo]; if (!m || !document.body.contains(m.box)) return;
    ctrGuardaTutto(m);
    var primo = null;
    m.box.querySelectorAll('.err-campo').forEach(function (er) {
      if (!er.textContent) return;
      var campo = er.closest('.campo');
      if (campo) {
        campo.querySelectorAll('.ctr-msg').forEach(function (x) { x.remove(); });
        var c = campo.querySelector('input,.scelte'); if (c) { c.classList.remove('ctr-verde', 'ctr-arancio'); c.classList.add('ctr-rosso'); }
      }
      if (!primo) primo = er;
    });
    if (primo) primo.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function ctrAttacca(tipo, box, cfg) {
    var mod = box.querySelector('.modulo') || box;
    var m = { box: mod, mappa: cfg.mappa || {}, regole: cfg.regole, valori: cfg.valori, tipo: cfg.tipo, ai: cfg.ai };
    CTRM[tipo] = m;
    var az = mod.querySelector('.az');
    if (az) {
      var h = '<button type="button" class="btn b2 ctr-tasto">Controlla che sia giusto</button>'
        + (cfg.ai ? '<button type="button" class="btn b2 ctr-tasto-ai emilia-btn"><span class="ctr-ai-lungo">Fai controllare anche a Emilia · 1 credito</span><span class="ctr-ai-corto">Controllo di Emilia · 1 credito</span></button>' : '');
      az.insertAdjacentHTML('afterbegin', h);
      az.querySelector('.ctr-tasto').onclick = function () { ctrGuardaTutto(m); };
      var bai = az.querySelector('.ctr-tasto-ai'); if (bai) bai.onclick = function () { ctrAi(m, bai); };
    }
    /* ⛔ provato col banco: scrivi, poi premi SUBITO «Controlla» o «Salva»:
       uscendo dalla casella compariva il segno, i pulsanti scendevano di
       qualche riga e il clic andava a vuoto. Se il dito e' gia' sui
       pulsanti, uscendo non si segna niente: ci pensa il pulsante. */
    var suiTasti = false;
    if (az) az.addEventListener('pointerdown', function () { suiTasti = true; setTimeout(function () { suiTasti = false; }, 800); });
    mod.addEventListener('focusout', function (e) {
      var t = e.target;
      if (suiTasti || (az && e.relatedTarget && az.contains(e.relatedTarget))) return;
      if (t && t.id && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) ctrGuardaUna(m, t);
    });
    mod.addEventListener('input', function (e) { var t = e.target; if (t && t.classList && (t.classList.contains('ctr-rosso') || t.classList.contains('ctr-arancio') || t.classList.contains('ctr-verde'))) ctrGuardaUna(m, t); });
    mod.addEventListener('change', function (e) { var t = e.target; if (t && t.id && (t.tagName === 'SELECT' || t.type === 'file' || t.type === 'date')) ctrGuardaUna(m, t); });
    mod.addEventListener('click', function (e) {
      var b = e.target && e.target.closest && e.target.closest('.scelte button'); if (!b) return;
      setTimeout(function () { ctrGuardaUna(m, b.closest('.scelte')); }, 0);
    });
    if (cfg.subito) setTimeout(function () { ctrGuardaTutto(m); }, 0);
  }
  /* il tasto dell'AI: legge solo cosa fatturi (niente dati del cliente),
     e quello che dice e' sempre «DA GUARDARE», in un riquadro suo */
  async function ctrAi(m, btn) {
    var desc = String((ctrEl(m, 'desc') || {}).value || '').trim();
    if (!desc) { await avvisa('Scrivi prima cosa fatturi: l\'AI rilegge quella riga.'); return; }
    var euro = String((ctrEl(m, 'euro') || {}).value || '').trim();
    var testo = 'Voci:\n1. ' + desc + '  [quantità 1' + (euro ? ', prezzo ' + euro + ' €' : '') + ']';
    var riq = m.box.querySelector('.ctr-ai');
    if (!riq) { riq = document.createElement('div'); riq.className = 'ctr-ai'; var vl = m.box.querySelector('.via-libera') || m.box.querySelector('.az'); vl.parentNode.insertBefore(riq, vl); }
    riq.innerHTML = '<div class="ctr-ai-cap">L\'AI sta rileggendo…</div><div class="ctr-ai-sub">Ci mette fino a un minuto.</div>';
    btn.disabled = true;
    try {
      var r = await fetch('https://nacvrsgkyfavykxjxszu.supabase.co/functions/v1/ai-generate', { method: 'POST',
        headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: JSON.stringify({ feature: 'controllo_documento', input: testo }) });
      var j = await r.json().catch(function () { return {}; });
      if (r.status === 402) { riq.innerHTML = '<div class="ctr-ai-cap">Crediti AI finiti</div><div class="ctr-ai-sub">Ricaricali dal gestionale, poi riprova.</div>'; return; }
      if (!r.ok) throw new Error(j.error || 'L\'AI non ha risposto. Riprova fra un attimo.');
      var out = {}; try { out = JSON.parse(j.result || '{}'); } catch (e) { out = {}; }
      var segn = Array.isArray(out.segnalazioni) ? out.segnalazioni : [];
      var righe = segn.slice(0, 6).map(function (s) { var che = String((s && s.problema) || '').trim(); return che ? '<div class="ctr-ai-riga"><span class="ctr-mk">DA GUARDARE</span>' + esc(che) + '</div>' : ''; }).join('');
      riq.innerHTML = righe
        ? '<div class="ctr-ai-cap">L\'AI l\'ha riletta</div><div class="ctr-ai-sub">Sono cose da guardare, non per forza da correggere: l\'AI può sbagliare.</div>' + righe
        : '<div class="ctr-ai-cap">L\'AI l\'ha riletta: niente da dire ✔</div>';
    } catch (e) {
      riq.innerHTML = '<div class="ctr-ai-cap">L\'AI non è riuscita a rileggerla</div><div class="ctr-ai-sub">' + esc((e && e.message) || 'Riprova fra un attimo.') + '</div>';
    } finally { btn.disabled = false; }
  }

  /* ---------- attrezzi per i file (foto o PDF, come gli acquisti) ---------- */
  function fileNo(f) {
    if (!f) return '';
    if (!/^(application\/pdf|image\/)/.test(f.type)) return 'Va bene solo una foto o un PDF.';
    if (!f.size) return 'Il file è vuoto.';
    if (f.size > 10 * 1024 * 1024) return 'Il file pesa più di 10 MB: fanne una foto più leggera.';
    return '';
  }
  /* l'avviso rosso sotto una casella sparisce appena la si corregge */
  function pulisciErrori(box) {
    box.addEventListener('input', function (e) {
      var id = e.target && e.target.id; if (!id) return;
      var x = document.getElementById(id + '-e') || document.getElementById(id.replace(/-(citta|prov)$/, '-cap') + '-e');
      if (x) x.textContent = '';
    });
  }
  function nomeSicuro(f, base) {
    var ext = f.type === 'application/pdf' ? 'pdf' : (/png/.test(f.type) ? 'png' : (/webp/.test(f.type) ? 'webp' : 'jpg'));
    return String(base || f.name || 'file').replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60) + '.' + ext;
  }

  /* ---------- DOCUMENTI ----------
     Come js/gest-documenti-azienda.js: gest_foto tipo doc_azienda, file in
     <utente>/documenti/, scadenza = una riga di gest_scadenze (documento_id).
     Elimina = nel Cestino del gestionale insieme alla sua scadenza (stesso
     istante in eliminato_il: il Cestino li riporta su insieme). */
  var DOC_CAT = ['Partita IVA', 'Dichiarazioni dei redditi', 'Assicurazione', 'DURC', 'Visura camerale', 'Contratti', 'Altro'];
  function vDoc() {
    var h = '<h1>Documenti</h1>' + perchi('p-te', 'Per te');
    h += '<div class="barra"><button type="button" class="btn" id="doc-nuovo">+ Aggiungi un documento</button></div><div id="doc-modulo"></div>';
    if (!D.doc.length) h += '<div class="vuoto">Ancora nessun documento.</div>';
    h += D.doc.map(function (d) {
      var g = giorniA(d.scadenza);
      var tag = d.scadenza ? '<span class="tag ' + (g != null && g <= 30 ? 't-no' : 't-grigio') + '">' + (g != null && g < 0 ? 'Scaduto il ' : 'Scade il ') + dIt(d.scadenza) + '</span>' : '';
      return '<div class="riga"><div class="chi"><b>' + esc(d.nome_file || 'Documento') + '</b><small>' + esc(d.categoria || 'Altro') + ' · salvato il ' + dIt(String(d.created_at).slice(0, 10)) + '</small></div>' + tag
        + '<button type="button" class="btn b2" ' + BTN_P + ' data-apri="' + esc(d.storage_path) + '">Apri il file</button>'
        + '<button type="button" class="btn b2" ' + BTN_P + ' data-docmod="' + esc(d.id) + '">Modifica</button>'
        + '<button type="button" class="btn rosso-b" ' + BTN_P + ' data-docdel="' + esc(d.id) + '">Elimina</button></div>';
    }).join('');
    main.innerHTML = h;
    document.getElementById('doc-nuovo').addEventListener('click', function () { moduloDoc(null); });
    main.querySelectorAll('[data-apri]').forEach(function (b) { b.addEventListener('click', function () { apriFile(b.dataset.apri); }); });
    main.querySelectorAll('[data-docmod]').forEach(function (b) { b.addEventListener('click', function () { moduloDoc(trovaDoc(b.dataset.docmod)); }); });
    main.querySelectorAll('[data-docdel]').forEach(function (b) { b.addEventListener('click', function () { eliminaDoc(trovaDoc(b.dataset.docdel)); }); });
  }
  function trovaDoc(id) { return D.doc.find(function (x) { return String(x.id) === String(id); }); }
  function moduloDoc(d) {
    var box = document.getElementById('doc-modulo'); if (!box) return;
    /* 1 dic: niente categoria accesa da sola (salvava «Partita IVA» senza volerlo).
       Scelto il file, nome e categoria li propone docNomeDaFile (js/doc-nome-file.js). */
    var st = { cat: (d && d.categoria) || '', file: null, toccata: !!d };
    box.innerHTML = '<div class="modulo"><h2>' + (d ? 'Modifica il documento' : 'Nuovo documento') + '</h2><div class="cols">'
      + '<div class="campo"><label for="dc-nome">Nome</label><input id="dc-nome" value="' + esc(d ? d.nome_file : '') + '" placeholder="Es. Certificato partita IVA"><div class="err-campo" id="dc-nome-e"></div></div>'
      + '<div class="campo"><label>Categoria</label><div class="scelte" id="dc-cat">' + DOC_CAT.map(function (c) { return '<button type="button" data-c="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div><div class="err-campo" id="dc-cat-e"></div></div>'
      + '<div class="campo"><label for="dc-scad">Scade il (facoltativo)</label><input id="dc-scad" type="date" value="' + esc((d && d.scadenza) || '') + '"></div>'
      + '<div class="campo"><label for="dc-file">' + (d ? 'Cambia il file (facoltativo)' : 'Il file (foto o PDF)') + '</label><input id="dc-file" type="file" accept="application/pdf,image/*"><div class="err-campo" id="dc-file-e"></div></div>'
      + '</div><div class="az"><button type="button" class="btn b2" id="dc-annulla">Annulla</button><button type="button" class="btn" id="dc-salva">Salva</button></div></div>';
    function segna() { box.querySelectorAll('#dc-cat button').forEach(function (b) { b.classList.toggle('on', b.dataset.c === st.cat); }); }
    segna();
    box.querySelectorAll('#dc-cat button').forEach(function (b) { b.onclick = function () { st.cat = b.dataset.c; st.toccata = true; segna(); document.getElementById('dc-cat-e').textContent = ''; }; });
    document.getElementById('dc-file').addEventListener('change', function (e) {
      st.file = e.target.files && e.target.files[0] || null; document.getElementById('dc-file-e').textContent = fileNo(st.file);
      if (!st.file || !window.docNomeDaFile) return;
      var g = window.docNomeDaFile(st.file.name), n = document.getElementById('dc-nome');
      if (!n.value.trim() && g.nome) { n.value = g.nome; document.getElementById('dc-nome-e').textContent = ''; }
      if (!st.toccata && g.categoria) { st.cat = g.categoria; segna(); document.getElementById('dc-cat-e').textContent = ''; }
    });
    pulisciErrori(box);
    ctrAttacca('doc', box, { regole: function (L) { return CtrRegole.documento(L, { nuovo: !d }); },
      mappa: { nome: 'dc-nome', cat: 'dc-cat', scad: 'dc-scad', file: 'dc-file' },
      valori: { cat: function () { return st.cat; }, file: function () { return st.file ? 'si' : ''; } } });
    document.getElementById('dc-annulla').onclick = function () { box.innerHTML = ''; };
    document.getElementById('dc-salva').onclick = function () { salvaDoc(d, st, this); };
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    document.getElementById('dc-nome').focus();
  }
  /* la scadenza del documento: una riga di gest_scadenze (come docAzScadenza) */
  async function scadenzaDoc(docId, nome, cat, data) {
    var gia = await sb.from('gest_scadenze').select('id').eq('user_id', uid).eq('documento_id', docId).is('eliminato_il', null);
    if (gia.error) return 'la scadenza però non è salvata';
    var riga = (gia.data || [])[0], x;
    if (!data) {
      if (riga) { x = await sb.from('gest_scadenze').delete().eq('id', riga.id).eq('user_id', uid).select('id'); if (x.error) return 'la scadenza vecchia non si è tolta'; }
      return '';
    }
    if (riga) {
      x = await sb.from('gest_scadenze').update({ titolo: nome, tipo_pratica: cat, data_scadenza: data, stato: 'aperta', avvisi: null }).eq('id', riga.id).eq('user_id', uid).select('id');
      return (x.error || !x.data || !x.data.length) ? 'la scadenza però non è aggiornata' : '';
    }
    x = await sb.from('gest_scadenze').insert({ user_id: uid, mestiere_id: REP, titolo: nome, tipo_pratica: cat, data_scadenza: data, stato: 'aperta', avvisa: true, documento_id: docId }).select('id');
    return (x.error || !x.data || !x.data.length) ? 'la scadenza però non è salvata' : '';
  }
  async function salvaDoc(d, st, btn) {
    var nome = document.getElementById('dc-nome').value.trim(), scad = document.getElementById('dc-scad').value || '';
    var ok = true;
    function e(id, t) { document.getElementById(id).textContent = t; if (t) ok = false; }
    e('dc-nome-e', nome ? '' : 'Scrivi il nome del documento.');
    e('dc-cat-e', st.cat ? '' : 'Scegli la categoria.');
    e('dc-file-e', (!d && !st.file) ? 'Scegli il file (foto o PDF).' : fileNo(st.file));
    if (!ok) { ctrBlocco('doc'); return; }
    var msg = await conBottone(btn, 'Salvo…', async function () {
      var path = null;
      if (st.file) {
        path = uid + '/documenti/' + Date.now() + '_' + nomeSicuro(st.file);
        var up = await sb.storage.from(BUCKET).upload(path, st.file, { contentType: st.file.type });
        if (up.error) return { err: 'Il file non si è caricato. Riprova.' };
      }
      var docId;
      if (d) {
        var patch = { nome_file: nome, categoria: st.cat, scadenza: scad || null }; if (path) patch.storage_path = path;
        var u = await sb.from('gest_foto').update(patch).eq('id', d.id).eq('user_id', uid).select('id');
        if (u.error || !u.data || !u.data.length) { if (path) try { await sb.storage.from(BUCKET).remove([path]); } catch (x) {} return { err: 'Non si è salvato. Riprova.' }; }
        docId = d.id;
      } else {
        var ins = await sb.from('gest_foto').insert({ user_id: uid, tipo: 'doc_azienda', operatore: 'Capo', storage_path: path, nome_file: nome, categoria: st.cat, scadenza: scad || null, size_byte: st.file.size }).select('id');
        if (ins.error || !ins.data || !ins.data.length) { try { await sb.storage.from(BUCKET).remove([path]); } catch (x) {} return { err: 'Non si è salvato. Riprova.' }; }
        docId = ins.data[0].id;
      }
      return { scad: await scadenzaDoc(docId, nome, st.cat, scad) };
    });
    if (msg.err) { await avvisa(msg.err); return; }
    if (msg.scad) await avvisa('Documento salvato, ' + msg.scad + '.');
    await carica(); vDoc();
  }
  async function eliminaDoc(d) {
    if (!d) return;
    if (!(await chiedi('Elimino «' + String(d.nome_file || 'documento').slice(0, 80) + '»?\nVa nel Cestino del gestionale con la sua scadenza: da lì si può riprendere.', { si: 'Sì, elimina', no: 'No', rosso: true }))) return;
    var ora = new Date().toISOString();
    var x = await sb.from('gest_foto').update({ eliminato_il: ora }).eq('id', d.id).eq('user_id', uid).select('id');
    if (x.error || !x.data || !x.data.length) { await avvisa('Non sono riuscito a eliminarlo. Riprova.'); return; }
    await sb.from('gest_scadenze').update({ eliminato_il: ora }).eq('documento_id', d.id).eq('user_id', uid).is('eliminato_il', null).select('id');
    await carica(); vDoc();
  }

  /* ---------- NOTE E PROMEMORIA (2 dic 2026) ----------
     Appunti di Alessio (tabella sito_note). Con una data diventano un
     promemoria: dal giorno scelto sono rossi qui e in «Da fare oggi»
     finché non si preme «Fatto». In cima le ultime salvate. */
  function noteDaFare() { return (D.note || []).filter(function (n) { return n.ricorda_il && !n.fatta && n.ricorda_il <= oggi(); }); }
  function trovaNota(id) { return (D.note || []).find(function (x) { return String(x.id) === String(id); }); }
  function vNote() {
    var h = '<h1>Note e promemoria</h1>' + perchi('p-te', 'Per te');
    h += '<div class="barra"><button type="button" class="btn" id="nt-nuova">+ Nuova nota</button></div><div id="nt-modulo"></div>';
    if (!D.note.length) h += '<div class="vuoto">Ancora nessuna nota.</div>';
    h += D.note.map(function (n) {
      var g = giorniA(n.ricorda_il), oraSi = n.ricorda_il && !n.fatta && g != null && g <= 0;
      var tag = n.ricorda_il ? (n.fatta ? '<span class="tag t-ok">Fatto</span>' : '<span class="tag ' + (oraSi ? 't-no' : 't-grigio') + '">' + (oraSi ? 'Da fare: ' : 'Ricordamelo il ') + dIt(n.ricorda_il) + '</span>') : '';
      return '<div class="riga' + (oraSi ? ' riga-rossa' : '') + '"><div class="chi"><b>' + esc(n.titolo) + '</b>'
        + (n.testo ? '<div style="white-space:pre-wrap;margin:6px 0 4px">' + esc(n.testo) + '</div>' : '')
        + '<small>Scritta il ' + dIt(String(n.created_at).slice(0, 10)) + '</small></div>' + tag
        + (n.ricorda_il && !n.fatta ? '<button type="button" class="btn b2" ' + BTN_P + ' data-ntfatto="' + esc(n.id) + '">Fatto</button>' : '')
        + '<button type="button" class="btn b2" ' + BTN_P + ' data-ntmod="' + esc(n.id) + '">Modifica</button>'
        + '<button type="button" class="btn rosso-b" ' + BTN_P + ' data-ntdel="' + esc(n.id) + '">Elimina</button></div>';
    }).join('');
    main.innerHTML = h;
    document.getElementById('nt-nuova').addEventListener('click', function () { moduloNota(null); });
    main.querySelectorAll('[data-ntmod]').forEach(function (b) { b.addEventListener('click', function () { moduloNota(trovaNota(b.dataset.ntmod)); }); });
    main.querySelectorAll('[data-ntfatto]').forEach(function (b) { b.addEventListener('click', function () { notaFatta(trovaNota(b.dataset.ntfatto)); }); });
    main.querySelectorAll('[data-ntdel]').forEach(function (b) { b.addEventListener('click', function () { eliminaNota(trovaNota(b.dataset.ntdel)); }); });
  }
  function moduloNota(n) {
    var box = document.getElementById('nt-modulo'); if (!box) return;
    box.innerHTML = '<div class="modulo"><h2>' + (n ? 'Modifica la nota' : 'Nuova nota') + '</h2><div class="cols">'
      + '<div class="campo"><label for="nt-tit">Titolo</label><input id="nt-tit" value="' + esc(n ? n.titolo : '') + '" placeholder="Es. Chiedere a Lucia"><div class="err-campo" id="nt-tit-e"></div></div>'
      + '<div class="campo"><label for="nt-data">Ricordamelo il (facoltativo)</label><input id="nt-data" type="date" value="' + esc((n && n.ricorda_il) || '') + '"></div>'
      + '<div class="campo" style="grid-column:1/-1"><label for="nt-testo">Appunti</label><textarea id="nt-testo" rows="6" style="min-height:140px">' + esc(n ? (n.testo || '') : '') + '</textarea></div>'
      + '</div><div class="err-campo" id="nt-e"></div><div class="az"><button type="button" class="btn b2" id="nt-annulla">Annulla</button><button type="button" class="btn" id="nt-salva">Salva</button></div></div>';
    pulisciErrori(box);
    ctrAttacca('nota', box, { regole: function (L) { return CtrRegole.nota(L, { dataPrima: n && n.ricorda_il }); }, mappa: { tit: 'nt-tit', data: 'nt-data' } });
    document.getElementById('nt-annulla').onclick = function () { box.innerHTML = ''; };
    document.getElementById('nt-salva').onclick = function () { salvaNota(n, this); };
    document.getElementById('nt-tit').focus();
  }
  async function salvaNota(n, btn) {
    var tit = document.getElementById('nt-tit').value.trim();
    var testo = document.getElementById('nt-testo').value.trim();
    var data = document.getElementById('nt-data').value || null;
    if (!tit) { document.getElementById('nt-tit-e').textContent = 'Scrivi un titolo.'; ctrBlocco('nota'); return; }
    var riga = { titolo: tit.slice(0, 200), testo: testo.slice(0, 5000), ricorda_il: data };
    if (n && data !== n.ricorda_il) riga.fatta = false;   /* data nuova: torna da fare */
    btn.disabled = true;
    var x = n ? await sb.from('sito_note').update(riga).eq('id', n.id).eq('user_id', uid).select('id')
              : await sb.from('sito_note').insert(Object.assign({ user_id: uid }, riga)).select('id');
    btn.disabled = false;
    if (x.error || !x.data || !x.data.length) { document.getElementById('nt-e').textContent = 'Non sono riuscito a salvare. Riprova.'; return; }
    await carica(); vNote();
  }
  async function notaFatta(n) {
    if (!n) return;
    var x = await sb.from('sito_note').update({ fatta: true }).eq('id', n.id).eq('user_id', uid).select('id');
    if (x.error || !x.data || !x.data.length) { await avvisa('Non sono riuscito a segnarla. Riprova.'); return; }
    await carica(); vNote();
  }
  async function eliminaNota(n) {
    if (!n) return;
    if (!(await chiedi('Elimino la nota «' + String(n.titolo || '').slice(0, 80) + '»?', { si: 'Sì, elimina', no: 'No', rosso: true }))) return;
    var x = await sb.from('sito_note').update({ eliminato_il: new Date().toISOString() }).eq('id', n.id).eq('user_id', uid).select('id');
    if (x.error || !x.data || !x.data.length) { await avvisa('Non sono riuscito a eliminarla. Riprova.'); return; }
    await carica(); vNote();
  }

  /* ---------- SPESE DI FAMIGLIA PER LA DICHIARAZIONE ----------
     SEPARATE dagli acquisti del sito (tabella sito_spese_famiglia).
     ⛔ Raccoglie e manda a Lucia: NON calcola detrazioni, non dice cosa
        si scarica. Le regole le dice Lucia (docs/da-confermare-al-commercialista.md). */
  var FAM_CAT = [['dentista', 'Dentista'], ['mediche', 'Spese mediche'], ['farmacia', 'Farmacia'], ['sport', 'Sport del bambino'], ['altro', 'Altro']];
  var FAM_CHI = [['io', 'Io'], ['moglie', 'Moglie'], ['figlio', 'Figlio']];
  function nomeDi(l, k) { var x = l.find(function (y) { return y[0] === k; }); return x ? x[1] : k; }
  function vFam() {
    var anno = new Date().getFullYear();
    var haScorso = D.fam.some(function (x) { return String(x.data).slice(0, 4) === String(anno - 1); });
    var h = '<h1>Spese di famiglia per la dichiarazione</h1>' + perchi('p-lucia', 'Per Lucia');
    h += '<div class="barra"><button type="button" class="btn" id="fam-nuova">+ Aggiungi una spesa</button>'
      + (haScorso ? '<button type="button" class="btn b2" data-famlucia="' + (anno - 1) + '">Manda a Lucia: tutto il ' + (anno - 1) + '</button>' : '')
      + '<button type="button" class="btn b2" data-famlucia="' + anno + '">Manda a Lucia: tutto il ' + anno + '</button></div><div id="fam-modulo"></div>';
    if (!D.fam.length) h += '<div class="vuoto">Ancora nessuna spesa. Premi «+ Aggiungi una spesa» e fai la foto allo scontrino o alla ricevuta.</div>';
    var gruppi = {}, ordine = [];
    D.fam.forEach(function (x) { var k = String(x.data || '').slice(0, 7); if (!gruppi[k]) { gruppi[k] = []; ordine.push(k); } gruppi[k].push(x); });
    ordine.forEach(function (k) {
      var l = gruppi[k], tot = l.reduce(function (t, x) { return t + cent(x.importo); }, 0) / 100, mm = /^(\d{4})-(\d{2})/.exec(k);
      h += '<div class="mese">' + (mm ? cap(MESI[+mm[2] - 1]) + ' ' + mm[1] : 'Senza data') + ' · ' + l.length + (l.length === 1 ? ' spesa' : ' spese') + ' · ' + eur(tot) + '</div>';
      h += l.map(function (x) {
        var ric = x.storage_path ? '<button type="button" class="tag t-ok" style="border:none;cursor:pointer" data-apri="' + esc(x.storage_path) + '">Ricevuta ✓</button>' : '<span class="tag t-no">Manca la ricevuta</span>';
        return '<div class="riga"><div class="chi"><b>' + esc(nomeDi(FAM_CAT, x.categoria)) + ' · ' + esc(nomeDi(FAM_CHI, x.chi)) + '</b><small>' + [dIt(x.data), x.note].filter(Boolean).map(esc).join(' · ') + '</small></div>'
          + ric + (x.mandata_lucia_il ? '<span class="tag t-grigio">Mandata a Lucia</span>' : '') + '<div class="soldi">' + eur(x.importo) + '</div>'
          + '<button type="button" class="btn b2" ' + BTN_P + ' data-fammod="' + esc(x.id) + '">Modifica</button></div>';
      }).join('');
    });
    main.innerHTML = h;
    document.getElementById('fam-nuova').addEventListener('click', function () { moduloFam(null); });
    main.querySelectorAll('[data-apri]').forEach(function (b) { b.addEventListener('click', function () { apriFile(b.dataset.apri); }); });
    main.querySelectorAll('[data-fammod]').forEach(function (b) { b.addEventListener('click', function () { moduloFam(D.fam.find(function (x) { return String(x.id) === b.dataset.fammod; })); }); });
    main.querySelectorAll('[data-famlucia]').forEach(function (b) { b.addEventListener('click', function () { mandaFam(+b.dataset.famlucia); }); });
  }
  function moduloFam(x) {
    var box = document.getElementById('fam-modulo'); if (!box) return;
    var st = { cat: x ? x.categoria : '', chi: x ? x.chi : '', file: null };
    box.innerHTML = '<div class="modulo"><h2>' + (x ? 'Modifica la spesa' : 'Nuova spesa di famiglia') + '</h2><div class="cols">'
      + '<div class="campo"><label>Cosa</label><div class="scelte" id="fm-cat">' + FAM_CAT.map(function (c) { return '<button type="button" data-c="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div><div class="err-campo" id="fm-cat-e"></div></div>'
      + '<div class="campo"><label>Per chi</label><div class="scelte" id="fm-chi">' + FAM_CHI.map(function (c) { return '<button type="button" data-c="' + c[0] + '">' + c[1] + '</button>'; }).join('') + '</div><div class="err-campo" id="fm-chi-e"></div></div>'
      + '<div class="campo"><label for="fm-euro">Quanto (euro)</label><input id="fm-euro" inputmode="decimal" value="' + (x ? String(x.importo).replace('.', ',') : '') + '" placeholder="Es. 18,40"><div class="err-campo" id="fm-euro-e"></div></div>'
      + '<div class="campo"><label for="fm-data">Quando</label><input id="fm-data" type="date" value="' + esc(x ? x.data : oggi()) + '"><div class="err-campo" id="fm-data-e"></div></div>'
      + '<div class="campo"><label for="fm-file">' + (x && x.storage_path ? 'Cambia la ricevuta (facoltativo)' : 'Ricevuta o scontrino (foto o PDF)') + '</label><input id="fm-file" type="file" accept="application/pdf,image/*"><div class="err-campo" id="fm-file-e"></div></div>'
      + '<div class="campo"><label for="fm-note">Nota (facoltativa)</label><input id="fm-note" value="' + esc(x ? (x.note || '') : '') + '" placeholder="Es. iscrizione calcio"></div>'
      + '</div><div class="az">' + (x ? '<button type="button" class="btn rosso-b" id="fm-elim">Elimina</button>' : '')
      + '<button type="button" class="btn b2" id="fm-annulla">Annulla</button><button type="button" class="btn" id="fm-salva">Salva</button></div></div>';
    function segna() {
      box.querySelectorAll('#fm-cat button').forEach(function (b) { b.classList.toggle('on', b.dataset.c === st.cat); });
      box.querySelectorAll('#fm-chi button').forEach(function (b) { b.classList.toggle('on', b.dataset.c === st.chi); });
    }
    segna();
    box.querySelectorAll('#fm-cat button').forEach(function (b) { b.onclick = function () { st.cat = b.dataset.c; segna(); document.getElementById('fm-cat-e').textContent = ''; }; });
    box.querySelectorAll('#fm-chi button').forEach(function (b) { b.onclick = function () { st.chi = b.dataset.c; segna(); document.getElementById('fm-chi-e').textContent = ''; }; });
    document.getElementById('fm-file').addEventListener('change', function (e) { st.file = e.target.files && e.target.files[0] || null; document.getElementById('fm-file-e').textContent = fileNo(st.file); });
    pulisciErrori(box);
    document.getElementById('fm-annulla').onclick = function () { box.innerHTML = ''; };
    document.getElementById('fm-salva').onclick = function () { salvaFam(x, st, this); };
    if (x) document.getElementById('fm-elim').onclick = function () { eliminaFam(x); };
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  async function salvaFam(x, st, btn) {
    var euro = leggiEuro(document.getElementById('fm-euro').value), data = document.getElementById('fm-data').value, note = document.getElementById('fm-note').value.trim();
    var ok = true;
    function e(id, t) { document.getElementById(id).textContent = t; if (t) ok = false; }
    e('fm-cat-e', st.cat ? '' : 'Scegli cosa è.');
    e('fm-chi-e', st.chi ? '' : 'Scegli per chi.');
    e('fm-euro-e', euro > 0 ? '' : 'Scrivi quanto hai pagato, es. 18,40');
    e('fm-data-e', /^\d{4}-\d{2}-\d{2}$/.test(data) ? '' : 'Scegli la data.');
    e('fm-file-e', fileNo(st.file));
    if (!ok) return;
    var err = await conBottone(btn, 'Salvo…', async function () {
      var path = null, vecchio = x && x.storage_path;
      if (st.file) {
        path = uid + '/documenti/famiglia/' + Date.now() + '_' + nomeSicuro(st.file);
        var up = await sb.storage.from(BUCKET).upload(path, st.file, { contentType: st.file.type });
        if (up.error) return 'La ricevuta non si è caricata. Riprova.';
      }
      var riga = { data: data, categoria: st.cat, chi: st.chi, importo: euro, note: note || null };
      if (path) { riga.storage_path = path; riga.nome_file = nomeSicuro(st.file); }
      var r = x ? await sb.from('sito_spese_famiglia').update(riga).eq('id', x.id).eq('user_id', uid).select('id')
        : await sb.from('sito_spese_famiglia').insert(Object.assign({ user_id: uid }, riga)).select('id');
      if (r.error || !r.data || !r.data.length) { if (path) try { await sb.storage.from(BUCKET).remove([path]); } catch (y) {} return 'Non si è salvata. Riprova.'; }
      if (path && vecchio) try { await sb.storage.from(BUCKET).remove([vecchio]); } catch (y) {}
      return '';
    });
    if (err) { await avvisa(err); return; }
    await carica(); vFam();
  }
  async function eliminaFam(x) {
    if (!(await chiedi('Elimino la spesa di ' + nomeDi(FAM_CAT, x.categoria).toLowerCase() + ' da ' + eur(x.importo) + '?', { si: 'Sì, elimina', no: 'No', rosso: true }))) return;
    var r = await sb.from('sito_spese_famiglia').update({ eliminato_il: new Date().toISOString() }).eq('id', x.id).eq('user_id', uid).select('id');
    if (r.error || !r.data || !r.data.length) { await avvisa('Non sono riuscito a eliminarla. Riprova.'); return; }
    await carica(); vFam();
  }
  async function mandaFam(anno) {
    var da = anno + '-01-01', a = anno + '-12-31';
    var l = D.fam.filter(function (x) { return x.data >= da && x.data <= a; });
    if (!l.length) { await avvisa('Nel ' + anno + ' non ci sono spese.'); return; }
    var senza = l.filter(function (x) { return !x.storage_path; }).length, tot = l.reduce(function (t, x) { return t + cent(x.importo); }, 0) / 100;
    var box = document.getElementById('fam-modulo');
    box.innerHTML = '<div class="modulo"><h2>Manda a Lucia: tutto il ' + anno + '</h2>'
      + '<p style="margin:0 0 6px;font-size:18px">' + l.length + (l.length === 1 ? ' spesa' : ' spese') + ' · <b>' + eur(tot) + '</b></p>'
      + (senza ? '<p class="rosso" style="margin:0 0 6px">' + senza + (senza === 1 ? ' spesa è senza ricevuta' : ' spese sono senza ricevuta') + '</p>' : '<p class="verde" style="margin:0 0 6px">Tutte con la ricevuta</p>')
      + (D.imp.lucia_email ? '<p style="margin:0">L\'email va a <b>' + esc(D.imp.lucia_email) + '</b></p>' : '<p class="giallo" style="margin:0">Per l\'email prima scrivi l\'indirizzo di Lucia (in «Acquisti e abbonamenti»).</p>')
      + '<div class="az"><button type="button" class="btn b2" id="fl-annulla">Annulla</button><button type="button" class="btn b2" id="fl-zip">Scarica per WhatsApp</button>'
      + (D.imp.lucia_email ? '<button type="button" class="btn" id="fl-email">Manda l\'email</button>' : '') + '</div></div>';
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    document.getElementById('fl-annulla').onclick = function () { box.innerHTML = ''; };
    document.getElementById('fl-zip').onclick = function () { pacchettoFam(anno, l, this); };
    var be = document.getElementById('fl-email');
    if (be) be.onclick = async function () {
      var r = await conBottone(be, 'Invio…', async function () {
        try {
          var x = await fetch('/.netlify/functions/manda-lucia', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ tipo: 'famiglia', da: da, a: a }) });
          var j = await x.json().catch(function () { return {}; });
          return x.ok && j.ok ? j : { error: (j && j.error) || 'Non è partita. Riprova fra poco.' };
        } catch (e) { return { error: 'Non è partita: controlla la connessione e riprova.' }; }
      });
      if (r.error) { await avvisa(r.error); return; }
      await avvisa('Mandata a ' + r.a + '.\n' + r.spese + (r.spese === 1 ? ' spesa, ' : ' spese, ') + r.ricevute + (r.ricevute === 1 ? ' ricevuta attaccata.' : ' ricevute attaccate.') + (r.mancano ? '\n' + r.mancano + ' senza ricevuta.' : ''));
      await carica(); vFam();
    };
  }
  async function pacchettoFam(anno, l, btn) {
    await conBottone(btn, 'Preparo…', async function () {
      try {
        var JSZip = await carica_lib('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js', 'JSZip');
        var zip = new JSZip(), righe = [['Data', 'Spesa', 'Per chi', 'Importo', 'Nota', 'Ricevuta']];
        for (var i = 0; i < l.length; i++) {
          var x = l[i];
          righe.push([x.data, nomeDi(FAM_CAT, x.categoria), nomeDi(FAM_CHI, x.chi), (cent(x.importo) / 100).toFixed(2).replace('.', ','), x.note || '', x.storage_path ? 'sì' : 'manca']);
          if (!x.storage_path) continue;
          var u = await sb.storage.from(BUCKET).createSignedUrl(x.storage_path, 120);
          if (u.error || !u.data) continue;
          var b = await (await fetch(u.data.signedUrl)).blob();
          var ext = (/\.([a-z0-9]{2,4})$/i.exec(x.storage_path) || [, 'pdf'])[1];
          zip.file((x.data + '_' + nomeDi(FAM_CAT, x.categoria) + '_' + nomeDi(FAM_CHI, x.chi)).replace(/[^a-zA-Z0-9._-]+/g, '_') + '_' + (i + 1) + '.' + ext, b);
        }
        zip.file('elenco-spese-famiglia.csv', '﻿' + righe.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(';'); }).join('\r\n'));
        var blob = await zip.generateAsync({ type: 'blob' });
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'spese-famiglia-' + anno + '.zip';
        document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
        await avvisa('Pacchetto scaricato: lo trovi nei Download.\nMandalo a Lucia su WhatsApp come documento.');
      } catch (e) { await avvisa('Non sono riuscito a preparare il pacchetto. Riprova.'); }
    });
  }

  /* ---------- DATI AZIENDA ----------
     Gli stessi di «Dati azienda» del gestionale (gest_azienda): quello che
     cambi qui si vede di là, e va su fatture e file per lo SDI.
     ⛔ Se la lettura non e' riuscita il modulo NON si apre: salvando si
        cancellerebbero i dati veri (lezione del gestionale, gest-azienda.js). */
  var REGIMI_SITO = [['RF19', 'Forfettario (RF19)'], ['RF01', 'Ordinario (RF01)']];
  function vAz() {
    var h = '<h1>Dati azienda</h1>' + perchi('p-te', 'Per te');
    if (!D.az) { main.innerHTML = h + '<div class="avviso err">Non riesco a leggere i dati dell\'azienda: ricarica la pagina. Non apro il modulo, se no salvando li cancelli.</div>'; return; }
    var a = D.az, reg = a.regime_fiscale || '';
    var regimi = REGIMI_SITO.slice(); if (reg && !regimi.some(function (r) { return r[0] === reg; })) regimi.push([reg, reg]);
    var C = function (id, lab, val, ph, extra) { return '<div class="campo"><label for="' + id + '">' + lab + '</label><input id="' + id + '" value="' + esc(val || '') + '" placeholder="' + esc(ph || '') + '"' + (extra || '') + '><div class="err-campo" id="' + id + '-e"></div></div>'; };
    h += '<div class="modulo"><h2>I dati che vanno sulle fatture</h2><div class="cols">'
      + C('az-nome', 'Nome', a.nome, 'Nome e cognome') + C('az-piva', 'Partita IVA', a.piva, '11 cifre', ' inputmode="numeric" maxlength="11"')
      + C('az-cf', 'Codice fiscale', a.cod_fiscale, '', ' maxlength="16" style="text-transform:uppercase"')
      + '<div class="campo"><label for="az-reg">Regime</label><select id="az-reg">' + (reg ? '' : '<option value="">— scegli —</option>') + regimi.map(function (r) { return '<option value="' + esc(r[0]) + '"' + (r[0] === reg ? ' selected' : '') + '>' + esc(r[1]) + '</option>'; }).join('') + '</select></div>'
      + C('az-ind', 'Via e numero', a.indirizzo, 'Es. Via Dante Alighieri, 5 int. 2')
      + '<div class="campo"><label for="az-cap">CAP · Città · Provincia</label><div style="display:grid;grid-template-columns:1fr 2fr 1fr;gap:8px"><input id="az-cap" value="' + esc(a.cap || '') + '" inputmode="numeric" maxlength="5"><input id="az-citta" value="' + esc(a.citta || '') + '"><input id="az-prov" value="' + esc(a.prov || '') + '" maxlength="2" style="text-transform:uppercase"></div><div class="err-campo" id="az-cap-e"></div></div>'
      + '<div class="campo"><label for="az-inizio">Inizio attività (facoltativo)</label><input id="az-inizio" type="date" value="' + esc(a.inizio_attivita || '') + '"></div>'
      + C('az-ateco', 'Codice ATECO (facoltativo)', a.ateco, 'Es. 74.99.99')
      + C('az-email', 'Email', a.email, '', ' type="email" inputmode="email"') + C('az-tel', 'Telefono', a.tel, '', ' type="tel"')
      + C('az-iban', 'IBAN (per i bonifici)', a.iban, 'IT…')
      + C('az-sdi', 'Codice destinatario (per ricevere)', a.sdi_codice, '7 caratteri', ' maxlength="7" style="text-transform:uppercase"')
      + C('az-pec', 'PEC', a.sdi_pec, 'nome@pec.it', ' type="email"')
      + '</div><div class="err-campo" id="az-e" style="margin-top:10px"></div><div class="az"><button type="button" class="btn" id="az-salva">Salva</button></div></div>';
    main.innerHTML = h;
    pulisciErrori(main);
    ctrAttacca('az', main, { regole: function (L) { return CtrRegole.azienda(L, {}).concat(regoleAzSito(L)); },
      mappa: { 'a-nome': 'az-nome', 'a-piva': 'az-piva', 'a-cf': 'az-cf', 'a-cap': 'az-cap', 'a-prov': 'az-prov', 'a-email': 'az-email',
        'a-pec': 'az-pec', 'a-sdi': 'az-sdi', 'a-iban': 'az-iban', reg: 'az-reg' } });
    document.getElementById('az-salva').onclick = function () { salvaAz(this); };
  }
  /* solo qui: il regime dei dati azienda contro quello del profilo fiscale */
  function regoleAzSito(L) {
    var reg = L.get('reg'), p = D.fisco;
    if (!reg) return [{ campo: 'reg', grave: 'arancio', dice: 'Scegli il regime: va scritto su ogni fattura.' }];
    if (p && ((reg === 'RF19' && p.regime === 'ordinario') || (reg === 'RF01' && p.regime === 'forfettario')))
      return [{ campo: 'reg', grave: 'arancio', dice: 'Nel profilo fiscale (in «F24 e bollo») hai «' + p.regime + '»: qui c\'è l\'altro. Uno dei due è sbagliato.' }];
    return [];
  }
  async function salvaAz(btn) {
    var v = function (id) { return document.getElementById(id).value.trim(); };
    var ok = true;
    function e(id, t) { document.getElementById(id).textContent = t; if (t) ok = false; }
    var piva = v('az-piva').replace(/\s/g, ''), cf = v('az-cf').toUpperCase().replace(/\s/g, ''), capv = v('az-cap'), sdi = v('az-sdi').toUpperCase();
    e('az-nome-e', v('az-nome') ? '' : 'Scrivi il nome.');
    e('az-piva-e', !piva || /^\d{11}$/.test(piva) ? '' : 'La partita IVA ha 11 cifre.');
    e('az-cf-e', !cf || /^([A-Z0-9]{16}|\d{11})$/.test(cf) ? '' : 'Il codice fiscale ha 16 caratteri.');
    e('az-cap-e', !capv || /^\d{5}$/.test(capv) ? '' : 'Il CAP ha 5 cifre.');
    e('az-sdi-e', !sdi || sdi.length === 7 ? '' : 'Il codice destinatario ha 7 caratteri.');
    if (!ok) { ctrBlocco('az'); return; }
    var riga = { nome: v('az-nome'), piva: piva, cod_fiscale: cf || null, regime_fiscale: document.getElementById('az-reg').value || null,
      indirizzo: v('az-ind'), cap: capv || null, citta: v('az-citta') || null, prov: v('az-prov').toUpperCase() || null,
      inizio_attivita: v('az-inizio') || null, ateco: v('az-ateco') || null,
      email: v('az-email'), tel: v('az-tel'), iban: v('az-iban').replace(/\s/g, '').toUpperCase(), sdi_codice: sdi || null, sdi_pec: v('az-pec') || null };
    var r = await conBottone(btn, 'Salvo…', function () { return sb.from('gest_azienda').update(riga).eq('user_id', uid).select('user_id'); });
    if (r.error || !r.data || !r.data.length) { e('az-e', 'Non si è salvato. Riprova.'); return; }
    Object.assign(D.az, riga);
    if (window.tiSpunta) window.tiSpunta('Dati salvati'); else await avvisa('Dati salvati.');
  }

  avvio();
})();
