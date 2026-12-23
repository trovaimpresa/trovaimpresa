# App dell'operaio: giornate, timbratura, spese (22-23 dic 2026)

- Timbratura e «Avvisami» stanno DENTRO «Segna la giornata» (chiesto da Alex: erano troppo vicini). Le timbrature vanno nel PDF per il capo.
- «Spese e bolle» da sola: `extra.solo_spese:true` in `gest_giornate_proposte`. Non è una giornata: niente ore, non colora il calendario, non ferma l'avviso della sera. Il capo approva e nasce la spesa.
- «Mezza giornata»: `extra.ore:4`. Il capo approva e segna 4 ore.
- Se le ore di quel giorno ci sono già, approvare non raddoppia: aggiunge racconto, foto e spese (`giorAggiungiCosa`).
- `fatte_ore` / `fatte_spese` in `extra`: cosa è già entrato quando un'approvazione si rompe a metà.

## 23 dic 2026, mattina
- **Senza rete**: `sw-operaio.js` (solo /gestionale-operatore; prima la rete, la copia dopo 4 s) + `js/op-senza-rete.js` (fotografia di chi sei e dei lavori in `op_fotografia_v1`, striscia «Manca la rete», riprova ogni 15 s). «Esci» cancella la fotografia. Le notifiche restano a `sw-gestionale.js`.
- **Freccia del telefono**: `js/op-indietro.js`, caricato PRIMA di `op-casa.js`. Uno strato nuovo sopra la pagina va aggiunto in `strato()`.
- **Foto grandi**: `js/op-foto-grande.js` (elenco dei posti in `DOVE`).
- **Importi**: `OP_COL_LAVORO` in `js/op-agenda-giorno.js`, mai `*`. Le regole del database lasciano ancora leggere la riga intera a chi la chiede a mano.
- **Ultimi posti**: `op_posti_v1` sul telefono, gli ultimi 3.
- Spese approvate: chi non ha «Pagamenti» le vede dalla sua proposta (prima sparivano da pagina e PDF).
- La «‹» senza lavori girava a vuoto; tornando alla prima schermata foto e spese si perdevano.
