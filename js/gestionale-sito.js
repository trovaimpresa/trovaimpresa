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
     doc   Documenti                gest_foto tipo doc_azienda (si aggiungono di la')
   ⛔ Elenchi: in cima le ULTIME cose salvate.
   ⛔ Domande: tiChiedi/tiAvviso (js/ti-finestra.js), mai confirm/alert.
   ⛔ Regole fiscali: NON se ne inventano. Le date del bollo sono «da
      confermare con Lucia» (docs/da-confermare-al-commercialista.md).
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

  /* ---------- piccoli attrezzi ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function cent(n) { return Math.round((+n || 0) * 100); }
  function eur(n) { return (cent(n) / 100).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'; }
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
    vai(['casa', 'fatt', 'spazi', 'acq', 'f24', 'doc'].indexOf(v) >= 0 ? v : 'casa');
  }

  /* ---------- lettura di tutto ---------- */
  async function carica() {
    var anno = new Date().getFullYear();
    var q = await Promise.all([
      sb.from('gest_fatture').select('id,anno,numero,tipo,data,stato,cli_nome,bollo,sdi_stato,sdi_esito,sdi_ambiente,created_at').eq('user_id', uid).eq('mestiere_id', REP).is('eliminato_il', null).order('created_at', { ascending: false }).limit(300),
      sb.from('gest_fatture_totali').select('fattura_id,totale_documento').eq('user_id', uid).eq('mestiere_id', REP),
      sb.from('fatture_pubblicita').select('id,impresa_id,centesimi,pagato_il,stato,fattura_id,errore,creata_il').order('creata_il', { ascending: false }).limit(200),
      sb.from('annunci_pubblicitari').select('id,spazio_id,citta,impresa_id,prezzo,data_inizio,data_fine,stato,rinnovo_auto,disdetto_il,created_at').eq('stato', 'pagato').order('created_at', { ascending: false }),
      sb.from('gest_fornitori').select('id,nome,piva,provenienza').eq('user_id', uid).eq('mestiere_id', REP).is('eliminato_il', null),
      sb.from('gest_fatture_fornitori').select('id,fornitore_id,numero,data,importo,note,pagata_con,abbonamento,mandata_lucia_il,created_at').eq('user_id', uid).eq('mestiere_id', REP).is('eliminato_il', null).order('data', { ascending: false }).order('created_at', { ascending: false }).limit(500),
      sb.from('gest_foto').select('id,spesa_id,storage_path,nome_file').eq('user_id', uid).not('spesa_id', 'is', null).is('eliminato_il', null),
      sb.from('gest_fatture_ricevute').select('id,fornitore_nome,numero,data,importo,ambiente,ricevuta_il').eq('user_id', uid).order('ricevuta_il', { ascending: false }).limit(200),
      sb.from('gest_foto').select('id,nome_file,categoria,scadenza,storage_path,created_at').eq('user_id', uid).eq('tipo', 'doc_azienda').is('eliminato_il', null).order('created_at', { ascending: false }),
      sb.from('sito_impostazioni').select('chiave,valore')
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
    /* i nomi delle imprese che hanno comprato (coda + spazi) */
    var ids = {}; D.coda.concat(D.spazi).forEach(function (x) { if (x.impresa_id) ids[x.impresa_id] = 1; });
    D.imprese = {};
    var lista = Object.keys(ids);
    if (lista.length) {
      var ri = await sb.from('imprese').select('id,nome,citta').in('id', lista);
      (ri.data || []).forEach(function (i) { D.imprese[i.id] = i; });
    }
    /* SDI vero o di prova? lo dice la funzione sdi (azione «ambiente») */
    D.ambiente = null;
    try {
      var ra = await fetch('/.netlify/functions/sdi', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ azione: 'ambiente', access_token: tok }) });
      var ja = await ra.json(); D.ambiente = ja && ja.ambiente || null;
    } catch (e) { D.ambiente = null; }
    D.anno = anno;
    conta();
  }

  /* ---------- i numeri rossi del menu ---------- */
  function codaAperta() { return D.coda.filter(function (c) { return c.stato !== 'inviata'; }); }
  function spazioScade(s) { var g = giorniA(s.data_fine); return !s.rinnovo_auto && g != null && g <= 14; }
  function speseSenzaRic() { return D.spese.filter(function (s) { return !D.ric[s.id]; }); }
  function conta() {
    var nf = codaAperta().length + (D.ambiente === 'test' ? 1 : 0);
    var ns = D.spazi.filter(spazioScade).length;
    var na = speseSenzaRic().length;
    var nd = D.doc.filter(function (d) { var g = giorniA(d.scadenza); return g != null && g <= 30; }).length;
    badge('fatt', nf); badge('spazi', ns); badge('acq', na); badge('doc', nd);
    badge('casa', nf + ns + na + nd);
  }

  /* ---------- navigazione ---------- */
  function vai(v) {
    voceOra = v;
    document.querySelectorAll('.voce').forEach(function (b) { b.classList.toggle('on', b.dataset.v === v); });
    if (history.replaceState) history.replaceState(null, '', '#' + v);
    ({ casa: vCasa, fatt: vFatt, spazi: vSpazi, acq: vAcq, f24: vF24, doc: vDoc })[v]();
    window.scrollTo(0, 0);
  }

  /* ---------- DA FARE OGGI ---------- */
  function vCasa() {
    var ca = codaAperta(), att = D.spazi.length, sca = D.spazi.filter(spazioScade), sr = speseSenzaRic();
    var meseScorso = periodoMese(-1);
    var nonMandate = D.spese.filter(function (s) { return s.data >= meseScorso.da && s.data <= meseScorso.a && !s.mandata_lucia_il; }).length;
    var b = bolloTrimestri(), tq = b[trimestreDi(oggi()) - 1];
    var docVic = D.doc.filter(function (d) { var g = giorniA(d.scadenza); return g != null && g <= 30; });
    var h = '<h1>Da fare oggi</h1><div style="height:18px"></div>';
    if (D.ambiente === 'test') h += '<div class="avviso err">Le fatture vanno allo SDI di PROVA: non valgono. Su Netlify va messo l\'indirizzo vero di Openapi.</div>';
    h += '<div class="griglia">';
    h += box('fatt', 'Fatture ai clienti', perchi('p-cli', 'Per i clienti'),
      (ca.length ? '<p class="rosso">' + ca.length + (ca.length === 1 ? ' fattura da sistemare' : ' fatture da sistemare') + '</p>' + ca.slice(0, 2).map(function (c) { return '<p>' + esc(nomeImp(c.impresa_id)) + ' · ' + eur(c.centesimi / 100) + ' · ' + statoCoda(c.stato) + '</p>'; }).join('')
        : '<p class="verde">Tutto a posto</p>') + '<p>' + D.fatture.length + ' fatture nel ' + D.anno + '</p>');
    h += box('spazi', 'Spazi venduti', perchi('p-te', 'Per te'),
      '<p>' + att + (att === 1 ? ' spazio attivo' : ' spazi attivi') + '</p>' + (sca.length ? '<p class="rosso">' + sca.length + ' scade presto senza rinnovo</p>' : (att ? '<p class="verde">Nessuno in scadenza</p>' : '')));
    h += box('acq', 'Acquisti e abbonamenti', perchi('p-lucia', 'Per Lucia'),
      (sr.length ? '<p class="rosso">' + sr.length + (sr.length === 1 ? ' ricevuta da caricare' : ' ricevute da caricare') + '</p>' : (D.spese.length ? '<p class="verde">Ricevute tutte caricate</p>' : '<p>Ancora nessuna spesa</p>'))
      + (nonMandate ? '<p>' + cap(MESI[meseScorso.m - 1]) + ': non ancora mandato a Lucia</p>' : ''));
    h += box('f24', 'F24 e bollo', perchi('p-stato', 'Per lo Stato'),
      '<p>Bollo ' + tq.t + '° trimestre: <b>' + eur(tq.euro) + '</b> (' + tq.n + (tq.n === 1 ? ' fattura' : ' fatture') + ' sopra 77,47 €)</p>');
    h += box('doc', 'Documenti', perchi('p-te', 'Per te'),
      '<p>' + D.doc.length + (D.doc.length === 1 ? ' documento' : ' documenti') + '</p>' + (docVic.length ? '<p class="rosso">' + docVic.length + ' in scadenza entro 30 giorni</p>' : '<p>Nessuna scadenza vicina</p>'));
    main.innerHTML = h + '</div>';
    main.querySelectorAll('[data-vai]').forEach(function (b) { b.addEventListener('click', function () { vai(b.dataset.vai); }); });
  }
  function box(v, tit, pc, corpo) { return '<button type="button" class="box" data-vai="' + v + '"><h2>' + tit + '</h2>' + pc + corpo + '</button>'; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function nomeImp(id) { var i = D.imprese[id]; return i ? (i.nome || ('Impresa ' + id)) : ('Impresa ' + id); }
  function statoCoda(s) { return s === 'attesa_dati' ? 'aspetta i dati del cliente' : s === 'errore' ? 'errore, da guardare' : s === 'da_fare' ? 'si fa da sola fra poco' : s; }

  /* ---------- FATTURE AI CLIENTI ---------- */
  function vFatt() {
    var h = '<h1>Fatture ai clienti</h1>' + perchi('p-cli', 'Per i clienti');
    if (D.ambiente === 'test') h += '<div class="avviso err">Le fatture vanno allo SDI di PROVA: non valgono. Su Netlify va messo l\'indirizzo vero di Openapi.</div>';
    h += '<div class="barra"><a class="btn b2" href="/gestionale-app.html?vedi=" target="_blank" rel="noopener">Apri le fatture nel gestionale</a></div>';
    var ca = codaAperta();
    if (ca.length) {
      h += '<div class="mese">Da sistemare</div>';
      h += ca.map(function (c) {
        return '<div class="riga"><div class="chi"><b>' + esc(nomeImp(c.impresa_id)) + '</b><small>Pagato il ' + dIt(String(c.pagato_il || '').slice(0, 10)) + ' · pubblicità</small></div>'
          + '<span class="tag ' + (c.stato === 'errore' ? 't-no' : 't-att') + '">' + esc(statoCoda(c.stato)) + '</span><div class="soldi">' + eur(c.centesimi / 100) + '</div></div>';
      }).join('');
    }
    h += '<div class="mese">Fatte</div>';
    if (!D.fatture.length) h += '<div class="vuoto">Ancora nessuna fattura. Si fanno da sole a ogni pagamento della pubblicità.</div>';
    h += D.fatture.map(function (f) {
      var sdi = f.sdi_stato ? (/consegn|accett|inviat/i.test(f.sdi_stato) ? 't-ok' : /scart|error/i.test(f.sdi_stato) ? 't-no' : 't-att') : 't-grigio';
      return '<div class="riga"><div class="chi"><b>' + (f.numero ? 'N. ' + f.numero + '/' + f.anno + ' · ' : 'Bozza · ') + esc(f.cli_nome || '—') + '</b><small>' + dIt(f.data) + (f.bollo > 0 ? ' · con bollo 2 €' : '') + '</small></div>'
        + '<span class="tag ' + sdi + '">' + (f.sdi_stato ? 'SDI: ' + esc(f.sdi_stato) : 'Non inviata allo SDI') + (f.sdi_ambiente === 'test' ? ' (prova)' : '') + '</span>'
        + '<div class="soldi">' + (D.tot[f.id] != null ? eur(D.tot[f.id]) : '') + '</div></div>';
    }).join('');
    main.innerHTML = h;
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
  function vAcq(apriModulo) {
    var ms = periodoMese(-1), ts = periodoTrim(-1);
    var h = '<h1>Acquisti e abbonamenti</h1>' + perchi('p-lucia', 'Per Lucia');
    h += '<div class="barra"><button type="button" class="btn" id="acq-nuova">+ Aggiungi una spesa</button>'
      + '<button type="button" class="btn b2" data-lucia="mese">Manda a Lucia: ' + ms.nome + '</button>'
      + '<button type="button" class="btn b2" data-lucia="trim">Manda a Lucia: ' + ts.nome + '</button></div>';
    h += '<div id="acq-modulo"></div>';
    h += '<p style="margin:0 0 6px;color:var(--testo-2);font-size:16px">Email di Lucia: <b id="lucia-em">' + (D.imp.lucia_email ? esc(D.imp.lucia_email) : 'non ancora scritta') + '</b> · <button type="button" class="btn b2" style="min-height:38px;padding:4px 12px;font-size:15px" id="lucia-cambia">' + (D.imp.lucia_email ? 'Cambia' : 'Scrivila') + '</button></p>';
    if (!D.spese.length && !D.sdi.length) h += '<div class="vuoto" style="margin-top:16px">Ancora nessuna spesa. Premi «+ Aggiungi una spesa» e carica la ricevuta (foto o PDF).</div>';
    /* raggruppate per mese, le ultime in cima */
    var gruppi = {}, ordine = [];
    D.spese.forEach(function (s) { var k = String(s.data || '').slice(0, 7); if (!gruppi[k]) { gruppi[k] = []; ordine.push(k); } gruppi[k].push(s); });
    ordine.forEach(function (k) {
      var l = gruppi[k], tot = l.reduce(function (t, s) { return t + cent(s.importo); }, 0) / 100;
      var mm = /^(\d{4})-(\d{2})/.exec(k);
      h += '<div class="mese">' + (mm ? cap(MESI[+mm[2] - 1]) + ' ' + mm[1] : 'Senza data') + ' · ' + l.length + (l.length === 1 ? ' spesa' : ' spese') + ' · ' + eur(tot) + '</div>';
      h += l.map(rigaSpesa).join('');
    });
    if (D.sdi.length) {
      h += '<div class="mese">Fatture elettroniche arrivate dallo SDI (fornitori italiani)</div>';
      h += D.sdi.map(function (x) {
        return '<div class="riga"><div class="chi"><b>' + esc(x.fornitore_nome || '—') + '</b><small>' + dIt(x.data) + ' · n. ' + esc(x.numero || '') + '</small></div><span class="tag t-it">Italia</span><span class="tag t-ok">SDI ✓</span><div class="soldi">' + eur(x.importo) + '</div></div>';
      }).join('');
    }
    main.innerHTML = h;
    document.getElementById('acq-nuova').addEventListener('click', function () { moduloSpesa(null); });
    document.getElementById('lucia-cambia').addEventListener('click', scriviLucia);
    main.querySelectorAll('[data-lucia]').forEach(function (b) { b.addEventListener('click', function () { mandaLucia(b.dataset.lucia === 'mese' ? periodoMese(-1) : periodoTrim(-1), b); }); });
    main.querySelectorAll('[data-spesa]').forEach(function (b) { b.addEventListener('click', function () { moduloSpesa(D.spese.find(function (s) { return s.id === b.dataset.spesa; })); }); });
    main.querySelectorAll('[data-apri]').forEach(function (b) { b.addEventListener('click', function () { apriFile(b.dataset.apri); }); });
    if (apriModulo) moduloSpesa(apriModulo === true ? null : apriModulo);
  }
  function rigaSpesa(s) {
    var f = D.forn[s.fornitore_id] || {}, r = D.ric[s.id];
    var prov = f.provenienza ? '<span class="tag ' + PROV_CL[f.provenienza] + '">' + PROV[f.provenienza] + '</span>' : '<span class="tag t-no">Provenienza?</span>';
    var ric = r ? '<button type="button" class="tag t-ok" style="border:none;cursor:pointer" data-apri="' + esc(r[0].storage_path) + '">Ricevuta ✓</button>' : '<span class="tag t-no">Manca la ricevuta</span>';
    var luc = s.mandata_lucia_il ? '<span class="tag t-grigio">Mandata a Lucia</span>' : '';
    var sotto = [dIt(s.data), s.pagata_con, s.abbonamento ? 'abbonamento' : '', s.note].filter(Boolean).map(esc).join(' · ');
    return '<div class="riga"><div class="chi"><b>' + esc(f.nome || '—') + '</b><small>' + sotto + '</small></div>' + prov + ric + luc
      + '<div class="soldi">' + eur(s.importo) + '</div><button type="button" class="btn b2" style="min-height:42px;padding:6px 14px;font-size:16px" data-spesa="' + s.id + '">Modifica</button></div>';
  }

  /* il modulo: nuova spesa o modifica */
  function moduloSpesa(s) {
    var box = document.getElementById('acq-modulo'); if (!box) return;
    var f = s ? (D.forn[s.fornitore_id] || {}) : {};
    var st = { prov: f.provenienza || '', con: s ? (s.pagata_con || '') : 'Carta Crédit Agricole', abb: s ? !!s.abbonamento : true, file: null };
    var nomi = Object.keys(D.forn).map(function (k) { return D.forn[k].nome; });
    SOLITI.forEach(function (x) { if (nomi.indexOf(x[0]) < 0) nomi.push(x[0]); });
    box.innerHTML = '<div class="modulo"><h2>' + (s ? 'Modifica la spesa' : 'Nuova spesa') + '</h2><div class="cols">'
      + '<div class="campo"><label for="sp-chi">Chi (il fornitore)</label><input id="sp-chi" list="sp-chi-l" autocomplete="off" value="' + esc(f.nome || '') + '" placeholder="Es. Netlify"><datalist id="sp-chi-l">' + nomi.map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist><div class="err-campo" id="sp-chi-e"></div></div>'
      + '<div class="campo"><label for="sp-euro">Quanto (euro)</label><input id="sp-euro" inputmode="decimal" value="' + (s ? String(s.importo).replace('.', ',') : '') + '" placeholder="Es. 19,00"><div class="err-campo" id="sp-euro-e"></div></div>'
      + '<div class="campo"><label for="sp-data">Quando</label><input id="sp-data" type="date" value="' + esc(s ? s.data : oggi()) + '"><div class="err-campo" id="sp-data-e"></div></div>'
      + '<div class="campo"><label>Da dove viene il fornitore</label><div class="scelte" id="sp-prov">' + ['italia', 'europa', 'fuori'].map(function (p) { return '<button type="button" data-p="' + p + '">' + PROV[p] + '</button>'; }).join('') + '</div><div class="err-campo" id="sp-prov-e"></div></div>'
      + '<div class="campo"><label>Pagata con</label><div class="scelte" id="sp-con">' + ['Carta Crédit Agricole', 'Conto Crédit Agricole', 'Altro'].map(function (p) { return '<button type="button" data-c="' + p + '">' + p + '</button>'; }).join('') + '</div></div>'
      + '<div class="campo"><label>È un abbonamento?</label><div class="scelte" id="sp-abb"><button type="button" data-a="1">Sì, ogni mese/anno</button><button type="button" data-a="0">No, una volta</button></div></div>'
      + '<div class="campo"><label for="sp-file">Ricevuta o fattura (foto o PDF)</label><input id="sp-file" type="file" accept="application/pdf,image/*"><div class="err-campo" id="sp-file-e"></div>'
      + (s && D.ric[s.id] ? '<div style="margin-top:6px;font-size:15px;color:var(--ok);font-weight:700">Ricevuta già caricata: se ne scegli un\'altra si aggiunge.</div>' : '') + '</div>'
      + '<div class="campo"><label for="sp-note">Nota (facoltativa)</label><input id="sp-note" value="' + esc(s ? (s.note || '') : '') + '" placeholder="Es. piano Pro"></div>'
      + '</div><div class="az">' + (s ? '<button type="button" class="btn rosso-b" id="sp-elim">Elimina</button>' : '')
      + '<button type="button" class="btn b2" id="sp-annulla">Annulla</button><button type="button" class="btn" id="sp-salva">Salva</button></div></div>';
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
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (!s) chi.focus();
  }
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
    if (!ok) return;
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
    if (!l.length) { await avvisa('In ' + p.nome + ' ' + p.anno + ' non ci sono spese.'); return; }
    var senza = l.filter(function (s) { return !D.ric[s.id]; }).length;
    var tot = l.reduce(function (t, s) { return t + cent(s.importo); }, 0) / 100;
    var box = document.getElementById('acq-modulo');
    box.innerHTML = '<div class="modulo"><h2>Manda a Lucia: ' + p.nome + ' ' + p.anno + '</h2>'
      + '<p style="margin:0 0 6px;font-size:18px">' + l.length + (l.length === 1 ? ' spesa' : ' spese') + ' · <b>' + eur(tot) + '</b></p>'
      + (senza ? '<p class="rosso" style="margin:0 0 6px">' + senza + (senza === 1 ? ' spesa è senza ricevuta' : ' spese sono senza ricevuta') + '</p>' : '<p class="verde" style="margin:0 0 6px">Tutte con la ricevuta</p>')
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
  async function mandaEmail(p, btn) {
    var old = btn.textContent; btn.disabled = true; btn.textContent = 'Invio…';
    try {
      var r = await fetch('/.netlify/functions/manda-lucia', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ da: p.da, a: p.a }) });
      var j = await r.json().catch(function () { return {}; });
      if (!r.ok || !j.ok) { btn.disabled = false; btn.textContent = old; await avvisa((j && j.error) || 'Non è partita. Riprova fra poco.'); return; }
      await avvisa('Mandata a ' + j.a + '.\n' + j.spese + (j.spese === 1 ? ' spesa, ' : ' spese, ') + j.ricevute + (j.ricevute === 1 ? ' ricevuta attaccata.' : ' ricevute attaccate.') + (j.mancano ? '\n' + j.mancano + ' senza ricevuta.' : ''));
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
      var righe = [['Data', 'Fornitore', 'Partita IVA', 'Provenienza', 'Importo', 'Pagata con', 'Ricevuta']];
      for (var i = 0; i < l.length; i++) {
        var s = l[i], f = D.forn[s.fornitore_id] || {}, fr = D.ric[s.id] || [];
        righe.push([s.data, f.nome || '', f.piva || '', PROV[f.provenienza] || 'Da indicare', (cent(s.importo) / 100).toFixed(2).replace('.', ','), s.pagata_con || '', fr.length ? 'sì' : 'manca']);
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
      a.download = 'spese-trovaimpresa-' + p.da + '_' + p.a + '.zip';
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
      await avvisa('Pacchetto scaricato: lo trovi nei Download.\nMandalo a Lucia su WhatsApp come documento.');
    } catch (e) { await avvisa('Non sono riuscito a preparare il pacchetto. Riprova.'); }
    btn.disabled = false; btn.textContent = old;
  }

  /* ---------- F24 E BOLLO ---------- */
  function trimestreDi(d) { return Math.floor((+String(d).slice(5, 7) - 1) / 3) + 1; }
  function bolloTrimestri() {
    var t = [1, 2, 3, 4].map(function (n) { return { t: n, n: 0, euro: 0 }; });
    D.fatture.forEach(function (f) {
      if (!f.numero || !f.data || +String(f.data).slice(0, 4) !== D.anno) return;
      if (!(+f.bollo > 0)) return;
      var q = t[trimestreDi(f.data) - 1]; q.n++; q.euro = (cent(q.euro) + cent(f.bollo)) / 100;
    });
    return t;
  }
  function vF24() {
    var b = bolloTrimestri(), ora = trimestreDi(oggi());
    var h = '<h1>F24 e bollo</h1>' + perchi('p-stato', 'Per lo Stato');
    h += '<p style="margin:0 0 16px">Il bollo da 2 € delle fatture sopra 77,47 € si paga con l\'F24, ogni 3 mesi. Qui si contano da sole le fatture del ' + D.anno + '.</p>';
    h += '<table class="trim"><tr><th>Trimestre</th><th>Fatture col bollo</th><th>Da pagare</th></tr>'
      + b.map(function (q) { return '<tr' + (q.t === ora ? ' style="background:#F8FAFF"' : '') + '><td><b>' + q.t + '° trimestre</b>' + (q.t === ora ? ' (adesso)' : '') + '</td><td>' + q.n + '</td><td><b>' + eur(q.euro) + '</b></td></tr>'; }).join('') + '</table>';
    h += '<div class="avviso info" style="margin-top:18px">Le date per pagare e il codice tributo li conferma Lucia: non li scrivo finché non lo dice lei.</div>';
    h += '<div class="barra"><a class="btn b2" href="/gestionale-app.html?vedi=" target="_blank" rel="noopener">Le altre tasse: apri «Tasse e fisco»</a></div>';
    main.innerHTML = h;
  }

  /* ---------- DOCUMENTI ---------- */
  function vDoc() {
    var h = '<h1>Documenti</h1>' + perchi('p-te', 'Per te');
    h += '<div class="barra"><a class="btn" href="/gestionale-app.html?vedi=" target="_blank" rel="noopener">+ Aggiungi (dal gestionale, voce «Documenti»)</a></div>';
    if (!D.doc.length) h += '<div class="vuoto">Ancora nessun documento.</div>';
    h += D.doc.map(function (d) {
      var g = giorniA(d.scadenza);
      var tag = d.scadenza ? '<span class="tag ' + (g != null && g <= 30 ? 't-no' : 't-grigio') + '">Scade il ' + dIt(d.scadenza) + '</span>' : '';
      return '<div class="riga"><div class="chi"><b>' + esc(d.nome_file || 'Documento') + '</b><small>' + esc(d.categoria || '') + ' · salvato il ' + dIt(String(d.created_at).slice(0, 10)) + '</small></div>' + tag
        + '<button type="button" class="btn b2" style="min-height:42px;padding:6px 14px;font-size:16px" data-apri="' + esc(d.storage_path) + '">Apri</button></div>';
    }).join('');
    main.innerHTML = h;
    main.querySelectorAll('[data-apri]').forEach(function (b) { b.addEventListener('click', function () { apriFile(b.dataset.apri); }); });
  }

  avvio();
})();
