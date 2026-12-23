/* ============================================================
   24 nov 2026 — VOCI UNITE CON LE LINGUETTE
   (sì di Alex, foto approvate). Come «Mezzi e attrezzature»,
   «Scadenze e promemoria» e «Squadra e agenda»: NON si cancella niente.
   Le sezioni restano tutte, e restano i loro pulsanti nel menu,
   solo che non si vedono (classe .st-dentro): chi li «preme» da fuori
   (Assistente, Chat [vai:sal], #dalsito, #fisco, «Fai un SAL», email
   del mattino) arriva lo stesso.
   Dal 25 nov anche impresa e artigiano.

   13 dic 2026 (schema approvato da Alex) — da coppie a GRUPPI:
   - «Preventivi» = Preventivi · Richieste dal sito · Computo · Capitolato.
   - «Lavori» = Lavori · Acconti (allo studio «Pratiche» · «SAL»). Prima erano due voci
     («Preventivi e richieste», «Computo e acconti») più «Capitolato».
   - «Emilia: soldi e carte» = La tua segretaria (linguetta «Fa da sola»)
     + Contabilità, con le sue 4 schede (Farsi pagare, Le tue tasse,
     Quanto ti resta, Chiedi all'AI) che diventano linguette.
     La sezione #fisco è una sola: la scheda la sceglie fpVai().
   I pallini delle voci nascoste (#cnt-dalsito, #cnt-fisco) passano sulla
   voce che si vede: è lo stesso elemento, spostato, quindi il numero resta
   identico a quello dell'Assistente.
   ============================================================ */
(function(){
  function pro(){return typeof ruoloUtente!=="undefined"&&ruoloUtente==="professionista";}
  /* le linguette di ogni gruppo: t = sezione, v = scheda dentro #fisco */
  function gruppi(){
    return [
      {a:"preventivi",tutto:"Preventivi",nomeA:"Preventivi",cnt:["#cnt-dalsito"],
       m:[{t:"preventivi",l:"Preventivi",c:"Preventivi",n:1},
          {t:"dalsito",l:"Richieste dal sito",c:"Dal sito",n:1},
          {t:"computi",l:"Computo",c:"Computo",n:1},
          {t:"capitolati",l:"Capitolato",c:"Capitolato"}]},
      /* 13 dic 2026 (Alex: «si sposta») — gli acconti si chiedono a lavoro iniziato: stanno dentro Lavori.
         Il nome della voce resta quello di Lavori (impresa «Lavori», artigiano «Lavori e interventi», studio «Pratiche»). */
      {a:"lavori",tutto:null,nomeA:null,cnt:[],
       m:[{t:"lavori",l:nomeLavori(),c:nomeLavori()},
          {t:"cantiere",l:pro()?"Da fare":"Cantiere",c:pro()?"Da fare":"Cantiere"},   /* 23 dic 2026, js/gest-cantiere.js */
          {t:"materiale",l:"Materiale",c:"Materiale",n:1},   /* 23 dic 2026, js/gest-materiale.js: allo studio no */
          {t:"sal",l:pro()?"SAL":"Acconti",c:pro()?"SAL":"Acconti",n:1}]},
      {a:"segretaria",tutto:"Emilia segretaria",nomeA:"Emilia segretaria",cnt:["#cnt-fisco"],testa:1,
       m:[{t:"segretaria",l:"Fa da sola",c:"Fa da sola"},
          {t:"fisco",v:"pagare",l:"Farsi pagare",c:"Farsi pagare"},
          {t:"fisco",v:"tasse",l:"Le tue tasse",c:"Le tue tasse"},
          {t:"fisco",v:"vivere",l:"Quanto ti resta",c:"Quanto ti resta"},
          {t:"fisco",v:"ai",l:"Chiedi all'AI",c:"Chiedi all'AI"}]}
    ];
  }
  function nomeLavori(){
    try{var h=document.querySelector("#lavori > .lav-head h2");var t=h&&(h.dataset.stNome||h.textContent).trim();return t||"Lavori";}catch(e){return "Lavori";}
  }
  function nascosto(t){
    try{
      var b=document.querySelector('nav.tabs button[data-tab="'+t+'"]');
      if(!b)return true;
      if(t==="materiale"&&pro())return true;
      if(typeof tabNascosto==="function"&&tabNascosto(t))return true;
      if(t==="computi"||t==="sal"){var tc=document.querySelector("#tab-computi");if(tc&&tc.style.display==="none")return true;}
      if(!document.getElementById(t))return true;
      return false;
    }catch(e){return true;}
  }
  function attivo(){
    try{return typeof ruoloUtente!=="undefined"&&["professionista","impresa","artigiano"].indexOf(ruoloUtente)>=0;}catch(e){return false;}
  }
  /* le linguette che si vedono: la voce di testa deve esserci, e almeno un'altra sezione */
  function membri(g){
    if(!attivo()||nascosto(g.a))return [];
    var m=g.m.filter(function(x){return !nascosto(x.t);});
    var altre=m.filter(function(x){return x.t!==g.a;});
    return altre.length?m:[];
  }
  function mid(){try{return typeof curMestiere==="function"?curMestiere():null;}catch(e){return null;}}
  function letto(t){return !!(window._stLetti&&window._stLetti[t]!=null&&window._stLetti[t]===mid());}
  function conta(t){
    if(!letto(t))return null;
    try{
      if(t==="computi")return (typeof compCache!=="undefined"&&compCache&&compCache.length!=null)?compCache.length:null;
      if(t==="sal")return (typeof salTuttiCache!=="undefined"&&salTuttiCache)?salTuttiCache.length:null;
      if(t==="materiale")return (typeof matrCache!=="undefined"&&matrCache)?(matrCache.length||null):null;
      if(t==="preventivi")return (typeof prevCache!=="undefined"&&prevCache)?prevCache.length:null;
      if(t==="dalsito")return (typeof dsCache!=="undefined"&&dsCache)?dsCache.filter(function(r){return r._stato==="nuova";}).length:null;   /* = pallino del menu e Assistente («da aprire») */
    }catch(e){}
    return null;
  }
  function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
  function schedaFisco(){try{return typeof window.fpSezioneOra==="function"?window.fpSezioneOra():"pagare";}catch(e){return "pagare";}}
  /* la testa viola di Emilia: la stessa in «Fa da sola» e nelle schede dei conti */
  function testaHTML(g){
    var cr=((document.getElementById("cnt-crediti")||{}).textContent||"").trim();
    return '<div class="seg-faccia"></div>'
      +'<div class="seg-tit"><h2><em>Emilia</em> segretaria</h2><p>Tu sai fare il tuo lavoro. Le carte le fa Emilia.</p></div>'
      +(cr?'<a class="seg-cred" href="/ricarica-crediti.html">Crediti: '+esc(cr)+'</a>':'');
  }
  function stUnisci(){
    gruppi().forEach(function(g){
      var M=membri(g), uni=M.length>0;
      var bA=document.querySelector('nav.tabs button[data-tab="'+g.a+'"]');
      var dentro=g.m.map(function(x){return x.t;}).filter(function(t,i,a){return t!==g.a&&a.indexOf(t)===i;});
      dentro.forEach(function(t){
        var b=document.querySelector('nav.tabs button[data-tab="'+t+'"]');
        var su=uni&&M.some(function(x){return x.t===t;});
        if(b){b.classList.toggle("st-dentro",su);if(su&&bA&&b.classList.contains("active"))bA.classList.add("active");}
      });
      if(bA&&g.tutto){var s=bA.querySelector("span");var tt=uni?g.tutto:g.nomeA;if(s&&s.textContent!==tt)s.textContent=tt;}
      var titolo=g.tutto||nomeLavori();
      /* il pallino della voce nascosta va sulla voce che si vede */
      (g.cnt||[]).forEach(function(sel){
        var n=document.querySelector(sel);if(!n||!bA)return;
        var suo=document.querySelector('nav.tabs button[data-tab="'+sel.replace("#cnt-","")+'"]');
        var dove=uni?bA:suo;if(dove&&n.parentNode!==dove)dove.appendChild(n);
      });
      var nomi={};
      M.forEach(function(x){var n=x.n?conta(x.t):null;nomi[x.t+(x.v||"")]=n;});
      var lab=function(t,n){return esc(t)+(n!=null?" ("+n+")":"");};
      var sezioni=g.m.map(function(x){return x.t;}).filter(function(t,i,a){return a.indexOf(t)===i;});
      sezioni.forEach(function(id){
        var sec=document.getElementById(id);if(!sec)return;
        var sh=sec.querySelector(":scope > .sec-head, :scope > .lav-head");
        var h=sh?sh.querySelector("h2"):null;
        var g0=sec.querySelector(":scope > .st-ling"),te=sec.querySelector(":scope > .em-testa");
        var dentroQui=uni&&M.some(function(x){return x.t===id;});
        if(!dentroQui){
          if(g0)g0.remove();if(te)te.remove();
          if(h&&h.dataset.stNome){h.textContent=h.dataset.stNome;delete h.dataset.stNome;}
          if(sh)sh.classList.remove("st-via");
          var fn0=sec.querySelector(":scope > #fisco-nav");if(fn0)fn0.classList.remove("st-via");
          sec.classList.remove("st-con-testa");
          return;
        }
        if(g.testa){
          /* Emilia: testa viola in cima, il titolo grigio della sezione e le vecchie schede si nascondono */
          if(!te){te=document.createElement("div");te.className="seg-testa em-testa";sec.insertBefore(te,sec.firstChild);}
          var th=testaHTML(g);if(te.innerHTML!==th)te.innerHTML=th;
          if(sh)sh.classList.add("st-via");
          var fn=sec.querySelector(":scope > #fisco-nav");if(fn)fn.classList.add("st-via");
          sec.classList.add("st-con-testa");
          sec.querySelectorAll(".seg-testa:not(.em-testa)").forEach(function(x){x.remove();});
        }else if(h){
          if(id===g.a&&!g.tutto){/* Lavori: il suo titolo non si tocca (lo decide il ruolo) */}
          else{if(!h.dataset.stNome)h.dataset.stNome=h.textContent;if(h.textContent!==titolo)h.textContent=titolo;}
        }
        if(!g0){
          g0=document.createElement("div");g0.className="segm mz-ling st-ling"+(M.length>2?" st-tanti":"");
          var dopo=g.testa?te:sh;
          if(dopo)dopo.after(g0);else sec.insertBefore(g0,sec.firstChild);
        }
        g0.classList.toggle("st-tanti",M.length>2);g0.classList.toggle("st-4",M.length===4);   /* sul telefono 4 linguette = 2 righe da 2 */
        var html=M.map(function(x){
          var on=x.t===id&&(!x.v||x.v===schedaFisco());
          var n=nomi[x.t+(x.v||"")];
          var corto=x.c&&x.c!==x.l;
          return '<button type="button" data-st="'+x.t+'"'+(x.v?' data-st-v="'+x.v+'"':'')+(on?' class="on"':'')+'>'
            +(corto?'<span class="st-lung">'+lab(x.l,n)+'</span><span class="st-corto">'+lab(x.c,n)+'</span>':lab(x.l,n))+'</button>';
        }).join("");
        if(g0.innerHTML!==html)g0.innerHTML=html;
      });
      /* il numero delle altre linguette: se non è ancora letto si legge una volta, in silenzio */
      if(uni)M.forEach(function(x){
        var t=x.t;if(!x.n||letto(t))return;
        /* 13 dic 2026 — il computo arriva al primo uso: per un numero su una
           linguetta non si scarica. Il numero compare quando il pezzo arriva
           (si apre Computo o SAL): vedi «pezzo-pronto» qui sotto. */
        if(t==="computi"&&typeof pezzoPronto==="function"&&!pezzoPronto("computo"))return;
        /* 13 dic 2026 — lo stesso per gli acconti (SAL): gest-sal-prezzario.js
           arriva al primo uso, il numero compare quando arriva. */
        if(t==="sal"&&typeof pezzoPronto==="function"&&!pezzoPronto("sal-prezzario"))return;
        window._stCarico=window._stCarico||{};
        if(window._stCarico[t]===mid())return;
        window._stCarico[t]=mid();
        var f=null;
        try{
          if(t==="computi"&&typeof renderComputi==="function")f=renderComputi;
          else if(t==="sal"&&typeof renderSalTutti==="function")f=renderSalTutti;
          else if(t==="materiale"&&typeof renderMateriale==="function")f=renderMateriale;
          else if(t==="preventivi"&&typeof renderPreventivi==="function")f=renderPreventivi;
          else if(t==="dalsito"&&typeof renderDalSito==="function")f=renderDalSito;
          if(f)Promise.resolve(f()).catch(function(){});
        }catch(e){}
      });
    });
  }
  /* la voce del menu che si accende quando è aperta una sezione «dentro» */
  window.stCapo=function(t){
    var g=gruppi().filter(function(x){return x.a!==t&&x.m.some(function(y){return y.t===t;});})[0];
    return g?g.a:null;
  };
  window.stUnisci=stUnisci;
  window.stSegnaLetto=function(t){window._stLetti=window._stLetti||{};window._stLetti[t]=mid();try{stUnisci();}catch(e){}};
  if(!window.__stAscolto){
    window.__stAscolto=1;
    document.addEventListener("pezzo-pronto",function(e){
      if(e.detail==="computo"||e.detail==="sal-prezzario"){try{stUnisci();}catch(_){}}
    });
    document.addEventListener("click",function(e){
      var b=e.target.closest&&e.target.closest("[data-st]");if(!b||b.classList.contains("on"))return;
      var v=b.getAttribute("data-st-v");
      if(v&&typeof window.fpVai==="function")window.fpVai(v);
      var nb=document.querySelector('nav.tabs button[data-tab="'+b.getAttribute("data-st")+'"]');
      if(nb)nb.click();
    });
  }
})();
