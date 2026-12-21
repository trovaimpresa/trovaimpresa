// Scrive in un file tutto il testo che Emilia del gestionale ha davanti (per controlla.py)
import { register } from 'node:module'; import fs from 'node:fs';
register('./aggancio.mjs', import.meta.url);
const C = await import('../../netlify/functions/chat-gestionale.mjs');
fs.writeFileSync(process.argv[2], C.istruzioniFisse('impresa') + '\n' + C.istruzioniFisse('professionista') + '\n' + Object.values(C.PAROLE_RUOLO).join('\n') + JSON.stringify(C.STRUMENTI));
