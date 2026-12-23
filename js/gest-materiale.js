/* ============================================================
   MATERIALE — cosa manca nei cantieri, una lista sola
   23 dic 2026, idea di Alex, foto approvate. Linguetta «Materiale» dentro
   Lavori (js/gest-studio-unite.js), solo impresa e artigiano.
   Le righe le manda l'operaio (js/op-materiale.js) o le scrive il capo.
   «Preso» = passa in «Presi» e l'operaio lo legge nella sua app.
   ⛔ La lista e' di TUTTI i reparti: chi va dal fornitore ci va una volta sola.
   ⛔ Niente prezzi: quelli stanno in Spese e nelle bolle.
   Tabella gest_materiale_manca (sql/2026-12-23-manca-materiale.sql).
   Nomi: tutto comincia con «matr».
   ============================================================ */
let matrCache=[], matrPresi=[], matrLav={}, matrNomi={}, matrVista="aperti", matrMostra=60, matrF=null, matrGiro=0;

function _matrQuando(t){ const g=_cantrGiornoDi(t); return g===_cantrG(0)?_cantrOra(t):g===_cantrG(-1)?"ieri":new Date(t).toLocaleDateString("it-IT",{day:"numeric",month:"long"}); }

async function renderMateriale(){
  const box=$("#matr-list"); if(!box)return;
  if(!cur||!sb||!sbUid){box.innerHTML="";return;}
  const giro=++matrGiro;
  const R=await Promise.all([
    sb.from("gest_materiale_manca").select("*").eq("user_id",sbUid).is("preso_il",null).order("created_at",{ascending:false}).limit(1000),
    sb.from("gest_materiale_manca").select("*").eq("user_id",sbUid).not("preso_il","is",null).order("preso_il",{ascending:false}).limit(300),
    sb.from("gest_lavori").select("id,descrizione,dove,stato,cliente_id,created_at").eq("user_id",sbUid).order("created_at",{ascending:false}),
    sb.from("gest_operatori").select("id,nome").eq("user_id",sbUid)
  ]);
  if(giro!==matrGiro)return;
  if(letturaKo(R[0],R[1],R[2])){listaNonLetta(box,"il materiale","materiale","#matr-viste");return;}
  matrCache=R[0].data||[]; matrPresi=R[1].data||[];
  matrLav={}; (R[2].data||[]).forEach(l=>{matrLav[l.id]=l;});
  matrNomi={}; ((R[3]&&R[3].data)||[]).forEach(o=>{matrNomi[o.id]=o.nome||"";});
  matrDisegna();
  try{if(typeof stSegnaLetto==="function")stSegnaLetto("materiale");}catch(e){}
}

function matrDisegna(){
  const box=$("#matr-list"), vs=$("#matr-viste"); if(!box)return;
  if(!matrCache.length&&!matrPresi.length){
    if(vs)vs.innerHTML="";
    box.innerHTML=tabVuoto("Materiale","Quando in cantiere manca qualcosa, l'operaio lo scrive nella sua app e lo trovi qui.",
      _SVGV+'<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/></svg>',{t:"+ Materiale",a:"new-matr"});
    tabBottoneTesta(box,false); return;
  }
  tabBottoneTesta(box,true);
  if(vs)vs.innerHTML=[["aperti","Da prendere",matrCache],["presi","Presi",matrPresi]].map(x=>'<button class="vista'+(matrVista===x[0]?" on":"")+'" data-action="vista-matr" data-v="'+x[0]+'">'+x[1]+'<span class="v-cnt">'+x[2].length+'</span></button>').join("");
  const presi=matrVista==="presi", T=presi?matrPresi:matrCache, R=T.slice(0,matrMostra), altre=T.length-R.length;
  box.style.display="block";
  box.innerHTML=(!R.length?'<div class="lav-vuoto"><h3>'+(presi?"Ancora niente":"Non manca niente")+'</h3></div>':'<div class="cc mt">'+R.map(r=>{
    const l=matrLav[r.lavoro_id];
    return '<div class="mt-r"><div><button type="button" class="mt-t" data-action="apri-matr" data-id="'+esc(r.id)+'">'+esc(r.testo)+'</button>'+(r.urgente&&!presi?'<span class="mt-sub">Serve subito</span>':"")+'</div>'
      +'<div class="mt-c">'+esc(l?_cantrNomeLav(l):"")+'</div><div class="mt-c">'+esc([matrNomi[r.operatore_id],_matrQuando(presi?r.preso_il:r.created_at)].filter(Boolean).join(" · "))+'</div>'
      +(presi?'<button type="button" class="btn mt-i" data-action="indietro-matr" data-id="'+esc(r.id)+'">Rimetti in lista</button>':'<button type="button" class="mt-p" data-action="preso-matr" data-id="'+esc(r.id)+'">Preso</button>')+'</div>';
  }).join("")+'</div>')+(altre>0?'<button type="button" class="btn" data-action="altre-matr">Mostra altri '+Math.min(60,altre)+'</button>':"");
}

/* «Preso» e «Rimetti in lista» */
async function matrSegna(id,preso,btn){
  if(btn){if(btn.disabled)return;btn.disabled=true;}
  const q=sb.from("gest_materiale_manca").update({preso_il:preso?new Date().toISOString():null}).eq("id",id).eq("user_id",sbUid);
  const x=await q.select("id");
  if(x.error||!x.data||!x.data.length){if(btn)btn.disabled=false;toast("Non segnato: "+(x.error?_cantrErr(x.error):"l'operaio l'ha tolto"));if(!x.error)renderMateriale();return;}
  const da=preso?matrCache:matrPresi, r=da.find(y=>y.id===id);
  if(preso&&r&&r.operatore_id&&window.avvSquadra)window.avvSquadra.suona("preso",id);
  toast(preso?"Preso ✔":"Rimesso in lista ✔");
  rinfresca("materiale");
}

/* ---- la finestra: nuovo e modifica ---- */
function matrForm(r){
  matrF={id:r?r.id:null,urgente:!!(r&&r.urgente)};
  const L=Object.values(matrLav).filter(l=>l.stato!=="fatto"||(r&&l.id===r.lavoro_id)), ult=(matrCache[0]||{}).lavoro_id, scelto=r?r.lavoro_id:(L.some(l=>l.id===ult)?ult:"");
  openSheetGrande(r?"Materiale":"Manca materiale",
    '<div class="sh-cols"><div class="sh-col"><div class="sh-b"><div class="sh-tit">Cosa manca</div><div class="field"><textarea id="matr-testo" aria-label="Cosa manca" style="min-height:150px" maxlength="'+(r?300:3000)+'" placeholder="Es. 10 sacchi di colla, 2 tubi di silicone">'+esc(r?r.testo:"")+'</textarea></div></div></div>'
    +'<div class="sh-col"><div class="sh-b"><div class="sh-tit">Dove e quando</div><div class="field"><label>Cantiere</label><select id="matr-lav"><option value="">— nessuno —</option>'
    +L.map(l=>'<option value="'+esc(l.id)+'"'+(l.id===scelto?" selected":"")+'>'+esc([_cantrNomeLav(l),_cantrDove(l)].filter(Boolean).join(" · ").slice(0,110))+'</option>').join("")
    +'</select></div><div class="field"><div class="cc-ch" id="matr-urg"></div></div></div></div></div>',
    (r?'<button class="btn b-cancel cantr-del" data-action="del-matr" data-id="'+esc(r.id)+'">Elimina</button>':"")
    +'<button class="btn b-cancel" data-action="close">Annulla</button><button class="btn-primary b-save" data-action="save-matr">Salva</button>');
  matrUrg();
}
function matrUrg(){ const b=$("#matr-urg"); if(b&&matrF)b.innerHTML='<button type="button" data-action="urg-matr" class="mt-u'+(matrF.urgente?" on":"")+'" aria-pressed="'+matrF.urgente+'">'+(matrF.urgente?"✓ ":"")+'Serve subito</button>'; }

async function matrSalva(){
  const f=matrF, t=$("#matr-testo"); if(!f||f.salvo||!t)return;
  const righe=f.id?[t.value.replace(/\s+/g," ").trim().slice(0,300)].filter(Boolean):window.materialeRighe(t.value);
  if(!righe.length){campoManca(t,"Scrivi cosa manca.");return;}
  f.salvo=true; const btn=document.querySelector('[data-action="save-matr"]'); if(btn)btn.disabled=true;
  try{
    const c={lavoro_id:$("#matr-lav").value||null,urgente:f.urgente};
    const x=f.id?await sb.from("gest_materiale_manca").update(Object.assign({testo:righe[0]},c)).eq("id",f.id).eq("user_id",sbUid).select("id")
      :await sb.from("gest_materiale_manca").insert(righe.map(r=>Object.assign({user_id:sbUid,testo:r},c))).select("id");
    if(x.error||!x.data||!x.data.length){toast("Non salvato: "+_cantrErr(x.error));return;}
    if(!f.id)matrVista="aperti";
    matrF=null; closeSheet(); rinfresca("materiale"); toast("Salvato ✔");
  }finally{ f.salvo=false; if(btn)btn.disabled=false; }
}
async function matrElimina(id){
  const r=matrCache.concat(matrPresi).find(x=>x.id===id); if(!r)return;
  if(!(await window.chiediVia("«"+r.testo+"»",true,"Lo riprendi dal Cestino.")))return;
  const x=await sb.from("gest_materiale_manca").delete().eq("id",id).eq("user_id",sbUid).select("id");
  if(x.error||!x.data||!x.data.length){toast("Non eliminato: "+_cantrErr(x.error));return;}
  matrF=null; closeSheet(); rinfresca("materiale"); toast("Nel cestino: lo riprendi da lì");
}

/* i pulsanti: li smista gest-finestre-eventi.js (una riga, finale «-matr») */
window.matrAzione=function(a,t,id){
  if(a==="new-matr")return matrForm(null);
  if(a==="apri-matr"){const r=matrCache.concat(matrPresi).find(x=>x.id===id);return r?matrForm(r):null;}
  if(a==="vista-matr"){matrVista=t.dataset.v;matrMostra=60;return matrDisegna();}
  if(a==="altre-matr"){matrMostra+=60;return matrDisegna();}
  if(a==="preso-matr")return matrSegna(id,true,t);
  if(a==="indietro-matr")return matrSegna(id,false,t);
  if(a==="urg-matr"){if(matrF){matrF.urgente=!matrF.urgente;matrUrg();}return;}
  if(a==="save-matr")return matrSalva();
  if(a==="del-matr")return matrElimina(id);
};

(function(){
  const s=document.createElement("style");
  s.textContent=".mt-r{display:grid;grid-template-columns:minmax(0,1fr) 260px 210px auto;gap:16px;align-items:center;border-top:1.5px solid #dfe5ec;padding:16px 0}.mt-r:first-child{border-top:0;padding-top:0}.mt-r:last-child{padding-bottom:0}"
   +".mt-t{display:block;border:0;background:none;padding:0;margin:0;text-align:left;font:inherit;font-size:20px;font-weight:700;color:#0b1220;cursor:pointer;overflow-wrap:anywhere}.mt-t:hover{text-decoration:underline}.mt-c{font-size:17px;color:#0b1220;overflow-wrap:anywhere}"
   +".mt-sub{display:inline-block;margin-top:6px;background:#fdecea;color:#b3261e;font-size:15px;font-weight:800;border-radius:8px;padding:4px 10px}"
   +".mt-p{border:0;border-radius:12px;background:#1e7a3c;color:#fff;font:inherit;font-size:18px;font-weight:800;padding:14px 26px;cursor:pointer}.mt-p:disabled{opacity:.6}#matr-list .mt-i{font-size:16px;padding:12px 16px}"
   +".cc-ch button.mt-u.on{background:#fdecea;border-color:#b3261e;color:#b3261e}"
   +"@media(max-width:880px){.mt-r{grid-template-columns:minmax(0,1fr) auto;gap:4px 12px}.mt-r>div{grid-column:1}.mt-c:empty{display:none}.mt-r>.mt-p,.mt-r>.mt-i{grid-column:2;grid-row:1/span 3}#matr-list .mt-i{white-space:normal;max-width:110px}}";
  document.head.appendChild(s);
})();
