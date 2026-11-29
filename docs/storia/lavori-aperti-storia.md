# LAVORI-APERTI — la storia per intero (fino al 29 nov 2026)

> Spostato da LAVORI-APERTI.md il 29 nov 2026 (sfoltimento). Le voci ancora aperte sono nel LAVORI-APERTI.md nuovo, una riga ciascuna.

# LAVORI APERTI — TrovaImpresa

Il quaderno dei lavori a metà. UN solo file, sempre questo.
Ogni sessione lo aggiorna alla fine: sposta le voci finite in FATTO, aggiunge quelle nuove.
Ogni voce ha: [da quando] cosa · dove · cosa manca.

Ultimo aggiornamento: 17 novembre 2026 — riassunto di ottobre e inizio novembre qui sotto. Le sezioni piu' giu' (dal 29 settembre in poi) sono STORIA: prima di riprenderne una, controllare qui se e' gia' chiusa.





## 🆕 28 NOVEMBRE 2026 — CONTROLLO FINALE DEL GIRO NUOVO (sessione 11, online 7622b33)

### ✅ FATTO E ONLINE — dettagli in CLAUDE.md, «SESSIONE 11»
- Lavoro doppio dalle Giornate, Report vecchio, «IVA esclusa» nei preventivi in forfettario, link della chat, richieste 400 all'apertura, «Dati dello studio», «Vale», «Fatto il …», casella delle note in Giornate.

### 🔴 DA FARE (proposte non fatte: prima le foto 1440 e 375, poi l'ok di Alex)
1. Lavoro nato da una giornata: «dove» = nome del cantiere (si legge due volte e conta come «con indirizzo»). Proposta: dove vuoto (`giorTrovaLavoro`).
2. Primi passi dell'Assistente: «Bravo, hai mandato il primo preventivo… quando il cliente lo accetta» anche con preventivo già accettato. Proposta: frase diversa se accettato (js/gest-primi-passi.js).
3. Calendario studio: pratica Finita, nel giorno del deposito resta «Depositata: …». Proposta: «Depositata (ora finita)».
4. Telefono: pulsanti «i» d'aiuto 28–30 px (`.ti-i`). Proposta: 40 px di area da toccare.
5. Pratica: scegliendo «Depositata» mettere da sola la data di deposito di oggi.
6. Chat: una domanda semplice ≈39.000 token (≈0,08 $). Da alleggerire il contesto mandato.
7. Preventivi vuoti in forfettario: la frase dice «totale con l'IVA».
8. Restano: app del collaboratore con un account vero di uno studio (serve una seconda email da Alex); Tasse per un geometra nuovo provata solo sul banco.

## 🆕 28 NOVEMBRE 2026 — IL GIRO DELLE RICHIESTE (cliente → impresa → cliente)

### ✅ FATTO E ONLINE (→922ba34←, collaudato dal vivo) — dettagli in CLAUDE.md, capitolo del 28 nov
- Email «arrivata» al cliente, «Rispondi a Mario» all'impresa (pannello e gestionale senza AI), pagina della richiesta del cliente (`/richiesta?t=`), altre imprese dopo 2 giorni, modulo «Fatti chiamare» tolto, inoltro a 5 imprese spento.

### 🔴 DA FARE / DA GUARDARE
1. Fra qualche giorno contare: richieste con risposta (risposta_at o messaggio impresa in chat) su richieste totali; quante email «2 giorni» partite; quanti clienti hanno aperto la pagina (letto=true sui messaggi dell'impresa).
2. Il riquadro «Avvisami» delle ricerche ha ancora il titolo «Sei un cliente e non hai trovato quello che cercavi?» (nell'anteprima era «Avvisami quando arriva»): chiedere ad Alex se cambiarlo (vale anche quando i risultati ci sono).
3. Pannello negozio: niente «Rispondi a Mario» (i negozi sono quasi zero e il modello negozio è da rifare).
4. Le richieste vecchie (prima del 28 nov) non ricevono né «arrivata» né «2 giorni»: voluto.
5. Tetto Resend: a regime ~3-4 email per richiesta.

## 🆕 16 NOVEMBRE 2026 — L'AI DEI PREZZI NEL COMPUTO

### ✅ FATTO
- Ricerca nel prezzario rifatta (parola intera, sinonimi, 3 letture), controllo di materiale e uso, registro delle ricerche per il fondatore. Online, commit 41d5d2d.
- Prova dal vivo sulle 36 righe: 22 proposti, 18 giusti, 1 sbagliato, 3 da guardare, 14 vuoti; 22 s e 20 s a giro.
- «La piu' vicina» per le righe vuote, il binario (due giri di AI in meno), grés/cartongesso/adduzione, banco a secco `banco-prezzario.mjs` (28 verdi).

### 🔴 DA FARE
1. Rifare la prova dal vivo sulle 36 righe DOPO la pubblicazione di «la piu' vicina» e del binario: quanti prezzi, quante vuote con la vicina giusta, quanti secondi.
2. «Preparazione con rasatura e stuccatura» prende la rasatura a gesso (A12.01.008) invece di quella per pitturare (A20.01.009): da guardare.
3. `banco-attrezzi.mjs` (5 rosse) e `banco-moduli.mjs` (6 rosse) scaduti dal 7 nov: da aggiornare.
4. `tools/banco-gestionale.js`: 4 rosse nel Noleggio a 360 px («Salva» coperto da «Installa» in movimenti, cauzioni, rendimento, documenti). Non toccato oggi.
5. Computo del professionista — FATTI e online (a8e8d38): ribasso che si salva da solo, riga quasi vuota tolta dal PDF, albo + firma + «Nome del tecnico che firma». RESTANO: spostare piu' lavorazioni insieme in un capitolo; IVA e quadro economico nel computo privato (prima capire con Alex cosa vuole vedere: di solito l'IVA sta nel preventivo). Non provati: importazione da Excel, lavori pubblici, SAL con dati, Duplica/Variante, telefono dal vivo.
6. Prezzi con l'AI, dopo la pubblicazione (877435e): 27 proposti su 36, 9 vuote tutte con la piu' vicina, 20 s e 15 s. Da sistemare: le «piu' vicine» lontane che si possono prendere (tramezzatura → muratura faccia a vista; quadro elettrico → quadro luminoso): farle solo leggere. Guaina liquida: sceglie la pedonabile (50,60) e c'e' anche la non pedonabile (13,23).
7. `banco-tre-ruoli.js` (17 rosse) e `banco-computo-ribasso-reparti.js` (8 rosse) scaduti: da aggiornare.

## 🆕 16 NOVEMBRE 2026 (sera) — «COMPUTO DA PREZZARE» PER IMPRESA E ARTIGIANO

### ✅ FATTO E ONLINE (→10f49d1←, provato dal vivo da impresa e da studio)
- Difetti 1–5: capitoli del geometra da Excel e PDF, calendario che avvisa, PDF pulito, «1.210,50 m²», piccoli.
- Punti 6–10: computo corto (Lavorazioni, Prezzi, Totale), scheda della lavorazione semplice, parole semplici, nome «Computo da prezzare», pulsanti dei prezzi senza doppioni.

### 🔴 DA FARE
1. Provare con un file VERO di un geometra (Excel e PDF).
2. Provare da artigiano dal vivo e dal telefono vero.
3. ✅ 17 nov: «SAL» → «acconto» e «variante» → «copia con le modifiche» per impresa e artigiano (studio e PDF uguali). Anche la finestra dell'avviso in `js/gest-fatture.js` (deciso da Alex il 17 nov): pronta nel clone, DA PUBBLICARE col prossimo push.
4. ✅ 16 nov: dopo il PDF il computo resta aperto (0d4432e).
5. ✅ 17 nov: `node tools/banco-gestionale.js app` rilanciato: ZERO difetti.

## 🆕 11 NOVEMBRE 2026 — LA REVISIONE DEL 10 NOV (lista di Alex, 21 punti)

### ✅ FATTO E ONLINE
- Parte 1, i 7 difetti (Parla, domanda prima di uscire, sconto, clienti della ricevuta, «professionista» sul telefono, zero grigio, «1 messaggio») + nome del saluto «Alex».
- Parte 2: punto 8 (pulizia dati, col conto), 9 (finestra nostra), 10 (3 pulsanti + Altro), 11 (Excel del noleggio nel ⋯), 13 (14 px).

- Parte 3 (11 nov, sera): 14 primi passi a 3 (cliente, preventivo, invio) · 15 spunta verde e X rossa (`tiSpunta`, anche bolle contro fatture, preventivo accettato, fattura emessa, giornate, rientro mezzo, app operaio) · 16 «Il tuo mese» in cima all'Assistente (+ colonna `gest_preventivi.accettato_il`) · 17 «Come ieri» in Giornate · 18 riga rossa bolle/fatture nell'Assistente.
- Parte 4: PDF veri (preventivo con sconto, ricevuta, Acquisti del mese) letti pagina per pagina; studio e Noleggio a 1920 senza errori. Nessun dato «PROVA» creato sul database vero (le prove sono state fatte sul finto Supabase): niente da togliere.
- Fatture sul telefono: i riquadri non escono piu' dallo schermo.

### 🔴 DA FARE
1. **Punto 12** — collaudo semplicita' (`docs/COLLAUDO-SEMPLICITA.md`): ancora la gran parte delle righe aperte. Ripartire da 3.3 Preventivi, sezione per sezione, spuntare solo il provato.
2. **Da provare con Alex**: la voce «Parla» dal telefono, e la foto di una bolla/fattura letta dall'AI sul sito vero (1 credito) → deve uscire la spunta verde o la X rossa.
3. App operaio: la domanda prima di uscire guarda i bottoni «Annulla»/«Indietro» per scritta: provarla su un modulo vero dell'operaio.

### ✅ FATTO DOPO (11 nov, sera)
- Noleggio: primi passi a 3 (mezzo, cliente, primo noleggio) con la barra — online →276f73d←. «Il tuo mese» NON messo nel Noleggio: le card del suo Riepilogo dicono gia' incassato del mese e mezzi fuori.
- Banchi dell'app operaio aggiornati (erano ciechi: cercavano `js/op-core.js`, che non c'e' piu'). `pezzi-core.js` adesso prende i pezzi `js/op-*.js` dalla pagina stessa, col `?v=`. Verdi: apertura reparti →17←, app operaio →46←, timbratura →20←, prima schermata →10← (i lavori stanno in «Lavori di adesso», il calendario dentro «Archivio»).

## 🆕 5 NOVEMBRE 2026 — DOVE SIAMO (riassunto di ottobre e inizio novembre)

### ✅ FATTO E ONLINE (le cose grosse, dal 20 ottobre al 5 novembre)
- **Gestionale con AI gratis per tutti** (1 nov): 30 crediti e 50 messaggi di chat al mese, via il piano a pagamento, si pagano solo i pacchetti. Via Premium/Free da pannelli, ricerche, admin e pagine.
- **La voce**: dettato in tutte le caselle lunghe (28 ott), «Parla» su ogni sezione del gestionale, nel noleggio e nell'app operaio (29 ott), racconto unico che si divide in giornate, spese, promemoria e note (3 nov), correzione automatica del testo (3 nov).
- **Giornate di cantiere** (3 nov): il capo detta per tutti, PDF del mese, «Le mie giornate» per l'operaio, costo dei cantieri e avviso «stai andando in perdita» dall'80%.
- **La domanda della sera** (3 nov): notifica del telefono «Com'e' andata oggi?». Tabelle `app_chiavi_push` e `gest_avvisi_sera` create il 5 nov sera (migrazione `gest_avviso_sera_5nov2026`).
- **Caselle rosse e verdi** («Via libera» in fondo, avvisa e non blocca): gestionale imprese (1 nov, 17 moduli, motore in `js/gest-ai-moduli.js`), noleggio (1 nov, `js/caselle-controllo.js`), **app operaio (5 nov, `js/caselle-operaio.js`)**. ⛔ E' FATTO DAPPERTUTTO: non riproporlo.
- **Capitolato**: piu' capitolati per preventivo, 10 modelli, foto, firma col dito, controllo AI, versioni con Vedi/Ripristina, controllo rosso/verde.
- **Invia al cliente** (1 nov): link, WhatsApp, email, QR, firma col dito per preventivo e capitolato (`preventivo-cliente.html`).
- **Fatture ricevute dai fornitori** (16 ott) con Openapi: costruite e provate solo in prova.
- **Lavoro Edilizia** (24-25 ott): offerte di lavoro e subappalti in una pagina come il Forum (`lavoro-edilizia.html`). Dal 5 nov c'e' anche la **card nei 3 pannelli** (`js/lavoro-card.js`), sotto «Il tuo gestionale», e il Forum e' sceso li' sotto con lei.
- **Avvisi ai clienti** (27 ott): il cliente si iscrive e riceve un'email quando entra un'impresa nella sua citta'.
- **AdSense e Google** (4 nov): tolte le 1.513 pagine mestiere-citta' vuote, pagine citta' senza imprese in noindex, pagine mestiere rigenerate ogni notte.
- **Bollino «Ci trovi su TrovaImpresa»** (3 nov, rifatto il 5 nov): riquadro piccolo in basso a destra nei 3 pannelli, non piu' finestra al centro.
- **trovaimpresa.it** rimanda a trovaimpresa.com (301, 5 nov).
- **Account del fondatore**: dal 2-3 nov si entra con **info@trovaimpresa.com** (era pintoalessio@icloud.com, stesso account e stessi dati). L'account pintoalessio@hotmail.it e' quello di PROVA.

### 🔴 DA FARE
1. **Fattura elettronica allo SDI in produzione** — costruita e provata in prova. Aspetta Alex: la accende quando tante imprese useranno il gestionale (decisione del 16 ott).
2. **Fatture ricevute dal vivo** — mai provate contro Openapi vero.
3. **Firma con codice SMS (Openapi, EU-SES)** — COSTRUITA l'8 nov 2026 (vedi CLAUDE.md, «8 NOVEMBRE 2026 — LA FIRMA CON CODICE SMS»). Manca: la chiave Openapi su Netlify (`OPENAPI_FIRMA_TOKEN` + `OPENAPI_FIRMA_URL`), la prova vera in sandbox (dove cade la firma nella pagina), poi la chiave vera.
4. **Lavoro Edilizia vuoto** — 0 offerte di lavoro, 35 subappalti (5 nov). Idea: email alle imprese iscritte per invitarle a pubblicare un'offerta gratis.
5. **Il quaderno** — da tenere aggiornato a fine sessione (questa sezione).

### ⛔ LEZIONI DEL 5 NOVEMBRE
- **Il controllo del fondatore (`js/fondatore.js`, `PROVE`) vede solo le tabelle che l'utente puo' leggere.** Una tabella chiusa apposta (es. `app_chiavi_push`, chiave privata) risulta sempre «mancante»: va tolta da `PROVE` con un commento, MAI aperta agli utenti per far tacere l'avviso.
- **Prima di proporre un lavoro, guardare il codice**: le caselle rosse/verdi erano gia' fatte in 3 gestionali su 4.
- **Dopo il push non lasciare Alex ad aspettare**: niente «ti scrivo fra 2 minuti»; si controlla Netlify e il sito e si risponde una volta sola.

---

## 🆕 IL 29 SETTEMBRE — LA FATTURA ALLO SDI CON UN CLIC (DA FINIRE E COLLAUDARE, DOMANI POMERIGGIO)

Alex: «lo facciamo domani, mettilo in programmi… dobbiamo finire il lavoro, completarlo e collaudarlo: lasciato a metà non serve a niente».

**Fatto e pubblicato (solo in PROVA):**
- Openapi (account info@trovaimpresa.com), sandbox attiva, partita IVA di Alex registrata da sola alla prima fattura. Chiave sandbox su Netlify: `OPENAPI_SDI_TOKEN` (segreta) e `OPENAPI_SDI_URL=https://test.sdi.openapi.it`.
- `netlify/functions/sdi.js` (azioni: ambiente, invia, stato; tabella `gest_fatture` o `nol_fatture`), `sdi-notifica.js` (Openapi ci avvisa quando lo SDI risponde), `js/gest-sdi.js` (gestionale), `js/nol-sdi.js` (noleggio, costruttore XML suo).
- Database: colonne `sdi_*` su `gest_fatture` e `nol_fatture` (le scrive solo il server, trigger `gest_fatture_sdi_blocco`), tabella `gest_sdi_anagrafiche`.
- Prova: fattura n. 12 (reparto «Prova Tasse e fisco») → Openapi dice `sent`, lo SDI le ha dato il file n. 61197249743. La prova NON simula l'esito (consegnata/scartata). Nel noleggio c'è la fattura di prova n. 1 (Edil Rossi Srl).
- Privacy: Openapi aggiunta tra i fornitori (sezione 4).

**Per FINIRLA (in quest'ordine):**
1. File XML nel validatore gratuito dell'Agenzia delle Entrate — gestionale E noleggio. Dal cloud non si raggiunge: lo fa Alex a clic.
2. Openapi: chiave **Produzione** (Autenticazione → Lista Token Produzione → Nuovo token, scope «Fatturazione Elettronica SDI») + piccola ricarica (~10 €). Prezzo: 0,07 € a fattura inviata.
3. Netlify: cambiare `OPENAPI_SDI_TOKEN` (chiave nuova) e `OPENAPI_SDI_URL=https://sdi.openapi.it`. La striscia «PROVA» sparisce da sola.
4. Condizioni del servizio: una riga sull'invio allo SDI fatto per conto dell'impresa.
5. COLLAUDO con UNA fattura vera e l'esito (consegnata / scartata), poi «Aggiorna lo stato».

**Limiti noti:** noleggio con IVA a 0% non parte (serve il codice reverse charge N6.x); il bollo nel noleggio non c'è; ambiente test/prod si legge dalla variabile, non dal database.

**Fatto la sera del 29 settembre (online e provato dal vivo):**
- TELEFONO/cantiere: menu con aiuti affiancati, piede delle finestre compatto, barra «Lavori», «i» da dito, Noleggio installabile.
- PULIZIA DEL CODICE, passo 1: il codice che stava DENTRO le pagine e' uscito, identico riga per riga, in `js/gest-core.js` (gestionale, pagina da 787 a 57 KB), `js/nol-core.js` (noleggio, da 483 a 79 KB), `js/op-core.js` (agenda operaio). `tools/controllo-push.js` e i banchi di prova sono stati adattati a leggerli. ⚠️ Nel commento in cima a questi file NON scrivere il tag di chiusura dello script: se si rimette il codice dentro la pagina (i banchi lo fanno) chiude lo script a meta'.
- MENU CORTO: ora parte SEMPRE corto (prima si ricordava «aperto» per sempre nel browser).
- «Tasse e fisco»: online e visibile per tutti e 3 i ruoli; il Noleggio ha il suo pulsante che porta li'.

**IN CORSO (iniziata il 30 set) — PULIZIA DEL CODICE, passo 2 (deciso con Alex il 29 set):** `js/gest-core.js` e' ancora UN file da ~749 KB. Va DIVISO in pezzi piccoli (per esempio menu e reparti · clienti · preventivi · lavori · finestre), UN pezzo alla volta, con banchi e collaudo dal vivo dopo ogni pezzo: alcune parti si chiamano fra loro. Lo scopo, detto da Alex: ogni modifica deve toccare un pezzo solo, senza dover rileggere tutto. Poi lo stesso per `js/nol-core.js` (~404 KB) e `js/op-core.js` (~105 KB). Il CSS resta a strati: rischio alto, guadagno basso (deciso).
- **STATO 30 set 2026 — pezzi fatti: →17← su →17← (gest-core.js finito: non esiste piu', l'ultimo pezzo e' gest-avvio.js).** Mappa approvata da Alex (righe di `gest-core.js` del 30 set, →12.657←): 1 `gest-base` →1-421← · 2 `gest-reparti` →422-1251← · 3 `gest-ingresso` →1252-1842← · 4 `gest-ai-moduli` →1843-3411← · 5 `gest-riepilogo-schede` →3412-3986← · 6 `gest-schede-clienti` →3987-4805← · 7 `gest-carte-documenti` →4806-5415← · 8 `gest-richieste-chat` →5416-6041← · 9 `gest-scadenze-pratiche` →6042-6983← · 10 `gest-commercialista` →6984-7418← · 11 `gest-elimina-reparto` →7419-8084← · 12 `gest-ore-spese` →8085-9228← · 13 `gest-preventivi` →9229-10132← · 14 `gest-cestino` →10133-11291← · 15 `gest-ricerca` →11292-11563← · 16 `gest-finestre-eventi` →11564-12571← (comincia con la tabella sezioni spostata, vedi lezione 2) · 17 `gest-avvio` →12572-12657←. (Numeri del vecchio file DOPO lo spostamento della tabella: da →3471← a →11613← sono →50← in meno di quelli scritti all'inizio.) Si stacca sempre il pezzo in CIMA a `gest-core.js` (che si accorcia); l'ultimo a restare sara' l'avvio.
  - **FATTO: pezzo 1 `js/gest-base.js`** (tag script messo subito prima di `gest-core.js`). Identita' byte per byte verde, `node --check` verde. Banchi prima/dopo uguali: conti →34← verdi/→0← rosse, app operaio →46←/→0←, sabotaggi visti →8← su →8←, ribasso reparti →25←/→8← (le →8← rosse sono gia' cosi' fuori dal browser vero, per `mpLayer`), apertura reparti →17←/→0←.
  - **FATTO: pezzo 2 `js/gest-reparti.js`** (righe →422-1251← del vecchio file, →830← righe; tag subito prima di `gest-core.js`, dopo `gest-base.js`). Identita' byte per byte verde, sintassi verde, banchi uguali a prima (conti →34←/→0←, operaio →46←/→0←, sabotaggi →8← su →8←, ribasso →25←/→8←, apertura →17←/→0←).
  - **FATTO: pezzo 3 `js/gest-ingresso.js`** (righe →1252-1842← del vecchio file, →591← righe: traduttore delle parole e schermata d'ingresso). Identita' verde, sintassi verde, banchi uguali a prima. Collaudato dal vivo (impresa, artigiano, studio) per i pezzi 1 e 2.
  - **FATTO: pezzo 4 `js/gest-ai-moduli.js`** (righe →1843-3411← del vecchio file, →1.569← righe: striscia AI, AI dentro i moduli, controllore, lettore, regole, il filo). Tutto in UN pezzo per le due dipendenze all'avvio (vedi lezione). Identita' verde, sintassi verde, banchi uguali a prima, pagina caricata in browser vero dal banco ribasso (→25←/→8← come prima). Pezzi 1-3 collaudati dal vivo.
  - **FATTO: pezzo 5 `js/gest-riepilogo-schede.js`** (righe →3412-4036← del vecchio file, →625← righe: ridisegno delle sezioni, contatori del menu, schede del Riepilogo). Rifatto il 30 set sera dopo il difetto della tabella sezioni (vedi LEZIONE 2): identita' verde contro il riferimento con il blocco spostato, banco avvio →12← verdi. Pezzi 1-4 collaudati dal vivo.
  - **FATTO: pezzo 6 `js/gest-schede-clienti.js`** (righe →3987-4805← del riferimento, →819← righe). Identita' verde, banco avvio →12← verdi, conti →34← verdi, sabotaggi →8← su →8←. Collaudato dal vivo (impresa, studio, artigiano): ok.
  - **FATTO: pezzo 7 `js/gest-carte-documenti.js`** (righe →4806-5415← del riferimento, →610← righe). Identita' verde, banco avvio →12← verdi, conti →34← verdi, sabotaggi →8← su →8←. Collaudato dal vivo (impresa, studio, artigiano): ok.
  - **FATTO: pezzo 8 `js/gest-richieste-chat.js`** (righe →5416-6041← del riferimento, →626← righe). Identita' verde, banco avvio →12← verdi, conti →34← verdi, sabotaggi →8← su →8←. Collaudato dal vivo (impresa, studio, artigiano): ok.
  - **FATTO: pezzo 9 `js/gest-scadenze-pratiche.js`** (righe →6042-6983← del riferimento, →942← righe). Identita' verde, banco avvio →12← verdi, conti →34← verdi, sabotaggi →8← su →8←. Collaudato dal vivo (impresa, studio, artigiano): ok.
  - **FATTO: pezzo 10 `js/gest-commercialista.js`** (righe →6984-7418← del riferimento, →435← righe). Identita' verde, banco avvio →12← verdi, conti →34← verdi, sabotaggi →8← su →8←. Collaudato dal vivo (impresa, studio, artigiano): ok.
  - **FATTO: pezzo 11 `js/gest-elimina-reparto.js`** (righe →7419-8084← del riferimento, →666← righe). Identita' verde, banco avvio →12← verdi, conti →34← verdi, sabotaggi →8← su →8←. Collaudato dal vivo (impresa, studio, artigiano): ok.
  - **FATTO: pezzo 12 `js/gest-ore-spese.js`** (righe →8085-9228← del riferimento, →1144← righe). Identita' verde, banco avvio →12← verdi, conti →34← verdi, sabotaggi →8← su →8←. Collaudato dal vivo (impresa, studio, artigiano): ok.
  - **FATTO: pezzo 13 `js/gest-preventivi.js`** (righe →9229-10132← del riferimento, →904← righe). Identita' verde, banco avvio →12← verdi, conti →34← verdi, sabotaggi →8← su →8←. Collaudato dal vivo (impresa, studio, artigiano): ok.
  - **FATTO: pezzo 14 `js/gest-cestino.js`** (righe →10133-11291← del riferimento, →1159← righe). Identita' verde, banco avvio →12← verdi, conti →34← verdi, sabotaggi →8← su →8←. Collaudato dal vivo (impresa, studio, artigiano): ok.
  - **FATTO: pezzo 15 `js/gest-ricerca.js`** (righe →11292-11563← del riferimento, →272← righe). Identita' verde, banco avvio →12← verdi, conti →34← verdi, sabotaggi →8← su →8←. Collaudato dal vivo (impresa, studio, artigiano): ok. DIFETTO VECCHIO TROVATO (non toccato, non c'entra con la divisione): nella ricerca in alto, se scrivi subito dopo aver cliccato la casella mentre i dati si stanno ancora caricando, la tendina esce vuota (in `ctRicarica` il secondo giro esce subito con «null» e `ctDisegna` non ha dati). Da sistemare a parte, dopo la divisione.
  - **FATTO: pezzo 16 `js/gest-finestre-eventi.js`** (righe →11564-12571← del riferimento, →1008← righe; comincia con la tabella sezioni spostata). Identita' verde, banco avvio →12← verdi (con auth a 0 e a 700 ms), conti →34← verdi, sabotaggi →8← su →8←. Collaudato dal vivo (impresa, studio, artigiano): ok, anche la tabella sezioni e il tasto Invio.
  - **FATTO: pezzo 17 `js/gest-avvio.js`** (righe →12572-12657← del riferimento, →87← righe: l'avvio). Il vecchio `js/gest-core.js` e' stato RINOMINATO in `gest-avvio.js` (rimasto solo lui) e cancellato con `git rm`. Identita' verde su tutti i →17← pezzi messi in fila (→750.498← byte = riferimento), banco avvio →12← verdi, conti →34← verdi, sabotaggi →8← su →8←. Nei banchi la voce `js/gest-core.js` dei sabotaggi vuol dire «il pezzo che contiene la riga da rompere» (nome finto, lasciato cosi'). Collaudato dal vivo: ok (`nol-core.js` online →404←, →20← pezzi in ordine, nomi presenti, tutte le →19← schede del menu si aprono, «+ Nuovo» di mezzi/clienti/noleggi/prodotti apre la scheda, nessun errore). DIVISIONE FINITA: gestionale →17←, operaio →8←, noleggio →20← pezzi. PROSSIMO: `nol-core.js` e `op-core.js` (prima studio e proposta).
  - **2a PARTE (1 ott 2026): `op-core.js` e `nol-core.js` — approvata da Alex («togli la scatola, fai entrambi»).**
    - **APP OPERAIO `op-core.js`** (→2100← righe, niente scatola): mappa in →8← pezzi (numeri del riferimento `orig2`, dove il blocco «avvio» e' spostato in fondo): 1 `op-base` →1-268← · 2 `op-agenda-giorno` →269-627← · 3 `op-spese-foto` →628-853← · 4 `op-rapido-voce` →854-1422← · 5 `op-rapportini` →1423-1764← · 6 `op-salvataggio-lavoro` →1765-1830← · 7 `op-timbratura` →1831-2058← · 8 `op-avvio` →2059-fine←. Il pezzo che resta in coda si rinomina `op-avvio.js` (come gest-avvio).
    - **LEZIONE 3 (async al caricamento): in `op-core.js` le righe «avvio» (→269-277← originali: `sb.auth.getSession().then(boot)` e `onAuthStateChange`) partono da sole APPENA la pagina finisce di leggere UN pezzo, non l'ultimo.** Con il file unico `boot` partiva dopo TUTTO il codice; con i pezzi partirebbe dopo il primo, quando le funzioni dei pezzi sotto non ci sono ancora. Percio' quel blocco e' stato SPOSTATO IN FONDO (ultimo pezzo), come la tabella sezioni del gestionale. Regola per ogni pezzo: cercare chiamate asincrone al caricamento (`.then`, `setTimeout`, `addEventListener` su cose che partono subito, `fetch`) e portarle in fondo.
    - Vincolo di caricamento unico trovato: righe →24-37← insieme (`let selDate=ymd(...)` usa `ymd`, che sta →13← righe sotto): stanno nel pezzo 1.
    - **Banchi dell'operaio:** `operatore/banco-app-operaio.js` (→46/0←, sabota →43/3←), `banco-timbratura.js` (→20/0←, sabota →19/1←), `banco-prima-schermata.js` (→10/0←) ora rimettono i pezzi dentro la pagina con `pezzi-core.js` (`rientra(html, radice, 'op')`). NUOVO `pezzi/banco-avvio-op.js` (+ `nomi-op.json` con i →126← nomi del codice originale): apre l'app operaio in →5← modi (senza accesso, con accesso subito/dopo 700 ms, operaio dentro con →2← lavori) e confronta l'«impronta» con quella di PRIMA (`/home/claude/op-impronta-prima.json`): provato che diventa ROSSO se manca un pezzo.
    - **FATTO op 1 `js/op-base.js`** (righe →1-268←) · collaudato dal vivo (pagina operaio vera, →126← nomi presenti, nessun errore di codice, agenda di «david» si apre).
    - **FATTO op 2 `js/op-agenda-giorno.js`** (righe →269-627← del riferimento, →359← righe: avvio/`boot`, caricamenti, fatture, calendario, lista del giorno). Identita' verde, avvio operaio →5← verdi, impronta uguale, banchi operaio →46/0←, timbratura →20/0←, schermata →10/0←. Collaudato dal vivo (pagina operaio vera, →126← nomi, calendario e Scadenze si aprono, nessun errore).
    - **FATTO op 3 `js/op-spese-foto.js`** (righe →628-853← del riferimento, →226← righe: spese segnate da lui, foto, video, carta aziendale). Identita' verde, banchi uguali a prima. Collaudato dal vivo: ok.
    - **FATTO op 4 `js/op-rapido-voce.js`** (righe →854-1422← del riferimento, →569← righe: «+ Rapido» a tre tocchi e «La voce»). Identita' verde, avvio operaio →5← verdi, impronta uguale, banchi operaio →46/0←, timbratura →20/0←, schermata →10/0← (il bottone chiama ancora `rvApri`). Collaudato dal vivo: ok (finestra «+ Rapido» si apre e chiude, →126← nomi, nessun errore).
    - **FATTO op 5 `js/op-rapportini.js`** (righe →1423-1764← del riferimento, →342← righe: rapportini). Identita' verde, avvio operaio →5← verdi, impronta uguale, banchi operaio →46/0←, timbratura →20/0←, schermata →10/0←, controllo-push uguale. Collaudato dal vivo: ok (→6← tag op-*, funzioni presenti, schermata si disegna, nessun errore).
    - **FATTO op 6 `js/op-salvataggio-lavoro.js`** (righe →1765-1830← del riferimento, →66← righe: salvataggio del lavoro). Identita' verde, avvio operaio →5← verdi, impronta uguale, banchi operaio →46/0←, timbratura →20/0←, schermata →10/0←, controllo-push uguale. Collaudato dal vivo: ok (→7← tag op-*, funzioni presenti, nessun errore).
    - **FATTO op 7 `js/op-timbratura.js`** (righe →1831-2058← del riferimento, →229← righe: timbratura entrata/uscita). Identita' verde, avvio operaio →5← verdi, impronta uguale, banchi operaio →46/0←, timbratura →20/0←, schermata →10/0←, controllo-push uguale. Collaudato dal vivo: ok (→8← tag op-*, scheda Timbratura visibile, funzioni presenti, nessun errore).
    - **FATTO op 8 `js/op-avvio.js`** (resto di `op-core.js`, ultimo pezzo, quello che parte per ultimo; `js/op-core.js` non esiste piu'). Identita' verde sul riferimento (→105298← byte), avvio operaio →5← verdi, impronta uguale, banchi operaio →46/0←, timbratura →20/0←, schermata →10/0←, controllo-push uguale. App operaio finita in →8← pezzi. Collaudato dal vivo: ok (`op-core.js` online →404←, →8← tag op-*, `+ Rapido` apre la finestra, icone nuove applicate, nessun errore). APP OPERAIO FINITA.

  - **3a PARTE (1 ott 2026): `js/nol-core.js` (noleggio, →6688← righe).** Decisione di Alex: si toglie la «scatola» (prima riga `(function(){` e ultima `})();`): unica differenza voluta = i nomi diventano globali (controllati →397← nomi, nessun conflitto). Riferimento `/home/claude/lav/nol/orig2.js` (→6687← righe: senza scatola e col blocco `if(sb){ onAuthStateChange… getSession().then… }` spostato in fondo, nell'ultimo pezzo, per la LEZIONE 3). Vincolo di caricamento: le righe →5120← e →5130← (`addEventListener("click",renderCal)` e `renderCal`) devono stare nello stesso pezzo. Mappa (numerazione orig2): 1 `nol-base` →1-290← · 2 `nol-navigazione-riepilogo` →291-593← · 3 `nol-numeri-conto-mezzi` →594-1051← · 4 `nol-card-righe-stampa` →1052-1465← · 5 `nol-schede` →1466-2107← · 6 `nol-cauzione-contratti` →2108-2603← · 7 `nol-verbale-rendimento` →2604-3032← · 8 `nol-fatture` →3033-3418← · 9 `nol-firme-documenti` →3419-3805← · 10 `nol-salva-noleggio` →3806-4061← · 11 `nol-lavori-fatture-pdf` →4062-4334← · 12 `nol-cestino` →4335-4490← · 13 `nol-media-documenti` →4491-4860← · 14 `nol-registratore-calendario` →4861-5167← · 15 `nol-giornata-squadra-promemoria` →5168-5580← · 16 `nol-moduli-azienda-agenda` →5581-5991← · 17 `nol-pannello-azioni` →5992-6215← · 18 `nol-supporto` →6216-6435← · 19 `nol-listini-barre` →6436-6654← · 20 `nol-avvio` →6655-6687←. L'ultimo pezzo `nol-avvio` e' quello che resta e si rinomina come per gest/op (`git rm -f js/nol-core.js`).

    - **FATTO nol 1-20 (tutto insieme, UN solo push, su richiesta di Alex 1 ott 2026): `js/nol-*.js` →20← pezzi, scatola tolta, `js/nol-core.js` non esiste piu'.** Identita' verde sul riferimento (→404681← byte). Banco nuovo `pezzi/banco-avvio-nol.js` (+ `nomi-nol.json`, →397← nomi): →5← scenari verdi, impronta (errori, riepilogo, ogni scheda aperta + «+ Nuovo») UGUALE a prima; prova del metro (blocco login rimesso nel pezzo 1) → →3← rosse su →5←. `banco-apertura-reparti` →17/0← (sabotaggio →7← rosse), `prova-nol` verde, ordine tag ok, controllo-push uguale. Collaudato dal vivo: ok (`nol-core.js` online →404←, →20← pezzi in ordine, nomi presenti, tutte le →19← schede del menu si aprono, «+ Nuovo» di mezzi/clienti/noleggi/prodotti apre la scheda, nessun errore). DIVISIONE FINITA: gestionale →17←, operaio →8←, noleggio →20← pezzi.
    - **NOLEGGIO `nol-core.js`** (→6688← righe, TUTTO dentro `(function(){ ... })();`): decisione di Alex: si TOGLIE LA SCATOLA (prima riga `(function(){` e ultima `})();`). Controllato prima: →397← nomi di primo livello (→258← funzioni/var + →139← const/let), nessuno uguale a un nome del browser, nessuno uguale a quelli degli altri file della pagina (gli altri sono a loro volta dentro scatole), nessun `return`/`this`/`arguments` al primo livello, niente direttiva `use strict`. `nol-sdi.js` ha suo `esc` e `toast` privati: non si confondono. Unica differenza di comportamento voluta: i nomi diventano visibili a tutta la pagina.
  - **⚠️ LEZIONE 2 (30 set sera, costata un difetto ONLINE per qualche minuto):** `RENDER_TAB` (tabella delle sezioni, vecchie righe →3421-3470←) cerca per NOME, con `window[nome]`, →26← funzioni `render…` AL CARICAMENTO. Con un file solo le funzioni di sotto esistevano gia'; con file separati no: ogni reparto mostrava la barra rossa «Una parte del gestionale non si e' caricata» e la sezione Lavori restava vuota. L'ho trovato dal collaudo dal vivo, NON dai banchi. **Soluzione:** quel blocco (→50← righe) e' stato SPOSTATO in cima al pezzo 16, dopo tutte le funzioni. Il vecchio file di riferimento per la prova di identita' e' quindi il vecchio `gest-core.js` con quel blocco spostato subito prima di «INVIO E BARRA SPAZIATRICE» (stesse righe, stesso contenuto, solo posizione). **Regola per i prossimi pezzi:** prima di ogni taglio cercare nel codice eseguito al caricamento tutto cio' che cerca per NOME (`window[...]`, `eval`, `new Function`, `typeof x` su funzioni di sotto). Trovato con `/home/claude/w/dyn.js`: dopo il blocco RENDER_TAB non ce ne sono altri.
  - **Nuovo banco:** `prove-claude/banchi-fissi/pezzi/banco-avvio.js` (browser vero, database finto): barra rossa, `_pezziMancanti`, menu, errori. Sul pezzo 5 sbagliato dava →6← rosse, su quello corretto →12← verdi e →0← rosse. Da far girare a OGNI pezzo.
  - **⚠️ LEZIONE (non ripeterla):** in un file solo una `function` scritta in fondo si puo' usare in cima; fra file diversi NO. Due punti lo fanno all'avvio: la riga →1984← (usa `aiRiempiPreventivo`, riga →2210←) e la riga →2355← (usa 13 funzioni `ctrRegole…`, righe →2435-2917←). Per questo il pezzo 4 (righe →1843-3411←) NON si divide.
  - **Dove si aggiunge un pezzo nuovo (2 posti, una riga ciascuno, stesso ordine dei tag script):** `prove-claude/banchi-fissi/pezzi-core.js` (elenco `PEZZI`, lo leggono tutti i banchi e `gira-conti.sh`) e `tools/controllo-push.js` (elenco `PEZZI_GEST_CORE`: regola dei 13 px, testi con nomi SQL, finestrelle). Piu' il tag script in `gestionale-app.html`.
  - Il banco `banco-apertura-reparti.js` era gia' CIECO dal 29 set (cercava `_rientroDaGestionale` nella pagina): ora legge anche i pezzi. La shell del PC non parte (Windows del 8 set): si lavora con `device_stage_files` / `device_commit_files`.
- Banco `banco-app-operaio.js`: →6← prove rosse gia' PRIMA della pulizia (cerca ancora `gestionale-negozio.html`, che non esiste piu': il negozio e' un ruolo dentro `gestionale-app.html`). Da riallineare.

---

## 🆕 IL 18–19 SETTEMBRE — GLI →8← BUCHI DEL GESTIONALE E IL CONTROLLO DEL DATABASE

### ✅ FATTO, PUBBLICATO E PROVATO DAL VIVO

**Gli →8← avvisi che dicevano «c'e' un problema» senza dire dove.** Tutti e
otto chiusi. Il filo era uno solo: *ogni messaggio che dice «c'e' qualcosa»
deve dire DOVE, e portarci*. Il dettaglio sta in `CLAUDE.md`, sezione
«18–19 SETTEMBRE 2026».

**L'apertura del gestionale: da →16,8← a →1,5← secondi.** `js/cestino.js`
faceva →28← domande di prova a ogni apertura, per ogni iscritto. Adesso se le
ricorda per →30← giorni.

**Il controllo degli aggiornamenti del database.** Due reti:
- `js/fondatore.js` (`PROVE`): →149← controlli su →37← file sql, **una sola
  domanda**, solo per Alex. Barra rossa se manca qualcosa.
- `tools/controllo-push.js` **punto 8**: ferma il push se un file sql non e'
  in elenco. Provato: →4← casi su →4←.
- Funzione `gest_schema_mancanti` **gia' attiva su Supabase**
  (`sql/controllo-aggiornamenti.sql`). Risultato del →19← set: **zero mancanti**.

### 🔴 DA FINIRE — quello che resta aperto

**1. Le altre tre facce non hanno il loro elenco.** `PROVE` copre solo il
gestionale imprese/artigiani/professionisti. **Noleggio, negozio e operatore**
hanno i loro file sql e nessuno controlla che siano stati eseguiti. Il punto 8
di `controllo-push.js` li ignora apposta (`FILE_CHE_NOMINANO_SQL`): aggiungerli
adesso fermerebbe il push per cose che nessuno ha promesso di controllare.
→ Da fare: stesso lavoro, un elenco per ognuna.

**2. Il collaudo dal vivo non e' mai stato fatto su impresa e professionista.**
Gli otto buchi sono stati provati nel gestionale **artigiano** (reparti
«giardiniere» e «progetto casa»). Il codice e' lo stesso file per tutte e tre
le facce, ma `?vedi=impresa` e `?vedi=professionista` cambiano le etichette:
i pannelli nuovi (SAL, Cestino) andrebbero riletti con quegli occhi.

**3. Resta in giro un computo di prova.** `PROVA CLAUDE 18set`, nel reparto
**giardiniere**. Da buttare quando Alex vuole.

### ⚖️ DA DECIDERE — tocca ad Alex

**Gli altri →3← `alert()` dell'eliminazione reparto** (`gestionale-app.html`,
righe ~8042, ~8049, ~8075). Dicono «non ho toccato niente»: non c'e' nessun
elenco da perdere, quindi un OK va benissimo. Lasciati apposta. Se si vuole
l'uniformita' si trasformano in pannelli come il quarto, ma non e' un difetto.

---

## 🆕 IL 19 SETTEMBRE (mattina) — BING, LA PAGINA CHE VENDE, E IL PANNELLO CHE NON SI AGGIORNAVA

### ✅ FATTO E PUBBLICATO

**1. Bing (IndexNow)** — `tools/indexnow.js` + la chiave
`c670fbe9c5c6a2205488dd36e94bd040.txt` nella radice (aggiunta a
`PUBBLICI_APPOSTA` in `tools/controllo-push.js`, se no il push si blocca).
Mandati **→2133←** indirizzi, tutti accettati. Si rilancia quando serve:
`node tools/indexnow.js` (solo gestionale) o `--tutte`.
⚠️ **Non vale per Google**, che non usa IndexNow: serve per Bing, e quindi
per Copilot e DuckDuckGo che pescano dal suo elenco.
🆕 **6 nov 2026 — adesso parte DA SOLO a ogni pubblicazione.**
`tools/indexnow-lista.js` (nel build, dopo il controllo) scrive le pagine
cambiate che stanno in sitemap + gli indirizzi comparsi/spariti dalle
sitemap; `netlify/functions/deploy-succeeded.js` le manda a Bing quando la
pubblicazione è online. Registro: Netlify → Logs → Functions →
deploy-succeeded (righe `[indexnow]`). Lo strumento a mano resta per i
casi speciali (`--tutte`). Lo stesso giorno Bing Webmaster Tools è stato
ricollegato con info@trovaimpresa.com (prima passava dall'account Google
della moglie e si era scollegato).

**2. `/info-premium` chiusa** — era il doppione di `/gestionale`: due pagine
che vendevano la stessa cosa e si rubavano la forza su Google. Adesso
rinvio **301** verso `/gestionale` (`netlify.toml`, cerca «SI CHIUDE
/info-premium»), **→5←** link interni spostati (pannello impresa, galleria
video, pubblicita'), tolta da `sitemap.xml`. Il file resta spento, con
`noindex` e il canonical su `/gestionale`. Verificato dal vivo.

**3. La barra in cima a `/gestionale`** — diceva Home / Prezzi / Iscriviti:
il logo e «Home» portavano al **marketplace**, «Prezzi» e «Iscriviti»
cadevano nello stesso punto a →130← pixel di distanza, e un «Accedi» non
c'era proprio. Adesso: logo su `/gestionale`, **Cosa fa** · **Quanto costa** ·
**Visita il sito TrovaImpresa** · **🔒 Accedi al sito TrovaImpresa** ·
**🔒 Accedi al gestionale**. I due bottoni hanno il colore del sito
(`.nav-login`) e due azzurri diversi. Sul telefono restano «Quanto costa» e
«Accedi».

**4. Il pannello admin non dipende piu' da chi e' collegato in Chrome** —
vedi la trappola n.2 in `CLAUDE.md`. Nuovo helper `adminLista()` in
`admin.html`. Collaudato: **→6← prove su →6←**, con controprova sulla
versione vecchia (→0← imprese).

### ✅ FATTO, DA PUBBLICARE
**Le →7← fasce nuove su `/gestionale`** al posto delle →6← card piccole.
Scritte leggendo il codice vero: computo metrico (le misure, «si detrae»),
analisi prezzi (spese generali e utile, ribasso, oneri sicurezza fuori),
SAL (quantita' progressive, ritenuta di garanzia), fattura elettronica
(XML SDI, cassa, bollo, i controlli), l'AI che compila, la mail delle 7:30,
mezzi e squadra. Piu' una riga finale che elenca il resto.
⚠️ **Tolta una promessa falsa**: «al cliente arriva un link dove risponde
si' o no». Quel link **non esiste**: nessun portale cliente, nessuna
accettazione online, lo stato «Accettato» lo mette l'utente a mano.
Ricontrollato con tutti e 24 i file: confermato.

### 🔴 DA FINIRE
- [29 ago 2026] **Nessuno ha mai pagato davvero.** La catena e' tutta
  collegata — `/gestionale` → registrazione → muro → Stripe — ma nessuna
  carta vera l'ha mai percorsa. **Non sappiamo se il webhook accende il
  piano da solo.** Finche' non si prova, ogni cliente potrebbe dover essere
  acceso a mano. · `stripe-webhook-abbonamenti.js` · manca: comprare un
  mensile da →29 €← e guardare se il gestionale si apre da solo, poi disdire.
- [19 set 2026] **La pagina che vende non nomina il caricamento del computo.**
  «Carica qui il computo del geometra» funziona (Excel, CSV **e PDF**) ed e'
  un pezzo forte, ma nelle fasce nuove non c'e': Claude lo credeva rotto.
  · `gestionale.html` · manca: una fascia, o due righe dentro quella del
  computo metrico.

### ⚖️ DA DECIDERE (aspettano una parola di Alex)
- **L'AI che riempie i prezzi del computo.** Alex: «se parliamo di artigiano
  e impresa, il computo che lui esporta ha gia' le voci compilate dal
  geometra, deve solamente mettere i prezzi». Oggi
  `compPrezziDaPrezzario()` cerca **per codice di tariffa**: le righe senza
  codice, o con il codice di un'altra tariffa, restano a →0,00 €←.
  L'idea: prima il codice (gratis ed esatto), **poi l'AI solo su quelle
  rimaste**, che sceglie la voce giusta dentro il **suo** prezzario — sceglie,
  non inventa, e fa vedere le accoppiate prima di scrivere.
  ⚖️ La domanda a cui non ha risposto: **quando l'AI non e' sicura, lascia
  la riga a zero o propone lo stesso la voce piu' vicina segnandola come
  incerta?**
- **Prezzari regionali gia' pronti?** Oggi l'utente carica il file della sua
  Regione da Excel (Prezzario → «⬆ Importa da Excel o CSV»), e funziona.
  Alex potrebbe aver chiesto un'altra cosa: che siano **gia' dentro** i
  prezzari, senza che nessuno carichi niente. Non ha risposto.

### ⛔ LEZIONI (le due grosse sono in `CLAUDE.md`, trappole 4 e 5)
1. **Claude ha detto due volte che un pulsante era morto, e non lo era.**
   Aveva cercato in una cartella portata a meta'. Ha anche scritto la copia
   della funzione, che avrebbe rotto tutti i PDF del computo. Ripristinato
   prima del push, niente e' andato online.
2. **`device_commit_files` ha risposto «written» rimandando il file vecchio**,
   due volte. Il controllo con l'md5 che Alex ha imposto ha salvato il lavoro
   tutte e due le volte.
3. **La riga del push va data pulita.** Una volta ci e' finito dentro un
   `</parameter>`, e il comando e' morto con un errore di sintassi.

---

## 🆕 IL 18 SETTEMBRE — PRIVACY, COOKIE, MAIL E P.IVA SU TUTTO IL SITO

Alex, guardando la pagina nuova: «dobbiamo sempre mettere privacy cookie»,
«partita iva», «mail».

### ⛔ QUELLO CHE HA TROVATO LO STRUMENTO — piu' grosso del previsto
Claude aveva guardato →12← pagine a occhio e detto «il banner manca su →6← su
→12←». **Numero sbagliato, tirato da un campione.** Sulle →2088← vere:

| | quante |
|---|---|
| banner cookie mancante | →96← |
| P.IVA da attaccare alla mail | →130← |
| **pie' di pagina RIDOTTO**, di una riga sola | **→1913←** |
| **nessun pie' di pagina**, finivano con gli `<script>` | **→17←** |

Le →1913← sono le pagine **mestiere+citta'**: quelle dove Google manda la gente.
Avevano solo «© 2026 TrovaImpresa — Home | Cerca imprese | Registra la tua
impresa». Niente privacy, niente cookie, niente mail, niente P.IVA.

### ✅ FATTO E PUBBLICATO — in →2← push
`tools/cookie-e-piva.js`, che gira sul computer di Alex (a →2088← pagine Claude
non arriva: dovrebbe spostarle tutte avanti e indietro). Fa →4← lavori, salta
quello che c'e' gia', **si puo' rilanciare senza danni**.

Controllate →16← pagine online dopo il push: **→16← complete su →16←**.

### ⚠️ Cose lasciate fuori APPOSTA
- I →2← file di verifica di Google (`google….html`): →53← byte, senza `<body>`.
  **Se ci si mette dentro qualcosa, Google smette di riconoscere il sito.**
- `demo-arcade.html`: senza `<body>`, saltata
- Le pagine dietro il login (gestionale, pannelli): il banner serve a chi arriva
  da fuori, non a chi sta gia' lavorando dentro

### ⛔ LEZIONI
1. **Un file di troppo finito nel push: `gestionale-1.html`.** Un doppione della
   pagina nuova, nato da come Claude scrive i file sul computer. E' rimasto
   online una decina di minuti. **Dopo un push, guardare la riga
   `create mode` di git: dice i file NUOVI, e se ce n'e' uno che non
   riconosci e' un errore.**
2. **Non dare numeri tirati da un campione.** «→6← su →12←» ha fatto sembrare il
   guasto meta' di quello che era in un verso e il doppio nell'altro. Quando le
   pagine sono migliaia, si conta con uno strumento prima di aprire bocca.
3. **Prima di attaccarsi alla mail nel pie' di pagina, controllare che ci sia.**
   Il primo giro dello strumento dava →1937← «non so dove metterla»: non era un
   errore, era la scoperta.

---

## 🆕 IL 18 SETTEMBRE (mattina) — `/gestionale` NON DEVE SEMBRARE UN BLOG

Alex, guardando la pagina appena pubblicata: «sembra un blog», «delle scritte
in grande», «si deve solo scrollare», «ci vuole un'anteprima», «come si capisce
che e' un gestionale?», «ci vuole una pagina di presentazione, come il mio sito
trovaimpresa, non una guida». E ha mandato →3← concorrenti: **Edil ProFlow**,
**Danea Easyfatt**, **Gestionale Immobiliare**.

### ⛔ COSA NON ANDAVA, misurato
- `--maxw: 780px` — una colonna di testo stretta. E' la forma di un ARTICOLO
- **→1← sola immagine in tutta la pagina, ed era il logo.** Del programma non
  si vedeva niente
- chiedeva di iscriversi al terzo scroll, prima di aver mostrato qualcosa
- →456← parole: la piu' magra del gruppo (le guide ne hanno →900←-→1500←)

### ✅ RIFATTA (in attesa di push)
Fasce larghe tutto lo schermo, titolo da →34← a →54← px, colori e riquadri
della home. Ordine: il programma → il preventivo → il cantiere dal telefono →
cosa c'e' dentro → la chat AI → chi lo usa → i prezzi → **iscriviti in fondo**.
Il logo nuovo e' nella barra.

### ⛔ LE FINESTRE DEL PROGRAMMA SONO DISEGNATE, NON FOTO
Fatte in HTML/CSS con lavori e cifre **inventati** («Via Mazzini 4», «18.400 €»).
E' la stessa cosa che fa Edil ProFlow — guardare la loro finestra: e' disegnata.

**Il motivo non e' pigrizia:** nel gestionale vero ci sono clienti e fatture di
persone reali, e questa pagina e' pubblica. Se un giorno si vogliono foto vere,
vanno fatte **da un account di prova** con dentro roba finta.

### ⚠️ Dettaglio da non perdere
Nella pagina c'e' uno `<span id="scegli">` vuoto prima della sezione
«Iscriviti»: e' il nome VECCHIO della sezione. Chi ha un link con `#scegli` in
una mail o nei preferiti deve atterrare lo stesso al posto giusto.

### ⬜ RESTA (gia' scritto sotto, non e' cambiato)
Le guide devono portare **dritte al modulo**: →1← clic da Google invece di →3←.

### ⛔ LEZIONE — un difetto di Claude da non rifare
Costruendo la pagina di anteprima, le immagini venivano incollate una dopo
l'altra con `replace('XX1', ...)`. **«XX1» puo' capitare DENTRO il base64 di
un'immagine gia' inserita**, e la sostituzione successiva ci finisce dentro: il
file e' esploso da →1,6← MB a →143← MB. Segnaposto con caratteri che nel base64
non esistono (`@@UNO@@`), e si controlla la misura del file dopo.

---

## 🆕 LA NOTTE DEL 18 SETTEMBRE — `/gestionale`, NON `/prova-il-gestionale`

Alex, dopo un giro a vuoto: «io vado su Google, scrivo **gestionale
trovaimpresa**, e ci deve essere il gestionale. Non la guida e non *prova il
gestionale*».

### ⛔ IL GUASTO — il nome non combaciava con la ricerca
La pagina si chiamava `prova-il-gestionale.html`. **Nessuno cerca quelle
parole.** Titolo, indirizzo e titolo grosso dicevano tre cose diverse:

| | prima | adesso |
|---|---|---|
| indirizzo | `/prova-il-gestionale` | **`/gestionale`** |
| `<title>` | Gestionale TrovaImpresa per l'edilizia… | uguale |
| `<h1>` | Il gestionale per chi lavora in cantiere | **Gestionale TrovaImpresa** |

La frase vecchia non e' sparita: e' scesa sotto il titolo, in blu.

### ✅ FATTO (→34← file, in attesa di push)
- `gestionale.html` nuova, canonical `/gestionale`
- →90← link sistemati in →32← file: le →27← guide, la home, `info-premium`,
  `software-gestionale-imprese-edili`, la sitemap e il generatore delle pagine
- `netlify.toml`: rinvio **301 `force`** da `/prova-il-gestionale` (e dalla
  versione con `.html`) a `/gestionale`. Il 301 passa a Google tutto quello che
  la pagina vecchia aveva guadagnato
- `/gestionale` prima rinviava a `gestionale-invito.html` (la pagina dove il
  collaboratore accetta l'invito): quella scorciatoia adesso si chiama
  `/invito-gestionale`. **Niente si rompe**: `gestionale-app.html` chiama
  sempre `gestionale-invito.html?codice=…`, mai `/gestionale` — controllato

### ⚠️ DA SAPERE
- Il file `prova-il-gestionale.html` e' **rimasto nella cartella**. Non lo vede
  piu' nessuno perche' il rinvio ha `force = true`, ma va cancellato a mano
  quando capita
- Dopo il push, in Search Console va chiesta l'indicizzazione di
  **`/gestionale`**, non piu' del vecchio indirizzo

### ⬜ RESTA DA FARE — il pezzo grosso
Da Google al modulo ci sono ancora **→3← clic**: guida → pagina prodotto →
scegli chi sei → modulo. Sulle guide di **un mestiere solo** il mestiere lo
sappiamo gia', quindi il bottone puo' andare **dritto al modulo giusto**
(`gestionale-muratori` → artigiano, `gestionale-geometri` → professionista,
`software-gestionale-imprese-edili` → impresa). Sulle →9← pagine generiche
servono le →3← scelte in fondo. **→1← clic invece di →3←.**

### ⛔ LEZIONI
1. **Alex ha scritto «non ci capiamo» per la seconda volta in due giorni.** La
   domanda era sempre la stessa dal →17 set←; Claude rispondeva su un altro
   piano (dove sta il bottone, quale pagina e' la porta) invece che sul nome
   della cosa. **Quando si ripete la stessa domanda con altre parole, non e'
   una domanda nuova: e' la prima che non ha avuto risposta.**
2. **Un difetto di Claude da non rifare:** aveva detto «le guide hanno →0← link
   di registrazione». Vero alla lettera, ma le guide hanno →3← bottoni
   «Provalo 30 giorni gratis» per pagina. La frase esatta dava l'idea sbagliata
3. **Prima di prendersi un indirizzo, guardare se e' gia' occupato**:
   `/gestionale` rinviava gia' da qualche parte

---

## 🆕 LA NOTTE DEL 17 SETTEMBRE — LA PROVA DI 30 GIORNI NON ARRIVAVA A NESSUNO

### ⛔ IL GUASTO — la promessa non era mantenuta
`prova-il-gestionale.html` prometteva **«30 giorni gratis, senza carta»**.
Chi si iscriveva da li' (`?da=gestionale`) nasceva con `gest_prova_fine` **VUOTO**:
su →137← imprese, quelle con la prova aperta erano →0←.
Dopo la conferma mail `conferma.html` lo mandava dritto nel gestionale, dove
`js/gate-gestionale.js` non trovava ne' piano ne' prova e gli chiudeva la porta
col **paywall**. La prima cosa che vedeva era un listino prezzi.

Il secondo muro, quello che non si vedeva: `imprese_blocca_piano()` **azzera**
`gest_prova_fine` a ogni INSERT che non venga dal server (regola del →30 ago←,
giusta: se no uno se la dava fino al 2050 dalla console). Bloccava pero' anche
la nascita legittima.

### ✅ FATTO — migrazione `prova_30_giorni_porta_gestionale_17set2026`
Solo database. **Nessun file toccato, nessun push, attivo subito.**
- `crea_profilo_impresa()` scrive `now() + 30 giorni` **solo** se il metadato
  dice `vetrina_attiva = 'false'`, cioe' solo dalla porta del gestionale
- `imprese_blocca_piano()` riconosce quella nascita con un contrassegno di
  transazione, `app.nascita_profilo`, che accende solo `crea_profilo_impresa()`
  e spegne subito dopo. **Dal browser non si puo' accendere**: PostgREST lascia
  passare solo i parametri `request.*`

Provato in transazione annullata fingendo il ruolo `anon` (il caso peggiore):

| prova | esito |
|---|---|
| nato da `?da=gestionale` | →30← giorni ✅ |
| nato dal marketplace | niente prova ✅ |
| metadato storto (`'x'`) | niente prova, vetrina accesa ✅ |
| UPDATE dal browser a →9999← giorni | respinto ✅ |
| INSERT a mano con →9999← giorni | azzerato ✅ |
| dopo la conferma mail, esce nelle ricerche? | gestionale **no**, marketplace **si** ✅ |

Dopo il rollback: →0← account di prova rimasti.

### ✅ COLLAUDO — →9← anelli su →10←
Provati sul sito pubblicato: le →3← porte con →4← caselle (nome, email,
password, spunta), il controllo del modulo che salta i campi spenti invece di
bloccare l'invio, `vetrina_attiva:false` scritto davvero, la porta normale
intatta (→7← caselle), `conferma.html` col ramo giusto, `login-impresa
?redirect=gestionale`, `gestionale-app.html` →200←, manutenzione spenta.
Il cancello interrogato dal vivo: riga con →30← giorni **apre**, senza prova
chiude, scaduta ieri chiude.

⬜ **L'anello mancante, solo Alex puo' farlo:** iscriversi con una mail vera e
vedere se **la mail di conferma arriva**. Claude non crea account.

### ✅ FATTO, IN ATTESA DI PUSH (→3← file)
- `index.html` — voce **«Gestionale»** nel menu (pastiglia blu, per prima) e
  **riquadro blu** sulla home sotto «Prendi il tuo spazio», stessa forma di
  quello del negozio
- `prova-il-gestionale.html` — le →3← caselle diventano **bottoni veri**
- `img/trovaimpresa-gestionale-logo.svg` — logo nuovo (versione **B**: la parola
  «Gestionale» sotto, arancione, stessa forma del nome)

### ⬜ RESTA DA FARE
1. Il logo **non lo usa ancora nessuna pagina**. Nella barra di
   `prova-il-gestionale` va deciso fra: barra alta uguale (nome piu' piccolo) o
   barra +→15← px (nome della stessa misura)
2. **Dentro il gestionale un logo non c'e' per niente** — la barra mostra il
   nome del reparto e l'etichetta «TrovaImpresa» fu tolta il →15 ago←. Metterlo
   li' e' un disegno nuovo, non uno scambio
3. ✅ **Gia' fatto, controllato il →18 set←:** tutte e →28← le pagine di
   `sitemap-gestionale.xml` puntano gia' a `prova-il-gestionale` — →28← su →28←,
   →0← senza. Il lavoro «far puntare le →27← guide alla pagina prodotto»,
   scritto il →17 set←, era gia' fatto. **Non rifarlo.**
4. La stessa logica `DA_GESTIONALE` e' copiata **identica in →3← file**. La cura
   e' spostarla in un `js/registrazione-porta.js` solo. Un'oretta, tutto
   spostamento

### ⛔ LEZIONI
1. **Una promessa scritta su una pagina e' un collaudo da fare.** «30 giorni
   gratis» era in `prova-il-gestionale.html` dal →14 set←: nessuno aveva
   controllato che qualcuno li ricevesse davvero
2. **Falso allarme di Claude, da non ripetere:** aveva detto che il file sul
   computer e quello online erano diversi per via del `.html` nei link. E'
   **Netlify** che li accorcia quando pubblica — sulla home i link con `.html`
   sono →21← in locale e →0← online. Succede su tutto il sito, da sempre
3. **Le foto nella chat Alex non le vede**: restano chiuse dentro una scheda da
   cliccare, e un `.svg` grande si apre ingrandito e tagliato. **La strada che
   funziona e' una pagina HTML sola, salvata in `Downloads`, che lui apre con un
   doppio clic.** Ci sono volute →3← prove per capirlo
4. **I font: il container di Claude non ha «Trebuchet MS».** Qualunque anteprima
   del logo fatta li' mostra lettere sbagliate. Le anteprime del logo si fanno
   sul computer di Alex, mai in locale
5. **Quando Alex chiede «come fa ad andare bene?» sta correggendo, non
   chiedendo.** Sul logo aveva ragione lui: se il prodotto si chiama
   «TrovaImpresa Gestionale», le due parole vanno dello stesso peso

---

## 🆕 IL 17 SETTEMBRE — LA PORTA DEL GESTIONALE ERA MURATA (→2← file, →1← push →bafd185←)

Alex, dopo un'ora in cui Claude non capiva la domanda:
«io voglio che vado su google scrivo gestionale trovaimpresa e c'e' il mio
gestionale, non un blog».

### ⛔ IL GUASTO — una riga sola
`prova-il-gestionale.html` (nata il →14 set←) aveva dentro:

    <meta name="robots" content="noindex,follow">

**Era l'unica pagina del sito con quella riga.** Controllate a mano
`prezzi`, `index`, `software-gestionale-imprese-edili`, `gestionale-termoidraulici`:
nessuna ce l'ha. Quindi tutto il lavoro del →15 set← (la porta separata,
`?da=gestionale`, `vetrina_attiva`) era **invisibile a Google per costruzione**.
Google lo diceva a chiare lettere in Search Console: *«La pagina non puo' essere
indicizzata: Esclusa in base al tag noindex»*.

Secondo difetto, minore: il `canonical` diceva `…/prova-il-gestionale.html`,
mentre TUTTE le altre pagine lo scrivono senza `.html`. Due indirizzi diversi
per Google.
Terzo: la pagina non era in NESSUNA delle →3← sitemap (`sitemap.xml`,
`sitemap-seo.xml`, `sitemap-gestionale.xml`) — cercata, →0← occorrenze.

### ✅ FATTO E PUBBLICATO (→bafd185←)
- Tolto il `noindex`
- `canonical` → `https://trovaimpresa.com/prova-il-gestionale` (senza `.html`)
- Titolo nuovo, quello voluto da Alex:
  **«Gestionale TrovaImpresa per l'edilizia — preventivi, fatture e cantieri»**
  (risponde alla ricerca di marca «gestionale trovaimpresa»)
- Descrizione che parte dal nome
- Messa in `sitemap-gestionale.xml` **per prima** e con `priority 1.0`
  (le altre →27← hanno →0.8←). La sitemap passa da →27← a →28← pagine
- Alex ha chiesto l'indicizzazione (accettata) e reinviato `sitemap-gestionale.xml`

### ⬜ DA CONTROLLARE IL →24 SETTEMBRE←
1. Su Google cercare **gestionale trovaimpresa** → deve uscire
   *Gestionale TrovaImpresa per l'edilizia*, non un articolo
2. Search Console → Sitemap → `/sitemap-gestionale.xml` da →27← a →28←

### 🔴 DA VERIFICARE PER PRIMO, PRIMA DI TOCCARE LA REGISTRAZIONE
**`gest_prova_fine` non risulta scritto da nessuna parte** nei →3← moduli di
registrazione. `js/gate-gestionale.js` lo legge (`inProva(row)`) ma nessuno lo
scrive alla nascita. Se e' vero, chi si iscrive da `?da=gestionale` **non
riceve i →30← giorni promessi in `prova-il-gestionale.html`, ma il paywall**.
Da controllare in `sql/` (funzione `crea_profilo_impresa()`) prima di costruirci
sopra qualunque piano.

### 🔴 LA PORTA C'E' MA NON E' SEGNALATA DA NESSUNA PARTE
Letta tutta la home a schermo: **la parola «gestionale» non compare mai**.
Non nel menu in alto (→7← voci: Bandi, Guide, Offerte, Candidature, Subappalti,
Prezzi, Pubblicita'), non in un riquadro. L'unico collegamento in tutto il sito
e' nel **pie' di pagina**, la parola «Gestionale» in mezzo ad altri →4← link.
Per Google una pagina che il sito stesso non indica e' una pagina di serie B.
Da fare: voce nel menu + riquadro sulla home (si vede a schermo → anteprima
computer e telefono PRIMA di toccare i file), e far puntare le →27← guide alla
pagina prodotto.

### ⛔ LEZIONI
1. **Prima di dire «Google non ci trova», guardare il `<meta name="robots">`
   della pagina.** Sono →3← minuti e qui era tutta la spiegazione. Claude ha
   invece cercato nelle sitemap, nei link interni e nella home
2. **`noindex` + `priority 1.0` nella sitemap e' una contraddizione muta**: la
   sitemap non lo segnala, Google obbedisce al `noindex` e basta
3. **Chiedere l'indicizzazione PRIMA del push non serve a niente**: Google legge
   la pagina ONLINE in quel momento. Rifiuto garantito. Ordine giusto:
   push → Netlify Published → test in tempo reale → richiesta
4. **Le sitemap non si mandano da «Controllo URL»** (Alex ci ha provato e la
   richiesta e' stata accettata ma inutile): si mandano dal menu **Sitemap**
5. ⛔ **METODO — il guasto peggiore della serata e' stato di Claude.** Alex ha
   dovuto scrivere DUE volte «forse non ci capiamo» prima che Claude si
   fermasse. Per un'ora Claude ha risposto a una domanda che non era quella
   fatta, indovinando. **Quando la risposta non combacia con la domanda, ci si
   ferma e si chiede — non si indovina un'altra volta.**
---

## 🆕 IL 15 SETTEMBRE — LA PORTA DEL GESTIONALE (→9← file, →5← push)

Alex: «sdoppiarlo, venderlo sia sul sito che su Google come gestionale puro».
Non e' un secondo account: e' **la stessa registrazione con due facce**.
`?da=gestionale` → →3← caselle invece di →7←, titolo «Crea il tuo Gestionale»,
vetrina **spenta** alla nascita, e dopo la conferma si apre il gestionale.

### ✅ FATTO E PUBBLICATO
- Migrazione `vetrina_attiva_15set2026` (colonna, vista, trigger) —
  `sql/vetrina-attiva.sql`. →132← imprese, →103← visibili prima e dopo
- I →3← moduli di registrazione con il blocco `DA_GESTIONALE`
- `login-impresa.html` e `prova-il-gestionale.html` collegati
- **L'interruttore della scheda pubblica** nei →3← pannelli: senza, chi entrava
  dalla porta del gestionale non poteva piu' pubblicarsi. Va nei due sensi
- `conferma.html`: dopo la conferma email chi viene dal gestionale entra nel
  **gestionale**, non nel pannello
- Pagina di vendita: «Iscriviti» sopra i prezzi, i due piani con lo stesso bordo

### ✅ PROVATO DAL VIVO
L'iscrizione vera di Alex (`pinto ristrutturazione`, ore 17:15) e' nata con
`vetrina_attiva = false`. Le →3← porte controllate sul sito pubblicato: →3←
caselle, `required` tolto, la porta normale intatta.

### ⬜ RESTA DA PROVARE — solo Alex puo' farlo
Il giro completo: iscrizione → mail → clic sul link → **deve aprirsi il
gestionale**. Claude non crea account. Da fare dopo il →20←.

### ⛔ DIFETTI TROVATI PER STRADA (tutti riparati)
1. `emailRedirectTo` **non viene mai usato**: il modello della mail su Supabase
   punta a mano a `conferma.html`. La decisione va presa li'
2. I pulsanti «Provalo» e «Comincia adesso» erano **morti al secondo clic**
   (ancora `#scegli` gia' nell'indirizzo)
3. Il modulo di registrazione si allargava per tutto lo schermo (→1.800← px):
   `.container` si chiude subito dopo la testata. Valeva anche per la
   registrazione NORMALE
4. «cosi' i clienti possono trovarti» detto a chi ha la vetrina spenta

### ⛔ CREDITI NETLIFY — la regola c'era gia', e l'ho rotta io
→500← deploy = →7.500← crediti (→15← l'uno). Tutto il resto insieme: →77←.
⚠️ **Questa analisi era gia' scritta il 13 settembre** (sezione «DOVE FINISCONO
I SOLDI DI NETLIFY»), con la regola «un solo push a fine lavoro». Claude non
l'ha cercata, l'ha rifatta da capo e intanto ha fatto fare →5← push in un
pomeriggio. **Prima di riaprire un tema si cerca se e' gia' deciso.**
⛔ **Non proporre di cambiare piano**: quello di Alex e' vecchio, se lo cambia
non torna piu'. La ricarica arriva dopo il →20← di ogni mese.

### ⛔ LA TRAPPOLA DEL FILE CHE NON ARRIVA
`device_commit_files` ha risposto `written` tre volte mandando la versione
VECCHIA. Git diceva `nothing to commit` — ed era vero. **Dopo ogni scrittura si
rifa' `device_stage_files` e si controlla che dentro ci sia la modifica.**

### 🎁 REGALO INATTESO — Google
L'AI Overview descrive TrovaImpresa come «un noto software gestionale in cloud
specifico per imprese edili e artigiani», prezzo giusto, →3← citazioni, primo e
secondo risultato, e **Odoo** nella colonna di lato. Chieste le →2←
reindicizzazioni per il riassunto vecchio.
⚠️ Il nome fa confusione con le visure: nelle pagine scrivere sempre
«gestionale per imprese edili», mai «TrovaImpresa» da solo.

---

## 🆕 IL 13 SETTEMBRE — IL GESTIONALE E' ENTRATO SU GOOGLE (→27← pagine, →4← push)

Alex: «iniziamo con il gestionale dobbiamo promozionarlo in qualche modo».
Il numero che ha deciso tutto: per il marketplace ci sono →1.802← pagine su
Google, per il gestionale ce n'era **UNA**.

### ✅ FATTO — →27← pagine nuove, in tre famiglie
| Famiglia | Quante | Cosa sono |
|---|---|---|
| Il problema | →8← | computo metrico, preventivi, cantieri, rapportini, fatturazione, SAL, mezzi, ore |
| Il mestiere | →16← | →10← artigiani (idraulici, elettricisti, imbianchini…) + →6← tecnici (geometri, architetti…) |
| Il confronto | →3← | quanto costa, gratis, piccola impresa |

Media →15.144← caratteri di testo vero per pagina. Nessuna pagina orfana:
nella pagina madre c'e' il blocco «Cerchi una cosa precisa?» con tutti e →27←
i link, piu' `sitemap-gestionale.xml` dichiarata in robots.txt.

**I file**: `genera-pagine-gestionale.js` piu' i tre file di testo
`dati-gestionale-problema.js` / `-mestiere.js` / `-confronto.js`.
⛔ La grafica NON e' riscritta: il generatore LEGGE css, barra e piede da
`software-gestionale-imprese-edili.html`. Se quel file manca, si ferma.
⛔ I prezzi stanno in UN posto solo, la funzione `riquadroPrezzo`.

### 🔴 IL DIFETTO PIU' GRAVE — robots.txt bloccava →16← pagine su →27←
`Disallow: /gestionale-` serviva a tenere il PROGRAMMA fuori da Google, ma le
pagine mestiere si chiamano `gestionale-idraulici`, `gestionale-geometri`…
Erano pubblicate e invisibili. Adesso i →6← file del programma sono elencati
uno per uno.
⛔ **REGOLA**: prima di scegliere lo slug di una pagina nuova, guardare se
robots.txt lo blocca. Vale anche per `/pannello-`, `/login-`, `/admin`.

### ✅ VIA I «3 MESI IN REGALO» DA TUTTE LE SCRITTE
Alex aveva gia' spento il regalo nel database (`crea_profilo_impresa` ora
scrive `'free'`), quindi le scritte erano una promessa falsa. →304← occorrenze
nelle pagine del gestionale, →13← in `prezzi.html`, piu' i termini.
Al posto loro la **prova di →30← giorni**, che e' l'offerta vera e gia' viva.
`prezzi.html`: da «Ti regaliamo i primi 3 mesi» a «Provalo 30 giorni, poi decidi tu».
⛔ Nei →3← pannelli NON toccato: li' la frase spiega alle →129← imprese che i
3 mesi ce li hanno davvero. Nei termini la clausola non e' cancellata ma
**dichiarata chiusa il 13 settembre**, perche' e' la base scritta del loro regalo.

### ✅ I CREDITI AI — 40 col Premium, 100 col Premium AI
Deciso da Alex. Sta tutto in `quota_ai(plan, premium)` su Supabase: ⛔ la quota
si cambia LI', in un posto solo. Verificato: →129← a 40, →1← a 100, →5← a 0.
⚠️ TRABOCCHETTO: `ai_accounts.plan = 'base'` ce l'ha SIA chi paga il Premium SIA
chi e' free. La quota si decide dal piano AI **piu'** il Premium attivo.

### 🔴 ALTRI TRE DIFETTI MUTI, tutti chiusi
1. In `js/ai-integrazione.js` la finestra dell'AI diceva ancora «Premium 49€/anno»
   e «5€/mese»: prezzi archiviati su Stripe dal 29 agosto. Quel file non era negli
   →8← in cui i prezzi furono cambiati.
2. `consume_ai_credit` sul cambio di mese usava la vecchia `quota_per_piano` (0):
   il →1 ottobre← un Premium AI si sarebbe trovato →0← crediti.
3. Sempre li', un blocco secco «se il piano AI e' base, ferma tutto» impediva a
   chi paga il Premium di spendere una ricarica comprata.

### ⚖️ LA LEZIONE DELLA GIORNATA
Alex: «il lavoro dei crediti era fatto e testato e funzionante». Aveva ragione.
Nel registro `ai_richieste` l'ultima richiesta di tipo 'preventivo' e' del
→21← agosto; la migrazione che ha azzerato la quota e' del →29←. Il collaudo
era vero, si e' rotto otto giorni dopo, e nessuno ha piu' cliccato quel pulsante.
⛔ Quando un collaudo passato e una misura di oggi si contraddicono, cercare la
DATA in mezzo — non dare torto a qualcuno.

### ⬜ RESTA APERTO
- **La prova di →30← giorni non l'ha mai fatta una persona vera.** Provata solo
  simulata sul database (→5← passi su →5←) perche' oggi **nessuna impresa e' sul
  piano free**: tutti quelli iscritti prima del 13 set hanno il regalo. Il primo
  iscritto nuovo e' il collaudo vero.
- **I →40← crediti del Premium oggi sono soprattutto un cancello a schermo.**
  `ai-claude.js` non li guarda (ha un tetto suo di →30← chiamate/giorno) e
  `chat_stato` nemmeno. Se si vuole che 40 voglia dire davvero quaranta
  operazioni, va cambiato `ai-claude.js` — lavoro a se'.
- **`imposta_scadenza_premium()` regala ancora →3← mesi** a chi diventa premium
  senza pagare: seconda porta sullo stesso cortile, non chiesta e non toccata.
- **«Nessun rinnovo automatico»** nel riquadro prezzo: vero per la prova, falso
  per un abbonamento. Oggi si capisce dal contesto.
- **Il →3 ottobre← circa**: guardare su Search Console se le →27← pagine prendono
  impressioni. Solo allora decidere se allargare la famiglia.

### 🧭 LE SCELTE DI ALEX, per non riaprirle
- Fra quattro strade ha scelto la **promozione fuori**, scartando: sistemare
  l'entrata nel pannello, le email agli iscritti, chiedere alle imprese perche'
  non lo aprono. Claude aveva consigliato di sistemare prima l'entrata.
- Fra i canali: **Google senza pagare**, scartando Facebook, Meta a pagamento e i reel.
- Ha fatto **togliere la pagina che nominava un concorrente**. ⛔ Oggi nessuna
  pagina del sito nomina un concorrente.

---

## 🆕 IL 13 SETTEMBRE — DOVE FINISCONO I SOLDI DI NETLIFY

Alex ha chiesto se gli conviene cambiare piano Netlify. Guardato il dato vero
(Usage & billing → Credit usage breakdown), e la risposta e' un'altra.

### 📊 IL DATO: il →99%← dei crediti se ne va in PUBBLICAZIONI
| Voce | Crediti |
|---|---|
| **Production deploys (→473← deploy)** | **→7.095←** |
| Web requests (→116.419←) | →23,3← |
| Compute (tutte le funzioni) | →7← |
| Bandwidth | →33,6← |
| **Totale** | **→7.158,9←** |

Il piano di Alex (vecchio, →$20←) da' →3.000← crediti: gli altri →4.159← li
compra a →$10← alla volta. Ad agosto: →$20← di canone + →$40← di extra = →$60←.

⛔ **IL PRO NON RISOLVE**: da' →5.000← crediti, lui ne consuma →7.159←.
Comprerebbe extra lo stesso pagando →$13← in piu' di canone. Risparmio reale
~→$5←/mese. **E il piano vecchio, se lo cambia, non torna piu'.**
⛔ **Le →7← funzioni programmate NON sono il problema**: →7← crediti in tutto.
(Restano comunque →720← giri/mese di `recupera-carrelli-pubblicita`, ogni ora,
per →3← ordini in tutto: si puo' portare a ogni →4← ore quando capita.)

### ✅ FATTO: il controllo prima di pubblicare da →38,5← a →4,4← secondi
`tools/controllo-push.js` gira a OGNI deploy e **rileggeva tutte le pagine del
sito →5← volte di fila**. Con →200← pagine non si sentiva; dal →12 set←, con le
→1.802← pagine mestiere+citta', sono →2.000← e il controllo e' passato a →38←
secondi.
- Aggiunta una memoria di quello che ha gia' letto (`_giaLetti`, `_giaVisti`,
  `_giaElenco`): si legge una volta sola
- **Sicuro** perche' lo script non scrive NIENTE (→0← writeFileSync): il disco
  non cambia mentre lui gira
- **Misurato prima e dopo sul computer di Alex**: →38,5←s → →4,4←s, **→9← volte
  piu' veloce**, stessi →17← avvisi, stesso «Tutto a posto»

### ⚠️ LA REGOLA NUOVA DEI PUSH (da oggi)
Ogni pubblicazione costa ~→15← crediti. Ieri sera Claude ha fatto fare →5← push
separati, uno per lavoro: →75← crediti dove ne bastavano →15←.
**Da oggi: UN SOLO push a fine lavoro**, non uno per pezzo.
Per stare dentro i →3.000← crediti inclusi servono ~→200← deploy al mese invece
di →473←: sono **→$40← al mese, quasi →€450← l'anno**.

### ⬜ RESTA DA GUARDARE
- Quanto scende il costo per deploy adesso che il controllo dura →4← secondi
  invece di →38← (si vede fra qualche giorno su Usage & billing)
- `package.json` porta `@capacitor/android`, `@capacitor/cli` e
  `@capacitor/core`: servono all'app Android, non al sito, ma Netlify le
  installa a ogni pubblicazione

---

## 🆕 IL 12 SETTEMBRE (notte) — LA SITEMAP CHE GOOGLE NON HA MAI LETTO

⛔ **IL DIFETTO PIU' GROSSO DELLA GIORNATA, e non era nel piano.**
Su Search Console la sitemap delle pagine mestiere+citta' era stata inviata come
**`sitemap-mestieri.xm`** — senza la «l» finale. Stato: «Impossibile recuperare».
Vuol dire che **le →1.802← pagine di ieri non erano MAI state dichiarate a
Google**. Il controllo che avevamo messo in calendario per il →3 ottobre←
(«e' passata da 55 a 1.802?») avrebbe trovato lo stesso errore, senza capirne
il motivo.
Trovato per caso, da una foto di Search Console che Alex ha mandato per un'altra
ragione.

**Insieme all'errore c'erano anche due PAGINE inviate come se fossero sitemap**
(`quanto-costa-rifare-il-bagno.html` e `-roma.html`): quel campo accetta solo
file `.xml`.

✅ **RISOLTO la sera stessa.** Tolte le tre righe sbagliate, inviata
`sitemap-mestieri.xml` giusta. Risultato immediato:

| Sitemap | Stato | Pagine rilevate |
|---|---|---|
| `sitemap-mestieri.xml` | Riuscita | **→1.802←** |
| `sitemap.xml` | Riuscita | →160← |
| `sitemap-imprese.xml` | Riuscita | →100← |
| `sitemap-seo.xml` | Riuscita | →29← |

⚠️ **REGOLA**: dopo aver generato pagine nuove non basta metterle in sitemap —
**bisogna guardare su Search Console che quella sitemap risulti «Riuscita» e con
il numero giusto di pagine**. Un file che esiste e una sitemap che Google legge
sono due cose diverse.

---

## 🆕 LA PAGINA DI PROVA «GUIDA + CITTA'» (12 set, notte)

`quanto-costa-rifare-il-bagno-roma.html` — commit →5ab826c←. E' la prova che
decide se fare le altre →2.000←.
- **Non e' la guida col nome della citta' cambiato**: ha una sezione tutta sua,
  «le →7← cose che a Roma rallentano il cantiere», scritta con le parole di Alex
  — traffico, **lo smorzo lontano**, i mezzi vecchi che non entrano in certe
  zone, ZTL e niente parcheggio, l'ascensore che non si puo' usare, i palazzi
  vecchi, gli orari del condominio
- Prezzi: →6.000-9.000← € per →5-6← mq, cioe' →15-20%← sopra la media (Alex ha
  confermato: «su Roma e' giusto»)
- Dalla guida madre parte un riquadro «📍 Abiti a Roma?» che punta qui: **senza
  quel link la pagina nasceva orfana** e Google la ignorava (lezione dell'11 set)
- Collaudo: →6←/→6← ancore, →3← schema (Article, BreadcrumbList, FAQPage),
  →5← FAQ, →0← errori JS, →7.783← caratteri di testo

**💡 L'INTUIZIONE DI ALEX, che vale piu' della pagina**: «cosi' sono le grandi
citta'». Le stesse →7← cose valgono per Milano, Napoli, Torino, Firenze,
Bologna, Genova, Palermo, Bari. E per le citta' piccole il discorso **si
ribalta**: «qui il furgone lo parcheggi sotto casa, lo smorzo e' a cinque
minuti, ecco perche' costa meno». Quindi servono **DUE modelli**, non uno.

**⏳ DA GUARDARE FRA DUE SETTIMANE (→26 settembre←)**: su Search Console →
Rendimento, cercare «bagno roma». Se arrivano impressioni si fanno le altre
(→19← guide × le grandi citta'). Se non arriva niente, si cambia prima di
moltiplicare.

---

## 🆕 IL 12 SETTEMBRE — COSA RESTA APERTO

Giornata lunga, →7← push, tutto pubblicato e collaudato. Qui sotto SOLO quello
che NON e' finito.

### 🟡 1. IL POTENZIAMENTO — primo pezzo FATTO il 12 set (notte), il resto aperto

**✅ FATTO: l'aggancio alle ricerche precise, su tutte e →19← le guide.**
⚠️ La scoperta che cambia l'inquadramento: **le guide NON erano scritte in
generale.** Aperte tutte e 19 una per una: la guida infissi aveva GIA' la sezione
«casa di 100 mq» con la tabella delle →10← aperture e la Tariffa Regione Lazio.
Il contenuto c'era. Mancava il modo di ARRIVARCI.
- Riquadro **«Vai dritto alla tua domanda»** sotto la Risposta rapida, prima
  della CTA arancione: →5←-→6← righe per guida, →109← voci in tutto, scritte
  come le scrive la gente («Bagno di 4, 5 o 6 mq: quanto viene», non «Quanto
  costa in base ai metri quadri»)
- **Ancore `id` su ogni H2**: prima ce l'avevano →4← guide su →19←, ora tutte
- `scroll-margin-top:80px` perche' la navbar e' sticky e senza quello il titolo
  finisce sotto al menu
- Collaudo con browser vero su tutte e 19: →109←/→109← ancore puntano a un H2
  esistente, il clic scrolla davvero, →0← id doppi, →0← errori JS

⛔ **I TITOLI NON SONO STATI TOCCATI, di proposito.** Il →6← set era gia' stato
proposto di riscriverli dando per scontato che fossero deboli, ed erano ottimi.
In piu' il conto dice che il collo di bottiglia non e' il titolo: →2← clic su
→147← impressioni e' ~→1,4%← di CTR, cioe' il CTR normale di chi sta in
posizione →15←-→20←. Il problema e' la POSIZIONE, non la promessa del titolo.

**⬜ RESTA APERTO — i buchi di contenuto.** Cercate le domande vere dei
concorrenti (FAQ e H2 di instapro, cronoshare, edilnet, prontopro). Queste hanno
pubblico e le guide NON le coprono. Servono sezioni nuove, scritte da Alex:
- **Cucina** → «solo i lavori, senza i mobili». Nessun concorrente lo da'
- **Facciata condominio** → «quanto pago IO coi miei millesimi»
- **Muratore** → la squadra muratore+manovale a giornata
- **Idraulico** → tabella maggiorazioni sera/sabato/notte/festivi
- **Elettrico** → quante prese e punti luce per ogni stanza, per livello CEI
- **Fotovoltaico** → dai kWh della bolletta ai kW da installare
- **Muro portante** → il costo delle PRATICHE separato da quello del cantiere
- **Vasca in doccia** → sovrapposizione in →1← giorno CONTRO demolizione vera
- **Tetto** → lattoneria al metro lineare, e come si divide in condominio

**Le altre due leve, invariate:**
- **Link da fuori** — il piu' forte e il piu' lento. ⛔ Alex ha gia' deciso il
  →9← set che le testate locali si contattano PIU' AVANTI: non riproporlo
- **Quello che solo lui puo' scrivere** — e' muratore da →25← anni. Prezzi veri,
  errori veri, cosa ti nascondono. I concorrenti non ce l'hanno
- ⛔ DA NON FARE MAI: riempire le pagine con imprese prese da elenchi pubblici
  senza il loro permesso

### 🟡 2. TROVALAVORO — PASSO 1 FATTO il 12 set (notte), restano i passi 2-3-4

**✅ FATTO: la porta e' aperta. Si pubblica un'offerta senza iscriversi.**
⚠️ Scoperta: il muro era DOPPIO, non uno solo. Oltre al permesso c'era una riga
di codice in `offerte-registrazione.html` (riga →1005←) che diceva «Per
pubblicare devi prima accedere» e fermava tutti PRIMA ancora di provare. E il
modulo era gia' completo: nome azienda, email, telefono, mestiere, citta',
contratto, stipendio, patenti — tutto gia' li'.

**Database** (migrazione `offerte_lavoro_pubblicazione_anonima_12set2026`,
copia leggibile in `sql/offerte-pubblicazione-anonima.sql`):
- `pubblica_offerta_anonima(jsonb)` — valida, taglia i campi lunghi, `impresa_id`
  resta NULL, freno: max →5← annunci dalla stessa email in →24← ore
- `verifica_token_offerta` e `chiudi_offerta_anonima` — chiudere NON cancella,
  mette `attiva=false`
- ⛔ **Il token NON sta su `offerte_lavoro`, sta nella tabella separata
  `offerte_token`.** Motivo: su `subappalti` il permesso di lettura e' dato
  colonna per colonna e il token e' escluso; su `offerte_lavoro` invece il
  permesso e' su TUTTA la tabella e le pagine fanno `select('*')` — una colonna
  nuova sarebbe stata leggibile da chiunque, cioe' chiunque avrebbe potuto
  chiudere gli annunci altrui

**Pagine e funzioni**
- `offerte-registrazione.html` — riquadro verde «Non serve iscriversi», trappola
  anti-robot nascosta, e dopo la pubblicazione il riquadro col link di gestione
  (+ tasto «Copia il link» e «Vedi il tuo annuncio»)
- `offerta-gestisci.html` (NUOVA) — mostra l'annuncio e il tasto per chiuderlo
- `netlify/functions/offerta-link-gestione.js` (NUOVA) — manda l'email col link.
  ⚠️ Riceve solo `id` e `token`: email e titolo li legge il SERVER dal database,
  se no la funzione si poteva usare per mandare email a chiunque. Manda una sola
  volta (`email_avvisata`), per via del tetto Resend di →100←/giorno
- ⚠️ **DIFFERENZA VOLUTA dai subappalti**: li' il link di gestione appare SOLO in
  pagina, chi chiude la finestra non puo' piu' chiudere il proprio annuncio. Per
  le offerte il link arriva anche per email

**Collaudo**: →14← prove sulle funzioni SQL + →6← col ruolo `anon` (pubblica,
vede, NON ruba il token, NON firma a nome di un iscritto, chiude col proprio
link), tutte verdi, righe di prova cancellate. Sintassi JS delle →3← pagine
controllata.

**⏳ DA PROVARE A CLIC (Alex)**: pubblicare un'offerta vera senza essere loggato,
controllare che l'email col link arrivi, e chiudere l'annuncio dal link.

---

**✅ PASSO 2 FATTO (12 set, notte): ci si candida senza account.**
Il modulo sta dentro `offerta-lavoro.html`, aperto nella pagina dell'annuncio —
prima c'erano due tasti che portavano alla registrazione.
- `candidati_senza_account(jsonb)` — nome, telefono (obbligatorio: e' come ti
  richiamano), email, mestiere, anni, citta', due righe, CV facoltativo
- `netlify/functions/candidatura-avvisa.js` — manda all'impresa l'email coi dati
  e **il CV allegato**; il `reply_to` e' il candidato, quindi l'impresa risponde
  e la risposta va dritta a lui. Il CV finisce anche nel bucket `cv-candidati`
  sotto `senza-account/<id>/`
- ⚠️ **Per email e non nel pannello** perche' un annuncio pubblicato senza
  account NON HA un pannello: non c'e' nessuna impresa iscritta a cui mostrarlo
- Freni: non due volte allo stesso annuncio · max →10← candidature in →24← ore ·
  CV solo PDF/foto fino a →3← MB · trappola anti-robot

⛔ **DIFETTO TROVATO COL COLLAUDO** (e chiuso): `candidati_lavoro.email` ha un
vincolo UNIQUE. La prima versione creava una riga nuova a ogni candidatura e
alla SECONDA candidatura della stessa persona il database rifiutava (→23505←).
Ora la riga si riusa e si aggiorna. E se quell'email appartiene a un candidato
GIA' ISCRITTO non si tocca niente e si dice di accedere — se no un estraneo,
scrivendo l'email di un altro, gli cambiava il profilo e lo candidava a sua
insaputa. Provato: profilo intatto ✅

**Collaudo passo 2**: →15← prove verdi + prova a clic sul sito vero (modulo
compilato, tasto premuto, email consegnata col CV allegato, `reply_to` = il
candidato). Righe di prova cancellate.

⚠️ **SECONDO DIFETTO, visto solo aprendo l'email VERA**: nella tabella usciva
`Citt&agrave;` invece di `Città`. L'etichetta era scritta come entity HTML e poi
ripassava dentro `esc()`, che le trasformava la `&` in `&amp;`. Dal codice e dal
sito non si vedeva. **Terza volta in due giorni che un difetto si vede solo
leggendo la mail vera dal connettore Resend.** Corretto e riprovato dal vivo: ora
dice «Città».

⛔ **NOTA DI METODO, costata un giro a vuoto**: `device_commit_files` puo'
rispondere «written» SENZA aver scritto davvero sul disco di Alex. E' successo
con la correzione qui sopra: lui ha lanciato il commit e git ha detto «nothing to
commit», perche' il file era ancora quello vecchio. **Dopo ogni scrittura sul suo
computer, ricontrollare che il file sia cambiato davvero** (`device_list_dir` e
confronto di dimensione/mtime) PRIMA di dargli la riga del push.

**⬜ RESTANO**: passo 3 (`offerta-lavoro.html`
esiste gia' e la sitemap `sitemap-offerte.js` si riempie da sola alla prima
offerta — quindi anche l'→1 errore← di Search Console si chiude da solo), passo 4
(collegare le guide sugli stipendi).

---

### ⬜ 2-bis. TROVALAVORO — il piano originale, per riferimento
Il muro e' UNA riga: `offerte_insert_owner` pretende `authenticated` + una riga in
`imprese`; `subappalti_insert_public` accetta `anon`. Per questo i subappalti sono
→6← e le offerte →0←. `offerte_lavoro` ha GIA' `nome_azienda`, `email`, `telefono`
e `impresa_id` puo' restare vuoto.
I →4← passi, in ordine:
1. **Aprire la porta** — pubblicare senza iscriversi, come il subappalto. Token
   nel link per gestire/chiudere il proprio annuncio (stesso schema dei subappalti)
2. **Candidarsi senza account** — nome, telefono, mestiere, anni, CV facoltativo.
   L'impresa riceve tutto per email. Riga in `candidati_lavoro` con `user_id` nullo
3. **Una pagina per ogni annuncio** — indirizzo proprio + sitemap, come
   `subappalto-annuncio.html`
4. **Collegare le guide stipendio** — «quanto guadagna un muratore» e simili sono
   lette da LAVORATORI (query vere di Search Console): li' c'e' il pubblico

### ⬜ 3. PICCOLE COSE RIMASTE
- `sitemap-offerte.xml` da' →1 errore← su Search Console dall'→8 ago←: e' VUOTA
  (→0← offerte nel database), non rotta. Si risolve da sola alla prima offerta.
  Meglio: dichiararla solo se contiene qualcosa
- **La seconda mail a tutti**, corta, sulla stellina «Metti per prima» — offerta,
  non ancora scritta. ⚠️ Mandarla la mattina presto (tetto Resend)
- **→3← ottobre**: guardare su Search Console se `sitemap-mestieri.xml` e' passata
  da →55← a →1.802← pagine rilevate, e se arrivano impressioni
- **A Roma non c'e' ne' un muratore ne' un idraulico** iscritto. →54← citta' su
  →106← non hanno nessuna impresa. Non si risolve col codice
- I →3← che hanno pubblicato un subappalto senza essere iscritti (LAKI
  COSTRUZIONI, Russo, pnc natale umberto): contatti gia' in tabella.
  [stated] 12 set, Alex: «di quelli adesso non mi importa»

---
---

## 🆕 IL 9 SETTEMBRE (sera) — DUE IMPRESE, UNO SPAZIO SOLO

Alex: «due imprese possono comprare la pubblicita' nello stesso momento, una paga e ha la pubblicita', l'altra paga e non ce l'ha perche' la prima e' stata piu' veloce». Tutto chiuso e pubblicato la stessa sera, →4← push.

### 🔍 LA CAUSA VERA, trovata guardando il database
Il vincolo di sovrapposizione su `annunci_pubblicitari` **c'era gia'** — ma copriva solo `stato='pagato'`. Le righe `pending` no. Quindi:
1. due imprese scrivevano due righe `pending` sullo stesso spazio+citta';
2. tutte e due arrivavano a Stripe e pagavano;
3. la prima diventava `pagato`; sulla seconda il database rifiutava l'update (→23P01←) e il webhook rispondeva →500←.

⛔ **Il problema non era la mancanza del controllo: era che nessuno gestiva il "no" del secondo cliente.** Soldi presi, nessuna pubblicita', nessun avviso a nessuno.

### ✅ FATTO E PUBBLICATO
- **La serratura** (→724d37a←) · `sql/prenotazione-spazio-pubblicitario.sql`: `prenota_spazio_pubblicitario()` con `pg_advisory_xact_lock` su spazio+citta', colonna `blocco_fino` (prenotazione valida →30← minuti, poi lo spazio si libera da solo), stato nuovo `rimborsato`. `pubblicita.html` non fa piu' l'INSERT a mano. La finestra dice quale dei due casi e': **gia' venduto** (con la data in cui si libera) o **lo sta comprando un altro adesso** (coi minuti veri)
- **Il rimborso automatico** (→724d37a←) · `conferma_annuncio_pagato()` decide al pagamento: o `pagato`, o `rimborsato`. Il webhook restituisce i soldi su Stripe, manda l'email al cliente, lo mette in lista d'attesa e avvisa info@. L'incasso si registra **solo** se l'annuncio e' attivo (prima un rimborso sarebbe finito nei conti come soldi incassati)
- **La porta vecchia chiusa** (→a8a56a9←) · tolto il permesso di INSERT diretto dal browser: l'unica strada e' la funzione. Fatto **dopo** il deploy, se no per qualche minuto nessuno poteva comprare
- **I carrelli persi si vedono** (→90f55ea←) · nell'admin: «Arrivano al pagamento» (%), «Lasciati a meta'» (quanti e quanti euro), «Rimborsati». In tabella tre stati veri: 🛒 Lasciato a meta', 🔁 Rimborsato, ⏳ **Sta pagando ora** (un `pending` dentro i →30← minuti e' un cliente in corso, non perso)
- **La mail di recupero** (→ce65e76←) · `netlify/functions/recupera-carrelli-pubblicita.js`, ogni ora: pesca gli ordini fermi da →2←-→48← ore e manda **una** email con spazio, citta', durata, prezzo e il tasto per finire. Non tocca chi sta pagando in quel momento; se lo spazio e' stato venduto nel frattempo l'email non parte (ma la riga si segna, se no ci riproverebbe ogni ora); mai un secondo sollecito. Colonna `promemoria_carrello`
- **Firenze chiuso** · l'ordine fermo dall'8 set (profilo-sx-1, impresa →131←, →13,50←€): Alex ha confermato «non ha piu' pagato» → `annullato`, spazio di nuovo libero

### 🧪 I banchi
- `prove-claude/banchi-fissi/carrelli/banco-carrelli.js` — fa girare il file VERO della mail su →8← situazioni con un finto Supabase e una finta Resend: →12← verdi. Togliendo il controllo «sta pagando adesso» ne diventano →3← rosse
- Le due funzioni SQL provate sul database vero con →11← scenari (righe di prova su una citta' finta, poi cancellate), piu' →2← dopo la chiusura della porta: INSERT diretto respinto, funzione ancora aperta

### ⏳ APERTI da qui
- **Il cron della mail carrelli non e' mai partito davvero** · va guardato nei registri Netlify (Functions → `recupera-carrelli-pubblicita`) dopo il primo giro
- **Il rimborso Stripe vero non e' mai stato provato** · serve un incrocio di pagamenti veri. La logica e' provata sul database; se il rimborso automatico fallisse, arriva a info@ un'email rossa che dice di farlo a mano
- **La prova a clic di Alex** · arrivare a Stripe, chiudere senza pagare, riprovare lo stesso spazio: deve uscire la clessidra ⏳
- **Numeri di oggi, troppo pochi per contare**: →3← ordini partiti in tutto, →2← pagati, →1← perso = →67%←. Il numero comincia a parlare dal decimo ordine

### 💡 Consigli dati e non ancora decisi
- Guardare **quali spazi vengono chiesti due volte**: se due imprese litigano per lo stesso cartello, quel cartello costa troppo poco (oggi hero →20←€/mese)
- Se la mail dei carrelli non la apre nessuno, il problema non e' la mail: e' il prezzo o la fiducia. Con →1←-→2← persone al mese la telefonata a mano e' ancora possibile

### ⚠️ Da ricordare
- Da Cowork in nuvola **Claude non ha le credenziali GitHub**: fa i commit, il `git push` lo lancia Alex (`cd ~/Downloads/trovaimpresa && git push`). Dal 9 set la riga gliela si da' sempre da soli, a ogni lavoro
- Git sul disco montato lascia `.git/index.lock` che l'app non puo' cancellare: serve il permesso di cancellazione nella cartella, se no il commit dopo si blocca

---

## IL 6 SETTEMBRE (notte) — IL GESTIONALE NEGOZIO E I NEGOZI CHE NON SI ISCRIVONO

Alex: «il gestionale negozio l'ho sempre lasciato indietro e ho sbagliato». Misurato quanto indietro, e provata la registrazione dal vivo per capire perché di negozi non se ne iscrive nessuno. **Nessun file toccato**: questo è il referto e la lista.

### 📏 QUANTO È INDIETRO, misurato
| | Imprese | Negozio |
|---|---|---|
| Righe | →12.672← | →5.410← |
| Sezioni | →26← | →16← |
| File js caricati | →23← | →6← |
| Commit negli ultimi →30← giorni | →228← | →47← |

⛔ **L'ultimo lavoro VERO sul negozio è del →30 agosto←.** Da lì solo due tocchi di massa (la chiave Supabase in →64← file, la spunta rapportini). Otto giorni in cui l'app delle imprese ha avuto →228← commit.

### ✅ LA REGISTRAZIONE NEGOZIO FUNZIONA — provata dal vivo il 6 set
Percorso fatto tutto: `iscriviti.html` → `registrazione-negozio` → modulo riempito con dati finti → fino al pulsante (NON premuto: Claude non crea account).
- pagina intera, →662← righe, →9← script aperti e →9← chiusi, `</html>` c'è
- →6← caselle: nome · email · password · tipo negozio (→17← voci + «Altro») · regione/provincia/città
- cascata provata: Lazio → →5← province → Rieti → →74← comuni ✅
- trappola anti-robot nascosta bene (`left:-9999px`, `opacity:0`, `tabindex:-1`, `aria-hidden`) ✅
- il trigger `completa_profilo_extra` copia `tipo_negozio` ✅ — e `errori_trigger` negli ultimi →30← giorni: **→0←**
- i →3← mesi di Premium regalati arrivano: →122← imprese su →122← hanno `piano='premium'`, →119← con scadenza ✅

⛔ **QUINDI I NEGOZI NON SI ISCRIVONO PERCHÉ LA PORTA È ROTTA: LA PORTA FUNZIONA.** Il problema è prima della porta.

### 🔴 Aperti — LA VETRINA (è qui che sta lo zero)
- ⛔ **Nella vetrina ogni negozio si chiamerebbe «Negozio»** · `cerca-negozi.html` riga →517← scrive il nome con `i.nome_negozio || 'Negozio'`, ma **la colonna `nome_negozio` NON ESISTE** in `imprese` (tolta il →19 ago←, il trigger lo dice nei commenti) e la riga →553← non la chiede nemmeno nel `select`. Quindi è sempre `undefined` → esce la parola «Negozio». Oggi invisibile perché i negozi veri sono →0←; si vedrebbe il giorno dopo il primo iscritto
- ⛔ **«Negozi» non sta nel menu in alto** · `cerca-artigiani` è linkata da →163← pagine, `cerca-negozi` da **→43←**. Sulla pagina stessa dei negozi il menu dice «Artigiani · Imprese · Professionisti». **Un negozio che cerca sé stesso su TrovaImpresa non si trova.** È la spiegazione più probabile dello zero: non disinteresse, invisibilità
- **Nessun `<form>` in nessuna delle →4← registrazioni** · il pulsante va col clic, ma **premere Invio non manda niente** — e sul telefono il tasto «Vai» della tastiera è quello che tutti premono
- **La password promette regole che non esistono** · sotto la casella c'è scritto «con maiuscole, numeri e simboli», il controllo vero è solo →8← caratteri (scelta di Alex, per non aggiungere attrito). Chiedere più del necessario in una registrazione accorciata apposta è attrito gratis
- **Altre →6← pagine nominano ancora `nome_negozio`**: `cerca-artigiani`, `cerca-imprese`, `cerca-professionisti`, `mappa`, `professionisti`, `profilo-impresa` (in `mappa` e `modifica-profilo` è già dietro un ripiego, negli altri va guardato)

### 🔴 Aperti — DENTRO IL GESTIONALE NEGOZIO
- ⛔ **Manca «Dal sito»** · un negozio ha una scheda pubblica e riceve richieste come tutti, e quelle richieste **non arrivano da nessuna parte**. È il collegamento marketplace → gestionale, l'unica cosa che questo gestionale ha e Fluida no
- **Mancano «Assistenza» e «Richieste»** · un negoziante dentro il suo gestionale non ha nessun modo di scrivere ad Alex, né per un problema né per chiedere una funzione
- **Manca la Chat con AI** (`js/gest-chat.js` non è caricato) · senza, **a un negozio il piano Pro non si può vendere**
- **Manca «Controlla prima di mandarlo»** (non è AI: sono regole normali) e **«✨ Compila con AI»** (`ai-integrazione.js` è già caricato: manca l'aggancio)
- **Gli elenchi sono ancora a carte** · `renderTabella()` compare →11← volte nell'app e →1← nel negozio
- **Il lavoro del 6 set notte non l'ha toccato** · l'ascoltatore di Invio/barra spaziatrice sta solo in `gestionale-app.html`, e nel negozio ci sono →5← «comandi che non sono comandi»

### ⛔ LA COSA STRUTTURALE — perché resta indietro
Non è disattenzione: **niente lo dice**. L'app ha →228← commit in →30← giorni, il negozio →47←, e nessun campanello ha mai suonato. Serve un **banco «stessa forma»** che confronti i due file (sezioni, funzioni condivise, js caricati, protezioni) e diventi **rosso quando l'app prende una cosa che il negozio non ha**. Senza quello, qualunque cosa si sistemi si riallontana in due settimane.

### 📋 LA FILA, nell'ordine consigliato
1. **A1** il nome vero del negozio nella vetrina (`nome_attivita`) — →10← min
2. **A2** «Negozi» nel menu in alto, da →43← a →163← pagine — ~→1← ora
3. **C1** il banco «stessa forma» — →mezza giornata←
4. **B1** la sezione «Dal sito» nel gestionale negozio — →mezza giornata←
5. **A3** le →6← pagine che nominano `nome_negozio` — →30← min
6. **A4** il `<form>` nelle →4← registrazioni — →30← min · **A5** il testo della password — →5← min
7. **B2** Assistenza e Richieste — →2← ore · **B3** «Controlla prima di mandarlo» — →2← ore · **B4** «Compila con AI» — →2← ore
8. **B5** Chat con AI — →mezza giornata← · **B6** `renderTabella()` — →3← ore · **B7** tastiera — →30← min

⚖️ **La domanda che resta aperta, e la decide Alex**: i negozi sono una strada da percorrere o no? In cinque mesi: →64← artigiani, →45← imprese, →6← professionisti, **→0← negozi**. Se la risposta è no, meglio dirlo adesso e smettere di trascinare quel file — non è una bocciatura, è tempo liberato. Se è sì, si parte da A1 e A2, che sono un'ora in tutto.

---

## 🆕 IL 6 SETTEMBRE (notte) — i quattro problemi rimasti dopo lo smontaggio

### ✅ Chiusi
- ⛔ **LE GEMELLE ADESSO SI CONTROLLANO DA SOLE** · le due formule scritte in due posti (i costi della sicurezza in `compRiepilogo()` + vista `gest_computo_totali`; il filtro sulla fase del noleggio in `gest-riepilogo.js` + `gest-report.js`) avevano sopra un commento che diceva «si cambiano insieme». **Un commento non è una protezione.** Adesso c'è `prove-claude/banchi-fissi/gemelle/banco-gemelle.js` — →46← verdi, →10← rosse col `--sabota` — che **non guarda le parole delle due formule: le fa GIRARE sugli stessi dati e confronta i numeri** (→36← numeri su →12← computi finti, →10← fasi per il noleggio). Traduce la vista SQL in un conto eseguibile invece di riscriverla, e **se incontra SQL che non sa tradurre dice BANCO CIECO invece di restare verde** (provato: →4← cecità simulate, →4← fermate). Conta anche i posti dove quei conti esistono: se ne nasce un **terzo**, rosso. Nessun file del sito toccato (`prove-claude/` è in .gitignore)
- **IL GESTIONALE RISPONDE SUBITO DOPO UN SALVATAGGIO** · commit →67f5355← · misurato prima dal vivo: →14← query e →436 kB← per aver cambiato una riga, di cui **→354 kB← e →1.619 ms← per il PREZZARIO** — →500← voci riscaricate per riempire una tendina che ha **una riga sola** e sta in una pagina che non stai guardando. L'→84%← dell'attesa. Il database ci mette →9,6 ms←: il tempo è tutto nel viaggio. ⛔ **La memoria c'era già** (`ppTutte`, la stessa che usa `ppCerca()`, svuotata già nei →4← punti giusti da `gest-sal-prezzario.js`): `computoForm` era l'unico che la ignorava. Cura: **una riga**. Collaudo dal vivo: prima apertura →800 ms← (→354 kB←, una volta sola), poi →155← · →147← · →278← ms con **→0 kB←**. Banco: `banchi-fissi/velocita/banco-prezzario-memoria.js` — →12← verdi
- ⛔ **DUE DELLE TRE IPOTESI SULLA LENTEZZA ERANO SBAGLIATE, e solo il numero lo diceva** · «ridisegno intero invece che della sola riga?» → rifare tutto l'HTML della finestra costa **→4 ms←**
- **SI ENTRA NEL REPARTO ANCHE DA TASTIERA** · commit →0323ebc← · la scheda era un `<div>` nudo e il cestino dentro un `<button>`: su una schermata con una scheda sola si poteva **cancellare** un reparto ma non **entrarci**. Adesso `role="button"` + `tabindex="0"` (resta un `<div>`: un `<button>` dentro un `<button>` non è HTML valido) e **un** ascoltatore in un posto solo per Invio/barra spaziatrice, che salta i comandi veri così il cestino non parte due volte. Anello del fuoco blu del sito in `css/gestionale.css` (senza, Chrome ne disegna uno **arancione**). Banco: `banchi-fissi/tastiera/banco-tastiera.js` — →18← verdi, →6← rosse col `--sabota`, →8← situazioni provate
- **LE SPIEGAZIONI: →690← → →307← parole (−→55%←)** · commit →0e1e1c9← · giro completo di tutte le →26← sezioni, portato ad Alex **prima** di toccare i file (pagina pubblicata, testo di oggi / proposto / perché). **→3← tolte** (*Agenda·Da fare*, *Fornitori*, *Report*: dicono a parole quello che si vede), **→15← accorciate** (dentro ognuna c'era una cosa vera sepolta sotto la descrizione di quello che si vede), **→2← tenute intere** (*Richieste* e *Assistenza*: non sono spiegazioni, sono la voce di Alex). Le →7← sezioni che non avevano niente **restano nude**: la regola non è «una a testa», è «una solo dove serve». Banco: `banchi-fissi/spiegazioni/banco-spiegazioni.js` — →12← verdi, →2← rosse col `--sabota`

### ⏳ Aperti, nati stanotte
- ⚠️ **IL BANCO DELLE GEMELLE LEGGE LA COPIA SCRITTA DELLA VISTA, NON QUELLA VERA** · la vista `gest_computo_totali` sta dentro Supabase; nel progetto c'è solo `sql/capitolo-costi-sicurezza.sql`. Il →6 set← le due erano **identiche** (verificato con `pg_get_viewdef`), ma se un domani la vista si cambia dal pannello di Supabase e la copia non si aggiorna, **il banco continua a dire verde confrontando con una vista che non esiste più**. → Chi cambia quella vista aggiorna anche il file, sempre. È scritto a lettere grosse dentro il banco
- ⚠️ **Il confronto dice che le due formule sono d'accordo, non che hanno ragione** · se sbagliano insieme resta verde. Dentro ci sono →3← chiodi piantati a mano (→917,88←, ribasso →157,44←, totale →2.019,92←), ma sono →3←
- **Altri ~→200 ms← da recuperare dopo il salvataggio** · si rileggono anche **SAL** (→505 ms←) e **cronoprogramma** (→315 ms←), che stanno nelle pagine →5← e →6← del modulo, cioè roba che non hai davanti. ⚠️ Da fare piano: il cronoprogramma si era **già rotto una volta** perché non si riallineava (difetto →2← del 6 set pomeriggio). Serve un banco che provi che il capitolo nuovo si vede lo stesso
- **Quando CREI una lavorazione nuova il messaggio arriva dopo l'attesa**, non prima (`await compVoceForm(nuovoId)` e poi il toast). Sulla modifica invece arriva subito, dopo →167 ms←. È una riga
- ⛔ **→20← altri punti del gestionale sono comandi senza essere comandi** · lo stesso schema della scheda del reparto (un elemento che non è `<button>`/`<a>` con dentro un `data-action`) sta in →21← punti: ne è stato acceso **uno**. Gli altri →20← sono elencati in `banchi-fissi/tastiera/ancora-da-fare.json` e la prova →4← del banco diventa rossa **se ne nasce uno nuovo**. Adesso accenderne un altro costa due parole: la macchina per la tastiera c'è già
- **→108← note dentro i moduli, →2.675← parole** — quattro volte quelle delle sezioni. Lette tutte: sono quasi tutte **della specie buona** (perché il costo del personale entra nel margine, cosa fa il ribasso, le spese anticipate senza IVA, sotto →15← crediti non si opera). Non toccate. Ma è lì che c'è il grosso del testo, se un giorno si vuole guardare
- 🔴 **LE →8← ISCRIZIONI PERSE SONO ANCORA FERME** (nata il 6 set mattina, non chiusa) · in «Richieste dei clienti» ci sono →8← artigiani con nome, telefono e mestiere che volevano iscriversi. Una telefonata a testa: «ti registro io, gratis». **È ancora l'unica cosa che può portare iscritti questa settimana** — il gestionale adesso è più veloce e più solido, ma non si vende da solo

### ⛔ Il metodo, che ha funzionato tre volte su tre
Numeri scritti PRIMA · una cosa per volta · banco verde · banco `--sabota` rosso · `node tools/controllo-push.js` · push di Alex · collaudo dal vivo ricontando gli STESSI numeri. Mai due lavori in un push solo.

---

## 🆕 IL 6 SETTEMBRE (sera) — lo smontaggio di gestionale-app.html

### ✅ Chiusi
- **Sei fette staccate, una per volta, con push e collaudo dal vivo in mezzo a ognuna.** →17.048← → →12.639← righe (−→4.409←, −→26%←):
  - **B · il Riepilogo** → `js/gest-riepilogo.js` (→744← righe) · commit →89a5a5e←
  - **D · la Squadra** → `js/gest-squadra.js` (→635←) · →c70688b←
  - **F1 · i dati azienda** → `js/gest-azienda.js` (→256←) · →3324292←
  - **F2 · i fornitori** → `js/gest-fornitori.js` (→323←) · →06acc79←
  - **E1 · mezzi e attrezzature** → `js/gest-mezzi.js` (→262←) · →f09e3f8←
  - **C1 · il decreto parametri** → `js/gest-decreto.js` (→236←) · →e51c443←
- ⛔ **RIPARATO UN BANCO CHE ERA ANDATO CIECO E DICEVA VERDE** · `chiusoDentro()` in `banco-fette.js` guardava qualsiasi riga del file: un IIFE annidato alla colonna →13← dentro `gest-riepilogo.js` gli ha fatto credere che il file fosse «chiuso», e **l'ha saltato** — niente controllo dei nomi doppi, cioe' cieco proprio sulla prova che evita lo schermo bianco. Trovato solo perche' «file aperti guardati» era rimasto →8← invece di →9←. Adesso guarda solo la prima riga vera. Da →18← a →42← verdi
- **Quattro aiuti comuni salvati dal taglio sbagliato** · `_giorniA` (la usano fatture e Riepilogo — le si e' tagliato intorno, due pezzi, con un cartello sopra), `cliIndirizzo`, `_rigaDato`, e i documenti del LAVORO che stavano in mezzo a quelli del fornitore
- **Prova →4← del banco allargata** · l'elenco `SERVONO` degli aiuti comuni era fermo a →9← nomi: aggiunti `_giorniA`, `_rigaDato`, `cliIndirizzo`

### ⏳ Aperti, nati oggi
- ⛔ **La fetta C · PREVENTIVI non si e' fatta** · →1.112← righe contigue, sembra facile, ma dentro ci sono **sei aiuti** che li chiamano altri file gia' staccati: `prevCache`, `impRiga`, `calcolaParcella` (gest-documenti-pdf, gest-fatture, gest-riepilogo), `_rigaSezione`, `_scriviRighePrev`, `AVVISO_SEZIONI` (gest-sal-prezzario). Staccarla vuol dire tagliare intorno in **sei punti**: si fa, ma da soli, non come sesta fetta di fila. E' uscito solo il pezzo pulito (C1, il decreto)
- ⛔ **La fetta F3 · CLIENTI non si e' fatta** · →3← pezzi lontani, →2← aiuti condivisi da schivare (`cliIndirizzo` per Riepilogo e Mappa, `_rigaDato` per i fornitori) e in mezzo `commForm`/`saveComm`/`docCommApri` — il **commercialista**, che coi clienti non c'entra. La fetta con piu' trappole per riga di tutte
- **Il NOLEGGIO e' rimasto dentro** · e' uscito solo il «parco mezzi». Nel noleggio c'e' il filtro sulla **FASE** (`fuori`/`rientrato`) scritto in due posti, `gest-riepilogo.js` e `gest-report.js`, che si erano gia' scollati una volta: quando si stacca, si guardano quei due insieme
- ⚠️ **Netlify ci mette piu' di prima** · alla fetta F1 il file nuovo rispondeva ancora →404← dopo →20← secondi. Non era rotto: stava ancora pubblicando. Prima di dire che qualcosa non va, riprovare dopo un minuto e mezzo
- **Da qui in poi si e' vicini al nucleo** · le →12.639← righe che restano sono gli aiuti comuni, le tabelle, il menu, lo stato condiviso, piu' i due blocchi intrecciati qui sopra. Spezzare il nucleo sarebbe peggio del male

---

## 🆕 IL 6 SETTEMBRE (mattina) — admin, pannelli, profilo, modulo cerca

### ✅ Chiusi
- **Le tre cose che aspettavano Alex sono FATTE** (detto da lui il 6 set): l'email di conferma col logo e' tornata al suo posto · le →23← mail di richiesta conferma sono partite · il push e' andato (ultimo commit →55f2104←)
- **Admin — le scritte si leggono** · misura di partenza da →16px← a →18px← (`html { font-size }`, la leva generale: si cambia SOLO quel numero), →76← scritte a misura fissa ingrandite a mano, i due grigi da →#999/#555← a →#5f6b7a/#3f4652←. Barra laterale da →240px← a →310px←
- **Admin — via il grafico «Crescita iscritti»** e le →5← spunte sulle caselle in cima. ⏳ Il codice che lo disegnava (~→250← righe di JS + CSS) e' rimasto nel file, spento: se non lo rivuole si butta
- **Admin — caselle «Hanno aperto il sito ieri / oggi»** · vista `visite_giorno` (sql/vista-visite-giorno.sql) + `netlify/functions/admin-visite.js`. Ieri →44←, ▲→22%← sopra la media di →36←
- ⛔ **Admin — RIPARATO UN GUASTO VERO: `_set` era chiusa dentro `caricaImprese`** · Recensioni restava su «Caricamento...» per sempre e Segnalazioni scriveva «⚠️ Errore caricamento» pur non avendo nessun errore (il server rispondeva `{"success":true,"data":[]}`). Le due caselle sulla dashboard mostravano un trattino. Spostata fuori: riparate tutte e quattro le cose insieme
- **Admin — sezione «📞 Richieste dei clienti»** (ha preso il posto di «Preventivi») · legge `richieste_clienti`, che dal →21 lug← raccoglieva chi lascia il numero sui moduli «cerca» e che **nessuna pagina apriva**. Aggiunta alla lista bianca di `admin-dati.js`
- **Tolti →6← doppioni da `richieste_clienti`** (→20← righe → →14←) · stessa persona salvata →2←/→3← volte a →2-3← secondi di distanza, tutti fra il →27 lug← e il →2 ago←. La causa era gia' chiusa dal →2 ago← (commit →4d70df8←: tasto che si spegne + rifiuto lato server entro →2← minuti). Copia di sicurezza nella tabella `zz_doppioni_richieste_20260906`, sql in `sql/pulizia-doppioni-richieste-clienti.sql`
- **I 4 pannelli — certificazioni dentro il profilo**, via la casella dalla Dashboard
- **I 4 pannelli — via la pagina «👤 Il mio profilo»** · era la stessa roba di «Modifica profilo» ma da guardare e basta. Adesso il menu porta dritto al modulo
- **I 4 pannelli — via l'etichetta «⏳ In attesa di verifica»** (scelta di Alex: a tutti, sempre)
- **I 4 pannelli — scritte piu' grandi**, stessa leva dell'admin (→18px←) + →81/107/108/111← scritte fisse ingrandite
- **Profilo (`modifica-profilo.html`) rifatto** · titolo «✏️ Completa il tuo profilo» · una griglia sola per tutta la pagina (i blocchi con `display: contents`: prima ogni blocco chiudeva la riga a meta') · →6← titoletti inutili tolti · mappa richiusa · da →6.724px← a →5.034px← di altezza (**→-25%←**) · ogni sezione divisa da una linea grigia
- **Profilo — le caselle nascono bloccate** · si apre da leggere; ogni titolo ha a destra «✏️ Modifica» che sblocca SOLO il suo gruppo. →81← campi bloccati all'apertura
- ⛔ **DUE TRANELLI DA RICORDARE** · (1) con `display: contents` **ogni titolo e' il primo figlio del suo blocco**: la regola `.card-header:first-child`, messa per togliere la linea al primo, la spegneva a TUTTI (c'era in →2← punti). (2) una regola piu' specifica (`.type-section.visible .card-header`) si mangiava il margine dove la linea doveva stare. Sintomo identico in tutti e due i casi: «la linea non si vede»
- **Profilo — →8← campi nuovi**: prestazioni (una per riga → colonna `prestazioni`), orari, assicurazione RC (compagnia + scadenza), sopralluogo gratuito, consulenza online, aperto il sabato, e per le sole imprese SOA / ISO 9001 / white list antimafia. Erano tutte colonne che il database aveva gia' e che **nessuna pagina riempiva**
- **Profilo — →3← campi tolti**: terzo mestiere e terza professione (erano →4← modi per dire la stessa cosa), numero albo nascosto a chi non e' professionista
- **Profilo — gli anni di esperienza si calcolano** dall'anno di inizio: non invecchiano e non si contraddicono piu' (nel profilo di Alex dicevano →5← anni con anno →2009←, cioe' →17←). La colonna `anni_esperienza` resta e continua a riempirsi, perche' la leggono scheda pubblica, pannelli, admin e registrazioni
- ⛔ **Il modulo «cerca» adesso chiede PRIMA chi sei** (`cerca-imprese`, `cerca-artigiani`, `cerca-negozi`, `cerca-professionisti`, `professionisti`) · su →14← richieste vere **→8← erano artigiani che si proponevano** («Eseguo tutti i lavori», «sono J D Costruzioni», «muratore con partita IVA»). Il cartello giallo che diceva «questo form non serve a iscriversi» non lo leggeva nessuno. Adesso c'e' un bivio: **🔍 Cerco** apre il modulo · **🔧 Offro io questo servizio** porta alla registrazione gratuita. Il modulo non esiste finche' non si sceglie
- **Radiografia del pannello admin** · →24← voci aperte una per una sul sito vero: →21← funzionano, →2← erano rotte (riparate), →7← vuote a zero. Pagina pubblicata come artefatto

- ✅ **CHIUSA la voce →6← — «il noleggio prenotato contato come spesa»** · era vera: `gestionale-app.html` prendeva ogni noleggio con l'uscita nel mese **senza guardare la fase**, quindi un mezzo promesso ma ancora in piazzale abbassava l'utile per soldi mai usciti. Fasi: `prenotato` · `fuori` · `rientrato`. Adesso contano solo `fuori` e `rientrato`, e la stessa regola e' stata messa **anche nel Report** (riga →15263←): se i due filtri si scollano, Riepilogo e Report tornano a dire due utili diversi. Le righe vecchie senza `fase` continuano a contare. Banco: `prove-claude/banchi-fissi/noleggio/prova-nol.js` — →5← verdi. ⚠️ Oggi nel database non c'e' nessun noleggio «prenotato» (→2← fuori, →1← rientrato): il difetto non mordeva ancora, avrebbe morso al primo mezzo prenotato
- ✅ **CHIUSA la voce →7← — «le parole del cantiere»: era GIA' FATTA** il →5 set← notte e il quaderno aveva una riga vecchia. Il vocabolario `PAROLE` + `_p()` + `adattaParole()` in `gestionale-operatore.html` copre impresa/artigiano (predefinito), professionista («Su cosa hai lavorato — sopralluogo, rilievo, deposito in Comune») e negozio («Cosa hai fatto — scarico bancali, riordino magazzino»). In `gestionale-app.html` di «premiscelato» non c'e' traccia. La parola «cantiere» resta solo nei commenti del codice

- ✅ **CHIUSA la voce →5← (primo pezzo) — LA TIMBRATURA** · negli altri gestionali da cantiere (Fluida, Connecteam) la mattina l'operaio fa UNA cosa: preme «Entrata». Qui l'unico modo di segnare le ore era «Segna la giornata», che si compila a fine turno **a memoria** — e spesso non si compilava. Adesso in cima all'app c'è un pulsante grosso Entrata/Uscita, la striscia verde «Sei entrato alle 07:42 — 3h 18m» che sale da sola, e l'elenco della giornata col totale. **Funziona SENZA CAMPO**: la timbratura si scrive prima sul telefono (`localStorage`), si vede subito, e parte da sola quando torna la rete — si può anche chiudere l'app. Tabella `gest_timbrature` (→12← colonne, →4← regole RLS che ricalcano quelle dei rapportini: preposto e segretaria vedono tutti, l'operaio solo i suoi), indice unico su `(user_id, client_id)`: se la spedizione si ripete Postgres risponde →23505← e per noi vuol dire «era già arrivata», non un errore — senza quello una timbratura riprovata →3← volte diventava →3← entrate. Permesso: lo stesso dei rapportini. Banco: `prove-claude/banchi-fissi/operatore/banco-timbratura.js` — **→20← verdi**, e togliendo il riconoscimento del 23505 diventa rossa proprio la coda che non si svuota mai. ⚠️ **NON scrive dentro `gest_ore`**: se lo facesse le ore si sommerebbero a quelle scritte a mano in «Segna la giornata» e la busta paga verrebbe doppia. Per adesso è un registro a parte

- ✅ **LE ORE NEL GESTIONALE DEL TITOLARE** (il seguito della timbratura, chiesto da Alex il 6 set) · «Agenda operatore» adesso ha **due linguette**: «Da fare» (quello di prima) e «Ore fatte». Scelta di Alex: NON una voce nuova nel menu, che sarebbe stata la →25ª←. Dentro: mese avanti/indietro, →4← caselle in cima (ore timbrate · ore scritte a mano · giornate aperte · chi ha timbrato), una riga per persona che si apre sui giorni, e «⬇️ Scarica per Excel» (CSV con `;` e BOM: Excel italiano apre le colonne giuste e legge gli accenti). **Le ore timbrate e quelle scritte a mano stanno affiancate e NON si sommano mai** — sono due misure della stessa giornata, sommarle raddoppierebbe la busta paga. ⚠️ Niente filtro per reparto: `gest_ore` ha `mestiere_id`, `gest_timbrature` no (il telefono non chiede il reparto) — filtrarne una sola darebbe due numeri non confrontabili in silenzio, quindi si contano le ore di tutta l'azienda e la scritta in cima lo dice. **La giornata rimasta aperta** (entra e non timbra l'uscita: succederà spesso) si segnala in arancione e il titolare ci mette lui l'orario: si AGGIUNGE una riga uscita con `corretta_da`, la riga dell'operaio non si tocca mai — colonne nuove `corretta_da`, `corretta_il`, `quando_originale`. Chi la vede: solo il titolare (gestionale-app.html è già suo). Banco: `prove-claude/banchi-fissi/ore/banco-ore.js` — **→26← verdi**, e togliendo la protezione sul doppio tocco diventa rossa proprio quella (due entrate di fila rubavano mezz'ora all'operaio)

### ⏳ Aperti, nati oggi
- **Le →8← iscrizioni perse** · in «Richieste dei clienti» ci sono →8← artigiani con nome, telefono e mestiere che volevano iscriversi e sono finiti nel cassetto. Una telefonata a testa: «ti registro io, gratis». **E' la cosa di oggi che puo' portare iscritti questa settimana**
- **Il pannello admin sul telefono resta scomodo** · la barra laterale e' fissa a →310px← su →390px← di schermo. Serve un menu «a panino» che si apre e si chiude
- **Anni di esperienza del professionista** · li' non si calcola: manca l'anno di inizio attivita' nella sua sezione
- **Il codice del grafico «Crescita iscritti»** e' ancora dentro `admin.html`, spento e inoffensivo. Da buttare quando Alex e' sicuro di non rivolerlo
- **`_to_delete/`** · dentro ci sono →2← file di lock lasciati da git quando Claude lo lancia dal suo collegamento (non ha il permesso di cancellare sul computer di Alex). Da svuotare a mano
- ⚖️ **Solo →1← delle →14← richieste clienti ha il consenso registrato** (`consenso_at`): le altre →13← sono arrivate prima che il modulo iniziasse a segnarlo. Da far vedere a chi segue la privacy prima di richiamare gente di luglio
- ⚖️ **Da tenere d'occhio per una settimana**: se dopo il bivio arrivano meno richieste ma vere, ha funzionato. Se arriva zero di tutto, il problema non era il modulo — e' che sul sito arrivano artigiani e non clienti, e li' si cambia dove si fa pubblicita'
- ⏳ **Le →23← conferme**: le mail sono partite, ma al →6 set← mattina il database segna ancora →24← non confermate. E' normale: partire non vuol dire cliccare. Da ricontare fra →2-3← giorni

---

## 🆕 IL 6 SETTEMBRE — i tre punti del prompt

### ✅ Chiusi
- ⛔ **SERA: nel modello dell'email di conferma dentro Supabase e' finito il CODICE del banco `banco-logo-email.js`** (incollato per sbaglio, restava negli appunti). Salvato: chi si fosse iscritto avrebbe ricevuto pagine di codice **senza `{{ .ConfirmationURL }}`**, cioe' nessuno sarebbe riuscito a entrare. Scoperto per caso guardando una foto. Nessun danno: il →5 set← non si e' iscritto nessuno, e fino al →4 set← le conferme arrivavano nello stesso minuto. **RIMESSO A POSTO** con `Reset template`: adesso c'e' l'email standard di Supabase — brutta e in inglese, ma col link giusto. ⏳ **DA FINIRE**: rimettere l'email col logo, che sta in `docs/email-conferma-iscrizione.html` (basta `node tools/modello-email.js --scrivi`)
- **`tools/modello-email.js`** · legge e riscrive il modello dell'email di conferma da riga di comando (Management API, chiave `sbp_` in `$env:SUPABASE_ACCESS_TOKEN`). Prima di scrivere controlla che sia un'email vera: se il link di conferma non compare →2← volte, o il testo comincia con `#!`, **si rifiuta**. Fa sempre una copia di quello che c'era in `docs/`. Banco: `prove-claude/banchi-fissi/conferme/banco-modello-email.js` — →8← verdi, →3← rossi col controllo spento. ⏳ Alex non ha ancora creato la chiave
- **Il tetto delle mail all'ora NON era un problema**: misurato, e' →30← email/ora con l'SMTP suo (Resend, `noreply@trovaimpresa.com`), e le mail da mandare sono →23←. Passano tutte in un colpo. La protezione messa in `rimanda-conferme.js` resta come rete di sicurezza, ma non serviva
- **Il programma delle conferme adesso regge il tetto di mail all'ora** · Supabase accetta solo un tot di mail di conferma per ora; superato il tetto risponde →429←. Prima il programma scriveva ERRORE accanto alla persona e passava oltre: quella persona restava fuori e nessuno se ne accorgeva. Adesso un →429← non e' un errore ma un «riprova»: aspetta →1←, →5←, →15←, →30←, →60← minuti e ritenta con la stessa persona. E si segna chi ha gia' ricevuto in `tools/conferme-mandate.txt` (in .gitignore: dentro ci sono le email degli iscritti), cosi' se si ferma a meta' e lo rilanci riparte da dove era e a nessuno arrivano due mail uguali. Aggiunte due parole: `--quante 3` (ne prova solo 3) e `--tutti`. Banco: `prove-claude/banchi-fissi/conferme/banco-tetto-mail.js` — →7← verdi; col file di prima →6← rossi. ⏳ **Manca solo**: Alex approva il testo dell'email (Supabase → Authentication → Emails → Confirm signup) e legge se l'SMTP e' suo o quello incluso, poi si lancia
- **Ricontati i numeri dal database**: →117← vere · →93← confermate · →24← no · →1← doppione («ms gruop», stesso telefono della →163←) → **→23← mail**. Controllato in piu' che nessuno dei →24← abbia gia' confermato di nascosto: nessuna mail sprecata. ⚠️ Il massimo di iscritti VERI in un giorno e' →6← (→4 ago← e →22 lug←): i →7← del →5 set← erano gli account finti del collaudo
- **`tools/rimanda-conferme.js` legge di nuovo** · adesso vuole la **chiave di servizio**, passata da fuori (`$env:SUPABASE_SERVICE_ROLE_KEY`), MAI scritta in un file. Se manca si ferma e spiega a clic dove prenderla; se incolli per sbaglio quella pubblica se ne accorge e si ferma. Contati oggi dal database: →117← imprese vere, →93← confermate, **→24← non confermate**, di cui →1← si salta (doppione: «ms gruop», stesso telefono di una gia' dentro) → **→23← mail da mandare**. Banco: `prove-claude/banchi-fissi/conferme/banco-chiave-servizio.js` (→7← verdi; col file di prima →5← rossi). ⏳ **Manca solo**: Alex lancia il programma con la chiave, e prima approva il testo dell'email (sta in Supabase → Authentication → Emails → Confirm signup, NON nel sito)
- **Il controllo colonne-fantasma adesso vede anche gli indirizzi REST scritti a mano** (voce →14←-bis, quella della mappa) · `prove-claude/controllo-colonne.js` guarda le stringhe `rest/v1/<tabella>?select=…&order=…&colonna=eq.…` e le confronta con `colonne-vere.txt`. Prima guardava →1278← punti; adesso ne guarda **→1322←**: →1278← `.from(...)` + **→44← indirizzi REST** che prima non vedeva nessuno. E lo SCRIVE nel referto, cosi' si sa quante strade ha guardato. Banco: `prove-claude/banchi-fissi/controllo/banco-indirizzi-rest.js` (→8← verdi; col controllo di prima →5← rossi)
- **`colonne-vere.txt` rifatto** (era di ieri e gia' vecchio) · dava →4← falsi allarmi su `gest_spese.creato_da` e **non aveva `imprese_pubbliche`**, la vista nuova, usata in →98← punti: cioe' la tabella piu' importante del sito non era controllata da nessuno. Adesso →128← tabelle. Copia di prima in `colonne-vere-prima-6set.txt`
- **L'operaio legge solo i rapportini SUOI** · `gest_rapportini_team_read` chiedeva solo «hai la spunta rapportini». Adesso: il **titolare** li vede tutti (regola sua, non toccata), **preposto e segretaria** li vedono tutti (il capo squadra che scrive le ore per la squadra deve vederli), l'**operaio** solo quelli firmati da lui. Scelta di Alex il 6 set. `sql/rapportini-solo-i-suoi.sql`, gia' applicato al database. Banco: `prove-claude/banchi-fissi/operatore/permessi-rapportini.sql` — →9← verdi; **col permesso di prima →3← rosse** (2, 3 e 4). ⚠️ A schermo non cambia niente: `gestionale-operatore.html` filtrava gia' `creato_da`; il buco era solo nel database, cioe' proprio dove uno poteva chiedere i rapportini degli altri senza passare dalla pagina

### ⚖️ Ancora da decidere — il punto 4 (i gestionali da cantiere degli altri)
Alex il 5 set aveva detto: **niente si costruisce senza avermelo chiesto prima.**
Le →4← cose che agli altri (Fluida, busybusy, Connecteam, Raken) ci sono e qui no:
timbratura entrata/uscita · funziona senza campo (offline) · GPS sulla timbratura ·
ferie/permessi/malattia dall'app. La domanda e' sempre quella: *un'impresa
smetterebbe di pagare TrovaImpresa se questa cosa non ci fosse?*
⚠️ Se se ne fa uno, **timbratura e offline vanno insieme**: una timbratura che si
perde senza campo e' peggio di non averla.

## 🆕 NATI IL 5 SETTEMBRE (sera) — dal collaudo con l'operaio vero

### 🔴 Da sistemare
- ✅ **`tools/rimanda-conferme.js` non funziona piu'** — CHIUSO il 6 set (vedi sopra) · legge `imprese` con la **chiave pubblica** e vuole `email` e `email_confermata`, che dalla vista pubblica non escono. Da oggi trova →0← righe. ⛔ Va fatto girare con la **chiave di servizio** (ce l'ha solo Alex). E' il programmino che rimanda la conferma ai →24← iscritti che non l'hanno cliccata
- ✅ **Il controllo colonne-fantasma non guarda gli indirizzi REST scritti a mano** — CHIUSO il 6 set (vedi sopra) · e' la voce →14←, ma peggio: `mappa.html` chiedeva →5← colonne che NON esistono (`nome_negozio`, `ragione_sociale`, `nome_impresa`, `categoria`, `via`), il database rispondeva **400** e **la mappa era vuota da chissa' quanto**. `controllo-colonne.js` guarda solo i `.select({...})`, non le stringhe `rest/v1/...?select=`. Sistemata la mappa (→75← spilli), NON sistemato il controllo
- ✅ **L'operaio legge i rapportini dei colleghi** — CHIUSO il 6 set (vedi sopra) · `gest_rapportini_team_read` chiede solo il permesso «rapportini», non che il rapportino sia suo. Meno grave dei lavori (li' si poteva SCRIVERE), ma e' lo stesso tipo di buco · decide Alex

### ⚖️ Decide Alex
- ✅ **L'operaio finto RESTA** (deciso da Alex il 5 set) · nel database c'e' un secondo account vero (`prova.operaio@trovaimpresa.com`, codice PROVA1) + la persona «PROVA Operaio (finto, di Claude)» in Squadra + il lavoro «PROVA di Claude — potatura siepe» di oggi. **Serve**: senza, il collaudo dei permessi non si puo' rifare. Ma si vede nella tua Squadra. Tenere / buttare
- **Controllare l'admin** · `admin.html` chiede la password e Claude non entra. Sul database l'eccezione del fondatore funziona (vede →117← imprese), ma il collaudo vero e' →4← clic di Alex: entrare e guardare che l'elenco imprese e la card «Da dove arrivano» ci siano

### 🆕 Dal GIRO SUI 4 RUOLI (5 set, notte)
- ✅ **Il NEGOZIO non poteva scrivere il rapportino** · `gestionale-negozio.html` aveva →7← spunte invece di →8←: mancava **`rapportini`**, quella che accende «Segna la giornata». Chi veniva invitato da li' poteva solo segnare una spesa. CHIUSO: spunta aggiunta, spiegazioni sotto ogni spunta, preset dei ruoli allineati, e portata li' anche la **protezione dai doppioni** del →14← agosto che mancava
- ✅ **L'app dell'operaio non leggeva piu' il tipo dell'impresa** · l'avevo rotto io chiudendo `imprese`. Non dava errore (try/catch): al **collaboratore di studio** le pratiche si sarebbero chiamate «Lavori». CHIUSO con `gest_tipo_impresa(id)`
- ✅ **LE PAROLE ADESSO CAMBIANO COL MESTIERE** (fatto il 5 set, notte) · vocabolario `PAROLE` + `_p()` in un posto solo, e `adattaParole()` riscrive quello che nell'HTML e' gia' stampato. Lo studio legge «Su cosa hai lavorato — Es. sopralluogo, rilievo, deposito in Comune» e «Soldi usciti per questa pratica»; il negozio «Cosa hai fatto — Es. scarico bancali, riordino magazzino». La parola «cantiere» a schermo non c'e' piu'. // vecchia nota: ⚖️ LE PAROLE DEL CANTIERE · il motore va per tutti e →4← i ruoli, ma le SCRITTE sono da muratore. `etic()` cambia solo «Lavori→Pratiche» in →4← punti; restano com'erano: «Cosa avete usato» con esempio *«3 sacchi di premiscelato, 20 m di tubo, mezzo bancale di laterizi»*, «Soldi usciti per questo **cantiere**», «Chiedi al capo di metterti su un **cantiere**», e l'esempio della dettatura *«finito l'intonaco della scala»*. Un geometra e un commesso di ferramenta leggono di premiscelato. **Decide Alex**: si cambiano le parole per ruolo (mezz'ora) o si lascia?
- ✅ **Le →3← imprese finte RESTANO** (deciso da Alex il 5 set) · «PROVA Impresa edile», «PROVA Studio tecnico», «PROVA Ferramenta», ognuna col suo operaio vero. Hanno `is_test` acceso: sul sito non si vedono (controllato: vista pubblica →93←, finte →0←). Servono per rifare il giro sui →4← ruoli quando si tocca qualcosa

### ✅ Chiusi il 5 set (sera)
- **L'artigiano ha di nuovo Squadra, Agenda operatore e Carte** (da →21← a →24← voci di menu). Non era una svista: era la scelta del →21← ago, di prima che nascesse il gestionale operatore
- **Il gestionale si apre sulla schermata dei reparti**, ma tornando dal Noleggio si rientra nel reparto (bigliettino con scadenza di →10← secondi)
- **La prima schermata dell'operaio e' un bottone**: «📝 Segna la giornata» a →109← px dall'alto invece di →520←, calendario in fondo
- **L'app operaio entra nel gestionale**: pulsante accanto al Noleggio, card in Squadra, QR sulla scheda della persona
- **L'operaio rilegge e corregge le sue spese** (colonna firma `creato_da` + →3← regole RLS)
- **Il lavoro di oggi in cima e gia' scelto** dentro «Segna la giornata»
- **L'operaio tocca solo i lavori suoi, e solo lo stato** · prima poteva segnare fatto, cambiare il PREZZO e riscrivere QUALSIASI lavoro dell'azienda. `sql/operaio-solo-i-suoi-lavori.sql`
- **Tolti all'operaio i mezzi e i reparti degli altri**
- ⛔ **L'ELENCO ISCRITTI NON SI SCARICA PIU' IN BLOCCO** · prima chiunque, anche senza account, si portava via →117← imprese con →117← email, →116← telefoni, →66← P.IVA e →117← date di scadenza del Premium. Adesso: vista `imprese_pubbliche` (→62← colonne, niente contatti e niente conti), `scheda_impresa(id)` per una scheda alla volta, `impresa_gia_iscritta()` che risponde si/no. Misurato dal sito vero con la chiave pubblica: **da →117← a →0←**
- **La mappa e' tornata a funzionare** (era un difetto vecchio, non di oggi)

---

## 📌 LA FILA — l'ordine di lavoro (5 settembre 2026)

I due prompt di Alex (4 e 5 set) sono stati messi insieme in UNA lista sola.
Le voci **A, B, C** stavano solo nel primo prompt e nel secondo erano sparite:
sono rientrate. La **D** e' nata oggi. I numeri sono quelli del prompt del 5 set.

### 🔴 Rompono qualcosa a un cliente vero
- ✅ **1. Preventivo: gli allegati non arrivavano** — FATTO e provato dal vivo il 4 set (notte)
- ✅ **2.** Cancellare una conversazione lato impresa — **FATTO il 5 set**: adesso il bottone si chiama «📥 Togli dal mio elenco» e non cancella piu' niente (vedi sotto)
- ⚖️ **3.** `pannello-negozio.html` «rimasto indietro» — **CONTROLLATO il 5 set: tutte e due le cose descritte sono GIA' A POSTO nel codice.** (1) La testata: il blocco `dash-hero` del negozio ha lo **stesso md5** di quello dell'artigiano (→5b201db8f827←), «Riposiziona» compreso — la differenza di →2← occorrenze erano →2← righe di commento. (2) La copertina: tutti e →4← i pannelli scrivono in `${impresaCorrente.user_id}/banner...`, **identico**; nessuno usa piu' l'id dell'impresa, e la regola del bucket chiede proprio `auth.uid()`. (3) Le «→4← carte del gestionale»: il negozio ha il suo `PORTE_GESTIONALE` e porta a `gestionale-negozio.html`, che e' il SUO gestionale — non e' un pezzo mancante. Le uniche sezioni diverse sono volute: il negozio ha «I miei prodotti» e «Foto» al posto di «Certificazioni» e «Foto dei lavori». ⛔ **Quello che NON si puo' fare e' la prova dal vivo: nel database ci sono →0← negozi.** Decide Alex: si crea un negozio finto per provare quel ramo (idea gia' parcheggiata), oppure la voce si chiude cosi'
- ✅ **4.** Bandi & Opportunita' — **CHIUSA il 5 set: era gia' risolta.** La Netlify Function c'e' (`netlify/functions/importa-bandi.js`) e `importa-bandi.html` la usa. E il CORS non c'entra piu': adesso Alex scarica il JSON a mano da incentivi.gov.it e lo carica con una casella file, quindi il browser non chiama nessun sito esterno
- ✅ **5.** Il tasto «📱 Mobile» dell'Anteprima — FATTO il 5 set: la causa era un `!important` in `css/mobile.css`, non la funzione

### 🟠 Sbagliano un numero o nascondono qualcosa
- ✔️ **6.** Il noleggio «prenotato» contato come spesa — **CONTROLLATA il 5 set: ANCORA VERA, e piu' precisa di come era scritta.** `gestionale-app.html` riga →4218←: `NOLR.filter(x => thisMonth(x.data_uscita))`, e la lettura (riga →4096←) prende `importo,data_uscita` **senza filtrare la fase**. Quindi conta come spesa del mese ogni noleggio la cui uscita cade in questo mese, anche se il mezzo e' ancora in piazzale. Decide Alex se un mezzo promesso ma non uscito deve pesare sull'utile
- ✅ **8.** Prodotti e Marchi del negozio — FATTO il 5 set: card «🧱 Cosa trovi qui» sulla scheda pubblica. ⚠️ Nel database ci sono →0← negozi: oggi non la vede nessuno
- ✅ **A.** Le prestazioni del professionista — **FALSO ALLARME, chiusa il 5 set**: la casella ESISTE GIA', in `pannello-professionisti.html` → riquadro «🛠️ Prestazioni offerte» (`#profilo-prestazioni`), con le spunte, i comuni di competenza, albo e RC, e `salvaPrestazioniProfilo()` che scrive davvero la colonna. La voce diceva «nel pannello»: nel pannello c'e'
- ✅ **9.** La visita collegata all'iscrizione — **FATTO il 5 set** (vedi sotto)

### 🟡 Due minuti a testa
- ⚖️ **10.** Protezione password deboli — **NON SI PUO' FARE sul piano FREE**: sotto l'interruttore Supabase scrive «Only available on Pro plan and above» (Pro ~→25←$ al mese). L'avviso di sicurezza **restera' li' finche' il piano e' Free**: non e' un difetto da sistemare, e' una funzione che non c'e'. ⚠️ Fatto invece quello che il Free permette: **lunghezza minima della password da →6← a →8←** (scelta di Alex il 5 set, opzione →2← su →3←). «Password requirements» lasciato vuoto apposta: la registrazione e' stata accorciata il →4← set per non far scappare nessuno, e chiedere lettere+numeri e' attrito proprio li'. Da riprendere quando ci saranno piu' iscritti
- ✅ **11.** `recensioni-impresa.html` in sitemap — FATTO il 5 set (`sitemap-recensioni.xml`)
- ✅ **12.** `nol_mezzi` BUTTATA il 5 set, col «si» di Alex. Controllato prima: →1← riga sola (l'escavatore), gia' in `gest_mezzi` con lo STESSO id; nessuna chiave esterna, nessuna vista; la nominava solo `js/cestino.js`, tolta insieme. Dopo: noleggi →3← e foto →1← intatti. Copia della riga in `prove-claude/nol_mezzi-ultima-copia-5set.txt`
- ✅ **B.** Le scritte sotto i →13← px — FATTO il 5 set: footer a →13←px su →19← pagine e in →16← email. Le →4← regole CSS erano gia' state buttate il →3← set (la voce era vecchia)

### 🔧 Attrezzi rotti — non li vede il cliente, ma ci fanno perdere difetti
- ✅ **13.** `gestionale-config.html` — RIPRESO dalla storia di Git il 5 set (`d465677`) e rimesso a posto. Vedi sotto. // vecchia nota: TRONCATO · **guardato il 5 set: e' PEGGIO del previsto — la pagina e' MORTA DEL TUTTO** (uno `<script>` senza chiusura fa fallire tutto il blocco: niente login, niente elenchi, schermo bianco sotto il titolo). Anche la versione ONLINE e' troncata allo stesso punto, quindi il pezzo buono sta solo nella storia di Git · **aspetta il recupero da Alex**
- ✔️ **14.** Il controllo colonne-fantasma non vede `.update(variabile)` · ⚠️ la strada REST e' stata chiusa il 6 set, QUESTA (il `.update(variabile)`) e' ancora aperta — **CONTROLLATA il 5 set: ANCORA VERA, e si vede il perche'.** `prove-claude/controllo-colonne.js` riga →189←: `/\.(update|insert|upsert)\(\s*(\{|\[\s*\{)/` — pretende una **graffa** subito dopo la parentesi. `.update(dati)`, dove `dati` e' una variabile riempita con `Object.assign`, per lui non esiste. E' esattamente cosi' che il difetto della colonna `albo` e' sopravvissuto giorni
- ✅ **15.** `colonne-vere.txt` — **RIFATTO il 5 set.** Era fermo al →30← agosto e dava **→20←** falsi allarmi (non →15←: erano cresciuti). Aggiornate `gest_mezzi`, `supporto_messaggi`, `preventivi`, `preventivi_safe`, `imprese`; tolta `nol_mezzi`, che non esiste piu'. Adesso il controllo dice «**Nessuna colonna fantasma**»
- ✔️ **16.** Il banco dei preventivi del →29← agosto — **CONTROLLATO il 5 set: ANCORA SCADUTO, e adesso si sa perche'.** Fatto girare: **si rompe subito**. Ritaglia `calcolaParcella` e `impRiga` da `gestionale-app.html` e le fa girare da sole, ma quelle funzioni adesso usano `_cent`, `_centMult` e `_centPerc`, che stanno in `js/centesimi.js` — e il banco quel file non lo carica. Si sistema caricando `js/centesimi.js` prima, e spostando il banco in `banchi-fissi/`

### 📋 Concordati, mai iniziati
- **17.** Domande guidate per tipo di lavoro nel modulo preventivo
- **18.** Mail di riepilogo al cliente + pulsante WhatsApp dopo l'invio
- **19.** «Copia il link» della pagina recensioni nel pannello
- **20.** Richiamo automatico a →7← giorni + «conferma la mail» ai →24←
- **21.** Homepage piu' compatta sul telefono (dopo i difetti del pannello pubblico)
- **22.** Guide impianti con la Parte E della Tariffa Lazio (Alex deve allegare la Parte E)
- **23.** Allargare il banco delle pagine alle altre (prezzi, blog, guide, citta'…)
- **24.** Un banco per il CONTO del computo
- **25.** Collegare l'agente del lunedi' alle skill nuove
- **C.** ⬅️ *dal primo prompt* — I **→10← utenti recuperati** da luglio, mai contattati · ⚠️ il testo dell'email lo approva Alex, si chiede PRIMA di scrivere

### ⚠️ Da chiudere o cancellare — →10← minuti, fanno solo rumore
- ⏳ **26.** «Elimina recensioni admin» — letto tutto il giro il 5 set (bottone → `admin-dati` → delete con la chiave di servizio): **non si vede nessun difetto**. Non provabile da Claude, serve la password admin: →4← clic di Alex e si chiude
- ✅ **27.** «RATING MEDIO mostra —» — CHIUSA il 5 set: sul pannello VERO scrive →5.0←, non piu' «—». Era gia' a posto
- ✅ **28.** «Bug piano free/pro binario» — CANCELLATA il 5 set: nessun confronto con `'pro'` nei →4← pannelli e tutte e →116← le imprese hanno `piano = premium`. `BACKLOG.md` svuotato

### 🆕 Nato oggi
- ✅ **E. Le →5← pagine di REGISTRAZIONE erano troncate — RIMESSE A POSTO il 5 set.** Erano tagliate dal **→15 luglio←** (→d7ee26e← e' l'ultima versione intera): →82← salvataggi di fila hanno riscritto il file gia' monco senza che nessuno se ne accorgesse, perche' il browser i tag li chiude da solo. Mancavano `</footer>`, `modal-fullscreen.js`, `</body>` e `</html>`. ⛔ **La coda vecchia NON e' stata incollata tale e quale**: dentro c'era anche `fb-browser-bar.js`, che oggi le pagine caricano gia' piu' su nella versione `?v=2` — rimetterla avrebbe caricato lo stesso file →2← volte. Copie di com'erano in `prove-claude/tagliate-5set/`. Attrezzo nuovo: `tools/cerca-coda-buona.js` (usa solo `git log` e `git show`, non tocca l'indice). Controllo nuovo in `controllo-push.js`: **un file che finisce a meta' tag FERMA la pubblicazione** — provato sulle →5← copie tagliate (→5← rossi) e sulle →5← rimesse a posto (→5← verdi)
- **F.** ⚖️ **Il profilo finto «Admin TrovaImpresa» (impresa →36←) NON e' segnato come profilo di prova** (`is_test = false`): quindi finisce nella sitemap delle schede mandata a Google, in mezzo alle imprese vere, e adesso anche in quella delle recensioni con la recensione che Alex ha scritto a se stesso. Basta metterlo `is_test = true` e sparisce da ricerche, mappa, pagine citta' e sitemap. **Decide Alex**

- ✅ **D. I file non restano piu' nel magazzino — FATTO il 5 set.** Cancellando una richiesta di preventivo adesso vanno via anche i suoi allegati, e **se non ci riescono lo DICE** invece di stare zitto. Permesso nuovo `prevall_delete_owner` (cancella solo l'impresa padrona della cartella) + `eliminaPreventivo` in `pannello-artigiano.html` che legge i nomi dei file PRIMA di buttare la riga. `sql/cancellare-gli-allegati.sql`.
- ✅ **D-bis. I →3← magazzini dei CANTIERI non avevano NESSUN permesso** — trovato mentre guardavo la D. `strumenti-cantiere.js` chiamava `remove()` su →3← magazzini dove non si poteva cancellare, e non leggeva la risposta. Ma il buco vero era piu' grosso: **non c'era nemmeno il permesso di scrivere**, quindi nei Cantieri non si e' mai potuto allegare niente (→1← cantiere, →0← foto, →0← preventivi con file, →0← fatture con file — il pulsante c'era in →3← pannelli e non ha mai funzionato per nessuno). Passati leggere+scrivere+cancellare col «si» di Alex, e la risposta di `remove()` adesso si legge in tutti e →3← i punti
- ⛔ **LA COSA IMPARATA, che vale piu' del lavoro**: **per cancellare una riga il database deve prima POTERLA VEDERE.** Un permesso di cancellazione senza quello di lettura non serve a niente. E, per lo stesso motivo, **un permesso di cancellazione troppo aperto non si vede finche' la lettura resta chiusa**: il sabotaggio va fatto spalancando TUTTI E DUE, se no il banco resta verde e sembra che vada tutto bene. Banco: `prove-claude/banchi-fissi/allegati/permessi-cancella.sql` — →12← verdi, →0← rossi, sabotaggio →2← rossi su →2←

### L'ordine di oggi (5 set), scelto da Alex
→13← · poi ~~→1←~~ (gia' fatto) · poi →10←+→11←+→12←+**B** insieme · poi →26←+→27←+→28←

---

## 🔴 DA FINIRE — iniziati e lasciati a metà

- [dal 1 set] **pannello-negozio.html rimasto indietro** · testata vecchia (gli altri 3 hanno testata nuova, «Riposiziona», 4 carte gestionale) e copertina che non si carica (scrive in `<id impresa>/banner` invece che nella cartella dell'`user_id`, RLS blocca) · copiare dai pannelli buoni (`stessa-forma`), riscrivere il blocco intero, non regex
- [dal 1 set] **Pulsante «📱 Mobile» dell'Anteprima non fa niente** · nei 4 pannelli, `anteprimaDevice()` usa `max-width` invece di `width` · aggiustare e mostrare la foto dell'anteprima telefono
- [dal 1 set] **4 pezzi di CSS sotto i 13 px** · `profilo-impresa.html`: `.cdh` 9, `.cd` 12, `.cd.oggi` 11, `.ms-l` 10 · PRIMA cercare se qualcosa le usa ancora; se no si buttano, se sì a 13 px
- [dal 2 set] **Cancellazione chat lato impresa cancella anche la copia del cliente** · 4 pannelli, bottone «🗑 Elimina conversazione» (DELETE diretta su `chat_messaggi`) · manca: tabella `chat_nascoste` con RLS, elenco che salta le nascoste, bottone «Togli dal mio elenco» · dettagli in `prove-claude/LAVORI-DA-FARE.md` · mezza giornata
- [dal 3 set] **`recensioni-impresa.html` non è in nessuna sitemap** · sitemap · aggiungerle
- [dal 22 lug] **Contattare via email i 10 utenti recuperati** per far completare il profilo
- [da lug] **Bandi & Opportunità fermo su CORS** · soluzione trovata: Netlify Function · mai fatta
- [da lug] **Elimina recensioni admin non funziona** (dopo il revert ad8ed55) · `admin.html` · ⚠️ da verificare se è ancora vero
- [da lug] **RATING MEDIO in pannello-artigiano mostra «—»** · ⚠️ il 3 set il rating è stato spostato dalla vecchia colonna: verificare se è già sistemato
- [dal 25 apr] **Bug piano free/pro «binario» nei pannelli** (Premium mostrati come Free) · `BACKLOG.md` · ⚠️ vecchio di 4 mesi, il piano Pro non esiste più: verificare se è ancora vero, altrimenti chiudere
- [da lug] **App Android (Capacitor)** · progetto inizializzato, prova dal vivo rimandata finché non c'è un telefono Android
- [da lug] **Demo B Arcade (pannello impresa) da registrare; Demo A da rifare** · `perche-registrarsi.html`

## 🔴 DA FINIRE — aggiunti il 4 settembre (sera)

- [dal 4 set] **`prove-claude/colonne-vere.txt` è del 30 agosto**: il controllo colonne-fantasma dà →15← falsi allarmi (le colonne `allegato*` di `supporto_messaggi`, aggiunte il 3 set, per lui non esistono). Va rifatto con la query che sta in cima a `controllo-colonne.js`
- [dal 4 set] **Il controllo colonne-fantasma non vede `.update(variabile)`**: guarda solo le chiavi scritte dentro `.update({...})`. In `modifica-profilo.html` l'oggetto si chiama `dati` e si riempie con `Object.assign`, quindi il difetto dell'albo gli è passato sotto il naso per giorni. Da migliorare
- [dal 4 set] **Il footer del sito è a →12,8← px** su tutte le pagine (e le →5← email dentro). Sotto i 13 px Alex non legge

- [dal 4 set] **Quando si cancella una richiesta di preventivo, i suoi allegati restano nel magazzino** · il bottone «Elimina» del pannello cancella la riga di `preventivi`, ma sul bucket `preventivi-allegati` non c'e' nessun permesso di cancellazione: i file restano li' per sempre. Oggi non fa danni (pochi file), ma va deciso: o una policy di cancellazione per l'impresa proprietaria, o una pulizia periodica

## 🔴 DA FINIRE — la misura di «da dove arrivano» (4 set)

- [dal 4 set] **Collegare la visita all'iscrizione**: `visite_sito` ha `sessione`, ma quando uno crea l'account nessuno lo registra. Salvando la sessione (o direttamente la provenienza) al momento del signUp si saprebbe quante iscrizioni arrivano da ogni canale, non solo quante visite
- [dal 4 set] **Mostrare Prodotti e Marchi sulla scheda pubblica del negozio** (`profilo-impresa.html`): le colonne ci sono da oggi, ma nessuna pagina le legge

## 🔴 DA FINIRE — controllo generale del gestionale (4 set, sera)

- [dal 4 set] **Difetto 11** dell'elenco del controllo generale: unico rimasto dei →11← trovati
- [dal 4 set] **Il noleggio «prenotato» è già contato come spesa** prima ancora che il mezzo esca · `gestionale-app.html` (NOLR nel Riepilogo/Report legge tutti i `nol_noleggi` del reparto, anche quelli in fase `prenotato`) · decidere se un mezzo promesso ma non uscito deve pesare sull'utile del mese
- [dal 4 set] **Protezione password deboli SPENTA su Supabase** · pannello Supabase → Authentication → Password · →2← minuti, va fatto da Alex
- [dal 4 set] **`nol_mezzi` è ancora nel database** come copia di sicurezza dopo l'unione delle liste mezzi (`sql/mezzi-una-lista-sola.sql`) · quando Alex è tranquillo si butta · NESSUNA pagina la legge più
- [dal 4 set] **Il banco dei preventivi del →29← agosto è scaduto**: cerca `_centPerc` dove non sta più e si rompe da solo · si rompe uguale sulla versione originale intoccata, quindi è il BANCO da aggiornare, non il sito
- [dal 4 set] **→23← finestrelle `openSheet` piccole** rimaste in `gestionale-noleggio.html` (la regola dice finestra grande a due colonne) e **codice morto** della vecchia schermata dei reparti dentro il Noleggio

## 🟡 DA FARE — concordati, non ancora iniziati (ordine di Alex, 3 set)

0. ✅ [5 set] **FATTE — le →3← di Stripe.** Adesso se l'`update` fallisce dopo un pagamento: →1← si risponde 500 a Stripe, che **riprova da solo per ~3 giorni**; →2← parte subito una **mail ad Alessio** con chi ha pagato, quanto, il riferimento Stripe, l'errore vero e **cosa mettere a mano su Supabase**. Banco `./gira-stripe.sh`: →13← verdi, sabotaggio compreso (database che rifiuta, e rete giu' mentre parte l'allarme)



1. [3 set] **Preventivo: domande guidate per tipo di lavoro** (bagno → mq, piano, ascensore; tetto → mq, copertura…) · `profilo-impresa.html`
2. [3 set] **Mail di riepilogo al cliente** con link «stato della tua richiesta» + pulsante WhatsApp dopo l'invio
3. [3 set] **«Copia il link» della pagina recensioni** nel pannello, sotto «Le tue recensioni» · 4 pannelli
4. [3 set] **Richiamo automatico**: fra 7 giorni a chi non ha aperto il gestionale; «conferma la mail» ai →24← che non l'hanno fatto
5. [30 ago] **Homepage più compatta sul telefono** (tutto più piccolo: scritte, logo, bottoni) · deciso: DOPO aver chiuso i difetti del pannello pubblico
6. [3 set] **Guide impianti con la Parte E della Tariffa Lazio 2023** (idraulico, elettrico, condizionatore, caldaia) · Alex deve scaricare e allegare la Parte E · dopo il controllo GSC del 10 set
7. [4 set] **Portare nel banco delle pagine anche le altre pagine** (prezzi, blog, pubblicita, contatti, cerca-*, le guide, le pagine citta): oggi guarda le →10← di casa
8. [4 set] **Un banco per il CONTO del computo** (quantità × prezzo, ribasso %, oneri sicurezza): oggi i banchi del computo provano solo chi vede cosa e che le sezioni si aprano · `prove-claude/banchi-fissi/computo/`
9. [set] **Collegare l'agente del lunedì alle skill nuove** man mano che si aggiungono

## ⚖️ DA DECIDERE — tocca ad Alex, Claude non decide

- ❌ [5 set] **Collaudo dal vivo del pagamento: DECISO DI NO.** Ogni giro costa ~→0,54 €← di commissione buttata e lascia il saldo Stripe sotto zero. I banchi provano gia' tutti i casi. **Non riproporlo**: il collaudo sara' il primo pagamento vero di un cliente vero

- [5 set] **L'annuncio pagato il →23 luglio← (impresa →67←) non e' nel registro incassi.** Non e' un difetto: la riga dell'incasso e' nata il →14 agosto←, dopo. Il numero si legge su Stripe e si mette a mano — →2← minuti, ma serve che Alex guardi quanto era
- [5 set] **Il rimborso di un ANNUNCIO non e' gestito** (`stripe-webhook-pubblicita`): l'annuncio resterebbe `pagato` e continuerebbe a girare, e l'incasso resterebbe scritto. Stesso buco tappato oggi per gli abbonamenti. Da decidere se tapparlo anche qui

- ✅ [5 set] **SU STRIPE ERA ACCESO →1← AVVISO SU →7←** (solo `checkout.session.completed`): rinnovi, disdette, rimborsi e pagamenti lenti non arrivavano mai. **Accesi tutti e →7← il 5 set**, controllati uno per uno sulla schermata. Non aveva ancora fatto danni: →0← imprese con `premium_pagato=true`, nessuno aveva ancora comprato un abbonamento
- [5 set] **`Welcome Clean` (impresa →152←) risulta aver disdetto il →26 agosto← ma ha ancora `piano = premium`.** Non costa niente (ha `premium_pagato = false`, come tutti: e' un piano regalato), ma e' una riga che dice due cose diverse. Da guardare

- ✅ [5 set] **La cartella `Claude outputs/` — CHIUSA.** In `.gitignore` e nella lista che `controllo-push.js` salta. Le due cose insieme: il gitignore ferma git, il controllo guarda il disco. Avvisi «da guardare» da →19← a →18←
- [5 set] **`charge.dispute.created` (la contestazione della carta)**: non e' ascoltata. E' piu' rara di un rimborso ma piu' cara, perche' Stripe toglie i soldi E la commissione. Da decidere se tapparla adesso o quando capitera'

- [5 set] **Il cestino dell'admin non porta via i file.** `admin.html` cancella un preventivo passando per `netlify/functions/admin-dati.js`, che lavora con la chiave di servizio sul database e basta: la riga sparisce, gli allegati restano. Il pannello dell'impresa adesso li porta via, l'admin no. Da decidere se sistemare anche quella strada (si fa dentro `admin-dati.js`, non e' lavoro grosso)
- [5 set] **Il bottone «Elimina preventivo» c'e' solo in `pannello-artigiano.html`.** Impresa, negozio e professionisti non ce l'hanno: le loro richieste non si possono togliere. Da decidere se metterlo anche negli altri →3← (stessa forma, →10← minuti) oppure se e' voluto

- [5 set] **`demo-arcade.html` non e' una pagina, e' un PEZZO di pagina** (una `<section>` con dentro la demo Arcade), e **nessuna pagina del sito la usa**. Non era troncata: era nata cosi'. Sta online da sola, e chi ci arriva vede una demo senza intestazione, senza menu e senza footer. Decide Alex: **si incolla dentro una pagina vera** (tipo `perche-registrarsi.html`), **oppure si butta**

- **Il logo di TrovaImpresa nella barra della scheda pubblica** viene sostituito dal logo dell'impresa · per Alex «il visitatore perde il riferimento» · fare due foto affiancate e scegliere
- **Gli orari**: colonna vuota su tutte le imprese · prima contare dal DB quante ne hanno uno, poi figura con le due strade (riempire / togliere)
- **Cancellare o no la recensione di prova** (id 19, scheda 36)
- **Quanto vale un credito chat** · ricordarglielo quando si arriva lì. Il «nodo dei 49 €» è CHIUSO
- **Il cliente che aspetta da →42← giorni** una risposta su una richiesta di incarico a un professionista (visto il 4 set) · rispondere a mano? avvisare il professionista? proporla ad altri?
- **Deposito del marchio TrovaImpresa** (UIBM, classi 35/37/42, ~185 € via SPID) · disponibile, mai depositato
- **L'email di conferma dice la categoria sbagliata** (vista il 5 set): l'intestazione scrive «Impresa» in arancione anche a chi si iscrive come **artigiano**, negozio o professionista. Piu' due cose che la fanno sembrare non nostra: il pulsante e' **verde** (i colori del sito sono blu e arancione) e il link di riserva mostra l'indirizzo tecnico `...supabase.co` invece di trovaimpresa.com — che e' anche uno dei motivi per cui finisce spesso nello spam. ⚠️ **Non sta nei file del sito**: e' il modello dentro Supabase (Authentication → Emails), si cambia con dei clic
- **Il bottone del logo e' solo Premium** ⬅️ *dal primo prompt, sparita dal secondo* · per un iscritto Free la voce «Logo» della fascia «profilo completo» non si potra' MAI spuntare, quindi il →100%← e' irraggiungibile · apriamo il logo a tutti e teniamo Premium solo la copertina?

## 💡 IDEE — parcheggiate, non promesse

- Barra «profilo completo al x%» nel pannello (→44← imprese su →82← senza descrizione e non lo sanno)
- Recensioni chieste dalle imprese ai loro clienti (pulsante nel pannello) · ⚠️ PRIMA provarlo a mano su →5← imprese di Rieti, poi scrivere il codice
- Un negozio finto nel database per poter provare il ramo negozio
- Incarico senza risposta dopo 3 giorni → proposto agli altri professionisti della zona (4 set)
- Rinvio automatico dell'email di conferma dopo 3 giorni a chi non ha cliccato (4 set)
- Card «Parla subito con TrovaImpresa» nei pannelli (chat diretta con l'admin)
- Anteprima del profilo pubblico dentro il pannello
- Potenziare `quanto-guadagna-un-muratore.html` (già compare per «stipendio muratore»)
- Nuove fonti di ricavo oltre gestionale e pubblicità: qualcosa che le imprese comprino volentieri e costi poco tempo (2 set)
- Collaudo dal vivo di `assistenza-ai-e-computo` (3 domande alla chat + computo di prova con totale →937,99←): da fare la prima volta con Alex presente

## ✅ FATTO — ultimi 14 giorni (per chiudere il cerchio, poi si cancella)

- [5 set] ✅ **I RIMBORSI — il buco piu' caro trovato oggi, e non lo cercavo.** Il webhook non ascoltava `charge.refunded`: si ridavano i soldi, il cliente si teneva la roba, e il registro segnava lo stesso l'incasso. Adesso il rimborso si segna **in negativo**, si toglie quello che era stato dato (crediti / gestionale / Premium) e **arriva sempre la mail** ad Alessio. Rimborso **parziale**: non si tocca niente apposta. `sql/rimborsi.sql`, banco `./gira-stripe.sh` →37← verdi
- [5 set] ⛔ **L'ho trovato da un saldo di −0,54 €** nel pannello Stripe di Alessio: era la commissione rimasta dopo un suo rimborso di prova. **Una domanda su mezzo euro ha scoperto un buco nei soldi.** Quando un numero non torna, si guarda da dove viene
- [5 set] ✅ **Sistemato il suo dato vero del →16 agosto←**: crediti →150←→**→0←**, registro incassi →19,00 €←→**→0,00 €←**. Fatto con la STESSA funzione che usa il sito da oggi (se sbagliasse li', sbaglierebbe anche qui). ⛔ **Niente cancellato**: righe nuove in negativo accanto alle vecchie, la storia resta leggibile e si torna indietro
- [5 set] ⛔ **Il banco ha trovato un difetto nel codice che avevo appena scritto**: senza la sessione di partenza, il rimborso rimetteva la persona al piano free **a indovinare**. **Togliere per sbaglio quello che uno ha pagato e' peggio del buco che si sta tappando**

- [5 set] ⛔ **Il meccanismo c'era gia' e non me n'ero accorto subito**: `tuttoBene` in quel file rispondeva 500 a Stripe per i crediti. Ho riusato quello invece di inventarne un altro — **una regola sola, in un posto solo**. La mail e' l'aggiunta, non la sostituzione
- [5 set] ⛔ **Il banco del logo e' diventato rosso da solo** appena ho riscritto la fascia "a modo mio" nel webhook di Stripe: «ci sono →2← fasce diverse». Era il suo mestiere, ed e' la prova che serviva a qualcosa

- [5 set] ✅ **IL CONTROLLO MUTO** — `node tools/controllo-muto.js`. Elenca le chiamate a Supabase che buttano via la risposta. Primo giro: **→71← mute, →29← mezze mute**, →40← da guardare a mano, e **→30← dentro un try/catch che NON le protegge** (la libreria non lancia eccezioni sugli errori di permesso). Elenco in `prove-claude/ELENCO-MUTE-5set.txt`. Non ferma la pubblicazione di proposito: →76← rossi al primo giro si spengono, non si aggiustano
- [5 set] ⛔ **La prima versione dava →600+← allarmi quasi tutti FALSI** e l'ho buttata: un controllo che grida al lupo smette di essere letto, ed e' peggio di nessun controllo. Sbagliava a capire dove comincia una catena. Banco: `banchi-fissi/muto/banco-controllo-muto.js` (`./gira-muto.sh`), →22← verdi

- [5 set] ✅ **PROVATO DAL VIVO, dal sito, col pannello di Alex gia' aperto** — non solo col banco. Cantiere →1← «via comotti», impresa →36←. Caricata una foto vera (disegnata al momento, →879← byte) in `cantieri-foto`: **arrivata**, e riscaricata dall'indirizzo pubblico per essere sicuri che ci fosse davvero. Poi caricato un PDF in `cantieri-preventivi` e uno in `cantieri-fatture`: arrivati tutti e due, riletti col link firmato (sono magazzini privati). Provato a caricare in un cantiere NON suo: **bloccato**. Tutti e →3← i file cancellati **nello stesso momento**, e ricontrollato che non si scaricassero piu'. Database dopo: **→0← file** in tutti e →4← i magazzini, come prima di cominciare
- [5 set] ⛔ **Prima di oggi nei Cantieri non era mai arrivato NIENTE**: →3← magazzini senza nessun permesso, e il pulsante «Allega» in →3← pannelli che non ha mai funzionato per nessuno. Non l'aveva mai detto nessuno perche' `remove()` e meta' degli `upload()` non leggevano la risposta

- [5 set] ✅ **IL LOGO IN CIMA A TUTTE LE EMAIL** (chiesto da Alex dopo aver visto l'email di conferma rifatta) · prima nessuna email aveva il logo: chi la riceveva vedeva solo del testo, e un'email senza faccia si confonde con lo spam. Adesso la stessa fascia sta in **→21←** funzioni di `netlify/functions/` **e** nel modello di conferma di Supabase (`docs/email-conferma-iscrizione.html`). Il file: `img/logo-email.png`, →880×372← punti (il doppio di →440×186←, per gli schermi fitti), disegnato da `img/trovaimpresa-logo.svg` con il viewBox rifatto — quello vecchio (`-200 0 1200 600`) **tagliava via la «a» finale** di «TrovaImpresa». Banco nuovo: `prove-claude/banchi-fissi/email/banco-logo-email.js` (`./gira-email.sh`), →32← verdi, →4← sabotaggi tutti visti
- [5 set] ⛔ **La cosa che il banco controlla non e' «c'e' il logo», e' «e' LO STESSO logo»** · →21← copie della stessa fascia scritte a mano sono →21← occasioni di scriverne una diversa, e quella diversa nessuno la vede finche' non arriva a un cliente. Il banco calcola l'impronta md5 del tag `<img>` di ogni email e pretende che ce ne sia **una sola**: oggi `b72b7f1d59` in tutte e →21←

- [5 set] ✅ **→9← PROVATO DAL VIVO, e la catena si e' chiusa tutta**: Alex si e' iscritto da un annuncio VERO di Facebook. Il database dice: iscrizione con sessione `nkzsatar2kmtnwt84b` → prima visita di quella sessione da **facebook.com**, con `fbclid` → canale **Facebook**. La vista: **Facebook →1← iscrizione, →1← dagli annunci**. Prima quella riga non poteva esistere. Profilo di prova →177← cancellato subito dopo (imprese →118←→→117←, account →119←→→118←, provenienza →1←→→0←). ⚠️ Le →4← righe in `visite_sito` di quella sessione sono state LASCIATE: era un arrivo vero da un annuncio pagato, non un dato inventato
- [5 set] ⛔ **ERRORE MIO, ritrattato**: avevo detto ad Alex che il profilo di prova «non ha confermato l'email, quindi non compare da nessuna parte». **Falso**: aveva confermato →36← secondi dopo l'iscrizione, quindi era pubblico — nelle ricerche, sulla mappa e nella sitemap di Google. L'ho scoperto solo perche' Alex ha risposto «ma io ho confermato». **Non si dice a un dato di essere in un certo stato senza averlo letto.**


- [5 set] **→9← — ADESSO SI SA QUANTE ISCRIZIONI PORTA OGNI CANALE, non solo quante visite** · prima la card «Da dove arrivano» diceva che Facebook porta →247← persone in →30← giorni, ma non quante si iscrivevano: la domanda vera («la pubblicita' mi conviene?») non aveva risposta. Adesso al momento della registrazione si segna l'id di sessione che `js/conta-visita.js` scrive gia' su ogni visita, e le due cose si incrociano. File: le →4← `registrazione-*.html`, `netlify/functions/admin-arrivi.js`, `admin.html` (colonne «Iscritti» e «Su →100← arrivati quanti si iscrivono», piu' il riquadro arancione), `sql/visita-collegata-iscrizione.sql`
- [5 set] ⛔ **La cosa fatta bene, non la piu' vistosa**: la regola che decide il canale (facebook → Facebook, ecc.) stava **dentro** la vista delle visite. Copiarla nella vista delle iscrizioni avrebbe creato **due copie che col tempo si scollano** — il difetto piu' caro di questo progetto (→3← dei →12← del →4← settembre erano quello). E' stata estratta in una funzione, `canale_da_provenienza()`, e adesso la usano tutte e due
- [5 set] ⚠️ **E la cosa che il banco sorveglia davvero**: questa misura **non puo' rompere la registrazione**. Provato: database che rifiuta, database che esplode, navigazione privata senza `sessionStorage`, iscritto senza id — in tutti e →4← i casi l'iscrizione va avanti e l'iscritto non si accorge di niente. Una misura che fa perdere un'iscrizione costa piu' di quanto vale. Banco `prove-claude/banchi-fissi/provenienza/banco-provenienza.js` + `gira-provenienza.sh`: **→52← verdi**, →3← sabotaggi (→4← rosse ciascuno); `provenienza/viste-provenienza.sql`: **→12← verdi** sul database vero, in transazione annullata, con la prova del metro «i →8← canali delle visite non sono cambiati»
- [5 set] ⚠️ **Da dire ad Alex, e scritto anche nella card**: la colonna «Iscritti» parte da **oggi**. Chi si e' iscritto prima non ha nessuna traccia di dove fosse arrivato e **non si puo' ricostruire**. Nei primi giorni sara' quasi tutta a zero: e' normale, non e' un errore

- [5 set] **→2← — «Togli dal mio elenco»: la chat non si cancella piu' per tutti e due** · il difetto: il bottone «🗑 Elimina conversazione» dei →4← pannelli faceva `DELETE from chat_messaggi where conversation_id = ...`, quindi **il cliente si ritrovava la conversazione vuota senza sapere perche'**. Il bottone del CLIENTE era gia' a posto dal →2← set; questo era rimasto. Adesso: tabella `chat_nascoste(impresa_id, conversation_id, quando)` con RLS della **stessa forma** di `chat_messaggi` (`sql/chat-nascoste.sql`), il bottone e' **«📥 Togli dal mio elenco»** e scrive li' invece di cancellare, e l'elenco salta le nascoste. ⚠️ **La scelta che conta**: si salta solo se dopo `quando` non e' arrivato altro — **se il cliente riscrive, la conversazione TORNA in elenco da sola**. Se no l'impresa perderebbe un messaggio nuovo senza accorgersene, che e' peggio del difetto di partenza. ⚠️ E se il server rifiuta, adesso **lo dice**: prima l'errore finiva solo nella console. Blocchi con lo stesso md5 nei →4← pannelli (→62aa421072←). Banchi: `prove-claude/banchi-fissi/chat/banco-chat-nascoste.js` + `gira-chat.sh` (**→68← verdi**, →3← sabotaggi che diventano →12←, →4← e →4← rosse) e `chat/permessi-chat-nascoste.sql` (**→7← verdi** sul database vero, in transazione annullata, con la prova del metro «i messaggi sono ancora tutti li'»). ⏳ Resta la prova dal vivo dopo il push
- [5 set] **La chat con l'ASSISTENZA aveva lo stesso difetto — SISTEMATA anche quella** (col «si» di Alex, subito dopo) · `eliminaConversazioneSupporto()` faceva `delete from supporto_messaggi where user_id = ...` e cancellava la conversazione **anche all'admin**, che perdeva la richiesta E la risposta che aveva dato. Adesso: tabella `supporto_nascoste(user_id, quando)` — qui la conversazione e' **una sola per iscritto**, quindi basta segnare fino a quando non vuole piu' vedere — e il bottone si chiama **«📥 Svuota la mia schermata»**. Se l'assistenza risponde dopo, la risposta si vede lo stesso. Permessi provati sul database vero: →6← verdi, con la prova del metro «i →11← messaggi dell'assistenza sono tutti li'». Il banco della chat adesso copre tutte e due: **→112← verdi**, →4← sabotaggi (→12←, →4←, →8←, →24← rosse)
- [5 set] ✅ **LE DUE CHAT PROVATE DAL VIVO** sul sito pubblicato, dal pannello vero di Alex. Clienti: aperta la conversazione come con un clic, «Togli dal mio elenco» → →1← riga in `chat_nascoste`, **il messaggio ancora nel database**, l'elenco dice «Nessun messaggio ricevuto». Poi spostato indietro il momento del nascondimento (e' come se il cliente avesse riscritto): **la conversazione TORNA**; rimesso avanti: sparisce di nuovo. Assistenza: →5← messaggi prima, **→5← dopo**, schermata vuota, e togliendo la riga si rivedono tutti e →5←. Righe di prova cancellate: il database e' tornato com'era
- [5 set] ⚠️ **Trappola della prova dal vivo, da ricordare**: la prima prova sembrava fallita (→0← righe scritte). Non era il codice: `msgConversazioneAperta` e' dichiarata con `let` dentro il blocco di codice della pagina, quindi **scriverla da fuori con `window.msgConversazioneAperta` non la tocca** e la funzione usciva subito. Si prova passando dalle funzioni vere della pagina (`apriConversazione(...)`), non scrivendo le variabili da fuori

- [5 set] **Il controllo prima di pubblicare adesso VEDE le pagine troncate** (`tools/controllo-push.js`, funzione `controllaPagineTroncate`) · ⛔ prima non poteva: il suo motivo `<script...>...</script>` trova solo i blocchi **chiusi**, e uno aperto e mai chiuso per lui non esisteva — e' per questo che `gestionale-config.html`, morta, e' finita ONLINE. Adesso toglie dal file tutti i blocchi completi e guarda se resta un `<script`: se resta, **ferma la pubblicazione**. ⚠️ Non conta le aperture contro le chiusure, che darebbe allarmi falsi: un `<script>` scritto dentro un commento (succede in `offerta-lavoro.html`) farebbe scattare l'allarme per niente. Secondo controllo, solo avviso: **manca `</html>`** — la pagina funziona lo stesso, ma e' il segno che il file e' stato tagliato. Provato col metro: con un file troncato finto la pubblicazione si ferma; su tutte le →299← pagine vere, **→0← allarmi falsi**

- [5 set] **→10← — password: quello che si poteva fare sul piano Free** · l'interruttore vero («Prevent use of leaked passwords», che confronta con l'archivio HaveIBeenPwned) **e' riservato al piano Pro**: sul Free e' visibile ma bloccato, quindi l'avviso di sicurezza di Supabase non sparira'. Alex ha scelto l'opzione →2← di →3←: **lunghezza minima da →6← a →8←** caratteri, che e' il consiglio di Supabase stesso. Chi e' gia' iscritto non viene toccato: vale per le nuove iscrizioni e per i cambi password. ⚠️ **Le regole su lettere/numeri sono state lasciate spente apposta**: la registrazione e' stata accorciata il →4← settembre per non far scappare nessuno, e una password piu' difficile e' attrito esattamente in quel punto

- [5 set] **→12← — `nol_mezzi` buttata dal database** · `drop table` fatto dopo →4← controlli: la sua unica riga (l'escavatore) sta gia' in `gest_mezzi` **con lo stesso id**, nessuna chiave esterna ci puntava, nessuna vista la leggeva, e nel sito la nominava solo `js/cestino.js` — dove e' stata tolta **nello stesso momento**, se no il cestino avrebbe chiesto al database una tabella cancellata a ogni apertura. Dopo la cancellazione: `gest_mezzi` →2← righe, `nol_noleggi` →3←, `nol_media` →1←, tutto intatto. Copia della riga in `prove-claude/nol_mezzi-ultima-copia-5set.txt` (fuori da Git)
- [5 set] **→13← provato dal vivo sul sito pubblicato**: `gestionale-config.html` risponde con →4← `<script>` e →4← chiusure, `</html>` c'e', il client Supabase nasce, →12← bottoni icona e →8← bottoni colore disegnati, la freccia «Indietro» c'e'. Prima era schermo bianco. Foto in `prove-claude/foto-collaudo/`

- [5 set] **→13← — `gestionale-config.html` RIMESSO A POSTO** · era troncato e la pagina era **morta del tutto** (schermo bianco: uno `<script>` senza chiusura fa fallire l'intero blocco, quindi `sb` non nasceva e non si disegnava niente). Anche la versione **online** era troncata allo stesso punto. ⛔ Non e' stato indovinato niente: il file e' stato ripreso dalla **storia di Git** (`d465677`, l'ultimo con →2← `</script>`). Confrontato riga per riga col rotto: le differenze erano **solo due** — la coda mancante (la cancellazione di un operatore + `</script></body></html>`) e un `?v=3` su `mobile.css` che era stato aggiunto DOPO: quello e' stato **rimesso**, se no tornando indietro si perdeva. Aggiunta anche la riga `js/freccia-indietro.js`, che mancava solo su questa pagina. Copia del rotto in `prove-claude/gestionale-config-ROTTO-5set.html`
- [5 set] **→5← — il tasto «📱 Mobile» dell'Anteprima adesso funziona** (→4← pannelli) · ⛔ **la causa NON era la funzione**, che la sua riga la scriveva davvero: era `css/mobile.css`, dove `@media (max-width:768px) { body *{ max-width:100% !important } }` **batte anche lo stile scritto sull'elemento**. Quindi il tasto era morto solo sotto i →768← px di finestra. Sistemato usando `width` invece di `max-width` (quella regola non c'entra piu'; sul telefono vero resta comunque `max-width:100%` a impedire che esca dallo schermo). Misurato dal vivo prima di cambiare: →465← px con `max-width`, →390← px con `width`. Banco `prove-claude/banchi-fissi/pagine/banco-anteprima-mobile.js` (dentro `gira-pagine.sh`): **→32← verdi**, misura in un browser vero a →2← larghezze di finestra; rimettendo il codice di prima diventa **→8← rosse, tutte a finestra stretta** — che e' esattamente il difetto
- [5 set] **→8← — Prodotti e Marchi del negozio si vedono sulla scheda pubblica** · card «🧱 Cosa trovi qui» in `profilo-impresa.html`, solo per i negozi, pastiglie come i mestieri, si spezza su virgole E a capo, il testo del negozio viene scappato, massimo →40← pastiglie, e se tutte e due sono vuote la card **non compare**. Banco `prove-claude/banchi-fissi/negozio/banco-prodotti-marchi.js` + `gira-negozio.sh`: →16← verdi, →3← sabotaggi. ⚠️ **Da sapere**: nel database ci sono **→0← negozi** e `prodotti`/`marchi` sono vuote su tutte e →116← le imprese. Oggi questa card non la vede nessuno: per provarla dal vivo servirebbe il «negozio finto» che sta fra le idee
- [5 set] **A — le prestazioni del professionista: FALSO ALLARME** · la casella **esisteva gia'** in `pannello-professionisti.html` (riquadro «🛠️ Prestazioni offerte», con comuni di competenza, albo e RC, e il salvataggio che scrive davvero la colonna). Banco nuovo `prove-claude/banchi-fissi/professionista/banco-prestazioni.js`: →15← verdi. La cosa che sorveglia: `PRESTAZIONI_CATALOGO` e' scritto a mano in **→4← file** e oggi sono identici — se domani uno solo cambia, il professionista spunta una prestazione che **nessun cliente puo' cercare**. Cambiando una voce in un file solo, il banco diventa rosso


- [5 set] **→11← — `recensioni-impresa.html` adesso e' in sitemap** · nuova `netlify/functions/sitemap-recensioni.js` + rinvio in `netlify.toml` + riga in `robots.txt` + funzione `imprese_con_recensioni()` sul database (`sql/imprese-con-recensioni.sql`). ⚠️ Non bastava scrivere una riga in `sitemap.xml`: quella pagina senza `?id` si dichiara da sola `noindex`, quindi serve una sitemap generata dal database, come per le schede. Ci vanno **solo** le imprese con almeno una recensione confermata: una pagina recensioni vuota e' «contenuto povero» e il giudizio ricade su tutto il sito. Banco `prove-claude/banchi-fissi/sitemap/banco-sitemap-recensioni.js` + `gira-sitemap.sh`: →16← verdi, →3← sabotaggi tutti rossi. La prova piu' importante: l'indirizzo in sitemap deve combaciare col **canonical letto dal file vero** della pagina. ⛔ **DA SAPERE**: oggi in quella sitemap c'e' →1← solo indirizzo, ed e' la scheda →36← con la **recensione di prova** (id →19←, scritta da Alessio a se stesso). Finche' non si decide su quella, non conviene mandarla a Search Console
- [5 set] **B — niente piu' scritte sotto i →13← px** · il footer del sito era a `0.8rem` = →12,8← px in →19← pagine, portato a →13←px; nelle email erano →16← file con misure da →11←, →12← e →12,5← px, tutte a →13←px. ⚠️ Come si e' provato di non aver toccato altro: normalizzando OGNI `font-size` a un segnaposto, ogni file prima e dopo ha lo **stesso md5** (stessa regola del →30← agosto). Le →4← regole CSS `.cdh` `.cd` `.cd.oggi` `.ms-l` **erano gia' state buttate il →3← settembre**: la voce del quaderno era vecchia
- [5 set] **→27← — il RATING MEDIO non dice piu' «—»** · controllato sul pannello VERO, loggato: badge in alto e card «Valutazione» dicono →5.0←, e la lettura al database torna →1← riga. Era gia' a posto dal →3← set, la voce e' stata solo chiusa
- [5 set] **→28← — «Bug piano free/pro binario» CANCELLATA** · aperta il →25← aprile. Misurato: `piano` ha **un solo valore su tutte e →116← le imprese** (`premium`), nei →4← pannelli non esiste nessun confronto con `'pro'`, e `inizializza()` gia' porta `mensile`/`annuale` dentro `premium`. `BACKLOG.md` svuotato
- [5 set] **I due prompt di Alex (4 e 5 set) fusi in UNA fila sola** — le →3← voci che il prompt del 5 set aveva perso (prestazioni professionista, scritte piccole, →10← utenti da contattare) piu' la decisione sul logo Premium sono rientrate


- [4 set, notte] **PREVENTIVO: GLI ALLEGATI ADESSO ARRIVANO DAVVERO** · il difetto: il cliente NON è loggato e la foto veniva caricata nel bucket `foto-lavori`, che accetta solo l'impresa proprietaria — l'upload falliva **in silenzio** e in tre mesi non è mai arrivata una foto. Fatto: bucket nuovo `preventivi-allegati` (privato, scrittura anche da chi non è loggato ma SOLO dentro `preventivi/<id di un'impresa che esiste>/`, lettura solo dell'impresa proprietaria), colonna `preventivi.allegati jsonb` e la stessa colonna aggiunta alla vista `preventivi_safe` che leggono i pannelli. Nel modulo: **più file insieme** (foto, PDF, computo, DWG/DXF, Excel, Word), →10← MB l'uno, l'elenco dei file scelti si vede **prima** di inviare e il file troppo grande è segnato in rosso subito. ⛔ Se un file non passa (troppo grande, tipo sbagliato, errore del server) adesso **il cliente lo legge e la richiesta non parte a metà**: prima taceva. Nei →4← pannelli la richiesta mostra la riga «Allegati» con i link firmati (valgono →1← ora, li apre solo l'impresa proprietaria) — blocco con lo **stesso md5** in tutti e 4 (→80c6c6d446fb66150b39aa5b1372ffbb←). L'email di avviso dice quanti file ha allegato il cliente. File: `profilo-impresa.html`, i →4← `pannello-*.html`, `netlify/functions/notifica-preventivo.js`, `sql/preventivi-allegati.sql`. Banchi: `prove-claude/banchi-fissi/pagine/banco-allegati-preventivo.js` (browser vero, →31← verdi, →3← sabotaggi che diventano tutti rossi) · `prove-claude/banchi-fissi/allegati/banco-allegati-pannelli.js` + `gira-allegati.sh` (sul PC, →60← verdi, →3← sabotaggi) · `prove-claude/banchi-fissi/allegati/permessi-allegati.sql` (→6← verdi sul database vero, in transazione annullata, più la prova del metro: la vecchia strada risulta BLOCCATA). ✅ **PROVATO DAL VIVO sul sito pubblicato** (4 set, ore 21:13): richiesta vera con →2← file dalla scheda →36←, i file sono davvero finiti nel magazzino, e dal pannello si sono aperti tutti e due (→200←, →40← KB e →60← KB). Il file da →12← MB: messaggio rosso col nome del file, →0← file caricati, →0← righe scritte. Riga di prova e file **cancellati subito dopo**: il database e' tornato com'era (→1← preventivo, quello vero del →15← agosto)
- [4 set, notte] ⚠️ **DUE COSE VISTE STRADA FACENDO, NON TOCCATE** (decide Alex): (1) la colonna `preventivi.foto` non era mostrata in nessun pannello — anche se la foto fosse arrivata, l'impresa non l'avrebbe vista; adesso il posto c'è, ma le vecchie righe con `foto` piena restano invisibili (sono →0←, quindi non urge); (2) il bucket `documenti-incarichi` degli **incarichi ai professionisti** accetta **solo PDF**: la casella dice «PDF/JPG/PNG/DWG» ma un JPG o un DWG viene rifiutato dal server. Stesso tipo di difetto, altro modulo

- [4 set, sera] **CONTROLLO GENERALE DEL GESTIONALE — →12← difetti chiusi, pubblicati e provati dal vivo sul sito**: (1) Riepilogo e Report davano due utili diversi sullo stesso mese; (2) il cliente nato dal Noleggio spariva dagli altri reparti; (3) il noleggio interno restava fra i soldi «da incassare»; (4) uscendo dal Noleggio si finiva sulla pagina del codice invito; (5) il confronto della variante rifaceva `quantità × prezzo` invece di leggere l'importo del database (sul computo vero di →88← righe: →43.495,58← invece di →43.495,59←); (6) tre accenti scritti con l'apostrofo; (7) i numeri grandi si svuotavano da soli (massimale polizza, km del pieno); (8) la riga «Spese» del Riepilogo si leggeva al contrario e nascondeva rifornimenti e fatture fornitori; (9) la riga del ribasso nasceva senza la chiave `sezione`; (10) un reparto cestinato restava aperto e bloccava tutto; (12) il vincolo `gest_mezzi_tipo_ok` faceva RIFIUTARE dal database il «Tipo» del mezzo scritto a mano. Dettagli completi in `CLAUDE.md`, sezione del 4 settembre (sera)
- [4 set, sera] **UNA SOLA LISTA DI MEZZI** · `sql/mezzi-una-lista-sola.sql` (già passato sul database, si può rilanciare) + `gestionale-app.html` + `gestionale-noleggio.html` · `gest_mezzi` è l'unica anagrafica: i mezzi del Noleggio sono entrati **con lo stesso id** (noleggi e foto non si sono staccati), la spunta **«lo noleggio anche a terzi»** decide chi sta nel listino del Noleggio, i mezzi senza reparto si vedono in tutti i reparti (`_cliOr`), e le **scadenze stanno sulla riga del mezzo**: si scrivono una volta e si vedono da tutte e due le pagine (la vista `gest_mezzi_scadenze` unisce le righe dello Scadenzario e le →4← colonne del mezzo). Provato dal vivo: l'escavatore si vede in ogni reparto, il fiat ducato NON compare nel Noleggio, le scadenze coincidono
- [4 set, sera] **I centesimi del Noleggio contati come nel gestionale imprese** · `gestionale-noleggio.html` carica `js/centesimi.js` prima del motore, e `js/noleggio-prezzo.js` ci passa per quantità × tariffa, materiale, usura %, rateo (`_centMulDiv`), IVA (`_centPerc`) e scrittura dei numeri · ⛔ il difetto vero: **il prezzo unitario veniva arrotondato al centesimo PRIMA di moltiplicare**, quindi il terzo decimale spariva — →250← km × →0,185← €/km facevano →47,50 €← invece di →46,25 €←. Su →20.000← conti a caso la vecchia strada sbagliava →19.928← volte, la nuova →0←
- [4 set, sera] **→7← banchi nuovi** in `prove-claude/`: noleggio-e-reparti (→21←), computo 9-10 (→33←), difetti 4-6-7 (→23←), variante 5 (→25←), riepilogo 8 (→15←), mezzi una lista (→44←), centesimi noleggio (→26←). Ognuno gira anche sulla versione PUBBLICATA e lì diventa rosso. ⚠️ Due banchi vecchi erano SCADUTI (non rotti dal lavoro di oggi: si rompevano uguale sulla versione pubblicata) e sono stati sistemati dentro lo zip dei centesimi

- [4 set] **Domanda «come ci hai conosciuto?»** sulla schermata «📬 Ci siamo quasi» della registrazione artigiano: →6← bottoni (Facebook, Instagram, Google, Un amico, LinkedIn, Altro), un tocco e finisce lì. Tabella `come_ci_hanno_trovato` (solo scrittura da anon, come visite_sito) + vista `risposte_come_ci_hai_trovato`. Le risposte compaiono nella card «Da dove arrivano» sotto «Cosa dicono loro». →22← prove verdi
- [4 set] **Card «Da dove arrivano» nel pannello admin**: i dati c'erano dal 19 agosto (`js/conta-visita.js` → `visite_sito`, →1.447← righe) ma nessuno poteva rileggerli. Fatto: vista `arrivi_per_canale` (security_invoker), function `netlify/functions/admin-arrivi.js` (service_role, come admin-utilizzo), sezione + voce di menu in `admin.html`. Numeri al 4 set: Facebook →239← persone in 30 gg, Diretto →107←, Instagram →47←, Google →32←. ⚠️ Facebook →239← su →239← e Instagram →47← su →47← arrivano DAGLI ANNUNCI: il traffico social organico è praticamente zero
- [4 set] **Salvataggio del profilo NEGOZIO sistemato**: scriveva `nome_negozio`, `prodotti`, `marchi` — nessuna delle tre esisteva in `imprese`. Ora `nome_negozio` → `nome_attivita`, e le colonne `prodotti` e `marchi` sono state AGGIUNTE al database (migrazione `aggiungi_prodotti_marchi_a_imprese`, text nullable). Deciso da Alex il 4 set. ⚠️ Da fare: mostrarle sulla scheda pubblica del negozio, oggi nessuna pagina le legge
- [4 set] **Freccia «Indietro» uguale in tutta l'area riservata** · nuovo `js/freccia-indietro.js`, una riga sola prima di `</body>` in →13← pagine (i 4 pannelli, pannello-candidato, modifica-profilo, ricarica-crediti, le-mie-inserzioni, candidature-lavoro, attiva-profilo, recensioni-impresa, gestionale-operatore, gestionale-invito). Stesso bottone del gestionale (`.sh-back`): freccia grande con scritto «Indietro», in alto a SINISTRA. Nelle sezioni dei pannelli prende il posto delle vecchie scritte «← Torna»; nelle pagine normali sta in cima e la vecchia uscita in fondo sparisce. Non si mette sulla dashboard e non tocca il gestionale, che ha già la sua. Deciso con Alex: solo area riservata, non le →220← pagine pubbliche che hanno già il menu
- [4 set] **Controllo automatico fra →7← giorni: «la registrazione corta ha funzionato?»** · lavoro programmato per l'**11 settembre 2026 alle 9:00** (gira nella nuvola, non serve il PC acceso). Numeri di partenza fissati oggi: nei →14← giorni PRIMA (21 ago → 3 set) →24← iscritti = →1,71← al giorno, su →1.236← visite, cioè si iscriveva l'→1,9←% di chi arrivava. L'11 set confronterà iscritti/giorno, percentuale, canali e le risposte a «come ci hai conosciuto?». Nel rapporto è scritto di dire chiaramente «troppo presto» se la differenza è piccola, invece di far sembrare un successo un numero che non lo è. Il costo per iscrizione su Meta lo può vedere solo Alex nel pannello inserzioni: il lavoro gli darà il numero di iscritti da dividere per la spesa
- [4 set] **Tolti da `modifica-profilo.html` i riquadri «🎬 Video profilo» e «🤖 AI integrata nel profilo»** (Alex: «queste due diciture non servono a niente, togliamole»). ⚠️ Scoperto togliendoli: **non facevano niente**. Il riquadro del video non aveva né un `<input type="file">` né una funzione di caricamento — cliccarlo non apriva nulla; quello dell'AI era solo una frase. Tolti anche i due `overlay-` del lucchetto Premium e la lista che li accendeva. Se un giorno il video si potrà caricare davvero, il riquadro si rimette INSIEME al codice che lo carica. Backup: `prove-claude/modifica-profilo-prima-tolti-premium-4set.html`
- ✅ [4 set] **Chiuse dal lavoro di oggi, tolte dalla lista degli aperti**:
  · i testi sotto i 13 px delle →4← registrazioni (le scritte piccole stavano nella barra dei passi e nel contatore «0/200», spariti con i passi; le due righe in fondo portate a →14,5←px) — resta solo il footer del sito
  · la domanda «come ci hai conosciuto?» su tutte e →4←
  · «replicare su impresa, negozio, professionista» (era la voce 0, scritta due volte)
  · «il pannello per completare il profilo»: i campi tolti hanno casa in `modifica-profilo.html` e la fascia «profilo completo» conta anche WhatsApp, CAP e logo
  · i →3← difetti della registrazione artigiano del 2 set: la tendina città era già sistemata dal 3 set, il «terzo mestiere fuori dal riquadro» e il «non torna in cima dopo Avanti» non esistono più perché non ci sono più né il terzo mestiere né i passi
  · `options.data` nel signUp: controllato, tutte e →4← le pagine lo usano già e nessuna fa più l'insert manuale in `imprese` — la voce era vecchia di →6← settimane
- [4 set] **Registrazione PROFESSIONISTA in UNA schermata** — le →4← registrazioni sono tutte corte · →7← caselle: nome, email, password, professione, regione, provincia, città + spunta. Domanda «come ci hai conosciuto?» con `tipo: 'professionista'`. Sfondo blu → grigio chiaro come le altre. ⚠️ **Difetto vero trovato dal banco**: `getComuniCompetenza()` leggeva `document.getElementById('comuni_competenza').value` senza rete — con la casella tolta dal modulo saltava TUTTA la registrazione, e l'errore finiva nel `catch` di submitForm, quindi l'iscritto leggeva solo «Errore durante la registrazione» e nessun account veniva creato. Reso difensivo. Il banco l'ha beccato subito (→6← rosse); rimettendo la lettura senza rete tornano →6← rosse. Backup: `prove-claude/registrazione-professionista-prima-mini-4set.html`
- [4 set] **Campi del PROFESSIONISTA nel pannello**: aveva già CAP, indirizzo, albo, P.IVA; aggiunti **Zone di lavoro**, **Comuni di competenza**, **WhatsApp**, **Quante persone nello studio** + la scheda che porta al pannello per logo e foto. Backup: `prove-claude/modifica-profilo-prima-professionista-4set.html`
- ⬜ **Ancora senza casa nel pannello**: le **prestazioni** del professionista (le spunte «i clienti ti trovano cercando la singola prestazione») erano nel vecchio modulo e in `modifica-profilo.html` non ci sono. La colonna `prestazioni` esiste. Da fare
- [4 set] **Registrazione NEGOZIO in UNA schermata** (la seconda delle tre) · →7← caselle: nome del negozio, email, password, tipo di negozio, regione, provincia, città + spunta. Tolti dal modulo: P.IVA, indirizzo, civico, CAP, descrizione, anno, dipendenti, WhatsApp, telefono, sito, specializzazioni, zone, anni di esperienza, logo, piani. Domanda «come ci hai conosciuto?» con `tipo: 'negozio'`. ⚠️ Trappola presa e sistemata: questa pagina aveva lo **sfondo BLU** perché il modulo stava dentro un riquadro bianco — tolto il riquadro (per farla uguale alle altre) le scritte sono diventate blu su blu, il link dei Termini era illeggibile. Sfondo portato a `#f4f6f9` come le altre due. Il banco delle pagine NON se n'era accorto: non misura il contrasto, l'ho visto guardando la foto. Backup: `prove-claude/registrazione-negozio-prima-mini-4set.html`
- [4 set] **Campi del NEGOZIO nel pannello**: aveva già CAP e indirizzo; aggiunti WhatsApp e «quante persone lavorano in negozio» + la scheda che porta al pannello per logo e foto. Tolti anche →7← pezzi di testo piccolo scritti a mano dentro `modifica-profilo.html` (le due tendine a →14←px grigie, «(opzionale)» a →12←px, le pastiglie PREMIUM a →11←px, il riquadro dell'AI a →13←px, la nota della disdetta): adesso nessuna scritta sotto i →14←px, a parte il footer di tutto il sito
- [4 set] **Registrazione IMPRESA in UNA schermata** (la prima delle tre da replicare) · da →4← passi a →1←, →7← caselle: nome/ragione sociale, email, password, mestiere, regione, provincia, città + spunta termini. Tolti dal modulo (si mettono dal pannello): P.IVA, indirizzo, civico, CAP, descrizione, anno fondazione, dipendenti, WhatsApp, telefono, sito web, specializzazioni, zone, anni esperienza, logo e la scelta del piano. Aggiunta la domanda «come ci hai conosciuto?» con `tipo: 'impresa'`. Grafica come l'artigiano (riquadro →680←px, etichette →16←px scure, caselle →16.5←px): il banco delle pagine è passato da →8← scritte troppo piccole a →0←, resta solo il footer. Backup: `prove-claude/registrazione-impresa-prima-mini-4set.html`
- [4 set] **Le →4← caselle tolte hanno casa anche per l'IMPRESA** in `modifica-profilo.html`: scheda «🏠 Indirizzo e contatti» (Indirizzo, CAP, WhatsApp, Quanti dipendenti) + scheda «🖼️ Logo e foto dei lavori» che porta al pannello. Backup: `prove-claude/modifica-profilo-prima-campi-impresa-4set.html`
- [4 set] **Banco nuovo delle registrazioni**: `prove-claude/banchi-fissi/pagine/banco-registrazione.js`, gira insieme al banco delle pagine (`gira-pagine.sh`). Apre la pagina in un browser vero con Supabase FINTO (non crea nessun account), riempie il modulo e controlla →19← cose per pagina: niente passi, →7← caselle, l'ordine dei rimproveri (prima il nome, poi i Termini), l'account creato una volta sola, città e mestiere che arrivano al database, il telefono tolto che non fa saltare niente, la schermata «Ci siamo quasi», i →6← bottoni della domanda e il tipo giusto nella tabella. Artigiano + impresa: →38← verdi. Provato con →2← sabotaggi (spunta prima delle caselle, tipo sbagliato): li becca. Quando toccherà a negozio e professionista basta aggiungere il nome nella lista `CORTE`
- ✅ [4 set, ore 20] **PUBBLICATO da Alex**: controllato sul sito vero — `js/freccia-indietro.js` e `js/completa-profilo.js` (con `chiaviCalcolate`, WhatsApp e CAP) rispondono online, e `modifica-profilo.html` mostra la scheda «La tua presentazione — è la tua pubblicità». I pannelli non si possono controllare da fuori (robots.txt li blocca), ma erano nello stesso push
- [4 set] **Modifica profilo a tre quarti di pagina** (`width: 75%`, max →1500←px, sotto i →1100←px torna a tutta larghezza) — chiesto da Alex
- [4 set] **La descrizione ha una scheda sua** · Alex: «si devono creare una recensione da soli, farsi una buona pubblicità». Prima era l'ultima casella di «Presentazione», alta →100←px, col contatore a →11←px grigio chiaro. Adesso: scheda `#scheda-descrizione` color crema con bordo arancione, casella alta →200←px a →17←px, contatore a →14←px leggibile, esempio vero nel segnaposto e una riga di spunti sotto («che lavori fai · da quanti anni · in che zone · in quanto rispondi»)
- [4 set] **La card «Il mio profilo pubblico» si chiama «Completa il tuo profilo»** (sottotitolo «Più è pieno, più ti scelgono») in tutti e →4← i pannelli. Cambiate anche le →8← risposte dell'assistente AI che citavano il vecchio nome (→2← per pannello), se no mandava le imprese a cercare una card che non esiste più
- [4 set] **Grafica di `modifica-profilo.html` rifatta** (Alex: «i caratteri sono troppo chiari e piccoli, la grafica è orrenda») · blocco `<style id="ti-grafica-2026">` in fondo alla testata, cambia solo l'aspetto: riquadro 980px invece che a tutta pagina, etichette 15.5px scure (erano 13px #333), caselle 16.5px con bordo 1.5px (erano 14px), titoletti di sezione 17px con la barretta colorata (erano 12px MAIUSCOLI minuscoli), bottone «Salva» 17.5px che resta appiccicato in fondo allo schermo. Backup: `prove-claude/modifica-profilo-prima-grafica-4set.html`
- [4 set] **La barra «profilo completo» (`js/completa-profilo.js`) migliorata** · ⚠️ ERRORE MIO: ne avevo aggiunta una SECONDA in `pannello-artigiano.html` senza cercare che ce ne fosse già una, caricata dai 4 pannelli da agosto — tolta subito, ne resta UNA. Poi: il mestiere adesso vale se c'è in `mestiere` O in `mestieri` (in `imprese` ci sono TUTTE E DUE le colonne: `mestiere` piena in →111← imprese su →115←, `mestieri` in →65←; →3← imprese avevano solo la lista e leggevano «Manca: Mestiere» pur avendolo messo). Aggiunte le voci **WhatsApp** (peso →6←) e **CAP** (peso →4←). Aggiunta la voce **Logo** (peso →10←) ma chiesta SOLO a chi è Premium: nei pannelli il bottone del logo è riservato al Premium, a un Free sarebbe una pastiglia che non potrà mai togliere. Backup: `prove-claude/completa-profilo-prima-4set.js`
- [4 set] **Banco nuovo per la fascia**: `prove-claude/banchi-fissi/fascia/banco-fascia-profilo.js` + `gira-fascia.sh` (gira SUL PC in →1← secondo, niente browser) — →15← verdi. ⚠️ La PRIMA versione del banco **ricopiava** la formula invece di leggerla dal file: sabotando il codice vero restava tutto verde, misurava se stesso. Rifatto: adesso ritaglia `VOCI`, `pieno()`, `calcola()` e `chiaviCalcolate()` dal file vero, e se non le trova più si ferma dicendo «BANCO CIECO». Provato con →3← sabotaggi (mestiere, logo ai Free, funzione rinominata): li becca tutti
- ⚠️ [4 set] **`gestionale-config.html` è TRONCATO**: →3← `<script` ma solo →2← `</script>`, niente `</html>`, e il codice si interrompe a metà riga (`...eq("id",d.dataset`). Vuol dire che l'ultimo blocco di codice non gira. Non l'ho toccato: va ripreso dall'ultima versione buona
- [4 set] **Le →4← caselle tolte dalla registrazione hanno una casa**: in `modifica-profilo.html`, scheda «🏠 Indirizzo e contatti» dell'artigiano — Indirizzo, CAP, WhatsApp, Quanti siete. Le colonne `indirizzo`, `cap`, `whatsapp`, `dipendenti` esistevano già in `imprese`. Aggiunta anche la scheda «🖼️ Logo e foto dei lavori» che porta al pannello: il logo e le foto NON mancavano, stavano solo in un altro posto (logo sulla dashboard di `pannello-artigiano.html` → `imprese.logo_url`; foto nella sezione `#foto-lavori` → tabella `lavori_foto`). Banco delle pagine: nessun errore, resta solo il footer a 12.8px che c'è su tutte le pagine. Backup: `prove-claude/modifica-profilo-prima-campi-artigiano-4set.html`
- [4 set] **Salvataggio del profilo PROFESSIONISTA sistemato**: `modifica-profilo.html` scriveva la colonna `albo`, che non esiste (si chiama `numero_albo`) — il database rifiutava tutta la riga e al professionista non si salvava niente (zone, specializzazioni, foto). Segnalato da un'iscritta vera. Backup: `prove-claude/modifica-profilo-prima-albo-4set.html`
- [4 set] **Registrazione artigiano in UNA schermata**: da →4← passi e →26← caselle a →1← schermata e →7← caselle (nome, email, password, mestiere, regione, provincia, città + spunta termini). Email e password adesso sono in cima. Tolti i piani/prezzi dall'ultimo passo, messa in cima la riga «iscriversi e restare è gratis». Backup: `prove-claude/registrazione-artigiano-prima-mini-4set.html`
- [4 set] Skill `controllo-settimanale-sito` + primo controllo con la skill; agente del lunedì collegato alla skill; questo quaderno; skill `lavori-aperti`; skill `conti-tornano`, `assistenza-ai-e-computo` e `pagine-nel-browser` con i banchi tirati fuori dagli zip (chat AI →168← verdi) e messi in `prove-claude/banchi-fissi/` (conti →34← verdi sul PC, computo →55←+→33← verdi nella nuvola)
- [3 set] Ispettore del lunedì; email gestionale a 89 imprese; archivio «Email inviate» in admin; allegati foto/PDF nella chat di assistenza (gestionale + 4 pannelli); Personalizza pannello a tutta pagina; risposta alle recensioni + pagina `recensioni-impresa.html`; guide infissi/pavimento/imbiancare/cappotto con la Tariffa Lazio
- [2 set] Lista dei 10: chiusi 1, 2, 3, 5, 6 (pastiglie mestieri, linguetta recensioni, limit 50, bollino P.IVA, titolo/descrizione foto)
- [1 set] Banchi rossi del 31 ago; testata nuova su 3 pannelli; copertina; WhatsApp mostrato; meta e sitemap

## 10 nov 2026 — IN PROGRAMMA (chiesto da Alex)
- **Giornate al centro** (in corso): ogni giornata con Foto · Spesa · Benzina e km · Fattura o bolla; poi lista degli acquisti del mese in PDF (dalle righe lette sulle foto di fatture e bolle: «guanti 10 paia, malta 20 sacchi»); Squadra fatta come Giornate; uso da soli; app operaio con l'icona sul telefono e chat col capo.
- **«Sei anche un professionista?»**: nel menu del gestionale impresa e artigiano un pulsante che, se sì, aggiunge le voci dello studio tecnico (Computo metrico vero al posto di «Computo da prezzare», pratiche, crediti formativi e le altre voci del professionista). Da fare dopo le Giornate.

### 10 nov 2026 — Acquisti del mese: FATTO
Punto 2 di «Giornate al centro» chiuso (vedi docs/COLLAUDO-SEMPLICITA.md). Restano: punto 3 Squadra come Giornate, punto 4 uso da soli, punto 5 app operaio installabile con chat col capo. Poi «Sei anche un professionista?».

### 10 nov 2026 — Squadra come Giornate e «Sei anche un professionista?»: FATTI
Restano: punto 4 (Giornate da soli), punto 5 (app operaio installabile + chat col capo, in programma per la sera del 10 nov), Squadra del Noleggio. «Sei anche un professionista?» ricorda la scelta solo sul telefono: se serve su tutti i dispositivi va messa nel database.

### 10 nov 2026 (sera) — IN PROGRAMMA, chiesto da Alex: BOLLE CONTRO FATTURE A FINE MESE
- Le bolle fotografate (app operaio e «Giornate di cantiere») a fine mese vanno in un **resoconto nel PDF**: tutto quello che si è preso, riga per riga (somma delle righe uguali, come «Acquisti del mese»).
- Poi il **confronto con le fatture** che il fornitore manda al capo: bolle e fatture devono combaciare. Perché: tante volte il fornitore aggiunge materiali in fattura e nessuno se ne accorge.
- Da segnare: cosa c'è in fattura e non in nessuna bolla (in rosso), cosa c'è in bolla e non in fattura, quantità diverse.
- Base già pronta: `gest_acquisti` (righe di merce lette dalla foto con `ai-fattura`, collegate a `fattura_id`). Da decidere: come tenere separate le righe «da bolla» da quelle «da fattura» (oggi una bolla senza importo salva solo la merce).
- Vale anche per la pagina «Giornate di cantiere» di Alex su Claude.

### 10 nov 2026 (sera) — FATTO: bolle contro fatture
- `js/gest-bolle-fatture.js`: in «Acquisti del mese» il riquadro «Bolle e fatture» (per fornitore: bolle accanto alla fattura, rosso = in fattura e non in bolla o in più) e nel PDF la parte «3. Bolle e fatture».
- Righe di bolla = `gest_acquisti.fattura_id` vuoto; di fattura = pieno. Nomi accoppiati anche se scritti diversi (stesse parole, stessa unità). Fornitore senza bolle: non accusa niente.
- «Tutto quello che hai comprato» non conta più due volte la stessa merce (bolla + fattura).
- La bolla dell'operaio entra solo dopo «Leggi la bolla» del capo.
- Banco nel contenitore di Claude: `/home/claude/banco-bf/banco.js` (13 verdi, 2 sabotaggi accusati).
- Fatti oggi anche: app operaio installabile (Cantiere), «Scrivi al capo», giornata completa con foto/spese/bolla da approvare, Giornate da soli (commit 4c2f4bc).
- Restano: Squadra e Acquisti nel Noleggio; «Sei anche un professionista?» su tutti i dispositivi (colonna nel database, chiedere ad Alex); merce dalla foto di «Parla»; confronto anche nella pagina «Giornate di cantiere» su Claude.
- [10 nov sera] FATTO: la foto della bolla con «Parla» (js/gest-parla.js) legge anche la merce con ai-fattura: bolla senza prezzo = scheda blu «Bolla del fornitore», merce in gest_acquisti (riga di bolla) col fornitore (se manca in rubrica lo aggiunge al «Salva tutto»). Con prezzo resta anche la spesa. Nel Noleggio non cambia niente (non ha gli Acquisti).
- [10 nov sera] DECISO con Alex: Squadra come Giornate e Acquisti NON si portano nel Noleggio per ora (il Noleggio non ha Giornate né Fatture da pagare: andrebbero costruite prima).
- [10 nov sera] DIFETTO TROVATO e corretto: «Metti i prezzi con l'AI» su 30 righe lavorava 35 s, Netlify taglia a 30 (504): prezzi pronti ma mai arrivati e 5 messaggi scalati. Ora: pezzi da 20 righe, la chiusura la scrive il server (un giro di AI in meno), freno a 22 s con rimborso, e una risposta fallita non scrive la riga «utente» (chat_stato non la conta). Restituiti i 5 messaggi a info@.

## 16 nov 2026 (sera, 2)
- FATTO: la «più vicina» lontana si legge e basta; «Sposta più lavorazioni» nel computo.
- APERTO: IVA e quadro economico nel computo privato (prima chiedere ad Alex: per Claude l'IVA sta nel preventivo). Non provati: importa da Excel, lavori pubblici, SAL coi dati, Duplica/Variante.
- APERTO: la rasatura sceglie ancora la voce a gesso; la guaina liquida sceglie la pedonabile.
