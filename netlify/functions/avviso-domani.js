// =====================================================================
// 23 dicembre 2026 — «DOMANI»: la sera alle 19 la squadra sa dove va domani
// Ogni sera, domenica compresa (c'e' il lunedi'). Per ogni persona che usa
// l'app e domani ha un lavoro da fare (gest_compiti) o un lavoro dato alla
// vecchia maniera (gest_lavori.operatore_id): UN avviso solo, che apre
// «Cantiere → Domani». Chi non ha niente non riceve niente.
// Netlify conta in ora UTC: parte alle 17 e alle 18, lavora solo quella che in
// Italia sono le 19. Una volta sola per persona e giorno (gest_avvisi_squadra).
// Vale l'interruttore «Avvisi» dell'app (gest_avvisi_sera.squadra).
// =====================================================================
const { schedule } = require('@netlify/functions');
const { createClient } = require('@supabase/supabase-js');
const { avvisaTelefoni } = require('./lib/push-avvisi');

const taglia = (t, n) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trim() + '…' : s; };
const vedeLavori = p => !(p && typeof p === 'object' && Object.keys(p).length) || p.lavori === true;
const oraRoma = d => +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: '2-digit', hourCycle: 'h23' }).format(d);
function domaniRoma(d) {
  const x = new Date(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(d) + 'T12:00:00Z');
  x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10);
}
/* tutte le righe, mille alla volta */
async function tutte(fai) {
  const out = [];
  for (let i = 0; i < 50; i++) {
    const x = await fai().order('id').range(i * 1000, i * 1000 + 999);
    if (x.error) throw new Error(x.error.message);
    out.push(...(x.data || []));
    if ((x.data || []).length < 1000) break;
  }
  return out;
}

async function giro(sb, adesso) {
  if (oraRoma(adesso) !== 19) return { saltato: true };
  const g = domaniRoma(adesso);
  const C = await tutte(() => sb.from('gest_compiti').select('id,user_id,lavoro_id,testo,persone').eq('giorno', g).neq('stato', 'finito').is('eliminato_il', null));
  const V = await tutte(() => sb.from('gest_lavori').select('id,user_id,operatore_id,descrizione,dove').eq('data_prevista', g).neq('stato', 'fatto').not('operatore_id', 'is', null).is('eliminato_il', null));
  const lav = {}; V.forEach(l => { lav[l.id] = l; });
  const manca = [...new Set(C.map(c => c.lavoro_id))].filter(i => !lav[i]);
  for (let i = 0; i < manca.length; i += 200) {
    const x = await sb.from('gest_lavori').select('id,user_id,descrizione,dove').in('id', manca.slice(i, i + 200)).is('eliminato_il', null);
    if (x.error) throw new Error(x.error.message);
    (x.data || []).forEach(l => { lav[l.id] = l; });
  }
  /* persona -> cantieri e cose da fare */
  const P = new Map();
  const metti = (impresa, op, l, testo) => {
    const k = impresa + '|' + op; if (!P.has(k)) P.set(k, { impresa, op, posti: [], cose: [] });
    const p = P.get(k), n = taglia(l.descrizione || l.dove, 60) || 'Cantiere';
    if (!p.posti.includes(n)) p.posti.push(n); if (testo) p.cose.push(taglia(testo, 60));
  };
  const conCose = new Set();
  C.forEach(c => { const l = lav[c.lavoro_id]; if (!l) return; conCose.add(c.lavoro_id); (c.persone || []).forEach(op => metti(c.user_id, op, l, c.testo)); });
  V.forEach(l => { if (!conCose.has(l.id)) metti(l.user_id, l.operatore_id, l, ''); });
  let mandati = 0, persone = 0;
  /* chi domani non lavora non riceve il lavoro di domani (ferie e permesso dopo il si', malattia subito) */
  try {
    const NL = await tutte(() => sb.from('gest_non_lavoro').select('id,user_id,operatore_id,tipo,stato').contains('giorni', [g]).eq('mezza', false).in('stato', ['attesa', 'si']));
    NL.forEach(x => { if (x.stato === 'si' || x.tipo === 'malattia') P.delete(x.user_id + '|' + x.operatore_id); });
  } catch (e) { console.error('avviso-domani, non lavoro:', e.message); }
  const K = [...P.values()];
  for (let i = 0; i < K.length; i += 10) await Promise.all(K.slice(i, i + 10).map(async p => {
    try {
      const m = await sb.from('gest_membri').select('membro_id,permessi').eq('impresa_id', p.impresa).eq('operatore_id', p.op).eq('stato', 'attivo').limit(1);
      const u = m.data && m.data[0]; if (!u || !u.membro_id || !vedeLavori(u.permessi)) return;
      const una = await sb.from('gest_avvisi_squadra').insert({ chiave: 'd:' + p.impresa + ':' + p.op + ':' + g }); if (una.error) return;
      persone++;
      const cose = p.cose.length > 3 ? p.cose.slice(0, 2).concat('e altri ' + (p.cose.length - 2)) : p.cose;
      const n = await avvisaTelefoni(sb, u.membro_id, 'squadra', {
        titolo: 'Domani: ' + (p.posti.length > 2 ? p.posti.length + ' cantieri' : p.posti.join(' e ')),
        testo: cose.join('\n') || 'Tocca per vedere', url: '/gestionale-operatore.html?cantiere=domani', tag: 'domani', ttl: 36000 });
      mandati += n;
    } catch (e) { console.error('avviso-domani:', e.message); }
  }));
  return { persone, mandati };
}

exports.handler = schedule('0 17,18 * * *', async () => {
  const URL = process.env.SUPABASE_URL, KEY = process.env.SUPABASE_SERVICE_KEY;
  if (!URL || !KEY) return { statusCode: 500, body: 'config' };
  try { const x = await giro(createClient(URL, KEY), new Date()); console.log('avviso-domani', x); return { statusCode: 200, body: JSON.stringify(x) }; }
  catch (e) { console.error('avviso-domani:', e.message); return { statusCode: 500, body: 'errore' }; }
});
exports._prova = { giro, domaniRoma };
