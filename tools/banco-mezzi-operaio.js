/* 22 dic 2026 — BANCO DEI MEZZI: l'app dell'operaio (js/op-mezzi.js) e la scheda
   del mezzo nel gestionale (js/gest-mezzi.js). Database finto con memoria: le
   funzioni gest_mezzo_* rispondono come quelle vere.
   Si lancia:  node tools/banco-mezzi-operaio.js [cartella foto]          */
const B = require("./banco-gestionale.js"), path = require("path"), fs = require("fs");
const D = B.DATI, UID = B.UID, OUT = process.argv[2] || "/tmp/banco-mezzi"; fs.mkdirSync(OUT, { recursive: true });
let si = 0, no = 0; const prova = (ok, t, d) => { ok ? si++ : no++; console.log((ok ? "  ok  " : "  NO  ") + t + (ok ? "" : "  → " + JSON.stringify(d))); };
const OP = D.gest_operatori[0].id, PNG = path.join(OUT, "prova.png");
fs.writeFileSync(PNG, Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAoAAAAICAYAAADA+m62AAAAFUlEQVR42mNk+M9Qz0AEYBxVSF+FAAhKDveksOjmAAAAAElFTkSuQmCC", "base64"));
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
const js = (route, o, s) => route.fulfill({ status: s || 200, headers: cors, contentType: "application/json", body: JSON.stringify(o) });
const S = { mezzi: [], chiamate: [], giri: [], spese: [], pren: [], caricati: [], foto: true, scritte: [] };
async function finto(page) {
  await page.route("**/storage/v1/**", route => {
    const m = route.request().method(), u = route.request().url(); if (m === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    if (/\/object\/sign\/gestionale-foto$/.test(u.split("?")[0])) { const P = JSON.parse(route.request().postData()).paths; return js(route, P.map(p => ({ path: p, signedURL: "/object/sign/gestionale-foto/" + p + "?token=x", error: null }))); }
    if (/\/object\/sign\//.test(u) && m === "GET") return route.fulfill({ status: 200, headers: cors, contentType: "image/png", body: fs.readFileSync(PNG) });
    if (m === "POST") { if (!S.foto) return js(route, { message: "rete" }, 500); const p = decodeURIComponent(u.split("/gestionale-foto/")[1]); S.caricati.push(p); return js(route, { Key: "gestionale-foto/" + p, path: p }); }
    return js(route, []);
  });
  await page.route("**/rest/v1/rpc/gest_mezz*", route => {
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const f = route.request().url().split("/rpc/")[1], a = JSON.parse(route.request().postData() || "{}"); S.chiamate.push([f, a]);
    const z = S.mezzi.find(x => x.id === a._mezzo), ora = new Date().toISOString();
    if (f === "gest_mezzi_operaio") return js(route, { ok: true, io: OP, mezzi: S.mezzi });
    if (f === "gest_mezzo_miei") return js(route, { ok: true, movimenti: S.giri, giri: S.giri, spese: S.spese, prenotazioni: S.pren });
    if (f === "gest_mezzo_prenota") { if (S.pren.some(x => x.dal < a._al && x.al > a._dal)) return js(route, { ok: false, errore: "prenotato", chi: "Luis" }); S.pren.push({ id: "p" + S.pren.length, chi: "io", mia: true, dal: a._dal, al: a._al, motivo: a._motivo }); return js(route, { ok: true, id: "p" }); }
    if (f === "gest_mezzo_prenota_via") { S.pren = S.pren.filter(x => x.id !== a._id); return js(route, { ok: true }); }
    if (f === "gest_mezzo_prendo") { z.aperta = { id: "u1", chi: "io", mia: true, uscita_il: ora, km_uscita: a._km, lavoro_id: a._lavoro }; return js(route, { ok: true, id: "u1" }); }
    if (f === "gest_mezzo_riporto") { const y = S.mezzi.find(x => x.aperta && x.aperta.id === a._uscita), k = y.aperta.km_uscita; S.giri.unshift({ uscita_il: y.aperta.uscita_il, rientro_il: ora, km_uscita: k, km_rientro: a._km, motivo: "Rieti" }); y.aperta = null; y.km = a._km || y.km; return js(route, { ok: true, km_fatti: a._km - k }); }
    if (f === "gest_mezzo_pieno") { S.spese.unshift({ tipo: "benzina", data: ora.slice(0, 10), importo: a._importo, litri: a._litri }); return js(route, { ok: true }); }
    if (f === "gest_mezzo_intervento") { S.spese.unshift({ tipo: a._tipo, data: ora.slice(0, 10), importo: a._importo, cosa: a._cosa }); return js(route, { ok: true }); }
    if (f === "gest_mezzo_giro") return js(route, S.sovra ? { ok: false, errore: "sovrapposto" } : { ok: true, km_fatti: a._km2 - a._km1 });
    return js(route, null);
  });
  await page.route("**/rest/v1/gest_mezzi_interventi*", route => {
    const m = route.request().method(); if (m === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    if (m === "POST") { const r = JSON.parse(route.request().postData()); S.scritte.push(r); D.gest_mezzi_interventi.unshift(Object.assign({ id: "n1" }, r)); return js(route, [{ id: "n1" }], 201); }
    if (m === "DELETE") { D.gest_mezzi_interventi.shift(); return js(route, [{ id: "n1", foto_path: null }]); }
    return js(route, D.gest_mezzi_interventi);
  });
}
const T = p => p.evaluate(() => document.getElementById("op-p-mezzi").innerText.replace(/\s+/g, " "));
const tocca = (p, s) => p.click("#op-p-mezzi " + s);
const ultima = f => { const x = S.chiamate.filter(c => c[0] === f).pop(); return x && x[1]; };
const stretta = p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
async function apri(browser, w, perm) {
  D.gest_membri = [{ membro_id: UID, impresa_id: UID, operatore_id: OP, ruolo: "operaio", stato: "attivo", permessi: { calendario: true, lavori: true, foto: true, note: true, rapportini: true, clienti: false, fatture: false, pagamenti: false, mezzi: perm } }];
  const ctx = await browser.newContext({ viewport: { width: w, height: 800 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); await B.collega(p, { rete: true, scritture: [] }); await finto(p);
  await p.goto(S.base + "/gestionale-operatore.html", { waitUntil: "domcontentloaded" }); await B.aspetta(p, 4500); return p;
}
(async () => {
  const srv = await B.servi(); S.base = "http://127.0.0.1:" + srv.address().port;
  const br = await B.chromium.launch({ executablePath: process.env.CHROME || undefined });
  const casella = '#oh-grid [data-oh="mezzi"]', foto = async (p, n) => { await p.waitForTimeout(250); await p.screenshot({ path: path.join(OUT, n + ".png") }); };

  console.log("\nSenza permesso e senza mezzi");
  let p = await apri(br, 375, false); prova(!(await p.$(casella)), "senza permesso il riquadro non c'è"); await p.context().close();
  p = await apri(br, 375, true); prova(!!(await p.$(casella)), "col permesso e ZERO mezzi il riquadro c'è"); await foto(p, "1-casa");
  await p.click(casella); await p.waitForTimeout(700); prova(/non ha ancora aggiunto mezzi/.test(await T(p)), "…e dentro spiega perché è vuoto", await T(p)); await foto(p, "2-vuoto");
  prova(await p.evaluate(() => window.opMezziQuanti() === 0), "«Benzina e km» delle giornate non porta in una pagina vuota"); await p.context().close();

  console.log("\nIl giro completo");
  const d = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  S.mezzi = [{ id: "m1", posti: 3, km_iniziali: 152762, colore: "#f5820d", note: "Gomme invernali", bollo: null, nome: "Renault Master", targa: "AB123CD", stato: "disponibile", km: 178715, foto: UID + "/mezzi/m1/scheda/a.png", revisione: d(399), assicurazione: d(20), aperta: null },
    { id: "m2", nome: "Escavatore cingolato 3,5 tonnellate con martello demolitore", targa: "", stato: "disponibile", km: null, aperta: { id: "u9", chi: "Luis", mia: false, uscita_il: new Date().toISOString() } }, { id: "m3", nome: "Doblò", stato: "manutenzione", km: 9, aperta: null }];
  for (const w of [375, 430]) {
    S.giri = []; S.spese = []; S.mezzi[0].aperta = null; S.mezzi[0].km = 178715; S.caricati = []; S.sovra = false; S.foto = true;
    p = await apri(br, w, true); await p.click(casella); await p.waitForTimeout(900); let t = await T(p);
    prova(/LIBERO/.test(t) && /Con Luis/.test(t) && /IN MANUTENZIONE/.test(t) && /178\.715 km/.test(t), w + ": elenco con gli stati e i km", t);
    prova(!!(await p.$("#op-p-mezzi .mz-riga img")), w + ": la foto del mezzo si vede"); prova(await stretta(p) <= 0, w + ": niente scappa di lato"); await foto(p, w + "-3-elenco");
    await tocca(p, '[data-mz="scheda"][data-id="m1"]'); await p.waitForTimeout(500); t = await T(p);
    prova(/fra 399 giorni/.test(t) && /fra 20 giorni/.test(t), w + ": scheda con revisione e assicurazione", t); await foto(p, w + "-4-scheda");
    await p.click("#oh-back"); await p.waitForTimeout(300); prova(/Luis/.test(await T(p)) && await p.evaluate(() => document.body.classList.contains("oh-sez")), w + ": la freccia torna all'elenco, non alla casa");
    await tocca(p, '[data-mz="prendo"]'); await p.fill("#mz-km", "abc"); await tocca(p, '[data-mz="ok"]'); prova(/Scrivi solo il numero/.test(await T(p)), w + ": km scritti male → lo dice");
    await p.fill("#mz-km", "178.715"); await p.fill("#mz-perc", "Rieti"); await p.fill("#mz-mot", "lavoro"); prova(/^\d\d:\d\d$/.test(await p.innerText('#op-p-mezzi [data-viva="o"]')), w + ": l'orologio segna l'ora"); await foto(p, w + "-5-prendo"); await tocca(p, '[data-mz="ok"]'); await p.waitForTimeout(200);
    prova(!ultima("gest_mezzo_prendo") && /178\.715/.test(await T(p)) && /Rieti/.test(await T(p)), w + ": prima di salvare c'è il resoconto", await T(p)); await tocca(p, '[data-mz="correggi"]'); prova(await p.inputValue("#mz-perc") === "Rieti", w + ": «Correggi» torna al modulo e non perde niente"); await tocca(p, '[data-mz="ok"]'); await foto(p, w + "-5b-resoconto"); await tocca(p, '[data-mz="conf"]'); await p.waitForTimeout(500); prova((ultima("gest_mezzo_prendo") || {})._percorso === "Rieti", w + ": il percorso si salva");
    prova(ultima("gest_mezzo_prendo")._km === 178715 && /CE L'HAI TU/.test(await T(p)), w + ": «Lo prendo» registra e la scheda cambia");
    await foto(p, w + "-6-ce-l-hai-tu");
    await tocca(p, '[data-mz="riporto"]'); await p.fill("#mz-km", "100"); await tocca(p, '[data-mz="ok"]'); prova(/meno dei km alla partenza/.test(await T(p)), w + ": km più bassi → lo dice");
    await p.fill("#mz-km", "178.749"); prova(/Km fatti: 34/.test(await T(p)), w + ": conta 34 km mentre scrivi");
    await p.setInputFiles("#mz-file", [PNG, PNG]); await p.waitForTimeout(200); await p.check("#mz-pulito"); await foto(p, w + "-7-rientro");
    S.foto = false; await tocca(p, '[data-mz="ok"]'); await foto(p, w + "-7b-resoconto"); await tocca(p, '[data-mz="conf"]'); await p.waitForTimeout(600); prova(/foto non è partita/.test(await T(p)) && await p.inputValue("#mz-km") === "178.749" && !ultima("gest_mezzo_riporto"), w + ": foto non partita → non si perde niente e non salva a metà", await T(p));
    S.foto = true; await tocca(p, '[data-mz="conf"]'); await p.waitForTimeout(800); const r = ultima("gest_mezzo_riporto") || {};
    prova(r._km === 178749 && r._pulito === true && (r._foto || []).length === 2 && r._foto.every(x => x.startsWith(UID + "/mezzi/m1/" + OP + "/")), w + ": rientro con 2 foto e «pulito»", r); prova(/34 km fatti/.test(await T(p)), w + ": «34 km fatti»");
    await tocca(p, '[data-mz="scheda"][data-id="m1"]'); await p.waitForTimeout(400); await tocca(p, '[data-mz="pieno"]'); await tocca(p, '[data-mz="ok"]'); prova(/quanto hai pagato/.test(await T(p)), w + ": benzina senza importo → lo chiede");
    await p.fill("#mz-eur", "60,50"); await p.fill("#mz-litri", "35,4"); await p.fill("#mz-km", "178.760"); await tocca(p, '#mz-pag [data-v="contanti"]'); await foto(p, w + "-8-benzina");
    await p.evaluate(() => { const b = document.querySelector('#op-p-mezzi [data-mz="ok"]'); b.click(); b.click(); }); await p.waitForTimeout(700); const g = ultima("gest_mezzo_pieno");
    prova(g._importo === 60.5 && g._litri === 35.4 && g._km === 178760 && g._pagamento === "contanti", w + ": benzina 60,50 € e 35,4 litri", g); prova(S.spese.length === 1, w + ": due tocchi veloci fanno UN pieno solo", S.spese);
    await tocca(p, '[data-mz="spesa"]'); await tocca(p, '[data-mz="ok"]'); prova(/meccanico, gommista o pulizia/.test(await T(p)), w + ": spesa senza scegliere dove → lo chiede");
    for (const v of ["meccanico", "gommista", "pulizia"]) { await tocca(p, '#mz-tipo [data-v="' + v + '"]'); await p.fill("#mz-cosa", "Pastiglie"); await p.fill("#mz-eur", "1.120,00"); if (v === "gommista") await foto(p, w + "-9-spesa"); await tocca(p, '[data-mz="ok"]'); await p.waitForTimeout(500); const x = ultima("gest_mezzo_intervento"); prova(x._tipo === v && x._importo === 1120, w + ": " + v + " 1.120 €", x); if (v !== "pulizia") await tocca(p, '[data-mz="spesa"]'); }
    t = await T(p); prova(/Movimenti/.test(t) && /Le mie spese/.test(t) && /1\.120,00 €/.test(t), w + ": i giri e le spese si vedono nella scheda", t); await foto(p, w + "-10-scheda-piena");
    prova(/Posti 3/.test(t) && /Km iniziali 152\.762/.test(t) && /Bollo senza data/.test(t) && /Gomme invernali/.test(t) && !!(await p.$(".mz-col")), w + ": posti, km iniziali, bollo, note e colore", t);
    await tocca(p, '[data-mz="prenota"]'); await p.waitForTimeout(400); await tocca(p, '[data-mz="mese"][data-n="1"]'); await tocca(p, '[data-mz="giorno"]:nth-of-type(10)'); await p.fill("#mz-pda", "17:00"); await p.fill("#mz-pa", "08:00"); await tocca(p, '[data-mz="pren-ok"]'); prova(/prima dell'inizio/.test(await T(p)), w + ": prenotazione con ore al contrario → lo dice");
    await p.fill("#mz-pda", "08:00"); await p.fill("#mz-pa", "17:00"); await p.fill("#mz-pm", "Materiale"); await foto(p, w + "-12-prenoto"); await tocca(p, '[data-mz="pren-ok"]'); await p.waitForTimeout(500); t = await T(p); prova(S.pren.length === 1 && /08:00 → 17:00/.test(t) && /Materiale/.test(t) && !!(await p.$(".mz-cal .oc")), w + ": prenotato, il giorno si colora", t); await foto(p, w + "-13-prenotato");
    await tocca(p, ".mz-cal .oc"); await tocca(p, '[data-mz="pren-ok"]'); await p.waitForTimeout(300); prova(/già prenotato Luis/.test(await T(p)), w + ": ore occupate → dice da chi"); prova(await p.evaluate(() => { const c = document.querySelector(".mz-cal"), r = c.getBoundingClientRect().right; return [...c.children].every(x => x.getBoundingClientRect().right <= r + 1); }), w + ": il calendario sta dentro il riquadro");
    await tocca(p, '[data-mz="via-pren"]'); await p.waitForTimeout(400); await p.evaluate(() => { const b = [...document.querySelectorAll("button")].find(x => /Sì, toglila/.test(x.textContent)); if (b) b.click(); }); await p.waitForTimeout(600); prova(!S.pren.length && /Nessuna prenotazione/.test(await T(p)), w + ": tolta", await T(p));
    await p.click("#oh-back"); await p.waitForTimeout(400); await tocca(p, '[data-mz="qr"]'); await p.waitForTimeout(500); prova(/Inquadralo col telefono/.test(await T(p)), w + ": la pagina del QR si apre"); await p.click("#oh-back"); await p.waitForTimeout(300);
    await p.click("#oh-back"); await tocca(p, '[data-mz="giro"]'); const ieri = await p.evaluate(() => document.querySelector("#mz-gg").options[1].value); await p.selectOption("#mz-gg", ieri);
    await tocca(p, '[data-mz="ok"]'); prova(/Scegli che mezzo/.test(await T(p)), w + ": giro senza scegliere il mezzo → lo chiede"); await p.selectOption("#mz-chi", "m1"); prova(await p.inputValue("#mz-km") === "178.749", w + ": scelto il mezzo, i km di partenza si scrivono da soli", await p.inputValue("#mz-km"));
    await p.fill("#mz-da", "17:00"); await p.fill("#mz-a", "07:30"); await p.fill("#mz-km2", "178.783"); await tocca(p, '[data-mz="ok"]'); prova(/prima della partenza/.test(await T(p)), w + ": orari al contrario → lo dice");
    await p.fill("#mz-da", "07:30"); await p.fill("#mz-a", "17:00"); await p.fill("#mz-mot", "Rieti"); await foto(p, w + "-11-giro"); S.sovra = true; await tocca(p, '[data-mz="ok"]'); await p.waitForTimeout(300); prova(/risulta già fuori/.test(await T(p)), w + ": ore già occupate → lo dice");
    S.sovra = false; await tocca(p, '[data-mz="ok"]'); await p.waitForTimeout(500); const q = ultima("gest_mezzo_giro"); prova(new Date(q._dal).getHours() === 7 && new Date(q._al).getHours() === 17 && q._motivo === "Rieti" && q._pulito === false, w + ": giro di ieri 7:30–17:00", q);
    await p.click("#oh-back"); await p.waitForTimeout(600); prova(await p.evaluate(() => document.body.classList.contains("oh-casa")), w + ": dall'elenco la freccia torna alla casa");
    const err = await p.evaluate(() => window.__bancoErr); prova(!err.length, w + ": nessun errore nella pagina", err); await p.context().close(); S.chiamate = [];
  }

  console.log("\nIl gestionale del titolare");
  const F = D.gest_mezzi[1]; F.categoria = "mezzo"; F.foto_path = null; F.km_attuali = 178749; const ts = n => new Date(Date.now() - n * 36e5).toISOString();
  D.gest_mezzi_uscite = [{ id: "g1", user_id: UID, mezzo_id: F.id, chi_nome: "David", motivo: "Rieti", km_uscita: 178715, km_rientro: 178749, uscita_il: ts(9), rientro_il: ts(1), pulito: true, foto: [UID + "/mezzi/" + F.id + "/x/a.png"], segnato_dopo: true, eliminato_il: null }, { id: "g2", user_id: UID, mezzo_id: F.id, chi_nome: "Luis", km_uscita: 1, km_rientro: 5, uscita_il: ts(40), rientro_il: ts(39), pulito: false, foto: null, segnato_dopo: false, eliminato_il: null }];
  D.gest_mezzi_prenotazioni = [{ id: "pp", user_id: UID, mezzo_id: F.id, chi_nome: "David", dal: ts(-20), al: ts(-24), motivo: "Materiale" }]; F.posti = 3; F.km_iniziali = 152762; F.colore = "#ffffff"; F.note_operai = "Gomme";
  D.gest_mezzi_interventi = [{ id: "i1", user_id: UID, mezzo_id: F.id, tipo: "gommista", data: d(0), cosa: "Gomme invernali", importo: 320.5, km: 178000, chi_nome: "David", foto_path: UID + "/mezzi/" + F.id + "/x/b.png" }];
  for (const w of [1920, 375]) {
    const ctx = await br.newContext({ viewport: { width: w, height: w > 800 ? 1080 : 800 } }); p = await ctx.newPage(); await B.collega(p, { rete: true, scritture: [] }); await finto(p);
    await p.goto(S.base + "/gestionale-app.html?vedi=impresa", { waitUntil: "domcontentloaded" }); await B.aspetta(p, 5000);
    await p.waitForSelector('[data-action="enter"]', { timeout: 20000, state: "attached" }); await p.evaluate(() => { if (!document.querySelector("section.active") || !document.querySelector("section.active").offsetParent) document.querySelector('[data-action="enter"]').click(); }); await p.waitForSelector("section.active", { timeout: 15000, state: "attached" }); await p.waitForTimeout(1500);
    await p.evaluate(() => document.querySelector('nav.tabs button[data-tab="mezzi"]').click()); await p.waitForTimeout(2500);
    const dbg = await p.evaluate(async id => { await renderMezzi(); const m = mezziCache.find(x => x.id === id); if (!m) return { cur: !!cur, n: mezziCache.length, uid: sbUid }; mezzoForm(m); return "ok"; }, F.id); prova(dbg === "ok", w + ": la scheda del mezzo si apre", dbg); await p.waitForTimeout(1500);
    const t = await p.evaluate(() => document.querySelector("#sheet").innerText.replace(/\s+/g, " "));
    prova(/pulito/.test(t) && /non pulito/.test(t) && /scritto dopo/.test(t) && /38 km/.test(t), w + ": registro con pulito, scritto dopo e km", t.slice(-900));
    prova(await p.inputValue("#m-posti") === "3" && await p.inputValue("#m-km0") === "152.762" && await p.inputValue("#m-colore") === "#ffffff" && await p.inputValue("#m-note-op") === "Gomme", w + ": posti, km iniziali, colore e note per gli operai"); prova(/Prenotazioni/.test(t) && /Materiale/.test(t) && /\d\d:\d\d → \d\d:\d\d/.test(t), w + ": prenotazioni e ore");
    prova(/Gommista/.test(t) && /320,50/.test(t) && /Gomme invernali/.test(t), w + ": spesa del gommista", t.slice(-600));
    prova(await p.evaluate(() => document.querySelectorAll("#mz-registro img,#mz-interventi img").length === 2), w + ": le foto si vedono");
    await p.setInputFiles("#m-foto-file", PNG); await p.waitForTimeout(200); prova(!!(await p.$("#m-foto-box img")), w + ": la foto del mezzo si vede appena scelta");
    await p.fill("#mz-int-cosa", "Freni"); await p.fill("#mz-int-eur", "120,00"); await p.evaluate(() => document.querySelector('[data-action="mz-int-salva"]').click()); await p.waitForTimeout(900);
    const r = S.scritte.pop() || {}; prova(r.tipo === "meccanico" && r.importo === 120 && r.cosa === "Freni", w + ": il titolare aggiunge il meccanico", r);
    prova(/440,50/.test(await p.evaluate(() => document.querySelector("#mz-interventi").innerText)), w + ": totale 440,50 €"); await p.evaluate(() => document.querySelector("#m-foto-box").scrollIntoView({ block: "center" })); await foto(p, "gest-" + w + "-alto");
    await p.evaluate(() => document.querySelector("#mz-registro").scrollIntoView({ block: "start" })); await foto(p, "gest-" + w + "-basso"); prova(await stretta(p) <= 0, w + ": niente scappa di lato");
    await p.evaluate(() => document.querySelector("#mz-dett").scrollIntoView({ block: "center" })); await foto(p, "gest-" + w + "-dettagli"); await p.evaluate(() => document.querySelector("#mz-pren").scrollIntoView({ block: "start" })); await foto(p, "gest-" + w + "-prenota");
    { const W = []; const su = r => { if (/POST|PATCH/.test(r.method()) && /rest\/v1\/gest_(mezzi|scadenze|mezzi_prenotazioni)\b/.test(r.url())) W.push([r.url().split("/rest/v1/")[1].split("?")[0], JSON.parse(r.postData() || "{}")]); }; p.on("request", su);
      await p.fill("#mz-pr-g", d(3)); await p.fill("#mz-pr-m", "Consegna"); await p.evaluate(() => document.querySelector('[data-action="mz-pren-salva"]').click()); await p.waitForTimeout(700); const pr = (W.find(x => x[0] === "gest_mezzi_prenotazioni") || [])[1] || {}; prova(pr.motivo === "Consegna" && new Date(pr.dal).getHours() === 8 && pr.chi_nome === "Titolare", w + ": il titolare prenota", W);
      await p.fill("#m-km0", "abc"); await p.evaluate(id => saveMezzo(id), F.id); prova(!W.some(x => x[0] === "gest_mezzi"), w + ": km iniziali scritti male → non salva niente"); await p.fill("#m-km0", "150.000"); await p.fill("#m-posti", "5"); await p.selectOption("#m-colore", "#c62828"); await p.fill("#m-bollo", d(60)); await p.fill("#m-note-op", "Nota nuova");
      await p.evaluate(async id => { await mzDettagliSalva(id); }, F.id); await p.waitForTimeout(300); const mz = W.filter(x => x[0] === "gest_mezzi").map(x => x[1]).find(x => "posti" in x) || {}, bo = (W.find(x => x[0] === "gest_scadenze") || [])[1] || {};
      prova(mz.posti === 5 && mz.km_iniziali === 150000 && mz.colore === "#c62828" && mz.note_operai === "Nota nuova", w + ": posti, km, colore e note si salvano", mz); prova(bo.titolo === "Bollo" && bo.data_scadenza === d(60) && bo.ripeti_mesi === 12 && bo.mezzo_id === F.id, w + ": il bollo diventa una scadenza", W); p.off("request", su); }
    D.gest_mezzi_interventi.shift(); const n0 = S.caricati.length; await p.evaluate(id => mzFotoSalva(id), F.id); prova(S.caricati.length === n0 + 1 && S.caricati[n0].startsWith(UID + "/mezzi/" + F.id + "/scheda/"), w + ": la foto va nella cartella «scheda»", S.caricati);
    const err = await p.evaluate(() => window.__bancoErr); prova(!err.length, w + ": nessun errore nella pagina", err); await ctx.close();
  }
  await br.close(); srv.close(); console.log("\n" + si + " buone, " + no + " rosse"); process.exit(no ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
