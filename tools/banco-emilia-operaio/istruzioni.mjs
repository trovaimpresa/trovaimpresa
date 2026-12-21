// Scrive in un file tutto il testo che Emilia dell'app operai ha davanti (per controlla.py)
import { register } from 'node:module'; import fs from 'node:fs';
register('./aggancio.mjs', import.meta.url);
const E = await import('../../netlify/functions/emilia-operaio.mjs');
const M = (await import('../../netlify/functions/lib/emilia-manuale.js')).default;
const tutti = { calendario: true, lavori: true, foto: true, note: true, clienti: true, fatture: true, pagamenti: true, mezzi: true, rapportini: true };
const testo = [E.istruzioni({ nome: 'Ionut', impresa: 'X', permessi: tutti }), E.istruzioni({ tipo: 'professionista', permessi: tutti })].map(t => M.sistemaConManuale(t).map(b => b.text).join('\n')).join('\n');
fs.writeFileSync(process.argv[2], testo);
console.log('caratteri', testo.length);
