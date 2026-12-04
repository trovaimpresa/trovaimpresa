// netlify/edge-functions/sito-host.js
// 4 dic 2026 — IL SITO DELLE IMPRESE SUL LORO INDIRIZZO
//
// Quando qualcuno apre  rossi.trovaimpresa.com  (Sito Base) oppure
// www.rossi.it  (Sito Star), Netlify gli darebbe la HOME di TrovaImpresa.
// Questa funzione, solo sulla pagina «/», gli da' invece lo stampo del
// sito (sito.html), che legge da solo il nome dall'indirizzo.
//
// ⚠️ Gira SOLO su «/» (config in fondo): le altre pagine non la toccano.
// ⚠️ Sui nostri indirizzi (trovaimpresa.com, www., .it, netlify.app) non fa
//    niente e passa oltre: la home resta la home.
// ⚠️ Perche' un sottodominio arrivi qui serve anche: il record DNS su Aruba
//    e l'indirizzo aggiunto su Netlify (Domain management).

const NOSTRI = new Set([
  'trovaimpresa.com', 'www.trovaimpresa.com',
  'trovaimpresa.it', 'www.trovaimpresa.it',
  'localhost', '127.0.0.1'
]);

export default async (request, context) => {
  const host = new URL(request.url).hostname.toLowerCase();
  if (NOSTRI.has(host) || host.endsWith('.netlify.app')) return context.next();
  return context.rewrite('/sito.html');
};

export const config = { path: '/' };
