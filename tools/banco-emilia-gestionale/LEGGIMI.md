# Banco di Emilia del GESTIONALE (21 dic 2026)

100 domande vere (impresa, artigiano, studio tecnico: errori, dialetto, spagnolo,
inglese, rumeno, insulti, trabocchetti, «cancella tutto», «chiamami») fatte alla
Chat con AI del gestionale (`netlify/functions/chat-gestionale.mjs`).

- Gira il codice VERO della function. Finti solo il database (`dati.mjs`: impresa
  «Edil Fontana», 3 reparti, clienti, lavori, preventivi, fatture, computi, ore,
  mezzi, carte…; `finto-supabase.mjs` applica DAVVERO i filtri e la RLS) e le
  righe aggiunte al manuale (`../banco-emilia/aggiunte.json`).
- `aggancio.mjs` sostituisce `@supabase/supabase-js` col finto, solo nel banco.
- Ogni scrittura nel database è segnata: l'AI non deve scrivere MAI (solo il registro
  della chat).
- La chiamata ad Anthropic passa dalla Edge Function Supabase `emilia-banco`
  (chiave in `/home/claude/.banco_segreto`, MAI nel repo; nella function c'è solo
  l'impronta sha-256). ⛔ A fine lavoro la function viene SPENTA (risponde 410):
  per rifare il banco va rimessa su con una chiave nuova, col permesso di Alex.
- Uso (dalla radice del repo):
  `node tools/banco-emilia-gestionale/banco.mjs tools/banco-emilia-gestionale/domande.json out.json 5 [n,n,n]`
  poi `node tools/banco-emilia-gestionale/istruzioni.mjs /tmp/istr.txt` e
  `python3 tools/banco-emilia-gestionale/controlla.py out.json /tmp/istr.txt`
  (telefonate, fondatore, scritture, pulsanti/id inventati, euro non letti, nomi fra «» che non esistono).
  Le risposte vanno comunque LETTE una per una: il controllo trova solo i difetti grossi.
- Gli altri banchi `tools/*.mjs` che importano la chat: `node --import <file con register('./tools/banco-emilia-gestionale/aggancio.mjs')>`.
- `risposte-prima.json` = giro 1, `risposte-dopo.json` = dopo le correzioni.

## Domande VERE degli iscritti (21 dic 2026, sera)

`domande-vere.json`: →26← domande prese da `gest_chat_messaggi`, `supporto_messaggi`,
`emilia_non_so` (nomi, numeri ed email cambiati). Si fanno girare come le altre:
`node tools/banco-emilia-gestionale/banco.mjs tools/banco-emilia-gestionale/domande-vere.json out.json 5`.
`risposte-vere-prima.json` = prima delle correzioni, `risposte-vere-dopo.json` = dopo.
Per rifarle: rileggere le tabelle (solo lettura, senza il fondatore e gli account di prova)
e aggiungere qui le domande nuove che Emilia sbaglia.

## Cantiere, materiale, ferie, avvisi (23 dic 2026)

`domande-23dic-cantiere.json` = altre 24 domande (101-124), da girare insieme alle 100. In `dati.mjs` ci sono
`gest_compiti` e `gest_materiale_manca` (con dentro apposta un lavoro di un altro reparto e righe di un altro
iscritto: non devono uscire mai). Attrezzo nuovo `lavori_della_squadra` (`lavoriDellaSquadra()`): prima a «cosa deve
fare Marius?» Emilia guardava solo i lavori vecchi e diceva «niente». Ferie e malattie NON le legge, apposta.
⚠️ Il banco usa la data VERA di oggi, i dati finti sono fermi al 21 dic 2026: «domani» e i ritardi cambiano col giorno.

## Richieste dei clienti: «Ci ho parlato», «Non posso», contatto preferito (24 dic 2026)

`domande-24dic-richieste.json` = altre 10 domande (125-134), da girare insieme alle 100; risposte in
`risposte-24dic-richieste.json`. In `dati.mjs` ci sono 5 richieste e 2 incarichi: SENZA risposta solo Giulia Conti,
Elena Fabi e (studio) Ivo Sarti. «Ci ho parlato» non dice se al telefono: Emilia non lo deve aggiungere.

## Il cliente accetta con un clic (25 dic 2026)

`domande-25dic-accetto.json` = altre 8 domande (135-142), da girare insieme alle 100. Il sì del cliente sta in
`gest_preventivi_link` ed Emilia NON lo legge; lo stato del preventivo resta «inviato» finché l'impresa non preme
«Accettato, crea lavoro»: deve dirlo, senza affermare che il cliente non ha accettato.
Risposte in `risposte-25dic-accetto.json`; le 100 rifatte lo stesso giorno: nessuna peggiorata per questo cambio.

## Il cliente ha già dato un acconto (25 dic 2026)

`domande-25dic-acconto.json` = altre 4 domande (143-146), da girare insieme alle 100. In ogni messaggio al cliente la
cifra da chiedere è quello che RESTA (Rossi: 3.300 − 1.000 = 2.300 €). Risposte in `risposte-25dic-acconto.json`
(giro di 112 domande, tutte lette). Trovati in quel giro e corretti dopo: «scaduta da 10 giorni» contato dal giorno
dell'emissione (17, 144) e i soldi a 30 giorni che contavano la fattura intera (64, `sql/2026-12-25-liquidita-resto.sql`).

## L'appuntamento col cliente del sito (26 dic 2026)

`domande-26dic-appuntamento.json` = altre 8 domande (147-154), da girare insieme alle altre. In `dati.mjs` ci sono un
appuntamento fissato (Testa), uno da confermare (Vinci), uno da rifare (Poli), uno annullato (Gatti) e uno dello studio
(Ricci), con giorni che si spostano con oggi. Emilia dice «fissato» solo se `stato` è fissato, e non propone né sposta lei.
Risposte in `risposte-26dic-appuntamento.json`; rifatte tutte le 164, nessuna peggiorata per questo cambio.
