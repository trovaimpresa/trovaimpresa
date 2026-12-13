/* =====================================================================
   PREVENTIVO GRATIS IN PDF — 13 dicembre 2026
   Pagina: /preventivo-gratis (preventivo-gratis.html)
   ⛔ Senza iscrizione: tutto resta sul computer/telefono di chi lo usa
      (localStorage). Non si manda niente a nessun server.
   ⛔ Il PDF ha la stessa forma di quello del gestionale
      (js/gest-documenti-pdf.js): nome in alto a sinistra, PREVENTIVO a
      destra, tabella con la fascia verde 31,111,92, riquadro del totale,
      firma per accettazione. In fondo «Fatto con TrovaImpresa.com» + QR.
   ⛔ «Salvalo nel gestionale»: il preventivo va in localStorage
      (ti_prev_gratis_da_salvare) e lo riprende js/preventivo-gratis-ponte.js
      dentro gestionale-app.html, con window.gestSalvaPreventivoAI.
   ===================================================================== */
(function(){
  var CHIAVE="ti_prev_gratis_v1", CHIAVE_PONTE="ti_prev_gratis_da_salvare";
  var $=function(id){return document.getElementById(id);};
  var stato={az:{nome:"",piva:"",tel:"",email:"",ind:"",logo:""},cl:{nome:"",cantiere:"",oggetto:""},
             voci:[{d:"",q:"",u:"mq",p:""}],iva:"10",numero:1};
  var UNITA=["mq","ml","mc","pz","ore","giorni","kg","a corpo"];

  function leggi(){try{var s=JSON.parse(localStorage.getItem(CHIAVE)||"null");if(s&&s.az){stato=Object.assign(stato,s);if(!stato.voci||!stato.voci.length)stato.voci=[{d:"",q:"",u:"mq",p:""}];}}catch(e){}}
  function salva(){try{localStorage.setItem(CHIAVE,JSON.stringify(stato));}catch(e){
    /* troppo grande (di solito il logo): si salva senza logo */
    try{var c=JSON.parse(JSON.stringify(stato));c.az.logo="";localStorage.setItem(CHIAVE,JSON.stringify(c));}catch(e2){}}}

  /* ---------- numeri all'italiana ---------- */
  function num(t){
    t=String(t==null?"":t).trim().replace(/\s|€/g,"");
    if(!t)return 0;
    if(t.indexOf(",")>=0)t=t.replace(/\./g,"").replace(",",".");
    var n=parseFloat(t);return isFinite(n)?n:0;
  }
  function cent(n){return Math.round(n*100);}
  /* il punto delle migliaia anche sui 4 numeri (toLocaleString scrive «3067,50») */
  function eur(c){var neg=c<0;c=Math.abs(Math.round(c));var i=String(Math.floor(c/100)).replace(/\B(?=(\d{3})+(?!\d))/g,".");
    return (neg?"-":"")+i+","+("0"+(c%100)).slice(-2);}
  function numTesto(n){return (Math.round(n*1000)/1000).toLocaleString("it-IT",{maximumFractionDigits:3});}
  function esc(t){return String(t==null?"":t).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}

  function rigaCent(v){var q=v.q===""?(v.d?1:0):num(v.q);return Math.round(q*cent(num(v.p)));}
  function conti(){
    var imp=0;stato.voci.forEach(function(v){if(String(v.d).trim())imp+=rigaCent(v);});
    var conIva=stato.iva!=="";var perc=conIva?num(stato.iva):0;
    var iva=conIva?Math.round(imp*perc/100):0;
    return {imp:imp,conIva:conIva,perc:perc,iva:iva,tot:imp+iva};
  }
  function vociBuone(){return stato.voci.filter(function(v){return String(v.d).trim();});}
  function oggi(){var d=new Date();return ("0"+d.getDate()).slice(-2)+"/"+("0"+(d.getMonth()+1)).slice(-2)+"/"+d.getFullYear();}

  /* ---------- campi semplici ---------- */
  var CAMPI={"pv-az-nome":["az","nome"],"pv-az-piva":["az","piva"],"pv-az-tel":["az","tel"],"pv-az-email":["az","email"],
             "pv-az-ind":["az","ind"],"pv-cl-nome":["cl","nome"],"pv-cl-cantiere":["cl","cantiere"],"pv-cl-oggetto":["cl","oggetto"]};
  function riempiCampi(){Object.keys(CAMPI).forEach(function(id){var k=CAMPI[id],el=$(id);if(el)el.value=stato[k[0]][k[1]]||"";});
    if($("pv-iva"))$("pv-iva").value=stato.iva;mostraLogo();}
  function agganciaCampi(){Object.keys(CAMPI).forEach(function(id){var k=CAMPI[id],el=$(id);if(!el)return;
    el.addEventListener("input",function(){stato[k[0]][k[1]]=el.value;salva();disegnaFoglio();});});
    $("pv-iva").addEventListener("change",function(){stato.iva=this.value;salva();aggiornaTotali();});}

  /* ---------- logo ---------- */
  function mostraLogo(){var b=$("pv-logo-ico"),t=$("pv-logo-txt"),x=$("pv-logo-via");
    if(stato.az.logo){b.innerHTML='<img src="'+stato.az.logo+'" alt="">';t.textContent="Il tuo logo";x.hidden=false;}
    else{b.textContent="+";t.textContent="Carica il tuo logo (se ce l’hai)";x.hidden=true;}}
  function caricaLogo(f){
    if(!f||!/^image\//.test(f.type))return;
    var r=new FileReader();r.onload=function(){var img=new Image();img.onload=function(){
      var M=360,s=Math.min(1,M/Math.max(img.width,img.height));var c=document.createElement("canvas");
      c.width=Math.max(1,Math.round(img.width*s));c.height=Math.max(1,Math.round(img.height*s));
      var g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);
      stato.az.logo=c.toDataURL("image/jpeg",.9);salva();mostraLogo();disegnaFoglio();};img.src=r.result;};r.readAsDataURL(f);}

  /* ---------- le voci ---------- */
  function opzUnita(u){var l=UNITA.slice();if(u&&l.indexOf(u)<0)l.push(u);
    return l.map(function(x){return '<option'+(x===u?' selected':'')+'>'+esc(x)+'</option>';}).join("");}
  function disegnaVoci(){
    var box=$("pv-voci");box.innerHTML="";
    stato.voci.forEach(function(v,i){
      var r=document.createElement("div");r.className="pv-riga";
      r.innerHTML='<label class="c desc"><span>Descrizione</span><input data-k="d" value="'+esc(v.d)+'" placeholder="Es. Posa piastrelle"></label>'
        +'<label class="c"><span>Quantità</span><input data-k="q" inputmode="decimal" value="'+esc(v.q)+'" placeholder="1"></label>'
        +'<label class="c"><span>Unità</span><select data-k="u">'+opzUnita(v.u)+'</select></label>'
        +'<label class="c"><span>Prezzo €</span><input data-k="p" inputmode="decimal" value="'+esc(v.p)+'" placeholder="0,00"></label>'
        +'<b class="pv-rt"></b>'
        +'<button type="button" class="pv-via" title="Togli questa voce" aria-label="Togli questa voce">✕</button>';
      r.querySelectorAll("[data-k]").forEach(function(el){
        el.addEventListener(el.tagName==="SELECT"?"change":"input",function(){v[el.getAttribute("data-k")]=el.value;salva();aggiornaTotali();});});
      r.querySelector(".pv-via").addEventListener("click",function(){
        stato.voci.splice(i,1);if(!stato.voci.length)stato.voci.push({d:"",q:"",u:"mq",p:""});salva();disegnaVoci();});
      box.appendChild(r);
    });
    aggiornaTotali();
  }
  function aggiornaTotali(){
    var righe=$("pv-voci").querySelectorAll(".pv-riga");
    stato.voci.forEach(function(v,i){if(righe[i])righe[i].querySelector(".pv-rt").textContent=eur(rigaCent(v))+" €";});
    var c=conti();
    $("pv-t-imp").textContent=eur(c.imp)+" €";
    $("pv-t-iva-r").hidden=!(c.conIva&&c.perc);
    $("pv-t-iva-l").textContent="IVA "+numTesto(c.perc)+"%";
    $("pv-t-iva").textContent=eur(c.iva)+" €";
    $("pv-t-tot-l").textContent=c.conIva?"Totale":"Totale (IVA esclusa)";
    $("pv-t-tot").textContent=eur(c.tot)+" €";
    disegnaFoglio();
  }

  /* ---------- il foglio disegnato (come esce il PDF) ---------- */
  function disegnaFoglio(){
    var a=stato.az,cl=stato.cl,c=conti(),vb=vociBuone();
    var iniz=(a.nome||"").trim().split(/\s+/).slice(0,2).map(function(w){return w[0]||"";}).join("").toUpperCase()||"?";
    var lg=a.logo?'<img class="lgi" src="'+a.logo+'" alt="">':'';
    var h='<div class="t"><div class="az">'+lg+'<div><b>'+esc(a.nome||"Il nome della tua impresa")+'</b>'
      +(a.piva?'<small>P.IVA '+esc(a.piva)+'</small>':'')+(a.ind?'<small>'+esc(a.ind)+'</small>':'')
      +((a.tel||a.email)?'<small>'+esc([a.tel?"Tel "+a.tel:"",a.email].filter(Boolean).join("   "))+'</small>':'')
      +'</div></div><div class="nr"><b>PREVENTIVO</b><small>N. '+stato.numero+' del '+oggi()+'</small><small>Valido 30 giorni</small></div></div>'
      +'<div class="cl"><i>Spett.le</i>'+esc(cl.nome||"—")+(cl.cantiere?'<br><span style="color:#5a5a5a">Cantiere: '+esc(cl.cantiere)+'</span>':'')+'</div>'
      +(cl.oggetto?'<p class="og">Oggetto: '+esc(cl.oggetto)+'</p>':'')
      +'<table><tr><th>Descrizione</th><th class="n">Q.tà</th><th class="n">Prezzo</th><th class="n">Totale</th></tr>';
    if(!vb.length)h+='<tr><td colspan="4" style="color:#888">Le voci compaiono qui</td></tr>';
    vb.forEach(function(v){var q=v.q===""?1:num(v.q);
      h+='<tr><td>'+esc(v.d)+'</td><td class="n">'+(v.u==="a corpo"?"a corpo":numTesto(q)+" "+esc(v.u||""))+'</td><td class="n">'+eur(cent(num(v.p)))+'</td><td class="n">'+eur(rigaCent(v))+'</td></tr>';});
    h+='</table><div class="bx">'
      +(c.conIva?'<div><span>Imponibile</span><span>'+eur(c.imp)+' €</span></div>':'')
      +(c.conIva&&c.perc?'<div><span>IVA '+numTesto(c.perc)+'%</span><span>'+eur(c.iva)+' €</span></div>':'')
      +'<div class="g"><span>'+(c.conIva?"Totale":"Totale (IVA esclusa)")+'</span><span>'+eur(c.tot)+' €</span></div></div>'
      +'<div class="fi"><span>Firma per accettazione<br><br>______________________</span><span style="display:flex;align-items:flex-end;gap:8px"><span style="text-align:right">Fatto con<br><b style="color:#0a2a4d">TrovaImpresa.com</b></span><span class="qr"></span></span></div>';
    $("pv-foglio").innerHTML=h;
  }

  /* ---------- librerie (solo quando si scarica) ---------- */
  function script(src){return new Promise(function(ok,ko){var s=document.createElement("script");s.src=src;s.onload=ok;s.onerror=ko;document.head.appendChild(s);});}
  var _lib=null;
  function librerie(){if(!_lib)_lib=Promise.all([
      window.jspdf?1:script("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"),
      window.qrcode?1:script("https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js")
    ]).catch(function(e){_lib=null;throw e;});return _lib;}

  function avviso(t){var a=$("pv-avviso");a.textContent=t||"";a.hidden=!t;}

  /* ---------- il PDF (stessa forma di gest-documenti-pdf.js) ---------- */
  function faiPdf(){
    var a=stato.az,cl=stato.cl,c=conti(),vb=vociBuone();
    var jsPDF=window.jspdf.jsPDF,doc=new jsPDF({unit:"mm",format:"a4"}),M=18,R=210-M,y=20;
    if(a.logo){try{var p=doc.getImageProperties(a.logo),hL=16,wL=Math.min(50,hL*p.width/p.height);
      doc.addImage(a.logo,"JPEG",M,y-4,wL,hL);y+=hL+4;}catch(e){}}
    doc.setFont("helvetica","bold");doc.setFontSize(16);doc.setTextColor(0);
    doc.text(doc.splitTextToSize(a.nome,110)[0],M,y);
    doc.setFont("helvetica","normal");doc.setFontSize(9);doc.setTextColor(90);
    var hy=y+6;[a.piva?"P.IVA "+a.piva:"",a.ind,[a.tel?"Tel "+a.tel:"",a.email].filter(Boolean).join("   ")].filter(Boolean)
      .forEach(function(t){doc.text(t,M,hy);hy+=4.5;});
    doc.setTextColor(0);doc.setFont("helvetica","bold");doc.setFontSize(20);doc.text("PREVENTIVO",R,y,{align:"right"});
    doc.setFont("helvetica","normal");doc.setFontSize(9);doc.setTextColor(90);
    doc.text("N. "+stato.numero+" del "+oggi(),R,y+6,{align:"right"});doc.text("Valido 30 giorni",R,y+10.5,{align:"right"});
    y=Math.max(hy,y+12)+8;doc.setTextColor(0);
    doc.setFont("helvetica","bold");doc.setFontSize(10);doc.text("Spett.le",M,y);y+=6;
    doc.setFont("helvetica","normal");doc.setFontSize(11);doc.text(cl.nome||"—",M,y);y+=5;
    if(cl.cantiere){doc.setFontSize(9);doc.setTextColor(90);doc.text("Cantiere: "+cl.cantiere,M,y);y+=5;doc.setTextColor(0);}
    y+=4;
    if(cl.oggetto){doc.setFont("helvetica","bold");doc.setFontSize(11);var tl=doc.splitTextToSize("Oggetto: "+cl.oggetto,R-M);doc.text(tl,M,y);y+=tl.length*5+4;}
    function testata(){doc.setFillColor(31,111,92);doc.rect(M,y,R-M,8,"F");
      doc.setTextColor(255);doc.setFont("helvetica","bold");doc.setFontSize(9.5);
      doc.text("Descrizione",M+2,y+5.5);doc.text("Q.tà",R-60,y+5.5,{align:"right"});doc.text("Prezzo",R-32,y+5.5,{align:"right"});doc.text("Totale",R-2,y+5.5,{align:"right"});
      doc.setTextColor(0);doc.setFont("helvetica","normal");y+=8;}
    testata();
    vb.forEach(function(v){
      var lines=doc.splitTextToSize(String(v.d),R-M-86),rowH=lines.length*5+4;
      if(y+rowH>262){doc.addPage();y=20;testata();}
      doc.setDrawColor(210);doc.rect(M,y,R-M,rowH);doc.setFontSize(9.5);doc.text(lines,M+2,y+5);
      var q=v.q===""?1:num(v.q);
      doc.text(v.u==="a corpo"?"a corpo":numTesto(q)+(v.u?" "+v.u:""),R-60,y+5,{align:"right"});
      doc.text(eur(cent(num(v.p))),R-32,y+5,{align:"right"});doc.text(eur(rigaCent(v)),R-2,y+5,{align:"right"});y+=rowH;});
    y+=4;
    var box=[];if(c.conIva){box.push(["Imponibile",eur(c.imp)+" €"]);if(c.perc)box.push(["IVA "+numTesto(c.perc)+"%",eur(c.iva)+" €"]);}
    var hB=box.length*6+18;if(y+hB>262){doc.addPage();y=20;}
    doc.setDrawColor(31,111,92);doc.setLineWidth(.4);doc.rect(R-90,y,90,hB);doc.setLineWidth(.2);
    doc.setFont("helvetica","normal");doc.setFontSize(9.5);var ry=y+7;
    box.forEach(function(b){doc.text(b[0],R-88,ry);doc.text(b[1],R-2,ry,{align:"right"});ry+=6;});
    doc.line(R-88,ry-3,R-2,ry-3);doc.setFont("helvetica","bold");doc.setFontSize(11.5);
    doc.text(c.conIva?"TOTALE":"TOTALE (IVA esclusa)",R-88,ry+4);doc.text(eur(c.tot)+" €",R-2,ry+4,{align:"right"});
    y+=hB+10;
    /* firma per accettazione: data a sinistra, firma a destra (come il gestionale) */
    if(y+30>262){doc.addPage();y=24;}else{y+=6;}
    doc.setFont("helvetica","bold");doc.setFontSize(10);doc.text("Per accettazione",M,y);y+=14;
    doc.setFont("helvetica","normal");doc.setFontSize(9);doc.setDrawColor(120);
    doc.line(M,y,M+55,y);doc.line(R-75,y,R,y);doc.text("Data",M,y+4.5);doc.text("Firma del cliente",R-75,y+4.5);
    /* in fondo a ogni pagina: «Fatto con TrovaImpresa.com» + QR */
    var qrImg=null;try{var qr=window.qrcode(0,"M");qr.addData("https://trovaimpresa.com/preventivo-gratis?da=pdf");qr.make();qrImg=qr.createDataURL(4,0);}catch(e){}
    var n=doc.getNumberOfPages();
    for(var i=1;i<=n;i++){doc.setPage(i);
      if(qrImg)doc.addImage(qrImg,"GIF",R-16,271,16,16);
      doc.setFont("helvetica","normal");doc.setFontSize(8);doc.setTextColor(110);
      doc.text("Fatto con TrovaImpresa.com — preventivo gratis",R-19,284,{align:"right"});
      if(n>1)doc.text("Pagina "+i+" di "+n,M,284);doc.setTextColor(0);}
    var nomeF="Preventivo-"+stato.numero+"-"+String(cl.nome||"cliente").replace(/[^A-Za-z0-9À-ſ]+/g,"-").replace(/^-|-$/g,"").slice(0,40)+".pdf";
    doc.save(nomeF);
  }

  function controlla(){
    if(!String(stato.az.nome).trim()){avviso("Manca il nome della tua impresa (passo 1).");$("pv-az-nome").focus();return false;}
    if(!vociBuone().length){avviso("Scrivi almeno una voce (passo 3).");var d=document.querySelector("#pv-voci input");if(d)d.focus();return false;}
    avviso("");return true;
  }

  function avvia(){
    leggi();riempiCampi();agganciaCampi();disegnaVoci();
    $("pv-via0").addEventListener("click",function(){var n=$("pv-nome0").value.trim();
      if(n){stato.az.nome=n;$("pv-az-nome").value=n;salva();disegnaFoglio();}
      $("pv-passo1").scrollIntoView({behavior:"smooth"});setTimeout(function(){$(n?"pv-az-piva":"pv-az-nome").focus({preventScroll:true});},500);});
    $("pv-nome0").value=stato.az.nome||"";
    $("pv-nome0").addEventListener("keydown",function(e){if(e.key==="Enter")$("pv-via0").click();});
    $("pv-agg").addEventListener("click",function(){stato.voci.push({d:"",q:"",u:"mq",p:""});salva();disegnaVoci();
      var r=$("pv-voci").querySelectorAll(".pv-riga");r[r.length-1].querySelector("input").focus();});
    $("pv-logo-in").addEventListener("change",function(){caricaLogo(this.files&&this.files[0]);this.value="";});
    $("pv-logo-via").addEventListener("click",function(e){e.preventDefault();stato.az.logo="";salva();mostraLogo();disegnaFoglio();});
    $("pv-scarica").addEventListener("click",function(e){e.preventDefault();if(!controlla())return;
      var b=this,t=b.textContent;b.textContent="Preparo il PDF…";
      librerie().then(function(){faiPdf();stato.numero=(+stato.numero||1)+1;salva();disegnaFoglio();})
        .catch(function(){avviso("Il PDF non è partito: controlla la connessione e riprova.");})
        .then(function(){b.textContent=t;});});
    $("pv-salva").addEventListener("click",function(e){if(!controlla()){e.preventDefault();return;}
      try{localStorage.setItem(CHIAVE_PONTE,JSON.stringify({quando:Date.now(),cl:stato.cl,iva:stato.iva,
        voci:vociBuone().map(function(v){return {descrizione:v.d,quantita:v.u==="a corpo"?1:(v.q===""?1:num(v.q)),prezzo_unitario:num(v.p),unita:v.u};})}));}catch(x){}});
    $("pv-nuovo").addEventListener("click",function(e){e.preventDefault();
      stato.cl={nome:"",cantiere:"",oggetto:""};stato.voci=[{d:"",q:"",u:"mq",p:""}];salva();riempiCampi();disegnaVoci();
      $("pv-passo2").scrollIntoView({behavior:"smooth"});});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",avvia);else avvia();
})();
