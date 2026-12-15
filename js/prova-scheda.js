/* PROVA (15 dic 2026): costruisce il «Cartello di cantiere» con i dati della scheda. Vale SOLO per prova-scheda.html. */
/* costruisce il cartello di cantiere dai dati della scheda (d) */
function piCartello(d){
  var e=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
  var righe=[];
  var nome=d.nome_attivita||d.nome; if(!nome) return null;
  righe.push(['Impresa esecutrice','<span class="pi-cart-v grande">'+e(nome)+'</span>',true]);
  var mest=(d.mestieri&&d.mestieri.length?d.mestieri:(d.mestiere?[d.mestiere]:[])).filter(function(m){return m&&m!=='Altro'});
  if(mest.length) righe.push(['Lavori di',e(mest.join(' · '))]);
  var zona=d.citta?(d.citta+(d.provincia&&d.provincia!==d.citta?' ('+d.provincia+')':' e provincia')):'';
  if(zona) righe.push(['Luogo dei lavori',e(zona)]);
  var anno=d.anno_fondazione||(d.anni_esperienza?(new Date().getFullYear()-d.anni_esperienza):null);
  if(anno) righe.push(['In attività dal',e(anno)+(d.anni_esperienza?' <small>· '+e(d.anni_esperienza)+' anni di esperienza</small>':'')]);
  if(d.num_recensioni>0) righe.push(['Recensioni','<span class="st">★★★★★</span> '+String(Number(d.valutazione_media).toFixed(1)).replace('.',',')+' <small>· '+e(d.num_recensioni)+' clienti</small>']);
  var ok=[]; if(d.partita_iva&&String(d.partita_iva).replace(/\D/g,'').length===11) ok.push('P.IVA presente'); if(d.verificata) ok.push('Verificata da TrovaImpresa');
  if(ok.length) righe.push(['Documenti',ok.map(function(x){return '<span class="pi-cart-ok">✓ '+e(x)+'</span>'}).join(' ')]);
  righe.push(['Preventivo','Gratis, senza impegno'+(d.sopralluogo_gratuito?' <small>· sopralluogo gratuito</small>':'')]);
  var h='<div class="pi-cart-w" id="pi-cartello"><div class="pi-cart" role="region" aria-label="Cartello di cantiere"><div class="pi-cart-testa"><b>Cartello di cantiere</b><img src="/img/trovaimpresa-logo-bianco.svg" alt="TrovaImpresa"></div>';
  righe.forEach(function(r){ h+='<div class="pi-cart-r"><div class="pi-cart-l">'+r[0]+'</div>'+(r[2]?r[1]:'<div class="pi-cart-v">'+r[1]+'</div>')+'</div>'; });
  h+='<button type="button" class="pi-cart-go" onclick="apriRichiesta()">Chiedi il preventivo</button></div><i class="pi-cart-palo s"></i><i class="pi-cart-palo d"></i></div>';
  return h;
}
