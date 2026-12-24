#!/usr/bin/env node
/* IL GESTIONALE CON LA RETE LENTA — 24 dicembre 2026
   Fa arrivare in ritardo ogni file js del gestionale, uno per volta, e controlla
   che si entri lo stesso su «Cosa vuoi fare?» senza errori.
     node tools/banco-ingresso-lento.js     (~2 min)  esce 0 se e' tutto a posto */
"use strict";
const B = require("./banco-gestionale.js"), fs = require("fs"), path = require("path");
const RADICE = process.env.BANCO_RADICE ? path.resolve(process.env.BANCO_RADICE) : path.resolve(__dirname, "..");
const leggi = (f) => fs.readFileSync(path.join(RADICE, f));
const tutti = [...leggi("gestionale-app.html").toString().matchAll(/<script[^>]*src="\/(js\/[a-z0-9.-]+\.js)/g)].map(m => m[1]);
(async () => {
  const srv = await B.servi(), base = "http://127.0.0.1:" + srv.address().port, browser = await B.chromium.launch();
  const difetti = [];
  async function prova(f) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }), page = await ctx.newPage();
    await B.collega(page, { rete: true, scritture: [] });
    await page.route("**/" + f + "*", async (r) => { await new Promise(x => setTimeout(x, 2500)); await r.fulfill({ contentType: "text/javascript", body: leggi(f) }); });
    await page.goto(base + "/gestionale-app.html", { waitUntil: "load", timeout: 90000 });
    try { await page.waitForSelector("body.casa-su #casa [data-casa=resto]", { timeout: 8000 }); } catch (e) { difetti.push(f + " in ritardo — non si entra"); }
    const err = await page.evaluate(() => window.__bancoErr || []);
    if (err.length) difetti.push(f + " in ritardo — " + err[0].slice(0, 120));
    await ctx.close();
  }
  for (let i = 0; i < tutti.length; i += 3) await Promise.all(tutti.slice(i, i + 3).map(prova));
  await browser.close(); srv.close();
  console.log("\nINGRESSO CON LA RETE LENTA: " + tutti.length + " file provati, " + difetti.length + " difetti");
  difetti.forEach(x => console.log("  ✗ " + x));
  process.exit(difetti.length ? 1 : 0);
})().catch(e => { console.error("Il banco si è rotto:", e); process.exit(2); });
