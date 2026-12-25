/* =====================================================================
   4 dic 2026 — «IL TUO SITO WEB» NEI PANNELLI (impresa, artigiano, professionisti)

   Il servizio a pagamento: l'impresa risponde a 13 domande e il sito si
   disegna da solo (sito.html). Questo file aggiunge ai pannelli:
     - la VETRINA GRANDE «Il tuo sito web» (sopra «Gestisci il tuo profilo pubblico»)
     - la sezione #sec-sito-web con il questionario a sinistra e «Come viene» a destra
   Grafica approvata da Alex il 4 dic 2026 (foto dell'anteprima).

   Salva in `siti_imprese` (una riga per impresa). Lo STATO (bozza/attivo/
   sospeso) qui si legge soltanto: lo scrive il webhook di Stripe.
   Pagamento: netlify/functions/crea-checkout-sito.js.
   Usa `sb` e `impresaCorrente` del pannello (arrivano DOPO l'avvio: si
   leggono al clic, non al caricamento).
   ===================================================================== */
(function () {
  'use strict';
  var esc = function (t) { return window.sitoEsc(t); };
  var IC_WEB = '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/><path d="M2 8h20"/>';
  var ic = function (d, solo) {
    return '<svg class="ti-ic' + (solo ? ' ti-ic-solo' : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  };

  /* 11 dic 2026 — idea 4: «Scrivimelo tu» sotto i campi di testo. L'AI scrive SOLO
     la proposta: il testo entra nel campo solo con «Usa questo», e si salva col Salva. */
  var IC_AI = '<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 3v4"/><path d="M21 5h-4"/>';
  var aiBtn = function (c) {
    return '<div class="sw-ai-riga"><button type="button" class="sw-ai" data-ai="' + c + '">' + ic(IC_AI) + '<span>Scrivimelo tu</span></button></div><div class="sw-ai-box" hidden></div>';
  };

  var S = {             /* lo stato del questionario */
    riga: null, piano: 'star', periodo: 'mese', indirizzo: '', frase: '', lavori: [], pagine: {}, pagineChiave: '', colore: 'blu', carattere: 'moderno', testata: '', sezioni: null, rit: {},
    foto: [], fotoDisponibili: [], offerte: [], documenti: [], wa: { on: true, numero: '' }, tel: { on: true, numero: '' },
    email: { on: false }, emailImpresa: '', chi: '', fb: '', ig: '', liberoTimer: null, libero: true, caricato: false,
    logo: { modello: 0, scritta: '', sotto: '', icona: 'martello' },   /* solo TrovaImpresa Studio Web (js/sito-logo.js) */
    qr: { url: '', png: '' }
  };

  /* ------------------------------------------------------------ stile */
  var tuttiColori = false;   /* «Vedi tutti i colori» aperto? */
  var CSS = '' +
  '#sec-sito-web .sw-duo{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(420px,1fr);gap:26px;align-items:start}' +
  '#sec-sito-web .sw-domande{display:flex;flex-direction:column;gap:18px}' +
  '#sec-sito-web .sw-d{background:#fff;border-radius:16px;padding:24px 26px;box-shadow:0 12px 32px rgba(10,42,77,.08);border-top:4px solid #0066ff}' +
  '#sec-sito-web .sw-d-tit{display:flex;align-items:center;gap:12px;font-size:20px;font-weight:800;color:#0a2a4d;margin:0 0 16px;flex-wrap:wrap}' +
  '#sec-sito-web .sw-n{flex:0 0 36px;width:36px;height:36px;border-radius:50%;background:#0066ff;color:#fff;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:800}' +
  '#sec-sito-web .sw-facolt{font-size:14px;font-weight:700;color:#5f6b7a;background:#eef1f5;border-radius:999px;padding:3px 10px}' +
  '#sec-sito-web input[type=text],#sec-sito-web input[type=tel],#sec-sito-web textarea{width:100%;box-sizing:border-box;font:inherit;font-size:17px;padding:13px 15px;border:1.5px solid #d6dde7;border-radius:12px;background:#fff;color:#1a1a1a}' +
  '#sec-sito-web textarea{min-height:86px;resize:vertical}' +
  '#sec-sito-web .sw-piani{display:grid;grid-template-columns:1fr 1fr;gap:16px}#sec-sito-web .sw-piani.uno{grid-template-columns:1fr}#sec-sito-web .sw-piani.uno .sw-piano{cursor:default}' +
  '#sec-sito-web .sw-piano{border:2px solid #d6dde7;border-radius:16px;padding:20px;cursor:pointer;position:relative;background:#fff}' +
  '#sec-sito-web .sw-piano.on{border-color:#0066ff;background:#f2f7ff;box-shadow:0 0 0 3px rgba(0,102,255,.15)}' +
  '#sec-sito-web .sw-piano-nome{font-size:22px;font-weight:800;color:#0a2a4d}' +
  '#sec-sito-web .sw-prezzo{font-size:30px;font-weight:800;color:#0066ff;margin:6px 0 2px}' +
  '#sec-sito-web .sw-prezzo small{font-size:16px;color:#3f4652;font-weight:700}' +
  '#sec-sito-web .sw-anno{font-size:15px;color:#3f4652;font-weight:600}' +
  '#sec-sito-web .sw-piano ul{margin:12px 0 0;padding:0;list-style:none;font-size:16px;color:#1a1a1a;line-height:1.7}' +
  '#sec-sito-web .sw-piano li::before{content:"\\2713  ";color:#0066ff;font-weight:800}' +
  '#sec-sito-web .sw-regalo{position:absolute;top:-13px;left:16px;background:#e8733a;color:#fff;font-size:14px;font-weight:800;border-radius:999px;padding:4px 12px}' +
  '#sec-sito-web .sw-periodo{display:flex;gap:10px;margin-top:16px;flex-wrap:wrap}' +
  '#sec-sito-web .sw-periodo button{font:inherit;font-size:16px;font-weight:700;color:#0a2a4d;background:#fff;border:1.5px solid #cfd8e3;border-radius:999px;padding:10px 18px;cursor:pointer}' +
  '#sec-sito-web .sw-periodo button.on{background:#0a2a4d;border-color:#0a2a4d;color:#fff}' +
  '#sec-sito-web .sw-indirizzo{display:flex;align-items:center;border:1.5px solid #d6dde7;border-radius:12px;overflow:hidden}' +
  '#sec-sito-web .sw-indirizzo input{border:none !important;border-radius:0 !important}' +
  '#sec-sito-web .sw-indirizzo span{padding:0 15px;font-size:17px;font-weight:700;color:#3f4652;background:#f3f5f8;align-self:stretch;display:flex;align-items:center;white-space:nowrap}' +
  '#sec-sito-web .sw-libero{margin-top:10px;font-size:15px;font-weight:700;color:#0a7a3a}' +
  '#sec-sito-web .sw-libero.no{color:#c0392b}' +
  '#sec-sito-web .sw-chip{display:flex;flex-wrap:wrap;gap:10px}' +
  '#sec-sito-web .sw-chip button{font:inherit;font-size:16px;font-weight:700;color:#0a2a4d;background:#fff;border:1.5px solid #cfd8e3;border-radius:999px;padding:10px 16px;cursor:pointer}' +
  '#sec-sito-web .sw-chip button.on{background:#0066ff;border-color:#0066ff;color:#fff}' +
  '#sec-sito-web .sw-altro{display:flex;gap:10px;margin-top:12px}' +
  '#sec-sito-web .sw-altro button{font:inherit;font-size:16px;font-weight:800;color:#0066ff;background:#fff;border:2px solid #0066ff;border-radius:12px;padding:0 18px;cursor:pointer;white-space:nowrap}' +
  /* 6 dic 2026 sera: una pagina per ogni lavoro (siti_imprese.pagine) */
  '#sec-sito-web .sw-pag-nota{font-size:15px;color:#3f4652;margin:-4px 0 12px}' +
  '#sec-sito-web .sw-pag{border:1.5px solid #d6dde7;border-radius:14px;margin:0 0 10px;background:#fbfcfe}' +
  '#sec-sito-web .sw-pag summary{display:flex;align-items:center;gap:12px;padding:14px 16px;cursor:pointer;font-size:17px;font-weight:800;color:#0a2a4d;list-style:none}' +
  '#sec-sito-web .sw-pag summary::-webkit-details-marker{display:none}' +
  '#sec-sito-web .sw-pag summary::after{content:"›";margin-left:auto;font-size:24px;line-height:1;color:#5f6b7a;transition:transform .15s}' +
  '#sec-sito-web .sw-pag[open] summary::after{transform:rotate(90deg)}' +
  '#sec-sito-web .sw-pag-st{font-size:14px;font-weight:800;border-radius:999px;padding:4px 11px;background:#eef1f5;color:#5f6b7a}' +
  '#sec-sito-web .sw-pag-st.on{background:#e3f6ea;color:#17703a}' +
  '#sec-sito-web .sw-pag-in{padding:2px 16px 16px}' +
  '#sec-sito-web .sw-pag-in label{display:block;font-size:15px;font-weight:800;color:#0a2a4d;margin:12px 0 6px}' +
  '#sec-sito-web .sw-pag-conta{font-size:14px;font-weight:700;color:#5f6b7a;margin-top:5px}' +
  '#sec-sito-web .sw-pag-conta.ok{color:#17703a}' +
  '#sec-sito-web .sw-pag-foto{display:grid;grid-template-columns:repeat(auto-fill,minmax(72px,1fr));gap:8px}' +
  '#sec-sito-web .sw-pag-foto div{aspect-ratio:1;border-radius:10px;background:#eef1f5 center/cover;cursor:pointer;border:3px solid transparent;position:relative}' +
  '#sec-sito-web .sw-pag-foto div.on{border-color:#0066ff}' +
  '#sec-sito-web .sw-pag-foto div.on::after{content:"✓";position:absolute;top:4px;right:4px;width:22px;height:22px;border-radius:50%;background:#0066ff;color:#fff;font-size:14px;font-weight:800;display:flex;align-items:center;justify-content:center}' +
  /* 12 dic 2026: i REPARTI (prezzo «da», giorni, recensione scelta, ordine) */
  '#sec-sito-web .sw-pag summary::after{margin-left:2px}' +
  '#sec-sito-web .sw-rep-n{flex:0 0 auto;width:30px;height:30px;border-radius:50%;background:#0a2a4d;color:#fff;font-size:15px;font-weight:800;display:flex;align-items:center;justify-content:center}' +
  '#sec-sito-web .sw-rep-nome{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
  '#sec-sito-web .sw-rep-su{display:flex;gap:6px;margin-left:auto}' +
  '#sec-sito-web .sw-rep-su button{width:38px;height:38px;border-radius:10px;border:1.5px solid #cfd8e3;background:#fff;color:#0a2a4d;font:inherit;font-size:18px;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center}' +
  '#sec-sito-web .sw-rep-su button:disabled{opacity:.35;cursor:default}' +
  '#sec-sito-web .sw-pag summary .sw-rep-su+.sw-pag-st{margin-left:0}' +
  '#sec-sito-web .sw-rep-due{display:grid;grid-template-columns:1fr 1fr;gap:14px}' +
  '#sec-sito-web .sw-rep-campo{display:flex;align-items:center;border:1.5px solid #d6dde7;border-radius:12px;overflow:hidden;background:#fff}' +
  '#sec-sito-web .sw-rep-campo input{border:none !important;border-radius:0 !important;min-width:0}' +
  '#sec-sito-web .sw-rep-campo span{padding:0 14px;font-size:17px;font-weight:700;color:#3f4652;background:#f3f5f8;align-self:stretch;display:flex;align-items:center;white-space:nowrap}' +
  '#sec-sito-web .sw-rec{display:flex;flex-direction:column;gap:8px}' +
  '#sec-sito-web .sw-rec button{text-align:left;font:inherit;font-size:16px;color:#0a2a4d;background:#fff;border:1.5px solid #d6dde7;border-radius:12px;padding:12px 14px;cursor:pointer}' +
  '#sec-sito-web .sw-rec button.on{border:2px solid #0066ff;background:#f4f8ff}' +
  '#sec-sito-web .sw-rec b{display:block;font-size:16px;margin-bottom:3px}' +
  '#sec-sito-web .sw-rec small{display:block;font-size:15px;color:#3f4652;line-height:1.4}' +
  '#sec-sito-web .sw-rec-st{display:inline-flex;gap:1px;margin-left:6px;vertical-align:-2px}' +
  '#sec-sito-web .sw-rec-vuoto{font-size:15px;color:#5f6b7a}' +
  '#sec-sito-web .sw-rep-togli{display:block;margin:16px 0 0 auto;background:none;border:0;color:#c62828;font:inherit;font-size:15px;font-weight:800;cursor:pointer;padding:6px 4px}' +
  /* 6 dic 2026 notte: prima e dopo, dentro ogni lavoro */
  '#sec-sito-web .sw-pd-lista{display:flex;flex-direction:column;gap:12px}' +
  '#sec-sito-web .sw-pd{border:1.5px solid #d6dde7;border-radius:14px;background:#fff;padding:14px}' +
  '#sec-sito-web .sw-pd-foto{display:grid;grid-template-columns:1fr 1fr;gap:10px}' +
  '#sec-sito-web .sw-pag-in label.sw-pd-f{position:relative;aspect-ratio:4/3;border-radius:12px;background:#eef1f5 center/cover no-repeat;border:2px dashed #b9c4d2;display:flex;align-items:center;justify-content:center;text-align:center;padding:8px;font-size:16px;font-weight:800;color:#0a2a4d;cursor:pointer;margin:0}' +
  '#sec-sito-web .sw-pag-in label.sw-pd-f.pieno{border:2px solid transparent}' +
  '#sec-sito-web .sw-pd-f input{display:none}' +
  '#sec-sito-web .sw-pd-f span{position:absolute;top:8px;left:8px;background:rgba(10,10,10,.65);color:#fff;font-size:14px;font-weight:800;padding:3px 10px;border-radius:30px}' +
  '#sec-sito-web .sw-pd-f.d span{background:#0066ff}' +
  '#sec-sito-web .sw-pd-giu{display:flex;justify-content:flex-end;margin-top:10px}' +
  '#sec-sito-web .sw-pd-togli{background:none;border:0;color:#c62828;font:inherit;font-size:15px;font-weight:800;cursor:pointer;padding:6px 4px}' +
  '#sec-sito-web .sw-pd-add{width:100%;margin-top:12px;padding:14px;border:2px dashed #0066ff;border-radius:12px;background:#f4f8ff;color:#0066ff;font:inherit;font-size:17px;font-weight:800;cursor:pointer}' +
  '#sec-sito-web .sw-conta{margin-top:10px;font-size:15px;font-weight:700;color:#3f4652}' +
  '#sec-sito-web .sw-colori{display:grid;grid-template-columns:repeat(8,1fr);gap:12px}#sec-sito-web .sw-colori.sei{grid-template-columns:repeat(6,1fr)}' +
  '#sec-sito-web .sw-colori.pochi button:nth-child(n+9),#sec-sito-web .sw-colori.sei.pochi button:nth-child(n+7){display:none}' +
  '#sec-sito-web .sw-tutti{display:block;margin:16px auto 4px;min-height:48px;font:inherit;font-size:17px;font-weight:800;color:#0066ff;background:#fff;border:2px solid #0066ff;border-radius:12px;padding:10px 26px;cursor:pointer}#sec-sito-web .sw-tutti:hover{background:#0066ff;color:#fff}' +
  /* 11 dic 2026 (idea 2): «Com'e' la tua impresa?» sopra i colori */
  '#sec-sito-web .sw-stili{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:6px}' +
  '#sec-sito-web .sw-stili button{border:2px solid #d6dde7;border-radius:14px;padding:8px 8px 12px;cursor:pointer;background:#fff;font:inherit;font-size:17px;font-weight:800;color:#0a2a4d;text-align:center}' +
  '#sec-sito-web .sw-stili button.on{border-color:#0066ff;box-shadow:0 0 0 3px rgba(0,102,255,.2)}' +
  '#sec-sito-web .sw-st{height:112px;border-radius:9px;margin-bottom:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:0 8px}' +
  '#sec-sito-web .sw-st b{font-size:30px;line-height:1.1;color:#fff;font-synthesis:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}' +
  '#sec-sito-web .sw-st span{font-size:14px;font-weight:800;padding:6px 14px;border-radius:8px}' +
  /* 6 dic 2026: la scrittura (dentro la domanda 5) */
  /* 11 dic 2026 — idea 4 «Testi aiutati»: pulsante «Scrivimelo tu» e proposta sotto il campo */
  '#sec-sito-web .sw-ai-riga{display:flex;justify-content:flex-end;margin-top:10px}' +
  '#sec-sito-web .sw-ai{font:inherit;font-size:16px;font-weight:800;color:#7b1fa2;background:#fff;border:2px solid #7b1fa2;border-radius:12px;padding:9px 16px;cursor:pointer;display:inline-flex;align-items:center;gap:8px;white-space:nowrap}' +
  '#sec-sito-web .sw-ai .ti-ic{width:20px;height:20px;flex:0 0 20px}' +
  '#sec-sito-web .sw-ai:disabled{opacity:.6;cursor:wait}' +
  '#sec-sito-web .sw-ai-box{margin-top:12px;background:#f7f0fb;border:2px solid #e3cdef;border-radius:14px;padding:16px 18px}' +
  '#sec-sito-web .sw-ai-box[hidden]{display:none}' +
  '#sec-sito-web .sw-ai-tit{font-size:15px;font-weight:800;color:#7b1fa2;margin-bottom:8px}' +
  '#sec-sito-web .sw-ai-testo{font-size:17px;line-height:1.5;color:#1a1a1a;white-space:pre-wrap}' +
  '#sec-sito-web ul.sw-ai-testo{white-space:normal;margin:0;padding-left:24px;list-style:disc}' +
  '#sec-sito-web ul.sw-ai-testo li{margin:6px 0;padding-left:2px}' +
  '#sec-sito-web .sw-ai-ko{font-size:16px;color:#b3261e;font-weight:700}' +
  '#sec-sito-web .sw-ai-bot{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}' +
  '#sec-sito-web .sw-ai-bot button{font:inherit;font-size:16px;font-weight:800;border-radius:12px;padding:10px 16px;cursor:pointer;border:2px solid #7b1fa2;background:#fff;color:#7b1fa2}' +
  '#sec-sito-web .sw-ai-bot button.si{background:#7b1fa2;color:#fff}' +
  '#sec-sito-web .sw-ai-bot button.no{border-color:#cfd8e3;color:#5f6b7a}' +
  '#sec-sito-web .sw-indietro{margin-left:auto;font:inherit;font-size:16px;font-weight:800;color:#0066ff;background:#fff;border:2px solid #0066ff;border-radius:12px;padding:9px 16px;cursor:pointer;display:inline-flex;align-items:center;gap:8px}' +
  '#sec-sito-web .sw-indietro svg{width:20px;height:20px}' +
  '#sec-sito-web .sw-sotto{font-size:17px;font-weight:800;color:#0a2a4d;margin:22px 0 10px}' +
  '#sec-sito-web .sw-car{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}' +
  /* 7 dic 2026 (funzione 5): «Il tuo colore» sotto i 16 */
  '#sec-sito-web .sw-mio{display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin-top:12px;border:2px solid #d6dde7;border-radius:14px;padding:12px 16px;background:#fff}' +
  '#sec-sito-web .sw-mio.on{border-color:#0066ff;box-shadow:0 0 0 3px rgba(0,102,255,.2)}' +
  '#sec-sito-web .sw-mio-tit{font-size:17px;font-weight:800;color:#0a2a4d;margin-right:auto}' +
  '#sec-sito-web .sw-mio label{display:flex;align-items:center;gap:10px;font-size:16px;font-weight:700;color:#3f4652;cursor:pointer}' +
  '#sec-sito-web .sw-mio input[type=color]{width:56px;height:44px;border:1.5px solid #cfd8e3;border-radius:10px;padding:3px;background:#fff;cursor:pointer}' +
  '#sec-sito-web .sw-mio-nota{flex:1 1 100%;font-size:15px;font-weight:700;color:#8a5a00}' +
  '#sec-sito-web .sw-rs.ang{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:12px;align-items:stretch;justify-content:stretch;background:#fff}' +
  '#sec-sito-web .sw-rs.ang b{background:#f3f5f8;border:1.5px solid #d6dde7;border-top:4px solid var(--tc2)}' +
  '#sec-sito-web .sw-car button{border:2px solid #d6dde7;border-radius:14px;padding:14px 10px;cursor:pointer;background:#fff;font:inherit;font-size:15px;font-weight:700;color:#3f4652}' +
  '#sec-sito-web .sw-car button.on{border-color:#0066ff;box-shadow:0 0 0 3px rgba(0,102,255,.2)}' +
  '#sec-sito-web .sw-car b{display:block;font-size:30px;color:#0a2a4d;margin-bottom:6px;line-height:1.1;font-synthesis:none}' +
  '#sec-sito-web .sw-testate{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}' +
  '#sec-sito-web .sw-testate button{border:2px solid #d6dde7;border-radius:14px;padding:8px 8px 10px;cursor:pointer;background:#fff;font:inherit;font-size:15px;font-weight:700;color:#3f4652;text-align:center}' +
  '#sec-sito-web .sw-testate button.on{border-color:#0066ff;box-shadow:0 0 0 3px rgba(0,102,255,.2)}' +
  '#sec-sito-web .sw-ts{position:relative;height:104px;border-radius:9px;margin-bottom:8px;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:var(--tc1) center/cover no-repeat}' +
  '#sec-sito-web .sw-ts i{display:block;border-radius:99px;background:#fff;height:6px;position:relative}' +
  '#sec-sito-web .sw-ts .o{width:26px;height:26px;border-radius:50%;background:var(--tc2)}' +
  '#sec-sito-web .sw-ts .b{width:34px;height:12px;border-radius:4px;background:var(--tc2)}' +
  '#sec-sito-web .sw-ts.colore{background-image:linear-gradient(rgba(255,255,255,.1) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.1) 1px,transparent 1px);background-size:12px 12px;background-repeat:repeat}' +
  '#sec-sito-web .sw-ts.foto::before{content:"";position:absolute;inset:0;background:color-mix(in srgb,var(--tc1) 72%,transparent)}' +
  '#sec-sito-web .sw-ts.foto>*{position:relative}' +
  '#sec-sito-web .sw-ts.meta{display:grid;grid-template-columns:55% 45%;gap:0;background:none;align-items:stretch;justify-content:stretch}' +
  '#sec-sito-web .sw-ts.meta>div{background:var(--tc1);display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:6px;padding-left:10px}' +
  '#sec-sito-web .sw-ts.meta>span{display:block;background:#c9d1db center/cover no-repeat}' +
  '#sec-sito-web .sw-ts.logo{background:#f6f8fb;border:1px solid #e3e8ef}' +
  '#sec-sito-web .sw-ts.logo .q{width:34px;height:34px;border-radius:9px;background:var(--tc1);position:relative}' +
  '#sec-sito-web .sw-ts.logo .q::after{content:"";position:absolute;right:3px;bottom:3px;width:11px;height:11px;border-radius:3px;background:var(--tc2)}' +
  '#sec-sito-web .sw-ts.logo i{background:var(--tc1)}' +
  '#sec-sito-web .sw-m-head.st-foto{position:relative;background-size:cover;background-position:center}' +
  '#sec-sito-web .sw-m-head.st-foto::before{content:"";position:absolute;inset:0;background:color-mix(in srgb,var(--c1) 72%,transparent)}' +
  '#sec-sito-web .sw-m-head.st-foto>*{position:relative}' +
  '#sec-sito-web .sw-m-head.st-meta{display:grid;grid-template-columns:55% 45%;padding:0!important;text-align:left;background-image:none}' +
  '#sec-sito-web .sw-m-head.st-meta .sw-m-testo{padding:40px 22px;background-color:var(--c1);background-image:linear-gradient(rgba(255,255,255,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.07) 1px,transparent 1px);background-size:22px 22px}' +
  '#sec-sito-web .sw-m-head.st-meta .sw-m-lato{background:#c9d1db center/cover no-repeat;min-height:100%}' +
  '#sec-sito-web .sw-m-head.st-meta .sw-m-tondo{margin-left:0}' +
  '#sec-sito-web .sw-m-head.st-meta .sw-m-frase{margin-left:0}' +
  '#sec-sito-web .sw-m-head.st-meta .sw-m-btn{justify-content:flex-start}' +
  '#sec-sito-web .sw-m-head.st-logo{background:#f6f8fb;color:var(--c1);border-bottom:1px solid #e3e8ef}' +
  '#sec-sito-web .sw-m-head.st-logo .sw-m-frase{color:#2b2f36}' +
  '#sec-sito-web .sw-m-head.st-logo .sw-m-btn span.ch{border:2px solid var(--c1)}' +
  '#sec-sito-web .sw-m-head.st-logo .sw-m-tondo.lg{background:transparent;padding:0;border:0}' +
  '#sec-sito-web .sw-m-head.st-logo .sw-m-tondo.lg~.sw-m-nome{display:none}' +
  '#sec-sito-web .sw-m-head.st-logo .sw-m-tondo.lg svg{height:96px}' +
  /* 6 dic 2026 (gradino 3): le parti del sito, una riga intera per parte */
  '#sec-sito-web .sw-sezioni{display:grid;gap:10px}' +
  '#sec-sito-web .sw-sez{display:flex;align-items:center;gap:10px;border:1.5px solid #d6dde7;border-radius:12px;padding:8px 10px 8px 15px;background:#fff;min-height:62px;box-sizing:border-box}' +
  '#sec-sito-web .sw-sez label{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:12px;cursor:pointer;font-size:17px;font-weight:700;color:#1a1a1a}' +
  '#sec-sito-web .sw-sez input[type=checkbox]{width:24px;height:24px;accent-color:#0066ff;flex:0 0 24px;margin:0}' +
  '#sec-sito-web .sw-sez label span{min-width:0}' +
  '#sec-sito-web .sw-sez small{display:block;font-size:15px;font-weight:600;color:#5a6472;margin-top:2px}' +
  '#sec-sito-web .sw-sez:has(input:checked){border-color:#0066ff;background:#f0f6ff}' +
  '#sec-sito-web .sw-sez:not(:has(input:checked)) label>span{color:#6b7380;text-decoration:line-through}' +
  '#sec-sito-web .sw-sez:not(:has(input:checked)) label small{text-decoration:none}' +
  '#sec-sito-web .sw-sez button{flex:0 0 46px;width:46px;height:46px;border-radius:10px;border:1.5px solid #cfd8e3;background:#fff;color:#0a2a4d;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}' +
  '#sec-sito-web .sw-sez button svg{width:24px;height:24px}' +
  '#sec-sito-web .sw-sez button:hover:not([disabled]){border-color:#0066ff;color:#0066ff}' +
  '#sec-sito-web .sw-sez button[disabled]{opacity:.3;cursor:default}' +
  '#sec-sito-web .sw-sez.fissa{background:#f3f5f8;border-style:dashed;color:#3f4652;font-size:17px;font-weight:700}' +
  '#sec-sito-web .sw-sez.fissa svg{width:22px;height:22px;flex:0 0 22px;color:#5f6b7a}' +
  '#sec-sito-web .sw-sez.fissa span{flex:1 1 0;min-width:0}' +
  '#sec-sito-web .sw-sez.fissa em{font-style:normal;font-size:15px;font-weight:700;color:#5f6b7a;white-space:nowrap}' +
  '#sec-sito-web .sw-sez.sposta{animation:swSposta .45s ease}' +
  '@keyframes swSposta{from{background:#fff4d6}}' +
  /* 6 dic 2026 (gradino 4): i ritocchi solo Studio Web (domanda 5) */
  '#sec-sito-web .sw-rit{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}' +
  '#sec-sito-web .sw-rit.due{grid-template-columns:repeat(2,1fr)}' +
  '#sec-sito-web .sw-rit button{border:2px solid #d6dde7;border-radius:14px;padding:8px 8px 10px;cursor:pointer;background:#fff;font:inherit;font-size:15px;font-weight:700;color:#3f4652;text-align:center}' +
  '#sec-sito-web .sw-rit button.on{border-color:#0066ff;box-shadow:0 0 0 3px rgba(0,102,255,.2)}' +
  '#sec-sito-web .sw-rs{height:92px;border-radius:9px;margin-bottom:8px;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;background:#f3f5f8;border:1px solid #e3e8ef;position:relative}' +
  '#sec-sito-web .sw-rs.tema{justify-content:flex-start;gap:6px;padding:0 0 8px;background:#fff}' +
  '#sec-sito-web .sw-rs.tema u{display:block;width:100%;height:16px;background:var(--tc1);margin-bottom:6px}' +
  '#sec-sito-web .sw-rs.tema i{display:block;height:6px;border-radius:99px;background:#c9d1db}' +
  '#sec-sito-web .sw-rs.tema s{display:flex;gap:6px}#sec-sito-web .sw-rs.tema s b{width:30px;height:22px;border-radius:5px;background:#fff;border:1px solid #e3e8ef;border-top:3px solid var(--tc2)}' +
  '#sec-sito-web .sw-rs.tema.scuro{background:color-mix(in srgb,var(--tc1) 20%,#0b0d11);border-color:#0b0d11}' +
  '#sec-sito-web .sw-rs.tema.scuro u{background:color-mix(in srgb,var(--tc1) 30%,#13161c)}' +
  '#sec-sito-web .sw-rs.tema.scuro i{background:rgba(255,255,255,.55)}' +
  '#sec-sito-web .sw-rs.tema.scuro s b{background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.15);border-top-color:var(--tc2)}' +
  '#sec-sito-web .sw-rs em{font-style:normal;background:var(--tc2);color:var(--tt2,#fff);font-size:14px;font-weight:800;padding:9px 16px}' +
  '#sec-sito-web .sw-rs.gal{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;padding:10px}' +
  '#sec-sito-web .sw-rs.gal{grid-template-rows:1fr 1fr;align-items:stretch;justify-content:stretch}' +
  '#sec-sito-web .sw-rs.gal b{background:#c9d1db;border-radius:4px}' +
  '#sec-sito-web .sw-rs.gal.scorri{display:flex;flex-direction:row;justify-content:flex-start;gap:6px;padding:14px 0 14px 10px}' +
  '#sec-sito-web .sw-rs.gal.scorri b{flex:0 0 44%;height:100%}' +
  '#sec-sito-web .sw-rs.gal.scorri .fr{position:absolute;right:6px;top:50%;transform:translateY(-50%);width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center;color:#0a2a4d;font-weight:800;font-size:15px}' +
  /* «Come viene» coi ritocchi */
  '#sec-sito-web .sw-m.pul-tondi .sw-m-btn span,#sec-sito-web .sw-m.pul-tondi .sw-m-prev i.bt{border-radius:999px}' +
  '#sec-sito-web .sw-m.ang-squadrati .sw-m-card div,#sec-sito-web .sw-m.ang-squadrati .sw-m-foto div,#sec-sito-web .sw-m.ang-squadrati .sw-m-rec div,#sec-sito-web .sw-m.ang-squadrati .sw-m-passi div{border-radius:2px}' +
  '#sec-sito-web .sw-m.ang-tondi .sw-m-card div,#sec-sito-web .sw-m.ang-tondi .sw-m-foto div,#sec-sito-web .sw-m.ang-tondi .sw-m-rec div,#sec-sito-web .sw-m.ang-tondi .sw-m-passi div{border-radius:20px}' +
  '#sec-sito-web .sw-m.solo-scritta :is(.sw-m-card div,.sw-m-rec div,.sw-m-passi div){background:transparent;border-color:transparent;box-shadow:none}' +
  '#sec-sito-web .sw-m.solo-scritta .sw-m-btn span{background:transparent;border-color:transparent;color:inherit}' +
  '#sec-sito-web .sw-rs.bor{display:flex;flex-direction:row;align-items:center;justify-content:center;gap:10px;padding:10px;background:#fff}' +
  '#sec-sito-web .sw-rs.bor b{font-size:13px;font-weight:800;color:var(--tc1);background:#fff;border:1.5px solid #d6dde7;border-radius:8px;padding:9px 8px;box-shadow:0 3px 8px rgba(10,42,77,.12)}' +
  '#sec-sito-web .sw-rs.bor em{border-radius:10px}' +
  '#sec-sito-web .sw-rs.bor.scr b{border-color:transparent;box-shadow:none;background:transparent}' +
  '#sec-sito-web .sw-rs.bor.scr em{background:transparent;color:var(--tc1);padding:9px 4px}' +
  /* 25 dic 2026: «Vetro liquido» (body.vetro in sito.html) */
  '#sec-sito-web .sw-rs.bor.vet{background:radial-gradient(70% 90% at 0 10%,color-mix(in srgb,var(--tc1) 75%,#fff),transparent 75%),radial-gradient(70% 90% at 100% 90%,var(--tc2),transparent 75%),#e9eef6}' +
  '#sec-sito-web .sw-rs.bor.vet b{background:linear-gradient(135deg,rgba(255,255,255,.92),rgba(255,255,255,.72));border-color:#fff;border-radius:14px;box-shadow:0 6px 14px rgba(10,42,77,.2)}' +
  '#sec-sito-web .sw-rs.bor.vet em{border-radius:999px}' +
  '#sec-sito-web #sw-rit-bordi{grid-template-columns:repeat(3,minmax(0,1fr))}' +
  '@media(max-width:600px){#sec-sito-web #sw-rit-bordi{gap:8px}#sec-sito-web #sw-rit-bordi button{padding:5px 5px 9px;font-size:14px}#sec-sito-web #sw-rit-bordi .sw-rs{flex-direction:column;gap:6px;padding:6px 2px;height:104px}#sec-sito-web #sw-rit-bordi .sw-rs :is(b,em){padding:7px 9px;font-size:13px}}' +
  '#sec-sito-web .sw-m.vetro .sw-m-sez{background:radial-gradient(50% 70% at 0 20%,color-mix(in srgb,var(--c1) 26%,#fff),transparent 72%),radial-gradient(50% 70% at 100% 80%,color-mix(in srgb,var(--c2) 30%,#fff),transparent 72%)}' +
  '#sec-sito-web .sw-m.vetro.scuro .sw-m-sez{background:var(--sf)}' +
  '#sec-sito-web .sw-m.vetro :is(.sw-m-card div,.sw-m-rec div,.sw-m-passi div){background:rgba(255,255,255,.65);border-color:#fff}' +
  '#sec-sito-web .sw-m.vetro.scuro :is(.sw-m-card div,.sw-m-rec div,.sw-m-passi div){background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.26)}' +
  '#sec-sito-web .sw-m.pul-squadrati .sw-m-btn span,#sec-sito-web .sw-m.pul-squadrati .sw-m-prev i.bt{border-radius:3px}' +
  '#sec-sito-web .sw-m-foto.scorri{display:flex;overflow:hidden;position:relative}' +
  '#sec-sito-web .sw-m-foto.scorri div{flex:0 0 44%;aspect-ratio:3/2}' +
  '#sec-sito-web .sw-m-scorri{position:relative}#sec-sito-web .sw-m-scorri .fr{position:absolute;right:8px;top:50%;transform:translateY(-50%);width:34px;height:34px;border-radius:50%;background:#fff;box-shadow:0 3px 10px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;color:var(--c1);font-weight:800;font-size:20px}' +
  '#sec-sito-web .sw-m.scuro{--sf:color-mix(in srgb,var(--c1) 20%,#0b0d11);--sf2:color-mix(in srgb,var(--c1) 30%,#13161c);--card:color-mix(in srgb,#fff 7%,var(--sf));background:var(--sf);color:#eef1f5}' +
  '#sec-sito-web .sw-m.scuro .sw-m-sez.gr{background:var(--sf2)}' +
  '#sec-sito-web .sw-m.scuro .sw-m-sez h4{color:#fff}' +
  '#sec-sito-web .sw-m.scuro .sw-m-card div,#sec-sito-web .sw-m.scuro .sw-m-passi div,#sec-sito-web .sw-m.scuro .sw-m-rec div,#sec-sito-web .sw-m.scuro .sw-m-prev>div{background:var(--card);border-color:rgba(255,255,255,.13);color:#eef1f5}' +
  '#sec-sito-web .sw-m.scuro .sw-m-card div{border-top-color:var(--c2)}' +
  '#sec-sito-web .sw-m.scuro .sw-m-passi i{background:var(--c2);color:var(--t2,#fff)}' +
  '#sec-sito-web .sw-m.scuro .sw-m-chi,#sec-sito-web .sw-m.scuro .sw-m-rec div{color:#c3cad4}' +
  '#sec-sito-web .sw-m.scuro .sw-m-faq div{color:#eef1f5;border-color:rgba(255,255,255,.13)}' +
  '#sec-sito-web .sw-m.scuro .sw-m-prev i{background:rgba(255,255,255,.12)}#sec-sito-web .sw-m.scuro .sw-m-prev i.bt{background:var(--c2)}' +
  '#sec-sito-web .sw-m.scuro .sw-m-head.st-logo{background:var(--sf2);color:#fff;border-color:rgba(255,255,255,.1)}' +
  '#sec-sito-web .sw-m.scuro .sw-m-head.st-logo .sw-m-frase{color:#c3cad4}' +
  '#sec-sito-web .sw-m.scuro .sw-m-head.st-logo .sw-m-btn span.ch{background:transparent;color:#fff;border-color:rgba(255,255,255,.75)}' +
  '#sec-sito-web .sw-m.scuro .sw-m-bollino{border-color:rgba(255,255,255,.1);color:#c3cad4}' +
  '#sec-sito-web .sw-m.scuro .sw-m-bollino b{color:#6aa8ff}' +
  '#sec-sito-web .sw-m-sez.gr{background:#f6f8fb}' +
  '#sec-sito-web .sw-m-sez.ult{padding-bottom:18px}' +
  '#sec-sito-web .sw-m-num{display:flex;justify-content:space-around;gap:8px;background:var(--c2);color:var(--t2,#fff);padding:14px 10px;text-align:center}' +
  '#sec-sito-web .sw-m-num b{display:block;font-size:22px;line-height:1.1;font-family:var(--f-tit,inherit)}#sec-sito-web .sw-m-num span{font-size:13px;font-weight:700}' +
  '#sec-sito-web .sw-m-passi{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}' +
  '#sec-sito-web .sw-m-passi div{border:1px solid #e3e8ef;border-radius:10px;background:#fff;padding:10px 6px;text-align:center;font-size:14px;font-weight:700;color:#1a1a1a}' +
  '#sec-sito-web .sw-m-passi i{display:flex;width:28px;height:28px;margin:0 auto 6px;border-radius:50%;background:var(--c1);color:#fff;font-style:normal;align-items:center;justify-content:center;font-size:14px}' +
  '#sec-sito-web .sw-m-chi{margin:0;font-size:15px;line-height:1.5;color:#2b2f36;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}' +
  '#sec-sito-web .sw-m-rec{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}' +
  '#sec-sito-web .sw-m-rec div{border:1px solid #e3e8ef;border-radius:10px;background:#fff;padding:10px;font-size:14px;color:#3f4652}#sec-sito-web .sw-m-rec b{color:#f2b705;display:block}' +
  '#sec-sito-web .sw-m-faq div{border-bottom:1px solid #e3e8ef;padding:8px 2px;font-size:15px;font-weight:700;color:#1a1a1a}' +
  '#sec-sito-web .sw-m-prev{display:grid;grid-template-columns:1.3fr 1fr;gap:10px}' +
  '#sec-sito-web .sw-m-prev>div{border:1px solid #e3e8ef;border-radius:10px;background:#fff;padding:10px;display:grid;gap:6px}' +
  '#sec-sito-web .sw-m-prev i{display:block;height:12px;border-radius:4px;background:#eef1f5}' +
  '#sec-sito-web .sw-m-prev i.bt{height:20px;background:var(--c2)}' +
  '#sec-sito-web .sw-vede .sw-m-chi{font-size:17px}#sec-sito-web .sw-vede .sw-m-faq div,#sec-sito-web .sw-vede .sw-m-passi div,#sec-sito-web .sw-vede .sw-m-rec div{font-size:16px}' +
  '#sec-sito-web .sw-col{border:2px solid #d6dde7;border-radius:14px;padding:8px;cursor:pointer;background:#fff;font:inherit;font-size:14px;font-weight:700;color:#3f4652}' +
  '#sec-sito-web .sw-col.on{border-color:#0066ff;box-shadow:0 0 0 3px rgba(0,102,255,.2)}' +
  '#sec-sito-web .sw-col i{display:block;height:46px;border-radius:9px;margin-bottom:6px}' +
  /* 7 dic 2026 (funzione 5): le foto del sito in fila, con frecce e «togli» */
  '#sec-sito-web .sw-fs{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}' +
  '#sec-sito-web .sw-fs .f{position:relative;aspect-ratio:4/3;border-radius:12px;background:#eef1f5 center/cover no-repeat;border:2px solid #0066ff;overflow:hidden}' +
  '#sec-sito-web .sw-fs .f.su{opacity:.55}' +
  '#sec-sito-web .sw-fs .n{position:absolute;top:8px;left:8px;min-width:30px;height:30px;border-radius:50%;background:#0066ff;color:#fff;font-size:16px;font-weight:800;display:flex;align-items:center;justify-content:center}' +
  '#sec-sito-web .sw-fs .solo{position:absolute;top:8px;right:8px;background:rgba(10,10,10,.65);color:#fff;font-size:14px;font-weight:800;padding:4px 10px;border-radius:30px}' +
  '#sec-sito-web .sw-fs .bb{position:absolute;left:0;right:0;bottom:0;display:flex;gap:6px;padding:8px;background:linear-gradient(transparent,rgba(0,0,0,.55))}' +
  '#sec-sito-web .sw-fs .bb button{flex:0 0 44px;height:44px;border-radius:10px;border:0;background:#fff;color:#0a2a4d;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}' +
  '#sec-sito-web .sw-fs .bb button[disabled]{opacity:.35;cursor:default}' +
  '#sec-sito-web .sw-fs .bb button.via{margin-left:auto;flex:0 1 auto;padding:0 12px;color:#c62828;font:inherit;font-size:15px;font-weight:800;gap:6px}' +
  '#sec-sito-web .sw-fs .bb svg{width:22px;height:22px}' +
  '#sec-sito-web .sw-fs .vuota{grid-column:1/-1;font-size:16px;font-weight:600;color:#3f4652;background:#f3f5f8;border:2px dashed #b9c4d2;border-radius:12px;padding:18px}' +
  '#sec-sito-web .sw-fcar{display:flex;align-items:center;gap:18px;flex-wrap:wrap;margin-top:14px}' +
  '#sec-sito-web .sw-fcar-btn{display:inline-flex;align-items:center;gap:10px;font-size:17px;font-weight:800;color:#0066ff;background:#f4f8ff;border:2px dashed #0066ff;border-radius:12px;padding:13px 20px;cursor:pointer}' +
  '#sec-sito-web .sw-fcar-btn.carica{opacity:.6;pointer-events:none}' +
  '#sec-sito-web .sw-fcar-gal{display:flex;align-items:center;gap:10px;font-size:16px;font-weight:700;color:#1a1a1a;cursor:pointer}' +
  '#sec-sito-web .sw-fcar-gal input{width:22px;height:22px;accent-color:#0066ff;margin:0}' +
  '#sec-sito-web .sw-foto{display:grid;grid-template-columns:repeat(7,1fr);gap:10px}' +
  /* 7 dic 2026 (funzione 5): offerte e documenti, una riga per cosa */
  '#sec-sito-web .sw-of,#sec-sito-web .sw-doc{display:grid;gap:12px}' +
  '#sec-sito-web .sw-m-of{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}#sec-sito-web .sw-m-of div{border:1px solid #e3e8ef;border-radius:10px;background:#fff;overflow:hidden;font-size:14px;color:#1a1a1a}' +
  '#sec-sito-web .sw-m-of span{display:block;aspect-ratio:3/4;background:#f3f5f8 center/contain no-repeat}#sec-sito-web .sw-m-of b{display:block;padding:6px 8px}' +
  '#sec-sito-web .sw-m-doc{display:grid;gap:6px}#sec-sito-web .sw-m-doc div{display:flex;align-items:center;gap:10px;border:1px solid #e3e8ef;border-radius:10px;background:#fff;padding:8px 10px;font-size:14px;color:#1a1a1a}' +
  '#sec-sito-web .sw-m-doc i{font-style:normal;font-weight:800;color:#c62828;background:#fdecec;border-radius:6px;padding:4px 6px}#sec-sito-web .sw-m-doc b{flex:1}#sec-sito-web .sw-m-doc em{font-style:normal;font-weight:800;background:var(--c2);color:var(--t2);border-radius:8px;padding:4px 10px}' +
  '#sec-sito-web .sw-of .r,#sec-sito-web .sw-doc .r{display:flex;align-items:center;gap:14px;border:1.5px solid #d6dde7;border-radius:12px;padding:10px 12px;background:#fff}' +
  '#sec-sito-web .sw-of .r.su,#sec-sito-web .sw-doc .r.su{opacity:.55}' +
  '#sec-sito-web .sw-of .img{flex:0 0 84px;width:84px;height:112px;border-radius:8px;background:#f3f5f8 center/contain no-repeat;border:1px solid #e3e8ef}' +
  '#sec-sito-web .sw-doc .pdf{flex:0 0 52px;width:52px;height:64px;border-radius:8px;background:#fdecec;color:#c62828;font-size:15px;font-weight:800;display:flex;align-items:center;justify-content:center}' +
  '#sec-sito-web .sw-of .t,#sec-sito-web .sw-doc .t{flex:1 1 0;min-width:0}' +
  '#sec-sito-web .sw-of .t label,#sec-sito-web .sw-doc .t label{display:block;font-size:15px;font-weight:800;color:#0a2a4d;margin-bottom:6px}' +
  '#sec-sito-web .sw-doc .t small{display:block;font-size:14px;font-weight:700;color:#5f6b7a;margin-top:5px}' +
  '#sec-sito-web .sw-of .b,#sec-sito-web .sw-doc .b{display:flex;gap:6px;flex:0 0 auto}' +
  '#sec-sito-web .sw-of .b button,#sec-sito-web .sw-doc .b button{width:44px;height:44px;border-radius:10px;border:1.5px solid #cfd8e3;background:#fff;color:#0a2a4d;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}' +
  '#sec-sito-web .sw-of .b button[disabled],#sec-sito-web .sw-doc .b button[disabled]{opacity:.3;cursor:default}' +
  '#sec-sito-web .sw-of .b button.via,#sec-sito-web .sw-doc .b button.via{color:#c62828}' +
  '#sec-sito-web .sw-of .b svg,#sec-sito-web .sw-doc .b svg{width:22px;height:22px}' +
  '#sec-sito-web .sw-foto > div{aspect-ratio:1;border-radius:10px;position:relative;background:#eef1f5 center/cover no-repeat;cursor:pointer;opacity:.45;outline:2px solid transparent}' +
  '#sec-sito-web .sw-foto > div.on{opacity:1;outline-color:#0066ff}' +
  '#sec-sito-web .sw-foto > div.on::after{content:"\\2713";position:absolute;top:6px;right:6px;width:24px;height:24px;border-radius:50%;background:#0066ff;color:#fff;font-size:14px;font-weight:800;display:flex;align-items:center;justify-content:center}' +
  '#sec-sito-web .sw-foto .sw-piu{opacity:1;background:#f3f5f8;border:2px dashed #b9c4d2;display:flex;align-items:center;justify-content:center;font-size:30px;color:#5f6b7a}' +
  '#sec-sito-web .sw-vuoto{font-size:16px;color:#3f4652;font-weight:600}' +
  '#sec-sito-web .sw-righe{display:grid;gap:12px}' +
  '#sec-sito-web .sw-num-prof{display:none;align-items:center;gap:12px;flex-wrap:wrap;margin-top:12px;font-size:16px;font-weight:700;color:#0a2a4d;background:#eef5ff;border-radius:12px;padding:12px 15px}' +
  '#sec-sito-web .sw-num-prof.on{display:flex}' +
  '#sec-sito-web .sw-num-prof button{font:inherit;font-size:16px;font-weight:800;color:#fff;background:#0066ff;border:0;border-radius:10px;padding:9px 16px;cursor:pointer}' +
  '#sec-sito-web .sw-spunta{display:flex;align-items:center;gap:12px;font-size:17px;font-weight:700;color:#1a1a1a;border:1.5px solid #d6dde7;border-radius:12px;padding:12px 15px;cursor:pointer}' +
  '#sec-sito-web .sw-spunta input[type=checkbox]{width:22px;height:22px;accent-color:#0066ff;flex:0 0 22px}' +
  '#sec-sito-web .sw-spunta input[type=tel]{margin-left:auto;max-width:220px;padding:9px 12px}' +
  '#sec-sito-web .sw-spunta input[type=radio]{width:22px;height:22px;accent-color:#0066ff;flex:0 0 22px;margin:0}' +
  '#sec-sito-web .sw-spunta small{display:block;font-size:15px;font-weight:500;color:#5a6472;margin-top:3px}' +
  '#sec-sito-web .sw-spunta>span{flex:1 1 0;min-width:0}' +
  '#sec-sito-web .sw-spunta .sw-facolt{margin-left:8px;white-space:nowrap}' +
  '#sec-sito-web .sw-spunta:has(input:checked){border-color:#0066ff;background:#f0f6ff}' +
  '#sec-sito-web .sw-social{display:grid;grid-template-columns:1fr 1fr;gap:12px}' +
  '#sec-sito-web .sw-social label{font-size:15px;font-weight:800;color:#3f4652;display:block;margin-bottom:6px}' +
  '#sec-sito-web .sw-azioni{display:flex;gap:14px;flex-wrap:wrap}' +
  '#sec-sito-web .sw-btn{font:inherit;font-size:19px;font-weight:800;border-radius:14px;padding:17px 26px;cursor:pointer;border:none;display:inline-flex;align-items:center;gap:10px;text-decoration:none}' +
  '#sec-sito-web .sw-btn.blu{background:#0066ff;color:#fff;flex:1;justify-content:center;box-shadow:0 8px 18px rgba(0,102,255,.25)}' +
  '#sec-sito-web .sw-btn.bianco{background:#fff;color:#0066ff;border:2px solid #0066ff}' +
  '#sec-sito-web .sw-btn[disabled]{opacity:.55;cursor:wait}' +
  '#sec-sito-web .sw-btn svg{width:22px;height:22px}' +
  /* 25 dic 2026: «Salva le modifiche» in ogni parte del questionario, non solo in fondo */
  '#sec-sito-web .sw-salva{display:flex;justify-content:flex-end;margin-top:22px;padding-top:18px;border-top:1.5px solid #e6ebf2}' +
  '#sec-sito-web .sw-salva button{font:inherit;font-size:17px;font-weight:800;min-height:50px;min-width:220px;padding:11px 26px;border-radius:12px;border:2px solid #0a2a4d;background:#fff;color:#0a2a4d;cursor:pointer}' +
  '#sec-sito-web .sw-salva button:hover:not([disabled]){background:#0a2a4d;color:#fff}' +
  '#sec-sito-web .sw-salva button[disabled]{cursor:wait}' +
  '#sec-sito-web .sw-salva button.ok,#sec-sito-web .sw-salva button.ok:hover{background:#0a7a3a;border-color:#0a7a3a;color:#fff}' +
  '#sec-sito-web .sw-salva-ko{position:fixed;box-sizing:border-box;left:50%;bottom:24px;transform:translateX(-50%);z-index:9000;width:max-content;max-width:calc(100vw - 32px);background:#9b2c22;color:#fff;border-radius:14px;padding:16px 22px;font-size:17px;font-weight:700;box-shadow:0 14px 34px rgba(0,0,0,.3)}' +
  '#sec-sito-web .sw-msg{display:none;border-radius:12px;padding:14px 16px;font-size:16px;font-weight:700}' +
  '#sec-sito-web .sw-msg.ok{display:block;background:#e7f7ee;border:1px solid #9fd8b5;color:#0a5a2c}' +
  '#sec-sito-web .sw-msg.ko{display:block;background:#fdecec;border:1px solid #f5c6c6;color:#9b2c22}' +
  '#sec-sito-web .sw-stato{display:none;background:#fff;border-radius:16px;padding:20px 24px;box-shadow:0 12px 32px rgba(10,42,77,.08);border-left:6px solid #0a7a3a;font-size:17px;color:#1a1a1a;line-height:1.5}' +
  '#sec-sito-web .sw-stato.vedi{display:block}' +

  '#sec-sito-web .sw-stato.sospeso{border-left-color:#c0392b}' +
  '#sec-sito-web .sw-stato b{font-size:19px;color:#0a2a4d}' +
  '#sec-sito-web .sw-stato a{color:#0066ff;font-weight:800;word-break:break-all}' +
  '#sec-sito-web .sw-stato .sw-btn{margin-top:12px;font-size:16px;padding:11px 18px}' +
  '#sec-sito-web .sw-stato-btn{display:flex;gap:0 12px;flex-wrap:wrap}' +
  '#sec-sito-web .sw-scarica-nota{margin-top:10px;font-size:15px;font-weight:700;color:#0a5a2c}' +
  '#sec-sito-web .sw-scarica-nota.ko{color:#9b2c22}' +
  '#sec-sito-web .sw-vede{position:sticky;top:20px;border:1px solid #e3e8ef;border-radius:16px;overflow:hidden;background:#fff;box-shadow:0 12px 32px rgba(10,42,77,.08)}' +
  '#sec-sito-web .sw-vede-testa{display:flex;align-items:center;gap:10px;padding:14px 18px;background:#0a2a4d;color:#fff;font-weight:800;font-size:16px}' +
  '#sec-sito-web .sw-vede-testa svg{width:20px;height:20px}' +
  '#sec-sito-web .sw-vede-testa b{margin-left:auto;font-weight:600;font-size:14px;opacity:.85}' +
  '#sec-sito-web .sw-m{font-family:var(--f-testo,system-ui),-apple-system,"Segoe UI",sans-serif}' +
  '#sec-sito-web .sw-m-nome,#sec-sito-web .sw-m-sez h4{font-family:var(--f-tit,inherit);font-synthesis:none}' +
  '#sec-sito-web .sw-m-head{padding:30px 24px 26px;color:#fff;text-align:center;background-color:var(--c1);background-image:linear-gradient(rgba(255,255,255,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.07) 1px,transparent 1px);background-size:22px 22px}' +
  '#sec-sito-web .sw-m-tondo{width:74px;height:74px;border-radius:50%;background:var(--c2) center/cover no-repeat;color:var(--t2,#fff);font-size:28px;font-weight:800;display:flex;align-items:center;justify-content:center;margin:0 auto 12px;border:3px solid rgba(255,255,255,.8)}' +
  '#sec-sito-web .sw-m-nome{font-size:26px;font-weight:var(--f-peso,800)}' +
  '#sec-sito-web .sw-m-citta{font-size:15px;opacity:.85;margin-top:2px}' +
  '#sec-sito-web .sw-m-frase{font-size:17px;margin:10px auto 16px;max-width:380px;line-height:1.4}' +
  '#sec-sito-web .sw-m-btn{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}' +
  '#sec-sito-web .sw-m-btn span{background:var(--c2);color:var(--t2,#fff);font-weight:800;font-size:15px;border-radius:10px;padding:10px 16px}' +
  '#sec-sito-web .sw-m-btn span.ch{background:#fff;color:var(--c1)}' +
  '#sec-sito-web .sw-m-sez{padding:18px 20px 6px}' +
  '#sec-sito-web .sw-m-sez h4{margin:0 0 10px;font-size:18px;color:var(--c1);font-weight:800}' +
  '#sec-sito-web .sw-lab{display:block;font-size:15px;font-weight:800;color:#3f4652;margin:16px 0 8px}' +
  '#sec-sito-web .sw-icone{display:flex;flex-wrap:wrap;gap:8px}' +
  '#sec-sito-web .sw-icone button{width:52px;height:52px;border-radius:12px;border:1.5px solid #cfd8e3;background:#fff;color:#0a2a4d;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}' +
  '#sec-sito-web .sw-icone button svg{width:28px;height:28px}' +
  '#sec-sito-web .sw-icone button.on{background:#0066ff;border-color:#0066ff;color:#fff}' +
  '#sec-sito-web .sw-loghi{display:grid;gap:14px;margin-top:18px}' +
  '#sec-sito-web .sw-logo{position:relative;border:2px solid #d6dde7;border-radius:16px;background:#fff;cursor:pointer;height:180px;display:flex;align-items:center;justify-content:center;padding:28px 24px 18px;box-sizing:border-box}' +
  '#sec-sito-web .sw-logo svg{max-width:100%;max-height:100%;width:auto;height:auto}' +
  '#sec-sito-web .sw-logo.on{border-color:#0066ff;box-shadow:0 0 0 3px rgba(0,102,255,.2)}' +
  '#sec-sito-web .sw-logo > span{position:absolute;top:8px;left:14px;font-size:14px;font-weight:800;color:#5f6b7a}' +
  '#sec-sito-web .sw-logo.on > span{color:#0066ff}' +
  '#sec-sito-web .sw-loca{display:grid;grid-template-columns:220px 1fr;gap:22px;align-items:center}' +
  '#sec-sito-web .sw-loca-foglio{border:1px solid #d6dde7;border-radius:6px;overflow:hidden;box-shadow:0 8px 20px rgba(10,42,77,.12);background:#fff}' +
  '#sec-sito-web .sw-loca-foglio svg{display:block;width:100%;height:auto}' +
  '#sec-sito-web .sw-loca .sw-btn{width:100%;justify-content:center;box-sizing:border-box}' +
  '#sec-sito-web .sw-loca .sw-btn + .sw-btn{margin-top:12px}' +
  '#sec-sito-web .sw-m-tondo.lg{width:auto;max-width:92%;height:auto;border-radius:14px;background:#fff;padding:12px 16px;box-sizing:border-box}' +
  '#sec-sito-web .sw-m-tondo.lg svg{display:block;height:58px;width:auto;max-width:100%}' +
  '#sec-sito-web .sw-m-card{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}' +
  '#sec-sito-web .sw-m-card div{border:1px solid #e3e8ef;border-top:3px solid var(--c2);border-radius:10px;padding:10px 8px;font-size:14px;font-weight:700;color:#1a1a1a;text-align:center;min-height:40px}' +
  '#sec-sito-web .sw-m-foto{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}' +
  '#sec-sito-web .sw-m-foto div{aspect-ratio:4/3;border-radius:8px;background:#eef1f5 center/cover no-repeat}' +
  '#sec-sito-web .sw-m-bollino{margin:16px 20px 18px;padding:10px;border-top:1px solid #eef0f4;text-align:center;font-size:14px;font-weight:700;color:#3f4652}' +
  '#sec-sito-web .sw-m-bollino b{color:#0066ff}#sec-sito-web .sw-m-bollino b i{color:#e8733a;font-style:normal}' +
  '#sec-sito-web .sw-vede-piede{padding:14px 18px;border-top:1px solid #eef0f4;font-size:15px;font-weight:700;color:#3f4652;background:#f8fafc}' +
  /* 11 dic 2026 (Idea 3): il sito VERO nel riquadro, Computer / Telefono, tocca e modifica */
  '#sec-sito-web .sw-vista{display:flex;gap:8px;padding:10px 14px;background:#f8fafc;border-bottom:1px solid #eef0f4}' +
  '#sec-sito-web .sw-vista button{flex:1;display:flex;align-items:center;justify-content:center;gap:8px;border:2px solid #d6dde7;border-radius:12px;background:#fff;font:inherit;font-size:16px;font-weight:800;color:#3f4652;padding:9px 12px;cursor:pointer}' +
  '#sec-sito-web .sw-vista button svg{width:20px;height:20px}' +
  '#sec-sito-web .sw-vista button.on{border-color:#0066ff;background:#0066ff;color:#fff}' +
  '#sec-sito-web .sw-vivo{display:none;position:relative;overflow:hidden;background:#e9edf2;height:72vh;min-height:520px}' +
  '#sec-sito-web .sw-vede.vivo .sw-vivo{display:block}#sec-sito-web .sw-vede.vivo .sw-m{display:none!important}' +
  '#sec-sito-web .sw-vede:not(.vivo) .sw-vista{display:none}' +
  '#sec-sito-web #sw-vivo-sc{box-sizing:border-box;max-width:none!important;position:absolute;top:0;left:0;transform-origin:0 0;background:#fff}' +
  '#sec-sito-web #sw-vivo-sc #sw-vivo-f{max-width:none!important;display:block;width:100%;height:100%;border:0;background:#fff}' +
  '#sec-sito-web .sw-vivo.tel #sw-vivo-sc{border:12px solid #1a1d23;border-radius:44px;overflow:hidden;box-shadow:0 14px 36px rgba(10,42,77,.25)}' +
  /* 11 dic 2026 — idea 5 «Lista finale a spunte»: cosa e' pronto e cosa manca, sopra «Attiva» */
  '#sec-sito-web .sw-lista{border-top-color:#0a2a4d}' +
  '#sec-sito-web .sw-li-conta{margin-left:auto;font-size:16px;font-weight:800;color:#0a2a4d;background:#eef1f5;border-radius:999px;padding:4px 12px}' +
  '#sec-sito-web .sw-li-tutto{font-size:17px;font-weight:800;color:#0a5a2c;background:#e7f7ee;border:1px solid #9fd8b5;border-radius:12px;padding:12px 16px;margin-bottom:12px}' +
  '#sec-sito-web .sw-li{display:flex;align-items:center;gap:14px;width:100%;font:inherit;text-align:left;background:#fff;border:0;border-top:1px solid #eef1f5;padding:14px 4px;cursor:pointer;color:#1a1a1a}' +
  '#sec-sito-web .sw-li:first-of-type{border-top:0}' +
  '#sec-sito-web .sw-li:hover{background:#f6f9ff}' +
  '#sec-sito-web .sw-li .sw-n{flex:0 0 32px;width:32px;height:32px;font-size:15px;background:#eef1f5;color:#0a2a4d}' +
  '#sec-sito-web .sw-li-t{flex:1;min-width:0;font-size:17px;font-weight:700;line-height:1.35}' +
  '#sec-sito-web .sw-li-t small{display:block;font-size:15px;font-weight:600;color:#5f6b7a;margin-top:2px}' +
  '#sec-sito-web .sw-li-s{flex:0 0 auto;font-size:15px;font-weight:800;border-radius:999px;padding:5px 12px;white-space:nowrap}' +
  '#sec-sito-web .sw-li.ok .sw-li-s{color:#0a5a2c;background:#e7f7ee}' +
  '#sec-sito-web .sw-li.manca .sw-li-s{color:#9b2c22;background:#fdecec}' +
  '#sec-sito-web .sw-li.cons .sw-li-s{color:#8a5300;background:#fff4e0}' +
  '#sec-sito-web .sw-li-sotto{font-size:15px;font-weight:800;color:#5f6b7a;margin:18px 0 2px}' +
  '#sec-sito-web .sw-lampo{outline:4px solid #0066ff;outline-offset:4px;transition:outline-color .4s}' +
  /* ---- 4 dic 2026 sera: LA VETRINA GRANDE in cima al pannello.
     Valori COPIATI da «Il tuo gestionale» (.gest-c in css/porte-unico.css):
     blu #0a2a4d a quadretti 40px, logo alto 104, titolo 42, sotto 20 #d6e2f4,
     carte rgba(10,42,77,.82) bordo bianco .55, arancio #ff8800. Niente misure nuove. */
  '.sw-vt{position:relative;background-color:#0a2a4d;background-image:linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px);background-size:40px 40px;border-radius:14px;padding:32px 36px;box-shadow:0 12px 30px rgba(10,42,77,.28);color:#fff;font-family:"IBM Plex Sans",system-ui,sans-serif;margin-bottom:24px;text-align:left}' +
  '.sw-vt-logo{display:inline-flex;padding:2px 0;margin-bottom:20px}.sw-vt-logo img{height:104px;width:auto;display:block}' +
  '.sw-vt-testa{border-bottom:2px solid rgba(255,255,255,.5);padding-bottom:18px;margin-bottom:22px}' +
  '.sw-vt-tit{font-size:42px;font-weight:700;color:#fff;line-height:1.1}' +
  '.sw-vt-sub{font-size:20px;color:#d6e2f4;font-weight:500;margin-top:8px}' +
  '.sw-vt-piani{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px}' +
  '.sw-vt-p{position:relative;background:rgba(10,42,77,.82);border:2px solid rgba(255,255,255,.55);border-radius:10px;padding:24px;display:flex;flex-direction:column}' +
  '.sw-vt-p{cursor:pointer;transition:border-color .15s}.sw-vt-p:hover{border-color:#fff}.sw-vt-p.star:hover{border-color:#ff8800}' +
  '.sw-vt-p.star{border-color:#ff8800;box-shadow:0 0 0 2px #ff8800}' +
  /* 6 dic 2026 sera: tolto il Sito Base, resta la sola carta Star, larga: a sinistra foto e prezzo, a destra le voci */
  '.sw-vt-piani.uno{grid-template-columns:minmax(0,1fr)}' +
  '.sw-vt-piani.uno .sw-vt-p{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 34px;align-items:start}' +
  '.sw-vt-piani.uno .sw-vt-p ul{margin:0;padding:0 0 0 30px;border-top:0;border-left:2px solid rgba(255,255,255,.3)}' +
  '.sw-vt-piani.uno .sw-vt-foto{height:300px}' +
  '.sw-vt-tag{font-family:"IBM Plex Mono",monospace;color:#ff8800;font-size:15px;letter-spacing:2px;text-transform:uppercase;font-weight:600;margin-bottom:6px;min-height:20px}' +
  '.sw-vt-nome{font-size:32px;font-weight:700;color:#fff;line-height:1.15}' +
  '.sw-vt-frase{font-size:19px;color:#d6e2f4;margin-top:6px;line-height:1.4}' +
  '.sw-vt-foto{margin:18px 0;height:240px;border-radius:8px;border:2px solid rgba(255,255,255,.55);background:#fff left top/cover no-repeat}' +
  '.sw-vt-prezzo{font-size:30px;font-weight:700;color:#fff}.sw-vt-prezzo small{font-size:19px;color:#d6e2f4;font-weight:500}' +
  '.sw-vt-anno{font-size:19px;color:#d6e2f4;margin-top:2px}' +
  '.sw-vt-p ul{list-style:none;margin:16px 0 0;padding:16px 0 0;border-top:2px solid rgba(255,255,255,.3);display:grid;gap:8px}' +
  '.sw-vt-p li{display:flex;gap:10px;align-items:flex-start;font-size:19px;color:#fff;line-height:1.35}' +
  '.sw-vt-p li span{min-width:0;overflow-wrap:break-word}' +
  '.sw-vt-p li svg{flex:0 0 22px;width:22px;height:22px;color:#ff8800;margin-top:2px}' +
  '.sw-vt-giu{display:flex;align-items:center;gap:22px 30px;flex-wrap:wrap;margin-top:24px}' +
  '.sw-vt-btn{font:inherit;font-size:22px;font-weight:700;background:#ff8800;color:#0a2a4d;border:none;border-radius:8px;padding:18px 34px;cursor:pointer;box-shadow:0 8px 18px rgba(0,0,0,.25)}' +
  '.sw-vt-btn:hover{filter:brightness(1.06)}' +
  /* 15 dic 2026: bottone bianco «Voto del tuo sito» (prima era un riquadro a parte, voto-pannello.js) */
  '.sw-vt-btn.voto{background:#fff;color:#0a2a4d}' +
  '.sw-vt-perche{margin-top:24px;padding:22px 26px;border:1px solid rgba(255,255,255,.35);border-radius:14px}' +
  '.sw-vt-perche h3{margin:0 0 12px;font-size:26px;color:#fff}' +
  '.sw-vt-perche p{margin:0 0 10px;font-size:18px;line-height:1.5;color:#d6e2f4}.sw-vt-perche p:last-child{margin:0}.sw-vt-perche b{color:#fff}' +
  '.sw-vt.attivo .sw-vt-perche{display:none}' +
  '.sw-vt-fidati{display:flex;flex-wrap:wrap;gap:10px 24px;list-style:none;margin:0;padding:0}' +
  '.sw-vt-fidati li{display:flex;gap:8px;align-items:center;font-size:18px;color:#d6e2f4}' +
  '.sw-vt-fidati svg{width:20px;height:20px;color:#ff8800;flex:0 0 20px}' +
  '.sw-vt-on{display:none;align-items:center;justify-content:flex-end;gap:16px;flex-wrap:wrap;font-size:20px;color:#d6e2f4}' +
  /* 6 dic 2026: «Il tuo sito è online» in alto a destra, scritto grosso (foto approvate da Alex) */
  '.sw-vt-on-top{display:none}' +
  '.sw-vt.attivo .sw-vt-on-top{display:block;position:absolute;top:36px;right:36px;text-align:right}' +
  '.sw-vt-on-s{display:inline-flex;align-items:center;gap:14px;font-size:40px;font-weight:800;color:#fff;line-height:1.15}' +
  '.sw-vt-pallino{flex:0 0 20px;width:20px;height:20px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 7px rgba(34,197,94,.3)}' +
  /* 25 dic 2026: «Questo è il tuo link», col link che si apre davvero (foto approvate da Alex) */
  '.sw-vt.attivo .sw-vt-link{display:block}.sw-vt-link{display:none;background:#fff;color:#0a2a4d;border-radius:14px;padding:26px 28px;margin:26px 0}' +
  '.sw-vt-link-t{font-size:24px;font-weight:800}' +
  '.sw-vt-link-u{display:inline-block;margin:8px 0 6px;font-size:38px;font-weight:800;line-height:1.2;color:#0066ff;text-decoration:none;overflow-wrap:anywhere}' +
  '.sw-vt-link-u:hover{text-decoration:underline}' +
  '.sw-vt-link-f{font-size:20px;color:#3f4652;line-height:1.45}' +
  '.sw-vt-link-b{display:flex;gap:12px;flex-wrap:wrap;margin-top:18px}' +
  '.sw-vt-link-b a,.sw-vt-link-b button{flex:1 1 220px;display:inline-flex;align-items:center;justify-content:center;gap:10px;font:inherit;font-size:20px;font-weight:700;line-height:1.2;padding:16px 20px;border-radius:8px;border:2px solid #0a2a4d;background:#fff;color:#0a2a4d;cursor:pointer;text-decoration:none;box-sizing:border-box}' +
  '.sw-vt-link-b svg{width:24px;height:24px;flex:0 0 24px}' +
  '.sw-vt-link-b .apri{background:#ff8800;border-color:#ff8800}.sw-vt-link-b .wa{background:#0a7a3a;border-color:#0a7a3a;color:#fff}' +
  '.sw-vt-link-b .copia:hover{background:#eef3fb}.sw-vt-link-b .apri:hover{background:#ff9a26;border-color:#ff9a26}.sw-vt-link-b .wa:hover{background:#0c8f45;border-color:#0c8f45}' +
  '.sw-vt-link-a{margin-top:16px;padding:14px 16px;border-radius:10px;background:#fff4e2;font-size:18px;line-height:1.45;color:#0a2a4d}' +
  '@media(max-width:600px){.sw-vt-link{padding:20px 16px;margin:20px 0}.sw-vt-link-t{font-size:21px}.sw-vt-link-u{font-size:20px}.sw-vt-link-f{font-size:18px}.sw-vt-link-b a,.sw-vt-link-b button{flex:1 1 100%;padding:16px 8px}.sw-vt-link-b a{white-space:nowrap}.sw-vt-link-b .copia{gap:8px;font-size:19px;padding:16px 4px}}' +
  '.sw-vt.attivo .sw-vt-piani,.sw-vt.attivo .sw-vt-giu{display:none}.sw-vt.attivo .sw-vt-on{display:flex}' +
  '.sw-vt-on .sw-vt-stat{margin-right:auto;font-size:22px;color:#d6e2f4;line-height:1.5;text-align:left}' +
  '.sw-vt-on .sw-vt-stat b{font-size:28px;color:#fff}' +
  '.sw-vt-on .sw-vt-stat a{color:#ffb347;font-weight:800;font-size:20px}' +
  '@media(max-width:900px){.sw-vt-piani{grid-template-columns:minmax(0,1fr)}.sw-vt-piani.uno .sw-vt-p{grid-template-columns:minmax(0,1fr)}.sw-vt-piani.uno .sw-vt-p ul{margin:16px 0 0;padding:16px 0 0;border-left:0;border-top:2px solid rgba(255,255,255,.3)}.sw-vt-piani.uno .sw-vt-foto{height:240px}.sw-vt.attivo .sw-vt-on-top{position:static;text-align:left;margin-bottom:20px}.sw-vt-on-s{font-size:32px}}' +
  '@media(max-width:600px){.sw-vt{padding:22px 18px}.sw-vt-logo img{height:84px}.sw-vt-tit{font-size:32px}.sw-vt-sub{font-size:18px}.sw-vt-nome{font-size:26px}.sw-vt-p{padding:20px 18px}.sw-vt-foto{height:200px}.sw-vt-btn{width:100%}.sw-vt-on-s{font-size:26px}.sw-vt-pallino{flex-basis:16px;width:16px;height:16px}}' +
  '#sec-sito-web .sw-mp-intro{font-size:18px;color:#1a1a1a;line-height:1.5;margin:0 0 18px;font-weight:600}' +
  '#sec-sito-web .sw-mp-passi{list-style:none;margin:0 0 18px;padding:0;display:grid;gap:12px;counter-reset:mp}' +
  '#sec-sito-web .sw-mp-passi li{counter-increment:mp;display:flex;gap:14px;align-items:flex-start;font-size:17px;line-height:1.5;color:#1a1a1a;border:1.5px solid #e3e8ef;border-radius:12px;padding:14px 16px;background:#fbfcfe}' +
  '#sec-sito-web .sw-mp-passi li::before{content:counter(mp);flex:0 0 32px;width:32px;height:32px;border-radius:50%;background:#0a2a4d;color:#fff;font-weight:800;font-size:16px;display:flex;align-items:center;justify-content:center}' +
  '#sec-sito-web .sw-mp-passi b{color:#0a2a4d}' +
  '#sec-sito-web .sw-mp-nota{font-size:16px;font-weight:700;color:#3f4652;background:#eef1f5;border-radius:12px;padding:12px 16px;margin:0 0 18px;line-height:1.5}' +
  '#sec-sito-web .sw-mp-btn{display:flex;gap:12px;flex-wrap:wrap}' +
  '#sec-sito-web .sw-mp-btn .sw-btn{flex:1 1 260px;justify-content:center}' +
  '@media(min-width:1101px){body:has(#sec-sito-web.active){overflow-x:clip;overflow-y:visible}}' +
  'body:has(#sec-sito-web.active) #sidebar-map,body:has(#sec-sito-web.active) #vdc{display:none}' +
  '@media(min-width:1101px){body:has(#sec-sito-web.active) .sidebar,body:has(#sec-sito-web.active) .mob-menu-btn,body:has(#sec-sito-web.active) .sidebar-overlay{display:none!important}body:has(#sec-sito-web.active) .main{margin-left:0!important}' +
  '#sec-sito-web .sw-vede{top:64px;display:flex;flex-direction:column;height:calc(100vh - 90px);min-height:560px}' +
  '#sec-sito-web .sw-vede .sw-m{flex:1;display:flex;flex-direction:column;overflow:auto}' +
  '#sec-sito-web .sw-vede .sw-vivo{flex:1;height:auto;min-height:0}' +
  '#sec-sito-web .sw-vede .sw-m-head{padding:64px 28px 56px}' +
  '#sec-sito-web .sw-vede .sw-m-tondo{width:116px;height:116px;font-size:42px;margin-bottom:18px}' +
  '#sec-sito-web .sw-vede .sw-m-tondo.lg{width:auto;height:auto}#sec-sito-web .sw-vede .sw-m-tondo.lg svg{height:74px}#sec-sito-web .sw-vede .st-logo .sw-m-tondo.lg svg{height:120px}' +
  '#sec-sito-web .sw-vede .sw-m-nome{font-size:40px}#sec-sito-web .sw-vede .sw-m-citta{font-size:19px}' +
  '#sec-sito-web .sw-vede .sw-m-frase{font-size:22px;max-width:520px;margin:14px auto 22px}' +
  '#sec-sito-web .sw-vede .sw-m-btn span{font-size:19px;padding:14px 24px}' +
  '#sec-sito-web .sw-vede .sw-m-sez{padding:28px 30px 8px}#sec-sito-web .sw-vede .sw-m-sez h4{font-size:23px;margin-bottom:14px}' +
  '#sec-sito-web .sw-vede .sw-m-card div{font-size:17px;padding:16px 10px;min-height:56px}' +
  '#sec-sito-web .sw-vede .sw-m-bollino{margin-top:auto;font-size:16px}}' +
  '@media(max-width:1100px){#sec-sito-web .sw-duo{grid-template-columns:minmax(0,1fr)}#sec-sito-web .sw-vede{position:static}}' +
  '@media(max-width:700px){' +
  ' #sec-sito-web .sw-d{padding:18px 16px}' +
  ' #sec-sito-web .sw-d-tit{font-size:18px}' +
  ' #sec-sito-web .sw-salva button{width:100%}' +
  ' #sec-sito-web .sw-salva-ko{left:16px;right:16px;width:auto;transform:none}' +
  ' #sec-sito-web .sw-piani{grid-template-columns:1fr;gap:22px}' +
  ' #sec-sito-web .sw-colori,#sec-sito-web .sw-colori.sei{grid-template-columns:repeat(3,minmax(0,1fr))}' +
  ' #sec-sito-web .sw-colori.pochi button:nth-child(n+7){display:none}' +
  ' #sec-sito-web .sw-tutti{width:100%}' +
  ' #sec-sito-web .sw-stili{grid-template-columns:repeat(2,minmax(0,1fr))}' +
  ' #sec-sito-web .sw-car{grid-template-columns:repeat(2,1fr)}' +
  ' #sec-sito-web .sw-mio-tit{flex:1 1 100%}' +
  ' #sec-sito-web .sw-testate{grid-template-columns:repeat(2,1fr)}' +
  ' #sec-sito-web .sw-sez{padding-left:12px;gap:8px}' +
  ' #sec-sito-web .sw-sez.fissa em{white-space:normal;text-align:right;max-width:90px}' +
  ' #sec-sito-web .sw-foto{grid-template-columns:repeat(4,1fr)}' +
  ' #sec-sito-web .sw-fs{grid-template-columns:repeat(2,1fr);gap:10px}' +
  ' #sec-sito-web .sw-of .r,#sec-sito-web .sw-doc .r{flex-wrap:wrap}' +
  ' #sec-sito-web .sw-of .t,#sec-sito-web .sw-doc .t{flex:1 1 150px}' +
  ' #sec-sito-web .sw-of .b,#sec-sito-web .sw-doc .b{flex:1 1 100%;justify-content:flex-end}' +
  ' #sec-sito-web .sw-fs .bb button{flex-basis:40px;height:40px}' +
  ' #sec-sito-web .sw-fs .bb button.via span{display:none}' +
  ' #sec-sito-web .sw-fs .solo{top:8px;left:44px;right:auto;padding:4px 8px;white-space:nowrap}' +
  ' #sec-sito-web .sw-social{grid-template-columns:1fr}' +
  ' #sec-sito-web .sw-loca{grid-template-columns:1fr}' +
  ' #sec-sito-web .sw-loca-foglio{max-width:240px;margin:0 auto}' +
  ' #sec-sito-web .sw-logo{height:130px;padding:26px 14px 12px}' +
  ' #sec-sito-web .sw-spunta{flex-wrap:wrap}' +
  ' #sec-sito-web .sw-spunta input[type=tel]{margin-left:34px;max-width:none;width:calc(100% - 34px)}' +
  ' #sec-sito-web .sw-indirizzo{flex-direction:column;align-items:stretch}' +
  ' #sec-sito-web .sw-indirizzo span{padding:10px 15px}' +
  ' #sec-sito-web .sw-btn{width:100%;justify-content:center}' +
  ' #sec-sito-web .sw-m-card{grid-template-columns:1fr}' +
  ' #sec-sito-web .sw-rep-due{grid-template-columns:1fr}' +
  ' #sec-sito-web .sw-pag summary{flex-wrap:wrap;row-gap:10px}' +
  ' #sec-sito-web .sw-rep-nome{flex:1 1 calc(100% - 80px);white-space:normal;order:1}' +
  ' #sec-sito-web .sw-rep-n{order:0}#sec-sito-web .sw-pag summary::after{order:2;margin-left:auto}' +
  ' #sec-sito-web .sw-rep-su{order:3;margin-left:42px}#sec-sito-web .sw-pag-st{order:4}' +
  ' #sec-sito-web .sw-rit{gap:8px}#sec-sito-web .sw-rit button{padding:6px 5px 9px}#sec-sito-web .sw-rs em{font-size:14px;padding:8px 10px}' +
  ' #sec-sito-web .sw-vede-testa{flex-wrap:wrap}' +
  ' #sec-sito-web .sw-vede-testa b{margin-left:0;width:100%;word-break:break-all}' +
  '}';

  function costruisci() {
    if (document.getElementById('sec-sito-web')) return;
    var main = document.querySelector('#pannello .main');
    var griglia = document.querySelector('#sec-dashboard .dash-quick-grid');
    if (!main || !griglia) return;

    var st = document.createElement('style');
    st.textContent = CSS;
    document.head.appendChild(st);

    /* 4 dic 2026 sera: al posto della carta piccola «Il tuo sito web» c'e' la
       VETRINA GRANDE, sopra «Gestisci il tuo profilo pubblico». La carta piccola
       e' tolta perche' faceva doppione (stesso motivo di «I miei cantieri»). */
    var P0 = window.SITO_PIANI;
    var OK = '<path d="M20 6 9 17l-5-5"/>';
    var voce = function (t) { return '<li>' + ic(OK, true) + '<span>' + t + '</span></li>'; };
    var vt = document.createElement('div');
    vt.className = 'sw-vt';
    vt.id = 'sw-vt';
    vt.innerHTML =
      '<div class="sw-vt-on-top"><span class="sw-vt-on-s"><i class="sw-vt-pallino"></i>Il tuo sito è online</span></div>' +
      '<div class="sw-vt-logo"><img src="/img/sito-web/trovaimpresa-sito-web-logo-bianco.svg" alt="TrovaImpresa Studio Web" width="170" height="104"></div>' +
      '<div class="sw-vt-testa"><div class="sw-vt-tit">Il tuo sito web</div>' +
        '<div class="sw-vt-sub"><b style="color:#fff">Facciamo tutto noi.</b> Tu rispondi a 13 domande e il sito è pronto, con i tuoi lavori e le tue foto.</div></div>' +
      '<div class="sw-vt-piani uno">' +
        '<div class="sw-vt-p star" data-vp="star" title="Crea il tuo sito TrovaImpresa Studio Web"><div class="sw-vt-sx"><div class="sw-vt-tag">Il sito della tua impresa, fatto da noi</div><div class="sw-vt-nome">' + P0.star.nome + '</div>' +
          '<div class="sw-vt-frase">Il tuo sito vero, col tuo nome .it, che sembra fatto da un\'agenzia</div>' +
          '<div class="sw-vt-foto" style="background-image:url(\'/img/sito-web/esempio-star.webp\')" role="img" aria-label="Esempio di TrovaImpresa Studio Web sul computer"></div>' +
          '<div class="sw-vt-prezzo">' + P0.star.mese + ' € <small>al mese</small></div><div class="sw-vt-anno">oppure ' + P0.star.anno + ' € all\'anno</div></div>' +
          '<ul>' + voce('Il tuo dominio <b>.it</b> e la tua <b>email</b> compresi') + voce('<b>Una pagina per ogni lavoro</b> che fai') +
            voce('<b>Foto prima e dopo</b> dei tuoi lavori') + voce('<b>Pagine per le zone</b> dove lavori') +
            voce('I clienti <b>prenotano il sopralluogo</b> dal sito') + voce('Vedi <b>quante visite e chiamate</b> ti porta il sito') +
            voce('Le tue <b>offerte</b> e i tuoi <b>PDF da scaricare</b>') + voce('<b>Colori e scritture</b> come vuoi tu') +
            voce('Modulo preventivi, WhatsApp e Chiama') + voce('<b>Logo, locandina A4 e QR</b> compresi') +
            voce('Lo mandiamo noi a <b>Google e Bing</b>') + voce('Pagina <b>Privacy e cookie</b> già pronta') + '</ul></div>' +
      '</div>' +
      '<div class="sw-vt-link"><div class="sw-vt-link-t">Questo è il tuo link</div>' +
        '<a class="sw-vt-link-u" id="sw-vt-link" href="#" target="_blank" rel="noopener"></a>' +
        '<div class="sw-vt-link-f">Aprilo dove vuoi e mandalo a chi vuoi.</div>' +
        '<div class="sw-vt-link-b"><a class="apri" id="sw-vt-apri" href="#" target="_blank" rel="noopener">' + ic('<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>') + ' Apri</a>' +
          '<button type="button" class="copia" id="sw-vt-copia">' + ic('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>') + ' <span aria-live="polite">Copia</span></button>' +
          '<a class="wa" id="sw-vt-wa" href="#" target="_blank" rel="noopener">' + ic('<path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 21l2.1-5.4A8.5 8.5 0 1 1 21 11.5z"/>') + ' Manda su WhatsApp</a></div>' +
        '<div class="sw-vt-link-a" id="sw-vt-arrivo" hidden></div></div>' +
      '<div class="sw-vt-perche"><h3>Perché si paga ogni mese?</h3>' +
        '<p><b>Il sito è tuo.</b> Testi e foto restano salvati nel tuo pannello anche se smetti, e li scarichi quando vuoi.</p>' +
        '<p><b>Non paghi il sito:</b> paghi perché resti online, sicuro e aggiornato, e perché c’è qualcuno che ti risponde.</p>' +
        '<p><b>Smetti quando vuoi.</b> Il sito resta online fino alla fine del periodo pagato, poi si spegne. Se riprendi, torna com’era.</p>' +
        '<p><b>Il dominio .it è intestato a te.</b></p>' +
        '<p><b>Con l’annuale spendi meno:</b> ' + P0.star.anno + ' € all’anno invece di ' + (P0.star.mese * 12) + '.</p></div>' +
      '<div class="sw-vt-giu"><button type="button" class="sw-vt-btn" id="sw-vt-crea">Crea il tuo sito</button><button type="button" class="sw-vt-btn voto" id="sw-vt-voto-no">Hai già un sito? Scopri il voto</button>' +
        '<ul class="sw-vt-fidati">' + voce('Le richieste arrivano solo a te') + voce('Paghi con carta, protetto da Stripe') + voce('Disdici quando vuoi') + '</ul></div>' +
      '<div class="sw-vt-on"><div class="sw-vt-stat" id="sw-stat" hidden></div><button type="button" class="sw-vt-btn voto" id="sw-vt-voto">Voto del tuo sito</button><button type="button" class="sw-vt-btn" id="sw-vt-modifica">Se vuoi fare delle modifiche entra</button></div>';
    var titolo = griglia.previousElementSibling;
    var prima = (titolo && titolo.classList.contains('dash-quick-title')) ? titolo : griglia;
    prima.parentNode.insertBefore(vt, prima);
    vt.querySelector('#sw-vt-crea').onclick = function () { window.apriSitoWeb(); };
    /* clic su una carta: il questionario si apre con quel piano gia' scelto (idea della vetrina di prima) */
    vt.querySelectorAll('[data-vp]').forEach(function (el) {
      el.onclick = function (e) { e.stopPropagation(); window.apriSitoWeb(el.getAttribute('data-vp')); };
    });
    vt.querySelector('#sw-vt-modifica').onclick = function () { window.apriSitoWeb(); };
    /* 15 dic 2026: il voto si fa sulla pagina /voto-impresa; col sito online il link e' gia' messo e parte da solo */
    var votoVai = function (sito) {
      location.href = '/voto-impresa?' + (sito ? 'sito=' + encodeURIComponent(sito) + '&' : '') + 'torna=' + encodeURIComponent(location.pathname);
    };
    vt.querySelector('#sw-vt-voto').onclick = function () { votoVai(linkVivo()); };
    vt.querySelector('#sw-vt-copia').onclick = copiaLink;
    vt.querySelector('#sw-vt-voto-no').onclick = function () { votoVai(''); };

    var P = window.SITO_PIANI;
    var sec = document.createElement('div');
    sec.className = 'section';
    sec.id = 'sec-sito-web';
    sec.innerHTML =
      '<div class="topbar"><div class="topbar-title" style="display:flex;align-items:center;gap:14px">' +
      '<span onclick="showSection(\'dashboard\')" style="cursor:pointer;color:#7c3aed;font-size:1rem;font-weight:700">← Torna</span>' +
      ic(IC_WEB) + ' Il tuo sito web</div></div>' +
      '<div class="sw-duo"><div class="sw-domande">' +
        '<div class="sw-stato" id="sw-stato"></div>' +

        '<div class="sw-d"><div class="sw-d-tit"><span class="sw-n">1</span>Come vuoi pagare?</div>' +
        '<div class="sw-piani uno">' +
          '<div class="sw-piano" data-p="star">' +
            '<div class="sw-piano-nome">' + P.star.nome + '</div>' +
            '<div class="sw-prezzo">' + P.star.mese + ' € <small>al mese</small></div><div class="sw-anno">oppure ' + P.star.anno + ' € all\'anno</div>' +
            '<ul><li>Il tuo dominio .it e la tua email compresi</li><li>Una pagina per ogni lavoro, foto prima e dopo, pagine per le zone</li><li>I clienti prenotano il sopralluogo</li><li>Vedi quante visite e chiamate ti porta il sito</li><li>Lo mandiamo noi a Google e Bing</li></ul></div>' +
        '</div>' +
        '<div class="sw-periodo"><button type="button" data-per="mese">Pago ogni mese</button><button type="button" data-per="anno">Pago l\'anno intero</button></div>' +
        '</div>' +

        '<div class="sw-d"><div class="sw-d-tit"><span class="sw-n">2</span>L\'indirizzo del sito</div>' +
          '<div class="sw-indirizzo"><input type="text" id="sw-nome" maxlength="40" autocomplete="off" spellcheck="false"><span id="sw-fine">.trovaimpresa.com</span></div>' +
          '<div class="sw-libero" id="sw-libero"></div></div>' +

        '<div class="sw-d"><div class="sw-d-tit"><span class="sw-n">3</span>La frase sotto il tuo nome</div>' +
          '<input type="text" id="sw-frase" maxlength="110" placeholder="Es. Bagni e pavimenti a Rieti, con il preventivo scritto prima di iniziare.">' + aiBtn('frase') + '</div>' +

        '<div class="sw-d"><div class="sw-d-tit"><span class="sw-n">4</span>I tuoi reparti</div>' +
          '<div class="sw-chip" id="sw-lavori"></div>' +
          '<div class="sw-altro"><input type="text" id="sw-lavoro-altro" maxlength="40" placeholder="Un altro reparto…"><button type="button" id="sw-lavoro-add">Aggiungi</button></div>' +
          '<div class="sw-conta" id="sw-conta"></div>' +
          '<div class="sw-sotto">Ogni reparto ha la sua pagina</div>' +
          '<div class="sw-pag-nota">Con una foto, il prezzo o due righe la mandiamo a Google e Bing.</div>' +
          '<div id="sw-pagine"></div></div>' +

        '<div class="sw-d"><div class="sw-d-tit"><span class="sw-n">5</span>Il colore e la grafica<button type="button" class="sw-indietro" id="sw-indietro" style="display:none">' + ic('<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>') + ' Torna a com\'era prima</button></div>' +
          '<div class="sw-sotto" style="margin-top:4px">Com\'è la tua impresa?</div><div class="sw-stili" id="sw-stili"></div>' +
          '<div class="sw-sotto">Oppure scegli tu il colore</div>' +
          '<div class="sw-colori" id="sw-colori"></div>' +
          '<div class="sw-sotto">Pastello</div><div class="sw-colori sei" id="sw-pastello"></div><button type="button" class="sw-tutti" id="sw-tutti"></button>' +
          '<div class="sw-mio" id="sw-mio"></div>' +
          '<div class="sw-sotto">Lo stile</div><div class="sw-rit" id="sw-rit-bordi"></div>' +   /* 25 dic 2026: prima «Card e pulsanti», in fondo */
          '<div class="sw-sotto">La scrittura dei titoli</div><div class="sw-car" id="sw-car"></div>' +
          '<div class="sw-sotto">La parte in alto</div><div class="sw-testate" id="sw-testate"></div>' +
          '<div class="sw-sotto">Le parti del sito</div><div class="sw-sezioni" id="sw-sezioni"></div>' +
          '<div id="sw-ritocchi"><div class="sw-sotto">Chiaro o scuro</div><div class="sw-rit due" id="sw-rit-tema"></div>' +
          '<div class="sw-sotto">La forma dei pulsanti</div><div class="sw-rit" id="sw-rit-pulsanti"></div>' +
          '<div class="sw-sotto">La forma dei riquadri</div><div class="sw-rit" id="sw-rit-angoli"></div>' +
          '<div class="sw-sotto">Le foto dei lavori</div><div class="sw-rit due" id="sw-rit-galleria"></div></div></div>' +

        '<div class="sw-d"><div class="sw-d-tit"><span class="sw-n">6</span>Le foto dei tuoi lavori</div>' +
          '<div class="sw-sotto" style="margin-top:0">Le foto del sito <span class="sw-facolt" id="sw-foto-conta"></span></div>' +
          '<div class="sw-fs" id="sw-fs"></div>' +
          '<div class="sw-fcar"><label class="sw-fcar-btn">' + ic('<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M5 20h14"/>') + ' Carica foto<input type="file" id="sw-fcar" accept="image/*" multiple hidden></label>' +
            '<label class="sw-fcar-gal"><input type="checkbox" id="sw-fgal" checked> Mettile anche nella Galleria del profilo</label></div>' +
          '<div class="sw-sotto">Dalla tua Galleria</div>' +
          '<div class="sw-foto" id="sw-foto"></div></div>' +

        /* 7 dic 2026 (funzione 5): le offerte (locandine) e i PDF da scaricare */
        '<div class="sw-d"><div class="sw-d-tit"><span class="sw-n">7</span>Le tue offerte <span class="sw-facolt">Facoltativo</span></div>' +
          '<div class="sw-of" id="sw-of"></div>' +
          '<div class="sw-fcar"><label class="sw-fcar-btn" id="sw-of-btn">' + ic('<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M5 20h14"/>') + ' Carica una locandina<input type="file" id="sw-of-car" accept="image/*" multiple hidden></label>' +
          '<span class="sw-facolt" id="sw-of-conta"></span></div></div>' +

        '<div class="sw-d"><div class="sw-d-tit"><span class="sw-n">8</span>Documenti da scaricare <span class="sw-facolt">Facoltativo</span></div>' +
          '<div class="sw-doc" id="sw-doc"></div>' +
          '<div class="sw-fcar"><label class="sw-fcar-btn" id="sw-doc-btn">' + ic('<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M5 20h14"/>') + ' Carica un PDF<input type="file" id="sw-doc-car" accept="application/pdf,.pdf" multiple hidden></label>' +
          '<span class="sw-facolt" id="sw-doc-conta"></span></div></div>' +

        '<div class="sw-d"><div class="sw-d-tit"><span class="sw-n">9</span>Come ti contattano i clienti</div>' +
          '<div class="sw-righe">' +
            '<label class="sw-spunta"><input type="checkbox" id="sw-wa-on">WhatsApp<input type="tel" id="sw-wa"></label>' +
            '<label class="sw-spunta"><input type="checkbox" id="sw-tel-on">Telefonata<input type="tel" id="sw-tel"></label>' +
            '<label class="sw-spunta"><input type="checkbox" id="sw-email-on">Email</label>' +
          '</div><div class="sw-num-prof" id="sw-num-prof"></div></div>' +

        '<div class="sw-d"><div class="sw-d-tit"><span class="sw-n">10</span>Due righe su di te</div>' +
          '<textarea id="sw-chi" maxlength="600" data-no-dettato placeholder="Es. Lavoriamo dal 1998, squadra di 5 persone, preventivo gratis in 48 ore."></textarea>' + aiBtn('chi') + '</div>' +

        '<div class="sw-d" id="sw-d-logo"><div class="sw-d-tit"><span class="sw-n">11</span>Il tuo logo</div>' +
          '<div class="sw-social"><div><label for="sw-lg-scritta">Cosa c\'è scritto</label><input type="text" id="sw-lg-scritta" maxlength="40"></div>' +
          '<div><label for="sw-lg-sotto">La riga sotto</label><input type="text" id="sw-lg-sotto" maxlength="40"></div></div>' +
          '<span class="sw-lab">Il disegno</span><div class="sw-icone" id="sw-lg-icone"></div>' +
          '<div class="sw-loghi" id="sw-loghi"></div></div>' +

        '<div class="sw-d" id="sw-d-loca"><div class="sw-d-tit"><span class="sw-n">12</span>La tua locandina</div>' +
          '<div class="sw-loca"><div class="sw-loca-foglio" id="sw-loca"></div>' +
          '<div><button type="button" class="sw-btn blu" id="sw-loca-pdf">' + ic('<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>') + ' Scarica la locandina (PDF)</button>' +
          '<button type="button" class="sw-btn bianco" id="sw-qr-png">' + ic('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>') + ' Scarica il QR del sito</button>' +
          '<button type="button" class="sw-btn bianco" id="sw-cartello-pdf">' + ic('<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>') + ' Cartello di cantiere (PDF)</button>' +
          '<button type="button" class="sw-btn bianco" id="sw-adesivo-pdf">' + ic('<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>') + ' Adesivo per il furgone (PDF)</button>' +
          '<div class="sw-conta" id="sw-loca-nota"></div></div></div></div>' +

        '<div class="sw-d" id="sw-d-email"><div class="sw-d-tit"><span class="sw-n">13</span>L\'email col nome della tua impresa <span class="sw-facolt">Compresa</span></div>' +
          '<div class="sw-righe">' +
            '<label class="sw-spunta"><input type="radio" name="sw-em" value="casella"><span>Una casella vera tutta mia<small class="sw-em-es"></small></span></label>' +
            '<label class="sw-spunta"><input type="radio" name="sw-em" value="inoltro"><span>Che arrivi nella mia email di sempre</span></label>' +
            '<label class="sw-spunta"><input type="radio" name="sw-em" value="no"><span>Non mi serve</span></label>' +
          '</div></div>' +

        '<div class="sw-d" id="sw-d-maps" style="border-top-color:#0a7a3a"><div class="sw-d-tit"><span class="sw-n" style="background:#0a7a3a">12</span>Fatti trovare su Google Maps <span class="sw-facolt">Gratis</span></div>' +
          '<p class="sw-mp-intro">Chi cerca un\'impresa vicino a casa guarda prima la mappa di Google. Con la tua scheda compari lì, con il link al tuo sito.</p>' +
          '<ol class="sw-mp-passi">' +
            '<li><span>Tocca <b>Apri Google</b> qui sotto ed entra con il tuo account Google (Gmail).</span></li>' +
            '<li><span>Scrivi il <b>nome della tua impresa</b> e scegli la categoria, per esempio «Impresa edile».</span></li>' +
            '<li><span>Se i clienti non vengono da te, rispondi <b>No</b> alla sede e scrivi le <b>zone dove lavori</b>.</span></li>' +
            '<li><span>Nel campo <b>Sito web</b> incolla il tuo indirizzo. Tocca <b>Copia il link</b> qui sotto, poi incolla.</span></li>' +
            '<li><span>Google ti chiede di <b>verificare</b> che l\'impresa è tua (codice per telefono, email o video). Segui quello che ti chiede.</span></li>' +
            '<li><span>Carica <b>10 foto</b> dei tuoi lavori finiti. Le trovi già nella tua Galleria.</span></li>' +
          '</ol>' +
          '<div class="sw-mp-nota">Google controlla la scheda: ci può volere qualche giorno prima che compaia su Maps.</div>' +
          '<div class="sw-mp-btn">' +
            '<a class="sw-btn blu" id="sw-mp-apri" href="https://business.google.com/it/business-profile/" target="_blank" rel="noopener">' + ic('<path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.6"/>') + ' Apri Google</a>' +
            '<button type="button" class="sw-btn bianco" id="sw-mp-copia">' + ic('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>') + ' Copia il link del tuo sito</button>' +
          '</div></div>' +

        '<div class="sw-d" style="border-top-color:#7c3aed"><div class="sw-d-tit">Facebook e Instagram <span class="sw-facolt">Facoltativo</span></div>' +
          '<div class="sw-social"><div><label for="sw-fb">Facebook</label><input type="text" id="sw-fb" placeholder="facebook.com/..."></div>' +
          '<div><label for="sw-ig">Instagram</label><input type="text" id="sw-ig" placeholder="instagram.com/..."></div></div></div>' +

        /* 8 dic 2026: senza dati per la fattura non si paga (Lucia: fattura a ogni incasso).
           Modulo comune in js/dati-fattura-modulo.js; se li ha gia' si vede il riepilogo. */
        '<div class="sw-d" id="sw-d-fatt" style="border-top-color:#0a7a3a"><div class="sw-d-tit">Dati per la fattura <span class="sw-facolt">Li scrivi una volta sola</span></div>' +
          '<div id="sw-fatt"></div></div>' +

        /* 10 dic 2026: i dati che Aruba vuole per registrare il .it (js/dominio-intestatario.js).
           Senza, TrovaImpresa Studio Web non si paga (il server ricontrolla). */
        '<div class="sw-d" id="sw-d-dom" style="border-top-color:#0a7a3a"><div class="sw-d-tit">Intestatario del dominio .it <span class="sw-facolt">Obbligatorio</span></div>' +
          '<p style="font-size:16px;color:#3f4652;margin:-4px 0 16px">Il dominio <b id="sw-dom-nome"></b> è intestato a te. Il Registro .it vuole questi dati.</p>' +
          '<div id="sw-dom"></div></div>' +

        '<div class="sw-d sw-lista" id="sw-lista"></div>' +
        '<div class="sw-msg" id="sw-msg"></div>' +
        '<div class="sw-azioni">' +
          '<button type="button" class="sw-btn bianco" id="sw-vedi">' + ic('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>') + ' Vedi il sito</button>' +
          '<button type="button" class="sw-btn blu" id="sw-attiva">Attiva il sito</button>' +
        '</div>' +
      '</div>' +

      '<div class="sw-vede">' +
        '<div class="sw-vede-testa">' + ic(IC_WEB) + ' Come viene <b id="sw-url"></b></div>' +
        '<div class="sw-vista" id="sw-vista"><button type="button" class="on" data-v="pc">' + ic(IC_WEB) + ' Computer</button>' +
          '<button type="button" data-v="tel">' + ic('<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>') + ' Telefono</button></div>' +
        '<div class="sw-vivo" id="sw-vivo"><div class="sw-vivo-sc" id="sw-vivo-sc"><iframe id="sw-vivo-f" title="Il tuo sito, come viene" src="/sito/anteprima?bozza=1"></iframe></div></div>' +
        '<div class="sw-m" id="sw-m">' +
          '<div class="sw-m-head" id="sw-m-head"><div class="sw-m-testo"><div class="sw-m-tondo" id="sw-m-tondo"></div><div class="sw-m-nome" id="sw-m-nome"></div><div class="sw-m-citta" id="sw-m-citta"></div>' +
          '<div class="sw-m-frase" id="sw-m-frase"></div><div class="sw-m-btn" id="sw-m-btn"></div></div><div class="sw-m-lato" id="sw-m-lato"></div></div>' +
          '<div id="sw-m-sezioni"></div>' +
          '<div class="sw-m-bollino">Ci trovi su <b>Trova<i>Impresa</i></b></div>' +
        '</div>' +
        '<div class="sw-vede-piede" id="sw-vede-piede">Nome, logo, città e recensioni li prendiamo dal tuo profilo.</div>' +
      '</div></div>';
    main.appendChild(sec);
    /* non dove non c'e' niente da salvare: locandina (si scarica), Google Maps (sono istruzioni), lista finale */
    var SALVA = '<div class="sw-salva"><button type="button">Salva le modifiche</button></div>';
    sec.querySelectorAll('.sw-d:not(#sw-d-loca):not(#sw-d-maps):not(#sw-lista)').forEach(function (d) {
      d.insertAdjacentHTML('beforeend', SALVA);
      /* il punto 5 e' lungo: un pulsante anche a meta', dopo colore, stile e scritture */
      if (d.contains($('sw-car'))) $('sw-car').insertAdjacentHTML('afterend', SALVA);
      d.querySelectorAll('.sw-salva button').forEach(function (b) { b.onclick = function () { salvaParte(b, d.id); }; });
    });
    if (window.DatiFattura) S.fatt = window.DatiFattura.crea($('sw-fatt'));
    if (window.DominioIntestatario) S.dom = window.DominioIntestatario.crea($('sw-dom'));
    /* 11 dic 2026: mentre scrive i Dati per la fattura, la sede legale del dominio si riempie da sola */
    if (S.dom && S.fatt && S.fatt.bozza) $('sw-fatt').addEventListener('input', function () { S.dom.fattura(S.fatt.bozza()); });
    lega(sec);
    vivoLega(sec);
  }

  function $(id) { return document.getElementById(id); }
  function impresa() { try { return (typeof impresaCorrente !== 'undefined' && impresaCorrente) || null; } catch (e) { return null; } }
  function client() { try { return (typeof sb !== 'undefined' && sb) || null; } catch (e) { return null; } }
  function nomeImpresa(i) { return (i && (i.nome_attivita || i.nome)) || 'La tua impresa'; }
  function iniziali(n) {
    var p = String(n || '').replace(/[^A-Za-zÀ-ÿ0-9 ]/g, ' ').split(/\s+/).filter(function (x) { return x && !/^(srl|snc|sas|spa|di|e|la|il)$/i.test(x); });
    return ((p[0] || '?')[0] + (p[1] ? p[1][0] : '')).toUpperCase();
  }
  function max() { return window.SITO_PIANI[S.piano]; }
  function messaggio(t, ok) { var m = $('sw-msg'); m.className = 'sw-msg ' + (ok ? 'ok' : 'ko'); m.textContent = t; }
  function togliMessaggio() { var m = $('sw-msg'); m.className = 'sw-msg'; m.textContent = ''; }

  /* ------------------------------------------------- «Scrivimelo tu» (idea 4, 11 dic 2026)
     L'AI scrive solo una PROPOSTA sotto il campo. Nel campo entra solo con «Usa questo»
     (che fa scattare l'oninput di sempre: S si aggiorna come se l'avesse scritto lui).
     La function è ai-claude.js, azione «sito-testo»: le regole (niente prezzi, niente
     numeri o anni inventati) stanno LÀ, non qui, così nessuno le toglie dal browser. */
  function aiCampo(b) {
    var c = b.getAttribute('data-ai');
    if (c === 'frase') return $('sw-frase');
    if (c === 'chi') return $('sw-chi');
    var det = b.closest('details');
    return det ? det.querySelector('[data-k=' + c + ']') : null;
  }
  function aiEtichetta(b) {
    var f = aiCampo(b), sp = b.querySelector('span');
    if (f && sp) sp.textContent = f.value.trim() ? 'Sistemamelo tu' : 'Scrivimelo tu';
  }
  function aiEtichette(sec) { sec.querySelectorAll('.sw-ai').forEach(aiEtichetta); }
  async function aiChiedi(b, prima) {
    var f = aiCampo(b), box = b.parentNode.nextElementSibling;
    if (!f || !box) return;
    var i = impresa() || {}, c = b.getAttribute('data-ai'), det = b.closest('details');
    var dati = {
      campo: c, nome: nomeImpresa(i), citta: i.citta || '', mestiere: mestiereBello(i),
      lavori: S.lavori.slice(0, 12), lavoro: det ? det.getAttribute('data-l') : '',
      testo: f.value.trim(), frase: S.frase.trim(), chi: S.chi.trim(),
      dueRighe: det ? (det.querySelector('[data-k=t]').value || '').trim() : '',
      max: parseInt(f.getAttribute('maxlength') || '0', 10) || (c === 'v' ? 400 : 500),
      prima: prima || ''
    };
    b.disabled = true;
    box.hidden = false;
    box.innerHTML = '<div class="sw-ai-tit">Sto scrivendo…</div>';
    var ris = '', err = '';
    try {
      var h = { 'Content-Type': 'application/json' };
      var cl = client();
      if (cl) { var se = await cl.auth.getSession(); var tk = se && se.data && se.data.session && se.data.session.access_token; if (tk) h.Authorization = 'Bearer ' + tk; }
      var r = await fetch('/.netlify/functions/ai-claude', { method: 'POST', headers: h, body: JSON.stringify({ azione: 'sito-testo', prompt: JSON.stringify(dati) }) });
      var d = await r.json().catch(function () { return null; });
      if (r.status === 429) err = 'Per oggi hai usato tutti gli aiuti dell\'AI. Riprova domani.';
      else if (!r.ok || !d || !d.risposta) err = (d && d.error) || 'Non sono riuscito a scrivere. Riprova.';
      else ris = String(d.risposta).trim();
    } catch (e) { err = 'Connessione assente. Riprova.'; }
    b.disabled = false;
    if (err) {
      box.innerHTML = '<div class="sw-ai-ko">' + esc(err) + '</div><div class="sw-ai-bot"><button type="button" class="no" data-ai-no>Chiudi</button></div>';
      return;
    }
    if (dati.max) ris = ris.slice(0, dati.max);
    box.setAttribute('data-prop', ris);
    /* «Cosa comprende»: una voce per riga, col pallino (sul telefono le righe si leggevano attaccate) */
    var mostra = c === 'v'
      ? '<ul class="sw-ai-testo">' + ris.split('\n').map(function (r) { return r.trim(); }).filter(Boolean).map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>'
      : '<div class="sw-ai-testo">' + esc(ris) + '</div>';
    box.innerHTML = '<div class="sw-ai-tit">Ti propongo questo</div>' + mostra +
      '<div class="sw-ai-bot"><button type="button" class="si" data-ai-si>Usa questo</button><button type="button" data-ai-altra>Un\'altra</button><button type="button" class="no" data-ai-no>No, grazie</button></div>';
  }
  function aiLega(sec) {
    sec.addEventListener('input', function (e) {
      var t = e.target; if (!t || !t.matches('#sw-frase,#sw-chi,[data-k=t],[data-k=v]')) return;
      var b = t.parentNode.querySelectorAll('.sw-ai');
      b.forEach(function (x) { if (aiCampo(x) === t) aiEtichetta(x); });
    });
    sec.addEventListener('click', function (e) {
      var b = e.target.closest('.sw-ai');
      if (b) { e.preventDefault(); aiChiedi(b, ''); return; }
      var box = e.target.closest('.sw-ai-box'); if (!box) return;
      var bt = box.previousElementSibling.querySelector('.sw-ai');
      if (e.target.closest('[data-ai-no]')) { box.hidden = true; box.innerHTML = ''; return; }
      if (e.target.closest('[data-ai-altra]')) { aiChiedi(bt, box.getAttribute('data-prop') || ''); return; }
      if (e.target.closest('[data-ai-si]')) {
        var f = aiCampo(bt); if (!f) return;
        f.value = box.getAttribute('data-prop') || '';
        f.dispatchEvent(new Event('input', { bubbles: true }));
        box.hidden = true; box.innerHTML = '';
      }
    });
  }

  function lega(sec) {
    aiLega(sec);
    listaLega(sec);
    sec.querySelectorAll('.sw-piano').forEach(function (p) {
      p.onclick = function () {
        if (S.riga && S.riga.stato === 'attivo') return;   /* il piano acceso lo cambia Stripe */
        S.piano = p.dataset.p;
        var lim = max();
        if (S.lavori.length > lim.lavori) S.lavori = S.lavori.slice(0, lim.lavori);
        if (S.foto.length > lim.foto) S.foto = S.foto.slice(0, lim.foto);
        controllaLibero();   /* Base e Star controllano cose diverse (il .it) */
        disegna();
      };
    });
    sec.querySelectorAll('.sw-periodo button').forEach(function (b) {
      b.onclick = function () { if (S.riga && S.riga.stato === 'attivo') return; S.periodo = b.dataset.per; disegna(); };
    });
    $('sw-nome').oninput = function () {
      var v = this.value.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9-]/g, '');
      if (v !== this.value) this.value = v;
      S.indirizzo = v;
      controllaLibero();
      disegna();
    };
    $('sw-frase').oninput = function () { S.frase = this.value; disegnaVede(); };
    $('sw-lavoro-add').onclick = function () {
      var t = $('sw-lavoro-altro').value.trim();
      if (!t) return;
      if (S.lavori.indexOf(t) < 0) {
        if (S.lavori.length >= max().lavori) { messaggio('Puoi avere al massimo ' + max().lavori + ' reparti: togline uno.', false); return; }
        S.lavori.push(t);
      }
      $('sw-lavoro-altro').value = '';
      togliMessaggio();
      disegna();
    };
    $('sw-wa-on').onchange = function () { S.wa.on = this.checked; disegnaVede(); numeroProfilo(); };
    $('sw-tel-on').onchange = function () { S.tel.on = this.checked; disegnaVede(); numeroProfilo(); };
    $('sw-email-on').onchange = function () { S.email.on = this.checked; disegnaVede(); };
    $('sw-wa').oninput = function () { S.wa.numero = this.value; numeroProfilo(); };
    $('sw-tel').oninput = function () { S.tel.numero = this.value; numeroProfilo(); };
    $('sw-chi').oninput = function () { S.chi = this.value; disegnaSezioni(); disegnaVede(); };
    sec.querySelectorAll('input[name=sw-em]').forEach(function (r) { r.onchange = function () { S.emailImpresa = this.value; }; });
    $('sw-fb').oninput = function () { S.fb = this.value; };
    $('sw-ig').oninput = function () { S.ig = this.value; };
    $('sw-lg-scritta').oninput = function () { S.logo.scritta = this.value; disegnaLogo(); };
    $('sw-lg-sotto').oninput = function () { S.logo.sotto = this.value; disegnaLogo(); };
    $('sw-loca-pdf').onclick = scaricaLocandina;
    $('sw-qr-png').onclick = scaricaQr;
    $('sw-cartello-pdf').onclick = function () { scaricaStampa('sw-cartello-pdf', 'sitoCartelloPdf', 'cartello-cantiere-'); };
    $('sw-adesivo-pdf').onclick = function () { scaricaStampa('sw-adesivo-pdf', 'sitoAdesivoPdf', 'adesivo-furgone-'); };
    $('sw-mp-copia').onclick = async function () {
      if (!(S.riga && S.riga.dominio) && !S.indirizzo) { messaggio('Prima scegli l\'indirizzo del sito (riquadro 2): poi copi il link.', false); return; }
      var u = urlSito();
      try { await navigator.clipboard.writeText(u); messaggio('Link copiato: ' + u, true); }
      catch (e) { messaggio('Non riesco a copiare. Il link è: ' + u, false); }
    };
    $('sw-vedi').onclick = vediSito;
    $('sw-indietro').onclick = tornaComeraPrima;
    $('sw-attiva').onclick = attiva;
  }

  function controllaLibero() {
    clearTimeout(S.liberoTimer);
    var el = $('sw-libero');
    if (!/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(S.indirizzo)) {
      S.libero = false; el.className = 'sw-libero no';
      el.textContent = S.indirizzo.length < 3 ? 'Almeno 3 lettere' : 'Solo lettere, numeri e trattini';
      return;
    }
    el.className = 'sw-libero'; el.textContent = '';
    S.liberoTimer = setTimeout(async function () {
      var c = client(); if (!c) return;
      var nome = S.indirizzo;
      var piano = S.piano;
      var r = await c.rpc('sito_indirizzo_libero', { _nome: nome });
      if (nome !== S.indirizzo || piano !== S.piano) return;
      S.libero = !r.error && r.data === true;
      if (!S.libero) { el.className = 'sw-libero no'; el.textContent = 'Già preso: prova un altro nome'; return; }
      /* 6 dic 2026, difetto (b): con TrovaImpresa Studio Web il .it deve essere libero DAVVERO,
         non solo nella nostra tabella. Chiede al Registro .it (netlify/functions/dominio-libero.js).
         Un .it gia' comprato per QUESTO sito e' suo: non si richiede. */
      if (piano === 'star' && !(S.riga && S.riga.stato !== 'bozza' && S.riga.dominio === nome + '.it')) {
        el.className = 'sw-libero'; el.textContent = 'Controllo ' + nome + '.it…';
        var j = null;
        try { j = await (await fetch('/.netlify/functions/dominio-libero?nome=' + encodeURIComponent(nome))).json(); } catch (e) { j = null; }
        if (nome !== S.indirizzo || piano !== S.piano) return;
        if (j && j.libero === false) {
          S.libero = false; el.className = 'sw-libero no';
          el.textContent = nome + '.it è già di qualcun altro: prova un altro nome';
          return;
        }
        el.className = 'sw-libero';
        el.textContent = (j && j.libero === true) ? '✓ ' + nome + '.it è libero, è tuo' : '✓ Libero. Il .it lo ricontrolliamo noi prima di registrarlo';
        return;
      }
      el.className = 'sw-libero';
      el.textContent = '✓ Libero, è tuo';
    }, 400);
  }

  function lavoriProposti() {
    var i = impresa() || {};
    var base = (i.tipo === 'professionista') ? window.SITO_LAVORI.professionista : window.SITO_LAVORI.edili;
    var edile = i.tipo !== 'professionista';
    var nome = function (x) { return (edile && window.sitoLavoroNome(x)) || x; };
    var dal = [];
    (Array.isArray(i.mestieri) ? i.mestieri : []).concat(i.mestiere ? [i.mestiere] : []).forEach(function (m) {
      m = String(m || '').replace(/[-_]/g, ' ').trim();
      if (m) dal.push(nome(m.charAt(0).toUpperCase() + m.slice(1)));
    });
    /* 11 dic 2026: la descrizione NON si legge (Alex: un'impresa nomina anche lavori che non fa
       lei, es. i serramenti). Si tolgono solo i doppioni col nome della lista. */
    var tutti = [], chiave = function (x) { return nome(x).toLowerCase(); };
    S.lavori.concat(dal, base).forEach(function (x) {
      if (x && !tutti.some(function (y) { return chiave(y) === chiave(x); })) tutti.push(x);
    });
    return tutti;
  }

  /* 6 dic 2026 sera — UNA PAGINA PER OGNI LAVORO. Si ridisegna solo se cambiano i lavori
     scelti o le foto (scrivendo non si perde il punto dove si sta scrivendo). */
  function pagina(l) { if (!S.pagine[l]) S.pagine[l] = { t: '', v: [], f: [] }; if (!Array.isArray(S.pagine[l].f)) S.pagine[l].f = []; return S.pagine[l]; }
  /* 12 dic 2026: la pagina del reparto c'e' SEMPRE; va su Google se ha almeno una foto, il prezzo o due righe */
  function suGoogle(P) {
    return !!(String(P.t || '').trim() || (P.f || []).length || (typeof P.prezzo === 'number' && P.prezzo > 0) ||
      (P.pd || []).some(function (y) { return y.p && y.d; }));
  }
  function statoPagina(det) {
    var P = pagina(det.getAttribute('data-l')), on = suGoogle(P), n = String(P.t || '').replace(/\s+/g, ' ').trim().length;
    var st = det.querySelector('.sw-pag-st'), co = det.querySelector('.sw-pag-conta');
    st.className = 'sw-pag-st' + (on ? ' on' : '');
    st.textContent = on ? 'Su Google' : 'Non su Google';
    co.textContent = n ? n + ' lettere' : '';
  }
  /* numeri all'italiana («12.500,00» = 12500): numeroItaliano dei pannelli, poi euro interi */
  function soloCifre(v) {
    var t = String(v || '').replace(/[€\s]/g, ''), n;
    if (typeof window.numeroItaliano === 'function') n = window.numeroItaliano(t);
    else n = parseFloat(t.replace(/\./g, '').replace(',', '.'));
    n = Math.round(Number(n));
    return isFinite(n) && n > 0 ? n : null;
  }
  function euroTesto(n) { return n ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : ''; }
  function disegnaRecensioni(box, P) {
    var R = S.recensioni || [];
    if (!R.length) { box.innerHTML = '<div class="sw-rec-vuoto">Non hai ancora recensioni confermate.</div>'; return; }
    var scelta = typeof P.r === 'number' && R.some(function (x) { return x.id === P.r; }) ? P.r : null;
    box.innerHTML = '<div class="sw-rec"><button type="button" data-r=""' + (scelta ? '' : ' class="on"') + '><b>Nessuna</b></button>' + R.map(function (x) {
      return '<button type="button" data-r="' + x.id + '"' + (scelta === x.id ? ' class="on"' : '') + '><b>' + esc(x.nome_cliente || 'Cliente') +
        (x.stelle ? ' <span class="sw-rec-st">' + new Array(Math.max(1, Math.min(5, Math.round(x.stelle))) + 1).join('<svg viewBox="0 0 24 24" width="17" height="17"><path fill="#f5b50a" d="M12 2.5l2.9 6.2 6.6.7-4.9 4.5 1.4 6.6L12 17.2 6 20.5l1.4-6.6L2.5 9.4l6.6-.7z"/></svg>') + '</span>' : '') + '</b><small>' + esc(String(x.testo || '').slice(0, 140)) + '</small></button>';
    }).join('') + '</div>';
    box.querySelectorAll('[data-r]').forEach(function (b) {
      b.onclick = function () {
        var v = b.getAttribute('data-r');
        if (v) P.r = +v; else delete P.r;
        disegnaRecensioni(box, P);
      };
    });
  }
  function disegnaPagine() {
    var box = $('sw-pagine'); if (!box) return;
    var foto = S.fotoDisponibili.slice(0, 30), M = window.SITO_PAGINA_MAX;
    var chiave = S.lavori.join('|') + '#' + foto.join('|') + '#' + (S.recensioni || []).map(function (x) { return x.id; }).join(',');
    if (chiave === S.pagineChiave && box.children.length) return;
    var aperti = {};
    box.querySelectorAll('details[open]').forEach(function (d) { aperti[d.getAttribute('data-l')] = 1; });
    S.pagineChiave = chiave;
    var N = S.lavori.length;
    box.innerHTML = S.lavori.map(function (l, k) {
      var P = pagina(l);
      /* le foto scelte in cima (le ultime scelte per prime), poi le altre della Galleria */
      var lista = (P.f || []).filter(function (u) { return foto.indexOf(u) >= 0; }).concat(foto.filter(function (u) { return (P.f || []).indexOf(u) < 0; }));
      return '<details class="sw-pag" data-l="' + esc(l) + '"' + (aperti[l] ? ' open' : '') + '><summary><span class="sw-rep-n">' + (k + 1) + '</span><span class="sw-rep-nome">' + esc(l) + '</span>' +
        '<span class="sw-rep-su"><button type="button" data-su="-1" aria-label="Sposta su"' + (k ? '' : ' disabled') + '>↑</button><button type="button" data-su="1" aria-label="Sposta giù"' + (k < N - 1 ? '' : ' disabled') + '>↓</button></span>' +
        '<span class="sw-pag-st"></span></summary><div class="sw-pag-in">' +
        '<div class="sw-rep-due"><div><label>Prezzo a partire da <span class="sw-facolt">Facoltativo</span></label><div class="sw-rep-campo"><span>da</span><input type="text" inputmode="numeric" data-k="prezzo" maxlength="9" placeholder="Es. 3.500" value="' + euroTesto(P.prezzo) + '"><span>€</span></div></div>' +
        '<div><label>Quanto ci vuole <span class="sw-facolt">Facoltativo</span></label><div class="sw-rep-campo"><span>circa</span><input type="text" inputmode="numeric" data-k="giorni" maxlength="3" placeholder="Es. 10" value="' + (P.giorni || '') + '"><span>giorni</span></div></div></div>' +
        '<label>Due righe su questo reparto <span class="sw-facolt">Facoltativo</span></label><textarea rows="4" data-k="t" maxlength="' + M.t + '" placeholder="Es. Rifacciamo il bagno completo in circa 10 giorni: tubi, scarichi, piastrelle e sanitari nuovi.">' + esc(P.t || '') + '</textarea>' +
        '<div class="sw-pag-conta"></div>' +
        aiBtn('t') +
        '<label>Cosa comprende <span class="sw-facolt">Facoltativo</span></label><textarea rows="3" data-k="v" placeholder="Una voce per riga, es. Tubi e scarichi nuovi">' + esc((P.v || []).join('\n')) + '</textarea>' +
        aiBtn('v') +
        (foto.length ? '<label>Le foto di questo reparto <span class="sw-facolt">Facoltativo</span></label><div class="sw-pag-foto">' + lista.map(function (u) {
          return '<div class="' + ((P.f || []).indexOf(u) >= 0 ? 'on' : '') + '" data-u="' + esc(u) + '" style="background-image:url(\'' + esc(u).replace(/'/g, '%27') + '\')"></div>';
        }).join('') + '</div>' : '') +
        '<label>Prima e dopo <span class="sw-facolt">Facoltativo</span></label><div class="sw-pd-box"></div>' +
        '<label>La recensione da mostrare <span class="sw-facolt">Facoltativo</span></label><div class="sw-rec-box"></div>' +
        '<button type="button" class="sw-rep-togli">Togli questo reparto</button>' +
        '</div></details>';
    }).join('');
    box.querySelectorAll('details').forEach(function (det) {
      var P = pagina(det.getAttribute('data-l'));
      statoPagina(det);
      disegnaPd(det.querySelector('.sw-pd-box'), P);
      disegnaRecensioni(det.querySelector('.sw-rec-box'), P);
      var l = det.getAttribute('data-l');
      det.querySelectorAll('[data-su]').forEach(function (b) {
        b.onclick = function (e) {
          e.preventDefault(); e.stopPropagation();
          var k = S.lavori.indexOf(l), j = k + (+b.getAttribute('data-su'));
          if (k < 0 || j < 0 || j >= S.lavori.length) return;
          S.lavori.splice(k, 1); S.lavori.splice(j, 0, l);
          disegna();
        };
      });
      det.querySelector('.sw-rep-togli').onclick = function () {
        var k = S.lavori.indexOf(l); if (k < 0) return;
        S.lavori.splice(k, 1); togliMessaggio(); disegna();
      };
      det.querySelector('[data-k=prezzo]').oninput = function () {
        var n = soloCifre(this.value); if (n && n > 10000000) n = 10000000;
        if (n) P.prezzo = n; else delete P.prezzo; statoPagina(det);
      };
      det.querySelector('[data-k=prezzo]').onblur = function () { this.value = euroTesto(P.prezzo); };
      det.querySelector('[data-k=giorni]').oninput = function () {
        var n = soloCifre(this.value); if (n && n > 999) n = 999;
        if (n) P.giorni = n; else delete P.giorni;
      };
      det.querySelector('[data-k=t]').oninput = function () { P.t = this.value; statoPagina(det); };
      det.querySelector('[data-k=v]').oninput = function () {
        P.v = this.value.split('\n').map(function (x) { return x.trim().slice(0, M.voce); }).filter(Boolean).slice(0, M.voci);
      };
      det.querySelectorAll('.sw-pag-foto div').forEach(function (d) {
        d.onclick = function () {
          var u = d.getAttribute('data-u'), k = P.f.indexOf(u);
          if (k >= 0) P.f.splice(k, 1);
          else if (P.f.length < M.foto) P.f.unshift(u);
          else { messaggio('Al massimo ' + M.foto + ' foto per ogni lavoro.', false); return; }
          togliMessaggio();
          d.classList.toggle('on', k < 0);
          statoPagina(det);
        };
      });
    });
  }
  /* 6 dic 2026 notte — PRIMA E DOPO dentro ogni lavoro: P.pd = [{p, d, z, e, a}]
     (regola di cosa si vede sul sito: sitoPd in js/sito-web-comune.js).
     Le foto vanno nel deposito pubblico «foto-lavori», cartella dell'impresa, nome
     «sito-pd-…»: quelle non piu' usate si tolgono dopo il salvataggio (pdPulisci). */
  function disegnaPd(box, P) {
    if (!box) return;
    var M = window.SITO_PD_MAX;
    if (!Array.isArray(P.pd)) P.pd = [];
    box.innerHTML = '<div class="sw-pd-lista">' + P.pd.map(function (y, k) {
      var f = function (q, tit) {
        var u = y[q] || '';
        return '<label class="sw-pd-f ' + q + (u ? ' pieno' : '') + '"' + (u ? ' style="background-image:url(\'' + esc(u).replace(/'/g, '%27') + '\')"' : '') + '><span>' + tit + '</span>' +
          (y['_' + q] ? 'Carico…' : (u ? '' : '+ Foto ' + tit.toLowerCase())) + '<input type="file" accept="image/*" data-k="' + k + '" data-q="' + q + '"></label>';
      };
      return '<div class="sw-pd"><div class="sw-pd-foto">' + f('p', 'Prima') + f('d', 'Dopo') + '</div>' +
        '<label>Dove (paese o quartiere)</label><input type="text" data-k="' + k + '" data-c="z" maxlength="' + M.z + '" placeholder="Es. Cittaducale" value="' + esc(y.z || '') + '">' +
        '<label>Com’era</label><textarea rows="2" data-k="' + k + '" data-c="e" maxlength="' + M.e + '" placeholder="Es. Piastrelle rotte e la vasca che perdeva.">' + esc(y.e || '') + '</textarea>' +
        '<label>Cosa abbiamo fatto</label><textarea rows="2" data-k="' + k + '" data-c="a" maxlength="' + M.e + '" placeholder="Es. Doccia al posto della vasca, tubi e piastrelle nuove.">' + esc(y.a || '') + '</textarea>' +
        '<div class="sw-pd-giu"><button type="button" class="sw-pd-togli" data-k="' + k + '">Togli</button></div></div>';
    }).join('') + '</div>' +
      (P.pd.length < M.n ? '<button type="button" class="sw-pd-add">+ Aggiungi un prima e dopo</button>' : '');
    box.querySelectorAll('[data-c]').forEach(function (el) {
      el.oninput = function () { P.pd[+el.getAttribute('data-k')][el.getAttribute('data-c')] = el.value; };
    });
    box.querySelectorAll('.sw-pd-togli').forEach(function (b) {
      b.onclick = function () { P.pd.splice(+b.getAttribute('data-k'), 1); disegnaPd(box, P); };
    });
    var add = box.querySelector('.sw-pd-add');
    /* le ultime aggiunte in cima */
    if (add) add.onclick = function () { P.pd.unshift({ p: '', d: '', z: '', e: '', a: '' }); disegnaPd(box, P); };
    box.querySelectorAll('input[type=file]').forEach(function (inp) {
      inp.onchange = function () {
        var file = inp.files && inp.files[0]; if (!file) return;
        var y = P.pd[+inp.getAttribute('data-k')], q = inp.getAttribute('data-q');
        pdCarica(file, y, q, function () { disegnaPd(box, P); });
      };
    });
  }
  async function pdCarica(file, y, q, ridisegna) {
    var c = client(), i = impresa();
    if (!c || !i) return;
    togliMessaggio();
    y['_' + q] = 1; ridisegna();
    try {
      var prep = (typeof preparaFileUpload === 'function') ? await preparaFileUpload(file) : { file: file, compressa: false };
      if (prep.errore) throw new Error(prep.errore);
      var ext = prep.compressa ? 'jpg' : ((file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg');
      var path = String(i.id) + '/sito-pd-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.' + ext;
      var up = await c.storage.from('foto-lavori').upload(path, prep.file, { upsert: false, contentType: prep.compressa ? 'image/jpeg' : (file.type || 'image/jpeg'), cacheControl: '31536000' });
      if (up.error) throw new Error(up.error.message);
      var url = c.storage.from('foto-lavori').getPublicUrl(path).data.publicUrl;
      y[q] = url;
      S.pdCaricate = S.pdCaricate || [];
      S.pdCaricate.push(url);
    } catch (e) {
      messaggio('Non sono riuscito a caricare la foto: ' + ((e && e.message) || 'riprova') + '.', false);
    }
    delete y['_' + q];
    ridisegna();
  }
  /* 7 dic 2026 (funzione 5): LE FOTO DEL SITO.
     S.foto = l'ordine in cui si vedono sul sito. Si caricano da qui:
     - «anche nella Galleria»: file «sito-g-» + riga in lavori_foto (resta in Galleria);
     - solo nel sito: file «sito-f-», che si butta dal deposito quando nessun sito lo usa piu'.
     «Togli» leva la foto dal sito; quelle della Galleria restano in Galleria. */
  var IC_SX = '<path d="m15 18-6-6 6-6"/>', IC_DX = '<path d="m9 18 6-6-6-6"/>', IC_VIA = '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>';
  function soloSito(u) { return String(u || '').indexOf('/sito-f-') >= 0; }
  function disegnaFoto(lim) {
    var fs = $('sw-fs'), fbox = $('sw-foto');
    fs.innerHTML = S.foto.length ? S.foto.map(function (u, k) {
      var su = String(u).indexOf('blob:') === 0;
      return '<div class="f' + (su ? ' su' : '') + '" style="background-image:url(\'' + esc(u).replace(/'/g, '%27') + '\')">' +
        '<span class="n">' + (k + 1) + '</span>' + (soloSito(u) ? '<span class="solo">Solo nel sito</span>' : '') +
        (su ? '' : '<div class="bb"><button type="button" data-sp="-1" data-k="' + k + '" title="Più avanti"' + (k === 0 ? ' disabled' : '') + '>' + ic(IC_SX) + '</button>' +
          '<button type="button" data-sp="1" data-k="' + k + '" title="Più indietro"' + (k === S.foto.length - 1 ? ' disabled' : '') + '>' + ic(IC_DX) + '</button>' +
          '<button type="button" class="via" data-via="' + k + '">' + ic(IC_VIA) + '<span>Togli</span></button></div>') + '</div>';
    }).join('') : '<div class="vuota">Nessuna foto scelta: il sito mostra le ultime della tua Galleria.</div>';
    fs.querySelectorAll('[data-sp]').forEach(function (b) {
      b.onclick = function () {
        var k = +b.dataset.k, j = k + (+b.dataset.sp), t = S.foto[k];
        if (j < 0 || j >= S.foto.length) return;
        S.foto[k] = S.foto[j]; S.foto[j] = t; disegna();
      };
    });
    fs.querySelectorAll('[data-via]').forEach(function (b) {
      b.onclick = function () { S.foto.splice(+b.dataset.via, 1); togliMessaggio(); disegna(); };
    });
    $('sw-foto-conta').textContent = S.foto.length + ' su ' + lim.foto;
    var gal = S.fotoDisponibili.filter(function (u) { return S.foto.indexOf(u) < 0; });
    fbox.innerHTML = gal.length ? gal.map(function (u) {
      return '<div data-u="' + esc(u) + '" title="Aggiungi al sito" style="background-image:url(\'' + esc(u).replace(/'/g, '%27') + '\')"></div>';
    }).join('') : '<div class="sw-vuoto" style="opacity:1;aspect-ratio:auto;cursor:default;background:none;grid-column:1/-1">' + (S.fotoDisponibili.length ? 'Sono già tutte nel sito.' : 'La Galleria è vuota.') + '</div>';
    fbox.querySelectorAll('div[data-u]').forEach(function (d) {
      d.onclick = function () {
        if (S.foto.length >= lim.foto) { messaggio('Nel sito ci stanno ' + lim.foto + ' foto: togline una.', false); return; }
        S.foto.push(d.getAttribute('data-u')); togliMessaggio(); disegna();
      };
    });
    var inp = $('sw-fcar');
    inp.onchange = function () { var l = Array.prototype.slice.call(inp.files || []); inp.value = ''; if (l.length) fotoCarica(l, lim); };
  }
  async function fotoCarica(lista, lim) {
    var c = client(), i = impresa();
    if (!c || !i) return;
    togliMessaggio();
    var posto = lim.foto - S.foto.length;
    if (posto <= 0) { messaggio('Nel sito ci stanno ' + lim.foto + ' foto: togline una prima di caricarne altre.', false); return; }
    if (lista.length > posto) { messaggio('C\'era posto per ' + posto + ' foto: ho caricato le prime ' + posto + '.', false); lista = lista.slice(0, posto); }
    var gal = $('sw-fgal').checked, btn = document.querySelector('#sec-sito-web .sw-fcar-btn');
    var sess = await c.auth.getSession(), uid = sess && sess.data && sess.data.session && sess.data.session.user && sess.data.session.user.id;
    btn.classList.add('carica');
    /* le ultime caricate in cima: si vedono subito (sbiadite) mentre salgono */
    var segna = lista.map(function (f) { return URL.createObjectURL(f); });
    S.foto.unshift.apply(S.foto, segna);   /* stesso ordine dei file scelti, tutti in cima */
    disegna();
    var sbagliate = 0;
    for (var n = 0; n < lista.length; n++) {
      var file = lista[n], url = '';
      try {
        var prep = (typeof preparaFileUpload === 'function') ? await preparaFileUpload(file) : { file: file, compressa: false };
        if (prep.errore) throw new Error(prep.errore);
        var ext = prep.compressa ? 'jpg' : ((file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg');
        var path = String(i.id) + '/' + (gal ? 'sito-g-' : 'sito-f-') + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.' + ext;
        var up = await c.storage.from('foto-lavori').upload(path, prep.file, { upsert: false, contentType: prep.compressa ? 'image/jpeg' : (file.type || 'image/jpeg'), cacheControl: '31536000' });
        if (up.error) throw new Error(up.error.message);
        url = c.storage.from('foto-lavori').getPublicUrl(path).data.publicUrl;
        if (gal && uid) {
          var ins = await c.from('lavori_foto').insert({ owner_id: uid, foto: url, titolo: '', descrizione: '', pubblico: true }).select('id');
          if (ins.error || !ins.data || !ins.data.length) throw new Error('la Galleria non l\'ha presa');
          S.fotoDisponibili.unshift(url);
        } else { S.fotoCaricate = S.fotoCaricate || []; S.fotoCaricate.push(url); }
      } catch (e) { sbagliate++; url = ''; }
      var k = S.foto.indexOf(segna[n]);
      if (k >= 0) { if (url) S.foto[k] = url; else S.foto.splice(k, 1); }
      URL.revokeObjectURL(segna[n]);
      disegna();
    }
    btn.classList.remove('carica');
    if (sbagliate) messaggio(sbagliate === 1 ? 'Una foto non si è caricata: riprova.' : sbagliate + ' foto non si sono caricate: riprova.', false);
  }
  /* le foto «solo nel sito» che non usa piu' nessuno: si tolgono dal deposito */
  async function fotoPulisci(prima, dopo) {
    var c = client(), i = impresa();
    if (!c || !i) return;
    var tieni = {}, via = [], cart = '/foto-lavori/' + String(i.id) + '/sito-f-';
    (dopo || []).forEach(function (u) { tieni[u] = 1; });
    (prima || []).concat(S.fotoCaricate || []).forEach(function (u) {
      var k = String(u || '').indexOf(cart);
      if (k < 0 || tieni[u]) return;
      var path = decodeURIComponent(String(u).slice(k + '/foto-lavori/'.length));
      if (via.indexOf(path) < 0) via.push(path);
    });
    S.fotoCaricate = [];
    if (via.length) { try { await c.storage.from('foto-lavori').remove(via); } catch (e) { /* resta un file in piu', il sito va bene */ } }
  }
  /* 7 dic 2026 (funzione 5): OFFERTE (locandine, immagini in «foto-lavori/<impresa>/sito-o-…»)
     e DOCUMENTI (PDF in «sito-documenti/<impresa>/sito-d-…»). Stessa fila per tutte e due:
     le ultime caricate in cima, frecce su/giu', «Togli». I file tolti si buttano al Salva. */
  var IC_SU = '<path d="m18 15-6-6-6 6"/>', IC_GIU = '<path d="m6 9 6 6 6-6"/>';
  function bottoniFila(k, n) {
    return '<div class="b"><button type="button" data-sp="-1" data-k="' + k + '" title="Più su"' + (k === 0 ? ' disabled' : '') + '>' + ic(IC_SU) + '</button>' +
      '<button type="button" data-sp="1" data-k="' + k + '" title="Più giù"' + (k === n - 1 ? ' disabled' : '') + '>' + ic(IC_GIU) + '</button>' +
      '<button type="button" class="via" data-via="' + k + '" title="Togli">' + ic(IC_VIA) + '</button></div>';
  }
  function legaFila(box, lista) {
    box.querySelectorAll('[data-sp]').forEach(function (b) {
      b.onclick = function () {
        var k = +b.dataset.k, j = k + (+b.dataset.sp), t = lista[k];
        if (j < 0 || j >= lista.length) return;
        lista[k] = lista[j]; lista[j] = t; disegna();
      };
    });
    box.querySelectorAll('[data-via]').forEach(function (b) { b.onclick = function () { lista.splice(+b.dataset.via, 1); togliMessaggio(); disegna(); }; });
  }
  function disegnaOfferte() {
    var box = $('sw-of'), M = window.SITO_OFFERTE_MAX; if (!box) return;
    box.innerHTML = S.offerte.map(function (o, k) {
      return '<div class="r' + (o.su ? ' su' : '') + '"><div class="img" style="background-image:url(\'' + esc(o.u).replace(/'/g, '%27') + '\')"></div>' +
        '<div class="t"><label for="sw-of-t' + k + '">Titolo <span class="sw-facolt">Facoltativo</span></label><input type="text" id="sw-of-t' + k + '" data-t="' + k + '" maxlength="' + M.t + '" value="' + esc(o.t || '') + '" placeholder="Es. Bagno nuovo in 10 giorni"></div>' +
        (o.su ? '' : bottoniFila(k, S.offerte.length)) + '</div>';
    }).join('');
    box.querySelectorAll('[data-t]').forEach(function (inp) { inp.oninput = function () { S.offerte[+inp.dataset.t].t = inp.value; disegnaVede(); }; });
    legaFila(box, S.offerte);
    $('sw-of-conta').textContent = S.offerte.length + ' su ' + M.n;
    $('sw-of-btn').style.display = S.offerte.length >= M.n ? 'none' : '';
    var inp = $('sw-of-car');
    inp.onchange = function () { var l = Array.prototype.slice.call(inp.files || []); inp.value = ''; if (l.length) caricaInFila('offerte', l); };
  }
  function pesoKb(kb) { return kb >= 1024 ? (kb / 1024).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(kb)) + ' KB'; }
  function disegnaDocumenti() {
    var box = $('sw-doc'), M = window.SITO_DOC_MAX; if (!box) return;
    box.innerHTML = S.documenti.map(function (o, k) {
      return '<div class="r' + (o.su ? ' su' : '') + '"><div class="pdf">PDF</div>' +
        '<div class="t"><label for="sw-doc-n' + k + '">Nome sul sito</label><input type="text" id="sw-doc-n' + k + '" data-n="' + k + '" maxlength="' + M.nome + '" value="' + esc(o.n || '') + '" placeholder="Es. Listino prezzi 2027">' +
        '<small>' + (o.su ? 'Si sta caricando…' : pesoKb(o.kb || 0)) + '</small></div>' +
        (o.su ? '' : bottoniFila(k, S.documenti.length)) + '</div>';
    }).join('');
    box.querySelectorAll('[data-n]').forEach(function (inp) { inp.oninput = function () { S.documenti[+inp.dataset.n].n = inp.value; disegnaVede(); }; });
    legaFila(box, S.documenti);
    $('sw-doc-conta').textContent = S.documenti.length + ' su ' + M.n;
    $('sw-doc-btn').style.display = S.documenti.length >= M.n ? 'none' : '';
    var inp = $('sw-doc-car');
    inp.onchange = function () { var l = Array.prototype.slice.call(inp.files || []); inp.value = ''; if (l.length) caricaInFila('documenti', l); };
  }
  function nomeDaFile(n) { return String(n || '').replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, window.SITO_DOC_MAX.nome); }
  async function caricaInFila(tipo, lista) {
    var c = client(), i = impresa();
    if (!c || !i) return;
    togliMessaggio();
    var doc = tipo === 'documenti', M = doc ? window.SITO_DOC_MAX : window.SITO_OFFERTE_MAX, fila = S[tipo];
    var posto = M.n - fila.length;
    if (posto <= 0) return;
    if (lista.length > posto) { messaggio('C\'era posto per ' + posto + ': ho caricato ' + (posto === 1 ? 'il primo' : 'i primi ' + posto) + '.', false); lista = lista.slice(0, posto); }
    var sbagliati = [];
    var righe = lista.map(function (f) { return doc ? { u: '', n: nomeDaFile(f.name), kb: Math.round(f.size / 1024), su: 1 } : { u: URL.createObjectURL(f), t: '', su: 1 }; });
    fila.unshift.apply(fila, righe);   /* righe[n] e' il file lista[n]: stesso ordine, tutti in cima */
    disegna();
    for (var n = 0; n < lista.length; n++) {
      var file = lista[n], o = righe[n];
      try {
        var corpo = file, tipoF = file.type, ext;
        if (doc) {
          if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') throw new Error('non è un PDF');
          if (file.size > M.mb * 1048576) throw new Error('pesa più di ' + M.mb + ' MB');
          ext = 'pdf'; tipoF = 'application/pdf';
        } else {
          var prep = (typeof preparaFileUpload === 'function') ? await preparaFileUpload(file) : { file: file, compressa: false };
          if (prep.errore) throw new Error(prep.errore);
          corpo = prep.file; tipoF = prep.compressa ? 'image/jpeg' : (file.type || 'image/jpeg');
          ext = prep.compressa ? 'jpg' : ((file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg');
        }
        var cassa = doc ? 'sito-documenti' : 'foto-lavori';
        var path = String(i.id) + '/' + (doc ? 'sito-d-' : 'sito-o-') + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.' + ext;
        var up = await c.storage.from(cassa).upload(path, corpo, { upsert: false, contentType: tipoF, cacheControl: '31536000' });
        if (up.error) throw new Error(up.error.message);
        if (!doc) URL.revokeObjectURL(o.u);
        o.u = c.storage.from(cassa).getPublicUrl(path).data.publicUrl;
        delete o.su;
        S.caricati = S.caricati || {}; (S.caricati[tipo] = S.caricati[tipo] || []).push(o.u);
      } catch (e) {
        sbagliati.push(file.name + ' (' + ((e && e.message) || 'riprova') + ')');
        var k = fila.indexOf(o); if (k >= 0) fila.splice(k, 1);
      }
      disegna();
    }
    if (sbagliati.length) messaggio('Non caricato: ' + sbagliati.join(', ') + '.', false);
  }
  /* i file tolti (offerte o documenti) che non usa piu' nessuno: si buttano dal deposito */
  async function filePulisci(cassa, pref, prima, dopo, tipo) {
    var c = client(), i = impresa();
    if (!c || !i) return;
    var tieni = {}, via = [], cart = '/' + cassa + '/' + String(i.id) + '/' + pref;
    (dopo || []).forEach(function (u) { tieni[u] = 1; });
    (prima || []).concat((S.caricati && S.caricati[tipo]) || []).forEach(function (u) {
      var k = String(u || '').indexOf(cart);
      if (k < 0 || tieni[u]) return;
      var path = decodeURIComponent(String(u).slice(k + cassa.length + 2));
      if (via.indexOf(path) < 0) via.push(path);
    });
    if (S.caricati) S.caricati[tipo] = [];
    if (via.length) { try { await c.storage.from(cassa).remove(via); } catch (e) { /* resta un file in piu', il sito va bene */ } }
  }
  /* i prima/dopo a meta' (una foto sola, zona vuota): si dice quale manca */
  function pdManca() {
    for (var n = 0; n < S.lavori.length; n++) {
      var l = S.lavori[n], P = S.pagine[l];
      var lista = (P && Array.isArray(P.pd)) ? P.pd : [];
      for (var k = 0; k < lista.length; k++) {
        var y = lista[k], vuoto = !y.p && !y.d && !String(y.z || '').trim() && !String(y.e || '').trim() && !String(y.a || '').trim();
        if (vuoto) continue;
        if (y._p || y._d) return 'Aspetta: una foto del prima e dopo di «' + l + '» si sta ancora caricando.';
        if (!y.p) return 'Nel prima e dopo di «' + l + '» manca la foto di prima (domanda 4).';
        if (!y.d) return 'Nel prima e dopo di «' + l + '» manca la foto di dopo (domanda 4).';
        if (!window.sitoSlug(y.z)) return 'Nel prima e dopo di «' + l + '» scrivi dove (paese o quartiere) (domanda 4).';
      }
    }
    return '';
  }
  /* le foto «sito-pd-» che non usa piu' nessuno: si tolgono dal deposito */
  function pdUrl(pagine) {
    var out = [];
    Object.keys(pagine || {}).forEach(function (l) {
      ((pagine[l] && pagine[l].pd) || []).forEach(function (y) { if (y && y.p) out.push(y.p); if (y && y.d) out.push(y.d); });
    });
    return out;
  }
  async function pdPulisci(prima, dopo) {
    var c = client(), i = impresa();
    if (!c || !i) return;
    var tieni = {}, via = [];
    dopo.forEach(function (u) { tieni[u] = 1; });
    var cart = '/foto-lavori/' + String(i.id) + '/sito-pd-';
    prima.concat(S.pdCaricate || []).forEach(function (u) {
      var k = String(u || '').indexOf(cart);
      if (k < 0 || tieni[u]) return;
      var path = decodeURIComponent(String(u).slice(k + '/foto-lavori/'.length));
      if (via.indexOf(path) < 0) via.push(path);
    });
    S.pdCaricate = [];
    if (via.length) { try { await c.storage.from('foto-lavori').remove(via); } catch (e) { /* resta un file in piu', il sito va bene */ } }
  }

  /* quello che si salva: solo i lavori scelti, solo se c'e' scritto qualcosa */
  function paginePerSalvare() {
    var M = window.SITO_PAGINA_MAX, Q = window.SITO_PD_MAX, out = {};
    S.lavori.forEach(function (l) {
      var P = S.pagine[l]; if (!P) return;
      var t = String(P.t || '').trim().slice(0, M.t), v = (P.v || []).slice(0, M.voci), f = (P.f || []).slice(0, M.foto);
      var pd = (Array.isArray(P.pd) ? P.pd : []).filter(function (y) { return y.p && y.d && window.sitoSlug(y.z); }).slice(0, Q.n).map(function (y) {
        return { p: y.p, d: y.d, z: String(y.z || '').trim().slice(0, Q.z), e: String(y.e || '').trim().slice(0, Q.e), a: String(y.a || '').trim().slice(0, Q.e) };
      });
      /* 12 dic 2026: prezzo «da» (euro interi), giorni, r = id della recensione scelta (feedback_clienti) */
      var x = { t: t, v: v, f: f };
      if (pd.length) x.pd = pd;
      if (typeof P.prezzo === 'number' && P.prezzo > 0) x.prezzo = Math.min(10000000, Math.round(P.prezzo));
      if (typeof P.giorni === 'number' && P.giorni >= 1) x.giorni = Math.min(999, Math.round(P.giorni));
      if (typeof P.r === 'number' && (S.recensioni || []).some(function (y) { return y.id === P.r; })) x.r = P.r;
      if (t || v.length || f.length || pd.length || x.prezzo || x.giorni || x.r) out[l] = x;
    });
    return out;
  }

  function disegna() {
    var lim = max();
    document.querySelectorAll('#sec-sito-web .sw-piano').forEach(function (p) { p.classList.toggle('on', p.dataset.p === S.piano); });
    document.querySelectorAll('#sec-sito-web .sw-periodo button').forEach(function (b) {
      b.classList.toggle('on', b.dataset.per === S.periodo);
      var P = window.SITO_PIANI[S.piano];
      b.textContent = b.dataset.per === 'mese' ? 'Pago ogni mese: ' + P.mese + ' €' : 'Pago l\'anno intero: ' + P.anno + ' €';
    });
    var star = S.piano === 'star';
    $('sw-fine').textContent = star ? '.it' : '.trovaimpresa.com';
    var vt = $('sw-vt'), acceso = !!(S.riga && S.riga.stato === 'attivo');
    if (vt) {
      vt.classList.toggle('attivo', acceso);
      if (acceso) { disegnaLink(); provaDominio(); statistiche(); }
    }

    /* lavori */
    var box = $('sw-lavori');
    box.innerHTML = lavoriProposti().map(function (l) {
      return '<button type="button" class="' + (S.lavori.indexOf(l) >= 0 ? 'on' : '') + '" data-l="' + esc(l) + '">' + esc(l) + '</button>';
    }).join('');
    box.querySelectorAll('button').forEach(function (b) {
      b.onclick = function () {
        var l = b.getAttribute('data-l'), k = S.lavori.indexOf(l);
        if (k >= 0) S.lavori.splice(k, 1);
        else if (S.lavori.length < lim.lavori) S.lavori.push(l);
        else { messaggio('Puoi avere al massimo ' + lim.lavori + ' reparti: togline uno.', false); return; }
        togliMessaggio();
        disegna();
      };
    });
    $('sw-conta').textContent = 'Reparti: ' + S.lavori.length + ' su ' + lim.lavori;
    disegnaPagine();
    var swsec = document.getElementById('sec-sito-web'); if (swsec) aiEtichette(swsec);

    /* 11 dic 2026 (idea 2): gli stili gia' pronti (SITO_STILI in sito-web-comune.js) */
    caricaCaratteri();
    var ST = window.SITO_STILI || [];
    $('sw-stili').innerHTML = ST.map(function (x, i) {
      var c = window.SITO_COLORI[x.colore], f = window.SITO_CARATTERI[x.carattere];
      var on = S.colore === x.colore && S.carattere === x.carattere;
      return '<button type="button" class="' + (on ? 'on' : '') + '" data-i="' + i + '"><div class="sw-st" style="background:' + c.c1 + '">' +
        '<b style="font-family:' + f.tit + ',system-ui,sans-serif;font-weight:' + f.peso + '">' + esc(nomeCorto()) + '</b>' +
        '<span style="background:' + c.c2 + ';color:' + window.sitoTestoSu(c.c2) + '">Preventivo</span></div>' + esc(x.nome) + '</button>';
    }).join('');
    $('sw-stili').querySelectorAll('button').forEach(function (b) {
      b.onclick = function () { var x = ST[+b.dataset.i]; S.colore = x.colore; S.carattere = x.carattere; disegna(); };
    });
    /* colori */
    var C = window.SITO_COLORI;
    var unColore = function (k) {
      return '<button type="button" class="sw-col' + (k === S.colore ? ' on' : '') + '" data-c="' + k + '"><i style="background:linear-gradient(90deg,' + C[k].c1 + ' 65%,' + C[k].c2 + ' 65%)"></i>' + C[k].nome + '</button>';
    };
    /* si vedono i primi 8 + 6 (telefono 6 + 6), poi «Vedi tutti i colori» */
    var inFila = function (p) { return window.sitoColoriInFila(p, S.colore, tuttiColori, 6).map(unColore).join(''); };
    $('sw-colori').innerHTML = inFila(false);
    $('sw-pastello').innerHTML = inFila(true);
    ['sw-colori', 'sw-pastello'].forEach(function (id) { $(id).classList.toggle('pochi', !tuttiColori); });
    $('sw-tutti').textContent = tuttiColori ? 'Vedi meno colori' : 'Vedi tutti i colori (' + Object.keys(C).length + ')';
    $('sw-tutti').setAttribute('aria-expanded', tuttiColori ? 'true' : 'false');
    $('sw-tutti').onclick = function () { tuttiColori = !tuttiColori; disegna(); };
    document.querySelectorAll('#sw-colori button,#sw-pastello button').forEach(function (b) { b.onclick = function () { S.colore = b.dataset.c; disegna(); }; });
    disegnaMio();
    /* scrittura: si carica una volta sola la pagina dei caratteri, poi si mostra la parola d'esempio */
    caricaCaratteri();
    var F = window.SITO_CARATTERI;
    $('sw-car').innerHTML = Object.keys(F).map(function (k) {
      return '<button type="button" class="' + (k === S.carattere ? 'on' : '') + '" data-f="' + k + '"><b style="font-family:' + F[k].tit + ',system-ui,sans-serif;font-weight:' + F[k].peso + '">' + esc(nomeCorto()) + '</b>' + F[k].nome + '</button>';
    }).join('');
    $('sw-car').querySelectorAll('button').forEach(function (b) { b.onclick = function () { S.carattere = b.dataset.f; disegna(); }; });
    /* 6 dic 2026 (gradino 2): la parte in alto — Base 2 stili, Star 4 (SITO_TESTATE in sito-web-comune.js) */
    var TT = window.SITO_TESTATE, CC = coloreOra(), ft = fotoTestata();
    var bg = ft ? 'background-image:url(\'' + esc(ft).replace(/'/g, '%27') + '\')' : '';
    var schizzo = {
      colore: '<div class="sw-ts colore"><span class="o"></span><i style="width:60%"></i><i style="width:40%;opacity:.7"></i><span class="b"></span></div>',
      foto: '<div class="sw-ts foto" style="' + bg + '"><span class="o"></span><i style="width:60%"></i><i style="width:40%;opacity:.7"></i><span class="b"></span></div>',
      meta: '<div class="sw-ts meta"><div><i style="width:70%"></i><i style="width:50%;opacity:.7"></i><span class="b"></span></div><span style="' + bg + '"></span></div>',
      logo: '<div class="sw-ts logo"><span class="q"></span><i style="width:50%"></i><span class="b"></span></div>'
    };
    var tsc = window.sitoTestata(S.piano, S.testata);
    $('sw-testate').innerHTML = Object.keys(TT).filter(function (k) { return TT[k].piani.indexOf(S.piano) >= 0; }).map(function (k) {
      return '<button type="button" class="' + (k === tsc ? 'on' : '') + '" data-t="' + k + '" style="--tc1:' + CC.c1 + ';--tc2:' + CC.c2 + '">' + schizzo[k] + TT[k].nome + '</button>';
    }).join('');
    $('sw-testate').querySelectorAll('button').forEach(function (b) { b.onclick = function () { S.testata = b.dataset.t; disegna(); }; });
    disegnaSezioni();
    disegnaRitocchi(star, CC);
    disegnaIndietro();

    /* logo e locandina: solo TrovaImpresa Studio Web */
    $('sw-d-logo').style.display = star ? '' : 'none';
    $('sw-d-loca').style.display = star ? '' : 'none';
    $('sw-d-email').style.display = star ? '' : 'none';
    /* 11 dic 2026: Google Maps aveva il 12 come la locandina: viene dopo l'email */
    var mn = document.querySelector('#sw-d-maps .sw-n'); if (mn) mn.textContent = star ? '14' : '11';
    document.querySelectorAll('#sec-sito-web input[name=sw-em]').forEach(function (r) { r.checked = r.value === S.emailImpresa; });
    var es = document.querySelector('#sec-sito-web .sw-em-es');
    if (es) es.textContent = 'Es. info@' + (S.indirizzo || 'nome') + '.it, con la sua password, anche sul telefono';
    if (star) disegnaLogo();

    /* foto (7 dic 2026, funzione 5): in alto quelle del sito in fila, sotto la Galleria */
    disegnaFoto(lim);
    disegnaOfferte();
    disegnaDocumenti();

    /* pulsante */
    var b = $('sw-attiva');
    var df = $('sw-d-fatt'); if (df) df.style.display = (S.riga && S.riga.stato === 'attivo') ? 'none' : '';
    var dd = $('sw-d-dom'); if (dd) dd.style.display = domServe() ? '' : 'none';
    var dn = $('sw-dom-nome'); if (dn) dn.textContent = (S.riga && S.riga.stato === 'attivo' && S.riga.dominio) || ((S.indirizzo || 'il-tuo-nome') + '.it');
    if (S.dom && S.dom.dominio) S.dom.dominio(domNome());
    if (S.riga && S.riga.stato === 'attivo') b.textContent = 'Salva le modifiche';
    else b.textContent = 'Attiva il ' + window.SITO_PIANI[S.piano].nome;

    disegnaStato();
    disegnaVede();
    disegnaLista();
  }

  /* ------------------------------------------------- logo e locandina */
  function mestiereBello(i) {
    var m = String((i && i.mestiere) || '').replace(/[-_]/g, ' ').trim();
    return m ? m.charAt(0).toUpperCase() + m.slice(1) : '';
  }
  function logoDiPartenza(i, salvato) {
    var mest = mestiereBello(i);
    var base = {
      modello: 0,
      scritta: nomeImpresa(i),
      sotto: [mest, i && i.citta].filter(Boolean).join(' · '),
      icona: window.sitoIconaLavoro(mest || S.lavori[0] || '')
    };
    if (salvato && typeof salvato === 'object') {
      return {
        modello: Number(salvato.modello) || 0,
        scritta: salvato.scritta != null ? String(salvato.scritta) : base.scritta,
        sotto: salvato.sotto != null ? String(salvato.sotto) : base.sotto,
        icona: window.SITO_ICONE[salvato.icona] ? salvato.icona : base.icona
      };
    }
    return base;
  }
  function logoDati(m) {
    var C = coloreOra();
    return { modello: m, scritta: S.logo.scritta.trim() || nomeImpresa(impresa()), sotto: S.logo.sotto.trim(), icona: S.logo.icona, c1: C.c1, c2: C.c2 };
  }
  function disegnaLogo() {
    var ib = $('sw-lg-icone');
    ib.innerHTML = window.SITO_ICONE_LOGO.map(function (k) {
      return '<button type="button" class="' + (k === S.logo.icona ? 'on' : '') + '" data-i="' + k + '">' + ic(window.SITO_ICONE[k]) + '</button>';
    }).join('');
    ib.querySelectorAll('button').forEach(function (b) { b.onclick = function () { S.logo.icona = b.dataset.i; disegnaLogo(); }; });
    var lb = $('sw-loghi');
    lb.innerHTML = [1, 2, 3].map(function (m) {
      var on = S.logo.modello === m;
      return '<div class="sw-logo' + (on ? ' on' : '') + '" data-m="' + m + '"><span>' + (on ? 'Scelto ✓' : 'Proposta ' + m) + '</span>' + window.sitoLogoSvg(logoDati(m)) + '</div>';
    }).join('');
    lb.querySelectorAll('.sw-logo').forEach(function (d) {
      d.onclick = function () { var m = Number(d.dataset.m); S.logo.modello = S.logo.modello === m ? 0 : m; disegnaLogo(); };
    });
    disegnaLocandina();
    disegnaVede();
  }
  function datiLocandina() {
    var i = impresa() || {};
    var C = coloreOra();
    var tel = (S.tel.on && S.tel.numero.trim()) || (S.wa.on && S.wa.numero.trim()) || '';
    return {
      logo: S.logo.modello ? logoDati(S.logo.modello) : null,
      nome: nomeImpresa(i), frase: S.frase.trim(), citta: i.citta || '',
      lavori: S.lavori.slice(0, max().lavori), telefono: tel, whatsapp: !!(S.wa.on && S.wa.numero.trim()),
      url: urlSito(), qr: S.qr.url === urlSito() + '|' + C.c1 ? S.qr.png : '', c1: C.c1, c2: C.c2
    };
  }
  function disegnaLocandina() {
    var d = datiLocandina();
    $('sw-loca').innerHTML = window.sitoLocandinaSvg(d);
    var pronto = !!(S.riga && S.riga.stato === 'attivo' && S.riga.piano === 'star');
    $('sw-loca-pdf').disabled = !pronto;
    $('sw-qr-png').disabled = !pronto;
    $('sw-cartello-pdf').disabled = !pronto;
    $('sw-adesivo-pdf').disabled = !pronto;
    $('sw-loca-nota').textContent = pronto ? '' : 'Si scarica quando TrovaImpresa Studio Web è acceso.';
    /* il QR vero si prepara una volta sola per indirizzo e colore */
    var chiaveQr = d.url + '|' + d.c1;
    if (!d.qr && window.sitoQrPng && S.qr.url !== chiaveQr && !S.qr.inCorso) {
      S.qr.inCorso = true;
      window.sitoQrPng(d.url, d.c1).then(function (png) {
        S.qr = { url: chiaveQr, png: png };
        if ($('sw-loca')) $('sw-loca').innerHTML = window.sitoLocandinaSvg(datiLocandina());
      }).catch(function () { S.qr.inCorso = false; });
    }
  }
  async function scaricaLocandina() {
    var b = $('sw-loca-pdf');
    if (b.disabled) return;
    b.disabled = true;
    try {
      await window.sitoLocandinaPdf(datiLocandina(), 'locandina-' + (S.indirizzo || 'impresa') + '.pdf');
    } catch (e) {
      messaggio('La locandina non si scarica. Riprova tra un momento.', false);
    } finally { b.disabled = false; }
  }

  /* cartello di cantiere e adesivo per il furgone: stessi dati della locandina */
  async function scaricaStampa(idTasto, funzione, prefisso) {
    var b = $(idTasto);
    if (b.disabled) return;
    b.disabled = true;
    try {
      var d = datiLocandina(), i = impresa() || {};
      d.mestiere = mestiereBello(i);
      await window[funzione](d, prefisso + (S.indirizzo || 'impresa') + '.pdf');
    } catch (e) {
      messaggio('Il file non si scarica. Riprova tra un momento.', false);
    } finally { b.disabled = false; }
  }

  /* il QR da solo (furgone, biglietti, preventivi): PNG grande col bordo bianco */
  async function scaricaQr() {
    var b = $('sw-qr-png');
    if (b.disabled) return;
    b.disabled = true;
    try {
      var C = coloreOra();
      var png = await window.sitoQrPng(urlSito(), C.c1, 60);
      var a = document.createElement('a');
      a.href = png; a.download = 'qr-' + (S.indirizzo || 'sito') + '.png';
      document.body.appendChild(a); a.click(); a.remove();
    } catch (e) {
      messaggio('Il QR non si scarica. Riprova tra un momento.', false);
    } finally { b.disabled = false; }
  }

  function urlSito() {
    if (S.riga && S.riga.stato === 'attivo' && S.riga.piano === 'star' && S.riga.dominio) return 'https://www.' + S.riga.dominio;
    /* 6 dic 2026: con TrovaImpresa Studio Web scelto l'indirizzo e' il suo .it, anche prima di pagare (difetto (a) della prova) */
    if (S.piano === 'star') return 'https://www.' + (S.indirizzo || 'nome') + '.it';
    return 'https://' + (S.indirizzo || 'nome') + '.trovaimpresa.com';
  }

  /* 25 dic 2026 — IL LINK CHE SI APRE DAVVERO. Dopo il pagamento il .it lo registra
     Alex a mano (entro 48 ore): fino ad allora www.nome.it non si apre. Qui si carica
     dal .it una nostra immagine: se arriva, il dominio e' collegato a noi e si mostra
     il .it; se no si mostra trovaimpresa.com/sito/nome, che funziona sempre.
     S.dominioVivo = il dominio provato e buono · S.dominioProvato = l'ultimo provato
     · S.dominioNo = provato e non collegato (esce la riga «in arrivo»). */
  function linkVivo() {
    var r = S.riga;
    if (r && r.stato === 'attivo' && r.dominio && r.indirizzo && S.dominioVivo !== r.dominio) return 'https://trovaimpresa.com/sito/' + encodeURIComponent(r.indirizzo);
    return urlSito();
  }
  function disegnaLink() {
    var u = linkVivo(), no = S.riga.dominio && S.dominioNo === S.riga.dominio;
    $('sw-vt-link').href = $('sw-vt-apri').href = u;
    /* <wbr>: un link lungo va a capo sui punti e sulle barre, non a meta' parola */
    $('sw-vt-link').innerHTML = esc(u.replace('https://', '')).replace(/([./])/g, '<wbr>$1');
    $('sw-vt-wa').href = 'https://wa.me/?text=' + encodeURIComponent('Ecco il mio sito: ' + u);
    $('sw-vt-arrivo').hidden = !no;
    /* pagato da poco = sta arrivando; acceso da tempo = il .it non risponde adesso */
    var nuovo = !S.riga.attivato_il || Date.now() - new Date(S.riga.attivato_il) < 3 * 86400000;
    $('sw-vt-arrivo').innerHTML = !no ? '' : '<b>www.' + esc(S.riga.dominio) + (nuovo ? ' è in arrivo</b>, entro 48 ore. Questo link si apre già adesso.' : ' adesso non risponde.</b> Intanto usa questo link.');
  }
  function provaDominio() {
    var d = S.riga.dominio;
    if (!d || S.dominioProvato === d) return;
    S.dominioProvato = d;
    var img = new Image(), finito = false;
    var fine = function (vivo) {
      if (finito) return;
      finito = true;
      if (!S.riga || S.riga.dominio !== d || S.riga.stato !== 'attivo') return;
      if (vivo) S.dominioVivo = d; else S.dominioNo = d;
      disegnaLink(); disegnaStato(); statistiche();
    };
    img.onload = function () { fine(true); };
    img.onerror = function () { fine(false); };
    setTimeout(function () { fine(false); }, 10000);
    img.src = 'https://www.' + d + '/img/sito-web/trovaimpresa-sito-web-logo-bianco.svg?v=' + Date.now();
  }
  /* Prima la copia «vecchia» (textarea + execCommand), subito dentro il clic: va anche
     dove navigator.clipboard e' bloccato (browser dentro le app). window.prompt li' non esiste. */
  function copiaVecchia(u) {
    var x = document.createElement('textarea'), ok = false;
    x.value = u;
    x.setAttribute('readonly', '');
    x.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px';
    document.body.appendChild(x);
    try { x.focus({ preventScroll: true }); x.select(); x.setSelectionRange(0, u.length); ok = document.execCommand('copy'); } catch (e) { ok = false; }
    x.remove();
    return ok;
  }
  async function copiaLink() {
    var b = this, t = b.querySelector('span'), u = linkVivo(), ok = copiaVecchia(u);
    if (!ok) { try { await navigator.clipboard.writeText(u); ok = true; } catch (e) { ok = false; } }
    b.focus({ preventScroll: true });
    t.textContent = ok ? 'Copiato ✓' : 'Tieni premuto sul link';
    clearTimeout(b._t);
    b._t = setTimeout(function () { t.textContent = 'Copia'; }, ok ? 2500 : 5000);
  }

  /* 6 dic 2026 — STATISTICHE del sito (foto approvate da Alex): una riga nella
     VETRINA grande della home del pannello, a sinistra di «Se vuoi fare delle modifiche
     entra» (7 dic: spostata da sw-stato, dove la vedeva solo chi entrava a modificare);
     il dettaglio sta nell'Area impresa del sito (#agenda).
     Legge mio_sito_statistiche() (sql/2026-12-06-sito-statistiche.sql). Se la
     funzione non risponde la riga resta nascosta. */
  async function statistiche() {
    var c = client(), i = impresa(), el = $('sw-stat');
    if (!c || !i || !i.id || !el) return;
    try {
      var r = await c.rpc('mio_sito_statistiche', { _impresa: i.id, _giorni: 30 });
      var d = r && !r.error ? r.data : null;
      if (!d || !$('sw-stat')) return;
      var n = function (x) { return '<b>' + Number(x || 0).toLocaleString('it-IT') + '</b>'; };
      el.innerHTML = 'Ultimi 30 giorni: ' + n(d.visite) + ' visite · ' + n(d.richieste) + ' richieste · ' +
        n((d.chiama || 0) + (d.whatsapp || 0)) + ' «Chiama» o WhatsApp' +
        '<br><a href="' + esc(linkVivo()) + (linkVivo() === urlSito() ? '/' : '') + '#agenda" target="_blank" rel="noopener">Vedi tutte le statistiche →</a>';
      el.hidden = false;
    } catch (e) { /* la riga resta nascosta */ }
  }

  function disegnaStato() {
    var el = $('sw-stato'), r = S.riga;
    if (!r || r.stato === 'bozza') { el.className = 'sw-stato'; el.innerHTML = ''; return; }
    var data = function (d) { try { return new Date(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' }); } catch (e) { return ''; } };
    if (r.stato === 'attivo') {
      var prova = r.prova_fino && new Date(r.prova_fino) > new Date();
      el.className = 'sw-stato vedi';
      el.innerHTML = '<b>Il tuo sito è online</b><br><a href="' + esc(linkVivo()) + '" target="_blank" rel="noopener">' + esc(linkVivo().replace('https://', '')) + '</a>' +
        (prova ? '<br>Prova gratis fino al ' + esc(data(r.prova_fino)) + '.' : '') +
        '<div class="sw-stato-btn"><button type="button" class="sw-btn bianco" id="sw-portale">' + (prova ? 'Aggiungi la carta' : 'Pagamento e disdetta') + '</button>' +
        BTN_SCARICA + '</div><div class="sw-scarica-nota" id="sw-scarica-nota"></div>';
      $('sw-portale').onclick = apriPortale;
    } else {
      el.className = 'sw-stato vedi sospeso';
      el.innerHTML = '<b>Il tuo sito è in pausa</b><br>Riattivalo con il pulsante in fondo.' +
        '<div class="sw-stato-btn">' + BTN_SCARICA + '</div><div class="sw-scarica-nota" id="sw-scarica-nota"></div>';
    }
    $('sw-scarica').onclick = scaricaTutto;
  }

  /* ---------------------------------------------------------------------
     6 dic 2026 — «SCARICA I MIEI TESTI E LE MIE FOTO» (punto 3)
     Un file .zip con dentro:
       - «I miei testi.txt»  (le risposte del questionario + il profilo)
       - foto/               (TUTTE le foto dei lavori, le ultime per prime)
       - logo e copertina del profilo, e il logo di TrovaImpresa Studio Web se scelto
     Lo zip si fa qui nel browser, senza librerie: le foto sono gia'
     compresse (jpg/webp), quindi si mettono dentro «cosi' come sono».
     --------------------------------------------------------------------- */
  var BTN_SCARICA = '<button type="button" class="sw-btn bianco" id="sw-scarica">' +
    ic('<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>') + ' Scarica i miei testi e le mie foto</button>';

  var CRC_T = null;
  function crc32(b) {
    if (!CRC_T) { CRC_T = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC_T[n] = c >>> 0; } }
    var x = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) x = CRC_T[(x ^ b[i]) & 255] ^ (x >>> 8);
    return (x ^ 0xFFFFFFFF) >>> 0;
  }
  /* file = [{ nome: 'foto/01.jpg', dati: Uint8Array }] → Blob .zip (metodo «stored», nomi UTF-8) */
  function faiZip(file) {
    var enc = new TextEncoder(), pezzi = [], centrale = [], pos = 0;
    var ora = new Date();
    var tempo = (ora.getHours() << 11) | (ora.getMinutes() << 5) | (ora.getSeconds() >> 1);
    var data = ((ora.getFullYear() - 1980) << 9) | ((ora.getMonth() + 1) << 5) | ora.getDate();
    file.forEach(function (f) {
      var nome = enc.encode(f.nome), crc = crc32(f.dati), n = f.dati.length;
      var t = new DataView(new ArrayBuffer(30));
      t.setUint32(0, 0x04034b50, true); t.setUint16(4, 20, true); t.setUint16(6, 0x0800, true); t.setUint16(8, 0, true);
      t.setUint16(10, tempo, true); t.setUint16(12, data, true); t.setUint32(14, crc, true);
      t.setUint32(18, n, true); t.setUint32(22, n, true); t.setUint16(26, nome.length, true); t.setUint16(28, 0, true);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
      c.setUint16(10, 0, true); c.setUint16(12, tempo, true); c.setUint16(14, data, true); c.setUint32(16, crc, true);
      c.setUint32(20, n, true); c.setUint32(24, n, true); c.setUint16(28, nome.length, true);
      c.setUint32(42, pos, true);
      pezzi.push(t.buffer, nome, f.dati);
      centrale.push(c.buffer, nome);
      pos += 30 + nome.length + n;
    });
    var dimC = centrale.reduce(function (s, p) { return s + (p.byteLength || p.length); }, 0);
    var e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, file.length, true); e.setUint16(10, file.length, true);
    e.setUint32(12, dimC, true); e.setUint32(16, pos, true);
    return new Blob(pezzi.concat(centrale, [e.buffer]), { type: 'application/zip' });
  }
  function nomeFile(t) {
    return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 _-]+/g, ' ').trim().replace(/\s+/g, ' ').slice(0, 50);
  }
  function estensione(url, tipo) {
    var m = String(url).split('?')[0].match(/\.(jpe?g|png|webp|gif|heic|avif|svg)$/i);
    if (m) return m[1].toLowerCase().replace('jpeg', 'jpg');
    if (/png/.test(tipo)) return 'png'; if (/webp/.test(tipo)) return 'webp'; if (/svg/.test(tipo)) return 'svg';
    return 'jpg';
  }
  async function prendi(url) {
    var r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) throw new Error('http ' + r.status);
    return { dati: new Uint8Array(await r.arrayBuffer()), tipo: r.headers.get('content-type') || '' };
  }

  function testoRiassunto(i, righeFoto, mancate) {
    var k = (S.riga && S.riga.contatti) || {}, r = S.riga || {}, R = [];
    var riga = function (t, v) { if (v != null && String(v).trim() !== '') R.push(t + ': ' + String(v).trim()); };
    R.push('I TESTI DEL TUO SITO — ' + nomeImpresa(i));
    R.push('Scaricato da TrovaImpresa il ' + new Date().toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }));
    R.push('');
    R.push('== IL SITO ==');
    riga('Piano', window.SITO_PIANI[r.piano || S.piano].nome);
    riga('Indirizzo', urlSito().replace('https://', ''));
    riga('Frase sotto il nome', r.frase);
    riga('Colore', window.sitoColore(r.colore, r.aspetto).nome);
    riga('Scrittura', ((window.SITO_CARATTERI[(r.aspetto || {}).carattere] || window.SITO_CARATTERI.moderno)).nome);
    riga('Parte in alto', window.SITO_TESTATE[window.sitoTestata(r.piano || S.piano, (r.aspetto || {}).testata)].nome);
    riga('Parti del sito', window.sitoSezioni(r.piano || S.piano, (r.aspetto || {}).sezioni).filter(function (x) { return x.on; }).map(function (x) { return x.nome; }).join(', '));
    if ((r.lavori || []).length) { R.push('I lavori che fai:'); r.lavori.forEach(function (l) { R.push('  - ' + l); }); }
    if (r.chi_siamo) { R.push('Due righe su di te:'); R.push(r.chi_siamo); }
    R.push('');
    R.push('== COME TI CONTATTANO ==');
    if (k.whatsapp && k.whatsapp.on) riga('WhatsApp', k.whatsapp.numero);
    if (k.telefono && k.telefono.on) riga('Telefono', k.telefono.numero);
    if (k.email && k.email.on) riga('Email', i.email || 'sì');
    riga('Facebook', r.facebook);
    riga('Instagram', r.instagram);
    if (r.logo && r.logo.modello) {
      R.push('');
      R.push('== IL LOGO ==');
      riga('Scritta', r.logo.scritta); riga('Riga sotto', r.logo.sotto);
      R.push('Il disegno del logo è nel file «logo del sito.svg».');
    }
    R.push('');
    R.push('== DAL TUO PROFILO ==');
    riga('Nome', nomeImpresa(i));
    riga('Città', [i.citta, i.provincia && i.provincia !== i.citta ? '(' + i.provincia + ')' : ''].filter(Boolean).join(' '));
    riga('Zone', i.zone);
    riga('Indirizzo', i.indirizzo);
    riga('Telefono', i.telefono);
    riga('Email', i.email);
    riga('Orari', i.orari);
    if (i.descrizione) { R.push('Descrizione:'); R.push(i.descrizione); }
    if (righeFoto.length) {
      R.push('');
      R.push('== LE FOTO (cartella «foto», le ultime per prime) ==');
      righeFoto.forEach(function (t) { R.push(t); });
    }
    if (mancate.length) {
      R.push('');
      R.push('Queste foto non si sono scaricate, puoi aprirle dal link:');
      mancate.forEach(function (u) { R.push('  ' + u); });
    }
    return R.join('\r\n') + '\r\n';
  }

  async function scaricaTutto() {
    var b = $('sw-scarica');
    if (!b || b.disabled) return;
    var c = client(), i = impresa();
    if (!c || !i) return;
    var testoPrima = b.innerHTML;
    var nota = function (t, ok) { var el = $('sw-scarica-nota'); if (!el) return; el.className = 'sw-scarica-nota' + (ok ? '' : ' ko'); el.textContent = t; };
    nota('', true);
    b.disabled = true;
    try {
      b.textContent = 'Preparo il file…';
      var sess = await c.auth.getSession();
      var uid = sess && sess.data && sess.data.session && sess.data.session.user && sess.data.session.user.id;
      var f = uid ? await c.from('lavori_foto').select('foto,titolo,descrizione,created_at').eq('owner_id', uid)
        .order('created_at', { ascending: false }).limit(500) : { data: [] };
      var lista = ((f && f.data) || []).filter(function (x) { return x.foto; });
      /* le foto scelte per il sito che non stanno piu' nella Galleria: dentro anche quelle */
      (S.riga && S.riga.foto || []).forEach(function (u) {
        if (!lista.some(function (x) { return x.foto === u; })) lista.push({ foto: u, titolo: 'foto del sito' });
      });
      var file = [], righe = [], mancate = [], fatte = 0;
      var enc = new TextEncoder();
      for (var n = 0; n < lista.length; n++) {
        var x = lista[n];
        b.textContent = 'Scarico le foto: ' + (n + 1) + ' di ' + lista.length;
        try {
          var p = await prendi(x.foto);
          var num = String(++fatte).padStart(2, '0');
          var nome = 'foto/' + num + (nomeFile(x.titolo) ? ' - ' + nomeFile(x.titolo) : '') + '.' + estensione(x.foto, p.tipo);
          file.push({ nome: nome, dati: p.dati });
          righe.push(nome.replace('foto/', '') + (x.descrizione ? ' — ' + String(x.descrizione).replace(/\s+/g, ' ').trim() : ''));
        } catch (e) { mancate.push(x.foto); }
      }
      var extra = [['logo del profilo', i.logo_url], ['copertina del profilo', i.foto_copertina_url]];
      for (var k = 0; k < extra.length; k++) {
        var u = extra[k][1];
        if (!u || u === '/img/logo.png') continue;
        try { var q = await prendi(u); file.push({ nome: extra[k][0] + '.' + estensione(u, q.tipo), dati: q.dati }); }
        catch (e) { mancate.push(u); }
      }
      if (S.riga && S.riga.piano === 'star' && S.riga.logo && S.riga.logo.modello && window.sitoLogoSvg) {
        var C = window.sitoColore(S.riga.colore, S.riga.aspetto);
        var svg = window.sitoLogoSvg({ modello: S.riga.logo.modello, scritta: S.riga.logo.scritta, sotto: S.riga.logo.sotto, icona: S.riga.logo.icona, c1: C.c1, c2: C.c2 });
        if (svg.indexOf('xmlns=') < 0) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
        file.push({ nome: 'logo del sito.svg', dati: enc.encode(svg) });
      }
      file.unshift({ nome: 'I miei testi.txt', dati: enc.encode('﻿' + testoRiassunto(i, righe, mancate)) });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(faiZip(file));
      a.download = 'sito-' + ((S.riga && S.riga.indirizzo) || 'impresa') + '-testi-e-foto.zip';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
      nota('Fatto: hai scaricato i testi e ' + fatte + (fatte === 1 ? ' foto.' : ' foto.') +
        (mancate.length ? ' ' + mancate.length + ' non si sono scaricate: i link sono nel file dei testi.' : ''), !mancate.length);
    } catch (e) {
      nota('Il file non si scarica. Riprova tra un momento.', false);
    } finally { b.disabled = false; b.innerHTML = testoPrima; }
  }

  /* le 4 scritture servono tutte nella domanda 5: si caricano una volta sola */
  function caricaCaratteri() {
    if (document.getElementById('sw-caratteri-css')) return;
    var st = document.createElement('style'); st.id = 'sw-caratteri-css';
    st.textContent = Object.keys(window.SITO_CARATTERI).map(function (k) { return window.sitoCaratteriCss(k); }).join('');
    document.head.appendChild(st);
  }
  function nomeCorto() {
    var n = String(nomeImpresa(impresa() || {}) || 'Rossi').trim().split(/\s+/)[0];
    return n.length > 10 ? n.slice(0, 10) : n;
  }
  /* la foto della parte in alto: copertina del profilo, se no la prima foto scelta (come sito.html) */
  function fotoTestata() {
    var i = impresa() || {};
    return i.foto_copertina_url || S.foto[0] || (S.foto.length ? '' : S.fotoDisponibili[0]) || '';
  }
  /* 6 dic 2026 (gradino 3): le parti del sito (SITO_SEZIONI in sito-web-comune.js).
     Base: accendi/spegni. Star: anche su/giù. Si salva solo se l'impresa tocca qualcosa. */
  var IC_LUC = '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>';
  function sezioniOra() { return window.sitoSezioni(S.piano, S.sezioni || (S.riga && (S.riga.aspetto || {}).sezioni)); }
  /* tutte le 7 parti, nell'ordine dello Studio Web: cosi' cambiando piano non si perde niente */
  function sezioniTutte(lista) {
    var tutte = window.sitoSezioni('star', S.sezioni || (S.riga && (S.riga.aspetto || {}).sezioni));
    if (S.piano === 'star') return lista.map(function (x) { return { k: x.k, on: x.on }; });
    return tutte.map(function (x) { var b = lista.filter(function (y) { return y.k === x.k; })[0]; return { k: x.k, on: b ? b.on : x.on }; });
  }
  function notaSezione(k) {
    var i = impresa() || {};
    if (k === 'chi' && !S.chi.trim() && !(S.piano === 'star' && i.descrizione)) return 'Si vede se scrivi la domanda 10';
    if (k === 'foto' && !S.foto.length) return 'Si vede se scegli le foto (domanda 6)';
    if (k === 'recensioni' && !(S.recensioni || []).length) return 'Si vede quando hai le prime recensioni';
    if (k === 'offerte' && !S.offerte.length) return 'Si vede se carichi una locandina (domanda 7)';
    if (k === 'documenti' && !S.documenti.length) return 'Si vede se carichi un PDF (domanda 8)';
    return '';
  }
  function disegnaSezioni(mosso) {
    var star = S.piano === 'star', L = sezioniOra();
    var su = '<path d="m6 15 6-6 6 6"/>', giu = '<path d="m6 9 6 6 6-6"/>';
    var fissa = function (t, d) { return '<div class="sw-sez fissa">' + ic(IC_LUC, true) + '<span>' + t + '</span><em>' + d + '</em></div>'; };
    $('sw-sezioni').innerHTML = fissa('La parte in alto', 'Sempre per prima') +
      L.map(function (x, n) {
        var nota = notaSezione(x.k);
        return '<div class="sw-sez' + (x.k === mosso ? ' sposta' : '') + '" data-k="' + x.k + '"><label><input type="checkbox"' + (x.on ? ' checked' : '') + '><span>' + esc(x.nome) + (nota ? '<small>' + nota + '</small>' : '') + '</span></label>' +
          (star ? '<button type="button" data-v="-1" aria-label="Sposta su"' + (n === 0 ? ' disabled' : '') + '>' + ic(su, true) + '</button>' +
                  '<button type="button" data-v="1" aria-label="Sposta giù"' + (n === L.length - 1 ? ' disabled' : '') + '>' + ic(giu, true) + '</button>' : '') + '</div>';
      }).join('') +
      fissa('Chiedi un preventivo e contatti', 'Sempre per ultimi');
    $('sw-sezioni').querySelectorAll('.sw-sez[data-k]').forEach(function (r) {
      var k = r.dataset.k;
      r.querySelector('input').onchange = function () {
        var L2 = sezioniOra(); L2.forEach(function (x) { if (x.k === k) x.on = !x.on; });
        S.sezioni = sezioniTutte(L2); disegnaSezioni(); disegnaVede();
      };
      r.querySelectorAll('button').forEach(function (b) {
        b.onclick = function () {
          var L2 = sezioniOra(), n = L2.findIndex(function (x) { return x.k === k; }), m = n + Number(b.dataset.v);
          if (m < 0 || m >= L2.length) return;
          var t = L2[n]; L2[n] = L2[m]; L2[m] = t;
          S.sezioni = sezioniTutte(L2); disegnaSezioni(k); disegnaVede();
          var nb = $('sw-sezioni').querySelector('.sw-sez[data-k="' + k + '"] button[data-v="' + b.dataset.v + '"]');
          if (nb && !nb.disabled) nb.focus();
        };
      });
    });
  }
  /* 6 dic 2026 (gradino 4): i ritocchi, solo Studio Web (SITO_RITOCCHI in sito-web-comune.js).
     S.rit tiene solo quello che l'impresa tocca; il resto si legge dalla riga salvata. */
  /* 7 dic 2026 (funzione 5): il colore di adesso (uno dei 16 o «il tuo colore») */
  function mioOra() { var a = aspettoOra(); return (a && a.mio) || window.SITO_MIO_DEF; }
  function coloreOra() { return window.sitoColore(S.colore, aspettoOra()); }
  function disegnaMio() {
    var box = $('sw-mio'); if (!box) return;
    var m = mioOra(), on = S.colore === 'mio', C = on ? coloreOra() : null;
    box.className = 'sw-mio' + (on ? ' on' : '');
    box.innerHTML = '<span class="sw-mio-tit">Il tuo colore</span>' +
      '<label><input type="color" id="sw-mio-1" value="' + esc(m.c1) + '"> Colore principale</label>' +
      '<label><input type="color" id="sw-mio-2" value="' + esc(m.c2) + '"> Colore dei pulsanti</label>' +
      (C && C.scurito ? '<span class="sw-mio-nota">Era troppo chiaro per leggere le scritte: l\'abbiamo scurito un po\'.</span>' : '');
    ['1', '2'].forEach(function (n) {
      $('sw-mio-' + n).oninput = function () {
        var v = mioOra(), nuovo = { c1: v.c1, c2: v.c2 };
        nuovo['c' + n] = this.value;
        S.rit.mio = nuovo; S.colore = 'mio';
        clearTimeout(S.mioTimer); S.mioTimer = setTimeout(disegna, 120);
      };
    });
  }
  function ritocchiOra() { return window.sitoRitocchi(S.piano, Object.assign({}, (S.riga && S.riga.aspetto) || {}, S.rit)); }
  function disegnaRitocchi(star, CC) {
    var R = window.SITO_RITOCCHI, ora = ritocchiOra(), t2 = window.sitoTestoSu(CC.c2);
    var stile = '--tc1:' + CC.c1 + ';--tc2:' + CC.c2 + ';--tt2:' + t2;
    var schizzo = {
      tema: function (k) { return '<div class="sw-rs tema' + (k === 'scuro' ? ' scuro' : '') + '"><u></u><i style="width:58%"></i><i style="width:40%"></i><s><b></b><b></b><b></b></s></div>'; },
      pulsanti: function (k) { return '<div class="sw-rs"><em style="border-radius:' + ({ arrotondati: '10px', tondi: '999px', squadrati: '3px' })[k] + '">Chiama</em></div>'; },
      angoli: function (k) { var r = ({ morbidi: '8px', squadrati: '2px', tondi: '18px' })[k]; return '<div class="sw-rs ang"><b style="border-radius:' + r + '"></b><b style="border-radius:' + r + '"></b></div>'; },
      bordi: function (k) { return k === 'vetro' ? '<div class="sw-rs bor vet"><b>Idraulico</b><em>Chiama</em></div>' : k === 'scritta' ? '<div class="sw-rs bor scr"><b>Idraulico</b><em>Chiama</em></div>' : '<div class="sw-rs bor"><b>Idraulico</b><em>Chiama</em></div>'; },
      galleria: function (k) { return k === 'griglia' ? '<div class="sw-rs gal"><b></b><b></b><b></b><b></b><b></b><b></b></div>' : '<div class="sw-rs gal scorri"><b></b><b></b><b></b><span class="fr">›</span></div>'; }
    };
    ['tema', 'pulsanti', 'angoli', 'bordi', 'galleria'].forEach(function (g) {
      var box = $('sw-rit-' + g);
      box.innerHTML = Object.keys(R[g]).map(function (k) {
        return '<button type="button" class="' + (ora[g] === k ? 'on' : '') + '" data-v="' + k + '" style="' + stile + '">' + schizzo[g](k) + R[g][k] + '</button>';
      }).join('');
      box.querySelectorAll('button').forEach(function (b) {
        b.onclick = function () { S.rit[g] = b.dataset.v; disegna(); };
      });
    });
  }

  /* «Come viene»: le parti nello stesso ordine e con le stesse regole del sito vero */
  function vedeSezioni() {
    var i = impresa() || {}, star = S.piano === 'star', n = 0;
    var ff = (S.foto.length ? S.foto : S.fotoDisponibili.slice(0, max().foto)).slice(0, 6);
    var anniF = i.anno_fondazione ? (new Date().getFullYear() - Number(i.anno_fondazione)) : 0;
    var blocco = function (tit, dentro) { return '<div class="sw-m-sez' + ((n++ % 2) ? ' gr' : '') + '"><h4>' + tit + '</h4>' + dentro + '</div>'; };
    var pezzo = {
      numeri: function () {
        var nn = [];
        if (anniF > 0) nn.push([anniF, 'anni']);
        if (S.lavori.length) nn.push([S.lavori.length, 'tipi di lavori']);
        return nn.length >= 2 ? '<div class="sw-m-num">' + nn.map(function (x) { return '<div><b>' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span></div>'; }).join('') + '</div>' : '';
      },
      lavori: function () { return S.lavori.length ? blocco(star ? 'I nostri servizi' : 'I lavori che facciamo', '<div class="sw-m-card">' + S.lavori.map(function (l) { return '<div>' + esc(l) + '</div>'; }).join('') + '</div>') : ''; },
      passi: function () { return blocco('Come funziona', '<div class="sw-m-passi"><div><i>1</i>Ci contatti</div><div><i>2</i>Vediamo il lavoro</div><div><i>3</i>Lavoro fatto</div></div>'); },
      chi: function () { var t = S.chi.trim() || (star ? (i.descrizione || '') : ''); return t ? blocco('Chi siamo', '<p class="sw-m-chi">' + esc(t) + '</p>') : ''; },
      foto: function () { var sc = star && ritocchiOra().galleria === 'scorrimento' && ff.length > 2; return ff.length ? blocco(star ? 'I nostri lavori' : 'Foto dei cantieri', (sc ? '<div class="sw-m-scorri"><span class="fr">›</span>' : '') + '<div class="sw-m-foto' + (sc ? ' scorri' : '') + '">' + ff.map(function (u) { return '<div style="background-image:url(\'' + esc(u).replace(/'/g, '%27') + '\')"></div>'; }).join('') + '</div>' + (sc ? '</div>' : '')) : ''; },
      recensioni: function () { var l = S.recensioni || []; return l.length ? blocco('Cosa dicono i clienti', '<div class="sw-m-rec">' + l.slice(0, 2).map(function (x) { var n = Math.max(1, Math.min(5, Math.round(x.stelle) || 1)); return '<div><b>' + '★★★★★'.slice(0, n) + '</b>' + esc(x.nome_cliente || 'Cliente') + '</div>'; }).join('') + '</div>') : ''; },
      offerte: function () { var l = S.offerte.filter(function (o) { return !o.su; }); return l.length ? blocco('Le nostre offerte', '<div class="sw-m-of">' + l.map(function (o) { return '<div><span style="background-image:url(\'' + esc(o.u).replace(/'/g, '%27') + '\')"></span>' + (String(o.t || '').trim() ? '<b>' + esc(o.t) + '</b>' : '') + '</div>'; }).join('') + '</div>') : ''; },
      documenti: function () { var l = S.documenti.filter(function (o) { return !o.su; }); return l.length ? blocco('Documenti da scaricare', '<div class="sw-m-doc">' + l.map(function (o) { return '<div><i>PDF</i><b>' + esc(o.n || 'Documento') + '</b><em>Scarica</em></div>'; }).join('') + '</div>') : ''; },
      domande: function () { return blocco('Domande frequenti', '<div class="sw-m-faq"><div>Quanto costa un lavoro?</div><div>In che zona lavorate?</div></div>'); }
    };
    var html = sezioniOra().filter(function (x) { return x.on; }).map(function (x) { return pezzo[x.k](); }).join('');
    return html + '<div class="sw-m-sez ult' + ((n % 2) ? ' gr' : '') + '"><h4>Chiedi un preventivo</h4><div class="sw-m-prev"><div><i></i><i></i><i class="bt"></i></div><div><i></i><i></i></div></div></div>';
  }

  function disegnaVede() {
    var i = impresa() || {};
    var st = window.sitoTestata(S.piano, S.testata), ft = fotoTestata();
    if (!ft && st === 'meta') st = 'colore';
    var hd = $('sw-m-head');
    hd.className = 'sw-m-head' + (st === 'foto' && ft ? ' st-foto' : '') + (st === 'meta' ? ' st-meta' : '') + (st === 'logo' ? ' st-logo' : '');
    hd.style.backgroundImage = (st === 'foto' && ft) ? 'url("' + String(ft).replace(/"/g, '%22') + '")' : '';
    $('sw-m-lato').style.display = st === 'meta' ? '' : 'none';
    $('sw-m-lato').style.backgroundImage = st === 'meta' ? 'url("' + String(ft).replace(/"/g, '%22') + '")' : '';
    var m = $('sw-m');
    var R = ritocchiOra();
    m.classList.toggle('scuro', R.tema === 'scuro');
    m.classList.toggle('pul-tondi', R.pulsanti === 'tondi');
    m.classList.toggle('pul-squadrati', R.pulsanti === 'squadrati');
    m.classList.toggle('ang-squadrati', R.angoli === 'squadrati');
    m.classList.toggle('ang-tondi', R.angoli === 'tondi');
    m.classList.toggle('solo-scritta', R.bordi === 'scritta');
    m.classList.toggle('vetro', R.bordi === 'vetro');
    var V = window.sitoVariabili(S.colore, aspettoOra());
    Object.keys(V).forEach(function (k) { m.style.setProperty(k, V[k]); });
    var F = window.SITO_CARATTERI[S.carattere] || window.SITO_CARATTERI.moderno;
    caricaCaratteri();
    m.style.setProperty('--f-tit', F.tit + ',system-ui,sans-serif');
    m.style.setProperty('--f-testo', F.testo + ',system-ui,sans-serif');
    m.style.setProperty('--f-peso', F.peso);
    $('sw-url').textContent = urlSito().replace('https://', '');
    var t = $('sw-m-tondo');
    t.classList.remove('lg');
    if (S.piano === 'star' && S.logo.modello) { t.style.backgroundImage = ''; t.classList.add('lg'); t.innerHTML = window.sitoLogoSvg(Object.assign(logoDati(S.logo.modello), (R.tema === 'scuro' && st === 'logo') ? { testo: '#ffffff' } : {})); }
    else if (i.logo_url && i.logo_url !== '/img/logo.png') { t.textContent = ''; t.style.backgroundImage = 'url("' + String(i.logo_url).replace(/"/g, '%22') + '")'; }
    else { t.style.backgroundImage = ''; t.textContent = iniziali(nomeImpresa(i)); }
    $('sw-m-nome').textContent = nomeImpresa(i);
    $('sw-m-citta').textContent = i.citta || '';
    $('sw-m-frase').textContent = S.frase;
    var btn = [];
    if (S.wa.on) btn.push('<span>WhatsApp</span>');
    if (S.tel.on) btn.push('<span class="ch">Chiama</span>');
    if (S.email.on && !btn.length) btn.push('<span class="ch">Scrivici</span>');
    $('sw-m-btn').innerHTML = btn.join('');
    $('sw-m-sezioni').innerHTML = vedeSezioni();
    vivoManda();
  }

  /* ================= 11 dic 2026 — IDEA 3: ANTEPRIMA DAL VIVO =================
     Nel riquadro gira sito.html vero (?bozza=1): riceve la bozza di adesso, anche
     non salvata, e la disegna con lo stesso codice del sito online. Se il riquadro
     non parte (rete), resta il disegno semplice di prima (#sw-m). */
  var V = { pronto: false, vista: 'pc', t: 0, rec: null, foto: null };
  var DOVE = { testa: '3', logo: '11', lavori: '4', pd: '4', pagina: '4', foto: '6', offerte: '7', documenti: '8', contatti: '9', chi: '10', numeri: 'sez', passi: 'sez', domande: 'sez' };
  function vivoLega(sec) {
    var f = $('sw-vivo-f');
    window.addEventListener('message', function (e) {
      if (e.origin !== location.origin || !f || e.source !== f.contentWindow || !e.data) return;
      if (e.data.tipo === 'ti-sito-pronto') {
        V.pronto = true;
        /* sul telefono il sito largo verrebbe minuscolo: si parte da «Telefono» */
        if (window.innerWidth < 700) { V.vista = 'tel'; $('sw-vista').querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x.dataset.v === 'tel'); }); }
        sec.querySelector('.sw-vede').classList.add('vivo');
        $('sw-vede-piede').textContent = 'Tocca una parte del sito per cambiarla.';
        vivoAdatta(); vivoDati(); vivoManda(true);
      }
      if (e.data.tipo === 'ti-sito-tocca') vivoVaiA(e.data.parte);
    });
    $('sw-vista').querySelectorAll('button').forEach(function (b) {
      b.onclick = function () {
        V.vista = b.dataset.v;
        $('sw-vista').querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
        vivoAdatta(); vivoManda(true);
      };
    });
    /* ogni cosa scritta o toccata nel questionario arriva al riquadro (anche le pagine dei lavori) */
    sec.addEventListener('input', function () { vivoManda(); });
    sec.addEventListener('change', function () { vivoManda(); });
    sec.addEventListener('click', function () { vivoManda(); });
    if (window.ResizeObserver) new ResizeObserver(function () { vivoAdatta(); }).observe($('sw-vivo'));
    window.addEventListener('resize', vivoAdatta);
  }
  function vivoZoom() {
    var box = $('sw-vivo'); if (!box) return 1;
    var W = box.clientWidth, H = box.clientHeight;
    if (V.vista === 'tel') return Math.min(1, (W - 40) / 399, (H - 40) / 764);
    return W / 1280;
  }
  function vivoAdatta() {
    var box = $('sw-vivo'), sc = $('sw-vivo-sc'); if (!box || !sc || !V.pronto) return;
    var W = box.clientWidth, H = box.clientHeight, z = vivoZoom();
    box.classList.toggle('tel', V.vista === 'tel');
    if (V.vista === 'tel') {
      sc.style.width = '399px'; sc.style.height = '764px';
      sc.style.left = Math.max(0, (W - 399 * z) / 2) + 'px'; sc.style.top = Math.max(0, (H - 764 * z) / 2) + 'px';
    } else {
      sc.style.width = '1280px'; sc.style.height = Math.ceil(H / z) + 'px'; sc.style.left = '0'; sc.style.top = '0';
    }
    sc.style.transform = 'scale(' + z + ')';
  }
  /* recensioni e foto pubbliche: come le prende il sito vero (sito_pubblico) */
  async function vivoDati() {
    var c = client(), i = impresa(); if (!c || !i || !i.id) return;
    try {
      var sess = await c.auth.getSession(), uid = sess && sess.data && sess.data.session && sess.data.session.user && sess.data.session.user.id;
      var r = await c.from('feedback_clienti').select('nome_cliente,testo,stelle,stelle_qualita,stelle_puntualita,stelle_prezzo,stelle_professionalita,mese_lavoro,anno_lavoro,risposta_impresa,created_at').eq('impresa_id', i.id).eq('confermata', true)
        .order('verificata', { ascending: false }).order('created_at', { ascending: false }).limit(12);
      V.rec = ((r && r.data) || []).filter(function (x) { return String(x.testo || '').trim(); }).slice(0, 6)
        .map(function (x) { return { nome: x.nome_cliente, testo: x.testo, stelle: window.sitoVoto(x), quando: x.created_at, lavoro: x.mese_lavoro && x.anno_lavoro ? x.mese_lavoro + ' ' + x.anno_lavoro : '', risposta: x.risposta_impresa }; });
      if (uid) {
        var f = await c.from('lavori_foto').select('foto').eq('owner_id', uid).eq('pubblico', true)
          .order('ordine', { ascending: false, nullsFirst: false }).order('created_at', { ascending: false }).limit(24);
        V.foto = ((f && f.data) || []).map(function (x) { return x.foto; }).filter(Boolean);
      }
    } catch (e) { /* senza, il riquadro va lo stesso */ }
    vivoManda(true);
  }
  function vivoD() {
    var i = impresa(); if (!i || !i.id) return null;
    var s = datiDaSalvare();
    s.aspetto = senzaPrima(aspettoOra());
    s.stato = 'bozza';
    return {
      sito: s,
      impresa: {
        id: i.id, nome: nomeImpresa(i), tipo: i.tipo, citta: i.citta, provincia: i.provincia, indirizzo: i.indirizzo,
        telefono: i.telefono, whatsapp: i.whatsapp, email: i.email, logo_url: i.logo_url, copertina: i.foto_copertina_url,
        descrizione: i.descrizione, anno_fondazione: i.anno_fondazione, anni_esperienza: i.anni_esperienza, dipendenti: i.dipendenti,
        mestiere: i.mestiere, mestieri: i.mestieri, zone: i.zone, orari: i.orari,
        valutazione: i.valutazione_media != null ? i.valutazione_media : i.rating, num_recensioni: i.num_recensioni,
        sopralluogo_gratuito: i.sopralluogo_gratuito, risponde_24h: i.risponde_24h, preventivo_online: i.preventivo_online
      },
      foto_lavori: V.foto || S.fotoDisponibili.slice(0, 24),
      recensioni: V.rec || []
    };
  }
  function vivoManda(subito) {
    if (!V.pronto) return;
    clearTimeout(V.t);
    V.t = setTimeout(function () {
      var f = $('sw-vivo-f'), D; if (!f || !f.contentWindow) return;
      try { D = vivoD(); } catch (e) { return; }
      if (D) f.contentWindow.postMessage({ tipo: 'ti-sito-bozza', D: JSON.parse(JSON.stringify(D)), zoom: 1 / vivoZoom() }, location.origin);
    }, subito ? 0 : 180);
  }
  /* tocca una parte del sito: si va alla domanda giusta del questionario, che lampeggia */
  function vivoVaiA(k) {
    var n = DOVE[k]; if (!n) return;
    vaiA({ n: n, fuoco: k === 'testa' || k === 'chi' });
  }
  /* porta alla domanda n (o al riquadro con id x.el), la fa lampeggiare, mette il cursore nel campo */
  function vaiA(x) {
    var n = x.n, el = x.el ? $(x.el) : null;
    if (el && !el.offsetParent) el = null;
    if (!el && n === 'sez') el = $('sw-sezioni');
    if (!el && n && n !== 'sez') document.querySelectorAll('#sec-sito-web .sw-d').forEach(function (d) { var t = d.querySelector('.sw-d-tit .sw-n'); if (!el && t && t.textContent.trim() === n && d.offsetParent) el = d; });
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: n === 'sez' ? 'center' : 'start' });
    el.classList.add('sw-lampo');
    setTimeout(function () { el.classList.remove('sw-lampo'); }, 1800);
    var campo = x.campo ? $(x.campo) : (x.fuoco && n !== 'sez' ? el.querySelector('textarea,input[type=text]') : null);
    if (campo) setTimeout(function () { try { campo.focus({ preventScroll: true }); } catch (_) {} }, 500);
  }

  /* ================= 11 dic 2026 — IDEA 5: LISTA FINALE A SPUNTE =================
     Un posto solo per «cosa manca»: la lista sopra «Attiva» e il Salva leggono
     tutti e due controlli(). salva:true = senza, il sito non si salva (come prima);
     attiva:true = serve solo per pagare (fattura, dominio: li salva «Attiva»);
     cons:true = consigliato, non blocca. Toccando una riga si va alla domanda. */
  function controlli() {
    var L = [], fr = S.frase.trim().length;
    /* 15 dic 2026: se la domanda 10 è vuota, lo Studio Web mostra la descrizione del profilo: allora non blocca il salvataggio */
    var ch = (S.chi.trim() || (S.piano === 'star' ? String((impresa() || {}).descrizione || '') : '')).trim().length;
    var attivo = !!(S.riga && S.riga.stato === 'attivo');
    L.push({ n: '2', t: 'L\'indirizzo del sito', ok: !!S.libero, salva: true, campo: 'sw-nome',
      msg: 'Scegli un indirizzo libero (domanda 2).' });
    /* 6 dic 2026: frase e «Due righe su di te» obbligatorie — ogni sito diverso dagli altri (per Google) */
    L.push({ n: '3', t: 'La frase sotto il tuo nome', ok: fr >= 15, salva: true, campo: 'sw-frase',
      su: fr && fr < 15 ? 'Ancora ' + (15 - fr) + ' lettere' : '',
      msg: 'Scrivi la frase sotto il tuo nome (domanda 3): almeno 15 lettere.' });
    L.push({ n: '4', t: 'I lavori che fai', ok: S.lavori.length > 0, salva: true,
      su: S.lavori.length ? S.lavori.length + (S.lavori.length === 1 ? ' lavoro' : ' lavori') : '',
      msg: 'Scegli almeno un lavoro (domanda 4).' });
    var nessuno = !S.wa.on && !S.tel.on && !S.email.on, senzaNum = (S.wa.on && !S.wa.numero.trim()) || (S.tel.on && !S.tel.numero.trim());
    L.push({ n: '9', t: 'Come ti contattano i clienti', ok: !nessuno && !senzaNum, salva: true,
      su: !nessuno && senzaNum ? 'Manca il numero di telefono' : '',
      msg: nessuno ? 'Scegli almeno un modo per farti contattare (domanda 9).' : 'Scrivi il numero di telefono (domanda 9).' });
    L.push({ n: '10', t: 'Due righe su di te', ok: ch >= 40, salva: true, campo: 'sw-chi',
      su: ch && ch < 40 ? 'Ancora ' + (40 - ch) + ' lettere' : '',
      msg: 'Scrivi due righe su di te (domanda 10): almeno 40 lettere.' });
    /* il prima e dopo compare solo se ce n'e' almeno uno cominciato */
    var pdC = S.lavori.some(function (l) { var P = S.pagine[l]; return P && Array.isArray(P.pd) && P.pd.some(function (y) { return y.p || y.d || String(y.z || '').trim() || String(y.e || '').trim() || String(y.a || '').trim(); }); });
    var pdM = pdManca();
    if (pdC) L.push({ n: '4', t: 'Le foto prima e dopo', ok: !pdM, salva: true, su: pdM.replace(/\s*\(domanda 4\)\.?$/, '').replace(/^Nel prima e dopo di /, 'In ').replace(/\.$/, ''), msg: pdM });
    /* per pagare (solo TrovaImpresa Studio Web non ancora acceso): si salvano con «Attiva» */
    if (!attivo && S.piano === 'star' && S.fatt && S.fatt.errori) {
      var ef = S.fatt.errori();
      L.push({ el: 'sw-d-fatt', t: 'Dati per la fattura', ok: !ef.length, attiva: true, su: ef.length === 1 ? 'Manca ' + ef[0] : (ef.length ? 'Mancano ' + ef.length + ' dati' : '') });
    }
    if (domServe() && S.dom && S.dom.errori) {
      var ed = S.dom.errori();
      L.push({ el: 'sw-d-dom', t: 'Intestatario del dominio .it', ok: !ed.length, attiva: true, su: ed.length === 1 ? 'Manca ' + ed[0] : (ed.length ? 'Mancano ' + ed.length + ' dati' : '') });
    }
    /* consigliati: non bloccano */
    var senzaT = S.lavori.filter(function (l) { var P = S.pagine[l]; return !(P && String(P.t || '').trim()); });
    if (S.lavori.length) L.push({ n: '4', t: 'La pagina di ogni lavoro', ok: !senzaT.length, cons: true,
      su: senzaT.length ? 'Scrivi le «Due righe» di ' + (senzaT.length === 1 ? '«' + senzaT[0] + '»' : senzaT.length + ' lavori') : '' });
    L.push({ n: '6', t: 'Le foto dei tuoi lavori', ok: S.foto.length > 0 || S.fotoDisponibili.length > 0, cons: true,
      su: S.foto.length || S.fotoDisponibili.length ? '' : 'Senza foto il sito sembra vuoto' });
    return L;
  }
  function disegnaLista() {
    var box = $('sw-lista'); if (!box || !S.caricato) return;
    var L = controlli(), obb = L.filter(function (x) { return !x.cons; }), pronti = obb.filter(function (x) { return x.ok; }).length;
    var attivo = !!(S.riga && S.riga.stato === 'attivo');
    var riga = function (x, k) {
      var cl = x.ok ? 'ok' : (x.cons ? 'cons' : 'manca');
      var parola = x.ok ? 'Fatto ✓' : (x.cons ? 'Meglio farlo ›' : 'Manca ›');
      return '<button type="button" class="sw-li ' + cl + '" data-li="' + k + '">' +
        '<span class="sw-n">' + (x.n && x.n !== 'sez' ? x.n : '✎') + '</span>' +
        '<span class="sw-li-t">' + esc(x.t) + (x.su && !x.ok ? '<small>' + esc(x.su) + '</small>' : '') + '</span>' +
        '<span class="sw-li-s">' + parola + '</span></button>';
    };
    var html = '<div class="sw-d-tit">' + (attivo ? 'Prima di salvare' : 'Prima di attivare') +
      '<span class="sw-li-conta">' + pronti + ' su ' + obb.length + ' pronte</span></div>';
    if (pronti === obb.length) html += '<div class="sw-li-tutto">Tutto pronto: ' + (attivo ? 'puoi salvare le modifiche.' : 'puoi attivare il sito.') + '</div>';
    html += L.map(function (x, k) { return x.cons ? '' : riga(x, k); }).join('');
    var cons = L.map(function (x, k) { return x.cons ? riga(x, k) : ''; }).join('');
    if (cons) html += '<div class="sw-li-sotto">Per un sito più forte</div>' + cons;
    box.innerHTML = html;
    box.L = L;
  }
  function listaLega(sec) {
    var t = 0;
    var dopo = function () { clearTimeout(t); t = setTimeout(disegnaLista, 250); };
    sec.addEventListener('input', dopo);
    sec.addEventListener('change', dopo);
    sec.addEventListener('click', function (e) {
      var b = e.target.closest('.sw-li');
      if (b) { var box = $('sw-lista'), x = box && box.L && box.L[+b.getAttribute('data-li')]; if (x) vaiA(x); return; }
      dopo();
    });
  }

  /* 6 dic 2026 — il numero si prende dal profilo SOLO quando il sito si crea.
     Se poi l'impresa cambia numero nel profilo, qui compare «Usa il numero del
     profilo»: lo mette nelle caselle, il Salva resta suo (niente cambia da solo). */
  function cifre(t) { return String(t || '').replace(/[^0-9]/g, '').replace(/^(00)?39(?=3\d{8,9}$)/, ''); }
  function numeroProfilo() {
    var box = $('sw-num-prof'), i = impresa() || {};
    if (!box) return;
    var nWa = i.whatsapp || i.telefono || '', nTel = i.telefono || '';
    var diverso = (S.wa.on && nWa && cifre(nWa) !== cifre(S.wa.numero)) || (S.tel.on && nTel && cifre(nTel) !== cifre(S.tel.numero));
    box.className = 'sw-num-prof' + (diverso ? ' on' : '');
    if (!diverso) { box.innerHTML = ''; return; }
    box.innerHTML = '<span>Nel tuo profilo il numero è ' + esc(nTel || nWa) + '</span><button type="button" id="sw-num-usa">Usa il numero del profilo</button>';
    $('sw-num-usa').onclick = function () {
      if (S.wa.on && nWa) S.wa.numero = nWa;
      if (S.tel.on && nTel) S.tel.numero = nTel;
      $('sw-wa').value = S.wa.numero; $('sw-tel').value = S.tel.numero;
      disegnaVede(); numeroProfilo();
    };
  }

  function riempiCampi() {
    $('sw-nome').value = S.indirizzo;
    $('sw-frase').value = S.frase;
    $('sw-wa-on').checked = S.wa.on; $('sw-wa').value = S.wa.numero;
    $('sw-tel-on').checked = S.tel.on; $('sw-tel').value = S.tel.numero;
    $('sw-email-on').checked = S.email.on;
    $('sw-chi').value = S.chi; $('sw-fb').value = S.fb; $('sw-ig').value = S.ig;
    numeroProfilo();
    $('sw-lg-scritta').value = S.logo.scritta; $('sw-lg-sotto').value = S.logo.sotto;
  }

  async function carica() {
    var c = client(), i = impresa();
    if (!c || !i || !i.id) { setTimeout(carica, 600); return; }
    var sess = await c.auth.getSession();
    var uid = sess && sess.data && sess.data.session && sess.data.session.user && sess.data.session.user.id;

    var r = await c.from('siti_imprese').select('*').eq('impresa_id', i.id).maybeSingle();
    var f = uid ? await c.from('lavori_foto').select('foto').eq('owner_id', uid)
      .order('ordine', { ascending: false, nullsFirst: false }).order('created_at', { ascending: false }).limit(30) : { data: [] };
    S.fotoDisponibili = ((f && f.data) || []).map(function (x) { return x.foto; }).filter(Boolean);
    /* 12 dic 2026: le SUE recensioni confermate, per sceglierne una per reparto (le ultime in cima) */
    var rc = await c.from('feedback_clienti').select('id,nome_cliente,testo,stelle,stelle_qualita,stelle_puntualita,stelle_prezzo,stelle_professionalita,created_at').eq('impresa_id', i.id)
      .eq('confermata', true).order('created_at', { ascending: false }).limit(50);
    S.recensioni = ((rc && rc.data) || []).filter(function (x) { return String(x.testo || '').trim(); });
    S.recensioni.forEach(function (x) { x.stelle = window.sitoVoto(x); });   /* 23 dic 2026: la colonna stelle e' vuota */

    var riga = r && r.data;
    S.riga = riga || null;
    /* il riquadro del dominio parte dai dati della fattura: si carica dopo */
    var dom = function () { if (S.dom) S.dom.carica(i, S.riga && S.riga.intestatario_dominio, S.fatt && S.fatt.dati ? S.fatt.dati() : null, domNome()); };
    if (S.fatt) S.fatt.carica(c, i).then(dom, dom); else dom();
    fotoSalvato();
    if (riga) {
      S.piano = (riga.piano === 'base' && riga.stato !== 'attivo') ? 'star' : riga.piano; S.periodo = riga.periodo; S.indirizzo = riga.indirizzo; S.frase = riga.frase || '';
      S.lavori = riga.lavori || []; S.pagine = (riga.pagine && typeof riga.pagine === 'object') ? JSON.parse(JSON.stringify(riga.pagine)) : {}; S.pagineChiave = ''; S.colore = (window.SITO_COLORI[riga.colore] || riga.colore === 'mio') ? riga.colore : 'blu'; S.foto = (riga.foto || []).slice(); S.offerte = JSON.parse(JSON.stringify(riga.offerte || [])); S.documenti = JSON.parse(JSON.stringify(riga.documenti || []));
      S.carattere = window.SITO_CARATTERI[(riga.aspetto || {}).carattere] ? riga.aspetto.carattere : 'moderno';
      S.testata = window.SITO_TESTATE[(riga.aspetto || {}).testata] ? riga.aspetto.testata : '';
      S.sezioni = null;   /* si legge da S.riga.aspetto.sezioni finché non si tocca */
      S.rit = {};         /* idem per i ritocchi (aspetto.tema/pulsanti/galleria) */
      var k = riga.contatti || {};
      S.wa = { on: !!(k.whatsapp && k.whatsapp.on), numero: (k.whatsapp && k.whatsapp.numero) || '' };
      S.tel = { on: !!(k.telefono && k.telefono.on), numero: (k.telefono && k.telefono.numero) || '' };
      S.email = { on: !!(k.email && k.email.on) };
      S.chi = riga.chi_siamo || ''; S.fb = riga.facebook || ''; S.ig = riga.instagram || '';
      S.emailImpresa = riga.email_impresa || '';
      S.logo = logoDiPartenza(i, riga.logo);
    } else {
      /* prima volta: tutto quello che si puo' lo prendiamo dal profilo */
      if (S.pianoScelto) S.piano = S.pianoScelto;
      S.indirizzo = window.sitoIndirizzoDaNome(nomeImpresa(i));
      /* 6 dic 2026: niente frase uguale per tutti («Muratore a Rieti e provincia»): la scrive l'impresa, obbligatoria */
      S.frase = '';
      S.lavori = lavoriProposti().slice(0, max().lavori);
      S.foto = S.fotoDisponibili.slice(0, max().foto);
      S.wa = { on: !!(i.whatsapp || i.telefono), numero: i.whatsapp || i.telefono || '' };
      S.tel = { on: !!i.telefono, numero: i.telefono || '' };
      S.email = { on: !i.telefono && !i.whatsapp };
      S.chi = String(i.descrizione || '').trim().slice(0, 600);   /* le sue parole del profilo, da ritoccare */
      S.logo = logoDiPartenza(i, null);
    }
    S.caricato = true;
    riempiCampi();
    controllaLibero();
    disegna();
  }

  /* 6 dic 2026: «torna a com'era prima». Dentro aspetto.prima sta il colore + la grafica
     com'erano PRIMA dell'ultimo salvataggio che li ha cambiati (niente colonna nuova). */
  function aspettoOra() {
    return Object.assign({}, (S.riga && S.riga.aspetto) || {}, { carattere: S.carattere }, S.testata ? { testata: window.sitoTestata(S.piano, S.testata) } : {}, S.sezioni ? { sezioni: S.sezioni } : {}, S.rit);
  }
  function senzaPrima(a) { var x = Object.assign({}, a || {}); delete x.prima; return x; }
  function lookNorm(colore, a) {
    a = a || {};
    var R = window.sitoRitocchi('star', a);
    return JSON.stringify([colore, a.carattere || 'moderno', a.testata || '', a.sezioni || null, R.tema, R.pulsanti, R.galleria, R.angoli, R.bordi, colore === 'mio' ? (a.mio || null) : null]);
  }
  function fotoSalvato() { S.salvato = S.riga ? JSON.parse(JSON.stringify({ colore: S.riga.colore, aspetto: senzaPrima(S.riga.aspetto) })) : null; }
  function lookSalvato() { return S.salvato || null; }
  function prima() { var p = S.riga && S.riga.aspetto && S.riga.aspetto.prima; return (p && p.aspetto) ? p : null; }
  function disegnaIndietro() {
    var b = $('sw-indietro'); if (!b) return;
    var p = prima();
    b.style.display = (p && lookNorm(p.colore, p.aspetto) !== lookNorm(S.colore, aspettoOra())) ? '' : 'none';
  }
  function tornaComeraPrima() {
    var p = prima(); if (!p) return;
    S.riga.aspetto = Object.assign({}, senzaPrima(p.aspetto), { prima: p });
    S.colore = (window.SITO_COLORI[p.colore] || p.colore === 'mio') ? p.colore : 'blu';
    S.carattere = window.SITO_CARATTERI[p.aspetto.carattere] ? p.aspetto.carattere : 'moderno';
    S.testata = window.SITO_TESTATE[p.aspetto.testata] ? p.aspetto.testata : '';
    S.sezioni = null; S.rit = {};
    disegna();
    messaggio('Fatto: colori e grafica sono come prima. Premi «Vedi il sito» per salvarli.', true);
  }

  /* se colore/grafica sono cambiati rispetto all'ultimo salvato, il salvato di prima diventa «com'era prima» */
  function aspettoPerSalvare() {
    var a = senzaPrima(aspettoOra()), v = lookSalvato(), p = prima();
    if (v && lookNorm(v.colore, v.aspetto) !== lookNorm(S.colore, a)) a.prima = v;
    else if (p) a.prima = p;
    return a;
  }

  function datiDaSalvare() {
    var i = impresa();
    return {
      impresa_id: i.id,
      piano: S.piano, periodo: S.periodo,
      indirizzo: S.indirizzo,
      dominio: S.piano === 'star' ? S.indirizzo + '.it' : null,
      frase: S.frase.trim().slice(0, 110),
      lavori: S.lavori.slice(0, max().lavori),
      pagine: paginePerSalvare(),
      colore: S.colore,
      aspetto: aspettoPerSalvare(),
      foto: S.foto.slice(0, max().foto),
      offerte: S.offerte.slice(0, window.SITO_OFFERTE_MAX.n).map(function (o) { return { u: o.u, t: String(o.t || '').trim().slice(0, window.SITO_OFFERTE_MAX.t) }; }),
      documenti: S.documenti.slice(0, window.SITO_DOC_MAX.n).map(function (o) { return { u: o.u, n: (String(o.n || '').trim() || 'Documento').slice(0, window.SITO_DOC_MAX.nome), kb: o.kb || 0 }; }),
      contatti: {
        whatsapp: { on: S.wa.on, numero: S.wa.numero.trim() },
        telefono: { on: S.tel.on, numero: S.tel.numero.trim() },
        email: { on: S.email.on }
      },
      chi_siamo: S.chi.trim().slice(0, 600) || null,
      facebook: S.fb.trim() || null,
      instagram: S.ig.trim() || null,
      email_impresa: (S.piano === 'star' && S.emailImpresa) ? S.emailImpresa : null,
      logo: (S.piano === 'star' && S.logo.modello) ? {
        modello: S.logo.modello, icona: S.logo.icona,
        scritta: (S.logo.scritta.trim() || nomeImpresa(i)).slice(0, 40),
        sotto: S.logo.sotto.trim().slice(0, 40)
      } : null
    };
  }

  async function salva() {
    togliMessaggio();
    if (!S.caricato) return false;
    /* 11 dic 2026 (idea 5): i controlli stanno in controlli(), lo stesso che disegna la lista a spunte */
    var manca = controlli().filter(function (x) { return x.salva && !x.ok; })[0];
    if (manca) { messaggio(manca.msg, false); vaiA(manca); disegnaLista(); return false; }
    if (S.foto.some(function (u) { return String(u).indexOf('blob:') === 0; })) { messaggio('Aspetta: le foto si stanno ancora caricando (domanda 6).', false); return false; }
    if (S.offerte.some(function (o) { return o.su; })) { messaggio('Aspetta: una locandina si sta ancora caricando (domanda 7).', false); return false; }
    if (S.documenti.some(function (o) { return o.su; })) { messaggio('Aspetta: un PDF si sta ancora caricando (domanda 8).', false); return false; }
    var c = client(), d = datiDaSalvare(), r, pdPrima = pdUrl(S.riga && S.riga.pagine), fPrima = (S.riga && S.riga.foto) || [];
    var oPrima = ((S.riga && S.riga.offerte) || []).map(function (o) { return o.u; }), dPrima = ((S.riga && S.riga.documenti) || []).map(function (o) { return o.u; });
    if (S.riga) r = await c.from('siti_imprese').update(d).eq('id', S.riga.id).select('*');
    else r = await c.from('siti_imprese').insert(d).select('*');
    if (r.error || !r.data || !r.data.length) {
      var t = (r.error && r.error.message) || '';
      messaggio(/unique|duplicate/i.test(t) ? 'Questo indirizzo l\'ha appena preso un altro: scegline uno diverso.' : 'Non sono riuscito a salvare. Riprova tra un momento.', false);
      return false;
    }
    S.riga = r.data[0];
    pdPulisci(pdPrima, pdUrl(S.riga.pagine));
    fotoPulisci(fPrima, S.riga.foto || []);
    filePulisci('foto-lavori', 'sito-o-', oPrima, (S.riga.offerte || []).map(function (o) { return o.u; }), 'offerte');
    filePulisci('sito-documenti', 'sito-d-', dPrima, (S.riga.documenti || []).map(function (o) { return o.u; }), 'documenti');
    fotoSalvato();
    return true;
  }

  /* 25 dic 2026: il pulsante di ogni parte. Salva tutto il questionario come quello in fondo, ma non
     porta mai al pagamento; i dati della fattura e del dominio li salva solo la loro parte.
     Il messaggio in fondo da qui non si vede: lo dice il pulsante, e gli errori escono sullo schermo. */
  async function salvaParte(b, parte) {
    if (b.disabled) return;
    var vecchio = document.querySelector('.sw-salva-ko'); if (vecchio) vecchio.remove();
    b.disabled = true; b.textContent = 'Salvo…';
    var ok = false;
    try {
      ok = await salva();
      if (ok && parte === 'sw-d-fatt') ok = !!(S.fatt && await S.fatt.salva());
      if (ok && parte === 'sw-d-dom') ok = await salvaDominio();
    } catch (e) { ok = false; }
    if (ok) disegna();
    b.disabled = false; b.classList.toggle('ok', ok); b.textContent = ok ? 'Salvato ✓' : 'Salva le modifiche';
    if (ok) { setTimeout(function () { b.classList.remove('ok'); if (!b.disabled) b.textContent = 'Salva le modifiche'; }, 2500); return; }
    var k = document.createElement('div'); k.className = 'sw-salva-ko'; k.setAttribute('role', 'alert');
    k.textContent = $('sw-msg').textContent || 'Non è stato salvato: guarda i dati segnati in rosso.';
    $('sec-sito-web').appendChild(k); setTimeout(function () { k.remove(); }, 6000);
  }

  async function vediSito() {
    var b = $('sw-vedi');
    /* la finestra si apre SUBITO (dopo un'attesa il browser la blocca) */
    var w = window.open('about:blank', '_blank');
    b.disabled = true;
    var ok = await salva();
    b.disabled = false;
    if (!ok) { if (w) w.close(); return; }
    var url = '/sito/' + encodeURIComponent(S.riga.indirizzo);
    if (w) w.location.href = url; else location.href = url;
    disegna();
  }

  async function token() {
    var s = await client().auth.getSession();
    return s && s.data && s.data.session && s.data.session.access_token;
  }

  /* 10 dic 2026: il riquadro del dominio serve per lo Studio Web finche' il sito non e' acceso;
     a sito acceso solo se i dati mancano ancora (es. chi ha pagato prima di questa domanda) */
  function domServe() {
    if (S.piano !== 'star') return false;
    if (!(S.riga && S.riga.stato === 'attivo')) return true;
    /* 11 dic 2026: si riapre anche se i dati ci sono ma ne manca un pezzo (es. sede legale) */
    var D = window.DominioIntestatario;
    return D && D.completo ? !D.completo(S.riga.intestatario_dominio) : !S.riga.intestatario_dominio;
  }
  /* 11 dic 2026: il dominio scelto (l'email non puo' stare su questo dominio) */
  function domNome() {
    return (S.riga && S.riga.stato === 'attivo' && S.riga.dominio) || ((S.indirizzo || 'il-tuo-nome') + '.it');
  }
  async function salvaDominio() {
    if (!domServe()) return true;
    if (!S.dom) { messaggio('Ricarica la pagina e riprova.', false); return false; }
    var ok = await S.dom.salva(client(), S.riga.id, S.fatt && S.fatt.dati ? S.fatt.dati() : null, domNome());
    if (ok) {
      var r = await client().from('siti_imprese').select('intestatario_dominio').eq('id', S.riga.id).maybeSingle();
      if (r && r.data) S.riga.intestatario_dominio = r.data.intestatario_dominio;
    }
    return ok;
  }

  async function attiva() {
    var b = $('sw-attiva');
    b.disabled = true;
    try {
      if (!(await salva())) return;
      if (S.riga.stato === 'attivo') {
        if (!(await salvaDominio())) return;
        messaggio('Fatto: il sito è aggiornato.', true); disegna(); return;
      }
      /* 8 dic 2026: dati per la fattura prima del pagamento (il server ricontrolla) */
      if (!S.fatt) { messaggio('Ricarica la pagina e riprova.', false); return; }
      if (!(await S.fatt.salva())) return;
      /* 10 dic 2026: dati per il dominio .it (dopo la fattura: la sede si legge da li') */
      if (!(await salvaDominio())) return;
      var t = await token();
      var r = await fetch('/.netlify/functions/crea-checkout-sito', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t },
        body: JSON.stringify({ ritorno: location.origin + location.pathname })
      });
      var j = await r.json().catch(function () { return {}; });
      if (r.ok && j.url) { location.href = j.url; return; }
      messaggio(j.error || 'Il pagamento non si apre. Riprova tra un momento.', false);
    } finally { b.disabled = false; }
  }

  async function apriPortale() {
    var t = await token();
    var r = await fetch('/.netlify/functions/portale-clienti', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t },
      body: JSON.stringify({ returnUrl: location.origin + location.pathname + '#sito-web' })
    });
    var j = await r.json().catch(function () { return {}; });
    if (j.url) location.href = j.url; else messaggio(j.messaggio || 'Non riesco ad aprire la pagina del pagamento.', false);
  }

  /* piano: 'star' dalla vetrina (6 dic 2026 sera: il Base non si vende piu') (vale solo se il sito non e' ancora salvato) */
  window.apriSitoWeb = function (piano) {
    costruisci();
    S.pianoScelto = (piano === 'star') ? piano : '';
    if (typeof showSection === 'function') showSection('sito-web');
    carica();
    segnaApertura();
  };

  /* 8 dic 2026: Alessio vuole sapere chi apre «Il tuo sito web» (avvisi nel
     pannello admin + email). Una riga al giorno per impresa, la scrive il
     database (sito_segna_apertura). Se non va, il questionario va lo stesso. */
  async function segnaApertura() {
    try { var c = client(); if (c) await c.rpc('sito_segna_apertura'); } catch (e) { /* niente */ }
  }

  function avvio() {
    costruisci();
    var q = new URLSearchParams(location.search);
    if (location.hash === '#sito-web' || q.get('sito')) {
      window.apriSitoWeb();
      if (q.get('sito') === 'ok') setTimeout(function () { messaggio('Fatto! Il tuo sito si accende tra un minuto.', true); setTimeout(carica, 4000); }, 300);
      if (q.get('sito') === 'annullato') setTimeout(function () { messaggio('Pagamento annullato: il sito non è ancora acceso.', false); }, 300);
    } else {
      /* la carta dice se il sito e' online appena il pannello ha i dati */
      var giri = 0, t = setInterval(function () {
        if (impresa() && client()) { clearInterval(t); carica(); }
        else if (++giri > 40) clearInterval(t);
      }, 500);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvio);
  else avvio();
})();
