// CONTROLLO DI EMILIA DEL LUNEDÌ — la sveglia (21 dic 2026).
// Ogni lunedì alle 5:47 UTC (6:47 a Roma d'inverno) fa partire il lavoro lungo,
// controllo-emilia-background.mjs, che fa le 30 domande e avvisa Alex SOLO se
// qualcosa peggiora. Qui si fa solo partire: una function programmata ha 30 secondi.
import { chiaveSveglia } from './lib/controllo-emilia-chiave.mjs';

export const config = { schedule: '47 5 * * 1' };

export default async function () {
  const servizio = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE;
  const base = process.env.URL || 'https://trovaimpresa.com';
  const r = await fetch(base + '/.netlify/functions/controllo-emilia-background', { method: 'POST', headers: { 'x-controllo': chiaveSveglia(servizio) } });
  console.log('[controllo-emilia] partito:', r.status);
  return new Response('ok');
}
