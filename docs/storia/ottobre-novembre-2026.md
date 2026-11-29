# 1 ottobre – 16 novembre 2026 — il diario per intero

> Spostato da CLAUDE.md il 29 nov 2026 (sfoltimento). Titoli e date originali qui sotto, testo intatto.

# 1-3 OTTOBRE 2026 — GESTIONALE GRATIS, UN SOLO PIANO A PAGAMENTO, E LA GRAFICA TUTTA SUA

## Cosa e' stato deciso (3 ottobre 2026)
- Il gestionale BASE e' gratis per sempre per chi si iscrive a TrovaImpresa. Un SOLO piano a pagamento: «Gestionale con assistenza AI e chat», →39← euro al mese o →349← euro all'anno. I prezzi Stripe vecchi (→29←/→249←) sono archiviati.
- Per entrare nel gestionale gratis serve il profilo completo (7 voci, `VOCI_PROFILO` in `js/gate-gestionale.js`; la descrizione deve avere almeno →100← caratteri). `pagaDavvero(riga)` = premium_pagato vero + piano premium + non scaduto: chi paga davvero salta il controllo del profilo. Anteprima della schermata del profilo: `?profilo=prova`.
- Interruttori: nel database `gest_base_aperto()` = true; nel codice `GESTIONALE_BASE_APERTO = true` (`PROFILO_MINIMO_ATTIVO = BASE_APERTA`).
- Fatti e online: →27← pagine SEO del gestionale, prezzi, gestionale, termini, info-premium, FAQ; `js/porte-gestionale.js` (le «porte» nel pannello) e `css/porte-unico.css`.
- Home: «Gratis per sempre, senza carta di credito». Email di benvenuto nuova (`netlify/functions/invia-email-benvenuto.js`): oggetto «Benvenuto su TrovaImpresa», fascia verde «Il sito e' gratis, per sempre — gestionale compreso», riquadro «Se hai bisogno, siamo qui».
- Bing avvisato con `tools/indexnow.js` (chiave `c670fbe9c5c6a2205488dd36e94bd040.txt`, gia' dentro `PUBBLICI_APPOSTA`; NON creare un secondo file chiave: il guardiano blocca il push). In Git Bash i percorsi si scrivono `//prezzi` perche' `/prezzi` viene trasformato in un percorso Windows. Google non usa IndexNow: indicizzazione chiesta a mano in Search Console per `/`, `/gestionale`, `/prezzi`.

## PAROLE FISSE DI ALEX (3 ott)
- **«il pannello»** = tutto quello che sta FUORI (scheda «Il tuo gestionale» nei pannelli, prezzi, pagine Google). **«l'app»** = il gestionale dentro (`gestionale-app.html`, reparti, Riepilogo). Se dice solo «gestionale», chiedere quale dei due.
- Su Google e nei testi: nome «TrovaImpresa Gestionale»; per spiegarlo «gestionale per imprese edili e artigiani» (anche «gestionale cantieri», «gestionale preventivi e fatture»); per attirare «gestionale gratuito». NON «sito gestionale».

## LA GRAFICA PROPRIA DEL GESTIONALE — STILE C (scelto da Alex il 3 ott)
Blu progetto a quadretti `#0a2a4d` (griglia `rgba(255,255,255,.06)` ogni →40← px), linee bianche, arancione `#ff8800`, font IBM Plex Sans/Mono, logo `img/trovaimpresa-gestionale-logo.svg` (testo in Trebuchet). Tre posti, tutti online e collaudati dal vivo:
1. **Il pannello «Il tuo gestionale»** nei 3 pannelli (impresa, artigiano, professionisti): contenitore con classe `gest-c`, logo in `.gc-logo`, titolo `.gc-tit`, `.gc-sub`. CSS: `css/porte-unico.css?v=7`. Prezzi uno per riga, bottoni arancioni ≥19px, icone arancioni (stellina →44← px) o bianche (lucchetto di «Entra», →30← px).
2. **La schermata dei reparti** di `gestionale-app.html` (`#landing`): `css/gestionale-stile.css?v=2`, logo come `<img class="gc-brand">` prima dell'`<h1>`.
3. **L'interno dell'app**: SOLO menu a sinistra (`#appview .side`) e barra in alto (`#appview .topbar`) in stile C, voce attiva arancione, contatori arancioni, voci «Chiedi una funzione»/«Assistenza» con bordo bianco; il CENTRO resta bianco di proposito (si lavora per ore su numeri: blu a quadretti stancherebbe).
- ⛔ `css/gestionale-stile.css` si carica DOPO `css/gestionale.css` (che e' in comune a tutti i gestionali); le regole sono scritte con `#landing` / `#appview` davanti. Non toccare `gestionale.css` per lo stile.
- ⚠️ TRAPPOLE CSS trovate: (a) `js/porte-gestionale.js` mette i colori dei bottoni in `style.cssText` inline: per cambiarli serve `!important`; (b) il foglio della pagina ha regole con `#sec-dashboard #porte-gestionale…`: per vincere serve un selettore con gli stessi id; (c) `.g-ico` ha `padding:6px` e l'svg dentro ha `max-width:100%`: l'icona si riduceva a →10← px — serve `padding:0;width:auto` sul contenitore e `max-width:none` sull'svg; (d) le icone del menu dell'app hanno una piastrella colorata sull'svg: va azzerata (`background:transparent`) o su fondo blu sparisce.
- Il titolo «Gestionale impresa/artigiano/…» e' scritto dal JS: non fidarsi del testo nell'HTML.
- Il logo della sua attivita' (con «Cambia logo») e il logo Gestionale stanno uno sotto l'altro nella schermata dei reparti e occupano molto spazio, soprattutto sul telefono: da sistemare.

## LAVORI RIMASTI (3 ott)
1. **TRE PANNELLI, CODICE CONDIVISO.** Confrontati: →161← funzioni su →199← sono identiche nei tre pannelli (~→112← KB), →19← hanno lo stesso nome ma sono diverse (`inizializza`, `caricaProfilo`, `caricaPreventivi`, `inviaPreventivo`…, restano separate), →19← stanno in uno o due soli. Piano: spostare SOLO le identiche in un file condiviso in `js/`, un gruppo alla volta, senza cambiare cosa si vede, un push e un collaudo sui TRE pannelli per gruppo; partire dal gruppo piu' piccolo e dirgli prima quale.
2. Sistemare i due loghi nella schermata dei reparti (anteprima in foto prima).
3. Collaudo dal vivo dello stile C in artigiano e professionista (stesso `gestionale-app.html`) e del telefono DENTRO l'app: visto solo l'impresa.
4. Il noleggio (`gestionale-noleggio.html`) e l'app operaio non hanno lo stile C: da decidere con lui (condividono `css/gestionale.css`).
5. Fra 3-4 giorni: Search Console, se Google ha letto il testo nuovo di `/prezzi` e della home. Le →1.650← pagine «scoperte, non indicizzate» si lasciano stare.
6. Guardare quanti iscritti restano fermi su «Completa il profilo» (7 voci, descrizione ≥100 caratteri): se tanti, abbassare i →100← caratteri. Da misurare nelle prime due settimane anche quanti passano dal gratis al piano a pagamento (se pochissimi, il salto da zero a →39←€ e' troppo grande).
7. `pubblica.bat` (un clic al posto del push): idea NON approvata.

## LEZIONI DEL 3 OTTOBRE
- ⛔ `device_commit_files` ha scritto una copia VECCHIA di un file (il CSS, mancavano le ultime righe) e ha risposto «written»: il push e' partito con un file senza le misure del logo. Cura: dopo OGNI commit ri-prendere il file dal PC con `device_stage_files` e confrontare i BYTE con quelli attesi, PRIMA di dare la riga del push. Se i byte non tornano, ricommittare con `expectedMtimeMs` aggiornato.
- Dopo un push i file nuovi non sono online subito (Netlify ci mette ~1-2 minuti, e il browser puo' tenere il CSS vecchio): si controlla chiedendo il file con `?y=<ora>` e cercando una riga nuova. Quando si cambia un CSS gia' online conviene alzare il numero `?v=` nelle pagine.
- La riga del push va SEMPRE in un blocco di codice a parte (con il pulsante «copia»), mai in linea nel testo. Messaggi di commit senza parentesi tonde. Meno push possibile, lavori raggruppati.
- Per mostrare un'anteprima su una pagina VERA (col suo login) si inietta un `<style>` nel browser integrato e si fotografa, prima di toccare i file. Dopo il test riportare la finestra a «desktop».

## IL CAPITOLATO (16 ott 2026)
- Tasto **«📋 Capitolato»** nel menu di ogni preventivo (tutti i profili). Finestra grande a due colonne: a sinistra intestazione, tempi e pagamenti; a destra le voci (cosa si fa, materiali, compreso, escluso), garanzie e note. In fondo Scarica PDF e Salva.
- **Dove sta il codice:** `js/gest-capitolato.js` (nuovo, dentro una scatola `(function(){...})()`; fuori esce solo `window.gestCapitolato`). Il tasto e' una riga in `prevVoci` (`js/gest-ore-spese.js`), lo script e' caricato in `gestionale-app.html` dopo `gest-documenti-pdf.js`, il tooltip e' in `js/aiuti.js`.
- ⛔ **Niente tabella nuova:** il capitolato e' UNA colonna jsonb del preventivo, `gest_preventivi.capitolato` (`sql/capitolato-nel-preventivo.sql`, GIA' ESEGUITO il 16 ott). Cosi' segue il preventivo nel Cestino e nel ripristino, e non si tocca ne' `TABELLE` in `js/cestino.js` ne' `REPARTO_CONTENUTO`. Il rovescio: un preventivo = un capitolato.
- **Versione base:** 4 modelli pronti (bagno, ristrutturazione, tinteggiatura, impianto elettrico), «Porta le voci dal preventivo» (solo i titoli, i capitoli si saltano), tendina dei pagamenti (stesse di `ORD_PAGAMENTI`).
- **Versione AI (1 credito):** funzione NUOVA `supabase/functions/ai-capitolato` (deployata il 16 ott, `verify_jwt` acceso) + `AI.capitolato` in `js/ai-integrazione.js`. Stesso motivo di `ai-cantiere`: non si e' toccato `ai-generate`. L'AI non inventa marche, prezzi, percentuali o durate; le caselle gia' scritte non si toccano, le voci nuove vanno in fondo.
- Il PDF salva anche (cio' che esce sul foglio e' cio' che resta nel gestionale). Clausole standard (garanzia artt. 1667 e 1669 c.c., varianti): modello di base, da far leggere al commercialista o a un legale.
- **Provato:** banco con 22 controlli (apre, modelli, aggiungi/togli voce, AI, salva, riapri, PDF), pagina vera caricata con Supabase bloccato (zero errori JS, zero id doppi), computer 1600 e telefono 390, nessun testo sotto 13 px.
- ⚠️ **NON provato dal vivo:** la chiamata AI vera (serve il login di Alex) e il salvataggio sul database vero. Dopo il push: provare un capitolato con l'AI e uno a mano, riaprirlo, scaricare il PDF.
- Idea per dopo: quando c'e' la firma elettronica (sabato 17 ott) il capitolato si puo' far firmare dal cliente insieme al preventivo.
- ⛔ **Lezione del 16 ott:** il primo push del capitolato (`f2d9e72`) e' stato FERMATO da `tools/controllo-push.js` (Netlify: «Build script returned non-zero exit code: 2», sito vecchio rimasto online). Motivo: ogni file `.sql` nominato dal gestionale deve avere una riga in `PROVE` dentro `js/fondatore.js`. Aggiunta la riga `capitolato-nel-preventivo.sql`. **Prima di dare il push, far girare `node tools/controllo-push.js` (~2 minuti).**

## IL CAPITOLATO POTENZIATO (16 ott 2026, sera)
- **7 migliorie, tutte in `js/gest-capitolato.js`:** (1) PIU' CAPITOLATI per preventivo, schede in alto; (2) «Porta le voci» COMPLETO: una voce per capitolo del preventivo con righe e quantita', piu' «Un capitolato per ogni capitolo»; (3) 10 modelli (nuovi: tetto, facciata, cartongesso, idraulico, pavimenti, infissi); (4) FOTO e allegati (max 6 per capitolato) nel bucket `gestionale-foto`, cartella `<id utente>/capitolati/<id preventivo>/`, in fondo al PDF; (5) PDF col logo e il COLORE dell'impresa (`imprese.personalizzazione.colore_header`), «Pagina x di y»; (6) FIRMA col dito di cliente e impresa; (7) l'AI CONTROLLA cosa manca (1 credito).
- **Formato nel jsonb:** `{capitolati:[{id,nome,voci,dove,inizio,durata,pagamenti,garanzie,note,allegati,firme}],aggiornato}`. Il formato VECCHIO (`{voci,dove,...}`) si legge ancora come primo capitolato: nessun SQL nuovo.
- ⛔ **La firma col dito e' una firma elettronica SEMPLICE**, non qualificata: vale come prova di accordo. Si salva con l'impronta del testo: se il capitolato cambia dopo la firma, la firma decade e nel PDF non compare. La firma digitale con Openapi resta da fare (rimandata: sabato 17 ott Alex lavora).
- ⛔ **File orfani:** le foto tolte o caricate e poi lasciate (Annulla) si cancellano dallo storage quando si salva o si chiude con Annulla. Se si chiude in altro modo (fuori dalla finestra) puo' restare qualche foto: sono sotto la sua cartella.
- **AI controllo:** `AI.capitolato(testo,"controllo")` → stessa funzione `ai-capitolato` (v3), modo `controllo`, risposta `{giudizio,segnalazioni:[{dove,problema,suggerimento}]}`. Segnala soltanto, non cambia niente.
- **Provato:** banco `prova2.py` con 50 controlli (schede, modelli, foto, firme e decadenza, controllo AI, salva/riapri, vecchio formato, PDF singolo e di tutti, file orfani, zero errori JS, nessun testo sotto 13px).

---

## LE FATTURE RICEVUTE DAI FORNITORI (16 ott 2026, sera)

Pulsante «📥 Fatture ricevute» nella sezione Fatture (gestionale-app.html). Costruito con Openapi.

- **Come funziona:** l'impresa registra il codice destinatario di Openapi **JKKZDGR** sul sito dell'Agenzia delle Entrate, preme «Attiva la ricezione» (azione `ric_attiva` in `netlify/functions/sdi.js`: aggiunge a `/api_configurations` l'avviso `supplier-invoice` SENZA togliere quello dell'esito delle fatture inviate). Quando arriva una fattura Openapi chiama `netlify/functions/sdi-ricevuta.js`, che NON si fida del messaggio: scarica l'XML da Openapi (`/invoices_download/{uuid}`), lo legge e salva.
- **Tutta la logica:** `netlify/functions/lib/sdi-ricezione.js`. Client: `js/gest-ricevute.js`. SQL: `sql/fatture-ricevute.sql` (3 tabelle: `gest_sdi_ricezione`, `gest_fatture_ricevute`, `gest_fatture_ricevute_file`).
- ⛔ **Il file XML sta in una tabella a parte SENZA regole di lettura**: il browser non lo vede mai. Si scarica solo dalla funzione, e solo se la fattura è «sbloccata».
- **Costo:** Openapi fa pagare la fattura ricevuta come quella inviata (risposta del supporto del 15 ott 2026). Quindi: gestionale a pagamento = compresa; gratis = scala 1 invio da `sdi_crediti`; senza invii la fattura si SALVA lo stesso (è un documento fiscale) ma resta «da sbloccare». In PROVA non si scala niente.
- **Il badge e la lista si leggono dal database direttamente** (niente funzione Netlify = niente crediti Netlify). La funzione serve solo per attivare, sbloccare, scaricare.
- ⚠️ **Da sapere dall'impresa:** col codice JKKZDGR le fatture dei fornitori arrivano a TrovaImpresa e NON più al commercialista. La schermata lo dice in un riquadro arancione.
- **Prova:** in sandbox c'è il pulsante «Fattura di prova» (usa `/simulate-supplier-invoice` di Openapi). In produzione non c'è.
- **Collaudo fatto:** 56 controlli sul lato server con un finto Supabase e un finto Openapi (attivazione, avviso doppio, fattura di un altro, invio da rimborsare se il salvataggio fallisce, file di un altro utente...) + 38 sul lato pagina. ⛔ NON provato contro Openapi vero: il formato esatto dell'avviso e di `GET /api_configurations` viene dalla documentazione, non da una prova. Se la prima fattura di prova non arriva, guardare i log di `sdi-ricevuta` su Netlify.
- **Non fatto (di proposito):** Noleggio (ha il suo `nol-sdi.js`, non ha ancora la ricezione); nota di credito passiva trattata come una fattura qualsiasi (si vede «Nota di credito» nella scheda).


# 1 NOVEMBRE 2026 — «INVIA AL CLIENTE» (link, WhatsApp, email, QR, firma col dito)

Chiesto da Alex dopo un collaudo dal vivo: computo e capitolato si potevano
solo scaricare in PDF. Approvato con le foto (computer, telefono, pagina del
cliente). Un push solo.

| pezzo | file |
|---|---|
| pulsante «📤 Invia al cliente», primo in alto e nel menu «...» del preventivo | `js/gest-ore-spese.js` (`prevVoci`) |
| la finestra grande a due colonne (cosa mandi · link · WhatsApp/Email/PDF · stato del cliente · QR) | `js/gest-invia-cliente.js` (IIFE, ascoltatore suo) |
| la pagina del cliente, senza account, con firma col dito | `preventivo-cliente.html` (noindex, stampo `scelte.html`) |
| l'unica porta del cliente | `netlify/functions/preventivo-cliente.js` |
| la tabella | `gest_preventivi_link` — `sql/gest-preventivi-link.sql`, migrazione `gest_preventivi_link_1nov2026` |

- ⛔ **`dati` è una FOTOGRAFIA** scattata dal gestionale all'apertura della
  finestra, con le funzioni dei conti del PDF. La funzione del cliente non fa
  conti. ⚠️ L'ordine dei totali in `invConti()` copia il riquadro di `prevPdf()`:
  se cambia l'uno, va cambiato l'altro.
- ⛔ **La firma la scrive solo il server.** Trigger `gest_preventivi_link_controlla`:
  dal browser la firma si può solo TOGLIERE (versione nuova), mai mettere; le
  aperture non si toccano; dopo la firma `dati` è fermo. Provato fingendo il
  ruolo `authenticated` e il `service_role`, dentro transazioni annullate.
- ⛔ Le foto dei capitolati si firmano solo se il percorso comincia con l'id
  dell'impresa del link.
- La firma vale per preventivo + capitolati mandati insieme (impronta sha256
  della fotografia in `firma_hash`). **Non** finisce dentro le firme del
  capitolato (`gest_preventivi.capitolato.firme`): sono due cose diverse.
- Quando si manda (copia, WhatsApp, email, QR) una bozza diventa «Inviato».
- Alla firma parte un'email all'impresa (Resend, quota condivisa).
- Il PDF per il cliente è la stampa del browser («Stampa o salva PDF»),
  così non nasce un secondo foglio da tenere uguale al primo.

## 1 nov 2026 (sera) — il capitolato: «Invia al cliente» e le VERSIONI

- Nel capitolato, in fondo: «📤 Invia al cliente» (`cap-invia`) — salva e apre
  `window.gestInviaCliente(id,{capitolati:true})`, che mette dentro i capitolati.
- **Le versioni** — tabella `gest_capitolato_versioni` (`sql/gest-capitolato-versioni.sql`,
  migrazione `gest_capitolato_versioni_1nov2026`). Al Salva, se il testo è cambiato
  (confronto in ordine, senza `aggiornato`), il capitolato DI PRIMA va lì. Trigger:
  preventivo tuo + ne tiene 30. «Versioni (n)» accanto a «+ Nuovo capitolato»:
  Vedi · Ripristina (rimette nelle caselle, vale solo col Salva).
- ⛔ `salva()` non cancella più dal deposito le foto che stanno in una versione.
- Le etichette «Firmata dal cliente» / «Mandata al cliente» si ricavano dalle date di
  `gest_preventivi_link` (firmato_il / aggiornato_il) cadute nel periodo di quella versione.
- Trovato e chiuso lo stesso giorno: `js/ai-integrazione.js` cercava la chiave pubblica
  nell'HTML (dal 1 ott sta in `js/gest-base.js` come `SUPA_KEY`): `get_ai_status` dava
  401 a ogni apertura e `AI.stato` restava vuoto.
- **Il controllo rosso/arancio/verde anche nel capitolato** (1 nov, sera): `ctrRegoleCapitolato()`
  in `js/gest-capitolato.js` si registra in `CTR_DOC.capitolato` all'apertura
  (`ctrCapitolatoAccendi`), e in fondo c'è `ctrTastoHTML("capitolato")`. Rosso: nessuna
  voce, voce senza «Cosa si fa», inizio già passato. Arancio: indirizzo, tempi, pagamenti,
  materiali vuoti o «da concordare», voce senza «Escluso». Il capitolato NON è in
  `CTR_AI_SEZIONI`: la sua AI ce l'ha già in cima («Controlla cosa manca»).

# 6 NOVEMBRE 2026 (sera) — IL GESTIONALE DIVENTA UN ASSISTENTE

Chiesto da Alex: «ispezionalo a fondo, rendiamolo piu' semplice e intuitivo,
la grafica come un assistente». Ispezione dal vivo sul suo account, anteprima
in foto approvata («si»), poi →7← push tutti controllati su Netlify e
collaudati sul sito vero (computer 1440 e telefono 375).

## Cosa si e' trovato nell'ispezione
- →7← porte per l'aiuto (Chat, Parla, «Chiedi all'AI cosa fare oggi», Aiuto,
  Assistenza diretta, Chiedi una funzione, AI dei moduli): nessuno sapeva quale usare.
- ⛔ La Chat con AI NON sapeva com'e' fatto il gestionale: a «come faccio la
  fattura dal preventivo?» rispondeva «di solito in alto a destra». E mandava
  ai riquadri «in alto a sinistra» che dalla mattina stavano in fondo.
- La vecchia guida «Come si fa» (MANUALE in `supabase/functions/ai-generate`)
  e' ferma: non conosce Computo, Giornate, Fisco, Capitolato, Promemoria.
- Prezzario: →1.000← schede insieme, pagina alta →186.220← px.
  Cestino: →641← pulsanti, →103.933← px. Il Cestino faceva 6 richieste 400 a
  ogni apertura (6 tabelle senza `mestiere_id` chieste col reparto).

## Cosa e' stato fatto
| cosa | dove |
|---|---|
| Casella «Cosa facciamo?» in cima al Riepilogo: saluto col nome, Parla, Manda, 4 scorciatoie | `js/gest-assistente.js` (nuovo, IIFE) |
| «Manda» → Chat con AI (chat nuova); «Parla» preme il `#gv-btn` di sempre | idem |
| «Aiuto» in alto apre la Chat, non piu' la guida vecchia | idem (`aiutoAllaChat`) |
| Menu: «Riepilogo» si chiama «Assistente»; in vista Assistente, Preventivi, Computo, Lavori, Fatture, Clienti, Calendario; il resto in «Tutto il resto» (Chat, Giornate, Fisco scendono nei gruppi) | `js/gest-menu-corto.js` |
| Telefono: barra Oggi · Lavori · microfono arancione · Preventivi · Fatture; niente barra nella schermata dei reparti; il Parla tondo non si vede mai | `js/gest-assistente.js` |
| La Chat conosce il MANUALE (pulsanti veri) e non indovina le cause degli errori | `netlify/functions/chat-gestionale.mjs` (`MANUALE_GESTIONALE`) |
| Segnalini nuovi `[assistenza]` → «Passa la domanda all'assistenza» (riempie Assistenza diretta, preme Invia lui) e `[racconto]` → «Dividilo in schede» (`window.gestParla`) | `js/gest-chat.js` |
| Le frasi fra un giro e l'altro della chat non escono piu' attaccate | `chat-gestionale.mjs` (`giroManda`) |
| Prezzario 60 alla volta + «Mostra altre», ricerca su tutte, senza rileggere il DB | `js/gest-sal-prezzario.js` |
| Cestino: scelte per tipo in cima + 50 righe alla volta; niente piu' 6 richieste 400 | `js/gest-cestino.js` |
| Studio tecnico: al posto di «Racconta la giornata» la scorciatoia «Cosa scade questo mese?» | `js/gest-assistente.js` |

## Trappole trovate oggi
- ⛔ Nel gestionale ogni `<section>` e' una SEZIONE (nascosta se non `.active`):
  un riquadro nuovo dentro una sezione va fatto con `<div>`, non `<section>`.
- ⛔ `js/gest-dettato.js` mette il microfono piccolo in OGNI textarea: dove non
  serve si spegne con `data-no-dettato`.
- `window._gc` (il client del cancello) arriva DOPO i file js: chi legge dal
  database all'avvio deve riprovare finche' non c'e' (es. il nome del saluto).
- Il ruolo (`ruoloUtente`) si sa qualche istante dopo l'avvio: chi disegna
  cose diverse per lo studio deve ridisegnare quando cambia.
- Il microfono nel browser dell'app Claude e' BLOCCATO: la voce vera la prova
  solo Alex dal telefono. Il racconto si prova chiamando `window.gestParla(testo)`.
- Il push da Claude passa solo se Alex ha detto «pubblica» nel messaggio:
  il sistema blocca i push senza il suo ok esplicito.

## Ancora aperto
1. Noleggio e app operaio non hanno la casella «Cosa facciamo?» (grafica loro:
   prima le foto ad Alex).
2. Non visto: come appare la casella in un reparto vuoto (impresa nuova).
3. La guida vecchia in `ai-generate` resta vecchia: oggi la usa solo chi non
   passa da gestionale-app (da controllare chi la chiama ancora).
4. Il Cestino del reparto giardiniere ha →2.562← cose buttate (quasi tutte voci
   del prezzario). Un «Svuota» per tipo l'ha proposto Claude: Alex non l'ha chiesto.
5. La voce vera dal telefono: tocca ad Alex.

# 7 NOVEMBRE 2026 — LA CHAT CON AI PIÙ FORTE, E LE PRATICHE DELLO STUDIO

Chiesto da Alex: «controlla come funziona la AI, vedi i suoi punti deboli, potenziamola».
Ispezione dal vivo (sul suo account, e su `?giro=1&tipo=professionista`) + registro vero
di `gest_chat_messaggi`. →6← push, tutti controllati su Netlify e collaudati sul sito.

## I difetti trovati dal vivo (tutti chiusi)
1. Date confrontate a mente: il 7/11 un lavoro del 5/9 era «nei tempi». → il server scrive
   `giorni_da_oggi` accanto a ogni riga (`segnaGiorni`), il modello legge e basta.
2. Un'impresa vera ha scritto in ARABO: «non parlo arabo, scrivi in italiano». → regola LINGUA.
3. Al geometra mandava il protocollo nello Scadenzario. → `PAROLE_RUOLO` per ruolo (il browser
   manda `ruolo`, se no si legge `imprese.tipo`).
4. ⛔ `cerca_per_nome` sulle fatture faceva `ilike` su `numero`, che e' INTEGER: errore 42883 a
   ogni ricerca. Adesso testo con ilike su piu' caselle (`DOVE_SI_CERCA` e' un elenco) e il
   numero con `.eq` solo se la parola e' fatta di cifre (`NUMERO_INTERO`).
5. Non vedeva richieste dal sito, promemoria, note del calendario → nuovi in `ATTREZZI` con
   `livello` ('account' = solo user_id; 'impresa' = `impresa_id` letto dal server: ⛔ il
   fondatore per RLS vede le richieste di tutti, senza il filtro gliele mischierebbe).
6. «Quanti lavori aperti» contava anche i finiti, e solo le ultime 25 righe → filtri `stato`,
   `escludi_stato` (con `stato.is.null` dentro, se no il null sparisce), `dal`, `al`,
   `prima_le_prossime`. Nuovo attrezzo `agenda` (cosa fare oggi in un giro solo).
7. Costo →0,04-0,07← $ a domanda: le istruzioni fisse si rimandavano a ogni giro. → cache di
   Anthropic: `sistemaPerClaude` (parte fissa con `cache_control`) + `STRUMENTI_IN_MEMORIA`.
   Misurato dopo: →~0,02← $. Il costo nel registro conta anche i gettoni della cache.

## Le pratiche dello studio
- `netlify/functions/ai-pratica.mjs` (Haiku, 1 credito, stesse rpc dei crediti): testo o FOTO
  (ricevuta SUE, visura, lettera del Comune) → caselle. Sta su Netlify e NON in ai-cantiere per
  non ridistribuire a mano quella funzione. Tipi/stati = elenchi chiusi uguali a `PRATICA_TIPI`
  / `PRATICA_STATI` di js/gest-scadenze-pratiche.js (anche in chat-gestionale.mjs: se cambiano,
  si cambiano in TRE posti).
- Nel modulo dello studio: la riga AI usa `AI.pratica`, pulsante «📷 Leggi un documento».
- `AI.riempiPratica` (js/ai-integrazione.js): una macchina sola per chat, riga AI e foto.
- Chat: `compila_lavoro` con le caselle della pratica (solo ruolo professionista),
  `modifica_lavoro` (lavoro GIA' ESISTENTE, id controllato col reparto; il browser preme
  `edit-job` e riempie solo le caselle dette — ⚠️ aspetta una casella `j-desc` NUOVA: la
  finestra chiusa lascia le sue caselle nella pagina, al primo giro si riempiva quella).
  Agenda studio: `pratiche_integrazioni_richieste`, `pratiche_al_comune` (`giorni_dal_deposito`).
- «Depositata» scelta A MANO con la data vuota → oggi (`e.isTrusted`: se la mette l'AI no).
- Pratica a «Integrazioni richieste» → al Salva `proponiScadenzaIntegrazioni`: scadenza a 30
  giorni collegata, tipo «Integrazione richiesta dal Comune», avvisi email.

## Banco
`/home/claude/banco/banco.mjs` nel contenitore (75 prove, sulla versione vecchia 15 rosse).
⚠️ I banchi vecchi in `prove-claude/` (`banco-attrezzi-30ago.mjs`) contavano su
`DOVE_SI_CERCA` fatto di stringhe: adesso sono elenchi, possono diventare rossi per quello.

## Aperto
1. ~~Il «Parla» non conosce la pratica~~ CHIUSO il 7/11: in `js/gest-voce.js` (`eUnaPratica` / `praticaAVoce`), se e' uno studio e la frase parla di una pratica (e non di un promemoria) si passa da `AI.pratica` invece di comando_voce. Apre sempre una pratica NUOVA. Provato dal vivo: tutte le caselle giuste.
2. Le prove hanno consumato ~29 dei 50 messaggi di chat del mese di Alex, e hanno lasciato 23
   chat di prova nell'archivio (cancellarle col × o dare il via a Claude).
3. Modello della chat ancora Sonnet 4.5.

# 8 NOVEMBRE 2026 — I VIDEO TUTORIAL E LA GUIDA «GUIDAMI»

- `js/gest-tutorial.js`: puntino ▶ su ogni voce del menu che ha un video, e la
  voce «Guidami» (sotto Aiuto) che illumina le voci una per una. La guida legge
  il menu com'è in quel momento: se una voce si sposta o nasce, la segue da sola.
- Caricato da `gestionale-app.html` e da `gestionale-noleggio.html` (qui con
  `data-cartella="/video/tutorial/noleggio/"`: cartella ancora vuota, quindi solo
  la guida, niente puntini).
- I video stanno in `video/tutorial/<data-tab>.mp4` (computer) e
  `<data-tab>-tel.mp4` (telefono); `elenco.json` dice quali esistono. I
  sottotitoli sono stampati dentro, in una fascia blu sotto lo schermo.
- ⛔ Li fa `tools/tutorial/registra.py` (Playwright + ffmpeg): apre il gestionale
  VERO servito in locale con `tools/tutorial/finto-supabase.js` (dati di esempio:
  «Edil Rossi», «Giulia Bianchi»). Quando cambia una schermata, si rifà il suo
  video: `python3 -m http.server 8765` nella cartella del sito, poi
  `python3 tools/tutorial/registra.py preventivi` (o `tutti`). Serve
  `LANG=it_IT.UTF-8` (già nello script) se no le date escono all'americana.
- `/tools/*` è già bloccato da netlify.toml: lo script non va online.
- 8 nov 2026 (dopo): LA VOCE DI ALESSIO. `registra-voce.html` (noindex, non
  collegata da nessuna parte) gli fa leggere le frasi di `video/tutorial/frasi.json`
  una alla volta e le tiene nel browser (IndexedDB); alla fine scarica
  `voce-tutorial.zip`. Poi: `VOCE=/cartella/dello/zip python3 tools/tutorial/registra.py tutti`
  rifa' i video con la sua voce (ogni frase legata al testo del sottotitolo; il
  copione aspetta che la frase finisca). Se si cambia un copione, si rilancia
  `tools/tutorial/frasi.py video/tutorial/frasi.json` dopo la registrazione.
- 8 nov 2026 (sera), scelte di Alex: niente voce (pagina `registra-voce.html`
  tolta: «non sono capace a parlare fluido»); il ▶ dell'«Assistente» apre la
  guida «Guidami» (`VOCE_GUIDA` in gest-tutorial.js) e la voce «Guidami» in fondo
  al menu non c'e' piu'; tolto il video dell'Assistente; i ▶ del menu stanno in
  colonna (posizione fissa a destra, anche con il numerino).
- 8 nov 2026 (sera): RICHIESTE DAL SITO, UNO STATO SOLO fra pannello e gestionale.
  Lo stato sta in `gest_dalsito` (nuova/vista/preventivo/chiusa); la lettura in
  `preventivi.visto_il` (rpc `segna_preventivo_visto`); la risposta dal pannello
  in `preventivi.risposta_at`. Gestionale (`dsCarica`): visto_il -> «Vista»,
  risposta_at -> «Risposto dal sito» (in «Fatte»); ogni dsSegna segna anche visto.
  Pannelli impresa e artigiano: `js/richieste-stato.js` avvolge caricaPreventivi e
  apriModal senza toccarle (bollino vero, «Segna chiusa»/«Riapri», numerino).
  ⛔ dsCarica filtra per `impresa_id` delle PROPRIE imprese: il fondatore per RLS
  vede tutte le richieste del sito, che stanno nell'Admin («Mandata a»).
  Fuori: professionisti (incarichi_richieste, il gestionale non li legge).
  8 nov 2026 (notte): anche gli STUDI TECNICI. Le richieste di incarico
  (`incarichi_richieste`, id uuid) entrano in «Richieste dal sito» del gestionale
  (`dsIncarichi` in gest-carte-documenti.js, righe con `_inc:true`; contatti e
  documenti letti dalla riga, niente function) e lo stato sta nella COLONNA `stato`
  della riga (nuova/vista/preventivo/chiusa; `risposta_at` = «Risposto»), scritta
  direttamente (RLS update owner). Pannello: `js/avviso-incarichi.js` (badge vero,
  «Segna chiusa»/«Riapri», numerino). ⛔ Trovato: `segna_incarico_visto(bigint)`
  non poteva funzionare (id uuid) e il «Ho visto» cercava un id di sole cifre: non
  compariva mai. Il client non la usa piu'; la funzione nel database e' rimasta
  (la migrazione per toglierla e' stata bloccata: da fare a mano se si vuole).


# 8 NOVEMBRE 2026 — LA FIRMA CON CODICE SMS (Openapi, EU-SES)

Chiesta da Alex («nel gestionale era rimasto da fare la firma digitale»). Scelte sue:
**si pagano 5 crediti AI** (a Openapi costa ~0,49 €; 150 crediti = 19 €), si parte da
**preventivo e capitolato** dentro «Invia al cliente». La firma col dito RESTA.

⚠️ Non e' la «firma digitale» qualificata (quella chiede al cliente un certificato suo):
e' la firma elettronica con codice SMS (EU-SES, eIDAS) + registro delle prove di Openapi
per 10 anni. Il PDF firmato lo teniamo NOI: Openapi lo cancella dopo 90 giorni.

| pezzo | file |
|---|---|
| riquadro «Firma con codice SMS» (modulo → aspetta → firmato + «Scarica il PDF firmato») | `js/gest-invia-cliente.js` (colonna destra) |
| la porta dell'impresa: crea / stato / annulla | `netlify/functions/firma-sms.js` |
| Openapi ci avvisa (`?f=<id>&k=<chiave>`) | `netlify/functions/firma-sms-notifica.js` |
| il PDF da firmare, fatto dal SERVER con pdf-lib | `netlify/functions/lib/firma-pdf.js` |
| pezzi in comune (chiamata a Openapi, «aggiorna», email) | `netlify/functions/lib/firma-sms-comune.js` |
| pulsante «Firma con codice SMS» per il cliente | `preventivo-cliente.html` + `netlify/functions/preventivo-cliente.js` (`firma_sms`) |
| dove arriva il cliente dopo | `firma-fatta.html` (noindex) |
| tabella `gest_firme_sms` + deposito privato `firme-sms` | `sql/firma-sms.sql` (riga in PROVE di fondatore.js) |

- ⛔ **Il PDF lo fa il server** dalla fotografia `gest_preventivi_link.dati`. Il browser
  manda solo preventivo + nome, cognome, cellulare, email. `dati_hash` = impronta della
  fotografia: alla firma il link si segna «Firmato da X (codice SMS)» SOLO se l'impronta
  e' ancora quella. Se il preventivo e' cambiato, la firma resta sul PDF di prima.
- ⛔ `gest_firme_sms` la scrive solo il server (niente insert/update per authenticated).
- Crediti: `consume_ai_credit('firma_sms',5)` col gettone dell'impresa PRIMA di Openapi;
  se Openapi rifiuta → `refund_ai_credit`. Una firma aperta per la stessa versione si
  RIUSA (non si paga due volte). «Annulla e rifai» non rimborsa (Openapi l'ha gia' fatta pagare).
- La firma va sull'ULTIMA pagina, a x=50 y=140 (`FIRMA_POS`), subito sotto «Firma del
  cliente:». ✅ Provato dal vivo l'8 nov: Openapi conta in punti PDF DALL'ALTO (con y=420
  cadeva a meta' pagina). In prova la pagina di firma offre nome scritto E disegnato, poi il
  codice SMS al numero scritto: ⛔ nelle prove usare il cellulare di Alex, mai uno inventato.
- ✅ Dal vivo l'8 nov: richiesta presa da Openapi, l'avviso `firma-sms-notifica` e' arrivato
  (stato passato da solo a WAIT_SIGNERS), il PDF si legge giusto. Manca la prova fino in fondo
  (codice SMS → DONE → PDF firmato nel deposito).
- Variabili Netlify: `OPENAPI_FIRMA_TOKEN` (scope esignature EU-SES + GET signatures) e
  `OPENAPI_FIRMA_URL` (`https://test.esignature.openapi.com` in prova,
  `https://esignature.openapi.com` vera). Senza: risponde 503 «non ancora accesa» e il
  gestionale lo dice. In prova il riquadro mostra la striscia «PROVA».
- Dipendenza nuova `pdf-lib` 1.17.1 in package.json. ⚠️ `package-lock.json` NON e' stato
  toccato apposta: e' gia' fuori passo (ci risolve supabase-js 2.110.0) e rifarlo avrebbe
  cambiato le versioni di tutte le funzioni.
- Banchi (nel contenitore di Claude): `banco-firma/banco.js` (33 verdi, finto Supabase +
  finta Openapi; sabotaggi: impronta e rimborso accusati) e `banco-firma/pagina.py`
  (30 verdi, gestionale e pagina del cliente, computer e telefono, zero errori, niente
  sotto 13 px). SQL provato su Postgres 16: il browser non scrive, un altro non vede,
  il preventivo cancellato lascia la firma.
- 8 nov 2026 (sera), decisione di Alex: **la firma SMS si paga SOLO coi crediti comprati**. Funzione `consume_ai_credit_pagati` (`sql/firma-sms-crediti-comprati.sql`, migrazione `firma_sms_crediti_comprati_8nov2026`): plan 'base' → solo `credits_extra`; abbonati 'ai'/'ai_pro' → prima la quota del mese, poi i comprati. I 30 regalati non valgono. `consume_ai_credit` non toccata. Collaudo fino in fondo fatto lo stesso giorno: firma DONE, PDF nel deposito, link firmato, email consegnata.

# 10 NOVEMBRE 2026 — ANTI-TRUFFA: AVVISO NELLE CHAT E «SEGNALA»

- Riquadro giallo «🔒 Per la tua sicurezza» sopra la chat del cliente (`#chat-sicurezza` in profilo-impresa.html) e sopra la chat dei 3 pannelli (`.msg-sicurezza`). Nelle email c'era gia' dal 9 nov (`netlify/functions/lib/avviso-sicurezza.js`), con la riga in piu' «non ti manda inviti a riunioni».
- «⚑ Segnala questa conversazione»: `js/segnala-chat.js` (in profilo-impresa per il cliente, si monta da solo dentro `#chat-aperta` nei pannelli, caricato DOPO pannelli-messaggi.js). Rpc `segnala_chat(p_conv, p_motivo)` (`sql/segnala-chat.sql`, migrazione `segnala_chat_10nov2026`): manda solo codice chat + motivo, impresa/cliente/ultimi 6 messaggi li legge il database; scrive in `segnalazioni` (colonne nuove tipo, riferimento, da, avvisata_il). Una volta al giorno per chat e per parte, max 30/ora sul sito.
- Email ad Alessio: `netlify/functions/segnala-avviso.js`, riceve solo l'id, parte se tipo='chat', meno di 10 minuti, avvisata_il vuoto (segnato PRIMA di mandare).
- Il blocco dei link e' doppio nel database (trigger `trg_blocca_link` del 4 nov e `blocca_link` del 9 nov su alcune tabelle): non fa danni, da pulire con calma.
- **P.IVA (10 nov, sera)** — ⛔ FALLA CHIUSA: un'impresa poteva scriversi `verificata = true` dal browser. Trigger `trg_proteggi_verifica` (`sql/piva-verificata.sql`, migrazione `piva_verificata_10nov2026`): `verificata`, `piva_stato`, `piva_controllata_il`, `piva_nome` le scrivono solo service_role/SQL Editor; se l'impresa cambia la P.IVA il controllo riparte e il bollino automatico si spegne (quello messo a mano dall'admin resta).
  `netlify/functions/verifica-piva.js` (ogni ora, minuto 23): cifra di controllo gratis → 'non_valida'; registro imprese con Openapi Company IT-start SOLO se c'e' `OPENAPI_COMPANY_TOKEN` su Netlify (valida → bollino; cessata → non_valida; non trovata → 'non_trovata', senza bollino). Senza token le P.IVA giuste restano da controllare.
  ⛔ NON usare VIES: conosce solo le P.IVA abilitate al commercio estero. Provato: la P.IVA di Alessio e quella di REDIR SRL, vere, risultano INVALID.
  Al 10 nov: 86 P.IVA scritte, 9 con la cifra di controllo sbagliata (errori di battitura), 97 imprese pubbliche senza P.IVA. L'admin mostra l'esito sotto «Verificata».

# 11 NOVEMBRE 2026 — LA REVISIONE DEL 10 NOV: PARTE 1 E PARTE 2 ONLINE

Tre push, tutti controllati su Netlify e collaudati sul sito vero:
→83bc76e← (7 difetti), →479c262← (finestre, Altro, Excel, 14 px), →ef58797← (Professionista fuori da Altro).

## Cosa c'e' di nuovo
- **`js/ti-finestra.js`** (caricato per primo nei 3 gestionali): la finestra NOSTRA.
  `await tiChiedi(testo,{si,no,rosso})` → true/false; `tiAvviso(testo)`.
  ⛔ **`gconfirm()` adesso restituisce una Promise**: si scrive SEMPRE `await gconfirm(...)`,
  dentro una funzione `async`. Sono stati convertiti →~85← punti (alert, confirm, gconfirm) in
  →33← file con un attrezzo che legge il codice (acorn) e mette `async` dove serve.
  Chi scrive un `confirm(` nuovo nel gestionale sbaglia: usare `tiChiedi`.
- **La domanda prima di uscire** (sempre in ti-finestra.js): se in un modulo hai SCRITTO qualcosa
  (eventi `input` veri, non i valori messi dal codice) e premi Indietro/Annulla (`data-action="close"`,
  `.sh-back`, `.ti-back`) chiede «Hai scritto qualcosa: esco senza salvare?». Dentro `#sheet` conta
  SOLO `data-action="close"`: un «Annulla» con un'altra azione chiude un pezzo del modulo.
  I pulsanti Salva/Invia/Manda/Crea/Registra azzerano il segno.
- **«Parla» non copre nessun pulsante** (`js/gest-voce.js`, `liberaSotto`): guarda in 15 punti cosa
  c'e' sotto; se c'e' un pulsante o una casella, sale sopra (massimo al 75% dello schermo).
- **Sconto**: regola rossa «DA CORREGGERE» in preventivo (≥100% o euro ≥ totale voci), fattura e
  computo (≥100%). Classe `.ctr-riga` = caselle affiancate, il messaggio va sotto la riga.
- **Clienti per reparto**: ricevuta e fatture usano `_cliOr()` come la sezione Clienti.
- **Schermata reparti** (`js/gest-altro.js`, solo computer): fuori «Sei anche un professionista?»,
  «Dati azienda», «Noleggio»; il resto sotto «Altro ▾». Sul telefono resta tutto nel «Menu».
  ⚠️ `gest-anche-pro.js` mette il suo pulsante accanto ad «App operaio», che sta nel menu: gest-altro
  lo riporta fuori (osservatore con `subtree:true`).
- **Noleggio**: «Scarica per Excel» dentro il menu «⋯» (`.nol-piu`) di ogni sezione.
- **14 px**: barra in basso del telefono (con `letter-spacing:-.3px`, se no «Prevent…»), bollino AI,
  «Reparto attivo», righe AI.
- Zero grigio nei reparti; «1 messaggio»; «Sei anche un professionista?» sul telefono solo nel menu.
- Nome del saluto: `imprese.nome` del fondatore = «Alex» (era «luigi»).
- **Pulizia dati**: tolti PROVA di Claude, reparto «Prova Tasse e fisco» (con 16 fatture), 22 chat di
  prova, Cestino svuotato. Righe dell'account: →16.823← → →13.857←; Cestino →2.569← → →0←.

## Come si lavora da oggi (vale piu' delle righe vecchie qui sopra)
- **Il push lo fa Claude** da una copia del repo nella nuvola (`/home/claude/trovaimpresa`, collegata
  con add_repo). Dopo il push si allinea la cartella di Alex: `device_request_delete_permission` sulla
  cartella, poi `git fetch`, `git update-ref refs/heads/main origin/main`, `git read-tree origin/main`,
  `git checkout origin/main -- <file cambiati>`. Cosi' il suo `git status` resta pulito.
- ⛔ Nella cartella di Alex i file sono CRLF e il repo e' LF: lavorando dalla VM Linux tutti i file
  sembrano cambiati. Si scrivono i file in LF, mai `git add -A` dalla cartella collegata.
- **Le foto a 1920**: il browser dell'app mostra solo un pezzo dello schermo. Si usa il finto Supabase
  (`prove-claude/banchi-fissi/computo/finto-impresa.js`) con `prove-claude/attrezzi/anteprima.js`:
  `node anteprima.js <sito> gestionale-app.html 1920 1080 out.png "<codice>"` (il cancello e' spento).

# 11 NOVEMBRE 2026 (sera) — LA REVISIONE, PARTE 3 E 4

- **`tiSpunta(testo,{rosso,sotto,vai,bott,durata})`** in `js/ti-finestra.js` (caricato in tutti e 3 i gestionali): spunta verde che si disegna e sparisce da sola in →1,3← s; con `rosso` e' una X rossa; con `vai` resta finche' non tocchi un pulsante. Usata SOLO sui momenti di traguardo (fattura pagata/emessa, lavoro finito, preventivo accettato, giornata salvata, mezzo rientrato, giornata mandata dall'operaio, primi passi finiti, fattura fornitore contro le bolle). ⛔ Non metterla sui salvataggi normali: se esce sempre non dice piu' niente.
- **Primi passi** (`js/gest-primi-passi.js`): 3 passi — cliente, preventivo (Parla/Scrivi con l'AI), mandalo al cliente (`gestInviaCliente` sull'ultimo preventivo). Il passo 3 conta i preventivi con stato diverso da `bozza`.
- **«Il tuo mese»** in cima all'Assistente: i numeri li calcola `gest-riepilogo.js` (`window._tiMese`), li scrive `window.assMese` in `gest-assistente.js`. Incassato = lo stesso `incMese` del Report (SENZA IVA). Giornate = `giorGruppi()` di `gest-giornate.js` (la regola di cosa e' una giornata sta li', una volta sola). Preventivi accettati = colonna nuova **`gest_preventivi.accettato_il`**, la scrive il trigger `trg_gest_preventivi_accettato_il` (`sql/preventivi-accettato-il.sql`, gia' eseguito, riga in PROVE). Per i preventivi accettati prima dell'11 nov si usa la data del preventivo.
- **Bolle contro fatture**: `bfControllaFattura(fornitore,data)` in `gest-bolle-fatture.js` si chiama dopo il salvataggio di una fattura fornitore; nell'Assistente la riga rossa usa `acqCaricaMese` + `bfConfronta` (mese in corso e scorso), azione `rie-bolle` → `acqApri(mese)`.
- **Banchi**: `prove-claude/` sta GIA' dentro la copia nella nuvola (`/home/claude/trovaimpresa/prove-claude`): `bash prove-claude/banchi-fissi/gira-conti.sh` (34 verdi). Per fotografare i PDF veri: `attrezzi/anteprima-pdf.js` (come anteprima.js, ma serve jsPDF da `/home/claude/lib` e salva i PDF accanto alla foto).
- Il finto Supabase (`finto-impresa.js`) adesso sa `count`, `lt`, `gt`.

# 15 NOVEMBRE 2026 (sera) — TASSE E FISCO: «CHI PAGA PIÙ TASSE?»

- File nuovo `js/gest-fisco-confronto.js` (dopo gest-fisco-tasse.js in gestionale-app.html), stile `.fc-*` in fondo a `css/gestionale.css`. Pulsante nuovo, il primo di «Ti serve aiuto?» (`ftStrumenti`), azione `fc-apri`.
- Confronta sugli stessi incassi e spese: Forfettario, Ordinario, Srl (non per il professionista) e Dipendente. Forfettario e ordinario sono `ftStima()`: i conti NON sono rifatti.
- Srl: un socio solo che lavora e tira fuori tutto l'utile (IRES 24%, IRAP 3,9%, dividendi 26%, INPS artigiani). Esce sempre la piu' cara: manca il caso «lascio i soldi in societa'» (proposto ad Alessio, non ancora chiesto).
- Dipendente: lordo = incassi − spese; 9,19%, detrazioni da lavoro, taglio del cuneo 2026. Con «Dipendente in cassa edile»: trattenuta operaio 1,3972% e costo per la ditta (INPS, INAIL, cassa edile 8,4272%, TFR). Percentuali Cassa Edile di RIETI 2026 (tabella ufficiale); INPS 33,68% e INAIL 7,5% sono medie e l'impresa le cambia: si ricordano in localStorage (`ti_fc_ditta`), NON nel database.
- Tutti i numeri di legge sono le costanti `FC_*` in cima al file, con la fonte.
- Banco: `prove-claude/banchi-fissi/banco-fisco-confronto.html` (?p=forf&apri=1&inc=40000&spese=8000).
- Il push lo fa Claude dal clone in nuvola (`/home/claude/trovaimpresa`, add_repo con push).

# 15 NOVEMBRE 2026 (sera, 2) — FATTURA ELETTRONICA: PREZZI E PAGINE GOOGLE

- I pacchetti SDI veri (Stripe e gestionale) sono →9,90← € (50) e →29← € (200). Le pagine pubbliche dicevano ancora →7,90←/→24←: corrette (prezzi, gestionale, migliori-gestionali-gratis, gest-ricevute.js).
- `software-fatturazione-elettronica-edilizia.html`, `software-gestionale-imprese-edili.html` e il generatore `dati-gestionale-problema.js` dicevano «non manda la fattura allo SDI»: falso dal 5 nov. Ora dicono che la manda con un clic.
- Margine: 50 invii ≈ →6← € (Openapi 0,07 €/invio + Stripe), 200 invii ≈ →14← €.
- ⛔ Se cambiano i prezzi dei pacchetti, cambiarli in TUTTI questi file e in `js/gest-sdi.js`.

# 16 NOVEMBRE 2026 — L'AI DEI PREZZI NEL COMPUTO: RICERCA RIFATTA, «LA PIU' VICINA», IL BINARIO

Tutto in `netlify/functions/chat-gestionale.mjs` (blocco fra `>>> RICERCA-PREZZARIO` e `<<< RICERCA-PREZZARIO`, attrezzi `righe_senza_prezzo` → `cerca_prezzi` → `prezzi_computo`) e in `js/gest-computo-ai.js` (`caiApriPrezzi`).

- **Il registro delle ricerche (`diario`)**: viaggia nell'ultima riga della risposta (`fine:true`), solo per pintoalessio@icloud.com e info@trovaimpresa.com. Per ogni riga: parole cercate, letture, voci rimaste, tolte per unita'/materiale/variante, le 5 mostrate, le scelte, e i TEMPI (`giro` = ogni chiamata all'AI, `ricerche_ms`, `binario`, `totale_ms`). Non scrive niente nel database.
- **La ricerca**: parola INTERA (`\m` di Postgres, filtro `imatch`), SINONIMI da cantiere, al massimo 3 letture per riga, voci in fila con `puntiVoce`.
- **I controlli** (`stessoMateriale`, liste `MATERIALI` e `DISTINTIVE`): se la riga dice un materiale o a cosa serve, la voce lo deve dire anche lei. ⚠️ «grés» nella Tariffa del Lazio ha la e ACUTA (`gr[eèé]s`); il controsoffitto in cartongesso si chiama «pannelli di gesso … rivestiti»; «adduzione» NON e' una parola che distingue (tolta).
- **«La piu' vicina»** (`vicinaDi`, `memoC.vicine`, `campi.vuote`): le righe del pezzo rimaste senza prezzo arrivano alla schermata «Controlla i prezzi» sotto il titolo «N righe non ci sono nel tuo prezzario», con la voce piu' vicina e il suo prezzo. Stessa unita' e stesso materiale → si puo' prendere (MAI con la spunta gia' messa); altra unita' o altro materiale → si legge e basta; niente di simile → «il prezzo mettilo tu». La schermata si apre anche con sole righe vuote.
- **Il binario** : la frase del pulsante («Nel computo «X» metti i prezzi alle lavorazioni che sono a zero…») la riconosce il SERVER, che trova il computo (titolo uguale, uno solo) e legge le righe a zero senza chiederlo al modello: il primo giro e' un `tool_use` finto di `righe_senza_prezzo`. Se il titolo non si trova si fa come prima.
- **Il traduttore dello studio** (`_SKIP_UTENTE` in `js/gest-ingresso.js`) non tocca piu' `.cai-desc` e `.cp-orig`: «Pulizia finale di cantiere» diventava «di pratica».
- ⛔ Il cancello `#pubblica` in netlify.toml e' stato TOLTO: ogni push su main pubblica. Non rimetterlo.

## I numeri (Tariffa del Lazio, 12.764 voci, computo di prova da 36 righe, reparto «ferramenta»)
- 16 nov mattina, 16 righe difficili: 3 proposti, 1 sbagliato → dopo la ricerca nuova 7 proposti, 0 sbagliati.
- 16 nov pomeriggio, 36 righe in due giri (PRIMA di «la piu' vicina» e del binario): 22 proposti (2 per codice), 18 giusti, 1 sbagliato (rasatura a gesso al posto della rasatura per pitturare), 3 da guardare, 14 vuoti; 22 s e 20 s a giro.
- ⚠️ Il risultato dipende dalle PAROLE che sceglie l'AI in `cerca_prezzi`, e l'AI a volte non sceglie una voce buona che ha davanti (guaina liquida, punto luce deviato): per questo le vuote si fanno vedere con la piu' vicina.
- Nel prezzario del Lazio NON ci sono: radiatore in alluminio, piatto doccia in ceramica, porta in legno tamburata, tubo di scarico in polipropilene a metro, pulizia finale. Il quadro elettrico da incasso e' a m² (per l'appartamento la voce e' «Centralino»).

## Come si prova dal vivo
- Reparto «ferramenta» (`mestiere_id` 40edb9f3-04fb-4a87-8790-65ff75ec8c0d, account info@ = utente 1119cf1e…): computo «PROVA CONTROLLORE n» creato con SQL (`gest_computi` + `gest_computo_voci` a prezzo 0). Le 36 righe stanno in `prove-claude/banchi-fissi/assistenza-ai/computo-36-righe.sql`.
- Dal browser integrato, sul gestionale aperto: `fetch` a `/.netlify/functions/chat-gestionale` col gettone di `window._gc`, la frase del pulsante (secondo giro: + « Salta le prime 20 righe a zero: le hai già provate.»), e si legge `fine.diario`. Ogni giro costa 5 messaggi AI.
- Alla fine si cancella computo, voci e righe di `gest_chat_messaggi` della prova e si riconta: 5 computi e 91 messaggi per quell'utente.
- **Banco a secco**: `prove-claude/banchi-fissi/assistenza-ai/banco-prezzario.mjs` (28 prove, prezzario finto, niente rete), dentro `gira-assistenza-ai.sh`.
- ⚠️ `banco-attrezzi.mjs` (5 rosse) e `banco-moduli.mjs` (6 rosse) sono SCADUTI dal 7 novembre (attrezzi e moduli nuovi): rosse uguali prima e dopo il lavoro di oggi. Da aggiornare.

## 16 nov 2026 (sera) — IL COMPUTO DEL PROFESSIONISTA: RIBASSO, FIRMA, TECNICO (online, a8e8d38)
- **Il ribasso si salva da solo** quando si esce dalla casella `#co-rib` (ascoltatore `change` in `computoForm`, solo se il computo esiste gia'): PDF e «Crea il preventivo» leggono il numero SALVATO, e prima uscivano senza ribasso. Fuori scala (<0 o >100) non si salva: lo ferma il «Salva».
- **PDF del computo** (`computoPdf` in `js/gest-computo-pdf.js`): in alto `azAlbo(az)`; in fondo luogo e data, «IL TECNICO» (studio) o «L'IMPRESA» (gli altri), nome, albo, riga «(timbro e firma)». Una misura sola senza nome e senza misure non lascia piu' una riga quasi vuota sopra «Sommano».
- **`gest_azienda.tecnico_firma`** (`sql/2026-11-16-tecnico-firma.sql`, gia' eseguito, riga in PROVE): casella «Nome del tecnico che firma» nei Dati azienda dello studio. Vuota = esce il nome dello studio.
- Provato dal vivo (`?vedi=professionista`, reparto «ferramenta»): casella salvata e riaperta, ribasso 7,5 salvato da solo, PDF col ribasso, il tecnico e l'albo. Pulito tutto.
- ⚠️ `banco-tre-ruoli.js` (17 rosse) e `banco-computo-ribasso-reparti.js` (8 rosse) sono SCADUTI (menu e reparti cambiati): rosse uguali prima e dopo.
- Come fotografare un PDF vero: `anteprima.js` + rotta di `jspdf.umd.min.js` su `/home/claude/lib/node_modules/jspdf`, `API.save` sostituita che restituisce `output('datauristring')`, poi `pdftoppm`.

## 16 nov 2026 (sera, 2) — «LA PIU' VICINA» LONTANA, E SPOSTARE PIU' LAVORAZIONI INSIEME
- **Vicina «lontana»** (`vicinaDi(...,parole)` in chat-gestionale.mjs): la voce piu' vicina si puo' prendere con la spunta SOLO se ha dentro tutte le parole cercate e non dice all'inizio un uso che la riga non dice (`DISTINTIVE`). Se no `perche:'lontana'`: si legge e basta («Somiglia soltanto…»). Nato dal vivo: tramezzatura → muratura faccia a vista, quadro elettrico → quadro luminoso. Banco prezzario: 31 prove.
- **«☑ Sposta più lavorazioni»** nel computo (pagina Lavorazioni, in alto; solo con almeno 1 capitolo e 2 lavorazioni): `compSelModo` / `compSel` / `compSelSposta()` in `js/gest-computo.js`, azioni `comp-sel-*` in `js/gest-finestre-eventi.js`, stile `.comp-sel-*` in fondo a `css/gestionale.css`. Tocchi le righe, scegli il capitolo (o «Senza capitolo»), «Sposta»: vanno IN FONDO a quel capitolo nell'ordine che avevano (`ordine` = max del computo + k). Mentre scegli frecce e × non ci sono. La barra e' sticky a 62 px (sotto i passi del computo); sul telefono e' bassa.
- 16 nov (sera, 3): la vicina e' «lontana» anche se le manca una delle prime DUE parole piene della riga (quadro elettrico → quadro luminoso); banco 32 prove. PDF del computo PRIVATO: sotto il totale «Importi IVA esclusa» (l'IVA si decide nel preventivo; nei lavori pubblici niente riga).
- 16 nov (sera, 4): la regola (7) non bastava con la descrizione VERA del prezzario («elettrico» combaciava con «a cancellazione elettrica» in fondo alla voce). Adesso le prime due parole piene della riga devono stare nei primi 90 caratteri della voce (`testa` in `vicinaDi`). Nel banco la voce E2 ha la descrizione vera e intera; 32 prove. ⛔ Le prove del banco usano le descrizioni VERE, non accorciate.

## 16 nov 2026 (sera, 5) — LA PROVA DA GEOMETRA: EXCEL, LAVORI PUBBLICI, SAL, DUPLICA E VARIANTE
Provato dal vivo nel reparto «ferramenta» (`?vedi=professionista`, computo «PROVA CONTROLLORE 14» creato con SQL: 2 capitoli, 5 lavorazioni, 2 misure, 350 € di sicurezza). Trovato e corretto:
- ⛔ **Importa da Excel: i numeri con 3 decimali entravano MILLE volte piu' grandi** (12,345 m² → 12.345; 22,125 € → 22.125 €). Una cella numerica di Excel arriva come testo all'inglese «12.345» e la regola italiana la leggeva dodicimila. `_pzCrude` / `_pzNumCella` in `js/gest-sal-prezzario.js`: per i file Excel veri (non i CSV) quantita', prezzo e manodopera si prendono dal valore vero della cella. Vale per il computo (`compImporta`) e per il prezzario (`pzImporta`). Banco: `prove-claude/banchi-fissi/computo/banco-importa-excel-numeri.js` (8 prove; serve `xlsx@0.18.5`).
- **Ribasso e totale (lavori pubblici)**: il riquadro diceva «Totale 4.096,03 · Ribasso 10% −374,60» senza dire che 350 € erano sicurezza: adesso ha le stesse righe del fondo delle Lavorazioni (`compRibConto`).
- **Quadro economico allo studio**: «di cui costo del tempo speso» → il traduttore non tocca piu' `#co-qe-a` (`_SKIP_UTENTE`).
- ⛔ **SAL: «Gia' chiesto coi SAL prima» era 0 su ogni SAL nuovo** (e su quello appena creato): il secondo acconto usciva intero finche' non si usciva e rientrava. `salPrecTot` si legge fresco in `salForm`. PDF e fattura erano giusti (leggono il database).
- **SAL col ribasso**: sopra «Fatto dall'inizio» ci sono le righe «Lavori fatti, ai prezzi del computo» e «Ribasso del computo».
- «← Torna al computo» dal SAL riporta alla pagina «Acconti (SAL)».
- **Duplica e Variante** copiano anche `sicurezza`, `giorni`, `insieme` dei capitoli (prima la copia perdeva il segno «costi della sicurezza» e il totale cambiava).
- **Lista per la gara**: il prezzo in lettere andava a capo in mezzo alla parola senza trattino; una riga senza prezzo scriveva «zero/00» (adesso resta vuota).
- Non letto, e lo dice: l'Excel esportato da PriMus («DESIGNAZIONE DEI LAVORI», righe «SOMMANO»): risponde «manca la riga di intestazione». Il PDF di PriMus invece si legge.
- 16 nov (sera, 6): **«Indietro» dentro una lavorazione o un SAL torna al computo** (prima chiudeva tutto: `close` in `js/gest-finestre-eventi.js`). **L'invito «Metti il Gestionale sul telefono» si fa da parte con un modulo aperto** (`body:has(.overlay.open)` in `js/app-invito.js`): copriva «Annulla»/«Salva» nel computo sul telefono e nelle schede del Noleggio a 360 px (le 5 rosse di `tools/banco-gestionale.js noleggio` sono sparite). Telefono a 375 px, computo pubblico: 6 pagine, lavorazione e SAL senza niente fuori schermo, niente sotto 13 px, niente coperto.
- 16 nov (sera, 7) — collaudo dal vivo dopo il push →9531cbd← (computo «PROVA CONTROLLORE 15»): Excel 12,345 × 22,125 = 273,13 ✔, ribasso con la sicurezza ✔, «costo della manodopera» ✔, «Già chiesto coi SAL prima» −1.517,23 sul SAL 2 nuovo ✔, Indietro → pagina SAL ✔, Duplica tiene la sicurezza ✔, lettere col trattino ✔. ⛔ **TROVATO: il SAL ribassa i costi della sicurezza quando stanno nel CAPITOLO marcato** (la vista `gest_sal_righe_calc` guarda solo la casella vecchia): schermo corretto in `salForm`/`salAggiorna` (`data-capsic`); per PDF e fattura serve `sql/2026-11-16-sal-capitolo-sicurezza.sql` — **DA ESEGUIRE** (la migrazione dal connettore e' stata bloccata: serve l'ok di Alessio). Al 16 nov nessun computo vero ha un capitolo sicurezza: nessun SAL vero e' sbagliato. Il traduttore dello studio cambia «Lavori fatti» in «Pratiche fatte»: nel SAL la riga dice «Quello che hai fatto».
- 16 nov (sera, 8): **SAL e capitolo sicurezza CHIUSO** — migrazione `sal_capitolo_sicurezza_16nov2026` eseguita, schermo online (→756ee35←); provato dal vivo: 1.000 € lavori + 350 € sicurezza, ribasso 10% → schermo e PDF 1.250 €. **Quello che la voce dice IN PIU'** (`inPiu`, `mettiInFila`, lista `IN_PIU` in chat-gestionale.mjs): se la riga non dice gesso / pedonabile / autolivellante… la voce che lo aggiunge va DOPO quella semplice, e all'AI arriva il campo `in_piu`. «non pedonabile» non conta. In `puntiVoce` +150 a chi ha TUTTE le parole cercate nei primi 90 caratteri. Nato da: rasatura a gesso (11,68) al posto di «Stuccatura e rasatura di intonaci» (6,32); guaina liquida pedonabile (50,60) al posto della semplice (13,23). Banco prezzario: 44 prove, con le descrizioni vere.

## 16 nov 2026 (sera, 5) — «COMPUTO DA PREZZARE» PER IMPRESA E ARTIGIANO: CAPITOLI, COMPUTO CORTO, PAROLE SEMPLICI (online, 10f49d1)
- **I capitoli del geometra** (`js/gest-computo-pdf.js`): `_compTitoloCapitolo()` = sola descrizione in MAIUSCOLO, corta, non un totale (`COMP_NON_CAPITOLO`). Excel (`compImporta`) e PDF (`_cpLeggi`, `capAttesa`/`capCorr`): diventa capitolo solo se DOPO c'e' una lavorazione. `_compScriviVoci(cid,voci,capitoli)` crea i capitoli (`_compScriviCapitoli`, riusa quello con lo stesso titolo) e mette `capitolo_id`; nelle voci `_cap` e' solo il posto nella lista, nel database non esiste.
- **PDF, descrizione pulita**: `_cpXFineDesc()` trova dove finisce la colonna della descrizione (righe di solo testo, fino al primo salto > 14 pt; serve `w` nelle parole di `_cpParole`); `_cpMisuraDestra()` butta le righe con un numero con la virgola oltre quella colonna; `_cpTestoDesc()` tiene solo le parole dentro. Prezzi nella conferma sempre a due decimali (`_przCasella`).
- **Calendario**: `cronoSenzaCapitolo()` + riquadro giallo `.cg-fuori` + `cronoFuoriMetti()` (azione `crono-fuori-metti`): mette le lavorazioni senza capitolo in «Altri lavori».
- **Computo corto** (solo `ruoloUtente!=='professionista'`): in fila Lavorazioni, Prezzi, Totale; le pagine 4-5-6-7 hanno classe `.dietro` (nascoste finche' non sono `.on`) e si aprono dal menu «Altro» (`co-pag`).
- **Scheda della lavorazione corta**: `compVoceCorta(v,isNew)` gira DOPO `compVoceSemplice` (6 nov, NON e' la stessa cosa: non riusare quel nome). SPOSTA le caselle (descrizione, quantita', unita', prezzo, conto) in `.cv-semplice` e chiude tutto il resto in `<details class="cv-altro">`; aperto da solo se la lavorazione ha le misure. «Salva nel mio prezzario» scende in «Altro».
- **Parole semplici**: `_cpar(studio,semplice)` in cima a `compVoci`. Ribasso → Sconto · Acconti (SAL) → Acconti a lavoro fatto · Cronoprogramma → Calendario dei lavori · Crea la variante → Fai una copia per le modifiche · analisi dei prezzi → come è fatto ogni prezzo · Lista da far prezzare → Foglio senza prezzi · Lavori pubblici → Gara pubblica. Menu e titolo della sezione SAL: `adattaMenuImpresa` (gest-reparti.js) e gest-riepilogo.js. ⚠️ NON cambiati: dentro la sezione SAL (gest-sal-prezzario.js, ~70 «SAL»), la pagina «Cosa è cambiato», i PDF.
- **Pulsanti**: nella pagina Lavorazioni i due dei prezzi solo in cima; nella pagina Prezzi stessi nomi + quello dell'AI; nel menu «Altro» il foglio dei prezzi costruiti c'e' solo se una lavorazione ha `prezzo_da_analisi`. Il nome resta «Computo da prezzare» (scelto da Alex il 16 nov; «Elenco lavori da prezzare» non c'e' piu' da nessuna parte).
- Piccoli: `_compNomeFile()` (niente «computo--»), `_misLetta` col punto delle migliaia, «— nessuno —», `.ctr-nel-menu` (frase lunga dell'AI nel menu).
- ⛔ **Lezione 1**: `git rebase … ; controllo ; git push` in fila con `;` ha PUBBLICATO a meta' rebase (0c028ec, due commit su tre) mentre il controllo diceva rosso: 15 crediti buttati. Si usa `&&`, e il push sta in un comando suo dopo aver letto il controllo.
- ⛔ **Lezione 2**: due sessioni di Claude lavoravano insieme sullo stesso repo e sullo stesso reparto «ferramenta»: conflitti al rebase, e l'altra ha cancellato il mio «PROVA CONTROLLORE 15» a meta' collaudo. Prima del push `git fetch`; nelle prove dal vivo si crea il computo e lo si prova SUBITO, in una chiamata sola.
- ⚠️ `tools/banco-gestionale.js app`: 34 rosse uguali prima e dopo (la striscia «Installa» copriva «Salva» a 360 px; l'altra sessione l'ha toccata in 9531cbd: da rilanciare). Dura ~8 minuti.
- NON provato: un file VERO di un geometra (Excel e PDF di prova li ha fatti Claude), l'artigiano dal vivo (solo impresa e studio), il telefono vero.
- **16 nov (notte) — il lettore del PDF provato su DUE computi VERI** (pubblici, letti dal browser di Alex sul sito dell'ente, senza scaricarli): Camera di Commercio di Bari (PriMus, 309 pagine, 501 lavorazioni) e Comune di Bricherasio (altro programma, 107 pagine, 546 lavorazioni). Dopo le correzioni: 501/501 e 546/546, totale che torna a 7 e a 1 centesimo. Cosa ha insegnato: «SOMMANO a corpo 1,00» (unita' di due parole: le lavorazioni sparivano zitte → ora `perse` le conta e la schermata lo dice); «1 / 493» accanto al numero; un secondo codice sotto il primo («RP. E16.03a», «ARIAP 3.2.1.6.6» → `corr.chiusa`); i titoli di PriMus «… (SbCat 1)» (`_cpTitoloPrimus`, vince il piu' vicino alla lavorazione); «21 maggio 2024» preso per la lavorazione 21; il codice nella colonna della descrizione («Nr. 1  01.A02.A80.020» → `_cpECodice`); la misura dentro la colonna della descrizione (`_cpMisuraInColonna`: numero con la virgola staccato da un salto largo, o riga di soli numeri).
  Come si rifa': nel browser integrato si apre la home dell'ente, si caricano con `<script>` pdf.js e `https://trovaimpresa.com/js/gest-computo-pdf.js`, `fetch` del PDF (stesso sito), poi `_cpParole(blob)` e `_cpLeggi(pagine)`. Dalla nuvola e dalla shell del PC i siti degli enti sono bloccati.
- 16 nov (sera, 9): **dopo il PDF del geometra il computo RESTA APERTO**. `compPdfMetti` (js/gest-computo-pdf.js) non fa piu' `closeSheet()`: chiama `compTornaAlComputo()` e ci si ritrova sulle lavorazioni appena entrate. «Annulla»/«Indietro» nella schermata «Controlla quello che ho letto» (`#cp-lista`) tornano al computo (`close` in js/gest-finestre-eventi.js). L'Excel restava gia' aperto.
- 16 nov (sera, 9): **provati dal vivo** la fattura dell'acconto dal SAL (1.250,00 intero / 1.243,75 al netto della ritenuta 0,5%, tipo «acconto») e l'invito «Metti il Gestionale sul telefono» a 375 px (`?prova-app=1`: con un modulo aperto sparisce, i pulsanti in fondo sono liberi). **L'Excel di PriMus si legge**: `_compPrimusExcel(righe,crude)` in `js/gest-computo-pdf.js` (intestazione «DESIGNAZIONE DEI LAVORI», quantita' e prezzo dalla riga «SOMMANO m²», codice sotto il numero, capitoli «(SpCat n)», apice delle migliaia «2´000,00»); le lavorazioni senza SOMMANO si contano e si dicono. ⚠️ Il banco (`banco-importa-excel-primus.js`, 15 prove) usa un foglio RICOSTRUITO dalla stampa di PriMus: manca la prova con un file vero. **I banchi vecchi sono aggiornati**: `banco-attrezzi.mjs` (61), `banco-moduli.mjs` (42), `banco-tre-ruoli.js` (61), `banco-computo-ribasso-reparti.js` (46). `gira-computo.sh` adesso li fa girare SUL POSTO (6 banchi, niente zip); `finto-impresa.js` sa `lt` e `gt`. Nei banchi «acceso» = c'e' nel menu e non e' spento per il ruolo (il menu e' corto dal 6 nov). **Trovato aggiornando il banco dei reparti**: se il reparto ricordato non c'e' piu' e l'auth arriva per prima, il browser continuava a ricordarlo e non diceva niente → `pulisciRepartiSpariti` (js/gest-base.js) adesso lo dimentica (`_dimentica`) e, se lo trova fra i morti, lo dice.
- 17 nov (mattina): **l'Excel di PriMus provato sul sito vero** (→e905b1a←, computo «PROVA CONTROLLORE 19» in «ferramenta», poi cancellato: 5 computi, 91 messaggi, 0 prove). Foglio fatto come PriMus, caricato con `compImporta(file)`: 4 lavorazioni nei capitoli giusti, 15,39 × 22,125 = 340,50, «a corpo» 2.000,00, e la domanda prima di scrivere («È un computo di PriMus: ho letto N lavorazioni… ⚠ 1 lavorazione non letta (la n. 5) · ⚠ 1 senza prezzo… Vado?»); con «No» non entra niente. **«Sommano positivi / Sommano negativi»** si saltano: vale solo la riga «SOMMANO <unità>» (32,40, non il parziale 36). Banco `banco-importa-excel-primus.js`: 16 prove. ⚠️ Manca ancora la prova con un Excel esportato DAVVERO da PriMus (chiesto ad Alex). Nelle prove dal vivo la finestra della domanda si legge dai pulsanti `.tif-si` / `.tif-no` (`.tif-ov` non esiste).
- 17 nov (mattina, 2): **«SAL» e «variante» non si leggono piu' per impresa e artigiano** (lo studio e i PDF restano uguali). `_sa(studio,semplice)` in cima a `js/gest-sal-prezzario.js` (come `_cpar` del computo): SAL / stato di avanzamento → **acconto** in elenco, scheda, avvisi; anche nel Cestino (`gest-cestino.js`), nel riepilogo (`gest-riepilogo.js`), nel controllo AI della scheda (`gest-ai-moduli.js`) e nella riga sotto il titolo della sezione (`adattaMenuImpresa`, `#sal .gal-intro`). Pagina «Cosa è cambiato»: Variante → **Copia con le modifiche**, «Scarica il foglio delle modifiche», titolo della copia «(modifiche)», ribasso → sconto, percentuale a un decimale (lo studio tiene i tre). Per tutti: «1 riga uguale non elencata»; la ritenuta su un acconto negativo non scrive piu' due «meno». ⚠️ NON cambiati: `js/gest-fatture.js` («La fattura è salvata. Il SAL no.», `_salNome`): da decidere con Alex. `tools/banco-gestionale.js app`: ZERO difetti (erano 34). Foto col banco: `tools/foto-gestionale.js`; per la pagina 7 del computo si aggiunge a `B.DATI` un computo con `variante_di` e le voci in `gest_computo_voci_calc`, poi `computoForm(...)` e `compPag(7)`. In nuvola playwright si prende da `/opt/npm-tools` (in `/tmp/banco` va messo solo `@supabase/supabase-js`).

