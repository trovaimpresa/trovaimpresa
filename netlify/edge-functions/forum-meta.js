// netlify/edge-functions/forum-meta.js
//
// ⛔ 8 DICEMBRE 2026 — LA DOMANDA DEL FORUM, SCRITTA PRIMA DI SPEDIRE.
//
// PERCHE' ESISTE. `forum-richiesta.html` arriva vuota: titolo uguale per tutte
// («Richiesta | Forum Edilizia»), niente testo. Domanda e risposte le scrive
// js/forum.js DOPO. Google al primo passaggio vedeva una pagina vuota, e una
// domanda che non esiste rispondeva «200 tutto ok» (soft 404).
// Questa funzione gira sul bordo della rete, legge ?s= dall'indirizzo, chiede
// la domanda e le risposte a Supabase e scrive SUBITO nella pagina:
// titolo, descrizione, canonical, robots, og, dati strutturati e il testo.
// js/forum.js poi ridisegna la stessa domanda coi pulsanti (vota, rispondi…).
//
// ⚠️ REGOLA NUMERO UNO (come scheda-meta.js): NEL DUBBIO, LA PAGINA PASSA
// INTATTA. Supabase giu', errore, segnaposto sparito → la pagina esce com'era.
// Solo quando Supabase risponde BENE e la domanda non c'e' → 404 vero.
//
// ⚠️ La regola «va a Google» e' la stessa di seo() in js/forum.js:
// almeno una risposta non dell'autore lunga almeno 200 caratteri.
// Se cambia li', va cambiata anche qui.
//
// ⚠️ COSTA: gira a ogni apertura, ma la rete di Netlify tiene la risposta
// un'ora. Per spegnerla: togliere `path` in fondo.
// Il link dell'autore (&g=…) non si tocca: e' una pagina privata.

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') || 'https://nacvrsgkyfavykxjxszu.supabase.co';
const SUPABASE_ANON = (k => (k && !k.startsWith('eyJ')) ? k : 'sb_publishable_TnPNRwYVQu3IlwY4GpZsUg_okv0sI0R')(Deno.env.get('SUPABASE_ANON_KEY'));
const SITO = 'https://trovaimpresa.com';

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const nl2br = s => esc(s).replace(/\n/g, '<br>');
const iniziale = n => esc(String(n || '?').trim().charAt(0).toUpperCase() || '?');
function data(iso) {
  try { return new Date(iso).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Rome' }); }
  catch (_e) { return ''; }
}
function fotoOk(u) {
  return typeof u === 'string' && (u.indexOf(SUPABASE_URL + '/storage/v1/object/public/') === 0 || u.indexOf(SITO + '/img/forum/') === 0);
}
// dentro <script type="application/ld+json"> un «</script>» scritto da un utente chiuderebbe il tag
const ldSicuro = o => JSON.stringify(o).replace(/</g, '\\u003c');

async function leggi(tabella, q) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${tabella}?${q}`, {
    headers: { apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}` }
  });
  if (!r.ok) throw new Error('Supabase ' + r.status);
  const j = await r.json();
  if (!Array.isArray(j)) throw new Error('risposta strana');
  return j;
}

// stessi pezzi e stesse classi di htmlPost()/htmlCommento() in js/forum.js,
// senza pulsanti: cosi' quando il JavaScript ridisegna non salta niente
function htmlCommento(c) {
  const autore = c.autore === true, ospite = c.ospite === true;
  const nome = c.impresa_nome || (autore ? 'Autore' : ospite ? 'Ospite' : 'Impresa');
  const intest = autore
    ? '<b>' + esc(nome) + '</b><span class="f-tag-aut">Autore</span>'
    : ospite ? '<b>' + esc(nome) + '</b>'
    : '<a href="/profilo-impresa?id=' + encodeURIComponent(c.impresa_id) + '">' + esc(nome) + '</a><span class="f-tag-imp">Impresa</span>' +
      (c.impresa_mestiere ? ' · ' + esc(c.impresa_mestiere) : '');
  return '<div class="f-c"><div class="f-av' + (autore ? ' a' : '') + '">' + iniziale(nome) + '</div>' +
    '<div><div class="f-nm">' + intest + ' · ' + esc(data(c.creato_il)) + '</div>' +
    '<p>' + nl2br(c.testo) + '</p>' +
    (c.prezzo_indicativo ? '<span class="f-prezzo">' + esc(c.prezzo_indicativo) + '</span>' : '') +
    '</div></div>';
}
function htmlPost(r, comm) {
  const nome = r.nome_pubblico || 'Cliente';
  const foto = (r.foto || []).filter(fotoOk).slice(0, 4);
  return '<article class="f-post">' +
    '<div class="f-ph"><div class="f-av">' + iniziale(nome) + '</div><b>' + esc(nome) + '</b> · ' + esc(data(r.creato_il)) +
    (r.citta ? ' · ' + esc(r.citta) : '') +
    (r.mestiere ? ' <span class="f-chip">' + esc(r.mestiere) + '</span>' : '') +
    (r.stato === 'chiusa' ? ' <span class="f-chiuso">✓ Risolta</span>' : '') + '</div>' +
    '<h1>' + esc(r.titolo) + '</h1><div class="f-tx">' + nl2br(r.testo) + '</div>' +
    (foto.length ? '<div class="f-foto' + (foto.length > 1 ? ' piu' : '') + '">' + foto.map(u =>
      '<img src="' + esc(u) + '" alt="Foto della richiesta: ' + esc(r.titolo) + '" loading="lazy">').join('') + '</div>' : '') +
    '<div class="f-comm">' + comm.map(htmlCommento).join('') + '</div></article>';
}

function testate(risposta, secondi) {
  const t = new Headers(risposta.headers);
  t.set('content-type', 'text/html; charset=utf-8');
  t.delete('content-length');
  t.set('cache-control', 'public, max-age=0, must-revalidate');
  t.set('netlify-cdn-cache-control', `public, s-maxage=${secondi}, stale-while-revalidate=86400`);
  return t;
}

const SCRIPT_ROBOTS = /<script>if\(!\/\[\?&\]s=\/\.test\(location\.search\)\)\{document\.write\('<meta name="robots"[^<]*<\/script>/;
const SCRIPT_CANONICAL = /<script>\(function\(\)\{var s=new URLSearchParams\(location\.search\)\.get\('s'\);[^<]*<link rel="canonical"[^<]*<\/script>/;

export default async (request, context) => {
  const risposta = await context.next();
  let html = null; // quando il corpo e' gia' stato letto, risposta non si puo' piu' rimandare
  try {
    if (!(risposta.headers.get('content-type') || '').includes('text/html')) return risposta;
    const p = new URL(request.url).searchParams;
    const slug = (p.get('s') || '').trim();
    if (!slug || slug.length > 200 || p.get('g')) return risposta;

    const righe = await leggi('bacheca_richieste', new URLSearchParams({
      select: 'id,slug,titolo,testo,mestiere,citta,foto,nome_pubblico,stato,creato_il',
      slug: 'eq.' + slug, stato: 'in.(pubblicata,chiusa)', limit: '1'
    }));

    html = await risposta.text();
    if (!SCRIPT_ROBOTS.test(html) || !SCRIPT_CANONICAL.test(html) || html.indexOf('<div id="f-elenco"></div>') < 0) {
      return new Response(html, risposta); // segnaposto sparito: pagina com'era
    }

    // la domanda non c'e' (Supabase ha risposto bene): 404 vero, fuori da Google
    if (!righe.length) {
      html = html.replace(SCRIPT_ROBOTS, '<meta name="robots" content="noindex,follow">')
                 .replace(SCRIPT_CANONICAL, '');
      return new Response(html, { status: 404, headers: testate(risposta, 300) });
    }

    const r = righe[0];
    const comm = await leggi('bacheca_risposte', new URLSearchParams({
      select: 'impresa_id,impresa_nome,impresa_mestiere,testo,prezzo_indicativo,creato_il,autore,ospite',
      richiesta_id: 'eq.' + r.id, stato: 'eq.visibile', order: 'creato_il.asc'
    }));

    const url = SITO + '/forum-richiesta?s=' + encodeURIComponent(r.slug);
    const titolo = r.titolo + ' | Forum Edilizia TrovaImpresa';
    const desc = String(r.testo || '').replace(/\s+/g, ' ').slice(0, 155);
    const daGoogle = comm.some(c => !c.autore && String(c.testo || '').trim().length >= 200);
    const foto = (r.foto || []).filter(fotoOk)[0];
    const ld = {
      '@context': 'https://schema.org', '@type': 'DiscussionForumPosting', headline: r.titolo, text: r.testo,
      datePublished: r.creato_il, url, author: { '@type': 'Person', name: r.nome_pubblico || 'Cliente' },
      image: foto || undefined, commentCount: comm.length,
      comment: comm.map(c => ({ '@type': 'Comment', text: c.testo, dateCreated: c.creato_il,
        author: { '@type': (c.autore || c.ospite) ? 'Person' : 'Organization', name: c.impresa_nome || 'Impresa' } }))
    };

    html = html
      .replace(SCRIPT_ROBOTS, '<meta name="robots" content="' + (daGoogle ? 'index,follow' : 'noindex,follow') + '">')
      .replace(SCRIPT_CANONICAL, '<link rel="canonical" href="' + esc(url) + '">\n  <meta property="og:url" content="' + esc(url) + '">\n  ' +
        '<script type="application/ld+json" id="ld-forum">' + ldSicuro(ld) + '</script>')
      .replace(/<title>[^<]*<\/title>/, '<title>' + esc(titolo) + '</title>')
      .replace(/<meta name="description" content="[^"]*">/, '<meta name="description" content="' + esc(desc) + '">')
      .replace(/<meta property="og:title" content="[^"]*">/, '<meta property="og:title" content="' + esc(titolo) + '">')
      .replace(/<meta property="og:description" content="[^"]*">/, '<meta property="og:description" content="' + esc(desc) + '">')
      .replace('<div id="f-elenco"></div>', '<div id="f-elenco">' + htmlPost(r, comm) + '</div>');
    if (foto) html = html.replace(/<meta property="og:image" content="[^"]*">/, '<meta property="og:image" content="' + esc(foto) + '">');

    return new Response(html, { status: 200, headers: testate(risposta, 3600) });
  } catch (_e) {
    // qualsiasi cosa vada storta: pagina com'era
    return html === null ? risposta : new Response(html, { status: risposta.status, headers: risposta.headers });
  }
};

export const config = { path: ['/forum-richiesta', '/forum-richiesta.html'] };
