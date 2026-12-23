# App dell'operaio: giornate, timbratura, spese (22-23 dic 2026)

- Timbratura e «Avvisami» stanno DENTRO «Segna la giornata» (chiesto da Alex: erano troppo vicini). Le timbrature vanno nel PDF per il capo.
- «Spese e bolle» da sola: `extra.solo_spese:true` in `gest_giornate_proposte`. Non è una giornata: niente ore, non colora il calendario, non ferma l'avviso della sera. Il capo approva e nasce la spesa.
- «Mezza giornata»: `extra.ore:4`. Il capo approva e segna 4 ore.
- Se le ore di quel giorno ci sono già, approvare non raddoppia: aggiunge racconto, foto e spese (`giorAggiungiCosa`).
- `fatte_ore` / `fatte_spese` in `extra`: cosa è già entrato quando un'approvazione si rompe a metà.
