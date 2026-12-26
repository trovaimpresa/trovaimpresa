/* 26 dic 2026 — L'APPUNTAMENTO: i pezzi comuni a appuntamento.js (le mosse),
   appuntamenti-promemoria.js (il giorno prima) e richiesta-pagina.js.
   Com'e' fatta la colonna `appuntamento`: sql/2026-12-26-appuntamento.sql.
   ⛔ I giorni sono testo 'AAAA-MM-GG' e si confrontano come testo, con «oggi» di Roma:
   mai new Date(giorno), che di notte sbaglia giorno. */
const giro = require('./giro-richieste');
const esc = giro.esc;
const GG = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

function roma(d) {   /* { giorno:'2026-12-26', ora:'19:05' } a Roma */
  const t = (d || new Date()).toLocaleString('sv-SE', { timeZone: 'Europe/Rome' });
  return { giorno: t.slice(0, 10), ora: t.slice(11, 16) };
}
function piuGiorni(g, n) { const d = new Date(g + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function giornoVero(g) { return /^\d{4}-\d{2}-\d{2}$/.test(g) && !isNaN(new Date(g + 'T12:00:00Z')) && piuGiorni(g, 0) === g; }
const oraVera = o => /^([01]\d|2[0-3]):[0-5]\d$/.test(o);
function dettoGiorno(g) { const d = new Date(g + 'T12:00:00Z'); return GG[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MESI[d.getUTCMonth()]; }
function dettaOra(o) { const [h, m] = o.split(':'); return (Number(h) === 1 ? 'all’' : 'alle ') + Number(h) + ':' + m; }
const quando = a => dettoGiorno(a.giorno) + ' ' + dettaOra(a.ora);
const vuole = v => dettoGiorno(v.giorno) + ', di ' + v.quando;

/* ancora in ballo? Uguale a appuntamento_vivo() del database. */
function vivo(a) {
  if (!a || !['proposto', 'altro_giorno', 'fissato'].includes(a.stato)) return false;
  const v = (a.vuole && a.vuole.giorno) || '';
  return (v > a.giorno ? v : a.giorno) >= roma().giorno;
}

const studioDi = (c, imp) => c.tab === 'incarichi_richieste' || !!(imp && imp.tipo === 'professionista');
const pulito = s => String(s).replace(/[<>\r\n]/g, ' ');

/* Le due email di ogni mossa: { cliente:{oggetto,html}, impresa:{oggetto,html} }
   mossa = proponi | va_bene | altro | annulla | domani | sollecito (solo cliente)
   prima = com'era l'appuntamento prima della mossa */
function email(mossa, c, imp, a, prima) {
  const I = giro.nomeImpresa(imp), C = giro.primoNome(c.nome), st = studioDi(c, imp);
  const il = st ? 'l’appuntamento' : 'il sopralluogo', con = st ? 'Appuntamento' : 'Sopralluogo';
  const b = s => '<b>' + esc(s) + '</b>', p = s => '<p>' + s + '</p>';
  const Q = quando(a), linkC = giro.linkRichiesta(c.token), linkI = giro.linkPannello(imp, c);
  const tab = conChi => giro.tabella([['Quando', Q], ['Dove', a.dove], conChi, ['Lavoro', c.lavoro]]);
  const perC = (oggetto, titolo, corpo, tasto) => ({ oggetto: pulito(oggetto), html: giro.emailPagina(titolo, p('Ciao ' + b(C) + ',') + corpo, tasto, linkC, 'Il link è solo tuo: non girarlo ad altri.', 'cliente') });
  const perI = (oggetto, titolo, corpo, tasto) => ({ oggetto: pulito(oggetto), html: giro.emailPagina(titolo, p('Ciao ' + b(I) + ',') + corpo, tasto, linkI, null, 'impresa') });
  const eraFissato = prima && prima.stato === 'fissato' && vivo(prima);

  if (mossa === 'proponi') return {
    cliente: eraFissato
      ? perC('📅 ' + I + ' vorrebbe spostare: ' + Q, 'Va bene il nuovo giorno?', p(b(I) + ' non può più ' + esc(quando(prima)) + '. Propone:') + tab(['Con', I]) + p('Dillo tu, con un tocco.'), 'Rispondi')
      : perC('📅 ' + I + ' propone ' + Q, 'Va bene questo giorno?', p(b(I) + (st ? ' ti propone un appuntamento:' : ' può venire a vedere il lavoro:')) + tab(['Con', I]) + p('Dillo tu, con un tocco.'), 'Rispondi'),
    impresa: perI('📅 Hai proposto a ' + C + ' ' + Q, con + ' proposto', p('hai proposto a ' + b(C) + ':') + tab(['Con', C]) + p('Appena risponde ti avvisiamo.'), 'Apri la richiesta')
  };
  if (mossa === 'va_bene') return {
    cliente: perC('✅ Appuntamento fissato: ' + Q, 'Appuntamento fissato', tab(['Con', I]) + p('Il giorno prima te lo ricordiamo. Se devi spostarlo o annullarlo, fallo dalla tua pagina.'), 'Apri la tua pagina'),
    impresa: perI('✅ ' + C + ' ha detto sì: ' + Q, C + ' ha detto sì', giro.tabella([['Quando', Q], ['Dove', a.dove], ['Con', c.nome], ['Lavoro', c.lavoro], ['Contatto preferito', c.contatto]]) + p('È già nel calendario del tuo gestionale. Il giorno prima te lo ricordiamo.'), 'Apri la richiesta')
  };
  if (mossa === 'altro') return {
    cliente: perC('📅 Abbiamo avvisato ' + I, 'Hai chiesto un altro giorno', p('Abbiamo detto a ' + b(I) + ' che ' + esc(dettoGiorno(a.giorno)) + ' non puoi e che preferisci ' + b(vuole(a.vuole)) + '.') + p('Appena sceglie l’ora ti scriviamo.'), 'Apri la tua pagina'),
    impresa: perI('📅 ' + C + ' non può ' + dettoGiorno(a.giorno) + ': preferisce ' + vuole(a.vuole), C + ' chiede un altro giorno', p(b(C) + ' non può ' + esc(quando(a)) + '.') + p('Preferisce ' + b(vuole(a.vuole)) + '.') + p('Scegli l’ora: a ' + esc(C) + ' arriva subito un’email.'), 'Scegli l’ora')
  };
  if (mossa === 'annulla') {
    const chi = a.da === 'impresa';
    return {
      cliente: chi ? perC('❌ ' + I + ' ha annullato: ' + Q, 'Appuntamento annullato', p(b(I) + ' ha annullato ' + il + ' di ' + b(Q) + '.') + p('Puoi scrivere a ' + esc(I) + ' dalla tua pagina.'), 'Apri la tua pagina')
        : perC('❌ Hai annullato: ' + Q, 'Appuntamento annullato', p('Hai annullato ' + il + ' con ' + b(I) + ' di ' + b(Q) + '. Abbiamo avvisato noi ' + esc(I) + '.'), 'Apri la tua pagina'),
      impresa: chi ? perI('❌ Hai annullato: ' + Q, con + ' annullato', p('hai annullato ' + il + ' con ' + b(C) + ' di ' + b(Q) + '. Abbiamo avvisato noi ' + esc(C) + '.'), 'Apri la richiesta')
        : perI('❌ ' + C + ' ha annullato: ' + Q, C + ' ha annullato', p(b(C) + ' ha annullato ' + il + ' di ' + b(Q) + '. Se vuoi, puoi proporre un altro giorno.'), 'Apri la richiesta')
    };
  }
  if (mossa === 'domani') return {
    cliente: perC('⏰ Domani ' + dettaOra(a.ora) + ': ' + I, 'È domani', tab(['Con', I]) + p('Se non puoi più, avvisa adesso dalla tua pagina.'), 'Apri la tua pagina'),
    impresa: perI('⏰ Domani ' + dettaOra(a.ora) + ': ' + C, 'È domani', giro.tabella([['Quando', Q], ['Dove', a.dove], ['Con', c.nome], ['Lavoro', c.lavoro], ['Contatto preferito', c.contatto]]) + p('Se non puoi più, avvisa adesso dal pannello.'), 'Apri la richiesta')
  };
  if (mossa === 'sollecito') return {
    cliente: perC('⏰ ' + I + ' aspetta la tua risposta', 'Va bene questo giorno?', p('Ieri ' + b(I) + ' ti ha proposto:') + tab(['Con', I]) + p('Rispondi con un tocco, anche se non puoi.'), 'Rispondi')
  };
  return {};
}

/* l'avviso sul telefono dell'impresa (solo per quello che fa il cliente, e il promemoria) */
function avviso(mossa, c, imp, a) {
  const C = giro.primoNome(c.nome), url = giro.linkPannello(imp, c).replace(giro.SITO, '');
  const T = {
    va_bene: [C + ' ha detto sì', quando(a) + (a.dove ? ' · ' + a.dove : '')],
    altro: [C + ' chiede un altro giorno', a.vuole && 'Preferisce ' + vuole(a.vuole)],
    annulla: [C + ' ha annullato', quando(a)],
    domani: ['Domani ' + dettaOra(a.ora) + ': ' + C, [c.lavoro, a.dove].filter(Boolean).join(' · ')]
  }[mossa];
  return T && { titolo: T[0], testo: T[1] || '', url, tag: 'appuntamento-' + c.id };
}

module.exports = { roma, piuGiorni, giornoVero, oraVera, quando, dettoGiorno, vuole, vivo, email, avviso, studioDi };
