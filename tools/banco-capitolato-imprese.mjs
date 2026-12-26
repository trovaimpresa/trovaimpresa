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
//  20 dic 2026 — CAPITOLATO A BLOCCHI (due fasi, per stare nei 30 s di Netlify):
//  I. fase 'leggi': una sola chiamata AI, torna i lavori, il pacco e la firma;
//  J. fase 'blocchi': un blocco per lavoro, TUTTI INSIEME, e niente prove contate;
//  K. pacco cambiato, firma sbagliata o scaduto → 403;
//  L. al massimo 6 blocchi, doppioni via, nome dettato riconosciuto;
//  M. blocco dettato: passaggi e risultati di Alex, «mancano» solo fra i passaggi;
//  N. dettato senza preventivo: l'AI non serve;
//  O. un blocco che fallisce: il dettato resta (incompleto), l'altro sparisce; tutti → 502.
//  P. ogni blocco riceve a parte le SUE righe e le altre (prova dal vivo: le domande scappavano negli altri blocchi);
//  Q. la stessa domanda in due blocchi resta solo nel primo;
//  R. prezzario a pezzi da 4 righe, tutti insieme; un pezzo rotto non butta gli altri, e si dice il motivo.
//  S. (20 dic 2026) il prezzario SOLO per l'ente pubblico: privato e condominio non lo chiamano nemmeno;
//  T. (20 dic 2026) i prezzi SENZA NOMI in capitolato_prezzi: solo le colonne permesse, niente testo,
//     niente telefono/ip/utente; cliente o impresa giusto; righe senza prezzo via; se non salva, pazienza.
//  U. (20 dic 2026 sera) LA PROVINCIA, obbligatoria per l'ente (dal 26 dic «se vuoi» per privato e condominio): senza o inventata → 400 prima di contare la prova
//     e prima dell'AI; la regione si ricava dalla provincia (anche se il browser ne manda un'altra);
//     provincia e regione VERE in capitolato_prezzi; ente a Padova → Veneto 2026 («dipintura»); ente a Milano → Lombardia 2026 con le sue parole;
//     le tre liste (js/province-italia.js, lib/province-italia.js, js/geo-italia.js) uguali.
//  V. (20 dic 2026 sera) RICERCA PIU' FURBA: alla ricerca arriva l'unità della riga; le parole della
//     Regione si cambiano anche dentro le parole a più termini. La ricerca vera (SQL) ha il suo
//     banco: sql/banco-capitolato-ricerca.sql (si lancia su Supabase, deve dire BANCO OK).
//  X. (20 dic 2026 sera, PROVE DAL VIVO) i passaggi DENTRO la riga non mancano mai (DENTRO_ALEX, frasi uguali
//     ai passaggi); unità «t»; la voce del prezzario deve avere lo stesso OGGETTO (rimozione pavimento ≠ infissi);
//     forbice oltre 1,5 volte → niente confronto; ricerca anche con le parole girate (guaina → membrana), una chiamata sola.
//  AA. (21 dic 2026, collaudo largo) sola posa, ferri+passivante, guaina di risalita, pittura esterni, forbice
//     larga → voci vicine alla mediana, «rimozione»↔«demolizione», domande già fra i mancanti o già in un altro blocco.
//  W. (20 dic 2026) regioni nuove: Campania, Sicilia 2024, Sardegna, Basilicata, Calabria 2025, Valle d'Aosta;
//     Trento e Bolzano ognuna col SUO prezzario (non «Trentino-Alto Adige»).
// Uso: node tools/banco-capitolato-imprese.mjs   → BANCO OK / ROSSO
process.env.SUPABASE_URL = 'https://finto.supabase.co';
process.env.SUPABASE_SERVICE_KEY = 'servizio';
process.env.ANTHROPIC_API_KEY = 'chiave';

let candidatiChiamati = 0, salvatiPrezzi = [], prezziRompi = false;
const conti = {}; let segnati = [], restituiti = [], aiTesti = [];
let LETTURA = { e_preventivo: true, lavoro: 'Pitturare casa', lavori: [{ lavoro: 'Pitturare casa', dettato: '' }], voci: [{ n: 1, testo: 'Tinteggiatura', quantita: 85, unita: 'm²', importo: 510, parole: ['tinteggiatura'] }], totale: 510, iva: 'esclusa', aliquota_iva: 22, a_corpo: false };
let BLOCCO = () => ({ passaggi: ['Spostare i mobili', 'Prima mano'], come_deve_venire: ['Colore uguale'], mancano: ['Spostare i mobili', 'Una cosa inventata'], da_chiarire: [] });
let aiBlocchi = [], aiAttesa = 0, aiRompi = () => false, CANDIDATI = false, aiScelte = [], sceltaRompi = () => false;
globalThis.fetch = async (url, o = {}) => {
  url = String(url);
  const json = (d, st = 200) => new Response(JSON.stringify(d), { status: st, headers: { 'Content-Type': 'application/json' } });
  if (url.includes('/auth/v1/user')) {
    const a = (o.headers && (o.headers.Authorization || o.headers.authorization)) || (o.headers && o.headers.get && o.headers.get('Authorization')) || '';
    const m = a.match(/buono(\d*)/); return m ? json({ id: 'utente-' + (m[1] || '1'), aud: 'authenticated' }) : json({ msg: 'invalid' }, 401);
  }
  if (url.includes('/rpc/capitolato_segna')) {
    const b = JSON.parse(o.body); segnati.push(b);
    const k1 = 'D:' + b._dispositivo, k2 = 'IP:' + b._ip;
    conti[k1] = (conti[k1] || 0) + 1; conti[k2] = (conti[k2] || 0) + 1; conti.T = (conti.T || 0) + 1;
    return json([{ per_dispositivo: conti[k1], per_ip: conti[k2], totale: conti.T }]);
  }
  if (url.includes('/rpc/capitolato_restituisci')) { const b = JSON.parse(o.body); restituiti.push(b); conti['D:' + b._dispositivo]--; conti['IP:' + b._ip]--; conti.T--; return json(null); }
  if (url.includes('/rpc/capitolato_candidati')) { candidatiChiamati++; const b = JSON.parse(o.body); return json(CANDIDATI ? b._cerche.map(c => ({ n: c.n, codice: 'X' + c.n, descrizione: 'Tinteggiatura voce ' + c.n, unita: 'm²', prezzo: 10 })) : []); }
  if (url.includes('/rest/v1/capitolato_lavori')) return json(null, 201);
  if (url.includes('/rest/v1/capitolato_prezzi')) { const b = JSON.parse(o.body); salvatiPrezzi.push(...(Array.isArray(b) ? b : [b])); return prezziRompi ? json({ message: 'giu' }, 500) : json(null, 201); }
  if (url.includes('api.anthropic.com')) {
    const b = JSON.parse(o.body); const t = b.messages[0].content.filter(c => c.type === 'text').map(c => c.text).join('\n');
    if (/scegli la voce/i.test(b.system)) {
      const pz = JSON.parse(t), righe = pz.righe; if (!Array.isArray(pz.tutte_le_righe)) throw new Error("manca tutte_le_righe"); aiScelte.push(righe.map(r => r.n));
      if (sceltaRompi(righe)) return json({ error: 'scelta giu' }, 529);
      return json({ content: [{ type: 'text', text: JSON.stringify({ scelte: righe.map(r => ({ n: r.n, k: 'a' })) }) }] });
    }
    if (/UN lavoro edile/.test(b.system)) {
      aiBlocchi.push({ t, s: b.system }); if (aiAttesa) await new Promise(r => setTimeout(r, aiAttesa));
      if (aiRompi(t)) return json({ error: 'giu' }, 500);
      return json({ content: [{ type: 'text', text: JSON.stringify(BLOCCO(t)) }] });
    }
    aiTesti.push(t);
    return json({ content: [{ type: 'text', text: JSON.stringify(LETTURA) }] });
  }
  throw new Error('fetch inatteso ' + url);
};

const { default: f } = await import('../netlify/functions/capitolato.mjs');
/* dal 20 dic 2026 la provincia e' obbligatoria: le prove vecchie usano Rieti; per provare «senza» si passa provincia: undefined di proposito con SENZA */
const SENZA = Symbol('senza');
const chiama = (corpo, tok) => { corpo = Object.assign({}, corpo); if (corpo.fase !== 'blocchi') { if (corpo.provincia === SENZA) delete corpo.provincia; else if (!('provincia' in corpo)) corpo.provincia = 'Rieti'; } return chiama0(corpo, tok); };
const chiama0 = (corpo, tok) => f(new Request('https://trovaimpresa.com/.netlify/functions/capitolato', {
  method: 'POST', headers: Object.assign({ origin: 'https://trovaimpresa.com', 'content-type': 'application/json' }, tok ? { authorization: 'Bearer ' + tok } : {}), body: JSON.stringify(corpo)
}), { ip: '1.2.3.4' });

let rosse = 0; const ok = (c, t) => { console.log((c ? 'ok    ' : 'ROSSO ') + t); if (!c) rosse++; };
const PREV = 'Preventivo N. 3 — Pitturare\n- Tinteggiatura pareti — 85 m² × 6 € = 510 €\nPrezzi senza IVA.';

// A + C
let r = await chiama({ preventivo: PREV, dispositivo: 'tel-1' }, 'buono'); let d = await r.json();
ok(r.status === 200 && d.ok, 'A impresa col token: risposta 200');
ok(segnati[0]._dispositivo === 'U:utente-1' && segnati[0]._ip === 'U:utente-1', 'A il tetto si conta per utente (U:utente-1)');
ok(/scritto nel gestionale:\n.*Tinteggiatura pareti/s.test(aiTesti[0]), 'C il preventivo scritto arriva all\'AI con gli a capo');
ok(d.mancano.length === 1 && d.mancano[0] === 'Spostare i mobili' && d.voci.length === 1, 'C conta come preventivo (mancano e voci restano; la voce inventata buttata)');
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

// G regola PITTURA: niente domanda su cosa il preventivo scrive già (ora sta nel blocco)
{
  const { pulisciBlocco } = await import('../netlify/functions/capitolato.mjs');
  const dom = [
    { voce: 'Tinteggiatura', manca: 'come si stende', domanda: 'a rullo, a pennello o a spruzzo?' },
    { voce: 'Tinteggiatura', manca: 'che pittura', domanda: 'semilavabile, lavabile, traspirante o antimuffa?' },
    { voce: 'Facciata', manca: 'che pittura', domanda: 'al quarzo o ai silicati?' }
  ];
  const bl = { lavoro: 'Pitturare', dettato: '' };
  const l1 = pulisciBlocco({ passaggi: ['a'], da_chiarire: dom }, bl, [{ testo: 'Tinteggiatura pareti con pittura lavabile a rullo' }, { testo: 'Pittura facciata' }], true);
  ok(l1.da_chiarire.length === 1 && /quarzo/.test(l1.da_chiarire[0].domanda), 'G «lavabile a rullo»: non chiede stesura né tipo interni, chiede la facciata');
  const l2 = pulisciBlocco({ passaggi: ['a'], da_chiarire: dom }, bl, [{ testo: 'Tinteggiatura pareti' }], true);
  ok(l2.da_chiarire.length === 3, 'G preventivo che non dice niente: le 3 domande restano');
  const l3 = pulisciBlocco({ passaggi: ['a'], da_chiarire: dom }, bl, [], false);
  ok(l3.da_chiarire.length === 0, 'G senza preventivo niente domande');
}

// P — PUNTO 8 (21 dic 2026): il preventivo fa solo UN PEZZO del lavoro dettato
{
  const M = await import('../netlify/functions/capitolato.mjs');
  const B = M.PASSAGGI_ALEX['Rifare il bagno'], T = M.PASSAGGI_ALEX['Impermeabilizzare il terrazzo'];
  // Padova: solo piastrelle → 11 mancano su 14 → solo un pezzo
  const pad = M.pulisciBlocco({ mancano: B.filter(p => !/Mattonatura|Rivestimento|Stuccatura|Montaggio sanitari/.test(p)) }, { lavoro: 'Bagno', dettato: 'Rifare il bagno' }, [{ testo: 'Posa piastrelle pavimento e rivestimento bagni' }], true, true);
  ok(pad.solo_un_pezzo === true && pad.mancano.length >= 10, 'P Padova: solo le piastrelle → «solo una parte» (mancano ' + pad.mancano.length + ')');
  // Bolzano: solo doppia guaina → 3 mancano su 9, ma l'AI dice solo_un_pezzo
  const bz = M.pulisciBlocco({ mancano: ['Massetto in cemento con la rete', 'Pavimento da esterno', 'Soglie in marmo'], solo_un_pezzo: true }, { lavoro: 'Terrazzo', dettato: 'Impermeabilizzare il terrazzo' }, [{ testo: 'Doppia guaina terrazzo' }], true, true);
  ok(bz.solo_un_pezzo === true, 'P Bolzano: solo la guaina + AI «solo_un_pezzo» → «solo una parte»');
  // bagno intero con 2 voci mancanti: resta «mancano»
  const in2 = M.pulisciBlocco({ mancano: ['Montaggio termosifone', 'Portare in discarica i calcinacci'] }, { lavoro: 'Bagno', dettato: 'Rifare il bagno' }, [{ testo: 'Rifacimento bagno completo' }], true, true);
  ok(in2.solo_un_pezzo === false && in2.mancano.length === 2, 'P bagno intero con 2 voci mancanti: resta «mancano 2»');
  // l'AI dice solo_un_pezzo ma manca 1 voce sola: resta «manca 1»
  const un = M.pulisciBlocco({ mancano: ['Soglie in marmo'], solo_un_pezzo: true }, { lavoro: 'Terrazzo', dettato: 'Impermeabilizzare il terrazzo' }, [{ testo: 'x' }], true, true);
  ok(un.solo_un_pezzo === false, 'P l\'AI dice «un pezzo» ma manca 1 voce: resta «manca 1»');
  // senza preventivo: mai
  const np = M.pulisciBlocco({ mancano: B, solo_un_pezzo: true }, { lavoro: 'Bagno', dettato: 'Rifare il bagno' }, [], false);
  ok(np.solo_un_pezzo === false, 'P senza preventivo: mai «solo una parte»');
  ok(M.soloUnPezzo(9, 3) === false && M.soloUnPezzo(10, 8) === true && M.soloUnPezzo(4, 3) === false && M.soloUnPezzo(8, 6) === true, 'P soglia: più di metà, lavori da almeno 5 passaggi');
  ok(T.length >= 5, 'P terrazzo dettato');
  // 21 dic 2026 (prova dal vivo Rieti): con «solo una parte» le domande non chiedono cose già nella lista
  {
    const tm = T.filter(p => !/^(Primer|Risvolti|Guaina)/.test(p));
    const dom = [
      { voce: 'Guaina terrazzo', manca: 'Non dice se si toglie il vecchio rivestimento', domanda: 'Il pavimento vecchio viene tolto prima di stendere la guaina?' },
      { voce: 'Guaina terrazzo', manca: 'Non dice cosa va sopra la guaina', domanda: 'Dopo la guaina chi fa massetto e pavimento?' },
      { voce: 'Guaina terrazzo', manca: 'Non dice che guaina', domanda: 'Che guaina è: bituminosa ardesiata o membrana liquida? Quanti strati?' }
    ];
    const ri = M.pulisciBlocco({ mancano: tm, solo_un_pezzo: true, da_chiarire: dom }, { lavoro: 'Terrazzo', dettato: 'Impermeabilizzare il terrazzo' }, [{ testo: 'Impermeabilizzazione terrazzo con guaina sotto pavimento' }], true, true);
    ok(ri.solo_un_pezzo === true && ri.da_chiarire.length === 1 && /Che guaina/.test(ri.da_chiarire[0].domanda), 'P Rieti: «solo una parte» → via le domande su pavimento e massetto, resta «che guaina» (restano ' + ri.da_chiarire.length + ')');
    // lavoro intero: la regola di prima non cambia (la riga che nomina il pavimento salva la domanda)
    const intero = M.pulisciBlocco({ mancano: ['Soglie in marmo', 'Bocchettoni degli scarichi'], da_chiarire: [{ voce: 'Pavimento', manca: 'Non dice che pavimento', domanda: 'Il pavimento è antigelo?' }] }, { lavoro: 'Terrazzo', dettato: 'Impermeabilizzare il terrazzo' }, [{ testo: 'Pavimento da esterno' }], true, true);
    ok(intero.solo_un_pezzo === false && intero.da_chiarire.length === 1, 'P lavoro intero: la domanda sul pavimento resta');
    ok(M.paroleChiave('Togliere pavimento e massetto vecchi').join(',') === 'pavime,masse', 'P parole del passaggio: ' + M.paroleChiave('Togliere pavimento e massetto vecchi').join(','));
    // le parole di cantiere diverse: «piastrelle» = pavimento, «sottofondo» = massetto
    const sin = M.pulisciBlocco({ mancano: tm, solo_un_pezzo: true, da_chiarire: [{ voce: 'Guaina', manca: 'Non dice cosa sta sopra', domanda: 'Chi rimette le piastrelle?' }, { voce: 'Guaina', manca: 'Non dice cosa sta sotto', domanda: 'Il sottofondo chi lo rifà?' }] }, { lavoro: 'Terrazzo', dettato: 'Impermeabilizzare il terrazzo' }, [{ testo: 'Guaina' }], true, true);
    ok(sin.da_chiarire.length === 0, 'P Rieti: «piastrelle» e «sottofondo» sono già fra i mancanti (restano ' + sin.da_chiarire.length + ')');
  }
  // 21 dic 2026: i tasti IVA restano dopo la scelta (si cambia senza rifare la prova), in tutte e due le pagine
  const fs0 = await import('node:fs');
  const cj0 = fs0.readFileSync(new URL('../js/capitolato.js', import.meta.url), 'utf8'), ij0 = fs0.readFileSync(new URL('../js/capitolato-impresa.js', import.meta.url), 'utf8');
  ok(/!r\.aliquota_iva \|\| r\._ivaScelta/.test(cj0) && /aliquota_iva = \+iva; stato\.risposta\._ivaScelta = true/.test(cj0), 'I pagina cliente: tasti IVA restano dopo la scelta');
  ok(/!r\.aliquota_iva \|\| r\._ivaScelta/.test(ij0) && /S\.ris\._ivaScelta = true/.test(ij0), 'I pagina impresa: tasti IVA restano dopo la scelta');
  // 21 dic 2026 (prova dal vivo): i tasti IVA solo se c'è almeno una voce col prezzario
  ok(/r\._ivaScelta\) && r\.confronto !== 'non_riuscito' && c\.voci\.some\(function \(x\) \{ return x\.v\.prezzario; \}\)\) h \+= ivaDaScegliere/.test(cj0), 'I pagina cliente: tasti IVA solo con almeno un prezzo da confrontare');
  ok(/r\._ivaScelta\) && c\.voci\.some\(function \(x\) \{ return x\.v\.prezzario; \}\)\) \{\s*var ivs/.test(ij0), 'I pagina impresa: tasti IVA solo con almeno un prezzo da confrontare');
  // le pagine: il riquadro «solo una parte» c'è in tutte e due, e il conto «mancano in tutto» non lo somma
  const fs = await import('node:fs');
  const cj = fs.readFileSync(new URL('../js/capitolato.js', import.meta.url), 'utf8'), ij = fs.readFileSync(new URL('../js/capitolato-impresa.js', import.meta.url), 'utf8');
  ok(/b\.solo_un_pezzo && b\.mancano\.length\) \{\s*\/\*[^]*?fa solo una parte del lavoro/.test(cj) && /incompleto \|\| b\.solo_un_pezzo \? 0/.test(cj), 'P pagina cliente: riquadro e conto');
  ok(/b\.solo_un_pezzo && b\.mancano\.length\s*\/\*[^]*?fa solo una parte del lavoro/.test(ij) && /incompleto \|\| b\.solo_un_pezzo \? 0/.test(ij), 'P pagina impresa: riquadro e conto');
}

// X — le correzioni delle prove dal vivo (20 dic 2026 sera)
{
  const M = await import('../netlify/functions/capitolato.mjs');
  const { PASSAGGI_ALEX, DENTRO_ALEX, pulisciBlocco, unitaNorma, stessoOggetto, attacca, cercheDi, uniscCandidati, GIRO } = M;
  const storti = Object.keys(DENTRO_ALEX).filter(k => !PASSAGGI_ALEX[k] || DENTRO_ALEX[k].some(p => PASSAGGI_ALEX[k].indexOf(p) < 0));
  ok(!storti.length, 'X DENTRO_ALEX: ogni frase è un passaggio vero' + (storti.length ? ' — storti: ' + storti.join(', ') : ''));
  // frontalini «Ripristino frontalini»: battere e malta NON mancano, passivante sì
  const fr = pulisciBlocco({ mancano: ['Battere il cemento che si stacca', 'Ricostruire con malta da ripristino', 'Passivante sui ferri'] }, { lavoro: 'Frontalini', dettato: 'Rifare i frontalini dei balconi' }, [], true, true);
  ok(fr.mancano.join('|') === 'Passivante sui ferri', 'X frontalini: mancano solo i passaggi a parte (passivante), non battere/malta');
  const fi = pulisciBlocco({ mancano: ['Misurare i vani', 'Schiuma e nastri sigillanti', 'Controtelaio (se serve)'] }, { lavoro: 'Finestre', dettato: 'Cambiare le finestre' }, [], true, true);
  ok(fi.mancano.join('|') === 'Controtelaio (se serve)', 'X finestre: misure e schiuma stanno nella posa');
  const vu = pulisciBlocco({ mancano: ['Misurare i vani'] }, { lavoro: 'Finestre', dettato: 'Cambiare le finestre' }, [], true, false);
  ok(vu.mancano.join('|') === 'Misurare i vani', 'X senza righe sue il filtro DENTRO non vale');
  ok(PASSAGGI_ALEX['Rifare il bagno'].indexOf('Impermeabilizzazione sotto la doccia') === 7, 'X bagno: impermeabilizzazione sotto la doccia dopo il massetto');
  ok(unitaNorma('t') === 't' && unitaNorma('tonnellate') === 't' && unitaNorma('mq') === 'm²', 'X unità: «t» riconosciuta');
  ok(!stessoOggetto(['rimozione', 'pavimento', 'sottofondo'], 'Rimozione di infissi di qualsiasi natura, in qualunque piano'), 'X rimozione pavimento ≠ rimozione infissi');
  ok(stessoOggetto(['rimozione', 'pavimento'], 'Rimozione di pavimento in piastrelle compreso sottofondo'), 'X rimozione pavimento = rimozione pavimento');
  ok(!stessoOggetto(['stuccatura', 'pareti'], 'STUCCATURA DELLE LASTRE PREFABBRICATE SU TUTTA LA SUPERFICIE'), 'X stuccatura pareti ≠ stuccatura lastre');
  ok(stessoOggetto(['ponteggio', 'tubi giunti'], 'Ponteggi con sistema a telaio'), 'X prima parola non generica: nessun controllo');
  ok(stessoOggetto(['tinteggiatura', 'pareti', 'interne'], 'Tinteggiatura con idropittura per interni, su pareti'), 'X tinteggiatura pareti: oggetto trovato');
  // 21 dic 2026: Veneto — «dipintura» e la voce misurata sulla superficie in pianta
  ok(stessoOggetto(['dipintura', 'lavabile'], 'Dipintura con idropittura murale lavabile per interno/esterno', 'Tinteggiatura pareti con idropittura lavabile'), 'Y Veneto: dipintura lavabile = tinteggiatura');
  ok(!stessoOggetto(['tinteggiatura', 'lavabile'], 'TINTEGGIATURA A DUE MANI CON IDROPITTURE LAVABILI DI LOCALI / ALLOGGI - (unità di misura = superficie pavimentata in pianta)', 'Tinteggiatura pareti con idropittura lavabile'), 'Y voce a superficie in pianta ≠ riga a m² di pareti');
  /* Y — 20 dic 2026 sera: la stessa finitura, l'oggetto scritto in un altro modo, l'avviso dell'isolante */
  ok(!stessoOggetto(['rasatura armata', 'rete', 'cappotto'], 'Armatura di intonaci e rivestimenti plastici mediante applicazione di rete in fibra di vetro: peso 80 g/mq'), 'Y rasatura armata ≠ solo la rete (Bologna)');
  ok(stessoOggetto(['rasatura', 'stucco', 'pareti'], 'Preparazione alla tinteggiatura di superfici interne intonacate, rifinite mediante rasatura totale con gesso dolce'), 'Y rasatura con stucco = rasatura con gesso su intonaco (Palermo)');
  ok(stessoOggetto(['tinteggiatura', 'pareti'], 'Pitturazione di pareti interne con idropittura'), 'Y Lombardia: «pitturazione» è la stessa finitura');
  ok(!stessoOggetto(['tinteggiatura', 'pareti'], 'Rasante per pareti a base di calce'), 'Y tinteggiatura ≠ rasante');
  ok(M.avvisoVoce('Davanzali in pietra', [{ descrizione: 'Davanzale in pietra naturale accoppiato ad isolante termico' }]) === "comprende anche l'isolante", 'Y davanzale: avviso dell\'isolante');
  ok(M.avvisoVoce('Davanzale termico in pietra', [{ descrizione: 'Davanzale accoppiato ad isolante termico' }]) === '', 'Y davanzale termico: niente avviso');
  const v = [{ n: 1, testo: 'Trasporto', unita: 'm³', parole: ['trasporto'] }];
  const lontani = attacca(v, [{ n: 1, codice: 'A', descrizione: 'x', unita: 'm³', prezzo: 33 }, { n: 1, codice: 'B', descrizione: 'y', unita: 'm³', prezzo: 139 }], [{ n: 1, k: 'a,b' }]);
  const vicini = attacca(v, [{ n: 1, codice: 'A', descrizione: 'x', unita: 'm³', prezzo: 30 }, { n: 1, codice: 'B', descrizione: 'y', unita: 'm³', prezzo: 40 }], [{ n: 1, k: 'a,b' }]);
  ok(lontani[0].prezzario === null && vicini[0].prezzario && vicini[0].prezzario.prezzo === 35, 'X forbice 33-139 → niente confronto; 30-40 → media 35');
  const ce = cercheDi([{ n: 3, parole: ['guaina', 'membrana bituminosa'], unita: 'm²' }, { n: 4, parole: ['ponteggio'], unita: null }], 'Trento');
  ok(ce.length === 3 && ce[2].n === 3 + GIRO && ce[2].parole[0] === 'membrana bituminosa', 'X ricerca girata: «membrana bituminosa» per prima, solo per righe con 2+ parole');
  const un = uniscCandidati([1,2,3,4,5,6].map(i => ({ n: 3, codice: 'G' + i })).concat([{ n: 3 + GIRO, codice: 'G1' }, { n: 3 + GIRO, codice: 'M1' }, { n: 3 + GIRO, codice: 'M2' }]));
  ok(un.map(c => c.codice).join() === 'G1,G2,G3,G4,G5,G6,M1,M2' && un.every(c => c.n === 3), 'X unione senza punti: prima la ricerca normale, poi le girate, senza doppioni, n giusto');
  const up = uniscCandidati([1,2,3,4,5,6,7,8].map(i => ({ n: 3, codice: 'G' + i, punti: 200 })).concat([{ n: 3 + GIRO, codice: 'M1', punti: 360 }, { n: 3 + GIRO, codice: 'M2', punti: 270 }]));
  ok(up.length === 8 && up[0].codice === 'M1' && up[1].codice === 'M2', 'X unione per punti: le membrane (360) prima delle guaine dei cavi (200)');
  ok(!stessoOggetto(['rasatura', 'rete'], 'Rasatura di vecchi intonaci civili, con: sovrapprezzo per armatura con rete', 'Rasatura armata con rete') && stessoOggetto(['rasatura', 'rete'], 'Rasatura armata con rete in fibra', 'Rasatura armata con rete'), 'X voce «sovrapprezzo» scartata se la riga non lo è');
}

// AA — 21 dic 2026, COLLAUDO LARGO (9 prove dal vivo: Trento, Bolzano, Catania, Cosenza, Milano, Napoli, Padova, Roma, Torino)
{
  const M = await import('../netlify/functions/capitolato.mjs');
  const so = M.stessoOggetto;
  ok(!so(['pavimento', 'parquet', 'rovere'], 'Posa in opera di pavimento in parquet prefinito: listoni o listoncini ad incastro posati a colla', 'Pavimento in parquet rovere prefinito incollato, mq 40'), 'AA sola posa ≠ fornitura e posa (Cosenza +488%)');
  ok(so(['posa', 'parquet'], 'Posa in opera di pavimento in parquet prefinito', 'Solo posa parquet, legno fornito dal cliente'), 'AA sola posa = riga «solo posa»');
  ok(so(['pavimento', 'gres'], 'Fornitura e posa in opera di pavimento in gres', 'Pavimento in gres'), 'AA fornitura e posa resta buona');
  ok(!so(['ripristino', 'passivante', 'malta tixotropica'], 'Rifacimento di intonaco civile liscio a tre strati per il ripristino di frontalini semplici, costituito da rinzaffo e da uno strato di malta fine, spessore 25 mm', "Trattamento ferri d'armatura frontalini con passivante e ripristino con malta tixotropica"), 'AA ferri + passivante ≠ intonaco dei frontalini (Napoli)');
  ok(so(['ripristino', 'passivante'], 'Ripristino di calcestruzzo ammalorato con trattamento dei ferri di armatura con boiacca passivante', 'Ripristino frontalini con passivante'), 'AA ferri + passivante = ripristino del calcestruzzo');
  ok(!so(['impermeabilizzazione', 'guaina', 'bituminosa'], 'Impermeabilizzazione di sottofondi contro umidità di risalita, fornitura e posa in opera con guaina bituminosa', 'Impermeabilizzazione terrazzo con doppia guaina bituminosa'), 'AA guaina del terrazzo ≠ umidità di risalita (Bolzano)');
  ok(!so(['tinteggiatura', 'idropittura', 'lavabile'], 'Tinteggiatura di pareti e soffitti esterni, mediante applicazione con rullo e/o pennello di due mani di pittura idropittura lavabile', 'Tinteggiatura pareti e soffitti con idropittura lavabile due mani')
    && so(['tinteggiatura', 'esterni'], 'Tinteggiatura di pareti e soffitti esterni, mediante applicazione con rullo', 'Tinteggiatura facciata esterni')
    && so(['tinteggiatura', 'pareti'], 'Tinteggiatura di pareti e soffitti interni ed esterni', 'Tinteggiatura pareti'), 'AA pittura esterni solo per righe di esterni (Trento)');
  const v = [{ n: 1, testo: 'Tinteggiatura pareti', unita: 'm²', parole: ['tinteggiatura'] }];
  const cand = (pp) => pp.map((p, i) => ({ n: 1, codice: 'C' + i, descrizione: 'Tinteggiatura interni', unita: 'm²', prezzo: p }));
  const tre = M.attacca(v, cand([8.58, 5.67, 6.0]), [{ n: 1, k: 'a,b,c' }]);
  const cinque = M.attacca(v, cand([13.76, 43.44, 42.33, 40.06, 41.15]), [{ n: 1, k: 'a,b,c,d,e' }]);
  const due = M.attacca(v, cand([33, 139]), [{ n: 1, k: 'a,b' }]);
  ok(tre[0].prezzario && tre[0].prezzario.prezzo === 5.84 && cinque[0].prezzario && cinque[0].prezzario.codici.length === 4 && due[0].prezzario === null, 'AA forbice larga: si tengono le voci vicine alla mediana se sono la maggioranza (5,84; 4 guaine), due lontane → niente');
  const ce = M.cercheDi([{ n: 1, parole: ['rimozione', 'pavimento', 'piastrelle'], unita: 'm²' }, { n: 2, parole: ['demolizione', 'tramezzi'], unita: 'm²' }], 'Trento');
  ok(ce.some(c => c.n === 1 + 2 * M.GIRO && c.parole[0] === 'demolizione' && c.parole.includes('pavimento')) && ce.some(c => c.n === 2 + 2 * M.GIRO && c.parole[0] === 'rimozione'), 'AA ricerca anche «demolizione» per «rimozione» e viceversa (Trento 22,08)');
  ok(M.parolaChiave('Montare il ponteggio') === 'ponteg' && M.parolaChiave('Scarico a terra') === 'scari', 'AA parola chiave del passaggio senza il verbo');
  const bl = M.pulisciBlocco({ passaggi: ['Montare il ponteggio', 'Scendere le tegole', 'Fare il colmo', 'Mettere la guaina'], mancano: ['Montare il ponteggio'],
    da_chiarire: [{ voce: 'Lavori in quota', manca: 'se il ponteggio è compreso', domanda: 'Il ponteggio è compreso?' },
      { voce: 'Guaina', manca: 'il tipo di guaina', domanda: 'Che guaina?' },
      { voce: 'Ponteggio e sicurezza', manca: 'se il ponteggio è compreso nel prezzo', domanda: 'x?' }] }, { lavoro: 'Tetto', dettato: '' }, [{ testo: 'Guaina' }], true, true);
  ok(bl.da_chiarire.map(q => q.voce).join('|') === 'Guaina', 'AA la domanda sul ponteggio che già manca si butta, anche col titolo «Ponteggio e sicurezza» (Catania); le altre restano');
  const bl2 = M.pulisciBlocco({ passaggi: ['Montare il ponteggio', 'a', 'b', 'c'], mancano: ['Montare il ponteggio'], da_chiarire: [{ voce: 'Ponteggio', manca: 'quanti mesi di ponteggio', domanda: 'x?' }] }, { lavoro: 'T', dettato: '' }, [{ testo: 'Ponteggio di facciata a corpo' }], true, true);
  ok(bl2.da_chiarire.length === 1, 'AA se il ponteggio è una riga del preventivo la domanda resta');
  ok(M.avvisoVoce('Fornitura e posa guaina impermeabilizzante', [{ descrizione: 'Fornitura e posa in opera di strato di isolamento con guaina prefabbricata a base di bitume' }]) === '', 'AA «isolamento con guaina» è impermeabilizzazione: niente avviso (Catania)');
  const pit = M.pulisciBlocco({ passaggi: ['Pittura in due mani', 'a', 'b', 'c'], mancano: ['Pittura in due mani'], da_chiarire: [{ voce: 'Frontalini', manca: 'la pittura finale', domanda: 'Al quarzo o ai silicati, a rullo o a spruzzo?' }] }, { lavoro: 'F', dettato: '' }, [{ testo: 'Frontalini' }], true, true);
  ok(pit.da_chiarire.length === 1, 'AA la regola PITTURA di Alex si chiede anche se la pittura manca');
  const dop = M.togliDoppioni([{ da_chiarire: [{ voce: 'Tetto', manca: 'se il ponteggio è compreso', domanda: 'a' }] }, { da_chiarire: [{ voce: 'Canali', manca: 'se il ponteggio o la piattaforma sono compresi', domanda: 'b' }, { voce: 'Canali', manca: 'lo spessore del rame', domanda: 'c' }] }]);
  ok(dop[0].da_chiarire.length === 1 && dop[1].da_chiarire.map(q => q.domanda).join() === 'c', 'AA il ponteggio si chiede una volta sola fra i blocchi (Catania tetto + canali)');
  ok(M.pulisciLettura({ lavori: [{ lavoro: 'Bagno' }], voci: [{ testo: '1) togliere tutto il bagno vecchio' }, { testo: '12. impianto' }, { testo: '2,5 cm di massetto' }] }).voci.map(x => x.testo).join('|') === 'togliere tutto il bagno vecchio|impianto|2,5 cm di massetto', 'AA niente «1)» davanti alle righe, i numeri veri restano');
  ok(/Se fa solo un pezzo/.test(M.istruzioniLettura('ente', true)) && /SOLA POSA/.test(M.ISTRUZIONI_SCELTA) && /DUE lavorazioni/.test(M.ISTRUZIONI_SCELTA) && /tutte_le_righe/.test(M.ISTRUZIONI_SCELTA), 'AA istruzioni: dettato solo per tutto il lavoro; sola posa, due lavorazioni, le altre righe');
}

// H ogni lavoro dettato da Alex ha un risultato per ogni passaggio
{
  const { PASSAGGI_ALEX, RISULTATI_ALEX, risultatiAlex } = await import('../netlify/functions/capitolato.mjs');
  const k = Object.keys(PASSAGGI_ALEX);
  const storti = k.filter(n => !risultatiAlex(PASSAGGI_ALEX[n]) || PASSAGGI_ALEX[n].length > 15 || PASSAGGI_ALEX[n].length < 4);
  ok(k.length === 24 && !storti.length && Object.keys(RISULTATI_ALEX).length === 24, 'H 24 lavori, ognuno con i suoi risultati' + (storti.length ? ' — storti: ' + storti.join(', ') : ''));
}

// ---------- I-O: il capitolato A BLOCCHI ----------
const M = await import('../netlify/functions/capitolato.mjs');
const leggi = async (corpo, tok) => { const r = await chiama(Object.assign({ fase: 'leggi' }, corpo), tok); return { r, d: await r.json() }; };
const blocchi = async (d) => { const r = await chiama({ fase: 'blocchi', pacco: d.pacco, firma: d.firma }); return { r, d: await r.json() }; };
const CONDO = [{ lavoro: 'Facciata', dettato: 'rifare la FACCIATA' }, { lavoro: 'Grondaie', dettato: 'Rifare canali e discendenti (grondaie)' }, { lavoro: 'Ringhiere', dettato: 'Verniciare le ringhiere' }, { lavoro: 'Facciata', dettato: 'Rifare la facciata' }, { lavoro: 'Cancello automatico', dettato: 'cancello inventato' }, { lavoro: 'Frontalini', dettato: 'Rifare i frontalini dei balconi' }, { lavoro: 'Androne', dettato: "Rifare l'androne del condominio" }, { lavoro: 'Piazzale', dettato: 'Rifare il piazzale o il cortile' }, { lavoro: 'Terrazzo', dettato: '' }];
LETTURA = Object.assign({}, LETTURA, { lavoro: 'Condominio', lavori: CONDO });
BLOCCO = t => /Il lavoro: Facciata/.test(t) ? { passaggi: ['Inventato'], come_deve_venire: ['x'], mancano: ['Fissativo', 'Inventato', 'Fissativo'], da_chiarire: [{ voce: 'Tinteggiatura', manca: 'che pittura', domanda: 'al quarzo o ai silicati?' }] }
  : { passaggi: ['Uno', 'Due', 'Tre', 'Quattro'], come_deve_venire: ['Bene'], mancano: ['Due'], da_chiarire: [] };
// I
segnati = []; aiTesti = []; aiBlocchi = [];
let L = await leggi({ preventivo: PREV }, 'buono2');
ok(L.r.status === 200 && aiTesti.length === 1 && aiBlocchi.length === 0, 'I leggi: una sola chiamata AI, nessun blocco ancora');
ok(segnati.length === 1 && L.d.restano === 2, 'I leggi: la prova si conta qui (restano 2)');
ok(typeof L.d.pacco === 'string' && /^[0-9a-f]{64}$/.test(L.d.firma) && L.d.voci.length === 1, 'I leggi: torna voci, pacco e firma');
// L
ok(L.d.lavori.length === 6, 'L al massimo 6 blocchi (doppione Facciata tolto) — sono ' + L.d.lavori.length);
const P = JSON.parse(L.d.pacco);
ok(P.blocchi[0].dettato === 'Rifare la facciata' && P.blocchi[3].dettato === '' && P.blocchi[3].lavoro === 'Cancello automatico', 'L dettato riconosciuto anche in maiuscolo, quello inventato diventa vuoto');
// J
segnati = []; aiBlocchi = []; aiAttesa = 300;
let t0 = Date.now(); let B = await blocchi(L.d); const ms = Date.now() - t0; aiAttesa = 0;
ok(B.r.status === 200 && B.d.blocchi.length === 6, 'J blocchi: 6 blocchi');
ok(segnati.length === 0, 'J blocchi: nessuna prova contata');
ok(aiBlocchi.length === 6 && ms < 900, 'J i 6 blocchi partono TUTTI INSIEME (' + ms + ' ms con 300 ms a chiamata)');
ok(aiBlocchi.every(x => /Tinteggiatura/.test(x.t)), 'J ogni blocco vede tutte le righe del preventivo');
// M
const F = B.d.blocchi[0];
ok(F.passaggi.join('|') === M.PASSAGGI_ALEX['Rifare la facciata'].join('|') && F.come_deve_venire.length === F.passaggi.length && /: /.test(F.come_deve_venire[0]), 'M facciata dettata: passaggi e risultati di Alex, quelli dell\'AI buttati');
ok(F.mancano.join('|') === 'Fissativo', 'M mancano: solo i passaggi veri, senza doppioni');
ok(/Fissativo/.test(aiBlocchi.find(x => /Il lavoro: Facciata/.test(x.t)).s) , 'M l\'AI riceve i passaggi di Alex del suo blocco');
ok(B.d.blocchi[3].passaggi.join('|') === 'Uno|Due|Tre|Quattro' && B.d.blocchi[3].mancano.join() === 'Due', 'M lavoro non dettato: passaggi dall\'AI');
ok(Array.isArray(B.d.voci) && B.d.confronto === 'solo_enti' && B.d.voci.every(v => v.prezzario === null), 'J privato: niente prezzario (solo_enti), le voci restano');
// K
let K = await chiama({ fase: 'blocchi', pacco: L.d.pacco.replace('Facciata', 'Facciatona'), firma: L.d.firma });
ok(K.status === 403, 'K pacco cambiato → 403');
K = await chiama({ fase: 'blocchi', pacco: L.d.pacco, firma: 'a'.repeat(64) });
ok(K.status === 403, 'K firma sbagliata → 403');
const vecchio = JSON.stringify(Object.assign(JSON.parse(L.d.pacco), { ts: Date.now() - 16 * 60 * 1000 }));
K = await chiama({ fase: 'blocchi', pacco: vecchio, firma: M.firma(vecchio, 'servizio') });
ok(K.status === 403, 'K pacco scaduto (16 minuti) → 403');
ok(!!M.apriPacco(L.d.pacco, L.d.firma, 'servizio', Date.now()), 'K il pacco buono si apre');
// O
aiRompi = t => /Il lavoro: (Facciata|Cancello)/.test(t);
B = await blocchi(L.d);
ok(B.r.status === 200 && B.d.blocchi.length === 5 && B.d.blocchi[0].incompleto === true && !B.d.blocchi.some(b => b.lavoro === 'Cancello automatico'), 'O blocco rotto: il dettato resta (incompleto), quello non dettato sparisce');
aiRompi = t => !/Il lavoro: (Facciata|Grondaie|Ringhiere|Frontalini|Androne)/.test(t) || true;
const soloNuovo = JSON.stringify(Object.assign(JSON.parse(L.d.pacco), { blocchi: [{ lavoro: 'Terrazzo', dettato: '' }] }));
B = await blocchi({ pacco: soloNuovo, firma: M.firma(soloNuovo, 'servizio') });
ok(B.r.status === 502 && B.d.riprova === true, 'O tutti i blocchi rotti → 502 con «riprova»');
aiRompi = () => false;
// P + L (numeri dei lavori dopo i doppioni)
{
  const lt = M.pulisciLettura({ lavori: [{ lavoro: 'Facciata', dettato: 'Rifare la facciata' }, { lavoro: 'Facciata bis', dettato: 'Rifare la facciata' }, { lavoro: 'Grondaie', dettato: '' }],
    voci: [{ testo: 'Tinteggiatura facciata', lavoro: 1 }, { testo: 'Intonaco', lavoro: 2 }, { testo: 'Canali in rame', lavoro: 3 }, { testo: 'Ponteggio', lavoro: 9 }] });
  ok(lt.blocchi.length === 2 && lt.voci.map(v => v.lavoro).join() === '1,1,2,1', 'L i numeri delle voci seguono i blocchi dopo i doppioni (' + lt.voci.map(v => v.lavoro).join() + ')');
  const pac = JSON.stringify({ ts: Date.now(), tipo: 'condominio', regione: 'Lazio', haPrev: true, note: '', blocchi: lt.blocchi, voci: lt.voci });
  aiBlocchi = []; BLOCCO = () => ({ passaggi: ['Uno', 'Due', 'Tre', 'Quattro'], come_deve_venire: ['x'], mancano: [], da_chiarire: [{ voce: 'Canali', manca: 'il materiale', domanda: 'rame?' }] });
  const B2 = await blocchi({ pacco: pac, firma: M.firma(pac, 'servizio') });
  const tf = aiBlocchi.find(x => /Il lavoro: Facciata/.test(x.t)).t, tg = aiBlocchi.find(x => /Il lavoro: Grondaie/.test(x.t)).t;
  const mie = s => s.split('Le ALTRE righe')[0];
  ok(/Tinteggiatura facciata/.test(mie(tf)) && /Ponteggio/.test(mie(tf)) && !/Canali in rame/.test(mie(tf)) && /ALTRE righe[\s\S]*Canali in rame/.test(tf), 'P la facciata ha le sue righe (col ponteggio) e i canali fra le ALTRE');
  ok(/Canali in rame/.test(mie(tg)) && !/Tinteggiatura/.test(mie(tg)), 'P le grondaie hanno solo la loro riga fra le sue');
  // Q
  ok(B2.d.blocchi[0].da_chiarire.length === 1 && B2.d.blocchi[1].da_chiarire.length === 0, 'Q la stessa domanda resta solo nel primo blocco');
  // R
  CANDIDATI = true; aiScelte = [];
  const v9 = Array.from({ length: 9 }, (_, i) => ({ n: i + 1, testo: 'riga ' + (i + 1), lavoro: 1, quantita: 10, unita: 'm²', importo: 100, parole: ['tinteggiatura'] }));
  const pac9 = JSON.stringify({ ts: Date.now(), tipo: 'ente', regione: 'Lazio', haPrev: true, note: '', blocchi: [{ lavoro: 'Pitturare', dettato: '' }], voci: v9 });
  let R9 = await blocchi({ pacco: pac9, firma: M.firma(pac9, 'servizio') });
  ok(aiScelte.length === 3 && aiScelte.map(a => a.length).join() === '4,4,1' && R9.d.voci.filter(v => v.prezzario).length === 9 && R9.d.confronto === 'ok', 'R 9 righe → 3 pezzi (4,4,1), tutte col prezzario');
  sceltaRompi = righe => righe[0].n === 5;
  R9 = await blocchi({ pacco: pac9, firma: M.firma(pac9, 'servizio') });
  ok(R9.d.confronto === 'ok' && R9.d.voci.filter(v => v.prezzario).length === 5 && /529/.test(R9.d.motivo || ''), 'R un pezzo rotto: le altre 5 righe restano, e c\'è il motivo');
  sceltaRompi = () => true;
  R9 = await blocchi({ pacco: pac9, firma: M.firma(pac9, 'servizio') });
  ok(R9.d.confronto === 'non_riuscito' && /529/.test(R9.d.motivo || ''), 'R tutti i pezzi rotti: non_riuscito col motivo');
  sceltaRompi = () => false; CANDIDATI = false;
}
// S — il prezzario SOLO per l'ente pubblico
{
  CANDIDATI = true;
  const v2 = [{ n: 1, testo: 'Tinteggiatura', lavoro: 1, quantita: 10, unita: 'm²', importo: 100, parole: ['tinteggiatura'] }];
  const pz = tipo => { const s = JSON.stringify({ ts: Date.now(), tipo, regione: 'Lazio', haPrev: true, da: 'cliente', totale: 100, note: '', blocchi: [{ lavoro: 'Pitturare', dettato: '' }], voci: v2 }); return { pacco: s, firma: M.firma(s, 'servizio') }; };
  for (const tipo of ['privato', 'condominio']) {
    candidatiChiamati = 0; aiScelte = [];
    const R = await blocchi(pz(tipo));
    ok(R.r.status === 200 && R.d.confronto === 'solo_enti' && candidatiChiamati === 0 && aiScelte.length === 0 && R.d.voci[0].prezzario === null, 'S ' + tipo + ': il prezzario non si chiama (niente database, niente AI)');
  }
  candidatiChiamati = 0; aiScelte = [];
  const R = await blocchi(pz('ente'));
  ok(R.d.confronto === 'ok' && candidatiChiamati === 1 && aiScelte.length === 1 && R.d.voci[0].prezzario && R.d.voci[0].prezzario.codici[0] === 'X1', 'S ente pubblico: il prezzario c\'è');
  // la fase 'leggi' mette nel pacco il tipo scelto
  LETTURA = Object.assign({}, LETTURA, { lavori: [{ lavoro: 'Pitturare', dettato: '' }] });
  const Le = await leggi({ preventivo: PREV, tipo: 'ente' }, 'buono5');
  ok(JSON.parse(Le.d.pacco).tipo === 'ente' && JSON.parse(Le.d.pacco).da === 'impresa', 'S il tipo «ente» arriva nel pacco (e da: impresa)');
  CANDIDATI = false;
}
// T — i prezzi SENZA NOMI
{
  const PERMESSE = 'da,dettato,importo,lavoro,parole,provincia,quantita,regione,tipo,totale,unita';
  const VOCI = [{ n: 1, testo: 'Tinteggiatura sig. Rossi via Roma 3 tel 3331234567', lavoro: 1, quantita: 85, unita: 'm²', importo: 510, parole: ['tinteggiatura', 'lavabile'] },
    { n: 2, testo: 'Ponteggio', lavoro: 2, quantita: null, unita: null, importo: 300, parole: ['ponteggio'] },
    { n: 3, testo: 'Sconto', lavoro: 1, quantita: null, unita: null, importo: null, parole: [] }];
  LETTURA = Object.assign({}, LETTURA, { lavoro: 'Facciata', lavori: [{ lavoro: 'Facciata', dettato: 'Rifare la facciata' }, { lavoro: 'Ponteggio a parte', dettato: '' }], voci: VOCI, totale: 810 });
  salvatiPrezzi = [];
  const Lc = await leggi({ preventivo: PREV, tipo: 'condominio' }, 'buono6');
  await blocchi(Lc.d);
  const tutto = JSON.stringify(salvatiPrezzi);
  ok(salvatiPrezzi.length === 3 && salvatiPrezzi.every(r => Object.keys(r).sort().join() === PERMESSE), 'T solo le colonne permesse (' + (salvatiPrezzi[0] ? Object.keys(salvatiPrezzi[0]).sort().join() : 'niente') + ')');
  ok(!/Rossi|Roma|333|U:|utente|1\.2\.3\.4|tel-|Tinteggiatura sig/.test(tutto), 'T niente testo della riga, nomi, telefono, utente o indirizzo di rete');
  ok(salvatiPrezzi[0].lavoro === 'Rifare la facciata' && salvatiPrezzi[0].dettato === 'Rifare la facciata' && salvatiPrezzi[0].importo === 510 && salvatiPrezzi[0].unita === 'm²' && salvatiPrezzi[0].quantita === 85 && salvatiPrezzi[0].totale === 810, 'T la prima voce: lavoro dettato, quantità, unità, importo, totale');
  ok(salvatiPrezzi[1].lavoro === 'Ponteggio a parte' && salvatiPrezzi[1].dettato === null && salvatiPrezzi.every(r => r.tipo === 'condominio' && r.regione === 'Lazio' && r.provincia === 'Rieti' && r.da === 'impresa'), 'T blocco giusto per voce; tipo, provincia, regione e «impresa»');
  // cliente: senza token
  salvatiPrezzi = [];
  const Lcl = await leggi({ file: [{ tipo: 'image/jpeg', dati: 'AAAA' }], tipo: 'privato', dispositivo: 'tel-77' });
  await blocchi(Lcl.d);
  ok(salvatiPrezzi.length === 3 && salvatiPrezzi.every(r => r.da === 'cliente' && r.tipo === 'privato') && !/tel-77|1\.2\.3\.4/.test(JSON.stringify(salvatiPrezzi)), 'T dal cliente: «cliente», niente telefono né ip');
  // nessun prezzo da nessuna parte → niente righe
  const Mm = M.righeMercato({ haPrev: true, tipo: 'privato', regione: 'Lazio', da: 'cliente', totale: null, blocchi: [{ lavoro: 'X', dettato: '' }], voci: [{ n: 1, testo: 'a', lavoro: 1, importo: null, parole: [] }] });
  ok(Mm.length === 0, 'T righe senza nessun prezzo: non si salvano');
  ok(M.righeMercato({ haPrev: false, voci: VOCI, blocchi: [{ lavoro: 'X' }], totale: 5 }).length === 0, 'T senza preventivo: niente righe');
  // il salvataggio rotto non ferma il capitolato
  prezziRompi = true; salvatiPrezzi = [];
  const Lr = await leggi({ preventivo: PREV, tipo: 'privato' }, 'buono7');
  const Br = await blocchi(Lr.d);
  ok(Br.r.status === 200 && Br.d.blocchi.length === 2 && salvatiPrezzi.length === 3, 'T se il salvataggio non riesce, il capitolato arriva lo stesso');
  prezziRompi = false;
  // senza preventivo: niente salvato
  salvatiPrezzi = [];
  const Ls = await leggi({ testo: 'rifare la facciata del palazzo', dispositivo: 'tel-78' });
  await blocchi(Ls.d);
  ok(salvatiPrezzi.length === 0, 'T lavoro scritto a parole (senza preventivo): niente salvato');
}
// U — LA PROVINCIA (obbligatoria, solo dall'elenco, la regione si ricava da lei)
{
  const { createRequire } = await import('node:module');
  const req = createRequire(import.meta.url);
  const LIB = req('../netlify/functions/lib/province-italia.js');
  const fs = await import('node:fs');
  const finestra = {}; new Function('window', fs.readFileSync(new URL('../js/province-italia.js', import.meta.url), 'utf8'))(finestra);
  const geo = {}; new Function('window', fs.readFileSync(new URL('../js/geo-italia.js', import.meta.url), 'utf8'))(geo);
  const daGeo = {}; for (const reg in geo.GEO_ITALIA) for (const pr in geo.GEO_ITALIA[reg]) daGeo[pr] = reg;
  const ordina = o => JSON.stringify(Object.keys(o).sort().map(k => [k, o[k]]));
  ok(Object.keys(LIB).length === 107 && ordina(LIB) === ordina(finestra.PROVINCE_ITALIA) && ordina(LIB) === ordina(daGeo), 'U le tre liste delle province sono uguali (' + Object.keys(LIB).length + ')');
  ok(LIB['Forlì-Cesena'] === 'Emilia-Romagna' && LIB["L'Aquila"] === 'Abruzzo' && LIB.Rieti === 'Lazio', 'U nomi con accenti e apostrofi giusti');
  // senza provincia, vuota, inventata, testo strano, nome «del prototipo» → 400, niente prova, niente AI
  for (const [prov, nome] of [[SENZA, 'senza'], ['', 'vuota'], ['Atlantide', 'inventata'], ['rieti', 'minuscola'], ['Rieti; drop table', 'testo strano'], ['toString', 'toString'], ['__proto__', '__proto__'], [{ a: 1 }, 'oggetto'], [['Rieti'], 'lista']]) {
    segnati = []; aiTesti = [];
    const R = await chiama({ tipo: 'ente', testo: 'pitturare tre stanze di casa', dispositivo: 'tel-u', provincia: prov });
    const D = await R.json();
    ok(R.status === 400 && D.provincia === true && segnati.length === 0 && aiTesti.length === 0, 'U provincia ' + nome + ': 400, nessuna prova contata, AI non chiamata');
  }
  // 26 dic 2026: per casa privata e condominio la provincia e' «se vuoi»
  for (const t of ['privato', 'condominio']) {
    salvatiPrezzi.length = 0;
    const L0 = await leggi({ preventivo: PREV, tipo: t, provincia: '' }, t === 'privato' ? 'buono901' : 'buono902');
    const p0 = JSON.parse(L0.d.pacco || '{}');
    ok(L0.r.status === 200 && p0.provincia === null && p0.regione === null, 'U ' + t + ' senza provincia: si legge lo stesso, provincia e regione vuote');
  }
  // la regione la decide la provincia, non il browser
  LETTURA = Object.assign({}, LETTURA, { lavori: [{ lavoro: 'Pitturare', dettato: '' }], voci: [{ n: 1, testo: 'Tinteggiatura', lavoro: 1, quantita: 85, unita: 'm²', importo: 510, parole: ['tinteggiatura'] }], totale: 510 });
  const Lm = await leggi({ preventivo: PREV, tipo: 'ente', provincia: 'Padova', regione: 'Lazio' }, 'buono8');
  const pm = JSON.parse(Lm.d.pacco);
  ok(Lm.r.status === 200 && pm.provincia === 'Padova' && pm.regione === 'Veneto' && Lm.d.regione === 'Veneto' && Lm.d.anno === 2026, 'U Padova → Veneto (la «regione: Lazio» del browser non conta), prezzario Veneto 2026');
  // 21 dic 2026: il Veneto ora c'e' → si cerca col Veneto (e mai col Lazio del browser) e «tinteggiatura» diventa «dipintura»
  CANDIDATI = true; candidatiChiamati = 0; aiScelte = []; salvatiPrezzi = [];
  let corpoVe = null; const fVe = globalThis.fetch;
  globalThis.fetch = async (u, o) => { if (String(u).includes('/rpc/capitolato_candidati')) corpoVe = JSON.parse(o.body); return fVe(u, o); };
  const Bm = await blocchi(Lm.d);
  globalThis.fetch = fVe;
  ok(Bm.r.status === 200 && Bm.d.confronto === 'ok' && candidatiChiamati === 1 && corpoVe && corpoVe._regione === 'Veneto' && JSON.stringify(corpoVe._cerche).includes('dipintura') && !JSON.stringify(corpoVe._cerche).includes('tinteggiatura'), 'U ente in Veneto: prezzario del Veneto, «tinteggiatura» cercata come «dipintura»');
  ok(salvatiPrezzi.length === 1 && salvatiPrezzi[0].provincia === 'Padova' && salvatiPrezzi[0].regione === 'Veneto', 'U prezzi salvati con provincia e regione vere (Padova, Veneto)');
  // ente nel Lazio: il prezzario c'e' e si cerca col Lazio
  const Lr = await leggi({ preventivo: PREV, tipo: 'ente', provincia: 'Viterbo' }, 'buono9');
  let regChiesta = null; const fPrima = globalThis.fetch;
  globalThis.fetch = async (u, o) => { if (String(u).includes('/rpc/capitolato_candidati')) regChiesta = JSON.parse(o.body)._regione; return fPrima(u, o); };
  candidatiChiamati = 0;
  const Br = await blocchi(Lr.d);
  globalThis.fetch = fPrima;
  ok(Br.d.confronto === 'ok' && candidatiChiamati === 1 && regChiesta === 'Lazio' && Lr.d.anno === 2023, 'U ente a Viterbo: prezzario del Lazio 2023');
  // ente a Milano: prezzario della Lombardia 2026, cercato con le parole lombarde
  const Lmi = await leggi({ preventivo: PREV, tipo: 'ente', provincia: 'Milano' }, 'buono10');
  let corpoMi = null; const fPrima2 = globalThis.fetch;
  globalThis.fetch = async (u, o) => { if (String(u).includes('/rpc/capitolato_candidati')) corpoMi = JSON.parse(o.body); return fPrima2(u, o); };
  candidatiChiamati = 0;
  const Bmi = await blocchi(Lmi.d);
  globalThis.fetch = fPrima2;
  ok(Bmi.d.confronto === 'ok' && candidatiChiamati === 1 && corpoMi && corpoMi._regione === 'Lombardia' && Lmi.d.anno === 2026 && JSON.stringify(corpoMi._cerche).includes('pitturazione') && !JSON.stringify(corpoMi._cerche).includes('tinteggiatura'), 'U ente a Milano: prezzario della Lombardia 2026, «tinteggiatura» cercata come «pitturazione»');
  // V (20 dic 2026 sera): alla ricerca arriva anche l'UNITA' della riga (m² pesa più di m)
  ok(corpoMi && corpoMi._cerche[0] && corpoMi._cerche[0].unita === 'm²', 'V la ricerca riceve l\'unità della riga (m²)');
  // W (20 dic 2026): le regioni nuove — ognuna col suo prezzario; Trento e Bolzano ognuna col SUO
  let nW = 20;
  for (const [prov, reg, anno] of [['Napoli', 'Campania', 2026], ['Palermo', 'Sicilia', 2024], ['Cagliari', 'Sardegna', 2026], ['Potenza', 'Basilicata', 2026], ['Cosenza', 'Calabria', 2025], ['Aosta', "Valle d'Aosta", 2026], ['Trento', 'Trento', 2026], ['Bolzano', 'Bolzano', 2026],
    ['Udine', 'Friuli-Venezia Giulia', 2026], ['Terni', 'Umbria', 2025], ['Pescara', 'Abruzzo', 2026], ['Genova', 'Liguria', 2026], ['Campobasso', 'Molise', 2026], ['Venezia', 'Veneto', 2026]]) {
    const Lw = await leggi({ preventivo: PREV, tipo: 'ente', provincia: prov }, 'buono' + (nW++));
    let regW = null; const fW = globalThis.fetch;
    globalThis.fetch = async (u, o) => { if (String(u).includes('/rpc/capitolato_candidati')) regW = JSON.parse(o.body)._regione; return fW(u, o); };
    candidatiChiamati = 0;
    const Bw = await blocchi(Lw.d);
    globalThis.fetch = fW;
    ok(Lw.d.regione === reg && Lw.d.anno === anno && Bw.d.confronto === 'ok' && regW === reg, 'W ente a ' + prov + ': prezzario ' + reg + ' ' + anno);
  }
  CANDIDATI = false;
  // pacco firmato ma con una provincia inventata dentro: in tabella niente provincia/regione inventate
  const rm = M.righeMercato({ haPrev: true, tipo: 'privato', provincia: 'Atlantide', regione: 'Atlantide', da: 'cliente', totale: 100, blocchi: [{ lavoro: 'X', dettato: '' }], voci: [{ n: 1, lavoro: 1, importo: 100, parole: [] }] });
  ok(rm.length === 1 && rm[0].provincia === null && rm[0].regione === null, 'U provincia inventata nel pacco: in tabella provincia e regione vuote');
  // niente dati personali con la provincia
  ok(!/tel-|1\.2\.3\.4|U:|utente|Rossi/.test(JSON.stringify(salvatiPrezzi)), 'U con la provincia: ancora niente telefono, ip, utente, nomi');
}
// V (20 dic 2026 sera): le parole lombarde si cambiano anche dentro le parole a più termini
ok(M.paroleRegione('Lombardia', ['pavimento gres', 'intonaco']).join('|') === 'pavimentazione gres|intonacatura', 'V Lombardia: «pavimento gres» → «pavimentazione gres»');
ok(M.paroleRegione('Lazio', ['pavimento gres']).join('|') === 'pavimento gres', 'V Lazio: le parole restano come sono');
ok(M.paroleRegione('Calabria', ['tinteggiatura']).join('|') === 'verniciatura' && M.paroleRegione("Valle d'Aosta", ['tinteggiatura lavabile']).join('|') === 'pittura lavabile' && M.paroleRegione('Friuli-Venezia Giulia', ['tinteggiatura']).join('|') === 'idropittura', 'W Calabria «verniciatura», Valle d\'Aosta «pittura» (come scrivono i loro prezzari)');
// Z (21 dic 2026): voce normale se la riga non chiede un prodotto speciale (Palermo: niente «ecobiocompatibile»)
ok(/Se la riga NON chiede un prodotto speciale \(ecobiocompatibile[^)]*\), scegli SOLO le voci col prodotto normale/.test(M.ISTRUZIONI_SCELTA), 'Z istruzioni: senza prodotto speciale si sceglie la voce normale');
// Z: terza ricerca coi sinonimi (rasatura armata → «Intonaco…», idrolavaggio → «Pulitura… idropulitrice»)
{
  const ce = M.cercheDi([{ n: 5, parole: ['rasatura', 'armata', 'rete'], unita: 'm²' }, { n: 6, parole: ['idrolavaggio', 'facciata'], unita: 'm²' }, { n: 7, parole: ['rasatura', 'pareti'], unita: 'm²' }], 'Emilia-Romagna');
  const terze = ce.filter(c => c.n > 2 * M.GIRO);
  ok(terze.length === 1 && terze.some(c => c.n === 6 + 2 * M.GIRO && c.parole[0] === 'pulitura' && c.parole.includes('facciata')), 'Z terza ricerca: «pulitura idropulitrice» per l\'idrolavaggio, niente per le rasature');
  const un = M.uniscCandidati([{ n: 5, codice: 'R1', punti: 530 }, { n: 5 + M.GIRO, codice: 'R2', punti: 440 }, { n: 5 + 2 * M.GIRO, codice: 'A08.016.033', punti: 530 }, { n: 5 + 2 * M.GIRO, codice: 'R1', punti: 540 }]);
  ok(un.length === 3 && un.every(c => c.n === 5) && un.some(c => c.codice === 'A08.016.033'), 'Z unione: la terza ricerca torna sulla riga giusta, senza doppioni');
}
// Z (21 dic 2026, prove dal vivo): «fondo isolante» delle pitture non e' l'isolante; il davanzale con l'isolante si'
ok(M.avvisoVoce('Tinteggiatura pareti interne con pittura lavabile', [{ descrizione: 'Tinteggiatura per interni con pittura lavabile, previa pulitura e successivo trattamento delle superfici con idoneo fondo isolante' }]) === ''
  && M.avvisoVoce('Tinteggiatura pareti', [{ descrizione: "Tinteggiatura di parete con due mani di pittura acrilica, applicata a pennello dopo due mani di isolante" }]) === ''
  && M.avvisoVoce('Tinteggiatura pareti', [{ descrizione: 'Tinteggiatura in tinta chiara, applicata su superfici interne, con imprimitura con isolante all acqua e mano a finire' }]) === ''
  && M.avvisoVoce('Davanzale in marmo', [{ descrizione: 'Davanzale in pietra con pannello isolante in polistirene' }]) === "comprende anche l'isolante", 'Z avviso: niente isolante per il primer delle pitture (Palermo, Bologna), si per il davanzale');
ok(M.stessoOggetto(['rasatura', 'rete', 'fibra di vetro'], 'Intonaco a base di calce idoneo per cappotto e rasatura armata, ad alta adesivita', 'Rasatura armata con rete in fibra di vetro') === false
  && M.stessoOggetto(['rasatura', 'rete'], 'Rasatura di vecchi intonaci civili, compresa la scartavetratura', 'Rasatura con rete') === false
  && M.stessoOggetto(['rasatura', 'armata'], 'Rasatura armata di superfici con rasante cementizio e rete in fibra di vetro', 'Rasatura armata') === true
  && M.stessoOggetto(['rasatura', 'pareti'], 'Rasatura di vecchi intonaci civili, compresa la scartavetratura', 'Rasatura pareti') === true, 'Z rasatura con rete: la voce deve avere la rete (Bologna A08.016.033 = rasante senza rete, no); la rasatura semplice resta');
// N
LETTURA = Object.assign({}, LETTURA, { lavori: [{ lavoro: 'Bagno', dettato: 'Rifare il bagno' }] });
segnati = []; aiBlocchi = [];
L = await leggi({ testo: 'devo rifare il bagno di casa', dispositivo: 'tel-50' });
B = await blocchi(L.d);
ok(L.d.voci.length === 0 && B.d.blocchi.length === 1 && aiBlocchi.length === 0 && B.d.blocchi[0].mancano.length === 0, 'N bagno senza preventivo: niente AI per il blocco, niente mancano');
// legacy con più lavori: la forma di prima resta (il primo blocco in cima)
LETTURA = Object.assign({}, LETTURA, { lavori: CONDO.slice(0, 2) });
r = await chiama({ testo: 'facciata e grondaie', dispositivo: 'tel-51' }); d = await r.json();
ok(r.status === 200 && d.blocchi.length === 2 && d.passaggi.join('|') === M.PASSAGGI_ALEX['Rifare la facciata'].join('|'), 'pagine vecchie (senza fase): tutto in una volta, il primo blocco anche in cima');
console.log(rosse ? '\nBANCO ROSSO: ' + rosse : '\nBANCO OK');
process.exit(rosse ? 1 : 0);
