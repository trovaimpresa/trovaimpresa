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
