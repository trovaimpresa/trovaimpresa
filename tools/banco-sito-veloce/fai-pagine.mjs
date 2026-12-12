// tools/banco-sito-veloce/fai-pagine.mjs — 12 dic 2026
// Fa passare lo stampo dalla funzione sito-host.js (VECCHIA = HEAD di git, NUOVA = file
// di adesso) con dati finti, e scrive le due pagine come le riceverebbe il telefono.
// Uso: node fai-pagine.mjs <cartella-uscita>   (lo chiama banco.py)
import fs from 'node:fs'; import path from 'node:path'; import url from 'node:url'; import os from 'node:os';
import { execSync } from 'node:child_process';
const qui = path.dirname(url.fileURLToPath(import.meta.url));
const radice = path.resolve(qui, '../..');
const fuori = process.argv[2];
const D = JSON.parse(fs.readFileSync(path.join(qui, 'dati.json'), 'utf8'));
globalThis.Deno = { env: { get: () => undefined } };
globalThis.fetch = async () => new Response(JSON.stringify(D), { status: 200, headers: { 'content-type': 'application/json' } });
async function passa(srcFn, stampo, nome) {
  const f = path.join(os.tmpdir(), 'sh-' + nome + '-' + Date.now() + '.mjs');
  fs.writeFileSync(f, srcFn);
  const { default: fn } = await import(url.pathToFileURL(f).href);
  fs.unlinkSync(f);
  const pag = () => new Response(stampo, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
  const r = await fn(new Request('https://www.provaveloce.it/'), { next: async () => pag(), rewrite: async () => pag() });
  fs.writeFileSync(path.join(fuori, nome + '.html'), await r.text());
}
const RIF = process.env.VECCHIA || '760f52c';  // il sito PRIMA del lavoro sulla velocita'
const git = p => execSync('git show ' + RIF + ':' + p, { cwd: radice, maxBuffer: 1 << 26 }).toString();
await passa(git('netlify/edge-functions/sito-host.js'), git('sito.html'), 'vecchia');
await passa(fs.readFileSync(path.join(radice, 'netlify/edge-functions/sito-host.js'), 'utf8'),
            fs.readFileSync(path.join(radice, 'sito.html'), 'utf8'), 'nuova');
