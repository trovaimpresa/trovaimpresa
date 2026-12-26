// «LA MIA CASA» — gli avvisi delle scadenze (26 dicembre 2026)
// Ogni mattina, tre giri (8-10 d'inverno, 9-11 d'estate). 30 giorni prima, 7 giorni prima, il giorno prima.
// I documenti (s.documento, sql/2026-12-26-cliente-documenti.sql) anche 90 giorni prima: per loro niente «casa» e niente «chi chiamare».
// casa_avvisi_prendi() da' le scadenze e le segna SUBITO (niente doppioni anche con due giri insieme);
// se l'email non parte, casa_avvisi_lascia() le rimette e ci riprova il giro dopo.
// Il telefono suona solo dopo che l'email e' partita (o se il cliente l'ha spenta).
// ⛔ `schedule` importato e exports.handler = schedule(...) in fondo vanno insieme, se no Netlify non pubblica.
const { schedule } = require('@netlify/functions');
const { createClient } = require('@supabase/supabase-js');
const { SITO, esc, mailAvvisi, invia } = require('./_avvisi-email');
const { avvisaTelefoni } = require('./lib/push-avvisi');

const PAGINA = '/pannello-cliente.html#casa';
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
function il(iso) { const [a, m, g] = String(iso).split('-').map(Number); return (g === 8 || g === 11 ? 'l’' : 'il ') + g + ' ' + MESI[m - 1] + ' ' + a; }
function fra(n) { return n <= 0 ? 'oggi' : n === 1 ? 'domani' : 'fra ' + n + ' giorni'; }

// «scadenze della tua casa», «documenti che scadono», o tutti e due insieme
function gruppo(l) { const n = l.filter(s => s.documento).length; return n === 0 ? 'scadenze della tua casa' : n === l.length ? 'documenti che scadono' : 'scadenze'; }

function mail(nome, l) {
  const una = l.length === 1, g = gruppo(l);
  const corpo = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + l.map(s =>
    '<tr><td style="padding:0 0 10px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="border:2px solid #0a2a4d;border-radius:12px;padding:16px">' +
    '<div style="font-size:20px;font-weight:800;color:#0a2a4d">' + esc(s.titolo) + '</div>' +
    '<div style="font-size:17px;color:#25384d;margin-top:4px">' + (s.documento ? 'Scade ' : 'Entro ') + il(s.data) + ', <b>' + fra(s.mancano) + '</b></div>' +
    (s.chi ? '<div style="font-size:16px;margin-top:8px;color:#25384d">Dalla tua rubrica: <a href="' + SITO + '/profilo-impresa?id=' + Number(s.chi.id) + '" style="font-weight:700;color:#0a2a4d">' + esc(s.chi.nome) + '</a></div>' : '') +
    '</td></tr></table></td></tr>').join('') + '</table>';
  return {
    oggetto: una ? l[0].titolo + (l[0].documento ? ': scade ' : ': ') + fra(l[0].mancano) : l.length + ' ' + g,
    html: mailAvvisi({
      titolo: una ? (l[0].documento ? 'Un documento che scade' : 'Una scadenza della tua casa') : g === 'documenti che scadono' ? 'I documenti che scadono' : g === 'scadenze' ? 'Le tue scadenze' : 'Le scadenze della tua casa',
      sub: (nome ? 'Ciao ' + esc(nome) + ', c' : 'C') + 'i avevi chiesto di ricordartelo.',
      corpo, cta: { url: SITO + PAGINA, testo: 'Apri La mia casa &rarr;' },
      sotto: 'Ricevi questa email perché hai messo queste scadenze in «La mia casa». Per spegnerle apri La mia casa e premi «Spegni le email».'
    })
  };
}
function avviso(l) {
  return { titolo: l.length === 1 ? l[0].titolo : l.length + ' ' + gruppo(l), testo: l.length === 1 ? (l[0].documento ? 'Scade ' : 'Entro ') + il(l[0].data) + ', ' + fra(l[0].mancano) + (l[0].documento ? '.' : '. Tocca per vedere chi chiamare.') : l.map(s => s.titolo).join(' · ').slice(0, 180),
    url: PAGINA, tag: 'casa', icona: '/img/app/trovaimpresa-192.png', ttl: 43200 };
}

/* «Foto e PDF» (sql/2026-12-26-cliente-file.sql): via i file rimasti senza padrone o caricati a meta', dopo un giorno.
   Se non riesce, gli avvisi sono gia' partiti: ci riprova il giro dopo. */
async function pulizie(sb) {
  try {
    const { data, error } = await sb.rpc('casa_file_orfani', { _quanti: 200 });
    if (error) throw error;
    if (data && data.length) { const r = await sb.storage.from('casa-cliente').remove(data); if (r.error) throw r.error; }
    const m = await sb.rpc('casa_file_mezzi_togli'); if (m.error) throw m.error;
    return (data || []).length;
  } catch (e) { console.error('[casa-avvisi] pulizie:', e.message); return -1; }
}

async function handler() {
  const { SUPABASE_URL, SUPABASE_SERVICE_KEY, RESEND_API_KEY } = process.env;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY || !RESEND_API_KEY) { console.error('[casa-avvisi] variabili di ambiente mancanti'); return { statusCode: 500 }; }
  const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, { auth: { persistSession: false } });
  const fine = Date.now() + 18000; let email = 0, telefoni = 0, saltate = 0;
  try {
    while (Date.now() < fine) {
      const { data, error } = await sb.rpc('casa_avvisi_prendi', { _quanti: 15 });
      if (error) throw error;
      if (!data || !data.length) break;
      const persone = new Map();
      for (const s of data) { if (!persone.has(s.user_id)) persone.set(s.user_id, []); persone.get(s.user_id).push(s); }
      let guasto = false;
      for (const [uid, l] of persone) {
        if (l[0].email) {
          try { const m = mail(l[0].nome, l); if (Date.now() > fine + 5000) throw new Error('tempo finito'); await invia(RESEND_API_KEY, l[0].email, m.oggetto, m.html); email++; }
          catch (e) {
            console.error('[casa-avvisi] email non partita:', e.message); guasto = true; saltate += l.length;
            for (const s of l) await sb.rpc('casa_avvisi_lascia', { _id: s.id, _tappa: s.tappa });
            continue;
          }
        }
        telefoni += await avvisaTelefoni(sb, uid, 'casa', avviso(l));
      }
      if (guasto) break;   // Resend non risponde: ci riprova il giro dopo, senza girare a vuoto
    }
    const puliti = await pulizie(sb);
    console.log('[casa-avvisi]', { email, telefoni, saltate, puliti });
    return { statusCode: 200 };
  } catch (e) { console.error('[casa-avvisi]', e); return { statusCode: 500 }; }
}
exports.handler = schedule('10 7,8,9 * * *', handler);
exports._interno = { mail, avviso, handler, pulizie };
