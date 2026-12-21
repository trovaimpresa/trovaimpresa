# Emilia del gestionale — 100 domande difficili (21 dic 2026)

Banco: `tools/banco-emilia-gestionale/` (LEGGIMI.md). Codice vero, database finto.

Giro 1: 49 risposte senza difetti. 45 cominciavano col racconto («Cerco il
preventivo.», «Ho chiamato lo strumento sbagliato…»). Zero telefonate, zero
scritture nel database, zero pulsanti o id inventati.

Difetti trovati e sistemati in `chat-gestionale.mjs`:
- Il racconto prima degli attrezzi: la regola scritta non bastava. In `unGiro()` il
  testo all'inizio di ogni giro si tiene da parte e si butta se arriva un attrezzo.
- Imponibile INVENTATO (4.000 € su una fattura da 3.800 €): l'elenco fatture non
  lo portava. `conTotaliFatture()` ora legge anche `imponibile`.
- Prezzo del gestionale inventato (impianto elettrico di un bagno a 600 €): ora una
  voce fuori dai prezzi di riferimento resta senza prezzo; e i SUOI prezzi si cercano
  per ogni voce (il massetto suo da 20 € finiva a 22 «del gestionale»).
- «Metti nel preventivo di Neri…» apriva un preventivo NUOVO (doppione): ora spiega
  «Modifica» → «+ Aggiungi voce» coi dati pronti.
- «Fammi la fattura a Rossi» apriva una fattura su un lavoro già fatturato.
- «In tutto ti devono 7.936 €» (somma dei totali) invece di 6.936 € (quello che resta).
- «Quanto ho speso di gasolio / sulla carta» leggevano in anticipo i soldi del reparto
  (`letturaAnticipata`): ora no.
- Manuale: «✔ Segna fatta» delle scadenze, il Prezzario («+ Nuova voce», «Importa»),
  gli Acconti (SAL dell'impresa) e il SAL dello studio (niente fattura dell'acconto).
- «Quanti messaggi mi restano?»: ora Emilia ha i numeri (da `chat_stato`).
- «Chi è il proprietario?» / «datemi un numero»: niente presa in carico inutile,
  nessun nome.
Giro finale: 98 su 100 (restano 2 piccole: nomina una guida «Quanto costa…» che
esiste ma non sta nel manuale; un consiglio non chiesto sull'IBAN).

Collaudo dal vivo (account fondatore, reparto «giardiniere» vuoto): dopo «nessuno
ti deve soldi», alla domanda dopo aggiungeva «una correzione: prima non avevo
guardato i dati» (falso). Il banco non lo vedeva perché il reparto finto era pieno:
aggiunto il reparto vuoto «giardiniere» (M4) e riprodotto 3 volte su 4. Il promemoria
attaccato alla risposta non bastava: ora, se c'è storia, prima della domanda nuova
va una nota «(Nota del gestionale…) le risposte qui sopra erano fatte coi dati» +
«Va bene.». Dopo: 8 su 8 pulite; «sei sicura? ricontrolla» ricontrolla ancora.

## 21 dic 2026 (sera) — le domande VERE degli iscritti

Lette in sola lettura: →19← domande nella chat del gestionale, →4← nell'Emilia dei
pannelli (un geometra), più i messaggi all'assistenza e `emilia_non_so`.
Giuste allora: →14← su →23←. Le peggiori: telefonata promessa con numero e orari
chiesti (pannelli, già corretto alle 17:40 con fa5140d), risposte di prima ritirate
(«non avevo guardato i dati»), arabo rifiutato, «Chiedi una funzione»/«Assistenza
diretta» che non esistono più, «cerco lavoro» senza strade, sconto e ricevuta di
pagamento «che non esistono».

Corretto:
1. Manuale del gestionale: casella «Sconto» del preventivo (riquadro «IVA, sconto,
   acconto e totale», % o €) e «🧾 Ricevuta di pagamento» in Fatture (non fiscale).
   Allo studio la riga dello sconto si toglie (la parcella non ce l'ha).
2. Regola: mai dire «manuale» all'iscritto; una parola storta («scoutistica») si
   legge come la più vicina («sconto»).
3. LA STORIA COME RIASSUNTO. Con le note di prima, «Come funziona» dopo una risposta
   coi dati ritirava ancora la risposta 2 volte su 10 («non avevo chiamato nessuno
   strumento»). Adesso la chiacchierata di prima arriva dentro il messaggio nuovo,
   come riassunto scritto dal gestionale, non più come risposte «sue»: 0 su 10.
   Il banco da 100 resta come prima (follow-up 99-100 giusti).
Banco domande vere: →26← su →26← accettabili dopo le correzioni.
