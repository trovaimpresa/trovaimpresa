#!/usr/bin/env python3
"""Banco della voce «Clienti» del pannello admin (26 dic 2026): registrati, da invitare, invito via email, modulo gia' scritto.
Serve Postgres locale, database «tiadm»: tools/banco-pannello-cliente-base.sql, i tre sql del 2026-12-26 dei clienti,
`alter table auth.users add last_sign_in_at timestamptz; alter table imprese add email text`, poi sql/2026-12-26-admin-clienti.sql e sql/2026-12-26-invito-richiesta.sql.
Le email sono finte (non parte niente). Uso: SUPABASE_JS=<supabase.js 2.39.8 umd> python3 tools/banco-admin-clienti.py [cartella foto]"""
import json,subprocess,sys,time,urllib.request,os
from playwright.sync_api import sync_playwright
S='http://127.0.0.1:8131'; FOTO=sys.argv[1] if len(sys.argv)>1 else None; male=[]; n=0
def q(s,ruolo=None):
    r=subprocess.run(['su','postgres','-c','cd /tmp; psql -d tiadm -At -q -v ON_ERROR_STOP=1 -f -'],input=(f'set role {ruolo};' if ruolo else '')+s,capture_output=True,text=True); return r.stdout.strip() if not r.returncode else 'ERR '+r.stderr
def ok(c,t):
    global n; n+=1
    if not c: male.append(t); print('NO',t)
def f(nome,b):
    r=urllib.request.Request(S+'/.netlify/functions/'+nome,json.dumps(b).encode(),{'Content-Type':'application/json'})
    try: x=urllib.request.urlopen(r); return x.status,json.load(x)
    except urllib.error.HTTPError as e: return e.code,json.loads(e.read() or b'{}')
mail=lambda: json.load(urllib.request.urlopen(S+'/_mail'))
A={'u':'a','p':'p'}
base=q("""create table if not exists avvisi_inviati(avviso_id uuid,inviato_il timestamptz default now()); grant all on all tables in schema public to service_role; truncate clienti,cliente_rubrica,avvisi_clienti cascade; delete from auth.users; delete from imprese where email is not null;
insert into auth.users(email,email_confirmed_at,raw_user_meta_data,last_sign_in_at) values
 ('maria@x.it',now(),'{"tipo":"cliente","consigli":"no","nome":"Maria <b>Bianchi</b>","citta":"Roma"}',now()),
 ('anna@x.it',null,'{"tipo":"cliente","consigli":"no","nome":"Anna Neri","citta":"Milano"}',null);
insert into cliente_rubrica(user_id,impresa_id) select u.id,i.id from auth.users u, (select id from imprese limit 2) i where email='maria@x.it';
insert into cliente_scadenze(user_id,titolo,data) select id,'SEGRETO',current_date from auth.users where email='maria@x.it';
insert into imprese(nome,email,tipo) values ('Edil Prova','edil@x.it','impresa');
insert into avvisi_clienti(email,citta,tipo,mestiere,confermato_il,attivo) values
 ('Luca@x.it','Roma','artigiano',null,now(),true),('luca@x.it','Rieti','artigiano','Idraulica',now(),true),
 ('sara@x.it','Torino','impresa',null,now(),true),('gino_1@x.it','Bari','impresa',null,now(),true),('ginoA1@x.it','Bari','artigiano',null,null,true),
 ('maria@x.it','Roma','impresa',null,now(),true),('edil@x.it','Roma','impresa',null,now(),true),
 ('noconf@x.it','Roma','impresa',null,null,true),('spento@x.it','Roma','impresa',null,now(),false);""")
if 'ERR' in base: sys.exit(base)
for r in('anon','authenticated'): ok('permission denied' in q('select admin_clienti()',r),r+' legge i clienti')
srv=subprocess.Popen(['node',os.path.join(os.path.dirname(os.path.abspath(__file__)),'banco-admin-clienti-server.js')],stdout=subprocess.PIPE); srv.stdout.readline()
try:
    ok(f('admin-clienti',{'a':'lista'})[0]==401,'lista senza password'); ok(f('admin-clienti',{'a':'invita','email':['sara@x.it'],'u':'a','p':'x'})[0]==401,'invito con password sbagliata')
    c,d=f('admin-clienti',{**A,'a':'lista'}); ok(c==200 and len(d['registrati'])==2,'registrati')
    ok(sorted(x['email'] for x in d['invitare'])==['gino_1@x.it','luca@x.it','sara@x.it'],'chi invitare: '+str(d['invitare']))
    ok('token' not in json.dumps(d) and 'SEGRETO' not in json.dumps(d),'escono codici o cose private')
    m=[x for x in d['registrati'] if x['email']=='maria@x.it'][0]; ok(m['rubrica']==2 and m['casa'] and m['confermato'],'conti di Maria')
    f('admin-clienti',{**A,'a':'invita','email':['estraneo@x.it','edil@x.it','noconf@x.it','spento@x.it','maria@x.it']}); ok(len(mail())==0,'scrive a chi non deve')
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path='/usr/bin/google-chrome'); g=b.new_context(viewport={'width':1440,'height':900}).new_page(); err=[]
        g.on('pageerror',lambda e: err.append(str(e))); dial=[]; g.on('dialog',lambda x:(dial.append(x.message),x.accept()))
        LIB=os.environ.get('SUPABASE_JS'); via=lambda r: r.continue_() if '127.0.0.1' in r.request.url else (r.fulfill(body=open(LIB).read(),content_type='text/javascript') if LIB and 'supabase-js' in r.request.url else r.abort())
        g.route('**/*',via)
        g.goto(S+'/admin.html',wait_until='domcontentloaded'); g.wait_for_timeout(2000)
        g.evaluate("()=>{adminU='a';adminP='p';document.getElementById('login-screen').style.display='none';for(let e=document.getElementById('sec-clienti-iscritti').parentElement;e&&e!==document.body;e=e.parentElement)if(getComputedStyle(e).display==='none')e.style.display='block';const s=document.createElement('style');s.textContent='[id*=cookie]{display:none!important}';document.head.append(s);showSection('clienti-iscritti')}")
        g.wait_for_timeout(2500); T=lambda s: g.locator(s).inner_text()
        ok('2 clienti registrati' in T('#cli-count'),'titolo registrati: '+T('#cli-count')); ok('<b>Bianchi</b>' in T('#cli-corpo'),'nome non protetto')
        ok(T('#cli-n-inv')=='3' and T('#cli-n-avv')=='9','numeri linguette '+T('#cli-n-inv')+' '+T('#cli-n-avv'))
        ok(g.locator('#badge-clienti-iscritti').text_content()=='8','badge '+g.locator('#badge-clienti-iscritti').text_content())
        g.fill('#cli-search','milano'); ok(g.locator('#cli-corpo tr').count()==1,'cerca')
        if FOTO: g.fill('#cli-search',''); g.screenshot(path=FOTO+'/registrati.png')
        g.click('[data-cli=invitare]'); ok(g.locator('#cli-corpo tr').count()==3 and g.locator('#cli-tutti').is_visible(),'elenco da invitare')
        if FOTO: g.screenshot(path=FOTO+'/invitare.png')
        urllib.request.urlopen(S+'/_guasto',b'sara@x.it')
        g.click('[data-invita="gino_1@x.it"]'); g.wait_for_timeout(2500); ok([x['to'][0] for x in mail()]==['gino_1@x.it'],'invito a uno'); ok(q("select count(*) from avvisi_clienti where invitato_il is not null")=='1','il _ prende un altro')
        g.click('#cli-tutti'); g.wait_for_timeout(4500); ok([x['to'][0] for x in mail()]==['gino_1@x.it','luca@x.it'],'invita tutti'); ok(any('non è partito' in x for x in dial),'invito fallito non detto')
        ok('1 da invitare · 2 invitati' in T('#cli-count'),'conto dopo: '+T('#cli-count'))
        urllib.request.urlopen(S+'/_guasto',b''); g.click('[data-invita="sara@x.it"]'); g.wait_for_timeout(2500); ok(len(mail())==3,'riprova dopo il guasto')
        f('admin-clienti',{**A,'a':'invita','email':['luca@x.it','sara@x.it','gino_1@x.it']}); ok(len(mail())==3,'secondo invito alla stessa persona')
        g.click('[data-cli=avvisi]'); ok(g.locator('#table-clienti-iscritti tr').count()==9 and g.locator('#cli-vista').is_hidden(),'elenco avvisi di prima')
        if FOTO: g.screenshot(path=FOTO+'/avvisi.png')
        ok(not [e for e in err if 'admin-clienti' in e or 'cli' in e.lower()],'errori: '+str(err[:3]))
        L=[x for x in mail() if x['to'][0]=='luca@x.it'][0]; ok('Roma e Rieti' in L['html'] or 'Rieti e Roma' in L['html'],'citta nella mail'); ok('luca@x.it' not in L['html'],'email nel link')
        link=L['html'].split('/iscriviti-cliente#invito=')[1][:36]
        h=b.new_context(viewport={'width':375,'height':800},is_mobile=True,has_touch=True).new_page(); h.route('**/*',via)
        h.goto(S+'/iscriviti-cliente#invito='+link,wait_until='domcontentloaded'); h.wait_for_timeout(2000)
        ok(h.input_value('#email')=='luca@x.it' or h.input_value('#email')=='Luca@x.it','email gia scritta: '+h.input_value('#email')); ok(h.input_value('#citta') in('Roma','Rieti'),'citta gia scritta: '+h.input_value('#citta')); ok('invito' not in h.url,'codice nell indirizzo')
        if FOTO: h.screenshot(path=FOTO+'/modulo.png')
        ok(f('avvisi-gestione',{'a':'invito','t':'00000000-0000-0000-0000-000000000000'})[0]==404,'codice finto')
        b.close()
    for r in('anon','authenticated'): ok('permission denied' in q("select email_ha_account('maria@x.it')",r),r+' chiede chi e iscritto')
    ok([q(f"select email_ha_account('{e}')",'service_role') for e in(' MARIA@x.it','edil@x.it','luca@x.it')]==['t','t','f'],'chi ha un account')
    q("insert into auth.users(email,email_confirmed_at,raw_user_meta_data) values ('sara@x.it',now(),'{\"tipo\":\"cliente\",\"consigli\":\"no\",\"nome\":\"Sara\",\"citta\":\"Torino\"}')")
    d=f('admin-clienti',{**A,'a':'lista'})[1]; ok([x['invito'] for x in d['registrati'] if x['email']=='sara@x.it']==[True] and len(d['invitare'])==2,'chi entra passa fra i registrati')
    q("update clienti set del_fondatore=true where user_id=(select id from auth.users where email='maria@x.it')")
    with sync_playwright() as pw:   # «Sei tu»: si vede, non si conta
        b=pw.chromium.launch(executable_path='/usr/bin/google-chrome'); g=b.new_context(viewport={'width':1440,'height':900}).new_page(); g.route('**/*',lambda r: r.continue_() if '127.0.0.1' in r.request.url else (r.fulfill(body=open(LIB).read(),content_type='text/javascript') if LIB and 'supabase-js' in r.request.url else r.abort()))
        g.goto(S+'/admin.html',wait_until='domcontentloaded'); g.wait_for_timeout(2000)
        g.evaluate("()=>{adminU='a';adminP='p';document.getElementById('login-screen').style.display='none';for(let e=document.getElementById('sec-clienti-iscritti').parentElement;e&&e!==document.body;e=e.parentElement)if(getComputedStyle(e).display==='none')e.style.display='block';showSection('clienti-iscritti')}"); g.wait_for_timeout(2500)
        ok(g.locator('#cli-corpo tr').count()==3 and g.locator('#cli-corpo tr:has-text("Sei tu")').count()==1 and 'maria@x.it' in g.inner_text('#cli-corpo tr:has-text("Sei tu")'),'Sei tu nella riga giusta')
        ok(g.inner_text('#cli-n-reg')=='2' and '2 clienti registrati' in g.inner_text('#cli-count') and g.inner_text('#cli-numeri .v >> nth=0')=='2','Sei tu contato'); ok(g.text_content('#badge-clienti-iscritti')=='7','badge con Sei tu: '+g.text_content('#badge-clienti-iscritti')); b.close()
finally: srv.kill()
print('prove',n,'difetti',len(male))
