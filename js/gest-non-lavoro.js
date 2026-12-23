/* ============================================================
   CHI NON LAVORA — ferie, permesso, malattia (il capo)
   23 dic 2026, schema e foto approvati da Alex. Sta in «Giornate»: in alto
   le richieste da rispondere (Si' / No, per la malattia solo «Ho visto»),
   sotto «Il mese» l'elenco. In «Cantiere → Domani» si legge chi manca.
   Le richieste nascono nell'app dell'operaio (js/op-non-lavoro.js).
   ⛔ Tabella gest_non_lavoro, separata dalle giornate: non entra in ore,
      giorni, costi e PDF. ⛔ Alla malattia non si dice «no» (lo ferma anche
      il database) e non si chiedono dettagli.
   ⛔ «Togli» cancella davvero: niente Cestino, sono cose personali.
   Nomi: tutto comincia con «nlv». Banco: tools/banco-giornate-operaio/non-lavoro.js
   ============================================================ */
let nlvRighe=[], nlvNomi={}, nlvMostra=8;
const NLV_TIPO={ferie:"Ferie",permesso:"Permesso",malattia:"Malattia"};

async function nlvCarica(){
  try{
    const R=await Promise.all([
      sb.from("gest_non_lavoro").select("id,operatore_id,membro_id,tipo,giorni,mezza,stato,created_at").eq("user_id",sbUid).in("stato",["attesa","si"]).order("created_at",{ascending:false}).limit(300),
      sb.from("gest_operatori").select("id,nome").eq("user_id",sbUid)]);
    if(!R[0].error)nlvRighe=R[0].data||[];
    if(!R[1].error){nlvNomi={};(R[1].data||[]).forEach(o=>{nlvNomi[o.id]=o.nome||"";});}
  }catch(e){}
}
const nlvAttesa=()=>nlvRighe.filter(r=>r.stato==="attesa");
const _nlvNome=r=>nlvNomi[r.operatore_id]||"Senza nome";
const _nlvCosa=r=>NLV_TIPO[r.tipo]+(r.mezza?", mezza giornata":"");
const _nlvQuando=r=>window.tiCal.periodo(r.giorni)+(r.giorni.length>1?" · "+r.giorni.length+" giorni":"");

function nlvRispondiHTML(){
  const A=nlvAttesa(); if(!A.length)return "";
  return '<div class="gb gpro" id="nlv-risp"><h4>Non lavorano: rispondi ('+A.length+')</h4>'+A.map(r=>
    '<div class="gpr"><div class="w gior-u">'+esc(_nlvNome(r))+' · '+esc(_nlvCosa(r))+'</div><div class="c gior-u"><b>'+esc(_nlvQuando(r))+'</b></div>'
    +'<div class="grow">'+(r.tipo==="malattia"?'<button type="button" class="gsi" data-nlv="si" data-id="'+esc(r.id)+'">Ho visto</button>'
      :'<button type="button" class="gsi" data-nlv="si" data-id="'+esc(r.id)+'">Sì</button><button type="button" class="gno" data-nlv="no" data-id="'+esc(r.id)+'">No</button>')+'</div></div>').join("")+'</div>';
}
function nlvElencoHTML(){
  const S=nlvRighe.filter(r=>r.stato==="si"); if(!S.length)return "";
  return '<div class="gb" id="nlv-ele"><h4>Chi non lavora</h4>'+S.slice(0,nlvMostra).map(r=>
    '<div class="gcan"><span class="n gior-u">'+esc(_nlvNome(r))+' · '+esc(_nlvCosa(r))+'</span><span class="g">'+esc(_nlvQuando(r))+'</span><button type="button" class="glink rosso" data-nlv="togli" data-id="'+esc(r.id)+'">togli</button></div>').join("")
    +(S.length>nlvMostra?'<button type="button" class="glink" data-nlv="altri" style="align-self:flex-start">Mostra gli altri '+(S.length-nlvMostra)+'</button>':"")+'</div>';
}
/* «Cantiere → Domani»: {operatore_id: {nome cosa, mezza}} di chi manca quel giorno */
async function nlvDelGiorno(g){
  const M={};
  try{
    const x=await sb.from("gest_non_lavoro").select("operatore_id,tipo,mezza,stato,giorni").eq("user_id",sbUid).in("stato",["attesa","si"]).contains("giorni",[g]);
    (x.data||[]).forEach(r=>{
      if((r.giorni||[]).indexOf(g)<0||(r.stato==="attesa"&&r.tipo!=="malattia"))return;   /* ferie e permesso valgono dopo il si' */
      if(!M[r.operatore_id]||r.tipo==="malattia")M[r.operatore_id]={cosa:_nlvCosa(r),mezza:!!r.mezza};
    });
  }catch(e){}
  return M;
}

async function _nlvScrivi(b,q,suona,fatto){
  b.disabled=true;
  const x=await q.select("id").then(r=>r,e=>({error:e}));
  const ko=x.error||!x.data||!x.data.length;
  if(!ko&&suona&&window.avvSquadra)window.avvSquadra.suona("non_lavoro_esito",b.dataset.id);
  if(ko&&x.error)b.disabled=false; else await renderGiornate();
  if(ko)toast(x.error?"Non salvato: "+(typeof traduciErrore==="function"?traduciErrore(x.error.message||"riprova"):x.error.message):"L'ha tolta nel frattempo.");
  else toast(fatto);
  try{if(typeof _tabSporchi!=="undefined")_tabSporchi.add("cantiere");}catch(e){}
}
document.addEventListener("click",async function(ev){
  const b=ev.target.closest&&ev.target.closest("#giornate [data-nlv]"); if(!b||b.disabled)return;
  const a=b.dataset.nlv;
  if(a==="altri"){nlvMostra+=30;giorDisegna();return;}
  const r=nlvRighe.find(x=>x.id===b.dataset.id); if(!r)return;
  const T=()=>sb.from("gest_non_lavoro");
  if(a==="si"){await _nlvScrivi(b,T().update({stato:"si",motivo:null,risposto_il:new Date().toISOString()}).eq("id",r.id).eq("user_id",sbUid),true,r.tipo==="malattia"?"Fatto ✔":"Detto sì ✔");return;}
  if(a==="no"){
    const w=await tiChiedi("No a "+_nlvNome(r)+" per "+(r.tipo==="ferie"?"le ferie":"il permesso")+"?",{si:"Di' no",no:"Annulla",rosso:true,scrivi:"Perché? (se vuoi)"}); if(!w)return;
    await _nlvScrivi(b,T().update({stato:"no",motivo:(w.testo||"").slice(0,300)||null,risposto_il:new Date().toISOString()}).eq("id",r.id).eq("user_id",sbUid),true,"Detto no");return;
  }
  if(a==="togli"){
    if(!(await tiChiedi("Togliere "+_nlvNome(r)+", "+_nlvCosa(r).toLowerCase()+" ("+_nlvQuando(r)+")?",{si:"Togli",no:"Annulla",rosso:true})))return;
    await _nlvScrivi(b,T().delete().eq("id",r.id).eq("user_id",sbUid),false,"Tolto ✔");
  }
});
