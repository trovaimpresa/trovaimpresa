// netlify/functions/lib/meteo-cantieri.js — 20 dic 2026
//
// L'avviso meteo dei cantieri per l'EMAIL DEL MATTINO (promemoria-mattina.js).
// Le regole sono le stesse del Riepilogo: js/meteo-regole.js (un posto solo).
//
// ⛔ Decisione di Alessio (20 dic 2026): il meteo entra SOLO nella mail che
//    parte gia'. Da solo NON fa partire nessuna email (quota Resend).
// ⛔ Non deve mai far cadere l'email: ogni errore -> lista vuota.
// ⛔ La function ha poco tempo: ogni chiamata ha 4 secondi, e le previsioni
//    dello stesso posto si chiedono una volta sola per giro (CACHE).

const R = require('../../../js/meteo-regole.js');

const CACHE_PREV = new Map();   // "lat,lon" -> risposta Open-Meteo
const CACHE_CITTA = new Map();  // "rieti"   -> {lat,lon} | null
// 21 dic 2026: il conto del giro, scritto una volta alla fine nel registro
// di Netlify (scriviRegistro), per sapere se il meteo da Netlify arriva.
const CONTO = { utenti: 0, posti: 0, openMeteo: 0, wttr: 0, falliti: 0, conAvviso: 0, errori: [] };
function _errore(dove, e) { if (CONTO.errori.length < 5) CONTO.errori.push(dove + ': ' + (e && e.message || e)); }

async function _json(url) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), 4000);
  try {
    const r = await fetch(url, { signal: c.signal });
    if (!r.ok) throw new Error('meteo ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}

/* -> righe già pronte per riga() dell'email: [{tit, sotto, ev, col}] */
async function meteoPerUtente(sb, uid, oggiISO, pro) {
  try {
    const [qL, qA] = await Promise.all([
      sb.from('gest_lavori').select('id, descrizione, dove, stato, dove_lat, dove_lon, eliminato_il')
        .eq('user_id', uid).neq('stato', 'fatto').is('eliminato_il', null).limit(300),
      sb.from('gest_azienda').select('citta').eq('user_id', uid).maybeSingle()
    ]);
    if (qL.error) return [];
    const posti = R.raggruppa(qL.data || [], qA && qA.data);
    CONTO.utenti++;
    if (!posti.length) return [];
    CONTO.posti += posti.length;

    for (const p of posti) {
      if (p.lat != null) continue;
      const k = String(p.nome).toLowerCase();
      if (!CACHE_CITTA.has(k)) {
        let v = null;
        try { const g = await _json(R.urlCitta(p.nome)); const x = g && g.results && g.results[0]; if (x) v = { lat: x.latitude, lon: x.longitude }; } catch (e) { _errore('citta ' + p.nome, e); }
        CACHE_CITTA.set(k, v);
      }
      const v = CACHE_CITTA.get(k);
      if (v) { p.lat = v.lat; p.lon = v.lon; }
    }
    const buoni = posti.slice(0, 20);
    const chiave = p => p.lat != null ? (+p.lat).toFixed(1) + ',' + (+p.lon).toFixed(1) : 'citta:' + String(p.nome).toLowerCase();
    const mancano = buoni.filter(p => p.lat != null && !CACHE_PREV.has(chiave(p)));
    if (mancano.length) {
      try {
        const j = await _json(R.urlPrevisione(mancano));
        if (j && j.error) throw new Error(j.reason);
        const lista = Array.isArray(j) ? j : [j];
        mancano.forEach((p, i) => CACHE_PREV.set(chiave(p), lista[i]));
        CONTO.openMeteo += mancano.length;
      } catch (e) { _errore('open-meteo', e); /* si passa alla seconda fonte qui sotto */ }
    }
    // seconda fonte: wttr.in, un posto alla volta (anche per chi non ha coordinate)
    for (const p of buoni) {
      if (CACHE_PREV.has(chiave(p))) continue;
      let v = null;
      try { v = R.daWttr(await _json(p.lat != null ? R.urlWttr(p.lat, p.lon) : R.urlWttrCitta(p.nome))); CONTO.wttr++; }
      catch (e) { _errore('wttr ' + p.nome, e); CONTO.falliti++; }
      CACHE_PREV.set(chiave(p), v);
    }
    buoni.forEach(p => { p.previsione = R.leggiPrevisione(CACHE_PREV.get(chiave(p)), oggiISO); });
    const righe = R.righe(buoni, pro);
    if (righe.length) CONTO.conAvviso++;
    return righe.slice(0, 4).map(r => ({
      tit: r.icona + ' ' + r.titolo,
      /* l'email si legge quasi sempre dal telefono: primo nome + «e altri N» */
      sotto: r.lavori[0] + (r.lavori.length > 1 ? ' · e ' + (r.lavori.length === 2 ? 'un altro' : 'altri ' + (r.lavori.length - 1)) : ''),
      ev: r.dett,
      col: '#0066ff'
    }));
  } catch (e) {
    _errore('generale', e);
    console.warn('[meteo email]', e.message);
    return [];
  }
}

/* Una riga sola nel registro di Netlify alla fine del giro, es.:
   [meteo email] utenti 11 · posti 9 · open-meteo 6 · wttr 3 · falliti 0 · con avviso 2 */
function scriviRegistro() {
  if (!CONTO.utenti) return;
  console.log('[meteo email] utenti ' + CONTO.utenti + ' · posti ' + CONTO.posti + ' · open-meteo ' + CONTO.openMeteo
    + ' · wttr ' + CONTO.wttr + ' · falliti ' + CONTO.falliti + ' · con avviso ' + CONTO.conAvviso
    + (CONTO.errori.length ? ' · errori: ' + CONTO.errori.join(' | ') : ''));
}

module.exports = { meteoPerUtente, scriviRegistro };
