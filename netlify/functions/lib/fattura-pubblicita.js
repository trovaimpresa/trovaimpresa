// =====================================================================
// LA FATTURA ELETTRONICA DEGLI SPAZI PUBBLICITARI — 1 dicembre 2026 (pezzo 2)
//
// Chi la chiama:
//   - stripe-webhook-pubblicita.js, a ogni incasso: segnaIncasso() + sveglia()
//   - fattura-pubblicita-background.js: lavora(id) di UNA riga, subito
//   - fatture-pubblicita-giro.js, ogni ora: giro() riprende quelle rimaste indietro
//
// Le regole decise da Alex:
//   - una fattura per ogni incasso (primo mese e ogni rinnovo), entro 10 giorni;
//   - importo = quello INTERO pagato dal cliente (lo dice Stripe, non si ricalcola);
//   - la fa il gestionale di Alex (info@trovaimpresa.com), reparto «TrovaImpresa»;
//   - forfettario (RF19, N2.2, niente IVA);
//   - bollo da 2 € solo sopra 77,47 €: sta DENTRO il prezzo pagato
//     (voce = pagato - 2, bollo 2, totale = pagato). Il cliente paga quello che
//     ha visto; i 2 € li versa Alex con l'F24, come sempre col bollo virtuale;
//   - cliente con P.IVA: allo SDI col suo codice SDI, o con la PEC;
//     privato: codice 0000000, la trova nel cassetto fiscale;
//   - in piu' un'email al cliente col PDF (allo SDI il privato non riceve avvisi);
//   - l'autofattura del reverse charge per Stripe NON la facciamo noi (Lucia).
//
// ⛔ Non si fida di nessuno: i dati del cliente li legge dal database
//    (dati_fatturazione), l'importo da Stripe, il numero lo da' il database.
// ⛔ Mai due fatture per lo stesso incasso: fatture_pubblicita.riferimento e'
//    unico e crea_fattura_pubblicita restituisce quella gia' fatta.
// =====================================================================
const crypto = require('crypto');
const { createClient } = require('@supabase/supabase-js');
const resendRiserva = require('./resend-riserva');

const EMAIL_ALEX = 'info@trovaimpresa.com';
const REPARTO = 'trovaimpresa';
const SOGLIA_BOLLO = 77.47;
const BOLLO = 2;
const GIORNI_PER_LEGGE = 12;      /* fattura immediata: entro 12 giorni dall'incasso */
const MAX_TENTATIVI = 6;
const FRASE_FORFETTARIO = 'Operazione effettuata ai sensi dell\'art. 1, commi da 54 a 89, della Legge n. 190/2014 - regime forfettario. Operazione senza applicazione dell\'IVA.';

const NOMI = {
  hero: 'Banner in alto', imprese: 'Trova un\'impresa', inserzioni: 'Inserzioni lavoro',
  guide: 'Guide e costi', perche: 'Perché TrovaImpresa', profilo: 'Recensioni',
  piano: 'Piani', subappalto: 'Subappalti', pannello: 'Pannello'
};
function nomeSpazio(id) {
  const s = String(id || '');
  const base = NOMI[s.split('-')[0]] || s;
  const lato = /-sx/.test(s) ? ' (sinistra)' : (/-dx/.test(s) ? ' (destra)' : '');
  return base + lato;
}

function db() {
  const URL = (process.env.SUPABASE_URL || '').trim();
  const KEY = (process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE || '').trim();
  return createClient(URL, KEY, { auth: { persistSession: false } });
}
/* la chiave che apre fattura-pubblicita-background (nasce dalla service key) */
function chiaveInterna() {
  const KEY = (process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE || '').trim();
  return crypto.createHash('sha256').update(KEY + '|fattura-pubblicita').digest('hex');
}

/* ---------- piccoli attrezzi ---------- */
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;'); }
function taglia(v, n) { return String(v == null ? '' : v).trim().slice(0, n); }
function pul(v) { return String(v || '').replace(/^IT(?=\d{11}$)/i, '').replace(/[^0-9A-Za-z]/g, '').toUpperCase(); }
function num(v) { return (Math.round((+v || 0) * 100) / 100).toFixed(2); }
function euro(v) { return num(v).replace('.', ',') + ' €'; }
function giornoIt(iso) { const p = String(iso || '').slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : ''; }
/* il giorno italiano di un istante (la fattura porta il giorno di Roma, non di Londra) */
function giornoRoma(d) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(d));
}

/* i conti della fattura: voce + bollo = quello che ha pagato */
function conti(centesimi) {
  const totale = Math.round(centesimi) / 100;
  const bollo = totale > SOGLIA_BOLLO ? BOLLO : 0;
  return { totale, bollo, prezzo: Math.round((totale - bollo) * 100) / 100 };
}

/* dove la consegna lo SDI */
function destinatario(d) {
  if (d.tipo === 'piva') {
    const sdi = pul(d.codice_sdi);
    if (sdi && sdi !== '0000000') return { codice: sdi, pec: null };
    return { codice: '0000000', pec: String(d.pec || '').trim() || null };
  }
  return { codice: '0000000', pec: null };
}

/* ---------- IL FILE PER LO SDI (stesso schema del gestionale, provato in sandbox) ---------- */
function costruisciXml(az, d, f, c, descrizione, modo) {
  const piva = pul(az.piva);
  const dest = destinatario(d);
  const prog = (Date.now().toString(36) + crypto.randomBytes(2).toString('hex')).toUpperCase().slice(-10);
  const sede = (o) =>
      '        <Indirizzo>' + esc(taglia(o.indirizzo, 60)) + '</Indirizzo>\n'
    + '        <CAP>' + esc(String(o.cap || '').trim()) + '</CAP>\n'
    + '        <Comune>' + esc(taglia(o.citta, 60)) + '</Comune>\n'
    + (String(o.prov || '').trim() ? '        <Provincia>' + esc(String(o.prov).trim().toUpperCase()) + '</Provincia>\n' : '')
    + '        <Nazione>IT</Nazione>\n';
  let x = '<?xml version="1.0" encoding="UTF-8"?>\n';
  x += '<p:FatturaElettronica versione="FPR12"'
    + ' xmlns:p="http://ivaservizi.agenziaentrate.gov.it/docs/xsd/fatture/v1.2"'
    + ' xmlns:ds="http://www.w3.org/2000/09/xmldsig#"'
    + ' xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"'
    + ' xsi:schemaLocation="http://ivaservizi.agenziaentrate.gov.it/docs/xsd/fatture/v1.2'
    + ' http://www.fatturapa.gov.it/export/fatturazione/sdi/fatturapa/v1.2.2/Schema_del_file_xml_FatturaPA_versione_1.2.2.xsd">\n';
  x += '  <FatturaElettronicaHeader>\n    <DatiTrasmissione>\n';
  x += '      <IdTrasmittente>\n        <IdPaese>IT</IdPaese>\n        <IdCodice>' + esc(piva) + '</IdCodice>\n      </IdTrasmittente>\n';
  x += '      <ProgressivoInvio>' + esc(prog) + '</ProgressivoInvio>\n      <FormatoTrasmissione>FPR12</FormatoTrasmissione>\n';
  x += '      <CodiceDestinatario>' + esc(dest.codice) + '</CodiceDestinatario>\n';
  if (dest.codice === '0000000' && dest.pec) x += '      <PECDestinatario>' + esc(dest.pec) + '</PECDestinatario>\n';
  x += '    </DatiTrasmissione>\n    <CedentePrestatore>\n      <DatiAnagrafici>\n';
  x += '        <IdFiscaleIVA>\n          <IdPaese>IT</IdPaese>\n          <IdCodice>' + esc(piva) + '</IdCodice>\n        </IdFiscaleIVA>\n';
  if (pul(az.cod_fiscale)) x += '        <CodiceFiscale>' + esc(pul(az.cod_fiscale)) + '</CodiceFiscale>\n';
  x += '        <Anagrafica>\n          <Denominazione>' + esc(taglia(az.nome, 80)) + '</Denominazione>\n        </Anagrafica>\n';
  x += '        <RegimeFiscale>RF19</RegimeFiscale>\n      </DatiAnagrafici>\n      <Sede>\n' + sede(az) + '      </Sede>\n    </CedentePrestatore>\n';
  x += '    <CessionarioCommittente>\n      <DatiAnagrafici>\n';
  if (d.tipo === 'piva' && pul(d.partita_iva)) x += '        <IdFiscaleIVA>\n          <IdPaese>IT</IdPaese>\n          <IdCodice>' + esc(pul(d.partita_iva)) + '</IdCodice>\n        </IdFiscaleIVA>\n';
  if (pul(d.codice_fiscale)) x += '        <CodiceFiscale>' + esc(pul(d.codice_fiscale)) + '</CodiceFiscale>\n';
  x += '        <Anagrafica>\n          <Denominazione>' + esc(taglia(d.denominazione, 80)) + '</Denominazione>\n        </Anagrafica>\n      </DatiAnagrafici>\n      <Sede>\n'
    + sede({ indirizzo: d.indirizzo, cap: d.cap, citta: d.comune, prov: d.provincia }) + '      </Sede>\n    </CessionarioCommittente>\n';
  x += '  </FatturaElettronicaHeader>\n  <FatturaElettronicaBody>\n    <DatiGenerali>\n      <DatiGeneraliDocumento>\n';
  x += '        <TipoDocumento>TD01</TipoDocumento>\n        <Divisa>EUR</Divisa>\n        <Data>' + esc(f.data) + '</Data>\n        <Numero>' + esc(String(f.numero)) + '</Numero>\n';
  if (c.bollo) x += '        <DatiBollo>\n          <BolloVirtuale>SI</BolloVirtuale>\n          <ImportoBollo>' + num(c.bollo) + '</ImportoBollo>\n        </DatiBollo>\n';
  x += '        <ImportoTotaleDocumento>' + num(c.totale) + '</ImportoTotaleDocumento>\n';
  x += '        <Causale>' + esc(taglia(FRASE_FORFETTARIO, 200)) + '</Causale>\n';
  x += '      </DatiGeneraliDocumento>\n    </DatiGenerali>\n    <DatiBeniServizi>\n';
  x += '      <DettaglioLinee>\n        <NumeroLinea>1</NumeroLinea>\n        <Descrizione>' + esc(taglia(descrizione, 1000)) + '</Descrizione>\n';
  x += '        <Quantita>1.00</Quantita>\n        <PrezzoUnitario>' + num(c.prezzo) + '</PrezzoUnitario>\n        <PrezzoTotale>' + num(c.prezzo) + '</PrezzoTotale>\n';
  x += '        <AliquotaIVA>0.00</AliquotaIVA>\n        <Natura>N2.2</Natura>\n      </DettaglioLinee>\n';
  x += '      <DatiRiepilogo>\n        <AliquotaIVA>0.00</AliquotaIVA>\n        <Natura>N2.2</Natura>\n        <ImponibileImporto>' + num(c.prezzo) + '</ImponibileImporto>\n';
  x += '        <Imposta>0.00</Imposta>\n        <RiferimentoNormativo>Art. 1 c. 54-89 L. 190/2014 - regime forfettario</RiferimentoNormativo>\n      </DatiRiepilogo>\n    </DatiBeniServizi>\n';
  x += '    <DatiPagamento>\n      <CondizioniPagamento>TP02</CondizioniPagamento>\n      <DettaglioPagamento>\n        <ModalitaPagamento>' + (modo === 'bonifico' ? 'MP05' : 'MP08') + '</ModalitaPagamento>\n';
  x += '        <ImportoPagamento>' + num(c.totale) + '</ImportoPagamento>\n      </DettaglioPagamento>\n    </DatiPagamento>\n';
  x += '  </FatturaElettronicaBody>\n</p:FatturaElettronica>\n';
  return x;
}

/* ---------- email ---------- */
const LOGO = '<div style="text-align:center;padding:16px 0 20px"><a href="https://trovaimpresa.com" style="text-decoration:none">'
  + '<img src="https://trovaimpresa.com/img/logo-email.png" width="220" alt="TrovaImpresa" style="width:220px;max-width:70%;height:auto;border:0;display:block;margin:0 auto"></a></div>';
async function email(a, oggetto, html, allegati, copia) {
  if (!process.env.RESEND_API_KEY) return { ok: false, motivo: 'RESEND_API_KEY mancante' };
  try {
    const corpo = { from: 'TrovaImpresa <info@trovaimpresa.com>', to: Array.isArray(a) ? a : [a], subject: oggetto, html };
    if (allegati && allegati.length) corpo.attachments = allegati;
    if (copia) corpo.bcc = Array.isArray(copia) ? copia : [copia];   /* 8 dic 2026: copia nascosta ad Alex */
    const r = await resendRiserva('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo)
    });
    /* 429 per tetto pieno: resend-riserva l'ha messa da parte e la manda domani */
    if (r.ok || r.status === 429) return { ok: true, rimandata: r.status === 429 };
    return { ok: false, motivo: 'Resend ' + r.status + ' ' + (await r.text()).slice(0, 200) };
  } catch (e) { return { ok: false, motivo: e.message }; }
}

async function avvisaAlex(s, q, oggetto, html) {
  await email(EMAIL_ALEX, oggetto, LOGO + html + '<p style="color:#888;font-size:13px">Incasso Stripe: ' + esc(q.riferimento) + '</p>');
  if (q.id) await s.from('fatture_pubblicita').update({ avviso_alex_il: new Date().toISOString() }).eq('id', q.id);
}

/* l'email all'impresa senza dati per la fattura (testo approvato da Alex) */
function linkDati(q) { return 'https://trovaimpresa.com/dati-fattura.html?t=' + encodeURIComponent(q.token_dati); }
async function emailDati(q, imp) {
  const nome = String((imp && imp.nome) || '').trim();
  const html = LOGO
    + '<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.6;color:#0a2a4d;max-width:560px;margin:0 auto">'
    + '<p>Gentile ' + esc(nome || 'cliente') + ',</p>'
    + '<p>' + (q.annuncio_id ? 'grazie per aver scelto la pubblicità su TrovaImpresa.' : 'grazie per aver scelto TrovaImpresa.') + '</p>'
    + '<p>Quando hai pagato (<b>' + euro(q.centesimi / 100) + '</b> il ' + giornoIt(giornoRoma(q.pagato_il)) + '), il nostro sistema non ti ha chiesto i dati per la fattura. Ci scusiamo per il disguido.</p>'
    + '<p>Ti basta un minuto: clicca qui sotto, scegli se hai la Partita IVA o sei un privato, scrivi i dati e premi «Invia».</p>'
    + '<p style="text-align:center;margin:26px 0"><a href="' + linkDati(q) + '" style="background:#ff8800;color:#fff;text-decoration:none;font-weight:bold;font-size:18px;padding:15px 30px;border-radius:12px;display:inline-block">Scrivi i dati per la fattura</a></p>'
    + '<p>Li scrivi una volta sola: le prossime fatture partono da sole.</p>'
    + '<p>Per sicurezza trovi questo stesso messaggio anche nel tuo pannello di TrovaImpresa, alla voce «Messaggi».</p>'
    + '<p>Un cordiale saluto,<br>Il Team di TrovaImpresa.com</p></div>';
  return email(imp.email, 'Ci servono i tuoi dati per la fattura', html);
}

async function messaggioDati(s, q, imp) {
  if (!imp || !imp.user_id) return false;
  const nome = String(imp.nome || '').trim();
  const testo = 'Gentile ' + (nome || 'cliente') + ',\n'
    + (q.annuncio_id ? 'grazie per aver scelto la pubblicità su TrovaImpresa.' : 'grazie per aver scelto TrovaImpresa.') + '\n\n'
    + 'Quando hai pagato (' + euro(q.centesimi / 100) + ' il ' + giornoIt(giornoRoma(q.pagato_il)) + '), il nostro sistema non ti ha chiesto i dati per la fattura. Ci scusiamo per il disguido.\n\n'
    + 'Scrivili qui, ti basta un minuto:\n' + linkDati(q) + '\n\n'
    + 'Li scrivi una volta sola: le prossime fatture partono da sole.\n\n'
    + 'Un cordiale saluto,\nIl Team di TrovaImpresa.com';
  const { data, error } = await s.from('supporto_messaggi')
    .insert({ user_id: imp.user_id, da_admin: true, messaggio: testo, letto: false, origine: 'sito' }).select('id');
  if (error) { console.error('[fattura-pubb] messaggio nel pannello:', error.message); return false; }
  return !!(data && data.length);
}

/* ============================================================
   1) IL CAMPANELLO SEGNA L'INCASSO (una riga, una volta sola)
   ============================================================ */
/* 8 dic 2026: vale per TUTTO quello che si vende (sito, crediti, Premium, SDI),
   non solo la pubblicita'. Chi non e' pubblicita' passa impresaId e descrizione
   (la voce che va in fattura); annuncioId resta vuoto. */
async function segnaIncasso({ riferimento, annuncioId, subscriptionId, centesimi, quando, impresaId, descrizione, periodoA }) {
  const s = db();
  if (!riferimento || !(centesimi > 0)) return null;
  let ann = null;
  if (annuncioId) ({ data: ann } = await s.from('annunci_pubblicitari').select('id,impresa_id,data_fine').eq('id', annuncioId).maybeSingle());
  if (!ann && subscriptionId) ({ data: ann } = await s.from('annunci_pubblicitari').select('id,impresa_id,data_fine').eq('stripe_subscription_id', subscriptionId).maybeSingle());
  const pagato = quando ? new Date(quando) : new Date();
  const riga = {
    riferimento, centesimi: Math.round(centesimi), pagato_il: pagato.toISOString(),
    annuncio_id: ann ? ann.id : null, impresa_id: ann ? ann.impresa_id : (impresaId ? Number(impresaId) : null),
    periodo_da: giornoRoma(pagato), periodo_a: ann ? ann.data_fine : (periodoA || null)
  };
  if (!ann && descrizione) riga.descrizione = String(descrizione).slice(0, 1000);
  const { error } = await s.from('fatture_pubblicita').upsert(riga, { onConflict: 'riferimento', ignoreDuplicates: true });
  if (error) { console.error('[fattura-pubb] incasso non segnato:', error.message); return null; }
  const { data: r } = await s.from('fatture_pubblicita').select('id').eq('riferimento', riferimento).maybeSingle();
  return r ? r.id : null;
}

/* sveglia la funzione in background che fa la fattura (il campanello non aspetta) */
async function sveglia(id) {
  if (!id) return;
  const base = (process.env.URL || 'https://trovaimpresa.com').replace(/\/+$/, '');
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 4000);
  try {
    await fetch(base + '/.netlify/functions/fattura-pubblicita-background', {
      method: 'POST', signal: ctl.signal,
      headers: { 'Content-Type': 'application/json', 'x-chiave': chiaveInterna() },
      body: JSON.stringify({ id })
    });
  } catch (e) { console.error('[fattura-pubb] sveglia non riuscita (ci pensa il giro di ogni ora):', e.message); }
  finally { clearTimeout(t); }
}

/* ============================================================
   2) LA FATTURA DI UNA RIGA, dall'inizio alla fine
   Ogni passo si salva: se si ferma a meta', il giro riparte da li'.
   ============================================================ */
async function lavora(id) {
  const s = db();
  const { data: q } = await s.from('fatture_pubblicita').select('*').eq('id', id).maybeSingle();
  if (!q) return { ok: false, motivo: 'riga non trovata' };
  if (q.stato === 'inviata' && q.email_cliente_il) return { ok: true, motivo: 'gia fatta' };

  const segna = (campi) => s.from('fatture_pubblicita').update(campi).eq('id', q.id);
  const sbaglio = async (motivo) => {
    const t = (q.tentativi || 0) + 1;
    await segna({ stato: 'errore', errore: String(motivo).slice(0, 500), tentativi: t });
    if (t === 1 || t === MAX_TENTATIVI) {
      await avvisaAlex(s, q, '⚠️ Fattura NON partita',
        '<p>La fattura per l\'incasso di <b>' + euro(q.centesimi / 100) + '</b> del ' + giornoIt(giornoRoma(q.pagato_il)) + ' non è partita.</p>'
        + '<p>Motivo: <b>' + esc(motivo) + '</b></p>'
        + '<p>' + (t < MAX_TENTATIVI ? 'Riprovo da solo ogni ora.' : 'Ho riprovato ' + t + ' volte: ora mi fermo, serve una mano.') + '</p>');
    }
    return { ok: false, motivo };
  };

  /* --- il cliente e i suoi dati --- */
  let ann = null;
  if (q.annuncio_id) ({ data: ann } = await s.from('annunci_pubblicitari').select('id,impresa_id,spazio_id,citta').eq('id', q.annuncio_id).maybeSingle());
  const impresaId = q.impresa_id || (ann && ann.impresa_id);
  /* 1 dic 2026 (sera) — dati_cliente: scritti a mano da Alex nel gestionale
     del sito (fattura a mano, o impresa che non ha scritto i suoi dati).
     Valgono al posto di dati_fatturazione. */
  const aMano = q.dati_cliente && typeof q.dati_cliente === 'object' && q.dati_cliente.denominazione ? q.dati_cliente : null;
  if (!impresaId && !aMano) return sbaglio('non so di quale impresa è questo incasso');
  let imp = null, d = aMano;
  if (impresaId) ({ data: imp } = await s.from('imprese').select('id,nome,email,user_id').eq('id', impresaId).maybeSingle());
  if (!d && impresaId) ({ data: d } = await s.from('dati_fatturazione').select('*').eq('impresa_id', impresaId).maybeSingle());
  const nomeImp = (aMano && aMano.denominazione) || (imp && imp.nome) || ('Impresa ' + impresaId);

  if (!q.fattura_id && !d) {
    await segna({ stato: 'attesa_dati', impresa_id: impresaId });
    /* 1 dic 2026 — all'impresa, UNA volta: il link per scrivere i dati da sola
       (dati-fattura.html). Serve a chi ha pagato prima che la pagina li chiedesse
       e ai suoi rinnovi, che Stripe fa da solo senza passare dal modulo. */
    /* + lo stesso testo nei «Messaggi da TrovaImpresa» del suo pannello:
       se l'email gli sembra una truffa, lo ritrova dentro il sito. */
    let mandata = !!q.email_dati_il;
    if (!mandata && imp && q.token_dati) {
      const r = imp.email ? await emailDati(q, imp) : { ok: false };
      const m = await messaggioDati(s, q, imp);
      if (r.ok || m) { await segna({ email_dati_il: new Date().toISOString() }); mandata = true; }
    }
    const scade = new Date(new Date(q.pagato_il).getTime() + GIORNI_PER_LEGGE * 86400000);
    const restano = Math.ceil((scade.getTime() - Date.now()) / 86400000);
    const ultimo = q.avviso_alex_il ? new Date(q.avviso_alex_il).getTime() : 0;
    /* il primo avviso subito; poi uno al giorno, solo negli ultimi 4 giorni */
    if (!ultimo || (restano <= 4 && Date.now() - ultimo > 20 * 3600000)) {
      await avvisaAlex(s, q, (restano <= 4 ? '⏰ ' : '') + 'Mancano i dati per la fattura: ' + nomeImp,
        '<p><b>' + esc(nomeImp) + '</b> ha pagato <b>' + euro(q.centesimi / 100) + '</b> il ' + giornoIt(giornoRoma(q.pagato_il)) + ', ma non ha ancora scritto i dati per la fattura.</p>'
        + '<p>La fattura va fatta entro il <b>' + giornoIt(giornoRoma(scade)) + '</b>' + (restano > 0 ? ' (restano ' + restano + ' giorni)' : ' — <b>il termine è passato</b>') + '.</p>'
        + (mandata ? '<p>Gli ho mandato un\'email con il link per scriverli da solo.</p>' : '')
        + '<p>Appena li scrive, la fattura parte da sola entro un\'ora.</p>'
        + (imp && imp.email ? '<p>Email dell\'impresa: ' + esc(imp.email) + '</p>' : ''));
    }
    return { ok: false, motivo: 'attesa_dati' };
  }

  /* --- il gestionale di Alex --- */
  const { data: az } = await s.from('gest_azienda').select('*').eq('email', EMAIL_ALEX).maybeSingle();
  if (!az || !pul(az.piva)) return sbaglio('nei Dati azienda del gestionale di ' + EMAIL_ALEX + ' manca la partita IVA');
  if (az.regime_fiscale !== 'RF19') return sbaglio('il gestionale di Alex non è più in forfettario (RF19): mi fermo, la fattura va rivista');
  const { data: reparti } = await s.from('gest_mestieri').select('id,nome').eq('user_id', az.user_id).is('eliminato_il', null);
  const rep = (reparti || []).find(r => String(r.nome || '').trim().toLowerCase() === REPARTO);
  if (!rep) return sbaglio('nel gestionale non trovo il reparto «TrovaImpresa»');

  const c = conti(q.centesimi);
  const spazio = ann ? nomeSpazio(ann.spazio_id) + (ann.citta ? ' a ' + ann.citta : '') : 'spazio pubblicitario';
  const periodo = q.periodo_a ? ' - periodo dal ' + giornoIt(q.periodo_da) + ' al ' + giornoIt(q.periodo_a) : '';
  const descrizione = String(q.descrizione || '').trim() || ('Spazio pubblicitario su trovaimpresa.com: ' + spazio + periodo);

  /* --- 1. la fattura nel gestionale (il numero lo da' il database) --- */
  if (!q.fattura_id) {
    const dest = destinatario(d);
    const { data: nuova, error } = await s.rpc('crea_fattura_pubblicita', {
      p_coda: q.id, p_user: az.user_id, p_mestiere: rep.id, p_data: giornoRoma(new Date()),
      p_cli_nome: taglia(d.denominazione, 200), p_cli_piva: d.tipo === 'piva' ? pul(d.partita_iva) : null,
      p_cli_cf: pul(d.codice_fiscale), p_cli_indirizzo: d.indirizzo, p_cli_cap: d.cap, p_cli_citta: d.comune,
      p_cli_prov: d.provincia, p_cli_sdi: dest.codice, p_cli_pec: dest.pec,
      p_descrizione: descrizione, p_prezzo: c.prezzo, p_bollo: c.bollo
    });
    if (error || !nuova) return sbaglio('la fattura non si è creata nel gestionale: ' + (error ? error.message : 'nessuna risposta'));
    q.fattura_id = nuova.id;
    if (q.modo === 'bonifico') await s.from('gest_fatture').update({ modo_pagamento: 'bonifico' }).eq('id', nuova.id);
    await segna({ stato: 'da_fare', impresa_id: impresaId, errore: null });
  }
  const { data: f } = await s.from('gest_fatture').select('*').eq('id', q.fattura_id).maybeSingle();
  if (!f) return sbaglio('la fattura nel gestionale è sparita');

  /* i dati del cliente: quelli con cui la fattura e' nata (non cambiano dopo) */
  const dF = {
    tipo: f.cli_piva ? 'piva' : 'privato', denominazione: f.cli_nome, partita_iva: f.cli_piva,
    codice_fiscale: f.cli_cod_fiscale, indirizzo: f.cli_indirizzo, cap: f.cli_cap, comune: f.cli_citta,
    provincia: f.cli_prov, codice_sdi: f.cli_sdi, pec: f.cli_pec
  };

  /* --- 2. allo SDI con Openapi --- */
  const TOKEN = (process.env.OPENAPI_SDI_TOKEN || '').trim();
  const BASE = (process.env.OPENAPI_SDI_URL || '').trim().replace(/\/+$/, '');
  if (!TOKEN || !BASE) return sbaglio('manca la chiave di Openapi su Netlify');
  const AMBIENTE = /\/\/test\./i.test(BASE) ? 'test' : 'prod';

  if (!f.sdi_uuid || f.sdi_stato === 'scartata') {
    const SDI = require('../sdi');
    const xml = costruisciXml(
      { nome: az.nome, piva: az.piva, cod_fiscale: az.cod_fiscale, indirizzo: az.indirizzo, cap: az.cap, citta: az.citta, prov: az.prov },
      dF, { data: String(f.data).slice(0, 10), numero: f.numero }, c, descrizione, q.modo);
    const errAn = await SDI.assicuraAnagrafica(s, BASE, TOKEN, AMBIENTE, az.user_id, az, pul(az.piva));
    if (errAn) return sbaglio(errAn);
    const inv = await SDI.chiamaOpenapi(BASE, TOKEN, 'POST', '/invoices', xml, 'application/xml');
    const uuid = inv.json && inv.json.data && inv.json.data.uuid;
    if (!inv.ok || !uuid) {
      const msg = (inv.json && (inv.json.message || inv.json.error)) || String(inv.testo || '').slice(0, 300) || ('errore ' + inv.status);
      await s.from('gest_fatture').update({ sdi_stato: f.sdi_uuid ? f.sdi_stato : 'errore', sdi_esito: 'Non partita: ' + msg, sdi_aggiornata_il: new Date().toISOString() }).eq('id', f.id);
      return sbaglio('Openapi non l\'ha presa: ' + msg);
    }
    const ora = new Date().toISOString();
    await s.from('gest_fatture').update({
      sdi_uuid: uuid, sdi_stato: 'inviata',
      sdi_esito: (q.corretta_il ? 'Rimandata coi dati del cliente corretti, stesso numero e stessa data. ' : 'Partita da sola (' + (q.annuncio_id ? 'pubblicità' : 'incasso dal sito') + '). ') + 'Aspettiamo la risposta dello SDI.',
      sdi_inviata_il: ora, sdi_aggiornata_il: ora, sdi_ambiente: AMBIENTE
    }).eq('id', f.id);
    f.sdi_uuid = uuid;
  }
  if (q.stato !== 'inviata') await segna({ stato: 'inviata', errore: null });

  /* --- 3. l'email al cliente col PDF --- */
  if (!q.email_cliente_il) {
    const a = (aMano && String(aMano.email || '').trim()) || (imp && imp.email) || null;
    if (!a) {
      await segna({ email_cliente_il: new Date().toISOString(), errore: 'impresa senza email: PDF non mandato' });
      return { ok: true, numero: f.numero, email: false };
    }
    const r = await fetch(BASE + '/invoices_download/' + encodeURIComponent(f.sdi_uuid), {
      headers: { 'Authorization': 'Bearer ' + TOKEN, 'Accept': 'application/pdf' }
    });
    const buf = Buffer.from(await r.arrayBuffer());
    if (!r.ok || buf.slice(0, 5).toString() !== '%PDF-') {
      /* Openapi a volte prepara il PDF qualche minuto dopo: lo riprende il giro */
      console.log('[fattura-pubb] PDF non ancora pronto', r.status, f.sdi_uuid);
      return { ok: true, numero: f.numero, email: 'dopo' };
    }
    const nomeFile = 'Fattura-' + f.numero + '-' + f.anno + '-TrovaImpresa.pdf';
    /* 8 dic 2026: dopo uno scarto dello SDI e la correzione dei dati, il
       cliente riceve la fattura giusta e lo sa (stesso numero, dati nuovi) */
    const corretta = !!q.corretta_il;
    const esito = await email(a, 'La tua fattura n. ' + f.numero + ' del ' + giornoIt(f.data) + (corretta ? ' (corretta)' : '') + ' - TrovaImpresa',
      LOGO + '<p>Ciao,</p><p>' + (corretta ? 'abbiamo corretto i tuoi dati nella fattura: questa sostituisce quella che ti abbiamo mandato prima.' : (q.descrizione ? 'grazie per aver scelto TrovaImpresa.' : 'grazie per la tua pubblicità su TrovaImpresa.')) + ' In allegato trovi la fattura n. <b>' + f.numero + '</b> del ' + giornoIt(f.data)
      + ' per <b>' + euro(c.totale) + '</b>.</p>'
      + '<p style="color:#555">' + esc(descrizione) + '</p>'
      + (dF.tipo === 'privato'
        ? '<p>Questo PDF è una copia di cortesia. La fattura vera è quella elettronica: la trovi nella tua area riservata del sito dell\'Agenzia delle Entrate («Fatture e Corrispettivi»).</p>'
        : '<p>Questo PDF è una copia di cortesia. La fattura vera è quella elettronica che ti arriva tramite il Sistema di Interscambio (al tuo codice SDI o alla tua PEC).</p>')
      + '<p>Per qualunque domanda rispondi a questa email.</p><p>Alessio — TrovaImpresa</p>',
      [{ filename: nomeFile, content: buf.toString('base64') }],
      /* 8 dic 2026 (Alex): copia di ogni fattura fatta a info@, NON a
         contabilita@ — quella casella trasforma in SPESA quello che arriva
         da info@ (spese-email-background.js) e nascerebbero spese finte. */
      EMAIL_ALEX);
    if (!esito.ok) { console.error('[fattura-pubb] email non partita:', esito.motivo); return { ok: true, numero: f.numero, email: 'dopo' }; }
    await segna({ email_cliente_il: new Date().toISOString() });
  }
  return { ok: true, numero: f.numero };
}

/* ============================================================
   2b) LA FATTURA SCARTATA DALLO SDI: dati del cliente corretti → si rimanda
   8 dicembre 2026. Regola dell'Agenzia: dopo uno scarto la fattura si
   rimanda entro 5 giorni con lo STESSO numero e la STESSA data. Qui si
   riscrivono i dati del cliente nella fattura (cli_*) e la riga torna in
   coda: lavora() vede sdi_stato = 'scartata' e la rimanda; il cliente
   riceve il PDF nuovo con «(corretta)».
   Chi la chiama:
     - fattura-a-mano.js azione 'correggi' (Alex, dalla Contabilita' del sito)
     - giro() qui sotto, quando l'IMPRESA ha cambiato i suoi dati_fatturazione
       dopo lo scarto.
   ============================================================ */
const GIORNI_RINVIO = 5;
function momentoScarto(f) { return new Date(f.sdi_aggiornata_il || f.sdi_inviata_il || 0).getTime(); }
function entroCinque(f) { const t = momentoScarto(f); return !!t && Date.now() - t <= GIORNI_RINVIO * 86400000; }
function scadenzaRinvio(f) { return giornoIt(giornoRoma(momentoScarto(f) + GIORNI_RINVIO * 86400000)); }
function campiCliente(d) {
  const dest = destinatario(d);
  return {
    cli_nome: taglia(d.denominazione, 200), cli_piva: d.tipo === 'piva' ? pul(d.partita_iva) : null,
    cli_cod_fiscale: pul(d.codice_fiscale), cli_indirizzo: taglia(d.indirizzo, 200), cli_cap: taglia(d.cap, 5),
    cli_citta: taglia(d.comune, 100), cli_prov: taglia(d.provincia, 2).toUpperCase(), cli_sdi: dest.codice, cli_pec: dest.pec
  };
}
/* i dati nuovi sono diversi da quelli della fattura? (se no rimandarla non serve: verrebbe scartata uguale) */
function cambiati(f, d) {
  const c = campiCliente(d);
  return Object.keys(c).some(k => String(c[k] == null ? '' : c[k]).trim().toUpperCase() !== String(f[k] == null ? '' : f[k]).trim().toUpperCase());
}
async function correggi(s, q, f, d, chi, datiCliente) {
  if (!q || !f) return { ok: false, motivo: 'Fattura non trovata.' };
  if (f.sdi_stato !== 'scartata') return { ok: false, motivo: 'Questa fattura non è scartata: non serve rimandarla.' };
  if (!entroCinque(f)) return { ok: false, motivo: 'Sono passati più di ' + GIORNI_RINVIO + ' giorni dallo scarto: con lo stesso numero non si rimanda più. Chiedi a Lucia come rifarla.' };
  if (!cambiati(f, d)) return { ok: false, motivo: 'I dati sono uguali a quelli della fattura scartata: cambia il dato sbagliato, se no lo SDI la scarta di nuovo.' };
  const campi = Object.assign(campiCliente(d), { sdi_esito: 'Dati del cliente corretti (' + chi + '): la rimando allo SDI.' });
  const { data: ok1, error: e1 } = await s.from('gest_fatture').update(campi).eq('id', f.id).eq('sdi_stato', 'scartata').select('id');
  if (e1 || !ok1 || !ok1.length) return { ok: false, motivo: 'Non riesco a correggere la fattura' + (e1 ? ': ' + e1.message : '') + '.' };
  const coda = { stato: 'da_fare', email_cliente_il: null, errore: null, tentativi: 0, corretta_il: new Date().toISOString() };
  if (datiCliente) coda.dati_cliente = datiCliente;
  const { data: ok2, error: e2 } = await s.from('fatture_pubblicita').update(coda).eq('id', q.id).select('id');
  if (e2 || !ok2 || !ok2.length) return { ok: false, motivo: 'Fattura corretta ma non rimessa in coda' + (e2 ? ': ' + e2.message : '') + '. La riprende il giro di ogni ora.' };
  await sveglia(q.id);
  return { ok: true, numero: f.numero };
}

/* le fatture scartate di imprese che DOPO lo scarto hanno cambiato i loro dati */
async function correggiDaImprese(s) {
  const fatti = [];
  const { data: scartate } = await s.from('gest_fatture').select('*').eq('sdi_stato', 'scartata')
    .gte('sdi_aggiornata_il', new Date(Date.now() - GIORNI_RINVIO * 86400000).toISOString()).limit(50);
  for (const f of scartate || []) {
    const { data: q } = await s.from('fatture_pubblicita').select('*').eq('fattura_id', f.id).maybeSingle();
    if (!q || !q.impresa_id) continue;
    if (q.dati_cliente && q.dati_cliente.denominazione) continue;   /* dati scritti da Alex: li corregge lui */
    const { data: d } = await s.from('dati_fatturazione').select('*').eq('impresa_id', q.impresa_id).maybeSingle();
    if (!d || new Date(d.aggiornato_il).getTime() <= momentoScarto(f) || !cambiati(f, d)) continue;
    const r = await correggi(s, q, f, d, 'dall\'impresa', null);
    fatti.push({ id: q.id, corretta: r.ok, motivo: r.motivo || null });
    if (r.ok) {
      await avvisaAlex(s, q, '🔁 Fattura n. ' + f.numero + ' rimandata allo SDI',
        '<p>L\'impresa <b>' + esc(d.denominazione) + '</b> ha corretto i suoi dati dopo lo scarto.</p>'
        + '<p>Ho rimandato la fattura n. <b>' + f.numero + '/' + f.anno + '</b> con lo stesso numero e la stessa data. Non devi fare niente.</p>');
    }
  }
  return fatti;
}

/* ============================================================
   3) IL GIRO DI OGNI ORA: riprende quello che e' rimasto indietro
   ============================================================ */
async function giro() {
  const s = db();
  let corrette = [];
  try { corrette = await correggiDaImprese(s); } catch (e) { console.error('[fattura-pubb] correzioni dalle imprese:', e.message); }
  const { data: righe, error } = await s.from('fatture_pubblicita')
    .select('id,stato,tentativi,email_cliente_il,creata_il')
    .or('stato.in.(da_fare,attesa_dati,errore),and(stato.eq.inviata,email_cliente_il.is.null)')
    .order('creata_il', { ascending: true }).limit(20);
  if (error) { console.error('[fattura-pubb] giro:', error.message); return []; }
  const fatti = [];
  for (const r of righe || []) {
    if (r.stato === 'errore' && (r.tentativi || 0) >= MAX_TENTATIVI) continue;
    /* il PDF lo si aspetta al massimo 3 giorni */
    if (r.stato === 'inviata' && Date.now() - new Date(r.creata_il).getTime() > 3 * 86400000) continue;
    try { fatti.push(Object.assign({ id: r.id }, await lavora(r.id))); }
    catch (e) { console.error('[fattura-pubb] riga', r.id, e.message); }
  }
  return fatti.concat(corrette);
}

module.exports = { segnaIncasso, sveglia, lavora, giro, emailDati, linkDati, avvisaAlex, euro, giornoIt, giornoRoma, esc, chiaveInterna, costruisciXml, conti, destinatario, nomeSpazio,
  email, LOGO, EMAIL_ALEX, correggi, correggiDaImprese, entroCinque, scadenzaRinvio, cambiati, campiCliente, db };
