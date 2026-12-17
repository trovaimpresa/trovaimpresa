// netlify/edge-functions/sito-host.js
// 4 dic 2026 — IL SITO DELLE IMPRESE SUL LORO INDIRIZZO
//
// Quando qualcuno apre  rossi.trovaimpresa.com  (anteprima) oppure
// www.rossi.it  (TrovaImpresa Studio Web), Netlify gli darebbe la HOME di TrovaImpresa.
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
//   6 dic 2026 sera: TOLTO /sitemap-siti.xml (elencava solo i Base, e il Base non
//     c'e' piu'). Ogni Star ha la sua sitemap sul suo .it.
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
  /* 12 dic 2026: i primi DUE lavori se il titolo resta sotto i 65 caratteri (prima solo il primo) */
  var cosa=lav.length?lav[0]:'';
  if(lav.length>1&&(nome+' — '+lav[0]+', '+lav[1]+(citta?' a '+citta:'')).length<=65) cosa=lav[0]+', '+lav[1];
  var titolo=nome+(cosa?' — '+cosa:'')+(citta?(cosa?' a ':' — ')+citta:'');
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

/* 6 dic 2026 sera — PAGINE DEI LAVORI (www.rossi.it/servizi/bagni).
   12 dic 2026 — REPARTI: la pagina c'e' SEMPRE (tolta la regola dei 60 lettere);
   g = va su Google (foto, prezzo, due righe o prima/dopo), se no noindex e fuori sitemap.
   ⚠️ sitoSlug, sitoPagine e sitoEuro sono COPIE ESATTE di quelle in js/sito-web-comune.js
      (banco: tools/banco-sito-pagine.mjs). Se ne cambi una, cambia anche l'altra. */
function sitoSlug(t) {
    return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/&/g, ' e ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
}
function sitoPagine(sito) {
    var s = sito || {}, P = (s.pagine && typeof s.pagine === 'object') ? s.pagine : {}, visti = {};
    if (s.piano !== 'star') return [];
    return (Array.isArray(s.lavori) ? s.lavori : []).map(function (l) {
      var x = P[l] || {}, slug = sitoSlug(l), pr = Number(x.prezzo), gg = Number(x.giorni);
      var y = { lavoro: String(l || '').trim(), slug: slug, t: String(x.t || '').replace(/\s+/g, ' ').trim(),
        v: (Array.isArray(x.v) ? x.v : []).map(function (y) { return String(y || '').trim(); }).filter(Boolean),
        f: (Array.isArray(x.f) ? x.f : []).filter(function (y) { return typeof y === 'string' && /^(https:\/\/|\/img\/)/.test(y); }),
        pd: sitoPd(x),
        prezzo: pr > 0 && pr <= 10000000 ? Math.round(pr) : 0,
        giorni: gg >= 1 && gg <= 999 ? Math.round(gg) : 0,
        r: typeof x.r === 'number' && x.r > 0 ? x.r : 0 };
      y.g = !!(y.t || y.f.length || y.prezzo || (Array.isArray(x.pd) ? x.pd : []).some(function (z) { return z && z.p && z.d; }));
      return y;
    }).filter(function (x) {
      if (!x.slug || visti[x.slug]) return false;
      visti[x.slug] = 1; return true;
    });
}
function sitoEuro(n) { return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' €'; }
  /* 6 dic 2026 notte — FOTO PRIMA/DOPO (solo Studio Web): pagine[lavoro].pd =
     [{ p: url foto prima, d: url foto dopo, z: zona, e: com'era, a: cosa abbiamo fatto }].
     Si vede SOLO con tutte e due le foto e la zona. Le pagine per ZONA
     (www.rossi.it/servizi/bagni/cittaducale) nascono solo dove c'e' un prima/dopo vero,
     in una zona diversa dalla citta' dell'impresa (quella e' gia' /servizi/bagni).
     ⚠️ COPIE ESATTE di js/sito-web-comune.js (banco: tools/banco-sito-pagine.mjs). */
const SITO_PD_MAX = { n: 6, z: 40, e: 200 };
function sitoPd(x) {
    return (Array.isArray(x && x.pd) ? x.pd : []).map(function (y) {
      y = y || {};
      var z = String(y.z || '').replace(/\s+/g, ' ').trim().slice(0, SITO_PD_MAX.z);
      return { p: String(y.p || ''), d: String(y.d || ''), z: z, zs: sitoSlug(z),
        e: String(y.e || '').replace(/\s+/g, ' ').trim().slice(0, SITO_PD_MAX.e),
        a: String(y.a || '').replace(/\s+/g, ' ').trim().slice(0, SITO_PD_MAX.e) };
    }).filter(function (y) {
      return /^(https:\/\/|\/img\/)/.test(y.p) && /^(https:\/\/|\/img\/)/.test(y.d) && !!y.zs;
    }).slice(0, SITO_PD_MAX.n);
}
  /* tutti i prima/dopo del sito, lavoro per lavoro (anche dei lavori senza pagina) */
function sitoPrimaDopo(sito) {
    var s = sito || {}, P = (s.pagine && typeof s.pagine === 'object') ? s.pagine : {}, out = [], visti = {};
    if (s.piano !== 'star') return [];
    (Array.isArray(s.lavori) ? s.lavori : []).forEach(function (l) {
      var slug = sitoSlug(l);
      if (!slug || visti[slug]) return;
      visti[slug] = 1;
      sitoPd(P[l]).forEach(function (y) { y.lavoro = String(l || '').trim(); y.slug = slug; out.push(y); });
    });
    return out;
}
  /* le pagine per zona: solo per i lavori che hanno gia' la loro pagina */
function sitoZone(sito, citta) {
    var c = sitoSlug(citta), out = [], visti = {};
    sitoPagine(sito).forEach(function (P) {
      P.pd.forEach(function (y) {
        if (y.zs === c) return;
        var k = P.slug + '/' + y.zs;
        if (!visti[k]) { visti[k] = { lavoro: P.lavoro, slug: P.slug, zona: y.z, zs: y.zs, t: P.t, pd: [] }; out.push(visti[k]); }
        visti[k].pd.push(y);
      });
    });
    return out;
}
  /* 12 dic 2026 — PASSO 5 GOOGLE: l'indirizzo del reparto porta la citta'.
     /servizi/bagni-rieti (reparto) e /servizi/bagni-cittaducale (zona).
     I vecchi /servizi/bagni e /servizi/bagni/cittaducale vanno in 301 sui nuovi.
     Se lo slug finisce gia' con la citta' (o non c'e' citta') non si ripete.
     ⚠️ sitoStrada e sitoCerca sono COPIATE in sito-host.js come le altre. */
  function sitoStrada(slug, citta) {
    var c = sitoSlug(citta);
    if (!c || slug === c || slug.slice(-c.length - 1) === '-' + c) return slug;
    return (slug + '-' + c).replace(/-+$/, '');
}
  /* chi sta in /servizi/<a>[/<b>]: { P, Z, rinvio } — rinvio = la strada nuova
     quando si e' arrivati da un indirizzo vecchio (301). null = non c'e'. */
  function sitoCerca(sito, citta, a, b) {
    a = String(a || '').toLowerCase(); b = String(b || '').toLowerCase();
    var PP = sitoPagine(sito), ZZ = sitoZone(sito, citta), i;
    var diP = function (slug) { return PP.filter(function (x) { return x.slug === slug; })[0] || null; };
    if (!a) return null;
    if (!b) {
      for (i = 0; i < PP.length; i++) if (sitoStrada(PP[i].slug, citta) === a) return { P: PP[i], Z: null, rinvio: '' };
      for (i = 0; i < ZZ.length; i++) if (sitoStrada(ZZ[i].slug, ZZ[i].zona) === a) return { P: diP(ZZ[i].slug), Z: ZZ[i], rinvio: '' };
      for (i = 0; i < PP.length; i++) if (PP[i].slug === a) return { P: PP[i], Z: null, rinvio: sitoStrada(PP[i].slug, citta) };
      return null;
    }
    for (i = 0; i < ZZ.length; i++) if (ZZ[i].slug === a && ZZ[i].zs === b) return { P: diP(a), Z: ZZ[i], rinvio: sitoStrada(a, ZZ[i].zona) };
    return null;
}
/* COPIA di titoloPagina e della descrizione in sito.html */
function titoloPagina(D, P) {
  const c = String(D.impresa.citta || '').trim();
  return P.lavoro + (c ? ' a ' + c : '') + ' — ' + D.impresa.nome;
}
/* 12 dic 2026: senza due righe la descrizione si fa coi dati veri del reparto */
function descrPagina(D, P) {
  var c = String(D.impresa.citta || '').trim();
  if (!P.t) return P.lavoro + (c ? ' a ' + c : '') + (P.prezzo ? ', a partire da ' + sitoEuro(P.prezzo) : '') + (P.giorni ? ', in circa ' + P.giorni + (P.giorni === 1 ? ' giorno' : ' giorni') : '') + '. Chiedi un preventivo a ' + D.impresa.nome + '.';
  var coda = P.prezzo ? ' A partire da ' + sitoEuro(P.prezzo) + '.' : '';
  var t = /[.!?…]$/.test(P.t) ? P.t : P.t + '.';
  if (t.length > 160 - coda.length) t = t.slice(0, 157 - coda.length).replace(/\s+\S*$/, '') + '…';
  return t + coda;
}
/* 12 dic 2026: /servizi/<a> (bagni-rieti, bagni-cittaducale) o il vecchio /servizi/<a>/<b> */
function pezziDi(pathname) { const m = pathname.match(/\/servizi\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?\/?$/i); return m ? [m[1].toLowerCase(), (m[2] || '').toLowerCase()] : null; }
/* COPIA di titoloZona e descrZona in sito.html */
function titoloZona(D, Z) { return Z.lavoro + ' a ' + Z.zona + ' — ' + D.impresa.nome; }
function descrZona(Z) {
  const y = Z.pd[0], e = String(y.e || '').trim(), t = (e ? 'Com’era: ' + e + (/[.!?…]$/.test(e) ? '' : '.') + ' ' : '') + (y.a ? 'Cosa abbiamo fatto: ' + y.a : '');
  const d = t.trim() || Z.t;
  return d.length > 160 ? d.slice(0, 157).replace(/\s+\S*$/, '') + '…' : d;
}

function indirizzoVero(S) {
  const dom = String(S.dominio || '').trim().toLowerCase()
    .replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  if (S.piano === 'star' && dom) return 'https://' + (dom.split('.').length === 2 ? 'www.' + dom : dom) + '/';
  return 'https://' + S.indirizzo + '.trovaimpresa.com/';
}

// 6 dic 2026 — DATI STRUTTURATI (JSON-LD «LocalBusiness») per Google.
// ⛔ Ci va SOLO quello che il sito mostra gia' a schermo (stesse regole di
//    contattiHtml in sito.html): telefono/WhatsApp/email solo se accesi nel
//    sito, via e numero civico solo sullo Studio Web (sul Base non si vedono).
// Niente voto medio: Google non mostra le stelle di recensioni raccolte
// dall'impresa stessa sul suo sito, e un dato che non usa e' solo rischio.
function httpsOk(u) { u = String(u || '').trim(); return /^https:\/\//i.test(u) ? u : ''; }
function socialOk(u, dom) {
  u = String(u || '').trim(); if (!u) return '';
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u.replace(/^\/+/, '');
  try { const x = new URL(u); return x.hostname.replace(/^www\./, '').indexOf(dom) === 0 ? x.href : ''; } catch (_e) { return ''; }
}
function datiStrutturati(D, url, descr) {
  const S = D.sito || {}, I = D.impresa || {}, k = S.contatti || {};
  const tipo = (I.tipo === 'impresa' || I.tipo === 'artigiano') ? 'HomeAndConstructionBusiness' : 'LocalBusiness';
  const o = { '@context': 'https://schema.org', '@type': tipo, '@id': url + '#impresa', name: String(I.nome || '').trim(), url: url };
  if (descr) o.description = descr;
  const tel = (k.telefono && k.telefono.on && k.telefono.numero) || (k.whatsapp && k.whatsapp.on && k.whatsapp.numero) || '';
  if (tel) o.telephone = String(tel).replace(/[^0-9+]/g, '');
  if (k.email && k.email.on && I.email) o.email = String(I.email).trim();
  const ind = { '@type': 'PostalAddress', addressCountry: 'IT' };
  if (I.citta) ind.addressLocality = String(I.citta).trim();
  if (I.provincia) ind.addressRegion = String(I.provincia).trim();
  if (S.piano === 'star' && I.indirizzo && String(I.indirizzo).trim()) ind.streetAddress = String(I.indirizzo).trim();
  if (ind.addressLocality) o.address = ind;
  /* 6 dic 2026: niente doppioni («Rieti, rieti»), senza badare alle maiuscole */
  const visti = new Set();
  const zone = [I.citta].concat(String(I.zone || '').split(/\s*[,;]\s*/)).map(x => String(x || '').trim())
    .filter(z => { const k = z.toLowerCase(); if (!z || visti.has(k)) return false; visti.add(k); return true; });
  if (zone.length) o.areaServed = zone.join(', ');
  const logo = httpsOk(I.logo_url);
  if (logo) o.logo = logo;
  const foto = [I.copertina].concat(Array.isArray(D.foto_lavori) ? D.foto_lavori.slice(0, 5) : [])
    .map(httpsOk).filter(Boolean);
  const imm = [...new Set(foto.length ? foto : (logo ? [logo] : []))];
  if (imm.length) o.image = imm;
  const social = [socialOk(S.facebook, 'facebook.com'), socialOk(S.instagram, 'instagram.com')].filter(Boolean);
  if (social.length) o.sameAs = social;
  // «<» scritto come <: nessun testo dell'impresa puo' chiudere lo script
  return '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>';
}

// 12 dic 2026 — PASSO 5: JSON-LD «Service» sulla pagina del reparto (e della zona).
// Solo dati che la pagina mostra: nome del reparto, zona, impresa, foto,
// e il prezzo «da» come offerta SOLO se l'impresa l'ha scritto.
function servizioLd(D, P, Z, casa, url, descr) {
  const I = D.impresa || {};
  const tipo = (I.tipo === 'impresa' || I.tipo === 'artigiano') ? 'HomeAndConstructionBusiness' : 'LocalBusiness';
  const dove = Z ? Z.zona : String(I.citta || '').trim();
  const o = { '@context': 'https://schema.org', '@type': 'Service', '@id': url + '#servizio',
    name: P.lavoro + (dove ? ' a ' + dove : ''), serviceType: P.lavoro, url: url,
    provider: { '@type': tipo, '@id': casa + '#impresa', name: String(I.nome || '').trim(), url: casa } };
  if (descr) o.description = descr;
  if (dove) o.areaServed = { '@type': 'City', name: dove };
  const imm = (Z ? Z.pd.map(y => y.d) : P.f.concat(P.pd.map(y => y.d))).map(httpsOk).filter(Boolean);
  if (imm.length) o.image = [...new Set(imm)].slice(0, 6);
  if (P.prezzo) o.offers = { '@type': 'Offer', priceCurrency: 'EUR', url: url,
    priceSpecification: { '@type': 'PriceSpecification', minPrice: P.prezzo, priceCurrency: 'EUR' } };
  return '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>';
}

function blocco(D, P, Z) {
  const T = Z ? { titolo: titoloZona(D, Z), descrizione: descrZona(Z) } : P ? { titolo: titoloPagina(D, P), descrizione: descrPagina(D, P) } : titoloDescr(D);
  const S = D.sito, I = D.impresa;
  const casa = indirizzoVero(S);
  const url = Z ? casa + 'servizi/' + sitoStrada(Z.slug, Z.zona) : P ? casa + 'servizi/' + sitoStrada(P.slug, I.citta) : casa;
  const foto = Array.isArray(D.foto_lavori) && D.foto_lavori.length ? D.foto_lavori[0] : '';
  const img = String(I.copertina || foto || I.logo_url || '').trim();
  const r = [
    '<!-- scritto dal bordo della rete: netlify/edge-functions/sito-host.js -->',
    `<meta name="description" content="${esc(T.descrizione)}">`,
    // 12 dic 2026: reparto senza foto, prezzo, righe ne' prima/dopo → la pagina c'e' ma Google no
    ...(P && !Z && !P.g ? ['<meta name="robots" content="noindex">'] : []),
    `<link rel="canonical" href="${esc(url)}">`,
    '<meta property="og:type" content="website">',
    `<meta property="og:site_name" content="${esc(I.nome)}">`,
    `<meta property="og:title" content="${esc(T.titolo)}">`,
    `<meta property="og:description" content="${esc(T.descrizione)}">`,
    `<meta property="og:url" content="${esc(url)}">`,
    '<meta property="og:locale" content="it_IT">'
  ];
  // 6 dic 2026 — senza foto ne' logo: l'anteprima disegnata (nome + colore),
  // fatta da netlify/functions/sito-immagine.mjs. Stessa cosa per l'icona:
  // il logo dell'impresa se c'e', se no le iniziali sul colore del sito.
  const fatte = 'https://trovaimpresa.com/sito-immagine/' + encodeURIComponent(S.indirizzo);
  const ogImg = /^https:\/\//i.test(img) ? img : fatte + '.png';
  r.push(`<meta property="og:image" content="${esc(ogImg)}">`);
  if (ogImg !== img) {
    r.push('<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">');
  }
  r.push('<meta name="twitter:card" content="summary_large_image">');
  const logo = String(I.logo_url || '').trim();
  if (/^https:\/\//i.test(logo)) {
    r.push(`<link rel="icon" href="${esc(logo)}">`, `<link rel="apple-touch-icon" href="${esc(logo)}">`);
  } else {
    r.push(`<link rel="icon" type="image/svg+xml" href="${esc(fatte)}-icona.svg">`,
      `<link rel="icon" type="image/png" sizes="180x180" href="${esc(fatte)}-icona.png">`,
      `<link rel="apple-touch-icon" href="${esc(fatte)}-icona.png">`);
  }
  r.push(datiStrutturati(D, casa, P ? titoloDescr(D).descrizione : T.descrizione));
  if (P && (Z || P.g)) r.push(servizioLd(D, P, Z, casa, url, T.descrizione));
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
    const citta = D.impresa && D.impresa.citta;
    const tutte = [casa].concat(sitoPagine(D.sito).filter(x => x.g).map(x => casa + 'servizi/' + sitoStrada(x.slug, citta)))
      .concat(sitoZone(D.sito, citta).map(z => casa + 'servizi/' + sitoStrada(z.slug, z.zona)));
    return risposta(XML + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + tutte.map(u => '  <url><loc>' + esc(u) + '</loc></url>\n').join('') + '</urlset>\n', 'application/xml');
  }
  const righe = ['User-agent: *', 'Allow: /', 'Sitemap: ' + origine + '/sitemap.xml'];
  return risposta(righe.join('\n') + '\n', 'text/plain');
}

// 12 dic 2026 — VELOCITA' (PageSpeed sul telefono era 85, serve 90+).
// 1) I dati del sito, gia' letti qui, si scrivono nella pagina (window.__SITO_D):
//    sito.html li usa subito, senza la seconda chiamata a sito_pubblico.
// 2) Sulla prima pagina, la foto grande in cima (la cosa piu' grande che Google
//    misura) si chiede SUBITO, insieme alla pagina, invece che dopo il JavaScript.
//    Stessa scelta di sito.html: copertina, se no la prima foto (fotoScelte);
//    niente foto con le testate «colore» e «logo».
function jsonSicuro(x) {
  return JSON.stringify(x).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}
function fotoInCima(D) {
  const s = D.sito || {}, i = D.impresa || {};
  const t = (s.aspetto || {}).testata;
  if (t === 'colore' || t === 'logo') return '';
  const f = (Array.isArray(s.foto) && s.foto.length) ? s.foto : (Array.isArray(D.foto_lavori) ? D.foto_lavori : []);
  const u = String(i.copertina || f.filter(Boolean)[0] || '');
  return /^https:\/\//.test(u) ? u : '';
}
/* COPIA ESATTA in sito.html — non cambiarne una sola (banco-sito-veloce) */
  function fotoW(u, w) {
    u = String(u || '');
    if (u.indexOf('https://nacvrsgkyfavykxjxszu.supabase.co/storage/v1/object/public/') !== 0) return u;
    return '/.netlify/images?url=' + encodeURIComponent(u) + '&w=' + w + '&q=75&fm=webp';
  }
function veloce(D, k, paginaInterna) {
  const foto = paginaInterna ? '' : fotoInCima(D);
  // la stessa foto che sito.html mette in cima: 900 sul telefono, 1600 sul computer
  return (foto ? '<link rel="preload" as="image" href="' + esc(fotoW(foto, 900)) + '" media="(max-width:820px)" fetchpriority="high">\n' +
                 '<link rel="preload" as="image" href="' + esc(fotoW(foto, 1600)) + '" media="(min-width:821px)" fetchpriority="high">\n' : '') +
    '<script>window.__SITO_D=' + jsonSicuro({ k: k, d: D }) + ';</script>\n';
}

function chiave(url, host) {
  const m = url.pathname.match(/^\/sito\/([a-z0-9-]+)(\/servizi\/[a-z0-9-]+(\/[a-z0-9-]+)?)?\/?$/i);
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

  // 6 dic 2026 — dominio .it dello Studio Web SENZA www (rossi.it): rinvio a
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
    // 6 dic 2026 sera: la pagina di un lavoro; se non c'e' (reparto tolto) → 404 e noindex
    // 12 dic 2026: /servizi/bagni-rieti; i vecchi /servizi/bagni e /servizi/bagni/cittaducale → 301
    const pz = pezziDi(url.pathname);
    const trovato = pz ? sitoCerca(D.sito, D.impresa.citta, pz[0], pz[1]) : null;
    if (trovato && trovato.rinvio && (trovato.rinvio !== pz[0] || pz[1])) {
      const nuovo = url.pathname.replace(/\/servizi\/.*$/, '/servizi/' + trovato.rinvio);
      return new Response(null, { status: 301, headers: { location: url.origin + nuovo + url.search, 'cache-control': 'public, max-age=0, must-revalidate' } });
    }
    const P = trovato ? trovato.P : null, Z = trovato ? trovato.Z : null;
    if (pz && !P) {
      const t404 = new Headers(risposta.headers);
      t404.set('content-type', 'text/html; charset=utf-8'); t404.delete('content-length');
      t404.set('cache-control', 'public, max-age=0, must-revalidate');
      return new Response(html.replace(/<meta name="description" content="">/, '<meta name="robots" content="noindex">'), { status: 404, headers: t404 });
    }
    const B = blocco(D, P, Z);
    html = html
      .replace(/<title>Sito<\/title>/, '<title>' + esc(B.titolo) + '</title>')
      .replace(/<meta name="description" content="">/, B.righe)
      .replace('</head>', () => veloce(D, k, !!pz) + '</head>');

    const testate = new Headers(risposta.headers);
    testate.set('content-type', 'text/html; charset=utf-8');
    testate.delete('content-length');
    testate.set('cache-control', 'public, max-age=0, must-revalidate');
    return new Response(html, { status: risposta.status, headers: testate });
  } catch (_e) {
    return risposta;
  }
};

export const config = { path: ['/', '/sito/*', '/servizi/*', '/robots.txt', '/sitemap.xml', '/sito-robots/*', '/sito-sitemap/*'] };
