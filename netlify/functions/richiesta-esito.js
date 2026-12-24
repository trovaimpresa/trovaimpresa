/* 24 dic 2026 — «CI HO PARLATO» / «NON POSSO» (ok di Alessio sulla foto)
   POST { tab, id, esito } con il gettone di chi e' entrato (Authorization: Bearer)
     esito = 'parlato'   -> l'ha sentito al telefono: niente «non ti ha risposto» al cliente
             'non_posso' -> al cliente parte UNA email: non può, ed ecco altre imprese
             'riapri'    -> toglie l'esito (tasto «Cambia»)
   ⛔ Si tocca solo una richiesta arrivata alla PROPRIA scheda.
   ⛔ I dati del cliente non vanno a nessuna delle altre imprese: le sceglie lui.
   L'email non parte se la richiesta e' vecchia (14 giorni) o di prima del giro
   nuovo (arrivata_inviata_at vuoto), e mai due volte (non_posso_avviso_at).
   Le altre imprese ci sono solo se il cliente non le ha gia' avute
   (alternative_inviate_at): dai siti delle imprese nasce gia' pieno, apposta. */
const { createClient } = require('@supabase/supabase-js');
const giro = require('./lib/giro-richieste');

const H = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const out = (code, obj) => ({ statusCode: code, headers: H, body: JSON.stringify(obj) });
const TABELLE = { preventivi: /^\d{1,15}$/, incarichi_richieste: /^[0-9a-f-]{36}$/i };
const MAX_GIORNI = 14;

function emailNonPosso(c, imp, altre, conAltre) {
  const nImp = giro.nomeImpresa(imp);
  const corpo = '<p>Ciao <b>' + giro.esc(giro.primoNome(c.nome)) + '</b>,</p><p><b>' + giro.esc(nImp)
    + '</b> ha letto la tua richiesta' + (c.lavoro ? ' «' + giro.esc(c.lavoro) + '»' : '') + ', ma questa volta non può seguire il lavoro.</p>'
    + (altre.length
      ? '<p>Queste imprese lavorano vicino a te. <b>Scegli tu</b> a chi mandare la richiesta, senza riscriverla:</p>' + giro.schedeAltre(altre, c)
        + '<p style="font-size:15px;color:#5b6574">Non abbiamo dato i tuoi dati a queste imprese.</p>'
      : conAltre ? '<p>Nella tua zona per ora non ci sono altre imprese iscritte per questo lavoro. Puoi chiedere nel <b>Forum Edilizia</b>: rispondono le imprese di tutta Italia.</p>' : '');
  const forum = conAltre && !altre.length;
  return {
    oggetto: String(nImp).replace(/[<>]/g, '') + ' non può seguire il lavoro' + (altre.length ? ': ecco altre imprese vicino a te' : ''),
    html: giro.emailPagina(altre.length ? 'Ecco altre imprese vicino a te' : 'La risposta alla tua richiesta', corpo,
      forum ? 'Chiedi nel Forum Edilizia' : 'Vedi la tua richiesta', forum ? giro.SITO + '/forum' : giro.linkRichiesta(c.token), null, 'cliente')
  };
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return out(405, { error: 'Metodo non consentito' });
  if (!process.env.SUPABASE_SERVICE_KEY) return out(500, { error: 'Configurazione mancante' });
  let b; try { b = JSON.parse(event.body || '{}'); } catch { return out(400, { error: 'Dati non validi' }); }
  const tab = String(b.tab || ''), id = String(b.id || ''), esito = String(b.esito || '');
  if (!Object.prototype.hasOwnProperty.call(TABELLE, tab) || !TABELLE[tab].test(id) || !['parlato', 'non_posso', 'riapri'].includes(esito)) return out(400, { error: 'Dati non validi' });
  const h = event.headers || {};
  const token = String(h.authorization || h.Authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) return out(401, { error: 'Rientra nel pannello e riprova.' });
  const sb = createClient(process.env.SUPABASE_URL || 'https://nacvrsgkyfavykxjxszu.supabase.co', process.env.SUPABASE_SERVICE_KEY);
  try {
    const { data: chi } = await sb.auth.getUser(token);
    const user = chi && chi.user;
    if (!user) return out(401, { error: 'Rientra nel pannello e riprova.' });
    const { data: r } = await sb.from(tab).select('*').eq('id', id).maybeSingle();
    if (!r) return out(404, { error: 'Richiesta non trovata: forse il cliente l’ha annullata.' });
    const c = giro.campi(tab, r);
    const imp = await giro.impresaDi(sb, c.impresaId);
    if (!imp || String(imp.user_id) !== String(user.id)) return out(403, { error: 'Questa richiesta non è tua.' });
    const ora = new Date().toISOString();

    if (esito === 'riapri') {
      const { data, error } = await sb.from(tab).update({ esito: null, esito_il: null }).eq('id', id).select('id');
      if (error || !data || !data.length) return out(500, { error: 'Non sono riuscito a salvare. Riprova.' });
      return out(200, { ok: true, esito: null });
    }
    if (r.risposta_at) return out(409, { error: 'Hai già risposto a questa richiesta.' });

    const { data: ok, error } = await sb.from(tab).update({ esito, esito_il: ora, visto_il: r.visto_il || ora }).eq('id', id).select('id');
    if (error || !ok || !ok.length) return out(500, { error: 'Non sono riuscito a salvare. Riprova.' });
    /* «vista» anche per il gestionale e per i promemoria del mattino */
    if (tab === 'preventivi') {
      await sb.from('gest_dalsito').upsert({ user_id: user.id, preventivo_id: Number(id), stato: 'vista', letta_il: ora },
        { onConflict: 'user_id,preventivo_id', ignoreDuplicates: true });
    }

    let avvisato = !!r.non_posso_avviso_at;
    const vecchia = Date.now() - new Date(r.created_at).getTime() > MAX_GIORNI * 864e5;
    const prova = imp.is_test && !/^info@trovaimpresa\.com$/i.test(c.email);
    if (esito === 'non_posso' && !avvisato && c.email && r.arrivata_inviata_at && !vecchia && !prova) {
      /* gia' mandata a tutte quelle che si puo': niente altre proposte */
      const giaMandate = await giro.gruppo(sb, c);
      const conAltre = !r.alternative_inviate_at && giaMandate.length < giro.ALTRE_MAX;
      const presa = { non_posso_avviso_at: ora };
      if (conAltre) presa.alternative_inviate_at = ora;
      const { data: preso } = await sb.from(tab).update(presa).eq('id', id).is('non_posso_avviso_at', null).select('id');
      if (preso && preso.length) {
        const altre = conAltre ? await giro.alternative(sb, c, imp, 3, giaMandate) : [];
        const e = emailNonPosso(c, imp, altre, conAltre);
        avvisato = await giro.mandaEmail(c.email, e.oggetto, e.html);
        if (!avvisato) {
          const via = { non_posso_avviso_at: null };
          if (conAltre) via.alternative_inviate_at = null;
          await sb.from(tab).update(via).eq('id', id);
        }
      }
    }
    return out(200, { ok: true, esito, esito_il: ora, avvisato });
  } catch (e) {
    console.error('[richiesta-esito]', e.message);
    return out(500, { error: 'Qualcosa non ha funzionato. Riprova.' });
  }
};
exports._email = emailNonPosso; /* per l'anteprima */
