// [SPOSTATO] gest-cestino.js: era dentro gest-core.js, righe 10133-11291, spostato identico.
  /* ===== 9 agosto 2026 — LA SEZIONE CESTINO =====
     Il motore (js/cestino.js) fa sparire le righe eliminate da tutto il
     gestionale. Qui si vedono e si rimettono a posto.
     Si legge con sb.raw(), la porta di servizio che salta il filtro. */
  const CEST_COSE=[
    {t:"gest_lavori",      lab:"Pratiche", labImp:"Lavori",        campo:"descrizione", ic:"🧰"},   /* 24 nov 2026: allo studio «Pratiche» (era «Pratiche e lavori») */
    {t:"gest_clienti",     lab:"Clienti",           campo:"nome",           ic:"👤"},
    {t:"gest_preventivi",  lab:"Preventivi",        campo:"titolo",         ic:"📄"},
    /* 11 nov 2026 — collaudo 3.6: una bozza non ha numero e il Cestino
       scriveva «del 11/11/2026» e basta. Adesso dice che cos'e'. */
    {t:"gest_fatture",     lab:"Fatture",           campo:"numero",         ic:"🧾",
     nome:function(r){
       const chi=String(r.cli_nome||"").trim();
       const cosa=r.tipo==="nota_credito"?"Nota di credito":"Fattura";
       return (r.numero?(cosa+" n. "+r.numero+(r.anno?"/"+r.anno:"")):(cosa+" in bozza"))
         +(r.data?" del "+fdate(r.data):"")+(chi?" — "+chi:"");
     }},
    /* 19 nov 2026 (collaudo Cestino) — due scadenze con lo stesso nome non si
       distinguevano: adesso la riga dice anche il giorno. */
    {t:"gest_scadenze",    lab:"Scadenze",          campo:"titolo",         ic:"⏰", foglia:true,
     nome:function(r){
       const t=String(r.titolo||"").trim()||"Scadenza";
       return t+(r.data_scadenza?" — scade il "+fdate(r.data_scadenza):"");
     }},
    /* 12 nov 2026 — le ricevute di pagamento. «Elimina» le metteva gia' da
       parte (eliminato_il), ma qui non comparivano: non si potevano riprendere.
       Il numero non si doppia: la numerazione conta anche quelle eliminate. */
    {t:"gest_ricevute_pagamento", lab:"Ricevute di pagamento", campo:"numero", ic:"🧾", foglia:true,
     nome:function(r){
       const chi=String(r.cli_nome||"").trim();
       return "Ricevuta N. "+r.numero+(r.anno?"/"+r.anno:"")+(r.data?" del "+fdate(r.data):"")+(chi?" — "+chi:"");
     }},
    {t:"gest_mestieri",    lab:"Reparti",           campo:"nome",           ic:"🗂"},
    /* 19 nov 2026 — il tipo si chiama come la voce del menu */
    {t:"gest_mezzi",       lab:"Strumenti", labImp:"Mezzi e attrezzature", campo:"nome", ic:"🚚"},
    /* 20 nov 2026 — allo studio si chiamano «Collaboratori», come nel menu */
    {t:"gest_operatori",   lab:"Collaboratori", labImp:"Persone", campo:"nome", ic:"👷"},
    {t:"gest_carte",       lab:"Carte aziendali",   campo:"nome",           ic:"💳"},
    {t:"gest_fornitori",   lab:"Fornitori",         campo:"nome",           ic:"🏪"},
    /* 20 nov 2026 (studio, voce Fornitori) — la riga diceva solo «88»: adesso
       chi l'ha fatta e quanto vale */
    {t:"gest_fatture_fornitori", lab:"Fatture fornitori", campo:"numero",   ic:"🧾", foglia:true,
     nome:function(r){
       let chi="";
       try{ const f=(typeof fornCache!=="undefined"?fornCache:[]).find(function(x){return String(x.id)===String(r.fornitore_id);}); if(f)chi=f.nome||""; }catch(e){}
       /* 24 nov 2026 — col fornitore nel Cestino fornCache non lo ha: si prende da CEST_NOMI_ALTRI */
       if(!chi)chi=CEST_ALTRI["f"+String(r.fornitore_id||"")]||"";
       const imp=+r.importo||0;
       return "Fattura"+(r.numero?" n. "+r.numero:"")+(chi?" — "+chi:"")+(imp?" · "+eur2(imp):"");
     }},
    {t:"gest_spese",       lab:"Spese",             campo:"descrizione",    ic:"💶", foglia:true},
    /* 18 nov 2026 (collaudo di Giornate): le ore non hanno un nome, la riga diceva solo «del 18/11/2026» */
    {t:"gest_ore",         lab:"Ore lavorate",      campo:"nota",           ic:"⏱", foglia:true,
     nome:function(r){
       const n=String(r.nota||"").trim();
       const o=+r.ore||0;
       /* 24 nov 2026 — di quale pratica/lavoro (due righe «2,5 ore del 20/11» non si distinguevano) */
       const q=CEST_LAV[String(r.lavoro_id||"")];
       return (n||((o?String(o).replace(".",",")+(o===1?" ora":" ore"):"Ore")+(r.data?" del "+fdate(r.data):"")))+(q?" — "+q:"");
     }},
    /* 15 agosto 2026 — il rapportino di cantiere.
       ⚠️ "campo" non basta e per questo c'e' "nome": un rapportino non ha ne'
       nome ne' titolo ne' descrizione, e il ripiego del Cestino avrebbe
       scritto «del 14/08/2026» e basta. Con dieci rapportini dentro sarebbero
       dieci righe quasi uguali e nessuno saprebbe cosa sta rimettendo a posto.
       Il nome del lavoro lo va a prendere cestNomiLavori(), qui sotto.
       NIENTE "foglia": sotto al rapportino ci sono le ore, quindi "Elimina per
       sempre" deve passare dalla funzione del database che guarda la catena. */
    {t:"gest_rapportini",  lab:"Giornate", labImp:"Giornate", campo:"materiali", ic:"📋",   /* 24 nov 2026: «Rapportini di cantiere» allo studio diventava «Rapportini di pratica» */
     nome:function(r){
       const q=CEST_LAV[String(r.lavoro_id||"")];
       return "Giornata del "+fdate(r.data)+(q?(" — "+q):"");
     }},
    /* 14 settembre 2026 — i promemoria. Senza questa riga, buttarne uno lo
       faceva sparire e basta: la riga restava nel database con eliminato_il
       scritto, ma nel Cestino non la vedeva nessuno e non si poteva rimettere
       a posto. ⚠️ `promemoria` non ha mestiere_id: il Cestino se ne accorge da
       solo dall'errore del database e la mostra senza filtro di reparto. */
    {t:"promemoria",       lab:"Promemoria",        campo:"testo",          ic:"🔔", foglia:true},
    {t:"gest_crediti",     lab:"Crediti formativi", campo:"titolo",         ic:"🎓", foglia:true},
    /* ⚠️ 20 agosto 2026 — «get lab», non «lab». Questa lista e' un const e si
       costruisce all'AVVIO, quando il ruolo dell'utente non si sa ancora:
       scritta come lab:_cm('nome') restava congelata sulla parola sbagliata
       per sempre. Col getter la parola si chiede quando si disegna. */
    {t:"gest_computi",     get lab(){return _cm('nome');}, campo:"titolo",   ic:"📐"},
    /* Il SAL non ha ne' nome ne' titolo: senza "nome" il Cestino scriverebbe
       dieci righe uguali e non si saprebbe quale si sta rimettendo a posto.
       NIENTE "foglia": sotto al SAL ci sono le sue righe. */
    {t:"gest_sal",         lab:"Stati di avanzamento", labImp:"Acconti", campo:"numero",       ic:"📈",
     nome:function(r){ const c=CEST_ALTRI["c"+String(r.computo_id||"")];   /* 24 nov 2026: di quale computo */
       return (ruoloUtente==='professionista'?"SAL":"Acconto")+" n. "+(r.numero||"?")+" del "+fdate(r.data)+(c?" — "+c:""); }},
    {t:"gest_prezzi_propri", lab:"Voci del tuo elenco prezzi", labImp:"Voci del tuo prezzario", campo:"descrizione", ic:"🏷", foglia:true},
    /* 19 nov 2026 — le foto e i video caricati dalla Galleria non hanno
       nome_file (e gest_video quella colonna non ce l'ha proprio): nel Cestino
       erano «(senza nome)», tutti uguali. Adesso «Foto prima del lavoro —
       <lavoro>». Il nome del lavoro lo prende cestNomiLavori(). */
    /* 23 dic 2026 — i lavori da fare di «Cantiere» (js/gest-cantiere.js) */
    {t:"gest_compiti",     get lab(){return ruoloUtente==='professionista'?"Da fare":"Lavori da fare (Cantiere)";}, campo:"testo", ic:"🦺", foglia:true,
     nome:function(r){ const q=CEST_LAV[String(r.lavoro_id||"")]; return (_cantrTit(r.testo)||"Lavoro da fare")+(q?" — "+q:""); }},
    {t:"gest_materiale_manca", lab:"Materiale che manca", campo:"testo", ic:"📦", foglia:true},   /* 23 dic 2026, js/gest-materiale.js */
    {t:"gest_foto",        lab:"Foto e documenti",  campo:"nome_file",      ic:"📷", foglia:true,
     nome:function(r){ const f=String(r.nome_file||"").trim();
       /* 24 nov 2026 — «CILA.pdf» e basta non dice di quale pratica */
       if(f){ const q=CEST_LAV[String(r.lavoro_id||"")]||CEST_ALTRI["f"+String(r.fornitore_id||"")]; return f+(q?" — "+q:""); }
       return cestNomeMedia("Foto",r); }},
    {t:"gest_video",       lab:"Video",             campo:"nome_file",      ic:"🎬", foglia:true,
     nome:function(r){ return cestNomeMedia("Video",r); }},
    /* 19 nov 2026 (collaudo Cestino) — i preventivi che manda l'operaio
       (Squadra → «Preventivi da controllare»). «Elimina» li metteva da parte
       (eliminato_il) ma qui non comparivano: non si potevano riprendere, e
       le loro foto restavano nel deposito per sempre. Non hanno il reparto. */
    {t:"gest_op_preventivi", lab:"Preventivi dell'operaio", campo:"titolo", ic:"📝", foglia:true,
     nome:function(r){
       const t=String(r.titolo||"").trim()||"Preventivo";
       return t+(r.creato_da?" — di "+String(r.creato_da).trim():"");
     }}
    /* gest_note NON c'e': e' stata tolta dal cestino il 9/8/2026 (vedi
       js/cestino.js). Lasciarla qui voleva dire una richiesta in piu' a ogni
       apertura, per una categoria che non si riempie mai. */
  ];
  /* "foglia" = non ha figli nel database, quindi si può cancellare davvero
     senza portarsi dietro altro. Le altre NO: eliminare per sempre un reparto
     o un cliente farebbe scattare le cancellazioni a catena e si porterebbe
     via anche roba viva che nel cestino non c'era mai entrata. */

  /* 12 agosto 2026 — il Prezzario prometteva "va nel cestino" senza mai
     controllare che il cestino fosse acceso. Se non lo e' (migrazione non
     eseguita), la voce spariva per sempre mentre il messaggio diceva il
     contrario. Una funzione sola, usata da tutti i messaggi che parlano di
     cestino, cosi' non se ne puo' dimenticare uno. */
  function _cestOn(){ return !!(window.cestinoAttivo&&window.cestinoAttivo()); }
  function fraseCestino(){
    return _cestOn()
      ? "Va nel cestino: se sbagli la rimetti a posto da lì."
      : "ATTENZIONE: il cestino non è attivo, quindi sparisce per sempre e non si può tornare indietro.";
  }

  /* ============================================================
     12 agosto 2026 — CHI STA DENTRO A CHI

     Il ripristino toccava UNA riga sola. Ma ci sono due punti del gestionale
     che mettono via padre e figli insieme:
       - "elimina reparto"   -> il reparto E tutti i suoi lavori
       - "elimina fornitore" -> il fornitore E tutte le sue fatture
     Rimettendo a posto il padre tornava su solo lui, e i figli restavano nel
     cestino uno per uno, da ripescare a mano. Nel frattempo i conti erano
     sbagliati.

     CEST_FIGLI dice cosa tirare su insieme al padre.
     CEST_PADRE serve al contrario: se rimetti a posto un lavoro ma il suo
     reparto e' ancora nel cestino, il lavoro torna e NON si vede da nessuna
     parte, perche' il gestionale mostra solo la roba dei reparti vivi.
     ============================================================ */
  const CEST_FIGLI={
    /* 12 agosto 2026 (sera) — qui c'era solo gest_lavori, perche' "elimina
       reparto" metteva via solo quelli. Adesso mette via tutte e 11 le tabelle
       del reparto, quindi il ripristino le deve tirare su tutte: se no il
       reparto tornava su VUOTO e clienti, fatture e persone restavano nel
       cestino uno per uno, da ripescare a mano.
       L'elenco e' lo stesso di REPARTO_CONTENUTO, scritto in un posto solo,
       cosi' cancellazione e ripristino non possono piu' scollarsi. */
    gest_mestieri : REPARTO_CONTENUTO.map(function(v){return [v[0],"mestiere_id",v[1],v[2]];}),
    gest_fornitori:[["gest_fatture_fornitori","fornitore_id","fattura","fatture"],
                    /* 24 nov 2026 — anche i suoi documenti (relazioni, preventivi in PDF) */
                    ["gest_foto","fornitore_id","documento","documenti"]],
    /* 24 nov 2026 (collaudo Cestino dello studio) — il computo nel Cestino
       lasciava VIVI i suoi SAL: non si vedevano da nessuna parte e «Elimina per
       sempre» del computo si rifiutava («1 stato di avanzamento non è nel
       cestino»), senza una schermata da cui buttarlo. Adesso vanno e tornano insieme. */
    gest_compiti:[["gest_foto","compito_id","foto","foto"]],   /* 23 dic 2026: le foto di quel lavoro da fare */
    gest_computi:[["gest_sal","computo_id","SAL","SAL"]],
    /* 15 agosto 2026 — le ore del rapportino tornano su con lui.
       Se ne vanno insieme (gest_rapportino_cestina le mette via nello stesso
       istante), quindi devono anche tornare insieme: rimettere a posto il
       rapportino e lasciare le ore nel Cestino vorrebbe dire un margine che
       resta sbagliato dopo che l'utente ha gia' rimediato all'errore. */
    gest_rapportini:[["gest_ore","rapportino_id","ora lavorata","ore lavorate"]],
    /* 14 agosto 2026 — le scadenze del mezzo (revisione, assicurazione,
       bollo) vanno via con lui e tornano su con lui. Prima restavano vive
       ad avvisare per un furgone gia' venduto. */
    gest_mezzi    :[["gest_scadenze","mezzo_id","scadenza","scadenze"]],
    /* 19 nov 2026 (voce Pratiche) — le scadenze aperte del lavoro/pratica
       vanno via con lui (del-job-supa) e tornano su con lui. */
    gest_lavori   :[["gest_scadenze","lavoro_id","scadenza","scadenze"]],
    /* 20 nov 2026 (voce Collaboratori) — le scadenze aperte della persona
       (polizza, corso, visita) vanno via con lei (dipElimina) e tornano con lei. */
    gest_operatori:[["gest_scadenze","operatore_id","scadenza","scadenze"]],
    /* 1 dic 2026 (reparto Documenti) — la scadenza di un documento dell'azienda
       va via con lui e torna con lui */
    gest_foto     :[["gest_scadenze","documento_id","scadenza","scadenze"]]
  };
  /* 19 nov 2026 (collaudo Cestino) — un padre solo non bastava.
     Rimettendo a posto una foto col suo lavoro ancora nel Cestino, la foto
     tornava ma in Galleria non si vedeva (sta sotto un lavoro che non c'e').
     E un preventivo tornava col cliente «(nel cestino)». Adesso ogni riga
     puo' avere piu' padri: per ognuno ancora nel Cestino si chiede UNA volta
     sola se rimetterli a posto insieme. */
  const _REP=["gest_mestieri","mestiere_id","reparto"];
  const _CLI=["gest_clienti","cliente_id","cliente"];
  const _LAV=["gest_lavori","lavoro_id","lavoro"];
  const CEST_PADRE={
    gest_lavori           :[_REP,_CLI],
    gest_clienti          :[_REP],
    gest_preventivi       :[_REP,_CLI,_LAV],
    gest_fatture          :[_REP,_CLI],
    gest_mezzi            :[_REP],
    gest_operatori        :[], /* 28 nov 2026: la persona e' dell'azienda, non del reparto */
    gest_carte            :[_REP],
    gest_scadenze         :[_REP,["gest_mezzi","mezzo_id","mezzo"],_LAV,["gest_operatori","operatore_id","persona"]],
    gest_computi          :[_REP],
    /* 20 nov 2026 (collaudo SAL) — un SAL rimesso a posto col suo computo
       ancora nel Cestino non si vedeva da nessuna parte */
    gest_sal              :[["gest_computi","computo_id","computo"]],
    gest_fornitori        :[_REP],
    gest_rapportini       :[_REP,_LAV],
    gest_fatture_fornitori:[["gest_fornitori","fornitore_id","fornitore"]],
    gest_compiti          :[_LAV],
    gest_foto             :[_LAV,["gest_compiti","compito_id","lavoro da fare"],["gest_fornitori","fornitore_id","fornitore"]],   /* 24 nov 2026: anche il documento del fornitore */
    gest_video            :[_LAV]
  };
  /* Quanto largo e' "nello stesso momento". I figli vengono messi via qualche
     istante PRIMA del padre, ma con la rete lenta puo' passare piu' tempo: due
     minuti stanno larghi senza rischiare niente. Il vincolo vero e' l'altro,
     cioe' che il figlio punti proprio a quel padre: serve a non far resuscitare
     un lavoro che era stato buttato via il mese scorso di proposito.
     E comunque, nel dubbio, qui si sbaglia dalla parte giusta: al massimo torna
     su una cosa in piu', che si puo' rieliminare. */
  const CEST_FINESTRA=120000;

  let cestCache=[], cestQ="", cestTotale=null;
  /* 6 nov 2026 — il Cestino a pezzi: prima si disegnavano tutte le cose
     buttate insieme (sul conto di Alex 641 pulsanti, una pagina alta
     36.000 pixel). Adesso: in cima le scelte per tipo («Lavori 12»,
     «Foto 300»…) e sotto 50 righe alla volta, con «Mostra altre». */
  const CEST_PASSO=50;
  let cestMostra=CEST_PASSO, cestTipo="", cestChiave="";
  /* 6 nov 2026 (sera) — SCEGLI COSA ELIMINARE / SVUOTA (vedi cestCzPulsanti).
     Le chiavi delle scelte sono «tabella|id», non la posizione. */
  let cestScegli=false, cestTabN={}, cestCzVis=[];
  const cestScelti=new Set();
  /* 12 agosto 2026 (sera) — IL CESTINO NON GUARDAVA IL REPARTO.
     Chiedeva tutto quello che e' eliminato per QUESTO ACCOUNT, senza badare a
     dove stava: se hai due reparti — poniamo "Edilizia" e "Impianti" — dentro
     "Edilizia" ti trovavi i clienti e le fatture eliminate di "Impianti", con
     lo stesso nome delle tue, e potevi rimetterle a posto o cancellarle per
     sempre senza accorgerti che erano di un altro pannello.
     Adesso si parte da questo reparto e c'e' la vista "Tutti i reparti" per
     vedere il resto: niente diventa irraggiungibile, ma non si mescola piu'. */
  let cestVista="reparto";
  let cestQui=null;                /* quante ce ne sono in QUESTO reparto */
  const CEST_MAX=200;   /* quante se ne mostrano per tipo */

  /* ============================================================
     15 agosto 2026 — DI CHE LAVORO ERA?

     Un rapportino non ha un nome: ha una data e il lavoro a cui appartiene.
     Nel Cestino «del 14/08/2026» ripetuto dieci volte non dice niente, e chi
     preme "Rimetti a posto" non sa cosa sta ripescando.
     Qui si vanno a prendere i nomi dei lavori, UNA volta sola per apertura del
     Cestino, e solo se ci sono davvero righe che ne hanno bisogno.

     sb.raw e non sb.from: il lavoro puo' essere finito nel Cestino anche lui
     (per esempio eliminando tutto il reparto). Con sb.from tornerebbe niente,
     e la riga tornerebbe a dire solo la data proprio nel caso in cui serve di
     piu' capire cosa si sta rimettendo a posto.
     ============================================================ */
  let CEST_LAV={};
  /* 24 nov 2026 — i nomi dei fornitori (per le loro fatture) e dei computi
     (per i SAL), letti anche se sono nel Cestino. Chiavi «f<id>» e «c<id>». */
  let CEST_ALTRI={};
  async function cestNomiAltri(risposte){
    CEST_ALTRI={};
    if(!sb||!sbUid||!sb.raw)return;
    const f={}, c={};
    (risposte||[]).forEach(function(x){
      (x.righe||[]).forEach(function(r){
        if((x.c.t==="gest_fatture_fornitori"||x.c.t==="gest_foto")&&r.fornitore_id)f[String(r.fornitore_id)]=1;
        if(x.c.t==="gest_sal"&&r.computo_id)c[String(r.computo_id)]=1;
      });
    });
    const giri=[];
    if(Object.keys(f).length)giri.push(sb.raw("gest_fornitori").select("id,nome").eq("user_id",sbUid).in("id",Object.keys(f))
      .then(function(r){ (r&&r.data||[]).forEach(function(z){ if(z.nome)CEST_ALTRI["f"+z.id]=String(z.nome).slice(0,45); }); },function(){}));
    if(Object.keys(c).length)giri.push(sb.raw("gest_computi").select("id,titolo").eq("user_id",sbUid).in("id",Object.keys(c))
      .then(function(r){ (r&&r.data||[]).forEach(function(z){ if(z.titolo)CEST_ALTRI["c"+z.id]=String(z.titolo).slice(0,45); }); },function(){}));
    try{ await Promise.all(giri); }catch(e){}
  }
  /* 19 nov 2026 — il nome di una foto o di un video della Galleria */
  function cestNomeMedia(cosa,r){
    const q=CEST_LAV[String((r&&r.lavoro_id)||"")];
    const t=String((r&&r.tipo)||"");
    /* 24 nov 2026 — allo studio «prima dei lavori» / «a fine lavori» (come in Galleria) */
    const _pro=ruoloUtente==='professionista';
    const quando=(t==="da_fare")?(_pro?" prima dei lavori":" prima del lavoro"):((t==="fatto"||t==="lavoro")?(_pro?" a fine lavori":" a lavoro finito"):"");
    if(!q&&!quando)return "";
    return cosa+quando+(q?(" — "+q):"");
  }
  function cestFileOp(r){
    let a=r&&r.files; if(typeof a==="string"){try{a=JSON.parse(a);}catch(e){a=[];}}
    return Array.isArray(a)?a.map(function(f){return f&&f.path;}).filter(Boolean):[];
  }
  async function cestNomiLavori(risposte){
    CEST_LAV={};
    const ids={};
    (risposte||[]).forEach(function(x){
      if(["gest_rapportini","gest_foto","gest_video","gest_ore","gest_compiti"].indexOf(x.c.t)<0)return;
      (x.righe||[]).forEach(function(r){ if(r.lavoro_id)ids[String(r.lavoro_id)]=true; });
    });
    await cestNomiAltri(risposte);
    const elenco=Object.keys(ids);
    if(!elenco.length||!sb||!sbUid)return;
    try{
      const {data,error}=await sb.raw("gest_lavori")
        .select("id,descrizione").eq("user_id",sbUid).in("id",elenco);
      /* se la lettura non riesce non si inventa niente: la riga dira' solo la
         data, che e' meno ma e' vero */
      if(error||!data)return;
      data.forEach(function(l){
        const d=String(l.descrizione||"").trim();
        if(d)CEST_LAV[String(l.id)]=d.slice(0,45);
      });
    }catch(e){}
  }

  /* ⛔ 19 settembre 2026 — LA TRACCIA DI UN'ELIMINAZIONE FERMATA A META'.
     Se ne occupano insieme il pannello qui sotto e la fascia rossa in cima
     al Cestino: l'elenco si scrive una volta e resta li' finche' non e'
     stato sistemato davvero. Non si cancella da solo dopo tot giorni: e'
     roba persa o da rimettere a posto, e sparisce solo quando lo dice lui. */
  const CEST_GUASTO="gest_cestino_guasto";
  function cestGuastoSalva(testo){
    try{ localStorage.setItem(CEST_GUASTO,
      JSON.stringify({quando:Date.now(),testo:String(testo||"")})); }catch(e){}
  }
  function cestGuastoLeggi(){
    try{ const v=JSON.parse(localStorage.getItem(CEST_GUASTO)||"null");
         return (v&&v.testo)?v:null; }catch(e){ return null; }
  }
  function cestGuastoHTML(){
    const g=cestGuastoLeggi(); if(!g) return "";
    let quando="";
    try{ quando=new Date(g.quando||Date.now()).toLocaleDateString("it-IT"); }catch(e){}
    return '<div class="cest-testa" style="border-left:4px solid var(--err);background:var(--err-bg)">'
      + '<div><b>Un\u2019eliminazione si è fermata a metà</b>'
      +   (quando?' <small>— '+esc(quando)+'</small>':'')+'</div>'
      + '<div class="cest-nota" style="white-space:pre-wrap">'+esc(g.testo)+'</div>'
      + '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">'
      +   '<button type="button" class="btn" data-action="cest-guasto-copia">Copia l\u2019elenco</button>'
      +   '<button type="button" class="btn b-cancel" data-action="cest-guasto-via">L\u2019ho sistemato, togli l\u2019avviso</button>'
      + '</div></div>';
  }
  function cestGuastoPannello(testo){
    openSheetGrande("L\u2019eliminazione si è fermata a metà",
        '<div class="sh-b"><div class="sh-nota" style="white-space:pre-wrap">'+esc(testo)+'</div></div>'
      + '<div class="sh-b"><div class="sh-tit">Questo elenco non lo perdi</div>'
      +   '<div class="sh-nota">Resta scritto in cima al <b>Cestino</b> finché non premi '
      +   '«L\u2019ho sistemato». Qui sotto puoi anche copiartelo.</div>'
      +   '<button type="button" class="btn btn-primary" data-action="cest-guasto-copia" '
      +     'style="margin-top:9px">Copia l\u2019elenco</button></div>',
      '<button class="btn b-cancel" data-action="close">Chiudi</button>');
  }

  async function renderCestino(soloDisegno){
    const box=$("#cest-list");if(!box)return;
    if(!sb||!sbUid){box.innerHTML="";return;}
    /* 12 agosto 2026 — tre stati, non piu' due. Nei primi secondi il cestino
       sta ancora facendo la sua prova di accensione: prima qui compariva
       "Il cestino non è ancora acceso", che è una bugia e spaventa. */
    const cst=(window.cestinoStato&&window.cestinoStato())||null;
    if(cst&&cst.attesa>0){
      $("#cest-riass").innerHTML=cestGuastoHTML();
      box.innerHTML=tabVuoto("Sto controllando il cestino",
        "Ci vuole un attimo. Finché non ho una risposta chiara dal database non lascio eliminare niente, così non si perde nulla per colpa della connessione. Riprova fra qualche secondo.",
        _SVGV+'<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>');
      return;
    }
    if(!(window.cestinoAttivo&&window.cestinoAttivo())){
      $("#cest-riass").innerHTML=cestGuastoHTML();
      box.innerHTML=tabVuoto("Il cestino non è ancora acceso",
        "Esegui sql/gest-cestino.sql su Supabase (SQL Editor → Run) e ricarica la pagina. Da quel momento tutto quello che elimini finisce qui e si può rimettere a posto.",
        _SVGV+'<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>');
      return;
    }
    if(cst&&cst.motivo==="migrazione-parziale"){
      /* la migrazione e' passata a meta': su alcune tabelle l'eliminazione e'
         bloccata, e l'utente deve sapere perche' invece di pensare a un guasto */
      $("#cest-riass").innerHTML=cestGuastoHTML()+'<div class="cest-testa"><div><b>Manca un pezzo di migrazione</b></div>'
        +'<div class="cest-nota">Su alcune parti del gestionale il cestino non è installato, quindi lì l\'eliminazione è bloccata per non perdere niente. '
        +'Esegui sql/gest-cestino.sql su Supabase e ricarica la pagina. Il dettaglio è in F12 → Console, riga [cestino].</div></div>';
    }
    /* soloDisegno = la ricerca: filtra quello che c'e' gia' in memoria, senza
       ridomandare niente al database. Cosi' puo' girare a ogni lettera. */
    if(!soloDisegno){
    /* si chiede a tutte le tabelle insieme: sono piccole richieste in parallelo.
       count:"exact" costa niente in piu' e serve a dire QUANTE ce ne sono
       davvero: prima si mostravano le prime 200 per tipo e le altre sparivano
       senza che nessuno lo dicesse. */
    const _mid=curMestiere();
    /* «gest_mestieri» non si filtra mai per reparto: un reparto eliminato non
       sta dentro nessun reparto, e filtrandolo non lo si potrebbe piu'
       rimettere a posto. Le tabelle che il reparto non ce l'hanno proprio
       (elenco prezzi, crediti formativi: sono della PERSONA, non del pannello)
       si riconoscono dall'errore del database e si mostrano sempre. */
    async function cestChiedi(c){
      const q=function(conReparto){
        let b=sb.raw(c.t).select("*",{count:"exact"}).eq("user_id",sbUid)
          .not("eliminato_il","is",null);
        if(conReparto)b=b.eq("mestiere_id",_mid);
        return b.order("eliminato_il",{ascending:false}).limit(CEST_MAX);
      };
      /* 6 nov 2026 — queste sei la colonna del reparto non ce l'hanno (sono
         della persona): chiederle col reparto dava 6 errori 400 a ogni
         apertura del Cestino, poi si richiedeva senza. Si chiede subito giusto. */
      const filtra=(cestVista!=="tutti")&&!!_mid&&c.t!=="gest_mestieri"
        &&["gest_spese","promemoria","gest_crediti","gest_prezzi_propri","gest_foto","gest_video","gest_op_preventivi","gest_compiti","gest_materiale_manca"].indexOf(c.t)<0;
      let r=null;
      try{ r=await q(filtra); }catch(e){ r=null; }
      if(filtra&&r&&r.error&&/mestiere_id|42703|column/i.test((r.error.message||"")+(r.error.code||""))){
        try{ r=await q(false); }catch(e){ r=null; }
      }
      const righe=(r&&!r.error&&r.data)||[];
      /* ko: questa tabella non ha risposto. "Non lo so" non e' "zero" — vedi
         sotto, dove decide se il pallino si puo' scrivere. */
      return {c:c, righe:righe, ko:!!(!r||r.error),
              n:(r&&!r.error&&typeof r.count==="number")?r.count:righe.length};
    }
    const risposte=await Promise.all(CEST_COSE.map(cestChiedi));
    cestQui=risposte.reduce((s,x)=>s+(x.n||0),0);
    cestTabN={}; risposte.forEach(function(x){ if(!x.ko)cestTabN[x.c.t]=x.n||0; });
    /* il pallino del menu conta TUTTO il cestino, non solo questo reparto:
       e' un "hai roba buttata via", non un conteggio di sezione. Quindi si
       aggiorna solo quando si sta guardando davvero tutto. */
    /* 13 agosto 2026 — la stessa guardia che sta in contaCestinoUnaVolta.
       Senza, una tabella che non rispondeva valeva zero, il totale finiva nel
       pallino sottostimato e cestContato=true lo bloccava li' per tutta la
       sessione: il menu diceva 10 con 12 cose nel Cestino, cioe' MENO del vero,
       che e' il verso sbagliato in cui sbagliare. */
    const _incerto=risposte.some(x=>x.ko);
    /* 12 nov 2026 — regola 20: se non ha risposto NESSUNA tabella non si dice «Il cestino è vuoto» */
    if(risposte.length&&risposte.every(x=>x.ko)){
      /* 19 nov 2026 — sopra restavano i numeri vecchi e «Svuota il cestino»
         su un elenco che non si e' potuto leggere */
      cestCache=[];
      if($("#cest-riass"))$("#cest-riass").innerHTML=cestGuastoHTML();
      const _bar=document.getElementById("cz-barra"); if(_bar)_bar.remove();
      listaNonLetta(box,"il cestino","cestino");return;}
    if(cestVista==="tutti"&&!_incerto){
      cestTotale=cestQui;
      cestContato=true;
      setCnt("#cnt-cestino",cestTotale,"attesa");
    }else if(cestVista==="tutti"){
      cestContato=false;                        /* si riprova al giro dopo */
    }else if(cestTotale!=null&&cestTotale<cestQui){
      cestTotale=cestQui;                       /* non puo' essercene meno del pezzo */
      setCnt("#cnt-cestino",cestTotale,"attesa");
    }
    /* 15 agosto 2026 — i nomi dei lavori, per le righe che da sole non
       direbbero niente (oggi: i rapportini). Si chiede sb.raw perche' il
       lavoro puo' essere nel Cestino anche lui: con sb.from tornerebbe vuoto
       e la riga direbbe solo la data.
       Una domanda sola, e solo se davvero c'e' qualcosa da nominare. */
    await cestNomiLavori(risposte);
    cestCache=[];
    risposte.forEach(function(x){
      x.righe.forEach(function(r){
        /* il nome si cerca su più colonne: non tutte le tabelle hanno lo
           stesso campo, e "(senza nome)" ovunque renderebbe il cestino inutile.
           Se la tabella ha una sua regola ("nome" in CEST_COSE) vince quella:
           certe righe non hanno nessuna colonna che le descriva. */
        const nome=(x.c.nome?String(x.c.nome(r)||"").trim():"")
          || [r[x.c.campo],r.nome,r.titolo,r.descrizione,r.nome_file,r.causale,r.testo,r.numero]
          .map(v=>String(v==null?"":v).trim()).find(v=>v!=="")
          || (r.data?("del "+fdate(r.data)):"")
          || "(senza nome)";
        /* chi e' il "padre" di questa riga, se ce l'ha: serve al ripristino */
        const _p=CEST_PADRE[x.c.t];
        cestCache.push({tab:x.c.t, ic:x.c.ic, foglia:!!x.c.foglia,
          tipo:(ruoloUtente!=='professionista'&&x.c.labImp)?(x.c.t==='gest_lavori'?_lav():x.c.labImp):x.c.lab,
          nome:nome.length>80?nome.slice(0,79).trimEnd()+"…":nome,
          quando:r.eliminato_il, id:r.id, path:r.storage_path||r.attestato_path||null,   /* 20 nov: anche l'attestato del corso */
          /* 19 nov 2026 — i file del preventivo dell'operaio (colonna files) */
          files:(x.c.t==="gest_op_preventivi")?cestFileOp(r):null,
          sotto:(x.c.t==="gest_foto")?String(r.tipo||""):"",   /* 15 nov 2026: foto o documento (cestEliminato) */
          padri:(_p||[]).filter(function(q){return r[q[1]];})
            .map(function(q){return {tab:q[0], col:q[1], id:r[q[1]], lab:q[2]};})});
      });
    });
    cestCache.sort((a,b)=>String(b.quando||"").localeCompare(String(a.quando||"")));
    }

    /* la ricerca: cerca nel nome e nel tipo. Le posizioni restano quelle di
       cestCache, se no "Rimetti a posto" ripescherebbe la riga sbagliata. */
    const q=(cestQ||"").trim().toLowerCase();
    /* le scelte per tipo si contano su quello che corrisponde alla ricerca */
    const _perTipo={};
    cestCache.forEach(function(x){
      if(q&&!(x.nome+" "+x.tipo).toLowerCase().includes(q))return;
      _perTipo[x.tipo]=(_perTipo[x.tipo]||0)+1;
    });
    if(cestTipo&&!_perTipo[cestTipo])cestTipo="";
    const _chiave=q+"|"+cestTipo+"|"+cestVista;
    if(_chiave!==cestChiave){cestChiave=_chiave;cestMostra=CEST_PASSO;}
    const visTutte=cestCache.map((x,i)=>({x:x,i:i}))
      .filter(v=>(!q||(v.x.nome+" "+v.x.tipo).toLowerCase().includes(q))&&(!cestTipo||v.x.tipo===cestTipo));
    const vis=visTutte.slice(0,cestMostra);

    const totVero=(cestQui==null?cestCache.length:cestQui);
    const nascoste=Math.max(0,totVero-cestCache.length);
    /* quante ce ne sono negli ALTRI reparti: si dice, se no uno crede che il
       cestino sia vuoto e invece sta solo guardando un pannello */
    const altrove=(cestVista!=="tutti"&&cestTotale!=null)?Math.max(0,cestTotale-totVero):0;
    if($("#cest-riass"))$("#cest-riass").innerHTML=cestGuastoHTML()+((totVero||q)   /* 14 nov 2026: con zero il riquadro non serve, lo dice gia' la scritta grande sotto */
      /* 14 nov 2026 (quinto giro, n. 12) — con zero non si dice «0 cose
         eliminate… Si possono rimettere a posto», e «Altre 1 stanno» va al
         singolare. */
      ? '<div class="cest-testa"><div>'+(totVero
          ? '<b>'+totVero+'</b> '+(totVero===1?'cosa eliminata':'cose eliminate')+(cestVista!=="tutti"?' in questo reparto':'')
          : (cestVista!=="tutti"?'In questo reparto non hai eliminato niente':'Non hai eliminato niente'))
        +(nascoste?(' <small>— ne mostro '+cestCache.length+', le più recenti</small>'):'')
        +(q?(' <small>· trovate '+visTutte.length+' con «'+esc(cestQ)+'»</small>'):'')
        /* 7 nov 2026: da 6 righe a 1 */
        +'</div><div class="cest-nota">'+(totVero?(totVero===1?'Si può rimettere a posto.':'Si possono rimettere a posto.'):'')
        +(altrove?(' <b>'+(altrove===1?(totVero?'Un\'altra sta':'Una cosa sta')+' in un altro reparto':(totVero?'Altre ':'')+altrove+(totVero?'':' cose')+' stanno in altri reparti')+'</b>: scegli «Tutti i reparti».'):'')
        +'</div></div>'
        /* le scelte per tipo: si vedono solo se i tipi sono almeno due */
        +(Object.keys(_perTipo).length>1
          ? '<div class="cest-tipi" style="display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 4px">'
            +'<button type="button" class="'+(cestTipo?'btn':'btn-primary')+'" data-cesttipo="" style="font-size:16px;padding:8px 14px">Tutto</button>'
            +Object.keys(_perTipo).sort((a,b)=>_perTipo[b]-_perTipo[a]).map(function(t){
              return '<button type="button" class="'+(cestTipo===t?'btn-primary':'btn')+'" data-cesttipo="'+esc(t)+'" style="font-size:16px;padding:8px 14px">'+esc(t)+' <b>'+_perTipo[t]+'</b></button>';
            }).join("")
            +'</div>'
          : "")
        +cestCzPulsanti(q,visTutte)
      : "");
    Array.prototype.forEach.call(document.querySelectorAll("#cest-riass [data-cesttipo]"),function(b){
      b.onclick=function(){cestTipo=b.getAttribute("data-cesttipo")||"";renderCestino(true);};
    });
    const _czS=document.getElementById("cz-scegli");
    if(_czS)_czS.onclick=function(){cestScegli=!cestScegli;if(!cestScegli)cestScelti.clear();renderCestino(true);};
    const _czV=document.getElementById("cz-svuota");
    if(_czV)_czV.onclick=function(){cestSvuota(q);};

    renderTabella({
      id:"cest", box:"#cest-list",
      viste:"#cest-viste",
      visteDef:[{k:"reparto",lab:"Questo reparto"},{k:"tutti",lab:"Tutti i reparti"}],
      vista:cestVista, conta:{}, azioneVista:"cest-vista",
      vuoto:q
        ? tabVuoto("Nessuna corrispondenza",
            "Nel cestino non c'è niente che si chiami «"+esc(cestQ)+"». Svuota la casella per rivedere tutto.",
            _SVGV+'<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>',
            {t:"Mostra tutto",a:"cerca-azzera"})
        : (altrove
          ? tabVuoto("In questo reparto non hai eliminato niente",
              (altrove===1?"C'è però 1 cosa eliminata in un altro reparto: scegli «Tutti i reparti» qui sopra per vederla."
                          :"Ci sono però "+altrove+" cose eliminate in altri reparti: scegli «Tutti i reparti» qui sopra per vederle."),
              _SVGV+'<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>')
          : tabVuoto("Il cestino è vuoto",
            "Quello che elimini finisce qui.",   /* 12 nov 2026 — la spiegazione lunga c'è già sopra (regola 6) */
            _SVGV+'<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>')),
      colonne:[{lab:"Che cos'era",w:"42%"},{lab:"Tipo",w:"26%",cls:"c-chi"},{lab:"Eliminato",w:"32%"}],
      righe:vis.map(function(v){
        const x=v.x, i=v.i;
        const q=quando(String(x.quando||"").slice(0,10),{neutro:true});
        return {
          id:String(i),
          click:{action:"cest-ripristina",data:{id:String(i)}},
          celle:[
            '<span class="lav-bar in_corso"></span><span class="c-nome">'+x.ic+' '+esc(x.nome)+'</span>',
            esc(x.tipo),
            {h:q.testo,cls:q.classe}
          ],
          menu:[{lab:"↩ Rimetti a posto",action:"cest-ripristina",data:{id:String(i)}}]
            .concat([{lab:"🗑 Elimina per sempre",action:"cest-definitivo",data:{id:String(i)},del:true}])
        };
      }),
      cards:()=>vis.map(function(v){
        const x=v.x, i=v.i;
        return schedaJob({
          tono:"t-neutro", titolo:x.ic+" "+esc(x.nome),
          destra:'<span class="stato" style="background:var(--sfondo);color:var(--testo-2)">'+esc(x.tipo)+'</span>',
          meta:["🗑 "+cestEliminato(x)+" "+quando(String(x.quando||"").slice(0,10),{neutro:true}).testo],
          azioni:[{lab:"↩ Rimetti a posto",action:"cest-ripristina",data:{id:String(i)}}]
            .concat([{lab:"🗑 Elimina per sempre",action:"cest-definitivo",data:{id:String(i)},del:true}])
        });
      }).join("")
    });
    /* «Mostra altre»: aggiunge le righe dopo, senza rileggere il database */
    const _resto=visTutte.length-vis.length;
    if(_resto>0&&box){
      box.insertAdjacentHTML("beforeend",'<div style="text-align:center;margin:18px 0 6px"><button type="button" class="btn-primary" id="cest-altre" style="font-size:19px;font-weight:700;padding:14px 26px">Mostra altre '+Math.min(_resto,CEST_PASSO)+'</button>'
        +'<div class="sh-nota" style="margin-top:8px">Ne vedi '+vis.length+' su '+visTutte.length+'. Per trovarne una in fretta, tocca un tipo qui sopra o cerca il nome.</div></div>');
      const _ba=document.getElementById("cest-altre");
      if(_ba)_ba.onclick=function(){cestMostra+=CEST_PASSO;renderCestino(true);};
    }
    cestCzVis=visTutte;
    cestCzStile();
    cestCzDecora(box,vis);
  }

  /* rimette a posto UNA riga */
  /* ============================================================
     6 nov 2026 (sera) — SCEGLI COSA ELIMINARE, E SVUOTA IL CESTINO

     - «Scegli cosa eliminare»: le righe si toccano e si segnano in rosso;
       in basso una barra con «Scegli tutte», «Elimina per sempre (n)»,
       «Annulla».
     - «Svuota il cestino»: tutto quello che corrisponde a quello che stai
       guardando (tipo scelto, ricerca, questo reparto / tutti i reparti).
     ⛔ Si passa SEMPRE da gest_cestino_elimina (con p_conferma:true), una
        riga alla volta: la funzione del database fa i suoi controlli anche
        cosi' — le fatture emesse e le cose con figli ancora vivi tornano
        ok:false e NON vengono cancellate. Qui si contano e si dicono.
     ⛔ Prima le foglie (in parallelo, 6 alla volta), poi le altre una per
        una: due padri insieme si bloccano a vicenda sulle stesse righe.
     Il cestino ne carica al massimo 200 per tipo: svuotando si va a giri,
     ricaricando finche' non resta niente (o niente si puo' piu' togliere).
     ============================================================ */
  const CZ_SPUNTA='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>';
  function cestCzChiave(x){return x.tab+"|"+x.id;}
  function cestCzStile(){
    if(document.getElementById("cz-stile"))return;
    const st=document.createElement("style");st.id="cz-stile";
    st.textContent=''
      +'.cest-az{display:flex;flex-wrap:wrap;gap:12px;margin:14px 0 4px}'
      +'.cest-az button{font:inherit;font-size:18px;font-weight:700;border-radius:12px;padding:12px 20px;cursor:pointer;min-height:52px}'
      +'.cest-az .cz-sel{background:#fff;color:#0a2a4d;border:2px solid #0a2a4d}'
      +'.cest-az .cz-sel.on{background:#0a2a4d;color:#fff}'
      +'.cest-az .cz-svuota{background:#fff;color:#DC2626;border:2px solid #DC2626}'
      +'#cest-list.cest-scegli .job{display:grid;grid-template-columns:48px minmax(0,1fr);column-gap:12px;cursor:pointer}'
      +'#cest-list.cest-scegli .job>*{grid-column:2}'
      +'#cest-list.cest-scegli .job>.cz-box{grid-column:1;grid-row:1 / span 3;align-self:center;width:34px;height:34px;box-sizing:border-box;border:2.5px solid #0a2a4d;border-radius:8px;background:#fff;display:grid;place-items:center}'
      +'#cest-list.cest-scegli .job>.cz-box svg{width:22px;height:22px;color:#fff;visibility:hidden}'
      +'#cest-list.cest-scegli .job.cz-on{background:#FEF2F2!important;border-color:#DC2626!important}'
      +'#cest-list.cest-scegli .job.cz-on>.cz-box{background:#DC2626;border-color:#DC2626}'
      +'#cest-list.cest-scegli .job.cz-on>.cz-box svg{visibility:visible}'
      +'#cest-list.cest-scegli .job-actions{display:none!important}'
      +'#cz-barra{position:fixed;left:16px;right:16px;bottom:20px;z-index:700;display:flex;flex-wrap:wrap;align-items:center;gap:12px;background:#0a2a4d;color:#fff;border-radius:16px;padding:14px 18px;box-shadow:0 8px 28px rgba(0,0,0,.3);max-width:1100px;margin:0 auto}'
      +'#cz-barra b{font-size:20px;flex:1;min-width:140px}'
      +'#cz-barra button{font:inherit;font-size:18px;font-weight:700;border-radius:12px;padding:12px 18px;cursor:pointer;min-height:52px}'
      +'#cz-barra .cz-tutte{background:transparent;color:#fff;border:2px solid #fff}'
      +'#cz-barra .cz-via{background:#DC2626;color:#fff;border:0}'
      +'#cz-barra .cz-via:disabled{opacity:.45;cursor:not-allowed}'
      +'#cz-barra .cz-annulla{background:#fff;color:#0a2a4d;border:0}'
      +'#cestino{padding-bottom:110px}'
      /* 19 nov 2026 — sul telefono «Elimina per sempre» andava a capo spostato a destra */
      +'@media (max-width:560px){#cest-list .job-actions .ja{flex:1 1 100%;margin-left:0;justify-content:center}#cest-list .job-actions .ja.del{flex:1 1 0}#cest-list .job-actions>.ti-i{margin-left:auto}}'
      +'@media (max-width:880px){#cz-barra{left:10px;right:10px;bottom:84px;padding:12px}#cz-barra b{flex:1 1 100%}#cz-barra button{flex:1 1 0;font-size:16px;padding:10px 8px}#cestino{padding-bottom:200px}}'
      +'#cz-ov{position:fixed;inset:0;z-index:2000;background:rgba(10,42,77,.55);display:grid;place-items:center;padding:20px}'
      +'#cz-ov .cz-car{background:#fff;border-radius:18px;padding:28px 26px;max-width:460px;width:100%;text-align:center;font-family:"IBM Plex Sans",Inter,system-ui,sans-serif;color:#0a2a4d}'
      +'#cz-ov .cz-t{font-size:24px;font-weight:700;margin:0 0 8px}'
      +'#cz-ov .cz-n{font-size:20px;margin:0 0 16px}'
      +'#cz-ov .cz-bar{height:14px;border-radius:8px;background:#E2E8F0;overflow:hidden;margin-bottom:18px}'
      +'#cz-ov .cz-bar i{display:block;height:100%;width:0;background:#DC2626;transition:width .2s}'
      +'#cz-ov button{font:inherit;font-size:18px;font-weight:700;border-radius:12px;padding:12px 24px;border:2px solid #0a2a4d;background:#fff;color:#0a2a4d;cursor:pointer;min-height:52px}';
    document.head.appendChild(st);
  }
  /* i due pulsanti sopra l'elenco */
  function cestCzPulsanti(q,visTutte){
    if(!cestCache.length)return "";
    cestCzStile();
    const quante=cestCzQuante(q,visTutte);
    const testo=q?("🗑 Elimina le "+visTutte.length+" trovate")
      :(cestTipo?("🗑 Elimina tutte: «"+esc(cestTipo)+"» ("+quante+")"):("🗑 Svuota il cestino ("+quante+")"));
    return '<div class="cest-az">'
      +'<button type="button" id="cz-scegli" class="cz-sel'+(cestScegli?' on':'')+'">'
      +(cestScegli?'✓ Stai scegliendo · Esci':'☑ Scegli cosa eliminare')+'</button>'
      +(cestScegli?'':'<button type="button" id="cz-svuota" class="cz-svuota">'+testo+'</button>')
      +'</div>';
  }
  /* quante ce ne sono davvero (non solo le 200 caricate per tipo) */
  function cestCzQuante(q,visTutte){
    if(q)return visTutte.length;
    if(!cestTipo)return (cestQui==null?cestCache.length:cestQui);
    const tabs={};cestCache.forEach(function(x){if(x.tipo===cestTipo)tabs[x.tab]=1;});
    let n=0;Object.keys(tabs).forEach(function(t){n+=(cestTabN[t]||0);});
    return Math.max(n,visTutte.length);
  }
  /* la casella su ogni riga, e la barra in basso */
  function cestCzDecora(box,vis){
    box.classList.toggle("cest-scegli",cestScegli);
    const vecchia=document.getElementById("cz-barra");
    if(!cestScegli){if(vecchia)vecchia.remove();return;}
    cestCzStile();
    const cards=box.querySelectorAll(":scope > .job");
    Array.prototype.forEach.call(cards,function(c,k){
      const v=vis[k];if(!v)return;
      const key=cestCzChiave(v.x);
      c.setAttribute("data-cz",key);
      c.setAttribute("role","checkbox");
      c.setAttribute("aria-checked",cestScelti.has(key)?"true":"false");
      c.tabIndex=0;
      const b=document.createElement("span");b.className="cz-box";b.innerHTML=CZ_SPUNTA;c.prepend(b);
      c.classList.toggle("cz-on",cestScelti.has(key));
    });
    if(!box._czClick){
      box._czClick=true;
      const tocca=function(c){
        const k=c.getAttribute("data-cz");
        if(cestScelti.has(k))cestScelti.delete(k);else cestScelti.add(k);
        c.classList.toggle("cz-on",cestScelti.has(k));
        c.setAttribute("aria-checked",cestScelti.has(k)?"true":"false");
        cestCzBarra();
      };
      box.addEventListener("click",function(e){
        if(!cestScegli)return;
        const c=e.target.closest(".job[data-cz]");if(!c)return;
        e.preventDefault();e.stopPropagation();tocca(c);
      },true);
      box.addEventListener("keydown",function(e){
        if(!cestScegli||(e.key!==" "&&e.key!=="Enter"))return;
        const c=e.target.closest(".job[data-cz]");if(!c)return;
        e.preventDefault();tocca(c);
      });
    }
    cestCzBarra();
  }
  function cestCzBarra(){
    const sez=document.getElementById("cestino");if(!sez)return;
    let bar=document.getElementById("cz-barra");
    if(!bar){bar=document.createElement("div");bar.id="cz-barra";sez.appendChild(bar);}
    /* si contano solo le scelte che ci sono ancora */
    const ci={};cestCache.forEach(function(x){ci[cestCzChiave(x)]=1;});
    Array.from(cestScelti).forEach(function(k){if(!ci[k])cestScelti.delete(k);});
    const n=cestScelti.size, tot=cestCzVis.length;
    const tutte=tot>0&&cestCzVis.every(function(v){return cestScelti.has(cestCzChiave(v.x));});
    bar.innerHTML='<b>'+(n?(n===1?'1 scelta':n+' scelte'):'Tocca le righe da eliminare')+'</b>'
      +(tot?'<button type="button" class="cz-tutte">'+(tutte?'Togli tutte':'Scegli tutte e '+tot)+'</button>':'')
      +'<button type="button" class="cz-via"'+(n?'':' disabled')+'>🗑 Elimina per sempre'+(n?' ('+n+')':'')+'</button>'
      +'<button type="button" class="cz-annulla">Annulla</button>';
    const bt=bar.querySelector(".cz-tutte");
    if(bt)bt.onclick=function(){
      cestCzVis.forEach(function(v){const k=cestCzChiave(v.x);if(tutte)cestScelti.delete(k);else cestScelti.add(k);});
      renderCestino(true);
    };
    bar.querySelector(".cz-annulla").onclick=function(){cestScegli=false;cestScelti.clear();renderCestino(true);};
    bar.querySelector(".cz-via").onclick=async function(){
      const lista=cestCache.filter(function(x){return cestScelti.has(cestCzChiave(x));});
      if(!lista.length)return;
      if(!(await gconfirm("Eliminare per sempre "+(lista.length===1?"1 cosa":lista.length+" cose")+"?"
        /* 19 nov 2026 — la riga sulle fatture solo se in mezzo c'e' una fattura */
        +(lista.some(function(x){return x.tab==="gest_fatture";})?"\n\nLe fatture già emesse restano nel cestino (sono documenti fiscali).":"")
        +"\n\nQuesta volta spariscono davvero e non si recuperano più.")))return;
      const scelte=new Set(lista.map(cestCzChiave));
      cestEliminaGiri(function(){return cestCache.filter(function(x){return scelte.has(cestCzChiave(x));});},lista.length,true);
    };
  }
  /* «Svuota»: tutto quello che corrisponde a quello che si sta guardando */
  async function cestSvuota(q){
    const tipo=cestTipo;
    const quante=cestCzQuante(q,cestCzVis);
    if(!quante)return;
    const cosa=q?("le "+quante+" cose trovate con «"+cestQ+"»")
      :(tipo?("tutte le "+quante+" «"+tipo+"»"):("tutte le "+quante+" cose del cestino"
        +(cestVista!=="tutti"?" di questo reparto":"")));
    const _conFatt=cestCache.some(function(x){return x.tab==="gest_fatture"
      &&(!q||(x.nome+" "+x.tipo).toLowerCase().includes(q))&&(!tipo||x.tipo===tipo);});
    if(!(await gconfirm("Eliminare per sempre "+cosa+"?"
      +(_conFatt?"\n\nLe fatture già emesse restano nel cestino (sono documenti fiscali).":"")
      +"\n\nQuesta volta spariscono davvero e non si recuperano più.")))return;
    const scelta=function(){return cestCache.filter(function(x){
      return (!q||(x.nome+" "+x.tipo).toLowerCase().includes(q))&&(!tipo||x.tipo===tipo);});};
    cestEliminaGiri(scelta,quante,!!q);
  }
  /* una riga, senza domande: 'ok' | 'fiscale' | 'vivi' | 'errore' */
  async function cestUnoSilenzioso(x){
    let r=null;
    try{ r=await sb.rpc("gest_cestino_elimina",{p_tabella:x.tab,p_id:x.id,p_conferma:true}); }
    catch(e){ r={error:e}; }
    if(r&&r.error){
      const m=String((r.error.code||"")+" "+(r.error.message||r.error));
      /* gia' andata via insieme al padre */
      if(/non e'? ?nel cestino|non è nel cestino/i.test(m))return "ok";
      /* le tabelle che la funzione non tratta (es. promemoria): solo le foglie,
         con la stessa strada di cestDefinitivoFoglia */
      if(x.foglia&&/PGRST202|Could not find the function|schema cache|non ammessa/i.test(m)){
        const d=await sb.raw(x.tab).delete().eq("id",x.id).eq("user_id",sbUid).select("id");
        if(d.error)return "errore";
        if(d.data&&d.data.length)await cestPulisciFile(x);
        return "ok";
      }
      return "errore";
    }
    const f=r&&r.data;
    if(!f)return "errore";
    if(f.ok===false)return f.fiscale?"fiscale":"vivi";
    await cestPulisciFile(x,f.file);
    return "ok";
  }
  async function cestEliminaGiri(sceltaFn,previsto,unGiroSolo){
    if(!sbUid){toast("Devi essere loggato");return;}
    cestCzStile();
    let fatti=0, fisc=0, vivi=0, err=0, stop=false;
    const saltati=new Set();
    const ov=document.createElement("div");ov.id="cz-ov";
    ov.innerHTML='<div class="cz-car" role="status" aria-live="polite"><p class="cz-t">Sto eliminando…</p>'
      +'<p class="cz-n">0 di '+previsto+'</p><div class="cz-bar"><i></i></div>'
      +'<button type="button">Ferma</button></div>';
    document.body.appendChild(ov);
    ov.querySelector("button").onclick=function(){stop=true;this.disabled=true;this.textContent="Mi fermo…";};
    const segna=function(){
      const fatto=fatti+fisc+vivi+err;
      ov.querySelector(".cz-n").textContent=fatti+" eliminate di "+previsto;
      ov.querySelector(".cz-bar i").style.width=Math.min(100,Math.round(fatto*100/Math.max(1,previsto)))+"%";
    };
    const fai=async function(x){
      if(stop)return 0;
      const e=await cestUnoSilenzioso(x);
      if(e==="ok"){fatti++;segna();return 1;}
      saltati.add(cestCzChiave(x));
      if(e==="fiscale")fisc++;else if(e==="vivi")vivi++;else err++;
      segna();return 0;
    };
    try{
      for(let giro=0;giro<60&&!stop;giro++){
        const lista=sceltaFn().filter(function(x){return !saltati.has(cestCzChiave(x));});
        if(!lista.length)break;
        let nelGiro=0;
        const foglie=lista.filter(function(x){return x.foglia;});
        const altre=lista.filter(function(x){return !x.foglia;});
        for(let k=0;k<foglie.length&&!stop;k+=6){
          const pezzo=await Promise.all(foglie.slice(k,k+6).map(fai));
          nelGiro+=pezzo.reduce(function(a,b){return a+b;},0);
        }
        for(let k=0;k<altre.length&&!stop;k++)nelGiro+=await fai(altre[k]);
        if(unGiroSolo||!nelGiro)break;
        await renderCestino();          /* ricarica: ne arrivano altre 200 per tipo */
      }
    }finally{
      ov.remove();
      cestScegli=false;cestScelti.clear();
      _cestRicontaPallino();
      await renderCestino();
      rinfresca("riepilogo","lavori","clienti","preventivi","fatture","scadenzario","mezzi","squadra","fornitori","galleria","report","carte","crediti","calendario","computi","sal");
    }
    const resto=[];
    if(fisc)resto.push(fisc+(fisc===1?" fattura già emessa: è":" fatture già emesse: sono")+" un documento fiscale, resta nel cestino.");
    if(vivi)resto.push(vivi+(vivi===1?" cosa ha":" cose hanno")+" ancora dei pezzi collegati fuori dal cestino: per quelle usa «Elimina per sempre» sulla riga, ti dice cosa manca.");
    if(err)resto.push(err+(err===1?" non è andata":" non sono andate")+" per un errore: riprova fra un attimo.");
    if(stop)resto.unshift("Ti sei fermato a metà.");
    toast(fatti?("Eliminate per sempre: "+fatti):"Non ho eliminato niente");
    if(resto.length)tiAvviso("Eliminate per sempre: "+fatti+".\n\n"+resto.join("\n\n"));
  }

  function cestRiga(tab,id){
    return sb.raw(tab).update({eliminato_il:null}).eq("id",id).eq("user_id",sbUid).select("id");
  }
  /* rimette a posto i figli buttati via nello stesso momento del padre.
     Torna quanti ne ha tirati su. Non fa rumore se qualcosa va storto: il
     padre e' gia' tornato, e un figlio in meno si ripesca a mano. */
  /* 20 nov 2026 — «conta» (facoltativo) raccoglie QUANTI figli per tipo sono
     tornati, cosi' il messaggio dice «2 scadenze» invece di «2 cose». */
  async function cestFigli(tab,id,quando,conta){
    const regole=CEST_FIGLI[tab];
    if(!regole||!quando)return 0;
    const t=new Date(quando).getTime();
    if(!isFinite(t))return 0;
    const da=new Date(t-CEST_FINESTRA).toISOString(), a=new Date(t+CEST_FINESTRA).toISOString();
    let n=0;
    for(const r of regole){
      try{
        const {data}=await sb.raw(r[0]).update({eliminato_il:null})
          .eq("user_id",sbUid).eq(r[1],id)
          .gte("eliminato_il",da).lte("eliminato_il",a)
          .select("id");
        const k=(data||[]).length;
        n+=k;
        if(conta&&k){ const ch=r[3]||r[0]; if(!conta[ch])conta[ch]={n:0,uno:r[2]||"cosa",tanti:r[3]||"cose"}; conta[ch].n+=k; }
      }catch(e){}
    }
    return n;
  }
  /* «2 scadenze e 1 fattura» — per lo studio il lavoro e' la pratica */
  function cestContaTesto(conta){
    const pro=ruoloUtente==='professionista';
    return Object.keys(conta).map(function(ch){
      const c=conta[ch]; let uno=c.uno, tanti=c.tanti;
      if(pro&&uno==="lavoro"){uno="pratica";tanti="pratiche";}
      return c.n+" "+(c.n===1?uno:tanti);
    }).join(", ").replace(/, ([^,]*)$/," e $1");
  }
  async function cestRipristina(i){
    const x=cestCache[+i];if(!x)return;
    if(!sbUid){toast("Devi essere loggato");return;}

    /* I padri sono ancora nel cestino? Allora rimettere a posto solo questa
       non serve: torna su ma non si vede (o si vede «nel cestino»).
       Si chiede una volta sola per tutti. */
    const daTirareSu=[];
    for(const pa of (x.padri||[])){
      try{
        const {data:pd}=await sb.raw(pa.tab).select("*")
          .eq("id",pa.id).eq("user_id",sbUid).limit(1);
        const p=(pd||[])[0];
        if(p&&p.eliminato_il)daTirareSu.push({pa:pa,p:p,
          nome:String(p.nome||p.descrizione||p.titolo||"").trim().slice(0,60)});
      }catch(e){}
    }
    if(daTirareSu.length){
      /* 19 nov 2026 (voce Pratiche) — per lo studio il «lavoro» e' la pratica (femminile) */
      const _praP=d=>ruoloUtente==='professionista'&&d.pa.lab==="lavoro";
      /* 20 nov 2026 — anche «la persona» e' femminile */
      const _femP=d=>_praP(d)||d.pa.lab==="persona";
      /* 24 nov 2026 — allo studio il mezzo e' «lo strumento» */
      const _strP=d=>ruoloUtente==='professionista'&&d.pa.lab==="mezzo";
      const el=daTirareSu.map(function(d){return "\u2022 "+(_praP(d)?"la pratica":(_strP(d)?"lo strumento":(_femP(d)?"la ":"il ")+d.pa.lab))+(d.nome?" «"+d.nome+"»":"");}).join("\n");
      const uno=daTirareSu.length===1, fem=uno&&_femP(daTirareSu[0]);
      if(!(await gconfirm("È ancora nel cestino:\n"+el+"\n\n"
        +"Se rimetto a posto solo questa, non "+(uno?(fem?"la":"lo"):"li")+" ritrovi.\n\n"
        +"Rimetto a posto anche "+(uno?(fem?"lei":"lui"):"loro")+"?")))daTirareSu.length=0;
    }

    let extra=0; const _conta={};
    for(const d of daTirareSu){
      /* la data si legge PRIMA di rimettere a posto il padre: e' quella che dice
         "questi figli sono stati buttati via insieme a lui". */
      const quandoPadre=d.p.eliminato_il;
      const rp=await cestRiga(d.pa.tab,d.p.id);
      if(rp&&rp.error){toast("Errore: "+rp.error.message);return;}
      extra+=1+await cestFigli(d.pa.tab,d.p.id,quandoPadre,_conta);
    }

    const {data,error}=await cestRiga(x.tab,x.id);
    if(error){toast("Errore: "+error.message);return;}
    if(!data||!data.length){toast("Non ripristinato: nessuna riga trovata");return;}
    extra+=await cestFigli(x.tab,x.id,x.quando,_conta);

    /* 26 nov 2026 — una giornata (o le sue ore, o il lavoro) torna dal Cestino:
       le ore della persona in quel giorno si ridividono (4 + 8 -> 4 + 4) */
    if(["gest_rapportini","gest_ore","gest_lavori"].indexOf(x.tab)>=0&&typeof window.giorRidividi==="function"){
      try{
        const col=x.tab==="gest_ore"?"id":(x.tab==="gest_rapportini"?"rapportino_id":"lavoro_id");
        const ro=await sb.from("gest_ore").select("operatore_id,data").eq("user_id",sbUid).eq(col,x.id).is("eliminato_il",null);
        const visti={};
        for(const o of ((!ro.error&&ro.data)||[])){ const k=o.operatore_id+"|"+o.data; if(visti[k]||!o.operatore_id) continue; visti[k]=1; await window.giorRidividi(o.operatore_id,o.data); }
      }catch(e){}
    }

    /* ⚠️ RIMETTERE A POSTO UNA PERSONA NON LE RIDAVA IL TELEFONO — 14/8/2026.
       Eliminando una persona il gestionale le toglie l'accesso
       (gest_membri.stato = 'revocato'): giusto, se no continuerebbe a entrare
       da un elenco dove non compare più.
       Ma «Rimetti a posto» rimetteva solo eliminato_il a null. Lo stato
       restava 'revocato': la persona tornava in elenco, sembrava tutto a
       posto, e la mattina dopo dal telefono non entrava. Il messaggio diceva
       «Rimesso a posto ✔» e basta.
       Riprodotto: nessuna scrittura su gest_membri, nessun avviso.
       L'accesso NON si riaccende da soli — chi è stato eliminato può non
       doverci più entrare — ma adesso si dice, con scritto cosa fare. */
    let _avvisoAccesso="";
    if(x.tab==="gest_operatori"){
      try{
        const rm=await sb.from("gest_membri").select("stato")
          .eq("operatore_id",x.id).eq("impresa_id",sbUid).maybeSingle();
        const st=rm&&rm.data&&rm.data.stato;
        if(st==="revocato"){
          _avvisoAccesso=" — ma dal telefono NON entra: quando l'hai eliminata "
            +"le è stato tolto l'accesso. In "+(ruoloUtente==='professionista'?"Collaboratori":"Squadra")+", sulla sua scheda, premi «Nuovo invito».";
        }
      }catch(e){}
    }

    /* 20 nov 2026 — una persona tornata su: la memoria delle persone
       (dipCache) va riletta PRIMA, se no lo Scadenzario dice «(persona non
       più in squadra)» accanto alle sue scadenze appena tornate */
    if(x.tab==="gest_operatori"&&typeof renderDip==="function"){ try{ await renderDip(); }catch(e){} }
    /* rimesso a posto un reparto o una pratica cambia mezzo gestionale:
       si ridisegna tutto invece di indovinare cosa è cambiato */
    _cestRicontaPallino();
    renderCestino();
    /* 20 nov 2026 (collaudo Agenda) — mancava «agenda»: rimessa a posto una
       persona, l'Agenda la diceva ancora «(nel cestino)» */
    /* 20 nov 2026 (collaudo SAL dello studio) — anche «computi» e «sal»:
       rimesso a posto un SAL, l'elenco degli Stati di avanzamento restava vecchio */
    rinfresca("riepilogo","lavori","clienti","preventivi","fatture","scadenzario","mezzi","squadra","agenda","fornitori","galleria","report","carte","crediti","calendario","computi","sal");
    if(x.tab==="gest_op_preventivi"&&typeof gpBanner==="function")try{gpBanner();}catch(e){}
    if(x.tab==="gest_mestieri"||daTirareSu.some(function(d){return d.pa.tab==="gest_mestieri";}))renderLanding();
    /* 19 nov 2026 — il lavoro o il cliente tornati su insieme NON «ci stavano
       dentro»: si dicono per nome; le cose dentro si contano a parte */
    const _proC=ruoloUtente==='professionista';
    /* 20 nov 2026 (collaudo Strumenti) — il messaggio non diceva COSA era
       tornato: «Rimesso a posto ✔ — e con lui anche altre 2 cose…». Adesso
       il nome fra «» e i figli contati per tipo («e con lui 2 scadenze»). */
    const _insieme=daTirareSu.map(function(d){
      const art=(_proC&&d.pa.lab==="lavoro")?"alla pratica":(d.pa.lab==="persona"?"alla persona":((_proC&&d.pa.lab==="mezzo")?"allo strumento":"al "+d.pa.lab));
      return art+(d.nome?" «"+d.nome+"»":"");
    });
    /* 19 nov 2026 (voce Pratiche) — la pratica e' femminile */
    /* 20 nov 2026 — e la persona («Persona messa nel Cestino») */
    /* 24 nov 2026 (collaudo Galleria) — anche la foto: «Rimesso a posto «Foto …»» */
    const _fem=(_proC&&x.tab==="gest_lavori")||x.tab==="gest_operatori"||(x.tab==="gest_foto"&&String(x.sotto||"")!=="documento"&&String(x.sotto||"")!=="doc_azienda"), _lui=_fem?"lei":"lui";
    const _figli=cestContaTesto(_conta);
    toast((_fem?"Rimessa a posto":"Rimesso a posto")+(x.nome&&x.nome!=="(senza nome)"?" «"+x.nome+"»":"")+" ✔"
      +(_insieme.length?" — insieme "+_insieme.join(" e "):"")
      +(_figli?" — e con "+(_insieme.length?"loro":_lui)+" "+_figli:"")
      +_avvisoAccesso);
  }

  /* ===== 9 agosto 2026 — ELIMINA PER SEMPRE, VERSIONE SICURA =====
     Prima il pulsante c'era solo sulle cose senza figli, perche' cancellare
     davvero una pratica o un reparto fa scattare le cancellazioni a catena del
     database e si porta via anche roba VIVA, mai finita nel cestino.
     Adesso c'e' su tutto, ma non decide il gestionale: decide Postgres.
     La funzione gest_cestino_elimina (sql/gest-cestino-elimina.sql) legge dal
     catalogo del database chi dipende da chi — quindi non le sfugge nemmeno una
     tabella aggiunta domani — scende lungo tutta la catena e si RIFIUTA di
     cancellare se trova anche una sola riga non ancora nel cestino.
     Il controllo lo rifa' anche al momento della conferma: fra l'anteprima e
     l'ok l'utente potrebbe aver ripristinato qualcosa in un'altra scheda. */
  const CEST_NOMI={
    gest_lavori:"pratiche/lavori", gest_clienti:"clienti", gest_preventivi:"preventivi",
    gest_fatture:"fatture", gest_scadenze:"scadenze", gest_mestieri:"reparti",
    gest_mezzi:"mezzi e attrezzature", gest_operatori:"persone", gest_carte:"carte aziendali",
    gest_fornitori:"fornitori", gest_fatture_fornitori:"fatture fornitori",
    gest_spese:"spese", gest_ore:"ore lavorate", gest_crediti:"crediti formativi",
    gest_computi:"computi", gest_computo_capitoli:"capitoli del computo",
    gest_computo_voci:"voci del computo", gest_computo_misure:"misure del computo",
    gest_prezzi_propri:"voci del tuo elenco prezzi",
    gest_rapportini:"giornate",   /* 24 nov 2026: si chiamano «Giornate» nel menu */
    gest_foto:"foto e documenti", gest_video:"video", gest_note:"note", gest_compiti:"lavori da fare", gest_materiale_manca:"materiale che manca",
    gest_fattura_righe:"righe della fattura", gest_preventivo_righe:"righe del preventivo",
    gest_fattura_lavori:"collegamenti fattura-lavoro", gest_lavoro_mezzi:"mezzi usati",
    gest_carte_movimenti:"movimenti della carta", gest_rifornimenti:"rifornimenti",
    /* 13 nov 2026 (quarto giro) — tre nomi di tabella uscivano a schermo */
    gest_sal:"stati di avanzamento", gest_sal_righe:"righe dello stato di avanzamento",
    gest_preventivi_link:"link mandati al cliente", gest_analisi_righe:"righe dell'analisi dei prezzi",
    gest_op_preventivi:"preventivi dell'operaio",
    /* 24 nov 2026 — uscivano come «altre cose collegate» */
    gest_operatore_documenti:"documenti della persona", gest_pagamenti:"pagamenti registrati",
    gest_acquisti:"acquisti"
  };
  /* 24 nov 2026 — i pezzi che «Elimina per sempre» si porta via con una domanda sola */
  const CEST_PEZZI={
    gest_fornitori:{col:"fornitore_id",tab:["gest_foto","gest_fatture_fornitori"]},
    gest_computi:  {col:"computo_id",  tab:["gest_sal"]}
  };
  function cestElenco(v){
    /* 11 nov 2026 — «1 righe della fattura»: con 1 si usa il singolare */
    const UNO={gest_fattura_righe:"riga della fattura",gest_preventivo_righe:"riga del preventivo",
      gest_lavori:"lavoro/pratica",gest_clienti:"cliente",gest_preventivi:"preventivo",gest_fatture:"fattura",
      gest_scadenze:"scadenza",gest_mestieri:"reparto",gest_mezzi:"mezzo o attrezzatura",gest_operatori:"persona",
      gest_carte:"carta aziendale",gest_fornitori:"fornitore",gest_fatture_fornitori:"fattura fornitore",
      gest_spese:"spesa",gest_ore:"ora lavorata",gest_crediti:"credito formativo",gest_computi:"computo",
      gest_computo_capitoli:"capitolo del computo",gest_computo_voci:"voce del computo",
      gest_computo_misure:"misura del computo",gest_prezzi_propri:"voce del tuo elenco prezzi",
      gest_rapportini:"giornata",gest_operatore_documenti:"documento della persona",gest_pagamenti:"pagamento registrato",gest_acquisti:"acquisto",gest_foto:"foto o documento",gest_video:"video",gest_note:"nota",gest_compiti:"lavoro da fare",gest_materiale_manca:"materiale che manca",
      gest_fattura_lavori:"collegamento fattura-lavoro",gest_lavoro_mezzi:"mezzo usato",
      gest_carte_movimenti:"movimento della carta",gest_rifornimenti:"rifornimento",
      gest_sal:"stato di avanzamento",gest_sal_righe:"riga dello stato di avanzamento",
      gest_preventivi_link:"link mandato al cliente",gest_analisi_righe:"riga dell'analisi dei prezzi"};
    /* 24 nov 2026 — allo studio niente parole da cantiere */
    const PRO=(typeof ruoloUtente!=="undefined"&&ruoloUtente==="professionista")?{
      gest_lavori:["pratica","pratiche"], gest_mezzi:["strumento","strumenti"],
      gest_operatori:["collaboratore","collaboratori"], gest_lavoro_mezzi:["strumento usato","strumenti usati"],
      gest_operatore_documenti:["documento del collaboratore","documenti del collaboratore"]}:{};
    return (v||[]).map(function(x){const p=PRO[x.tabella];return "\u2022 "+x.n+" "+((p&&p[+x.n===1?0:1])||(+x.n===1&&UNO[x.tabella])||CEST_NOMI[x.tabella]||(+x.n===1?"altra cosa collegata":"altre cose collegate"));}).join("\n");
  }

  /* 14 nov 2026 (quinto giro, n. 12) — «Fattura … eliminato oggi»: la parola
     segue la cosa (una fattura e' eliminata, le ore sono eliminate). */
  function cestEliminato(x){
    const t=String((x&&x.tab)||""), n=String((x&&x.nome)||"");
    if(t==="gest_ore") return "eliminate";
    /* 15 nov 2026 (sesto giro, n. 6) — una foto e' «eliminata» (anche la foto di
       una fattura); solo il documento resta «eliminato». Il nome del file non
       comincia quasi mai con «Foto»: si guarda la tabella. */
    if(t==="gest_foto") return /^(documento|doc_azienda)$/.test(String((x&&x.sotto)||""))?"eliminato":"eliminata";
    if(/^(gest_fatture|gest_scadenze|gest_ricevute_pagamento|gest_operatori|gest_carte|gest_fatture_fornitori|gest_spese|gest_prezzi_propri|gest_note)$/.test(t)) return "eliminata";
    if(t==="gest_lavori"&&typeof ruoloUtente!=="undefined"&&ruoloUtente==="professionista") return "eliminata";
    if(/^(Nota|Fattura|Ricevuta|Foto|Pratica)\b/i.test(n)) return "eliminata";
    return "eliminato";
  }
  /* ⛔ 14 nov 2026 (sera) — «_x»: al secondo giro la cosa da eliminare si passa
     LEI, non il suo posto nell'elenco. Buttando ore, spese e rapportino il
     Cestino si ridisegna e l'elenco cambia ordine: col solo numero «i» al
     secondo giro si eliminava PER SEMPRE la cosa finita in quel posto (una
     riga di ore al posto del lavoro). Trovato nella prova sul sito vero: il
     banco col database finto non ridisegnava e non lo vedeva. */
  async function cestDefinitivo(i,_secondoGiro,_x){
    const x=_x||cestCache[+i];if(!x)return;
    if(!sbUid){toast("Devi essere loggato");return;}

    /* primo giro: non cancella niente, chiede solo cosa succederebbe */
    const {data:prova,error:eProva}=await sb.rpc("gest_cestino_elimina",
      {p_tabella:x.tab,p_id:x.id,p_conferma:false});

    if(eProva||!prova){
      /* Si ripiega sulla vecchia strada SOLO se la funzione non esiste ancora
         (PGRST202 = "function not found"). Se invece il database ha risposto
         con un errore vero, ripiegare vorrebbe dire cancellare aggirando il
         controllo: meglio fermarsi e far vedere l'errore. */
      const m=(eProva&&(eProva.code||"")+" "+(eProva.message||""))||"";
      const nonEsiste=/PGRST202|Could not find the function|schema cache/i.test(m);
      if(!nonEsiste&&eProva){toast("Errore: "+(eProva.message||"il database non risponde"));return;}
      if(x.foglia)return cestDefinitivoFoglia(x);
      toast("Per eliminare per sempre questa scheda esegui sql/gest-cestino-elimina.sql su Supabase");
      return;
    }

    /* una fattura gia' emessa e' un documento fiscale: nel cestino ci resta,
       cancellata per sempre no. Il rifiuto arriva dal database.
       10 agosto 2026 \u2014 il rifiuto arriva anche quando la fattura non e' quella
       cliccata ma sta PIU' SOTTO nella catena (svuotando un reparto se ne
       andrebbe con lui). In quel caso "Questa e' la fattura numero 7" non si
       capisce: si dice quale scheda si stava svuotando e cosa c'e' dentro.
       Il campo "fiscali" (elenco) arriva dalla versione corretta della funzione;
       se il database ha ancora quella vecchia c'e' solo "fiscale" e si usa quello. */
    if(prova.ok===false && prova.fiscale){
      const _num=(prova.fiscali&&prova.fiscali.length?prova.fiscali:[prova.fiscale]);
      const _elenco=_num.map(function(n){return "n. "+n;}).join(", ");
      const _diretta=(x.tab==="gest_fatture");
      tiAvviso((_diretta
          ? "Questa \u00e8 la fattura "+_elenco+": \u00e8 un documento fiscale.\n\n"
          : "Dentro \u00ab"+x.nome+"\u00bb c'\u00e8 una fattura gi\u00e0 emessa ("+_elenco+"), "
            +"che \u00e8 un documento fiscale.\n\n")
        +"Pu\u00f2 restare nel cestino quanto vuoi, ma non la cancello per sempre: "
        +"resterebbe un buco nella numerazione senza pi\u00f9 il documento a spiegare cos'era, "
        +"e i buchi il commercialista li vede.\n\n"
        +"Se \u00e8 sbagliata, la strada giusta \u00e8 la nota di credito.");
      return;
    }
    /* 13 nov 2026 (quarto giro) — UN LAVORO CON ORE E SPESE. Prima rifiutava:
       bisognava rimetterlo a posto e buttare ore e spese una per una. Le ore
       e le spese sono pezzi del lavoro: si chiede una volta sola, col conto
       di cosa se ne va, e se dice Sì si buttano insieme. Solo per ore e
       spese: se c'e' collegato altro (una fattura, un preventivo) resta il
       rifiuto di prima. */
    /* 24 nov 2026 (collaudo Cestino dello studio) — la stessa strada anche per
       il FORNITORE (i suoi documenti e le sue fatture) e per il COMPUTO (i
       suoi SAL). Prima: fornitore con un documento o computo con un SAL gia'
       nel Cestino = «Non posso eliminare», e quei pezzi non si vedevano da
       nessuna parte. Vicolo cieco. */
    const _pz=CEST_PEZZI[x.tab];
    if(prova.ok===false && !_secondoGiro && _pz && x.tab!=="gest_lavori" && (prova.vivi||[]).length
       && prova.vivi.every(function(v){return _pz.tab.indexOf(v.tabella)>=0;})){
      if(!(await gconfirm("Eliminare \u00ab"+x.nome+"\u00bb per sempre?\n\nHa ancora dentro:\n"
        +cestElenco(prova.vivi)+"\n\n"
        +(prova.vivi.reduce(function(a,v){return a+(+v.n||0);},0)===1?"Se ne va anche quella.":"Se ne vanno anche loro.")
        +" Questa volta sparisce davvero e non si recupera pi\u00f9.")))return;
      for(const v of prova.vivi){
        const r=await sb.from(v.tabella).delete().eq("user_id",sbUid).eq(_pz.col,x.id).select("id");
        if(r.error){toast("Non eliminato: "+r.error.message);return;}
      }
      return cestDefinitivo(i,true,x);
    }
    if(prova.ok===false && !_secondoGiro && x.tab==="gest_lavori" && (prova.vivi||[]).length
       /* 14 nov 2026 (quinto giro, n. 3) — anche il RAPPORTINO e' un pezzo del
          lavoro: prima un lavoro con un rapportino non si eliminava (e dal
          Cestino il rapportino non si poteva nemmeno buttare). Stessa strada,
          UNA domanda sola che dice cosa se ne va. */
       /* 19 nov 2026 — anche foto e video del lavoro: prima bisognava andarli a
          cercare in Galleria uno per uno. I file se ne vanno col secondo giro. */
       && prova.vivi.every(function(v){return ["gest_ore","gest_spese","gest_rapportini","gest_foto","gest_video","gest_compiti","gest_materiale_manca"].indexOf(v.tabella)>=0;})){
      if(!(await gconfirm("Eliminare \u00ab"+x.nome+"\u00bb per sempre?\n\nHa ancora dentro:\n"
        +cestElenco(prova.vivi)+"\n\n"
        /* 19 nov 2026 — con una cosa sola «Se ne vanno anche loro» stonava */
        +(prova.vivi.reduce(function(a,v){return a+(+v.n||0);},0)===1?"Se ne va anche quella.":"Se ne vanno anche loro.")
        +" Questa volta sparisce davvero e non si recupera pi\u00f9.")))return;
      for(const v of prova.vivi){
        const r=await sb.from(v.tabella).delete().eq("user_id",sbUid).eq("lavoro_id",x.id).select("id");
        if(r.error){toast("Non eliminato: "+r.error.message);return;}
      }
      return cestDefinitivo(i,true,x);
    }
    if(prova.ok===false){
      tiAvviso("Non posso eliminare \u00ab"+x.nome+"\u00bb per sempre.\n\n"
        +"Ci sono ancora collegate delle cose che NON sono nel cestino:\n"
        +cestElenco(prova.vivi)
        +"\n\nSe la cancellassi adesso sparirebbero anche loro. Mettile prima nel cestino, poi riprova.");
      return;
    }

    const insieme=(prova.anteprima||[]).length
      ? "\n\nInsieme se ne va anche (\u00e8 gi\u00e0 tutto nel cestino):\n"+cestElenco(prova.anteprima)
      : "";
    /* le righe che sopravvivono ma perdono il riferimento: non bloccano, ma
       l'utente deve saperlo prima, non scoprirlo dopo su una fattura senza cliente */
    const scoll=(prova.scollegate||[]).length
      ? "\n\nQueste restano ma perdono il collegamento:\n"+cestElenco(prova.scollegate)
      : "";
    if(!_secondoGiro&&!(await gconfirm("Eliminare \u00ab"+x.nome+"\u00bb per sempre?"+insieme+scoll
        +"\n\nQuesta volta sparisce davvero e non si recupera pi\u00f9.")))return;

    const {data:fatto,error}=await sb.rpc("gest_cestino_elimina",
      {p_tabella:x.tab,p_id:x.id,p_conferma:true});
    if(error){toast("Errore: "+error.message);return;}
    if(!fatto||fatto.ok===false){
      toast("Non eliminato: nel frattempo qualcosa \u00e8 tornato attivo");
      _cestRicontaPallino();
      renderCestino();return;
    }
    await cestPulisciFile(x, fatto.file);
    _cestRicontaPallino();
    renderCestino();
    rinfresca("riepilogo","lavori","clienti","preventivi","fatture","scadenzario","mezzi","squadra","fornitori","galleria","report","carte","crediti","calendario","computi","sal");
    toast(_cestFem(x)?"Eliminata per sempre":"Eliminato per sempre");   /* 27 nov sera: «Foto … Eliminato» */
  }

  /* il file nello storage se ne va solo adesso, non prima: e' l'unico momento
     in cui siamo sicuri che nessuno lo vuole piu' indietro */
  async function cestPulisciFile(x, elenco){
    /* 9 agosto 2026 — prima si cancellava solo il file della riga cliccata.
       Eliminando un padre, le foto dei figli sparivano dal database ma i file
       restavano nel bucket per sempre, senza piu' nessuna riga che li nominasse:
       spazio occupato e foto di cantiere non piu' cancellabili da nessuna
       schermata. Adesso la funzione del database restituisce anche i percorsi. */
    const perBucket={};
    const metti=(tab,path)=>{
      if(!path)return;
      const b=(tab==="gest_video")?"gestionale-video":"gestionale-foto";
      (perBucket[b]=perBucket[b]||[]).push(path);
    };
    metti(x.tab,x.path);
    /* 22 dic 2026 — le foto di un mezzo stanno in <io>/mezzi/<mezzo>/<chi>/ */
    if(x.tab==="gest_mezzi"&&x.id){
      try{
        const st=sb.storage.from("gestionale-foto"), base=sbUid+"/mezzi/"+x.id;
        const {data:cart}=await st.list(base,{limit:200});
        for(const d of (cart||[])){ const {data:ff}=await st.list(base+"/"+d.name,{limit:1000}); (ff||[]).forEach(f=>{if(f.id)metti("gest_foto",base+"/"+d.name+"/"+f.name);}); }
      }catch(e){}
    }
    (x.files||[]).forEach(function(p){metti(x.tab,p);});
    (elenco||[]).forEach(r=>metti(r.tabella,r.path));
    for(const b in perBucket){
      try{ await sb.storage.from(b).remove(perBucket[b]); }catch(e){}
    }
  }

  /* via di riserva: vale solo finche' non e' stato eseguito
     sql/gest-cestino-elimina.sql, e solo sulle cose senza figli */
  /* 27 nov 2026 (sera) — stessa regola del femminile di «Rimessa a posto» */
  function _cestFem(x){
    const pro=typeof ruoloUtente!=="undefined"&&ruoloUtente==="professionista";
    return !!x&&((pro&&x.tab==="gest_lavori")||x.tab==="gest_operatori"||(x.tab==="gest_foto"&&String(x.sotto||"")!=="documento"&&String(x.sotto||"")!=="doc_azienda"));
  }
  async function cestDefinitivoFoglia(x){
    if(!(await gconfirm("Eliminare \u00ab"+x.nome+"\u00bb per sempre?\n\nQuesta volta sparisce davvero e non si recupera pi\u00f9.")))return;
    const {data,error}=await sb.raw(x.tab).delete().eq("id",x.id).eq("user_id",sbUid).select("id");
    if(error){toast("Errore: "+error.message);return;}
    if(!data||!data.length){toast("Non eliminato: nessuna riga trovata");return;}
    await cestPulisciFile(x);
    _cestRicontaPallino();
    renderCestino();
    rinfresca("riepilogo","lavori","clienti","preventivi","fatture","scadenzario","mezzi","squadra","fornitori","galleria","report","carte","crediti","calendario","computi","sal");
    toast(_cestFem(x)?"Eliminata per sempre":"Eliminato per sempre");   /* 27 nov sera: «Foto … Eliminato» */
  }



  /* ---- REPORT & STATISTICHE ---- */

  async function saveComputo(id){
    if(!sbUid){toast("Devi essere loggato");return;}
    const titolo=($("#co-tit")&&$("#co-tit").value||"").trim();
    if(!titolo){toast("Scrivi almeno il titolo del computo");return;}
    /* rete di sicurezza: qualunque numero di questo modulo si legge con la
       regola italiana (12,5 = 12.5) e non finisce MAI nel database come NaN */
    const num=(x)=>{const v=String(($(x)&&$(x).value)||"").trim();
      if(v==="")return null;const n=_numeroIt(v);return (n==null||!isFinite(n))?null:n;};
    const txt=(x)=>{const v=String(($(x)&&$(x).value)||"").trim();return v===""?null:v;};
    /* ⚠️ LO SCONTO FUORI SCALA — 14 agosto 2026.
       Il campo accettava qualsiasi numero. Provato: 150 dava un totale di
       −500 € (i soldi glieli daresti tu al cliente), −10 faceva SALIRE il
       conto del 10% chiamandolo «ribasso». Nessun avviso, e sul PDF usciva
       stampato «Ribasso -10,00%».
       Qui si dice e si ferma, prima che finisca nel database. Nel conto c'e'
       anche il paracadute (compRiepilogoDa), per i numeri gia' scritti. */
    const _rib=num("#co-rib");
    if(_rib!=null&&(_rib<0||_rib>100)){
      toast(_rib<0
        ? "Il ribasso non può essere negativo: sarebbe un aumento, non uno sconto. Scrivi un numero fra 0 e 100."
        : "Il ribasso non può superare il 100%: il totale verrebbe negativo. Scrivi un numero fra 0 e 100.");
      const _e=$("#co-rib"); if(_e){_e.focus();_e.select&&_e.select();}
      return;
    }
    const row={
      user_id:sbUid, mestiere_id:curMestiere(),
      titolo:titolo,
      numero:txt("#co-num"),
      oggetto:txt("#co-ogg"),
      luogo:txt("#co-luogo"),
      data:($("#co-data")&&$("#co-data").value)||todayStr(),
      cliente_id:($("#co-cli")&&$("#co-cli").value)||null,
      lavoro_id:($("#co-lav")&&$("#co-lav").value)||null,
      tipo:segVal("co-tipo")||"privato",
      stato:segVal("co-stato")||"bozza",
      /* dalla tendina esce il nome esatto della tariffa; con «lo scrivo io»
         valgono i due campi di testo, come prima */
      prezzario:(function(){const e=$("#co-prz-sel");
        if(e&&e.value&&e.value!=="__mio__")return e.value;
        if(e&&e.value==="")return null;
        return txt("#co-prz");})(),
      /* l'anno vale SOLO con «lo scrivo io»: scegliendo una tariffa dalla
         tendina l'anno sta gia' nel suo nome, e con «non lo dico» non c'e'
         niente da datare. Senza questo, dicendo "non lo dico" restava
         appiccicato l'anno di prima. */
      prezzario_anno:(function(){const e=$("#co-prz-sel");
        if(e&&e.value!=="__mio__")return null;
        return num("#co-prz-anno");})(),
      ribasso_perc:_rib,
      note:txt("#co-note"),
      /* la data di partenza del cantiere: il resto del cronoprogramma
         (le durate) sta sui capitoli e si salva dalla pagina 6 */
      data_inizio:($("#co-inizio")?(($("#co-inizio").value||"")||null):undefined),
      /* il quadro economico si scrive ANCHE se adesso il computo è privato:
         chi passa da pubblico a privato per due minuti non deve ritrovarsi il
         lavoro di mezz'ora buttato via. È la stessa scelta degli oneri della
         sicurezza, che restano scritti nelle voci e semplicemente non contano. */
      quadro_economico:($("#co-qe-righe")?qeLetto():undefined)
    };
    if(row.quadro_economico===undefined)delete row.quadro_economico;
    if(row.data_inizio===undefined)delete row.data_inizio;
    let res;
    const _scrivi=async function(r){
      return id ? await sb.from("gest_computi").update(r).eq("id",id).eq("user_id",sbUid).select("id")
                : await sb.from("gest_computi").insert(r).select("id");
    };
    res=await _scrivi(row);
    /* ⚠️ la colonna può non esserci ancora (sql/gest-computo-quadro.sql): il
       computo si salva lo stesso, senza il quadro economico, e si dice. Senza
       questo ripiego un aggiornamento non eseguito bloccava il Salva di TUTTI
       i computi, anche di chi il quadro economico non lo usa. */
    let qePerso=false;
    if(res.error&&"quadro_economico" in row
       &&/quadro_economico/i.test(String(res.error.message||"")+" "+String(res.error.code||""))){
      const senza=Object.assign({},row); delete senza.quadro_economico;
      res=await _scrivi(senza);
      if(!res.error)qePerso=true;
    }
    /* ⚠️ stesso ripiego per la data di inizio del cronoprogramma
       (sql/gest-computo-cronoprogramma.sql): finche' quell'aggiornamento
       non e' stato eseguito, il computo si salva lo stesso. Senza questo,
       un solo file SQL non eseguito bloccherebbe il Salva di TUTTI i
       computi — anche di chi il cronoprogramma non lo usa. */
    let crPerso=false;
    if(res.error&&"data_inizio" in row
       &&/data_inizio/i.test(String(res.error.message||"")+" "+String(res.error.code||""))){
      const senza=Object.assign({},row); delete senza.data_inizio;
      res=await _scrivi(senza);
      if(!res.error)crPerso=true;
    }
    if(res.error){
      toast(_compManca(res.error)
        ? ("Prima serve l'aggiornamento del database: "+COMP_SQL_TESTO)
        : "Errore: "+res.error.message);
      return;
    }
    if(!res.data||!res.data.length){toast("Non salvato: nessuna riga scritta. Riprova.");return;}
    /* ⚠️ 20 agosto 2026 — DOPO «Crea computo» LA FINESTRA SI RIAPRE.
       Prima si chiudeva: restavi davanti all'elenco con una riga nuova e
       nessuna idea di cosa fare adesso. Il computo appena creato e' VUOTO —
       il passo successivo e' sempre lo stesso, mettergli dentro le
       lavorazioni — quindi ce lo si porta dentro noi, sulla pagina 1.
       Solo alla CREAZIONE (!id): su un Salva normale chiudere e' giusto. */
    if(!id&&!qePerso&&res.data[0]&&res.data[0].id){
      await renderComputi();
      rinfresca("riepilogo");
      const nuovo=(compCache||[]).find(x=>String(x.id)===String(res.data[0].id));
      if(nuovo){
        toast("Computo creato ✔ — adesso mettici le lavorazioni");
        await computoForm(nuovo);
        return;
      }
    }
    closeSheet();
    await renderComputi();
    rinfresca("riepilogo");
    toast(qePerso
      ? "Computo salvato, ma il quadro economico NO: manca l'aggiornamento del database (esegui sql/gest-computo-quadro.sql su Supabase)."
      : (crPerso
        ? "Computo salvato, ma la data di inizio NO: manca l'aggiornamento del database (esegui sql/gest-computo-cronoprogramma.sql su Supabase)."
        : (id?"Computo salvato ✔":"Computo creato ✔")));
  }

  /* ===== 11 agosto 2026 — DUPLICARE UN COMPUTO =====
     Due appartamenti uguali, la stessa palazzina con tre scale, lo stesso tipo
     di intervento su un altro edificio: senza questo si ribatte tutto da capo,
     capitolo per capitolo, lavorazione per lavorazione, misura per misura. È
     la funzione che fa la differenza fra "carino" e "me lo tengo".

     COSA SI PORTA DIETRO
     - il computo: titolo con «(copia)», oggetto, luogo, prezzario, ribasso,
       tipo (privato/pubblico) e note
     - il CLIENTE sì, la PRATICA no. Due appartamenti dello stesso condominio
       hanno lo stesso cliente ma non lo stesso lavoro: agganciare due computi
       alla stessa pratica farebbe contare due volte nel Riepilogo.
     - tutti i capitoli, con numero, titolo e ordine
     - tutte le lavorazioni, riattaccate al capitolo GIUSTO della copia (non a
       quello dell'originale: è il punto dove è più facile sbagliare)
     - le misure solo se lo chiedi

     LA COPIA NASCE SEMPRE IN BOZZA e con la data di oggi, anche se
     l'originale era definitivo: una copia appena fatta non è un documento
     chiuso, e datarla come l'originale sarebbe una bugia sul foglio.

     SE QUALCOSA VA STORTO A METÀ, la copia mezza fatta si butta via da sola:
     restare con un computo con i capitoli e senza le lavorazioni sarebbe
     peggio che non averlo copiato. */
  /* ============================================================
     20 agosto 2026 — DUPLICA, E LA VARIANTE
     ============================================================
     Sono la stessa cosa con due differenze:

     - la COPIA e' un computo che non c'entra piu' niente con l'originale
       (il secondo appartamento uguale). Chiede se copiare le misure.
     - la VARIANTE si RICORDA da dove viene (variante_di) e ogni sua riga
       si ricorda da quale riga (origine_id): e' quello che le permette di
       dire cosa e' cambiato. Le misure si copiano SEMPRE, senza chiedere:
       una variante nasce dal lavoro vero, e partire dalle quantita' a zero
       vorrebbe dire riscriverle tutte per poterne cambiare due.
     ============================================================ */
  async function compDuplica(id,variante){
    if(!sb||!sbUid){toast("Devi essere loggato");return;}
    const c=compCache.find(x=>String(x.id)===String(id));
    if(!c){toast("Computo non trovato");return;}

    /* quante misure ci sono davvero: se non ce n'è nessuna non ha senso
       chiedere se copiarle */
    const {data:vv,error:eV}=await sb.from("gest_computo_voci")
      .select("*").eq("computo_id",id).eq("user_id",sbUid).order("ordine");
    if(eV){toast("Errore: "+eV.message);return;}
    const voci=vv||[];
    const idVoci=voci.map(v=>v.id);
    let mis=[];
    if(idVoci.length){
      const {data:mm,error:eM}=await sb.from("gest_computo_misure")
        .select("*").eq("user_id",sbUid).in("voce_id",idVoci).order("ordine");
      if(eM){toast("Errore: "+eM.message);return;}
      mis=mm||[];
    }

    let conMisure=false;
    if(variante){
      /* le misure ci sono sempre: sono il punto di partenza di quello che
         cambierai. E si chiede una volta sola, con parole chiare. */
      conMisure=true;
      if(!(await gconfirm(_cpar("Faccio la variante del computo «","Faccio una copia per le modifiche del computo «")+(c.titolo||"")+"»?\n\n"
        +"Nasce una COPIA con dentro tutto: capitoli, lavorazioni, prezzi e misure. "
        +"Li cambi come sono andati davvero i lavori.\n\n"
        +"Il computo di partenza NON si tocca, e nella "+_cpar("variante","copia")+" trovi la pagina "
        +"«Cosa è cambiato» con le differenze e quanto costa in più o in meno.")))return;
    }else if(mis.length){
      conMisure=(await gconfirm("Copio anche le misure?\n\n"
        +"SÌ  → il computo nuovo arriva identico, con tutte le "+mis.length+" misure già dentro. "
        +"Serve quando il lavoro è lo stesso (il secondo appartamento uguale) e devi solo correggere quello che cambia.\n\n"
        +"NO  → arrivano capitoli, lavorazioni, prezzi e unità di misura, ma le quantità partono da zero. "
        +"Serve quando è lo stesso tipo di lavoro su un edificio diverso."));
    }else{
      if(!(await gconfirm("Faccio una copia del computo «"+(c.titolo||"")+"»?")))return;
    }

    const {data:cap,error:eC}=await sb.from("gest_computo_capitoli")
      .select("*").eq("computo_id",id).eq("user_id",sbUid).order("ordine");
    if(eC){toast("Errore: "+eC.message);return;}
    const capitoli=cap||[];

    /* 1) il computo nuovo */
    const {data:nuovo,error:e1}=await sb.from("gest_computi").insert(Object.assign({
      user_id:sbUid, mestiere_id:curMestiere(),
      cliente_id:c.cliente_id||null,
      lavoro_id:null, preventivo_id:null,   /* la pratica NON si eredita */
      numero:null,                          /* lo metti tu: non invento un numero doppio */
      data:todayStr(), stato:"bozza",
      titolo:((c.titolo||"Computo")+(variante?_cpar(" (variante)"," (modifiche)"):" (copia)")).slice(0,200),
      oggetto:c.oggetto||null, luogo:c.luogo||null, note:c.note||null,
      tipo:c.tipo||"privato",
      prezzario:c.prezzario||null, prezzario_anno:c.prezzario_anno||null,
      ribasso_perc:c.ribasso_perc!=null?c.ribasso_perc:null
    },
    /* la colonna si nomina SOLO quando serve davvero: su un database senza
       l'aggiornamento (sql/gest-computo-variante.sql) una copia normale
       continua a funzionare come prima */
    variante?{variante_di:id}:{},
    /* il quadro economico si porta dietro come il ribasso: due appartamenti
       uguali hanno le stesse spese tecniche e la stessa IVA, e riscriverle
       undici righe alla volta è esattamente quello che «Duplica» evita.
       Si nomina la colonna SOLO se c'è: su un database senza l'aggiornamento
       la riga di partenza quella chiave non ce l'ha, e la copia non si rompe. */
    ("quadro_economico" in c)?{quadro_economico:c.quadro_economico||null}:{}
    )).select("id").single();
    if(e1||!nuovo){
      toast(_compManca(e1)
        ? ("Prima serve l'aggiornamento del database: "+COMP_SQL_TESTO)
        : "Copia non riuscita: "+((e1&&e1.message)||"nessuna riga scritta"));
      return;
    }
    const nid=nuovo.id;

    /* Da qui in poi, se salta qualcosa si butta via la copia a metà.
       ⚠️ SI PASSA DALLA PORTA DI SERVIZIO (sb.raw), NON DA sb.from.
       Su gest_computi il Cestino trasforma ogni cancellazione in una data:
       con sb.from la copia mezza fatta non sparirebbe, finirebbe NEL CESTINO,
       e Alessio se la ritroverebbe lì come se l'avesse buttata lui. Qui invece
       la riga è nata due secondi fa da noi ed è incompleta: va tolta davvero,
       e i capitoli già scritti se ne vanno con lei a catena.
       Trovato provando a far guastare il database a metà copia. */
    const rinuncia=async(msg)=>{
      try{
        await (sb.raw?sb.raw("gest_computi"):sb.from("gest_computi"))
          .delete().eq("id",nid).eq("user_id",sbUid);
      }catch(_){}
      toast("Copia non riuscita: "+msg+". Non è rimasto niente a metà.");
    };

    try{
      /* 2) i capitoli, tenendo la mappa vecchio -> nuovo */
      const mappaCap={};
      if(capitoli.length){
        const {data:nc,error:e2}=await sb.from("gest_computo_capitoli").insert(
          /* 16 nov 2026 — la copia perdeva il segno «costi della sicurezza»
             del capitolo (e i giorni del cronoprogramma): nella copia quei
             costi tornavano ribassabili e il totale cambiava senza dirlo.
             Si nominano solo se la riga di partenza le ha. */
          capitoli.map(k=>Object.assign({user_id:sbUid,computo_id:nid,ordine:k.ordine,
                            numero:k.numero,titolo:k.titolo,note:k.note},
            ("sicurezza" in k)?{sicurezza:!!k.sicurezza}:{},
            ("giorni" in k)?{giorni:k.giorni}:{},
            ("insieme" in k)?{insieme:!!k.insieme}:{}))
        ).select("id,ordine,titolo");
        if(e2)throw e2;
        /* si riappaiano per ordine+titolo: l'insert di piu' righe restituisce
           le righe nell'ordine in cui gliele hai date, ma non c'e' scritto da
           nessuna parte che sia garantito, e sbagliare qui vorrebbe dire
           lavorazioni finite nel capitolo sbagliato */
        (nc||[]).forEach(n=>{
          const orig=capitoli.find(k=>k.ordine===n.ordine&&String(k.titolo||"")===String(n.titolo||"")
                                      &&!mappaCap[k.id]);
          if(orig)mappaCap[orig.id]=n.id;
        });
        capitoli.forEach((k,i)=>{ if(!mappaCap[k.id]&&nc&&nc[i])mappaCap[k.id]=nc[i].id; });
      }

      /* 3) le lavorazioni */
      const mappaVoci={};
      if(voci.length){
        const {data:nv,error:e3}=await sb.from("gest_computo_voci").insert(
          voci.map(v=>Object.assign({user_id:sbUid,computo_id:nid,
            capitolo_id:v.capitolo_id?(mappaCap[v.capitolo_id]||null):null,
            ordine:v.ordine,codice:v.codice,descrizione:v.descrizione,unita:v.unita,
            prezzo_unitario:v.prezzo_unitario,
            quantita_manuale:!!v.quantita_manuale,
            /* la quantità a mano si porta solo se è scritta a mano: quella
               che viene dalle misure la ricalcola il database */
            quantita:(conMisure||v.quantita_manuale)?(v.quantita||0):0,
            incidenza_manodopera:v.incidenza_manodopera,
            /* ⚠️ da quale riga viene questa riga. Serve SOLO alla variante,
               e serve a lei per non dire bugie: due lavorazioni possono
               avere lo stesso codice in due capitoli diversi, e una
               descrizione si puo' correggere. Confrontando per codice o
               per descrizione, una riga corretta risulterebbe «tolta» e
               «nuova» insieme. */
            oneri_sicurezza:v.oneri_sicurezza,note:v.note},
            /* 13 nov 2026 (quarto giro) — le percentuali dell'analisi dei
               prezzi (spese generali e utile). Si nominano solo se la riga
               di partenza le ha: su un database senza l'aggiornamento la
               copia continua a funzionare. */
            ("an_spese_perc" in v)?{an_spese_perc:v.an_spese_perc}:{},
            ("an_utile_perc" in v)?{an_utile_perc:v.an_utile_perc}:{},
            variante?{origine_id:v.id}:{}))
        ).select("id,ordine,descrizione");
        if(e3)throw e3;
        (nv||[]).forEach(n=>{
          const orig=voci.find(v=>v.ordine===n.ordine&&String(v.descrizione||"")===String(n.descrizione||"")
                                  &&!mappaVoci[v.id]);
          if(orig)mappaVoci[orig.id]=n.id;
        });
        voci.forEach((v,i)=>{ if(!mappaVoci[v.id]&&nv&&nv[i])mappaVoci[v.id]=nv[i].id; });
      }

      /* 4) le misure, solo se le hai volute */
      if(conMisure&&mis.length){
        const righe=mis.map(m=>({user_id:sbUid,voce_id:mappaVoci[m.voce_id],
          ordine:m.ordine,descrizione:m.descrizione,parti:m.parti,
          lunghezza:m.lunghezza,larghezza:m.larghezza,altezza:m.altezza,
          detrai:!!m.detrai})).filter(r=>r.voce_id);
        /* a blocchi di 200, come fa l'importazione del prezzario: un computo
           grosso puo' avere migliaia di misure e in una volta sola non passa */
        for(let i=0;i<righe.length;i+=200){
          const {error:e4}=await sb.from("gest_computo_misure").insert(righe.slice(i,i+200));
          if(e4)throw e4;
        }
      }
      /* 5) 13 nov 2026 (quarto giro) — L'ANALISI DEI PREZZI.
         Una lavorazione col prezzo fatto dall'analisi (materiali, manodopera,
         noli) il prezzo NON ce l'ha scritto: lo calcola il database dalle
         righe di gest_analisi_righe. La copia non le portava: il prezzo
         diventava 0,00 € e la variante usciva «−100%». Si copiano SEMPRE,
         nella copia e nella variante: sono il prezzo, non le misure.
         Se la tabella non c'e' (database senza l'aggiornamento) non c'e'
         niente da copiare e si va avanti. */
      if(idVoci.length){
        let an=[];
        for(let i=0;i<idVoci.length;i+=200){
          const ra=await sb.from("gest_analisi_righe").select("*")
            .eq("user_id",sbUid).in("voce_id",idVoci.slice(i,i+200)).order("ordine");
          if(ra.error){
            if(/does not exist|schema cache|relation|gest_analisi/i.test(String(ra.error.message||""))){an=[];break;}
            throw ra.error;
          }
          an=an.concat(ra.data||[]);
        }
        const righeAn=an.map(r=>({user_id:sbUid,voce_id:mappaVoci[r.voce_id],
          ordine:r.ordine,tipo:r.tipo,descrizione:r.descrizione,unita:r.unita,
          quantita:r.quantita,prezzo_unitario:r.prezzo_unitario,note:r.note}));
        /* una riga senza la sua lavorazione nuova vorrebbe dire un prezzo
           sbagliato in silenzio: meglio non fare la copia */
        if(righeAn.some(r=>!r.voce_id))throw new Error("non ritrovo una lavorazione dell'analisi dei prezzi");
        for(let i=0;i<righeAn.length;i+=200){
          const {error:e5}=await sb.from("gest_analisi_righe").insert(righeAn.slice(i,i+200));
          if(e5)throw e5;
        }
      }
    }catch(err){
      await rinuncia((err&&err.message)||"errore del database");
      return;
    }

    await renderComputi();
    rinfresca("riepilogo");
    /* 19 nov 2026: per una variante il messaggio diceva «Computo duplicato» */
    toast((variante
      ? ((typeof ruoloUtente!=="undefined"&&ruoloUtente==="professionista")?"Variante creata ✔  ":"Copia con le modifiche creata ✔  ")
      : "Computo duplicato ✔  ")+(conMisure?"misure comprese":"senza le misure"));
    /* si apre subito la copia: la prima cosa che si fa è cambiarle il titolo */
    const copia=compCache.find(x=>String(x.id)===String(nid));
    if(copia)computoForm(copia);
  }

  async function delComputo(id){
    if(!sbUid)return;
    const c=compCache.find(x=>String(x.id)===String(id))||{};
    const conCestino=(window.cestinoAttivo&&window.cestinoAttivo());
    /* 24 nov 2026 (collaudo Cestino dello studio) — i SAL del computo vanno nel
       Cestino con lui e tornano con lui (CEST_FIGLI). Prima restavano vivi e
       invisibili, e il computo non si poteva piu' eliminare per sempre. */
    const _pro=(typeof ruoloUtente!=="undefined"&&ruoloUtente==="professionista");
    let nSal=0;
    try{ const rs=await sb.from("gest_sal").select("id",{count:"exact",head:true}).eq("user_id",sbUid).eq("computo_id",id); nSal=rs.count||0; }catch(_){}
    const _salT=nSal?(_pro?(nSal===1?"1 SAL":nSal+" SAL"):(nSal===1?"1 acconto":nSal+" acconti")):"";
    if(!(await gconfirm(conCestino
      ? "Mettere il computo «"+(c.titolo||"")+"» nel cestino?\n\n"+(_salT?("Ha "+_salT+": "+(nSal===1?"va":"vanno")+" nel Cestino insieme a lui.\n\n"):"")+"Lo ritrovi nel Cestino e lo puoi rimettere a posto quando vuoi."
      : "Eliminare il computo «"+(c.titolo||"")+"»?\n\nSe ne vanno anche i suoi capitoli, le lavorazioni e le misure"+(_salT?(" e "+_salT):"")+", e non si recupera.")))return;
    const {data,error}=await sb.from("gest_computi").delete().eq("id",id).eq("user_id",sbUid).select("id");
    if(error){toast("Errore: "+error.message);return;}
    if(!data||!data.length){toast("Non eliminato: nessuna riga trovata. Riprova.");return;}
    /* col Cestino acceso questa «delete» scrive solo la data: SAL e computo si ripescano insieme */
    if(nSal&&conCestino){ try{ await sb.from("gest_sal").delete().eq("user_id",sbUid).eq("computo_id",id); }catch(_){} }
    closeSheet();
    await renderComputi();
    rinfresca("riepilogo","cestino","sal");
    toast(conCestino?("Computo nel cestino"+(_salT?" con "+_salT:"")+": lo riprendi da lì"):"Eliminato");
  }

  /* ---- REPORT & STATISTICHE ---- */
  async function _fetchAllExport(){
    if(!sb||!sbUid){toast("Devi essere loggato");return null;}
    toast("Preparo l'esportazione…");
    /* 9 agosto 2026 — un file che si chiama "backup" e non contiene le FATTURE
       non è un backup. Mancavano anche ore, crediti formativi e fornitori.
       Le tabelle nuove si leggono con .catch: se una migrazione non è stata
       fatta, il backup esce lo stesso con tutto il resto invece di fallire. */
    const vuoto={data:[]};
    const _opz=q=>q.then(r=>r&&!r.error?r:vuoto).catch(()=>vuoto);
    /* 9 agosto 2026 — il backup legge con sb.raw, cioe' SENZA il filtro del
       cestino. Da quando si puo' eliminare per sempre, un file chiamato
       "backup" che non contiene le cose nel cestino sarebbe una trappola:
       uno lo scarica, poi svuota il cestino convinto di essere coperto.
       La colonna eliminato_il resta nel file, quindi si distingue cos'era cosa. */
    const _tab=t=>((window.cestinoAttivo&&window.cestinoAttivo())?sb.raw(t):sb.from(t));
    const [mest,lav,cli,ops,scad,prev,righe,spese,mezzi,lavMezzi,az,
           fatt,fattRig,fattLav,ore,cred,forn,fattForn,
           comp,compCap,compVoci,compMis,prezzi,carte,carteMov,rifor,note,foto,video]=await Promise.all([
      _tab("gest_mestieri").select("*").eq("user_id",sbUid),
      _tab("gest_lavori").select("*").eq("user_id",sbUid),
      _tab("gest_clienti").select("*").eq("user_id",sbUid),
      _tab("gest_operatori").select("*").eq("user_id",sbUid),
      _tab("gest_scadenze").select("*").eq("user_id",sbUid),
      _tab("gest_preventivi").select("*").eq("user_id",sbUid),
      _tab("gest_preventivo_righe").select("*").eq("user_id",sbUid),
      _tab("gest_spese").select("*").eq("user_id",sbUid),
      _tab("gest_mezzi").select("*").eq("user_id",sbUid),
      _tab("gest_lavoro_mezzi").select("*").eq("user_id",sbUid),
      _tab("gest_azienda").select("*").eq("user_id",sbUid).maybeSingle(),
      _opz(_tab("gest_fatture").select("*").eq("user_id",sbUid)),
      _opz(_tab("gest_fattura_righe").select("*").eq("user_id",sbUid)),
      _opz(_tab("gest_fattura_lavori").select("*").eq("user_id",sbUid)),
      _opz(_tab("gest_ore").select("*").eq("user_id",sbUid)),
      _opz(_tab("gest_crediti").select("*").eq("user_id",sbUid)),
      _opz(_tab("gest_fornitori").select("*").eq("user_id",sbUid)),
      _opz(_tab("gest_fatture_fornitori").select("*").eq("user_id",sbUid)),
      /* ===== 12 agosto 2026 (sera) — MANCAVA ANCORA UN PEZZO =====
         Il backup non conteneva i COMPUTI METRICI (con capitoli, voci e
         misure), il PREZZARIO personale, le CARTE aziendali coi loro
         movimenti, i RIFORNIMENTI, le NOTE del calendario e l'elenco di FOTO e
         VIDEO. Un computo da sessanta voci con tutte le misure e' settimane di
         lavoro: se un giorno serve davvero ripartire da questo file, non ci
         sarebbe stato. (Le foto e i video sono l'ELENCO, non i file: quelli
         stanno nello storage e vanno scaricati a parte, ma senza l'elenco non
         si saprebbe nemmeno cosa cercare.) */
      _opz(_tab("gest_computi").select("*").eq("user_id",sbUid)),
      _opz(_tab("gest_computo_capitoli").select("*").eq("user_id",sbUid)),
      _opz(_tab("gest_computo_voci").select("*").eq("user_id",sbUid)),
      _opz(_tab("gest_computo_misure").select("*").eq("user_id",sbUid)),
      _opz(_tab("gest_prezzi_propri").select("*").eq("user_id",sbUid)),
      _opz(_tab("gest_carte").select("*").eq("user_id",sbUid)),
      _opz(_tab("gest_carte_movimenti").select("*").eq("user_id",sbUid)),
      _opz(_tab("gest_rifornimenti").select("*").eq("user_id",sbUid)),
      _opz(_tab("gest_note").select("*").eq("user_id",sbUid)),
      _opz(_tab("gest_foto").select("*").eq("user_id",sbUid)),
      _opz(_tab("gest_video").select("*").eq("user_id",sbUid))
    ]);
    return {mest:mest.data||[],lav:lav.data||[],cli:cli.data||[],ops:ops.data||[],scad:scad.data||[],
            prev:prev.data||[],righe:righe.data||[],spese:spese.data||[],mezzi:mezzi.data||[],
            lavMezzi:lavMezzi.data||[],az:az.data||null,
            fatt:fatt.data||[],fattRig:fattRig.data||[],fattLav:fattLav.data||[],
            ore:ore.data||[],cred:cred.data||[],forn:forn.data||[],fattForn:fattForn.data||[],
            comp:comp.data||[],compCap:compCap.data||[],compVoci:compVoci.data||[],
            compMis:compMis.data||[],prezzi:prezzi.data||[],carte:carte.data||[],
            carteMov:carteMov.data||[],rifor:rifor.data||[],note:note.data||[],
            foto:foto.data||[],video:video.data||[]};
  }
  async function esportaExcel(){
    if(!(await caricaXLSX())){toast("Non riesco a scaricare il modulo Excel: controlla la connessione e riprova");return;}
    const D=await _fetchAllExport();if(!D)return;
    const mN=Object.fromEntries(D.mest.map(m=>[m.id,m.nome]));
    const cN=Object.fromEntries(D.cli.map(c=>[c.id,c.nome]));
    const oN=Object.fromEntries(D.ops.map(o=>[o.id,o.nome]));
    const lN=Object.fromEntries(D.lav.map(l=>[l.id,l.descrizione||""]));
    const pN=Object.fromEntries(D.prev.map(p=>[p.id,p.numero]));
    const wb=XLSX.utils.book_new();
    const add=(nome,rows)=>XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows.length?rows:[{Vuoto:"—"}]),nome);
    /* 9 agosto 2026 — il foglio prende il nome giusto per chi lo apre, e per gli
       studi ci sono anche i dati della pratica: prima si salvavano nel database
       e non uscivano da nessuna parte, nemmeno qui. */
    const _pro=(ruoloUtente==='professionista');
    add(_lav(),D.lav.map(l=>{
      const r={Reparto:mN[l.mestiere_id]||"",Descrizione:l.descrizione||"",Dove:l.dove||"",
        Cliente:cN[l.cliente_id]||"",[_pro?"Collaboratore":"Operatore"]:oN[l.operatore_id]||"",
        Stato:statoLabel[l.stato]||l.stato||"","Data prevista":l.data_prevista||"",
        "Data fatto":l.data_fatto||"",Ore:+l.ore||0,"Importo €":+l.importo||0,
        "Stato fattura":l.fatt_stato||"none",Consuntivo:l.lavoro_svolto||"",Note:l.note||""};
      if(_pro){
        r["Tipo pratica"]=(l.pratica_tipo==="Agibilita'"?"Agibilità":l.pratica_tipo)||"";   /* 14 nov 2026: nel database resta com'e', si cambia solo quello che si legge */
        r["A che punto"]=(typeof praPuntoNome==="function")?praPuntoNome(l):"";
        r["Comune"]=l.pratica_comune||"";
        r["N. protocollo"]=l.pratica_protocollo||"";
        r["Deposito"]=l.pratica_data_dep||"";
        r["Foglio"]=l.catasto_foglio||"";
        r["Particella"]=l.catasto_particella||"";
        r["Sub"]=l.catasto_sub||"";
      }
      return r;
    }));
    /* le fatture mancavano del tutto dall'esportazione */
    if((D.fatt||[]).length){
      const rPerF={};(D.fattRig||[]).forEach(r=>{(rPerF[r.fattura_id]=rPerF[r.fattura_id]||[]).push(r);});
      const impF={};(D.fatt||[]).forEach(f=>{impF[f.id]=fattImponibile(f,rPerF[f.id]);});
      /* la colonna Tipo mancava: nel foglio una nota di credito era
         indistinguibile da una fattura, e l'imponibile col meno sembrava un
         errore invece che una nota di credito */
      add("Fatture",D.fatt.map(f=>({Numero:f.numero||"",Anno:f.anno||"",Data:f.data||"",
        Tipo:FATT_TIPO_LAB[f.tipo]||"Fattura",
        Cliente:f.cli_nome||cN[f.cliente_id]||"",Stato:f.stato||"","Imponibile €":_cent2(impF[f.id]||0),
        "Cassa %":+f.cassa_perc||0,"Spese €":+f.spese||0,"Ritenuta %":+f.ritenuta_perc||0,
        "Sconto €":+f.sconto||0,"Bollo €":+f.bollo||0,Note:f.note||""})));
    }
    if((D.ore||[]).length)add(_pro?"Ore per pratica":"Ore per lavoro",
      D.ore.map(o=>({[_pro?"Pratica":"Lavoro"]:lN[o.lavoro_id]||"",Data:o.data||"",Ore:+o.ore||0,
        Chi:oN[o.operatore_id]||"",Nota:o.nota||""})));
    if((D.cred||[]).length)add("Crediti formativi",
      D.cred.map(c=>({Titolo:c.titolo||"",Ente:c.ente||"",Data:c.data||"",CFP:+c.crediti||0,Tipo:c.tipo||"",Note:c.note||""})));
    /* i soldi in USCITA: erano scaricati dal database e poi buttati via */
    if((D.forn||[]).length){
      const fN=Object.fromEntries(D.forn.map(f=>[f.id,f.nome]));
      add("Fornitori",D.forn.map(f=>({Nome:f.nome||"",Categoria:f.categoria||"",Telefono:f.telefono||"",
        Email:f.email||"","P.IVA":f.piva||"",Indirizzo:f.indirizzo||"",Note:f.note||""})));
      if((D.fattForn||[]).length)add("Fatture fornitori",D.fattForn.map(x=>({
        Fornitore:fN[x.fornitore_id]||"",Numero:x.numero||"",Data:x.data||"",
        "Importo €":+x.importo||0,Scadenza:x.scadenza||"",Stato:x.stato||"",
        [_pro?"Pratica":"Lavoro"]:lN[x.lavoro_id]||"",Note:x.note||""})));
    }
    /* 17 nov 2026 (voce Clienti) — la rubrica intera: prima uscivano 5 colonne su 14 */
    add("Clienti",D.cli.map(c=>({Reparto:mN[c.mestiere_id]||"",Nome:c.nome||"",Tipo:c.tipo||"",Indirizzo:c.indirizzo||"",CAP:c.cap||"","Città":c.citta||"",Provincia:c.prov||"",Paese:c.paese||"",Referente:c.referente||"",Telefono:c.telefono||"",Email:c.email||"","Partita IVA":c.piva||"","Codice fiscale":c.cod_fiscale||"","Codice SDI":c.sdi_codice||"",PEC:c.sdi_pec||"",Note:c.note||""})));
    add(_pro?"Collaboratori":"Squadra",D.ops.map(o=>({Reparto:mN[o.mestiere_id]||"",Nome:o.nome||"",Telefono:o.telefono||""})));
    const tot={};D.righe.forEach(r=>{tot[r.preventivo_id]=(tot[r.preventivo_id]||0)+impRiga(r.qta,r.prezzo);});
    add("Preventivi",D.prev.map(p=>({Numero:p.numero,Titolo:p.titolo||"",Reparto:mN[p.mestiere_id]||"",Cliente:cN[p.cliente_id]||"",Data:p.data||"",Stato:p.stato||"","Totale €":tot[p.id]||0,Note:p.note||""})));
    add("Voci preventivi",D.righe.map(r=>({"N. preventivo":pN[r.preventivo_id]||"",Descrizione:r.descrizione||"","Q.tà":+r.qta||1,"Unità":r.unita||"","Prezzo €":+r.prezzo||0,"Totale €":impRiga(r.qta,r.prezzo)})));
    add("Spese",D.spese.map(s=>({Lavoro:lN[s.lavoro_id]||"",Descrizione:s.descrizione||"","Importo €":+s.importo||0,Data:s.data||""})));
    const zN=Object.fromEntries(D.mezzi.map(m=>[m.id,m.nome||""]));
    const zCat={mezzo:"Mezzo",attrezzatura:"Attrezzatura"};
    const zStato={disponibile:"Disponibile",in_uso:"In uso",manutenzione:"In manutenzione",fuori_uso:"Fuori uso"};
    add("Scadenze",D.scad.map(s=>({Reparto:mN[s.mestiere_id]||"",Titolo:s.titolo||"",Tipo:s.tipo_pratica||"",Cliente:cN[s.cliente_id]||"",Mezzo:zN[s.mezzo_id]||"","Data scadenza":s.data_scadenza||"",Stato:s.stato||"",Note:s.note||""})));
    add("Mezzi",D.mezzi.map(m=>({Reparto:mN[m.mestiere_id]||"",Nome:m.nome||"",Categoria:zCat[m.categoria]||m.categoria||"","Targa / matricola":m.targa||"",Stato:zStato[m.stato]||m.stato||"",Note:m.note||""})));
    add("Mezzi per lavoro",D.lavMezzi.map(x=>({Lavoro:lN[x.lavoro_id]||"",Mezzo:zN[x.mezzo_id]||""})));
    if(D.az)add("Dati azienda",[{Nome:D.az.nome||"","P.IVA":D.az.piva||"","Codice fiscale":D.az.cod_fiscale||"",Indirizzo:azIndirizzo(D.az),Telefono:D.az.tel||"",Email:D.az.email||"",IBAN:D.az.iban||"","Regime fiscale":D.az.regime_fiscale||"","Codice destinatario":D.az.sdi_codice||"",PEC:D.az.sdi_pec||"","Patente a crediti":D.az.pat_crediti!=null?String(D.az.pat_crediti):""}]);
    XLSX.writeFile(wb,"gestionale-trovaimpresa-"+todayStr()+".xlsx");
    toast("Dati esportati in Excel ✅");
  }
  async function esportaJson(){
    const D=await _fetchAllExport();if(!D)return;
    /* 9 agosto 2026 — mancavano fatture, righe fattura, collegamenti
       fattura-lavoro, ore, crediti formativi, fornitori e fatture fornitori.
       Un file che si chiama "backup" e non contiene le fatture non è un backup. */
    const out={esportato_il:new Date().toISOString(),formato:"trovaimpresa-gestionale-v2",
      azienda:D.az,mestieri:D.mest,clienti:D.cli,operatori:D.ops,lavori:D.lav,spese:D.spese,
      preventivi:D.prev,preventivo_righe:D.righe,scadenze:D.scad,mezzi:D.mezzi,lavoro_mezzi:D.lavMezzi,
      fatture:D.fatt,fattura_righe:D.fattRig,fattura_lavori:D.fattLav,
      ore:D.ore,crediti:D.cred,fornitori:D.forn,fatture_fornitori:D.fattForn,
      computi:D.comp,computo_capitoli:D.compCap,computo_voci:D.compVoci,computo_misure:D.compMis,
      prezzario:D.prezzi,carte:D.carte,carte_movimenti:D.carteMov,rifornimenti:D.rifor,
      note_calendario:D.note,
      /* elenco dei file, non i file: quelli stanno nello storage */
      foto:D.foto,video:D.video};
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([JSON.stringify(out,null,2)],{type:"application/json"}));
    a.download="backup-gestionale-trovaimpresa-"+todayStr()+".json";a.click();URL.revokeObjectURL(a.href);
    toast("Backup JSON scaricato ✅");
  }

  /* click handler dei nuovi strumenti (separato: non tocca quello esistente) */
