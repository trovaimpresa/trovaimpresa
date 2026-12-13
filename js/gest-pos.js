/* 13 dic 2026 — POS GUIDATO (servizio gratis n. 3)
   Aiuto a compilare il Piano Operativo di Sicurezza di un cantiere, sul
   modello semplificato dell'Allegato I del Decreto Interministeriale
   9 settembre 2014. Si apre dal Lavoro («Fai il POS»), sei passi con domande
   semplici, alla fine si scarica il PDF.
   - I dati che il gestionale sa gia' (Dati azienda, il Lavoro, il cliente,
     la Squadra, i Mezzi) entrano da soli.
   - Le risposte restano su QUESTO dispositivo (localStorage, una bozza per
     lavoro): niente tabelle nuove nel database.
   - Il POS e' un AIUTO: lo controlla, lo firma e ne risponde l'impresa.
     La frase sta sullo schermo (passo 1) e nel PDF (in alto e in ogni pagina).
   - Solo imprese e artigiani: allo studio tecnico il POS non tocca (lo fa
     l'impresa esecutrice; lo studio fa il PSC).                              */
(function () {
  "use strict";

  const PASSI = ["La tua impresa", "Il cantiere", "Le persone", "Lavorazioni", "Mezzi e opere", "Protezioni"];

  /* lavorazioni: [chiave, nome, rischi, misure] */
  const LAVORAZIONI = [
    ["demolizioni", "Demolizioni e rimozioni", "Polvere, rumore, vibrazioni, caduta di materiale, crollo di parti non previste", "Verifica delle strutture prima di demolire, bagnatura per abbattere la polvere, area sotto delimitata, casco, mascherina FFP2/FFP3, otoprotettori, guanti"],
    ["murature", "Murature e tramezzi", "Movimentazione manuale dei carichi, caduta dall'alto dalle opere provvisionali, tagli e abrasioni", "Carichi in due o con ausili oltre i 25 kg, trabattelli con parapetti, guanti, scarpe antinfortunistiche"],
    ["intonaci", "Intonaci e rasature", "Schizzi negli occhi, contatto con malte (dermatiti), posture scomode", "Occhiali, guanti, trabattelli a norma, pause e alternanza dei compiti"],
    ["massetti", "Massetti e sottofondi", "Polvere di cemento, posture inginocchiate, rumore della macchina", "Mascherina, ginocchiere, guanti, otoprotettori"],
    ["pavimenti", "Pavimenti e rivestimenti", "Tagli, polvere da taglio, rumore, posture inginocchiate", "Taglio ad acqua o con aspirazione, occhiali, guanti, ginocchiere, otoprotettori"],
    ["elettrico", "Impianto elettrico", "Elettrocuzione, tagli, polvere dalle tracce", "Lavori fuori tensione con sezionamento e cartello, attrezzi isolati, personale formato (PES/PAV dove serve), mascherina per le tracce"],
    ["idraulico", "Impianto idraulico e termico", "Tagli, ustioni da saldatura, incendio", "Guanti, estintore vicino alle lavorazioni a caldo, materiali infiammabili allontanati"],
    ["cartongesso", "Cartongesso e controsoffitti", "Tagli, polvere, caduta da scale e trabattelli", "Guanti, mascherina, trabattelli con parapetti, scale a norma"],
    ["tinteggiatura", "Tinteggiatura e verniciatura", "Inalazione di vapori, contatto con prodotti chimici, caduta dall'alto", "Locali aerati, mascherina con filtri adatti, guanti, schede di sicurezza dei prodotti in cantiere, trabattelli"],
    ["cappotto", "Cappotto e isolamenti", "Caduta dall'alto, polveri, tagli", "Ponteggio con parapetti, mascherina, guanti, occhiali"],
    ["serramenti", "Posa di serramenti", "Movimentazione dei carichi, tagli, caduta dall'alto dalle aperture", "Carichi in due o con ausili, guanti, parapetti provvisori sulle aperture"],
    ["copertura", "Lavori sul tetto", "Caduta dall'alto, caduta di materiale, scivolamento", "Parapetti o reti, linea vita e imbracatura, area a terra delimitata, casco, scarpe antiscivolo"],
    ["impermeabilizzazioni", "Impermeabilizzazioni", "Ustioni (guaina a fiamma), incendio, caduta dall'alto", "Estintore a portata di mano, guanti e indumenti adatti, protezioni contro la caduta"],
    ["scavi", "Scavi e movimento terra", "Seppellimento, investimento da mezzi, caduta nello scavo, tubi e cavi sotto terra", "Pareti armate o a scarpata, parapetti sul bordo, distanza dai mezzi in movimento, verifica dei sottoservizi, gilet alta visibilita'"],
    ["getti", "Casseri, ferri e getti di calcestruzzo", "Ferite dai ferri di ripresa, contatto con il calcestruzzo, caduta dall'alto", "Funghetti di protezione sui ferri, guanti, stivali, parapetti"],
    ["ponteggio", "Montaggio e smontaggio del ponteggio", "Caduta dall'alto, caduta di materiale", "Personale formato, PiMUS, imbracatura, area sotto delimitata"]
  ];
  const OPERE = [["ponteggio", "Ponteggio metallico fisso"], ["trabattello", "Trabattello (ponte su ruote)"], ["cavalletti", "Ponte su cavalletti"], ["scale", "Scale portatili"], ["parapetti", "Parapetti provvisori"], ["puntelli", "Puntelli e sbadacchi"]];
  const ATTREZZI = [["betoniera", "Betoniera"], ["flessibile", "Smerigliatrice (flessibile)"], ["demolitore", "Martello demolitore"], ["tagliapiastrelle", "Tagliapiastrelle / sega da banco"], ["trapano", "Trapano e avvitatore"], ["intonacatrice", "Intonacatrice / macchina per massetti"], ["elevatore", "Elevatore / montacarichi"], ["saldatrice", "Saldatrice o cannello"]];
  const SOSTANZE = [["cemento", "Cemento e malte"], ["colle", "Colle per piastrelle"], ["vernici", "Vernici e pitture"], ["solventi", "Solventi e diluenti"], ["silicone", "Siliconi e schiume"], ["disarmanti", "Disarmanti"], ["gas", "Gas per saldatura"], ["carburanti", "Carburanti"]];
  const RUMORE = ["Non ancora valutato", "Sotto 80 dB(A)", "Tra 80 e 85 dB(A)", "Tra 85 e 87 dB(A)", "Oltre 87 dB(A)"];
  const DPI = [["casco", "Casco"], ["scarpe", "Scarpe antinfortunistiche"], ["guanti", "Guanti"], ["occhiali", "Occhiali o visiera"], ["cuffie", "Cuffie o tappi per le orecchie"], ["ffp2", "Mascherina FFP2"], ["ffp3", "Mascherina FFP3"], ["imbracatura", "Imbracatura anticaduta"], ["altavis", "Indumenti ad alta visibilita'"], ["ginocchiere", "Ginocchiere"]];
  const FORMAZIONE = [["generale", "Formazione generale e specifica dei lavoratori"], ["preposto", "Formazione del preposto"], ["soccorso", "Addetti al primo soccorso"], ["antincendio", "Addetti antincendio ed emergenze"], ["ponteggi", "Montaggio e uso dei ponteggi"], ["macchine", "Uso di macchine (escavatore, piattaforme, gru)"], ["elettrici", "Lavori elettrici (PES / PAV)"]];

  let S = null, LAV = null, OPS = [], MEZZI = [];

  const _e = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const _chiave = id => "ti_pos_" + String(sbUid || "") + "_" + String(id);
  const _oggi = () => new Date().toISOString().slice(0, 10);
  const _dataIt = d => { if (!d) return ""; const p = String(d).slice(0, 10).split("-"); return p.length === 3 ? p[2] + "/" + p[1] + "/" + p[0] : String(d); };
  function _salva() { try { localStorage.setItem(_chiave(S.lavoroId), JSON.stringify(S)); } catch (_) { } }

  async function posApri(lavoroId) {
    if (!lavoroId) return;
    if (typeof ruoloUtente !== "undefined" && ruoloUtente === "professionista") { toast("Il POS lo fa l'impresa esecutrice"); return; }
    const [rl, ra, ro, rm] = await Promise.all([
      sb.from("gest_lavori").select("*").eq("id", lavoroId).eq("user_id", sbUid).maybeSingle(),
      sb.from("gest_azienda").select("*").eq("user_id", sbUid).maybeSingle(),
      sb.from("gest_operatori").select("*").eq("user_id", sbUid).order("created_at", { ascending: false }),
      sb.from("gest_mezzi").select("id,nome,targa").eq("user_id", sbUid).order("created_at", { ascending: false })
    ]);
    LAV = rl && rl.data;
    if (!LAV) { toast("Questo lavoro non c'è più: forse è nel Cestino"); return; }
    const az = (ra && ra.data) || {};
    OPS = ((ro && ro.data) || []).filter(o => !o.eliminato_il && !o.deleted_at);
    MEZZI = ((rm && rm.data) || []);
    let cli = {};
    if (LAV.cliente_id) { const rc = await sb.from("gest_clienti").select("*").eq("id", LAV.cliente_id).eq("user_id", sbUid).maybeSingle(); cli = (rc && rc.data) || {}; }

    let vecchio = null;
    try { vecchio = JSON.parse(localStorage.getItem(_chiave(lavoroId)) || "null"); } catch (_) { }
    const sede = [az.indirizzo, [az.cap, az.citta, az.prov ? "(" + az.prov + ")" : ""].filter(Boolean).join(" ")].filter(Boolean).join(", ");
    const dove = LAV.dove || [cli.indirizzo, cli.citta].filter(Boolean).join(", ");
    S = vecchio || {
      lavoroId: String(lavoroId), passo: 1,
      imp: { nome: az.nome || "", piva: az.piva || "", cf: az.cod_fiscale || "", sede: sede, tel: az.tel || "", email: az.email || "", patente: az.pat_numero || "", datore: "", rspp: "Il datore di lavoro", rsppNome: "", medico: "", rls: "Rappresentante territoriale (RLST)", rlsNome: "", soccorso: "", antincendio: "" },
      cant: { dove: dove, committente: cli.nome || "", lavori: LAV.descrizione || "", inizio: LAV.data_prevista || "", durata: "", cse: "", orario: "8:00 - 12:00 / 13:00 - 17:00", servizi: "Servizi del committente messi a disposizione" },
      pers: { op: {}, mansioni: {}, direttore: "", capo: "", altre: "" },
      lav: { sel: {}, note: "" },
      mez: { opere: {}, attrezzi: {}, mezzi: {}, sost: {}, rumore: RUMORE[0] },
      prot: { dpi: { casco: true, scarpe: true, guanti: true }, form: { generale: true }, ospedale: "", note: "" }
    };
    /* i dati di Dati azienda che sono arrivati DOPO la bozza riempiono le caselle vuote */
    if (vecchio) { ["nome", "piva", "cf", "tel", "email", "patente"].forEach(k => { const m = { nome: az.nome, piva: az.piva, cf: az.cod_fiscale, tel: az.tel, email: az.email, patente: az.pat_numero }[k]; if (!S.imp[k] && m) S.imp[k] = m; }); if (!S.imp.sede && sede) S.imp.sede = sede; }
    if (!vecchio && OPS.length === 1) S.pers.op[String(OPS[0].id)] = true;
    _disegna();
  }

  /* ---------- pezzi dello schermo ---------- */
  const _campo = (lab, path, val, ph) => `<div class="field"><label>${lab}</label><input data-pos="${path}" value="${_e(val)}" placeholder="${_e(ph || "")}"${val ? ' class="pos-pieno"' : ""}></div>`;
  const _area = (lab, path, val, ph) => `<div class="field"><label>${lab}</label><textarea data-pos="${path}" rows="3" placeholder="${_e(ph || "")}">${_e(val)}</textarea></div>`;
  const _sel = (lab, path, val, opz) => `<div class="field"><label>${lab}</label><select data-pos="${path}">${opz.map(o => `<option${o === val ? " selected" : ""}>${_e(o)}</option>`).join("")}</select></div>`;
  const _spunta = (path, testo, on, sotto) => `<label class="chk-riga pos-chk"><input type="checkbox" data-posk="${path}"${on ? " checked" : ""}><span>${_e(testo)}${sotto ? `<small class="pos-sotto">${sotto}</small>` : ""}</span></label>`;
  const _box = (tit, h) => `<div class="sh-b"><div class="sh-tit">${tit}</div>${h}</div>`;
  const _due = (a, b) => `<div class="sh-cols"><div class="sh-col">${a}</div><div class="sh-col">${b}</div></div>`;

  function _barra() {
    return '<div class="pos-passi">' + PASSI.map((t, i) => {
      const n = i + 1, cl = n === S.passo ? " on" : n < S.passo ? " fatto" : "";
      return `<button type="button" class="pos-passo${cl}" data-posvai="${n}"><span class="pos-n">${n < S.passo ? "✓" : n}</span><span class="pos-t">${t}</span></button>`;
    }).join("") + "</div>";
  }

  function _scadenza(d) {
    if (!d) return '<span class="pos-grigio">non segnata</span>';
    const scad = String(d).slice(0, 10) < _oggi();
    return scad ? `<b class="pos-rosso">scaduta il ${_dataIt(d)}</b>` : `valida fino al ${_dataIt(d)}`;
  }

  function _corpo() {
    const i = S.imp, c = S.cant, p = S.pers, l = S.lav, m = S.mez, r = S.prot;
    const nomiSquadra = OPS.map(o => o.nome).filter(Boolean);
    const conSquadra = arr => arr.concat(nomiSquadra.filter(n => arr.indexOf(n) < 0));
    if (S.passo === 1) {
      return '<div class="pos-aiuto"><b>È un aiuto alla compilazione.</b> Il POS lo controlla, lo firma e ne risponde l\'impresa.</div>'
        + _due(
          _box("La tua impresa", _campo("Ragione sociale", "imp.nome", i.nome) + _campo("Partita IVA", "imp.piva", i.piva) + _campo("Codice fiscale", "imp.cf", i.cf) + _campo("Sede", "imp.sede", i.sede, "Via, CAP, città") + _campo("Telefono", "imp.tel", i.tel) + _campo("Email", "imp.email", i.email) + _campo("Patente a crediti (numero)", "imp.patente", i.patente) + _campo("Datore di lavoro", "imp.datore", i.datore, "Nome e cognome")),
          _box("Chi si occupa della sicurezza",
            _sel("Responsabile sicurezza (RSPP)", "imp.rspp", i.rspp, ["Il datore di lavoro", "Un consulente esterno", "Un dipendente nominato"])
            + (i.rspp !== "Il datore di lavoro" ? _campo("Nome dell'RSPP", "imp.rsppNome", i.rsppNome) : "")
            + _campo("Medico competente", "imp.medico", i.medico, "Nome e cognome (se serve)")
            + _sel("Rappresentante dei lavoratori (RLS)", "imp.rls", i.rls, ["Rappresentante territoriale (RLST)", "Eletto in azienda"])
            + (i.rls === "Eletto in azienda" ? _campo("Nome dell'RLS", "imp.rlsNome", i.rlsNome) : "")
            + _sel("Addetto al primo soccorso", "imp.soccorso", i.soccorso, conSquadra(["", "Il datore di lavoro"]))
            + _sel("Addetto antincendio ed emergenze", "imp.antincendio", i.antincendio, conSquadra(["", "Il datore di lavoro"]))));
    }
    if (S.passo === 2) {
      return _due(
        _box("Il cantiere", _campo("Indirizzo del cantiere", "cant.dove", c.dove) + _campo("Committente", "cant.committente", c.committente) + _area("Lavori da fare", "cant.lavori", c.lavori)),
        _box("Tempi e organizzazione", `<div class="field"><label>Inizio dei lavori</label><input type="date" data-pos="cant.inizio" value="${_e(String(c.inizio || "").slice(0, 10))}"></div>`
          + _campo("Durata prevista", "cant.durata", c.durata, "Es. 30 giorni lavorativi")
          + _campo("Coordinatore per l'esecuzione (CSE)", "cant.cse", c.cse, "Nome, se c'è")
          + _campo("Orario di lavoro", "cant.orario", c.orario)
          + _sel("Bagni e spogliatoi", "cant.servizi", c.servizi, ["Servizi del committente messi a disposizione", "Bagno chimico in cantiere", "Baracca di cantiere con servizi"])));
    }
    if (S.passo === 3) {
      const lista = OPS.length
        ? OPS.map(o => _spunta("pers.op." + o.id, o.nome || "Senza nome", !!p.op[String(o.id)], `${_e(o.mansione || "mansione non segnata")} · formazione ${_scadenza(o.formazione_scadenza)} · visita medica ${_scadenza(o.visita_medica_scadenza)}`)).join("")
        : '<p class="pos-grigio">Nella Squadra non c\'è ancora nessuno. Scrivi qui sotto chi lavora in cantiere.</p>';
      return _due(
        _box("Chi lavora in questo cantiere", lista + _area("Altri lavoratori (non nella Squadra)", "pers.altre", p.altre, "Nome, mansione — uno per riga")),
        _box("Chi guida il cantiere", _sel("Direttore tecnico di cantiere", "pers.direttore", p.direttore, conSquadra(["", "Il datore di lavoro"])) + _sel("Capocantiere / preposto", "pers.capo", p.capo, conSquadra(["", "Il datore di lavoro"]))
          + _area("Altre imprese o lavoratori autonomi in cantiere", "pers.imprese", p.imprese || "", "Nome e cosa fanno — uno per riga")));
    }
    if (S.passo === 4) {
      const scelte = LAVORAZIONI.filter(x => l.sel[x[0]]);
      const destra = scelte.length
        ? scelte.map(x => `<div class="pos-rischio"><div class="pos-r-tit">${_e(x[1])}</div><div><b class="pos-rosso">Rischi:</b> ${_e(x[2])}</div><div><b class="pos-verde">Misure:</b> ${_e(x[3])}</div></div>`).join("")
        : '<p class="pos-grigio">Spunta a sinistra cosa fate: qui escono rischi e misure.</p>';
      return _due(
        _box("Cosa fate in questo cantiere", LAVORAZIONI.map(x => _spunta("lav.sel." + x[0], x[1], !!l.sel[x[0]])).join("")),
        _box("Rischi e misure nel POS", destra + _area("Altro da aggiungere", "lav.note", l.note, "Lavorazioni o misure in più")));
    }
    if (S.passo === 5) {
      return _due(
        _box("Opere provvisionali", OPERE.map(x => _spunta("mez.opere." + x[0], x[1], !!m.opere[x[0]])).join(""))
        + _box("Macchine e attrezzi", ATTREZZI.map(x => _spunta("mez.attrezzi." + x[0], x[1], !!m.attrezzi[x[0]])).join("")
          + (MEZZI.length ? '<div class="pos-sotto-tit">I tuoi mezzi</div>' + MEZZI.map(x => _spunta("mez.mezzi." + x.id, x.nome + (x.targa ? " (" + x.targa + ")" : ""), !!m.mezzi[String(x.id)])).join("") : "")),
        _box("Sostanze usate", SOSTANZE.map(x => _spunta("mez.sost." + x[0], x[1], !!m.sost[x[0]])).join(""))
        + _box("Rumore", _sel("Esposizione dei lavoratori", "mez.rumore", m.rumore, RUMORE)));
    }
    return _due(
      _box("Protezioni date ai lavoratori (DPI)", DPI.map(x => _spunta("prot.dpi." + x[0], x[1], !!r.dpi[x[0]])).join("")),
      _box("Formazione fatta", FORMAZIONE.map(x => _spunta("prot.form." + x[0], x[1], !!r.form[x[0]])).join(""))
      + _box("Emergenze", _campo("Pronto soccorso più vicino", "prot.ospedale", r.ospedale, "Nome e indirizzo") + _area("Note e procedure in più", "prot.note", r.note, "Richieste del coordinatore, procedure particolari")));
  }

  function _disegna() {
    const ultimo = S.passo === PASSI.length;
    const az = `<button class="btn btn-ghost" data-action="pos-indietro">← Indietro</button>`
      + (ultimo ? `<button class="btn btn-primary" data-action="pos-scarica">Scarica il POS</button>`
        : `<button class="btn btn-primary" data-action="pos-avanti">Avanti →</button>`);
    openSheetGrande("POS del cantiere — " + _e(S.cant.dove || LAV.descrizione || "lavoro"), _barra() + _corpo(), az);
    const sh = document.getElementById("sheet");
    if (sh) { const b = sh.querySelector(".sh-body"); if (b) b.scrollTop = 0; }
  }

  function _metti(path, v) {
    const k = path.split("."); let o = S;
    for (let j = 0; j < k.length - 1; j++) { if (o[k[j]] == null || typeof o[k[j]] !== "object") o[k[j]] = {}; o = o[k[j]]; }
    o[k[k.length - 1]] = v;
  }

  /* le caselle scrivono nella bozza mentre si scrive */
  document.addEventListener("input", e => {
    const t = e.target; if (!S || !t || !t.closest || !t.closest("#sheet")) return;
    if (t.dataset && t.dataset.pos) { _metti(t.dataset.pos, t.value); _salva(); }
  });
  document.addEventListener("change", e => {
    const t = e.target; if (!S || !t || !t.closest || !t.closest("#sheet")) return;
    if (t.dataset && t.dataset.posk) {
      _metti(t.dataset.posk, !!t.checked); _salva();
      if (S.passo === 4) _disegnaUguale();
      return;
    }
    if (t.dataset && t.dataset.pos && t.tagName === "SELECT") {
      _metti(t.dataset.pos, t.value); _salva();
      if (S.passo === 1) _disegnaUguale();
    }
  });
  /* ridisegna restando allo stesso punto della pagina */
  function _disegnaUguale() {
    const b = document.querySelector("#sheet .sh-body"), y = b ? b.scrollTop : 0;
    _disegna();
    const b2 = document.querySelector("#sheet .sh-body"); if (b2) b2.scrollTop = y;
  }

  document.addEventListener("click", e => {
    if (!S) return;
    const vai = e.target.closest && e.target.closest("[data-posvai]");
    if (vai) { S.passo = +vai.dataset.posvai; _salva(); _disegna(); return; }
    const t = e.target.closest && e.target.closest("[data-action]"); if (!t) return;
    const a = t.dataset.action;
    if (a === "pos-avanti") { S.passo = Math.min(PASSI.length, S.passo + 1); _salva(); _disegna(); }
    else if (a === "pos-indietro") {
      if (S.passo > 1) { S.passo--; _salva(); _disegna(); }
      else if (typeof lavoroApri === "function") lavoroApri(S.lavoroId);
    }
    else if (a === "pos-scarica") posScarica();
  });

  /* ---------- il PDF ---------- */
  const _pulito = s => String(s == null ? "" : s).replace(/[—–]/g, "-").replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/…/g, "...").replace(/[^\x00-\xFF]/g, "");

  async function posScarica() {
    const manca = [];
    if (!S.imp.nome) manca.push("la ragione sociale (passo 1)");
    if (!S.imp.datore) manca.push("il datore di lavoro (passo 1)");
    if (!S.cant.dove) manca.push("l'indirizzo del cantiere (passo 2)");
    if (!LAVORAZIONI.some(x => S.lav.sel[x[0]])) manca.push("almeno una lavorazione (passo 4)");
    if (manca.length) {
      const ok = await tiChiedi("Mancano: " + manca.join(", ") + ".\n\nScarico lo stesso?", { si: "Scarica lo stesso", no: "Torno a completare" });
      if (!ok) return;
    }
    if (!(await caricaJsPDF()) || !window.jspdf) { toast("Non riesco a preparare il PDF: controlla la connessione"); return; }
    const doc = posPdf(S);
    const nome = "POS-" + _pulito(S.cant.dove || "cantiere").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) + ".pdf";
    doc.save(nome);
    toast("POS scaricato: controllalo e firmalo");
  }

  function posPdf(st) {
    const { jsPDF } = window.jspdf;
    const d = new jsPDF({ unit: "mm", format: "a4" });
    const L = 15, R = 195, BASSO = 280, BLU = [10, 42, 77];
    let y = 0;
    const i = st.imp, c = st.cant, p = st.pers, l = st.lav, m = st.mez, r = st.prot;
    const testo = (t, x, yy, w) => { const righe = d.splitTextToSize(_pulito(t), w); d.text(righe, x, yy); return righe.length; };
    const spazio = h => { if (y + h > BASSO) { d.addPage(); y = 18; } };

    d.setFillColor(...BLU); d.rect(0, 0, 210, 30, "F");
    d.setTextColor(255); d.setFont("helvetica", "bold"); d.setFontSize(18);
    d.text("PIANO OPERATIVO DI SICUREZZA (POS)", L, 14);
    d.setFont("helvetica", "normal"); d.setFontSize(9.5);
    d.text("Modello semplificato - Allegato I, Decreto Interministeriale 9 settembre 2014 - D.Lgs. 81/2008, art. 89 e Allegato XV", L, 22);
    d.setTextColor(0); y = 38;
    d.setFillColor(255, 248, 225); d.setDrawColor(240, 194, 75); d.roundedRect(L, y, R - L, 14, 2, 2, "FD");
    d.setFontSize(9.5);
    testo("Documento preparato con l'aiuto del gestionale TrovaImpresa. Va controllato, completato e firmato dal datore di lavoro dell'impresa esecutrice, che ne resta l'unico responsabile.", L + 3, y + 5.5, R - L - 6);
    y += 22;

    let nSez = 0;
    const sez = t => { spazio(18); nSez++; d.setFillColor(230, 240, 255); d.rect(L, y - 5, R - L, 8, "F"); d.setFont("helvetica", "bold"); d.setFontSize(11.5); d.setTextColor(...BLU); d.text(_pulito(nSez + ". " + t), L + 2, y); d.setTextColor(0); y += 8; };
    const riga = (k, v) => { const vv = v && String(v).trim() ? v : "...................................................."; d.setFontSize(10); const righe = d.splitTextToSize(_pulito(vv), 112); spazio(righe.length * 5 + 1); d.setFont("helvetica", "bold"); d.text(_pulito(k), L + 2, y); d.setFont("helvetica", "normal"); d.text(righe, L + 68, y); y += 5 * righe.length + 1; };
    const elenco = (voci, vuoto) => { d.setFont("helvetica", "normal"); d.setFontSize(10); if (!voci.length) { spazio(6); d.text(_pulito(vuoto), L + 2, y); y += 6; return; } voci.forEach(v => { const righe = d.splitTextToSize(_pulito("- " + v), R - L - 6); spazio(righe.length * 5); d.text(righe, L + 4, y); y += 5 * righe.length; }); y += 1; };
    const scelti = (lista, mappa) => lista.filter(x => mappa && mappa[x[0]]).map(x => x[1]);

    sez("Dati identificativi dell'impresa esecutrice");
    riga("Ragione sociale", i.nome); riga("Sede", i.sede); riga("Partita IVA", i.piva); riga("Codice fiscale", i.cf); riga("Telefono", i.tel); riga("Email", i.email); riga("Patente a crediti", i.patente); riga("Datore di lavoro", i.datore);
    y += 2; sez("Figure della sicurezza");
    riga("RSPP", i.rspp === "Il datore di lavoro" ? (i.datore ? i.datore + " (datore di lavoro)" : "Il datore di lavoro") : (i.rsppNome || "") + " (" + i.rspp.toLowerCase() + ")");
    riga("Medico competente", i.medico);
    riga("RLS", i.rls === "Eletto in azienda" ? i.rlsNome : i.rls);
    riga("Primo soccorso", i.soccorso); riga("Antincendio ed emergenze", i.antincendio);
    riga("Direttore tecnico di cantiere", p.direttore); riga("Capocantiere / preposto", p.capo);
    y += 2; sez("Dati del cantiere");
    riga("Indirizzo", c.dove); riga("Committente", c.committente); riga("Lavori", c.lavori);
    riga("Inizio lavori", _dataIt(c.inizio)); riga("Durata prevista", c.durata); riga("Coordinatore esecuzione (CSE)", c.cse || "Non nominato / non previsto");
    riga("Orario di lavoro", c.orario); riga("Servizi igienici", c.servizi);

    y += 2; sez("Lavoratori in cantiere");
    const ops = OPS.filter(o => p.op && p.op[String(o.id)]);
    if (ops.length) {
      const w = [48, 36, 48, 48], th = ["Nome", "Mansione", "Formazione sicurezza", "Visita medica"];
      spazio(14); d.setFillColor(...BLU); d.rect(L, y - 4.5, R - L, 7, "F"); d.setTextColor(255); d.setFont("helvetica", "bold"); d.setFontSize(10);
      let x = L; th.forEach((t, k) => { d.text(t, x + 2, y); x += w[k]; }); d.setTextColor(0); y += 7; d.setFont("helvetica", "normal");
      ops.forEach(o => {
        spazio(7); x = L;
        const sc = dd => !dd ? "non segnata" : (String(dd).slice(0, 10) < _oggi() ? "SCADUTA il " + _dataIt(dd) : "valida fino al " + _dataIt(dd));
        [o.nome || "", o.mansione || "", sc(o.formazione_scadenza), sc(o.visita_medica_scadenza)].forEach((t, k) => {
          if (/^SCADUTA/.test(t)) d.setTextColor(198, 40, 40);
          d.text(d.splitTextToSize(_pulito(t), w[k] - 3)[0], x + 2, y); d.setTextColor(0); x += w[k];
        });
        y += 6;
      });
    }
    if (p.altre && p.altre.trim()) elenco(p.altre.split(/\n+/).filter(s => s.trim()), "");
    if (!ops.length && !(p.altre && p.altre.trim())) elenco([], "Da completare: nomi e mansioni dei lavoratori.");
    y += 2; spazio(12); d.setFont("helvetica", "bold"); d.setFontSize(10); d.text("Altre imprese e lavoratori autonomi in cantiere", L + 2, y); y += 6;
    elenco((p.imprese || "").split(/\n+/).filter(s => s.trim()), "Nessuna indicata.");

    y += 2; sez("Lavorazioni: rischi e misure di prevenzione");
    const lavs = LAVORAZIONI.filter(x => l.sel && l.sel[x[0]]);
    if (!lavs.length) elenco([], "Da completare.");
    lavs.forEach(x => {
      d.setFontSize(10);
      const r1 = d.splitTextToSize(_pulito("Rischi: " + x[2]), R - L - 10), r2 = d.splitTextToSize(_pulito("Misure: " + x[3]), R - L - 10);
      spazio(6 + 5 * (r1.length + r2.length) + 3);
      d.setFont("helvetica", "bold"); d.text(_pulito(x[1]), L + 2, y); y += 5.5;
      d.setFont("helvetica", "normal"); d.text(r1, L + 6, y); y += 5 * r1.length; d.text(r2, L + 6, y); y += 5 * r2.length + 3;
    });
    if (l.note && l.note.trim()) { spazio(8); d.setFont("helvetica", "bold"); d.text("Altro", L + 2, y); y += 5.5; elenco(l.note.split(/\n+/).filter(s => s.trim()), ""); }

    y += 2; sez("Opere provvisionali, macchine e attrezzature");
    const mz = MEZZI.filter(x => m.mezzi && m.mezzi[String(x.id)]).map(x => x.nome + (x.targa ? " (" + x.targa + ")" : ""));
    elenco(scelti(OPERE, m.opere).concat(scelti(ATTREZZI, m.attrezzi), mz), "Nessuna indicata.");
    spazio(10); d.setFontSize(9.5); d.setFont("helvetica", "italic"); y += testo("Macchine e attrezzature conformi, con libretti e verifiche periodiche in regola, usate da personale formato.", L + 2, y, R - L - 4) * 5 + 2; d.setFont("helvetica", "normal");

    sez("Sostanze e miscele pericolose");
    elenco(scelti(SOSTANZE, m.sost), "Nessuna indicata.");
    spazio(10); d.setFontSize(9.5); d.setFont("helvetica", "italic"); y += testo("Le schede di sicurezza dei prodotti sono tenute in cantiere e i lavoratori sono informati sul loro uso.", L + 2, y, R - L - 4) * 5 + 2; d.setFont("helvetica", "normal");

    sez("Rumore");
    riga("Esposizione dei lavoratori", m.rumore + " - come da valutazione del rischio rumore dell'impresa");

    y += 2; sez("Dispositivi di protezione individuale forniti");
    elenco(scelti(DPI, r.dpi), "Da completare.");

    y += 1; sez("Formazione e informazione dei lavoratori");
    elenco(scelti(FORMAZIONE, r.form), "Da completare.");
    spazio(8); d.setFontSize(9.5); d.setFont("helvetica", "italic"); y += testo("Gli attestati sono disponibili su richiesta.", L + 2, y, R - L - 4) * 5 + 2; d.setFont("helvetica", "normal");

    sez("Gestione delle emergenze");
    riga("Numero unico emergenze", "112");
    riga("Pronto soccorso più vicino", r.ospedale);
    riga("Presidi in cantiere", "Cassetta di primo soccorso, estintore");
    riga("Addetti", [i.soccorso && "Primo soccorso: " + i.soccorso, i.antincendio && "Antincendio: " + i.antincendio].filter(Boolean).join(" - "));

    if (r.note && r.note.trim()) { y += 2; sez("Procedure complementari e note"); elenco(r.note.split(/\n+/).filter(s => s.trim()), ""); }

    /* firme */
    spazio(70); y += 6;
    d.setFont("helvetica", "normal"); d.setFontSize(10); d.setDrawColor(60);
    d.text("Luogo e data: ...................................................", L, y); y += 14;
    const firme = [["Il datore di lavoro", i.datore], ["L'RSPP", i.rspp === "Il datore di lavoro" ? i.datore : i.rsppNome], ["L'RLS / RLST (presa visione)", i.rls === "Eletto in azienda" ? i.rlsNome : ""], ["Il medico competente (presa visione)", i.medico]];
    firme.forEach((f, k) => {
      const x = k % 2 ? 110 : L; if (k === 2) y += 26;
      d.setFont("helvetica", "bold"); d.text(_pulito(f[0]), x, y); d.setFont("helvetica", "normal");
      if (f[1]) d.text(_pulito(f[1]), x, y + 5);
      d.line(x, y + 16, x + 80, y + 16);
    });

    const tot = d.getNumberOfPages();
    for (let k = 1; k <= tot; k++) {
      d.setPage(k); d.setFontSize(8.5); d.setTextColor(120); d.setFont("helvetica", "normal");
      d.text(_pulito("POS - " + (c.dove || "") + " - pagina " + k + " di " + tot), L, 288);
      d.text("Aiuto alla compilazione: il documento e' dell'impresa, che lo firma.", R, 288, { align: "right" });
      d.setTextColor(0);
    }
    return d;
  }

  /* lo stile del POS: grande e ben visibile (schermo 1920 e telefono 375) */
  (function () {
    if (document.getElementById("pos-stile")) return;
    const st = document.createElement("style"); st.id = "pos-stile";
    st.textContent = ".pos-passi{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 18px}"
      + ".pos-passo{display:flex;align-items:center;gap:8px;padding:9px 14px;border-radius:999px;font-family:inherit;font-weight:700;font-size:17px;line-height:1.2;background:#fff;color:#5b6b80;border:1px solid #d5dde8;cursor:pointer}"
      + ".pos-passo.fatto{background:#e6f0ff;color:#0a2a4d;border-color:#e6f0ff}"
      + ".pos-passo.on{background:#0066ff;color:#fff;border-color:#0066ff}"
      + ".pos-n{display:inline-grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#0a2a4d;color:#fff;font-size:14px}"
      + ".pos-passo.on .pos-n{background:#fff;color:#0066ff}"
      + "@media(max-width:800px){.pos-passo:not(.on) .pos-t{display:none}}"
      + ".pos-aiuto{background:#fff8e1;border:1px solid #f0c24b;border-radius:10px;padding:12px 16px;font-size:17px;margin-bottom:18px}"
      + ".pos-chk + .field,.pos-grigio + .field{margin-top:16px}"
      + ".pos-chk{font-size:18px}.pos-chk input{width:22px;height:22px;flex:0 0 auto}"
      + ".pos-sotto{display:block;font-size:15px;color:#5b6b80;margin-top:3px;font-weight:400}"
      + ".pos-sotto-tit{font-weight:800;font-size:17px;color:#0a2a4d;margin:16px 0 4px}"
      + ".pos-rischio{border:1px solid #d5dde8;border-radius:12px;padding:12px 16px;margin-bottom:10px;background:#fff;font-size:17px;line-height:1.45}"
      + ".pos-r-tit{font-size:18px;font-weight:800;color:#0a2a4d;margin-bottom:4px}"
      + ".pos-rosso{color:#c62828}.pos-verde{color:#1a7f4b}.pos-grigio{color:#5b6b80;font-size:16px}"
      + "input.pos-pieno{border-color:#1a9e5c;background:#f1fbf5}";
    document.head.appendChild(st);
  })();

  window.posApri = posApri;
  window.posPdf = posPdf;
})();
