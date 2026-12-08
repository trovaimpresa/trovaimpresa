// Banco 8 dic 2026 — fatture 2027: rinnovi senza dati, scarti SDI, correggi e rimanda, P.IVA.
// Uso: npm install --no-save (una volta) poi: node tools/banco-fatture-2027/banco.js  → deve dire 36 verdi, 0 rossi
const F = require('./finto');
const { DB, T, POSTA, OPENAPI } = F;
const RIP = require('path').join(__dirname, '../../netlify/functions/');
const R = require(RIP + 'lib/rinnovi-dati');
const FP = require(RIP + 'lib/fattura-pubblicita');
let ok = 0, ko = 0;
function prova(nome, cond, extra) { if (cond) { ok++; console.log('  ✔', nome); } else { ko++; console.log('  ✘', nome, extra !== undefined ? JSON.stringify(extra).slice(0, 300) : ''); } }
const giorno = 86400;
function reset() { DB.tabelle = {}; POSTA.length = 0; OPENAPI.length = 0; DB.svegliate = []; }

(async () => {
  const ADESSO = Date.now();
  // ============ A. RINNOVI ============
  console.log('A. Niente dati = niente rinnovo');
  reset();
  T('imprese').push({ id: 10, nome: 'Edil Rossi', email: 'rossi@x.it', user_id: 'u10' },
    { id: 11, nome: 'Bianchi', email: 'bianchi@x.it', user_id: 'u11' },
    { id: 36, nome: 'Alex', email: 'info@trovaimpresa.com', user_id: 'u36' });
  T('annunci_pubblicitari').push({ id: 'ann1', impresa_id: 11, spazio_id: 'hero-sx', citta: 'Roma', rinnovo_auto: true, stripe_subscription_id: 'sub_pub' });
  const S = F.stripeFinto();
  const fra = d => Math.floor(ADESSO / 1000) + d * giorno;
  S.subs.push(
    { id: 'sub_sito', status: 'active', cancel_at_period_end: false, metadata: { impresa_id: '10', prodotto: 'sito-star' }, items: { data: [{ current_period_end: fra(5) }] } },
    { id: 'sub_pub', status: 'active', cancel_at_period_end: false, metadata: { annuncio_id: 'ann1' }, current_period_end: fra(3), items: { data: [] } },
    { id: 'sub_lontano', status: 'active', cancel_at_period_end: false, metadata: { impresa_id: '10', prodotto: 'premium' }, items: { data: [{ current_period_end: fra(20) }] } },
    { id: 'sub_disdetto', status: 'active', cancel_at_period_end: true, metadata: { impresa_id: '10', prodotto: 'premium' }, items: { data: [{ current_period_end: fra(2) }] } },
    { id: 'sub_gratis', status: 'active', cancel_at_period_end: false, metadata: { impresa_id: '11', prodotto: 'premium' }, items: { data: [{ current_period_end: fra(2) }] } },
    { id: 'sub_alex', status: 'active', cancel_at_period_end: false, metadata: { impresa_id: '36', prodotto: 'sito-star' }, items: { data: [{ current_period_end: fra(2) }] } },
    { id: 'sub_chi', status: 'active', cancel_at_period_end: false, metadata: { email: 'sconosciuto@x.it' }, customer: 'cus_x', items: { data: [{ current_period_end: fra(2) }] } });
  S.prossimo.sub_gratis = 0;
  let fatti = await R.giro(S, F.client, ADESSO);
  const sub = id => S.subs.find(x => x.id === id);
  prova('sito senza dati: annullato a fine periodo col nostro segno', sub('sub_sito').cancel_at_period_end === true && sub('sub_sito').metadata.stop_dati_fattura === '1');
  prova('pubblicità senza dati: annullata + annuncio rinnovo_auto=false', sub('sub_pub').cancel_at_period_end && T('annunci_pubblicitari')[0].rinnovo_auto === false);
  prova('rinnovo fra 20 giorni: non toccato', !sub('sub_lontano').cancel_at_period_end && !S.aggiornati.some(a => a[0] === 'sub_lontano'));
  prova('disdetto dal cliente: non toccato', !S.aggiornati.some(a => a[0] === 'sub_disdetto'));
  prova('rinnovo a 0 €: non toccato', !S.aggiornati.some(a => a[0] === 'sub_gratis'));
  prova('impresa di Alex: non toccata', !S.aggiornati.some(a => a[0] === 'sub_alex'));
  prova('senza impresa: non annullato, solo segnato per Alex', !sub('sub_chi').cancel_at_period_end && sub('sub_chi').metadata.ti_avviso_dati);
  prova('2 inviti col link', T('dati_fattura_inviti').length === 2);
  const aImp = POSTA.filter(m => m.to[0] === 'rossi@x.it');
  prova('email a Edil Rossi col link e la data', aImp.length === 1 && /dati-fattura\.html\?t=[0-9a-f-]{36}/.test(aImp[0].html) && /Sito Star/.test(aImp[0].html) && /29,00/.test(aImp[0].html), aImp.map(m=>m.subject));
  prova('messaggio nel pannello (2)', T('supporto_messaggi').length === 2 && /dati-fattura\.html\?t=/.test(T('supporto_messaggi')[0].messaggio));
  const aAlex = POSTA.filter(m => m.to[0] === 'info@trovaimpresa.com');
  prova('una email ad Alex con 2 fermati e 1 sconosciuto', aAlex.length === 1 && /2 rinnovi fermati/.test(aAlex[0].subject) && /non so di quale impresa/.test(aAlex[0].html), aAlex.map(m => m.subject));

  POSTA.length = 0; S.aggiornati.length = 0;
  fatti = await R.giro(S, F.client, ADESSO);
  prova('secondo giro: niente email, niente modifiche', POSTA.length === 0 && S.aggiornati.length === 0, { posta: POSTA.map(m=>m.subject), agg: S.aggiornati });

  // l'impresa 10 scrive i dati dal pannello → il giro riattiva
  T('dati_fatturazione').push({ impresa_id: 10, tipo: 'piva', aggiornato_il: new Date().toISOString() });
  fatti = await R.giro(S, F.client, ADESSO);
  prova('dati arrivati dal pannello: sito riattivato, segno tolto', sub('sub_sito').cancel_at_period_end === false && !('stop_dati_fattura' in sub('sub_sito').metadata));
  prova('il disdetto dal cliente resta disdetto', sub('sub_disdetto').cancel_at_period_end === true);
  prova('Alex avvisato della riattivazione', POSTA.some(m => m.to[0] === 'info@trovaimpresa.com' && /di nuovo attivo/.test(m.html)));

  // l'impresa 11 scrive i dati dal LINK → dati-fattura.js riattiva subito
  POSTA.length = 0;
  process.env.STRIPE_SECRET_KEY = 'sk_finto';
  const Mod = require('module'); const o = Mod._load;
  Mod._load = function (r) { if (r === 'stripe') return function () { return S; }; return o.apply(this, arguments); };
  const DF = require(RIP + 'dati-fattura.js');
  const inv = T('dati_fattura_inviti').find(x => x.impresa_id === 11);
  let g = await DF.handler({ httpMethod: 'GET', queryStringParameters: { t: inv.token } });
  let gj = JSON.parse(g.body);
  prova('link del rinnovo: la pagina sa che è un rinnovo', g.statusCode === 200 && gj.rinnovo && /Roma/.test(gj.rinnovo.servizio), gj);
  const datiBuoni = { tipo: 'piva', denominazione: 'Bianchi Srl', partita_iva: '01285950570', codice_fiscale: '01285950570', indirizzo: 'Via Roma 1', cap: '02100', comune: 'Rieti', provincia: 'RI', codice_sdi: 'ABC1234' };
  let p = await DF.handler({ httpMethod: 'POST', body: JSON.stringify({ t: inv.token, dati: Object.assign({}, datiBuoni, { partita_iva: '01285950571' }) }) });
  prova('P.IVA con cifra sbagliata: rifiutata dal server', p.statusCode === 400 && /Partita IVA/.test(p.body));
  p = await DF.handler({ httpMethod: 'POST', body: JSON.stringify({ t: inv.token, dati: datiBuoni }) });
  prova('dati giusti dal link: salvati', p.statusCode === 200 && T('dati_fatturazione').some(x => x.impresa_id === 11));
  prova('rinnovo pubblicità riattivato subito + annuncio rinnovo_auto=true', sub('sub_pub').cancel_at_period_end === false && T('annunci_pubblicitari')[0].rinnovo_auto === true);
  g = await DF.handler({ httpMethod: 'GET', queryStringParameters: { t: inv.token } });
  prova('link riaperto: «già ricevuti» col testo del rinnovo', JSON.parse(g.body).gia === true && JSON.parse(g.body).rinnovo === true);

  // ============ C. CORREZIONE DOPO UNO SCARTO ============
  console.log('C. Fattura scartata: correggi e rimanda');
  reset();
  T('gest_azienda').push({ email: 'info@trovaimpresa.com', user_id: 'uA', piva: '01285950570', regime_fiscale: 'RF19', nome: 'Alessio Pinto', indirizzo: 'Via X', cap: '02100', citta: 'Rieti', prov: 'RI' });
  T('gest_mestieri').push({ id: 'rep', user_id: 'uA', nome: 'TrovaImpresa', eliminato_il: null });
  T('imprese').push({ id: 20, nome: 'Verdi', email: 'verdi@x.it', user_id: 'u20' });
  const scartoIeri = new Date(ADESSO - giorno * 1000).toISOString();
  T('gest_fatture').push({ id: 'f1', user_id: 'uA', numero: 7, anno: 2027, data: '2027-01-10', cli_nome: 'Verdi', cli_piva: '12345678901', cli_cod_fiscale: '12345678901', cli_indirizzo: 'Via A', cli_cap: '00100', cli_citta: 'Roma', cli_prov: 'RM', cli_sdi: 'XXXXXXX', cli_pec: null, sdi_uuid: 'vecchio', sdi_stato: 'scartata', sdi_esito: 'La Partita IVA del cliente non esiste', sdi_aggiornata_il: scartoIeri });
  T('fatture_pubblicita').push({ id: 'q1', impresa_id: 20, centesimi: 2900, pagato_il: '2027-01-10T10:00:00Z', stato: 'inviata', email_cliente_il: '2027-01-10T11:00:00Z', fattura_id: 'f1', riferimento: 'in_1', tentativi: 0 });
  T('dati_fatturazione').push({ impresa_id: 20, tipo: 'piva', denominazione: 'Verdi', partita_iva: '12345678901', codice_fiscale: '12345678901', indirizzo: 'Via A', cap: '00100', comune: 'Roma', provincia: 'RM', codice_sdi: 'XXXXXXX', aggiornato_il: '2027-01-01T00:00:00Z' });
  const f1 = () => T('gest_fatture')[0], q1 = () => T('fatture_pubblicita')[0];
  let r = await FP.correggi(F.client, q1(), f1(), T('dati_fatturazione')[0], 'test', null);
  prova('dati uguali: non la rimanda', !r.ok && /uguali/.test(r.motivo), r);
  const nuovi = Object.assign({}, T('dati_fatturazione')[0], { partita_iva: '01285950570', codice_fiscale: '01285950570' });
  const vecchia = Object.assign({}, f1(), { sdi_aggiornata_il: new Date(ADESSO - 6 * giorno * 1000).toISOString() });
  r = await FP.correggi(F.client, q1(), vecchia, nuovi, 'test', null);
  prova('oltre 5 giorni: non la rimanda', !r.ok && /5 giorni/.test(r.motivo), r);
  // l'impresa corregge i suoi dati → il giro la rimanda da solo
  Object.assign(T('dati_fatturazione')[0], { partita_iva: '01285950570', codice_fiscale: '01285950570', aggiornato_il: new Date().toISOString() });
  const giro = await FP.giro(); 
  prova('il giro ha corretto e rimandato', f1().cli_piva === '01285950570' && f1().sdi_stato === 'inviata' && f1().sdi_uuid !== 'vecchio', { f: f1(), giro });
  prova('stesso numero e stessa data nel file allo SDI', OPENAPI.length === 1 && /<Numero>7<\/Numero>/.test(OPENAPI[0]) && /<Data>2027-01-10<\/Data>/.test(OPENAPI[0]) && /<IdCodice>01285950570<\/IdCodice>[\s\S]*CessionarioCommittente|CessionarioCommittente[\s\S]*01285950570/.test(OPENAPI[0]));
  const mailCli = POSTA.filter(m => m.to[0] === 'verdi@x.it');
  prova('al cliente il PDF «(corretta)» con copia ad Alex', mailCli.length === 1 && /\(corretta\)/.test(mailCli[0].subject) && mailCli[0].bcc && mailCli[0].bcc[0] === 'info@trovaimpresa.com', POSTA.map(m => m.subject));
  prova('ad Alex: «rimandata, non devi fare niente»', POSTA.some(m => m.to[0] === 'info@trovaimpresa.com' && /rimandata/.test(m.subject)));
  prova('esito: rimandata coi dati corretti', /Rimandata coi dati del cliente corretti/.test(f1().sdi_esito));
  POSTA.length = 0; OPENAPI.length = 0;
  await FP.giro();
  prova('giro dopo: non la rimanda due volte', OPENAPI.length === 0 && POSTA.length === 0);

  // correzione a mano di Alex (fattura-a-mano azione correggi)
  Object.assign(f1(), { sdi_stato: 'scartata', sdi_aggiornata_il: scartoIeri });
  DB.utente = { data: { user: { email: 'info@trovaimpresa.com' } }, error: null };
  const FM = require(RIP + 'fattura-a-mano.js');
  const corpo = (cli) => ({ httpMethod: 'POST', headers: { authorization: 'Bearer x' }, body: JSON.stringify({ azione: 'correggi', fattura_id: 'f1', cliente: cli }) });
  const cliA = { tipo: 'piva', denominazione: 'Verdi Srl', partita_iva: '01285950570', codice_fiscale: '01285950570', indirizzo: 'Via B 2', cap: '00100', comune: 'Roma', provincia: 'RM', codice_sdi: 'ABC1234', email: 'amm@verdi.it' };
  let x = await FM.handler(corpo(Object.assign({}, cliA, { partita_iva: '01285950571' })));
  prova('fattura a mano: P.IVA con cifra sbagliata rifiutata', x.statusCode === 400 && /cifra sbagliata/.test(x.body), x.body);
  x = await FM.handler(corpo(Object.assign({}, cliA, { codice_fiscale: 'RSSMRA85T10A562X', tipo: 'piva' })));
  prova('fattura a mano: codice fiscale sbagliato rifiutato', x.statusCode === 400 && /codice fiscale/.test(x.body), x.body);
  x = await FM.handler(corpo(cliA));
  prova('Alex corregge: ok, in coda, dati nuovi nella fattura', x.statusCode === 200 && f1().cli_nome === 'Verdi Srl' && f1().cli_sdi === 'ABC1234' && q1().stato === 'da_fare' && q1().corretta_il, x.body);
  await FP.lavora('q1');
  prova('rimandata e PDF all\'email scritta da Alex', f1().sdi_stato === 'inviata' && POSTA.some(m => m.to[0] === 'amm@verdi.it' && /corretta/.test(m.subject)));

  // ============ E. SDI-NOTIFICA ============
  console.log('E. Lo SDI scarta: email ad Alex');
  POSTA.length = 0;
  process.env.OPENAPI_SDI_TOKEN = 'tok';
  const crypto = require('crypto');
  const seg = crypto.createHash('sha256').update('tok|trovaimpresa-sdi-notifica').digest('hex');
  const SN = require(RIP + 'sdi-notifica.js');
  Object.assign(f1(), { sdi_uuid: 'u-77', sdi_stato: 'inviata' });
  T('gest_fatture').push({ id: 'f2', user_id: 'altro', numero: 3, anno: 2027, data: '2027-01-11', cli_nome: 'Cliente di un altro', sdi_uuid: 'u-88', sdi_stato: 'inviata' });
  DB.notifiche = [{ type: 'NS', created_at: '2027-01-12', message: '00305: 1.4.1.1.2 <IdCodice> non valido : 01285950570' }];
  const chiama = uuid => SN.handler({ httpMethod: 'POST', headers: { authorization: 'Bearer ' + seg }, body: JSON.stringify({ data: { invoice_uuid: uuid } }) });
  await chiama('u-77');
  const sc = POSTA.filter(m => /scartata dallo SDI/.test(m.subject));
  prova('email ad Alex con motivo semplice e cosa fare', sc.length === 1 && /Partita IVA del cliente non esiste/.test(sc[0].html) && /Correggi e rimanda/.test(sc[0].html) && /N\. 7\/2027|n\. <b>7\/2027/.test(sc[0].html), sc.map(m => m.html.slice(0, 200)));
  prova('in lista il motivo in parole semplici', /^La Partita IVA del cliente non esiste.*Lo SDI dice: 00305/.test(f1().sdi_esito), f1().sdi_esito);
  await chiama('u-77');
  prova('seconda notifica uguale: nessuna seconda email', POSTA.filter(m => /scartata dallo SDI/.test(m.subject)).length === 1);
  await chiama('u-88');
  prova('fattura di un altro utente del gestionale: niente email ad Alex', POSTA.filter(m => /scartata dallo SDI/.test(m.subject)).length === 1 && T('gest_fatture').find(x=>x.id==='f2').sdi_stato === 'scartata');

  console.log('\nRISULTATO:', ok, 'verdi,', ko, 'rossi');
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error('ESPLOSO', e); process.exit(2); });
