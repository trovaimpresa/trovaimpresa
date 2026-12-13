// =====================================================================
// LA SEGRETARIA — automatismo n. 3 «Quando un lavoro è finito» (13 dic 2026)
//
// L'impresa preme «✔ Fatto» su un lavoro (Lavori, Riepilogo, scheda). Se ha
// ACCESO l'interruttore «finito», la pagina (segFinito in js/gest-segretaria.js)
// prepara la fattura in BOZZA con «Crea fattura» del lavoro e poi chiama qui:
//   Authorization: Bearer <gettone dell'impresa>
//   { lavoro_id, fattura_id, fattura }   fattura = 'nuova' | 'gia' | 'manca_importo' | 'non_riuscita'
//
// Qui: la richiesta di RECENSIONE al cliente, per email, e la riga nel diario.
// Copiato da segretaria-pagata.js (stesse regole):
//   - chi chiama lo dice il gettone; il lavoro deve essere suo e «fatto»;
//   - l'interruttore si legge dal database (gest_segretaria), non dal browser;
//   - il DESTINATARIO e' l'email del cliente in anagrafica (gest_clienti), dal database;
//   - il TESTO e' fisso, scritto qui; il link porta al modulo delle recensioni
//     della scheda pubblica (profilo-impresa?id=…#recensioni, come chiedi-recensione.js);
//   - la fattura (se c'e') deve essere sua: il totale si legge da gest_fatture_totali.
// Una volta sola per lavoro: se nel diario c'e' gia' «recensione chiesta … per
// email» per quel lavoro (link_id), non si rimanda (Riapri → Fatto). Se la volta
// prima mancava l'email e intanto l'hai scritta, la seconda volta parte.
// TETTI: 20 al giorno per impresa, 150 per tutto il sito (quota Resend).
// Gratis: l'AI non lavora (deciso da Alex il 13 dic).
// Risposte: { ok:true, recensione:'email'|'senza_email'|'senza_scheda'|'impresa'|'sito'|'quota'|'non_partita',
//             a, impresa:{id,nome}, cliente:{nome,telefono}, totale, testo }
//           { ok:true, gia:true, ... } · { ok:false, codice:'spenta' }
// =====================================================================
const { createClient } = require('@supabase/supabase-js');

const MITTENTE_EMAIL = 'info@trovaimpresa.com';
const SITO = 'https://trovaimpresa.com';
const TETTO_IMPRESA = 20;
const TETTO_SITO = 150;
const AUTO = 'finito';

const H = { 'Content-Type': 'application/json' };
const r = (code, body) => ({ statusCode: code, headers: H, body: JSON.stringify(body) });
function T(v) { return String(v == null ? '' : v).trim(); }
function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function pulito(s, max) { return T(s).replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').slice(0, max || 120); }
const emailOk = s => /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[a-z]{2,}$/i.test(T(s));
const uuidOk = s => /^[0-9a-f-]{36}$/i.test(T(s));
// a mano: toLocaleString('it-IT') scrive «1220,00» (senza punto sotto 10.000)
const eur = n => {
  const c = Math.round(Math.abs(+n || 0) * 100);
  const int = String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (n < 0 ? '-' : '') + int + ',' + String(c % 100).padStart(2, '0') + ' €';
};
function inizioGiornoRoma() {
  const ora = new Date();
  const roma = new Date(ora.toLocaleString('en-US', { timeZone: 'Europe/Rome' }));
  const diff = roma.getTime() - ora.getTime();
  const mezzanotte = new Date(roma); mezzanotte.setHours(0, 0, 0, 0);
  return new Date(mezzanotte.getTime() - diff).toISOString();
}
function linkModulo(impId) { return SITO + '/profilo-impresa?id=' + encodeURIComponent(impId) + '#recensioni'; }

function corpo({ nomeImpresa, cliente, lavoro, link }) {
  const p = (t) => '<p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:#12233a">' + t + '</p>';
  return '<!DOCTYPE html><html lang="it"><body style="margin:0;padding:0;background:#f4f7fb">'
    + '<div style="max-width:600px;margin:0 auto;padding:28px 22px;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif">'
    + '<div style="background:#fff;border-radius:14px;padding:30px 28px">'
    + (nomeImpresa ? '<div style="font-size:22px;font-weight:800;color:#0a2a4d;margin-bottom:22px">' + esc(nomeImpresa) + '</div>' : '')
    + p('Gentile' + (cliente ? ' ' + esc(cliente) : ' cliente') + ',')
    + p('grazie per averci scelto' + (lavoro ? ' per <b>' + esc(lavoro) + '</b>' : '') + '. Il lavoro è finito.')
    + p('Se si è trovato bene, ci farebbe piacere una sua recensione: ci vogliono due minuti e ci aiuta molto a farci conoscere.')
    + '<p style="margin:8px 0 24px"><a href="' + esc(link) + '" style="background:#0066ff;color:#fff;text-decoration:none;font-weight:700;padding:16px 28px;border-radius:10px;display:inline-block;font-size:17px">Lascia la recensione</a></p>'
    + p('Un cordiale saluto' + (nomeImpresa ? ',<br><b>' + esc(nomeImpresa) + '</b>' : '.'))
    + '<div style="font-size:14px;color:#6b6470;line-height:1.6;border-top:1px solid #eee;padding-top:12px;margin-top:8px">'
    + 'Mandata da Emilia, la segretaria del gestionale TrovaImpresa, per conto di ' + esc(nomeImpresa || 'questa impresa') + '. '
    + 'Se non vuole lasciare una recensione, ignori pure questa email. Per rispondere, risponda a questa email.</div>'
    + '</div></div></body></html>';
}

exports.handler = async function (event) {
  if (event.httpMethod !== 'POST') return r(405, { error: 'Metodo non permesso' });
  const URL_SB = T(process.env.SUPABASE_URL);
  const KEY = T(process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE || process.env.SUPABASE_SERVICE_ROLE_KEY);
  const RESEND = T(process.env.RESEND_API_KEY);
  if (!URL_SB || !KEY || !RESEND) return r(500, { error: 'Configurazione mancante.' });

  const h = event.headers || {};
  const token = T((h.authorization || h.Authorization || '').replace(/^Bearer\s+/i, ''));
  if (!token) return r(401, { error: 'Sessione mancante: rientra nel gestionale.' });

  let b = {};
  try { b = JSON.parse(event.body || '{}'); } catch (e) { return r(400, { error: 'Richiesta non valida.' }); }
  const lavId = T(b.lavoro_id), fattId = T(b.fattura_id);
  const fattura = ['nuova', 'gia', 'manca_importo', 'non_riuscita'].includes(T(b.fattura)) ? T(b.fattura) : 'non_riuscita';
  if (!uuidOk(lavId) || (fattId && !uuidOk(fattId))) return r(400, { error: 'Mancano dati.' });

  const db = createClient(URL_SB, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: chi } = await db.auth.getUser(token).catch(() => ({ data: null }));
  const user = chi && chi.user;
  if (!user) return r(401, { error: 'Sessione scaduta: rientra nel gestionale.' });

  // ---- l'interruttore lo dice il database ----
  const { data: sw } = await db.from('gest_segretaria').select('acceso')
    .eq('user_id', user.id).eq('automatismo', AUTO).maybeSingle();
  if (!sw || !sw.acceso) return r(200, { ok: false, codice: 'spenta', error: 'Automatismo spento.' });

  // ---- il lavoro e' suo ed e' finito? ----
  const { data: l, error: le } = await db.from('gest_lavori')
    .select('id,user_id,descrizione,dove,cliente_id,stato,eliminato_il')
    .eq('id', lavId).eq('user_id', user.id).maybeSingle();
  if (le) return r(500, { error: 'Lettura del lavoro non riuscita.' });
  if (!l || l.eliminato_il) return r(404, { error: 'Lavoro non trovato.' });
  if (l.stato !== 'fatto') return r(409, { error: 'Il lavoro non è segnato fatto.' });
  const nomeLav = pulito(l.descrizione || l.dove || 'Lavoro', 70);

  // ---- il cliente (dal database) ----
  let cli = null;
  if (l.cliente_id) {
    const { data: c } = await db.from('gest_clienti').select('nome,email,telefono,eliminato_il')
      .eq('id', l.cliente_id).eq('user_id', user.id).maybeSingle();
    if (c && !c.eliminato_il) cli = c;
  }
  const cliNome = pulito(cli && cli.nome, 70);
  const cliente = { nome: cliNome, telefono: pulito(cli && cli.telefono, 30) };

  // ---- la scheda pubblica (dove si scrive la recensione) ----
  const { data: imps } = await db.from('imprese').select('id,nome_attivita,nome,email')
    .eq('user_id', user.id).order('created_at', { ascending: true }).limit(1);
  const imp = imps && imps[0];
  const { data: az } = await db.from('gest_azienda').select('nome,email').eq('user_id', user.id).maybeSingle();
  // il nome che il cliente legge in fattura (Dati azienda), come segretaria-pagata.js; se manca, quello della scheda
  const nomeImpresa = pulito((az && az.nome) || (imp && (imp.nome_attivita || imp.nome)), 80);
  const impresa = imp ? { id: imp.id, nome: nomeImpresa } : null;

  // ---- la fattura (se c'e') e' sua? il totale dalla vista ----
  let totale = null;
  if (fattId) {
    const { data: f } = await db.from('gest_fatture').select('id,eliminato_il').eq('id', fattId).eq('user_id', user.id).maybeSingle();
    if (f && !f.eliminato_il) {
      const { data: tot } = await db.from('gest_fatture_totali').select('totale').eq('fattura_id', fattId).maybeSingle();
      if (tot && tot.totale != null) totale = Math.abs(+tot.totale || 0);
    }
  }
  const fattTxt = fattura === 'nuova' ? ('fattura in bozza' + (totale != null ? ' da ' + eur(totale) : '') + ' da firmare')
    : fattura === 'gia' ? 'la fattura c\'era già'
    : fattura === 'manca_importo' ? 'fattura non fatta (manca l\'importo)'
    : 'fattura non riuscita';

  const diario = (testo) => db.from('gest_segretaria_diario')
    .insert({ user_id: user.id, automatismo: AUTO, testo: pulito(testo, 300), link_tipo: 'lavoro', link_id: lavId })
    .then(x => { if (x.error) console.error('[segretaria-finito] diario', x.error.message); });
  const fuori = (extra) => r(200, Object.assign({ ok: true, impresa, cliente, totale }, extra));

  // ---- gia' fatto per questo lavoro? una volta sola ----
  const { data: gia } = await db.from('gest_segretaria_diario').select('id,testo,creato')
    .eq('user_id', user.id).eq('automatismo', AUTO).eq('link_id', lavId).like('testo', '%recensione chiesta%per email%').limit(1);
  if (gia && gia.length) return fuori({ gia: true, recensione: 'gia', quando: gia[0].creato });

  const testa = nomeLav + ' finito: ' + fattTxt;
  if (!impresa) {
    await diario(testa + '. Recensione non chiesta: non hai ancora la scheda su TrovaImpresa.');
    return fuori({ recensione: 'senza_scheda' });
  }
  const a = T(cli && cli.email).toLowerCase();
  if (!emailOk(a)) {
    await diario(testa + '. Recensione da chiedere su WhatsApp' + (cliNome ? ' a ' + cliNome : '') + ': il cliente non ha l\'email.');
    return fuori({ recensione: 'senza_email' });
  }

  // ---- i tetti ----
  const da = inizioGiornoRoma();
  const [mie, tutte] = await Promise.all([
    db.from('gest_segretaria_diario').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('automatismo', AUTO).gte('creato', da),
    db.from('gest_segretaria_diario').select('id', { count: 'exact', head: true }).eq('automatismo', AUTO).gte('creato', da)
  ]);
  if (mie.error || tutte.error) return r(500, { error: 'Non riesco a contare le email di oggi.' });
  if ((mie.count || 0) >= TETTO_IMPRESA) {
    await diario(testa + '. Recensione non chiesta per email: oggi ne ho già mandate ' + TETTO_IMPRESA + '. Chiedila su WhatsApp.');
    return fuori({ recensione: 'impresa' });
  }
  if ((tutte.count || 0) >= TETTO_SITO) {
    await diario(testa + '. Recensione non chiesta per email: oggi le email del sito sono finite. Chiedila su WhatsApp.');
    return fuori({ recensione: 'sito' });
  }

  const risposte = T(az && az.email) || T(imp && imp.email) || T(user.email);
  const daNome = (nomeImpresa || 'La tua impresa').replace(/["<>\\]/g, '').slice(0, 60);
  const rr = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + RESEND, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: '"' + daNome + '" <' + MITTENTE_EMAIL + '>',
      to: [a],
      reply_to: emailOk(risposte) ? risposte : undefined,
      subject: 'Com\'è andato il lavoro?' + (nomeImpresa ? ' — ' + nomeImpresa : ''),
      html: corpo({ nomeImpresa, cliente: cliNome, lavoro: nomeLav, link: linkModulo(impresa.id) })
    })
  });
  const risp = await rr.json().catch(() => ({}));
  if (!rr.ok) {
    const quota = rr.status === 429 && /quota/i.test(JSON.stringify(risp));
    if (!quota) console.error('[segretaria-finito] Resend', rr.status, risp && risp.message);
    await diario(testa + '. Recensione non chiesta per email: ' + (quota ? 'oggi le email del sito sono finite' : 'il servizio email non ha risposto') + '. Chiedila su WhatsApp.');
    return fuori({ recensione: quota ? 'quota' : 'non_partita' });
  }
  await diario(testa + ', recensione chiesta' + (cliNome ? ' a ' + cliNome : '') + ' per email (' + a + ').');
  return fuori({ recensione: 'email', a });
};
exports._corpo = corpo;
