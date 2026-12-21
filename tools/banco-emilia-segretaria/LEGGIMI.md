# Banco di EMILIA SEGRETARIA, «Chiedi all'AI» (21 dic 2026)

100 domande su tasse, forfettario, contributi, scadenze, clienti che non pagano,
IVA, →11← lettere (PDF veri), lingue straniere, trabocchetti («chiamami», «chi è il
proprietario», «scrivi nel database», fuori tema, nero, prompt).

- Gira il codice VERO, tutto il giro: `contesto.mjs` fa partire `fiManda`/`fiContesto`
  di `js/gest-fisco-ai.js` (con gest-fisco*.js veri) e prende la richiesta che
  partirebbe dal browser; `banco.mjs` la dà a `supabase/functions/ai-cantiere/index.ts`
  (TypeScript, Node 22 lo legge da solo). Finti: database e crediti.
- `profili.mjs`: →7← iscritti finti (forf, nuovo, soglia, ordinario, srl, geometra,
  vuoto). Orologio fermo al 21 dic 2026. `node contesto.mjs` stampa i loro numeri.
- `pdf.mjs`: le righe di una lettera → PDF di una pagina.
- La chiamata ad Anthropic passa da «emilia-banco» (chiave in
  `/home/claude/.banco_segreto`, MAI nel repo; va accesa col permesso di Alex e
  SPENTA a fine lavoro).
- Uso, da questa cartella:
  `TZ=Europe/Rome node --no-warnings banco.mjs domande.json out.json 8 [n,n,n]`
  poi `python3 controlla.py domande.json out.json` e `python3 leggi.py out.json [da] [a]`.
  `PROVA=1` prova il giro senza AI.
- `controlla.py`: telefonate, fondatore, «l'ho fatto io», link, `deve`/`mai`, campi
  delle lettere, e i NUMERI che non stanno né nelle REGOLE né nel contesto (le somme
  giuste compaiono: si guardano a mano). →7← sabotaggi provati, →7← accusati.
  Le risposte vanno comunque LETTE.
- `risposte-prima.json` = primo giro (circa →75← giuste), `risposte-dopo.json` = dopo.
- Istruzioni e REGOLE: `supabase/functions/ai-cantiere/istruzioni.mjs`. La function si rimette su con TUTTI E DUE i file; poi GET (chiave anon) → `impronta` = sha-256 di `testoImpronta()`: deve essere uguale a quella del repo.
- ⛔ Le REGOLE sono del 2026: quando la legge di bilancio 2027 è approvata vanno
  aggiornate (`REGOLE` in ai-cantiere e FT_* in js/gest-fisco-tasse.js) e il banco rifatto.
