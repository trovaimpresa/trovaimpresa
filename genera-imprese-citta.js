/**
 * genera-imprese-citta.js
 * Inserisce/aggiorna in ogni pagina imprese-<citta>.html una sezione statica
 * con le imprese reali prese da Supabase (visibile a Google, niente JS client).
 *
 * Uso:   node genera-imprese-citta.js
 * Rieseguibile quando vuoi: sostituisce la sezione esistente (marker HTML).
 * Richiede Node 18+ (fetch nativo).
 */

const fs = require('fs');
const path = require('path');
// 4 nov 2026: le citta' senza imprese prendono il noindex e escono da sitemap.xml
const { segnaPagina, aggiornaSitemap } = require('./nascondi-citta-vuote');

const SUPABASE_URL = 'https://nacvrsgkyfavykxjxszu.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_TnPNRwYVQu3IlwY4GpZsUg_okv0sI0R';

/* 7 dic 2026 — NESSUNA IMPRESA RESTA FUORI DALLA PAGINA.
   Prima la pagina tagliava a 12 e le altre si vedevano solo con «Vedi tutte».
   Adesso stessa regola delle pagine mestiere (genera-mestiere-citta.js):
   fino a MAX_IMPRESE tutte a cartellino, come prima; sopra, IN_EVIDENZA
   cartellini e sotto «Tutti gli altri a <citta>» in elenco compatto. */
const MAX_IMPRESE = 12;          // fino a qui: tutte a cartellino
const IN_EVIDENZA = 6;           // quanti cartellini quando la citta' e' piena
const MAX_ELENCO = 60;           // quanti nomi nell'elenco compatto
const START = '<!-- IMPRESE-LOCALI-START -->';
const END = '<!-- IMPRESE-LOCALI-END -->';
const C_START = '<!-- CLIMA-COMUNI-START -->';
const C_END = '<!-- CLIMA-COMUNI-END -->';

// ---------- helpers ----------

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function slugFromFile(file) {
  return path.basename(file, '.html').replace(/^imprese-/, '');
}

async function fetchImprese(citta) {
  // 29 ago 2026 — PRIMA cercava le citta' che CONTENGONO il nome: "Rav-enna"
  // combaciava con "Enna", e sulla pagina di Enna finiva un'impresa di Ravenna.
  // Adesso: citta' identica, provincia che INIZIA per quel nome (cosi' "Monza"
  // prende ancora "Monza e della Brianza", ma "Enna" non prende "Ravenna").
  const filtro = `or=(citta.ilike."${citta}",provincia.ilike."${citta}*")`;
  const url = `${SUPABASE_URL}/rest/v1/imprese_pubbliche?select=id,user_id,nome,mestiere,tipo,citta,provincia,valutazione_media,piano,profilo_completo,descrizione,anni_esperienza&${encodeURI(filtro)}&limit=1000`;
  /* 4 nov 2026: con scadenza, e se la rete non c'e' (giro automatico del
     lunedi', o PC senza rete) si usa dati-imprese.json, la stessa scorta
     di genera-mestiere-citta.js. */
  let data;
  try {
    const res = await fetch(url, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
    data = await res.json();
  } catch (e) {
    const f = path.join(__dirname, 'dati-imprese.json');
    let scorta = null;
    try { scorta = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (_) {}
    if (!scorta || !scorta.citta || !(citta in scorta.citta)) throw e;
    data = scorta.citta[citta].slice();
  }
  // 24 ott 2026: tutti uguali, in ordine di valutazione
  data.sort((a, b) => (b.valutazione_media || 0) - (a.valutazione_media || 0));
  return data;   // 7 dic 2026: niente taglio qui, lo decide sezioneHTML
}

function cardHTML(i) {
  const badge = ''; /* 24 ott 2026: niente piu' targhetta Premium */
  /* 22 dic 2026: la spunta blu «Profilo completo» (js/spunta-profilo.js). Chi non e' completo: niente. */
  const spunta = i.profilo_completo === true
    ? '<span style="display:flex;align-items:center;gap:7px;margin:5px 0 3px;font-size:16px;font-weight:700;color:#0a2a4d;"><span style="display:inline-flex;box-sizing:border-box;flex:none;width:26px;height:26px;padding:4px;border-radius:50%;background:#0a2a4d;"><svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true"><path d="M5.5 12.6l4.3 4.3L18.7 7.6" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>Profilo completo</span>' : '';
  const rating = i.valutazione_media > 0
    ? `<svg style="width:1.05em;height:1.05em;vertical-align:-.15em;display:inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/></svg> ${Number(i.valutazione_media).toFixed(1)}` : '<svg style="width:1.05em;height:1.05em;vertical-align:-.15em;display:inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/></svg> Nuova';
  const desc = i.descrizione
    ? `<p style="font-size:0.85rem;color:#666;margin:6px 0 0;line-height:1.4;">${esc(String(i.descrizione).slice(0, 300))}${i.descrizione.length > 300 ? '…' : ''}</p>` : '';
  return `    <a href="/profilo-impresa?id=${esc(i.id)}" style="display:block;background:white;border-radius:12px;padding:18px;box-shadow:0 2px 12px rgba(0,0,0,0.07);text-decoration:none;color:#1a1a1a;">
      <div style="font-weight:700;font-size:1rem;">${esc(i.nome || 'Impresa')}${badge}${spunta}</div>
      <div style="font-size:0.85rem;color:#555;margin-top:4px;"><svg style="width:1.05em;height:1.05em;vertical-align:-.15em;display:inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 18a1 1 0 0 0 1 1h18a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1z"/><path d="M10 10V5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5"/><path d="M4 15v-3a6 6 0 0 1 6-6"/><path d="M14 6a6 6 0 0 1 6 6v3"/></svg> ${esc(i.mestiere || i.tipo || 'Edilizia')} · <svg style="width:1.05em;height:1.05em;vertical-align:-.15em;display:inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg> ${esc(i.citta || '')} · ${rating}</div>${desc}
    </a>`;
}

function sezioneHTML(citta, imprese) {
  /* Sotto il tetto: tutte a cartellino, come prima.
     Sopra: i primi IN_EVIDENZA a cartellino, il resto in elenco. */
  const pieno = imprese.length > MAX_IMPRESE;
  const grandi = pieno ? imprese.slice(0, IN_EVIDENZA) : imprese;
  const altri  = pieno ? imprese.slice(IN_EVIDENZA, MAX_ELENCO) : [];
  const avanzano = pieno ? Math.max(0, imprese.length - MAX_ELENCO) : 0;
  const items = grandi.map(cardHTML).join('\n');
  /* Le righe dell'elenco hanno lo stile con !important nel tag: la pagina
     (e css/pagine-citta.css) danno bordo, ombra e spazio da cartellino a
     OGNI link verso un profilo; senza, le righe sembrano scatole. */
  const elenco = altri.length ? `
    <h3 style="font-family:'Playfair Display',serif;font-size:1.15rem;color:#0a2a4d;margin:30px 0 12px;">Tutti gli altri a ${esc(citta)}</h3>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px 18px;margin-bottom:18px;">
${altri.map(i => `      <a href="/profilo-impresa?id=${esc(i.id)}" style="color:#12233a;text-decoration:none;padding:7px 0 !important;background:none !important;box-shadow:none !important;border:0 !important;border-bottom:1px solid #e7ecf3 !important;border-radius:0 !important;font-size:0.95rem;">${esc(i.nome || 'Impresa')}${i.verificata ? ' <span style="color:#0066ff;">✓</span>' : ''}</a>`).join('\n')}
    </div>${avanzano ? `
    <p style="font-size:0.9rem;color:#5b6b80;">…e altre ${avanzano} su TrovaImpresa a ${esc(citta)}.</p>` : ''}` : '';
  const mostrate = grandi.concat(altri);
  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Imprese edili e artigiani a ${citta}`,
    numberOfItems: mostrate.length,
    itemListElement: mostrate.map((i, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: i.nome || 'Impresa',
      url: `https://trovaimpresa.com/profilo-impresa?id=${i.id}`,
    })),
  };
  return `${START}
  <div class="section" id="imprese-locali">
    <h2>Imprese e artigiani attivi a ${esc(citta)}</h2>
    <p>Apri il profilo per foto, recensioni e preventivo gratuito.</p>${pieno ? `
    <p style="font-size:0.9rem;color:#5b6b80;">Le prime in evidenza; sotto trovi tutte le altre.</p>` : ''}
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px;margin:24px 0;">
${items}
    </div>${elenco}
    <p style="text-align:center;"><a href="/cerca-imprese?citta=${encodeURIComponent(citta)}" style="color:#0066ff;font-weight:700;">Vedi tutte le imprese a ${esc(citta)} →</a></p>
  </div>
  <script type="application/ld+json">
${JSON.stringify(itemList, null, 2)}
  </script>
  ${END}`;
}


/* 8 dic 2026 — PAGINE CITTA' PIU' DIVERSE FRA LORO: dentro i marcatori,
   sopra le imprese, il clima della citta' (clima-citta.js) e l'elenco
   completo dei comuni della provincia (prima stava solo nelle pagine
   mestiere, uguale in tutte e 17: ora li' c'e' un link a questo). */
const { paragrafoClimaCitta } = require('./clima-citta');
function elencoCitta() {
  const src = fs.readFileSync(path.join(__dirname, 'genera-mestiere-citta.js'), 'utf8');
  const b = src.match(/const CITTA = \[([\s\S]*?)\n\];/);
  if (!b) return [];
  return [...b[1].matchAll(/nome: '((?:[^'\\]|\\.)+)', regione: '((?:[^'\\]|\\.)+)'/g)]
    .map(x => ({ nome: x[1].replace(/\\'/g, "'"), regione: x[2].replace(/\\'/g, "'") }));
}
let _geo = null;
function comuniDi(nome, regione) {
  if (!_geo) {
    try {
      const vm = require('vm'); const ctx = { window: {} };
      vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'js', 'geo-italia.js'), 'utf8'), ctx);
      _geo = ctx.window.GEO_ITALIA || {};
    } catch (e) { _geo = {}; }
  }
  const reg = _geo[regione] || {};
  const ALIAS = { 'Reggio Emilia': "Reggio nell'Emilia", 'Verbania': 'Verbano-Cusio-Ossola' };
  if (ALIAS[nome] && reg[ALIAS[nome]]) return { provincia: ALIAS[nome], comuni: reg[ALIAS[nome]] };
  if (reg[nome]) return { provincia: nome, comuni: reg[nome] };
  const k = Object.keys(reg).find(p => p.toLowerCase().startsWith(nome.toLowerCase()));
  return k ? { provincia: k, comuni: reg[k] } : null;
}
function bloccoClimaComuni(nome, CITTA) {
  const c = CITTA.find(x => x.nome.toLowerCase() === nome.toLowerCase());
  if (!c) return '';
  const clima = paragrafoClimaCitta(c.nome, c.regione, CITTA);
  const pv = comuniDi(c.nome, c.regione);
  const comuni = pv && pv.comuni && pv.comuni.length ? `
  <div class="section" id="comuni-provincia">
    <h2>I ${pv.comuni.length} comuni della provincia di ${esc(pv.provincia)}</h2>
    <p>Se abiti in uno di questi comuni, sei nel posto giusto:</p>
    <p style="line-height:1.9;color:#33465c;">${pv.comuni.map(esc).join(' · ')}</p>
  </div>` : '';
  return `${clima ? `
  <div class="section" id="clima-citta">
    <h2>Il clima a ${esc(c.nome)} e i lavori in casa</h2>
    ${clima}
  </div>` : ''}${comuni}`;
}


/* 20 dic 2026 — OGNI PAGINA CITTA' CON UN TESTO SUO.
   Misurato prima del lavoro (tools/somiglianza-pagine-citta.js): fra due
   pagine citta' il testo era uguale per il 59% — Google le scartava come
   copie («scansionata, ma non indicizzata»). Qui si aggiungono pezzi VERI,
   presi dal database, diversi in ogni citta':
     - chi c'e' (mestieri contati, comuni dove hanno sede) → nell'intro
     - le foto dei lavori delle imprese della citta' (lavori_foto, pubblico)
     - le recensioni confermate (recensioni_pubbliche, come la scheda)
     - le domande del Forum fatte da quella citta'
   Un pezzo senza dati NON esce (niente riquadri vuoti). Se la rete non
   c'e' (scorta dati-imprese.json, senza user_id) foto e recensioni saltano
   e la pagina resta com'e'. Tutto fra PEZZI-CITTA-START/END. */
const P_START = '<!-- PEZZI-CITTA-START -->';
const P_END = '<!-- PEZZI-CITTA-END -->';
const MAX_FOTO = 6;
const HDR = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` };

async function leggiJson(url, opz = {}) {
  try {
    const r = await fetch(url, { ...opz, headers: { ...HDR, ...(opz.headers || {}) }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) return null;
    return await r.json();
  } catch (e) { return null; }
}

async function fotoDelleImprese(imprese) {
  const perUtente = new Map(imprese.filter(i => i.user_id).map(i => [i.user_id, i]));
  if (!perUtente.size) return [];
  const ids = [...perUtente.keys()].map(encodeURIComponent).join(',');
  const righe = await leggiJson(`${SUPABASE_URL}/rest/v1/lavori_foto?select=owner_id,foto,titolo,descrizione,created_at&pubblico=eq.true&owner_id=in.(${ids})&order=created_at.desc&limit=300`);
  if (!Array.isArray(righe)) return [];
  const url = f => /^https?:\/\//i.test(f) ? f : `${SUPABASE_URL}/storage/v1/object/public/foto-lavori/${f}`;
  /* Al massimo 2 foto per impresa, a giro, le ultime per prime: cosi' una
     sola impresa con 30 foto non riempie il riquadro. Prima quelle col titolo. */
  const gruppi = new Map();
  for (const r of righe) {
    if (!r.foto) continue;
    const g = gruppi.get(r.owner_id) || [];
    g.push(r); gruppi.set(r.owner_id, g);
  }
  for (const g of gruppi.values()) g.sort((a, b) => (!!(b.titolo || '').trim() - !!(a.titolo || '').trim()) || String(b.created_at).localeCompare(String(a.created_at)));
  const scelte = [];
  for (let giro = 0; giro < 2 && scelte.length < MAX_FOTO; giro++) {
    for (const [uid, g] of gruppi) {
      if (g[giro] && scelte.length < MAX_FOTO) scelte.push({ ...g[giro], u: url(g[giro].foto), imp: perUtente.get(uid) });
    }
  }
  return scelte;
}

async function recensioniDelleImprese(imprese) {
  const conVoto = imprese.filter(i => Number(i.valutazione_media) > 0).slice(0, 15);
  const tutte = [];
  for (const i of conVoto) {
    const r = await leggiJson(`${SUPABASE_URL}/rest/v1/rpc/recensioni_pubbliche`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ p_impresa_id: i.id }),
    });
    if (Array.isArray(r)) for (const x of r) if ((x.testo || '').trim()) tutte.push({ ...x, imp: i });
  }
  tutte.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  return tutte.slice(0, 3);
}

let _forum = null;
async function forumTutto() {
  if (_forum) return _forum;
  const r = await leggiJson(`${SUPABASE_URL}/rest/v1/bacheca_richieste?select=slug,titolo,mestiere,citta,n_risposte&indicizzabile=eq.true&stato=in.(pubblicata,chiusa)&order=confermato_il.desc&limit=500`);
  _forum = Array.isArray(r) ? r : [];
  return _forum;
}

const norm = s => String(s || '').trim().toLowerCase();
function plurale(n, uno, tanti) { return n === 1 ? `1 ${uno}` : `${n} ${tanti}`; }
function elencoE(a) { const u = a[a.length - 1] || ''; return a.length <= 1 ? u : a.slice(0, -1).join(', ') + (/^e/i.test(u) ? ' ed ' : ' e ') + u; }

/* L'intro «Trova professionisti a X»: prima due paragrafi uguali in tutte
   le 106 pagine; adesso dice chi c'e' davvero in quella citta'. */
function introCitta(citta, imprese, nFoto, nRec) {
  const mest = new Map();
  for (const i of imprese) {
    const m = String(i.mestiere || i.tipo || 'Edilizia').trim();
    const k = norm(m);
    if (k === 'altro') continue;   // «altro» non dice niente al cliente
    const v = mest.get(k) || { nome: m, n: 0 }; v.n++; mest.set(k, v);
  }
  const top = [...mest.values()].sort((a, b) => b.n - a.n || a.nome.localeCompare(b.nome));
  const mostra = top.slice(0, 6).map(x => `${esc(x.nome.toLowerCase())} (${x.n})`);
  const altriM = top.length - mostra.length;
  const comuni = [...new Set(imprese.map(i => String(i.citta || '').trim()).filter(c => c && norm(c) !== norm(citta)))];
  const anni = imprese.map(i => Number(i.anni_esperienza)).filter(n => n > 0 && n < 70);
  const media = anni.length >= 2 ? Math.round(anni.reduce((a, b) => a + b, 0) / anni.length) : 0;
  const ver = imprese.filter(i => i.profilo_completo === true).length;
  const frasi = [];
  frasi.push(`A ${esc(citta)} e provincia, su TrovaImpresa, ci sono <strong>${plurale(imprese.length, 'attività', 'attività')}</strong>${mostra.length ? `: ${elencoE(mostra)}${altriM > 0 ? ` e altri ${altriM} mestieri` : ''}` : ''}.`);
  if (comuni.length) frasi.push(`Oltre che in città, hanno sede a ${elencoE(comuni.slice(0, 5).map(esc))}${comuni.length > 5 ? ` e in altri ${comuni.length - 5} comuni` : ''}.`);
  const extra = [];
  if (media) extra.push(`chi ha indicato gli anni di mestiere ne ha in media ${media}`);
  if (ver) extra.push(ver === 1 ? '1 ha il profilo completo' : `${ver} hanno il profilo completo`);
  if (nFoto) extra.push(`qui sotto trovi ${plurale(nFoto, 'foto', 'foto')} dei loro lavori`);
  if (nRec) extra.push(`${plurale(nRec, 'recensione', 'recensioni')} di clienti`);
  if (extra.length) frasi.push(extra[0].charAt(0).toUpperCase() + extra[0].slice(1) + (extra.length > 1 ? '; ' + extra.slice(1).join('; ') : '') + '.');
  return `\n  <p>${frasi.join(' ')}</p>`;
}

function bloccoFoto(citta, foto) {
  if (!foto.length) return '';
  const card = f => {
    const tit = String(f.titolo || '').trim();
    const des = String(f.descrizione || '').trim();
    const nome = f.imp.nome || 'Impresa';
    const dove = String(f.imp.citta || citta).trim();
    const alt = tit ? `${tit} — ${nome}, ${dove}` : `Lavoro di ${nome} a ${dove}`;
    return `      <a href="/profilo-impresa?id=${esc(f.imp.id)}" style="display:block;background:white;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.07);text-decoration:none;color:#1a1a1a;padding:0 !important;">
        <img src="${esc(f.u)}" alt="${esc(alt)}" loading="lazy" decoding="async" width="400" height="300" style="display:block;width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;background:#eef2f7;">
        <span style="display:block;padding:12px 14px;">${tit ? `<strong style="display:block;font-size:1rem;">${esc(tit.slice(0, 80))}</strong>` : ''}${des ? `<span style="display:block;font-size:0.9rem;color:#555;margin-top:3px;line-height:1.4;">${esc(des.slice(0, 110))}${des.length > 110 ? '…' : ''}</span>` : ''}<span style="display:block;font-size:0.9rem;color:#5b6b80;margin-top:4px;">${esc(nome)} · ${esc(dove)}</span></span>
      </a>`;
  };
  return `
  <div class="section" id="lavori-citta">
    <h2>Lavori fatti dalle imprese di ${esc(citta)}</h2>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px;margin:20px 0;">
${foto.map(card).join('\n')}
    </div>
  </div>`;
}

function bloccoRecensioni(citta, rec) {
  if (!rec.length) return '';
  const stelle = x => { const v = [x.stelle_qualita, x.stelle_puntualita, x.stelle_prezzo, x.stelle_professionalita].map(Number).filter(n => n > 0); return v.length ? (v.reduce((a, b) => a + b, 0) / v.length) : 0; };
  const nomeCorto = n => { const p = String(n || '').trim().split(/\s+/); return p[0] ? p[0] + (p[1] ? ' ' + p[1][0] + '.' : '') : 'Un cliente'; };
  return `
  <div class="section" id="recensioni-citta">
    <h2>Cosa dicono i clienti a ${esc(citta)}</h2>
${rec.map(x => { const s = stelle(x); const t = String(x.testo).trim(); return `    <blockquote style="margin:0 0 14px;padding:14px 18px;background:#f6f8fb;border-left:4px solid #0066ff;border-radius:8px;">
      <p style="margin:0 0 6px;">«${esc(t.slice(0, 260))}${t.length > 260 ? '…' : ''}»</p>
      <p style="margin:0;font-size:0.9rem;color:#5b6b80;">${esc(nomeCorto(x.nome_cliente))}${x.verificata ? ' · cliente verificato' : ''}${s ? ` · ${s.toFixed(1).replace('.', ',')} su 5` : ''} — su <a href="/profilo-impresa?id=${esc(x.imp.id)}#recensioni" style="color:#0066ff;padding:0 !important;background:none !important;box-shadow:none !important;border:0 !important;display:inline !important;">${esc(x.imp.nome || 'Impresa')}</a></p>
    </blockquote>`; }).join('\n')}
  </div>`;
}

function bloccoForum(citta, forum) {
  const qui = forum.filter(x => norm(x.citta) === norm(citta)).slice(0, 5);
  if (!qui.length) return '';
  return `
  <div class="section" id="forum-citta">
    <h2>Domande fatte da ${esc(citta)} nel Forum</h2>
    <ul style="margin:0 0 8px;padding-left:20px;line-height:1.8;">
${qui.map(x => `      <li><a href="/forum-richiesta?s=${encodeURIComponent(x.slug)}" style="color:#b8470f;">${esc(x.titolo)}</a>${x.n_risposte > 0 ? ` <span style="color:#5b6b80;font-size:.9rem;">· ${plurale(x.n_risposte, 'risposta', 'risposte')}</span>` : ''}</li>`).join('\n')}
    </ul>
  </div>`;
}

/* I testi fissi uguali in tutte le 106 pagine: accorciati (anteprima
   approvata da Alex il 20 dic 2026). Riscritti a ogni giro, quindi il
   giro si puo' rifare quante volte si vuole. */
function accorciaTestiFissi(html, citta, intro, imprese) {
  /* La riga sotto il titolo: prima uguale in tutte («Trova i migliori professionisti…») */
  const n = imprese.length;
  const conta = new Map();
  for (const i of imprese) { const m = String(i.mestiere || i.tipo || '').trim().toLowerCase(); if (m && m !== 'altro') conta.set(m, (conta.get(m) || 0) + 1); }
  const top = [...conta].sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => esc(x[0]));
  const sotto = `${n === 1 ? `Un'impresa` : `${n} fra imprese e artigiani`} di ${esc(citta)} e provincia${top.length ? ` (${top.join(', ')}${conta.size > 3 ? '…' : ''})` : ''}. Il preventivo lo chiedi a loro, gratis.`;
  html = html.replace(/(<h1>\s*Imprese Edili e Artigiani a [^<]*<\/h1>\s*<p>)[^<]*(<\/p>)/, (_t, a, b) => `${a}${sotto}${b}`);
  /* «Imprese edili in altre citta' della regione»: il titolo basta */
  html = html.replace(/\s*<p>Cerchi imprese edili e artigiani anche fuori [^<]*<\/p>/, '');
  html = html.replace(/(<h2>Trova professionisti a [^<]*<\/h2>)[\s\S]*?\s*(<h2>Categorie)/, (_t, h, c) => `${h}${intro}\n\n  ${c}`);
  /* «Perché scegliere TrovaImpresa a X?»: quattro righe uguali in tutte le
     pagine. Tolto; quello che diceva sta gia' nella riga sotto il titolo. */
  html = html.replace(/\s*<h2>Perch[^<]*<\/h2>[\s\S]*?\s*(<div class="section" id="settore-locale">)/, (_t, c) => `\n\n  ${c}`);
  html = html.replace(/(<h2>Quanto costano i lavori a [^<]*<\/h2>\s*<p>)[\s\S]*?(<\/p>)/,
    (_t, a, b) => `${a}Prezzi veri di cantiere, medie nazionali: per capire se un preventivo a ${esc(citta)} è giusto.${b}`);
  html = html.replace(/(<div class="section" id="imprese-locali">\s*<h2>[^<]*<\/h2>\s*<p>)Queste attività della zona di [^<]*? sono registrate su TrovaImpresa\. Visita i profili per vedere foto dei lavori, recensioni e richiedere un preventivo gratuito\.(<\/p>)/,
    '$1Apri il profilo per foto, recensioni e preventivo gratuito.$2');
  return html;
}

// ---------- main ----------

/* 20 dic 2026: anche genera-mestiere-citta.js usa foto e recensioni da qui */
module.exports = { cardHTML, sezioneHTML, fotoDelleImprese, recensioniDelleImprese, bloccoFoto, bloccoRecensioni };

if (require.main === module) (async () => {
  const dir = __dirname;
  const files = fs.readdirSync(dir).filter((f) => /^imprese-.+\.html$/.test(f));
  console.log(`Trovate ${files.length} pagine città.\n`);

  let aggiornate = 0, vuote = 0, errori = 0;
  const CITTA = elencoCitta();

  for (const file of files) {
    const fp = path.join(dir, file);
    let html = fs.readFileSync(fp, 'utf8');

    // Città dall'H1 (più affidabile dello slug per accenti/spazi)
    const m = html.match(/<h1>\s*Imprese Edili e Artigiani a\s*(.+?)\s*<\/h1>/);
    const citta = m ? m[1].trim() : slugFromFile(file).replace(/-/g, ' ');

    let imprese;
    try {
      imprese = await fetchImprese(citta);
    } catch (e) {
      console.error(`✗ ${file}: ${e.message}`);
      errori++;
      continue;
    }

    // 20 dic 2026: prima i pezzi della citta' (stanno attaccati sotto le imprese)
    const rePezzi = new RegExp(`\\s*${P_START}[\\s\\S]*?${P_END}`, "");
    html = html.replace(rePezzi, '');
    // Rimuovi sezione precedente se presente
    const reOld = new RegExp(`\\s*${START}[\\s\\S]*?${END}\\s*`, "");  // 4 nov: si mangia anche gli a capo intorno, se no ogni giro aggiunge una riga vuota
    html = html.replace(reOld, '\n\n  ');
    const reClima = new RegExp(`\\s*${C_START}[\\s\\S]*?${C_END}\\s*`, "");
    html = html.replace(reClima, '\n\n  ');


    // 4 nov 2026: senza imprese -> noindex + fuori da sitemap; con imprese -> di nuovo su Google
    html = segnaPagina(html, !imprese.length);
    aggiornaSitemap(path.basename(file, '.html'), !imprese.length);

    if (!imprese.length) {
      // Nessuna impresa: pagina lasciata senza sezione (rimossa se c'era)
      fs.writeFileSync(fp, html, 'utf8');
      vuote++;
      console.log(`— ${citta}: nessuna impresa, sezione omessa, pagina nascosta a Google`);
      continue;
    }

    // Inserisci prima della cta-box
    // 29 ago 2026 — la sezione delle guide prezzi sta subito prima della cta-box:
    // ancorandosi a quella, le imprese locali restano SOPRA le guide su tutte
    // le pagine. Se la sezione guide non c'e', si torna alla cta-box.
    const anchor = html.includes('<div class="section" id="costi-lavori">')
      ? '<div class="section" id="costi-lavori">'
      : '<div class="cta-box">';
    if (!html.includes(anchor)) {
      console.error(`✗ ${file}: cta-box non trovata, salto`);
      errori++;
      continue;
    }
    /* 20 dic 2026 — LE IMPRESE IN CIMA. Prima stavano in fondo, dopo clima e
       comuni: Google leggeva prima il testo uguale in tutte le 106 citta' e
       scartava la pagina («scansionata, ma non indicizzata»). Adesso le imprese
       stanno subito sotto il titolo; clima e comuni restano dov'erano. */
    const cima = /\n\s*(<div class="section">\n  <h2>Trova professionisti a)/;
    const blocco = sezioneHTML(citta, imprese);
    const clima = bloccoClimaComuni(citta, CITTA);
    if (clima) html = html.replace(anchor, `${C_START}${clima}\n  ${C_END}\n\n  ${anchor}`);
    /* 20 dic 2026: foto, recensioni e Forum della citta' subito sotto le imprese */
    const foto = await fotoDelleImprese(imprese);
    const rec = await recensioniDelleImprese(imprese);
    const pezzi = `${bloccoFoto(citta, foto)}${bloccoRecensioni(citta, rec)}${bloccoForum(citta, await forumTutto())}`;
    const tuttoCima = pezzi ? `${blocco}\n\n  ${P_START}${pezzi}\n  ${P_END}` : blocco;
    if (cima.test(html)) html = html.replace(cima, (_t, sez) => `\n\n  ${tuttoCima}\n\n${sez}`);
    else html = html.replace(anchor, `${tuttoCima}\n\n  ${anchor}`);
    html = accorciaTestiFissi(html, citta, introCitta(citta, imprese, foto.length, rec.length), imprese);

    // Bonus: correggi l'URL .html nel JSON-LD LocalBusiness se presente
    html = html.replace(
      /("url":\s*"https:\/\/trovaimpresa\.com\/imprese-[^"]+?)\.html"/,
      '$1"'
    );

    fs.writeFileSync(fp, html, 'utf8');
    aggiornate++;
    console.log(`✓ ${citta}: ${imprese.length} imprese · ${foto.length} foto · ${rec.length} recensioni`);
  }

  console.log(`\nFatto. Aggiornate: ${aggiornate} · Senza imprese: ${vuote} · Errori: ${errori}`);
})();
