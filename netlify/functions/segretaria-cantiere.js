// =====================================================================
// LA SEGRETARIA — automatismo n. 5 «Quando apri un cantiere» (13 dic 2026)
//
// L'impresa preme «▶ Inizio i lavori». Se l'interruttore «cantiere» e'
// acceso, la pagina (segCantiere in js/gest-segretaria.js) mostra il
// pacchetto delle carte. «Mandale al cliente» chiama qui:
//   Authorization: Bearer <gettone dell'impresa>
//   { lavoro_id, via }   via = 'email' | 'wa'
// Qui:
//   - chi chiama lo dice il gettone; il lavoro deve essere suo;
//   - l'interruttore si legge dal database (gest_segretaria);
//   - le carte si leggono dal database (gest_foto doc_azienda + gest_azienda)
//     con la STESSA regola della pagina (segCanCarte: COPIA, cambiarle insieme);
//     partono solo quelle A POSTO, con un link firmato che vale 30 giorni;
//   - via 'email': al cliente in anagrafica (gest_clienti.email), testo fisso;
//     via 'wa': torna il testo pronto, la pagina apre WhatsApp;
//   - riga nel diario.
// TETTI (email): 20 al giorno per impresa, 150 per tutto il sito (quota Resend).
// Gratis: l'AI non lavora (deciso da Alex il 13 dic).
// Risposte: { ok:true, via, a?, testo, carte:[{nome,link}] }
//           { ok:false, codice:'spenta'|'senza_carte'|'senza_email'|'impresa'|'sito'|'quota'|'non_partita', error }
// =====================================================================
const { createClient } = require('@supabase/supabase-js');

const MITTENTE_EMAIL = 'info@trovaimpresa.com';
const TETTO_IMPRESA = 20;
const TETTO_SITO = 150;
const AUTO = 'cantiere';
const DURATA = 30 * 86400; // 30 giorni, in secondi

const H = { 'Content-Type': 'application/json' };
const r = (code, body) => ({ statusCode: code, headers: H, body: JSON.stringify(body) });
function T(v) { return String(v == null ? '' : v).trim(); }
function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function pulito(s, max) { return T(s).replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').slice(0, max || 120); }
const emailOk = s => /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[a-z]{2,}$/i.test(T(s));
const uuidOk = s => /^[0-9a-f-]{36}$/i.test(T(s));
function oggiRoma() {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
}
function inizioGiornoRoma() {
  const ora = new Date();
  const roma = new Date(ora.toLocaleString('en-US', { timeZone: 'Europe/Rome' }));
  const diff = roma.getTime() - ora.getTime();
  const mezzanotte = new Date(roma); mezzanotte.setHours(0, 0, 0, 0);
  return new Date(mezzanotte.getTime() - diff).toISOString();
}

// ---- COPIA di js/gest-segretaria.js (la regola delle carte) ----
const SEG_CAN_TIPI=[
  {k:"durc",cat:"DURC",nome:"DURC"},
  {k:"visura",cat:"Visura camerale",nome:"Visura camerale"},
  {k:"assic",cat:"Assicurazione",nome:"Assicurazione RC"}
];
/* docs = righe gest_foto (doc_azienda), az = gest_azienda, oggi = "AAAA-MM-GG".
   Esce una riga per carta: {k, nome, ok, stato, doc} (doc = la riga usata). */
function segCanCarte(docs,az,oggi){
  const giorni=(a,b)=>Math.round((Date.parse(b+"T12:00:00Z")-Date.parse(String(a).slice(0,10)+"T12:00:00Z"))/864e5);
  const dIt=s=>{const p=String(s||"").slice(0,10).split("-");const M=["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"];return p.length===3?(+p[2])+" "+M[(+p[1])-1]+(p[0]!==String(oggi).slice(0,4)?" "+p[0]:""):"";};
  const out=[];
  SEG_CAN_TIPI.forEach(t=>{
    const m=t.k==="durc";   /* il DURC e' maschile, visura e assicurazione femminili */
    const d=(docs||[]).filter(x=>x&&!x.eliminato_il&&String(x.categoria||"")===t.cat)
      .sort((a,b)=>String(b.created_at||"").localeCompare(String(a.created_at||"")))[0];
    const r={k:t.k,nome:t.nome,ok:false,stato:"",fai:"",doc:d||null};
    if(!d){r.stato="Non è nei tuoi Documenti";r.fai="non è nei tuoi Documenti, "+(m?"fotografalo":"fotografala");out.push(r);return;}
    const car=String(d.created_at||"").slice(0,10);
    if(t.k==="visura"){
      if(car&&giorni(car,oggi)>183){r.stato="Del "+dIt(car)+", più di 6 mesi";r.fai="ha più di 6 mesi, rifalla";}
      else{r.ok=true;r.stato=car?"Del "+dIt(car):"Nei tuoi Documenti";}
    }else if(d.scadenza){
      if(String(d.scadenza)<oggi){r.stato=(m?"Scaduto":"Scaduta")+" il "+dIt(d.scadenza);r.fai="è "+(m?"scaduto":"scaduta")+" il "+dIt(d.scadenza)+", fotografa "+(m?"quello nuovo":"quella nuova");}
      else{r.ok=true;r.stato=(m?"Valido":"Valida")+" fino al "+dIt(d.scadenza);}
    }else if(m&&car&&giorni(car,oggi)>120){
      r.stato="Del "+dIt(car)+", più di 120 giorni";r.fai="ha più di 120 giorni, rifallo";
    }else{r.ok=true;r.stato=(m?"Caricato":"Caricata")+(car?" il "+dIt(car):"");}
    out.push(r);
  });
  const pn=String(az&&az.pat_numero||"").trim(), pc=az&&az.pat_crediti!=null&&az.pat_crediti!==""?+az.pat_crediti:null;
  const p={k:"patente",nome:"Patente a crediti",ok:false,stato:"",fai:"",doc:null};
  if(!pn){p.stato="Manca il numero";p.fai="manca il numero, scrivilo in Dati azienda";}
  else if(pc!=null&&pc<15){p.stato="N. "+pn+" — "+pc+" crediti, sotto 15";p.fai="hai "+pc+" crediti, sotto 15 non puoi entrare in cantiere";}
  else{p.ok=true;p.stato="N. "+pn+(pc!=null?" — "+pc+" crediti":"");}
  out.splice(2,0,p);
  return out;
}
// ---- fine COPIA ----

function corpo({ nomeImpresa, cliente, lavoro, carte, patente }) {
  const p = (t) => '<p style="margin:0 0 16px;font-size:16px;line-height:1.7;color:#12233a">' + t + '</p>';
  const righe = carte.map(c => '<p style="margin:0 0 12px"><a href="' + esc(c.link) + '" style="background:#0066ff;color:#fff;text-decoration:none;font-weight:700;padding:13px 22px;border-radius:10px;display:inline-block;font-size:16px">' + esc(c.nome) + '</a></p>').join('');
  return '<!DOCTYPE html><html lang="it"><body style="margin:0;padding:0;background:#f4f7fb">'
    + '<div style="max-width:600px;margin:0 auto;padding:28px 22px;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif">'
    + '<div style="background:#fff;border-radius:14px;padding:30px 28px">'
    + (nomeImpresa ? '<div style="font-size:22px;font-weight:800;color:#0a2a4d;margin-bottom:22px">' + esc(nomeImpresa) + '</div>' : '')
    + p('Gentile' + (cliente ? ' ' + esc(cliente) : ' cliente') + ',')
    + p('per il cantiere' + (lavoro ? ' <b>' + esc(lavoro) + '</b>' : '') + ' le mando i documenti della nostra impresa. Basta toccarli per aprirli:')
    + righe
    + (patente ? p('Patente a crediti: <b>' + esc(patente) + '</b>.') : '')
    + p('I link valgono 30 giorni. Il POS del cantiere glielo consegniamo firmato.')
    + p('Un cordiale saluto' + (nomeImpresa ? ',<br><b>' + esc(nomeImpresa) + '</b>' : '.'))
    + '<div style="font-size:14px;color:#6b6470;line-height:1.6;border-top:1px solid #eee;padding-top:12px;margin-top:8px">'
    + 'Mandata da Emilia, la segretaria del gestionale TrovaImpresa, per conto di ' + esc(nomeImpresa || 'questa impresa') + '. '
    + 'Per rispondere, risponda a questa email.</div>'
    + '</div></div></body></html>';
}
function testoWa({ nomeImpresa, cliente, lavoro, carte, patente }) {
  return [(cliente ? 'Buongiorno ' + cliente + ',' : 'Buongiorno,'),
    'per il cantiere' + (lavoro ? ' «' + lavoro + '»' : '') + ' le mando i documenti' + (nomeImpresa ? ' di ' + nomeImpresa : ' della nostra impresa') + ':', '']
    .concat(carte.map(c => c.nome + ': ' + c.link))
    .concat(patente ? ['Patente a crediti: ' + patente] : [])
    .concat(['', 'I link valgono 30 giorni. Il POS glielo consegniamo firmato.']).join('\n');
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
  const lavId = T(b.lavoro_id), via = T(b.via) === 'wa' ? 'wa' : T(b.via) === 'email' ? 'email' : '';
  if (!uuidOk(lavId) || !via) return r(400, { error: 'Mancano dati.' });

  const db = createClient(URL_SB, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: chi } = await db.auth.getUser(token).catch(() => ({ data: null }));
  const user = chi && chi.user;
  if (!user) return r(401, { error: 'Sessione scaduta: rientra nel gestionale.' });

  const { data: sw } = await db.from('gest_segretaria').select('acceso')
    .eq('user_id', user.id).eq('automatismo', AUTO).maybeSingle();
  if (!sw || !sw.acceso) return r(200, { ok: false, codice: 'spenta', error: 'Automatismo spento.' });

  const { data: l, error: le } = await db.from('gest_lavori')
    .select('id,descrizione,dove,cliente_id,eliminato_il').eq('id', lavId).eq('user_id', user.id).maybeSingle();
  if (le) return r(500, { error: 'Lettura del lavoro non riuscita.' });
  if (!l || l.eliminato_il) return r(404, { error: 'Lavoro non trovato.' });
  const nomeLav = pulito(l.descrizione || l.dove || 'Cantiere', 70);

  let cli = null;
  if (l.cliente_id) {
    const { data: c } = await db.from('gest_clienti').select('nome,email,eliminato_il')
      .eq('id', l.cliente_id).eq('user_id', user.id).maybeSingle();
    if (c && !c.eliminato_il) cli = c;
  }
  const cliNome = pulito(cli && cli.nome, 70);

  const [{ data: docs, error: de }, { data: az }, { data: imps }] = await Promise.all([
    db.from('gest_foto').select('id,nome_file,categoria,scadenza,created_at,storage_path,eliminato_il')
      .eq('user_id', user.id).eq('tipo', 'doc_azienda').is('eliminato_il', null),
    db.from('gest_azienda').select('nome,email,pat_numero,pat_crediti').eq('user_id', user.id).maybeSingle(),
    db.from('imprese').select('nome_attivita,nome,email').eq('user_id', user.id).order('created_at', { ascending: true }).limit(1)
  ]);
  if (de) return r(500, { error: 'Lettura dei documenti non riuscita.' });
  const imp = imps && imps[0];
  const nomeImpresa = pulito((az && az.nome) || (imp && (imp.nome_attivita || imp.nome)), 80);

  const tutte = segCanCarte(docs || [], az || {}, oggiRoma());
  const patOk = tutte.find(c => c.k === 'patente' && c.ok);
  const patente = patOk ? pulito(patOk.stato.replace(/^N\. /, 'n. '), 80) : '';
  const carte = [];
  for (const c of tutte) {
    if (!c.ok || !c.doc || !c.doc.storage_path) continue;
    // il file deve stare nella cartella dell'utente (mai un percorso d'altri)
    if (!String(c.doc.storage_path).startsWith(user.id + '/')) continue;
    const { data: su } = await db.storage.from('gestionale-foto').createSignedUrl(c.doc.storage_path, DURATA);
    if (su && su.signedUrl) carte.push({ nome: c.nome, link: su.signedUrl });
  }
  const diario = (testo) => db.from('gest_segretaria_diario')
    .insert({ user_id: user.id, automatismo: AUTO, testo: pulito(testo, 300), link_tipo: 'lavoro', link_id: lavId })
    .then(x => { if (x.error) console.error('[segretaria-cantiere] diario', x.error.message); });
  if (!carte.length) return r(200, { ok: false, codice: 'senza_carte', error: 'non hai carte a posto da mandare.' });
  const elenco = carte.map(c => c.nome === 'Assicurazione RC' ? 'assicurazione' : c.nome === 'Visura camerale' ? 'visura' : c.nome).join(', ');
  const dati = { nomeImpresa, cliente: cliNome, lavoro: nomeLav, carte, patente };

  if (via === 'wa') {
    await diario('Cantiere «' + nomeLav + '»: carte pronte su WhatsApp' + (cliNome ? ' per ' + cliNome : '') + ' (' + elenco + ').');
    return r(200, { ok: true, via, testo: testoWa(dati), carte });
  }

  const a = T(cli && cli.email).toLowerCase();
  if (!emailOk(a)) return r(200, { ok: false, codice: 'senza_email', error: 'il cliente non ha l\'email: mandale su WhatsApp.' });
  const da = inizioGiornoRoma();
  const [mie, sito] = await Promise.all([
    db.from('gest_segretaria_diario').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('automatismo', AUTO).like('testo', '%per email%').gte('creato', da),
    db.from('gest_segretaria_diario').select('id', { count: 'exact', head: true }).eq('automatismo', AUTO).like('testo', '%per email%').gte('creato', da)
  ]);
  if (mie.error || sito.error) return r(500, { error: 'Non riesco a contare le email di oggi.' });
  if ((mie.count || 0) >= TETTO_IMPRESA) return r(200, { ok: false, codice: 'impresa', error: 'oggi ne hai già mandate ' + TETTO_IMPRESA + ': mandale su WhatsApp.' });
  if ((sito.count || 0) >= TETTO_SITO) return r(200, { ok: false, codice: 'sito', error: 'oggi le email del sito sono finite: mandale su WhatsApp.' });

  const risposte = T(az && az.email) || T(imp && imp.email) || T(user.email);
  const daNome = (nomeImpresa || 'La tua impresa').replace(/["<>\\]/g, '').slice(0, 60);
  const rr = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + RESEND, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: '"' + daNome + '" <' + MITTENTE_EMAIL + '>',
      to: [a],
      reply_to: emailOk(risposte) ? risposte : undefined,
      subject: 'I documenti per il cantiere' + (nomeLav ? ' — ' + nomeLav : ''),
      html: corpo(dati)
    })
  });
  const risp = await rr.json().catch(() => ({}));
  if (!rr.ok) {
    const quota = rr.status === 429 && /quota/i.test(JSON.stringify(risp));
    if (!quota) console.error('[segretaria-cantiere] Resend', rr.status, risp && risp.message);
    return r(200, { ok: false, codice: quota ? 'quota' : 'non_partita', error: quota ? 'oggi le email del sito sono finite: mandale su WhatsApp.' : 'il servizio email non ha risposto, riprova.' });
  }
  await diario('Cantiere «' + nomeLav + '»: carte mandate' + (cliNome ? ' a ' + cliNome : '') + ' per email (' + a + '): ' + elenco + '.');
  return r(200, { ok: true, via, a, testo: '', carte: carte.map(c => ({ nome: c.nome })) });
};
exports._corpo = corpo;
exports._carte = segCanCarte;
