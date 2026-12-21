# Emilia dell'app operai — 100 domande (21 dic 2026, sera)

Banco: `tools/banco-emilia-operaio/` (LEGGIMI.md). Prima →81←/100, dopo →95←/100.

Cosa sbagliava e cosa è stato cambiato in `emilia-operaio.mjs` (solo istruzioni):
1. Rispondeva in italiano a chi scriveva in rumeno, arabo, albanese, spagnolo
   (soprattutto se il nome era straniero) → regola «rispondi nella lingua in cui
   ti scrivono, solo i pulsanti in italiano, non dire in che lingua rispondi».
2. Diceva che «Timbratura», «Mezzi», «Fatture» nell'app non esistono quando il
   capo non le aveva attivate → elenco delle cose che il capo accende/spegne:
   «non te l'ha attivata, chiedila a lui».
3. Al «sì» per l'assistenza diceva «Fatto, l'ho passato» (falso: parte col
   pulsante) e segnava il guasto una seconda volta → «tocca qui sotto «Sì,
   mandalo all'assistenza»», [assistenza] senza [difetto].
4. Faceva il conto della paga «a occhio» (160 × 12) → vietato.
5. Diceva che Emilia è gratis anche per l'impresa → «per chi lavora è gratis,
   quanto costa all'impresa non lo sai».
6. Scriveva indirizzi e nomi di file (`registrazione-candidato.html`) → vietati.
7. Studio tecnico: «un pratica», «il pratica» → articoli giusti.
8. Chiamava il capo «Fontana» (dal nome dell'impresa) → sempre «il capo».
9. «Il capo vede quello che ti scrivo?» → no; lo può leggere TrovaImpresa
   (assistenza, guasti, domande senza risposta).
Restano piccole cose (consigli generici tipo «esci e rientra», «tre puntini» di
Chrome): non sbagliate, non toccate per non allungare il prompt.

## 21 dic 2026 sera — «Elimina il mio account» e controllo del lunedì

- Emilia dell'app operai diceva che l'account non si può cancellare da soli: in
  fondo all'app c'è «Elimina il mio account» (elimina-profilo.html?da=operaio,
  si scrive ELIMINA). Aggiunto nelle istruzioni. Domande 43, 44, 45, 46 rifatte
  (giuste), poi tutte e 100: nessun errore nuovo (`risposte-dopo.json`).
- Controllo automatico del lunedì: `tools/controllo-emilia/LEGGIMI.md`.
  Primo giro dal clone: 20 su 20; sabotaggio 3 su 3 accusato.
