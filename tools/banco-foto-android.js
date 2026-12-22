/* 22 dic 2026 — la fotocamera nelle app Android (js/foto-upload.js).
   node tools/banco-foto-android.js [cartella foto] */
const B = require("./banco-gestionale.js"), fs = require("fs"), path = require("path");
const D = B.DATI, UID = B.UID, OP = D.gest_operatori[0].id, OUT = process.argv[2] || "/tmp/banco-foto"; fs.mkdirSync(OUT, { recursive: true });
let si = 0, no = 0; const prova = (ok, t, d) => { ok ? si++ : no++; console.log((ok ? "  ok  " : "  NO  ") + t + (ok ? "" : "  → " + JSON.stringify(d))); };
const UA = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36";
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
const PNG = path.join(OUT, "p.png"); fs.writeFileSync(PNG, Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAoAAAAICAYAAADA+m62AAAAFUlEQVR42mNk+M9Qz0AEYBxVSF+FAAhKDveksOjmAAAAAElFTkSuQmCC", "base64"));
(async () => {
  const srv = await B.servi(), base = "http://127.0.0.1:" + srv.address().port, br = await B.chromium.launch({ executablePath: process.env.CHROME || undefined });
  D.gest_membri = [{ membro_id: UID, impresa_id: UID, operatore_id: OP, ruolo: "operaio", stato: "attivo", permessi: { calendario: true, lavori: true, foto: true, note: true, rapportini: true, mezzi: true } }];
  for (const app of [true, false]) {
    const chi = app ? "app Android" : "browser", ctx = await br.newContext({ viewport: { width: 375, height: 760 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, userAgent: UA + (app ? " TrovaImpresaApp-Android TIAvvisi/1" : "") });
    const p = await ctx.newPage(); await B.collega(p, { rete: true, scritture: [] });
    await p.route("**/rest/v1/rpc/gest_mezz*", r => r.request().method() === "OPTIONS" ? r.fulfill({ status: 204, headers: cors }) : r.fulfill({ status: 200, headers: cors, contentType: "application/json", body: JSON.stringify({ ok: true, mezzi: [{ id: "m1", nome: "Ducato", stato: "disponibile", km: 10, aperta: null }], giri: [], spese: [] }) }));
    await p.goto(base + "/gestionale-operatore.html", { waitUntil: "domcontentloaded" }); await B.aspetta(p, 4500);
    await p.click('#oh-grid [data-oh="mezzi"]'); await p.waitForTimeout(700); await p.click('#op-p-mezzi [data-mz="prendo"]');
    let scelte = 0; p.on("filechooser", () => scelte++);
    if (!app) { const [f] = await Promise.all([p.waitForEvent("filechooser"), p.click('[data-mz="foto"]')]); await f.setFiles(PNG); await p.waitForTimeout(300); prova(!(await p.$("#tif-foto")) && (await p.$$("#mz-fr img")).length === 1, chi + ": tutto come prima, nessuna domanda in più"); await ctx.close(); continue; }
    await p.click('[data-mz="foto"]'); await p.waitForTimeout(400);
    prova(!!(await p.$("#tif-foto")) && scelte === 0, chi + ": prima chiede «Scatta» o «Galleria»", scelte); await p.screenshot({ path: path.join(OUT, "android.png") });
    await p.click('#tif-foto [data-f="no"]'); prova(!(await p.$("#tif-foto")) && scelte === 0, chi + ": «Annulla» chiude e basta");
    for (const [k, vuole] of [["scatta", "environment"], ["scegli", null]]) {
      await p.click('[data-mz="foto"]'); const [f] = await Promise.all([p.waitForEvent("filechooser"), p.click('#tif-foto [data-f="' + k + '"]')]);
      const c = await f.element().evaluate(e => e.getAttribute("capture")); prova(c === vuole, chi + ": «" + k + "» → " + (vuole ? "fotocamera" : "galleria"), c); await f.setFiles(PNG); await p.waitForTimeout(1700);
    }
    prova((await p.$$("#mz-fr img")).length === 2 && !(await p.$("#mz-file[capture]")), chi + ": le due foto entrano e la casella torna com'era");
    /* gli altri punti: foto dei lavori, bolle (casella creata al volo, anche PDF), fattura PDF */
    await p.evaluate(() => document.getElementById("lv-file").click()); prova(!!(await p.$("#tif-foto")), chi + ": foto dei lavori"); await p.click('#tif-foto [data-f="no"]');
    await p.evaluate(() => { const f = document.createElement("input"); f.type = "file"; f.accept = "image/*,application/pdf"; document.body.appendChild(f); f.click(); }); prova(/foto o PDF/.test(await p.innerText("#tif-foto")), chi + ": bolle e chat → «Scegli foto o PDF»"); await p.click('#tif-foto [data-f="no"]');
    const [f2] = await Promise.all([p.waitForEvent("filechooser"), p.evaluate(() => document.getElementById("fatt-pdf-file").click())]); prova(!!f2 && !(await p.$("#tif-foto")), chi + ": il PDF della fattura si apre diretto");
    const e = await p.evaluate(() => window.__bancoErr); prova(!e.length, chi + ": nessun errore", e); await ctx.close();
  }
  await br.close(); srv.close(); console.log("\n" + si + " buone, " + no + " rosse"); process.exit(no ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
