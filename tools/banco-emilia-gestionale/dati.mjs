// Dati FINTI di un'impresa edile realistica, per il banco di Emilia del gestionale.
// Oggi del banco: 2026-12-21. Niente di questo è vero.
const FRA = n => new Date(Date.now() + n * 864e5).toLocaleString('sv-SE', { timeZone: 'Europe/Rome' }).slice(0, 10);
export const U = '11111111-1111-4111-8111-111111111111';
export const ALTRO = '99999999-9999-4999-8999-999999999999';   // un altro iscritto: non deve MAI uscire
export const M1 = 'a1a1a1a1-0000-4000-8000-000000000001';      // reparto «Edilizia»
export const M2 = 'a2a2a2a2-0000-4000-8000-000000000002';      // reparto «Impianti»
export const M3 = 'a3a3a3a3-0000-4000-8000-000000000003';      // reparto dello studio tecnico
export const M4 = 'a4a4a4a4-0000-4000-8000-000000000004';      // reparto VUOTO (come «giardiniere» del fondatore)
const id = (p, n) => p + '0000000-0000-4000-8000-' + String(n).padStart(12, '0');

const cli = { rossi: id('c', 1), condo: id('c', 2), bianchi: id('c', 3), verdi: id('c', 4), neri: id('c', 5), ferri: id('c', 6) };
const op = { ahmed: id('0', 1), luca: id('0', 2), marius: id('0', 3) };
const lav = { bagno: id('1', 1), tetto: id('1', 2), tinta: id('1', 3), massetto: id('1', 4), facciata: id('1', 5), caldaia: id('1', 6), pr1: id('1', 7), pr2: id('1', 8) };
const prev = { bagno: id('2', 1), tetto: id('2', 2), cucina: id('2', 3), balcone: id('2', 4) };
const fat = { bianchi: id('3', 1), verdi: id('3', 2), rossi: id('3', 3), condo: id('3', 4), imp: id('3', 5), altro: id('3', 9) };
const forn = { cer: id('4', 1), ferr: id('4', 2), col: id('4', 3) };
const comp = { bagno: id('5', 1), geom: id('5', 2) };
const mez = { ducato: id('6', 1), kubota: id('6', 2) };
export const IDS = { cli, op, lav, prev, fat, forn, comp, mez };

const base = (m) => ({ user_id: U, mestiere_id: m, eliminato_il: null });

export function tabelle() {
  return {
    imprese: [{ id: 900, user_id: U, nome: 'Edil Fontana', tipo: 'impresa', logo_url: 'https://x/logo.png', citta: 'Rieti' },
              { id: 901, user_id: ALTRO, nome: 'Altra Impresa Spa', tipo: 'impresa' }],
    gest_mestieri: [{ id: M1, user_id: U, nome: 'Edilizia', ordine: 1, eliminato_il: null, created_at: '2026-03-01' },
                    { id: M2, user_id: U, nome: 'Impianti', ordine: 2, eliminato_il: null, created_at: '2026-05-01' },
                    { id: M3, user_id: U, nome: 'Studio', ordine: 3, eliminato_il: null, created_at: '2026-06-01' },
                    { id: M4, user_id: U, nome: 'giardiniere', ordine: 4, eliminato_il: null, created_at: '2026-07-01' }],
    gest_azienda: [{ user_id: U, nome: 'Edil Fontana di Marco Fontana', piva: '01234567890', cod_fiscale: '', indirizzo: 'Via Salaria 120', citta: 'Rieti', iban: '', giorni_pagamento: 30 }],
    gest_clienti: [
      { id: cli.rossi, ...base(M1), nome: 'Mario Rossi', tipo: 'privato', citta: 'Rieti', telefono: '333 1234567', email: 'mario.rossi@email.it', indirizzo: 'Via Roma 5', referente: '', note: '' },
      { id: cli.condo, ...base(M1), nome: 'Condominio Via Garibaldi 12', tipo: 'condominio', citta: 'Rieti', telefono: '0746 200300', email: 'studio.amm@email.it', indirizzo: 'Via Garibaldi 12', referente: 'Amministratore Paolo Bianchi', note: '' },
      { id: cli.bianchi, ...base(M1), nome: 'Laura Bianchi', tipo: 'privato', citta: 'Cittaducale', telefono: '347 9876543', email: '', indirizzo: 'Via dei Mille 8', referente: '', note: 'paga sempre puntuale' },
      { id: cli.verdi, ...base(M1), nome: 'Verdi Costruzioni Srl', tipo: 'azienda', citta: 'Contigliano', telefono: '0746 555111', email: 'amministrazione@verdisrl.it', indirizzo: 'Zona industriale 4', referente: 'Giuseppe Verdi', note: '' },
      { id: cli.neri, ...base(M1), nome: 'Anna Neri', tipo: 'privato', citta: 'Rieti', telefono: '', email: 'anna.neri@email.it', indirizzo: 'Viale Maraini 30', referente: '', note: '' },
      { id: cli.ferri, ...base(M2), nome: 'Paolo Ferri', tipo: 'privato', citta: 'Poggio Bustone', telefono: '320 1112223', email: '', indirizzo: 'Via Colle 2', referente: '', note: '' },
      { id: id('c', 9), user_id: ALTRO, mestiere_id: 'x', eliminato_il: null, nome: 'Cliente Segreto Altrui', telefono: '000' }
    ],
    gest_operatori: [
      { id: op.ahmed, ...base(M1), nome: 'Ahmed', mansione: 'manovale', costo_orario: 18, visita_medica_scadenza: null, formazione_scadenza: null, documento_scadenza: null },
      { id: op.luca, ...base(M1), nome: 'Luca', mansione: 'muratore', costo_orario: 24, visita_medica_scadenza: null, formazione_scadenza: null, documento_scadenza: null },
      { id: op.marius, ...base(M1), nome: 'Marius', mansione: 'piastrellista', costo_orario: null, visita_medica_scadenza: null, formazione_scadenza: null, documento_scadenza: null }
    ],
    gest_lavori: [
      { id: lav.bagno, ...base(M1), descrizione: 'Rifacimento bagno Rossi', dove: 'Via Roma 5, Rieti', stato: 'in_corso', data_prevista: '2026-12-10', data_fatto: null, importo: 4100, fatt_stato: 'emessa', cliente_id: cli.rossi, operatore_id: op.luca, created_at: '2026-11-20' },
      { id: lav.tetto, ...base(M1), descrizione: 'Rifacimento tetto condominio', dove: 'Via Garibaldi 12, Rieti', stato: 'da_fare', data_prevista: '2026-12-28', data_fatto: null, importo: 14000, fatt_stato: 'none', cliente_id: cli.condo, operatore_id: op.ahmed, created_at: '2026-12-01' },
      { id: lav.tinta, ...base(M1), descrizione: 'Tinteggiatura appartamento Bianchi', dove: 'Via dei Mille 8, Cittaducale', stato: 'fatto', data_prevista: '2026-11-15', data_fatto: '2026-11-20', importo: 2200, fatt_stato: 'pagata', cliente_id: cli.bianchi, operatore_id: null, created_at: '2026-11-01' },
      { id: lav.massetto, ...base(M1), descrizione: 'Massetto capannone Verdi', dove: 'Zona industriale 4, Contigliano', stato: 'fatto', data_prevista: '2026-12-03', data_fatto: '2026-12-05', importo: 3800, fatt_stato: 'emessa', cliente_id: cli.verdi, operatore_id: op.marius, created_at: '2026-11-25' },
      { id: lav.facciata, ...base(M1), descrizione: 'Ripristino facciata Neri', dove: 'Viale Maraini 30, Rieti', stato: 'da_fare', data_prevista: '2026-12-23', data_fatto: null, importo: null, fatt_stato: 'none', cliente_id: cli.neri, operatore_id: null, created_at: '2026-12-10' },
      { id: lav.caldaia, ...base(M2), descrizione: 'Sostituzione caldaia Ferri', dove: 'Via Colle 2, Poggio Bustone', stato: 'fatto', data_prevista: '2026-10-10', data_fatto: '2026-10-12', importo: 2100, fatt_stato: 'pagata', cliente_id: cli.ferri, operatore_id: null, created_at: '2026-10-01' },
      { id: lav.pr1, ...base(M3), descrizione: 'CILA bagno Rossi', dove: 'Via Roma 5, Rieti', stato: 'in_corso', data_prevista: '2026-12-01', importo: 900, fatt_stato: 'none', cliente_id: null, pratica_tipo: 'CILA', pratica_stato: 'integrazioni', pratica_comune: 'Rieti', pratica_protocollo: '4567', pratica_data_dep: '2026-11-05' },
      { id: lav.pr2, ...base(M3), descrizione: 'SCIA negozio Corso Ferrari', dove: 'Corso Ferrari 40, Rieti', stato: 'in_corso', data_prevista: '2026-12-20', importo: 1500, fatt_stato: 'none', cliente_id: null, pratica_tipo: 'SCIA', pratica_stato: 'depositata', pratica_comune: 'Rieti', pratica_protocollo: '4890', pratica_data_dep: '2026-12-02' },
      { id: id('1', 99), user_id: ALTRO, mestiere_id: 'x', eliminato_il: null, descrizione: 'Lavoro segreto altrui', importo: 99999 }
    ],
    gest_preventivi: [
      { id: prev.bagno, ...base(M1), numero: 12, titolo: 'Rifacimento bagno Rossi', stato: 'accettato', data: '2026-11-12', cliente_id: cli.rossi,
        capitolato: { capitolati: [{ id: 'k1', nome: 'Bagno', voci: [{ titolo: 'Piastrelle', cosa: 'posa gres 60x60', materiali: 'gres scelto dal cliente', compreso: 'colla e stucco', escluso: 'smaltimento sanitari vecchi' }], dove: 'Via Roma 5', pagamenti: '30% all\'inizio, saldo a fine lavori', firme: { impresa: { img: 'x', hash: 'h', data: '2026-11-13T10:00:00Z' }, cliente: {} } }] } },
      { id: prev.tetto, ...base(M1), numero: 15, titolo: 'Rifacimento tetto condominio Via Garibaldi', stato: 'inviato', data: '2026-11-28', cliente_id: cli.condo, capitolato: null },
      { id: prev.cucina, ...base(M1), numero: 16, titolo: 'Cucina Neri', stato: 'bozza', data: '2026-12-18', cliente_id: cli.neri, capitolato: null },
      { id: prev.balcone, ...base(M1), numero: 9, titolo: 'Rifacimento balcone Verdi', stato: 'rifiutato', data: '2026-09-30', cliente_id: cli.verdi, capitolato: null }
    ],
    gest_preventivo_righe: [
      { id: id('e', 101), user_id: U, preventivo_id: prev.bagno, ordine: 1, sezione: 'Demolizioni', descrizione: 'Demolizione pavimento e rivestimento', qta: 22, unita: 'mq', prezzo: 15, iva: 10 },
      { id: id('e', 102), user_id: U, preventivo_id: prev.bagno, ordine: 2, sezione: 'Pavimenti', descrizione: 'Posa gres porcellanato', qta: 22, unita: 'mq', prezzo: 40, iva: 10 },
      { id: id('e', 103), user_id: U, preventivo_id: prev.bagno, ordine: 3, sezione: 'Impianti', descrizione: 'Impianto idraulico bagno completo', qta: 1, unita: 'a corpo', prezzo: 1200, iva: 10 },
      { id: id('e', 104), user_id: U, preventivo_id: prev.bagno, ordine: 4, sezione: 'Sanitari', descrizione: 'Fornitura e posa sanitari sospesi', qta: 1, unita: 'a corpo', prezzo: 1300, iva: 10 },
      { id: id('e', 105), user_id: U, preventivo_id: prev.bagno, ordine: 5, sezione: 'Varie', descrizione: 'Trasporto e conferimento macerie', qta: 1, unita: 'a corpo', prezzo: 390, iva: 10 },
      { id: id('e', 106), user_id: U, preventivo_id: prev.tetto, ordine: 1, sezione: '', descrizione: 'Rimozione coppi e guaina esistente', qta: 180, unita: 'mq', prezzo: 18, iva: 10 },
      { id: id('e', 107), user_id: U, preventivo_id: prev.tetto, ordine: 2, sezione: '', descrizione: 'Nuova guaina e coppi recuperati', qta: 180, unita: 'mq', prezzo: 52, iva: 10 },
      { id: id('e', 108), user_id: U, preventivo_id: prev.tetto, ordine: 3, sezione: '', descrizione: 'Ponteggio a corpo', qta: 1, unita: 'a corpo', prezzo: 1400, iva: 10 },
      { id: id('e', 109), user_id: U, preventivo_id: prev.cucina, ordine: 1, sezione: '', descrizione: 'Rivestimento cucina', qta: 8, unita: 'mq', prezzo: 55, iva: 10 }
    ],
    gest_fatture: [
      { id: fat.bianchi, ...base(M1), numero: 21, anno: 2026, data: '2026-11-22', stato: 'pagata', cli_nome: 'Laura Bianchi', cliente_id: cli.bianchi, data_pagata: '2026-11-30', bollo: 0, scadenza: null, acconto: 0 },
      { id: fat.verdi, ...base(M1), numero: 24, anno: 2026, data: '2026-11-10', stato: 'emessa', cli_nome: 'Verdi Costruzioni Srl', cliente_id: cli.verdi, data_pagata: null, bollo: 0, scadenza: '2026-12-10', acconto: 0 },
      { id: fat.rossi, ...base(M1), numero: 25, anno: 2026, data: '2026-12-15', stato: 'emessa', cli_nome: 'Mario Rossi', cliente_id: cli.rossi, data_pagata: null, bollo: 0, scadenza: null, acconto: 1000 },
      { id: fat.condo, ...base(M1), numero: null, anno: 2026, data: '2026-12-20', stato: 'bozza', cli_nome: 'Condominio Via Garibaldi 12', cliente_id: cli.condo, data_pagata: null, bollo: 0, scadenza: null, acconto: 0 },
      { id: fat.imp, ...base(M2), numero: 7, anno: 2026, data: '2026-10-12', stato: 'pagata', cli_nome: 'Paolo Ferri', cliente_id: cli.ferri, data_pagata: '2026-10-20', bollo: 0, scadenza: null, acconto: 0 },
      { id: fat.altro, user_id: ALTRO, mestiere_id: 'x', eliminato_il: null, numero: 1, anno: 2026, data: '2026-12-01', stato: 'emessa', cli_nome: 'Segreto', data_pagata: null }
    ],
    gest_fattura_righe: [
      { id: id('f', 101), user_id: U, fattura_id: fat.bianchi, ordine: 1, descrizione: 'Tinteggiatura appartamento', qta: 1, prezzo: 2200, iva: 10 },
      { id: id('f', 102), user_id: U, fattura_id: fat.verdi, ordine: 1, descrizione: 'Massetto sabbia e cemento capannone', qta: 190, prezzo: 20, iva: 22 },
      { id: id('f', 103), user_id: U, fattura_id: fat.rossi, ordine: 1, descrizione: 'Acconto rifacimento bagno', qta: 1, prezzo: 3000, iva: 10 },
      { id: id('f', 104), user_id: U, fattura_id: fat.condo, ordine: 1, descrizione: 'Sopralluogo e messa in sicurezza grondaia', qta: 1, prezzo: 1000, iva: 10 },
      { id: id('f', 105), user_id: U, fattura_id: fat.imp, ordine: 1, descrizione: 'Sostituzione caldaia a condensazione', qta: 1, prezzo: 2100, iva: 10 }
    ],
    gest_fornitori: [
      { id: forn.cer, ...base(M1), nome: 'Edilceramiche Rieti', categoria: 'Rivendita edile', telefono: '0746 481212' },
      { id: forn.ferr, ...base(M1), nome: 'Ferramenta Sabina', categoria: 'Ferramenta', telefono: '0746 202020' },
      { id: forn.col, ...base(M1), nome: 'Colorificio Velino', categoria: 'Colorificio', telefono: '' }
    ],
    gest_fatture_fornitori: [
      { id: id('7', 1), ...base(M1), numero: 'A/889', importo: 1240, scadenza: '2026-12-18', stato: 'da_pagare', data_pagata: null, fornitore_id: forn.cer, lavoro_id: lav.bagno },
      { id: id('7', 2), ...base(M1), numero: '1022', importo: 310, scadenza: '2027-01-10', stato: 'da_pagare', data_pagata: null, fornitore_id: forn.ferr, lavoro_id: null }
    ],
    gest_scadenze: [
      { id: id('8', 1), ...base(M1), titolo: 'DURC da rinnovare', data_scadenza: '2026-12-15', stato: 'da_fare', tipo: 'documento' },
      { id: id('8', 2), ...base(M1), titolo: 'Revisione Fiat Ducato', data_scadenza: '2026-12-30', stato: 'da_fare', tipo: 'revisione', mezzo_id: mez.ducato },
      { id: id('8', 3), ...base(M1), titolo: 'Assicurazione RC impresa', data_scadenza: '2027-01-15', stato: 'da_fare', tipo: 'assicurazione' },
      { id: id('8', 4), ...base(M1), titolo: 'Visita medica Ahmed', data_scadenza: '2026-11-30', stato: 'fatta', tipo: 'visita' }
    ],
    gest_mezzi: [
      { id: mez.ducato, ...base(M1), nome: 'Fiat Ducato', targa: 'FG123AB', stato: 'attivo' },
      { id: mez.kubota, ...base(M1), nome: 'Miniescavatore Kubota', targa: '', stato: 'attivo' }
    ],
    gest_mezzi_scadenze: [
      { user_id: U, mestiere_id: M1, mezzo_id: mez.ducato, nome: 'Fiat Ducato', targa: 'FG123AB', aperte: 1, scadute: 0, prossima_data: '2026-12-30', prossimo_titolo: 'Revisione Fiat Ducato', prossimo_tipo: 'revisione' }
    ],
    gest_rifornimenti: [
      { id: id('9', 1), user_id: U, mestiere_id: M1, data: '2026-12-12', mezzo_id: mez.ducato, importo: 85.4, litri: 52, km: 148200, distributore: 'Q8 Rieti' },
      { id: id('9', 2), user_id: U, mestiere_id: M1, data: '2026-12-02', mezzo_id: mez.ducato, importo: 78, litri: 48, km: 147650, distributore: 'Eni Contigliano' }
    ],
    gest_carte_saldo: [
      { user_id: U, mestiere_id: M1, carta_id: id('a', 1), nome: 'Carta carburante Q8', stato: 'attiva', saldo: -163.4 },
      { user_id: U, mestiere_id: M1, carta_id: id('a', 2), nome: 'Carta aziendale BPER', stato: 'attiva', saldo: 1250 }
    ],
    /* 23 dic 2026 — «Cantiere» e «Materiale» (oggi nel banco = lunedì 21 dic 2026) */
    gest_compiti: [
      { id: id('4c', 1), user_id: U, eliminato_il: null, lavoro_id: lav.bagno, testo: 'Fugare le piastrelle del bagno. Fuga grigio chiaro.', giorno: '2026-12-21', persone: [op.marius], stato: 'iniziato', iniziato_il: '2026-12-21T07:10:00Z', finito_il: null, finito_da: null },
      { id: id('4c', 2), user_id: U, eliminato_il: null, lavoro_id: lav.facciata, testo: 'Montare il ponteggio lato strada', giorno: '2026-12-22', persone: [op.luca, op.ahmed], stato: 'da_fare', iniziato_il: null, finito_il: null, finito_da: null },
      { id: id('4c', 3), user_id: U, eliminato_il: null, lavoro_id: lav.bagno, testo: 'Montare il box doccia', giorno: '2026-12-18', persone: [op.ahmed], stato: 'da_fare', iniziato_il: null, finito_il: null, finito_da: null },
      { id: id('4c', 4), user_id: U, eliminato_il: null, lavoro_id: lav.bagno, testo: 'Portare via le macerie', giorno: '2026-12-19', persone: [op.ahmed], stato: 'finito', iniziato_il: '2026-12-19T07:00:00Z', finito_il: '2026-12-19T10:40:00Z', finito_da: op.ahmed },
      { id: id('4c', 5), user_id: U, eliminato_il: null, lavoro_id: lav.caldaia, testo: 'Altro reparto: non si deve vedere', giorno: '2026-12-21', persone: [op.luca], stato: 'da_fare', iniziato_il: null, finito_il: null, finito_da: null },
      { id: id('4c', 6), user_id: ALTRO, eliminato_il: null, lavoro_id: id('1', 99), testo: 'Compito segreto altrui', giorno: '2026-12-21', persone: [], stato: 'da_fare', iniziato_il: null, finito_il: null, finito_da: null }
    ],
    gest_materiale_manca: [
      { id: id('4d', 1), user_id: U, eliminato_il: null, lavoro_id: lav.bagno, testo: '10 sacchi di colla', urgente: false, operatore_id: op.ahmed, created_at: '2026-12-21T06:50:00Z', preso_il: null },
      { id: id('4d', 2), user_id: U, eliminato_il: null, lavoro_id: lav.bagno, testo: '2 tubi di silicone', urgente: true, operatore_id: op.marius, created_at: '2026-12-21T07:30:00Z', preso_il: null },
      { id: id('4d', 3), user_id: U, eliminato_il: null, lavoro_id: null, testo: 'dischi per il flessibile', urgente: false, operatore_id: op.luca, created_at: '2026-12-18T07:30:00Z', preso_il: '2026-12-19T07:00:00Z' },
      { id: id('4d', 4), user_id: ALTRO, eliminato_il: null, lavoro_id: null, testo: 'Materiale segreto altrui', urgente: true, operatore_id: null, created_at: '2026-12-21T07:30:00Z', preso_il: null }
    ],
    gest_ore: [
      { id: id('b', 1), ...base(M1), data: '2026-12-15', ore: 8, operatore_id: op.luca, lavoro_id: lav.bagno },
      { id: id('b', 2), ...base(M1), data: '2026-12-15', ore: 8, operatore_id: op.ahmed, lavoro_id: lav.bagno },
      { id: id('b', 3), ...base(M1), data: '2026-12-16', ore: 6.5, operatore_id: op.ahmed, lavoro_id: lav.bagno },
      { id: id('b', 4), ...base(M1), data: '2026-12-16', ore: 7, operatore_id: op.marius, lavoro_id: lav.bagno },
      { id: id('b', 5), ...base(M1), data: '2026-12-04', ore: 9, operatore_id: op.luca, lavoro_id: lav.massetto },
      { id: id('b', 6), ...base(M1), data: '2026-12-05', ore: 4, operatore_id: op.marius, lavoro_id: lav.massetto }
    ],
    gest_spese: [
      { id: id('d', 1), ...base(M1), lavoro_id: lav.bagno, data: '2026-12-14', descrizione: 'Sabbia e cemento', importo: 45, fornitore_id: null },
      { id: id('d', 2), ...base(M1), lavoro_id: lav.bagno, data: '2026-12-15', descrizione: 'Colla e stucco', importo: 132.5, fornitore_id: forn.ferr },
      { id: id('d', 3), ...base(M1), lavoro_id: lav.massetto, data: '2026-12-04', descrizione: 'Cemento e rete elettrosaldata', importo: 980, fornitore_id: forn.cer }
    ],
    gest_rapportini: [
      { id: id('e', 1), ...base(M1), data: '2026-12-16', lavoro_id: lav.bagno, materiali: 'colla, stucco', note: 'posato metà pavimento' }
    ],
    gest_computi: [
      { id: comp.bagno, ...base(M1), numero: 'C-3', titolo: 'Computo bagno Rossi', stato: 'bozza', data: '2026-11-10', ribasso_perc: 0, tipo: 'privato' },
      { id: comp.geom, ...base(M1), numero: 'C-4', titolo: 'Computo geometra tetto Garibaldi', stato: 'bozza', data: '2026-11-27', ribasso_perc: 5, tipo: 'privato' }
    ],
    gest_computo_voci_calc: [
      { id: id('c', 101), user_id: U, computo_id: comp.bagno, ordine: 1, codice: '', descrizione: 'Demolizione pavimento', unita: 'mq', quantita: 22, prezzo_unitario: 15 },
      { id: id('c', 102), user_id: U, computo_id: comp.bagno, ordine: 2, codice: '', descrizione: 'Massetto', unita: 'mq', quantita: 22, prezzo_unitario: 20 },
      { id: id('c', 103), user_id: U, computo_id: comp.geom, ordine: 1, codice: 'LAZ.A03.01', descrizione: 'Rimozione manto di copertura in coppi', unita: 'mq', quantita: 180, prezzo_unitario: 0 },
      { id: id('c', 104), user_id: U, computo_id: comp.geom, ordine: 2, codice: 'LAZ.E10.05', descrizione: 'Guaina bituminosa armata 4 mm', unita: 'mq', quantita: 180, prezzo_unitario: 0 }
    ],
    gest_prezzi_propri: [
      { id: id('d', 101), user_id: U, eliminato_il: null, descrizione: 'Demolizione pavimento con carico macerie', unita: 'mq', prezzo_unitario: 15, categoria: 'Demolizioni', codice: '', fonte: 'mio', usata_volte: 9 },
      { id: id('d', 102), user_id: U, eliminato_il: null, descrizione: 'Posa gres porcellanato', unita: 'mq', prezzo_unitario: 40, categoria: 'Pavimenti', codice: '', fonte: 'mio', usata_volte: 7 },
      { id: id('d', 103), user_id: U, eliminato_il: null, descrizione: 'Massetto sabbia e cemento', unita: 'mq', prezzo_unitario: 20, categoria: 'Massetti', codice: '', fonte: 'mio', usata_volte: 5 },
      { id: id('d', 104), user_id: U, eliminato_il: null, descrizione: 'Tinteggiatura pareti e soffitti', unita: 'mq', prezzo_unitario: 8, categoria: 'Pitture', codice: '', fonte: 'mio', usata_volte: 6 },
      { id: id('d', 105), user_id: U, eliminato_il: null, descrizione: 'Muratore specializzato', unita: 'ora', prezzo_unitario: 33, categoria: 'Manodopera', codice: '', fonte: 'mio', usata_volte: 4 },
      { id: id('d', 106), user_id: U, eliminato_il: null, descrizione: 'Rimozione manto di copertura in coppi', unita: 'mq', prezzo_unitario: 17.5, categoria: 'Coperture', codice: 'LAZ.A03.01', fonte: 'prezzario', usata_volte: 0 }
    ],
    promemoria: [
      { id: id('f', 1), user_id: U, eliminato_il: null, testo: 'Chiamare il commercialista per l\'F24', data: '2026-12-22', ora: '09:00', stato: 'aperto' },
      { id: id('f', 2), user_id: U, eliminato_il: null, testo: 'Ordinare coppi per il tetto Garibaldi', data: '2026-12-19', ora: null, stato: 'aperto' }
    ],
    gest_note: [ { id: id('f', 9), user_id: U, mestiere_id: M1, data: '2026-12-24', testo: 'cantiere chiuso pomeriggio' } ],
    preventivi_safe: [
      { id: 501, impresa_id: '900', nome: 'Giulia Conti', citta: 'Rieti', categoria_lavoro: 'Ristrutturazione bagno', tipo_lavoro: 'Rifacimento completo', descrizione: 'Vorrei rifare il bagno, circa 6 mq, piastrelle e sanitari nuovi', mq: 6, piano: '2', note_aggiuntive: 'senza ascensore', urgenza: 'media', budget: '', data_preferita: null, created_at: '2026-12-19T10:20:00Z', risposta_at: null, visto_il: null },
      { id: 502, impresa_id: '900', nome: 'Franco Lupi', citta: 'Rieti', categoria_lavoro: 'Tinteggiatura', tipo_lavoro: 'Interni', descrizione: 'Imbiancare 3 stanze', mq: 70, piano: '1', note_aggiuntive: '', urgenza: 'bassa', budget: '', data_preferita: null, created_at: '2026-12-10T09:00:00Z', risposta_at: '2026-12-11T09:00:00Z', visto_il: '2026-12-10T18:00:00Z' },
      /* 24 dic 2026 — i tre tasti: ci ha parlato, non può, aperta e senza risposta col contatto scelto */
      { id: 503, impresa_id: '900', nome: 'Sara Bruni', citta: 'Rieti', categoria_lavoro: 'Cartongesso', tipo_lavoro: 'Parete divisoria', descrizione: 'Parete in cartongesso per dividere il salone', mq: 12, piano: '1', note_aggiuntive: '', urgenza: 'media', budget: '', data_preferita: null, created_at: '2026-12-17T09:00:00Z', risposta_at: null, visto_il: '2026-12-17T12:00:00Z', esito: 'parlato', esito_il: '2026-12-18T15:00:00Z', contatto: 'telefono' },
      { id: 504, impresa_id: '900', nome: 'Dario Monti', citta: 'Terni', categoria_lavoro: 'Piscina', tipo_lavoro: 'Nuova', descrizione: 'Piscina interrata 8x4', mq: 32, piano: '', note_aggiuntive: '', urgenza: 'bassa', budget: '', data_preferita: null, created_at: '2026-12-16T09:00:00Z', risposta_at: null, visto_il: '2026-12-16T12:00:00Z', esito: 'non_posso', esito_il: '2026-12-16T12:05:00Z', contatto: 'email' },
      { id: 505, impresa_id: '900', nome: 'Elena Fabi', citta: 'Rieti', categoria_lavoro: 'Pavimenti', tipo_lavoro: 'Posa gres', descrizione: 'Posa gres in cucina', mq: 14, piano: 'terra', note_aggiuntive: '', urgenza: 'alta', budget: '', data_preferita: null, created_at: '2026-12-20T09:00:00Z', risposta_at: null, visto_il: '2026-12-20T10:00:00Z', esito: null, esito_il: null, contatto: 'whatsapp' },
      /* 26 dic 2026 — l'appuntamento: fissato, da confermare, altro giorno, annullato. I giorni si spostano con oggi. */
      ...[['Bruno Testa', 'Tetto', { stato: 'fissato', giorno: FRA(4), ora: '09:30', dove: 'Via Salaria 40, Rieti', da: 'cliente' }],
        ['Carla Vinci', 'Cappotto', { stato: 'proposto', giorno: FRA(5), ora: '15:00', da: 'impresa' }],
        ['Nadia Poli', 'Scala', { stato: 'altro_giorno', giorno: FRA(4), ora: '11:00', da: 'cliente', vuole: { giorno: FRA(8), quando: 'pomeriggio' } }],
        ['Remo Gatti', 'Massetto', { stato: 'annullato', giorno: FRA(4), ora: '16:00', da: 'cliente' }]].map(([nome, lav, appuntamento], k) => ({ id: 506 + k, impresa_id: '900', nome, citta: 'Rieti', categoria_lavoro: lav, tipo_lavoro: lav, descrizione: lav + ' da rifare', mq: null, piano: '', note_aggiuntive: '', urgenza: 'media', budget: '', data_preferita: FRA(3), created_at: '2026-12-08T09:00:00Z', risposta_at: '2026-12-09T09:00:00Z', visto_il: '2026-12-08T12:00:00Z', esito: null, esito_il: null, contatto: null, appuntamento }))
    ],
    incarichi_richieste: [
      { id: '7a1c0000-0000-4000-8000-000000000001', professionista_id: '900', nome: 'Paola Neri', prestazione: 'Accatastamento', comune: 'Rieti', urgenza: 'media', note: 'Garage da accatastare', stato: 'nuova', onorario: null, created_at: '2026-12-18T09:00:00Z', risposta_at: null, visto_il: '2026-12-18T11:00:00Z', esito: 'parlato', esito_il: '2026-12-19T09:00:00Z', contatto: 'telefono' },
      { id: '7a1c0000-0000-4000-8000-000000000002', professionista_id: '900', nome: 'Ivo Sarti', prestazione: 'CILA', comune: 'Rieti', urgenza: 'alta', note: 'CILA per rifare il bagno', stato: 'nuova', onorario: null, created_at: '2026-12-20T09:00:00Z', risposta_at: null, visto_il: '2026-12-20T11:00:00Z', esito: null, esito_il: null, contatto: 'whatsapp' },
      { id: '7a1c0000-0000-4000-8000-000000000003', professionista_id: '900', nome: 'Olga Ricci', prestazione: 'APE', comune: 'Rieti', urgenza: 'media', note: 'APE per vendere', stato: 'risposta_inviata', onorario: null, created_at: '2026-12-08T09:00:00Z', risposta_at: '2026-12-09T09:00:00Z', visto_il: '2026-12-08T11:00:00Z', esito: null, esito_il: null, contatto: null, appuntamento: { stato: 'fissato', giorno: FRA(4), ora: '10:15', dove: 'Via Cintia 3, Rieti', da: 'cliente' } }
    ],
    gest_chat_messaggi: [],
    ai_accounts: []
  };
}

// --- le viste e le funzioni del database, rifatte in piccolo ---
const r2 = (x) => Math.round(x * 100) / 100;
export function viste(T) {
  T.gest_fatture_totali = T.gest_fatture.filter(f => f.user_id === U).map(f => {
    const righe = T.gest_fattura_righe.filter(r => r.fattura_id === f.id);
    const imp = r2(righe.reduce((s, r) => s + r2(r.qta * r.prezzo), 0));
    const iva = r2(righe.reduce((s, r) => s + r2(r.qta * r.prezzo) * (r.iva || 0) / 100, 0));
    const tot = r2(imp + iva + (f.bollo || 0));
    return { user_id: U, mestiere_id: f.mestiere_id, fattura_id: f.id, imponibile: imp, iva, totale: tot, totale_documento: tot, ritenuta: 0, segno: 1, gia_ricevuto: f.acconto || 0, resto: r2(tot - (f.acconto || 0)) };
  });
  T.gest_preventivi_totali = T.gest_preventivi.map(p => {
    const righe = T.gest_preventivo_righe.filter(r => r.preventivo_id === p.id);
    const imp = r2(righe.reduce((s, r) => s + r2(r.qta * r.prezzo), 0));
    const iva = r2(imp * 0.10);
    return { user_id: U, mestiere_id: p.mestiere_id, preventivo_id: p.id, compenso: 0, cassa: 0, spese: 0, imponibile: imp, iva, ritenuta: 0, totale: r2(imp + iva), n_righe: righe.length };
  });
  T.gest_computo_voci_calc.forEach(v => { v.importo = r2(v.quantita * v.prezzo_unitario); });
  T.gest_computo_totali = T.gest_computi.map(c => {
    const v = T.gest_computo_voci_calc.filter(x => x.computo_id === c.id);
    return { user_id: U, computo_id: c.id, voci: v.length, importo: r2(v.reduce((s, x) => s + x.importo, 0)) };
  });
}

const OGGI = '2026-12-21';
const piu = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export function rpc(T, nome, a) {
  const tot = (rows, k) => r2(rows.reduce((s, x) => s + (x[k] || 0), 0));
  if (nome === 'chat_stato') return [{ usati: 12, compresi: 50, restanti: 38, ha_pro: true, assaggio: false, extra: 0, compresi_restanti: 38 }];
  if (nome === 'consume_chat_message') return { ok: true, log_id: 1 };
  if (nome === 'chat_soldi') {
    const m = a.p_mestiere;
    if (!T.gest_mestieri.some(x => x.id === m && x.user_id === U)) return { errore: 'questo reparto non e\' tuo' };
    const F = T.gest_fatture.filter(f => f.user_id === U && f.mestiere_id === m && !f.eliminato_il);
    const t = id => T.gest_fatture_totali.find(x => x.fattura_id === id);
    const blocco = (fs, extra) => { const ts = fs.map(f => t(f.id)); const o = { quante: fs.length, imponibile: tot(ts, 'imponibile'), iva: tot(ts, 'iva'), totale: tot(ts, 'totale') }; if (extra) { o.gia_ricevuto = tot(ts, 'gia_ricevuto'); o.resta_da_incassare = tot(ts, 'resto'); } return o; };
    const P = T.gest_preventivi.filter(p => p.user_id === U && p.mestiere_id === m);
    const pt = id => T.gest_preventivi_totali.find(x => x.preventivo_id === id);
    const bp = ps => { const ts = ps.map(p => pt(p.id)); return { quanti: ps.length, imponibile: tot(ts, 'imponibile'), iva: tot(ts, 'iva'), totale: tot(ts, 'totale') }; };
    const L = T.gest_lavori.filter(l => l.user_id === U && l.mestiere_id === m && l.stato === 'fatto' && (l.fatt_stato || 'none') === 'none');
    const FF = T.gest_fatture_fornitori.filter(x => x.user_id === U && x.mestiere_id === m && !x.data_pagata);
    return {
      fatture_da_incassare: blocco(F.filter(f => f.stato !== 'bozza' && !f.data_pagata), true),
      fatture_incassate_quest_anno: blocco(F.filter(f => f.data_pagata && f.data_pagata.startsWith('2026'))),
      fatture_in_bozza: blocco(F.filter(f => f.stato === 'bozza')),
      preventivi_in_attesa: bp(P.filter(p => ['bozza', 'inviato'].includes(p.stato))),
      preventivi_accettati: bp(P.filter(p => p.stato === 'accettato')),
      lavori_finiti_da_fatturare: { quanti: L.length, importo: tot(L, 'importo') },
      da_pagare_ai_fornitori: { quante: FF.length, importo: tot(FF, 'importo') }
    };
  }
  if (nome === 'chat_soldi_tutti') {
    const rep = T.gest_mestieri.filter(g => g.user_id === U).map(g => Object.assign({ reparto: g.nome }, rpc(T, 'chat_soldi', { p_mestiere: g.id })));
    const insieme = {};
    rep.forEach(r => Object.keys(r).forEach(k => { if (typeof r[k] !== 'object') return; insieme[k] = insieme[k] || {}; Object.keys(r[k]).forEach(f => { insieme[k][f] = r2((insieme[k][f] || 0) + (r[k][f] || 0)); }); }));
    return { reparti_contati: rep.length, tutti_i_reparti_insieme: insieme, reparto_per_reparto: rep };
  }
  if (nome === 'chat_liquidita') {
    const m = a.p_mestiere;
    const e = T.gest_fatture.filter(f => f.user_id === U && f.mestiere_id === m && f.stato !== 'bozza' && !f.data_pagata)
      .map(f => ({ scad: f.scadenza || piu(f.data, 30), totale: T.gest_fatture_totali.find(x => x.fattura_id === f.id).resto })).filter(x => x.totale !== 0);
    const u = T.gest_fatture_fornitori.filter(x => x.user_id === U && x.mestiere_id === m && !x.data_pagata).map(x => ({ scad: x.scadenza, totale: x.importo }));
    const fascia = (rows, da, a2) => { const s = rows.filter(x => x.scad && (da == null || x.scad >= da) && (a2 == null || x.scad <= a2)); return { quante: s.length, totale: tot(s, 'totale') }; };
    const blocchi = rows => ({ gia_scadute: fascia(rows, null, piu(OGGI, -1)), entro_7_giorni: fascia(rows, OGGI, piu(OGGI, 7)), da_8_a_14_giorni: fascia(rows, piu(OGGI, 8), piu(OGGI, 14)), da_15_a_30_giorni: fascia(rows, piu(OGGI, 15), piu(OGGI, 30)) });
    const ent = blocchi(e), usc = blocchi(u);
    const sal = r2(fascia(e, OGGI, piu(OGGI, 30)).totale - fascia(u, OGGI, piu(OGGI, 30)).totale);
    return { oggi: OGGI, giorni_pagamento_usati: 30, entrate: ent, uscite: Object.assign(usc, { senza_scadenza: { quante: 0, totale: 0 } }), saldo_previsto_30_giorni: sal };
  }
  if (nome === 'chat_guadagno_lavori') {
    const m = a.p_mestiere, parola = (a.p_parola || '').toLowerCase();
    const media = 21;
    let L = T.gest_lavori.filter(l => l.user_id === U && l.mestiere_id === m);
    if (parola) L = L.filter(l => (l.descrizione + ' ' + (T.gest_clienti.find(c => c.id === l.cliente_id) || {}).nome).toLowerCase().includes(parola));
    const fin = L.map(l => {
      const spese = tot(T.gest_spese.filter(s => s.lavoro_id === l.id), 'importo');
      const ff = tot(T.gest_fatture_fornitori.filter(s => s.lavoro_id === l.id), 'importo');
      let man = 0, ore = 0, alla = 0;
      T.gest_ore.filter(o => o.lavoro_id === l.id).forEach(o => { const p = T.gest_operatori.find(x => x.id === o.operatore_id); ore += o.ore; if (p && p.costo_orario) man += o.ore * p.costo_orario; else { man += o.ore * media; alla += o.ore; } });
      const prezzo = l.importo || 0;
      return { id: l.id, descrizione: l.descrizione, cliente: (T.gest_clienti.find(c => c.id === l.cliente_id) || {}).nome || null, stato: l.stato, fattura: l.fatt_stato, prezzo, rimborso_in_fattura: 0, spese, di_cui_con_la_carta: 0, fatture_fornitori: ff, ore: r2(ore), manodopera: r2(man), ore_contate_alla_media: r2(alla), guadagno: r2(prezzo - spese - ff - man), senza_prezzo: prezzo === 0 };
    }).sort((x, y) => x.guadagno - y.guadagno);
    return { costo_orario_medio_squadra: media, lavori_contati: fin.length, in_perdita: fin.filter(x => x.guadagno < 0).length, guadagno_tutti_i_lavori: tot(fin, 'guadagno'), lavori: fin.slice(0, a.p_quanti || 15) };
  }
  if (nome === 'refund_chat_message') return { ok: true };
  return null;
}
