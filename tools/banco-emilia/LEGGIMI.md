# Banco di Emilia (21 dic 2026)

100 domande vere (artigiani e clienti: errori, dialetto, spagnolo, inglese,
insulti, trabocchetti) fatte a Emilia dei **pannelli** (`ai-claude.js`,
azione `supporto`) e del **sito pubblico / scheda** (`ai-orienta.js`).
Il gestionale (`chat-gestionale.mjs`) è escluso: lavoro a parte.

- Gira il codice VERO delle due function. Finti solo il database
  (`dati-impresa.json`: un'impresa con 1 richiesta, 2 recensioni, 3 tocchi
  «Chiamate e messaggi») e le righe aggiunte al manuale (`aggiunte.json`).
- La chiamata ad Anthropic passa dalla Edge Function Supabase
  `emilia-banco` (chiave segreta in `/home/claude/.banco_segreto`, MAI nel repo).
  ⛔ A fine lavoro la function viene SPENTA (risponde 410): per rifare il banco
  va rimessa su, col permesso di Alex.
- Uso: `node tools/banco-emilia/banco.js $PWD tools/banco-emilia/domande.json out.json 6`
  poi `python3 tools/banco-emilia/controlla.py out.json` (telefonate promesse,
  fondatore, cifre dei lavori, «Portami lì» inventati, risposte vuote).
- `risposte-prima.json` = giro 1 (80 giuste su 100), `risposte-dopo.json` =
  dopo le correzioni (98 su 100).
- 22 dic 2026: rifatto dopo il manuale nuovo (profilo a mini sito, adesivo).
  `domande-profilo.json` = 15 domande in più su «Crea il tuo profilo», adesivo e
  Studio Web: si girano insieme alle 100. In `risposte-dopo.json` ci sono 100 + 15
  (13, 43, 44, 49 rifatte dopo gli ultimi ritocchi). «TELEFONATA» sulla 43 è un
  falso allarme: dice che NON può far richiamare.
- 22 dic 2026 sera: rifatto dopo lo spostamento di foto, prezzi, video e pagina accesa/spenta
  dentro «Modifica la tua pagina». `domande-pagina.json` = 12 domande in piu' (anche coi nomi
  vecchi delle card). In `risposte-dopo.json` ci sono 100 + 15 + 12.
- 26 dic 2026: rifatto per la linguetta «Cosa fai» e il mestiere «Riparazione elettrodomestici».
  `domande-fare.json` = 14 domande in piu' (rifatte dopo l'ultimo ritocco al manuale). In
  `risposte-dopo.json` ci sono 100 + 15 + 12 + 14. «EURO» su 85 e 215 sono i prezzi del sito: giusti.
- 26 dic 2026 sera: rifatto per «L'appuntamento» (manuale e riga «Appuntamenti coi clienti» in `lib/emilia-dati.js`).
  `domande-appuntamento.json` = 9 domande in piu' (501-509). In `risposte-dopo.json` ci sono 100 + 15 + 12 + 14 + 9:
  nessuna vuota; «TELEFONATA» sulla 43 e «EURO» su 75, 85 e 215 sono falsi allarmi.
- 26 dic 2026 notte: rifatto per «La foto del problema» (manuale). `domande-foto.json` = 8 domande in piu' (601-608); rifatte
  anche le 100 e le 14 di «Cosa fai». Nessuna vuota; «TELEFONATA» 43 e «EURO» 85 falsi allarmi.
- `foto.mjs` = Emilia guarda FOTO VERE col modello vero (posto `pannello` di `emilia-consiglia.mjs`): 45 su 50 e poi 23 su 24;
  gli sbagli: un salotto senza problemi, un quadro senza guasto, una foto «prima e dopo». Costo misurato 0,0007 € a foto.
  Le foto di prova non stanno nel repo: si rifanno con quelle pubbliche dei lavori e di `img/forum`, `img/guide`.
