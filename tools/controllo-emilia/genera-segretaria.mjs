// Fa le 10 domande di Emilia segretaria per il controllo del lunedì (21 dic 2026):
// le prende dal banco tools/banco-emilia-segretaria/ e ci mette i numeri dell'iscritto
// finto, calcolati dal codice VERO del gestionale (contesto.mjs). Il risultato è FERMO in
// domande-segretaria.mjs: il controllo gira su Netlify, dove le pagine js non ci sono.
// Uso: TZ=Europe/Rome node tools/controllo-emilia/genera-segretaria.mjs
// Da rifare quando cambia fiContesto (js/gest-fisco-ai.js) o cambiano le REGOLE.
import fs from 'node:fs';
import { richiesta } from '../banco-emilia-segretaria/contesto.mjs';
const SCELTE = [1, 22, 37, 50, 60, 71, 85, 89, 91, 93];
const banco = JSON.parse(fs.readFileSync(new URL('../banco-emilia-segretaria/domande.json', import.meta.url), 'utf8'));
const out = [];
for (const n of SCELTE) {
  const q = banco.find(x => x.n === n);
  const o = { id: 's' + n, dove: 'segretaria', n, gruppo: q.gruppo, testo: q.lettera ? 'Foto di una lettera con scritto: ' + q.lettera.join(' / ') : q.testo, giusto: q.giusto };
  for (const k of ['deve', 'mai', 'campi', 'lettera']) if (q[k]) o[k] = q[k];
  if (!q.lettera) o.input = (await richiesta(q)).input;
  out.push(o);
}
fs.writeFileSync(new URL('./domande-segretaria.mjs', import.meta.url), '// FATTO DA genera-segretaria.mjs: non scriverci a mano.\nexport default ' + JSON.stringify(out, null, 1) + ';\n');
console.log(out.length, 'domande');
