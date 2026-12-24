// 23 dic 2026 — tre difetti di Emilia trovati dal vivo: il conto del preventivo fatto a mente,
// il prezzo detto da lui segnato «del gestionale», la risposta buttata prima di un attrezzo.
//   node tools/banco-emilia-preventivo-conti.mjs      (niente Anthropic, niente database)
import { register } from 'node:module';
register('./banco-emilia-gestionale/aggancio.mjs', import.meta.url);
const { contoPreventivo, segnaDetti, notaButtato, unGiro } = await import('../netlify/functions/chat-gestionale.mjs');
let ok = 0, ko = 0; const prova = (t, c, v) => { c ? ok++ : ko++; console.log((c ? '  ✔ ' : '  ✘ ') + t + (c ? '' : ' — visto: ' + JSON.stringify(v))); };
const v = [{ descrizione: 'Massetto', quantita: 12.5, prezzo_unitario: 27.35, fonte: 'gestionale' }, { descrizione: 'Punti acqua', quantita: 3, prezzo_unitario: 85, fonte: 'gestionale' }, { descrizione: 'Battiscopa', quantita: 10, prezzo_unitario: 85, fonte: 'gestionale' }, { descrizione: 'Smaltimento' }];
let c = contoPreventivo(v.slice(0, 2));
prova('12,5 × 27,35 = 341,88 e la somma 596,88', c.righe[0].totale_riga === 341.88 && c.somma_delle_voci === 596.88, c);
c = contoPreventivo([{ descrizione: 'x', prezzo_unitario: 1.005 }, v[3]]);
prova('mezzo centesimo in su, senza quantita vale 1, la voce senza prezzo si dice', c.somma_delle_voci === 1.01 && c.voci_senza_prezzo === 1, c);
prova('forfettario: niente IVA da scegliere; ordinario o non scritto: «IVA esclusa»', /FORFETTARIO/.test(contoPreventivo(v, 'RF19').nota) && !/IVA e sconto esclusi/.test(contoPreventivo(v, 'RF19').nota) && /IVA e sconto esclusi/.test(contoPreventivo(v, 'RF01').nota) && /IVA e sconto esclusi/.test(contoPreventivo(v, '').nota));
segnaDetti(v, 'Fammi un preventivo: 12,5 m² di massetto a 27,35 euro e 3 punti acqua a 85 euro');
prova('massetto e punti acqua: «detto»', v[0].fonte === 'detto' && v[1].fonte === 'detto', v);
prova('un battiscopa mai nominato con lo stesso prezzo resta del gestionale', v[2].fonte === 'gestionale', v[2]);
const m = [{ descrizione: 'Rifacimento tetto', quantita: 1, prezzo_unitario: 1500 }]; segnaDetti(m, 'il tetto a 1.500 euro');
prova('«1.500» sono millecinquecento', m[0].fonte === 'detto', m);
const finto = (ev) => { globalThis.fetch = async () => new Response(ev.map(e => 'data: ' + JSON.stringify(e) + '\n').join('\n')); };
const giro = (t) => [{ type: 'content_block_start', index: 0, content_block: { type: 'text' } }, { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: t } }, { type: 'content_block_start', index: 1, content_block: { type: 'tool_use', id: 't', name: 'compila_promemoria' } }, { type: 'content_block_delta', index: 1, delta: { type: 'input_json_delta', partial_json: '{}' } }, { type: 'content_block_stop', index: 1 }];
finto(giro('Hai 1 cliente e 1 preventivo in attesa che vale 596,88 € in tutto.')); let g = await unGiro({ messages: [] }, () => {});
prova('la risposta buttata torna indietro e fa partire la nota', g.testo === '' && /596,88/.test(g.buttato) && notaButtato(g.buttato), g);
finto(giro('Cerco il preventivo.')); g = await unGiro({ messages: [] }, () => {});
prova('il racconto corto resta buttato, niente nota', notaButtato(g.buttato) === null, g);
console.log(ko ? '\n✘ ' + ko + ' ROSSE' : '\n✔ BANCO OK: ' + ok + ' verdi'); process.exit(ko ? 1 : 0);
