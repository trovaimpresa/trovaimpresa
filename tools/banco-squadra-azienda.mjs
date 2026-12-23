// 23 dic 2026 — LA SQUADRA E' DI TUTTA L'AZIENDA: Emilia deve vedere tutte le persone
// (anche nate in un altro reparto o senza reparto), le loro scadenze, e i mezzi senza
// reparto. Database finto coi filtri veri, niente Anthropic.
//   node tools/banco-squadra-azienda.mjs
import { register } from 'node:module';
register('./banco-emilia-gestionale/aggancio.mjs', import.meta.url);
process.env.SUPABASE_URL = 'https://finto.supabase.co'; process.env.SUPABASE_SERVICE_KEY = 'finto';
const { agenda, esegui, costruisciLettura } = await import('../netlify/functions/chat-gestionale.mjs');
const { createClient } = await import('./banco-emilia-gestionale/finto-supabase.mjs');
const { M1, M2, U } = await import('./banco-emilia-gestionale/dati.mjs');
const T = globalThis.__TABELLE, OGGI = '2026-12-23', ALTRO = '99999999-0000-4000-8000-000000000009';
const p = (id, mest, nome, x, u) => ({ id, user_id: u || U, mestiere_id: mest, nome, mansione: 'operaio', eliminato_il: null, ...x });
T.gest_operatori.push(p('t1', M2, 'David', { visita_medica_scadenza: '2025-06-01' }), p('t2', null, 'SenzaReparto', { formazione_scadenza: '2027-01-10' }),
  p('t3', M2, 'Lontano', { documento_scadenza: '2028-01-01' }), p('t4', M2, 'Buttato', { visita_medica_scadenza: '2025-01-01', eliminato_il: '2026-01-01' }),
  p('t5', M1, 'DiUnAltro', { visita_medica_scadenza: '2025-01-01' }, ALTRO));
T.gest_mezzi.push({ id: 'm1', user_id: U, mestiere_id: null, nome: 'FurgoneSenzaReparto', eliminato_il: null }, { id: 'm2', user_id: U, mestiere_id: M2, nome: 'DellAltroReparto', eliminato_il: null },
  { id: 'm3', user_id: ALTRO, mestiere_id: null, nome: 'MezzoDiUnAltro', eliminato_il: null });
const sb = createClient('https://finto.supabase.co', 'x', { global: { headers: { Authorization: 'Bearer finto' } } });
let ok = 0, ko = 0; const prova = (t, c, v) => { c ? ok++ : ko++; console.log((c ? '  ✔ ' : '  ✘ ') + t + (c ? '' : ' — visto: ' + JSON.stringify(v))); };
const nomi = async (cosa, o) => ((await esegui(sb, costruisciLettura(cosa, U, M1, o || {}))).righe || []).map(x => x.nome);
let n = await nomi('operatori');
prova('dal reparto 1 si vedono David (reparto 2) e chi e senza reparto', n.includes('David') && n.includes('SenzaReparto'), n);
prova('mai chi e nel Cestino ne la squadra di un\'altra impresa', !n.includes('Buttato') && !n.includes('DiUnAltro'), n);
n = await nomi('mezzi');
prova('il mezzo senza reparto si vede, quello di un altro reparto o di un\'altra impresa no', n.includes('FurgoneSenzaReparto') && !n.includes('DellAltroReparto') && !n.includes('MezzoDiUnAltro'), n);
n = await nomi('mezzi', { parola: 'furgone' });
prova('la ricerca per nome non scavalca il reparto', n.join() === 'FurgoneSenzaReparto', n);
const a = await agenda(sb, U, M1, OGGI, {}), s = a.scadenze_persone;
prova('agenda: David scaduta, SenzaReparto in scadenza, nessun altro', Array.isArray(s) && s.length === 2 && s[0].persona === 'David' && s[0].stato === 'scaduta' && s[1].persona === 'SenzaReparto' && s[1].stato === 'in scadenza', s);
prova('i giorni li conta il server', s && s[0] && s[0].giorni_da_oggi === -570, s && s[0]);
console.log(ko ? '\n✘ ' + ko + ' ROSSE (' + ok + ' verdi)' : '\n✔ BANCO OK: ' + ok + ' verdi'); process.exit(ko ? 1 : 0);
