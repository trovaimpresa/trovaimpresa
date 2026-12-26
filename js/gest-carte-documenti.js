// [SPOSTATO] gest-carte-documenti.js: era dentro gest-core.js, righe 4806-5415, spostato identico.
  /* ============================================================
     CARTE AZIENDALI — tabella gest_carte (anagrafica) + gest_carte_movimenti
     (ricariche/spese). Il saldo NON si scrive mai a mano: arriva sempre
     dalla vista gest_carte_saldo (ricariche - spese). DDL: nella chat con
     l'utente, stesso schema di permessi di gest_mezzi (owner + team_read,
     più un team_insert per i movimenti riservato al dipendente titolare
     della carta — vedi RLS "gest_carte_movimenti_team_insert").
     ============================================================ */
  let carteCache=[];
  async function renderCarte(){
    const box=$("#carte-list");if(!box)return;
    if(!cur){box.innerHTML="";return;}
    if(!sb||!sbUid){box.innerHTML=`<div class="empty"><div class="ic">💳</div><p>Nessuna carta</p><small>Accedi per gestire le carte aziendali</small></div>`;return;}
    const mid=curMestiere();
    const [rcs,rsd]=await Promise.all([
      sb.from("gest_carte").select("*").eq("user_id",sbUid).eq("mestiere_id",mid).order("nome"),
      sb.from("gest_carte_saldo").select("carta_id,saldo").eq("user_id",sbUid)
    ]);
    /* 11 nov 2026 — collaudo 3.13: senza rete diceva «nessuna carta» (regola 20) */
    if(letturaKo(rcs,rsd)){listaNonLetta(box,"le carte","carte");return;}
    const cs=rcs.data, sd=rsd.data;
    carteCache=cs||[];
    const saldoMap=Object.fromEntries((sd||[]).map(s=>[s.carta_id,s.saldo]));
    if(!carteCache.length){
      box.innerHTML=tabVuoto("Le carte aziendali",
        "Le carte prepagate che dai ai tuoi. Segni cosa ci spendono e quelle spese entrano da sole nel calcolo dell\u2019utile del mese, insieme alle spese dei lavori.",
        _SVGV+'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg>',
        {t:"+ Aggiungi la prima carta",a:"new-carta"});
      return;
    }
    const dipName=id=>{const d=dipCache.find(x=>String(x.id)===String(id));return d?d.nome:null;};
    const ordinate=[...carteCache].sort((a,b)=>(saldoMap[a.id]||0)-(saldoMap[b.id]||0));
    box.innerHTML=ordinate.map(c=>{
      const saldo=saldoMap[c.id]||0;
      const vuota=saldo<=0;
      const nomeDip=dipName(c.dipendente_id);
      const bloccata=c.stato==="bloccata";
      return `<div class="card ${vuota?"t-err":"t-neutro"}" data-action="carta-dettaglio" data-id="${c.id}" style="cursor:pointer">
        <div class="c-head"><h3>${esc(c.nome)}</h3></div>
        <div class="c-num">${eur(saldo)}</div>
        <div class="c-lab">${vuota?"senza soldi — ricarica la carta":"saldo disponibile"}</div>
        <div class="c-righe">
          <div class="c-r"><span class="c-rt">Titolare</span><span class="c-rv">${nomeDip?esc(nomeDip):"nessuno"}</span></div>
          <div class="c-r"><span class="c-rt">Stato</span><span class="c-rv ${bloccata?"":"ok"}">${bloccata?"Bloccata":"Attiva"}</span></div>
          ${c.scadenza?(function(){const sc=_cartaScadInfo(c.scadenza);return `<div class="c-r"><span class="c-rt">Scade</span><span class="c-rv" style="${sc.col?"color:"+sc.col+";font-weight:700":""}">${sc.testo}</span></div>`;})():""}
        </div>
        <div class="card-acts">${schedaUnPulsante([
          {lab:"Apri",action:"carta-dettaglio",data:{id:c.id}},
          {lab:"✏ Modifica",action:"edit-carta",data:{id:c.id}},
          {lab:"🗑 Elimina",action:"del-carta",data:{id:c.id},del:true}
        ])}</div></div>`;
    }).join("");
  }
  function cartaForm(c){
    const isNew=!c;c=c||{};
    const dipOpts=`<option value="">— nessuno —</option>`+dipCache.map(d=>`<option value="${d.id}" ${String(c.dipendente_id||"")===String(d.id)?"selected":""}>${esc(d.nome)}</option>`).join("");
    /* 9 agosto 2026 — finestra grande a due colonne. Tolti gli stili scritti a
       mano riga per riga: il testo grande nelle finestre lo fa già il CSS
       (blocco "CAMPI DA COMPILARE" in gestionale.css), uguale per tutte. */
    openSheetGrande(isNew?"Nuova carta":"Modifica carta",
      `<div class="sh-cols"><div class="sh-col">
        <div class="sh-b">
        <div class="sh-tit">La carta</div>
        <div class="field"><label>Nome carta</label><input id="ct-nome" value="${esc(c.nome||"")}" placeholder="Es. Carta Mario, Carta cantiere Nord"></div>
        <div class="field"><label>Titolare (chi ce l'ha in tasca)</label><select id="ct-dip">${dipOpts}</select></div>
        <div class="field"><label>Stato</label><select id="ct-stato">
          <option value="attiva" ${(c.stato||"attiva")==="attiva"?"selected":""}>Attiva</option>
          <option value="bloccata" ${c.stato==="bloccata"?"selected":""}>Bloccata</option></select></div>
        ${_cartaScadHTML(c.scadenza)}
        </div>
        </div><div class="sh-col">
        <div class="sh-b">
        <div class="sh-tit">Note</div>
        <div class="field"><textarea id="ct-note" placeholder="Ultime 4 cifre, limite, promemoria... (il numero intero no)">${esc(c.note||"")}</textarea></div>
        <p class="sh-nota">Il saldo non si scrive qui: viene da solo dalle ricariche meno le spese, che si registrano aprendo la carta (pulsante <b>Apri</b>).</p>
        </div>
        </div></div>`,
      ctrTastoHTML('carta')
      +`<button class="btn b-cancel" data-action="close">Annulla</button>
       <button class="btn-primary b-save" data-action="save-carta" data-id="${c.id||""}">${isNew?"Crea":"Salva"}</button>`);
    ctrAscolta('carta');
  }
  /* 19 nov 2026 (si' di Alex, foto prima) — LA SCADENZA DELLA CARTA.
     Mese e anno come sulla carta (03/27); si salva l'ultimo giorno del mese.
     Colonna gest_carte.scadenza (sql/2026-11-19-carte-scadenza.sql). */
  const _MESI_CARTA=["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"];
  function _cartaScadHTML(scad){
    const m=scad?+String(scad).slice(5,7):0, a=scad?+String(scad).slice(0,4):0;
    const y0=new Date().getFullYear(), anni=[];
    for(let y=y0-1;y<=y0+10;y++)anni.push(y);
    if(a&&!anni.includes(a))anni.unshift(a);
    return `<div class="field"><label>Scade il (mese e anno scritti sulla carta)</label>
      <div style="display:flex;gap:10px">
        <select id="ct-scad-m" style="flex:3;min-width:0"><option value="">— mese —</option>${_MESI_CARTA.map((n,i)=>`<option value="${i+1}" ${m===i+1?"selected":""}>${String(i+1).padStart(2,"0")} - ${n}</option>`).join("")}</select>
        <select id="ct-scad-a" style="flex:2;min-width:0"><option value="">— anno —</option>${anni.map(y=>`<option value="${y}" ${a===y?"selected":""}>${y}</option>`).join("")}</select>
      </div>
      <small style="color:var(--testo-2);font-size:14px">La trovi anche nelle Scadenze, e un mese prima te la ricorda l\u2019email del mattino.</small></div>`;
  }
  /* undefined = la casella non c'e'; null = vuota; false = scritta a meta' */
  function _cartaScadLeggi(){
    const sm=$("#ct-scad-m"), sa=$("#ct-scad-a");
    if(!sm||!sa)return undefined;
    const m=+sm.value, a=+sa.value;
    if(!m&&!a)return null;
    if(!m||!a){campoManca(!m?sm:sa,"Scegli tutti e due: il mese e l'anno.");return false;}
    const ult=new Date(a,m,0).getDate();
    return a+"-"+String(m).padStart(2,"0")+"-"+String(ult).padStart(2,"0");
  }
  function _cartaScadInfo(scad){
    const testo=String(scad).slice(5,7)+"/"+String(scad).slice(0,4);
    const oggi=todayStr(), fra30=_giorniDopo(oggi,30);
    if(scad<oggi)return {testo:testo+" — scaduta",col:"var(--err)"};
    if(scad<=fra30)return {testo:testo+" — scade presto",col:"var(--attesa)"};
    return {testo,col:""};
  }

  /* 19 nov 2026 — collaudo Carte: due tocchi su «Crea» facevano due carte */
  let _cartaSalvo=false;
  async function saveCarta(id){
    if(_cartaSalvo)return;
    const nome=$("#ct-nome").value.trim();if(!nome){campoManca($("#ct-nome"),"Manca il nome della carta: scrivilo qui.");return;}
    if(!sbUid){toast("Devi essere loggato");return;}
    const dipendente_id=$("#ct-dip").value||null, stato=$("#ct-stato").value, note=$("#ct-note").value.trim()||null;
    const scad=_cartaScadLeggi(); if(scad===false)return;
    _cartaSalvo=true;
    let data,error,senzaScad=false;
    try{
      const riga={nome,dipendente_id,stato,note};
      if(scad!==undefined)riga.scadenza=scad;
      const scrivi=r=>id
        ?sb.from("gest_carte").update(r).eq("id",id).eq("user_id",sbUid).select("id")
        :sb.from("gest_carte").insert(Object.assign({user_id:sbUid,mestiere_id:curMestiere()},r)).select("id");
      ({data,error}=await scrivi(riga));
      /* la colonna «scadenza» (sql/2026-11-19-carte-scadenza.sql) non c'e'
         ancora: si salva il resto, la carta non si perde */
      if(error&&/scadenza/i.test(error.message||"")&&/column|schema cache/i.test(error.message||"")){
        delete riga.scadenza; senzaScad=scad!=null; ({data,error}=await scrivi(riga));
      }
    }
    finally{_cartaSalvo=false;}
    if(error){toast("Errore: "+error.message);return;}
    if(!data||!data.length){toast("Non salvato: nessuna riga modificata");return;}
    closeSheet();renderCarte();_carteRinfresca();
    if(senzaScad)toast("Carta salvata, ma la scadenza non ancora: manca un aggiornamento del database");
    else toast(id?"Aggiornata":"Carta aggiunta ✔");
  }
  async function delCarta(id){
    if(!sbUid){toast("Devi essere loggato");return;}
    const _c=(carteCache||[]).find(x=>String(x.id)===String(id));
    const _nm=_c&&_c.nome?"la carta «"+_c.nome+"»":"questa carta";
    if(window.cestinoAttivo&&window.cestinoAttivo()){
      if(!(await window.chiediCestino(_nm,"I movimenti restano registrati. La riprendi dal Cestino quando vuoi.")))return;
    }else if(!(await gconfirm("Eliminare "+_nm+"? Anche i movimenti registrati andranno persi.")))return;
    const {data,error}=await sb.from("gest_carte").delete().eq("id",id).eq("user_id",sbUid).select("id");
    if(error){toast("Errore: "+error.message);return;}
    if(!data||!data.length){toast("Non eliminata: nessuna riga rimossa");return;}
    renderCarte();_carteRinfresca();toast(window.cestinoAttivo&&window.cestinoAttivo()?"Carta nel cestino: la riprendi da lì":"Carta eliminata");
  }

  /* 19 nov 2026 — le carte entrano nel Riepilogo, nell'Assistente e nel
     Report: dopo ogni cambio quelle sezioni vanno ridisegnate */
  function _carteRinfresca(){try{if(typeof rinfresca==="function")rinfresca("riepilogo","report");}catch(_){}}

  /* dettaglio carta: saldo + movimenti, si apre dalla lista carte */
  let cartaAttivaId=null, movimentiCartaCache=[];
  async function apriDettaglioCarta(id){
    cartaAttivaId=id;
    const c=carteCache.find(x=>String(x.id)===String(id));if(!c)return;
    const dipName=(dipCache.find(d=>String(d.id)===String(c.dipendente_id))||{}).nome;
    openSheetGrande(`💳 ${esc(c.nome)}`,
      `<p style="color:var(--testo-2);font-size:1.05rem;margin-bottom:16px">${dipName?"Titolare: <b>"+esc(dipName)+"</b>":"Nessun titolare assegnato"}</p>
      <div id="ct-saldo-box" style="font-size:3rem;font-weight:700;margin-bottom:22px">—</div>
      <div style="background:#fafafa;border:1px solid var(--border);border-radius:12px;padding:20px;margin-bottom:22px">
        <div style="font-weight:700;color:#0a2a4d;margin-bottom:14px;font-size:1.1rem">➕ Nuovo movimento</div>
        <div class="row2">
          <div class="field"><label style="font-size:1rem">Tipo</label><select id="mv-tipo" style="font-size:1.05rem;padding:10px">
            <option value="spesa" selected>Spesa (toglie soldi)</option><option value="ricarica">Ricarica (aggiunge soldi)</option></select></div>
          <div class="field"><label style="font-size:1rem">Importo (€)</label><input type="text" id="mv-importo" inputmode="decimal" style="font-size:1.05rem;padding:10px" data-euro></div>
        </div>
        <div class="field"><label style="font-size:1rem">Per cosa</label><input id="mv-causale" placeholder="Es. Viti e tasselli, ricarica mensile..." style="font-size:1.05rem;padding:10px"></div>
        <div class="field"><label style="font-size:1rem">Quando</label><input type="date" id="mv-data" value="${todayStr()}" max="${todayStr()}" style="font-size:1.05rem;padding:10px">
          <small style="color:var(--testo-2);font-size:14px">Di solito \u00e8 oggi: cambiala se la spesa \u00e8 di un altro giorno.</small></div>
        <div class="field" id="mv-lav-box"><label style="font-size:1rem">${ruoloUtente==='professionista'?'Per quale pratica':'Per quale lavoro'}</label><select id="mv-lav" style="font-size:1.05rem;padding:10px"><option value="">— nessuno —</option></select>
          <small style="color:var(--testo-2);font-size:14px">${ruoloUtente==='professionista'?'Se la scegli, la spesa entra nei costi di quella pratica.':'Se lo scegli, la spesa entra nel guadagno di quel lavoro.'}</small></div>
        <button class="btn btn-primary" style="width:100%;font-size:1.05rem;padding:12px" data-action="save-movimento" data-id="${id}">+ Aggiungi movimento</button>
      </div>
      <div id="ct-mov-lista" style="font-size:1.05rem"></div>`,
      `<button class="btn b-cancel" data-action="close">Chiudi</button>`);
    mvLavoriRiempi().then(renderMovimentiCarta,renderMovimentiCarta);
  }
  /* 25 nov 2026 (sì di Alex) — «Per quale lavoro»: i lavori del reparto,
     gli ultimi in cima. Il nome serve anche per scriverlo sotto il movimento. */
  let mvLavNomi={};
  async function mvLavoriRiempi(){
    const sel=$("#mv-lav");if(!sel||!sb||!sbUid)return;
    try{
      const {data}=await sb.from("gest_lavori").select("id,descrizione,stato,created_at").eq("user_id",sbUid).eq("mestiere_id",curMestiere()).order("created_at",{ascending:false}).limit(150);
      const L=(data||[]).sort((a,b)=>((a.stato==="fatto")-(b.stato==="fatto")));
      L.forEach(l=>{mvLavNomi[String(l.id)]=l.descrizione||"";});
      sel.innerHTML='<option value="">— nessuno —</option>'+L.map(l=>'<option value="'+esc(String(l.id))+'">'+esc(l.descrizione||"Senza nome")+(l.stato==="fatto"?" (finito)":"")+'</option>').join("");
      const box=$("#mv-lav-box"),tp=$("#mv-tipo");
      const mostra=()=>{if(box)box.style.display=(L.length&&(!tp||tp.value==="spesa"))?"":"none";};
      mostra();if(tp)tp.addEventListener("change",mostra);
    }catch(_){}
  }
  async function renderMovimentiCarta(){
    const lista=$("#ct-mov-lista"), saldoBox=$("#ct-saldo-box");
    if(!lista||!cartaAttivaId)return;
    const [rmv,rsd]=await Promise.all([
      sb.from("gest_carte_movimenti").select("*").eq("carta_id",cartaAttivaId).order("data",{ascending:false}).order("created_at",{ascending:false}),
      sb.from("gest_carte_saldo").select("saldo").eq("carta_id",cartaAttivaId).maybeSingle()
    ]);
    /* 19 nov 2026 — senza rete diceva «0,00 € SENZA SOLDI» e «Nessun movimento» */
    if(rmv.error||rsd.error){
      if(saldoBox)saldoBox.innerHTML='<span style="font-size:1.1rem;color:var(--err)">Non riesco a leggere il saldo</span>';
      lista.innerHTML='<div style="color:var(--err);font-size:15px;text-align:center;padding:14px">Non riesco a leggere i movimenti: controlla la connessione e riapri la carta.</div>';
      return;
    }
    const mv=rmv.data, sd=rsd.data;
    movimentiCartaCache=mv||[];
    const saldo=(sd&&sd.saldo)||0;
    const vuota=saldo<=0;
    if(saldoBox)saldoBox.innerHTML=`${vuota?'<div style="background:var(--err);color:#fff;font-weight:700;font-size:0.95rem;padding:6px 10px;border-radius:8px;margin-bottom:10px;text-align:center">⚠️ SENZA SOLDI — ricarica la carta</div>':""}<span style="color:${vuota?"var(--err)":"#0a2a4d"}">${eur(saldo)}</span>`;
    /* 27 nov 2026 (giro nuovo, sessione 5) — carta ancora vuota (mai ricaricata):
       il primo movimento e' quasi sempre la ricarica, non una spesa */
    if(!movimentiCartaCache.length){const _tp=$("#mv-tipo");if(_tp&&_tp.value==="spesa"&&!$("#mv-importo").value){_tp.value="ricarica";_tp.dispatchEvent(new Event("change",{bubbles:true}));}}
    if(!movimentiCartaCache.length){lista.innerHTML='<div style="color:var(--testo-2);font-size:15px;text-align:center;padding:14px">Nessun movimento ancora</div>';return;}
    const fmtData=d=>d?new Date(d).toLocaleDateString("it-IT",{day:"2-digit",month:"2-digit",year:"numeric"}):"—";
    lista.innerHTML=movimentiCartaCache.map(m=>{
      const segno=m.tipo==="spesa"?"−":"+";
      const colore=m.tipo==="spesa"?"var(--err)":"var(--ok)";
      return `<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid var(--border)">
        <div>
          <div style="font-weight:600;color:#0a2a4d">${esc(m.causale||(m.tipo==="spesa"?"Spesa":"Ricarica"))}</div>
          <div style="font-size:15px;color:#64748b">${fmtData(m.data)}${m.inserito_da?" · "+esc(m.inserito_da):""}</div>
          ${m.fattura_forn_id?'<div style="font-size:15px;color:#64748b">Pagata una fattura di un fornitore: la spesa conta lì</div>':(m.lavoro_id?'<div style="font-size:15px;color:#64748b">'+(ruoloUtente==='professionista'?'per la pratica':'per il lavoro')+(mvLavNomi[String(m.lavoro_id)]?' «'+esc(mvLavNomi[String(m.lavoro_id)])+'»':'')+'</div>':'')}
        </div>
        <div style="display:flex;align-items:center;gap:10px">
          <div style="font-weight:700;color:${colore}">${segno} ${eur(m.importo)}</div>
          <button data-action="del-movimento" data-id="${m.id}" title="Elimina" style="background:transparent;border:none;cursor:pointer;color:#c0392b">🗑️</button>
        </div>
      </div>`;
    }).join("");
  }
  /* 19 nov 2026 — collaudo Carte: due tocchi su «Aggiungi movimento» = due movimenti */
  /* 27 nov 2026 (giro nuovo, sessione 5) — una spesa piu' grossa di quello che
     c'e' sulla carta: una prepagata non va sotto zero, quindi e' quasi sempre un
     dito scivolato («1.200» invece di «12,00») o una ricarica dimenticata.
     Si chiede, non si blocca. Vale per la spesa, il pieno e la fattura pagata. */
  window.cartaSottoZeroOk=async function(cartaId,importo){
    try{
      if(!cartaId||!(importo>0)||typeof window.tiChiedi!=="function")return true;
      const r=await sb.from("gest_carte_saldo").select("saldo").eq("carta_id",cartaId).maybeSingle();
      if(!r||r.error||!r.data)return true;
      const saldo=+r.data.saldo||0;
      if(saldo-importo>=-0.005)return true;
      let c=(carteCache||[]).find(x=>String(x.id)===String(cartaId));
      /* 28 nov 2026 — Carte mai aperta: carteCache vuota e la domanda diceva
         «Sulla carta» senza nome. Il nome si legge dalla tabella. */
      if(!(c&&c.nome)){try{const _rc=await sb.from("gest_carte").select("nome").eq("id",cartaId).maybeSingle();if(_rc&&_rc.data)c=_rc.data;}catch(_){}}
      return await window.tiChiedi((c&&c.nome?"Su «"+c.nome+"» ":"Sulla carta ")+"ci sono "+eur2(saldo)+": con questa spesa di "+eur2(importo)+" andrebbe sotto zero. Se l'importo è giusto, ricordati di registrare la ricarica.",
        {titolo:"La carta va sotto zero",si:"Sì, l'importo è giusto",no:"No, lo correggo"});
    }catch(_){ return true; }
  };
  let _movSalvo=false;
  async function salvaMovimentoCarta(){
    if(_movSalvo)return;
    if(!cartaAttivaId||!sbUid){toast("Devi essere loggato");return;}
    const tipo=$("#mv-tipo").value;
    const importo=_numIt("#mv-importo")||0;
    if(!importo||importo<=0){campoManca($("#mv-importo"),"Manca l'importo: scrivilo qui, per esempio 12,50.");return;}
    /* lo stesso tetto che c'e' nell'app dell'operaio: e' la stessa colonna del
       database, e un dito appoggiato sullo zero non deve passare da una parte
       e fermarsi dall'altra */
    if(importo>1000000){toast("Importo troppo alto: controlla quello che hai scritto");return;}
    const causale=$("#mv-causale").value.trim()||null;
    /* 19 nov 2026 (si' di Alex) — il giorno del movimento: prima era sempre oggi */
    const _dEl=$("#mv-data"), data=(_dEl&&_dEl.value)||todayStr();
    if(data>todayStr()){campoManca(_dEl,"Questa data non è ancora arrivata: scrivi il giorno in cui l'hai fatta.");return;}
    _movSalvo=true;
    try{
      const _c=(carteCache||[]).find(x=>String(x.id)===String(cartaAttivaId));
      if(tipo==="spesa"&&!(await window.cartaSottoZeroOk(cartaAttivaId,importo))){const _ei=$("#mv-importo");if(_ei){try{_ei.focus();_ei.select();}catch(_){}}return;}
      if(tipo==="spesa"&&_c&&_c.stato==="bloccata"&&typeof window.tiChiedi==="function"
        &&!(await window.tiChiedi("Questa carta è segnata come bloccata.",{titolo:"Registro lo stesso la spesa?",si:"Sì, registra",no:"No"})))return;
      const _lavSel=$("#mv-lav"), lavoro_id=(tipo==="spesa"&&_lavSel&&_lavSel.value)||null;
      const {data:_ins,error}=await sb.from("gest_carte_movimenti").insert({
        user_id:sbUid,carta_id:cartaAttivaId,tipo,importo,causale,data,inserito_da:"Capo",lavoro_id
      }).select("id");
      if(error){toast("Errore: "+error.message);return;}
      if(!_ins||!_ins.length){toast("Non salvato: nessuna riga scritta");return;}
    }finally{_movSalvo=false;}
    $("#mv-importo").value="";$("#mv-causale").value="";if(_dEl)_dEl.value=todayStr();{const _ls=$("#mv-lav");if(_ls)_ls.value="";}
    toast("Movimento registrato ✔");renderMovimentiCarta();renderCarte();_carteRinfresca();
  }
  async function eliminaMovimentoCarta(id){
    if(!sbUid){toast("Devi essere loggato");return;}
    /* 11 nov 2026 — collaudo 3.13: i movimenti NON vanno nel Cestino
       (alimentano il saldo): la domanda dice quale e che sparisce davvero */
    const _m=(movimentiCartaCache||[]).find(x=>String(x.id)===String(id))||{};
    const _nm="«"+(_m.causale||(_m.tipo==="spesa"?"Spesa":"Ricarica"))+"» ("+(_m.tipo==="spesa"?"−\u00a0":"+\u00a0")+String(eur(_m.importo||0)).replace(/ /g,"\u00a0")+")";
    const _ok=(typeof window.tiChiedi==="function")
      ?await window.tiChiedi("Non va nel Cestino: sparisce e il saldo della carta cambia.",{titolo:"Eliminare per sempre "+_nm+"?",si:"Sì, elimina",no:"No",rosso:true})
      :await gconfirm("Eliminare per sempre "+_nm+"? Il saldo della carta cambia.");
    if(!_ok)return;
    const {data,error}=await sb.from("gest_carte_movimenti").delete().eq("id",id).eq("user_id",sbUid).select("id");
    if(error){toast("Errore: "+error.message);return;}
    if(!data||!data.length){toast("Non eliminato: nessuna riga rimossa");return;}
    renderMovimentiCarta();renderCarte();_carteRinfresca();toast("Movimento eliminato");
  }


  /* ============================================================
     RIFORNIMENTI — un pieno per riga, agganciato al MEZZO.
     Le carte restano quello che sono (il portafoglio del dipendente):
     quando si paga con la carta creiamo anche il movimento di spesa e ci
     teniamo il suo id in movimento_id, così se cancelli il rifornimento
     sparisce anche dalla carta e il saldo resta giusto.
     Tabella: gest_rifornimenti + vista gest_mezzi_carburante.
     ============================================================ */
  let rifMezzoId=null, rifCache=[], rifCarte=[], rifOperatori=[];
  const RIF_PAG={carta:{lab:"Carta aziendale",ic:"💳"},buono:{lab:"Buono del distributore",ic:"🎟️"},contanti:{lab:"Contanti",ic:"💶"}};

  async function apriRifornimenti(mezzoId){
    if(!sbUid){toast("Devi essere loggato");return;}
    rifMezzoId=mezzoId;
    const m=mezziCache.find(x=>String(x.id)===String(mezzoId))||{};
    const mid=curMestiere();
    const [{data:ct},{data:op}]=await Promise.all([
      sb.from("gest_carte").select("id,nome,stato").eq("user_id",sbUid).eq("mestiere_id",mid).order("nome"),
      sb.from("gest_operatori").select("id,nome").eq("user_id",sbUid).order("nome")
    ]);
    rifCarte=ct||[]; rifOperatori=op||[];
    const optCarte=rifCarte.map(c=>`<option value="${c.id}">${esc(c.nome)}</option>`).join("");
    const optChi=`<option value="">— chi ha fatto il pieno —</option>`+rifOperatori.map(o=>`<option value="${o.id}">${esc(o.nome)}</option>`).join("");
    const optPag=Object.keys(RIF_PAG).map(k=>`<option value="${k}">${RIF_PAG[k].ic} ${RIF_PAG[k].lab}</option>`).join("");
    openSheetGrande(`⛽ Rifornimenti — ${esc(m.nome||"Mezzo")}`,
      `<div id="rf-riassunto" style="margin-bottom:22px"></div>
      <div style="background:#fafafa;border:1px solid var(--border);border-radius:12px;padding:20px;margin-bottom:22px">
        <div style="font-weight:700;color:#0a2a4d;margin-bottom:14px;font-size:1.1rem">➕ Nuovo pieno</div>
        <div class="row2">
          <div class="field"><label style="font-size:1rem">Giorno</label><input type="date" id="rf-data" value="${todayStr()}" style="font-size:1.05rem;padding:10px"></div>
          <div class="field"><label style="font-size:1rem">Quanto hai speso (€)</label><input type="text" id="rf-importo" inputmode="decimal" placeholder="0" style="font-size:1.05rem;padding:10px" data-euro></div>
        </div>
        <div class="field"><label style="font-size:1rem">Come hai pagato</label><select id="rf-pag" style="font-size:1.05rem;padding:10px">${optPag}</select></div>
        <div class="field" id="rf-carta-box"><label style="font-size:1rem">Con quale carta</label>
          <select id="rf-carta" style="font-size:1.05rem;padding:10px">${optCarte||'<option value="">Nessuna carta registrata</option>'}</select>
          <small style="color:var(--testo-2)">La carta si scala da sola: non riscriverlo nei movimenti.</small></div>
        <div class="row2">
          <div class="field"><label style="font-size:1rem">Distributore</label><input id="rf-distr" placeholder="Es. Q8 via Salaria" style="font-size:1.05rem;padding:10px"></div>
          <div class="field"><label style="font-size:1rem">Chi</label><select id="rf-chi" style="font-size:1.05rem;padding:10px">${optChi}</select></div>
        </div>
        <div class="row2">
          <div class="field"><label style="font-size:1rem">Litri <span style="color:var(--testo-2);font-weight:400">(se vuoi)</span></label><input type="text" id="rf-litri" inputmode="decimal" placeholder="—" style="font-size:1.05rem;padding:10px"></div>
          <div class="field"><label style="font-size:1rem">Chilometri <span style="color:var(--testo-2);font-weight:400">(se vuoi)</span></label><input type="text" id="rf-km" inputmode="numeric" placeholder="—" style="font-size:1.05rem;padding:10px"></div>
        </div>
        <small style="color:var(--testo-2);display:block;margin-bottom:12px">Litri e chilometri servono solo per sapere quanti km fa con un litro. Se hai fretta lasciali vuoti.</small>
        <button class="btn btn-primary" style="width:100%;font-size:1.05rem;padding:12px" data-action="save-rifornimento">+ Registra il pieno</button>
      </div>
      <div id="rf-lista" style="font-size:1.05rem"></div>`,
      `<button class="btn b-cancel" data-action="close">Chiudi</button>`);
    const sel=$("#rf-pag");
    /* 18 nov 2026 — senza nessuna carta registrata partiva su «Carta aziendale»
       e il primo «Registra il pieno» rispondeva «Scegli con quale carta» */
    if(sel&&!rifCarte.length)sel.value="contanti";
    if(sel)sel.addEventListener("change",rifMostraCarta);
    rifMostraCarta();
    renderRifornimenti();
  }

  function rifMostraCarta(){
    const box=$("#rf-carta-box"), sel=$("#rf-pag");
    if(box&&sel)box.style.display=(sel.value==="carta")?"":"none";
  }

  async function renderRifornimenti(){
    const lista=$("#rf-lista"), box=$("#rf-riassunto");
    if(!lista||!rifMezzoId)return;
    const [{data:rf},{data:tot}]=await Promise.all([
      sb.from("gest_rifornimenti").select("id,data,pagamento,distributore,operatore_id,importo,litri,km,movimento_id,foto_path")
        .eq("mezzo_id",rifMezzoId).order("data",{ascending:false}).order("id",{ascending:false}),
      sb.from("gest_mezzi_carburante").select("*").eq("mezzo_id",rifMezzoId).maybeSingle()
    ]);
    rifCache=rf||[];
    const t=tot||{};
    if(box){
      const kml=t.km_litro?`<div><div style="font-size:0.85rem;color:var(--testo-2)">Km con un litro</div><div style="font-weight:700;font-size:1.4rem">${String(t.km_litro).replace(".",",")}</div></div>`:"";
      const buoni=(+t.spesa_buoni||0)>0?`<div><div style="font-size:0.85rem;color:var(--testo-2)">Di cui con buoni</div><div style="font-weight:700;font-size:1.4rem">${eur2(t.spesa_buoni)}</div></div>`:"";
      box.innerHTML=rifCache.length
        ?`<div style="display:flex;gap:26px;flex-wrap:wrap;background:#f4f8ff;border:1px solid var(--border);border-radius:12px;padding:18px">
            <div><div style="font-size:0.85rem;color:var(--testo-2)">Speso in tutto</div><div style="font-weight:700;font-size:1.4rem">${eur2(t.spesa_totale)}</div></div>
            <div><div style="font-size:0.85rem;color:var(--testo-2)">Pieni fatti</div><div style="font-weight:700;font-size:1.4rem">${t.rifornimenti||rifCache.length}</div></div>
            ${buoni}${kml}
          </div>`
        :"";
    }
    if(!rifCache.length){
      lista.innerHTML='<div style="color:#999;text-align:center;padding:18px">Nessun pieno registrato per questo mezzo</div>';
      return;
    }
    const fmtData=d=>d?new Date(d).toLocaleDateString("it-IT",{day:"2-digit",month:"2-digit",year:"numeric"}):"—";
    /* 22 dic 2026 — lo scontrino fotografato dall'operaio (js/op-mezzi.js) */
    const _urlF=(typeof mzFirma==="function")?await mzFirma(rifCache.map(r=>r.foto_path)):{};
    const chi=id=>{const o=rifOperatori.find(x=>String(x.id)===String(id));return o?o.nome:""};
    lista.innerHTML=rifCache.map(r=>{
      const p=RIF_PAG[r.pagamento]||RIF_PAG.contanti;
      const sotto=[fmtData(r.data),p.ic+" "+p.lab,r.distributore?esc(r.distributore):"",chi(r.operatore_id)?"👷 "+esc(chi(r.operatore_id)):""].filter(Boolean).join(" · ");
      const extra=[r.litri?String(r.litri).replace(".",",")+" litri":"", r.km?String(Math.round(+r.km)).replace(/\B(?=(\d{3})+(?!\d))/g,".")+" km":""].filter(Boolean).join(" · ");
      return `<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 0;border-bottom:1px solid var(--border)">
        <div style="min-width:0">
          <div style="font-weight:600;color:#0a2a4d">${eur2(r.importo)}${extra?' <span style="font-weight:400;color:var(--testo-2)">— '+extra+'</span>':''}</div>
          <div style="font-size:0.85rem;color:#999">${sotto}</div>${r.foto_path&&_urlF[r.foto_path]?mzMini(r.foto_path,_urlF):""}
        </div>
        <button data-action="del-rifornimento" data-id="${r.id}" title="Elimina" style="background:transparent;border:none;cursor:pointer;color:#c0392b;font-size:1.1rem">🗑️</button>
      </div>`;
    }).join("");
  }

  /* 27 nov 2026 (giro nuovo, sessione 5) — due tocchi su «Registra il pieno»
     facevano DUE pieni e la carta scalata DUE volte (provato dal vivo). */
  let _rifSalvo=false;
  async function salvaRifornimento(){
    if(_rifSalvo)return;
    _rifSalvo=true;
    try{ await _salvaRifornimento(); } finally{ _rifSalvo=false; }
  }
  async function _salvaRifornimento(){
    if(!rifMezzoId||!sbUid){toast("Devi essere loggato");return;}
    const importo=_numIt("#rf-importo")||0;
    if(!importo||importo<=0){toast("Scrivi quanto hai speso");return;}
    const pagamento=$("#rf-pag").value;
    const carta_id=(pagamento==="carta")?($("#rf-carta").value||null):null;
    if(pagamento==="carta"&&!carta_id){toast("Scegli con quale carta hai pagato");return;}
    const data=$("#rf-data").value||todayStr();
    const distributore=$("#rf-distr").value.trim()||null;
    const operatore_id=$("#rf-chi").value||null;
    const litri=_numIt("#rf-litri");
    const _km=_numIt("#rf-km");
    const km=(_km==null)?null:Math.round(_km);
    const mezzoNome=(mezziCache.find(x=>String(x.id)===String(rifMezzoId))||{}).nome||"Mezzo";
    /* 18 nov 2026 — chilometri piu' bassi di un pieno di prima: quasi sempre un
       dito scivolato, e sballa i «km con un litro». Si chiede, non si blocca. */
    if(km!=null&&typeof window.tiChiedi==="function"){
      const _prima=(rifCache||[]).filter(r=>r.km!=null&&r.data<=data).reduce((mx,r)=>Math.max(mx,+r.km||0),0);
      if(_prima&&km<_prima){
        const _p=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,".");
        if(!(await window.tiChiedi("Hai scritto "+_p(km)+" km, ma un pieno di prima ne aveva "+_p(_prima)+".",{titolo:"I chilometri sono giusti?",si:"Sì, sono giusti",no:"No, li correggo"}))){
          const _ek=$("#rf-km"); if(_ek){ try{_ek.focus();_ek.select();}catch(_){} } return;
        }
      }
    }

    /* se ha pagato con la carta, la carta si scala qui: un posto solo */
    let movimento_id=null;
    if(carta_id&&!(await window.cartaSottoZeroOk(carta_id,importo))){const _ei=$("#rf-importo");if(_ei){try{_ei.focus();_ei.select();}catch(_){}}return;}
    if(carta_id){
      const {data:mv,error:e1}=await sb.from("gest_carte_movimenti").insert({
        user_id:sbUid,carta_id,tipo:"spesa",importo,data,
        causale:"⛽ "+mezzoNome+(distributore?" · "+distributore:""),inserito_da:"Capo"
      }).select("id");
      if(e1){toast("Errore: "+e1.message);return;}
      movimento_id=(mv&&mv[0])?mv[0].id:null;
    }
    const {error}=await sb.from("gest_rifornimenti").insert({
      user_id:sbUid,mestiere_id:curMestiere(),mezzo_id:rifMezzoId,data,pagamento,
      carta_id,movimento_id,distributore,operatore_id,importo,litri,km
    });
    if(error){
      /* se il rifornimento non entra, tolgo anche il movimento appena creato:
         mai lasciare la carta scalata per un pieno che non esiste */
      if(movimento_id)await sb.from("gest_carte_movimenti").delete().eq("id",movimento_id).eq("user_id",sbUid);
      toast("Errore: "+error.message);return;
    }
    /* 27 nov 2026 — i km scritti al pieno sono quelli del cruscotto: se sono piu'
       avanti di quelli che sa il gestionale, diventano i km del mezzo. Cosi' il
       tagliando (Assistente, email del lunedi') li vede, come per le uscite. */
    if(km!=null){
      try{
        const _m=mezziCache.find(x=>String(x.id)===String(rifMezzoId));
        const _ora=(_m&&typeof mzKm==="function")?mzKm(_m):null;
        if(_m&&(_ora==null||km>_ora))await sb.from("gest_mezzi").update({km_attuali:km}).eq("id",rifMezzoId).eq("user_id",sbUid).select("id");
      }catch(_){}
    }
    ["#rf-importo","#rf-litri","#rf-km","#rf-distr"].forEach(s=>{const el=$(s);if(el)el.value="";});
    toast("Pieno registrato ✔");
    renderRifornimenti();renderMezzi();
    if(carta_id)renderCarte();
  }

  async function eliminaRifornimento(id){
    if(!sbUid){toast("Devi essere loggato");return;}
    const r=rifCache.find(x=>String(x.id)===String(id));
    /* 12 nov 2026 — regola 22: i pieni non passano dal Cestino, e si dice */
    if(!(await window.chiediVia(r&&r.data?("il pieno del "+fdate(r.data)):"questo pieno",false)))return;
    const {data,error}=await sb.from("gest_rifornimenti").delete().eq("id",id).eq("user_id",sbUid).select("id");
    if(error){toast("Errore: "+error.message);return;}
    if(!data||!data.length){toast("Non eliminato: nessuna riga rimossa");return;}
    if(r&&r.foto_path)try{await sb.storage.from("gestionale-foto").remove([r.foto_path]);}catch(_){}
    if(r&&r.movimento_id){await sb.from("gest_carte_movimenti").delete().eq("id",r.movimento_id).eq("user_id",sbUid);renderCarte();}
    renderRifornimenti();renderMezzi();toast("Pieno eliminato");
  }


  /* ============================================================
     COSA TI MANCA? — le richieste dell'impresa (gest_richieste).
     Lei scrive, noi rispondiamo cambiando lo stato dal pannello admin.
     Lo stato non lo può toccare: le regole del database glielo impediscono.
     ============================================================ */
  const RQ_STATI={
    ricevuta:{lab:"Ricevuta",bg:"#eef2f7",fg:"#5b6b80"},
    in_lavorazione:{lab:"Ci stiamo lavorando",bg:"#fff3e0",fg:"#b26a00"},
    fatta:{lab:"Fatta ✔",bg:"#e6f6ec",fg:"#1b8a3f"},
    non_faremo:{lab:"Per ora non la facciamo",bg:"#fdecea",fg:"#b3261e"}
  };

  /* ============================================================
     ⛔ 22 agosto 2026 — I DOCUMENTI DEL LAVORO / DELLA PRATICA
     ============================================================
     Copiate riga per riga da quelle dei documenti del fornitore, che dal
     6 settembre 2026 stanno in js/gest-fornitori.js (prima erano qui sopra):
     stessa tabella (`gest_foto`), stesso deposito, stesso modo di aprire e
     di eliminare. Cambia solo il collegamento: `lavoro_id` invece di
     `fornitore_id`, e `tipo:"documento"`.
     ⛔ `tipo:"documento"` NON e' un dettaglio: e' il nome che tiene questi
     file fuori dalla Galleria e dai contatori delle foto. Sta nell'elenco
     `TIPI_NON_FOTO`, in un posto solo.
     ⚠️ Non si comprime niente: preparaFileUpload lascia intatto quello che
     non e' un'immagine, e applica solo il limite dei 15 MB. Una foto invece
     la comprime, ed e' giusto: una planimetria fotografata col telefono pesa
     come otto PDF. */
  let docLavId=null;
  async function renderDocLavoro(lavoroId){
    docLavId=lavoroId||null;
    const wrap=$("#lav-doc-wrap"), box=$("#lav-doc-lista");
    if(!wrap||!box)return;
    if(!docLavId||!sb||!sbUid){wrap.style.display="none";return;}
    wrap.style.display="";
    const {data,error}=await sb.from("gest_foto").select("id,storage_path,nome_file,created_at,categoria")
      .eq("user_id",sbUid).eq("lavoro_id",docLavId).eq("tipo","documento")
      .order("created_at",{ascending:false});
    if(error){box.innerHTML='<div class="campo-aiuto" style="color:var(--attesa)">Non riesco a leggere i documenti: '+esc(error.message||"")+'</div>';return;}
    if(!data||!data.length){box.innerHTML='<div class="campo-aiuto">Nessun documento per ora. Usa il pulsante qui sotto.</div>';return;}
    box.innerHTML=data.map(d=>{
      const nome=d.nome_file||String(d.storage_path||"").split("/").pop()||"documento";
      const quando2=d.created_at?new Date(d.created_at).toLocaleDateString("it-IT",{day:"numeric",month:"long",year:"numeric"}):"";
      return '<div class="doc-riga">'
        +'<span class="doc-ico">'+docCliIcona(nome)+'</span>'
        +'<span class="doc-nome">'+esc(nome)+'<small>'+esc((d.categoria?d.categoria+" · ":"")+quando2)+'</small></span>'
        +'<button type="button" class="btn" data-action="doc-cli-apri" data-id="'+esc(d.id)+'">Apri</button>'
        +'<button type="button" class="btn b-del" data-action="lav-doc-del" data-id="'+esc(d.id)+'">Elimina</button>'
        +'</div>';
    }).join("");
  }
  async function uploadDocLavoro(files){
    if(!files||!files.length||!docLavId)return;
    if(!sbUid){toast("Devi essere loggato");return;}
    /* 16 dic 2026 — Rifiuti del cantiere: «Bolla del fornitore (DDT)» o «Formulario rifiuti (FIR)», se scelto dal pulsante */
    const cat=window._lavDocCat||null;window._lavDocCat=null;
    let ok=0;
    for(const file of Array.from(files)){
      const pr=await preparaFileUpload(file);
      if(pr.errore){toast(pr.errore);continue;}
      const safe=String(pr.nome||"documento").replace(/[^a-zA-Z0-9._-]/g,"_");
      const path=sbUid+"/"+docLavId+"/doc/"+Date.now()+"_"+safe;
      const {error:up}=await sb.storage.from("gestionale-foto").upload(path,pr.file);
      if(up){toast("Non caricato: "+up.message);continue;}
      /* ⚠️ come dappertutto: se la riga non si scrive, il file nel deposito
         resta orfano e non lo vede piu' nessuno. Si toglie subito. */
      const {error:ins}=await sb.from("gest_foto").insert(Object.assign({user_id:sbUid,lavoro_id:docLavId,tipo:"documento",operatore:"Capo",storage_path:path,nome_file:pr.nome||safe},cat?{categoria:cat}:{}));
      if(ins){await _fileOrfano("gestionale-foto",path);toast("Non registrato: "+ins.message);continue;}
      ok++;
    }
    if(ok)toast(ok+(ok===1?" documento caricato ✔":" documenti caricati ✔"));
    /* ⚠️ con l'await: senza, il messaggio arriva mentre l'elenco e' ancora
       quello di prima. Trovato dal banco, non a occhio. */
    await renderDocLavoro(docLavId);
  }
  async function lavDocElimina(id){
    /* 12 nov 2026 — regola 22: la domanda dice il nome del documento */
    const {data:r}=await sb.from("gest_foto").select("storage_path,nome_file").eq("id",id).eq("user_id",sbUid).maybeSingle();
    if(!(await window.chiediVia(r&&r.nome_file?("«"+String(r.nome_file).slice(0,80)+"»"):"questo documento",true,"Lo riprendi dal Cestino quando vuoi.")))return;
    /* la .select('id') fa da cancello: se la RLS blocca, PostgREST tocca zero
       righe e risponde OK — senza questo si direbbe «eliminato» a vuoto. */
    const {data:okD,error}=await sb.from("gest_foto").delete().eq("id",id).eq("user_id",sbUid).select("id");
    if(error){toast("Errore: "+error.message);return;}
    if(!okD||!okD.length){toast("Non eliminato: nessuna riga trovata. Riprova.");return;}
    /* col cestino il file NON si tocca: se no il ripristino darebbe un documento rotto */
    if(r&&r.storage_path&&!(window.cestinoAttivo&&window.cestinoAttivo())){try{await sb.storage.from("gestionale-foto").remove([r.storage_path]);}catch(e){}}
    /* 19 nov 2026 (voce Pratiche) — come nei Clienti: va nel Cestino, e lo si dice */
    await renderDocLavoro(docLavId);toast((window.cestinoAttivo&&window.cestinoAttivo())?"Documento nel cestino: lo riprendi da lì":"Documento eliminato");
  }

  async function fattfForm(f){
    const isNew=!(f&&f.id);f=f||{};
    window._tornaPraticaDaFf=null;   /* lo rimette lavFfApri, se si arriva dalla pratica */
    /* 20 nov 2026 — il fornitore della fattura deve stare nella tendina: se la
       lista in memoria e' vecchia (o vuota) si rilegge. Prima la tendina
       restava sul primo nome e al Salva la fattura cambiava fornitore. */
    if(f.fornitore_id&&sb&&sbUid&&!(fornCache||[]).some(x=>String(x.id)===String(f.fornitore_id))){
      try{const {data:fo}=await sb.from("gest_fornitori").select("*").eq("user_id",sbUid).eq("mestiere_id",curMestiere()).order("created_at",{ascending:false});if(fo)fornCache=fo;}catch(e){}
    }
    /* 26 set 2026 — prima qui si fermava: «Prima aggiungi un fornitore».
       Con la foto della fattura il fornitore lo si aggiunge da li', con un
       tocco: quindi il modulo si apre lo stesso, con la tendina vuota. */
    const fops=(fornCache.length?'':'<option value="">— nessun fornitore ancora —</option>')+fornCache.map(x=>'<option value="'+x.id+'" '+(String(f.fornitore_id||'')===String(x.id)?'selected':'')+'>'+esc(x.nome)+'</option>').join("");
    const _pro=(typeof ruoloUtente!=="undefined"&&ruoloUtente==="professionista");
    let lavOps='<option value="">'+(_pro?'— nessuna —':'— nessuno —')+'</option>';
    if(sb&&sbUid){
      const {data:lv}=await sb.from("gest_lavori").select("id,descrizione").eq("user_id",sbUid).eq("mestiere_id",curMestiere()).order("data_prevista",{ascending:false}).limit(100);
      lavOps+=(lv||[]).map(l=>'<option value="'+l.id+'" '+(String(f.lavoro_id||'')===String(l.id)?'selected':'')+'>'+esc(l.descrizione||(_pro?'Pratica':'Lavoro'))+'</option>').join("");
      /* ⛔ 20 nov 2026 (studio, voce Fornitori, provato dal vivo) — se il lavoro
         collegato non e' nella tendina (nel Cestino, o oltre i 100 piu'
         recenti), la tendina restava su «nessuno» e al Salva il collegamento
         SPARIVA in silenzio: rimesso a posto il lavoro, la fattura non contava
         piu' nel suo margine. Adesso il collegamento resta, scritto per quello
         che e'. */
      if(f.lavoro_id&&!(lv||[]).some(l=>String(l.id)===String(f.lavoro_id))){
        let nomeL="";
        try{ const lr=await (sb.raw?sb.raw("gest_lavori"):sb.from("gest_lavori")).select("descrizione,eliminato_il").eq("id",f.lavoro_id).eq("user_id",sbUid).maybeSingle();
             if(lr&&lr.data)nomeL=(lr.data.descrizione||"")+(lr.data.eliminato_il?" (nel cestino)":""); }catch(e){}
        lavOps+='<option value="'+esc(String(f.lavoro_id))+'" selected>'+esc(nomeL||(_pro?"Pratica collegata":"Lavoro collegato"))+'</option>';
      }
    }
    openSheetGrande(isNew?'Fattura da pagare':'Modifica fattura',
      '<div class="sh-cols"><div class="sh-col">'
      +(isNew&&typeof ffFotoHTML==="function"?ffFotoHTML():'')
      +'<div class="sh-b">'
      +'<div class="sh-tit">La fattura</div>'
      +'<div class="field"><label>Fornitore</label><select id="ff-forn">'+fops+'</select>'
      +(fornCache.length?'':'<div class="campo-aiuto">Con la foto qui sopra lo aggiungo io. A mano: <button type="button" class="aic-link" data-action="new-forn-da-ff">+ Nuovo fornitore</button></div>')
      +'</div>'
      +'<div class="row2">'
      +'<div class="field"><label>Numero della sua fattura</label><input id="ff-num" value="'+esc(f.numero||'')+'" placeholder="Es. 124/2026"></div>'
      +'<div class="field"><label>Data fattura</label><input type="date" id="ff-data" value="'+(f.data||todayStr())+'"></div></div>'
      +'<div class="row2">'
      +'<div class="field"><label>Importo (€)</label><input type="text" id="ff-imp" inputmode="decimal" value="'+(f.importo?_numTesto(f.importo):'')+'" placeholder="0" data-euro></div>'
      +'<div class="field"><label>La paghi entro</label><input type="date" id="ff-scad" value="'+(f.scadenza||'')+'"></div></div>'
      +'</div>'
      +'</div><div class="sh-col">'
      +'<div class="sh-b">'
      +'<div class="sh-tit">Collegamenti e note</div>'
      +'<p class="sh-nota" style="margin-top:0">'+(_pro
        ?'Se la colleghi a una pratica, il suo importo entra <b>da solo</b> nel margine di quella pratica, su una riga sua. <b>Non riscriverla anche fra le Spese</b>: la conteresti due volte.'
        :'Se la colleghi a un lavoro, il suo importo entra <b>da solo</b> nel margine di quel lavoro, su una riga sua. <b>Non riscriverla anche fra le Spese</b>: la conteresti due volte.')+'</p>'
      +'<div class="field"><label>'+(_pro?'Pratica collegata (facoltativo)':'Lavoro collegato (facoltativo)')+'</label><select id="ff-lav">'+lavOps+'</select></div>'
      +'<div class="field"><label>Note</label><textarea id="ff-note" placeholder="Es. sabbia e cemento per il bagno di Via Roma">'+esc(f.note||'')+'</textarea></div>'
      +'</div>'
      /* 10 nov 2026 — la merce comprata, riga per riga (js/gest-acquisti.js).
         20 nov 2026 (si' di Alex): allo studio no, non compra merce */
      +(!_pro&&typeof acqBoxHTML==="function"?acqBoxHTML():'')
      +'</div></div>',
      ctrTastoHTML('fattfornitore')
      +'<button class="btn b-cancel" data-action="close">Annulla</button>'
      +'<button class="btn-primary b-save" data-action="save-fattf" data-id="'+(f.id||'')+'">'+(isNew?'Aggiungi':'Salva')+'</button>');
    ctrAscolta('fattfornitore');
    if(isNew&&typeof ffFotoVia==="function")ffFotoVia();
    if(typeof acqTesta==="function")acqTesta();
    if(!isNew&&typeof acqBoxCarica==="function")acqBoxCarica(f.id);
  }
  let fattfSalvo=false;   /* 19 nov 2026: due tocchi su «Aggiungi» facevano DUE fatture da pagare (provato dal vivo) */
  async function saveFattf(id){
    if(fattfSalvo)return;
    fattfSalvo=true;
    const _bs=document.querySelector('#sheet [data-action="save-fattf"]');if(_bs)_bs.disabled=true;
    try{ await _saveFattf(id); }
    finally{ fattfSalvo=false; if(_bs&&document.body.contains(_bs))_bs.disabled=false; }
  }
  async function _saveFattf(id){
    if(!sbUid){toast("Devi essere loggato");return;}
    const fornitore_id=$("#ff-forn").value;if(!fornitore_id){toast("Scegli il fornitore");return;}
    const importo=_numIt("#ff-imp")||0;
    if(!(importo>0)){
      /* 10 nov 2026 — una BOLLA non ha importo: non e' una fattura da
         pagare. Si salva solo la merce, che va negli Acquisti del mese. */
      if(!id&&typeof acqLeggi==="function"&&acqLeggi().length){
        const nb=await acqSalva(null,{fornitore_id,lavoro_id:$("#ff-lav").value||null,data:$("#ff-data").value||todayStr()},false);
        if(nb<0)return;
        if(typeof ffFotoAllega==="function")ffFotoAllega(fornitore_id);
        closeSheet();toast("Bolla registrata: la merce è negli Acquisti del mese ✔");return;
      }
      toast("Scrivi l'importo della fattura, per esempio 1.200,50");return;
    }
    /* 19 nov 2026 — stesso numero dallo stesso fornitore: quasi sempre e' la
       stessa fattura scritta due volte (e pagata due volte). Si chiede prima. */
    const _num=$("#ff-num").value.trim();
    if(!id&&_num&&(fattfCache||[]).some(x=>String(x.fornitore_id)===String(fornitore_id)&&String(x.numero||"").trim().toLowerCase()===_num.toLowerCase())){
      if(!(await gconfirm("Di questo fornitore hai già la fattura n. "+_num+".\n\nLa registro lo stesso?")))return;
    }
    const row={fornitore_id,numero:$("#ff-num").value.trim()||null,data:$("#ff-data").value||todayStr(),
      importo,scadenza:$("#ff-scad").value||null,lavoro_id:$("#ff-lav").value||null,note:$("#ff-note").value.trim()||null};
    /* 27 nov 2026 (giro nuovo, sessione 5) — senza «La paghi entro» la fattura non
       andava né in Scadenze né nel Calendario. Fattura NUOVA lasciata vuota:
       30 giorni dalla data (il termine di legge se non c'e' scritto altro), e si dice. */
    let _scad30=false;
    if(!id&&!row.scadenza&&typeof _giorniDopo==="function"){row.scadenza=_giorniDopo(row.data,30);_scad30=true;}
    const {data,error}=id
      ?await sb.from("gest_fatture_fornitori").update(row).eq("id",id).eq("user_id",sbUid).select("id")
      :await sb.from("gest_fatture_fornitori").insert(Object.assign({},row,{user_id:sbUid,mestiere_id:curMestiere(),stato:"da_pagare"})).select("id");
    if(error){toast("Errore: "+error.message);return;}
    if(!data||!data.length){toast("Non salvato: nessuna riga modificata. Riprova.");return;}
    /* 25 nov 2026 — pagata con la carta: il movimento segue importo e lavoro */
    if(id&&typeof ffCartaAllinea==="function")await ffCartaAllinea(id);
    /* la foto letta dall'AI resta fra i documenti del fornitore */
    if(!id&&typeof ffFotoAllega==="function")ffFotoAllega(fornitore_id);
    /* la merce comprata: si salva con la fattura (prima di chiudere, perche'
       le righe si leggono dal modulo) */
    let nAcq=0;
    /* senza il riquadro (studio) non si tocca la merce: acqSalva la cancellerebbe */
    if(typeof acqSalva==="function"&&document.getElementById("acq-box"))nAcq=await acqSalva(data[0].id,row,!!id);
    const _tp=window._tornaPraticaDaFf;window._tornaPraticaDaFf=null;
    closeSheet();renderFornitori();rinfresca("riepilogo");
    /* 20 nov 2026 — aperta dalla pratica: si torna nella pratica */
    if(_tp&&typeof lavoroApri==="function"){await lavoroApri(_tp);toast(id?"Aggiornata ✔":"Fattura registrata ✔");return;}
    /* 11 nov 2026 — appena registrata, la fattura si confronta con le bolle
       dello stesso fornitore nello stesso mese (stessa bfConfronta di
       «Acquisti del mese»). Torna: spunta verde. Merce in piu' o che non e'
       in nessuna bolla: X rossa che resta finche' non la tocchi. Nessuna
       bolla: non si dice niente, non c'e' niente da confrontare. */
    if(nAcq>0&&fornitore_id&&typeof bfControllaFattura==="function"&&await bfControllaFattura(fornitore_id,row.data||todayStr()))return;
    toast(id?"Aggiornata ✔":(_scad30?"Fattura registrata ✔ · da pagare entro il "+fdate(row.scadenza)+" (30 giorni): se è un'altra data, cambiala":"Fattura registrata ✔"));
  }

  /* ============================================================
     RICHIESTE DAL SITO — 15 agosto 2026

     Le richieste NON si copiano da nessuna parte: si leggono direttamente da
     public.preventivi, che ha gia' la sua regola di sicurezza
       preventivi_impresa_select -> EXISTS (imprese WHERE id=impresa_id AND user_id=auth.uid())
     cioe' ogni impresa vede SOLO quelle arrivate a lei. Nessun filtro da
     scrivere qui: se lo scrivessi a mano sarebbe una seconda copia della
     regola, e le due copie prima o poi si scollano.

     Lo stato sta in gest_dalsito. "nuova" NON si scrive: e' l'assenza di riga.

     I contatti del cliente (email e telefono) NON sono leggibili dal
     database: sono revocati per tutti. Si chiedono a contatto-preventivo.js,
     esattamente come fa il pannello. Cosi' se un giorno torna una regola sui
     piani, vale automaticamente anche qui.
     ============================================================ */
  const DS_STATI={
    nuova:      {lab:"Nuova",            bar:"da_fare",  tono:"t-attesa", bg:"var(--attesa-bg)", fg:"var(--attesa)"},
    vista:      {lab:"Vista",            bar:"in_corso", tono:"t-neutro", bg:"var(--info-bg)",   fg:"var(--info)"},
    preventivo: {lab:"Preventivo fatto", bar:"fatto",    tono:"t-ok",     bg:"var(--ok-bg)",     fg:"var(--ok)"},
    chiusa:     {lab:"Chiusa",           bar:"fatto",    tono:"t-neutro", bg:"var(--sfondo)",    fg:"var(--testo-2)"},
    /* 8 nov 2026: risposta mandata dal pannello (preventivi.risposta_at) */
    risposto:   {lab:"Risposto dal sito", bar:"fatto",    tono:"t-ok",     bg:"var(--ok-bg)",     fg:"var(--ok)"},
    /* 24 dic 2026: colonna `esito`, la scrive netlify/functions/richiesta-esito.js */
    parlato:    {lab:"Ci hai parlato",   bar:"fatto",    tono:"t-ok",     bg:"var(--ok-bg)",     fg:"var(--ok)"},
    non_posso:  {lab:"Non puoi",         bar:"fatto",    tono:"t-neutro", bg:"var(--sfondo)",    fg:"var(--testo-2)"}
  };
  /* Le viste devono coprire TUTTI gli stati: una richiesta con il preventivo
     gia' fatto finiva solo in "Tutte" e sembrava sparita. */
  const DS_VISTE=[{k:"da_fare",lab:"Da fare"},{k:"fatte",lab:"Fatte"},{k:"tutte",lab:"Tutte"}];
  let dsCache=[], dsFilter="da_fare", dsMieIds=[]; /* 7 nov 2026: «Nuove» tolta, era quasi uguale a «Da fare» */

  const _dsData=r=>String(r.created_at||"").slice(0,10);
  const _dsCosa=r=>r.categoria_lavoro||r.tipo_lavoro||"Richiesta di preventivo";
  const _dsSt=r=>DS_STATI[r._stato]||DS_STATI.nuova;
  /* 24 nov 2026 — l'urgenza arriva dal modulo come codice (bassa/media/alta):
     si scrive con le parole che il cliente ha scelto. */
  const DS_URG={bassa:"Nessuna fretta",media:"Entro qualche settimana",alta:"Urgente"};
  /* 24 dic 2026 — come vuole essere contattato (lo sceglie il cliente nel modulo) */
  const DS_COME={telefono:"Telefono",whatsapp:"WhatsApp",email:"Email"};
  const _dsUrg=u=>{const k=String(u||"").trim().toLowerCase();return DS_URG[k]||String(u||"");};

  async function dsCarica(){
    if(!sb||!sbUid)return [];
    /* 8 nov 2026: SOLO le richieste mandate alla TUA scheda. Prima si fidava
       della regola del database, ma il fondatore per quella regola vede le
       richieste di TUTTO il sito: nel suo gestionale finivano i clienti delle
       altre imprese (Trieste, Ottaviano...). */
    const mie=await sb.from("imprese").select("id").eq("user_id",sbUid);
    /* 11 nov 2026 — collaudo 3.16: senza rete diceva «ancora nessuna
       richiesta» (regola 20). null = non letto, e lo dice. */
    if(!mie||mie.error)return null;
    const ids=((mie&&mie.data)||[]).map(x=>x.id);
    dsMieIds=ids;
    if(!ids.length)return [];
    const [r1,r2]=await Promise.all([
      sb.from("preventivi")
        .select("id,nome,cognome,citta,via,categoria_lavoro,tipo_lavoro,descrizione,data_preferita,urgenza,budget,foto,mq,piano,note_aggiuntive,risposta_at,visto_il,created_at,esito,contatto,appuntamento")
        .in("impresa_id",ids)
        .order("created_at",{ascending:false}).limit(300),
      sb.from("gest_dalsito").select("preventivo_id,stato,preventivo_creato_id").eq("user_id",sbUid)
    ]);
    if(r1.error)return null;
    const m={};(r2.data||[]).forEach(s=>{m[String(s.preventivo_id)]=s;});
    return (r1.data||[]).map(r=>{
      const s=m[String(r.id)];
      /* 8 nov 2026 — uno stato solo col pannello: se l'impresa ha gia' risposto
         dal pannello e qui non l'ha ne' chiusa ne' trasformata, vale «Risposto». */
      let st=(s&&s.stato)||"nuova";
      if(st==="nuova"&&r.visto_il)st="vista";          /* letta dal pannello («Ho visto») */
      if(r.risposta_at&&(st==="nuova"||st==="vista"))st="risposto";
      if(r.esito&&(st==="nuova"||st==="vista"))st=r.esito;
      return Object.assign({},r,{_stato:st,_prevId:(s&&s.preventivo_creato_id)||null});
    }).concat(await dsIncarichi(ids))
      .sort((a,b)=>String(b.created_at||"").localeCompare(String(a.created_at||"")));
  }

  /* 8 nov 2026 — LE RICHIESTE DI INCARICO DEGLI STUDI TECNICI.
     Ai professionisti il cliente non manda un «preventivo» ma un incarico
     (tabella incarichi_richieste, id uuid). Lo stato sta nella riga stessa
     (colonna stato: nuova / vista / preventivo / chiusa / risposta_inviata),
     cosi' pannello e gestionale leggono la stessa cosa. Email e telefono
     si leggono direttamente: la regola del database li fa vedere solo al
     professionista a cui e' mandata. Per imprese e artigiani torna vuoto. */
  async function dsIncarichi(ids){
    try{
      /* 24 nov 2026: preventivo_creato_id = il preventivo nato dalla richiesta.
         Se la colonna manca si rilegge senza (paracadute). */
      const _q=c=>sb.from("incarichi_richieste").select(c)
        .in("professionista_id",ids).order("created_at",{ascending:false}).limit(300);
      const _base="id,nome,email,telefono,prestazione,comune,urgenza,note,documenti,stato,risposta,onorario,risposta_at,visto_il,created_at,esito,contatto,appuntamento";
      let r=await _q(_base+",preventivo_creato_id");
      if(r.error)r=await _q(_base);
      if(r.error)return [];
      return (r.data||[]).map(x=>{
        let st=["vista","preventivo","chiusa"].includes(x.stato)?x.stato:"nuova";
        if(st==="nuova"&&x.visto_il)st="vista";
        if(x.risposta_at&&(st==="nuova"||st==="vista"))st="risposto";
        if(x.esito&&(st==="nuova"||st==="vista"))st=x.esito;
        return {id:String(x.id),_inc:true,nome:x.nome,citta:x.comune,categoria_lavoro:x.prestazione,
          descrizione:x.note,urgenza:x.urgenza,risposta_at:x.risposta_at,visto_il:x.visto_il,
          created_at:x.created_at,email:x.email,telefono:x.telefono,contatto:x.contatto,appuntamento:x.appuntamento,
          documenti:Array.isArray(x.documenti)?x.documenti:[],_stato:st,_prevId:x.preventivo_creato_id||null,
          risposta:x.risposta||"",onorario:x.onorario||""};
      });
    }catch(e){return [];}
  }
  const dsEInc=pid=>{const r=dsCache.find(x=>String(x.id)===String(pid));return !!(r&&r._inc);};

  /* Segna lo stato. Ogni scrittura verificata con .select("id"): senza,
     una scrittura bloccata dalle regole e' identica a una riuscita. */
  async function dsSegna(pid,stato,extra){
    if(!sb||!sbUid)return false;
    if(dsEInc(pid)){
      /* incarico: lo stato sta nella riga stessa, la vede anche il pannello */
      const agg={stato:stato};
      const r0=dsCache.find(x=>String(x.id)===String(pid));
      if(r0&&!r0.visto_il)agg.visto_il=new Date().toISOString();
      /* 24 nov 2026: il preventivo nato dalla richiesta (per «Apri il preventivo») */
      if(extra&&extra.preventivo_creato_id)agg.preventivo_creato_id=extra.preventivo_creato_id;
      let {data,error}=await sb.from("incarichi_richieste").update(agg).eq("id",String(pid)).select("id");
      if(error&&agg.preventivo_creato_id&&/preventivo_creato_id/.test(error.message||"")){
        delete agg.preventivo_creato_id;
        ({data,error}=await sb.from("incarichi_richieste").update(agg).eq("id",String(pid)).select("id"));
      }
      if(error||!data||!data.length){
        toast("Non sono riuscito a salvare: "+((error&&error.message)||"nessuna riga scritta"));
        return false;
      }
      if(r0&&agg.visto_il)r0.visto_il=agg.visto_il;
      return true;
    }
    const riga=Object.assign({user_id:sbUid,preventivo_id:Number(pid),stato:stato,letta_il:new Date().toISOString()},extra||{});
    const {data,error}=await sb.from("gest_dalsito")
      .upsert(riga,{onConflict:"user_id,preventivo_id"}).select("id");
    if(error||!data||!data.length){
      toast("Non sono riuscito a salvare: "+((error&&error.message)||"nessuna riga scritta"));
      return false;
    }
    /* 8 nov 2026: vista qui = vista anche nel pannello (spegne l'avviso rosso) */
    try{ await sb.rpc("segna_preventivo_visto",{p_id:Number(pid)}); }catch(e){}
    return true;
  }

  function dsVoci(r){
    const v=[];
    if(r._stato!=="preventivo")v.push({lab:"🧾 Crea il preventivo",action:"ds-prev",data:{id:r.id},top:true,prima:true});
    /* 18 nov 2026 (si' di Alex): dalla richiesta gia' trasformata si apre il SUO preventivo */
    else if(r._prevId)v.push({lab:"🧾 Apri il preventivo",action:"ds-prev-apri",data:{id:r.id},top:true,prima:true});
    v.push({lab:"📇 Vedi i contatti",action:"ds-apri",data:{id:r.id}});
    v.push({sep:true});
    /* 24 dic 2026: gli stessi tasti dei pannelli */
    if(r._stato==="nuova"||r._stato==="vista"){
      v.push({lab:"✓ Ci ho parlato",action:"ds-parlato",data:{id:r.id}});
      v.push({lab:"✕ Non posso",action:"ds-nonposso",data:{id:r.id}});
    }else if(r._stato==="parlato"||r._stato==="non_posso")v.push({lab:"↩ Da rispondere di nuovo",action:"ds-esitovia",data:{id:r.id}});
    if(r._stato==="chiusa")v.push({lab:"↩ Riapri",action:"ds-riapri",data:{id:r.id}});
    else v.push({lab:"✔ Segna chiusa",action:"ds-chiudi",data:{id:r.id}});
    return v;
  }

  /* 26 dic 2026 — l'appuntamento in una riga («Sopralluogo gio 7 gen, 9:30»), solo se e' ancora in ballo */
  function _dsApp(r){
    const a=r.appuntamento; if(!window.TiAppuntamento||!TiAppuntamento.vivo(a))return "";
    const g=x=>new Date(x+"T12:00:00").toLocaleDateString("it-IT",{weekday:"short",day:"numeric",month:"short"});
    if(a.stato==="altro_giorno")return "Chiede un altro giorno: "+g(a.vuole.giorno)+", "+a.vuole.quando;
    return (_dsStudio(r)?"Appuntamento ":"Sopralluogo ")+(a.stato==="proposto"?"da confermare ":"")+g(a.giorno)+", "+String(a.ora).replace(/^0/,"");
  }
  const _dsStudio=r=>!!r._inc||(typeof ruoloUtente!=="undefined"&&ruoloUtente==="professionista");
  function dsCard(r){
    const st=_dsSt(r), q=quando(_dsData(r),{neutro:true});
    return schedaJob({
      tono:st.tono,
      titolo:esc(r.nome||"—"),
      destra:`<span class="stato" style="background:${st.bg};color:${st.fg}">${st.lab}</span>`,
      meta:[
        "Arrivata "+q.testo,
        esc(_dsCosa(r)),
        r.citta?esc(r.citta):null,
        r.urgenza?"Urgenza: "+esc(_dsUrg(r.urgenza)):null,
        DS_COME[r.contatto]?"<b>Contatto preferito: "+DS_COME[r.contatto]+"</b>":null,
        _dsApp(r)?"<b>"+esc(_dsApp(r))+"</b>":null
      ],
      nota:r.descrizione?esc(r.descrizione):null,
      azioni:dsVoci(r)
    });
  }

  async function renderDalSito(){
    const box=$("#ds-list");if(!box)return;
    if(!sb||!sbUid){box.innerHTML="";return;}
    const letti=await dsCarica();
    if(letti===null){dsCache=[];listaNonLetta(box,"le richieste dal sito","dalsito","#ds-viste");return;}
    dsCache=letti;
    /* 24 nov 2026 — studio: numero della linguetta (js/gest-studio-unite.js) */
    try{if(typeof stSegnaLetto==="function")stSegnaLetto("dalsito");}catch(e){}
    const aperte=dsCache.filter(r=>r._stato==="nuova"||r._stato==="vista");
    const conta={
      da_fare:aperte.length,
      nuove:dsCache.filter(r=>r._stato==="nuova").length,
      fatte:dsCache.filter(r=>r._stato!=="nuova"&&r._stato!=="vista").length,
      tutte:dsCache.length
    };
    let L=dsCache;
    if(dsFilter==="da_fare")L=aperte;
    else if(dsFilter==="nuove")L=dsCache.filter(r=>r._stato==="nuova");
    else if(dsFilter==="fatte")L=dsCache.filter(r=>r._stato!=="nuova"&&r._stato!=="vista");

    renderTabella({
      id:"ds", box:"#ds-list",
      viste:"#ds-viste", visteDef:DS_VISTE, vista:dsFilter, conta:conta, azioneVista:"ds-filtro",
      vuoto:tabVuoto(
        /* 28 nov 2026 (giro nuovo, sessione 7): «Da fare» vuoto con richieste
           gia' fatte vuol dire che hai risposto a tutte, non «filtro sbagliato». */
        (dsCache.length&&dsFilter==="da_fare")?"Hai risposto a tutte le richieste":(dsCache.length?"Nessuna richiesta con questo filtro":"Ancora nessuna richiesta dal sito"),
        (dsCache.length&&dsFilter==="da_fare")?"Quelle già fatte le trovi in «Fatte»."
        :dsCache.length?"Prova a cambiare vista qui sopra."
          :"Quando un cliente ti scrive dalla tua pagina su TrovaImpresa, la richiesta compare qui dentro: chi ha scritto, cosa gli serve e i suoi contatti. Da qui gli fai il preventivo con un clic.",
        _SVGV+'<path d="M3 12h4l2 5 4-13 2 8h6"/></svg>',
        (!dsCache.length&&dsMieIds.length)?{t:"Guarda la tua pagina",a:"ds-mia-pagina"}:null),
      colonne:[{lab:"Arrivata",w:"16%"},{lab:"Chi ha scritto",w:"23%"},{lab:"Cosa chiede",w:"27%"},{lab:"Dove",w:"17%"},{lab:"Contatto",w:"17%"}],
      righe:L.map(r=>{
        const st=_dsSt(r), q=quando(_dsData(r),{neutro:true});
        return {
          id:r.id,
          click:{action:"ds-apri",data:{id:r.id}},
          celle:[
            {h:q.testo,cls:q.classe},
            `<span class="lav-bar ${st.bar}" title="${st.lab}"></span><span class="c-nome">${esc(r.nome||"—")}</span>`,
            esc(_dsCosa(r))+(_dsApp(r)?'<div style="font-weight:700;margin-top:2px">'+esc(_dsApp(r))+"</div>":""),
            esc(r.citta||"—"),
            DS_COME[r.contatto]?"<b>"+DS_COME[r.contatto]+"</b>":"—"
          ],
          menu:dsVoci(r)
        };
      }),
      /* 7 nov 2026: niente riquadro «2 richieste», il numero sta gia' accanto a «Da fare» */
      cards:()=>L.map(dsCard).join("")
    });
    contaDalSito();
  }

