# Emilia — 100 domande difficili (21 dic 2026)

Dopo il caso MAR 2000 (Emilia aveva promesso una telefonata, commit fa5140d)
Alex ha chiesto 100 domande vere a Emilia, fuori dal gestionale.
Banco: `tools/banco-emilia/` (LEGGIMI.md).

Giro 1: 80 giuste su 100. Zero telefonate promesse (la correzione fa5140d tiene).
Difetti trovati e sistemati:
- Sito: una virgoletta sbagliata nel testo rompeva il JSON → il visitatore non
  vedeva NIENTE («vorrei fare pubblicità»). `ai-orienta.js` ora ripesca aiuto e link.
- Sito: bonus, permessi CILA/SCIA, preventivi finivano su pagine sbagliate →
  link nuovi `bonus`, `bonus_ristrutturazione`, `permessi`, `leggere_preventivo`, `capitolato`.
- Sito: «motivo» sempre in italiano anche a chi scrive in spagnolo/inglese.
- Sito: diceva se i bonus 2026 ci sono e dava consigli legali (PEC) → no.
- Pannello: prometteva «ti ci porto io» per Lavoro Edilizia, Subappalti, Bandi
  ma il pulsante non usciva (posti inesistenti) → aggiunti in `js/pannelli-ai.js`
  (EM_POSTI) e nell'elenco in `ai-claude.js`.
- Pannello: offriva l'assistenza senza il segnalino [assistenza] → niente pulsante.
- Pannello: scriveva poesie, e infilava i dati dell'impresa («intanto hai 2
  recensioni…») in risposte su altro, una volta con un numero sbagliato.
- Pannello: nominava «il manuale»; «il sito toglie i numeri dal Forum» (falso:
  non fa pubblicare) → corretto nel manuale.
Giro finale: 98 su 100.
