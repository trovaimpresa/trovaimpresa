// Banco: Emilia fa il preventivo di una RICHIESTA DAL SITO (19 dic 2026).
// Si lancia: node tools/banco-preventivo-richiesta.mjs     (niente Anthropic, niente Supabase)
// Sabotaggio: SABOTA=filtro node tools/banco-preventivo-richiesta.mjs  → deve dire ROSSO
import * as C from '../netlify/functions/chat-gestionale.mjs';
let ko = 0, ok = 0;
const prova = (nome, vero) => { if (vero) ok++; else { ko++; console.log('✗', nome); } };
const U = '11111111-1111-4111-8111-111111111111', M = '22222222-2222-4222-8222-222222222222';
const INC = '44444444-4444-4444-8444-444444444444';

// finto Supabase che APPLICA i filtri (eq, is): se no prova righe che non ci sono
const TAB = {
  preventivi_safe: [
    { id: 501, impresa_id: 36, nome: 'Rossi', descrizione: 'bagno', mq: 6 },
    { id: 502, impresa_id: 99, nome: 'Bianchi', descrizione: 'tetto' }   // di un'altra impresa
  ],
  incarichi_richieste: [
    { id: INC, professionista_id: 36, nome: 'Verdi', prestazione: 'APE' }
  ]
};
function finto() {
  return { from(t) {
    let righe = (TAB[t] || []).slice();
    const q = {
      select() { return q; },
      eq(k, v) { righe = righe.filter(r => String(r[k]) === String(v)); return q; },
      is(k, v) { righe = righe.filter(r => (r[k] ?? null) === v); return q; },
      order() { return q; }, limit() { return q; }, range() { return q; },
      then(ok) { return Promise.resolve({ data: righe, error: null }).then(ok); }
    };
    return q;
  } };
}
const sabota = process.env.SABOTA === 'filtro';
function leggi(id, imp) {
  const q = C.letturaRichiesta(id, U, M, imp);
  if (sabota && q.filtri) { delete q.filtri.impresa_id; delete q.filtri.professionista_id; }
  return q;
}

const q1 = leggi('501', 36);
prova('numero → richiesta di preventivo (preventivi_safe)', q1.tabella === 'preventivi_safe');
prova('filtro sulla SUA scheda e sull\'id', q1.filtri && q1.filtri.impresa_id === '36' && q1.filtri.id === '501');
prova('niente email e telefono', !/email|telefono/.test(q1.campi || ''));
prova('legge mq, piano e note del cliente', /mq/.test(q1.campi) && /piano/.test(q1.campi) && /note_aggiuntive/.test(q1.campi));
const qi = leggi(INC, 36);
prova('uuid → richiesta di incarico (studio)', qi.tabella === 'incarichi_richieste' && qi.filtri.professionista_id === '36');
prova('id strano → errore', !!C.letturaRichiesta("501 or 1=1", U, M, 36).errore && !!C.letturaRichiesta('', U, M, 36).errore);
prova('senza scheda → errore', !!C.letturaRichiesta('501', U, M, null).errore);

const r1 = await C.esegui(finto(), leggi('501', 36));
prova('la sua richiesta si trova', r1.righe && r1.righe.length === 1 && r1.righe[0].nome === 'Rossi');
const r2 = await C.esegui(finto(), leggi('502', 36));
prova('la richiesta di UN\'ALTRA impresa NON si trova', r2.righe && r2.righe.length === 0);
const r3 = await C.esegui(finto(), leggi(INC, 99));
prova('l\'incarico di un altro studio NON si trova', r3.righe && r3.righe.length === 0);

// il modulo: richiesta_id NON passa da costruisciModulo (lo mette il server dopo il controllo)
const m = C.costruisciModulo('preventivo', { titolo: 'Bagno', richiesta_id: '502', voci: [{ descrizione: 'posa', quantita: 6, prezzo_unitario: 40, fonte: 'tuo' }] }, {});
prova('richiesta_id non entra senza controllo', !('richiesta_id' in m.campi) && m.campi.voci.length === 1);
const sch = C.STRUMENTI.find(s => s.name === 'compila_preventivo');
prova('l\'attrezzo ha richiesta_id (facoltativo)', !!sch.input_schema.properties.richiesta_id && sch.input_schema.required.join() === 'titolo');
const ist = C.istruzioniFisse('impresa');
prova('istruzioni: preventivo per una richiesta dal sito', ist.indexOf('PREVENTIVO PER UNA RICHIESTA DAL SITO') >= 0 && ist.indexOf('richiesta_id') >= 0);
prova('istruzioni: anche lo studio le ha', C.istruzioniFisse('professionista').indexOf('PREVENTIVO PER UNA RICHIESTA DAL SITO') >= 0);

console.log(ko ? '✗ ROSSO: ' + ok + ' verdi, ' + ko + ' rosse' : '✔ BANCO OK: ' + ok + ' verdi');
process.exit(ko ? 1 : 0);
