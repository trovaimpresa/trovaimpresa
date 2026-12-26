// [SPOSTATO] gest-richieste-chat.js: era dentro gest-core.js, righe 5416-6041, spostato identico.
  /* ============================================================
     19 settembre 2026 — LE DUE COSE CHE IL RIEPILOGO NON DICEVA
     ============================================================
     «Richieste dal sito» e «Promemoria» avevano il pallino sulla voce di
     menu e basta. Ma sul telefono il menu sta chiuso dietro il burger:
     una richiesta di un cliente arrivata dalla pagina di TrovaImpresa
     esisteva solo dentro un cassetto chiuso. Per un artigiano una
     richiesta non vista è un lavoro perso — ed è il motivo per cui il
     sito esiste.

     ⚠️ NON SI LEGGE NIENTE DI NUOVO. I due numeri il gestionale li ha
        già: renderContatori conta i promemoria per il suo pallino e
        contaDalSito le richieste per il suo. Qui si riusano quelli. Una
        lettura in più all'apertura è esattamente quello che abbiamo tolto
        ieri, e non si rimette dalla porta di servizio.

     ⚠️ L'ORDINE DI ARRIVO NON CONTA. La fascia la disegna
        gest-riepilogo.js, i numeri arrivano da qui, e chi arriva per
        primo non lo sappiamo: tutti e due chiamano questa, e l'ultimo
        completa il lavoro. Per questo la funzione si può richiamare
        quante volte si vuole — prima toglie le sue righe di prima. */
  let _rieDalSito=null, _riePromem=null;
  function rieVociExtra(){
    const ra=$("#rie-alert"); if(!ra)return;
    const voci=[];
    if(_rieDalSito&&_rieDalSito>0)voci.push({
      go:"dalsito", grave:true,
      t:_rieDalSito+(_rieDalSito===1?" richiesta dal sito da aprire":" richieste dal sito da aprire"),
      d:"Un cliente ti ha scritto dalla tua pagina su TrovaImpresa"});
    if(_riePromem&&_riePromem>0)voci.push({
      go:"promemoria", grave:true,
      t:_riePromem+(_riePromem===1?" promemoria passato":" promemoria passati"),
      d:"Il giorno che avevi segnato è già passato"});

    /* via le righe del giro precedente, sempre: così non si accumulano */
    ra.querySelectorAll("[data-rie-extra]").forEach(function(x){x.remove();});
    if(!voci.length){ _rieContaFascia(ra); return; }

    /* se la fascia dice «Tutto in ordine» non lo è più: diventa una fascia
       vera, con dentro solo queste righe. Il resto lo rimetterà il
       Riepilogo al prossimo giro, e questa funzione non lo tocca. */
    let box=ra.querySelector(".rie-oggi:not(.tutto-ok)");
    if(!box){
      const okBox=ra.querySelector(".rie-oggi.tutto-ok");
      if(okBox)okBox.remove();
      ra.insertAdjacentHTML("beforeend",
        '<div class="rie-oggi"><div class="ro-tit"><span class="ro-pallino"></span>Da sistemare oggi</div>'
        +'<div class="ro-sotto"></div></div>');
      box=ra.querySelector(".rie-oggi:not(.tutto-ok)");
    }
    const sotto=box.querySelector(".ro-sotto");
    /* in cima: un cliente che aspetta viene prima di tutto il resto */
    const dopo=sotto||box.firstChild;
    voci.slice().reverse().forEach(function(v){
      const d=document.createElement("div");
      d.className="ro-riga "+(v.grave?"grave":"attesa");
      d.setAttribute("data-rie-extra","1");
      d.setAttribute("data-action","rie-go");
      d.setAttribute("data-go",v.go);
      /* 6 nov 2026: la frase sotto ripeteva il titolo con altre parole: non si scrive piu' */
      d.innerHTML='<span class="ro-testo">'+esc(v.t)+'</span>'
                 +'<span class="ro-freccia">\u203a</span>';
      dopo.parentNode.insertBefore(d,dopo.nextSibling);
    });
    _rieContaFascia(ra);
  }
  /* il numero in cima deve dire quante righe ci sono davvero, comprese
     quelle chiuse dietro «Vedi le altre» e queste due */
  function _rieContaFascia(ra){
    const box=ra.querySelector(".rie-oggi:not(.tutto-ok)"); if(!box)return;
    const sotto=box.querySelector(".ro-sotto"); if(!sotto)return;
    const n=box.querySelectorAll(".ro-riga:not(#ro-piu-tasto)").length;
    if(!n)return;
    sotto.textContent=(n===1?"Una cosa che chiede attenzione.":n+" cose che chiedono attenzione.")
      +" Clicca una riga per andarci.";
  }
  window.rieVociExtra=rieVociExtra;

  /* Il pallino sulla voce di menu: quante richieste non ancora aperte. */
  async function contaDalSito(){
    if(!sb||!sbUid){setCnt("#cnt-dalsito",0);return;}
    try{
      const L=dsCache.length?dsCache:((await dsCarica())||[]);
      const n=L.filter(r=>r._stato==="nuova").length;
      setCnt("#cnt-dalsito",n,"attesa");
      _rieDalSito=n; try{ rieVociExtra(); }catch(e){}
    }catch(e){}
  }

  /* Apre la scheda della richiesta. Aprirla = averla vista. */
  async function dsApri(pid){
    const r=dsCache.find(x=>String(x.id)===String(pid));
    if(!r){toast("Richiesta non trovata, riprova");return;}
    const st=_dsSt(r), q=quando(_dsData(r),{neutro:true});
    const riga=(et,v)=>v?`<div class="field"><label>${et}</label><div>${esc(String(v))}</div></div>`:"";
    /* 7 nov 2026: le azioni (Crea il preventivo, Segna chiusa) le porta la
       finestra da sola, cosi' ci sono anche quando la richiesta si apre dal
       Riepilogo o dalla ricerca. Quelle in attesa dalla scheda si buttano:
       sono le stesse e uscirebbero doppie. */
    _azPendenti=null;
    openSheetGrande((r._inc?"Richiesta di incarico — ":"Richiesta dal sito — ")+esc(r.nome||""),
      `<div class="sh-cols"><div class="sh-col">
        <div class="sh-b">
        <div class="sh-tit">Chi ha scritto</div>
        ${riga("Nome",[r.nome,r.cognome].filter(Boolean).join(" "))}
        ${riga(r._inc?"Comune dell'immobile":"Città",r.citta)}
        ${riga("Indirizzo",r.via)}
        ${DS_COME[r.contatto]?`<div class="field"><label>Contatto preferito</label><div style="font-size:20px;font-weight:800;color:#0a2a4d;background:#e8f1ff;border-radius:10px;padding:10px 14px">${DS_COME[r.contatto]}</div></div>`:""}
        <div class="field"><label>Contatti</label>
          <div id="ds-contatti">
            <button class="btn" type="button" data-action="ds-contatti" data-id="${esc(String(r.id))}">Mostra email e telefono</button>
          </div></div>
        </div>
        <div class="sh-b">
        <div class="sh-tit">Quando</div>
        ${riga("Arrivata",q.testo)}
        ${riga("Stato",st.lab)}
        ${r.risposta_at&&!r.risposta?riga("Già risposto dal sito","sì"):""}
        </div>
        ${r._inc&&r.risposta?`<div class="sh-b">
        <div class="sh-tit">La tua risposta dal pannello</div>
        ${riga("Mandata",fdate(String(r.risposta_at||"").slice(0,10)))}
        ${riga("Cosa hai scritto",r.risposta)}
        ${riga("Onorario indicato",r.onorario)}
        </div>`:""}
        <div class="sh-b" id="ds-app-box" style="display:none">
        <div class="sh-tit">${_dsStudio(r)?"Appuntamento":"Sopralluogo"}</div>
        <div id="ds-app"></div>
        </div>
        </div><div class="sh-col">
        <div class="sh-b">
        <div class="sh-tit">Cosa chiede</div>
        ${riga(r._inc?"Prestazione":"Lavoro",_dsCosa(r))}
        ${riga("Descrizione",r.descrizione)}
        ${riga("Sopralluogo chiesto per",r.data_preferita?fdate(String(r.data_preferita).slice(0,10)):"")}
        ${riga("Urgenza",_dsUrg(r.urgenza))}
        ${riga("Budget",r.budget)}
        ${riga("Metri quadri",r.mq)}
        ${riga("Piano",r.piano)}
        ${riga("Altro",r.note_aggiuntive)}
        ${r.foto?`<div class="field"><label>Foto</label><a href="${esc(r.foto)}" target="_blank" rel="noopener">Apri la foto</a></div>`:""}
        ${r._inc&&r.documenti&&r.documenti.length?`<div class="field"><label>Documenti del cliente</label><div style="display:flex;flex-wrap:wrap;gap:8px">${r.documenti.map((d,i)=>`<button class="btn" type="button" data-ds-doc="${esc(String(d))}">Documento ${i+1}</button>`).join("")}</div></div>`:""}
        </div>
        <div class="sh-b" style="border:2px solid #ff8800;background:#fff8ef">
        <div class="sh-tit">Rispondi a ${esc(String(r.nome||"il cliente").trim().split(/\s+/)[0])}</div>
        <div id="ds-messaggi" style="display:none"></div>
        <div id="ds-scrivi-box">
          <p style="margin:0 0 8px;font-size:16px">${r.risposta_at?"Hai già risposto: se scrivi ancora, gli arriva un altro messaggio.":"Gli arriva un'email e legge la risposta sulla pagina della sua richiesta. Gratis, niente crediti."}</p>
          <textarea id="ds-scrivi-txt" maxlength="3000" placeholder="Es. Buongiorno, possiamo passare giovedì mattina per vedere il lavoro. Le va bene?" style="width:100%;min-height:110px;font:18px/1.45 system-ui;padding:12px;border:1px solid #cfd6df;border-radius:10px;box-sizing:border-box"></textarea>
          <button class="btn-primary" type="button" id="ds-scrivi-go" style="margin-top:8px;background:#ff8800;border-color:#ff8800">Manda la risposta</button>
          <div id="ds-scrivi-esito" style="margin-top:8px;font-size:16px"></div>
        </div>
        </div>
        <div class="sh-b" style="border:2px solid #7c5cff;background:#f6f3ff">
        <div class="sh-tit">\u2728 Risposta pronta</div>
        <div id="ds-risp-box">
          <p style="margin:0 0 10px;font-size:16px">L'AI scrive la risposta al cliente con i tuoi ${(typeof ruoloUtente!=="undefined"&&ruoloUtente==="professionista")?"onorari":"prezzi"}. Tu la leggi e la modifichi. Costa 1 credito.</p>
          <button class="btn-primary emilia-btn" type="button" id="ds-risp-go">Scrivi la risposta</button>
        </div>
        </div>
        </div></div>`,
      /* 7 nov 2026: «Crea il preventivo» sta in alto (prima azione, blu),
         arriva dalla scheda con «Apri». Se la richiesta e' gia' diventata
         preventivo non c'e', ed e' giusto. */
      `<button class="btn b-cancel" data-action="close">Chiudi</button>`,
      dsVoci(r).filter(v=>!v||v.action!=="ds-apri"));   /* «Vedi i contatti» qui dentro c'e' gia' */
    /* 26 dic 2026: quello che il cliente ha aggiunto dopo (js/richiesta-messaggi.js) */
    if(window.richiestaMessaggi)richiestaMessaggi(sb,r._inc?"incarichi_richieste":"preventivi",r.id,$("#ds-messaggi"),r.nome);
    /* 26 dic 2026 — l'appuntamento (js/appuntamento.js, lo stesso dei pannelli) */
    if(window.TiAppuntamento&&(TiAppuntamento.vivo(r.appuntamento)||(r._stato!=="chiusa"&&r._stato!=="non_posso"))){
      $("#ds-app-box").style.display="";
      TiAppuntamento.disegna($("#ds-app"),{client:sb,tab:r._inc?"incarichi_richieste":"preventivi",id:r.id,nome:String(r.nome||"").trim().split(/\s+/)[0],
        app:r.appuntamento,preferita:r.data_preferita,studio:_dsStudio(r),dopo:function(a){
          r.appuntamento=a; if(!r.risposta_at)r.risposta_at=new Date().toISOString(); r.esito=null;
          if(["nuova","vista","parlato","non_posso"].includes(r._stato))r._stato="risposto";
          rinfresca("dalsito");try{contaDalSito();}catch(e){}try{rinfresca("calendario");}catch(e){}
        }});
    }
    const _go=$("#ds-risp-go"); if(_go)_go.onclick=function(){dsRisposta(r);};
    const _sc=$("#ds-scrivi-go"); if(_sc)_sc.onclick=function(){dsScrivi(r);};
    document.querySelectorAll("[data-ds-doc]").forEach(b=>b.onclick=async function(){
      const w=window.open("","_blank");
      const {data,error}=await sb.storage.from("documenti-incarichi").createSignedUrl(b.dataset.dsDoc,3600);
      if(error||!data){if(w)w.close();toast("Non riesco ad aprire il documento");return;}
      if(w)w.location.href=data.signedUrl;else window.open(data.signedUrl,"_blank");
    });
    if(r._stato==="nuova"){
      /* 18 nov 2026: dietro la finestra le schede restavano «Nuova» anche
         dopo averla aperta (il pallino del menu scendeva, la scheda no). */
      if(await dsSegna(r.id,"vista")){r._stato="vista";contaDalSito();rinfresca("dalsito");}
    }
  }

  /* 18 nov 2026 — il numero per WhatsApp. Prima si toglieva un «39» davanti
     a QUALUNQUE numero: un cellulare 392…, 393…, 391… perdeva le prime due
     cifre e WhatsApp apriva un numero sbagliato. Adesso lo pulisce
     waCleanTel (js/gest-riepilogo-schede.js), la stessa dei Lavori. Un fisso
     (0746…) non ha WhatsApp: torna "" e il pulsante non si mostra. */
  function dsTelWa(t){
    const raw=String(t||"").trim(), d=raw.replace(/\D/g,"");
    /* «39 333 1234567» scritto senza il +: il prefisso c'e' gia' (un cellulare da solo ha 9-10 cifre) */
    const n=(!/^(\+|00)/.test(raw)&&/^393\d{8,9}$/.test(d))?d:((typeof waCleanTel==="function")?waCleanTel(raw):d);
    if(!n||/^(39)?0/.test(n))return "";
    return n;
  }

  /* 9 ott 2026 \u2014 \u00abRISPOSTA PRONTA\u00bb. L'AI scrive la prima risposta al cliente
     del sito; non manda niente: l'impresa la legge, la cambia e la manda lei.
     \u26d4 Prezzi: solo quelli del SUO elenco (gest_prezzi_propri), mai inventati.
     Funzione: supabase edge \u00abai-risposta\u00bb (1 credito, stesse regole di ai-cantiere). */
  /* Le voci del prezzario che somigliano alla richiesta: prima le TUE (fonte «mio»),
     poi quelle del prezzario caricato (es. Tariffa Regione Lazio), cercate per
     parole della richiesta. Mai le prime 40 a caso fra migliaia. */
  async function dsPrezziPerRichiesta(r){
    try{
      const stop=new Set(["della","delle","degli","dello","dell","nella","nelle","sulla","sulle","come","anche","fare","vorrei","dovrei","devo","casa","lavoro","lavori","quanto","costa","serve","servono","richiesta","preventivo","cerco","cercasi","bisogno"]);
      const parole=[...new Set(String([_dsCosa(r),r.descrizione].filter(Boolean).join(" ").toLowerCase()
        .replace(/[^a-zà-ú0-9 ]/g," ").split(/\s+/)))].filter(w=>w.length>=5&&!stop.has(w)).slice(0,6);
      const cols="descrizione,unita,prezzo_unitario,fonte";
      /* 18 nov 2026: anche le voci scritte a mano nel Prezzario prima di oggi, rimaste senza fonte */
      const mie=await sb.from("gest_prezzi_propri").select(cols).eq("user_id",sbUid).or("fonte.eq.mio,fonte.is.null").is("eliminato_il",null).order("usata_volte",{ascending:false}).limit(25);
      let altre={data:[]};
      /* 24 nov 2026 (studio): a uno studio il prezzario dei LAVORI (Tariffa regionale,
         demolizioni, tinte) non serve a rispondere a un incarico: l'AI scriveva al
         cliente «i miei prezzi riguardano demolizioni e tinteggiature». */
      const _studio=typeof ruoloUtente!=="undefined"&&ruoloUtente==="professionista";
      if(parole.length&&!_studio){
        const rad=parole.map(w=>w.length>6?w.slice(0,w.length-1):w);   /* pittura/pitture, piastrella/piastrelle */
        altre=await sb.from("gest_prezzi_propri").select(cols).eq("user_id",sbUid).neq("fonte","mio").is("eliminato_il",null)
          .or(rad.map(w=>"descrizione.ilike.%"+w+"%").join(",")).limit(40);
      }
      /* fra le voci del prezzario, prima quelle che contengono PIU' parole della richiesta */
      const punti=x=>rad_p(parole,x.descrizione);
      const A=((altre&&altre.data)||[]).sort((a,b)=>punti(b)-punti(a)).slice(0,15);
      return ((mie&&mie.data)||[]).concat(A);
    }catch(e){return [];}
  }
  function rad_p(parole,desc){
    const d=String(desc||"").toLowerCase();
    return parole.filter(w=>d.indexOf(w.length>6?w.slice(0,w.length-1):w)>=0).length;
  }

  /* 8 nov 2026: i contatti di una richiesta. Per i preventivi li da' la
     function; per gli incarichi dei professionisti stanno gia' nella riga. */
  async function dsContattiDi(r){
    if(r&&r._inc)return {email:r.email||"",telefono:r.telefono||""};
    try{
      const {data:{session}}=await sb.auth.getSession();
      if(!session)return {email:"",telefono:""};
      const rc=await fetch("/.netlify/functions/contatto-preventivo",{method:"POST",
        headers:{"Content-Type":"application/json","Authorization":"Bearer "+session.access_token},
        body:JSON.stringify({preventivo_id:Number(r.id)})});
      if(rc.ok)return await rc.json();
    }catch(e){}
    return {email:"",telefono:""};
  }

  /* 28 nov 2026 — IL GIRO NUOVO: rispondere al cliente dal gestionale, senza AI.
     Prima dal gestionale si rispondeva solo con «Scrivi la risposta» (AI, crediti)
     e poi WhatsApp/email a mano: al cliente non arrivava niente da TrovaImpresa e
     sul sito la richiesta restava «senza risposta». Adesso la risposta si salva
     nella richiesta (come «Invia» del pannello) e notifica-risposta-* manda al
     cliente l'email con il link alla sua pagina (richiesta.html). */
  async function dsScrivi(r){
    const ta=$("#ds-scrivi-txt"), bt=$("#ds-scrivi-go"), es=$("#ds-scrivi-esito");
    const testo=(ta&&ta.value||"").trim();
    if(!testo){es.innerHTML='<span style="color:var(--err)">Scrivi la risposta prima di mandarla.</span>';ta.focus();return;}
    if(typeof tiHaLinkGest==="function"&&tiHaLinkGest(testo)){es.innerHTML='<span style="color:var(--err)">Niente link: scrivi a parole.</span>';return;}
    bt.disabled=true;bt.textContent="Invio…";es.textContent="";
    try{
      const inc=(typeof dsEInc==="function"&&dsEInc(r.id))||!!r._inc;
      const ora=new Date().toISOString();
      const agg=inc?{risposta:testo,risposta_at:ora,stato:"risposta_inviata"}:{risposta:testo,risposta_at:ora,stato:"risposto"};
      if(!r.visto_il)agg.visto_il=ora;
      const {data,error}=await sb.from(inc?"incarichi_richieste":"preventivi").update(agg).eq("id",inc?String(r.id):Number(r.id)).select("id");
      if(error||!data||!data.length)throw new Error("Non sono riuscito a salvare la risposta. Riprova.");
      const res=await fetch(inc?"/.netlify/functions/notifica-risposta-incarico":"/.netlify/functions/notifica-risposta-preventivo",
        {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(inc?{incarico_id:String(r.id)}:{preventivo_id:Number(r.id)})});
      r.risposta=testo;r.risposta_at=ora;if(r._stato==="nuova"||r._stato==="vista")r._stato="risposto";
      try{renderDalSito();}catch(_){}try{contaDalSito();}catch(_){}
      ta.value="";bt.disabled=false;bt.textContent="Manda la risposta";
      es.innerHTML=res.ok?'<span style="color:#166534;font-weight:700">\u2714 Mandata: al cliente è arrivata l\u2019email.</span>'
        :(res.status===400?'<span style="color:#9a3412;font-weight:700">Salvata, ma il cliente non ha lasciato l\u2019email: chiamalo o scrivigli su WhatsApp.</span>'
        :'<span style="color:#9a3412;font-weight:700">Salvata, ma l\u2019email al cliente non è partita. Riprova tra poco.</span>');
    }catch(e){bt.disabled=false;bt.textContent="Manda la risposta";es.innerHTML='<span style="color:var(--err)">'+esc(e.message||"Errore, riprova")+'</span>';}
  }

  async function dsRisposta(r){
    const box=$("#ds-risp-box"); if(!box)return;
    box.innerHTML='<p style="margin:0;font-size:17px">Sto scrivendo la risposta\u2026 (10 secondi)</p>';
    try{
      const {data:{session}}=await sb.auth.getSession();
      if(!session)throw new Error("Sessione scaduta, rientra nel gestionale e riprova.");
      const [pz,az]=await Promise.all([
        dsPrezziPerRichiesta(r),
        sb.from("gest_azienda").select("nome").eq("user_id",sbUid).maybeSingle()
      ]);
      const nomeImp=((az&&az.data&&az.data.nome)||"").trim();
      const prezzi=(pz||[]).filter(x=>x.descrizione&&x.prezzo_unitario!=null)
        .map(x=>"- "+String(x.descrizione).slice(0,110)+": "+x.prezzo_unitario+" euro"+(x.unita?" al "+x.unita:"")
          +(x.fonte==="mio"?" (prezzo mio)":" (riferimento "+(x.fonte||"prezzario")+", indicativo)")).join("\n");
      const campi=[["Lavoro",_dsCosa(r)],["Descrizione",r.descrizione],["Città",r.citta],
        ["Metri quadri",r.mq],["Piano",r.piano],["Urgenza",_dsUrg(r.urgenza)],["Quando serve",r.data_preferita],
        ["Budget del cliente",r.budget],["Altro",r.note_aggiuntive],["Foto allegata",r.foto?"si":""]]
        .filter(x=>x[1]).map(x=>x[0]+": "+x[1]).join("\n");
      const _studio=typeof ruoloUtente!=="undefined"&&ruoloUtente==="professionista";
      /* 24 nov 2026 — collaudo studio: l'AI diceva al cliente «i miei prezzi in archivio
         riguardano demolizioni e tinteggiature». L'elenco serve a lei, il cliente non
         deve saperne niente. E allo studio si risponde da tecnico, non da impresa. */
      const regole="\n\nREGOLE IN PIU'\n- Non parlare MAI dell'elenco dei prezzi, di cosa contiene o di cosa manca: se nessun prezzo va bene, di' solo che per un prezzo giusto serve vedere il lavoro."
        +(_studio?"\n- Chi risponde NON e' un'impresa: e' uno studio tecnico (geometra, ingegnere, architetto). Il cliente chiede una prestazione professionale (APE, pratica, rilievo, accatastamento...). Parla di prestazione e di onorario, mai di lavori, cantiere o materiali. Il sopralluogo si propone solo se serve davvero per quella prestazione. Firma col nome dello studio.":"");
      const input=(_studio?"Nome dello studio: ":"Nome dell'impresa: ")+(nomeImp||"(non indicato: firma solo con \u00abUn saluto,\u00bb)")
        +"\nNome del cliente: "+(r.nome||"(non indicato)")
        +"\n\nRICHIESTA DEL CLIENTE\n"+campi
        +(_studio?"\n\nONORARI DELLO STUDIO\n":"\n\nPREZZI DELL'IMPRESA\n")+(prezzi||"(nessun prezzo salvato: non fare cifre)")+regole;
      /* i contatti, per i pulsanti WhatsApp ed Email */
      const c=await dsContattiDi(r);
      const res=await fetch("https://nacvrsgkyfavykxjxszu.supabase.co/functions/v1/ai-risposta",{method:"POST",
        headers:{"Authorization":"Bearer "+session.access_token,"Content-Type":"application/json"},
        body:JSON.stringify({input:input})});
      const body=await res.json().catch(()=>({}));
      if(res.status===402)throw new Error(body.reason==="no_credits"?"Hai finito i crediti AI di questo mese.":"Questa funzione \u00e8 nel piano con assistenza AI.");
      if(!res.ok)throw new Error(body.error||"L'assistente non ha risposto. Riprova.");
      const tel=dsTelWa(c.telefono);
      box.innerHTML=
        '<textarea id="ds-risp-txt" style="width:100%;min-height:210px;font:20px/1.45 system-ui;padding:12px;border:1px solid #cfd6df;border-radius:10px;box-sizing:border-box">'+esc(String(body.result||""))+'</textarea>'
        +'<div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:8px">'
        +(tel?'<button class="btn-primary" type="button" id="ds-risp-wa" style="background:#1fa855;border-color:#1fa855;min-height:44px">WhatsApp</button>':"")
        +(c.email?'<button class="btn" type="button" id="ds-risp-em">Email</button>':"")
        +'<button class="btn" type="button" id="ds-risp-cp">Copia</button>'
        +'<button class="btn emilia-btn" type="button" id="ds-risp-ri">\u21bb Riscrivi (1 credito)</button></div>'
        +(!tel&&!c.email?'<p style="margin:8px 0 0;font-size:15px">'+(c.telefono?"Il numero del cliente \u00e8 un fisso, senza WhatsApp: usa Copia.":"Il cliente non ha lasciato email n\u00e9 telefono: usa Copia.")+'</p>':"");
      const T=()=>$("#ds-risp-txt").value;
      /* 24 nov 2026 (giro dello studio) — risposto dal gestionale = «Risposto»
         anche nel pannello (prima lo segnava solo «Invia risposta» del pannello).
         Solo per gli incarichi (lo stato sta nella loro riga) e solo se era
         ancora da fare: un preventivo già fatto resta «Preventivo fatto». */
      const _risposto=async()=>{
        try{
          if(typeof dsEInc==="function"&&dsEInc(r.id)&&(r._stato==="nuova"||r._stato==="vista")){
            /* come il pannello: stato «risposta_inviata» + risposta_at (senza testo:
               niente email al cliente, l'ha già ricevuta su WhatsApp/email) */
            const _ora=new Date().toISOString(), agg={stato:"risposta_inviata",risposta_at:_ora};
            if(!r.visto_il)agg.visto_il=_ora;
            const {data,error}=await sb.from("incarichi_richieste").update(agg).eq("id",String(r.id)).select("id");
            if(!error&&data&&data.length){r._stato="risposto";r.risposta_at=_ora;try{renderDalSito();}catch(_){}try{contaDalSito();}catch(_){}}
          }
        }catch(_){}
      };
      const wa=$("#ds-risp-wa"); if(wa)wa.onclick=()=>{window.open("https://wa.me/"+tel+"?text="+encodeURIComponent(T()),"_blank","noopener");_risposto();};
      const em=$("#ds-risp-em"); if(em)em.onclick=()=>{_risposto();location.href="mailto:"+encodeURIComponent(c.email)+"?subject="+encodeURIComponent("Re: "+(_dsCosa(r)||"la sua richiesta"))+"&body="+encodeURIComponent(T());};
      $("#ds-risp-cp").onclick=async()=>{try{await navigator.clipboard.writeText(T());toast("Copiato \u2714");}catch(e){const t=$("#ds-risp-txt");t.select();document.execCommand("copy");toast("Copiato \u2714");}};
      $("#ds-risp-ri").onclick=()=>dsRisposta(r);
    }catch(e){
      box.innerHTML='<p style="margin:0 0 10px;color:var(--err)">'+esc(e.message||"Non ci sono riuscito, riprova")+'</p>'
        +'<button class="btn-primary" type="button" id="ds-risp-go">Riprova</button>';
      const g=$("#ds-risp-go"); if(g)g.onclick=()=>dsRisposta(r);
    }
  }

  /* I contatti non stanno nel database: li da' solo la function, e solo a
     chi ha quella richiesta indirizzata a se'. */
  async function dsContatti(pid){
    const box=$("#ds-contatti");if(!box)return;
    box.innerHTML="Un attimo…";
    try{
      const ri=dsCache.find(x=>String(x.id)===String(pid));
      let c;
      if(ri&&ri._inc)c={email:ri.email||"",telefono:ri.telefono||""};
      else{
      const {data:{session}}=await sb.auth.getSession();
      if(!session)throw new Error("sessione scaduta, rientra");
      const res=await fetch("/.netlify/functions/contatto-preventivo",{
        method:"POST",
        headers:{"Content-Type":"application/json","Authorization":"Bearer "+session.access_token},
        body:JSON.stringify({preventivo_id:Number(pid)})
      });
      if(!res.ok)throw new Error(await res.text());
      c=await res.json();
      }
      const tel=dsTelWa(c.telefono);
      box.innerHTML=
        (c.email?`<div><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></div>`:"")
        +(c.telefono?`<div><a href="tel:${esc(c.telefono)}">${esc(c.telefono)}</a>`
          +(tel?` · <a href="https://wa.me/${esc(tel)}" target="_blank" rel="noopener">WhatsApp</a>`:"")+`</div>`:"")
        +((!c.email&&!c.telefono)?"Nessun recapito nella richiesta":"");
    }catch(e){
      box.innerHTML='<span style="color:var(--err)">Non riesco a mostrarli: '+esc(e.message||"riprova")+"</span>";
    }
  }

  /* Il pulsante che porta il cliente dentro il gestionale.
     Prima cerca se il cliente c'e' gia' (stesso telefono, non eliminato):
     senza il controllo, ogni richiesta creerebbe un doppione in rubrica. */
  async function dsCreaPreventivo(pid){
    const r=dsCache.find(x=>String(x.id)===String(pid));
    if(!r){toast("Richiesta non trovata, riprova");return;}
    const mid=curMestiere();
    if(!mid){toast("Apri prima un reparto");return;}
    const contatti=await dsContattiDi(r);

    const nomeCli=dsNomeCli(r);
    const telSec=String(contatti.telefono||"").replace(/\D/g,"");
    let _dsGia=await dsClienteGia(contatti,mid);
    let cliId=_dsGia?_dsGia.id:null;
    if(!cliId){
      const {data:nuovo,error:eC}=await sb.from("gest_clienti").insert({
        user_id:sbUid, mestiere_id:mid, nome:nomeCli, tipo:"privato",
        email:contatti.email||null, telefono:contatti.telefono||null,
        citta:r.citta||null, indirizzo:r.via||null
      }).select("id");
      if(eC||!nuovo||!nuovo.length){
        toast("Non sono riuscito a creare il cliente: "+((eC&&eC.message)||"nessuna riga scritta"));
        return;
      }
      cliId=nuovo[0].id;
      /* 24 nov 2026 — il cliente nuovo entra subito nella tendina delle pratiche */
      try{if(typeof cliCache!=="undefined"&&!cliCache.some(c=>c.id===cliId))cliCache.push({id:cliId,nome:nomeCli,tipo:"privato"});}catch(e){}
      try{if(typeof segnaDaRifare==="function")segnaDaRifare("clienti");}catch(e){}
      toast("Cliente aggiunto in rubrica ✔");
    }

    /* 24 nov 2026 — il cliente che c'era gia' si riconosce dal telefono o
       dall'email. Se in rubrica ha un altro nome lo si dice: prima il
       preventivo nasceva su quel cliente senza una parola. */
    if(_dsGia){
      const _n1=String(_dsGia.nome||"").trim();
      if(_n1&&_n1.toLowerCase()!==nomeCli.toLowerCase())
        toast("Ho usato il cliente che hai già con lo stesso "+(telSec?"telefono":"indirizzo email")+": «"+_n1+"». Se è un'altra persona, cambialo nella tendina «Cliente».");
    }
    closeSheet();
    await prevForm(null,{
      cliente_id:cliId,
      titolo:_dsCosa(r),
      note:dsNotaRichiesta(r)
    });
    /* 18 nov 2026 — «Preventivo fatto» SOLO quando il preventivo e' salvato.
       Prima lo stato cambiava appena si apriva il modulo: premendo Annulla la
       richiesta restava «Preventivo fatto» senza nessun preventivo, e il
       pulsante «Crea il preventivo» spariva. Adesso il modulo porta con se'
       il numero della richiesta (sulla casella del titolo: se il modulo si
       chiude o si rifa', il segno se ne va con lui) e savePrev, a preventivo
       scritto, chiama dsPrevSalvato. */
    const _tit=$("#pv-tit"); if(_tit)_tit.dataset.dalsito=String(r.id);
    rinfresca("clienti");
  }
  /* ⛔ 19 dic 2026 — tre pezzi che servono a «Crea il preventivo» E a Emilia
     (preventivo da una richiesta, dalla chat): stanno in un posto solo. */
  function dsNomeCli(r){return [r.nome,r.cognome].filter(Boolean).join(" ").trim()||"Cliente dal sito";}
  function dsNotaRichiesta(r){
    const desc=[_dsCosa(r),r.descrizione].filter(Boolean).join(" — ");
    return (r._inc?"Richiesta di incarico arrivata da TrovaImpresa il ":"Richiesta arrivata da TrovaImpresa il ")+fdate(_dsData(r))+".\n"+(desc||"");
  }
  /* il cliente che c'e' gia' in rubrica: stesso telefono, o (senza telefono) stessa email. Solo lettura. */
  async function dsClienteGia(contatti,mid){
    const telSec=String((contatti&&contatti.telefono)||"").replace(/\D/g,"");
    if(telSec){
      const {data:gia}=await sb.from("gest_clienti")
        .select("id,nome,telefono").eq("user_id",sbUid).or(_cliOr(mid)).is("eliminato_il",null);
      return (gia||[]).find(c=>String(c.telefono||"").replace(/\D/g,"")===telSec)||null;
    }
    if(contatti&&contatti.email){
      /* 18 nov 2026: senza telefono (incarichi) ogni clic rifaceva il cliente */
      const {data:giaE}=await sb.from("gest_clienti")
        .select("id,nome,email").eq("user_id",sbUid).or(_cliOr(mid)).is("eliminato_il",null);
      const em=String(contatti.email).trim().toLowerCase();
      return (giaE||[]).find(c=>String(c.email||"").trim().toLowerCase()===em)||null;
    }
    return null;
  }
  /* ⛔ 19 dic 2026 — EMILIA FA IL PREVENTIVO DI UNA RICHIESTA. Prepara il
     modulo come «Crea il preventivo», ma NON SCRIVE NIENTE: se il cliente
     non e' in rubrica non lo crea, apre la casella «+ Nuovo cliente» col
     nome gia' scritto (e telefono/email pronti): preme «Aggiungi» lui.
     L'id l'ha gia' controllato il server (deve essere della sua scheda). */
  async function dsPrepDaChat(rid){
    try{
      let r=(dsCache||[]).find(x=>String(x.id)===String(rid));
      if(!r){const l=await dsCarica();if(l){dsCache=l;r=l.find(x=>String(x.id)===String(rid));}}
      if(!r)return null;
      const contatti=await dsContattiDi(r);
      const gia=await dsClienteGia(contatti,curMestiere());
      return {id:String(r.id),nome:dsNomeCli(r),contatti:contatti,citta:r.citta||"",via:r.via||"",
        preset:{cliente_id:gia?gia.id:null,titolo:_dsCosa(r),note:dsNotaRichiesta(r)}};
    }catch(e){return null;}
  }
  window.dsPrepDaChat=dsPrepDaChat;

  async function dsPrevSalvato(pid,prevId){
    if(!pid)return;
    if(await dsSegna(pid,"preventivo",prevId?{preventivo_creato_id:prevId}:null)){
      const r=dsCache.find(x=>String(x.id)===String(pid));
      if(r){r._stato="preventivo";r._prevId=prevId||null;}
    }
    rinfresca("dalsito");
  }
  window.dsPrevSalvato=dsPrevSalvato;

  /* 24 dic 2026 — «Ci ho parlato» / «Non posso», come nei pannelli: scrive e
     avvisa il cliente netlify/functions/richiesta-esito.js. */
  async function dsEsito(pid,esito){
    const r=dsCache.find(x=>String(x.id)===String(pid)); if(!r)return;
    const chi=String(r.nome||"il cliente").trim().split(/\s+/)[0];
    const sito=/\(Richiesta arrivata dal /.test(r.descrizione||"");
    if(esito==="non_posso"&&!(await tiChiedi("Avvisiamo "+chi+" che non puoi seguire il lavoro"+(sito?"":" e proponiamo altri nomi della zona")+". Va bene?",{si:"Sì, non posso",no:"Torna indietro"})))return;
    try{
      const s=await sb.auth.getSession(), tk=s&&s.data&&s.data.session&&s.data.session.access_token;
      const res=await fetch("/.netlify/functions/richiesta-esito",{method:"POST",
        headers:{"Content-Type":"application/json","Authorization":"Bearer "+(tk||"")},
        body:JSON.stringify({tab:r._inc?"incarichi_richieste":"preventivi",id:String(pid),esito:esito})});
      const j=await res.json().catch(()=>({}));
      if(!res.ok||!j.ok){toast(j.error||"Non sono riuscito a salvare. Riprova.");return;}
      r._stato=j.esito||"vista";
      toast(esito==="riapri"?"Riaperta":esito==="parlato"?"Segnato: ci hai parlato":(j.avvisato?"Fatto: abbiamo avvisato "+chi:"Segnato"));
      closeSheet();rinfresca("dalsito");try{contaDalSito();}catch(e){}
    }catch(e){toast("Non sono riuscito a salvare. Controlla la rete e riprova.");}
  }

  async function dsChiudi(pid,riapri){
    /* 24 nov 2026 (collaudo studio): «Riapri» su una richiesta gia' trasformata la
       rimetteva «Vista» e tornava «Crea il preventivo», come se il preventivo non ci
       fosse. Se il preventivo c'e' (si sa quale), torna «Preventivo fatto». */
    const r0=dsCache.find(x=>String(x.id)===String(pid));
    const dove=riapri?((r0&&r0._prevId)?"preventivo":"vista"):"chiusa";
    if(await dsSegna(pid,dove)){
      const r=dsCache.find(x=>String(x.id)===String(pid));
      if(r)r._stato=dove;
      toast(riapri?"Riaperta":"Chiusa ✔");
      rinfresca("dalsito");
    }
  }

  async function renderRichieste(){
    const lista=$("#rq-lista");if(!lista)return;
    const _ta=$("#rq-testo");
    if(_ta&&!_ta._agg){_ta._agg=true;
      document.querySelectorAll("[data-rq-es]").forEach(b=>b.addEventListener("click",()=>{_ta.value=b.dataset.rqEs;_ta.focus();_ta.setSelectionRange(_ta.value.length,_ta.value.length);}));
      if(window.aiMicrofono&&window.aiMicHTML){const m=$("#rq-mic");if(m){m.outerHTML=aiMicHTML("rq-mic");aiMicrofono($("#rq-mic"),_ta,$("#rq-st"));}}
    }
    _rqSegnaViste();          /* apri la sezione = hai visto le risposte */
    if(!sb||!sbUid){lista.innerHTML="";return;}
    const {data,error}=await sb.from("gest_richieste")
      .select("id,testo,stato,risposta,created_at")
      .eq("user_id",sbUid).order("created_at",{ascending:false});
    /* 12 nov 2026 (secondo giro) — regola 20: senza rete non si dice «compariranno» */
    if(error){lista.innerHTML=nonLettaHTML("le tue richieste","richieste");return;}
    const R=data||[];
    if(!R.length){
      lista.innerHTML=`<div class="gal-intro" style="margin-top:22px">Qui sotto compariranno le cose che ci hai chiesto, con lo stato di ognuna.</div>`;
      return;
    }
    const fmt=d=>d?new Date(d).toLocaleDateString("it-IT",{day:"2-digit",month:"2-digit",year:"numeric"}):"";
    lista.innerHTML=`<h3 class="rq-tit">Cosa ci hai chiesto</h3>`+R.map(r=>{
      const st=RQ_STATI[r.stato]||RQ_STATI.ricevuta;
      return `<div class="rq-riga rq-${esc(r.stato||"ricevuta")}">
        <div class="rq-testa">
          <span class="rq-pill" style="background:${st.bg};color:${st.fg}">${st.lab}</span>
          <span class="rq-data">${fmt(r.created_at)}</span>
        </div>
        <div class="rq-testo">${esc(r.testo)}</div>
        ${r.risposta?`<div class="rq-risp"><b>Risposta:</b> ${esc(r.risposta)}</div>`:""}
      </div>`;
    }).join("");
  }

  async function salvaRichiesta(){
    if(!sbUid){toast("Devi essere loggato");return;}
    const ta=$("#rq-testo");
    const testo=(ta?ta.value:"").trim();
    if(testo.length<5){toast("Scrivi cosa ti serve, anche poche parole");return;}
    /* 19 nov 2026 (collaudo) — toccando un esempio e premendo subito «Manda»
       partiva «Mi servirebbe poter» da solo: a me arrivava una richiesta vuota */
    if(Array.prototype.some.call(document.querySelectorAll("[data-rq-es]"),function(b){return testo.replace(/[….\s]+$/,"")===String(b.dataset.rqEs||"").trim();})){
      toast("Finisci la frase: scrivi cosa ti serve");if(ta)ta.focus();return;}
    if(testo.length>2000){toast("Troppo lungo: massimo 2000 caratteri");return;}
    let email="";
    try{const {data:{user}}=await sb.auth.getUser();email=(user&&user.email)||"";}catch(e){}
    const {data,error}=await sb.from("gest_richieste")
      .insert({user_id:sbUid,email,testo}).select("id");
    if(error){toast("Errore: "+error.message);return;}
    if(ta)ta.value="";
    toast("Ricevuto, grazie ✔");
    /* le email partono dal server: se non parte, la richiesta resta comunque salvata */
    try{
      await fetch("/.netlify/functions/richiesta-funzione",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({id:(data&&data[0])?data[0].id:null})
      });
    }catch(e){}
    renderRichieste();
    _rqSegnaViste();
  }

  /* ============================================================
     IL NUMERINO SU «CHIEDI UNA FUNZIONE» — 15 agosto 2026 (12)

     Conta le richieste a cui il fondatore ha risposto e che l'utente non ha
     ancora aperto. Prima l'impresa scriveva, la risposta arrivava, e lei non
     lo sapeva: doveva ripassare di li' per caso.

     ⚠️ Le "viste" stanno nel BROWSER, non nel database, e va detto invece di
     farlo sembrare quello che non e': su gest_richieste l'utente non ha il
     permesso di scrivere (solo leggere e inserire), e aprire quel permesso
     per un numerino vorrebbe dire una regola nuova su una tabella che oggi e'
     chiusa bene. Conseguenza vera: se apre il gestionale da un altro
     computer, il numerino ricompare una volta. Meglio un numero in piu' che
     una risposta non letta.
     ============================================================ */
  /* 19 nov 2026 (collaudo) — prima contava solo le RISPOSTE scritte: se
     dal pannello admin la richiesta passava a «Fatta ✔» o «Per ora non la
     facciamo» senza testo, il numerino restava spento. Adesso si ricorda
     la «firma» di ogni richiesta (stato + risposta): se cambia, e' nuova.
     Le viste della versione 1 (solo numeri) valgono come gia' viste. */
  const RQ_VISTE="ti_risposte_viste_v2", RQ_VISTE_V1="ti_risposte_viste_v1";
  function _rqFirma(r){return String(r.id)+"|"+String(r.stato||"ricevuta")+"|"+String(r.risposta||"").trim();}
  function _rqConta(r){return String(r.risposta||"").trim()!==""||(r.stato&&r.stato!=="ricevuta");}
  function _rqViste(data){
    try{
      const v2=localStorage.getItem(RQ_VISTE);
      if(v2!=null)return JSON.parse(v2||"[]");
      const v1=JSON.parse(localStorage.getItem(RQ_VISTE_V1)||"[]").map(String);
      if(data&&v1.length){
        const f=data.filter(r=>v1.indexOf(String(r.id))>=0).map(_rqFirma);
        localStorage.setItem(RQ_VISTE,JSON.stringify(f));return f;
      }
    }catch(e){}
    return [];
  }
  function _rqSegnaViste(){
    if(!sb||!sbUid)return;
    sb.from("gest_richieste").select("id,stato,risposta").eq("user_id",sbUid)
      .then(({data,error})=>{
        if(error||!data)return;
        const con=data.filter(_rqConta).map(_rqFirma);
        try{localStorage.setItem(RQ_VISTE,JSON.stringify(con));}catch(e){}
        setCnt("#cnt-richieste",0);
      });
  }
  async function contaRichiesteNuove(){
    if(!sb||!sbUid){setCnt("#cnt-richieste",0);return;}
    try{
      const {data,error}=await sb.from("gest_richieste")
        .select("id,stato,risposta").eq("user_id",sbUid);
      /* se la lettura non riesce NON si scrive zero: uno zero falso dice
         "non hai risposte" ed e' la bugia peggiore proprio qui */
      if(error||!data)return;
      const viste=_rqViste(data);
      const n=data.filter(r=>_rqConta(r) && viste.indexOf(_rqFirma(r))<0).length;
      setCnt("#cnt-richieste",n,"attesa");
      _pallinoMenu();
    }catch(e){}
  }

  /* ============================================================
     ASSISTENZA DIRETTA — la chat col fondatore. 15 agosto 2026 (12)

     Stessa tabella dei quattro pannelli pubblici (supporto_messaggi) e stesso
     pannello admin: chi scrive da qui e chi scrive dal pannello finiscono
     nella stessa conversazione. Nessun doppione da tenere allineato.

     COME ARRIVANO I MESSAGGI NUOVI, IN DUE MODI INSIEME
     1) il collegamento vivo di Supabase, che avvisa da solo (gia' acceso sulla
        tabella: verificato il 15 agosto);
     2) un ricontrollo ogni 20 secondi, come rete di sicurezza.
     Il secondo non e' un doppione inutile: in cantiere la linea cade, e quando
     cade il collegamento vivo muore in silenzio — nessun errore, semplicemente
     non arriva piu' niente. Il ricontrollo se ne accorge da solo.

     ⚠️ IL LUCCHETTO NON LO METTE QUESTA PAGINA, LO METTE IL DATABASE.
     Ognuno legge solo le righe dove user_id e' il suo (regola
     supporto_select_own). Anche se qui ci fosse un errore, un'impresa non
     potrebbe vedere la chat di un'altra.
     ============================================================ */
  let asstCache=[], asstCanale=null, asstTimer=null, asstAperta=false, asstInvio=false;

  function _asstOra(d){
    try{return new Date(d).toLocaleTimeString("it-IT",{hour:"2-digit",minute:"2-digit"});}catch(e){return "";}
  }
  function _asstGiorno(d){
    try{
      const q=quando(String(d||"").slice(0,10),{neutro:true});
      return q&&q.testo?q.testo:fdate(String(d||"").slice(0,10));
    }catch(e){return "";}
  }

  function asstDisegna(){
    const box=$("#asst-msgs");if(!box)return;
    if(!asstCache.length){
      box.innerHTML='<div class="asst-vuoto">Qui non c\'è ancora niente.<br>Scrivi il primo messaggio: <b>ti rispondo io</b>, non un robot.</div>';
      return;
    }
    let ultimoGiorno="";
    box.innerHTML=asstCache.map(m=>{
      const g=String(m.created_at||"").slice(0,10);
      let testa="";
      if(g&&g!==ultimoGiorno){ultimoGiorno=g;testa='<div class="asst-giorno">'+esc(_asstGiorno(m.created_at))+'</div>';}
      const mio=!m.da_admin;
      return testa+'<div class="asst-msg '+(mio?"mio":"suo")+'">'+esc(m.messaggio||"")
        +_asstAllegatoHtml(m)
        +'<div class="asst-quando">'+(mio?"tu":"TrovaImpresa")+' · '+esc(_asstOra(m.created_at))
        /* 27 set 2026 — sui tuoi messaggi: «Letto» quando TrovaImpresa li ha aperti */
        +(mio?(m.letto?' · <span style="display:inline-block;background:#fff;border:1px solid rgba(0,0,0,.12);border-radius:10px;padding:1px 8px;font-weight:800;color:#0a84ff">✓✓ Letto</span>':' · <span style="display:inline-block;background:#fff;border:1px solid rgba(0,0,0,.12);border-radius:10px;padding:1px 8px;font-weight:800;color:#6b7280">✓ Inviato</span>'):'')+'</div></div>';
    }).join("");
    box.scrollTop=box.scrollHeight;
    _asstRisolviAllegati();
  }

  /* ---- ALLEGATI (3 settembre 2026) ----
     Il file sta nel bucket privato «supporto-allegati», cartella <uid>/.
     Il link per vederlo e' firmato e dura un'ora: si chiede al momento, e si
     tiene in una mappa per non richiederlo a ogni ridisegno. */
  const _asstUrl={};
  let asstFileScelto=null;
  function _asstEImg(m){return /^image\//.test(m.allegato_tipo||"")||/\.(jpe?g|png|webp|gif|heic)$/i.test(m.allegato||"");}
  function _asstAllegatoHtml(m){
    if(!m.allegato)return "";
    const u=_asstUrl[m.allegato];
    const nome=esc(m.allegato_nome||"allegato");
    if(_asstEImg(m)){
      return '<a class="asst-img" data-path="'+esc(m.allegato)+'" '+(u?'href="'+u+'" target="_blank" rel="noopener"':'')+'>'
        +(u?'<img src="'+u+'" alt="'+nome+'" loading="lazy">':'<span class="asst-file">Carico la foto…</span>')+'</a>';
    }
    return '<a class="asst-file" data-path="'+esc(m.allegato)+'" '+(u?'href="'+u+'" target="_blank" rel="noopener"':'')+'>'
      +'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg> '+nome+'</a>';
  }
  async function _asstRisolviAllegati(){
    if(!sb)return;
    const mancanti=[...new Set(asstCache.filter(m=>m.allegato&&_asstUrl[m.allegato]===undefined).map(m=>m.allegato))];
    if(!mancanti.length)return;
    const {data,error}=await sb.storage.from("supporto-allegati").createSignedUrls(mancanti,3600);
    /* chi non si risolve viene segnato con "" cosi' non si richiede all'infinito */
    mancanti.forEach(pth=>{_asstUrl[pth]="";});
    if(error||!data)return;
    let nuovi=0;
    data.forEach((r,i)=>{if(r&&r.signedUrl){_asstUrl[r.path||mancanti[i]]=r.signedUrl;nuovi++;}});
    if(nuovi&&asstAperta)asstDisegna();
  }
  function asstScegliFile(){const i=$("#asst-file");if(i)i.click();}
  function asstFileCambiato(){
    const i=$("#asst-file");const f=i&&i.files&&i.files[0];
    const chip=$("#asst-chip");
    if(!f){asstFileScelto=null;if(chip){chip.hidden=true;chip.innerHTML="";}return;}
    const ok=/^image\//.test(f.type)||f.type==="application/pdf";
    if(!ok){toast("Puoi allegare solo foto, screenshot o PDF");i.value="";asstFileScelto=null;return;}
    asstFileScelto=f;
    if(chip){
      chip.hidden=false;
      chip.innerHTML='<span>'+esc(f.name)+'</span><button type="button" class="asst-chip-x" data-action="asst-togli-file" title="Togli">×</button>';
    }
  }
  function asstTogliFile(){const i=$("#asst-file");if(i)i.value="";asstFileCambiato();}

  async function asstLeggi(segnaLetti){
    if(!sb||!sbUid)return false;
    const {data,error}=await sb.from("supporto_messaggi")
      .select("id,messaggio,da_admin,letto,created_at,allegato,allegato_nome,allegato_tipo")
      .eq("user_id",sbUid).order("created_at",{ascending:true});
    if(error||!data)return false;
    asstCache=data;
    if(asstAperta)asstDisegna();
    const nonLetti=data.filter(m=>m.da_admin&&!m.letto).length;
    if(segnaLetti&&nonLetti){
      /* si scrive SOLO la colonna «letto»: e' l'unica su cui il database ci
         lascia scrivere (sql/supporto-messaggi-lucchetto.sql), ed e' giusto
         cosi' — il testo delle risposte non deve poterlo toccare nessuno. */
      const r=await sb.from("supporto_messaggi").update({letto:true})
        .eq("user_id",sbUid).eq("da_admin",true).eq("letto",false).select("id");
      if(!r.error&&r.data){asstCache.forEach(m=>{if(m.da_admin)m.letto=true;});}
      setCnt("#cnt-assistenza",0);
    }else{
      setCnt("#cnt-assistenza",nonLetti,"attesa");
    }
    _pallinoMenu();
    return true;
  }

  async function renderAssistenza(){
    const box=$("#asst-msgs");if(!box)return;
    const _at=$("#asst-testo");
    if(_at&&!_at._agg){_at._agg=true;
      /* Invio manda, Maiusc+Invio va a capo: come nel pannello admin e in ogni chat */
      _at.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();asstInvia();}});
      if(window.aiMicrofono&&window.aiMicHTML){const m=$("#asst-mic");if(m){m.outerHTML=aiMicHTML("asst-mic");aiMicrofono($("#asst-mic"),_at,$("#asst-nota"));}}
    }
    asstAperta=true;
    const fi=$("#asst-file");
    if(fi&&!fi._agganciato){fi._agganciato=true;fi.addEventListener("change",asstFileCambiato);}
    if(!sb||!sbUid){box.innerHTML='<div class="asst-vuoto">Accedi per scrivere.</div>';return;}
    if(!asstCache.length)box.innerHTML='<div class="asst-vuoto">Leggo…</div>';
    const ok=await asstLeggi(true);
    if(!ok){
      box.innerHTML=nonLettaHTML("i messaggi","assistenza");   /* 12 nov 2026 — regola 20 */
      return;
    }
    asstDisegna();
    const nota=$("#asst-nota");
    if(nota)nota.textContent="";
    asstVedetta();
  }

  /* la vedetta gira anche quando la chat e' chiusa: il numerino sul pulsante
     deve salire mentre l'utente sta facendo tutt'altro. Si accende una volta
     sola per sessione. */
  function asstVedetta(){
    if(!sb||!sbUid)return;
    if(!asstCanale){
      try{
        asstCanale=sb.channel("assistenza-"+sbUid)
          .on("postgres_changes",
              {event:"INSERT",schema:"public",table:"supporto_messaggi",filter:"user_id=eq."+sbUid},
              function(){ asstLeggi(asstAperta&&tabCorrente()==="assistenza"); })
          .subscribe();
      }catch(e){ asstCanale=null; }   /* resta il ricontrollo qui sotto */
    }
    if(!asstTimer){
      /* ⚠️ 20 secondi e non 2: e' una rete di sicurezza, non il motore. Con 2
         secondi sarebbero 1800 richieste l'ora per ogni impresa collegata,
         per una chat che riceve due messaggi al giorno. */
      asstTimer=setInterval(function(){
        if(document.hidden)return;      /* scheda in secondo piano: non si scomoda nessuno */
        asstLeggi(asstAperta&&tabCorrente()==="assistenza");
      },20000);
    }
  }

  async function asstInvia(){
    if(!sbUid){toast("Devi essere loggato");return;}
    if(asstInvio)return;               /* doppio clic: un messaggio solo */
    const ta=$("#asst-testo");
    let testo=(ta?ta.value:"").trim();
    if(!testo&&!asstFileScelto){toast("Scrivi il messaggio o allega una foto, poi premi Invia");return;}
    if(testo.length>2000){toast("Troppo lungo: massimo 2000 caratteri");return;}
    asstInvio=true;
    /* l'allegato si carica PRIMA di scrivere la riga: se il caricamento
       fallisce non parte un messaggio che parla di una foto che non c'e' */
    let allegato=null,allegatoNome=null,allegatoTipo=null;
    if(asstFileScelto){
      toast("Carico l'allegato…");
      const prep=window.preparaFileUpload?await preparaFileUpload(asstFileScelto,{lato:1600,qualita:0.8}):{file:asstFileScelto,nome:asstFileScelto.name};
      if(prep.errore){asstInvio=false;toast(prep.errore);return;}
      const pulito=String(prep.nome||"allegato").replace(/[^a-zA-Z0-9._-]+/g,"_").slice(-80);
      const path=sbUid+"/"+Date.now()+"-"+pulito;
      const tipo=(prep.file&&prep.file.type)||asstFileScelto.type||"application/octet-stream";
      const up=await sb.storage.from("supporto-allegati").upload(path,prep.file,{contentType:tipo,upsert:false});
      if(up.error){asstInvio=false;toast("Allegato non caricato: "+(up.error.message||"errore"));return;}
      allegato=path;allegatoNome=asstFileScelto.name;allegatoTipo=tipo;
      if(!testo)testo=/^image\//.test(tipo)?"Ti mando una foto":"Ti mando un file";
    }
    /* .select("id") non e' un vezzo: una scrittura fermata dai permessi NON
       da' errore, torna riuscita a vuoto. Senza, la pagina direbbe "mandato"
       e nel database non ci sarebbe niente. */
    const riga={user_id:sbUid,da_admin:false,messaggio:testo,letto:false,origine:"gestionale",
                allegato:allegato,allegato_nome:allegatoNome,allegato_tipo:allegatoTipo};
    let {data,error}=await sb.from("supporto_messaggi").insert(riga).select("id");
    /* 15 agosto 2026 (13) — «origine» dice al pannello admin che questo
       messaggio arriva dal gestionale e non dal sito. Se la colonna non c'e'
       ancora (sql/supporto-origine.sql non lanciato) si rimanda il messaggio
       senza: meglio una conversazione senza etichetta che un'impresa che
       preme Invia e non parte niente. */
    if(error&&/origine|42703|PGRST204|schema cache/i.test((error.code||"")+" "+(error.message||""))){
      delete riga.origine;
      ({data,error}=await sb.from("supporto_messaggi").insert(riga).select("id"));
    }
    asstInvio=false;
    if(error){toast("Non mandato: "+(error.message||"errore"));return;}
    if(!data||!data.length){toast("Non mandato: il database non ha scritto niente. Riprova.");return;}
    if(ta)ta.value="";
    asstTogliFile();
    /* 27 set 2026 — l'email ad Alessio parte dal server (supporto-avviso):
       qui si passa solo il numero del messaggio e il gettone della sessione.
       Se non parte, il messaggio e' comunque salvato: non si dice niente. */
    try{
      const {data:{session}}=await sb.auth.getSession();
      if(session&&data&&data[0])fetch("/.netlify/functions/supporto-avviso",{method:"POST",
        headers:{"Content-Type":"application/json","Authorization":"Bearer "+session.access_token},
        body:JSON.stringify({msg_id:data[0].id})}).catch(()=>{});
    }catch(_){}
    await asstLeggi(false);
    asstDisegna();
    toast("Mandato ✔");
  }

  /* ============================================================
     IL PALLINO SULLE TRE LINEETTE — 15 agosto 2026 (12)
     Sul telefono la barra laterale e' chiusa dietro il pulsante col menu:
     il numerino ci sta dentro e non lo vedrebbe nessuno, cioe' proprio quando
     serve di piu' (uno in cantiere che aspetta una risposta). Il pallino sta
     fuori, sul pulsante che si vede sempre.
     ============================================================ */
  function _pallinoMenu(){
    try{
      const b=document.querySelector(".burger");if(!b)return;
      const n=["#cnt-assistenza","#cnt-richieste"]
        .reduce((s,x)=>{const e=$(x);return s+((e&&e.textContent.trim())?1:0);},0);
      b.classList.toggle("ha-novita",n>0);
      b.title=n>0?"Menu — c'è qualcosa di nuovo per te":"Menu";
    }catch(e){}
  }

  /* ---- mezzi usati su un lavoro (gest_lavoro_mezzi): si salva subito,
         fuori da saveJob(), esattamente come le spese ---- */
  let mezziLavoroId=null;
  async function renderMezziBlock(lavoroId){
    mezziLavoroId=lavoroId;
    const wrap=$("#mezzi-wrap");if(!wrap||!sb||!sbUid)return;
    /* 9 agosto 2026 — a uno studio i Mezzi sono nascosti dal menu, ma questo
       riquadro compariva lo stesso dentro la pratica, e diceva pure
       "aggiungilo dalla scheda Mezzi": una scheda che lui non ha. */
    /* 20 nov 2026 (voce Strumenti, sì di Alex) — adesso lo studio ha la voce
       Strumenti: il riquadro torna, con le sue parole, e propone solo gli
       strumenti (i mezzi allo studio sono nascosti). */
    const _pro=(ruoloUtente==='professionista');
    const _soloStru=_pro&&typeof tabNascosto==="function"&&tabNascosto("mezzi");
    wrap.style.display="block";
    const _lab=wrap.querySelector("label");
    if(_lab)_lab.textContent=_pro?"🔧 Strumenti usati in questa pratica":"🚚 Mezzi e attrezzature usati in questo lavoro";
    const [{data:usati},{data:tutti}]=await Promise.all([
      sb.from("gest_lavoro_mezzi").select("id,mezzo_id").eq("user_id",sbUid).eq("lavoro_id",lavoroId),
      sb.from("gest_mezzi").select("id,nome,targa,categoria").eq("user_id",sbUid).or(_cliOr(curMestiere())).order("nome")
    ]);
    const U=usati||[], T=(tutti||[]).filter(m=>!_soloStru||m.categoria==="attrezzatura"||U.some(x=>x.mezzo_id===m.id));
    const etichetta=m=>esc(m.nome)+(m.targa?" ("+esc(m.targa)+")":"");
    const nomi=Object.fromEntries(T.map(m=>[m.id,etichetta(m)]));
    /* 24 nov 2026 (giro dello studio) — scadenze passate dello strumento/mezzo
       (taratura, revisione…): si vede subito nella pratica che non è in regola */
    let _scadMz={};
    try{
      if(U.length){
        const _oggi=(typeof todayStr==="function")?todayStr():new Date().toISOString().slice(0,10);
        const {data:sc}=await sb.from("gest_scadenze").select("mezzo_id,titolo,tipo,data_scadenza,stato").eq("user_id",sbUid).in("mezzo_id",U.map(x=>x.mezzo_id)).lt("data_scadenza",_oggi);
        (sc||[]).filter(z=>z.stato!=="fatta").forEach(z=>{if(!_scadMz[z.mezzo_id])_scadMz[z.mezzo_id]=z;});
      }
    }catch(e){}
    const _avvMz=id=>{const z=_scadMz[id];return z?` <small style="color:var(--err,#c0392b);font-weight:700">⚠️ ${esc(z.titolo||z.tipo||(_pro?"Taratura":"Scadenza"))} scaduta il ${fdate(z.data_scadenza)}</small>`:"";};
    $("#lm-list").innerHTML=U.length?U.map(x=>`<div class="spesa-row"><span style="flex:1">${nomi[x.mezzo_id]||(_pro?"(strumento eliminato)":"(mezzo eliminato)")}${_avvMz(x.mezzo_id)}</span><button type="button" class="sdel" data-action="lm-del" data-id="${x.id}">🗑</button></div>`).join(""):`<p class="fatt-empty">${_pro?"Nessuno strumento collegato a questa pratica.":"Nessun mezzo collegato a questo lavoro."}</p>`;
    const usati_ids=new Set(U.map(x=>x.mezzo_id));
    const liberi=T.filter(m=>!usati_ids.has(m.id));
    $("#lm-sel").innerHTML=liberi.length
      ?`<option value="">${_pro?"— scegli uno strumento —":"— scegli un mezzo —"}</option>`+liberi.map(m=>`<option value="${m.id}">${etichetta(m)}</option>`).join("")
      :`<option value="">${_pro?(T.length?"Tutti gli strumenti sono già collegati":"Nessuno strumento: aggiungilo dalla voce Strumenti"):(T.length?"Tutti i mezzi sono già collegati":"Nessun mezzo: aggiungilo dalla scheda Mezzi")}</option>`;
  }
  async function mezzoLavoroAdd(){
    if(!sbUid||!mezziLavoroId)return;
    const _pro=(ruoloUtente==='professionista');
    const mezzo_id=$("#lm-sel").value;if(!mezzo_id){toast(_pro?"Scegli uno strumento":"Scegli un mezzo");return;}
    const {data,error}=await sb.from("gest_lavoro_mezzi").insert({user_id:sbUid,lavoro_id:mezziLavoroId,mezzo_id}).select("id");
    if(error){toast("Errore: "+error.message);return;}
    if(!data||!data.length){toast("Non salvato: nessuna riga aggiunta");return;}
    renderMezziBlock(mezziLavoroId);try{renderAttrezzature();renderMezzi();}catch(e){}toast(_pro?"Strumento aggiunto ✔":"Mezzo aggiunto ✔");
  }

  /* SCADENZARIO (solo professionista): tabella gest_scadenze, isolamento user_id+mestiere_id come gest_lavori/gest_clienti */
  /* 9 agosto 2026 — elenco allungato per gli studi: le date che un tecnico non
     può bucare non sono solo "che pratica e'", ma "che cosa scade".
     Per imprese e artigiani l'elenco resta identico a prima. */
  const tipiScadenza=()=>ruoloUtente==='professionista'
    ?["Presentazione pratica","Integrazione richiesta dal Comune","Silenzio-assenso",
      "Inizio lavori","Fine lavori","Proroga","Collaudo","Agibilità",
      "Variante","Deposito sismico","Accatastamento","Rinnovo polizza",
      "Crediti formativi",
      /* 9 agosto 2026 — ora che gli studi hanno la sezione Strumenti: una misura
         presa con uno strumento fuori taratura non vale, e la taratura scade */
      "Taratura strumento","Manutenzione strumento",
      /* 24 nov 2026 (si' di Alex) — la nota del modulo diceva «rinnovo
         dell'iscrizione», ma il tipo non c'era */
      "Iscrizione all'albo",
      "Altro"]
    :[/* 13 dic 2026 — le scadenze di ogni impresa che va in cantiere */
      "Patente a crediti","DURC","Assicurazione","Corso sicurezza","Revisione mezzo","Bollo","Tagliando","Manutenzione programmata","Certificazione",
      "Pagamento fornitore",
      /* 15 agosto 2026 — le cose che scadono addosso a UNA PERSONA. Prima
         finivano in "Attestati e patentini", un campo di testo libero: ci
         scrivevi "muletto" e non scadeva mai. */
      "Patentino","Idoneità sanitaria",
      /* 9 agosto 2026 — le date del cantiere: ora che le scadenze si attaccano
         al lavoro servono anche a imprese e artigiani */
      "Consegna lavori","SAL (stato avanzamento)","Fine lavori","Verifica ponteggio",
      "Altro"];
  let scadCache=[];
