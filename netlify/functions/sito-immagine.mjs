// netlify/functions/sito-immagine.mjs
// 6 dic 2026 — L'ICONA E L'IMMAGINE DI ANTEPRIMA DEI SITI DELLE IMPRESE
//
//   /sito-immagine/<nome>.png        anteprima 1200x630 (WhatsApp, Facebook)
//                                    — la usa sito-host.js SOLO se l'impresa
//                                    non ha foto ne' copertina ne' logo
//   /sito-immagine/<nome>-icona.svg  icona della scheda del browser
//   /sito-immagine/<nome>-icona.png  icona 180x180 (schermo del telefono, Google)
//
// Disegno approvato da Alex il 6 dic 2026: colore del sito a quadretti, tondo
// bianco con le iniziali, nome grande, lavori nel secondo colore, citta'.
// Il disegno e' SVG; WhatsApp e Facebook vogliono PNG: lo fa resvg (wasm).
// Il .wasm e le due scritture Inter (.otf, resvg non legge i .woff2) stanno
// in /sito-file/ e si scaricano dal sito stesso al primo giro.
//
// ⚠️ COLORI e iniziali(): COPIA di SITO_COLORI (js/sito-web-comune.js) e di
//    sitoIniziali (js/sito-logo.js). Se ne cambi uno, cambia anche qui
//    (banco: tools/banco-sito-immagine.mjs li confronta).
// ⚠️ Sito che non c'e' o in bozza: 404 (niente immagini di siti spenti).

import { initWasm, Resvg } from './lib/resvg-wasm.mjs';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://nacvrsgkyfavykxjxszu.supabase.co';
const SUPABASE_ANON = (k => (k && !k.startsWith('eyJ')) ? k : 'sb_publishable_TnPNRwYVQu3IlwY4GpZsUg_okv0sI0R')(process.env.SUPABASE_ANON_KEY);
const CASA = 'https://trovaimpresa.com/sito-file/';

export const COLORI = {
  blu: ['#0a2a4d', '#e8733a'], rosso: ['#7a1f14', '#c9a227'], verde: ['#1f4d2e', '#d9a13b'], grafite: ['#2b2f36', '#f2b705'],
  azzurro: ['#0b5c8a', '#ff7a45'], terra: ['#5a3a22', '#d98c3d'], notte: ['#141b2d', '#d4a73c'], bordeaux: ['#5c1a2b', '#d18b47'],
  petrolio: ['#0f4c5c', '#e36b3d'], bosco: ['#24452f', '#9bbf3f'], ardesia: ['#3d4b5c', '#e8a33d'], mattone: ['#8a3a24', '#f0b44c'],
  oliva: ['#4a5320', '#d9822b'], prugna: ['#4a2545', '#e0a43a'], mare: ['#0e5e63', '#f2a541'], cantiere: ['#1d1d1d', '#f5c400'],
  rosa: ['#8c4a5c', '#f3c1cb'], cipria: ['#8a5a50', '#f0cdbf'], pesca: ['#94503a', '#ffcfb3'], corallo: ['#a3434a', '#ffb8ae'],
  lavanda: ['#5f5590', '#cfc4ee'], glicine: ['#7a4b86', '#e3c2ea'], polvere: ['#48648c', '#bfd3ee'], acqua: ['#2f6a7c', '#b4dfe8'],
  menta: ['#2f6f66', '#b5e3d3'], salvia: ['#4f6b57', '#c5dbc3'], burro: ['#7a6128', '#f5e0a3'], tortora: ['#6e5d55', '#dfd0c4'],
  cobalto: ['#1746a2', '#ffb52e'], viola: ['#4b2a8c', '#ff9f5a'], fucsia: ['#8e1f5c', '#ffa9c4'], rubino: ['#9b1c31', '#f2c9a1'], smeraldo: ['#0b6b4b', '#f4c542'], ghiaccio: ['#12395b', '#8fd6f5'], lime: ['#1e2a22', '#a8e05f'], fuoco: ['#2a1a1a', '#ff6a4a'], confetto: ['#9c3f6d', '#f9c6dd'], malva: ['#6f4a68', '#dcc3d8'], lilla: ['#6a4fa3', '#ddd0fa'], pervinca: ['#4a55a0', '#c8cff7'], cielo: ['#1f6798', '#bfe3fb'], turchese: ['#006d77', '#86e3ea'], pistacchio: ['#55692a', '#d6e6a8'], limone: ['#6d600f', '#f8efa0'], albicocca: ['#96521a', '#ffd9a0'], caramello: ['#7f4d1c', '#e9c08c'], sabbia: ['#77603c', '#ecdcbb'], perla: ['#565f6b', '#d8dee6']
};
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function iniziali(n) {
  const p = String(n || '').replace(/[^A-Za-zÀ-ÿ0-9 ]/g, ' ').split(/\s+/).filter(x => x && !/^(srl|snc|sas|spa|di|e|la|il)$/i.test(x));
  return ((p[0] || '?')[0] + (p[1] ? p[1][0] : '')).toUpperCase();
}
// larghezza stimata della scritta Inter: 0,6 del corpo in neretto, 0,53 normale
const largo = (t, px, nero) => String(t).length * px * (nero ? 0.6 : 0.53);
function aCapo(t, px, max, righe, nero) {
  const parole = String(t).trim().split(/\s+/).filter(Boolean); const out = []; let r = '';
  for (const w of parole) {
    const prova = r ? r + ' ' + w : w;
    if (largo(prova, px, nero) <= max || !r) r = prova; else { out.push(r); r = w; }
  }
  if (r) out.push(r);
  if (out.length > righe) { const k = out.slice(0, righe); k[righe - 1] = k[righe - 1].replace(/\s*\S*$/, '') + '…'; return k; }
  return out;
}

// 7 dic 2026 (funzione 5): «Il tuo colore» (colore = 'mio', aspetto.mio = {c1, c2}).
// COPIA di sitoScurisci (js/sito-web-comune.js): il primo colore si scurisce finche' il bianco si legge.
const esa = h => /^#[0-9a-f]{6}$/i.test(String(h || '')) ? String(h).toLowerCase() : '';
const controBianco = hex => {
  const h = hex.replace('#', ''), v = [0, 2, 4].map(i => { const c = parseInt(h.substr(i, 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
  return 1.05 / (0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2] + 0.05);
};
export function scurisci(hex) {
  let h = esa(hex); if (!h) return '';
  for (let g = 0; g < 40 && controBianco(h) < 4.5; g++) {
    h = '#' + [1, 3, 5].map(i => { const c = Math.floor(parseInt(h.substr(i, 2), 16) * 0.92); return (c < 16 ? '0' : '') + c.toString(16); }).join('');
  }
  return h;
}
export function coloriDi(S) {
  S = S || {};
  if (S.colore === 'mio') {
    const m = (S.aspetto && S.aspetto.mio) || {}, c1 = scurisci(m.c1), c2 = esa(m.c2);
    if (c1 && c2) return [c1, c2];
  }
  return COLORI[S.colore] || COLORI.blu;
}

export function anteprimaSvg(D) {
  const S = D.sito || {}, I = D.impresa || {};
  const [c1, c2] = coloriDi(S);
  const nome = String(I.nome || 'Impresa').trim();
  // il nome: la misura piu' grande che sta in 2 righe
  let px = 84, righe = [];
  for (; px >= 48; px -= 4) {
    righe = aCapo(nome, px, 1040, 2, true);
    if (!righe.some(r => r.endsWith('…')) && righe.every(r => largo(r, px, true) <= 1040)) break;
  }
  if (px < 48) px = 48;
  const lav = (Array.isArray(S.lavori) ? S.lavori : []).map(x => String(x).trim()).filter(Boolean).slice(0, 3);
  const sotto = lav.length ? aCapo(lav.join(' · '), 36, 1040, 1, false)[0] : '';
  const dove = String(I.citta || '').trim();
  const y = 330 - righe.length * px * 1.12 / 2 + px * 0.85 - (sotto ? 10 : 0);
  const testo = righe.map((r, k) => `<text x="600" y="${Math.round(y + k * px * 1.12)}" font-size="${px}" font-weight="800" fill="#fff" text-anchor="middle">${esc(r)}</text>`).join('');
  const yS = Math.round(y + (righe.length - 1) * px * 1.12 + 64);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" font-family="Inter">` +
    `<defs><pattern id="q" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="#fff" stroke-opacity=".07"/></pattern></defs>` +
    `<rect width="1200" height="630" fill="${c1}"/><rect width="1200" height="630" fill="url(#q)"/>` +
    `<circle cx="600" cy="118" r="62" fill="#fff"/><text x="600" y="140" font-size="58" font-weight="800" fill="${c1}" text-anchor="middle">${esc(iniziali(nome))}</text>` +
    testo +
    (sotto ? `<text x="600" y="${yS}" font-size="36" fill="${c2}" text-anchor="middle">${esc(sotto)}</text>` : '') +
    (dove ? `<text x="600" y="${sotto ? yS + 54 : yS}" font-size="32" fill="#fff" fill-opacity=".85" text-anchor="middle">${esc(dove)}</text>` : '') +
    `<rect y="598" width="1200" height="32" fill="${c2}"/></svg>`;
}

export function iconaSvg(D) {
  const [c1] = coloriDi(D.sito);
  const ini = iniziali((D.impresa || {}).nome);
  const due = ini.length > 1;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><circle cx="32" cy="32" r="32" fill="${c1}"/>` +
    `<text x="32" y="${due ? 42 : 44}" font-family="Inter,Arial,Helvetica,sans-serif" font-size="${due ? 28 : 34}" font-weight="800" fill="#fff" text-anchor="middle">${esc(ini)}</text></svg>`;
}

// resvg: si prepara una volta per ogni avvio della funzione
let pronto = null;
function prepara(base) {
  if (!pronto) {
    pronto = (async () => {
      const prendi = async f => { const r = await fetch(base + f); if (!r.ok) throw new Error(f + ' ' + r.status); return new Uint8Array(await r.arrayBuffer()); };
      const [w, a, b] = await Promise.all([prendi('resvg-2.6.2.wasm'), prendi('Inter-Regular.otf'), prendi('Inter-ExtraBold.otf')]);
      await initWasm(w);
      return [a, b];
    })().catch(e => { pronto = null; throw e; });
  }
  return pronto;
}
export async function inPng(svg, larghezza, base) {
  const fontBuffers = await prepara(base || CASA);
  return new Resvg(svg, { font: { fontBuffers, defaultFontFamily: 'Inter', loadSystemFonts: false }, fitTo: { mode: 'width', value: larghezza } }).render().asPng();
}

async function sito(k) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/sito_pubblico`, {
    method: 'POST',
    headers: { apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}`, 'content-type': 'application/json' },
    body: JSON.stringify({ _indirizzo: k })
  });
  if (!r.ok) throw new Error('sito_pubblico ' + r.status);
  const D = await r.json();
  return (D && D.sito && D.impresa && D.sito.stato === 'attivo') ? D : null;
}

const CACHE = 'public, max-age=86400';
export default async (req) => {
  const m = new URL(req.url).pathname.match(/\/([a-z0-9.-]{2,80}?)(-icona)?\.(png|svg)$/i);
  if (!m) return new Response('non trovato', { status: 404 });
  try {
    const D = await sito(m[1].toLowerCase());
    if (!D) return new Response('non trovato', { status: 404 });
    if (m[2] && m[3] === 'svg') return new Response(iconaSvg(D), { headers: { 'content-type': 'image/svg+xml; charset=utf-8', 'cache-control': CACHE } });
    if (m[3] !== 'png') return new Response('non trovato', { status: 404 });
    const png = m[2] ? await inPng(iconaSvg(D), 180) : await inPng(anteprimaSvg(D), 1200);
    return new Response(png, { headers: { 'content-type': 'image/png', 'cache-control': CACHE } });
  } catch (_e) {
    return new Response('immagine non disponibile', { status: 503 });
  }
};

export const config = { path: '/sito-immagine/*' };
