/* ===== 13 dic 2026 — LE TUE SCADENZE (riquadro #pan-scad dei 3 pannelli) =====
   26 dic 2026: un file solo per impresa, artigiano e professionisti (prima era copiato nelle pagine).
   Il professionista ha data-per="studio" sul riquadro: cambiano solo le parole di quando e' vuoto.
   Legge le scadenze aperte di gest_scadenze (solo le sue: eq user_id) e
   mostra le 3 piu' vicine. Nessuna scadenza -> invito ad aggiungere le 5
   di ogni impresa: il gestionale apre da solo la finestra (sessionStorage). */
(function(){
  function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function oggiStr(){var d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
  function giorni(ds){var a=ds.split('-').map(Number),b=oggiStr().split('-').map(Number);return Math.round((Date.UTC(a[0],a[1]-1,a[2])-Date.UTC(b[0],b[1]-1,b[2]))/864e5);}
  function testo(n){
    if(n<0) return n===-1?'scaduta ieri':'scaduta da '+(-n)+' giorni';
    if(n===0) return 'scade oggi';
    if(n===1) return 'domani';
    if(n<=60) return 'fra '+n+' giorni';
    var m=Math.round(n/30); return m<12?'fra '+m+' mesi':'fra '+(Math.round(n/365)||1)+(Math.round(n/365)>1?' anni':' anno');
  }
  async function carica(){
    var box=document.getElementById('pan-scad');if(!box||typeof sb==='undefined')return;
    var u=null;try{var r=await sb.auth.getSession();u=r&&r.data&&r.data.session&&r.data.session.user;}catch(e){}
    if(!u)return;
    var q=await sb.from('gest_scadenze').select('id,titolo,tipo_pratica,data_scadenza,stato')
      .eq('user_id',u.id).is('eliminato_il',null).neq('stato','fatta')
      .order('data_scadenza',{ascending:true}).limit(3);
    if(q.error)return;
    /* anche le scadenze delle persone della Squadra (visita medica, formazione,
       documento, permesso): nel gestionale si leggono dalla scheda persona */
    var P=[];
    try{
      var qo=await sb.from('gest_operatori').select('nome,visita_medica_scadenza,formazione_scadenza,documento_scadenza,permesso_scadenza').eq('user_id',u.id);
      var T=[['visita_medica_scadenza','Visita medica'],['formazione_scadenza','Formazione sicurezza'],['documento_scadenza',"Documento d'identit\u00e0"],['permesso_scadenza','Permesso di soggiorno']];
      (qo.data||[]).forEach(function(o){T.forEach(function(t){if(o[t[0]])P.push({titolo:t[1]+(o.nome?' \u2014 '+o.nome:''),data_scadenza:o[t[0]]});});});
    }catch(e){}
    var L=(q.data||[]).concat(P).sort(function(a,b){return String(a.data_scadenza).localeCompare(String(b.data_scadenza));}).slice(0,3),lista=document.getElementById('pan-scad-lista'),btn=document.getElementById('pan-scad-btn');
    if(!L.length){
      var studio=box.getAttribute('data-per')==='studio';
      lista.innerHTML='<div style="background:#f4f7fb;border-radius:12px;padding:16px 18px;font-size:18px;color:#0a2a4d;line-height:1.5"><b>'
        +(studio?'Polizza professionale, albo, crediti formativi, fine lavori, taratura degli strumenti.</b>'
          :'Patente a crediti, DURC, assicurazione, visite mediche, corsi di sicurezza.</b><br>Segna le date: ti avvisiamo prima che scadano.')+'</div>';
      btn.textContent=studio?'Aggiungi una data\u00a0→':'Aggiungi le 5 scadenze\u00a0→';
      /* il pacchetto delle 5 c'e' solo per imprese e artigiani */
      if(!studio)btn.onclick=function(){try{sessionStorage.setItem('ti_scad_pacchetto','1');}catch(e){}};
    }else{
      lista.innerHTML=L.map(function(s){
        var n=giorni(s.data_scadenza),col=n<0?['#fdecea','#c0392b','#c0392b']:n<=30?['#fff7ed','#e8733a','#b45309']:['#f4f7fb','#1f6fd1','#44546a'];
        return '<a href="/gestionale-app.html#scadenzario" class="pan-scad-riga" style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;background:'+col[0]+';border-radius:12px;padding:14px 18px;font-size:18px;color:#1a1a1a;text-decoration:none">'
          +'<span style="width:12px;height:12px;border-radius:50%;background:'+col[1]+';flex:0 0 auto"></span>'
          +'<b style="flex:1 1 140px;min-width:0">'+esc(s.titolo||s.tipo_pratica||'Scadenza')+'</b>'
          +'<span style="color:'+col[2]+';font-weight:700;white-space:nowrap">'+testo(n)+'</span></a>';
      }).join('');
    }
    box.style.display='block';
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(carica,800);});else setTimeout(carica,800);
  try{sb.auth.onAuthStateChange(function(ev){if(ev==='SIGNED_IN')setTimeout(carica,300);});}catch(e){}
})();
