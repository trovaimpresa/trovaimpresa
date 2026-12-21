// I sei finti iscritti del banco di Emilia segretaria: righe del database come le legge
// il gestionale. I numeri del contesto li calcola il codice VERO (contesto.mjs).
// Orologio fermo al 21 dic 2026. Niente persone vere.
const F = (id, numero, data, stato, imponibile, o = {}) => ({ id, numero, anno: +data.slice(0, 4), data, stato, eliminato_il: null,
  scadenza: o.scadenza || null, data_pagata: o.pagata || null, cliente_id: o.cli || null, cli_nome: o.nome || 'Cliente', cli_piva: o.piva || '',
  bollo: o.bollo || 0, cassa_tipo: o.cassa_tipo || null, spese: 0, spese_regime: null,
  _t: { imponibile, iva: o.iva || 0, cassa: o.cassa || 0, totale: imponibile + (o.iva || 0) + (o.bollo || 0) + (o.cassa || 0) } });
const CLI = [
  { id: 'c1', nome: 'Mario Rossi', tipo: 'privato' },
  { id: 'c2', nome: 'Edil Nova Srl', tipo: 'azienda', piva: '00000000001' },
  { id: 'c3', nome: 'Anna Bianchi', tipo: 'privato' },
  { id: 'c4', nome: 'Condominio Aurora', tipo: 'azienda' }
];
const sol = (f, passo, giorno) => ({ fattura_id: f, passo, inviato_il: giorno + 'T10:00:00Z', eliminato_il: null });

export default {
  // artigiano forfettario 15%, senza riduzione INPS: il caso piu' comune
  forf: {
    ruolo: 'impresa', clienti: CLI,
    profilo: { forma: 'ditta', regime: 'forfettario', cassa: 'artigiani', coeff: 86, aliquota_5: false, riduzione35: false, anno_inizio: 2019 },
    azienda: { regime_fiscale: 'RF19', cap: '02100', giorni_pagamento: 30, tariffa_oraria: 28 },
    fatture: [
      F('a1', 4, '2026-03-10', 'pagata', 14000, { pagata: '2026-04-02', bollo: 2 }),
      F('a2', 9, '2026-06-15', 'pagata', 16500, { pagata: '2026-07-10', bollo: 2 }),
      F('a3', 15, '2026-10-05', 'pagata', 10700, { pagata: '2026-10-28', bollo: 2 }),
      F('a4', 18, '2026-10-20', 'emessa', 3400, { scadenza: '2026-11-19', nome: 'Mario Rossi', cli: 'c1', bollo: 2 }),
      F('a5', 12, '2026-08-20', 'emessa', 6800, { scadenza: '2026-09-19', nome: 'Edil Nova Srl', cli: 'c2', piva: '00000000001', bollo: 2 }),
      F('a6', 20, '2026-11-14', 'emessa', 850, { scadenza: '2026-12-14', nome: 'Anna Bianchi', cli: 'c3', bollo: 2 })
    ],
    solleciti: [sol('a5', 1, '2026-10-01'), sol('a5', 2, '2026-10-15'), sol('a5', 3, '2026-11-20'), sol('a4', 1, '2026-12-05')],
    spese: [{ importo: 9200, data: '2026-05-10' }]
  },
  // partita IVA aperta quest'anno, 5%, riduzione 35% attiva
  nuovo: {
    ruolo: 'impresa', clienti: CLI,
    profilo: { forma: 'ditta', regime: 'forfettario', cassa: 'artigiani', coeff: 86, aliquota_5: true, riduzione35: true, anno_inizio: 2026 },
    azienda: { regime_fiscale: 'RF19', cap: '20100', giorni_pagamento: 30 },
    fatture: [F('b1', 1, '2026-04-10', 'pagata', 9000, { pagata: '2026-05-02', bollo: 2 }), F('b2', 2, '2026-09-10', 'pagata', 12500, { pagata: '2026-10-02', bollo: 2 })],
    solleciti: [], spese: []
  },
  // forfettario che ha passato gli 85.000
  soglia: {
    ruolo: 'impresa', clienti: CLI,
    profilo: { forma: 'ditta', regime: 'forfettario', cassa: 'artigiani', coeff: 86, aliquota_5: false, riduzione35: true, anno_inizio: 2015 },
    azienda: { regime_fiscale: 'RF19', cap: '00100', giorni_pagamento: 30 },
    fatture: [F('s1', 5, '2026-03-10', 'pagata', 46000, { pagata: '2026-04-02', bollo: 2 }), F('s2', 14, '2026-10-10', 'pagata', 42000, { pagata: '2026-11-20', bollo: 2 }),
      F('s3', 16, '2026-12-01', 'emessa', 9000, { scadenza: '2026-12-31', nome: 'Condominio Aurora', cli: 'c4', bollo: 2 })],
    solleciti: [], spese: []
  },
  // ditta in regime ordinario, IVA ogni tre mesi
  ordinario: {
    ruolo: 'impresa', clienti: CLI,
    profilo: { forma: 'ditta', regime: 'ordinario', cassa: 'artigiani', iva: 'trimestrale', anno_inizio: 2012 },
    azienda: { regime_fiscale: 'RF01', cap: '02100', giorni_pagamento: 60, tariffa_oraria: 35 },
    fatture: [F('o1', 11, '2026-05-10', 'pagata', 62000, { pagata: '2026-07-02', iva: 13640 }), F('o2', 23, '2026-09-10', 'pagata', 41000, { pagata: '2026-11-02', iva: 9020 }),
      F('o3', 27, '2026-09-30', 'emessa', 12000, { scadenza: '2026-10-30', nome: 'Edil Nova Srl', cli: 'c2', piva: '00000000001', iva: 2640 })],
    solleciti: [sol('o3', 1, '2026-11-10')],
    spese: [{ importo: 38000, data: '2026-06-10' }, { importo: 14500, data: '2026-10-10' }]
  },
  // Srl
  srl: {
    ruolo: 'impresa', clienti: CLI,
    profilo: { forma: 'srl', regime: 'ordinario', cassa: 'artigiani', iva: 'trimestrale', anno_inizio: 2020 },
    azienda: { regime_fiscale: 'RF01', cap: '20100', giorni_pagamento: 60 },
    fatture: [F('r1', 31, '2026-05-10', 'pagata', 180000, { pagata: '2026-07-02', iva: 39600 })],
    solleciti: [], spese: [{ importo: 131000, data: '2026-06-10' }]
  },
  // geometra forfettario, Cassa Geometri
  geometra: {
    ruolo: 'professionista', clienti: CLI,
    profilo: { forma: 'professionista', regime: 'forfettario', cassa: 'cipag', coeff: 78, aliquota_5: false, riduzione35: false, anno_inizio: 2016 },
    azienda: { regime_fiscale: 'RF19', cap: '02100', albo_nome: 'Geometri', giorni_pagamento: 30 },
    fatture: [F('g1', 7, '2026-05-10', 'pagata', 31500, { pagata: '2026-06-02', cassa_tipo: 'TC03', cassa: 1500, bollo: 2 })],
    solleciti: [], spese: []
  },
  // appena iscritto: niente profilo, niente fatture
  vuoto: { ruolo: 'impresa', clienti: [], profilo: null, azienda: {}, fatture: [], solleciti: [], spese: [] }
};
