/* 26 dic 2026 — L'APPUNTAMENTO: i promemoria (le mosse stanno in appuntamento.js)
   - il GIORNO PRIMA: email al cliente e all'impresa, e l'avviso sul telefono dell'impresa.
     Non a chi l'ha appena fissato (meno di 3 ore fa): ha gia' l'email in mano.
   - il cliente NON HA RISPOSTO da un giorno: un'email sola, a lui. Se il giorno passa, la
     proposta scade da sola (vivo() in lib/appuntamenti.js): qui non si scrive niente.
   Tre giri al giorno, cosi' un'email non partita ci riprova. Una volta sola per appuntamento
   (email_una_volta: la chiave ha dentro giorno e ora, se si sposta riparte).
   ⛔ Le due righe vanno insieme: l'import di `schedule` e `exports.handler = schedule(...)`. */
const { schedule } = require('@netlify/functions');
const { createClient } = require('@supabase/supabase-js');
const giro = require('./lib/giro-richieste');
const ap = require('./lib/appuntamenti');
const { unaVolta } = require('./lib/una-volta');
const { avvisaTelefoni } = require('./lib/push-avvisi');
const TAPPA_MS = 18000;

async function handler() {
  const sb = createClient(process.env.SUPABASE_URL || 'https://nacvrsgkyfavykxjxszu.supabase.co', process.env.SUPABASE_SERVICE_KEY);
  const oggi = ap.roma().giorno, domani = ap.piuGiorni(oggi, 1), ora = Date.now(), fine = ora + TAPPA_MS;
  let domaniN = 0, solleciti = 0, guasti = 0;
  /* prende la chiave PRIMA di mandare; se l'email non parte la rimette */
  const una = async (chiave, dest, e) => {
    if (!dest || !await unaVolta(sb, chiave)) return false;
    const ok = await giro.mandaEmail(String(dest).trim(), e.oggetto, e.html).catch(() => false);
    if (!ok) { guasti++; await sb.from('email_una_volta').delete().eq('chiave', chiave); }
    return ok;
  };
  for (const tab of ['preventivi', 'incarichi_richieste']) {
    for (const stato of ['fissato', 'proposto']) {
      let q = sb.from(tab).select('*').filter('appuntamento->>stato', 'eq', stato);
      q = stato === 'fissato' ? q.filter('appuntamento->>giorno', 'eq', domani) : q.filter('appuntamento->>giorno', 'gte', oggi);
      const { data, error } = await q.limit(500);
      if (error) { console.error('[appuntamenti-promemoria]', tab, error.message); continue; }
      for (const r of data || []) {
        if (Date.now() > fine) break;
        const c = giro.campi(tab, r), a = c.app, da = ora - new Date(a.il).getTime();
        if (da < (stato === 'fissato' ? 3 : 24) * 36e5) continue;
        const imp = await giro.impresaDi(sb, c.impresaId);
        if (!imp) continue;
        const k = 'appuntamento:' + tab + ':' + c.id + ':' + a.giorno + ' ' + a.ora + ':';
        if (stato === 'proposto') { if (await una(k + 'sollecito', c.email, ap.email('sollecito', c, imp, a).cliente)) solleciti++; continue; }
        const m = ap.email('domani', c, imp, a);
        if (await una(k + 'domani:cliente', c.email, m.cliente)) domaniN++;
        if (await una(k + 'domani:impresa', imp.email, m.impresa)) {
          domaniN++;
          if (imp.user_id) await avvisaTelefoni(sb, imp.user_id, 'richieste', ap.avviso('domani', c, imp, a));
        }
      }
    }
  }
  console.log('[appuntamenti-promemoria]', { domani: domaniN, solleciti, guasti });
  return { statusCode: 200 };
}
exports.handler = schedule('20 8,12,16 * * *', handler);
exports._giro = handler; /* per le prove */
