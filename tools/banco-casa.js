#!/usr/bin/env node
/* 24 dic 2026 — IL BANCO DI «COSA VUOI FARE?» E DEL PREVENTIVO GUIDATO (js/gest-casa.js)
     node tools/banco-casa.js [cartella-foto]
   Sito e database finti di banco-gestionale.js, ma qui il database RICORDA quello che si salva.
   Esce 0 se tutto passa, 1 se c'e' un difetto. */
"use strict";
const B = require("./banco-gestionale.js"), crypto = require("crypto"), fs = require("fs");
const FOTO = process.argv[2]; if (FOTO) fs.mkdirSync(FOTO, { recursive: true });
const PIENI = JSON.parse(JSON.stringify(B.DATI));
let ok = 0; const no = [];
const di = (c, t) => { if (c) ok++; else { no.push(t); console.log("  ✗ " + t); } };
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*", "access-control-expose-headers": "content-range" };

async function apri(br, base, W, tipo, o) {
  o = o || {};
  for (const k of Object.keys(B.DATI)) B.DATI[k] = o.pieno ? JSON.parse(JSON.stringify(PIENI[k])) : [];
  const mio = { gest_mestieri: o.reparti || (o.pieno ? [{ id: B.REPARTO, user_id: B.UID, nome: "Rossi", icona: "wrench", ordine: 1 }] : []), gest_azienda: o.azienda || [], gest_preventivi_link: [], scritti: [] };
  const tel = W < 800, ctx = await br.newContext(tel ? { viewport: { width: W, height: 700 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, userAgent: o.ua } : { viewport: { width: W, height: 900 } });
  const p = await ctx.newPage(), st = { rete: true, scritture: [] };
  await B.collega(p, st);
  await p.route("**/rest/v1/**", async r => {
    const q = r.request(), u = new URL(q.url()), t = u.pathname.replace("/rest/v1/", ""), m = q.method();
    if (m === "OPTIONS" || !st.rete) return r.fallback();
    const uno = /pgrst\.object/.test(q.headers()["accept"] || "");
    const da = (l) => uno && !l.length ? r.fulfill({ status: 406, headers: cors, contentType: "application/json", body: '{"code":"PGRST116","message":"0 rows","details":"The result contains 0 rows"}' })
      : r.fulfill({ status: 200, headers: { ...cors, "content-range": l.length ? "0-" + (l.length - 1) + "/" + l.length : "*/0" }, contentType: "application/json", body: JSON.stringify(uno ? l[0] : l) });
    if (t === "imprese" && m === "GET") return da([{ id: 1, user_id: B.UID, tipo, nome_attivita: "Rossi Ristrutturazioni", nome: "Mario Rossi", mestiere: "Muratore", mestieri: ["Muratore"], telefono: "3331234567", email: "banco@trovaimpresa.test", partita_iva: "00000000009", descrizione: "Impresa di prova del banco, non esiste davvero.", logo_url: "/img/trovaimpresa-logo.svg", email_confermata: true, citta: "Rieti", tipo_professionista: "Geometra" }]);
    if (m === "POST" && !t.startsWith("rpc/") && t !== "gest_accessi") {
      if (o.guasto && o.guasto.t === t && o.guasto.n-- > 0) return r.fulfill({ status: 500, headers: cors, contentType: "application/json", body: '{"message":"guasto finto"}' });
      const l = [].concat(JSON.parse(q.postData() || "{}")).map(x => Object.assign({ id: crypto.randomUUID(), created_at: new Date().toISOString(), eliminato_il: null }, x));
      l.forEach(x => mio.scritti.push([t, x])); (mio[t] || (B.DATI[t] = B.DATI[t] || [])).push(...l);
      return r.fulfill({ status: 201, headers: cors, contentType: "application/json", body: JSON.stringify(uno ? l[0] : l) });
    }
    if (m === "PATCH") { const id = (u.searchParams.get("id") || "").replace("eq.", ""), l = (mio[t] || B.DATI[t] || []).filter(x => String(x.id) === id); l.forEach(x => Object.assign(x, JSON.parse(q.postData()))); mio.scritti.push(["PATCH " + t, JSON.parse(q.postData())]); return da(l); }
    if (mio[t] && m === "GET") return da(mio[t]);
    return r.fallback();
  });
  await p.goto(base + "/gestionale-app.html" + (o.hash || ""), { waitUntil: "domcontentloaded" });
  if (!o.reparti && !o.hash) await p.waitForSelector("body.casa-su #casa .cs-q", { timeout: 25000 }).catch(() => {});
  await B.aspetta(p, 3000);
  return { p, mio, st, ctx };
}
(async () => {
  const srv = await B.servi(), base = "http://127.0.0.1:" + srv.address().port, br = await B.chromium.launch();
  const misure = async (p, dove, W, foto) => {
    const m = await p.evaluate(B.misura);
    di(!m.piccole.length, dove + ": scritte piccole " + m.piccole.slice(0, 3)); if (W < 800) { di(m.scorre <= 2 && !m.fuori.length, dove + ": esce dallo schermo " + m.fuori.slice(0, 3)); di(!m.basse.length, dove + ": tasti bassi " + m.basse.slice(0, 3)); }
    if (FOTO && foto) await p.screenshot({ path: FOTO + "/" + foto + "-" + W + ".png" });
  };
  const tocca = async (p, s) => { await p.locator(s).filter({ visible: true }).first().click({ timeout: 5000 }); await B.aspetta(p, 900); };
  const testo = p => p.evaluate(() => document.getElementById("casa").innerText);
  const casa = p => p.evaluate(() => document.body.classList.contains("casa-su"));
  const sez = p => p.evaluate(() => (document.querySelector("#appview section.active") || {}).id);
  for (const W of [375, 360, 1440]) for (const tipo of ["artigiano", "professionista"]) {
    const k = tipo + " " + W, S = tipo === "professionista"; console.log("· " + k);
    const { p, mio, ctx } = await apri(br, base, W, tipo);
    di(await casa(p), k + ": un reparto solo, si apre «Cosa vuoi fare?»");
    di((await p.locator("#casa .cs-q").allInnerTexts()).join() === (S ? "Preventivo,Pratica,Scadenza,Fattura" : "Preventivo,Lavoro,Giornata,Fattura"), k + ": i 4 pulsanti");
    di(!/Le tue cose/.test(await testo(p)), k + ": chi è nuovo non vede elenchi");
    await misure(p, k + " casa", W, "casa-" + tipo);
    /* tutto il resto = tutto il menu */
    await tocca(p, '[data-casa="resto"]'); await misure(p, k + " resto", W, "resto-" + tipo);
    const mancano = await p.evaluate(() => [...document.querySelectorAll("nav.tabs button[data-tab]")].filter(b => b.getAttribute("aria-hidden") !== "true" && getComputedStyle(b).display !== "none").map(b => b.dataset.tab).filter(t => !document.querySelector('#casa [data-casa="v-' + t + '"]')));
    di(!mancano.length, k + ": in «Tutto il resto» mancano " + mancano);
    const voci = await p.evaluate(() => [...document.querySelectorAll('#casa [data-casa^="v-"]')].map(b => b.dataset.casa.slice(2)));
    di(voci.length > 14, k + ": poche voci (" + voci.length + ")");
    for (const v of voci) { await p.evaluate(v => document.querySelector('#casa [data-casa="v-' + v + '"]').click(), v); await B.aspetta(p, 250); if (await casa(p) || await sez(p) !== v) di(false, k + ": «" + v + "» non apre la sua sezione (" + await sez(p) + ")"); else ok++; await p.evaluate(() => { document.querySelector(".tb-back").click(); document.querySelector('[data-casa="resto"]').click(); }); }
    await tocca(p, '#casa [data-casa="inizio"]');
    /* il preventivo guidato */
    await tocca(p, '[data-casa="prev"]'); await misure(p, k + " passo 1", W, "g1-" + tipo);
    await tocca(p, '[data-casa="avanti"]'); di(/1 di 4/.test(await testo(p)), k + ": senza cliente non va avanti"); di(await p.evaluate(() => { const c = getComputedStyle(document.querySelector("#cs-chi")).borderTopColor.match(/\d+/g).map(Number); return c[0] > 170 && c[1] < 90; }), k + ": la casella che manca è rossa");
    await p.fill("#cs-chi", "PROVA <b>CONTROLLORE</b>"); await tocca(p, '[data-casa="avanti"]'); await misure(p, k + " passo 2", W, "g2-" + tipo);
    await p.fill("#cs-lav", "Rifare il bagno del cantiere, piastrelle e sanitari"); await tocca(p, '[data-casa="avanti"]'); await misure(p, k + " passo 3", W, "g3-" + tipo);
    await p.fill("#cs-eur", "abc"); await tocca(p, '[data-casa="avanti"]'); di(/3 di 4/.test(await testo(p)), k + ": prezzo sbagliato non passa");
    await p.fill("#cs-eur", "1.500,50"); await tocca(p, '[data-casa="avanti"]'); await misure(p, k + " passo 4", W, "g4-" + tipo);
    let t = await testo(p); di(/1\.500,50/.test(t) && /del cantiere/.test(t) && /<b>/.test(t), k + ": il riassunto è giusto (" + t.replace(/\n/g, " ") + ")"); di(S ? /IVA/.test(t) && !/esclusa/.test(t) : /IVA esclusa/.test(t), k + ": l'IVA è detta");
    await tocca(p, '#casa [data-casa="p3"]'); di((await p.inputValue("#cs-eur")).replace(/\s/g, "") === "1.500,50", k + ": indietro tiene il prezzo"); await tocca(p, '[data-casa="avanti"]');
    await p.evaluate(() => { const b = document.querySelector('[data-casa="salva-manda"]'); b.click(); b.click(); }); await B.aspetta(p, 2500);
    await misure(p, k + " pronto", W, "g5-" + tipo);
    const n = x => mio.scritti.filter(s => s[0] === x), pv = (n("gest_preventivi")[0] || [])[1] || {}, rg = (n("gest_preventivo_righe")[0] || [])[1] || {}, cl = (n("gest_clienti")[0] || [])[1] || {};
    di(n("gest_clienti").length === 1 && n("gest_preventivi").length === 1 && n("gest_preventivo_righe").length === 1, k + ": doppio tocco, un salvataggio solo"); di(pv.cliente_id === cl.id && !!cl.id, k + ": il preventivo ha il cliente"); di(rg.prezzo === 1500.5 && rg.qta === 1 && rg.preventivo_id === pv.id, k + ": la riga è giusta"); di(pv.titolo === "Rifare il bagno del cantiere", k + ": titolo «" + pv.titolo + "»");
    const lk = (n("gest_preventivi_link")[0] || [])[1]; di(lk && JSON.stringify(lk.dati).includes("Rossi Ristrutturazioni"), k + ": il cliente vede il nome dell'impresa");
    await p.evaluate(() => { window.__wa = ""; window.open = u => { window.__wa = u; return null; }; }); await tocca(p, '#casa [data-action="inv-wa"]');
    di(/^https:\/\/wa\.me\//.test(await p.evaluate(() => window.__wa)), k + ": WhatsApp si apre"); di(n("PATCH gest_preventivi").some(x => x[1].stato === "inviato"), k + ": segnato come inviato");
    await tocca(p, '#casa .cs-lk[data-casa="inizio"]'); await B.aspetta(p, 800); t = await testo(p); di(/Le tue cose/.test(t) && /In attesa/.test(t), k + ": il preventivo compare fra le tue cose");
    /* il secondo: cliente gia' in rubrica, poi «più voci» */
    await tocca(p, '[data-casa="prev"]'); await tocca(p, '[data-casa="cli-apri"]'); await tocca(p, '[data-casa="cli"]'); await p.fill("#cs-lav", "Pittura"); await tocca(p, '[data-casa="avanti"]'); await p.fill("#cs-eur", "300"); await tocca(p, '[data-casa="voci"]'); await B.aspetta(p, 1500);
    di(n("gest_clienti").length === 1, k + ": il cliente non si raddoppia"); di(await p.evaluate(() => { const s = document.getElementById("pv-tit"); return !!s && s.offsetParent !== null && s.value === "Pittura"; }), k + ": «più voci» apre il modulo intero"); 
    await p.evaluate(() => document.querySelector("#sheet [data-action=close]").click()); await B.aspetta(p, 900); di(await casa(p), k + ": chiuso il modulo si torna all'inizio");
    /* gli altri tre pulsanti */
    if (S) { await tocca(p, '[data-casa="pra"]'); di(await p.evaluate(() => document.getElementById("overlay").classList.contains("open")), k + ": Pratica apre il modulo"); await p.evaluate(() => closeSheet()); await tocca(p, '[data-casa="sca"]'); di(await p.evaluate(() => !!document.querySelector("#sheet #s-tit") && document.getElementById("overlay").classList.contains("open")), k + ": Scadenza apre il modulo"); await p.evaluate(() => closeSheet()); }
    else { await tocca(p, '[data-casa="lav"]'); di(await p.evaluate(() => document.getElementById("overlay").classList.contains("open") && /lavoro/i.test(document.getElementById("sheet").innerText)), k + ": Lavoro apre il modulo"); await p.evaluate(() => closeSheet()); await B.aspetta(p, 500); await tocca(p, '[data-casa="gio"]'); di(await sez(p) === "giornate" && !await casa(p), k + ": Giornata apre le giornate"); await p.evaluate(() => document.querySelector(".tb-back").click()); }
    await B.aspetta(p, 900); await tocca(p, '#casa .cs-q[data-casa="fat"]'); await B.aspetta(p, 2500); di(await p.evaluate(() => /Da dove nasce/.test(document.getElementById("sheet").innerText) && document.getElementById("overlay").classList.contains("open")), k + ": Fattura chiede da dove nasce"); await p.evaluate(() => closeSheet());
    await p.evaluate(() => { document.querySelector(".tb-back").click(); }); await B.aspetta(p, 900); await tocca(p, '[data-casa="cerca"]'); di(await p.locator("#ct-q").isVisible(), k + ": la lente apre la ricerca");
    if (W < 800) { di(!await p.locator('.side .back[data-action="home"]').isVisible(), k + ": la vecchia freccia verso i reparti non si vede"); await p.evaluate(() => window.casaMostra()); await tocca(p, '[data-casa="resto"]'); await tocca(p, '#casa [data-casa="v-clienti"]'); await tocca(p, '.side .back-casa'); di(await casa(p), k + ": «← Inizio» del telefono torna a «Cosa vuoi fare?»"); }
    else di(!await p.locator('.side .back-casa').isVisible(), k + ": al computer il tasto del telefono non si vede");
    await tocca(p, '[data-casa="resto"]'); await tocca(p, '#casa [data-action="home"]'); await B.aspetta(p, 1200); di(await p.locator("#landing").isVisible() && !await casa(p), k + ": «Reparti e account» resta sui reparti"); await tocca(p, '[data-action="enter"]'); di(await casa(p), k + ": dal reparto si rientra all'inizio");
    const err = (await p.evaluate(() => window.__bancoErr)).filter(x => !/Failed to fetch|NetworkError/.test(x)); di(!err.length, k + ": errori " + err.slice(0, 3)); await ctx.close();
  }
  console.log("· casi particolari");
  { const { p, ctx } = await apri(br, base, 375, "artigiano", { pieno: true }); await misure(p, "chi lo usa già", 375, "gia"); const t = await testo(p); di(/Le tue cose/.test(t) && /Da incassare/.test(t) && /Vedi tutto/.test(t), "chi lo usa già vede le sue cose: " + t.replace(/\n/g, " ").slice(0, 300));
    for (const o of ["o-fatt", "o-prev", "o-lav"]) { if (!await p.locator('[data-casa="' + o + '"]').count()) { di(false, o + " non c'è"); continue; } await tocca(p, '[data-casa="' + o + '"]'); await B.aspetta(p, 1500); di(await p.evaluate(() => document.getElementById("overlay").classList.contains("open")), o + " si apre"); await p.evaluate(() => closeSheet()); await B.aspetta(p, 900); } await ctx.close(); }
  { const { p, ctx } = await apri(br, base, 1440, "artigiano", { pieno: true }); await misure(p, "chi lo usa già", 1440, "gia"); await ctx.close(); }
  { const { p, ctx } = await apri(br, base, 375, "artigiano", { ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 TrovaImpresaApp" }); await misure(p, "app iPhone", 375, "iphone"); const l = await p.evaluate(() => { const r = document.getElementById("casa").getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; }); di(Math.abs(l[0]) < 3 && Math.abs(l[1] - 375) < 3, "app iPhone: la casa è larga come lo schermo " + l); await p.evaluate(() => document.querySelector('nav.tabs button[data-tab="clienti"]').click()); await tocca(p, ".ti-reparti"); di(await casa(p), "app iPhone: «Inizio» riporta all'inizio"); await ctx.close(); }
  { const { p, ctx } = await apri(br, base, 375, "artigiano", { reparti: [{ id: "a1", user_id: B.UID, nome: "Uno", ordine: 0 }, { id: "a2", user_id: B.UID, nome: "Due", ordine: 1 }] }); di(await p.locator("#landing").isVisible() && !await casa(p), "con due reparti si sceglie il reparto"); await tocca(p, '[data-action="enter"]'); di(await casa(p), "e poi si vede la casa"); await ctx.close(); }
  { const { p, ctx } = await apri(br, base, 375, "artigiano", { hash: "#preventivi" }); await B.aspetta(p, 2000); di(await sez(p) === "preventivi" && !await casa(p), "il link diretto #preventivi comanda lui"); await ctx.close(); }
  for (const g of ["gest_clienti", "gest_preventivi"]) { const { p, mio, ctx } = await apri(br, base, 375, "artigiano", { guasto: { t: g, n: 1 } }); await tocca(p, '[data-casa="prev"]'); await p.fill("#cs-chi", "PROVA"); await tocca(p, '[data-casa="avanti"]'); await p.fill("#cs-lav", "Muro"); await tocca(p, '[data-casa="avanti"]'); await p.fill("#cs-eur", "100"); await tocca(p, '[data-casa="avanti"]'); await tocca(p, '[data-casa="salva"]'); await B.aspetta(p, 1000);
    di(/4 di 4/.test(await testo(p)) && await p.locator('[data-casa="salva"]').isEnabled(), g + " guasto: si resta lì e si può riprovare"); await tocca(p, '[data-casa="salva"]'); await B.aspetta(p, 1500); const n = x => mio.scritti.filter(s => s[0] === x).length; di(n("gest_clienti") === 1 && n("gest_preventivi") === 1, g + " guasto: al secondo giro uno e uno (" + n("gest_clienti") + "," + n("gest_preventivi") + ")"); await ctx.close(); }
  { const { p, st, ctx } = await apri(br, base, 375, "artigiano", { pieno: true }); st.rete = false; await p.evaluate(() => document.querySelector('nav.tabs button[data-tab="riepilogo"]').click()); await p.evaluate(() => casaMostra()); await B.aspetta(p, 12000); di(/Non riesco a leggere/.test(await testo(p)), "senza rete lo dice"); await ctx.close(); }
  console.log("· i pulsanti in alto");
  /* 25 dic 2026 — aprendo da «Le tue cose», dalla ricerca o dal Riepilogo ci sono gli STESSI pulsanti della sezione */
  for (const [tipo, W] of [["impresa", 1440], ["artigiano", 375], ["professionista", 1440], ["professionista", 375]]) for (const [o, tab, az, primo, tipoR] of [["o-prev", "preventivi", "edit-prev", "prev-invia", "prev"], ["o-fatt", "fatture", "edit-fatt", "fatt-stato", "fatt"], ["o-lav", "lavori", "edit-job", "stato-supa", "lav"]]) {
    const k = tipo + " " + W + " " + o, { p, mio, ctx } = await apri(br, base, W, tipo, { pieno: true });
    const testa = () => p.evaluate(() => [...document.querySelectorAll("#sheet .sh-head-az button")].map(b => b.textContent.trim() + "|" + b.dataset.action + "|" + b.dataset.id).join("\n"));
    const chiudi = async () => { await p.evaluate(() => closeSheet()); await B.aspetta(p, 900); };
    const id = await p.locator('#casa [data-casa="' + o + '"]').first().getAttribute("data-id");
    await tocca(p, '#casa [data-casa="' + o + '"]'); await B.aspetta(p, 900); const A = await testa(); if (W < 800) { const m = await p.evaluate(B.misura); di(m.scorre <= 2 && !m.fuori.length && !m.piccole.length, k + ": esce dallo schermo o scritte piccole " + m.fuori.concat(m.piccole).slice(0, 3)); }
    di(A.split("\n")[0].includes(primo) && (o === "o-lav" || A.includes(id)), k + ": mancano i pulsanti in alto"); await chiudi();
    if (tipoR !== "lav") { await p.evaluate(([t, i]) => window.apriCosa(t, i), [tipoR, id]); await B.aspetta(p, 1500); di(await testa() === A, k + ": dalla ricerca i pulsanti sono altri"); await chiudi(); }
    if (o === "o-lav") { await tocca(p, '#casa [data-casa="o-lav"]'); await B.aspetta(p, 700); await p.evaluate(() => document.querySelector('#sheet [data-action="chat-lavoro"]').click()); await B.aspetta(p, 900); di(await p.evaluate(() => document.getElementById("overlay").classList.contains("open") && !!document.getElementById("ch-gest")), k + ": «Messaggi del lavoro» non resta aperto"); await chiudi(); }
    if (o === "o-prev") { /* segnato rifiutato da qui: sparisce da «Le tue cose», e riaperto non dice piu' «Segna inviato» */
      const n = mio.scritti.length; await tocca(p, '#casa [data-casa="o-prev"][data-id="' + id + '"]'); await B.aspetta(p, 700); await p.evaluate(() => document.querySelector('#sheet [data-action="prev-stato"][data-v="inviato"]').click()); await B.aspetta(p, 1800);
      di(mio.scritti.length > n && /In attesa/.test(await p.locator('#casa [data-id="' + id + '"]').innerText()), k + ": segnato inviato, l'elenco resta vecchio");
      await tocca(p, '#casa [data-casa="o-prev"][data-id="' + id + '"]'); await B.aspetta(p, 900); const C = await testa(); di(!/Segna inviato/.test(C) && /prev-to-lavoro/.test(C), k + ": riaperto ha i pulsanti di prima"); await chiudi(); }
    const D = o === "o-prev" ? null : A;
    await p.evaluate(t => document.querySelector('nav.tabs button[data-tab="' + t + '"]').click(), tab); await B.aspetta(p, 1500); await p.locator('section.active [data-action="' + az + '"][data-id="' + id + '"]').first().click(); await B.aspetta(p, 900);
    if (D) di(await testa() === D, k + ": nella sezione i pulsanti sono altri"); else di((await testa()).includes(primo), k + ": nella sezione mancano"); await chiudi();
    const err = (await p.evaluate(() => window.__bancoErr)).filter(x => !/Failed to fetch|NetworkError/.test(x)); di(!err.length, k + ": errori " + err.slice(0, 3)); await ctx.close();
  }
  console.log("· forfettario");
  for (const tipo of ["artigiano", "professionista"]) for (const reg of ["RF19", "RF01"]) {
    const { p, mio, ctx } = await apri(br, base, 375, tipo, { azienda: [{ user_id: B.UID, regime_fiscale: reg }] }), f = reg === "RF19", S = tipo === "professionista";
    await tocca(p, '[data-casa="prev"]'); await p.fill("#cs-chi", "PROVA CONTROLLORE"); await tocca(p, '[data-casa="avanti"]'); await p.fill("#cs-lav", "Muro"); await tocca(p, '[data-casa="avanti"]');
    const t3 = await testo(p);
    if (S) di(f ? !/IVA/.test(t3) : /IVA/.test(t3), tipo + " " + reg + " passo 3: " + t3.replace(/\n/g, " "));
    else di(f ? /Senza IVA/.test(t3) && !/esclusa/.test(t3) : /IVA esclusa/.test(t3), tipo + " " + reg + " passo 3: " + t3.replace(/\n/g, " "));
    await p.fill("#cs-eur", "1000"); await tocca(p, '[data-casa="avanti"]');
    const t4 = await testo(p); if (!S) di(f ? /Senza IVA/.test(t4) && !/esclusa|Aggiungi IVA/.test(t4) : /IVA esclusa/.test(t4), tipo + " " + reg + " passo 4: " + t4.replace(/\n/g, " "));
    if (FOTO) await p.screenshot({ path: FOTO + "/regime-" + tipo + "-" + reg + ".png" });
    await tocca(p, '[data-casa="salva"]'); await B.aspetta(p, 1500);
    const pr = mio.scritti.filter(x => x[0] === "gest_preventivi")[0];
    if (S) di(pr && +pr[1].iva_perc === (f ? 0 : 22), tipo + " " + reg + ": IVA salvata " + (pr && pr[1].iva_perc));
    await ctx.close();
  }
  await br.close(); srv.close();
  console.log("\nBANCO DELLA CASA: " + ok + " prove a posto, " + no.length + " difetti" + (no.length ? ":\n" + no.map(x => "  ✗ " + x).join("\n") : "")); process.exit(no.length ? 1 : 0);
})().catch(e => { console.error("Il banco si è rotto:", e); process.exit(2); });
