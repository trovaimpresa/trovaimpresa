# POS guidato nel gestionale (13 dic 2026)

Terzo dei servizi gratis per le imprese (dopo «Le tue scadenze» e «Compra e vendi»).

- **Dove**: nella scheda del Lavoro, pulsante «⛑️ Fai il POS» (fuori da «Altro ▾»
  grazie a `inVista:true` in `azioniSopra`). Solo imprese e artigiani, solo
  lavori non finiti. Allo studio tecnico no: il POS lo fa l'impresa esecutrice.
- **Codice**: `js/gest-pos.js` (`posApri(lavoroId)`, `posPdf(stato)`), azione
  `pos-apri` in `gest-finestre-eventi.js`, voce in `schedaAzioniLavoro`
  (`gest-riepilogo-schede.js`).
- **6 passi**: impresa e figure della sicurezza · cantiere · persone (dalla
  Squadra, con formazione e visita medica, scaduta in rosso) · lavorazioni
  (16 voci con rischi e misure) · opere provvisionali, attrezzi, mezzi,
  sostanze, rumore · DPI, formazione, emergenze → «Scarica il POS» (jsPDF).
- **Modello**: semplificato, Allegato I del D.I. 9 settembre 2014.
- **Bozza**: in `localStorage` (`ti_pos_<utente>_<lavoro>`), sul dispositivo.
  Niente tabelle nuove. Cambiando telefono la bozza non c'è.
- **Responsabilità**: la frase «è un aiuto, firma e responsabilità restano
  dell'impresa» sta al passo 1, in testa al PDF e in fondo a ogni pagina.
- Prova: `tools/banco-gestionale.js app` ZERO difetti; giro completo dei 6
  passi + download del PDF a 1920 e 375 px con il finto Supabase.
