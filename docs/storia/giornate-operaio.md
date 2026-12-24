# App dell'operaio: giornate, timbratura, spese (22-23 dic 2026)

- Timbratura e «Avvisami» stanno DENTRO «Segna la giornata» (chiesto da Alex: erano troppo vicini). Le timbrature vanno nel PDF per il capo.
- «Spese e bolle» da sola: `extra.solo_spese:true` in `gest_giornate_proposte`. Non è una giornata: niente ore, non colora il calendario, non ferma l'avviso della sera. Il capo approva e nasce la spesa.
- «Mezza giornata»: `extra.ore:4`. Il capo approva e segna 4 ore.
- Se le ore di quel giorno ci sono già, approvare non raddoppia: aggiunge racconto, foto e spese (`giorAggiungiCosa`).
- `fatte_ore` / `fatte_spese` in `extra`: cosa è già entrato quando un'approvazione si rompe a metà.

## 23 dic 2026, mattina
- **Senza rete**: `sw-operaio.js` (solo /gestionale-operatore; prima la rete, la copia dopo 4 s) + `js/op-senza-rete.js` (fotografia di chi sei e dei lavori in `op_fotografia_v1`, striscia «Manca la rete», riprova ogni 15 s). «Esci» cancella la fotografia. Le notifiche restano a `sw-gestionale.js`.
- **Freccia del telefono**: `js/op-indietro.js`, caricato PRIMA di `op-casa.js`. Uno strato nuovo sopra la pagina va aggiunto in `strato()`.
- **Foto grandi**: `js/op-foto-grande.js` (elenco dei posti in `DOVE`).
- **Importi**: `OP_COL_LAVORO` in `js/op-agenda-giorno.js`, mai `*`. Le regole del database lasciano ancora leggere la riga intera a chi la chiede a mano.
- **Ultimi posti**: `op_posti_v1` sul telefono, gli ultimi 3.
- Spese approvate: chi non ha «Pagamenti» le vede dalla sua proposta (prima sparivano da pagina e PDF).
- La «‹» senza lavori girava a vuoto; tornando alla prima schermata foto e spese si perdevano.

## 23 dic 2026, «Suona il telefono» (idea 1 delle 5, foto approvate)
- Avvisi fra capo e squadra: messaggio in chat, lavoro dato (nuovo o passato a un'altra persona), giornata o spese mandate. Server `netlify/functions/avviso-squadra.js`: dal browser arriva solo l'id, chi e cosa lo dice il database.
- Browser: `js/avvisi-squadra.js` (`avvSquadra.suona/striscia/esci`), nell'app operaio, nel gestionale e nel noleggio. Colonna `gest_avvisi_sera.squadra` + tabella `gest_avvisi_squadra` (`sql/2026-12-23-avvisi-squadra.sql`).
- Messaggi di fila = un suono (l'altro ha gia' un non letto degli ultimi 10 minuti). Dalle 21 alle 6 muto. Android: canale `avvisi_muti`, creato da `js/gest-avvisi-telefono.js`.
- WhatsApp in chat resta solo se all'altro non e' arrivato nessun avviso. «Esci» spegne gli avvisi della squadra su quel telefono.
- Un telefono che passa a un'altra persona riparte con le scelte spente.
- Banco: `tools/banco-giornate-operaio/avvisi.js` (`server` = solo il server).
- Le altre idee proposte: manca materiale, come ieri, domani, non lavoro. Da NON fare: GPS, paga nell'app, app in altre lingue.

## 23 dic 2026, il capo approva o scarta (foto approvate)
- `avviso-squadra.js`, tipo `esito`: suona all'operaio. Approvate di fila (10 minuti) = un suono e un avviso solo («3 giornate»); ogni scartata ha il suo. Una volta per id + `visto_il`.
- «Scarta» apre una finestrella col perche' (facoltativo): `extra.motivo`, letto nell'avviso e sulla giornata. Quando l'operaio corregge, `extra` si riscrive e il perche' sparisce.
- `tiChiedi(testo,{scrivi:"..."})` in `js/ti-finestra.js`: domanda con una casella, torna `{testo}` o false.
- Giornata scartata, corretta e rimandata: il capo riceve «ha corretto la giornata» (prima non lo sapeva). Si riconosce da `visto_il` pieno con stato `da_vedere`.
- L'avviso apre `/gestionale-operatore.html?giornata=AAAA-MM-GG` (`mgVai` in `js/op-giornate.js`): mese giusto, bordo sul giorno.

## 23 dic 2026, «Password dimenticata?»
- `gestionale-invito.html` (solo in «Accedi»): `resetPasswordForEmail` verso `reset-password.html`, come le imprese. Gli errori dell'accesso ora sono in italiano (`inItaliano`).
- `reset-password.html` riconosce l'operaio (segno `ti_reset_da` sul telefono, o in una squadra senza impresa sua) e alla fine lo manda in `gestionale-operatore.html`, non nell'accesso delle imprese.

## 23 dic 2026, «Cantiere» e «Domani» (foto approvate da Alex)
- Prima: un lavoro = un operaio e una descrizione; l'operaio segnava solo «fatto»; foto tutte insieme nel lavoro. Ora un cantiere (`gest_lavori`) ha tanti lavori da fare (`gest_compiti`: testo, giorno, persone, stato) e ogni foto sa di quale lavoro è (`gest_foto.compito_id`). Sql `sql/2026-12-23-cantiere-lavori-da-fare.sql`.
- Operaio: il riquadro «Lavori» è diventato «Cantiere» (allo studio «Pratiche»), `js/op-cantiere.js`. Oggi = di oggi + rimasti indietro; Domani; Tutti. I lavori dati alla vecchia maniera restano, con gli stessi pulsanti (scrivono `gest_lavori.stato`). La pagina vecchia del lavoro (rapportino, chat, video) si apre da lì.
- L'operaio non legge la tabella: `gest_compiti_miei` (niente importi), `gest_compito_segna`, `gest_compito_foto_togli` (solo le sue; vanno nel Cestino del capo). Senza rete iniziato/finito restano in `op_cantiere_coda_v1` con l'ora vera.
- Capo: linguetta «Cantiere» in Lavori (allo studio «Da fare»), `js/gest-cantiere.js`. In «Domani» c'è «Senza lavoro domani: …». Cestino: il lavoro va e torna con le sue foto. Galleria: le foto divise per lavoro.
- Avvisi: `avviso-squadra.js` tipi `compito` (a ogni persona scelta; di fila = un suono) e `compito_fatto` (iniziato muto, finito suona). `avviso-domani.js` ogni sera alle 19 italiane, domenica compresa: un avviso a testa.
- NON messo nel gestionale noleggio (ha consegne, non cantieri).

## 23 dic 2026, «Manca materiale» (schema e foto approvati da Alex)
- Operaio: riquadro nuovo nella prima pagina, `js/op-materiale.js`. Cantiere di oggi gia' scelto, scrive o detta, «Serve subito» facoltativo. Una cosa = una riga (`js/materiale-righe.js`: a capo, «;», virgola che non sta in un numero, « e 2 tubi»). «Le mie richieste»: niente «Da prendere», solo «Preso» in verde (deciso da Alex). La «×» toglie le sue finche' non sono prese.
- Capo: linguetta «Materiale» in Lavori, `js/gest-materiale.js`. UNA lista per tutti i reparti. «Preso» / «Rimetti in lista»; toccando il nome si modifica o si elimina (Cestino). Allo studio e al noleggio non c'e'.
- Senza rete: `op_materiale_coda_v1`, ora vera; l'id di ogni riga nasce sul telefono, quindi mandata due volte = una riga.
- Avvisi (`avviso-squadra.js`): `manca` (righe mandate insieme = un avviso; «serve subito» suona anche di fila) e `preso` (di fila = un suono).
- Trovato e aggiustato: l'avviso «ha finito» portava a `#cantiere`, ma il gestionale non conosceva quell'indirizzo e apriva il Riepilogo (`_deepTab` in `js/gest-ingresso.js`).
- Sql: `sql/2026-12-23-manca-materiale.sql`.
- Trovato provando dal vivo (23 dic, dopo il push a062a0a): aprendo l'app DALL'AVVISO la pagina arriva prima dei lavori. «Manca materiale» diceva «Nessun cantiere» e «Cantiere» poteva dire «Questo lavoro non risulta tra i tuoi». Ora si aspettano i lavori (`daAprire` in `js/op-cantiere.js`, `opMateriale.cantieri()` chiamata da `loadLavori`). ⛔ Una pagina nuova aperta da un indirizzo va provata con la rete lenta (`lento:` nei banchi).

## 23 dic 2026, «Come ieri» (schema e foto approvati da Alex)
- Pulsante sotto «Segna la giornata», `js/op-come-ieri.js`: posto, lavoro e intera/mezza dell'ultimo giorno lavorato (massimo 7 giorni fa: «Come venerdì»), poi «Manda al capo». Va in `gest_giornate_proposte`, nessun sql. Foto e spese non si copiano. Due posti = tutti e due. «Cambia» corregge lì stesso.
- Non si vede se oggi c'è già (anche scartata: si corregge quella) o se l'ultima giornata è stata scartata. Prima di mandare si ricontrolla: se intanto l'ha scritta il capo non si raddoppia.
- Scritta dal capo: `gest_mie_giornate` dà solo il posto, il lavoro lo scrive l'operaio.
- Senza rete: `op_come_ieri_coda_v1`, col suo giorno; l'id nasce sul telefono.
- ⛔ Un pezzo nuovo sotto `#btn-rapido` nella casa: `op-casa.js` mette i riquadri dopo, e senza dirglielo il pezzo finisce sotto Emilia.
- Banco: `tools/banco-giornate-operaio/come-ieri.js`.

## 23 dic 2026, «Non lavoro» (schema e foto approvati da Alex)
- Ferie, permesso (anche mezza giornata), malattia. Operaio: riquadro nuovo nella prima pagina, `js/op-non-lavoro.js`; tocca i giorni, «Manda al capo», «Le mie richieste». La «×» toglie le sue finche' il capo non risponde.
- Capo: `js/gest-non-lavoro.js`, in Giornate. In alto «Non lavorano: rispondi» (Si' / No col perche' facoltativo), sotto «Il mese» «Chi non lavora» (ultime in cima, «togli» cancella davvero, niente Cestino). In Cantiere → Domani «Non lavora domani: …»; chi manca tutto il giorno esce da «Senza lavoro».
- Malattia: solo «Ho visto», mai «no» (deciso con Alex; lo ferma anche il database). Niente note e niente dettagli.
- ⛔ Tabella sua, `gest_non_lavoro` (`sql/2026-12-23-non-lavoro.sql`): non e' una giornata, chi conta ore e giorni non la vede, «Come ieri» nemmeno. L'operaio passa solo da `gest_nonlav_mie/_manda/_togli`.
- Un giorno gia' chiesto non si richiede; la malattia si', anche dentro le ferie. Dopo un «no» il giorno e' di nuovo libero.
- Avvisi (`avviso-squadra.js`): `non_lavoro` (al capo) e `non_lavoro_esito` (all'operaio, apre `?nonlavoro=1`). L'avviso della sera tace per chi quel giorno non lavora (chiesto o detto si'); quello delle 19 tace dopo il si' (malattia: subito). Con la mezza giornata suonano tutti e due.
- Senza rete: `op_nonlav_coda_v1`. «Come ieri» non si vede se oggi non si lavora.
- `tiCal`: nuovi `nonLavoro`, `bloccati`, `leggenda:false`, `festeSotto:false` e `tiCal.periodo(giorni)`.
- Trovato dal banco: mentre la richiesta partiva era gia' in coda, i suoi giorni risultavano «presi» e se il server diceva no si perdevano.
- NON messo nel noleggio. Banco: `tools/banco-giornate-operaio/non-lavoro.js` + `non-lavoro.sql`.
- Trovato rifacendo i banchi: se la rete tornava mentre «Come ieri» stava ancora riprovando, la giornata restava sul telefono fino alla riapertura dell'app. Ora i quattro pezzi con la coda (`op-cantiere`, `op-materiale`, `op-come-ieri`, `op-non-lavoro`) riprovano subito e poi ogni 10 secondi (`riprova`).

## 23 dic 2026, sera: le due Emilie sanno tutto questo
- Emilia operai (`emilia-operaio.mjs`): «Cantiere», «Manca materiale» (non allo studio), «Come ieri», «Non lavoro», il perché dello scarto, gli avvisi (anche delle 19), cosa parte da solo senza rete, «Password dimenticata?» (prima diceva che non c'era). Allo studio i nomi giusti: «Chat con lo studio», «Manda al titolare».
- Emilia del gestionale (`chat-gestionale.mjs`): stesse cose dal lato del capo, più come si dà l'app all'operaio (prima non lo sapeva). Attrezzo nuovo `lavori_della_squadra`: legge `gest_compiti` e `gest_materiale_manca`. Ferie e malattie non le legge: manda in «Giornate».
- Pulsanti «Vai a Cantiere» («Da fare» allo studio) e «Vai a Materiale» in chat (`VAI` in `js/gest-chat.js`).
- Manuale del sito (`lib/emilia-manuale.js`, riga «LE APP»): «Manda al capo», non «Manda al titolare», e dove si prende il link.
- Banchi: operai 153 domande, gestionale 124 + 26 vere, lette tutte; pannelli solo 6 domande sull'app (è cambiata una riga). `emilia-banco` rispenta.

## 24 dic 2026, «Segna la giornata» dentro «Le mie giornate» (foto approvate da Alex)
- Via il pulsante arancione dalla prima pagina. `js/op-oggi.js` monta la parte in alto di «Le mie giornate» SPOSTANDO i pezzi veri (`#tmb-card`, `#ci-btn`, `#rv-sotto`). `#btn-rapido` resta nella pagina, nascosto: dice chi puo' segnare.
- Doppioni tolti: schermata con Ore/Materiale/Nota/Spesa (il motore RV resta, ci passa il racconto), linguetta «Correggi», 4 strade per le spese → pagina «Spese e bolle» (`#op-p-spese`) con dentro la carta. In quelle due pagine niente «Scrivi» e «Parla».
- Calendario colorato e ore del mese in `js/op-giornate.js` (`mgCalendario`). Giorni e ore contano anche quelle che aspettano.
- «Giorno dimenticato»: lun-ven, niente feste, ultimi 14 giorni, solo dopo il primo giorno segnato. «Non c'era lavoro» resta sul telefono (`op_dimenticati_v1`).
- ⛔ L'elenco spese del PDF e' `#oh-sp-elenco`, nascosto in fondo a «Le mie giornate»: non toglierlo.
- Banco: `tools/banco-giornate-operaio/oggi.js`. Emilia operai aggiornata; banco delle domande rifatto la sera del 24 (138 domande diverse, lette tutte; vedi il LEGGIMI del banco), `emilia-banco` rispenta.
- Stesso giorno, Mezzi come nell'app del suo capo: `sql/2026-12-24-mezzi-scheda-completa.sql`, `tools/banco-mezzi-operaio.js`.
