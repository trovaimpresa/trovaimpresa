// netlify/edge-functions/sito-host.js
// 4 dic 2026 — IL SITO DELLE IMPRESE SUL LORO INDIRIZZO
//
// Quando qualcuno apre  rossi.trovaimpresa.com  (Sito Base) oppure
// www.rossi.it  (Sito Star), Netlify gli darebbe la HOME di TrovaImpresa.
// Questa funzione, sulla pagina «/», gli da' invece lo stampo del
// sito (sito.html), che legge da solo il nome dall'indirizzo.
//
// 4 dic 2026 sera — TITOLO E DESCRIZIONE SCRITTI DAL SERVER.
// Prima il titolo lo metteva solo il JavaScript: chi legge l'HTML com'e'
// arriva (WhatsApp, Facebook, a volte Google) vedeva «Sito» e niente
// descrizione. Ora qui si chiede il sito a Supabase (sito_pubblico) e si
// scrivono nel <head>: title, description, canonical e anteprima (og:).
// Gira anche su /sito/<nome>, che e' lo stesso stampo.
//
// 6 dic 2026 — SITEMAP E ROBOTS PER OGNI SITO (Google li deve trovare).
//   /robots.txt e /sitemap.xml sul dominio Star (www.rossi.it): letti dall'host.
//   /sito-robots/<nome> e /sito-sitemap/<nome>: li chiede il Worker di Cloudflare
//     per nome.trovaimpresa.com (il Worker passa da trovaimpresa.com, qui l'host
//     non dice di quale impresa si parla: serve il nome nella strada).
//   /sitemap-siti.xml: l'ELENCO UNICO di tutti i siti attivi (funzione SQL
//     sito_elenco). Sta nel robots.txt di trovaimpresa.com.
//   Sito non trovato o in bozza: la strada passa intatta (come prima).
//
// ⚠️ `titoloDescr` qui sotto e' la COPIA ESATTA di quella in sito.html.
//    Se ne cambi una, cambia anche l'altra (banco: tools/banco-sito-meta.mjs).
// ⚠️ NEL DUBBIO LA PAGINA PASSA INTATTA: qualsiasi errore = stampo com'e'.
// ⚠️ Sui nostri indirizzi (trovaimpresa.com, www., .it, netlify.app) la
//    pagina «/» e' la HOME: non si tocca e non si legge nemmeno.
// ⚠️ Niente cache sulla rete di Netlify: «/» e' la stessa strada per tutti
//    i siti, e una cache sbagliata darebbe a un'impresa il titolo di un'altra.

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') || 'https://nacvrsgkyfavykxjxszu.supabase.co';
const SUPABASE_ANON = (k => (k && !k.startsWith('eyJ')) ? k : 'sb_publishable_TnPNRwYVQu3IlwY4GpZsUg_okv0sI0R')(Deno.env.get('SUPABASE_ANON_KEY'));

const NOSTRI = new Set([
  'trovaimpresa.com', 'www.trovaimpresa.com',
  'trovaimpresa.it', 'www.trovaimpresa.it',
  'localhost', '127.0.0.1'
]);

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* COPIA ESATTA in sito.html — non cambiarne una sola */
function titoloDescr(D){
  var i=(D&&D.impresa)||{},s=(D&&D.sito)||{};
  var nome=String(i.nome||'').trim()||'Impresa';
  var citta=String(i.citta||'').trim();
  var lav=Array.isArray(s.lavori)?s.lavori.filter(Boolean).map(function(x){return String(x).trim();}):[];
  var titolo=nome+(lav.length?' — '+lav[0]:'')+(citta?(lav.length?' a ':' — ')+citta:'');
  var frase=String(s.frase||'').replace(/\s+/g,' ').trim();
  var pezzi=[];
  pezzi.push(frase?(/[.!?…]$/.test(frase)?frase:frase+'.'):nome+'.');
  if(lav.length) pezzi.push(lav.join(', ')+(citta?' a '+citta:'')+'.');
  else if(citta) pezzi.push('Lavoriamo a '+citta+' e dintorni.');
  pezzi.push('Chiedi un preventivo.');
  var descr=pezzi.join(' ');
  if(descr.length>300) descr=descr.slice(0,297).replace(/\s+\S*$/,'')+'…';
  return {titolo:titolo,descrizione:descr};
}

function indirizzoVero(S) {
  const dom = String(S.dominio || '').trim().toLowerCase()
    .replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  if (S.piano === 'star' && dom) return 'https://' + (dom.split('.').length === 2 ? 'www.' + dom : dom) + '/';
  return 'https://' + S.indirizzo + '.trovaimpresa.com/';
}

function blocco(D) {
  const T = titoloDescr(D);
  const S = D.sito, I = D.impresa;
  const url = indirizzoVero(S);
  const foto = Array.isArray(D.foto_lavori) && D.foto_lavori.length ? D.foto_lavori[0] : '';
  const img = String(I.copertina || foto || I.logo_url || '').trim();
  const r = [
    '<!-- scritto dal bordo della rete: netlify/edge-functions/sito-host.js -->',
    `<meta name="description" content="${esc(T.descrizione)}">`,
    `<link rel="canonical" href="${esc(url)}">`,
    '<meta property="og:type" content="website">',
    `<meta property="og:site_name" content="${esc(I.nome)}">`,
    `<meta property="og:title" content="${esc(T.titolo)}">`,
    `<meta property="og:description" content="${esc(T.descrizione)}">`,
    `<meta property="og:url" content="${esc(url)}">`,
    '<meta property="og:locale" content="it_IT">'
  ];
  if (/^https:\/\//i.test(img)) {
    r.push(`<meta property="og:image" content="${esc(img)}">`);
    r.push('<meta name="twitter:card" content="summary_large_image">');
  }
  return { titolo: T.titolo, righe: r.join('\n') };
}


const XML = '<?xml version="1.0" encoding="UTF-8"?>\n';
function risposta(corpo, tipo, cache) {
  return new Response(corpo, { status: 200, headers: {
    'content-type': tipo + '; charset=utf-8',
    'cache-control': cache || 'public, max-age=0, must-revalidate'
  } });
}

async function rpc(nome, corpo) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${nome}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}`, 'content-type': 'application/json' },
    body: JSON.stringify(corpo || {})
  });
  if (!r.ok) throw new Error('rpc ' + nome + ' ' + r.status);
  return r.json();
}

// robots.txt e sitemap.xml di UN sito. null = non e' un sito attivo (la strada passa com'e').
async function fileDelSito(tipo, k) {
  if (!/^[a-z0-9.-]{2,80}$/.test(k)) return null;
  const D = await rpc('sito_pubblico', { _indirizzo: k });
  if (!D || !D.sito || D.sito.stato !== 'attivo') return null;
  const casa = indirizzoVero(D.sito);
  const origine = new URL(casa).origin;
  if (tipo === 'sitemap') {
    return risposta(XML + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>' + esc(casa) + '</loc></url>\n</urlset>\n', 'application/xml');
  }
  const righe = ['User-agent: *', 'Allow: /', 'Sitemap: ' + origine + '/sitemap.xml'];
  if (D.sito.piano === 'star') righe.push('Sitemap: https://trovaimpresa.com/sitemap-siti.xml');
  return risposta(righe.join('\n') + '\n', 'text/plain');
}

// l'elenco unico di tutti i siti accesi: in cima gli ultimi cambiati
async function elencoSiti() {
  const L = await rpc('sito_elenco');
  const righe = (Array.isArray(L) ? L : []).slice(0, 50000).map(x => {
    const loc = indirizzoVero({ piano: x.piano, dominio: x.dominio, indirizzo: x.indirizzo });
    const d = String(x.aggiornato || '').slice(0, 10);
    return '  <url><loc>' + esc(loc) + '</loc>' + (/^\d{4}-\d{2}-\d{2}$/.test(d) ? '<lastmod>' + d + '</lastmod>' : '') + '</url>';
  });
  return risposta(XML + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + righe.join('\n') + '\n</urlset>\n',
    'application/xml', 'public, max-age=3600');
}

function chiave(url, host) {
  const m = url.pathname.match(/^\/sito\/([a-z0-9-]+)\/?$/i);
  if (m) return m[1].toLowerCase();
  if (host.endsWith('.trovaimpresa.com')) return host.replace(/\.trovaimpresa\.com$/, '');
  return host.replace(/^www\./, '');
}

export default async (request, context) => {
  const url = new URL(request.url);
  const host = url.hostname.toLowerCase();
  const suSito = url.pathname.startsWith('/sito/');
  const nostro = NOSTRI.has(host) || host.endsWith('.netlify.app');

  // 6 dic 2026 — sitemap e robots dei siti delle imprese
  const p = url.pathname;
  if (p === '/sitemap-siti.xml') {
    try { return await elencoSiti(); } catch (_e) { return new Response('elenco non disponibile', { status: 503 }); }
  }
  const mf = p.match(/^\/sito-(robots|sitemap)\/([a-z0-9-]{2,40})\/?$/);
  const fileSito = mf || ((p === '/robots.txt' || p === '/sitemap.xml') && !nostro ? [null, p === '/robots.txt' ? 'robots' : 'sitemap', chiave(url, host)] : null);
  if (fileSito) {
    try {
      const f = await fileDelSito(fileSito[1], fileSito[2]);
      if (f) return f;
    } catch (_e) { /* nel dubbio: la strada passa com'e' */ }
    return context.next();
  }

  // la home di TrovaImpresa: passa senza nemmeno leggerla
  if (!suSito && nostro) return context.next();

  // 6 dic 2026 — dominio .it dello Star SENZA www (rossi.it): rinvio a
  // www.rossi.it, la versione vera (canonical e indirizzoVero() usano www).
  // Solo nomi di due pezzi che non sono nostri: i sottodomini
  // nome.trovaimpresa.com e i .netlify.app restano com'e'.
  if (!nostro && !host.endsWith('.trovaimpresa.com') && host.split('.').length === 2) {
    return Response.redirect('https://www.' + host + url.pathname + url.search, 301);
  }

  const risposta = suSito ? await context.next() : await context.rewrite('/sito.html');
  try {
    if (!(risposta.headers.get('content-type') || '').includes('text/html')) return risposta;
    const k = chiave(url, host);
    if (!/^[a-z0-9.-]{2,80}$/.test(k)) return risposta;

    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/sito_pubblico`, {
      method: 'POST',
      headers: { apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}`, 'content-type': 'application/json' },
      body: JSON.stringify({ _indirizzo: k })
    });
    if (!r.ok) return risposta;
    const D = await r.json();
    // sito che non c'e' o in bozza: lo stampo esce com'e' (ci pensa il JS)
    if (!D || !D.sito || !D.impresa || D.sito.stato !== 'attivo') return risposta;

    let html = await risposta.text();
    if (!/<title>Sito<\/title>/.test(html)) return new Response(html, risposta);
    const B = blocco(D);
    html = html
      .replace(/<title>Sito<\/title>/, '<title>' + esc(B.titolo) + '</title>')
      .replace(/<meta name="description" content="">/, B.righe);

    const testate = new Headers(risposta.headers);
    testate.set('content-type', 'text/html; charset=utf-8');
    testate.delete('content-length');
    testate.set('cache-control', 'public, max-age=0, must-revalidate');
    return new Response(html, { status: risposta.status, headers: testate });
  } catch (_e) {
    return risposta;
  }
};

export const config = { path: ['/', '/sito/*', '/robots.txt', '/sitemap.xml', '/sito-robots/*', '/sito-sitemap/*', '/sitemap-siti.xml'] };
