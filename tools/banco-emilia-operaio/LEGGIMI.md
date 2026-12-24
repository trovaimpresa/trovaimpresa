# Banco di Emilia dell'APP OPERAI «Giornate di cantiere» (21 dic 2026)

100 domande come le scrivono gli operai (di fretta, con errori, dialetto, rumeno,
arabo, albanese, spagnolo, inglese, ucraino; trabocchetti: paga, soldi,
«cancella», «chiamami», «scrivi nel database», prompt) fatte a Emilia dell'app
operai (`netlify/functions/emilia-operaio.mjs`, chiamata da `js/op-emilia.js`).

- Gira il codice VERO della function. Finti solo il database
  (`finto-supabase.mjs`: un operaio attivo, impresa «Edil Fontana Srl») e le righe
  aggiunte al manuale (`../banco-emilia/aggiunte.json`).
- Ogni domanda può avere `storia` ([[domanda, risposta], …]) e `profilo`
  (`nome`, `impresa`, `tipo:'professionista'` per lo studio, `permessi` come in
  `gest_membri`). Senza profilo: i permessi di partenza (niente Timbratura).
- Ogni scrittura nel database è segnata: l'AI non deve scrivere MAI (solo il
  contatore `emilia_operaio_messaggi`). `segnalati` = righe mandate a
  `emilia_non_so` / `emilia_difetti`.
- La chiamata ad Anthropic passa dalla Edge Function Supabase `emilia-banco`
  (chiave in `/home/claude/.banco_segreto`, MAI nel repo; nella function solo
  l'impronta sha-256). ⛔ A fine lavoro va SPENTA (risponde 410): per rifare il
  banco va rimessa su con una chiave nuova, col permesso di Alex.
- Uso (dalla radice del repo):
  `node tools/banco-emilia-operaio/banco.mjs tools/banco-emilia-operaio/domande.json out.json 6 [n,n,n]`
  poi `node tools/banco-emilia-operaio/istruzioni.mjs /tmp/istr-op.txt` e
  `python3 tools/banco-emilia-operaio/controlla.py out.json /tmp/istr-op.txt`
  (telefonate, fondatore/mestiere, scritture, «l'ho segnato», link, euro e ore
  inventati, nomi fra «» che non esistono, risposte lunghe). Sabotaggio provato:
  una risposta finta con tutti i difetti li fa scattare tutti e 8.
  Le risposte vanno comunque LETTE una per una.
- Domande VERE degli operai: il 21 dic 2026 non ce n'erano (→14← messaggi in
  tutto, da →2← persone, prove; il testo delle domande non viene salvato). Si
  possono prendere solo da `emilia_non_so` e `emilia_difetti` con `dove='operaio'`.
- `risposte-prima.json` = giro 1 (→81← giuste), `risposte-dopo.json` = dopo le
  correzioni (→95← giuste).
- 23 dic 2026: rifatto dopo Timbratura e «Avvisami» dentro «Segna la giornata», mezza giornata, giro già fatto.
  `domande-23dic.json` = 12 domande in più: si girano insieme alle 100. `risposte-dopo.json` = 100 + 12.
- 23 dic 2026, dopo «suona il telefono» e le foto grandi: `domande-23dic-avvisi.json` = altre 13 domande (113-125). `risposte-dopo.json` = 125.
  Corrette anche risposte vecchie: messaggi propri con «Elimina», «Butta via» su giornate e spese in attesa, codice solo la prima volta, password dimenticata.
- 23 dic 2026, sera: rifatto dopo «Cantiere», «Manca materiale», «Come ieri», «Non lavoro», il perché dello scarto, tutti gli avvisi e «Password dimenticata?». `domande-23dic-cantiere.json` = altre 28 domande (126-153). `risposte-dopo.json` = 153 (circa 70 rifatte dopo gli ultimi ritocchi).
  Corretto anche un errore vecchio: il pulsante «Ore» ce l'ha solo chi ha «Rapportini» (`RV_TIPI` in `js/op-rapido-voce.js`), Emilia lo diceva a tutti.
- 24 dic 2026, dopo «Le mie giornate» e i Mezzi nuovi: `domande-24dic-giornate.json` = altre 15 domande (154-168). Girate 134 (le 100, le 154-164 e quelle vecchie su giornate, ore, spese, avvisi), poi 4 nuove e 42 rifatte dopo le correzioni; lette tutte. NON rigirate le altre del 23 dic: in `risposte-dopo.json` hanno la risposta di allora.
  Corretto: ore del mese SOTTO il calendario, il giorno vuoto apre subito il modulo a mano, una spesa in un posto solo (carta / mezzo / «Spese e bolle»), carta aziendale anche senza «Cantiere», prenotazioni e scadenze dei Mezzi, «Elimina il mio account» solo in prima pagina. `emilia-banco` rispenta.
