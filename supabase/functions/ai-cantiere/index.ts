// =====================================================================
// TrovaImpresa — Edge Function «ai-cantiere» (26 settembre 2026)
//
// Le quattro idee prese dai gestionali stranieri (Plancraft, Jobber,
// Buildertrend) che hanno bisogno dell'AI:
//   1. dati_fattura_fornitore  — la FOTO (o il PDF) della fattura del
//                                fornitore diventa le caselle del modulo
//   3. resoconto_cliente       — il messaggio della settimana al cliente
//   4. scrivi_meglio           — un messaggio scritto di corsa diventa
//                                gentile e professionale
//   5. spiega_lettera          — (27 set) la foto di una lettera del Fisco
//                                spiegata semplice — js/gest-fisco-ai.js
//                                (13 dic: + "titolo" e "vuole", corti, per
//                                la segretaria n. 4 in js/gest-segretaria.js)
//   6. domanda_fisco           — (27 set) le domande su tasse e soldi
//      Le regole 2026 sono nella costante REGOLE di istruzioni.mjs: quando cambiano, si
//      cambiano li' (e in js/gest-fisco-tasse.js).
//
// ⛔ PERCHE' UNA FUNZIONE NUOVA E NON DENTRO «ai-generate».
// ai-generate regge preventivi, lavori, clienti, rapportini e l'assistente:
// riscriverla per aggiungere le foto voleva dire rimettere in gioco tutto
// quello che funziona. Qui c'e' SOLO il nuovo. I crediti sono gli stessi
// (stesse funzioni SQL: consume_ai_credit, settle_ai_usage,
// refund_ai_credit), quindi per chi la usa non cambia niente.
//
// ⛔ L'AI NON SCRIVE MAI NEL DATABASE. Risponde, e il gestionale riempie il
// modulo: chi lavora controlla e salva lui. Come in ai-generate.
// =====================================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
// Le istruzioni e le REGOLE stanno in istruzioni.mjs (21 dic 2026): le usa anche il controllo del lunedi'.
import { corpoAI, FEATURES, testoAI, testoImpronta } from "./istruzioni.mjs";

const SUPABASE_URL      = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY  = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY")!;

const PREZZO_INPUT_EUR_PER_MTOK  = 0.092;
const PREZZO_OUTPUT_EUR_PER_MTOK = 0.46;

// ⚠️ ~5 MB di file. Il telefono la foto la rimpicciolisce prima di mandarla
// (1600 px sul lato lungo, ~300 KB): questo tetto lo tocca solo un PDF grosso.
const MAX_BASE64 = 7_000_000;
const TIPI_FILE: Record<string, "image" | "document"> = {
  "image/jpeg": "image", "image/png": "image", "image/webp": "image",
  "application/pdf": "document",
};

function oggiARoma(): string {
  try { return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" }); }
  catch (_) { return new Date().toISOString().slice(0, 10); }
}

const CORS = {
  "Access-Control-Allow-Origin":  "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

  // GET: solo l'impronta delle istruzioni online (niente segreti). La legge il controllo del lunedi'.
  if (req.method === "GET") {
    const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(testoImpronta()));
    return json({ impronta: [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("") });
  }

  try {
    // ---- 1. chi sei ------------------------------------------------
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Non autenticato" }, 401);
    const userClient = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) return json({ error: "Sessione non valida" }, 401);
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

    // ---- 2. cosa chiedi ---------------------------------------------
    const corpo = await req.json().catch(() => ({}));
    const feature = corpo.feature;
    const input = corpo.input;
    const file = corpo.file;
    const conf = (FEATURES as Record<string, { costo: number; maxTokens: number; conFile: boolean; json: boolean; system: string }>)[feature];
    if (!conf) return json({ error: "Funzione AI non riconosciuta" }, 400);
    if (typeof input !== "string" || input.trim().length < 3) return json({ error: "Scrivi qualcosa in più, e riprovo." }, 400);
    if (input.length > 8000) return json({ error: "Il testo è troppo lungo (massimo 8000 caratteri)." }, 400);

    let blocco: Record<string, unknown> | null = null;
    if (conf.conFile) {
      if (!file || typeof file.dati !== "string" || !TIPI_FILE[file.tipo]) {
        return json({ error: "Manca la foto, oppure il file non è una foto o un PDF." }, 400);
      }
      if (file.dati.length > MAX_BASE64) return json({ error: "Il file è troppo grande: massimo 5 MB." }, 400);
      const genere = TIPI_FILE[file.tipo];
      blocco = { type: genere, source: { type: "base64", media_type: file.tipo, data: file.dati } };
    }

    // ---- 3. il credito, PRIMA dell'AI --------------------------------
    const { data: consumo, error: consumoError } =
      await userClient.rpc("consume_ai_credit", { p_feature: feature, p_cost: conf.costo });
    if (consumoError) { console.error("consumo:", consumoError); return json({ error: "Errore nel controllo crediti" }, 500); }
    if (!consumo.ok) {
      const messaggi: Record<string, string> = {
        plan_without_ai:      "Le funzioni AI non sono incluse nel tuo piano.",
        no_credits:           "Hai esaurito i crediti AI di questo mese.",
        subscription_expired: "Il tuo abbonamento è scaduto.",
        no_account:           "Account non trovato.",
      };
      return json({ error: messaggi[consumo.reason] ?? "Funzione non disponibile", reason: consumo.reason, remaining: consumo.remaining ?? 0 }, 402);
    }
    const logId = consumo.log_id ?? null;

    // ---- 4. l'AI ----------------------------------------------------
    try {
      const aiRes = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "x-api-key": ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
        body: JSON.stringify(corpoAI(feature, input, blocco, oggiARoma())),
      });
      if (!aiRes.ok) throw new Error(`AI ${aiRes.status}: ${(await aiRes.text()).slice(0, 300)}`);
      const aiData = await aiRes.json();
      const testo = testoAI(feature, aiData);

      const inTok = aiData.usage?.input_tokens ?? 0, outTok = aiData.usage?.output_tokens ?? 0;
      const costo = (inTok / 1_000_000) * PREZZO_INPUT_EUR_PER_MTOK + (outTok / 1_000_000) * PREZZO_OUTPUT_EUR_PER_MTOK;
      if (logId) {
        await admin.rpc("settle_ai_usage", { p_log_id: logId, p_input_tokens: inTok, p_output_tokens: outTok, p_cost_eur: Number(costo.toFixed(5)) });
      }
      return json({ ok: true, result: testo, remaining: consumo.remaining });
    } catch (aiError) {
      console.error("Errore AI:", aiError);
      if (logId) await admin.rpc("refund_ai_credit", { p_log_id: logId, p_error: String(aiError).slice(0, 500) });
      return json({ error: "Il servizio AI non ha risposto. Il credito è stato rimborsato, riprova." }, 502);
    }
  } catch (e) {
    console.error("Errore generale:", e);
    return json({ error: "Errore interno" }, 500);
  }
});
