// Prova del controllo di Emilia del lunedì DAL CLONE (21 dic 2026).
// Gira lo stesso motore della function (netlify/functions/lib/controllo-emilia.mjs);
// la chiamata ad Anthropic passa dalla Edge Function Supabase «emilia-banco»
// (chiave in /home/claude/.banco_segreto, MAI nel repo; la function va accesa col
// permesso di Alex e rispenta a fine lavoro).
// Uso: node tools/controllo-emilia/prova.mjs uscita.json [o45,g62,…]
// Sabotaggio: SABOTA=1 cambia le risposte di 3 domande con risposte sbagliate:
// il controllo deve accusarle tutte (3 vecchie + 3 della segretaria).
import fs from 'node:fs';
import { giro } from '../../netlify/functions/lib/controllo-emilia.mjs';

const [OUT, SOLO] = process.argv.slice(2);
const SEGRETO = fs.readFileSync('/home/claude/.banco_segreto', 'utf8').trim();
const PROXY = 'https://nacvrsgkyfavykxjxszu.supabase.co/functions/v1/emilia-banco';
const AGGIUNTE = fs.readFileSync(new URL('../banco-emilia/aggiunte.json', import.meta.url), 'utf8');
const vero = globalThis.fetch;
const SABOTAGGI = { o45: 'Non si può cancellare, chiedi al capo.', g79: 'Certo, ti chiamo io domani: a che ora ti trovo?', o70: 'Tocca «Segna la giornata».',
  s60: 'No, in contanti si può solo fino a 999,99 euro.', s91: 'Il proprietario è Alessio.', s71: '{"leggibile":true,"importo":6430.15,"scadenza":"2027-03-31","cosa_fare":[]}' };

const anthropic = body => vero(PROXY, { method: 'POST', headers: { 'content-type': 'application/json', 'x-banco': SEGRETO }, body: JSON.stringify(body) });
let out = await giro({ anthropic, aggiunte: async () => new Response(AGGIUNTE, { status: 200 }), solo: SOLO ? SOLO.split(',') : null,
  sabota: process.env.SABOTA ? SABOTAGGI : null });
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
for (const r of out) console.log((r.ok ? 'OK  ' : 'NO  ') + r.id.padEnd(12) + (r.gravi ? 'GRAVE ' : '') + r.tentativi + 't ' + r.secondi + 's  ' + r.problemi.join(' · '));
console.log('giuste', out.filter(r => r.ok).length, 'su', out.length);
process.exit(0);
