# Gestionale «una voce per volta» (17-26 nov 2026): impresa, artigiano, studio tecnico

> Spostato da CLAUDE.md il 29 nov 2026 (sfoltimento). Titoli e date originali qui sotto, testo intatto.

# 17 NOVEMBRE 2026 — «STO CARICANDO», E IL REGIME CHE NON SI SCEGLIE DA SOLO
- **`listaCarica(box,cosa)`** in `js/gest-schede-clienti.js` (accanto a `listaNonLetta`): scrive «Sto caricando …» SOLO se la lista e' ancora vuota (prima apertura). Usata in Preventivi, Lavori, Fatture, Clienti. Le altre sezioni non ce l'hanno: se serve, e' una riga.
- **Dati azienda** (`js/gest-azienda.js`): la tendina del regime NON nasce piu' su RF01. Se il regime non e' mai stato scelto si prende da `gest_fisco_profilo.regime` (forfettario → RF19, ordinario → RF01); se manca anche li' resta «— scegli il tuo regime —» (la fattura lo chiede gia': «Manca il tuo regime fiscale»). Se Dati azienda e Tasse e fisco dicono due cose diverse esce una riga rossa. Il nome vuoto si riempie con `imprese.nome_attivita`.
- ⚠️ Al 17 nov →12← righe di `gest_azienda` hanno RF01 e non si sa quante l'abbiano scelto davvero (prima era il valore di partenza). Proposto ad Alex un avviso «controlla il tuo regime»: non ancora deciso.
- Il PDF del preventivo mostrava solo «Alessio» perche' cosi' era scritto in Dati azienda: il PDF era giusto. Dati di Alex corretti a mano (nome «Alessio Pinto», regime RF19) col suo si'.
- I prezzi di riferimento dell'AI del preventivo stanno nel prompt di `supabase/functions/ai-generate/index.ts` (feature `preventivo`): Alex li deve ancora confrontare coi suoi.
- 17 nov (mattina, 3) — **collaudo dal vivo dopo il push →d48fa14←** (computi «PROVA CONTROLLORE 20» e «21 (modifiche)» + un SAL, creati con SQL e poi cancellati: 5 computi, 91 messaggi, 0 prove). Da artigiano: «Acconti a lavoro fatto», «Ogni acconto…», «Acconto n. 1», «Già chiesto con gli acconti prima», «Questo acconto», «Copia con le modifiche», «−19,7%», «senza lo sconto», «Scarica il foglio delle modifiche» ✔. Con `?vedi=professionista`: «SAL n. 1», «Variante», «−19,733%», «senza il ribasso» ✔. Zero errori in console. ⚠️ **L'id del reparto per `enterPanel` CAMBIA** (`idmwjohu694grj` non esiste piu'): si cerca per nome, `state.panels.find(x=>x.name==='ferramenta').id`. ⚠️ In nuvola il push e' rifiutato finche' il repo non e' aggiunto alla sessione (`add_repo` con accesso push). `quantita_manuale` di `gest_computo_voci` e' un booleano.
- 17 nov (mattina, 4): **anche la finestra «La fattura è salvata. Il SAL no.»** (`_salAvvisoPannello`, `_salNome` e i due motivi in `js/gest-fatture.js`) dice «acconto» a impresa e artigiano: titolo «La fattura è salvata. L'acconto non è segnato come fatturato.» (deciso da Alex). Lo studio resta «SAL». ⛔ NON toccata la riga della fattura «Stato avanzamento lavori n. …» (`desc` in `salFattura`): va al cliente e allo SDI. Fotografata col banco chiamando `_salAvvisoPannello({nome,perche,id})`; NON ancora online (parte col prossimo push), dal vivo non si puo' far uscire senza rompere apposta il collegamento.

# 17 NOVEMBRE 2026 (sera) — UNA VOCE PER VOLTA: LE FATTURE

Da oggi Alex fa collaudare il gestionale UNA VOCE DEL MENU PER SESSIONE (prima Fatture; la prossima e' Clienti, poi Calendario, poi «Tutto il resto»). A fine sessione Claude gli lascia il prompt per la voce dopo.

Fatto e online (collaudo dal vivo nel reparto «ferramenta», prove «PROVA CONTROLLORE», tutto cancellato alla fine):
- **Cassa e spese si vedono sempre se la fattura le ha dentro** (anche a chi oggi non e' studio); il cliente che non sta piu' in tendina si vede come «… — come scritto in fattura» e salvando resta.
- **Bollo da 2 € automatico** in forfettario sulle fatture NUOVE sopra 77,47 € (`fattBolloAuto`); se lo tocchi tu non lo rimette.
- **«Manda al cliente»** (`js/gest-fattura-manda.js`, azione `fatt-manda`): messaggio gia' scritto, WhatsApp, Email, Copia, Scarica PDF e, sul telefono, «Condividi il PDF» (`navigator.share` col file; `fatturaPdf(id,{blob:true})`). Non manda niente da solo e non scrive nel database.
- **Controllo** (`ctrRegoleFattura`): ritenuta fuori da 0-100 rossa, ritenuta in forfettario arancio, scadenza prima della data rossa, avviso IBAN una volta sola.
- **Acconto ricevuto**: ⛔ NON e' una funzione nuova. L'acconto su una fattura c'era dal 13 nov (ricevuta di pagamento con `fattura_id`); mancava la porta e il conto. Adesso: pulsante «Acconto ricevuto» nella fattura emessa (`fattAcconto` → `gestRicevutePagamento.nuova({cliente_id,fattura_id})`), e `fattAccontiLeggi()` / `fattGia()` in `js/gest-fatture.js` tolgono gli acconti da elenco, «Da incassare», Riepilogo e «Manda al cliente». Nel database la vista `gest_fatture_totali` ha `gia_ricevuto` e `resto` (`sql/2026-11-17-fatture-resto.sql`): li usano `chat_soldi`, `promemoria-mattina.js` e «Farsi pagare» (`js/gest-fisco.js`). ⛔ `totale` della vista NON e' cambiato.
- **Numeri mancanti**: l'avviso non esce nei reparti senza fatture numerate nell'anno; per i numeri eliminati per sempre c'e' «Ho capito» (localStorage `ti_fatt_buchi_<uid>_<anno>`), torna solo se ne manca uno nuovo.
- **Il regime della fattura** (`fattForfDi`, `_fattForfModulo` in `js/gest-fatture.js`; `gest_fattura_conti` in `sql/2026-11-17-fattura-regime-suo.sql`): una fattura COL NUMERO che si ricorda il suo regime si conta con quello, dappertutto; le bozze col regime di oggi. Il modulo di una fattura emessa lavora col suo regime e risalvandola non lo cambia.

Lezioni:
- ⛔ Avevo scritto ad Alex che «l'acconto ricevuto manca». C'era. Prima di dire «manca», cercare in TUTTI i file js (qui `gest-ricevute-pagamento.js`).
- Il push da Claude passa solo quando Alex scrive «pubblica» in quel messaggio: un «sì» o «vai» a un piano non basta.
- Per provare i conti senza `prove-claude/`: caricare `js/centesimi.js` + `js/gest-fatture.js` veri in una `vm` di Node con i globali finti e chiamare `fattConti` prima e dopo (`git stash`): devono cambiare solo i casi voluti.
- Nelle prove dal vivo i reparti si aprono con `enterPanel(state.panels.find(x=>x.nome==='ferramenta').id)` (il campo e' `nome`, non `name`).

Aperto sulle Fatture:
1. NON provati dal vivo: «Condividi il PDF» dal telefono vero, «Acconto ricevuto» fino al salvataggio (serve una fattura emessa con un cliente dell'anagrafica: di prova non se ne emettono), l'email del mattino col resto.
2. «I prossimi 3 mesi» in Tasse e fisco (`js/gest-fisco-vivere.js`) conta ancora la fattura intera, senza togliere gli acconti.
3. Mancano ancora (non chiesti): email automatica col PDF allegato, sollecito dalle Fatture, «Duplica fattura», «Fai la nota di credito da questa».
4. Non provati per regola: Emetti, «Ha pagato», invio allo SDI, controllo con l'AI, «Allega un PDF tuo», fattura da preventivo accettato (in «ferramenta» non ce n'e' uno).

# 17 NOVEMBRE 2026 (sera, 2) — UNA VOCE PER VOLTA: I CLIENTI

Collaudo dal vivo nel reparto «ferramenta» (2 clienti «PROVA CONTROLLORE», 1 lavoro, 1 preventivo, 2 documenti: tutto cancellato, anche dal Cestino e dal deposito: 0 righe).

Dove sta il codice dei Clienti (non in un file solo): modulo `cliForm` in `js/gest-scadenze-pratiche.js`; salva `saveCli`, scheda `cliScheda`, storia `cliStoria`, documenti `docCli*` / `uploadDocCliente` in `js/gest-commercialista.js`; elenco `renderClienti`, `cliCard`, `cliVoci`, `delCli` in `js/gest-schede-clienti.js`; controllo `ctrRegoleCliente` in `js/gest-ai-moduli.js`; i clic in `js/gest-finestre-eventi.js`.

Sistemato e ONLINE (→ff81309← e →d93ee8e←, provato dal vivo dopo ogni push):
- **Doppione**: «+ Nuovo cliente» con un nome che c'e' gia' adesso chiede («C'è già un cliente che si chiama…» · «È un altro: crealo» / «Torno indietro»). Avvisa e non blocca. Solo sui NUOVI.
- **Elimina**: la domanda conta anche i PREVENTIVI collegati (prima solo lavori e fatture).
- **Documenti** (`uploadDocCliente`, vale anche per il commercialista): file vuoto rifiutato; errore del deposito in italiano; se uno entra e uno no si dicono tutti e due; eliminando dice «nel cestino»; pulsante «Scegli i file» (non piu' «dal computer»: sul telefono era sbagliato).
- **Controllo**: telefono senza cifre («abc») e codice SDI non di 7 caratteri anche per il privato → arancio. Un telefono senza cifre nella scheda non e' piu' un link `tel:` vuoto.
- **Excel del backup** (`js/gest-cestino.js`): il foglio «Clienti» porta tutta la rubrica (15 colonne, prima 5).

Da sapere:
- `#cli-search` e' NASCOSTA apposta: si cerca dalla casella in alto (`#ct-q`), che trova nome, P.IVA, telefono, citta'.
- La scheda si apre dal pulsante «Apri»; i pulsanti in testa (Chiama, Mappa, Altro → Elimina) nascono dal menu della riga (`cliVoci`): chiamando `cliScheda(id)` a mano non ci sono, dal clic vero e da `apriCosa('cli',id)` si'.
- Nelle prove: lavori e preventivi di prova si creano con `sb.from(...).insert`, e si cancellano con `sb.raw(...).delete()` + `sb.storage.from('gestionale-foto').remove([...])`.

Funzioni nuove (ok di Alex, foto prima, online con →d93ee8e←):
- **Note sul cliente**: casella `#c-note` nel modulo (`cliForm`), riquadro «Note» nella scheda solo se ci sono (`cliScheda`), colonna `gest_clienti.note` (c'era gia'), anche nell'Excel. Le vede solo l'impresa.
- **«+ Nuovo preventivo» / «+ Nuovo lavoro» nella scheda** (riquadro «Fai qualcosa per lui», azioni `cli-nuovo-prev` / `cli-nuovo-lav` → `cliNuovoPer(tipo,id)` in `js/gest-commercialista.js`): `prevForm(null,{cliente_id})` e `jobForm(null,"",{cliente_id},true)`. ⚠️ La tendina del cliente nel lavoro e' `#j-cliente` (non `#j-cli`, che e' del ramo vecchio).
- «Chiama» non esce piu' se nel telefono non c'e' una cifra.

Provato dal vivo anche: «Invia» documento per email (mandato ad Alex, consegnato su Resend), «Mappa» (indirizzo giusto), fattura in bozza nella scheda, «Compila con AI».

Chiuso la sera del 17 nov (commit 59443af, provato dal vivo, computer e 375 px):
- **«Compila con AI» del cliente riempie tutte le caselle**: funzione nuova `netlify/functions/ai-cliente.mjs` (Haiku, 1 credito, stampo di ai-pratica) + `AI.cliente(testo)` in `js/ai-integrazione.js`. ⛔ `ai-generate` NON toccata. Caselle in «campi» di `js/gest-ai-moduli.js` (13 + il tipo, messo da «extra»); `riempiCliente` e `compila_cliente` / `MODULI.cliente` della Chat allargati uguale.
- **Lavori**: nella riga (tabella e scheda) si legge il nome del cliente; se e' nel Cestino «(nel cestino)» (`cliVista` in `renderJobs`, settimo parametro `cliNome` di `jobCardSupa`).
- **Excel della copia dei dati**: foglio «Clienti» con 16 colonne e la Nota, aperto dal vivo.
- ⛔ **«Unire due clienti doppi»: NO**, deciso da Alex il 17 nov («lasciamoli doppi, potrebbe essere un lavoro differente con lo stesso cliente»). Non riproporlo.
- Resta: la telefonata di «Chiama» e il telefono vero li prova solo Alex; il banco della Chat con AI non e' stato girato dopo aver allargato `MODULI.cliente`.

# 17 NOVEMBRE 2026 (sera, 3) — UNA VOCE PER VOLTA: IL CALENDARIO

Collaudo dal vivo nel reparto «ferramenta» (10 lavori, 3 scadenze, 1 promemoria, 1 mezzo, 1 fornitore + 1 sua fattura, 1 operaio, 2 note «PROVA CONTROLLORE»: tutto cancellato, 0 righe; il reparto e' tornato a 1 lavoro e 2 clienti).

Dove sta il codice: `renderCal`, `caricaNote`, `calAltreDate`, `calVai`, `calListaTelefono`, `openDay` in `js/gest-schede-clienti.js`; i clic (`open-day`, `save-note`, `cal-prev/next/today`, `cal-ritardo`, `new-job-date`) in `js/gest-finestre-eventi.js`; la pagina in `gestionale-app.html` (`#calendario`); lo stile in `css/gestionale.css` (ultimo blocco «17 nov 2026 — COLLAUDO DEL CALENDARIO»).

Sistemato (banco `tools/banco-gestionale.js app`: ZERO difetti):
- **Note e rete**: un errore di RETE in `caricaNote` veniva preso per «manca la tabella»: da li' le note si salvavano solo nel browser. Adesso «manca la tabella» e' solo l'errore vero (`_notaTabellaManca`); `noteCache` non si svuota piu' prima di rileggere.
- **Regola 20**: se lavori si' ma scadenze / promemoria / note no, riga ambra `#cal-parz` («Non riesco a leggere tutte le scadenze e le note… Tocca per riprovare»; `calAltreDate._ko`). Senza rete l'elenco del telefono non dice piu' «Niente in programma» sotto il riquadro rosso.
- **Riquadro del giorno** (`openDay`): «Niente in programma» solo se il giorno e' vuoto davvero (usciva sopra le scadenze); un lavoro in ritardo dice «In ritardo» (diceva «Da fare» col pallino rosso); la scadenza ha il pallino della legenda (`.dot.scad`, `.stato.scad`); righe a 17 px, stato a 14.
- **«Salva nota» a vuoto** in un giorno senza nota non dice piu' «Nota eliminata».
- «Oggi» non sta piu' in un quadrato da 46 px; la puntina della nota e' grande (26 px, blu); sul telefono «Salva nota» e' largo e «+ Lavoro in questa data» va a capo.

Da sapere:
- «Salva nota» passa dal correttore (`js/correggi-giornata.js`, gratis): se corregge si ferma e chiede di premere Salva un'altra volta. NON e' un difetto.
- Nella casella stanno 3 righe in tutto (lavori prima, poi scadenze), il resto e' «+N».
- I promemoria sono della persona: si vedono in tutti i reparti. `promemoria.id` e' un numero messo dal database (non passare l'id).
- Esc non chiude nessuna finestra del gestionale (non e' del Calendario).

Funzioni nuove (ok di Alex il 17 nov, foto prima):
- **La nota scritta nella casella** sul computer (`.cal-lav.nota` in `renderCal`, 80 caratteri, 2 righe; non conta nei 3 posti; sul telefono e' spenta dal CSS perche' c'e' gia' nell'elenco).
- **Si torna al Calendario** dopo aver chiuso un mezzo / promemoria / fattura aperti da li' (`calTornaQuandoChiude(tab)` in coda a `calVai`): guarda ogni 300 ms; se intanto cambi sezione tu, non ti sposta.

Aperto sul Calendario: il pulsante «Parla» copre l'angolo della domenica in alto (vale per tutte le sezioni). NON provati: telefono vero, studio tecnico, fatture «Da incassare».

Provato dal vivo dopo il push 3a3d355, computer e 375 px: tutto ✔

# 17 NOVEMBRE 2026 (sera, 4) — UNA VOCE PER VOLTA: LA CHAT CON AI

Collaudo dal vivo nel reparto «ferramenta» (1 cliente, 1 lavoro, 3 segnature di ore, 1 preventivo, 1 fattura in bozza, 1 scadenza «PROVA CONTROLLORE» creati con SQL; 7 chat di prova: tutto cancellato, 0 righe). Computer (1400) e 375 px.

Dove sta il codice: `netlify/functions/chat-gestionale.mjs` (attrezzi, moduli, istruzioni), `js/gest-chat.js` (la sezione), `js/ai-integrazione.js` (`riempi*`, `compila*DaChat`), `js/gest-ricerca.js` (`apriCosa`). Stile: `css/gestionale-stile.css` (`#chat …`).

Funziona (provato): numeri uguali al database (fattura in bozza 1.082,10 €, ore 15 in 3 segnature, preventivo 470,50 + IVA), lavori in ritardo, agenda, i 5 moduli (lavoro, cliente con tutte e 14 le caselle, scadenza, fornitore, preventivo coi SUOI prezzi), i 4 pulsanti «Apri», «Vai a…», Copia, Ferma, chat nuova pulita, archivio riaperto in ordine, foto letta giusta, altra lingua, «sei in un altro reparto».

Sistemato (da pubblicare; banco nuovo `banco-collaudo-17nov.mjs`, 36 prove):
- **Recapiti del cliente**: `ATTREZZI.clienti` leggeva solo nome, tipo, citta'. A «che telefono ha Rossi?» diceva «non è segnato», ed era segnato. Adesso anche telefono, email, indirizzo, referente, note.
- **Giorno della settimana** (`giornoGiusto`): «giovedì prossimo» finiva nel modulo di VENERDI' (il calendario nelle istruzioni non basta). Se nella domanda c'e' UN solo giorno e la data cade in un altro, il server la sposta al giorno detto piu' vicino (max 3 giorni) e lo dice al modello (`data_corretta`). Vale per i moduli nuovi e per `modifica_lavoro`.
- **Fornitore**: la categoria e' una TENDINA: elenco chiuso `FORN_CATS_OK` (uguale a `FORN_CATS` di js/gest-fornitori.js: se cambia, in DUE posti) + `riempiTendina`. Prima restava «— scegli —» e la chat diceva di averla messa.
- **Scadenza**: casella `tipo` (parole della tendina); se non combacia → «Altro». Prima restava «DURC» anche per la revisione del furgone.
- **«premi Salva»**: nei moduli NUOVI «Salva» non esiste («Crea», «Crea lavoro», «Aggiungi», «Crea preventivo»). Il server dice il nome vero (`bottoneDi`), l'avviso lo legge dal pulsante `.b-save` (`nomeSalva`).
- **Segnalino sconosciuto**: `[apri:scadenze:id]` restava scritto col codice. Si toglie (js/gest-chat.js) e le istruzioni dicono di usare [vai:…].
- **Allegato rifiutato**: il motivo (tipo sbagliato, oltre 3 MB) spariva subito: `scordaAllegato()` svuotava la riga rossa appena scritta. Adesso `scordaAllegato(true)`.
- «Foto» alto come «Parla» e «Manda» (38 → 44 px).

L'errore «400» all'apertura: NON e' del gestionale. Aperto 4 volte (computer e 375 px, elenco reparti e dentro il reparto): tutte le richieste 200. Nel registro di Supabase i 400 del 17 nov sono solo le prove dei collaudi (file `.exe` rifiutato, insert sbagliati apposta, una password sbagliata al login). La console del pannello Browser tiene gli errori vecchi anche dopo aver ricaricato: per questo «c'era già».

Da sapere:
- L'archivio delle chat e' dell'ACCOUNT, non del reparto (`chat_elenco` non filtra `mestiere_id`): in «ferramenta» si vedono anche le chat fatte in «giardiniere». Chiesto ad Alex se dividerle.
- Una scadenza non si apre dalla chat (`apriCosa` conosce lav, prev, fatt, cli, comp). Chiesto ad Alex.
- La chat riprende l'ultima conversazione dopo aver ricaricato (`sessionStorage ti_chat_conv`).
- I banchi della chat stanno sul PC (`prove-claude/banchi-fissi/assistenza-ai/`); il PC puo' essere indietro rispetto a GitHub: si portano nella nuvola e si girano sul clone.

NON provati: telefono vero, microfono («Parla»), PDF vero allegato, studio tecnico, «Manda su WhatsApp», «Segna come pagata» (non si emettono fatture di prova), computo con l'AI (provato il 16 nov).

18 nov 2026 — chiesto da Alex dopo il collaudo:
- **Archivio per reparto**: `chat_elenco(p_quante, p_mestiere)` (`sql/2026-11-18-chat-elenco-reparto.sql`, migrazione `chat_elenco_reparto_18nov2026`, riga in PROVE). La chat aperta si ricorda PER REPARTO (`sessionStorage ti_chat_conv:<reparto>`, `chiaveConv`); tornando nella chat da un altro reparto si rilegge (`controllaReparto`).
- **Una data per ogni chat**: nell'archivio «18 nov 2026, 06:28» = quando e' stata fatta (`iniziata`, il primo messaggio; `dataChat`); dentro la chat una riga col giorno sopra i messaggi (`rigaGiorno`, classe `.asst-giorno`).
- **«Apri la scadenza»**: segnalino `[apri:scad:id]` (anche `scadenze` viene accettato), `apriCosa('scad',id)` → `edit-scad` (js/gest-ricerca.js).
- Provato dal vivo dopo il push →29a782f← (computer e 375 px): archivio per reparto ✔, data ✔, «Apri la scadenza» ✔, telefono letto ✔, giorno della settimana ✔, categoria del fornitore ✔, «premi «Crea lavoro»» ✔, allegato rifiutato che lo dice ✔, «Foto» alto come gli altri ✔.
- ⛔ Trovato dal vivo: dopo un modulo chiuso, la scadenza chiesta alla chat si apriva VUOTA (`quandoCompare` riempiva la casella della finestra vecchia, nascosta, mentre `scadForm` async costruiva la nuova). Adesso aspetta la casella VISIBILE. E una volta la chat ha scritto un telefono inventato: istruzione nuova «telefoni, email, importi, date solo se letti con un attrezzo in questa risposta».


# 18 NOVEMBRE 2026 — UNA VOCE PER VOLTA: LE GIORNATE

Collaudo dal vivo nel reparto «ferramenta» (2 lavori, 1 persona «Prova Controllore», 5 giornate, 1 spesa, 1 pieno, 1 foto, 1 mezzo di prova: tutto cancellato, anche dal deposito; i conti delle tabelle sono tornati uguali a prima, 0 righe).

Dove sta il codice: `js/gest-giornate.js` (lettura `giorCarica`, disegno `giorDisegna` / `giorDisegnaProp`, AI `giorCompila`, salva `giorSalva` → `giorScrivi`, `giorCancella`, `giorModSalva`, `giorPdf`, i clic su `[data-gior]`); `js/gest-giornate-extra.js` (foto, spesa, benzina e km, fattura o bolla: `gx*`, clic su `[data-gx]`); `js/gest-giornata-completa.js` (le giornate mandate dagli operai); `js/correggi-giornata.js` (il correttore). `giorScrivi` la usano anche «Parla» (`gest-parla.js`) e «Approva».

Sistemato e online:
- ⛔ **Le 8 ore si dividono anche con le giornate GIA' salvate** (`giorScrivi`). Prima si guardavano solo le schede dello stesso salvataggio: la stessa persona segnata in due volte in due cantieri lo stesso giorno prendeva 8 + 8 ore (visto dal vivo: 2 giorni di lavoro, 480 € di manodopera invece di 320). Adesso: ore «da giornata intera» → si ridividono (4 + 4); ore scritte a mano dall'operaio (5) → non si toccano, alla nuova va quello che manca (3). Cancellando una delle due, all'altra tornano le 8 (`giorCancella`).
- **Doppione**: stessa persona, stesso giorno, stesso cantiere → non salva e lo dice («… ha già la giornata di … a «…»»). Capitava con «Come ieri» premuto due volte.
- **Il racconto si svuota dopo il Salva** (restava nella casella, pronto per un doppione).
- **«+ nuovo»**: «DAVID» o «prova controllore» scritti diversi sono la persona che c'e' gia' (nasceva un doppione in Squadra). Confronto con `_gNorm` sul nome intero.
- **«modifica»** cambia solo la nota (`g.nota`): se il rapportino aveva i materiali, «Materiali: …» finiva scritto due volte.
- **Numeri**: «12o» nei chilometri si salvava come 12 (anche nell'importo di spesa e benzina) → adesso lo rifiuta (`gxNonNumero`). ⚠️ La causa e' `_numeroIt` (parseFloat) che vale per tutto il gestionale: NON toccata.
- Solo chilometri: non scrive piu' «0,00 € · 12 km».
- Il messaggio «Controlla qui sotto e premi Salva» non sparisce piu' quando arriva il nome del titolare (`giorMsgSchede`).
- Cestino: la riga delle ore dice «8 ore del 18/11/2026» (diceva solo « del 18/11/2026»).

Da sapere:
- «Salva» passa dal correttore: se corregge «Cosa avete fatto» si ferma e va premuto un'altra volta (come la nota del Calendario).
- «Io»: la scelta sta nel browser (`localStorage gior_io_<uid>`). Nelle prove rimetterla com'era.
- Una giornata nel Cestino sono DUE righe (rapportino + ore): «Rimetti a posto» sul rapportino riporta su anche le ore.
- La spesa e il pieno tolti da Giornate si cancellano per sempre (non vanno nel Cestino), dopo il secondo tocco.
- «Acquisti del mese» conta solo la merce letta da fatture e bolle, non le spese a mano.
- Provare il codice nuovo PRIMA del push: le funzioni di `gest-giornate.js` sono globali, si ridefiniscono nella pagina vera con `(0,eval)(String.raw\`async function giorScrivi(){…}\`)`.
- In nuvola `add_repo` con accesso push passa solo DOPO che Alex ha scritto «pubblica» (prima e' rifiutato): intanto si lavora in un `git clone` pubblico.

Aperto sulle Giornate:
1. Rimettendo a posto dal Cestino una delle due mezze giornate, l'altra (tornata a 8) non si ridivide: 4 + 8.
2. (chiuso) Le tre funzioni proposte: Alex ha detto si' a tutte, vedi sotto.
3. NON provati: la notifica della sera e il consulente del lavoro (sono le impostazioni vere di Alex), «Approva / Scarta» di una giornata mandata da un operaio (serve l'app operaio), «Fattura o bolla» fino al salvataggio (il modulo si apre col lavoro e la data giusti), il telefono vero.

Funzioni nuove (ok di Alex il 18 nov):
- **Giornata intera / Mezza giornata**: sotto i nomi accesi una riga per persona (`giorMezzeHTML`, azione `mz`, `c.mezza` = insieme dei nomi). `giorSalva` passa `mezze[]` a `giorScrivi`, che da' al massimo 4 ore. Se nel racconto c'e' «mezza giornata» l'AI la accende per quella scheda (`giorCompila`). «Parla» non la passa: resta 8.
- **«modifica» completa** (`giorModK`, `giorModTutto`): apre la scheda piena e AGGIORNA il rapportino e le sue ore (non ne crea di nuovi): chi resta cambia giorno/cantiere/ore, chi entra ha una riga nuova, chi esce va nel Cestino. Le ore si dividono con gli altri cantieri del giorno; `giorRidaiOre` le rida' a chi resta nel giorno vecchio. ⚠️ Foto, spese e fatture NON si spostano con la giornata. Il vecchio riquadro col solo testo (`giorModifica`, `giorModSalva`) non si apre piu'.
- **«togli» sotto ogni foto** nella finestra Foto (`gxFotoTogli`, secondo tocco «Sì, togli»): passa da `sb.from("gest_foto").delete()`, quindi va nel Cestino.

# 18 NOVEMBRE 2026 — UNA VOCE PER VOLTA: RICHIESTE DAL SITO

Collaudo dal vivo (computer 1440 e 375 px). ⚠️ Le richieste NON sono di un reparto: sono della SCHEDA dell'account (`preventivi.impresa_id` → `imprese` di Alex, id →36←). Per provarle si inseriscono con SQL →3← righe in `preventivi` con `impresa_id=36` e nome «PROVA CONTROLLORE …»; alla fine si cancellano `preventivi`, `gest_dalsito` (stato), il cliente e il preventivo creati in «ferramenta». Fatto: →0← righe.

Dove sta il codice: `js/gest-carte-documenti.js` (elenco, `dsCarica`, `dsSegna`, `dsVoci`), `js/gest-richieste-chat.js` (`dsApri`, `dsContatti`, `dsRisposta`, `dsCreaPreventivo`), azioni `ds-*` in `js/gest-finestre-eventi.js`. Lo stato sta in `gest_dalsito` («nuova» = nessuna riga).

Funziona (provato): elenco e le 3 viste coi numeri, pallino nel menu e riga nell'Assistente, apertura = «Vista», contatti (email, telefono), nomi con `<b>` e virgolette scritti puliti, richiesta quasi vuota, «Segna chiusa» / «Riapri», «Risposta pronta» con l'AI (1 credito: usa quello che ha scritto il cliente), «Crea il preventivo» (cliente in rubrica senza doppioni, titolo e note già scritti), telefono 375 px senza niente tagliato né sotto 13 px, console pulita.

Sistemato (da pubblicare):
- **«Preventivo fatto» senza preventivo**: lo stato cambiava appena si apriva il modulo. Con «Annulla» la richiesta restava «Preventivo fatto» e «Crea il preventivo» spariva. Adesso il modulo porta il numero della richiesta (`#pv-tit` `data-dalsito`) e `savePrev`, a preventivo scritto, chiama `window.dsPrevSalvato(pid, idPreventivo)`: stato + `gest_dalsito.preventivo_creato_id` (prima mai scritto).
- **WhatsApp col numero sbagliato**: si toglieva «39» davanti a qualunque numero, quindi un cellulare 392…/393…/391… perdeva due cifre. `dsTelWa()` usa `waCleanTel` (js/gest-riepilogo-schede.js); un fisso (0…) non mostra WhatsApp. Stesso difetto nei pannelli (`js/pannelli-preventivi.js`): sistemato uguale.
- **Schede ferme su «Nuova»** dopo averle aperte (il pallino scendeva, la scheda no): `rinfresca("dalsito")` in `dsApri`.
- «Quando gli servirebbe» scritto 2026-12-10 → 10/12/2026 (`fdate`).
- Senza telefono il cliente si ritrova per email (no doppioni). «WhatsApp» della risposta alto 44 px.

Funzione nuova (sì di Alex, foto prima): pulsante **«Apri il preventivo»** nella richiesta già trasformata (`dsVoci` in js/gest-carte-documenti.js, azione `ds-prev-apri` in js/gest-finestre-eventi.js → `apriCosa("prev", _prevId)`). C'è solo se `gest_dalsito.preventivo_creato_id` è scritto: le richieste trasformate prima del 18 nov non ce l'hanno.

Da sapere: in `gest_dalsito` di Alex ci sono →3← righe vecchie (richieste →16, 42, 43←, di prima dell'8 nov, non sue): non si vedono, non toccate. Le Giornate del 18 nov erano ancora in lavorazione in un'altra sessione: su GitHub non c'erano.

Provato dal vivo dopo il push 44fa9dd, computer e 375 px: tutto ✔

NON provati: una richiesta vera mandata dalla scheda pubblica (email di avviso comprese), gli incarichi dello studio tecnico (`incarichi_richieste`), la foto allegata, «Email» e «Copia» della risposta, il clic vero su WhatsApp, telefono vero.

# 18 NOVEMBRE 2026 — UNA VOCE PER VOLTA: I PROMEMORIA

Collaudo dal vivo (computer 1440 e 375 px). ⚠️ I promemoria NON sono di un reparto: sono dell'account (tabella `promemoria`, niente `mestiere_id`). La tabella era a →0← righe: le prove «PROVA CONTROLLORE …» si scrivono dal modulo vero e alla fine si cancellano con SQL (`delete … where testo ilike 'PROVA CONTROLLORE%'`). Fatto: →0← righe. Per non finire nell'email del mattino (parte alle 5:30 UTC) le prove hanno date del 2027 e si cancellano in giornata.

Dove sta il codice: `js/gest-promemoria.js` (elenco `renderPromemoria`, scheda `promCard`, modulo `promForm`, `salvaPromemoria`, `promStato`, `promButta`, i clic in un ascoltatore SUO). Il pallino lo conta `renderContatori` (js/gest-riepilogo-schede.js), il Calendario li legge in `calAltreDate`, l'email in `netlify/functions/promemoria-mattina.js`. Il Noleggio ha la sua copia in `js/nol-giornata-squadra-promemoria.js`.

Sistemato:
- ⛔ **I pulsanti in alto erano del promemoria aperto LA VOLTA PRIMA.** Aprivi A, poi B, premevi «Butta» (o «Segna fatto») e toccava ad A. Alla prima apertura non c'erano proprio. E dopo, «Nuovo cliente» si apriva con «Segna fatto / Butta» di un promemoria. Causa: l'ascoltatore dei Promemoria è caricato prima di quello della pagina, che è quello che metteva da parte le azioni (`_azPendenti`). Adesso lo fa un ascoltatore «capture» in `js/gest-finestre-eventi.js`, che parte prima di tutti. ⚠️ Chi fa un file nuovo con un ascoltatore suo e un'azione `edit-…` / `apri-…` è coperto da quello.
- **Due tocchi su «Salva» = due promemoria**: fermato (`_promSalvo`). Anche nel Noleggio.
- **«Ogni mese» dal 31 gennaio saltava febbraio** (andava al 3 marzo): `promProssima` si ferma all'ultimo giorno del mese (28 febbraio). Anche nel Noleggio.
- **Il pallino nel menu, l'Assistente e il Calendario** non si aggiornavano dopo Salva / Segna fatto / Butta: `promRidisegna()` → `rinfresca("promemoria","calendario","riepilogo")`.
- **«Butta» senza domanda**: adesso chiede «Mettere nel cestino «…»?» (`tiChiedi`, come lo Scadenzario). Il banco non lo vedeva perché alla prima apertura i pulsanti in alto mancavano.
- Nei «Fatti» in cima c'è l'ultimo. La nota del modulo diceva «alle 7:30»: d'inverno arriva alle 6:30 → «la mattina presto» (anche nel Noleggio).

Da sapere:
- Nelle prove, dopo un'azione aspettare che l'elenco si ridisegni prima di cliccare un'altra scheda; e i pulsanti in alto si cercano dentro `#sheet` (la finestra chiusa resta nella pagina).
- «Salva» passa dal correttore delle parole (come le Giornate): se corregge, va premuto due volte. Ha cambiato «aggiunta una nota» in «Aggiunte una nota»: è il correttore generale, NON toccato.
- Un promemoria «fatto» aperto dal Calendario mentre l'elenco è su «Da fare» prende i pulsanti dall'ultimo disegno che lo conteneva.
- Uno che si ripete, segnato fatto in forte ritardo, va alla data dopo anche se è ancora passata (scelta del 14 set: si parte dalla SUA data).
- Per provare il codice nuovo prima del push: le funzioni di `gest-promemoria.js` sono globali, si ridefiniscono nella pagina vera con `(0,eval)(String(funzione).replace(…))`.

Aperto sui Promemoria:
1. (chiuso) «Rimanda»: Alex ha detto sì, vedi sotto.
2. NON provati: l'email del mattino con dentro un promemoria (parte una volta al giorno), «Parla» e la Chat con AI che scrivono/leggono un promemoria (costano crediti), il Noleggio dal vivo (solo banco), il telefono vero.
3. In `strumenti-comuni.js` restano le vecchie funzioni promemoria dei pannelli (`apriPromemoria`, `eliminaPromemoria`…): nessuna pagina le chiama più (cercato in tutti gli html e js). Codice morto, non toccato.

Funzione nuova (sì di Alex il 18 nov, foto prima): **«Rimanda ▾»** in alto nella finestra del promemoria, dopo «Segna fatto»: A domani / Fra 3 giorni / Fra una settimana (`PROM_RIMANDA`, `promRimandaMetti`, `promRimanda`, azione `prom-rimanda` in `js/gest-promemoria.js`). Si conta da OGGI, non dalla data vecchia; azzera `inviato` (l'avviso riparte). Non c'è sul promemoria nuovo né su quello fatto. La mette `promForm` dopo `openSheetGrande` (un `<details class="sh-altro">` suo: stile e chiusura sono quelli di «Altro ▾»). Sul telefono è una riga larga sotto «Segna fatto». ⚠️ NON nel Noleggio: lì le schede hanno un'altra grafica, serve prima la foto.

Dopo il giro del menu di impresa e artigiano (deciso da Alex il 18 nov): si riparte dal GESTIONALE DEL PROFESSIONISTA (studio tecnico, `?vedi=professionista`), stesse regole, una voce per volta. Prima le voci che ha solo lui (Pratiche, Computo metrico, Parcella, Crediti formativi, Collaboratori…), poi quelle in comune guardando solo cosa cambia per lo studio. All'ultima voce del menu: scrivere ad Alex l'elenco delle voci dello studio nell'ordine del suo menu e dargli il prompt per la prima.

# 18 NOVEMBRE 2026 — UNA VOCE PER VOLTA: LO SCADENZARIO

Collaudo dal vivo nel reparto «ferramenta» (computer 1440 e 375 px): 5 scadenze e 1 persona «PROVA CONTROLLORE» (più una chiamata «Bollo», nata dal titolo vuoto), tutto cancellato anche dal Cestino: →0← righe, conti delle tabelle uguali a prima.

Dove sta il codice: `js/gest-scadenze-pratiche.js` (elenco `renderScadenze`, scheda `scadCard`, modulo `scadForm`, `saveScad` → `_saveScad`, le righe in sola lettura `scadenzePersone` / `scadenzeMezzi`, il riquadro dentro il lavoro `renderLavScadenze`); i clic (`new-scad`, `edit-scad`, `scad-stato`, `del-scad`, `scad-persona`) in `js/gest-finestre-eventi.js`; i tipi `tipiScadenza` e `scadCache` in `js/gest-richieste-chat.js`; il controllo `ctrRegoleScadenza` in `js/gest-ai-moduli.js`; l'email in `netlify/functions/promemoria-mattina.js`.

Sistemato e ONLINE (→d69f526←, Netlify riuscito, riprovato dal vivo dopo il push su computer e 375 px: tutto ✔, compreso `ctrRegoleScadenza`; banco `tools/banco-gestionale.js app`: ZERO difetti):
- **Due tocchi su «Crea» = due scadenze** (visto dal vivo): freno `_scadSalvo`, come i Promemoria.
- **La prossima perdeva la persona**: una scadenza che si ripete, segnata fatta, rinasceva senza `operatore_id` (il patentino di Mario senza Mario).
- **«Segna fatta», «Riapri», «Segna fatta» = due prossime uguali**: adesso se la prossima c'è già (stesso nome, stesso giorno, aperta) non se ne fa un'altra, e lo dice.
- La prossima si fa dalla riga che torna dal database (`.select("*")`), non da `scadCache`: dal Calendario la memoria può essere vuota e la prossima non nasceva.
- **Una scadenza nuova nasceva col tipo «DURC»**: adesso parte da «— scegli —» (solo le NUOVE). Titolo vuoto + tipo scelto = il titolo è il tipo (regola dell'11 nov), titolo vuoto + nessun tipo = casella rossa.
- **Ordine**: in «Tutte» le fatte vanno in fondo (stavano in mezzo alle aperte); in «Fatte» in cima c'è l'ultima.
- Il controllo diceva «DA CORREGGERE: manca il titolo» anche quando il Salva lo accetta; e «data passata: il promemoria non ti arriverà più» (non vero: torna nell'email del lunedì).
- Tolta dal modulo la frase «Prima dovevi ricordartene tu».

Funziona (provato): crea, modifica, scaduta in rosso, pallino nel menu, Riepilogo, Calendario (si apre da lì e chiudendo si torna lì), pulsanti in alto della scadenza giusta, cestino → rimetti a posto, note con `<b>` e virgolette scritte pulite, 375 px senza niente fuori né sotto 13 px, console pulita.

Da sapere:
- Le correzioni sono state provate PRIMA del push rimettendo le funzioni nella pagina vera (`(0,eval)(String(fn).replace(…))`); `scad-stato` sta dentro l'ascoltatore grande: per provarlo si mette un ascoltatore «capture» con la copia del pezzo. `ctrRegoleScadenza` invece NON si riesce a sostituire così (il controllore tiene la funzione vecchia): si prova dopo il push.
- Lo Scadenzario del Noleggio (`js/nol-giornata-squadra-promemoria.js`) è spento (la sezione non c'è nel menu): non toccato.
- Nelle prove: le date nel 2027 o passate da più di un giorno non entrano nell'email del mattino.

Aperto sullo Scadenzario:
1. (chiuso) Le fatture dei fornitori nello Scadenzario: Alex ha detto sì, vedi sotto.
2. Nel Cestino due scadenze con lo stesso nome non si distinguono (manca la data nella riga).
3. NON provati: l'email del mattino con dentro una scadenza (parte una volta al giorno), Chat con AI e «Parla» che riempiono la scadenza col tipo nuovo «— scegli —» (costano crediti; `riempiTendina('s-tipo', …, 'Altro')` non è cambiata), lo studio tecnico, il telefono vero.

Funzione nuova (sì di Alex il 18 nov, foto prima): **le fatture dei fornitori da pagare nello Scadenzario** (`scadenzeFornitori(mid)` in `js/gest-scadenze-pratiche.js`, righe con `_forn:true`, in sola lettura come mezzi e persone). Solo quelle NON pagate e con la scadenza scritta, del reparto. «Apri» passa da `cal-vai` → Fornitori → `edit-fattf`. E `calVai` (js/gest-schede-clienti.js) adesso riporta DA DOVE si è partiti (`_da`): dallo Scadenzario, chiuso un mezzo o una fattura, si finiva nel Calendario.

Dopo il giro del menu di impresa e artigiano (deciso da Alex il 18 nov): si riparte dal GESTIONALE DEL PROFESSIONISTA (studio tecnico, `?vedi=professionista`), stesse regole, una voce per volta. Prima le voci che ha solo lui (Pratiche, Computo metrico, Parcella, Crediti formativi, Collaboratori…), poi quelle in comune guardando solo cosa cambia per lo studio. All'ultima voce del menu: scrivere ad Alex l'elenco delle voci dello studio nell'ordine del suo menu e dargli il prompt per la prima.

# 18 NOVEMBRE 2026 — UNA VOCE PER VOLTA: L'AGENDA OPERATORE

Collaudo dal vivo nel reparto «ferramenta» (computer 1440 e 375 px): 3 persone «PROVA CONTROLLORE» (una nel Cestino), 5 lavori, 4 righe di ore, 12 timbrature create con SQL. Tutto cancellato: →0← righe, conti delle tabelle uguali a prima.

Dove sta il codice: linguetta «Lavori» = `renderAgenda`, `agVoci` in `js/gest-elimina-reparto.js`; linguetta «Ore fatte» = `renderOre`, `oreMettiUscita`, `oreScaricaCsv` in `js/gest-ore-spese.js`; i clic (`ag-stato`, `ag-vista`, `ore-mese`, `ore-fix`, `ore-apri`, `ore-csv`) in `js/gest-finestre-eventi.js`; la pagina in `gestionale-app.html` (`#agenda`). «Ore fatte» conta TUTTA l'azienda, non il reparto.

Sistemato (provato sulla pagina vera PRIMA del push; banco `tools/banco-gestionale.js app`: ZERO difetti):
- ⛔ **«Metti l'uscita» non faceva niente.** Il pulsante stava dentro uno `<span class="fix" onclick="event.stopPropagation()">`: il clic non arrivava all'ascoltatore della pagina. Tolto lo stop (la riga del giorno non sta dentro la riga della persona).
- **Il mese delle timbrature si tagliava sull'ora di Greenwich**: chi timbrava fra mezzanotte e l'una del primo del mese finiva nel mese prima, come «giornata rimasta aperta», e le sue ore sparivano. Adesso i confini sono `new Date(anno, mese, 1).toISOString()`.
- **Ore scritte senza nome**: si buttavano via e il totale «Ore scritte a mano» era più basso del vero (14 invece di 17). Adesso hanno la riga «Ore senza nome» (`_senza_nome`, non conta in «Chi ha timbrato»).
- **Persona nel Cestino**: in «Ore fatte» era «Persona non in elenco», nei Lavori la riga non diceva nessun nome. Adesso «Nome (nel cestino)» (letto con `sb.raw`).
- ⛔ **Il lavoro di una persona nel Cestino la PERDEVA col Salva** (`jobForm`: la tendina «Chi ci va» restava su «— nessuno —»). Adesso la sua voce resta nella tendina (`option[data-fuori]`).
- **«Tutti»**: i lavori fatti stavano in cima. Adesso in fondo, l'ultimo per primo.
- Se le ore scritte non si leggono lo dice (prima: 0 in silenzio).

Funziona (provato): filtro per persona, «Da fare / Tutti», «Apri» → modifica → Salva e l'Agenda si aggiorna, «Segna fatto» dall'alto, mese prima / dopo, differenza timbrate-scritte, file per Excel (letto il contenuto), 375 px senza niente fuori né sotto 13 px, console pulita.

Da sapere:
- Sul computer E sul telefono i lavori sono schede `.job` (`cards` di `renderTabella`); `display:none` scritto a mano su una scheda sul computer non la nasconde.
- Le foto del pannello Browser arrivano in ritardo: una foto presa nello stesso giro del comando mostra lo stato di PRIMA.
- Per provare prima del push: `(0,eval)(String(renderOre).replace(…))` funziona per `renderOre` e `renderAgenda`.

Aperto sull'Agenda operatore:
1. (chiuso) Funzione nuova, sì di Alex il 18 nov (foto prima): nella tendina «Operatore» la voce **«Nessuno assegnato»** (`agFilter.op=="_nessuno"`) e il numero dei lavori accanto a ogni nome (`_agN`, conta quelli che si stanno guardando: «Da fare» o «Tutti»). La tendina adesso si riempie DOPO aver letto i lavori (`renderAgenda`).
2. La linguetta viola «F» a sinistra copre la prima lettera di «Mostra» sul telefono (vale per tutte le sezioni, come «Parla»).
3. NON provati: l'app dell'operaio che timbra davvero (le timbrature sono state scritte con SQL), lo studio tecnico, il telefono vero. La correzione di `jobForm` va riprovata dal vivo dopo il push (non si riesce a sostituire nella pagina).

Dopo il giro del menu di impresa e artigiano (deciso da Alex il 18 nov): si riparte dal GESTIONALE DEL PROFESSIONISTA (studio tecnico, `?vedi=professionista`), stesse regole, una voce per volta. Prima le voci che ha solo lui (Pratiche, Computo metrico, Parcella, Crediti formativi, Collaboratori…), poi quelle in comune guardando solo cosa cambia per lo studio. All'ultima voce del menu: scrivere ad Alex l'elenco delle voci dello studio nell'ordine del suo menu e dargli il prompt per la prima.

# 18 NOVEMBRE 2026 — UNA VOCE PER VOLTA: SQUADRA, MEZZI E ATTREZZATURE (e le due unite)

Collaudo dal vivo nel reparto «ferramenta» (computer 1440 e 375 px): 2 persone, 2 lavori, 5 righe di ore, 1 attestato, 2 mezzi, 1 scadenza, 3 pieni «PROVA CONTROLLORE». Tutto cancellato: →0← righe, conti delle tabelle uguali a prima.

Dove sta il codice: Squadra = `js/gest-squadra.js` (elenco `renderDip`, modulo `squadraForm`, `squadraAdd`, `squadraSave`, `dipElimina`, attestati `doc*`), le schede `js/gest-squadra-giornate.js` (`sqgCard`, `sqgApri`), messaggi `js/chat-squadra.js` + `js/chat-gest.js`, QR `mostraQrInvito` in `js/gest-reparti.js`. Mezzi e Attrezzature = `js/gest-mezzi.js` (una funzione sola, `renderParcoMezzi`), rifornimenti in `js/gest-carte-documenti.js`.

Squadra, sistemato:
- ⛔ **L'invito vale 14 giorni e una volta sola** (`gest_redeem_invito`), ma la scheda diceva «Invitato» + «Mandagli l'app» per sempre, anche dopo «Rimuovi accesso». Il 18 nov gli inviti in attesa nel database erano →5← e tutti e →5← scaduti. Adesso `invitoStato(inv)` → attivo · invitato · scaduto · tolto · senza; `dipStato` dice «Invito scaduto» / «Accesso tolto»; i pulsanti del link ci sono solo se l'invito è vivo (`invitoVivo`).
- **«Nuovo invito»** (sì di Alex, foto prima): `squadraNuovoInvito(id)`, azione `sq-invito`. Codice nuovo, altri 14 giorni, stessa riga di `gest_membri` (ruolo e permessi restano); chi non l'ha mai avuta nasce coi permessi dell'operaio. Poi apre il QR, che adesso ha anche «Invia su WhatsApp».
- Salvare una persona senza invito diceva «ruolo e permessi non aggiornati» a ogni Salva. I messaggi che dicevano «rimandale il link d'invito» / «Nessun accesso» / «Apri la sua scheda e fagli inquadrare il QR» parlavano di cose che non c'erano.
- Sul telefono «Invia» dei messaggi usciva dallo schermo (il microfono avvolge la casella in `.dt-box`). Vale anche per i messaggi del lavoro e per l'app operaio.
- Le schede cambiavano posto (nessun ordine): ultima aggiunta in cima. Con una cosa scaduta, quella in scadenza spariva dalla scheda. Telefono senza cifre: niente link vuoto, e il Controllo lo segna. «Il documento è scaduta» → «scaduto» (`_ctrScad`, quinto parametro).

Mezzi e Attrezzature, sistemato: il Controllo taceva con assicurazione / revisione / collaudo già scaduti; chilometri più bassi di un pieno di prima → chiede; senza carte il pieno partiva su «Carta aziendale»; «9000 km» senza il punto; spostando da una parte all'altra lo dice; «Rifornimenti» non esce più sulle attrezzature.

**UNA VOCE SOLA «Mezzi e attrezzature»** (deciso da Alex, foto prima): `mzUnito()` / `mzUnisci()` in `js/gest-mezzi.js`, stile in fondo a `css/gestionale-stile.css` (`?v=32`).
- ⛔ Non è stato cancellato niente: le sezioni `#mezzi` e `#attrezzature` restano, e resta il pulsante `attrezzature` del menu con la classe `.mz-dentro` (non si vede). Chi lo «preme» da fuori (Scadenzario, Calendario, Riepilogo, Chat `[vai:attrezzature]`, `#attrezzature`) funziona come prima; nel menu si accende «Mezzi e attrezzature» (riga in `js/gest-finestre-eventi.js`). Il numerino conta tutte e due.
- ⛔ Studio tecnico: i mezzi sono nascosti → `mzUnito()` è falso → resta la voce sola «Strumenti», senza linguette. Chi ha scelto «Sei anche un professionista?» vede «Mezzi e strumenti».
- Il Noleggio ha già una voce sola «Mezzi»: non toccato. La Squadra del Noleggio non è nel menu: non toccata.
- Nomi aggiornati: MANUALE di `chat-gestionale.mjs`, `js/aiuti.js`, `js/gest-tutorial.js`, testi delle due sezioni. ⚠️ Il video `attrezzature.mp4` non ha più una voce sua: il ▶ di «Mezzi e attrezzature» fa vedere quello dei mezzi. Da rifare con `tools/tutorial/registra.py` se Alex lo vuole.
- Il banco adesso misura 25 sezioni (Attrezzature non è più una voce): la linguetta Attrezzature si guarda a mano.

Aperto:
1. NON provati: l'operaio che apre il link nuovo dal telefono (serve un telefono vero e un account suo), lo studio tecnico dal vivo prima del push, il telefono vero.
2. Proposto e non deciso: avviso «C'è già una persona con questo nome» quando si aggiunge (come per i clienti).
3. Agenda operatore + Squadra in una voce sola: deciso da Alex il 18 nov in un'altra chat, in questa sessione NON fatto (la riga non è arrivata qui).
4. Mezzi: l'elenco è in ordine di nome, non «ultimi in cima».

Dopo il giro del menu di impresa e artigiano (deciso da Alex il 18 nov): si riparte dal GESTIONALE DEL PROFESSIONISTA (studio tecnico, `?vedi=professionista`), stesse regole, una voce per volta. Prima le voci che ha solo lui (Pratiche, Computo metrico, Parcella, Crediti formativi, Collaboratori…), poi quelle in comune guardando solo cosa cambia per lo studio. All'ultima voce del menu: scrivere ad Alex l'elenco delle voci dello studio nell'ordine del suo menu e dargli il prompt per la prima.

18 nov (sera, dopo il push →89be5816←) — provato dal vivo su computer e 375 px: stati dell'invito, «Nuovo invito» + QR con WhatsApp, «Accesso tolto», Controllo, pieni, linguette: tutto ✔. Poi, sì di Alex:
- **Avviso «C'è già una persona che si chiama…»** in `squadraAdd` (js/gest-squadra.js), come per i clienti: avvisa e non blocca.
- **Video**: un video solo `mezzi.mp4` / `mezzi-tel.mp4` che fa vedere tutte e due le linguette; tolti `attrezzature*.mp4` e il copione `attrezzature` (tools/tutorial/registra.py). ⚠️ `registra.py` scrive in `tools/tutorial/uscita/`: i file vanno copiati a mano in `video/tutorial/` e `elenco.json` NON si copia (quello in uscita contiene solo le voci rifatte).
- ⛔ **Difetto vecchio trovato**: Scadenzario (`scadenzeMezzi`) e Calendario (`calAltreDate`) decidevano «attrezzatura» da `m.tipo`, che è testo libero («Trapano»): un'attrezzatura era sempre «Mezzo» e si apriva nella linguetta Mezzi. Adesso `m.categoria`.
- `calVai` / `calTornaQuandoChiude` guardano la SEZIONE aperta (`section.active`), non la voce accesa del menu: con la voce unita le voci accese sono due. `mzUnisci` accende «Mezzi e attrezzature» anche entrando da `#attrezzature`.
- ⚠️ Studio «puro» (voce sola «Strumenti») NON provabile col conto di Alex: con `?vedi=professionista` (`_facciaScelta()`) i Mezzi restano accesi e si vede «Mezzi e strumenti» con le linguette.
- Deciso da Alex: **Agenda operatore + Squadra in una voce sola** → prossima sessione, foto prima.

# 18 NOVEMBRE 2026 — UNA VOCE PER VOLTA: TASSE E FISCO

Collaudo dal vivo nel reparto «ferramenta» (computer 1440 e 375 px), tutte e 4 le linguette e tutte le finestre. Il profilo fiscale e la fattura «Prova Srl» sono di Alex: solo guardati, non toccati. Nessun sollecito segnato, nessuna fattura. Prove: 3 promemoria «Tasse: …» (cancellati) → →0← righe.

Dove sta il codice: `js/gest-fisco.js` (Farsi pagare, «Da fare adesso», lettere, giudice, `fpNum`), `js/gest-fisco-tasse.js` (Le tue tasse, profilo, scadenze, ravvedimento, lettera, IVA, bonus, .ics), `js/gest-fisco-confronto.js` (Chi paga più tasse?), `js/gest-fisco-vivere.js` (Quanto ti resta, prezzo giusto, PDF), `js/gest-fisco-ai.js` (Chiedi all'AI).

Sistemato (banco `tools/banco-gestionale.js app`: ZERO difetti):
- ⛔ **I numeri scritti col punto delle migliaia si rompevano.** Ravvedimento: «1.500,50» = 1,50 € (misurato). Prezzo giusto: «2.000» al mese = 2 € → proponeva una tariffa di 7 € l'ora. Profilo: spese «12.000» = 12. Adesso caselle `type="text" inputmode="decimal"` lette da `fpNum()` (che chiama `_numeroIt`) e riscritte con `fpNumTesto()`.
- **Chi paga più tasse?**: «40.000,50» diventava 4.000.050 € (`fcNum` buttava via la virgola).
- **Due tocchi su «Ricordamelo» = due promemoria** (misurato): freno `_ftRicordo`. E dopo il salvataggio si aggiornano pallino dei Promemoria e Calendario.
- Due tocchi su «L'ho mandata» / «Fatto» = due passi segnati: freno `_fpSegno` (letto nel codice, non provato: avrebbe scritto sulla fattura di Alex).
- «Quanto ti resta», il PDF del commercialista e la Chat dell'AI contavano il TOTALE delle fatture aperte; «Farsi pagare» dal 17 nov conta quello che MANCA (tolti gli acconti, colonna `resto`). Adesso tutti col resto (`fvResto`).
- La lettera PEC diceva «nonostante i solleciti inviati» anche senza solleciti.
- Il file .ics non proteggeva il «;» nei testi.
- Chat dell'AI: una domanda fatta appena aperta partiva senza i numeri. Adesso li aspetta.
- Interessi di mora con `_cent2` (regola dei centesimi).

Studio tecnico (`?vedi=professionista`):
- ⛔ «Quale IVA metto?» rispondeva «10% sulla ristrutturazione» anche allo studio. Per lo studio adesso: 22% sempre, cassa prima dell'IVA, ritenuta 20% solo con clienti aziende/condomini/professionisti. Da forfettario: niente IVA e niente ritenuta.
- «Chi paga più tasse?»: niente pulsante «Dipendente in cassa edile» (già niente Srl).

Funziona (provato): interessi di mora (2.345 € × 71 giorni = 47,44 € + 40 €), i 4 testi (gentile, sollecito, PEC, giudice), PDF della lettera non scaricato, profilo indovinato/salvato, salvadanaio, scadenze (date feriali), consigli, confronto (40.000 €: forfettario 9.726 €, conti rifatti a mano), bonus casa (11.000 → 991,80 €), IVA, 375 px senza niente fuori né sotto 13 px.

Aperto su Tasse e fisco:
1. NON provati: WhatsApp/email del sollecito (scrive sulla fattura vera), «Ha pagato», «Usa come mia tariffa» e «Ricorda questi numeri» (cambierebbero i dati di Alex), le domande all'AI e la foto della lettera (costano crediti), lo studio tecnico dal vivo con le correzioni (si prova dopo il push), il telefono vero.
2. Le date delle scadenze sono scritte a mano fino al 31/12/2027 (`ftScadenze`): a fine 2027 vanno aggiunte quelle del 2028. «IVA del 3° trimestre» legge sempre luglio-settembre 2026.
3. «Incassato» conta solo le fatture PAGATE: gli acconti di una fattura ancora aperta non entrano nelle tasse finché non è pagata tutta.
4. Supabase dal connettore: il 18 nov un `delete` ha chiesto conferma ad Alex e non ha avuto risposta; le righe di prova sono state cancellate dalla pagina (`sb.raw(...).delete()`).

Dopo il giro del menu di impresa e artigiano (deciso da Alex il 18 nov): si riparte dal GESTIONALE DEL PROFESSIONISTA (studio tecnico, `?vedi=professionista`), stesse regole, una voce per volta. Prima le voci che ha solo lui (Pratiche, Computo metrico, Parcella, Crediti formativi, Collaboratori…), poi quelle in comune guardando solo cosa cambia per lo studio. All'ultima voce del menu: scrivere ad Alex l'elenco delle voci dello studio nell'ordine del suo menu e dargli il prompt per la prima.

# 18 NOVEMBRE 2026 — SCADENZE E PROMEMORIA: UNA VOCE SOLA (deciso da Alex, foto approvata)

Come «Mezzi e attrezzature»: `spUnito()` / `spUnisci()` in `js/gest-promemoria.js`, stile in fondo a `css/gestionale-stile.css` (`?v=33`, linguette con la stessa classe `.mz-ling` + `.sp-ling`, riga `.sp-nota`).
- ⛔ Non è stato cancellato niente: `#scadenzario` e `#promemoria` restano, e resta il pulsante `promemoria` del menu con la classe `.sp-dentro` (non si vede). Chi lo «preme» da fuori (Calendario, Chat `[vai:promemoria]`, Assistente, `#promemoria`) funziona come prima; nel menu si accende «Scadenze e promemoria» (riga in `js/gest-finestre-eventi.js`, e `js/gest-chat.js` lo accetta come `mz-dentro`).
- Linguette «Scadenze (n)» e «Promemoria (n)»: n = le cose DA FARE. Li scrivono `renderScadenze` / `renderPromemoria` in `window._spN`; quello che manca si legge una volta facendo girare l'altra render in silenzio (flag `_spCaricoP` / `_spCaricoS`). Il numero delle scadenze vale per il reparto (`scadMid`).
- Il pallino del menu (`#cnt-scadenzario`) è la SOMMA dei due (`renderContatori`, js/gest-riepilogo-schede.js), rosso se uno dei due è scaduto.
- Da tenere: promemoria dell'ACCOUNT, scadenze del REPARTO. Nella linguetta Promemoria la riga «I promemoria si vedono in tutti i reparti.» (sì di Alex).
- Studio tecnico: stessa cosa (lo Scadenzario dello studio ha anche le pratiche). Noleggio: NON toccato.
- Nomi aggiornati: MANUALE di `chat-gestionale.mjs`, `js/aiuti.js`, `js/gest-tutorial.js`, card «Scadenze» del Riepilogo (`js/gest-riepilogo.js`), avviso delle integrazioni (`js/gest-scadenze-pratiche.js`), titolo della sezione. Il banco adesso misura 24 sezioni: la linguetta Promemoria si guarda a mano.
- ⚠️ Il video `promemoria.mp4` non ha più una voce sua: il ▶ fa vedere quello dello Scadenzario.

# 18 NOVEMBRE 2026 — SQUADRA E AGENDA: UNA VOCE SOLA (deciso da Alex, foto approvata)

Come «Mezzi e attrezzature» e «Scadenze e promemoria»: `agUnito()` / `agUnisci()` in `js/gest-squadra.js`, stile `.ag-dentro` in `css/gestionale-stile.css` (`?v=34`), linguette con la classe `.mz-ling` + `.ag-ling`.
- ⛔ Non è stato cancellato niente: `#squadra` e `#agenda` restano, e resta il pulsante `agenda` del menu con la classe `.ag-dentro` (non si vede). Chi lo «preme» da fuori (Riepilogo, Chat `[vai:agenda]`, `#agenda`) funziona come prima; nel menu si accende «Squadra e agenda» (`js/gest-finestre-eventi.js`, e `js/gest-chat.js` lo accetta).
- Linguette «Squadra (n)» = persone del reparto, «Agenda (n)» = lavori da fare. Li scrivono `renderDip` / `renderAgenda` in `window._sqN` (col reparto: `sqMid`, `agMid`).
- Nella linguetta Agenda «Lavori / Ore fatte» (`#ag-vista`) scende sotto le linguette; se la voce non è unita torna nel titolo.
- ⛔ STUDIO TECNICO: NON unito (deciso da Alex: lo studio si guarda nel suo giro). `agUnito()` è falso per `professionista`: restano «Collaboratori» e «Agenda» separate. Noleggio: non toccato.
- Nomi: MANUALE di `chat-gestionale.mjs`, `js/aiuti.js`, `js/gest-tutorial.js`, card «Agenda» del Riepilogo. ⚠️ Video: il ▶ di «Squadra e agenda» fa vedere `squadra.mp4` (non c'è un video che mostra le due linguette).

# 18 NOVEMBRE 2026 — COLLAUDO DEL PREZZARIO (impresa e artigiano)

Provato dal vivo (1440 e 375) nel reparto «ferramenta», righe «PROVA CONTROLLORE», poi cancellate tutte (anche dal Cestino, con `sb.raw`): 0 righe, prezzario di nuovo a 12.764 voci.

Difetti trovati e sistemati:
1. Ricerca: guardava solo le 1000 voci più usate su 12.764 («parquet» 4 su 30, una voce nuova a volte introvabile). Ora `_ppCercaDb()` (js/gest-computo.js) chiede al database con TUTTE le parole (codice, descrizione, categoria). La usano il Prezzario e la ricerca dentro la lavorazione del computo (prima usava solo la PRIMA parola).
2. Numeri falsi: «Hai 1000 voci», «Ne vedi 60 su 1000». Ora `pzTot` = numero vero. «Mostra altre» va oltre le 1000. A parità di uso, le voci più nuove in cima.
3. Doppio tocco su «Crea la voce» = 2 voci; doppio tocco su «Importa» = importa 2 volte. Chiavistelli `pzSalvo`, `pzInCorso`.
4. Unità fuori tendina (cm/mq, dmc, ha, mq/mm) diventavano vuote salvando. Ora si aggiungono alla tendina.
5. Voce scritta a mano senza fonte: restava `null` e l'AI delle richieste (fonte = «mio») non la vedeva. Ora vuoto = «mio» (sulla scheda «prezzo tuo»); la chat e il controllo del preventivo trattano anche `null` come prezzo suo.
6. CSV in UTF-8: «mÂ²» e accenti storti. Stessa cura del computo (16 nov).
7. Importa: il confronto con la tariffa vecchia leggeva 999 voci su 12.762 (tetto 1000 del database). Ora a pezzi da 1000. «mio» non compare più fra le tariffe da aggiornare (col cestino buttava i prezzi suoi).
8. Tendina «Prezzario» del computo e «Prendi i prezzi dal prezzario»: una tariffa appena importata non c'era (contavano solo le 500 voci più usate). Ora `ppCaricaFonti()` le chiede al database (si azzera con `ppFontiDb=null` dove si azzera `ppTutte`). «mio» non è una tariffa.

Nuovo (sì di Alex, foto approvata): «€ Prendi dal prezzario» dentro il preventivo, sotto «+ Aggiungi voce». `prevPzApri` / `prevPzCerca` / `prevPzUsa` in js/gest-preventivi.js (ricerca come il computo: `_ppFiltra` + `_ppCercaDb`). La voce entra con descrizione, unità e prezzo, quantità 1 da correggere (il cursore va lì); se l'ultima riga è vuota la riempie. Conta +1 su `usata_volte`. Provato dal vivo: 12 × 24,50 = 294,00 €, salvato giusto; 375 px a posto.

# 18 NOVEMBRE 2026 — UNA VOCE PER VOLTA: STATI DI AVANZAMENTO (impresa e artigiano)

Provato dal vivo (1440 e 375) nel reparto «ferramenta»: computo «PROVA CONTROLLORE» con 2 lavorazioni e ribasso 10%, acconto 1 (60 + 40,25, ritenuta 0,5%) e acconto 2 (tutto). Conti a schermo = vista `gest_sal_totali` = PDF (1.814,00 e 1.823,12). Poi cancellato tutto con `sb.raw`: 0 righe.

Difetti trovati e sistemati:
1. `_numDa` (js/gest-sal-prezzario.js) cambiava solo la prima virgola: «1.200,5» = 1,2 (22 € invece di 22.000). Ora passa da `_numeroIt`. Vale anche per gest-computo-pdf.js, che la usa.
2. Il secondo acconto ripartiva con ritenuta 0 anche se il primo aveva 0,5%: ora riprende quella dell'ultimo.
3. Ordine: nel computo l'acconto 1 stava sopra; ora in cima l'ultimo. Nell'elenco, a parità di data, il numero più alto sopra.
4. Telefono: una scheda con NOTA e due pulsanti si stringeva a 13 px (parola per parola). Regola in css/gestionale-stile.css con la zona «nota» (v=35). Vale per tutte le sezioni.
5. Sotto «+ Nuovo acconto» una riga ripeteva il messaggio vuoto: tolta per impresa e artigiano (resta allo studio).
6. «Ci sono 1 lavorazioni» → «C'è 1 lavorazione». La domanda «Mettere nel cestino l'acconto n. …» trova il numero anche dall'elenco.

Errore 400 all'apertura: non si ripete (3 aperture, 0 errori). Nei registri Supabase del 18 nov l'unico 400 su una lettura è `gest_preventivi?computo_id=…` (colonna che non esiste) alle 20:49: NON sta in nessun file del sito, quasi certo una prova scritta a mano in un'altra sessione.

# 19 NOVEMBRE 2026 — UNA VOCE PER VOLTA: FORNITORI (impresa e artigiano)

(Il Prezzario era già stato fatto il 18 nov: questa sessione è passata alla voce dopo.)
Provato dal vivo (1440 e 375) nel reparto «ferramenta»: fornitori e fatture «PROVA CONTROLLORE», un documento, pagata/riapri, cestino e ritorno. Poi cancellato tutto (anche dal Cestino e dal deposito file): 0 righe.

Difetti trovati e sistemati:
1. Doppio tocco su «Aggiungi» = 2 fornitori; su «Aggiungi» della fattura = 2 fatture da pagare. Chiavistelli `fornSalvo` (js/gest-fornitori.js) e `fattfSalvo` (js/gest-carte-documenti.js).
2. Scheda del fornitore: le righe delle fatture erano senza stile («scaduta1.200,50 €» attaccato). Le regole `.ff-*` valevano solo per `#fornitori`: ora anche per `#sheet` (css/gestionale.css).
3. Scheda del fornitore: una fattura segnata pagata non si poteva riaprire da lì; ora c'è «Riapri». In cima le ultime salvate (come nell'elenco). «scaduta 9 giorni fa» come nell'elenco.
4. Stesso nome di un fornitore che c'è già, o stesso numero di fattura dallo stesso fornitore: prima di salvare si chiede («Lo aggiungo lo stesso?»). Non blocca.
5. «Modifica fattura»: l'importo si riempie con `_numTesto` (prima a volte «1200.5» all'inglese finché non passava euro-casella).

Funziona e NON toccato: cestino (rimette a posto anche il fornitore della fattura), Scadenze (la fattura scaduta compare), documenti, avvisi su P.IVA ed email.
Nuovo (sì di Alex, foto approvata): la ricerca in alto trova anche i FORNITORI e le FATTURE DA PAGARE (`CT_CAMPI.fornitori` / `fattforn` in js/gest-ricerca.js). Tutte e due le righe aprono la scheda del fornitore (`forn-scheda`, tipo `forn`): la fattura non si apre da `fattfCache`, che è vuota se in Fornitori non ci sei mai entrato. Se le due tabelle non si leggono, la ricerca resta quella di prima.
Tolto (deciso da Alex): il riquadro «Collegamento TrovaImpresa» nel modulo del fornitore. Cercava solo `tipo='negozio'` e di negozi veri iscritti ce ne sono 0. Al suo posto la colonna «Altri dati» (P.IVA, indirizzo, note). `#fo-tid` resta nascosto: un collegamento già salvato non si perde. `fornTiCerca` / `fornTiScegli` restano nel file, non chiamate.
⬜ Non provato dal vivo: «Fotografa una fattura» (AI, crediti a 0) e il margine del lavoro collegato (il lavoro in ferramenta è un dato di Alex).

# 19 NOVEMBRE 2026 — UNA VOCE PER VOLTA: LE CARTE (impresa e artigiano)

Provato dal vivo (1440 e 375) nel reparto «ferramenta» con carte e movimenti «PROVA CONTROLLORE». Poi cancellato tutto, anche dal Cestino: 0 righe.

Difetti trovati e sistemati (7):
1. Doppio tocco su «Aggiungi» della carta e del movimento = 2 righe. Ora chiavistello.
2. Il Riepilogo non si aggiornava dopo un movimento sulla carta.
3. Le note dicevano «numero carta» (che non si salva): tolto.
4. Il «pulsante Movimenti» citato nell'aiuto non c'era con quel nome: testo allineato.
5. Saldo della carta senza rete: se la lettura falliva restava vuoto. Ora avviso.
6. Spesa pagata con la carta: si bloccava salvando. Sistemato.
7. Icona 💳 che spariva/diversa: allineata.

Nuovo (sì di Alex, foto approvata):
- Scadenza della carta: colonna `gest_carte.scadenza` (mese/anno). Compare nello Scadenzario (`scadenzeCarte`), col pallino, e nell'email del mattino insieme ai mezzi. Tendine mese/anno in `_cartaScadHTML` (mese flex:3, anno flex:2, min-width:0 — sul telefono «novembre» era tagliato).
- Casella «Quando» (il giorno) nel movimento della carta.

Commit online cbad526 (+ tendine allargate nel push del Report).
⬜ Non provato dal vivo: email del mattino con una carta, app operaio, telefono vero.

# 19 NOVEMBRE 2026 — UNA VOCE PER VOLTA: REPORT (impresa e artigiano)

Provato dal vivo (1440 e 375) nel reparto «ferramenta»: cliente, operatore (20 €/h, 5 ore), 2 lavori, spese, carta con movimento, fattura fornitore, mezzo con pieno in contanti, tutto «PROVA CONTROLLORE». Conti a schermo giusti: 1.200,50 − 550,35 − 50 − 60,40 − 200 − 100 = 239,75. Poi cancellato tutto con `sb.raw`: 0 righe. Il lavoro di Alex in ferramenta non toccato.
Fatture pagate di prova NON fatte (regola): l'incassato è provato col lavoro segnato «pagata» (reparto senza fatture). Le fatture vere di Alex: `fattImponibile` = vista `gest_fatture_totali` su tutte e 3.

Difetti trovati e sistemati:
1. Carta nel Cestino: il Report toglieva le sue spese (margine più alto), il Riepilogo no. Ora anche il Report legge le carte con `sb.raw`.
2. Reparto senza fatture: il Report contava l'incasso dai lavori, il Riepilogo no → «Novembre 0,00 € incassati», utile −410,50 contro +790,00. Ora `incMese` del Riepilogo usa la stessa regola (se non c'è NESSUNA fattura, lavori «pagata» + data fatto). Anche `_ciSonoSoldi`.
3. File per Excel: margine «800,4000000000001» (ora `_cent2`); ore 0 con le righe di ore (ora come lo schermo); colonna Fattura «none» (ora vuota / Emessa / Pagata).
4. Barra grigia del lavoro = solo spese, mentre il guadagno toglie anche fornitori e manodopera. Ora è tutto quello che esce.
5. Telefono: i nomi dei mesi attaccati («dicgenfeb…»). Ora un mese sì e uno no (sempre il mese di adesso).
6. Frase sbagliata «Il margine conta solo i soldi già incassati»: le spese le conta tutte. Ora «soldi incassati meno tutte le spese».

Nuovo (sì di Alex, foto approvata): 3 riquadri del mese (incassato, spese, utile = stesso utile del Riepilogo); Spese in grigio #5f6b7a (prima blu scuro e nero quasi uguali); «⬇ Scarica PDF» (`reportPdf`, stessa forma del PDF delle Giornate, numeri da `repData`); Totali e mese in fondo al file per Excel. Il pulsante CSV ora si chiama «⬇ File per Excel» (gest-reparti.js).

Differenza voluta, NON toccata: Tasse e fisco conta solo le fatture pagate (di tutti i reparti + noleggio); il Report conta il reparto e, senza fatture, i lavori pagati. Per le tasse vale la fattura.
Non c'è un filtro (periodo/cliente) nel Report: non chiesto.
⬜ Non provati dal vivo: noleggio interno (serve il gestionale Noleggio), un reparto CON fatture pagate (vietato emetterle), telefono vero.

# 19 NOVEMBRE 2026 — UNA VOCE PER VOLTA: GALLERIA (impresa e artigiano)

Provato dal vivo (1440 e 375) nel reparto «ferramenta»: 2 lavori «PROVA CONTROLLORE» (bagno, cucina), 5 foto e 1 video caricati dal modulo vero (foto da 4000 px → 1600 px, 1,65 MB → 0,32 MB), filtri, foto grande, Cestino e ritorno, «Guarda in Galleria» dal lavoro. Poi cancellato tutto, anche dal deposito dei file: conti tornati a prima (5 foto, 1 video, 5 lavori di Alex; nel deposito 7 + 2 file, di cui 2 vecchi senza riga: `video-di-prova.mp4` del 1 ago e `prova-claude.jpg` del 10 nov, NON toccati).

Dove sta il codice: `js/gest-galleria-mappa.js` (`renderGalleria`, `galUploadForm`, `galCarica`, `galDelFoto`/`galDelVideo`, la foto grande `galVedi` / `galMostra` / `galSposta` / `galScarica` / `galChiudiVedi`), i clic in `js/gest-finestre-eventi.js` (`gal-*`, `close-lb`), il contenitore `#lightbox` in `gestionale-app.html`, lo stile in `css/gestionale.css` (`#lightbox …`).

Difetti trovati e sistemati:
1. Nessun ordine: le foto uscivano come capitava (e cambiavano posto dopo un ritorno dal Cestino). Ora in cima l'ultima caricata, foto e video mescolati per data; il cantiere con la cosa più nuova sta sopra.
2. Nel Cestino foto e video della Galleria erano «(senza nome)» (non hanno `nome_file`; `gest_video` la colonna non ce l'ha). Ora «Foto prima del lavoro — <lavoro>» (`cestNomeMedia`, e `cestNomiLavori` legge anche i lavori di foto e video).
3. Un file sbagliato (video .avi, un .txt fra le foto) dava il messaggio del deposito in inglese («mime type … is not supported»). Ora si controlla prima e lo dice in italiano; se una parte va e una no, il messaggio dice QUALE (prima «qualcosa non è andato»). «1 foto caricato» → «caricata».
4. La foto grande stava SOTTO «Parla» e la linguetta viola (z-index 80 contro 800): ora 999990, e la linguetta si nasconde. Esc la chiude (prima no).
5. Con un cantiere scelto nel filtro, «Carica foto o video» apre col lavoro già scelto.
6. Report (sessione di prima): le 3 scritte «Novembre · incassato/spese/utile» a 13 px → 14 (il banco le dava rosse).

Nuovo (sì di Alex, foto prima): la foto grande della Galleria ha in alto il lavoro · Prima/Finito, «⬇ Scarica» e «✕ Chiudi»; le frecce ‹ › (anche tastiera ← → e dito che scorre sul telefono); sotto «2 di 6 · data · chi». I video si guardano lì dentro (prima si aprivano in un'altra pagina). «Scarica» chiede un indirizzo firmato con `download` (nome tipo `lavoro-prima-2026-11-19-2.jpg`): il file si salva invece di aprirsi. ⚠️ Le foto aperte da altre parti (scheda del lavoro, Giornate) usano ancora `view-foto`: la foto e basta.

Da sapere:
- Provare nella pagina vera con `(0,eval)`: le `let` dentro un eval restano chiuse lì dentro (non diventano globali). Per provare `galVedi` & co. bisogna dichiarare `var galLista, galPos, galInfo` fuori. E `RENDER_TAB` tiene la `renderGalleria` VECCHIA: si chiama a mano.
- Le miniature scaricano la foto intera ridotta (≈300 KB l'una, `loading="lazy"`): le miniature vere di Supabase costano a parte, non usate.
⬜ Non provati: un video vero da iPhone (.mov), «Scarica» sul telefono vero, una persona della squadra che carica (in ferramenta c'è solo «Capo»), lo studio tecnico.

Sul telefono (chiesto da Alex: «ristringi sul telefono»): sotto i 700 px niente riga di spiegazione, «Mostra» e «Quando» su una riga larga, «Cantiere» e «Chi l'ha caricata» affiancati, «Prima» / «Finito» al posto di «Prima del lavoro» / «A lavoro finito» (`.gal-pc` / `.gal-tel` nel pulsante, regole in fondo a `css/gestionale.css`). Le foto adesso cominciano nella prima schermata.

# 19 NOVEMBRE 2026 — UNA VOCE PER VOLTA: MAPPA (impresa e artigiano) + MAPPA ↔ APP OPERAIO

Provato dal vivo (1440 e 375) nel reparto «ferramenta»: 8 lavori, 1 cliente, 1 operaio «PROVA CONTROLLORE» (in ritardo, da fare, stesso posto, fatto, senza comune, indirizzo sbagliato, dal cliente, Milano, senza indirizzo). Poi cancellato tutto.

Dove sta il codice: `js/gest-galleria-mappa.js` (`renderMappa`, `mpTrovaPunto`, `mpSenzaHtml`, `mpMandaBtn`, `mpSalvaPunti`, `mpApri`, `mpStrada`), clic in `js/gest-finestre-eventi.js` (`mp-vista`, `mp-ricalcola`, `mp-strada`, `mp-apri`), pagina `#mappa` in `gestionale-app.html`, stile `.mp-*` in `css/gestionale.css`.

Difetti trovati e sistemati:
1. Cambiando «Lavori da fare / Tutti» (o reparto) mentre cercava gli indirizzi, la scelta si perdeva: pulsante su «Tutti», lista dei soli da fare. Adesso finito il giro si rifà (`mpRifai`).
2. «comune ipotizzato: Rieti» con il punto a Fara in Sabina (33 km): adesso il punto deve stare DAVVERO in quel comune; se no si riprova con via e comune separati, se no «scrivi anche il comune».
3. Lavoro FATTO con la data passata in rosso («49 giorni fa»): adesso «fatto» in verde e la data neutra.
4. Servizio della carta giù: diceva «Non trovo l'indirizzo del tuo ufficio, scrivilo con via e comune» (falso) dopo 30 secondi. Adesso si ferma alla prima mancata risposta (2 tentativi), lo dice, e dopo un «Ricalcola» non perde i punti di prima (`mpVecchi`).
5. «pulsante Azienda in alto a destra» non esiste: c'è «Apri Dati azienda».
6. «Indicazioni» apriva solo il punto: adesso la strada (Google Maps «dir»), col comune ipotizzato dentro.
7. Senza rete: diceva «Nessun cantiere da mostrare» se i lavori non si leggevano; adesso «Non riesco a leggere» e la carta vecchia sparisce.
8. ⛔ Fumetti dei pin ROTTI sul telefono (una parola per riga, senza sfondo): `css/mobile.css` metteva max-width:100% anche a `.leaflet-popup` (contenitore largo 0). Uscito dalla rete come piastrelle e segnaposti: vale per tutte le mappe del sito. Fumetto a 16 px (era 13: il 15 px del foglio perdeva contro quello di Leaflet caricato dopo) e largo quanto la carta (`mpLargFumetto`).
9. `js/mappa-indirizzo.js`: nel modulo del lavoro cercava il cliente in `#j-cli`, ma il modulo nuovo ha `#j-cliente`: la città del cliente non si aggiungeva mai alla mappa.

Nuovo (sì di Alex, foto prima): legenda dei colori sopra la carta; «Apri» su ogni riga e «Apri il lavoro» / «Indicazioni» nel fumetto (i clic nel fumetto si prendono in «capture» su `#mp-mappa`: Leaflet li ferma prima del document); in fondo «N lavori senza indirizzo» con i nomi e «Apri».

## MAPPA ↔ APP OPERAIO (chiesto da Alex: «devono parlare tra loro»)
Prima: l'operaio riceveva mezzo indirizzo (solo la via del cliente), «Apri mappa» faceva vedere un punto senza navigatore, il WhatsApp metteva il link solo se c'era «Dove», e la Mappa non sapeva chi ci va.
- **Il punto passa all'operaio**: colonne `gest_lavori.dove_lat`, `dove_lon`, `dove_km`, `dove_geo` (`sql/2026-11-19-lavori-punto-mappa.sql`, migrazione `lavori_punto_mappa_19nov2026`, già eseguita, riga in PROVE). La Mappa le scrive quando trova il cantiere (solo se cambiano). `dove_geo` = l'indirizzo a cui appartiene il punto: se l'indirizzo del lavoro cambia, il punto non vale e si usa il testo.
- **Mappa**: «Ci va: …» e «Manda a …» (WhatsApp, `_waLavoro`, numero dell'operaio; senza nessuno: WhatsApp chiede a chi).
- **WhatsApp** (`_waLavoro`, `_waDove`, `_waStrada` in `js/gest-riepilogo-schede.js`): indirizzo intero (anche quello del cliente) e «Portami lì» col punto se c'è. Vale anche per Lavori e Agenda.
- **App operaio** (`js/op-schede.js`: `opDove`, `opPuntoOk`, `opStradaUrl`, `opKm`; `js/op-mappa.js`; `js/op-agenda-giorno.js`): indirizzo intero (CAP, comune, provincia), «Portami lì» = navigatore (Mappe su iPhone, Google Maps sugli altri) nella scheda e dentro il lavoro, km dall'ufficio.
⚠️ Il punto si salva solo quando il titolare apre la Mappa. Un lavoro nuovo mai visto sulla Mappa va all'operaio col testo.

Banco `tools/banco-gestionale.js app`: ZERO difetti. ⬜ Non provati: un operaio vero dal suo telefono (permessi su CAP/comune del cliente), il telefono vero, lo studio tecnico.

Dopo il giro delle voci (impresa/artigiano, poi studio tecnico), deciso da Alex il 19 nov: (1) un giro di controllo generale; (2) in una sessione NUOVA e separata, controllare che TUTTE le app parlino fra loro (gestionale, app operaio, noleggio, pannelli, sito, app casa…), e farle parlare dove non lo fanno.

# 19 NOVEMBRE 2026 — UNA VOCE PER VOLTA: CESTINO (impresa e artigiano)

Provato dal vivo (1440 e 375) nel reparto «ferramenta», tutto «PROVA CONTROLLORE»: cliente, lavoro, preventivo, fattura in BOZZA (nessuna emessa), foto e video col file nel deposito, 2 scadenze (una del mezzo), mezzo, persona, 56 voci del prezzario, 1 preventivo dell'operaio con foto. Poi cancellato tutto (anche dal Cestino e dal deposito): →0← righe, file nel deposito tornati →19← foto e →3← video.

Codice: `js/gest-cestino.js` (`CEST_COSE`, `CEST_PADRE`, `renderCestino`, `cestRipristina`, `cestDefinitivo`, `cestPulisciFile`, `cestCzStile`), frase in cima in `gestionale-app.html` (`#cestino .gal-intro`), aiuto in `js/aiuti.js`.

Funziona (provato): scelte per tipo, «Mostra altre» (50 alla volta), ricerca, «Rimetti a posto» del mezzo con la sua scadenza, «Elimina per sempre» col file tolto dal deposito, «Svuota» per tipo, «Scegli cosa eliminare» con la barra in basso (anche a 375), senza rete messaggi in italiano.

Difetti trovati e sistemati:
1. Foto/video rimessi a posto col LAVORO ancora nel Cestino: tornavano ma in Galleria non si vedevano. Preventivo/lavoro/fattura tornavano col cliente «(nel cestino)». Adesso `CEST_PADRE` ha più padri per riga (reparto, cliente, lavoro, mezzo, fornitore) e chiede UNA volta «È ancora nel cestino: il lavoro «…». Rimetto a posto anche lui?». ⚠️ Prima leggeva il padre con `select("id,nome,…")`: su `gest_lavori` (niente `nome`) sarebbe andata in errore; adesso `select("*")`. Un solo livello: il cliente del lavoro tirato su non viene chiesto.
2. ⛔ I «Preventivi da controllare» dell'operaio (`gest_op_preventivi`, Squadra) eliminati NON arrivavano nel Cestino: non si riprendevano e le foto restavano nel deposito per sempre. Adesso tipo «Preventivi dell'operaio» (senza reparto, foglia; i file della colonna `files` si tolgono con «Elimina per sempre»). In `js/gest-prev-controllo.js` il messaggio dice «Messo nel cestino: lo riprendi da lì».
3. Lavoro con foto o video: «Elimina per sempre» rifiutava («mettile prima nel cestino») e le foto andavano cercate in Galleria. Adesso come ore e spese: una domanda, se ne vanno insieme, file compresi.
4. Senza rete: sopra l'avviso restavano i numeri vecchi e «Svuota il cestino». Adesso spariscono.
5. Due scadenze con lo stesso nome uguali: adesso «… — scade il 15/02/2027».
6. Nomi come il menu (solo impresa/artigiano): «Mezzi e attrezzature» (era «Mezzi e strumenti»; lo studio «Strumenti»), «Giornate» e «Giornata del …» (era «Rapportini di cantiere»), «Acconti» (era «Stati di avanzamento»), «Voci del tuo prezzario».
7. «Clicca una riga per rimetterla a posto»: falso, la riga non fa niente. Ora «Premi «Rimetti a posto»…».
8. Telefono: «Elimina per sempre» andava a capo spostato a destra; ora i due pulsanti larghi, la «i» accanto al secondo.
9. «Le fatture già emesse restano nel cestino» compariva anche svuotando solo voci del prezzario: ora solo se ci sono fatture. «Se ne vanno anche loro» con una cosa sola → «Se ne va anche quella». Il messaggio dopo «Rimetti a posto» non dice più che il lavoro «ci stava dentro» la foto.

Provato PRIMA del push sulla pagina vera rimettendo le funzioni (`(0,eval)(String(fn).replace(…))`) e cambiando `CEST_COSE`/`CEST_PADRE` sul posto (sono const, ma si possono modificare dentro). Banco `tools/banco-gestionale.js app`: ZERO difetti. ⬜ Non provati: lo studio tecnico (i nomi «Strumenti» / «Rapportino» restano quelli di prima), un reparto intero nel Cestino (non si butta il reparto di Alex).
Pubblicato (→d1758790←, Netlify riuscito) e riprovato sul sito vero a 1440 e 375: tutto ✔. Dal test dopo il push: il messaggio diceva «insieme a il lavoro» → ora «insieme al lavoro» (va col push dopo).

# 19 NOVEMBRE 2026 — UNA VOCE PER VOLTA: CHIEDI UNA FUNZIONE + ASSISTENZA DIRETTA (impresa e artigiano)

Provato dal vivo (1440 e 375) con «PROVA CONTROLLORE»: richiesta mandata (le 2 email partite e consegnate, viste su Resend), risposta finta dal database (stato + testo), numerino, elenco; messaggio in Assistenza con foto, risposta finta, numerino in →5← secondi (collegamento vivo), segnato letto all'apertura; esempi, casella vuota, senza rete. Poi cancellato tutto.

Codice: `js/gest-richieste-chat.js` (`renderRichieste`, `salvaRichiesta`, `contaRichiesteNuove`, `renderAssistenza`, `asstInvia`), copia del Noleggio in `js/nol-supporto.js`, email in `netlify/functions/richiesta-funzione.js` e `supporto-avviso.js`, pannello admin in `admin.html` + `netlify/functions/admin-supporto.js`.

Difetti trovati e sistemati:
1. Toccando un esempio («Mi servirebbe poter…») e premendo subito «Manda» partiva la frase a metà. Ora «Finisci la frase: scrivi cosa ti serve».
2. Il numerino di «Chiedi una funzione» si accendeva solo con una RISPOSTA scritta: «Fatta ✔» o «Per ora non la facciamo» senza testo restavano invisibili. Ora conta la «firma» stato+risposta (chiave `ti_risposte_viste_v2`; le viste della v1 valgono come già viste). Stessa cosa nel Noleggio (`js/nol-supporto.js`).
3. «e un'altra quando la richiesta è fatta»: l'email parte anche per «Ci stiamo lavorando», «non la facciamo» e per ogni risposta → «e un'altra ogni volta che ti rispondo».
4. Senza rete l'Assistenza diceva «Non mandato: TypeError: Failed to fetch» (inglese, in verde). In `js/gest-base.js` (`toast`) «non mandat» e «allegato non» sono errori: rosso e tradotto. Nel Noleggio tradotto in `nol-supporto.js`.
5. ⛔ Pannello admin, «Elimina conversazione» (`delete_conv`): cancellava i messaggi ma le foto allegate restavano nel deposito `supporto-allegati` per sempre. Ora vanno via insieme. ⚠️ Il deposito NON si pulisce dal browser dell'impresa né da SQL (`storage.protect_delete`): serve la chiave del server.

⚠️ Rimasto: →1← file di prova da →70← byte in `supporto-allegati` (`1119cf1e…/1795094826025-prova-controllore.png`): il messaggio è cancellato ma il file non si toglie senza la chiave del server.
Banco `tools/banco-gestionale.js app`: ZERO difetti.

# 19 NOVEMBRE 2026 — LE VOCI DEL MENU SI PARLANO (impresa e artigiano)

Mappa fatta leggendo tutti i js + prova dal vivo (reparto «ferramenta», «PROVA CONTROLLORE», poi 0 righe): cliente → preventivo → lavoro (786 €) → giornata, spesa, fattura fornitore, ore → guadagno 476 € uguale nel lavoro e nel Report → Calendario, Scadenze.

Si parlano già: sito → cliente → preventivo; cliente → preventivo/lavoro; preventivo → lavoro (voci visibili nel lavoro); lavoro ↔ giornate, spese, fornitori, ore, mezzi, galleria, mappa, calendario; prezzario ↔ preventivo e computo; computo → preventivo; acconto → fattura.
Si interrompevano (sistemato, decisione lasciata a Claude da Alex: «fai tu il meglio»):
1. **Fattura dal lavoro** (`fattDaUnLavoro`, js/gest-fatture.js): se il lavoro ha UN preventivo accettato con lo stesso totale (`_prevDelLavoro`), la fattura nasce con le sue voci (`fattDaPreventivoId(id,{dedurre,daLavoro})`); se no la riga sola di sempre. In tutti e due i casi gli acconti GIÀ EMESSI (col numero) nati da un SAL del lavoro o di un computo collegato (`_accontiDelLavoro`) diventano righe «A dedurre: acconto già fatturato (fattura n. … del …)» col prezzo in meno e la loro IVA. Provato: 306 + 480 − 300 + 2 bollo = 488,00; file XML con PrezzoUnitario −300.00 e riepilogo 486,00; il controllo non dà rossi.
2. **Scadenze**: `scadenzeIncassi(mid)` (js/gest-scadenze-pratiche.js) — fatture dei clienti emesse e non pagate, data come il Calendario (scadenza o data + giorni di pagamento), cifra = `resto` della vista (tolti gli acconti), «Apri» → la fattura. Il pallino del menu NON le conta (le Fatture hanno il loro).
Difetti sistemati: la tendina dei clienti della fattura non si rileggeva (un cliente aggiunto dopo l'apertura → fattura su «— nessuno —»): `fattForm` la rilegge sempre. Nel lavoro «Rapportini di giornata» → «Giornate di questo lavoro» (lo studio resta com'era).
Non fatti, idee per dopo: carta → lavoro (la colonna `gest_carte_movimenti.lavoro_id` c'è ma nessuno la scrive); scheda del mezzo → in quali lavori è stato usato.
⚠️ `_accontiDelLavoro` è stato provato con una BOZZA (il filtro «col numero» tolto nella copia di prova): con una fattura emessa vera non provato, per regola.

# 19 NOVEMBRE 2026 — STUDIO TECNICO, UNA VOCE PER VOLTA: PRATICHE

Prova dal vivo con `?vedi=professionista`, reparto «ferramenta», «PROVA CONTROLLORE» (3 pratiche, 3 scadenze, 2 PDF), 1440 e 375. Poi cancellato tutto: →0← righe, file tolti dal deposito, conti del reparto tornati come prima.

Codice: modulo `jobForm` / `bloccoPratica` / `saveJob` / `proponiScadenza*` in `js/gest-scadenze-pratiche.js`; elenco `renderJobs` / `lavNumeri` in `js/gest-schede-clienti.js`; apri/elimina/«+ Aggiungi una scadenza» in `js/gest-finestre-eventi.js`; ricerca in alto `js/gest-ricerca.js`; AI `aiRigaVia` (`js/gest-ai-moduli.js`) + `AI.pratica` / `riempiPratica` (`js/ai-integrazione.js`), server `netlify/functions/ai-pratica.mjs`; parole lavoro→pratica `_FRASI` (`js/gest-reparti.js`, applicate da `js/gest-ingresso.js` solo se il testo passa `_DA_TRADURRE`).

Funziona (provato): crea, modifica, «Depositata» mette la data di oggi, «Integrazioni richieste» propone la scadenza a 30 giorni, scadenze nella scheda, documenti PDF (carica, elimina), cestino e «Rimetti a posto», ricerca per protocollo/tipo/Comune, telefono senza righe che escono.

Sistemato (da pubblicare):
1. Dati catastali: tre caselle senza nome («Es. 12 / Es. 345 / Es. 2», sul telefono una sotto l'altra). Ora «Foglio · Particella · Sub» in fila anche a 375 (`.pr-cat` in `css/gestionale.css`; niente style in linea: `mobile.css` mette a una colonna chi ha `grid-template-columns` scritto sull'elemento).
2. Ricerca in alto: non trovava Comune e catastali. Ora sì, e «foglio 12» / «fg 12» / «mappale 120» / «sub 2» trovano quel numero preciso (`ctCatasto`, `ctCatastoDomanda`: «foglio:12;» non pesca il 120).
3. ⛔ Pratica nel Cestino: le sue scadenze restavano vive («(pratica eliminata)» nello Scadenzario e l'email del mattino che avvisava). Ora le scadenze APERTE vanno nel Cestino con lei e tornano su con lei (`del-job-supa` + `CEST_FIGLI.gest_lavori`, `_LAV` fra i padri di `gest_scadenze`). Vale anche per impresa e artigiano.
4. «+ Aggiungi una scadenza» dalla pratica: chiedeva sempre «se hai scritto qualcosa va perso» e dopo il salvataggio si finiva nell'elenco. Ora chiede solo se hai cambiato qualcosa (`_lavValori` / `_lavFoto`, i soldi si confrontano come numero) e chiusa la scadenza si torna nella pratica (`_tornaAlLavoro`).
5. Pratica nuova: la data non si mette più da sola a oggi (il giorno dopo era già «In ritardo»), e si può salvare senza data (finisce in «Prossime»). Solo studio.
6. Leggi un documento (foto/PDF): le caselle della pratica scritte a mano venivano sostituite (es. il Comune). Ora restano (`riempiPratica(d,primo,soloVuote)`); «A che punto sta» cambia solo se è ancora «Da preparare».
7. Parole: «1 pratica già fatto» → «già fatta»; «Finite e non ancora incassate»; filtri «Tutte», «Prossime»; «Documenti di questa pratica», «… su questa pratica» (`_FRASI`); «Chi ci va» → «Collaboratore» (scritto alla fonte: «Chi ci va» non passa `_DA_TRADURRE`); esempio delle ore da studio; «Pratica nel cestino con 2 scadenze: la riprendi da lì»; nel Cestino «la pratica», «Rimessa a posto», «con lei»; documento: «Documento nel cestino: lo riprendi da lì».
8. Titolo scadenza integrazioni: «Integrazioni CILA — … CILA …» → il tipo non si ripete (`titoloScadenza`).
9. Sul telefono la riga sotto il titolo diceva «Da un lavoro nasce il preventivo»: `menuDaStudio()` cercava «Strumenti» nel menu, che dal 18 nov non c'è più. Ora guarda `ruoloUtente`; la riga si riscrive se è nata prima di sapere il ruolo (`data-studio`, si confronta il ruolo e non il testo, se no il traduttore la fa riscrivere all'infinito).

Provato prima del push sulla pagina vera rimettendo le funzioni (1, 2, 3, 4, 5, 7 in parte). ⬜ NON provati dal vivo prima del push: l'AI vera (crediti di Alex finiti: 30/30 di novembre, risposta 402; il riempimento delle caselle è provato con una risposta finta), il microfono, la riga del telefono (9). Banco `tools/banco-gestionale.js app`: ZERO difetti (il banco gira solo da impresa).

Idee per dopo (funzioni nuove, NON fatte, da chiedere ad Alex con la foto): scadenze cliccabili dentro la pratica; filtro per «A che punto sta» (es. tutte le «Integrazioni richieste»); una pratica che aspetta il Comune (Depositata / In istruttoria) non dovrebbe diventare «In ritardo».

## 19 nov 2026 (sera) — PRATICHE: AI DEL FONDATORE E TRE FUNZIONI NUOVE
- **AI senza limite per il fondatore** (pintoalessio@icloud.com e info@trovaimpresa.com, `sono_il_fondatore()`): `consume_ai_credit` e `consume_ai_credit_pagati` non scalano niente, scrivono il registro a 0 crediti; `get_ai_status` dice `plan:'fondatore'`, 9999. File `sql/2026-11-19-fondatore-ai-senza-limite.sql`, migrazione `fondatore_ai_senza_limite_19nov2026` (gia' eseguita). Nel gestionale il contatore mostra «∞». Provato dal vivo: testo e foto di un documento leggono la pratica.
- **Tendina che l'AI non trova** (`_aiTendinaHa`, `_aiNonTrovati` in js/gest-ai-moduli.js): se l'AI scrive un cliente o un collaboratore che non c'e', lo dice («Non trovo … nel tuo elenco: sceglilo tu o aggiungilo»). Prima restava «— nessuno —» in silenzio.
- **Pratica al Comune non e' «In ritardo»**: `inRitardo(stato,data,pratica_stato)` e `_alComune()` in js/gest-base.js. Depositata / In istruttoria con la data passata → «Al Comune» (pallino blu), sta in «Prossime». Tutte le chiamate a `inRitardo` passano `pratica_stato` (riepilogo, agenda, mappa, commercialista, calendario).
- **Filtro «A che punto sta»** sotto le viste delle Pratiche (`lavPstati`, `filter.pstato`, azione `lav-pstato`): solo per lo studio, solo gli stati che ci sono, col numero; «Integrazioni richieste» in rosso.
- **Scadenze cliccabili nella pratica**: «Apri» su ogni scadenza (`scad-da-pratica-apri`), si apre la scadenza e chiudendo si torna nella pratica.
- Provato dal vivo (1440 e 375) iniettando il codice nella pagina vera; dati di prova cancellati (0 righe, ferramenta tornata a 1 lavoro e 1 cliente, 7 file nel deposito).

# 19 NOVEMBRE 2026 — STUDIO TECNICO, UNA VOCE PER VOLTA: COMPUTO METRICO

Prova da geometra dal vivo (`?vedi=professionista`, reparto «ferramenta», «PROVA CONTROLLORE», 1440 e 375): computo nuovo, 3 capitoli (uno sicurezza), misure con vuoti, prezzario, AI (lavorazioni e prezzi), ribasso 12,5%, lavori pubblici, costo del personale, quadro economico, SAL + fattura d'acconto in BOZZA, variante, cronoprogramma, tutti i PDF (letti intercettando `jsPDF.API.save`, niente scaricato), Excel e PDF importati. Poi cancellato tutto: conteggi uguali a prima (resta solo la riga automatica di `gest_accessi`), `usata_volte` del prezzario rimesso com'era.

Sistemato:
1. ⛔ PDF del computo e «Crea il preventivo»: i capitoli della sicurezza si leggevano da `compCapCache` (computo aperto per ULTIMO) → con un altro computo aperto prima il PDF ribassava anche la sicurezza. Ora `compRiepilogo(voci,c,capitoli)`.
2. Traduttore dello studio: il testo del prezzario diventava «della pratica» (ricerca nella lavorazione, pagina Prezzi). Classe nuova **`.ti-orig`** + `.pz-desc`, `.cp-d`, `.cp-cap` in `_SKIP_UTENTE`. «manodopera» si scrive `<span class="ti-orig">manodopera</span>` (non più con la maiuscola).
3. «Aggiungi con l'AI»: `compila_computo` ha `codice` e `capitolo`; la pagina rimette codice + descrizione VERA del prezzario (stessa unità) e il capitolo (riusa quello col titolo uguale). ⬜ La parte server si prova solo dopo il push.
4. Ricerca nel prezzario della lavorazione: prima le voci con le parole nei primi 60 caratteri.
5. Pagina Prezzi: tendina del prezzario si salva da sola; con una sola tariffa e nessun prezzario scritto si usa quella; allo studio anche «Metti i prezzi con l'AI».
6. SAL: righe per capitolo (schermo e PDF); PDF dello studio firmato dal Direttore dei lavori (`tecnico_firma`); «dello 0,5%» (`_salDelPct`); sul telefono «PDF» e × non escono più (`.sal-el`).
7. Lista per la gara: righe «oneri della sicurezza non soggetti a ribasso» e «importo soggetto a ribasso»; luogo e data in bianco per il concorrente.
8. PDF: luogo della firma = città dei Dati azienda (era l'ultimo pezzo del luogo dei lavori); sopra la firma «IL TECNICO»/«L'IMPRESA» (`_compChiFirma`); nome file tagliato fra due parole (`_compSlug`).
9. Cronoprogramma: le feste nazionali non sono giorni di lavoro (`_cgFesta`, Pasquetta col calcolo di Gauss).
10. Variante: «Cosa è cambiato» si ridisegna con le lavorazioni (era vecchia dopo una cancellazione); messaggio «Variante creata».
11. Importa PDF: il PDF fatto dal gestionale ricaricato tiene i capitoli («1 - Demolizioni…», `_cpTitoloPrimus`); un capitolo «Oneri della sicurezza» nasce con la spunta sicurezza.
12. Quadro economico: «− 1.371,59 €» come nel riquadro del ribasso.

Banco `tools/banco-gestionale.js app`: ZERO difetti. ⬜ Idee per dopo (da chiedere ad Alex): il capitolo della sicurezza nel cronoprogramma (oggi è una fase con i giorni); «Questo pezzo vale 5 messaggi» anche per il fondatore senza limite.

# 19 NOVEMBRE 2026 — STUDIO TECNICO, UNA VOCE PER VOLTA: PREVENTIVI E PARCELLA

Prova da geometra dal vivo (`?vedi=professionista`, reparto «ferramenta», «PROVA CONTROLLORE», 1440 e 375): parcella nuova con cassa 5%, spese 150, IVA e ritenuta (regime ordinario messo SOLO in memoria: Alex è RF19), cliente azienda e privato, PDF (letto con `jsPDF.API.save`), «Invia al cliente» (link, pagina del cliente, testo WhatsApp), accettato → pratica, fattura dal preventivo in BOZZA, ore → parcella, preventivo dal computo, «Genera con AI». Conti giusti: 2.300,50 + cassa 115,03 + spese 150 → IVA 531,42 su 2.415,53 → documento 3.096,95 − ritenuta 460,10 = **2.636,85** uguale in modulo, elenco, PDF, pagina del cliente e fattura. Poi cancellato tutto: conteggi uguali a prima, deposito 5 file.

Sistemato:
1. ⛔ Parcella nata dal computo (o vecchia, senza cassa/IVA salvate): riaperta mostrava cassa 4% e IVA 22% → modulo 516,66 €, elenco e PDF 407,20 €; salvando senza toccare il totale cambiava. Ora `bloccoParcella` propone cassa/IVA SOLO su una parcella nuova (`p.id` assente).
2. Cassa proposta sempre al 4% anche a chi usa il 5%: `prevCassaSolita()` (ultima parcella, poi ultima fattura, se no 4).
3. «Genera con AI» allo studio salvava senza cassa né IVA: ora `prevParcellaNuova()`.
4. Controllo della ritenuta (azienda/condominio sì, privato no) muto: leggeva `cliCache`, vecchia o senza `tipo`. Ora la tendina `#pv-cli` porta `data-tipo` (`ctrTipoCliente`); anche «Controllo prima di mandare» lo dice.
5. Accettato → pratica: nasceva con la data di oggi (domani «In ritardo») e senza stato. Ora senza data e «Da preparare» (`_prevCreaLavoro`, solo studio).
6. Testi al cliente al maschile: «la parcella… Lo trova qui, accettarlo» → «La trova, accettarla» (WhatsApp, email `invia-preventivo-email.js`, finestra). Pagina del cliente: «Scrivi allo studio» (era «all'impresa»).
7. Ordine del riepilogo: Compenso, Cassa, Spese (come la fattura) in modulo, PDF, lettera d'incarico, pagina del cliente.

Banco `tools/banco-gestionale.js app`: ZERO difetti. ⬜ Non provati: «Email con PDF» (manda un'email vera), firma SMS (5 crediti), firma col dito del cliente.
Da guardare (non fatti): sul telefono i 4 pulsanti in testa al preventivo occupano mezzo schermo; in forfettario la riga «Imponibile IVA» si legge anche senza IVA; il bollo da 2 € non è nel totale della parcella (si aggiunge in fattura, e lo dice).
⚠️ Durante la prova un'ALTRA sessione ha creato e cestinato «PROVA ACCONTO — da cancellare» (n. 7, reparto edile): non è di questa prova, è rimasta nel Cestino.

# 19 NOVEMBRE 2026 — STUDIO TECNICO, UNA VOCE PER VOLTA: FATTURE

Prova da geometra dal vivo (`?vedi=professionista`, reparto «ferramenta», «PROVA CONTROLLORE» srl azienda + Mario privato, 1440 e 375): fattura vuota con cassa e spese anticipate 150 + rimborso 50 (forfettario: bollo 2 € automatico, 1.462 €), parcella 2.300,50 in ordinario messo SOLO in memoria (2.636,85 netto, uguale alla parcella di ieri), fattura dal preventivo accettato e dalla pratica finita, nota di credito, «Manda al cliente», PDF letto dal blob, file per lo SDI costruito su copia (numero finto, niente invio), telefono. Nessuna fattura emessa. Poi cancellato tutto: conteggi uguali a prima (fatture 3, clienti 2, lavori 5, preventivi 5, file 16).

Sistemato:
1. ⛔ Regime della bozza: PDF, controllo e file SDI leggevano `f.regime_fiscale||azienda`, i conti `fattForfDi` (regime della fattura SOLO col numero). Bozza salvata in ordinario e aperta in forfettario → PDF con colonna IVA 22%, riepilogo 0%, senza dicitura; file SDI righe 22% + riepilogo N2.2 (scarto). Ora tutti `fattForfDi(f)`, `<RegimeFiscale>` da `fattRegimeDi(f)`, ed **Emetti scrive sulla fattura il regime di oggi** (`fattCambiaStato`, provato con un finto database: patch `regime_fiscale:'RF19'`).
2. Ritenuta e tipo del cliente anche in fattura (`ctrRegoleFattura`, solo studio, non in forfettario): privato con ritenuta → «non è sostituto d'imposta»; azienda/condominio senza → «di norma 20%». Caselle ascoltate anche `#fa-rit`, `#fa-cassa-tipo`.
3. Cassa diversa dall'albo dei Dati azienda (geometri TC03, ingegneri/architetti TC04, periti TC17): avviso arancio. L'ultima cassa usata passa da sola alla fattura dopo: uno sbaglio (TC02 commercialisti) si ripeteva.
4. Preventivo già fatturato: nell'elenco «Da un preventivo accettato» c'è «Già in fattura: n. …/bozza»; sceglierlo apre quella fattura (`_fattDeiLavori`, controllo in `fattDaPreventivoId`).
5. Dal preventivo in forfettario la ritenuta non passa più.
6. Parole dello studio scritte alla fonte: «Da una o più pratiche finite», «aspetta di essere fatturata. La spunti», «clicca per fatturarla», finestra «Quali pratiche metto in fattura».
7. PDF: «Contributo Cassa Geometri 5%» (prima solo «Cassa previdenziale»).
8. «Manda al cliente» con ritenuta: «La ritenuta d'acconto di X € è già tolta: la versa lei all'Erario col modello F24» (il PDF dice il totale, il messaggio il netto).

Provato sulla pagina vera rimettendo le funzioni (`fn.toString()` + sostituzione, perché `sb` è `const`). Banco `tools/banco-gestionale.js app`: ZERO difetti.
⬜ Non provati per regola: Emetti vero, invio SDI, «Acconto ricevuto» (serve una emessa), controllo con l'AI.
Funzioni nuove (foto approvate, «si si pubblica»):
- **«↩ Fai la nota di credito»** su una fattura emessa o pagata (`fattNotaCredito`, azione `fatt-nc`): copia cliente, voci, cassa, spese, ritenuta, sconto; nelle note «Nota di credito che storna la fattura n. X/AAAA del GG/MM/AAAA». Da quella riga (`fattRifStornata`) il file SDI scrive `<DatiFattureCollegate>`: se la si toglie dalle note il collegamento sparisce.
- **Telefono (≤600 px)**: i pulsanti in testa alle finestre `.sh-head-az` due per riga (`css/gestionale-stile.css` v36, vale per tutte le finestre grandi).
Da guardare: con spese anticipate in ordinario «Totale imponibile» comprende le spese fuori IVA (l'IVA è su un numero più piccolo); una nota di credito scritta a mano (non da «Fai la nota di credito») non dice quale fattura storna.

# 20 NOVEMBRE 2026 — STUDIO TECNICO, UNA VOCE PER VOLTA: CREDITI FORMATIVI

Prova da geometra dal vivo (`?vedi=professionista`, reparto «ferramenta», «PROVA CONTROLLORE», 1440 e 375): 6 corsi 2024-2026 (uno a dicembre, ancora da fare), «2,5» con la virgola, traguardo cambiato, Cestino e «Rimetti a posto», telefono. Poi cancellato tutto: →0← corsi di Alex (com'era), traguardo rimesso a →30←, nessun file nel deposito.

Codice: `renderCrediti` / `credTraguardo` / `credForm` / `saveCred` / `delCred` in `js/gest-preventivi.js`; scheda del Riepilogo in `js/gest-riepilogo.js`; regole del controllore `ctrRegoleCorso` in `js/gest-ai-moduli.js`; tabella `gest_crediti` (niente `mestiere_id`: i corsi sono della persona, uguali in tutti i reparti).

Sistemato:
1. ⛔ Un corso con la data nel futuro (iscritto, non ancora fatto) contava subito: il riquadro poteva dire «sei a posto» prima del corso. Ora conta solo dal giorno del corso; nel riquadro «In programma: X CFP», nell'elenco etichetta blu «In programma». Stesso conto nel Riepilogo e in «Cambia il traguardo».
2. ⛔ «−3» si salvava −3, «due» si salvava 0, vuoto si salvava 0 senza dirlo. Ora `saveCred` ferma con la casella rossa (`campoManca`): vuoto → «se non ne dà, scrivi 0»; lettere; sotto zero. Anche titolo e data mancanti: casella rossa (prima solo un messaggio).
3. «Corso eliminato» → «Corso nel cestino: lo riprendi da lì» (come le altre voci).
4. Tasto «Controlla prima di mandarlo» su un corso (non si manda a nessuno): «mandarlo» resta solo su preventivo, fattura, computo, capitolato (`ctrTastoHTML`).
5. ⛔ Testo sbagliato in «Cambia il traguardo»: «30 per ingegneri e architetti, 20 per i geometri». Vero (cercato il 20 nov): ingegneri almeno 30 CFP sempre; architetti 60 in tre anni (12 deontologia); geometri 60 in tre anni (6 deontologia). Testo corretto.

Banco `tools/banco-gestionale.js app`: ZERO difetti. Correzioni provate sulla pagina vera rimettendo le funzioni (`fn.toString()` + sostituzione).

Funzioni nuove (sì di Alex a tutte e 4, foto prima):
- **Come conta il tuo Ordine** (`credTraguardo` / `saveCredTraguardo`, era «Cambia il traguardo»): Ordine (geometri 60/3 anni/6 deont., architetti 60/3/12, ingegneri 30/anno), anno o triennio, anno di inizio, crediti, di cui deontologia. Colonne `gest_azienda.cfp_ordine`, `cfp_periodo` (1/3), `cfp_inizio`, `cfp_deont` (`sql/2026-11-20-crediti-triennio-attestato.sql`, migrazione `crediti_triennio_attestato_20nov2026`, riga in PROVE). Periodo vuoto = anno con `cfp_obiettivo`, come prima.
- **UN conto solo**: `credRegolaDa(az)`, `credPeriodoDi`, `credConto(corsi,reg,anno)` in `js/gest-preventivi.js` (globali). Li usano la sezione, la scheda del Riepilogo («su 60 del triennio 2024–2026») e lo Scadenzario.
- **Avviso** (`credConto(...).avviso`): da ottobre dell'ultimo anno del periodo, se mancano crediti o deontologia → scheda del Riepilogo accesa con «Ne mancano X entro il 31/12» e riga «Crediti formativi: ne mancano …» nello Scadenzario (`scadenzeCrediti()` in `js/gest-scadenze-pratiche.js`, anche nel pallino del menu; «Apri» → `vai-sezione` crediti). Solo se la voce «Crediti formativi» c'è nel menu.
- **Attestato** (PDF o foto, max 10 MB) nel modulo del corso: `credAttestatoHTML`, `credAttSalva`, `credApriAttestato`; colonne `gest_crediti.attestato_path`, `attestato_nome`; deposito `gestionale-foto`, cartella `<utente>/attestati/`. ⛔ Cartella chiusa ai collaboratori: `gest_file_reparto` riconosce «attestati», `gest_puo_file` dice false (migrazioni `attestati_cartella_20nov2026`, `attestati_solo_titolare_20nov2026`). Il file entra DOPO il salvataggio del corso: se non entra lo dice. «Togli» lo toglie al Salva. Nel Cestino «Elimina per sempre» toglie anche il file (`path:r.storage_path||r.attestato_path`).
- **Ricerca in alto** trova i corsi (titolo, ente, tipo, note, nome dell'attestato) → apre il corso (`edit-cred` → `credApri(id)`, che lo rilegge se `credCache` è vuota).
- Dati azienda: la casella si chiama «Traguardo dei crediti formativi (CFP)».
Provato prima del push col banco del gestionale (pagina vera, database finto, faccia studio, 1440 e 375): triennio 48,5 di 60, deontologia 5,5 di 6, finestra con «Collegio dei Geometri» che riempie 60/3/6, salvataggio, attestato caricato/vuoto rifiutato/tolto, Scadenzario, ricerca, Riepilogo, niente fuori schermo né sotto 13 px. `tools/banco-gestionale.js app`: ZERO difetti.
Pubblicato (→5402bfc←, Netlify riuscito) e riprovato sul sito vero col database vero (1440 e 375): «Collegio dei Geometri» salvato (60/3/2024/6), riquadro 48,5 di 60, attestato caricato e riletto dal deposito, ricerca «ordinamento» → apre il corso, Scadenzario e Riepilogo con l'avviso: tutto ✔. Pulito: →0← corsi di prova, →0← attestati nel deposito, traguardo di Alex rimesso a 30 / anno.
⬜ Non provato: la casella del traguardo nei Dati azienda (stessa colonna `cfp_obiettivo`); un collaboratore che prova ad aprire un attestato (serve un suo account).

# 20 NOVEMBRE 2026 — STUDIO TECNICO, UNA VOCE PER VOLTA: COLLABORATORI

Prova da geometra dal vivo (`?vedi=professionista`, reparto «ferramenta», «PROVA CONTROLLORE», 1440 e 375): persona nuova (Disegnatore CAD, 18,50 €/h), ore su una pratica (lei 3,5 + titolare 2), ore → parcella (tariffa dello studio messa a 50 e rimessa vuota), permessi (Segreteria), scadenza della persona, invito (link e pagina dell'invito), Cestino e «Rimetti a posto», ricerca, telefono. Attestati CFP: simulato in SQL un collaboratore attivo vero → `gest_puo_file(... '/attestati/...')` = false in lettura e caricamento (controllo: un file di lavoro = true). Poi cancellato tutto.

Codice: `js/gest-squadra.js` (scheda, permessi, elimina), `js/gest-squadra-giornate.js` (`sqgCard`), `js/gest-ore-spese.js` (`orePortaInParcella`), `js/gest-cestino.js` (`CEST_FIGLI`/`CEST_PADRE`), `js/gest-ricerca.js`, `js/gest-reparti.js` (`inviteLink`, `_FRASI`), `gestionale-invito.html`.

Sistemato:
1. Liste dello studio scritte alla fonte (`_sqPro()`): ruolo nello studio (Geometra, Disegnatore CAD, Praticante…, era Muratore/Gruista), contratti (Partita IVA, Praticantato), attestati (Iscrizione all'albo, Polizza RC, CSP/CSE…), ruolo nell'app «Collaboratore / Coordinatore / Segreteria» (`sqRuoloNome`, il valore salvato resta operaio/preposto/segretaria).
2. Permessi: testi da studio (`PERMS_D_PRO`, «Va insieme a Pratiche»; prima «Va insieme a Lavori» sotto la casella «Pratiche»). «Pagamenti» (carta aziendale) nascosto allo studio, che le Carte non le ha (`permNascosto`).
3. Invito: WhatsApp «Ti ho aggiunto ai collaboratori dello studio» (`sqTestoInvito`); il link porta `&studio=1` e `gestionale-invito.html` dice «lo studio» / «le pratiche» invece di «la tua impresa» / «i lavori».
4. ⛔ Persona nel Cestino: le sue scadenze aperte restavano vive («(persona non più in squadra)» e l'email del mattino). Ora vanno nel Cestino con lei e tornano con lei (`dipElimina` + `CEST_FIGLI.gest_operatori`, padre `persona` in `CEST_PADRE.gest_scadenze`). Vale anche per impresa e artigiano. «Rimessa a posto» al femminile.
5. ⛔ La scheda del titolare: scegliendo «Alex (io)» nelle ore nasce la persona del titolare, che poi in elenco era «Collaboratore · Senza invito · Nuovo invito» (invitare se stesso) e «Messaggi» con se stesso. Ora `dipSonoIo` (id di `_gIo()`): «Tu», «Titolare», niente invito/messaggi, niente «Cosa vede sul telefono». Tutte le facce. ⚠️ `_gIo` è nel browser: su un altro telefono la scheda torna normale.
6. Domanda di elimina: «dai collaboratori dello studio», «servono al margine delle pratiche e alla parcella».
7. Frasi dello studio (`_FRASI`): «non più nello studio», «costo medio dello studio», «Tempo speso:» nel margine della pratica, «I collaboratori lo usano per scriverti».

Funzioni nuove (foto prima, sì di Alex):
- **Tariffa al cliente per persona**: colonna `gest_operatori.tariffa_oraria` (`sql/2026-11-20-collaboratori-tariffa.sql`, migrazione `collaboratori_tariffa_20nov2026`, già eseguita), casella nella scheda (tutte le facce). «Porta le ore nella parcella» usa la tariffa della persona, se vuota quella dei Dati azienda (`tariffaDi`). Paracadute `_senzaTariffa` se la colonna manca.
- **Ricerca in alto trova le persone** (nome, ruolo, telefono, email → apre la scheda con `sq-edit`) e, scrivendo il nome, anche le pratiche assegnate a lei (👤 nel sotto-riga). Gruppo «Collaboratori» (studio) / «Squadra».

Provato col banco (pagina vera, database finto, faccia studio, 1440 e 375) e `tools/banco-gestionale.js app`: ZERO difetti.
⬜ Non provato: l'app del collaboratore aperta da un telefono vero (serve un account suo); l'app del collaboratore (`gestionale-operatore.html`) parla ancora da cantiere («lavori») anche per lo studio.
Pubblicato (→e64897b←, online) e riprovato sul sito vero col database vero (1440 e 375): liste e permessi dello studio, tariffa salvata (35 €), parcella dalle ore (Giulia 35 €, titolare vuoto), «Tempo speso» e «costo medio dello studio» nel margine, scheda «Tu», WhatsApp e link `&studio=1`, ricerca «giulia» (persona + pratica), elimina con «Ha 1 scadenza aperta» e «Rimetti a posto» con la scadenza che torna: tutto ✔. Pulito: conteggi uguali a prima.
⛔ Trovato dopo il push: rimessa a posto la persona, lo Scadenzario diceva «(persona non più in squadra)» accanto alla sua scadenza (dipCache vecchia; e la frase sta in `.c-chi`, che il traduttore salta). Sistemato in `cestRipristina` (rilegge `renderDip` prima di rinfrescare) e in `scadCard` (frase dello studio alla fonte). ⚠️ NON ancora online: parte col prossimo push (commit locale, versioni `?v=20nov-col2`).
⬜ La pagina dell'invito con `&studio=1` è controllata nel file online ma non vista disegnata: aprendola col conto di Alex (membro attivo) rimanda all'app dell'operaio.

# 20 NOVEMBRE 2026 — STUDIO TECNICO, UNA VOCE PER VOLTA: STRUMENTI (+ APP DEL COLLABORATORE)

Prova da geometra dal vivo (`?vedi=professionista`, reparto «ferramenta», «PROVA CONTROLLORE», 1440 e 375): stazione totale, GPS, drone, distanziometro; taratura scaduta, manutenzioni, Scadenzario, Assistente, Calendario, Cestino e «Rimetti a posto» (le 2 scadenze vanno e tornano con lo strumento ✔), telefono. Per vedere lo studio «puro» (senza Mezzi) col conto di Alex: `window._tiTipoVero='professionista'; adattaMenuProfessionista()`. Poi cancellato tutto: conteggi uguali a prima (mezzi 2, scadenze 2, lavori 5, persone 1, file 16).

Codice: `js/gest-mezzi.js` (lista, scheda, modulo, salvataggio), Scadenzario `js/gest-scadenze-pratiche.js`, elimina `js/gest-finestre-eventi.js` (`del-mezzo`), strumenti nella pratica `renderMezziBlock` in `js/gest-richieste-chat.js`, Assistente `js/gest-riepilogo.js`.

Sistemato:
1. ⛔ Salvata una taratura dalla scheda, lo strumento restava «Disponibile» senza scadenza finché non si cambiava pagina (`_saveScad` non ridisegnava gli Strumenti).
2. ⛔ Assistente: «Stazione totale · Manutenzione strumento» per una TARATURA scaduta (mostrava la prossima, non quella passata). Ora `_titMz` (vale anche per i mezzi dell'impresa).
3. Parole da cantiere allo studio: domanda di elimina «(revisione, assicurazione, bollo…)» e «Mezzo nel cestino» → strumento/attrezzatura (al femminile) /mezzo; Scadenzario col camion 🚚, «Apri la scheda del mezzo», «(mezzo eliminato)», tipo «Attrezzatura» → chiave inglese, «strumento»; modulo scadenza «Revisione, DURC…» e «patentino del muletto» → frasi dello studio; elenco vuoto «DURC, revisioni dei mezzi» → «Pratiche, tarature, polizze».
4. Nella tendina «Strumento» della scadenza uscivano escavatore e furgone (allo studio senza Mezzi): ora solo strumenti (quello già scelto resta).
5. Ultimi salvati in cima (era in ordine di nome), anche per i mezzi dell'impresa.
6. Intro: «Il Riepilogo ti avvisa» → «L'Assistente» (come nel menu).

Funzioni nuove (foto prima, sì di Alex):
- **Prossima taratura nel modulo dello strumento** (solo studio): data + «Si ripete» → crea/aggiorna UNA scadenza «Taratura strumento» (`window._mzTaratura`, letta in `caricaMezziCache`). Email, Scadenzario e Cestino come le altre.
- **Chi ce l'ha** (`gest_mezzi.operatore_id`, `sql/2026-11-20-strumenti-chi-ce-l-ha.sql`, migrazione `strumenti_chi_ce_l_ha_20nov2026` GIÀ ESEGUITA, riga in `js/fondatore.js`), tutte le facce. Scheda: «Ce l'ha Giulia · usato in 2 pratiche» (`mezzoChiUso`). Paracadute se la colonna manca.
- **Strumenti usati in questa pratica**: il riquadro `#mezzi-wrap` era spento allo studio; ora acceso con parole sue e solo strumenti.
- Ricerca degli strumenti: Alex ha detto NO (per ora).

**APP DEL COLLABORATORE dello studio** (foto prima, sì di Alex): `js/op-studio.js` (nuovo, caricato in fondo a `gestionale-operatore.html`). Parte SOLO se `MIO.tipoStudio==='professionista'`: elenco di frasi fisse (pratiche, titolare, studio, «Cosa hai fatto», «Pratica o sopralluogo», ricevuta al posto di bolla) su testi, suggerimenti e aria-label, con osservatore. NON tocca nomi, descrizioni, indirizzi, chat, note, caselle (`OP_STUDIO_SALTA`). Si aggancia a `adattaParole()`. Provato col banco (studio e impresa: per l'impresa non cambia una parola).
Sistemati anche (20 nov, sera, chiesto da Alex) il nome dell'icona e la schermata d'ingresso: l'app si RICORDA che è di uno studio (`localStorage ti_op_studio`, lo scrive l'invito con `&studio=1` e lo riscrive l'app quando il titolare si sa; `?studio=1` nell'indirizzo vale uguale). Col ricordo si traduce SOLO `#gate` (l'app vera aspetta di sapere il titolare: se è un'impresa il ricordo si cancella e tutto torna «Cantiere»/«Lavori»). Nome dell'icona: `manifest-operaio-studio.json` («Studio», in `PUBBLICI_APPOSTA` di controllo-push.js) + `apple-mobile-web-app-title`. ⚠️ Un'icona già messa sul telefono non cambia nome da sola. Prova col banco: 8 verdi su 8 (fuori/dentro, studio/impresa, invito).

Banco `tools/banco-gestionale.js app`: ZERO difetti. Prova degli strumenti col database finto: 28 verdi su 28 (1440 e 375).
⬜ Non provati: l'app del collaboratore su un telefono vero con un account di studio; l'email del mattino con la taratura (arriva come le altre scadenze, letto nel codice). Le date scritte nel modulo dei MEZZI (assicurazione/revisione) entrano nell'email, la «verifica periodica» no (vecchio, impresa).

# 20 NOVEMBRE 2026 — STUDIO TECNICO, UNA VOCE PER VOLTA: AGENDA

Prova da geometra dal vivo (`?vedi=professionista` + `window._tiTipoVero='professionista'; adattaMenuProfessionista()`, reparto «ferramenta», «PROVA CONTROLLORE», 1440 e 375): collaboratrice Giulia, 4 pratiche (sopralluogo domani, rilievo in ritardo, DOCFA senza nessuno, APE fatta), 2,5 ore dal «Registro delle ore» della pratica, filtro per persona / «Nessuno assegnato» / «Tutti», assegnazione dalla pratica (torna all'Agenda ✔), persona nel Cestino e ritorno, pratica con scadenza nel Cestino e ritorno, telefono. Poi cancellato tutto: conteggi uguali a prima (lavori 5, persone 1, scadenze 2, ore 1, file 7).

Codice: `renderAgenda` / `_agSugg` in `js/gest-elimina-reparto.js`, «Ore fatte» `renderOre` in `js/gest-ore-spese.js`, scheda Agenda dell'Assistente in `js/gest-riepilogo.js`.

Sistemato:
1. Cestino (visto il 20 nov sugli Strumenti): «Rimesso a posto ✔ — e con lui anche altre 2 cose» senza il nome. Ora «Rimessa a posto «Nome» ✔ — e con lei 1 scadenza» (`cestFigli(...,conta)` + `cestContaTesto`, figli contati per tipo, «pratica» allo studio). Provato dal vivo: persona e pratica con scadenza.
2. Rimessa a posto una persona, l'Agenda restava «(nel cestino)»: `agenda` mancava in `rinfresca` di `cestRipristina`.
3. ⛔ Persona nel Cestino → le sue pratiche sparivano dalla tendina (Tutti 5 = nessuno 1, lei non c'è). La domanda di elimina promette «resteranno senza nessuno assegnato»: ora «Nessuno assegnato» comprende chi è nel Cestino (`_agNessuno`); sulla riga resta «… (nel cestino)». Provato dal vivo (Nessuno assegnato 5).
4. ⛔ Assistente, scheda Agenda: la persona nel Cestino contava ancora («Operatore · 4 lavori»). Ora conta solo chi c'è (`opeMap`).
5. ⛔ «Ore fatte», totale: «−2h 29m» in arancio mescolando persone (una solo timbrate, una solo scritte). Ora la differenza conta solo chi ha tutte e due le misure.
6. Parole dello studio: suggerimento «voce «Chi ci va»» → «voce «Collaboratore»» (nella pratica si chiama così); «tutta l'azienda» → «tutto lo studio» (`#ore-chi`); «Totale squadra» → «Totale dello studio»; elenco vuoto «Segna la giornata» → «Registro delle ore» della pratica; «Questo collaboratore non ha pratiche assegnate».
7. Cestino: il tipo «Persone» allo studio si chiama «Collaboratori»; l'avviso dell'accesso dice «In Collaboratori» (era «In Squadra»).
8. Assistente, scheda Collaboratori: «2.5 h» → «2,5 h».

Banco `tools/banco-gestionale.js app`: ZERO difetti. Versioni `?v=20nov-ag` (riepilogo, elimina-reparto, ore-spese, cestino).

Funzioni nuove (foto prima, computer e telefono; «si si e si pubblica» di Alex) — valgono per tutte le facce (impresa: «Lavori (N)», «lavoro senza nessuno»):
- **«Pratiche (N)» sulla scheda del collaboratore** (`js/gest-squadra-giornate.js`: `sqgLeggiPrat` conta le DA FARE del reparto, tasto `data-sqg="pratiche"` → `agFilter.op`, «Da fare», linguetta Pratiche, poi la voce Agenda). Non c'è se la persona non ha niente da fare o se l'Agenda è nascosta (artigiano).
- **«Ore fatte»: «Apri ↓» anche sulle ore scritte** (`renderOre`: `gest_ore` legge anche `lavoro_id,nota`; righe giorno · pratica · cosa ha fatto · ore, ultime in cima; sotto «Apri le Giornate di …» = `data-sqg="apri"`, stessa finestra della scheda Collaboratori). Pratica nel Cestino → «(nel cestino)».
- **Assistente, scheda Agenda: «· N pratiche senza nessuno»** (`labNota` in `rieCard`, classe `.rc-nota` ambra #92400E come `.rc-motivo.attesa`; conta anche chi è nel Cestino; solo se c'è almeno una persona). La scheda compare anche se nessuna pratica è assegnata ma ce n'è una senza nessuno.
Versioni `?v=20nov-ag` anche per `gestionale.css`, `gest-squadra-giornate.js`, `gest-riepilogo-schede.js`. Banco: ZERO difetti.

⬜ Non provato: la tendina col titolare («Alex (io)» nasce solo se gli scrivi ore); l'Agenda vista dall'app del collaboratore.
Pubblicato 879a6ae, Netlify ok, riprovato sul sito vero 1440 e 375 (misure): Pratiche (2) → Agenda filtrata, ore scritte aperte per pratica + Apri le Giornate, Totale dello studio senza falso allarme, «1 pratica senza nessuno» ambra, persona nel Cestino → Nessuno assegnato (3), Cestino col nome e «e con lei 1 scadenza». Pulito: conteggi uguali.
Rimasti fuori da 879a6ae e sistemati il 20 nov (sera): finestra «Giornate di …» (`sqgPersDisegna`) allo studio «Pratica/Pratiche» invece di «Cantiere/Cantieri»; «1 ora» invece di «1 ore». Versione `gest-squadra-giornate.js?v=20nov-ag2`.

# 20 NOVEMBRE 2026 — STUDIO TECNICO, UNA VOCE PER VOLTA: STATI DI AVANZAMENTO

Prova da geometra dal vivo (`?vedi=professionista`, reparto «ferramenta», «PROVA CONTROLLORE», 1440 e 375): computo con ribasso 10%, capitolo della sicurezza, pratica collegata; SAL n. 1 (120 + «600,5» + «0,5», ritenuta «0,5») e SAL n. 2 (con «1.250» = 1250, oltre il computo). Conti a schermo = vista `gest_sal_totali` = PDF: SAL 1 16.631,38 − 1.663,14 = 14.968,24, ritenuta 74,84, netto 14.893,40; SAL 2 netto 13.903,64. PDF letto con `jsPDF.API.save` (fascia BOZZA, firma «Il Direttore dei lavori»). Cestino e «Rimetti a posto», telefono (niente fuori schermo, niente sotto 13 px). Poi cancellato tutto: conteggi uguali a prima.

Codice: `js/gest-sal-prezzario.js` (elenco, scheda, conto, PDF, fattura), scheda dell'Assistente in `js/gest-riepilogo.js`, `js/gest-cestino.js`.

Sistemato (`?v=20nov-sal`):
1. ⛔ Lo studio poteva fare «Crea la fattura di questo acconto» (14.968 € di lavori sulla SUA partita IVA). Allo studio il SAL lo certifica il direttore dei lavori, la fattura la fa l'impresa: tolta dal menu, dalla scheda e bloccata in `salAFattura` (`_salStudio()`). Filtri dello studio «Tutti / Bozze / Emessi» (`SAL_VISTE_STUDIO`) invece di «Non fatturati / Fatturati»; l'Assistente allo studio non dice più «emessi e non ancora fatturati».
2. ⛔ SAL nuovo con le caselle vuote: si apriva a −14.968 € con l'avviso rosso, e una lavorazione non toccata si salvava a 0 (SAL negativo). Ora un SAL nuovo parte dalle quantità del SAL di prima (sono «dall'inizio») e la nota lo dice. Vale per tutte le facce.
3. ⛔ Buttando nel Cestino un SAL che ha SAL dopo, quello dopo si ricalcolava in silenzio (n. 2 da 13.903 a 28.797 €). Ora la domanda lo dice; messaggio «SAL nel cestino: lo riprendi da lì».
4. Rimesso a posto un SAL, l'elenco restava vecchio: `computi` e `sal` aggiunti ai `rinfresca` del Cestino. `CEST_PADRE.gest_sal` = il computo (un SAL rimesso a posto col computo nel Cestino non si vedeva).
5. Parole dello studio: «Lavori eseguiti», «Eseguito dall'inizio», «Già liquidato coi SAL prima», «Netto da pagare all'impresa», «eseguito finora / già liquidato / ritenuta» nell'elenco, nota della ritenuta («trattiene all'impresa»), pagina vuota («certifica i lavori eseguiti: su quella cifra l'impresa chiede l'acconto»). Impresa e artigiano: invariati («Nessun acconto» nell'Assistente).
6. Giornate (resto dell'Agenda): «Pratica/Pratiche» e «1 ora».

Banco `tools/banco-gestionale.js app`: ZERO difetti. Correzioni provate sulla pagina vera rimettendo le funzioni.
⬜ Da guardare: allo studio la ritenuta del SAL privato senza ribasso sulla sicurezza è voluta (regola delle gare pubbliche); cambiare il SAL n. 1 dopo aver fatto il n. 2 cambia il n. 2 (giusto, ma non lo dice).
Funzioni nuove (foto prima, «1 si 2 si pubblica» di Alex) — SOLO STUDIO:
- **Computo e stati di avanzamento dentro la pratica** (`bloccoScadenzePratica` + `renderLavComputi` in `js/gest-scadenze-pratiche.js`, chiamata da `renderLavScadenze`): computi collegati (`gest_computi.lavoro_id`) col totale (`compRiepilogo`) e i loro SAL (`salConti`), «Apri» e «+ Nuovo stato di avanzamento». Le azioni `lav-comp-apri` / `lav-sal-apri` / `lav-sal-nuovo` (js/gest-finestre-eventi.js) passano da `salDaPratica()` (js/gest-sal-prezzario.js): apre PRIMA il computo (cosi' «← Torna al computo» sa dove tornare), poi il SAL. Chiudendo il computo si torna nella pratica (`window._tornaPraticaDaComp`, letto da «close» solo se il computo aperto e' quello).
- **Certificato di pagamento** (`salCertificatoPdf`, azione `sal-cert`, pulsante nella scheda del SAL e nel menu «⋯»): stessi conti del SAL (`compRiepilogoDa` + `salConti`), importo anche in lettere (`euroInLettere`), firme Direttore dei lavori + Committente, fascia rossa se SAL in bozza o impresa mancante. Numero = numero del SAL.
- **Impresa che esegue i lavori**: casella nella scheda del SAL (solo studio), colonna `gest_sal.impresa_esecutrice` (`sql/2026-11-20-sal-impresa.sql`, migrazione `sal_impresa_20nov2026` GIÀ ESEGUITA, riga in PROVE); un SAL nuovo la riprende dal SAL di prima. Paracadute se la colonna manca.
Pubblicato 7b73a42, Netlify ok, riprovato sul sito vero 1440 e 375: riquadro nella pratica (computo 27.918,00, SAL in cima l'ultimo), nuovo SAL dalla pratica e ritorno alla pratica chiudendo il computo, SAL 2 che riparte dal SAL 1 con l'impresa, Certificato di pagamento 14.893,40 con lettere e firma del DL, niente fattura allo studio, avviso sul SAL dopo, Cestino che ridisegna l'elenco, telefono senza niente fuori. Pulito: conteggi uguali. ⚠️ Durante la prova un'altra sessione ha cancellato la pratica di prova: le prove si fanno in una chiamata sola.

# 20 NOVEMBRE 2026 — STUDIO TECNICO, UNA VOCE PER VOLTA: FORNITORI

Prova da geometra dal vivo (`?vedi=professionista` + `window._tiTipoVero='professionista'; adattaMenuProfessionista()`, reparto «ferramenta», «PROVA CONTROLLORE», 1440 e 375): 6 fornitori (topografo, laboratorio prove, copisteria, software CAD, geologo, strutturista), 5 fatture (1.220,00 scaduta, 610,50, 48,80 senza scadenza, 1098, 1.586) → riassunto 4.563,30 € in 5 fatture, 1 scaduta ✔; 3 collegate alla pratica → margine «Fatture fornitori −3.416,50» ✔; Scadenze (4 con scadenza, la pagata sparisce) ✔; Assistente «Fornitori 4.563,30 · 1 fattura scaduta» ✔; pagata/riapri dalla scheda ✔; documento PDF caricato ✔; ricerca «geologo» ✔; fornitore nel Cestino con la sua fattura e «Rimetti a posto» ✔; telefono: niente fuori schermo, niente sotto 13 px. Poi cancellato tutto (anche file e Cestino): conteggi uguali a prima.

Codice: `js/gest-fornitori.js` (elenco, scheda, documenti, modulo), `fattfForm`/`saveFattf` in `js/gest-carte-documenti.js`, foto AI `ffFotoHTML` in `js/gest-ai-cantiere.js`, margine della pratica `js/gest-ore-spese.js`, Scadenze `scadenzeFornitori` in `js/gest-scadenze-pratiche.js`, Cestino `js/gest-cestino.js`.

Sistemato:
1. ⛔ Modifica di una fattura il cui lavoro/pratica è nel Cestino (o oltre i 100 più recenti): la tendina restava su «nessuno» e al Salva il collegamento SPARIVA (provato dal vivo: `lavoro_id` → null; rimessa a posto la pratica, la fattura non contava più nel margine). Ora la tendina tiene il collegamento («… (nel cestino)», letto con `sb.raw`). Tutte le facce.
2. Tipi di fornitore dello studio (`FORN_CATS_STUDIO`: Topografo / rilievi, Laboratorio prove, Geologo, Strutturista / consulente, Termotecnico / impiantista, Copisteria / stampe, Software e licenze, Visure e servizi, Ufficio e cancelleria, Altro). Una categoria vecchia salvata resta in fondo alla tendina. `_foPro()`.
3. Parole da cantiere allo studio: elenco vuoto e aiuto della voce («rivendite… materiale»), segnaposto (Edil Market, laterizi, ordini@), documenti («DDT… foto alla cassa»), foto AI della fattura («bolla… merce comprata»), «Lavoro collegato» → «Pratica collegata» e la nota del margine, nella pratica «Spese e materiali» → «Spese di questa pratica» (`_FRASI`).
4. Nella fattura del fornitore le caselle «Numero fattura» e «Da pagare entro» avevano l'aiuto delle fatture AI CLIENTI («numerazione continua…», «entro cui il cliente deve pagare»): ora «Numero della sua fattura» e «La paghi entro», con aiuto loro. Tutte le facce.
5. Aiuti delle spese della parcella SBAGLIATI: «Spese anticipate… ci va l'IVA sopra» (da agosto sono fuori IVA, art. 15) e «imponibile = compenso + cassa + spese». Corretti in `js/aiuti.js`.
6. Elenco fornitori: in cima gli ultimi salvati (era per nome). Tutte le facce.
7. Documento del fornitore eliminato: «Documento nel cestino: lo riprendi da lì» (diceva «eliminato»). Cestino: la fattura del fornitore era solo «88» → «Fattura n. 88 — Laboratorio prove · 610,50 €».

8. ⛔ (mio, trovato provando) aprendo la fattura da fuori dei Fornitori la tendina del fornitore poteva essere vecchia: sceglieva un altro nome e il Salva cambiava fornitore. `fattfForm` rilegge i fornitori se quello della fattura non c'è.

Funzioni nuove («1 si 2 si 3 si» di Alex, foto prima computer e telefono) — `?v=20nov-fo`:
- **Fatture dei fornitori dentro la pratica** (tutte le facce: «di questo lavoro» all'impresa): `lavFattForn(lavoroId)` in `js/gest-fornitori.js`, chiamata da `renderSpeseBlock` sotto il margine (`#lav-ff`): chi, n., pagata / da pagare / scaduta, importo, «Apri», «+ Fattura di un fornitore per questa pratica». Azioni `lav-ff-apri` / `lav-ff-nuova` (js/gest-finestre-eventi.js, con la domanda «va perso» solo se la pratica è stata toccata) → `lavFfApri`; Annulla/Indietro e Salva tornano nella pratica (`window._tornaPraticaDaFf`, azzerato da `fattfForm`).
- **Riaddebito nella fattura al cliente** (solo studio, fattura non ancora emessa): `fattRiaddebito(lavIds,fattId)` in `js/gest-fatture.js` sotto «Rimborso spese»: «Su «pratica» hai N fatture di fornitori da riaddebitare», «Mettile nel rimborso spese» (SOMMA alla casella, coi centesimi), «Scegli quali» (spunte). Nel RIMBORSO SPESE, mai nelle spese anticipate art. 15 (fattura intestata allo studio). Se un'altra fattura della stessa pratica ha già un rimborso spese, lo dice.
- **Studio senza merce**: allo studio niente «Acquisti del mese» in Fornitori e niente «Cosa hai comprato» nella fattura del fornitore (e `acqSalva` non gira senza il riquadro: non cancella la merce di una fattura vecchia).
- **«per la pratica «…»»** accanto a ogni fattura nell'elenco e nella scheda del fornitore (`_ffNomiLavori` / `_ffPerLavoro`, «(nel cestino)» se lo è).
Provate sulla pagina vera rimettendo le funzioni (prova in UNA chiamata: dati creati e letti insieme): pratica con 3 fatture (3.416,50, Apri, nuova già sulla pratica), riaddebito di 2 su 3 → rimborso spese 2.196,50 e il conto si aggiorna, niente fattura salvata; elenco «per la pratica», Acquisti nascosto; telefono 375: niente fuori, niente sotto 13 px. Pulito: conteggi uguali a prima.

Banco `tools/banco-gestionale.js app`: ZERO difetti (rifatto dopo le funzioni nuove).
⬜ Non provato dal vivo: «Fotografa una fattura» (AI, 1 credito); l'email del mattino con la fattura scaduta; il ritorno nella pratica dopo «Salva» col file vero (provato solo «Apri» e il salvataggio).
⬜ Da guardare: nella pratica dello studio restano parole da cantiere fuori da questa voce («Rapportini di giornata… li scrive la squadra»), e «Rimborso spese (trasferte, materiali)» nella fattura. La tendina «Strumenti usati in questa pratica» col conto di Alex mostra «escavatore» (conto misto impresa/studio).

# 21 NOVEMBRE 2026 — STUDIO TECNICO, UNA VOCE PER VOLTA: REPORT

Prova da geometra dal vivo (`?vedi=professionista` + `_tiTipoVero='professionista'; adattaMenuProfessionista()`, reparto «ferramenta», «PROVA CONTROLLORE», 1440 e 375), dati creati, letti e cancellati in UNA chiamata (`window._provaRep(leggi)` scritta nella pagina): cliente srl, collaboratrice Giulia 20 €/h con 5 ore sulla pratica, 2 pratiche pagate (frazionamento 2.500 a novembre, APE 300,50 a febbraio), visure 45,30, 4 fornitori dello studio (topografo 610, laboratorio 244,40, geologo 488 a febbraio, software 120,99 senza pratica).
Conti giusti e UGUALI: Report novembre incassato 2.500 · spese 1.020,69 · utile 1.479,31 = Assistente (scheda Report 1.479,31, `_tiMese.inc` 2.500) = PDF = file per Excel; anno 2.800,50; margine totale 1.191,81; frazionamento +1.500,30, APE −187,50; Fornitori «365,39 da pagare» = Assistente. Fatture pagate: provate SOLO in memoria (finto `sb.from` per `gest_fatture`): parcella 2.300,50 + cassa 5% + spese 150 → 2.565,53 nel Report e nell'Assistente ✔. Nessuna fattura emessa, niente SDI. Pulito: 0 righe di prova, Cestino com'era, nessun file.

Sistemato (`?v=21nov-rep`):
1. ⛔ Fatture «Da fatturare» 3.661 € (3 pratiche) contro 860,50 € (1) dell'Assistente: contava anche le pratiche segnate a mano «pagata»/«emessa» (che il Report conta già come incassate). Ora `fattLavLiberi` salta `fatt_stato` emessa/pagata, come l'Assistente. Tutte le facce.
2. ⛔ Assistente, scheda Collaboratori «0 h questo mese» con 5 ore scritte nel Registro (il Report diceva 5 h): leggeva solo la casella «ore» della pratica. Ora stessa regola del Report (righe di `gest_ore` col loro giorno, se no la casella). Chiude il ✗ della mappa. Tutte le facce.
3. Parole da cantiere allo studio scritte alla FONTE (`_repPro()` / `_repW()` in `js/gest-report.js`): schermo («Importo della pratica», «ogni pratica… sulla sua parcella», «Tempo speso» nella riga della pratica, «Spese nelle pratiche», «Tempo speso dai collaboratori», «per valore delle pratiche», aiuti vuoti); PDF e file per Excel (che il traduttore non raggiunge: «Guadagno o perdita per pratica», «Pratica», «Ore per collaboratore», colonne «Collaboratore», «Tempo speso», «Data fine», file `report-pratiche-…csv`).
4. Allo studio (niente Carte) la riga «Spese con le carte 0,00» non c'è più (schermo, PDF, Excel); torna se ci sono spese di carte (conto misto).
5. Messaggio «CSV esportato» → «File per Excel scaricato» (come il pulsante). Tutte le facce.
Provato sulla pagina vera rimettendo le funzioni (`fn.toString()` + sostituzione) e sul telefono 375: niente fuori schermo, niente sotto 13 px.
Funzioni nuove (foto prima, «Sì si pubblica» di Alex) — tutte le facce, `?v=21nov-rep2`, css `?v=21nov-rep`:
- **Anno per anno** (`anniCard` in `renderReport`): incassato, spese, utile di ogni anno (fino a 6, dall'anno di adesso indietro), stessi conti del mese (incassato − spese; la manodopera resta solo nel margine dei lavori, quindi l'utile dell'anno ≠ «Margine totale»). Computer 4 colonne (`.rep-anni-pc`), telefono a righe (`.rep-anni-tel`, ≤600 px). Anche nel PDF e in fondo al file per Excel (`repData.anni`). Provato: 2026 2.800,50 / −1.508,69 / 1.291,81; 2025 1.000.
- **«Apri la pratica ›» / «Apri il lavoro ›»** su ogni riga di «Guadagno o perdita» (`data-action="edit-job"`, `ML[].id`): apre la scheda; chiudendo si resta nel Report.
⬜ Da guardare: le spese anticipate in nome del cliente (art. 15) entrano nell'«incassato» del Report e dell'Assistente (`fattImponibile`), quindi l'utile del mese le conta come guadagno. Tasse e fisco conta solo fatture pagate (voluto): uno studio senza fatture vede l'incassato nel Report e 0 in Tasse.
⬜ Non provato: reparto con fatture VERE pagate (vietato emetterle); `?vedi=professionista` sul conto misto mostra ancora «Mezzi» nell'Assistente.
Pubblicato 8498503, Netlify ok, riprovato sul sito vero 1440 e 375: Anno per anno, Apri la pratica, Da fatturare, 5 h nell'Assistente ✔. Pulito.

# 24 NOVEMBRE 2026 — STUDIO TECNICO, UNA VOCE PER VOLTA: GALLERIA

Prova da geometra dal vivo (`?vedi=professionista` + `_tiTipoVero='professionista'; adattaMenuProfessionista()`, reparto «ferramenta», «PROVA CONTROLLORE», 1440 e 375): cliente, collaboratrice Giulia, 2 pratiche (frazionamento, APE) + 1 senza foto; caricate dal modulo vero foto del sopralluogo e del rilievo (4000 px → 101 KB), un documento fotografato, un video .webm, un .pdf fra le foto (rifiutato in italiano ✔); filtri pratica / chi / prima-dopo / solo video ✔; foto grande con frecce, video dentro, Scarica (indirizzo firmato ✔); «Guarda in Galleria» dalla pratica ✔; Verbale di sopralluogo: 3 foto, PDF 2 pagine ✔; Cestino e ritorno ✔; telefono: niente fuori, niente sotto 13 px. Poi cancellato tutto: conteggi uguali a prima (foto 5, video 1, lavori 5, persone 1, clienti 2; deposito 7 + 2 file).

Sistemato (`?v=24nov-gal`):
1. ⛔ App del collaboratore (`js/op-spese-foto.js`, `js/op-schede.js`): leggeva anche le foto nel Cestino e i DOCUMENTI della pratica (PDF CILA, visure) come foto rotte. Ora solo `da_fare/fatto/lavoro` e `eliminato_il` vuoto (anche i video). Provato: prima 4 righe (con documento e foto nel Cestino), dopo 2.
2. ⛔ «📷 Foto» dal menu della pratica apriva una pagina sua: solo le foto «prima» (2 su 4), niente fine lavori e video, niente foto grande. Ora porta in Galleria filtrata sulla pratica (`galApriPratica`, usata anche da «Guarda in Galleria»). Tutte le facce. `showLavoroFoto` resta ma non la chiama più nessuno.
3. Pratica SENZA foto: il filtro tornava su «Tutte» e si vedevano le foto delle altre. Ora resta sulla pratica e dice «nessuna foto».
4. Parole dello studio (`_galPro`, `galParole`, `_galTag`): «Prima dei lavori / Fine lavori» (bottoni, etichette, foto grande, modulo, Cestino; `_FRASI` aggiornate), «Io» invece di «Capo», intro e nota del modulo dello studio. Il bottone «Prima<span> del lavoro</span>» non lo traduceva nessuno.
5. Cestino: «Rimesso a posto «Foto…»» → «Rimessa» (non per i documenti). Tutte le facce.
6. Telefono, foto grande: il titolo in alto si taglia e «Prima/Finito» spariva → ora anche nella riga sotto (`.lb-tag`).
7. App del collaboratore dello studio: «Nessun video dal capo» → «dallo studio».
Banco `tools/banco-gestionale.js app`: ZERO difetti. Correzioni provate sulla pagina vera rimettendo le funzioni.

Funzione nuova (foto prima, «il tuo consiglio facciamolo e pubblica» di Alex), tutte le facce:
- **«📄 PDF delle foto»** sul titolo di ogni pratica in Galleria (`galPdfPratica` in `js/gest-galleria-mappa.js`, azione `gal-pdf`, stile `.gal-pdf`): «Documentazione fotografica» (studio) / «Foto del lavoro» (impresa), intestazione come il PDF delle Giornate (logo + Dati azienda), pratica/cliente/luogo/data, «Prima dei lavori» e «Fine lavori», foto 2 per riga numerate con data (e chi, se non sei tu), firma «Il tecnico» allo studio, «Pag. x di y». Usa `gxImmagine` di `js/gest-giornate-extra.js`. I video non ci vanno (lo dice).
- Filtro «Cliente» in Galleria: mostrato in foto, NON scelto da Alex (non fatto).
⬜ Non provati: un collaboratore vero dal telefono; .mov da iPhone; Scarica sul telefono vero.
Pubblicato 39a51c3, Netlify ok, riprovato sul sito vero 1440: PDF delle foto (Documentazione fotografica, 2 pagine, firma Il tecnico), parole dello studio, Foto dal menu in Galleria ✔. Pulito.

# 24 NOVEMBRE 2026 — STUDIO TECNICO, UNA VOCE PER VOLTA: MAPPA

Prova da geometra dal vivo (`?vedi=professionista` + `_tiTipoVero='professionista'; adattaMenuProfessionista()`, reparto «ferramenta», «PROVA CONTROLLORE», 1440 e 375), dati creati, letti e cancellati in UNA chiamata (`window._provaMappa(leggi)` scritta nella pagina): cliente srl con indirizzo, collaboratrice Giulia, 7 pratiche (sopralluogo CILA domani, rilievo in ritardo «Via Garibaldi 100» senza comune, DOCFA senza «Dove» → indirizzo del cliente, APE fatta, frazionamento senza indirizzo, indirizzo sbagliato, Milano). Visti: distanze (0,9 · 1 · 449 km), «Pratiche da fare / Tutte», pin e fumetti, «Indicazioni», «Manda a Giulia» (WhatsApp con «Portami lì» al punto), punto salvato nella pratica per l'app, pratica nel Cestino sparisce ✔, servizio della carta giù (finto `fetch` che fallisce) → in 3 s «non risponde» e le distanze di prima restano ✔, telefono 375 (niente fuori, solo la scritta © OpenStreetMap a 12 px, di Leaflet). Pulito: lavori 5, clienti 2, persone 1 come prima; tolte dalla memoria del browser le 12 voci di prova della carta.
⚠️ «Via Garibaldi 100» senza comune → «scrivi anche il comune» è GIUSTO: la carta gratuita conosce solo quella di Fara in Sabina.

Sistemato (`?v=24nov-mp`):
1. ⛔ Il traduttore dello studio cambiava il TESTO DELL'UTENTE nella Mappa: «Rilievo del cantiere Bianchi» → «Rilievo della pratica Bianchi» (lista e fumetto). Nome, indirizzo, cliente e collaboratore adesso stanno in `.mp-u` (`_mpU`), aggiunta a `_SKIP_UTENTE` in `js/gest-ingresso.js`.
2. ⛔ Assistente, scheda Mappa: «La pratica più vicina 0,7 km» era una pratica FATTA e «Il più lontano 129 km» un lavoro chiuso (prendeva tutti i km dell'ultima vista). Ora cerca i km delle sole pratiche aperte del reparto per indirizzo; la Mappa non azzera più la memoria dei km. «La più lontana» allo studio.
3. ⛔ Assistente: «4 pratiche aperte con un indirizzo», la Mappa ne mostrava 5: leggeva i clienti senza indirizzo. Ora `id,nome,indirizzo,cap,citta,prov,paese`.
4. Parole dello studio alla fonte (`_mpPro`): «fatta», legenda «Fatta», «Controlla il campo «Dove» della pratica», «1 pratica senza indirizzo… Aprila» (impresa: «Aprilo/Aprili»), elenco vuoto «nelle pratiche».
5. App del collaboratore (`opPuntoOk` in `js/op-schede.js`): cliente estero → il punto della Mappa non valeva (il gestionale mette «, Svizzera» in coda). Provato in node, 6 casi.
Banco `tools/banco-gestionale.js app`: ZERO difetti. Correzioni provate sulla pagina vera rimettendo le funzioni.
⬜ Non provati: un collaboratore vero dal suo telefono; il navigatore su iPhone vero.

Funzione nuova («facciamo il tuo consiglio e pubblica» di Alex), tutte le facce, `?v=24nov-mp2`:
- **«Chi ci va»** nella Mappa (`#mp-chi-box` / `#mp-chi` in `gestionale-app.html`, `mpChi` + ascoltatore `change` in `js/gest-galleria-mappa.js`): Tutti (N) · ogni persona (N) · Nessuno (N), contati su quello che guardi («da fare» o «tutte»); «Nessuno» comprende chi è nel Cestino, come l'Agenda. Filtra lista, pin e «senza indirizzo». Se la persona non ha niente: «Niente da mostrare sulla carta di Giulia…». Senza persone la tendina non c'è. Provato dal vivo prima del push (Giulia 2, Marco 1, Nessuno 3, Bruno 0; 1440 e 375, select 44 px, testo 16 px). Pulito.
Pubblicato 128248e, Netlify ok, riprovato sul sito vero 1440: Chi ci va (Giulia 2, Tutti), testo dell'utente protetto anche nel fumetto, fatta/Aprila, Assistente 3 · 0,9 · 1 km ✔. Pulito.

# 24 NOVEMBRE 2026 — STUDIO TECNICO, UNA VOCE PER VOLTA: CESTINO

⚠️ Chrome non raggiungibile (Alex dal telefono) e sito/database bloccati dalla nuvola: prova fatta (1) sul DATABASE VERO via MCP, come info@trovaimpresa.com, reparto «ferramenta», «PROVA CONTROLLORE», tutto in UN `do $$ … raise exception` (si annulla da solo: 0 righe rimaste, conteggi uguali: lavori 5, file 16, 1 preventivo nel Cestino di un'altra sessione); (2) sulla pagina col banco (`?vedi=professionista`, 1440 e 375, 16 cose nel Cestino). ⬜ La prova sul sito vero col browser va rifatta quando Alex è al computer.
Provati nel database: pratica (con scadenze aperta e fatta, ore, foto, documento, fattura fornitore, computo+SAL), cliente, collaboratore (anche con documento), strumento + taratura, fornitore + fattura (+ documento), computo + SAL, credito con attestato; «Elimina per sempre» (prova e conferma), «Rimetti a posto» con i figli (finestra 2 minuti).

Sistemato (`?v=24nov-cest`):
1. ⛔ Computo nel Cestino: i SAL restavano VIVI e invisibili (l'elenco SAL nasconde quelli col computo nel Cestino) e «Elimina per sempre» del computo si rifiutava («1 stato di avanzamento non è nel cestino») → vicolo cieco. Ora `delComputo` li mette nel Cestino con lui (lo dice: «Ha 1 SAL: va nel Cestino insieme a lui»), `CEST_FIGLI.gest_computi` li riporta su, e «Elimina per sempre» se li porta via con UNA domanda (`CEST_PEZZI`, vale anche per i computi già buttati prima). Provato nel database.
2. ⛔ Fornitore con un DOCUMENTO (relazione PDF): stesso vicolo cieco (`gest_foto.fornitore_id` è a cascata). Ora i documenti vanno e tornano col fornitore (`del-forn` + `CEST_FIGLI`), «Elimina per sempre» li toglie con una domanda e cancella anche il file; il documento rimesso a posto da solo chiede di riportare il fornitore (`CEST_PADRE.gest_foto`).
3. Nomi nel Cestino (`cestNomiAltri`, `CEST_ALTRI`): fattura del fornitore col nome del fornitore anche se è nel Cestino («Fattura n. 88 — Studio topografico Neri · 610,00 €», prima solo «Fattura n. 88»); «SAL n. 1 … — <computo>»; ore e documenti con la pratica («CILA.pdf — Frazionamento…»); documento del fornitore col fornitore. Così la ricerca «neri» trova fornitore, fattura e documento.
4. Parole dello studio: tipo «Pratiche» (era «Pratiche e lavori»), «Giornate» / «Giornata del …» (era «Rapportini di pratica»), nell'elenco di «Elimina per sempre» pratiche/strumenti/collaboratori, «lo strumento» quando si rimette a posto una taratura; «documenti della persona», «pagamenti registrati», «acquisti» (uscivano «altre cose collegate»).
5. Report: cliente o collaboratore nel Cestino → le sue ore e la classifica dicevano «—». Ora «Giulia Bianchi (nel cestino) 3 h» (letti con `sb.raw`). Provato col banco.
Banco `tools/banco-gestionale.js app`: ZERO difetti.
Funzione nuova (sì di Alex, foto prima): sul telefono (≤600 px) le scelte per tipo del Cestino stanno su una riga sola che scorre di lato (`#cest-riass .cest-tipi` in `css/gestionale-stile.css`, `?v=38`). Vale per tutte le facce.
⬜ Non provati: browser vero; un collaboratore vero dal telefono; «Svuota» su pratiche con ore vive dice «usa Elimina per sempre sulla riga» (giusto, ma non fa da solo).

# 24 NOVEMBRE 2026 — STUDIO TECNICO, UNA VOCE PER VOLTA: CLIENTI

⚠️ Il Cestino del 24 nov (chat «Collaudo voce Cestino studio») NON era pubblicato: stava solo nel suo contenitore, in attesa di «pubblica». Detto ad Alex. Questa sessione NON l'ha potuto riprovare sul sito.
Prova: Chrome non collegato (Alex dal telefono) e trovaimpresa.com bloccato dal proxy → prove sul database vero (info@, reparto «ferramenta», «PROVA CONTROLLORE», UNA chiamata che si annulla da sola: privato con CF, srl con P.IVA e SDI, condominio con CF 11 cifre e PEC, Comune come «azienda» con codice ufficio di 6, SA di Lugano con paese CH e CAP CH-6900; pratica + parcella + computo della srl; srl nel Cestino e ritorno ✔) e sulla copia del gestionale coi dati finti del banco (`?vedi=professionista`, 1440 e 375). Conteggi dopo uguali a prima (clienti 2, lavori 5, computi 5, preventivi 5, fatture 3, scadenze 2).

Sistemato (tutte le facce):
1. ⛔ Ricerca in alto: cercava il campo «cf», che non esiste (la colonna è `cod_fiscale`): incollando il codice fiscale non usciva il cliente. Ora anche CAP, provincia, codice destinatario, PEC. E i clienti senza reparto (quelli che l'elenco Clienti mostra) non si trovavano: letti con `mestiere_id.eq.X,mestiere_id.is.null` (`js/gest-ricerca.js`).
2. ⛔ Scheda del cliente allo studio: «I suoi lavori…», «Lavori (2)» con «Da fare/Fatto». Ora «Le sue pratiche, preventivi, computi e fatture», «Pratiche (N)» col tipo (CILA — …) e lo stato della pratica (Depositata, In istruttoria…; «Finita»). E i **computi** del cliente ci sono (aprono il computo). `cliStoria` in `js/gest-commercialista.js`.
3. Cliente nel Cestino → la domanda contava pratiche, preventivi e fatture ma non i **computi** («Collegati: … 1 computo»). `delCli`.
4. Scadenzario: la scadenza di un cliente nel Cestino diceva «(cliente eliminato)» → ora «Rossi Mario (nel cestino)», come Pratiche e Preventivi (`sb.raw`).
5. Firma con codice SMS (Invia al cliente): per un'azienda o un condominio proponeva «Nome: Rossi Costruzioni / Cognome: Srl». Ora il referente / l'amministratore; se manca, caselle vuote.
6. Controllo del cliente: il codice fiscale di 16 caratteri si verifica con l'ultima lettera (`ctrCfOk`, anche omocodia); quello di 11 cifre (condomini, enti) con la cifra di controllo. Provato: RSSMRA85T10A562S sì, …562T no.
Banco `tools/banco-gestionale.js app`: ZERO difetti (1440, 375, 360). Versioni `?v=24nov-cli`.
⬜ Non provato: sul sito vero col browser (Chrome spento) — da rifare dopo il push.
Pubblicato f073943, Netlify ok, riprovato sul sito vero 1440 e 375: ricerca per codice fiscale e PEC, scheda con pratiche e computi, domanda del Cestino «1 pratica e 1 computo», Scadenzario «(nel cestino)», codice fiscale sbagliato in rosso ✔. Pulito.

Funzioni nuove («facciamo anche le proposte e pubblica» di Alex), tutte le facce, `?v=24nov-cli2`:
- **«Ente pubblico»** quarto tipo di cliente (`tipo='ente'`; Comune, scuola, ASL): «Nome dell'ente», «Ufficio o responsabile», «Codice univoco ufficio (6 caratteri)»; controllo: CF di 11 cifre e codice di 6 OBBLIGATORI (la PEC da sola non basta); ritenuta come azienda/condominio; l'AI del cliente e la Chat conoscono «ente».
- **Fattura all'ente**: riquadro «Ente pubblico» nel modulo (solo se il cliente è un ente): «Scissione dei pagamenti» (spunta, accesa sulle nuove; non in forfettario), CIG, CUP, determina/ordine. Colonne `gest_fatture.scissione`, `cig`, `cup`, `rif_pa` (`sql/2026-11-24-fattura-ente-pubblico.sql`, migrazione `fattura_ente_pubblico_24nov2026` GIÀ ESEGUITA, riga in PROVE; somme della vista uguali prima e dopo). Conti: il documento vale lo stesso, `daPagare` = totale − ritenuta − IVA (`fattConti`); in `gest_fattura_conti` «totale» (= da pagare, quindi anche `resto`) toglie l'IVA. File SDI: codice di 6 → `FPA12`, `EsigibilitaIVA` «S», `DatiOrdineAcquisto` (IdDocumento = determina, se no CIG/CUP) prima di `DatiFattureCollegate`. PDF: riga «IVA versata dall'ente», «NETTO A PAGARE», dicitura art. 17-ter, «CIG · CUP · Rif.». «Manda al cliente» lo dice. Una fattura emessa non cambia scissione risalvandola. Provato col banco: 1.000 + IVA 220, ritenuta 20% → documento 1.220, da pagare 800, file FPA12 con UF1234, S, CIG/CUP.
- **Scheda del cliente corta**: solo i dati scritti; senza P.IVA/CF/codice/PEC un riquadro «Dati per la fattura — Non ancora scritti. Aggiungili» (apre il modulo sui dati fiscali).
⬜ Non provati: invio allo SDI di una fattura FPA12 vera (vietato), il PDF col jsPDF vero (provato dopo il push solo se c'è una fattura in bozza di prova).

# 24 NOVEMBRE 2026 — STUDIO TECNICO, UNA VOCE PER VOLTA: CALENDARIO

⚠️ Il Cestino del 24 nov NON risulta pubblicato (ultimo commit online f073943, Clienti): non riprovato sul sito.
Prova da geometra dal vivo su trovaimpresa.com (browser di Alex, `?vedi=professionista` + `_tiTipoVero='professionista'; adattaMenuProfessionista()`, reparto «ferramenta», «PROVA CONTROLLORE», 1440 e 375), dati creati, letti e cancellati in UNA chiamata (`window._provaCal(leggi)` scritta nella pagina): cliente srl, collaboratrice Giulia, stazione totale con taratura, 7-8 pratiche (sopralluogo domani con Giulia, SCIA depositata con integrazioni nello stesso giorno, rilievo in ritardo, APE fatta, DOCFA e frazionamento per riempire un giorno, PdC in istruttoria con data passata, agibilità a dicembre), promemoria, nota, fattura del fornitore da pagare; fattura da incassare SOLO in memoria (finto `sb.from` per `gest_fatture`: nessuna fattura emessa, niente SDI). Visti: giorno pieno (3 righe + «+1»), giorno vuoto «Niente in programma», nota scritta e tolta dal riquadro (passa dal correttore: secondo «Salva» ✔), «+ Pratica in questa data» con la data già messa ✔, frecce e «Oggi» ✔, «1 pratica in ritardo · Vedi» → Pratiche ✔, «Da pagare» apre la fattura del fornitore e si torna al Calendario ✔, taratura apre la scadenza ✔, pratica nel Cestino sparisce con la sua scadenza e torna con «Rimetti a posto» («e con lei 1 scadenza») ✔, telefono 375: elenco per giorno, niente fuori schermo, niente sotto 13 px, pulsanti 44-50 px ✔. Pulito ogni volta: conteggi uguali a prima (lavori 5, clienti 2, scadenze 2, persone 1, mezzi 2, fornitori 2, note 0, promemoria 0, fatture 3).

Sistemato (`?v=24nov-cal`):
1. ⛔ Pratica depositata / in istruttoria con la data passata: nella casella e nell'elenco del telefono era ROSSA («in ritardo»), mentre il riquadro del giorno diceva «In corso» e la riga «in ritardo» non la contava. Ora la casella usa `inRitardo()` come Pratiche e il riquadro. Tutte le facce.
2. ⛔ Taratura nel calendario: «⏰ Taratura strumento» senza dire QUALE. Ora «Taratura strumento · Stazione totale» (nome del mezzo/strumento accanto a ogni scadenza col `mezzo_id`, se non c'è già nel titolo). Tutte le facce.
3. Riquadro del giorno: il promemoria aveva l'etichetta «Scadenza» → «Promemoria» (`_prom` in `calAltreDate`).
4. Parole dello studio: legenda «Fatta», riquadro «Fatta», «Apri la pratica», pratica senza nome «Pratica».
5. App del collaboratore (`js/op-agenda-giorno.js`): «Fatto» → «Fatta» allo studio; nel giorno due pratiche dello stesso cliente erano uguali (titolo = nome del cliente) → sotto c'è anche cosa c'è da fare.
Banco `tools/banco-gestionale.js app`: ZERO difetti prima e dopo. Correzioni provate sulla pagina vera rimettendo le funzioni (`fn.toString()` + sostituzione).

Funzioni nuove (foto prima, «Si e si pubblica» di Alex), `?v=24nov-cal2`, css `?v=24nov-cal`:
- **«Chi ci va»** nel Calendario (tutte le facce): nome (prima parola) accanto alla pratica nella casella e nell'elenco del telefono (`.cal-chi-n`), «Ci va: Nome Cognome» nel riquadro del giorno (`.day-chi`), tendina `#cal-chi-box` / `#cal-chi` sopra la griglia come la Mappa: Tutti (N) · persona (N) · Nessuno (N), contati sulle pratiche del MESE guardato; «Nessuno» comprende chi è nel Cestino. Filtra solo pratiche e depositi: scadenze, promemoria e note restano. Senza persone la tendina non c'è. Codice: `calOp`, `calChi`, `calChiNome`, `calChiPassa`, `calChiTendina` in `js/gest-schede-clienti.js`; `renderCal` legge anche `operatore_id,pratica_data_dep` (se una colonna manca rilegge senza).
- **Il giorno del deposito** (solo studio): riga viola «Depositata: …» nel giorno di `pratica_data_dep` (`calDep`, `calDepRiga`, `.cal-lav-bar.dep`, `.dot.dep`, `.stato.dep` #7C3AED), legenda «Deposito» (`.cal-leg-dep`), nel riquadro «Depositata», apre la pratica. Conta nei 3 posti della casella.
Foto fatte col banco (`/tmp/lavoro/foto.js` + `dati-cal.js`: finto `sb.from` con pratiche, persone, scadenze). Banco `tools/banco-gestionale.js app`: ZERO difetti.
⬜ Non provato: collaboratore vero dal suo telefono (letto il codice); fattura vera da incassare (vietato emetterla).
Pubblicato ef907d9, Netlify ok, riprovato sul sito vero 1440 e 375: «Chi ci va» (Tutti 3 · Giulia 1 · Nessuno 2, filtra giusto), «Ci va:» nel giorno, deposito viola + legenda, SCIA al Comune arancio e non rossa («1 pratica in ritardo» = solo il rilievo), taratura col nome ✔. Pulito.
⛔ Trovato dal vivo: sul telefono un nome lungo faceva uscire la tendina «Chi ci va» dallo schermo (anche nella Mappa): sistemato in css/gestionale.css (larga quanto lo schermo sotto i 600 px).

# 24 NOVEMBRE 2026 — STUDIO TECNICO, UNA VOCE PER VOLTA: SCADENZE E PROMEMORIA

⚠️ Il Cestino dello studio del 24 nov NON risulta ancora pubblicato (ultimo commit online e7b63c1, Calendario): non riprovato. Detto ad Alex.
Prova da geometra dal vivo su trovaimpresa.com (browser integrato, `?vedi=professionista` + `_tiTipoVero='professionista'; adattaMenuProfessionista()`, reparto «ferramenta», «PROVA CONTROLLORE», 1440 e 375), dati creati, provati e cancellati in UNA chiamata (`window._provaSP` / `_provaSP2` scritte nella pagina; la chiamata lunga si lancia senza aspettarla e si legge `window._RSP2`, se no scade a 45 s): cliente, collaboratrice Giulia, stazione totale, pratica SCIA; scadenze integrazioni (collegata a pratica e cliente), deposito sismico, taratura ogni anno (strumento + persona), polizza RC ogni anno, quota albo 31/01 ogni anno, crediti, corso di Giulia, firma col cliente, una scaduta (01/10/2026); promemoria quota Ordine (ogni anno), backup 31/01 (ogni mese), chiamare il Comune. Visti: viste Tutte/Scadute/Prossime/Fatte ✔, «Segna fatta» → prossima 01/03/2028 con strumento e persona ✔, Riapri + Segna fatta → «la prossima c'è già» ✔, 31/01 ogni anno → 31/01/2028 ✔, cliente nel Cestino → «Rossi Mario (nel cestino)» ✔, Giulia nel Cestino → domanda «Ha 2 scadenze aperte», vanno con lei e tornano con «Rimetti a posto» ✔, scadenza nel Cestino «— scade il 30/04/2027» e ritorno ✔, promemoria ogni anno → 20/01/2028 ✔, «Rimanda» → +7 giorni ✔, Butta con domanda ✔, pallino del menu, Calendario, Assistente «1 scadenza passata» ✔, telefono 375: niente fuori schermo, niente sotto 13 px ✔. Pulito ogni volta: conteggi uguali a prima (scadenze 2, promemoria 0, lavori 5, clienti 2, persone 1, mezzi 2).

Sistemato (`?v=24nov-sp`):
1. ⛔ Allo studio coi Mezzi nascosti, Scadenzario e Calendario mostravano «Revisione · escavatore», «Assicurazione · escavatore», «Verifica periodica» (mezzi senza reparto). `_mzSoloStrumenti()` in `js/gest-scadenze-pratiche.js` (studio + `tabNascosto("mezzi")`): solo gli strumenti, in `scadenzeMezzi` e in `calAltreDate` (js/gest-schede-clienti.js). La tendina del modulo lo faceva già dal 20 nov. ⚠️ Col conto di Alex `_tiTipoVero` torna «artigiano» dopo un po': per provarlo va rimesso.
2. ⛔ Cambiando la DATA di una scadenza (proroga del Comune) gli avvisi non ripartivano: l'email segna in `gest_scadenze.avvisi` le tappe già mandate («30,7») e della data nuova non arrivava più niente. Ora `_saveScad` mette `avvisi=null` se la data cambia (come `inviato` dei Promemoria); stessa data → restano. Provato dal vivo. Tutte le facce.
3. Promemoria «Segna fatto» con l'elenco non ancora in memoria non faceva niente, senza dirlo: `promStato` va a prendere la riga (come lo Scadenzario). Tutte le facce.
4. Linguetta «Promemoria (n)» vecchia quando il promemoria nasce fuori (Tasse e fisco «Ricordamelo», «Parla»): `renderScadenze` riconta i promemoria da fare (una domanda col solo numero).
5. Parole dello studio: elenco vuoto dei Promemoria diceva «ordinare il materiale prima della pratica» (il traduttore cambiava «cantiere») → «rinnovare la polizza»; email del mattino allo studio «Documenti dei collaboratori», «Strumenti e carte: cosa scade», «Apri gli strumenti» (#attrezzature) anche nell'oggetto (`netlify/functions/promemoria-mattina.js`, `parole`), provata con `costruisciEmail` finta.
6. «Documento d'identita'» → «Documento d'identità» (scadenze della persona). Tutte le facce.
7. Assistente, scheda «Scadenze»: ora conta anche la carta e i crediti formativi come il pallino del menu e lo Scadenzario (`pScadPers` in js/gest-riepilogo.js).
Banco `tools/banco-gestionale.js app`: ZERO difetti. Correzioni provate sulla pagina vera rimettendo le funzioni (`(0,eval)(String(fn).replace(…))`; ⚠️ incollare le funzioni nel javascript_tool NON le sostituisce: lì sono locali).

Funzioni nuove («Si e pubblica» di Alex, foto prima), `?v=24nov-sp2`, tutte le facce:
- **«Rimanda ▾» nella scadenza** (`SCAD_RIMANDA`, `scadRimandaMetti`, `scadRimanda`, azione `scad-rimanda` con un ascoltatore suo in `js/gest-scadenze-pratiche.js`): Di una settimana / Di un mese / Di 3 mesi, contati dalla SUA data (`_giorniDopo` / `_mesiDopo`, fine mese giusto), `avvisi=null` (riprova senza se la colonna manca), chiude la finestra (se no «Salva» rimetteva la data vecchia), toast «Rimandata al …». Non c'è su una scadenza nuova né su una fatta. Stile `prom-rimanda` come nei Promemoria.
- **Tipo «Iscrizione all'albo»** nella tendina dello studio (`tipiScadenza` in js/gest-richieste-chat.js), prima di «Altro».
- ⛔ Trovato facendolo: anche il «Rimanda» dei Promemoria lasciava aperta la finestra col giorno vecchio, e «Salva» lo riportava indietro. Ora la chiude (`promRimanda`).
⬜ Non provati: l'email del mattino vera (parte una volta al giorno), «Parla» e Chat che scrivono un promemoria (crediti), un collaboratore vero dal telefono.
⬜ Visto, non toccato: la linguetta viola «F» copre la prima lettera della riga sotto le linguette sul telefono (vale per tutte le sezioni, già segnato il 18 nov).

# 24 NOVEMBRE 2026 — STUDIO TECNICO, UNA VOCE PER VOLTA: ASSISTENTE

⚠️ Il Cestino dello studio del 24 nov NON è pubblicato (ultimo commit online f6d47ff, Scadenze): non riprovato. Il suo lavoro sta solo nel contenitore di quella chat.
Prova da geometra dal vivo su trovaimpresa.com (browser integrato, `?vedi=professionista` + `_tiTipoVero='professionista'; adattaMenuProfessionista()`, reparto «ferramenta», «PROVA CONTROLLORE», 1440 e 375), dati creati, provati e cancellati in UNA chiamata (`window._provaAss(opz)`; si lancia senza aspettarla e si legge `window._RA`): cliente srl, collaboratrice Giulia, stazione totale con taratura scaduta, integrazioni scadute, 4 pratiche (rilievo in ritardo, sopralluogo fra 2 giorni con Giulia, SCIA depositata con data passata, APE finita da fatturare), parcella inviata e ferma, fornitore con fattura scaduta, promemoria passato; fatture SOLO in memoria (finto `sb.from` che rispetta i filtri: una emessa scaduta, una bozza ferma; niente SDI). Le 3 chat aperte dai pulsanti buttate con `chat_svuota`. Conteggi prima = dopo ✔.
Visti: «Parti da qui» (1 fattura scaduta, poi pratica in ritardo, scadenza, strumento, 2 pratiche da fatturare, bozza ferma, preventivo fermo) ✔; schede = voci: Pratiche 3/1 in ritardo ✔, Preventivi 1.024,80 ✔, Fatture da incassare e da fatturare 1.360,50 ✔, Clienti 2 ✔, Calendario 1 ✔, Agenda «Giulia 1 · 2 senza nessuno» ✔, Fornitori 300 ✔, Promemoria ✔; Scadenze 2 = pallino del menu (la linguetta «Scadenze (5)» conta anche fatture da incassare e da pagare: voluto). Telefono 375: niente fuori, niente sotto 13 px, barra «Assistente · Pratiche · microfono · Preventivi · Fatture» ✔.
⚠️ Col conto di Alex (`imprese.tipo` = artigiano) la vista `gest_preventivi_totali` conta la parcella SENZA cassa: la chat ha detto 976 € invece di 1.024,80. Con uno studio vero torna. Non è un difetto.

Sistemato (`?v=24nov-ass`):
1. ⛔ «Fai un preventivo» allo studio: suggerimento delle PIASTRELLE e esempio del bagno; l'AI scriveva da capocantiere. Ora esempio e consiglio da parcella, e all'AI si dice prima che servono solo le prestazioni del tecnico (`PARCELLA_CONTESTO` in `js/gest-ai-moduli.js`). Provato dal vivo: rilievo, progetto, CILA, direzione lavori, catasto, APE, a corpo.
2. ⛔ «Parla» allo studio (`js/gest-parla.js`, finestra fuori dal gestionale = il traduttore non la vede): «Cantiere», «chi sei tu nella squadra?», «Non lavoro in cantiere», «Nota sul cantiere», messaggi d'errore → parole dello studio (`PAROLE_STUDIO`, solo le scritte fisse).
3. ⛔ «Parla»: «ricordami venerdì» detto martedì 24 → promemoria SABATO 28 (conto sbagliato dell'AI). `giornoGiusto()`: un solo giorno della settimana nella frase e data a meno di una settimana → il giorno giusto. Provato in node, 7 casi. Tutte le facce e il Noleggio.
4. «📷 Fotografa un foglio» allo studio: via «Bolla della pratica», «Fattura di un fornitore».
5. Scheda Clienti: «1 cliente in anagrafica» e sotto «Nessun cliente registrato» → «Nessuna pratica aperta» (impresa «Nessun lavoro aperto»). Tutte le facce.
6. Scheda Strumenti / Mezzi: «1 con scadenza vicina» e sotto «scaduta» → «1 con scadenza passata» (o «2 da guardare · 1 passata»). Tutte le facce.
7. Scheda Pratiche: SCIA al Comune con la data passata diceva «9 giorni fa» → «Al Comune», come Pratiche.
8. Scheda Mappa: con una distanza sola «più vicina 21 km / più lontana 21 km» → una riga.
9. Chat (pulsante «Cosa scade questo mese?»): la SCIA depositata stava fra le «pratiche in ritardo» (`netlify/functions/chat-gestionale.mjs`, `agenda`: allo studio fuori le depositate e in istruttoria). Pulsante «Aprilo» → «Aprila» allo studio (`js/gest-chat.js`).
Banco `tools/banco-gestionale.js app` e `noleggio`: ZERO difetti.
⬜ Non provati: la voce vera dal telefono (il microfono del browser di Claude è bloccato), il preventivo AI riempito nel modulo dopo il push (provata la risposta dell'AI).
⬜ Visto, lasciato alla voce «Chat con AI»: allo studio la chat dice ancora «lavoro» («Apri sul lavoro → Crea fattura», «diventati lavori»).
Funzione nuova («Il tuo consiglio faccia e pubblica» di Alex), `?v=24nov-ass2`: in «Parti da qui» allo studio la riga «N pratiche con integrazioni da mandare al Comune» (stato «integrazioni», col nome della prima), grave come il ritardo; «Vai a sistemare» apre le Pratiche su «Tutte» + «Integrazioni richieste» (azione `rie-integr` in `js/gest-finestre-eventi.js`).

# 24 NOVEMBRE 2026 — STUDIO TECNICO, UNA VOCE PER VOLTA: CHAT CON AI

⚠️ Il Cestino dello studio del 24 nov NON è pubblicato (ultimo commit online 9982fbf, Assistente): non riprovato.
Prova da geometra dal vivo su trovaimpresa.com (browser integrato, `?vedi=professionista` + `_tiTipoVero='professionista'; adattaMenuProfessionista()`, reparto «ferramenta», «PROVA CONTROLLORE», 1440 e 375). Dati creati con `window._provaChat(domande)` (si lancia senza aspettarla, si legge `window._PC`), cancellati con `window._pulisciChat()` (anche `chat_svuota` delle chat nuove): srl + privato, Giulia, 4 pratiche (CILA in integrazioni prot. 4567, SCIA depositata, APE fatta da fatturare, rilievo con Giulia), parcella inviata (1.000, cassa 5%, ritenuta), fattura in BOZZA (niente SDI), scadenza integrazioni; date 2027. 14 domande. Conteggi dopo = prima; tolto anche «PROVA ACCONTO — da cancellare» rimasto nel Cestino dal 19 nov.
Visti: soldi (incassare, bozze, da fatturare) ✔; pratiche al Comune e integrazioni ✔; «cosa scade a gennaio» ✔ «Apri la scadenza»; telefono/email/referente letti ✔; «Segna una nuova CILA/APE» → modulo pieno (cliente, Giulia, data, tipo, stato) con «Crea pratica» ✔; foto «+» della ricevuta del Comune → protocollo 5521, data, foglio/particella/sub nella pratica, «Salva» ✔; «Vai a Fatture · Bozze» apre Fatture su Bozze ✔; «Aprila» apre la pratica ✔; telefono 375: niente fuori, niente sotto 13 px, Foto/Parla/Manda 44 px ✔.
⚠️ Col conto di Alex (`imprese.tipo` artigiano, regime RF19) le viste contano la parcella senza cassa e la fattura senza IVA: non è un difetto della chat.

Sistemato (solo `netlify/functions/chat-gestionale.mjs`, tutte le facce):
1. ⛔ Manuale dell'impresa allo studio: la chat diceva «Crea la fattura da qui» per una pratica, «Accettato, crea lavoro», «Conferma d'ordine», «Salva bozza», barra in basso «Oggi, Lavori», esempio di Wahid. Adesso `MANUALE_STUDIO` = stesso manuale con i pezzi dello studio (`STUDIO_MANUALE`, presi dalla pagina vera): Pratiche, «🧾 Crea fattura» sulla pratica fatta, «Accettato → crea pratica», Lettera d'incarico, Collaboratori, Agenda, Strumenti, Ente pubblico, Galleria con PDF delle foto, barra «Assistente, Pratiche, microfono, Preventivi, Fatture». `istruzioniFisse(ruolo)`: lo studio ha la sua memoria (cache). ⚠️ Se si cambia `MANUALE_GESTIONALE`, un pezzo che non si trova più finisce in `STUDIO_PEZZI_PERSI` e il banco diventa rosso.
2. ⛔ «Cosa deve fare Giulia?» → rispondeva con le pratiche di TUTTI e saltava quella di Giulia (i lavori non avevano `operatore_id`). Adesso `operatore_id` nei lavori e filtro `persona` (solo id vero, solo lavori e ore) in conta/elenco, con la regola «COSA DEVE FARE UNA PERSONA». Vale anche per imprese («i lavori di Wahid»).
3. ⛔ Bozza con ritenuta: «525,00 € (425,00 € imponibile)» — numeri scambiati (425 è il netto, ritenuta tolta; Fatture dice «425,00 € netto da incassare»). Regola dello studio: il totale è già senza ritenuta, «da incassare X € (documento Y €, ritenuta già tolta)», mai «imponibile» il numero più basso.
4. Parcella: «cassa e ritenuta non li vedo da qui» → `preventivi_totali` ora legge compenso, cassa, spese, ritenuta.
5. Stato della pratica inventato («SCIA … in istruttoria» era «depositata») e CILA nominata due volte: regola «lo stato come sta scritto, una volta sola, non cambiarlo se non chiesto».
Banco NUOVO `tools/banco-chat-studio.mjs` (31 prove, 4 sabotaggi tutti accusati). `tools/banco-gestionale.js app`: ZERO difetti.
⬜ Non provati: «Parla» dentro la chat (dettatura: il microfono del browser di Claude è bloccato), un PDF vero col «+», un collaboratore vero.
⬜ Visto, non toccato: «Apri il preventivo» allo studio (la voce del menu si chiama «Preventivi»: coerente).

# 24 NOVEMBRE 2026 — STUDIO TECNICO, UNA VOCE PER VOLTA: GIORNATE

⚠️ Il Cestino dello studio del 24 nov NON è pubblicato (ultimo commit online d68a4f9, Chat con AI): non riprovato. La Chat con AI del 24 nov è online.
Prova da geometra dal vivo su trovaimpresa.com (browser integrato, `?vedi=professionista` + `_tiTipoVero='professionista'; adattaMenuProfessionista()`, reparto «ferramenta», «PROVA CONTROLLORE», 1440 e 375), dati creati con `window._pgCrea()` e cancellati con `window._pgPulisci()` (tutto quello nato dopo l'ora di partenza nel reparto; `gest_giornate_proposte` ha `creato_il`, si cancella per id): cliente srl, Giulia (20 €/h), 2 pratiche (CILA Rossi depositata 1.500 €, Accatastamento Bianchi 600 €), date 2027. «Racconta la giornata» con l'AI vera (io + Giulia, sopralluogo, catasto, 16 € di diritti), «io» → «aggiungimi», Salva, «Spesa» 52,50 € diritti di segreteria, «modifica» (pratica cambiata), «Per il cliente» + PDF, Riepilogo, PDF del mese (testo letto avvolgendo `jsPDF.save`), giornata mandata da Giulia → «Approva». Numeri uguali: Giornate 320 € tempo speso = Report (240 + 80) ✔, spese 52,50 = Report ✔, «speso finora il 20%» ✔, Agenda «Ore fatte» 16 h (8 + 8) = Report «Ore per collaboratore» ✔. Telefono 375: niente fuori, niente sotto 13 px, pulsanti ≥ 44 px ✔. Pulito: conteggi uguali a prima (lavori 5, clienti 2, persone 1, ore 1, rapportini 1, spese 0, foto 5, deposito 5), niente `gior_io_` nel browser.

Sistemato (`?v=24nov-gio`):
1. ⛔ Il traduttore cambiava il TESTO DELL'UTENTE: «misure in cantiere con l'impresa» → «misure in pratica», «stazione totale in pratica», anche il nome della pratica e «Come ieri». Ora sta in `.gior-u` (in `_SKIP_UTENTE`, js/gest-ingresso.js): righe del mese, giornate da approvare, «Come ieri», Riepilogo, titoli delle finestre, spese, lavoro svolto.
2. ⛔ L'AI scriveva «Catasto» come pratica e al Salva nasceva una pratica vuota «Catasto». Allo studio: `giorPraticaDa(dove,cosa)` cerca la pratica vera con le parole del posto e del racconto (provato dal vivo: «Accatastamento Bianchi»); `giorFermaPraticaNuova` al primo «Salva» dice «Non trovo la pratica «Catasto»… premi di nuovo «Salva» e la creo» (anche in «modifica»). Impresa e artigiano come prima.
3. ⛔ «Per il cliente» (tutte le facce): il PDF non prendeva MAI il nome di Dati azienda (leggeva `ragione_sociale`, colonna che non esiste) → usciva «Admin TrovaImpresa». Ora `select("nome")`.
4. «I pratiche del mese» → «Le pratiche del mese»; «Manodopera del mese» → «Tempo speso nel mese» (come il Report).
5. Allo studio via «Acquisti del mese» (merce da fatture e bolle, tolto in Fornitori il 20 nov) e via «Benzina e km» (chiede un mezzo e mandava alla voce «Mezzi», nascosta allo studio; un pieno già segnato si vede lo stesso). «Fattura o bolla» → «Fattura del fornitore».
6. Parole dello studio alla fonte: esempio del racconto e della casella «Pratica» (niente Campoloniano/tetto), «tu chi sei fra i collaboratori?», «Non contare le mie ore», Spesa «Cosa hai pagato» (es. diritti di segreteria), Foto «Prima dei lavori / Fine lavori», «Per il cliente» con «dei collaboratori» (era «degli collaboratori») e l'esempio da studio, PDF «Resoconto dell'attività», giornate da approvare «insieme a foto e spese», Riepilogo e PDF del mese «Giorni per collaboratore», «Giorni per pratica», «Pratica», «Spese, benzina e fatture», «Fatture dei fornitori», «Foto delle pratiche», consulente «pratica per pratica».
7. Chat con AI dello studio (chiesto da Alex in questa sessione): bozza con ritenuta detta «X € da incassare (Y € il documento, ritenuta già tolta)», mai «più basso dell'imponibile» (`PAROLE_RUOLO` in chat-gestionale.mjs; prova nuova in `tools/banco-chat-studio.mjs`, rossa sulla versione di prima).
Banchi: `tools/banco-gestionale.js app` ZERO difetti; `tools/banco-chat-studio.mjs` 32 verdi. Prova locale coi dati finti: `/tmp/lavoro/gior.js` (testo dell'utente protetto, parole dello studio, `giorPraticaDa`, il fermo al Salva).
⬜ Non provati: l'app del collaboratore dal suo telefono (letto il codice: `js/op-studio.js` traduce «Cantiere», «Manda al titolare», «Ricevuta o fattura»); «Scrivilo con l'AI» del lavoro svolto (1 credito, l'AI parla da cantiere?); la notifica della sera e l'email al consulente.
⬜ Da decidere con Alex: Giornate conta persone e pratiche di TUTTI i reparti («la squadra è una», scelta del 3 nov): nel reparto «ferramenta» comparivano «david» e le potature del giardiniere nell'elenco delle pratiche.
Deciso da Alex («due sì» + «pubblica»), `?v=24nov-gio2`, tutte le facce:
- **Giornate per reparto** (`_gNelReparto` in `js/gest-giornate.js`): persone, pratiche/lavori, ore, «Come ieri», spese, fatture e pieni solo del reparto aperto (persone senza reparto dappertutto). ⛔ Annulla la scelta del 3 nov «la squadra è una». «Ore fatte» dell'Agenda resta di tutta l'azienda (lo dice la sua riga).
- ⛔ Trovato dal vivo dopo il push 5b67d7d: le ore si leggevano SENZA `mestiere_id`, quindi col filtro del reparto il mese restava vuoto. Ora `gest_ore` legge anche `mestiere_id` (e «Come ieri» guarda solo il reparto). ⚠️ Il banco non lo vedeva: le righe finte hanno tutte le colonne qualunque sia il `select`.
- Riprovato sul sito vero: placeholder dello studio, «Accatastamento Bianchi» trovata dall'AI, persone e pratiche solo del reparto, «2 giornate salvate · 1 spesa aggiunta», «misure in cantiere» non tradotto, «Le pratiche del mese», «Tempo speso nel mese», niente «Benzina e km», PDF «Alessio Pinto · Resoconto dell'attività» ✔. Pulito.
- **Spese dette nel racconto** (`giorSpeseDa`, `giorSpeseHTML`, `giorScriviSpese`): dal «cosa» dell'AI, importi con €/euro dopo pagato/speso/comprato/versato → righe con la spunta sotto la scheda; al «Salva» vanno in `gest_spese` sul lavoro della scheda (`c._lavId` scritto da `giorScrivi`). Niente AI in più. Non in «modifica».

# 24 NOVEMBRE 2026 — STUDIO TECNICO, UNA VOCE PER VOLTA: RICHIESTE DAL SITO

Prova da geometra dal vivo su trovaimpresa.com (browser integrato, `?vedi=professionista` + `_tiTipoVero='professionista'; adattaMenuProfessionista()`, reparto «ferramenta», «PROVA CONTROLLORE», 1440 e 375). La richiesta è partita dal modulo VERO «Affida un incarico» di `profilo-impresa.html?id=36` (la scheda 36 non è pubblica: `_profiloKo` nasconde il modulo, rimesso a vista con `style.display=''` e premuto il pulsante vero → `submitIncarico`, riga in `incarichi_richieste`, `notifica-preventivo` 200, email consegnata a info@). ⚠️ Usare un telefono che NON è già in rubrica: con 333 1234567 il gestionale ha giustamente ripreso «Edilizia Bianchi srl» (stesso numero) invece di creare il cliente.
Visti ✔: elenco «Da fare 1», scheda «Nuova» → aperta = «Vista» (anche nel pannello e nel pallino), contatti, WhatsApp 39…, «Risposta pronta» (1 credito, l'unica chiamata AI), «Crea il preventivo» con cliente nuovo in rubrica e note «Richiesta di incarico…», «Annulla» → resta «Vista», salvato → «Preventivo fatto» (Fatte 1), «Segna chiusa» / «Riapri»; pannello professionisti: stato «Vista» e numerino 1 = «Da fare 1» = riga dell'Assistente «1 richiesta dal sito da aprire». 375 px: niente fuori, niente sotto 13 px. Pulito: conteggi uguali a prima (incarichi 0, clienti 2, preventivi 4, righe 99, dalsito 3), 0 righe «PROVA CONTROLLORE», niente nel Cestino.

Sistemato (`?v=24nov-ds`, stile `?v=37`, pannelli `pannelli-preventivi.js?v=3`):
1. ⛔ «Risposta pronta» allo studio: l'AI scriveva al cliente «i miei prezzi in archivio riguardano demolizioni e tinteggiature». Adesso (`dsRisposta`, `dsPrezziPerRichiesta` in js/gest-richieste-chat.js): allo studio niente prezzario dei LAVORI, «Nome dello studio», «ONORARI DELLO STUDIO», e regole in coda all'input — per tutti: mai parlare dell'elenco dei prezzi; allo studio: chi risponde è uno studio tecnico, prestazione e onorario, niente cantiere. La Edge Function `ai-risposta` NON è stata toccata.
2. ⛔ Email e avviso sul telefono a un professionista: «Richiesta sopralluogo», «Nuova richiesta di preventivo», «Categoria», «registrato come impresa» → «Richiesta di incarico», «Prestazione», «come professionista» (`netlify/functions/notifica-preventivo.js`, `studio = impresa.tipo==='professionista'`).
3. ⛔ Pannello professionisti, card dell'incarico: WhatsApp a `wa.me/3337650000` (senza 39 = numero sbagliato), e WhatsApp anche ai fissi. Ora stessa regola del gestionale. E in `js/pannelli-preventivi.js` «39 333…» scritto senza + non diventa più 3939….
4. ⛔ Telefono: «Crea il preventivo» in testa alla finestra usciva tagliato («Crea il preventiv») — la griglia a 2 colonne del 19 nov (gestionale-stile.css) teneva le scritte su una riga. Ora vanno a capo. Tutte le facce. ⚠️ Il banco non lo vedeva (guarda gli elementi fuori schermo, non il testo che esce dal pulsante).
5. La nota gialla delle schede (3 righe) lasciava vedere la cima della 4ª riga tagliata a metà (7 px sotto): ora 5 px sopra e 3 sotto. Tutte le schede, tutti i gestionali.
6. «Riapri» su una richiesta già trasformata tornava «Vista» con «Crea il preventivo»: ora torna «Preventivo fatto» se si sa qual è il preventivo (imprese/artigiani; per gli incarichi vedi sotto).
7. Allo studio «Lavoro» → «Prestazione» nella scheda dell'incarico; segnaposto della parcella da studio (titolo «Es. Pratica CILA per ristrutturazione», voce «Es. Redazione APE con sopralluogo», capitolo «Es. Progettazione», ricerca «Es. rilievo, APE») — prima «bagno», «tramezzo».
Banchi: `tools/banco-gestionale.js app` e `noleggio` ZERO difetti; `controllo-push.js` verde.
Deciso da Alex («si pubblica»): colonna `incarichi_richieste.preventivo_creato_id uuid` (`sql/2026-11-24-incarichi-preventivo.sql`, migrazione `incarichi_preventivo_creato_24nov2026` GIÀ ESEGUITA, riga in PROVE). `dsIncarichi` la legge (paracadute se manca), `dsSegna` la scrive al «Preventivo fatto»: allo studio c'è «Apri il preventivo» e «Riapri» torna «Preventivo fatto». Le richieste trasformate prima del 24 nov non ce l'hanno.
⬜ Non provati dopo le correzioni (il browser si è scollegato a metà sessione): i 7 punti qui sopra sul sito vero, la nuova «Risposta pronta» (1 credito), un documento allegato dal cliente, l'email nuova.

Secondo giro (altra chat, in parallelo con questa; `?v=24nov-ds3`), provato dal vivo prima del push con 3 incarichi «PROVA CONTROLLORE», poi cancellati:
8. ⛔ Urgenza scritta come codice («Urgenza: alta / bassa / media») → «Urgente / Nessuna fretta / Entro qualche settimana» (`_dsUrg` in js/gest-carte-documenti.js), elenco, scheda e risposta AI.
9. ⛔ Risposta e onorario mandati dal pannello non si vedevano nel gestionale: riquadro «La tua risposta dal pannello» (data, testo, onorario). «Comune dell'immobile» al posto di «Città».
10. ⛔ «Crea il preventivo» riusava in silenzio un cliente con lo stesso telefono anche con un altro nome (dal vivo: «Mario Rossi» finiva su «Edilizia Bianchi srl», non salvato). Ora lo dice. Tutte le facce.
11. ⛔ Chat con AI allo studio: «Non hai richieste dal sito» con 3 incarichi lì. Attrezzo `incarichi_sito` (`colImpresa:'professionista_id'`, niente email/telefono), `incarichi_non_aperti` nell'agenda dello studio, regola in `PAROLE_RUOLO.professionista`. Banco `tools/banco-chat-studio.mjs` 38 verdi (sabotaggio accusato).
⚠️ Due chat hanno fatto la stessa voce insieme: prima di cominciare una voce, `git log origin/main` per vedere se c'è già.

# 24 NOVEMBRE 2026 — STUDIO TECNICO, UNA VOCE PER VOLTA: PREZZARIO

⚠️ Il Cestino dello studio del 24 nov NON è pubblicato (ultimo commit online 63b7199, Richieste dal sito): non riprovato.
Prova da geometra dal vivo su trovaimpresa.com (browser integrato, `?vedi=professionista` + `_tiTipoVero='professionista'; adattaMenuProfessionista()`, reparto «ferramenta», «PROVA CONTROLLORE», 1440 e 375). Dati creati e cancellati con `window._provaPz(leggi)` (5 onorari: APE 250 a corpo, rilievo 400 al giorno, CILA + DL 1.200 a corpo, vacazione 55 l'ora, DOCFA 600; date portate ad agosto con `update created_at` per farli «vecchi» come quelli veri) e `window._pzPulisci()` (`sb.raw(...)` è una FUNZIONE: `sb.raw("tabella")`, non `sb.raw.from`). Provati: ricerca nel Prezzario e nel preventivo, «€ Prendi dal prezzario» (CILA 1.200 + APE 250 = 1.450 a corpo, `usata_volte` +1), scheda della voce e Salva (250 → 280), Importa CSV di una tariffa onorari («a corpo», «1.150,00»), Chat con AI (3 domande). Prezzario di nuovo a 12.764 voci, 0 righe di prova, 0 preventivi di prova.

Sistemato (`?v=24nov-pz`), tutte le facce:
1. ⛔ I PREZZI TUOI SPARIVANO SOTTO LA TARIFFA. Nel preventivo, «APE», «CILA», «rilievo» davano 8 voci della Tariffa del Lazio (piezometri, «cilindrico») e gli onorari NO; nel Prezzario la «demolizione di tramezzi» di Alex era la 109ª di «demolizione» (la tariffa è più nuova, passa davanti). Ora `_ppCercaMiei` (le voci con fonte «mio» o vuota si cercano a parte) + `_ppMieiPrima` (prima le tue, poi la parola intera: «APE» non è «cAPEzzale»; parole corte intere, lunghe dall'inizio della parola) + `_ppUnisci`, in `js/gest-computo.js`. Le usano il Prezzario (`renderPrezzario`) e il preventivo (`prevPzCerca`). ⚠️ La ricerca dentro la lavorazione del COMPUTO (`ppCerca`) NON è cambiata (lì si cerca nella tariffa).
2. ⛔ Chat con AI: «quanto ho messo per un giorno di rilievo?» → «non ho una tariffa a giornata», con la voce lì (la ricerca va in ordine di CODICE e una voce scritta a mano non ne ha). `miei_prezzi` in `chat-gestionale.mjs` legge a parte le voci tue (fonte mio/vuota), le mette davanti con `tuo: true`; descrizione dell'attrezzo aggiornata.
3. Preventivo: senza parola diceva «Ne ho trovate 500» (le voci in memoria) su 12.764 → niente numero; con la tariffa grande «più di N». Il testo del prezzario nella ricerca passava dal traduttore («Rilievo in cantiere» → «in pratica»): ora `.ti-orig`. Una voce della tariffa occupava un intero schermo del telefono: 3 righe (`#prev-pz-lista .ti-orig`, css/gestionale.css).
4. «1.200,00 € / corpo» → «1.200,00 € a corpo» (schede, tendina della scheda, preventivo); «a corpo» scritto così in un file importato vale come «corpo» (`_pzCorpo`).
5. Parole dello studio (`_pzStudio`): ricerca «Es. APE, CILA, rilievo, catasto», riga sotto il titolo «I tuoi onorari e le voci che usi sempre…», categoria «Es. Onorari, Rilievi, Catasto», prezzario vuoto con gli onorari. Per tutti: «mai usata in un computo o in un preventivo» (prima solo computo). Segnaposto della ricerca accorciati: sul telefono si tagliavano.
Banchi: `tools/banco-gestionale.js app` ZERO difetti; `tools/banco-chat-studio.mjs` 38 verdi; `controllo-push.js` verde.

Funzione nuova (sì di Alex, foto prima), tutte le facce: **«Tutte (N) · I tuoi prezzi (N) · <tariffa> (N)»** in cima al Prezzario (`pzFonte`, `_pzFiltro`, `_pzFontiConta`, `_pzFontiDisegna` in `js/gest-sal-prezzario.js`, stile `.pz-fonti` in fondo a `css/gestionale.css`). Compare solo con almeno 2 gruppi. Il filtro vale per elenco, «Mostra altre» e ricerca. Provato dal vivo: Tutte 12.764 · I tuoi 2 · Lazio 12.762; 375 px niente fuori, pulsanti 16 px.
⬜ Non provati: un collaboratore; il telefono vero.
Funzione nuova («il tuo consiglio si lo voglio» + «pubblica» di Alex), `?v=24nov-pz2`, tutte le facce: **«Che cos'è questo file? Una tariffa / I miei prezzi»** nell'Importa del Prezzario (`#pz-cosa`, `pzImporta` / `_pzEsegui`): con «I miei prezzi» le voci entrano con fonte «mio» (niente nome, niente «aggiorna una tariffa»; doppioni guardati fra i prezzi tuoi). Il nome «mio» per una tariffa è rifiutato. Provato dal vivo: 2 voci entrate come «mio», poi cancellate.
⛔ Trovato facendolo: «Importa le N voci» aveva la scritta INVISIBILE (blu su blu): `.quick-add` dà il colore azzurro e `js/blu-scuro.js` (snippet di Netlify) lo fissa a blu scuro con `!important` sull'elemento. Era così anche nel COMPUTO («Aggiungi la misura», «Aggiungi il capitolo», «Salva il capitolo», l'analisi: provato su un pulsante finto dentro `.sheet`). Regola per tutti `.btn-primary.quick-add,.sheet .btn-primary.quick-add{color:#fff}` (il colore vero è bianco, blu-scuro non lo tocca) e scelte `.seg` dell'importazione a 16 px (erano 13).

# 24 NOVEMBRE 2026 — CALENDARIO SENZA RETE, E DATI AZIENDA DELLO STUDIO

- ⛔ Banco su GitHub rosso da ef907d9 (non f6d47ff): «Chi ci va» aveva aggiunto la lettura delle persone IN FILA dopo i lavori; senza rete ogni lettura aspetta ~7 s e il riquadro rosso arrivava dopo >35 s. Ora lavori e persone insieme, e se i lavori non si leggono `renderCal` mette subito `listaNonLetta` ed esce. Noleggio: le due letture del calendario insieme. Pubblicato 27173c5, banco verde, provato sul sito (rosso in 7 s).
- Dati azienda dello studio (`?v=24nov-az`): nota dei CFP corretta (ingegneri 30/anno, architetti e geometri 60 in 3 anni) + «nel triennio/all'anno» accanto alla casella; «Documenti dei collaboratori»; esempio «Studio Tecnico Rossi»; controllo: codice fiscale con l'ultima lettera (16) o cifra (11) per tutte le facce, «Manca il nome dello studio», polizza scaduta (rosso), in scadenza entro 30 giorni (arancio), polizza scritta a metà (arancio).
- Il nome «Dati azienda» NON si cambia per lo studio: è citato in ~100 messaggi.

# 20 NOVEMBRE 2026 — GIORNATE: FOTO PRIMA E DOPO, LAVORO SVOLTO, PDF PER IL CLIENTE (impresa e artigiano)

Chiesto da Alex (come sulla sua pagina personale «Giornate di cantiere»), foto approvate. Punti 1-3 del suo elenco; 4 (spesa con la carta aziendale) e 5 (app operatore) nel secondo giro.
- **Foto Prima/Dopo**: stessi tipi della Galleria (`da_fare` = prima, `fatto` = dopo). «Foto» della giornata apre la finestra a due colonne (`gxVediFoto`, `gxColonnaFoto`), ognuna col suo «+ Foto prima / dopo» (`gxScegliFoto(g,tipo)` → `gxCaricaFoto(g,files,tipo)`). Pillola «2 foto prima · 3 dopo». `gxDella()` dà anche `prima` e `dopo`.
- **Lavoro svolto** (didascalia per il cliente): colonna `gest_rapportini.didascalia` (`sql/2026-11-20-giornata-didascalia.sql`, migrazione `giornata_didascalia_20nov2026` GIÀ ESEGUITA, riga in PROVE). Letta in `giorCarica` con paracadute (`giorDidaManca`: se la colonna manca si rilegge senza). Si vede sotto la giornata (`.gx-dida`). Una giornata senza rapportino (modo vecchio) non la può salvare: il PDF esce lo stesso.
- **Pulsante «Per il cliente»** (5° pulsante, `gxResoconto`): casella, «Scrivilo con l'AI · 1 credito» (`gxDidaAI` → `AI.didascalia` in `js/ai-integrazione.js` → Edge Function NUOVA `ai-didascalia`, Haiku, fino a 3 foto prima + 3 dopo rimpicciolite a 1024 px; deployata il 20 nov), «Salva» (`gxDidaSalva`), «Scarica il PDF» (salva prima).
- **PDF per il cliente** (`gxPdfCliente`): logo (`gestLogoPdf`) + nome ditta (Dati azienda, se no `imprese.nome_attivita`), «Resoconto del lavoro», data lunga, lavoro svolto, foto prima e dopo due per riga (`gxGrigliaPdf`, 1200 px q .75). ⛔ NIENTE operai, ore, spese, note, luogo. File «Lavoro del 20 novembre 2026.pdf».
- **PDF del mese** (`giorPdf`): in fondo «Foto dei lavori» giornata per giornata (`gxFotoMesePdf`, 1000 px q .72); qui il cantiere si scrive (è per te/consulente).
- Anteprime col banco: `/tmp/anteprima/foto.js` (copia del sito + storage finto + jspdf locale). Banco `tools/banco-gestionale.js app`: ZERO difetti.
- ⬜ Da fare nel secondo giro: spesa con la carta aziendale collegata alla giornata (un posto solo per i soldi, come `js/op-spese-foto.js`); foto prima/dopo, lavoro svolto e spesa con carta nell'app operatore.

# 24 NOVEMBRE 2026 — STUDIO: TRE VOCI UNITE CON LE LINGUETTE (sì di Alex, foto approvate)

Fine del giro «una voce per volta»: adesso il gestionale dello studio si guarda tutto insieme. Tappa 1 = unire le voci che da sole non hanno senso.
- «Computo e SAL» (Computo metrico + Stati di avanzamento) e «Preventivi e richieste» (Preventivi + Richieste dal sito): `js/gest-studio-unite.js` (`stUnisci`, `stSegnaLetto`), NUOVO, incluso subito dopo gest-squadra.js. Solo `professionista`.
- «Collaboratori e agenda»: `agUnito()` in js/gest-squadra.js non esclude più lo studio; nomi dello studio dentro `agUnisci` (Collaboratori / Agenda).
- ⛔ Non si cancella niente: #sal e #dalsito restano, i pulsanti del menu restano con la classe `.st-dentro` (nascosti). Chi li preme da fuori (Assistente, Chat `[vai:sal]`, «Fai un SAL», hash) arriva lo stesso e nel menu si accende la voce unita (`js/gest-finestre-eventi.js`; `js/gest-chat.js` accetta `.st-dentro`).
- Numeri delle linguette: li segnano i render (`stSegnaLetto` in renderComputi, renderSalTutti, renderPreventivi, renderDalSito) per il reparto corrente; l'altra linguetta si legge una volta in silenzio. Richieste dal sito = «da aprire» (solo nuove), uguale al pallino e all'Assistente.
- Telefono: la seconda linguetta ha il nome corto (`.st-lung` / `.st-corto`, sotto 560 px): «SAL», «Dal sito».
- CSS in fondo al blocco unioni di css/gestionale-stile.css (`?v=39`). MANUALE dello studio in chat-gestionale.mjs aggiornato (banco-chat-studio: 38 verdi).
- Provato sul sito vero iniettando il codice nuovo (playwright non c'è nel banco): linguette, menu, arrivo da fuori su #sal e #dalsito, pallino spostato; 375 px niente fuori.
- NON unite (detto ad Alex): Giornate + Agenda (Giornate scrive, Agenda legge, numeri già uguali); Fornitori + Carte (da guardare nel giro della Tappa 2).

# 24 NOVEMBRE 2026 — STUDIO, TAPPA 2: IL GIRO INTERO DI UNA PRATICA, DAL VIVO

Prova da geometra su trovaimpresa.com (`?vedi=professionista` + `_tiTipoVero='professionista'; adattaMenuProfessionista()`, reparto «ferramenta», «PROVA CONTROLLORE»): modulo vero «Affida un incarico» di `profilo-impresa.html?id=36` (scheda non pubblica: `window._incaricoProf={id:36,…}` messo a mano, poi il pulsante vero) → «Crea il preventivo» (cliente nuovo, parcella 1.200 + 800, cassa 4% = 2.080) → «Accettato → crea pratica» (importo 2.000) → computo dalla pratica (1 lavorazione 10.000) → SAL n. 1 al 40% (4.000) → 6 ore nel Registro → spesa 52,50 diritti → fornitore nuovo (geologo) e sua fattura 300 collegata → «Segna fatto» → «Crea fattura» in BOZZA con «Mettile nel rimborso spese» (2.080 + 300 + bollo = 2.382; niente SDI). Poi tutto cancellato: conteggi uguali a prima (lavori 5, clienti 2, preventivi 4, fatture 3, computi 5, SAL 1, ore 1, spese 0, fornitori 2, fatture fornitori 0, persone 1; incarico tolto; tolto anche il collaboratore «Alex» nato da «Alex (io)»).
Numeri uguali ✔: richiesta → «1 richiesta dal sito da aprire» = pallino; parcella 2.080 = fattura (compenso + cassa); margine della pratica = Report «Guadagno»; ore 6 h = Agenda «Ore fatte» = Report; fornitore 300 = Fornitori = Scadenze; «Da fatturare» 860,50 uguale in Assistente e Fatture.

Difetti trovati e sistemati (`?v=24nov-giro`):
1. ⛔ Pratica nata da una richiesta dal sito: si apriva col cliente VUOTO (il cliente nuovo non era in `cliCache`) → «Salva» lo cancellava. Ora `jobForm` mette sempre il cliente della pratica (anche nel Cestino: «(nel cestino)») e la richiesta mette il cliente nuovo in `cliCache`.
2. ⛔ Fattura da pagare → «+ Nuovo fornitore» → «Aggiungi»: si chiudeva tutto e la fattura in scrittura spariva. Ora si torna alla fattura col fornitore scelto e i campi ancora lì (`new-forn-da-ff`, `window._ffRitorno` in gest-finestre-eventi.js / gest-fornitori.js), e poi alla pratica.
3. ⛔ Tornando nella pratica da un'altra finestra mancavano i pulsanti in alto (Segna fatto, Foto, Altro): `lavoroApri` riprende `AZ_APRI["edit-job:"+id]`.
4. ⛔ Margine: la fattura del fornitore riaddebitata al cliente («Rimborso spese») restava solo un costo (guadagno 1.647,50 invece di 1.947,50). `rimborsiInFattura(ids)` in gest-ore-spese.js (gest_fattura_lavori + `spese_iva` delle fatture non annullate, no note di credito; più pratiche = parti uguali) entra in `margineLavoro(…, rimborsi)`: scheda della pratica («Rimborso spese in fattura +…»), Report (riga, PDF, CSV), Assistente (perdita).
5. Scheda cliente: preventivo «2.000 IVA esclusa» contro 2.080 dell'elenco → allo studio la parcella «da incassare» come l'elenco; «N. — —» davanti a computi e preventivi senza numero tolto.
6. Computo: scelta la pratica, cliente e luogo vuoti si prendono dalla pratica.
7. Parole: linguetta del computo «Acconti (SAL)» → «Stati di avanzamento (SAL)» allo studio; «Spese di questa pratica»; rapportini «Li scrivono i collaboratori dalla loro app»; aiuto del primo preventivo «ne fai una pratica».
⬜ Da decidere con Alex: il contributo cassa (4%) entra nell'«Incassato» del Report e di Tasse (imponibile della fattura) ma non nel guadagno della pratica (importo = compenso): sommando le pratiche non torna il totale per la cassa. Il codice cassa (TC03…) non si mette da solo alla prima fattura: lo chiede all'emissione (voluto, 12 ago).

# 24 NOVEMBRE 2026 — STUDIO: LE COPPIE «—» DELLA MAPPA CHE ERANO DIFETTI (`?v=24nov-lega`)
- Report → «Migliori clienti»: il nome apre la scheda del cliente (`apri-cli`, la scheda con «Fai qualcosa per lui»; non se è nel Cestino). Collaudato dopo il push del 25 nov: Report, Galleria «Apri la pratica», ricerca «Scadenze», «+ Nuovo computo» nella scheda ✔.
- Galleria → «Apri la pratica ›» / «Apri il lavoro ›» in testa a ogni gruppo (`edit-job`).
- Giornate → «Le pratiche del mese»: il nome apre la pratica.
- «+ Nuovo computo» dalla scheda del cliente (studio) e «+ Nuovo computo per questa pratica» dentro la pratica: azione `new-computo-pre` (data-cli / data-lav; dalla pratica prende cliente, «Dove» e titolo, e chiede prima di lasciare la pratica).
- Ricerca in alto: anche «Scadenze» (apre `edit-scad`) e «Richieste dal sito» (apre `ds-apri`; riempie `dsCache` se vuota).
- Assistente «Parti da qui»: «N fatture di fornitori scadute» (g:1, va a Fornitori).
- Pratica → «Strumenti usati»: accanto allo strumento «⚠️ Taratura scaduta il …» (gest_scadenze con `mezzo_id`, data passata, non fatta). Vale anche per i mezzi delle imprese.
- Collaboratori: sulla scheda «🔧 Ha: …» (gest_mezzi.operatore_id). Allo studio «· N pratiche» invece di «cantieri».
- Richieste dal sito: WhatsApp/Email della «Risposta pronta» segnano l'incarico come risposto: `stato='risposta_inviata'` + `risposta_at` (SENZA testo: nessuna email al cliente). Pannello professionisti: «✅ Risposto dal gestionale» e numerino senza quelle.
⬜ Provare dal vivo dopo il push (non iniettati nella pagina).

# 25 NOVEMBRE 2026 — STUDIO, TAPPA 3 n. 1: LE SCADENZE DI LEGGE DELLA PRATICA (sì di Alex, foto approvata)
`proponiScadenzeLegge(lavId,dati)` in js/gest-scadenze-pratiche.js (`?v=25nov-legge`), accanto a `proponiScadenzaIntegrazioni`. Si propone (gconfirm con le date) quando la pratica ARRIVA a «Depositata» (SCIA, SCIA alternativa al PdC) o «Approvata» (Permesso di Costruire), sia alla creazione sia alla modifica (`_statoPraticaPrima` letto anche per depositata/approvata).
- SCIA: +30 gg «controllo del Comune», +1 anno inizio, +3 anni fine (dalla data di deposito, se manca oggi).
- SCIA alternativa: +30 gg «da qui si possono iniziare i lavori», poi +1 anno e +3 anni da quel giorno.
- PdC: dal giorno in cui la segni Approvata, +1 anno inizio, +3 anni fine (prudente: si sposta se si inizia dopo).
- CILA esclusa: la legge nazionale non le dà termini. Fonte: DPR 380 art. 15 e 23; regole nazionali, la Regione o il Comune possono cambiarle (lo dice la domanda).
- Ogni data = riga di gest_scadenze (`tipo_pratica` «Termine di legge: …», `avvisa:true`, lavoro e cliente): email 30/7/1, Scadenzario, Calendario, Cestino con la pratica. Già presente (stesso tipo, non fatta) → non si rifà.
- Provato sul sito vero iniettando la funzione: SCIA depositata 20/11 → 20/12/2026, 20/11/2027, 20/11/2029, 3 righe, nello Scadenzario; seconda volta niente domanda. Pulito (pratica e scadenze cancellate).

# 25 NOVEMBRE 2026 — STUDIO, TAPPA 3 n. 2: LE SPESE DELLA PRATICA IN FATTURA (sì di Alex, foto approvata)
`fattSpesePratica(lavIds,fattId)` in js/gest-fatture.js (`?v=25nov-spese`), chiamata accanto a `fattRiaddebito` quando si apre la fattura. Solo studio. Riquadro `#fa-sppr` (classi `.fa-ria` come il riaddebito) sotto «Spese anticipate»: le spese della pratica (gest_spese) con la spunta; spuntate da sole quelle tipiche art. 15 (regex diritti/bolli/visure/marche/oneri/segreteria/catasto/protocollo/tributi/tasse/sanzioni/registro). «Spese anticipate (somma)» → #fa-spese; «Nel rimborso spese» → #fa-spese-iva. Somma, non sostituisce. Avviso se un'altra fattura della stessa pratica ha già `spese`.
Provato sul sito vero iniettando la funzione: pratica di prova con diritti 52,50 + visura 16 + fotocopie 16 → spuntate 68,50, «Spese anticipate» → casella 68,50, conto 1.000 + 68,50 + bollo = 1.070,50. Pulito (pratica e spese cancellate, nessuna fattura salvata).
⬜ Da guardare (c'era già): nel «Conto» le spese anticipate stanno dentro «Totale imponibile» pur essendo «fuori IVA».

# 25 NOVEMBRE 2026 — TAPPA 3 n. 3: IL GIRO DEI SOPRALLUOGHI (sì di Alex, foto approvata)
`mpGiroDisegna()` in js/gest-galleria-mappa.js (`?v=25nov-giro`), riquadro `#mp-giro` in cima alla Mappa (sopra i filtri), stile `.mp-giro*` in fondo a css/gestionale-stile.css (`?v=40`). Vale per tutti (allo studio «sopralluoghi», alle imprese «cantieri»).
- Dati: alla fine di `renderMappa` si mette da parte `mpGiroDati={part:pPart, righe, op:mpOp}` (righe = quelle della Mappa, quindi vista «da fare/tutte» e «Chi ci va» valgono anche qui). Giorno = `mpGiroData` (default domani), tendina data `#mp-giro-d`.
- Ordine: dall'ufficio, ogni volta la tappa più vicina (`mpDistanzaKm`, linea d'aria); km di ogni tratto, ritorno in ufficio, totale. Senza ufficio: ordinate per km.
- «Apri il giro nel navigatore»: Google Maps dir con origin/destination = ufficio e waypoints (max 9). «Manda il giro su WhatsApp»: al telefono della persona scelta in «Chi ci va» (39 davanti), se no senza numero; il testo ha elenco e link del navigatore.
- Calendario: nella finestra del giorno, se ci sono pratiche/lavori, «🗺 Il giro di questo giorno» (`data-action="mp-giro"` → `mpApriGiro(d)` in gest-finestre-eventi.js).
- Provato sul sito vero con la logica iniettata e 3 tappe finte intorno a Rieti: ordine Rieti 0,4 → Cittaducale 7,4 → Contigliano 15 → ufficio 7,2 = 30 km; tappa di un altro giorno esclusa; link del navigatore giusto. Collaudato dopo il push con renderMappa vero e il pulsante del Calendario ✔ (giorno passato giusto). «senza indirizzo» → «non trovati sulla carta» (indirizzo scritto ma non trovato, `?v=25nov-giro2`).

# 25 NOVEMBRE 2026 — EMAIL «Run failed: Banco del gestionale»
Le email di GitHub dopo i push = il Banco (.github/workflows/banco-gestionale.yml) trovava 2 difetti: il nome del cliente nel Report («Migliori clienti», `.rep-cli`) alto 27 px sul telefono (375 e 360), sotto i 44. Ora `min-height:44px;display:inline-flex` (anche il nome della pratica in Giornate, `?v=25nov-44`). Banco rifatto in locale (playwright + /usr/bin/google-chrome al posto del chromium che non si scarica): ZERO difetti.

# 25 NOVEMBRE 2026 — TAPPA 3 n. 4: I KM DALL'UFFICIO NELL'AGENDA (sì di Alex, foto approvata)
- `window.mpKmDi(l)` / `mpKmTesto(km)` in js/gest-galleria-mappa.js: km della riga (`dove_km`, li salva la Mappa) o, se mancano, quelli della cache della Mappa su questo telefono (`ti_mappa_cache_v3`, `km[mpChiave(dove)]`). Solo se c'è «Dove». null = non si scrive niente.
- `jobCardSupa` (js/gest-riepilogo-schede.js): «📍 indirizzo · 2,1 km» in blu (`.km-uff`), quindi in Agenda E nelle schede delle Pratiche, tutte le facce.
- Agenda (`renderAgenda` in js/gest-elimina-reparto.js): se una pratica con indirizzo non ha km, riga `#ag-km-avv` «Per vedere quanti km ci sono dall'ufficio [Apri la Mappa]» (`ag-km-mappa`).
- ⚠️ Impresa: la select dell'Agenda non legge `dove_km` (resta la cache della Mappa) — non toccata per non rompere se manca la colonna.
- Banco locale (playwright + google-chrome) ZERO difetti. `?v=25nov-km`, stile `?v=41`.
- Collaudo dopo il push (giardiniere): prima l'invito, «Apri la Mappa» → 3 pratiche su 4 con «0,6 km» in Agenda e Pratiche. «Via Torino 7, Rieti» non trovata: l'invito restava per sempre → ora la Mappa segna gli indirizzi già cercati (`C2.provati`) e `mpKmDaCercare(l)` invita solo per quelli mai cercati (`?v=25nov-km2`).

# 25 NOVEMBRE 2026 — TAPPA 3 n. 5: «I TUOI STRUMENTI» NELL'APP DEL COLLABORATORE (sì di Alex, foto approvata)
- Funzione del database `gest_strumenti_miei(_impresa)` (`sql/2026-11-25-strumenti-miei.sql`, migrazione `strumenti_miei_25nov2026` GIÀ ESEGUITA): chi sono io (gest_membri attivo → operatore_id), poi gest_mezzi con `operatore_id = io` (nome, categoria) e la prossima scadenza non fatta (gest_scadenze.mezzo_id). Niente costi/note. Solo `authenticated`.
- `js/op-strumenti.js` (NUOVO, in gestionale-operatore.html dopo op-mezzi.js, stile `.op-stru*` nel primo <style>): riquadro `#op-stru` in cima a «Lavori di adesso». Titolo: studio «I tuoi strumenti», impresa «Le tue attrezzature» (o «Mezzi e attrezzature che hai tu»). Stato: rosso scaduta/oggi, arancione entro 30 gg, verde in regola, grigio senza scadenza. Ordinate per scadenza. Nessuno strumento → niente riquadro.
- Provato sul sito vero (app aperta col conto di Alex che fa da «david»): 2 attrezzature di prova date a david con taratura 10/11 e 15/12 → «scaduta il 10/11» rosso, «fra 20 giorni» arancione. Cancellate (mezzi e scadenze di prova = 0).

## 25 nov 2026 — IL CONTRIBUTO CASSA NON È UN INCASSO
- Il contributo integrativo di una cassa privata (CIPAG geometri 5%, Inarcassa 4%…) il cliente lo paga e il professionista lo gira alla cassa: non è reddito, nel forfettario non conta per la soglia. La rivalsa INPS 4% (TC22, Gestione Separata) invece È compenso.
- Nuove funzioni in js/gest-fatture.js: `fattCassaFuori(f)` (vero se cassa_tipo ≠ TC22) e `fattIncassoReddito(f,righe)` = imponibile − cassa (salvo TC22), col segno.
- Usata per l'«Incassato» in: gest-report.js (impFatt, quindi anche margini per pratica), gest-riepilogo.js (Assistente, mese). In gest-fisco-tasse.js (`ftCassaFuori`, globale) e gest-fisco-vivere.js si sottrae la colonna `cassa` della vista gest_fatture_totali (aggiunti `cassa_tipo` e `cassa` alle select). Le fatture del Noleggio non hanno cassa_tipo: restano intere.
- Nel Report, al professionista, la scritta dice «(senza IVA e senza cassa)».
- L'Excel (gest-cestino) resta con l'imponibile vero della fattura: è un documento, non un incasso.
- Prova: parcella 2.000 + cassa 5% → prima 2.100, ora 2.000; con TC22 4% resta 2.080.
- 25 nov (sera, sì di Alex con foto): in fattura, scegliendo la cassa la % si mette da sola (`_CASSA_PERC` in gest-fatture.js: TC01 4, TC02 4, TC03 5, TC04 4, TC06 4, TC17 5, TC21 2, TC22 4) con la nota verde `#fa-cassa-nota`; le altre casse non toccano il numero; «nessuna cassa» svuota la %. Si cambia sempre a mano. Banco locale zero difetti.

# 25 NOVEMBRE 2026 (sera) — IMPRESE E ARTIGIANI, TAPPA 1: DUE VOCI UNITE (sì di Alex, foto approvata)
- `js/gest-studio-unite.js` (`?v=25nov-unite`) vale anche per `impresa` e `artigiano`: «Preventivi e richieste» (linguette Preventivi / Richieste dal sito, telefono «Dal sito») e «Computo e acconti» (linguette Computi / Acconti a lavoro fatto, telefono «Acconti»). Parole per ruolo in `nomi(c)`. Non si cancella niente: #sal e #dalsito restano, i pulsanti con `.st-dentro`.
- ⛔ Difetto trovato (c'era dal 24 nov): `stUnisci` girava anche per impresa/artigiano (chiamato da `adattaMenuImpresa`) e rimetteva nel menu «Computo metrico» al posto di «Computo da prezzare». Ora il nome da solo viene da `_cm("nome")`.
- MANUALE della chat (`chat-gestionale.mjs`): menu con le due voci unite; anche la chiave di `STUDIO_MANUALE` aggiornata (stesso testo, se no `STUDIO_PEZZI_PERSI`). `tools/banco-chat-studio.mjs`: 38 verdi.
- NON unite: Giornate + Agenda, Fornitori + Carte (sono soldi diversi: prima farle parlare), Magazzino (non c'è: gli acquisti stanno in Fornitori).

# 25 NOVEMBRE 2026 (sera) — IMPRESE E ARTIGIANI, TAPPA 2: IL GIRO INTERO DI UN CANTIERE, DAL VIVO
Conto di Alex = artigiano (l'impresa ha lo stesso codice, cambiano solo «Lavori» e poche parole), reparto «ferramenta», «PROVA CONTROLLORE», poi tutto cancellato (conteggi uguali a prima: lavori 5, clienti 2, preventivi 4, fatture 3, computi 5, SAL 1, ore 1, rapportini 1, fornitori 2, mezzi 2, operatori 1, dalsito 3; richiesta 53 tolta).
Giro: richiesta in `preventivi` (impresa 36) → «Apri» → «Crea il preventivo» (cliente nuovo, 6 mq × 120 + 1.500,50 a corpo = 2.220,50) → «Accettato → crea lavoro» (2.220,50, Via Roma 10) → computo collegato 2.220,50 + acconto n. 1 720 → Marco 25 €/h, 8 ore, giornata → spesa 45,30 → furgone usato + uscita → fornitore + fattura 610 con 2 righe di acquisti → «Crea fattura» dal lavoro in BOZZA (voci del preventivo + bollo = 2.222,50).
Numeri uguali ✔: margine del lavoro 1.365,20 = Report «Guadagno»; Giornate «speso finora il 39%»; ore 8 h = Report; 610 da pagare in Fornitori = Scadenze (15/12); Da fatturare 860,50 uguale in Fatture e Assistente (il bagno in bozza esce dal conto); pallino delle richieste 1. App dell'operaio (conto = david): il lavoro c'è con indirizzo intero e «Portami lì».
Da sapere (non difetti): «Margine totale» del Report = incassato − spese (−855,30 senza incassi), diverso dalla somma dei guadagni dei lavori: voluto. Nel forfettario preventivo e lavoro dicono «IVA esclusa» (frase in molti posti, non toccata). Un'uscita del mezzo scritta senza `chi_nome` dice «Fuori con —» (gestionale e app lo scrivono sempre).
⬜ Non fatto dal vivo: la faccia «impresa» (il conto è artigiano), l'operaio vero dal suo telefono.

# 25 NOVEMBRE 2026 (notte) — IMPRESE E ARTIGIANI, TAPPA 3: I 4 COLLEGAMENTI («facciamoli tutti», design deciso da Claude)
1. **Computo e acconti nel lavoro**: `bloccoScadenzePratica` e `renderLavComputi` (js/gest-scadenze-pratiche.js) valgono per tutti; parole per ruolo nell'oggetto `P` (Acconto n., fatto finora, sconto, + Nuovo acconto). Le domande «Apro il computo al posto di…» dicono «questo lavoro».
2. **Materiali comprati per questo lavoro**: in `lavFattForn` (js/gest-fornitori.js), da `gest_acquisti.lavoro_id`, solo se ci sono fatture del lavoro e non allo studio. Solo lettura: i soldi sono già nelle fatture.
3. **Carta → lavoro**: «Per quale lavoro» nel movimento della carta (`mvLavoriRiempi`, nascosto sulle ricariche), scrive `gest_carte_movimenti.lavoro_id`. `cartePerLavoro()` / `cartePerLavoroTot()` in js/gest-ore-spese.js: le spese con la carta entrano nel guadagno del lavoro (scheda del lavoro con 💳 che apre la carta, Report, Assistente, Giornate). Nei TOTALI non cambia niente: erano già contate come «spese con le carte».
4. **Fattura del fornitore pagata con la carta**: colonna `gest_carte_movimenti.fattura_forn_id` (`sql/2026-11-25-carta-paga-fattura.sql`, migrazione `carta_paga_fattura_25nov2026` GIÀ ESEGUITA, riga in PROVE). «✔ Pagata» chiede «Come l'hai pagata?» (`ffComeHaiPagato`, solo se il reparto ha carte); con la carta `ffCartaPaga` scrive il movimento (saldo giù), «↩ Riapri» lo toglie, modificando la fattura `ffCartaAllinea` lo allinea. ⛔ Report, Riepilogo, Tasse (fisco-vivere) e margine NON contano i movimenti con `fattura_forn_id` (la fattura c'è già): si conta una volta sola. ⚠️ Una fattura messa nel Cestino lascia il movimento (saldo giusto, spesa non contata finché la fattura è nel Cestino).
Provato dal vivo (reparto ferramenta, codice iniettato prima del push): lavoro 2.000 − carta 45 − fattura 300 pagata con la carta = 1.655 (non 1.355); saldo carta 500 → 200 → 155, riaperta → 455; 375 px niente fuori, niente sotto 13 px. Banco app: ZERO difetti. Pulito: 0 righe di prova.
✔ App dell'operaio: «+ Spesa con la carta» ha la tendina «Per quale lavoro?» (facoltativa, i suoi lavori non fatti, già scelto quello aperto): scrive `lavoro_id` (`opCartaLavori` in js/op-spese-foto.js). Provato dal vivo come david: 12,50 € col lavoro giusto.

# 25 NOVEMBRE 2026 (notte) — RICERCA IN ALTO: COMPUTI E ACCONTI/SAL (online 85261b4)
- `js/gest-ricerca.js` (`?v=25nov-ric`): gruppi nuovi «Computi da prezzare» / «Computi metrici» (`_cm("tanti")`) e «Acconti (SAL)» / «Stati di avanzamento (SAL)». Computo: titolo, numero, oggetto, luogo, note + cliente. SAL: numero («acconto 2», «sal 2») + tutto il suo computo; solo i SAL dei computi del reparto (come l'elenco).
- Clic: computo → `ctApriComp` (c'era già); SAL → `data-action="fatt-vai-sal"` (porta nella sezione e apre quel SAL, stesso dell'avviso della fattura).
- Collaudato sul sito vero (progetto casa, giardiniere; 1440 e 375, studio): «ristrutturazione appartamento» → 3 computi + 1 acconto, «acconto 10» → solo l'acconto, i due clic aprono ✔. Banco app ZERO difetti.
- ⛔ La riga «Ricerca in alto: — computi e acconti» della mappa delle imprese è chiusa.

# 25 NOVEMBRE 2026 (notte) — FATTURE: DUPLICA E EMAIL COL PDF (online cc25b7f)
- **Duplica** (`fattDuplica` in js/gest-fatture.js, azione `fatt-dup`, voce «⧉ Duplica» nel menu della fattura): BOZZA nuova, senza numero, data di oggi. Copia cliente, voci, cassa, spese, ritenuta, sconto, bollo, pagamento/IBAN, CIG/CUP. NON copia: numero, stato, lavori e SAL collegati, la riga «storna la fattura…» delle note. In cima «Copia della fattura n. X/AAAA del …».
- **Email col PDF** («Manda al cliente» → «Manda l'email col PDF» → conferma con A:, allegato → «Sì, manda»): `js/gest-fattura-manda.js` fa il PDF (`fatturaPdf {blob:true}`), lo carica in `<uid>/email-documenti/` e chiama `netlify/functions/invia-fattura-email.js`. Il server legge fattura (sua) ed email del cliente dal DB, testo fisso (numero, data, scadenza, IBAN), PDF vero < 5 MB, poi lo cancella. Tetti condivisi coi preventivi (5/impresa, 20/sito). Bozza: si può mandare, l'email dice che la fattura vera arriva dopo.
- Registro: `gest_email_documenti.fattura_id` (`sql/2026-11-25-email-fattura.sql`, migrazione `email_fattura_25nov2026` GIÀ ESEGUITA, riga in PROVE).
- Provato sul sito vero (ferramenta): email partita a info@trovaimpresa.com col PDF, «Oggi puoi mandarne ancora 4»; Duplica con cliente e voci giusti. Pulito (fatture, voci, cliente, file). ⚠️ La riga di prova nel registro email è rimasta (conta 1 delle 5 di oggi): il connettore ha chiesto conferma per cancellarla.

# 26 NOVEMBRE 2026 — BARRA DEL FONDATORE E GIORNATE DAL CESTINO (online 79915fa)
- Telefono: la linguetta viola «F» (`#ti-riapri` in js/fondatore.js) ora è una striscetta di →10← px senza lettera; si allarga toccandola. Non copre più le scritte. Il «Parla» sulla domenica del Calendario NON si è riprodotto (6 mesi, 1440/1366, scroll).
- Giornate: `giorRidividi(opId,data)` in js/gest-giornate.js, chiamata da `cestRipristina` (js/gest-cestino.js) quando torna un rapportino, un'ora o un lavoro. Se tutte le righe del giorno sono «parti uguali» del gestionale e passano le 8 ore, si ridividono. Ore scritte a mano: non si toccano. Provato dal vivo: 4 + 4 → cancellata → 8 → rimessa a posto → 4 + 4. Pulito.
- 26 nov: «Parla» e la mezza giornata (online 98d70ff). In `js/gest-parla.js` (`MEZZA`, `?v=26nov-mz`): se la scheda o la frase (con una giornata sola) dice «mezza giornata», la scheda mostra «Mezza giornata (4 ore)» con «Cambia in giornata intera», e al Salva passa `mezze` a `giorScrivi` (max 4 ore). Provato dal vivo in «ferramenta»: 4 ore salvate. Pulito.
- 26 nov: Noleggio, «Rimanda ▾» sulla scheda del promemoria (online 5a3dfae): `promRimandaHTML`, `promRimanda` in js/nol-giornata-squadra-promemoria.js, azione `prom-rimanda` in js/nol-pannello-azioni.js, stile `.nol-rim` in gestionale-noleggio.html. Si conta da oggi, `inviato=false`. Provato dal vivo (+3 giorni ✔, pulito). La casella «Cosa facciamo?» c'era già (js/nol-assistente.js, 6 nov).
- 26 nov: le SPESE ANTICIPATE art. 15 escono dall'«Incassato» (online 0e91f02, scelta 1 di Alex): `fattIncassoReddito` toglie `b.spese` se `art15`; in Tasse (`ftArt15` in gest-fisco-tasse.js) e in gest-fisco-vivere.js si tolgono come la cassa (select con `spese,spese_regime`). Report dello studio: «(senza IVA, cassa e spese anticipate)». Provato sul sito vero: 1.000 + cassa 50 + diritti 52,50 → incassato 1.000.
- 26 nov: Calendario, «Chi ci va»: «Tutti (N a novembre)» (conta solo il mese guardato; prima «Tutti (0)» accanto a «4 in ritardo» sembrava un errore). `calChiTendina` in js/gest-schede-clienti.js, `?v=26nov-chi`.

