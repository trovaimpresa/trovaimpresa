# LAVORI APERTI — TrovaImpresa

Il quaderno dei lavori a metà. SOLO voci ancora aperte, una riga ciascuna:
**cosa · dove · cosa manca**. Sfoltito il 29 nov 2026: tutto il vecchio sta in
`docs/storia/lavori-aperti-storia.md` (cercare lì il racconto di una voce).
⛔ Una voce chiusa si TOGLIE da qui lo stesso giorno (una riga nella storia
dell'argomento, in `docs/storia/`). Tenerlo sotto le →150← righe.

Ultimo aggiornamento: 2 dic 2026 («Contabilità» nel gestionale delle imprese) · prima: 2 dic 2026 (contabilità sito passo 7, assistenza nei moduli) · prima: 2 dic 2026 (contabilità sito passi 1–6) · prima: 1 dic 2026 notte (risposte di Lucia segnate, «Manda a Lucia» automatico online →bd454c8←) · prima: 1 dic 2026 sera tardi (data_pagata pubblicità) · prima: 1 dic 2026 sera tardi (spese per email, Lucia con vendite) · prima: 1 dic 2026 sera (contabilità sito da sola) · prima: 1 dic 2026 (fatture ricevute dallo SDI, nome «Gestionale contabilità sito») · prima: 29 nov 2026 (sera: Noleggio e app operaio a 44 px veri sul telefono, banco a ZERO; in pubblicazione).

## ⚖️ Da decidere con Alex (prima di tutto)
- **Chat con AI: alleggerire il pacco fisso** · 29 nov: tolti i DOPPIONI tra istruzioni e attrezzi (non il manuale né i prezzi di riferimento): istruzioni →27.810←→→26.338← caratteri, attrezzi →21.159←→→20.251← (totale →-4,9 %←, non →10←-→15 %←: il resto è manuale e prezzi, ogni riga serve). Banco `tools/banco-chat-studio.mjs` →38← verdi. ✅ ONLINE (commit →5aa3efe←, Netlify ready) e collaudato dal vivo il 29 nov (impresa + studio): conti, agenda, «lavori aperti», dentro un preventivo, scadenza e preventivo che aprono il modulo, pratiche allo studio: tutto come prima. Una sola risposta con →3.782,00← invece di →3.782,10← (le altre due giuste, controllate sul database): da tenere d'occhio. 29 nov (sera): provati dal vivo anche il computo con l'AI (→11← prezzi proposti in →18← s, nulla scritto nel database) e «che telefono ha…» (numero giusto). Chat di prova cancellate. Variabili Stripe: tolte da Netlify `STRIPE_PRICE_GESTIONALE_ANNUALE`, `STRIPE_WEBHOOK_SECRET_LEAD`, `STRIPE_PRICE_GESTIONALE_MENSILE` (ok di Alex 29 nov; nel codice resta solo un commento).
- **I negozi sono una strada da percorrere?** · quasi zero iscritti · se sì: la fila A1–A5/B1–B7 del 9 set (nome vero in vetrina, «Negozi» nel menu, `<form>` nelle registrazioni, «Dal sito», Assistenza, Chat AI nel gestionale negozio).
- **IVA e quadro economico nel computo privato** · per Claude l'IVA sta nel preventivo · chiedere prima.
- **«Sei anche un professionista?» su tutti i dispositivi** · oggi si ricorda solo sul telefono · serve una colonna nel database.
- **Titolo del riquadro «Avvisami»** nelle ricerche · dice ancora «Sei un cliente e non hai trovato…» · cambiarlo?
- **Logo di TrovaImpresa nella barra della scheda pubblica** (oggi lo sostituisce quello dell'impresa) · due foto affiancate e scegliere.
- **Orari delle imprese** · colonna vuota per tutte · contare, poi riempire o togliere.
- **Stripe**: rimborso di un ANNUNCIO non gestito (`stripe-webhook-pubblicita`) e contestazione carta (`charge.dispute.created`) non ascoltata · tappare ora o quando capita.
- **Elimina preventivo** c'è solo in `pannello-artigiano.html` · metterlo negli altri 3?

## 📝 Note-agenda dei pannelli (5 dic, commit bdf1f3e, pubblicato e collaudato)
- Codice: `js/note-agenda.js` (nei 3 pannelli) · `netlify/functions/note-avvisi.js` (ogni 5 min) · `sql/note-agenda.sql` ESEGUITO. Collaudo sul sito vero: salva/modifica/elimina con foto+PDF, file cancellati insieme alla nota, 3 pannelli, 1920 e 375.
- **Manca solo la prova di Alex dal telefono**: Parla, Vocale e la notifica «Avvisami» (scrivere una nota con avviso fra 10 minuti: suona? il telefono deve avere le notifiche accese in Dati azienda). Se funziona, togliere questa voce.

## 🔴 Sito web per le imprese (4 dic, servizio a pagamento: Base 9 €/mese·89 €/anno, Star 29 €/mese·290 €/anno)
- Codice: `js/sito-web-comune.js` (colori, prezzi, limiti: UN posto) · `js/sito-web-pannello.js` (carta + questionario nei pannelli impresa/artigiano/professionisti) · `sito.html` (stampo Base/Star) · `netlify/edge-functions/sito-host.js` (nome.trovaimpresa.com → stampo su «/», e titolo/descrizione scritti dal server anche su /sito/*) · regola `/sito/*` in `netlify.toml` · `crea-checkout-sito.js` (prezzi con `price_data`; dal 4 dic sera NIENTE mese gratis: si paga da subito, decisione di Alex) · rami `sito-base`/`sito-star` in `stripe-webhook-abbonamenti.js` (PRIMA del ramo premium: accende, pausa su disdetta/rimborso).
- DB: `siti_imprese` + `sito_pubblico()` + `sito_indirizzo_libero()` — `sql/2026-12-04-siti-imprese.sql` ESEGUITO (lucchetto: stato/Stripe li scrive solo il server). Prova in transazione annullata: 11/11.
- Banchi: `/home/claude/banco-sito-web/banco.py` 136/136 (pannelli + stampo 1920/1440/375) e `banco-stripe.js` 27/27; sabotaggi accusati.
- Sottodomini: FATTI con Cloudflare (CNAME `*` Proxied + Worker `trovaimpresa-sottodomini`), guida `docs/cloudflare-sottodomini.md`. Titolo/descrizione/canonical/og: scritti dal server in `sito-host.js` (4 dic sera, banco `node tools/banco-sito-meta.mjs` 18/18); `titoloDescr` è copiata uguale in `sito.html`.
- Collaudo dal vivo 4 dic sera: provacollaudo.trovaimpresa.com con titolo/descrizione/canonical giusti; riga di prova cancellata. Worker cambiato (chiede `/sito/nome`, copia in `docs/cloudflare-sottodomini.md`).
- Logo e locandina (solo Star, 4 dic sera): `js/sito-logo.js` (3 stampi di logo, icone dei lavori in UN posto, locandina A4 → PDF con QR) · domande 9-10 del questionario · colonna `siti_imprese.logo` + `sito_pubblico` con `logo` (`sql/2026-12-04-sito-logo.sql` ESEGUITO) · nel menu del sito Star. La locandina si scarica solo a Star acceso.
- 6 dic FATTO (→256424e←): pulsante «Scarica i miei testi e le mie foto» (zip fatto nel browser, sito acceso o in pausa) · Star: controllo vero del .it col WHOIS del Registro (`netlify/functions/dominio-libero.js`, poi DNS) · anteprima Star con www.nome.it · `sito.html` `zonePulite()` (niente «Rieti e rieti»).
- 6 dic: PUNTO 4 FATTO (→afb836f← + →1883cbb←): Termini §7 — .it registrato a mano su Aruba con l'impresa intestataria, compreso nello Star; codice di trasferimento per email a info@ entro 5 giorni lavorativi, fino alla scadenza del dominio; account chiuso = sito cancellato SUBITO (elimina-account.js cancella subito). `elimina-profilo.html`: avviso «il sito si cancella subito» + pulsante al pannello `?sito=1` (con `#sito-web` il pannello non apriva la sezione); chi ha SOLO il Sito web attivo ora vede «prima disdici il Sito web» (errore `sito_attivo`, collaudato dal vivo con info@).
- 6 dic: comprato su Aruba admintrovaimpresa.it (ordine MO22512053, intestato ad Alex, «in attesa di attivazione»; il 6 dic alle 7:50 il registro .it diceva ancora «non esiste»): quando è attivo, aggiungerlo come dominio su Netlify + record DNS su Aruba.
- 6 dic: PUNTO 5 FATTO: domanda 11 «Vuoi anche un'email col nome della tua impresa?» (solo Star; no / inoltro Gratis / casella A pagamento) → colonna `siti_imprese.email_impresa` (`sql/2026-12-06-sito-email-impresa.sql` ESEGUITO, non in `sito_pubblico`). Le risposte: `select email_impresa, count(*) from siti_imprese group by 1`.
- 6 dic: PUNTO 5B DECISO (Alex «ok»): la **casella email col nome dell'impresa** si vende SOLO a chi ha il Sito Star (serve il suo dominio .it), come extra IN PIÙ sopra lo Star: **→4← €/mese o →39← €/anno per 1 casella**. Fornitore: **Aruba**, nello stesso pannello del dominio (niente record da toccare). Costo per noi: pacchetto «Dominio con email» (5 caselle da 1 GB) rinnovo →16,49← €+IVA/anno contro →11,99← del solo dominio = circa →4,50← €+IVA/anno in più. Limite: 1 GB si riempie (GigaMail 5 GB, rinnovo →9← €+IVA/anno). Confronto (6 dic): Zoho Mail Lite →0,90← €/mese, Register Email Pro da →2,33← (pieno →5,55←), Microsoft 365 Basic →6,07←, Google Workspace Starter →6,80← (annuale). Il prezzo paga soprattutto il nostro tempo (creazione, guida al telefono, assistenza). Si COSTRUISCE solo quando la prima impresa sceglie «A pagamento» (prezzo Stripe, testo nella domanda 11, Termini).
- 6 dic: PUNTO 6 FATTO: blocco «Perché si paga ogni mese?» su /sito-web (fascia `#perche-si-paga`, dopo «Con il Sito Star…») e nella vetrina dei pannelli (`.sw-vt-perche` in `js/sito-web-pannello.js`, nascosto a chi ha il sito attivo). Frasi controllate: portale Stripe disdetta a fine periodo, `sospendiSito` tiene testi e foto, elimina-account cancella subito. Anteprima approvata da Alex.
- 6 dic: **POTENZIARE IL QUESTIONARIO** (piano a 4 gradini approvato da Alex: 1 colori+scritture · 2 parte in alto (Base 2 stili, Star 4) · 3 sezioni (Base mostra/nascondi, Star anche ordine; testata prima e contatti ultimi fissi) · 4 ritocchi solo Star (scuro, pulsanti, foto griglia/scorrimento)). GRADINO 1 FATTO (→26a71b9← + →0d863fc←): 16 colori in `SITO_COLORI` (le 6 chiavi vecchie intatte), 4 scritture `SITO_CARATTERI` (file in `/fonts`, niente Google), `sitoVariabili()` → `--t2` testo sui pulsanti e `--c2s` icone (scuro se il colore e' chiaro: cambia anche Rosso/Verde/Grafite/Azzurro/Terra, voluto). Colonna `siti_imprese.aspetto` jsonb (`sql/2026-12-06-sito-aspetto.sql` ESEGUITO, check oggetto ≤4000) + `sito_pubblico` con `aspetto`. Scrittura dentro la domanda 5 (le altre domande non cambiano numero). Collaudo dal vivo col sito di Alex (Cantiere+Robusta, poi rimesso Blu+Moderna). GRADINO 2 FATTO (6 dic, foto approvate da Alex): `SITO_TESTATE` + `sitoTestata(piano,k)` in `sito-web-comune.js` (Base: colore/foto; Star: foto/colore/meta/logo; senza scelta = come prima, Base colore e Star foto; `aspetto.testata` si salva solo se l'impresa tocca uno stile). `sito.html`: `testaStar()`, Base `.testa.su-foto`; «Foto a metà» senza foto → colore; «Logo grande» toglie il logo dal menu. Questionario: «La parte in alto» nella domanda 5 (ora «Il colore e la grafica») con disegnini, «Come viene» cambia insieme (sistemato anche il logo Star schiacciato nel quadratino a 1920). Banco `/home/claude/prove/banco.py` 40/40 (siti vecchi identici al codice di prima, 16 casi), sabotaggi accusati. Prossimo: GRADINO 3 (sezioni) → chiave `aspetto.sezioni`. Spunti da Aruba: scrivere su /sito-web «aggiornamenti, sicurezza, copie: ci pensiamo noi»; pulsante «torna a com'era prima» (piu' avanti).
- Resta: **A) admintrovaimpresa.it** — registrato da Aruba il 6 dic alle 7:35 (stato ok) ma alle 8:00 ancora NXDOMAIN senza NS: riprovare, poi aggiungerlo su Netlify (con www) + record DNS su Aruba e collaudare https · foto automatiche da Instagram (solo Star, più avanti).

## 🔴 Richiamo a chi non è mai entrato nel pannello (4 dic, riga 4 del piano)
- `richiamo-pannello.js` ogni mattina 6:00 UTC: giro 1, poi giro 2 dopo 3 giorni a chi ancora non entra; max 50/giorno insieme alle programmate. Pulsante personale `entra-pannello.html?t=` → `entra-diretto.js` (una volta sola, 7 giorni, impronta sha256 in `accessi_diretti`) → `conferma.html?accesso=1`. Lista: `richiamo_mai_entrati()` (→104← il 4 dic). Spegnere: `sito_impostazioni` chiave `richiamo_pannello` = `spento`. `sql/2026-12-04-entra-diretto.sql` ESEGUITO. Banco `/home/claude/banco-richiamo/banco.js` 21/21.
- Aperture Resend accese con sottodominio `links.trovaimpresa.com` (clic SPENTI): manca il CNAME `links` → `links2.resend-dns.com` su Aruba.

## 🔴 Lucia — dopo il «Manda a Lucia» automatico (1 dic, ONLINE →bd454c8←)
- Automatico FATTO: `lucia-mese.js` il giorno 1 alle 6:05 (riprova il 2 e 3), registro `sito_lucia_invii`. Primo invio vero: 1 gen 2027 (dicembre). Risposte e decisioni in `docs/da-confermare-al-commercialista.md` §8.
- In attesa da Lucia (WhatsApp): Redditi PF o 730 · Gestione Separata 24% o →26,07←% (se 24%: cambiare il conto in `js/gest-fisco-tasse.js`).
- Alex: caricare le spese di ottobre e novembre, poi «Manda a Lucia: novembre» col tasto.
- Chiedere ad Alex: togliere la voce «Spese di famiglia» (Lucia le prende da sola con lo SPID)?
- 2 gen 2027: controllare in «Da fare oggi» e in `sito_lucia_invii` che dicembre sia partito.
- Promemoria del 25 (`lucia-promemoria.js`, 6:20 Roma): mese senza spese né vendite, o spese «da controllare»/senza ricevuta → UNA email ad Alex (chiave `lucia-promemoria-AAAA-MM`). Banco `tools/banco-lucia-promemoria.js` ZERO difetti (→13← casi), →6←/→6← sabotaggi. Primo vero: 25 dic 2026.
- Spese per email: webhook Resend acceso, le prove del 1 dic erano spedite DRITTE a ricevute@spese. Manca la prova vera da contabilita@ (inoltro Aruba) e le regole di inoltro dalle caselle dei fornitori.

## 🟢 Fatture ricevute dai fornitori (1 dic, ONLINE →3fe81fb←)
- Codice JKKZDGR già registrato da Alex all'Agenzia. «Attiva la ricezione» premuta dal vivo sull'account del fondatore (prod, 1 dic 13:33): anagrafica Openapi prod creata, `gest_sdi_ricezione` prod ok. `sdi-ricevuta` respinge chi non ha il segreto (→401←).
- Il fondatore riceve sempre sbloccato (`incluso()` riconosce le sue email: il suo chat_pro è scaduto l'8 nov) →096154f←.
- Nuovo `ric_recupera` (lib/sdi-ricezione.js `recupera`): chiede a Openapi `GET /invoices?type=1&recipient=<piva>` e passa ogni fattura da `ricevi()`. Parte dopo «Attiva» e con «Aggiorna la lista». Dal vivo: Openapi ha risposto →0← fatture.
- Riquadro «Fatture elettroniche arrivate dallo SDI» in «Acquisti» provato dal vivo con una riga finta (1920 e 375), riga cancellata.
- Resta: alla prima fattura vera (Aruba/Openapi) controllare che arrivi da sola; se Openapi continua a dare 0 con fatture già emesse, provare il filtro `recipient` con «IT» davanti.

## 🔴 Dati per la fattura dal link (1 dic, sera)
- Fattura pubblicità ferma per i dati (`attesa_dati`) → UNA volta email all'impresa + stesso testo nei «Messaggi da TrovaImpresa» del pannello (link cliccabile, `js/pannelli-supporto.js` v=4) → `dati-fattura.html?t=<token_dati>` → `dati-fattura.js` salva in `dati_fatturazione` e sveglia tutte le sue fatture ferme (anche i rinnovi). `sql/2026-12-01-dati-fattura-link.sql` ESEGUITO (`token_dati`, `email_dati_il`). Banco `/home/claude/banco-dati/banco.js` 16/16, 4 sabotaggi accusati.
- Primo caso: Silvio Munerotto (→10← € del 27 nov, fattura entro il 9 dic). Resta: controllare che email e messaggio partano, e che la fattura parta quando scrive i dati.

## 🔴 Spese per email + «Manda a Lucia» con vendite (1 dic, sera)
- Giro: fornitore → `contabilita@trovaimpresa.com` (ALIAS Aruba, gira a `ricevute@spese.trovaimpresa.com` + copia a info@) → Resend (sottodominio `spese.trovaimpresa.com` solo ricezione, verificato; MX/TXT su Aruba) → webhook firmato `spese-email-background.js` (env `RESEND_WEBHOOK_SECRET_SPESE`) → spesa in Acquisti del reparto TrovaImpresa + PDF in gest_foto. Lettura con Haiku 5.5; dubbi (USD, importo, data, fornitore nuovo, provenienza, niente allegato, non passata da contabilita@) → `da_controllare` = riga rossa «Controlla» → «Conferma». Doppioni (stesso fornitore+importo ±3 gg) uniti. Registro `sito_email_spese`. `sql/2026-12-01-spese-da-email.sql` ESEGUITO.
- «Manda a Lucia»: vendite (fatture emesse del reparto) + riassunto PDF in cima (`lib/riassunto-lucia.js`, pdf-lib); zip WhatsApp con lo stesso PDF (`solo_pdf`) + elenco-vendite.csv.
- Banchi: `/home/claude/banco-email/banco.js` 17/17 (5 sabotaggi accusati) · `/home/claude/banco-lucia/banco.js` 11/11 (2 sabotaggi accusati) · banco gestionale ZERO.
- Resta: prova dal vivo con una ricevuta vera (vedi sotto) · se Aruba toglie l'header con contabilita@, le spese dei fornitori arrivano tutte rosse «non passata da contabilita@» → togliere quel controllo.

## 🔴 Gestionale contabilità sito TrovaImpresa (1 dic, ex «Gestionale TrovaImpresa Alessio») · `gestionale-sito.html`
- Pagina solo per il fondatore, dal pannello admin (pulsante viola sotto «Apri il Gestionale»). Voci: Da fare oggi · Fatture ai clienti (gest_fatture reparto «TrovaImpresa» + coda fatture_pubblicita) · Spazi venduti (annunci_pubblicitari pagato) · Acquisti e abbonamenti (gest_fornitori/gest_fatture_fornitori/gest_foto.spesa_id: le stesse del gestionale) · F24 e bollo (bollo 2 € per trimestre dalle fatture emesse) · Documenti (doc_azienda). Codice: `js/gestionale-sito.js`, `netlify/functions/manda-lucia.js`.
- `sql/2026-12-01-gestionale-sito.sql` ESEGUITO il 1 dic (provenienza, pagata_con, abbonamento, mandata_lucia_il, gest_foto.spesa_id, tabella sito_impostazioni).
- «Manda a Lucia»: email con elenco + ricevute (manda-lucia.js) oppure pacchetto .zip per WhatsApp. L'email di Lucia la scrive Alex nella pagina.
- Banco: `/home/claude/banco-sito/banco.py` (finto Supabase) 40 controlli verdi a 1920 e 375; sabotaggio (spesa fuori reparto) accusato.
- Resta: ricevute in Word non accettate (il deposito prende solo PDF e foto).
- 1 dic (sera) · la pagina basta da sola, zero link a `gestionale-app.html`: **Dati azienda** (con inizio attività e ATECO, colonne nuove `sql/2026-12-01-azienda-inizio-ateco.sql` ESEGUITO; campi facoltativi anche nel gestionale), **Documenti** (aggiungi/apri/modifica/elimina nel Cestino con la scadenza), fatture **SDI ricevute** (PDF/XML/«Segna vista»), **Spese di famiglia** (tabella `sito_spese_famiglia`, ricevute in `<utente>/documenti/famiglia/`, «Manda a Lucia» per anno: email `manda-lucia` tipo famiglia o zip), **Fatture ai clienti** (PDF da Openapi = `sdi.js` azione `pdf`; «Segna pagata»; **fattura a mano** e «Scrivi tu i dati» per un incasso fermo → `fattura-a-mano.js` → stessa coda/numero/conti della pubblicità, colonne `dati_cliente`, `descrizione`, `modo` in `fatture_pubblicita`: `sql/2026-12-01-sito-famiglia-fattura-mano.sql` ESEGUITO). F24: tolto il link a «Tasse e fisco». Banco `/home/claude/banco-sito/prova.py` 60/60 a 1920 e 375, 2 sabotaggi accusati; banco gestionale ZERO difetti.
- 1 dic (sera, 2) · **Quanto mettere da parte** in «F24 e bollo» + riga in «Da fare oggi»: conti di `js/gest-fisco-tasse.js` (ftStima/ftProiezione/ftScadenze, caricato in gestionale-sito.html), profilo `gest_fisco_profilo`, incassi = fatture PAGATE di tutti i reparti + pubblicità pagata senza fattura (`fatture_pubblicita` senza `fattura_id`); giorno dell'incasso pubblicità = `pagato_il` (non la data della fattura). Tasti 15%/5% salvano `aliquota_5`. Banco finto (`/home/claude/prova-sito/`, non resta) + 2 sabotaggi accusati; banco gestionale ZERO.
- 1 dic (sera, 3) · `crea_fattura_pubblicita`: `data_pagata` = giorno di Roma di `pagato_il` (prima era il giorno della fattura) — `sql/2026-12-01-fattura-pubblicita-data-pagata.sql` ESEGUITO, provato (31 dic 23:30 UTC → 1 gen 2027, seconda chiamata = stessa fattura), nulla rimasto. `fattura-a-mano.js`: «data nel futuro» ora col giorno di Roma.
- Incasso →12← € del 7 set 2026 senza fattura: Alex ha deciso di lasciare stare (1 dic). Gestione Separata: vedi la voce «Lucia» in cima.
- 2 dic 2026 · **Potenziamento passi 1–6** (foto approvate da Alex una per una): 1) bollo con «Entro il» (regola in UN posto: `ftBolloEntro` in `js/gest-fisco-tasse.js`, la usa anche `ftBollo` del gestionale: stesse date su →84← casi, unica differenza giusta 29 feb 2028), bolli di TUTTE le fatture emesse (non solo del reparto), 4° trimestre dell'anno prima visibile fino alla scadenza, numero rosso su F24 a 15 giorni, «fatture nel ANNO» solo dell'anno, SDI ambiente chiesto una volta; 2) «Prossime scadenze» in cima a «Da fare oggi» (ftScadenze + documenti + note + spazi senza rinnovo, 60 giorni); 3) «Il conto del ANNO» in F24 (incassi − spese − tasse = ti resta) + barra soglia forfettario (FT_SOGLIA_FORF/FT_USCITA_FORF: **Legge di bilancio 2027 forse 100.000/115.000 per le imposte, IVA 85.000: aggiornare quando approvata**), `eur()` col punto delle migliaia; 4) «Quanto costa il sito al mese» in Acquisti (abbonamenti ultimi 3 mesi, «disdetto?» dopo 45 giorni); 5) profilo fiscale dentro la pagina (stessa tabella `gest_fisco_profilo`, domande secondo forma/regime/cassa); 6) Acquisti: filtro anno + Cerca, «Manda a Lucia: tutto l'anno», «Pagata con» con Amex/Nexi/Carta privata. Banco `/home/claude/prova-sito/banco.py` (finto Supabase con filtri): →108← aperture a 1920 e 375 senza errori, sabotaggio accusato; banco gestionale ZERO.
- 2 dic 2026 · **Passo 7: assistenza nei moduli** (fattura a mano / «Scrivi tu i dati», spesa, documento, nota, profilo fiscale, dati azienda): rosso «DA CORREGGERE» / arancio «DA GUARDARE» / verde, uscendo dalla casella e col tasto «Controlla che sia giusto»; AI solo nella fattura a mano («1 credito», `ai-generate` controllo_documento). Le regole in UN posto: **`js/ctr-regole.js` (CtrRegole)**, usato anche da `gest-ai-moduli.js` (cliente, azienda, P.IVA/CF/IBAN/email: →40.000← confronti, →0← differenze) e dal noleggio (`caselle-controllo.js`). Il Salva ferma solo quello che fermava già prima. `spese-email-background.js`: `abbonamento` = dominio noto O fornitore in `CtrRegole.ABBONAMENTI` (require di `../../js/ctr-regole.js`, verificato col pacchetto zisi).
- 2 dic 2026 · **«Tasse e fisco» si chiama «Contabilità»** (deciso da Alex: niente voce doppia) e si adatta al regime: barra della soglia del forfettario (`ftSoglia`, usata anche dal sito), ordinario con spese vere + IRPEF a scaglioni + addizionali (Lazio dal CAP, altre Regioni 1,23% di base, comune 0,8%), Srl con IRES 24% + IRAP (Lazio 4,82%); profilo fiscale con `CtrRegole.profilo` (caselle rosse/verdi). Conti solo in `js/gest-fisco-tasse.js`. Banco ZERO. Resta: addizionali esatte delle altre Regioni; spesa/incasso dei moduli Fornitori/Fatture hanno ancora le loro regole (non CtrRegole); soglia 2027 (100.000/115.000) quando la legge è approvata.

## 🟢 Reparto «Documenti» (1 dic, ONLINE →c3c32a6←)
- ONLINE dal 1 dic (collaudato dal vivo: aggiungi, scadenza in Scadenzario e Calendario, link pubblico →400← / firmato →200←, Cestino con la scadenza, dati di prova cancellati). Voce «Documenti» in «Conti e documenti» (impresa · artigiano · studio, stesso `gestionale-app.html`), `js/gest-documenti-azienda.js` (v=1dic-doc). Elenco a schede (ultimi salvati in cima), «Apri» → scheda con «Apri il file» (link firmato →300← s), Modifica/Elimina dentro. Nome · categoria (P.IVA, assicurazione, DURC, visura, contratti, altro) · scadenza facoltativa.
- Deposito: bucket `gestionale-foto` + `gest_foto` (tipo `doc_azienda`, colonne `categoria` e `scadenza`). File in `<utente>/documenti/`, chiusi ai collaboratori (`gest_puo_file`, stesso trattamento di «attestati») e righe chiuse (`foto_read`/`foto_insert`). `sql/2026-12-01-documenti-azienda.sql` ESEGUITO il 1 dic (migrazione `documenti_azienda_1dic2026`), registrato in `js/fondatore.js` PROVE.
- La scadenza è una riga di `gest_scadenze` con `documento_id`: da sola in Scadenzario, Calendario, email del mattino. Il Cestino la porta con il documento (`CEST_FIGLI.gest_foto`).
- Banco `node tools/banco-gestionale.js app` → ZERO difetti. Prova con clic veri sul finto (aggiungi, senza nome/file, modifica, data tolta, elimina): →14← su →15← (la 15ª era una frase troppo stretta della prova).
- Resta: Alex carica i suoi due PDF (certificato P.IVA, delega CAF) e li riapre; la prima email del mattino con una scadenza documento (non provata: legge `gest_scadenze` come mezzi/fornitori). Poi chiudere questa voce.
- Fuori da questo lavoro: noleggio (`gestionale-noleggio.html`) non ha «Documenti»; bucket accetta solo PDF e foto (niente Word).

## 🔴 Pubblicità a 3 pacchetti (1 dic)
- Fatti e online: pacchetti Piccolo/Medio/Grande (→63be1e2←, →55508f2←, →28481a0←), «Guarda il tuo logo qui» (→1a55250←), lavoro C schermi piccoli (→6f85f16←: a →1366←/→1440←/→1536← si vedono tutti e 3; a →1280← solo il Grande).
- DECISO 1 dic: riga «Sui computer piccoli: nella fascia larga, a turno.» sotto i pacchetti · «Metti TrovaImpresa sul telefono» nascosta su pubblicita.html · fascia «Trova un'impresa» (→17← €) resta a parte, fuori dai pacchetti.
- DECISO (30 nov, non riaprire): gli altri →8← spazi fuori dai pacchetti restano comprabili sotto «Vedi tutte le posizioni».
- ✅ D (1 dic): con la città nota (link o passo 2) si leggono gli spazi venduti lì: pacchetto con 2 lati venduti = «Esaurito a <città>» (grigio, non si clicca); nelle 14 posizioni «Preso»; al passo 2 avviso rosso + «Cambia pacchetto» e «Continua» spento. Funzioni `aggiornaPresi`/`mostraPresi` in pubblicita.html.
- ✅ 1 dic: riquadro «La tua pubblicità» nei pannelli impresa · artigiano · professionisti (`js/pannelli-pubblicita.js`): scheda, viste/clic da `loghi_statistiche`, «Tieni questo spazio · 5 € al mese» (pk=piccolo) e «Scegli un posto migliore»; chi paga vede «attivo fino al…», chi non ha logo «Metti il logo».
- ✅ 1 dic (sera): «Avvisami quando si libera» sui pacchetti esauriti (lista d'attesa, mail a tutti quelli in lista, `controlla-scadenze-pubblicita.js`); riquadro pannelli con viste e clic a 0 → frase «I numeri arrivano appena i clienti visitano la tua città» (`?v=3`). Aperto: `js/pannelli-vari.js` (finestra lista d'attesa) conosce solo attesa/offerto, non «avvisato» → decidere se mostrarlo.

## 🔴 Messaggi nel pannello (iniziato 30 nov)
- Deciso con Alex: si ALLARGA la chat che c'è (`supporto_messaggi`, «Parla con TrovaImpresa»), niente tabella nuova. Card «Messaggi da TrovaImpresa». Email «a tutte» con l'invio unico (Broadcast) di Resend, perché il tetto è →100← al giorno e le imprese →300←.
- ✅ Database: `sql/messaggi-pannello.sql` ESEGUITO il 30 nov (colonne `modificato_il`, `gruppo`; l'impresa modifica/cancella solo i suoi; sulle risposte di TrovaImpresa solo «letto»; cancello `supporto_messaggi_cancello`). →13← prove di sicurezza giuste + prova del metro (cancello spento → il test se ne accorge). Righe di prova annullate.
- ✅ Admin (30 nov, parte 2): voce «Messaggi» (ex «Supporto dal sito») con barra rossa che lampeggia, numero che lampeggia nel menu, «Scrivi a un'impresa» (cerca nome/città), «Scrivi a chi scegli tu» (spunte, filtri A chi scrivo/tipo/città; colonna `gruppo_tipo` tutte|scelte, ESEGUITA), «Scrivi a tutte (N)» con «Prova: solo a me», Modifica/Cancella (anche per tutte insieme, colonna `gruppo`); i messaggi «a tutte» stanno in UNA riga «A tutte le imprese» con «Letto da X su N». Server: `admin-supporto.js` (imprese_messaggi, scrivi_a, scrivi_a_tutte, modifica_/cancella_msg, modifica_/cancella_gruppo) + `messaggio-tutte-background.js` (Broadcast Resend: segmento «Messaggi TrovaImpresa» rifatto a ogni invio, contatti da CSV, chi ha `email_promo=false` non riceve l'email). Destinatari: imprese con `is_test=false`, email confermata, account. Segmenti Resend: ora →3← su →3← (General + i due nostri).
- ✅ «Scrivi a tutti» → voce «Una sola impresa» (cerca nome/email, anche chi ha tolto le promo; non si programma). Finisce nello storico «Email inviate» (gruppo `una`). Email a mano a Silvio Munerotto del 30 nov aggiunta allo storico (id →17←).
- ✅ 30 nov (parte 3): prove dal vivo fatte. UN posto solo «Scrivi alle imprese» (ex «Scrivi a tutti», `sec-scrivi-tutti`): 1 a chi (una · scelte · gruppo · tutte) 2 come (☑ messaggio ☑ email) 3 testo con le parole magiche (tasti) 4 prova/manda; Programma solo per «solo email». «Messaggi» = solo leggere e rispondere. Messaggio → `admin-supporto` (parole magiche riempite per impresa, colonna `modello` ESEGUITA: `sql/messaggi-modello.sql`); solo email → `invia-annuncio` (gruppo nuovo `scelte`). Messaggio+email a più imprese → invio unico Resend con l'oggetto, proprietà contatto `citta`/`pagina_citta`.
- Da cancellare se Alex dice sì: righe di prova in `admin_email_inviate` (id →18← «prova messaggio a tutte» e «PROVA Claude — Una sola impresa»).
- ✅ 30 nov (parte 4), commit 5704fb3 online: pannelli impresa · artigiano · professionisti (il pannello negozio non esiste più: porta a /il-posto). Card «Messaggi da TrovaImpresa» col numero, linguetta «Messaggi», barra che lampeggia «Hai N messaggi» + «Leggi adesso», «Nuovo» sui non letti, Modifica/Cancella dei propri, «(modificato)». Codice in UN file: `js/pannelli-supporto.js` (v=2). Collaudato dal vivo sul pannello artigiano di prova (account Alex, is_test): numero e barra arrivano da soli, «Leggi adesso» → letti, modifica/cancella ok, modifica/cancella dei messaggi di TrovaImpresa bloccate dal database. Righe di prova tolte. ⛔ Non provati dal vivo: pannelli impresa e professionisti (nessun account di prova loggato) e telefono 375 (provato solo in locale con finto database).
- Resta: avviso + email ad Alex quando un'impresa scrive dal pannello (`supporto-avviso` oggi parte solo dal gestionale) → collaudo dal vivo.

## 🔴 Giro nuovo — le 7 proposte del controllo finale (28 nov) · chiuse il 29 nov
- Già fatte prima: «i» da toccare 44 px, data di oggi su «Depositata», chat alleggerita. Fatte il 29 nov (in attesa di «pubblica»): frase Primi passi se il preventivo è già accettato · «Depositata (finita)» nel calendario studio · preventivo vuoto in forfettario senza «con l'IVA» · cantiere nato da una giornata con «dove» vuoto. Da provare dal vivo dopo il push. Foto 1440/375 non fatte (cartella di Alex non collegata): sono solo frasi.
- Restano: app del collaboratore con un account vero di uno studio (serve una seconda email da Alex) · Tasse per un geometra nuovo provata solo sul banco · giro studio sessione 10 (Assistente, Chat, Scadenze, Report, Tasse, Galleria, Mappa, Cestino, Dati azienda).
- Non provati dal vivo: domanda «sotto zero» su «Pagata» della fattura fornitore con la carta · email del lunedì coi km del pieno.

## 🔴 Richieste dei clienti (giro del 28 nov, online 922ba34)
- Contare fra qualche giorno: richieste con risposta / totali · email «2 giorni» partite · clienti che hanno aperto la pagina (`letto=true`).
- Pannello negozio senza «Rispondi a Mario» (aspetta la decisione sui negozi).
- Tetto Resend: a regime ~3–4 email per richiesta · tenerlo d'occhio.

## 🔴 AI e costi
- Costo vero dopo il passaggio a Haiku/Sonnet 5.5 · Console (Costo) e `ai_usage_log.cost_eur` fra qualche giorno.
- «Scrivilo meglio» · ✅ chiuso 29 nov: funzione `ai-cantiere` online (versione →13←), provata dal vivo: testo senza saluti resta senza, con saluti li tiene. Dati di prova cancellati.
- Abbonamento pubblicità: rinnovo vero il 27/12 · controllare che `data_fine` passi al 27/01.

## 🔴 Computo e prezzi con l'AI
- ✅ 29 nov: prova dal vivo sulle 36 righe rifatta (a873f43, online): 2 giri, →0← errori, ≈→0,16← $; «infissi interni» e «tramezzatura in mattoni forati» a posto; banco prezzario →44← verde. Dati di prova cancellati (→5← computi, →199← messaggi).
- La guaina liquida: prende la pedonabile? Non è comparsa nei 2 giri del 29 nov · da rivedere con un file vero.
- Provare con un file VERO di un geometra (Excel e PDF), e da artigiano dal telefono vero.
- Non provati: importa da Excel, lavori pubblici, SAL coi dati, Duplica/Variante.

## 🔴 Banchi da aggiornare
- `banco-attrezzi.mjs` (5 rosse), `banco-moduli.mjs` (6), `banco-tre-ruoli.js` (17), `banco-computo-ribasso-reparti.js` (8): scaduti, sono i banchi da aggiornare, non il sito.
- Elenco `PROVE` solo per il gestionale principale · Noleggio, negozio e operatore senza controllo dei loro file sql.
- Banco delle pagine: solo le →10← di casa · aggiungere prezzi, blog, pubblicità, cerca-*, guide, città.
- Un banco per il CONTO del computo (quantità × prezzo, ribasso, oneri sicurezza).

## 🔴 Semplicità del gestionale
- Collaudo semplicità (`docs/COLLAUDO-SEMPLICITA.md`) · gran parte delle righe aperte · ripartire da 3.3 Preventivi, spuntare solo il provato.
- Da provare con Alex: «Parla» dal telefono · foto di una bolla/fattura letta dall'AI sul sito vero (1 credito).
- App operaio: pulsanti a 44 px veri fatti il 29 nov. La domanda prima di uscire guarda «Annulla»/«Indietro» per scritta · provarla su un modulo vero.
- Mappa imprese/artigiani: dal Lavoro non si vede il Computo (✗) · da proporre «Richieste dentro Preventivi» e «Acconti dentro Computo».

## 🔴 Fatture, firma, Openapi
- Fattura elettronica allo SDI in produzione · costruita e provata in prova · la accende Alex quando tante imprese useranno il gestionale.
- Fatture ricevute dai fornitori · mai provate contro Openapi vero.
- Firma con codice SMS (EU-SES, 8 nov) · manca `OPENAPI_FIRMA_TOKEN` + `OPENAPI_FIRMA_URL` su Netlify e la prova vera in sandbox.

## 🔴 Sito pubblico e Google
- Lavoro Edilizia: 0 offerte di lavoro · idea: email alle imprese per pubblicarne una gratis.
- Guide del gestionale di un mestiere solo: bottone dritto al modulo giusto (1 clic invece di 3).
- Guide impianti con la Parte E della Tariffa Lazio 2023 · Alex deve allegare la Parte E.
- `sitemap-offerte.xml` vuota dà 1 errore su Search Console · dichiararla solo se ha qualcosa.
- Città senza imprese (Roma senza muratore né idraulico) · non si risolve col codice.

## ⚠️ Vecchi (settembre) — da ricontrollare: forse già chiusi
- Noleggio «prenotato» contato come spesa prima che il mezzo esca · `gestionale-app.html` (vero il 5 set).
- →23← `openSheet` piccole in `gestionale-noleggio.html` + codice morto della vecchia schermata reparti.
- La home non nomina il «gestionale» (solo nel footer, 17 set) · voce nel menu + riquadro.
- Logo: nessuna pagina lo usa nella barra di `/gestionale`; dentro il gestionale non c'è.
- Cron della mail carrelli (`recupera-carrelli-pubblicita`) mai visto partire · registri Netlify.
- Cestino dell'admin: cancella la riga del preventivo ma non gli allegati nel deposito.
- Elimina recensioni admin (da luglio) e rating medio «—» in pannello-artigiano · verificare.
- L'email di conferma scrive «Impresa» in arancione anche ad artigiani, negozi, professionisti.
- Recensione di prova (id 19, scheda 36) · cancellarla o no.
- `demo-arcade.html` è un pezzo di pagina che nessuno usa · Demo B Arcade da registrare, Demo A da rifare.
- App Android (Capacitor) ferma senza telefono Android · le dipendenze Capacitor in `package.json` si installano a ogni build Netlify.
- Dal 3 set, concordati e mai iniziati: domande guidate nel preventivo per tipo di lavoro · «Copia il link» delle recensioni nei 4 pannelli · richiamo automatico a 7 giorni a chi non apre il gestionale · agente del lunedì collegato alle skill nuove.

## 💡 Idee parcheggiate (non promesse)
- Barra «profilo completo al x%» nel pannello · recensioni chieste dalle imprese ai loro clienti (prima a mano su 5 imprese di Rieti).
- Incarico senza risposta dopo 3 giorni proposto ad altri professionisti · rinvio automatico dell'email di conferma dopo 3 giorni.
- Anteprima del profilo pubblico dentro il pannello · un negozio finto per provare il ramo negozio.
- Nuove fonti di ricavo che le imprese comprino volentieri e costino poco tempo.
- Riconciliazione bancaria (29 nov): oggi la fattura si segna «pagata» a mano, nessun collegamento col conto. Versione leggera: l'impresa carica l'estratto conto (Excel/PDF), l'AI propone gli abbinamenti, conferma l'utente. Non il collegamento diretto alla banca (Open Banking: costo e consenso ogni ~90 giorni). Riprendere quando ci sono imprese con tanti incassi.
