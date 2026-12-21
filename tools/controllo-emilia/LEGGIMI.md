# Controllo di Emilia del lunedì (21 dic 2026)

Ogni lunedì alle 5:47 UTC (6:47 a Roma d'inverno) Emilia risponde da sola a
→30← domande fisse: `domande.mjs` (→10← gestionale + →10← app operai, le più
difficili: lingue, paga, «cancella», «chiamami», guasto con «sì») e
`domande-segretaria.mjs` (→10← Emilia segretaria: tasse, INPS, contanti, lettera, …).
Alex riceve un'email (info@trovaimpresa.com) SOLO se qualcosa peggiora.

- `netlify/functions/controllo-emilia.mjs` = la sveglia (programmata, 30 s): fa
  solo partire il lavoro lungo.
- `netlify/functions/controllo-emilia-background.mjs` = il lavoro lungo (15 min):
  fa il giro, salva in `emilia_controllo` (sql/2026-12-21-emilia-controllo.sql),
  confronta col giro prima, manda l'email.
- `netlify/functions/lib/controllo-emilia.mjs` = il motore: codice VERO di
  `chat-gestionale.mjs` ed `emilia-operaio.mjs`, database FINTO dei banchi
  (`globalThis.__EMILIA_FINTO_SB`, che c'è solo qui), orologio fermo al
  21 dic 2026 (il giorno dei dati finti), chiave AI di Netlify.
  Regole fisse + `deve`/`mai`/`segnala` della domanda + giudice Haiku su `giusto`.
  Una domanda che va male si rifà UNA volta: è sbagliata solo se va male due volte.
- «Peggiora» = una domanda che il giro prima era giusta (o nuova) adesso è
  sbagliata, oppure una cosa GRAVE in tutti e due i tentativi (telefonate,
  fondatore/mestiere, scritture nel database). Se va tutto bene: silenzio.
- Non usa «emilia-banco» e non tocca il database vero (solo `emilia_controllo`).
  Costa circa →1← € a giro.
- Farlo partire a mano (per provarlo): POST a
  `https://trovaimpresa.com/.netlify/functions/controllo-emilia-background`
  con l'intestazione `x-controllo: <chiave>` (chiave in `/home/claude/.controllo_prova`,
  MAI nel repo; nella function solo l'impronta sha-256). `?avvisa=sempre` manda
  l'email anche se va tutto bene (oggetto «[PROVA]»). Se la chiave è persa: farne
  una nuova e cambiare `IMPRONTA_PROVA`.
- Dal clone: `node tools/controllo-emilia/prova.mjs out.json [o45,g62]`
  (passa da «emilia-banco»: va accesa col permesso di Alex e rispenta).
  `SABOTA=1` mette 3 risposte sbagliate: devono uscire tutte e 3 «NO»
  (provato il 21 dic: 3 su 3, regole e giudice).
- Le risposte si leggono su Supabase:
  `select giro, domanda_id, ok, problemi, risposta from emilia_controllo order by giro desc, id;`
- Se si cambiano le domande, il primo giro dopo può avvisare per una domanda nuova:
  è normale.
- **Emilia segretaria** gira su Supabase (`ai-cantiere`, Deno). Il controllo usa le sue
  STESSE istruzioni (`supabase/functions/ai-cantiere/istruzioni.mjs`) con la chiave AI di
  Netlify: niente crediti, niente «emilia-banco». In più legge l'impronta della versione
  online (GET ad ai-cantiere) e avvisa se è diversa da quella del repo.
- `domande-segretaria.mjs` si rifà con `TZ=Europe/Rome node tools/controllo-emilia/genera-segretaria.mjs`
  (domande del banco + numeri dell'iscritto finto): dopo un cambio a `fiContesto` o alle REGOLE.
