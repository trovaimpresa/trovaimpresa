/* 26 dic 2026 — L'APPUNTAMENTO fra impresa e cliente (ok di Alessio su schema e foto)
   L'impresa propone giorno e ora, il cliente dice «Va bene» (e scrive l'indirizzo) oppure
   «Non posso» (un altro giorno, mattina o pomeriggio: l'ora la sceglie l'impresa).
   POST dall'IMPRESA, col suo gettone (Authorization: Bearer):
     { tab, id, a:'proponi', giorno, ora }   nuova proposta, o «Sposta»: il cliente deve ridire di si'
     { tab, id, a:'annulla' }
   POST dal CLIENTE, col codice della sua pagina (richiesta.html?t=...):
     { t, a:'va_bene', giorno, ora, dove }   giorno e ora che sta guardando: se intanto sono cambiati, no
     { t, a:'altro', giorno, quando }        «Non posso» e «Sposta»
     { t, a:'annulla' }
   A ogni mossa parte un'email a tutti e due; all'impresa anche l'avviso sul telefono, se e' il
   cliente a muovere. Il sollecito e il «domani» li manda appuntamenti-promemoria.js.
   ⛔ Niente si conferma aprendo un link: i programmi di posta aprono i link da soli. Serve il tocco.
   ⛔ `appuntamento` la scrive solo questa function (sql/2026-12-26-appuntamento.sql). */
const { createClient } = require('@supabase/supabase-js');
const giro = require('./lib/giro-richieste');
const ap = require('./lib/appuntamenti');
const haLink = require('./lib/niente-link');
const { avvisaTelefoni } = require('./lib/push-avvisi');

const H = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };
const out = (code, obj) => ({ statusCode: code, headers: H, body: JSON.stringify(obj) });
const TABELLE = { preventivi: /^\d{1,15}$/, incarichi_richieste: /^[0-9a-f-]{36}$/i };
const MOSSE = { impresa: ['proponi', 'annulla'], cliente: ['va_bene', 'altro', 'annulla'] };
const TETTO = 12;   /* mosse al giorno su una richiesta: ognuna sono due email */
const CAMBIATO = 'Intanto è cambiato qualcosa. Ricarica la pagina e guarda di nuovo.';

/* il giorno (e l'ora) che arrivano dal browser: null se vanno bene, se no la frase da dire */
function noGiorno(g, o) {
  const r = ap.roma();
  if (!ap.giornoVero(g)) return 'Scegli il giorno.';
  if (o !== undefined && !ap.oraVera(o)) return 'Scegli l’ora.';
  if (g < r.giorno || (g === r.giorno && o !== undefined && o <= r.ora)) return 'Questo giorno è già passato: scegline un altro.';
  if (g > ap.piuGiorni(r.giorno, 365)) return 'È troppo lontano: scegli un giorno entro un anno.';
  return null;
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return out(405, { error: 'Metodo non consentito' });
  if (!process.env.SUPABASE_SERVICE_KEY) return out(500, { error: 'Configurazione mancante' });
  let b; try { b = JSON.parse(event.body || '{}') || {}; } catch { return out(400, { error: 'Dati non validi' }); }
  const chi = b.t ? 'cliente' : 'impresa', a = String(b.a || '');
  if (!MOSSE[chi].includes(a)) return out(400, { error: 'Dati non validi' });
  const sb = createClient(process.env.SUPABASE_URL || 'https://nacvrsgkyfavykxjxszu.supabase.co', process.env.SUPABASE_SERVICE_KEY);
  try {
    let c, imp;
    if (chi === 'cliente') {
      c = await giro.daToken(sb, b.t);
      if (!c) return out(404, { error: 'Link non valido' });
      imp = await giro.impresaDi(sb, c.impresaId);
      if (!imp) return out(404, { error: 'Questa impresa non è più su TrovaImpresa.' });
    } else {
      const tab = String(b.tab || ''), id = String(b.id || ''), h = event.headers || {};
      if (!Object.prototype.hasOwnProperty.call(TABELLE, tab) || !TABELLE[tab].test(id)) return out(400, { error: 'Dati non validi' });
      const token = String(h.authorization || h.Authorization || '').replace(/^Bearer\s+/i, '').trim();
      const { data: u } = token ? await sb.auth.getUser(token) : {};
      if (!u || !u.user) return out(401, { error: 'Rientra nel pannello e riprova.' });
      const { data: r } = await sb.from(tab).select('*').eq('id', id).maybeSingle();
      if (!r) return out(404, { error: 'Richiesta non trovata: forse il cliente l’ha annullata.' });
      c = giro.campi(tab, r);
      imp = await giro.impresaDi(sb, c.impresaId);
      if (!imp || String(imp.user_id) !== String(u.user.id)) return out(403, { error: 'Questa richiesta non è tua.' });
      if (a === 'proponi' && !c.email) return out(400, { error: 'Il cliente non ha lasciato l’email: chiamalo per fissare il giorno.' });
    }

    const prima = c.app, vivo = ap.vivo(prima), oggi = ap.roma().giorno;
    const nuovo = { da: chi, il: new Date().toISOString(), oggi, n: prima && prima.oggi === oggi ? (prima.n || 0) + 1 : 1 };
    if (nuovo.n > TETTO) return out(429, { error: 'Troppi cambi per oggi. Scrivetevi un messaggio, o riprova domani.' });
    const dove = prima && prima.dove ? { dove: prima.dove } : {};

    if (a === 'proponi') {
      const giorno = String(b.giorno || ''), ora = String(b.ora || ''), no = noGiorno(giorno, ora);
      if (no) return out(400, { error: no });
      if (vivo && prima.stato !== 'altro_giorno' && prima.giorno === giorno && prima.ora === ora) return out(409, { error: 'È lo stesso giorno e la stessa ora di prima.' });
      Object.assign(nuovo, dove, { stato: 'proposto', giorno, ora });
    } else {
      if (!vivo) return out(409, { error: 'Non c’è più un appuntamento da cambiare. Ricarica la pagina.' });
      Object.assign(nuovo, dove, { giorno: prima.giorno, ora: prima.ora });
      if (a === 'annulla') nuovo.stato = 'annullato';
      if (a === 'altro') {
        const giorno = String(b.giorno || ''), quando = String(b.quando || ''), no = noGiorno(giorno);
        if (no) return out(400, { error: no });
        if (!['mattina', 'pomeriggio'].includes(quando)) return out(400, { error: 'Scegli mattina o pomeriggio.' });
        Object.assign(nuovo, { stato: 'altro_giorno', vuole: { giorno, quando } });
      }
      if (a === 'va_bene') {
        if (prima.stato !== 'proposto' || b.giorno !== prima.giorno || b.ora !== prima.ora) return out(409, { error: CAMBIATO });
        const via = String(b.dove || '').replace(/\s+/g, ' ').trim().slice(0, 200);
        if (via.length < 5 && !(ap.studioDi(c, imp) && !via)) return out(400, { error: 'Scrivi l’indirizzo.' });
        if (haLink(via)) return out(400, { error: 'Scrivi solo l’indirizzo, senza link.' });
        nuovo.stato = 'fissato';
        if (via) nuovo.dove = via; else delete nuovo.dove;
      }
    }

    /* solo se nessuno ha mosso nel frattempo */
    const agg = { appuntamento: nuovo };
    if (a === 'proponi') {   /* proporre un giorno E' rispondere: niente «non ti ha risposto» al cliente */
      agg.esito = null; agg.esito_il = null;
      if (!c.risposta_at) {
        agg.risposta_at = nuovo.il;
        if (!['preventivo', 'chiusa'].includes(c.stato)) agg.stato = c.tab === 'preventivi' ? 'risposto' : 'risposta_inviata';
      }
      if (!c.visto_il) agg.visto_il = nuovo.il;
    }
    let q = sb.from(c.tab).update(agg).eq('id', c.id);
    q = prima ? q.filter('appuntamento->>il', 'eq', prima.il) : q.is('appuntamento', null);
    const { data: ok, error } = await q.select('id');
    if (error) throw error;
    if (!ok || !ok.length) return out(409, { error: CAMBIATO });

    const m = ap.email(a, c, imp, nuovo, prima), manda = async (dest, e) => {
      try { return !!(dest && e) && await giro.mandaEmail(String(dest).trim(), e.oggetto, e.html); } catch (x) { console.error('[appuntamento] email:', x.message); return false; }
    };
    const [alCliente, allImpresa] = await Promise.all([manda(c.email, m.cliente), manda(imp.email, m.impresa),
      chi === 'cliente' && imp.user_id ? avvisaTelefoni(sb, imp.user_id, 'richieste', ap.avviso(a, c, imp, nuovo)) : 0]);
    return out(200, { ok: true, appuntamento: nuovo, avvisato: chi === 'impresa' ? alCliente : allImpresa });
  } catch (e) {
    console.error('[appuntamento]', e.message);
    return out(500, { error: 'Qualcosa non ha funzionato. Riprova.' });
  }
};
