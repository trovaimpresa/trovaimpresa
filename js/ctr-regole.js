/* =====================================================================
   LE REGOLE DEI MODULI — UN POSTO SOLO (2 dic 2026)

   Qui stanno le regole «normali» (gratis, immediate, non AI) che dicono
   se una casella e' scritta bene: partita IVA, codice fiscale, IBAN,
   email, e le regole di Cliente, Dati azienda, Spesa, Documento, Nota,
   Profilo fiscale, Incasso.

   Chi le usa:
   - il gestionale delle imprese (js/gest-ai-moduli.js, «IL CONTROLLORE»):
     ctrPivaOk, ctrCfOk, ctrIbanOk, ctrRegoleCliente, ctrRegoleAzienda,
     ctrRegoleFiscoProfilo e ctrRegoleFattFornitore (spesa) chiamano queste;
   - il controllo prima dello SDI (js/gest-fatture.js): pivaOk, ibanOk;
   - il gestionale noleggio (js/caselle-controllo.js, js/nol-sdi.js): pivaOk, ibanOk;
   - il Gestionale contabilita' sito (js/gestionale-sito.js);
   - netlify/functions/spese-email-background.js: eAbbonamento().
   ⛔ Una regola si cambia QUI, e cambia dappertutto insieme. Niente
      copie nei file che la usano: sono copie che fra un mese si scollano
      (la trappola delle tre copie della formula, agosto 2026).

   COME PARLANO LE REGOLE
   Ogni regola riceve un LETTORE: L.get("nome") da' il valore scritto
   (stringa, gia' senza spazi ai lati), L.tipo() il tipo di cliente.
   Torna un elenco di {campo, grave, dice}:
     grave "rosso"   = DA CORREGGERE (cosi' esce sbagliato)
     grave "arancio" = DA GUARDARE   (si puo', ma e' meglio vederlo)
   Chi chiama decide dove sta la casella `campo` e come colorarla.
   ⛔ Le regole AVVISANO e basta: non spengono mai il Salva.
   ===================================================================== */
(function (radice, fabbrica) {
  var R = fabbrica();
  if (typeof module === "object" && module.exports) module.exports = R;
  if (radice) radice.CtrRegole = R;
})(typeof window !== "undefined" ? window : null, function () {
  "use strict";

  var EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  function T(v) { return String(v == null ? "" : v).trim(); }
  /* solo le cifre: «IT 012 345 678 90» ha 11 cifre vere e non e' sbagliata */
  function cifre(v) { return String(v || "").replace(/\D/g, ""); }

  /* l'ultima cifra della partita IVA si calcola dalle altre 10 */
  function pivaOk(n) {
    if (!/^\d{11}$/.test(n)) return false;
    var t = 0;
    for (var i = 0; i < 10; i++) { var c = +n[i]; if (i % 2 === 1) { c *= 2; if (c > 9) c -= 9; } t += c; }
    return ((10 - t % 10) % 10) === +n[10];
  }
  /* il codice fiscale di una persona: la 16a lettera si calcola dalle altre
     15 (anche con le lettere al posto dei numeri, l'omocodia) */
  function cfOk(v) {
    var s = String(v || "").replace(/\s/g, "").toUpperCase();
    if (!/^[A-Z]{6}[0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]$/.test(s)) return false;
    var DISP = [1, 0, 5, 7, 9, 13, 15, 17, 19, 21, 2, 4, 18, 20, 11, 3, 6, 8, 12, 14, 16, 10, 22, 25, 24, 23];
    var t = 0;
    for (var i = 0; i < 15; i++) {
      var ch = s[i], k = /\d/.test(ch) ? (+ch) : (ch.charCodeAt(0) - 65);
      t += (i % 2 === 0) ? DISP[k] : k;
    }
    return String.fromCharCode(65 + t % 26) === s[15];
  }
  function ibanOk(v) {
    var s = String(v || "").replace(/\s/g, "").toUpperCase();
    if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(s)) return false;
    if (s.slice(0, 2) === "IT" && s.length !== 27) return false;
    var r = (s.slice(4) + s.slice(0, 4)).replace(/[A-Z]/g, function (c) { return String(c.charCodeAt(0) - 55); });
    var m = 0; for (var i = 0; i < r.length; i++) m = (m * 10 + (+r[i])) % 97;
    return m === 1;
  }
  /* un numero scritto all'italiana: «1.500,50» → 1500.5 · vuoto → null ·
     illeggibile → NaN */
  function numIt(v) {
    var t = T(v).replace(/\s|€|%/g, "");
    if (!t) return null;
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, "");
    t = t.replace(",", ".");
    return /^-?\d+(\.\d+)?$/.test(t) ? parseFloat(t) : NaN;
  }
  function oggi() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
  function giorniDa(s, o) { if (!/^\d{4}-\d{2}-\d{2}$/.test(T(s))) return null; return Math.round((new Date(s + "T12:00:00") - new Date((o || oggi()) + "T12:00:00")) / 864e5); }
  function dIt(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(T(s)); return m ? m[3] + "/" + m[2] + "/" + m[1] : T(s); }
  var MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
  function meseIt(s) { var m = /^(\d{4})-(\d{2})/.exec(T(s)); return m ? MESI[+m[2] - 1] + " " + m[1] : T(s); }
  function euroIt(n) { var c = Math.round((+n || 0) * 100); return String(Math.floor(Math.abs(c) / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "," + String(Math.abs(c) % 100).padStart(2, "0") + " €"; }

  /* ---------------------------------------------------------------
     GLI ABBONAMENTI — i fornitori che si pagano ogni mese o ogni anno.
     Li usano il modulo della spesa (avviso se segnata «una volta») e
     spese-email-background.js (le spese arrivate per email nascono
     «abbonamento»), cosi' si riempie «Quanto costa il sito al mese».
     --------------------------------------------------------------- */
  var ABBONAMENTI = [
    ["Netlify", /\bnetlify\b/i], ["Supabase", /\bsupabase\b/i], ["Anthropic", /\banthropic\b|\bclaude\b/i],
    ["Resend", /\bresend\b/i], ["Aruba", /\baruba\b/i], ["Openapi", /\bopenapi\b/i],
    ["Meta", /\bmeta\b|\bfacebook\b|\binstagram\b/i], ["Google", /\bgoogle\b/i],
    ["HeyGen", /\bhey\s?gen\b/i], ["Stripe", /\bstripe\b/i]
  ];
  function eAbbonamento(nome) {
    var n = T(nome);
    if (!n) return false;
    for (var i = 0; i < ABBONAMENTI.length; i++) if (ABBONAMENTI[i][1].test(n)) return true;
    return false;
  }

  /* ===============================================================
     IL CLIENTE (quello del gestionale: «Clienti»)
     Un cliente compilato a meta' non si vede finche' non provi a
     fatturargli: e li' e' tardi, perche' la fattura la rifiuta lo SDI.
     opz.perSdi = il documento parte allo SDI adesso (fattura a mano del
       sito): codice fiscale del privato, codice SDI e indirizzo diventano
       DA CORREGGERE, perche' senza lo SDI la scarta.
     opz.scegliAzienda = dove si sceglie «azienda» in quel modulo.
     =============================================================== */
  function cliente(L, opz) {
    opz = opz || {};
    var out = [];
    var tipo = L.tipo();
    var sdiG = opz.perSdi ? "rosso" : "arancio";

    if (!L.get("c-nome")) out.push({ campo: "c-nome", grave: "rosso",
      dice: "Manca il nome. Senza, questa scheda non la ritrovi più e nei documenti esce vuota." });

    /* cliente estero: partita IVA, codice fiscale, CAP e codice SDI non
       hanno la forma italiana. Qui non si controllano. */
    var estero = !!(typeof window !== "undefined" && window.paeseEstero && window.paeseEstero(L.get("c-paese")));

    /* «Edilizia Bianchi srl» segnata «Privato»: si dice prima questo */
    var _soc = (tipo === "privato") && String(L.get("c-nome") || "").match(/\b(s\.?\s?r\.?\s?l\.?s?|s\.?\s?n\.?\s?c|s\.?\s?a\.?\s?s|s\.?\s?p\.?\s?a|coop(erativa)?|societ[aà])\b/i);
    if (_soc) out.push({ campo: "c-nome", grave: "arancio",
      dice: "Il nome dice «" + _soc[0] + "»: sembra un'azienda, non un privato. Se è così, " + (opz.scegliAzienda || "in «Che tipo di cliente è» scegli «Azienda»") + " e scrivi la partita IVA." });

    var nPiva = cifre(L.get("c-piva")), nCf = L.get("c-cf");
    if (!estero) {
      if (tipo === "azienda") {
        if (!nPiva) out.push({ campo: "c-piva", grave: "rosso",
          dice: "È un'azienda e la partita IVA non c'è: senza, la fattura elettronica non si può fare." });
        else if (nPiva.length !== 11) out.push({ campo: "c-piva", grave: "rosso",
          dice: "La partita IVA ha 11 cifre, questa ne ha " + nPiva.length + ". Lo SDI la rifiuta." });
      } else {
        if (!nCf) {
          if (!_soc) out.push({ campo: "c-cf", grave: (opz.perSdi && tipo === "privato") ? "rosso" : "arancio",
            dice: (tipo === "condominio"
              ? "Un condominio ha il codice fiscale: senza, quando gli fatturi ti tocca cercarlo di corsa."
              : tipo === "ente"
              ? "Un ente pubblico ha il codice fiscale di 11 cifre: senza, la fattura elettronica non si può fare."
              : opz.perSdi ? "Manca il codice fiscale: a un privato la fattura elettronica senza codice fiscale non parte."
              : "Manca il codice fiscale: per fatturare a un privato serve, e il giorno che ti serve non ce l'hai.") });
        }
        else if (nCf.length !== 16 && nCf.length !== 11) out.push({ campo: "c-cf", grave: opz.perSdi ? "rosso" : "arancio",
          dice: "Il codice fiscale di una persona ha 16 caratteri (11 se è un condominio o un ente): questo ne ha " + nCf.length + "." });
        else if (String(nCf).replace(/\s/g, "").length === 16 && !cfOk(nCf)) out.push({ campo: "c-cf", grave: "rosso",
          dice: "Questo codice fiscale ha 16 caratteri ma uno è sbagliato: l'ultima lettera non torna con le altre. Ricontrollalo sulla tessera sanitaria." });
        else if (String(nCf).replace(/\s/g, "").length === 11 && /^\d{11}$/.test(String(nCf).replace(/\s/g, "")) && !pivaOk(String(nCf).replace(/\s/g, ""))) out.push({ campo: "c-cf", grave: "rosso",
          dice: "Questo codice fiscale di 11 cifre ha una cifra sbagliata: l'ultima non torna con le altre. Ricontrollalo." });
        if (nPiva && nPiva.length !== 11) out.push({ campo: "c-piva", grave: "arancio",
          dice: "La partita IVA ha 11 cifre, questa ne ha " + nPiva.length + "." });
      }

      /* --- dove mandare la fattura elettronica --- */
      if (tipo === "ente") {
        var hSdiE = L.get("c-sdi");
        if (!hSdiE) out.push({ campo: "c-sdi", grave: "rosso",
          dice: "Manca il codice univoco ufficio: senza, la fattura a un ente pubblico non parte. Te lo dà l'ente, o lo trovi su indicepa.gov.it." });
        else if (hSdiE.length !== 6) out.push({ campo: "c-sdi", grave: "rosso",
          dice: "Il codice univoco ufficio di un ente pubblico ha 6 caratteri, questo ne ha " + hSdiE.length + "." });
      } else if (tipo !== "privato") {
        var hSdi = L.get("c-sdi"), hPec = L.get("c-pec");
        if (!hSdi && !hPec) out.push({ campo: "c-sdi", grave: "arancio",
          dice: "Né codice SDI né PEC: la fattura elettronica non sa dove andare e finisce nel cassetto fiscale, dove il cliente non la guarda." });
        else if (hSdi && hSdi.length !== 7) out.push({ campo: "c-sdi", grave: sdiG,
          dice: "Il codice SDI è di 7 caratteri, questo ne ha " + hSdi.length + "." });
      } else {
        var hSdiP = L.get("c-sdi");
        if (hSdiP && hSdiP.length !== 7) out.push({ campo: "c-sdi", grave: sdiG,
          dice: "Il codice SDI è di 7 caratteri, questo ne ha " + hSdiP.length + ". Se non ce l'ha, lascia vuoto." });
      }

      if (nPiva.length === 11 && !pivaOk(nPiva)) out.push({ campo: "c-piva", grave: "rosso",
        dice: "Questa partita IVA ha 11 cifre ma una è sbagliata: l'ultima non torna con le altre. Ricontrollala." });
      var hCap = L.get("c-cap"), hProv = L.get("c-prov");
      if (hCap && !/^\d{5}$/.test(hCap)) out.push({ campo: "c-cap", grave: "rosso",
        dice: "Il CAP ha 5 cifre: qui ce ne sono " + cifre(hCap).length + "." });
      if (hProv && !/^[A-Za-z]{2}$/.test(hProv)) out.push({ campo: "c-prov", grave: "arancio",
        dice: "La provincia si scrive con 2 lettere (es. RI, RM)." });
    }

    /* --- l'indirizzo: alla fattura elettronica serve sempre --- */
    if (opz.perSdi) {
      if (!L.get("c-ind")) out.push({ campo: "c-ind", grave: "rosso",
        dice: "Manca la via: sulla fattura elettronica l'indirizzo del cliente è obbligatorio, senza lo SDI la scarta." });
      if (!L.get("c-cap") || !L.get("c-citta")) out.push({ campo: "c-cap", grave: "rosso",
        dice: "Mancano CAP e città: sulla fattura elettronica servono tutti e due." });
    }

    /* --- come lo si chiama --- */
    var hTel = L.get("c-tel"), hMail = L.get("c-email"), hPec2 = L.get("c-pec");
    if (!hTel && !hMail) out.push({ campo: "c-tel", grave: "arancio",
      dice: "Nessun telefono e nessuna email: questo cliente non lo puoi richiamare." });
    if (hTel && cifre(hTel).length < 6) out.push({ campo: "c-tel", grave: "arancio",
      dice: "Questo telefono non sembra un numero: «" + hTel + "». Così il pulsante «Chiama» non funziona." });
    if (hMail && !EMAIL.test(hMail)) out.push({ campo: "c-email", grave: "rosso",
      dice: "Questa email non è scritta bene: «" + hMail + "». Le manca la chiocciola o il punto finale, e così non le arriva niente." });
    if (hPec2 && !EMAIL.test(hPec2)) out.push({ campo: "c-pec", grave: "rosso",
      dice: "Questa PEC non è scritta bene: «" + hPec2 + "». La fattura elettronica non arriverebbe." });
    return out;
  }

  /* ===============================================================
     I DATI AZIENDA — finiscono su OGNI preventivo e OGNI fattura: un
     errore qui si ripete su tutti i documenti. Solo controlli di forma.
     opz.studio = e' uno studio tecnico (cambia una parola)
     opz.polizza = il modulo ha le caselle della polizza (solo lo studio)
     =============================================================== */
  function azienda(L, opz) {
    opz = opz || {};
    var out = [];
    var oggiS = opz.oggi || oggi(), fd = opz.fdate || dIt;
    if (!L.get("a-nome")) out.push({ campo: "a-nome", grave: "rosso",
      dice: (opz.studio ? "Manca il nome dello studio" : "Manca il nome dell'azienda") + ": sui preventivi e sulle fatture uscirebbe vuoto." });
    var n = cifre(L.get("a-piva"));
    if (!n) out.push({ campo: "a-piva", grave: "arancio",
      dice: "Manca la partita IVA: senza, le fatture elettroniche non si possono fare." });
    else if (n.length !== 11) out.push({ campo: "a-piva", grave: "rosso",
      dice: "La partita IVA ha 11 cifre, questa ne ha " + n.length + "." });
    else if (!pivaOk(n)) out.push({ campo: "a-piva", grave: "rosso",
      dice: "Questa partita IVA ha 11 cifre ma una è sbagliata: l'ultima non torna con le altre." });
    var cf = L.get("a-cf");
    if (cf && cf.length !== 16 && cf.length !== 11) out.push({ campo: "a-cf", grave: "rosso",
      dice: "Il codice fiscale ha 16 caratteri (11 per una società): questo ne ha " + cf.length + "." });
    else if (cf && cf.length === 16 && !cfOk(cf)) out.push({ campo: "a-cf", grave: "rosso",
      dice: "Questo codice fiscale ha 16 caratteri ma uno è sbagliato: l'ultima lettera non torna con le altre." });
    else if (cf && cf.length === 11 && (!/^\d{11}$/.test(cf) || !pivaOk(cf))) out.push({ campo: "a-cf", grave: "rosso",
      dice: "Questo codice fiscale di 11 cifre non torna: l'ultima cifra non va con le altre." });
    var iban = L.get("a-iban");
    if (iban && !ibanOk(iban)) out.push({ campo: "a-iban", grave: "rosso",
      dice: "Questo IBAN non torna: c'è una cifra sbagliata o ne manca una (in Italia sono 27 caratteri, IT + 25). Il cliente pagherebbe sul conto sbagliato." });
    var cap = L.get("a-cap");
    if (cap && !/^\d{5}$/.test(cap)) out.push({ campo: "a-cap", grave: "rosso",
      dice: "Il CAP ha 5 cifre: qui ce ne sono " + cifre(cap).length + "." });
    var pr = L.get("a-prov");
    if (pr && !/^[A-Za-z]{2}$/.test(pr)) out.push({ campo: "a-prov", grave: "arancio",
      dice: "La provincia si scrive con 2 lettere (es. RI, RM)." });
    var em = L.get("a-email"), pec = L.get("a-pec");
    if (em && !EMAIL.test(em)) out.push({ campo: "a-email", grave: "rosso",
      dice: "Questa email non è scritta bene: «" + em + "». Le manca la chiocciola o il punto finale." });
    if (pec && !EMAIL.test(pec)) out.push({ campo: "a-pec", grave: "rosso",
      dice: "Questa PEC non è scritta bene: «" + pec + "»." });
    var sdi = L.get("a-sdi");
    if (sdi && sdi.length !== 7) out.push({ campo: "a-sdi", grave: "arancio",
      dice: "Il codice SDI è di 7 caratteri, questo ne ha " + sdi.length + "." });
    /* la polizza dello studio: scaduta, la lettera d'incarico non si scarica */
    if (opz.polizza) {
      var ps = L.get("a-pol-scad");
      if (ps && ps < oggiS) out.push({ campo: "a-pol-scad", grave: "rosso",
        dice: "La polizza è scaduta il " + fd(ps) + ": finché non scrivi quella nuova, la lettera d'incarico non si scarica." });
      else if (ps) {
        var g = Math.round((new Date(ps) - new Date(oggiS)) / 864e5);
        if (g <= 30) out.push({ campo: "a-pol-scad", grave: "arancio",
          dice: "La polizza scade fra " + g + (g === 1 ? " giorno" : " giorni") + ": ricordati di rinnovarla e di scrivere la scadenza nuova." });
      }
      var POL = ["a-pol-comp", "a-pol-num", "a-pol-mass", "a-pol-scad"];
      var fatti = POL.filter(function (k) { return L.get(k); }).length;
      if (fatti > 0 && fatti < 4) out.push({ campo: POL.filter(function (k) { return !L.get(k); })[0], grave: "arancio",
        dice: "Della polizza manca ancora qualcosa: servono tutti e quattro (compagnia, numero, massimale, scadenza), se no la lettera d'incarico non si scarica." });
    }
    return out;
  }

  /* ===============================================================
     L'INCASSO DA FATTURARE (fattura a mano del sito: cosa, quanto, quando)
     Caselle: desc, euro, data (il giorno del pagamento).
     opz.chiA (2 dic 2026): «a Lucia» nel sito (se manca), «al
               commercialista» nel gestionale delle imprese
     =============================================================== */
  var DESC_VAGHE = /^(servizi?|vari[ae]?|lavori|pubblicit[aà]|prestazione|consulenza|fattura|pagamento|x|test|prova)\.?$/i;
  function incasso(L, opz) {
    opz = opz || {};
    var out = [], chiA = opz.chiA || "a Lucia";
    var desc = L.get("desc");
    if (!desc) out.push({ campo: "desc", grave: "rosso", dice: "Scrivi cosa fatturi: sulla fattura la riga resterebbe vuota." });
    else if (DESC_VAGHE.test(desc) || desc.length < 12) out.push({ campo: "desc", grave: "arancio",
      dice: "«" + desc + "» dice poco: chi la legge non capisce cosa ha pagato. Scrivi cosa e per quando, es. «Spazio pubblicitario a Roma, dicembre 2026»." });
    var e = numIt(L.get("euro"));
    if (e === null) out.push({ campo: "euro", grave: "rosso", dice: "Manca quanto ha pagato il cliente." });
    else if (isNaN(e)) out.push({ campo: "euro", grave: "rosso", dice: "Questo importo non si legge: scrivilo così, 150,00 (o 1.500,00)." });
    else if (e <= 0) out.push({ campo: "euro", grave: "rosso", dice: "L'importo deve essere più di zero." });
    else if (e >= 5000) out.push({ campo: "euro", grave: "arancio", dice: "Sono " + euroIt(e) + ": controlla le cifre, è molto più del solito." });
    var d = L.get("data"), g = giorniDa(d);
    if (!d) out.push({ campo: "data", grave: "rosso", dice: "Manca il giorno in cui ha pagato." });
    else if (g != null && g > 0) out.push({ campo: "data", grave: "rosso", dice: "Questo giorno è nel futuro: si fattura quello che è già stato pagato." });
    else if (g != null && g < -12) out.push({ campo: "data", grave: "arancio",
      dice: "Ha pagato " + (-g) + " giorni fa: la fattura andava fatta entro 12 giorni dal pagamento. Falla lo stesso, e dillo " + chiA + "." });
    return out;
  }

  /* ===============================================================
     LA SPESA (acquisti e abbonamenti)
     Caselle: chi, euro, data, prov (scelta), abb ("1"/"0"), file.
     opz.haRicevuta  = la spesa ha gia' una ricevuta caricata
     opz.doppione(chi, euro, data) → {data, euro} di una spesa uguale, o null
     opz.meseMandato(data) → true se quel mese e' gia' andato a Lucia
     opz.chi / opz.chiA (2 dic 2026): «Lucia» / «a Lucia» nel sito (se
               mancano), «il commercialista» / «al commercialista» nel
               gestionale delle imprese
     opz.daPagare = e' la fattura di un fornitore ancora da pagare
               (gestionale delle imprese): cambiano due parole
     opz.euroAlto = sopra questa cifra «controlla le cifre» (3000 se manca)
     ⛔ Le caselle che un modulo non ha (prov, abb, file) le toglie chi
        chiama: vedi ctrRegoleFattFornitore in js/gest-ai-moduli.js.
     =============================================================== */
  function spesa(L, opz) {
    opz = opz || {};
    var out = [], chi1 = opz.chi || "Lucia", chiA = opz.chiA || "a Lucia", alto = opz.euroAlto || 3000;
    var chi = L.get("chi");
    if (!chi) out.push({ campo: "chi", grave: "rosso", dice: "Manca il fornitore: senza, la spesa non sa sotto chi andare." });
    var e = numIt(L.get("euro"));
    if (e === null) out.push({ campo: "euro", grave: "rosso", dice: opz.daPagare ? "Manca l'importo: questa fattura nel conto delle spese vale zero." : "Manca quanto hai pagato." });
    else if (isNaN(e)) out.push({ campo: "euro", grave: "rosso", dice: "Questo importo non si legge: scrivilo così, 19,00 (o 1.500,00)." });
    else if (e <= 0) out.push({ campo: "euro", grave: "rosso", dice: "L'importo deve essere più di zero." });
    else if (e >= alto) out.push({ campo: "euro", grave: "arancio", dice: "Sono " + euroIt(e) + ": controlla le cifre, è molto più del solito." });
    var d = L.get("data"), g = giorniDa(d);
    if (!d) out.push({ campo: "data", grave: "rosso", dice: opz.daPagare ? "Manca la data della fattura." : "Manca il giorno della spesa." });
    else if (g != null && g > 0) out.push({ campo: "data", grave: "arancio", dice: opz.daPagare
      ? "Questo giorno è nel futuro: qui va la data scritta sulla fattura, non quella in cui la paghi."
      : "Questo giorno è nel futuro: una spesa si segna quando è pagata." });
    else if (g != null && g < -366) out.push({ campo: "data", grave: "arancio", dice: "È di più di un anno fa: controlla l'anno." });
    else if (opz.meseMandato && opz.meseMandato(d)) out.push({ campo: "data", grave: "arancio",
      dice: "Il mese di " + meseIt(d) + " l'hai già mandato " + chiA + ": questa spesa non c'era. Mandagliela a parte, se no non la vede." });
    if (!L.get("prov")) out.push({ campo: "prov", grave: "rosso", dice: "Scegli da dove viene il fornitore (guarda l'indirizzo sulla ricevuta): " + chiA + " serve per l'IVA." });
    if (chi && eAbbonamento(chi) && L.get("abb") === "0") out.push({ campo: "abb", grave: "arancio",
      dice: chi + " di solito è un abbonamento: segnata «una volta» non entra in «Quanto costa il sito al mese»." });
    if (!L.get("file") && !opz.haRicevuta) out.push({ campo: "file", grave: "arancio",
      dice: "Manca la ricevuta: senza, " + chi1 + " non può scaricare la spesa. Caricala adesso o inoltra l'email a contabilita@." });
    if (chi && e > 0 && d && opz.doppione) {
      var dp = opz.doppione(chi, e, d);
      if (dp) out.push({ campo: "euro", grave: "arancio",
        dice: "C'è già " + (opz.daPagare ? "una fattura" : "una spesa") + " di " + chi + " da " + euroIt(dp.euro) + " il " + dIt(dp.data) + ": non è la stessa?" });
    }
    return out;
  }

  /* ===============================================================
     IL DOCUMENTO — caselle: nome, cat, scad, file.
     opz.nuovo = documento nuovo (il file serve per forza)
     =============================================================== */
  var NOMI_VUOTI = /^(documento|doc|file|scan(sione)?|senza ?nome|img[_ -]?\d*|image\d*|foto|whatsapp.*|\d+)$/i;
  function documento(L, opz) {
    opz = opz || {};
    var out = [];
    var nome = L.get("nome");
    if (!nome) out.push({ campo: "nome", grave: "rosso", dice: "Scrivi il nome del documento: nell'elenco resterebbe una riga senza nome." });
    else if (NOMI_VUOTI.test(nome)) out.push({ campo: "nome", grave: "arancio", dice: "«" + nome + "» non dice cos'è: fra sei mesi non lo ritrovi. Es. «Polizza RC 2027»." });
    var cat = L.get("cat");
    if (!cat) out.push({ campo: "cat", grave: "rosso", dice: "Scegli la categoria." });
    if (opz.nuovo && !L.get("file")) out.push({ campo: "file", grave: "rosso", dice: "Scegli il file (foto o PDF): un documento senza file non serve." });
    var s = L.get("scad"), g = giorniDa(s);
    if (g != null && g < 0) out.push({ campo: "scad", grave: "arancio", dice: "È già scaduto il " + dIt(s) + ": se hai quello nuovo, caricalo con la data nuova." });
    else if (g != null && g <= 30) out.push({ campo: "scad", grave: "arancio", dice: "Scade fra " + g + (g === 1 ? " giorno" : " giorni") + ": muoviti adesso per rinnovarlo." });
    else if (!s && /assicuraz|durc|polizza|contratt/i.test(cat + " " + nome)) out.push({ campo: "scad", grave: "arancio",
      dice: "Questo documento scade: scrivi la data e ti avviso in tempo." });
    return out;
  }

  /* ===============================================================
     LA NOTA — caselle: tit, data. opz.dataPrima = la data che aveva.
     =============================================================== */
  function nota(L, opz) {
    opz = opz || {};
    var out = [];
    if (!L.get("tit")) out.push({ campo: "tit", grave: "rosso", dice: "Scrivi un titolo: nell'elenco si legge quello." });
    var d = L.get("data"), g = giorniDa(d);
    if (g != null && g < 0 && d !== opz.dataPrima) out.push({ campo: "data", grave: "arancio",
      dice: "Questo giorno è già passato: la nota diventa subito rossa in «Da fare oggi». Se va bene così, salva." });
    return out;
  }

  /* ===============================================================
     IL PROFILO FISCALE — caselle: anno, regime, a5 ("5"/"15"),
     coeff (o "altro" con coeffAltro), spese, perc.
     opz.annoOra = l'anno di adesso
     opz.chiA / opz.chiCon (2 dic 2026): «a Lucia» / «con Lucia» nel sito
               (se mancano), «al commercialista» / «col commercialista»
               nel gestionale delle imprese
     =============================================================== */
  function profilo(L, opz) {
    opz = opz || {};
    var out = [], chiA = opz.chiA || "a Lucia", chiCon = opz.chiCon || "con Lucia";
    var adesso = opz.annoOra || new Date().getFullYear();
    var aT = L.get("anno"), a = aT ? +aT : null, reg = L.get("regime");
    if (aT && !(/^\d{4}$/.test(aT) && a >= 1950 && a <= adesso)) out.push({ campo: "anno", grave: "rosso", dice: "Scrivi l'anno con 4 cifre, es. 2026 (non nel futuro)." });
    else if (reg === "forfettario" && L.get("a5") === "5") {
      if (!aT) out.push({ campo: "anno", grave: "arancio", dice: "Hai scelto il 5%: scrivi l'anno di apertura, il 5% vale solo per i primi 5 anni." });
      else if (a + 4 < adesso) out.push({ campo: "a5", grave: "rosso",
        dice: "Il 5% vale per i primi 5 anni: hai aperto nel " + a + ", dal " + (a + 5) + " si paga il 15%. Chiedi " + chiA + "." });
    }
    if (reg === "forfettario" && L.get("coeff") === "altro") {
      var c = numIt(L.get("coeffAltro"));
      if (c === null || isNaN(c) || !(c > 0 && c <= 100)) out.push({ campo: "coeffAltro", grave: "rosso", dice: "Scrivi il coefficiente: un numero da 1 a 100 (es. 78)." });
    }
    var sp = L.get("spese");
    if (sp && isNaN(numIt(sp))) out.push({ campo: "spese", grave: "rosso", dice: "Scrivi un numero, es. 12.000" });
    var pT = L.get("perc");
    if (pT) {
      var p = numIt(pT);
      if (p === null || isNaN(p) || p < 0 || p > 100) out.push({ campo: "perc", grave: "rosso", dice: "Scrivi un numero da 0 a 100." });
      else if (p > 50) out.push({ campo: "perc", grave: "arancio", dice: "Più della metà di quello che incassi? Controlla " + chiCon + ", sembra troppo." });
    }
    return out;
  }

  return {
    EMAIL: EMAIL, cifre: cifre, pivaOk: pivaOk, cfOk: cfOk, ibanOk: ibanOk, numIt: numIt,
    ABBONAMENTI: ABBONAMENTI.map(function (x) { return x[0]; }), eAbbonamento: eAbbonamento,
    cliente: cliente, azienda: azienda, incasso: incasso, spesa: spesa, documento: documento, nota: nota, profilo: profilo
  };
});
