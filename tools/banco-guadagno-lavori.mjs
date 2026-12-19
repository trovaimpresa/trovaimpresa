// =====================================================================
// BANCO «guadagno dei lavori» (19 dic 2026)
//
// Mette a confronto i DUE posti dove sta il conto del guadagno di un lavoro:
//   1) il browser  — js/gest-ore-spese.js (margineLavoro, caricaManodopera,
//                    cartePerLavoro, rimborsiInFattura): le funzioni VERE,
//                    tirate fuori dal file e fatte girare su un finto
//                    Supabase che APPLICA i filtri (e il Cestino come sb.from)
//   2) il database — public.chat_guadagno_lavori (sql/2026-12-19-chat-guadagno-lavori.sql),
//                    quella che usa Emilia
//
// Come si usa:
//   node tools/banco-guadagno-lavori.mjs            → prova il browser contro i
//        numeri fatti a mano e scrive /tmp/banco-guadagno.sql
//   poi si fa girare /tmp/banco-guadagno.sql su Supabase (MCP execute_sql):
//        mette i dati finti, chiama la funzione, confronta, e FINISCE SEMPRE
//        CON UN ERRORE che dice «BANCO OK» oppure le differenze → il database
//        annulla tutto, non resta niente.
//   SABOTA=browser  → il browser dimentica il Cestino delle spese: deve dire ROSSO
//   SABOTA=sql      → nel .sql la funzione dimentica il Cestino delle spese: ROSSO
//   SABOTA=dati     → la spesa nel Cestino torna viva solo nel database: ROSSO
//
// Utente finto: prova.collaboratore.studio (nessuna squadra, nessun lavoro).
// =====================================================================
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const QUI = path.dirname(fileURLToPath(import.meta.url));
const RADICE = path.resolve(QUI, '..');
const SABOTA = process.env.SABOTA || '';

// ---------- 1. le funzioni vere del browser ----------
const sorgente = fs.readFileSync(path.join(RADICE, 'js/gest-ore-spese.js'), 'utf8');
function prendi(nome) {
  const re = new RegExp('(async\\s+)?function\\s+' + nome + '\\s*\\(');
  const m = re.exec(sorgente);
  if (!m) throw new Error('non trovo la funzione ' + nome + ' in js/gest-ore-spese.js');
  let i = sorgente.indexOf('{', m.index), liv = 0, j = i;
  for (; j < sorgente.length; j++) {
    const c = sorgente[j];
    if (c === '{') liv++;
    else if (c === '}') { liv--; if (liv === 0) break; }
  }
  return sorgente.slice(m.index, j + 1);
}
const NOMI = ['costiOrari', 'costoManodopera', 'margineLavoro', 'cartePerLavoro', 'rimborsiInFattura', 'caricaManodopera'];
const codice = NOMI.map(prendi).join('\n\n');

// ---------- 2. i dati finti ----------
const U = '9a1b7c3d-0002-4aaa-8bbb-0ddddddddd02';
const id = n => 'bbbb0000-0000-4000-8000-' + String(n).padStart(12, '0');
const M = id(1), M2 = id(2);
const CESTINO = '2026-12-01T10:00:00+00:00';
const opA = id(11), opB = id(12), opC = id(13), opD = id(14);
const cli = id(21), forn = id(22), carta = id(23);
const L = n => id(100 + n);
const D = {
  gest_mestieri: [{ id: M, user_id: U, nome: 'Banco guadagno' }, { id: M2, user_id: U, nome: 'Banco altro' }],
  gest_clienti: [{ id: cli, user_id: U, mestiere_id: M, nome: 'Mario Rossi' }],
  gest_fornitori: [{ id: forn, user_id: U, mestiere_id: M, nome: 'Fornitore banco' }],
  gest_carte: [{ id: carta, user_id: U, mestiere_id: M, nome: 'Carta banco' }],
  gest_operatori: [
    { id: opA, user_id: U, nome: 'A', costo_orario: 25, eliminato_il: null },
    { id: opB, user_id: U, nome: 'B', costo_orario: 30, eliminato_il: CESTINO },   // nel Cestino: la sua tariffa conta lo stesso
    { id: opC, user_id: U, nome: 'C', costo_orario: 0, eliminato_il: null },        // senza costo → media
    { id: opD, user_id: U, nome: 'D', costo_orario: 20, eliminato_il: null }
  ],
  gest_lavori: [
    { id: L(1), user_id: U, mestiere_id: M, descrizione: 'Bagno completo', importo: 5000, ore: 0, cliente_id: null, eliminato_il: null },
    { id: L(2), user_id: U, mestiere_id: M, descrizione: 'Tinteggiatura', importo: 1000, ore: 10, cliente_id: null, eliminato_il: null },
    { id: L(3), user_id: U, mestiere_id: M, descrizione: 'Sopralluogo', importo: 0, ore: 0, cliente_id: null, eliminato_il: null },
    { id: L(4), user_id: U, mestiere_id: M, descrizione: 'Piccola riparazione', importo: 800, ore: 0, cliente_id: null, eliminato_il: null },
    { id: L(5), user_id: U, mestiere_id: M, descrizione: 'Vuoto', importo: 0, ore: 0, cliente_id: null, eliminato_il: null },
    { id: L(6), user_id: U, mestiere_id: M, descrizione: 'Nel cestino', importo: 9000, ore: 0, cliente_id: null, eliminato_il: CESTINO },
    { id: L(7), user_id: U, mestiere_id: M2, descrizione: 'Altro reparto', importo: 7000, ore: 0, cliente_id: null, eliminato_il: null },
    { id: L(8), user_id: U, mestiere_id: M, descrizione: 'Rifacimento tetto', importo: 2000, ore: 0, cliente_id: cli, eliminato_il: null }
  ],
  gest_ore: [
    { id: id(201), user_id: U, mestiere_id: M, lavoro_id: L(1), operatore_id: opA, ore: 10, eliminato_il: null },
    { id: id(202), user_id: U, mestiere_id: M, lavoro_id: L(1), operatore_id: opB, ore: 8, eliminato_il: null },
    { id: id(203), user_id: U, mestiere_id: M, lavoro_id: L(1), operatore_id: opC, ore: 4, eliminato_il: null },
    { id: id(204), user_id: U, mestiere_id: M, lavoro_id: L(1), operatore_id: null, ore: 2, eliminato_il: null },
    { id: id(205), user_id: U, mestiere_id: M, lavoro_id: L(1), operatore_id: opA, ore: 100, eliminato_il: CESTINO },
    { id: id(206), user_id: U, mestiere_id: M, lavoro_id: L(8), operatore_id: opD, ore: 50, eliminato_il: null }
  ],
  gest_spese: [
    { id: id(301), user_id: U, lavoro_id: L(1), descrizione: 'materiale', importo: 300, eliminato_il: null },
    { id: id(302), user_id: U, lavoro_id: L(1), descrizione: 'buttata', importo: 999, eliminato_il: CESTINO },
    { id: id(303), user_id: U, lavoro_id: L(3), descrizione: 'benzina', importo: 120, eliminato_il: null }
  ],
  gest_fatture_fornitori: [
    { id: id(401), user_id: U, mestiere_id: M, fornitore_id: forn, lavoro_id: L(1), importo: 1000, eliminato_il: null },
    { id: id(402), user_id: U, mestiere_id: M, fornitore_id: forn, lavoro_id: L(1), importo: 500, eliminato_il: CESTINO },
    { id: id(403), user_id: U, mestiere_id: M, fornitore_id: forn, lavoro_id: L(8), importo: 1500, eliminato_il: null }
  ],
  gest_carte_movimenti: [
    { id: id(501), user_id: U, carta_id: carta, tipo: 'spesa', importo: 50, lavoro_id: L(1), fattura_forn_id: null },
    { id: id(502), user_id: U, carta_id: carta, tipo: 'spesa', importo: 400, lavoro_id: L(1), fattura_forn_id: id(401) },   // paga una fattura: non conta due volte
    { id: id(503), user_id: U, carta_id: carta, tipo: 'ricarica', importo: 77, lavoro_id: L(1), fattura_forn_id: null }
  ],
  gest_fatture: [
    { id: id(601), user_id: U, mestiere_id: M, spese_iva: 200, stato: 'emessa', tipo: 'fattura', eliminato_il: null },     // diviso fra L1 e L2
    { id: id(602), user_id: U, mestiere_id: M, spese_iva: 80, stato: 'annullata', tipo: 'fattura', eliminato_il: null },
    { id: id(603), user_id: U, mestiere_id: M, spese_iva: 60, stato: 'emessa', tipo: 'nota_credito', eliminato_il: null },
    { id: id(604), user_id: U, mestiere_id: M, spese_iva: 70, stato: 'emessa', tipo: 'fattura', eliminato_il: CESTINO }
  ],
  gest_fattura_lavori: [
    { id: id(701), user_id: U, fattura_id: id(601), lavoro_id: L(1) },
    { id: id(702), user_id: U, fattura_id: id(601), lavoro_id: L(2) },
    { id: id(703), user_id: U, fattura_id: id(602), lavoro_id: L(1) },
    { id: id(704), user_id: U, fattura_id: id(603), lavoro_id: L(1) },
    { id: id(705), user_id: U, fattura_id: id(604), lavoro_id: L(1) }
  ]
};
// i conti fatti a mano (media squadra di oggi con costo > 0: (25+20)/2 = 22,5)
const A_MANO = {
  [L(1)]: 5000 + 100 - (300 + 50) - 1000 - (10 * 25 + 8 * 30 + 4 * 22.5 + 2 * 22.5),   // 3125
  [L(2)]: 1000 + 100 - 10 * 22.5,                                                        // 875
  [L(3)]: -120,
  [L(4)]: 800,
  [L(8)]: 2000 - 1500 - 50 * 20                                                          // -500
};

// ---------- 3. il finto Supabase (applica i filtri; sb.from = Cestino, sb.raw = tutto) ----------
const TAB_CESTINO = ['gest_lavori', 'gest_fatture', 'gest_operatori', 'gest_fatture_fornitori', 'gest_spese', 'gest_ore'];
function costruttore(tab, conCestino) {
  const filtri = [];
  if (conCestino && TAB_CESTINO.includes(tab) && !(SABOTA === 'browser' && tab === 'gest_spese')) filtri.push(r => r.eliminato_il == null);
  const b = {
    select() { return b; }, order() { return b; }, limit() { return b; },
    eq(k, v) { filtri.push(r => String(r[k]) === String(v)); return b; },
    in(k, a) { const s = (a || []).map(String); filtri.push(r => s.includes(String(r[k]))); return b; },
    is(k, v) { filtri.push(r => (v === null ? r[k] == null : r[k] === v)); return b; },
    then(ok, ko) { return Promise.resolve({ data: (D[tab] || []).filter(r => filtri.every(f => f(r))).map(r => ({ ...r })), error: null }).then(ok, ko); }
  };
  return b;
}
const sb = { from: t => costruttore(t, true), raw: t => costruttore(t, false) };
const ctx = vm.createContext({ sb, sbUid: U, console, Promise, Object, Array, String, Math, Set });
vm.runInContext(codice + '\n;this.__f={margineLavoro,caricaManodopera,cartePerLavoro,cartePerLavoroTot:typeof cartePerLavoroTot==="function"?cartePerLavoroTot:null,rimborsiInFattura};', ctx);
const F = ctx.__f;

// lo stesso giro della scheda del lavoro (renderSpeseBlock)
async function guadagnoDalBrowser(l) {
  const sp = (await sb.from('gest_spese').select('importo').eq('user_id', U).eq('lavoro_id', l.id));
  const cm = (await F.cartePerLavoro([l.id]))[String(l.id)] || [];
  const tot = sp.data.reduce((s, x) => s + (+x.importo || 0), 0) + cm.reduce((s, x) => s + (+x.importo || 0), 0);
  const ff = await sb.from('gest_fatture_fornitori').select('importo').eq('user_id', U).eq('lavoro_id', l.id);
  const totFF = ff.data.reduce((a, x) => a + (+x.importo || 0), 0);
  const m = await F.caricaManodopera(l.mestiere_id, [{ id: l.id, ore: l.ore || 0 }]);
  const md = m.per[String(l.id)] || 0;
  const rim = (await F.rimborsiInFattura([l.id]))[String(l.id)] || 0;
  return { guadagno: F.margineLavoro(l.importo, tot, totFF, md, rim), spese: tot, fatture_fornitori: totFF, manodopera: md, rimborso_in_fattura: rim };
}

const r2 = n => Math.round(n * 100) / 100;
let rossi = 0;
const atteso = {};
for (const l of D.gest_lavori.filter(x => x.mestiere_id === M && !x.eliminato_il)) {
  const g = await guadagnoDalBrowser(l);
  const conta = l.importo > 0 || g.spese || g.fatture_fornitori || g.manodopera;
  if (!conta) { if (A_MANO[l.id] != null) { rossi++; console.log('ROSSO browser: ' + l.descrizione + ' non contato'); } continue; }
  atteso[l.id] = Object.fromEntries(Object.entries(g).map(([k, v]) => [k, r2(v)]));
  const mano = A_MANO[l.id];
  if (mano == null || r2(mano) !== r2(g.guadagno)) { rossi++; console.log('ROSSO browser: ' + l.descrizione + ' guadagno ' + g.guadagno + ' a mano ' + mano); }
  else console.log('verde browser: ' + l.descrizione + ' = ' + r2(g.guadagno) + ' €');
}
if (Object.keys(atteso).length !== Object.keys(A_MANO).length) { rossi++; console.log('ROSSO: lavori contati ' + Object.keys(atteso).length + ' invece di ' + Object.keys(A_MANO).length); }

// ---------- 4. il file .sql per il database ----------
const q = v => v == null ? 'null' : (typeof v === 'number' ? String(v) : "'" + String(v).replace(/'/g, "''") + "'");
const ins = (tab, righe) => righe.map(r => 'insert into public.' + tab + ' (' + Object.keys(r).join(',') + ') values (' + Object.values(r).map(q).join(',') + ');').join('\n');
let funzione = fs.readFileSync(path.join(RADICE, 'sql/2026-12-19-chat-guadagno-lavori.sql'), 'utf8')
  .replace(/^revoke.*$/gm, '').replace(/^grant.*$/gm, '');
if (SABOTA === 'sql') {
  const prima = funzione;
  funzione = funzione.replace('where s.user_id = v_chi and s.eliminato_il is null', 'where s.user_id = v_chi');
  if (prima === funzione) { console.log('ROSSO: il sabotaggio sql non ha trovato la riga'); rossi++; }
}
const ordine = ['gest_mestieri', 'gest_clienti', 'gest_fornitori', 'gest_carte', 'gest_operatori', 'gest_lavori', 'gest_ore', 'gest_spese', 'gest_fatture_fornitori', 'gest_carte_movimenti', 'gest_fatture', 'gest_fattura_lavori'];
const sql = `-- generato da tools/banco-guadagno-lavori.mjs${SABOTA ? ' (SABOTA=' + SABOTA + ')' : ''}: finisce SEMPRE con un errore, cosi' il database annulla tutto
${SABOTA === 'sql' ? funzione : ''}
do $banco$
declare r json; r2 json; x json; att json := ${q(JSON.stringify(atteso))}::json; dif text := ''; k text; campo text; n int;
begin
${ordine.map(t => ins(t, D[t])).join('\n')}
${SABOTA === 'dati' ? "  update public.gest_spese set eliminato_il = null where id = " + q(id(302)) + ";   -- SABOTAGGIO: la spesa buttata torna viva solo nel database\n" : ''}  -- i dati si mettono da amministratore (il cancello del piano guarda chi scrive); poi si diventa l'iscritto
  perform set_config('request.jwt.claims', json_build_object('sub', ${q(U)}, 'role', 'authenticated')::text, true);
  r := public.chat_guadagno_lavori(${q(M)}, null, 30);
  if r->>'errore' is not null then raise exception 'BANCO ROSSO: %', r->>'errore'; end if;
  n := 0;
  for x in select * from json_array_elements(r->'lavori') loop
    n := n + 1;
    k := x->>'id';
    if att->k is null then dif := dif || ' | lavoro in piu'': ' || (x->>'descrizione'); continue; end if;
    foreach campo in array array['guadagno','spese','fatture_fornitori','manodopera','rimborso_in_fattura'] loop
      if round((x->>campo)::numeric, 2) <> round((att->k->>campo)::numeric, 2) then
        dif := dif || ' | ' || (x->>'descrizione') || ' ' || campo || ': db ' || (x->>campo) || ' browser ' || (att->k->>campo);
      end if;
    end loop;
  end loop;
  if n <> (select count(*) from json_object_keys(att)) then dif := dif || ' | lavori: db ' || n || ' browser ' || (select count(*) from json_object_keys(att)); end if;
  if (r->'lavori'->0->>'id') <> ${q(L(8))} then dif := dif || ' | il primo non e'' quello che va peggio'; end if;
  -- la parola: «rossi» (il cliente) → solo il tetto
  r2 := public.chat_guadagno_lavori(${q(M)}, 'rossi', 30);
  if json_array_length(r2->'lavori') <> 1 or (r2->'lavori'->0->>'id') <> ${q(L(8))} then dif := dif || ' | la parola rossi non trova solo il tetto'; end if;
  -- un reparto non suo: non risponde
  r2 := public.chat_guadagno_lavori('88d4e180-fabf-45f1-971e-be7f08fff630', null, 30);
  if r2->>'errore' is null then dif := dif || ' | risponde su un reparto non suo'; end if;
  if dif = '' then raise exception 'BANCO OK: % lavori uguali al browser (guadagno di tutti %)', n, r->>'guadagno_tutti_i_lavori';
  else raise exception 'BANCO ROSSO:%', dif; end if;
end $banco$;
`;
fs.writeFileSync('/tmp/banco-guadagno.sql', sql);
console.log(rossi ? '\n' + rossi + ' ROSSE nel browser' : '\nbrowser: tutto verde (' + Object.keys(atteso).length + ' lavori). Ora /tmp/banco-guadagno.sql su Supabase.');
process.exitCode = rossi ? 1 : 0;
