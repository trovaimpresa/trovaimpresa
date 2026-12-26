/* 24 dic 2026 — CHI SA FARE QUESTO LAVORO («Mandala anche a un'altra impresa»)
   Le parole del modulo del cliente e quelle dell'iscrizione non sono uguali
   («Coperture / Tetti» e «Coperture e tetti»): qui diventano lo stesso gruppo.
   voto(): 0 = e' il suo mestiere · 1 = impresa edile che di solito lo fa · null = non c'entra. */
const GRUPPI = [
  ['edile', /ristruttur|edilizia|muratur|murator|costruzion|manutenzione edif/],
  ['elettrico', /elettric/], ['allarmi', /antenn|allarm/], ['elettrodomestici', /elettrodomestic/], ['solare', /fotovolt|solari/],
  ['idraulico', /idraul/], ['clima', /climatizz|caldai|condizionator/],
  ['cappotto', /cappott|isolament|facciat/], ['pittura', /pittur|tinteggi|imbianc/],
  ['pavimenti', /paviment|piastrell|parquet/], ['tetti', /copertur|\btett[oi]\b|lattoner/],
  ['impermeabile', /impermeabil/], ['cartongesso', /cartongess/], ['infissi', /serrament|infiss|finestr/],
  ['vetro', /vetrai|\bvetr[io]\b/], ['tende', /tende|zanzar/], ['fabbro', /fabbr|cancell|recinzion/], ['legno', /falegnam/],
  ['marmi', /marm|pietr/], ['giardino', /giardin/], ['terra', /movimento terra|scav/],
  ['spurghi', /spurgh|spazzacamin/], ['pulizie', /puliz|disinfest/], ['sgomberi', /sgomber|trasloch/]
];
/* i lavori che un'impresa edile di solito prende */
const DI_EDILE = ['cappotto', 'pittura', 'pavimenti', 'tetti', 'impermeabile', 'cartongesso'];
const piano = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/_/g, ' ').trim();
const vuoto = s => !s || s === 'altro';
function gruppi(testi) {
  const t = [].concat(testi || []).map(piano).filter(s => !vuoto(s));
  return GRUPPI.filter(g => t.some(s => g[1].test(s))).map(g => g[0]);
}
const suoi = x => [x.mestiere].concat(Array.isArray(x.mestieri) ? x.mestieri : []);

function voto(lavoro, prima, x, professionista) {
  if (professionista) {
    const l = piano(lavoro), m = piano(prima && prima.mestiere);
    if (!vuoto(l) && (x.prestazioni || []).map(piano).includes(l)) return 0;
    if (!vuoto(m) && suoi(x).map(piano).includes(m)) return 0;
    return vuoto(l) && vuoto(m) ? 1 : null;
  }
  let vuole = gruppi(lavoro);
  if (!vuole.length) vuole = gruppi(suoi(prima || {}));   /* «Altro» o non scritto: come l'impresa che aveva scelto */
  if (!vuole.length) return 1;
  const fa = gruppi(suoi(x));
  if (vuole.some(g => fa.includes(g))) return 0;
  if (fa.includes('edile') && vuole.some(g => DI_EDILE.includes(g))) return 1;
  return null;
}
module.exports = { voto, gruppi, piano };
