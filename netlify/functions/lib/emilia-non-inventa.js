// =====================================================================
// 22 dic 2026 — EMILIA NON INVENTA («Crea il tuo profilo», ai-claude.js azione 'profilo-testo')
// Le istruzioni dicono gia' all'AI di non inventare materiali, tempi e prezzi.
// Questa e' la seconda serratura: si confronta il testo scritto con le parole
// dell'impresa. Una cifra, un prezzo, un tempo o un materiale che l'impresa non
// ha scritto → la proposta non passa (si riprova una volta, poi si dice di no).
// Banco: node tools/banco-emilia-profilo.js
// =====================================================================
const piano = s => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’`]/g, "'");

// ogni voce: una radice sola, cosi' «piastrella» e «piastrelle» sono la stessa cosa
const MATERIALI = ['gres', 'porcellanat', 'ceramic', 'piastrell', 'mattonell', 'mosaic', 'marm[oi]\\b', 'granit', 'travertin', 'pietr[ae]\\b', 'ardesi', 'cotto\\b', 'klinker',
  'parquet', 'legn[oi]\\b', 'rovere', 'larice', 'abete', 'castagno', 'laminat', 'sughero', 'pvc\\b', 'alluminio', 'acciai', 'ferr[oi]\\b', 'rame\\b', 'ottone', 'ghisa', 'corten', 'lamiera',
  'vetr[oi]\\b', 'cristall', 'plexiglas', 'resin[ae]\\b', 'microcement', 'cement[oi]\\b', 'calcestruzz', 'cartongess', 'gess[oi]\\b', 'stucc[oh]', 'calce\\b', 'mattoni\\b', 'laterizi', 'autobloccant', 'porfido',
  'tegol', 'coppi\\b', 'guain[ae]\\b', 'polistiren', 'polistirol', 'eps\\b', 'lana di', 'fibra di', 'multistrato', 'idropittur', 'smalt[oi]\\b', 'silossanic', 'led\\b', 'quarzo', 'pannelli solari'];
const PREZZI = ['€', 'euro\\b', 'prezz', 'scont', 'gratis', 'gratuit', 'economic', 'cost[oi]\\b', 'convenient', 'risparmi'];
const TEMPI = ['giorn[oi]\\b', 'giornat', 'settiman', 'mes[ei]\\b', 'ann[oi]\\b', 'ore\\b', 'minut[oi]\\b', 'veloc', 'rapid', 'puntual', 'tempi\\b', 'in poco tempo', 'subito\\b', 'garanzi', 'garantit', 'certificat'];

/* 22 dic 2026, prova dal vivo: su «rifatto bagno» scriveva «da zero», «dal progetto alla fine»,
   «dalle tubature alla posa». Per la FOTO di un lavoro contano anche le fasi e le vanterie. */
const FASI = ['da zero', 'progett', 'tubatur', 'tubazion', 'impiant', 'pos[ae]\\b', 'demoli', 'scav[oi]\\b', 'massett', 'intonac', 'rasatur', 'tinteggi', 'imbianc', 'pittur', 'scaric', 'sanitari', 'rivestiment', 'paviment', 'isolament',
  'arred', 'montagg', 'install', 'finitur', 'dettagl', 'regola d', 'chiavi in mano', 'su misura', 'complet', 'nuov[oaie]\\b', 'modern', 'elegant', 'funzional', 'luminos', 'spazios', 'ogni fase', 'dalla? .{3,25} alla? ', 'client[ei]\\b', 'soddisf'];

function inventate(testo, fonte, foto) {
  const T = piano(testo), F = piano(fonte), via = [];
  const cifreF = new Set(F.match(/\d+(?:[.,]\d+)*/g) || []);
  (T.match(/\d+(?:[.,]\d+)*/g) || []).forEach(n => { if (!cifreF.has(n)) via.push(n); });
  MATERIALI.concat(PREZZI, TEMPI, foto ? FASI : []).forEach(r => {
    const re = new RegExp((/^[a-z]/.test(r) ? '(?<![a-z])' : '') + r + '[a-z]*');
    const m = T.match(re);
    if (m && !re.test(F)) via.push(m[0].trim());
  });
  return [...new Set(via)];
}

/* la risposta per una foto: prima riga il titolo, il resto le due righe */
function titoloERighe(risposta) {
  const r = String(risposta || '').split('\n').map(x => x.replace(/^(titolo|descrizione|riga \d)\s*[:.-]\s*/i, '').trim()).filter(Boolean);
  return { titolo: taglia((r[0] || '').replace(/[.;,]+$/, ''), 80), descrizione: taglia(r.slice(1).join(' '), 300) };
}
/* mai una parola a meta' */
function taglia(s, n) {
  s = String(s || '').trim(); if (s.length <= n) return s;
  const c = s.slice(0, n + 1), p = Math.max(c.lastIndexOf('. '), c.lastIndexOf('! '));
  return p > n * 0.5 ? c.slice(0, p + 1) : c.slice(0, Math.max(c.lastIndexOf(' '), 1)).replace(/[\s,;:]+$/, '');
}
module.exports = { inventate, titoloERighe, taglia };
