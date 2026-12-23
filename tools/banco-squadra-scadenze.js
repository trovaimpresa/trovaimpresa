#!/usr/bin/env node
/* 23 dic 2026 — LE SCADENZE DELLA SQUADRA SI VEDONO DA OGNI REPARTO.
     node tools/banco-squadra-scadenze.js
     BANCO_RADICE=/sito/di/prima node tools/banco-squadra-scadenze.js   (deve dire ROSSO)
   David e' nato in un ALTRO reparto e ha la visita medica scaduta: dal reparto aperto
   deve uscire nel Riepilogo e nelle Scadenze. E un prezzo «detto» dall'iscritto a Emilia
   nel preventivo dice «prezzo detto da te», non «del gestionale». */
"use strict";
const B = require("./banco-gestionale.js");
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*", "access-control-expose-headers": "content-range" };
(async () => {
  const srv = await B.servi(), base = "http://127.0.0.1:" + srv.address().port, browser = await B.chromium.launch();
  let ko = 0, ok = 0; const prova = (c, t, v) => { c ? ok++ : ko++; console.log((c ? "  ✔ " : "  ✘ ") + t + (c ? "" : " — visto: " + JSON.stringify(v))); };
  for (const W of [1440, 375]) {
    console.log("\nApp a " + W + " px");
    const ctx = await browser.newContext({ viewport: { width: W, height: 900 } }), page = await ctx.newPage(), err = [];
    page.on("pageerror", e => err.push(e.message));
    await B.collega(page, { rete: true, scritture: [] });
    await page.route("**/rest/v1/gest_operatori*", async route => {
      const r = route.request(); if (r.method() !== "GET") return route.fallback();
      const q = new URL(r.url()).searchParams, filtrato = q.get("mestiere_id");
      const tutti = [{ id: "00000000-0000-4000-8000-0000000000d1", nome: "David AltroReparto", mestiere_id: "altro", visita_medica_scadenza: "2025-06-01", eliminato_il: null, mansione: "Operaio" }];
      return route.fulfill({ status: 200, headers: cors, contentType: "application/json", body: JSON.stringify(filtrato ? [] : tutti) });
    });
    const P = B.PAGINE.app;
    await page.goto(base + P.url, { waitUntil: "domcontentloaded" }); await P.entra(page); await B.aspetta(page, 3500);
    const pers = await page.evaluate(() => scadenzePersone(curMestiere()));
    prova(pers.length === 1 && pers[0]._nome === "David AltroReparto", "scadenzePersone vede chi e' nato in un altro reparto", pers);
    await P.apri(page, "riepilogo"); await B.aspetta(page, 3500);
    let t = await page.evaluate(() => document.getElementById("riepilogo").innerText); prova(/visita medica/i.test(t), "Riepilogo: c'e' la visita medica", t.slice(0, 400));
    await P.apri(page, "scadenzario"); await B.aspetta(page, 2500);
    t = await page.evaluate(() => document.getElementById("scadenzario").innerText); prova(/visita medica/i.test(t) && /David/.test(t), "Scadenze: c'e' la riga di David", t.slice(0, 400));
    const pv = await page.evaluate(async () => { await window.gestRiempiPreventivoDaChat({ titolo: "Prova", voci: [{ descrizione: "Massetto", quantita: 12.5, unita: "m²", prezzo_unitario: 27.35, fonte: "detto" }, { descrizione: "Battiscopa", quantita: 1, prezzo_unitario: 9, fonte: "gestionale" }] }); await new Promise(r => setTimeout(r, 900)); return [...document.querySelectorAll("#prev-righe .pr-fonte")].map(e => e.textContent.trim()); });
    prova(/detto da te/.test(pv[0]) && /gestionale/.test(pv[1]), "preventivo da Emilia: «prezzo detto da te» e «prezzo del gestionale»", pv);
    prova(!err.length, "nessun errore di JavaScript", err);
    await ctx.close();
  }
  await browser.close(); srv.close();
  console.log(ko ? "\n✘ " + ko + " ROSSI (" + ok + " verdi)" : "\n✔ BANCO OK: " + ok + " verdi"); process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
