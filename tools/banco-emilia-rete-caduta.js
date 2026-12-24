#!/usr/bin/env node
/* 24 dic 2026 — LA RETE CADE MENTRE EMILIA RISPONDE: la risposta si recupera dal database.
     node tools/banco-emilia-rete-caduta.js          (FOTO=/cartella per le foto)
     BANCO_RADICE=/sito/di/prima node tools/banco-emilia-rete-caduta.js   (deve dire ROSSO)
   Dal vivo: il server aveva risposto e salvato, a schermo «Adesso non riesco a risponderti»
   e partiva una richiesta finta all'assistenza. */
"use strict";
const B = require("./banco-gestionale.js");
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*", "access-control-expose-headers": "content-range" };
const D = "Quanto viene il bagno?", INTERA = "Ti ho aperto il preventivo. In tutto viene **596,88 €**.";
/* come: cosa fa la rete · db: dopo quante letture la risposta e' nel database (-1 = mai, "errore" = non riuscita) */
const CASI = [
  { n: "si chiude senza una parola", come: "chiusa", db: 1, vuole: /596,88/, non: /non riesco/, assistenza: 0, nota: true },
  { n: "cade a meta' frase", come: "meta", db: 0, vuole: /596,88/, non: /interrotta/, assistenza: 0, nota: true },
  { n: "la richiesta non torna mai", come: "persa", db: 1, vuole: /596,88/, non: /Riprova/, assistenza: 0, nota: true },
  { n: "va tutto bene", come: "bene", db: -1, vuole: /Tutto bene/, non: /recuper/, assistenza: 0 },
  { n: "il server non ce l'ha fatta", come: "chiusa", db: "errore", vuole: /Adesso non riesco/, non: /recupero/, assistenza: 1 },
  { n: "risposta di un'altra domanda", come: "persa", db: "altra", vuole: /non ha risposto. Riprova/, non: /596,88/, assistenza: 0 },
  { n: "premo Ferma durante il recupero", come: "chiusa", db: -1, ferma: true, vuole: /lasciato perdere/, non: /Adesso non riesco/, assistenza: 0 }
];
(async () => {
  const srv = await B.servi(), base = "http://127.0.0.1:" + srv.address().port, browser = await B.chromium.launch();
  let ko = 0, ok = 0; const prova = (c, t, v) => { c ? ok++ : ko++; console.log((c ? "  ✔ " : "  ✘ ") + t + (c ? "" : " — visto: " + JSON.stringify(v))); };
  for (const W of [1440, 390]) for (const C of CASI) {
    console.log("\n" + W + " px · " + C.n);
    const ctx = await browser.newContext({ viewport: { width: W, height: 900 } }), page = await ctx.newPage(), err = [];
    let letture = 0, assistenza = 0;
    page.on("pageerror", e => err.push(e.message));
    await B.collega(page, { rete: true, scritture: [] });
    await page.route("**/rest/v1/supporto_messaggi*", r => { if (r.request().method() === "POST") { assistenza++; return r.fulfill({ status: 201, headers: cors, contentType: "application/json", body: '[{"id":1}]' }); } return r.fallback(); });
    await page.route("**/rest/v1/gest_chat_messaggi*", r => {
      if (r.request().method() !== "GET" || !/created_at=gte/.test(r.request().url())) return r.fallback();
      letture++; let righe = [];
      const ora = new Date().toISOString();
      if (C.db === "errore") righe = [{ ruolo: "ai", testo: "(Non riuscita, non contata: «x»)", errore: "guasto", created_at: ora }];
      else if (C.db === "altra") righe = [{ ruolo: "ai", testo: INTERA, errore: null, created_at: ora }, { ruolo: "utente", testo: "Un'altra cosa", errore: null, created_at: ora }];
      else if (C.db >= 0 && letture > C.db) righe = [{ ruolo: "ai", testo: INTERA, errore: null, created_at: ora }, { ruolo: "utente", testo: D, errore: null, created_at: ora }];
      return r.fulfill({ status: 200, headers: cors, contentType: "application/json", body: JSON.stringify(righe) });
    });
    const P = B.PAGINE.app;
    await page.goto(base + P.url, { waitUntil: "domcontentloaded" }); await P.entra(page); await B.aspetta(page, 3000);
    await page.evaluate(come => {
      const vero = window.fetch;
      window.fetch = function (u, o) {
        if (String(u && u.url || u).indexOf("chat-gestionale") < 0) return vero.apply(this, arguments);
        if (come === "persa") return Promise.reject(new TypeError("Failed to fetch"));
        const e = new TextEncoder(), riga = x => e.encode(JSON.stringify(x) + "\n");
        let passo = 0;
        const s = new ReadableStream({ pull(c) {
          passo++;
          if (come === "chiusa") return c.close();
          if (come === "meta") { if (passo === 1) return c.enqueue(riga({ pezzo: "Ti ho aperto il" })); return c.error(new TypeError("network error")); }
          if (passo === 1) return c.enqueue(riga({ pezzo: "Tutto bene" }));
          if (passo === 2) return c.enqueue(riga({ fine: true, restanti: 5 }));
          c.close();
        } });
        return Promise.resolve(new Response(s, { status: 200, headers: { "content-type": "application/x-ndjson", date: new Date().toUTCString() } }));
      };
    }, C.come);
    await P.apri(page, "chat"); await B.aspetta(page, 1500);
    await page.fill("#chat-domanda", D); await page.click("#chat-manda");
    await page.waitForTimeout(700);
    if (process.env.FOTO && C.come === "chiusa" && C.db === 1) await page.screenshot({ path: process.env.FOTO + "/recupero-" + W + ".png" });
    if (C.ferma) await page.click("#chat-manda");
    await page.waitForFunction(() => document.getElementById("chat-manda").textContent === "Manda", null, { timeout: 50000 }).catch(() => {});
    await page.waitForTimeout(500);
    const t = await page.evaluate(() => { const m = [...document.querySelectorAll("#chat .asst-msg.suo")]; return m.slice(-2).map(x => x.innerText).join(" | "); });
    if (process.env.FOTO && C.come === "chiusa" && C.db === 1) await page.screenshot({ path: process.env.FOTO + "/recuperata-" + W + ".png" });
    prova(C.vuole.test(t), "dice " + C.vuole, t);
    prova(!C.non.test(t), "non dice " + C.non, t);
    if (C.nota) prova(/finestra però non si è aperta/.test(t), "avvisa che la finestra non si e' aperta", t);
    prova(assistenza === C.assistenza, "richieste all'assistenza: " + C.assistenza, assistenza);
    prova(!err.length, "nessun errore di JavaScript", err);
    await ctx.close();
  }
  await browser.close(); srv.close();
  console.log(ko ? "\n✘ " + ko + " ROSSI (" + ok + " verdi)" : "\n✔ BANCO OK: " + ok + " verdi"); process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
