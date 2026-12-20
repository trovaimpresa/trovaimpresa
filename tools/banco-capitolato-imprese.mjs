// BANCO — Capitolato per le imprese (19 dic 2026)
// Prova netlify/functions/capitolato.mjs SENZA rete: fetch finto per Supabase
// (auth/v1/user, rpc capitolato_segna/restituisci/candidati, capitolato_lavori)
// e per l'AI. Controlla:
//  A. col token valido il tetto si conta per UTENTE ('U:'+id), non per telefono/ip;
//  B. token non valido → 401 e NESSUNA prova contata;
//  C. il preventivo scritto nel gestionale arriva all'AI come testo e conta come preventivo;
//  D. senza token il «preventivo» scritto viene ignorato (solo le imprese);
//  E. la quarta prova dello stesso utente → 429 e si restituisce;
//  F. i clienti (senza token) contano ancora per telefono/ip.
// Uso: node tools/banco-capitolato-imprese.mjs   → BANCO OK / ROSSO
process.env.SUPABASE_URL = 'https://finto.supabase.co';
process.env.SUPABASE_SERVICE_KEY = 'servizio';
process.env.ANTHROPIC_API_KEY = 'chiave';

const conti = {}; let segnati = [], restituiti = [], aiTesti = [];
const LETTURA = { e_preventivo: true, lavoro: 'Pitturare casa', passaggi: ['Spostare i mobili', 'Prima mano'], come_deve_venire: ['Colore uguale'], mancano: ['Spostare i mobili'], voci: [{ n: 1, testo: 'Tinteggiatura', quantita: 85, unita: 'm²', importo: 510, parole: ['tinteggiatura'] }], totale: 510, iva: 'esclusa', aliquota_iva: 22, a_corpo: false };
globalThis.fetch = async (url, o = {}) => {
  url = String(url);
  const json = (d, st = 200) => new Response(JSON.stringify(d), { status: st, headers: { 'Content-Type': 'application/json' } });
  if (url.includes('/auth/v1/user')) {
    const a = (o.headers && (o.headers.Authorization || o.headers.authorization)) || (o.headers && o.headers.get && o.headers.get('Authorization')) || '';
    return /buono/.test(a) ? json({ id: 'utente-1', aud: 'authenticated' }) : json({ msg: 'invalid' }, 401);
  }
  if (url.includes('/rpc/capitolato_segna')) {
    const b = JSON.parse(o.body); segnati.push(b);
    const k1 = 'D:' + b._dispositivo, k2 = 'IP:' + b._ip;
    conti[k1] = (conti[k1] || 0) + 1; conti[k2] = (conti[k2] || 0) + 1; conti.T = (conti.T || 0) + 1;
    return json([{ per_dispositivo: conti[k1], per_ip: conti[k2], totale: conti.T }]);
  }
  if (url.includes('/rpc/capitolato_restituisci')) { const b = JSON.parse(o.body); restituiti.push(b); conti['D:' + b._dispositivo]--; conti['IP:' + b._ip]--; conti.T--; return json(null); }
  if (url.includes('/rpc/capitolato_candidati')) return json([]);
  if (url.includes('/rest/v1/capitolato_lavori')) return json(null, 201);
  if (url.includes('api.anthropic.com')) {
    const b = JSON.parse(o.body); aiTesti.push(b.messages[0].content.filter(c => c.type === 'text').map(c => c.text).join('\n'));
    return json({ content: [{ type: 'text', text: JSON.stringify(LETTURA) }] });
  }
  throw new Error('fetch inatteso ' + url);
};

const { default: f } = await import('../netlify/functions/capitolato.mjs');
const chiama = (corpo, tok) => f(new Request('https://trovaimpresa.com/.netlify/functions/capitolato', {
  method: 'POST', headers: Object.assign({ origin: 'https://trovaimpresa.com', 'content-type': 'application/json' }, tok ? { authorization: 'Bearer ' + tok } : {}), body: JSON.stringify(corpo)
}), { ip: '1.2.3.4' });

let rosse = 0; const ok = (c, t) => { console.log((c ? 'ok    ' : 'ROSSO ') + t); if (!c) rosse++; };
const PREV = 'Preventivo N. 3 — Pitturare\n- Tinteggiatura pareti — 85 m² × 6 € = 510 €\nPrezzi senza IVA.';

// A + C
let r = await chiama({ preventivo: PREV, dispositivo: 'tel-1' }, 'buono'); let d = await r.json();
ok(r.status === 200 && d.ok, 'A impresa col token: risposta 200');
ok(segnati[0]._dispositivo === 'U:utente-1' && segnati[0]._ip === 'U:utente-1', 'A il tetto si conta per utente (U:utente-1)');
ok(/scritto nel gestionale:\n.*Tinteggiatura pareti/s.test(aiTesti[0]), 'C il preventivo scritto arriva all\'AI con gli a capo');
ok(d.mancano.length === 1 && d.voci.length === 1, 'C conta come preventivo (mancano e voci restano)');
ok(d.restano === 2, 'A restano 2');
// B
segnati = []; r = await chiama({ preventivo: PREV }, 'cattivo'); d = await r.json();
ok(r.status === 401 && segnati.length === 0, 'B token non valido: 401 e nessuna prova contata');
// D
segnati = []; aiTesti = []; r = await chiama({ preventivo: PREV, dispositivo: 'tel-9' }); d = await r.json();
ok(r.status === 400 && aiTesti.length === 0, 'D senza token il preventivo scritto non basta (400, AI non chiamata)');
// F
r = await chiama({ testo: 'pitturare tre stanze di casa', dispositivo: 'tel-9' }); d = await r.json();
ok(r.status === 200 && segnati[0]._dispositivo === 'tel-9' && segnati[0]._ip === '1.2.3.4', 'F il cliente conta ancora per telefono e ip');
ok(d.mancano.length === 0 && d.voci.length === 0, 'F il cliente senza preventivo: niente mancano/voci');
// E
await chiama({ preventivo: PREV }, 'buono'); await chiama({ preventivo: PREV }, 'buono');
restituiti = []; r = await chiama({ preventivo: PREV }, 'buono'); d = await r.json();
ok(r.status === 429 && restituiti.length === 1 && restituiti[0]._dispositivo === 'U:utente-1', 'E la quarta prova dell\'utente: 429 e restituita');

// G regola PITTURA: niente domanda su cosa il preventivo scrive già
{
  const { pulisciLettura } = await import('../netlify/functions/capitolato.mjs');
  const dom = [
    { voce: 'Tinteggiatura', manca: 'come si stende', domanda: 'a rullo, a pennello o a spruzzo?' },
    { voce: 'Tinteggiatura', manca: 'che pittura', domanda: 'semilavabile, lavabile, traspirante o antimuffa?' },
    { voce: 'Facciata', manca: 'che pittura', domanda: 'al quarzo o ai silicati?' }
  ];
  const l1 = pulisciLettura({ voci: [{ testo: 'Tinteggiatura pareti con pittura lavabile a rullo' }, { testo: 'Pittura facciata' }], da_chiarire: dom });
  ok(l1.da_chiarire.length === 1 && /quarzo/.test(l1.da_chiarire[0].domanda), 'G «lavabile a rullo»: non chiede stesura né tipo interni, chiede la facciata');
  const l2 = pulisciLettura({ voci: [{ testo: 'Tinteggiatura pareti' }], da_chiarire: dom });
  ok(l2.da_chiarire.length === 3, 'G preventivo che non dice niente: le 3 domande restano');
  const l3 = pulisciLettura({ voci: [], da_chiarire: dom });
  ok(l3.da_chiarire.length === 3, 'G senza preventivo il filtro non tocca niente');
}

// H ogni lavoro dettato da Alex ha un risultato per ogni passaggio
{
  const { PASSAGGI_ALEX, RISULTATI_ALEX, risultatiAlex } = await import('../netlify/functions/capitolato.mjs');
  const k = Object.keys(PASSAGGI_ALEX);
  const storti = k.filter(n => !risultatiAlex(PASSAGGI_ALEX[n]) || PASSAGGI_ALEX[n].length > 14 || PASSAGGI_ALEX[n].length < 4);
  ok(k.length === 18 && !storti.length && Object.keys(RISULTATI_ALEX).length === 18, 'H 18 lavori, ognuno con i suoi risultati' + (storti.length ? ' — storti: ' + storti.join(', ') : ''));
}

console.log(rosse ? '\nBANCO ROSSO: ' + rosse : '\nBANCO OK');
process.exit(rosse ? 1 : 0);
