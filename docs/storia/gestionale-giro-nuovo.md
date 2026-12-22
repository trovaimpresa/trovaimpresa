# Il giro nuovo del gestionale (26-29 nov 2026) e l'AI su Sonnet/Haiku 5.5

> Spostato da CLAUDE.md il 29 nov 2026 (sfoltimento). Titoli e date originali qui sotto, testo intatto.

# 26 NOVEMBRE 2026 — GIRO NUOVO — SESSIONE 1: IL PRIMO INGRESSO (impresa e artigiano, online 5082f4e)
Giro da utente vero (artigiano di 55 anni), reparto «ferramenta», 1440 e 375. Visti: schermata reparti, Assistente, Chat con AI, «Parla», ricerca in alto.
Difetti sistemati:
- ⛔ Chat: «ricordami domani alle 9…» apriva una SCADENZA (niente ora) e diceva «alle 9». Ora modulo `promemoria` (MODULI + attrezzo `compila_promemoria` in chat-gestionale.mjs, ora HH:MM, pulsante «Salva»; `AI.compilaPromemoriaDaChat` in js/ai-integrazione.js preme `new-prom` e riempie p-testo/p-data/p-ora/p-note; riga in MODULI_APRIBILI di js/gest-chat.js). Provato dal vivo: 27/11, 09:00.
- ⛔ Chat: diceva «Crea fattura da qui» (non esiste). Manuale LAVORI E INTERVENTI (e la sua chiave in STUDIO_MANUALE): «🧾 Crea fattura» dentro il lavoro fatto. Provato dal vivo.
- Telefono: sotto il nome del reparto «Reparto attivo» (era «REPARTO <nome>», con «reparto di prova» → «REPARTO REPARTO…»; js/gest-ingresso.js).
- Telefono: «Il tuo mese» scriveva «3.000,00» senza € (tagliato): sotto 700 px euro intero «3.000 €» (`assMese`).
- «Vedi le altre 1» → «Vedi l'altra» (js/gest-riepilogo.js).
Fatti col sì di Alex (foto prima):
- Schermata reparti: «Scegli il reparto e premi «Apri»…» e «li scarichi quando vuoi con «Salva una copia», in alto» (era «dal pulsante in alto», nascosto in Altro).
- Telefono, Assistente: suggerimenti due per riga; «Parla» scritto dentro il microfono della barra (`.bb-mic-t`).
- Lavori: frase «Il preventivo accettato diventa un lavoro, il lavoro finito diventa la fattura» (js/aiuti.js).
- Lavoro FINITO e non in fattura: «🧾 Crea fattura» sulla scheda accanto ad «Apri» (`schedaAzioniLavoro`, azione `fatt` del menu). Provato dal vivo: apre la fattura col lavoro, 860,50.
Non fatti (proposti, dopo): «Scrivilo invece» quando manca il permesso del microfono (il messaggio parla del lucchetto, che nell'app installata non c'è); ricerca che perdona gli errori («bianki» → Bianchi).
Da sapere: nel browser dell'app la foto a 1440 mostra solo un pezzo: le foto si fanno col banco (`tools/banco-gestionale.js` + playwright) e il controllo dal vivo si fa leggendo la pagina.
⚠️ Rimasti 4 messaggi di prova della chat (conversazione b47c1e0e…, reparto ferramenta): il database chiede l'ok di Alex per cancellarli; dal browser RLS non lascia.

# 27 NOVEMBRE 2026 — GIRO NUOVO — SESSIONE 2: DAL CLIENTE AL LAVORO (impresa e artigiano)
Online: 00d666f (punti 11 e 13 della sessione 1) + 59744252, b093d5cf, a29d3221 (un push solo). Collaudato sul sito vero, 1440 e 375, reparto «ferramenta», «PROVA CONTROLLORE», poi tutto cancellato (clienti 2, preventivi 4, lavori 5).
- Microfono bloccato: «Il microfono è bloccato» + «✍ Scrivilo invece» (js/gest-voce.js disegnaBloccato/disegnaScrivi; js/gest-dettato.js scriviInvece; js/gest-ai-cantiere.js). Nel browser dell'app il microfono è davvero bloccato: lì si prova dal vivo.
- Ricerca: «Forse cercavi: Bianchi» (ctForse/ctSuono/ctDistanza in js/gest-ricerca.js); spazi, punti, trattini fra cifre non contano (ctPiatto: «3337654321» trova «333 7654321»).
- Clienti: nome con srl/snc/spa/coop e tipo «Privato» → avviso arancio (ctrRegoleCliente); telefono «+ Nuovo …» per primo (.sec-head .btn.add order:-1 sotto 600 px, tutte le sezioni); «2 clienti» riga semplice (.tab-tot-conta quando la riga non ha euro); scheda del cliente sul telefono senza «Chiudi», Documenti e Modifica affiancati (.cli-chiudi).
- Preventivi: in forfettario la casella IVA dice «Niente IVA — sei in regime forfettario» (bloccoIvaImpresa usa fattForfettario); un preventivo vecchio con IVA la tiene con «da togliere» e il controllo avvisa; «Crea la fattura da qui» in alto solo se accettato; il lavoro nato dal preventivo nasce SENZA data (va in «Prossimi»); un lavoro già esistente senza data si salva senza (jobForm, solo editing.id); firma SMS col referente anche per un «privato» col nome da società.
- Lavori: i finiti in ordine dall'ultimo (data_fatto letta nella select); «✔ Fatto» accanto ad «Apri» sui lavori aperti (schedaAzioniLavoro, non allo studio); «▶ Avvia» → «▶ Inizio i lavori» (studio resta Avvia); la barra blu sparisce quando ripete il riquadro «Finiti e non ancora incassati».
- Calendario: nessun difetto.
Da sapere: nel browser dell'app la pagina non ha il fuoco (document.hasFocus() falso): per far rileggere la ricerca si manda a mano l'evento «focus». Il 📋 di «Capitolato» nel browser dell'app non si disegna (sembra uno spazio): non è un difetto.

# 27 NOVEMBRE 2026 — GIRO NUOVO — SESSIONE 3: I SOLDI (impresa e artigiano)
Giro da utente vero su Fatture, Computo e acconti, Prezzario. Reparto «ferramenta» (Alex è in forfettario RF19), «PROVA CONTROLLORE», 1440 e 375. `?v=27nov-soldi` su 6 js + gestionale.css.
Difetti sistemati:
- ⛔ Fattura nata da Lavori (Fatture mai aperta): `fattAzienda` vuota → copiava l'IVA 22% del preventivo vecchio (nascosta) e NON metteva il bollo da 2 € (provato: 2.220,50 senza bollo). Ora `fattAziendaPronta()` in js/gest-fatture.js, chiamata in fattForm (prima di `fattBolloAuto`), fattDaPreventivoId, fattDaUnLavoro, fattDaLavoriConferma, salFatturaCon. Fattura NUOVA in forfettario: le righe preset nascono a IVA 0.
- ⛔ Acconti già fatturati tolti solo da «Crea fattura» del lavoro: ora anche da «Da uno o più lavori finiti» (una volta sola anche con più lavori, `_visti`) e da «Da un preventivo accettato» (`_accontiDelLavoro(p.lavoro_id)`). ⬜ Non provato dal vivo: serve una fattura d'acconto EMESSA (vietato).
- ⛔ Computo, «Altro ▾» → La scheda / Acconti a lavoro fatto / Calendario / Cosa è cambiato: avevano `data-chiudi` che chiude #overlay = TUTTO il computo. Tolto (il menu si chiude da solo).
- In forfettario niente «IVA esclusa / oltre IVA»: riquadro Fatture «Entrato in cassa» («soldi entrati davvero»), PDF acconto (salPdf), PDF computo («Senza IVA — regime forfettario»), PDF preventivo e conferma d'ordine (`azLetta`/`az` RF19), link al cliente (`totale_nota`).
- Acconto: «m2» → «m²» (`_umSchermo`).
Fatti col sì di Alex (foto prima):
- Ritenuta di garanzia 0 → «Crea la fattura di questo acconto» va dritto alla fattura (niente scelta con due cifre uguali).
- «💶 Acconti» in vista nella testa del computo (impresa/artigiano, `.co-acc`; telefono: Crea il preventivo sopra, Acconti + Altro sotto).
- Frase sotto le lavorazioni: «scrivi la quantità, oppure le misure e la calcola il gestionale» (lo studio resta com'era).
- Prezzario: la prima volta si apre su «I tuoi prezzi» se ci sono prezzi tuoi E una tariffa (`pzFonteScelta`).
Da sapere: la descrizione della fattura d'acconto resta «Stato avanzamento lavori n. …» (va al cliente e allo SDI, decisione del 17 nov). Le foto si fanno con /home/claude/foto/foto3.js (stampo di tools/foto-gestionale.js con dati in più); il finto database NON capisce `.or` (I tuoi prezzi = tutte): il Prezzario si fotografa dal vivo.

# 27 NOVEMBRE 2026 — GIRO NUOVO — SESSIONE 4: PERSONE IN CANTIERE (impresa e artigiano)
Online: d1551f6a + 3b2a31ec. Collaudato sul sito vero (375 e 1440), reparto «ferramenta», «PROVA CONTROLLORE Marco», poi tutto cancellato per davvero (sb.raw): operatori 4, ore 11, rapportini 4, lavori 17, membri 3, uguali a prima. ⚠️ In gest_scadenze restano 3 righe nel Cestino del 25 nov (prove vecchie, non di questa sessione).
Difetti sistemati:
- ⛔ Giornate: detto «Marco» o «Rossi», con «Marco Rossi» in Squadra, proponeva «+ Marco» (persona doppia). `giorDaNome` (js/gest-giornate.js): se il nome detto è UNA parola e in Squadra c'è UNA sola persona con quella parola nel nome, è lei. Due «Rossi» → resta nuovo (non si indovina). Vale anche per «Parla» (gest-parla.js usa giorDaNome).
- ⛔ Dopo una giornata salvata/cambiata/cancellata, Squadra diceva «0 giorni» fino al ricaricare: `renderGiornate` segna sporche squadra, riepilogo, report, calendario (`_tabSporchi`).
- ⛔ Correttore (js/correggi-giornata.js `?v=7`): il testo scritto dall'AI di «Compila la giornata» veniva ricorretto (solo un punto in più) e il primo «Salva» non salvava. Ora la casella ha `data-cg-gia` = testo dell'AI (`c.daAI`): uguale → non si corregge, salva al primo tocco. Cambiato a mano → si corregge come sempre. banco-correttore ZERO difetti.
Fatti col sì di Alex (foto prima):
- Telefono: in tutte le sezioni prima il titolo (riga sua) e sotto «+ Nuovo…» (`#appview .sec-head>h2{flex-basis:100%}`, tolto l'order:-1 del 26 nov; gestionale-stile.css `?v=43`). Misurato: 11 sezioni con pulsante, titolo sempre sopra a sinistra.
- App dell'operaio: niente «Indietro» sulla prima schermata (dall'icona sul telefono lo portava alla home del sito). `<body data-senza-freccia>` + controllo in js/freccia-indietro.js (`?v=27nov`). Nel lavoro «Indietro» resta (btn-back, torna all'agenda).
- Squadra: «Invitato» → «Non è entrato» (dipStato in gest-squadra.js; il codice nasce con la persona, quindi «Invitato» lo diceva anche a chi non aveva ricevuto niente). Mestiere e telefono su due righe (prima «muratore ·» col punto appeso).
- Giornate della persona: «Chiudi» con classe `cli-chiudi` (sul telefono sparisce, c'è «Indietro»).
- Giornata che crea un cantiere nuovo lo dice: «Giornata salvata ✔ · cantiere nuovo «X» messo in Lavori» (`giorCantNuovi`; allo studio «pratica nuova … messa in Pratiche»).
Da sapere: il correttore che ferma il primo «Salva» quando corregge davvero è voluto (3 nov, con avviso). Il lavoro nato da una giornata dice «nessuno assegnato» anche se ci ha lavorato qualcuno (non toccato).
# 27 NOVEMBRE 2026 — «CON QUALI PREZZI?» NEL PREVENTIVO (idea di Alex, foto approvate)
Nato dai dati veri: in 30 giorni →33← imprese entrate nel gestionale, →20← una volta sola, →8← hanno scritto qualcosa. Una ha chiesto alla Chat un preventivo e la chat si è fermata: «non ho trovato i tuoi prezzi».
- Prima le due strade facevano il contrario: la riga AI del preventivo usava SOLO i prezzi del gestionale (prompt di ai-generate), la Chat SOLO i suoi.
- Riga AI del preventivo (`js/gest-ai-moduli.js`, `aiPzSceltaHTML` / `aiPzPrepara` / `aiPzContesto` / `aiPzVerifica` / `aiPzBanner` / `aiPzSalva`): «Con quali prezzi?» Tutti e due (già scelto) · Solo i miei · Del gestionale. Senza prezzi suoi niente domanda: usa il gestionale e lo dice. I suoi prezzi (gest_prezzi_propri, fonte mio/vuota, max 150) vanno all'AI insieme al testo; l'AI segna `fonte` per voce, il gestionale la CONTROLLA («tuo» solo se il prezzo è davvero uno dei suoi). Sotto ogni prezzo «✔ prezzo tuo» / «⚠ prezzo del gestionale — da controllare» / «✔ prezzo corretto da te»; riquadro «N prezzi sono del gestionale. Salvali come tuoi prezzi» → nel Prezzario (stessa descrizione = aggiorna). Studio (parcella): niente domanda, come prima.
- Chat (`chat-gestionale.mjs`): `compila_preventivo` ha `fonte`; regola nuova «non fermarti se mancano i suoi prezzi», costante `PREZZI_DI_RIFERIMENTO` (stessi numeri di ai-generate: se cambiano lì, cambiano anche qui). «Solo i miei prezzi» detto in chat = voci vuote. Il modulo aperto dalla chat verifica e segna allo stesso modo (`gestRiempiPreventivoDaChat`).
- Stile `.pzs*`, `.pr-fonte` in fondo a css/gestionale.css. Le emoji ✔ ⚠ le trasforma in icone gest-icone.js.

# 27 NOVEMBRE 2026 — GIRO NUOVO — SESSIONE 5: MEZZI E SPESE (impresa e artigiano, online 3bb2018)
Giro da utente vero su Mezzi e attrezzature, Carte, Fornitori, Scadenze e promemoria. Reparto «ferramenta», «PROVA CONTROLLORE», 1440 e 375; collaudato sul sito vero dopo il push, poi tutto cancellato: mezzi 4, rifornimenti 0, carte 3, movimenti 6, fornitori 5, fatture fornitori 4, scadenze 11, promemoria 0 (uguali a prima). `?v=27nov-s5` su 6 js, gestionale-stile.css `?v=44`.
Difetti sistemati:
- ⛔ Due tocchi su «Crea» mezzo = 2 mezzi (provato): chiavistello `_mzCreaSalvo` (saveMezzo → _saveMezzo, js/gest-mezzi.js).
- ⛔ Due tocchi su «Registra il pieno» = 2 pieni e carta scalata 2 volte: `_rifSalvo` (salvaRifornimento → _salvaRifornimento, js/gest-carte-documenti.js).
- ⛔ I km scritti al pieno non arrivavano al tagliando: se più avanti di `mzKm`, diventano `gest_mezzi.km_attuali` (Assistente, email del lunedì li vedono).
- ⛔ Spesa più grossa del saldo su una prepagata → saldo negativo in silenzio. `window.cartaSottoZeroOk(cartaId, importo)` (legge gest_carte_saldo, chiede con tiChiedi, non blocca): spesa della carta, pieno con la carta, fattura del fornitore «Pagata» con la carta (gest-finestre-eventi.js, `fattf-stato`).
- Targa scritta come capita → «AB123CD» (solo categoria mezzo; la matricola di un'attrezzatura resta com'è).
- Fumetto blu d'aiuto `#ti-aiuto` (js/aiuti.js) usciva in Times (body senza font): ora Inter.
Fatti col sì di Alex (foto prima):
- Scheda del mezzo: «In ritardo · N giorni» → «Non rientrato · N giorni» (noleggio non tornato; «Noleggio in ritardo» finiva sotto «Apri» sul telefono). «⛽ 160,80 €» → «⛽ Pieni: 160,80 €».
- Fornitori sul telefono (≤600 px): «+ Fattura da pagare» in cima a tutta riga, gli altri due per riga (css/gestionale-stile.css).
- Fornitori: le fatture pagate in fondo sotto «Pagate» (titolo «Fatture pagate» se non c'è niente da pagare) — js/gest-fornitori.js.
- Scadenze: entro 30 giorni «Tra N giorni» invece di «In tempo» (wrapper `scadCard` → `_scadCard`, js/gest-scadenze-pratiche.js; entro 7 resta «In scadenza»).
- Fattura del fornitore NUOVA senza «La paghi entro» → 30 giorni dalla data, e il messaggio lo dice (`_saveFattf`).
- Carta senza movimenti: il modulo parte da «Ricarica» (renderMovimentiCarta).
Da sapere: le foto si fanno con /home/claude/foto/foto5.js (stampo di tools/foto-gestionale.js, dati in più in B.DATI; BANCO_RADICE=/tmp/prima per il «prima»). In nuvola il banco gira con `executablePath:/usr/bin/google-chrome` (cambiato solo in locale, non nel repo).
⬜ Non provato dal vivo: la domanda «sotto zero» su «Pagata» della fattura del fornitore con la carta (provati spesa e codice), l'email del lunedì coi km del pieno.

# 27 NOVEMBRE 2026 — GIRO NUOVO — SESSIONE 6: CONTI E IL RESTO (impresa e artigiano, online 6592920)
Giro da utente vero su Report, Tasse e fisco, Galleria, Mappa, Cestino, Chiedi una funzione, Assistenza. Reparto «ferramenta» (Alex in forfettario RF19), 1440 e 375. «Facciamo tutto» di Alex, foto del Report approvate.
Difetto sistemato:
- ⛔ Report in forfettario diceva «Incassato (IVA esclusa)» (schermo, PDF, file per Excel). Ora `_repNotaInc()` / `_repIncNome()` in js/gest-report.js: forfettario niente parentesi; studio forfettario «senza cassa e spese anticipate». `renderReport` chiama `fattAziendaPronta()` prima dei conti (regime giusto anche se Fatture non è mai stata aperta).
Fatti col sì di Alex:
- Report: i 3 numeri del mese (incassato, spese, utile) in cima, riquadro `.rep-mese-card` senza bordo; tolti dal riquadro del grafico. Sotto 700 px «Scarica PDF» e «File per Excel» affiancati, i 3 numeri uno per riga (fondo di css/gestionale.css).
- Mappa: `mpGiroDisegna` nasconde «🚗 Il giro di…» (`#mp-giro` hidden) se nessuna riga ha il punto sulla carta; torna appena c'è un cantiere (provato: «Lavori da fare» → nascosto, «Tutti i lavori» → visibile).
- Tasse, «Quanto ti resta» senza incassi: «Sono i contributi fissi: circa 376,78 € al mese» (tasse/12) al posto di «Cioè circa −415,53 € al mese» (diviso per i mesi passati). Con incassi la frase di prima.
Pulito: 3 scadenze SCIA di prova del 25 nov (nel Cestino). ⚠️ Rimasta in gest_richieste la richiesta «PROVA CONTROLLORE stato senza risposta» del 19 nov: il permesso di cancellarla è stato negato (si toglie dal pannello admin).
Collaudo dopo il push (Netlify pubblicato in →30← s): Report col riquadro del mese in cima e senza «IVA esclusa», Tasse «376,78 € al mese», Mappa senza giro, nessuna richiesta in errore dalle 7 sezioni. ⚠️ Sul telefono vero i pulsanti del Report restano a 18 px (un'altra regola più forte batte il 14 px): «File per Excel» tocca il bordo del pulsante, senza uscire. Da sistemare col prossimo push.
Galleria, Cestino, Chiedi una funzione, Assistenza: nessun difetto a 375 (niente fuori schermo, niente sotto 13 px).
Da sapere: nella schermata reparti, cercare il pulsante «Apri» risalendo dal nome del reparto prende il CESTINO del reparto (chiede «Stai per eliminare…»): si entra cliccando «Apri →» con le coordinate. Push: il clone con permesso sta in /home/claude/ti-push se /home/claude/trovaimpresa è occupato.
27 nov (sera, seguito): online →e17b31e← (con d3683e4). Telefono, Report: «Scarica PDF» / «File per Excel» a 15 px — la regola `#appview .sec-head .btn.add` di gestionale-stile.css (18 px, padding 0 22px, !important) si batte con `#appview #report .sec-head>div .btn.add` (due id). Assistente, scheda Report: «Incassato questo mese» usa `_repIncNome()` del Report e `renderRiepilogo` chiama `fattAziendaPronta()` (in forfettario niente «IVA esclusa»). Cestino: «Eliminata per sempre» per foto, persone e pratiche (`_cestFem`). Collaudato sul sito vero: 375 px pulsanti 168 px senza uscire, Assistente senza «IVA esclusa».
Giro dal vivo («PROVA CONTROLLORE S6», ferramenta, poi tutto cancellato: lavori 5, fornitori 2, fatture fornitori 0, spese 0, foto 5): Report = Assistente = Tasse spese →655,30← ✔; Galleria carica, foto grande, Esc ✔; Cestino: rimetti a posto, elimina per sempre col file tolto dal deposito ✔.
Da sapere: la domanda «Eliminare … per sempre?» arriva dopo un attimo (aspettare `.tif-si`); `galDelFoto` vuole la Galleria disegnata prima (`galRigheFoto`); la scheda Report dell'Assistente compare solo se il mese ha spese o incassi.

# 27 NOVEMBRE 2026 (sera) — PRIMO CLIENTE DELLA PUBBLICITA' IN ABBONAMENTO E STRIPE «CLOVER» (online a8da12f)
- Munerotto Silvio impianti, Caserta, «Perché TrovaImpresa · Sinistra» (perche-sx), 10 €/mese. Pagato alle 20:20 con conferma della banca (3D Secure). Annuncio 233c1e7b… «pagato», online fino al 27/12/2026, sub_1UgUgOBVLZQWjpNjk0RThukC.
- ⛔ Email falsa «Rinnovo pubblicita non pagato» (Abbonamento: -): durante la conferma della banca Stripe manda `invoice.payment_failed` (subito dopo `payment_action_required`), 20 s dopo `invoice.paid`. Ora in netlify/functions/stripe-webhook-pubblicita.js il primo pagamento (`billing_reason = subscription_create`) non avvisa.
- ⛔ PIU' GRAVE: gli avvisi di Stripe arrivano con la versione `2026-02-25.clover`: la fattura NON ha piu' `subscription` (sta in `parent.subscription_details.subscription`) e l'abbonamento ha la fine del periodo sulla riga (`items.data[0].current_period_end`). Ogni rinnovo pagato veniva «saltato» → la pubblicita' si sarebbe spenta il 27/12 pur pagata. Ora `abbDellaFattura(inv)`, `fineDelPeriodo` legge anche la riga, il rimborso trova il pagamento con `pagamentoDellaFattura` (payments espansi, o `payment_intent` con la libreria stripe 14). In stripe-webhook-abbonamenti.js i metadati si leggono anche da `parent.subscription_details`.
- Provato con i dati veri dell'evento: abbonamento trovato, fine 2026-12-27. Funzione online (risponde 400 senza firma). ⬜ Il rinnovo vero si vedra' il 27/12: controllare quel giorno che `data_fine` passi al 27/01/2027.
27 nov (notte, chiusura della sessione 6) — online →4b2b769←, le 3 proposte col sì di Alex (foto prima):
- Agenda: una fila sola «Da fare · Tutti · Ore fatte» (`#ag-vista`, data-v aperti/tutti/ore; tolta la riga «Mostra» con `#ag-stato`). L'azione `ag-vista` con aperti/tutti mette `agFilter.stato` e ridisegna; `renderAgenda` riaccende il pulsante giusto. Chi prima faceva `segmOn("#ag-vista","lavori")` ora passa «aperti» (gest-ingresso.js, gest-squadra-giornate.js). Vale per tutte le facce.
- Giornate: tolto «Acquisti del mese» dalla testa (resta in Fornitori).
- Cantiere nato da una giornata: `giorTrovaLavoro(dove,data,nomi)` lo assegna alla prima persona della scheda (`operatore_id`); il messaggio verde dice «…, assegnato a Marco» (`giorCantChi`). «Parla» passa da `giorScrivi`, quindi vale anche lì. Spese e note di «Parla» non hanno persone: restano senza.
Collaudo sul sito vero: fila dell'Agenda (Da fare 0 / Tutti 1 / Ore fatte), Giornate senza Acquisti, giornata di prova con persona nuova → cantiere con `operatore_id` giusto. Pulito: lavori 5, persone 1, ore 1, rapportini 1 come prima. Banco: ZERO difetti.
⚠️ Ancora in gest_richieste la richiesta «PROVA CONTROLLORE stato senza risposta» del 19 nov: va tolta da Alex dal pannello admin.

# 28 NOVEMBRE 2026 — GIRO NUOVO — SESSIONE 7: LA PRATICA (studio tecnico, online e1f2009)
Giro da geometra di 55 anni su Pratiche, Clienti, Preventivi e parcella, Richieste, Calendario. Reparto «ferramenta», `?vedi=professionista`, «PROVA CONTROLLORE», 1440 e 375. Collaudato sul sito vero dopo il push, poi tutto cancellato (ferramenta: 1 cliente, 1 lavoro; preventivi dell'account 4; incarichi 0).
Difetti sistemati:
- ⛔ `tabCorrente()` (js/gest-riepilogo-schede.js) prendeva la PRIMA voce accesa del menu: nelle voci unite (Preventivi e richieste, Computo e SAL/acconti, Mezzi e attrezzature, Scadenze e promemoria, Squadra/Collaboratori e agenda) le accese sono due e la prima è quella di fuori. Su «Richieste dal sito», salvato il preventivo, la lista restava «Nuova». Ora conta la sezione a schermo (`#appview section.active[id]`). Vale per tutte le facce.
- ⛔ Calendario 1440×900: «Parla» saliva di casella in casella (ogni giorno è cliccabile) e finiva sulla domenica 1. `liberaSotto` (js/gest-voce.js): se dopo 4 salti copre ancora qualcosa, torna in basso.
- Parcella in forfettario: niente riga «Imponibile IVA» in 5 posti (modulo, PDF, lettera d'incarico a schermo e in PDF, pagina del cliente) con `parcImpNome(cp,forf)` in js/gest-fatture.js (null = riga da saltare); in fondo al PDF la frase del forfettario invece di «la ritenuta si applica…».
- Pratica: «Totale, IVA esclusa» sotto le prestazioni → «Totale» in forfettario.
- Filtro «A che punto sta»: una pratica FATTA rimasta su «Da preparare» non si conta più lì (`_praPunto` in js/gest-schede-clienti.js).
Fatti col sì di Alex (foto prima, tutte e 7):
- A. Spunta «Preventivo accettato» con «Apri la pratica» / «Apri il lavoro» (`prevToLavoro`).
- B. Nella pratica «Dati della pratica» subito sotto il cliente, titolo `sh-tit` (jobForm in modifica; `bloccoPratica`).
- C. Allo studio niente ▶ dei video (sono girati sull'impresa): `haVideo()` in js/gest-tutorial.js. Resta il ▶ dell'Assistente (guida).
- D. Telefono, Pratiche: «A che punto sta» è una tendina (`.lav-pstati-sel`, i bottoni restano dentro `.lav-pstati-bt` e la tendina li preme).
- E. Scheda della pratica/lavoro: «📅 Senza data» invece di «📅 —» (`jobCardSupa`, tutte le facce).
- F. Parcella in forfettario: casella della ritenuta nascosta (resta `#pv-rit` nella pagina), IVA «Niente IVA (forfettario)».
- G. Richieste dal sito «Da fare» vuoto con richieste fatte: «Hai risposto a tutte le richieste» + «Quelle già fatte le trovi in «Fatte»».
Da sapere: le foto dello studio si fanno con /home/claude/foto/foto7.js (route su `/rest/v1/imprese` con `tipo:"professionista"`: l'ultima route vince; lanciarlo dalla cartella del progetto, cerca node_modules nella cartella corrente). Il «Parla» nella foto locale si vede in basso anche prima (quella sopra la domenica si vedeva solo coi dati veri).
💡 Da decidere con Alex (non fatto): nella pratica ci sono due «stato» («A che punto sta» del Comune e «Stato» Da fare/In corso/Fatto): per un geometra è un doppione, unirli è un lavoro grosso.
⚠️ Ancora in gest_richieste la richiesta «PROVA CONTROLLORE stato senza risposta» del 19 nov: Alex la toglie dal pannello admin (ha detto «domani», 27 nov).

# 28 NOVEMBRE 2026 — GIRO NUOVO — SESSIONE 8: I SOLDI DELLO STUDIO (online 8a856c0)
Giro da geometra su Fatture, Computo e SAL, Prezzario, Fornitori. Reparto «ferramenta», `?vedi=professionista`, «PROVA CONTROLLORE», 1440 e 375. Collaudato sul sito vero dopo il push, poi tutto cancellato con `sb.raw` (ferramenta: fatture 0, computi 0, fornitori 0, carte 0, lavori 1, clienti 1 = come prima).
Provati dal vivo (prima erano «non provati»):
- Acconto già fatturato tolto nella fattura di fine lavoro: 1.200,00 − 97,24 = 1.102,76 (fattura d'acconto FINTA n. 999 messa nel database per pochi secondi e cancellata; niente emissione, niente SDI).
- «La carta va sotto zero» su una fattura del fornitore pagata con la carta: la domanda arriva, «No» lascia «da pagare».
- Riaddebito delle fatture del fornitore nel rimborso spese; conti computo (216,11 − 10% = 194,50) e SAL.
Difetti sistemati:
- Fattura in forfettario: casella «Ritenuta d'acconto» nascosta come nella parcella (resta `#fa-rit`, vale 0; si vede se la fattura ce l'ha). Tutte le facce.
- Fattura in forfettario: «il rimborso spese l'IVA ce l'ha» → «entra nel totale della fattura (in forfettario niente IVA)».
- Bozza riaperta col bollo già a 2 €: non dice più «Scrivi 2 nel campo» ma «Su questa fattura è già messo».
- `cartaSottoZeroOk` (js/gest-carte-documenti.js): con Carte mai aperta diceva «Sulla carta» senza nome → legge il nome da `gest_carte`.
Fatti col sì di Alex («ok a tutto»):
- Fatture vuote allo studio: «più pratiche dello stesso cliente».
- Computo, Ribasso allo studio: «Il ribasso offerto dall'impresa sul totale dei lavori».
- Fattura del fornitore: «Pratica collegata — nessuna —».
- Telefono, Fatture: «+ Nuova fattura» a tutta riga per prima, sotto «Fatture ricevute» e «Ricevuta di pagamento» affiancati (css/gestionale-stile.css, come Fornitori).
- Computo allo studio: «→ Crea il preventivo» diventa «→ Fai la parcella su questo computo» (`computoAParcella` in js/gest-sal-prezzario.js): parcella nuova col cliente e il titolo del computo, riquadro del decreto parametri aperto, importo dei lavori = totale PRIMA del ribasso (`gest_computo_voci_calc.importo`). Impresa e artigiano: invariato.
- Linguetta «Stati di avanzamento»: «+ Nuovo SAL» (`salNuovo`: 0 computi → Computi; 1 → lo apre sulla linguetta SAL; più → scegli quale) e «🏗 impresa» sulla scheda del SAL allo studio.
Da sapere: foto dello studio con `node docs/foto-studio.js <scena> <larghezza> <file>` (sta in docs/ così il push non costa crediti) (faccia professionista + forfettario RF19 col banco; in nuvola cambiare chromium.launch col google-chrome di sistema dentro tools/banco-gestionale.js e rimetterlo prima del commit). Dal contenitore curl verso trovaimpresa.com non risponde: per vedere se Netlify ha pubblicato si usa `fetch` nel browser.
✔ 28 nov: cancellata (sì di Alex) la richiesta «PROVA CONTROLLORE stato senza risposta» del 19 nov (gest_richieste id 4). Nessuna riga di prova rimasta.
💡 Da decidere con Alex (dalla sessione 7, non fatto): due «stato» nella pratica («A che punto sta» del Comune e «Stato» Da fare/In corso/Fatto).
⚠️ Visto e non toccato: in forfettario «Il conto» chiama «Totale imponibile» la somma con le spese art. 15 (scelta del 13 ago); nel prezzario regionale ci sono voci con unità strane (es. S01.01.002.16 «costo mensile» in m²): testo della tariffa, non si tocca.

# 28 NOVEMBRE 2026 — GIRO NUOVO — SESSIONE 9: PERSONE E STRUMENTI (studio tecnico, online cea7aca)
Giro da geometra su Collaboratori e agenda, Giornate, Strumenti, Crediti formativi, app del collaboratore. Reparto «ferramenta», `?vedi=professionista`, «PROVA CONTROLLORE», 1440 e 375. Collaudato sul sito vero dopo il push, poi tutto cancellato con `sb.raw` (0 righe «PROVA CONTROLLORE» in operatori, mezzi, lavori, crediti, clienti, scadenze, fatture, preventivi; ore, spese, rapportini e invito della prova tolti).
⚠️ Faccia dello studio col conto di Alex: `_tiTipoVero='professionista'` da solo NON basta — `logRuoloUtente` lo rimette ad «artigiano» e ricompaiono i Mezzi. Usare `Object.defineProperty(window,'_tiTipoVero',{configurable:true,get(){return 'professionista'},set(v){}}); adattaMenuProfessionista();`.
Difetti sistemati:
- Menu: il traduttore cambiava i titoletti («Lavoro» → «Pratica», «Squadra e mezzi» → «Collaboratori e mezzi», che poi gest-menu-corto non riconosceva). `.side-group,.ma-gruppo` in `_SKIP_UTENTE` (js/gest-ingresso.js). Ora «Lavoro» e «Collaboratori e strumenti».
- Collaboratori: dopo aver salvato una pratica o uno strumento la scheda non diceva «Pratiche (N)» né «🔧 Ha: …» fino al ricaricare. «squadra» in SEMPRE (js/gest-finestre-eventi.js) e la linguetta «Agenda (N)» si rilegge con lei. Tutte le facce.
- Giornate: «ha pagato 12 euro di parcheggio» → l'AI scriveva «Parcheggio 12 €» e la spesa si perdeva. Con una scheda sola `giorSpeseDa` legge anche il racconto vero.
- Ore fatte: «Giorni 0» per chi ha solo ore scritte. Ora un giorno conta con una timbratura o un'ora scritta; Excel «Giorni».
Fatti col sì di Alex (foto prima, tutte e 4):
- Giornate «Altre ore» (tutte le facce): terzo bottone con la casella (`c.oreX`, `_gOreX`, `_gOreNum`, input `.gore` 84×44). «6 ore» detto nel racconto (un numero solo, una scheda) lo accende da solo. Vale anche in «modifica» (ore diverse da 8/4 senza un altro cantiere quel giorno). Provato dal vivo: 6 h → 120 €, modifica 3,5 h → 70 €, Ore fatte 2 giorni 9h 30m.
- Strumenti: «Da tarare» se è scaduta solo la taratura (sennò «Da rinnovare»), «scaduta il» (era «scadeva il», tutte le facce), elenco vuoto senza la frase doppia.
- Crediti: senza Ordine scelto (`cfp_ordine` vuoto) il pulsante diventa «Scegli il tuo Ordine» (btn-primary) con la frase «geometri e architetti 60 in tre anni, ingegneri 30 l'anno».
- Scheda del collaboratore allo studio: «📄 Documenti e scadenze» (era «🦺 Documenti e sicurezza»), permesso «Resoconti» (`permNome`, era «Rapportini»), riquadro dell'app «ore, spese e foto» (era «materiali», in adattaMenuProfessionista).
Scene nuove per le foto in docs/foto-studio.js: collaboratori, persona, persona-perm, strumenti, giornate, crediti (aggiungono una collaboratrice, uno strumento con taratura scaduta).
App del collaboratore: vista simulando `MIO.tipoStudio='professionista'` sul conto di Alex (david): «Pratiche di adesso», «Scrivi al titolare», «Segna la giornata» con le ore esatte. ⬜ Ancora non provata con un account vero di uno studio.
⛔ DECISO DA ALEX (28 nov): UNIRE i due «stato» della pratica («A che punto sta» del Comune e «Stato» Da fare/In corso/Fatto). Non fatto in questa sessione (lavoro grosso): primo lavoro della prossima, prima le foto.
Da sapere: «Non è entrato» resta al maschile anche per una collaboratrice (scelta del 27 nov, non toccata).

# 28 NOVEMBRE 2026 — IL GIRO DELLE RICHIESTE: CLIENTE → IMPRESA → CLIENTE (online 922ba34)
Decisione di Alex del 28 nov (prima: modulo «cerca» usato dagli artigiani per farsi pubblicità, 6 richieste su 7; 0 clic su «Voglio contattarlo»; 3 preventivi in 30 giorni, 0 risposte).
**Perché nessuno rispondeva (trovato costruendo):** nel pannello la casella della risposta compariva solo dopo «Genera preventivo con AI»; nel gestionale si rispondeva solo con l'AI (crediti). E l'email «ti ha risposto» al cliente portava alla HOME.
Il giro adesso:
1. Il cliente scrive dalla scheda (`profilo-impresa.html`): schermata «Richiesta arrivata a X» (`mostraRichiestaArrivata`) + email al cliente «La tua richiesta è arrivata» (in `notifica-preventivo.js`, una volta: `arrivata_inviata_at`). Incarichi ai professionisti uguale.
2. All'impresa: email «🔔 Rispondi a Mario — richiesta di sopralluogo a Rieti», pulsante → `pannello-xxx.html?richiesta=ID#preventivi` che apre la richiesta con la casella GIÀ aperta (`window.rispondiA` in `js/richieste-stato.js`; professionisti: script in coda a `pannello-professionisti.html`). Sulla card: pulsante arancione «Rispondi a Mario» + «ti resta 1 giorno».
3. Nel gestionale («Richieste dal sito» → apri): riquadro «Rispondi a Mario» senza AI (`dsScrivi` in `js/gest-richieste-chat.js`): scrive `risposta`/`risposta_at` e chiama `notifica-risposta-*`.
4. La risposta entra nella conversazione della richiesta (`chat_messaggi`, codice in `preventivi.chat_conv` / `incarichi_richieste.chat_conv`): l'impresa la ritrova in **Messaggi**. Il cliente riceve «💬 X ti ha risposto» con link a **`/richiesta?t=<token_cliente>`** (`richiesta.html` + `netlify/functions/richiesta-pagina.js`): legge, risponde; all'impresa l'avviso lo manda `chat-avviso.js` (che ora, se la chat è di una richiesta, manda il cliente su `richiesta.html`).
5. Dopo 2 giorni senza risposta: `netlify/functions/richieste-2-giorni.js` (ogni ora, minuto 41) manda al cliente fino a 3 altre imprese (città scritta, poi provincia dell'impresa scelta; `imprese_pubbliche`; stesso tipo, impresa+artigiano insieme). Una volta (`alternative_inviate_at`), max 7 giorni, max 20 email a giro, SOLO richieste con `arrivata_inviata_at` (le vecchie no). La pagina della richiesta le mostra anche lei.
6. Ricerca senza risultati (`cerca-imprese/artigiani/professionisti`): via il modulo «Fatti chiamare»; restano Forum, «Allarga», «Avvisami» (js/avvisi-clienti.js) e «Iscriviti gratis» (corretto: prima mandava sempre a registrazione-artigiano). `richiesta-cliente.js`: inoltro alle 5 imprese SPENTO (`INOLTRO_SPENTO`), resta salva + email ad Alex per le pagine vecchie in cache.
Pezzi comuni: `netlify/functions/lib/giro-richieste.js` (campi() rende uguali preventivi e incarichi, assicuraConv, avvisaRisposta, alternative, emailPagina = forma delle email della chat). Migrazione `giro_richieste_28nov2026` (`sql/giro-richieste-28nov2026.sql`): 4 colonne su preventivi e incarichi_richieste, `token_cliente` uuid unico. `anon` non legge queste tabelle: il codice non esce.
⛔ I dati del cliente non vanno a nessuna impresa che non ha scelto: le «altre imprese» le sceglie lui dalle schede.
⚠️ Email per richiesta: impresa 1 + cliente arrivata 1 + risposta 1 + (2 giorni) 1. Dentro le 100/giorno di Resend: a migliaia di richieste non basta, va detto ad Alex prima.
Banco a secco: `banco-giro.js` (finto Supabase + finto Resend, 29 verdi, 2 sabotaggi accusati) — sta nel contenitore della sessione, non nel repo. Collaudo dal vivo dopo il push con «PROVA CONTROLLORE» sulla scheda 36: richiesta → 2 email → link del pannello apre la casella → risposta dal pannello (1.500/2.800 € all'italiana) → email al cliente → pagina della richiesta → risposta del cliente → avviso all'impresa → risposta da Messaggi → link del cliente su richiesta.html → risposta dal gestionale. Caso 2 giorni: richiesta con la data indietro di 50 ore.

# 28 NOVEMBRE 2026 — GIRO NUOVO — SESSIONE 10 (parte 1): UN SOLO STATO NELLA PRATICA (studio, online ed8eb79)
Deciso da Alex, foto approvate («ok e pubblica»). Allo studio si vede solo «A che punto sta»; il riquadro «Stato» (Da fare/In corso/Fatto) c'è ma `hidden`.
- `archiviata` si chiama «Finita» (PRATICA_STATI) ed è il «fatto» del lavoro. Nel database restano le DUE colonne, tenute d'accordo in js/gest-scadenze-pratiche.js: `praPunto(l)` (a schermo: stato fatto = Finita, sempre), `praStatoDa(ps,prima)` (Da preparare tiene da_fare/in_corso; Depositata…Approvata = in_corso; Finita = fatto), `praPuntoNome(l)`. Un listener sul change di `#j-pr-stato` sposta il seg nascosto; `saveJob` (nuova e modifica) rimette `stato` dal punto (la data_fatto la scrive il codice di sempre).
- `stato-supa` (gest-finestre-eventi.js): allo studio «Segna finita» scrive anche `pratica_stato=archiviata`; «Riapri» rimette `da_preparare` solo se era archiviata. «Avvia» tolto allo studio (schede, menu, Agenda). «Segna fatto» → «Segna finita».
- Elenco: pallina = punto della pratica (rosso solo se in ritardo; il 🏛 compare solo quando è in ritardo); filtro «A che punto sta» con «Finita»; colonna «A che punto», Cestino (Excel), Elimina reparto usano praPuntoNome. Frase d'aiuto «da preparare, al Comune e finite». Chat: archiviata = «Finita», pratica fatta = finita.
- Anche: pratica dello studio «Resoconti di giornata», «＋ Resoconto da far firmare», «Nessun resoconto.».
- `?v=28nov-s10` su 8 js. Banco ZERO difetti. Scene nuove in docs/foto-studio.js: pratiche, pratica, pratica-stato (SCORRI=…).
Collaudo sul sito vero (ferramenta, faccia studio): nuova pratica Depositata → in_corso; Finita → fatto + data_fatto 28/11; Riapri → da_fare + da_preparare; riga «Da preparare»; filtro «Da preparare 1 · Finita 1». Pratica di prova cancellata (lavori 1 come prima, 0 «PROVA CONTROLLORE»).
⬜ Resta della sessione 10: il giro Assistente, Chat, Scadenze, Report, Tasse, Galleria, Mappa, Cestino, Dati azienda (studio). App del collaboratore con un account vero di uno studio: ancora mai provata.

# 28 NOVEMBRE 2026 — ADMIN «RICHIESTE DEI CLIENTI» CON «DA CONTROLLARE» (online 191d2ba, 3106878)
- In cima le richieste VERE: `preventivi` + `incarichi_richieste` (aggiunta alla whitelist di `admin-dati`), una tabella sola, ultime in cima. Riquadri: richieste, senza risposta, ultimi 7 giorni, da controllare. Filtro «Tutte / Senza risposta / Da controllare» (`#pr-filtro`).
- `_prMotivi(r)` (come `_motiviControllo` delle imprese): telefono (ultime 9 cifre) o email di un'impresa iscritta, o della stessa impresa a cui scrive (con «vedi la scheda»); stesso telefono/email su più richieste; stesso telefono con nomi diversi; caratteri strani, numero straniero, cifre fuori 9-11 (il +39/0039 non conta); nome senza vocali o sotto 3 lettere; testo vuoto o sotto 15 caratteri. Solo a schermo, il database non si tocca.
- Il vecchio «Fatti chiamare» (`richieste_clienti`) sta in fondo in un `<details>` chiuso (`#rc-archivio`).
- Telefono: la tabella diventa schede (`.pr-tab`, sotto 700 px, etichette da `data-l`).
- Cancellate (sì di Alex) le 2 richieste di prova di luglio in `incarichi_richieste` («Rieti», «Mario Rossi (TEST)»).
- ⚠️ Nel file admin.html la scritta «6 settembre 2026 — RICHIESTE DEI CLIENTI» c'è DUE volte (CSS in alto e JS): chi taglia il file con `index()` deve partire dalla funzione giusta, se no duplica mezzo file.
- 28 nov (dopo): admin, «Offerte di lavoro», «Candidati registrati» e «Candidature» = una voce «Lavoro» con 3 linguette (`.lav-ling`, `lavLinguette(id)` chiamata da `showSection`). Le tre sezioni restano coi loro id; le due voci di menu hanno `.lav-dentro` (nascoste). Numeri delle linguette in `_LAV_N`. Candidature ha le sue carte (`#cdt-numeri`).

# 28 NOVEMBRE 2026 — GIRO NUOVO — SESSIONE 10 (parte 2): CONTI E IL RESTO (studio, online d3c4259)
Giro da geometra su Assistente, Chat, Scadenze, Report, Tasse, Galleria, Mappa, Cestino, Dati azienda (+ «Finita» in Assistente, Chat, Report, Calendario, Agenda). Reparto «ferramenta», faccia studio, «PROVA CONTROLLORE», 1440 e 375. «Sì a tutte, ok e pubblica» di Alex (foto prima/dopo mandate).
Difetti sistemati:
- ⛔ Mappa, comune SCRITTO: «Piazza Vittorio Emanuele, Rieti» finiva a Stimigliano/Poggio Mirteto (provincia di Rieti, 26 km) e il punto andava nella pratica (navigatore del collaboratore). `mpTrovaPunto(q,vicino,{voluto:comune})` chiede 8 risultati e prende il primo nel comune scritto; se nessuno: «controlla l'indirizzo» e il punto salvato prima si toglie (dove_lat/lon/km/geo null). Provato dal vivo: «Piazza Vittorio Emanuele II, Rieti» → 0,9 km. Tutte le facce.
- ⛔ Mappa «Chi ci va»: c'erano persone di altri reparti (gest_operatori senza mestiere_id). Ora come Agenda e Calendario.
- ⛔ Assistente, scheda Prezzario: «12.764 voci nel tuo prezzario» (contava la tariffa regionale). Ora `.or(fonte null/mio)`, «N prezzi tuoi». Tutte le facce.
- Elimina pratica: «rimetterla a posto» (gest-finestre-eventi.js).
Fatti col sì di Alex:
- Calendario allo studio parla come «A che punto sta»: legenda «Da preparare / Al Comune / Finita», colore da `praPunto` (`_calCls` in js/gest-schede-clienti.js: Da preparare = ambra anche se lo stato nascosto è in_corso), riquadro del giorno col nome del punto (Depositata…).
- Mappa: legenda «Aperta / Finita», filtro «Pratiche aperte» (traduzione in gest-reparti.js).
- Tasse: `ftCassaPro(az)` (js/gest-fisco-tasse.js) indovina la cassa dall'albo dei Dati azienda (geometr → CIPAG, architett/ingegner → Inarcassa, altrimenti Gestione separata); modulo del profilo vuoto allo studio parte da «Professionista». «Il prezzo giusto» con parole dello studio (auto, programmi, polizza, Ordine; attese in Comune; spese vive in parcella).
- Report: accanto a ogni pratica il punto («Finita · Importo …», `pratica_stato` nella select, `.mlav-pt`).
- Nuova scadenza: pratiche/lavori fatti in fondo con «(finita)» / «(fatto)». Tutte le facce.
- Allo studio «Dati dello studio» (pulsanti `[data-action="azienda"]` in adattaMenuProfessionista; titolo della finestra con _FRASI; manuale della chat in STUDIO_MANUALE, banco-chat-studio 38 verdi).
`?v=28nov-s10b` su 9 js. Banco ZERO difetti. Scene nuove in docs/foto-studio.js: calendario (GIORNO=), mappa, tasse-profilo, tasse-prezzo, report, scadenza-nuova (STUDIO_DATE=1; gest_azienda del banco con albo dei geometri).
Collaudo dopo il push: Assistente «2 prezzi tuoi», 3× «Dati dello studio», legenda e giorno del Calendario, Report col punto, Mappa senza «Chi ci va» (nessuno nel reparto) e «controlla l'indirizzo» → con l'indirizzo giusto 0,9 km, tendina della scadenza con «(finita)» in fondo, domanda «rimetterla». Pulito: lavori 5, clienti 2, scadenze 2, fatture 3, foto 5, ore 1 (uguali a prima); chat di prova buttata con la ×.
Da sapere: `sb.raw('tabella')` è una funzione (non `sb.raw.from`). Nominatim: «Piazza Vittorio Emanuele» senza «II» a Rieti non si trova, si trova solo in altri paesi della provincia.
⬜ App del collaboratore con un account vero di uno studio: ancora mai provata.

# 28 NOVEMBRE 2026 — GIRO NUOVO — SESSIONE 11: CONTROLLO FINALE (online 7622b33)
Un agente separato ha rifatto il giro da zero (impresa e studio, 1440 e 375, «PROVA CONTROLLORE», ferramenta). Conti giusti: preventivo 400,00 = lavoro = bozza 402,00 col bollo, Report = Assistente. Tutto cancellato con sb.raw, conteggi uguali a prima (clienti 2, preventivi 4, lavori 5, fatture 3, operatori 1, ore 1, rapportini 1, spese 0, scadenze 2).
Difetti trovati e sistemati (`?v=28nov-s11` su 9 js):
- ⛔ Giornate: lavoro DOPPIO se nato da un preventivo dopo l'apertura di Giornate (giorLav vecchio). `giorScrivi` chiama prima `giorAssicura()` (js/gest-giornate.js). Provato dal vivo: lo trova, nessun doppione.
- ⛔ Report/Tasse vecchi dopo un salvataggio: `rinfresca` (js/gest-riepilogo-schede.js) con lavori/fatture/preventivi segna anche report e fisco.
- ⛔ Preventivi in forfettario «IVA esclusa»: `_prevForf/_prevIvaEt` in js/gest-ore-spese.js («senza IVA»; totale in alto senza scritta), `renderPreventivi` chiama `fattAziendaPronta()`. Modulo: «Totale» / «Totale scontato»; passaggio a lavoro senza «IVA esclusa» (gest-preventivi.js). Provato dal vivo.
- ⛔ Chat: «[Parla](#)» a schermo → `pulisciMarkdown` fa «Parla» fra «» (i segnalini [apri:…] restano).
- ⛔ 6 richieste con `mestiere_id=eq.null` (400) dalla schermata dei reparti: `renderComputi`, `renderSalTutti`, `renderPreventivi` escono se `curMestiere()==null`. Provato: 0.
- Studio: titolo della finestra «Dati dello studio» (js/gest-azienda.js). Provato.
- Assistente: «1 lavoro… Vale 860,50 € e non è ancora…» (era «Valgono»).
- Scheda del lavoro fatto senza data prevista: «📅 Fatto il 28/11» (studio «Finita il»), non «Senza data».
- Giornate: la casella dice «Cosa avete fatto, note» (prometteva «Spese e note qui», ma le spese scritte lì non si registrano).
Banco ZERO difetti, banco-chat-studio 38 verdi.
Non fatti (da proporre con le foto): vedi LAVORI-APERTI, «28 NOVEMBRE 2026 — CONTROLLO FINALE».
Da sapere: la frase di Squadra «Mandagli l'app» è giusta (il pulsante si chiama «Nuovo invito» solo con l'invito scaduto). Il clone con permesso di push sta in /home/claude/ti-push.

# 29 NOVEMBRE 2026 — L'AI PASSA AI 100 $ DEL PIANO MAX E A SONNET 5.5 (online e041944)
- ⛔ Sonnet 4.5 va in pensione il 30 nov 2026 (dopo: 404). Passati a `claude-sonnet-5-5` chat-gestionale.mjs, ai-claude.js, ai-preventivo-background.js, riepilogo-lunedi.js, promemoria-mattina.js e supabase/functions/ai-generate (controllo_documento, deploy v17). Regole del 5.5: niente temperature/top_p/prefill; `thinking:{type:'between_tools'}` (= come prima, niente pensiero prima di rispondere) + `output_config.effort` (chat e preventivo medium, lunedì/mattino low); nel controllo `thinking:{type:'adaptive'}` (il vecchio «enabled + budget_tokens» dà 400). Il testo si legge filtrando i blocchi `type:'text'`. Nella chat i blocchi `thinking` (thinking_delta + signature_delta) si rimettono insieme e si RIMANDANO interi nel giro dopo. Prezzi 5.5: 2 $ in, 2,5 scrittura cache, 0,10 lettura cache, 10 $ out per milione; il tokenizer conta circa il 30% di token in più.
- Provato dal vivo: chat con attrezzi (clienti e fatture, 0,067 $, era 0,08), controllo AI (refuso, piatto doccia, voci mancanti, 7 s), ai-claude («OK», 3 s). Prove cancellate.
- Chiave: Netlify ANTHROPIC_API_KEY (Production e Deploy Previews) = «gestionale-max-sempre» (…-wAA, senza scadenza) dell'organizzazione «Alex's Individual Org» (Console pintoalessio@icloud.com), collegata ai 100 $/mese di crediti API del piano Max. Ricarica automatica (sotto 10 $ → 50 $) con Visa •••• 7337. La chiave vecchia (…JQAA) stava in un altro account; «gestionale-max» (30 giorni) non serve e scade il 29 dic. Le chiavi le incolla Alex: Claude non maneggia chiavi segrete.
- ✔ 29 nov: su Supabase il segreto ANTHROPIC_API_KEY (ai-generate, ai-cantiere, ai-capitolato, ai-correggi, ai-didascalia, ai-fattura) è la chiave «supabase-max-sempre» (…8wAA, senza scadenza) della stessa organizzazione, incollata da Alex. Provati dal vivo controllo_documento (Sonnet 5.5) e dati_cliente (Haiku 4.5).
- ✔ 29 nov (mattina): HAIKU 5.5 (`claude-haiku-5-5`, 0,10 $ / 0,50 $, era 1 $ / 5 $). **Supabase GIÀ ONLINE e provato dal vivo** (versioni: ai-generate v19, ai-cantiere v12, ai-capitolato v6, ai-fattura v3, ai-didascalia v3, ai-correggi v5): ogni chiamata ha `output_config:{effort:'low'}`, niente `thinking`, `max_tokens` DOPPIO (il pensiero conta dentro), testo letto cercando il blocco `type:'text'`, prezzi euro 0,092 / 0,46. Provate con dati «PROVA CONTROLLORE»: preventivo bagno 8 mq (18 voci, 7.739 €, IVA 10) e ristrutturazione 90 mq (35 voci, 55.977 € = 622 €/mq, dentro 600-800), cliente, lavoro (giovedì giusto), rapportino (ore e spesa), fattura da foto (righe e totale giusti), didascalia da foto, capitolato + controllo, correggi (testo e giornata), comando voce, resoconto, scrivi meglio, domanda fisco (INPS ≈7.850 €). Costo misurato nel registro: preventivo ≈0,0027 € l'uno (prima ≈0,027), fattura da foto 0,0003 €, correggi 0,0001 €. Tempi preventivo grande 19-24 s (prima non misurati). Piccolo difetto visto: «Scrivilo meglio» aggiunge «Cordiali saluti»/«Buongiorno» anche se non c'erano.
- ✔ 29 nov (09:15): **Netlify ONLINE con Haiku 5.5** (push →b00903f←) e provato dal vivo: ai-cliente (condominio con P.IVA e telefono giusti, 0,00015 €), ai-pratica (CILA, protocollo, foglio/particella/sub, data 20/11, 0,00019 €), ai-orienta (artigiano, 2,7 s), ai-claude «supporto» (risponde, 5 s). ⬜ Da guardare da Alex: su Netlify la variabile `AI_ORIENTA_MODELLO`, se esiste, deve valere `claude-haiku-5-5` o va tolta (da qui non si legge). ⬜ Il costo vero si guarda fra qualche giorno sulla Console (Costo) e in `ai_usage_log.cost_eur`.
- Costo della chat: il pacco fisso (istruzioni ~8.700 + 19 attrezzi ~6.600) è uguale per tutti e già in cache condivisa, ma la cache dura 5 minuti: con poche imprese ogni domanda la riscrive. Pacchetti di messaggi venduti a 2,3–3 centesimi: da decidere con Alex se alzarli o alleggerire la chat.

- 29 nov 2026 (sera) — Noleggio sul telefono: le →36← rosse «esce dallo schermo di →51← px» erano un falso allarme del banco (lo zoom .88 della pagina: 375÷0,88−375). Il banco ora misura `scrollWidth − clientWidth`. Difetto vero: menu «Rimanda» dei promemoria usciva a destra (`gestionale-noleggio.html`, riga `.nol-rim-pop`). App operaio: →10← pulsanti da 39-42 px portati a 50 nel codice (=44 veri con lo zoom .88), una regola in `gestionale-operatore.html`. Banco: Noleggio e app ZERO difetti a 375 e 360.
- 1 dic 2026 (sera): gestionale-sito.html basta da sola (Dati azienda, Documenti, SDI ricevute, Spese di famiglia, fattura a mano via fattura-a-mano.js nella coda di fatture_pubblicita). Dettagli in LAVORI-APERTI.md.

## 22 dicembre 2026 — I mezzi nell'app dell'operaio, seconda parte

Alex ha mandato le foto dell'app del suo capo (ImmiGreer) e approvato l'anteprima.
- La voce «Mezzi» si vede sempre a chi ha il permesso, anche con zero mezzi (nascosta sembrava un guasto).
- Foto del mezzo (la mette il titolare in Modifica mezzo), foto e «pulito» al rientro, benzina con scontrino
  (entra nei Rifornimenti del titolare; se l'operaio ha UNA carta sua, la carta si scala), meccanico / gommista / pulizia
  (`gest_mezzi_interventi`), «Ho già fatto il giro» (`segnato_dopo`: il titolare legge «scritto dopo»), scheda con scadenze e i propri giri.
- Meccanico, gommista e pulizia NON entrano in Report e Tasse: lì conta la fattura, se no si conterebbe due volte.
- File: `gestionale-foto`, `<impresa>/mezzi/<mezzo>/scheda/` e `/<operatore>/` (regola in `gest_puo_file`).
- SQL eseguito: `sql/2026-12-22-mezzi-app-operaio-2.sql`. Banco: `node tools/banco-mezzi-operaio.js` (78 prove).
