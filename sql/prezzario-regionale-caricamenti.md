# Prezzari regionali caricati in `prezzario_regionale`

Solo opere compiute (niente materiali, noli, manodopera). Prezzo = con spese generali e utile.
Metodo: `docs/prezzari/<regione>-<anno>-N.json` → `net.http_get` da raw.githubusercontent → insert on conflict.
Prova: `select * from capitolato_candidati('<Regione>', '[{"n":1,"parole":["tinteggiatura","lavabile"],"unita":"m²"}]'::jsonb, 4);`

**Accese nel sito** (20 dic 2026): tutte le regioni qui sotto stanno in `REGIONI` di
`netlify/functions/capitolato.mjs`. Un ente pubblico in una di queste regioni ha il confronto col prezzario;
fuori da queste niente confronto (mai il prezzario di un'altra regione).

**Dopo ogni regione nuova**: aggiungerla a `REGIONI`, aggiungerla al banco `sql/banco-capitolato-ricerca.sql`
(lista `reg`) e lanciarlo su Supabase: deve dire `BANCO OK`. Se la Regione chiama le lavorazioni con parole
sue (come la Lombardia), metterle in `PAROLE_REGIONE`.

**La ricerca** (20 dic 2026 sera): parole a più termini spezzate e cercate a inizio parola, l'unità della
riga pesa (m² prima di m), una sola voce per inizio di descrizione uguale, demolizioni e percorsi tattili
in fondo se non si chiedono. La Lombardia scrive la lavorazione in coda («— Lavoro: Demolizione»): vale anche lì.
Il testo per la ricerca è già pronto nelle colonne `d_norma` e `inizio` (si calcolano da sole quando si carica
una voce): così una ricerca di 6 righe in Lombardia ci mette mezzo secondo invece di 13 (Supabase taglia a 8 s).

| Regione | Anno | Voci | Fonte ufficiale | Note |
|---|---|---|---|---|
| Lazio | 2023 | 12.762 | Regione Lazio | |
| Piemonte | 2026 | 17.341 | prezzario.regione.piemonte.it/2026 | |
| Lombardia | 2026 | 19.452 | regione.lombardia.it → Prezzario_2026_LOM261_XLS.zip (Parte 1 e Parte 2, codici OC/LP/PO) | Parole sue: «pitturazione», «intonacatura» (non «tinteggiatura») |
| Emilia-Romagna | 2026 | 13.876 | territorio.regione.emilia-romagna.it → prezzario_rer_2026_definitivo_17_12_25.xlsx (capitoli A–F) | Descrizione = testo comune + voce + articolo |
| Toscana | 2027 | 6.117 | dati.toscana.it → 2027-firenze-xls.zip (Articoli) | Prezzi della provincia di Firenze; il 2026 c'è uguale |
| Marche | 2026 | 18.143 | regione.marche.it → PREZZARIO/2026/File 4.xlsx (cap. 28 noli e manodopera tolto) | |
| Puglia | 2026 | 19.083 | dati.puglia.it → prezzario_regione_puglia_2026.xlsx (foglio lavorazioni) | |
| Campania | 2026 | 16.197 | prezzario.regione.campania.it (API `apillppv2-price-list`, anno 2026) | Tolti AT, MT, RU (attrezzature, materiali, manodopera) |
| Sicilia | 2024 | 6.536 | ance.it → prezzario_2024_definitivo.pdf (letto dal PDF) | Il 2024 vale fino al 31 dic 2026 (proroga D.A. 3/Gab 2026). Senza l'errata corrige di luglio 2024 |
| Sardegna | 2026 | 6.088 | prezzario.regione.sardegna.it (API, anno 2026) | Solo PF «Prodotti finiti» = opere compiute |
| Basilicata | 2026 | 18.418 | regione.basilicata.it → INFRA_Prezzario_Regionale_Basilicata_2026-nuovo.xml (agosto) | Tolto A Noleggi; lettere accentate riparate (cp850) |
| Calabria | 2025 | 6.468 | prezzario.calabriallpp.it (API gestione-prezzario.calabriallpp.it, anno 2025) | Il 2025 è prorogato; tolti AT, PR*, RU |
| Valle d'Aosta | 2026 | 5.010 | regione.vda.it → allegati xlsx 02, 04, 06 (pk 126854/6/8) | Solo codici S (opere compiute) |
| Trento | 2026 | 12.225 | elencoprezzi2026.provincia.tn.it → EPPAT_2026_Excel.xlsx | Solo «Lavori compiuti», «Sicurezza», «Costo posa/lavori comp.». In tabella regione = 'Trento' |
| Bolzano | 2026 | 8.650 | prezzario.provincia.bz.it (API, anno 2026) | Tolti 01 (manodopera/noli/materiali), AA, ZA e i gruppi «Prezzi elementari»; in fondo «— Gruppo: …» (lì c'è il materiale, es. «grés»). In tabella regione = 'Bolzano' |
| Friuli-Venezia Giulia | 2026 | 8.203 | regione.fvg.it → 20260630_Prezzario_FVG_2026.1_descrizioni_brevi.xlsx (scaricato dal PC di Alex) | Solo descrizioni brevi: davanti le voci madri dal livello 4 (il livello 3 è una categoria lunga che nascondeva la voce). Parola sua: «idropittura». Tolti B1, C, D, Y8 |
| Umbria | 2025 | 15.225 | regione.umbria.it → «Elenco regionale dei prezzi 2025 - Capitoli … - Refusi stampa.xlsx» (PC di Alex) | L'ultimo in vigore |
| Abruzzo | 2026 | 16.849 | regione.abruzzo.it → prezzario-abruzzo-2026-editabile.zip (3 file SIX) | Sito col certificato incompleto: aggiunto l'intermedio Sectigo DV R36, controllo del certificato acceso. Tolti AT, PREST, RU, PR |
| Liguria | 2026 | 3.912 | appaltiliguria.regione.liguria.it/upload/prezzarioDTS/docs/2026/Prezzario_2026.xls | Il link diretto funziona senza sessione. Tolti AT, CM, PR, RU, 97, 99 |
| Veneto | 2026 | 10.055 | prezzario.regione.veneto.it → esporta ODS «Tutto il prezzario» (attrezzo `ven.py`) | Descrizione = testo esteso + articolo. Tolti AT, PR-A, PR-B, RU e le sezioni CAM (doppie). Parola sua: «dipintura» (la sua «tinteggiatura» si misura in pianta) |
| Molise | 2026 | 12.306 | DGR Molise (cloud.urbi.it) → Allegato B «Elenco prezzi delle lavorazioni».pdf.p7m | PDF letto come tabella (pdfplumber); tutte opere |

**Trento e Bolzano**: la provincia di Trento usa il prezzario di Trento, quella di Bolzano il suo
(`regioneDi()` in `capitolato.mjs`): un prezzario «Trentino-Alto Adige» non esiste.

**Gli attrezzi** per rifare i file stanno in `docs/prezzari/attrezzi/` (portale `apillppv2`, PDF Sicilia, XML Basilicata,
Excel Valle d'Aosta e Trento).

## Non ancora caricate (20 dic 2026 sera)


