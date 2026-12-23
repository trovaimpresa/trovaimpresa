// =====================================================================
// 23 dicembre 2026 — «SUONA IL TELEFONO»: gli avvisi fra capo e squadra
// POST (gettone) { tipo:'messaggio'|'lavoro'|'giornata'|'esito'|'compito'|'compito_fatto'|'manca'|'preso'|'non_lavoro'|'non_lavoro_esito', id } -> { mandati }
//   messaggio = una riga di gest_messaggi appena scritta: suona all'altra parte
//   lavoro    = il capo ha dato un lavoro (gest_lavori.operatore_id)
//   giornata  = l'operaio ha mandato giornata o spese (gest_giornate_proposte),
//               o ha corretto e rimandato quella che il capo aveva scartato
//   esito     = il capo ha approvato o scartato: suona all'operaio. Approvate
//               di fila = UN suono e un avviso solo («3 giornate»)
//   compito   = «Cantiere»: il capo ha mandato o cambiato un lavoro da fare
//               (gest_compiti): suona a ogni persona scelta
//   compito_fatto = l'operaio ha segnato iniziato (muto) o finito: al capo
//   manca     = «Manca materiale»: l'operaio ha mandato delle righe
//               (gest_materiale_manca). Mandate insieme = UN avviso. «Serve
//               subito» suona anche se ne e' appena arrivata un'altra
//   non_lavoro = l'operaio chiede ferie o permesso, o e' in malattia
//               (gest_non_lavoro): al capo
//   non_lavoro_esito = il capo ha risposto: all'operaio
//   preso     = il capo ha toccato «Preso»: all'operaio. Di fila = un suono
// ⛔ Dal browser arriva SOLO l'id. Chi scrive lo dice il gettone; a chi va e
//    cosa c'e' scritto lo dice il database. Si avvisa solo per cose appena
//    nate (3 minuti), una volta sola ciascuna (gest_avvisi_squadra).
// ⛔ Messaggi di fila = UN suono: se l'altro ne ha gia' uno non letto degli
//    ultimi 10 minuti, l'avviso si aggiorna in silenzio. Dalle 21 alle 6 (ora
//    italiana) arriva sempre in silenzio.
// Il telefono si accende in js/avvisi-squadra.js (gest_avvisi_sera.squadra).
// =====================================================================
const { createClient } = require('@supabase/supabase-js');
const { avvisaTelefoni } = require('./lib/push-avvisi');

const FRESCO = 3 * 60000, FILA = 10 * 60000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const r = (c, b) => ({ statusCode: c, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, body: JSON.stringify(b) });
const taglia = (t, n) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trim() + '…' : s; };

function oraRoma(d) { return +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: '2-digit', hourCycle: 'h23' }).format(d); }
function minutiDaMezzanotte(d) {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d).split(':');
  return +p[0] * 60 + +p[1];
}
const notte = d => { const h = oraRoma(d); return h >= 21 || h < 6; };
/* da quando guardare i messaggi non letti: 10 minuti, ma mai prima delle 6 (quelli della notte non hanno suonato) */
function inizioFila(d) {
  const dalle6 = (minutiDaMezzanotte(d) - 360) * 60000;
  return new Date(d.getTime() - (dalle6 >= 0 ? Math.min(FILA, dalle6) : FILA));
}
function giorno(s) {
  const t = new Date(String(s).slice(0, 10) + 'T12:00:00Z').toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  return t.charAt(0).toUpperCase() + t.slice(1);
}
/* «lun 28 dicembre – mer 30 dicembre»; piu' di 3 pezzi = quanti giorni e da quando */
function periodo(gg) {
  const g = (gg || []).slice().sort(), f = [], br = d => new Date(d + 'T12:00:00Z').toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC' });
  g.forEach(d => { const u = f[f.length - 1]; if (u && new Date(d + 'T12:00:00Z') - new Date(u[1] + 'T12:00:00Z') === 864e5) u[1] = d; else f.push([d, d]); });
  if (f.length > 3) return g.length + ' giorni, dal ' + br(g[0]);
  return f.map(u => u[0] === u[1] ? br(u[0]) : br(u[0]) + ' – ' + br(u[1])).join(', ');
}
/* 'oggi', 'domani' o il giorno, in Italia */
function giornoRoma(d) { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(d); }
function fraGiorni(d, n) { const x = new Date(giornoRoma(d) + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
function quandoE(s, d) { const g = String(s).slice(0, 10); return g === fraGiorni(d, 0) ? 'oggi' : g === fraGiorni(d, 1) ? 'domani' : giorno(g); }
const vedeLavori = p => !(p && typeof p === 'object' && Object.keys(p).length) || p.lavori === true;

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return r(405, { error: 'Metodo non ammesso.' });
  const URL = process.env.SUPABASE_URL, KEY = process.env.SUPABASE_SERVICE_KEY;
  if (!URL || !KEY) return r(500, { error: 'Configurazione server mancante.' });
  const h = event.headers || {};
  const gettone = String(h.authorization || h.Authorization || '').replace(/^Bearer\s+/i, '').trim();
  let b = {}; try { b = JSON.parse(event.body || '{}'); } catch (e) {}
  if (!UUID.test(String(b.id || ''))) return r(400, { error: 'Richiesta non valida.' });
  const sb = createClient(URL, KEY);
  try {
    const u = gettone ? await sb.auth.getUser(gettone) : { error: 1 };
    if (u.error || !u.data || !u.data.user) return r(401, { error: 'Accedi di nuovo.' });
    const io = u.data.user.id, adesso = new Date();
    const vecchio = s => !(adesso - new Date(s) < FRESCO);
    const leggi = async q => { const x = await q; if (x.error) throw new Error(x.error.message); return x.data; };

    /* la persona della squadra che usa l'app, col suo operatore_id */
    const membro = async (impresa, op) => {
      if (!op) return null;
      const m = await leggi(sb.from('gest_membri').select('membro_id,permessi').eq('impresa_id', impresa).eq('operatore_id', op).eq('stato', 'attivo').limit(1));
      return m && m[0] && m[0].membro_id ? m[0] : null;
    };
    const sonoIo = async impresa => {
      const m = await leggi(sb.from('gest_membri').select('operatore_id').eq('impresa_id', impresa).eq('membro_id', io).eq('stato', 'attivo').limit(1));
      return m && m[0] ? m[0] : null;
    };
    const nome = async op => {
      if (!op) return '';
      const o = await leggi(sb.from('gest_operatori').select('nome').eq('id', op).maybeSingle());
      return taglia((o && o.nome) || '', 40);
    };
    const studio = async impresa => {
      const i = await leggi(sb.from('imprese').select('tipo').eq('user_id', impresa).limit(1));
      return !!(i && i[0] && i[0].tipo === 'professionista');
    };

    let a = null, msg = null, chiave = '';
    /* una volta sola: la riga gia' presente (23505) ferma il doppione */
    const prima = async k => {
      const x = await sb.from('gest_avvisi_squadra').insert({ chiave: k });
      if (!x.error) return true;
      if (x.error.code === '23505') return false;
      throw new Error(x.error.message);
    };
    const cantiere = async (id, impresa) => {
      const l = await leggi(sb.from('gest_lavori').select('descrizione,dove,eliminato_il').eq('id', id).eq('user_id', impresa).maybeSingle());
      return l && !l.eliminato_il ? taglia(l.descrizione || l.dove, 60) || 'Cantiere' : '';
    };

    /* «Cantiere»: un lavoro da fare va a piu' persone, quindi ha la sua strada */
    if (b.tipo === 'compito') {
      const c = await leggi(sb.from('gest_compiti').select('id,user_id,lavoro_id,testo,giorno,persone,stato,created_at,modificato_il,eliminato_il').eq('id', b.id).maybeSingle());
      if (!c || c.user_id !== io) return r(403, { error: 'Non è un tuo lavoro.' });
      if (c.eliminato_il || c.stato === 'finito' || !(Math.abs(adesso - new Date(c.modificato_il)) < 36e5)) return r(200, { mandati: 0 });   /* l'ora la scrive il telefono del capo */
      const dove = await cantiere(c.lavoro_id, io); if (!dove) return r(200, { mandati: 0 });
      const st = await studio(io), nuovo = !vecchio(c.created_at), q = quandoE(c.giorno, adesso);
      let mandati = 0;
      for (const op of (c.persone || []).slice(0, 60)) {
        const p = await membro(io, op);
        if (!p || p.membro_id === io || !vedeLavori(p.permessi)) continue;
        if (!(await prima('k:' + c.id + ':' + op + ':' + c.modificato_il))) continue;
        const altri = await sb.from('gest_compiti').select('id', { count: 'exact', head: true }).eq('user_id', io).contains('persone', [op]).is('eliminato_il', null)
          .neq('id', c.id).gte('created_at', inizioFila(adesso).toISOString());
        mandati += await avvisaTelefoni(sb, p.membro_id, 'squadra', {
          titolo: nuovo ? (st ? 'Nuova cosa da fare dal titolare' : 'Nuovo lavoro dal capo') : (st ? 'Il titolare' : 'Il capo') + ' ha cambiato un lavoro',
          testo: q.charAt(0).toUpperCase() + q.slice(1) + ' · ' + dove + '\n' + taglia(c.testo, 110),
          url: '/gestionale-operatore.html?cantiere=' + c.id, tag: 'compito-' + c.id, ttl: 43200,
          muto: notte(adesso) || (!altri.error && (altri.count || 0) > 0) });
      }
      return r(200, { mandati });
    }

    if (b.tipo === 'messaggio') {
      const m = await leggi(sb.from('gest_messaggi').select('id,user_id,operatore_id,lavoro_id,autore,testo,allegati,eliminato_il,created_at').eq('id', b.id).maybeSingle());
      if (!m || m.eliminato_il || vecchio(m.created_at)) return r(200, { mandati: 0 });
      let lav = null;
      if (m.lavoro_id) lav = await leggi(sb.from('gest_lavori').select('operatore_id,user_id').eq('id', m.lavoro_id).eq('user_id', m.user_id).maybeSingle());
      const nAll = Array.isArray(m.allegati) ? m.allegati.length : 0;
      const testo = taglia(m.testo, 140) || (nAll === 1 ? 'Ti ha mandato un file' : 'Ti ha mandato ' + nAll + ' file');
      if (m.autore === 'titolare') {
        if (m.user_id !== io) return r(403, { error: 'Non è un tuo messaggio.' });
        const p = await membro(m.user_id, m.lavoro_id ? (lav && lav.operatore_id) : m.operatore_id);
        if (!p || (m.lavoro_id && !vedeLavori(p.permessi))) return r(200, { mandati: 0 });
        a = p.membro_id;
        msg = { titolo: (await studio(m.user_id) ? 'Il titolare' : 'Il capo') + ' ti ha scritto', testo, url: '/gestionale-operatore.html?' + (m.lavoro_id ? 'lavoro=' + m.lavoro_id : 'chat=1') };
      } else {
        const p = await sonoIo(m.user_id);
        if (!p || (m.operatore_id && m.operatore_id !== p.operatore_id)) return r(403, { error: 'Non è un tuo messaggio.' });
        a = m.user_id;
        msg = { titolo: (await nome(p.operatore_id) || 'La squadra') + ' ti ha scritto', testo, url: '/gestionale-app.html?' + (m.lavoro_id ? 'chatlavoro=' + m.lavoro_id : 'chat=' + p.operatore_id) };
      }
      let q = sb.from('gest_messaggi').select('id', { count: 'exact', head: true }).eq('user_id', m.user_id).eq('autore', m.autore)
        .is('letto_il', null).is('eliminato_il', null).neq('id', m.id).gte('created_at', inizioFila(adesso).toISOString());
      q = m.lavoro_id ? q.eq('lavoro_id', m.lavoro_id) : q.is('lavoro_id', null).eq('operatore_id', m.operatore_id);
      const prima = await q;
      msg.muto = !prima.error && (prima.count || 0) > 0;
      msg.tag = 'chat-' + (m.lavoro_id || m.operatore_id);
      chiave = 'm:' + m.id;
    } else if (b.tipo === 'lavoro') {
      const l = await leggi(sb.from('gest_lavori').select('id,user_id,operatore_id,cliente_id,descrizione,dove,stato,eliminato_il').eq('id', b.id).maybeSingle());
      if (!l || l.user_id !== io) return r(403, { error: 'Non è un tuo lavoro.' });
      if (!l.operatore_id || l.stato === 'fatto' || l.eliminato_il) return r(200, { mandati: 0 });
      const p = await membro(l.user_id, l.operatore_id);
      if (!p || !vedeLavori(p.permessi)) return r(200, { mandati: 0 });
      a = p.membro_id;
      msg = { titolo: await studio(l.user_id) ? 'Nuova pratica dal titolare' : 'Nuovo lavoro dal capo',
        testo: [taglia(l.descrizione, 90), taglia(l.dove, 70)].filter(Boolean).join(' · '), url: '/gestionale-operatore.html?lavoro=' + l.id, tag: 'lavoro-' + l.id };
      chiave = 'l:' + l.id + ':' + l.operatore_id + ':' + adesso.toISOString().slice(0, 10);
    } else if (b.tipo === 'giornata') {
      const g = await leggi(sb.from('gest_giornate_proposte').select('id,user_id,operatore_id,membro_id,data,stato,extra,creato_il,visto_il').eq('id', b.id).maybeSingle());
      if (!g || g.membro_id !== io) return r(403, { error: 'Non è una tua giornata.' });
      /* visto_il pieno e di nuovo «da vedere» = era scartata, l'operaio l'ha corretta e rimandata */
      const corretta = g.stato === 'da_vedere' && !!g.visto_il;
      if (g.stato !== 'da_vedere' || (!corretta && vecchio(g.creato_il))) return r(200, { mandati: 0 });
      const x = await leggi(sb.from('gest_giornate_proposte').select('id').eq('membro_id', io).eq('user_id', g.user_id).eq('creato_il', g.creato_il));
      const n = corretta ? 1 : (x || []).length || 1, spese = !!(g.extra && g.extra.solo_spese);
      a = g.user_id;
      msg = { titolo: (await nome(g.operatore_id) || 'La squadra') + (corretta ? ' ha corretto ' : ' ha mandato ') + (spese ? 'una spesa' : n > 1 ? n + ' giornate' : 'la giornata'),
        testo: n > 1 ? 'Da approvare' : giorno(g.data) + ' · da approvare', url: '/gestionale-app.html#giornate', tag: 'giornata-' + g.id };
      chiave = corretta ? 'c:' + g.id + ':' + g.visto_il : 'g:' + io + ':' + g.creato_il;
    } else if (b.tipo === 'esito') {
      const g = await leggi(sb.from('gest_giornate_proposte').select('id,user_id,membro_id,data,dove,stato,extra,visto_il').eq('id', b.id).maybeSingle());
      if (!g || g.user_id !== io) return r(403, { error: 'Non è una giornata della tua squadra.' });
      const si = g.stato === 'approvata';
      /* visto_il lo scrive il telefono del capo: un'ora di margine per gli orologi storti */
      if ((!si && g.stato !== 'scartata') || !g.membro_id || !(Math.abs(adesso - new Date(g.visto_il)) < 36e5)) return r(200, { mandati: 0 });
      const m = await leggi(sb.from('gest_membri').select('membro_id').eq('impresa_id', io).eq('membro_id', g.membro_id).eq('stato', 'attivo').limit(1));
      if (!m || !m[0]) return r(200, { mandati: 0 });
      const fila = await leggi(sb.from('gest_giornate_proposte').select('id,extra').eq('user_id', io).eq('membro_id', g.membro_id).eq('stato', g.stato)
        .gte('visto_il', inizioFila(adesso).toISOString()).neq('id', g.id).limit(100));
      const spesa = p => !!(p.extra && p.extra.solo_spese), n = (fila || []).length + 1, sp = (fila || []).filter(spesa).length + (spesa(g) ? 1 : 0);
      const chi = await studio(io) ? 'Il titolare' : 'Il capo', posto = [giorno(g.data), taglia(g.dove, 60)].filter(Boolean).join(' · ');
      a = g.membro_id;
      if (si) msg = n > 1
        ? { titolo: chi + ' ha approvato ' + (sp === n ? n + ' spese' : sp ? 'giornate e spese' : n + ' giornate'), testo: "L'ultima: " + posto.charAt(0).toLowerCase() + posto.slice(1), tag: 'approvate' }
        : { titolo: chi + ' ha approvato ' + (sp ? 'la spesa' : 'la giornata'), testo: posto, tag: 'approvate' };
      else { const perche = taglia(g.extra && g.extra.motivo, 160); msg = { titolo: chi + ' ha scartato ' + (spesa(g) ? 'la spesa' : 'la giornata'), testo: perche ? '«' + perche + '»\n' + posto : posto + '. Tocca per correggerla', tag: 'scartata-' + g.id }; }
      msg.muto = n > 1;
      msg.url = '/gestionale-operatore.html?giornata=' + String(g.data).slice(0, 10);
      chiave = 'e:' + g.id + ':' + g.visto_il;
    } else if (b.tipo === 'compito_fatto') {
      const c = await leggi(sb.from('gest_compiti').select('id,user_id,lavoro_id,testo,stato,iniziato_da,finito_da,segnato_il,eliminato_il').eq('id', b.id).maybeSingle());
      const p = c && await sonoIo(c.user_id), chi = c && (c.stato === 'finito' ? c.finito_da : c.iniziato_da);
      if (!p) return r(403, { error: 'Non è un tuo lavoro.' });
      if (c.eliminato_il || c.stato === 'da_fare' || !chi || chi !== p.operatore_id || vecchio(c.segnato_il)) return r(200, { mandati: 0 });
      const fin = c.stato === 'finito', dove = await cantiere(c.lavoro_id, c.user_id);
      const altri = fin ? await sb.from('gest_compiti').select('id', { count: 'exact', head: true }).eq('user_id', c.user_id).eq('stato', 'finito').eq('finito_da', chi)
        .neq('id', c.id).gte('segnato_il', inizioFila(adesso).toISOString()) : null;
      a = c.user_id;
      msg = { titolo: (await nome(chi) || 'La squadra') + (fin ? ' ha finito' : ' ha iniziato'), testo: taglia(c.testo, 110) + (dove ? '\n' + dove : ''), url: '/gestionale-app.html#cantiere', tag: 'compito-' + c.id,
        muto: !fin || (!altri.error && (altri.count || 0) > 0) };
      chiave = 's:' + c.id + ':' + c.stato + ':' + c.segnato_il;
    } else if (b.tipo === 'manca') {
      const x = await leggi(sb.from('gest_materiale_manca').select('id,user_id,lavoro_id,urgente,chiesto_da,operatore_id,arrivato_il,preso_il,eliminato_il').eq('id', b.id).maybeSingle());
      if (x && x.user_id === io && x.chiesto_da === io) return r(200, { mandati: 0 });   /* il capo che prova l'app dell'operaio */
      if (!x || x.chiesto_da !== io || !(await sonoIo(x.user_id))) return r(403, { error: 'Non è una tua richiesta.' });
      if (x.eliminato_il || x.preso_il || vecchio(x.arrivato_il)) return r(200, { mandati: 0 });
      /* le righe mandate insieme hanno la stessa ora del server */
      const L = await leggi(sb.from('gest_materiale_manca').select('testo').eq('user_id', x.user_id).eq('chiesto_da', io).eq('arrivato_il', x.arrivato_il).is('eliminato_il', null).limit(30));
      const altre = await sb.from('gest_materiale_manca').select('id', { count: 'exact', head: true }).eq('user_id', x.user_id).not('operatore_id', 'is', null)
        .neq('arrivato_il', x.arrivato_il).is('preso_il', null).is('eliminato_il', null).gte('arrivato_il', inizioFila(adesso).toISOString());
      const dove = x.lavoro_id ? await cantiere(x.lavoro_id, x.user_id) : '';
      a = x.user_id;
      msg = { titolo: (await nome(x.operatore_id) || 'La squadra') + ': ' + (x.urgente ? 'serve subito' : 'manca materiale'), testo: taglia((L || []).map(y => y.testo).join(', '), 140) + (dove ? '\n' + dove : ''),
        url: '/gestionale-app.html#materiale', tag: 'manca-' + x.id, muto: !x.urgente && !altre.error && (altre.count || 0) > 0 };
      chiave = 'n:' + io + ':' + x.arrivato_il;
    } else if (b.tipo === 'preso') {
      const x = await leggi(sb.from('gest_materiale_manca').select('id,user_id,testo,chiesto_da,preso_il,eliminato_il').eq('id', b.id).maybeSingle());
      if (!x || x.user_id !== io) return r(403, { error: 'Non è nella tua lista.' });
      /* preso_il lo scrive il telefono del capo: un'ora di margine per gli orologi storti */
      if (x.eliminato_il || !x.chiesto_da || !x.preso_il || !(Math.abs(adesso - new Date(x.preso_il)) < 36e5)) return r(200, { mandati: 0 });
      const m = await leggi(sb.from('gest_membri').select('membro_id,permessi').eq('impresa_id', io).eq('membro_id', x.chiesto_da).eq('stato', 'attivo').limit(1));
      if (!m || !m[0] || !vedeLavori(m[0].permessi)) return r(200, { mandati: 0 });
      const fila = await leggi(sb.from('gest_materiale_manca').select('testo').eq('user_id', io).eq('chiesto_da', x.chiesto_da).is('eliminato_il', null).neq('id', x.id)
        .gte('preso_il', inizioFila(adesso).toISOString()).limit(30));
      a = x.chiesto_da;
      msg = { titolo: 'Il capo ha preso il materiale', testo: taglia([x].concat(fila || []).map(y => y.testo).join(', '), 140), url: '/gestionale-operatore.html?materiale=1', tag: 'preso', muto: (fila || []).length > 0 };
      chiave = 'p:' + x.id + ':' + x.preso_il;
    } else if (b.tipo === 'non_lavoro' || b.tipo === 'non_lavoro_esito') {
      const x = await leggi(sb.from('gest_non_lavoro').select('id,user_id,operatore_id,membro_id,tipo,giorni,mezza,stato,motivo,arrivato_il,risposto_il').eq('id', b.id).maybeSingle());
      const chiede = b.tipo === 'non_lavoro', cosa = x && ({ ferie: 'Ferie', permesso: 'Permesso', malattia: 'Malattia' })[x.tipo];
      const quando = x && periodo(x.giorni) + (x.mezza ? ' · mezza giornata' : '');
      if (chiede) {
        if (!x || x.membro_id !== io || !(await sonoIo(x.user_id))) return r(403, { error: 'Non è una tua richiesta.' });
        if (x.stato !== 'attesa' || vecchio(x.arrivato_il)) return r(200, { mandati: 0 });
        a = x.user_id;
        msg = { titolo: (await nome(x.operatore_id) || 'La squadra') + (x.tipo === 'malattia' ? ' è in malattia' : x.tipo === 'ferie' ? ' chiede ferie' : ' chiede un permesso'), testo: quando, url: '/gestionale-app.html#giornate', tag: 'nonlavoro-' + x.id };
        chiave = 'v:' + x.id;
      } else {
        if (!x || x.user_id !== io) return r(403, { error: 'Non è della tua squadra.' });
        /* risposto_il lo scrive il telefono del capo: un'ora di margine per gli orologi storti */
        if (x.stato === 'attesa' || !x.risposto_il || !(Math.abs(adesso - new Date(x.risposto_il)) < 36e5)) return r(200, { mandati: 0 });
        const m = await leggi(sb.from('gest_membri').select('membro_id').eq('impresa_id', io).eq('membro_id', x.membro_id).eq('stato', 'attivo').limit(1));
        if (!m || !m[0]) return r(200, { mandati: 0 });
        const chi = await studio(io) ? 'Il titolare' : 'Il capo', perche = taglia(x.motivo, 160);
        a = x.membro_id;
        msg = { titolo: chi + (x.tipo === 'malattia' ? ' ha visto' : x.stato === 'si' ? ' ha detto sì' : ' ha detto no'), testo: (x.stato === 'no' && perche ? '«' + perche + '»\n' : '') + cosa + ' · ' + quando, url: '/gestionale-operatore.html?nonlavoro=1', tag: 'nonlavoro-' + x.id };
        chiave = 'w:' + x.id + ':' + x.risposto_il;
      }
    } else return r(400, { error: 'Richiesta non valida.' });

    if (!a || a === io) return r(200, { mandati: 0 });
    if (!(await prima(chiave))) return r(200, { mandati: 0, gia: true });
    if (notte(adesso)) msg.muto = true;
    msg.ttl = 43200;   /* in cantiere il campo puo' mancare per ore */
    const mandati = await avvisaTelefoni(sb, a, 'squadra', msg);
    try { await sb.from('gest_avvisi_squadra').delete().lt('creato_il', new Date(adesso - 3 * 864e5).toISOString()); } catch (e) {}
    return r(200, { mandati });
  } catch (e) {
    console.error('avviso-squadra:', e && e.message);
    return r(500, { error: 'Avviso non mandato.' });
  }
};
exports._prova = { periodo, notte, inizioFila, giorno, quandoE };
