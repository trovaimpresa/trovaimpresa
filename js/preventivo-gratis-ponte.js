/* =====================================================================
   PONTE «SALVALO NEL GESTIONALE» — 13 dicembre 2026
   Chi fa il preventivo gratis su /preventivo-gratis e preme «Salvalo nel
   gestionale» lascia il preventivo in localStorage (ti_prev_gratis_da_salvare).
   Qui, dentro gestionale-app.html, appena la persona è entrata ed è dentro
   un reparto, il preventivo si salva da solo con window.gestSalvaPreventivoAI
   (js/gest-preventivi.js: stesso numero progressivo, stesse righe).
   ⛔ Si prova per 3 minuti, poi si lascia stare (resta lì per la prossima volta).
   ⛔ Più vecchio di 30 giorni: si butta.
   ===================================================================== */
(function(){
  var K="ti_prev_gratis_da_salvare", giri=0, inCorso=false;
  function leggi(){try{return JSON.parse(localStorage.getItem(K)||"null");}catch(e){return null;}}
  function prova(){
    var d=leggi();
    if(!d||!d.voci||!d.voci.length){try{localStorage.removeItem(K);}catch(e){}return;}
    if(Date.now()-(+d.quando||0)>30*864e5){try{localStorage.removeItem(K);}catch(e){}return;}
    if(inCorso)return;
    var pronto=typeof window.gestSalvaPreventivoAI==="function"&&typeof window.curMestiere==="function"&&window.curMestiere();
    if(!pronto){if(++giri<90)setTimeout(prova,2000);return;}
    inCorso=true;
    var cl=d.cl||{};
    var titolo=String(cl.oggetto||"").trim()||("Preventivo"+(cl.nome?" per "+cl.nome:""));
    var note=[cl.nome?"Cliente: "+cl.nome:"",cl.cantiere?"Cantiere: "+cl.cantiere:""].filter(Boolean).join("\n")||null;
    window.gestSalvaPreventivoAI(titolo,d.voci,note,{iva_perc:d.iva}).then(function(r){
      inCorso=false;
      if(r&&r.ok){
        try{localStorage.removeItem(K);}catch(e){}
        if(typeof window.gestToast==="function")window.gestToast("Il preventivo fatto senza iscrizione è nei tuoi Preventivi ✔");
      }else if(r&&/loggato/i.test(r.error||"")&&++giri<90){setTimeout(prova,2000);}
    },function(){inCorso=false;});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){setTimeout(prova,1500);});
  else setTimeout(prova,1500);
})();
