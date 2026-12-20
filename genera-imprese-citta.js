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
  const url = `${SUPABASE_URL}/rest/v1/imprese_pubbliche?select=id,nome,mestiere,tipo,citta,valutazione_media,piano,verificata,descrizione&${encodeURI(filtro)}&limit=1000`;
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
  const verificata = i.verificata
    ? '<span style="color:#0066ff;font-size:12px;font-weight:700;margin-left:6px;">✓ Verificata</span>' : '';
  const rating = i.valutazione_media > 0
    ? `<svg style="width:1.05em;height:1.05em;vertical-align:-.15em;display:inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/></svg> ${Number(i.valutazione_media).toFixed(1)}` : '<svg style="width:1.05em;height:1.05em;vertical-align:-.15em;display:inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/></svg> Nuova';
  const desc = i.descrizione
    ? `<p style="font-size:0.85rem;color:#666;margin:6px 0 0;line-height:1.4;">${esc(String(i.descrizione).slice(0, 120))}${i.descrizione.length > 120 ? '…' : ''}</p>` : '';
  return `    <a href="/profilo-impresa?id=${esc(i.id)}" style="display:block;background:white;border-radius:12px;padding:18px;box-shadow:0 2px 12px rgba(0,0,0,0.07);text-decoration:none;color:#1a1a1a;">
      <div style="font-weight:700;font-size:1rem;">${esc(i.nome || 'Impresa')}${badge}${verificata}</div>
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
    <p>Queste attività della zona di ${esc(citta)} sono registrate su TrovaImpresa. Visita i profili per vedere foto dei lavori, recensioni e richiedere un preventivo gratuito.</p>${pieno ? `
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
    <p>Le imprese di questa pagina lavorano a ${esc(c.nome)} e nei comuni intorno. Se abiti in uno di questi, sei nel posto giusto:</p>
    <p style="line-height:1.9;color:#33465c;">${pv.comuni.map(esc).join(' · ')}</p>
  </div>` : '';
  return `${clima ? `
  <div class="section" id="clima-citta">
    <h2>Il clima a ${esc(c.nome)} e i lavori in casa</h2>
    ${clima}
  </div>` : ''}${comuni}`;
}

// ---------- main ----------

module.exports = { cardHTML, sezioneHTML };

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
    if (cima.test(html)) html = html.replace(cima, (_t, sez) => `\n\n  ${blocco}\n\n${sez}`);
    else html = html.replace(anchor, `${blocco}\n\n  ${anchor}`);

    // Bonus: correggi l'URL .html nel JSON-LD LocalBusiness se presente
    html = html.replace(
      /("url":\s*"https:\/\/trovaimpresa\.com\/imprese-[^"]+?)\.html"/,
      '$1"'
    );

    fs.writeFileSync(fp, html, 'utf8');
    aggiornate++;
    console.log(`✓ ${citta}: ${imprese.length} imprese inserite`);
  }

  console.log(`\nFatto. Aggiornate: ${aggiornate} · Senza imprese: ${vuote} · Errori: ${errori}`);
})();
