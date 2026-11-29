// Banco della Chat con AI allo STUDIO TECNICO (24 nov 2026, collaudo voce «Chat con AI»).
// Si lancia: node tools/banco-chat-studio.mjs   — non chiama né Anthropic né Supabase.
import * as C from '../netlify/functions/chat-gestionale.mjs';
let ko = 0, ok = 0;
const prova = (nome, vero) => { if (vero) { ok++; } else { ko++; console.log('✗', nome); } };
const st = C.istruzioniFisse('professionista'), im = C.istruzioniFisse('impresa');
prova('nessun pezzo del manuale dello studio perso', C.STUDIO_PEZZI_PERSI.length === 0);
for (const w of ['Lavori e interventi', 'crea lavoro', "Conferma d'ordine", 'Oggi, Lavori', 'Wahid', "app dell'operaio", 'Squadra e agenda', 'Mezzi e attrezzature', 'cliente, lavoro, preventivo'])
  prova('allo studio non c\'è «' + w + '»', st.indexOf(w) < 0);
for (const w of ['«Pratiche»', '«+ Nuova pratica»', '«Accettato → crea pratica»', '«🧾 Crea fattura»', '«Lettera d\'incarico»', 'Collaboratori', '«+ Nuovo strumento»', 'Assistente, Pratiche'])
  prova('allo studio c\'è ' + w, st.indexOf(w) >= 0);
prova('all\'impresa il manuale resta quello di prima', im.indexOf('«Accettato, crea lavoro»') >= 0 && im.indexOf('Wahid') >= 0 && im.indexOf('MANUALE DELLO STUDIO') < 0);
prova('impresa e artigiano hanno lo stesso testo fisso (memoria condivisa)', C.istruzioniFisse('artigiano') === im && C.istruzioniFisse() === im);
prova('regola «cosa deve fare una persona» per tutti', im.indexOf('COSA DEVE FARE UNA PERSONA') >= 0 && st.indexOf('COSA DEVE FARE UNA PERSONA') >= 0);
const pr = C.PAROLE_RUOLO.professionista;
prova('studio: ritenuta già tolta, mai imponibile il numero più basso', /GIÀ TOLTA la ritenuta/.test(pr) && /Mai chiamare «imponibile» il numero più basso/.test(pr));
prova('studio: ritenuta detta «X € da incassare (Y € il documento, ritenuta già tolta)»', pr.indexOf('«X € da incassare (Y € il documento, ritenuta già tolta)»') >= 0 && pr.indexOf('PIÙ BASSO') < 0 && pr.indexOf('documento Y €, ritenuta') < 0);
prova('studio: stato della pratica come sta scritto', /senza dedurlo/.test(pr));
// letture
const U = '11111111-1111-4111-8111-111111111111', M = '22222222-2222-4222-8222-222222222222', G = '33333333-3333-4333-8333-333333333333';
const q1 = C.costruisciLettura('lavori', U, M, { persona: G, escludiStato: 'fatto' });
prova('lavori: legge operatore_id', /operatore_id/.test(q1.campi));
prova('lavori: filtro persona con id vero', q1.persona === G);
prova('lavori: filtro persona sbagliato buttato', !C.costruisciLettura('lavori', U, M, { persona: "x' or 1=1" }).persona);
prova('ore: filtro persona', C.costruisciLettura('ore', U, M, { persona: G }).persona === G);
prova('clienti: il filtro persona non vale', !C.costruisciLettura('clienti', U, M, { persona: G }).persona);
prova('i due filtri di sicurezza restano', q1.filtri.user_id === U && q1.filtri.mestiere_id === M);
const pt = C.costruisciLettura('preventivi_totali', U, M, {});
prova('parcella: cassa e ritenuta leggibili', /cassa/.test(pt.campi) && /ritenuta/.test(pt.campi) && /compenso/.test(pt.campi));
const schema = JSON.stringify(C.STRUMENTI.find(s => s.name === 'elenco_cose').input_schema);
prova('elenco_cose ha il filtro persona', /"persona"/.test(schema));
// 24 nov 2026 — richieste di incarico dello studio
const qi = C.costruisciLettura('incarichi_sito', U, M, { impresaId: 36, vuoto: 'visto_il' });
prova('incarichi: filtro sulla scheda giusta (professionista_id)', qi.filtri && qi.filtri.professionista_id === '36' && !qi.filtri.impresa_id && !qi.filtri.user_id);
prova('incarichi: senza scheda non legge', !!C.costruisciLettura('incarichi_sito', U, M, {}).errore);
prova('incarichi: niente email e telefono', !/email|telefono/.test(qi.campi));
prova('incarichi: «non ancora aperte»', qi.vuoto === 'visto_il');
prova('richieste dei preventivi: filtro impresa_id come prima', C.costruisciLettura('richieste_sito', U, M, { impresaId: 36 }).filtri.impresa_id === '36');
prova('studio: la chat guarda anche gli incarichi', /incarichi_sito/.test(pr));
// 29 nov 2026 — il capitolato di un preventivo (sola lettura)
import { readFileSync } from 'node:fs';
const tc = C.STRUMENTI.find(s => s.name === 'capitolato_del_preventivo');
prova('capitolato: l\'attrezzo esiste e vuole solo l\'id', !!tc && tc.input_schema.required.join() === 'id');
prova('capitolato: l\'attrezzo è l\'ultimo? no — l\'ultimo resta quello in memoria (cache)', C.STRUMENTI.length > 1);
const IMG = 'data:image/png;base64,' + 'A'.repeat(50000);
const cap = { capitolati: [
  { id: 'a1', nome: 'Bagno', voci: [{ titolo: 'Piastrelle', cosa: 'posa', materiali: 'gres', compreso: 'colla', escluso: 'smaltimento' }, { titolo: '', cosa: '', materiali: '', compreso: '', escluso: '' }],
    dove: 'Via Roma 12', pagamenti: '30% all\'inizio', allegati: [{ path: 'x/1.jpg', nome: 'foto' }],
    firme: { impresa: { img: IMG, hash: '123', data: '2026-11-20T10:00:00Z' }, cliente: {} } },
  { id: 'a2', nome: 'Cucina', voci: [], dove: '', firme: {} } ] };
const r1 = C.riassumiCapitolato(cap), j1 = JSON.stringify(r1);
prova('capitolato: la voce vuota non conta, quella vera sì', r1.capitolati[0].numero_voci === 1 && (r1.capitolati[0].voci[0] || {}).escluso === 'smaltimento');
prova('capitolato: un capitolato tutto vuoto non esce', r1.capitolati.length === 1 && r1.capitolati[0].nome === 'Bagno');
prova('capitolato: l\'immagine della firma NON esce mai', j1.indexOf('base64') < 0 && j1.indexOf('AAAA') < 0 && j1.length < 2000);
prova('capitolato: firma impresa presente con data, cliente no', r1.capitolati[0].firma_impresa.presente === true && r1.capitolati[0].firma_impresa.data === '2026-11-20' && r1.capitolati[0].firma_cliente.presente === false);
prova('capitolato: allegati contati, non letti', r1.capitolati[0].allegati === 1 && j1.indexOf('x/1.jpg') < 0);
prova('capitolato: firma senza impronta non vale come presente', C.riassumiCapitolato({ capitolati: [{ nome: 'X', note: 'n', firme: { cliente: { img: 'x' } } }] }).capitolati[0].firma_cliente.presente === false);
const vecchio = C.riassumiCapitolato({ voci: [{ titolo: 'Tinta', cosa: 'due mani' }], dove: 'Roma' });
prova('capitolato: il formato vecchio si legge', vecchio.capitolati.length === 1 && vecchio.capitolati[0].voci[0].titolo === 'Tinta');
for (const vuoto of [null, undefined, {}, { capitolati: [] }, { capitolati: [{}] }, 'testo', 5])
  prova('capitolato: «' + JSON.stringify(vuoto) + '» = nessun capitolato, senza errori', (() => { try { const x = C.riassumiCapitolato(vuoto); return x.capitolati.length === 0 && /non ha ancora/.test(x.messaggio); } catch (e) { return false; } })());
const lungo = { capitolati: [{ nome: 'Tutto', voci: Array.from({ length: 60 }, (_, i) => ({ titolo: 'V' + i, cosa: 'c'.repeat(900), materiali: 'm'.repeat(900), compreso: 'k'.repeat(900), escluso: 'e'.repeat(900) })), firme: {} }] };
const rl = C.riassumiCapitolato(lungo);
prova('capitolato: un capitolato enorme resta sotto i 12.000 caratteri (se no il JSON si taglia)', JSON.stringify(rl).length <= 12000);
prova('capitolato: dice quante voci c\'erano davvero e che ha tagliato', rl.capitolati[0].numero_voci === 60 && rl.troncato === true && rl.capitolati[0].voci.length < 60);
prova('capitolato: il testo di una casella si taglia', rl.capitolati[0].voci[0].cosa.length <= 400);
prova('capitolato: la chat sa cos\'è [apri:capit:…]', /capit \(capitolato di un preventivo/.test(im) && /\[apri:capit:ID\]/.test(im));
prova('capitolato: non giudica la legge, fa vedere a chi di dovere', /senza giudicare se è giusto per legge/.test(im));
const chatJs = readFileSync(new URL('../js/gest-chat.js', import.meta.url), 'utf8');
const ricJs = readFileSync(new URL('../js/gest-ricerca.js', import.meta.url), 'utf8');
prova('capitolato: il segnalino diventa pulsante nella pagina', /\(lav\|prev\|capit\|fatt\|cli\|comp\|scad\)/.test(chatJs) && /capit:'Apri il capitolato'/.test(chatJs));
prova('capitolato: apriCosa lo sa aprire col pulsante «prev-capitolato» di sempre', /tipo==="capit"/.test(ricJs) && /data-action","prev-capitolato"/.test(ricJs));
prova('capitolato: la chat non scrive nel database (nessun insert/update/upsert nel nuovo pezzo)', !/\.(insert|update|upsert|delete)\(/.test(C.riassumiCapitolato.toString()));
console.log((ko ? '✗ ' : '✓ ') + ok + ' verdi, ' + ko + ' rosse');
process.exit(ko ? 1 : 0);
