/* ============================================================
   genera-calcinacci-citta.js
   TrovaImpresa — esegui con:  node genera-calcinacci-citta.js [--out cartella]

   Crea le pagine «Dove buttare i calcinacci a <citta>» e la pagina
   nazionale «dove-buttare-i-calcinacci».

   DECISIONE DI ALEX, 16 dic 2026: pagine SOLO nelle citta' dove c'e'
   davvero un'impresa iscritta con la voce «Sgomberi / Traslochi».
   Niente pagine vuote (stessa regola delle pagine mestiere+citta').
   Le altre citta' nascono quando si iscrive una ditta e si rilancia
   lo script.

   ⚠️ I DATI VENGONO DA `dati-calcinacci.json`: sono le imprese vere
   lette dal database (vista imprese_pubbliche). Per rifarlo: nel
   database cercare le imprese con «Sgomberi / Traslochi» fra i mestieri.
   Nessuna impresa presa da elenchi pubblici.

   ⚠️ NIENTE REGOLE LOCALI INVENTATE: ogni comune ha le sue regole
   per l'isola ecologica. Le pagine dicono di chiedere al comune e al
   gestore dei rifiuti; non nominano isole ecologiche, orari o limiti.
   NIENTE PREZZI: non ne abbiamo di veri.

   Lo scheletro grafico (CSS, barra, piede) e' preso da
   `muratore-rieti.html`, cosi' resta uguale alle altre pagine citta'.
   ============================================================ */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const BASE = 'https://trovaimpresa.com';
const TODAY = new Date().toISOString().slice(0, 10);
const argOut = process.argv.indexOf('--out');
const OUT = argOut > -1 ? path.resolve(process.argv[argOut + 1]) : ROOT;

const dati = JSON.parse(fs.readFileSync(path.join(ROOT, 'dati-calcinacci.json'), 'utf8'));

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* ---------- lo scheletro preso da una pagina che esiste ---------- */
const modello = fs.readFileSync(path.join(ROOT, 'muratore-rieti.html'), 'utf8');
const STILE = (modello.match(/<style>[\s\S]*?<\/style>/) || [''])[0];
const LINK_CSS = (modello.match(/<link rel="stylesheet" href="\/css\/mobile\.css[^>]*>\s*<link rel="stylesheet" href="\/css\/pagine-citta\.css[^>]*>/) || [''])[0];
const BARRA = (modello.match(/<body>[\s\S]*?(?=<div class="hero">)/) || [''])[0];
const PIEDE = (modello.match(/<footer>[\s\S]*<\/html>\s*$/) || [''])[0];
if (!STILE || !LINK_CSS || !BARRA || !PIEDE) {
  console.error('Non riesco a leggere lo scheletro da muratore-rieti.html: pagina cambiata?');
  process.exit(1);
}

/* ---------- testi nazionali (uguali ovunque, solo cose verificabili) ---------- */
const TESTO = {
  speciali: [
    'I calcinacci, le macerie e i materiali che escono da un lavoro edile (mattoni, cemento, piastrelle, intonaco) sono <strong>rifiuti speciali</strong>. Nell\'elenco europeo stanno al capitolo 17, con codici come 17 01 01 (cemento), 17 01 02 (mattoni), 17 01 07 (miscugli di cemento, mattoni e ceramiche) e 17 09 04 (rifiuti misti da costruzione e demolizione).',
    'Non vanno nel cassonetto di casa e non si lasciano in strada o in campagna: abbandonarli è un reato ambientale. E non sono tutti uguali: se nei calcinacci c\'è amianto, o materiali contaminati, cambia tutto e serve una ditta specializzata.'
  ],
  piccole: [
    'Se i lavori li fai tu, in casa tua, e le quantità sono piccole, molti comuni accettano le macerie all\'isola ecologica. Ma ogni comune decide da solo: se le prende, quanti sacchi per volta, quali giorni, con quali documenti.',
    'Prima di caricare l\'auto <strong>chiama il comune o il gestore dei rifiuti</strong> e chiedi se accettano calcinacci da privati e in che quantità. Se ti dicono di no, o se le quantità sono grandi, serve una ditta autorizzata.'
  ],
  impresa: [
    'Se i lavori li fa un\'impresa, è lei che si occupa delle macerie: deve portarle a un impianto autorizzato e darti copia del formulario. Chiedilo prima di firmare e controlla che nel preventivo lo smaltimento ci sia, o che sia scritto come voce a parte.'
  ],
  ditta: [
    'Se vuoi far portare via le macerie, rivolgiti a una ditta <strong>iscritta all\'Albo nazionale dei gestori ambientali</strong>. La ditta ti rilascia il <strong>formulario di identificazione del rifiuto</strong>, e una delle copie, firmata dall\'impianto che le riceve, torna a te: di solito entro 3 mesi. Conservala: è la prova che le macerie sono arrivate dove dovevano.',
    'Il motivo è semplice: chi produce il rifiuto resta responsabile finché non è sicuro che sia stato smaltito bene. Con la copia del formulario e la ditta autorizzata, la tua parte è a posto.'
  ],
  chiedere: [
    'Se è iscritta all\'Albo gestori ambientali, e per quali tipi di rifiuto',
    'Se rilascia il formulario, e se ti riporta la copia firmata dall\'impianto',
    'In quale impianto porta le macerie',
    'Il prezzo scritto prima, con ritiro e smaltimento: a corpo o a viaggio, e se il costo di smaltimento è compreso'
  ],
  faq: [
    { d: 'Posso buttare i calcinacci nel cassonetto?', r: 'No. Sono rifiuti speciali: nel cassonetto non vanno e abbandonarli è un illecito. Per piccole quantità chiedi al comune se l\'isola ecologica li accetta; per le altre serve una ditta autorizzata.' },
    { d: 'Quanti sacchi di calcinacci posso portare all\'isola ecologica?', r: 'Dipende dal comune: non c\'è un numero uguale per tutti. Alcuni accettano piccole quantità da lavori fatti in casa propria, altri non li accettano. Chiedi al tuo comune o al gestore dei rifiuti prima di partire.' },
    { d: 'Chi paga lo smaltimento dei calcinacci?', r: 'Se i lavori li fa un\'impresa, lo smaltimento deve essere nel preventivo, dentro il prezzo o come voce a parte. Controllalo prima di firmare: è una delle voci che più spesso mancano.' }
  ]
};

function liste(arr) { return arr.map(v => `    <p>${v}</p>`).join('\n'); }
function elenco(arr) { return arr.map(v => `      <li>${v}</li>`).join('\n'); }

/* ---------- pezzi della pagina ---------- */
function testa(titolo, descr, canonical, schemi, nomeCitta) {
  const sc = schemi.map(s => `<script type="application/ld+json">\n${JSON.stringify(s)}\n</script>`).join('\n');
  return `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="canonical" href="${canonical}">
<title>${esc(titolo)}</title>
<meta name="description" content="${esc(descr)}">
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;600;700&family=Playfair+Display:wght@700&display=swap" rel="stylesheet">
${STILE}
${LINK_CSS}
${sc}
</head>
`;
}

function schemiComuni(titolo, descr, url, faq, nomeCitta) {
  const s = [
    {
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: faq.map(f => ({ '@type': 'Question', name: f.d, acceptedAnswer: { '@type': 'Answer', text: f.r } }))
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: nomeCitta
        ? [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE}/` },
          { '@type': 'ListItem', position: 2, name: `Imprese a ${nomeCitta}`, item: `${BASE}/imprese-${slugDi(nomeCitta)}` },
          { '@type': 'ListItem', position: 3, name: `Dove buttare i calcinacci a ${nomeCitta}`, item: url }
        ]
        : [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE}/` },
          { '@type': 'ListItem', position: 2, name: 'Dove buttare i calcinacci', item: url }
        ]
    }
  ];
  return s;
}

function slugDi(nome) {
  const c = dati.citta.find(x => x.nome === nome);
  return c ? c.slug : nome.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

function cartellino(i) {
  const nota = i.nota
    ? `<div style="font-size:0.9rem;color:#33465c;margin-top:8px;line-height:1.5;">${esc(i.nota)}</div>`
    : `<div style="font-size:0.9rem;color:#33465c;margin-top:8px;line-height:1.5;">Iscritta come «Sgomberi e traslochi». Chiedile se porta le macerie in discarica e se rilascia il formulario.</div>`;
  return `    <a href="/profilo-impresa?id=${i.id}" style="display:block;background:white;border-radius:12px;padding:18px;box-shadow:0 2px 12px rgba(0,0,0,0.07);text-decoration:none;color:#1a1a1a;">
      <div style="font-weight:700;font-size:1.05rem;">${esc(i.nome)}</div>
      <div style="font-size:0.9rem;color:#555;margin-top:4px;">${esc(i.citta)}${i.provincia && i.provincia !== i.citta ? ' (' + esc(i.provincia) + ')' : ''}</div>
${nota}
    </a>`;
}

function paginaCitta(c, imprese) {
  const url = `${BASE}/dove-buttare-i-calcinacci-${c.slug}`;
  const titolo = `Dove buttare i calcinacci a ${c.nome}: cosa fare e chi li porta via | TrovaImpresa`;
  const descr = `Dove buttare i calcinacci a ${c.nome}: cosa dice la legge, quando basta l'isola ecologica e chi, a ${c.nome}, li porta via con il formulario.`;
  const faq = TESTO.faq;
  const schemi = schemiComuni(titolo, descr, url, faq, c.nome);
  const ancheDa = dati.citta.filter(x => x.slug !== c.slug)
    .map(x => `<a href="/dove-buttare-i-calcinacci-${x.slug}">${esc(x.nome)}</a>`).join(' · ');
  const faqHtml = faq.map(f => `    <h3>${f.d}</h3>\n    <p>${f.r}</p>`).join('\n');
  return testa(titolo, descr, url, schemi, c.nome) + BARRA + `<div class="hero">
  <h1>Dove buttare i calcinacci a ${esc(c.nome)}</h1>
  <p>Cosa fare delle macerie dei lavori, quando basta l'isola ecologica e chi a ${esc(c.nome)} le porta via con il formulario.</p>
  <a href="/cerca-imprese?citta=${encodeURIComponent(c.nome)}" class="hero-btn">Chiedi un preventivo a ${esc(c.nome)}</a>
</div>

<div class="section">
  <div class="prezzo-box">
    <div class="prezzo-cifra">Le macerie sono rifiuti speciali</div>
${liste(TESTO.speciali)}
  </div>
  <h2>Piccole quantità, lavori fatti in casa tua</h2>
${liste(TESTO.piccole)}
  <h2>Se i lavori li fa un'impresa</h2>
${liste(TESTO.impresa)}
  <h2>Se vuoi far portare via le macerie</h2>
${liste(TESTO.ditta)}
  <h2>Cosa chiedere alla ditta prima di dire sì</h2>
  <ul>
${elenco(TESTO.chiedere)}
  </ul>
</div>

<div class="section" style="padding-top:0;" id="imprese-locali">
  <h2>A ${esc(c.nome)}: chi trovi su TrovaImpresa</h2>
  <p>Queste attività sono iscritte a TrovaImpresa come sgomberi e traslochi nella zona di ${esc(c.nome)}. Apri il profilo e chiedi direttamente quello che ti serve.</p>
  <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px;margin:24px 0;">
${imprese.map(cartellino).join('\n')}
  </div>
  <p style="text-align:center;"><a href="/cerca-imprese?citta=${encodeURIComponent(c.nome)}" style="color:#0066ff;font-weight:700;">Vedi tutte le imprese a ${esc(c.nome)} →</a></p>
</div>

<div class="section" style="padding-top:0;">
  <h2>Domande frequenti</h2>
${faqHtml}
</div>

<div class="section" style="padding-top:0;">
  <div class="section" id="altre-pagine" style="padding:0;">
    <h2>Altre pagine utili</h2>
    <p style="line-height:2.1;"><a href="/dove-buttare-i-calcinacci">La guida per tutta Italia</a> · <a href="/imprese-${c.slug}">Tutte le imprese e gli artigiani a ${esc(c.nome)}</a> · <a href="/quanto-costa-rifare-il-bagno">Quanto costa rifare il bagno</a></p>
  </div>
${ancheDa ? `  <div class="section" id="altre-citta" style="padding:32px 0 0;">
    <h2>Dove buttare i calcinacci in altre città</h2>
    <p style="line-height:2.1;">${ancheDa}</p>
  </div>
` : ''}
  <div class="cta-box">
    <h2>Hai una ditta di sgomberi o smaltimento a ${esc(c.nome)}?</h2>
    <p>Registrati gratis su TrovaImpresa e compari in questa pagina, dove i clienti cercano proprio questo.</p>
    <a href="/registrazione-artigiano.html" style="background:#e8733a;color:white;padding:14px 32px;border-radius:30px;font-weight:700;text-decoration:none;font-size:1rem;">Registrati gratis →</a>
  </div>
</div>

` + PIEDE.replace('data-citta="Rieti"', `data-citta="${esc(c.nome)}"`);
}

function paginaNazionale(citta) {
  const url = `${BASE}/dove-buttare-i-calcinacci`;
  const titolo = 'Dove buttare i calcinacci: cosa dice la legge e come fare | TrovaImpresa';
  const descr = 'Dove buttare i calcinacci dopo un lavoro in casa: quando basta l\'isola ecologica, quando serve una ditta autorizzata e cosa chiedere.';
  const faq = TESTO.faq;
  const schemi = schemiComuni(titolo, descr, url, faq, null);
  const lista = citta.map(x => `<a href="/dove-buttare-i-calcinacci-${x.slug}">${esc(x.nome)}</a>`).join(' · ');
  const faqHtml = faq.map(f => `    <h3>${f.d}</h3>\n    <p>${f.r}</p>`).join('\n');
  return testa(titolo, descr, url, schemi, null) + BARRA + `<div class="hero">
  <h1>Dove buttare i calcinacci</h1>
  <p>Cosa fare delle macerie dopo un lavoro in casa: l'isola ecologica, la ditta autorizzata, il formulario.</p>
  <a href="/cerca-imprese" class="hero-btn">Chiedi un preventivo</a>
</div>

<div class="section">
  <div class="prezzo-box">
    <div class="prezzo-cifra">Le macerie sono rifiuti speciali</div>
${liste(TESTO.speciali)}
  </div>
  <h2>Piccole quantità, lavori fatti in casa tua</h2>
${liste(TESTO.piccole)}
  <h2>Se i lavori li fa un'impresa</h2>
${liste(TESTO.impresa)}
  <h2>Se vuoi far portare via le macerie</h2>
${liste(TESTO.ditta)}
  <h2>Cosa chiedere alla ditta prima di dire sì</h2>
  <ul>
${elenco(TESTO.chiedere)}
  </ul>
</div>

<div class="section" style="padding-top:0;">
  <h2>Dove buttare i calcinacci nella tua città</h2>
  <p>Per queste città trovi anche le ditte di sgomberi iscritte a TrovaImpresa:</p>
  <p style="line-height:2.1;">${lista}</p>
  <h2>Domande frequenti</h2>
${faqHtml}
  <div class="cta-box">
    <h2>Hai una ditta di sgomberi o smaltimento?</h2>
    <p>Registrati gratis su TrovaImpresa e compari nella pagina della tua città.</p>
    <a href="/registrazione-artigiano.html" style="background:#e8733a;color:white;padding:14px 32px;border-radius:30px;font-weight:700;text-decoration:none;font-size:1rem;">Registrati gratis →</a>
  </div>
</div>

` + PIEDE.replace('data-spazi="imprese-sx,imprese-dx" data-citta="Rieti"', 'data-spazi="imprese-sx,imprese-dx"');
}

/* ---------- si scrive ---------- */
fs.mkdirSync(OUT, { recursive: true });
const scritte = [];
for (const c of dati.citta) {
  const imprese = dati.imprese.filter(i => i.citta_pagina === c.slug);
  if (!imprese.length) continue; // niente pagine vuote
  const f = `dove-buttare-i-calcinacci-${c.slug}.html`;
  fs.writeFileSync(path.join(OUT, f), paginaCitta(c, imprese));
  scritte.push({ slug: c.slug, file: f });
}
const conPagina = dati.citta.filter(c => scritte.some(s => s.slug === c.slug));
fs.writeFileSync(path.join(OUT, 'dove-buttare-i-calcinacci.html'), paginaNazionale(conPagina));

const urls = ['dove-buttare-i-calcinacci'].concat(scritte.map(s => s.file.replace(/\.html$/, '')));
const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map(u => `  <url><loc>${BASE}/${u}</loc><lastmod>${TODAY}</lastmod></url>`).join('\n') + '\n</urlset>\n';
fs.writeFileSync(path.join(OUT, 'sitemap-calcinacci.xml'), sitemap);
console.log('Pagine scritte:', urls.length, '→', urls.join(', '));
