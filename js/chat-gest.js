/* 11 ottobre 2026 — LA CHAT NEL GESTIONALE (lato titolare)
   Due porte, dal menu «...»:
     · Squadra -> «Messaggi»            = chat generale con quella persona
     · Lavori  -> «Messaggi del lavoro» = chat di quel lavoro
   Il motore e' js/chat-squadra.js. Qui: si apre la finestra e si passa chi e'
   chi. ⚠️ Le azioni si agganciano con un ascoltatore PROPRIO: quelli della
   pagina (data-action) sono catene di if che non conoscono questi nomi. */
function chatGestApri(titolo,ctx){
  openSheetGrande(titolo,'<div id="ch-gest"></div>','<button class="btn b-cancel" data-action="close">Chiudi</button>');
  if(window.avvSquadra)window.avvSquadra.striscia(document.getElementById("ch-gest"));
  chatMonta(document.getElementById("ch-gest"),ctx);
}
document.addEventListener("click",function(e){
  const t=e.target.closest&&e.target.closest("[data-action=chat-squadra],[data-action=chat-lavoro]");
  if(!t)return;
  /* 25 dic 2026 — il pulsante in alto in una finestra (data-chiudi) la chiude: l'ascoltatore
     che lo fa parte DOPO questo e chiudeva anche i Messaggi appena aperti. Si aspetta. */
  if(t.dataset.chiudi)setTimeout(function(){chatGestClic(t);},0); else chatGestClic(t);
});
function chatGestClic(t){
  if(typeof tabChiudiPop==="function")tabChiudiPop();
  const a=t.dataset.action,id=t.dataset.id;
  const tel=function(opId){const o=(typeof dipCache!=="undefined"&&dipCache||[]).find(function(x){return String(x.id)===String(opId);});return o?o.telefono:"";};
  const base={impresaId:sbUid,lato:"titolare",nome:"Titolare"};
  if(a==="chat-squadra"){
    chatGestApri("Messaggi con "+(t.dataset.nome||"la persona"),Object.assign(base,{
      operatoreId:id,destinatario:t.dataset.nome||"la persona",telDestinatario:tel(id),
      linkAvviso:location.origin+"/gestionale-operatore.html?chat=1",
      dopoLetti:function(){if(typeof renderDip==="function")renderDip();}}));
  }else{
    chatGestApri("Messaggi: "+(t.dataset.t||"lavoro"),Object.assign(base,{
      lavoroId:id,titolo:t.dataset.t||"",operatoreId:t.dataset.op||null,
      destinatario:"la squadra",telDestinatario:t.dataset.op?tel(t.dataset.op):"",
      linkAvviso:location.origin+"/gestionale-operatore.html?lavoro="+id}));
  }
}

/* 12 ottobre 2026 — LINK DIRETTO: il messaggio WhatsApp dell'operaio apre il gestionale
   gia' sulla chat giusta (?chat=<persona> oppure ?chatlavoro=<lavoro>). */
(function(){
  const q=new URLSearchParams(location.search);
  const chat=q.get("chat"),lav=q.get("chatlavoro");
  if(!chat&&!lav)return;
  let giri=0;
  const t=setInterval(async function(){
    giri++;
    const pronto=typeof sbUid!=="undefined"&&sbUid&&typeof openSheetGrande==="function"&&typeof chatMonta==="function";
    if(!pronto){if(giri>60)clearInterval(t);return;}
    const persone=(typeof dipCache!=="undefined"&&dipCache)||[];
    if(chat&&!persone.length&&giri<12)return;   /* aspetta un poco i nomi della squadra */
    clearInterval(t);
    const base={impresaId:sbUid,lato:"titolare",nome:"Titolare"};
    if(chat){
      let o=persone.find(function(x){return String(x.id)===String(chat);});
      if(!o){try{const r=await sb.from("gest_operatori").select("nome,telefono").eq("id",chat).maybeSingle();if(r&&r.data)o=r.data;}catch(_){}}
      chatGestApri("Messaggi con "+(o?o.nome:"la persona"),Object.assign(base,{
        operatoreId:chat,destinatario:o?o.nome:"la persona",telDestinatario:o?o.telefono:"",
        linkAvviso:location.origin+"/gestionale-operatore.html?chat=1"}));
    }else{
      chatGestApri("Messaggi del lavoro",Object.assign(base,{
        lavoroId:lav,destinatario:"la squadra",telDestinatario:"",
        linkAvviso:location.origin+"/gestionale-operatore.html?lavoro="+lav}));
    }
  },500);
})();
