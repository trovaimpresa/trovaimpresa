/* attrezzo di prova: app operaio con database finto CON MEMORIA */
const path=require("path"),fs=require("fs");if(fs.existsSync("/home/claude/lib"))process.chdir("/home/claude/lib");   /* qui stanno playwright, jspdf e @supabase/supabase-js */
const B=require("../banco-gestionale.js");
const UID=B.UID,D=B.DATI,OP=D.gest_operatori[0].id,OUT=process.env.FOTO||"/tmp/foto-giornate";
const cors={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*","access-control-expose-headers":"content-range"};
const oggi=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
fs.mkdirSync(OUT,{recursive:true});
const PNG=path.join(OUT,"p.png");fs.writeFileSync(PNG,Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAoAAAAICAYAAADA+m62AAAAFUlEQVR42mNk+M9Qz0AEYBxVSF+FAAhKDveksOjmAAAAAElFTkSuQmCC","base64"));
const TUTTI={calendario:true,lavori:true,foto:true,note:true,rapportini:true,clienti:true,fatture:false,pagamenti:true,mezzi:true};
let browser,srv,base;
async function avvia(){srv=await B.servi();base="http://127.0.0.1:"+srv.address().port;browser=await B.chromium.launch({executablePath:process.env.CHROME});}
async function chiudi(){await browser.close();srv.close();}
function lav(n,o){return Object.assign({id:"00000000-0000-4000-8000-0000000009"+String(n).padStart(2,"0"),user_id:UID,cliente_id:null,operatore_id:OP,descrizione:"Lavoro "+n,dove:"Via "+n+", Rieti",data_prevista:oggi(),stato:"da_fare",lavoro_svolto:"",eliminato_il:null,mestiere_id:B.REPARTO,importo:1000},o||{})}
async function apri(o){o=o||{};
 const S={rete:true,lento:o.lento||0,ins:[],upd:[],del:[],up:[],rpc:[],guasto:null,db:Object.assign({gest_lavori:[lav(1),lav(2,{data_prevista:"2026-12-30"})],gest_ore:[],gest_rapportini:[],gest_spese:[],gest_foto:[],gest_video:[],gest_timbrature:[],gest_giornate_proposte:[],gest_messaggi:[],gest_op_preventivi:[],gest_carte_saldo:[],gest_carte_movimenti:[],gest_clienti:[],gest_scadenze:[],supporto_messaggi:[],gest_contatto_capo:[]},o.db||{}),
  rpcs:Object.assign({gest_mie_giornate:[],gest_squadra_nomi:null},o.rpcs||{})};
 S.db.gest_membri=[{membro_id:UID,impresa_id:o.impresa||UID,operatore_id:OP,ruolo:"operaio",stato:"attivo",permessi:o.perm||TUTTI}];
 S.db.gest_squadra_nomi=[{id:OP,nome:"Giovanni Prova",user_id:UID},{id:"op2",nome:"Luis",user_id:UID}];S.db.gest_operatori=[{id:OP,nome:"Giovanni Prova",user_id:UID}];
 const ctx=await browser.newContext({viewport:{width:o.w||375,height:o.h||740},isMobile:true,hasTouch:true,deviceScaleFactor:2,timezoneId:"Europe/Rome",locale:"it-IT",userAgent:o.ua});
 const p=await ctx.newPage();await B.collega(p,{rete:true,scritture:[]});
 S.cons=[];p.on("console",m=>{if(m.type()==="error")S.cons.push(m.text().slice(0,200))});
 let n=0;
 await p.route("**/rest/v1/**",async r=>{const q=r.request(),m=q.method(),u=new URL(q.url());if(m==="OPTIONS")return r.fulfill({status:204,headers:cors});
  if(!S.rete)return r.abort("internetdisconnected");if(S.lento)await new Promise(k=>setTimeout(k,S.lento));
  const t=u.pathname.replace("/rest/v1/","");const J=(o,s,h)=>r.fulfill({status:s||200,headers:Object.assign({},cors,h||{}),contentType:"application/json",body:JSON.stringify(o)});
  if(t.startsWith("rpc/")){const f=t.slice(4);S.rpc.push([f,q.postData()]);const v=S.rpcs[f];let a={};try{a=JSON.parse(q.postData())}catch(e){}return J(typeof v==="function"?v(a):(v===undefined?null:v));}
  if(S.guasto&&S.guasto(t,m))return J({message:"guasto finto",code:"X"},500);
  const T=S.db[t]=S.db[t]||[];
  const fil=T.filter(x=>[...u.searchParams].every(([k,v])=>{if(["select","order","limit","offset","columns"].includes(k))return true;const i=v.indexOf("."),op=v.slice(0,i),z=v.slice(i+1);const c=x[k];
    if(op==="eq")return String(c)===z;if(op==="neq")return String(c)!==z;if(op==="is")return z==="null"?c==null:String(c)===z;if(op==="in")return z.slice(1,-1).split(",").map(s=>s.replace(/^"|"$/g,"")).includes(String(c));
    if(op==="gte"||op==="lte"||op==="lt"||op==="gt"){const dt=/quando|created/.test(k);const a=dt?+new Date(c):String(c),b=dt?+new Date(/Z|[+-]\d\d:?\d\d$/.test(z)?z:z+"Z"):z;return op==="gte"?a>=b:op==="lte"?a<=b:op==="lt"?a<b:a>b}return true}));
  if(m==="POST"){let b=JSON.parse(q.postData());b=Array.isArray(b)?b:[b];const out=b.map(x=>Object.assign({id:"n"+(++n),created_at:new Date().toISOString(),data:oggi(),stato:"da_vedere",membro_id:UID,eliminato_il:null,letto_il:null},x,t==="gest_messaggi"?{autore:"operaio"}:{}));T.push(...out);S.ins.push([t,out]);return J(out,201)}
  if(m==="PATCH"){const b=JSON.parse(q.postData());fil.forEach(x=>Object.assign(x,b));S.upd.push([t,b,fil.map(x=>x.id)]);return J(fil)}
  if(m==="DELETE"){S.db[t]=T.filter(x=>!fil.includes(x));S.del.push([t,fil.map(x=>x.id)]);return J(fil)}
  const or=u.searchParams.get("order");if(or){const[k,dir]=or.split(",")[0].split(".");fil.sort((a,b)=>String(a[k]).localeCompare(String(b[k]))*(dir==="desc"?-1:1))}
  if(/pgrst\.object/.test(q.headers()["accept"]||""))return fil.length?J(fil[0]):J({code:"PGRST116",message:"0 rows",details:"The result contains 0 rows"},406);
  return J(m==="HEAD"?[]:fil,200,{"content-range":(fil.length?"0-"+(fil.length-1):"*")+"/"+fil.length});});
 await p.route("**/storage/v1/**",async r=>{const q=r.request(),m=q.method(),u=q.url();if(m==="OPTIONS")return r.fulfill({status:204,headers:cors});if(!S.rete)return r.abort("internetdisconnected");
  const J=(o,s)=>r.fulfill({status:s||200,headers:cors,contentType:"application/json",body:JSON.stringify(o)});
  if(/\/object\/sign\/[^/]+$/.test(u.split("?")[0]))return J(JSON.parse(q.postData()).paths.map(x=>({path:x,signedURL:"/object/sign/gestionale-foto/"+x+"?token=x",error:null})));
  if(m==="GET")return r.fulfill({status:200,headers:cors,contentType:"image/png",body:fs.readFileSync(PNG)});
  if(m==="DELETE"){S.del.push(["storage",q.postData()]);return J([])}
  const x=decodeURIComponent(u.split("/object/")[1]||"");if(S.guasto&&S.guasto("storage",m,x))return J({message:"guasto finto"},500);S.up.push(x);return J({Key:x,path:x})});
 await p.route("**/.netlify/functions/**",async r=>{if(!S.rete)return r.abort("internetdisconnected");return r.fulfill({status:200,contentType:"application/json",body:JSON.stringify(S.fn?S.fn(r.request()):{ok:true})})});
 await p.goto(base+"/gestionale-operatore.html"+(o.q||""),{waitUntil:"domcontentloaded"});await p.waitForTimeout(o.attesa||4500);
 p.S=S;p.foto=async(k,full)=>{await p.waitForTimeout(250);await p.screenshot({path:path.join(OUT,k+".png"),fullPage:!!full})};
 p.err=()=>p.evaluate(()=>window.__bancoErr);p.t=s=>p.evaluate(s=>{const e=document.querySelector(s);return e?e.innerText.replace(/\s+/g," ").trim():null},s||"body");
 return p;}
async function capo(o){const S={ins:[],upd:[],guasto:null,db:o.db};const D=B.DATI;const ctx=await browser.newContext({viewport:{width:o.w||1440,height:900},timezoneId:"Europe/Rome",locale:"it-IT"});const p=await ctx.newPage();await B.collega(p,{rete:true,scritture:[]});let n=0;
 await p.route("**/rest/v1/**",async r=>{const q=r.request(),m=q.method(),u=new URL(q.url()),t=u.pathname.replace("/rest/v1/","");if(m==="OPTIONS"||!(t in S.db))return r.fallback();
  const J=(o,s)=>r.fulfill({status:s||200,headers:cors,contentType:"application/json",body:JSON.stringify(o)});if(S.guasto&&S.guasto(t,m))return J({message:"guasto finto"},500);const T=S.db[t];
  const fil=T.filter(x=>[...u.searchParams].every(([k,v])=>{if(["select","order","limit","offset","columns"].includes(k))return true;const i=v.indexOf("."),op=v.slice(0,i),z=v.slice(i+1),c=x[k];if(op==="eq")return String(c)===z;if(op==="is")return z==="null"?c==null:true;if(op==="in")return z.slice(1,-1).split(",").map(s=>s.replace(/^"|"$/g,"")).includes(String(c));if(op==="gte")return String(c)>=z;if(op==="lte")return String(c)<=z;if(op==="lt")return String(c)<z;return true}));
  if(m==="POST"){let b=JSON.parse(q.postData());b=Array.isArray(b)?b:[b];const out=b.map(x=>Object.assign({id:"c"+(++n),created_at:new Date().toISOString(),eliminato_il:null},x));T.push(...out);S.ins.push([t,out]);return J(out,201)}
  if(m==="PATCH"){const b=JSON.parse(q.postData());fil.forEach(x=>Object.assign(x,b));S.upd.push([t,b,fil.length]);return J(fil)}return J(fil)});
 await p.goto(base+"/gestionale-app.html?vedi=impresa",{waitUntil:"domcontentloaded"});await p.waitForTimeout(5000);await p.evaluate(()=>{const s=document.querySelector("section.active");if(!s||!s.offsetParent)document.querySelector('[data-action="enter"]').click()});await p.waitForSelector("section.active",{state:"attached"});await p.waitForTimeout(1500);p.S=S;p.t=s=>p.evaluate(s=>{const e=document.querySelector(s);return e?e.innerText.replace(/\s+/g," ").trim():null},s);p.err=()=>p.evaluate(()=>window.__bancoErr);p.foto=k=>p.screenshot({path:path.join(OUT,k+".png")});return p;}
module.exports={capo,D,avvia,chiudi,apri,lav,oggi,UID,OP,PNG,TUTTI,OUT};
