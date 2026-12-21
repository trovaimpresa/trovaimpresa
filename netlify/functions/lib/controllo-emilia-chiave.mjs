// La chiave con cui la sveglia (controllo-emilia.mjs) fa partire il lavoro lungo
// (controllo-emilia-background.mjs). Ricavata dalla chiave di servizio: nessuna variabile nuova.
import crypto from 'node:crypto';
export const sha = t => crypto.createHash('sha256').update(String(t)).digest('hex');
export const chiaveSveglia = servizio => sha('controllo-emilia:' + servizio);
