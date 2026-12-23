/* 23 dic 2026 — «Manca materiale»: da quello che uno scrive o detta alle righe
   della lista, una per cosa. Un posto solo: lo usano l'app dell'operaio
   (js/op-materiale.js) e il gestionale (js/gest-materiale.js).
     «mi servono 10 sacchi di colla e 2 tubi di silicone» -> 2 righe
   ⛔ La virgola dentro un numero («3,5 m») non divide; «viti da 4 e 5 mm» nemmeno. */
window.materialeRighe=function(t){
  return String(t||"").replace(/(\D)\s+e\s+(?=\d+\s+[a-zà-ù]{3,})/gi,"$1\n").split(/\n|;|,(?=\D)/).map(function(r){
    r=r.replace(/\s+/g," ").trim().replace(/^[-•*·]\s*/,"").replace(/^e\s+/i,"").replace(/^((mi|ci)\s+)?(serve|servono|manca|mancano)\s+/i,"").replace(/[.,\s]+$/,"");
    return (r.charAt(0).toUpperCase()+r.slice(1)).slice(0,300);
  }).filter(Boolean);
};
