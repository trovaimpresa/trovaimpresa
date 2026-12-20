# Prezzari regionali caricati in `prezzario_regionale`

Solo opere compiute (niente materiali, noli, manodopera). Prezzo = con spese generali e utile.
Metodo: `docs/prezzari/<regione>-<anno>-N.json` → `net.http_get` da raw.githubusercontent → insert on conflict.
Prova: `select * from capitolato_candidati('<Regione>', '[{"n":1,"parole":["tinteggiatura","lavabile"]}]'::jsonb, 4);`

| Regione | Anno | Voci | Fonte ufficiale | Note |
|---|---|---|---|---|
| Lazio | 2023 | 12.762 | Regione Lazio | |
| Piemonte | 2026 | 17.341 | prezzario.regione.piemonte.it/2026 | |
| Lombardia | 2026 | 19.452 | regione.lombardia.it → Prezzario_2026_LOM261_XLS.zip (Parte 1 e Parte 2, codici OC/LP/PO) | Parole sue: «pitturazione», «intonacatura» (non «tinteggiatura») |
| Emilia-Romagna | 2026 | 13.876 | territorio.regione.emilia-romagna.it → prezzario_rer_2026_definitivo_17_12_25.xlsx (capitoli A–F) | Descrizione = testo comune + voce + articolo |
| Toscana | 2027 | 6.117 | dati.toscana.it → 2027-firenze-xls.zip (Articoli) | Prezzi della provincia di Firenze; il 2026 c'è uguale |
| Marche | 2026 | 18.143 | regione.marche.it → PREZZARIO/2026/File 4.xlsx (cap. 28 noli e manodopera tolto) | |
| Puglia | 2026 | 19.083 | dati.puglia.it → prezzario_regione_puglia_2026.xlsx (foglio lavorazioni) | |

## Non ancora caricate (20 dic 2026)

- **Veneto 2026**: sharing.regione.veneto.it dà errore 500 (.ods e .xml). Riprovare.
- **Friuli-Venezia Giulia 2026**: regione.fvg.it chiude la connessione dal clone in nuvola. Riprovare / farlo scaricare ad Alex.
- **Liguria 2026**: il prezzario sta su appaltiliguria.regione.liguria.it, che vuole una sessione del browser (dal clone: «sessione scaduta» / 403).
- Da cercare: Campania 2026, Sicilia (2024 prorogato al 2026), Sardegna 2026, Valle d'Aosta 2026, Umbria 2025, Abruzzo, Molise, Basilicata, Calabria, Trento, Bolzano.
