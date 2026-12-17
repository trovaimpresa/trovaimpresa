// =====================================================================
// 12 dic 2026 — «CHE VOTO HA LA TUA IMPRESA?» (pagina /voto-impresa)
//
// Due chiamate, che la pagina fa INSIEME:
//   /api/voto-impresa?url=www.pippo.it               → controlli veloci (1-3 s)
//   /api/voto-impresa?url=www.pippo.it&parte=velocita → Google PageSpeed (15-40 s)
// E' una funzione EDGE apposta: le functions normali muoiono a 10 s e PageSpeed
// sul telefono ci mette di piu'. L'edge puo' aspettare fino a ~40 s.
//
// ⛔ La chiave Google sta SOLO su Netlify (variabile PAGESPEED_KEY), mai nel
// browser. Senza chiave si prova lo stesso, ma la quota gratis condivisa e'
// quasi sempre finita: allora la velocita' torna { misurata:false } e il voto
// si fa sugli altri punti (lo calcola js/voto-impresa.js).
// 12 dic 2026 sera: chiave «Voto impresa PageSpeed» creata (progetto Google TrovaImpresa,
// limitata alla sola PageSpeed Insights API) e messa su Netlify come segreto.
// ⛔ Diamo solo consigli: leggiamo la pagina pubblica, non tocchiamo niente.
// ⛔ Non si salva niente: il voto lo vede solo chi l'ha chiesto.
// =====================================================================

const JSON_H = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-robots-tag': 'noindex'
};
const rispondi = (corpo, stato) => new Response(JSON.stringify(corpo), { status: stato || 200, headers: JSON_H });

// --- l'indirizzo scritto dall'impresa → URL pulito, o null se non va bene ---
export function pulisciUrl(testo) {
  let t = String(testo || '').trim();
  if (!t || t.length > 300) return null;
  if (!/^https?:\/\//i.test(t)) t = 'https://' + t;
  let u;
  try { u = new URL(t); } catch (_e) { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  if (!hostBuono(u.hostname)) return null;
  u.hash = '';
  return u;
}

// niente indirizzi interni: solo nomi veri con un punto, niente numeri IP
export function hostBuono(h) {
  h = String(h || '').toLowerCase();
  if (!h || h.indexOf('.') < 0) return false;
  if (/^[\d.]+$/.test(h) || h.indexOf(':') >= 0 || h.startsWith('[')) return false;
  if (/(^|\.)(localhost|local|internal|lan|home|test|invalid|example)$/.test(h)) return false;
  if (!/^[a-z0-9.-]+$/.test(h)) return false;
  return true;
}

async function conTempo(url, ms, opzioni) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try { return await fetch(url, Object.assign({ signal: ctl.signal }, opzioni || {})); }
  finally { clearTimeout(t); }
}

// segue i rimandi a mano (max 5), controllando ogni volta dove porta
async function scarica(url) {
  let attuale = url;
  for (let i = 0; i < 6; i++) {
    const r = await conTempo(attuale.href, 9000, {
      redirect: 'manual',
      headers: {
        'user-agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36 TrovaImpresa-Voto/1.0',
        'accept': 'text/html,application/xhtml+xml',
        'accept-language': 'it-IT,it;q=0.9'
      }
    });
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) {
      let dopo;
      try { dopo = new URL(r.headers.get('location'), attuale); } catch (_e) { return null; }
      if (!/^https?:$/.test(dopo.protocol) || !hostBuono(dopo.hostname)) return null;
      attuale = dopo;
      continue;
    }
    if (!r.ok) return { stato: r.status, url: attuale, html: '' };
    // al massimo 1,5 MB di pagina
    const lettore = r.body && r.body.getReader ? r.body.getReader() : null;
    let html = '';
    if (lettore) {
      const dec = new TextDecoder('utf-8');
      let letti = 0;
      while (true) {
        const { done, value } = await lettore.read();
        if (done) break;
        letti += value.length;
        html += dec.decode(value, { stream: true });
        if (letti > 1500000) { try { lettore.cancel(); } catch (_e) {} break; }
      }
    } else {
      html = (await r.text()).slice(0, 1500000);
    }
    return { stato: r.status, url: attuale, html };
  }
  return null;
}

const togliTag = (s) => String(s || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

// --- lettura della pagina: tutto qui, senza rete, cosi' il banco la prova ---
export function analizza(html, urlFinale) {
  html = String(html || '');
  const pulito = html.replace(/<!--[\s\S]*?-->/g, '');
  const senzaScript = pulito.replace(/<script\b[\s\S]*?<\/script>/gi, ' ').replace(/<style\b[\s\S]*?<\/style>/gi, ' ');
  const testo = togliTag(senzaScript);

  const mTitolo = pulito.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const titolo = mTitolo ? togliTag(mTitolo[1]) : '';
  const titoloVuoto = /^(home|homepage|home page|benvenuti|benvenuto|welcome|index|sito|untitled|nuova pagina|pagina iniziale)$/i.test(titolo.replace(/[\s|–—-]+$/, '').trim());

  const meta = (nome) => {
    const re1 = new RegExp('<meta[^>]+name=["\']' + nome + '["\'][^>]*content=["\']([^"\']*)["\']', 'i');
    const re2 = new RegExp('<meta[^>]+content=["\']([^"\']*)["\'][^>]*name=["\']' + nome + '["\']', 'i');
    const m = pulito.match(re1) || pulito.match(re2);
    return m ? m[1].trim() : '';
  };
  const descrizione = meta('description');
  const viewport = meta('viewport');

  const h1 = [...senzaScript.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => togliTag(m[1])).filter(Boolean);

  // dati strutturati (JSON-LD): ci basta sapere che ci sono e se dicono che e' un'attivita' locale
  const blocchi = [...pulito.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  const ld = blocchi.join(' ');
  const datiStrutturati = blocchi.length > 0;
  const attivitaLocale = /"@type"\s*:\s*\[?\s*"[^"]*(LocalBusiness|HomeAndConstructionBusiness|GeneralContractor|Plumber|Electrician|RoofingContractor|HousePainter|Locksmith|HVACBusiness|ProfessionalService|Organization)"/i.test(ld);

  // telefono: un link tel: o un numero italiano scritto nel testo
  const telLink = /href=["']\s*tel:/i.test(pulito);
  const telTesto = /(?:\+39[\s.]?)?(?:3\d{2}|0\d{1,3})[\s./-]?\d{2,4}[\s./-]?\d{2,4}(?:[\s./-]?\d{1,4})?/.test(testo.replace(/P\.?\s?IVA[:\s]*\d{11}/gi, ''));
  const whatsapp = /wa\.me\/|api\.whatsapp\.com|whatsapp:\/\//i.test(pulito);
  const telefono = telLink || telTesto || /"telephone"\s*:\s*"[^"]{6,}"/i.test(ld);

  // indirizzo: dati strutturati, oppure «via/piazza ... numero» con il CAP
  const indLd = /"streetAddress"\s*:\s*"[^"]{4,}"/i.test(ld);
  const indTesto = /\b(via|viale|v\.le|piazza|p\.zza|corso|c\.so|largo|strada|str\.|vicolo|localit[aà]|loc\.|contrada|frazione)\s+[^\n,]{2,60}?,?\s*\d{1,4}[a-z]?\b[\s\S]{0,80}?\b\d{5}\b/i.test(testo);
  const indirizzo = indLd || indTesto;

  // foto: quante immagini vere (non icone)
  const immagini = (pulito.match(/<img\b/gi) || []).length;

  return {
    url: urlFinale ? String(urlFinale) : '',
    lucchetto: urlFinale ? String(urlFinale).startsWith('https://') : false,
    telefonoAdatto: /width\s*=\s*device-width/i.test(viewport),
    titolo: titolo.slice(0, 140),
    titoloBuono: titolo.length >= 10 && !titoloVuoto,
    descrizione: descrizione.length >= 50,
    // siti fatti col JavaScript (come i siti TrovaImpresa Studio Web): nell'HTML non c'e' quasi testo e il titolo
    // grande lo scrive il browser. Google lo vede, noi no: allora non si sa (null) e non si conta.
    h1: h1.length > 0 ? true : ((testo ? testo.split(' ').length : 0) < 50 ? null : false),
    datiStrutturati: datiStrutturati,
    attivitaLocale: attivitaLocale,
    telefono: telefono,
    whatsapp: whatsapp,
    indirizzo: indirizzo,
    immagini: immagini,
    parole: testo ? testo.split(' ').length : 0
  };
}

async function controlli(u) {
  let p = null;
  try { p = await scarica(u); } catch (_e) { p = null; }
  // se in https non risponde, si prova in http (= niente lucchetto)
  if ((!p || !p.html) && u.protocol === 'https:') {
    const h = new URL(u.href); h.protocol = 'http:';
    try { const q = await scarica(h); if (q && q.html) p = q; } catch (_e) {}
  }
  if (!p) return { trovato: false, motivo: 'non-risponde' };
  if (!p.html) return { trovato: false, motivo: 'errore-' + p.stato };
  return Object.assign({ trovato: true }, analizza(p.html, p.url.href));
}

async function velocita(u) {
  const chiave = (typeof Netlify !== 'undefined' && Netlify.env) ? Netlify.env.get('PAGESPEED_KEY') : '';
  const api = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed?strategy=mobile&category=performance&url=' +
    encodeURIComponent(u.href) + (chiave ? '&key=' + encodeURIComponent(chiave) : '');
  try {
    const r = await conTempo(api, 38000);
    if (!r.ok) return { misurata: false, motivo: 'google-' + r.status, chiave: !!chiave };
    const j = await r.json();
    const cat = j && j.lighthouseResult && j.lighthouseResult.categories && j.lighthouseResult.categories.performance;
    if (!cat || cat.score == null) return { misurata: false, motivo: 'senza-numero', chiave: !!chiave };
    const au = j.lighthouseResult.audits || {};
    const lcp = au['largest-contentful-paint'] && au['largest-contentful-paint'].numericValue;
    return {
      misurata: true,
      punteggio: Math.round(cat.score * 100),
      secondi: lcp ? Math.round(lcp / 100) / 10 : null
    };
  } catch (_e) {
    return { misurata: false, motivo: 'tempo-scaduto', chiave: !!chiave };
  }
}

export default async (request) => {
  const q = new URL(request.url).searchParams;
  const u = pulisciUrl(q.get('url'));
  if (!u) return rispondi({ errore: 'indirizzo-non-valido' }, 400);
  if (q.get('parte') === 'velocita') return rispondi(await velocita(u));
  return rispondi(await controlli(u));
};

export const config = { path: '/api/voto-impresa' };
