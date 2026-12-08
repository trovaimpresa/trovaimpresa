// Banco di netlify/edge-functions/forum-meta.js (8 dic 2026).
// Uso: node tools/banco-forum-meta.mjs <dati.json>   (dati: {r:[domanda], c:[risposte]} presi dal database)
// Finge Deno, Supabase e la pagina; prova i casi: trovata, non trovata, Supabase giu', &g=, senza s, segnaposto sparito, testo con <script>.
import fs from 'node:fs';
globalThis.Deno = { env: { get: () => undefined } };
const D = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const PAG = fs.readFileSync(new URL('../forum-richiesta.html', import.meta.url), 'utf8');
// la funzione e' .js ma ES module (Deno): per Node la si copia accanto come .mjs
const COPIA = new URL('./.forum-meta-prova.mjs', import.meta.url);
fs.copyFileSync(new URL('../netlify/edge-functions/forum-meta.js', import.meta.url), COPIA);
const { default: fn } = await import(COPIA.href + '?' + Date.now());
fs.unlinkSync(COPIA);
let modo = 'ok', R = D.r, C = D.c;
globalThis.fetch = async (u) => {
  if (modo === 'giu') return new Response('x', { status: 500 });
  const s = String(u);
  return new Response(JSON.stringify(s.includes('bacheca_richieste') ? R : C), { status: 200 });
};
const ctx = (html) => ({ next: async () => new Response(html, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } }) });
const giri = []; const ok = (n, v) => { giri.push([n, !!v]); };
async function apri(q, html = PAG) { const r = await fn(new Request('https://trovaimpresa.com/forum-richiesta' + q), ctx(html)); return { st: r.status, h: await r.text() }; }
const S = '?s=' + D.r[0].slug;

let x = await apri(S);
ok('trovata: 200', x.st === 200);
ok('titolo vero', x.h.includes('<title>' + D.r[0].titolo.replace(/'/g,'&#39;')));
ok('testo nella pagina', x.h.includes('si vedono solo i fili'));
ok('risposta nella pagina', x.h.includes('scossalina'));
ok('canonical vero', x.h.includes('<link rel="canonical" href="https://trovaimpresa.com/forum-richiesta?s=' + D.r[0].slug + '">'));
ok('robots index', x.h.includes('<meta name="robots" content="index,follow">'));
ok('niente script robots vecchio', !x.h.includes("document.write('<meta name=\"robots\""));
ok('ld-forum una volta', (x.h.match(/id="ld-forum"/g) || []).length === 1);
ok('og:image foto', x.h.includes('og:image" content="https://nacvrsgkyfavykxjxszu'));
ok('un solo h1', (x.h.match(/<h1>/g) || []).length === 1);

C = [{ ...D.c[0], testo: 'corto' }];
x = await apri(S); ok('risposta corta: noindex', x.h.includes('content="noindex,follow"'));
C = D.c;

R = []; x = await apri('?s=non-esiste'); ok('non trovata: 404', x.st === 404 && x.h.includes('noindex'));
R = D.r;
modo = 'giu'; x = await apri(S); ok('Supabase giu: pagina intatta', x.st === 200 && x.h === PAG); modo = 'ok';
x = await apri(S + '&g=abc'); ok('link autore: intatta', x.h === PAG);
x = await apri(''); ok('senza s: intatta', x.h === PAG);
x = await apri(S, PAG.replace('<div id="f-elenco"></div>', '<div id="f-elenco"> </div>')); ok('segnaposto sparito: intatta', !x.h.includes('scossalina'));

R = [{ ...D.r[0], titolo: 'a</script><script>alert(1)</script>"x' }];
x = await apri(S); ok('testo cattivo scappato', !x.h.includes('<script>alert(1)'));
R = D.r;

let rossi = 0; for (const [n, v] of giri) { console.log((v ? 'OK   ' : 'ROSSO ') + n); if (!v) rossi++; }
console.log(rossi ? rossi + ' ROSSI' : 'ZERO difetti (' + giri.length + ' prove)'); process.exit(rossi ? 1 : 0);
