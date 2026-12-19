// =====================================================================
// BANCO «soldi di tutti i reparti» (19 dic 2026)
//
// Prova public.chat_soldi_tutti() (sql/2026-12-19-chat-soldi-tutti-i-reparti.sql),
// quella che usa Emilia per «quanto ho incassato in tutto?».
//
// Come si usa:
//   node tools/banco-soldi-tutti.mjs   → scrive /tmp/banco-soldi-tutti.sql
//   poi si fa girare quel .sql su Supabase (MCP execute_sql): mette i dati
//   finti, chiama la funzione, confronta coi numeri fatti a mano E con la
//   somma di chat_soldi reparto per reparto, e FINISCE SEMPRE CON UN ERRORE
//   («BANCO OK» oppure le differenze) → il database annulla tutto.
//   SABOTA=cestino → la funzione conta anche i reparti nel Cestino: ROSSO
//                    (provato 19 dic 2026: rosso, 15.188,78 invece di 2.990)
//   SABOTA=utente  → la funzione prende i reparti di TUTTI gli iscritti:
//                    resta VERDE, ed e' giusto: per ogni reparto si chiama
//                    chat_soldi, che rifiuta da sola un reparto non suo
//                    (seconda serratura). Provato 19 dic 2026.
//   La funzione sabotata si chiama chat_soldi_tutti_sabotata: quella vera
//   non si tocca. A fine prova: drop function chat_soldi_tutti_sabotata().
//
// Utenti finti: prova.collaboratore.studio (chi chiede, nessun reparto suo)
// e prova.commesso.negozio (un ALTRO iscritto: i suoi soldi non devono
// entrare mai).
// =====================================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RADICE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SABOTA = process.env.SABOTA || '';

const U  = '9a1b7c3d-0002-4aaa-8bbb-0ddddddddd02';   // chi chiede
const U2 = '9a1b7c3d-0003-4aaa-8bbb-0ddddddddd02';   // un altro iscritto
const id = n => 'cccc0000-0000-4000-8000-' + String(n).padStart(12, '0');
const A = id(1), B = id(2), C = id(3), X = id(4);
const CESTINO = '2026-12-01T10:00:00+00:00';
const OGGI = new Date().toISOString().slice(0, 10);
const ANNO = OGGI.slice(0, 4);

const D = {
  gest_mestieri: [
    { id: A, user_id: U, nome: 'Banco muratura', ordine: 1, eliminato_il: null },
    { id: B, user_id: U, nome: 'Banco idraulica', ordine: 2, eliminato_il: null },
    { id: C, user_id: U, nome: 'Banco buttato', ordine: 3, eliminato_il: CESTINO },   // reparto nel Cestino: non conta
    { id: X, user_id: U2, nome: 'Banco di un altro', ordine: 1, eliminato_il: null }  // altro iscritto: non conta MAI
  ],
  gest_fatture: [
    { id: id(11), user_id: U, mestiere_id: A, stato: 'emessa', data: OGGI, data_pagata: null, eliminato_il: null },          // da incassare 1.220
    { id: id(12), user_id: U, mestiere_id: A, stato: 'emessa', data: OGGI, data_pagata: OGGI, eliminato_il: null },          // incassata 550
    { id: id(13), user_id: U, mestiere_id: B, stato: 'emessa', data: OGGI, data_pagata: OGGI, eliminato_il: null },          // incassata 2.440
    { id: id(14), user_id: U, mestiere_id: B, stato: 'emessa', data: OGGI, data_pagata: OGGI, eliminato_il: CESTINO },       // nel Cestino
    { id: id(15), user_id: U, mestiere_id: C, stato: 'emessa', data: OGGI, data_pagata: OGGI, eliminato_il: null },          // reparto buttato
    { id: id(16), user_id: U2, mestiere_id: X, stato: 'emessa', data: OGGI, data_pagata: OGGI, eliminato_il: null }          // di un altro
  ],
  gest_fattura_righe: [
    { id: id(21), user_id: U, fattura_id: id(11), descrizione: 'muro', qta: 1, prezzo: 1000, iva: 22 },
    { id: id(22), user_id: U, fattura_id: id(12), descrizione: 'intonaco', qta: 2, prezzo: 250, iva: 10 },
    { id: id(23), user_id: U, fattura_id: id(13), descrizione: 'bagno', qta: 1, prezzo: 2000, iva: 22 },
    { id: id(24), user_id: U, fattura_id: id(14), descrizione: 'buttata', qta: 1, prezzo: 3000, iva: 22 },
    { id: id(25), user_id: U, fattura_id: id(15), descrizione: 'reparto buttato', qta: 1, prezzo: 9999, iva: 22 },
    { id: id(26), user_id: U2, fattura_id: id(16), descrizione: 'non sua', qta: 1, prezzo: 7777, iva: 22 }
  ],
  gest_lavori: [
    { id: id(31), user_id: U, mestiere_id: A, descrizione: 'finito', stato: 'fatto', fatt_stato: 'none', importo: 300, eliminato_il: null },
    { id: id(32), user_id: U2, mestiere_id: X, descrizione: 'non suo', stato: 'fatto', fatt_stato: 'none', importo: 400, eliminato_il: null }
  ],
  gest_fornitori: [
    { id: id(51), user_id: U, mestiere_id: B, nome: 'Fornitore banco' },
    { id: id(52), user_id: U2, mestiere_id: X, nome: 'Fornitore di un altro' }
  ],
  gest_fatture_fornitori: [
    { id: id(41), user_id: U, mestiere_id: B, fornitore_id: id(51), importo: 150, data_pagata: null, eliminato_il: null },
    { id: id(42), user_id: U2, mestiere_id: X, fornitore_id: id(52), importo: 888, data_pagata: null, eliminato_il: null }
  ]
};

// i numeri fatti a mano (tutti i reparti di U, vivi)
const A_MANO = {
  reparti_contati: 2,
  'fatture_incassate_quest_anno.quante': 2,
  'fatture_incassate_quest_anno.imponibile': 2500,
  'fatture_incassate_quest_anno.totale': 2990,
  'fatture_da_incassare.quante': 1,
  'fatture_da_incassare.totale': 1220,
  'lavori_finiti_da_fatturare.quanti': 1,
  'lavori_finiti_da_fatturare.importo': 300,
  'da_pagare_ai_fornitori.quante': 1,
  'da_pagare_ai_fornitori.importo': 150
};

let funzione = fs.readFileSync(path.join(RADICE, 'sql/2026-12-19-chat-soldi-tutti-i-reparti.sql'), 'utf8')
  .replace(/^revoke.*$/gm, '').replace(/^grant.*$/gm, '');
// ⛔ col sabotaggio la funzione rotta prende un ALTRO nome: quella vera sul
//    database non si tocca mai, neanche per sbaglio.
const NOME = SABOTA ? 'chat_soldi_tutti_sabotata' : 'chat_soldi_tutti';
if (SABOTA === 'utente' || SABOTA === 'cestino') {
  funzione = funzione.replace('public.chat_soldi_tutti()', 'public.' + NOME + '()');
  const prima = funzione;
  funzione = SABOTA === 'utente'
    ? funzione.replace('where g.user_id = v_chi and g.eliminato_il is null', 'where g.eliminato_il is null')
    : funzione.replace('where g.user_id = v_chi and g.eliminato_il is null', 'where g.user_id = v_chi');
  if (prima === funzione) { console.log('ROSSO: il sabotaggio non ha trovato la riga'); process.exit(1); }
}

const q = v => v == null ? 'null' : (typeof v === 'number' ? String(v) : "'" + String(v).replace(/'/g, "''") + "'");
const ins = (tab, righe) => righe.map(r => 'insert into public.' + tab + ' (' + Object.keys(r).join(',') + ') values (' + Object.values(r).map(q).join(',') + ');').join('\n');
const ordine = ['gest_mestieri', 'gest_fatture', 'gest_fattura_righe', 'gest_lavori', 'gest_fornitori', 'gest_fatture_fornitori'];

const sql = `-- generato da tools/banco-soldi-tutti.mjs${SABOTA ? ' (SABOTA=' + SABOTA + ')' : ''}: finisce SEMPRE con un errore, cosi' il database annulla tutto
${SABOTA ? funzione : '-- la funzione e\' quella sul database (sql/2026-12-19-chat-soldi-tutti-i-reparti.sql)'}
do $banco$
declare r json; ra json; rb json; att json := ${q(JSON.stringify(A_MANO))}::json; dif text := ''; k text; voce text; campo text; somma numeric; tutti numeric;
begin
${ordine.map(t => ins(t, D[t])).join('\n')}
  -- senza chi chiede: deve rispondere errore
  perform set_config('request.jwt.claims', '', true);
  r := public.${NOME}();
  if r->>'errore' is null then dif := dif || ' | risponde senza sapere chi chiede'; end if;
  -- si diventa l'iscritto
  perform set_config('request.jwt.claims', json_build_object('sub', ${q(U)}, 'role', 'authenticated')::text, true);
  r := public.${NOME}();
  if r->>'errore' is not null then raise exception 'BANCO ROSSO: %', r->>'errore'; end if;
  -- 1) i numeri fatti a mano
  for k in select json_object_keys(att) loop
    if k = 'reparti_contati' then
      if (r->>'reparti_contati')::int <> (att->>k)::int then dif := dif || ' | reparti contati ' || (r->>'reparti_contati') || ' invece di ' || (att->>k); end if;
    else
      voce := split_part(k, '.', 1); campo := split_part(k, '.', 2);
      if coalesce((r->'tutti_i_reparti_insieme'->voce->>campo)::numeric, -1) <> (att->>k)::numeric then
        dif := dif || ' | ' || k || ': ' || coalesce(r->'tutti_i_reparti_insieme'->voce->>campo, 'manca') || ' invece di ' || (att->>k);
      end if;
    end if;
  end loop;
  -- 2) tutti = somma di chat_soldi reparto per reparto (la stessa formula)
  ra := public.chat_soldi(${q(A)}); rb := public.chat_soldi(${q(B)});
  for voce in select json_object_keys(ra) loop
    for campo in select json_object_keys(ra->voce) loop
      somma := coalesce((ra->voce->>campo)::numeric, 0) + coalesce((rb->voce->>campo)::numeric, 0);
      tutti := (r->'tutti_i_reparti_insieme'->voce->>campo)::numeric;
      if tutti is distinct from somma then dif := dif || ' | ' || voce || '.' || campo || ': tutti ' || coalesce(tutti::text, 'manca') || ' somma ' || somma; end if;
    end loop;
  end loop;
  -- 3) reparto per reparto: due, coi nomi giusti, mai quello di un altro
  if json_array_length(r->'reparto_per_reparto') <> 2 then dif := dif || ' | reparto_per_reparto ha ' || json_array_length(r->'reparto_per_reparto') || ' righe'; end if;
  if r::text like '%Banco di un altro%' or r::text like '%Banco buttato%' then dif := dif || ' | dentro c''e'' un reparto che non deve esserci'; end if;
  if dif = '' then raise exception 'BANCO OK: % reparti, incassato in tutto % (fatto a mano 2990), da incassare %',
       r->>'reparti_contati', r->'tutti_i_reparti_insieme'->'fatture_incassate_quest_anno'->>'totale', r->'tutti_i_reparti_insieme'->'fatture_da_incassare'->>'totale';
  else raise exception 'BANCO ROSSO:%', dif; end if;
end $banco$;
`;
const out = SABOTA ? '/tmp/banco-soldi-tutti-' + SABOTA + '.sql' : '/tmp/banco-soldi-tutti.sql';
fs.writeFileSync(out, sql);
console.log('scritto ' + out + ' — ora va fatto girare su Supabase (deve dire ' + (SABOTA ? 'BANCO ROSSO' : 'BANCO OK') + ').');
