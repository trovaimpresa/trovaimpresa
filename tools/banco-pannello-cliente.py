#!/usr/bin/env python3
"""Banco del pannello cliente (26 dic 2026): iscrizione, conferma, accesso, rubrica, ricerca, avvisi, account.
Pagine vere in Chrome; al posto di Supabase un database Postgres LOCALE con dentro lo stesso
sql/2026-12-26-clienti-rubrica.sql, quindi permessi e funzioni sono quelli veri.
Serve: postgres locale (database «ti», preparato da --base <file.sql>), il sito servito su
http://localhost:8123 e supabase-js (umd) passato come primo argomento.
Uso: python3 tools/banco-pannello-cliente.py <supabase.js> [cartella foto]"""
import base64, json, subprocess, sys, time, uuid
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright
LIB=open(sys.argv[1],encoding='utf8').read(); FOTO=sys.argv[2] if len(sys.argv)>2 else None
SITO='http://localhost:8123'
def q(sql):
    r=subprocess.run(['su','postgres','-c','cd /tmp; psql -d ti -At -v ON_ERROR_STOP=1 -f -'],input=sql,capture_output=True,text=True)
    if r.returncode: raise RuntimeError(r.stderr.strip())
    return '\n'.join(l for l in r.stdout.split('\n') if l not in('SET','')) .strip()
def lit(x): return 'null' if x is None else "'"+str(x).replace("'","''")+"'"
def come(uid,sql):
    ruolo='authenticated' if uid else 'anon'
    return q("begin; set local request.jwt.claim.sub='%s'; set local role %s;\n%s;\ncommit;"%(uid or '',ruolo,sql)).replace('BEGIN','').replace('COMMIT','').strip()
def jwt(uid): 
    b=lambda o: base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
    return b({'alg':'HS256','typ':'JWT'})+'.'+b({'sub':uid,'role':'authenticated','exp':int(time.time())+3600,'aal':'aal1','amr':[{'method':'password'}]})+'.x'
PW={}; mandate=[]; eliminati=[]
def utente(uid):
    r=json.loads(q("select json_build_object('id',id,'aud','authenticated','role','authenticated','email',email,'email_confirmed_at',email_confirmed_at,'user_metadata',raw_user_meta_data,'app_metadata',json_build_object(),'identities',json_build_array(json_build_object('id',id)),'created_at',now()) from auth.users where id='%s'"%uid)); return r
def sessione(uid): return {'access_token':jwt(uid),'token_type':'bearer','expires_in':3600,'expires_at':int(time.time())+3600,'refresh_token':'r'+uid,'user':utente(uid)}
def chi(req):
    a=req.headers.get('authorization','').replace('Bearer ','')
    try: p=a.split('.')[1]; return json.loads(base64.urlsafe_b64decode(p+'='*(-len(p)%4)))['sub']
    except Exception: return None
def finto(route):
    r=route.request; u=urlparse(r.url); qs=parse_qs(u.query); uid=chi(r); H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'*'}
    def out(o,st=200): route.fulfill(status=st,headers=H,content_type='application/json',body=json.dumps(o))
    if r.method=='OPTIONS': return out({})
    d=json.loads(r.post_data or '{}') if r.method!='GET' else {}
    try:
        p=u.path
        if p=='/auth/v1/signup':
            gia=q("select id from auth.users where email=%s"%lit(d['email']))
            if gia: return out({'id':str(uuid.uuid4()),'email':d['email'],'identities':[],'user_metadata':{}})
            n=str(uuid.uuid4()); q("insert into auth.users(id,email,raw_user_meta_data) values('%s',%s,%s::jsonb)"%(n,lit(d['email']),lit(json.dumps(d['data'])))); PW[d['email']]=(n,d['password']); mandate.append(d['email']); return out(utente(n))
        if p=='/auth/v1/verify':
            n=d['token_hash']; q("update auth.users set email_confirmed_at=now() where id='%s'"%n); return out(sessione(n))
        if p=='/auth/v1/token':
            if 'refresh_token' in d: return out(sessione(d['refresh_token'][1:]))
            t=PW.get(d['email'])
            if not t or t[1]!=d['password']: return out({'code':400,'error_code':'invalid_credentials','msg':'Invalid login credentials'},400)
            if not q("select email_confirmed_at from auth.users where id='%s'"%t[0]): return out({'code':400,'msg':'Email not confirmed'},400)
            return out(sessione(t[0]))
        if p=='/auth/v1/user': return out(utente(uid)) if uid else out({'msg':'no'},401)
        if p=='/auth/v1/logout': return route.fulfill(status=204,headers=H)
        if p.startswith('/rest/v1/rpc/'):
            fn=p.split('/')[-1]
            if not fn.startswith('cliente_'): return out(None)
            tp={'_impresa':'bigint','_voci':'text[]','_id':'uuid'}
            def v(k,x):
                if isinstance(x,list): return 'array['+','.join(map(lit,x))+']::text[]'
                return lit(x)+('::'+tp.get(k,'text'))
            return out(json.loads(come(uid,"select coalesce(to_json(public.%s(%s))::text,'null')"%(fn,','.join('%s=>%s'%(k,v(k,x)) for k,x in d.items()))) or 'null'))
        t=p.split('/')[-1]
        if t in('clienti','imprese'):
            f=' and '.join("%s=%s"%(k,lit(x[0][3:])) for k,x in qs.items() if x[0].startswith('eq.')) or 'true'
            if r.method=='PATCH':
                x=come(uid,"with t as (update public.%s set %s where %s returning *) select coalesce(json_agg(t),'[]') from t"%(t,','.join("%s=%s"%(k,lit(y)) for k,y in d.items()),f))
            else: x=come(uid,"select coalesce(json_agg(t),'[]') from public.%s t where %s"%(t,f))
            x=json.loads(x)
            if 'vnd.pgrst.object' in r.headers.get('accept',''): return out(x[0]) if x else out({'code':'PGRST116','message':'0 rows','details':'The result contains 0 rows'},406)
            return out(x)
        return out([])
    except RuntimeError as e: return out({'code':'P0001','message':str(e)},400)
rosse=[]; n=0
def ok(nome,c):
    global n; n+=1
    if not c: rosse.append(nome); print('ROSSA',nome)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    def pagina(w,h,app=False):
        c=b.new_context(viewport={'width':w,'height':h},locale='it-IT'); g=c.new_page(); g.errori=[]
        g.on('pageerror',lambda e:g.errori.append(str(e)[:200]))
        def via(r):
            u=r.request.url
            if 'supabase.co' in u: return finto(r)
            if 'supabase-js' in u: return r.fulfill(body=LIB,content_type='application/javascript')
            if '/.netlify/functions/elimina-account' in u:
                tk=json.loads(r.request.post_data)['access_token']; p=tk.split('.')[1]; i=json.loads(base64.urlsafe_b64decode(p+'='*(-len(p)%4)))['sub']; eliminati.append(i); q("delete from auth.users where id='%s'"%i); return r.fulfill(body='{"success":true}')
            if u.startswith(SITO):
                a=urlparse(u).path
                # Netlify aggiunge questi due script in fondo a OGNI pagina (Snippet injection): senza, il banco non vede la barra che copre la pagina
                if a in('/iscriviti-cliente','/entra','/profilo-impresa') or a.endswith('.html'):
                    p=r.fetch(url=u if a.endswith('.html') else u.replace(a,a+'.html')); return r.fulfill(response=p,body=p.text().replace('</body>','<script src="/js/assistente-trovaimpresa.js" defer></script><script src="/js/blu-scuro.js"></script></body>'))
                return r.continue_()
            if u.startswith('data'): return r.continue_()
            r.abort()
        g.route('**/*',via)
        g.add_init_script("try{localStorage.setItem('cookie_consent','tecnici');localStorage.setItem('cookieConsent','necessary')}catch(e){}")
        if app: g.add_init_script("window.__v=[];window.webkit={messageHandlers:{tiVolto:{postMessage:function(a){__v.push(a);return Promise.resolve(a==='stato'?{disponibile:true,tipo:'volto',acceso:false,uscire:false}:{ok:true})}}}}")
        return g
    def foto(g,nome):
        if FOTO: g.screenshot(path=f'{FOTO}/{nome}.png')
    def larga(g): return g.evaluate('document.documentElement.scrollWidth')<=g.viewport_size['width']
    # 1. ISCRIZIONE
    imp0=int(q('select count(*) from imprese'))
    g=pagina(1900,1000); g.goto(SITO+'/iscriviti-cliente?citta=Rieti&tipo=mestiere&mestiere=Vetraio&etichetta=Vetraio')
    g.wait_for_timeout(700); ok('avviso chiesto scritto in cima',g.locator('#riga-avviso').inner_text().endswith('Vetraio a Rieti.')); ok('citta riportata',g.input_value('#citta')=='Rieti'); foto(g,'iscrizione-pc')
    g.click('#btn-next'); ok('senza nome non parte',g.is_visible('#form-msg'))
    g.fill('#nome','Laura'); g.fill('#citta','Paperopoli'); g.fill('#email','laura.prova@example.com'); g.fill('#password','corta'); g.click('#btn-next'); ok('citta finta fermata','elenco' in g.inner_text('#form-msg'))
    g.fill('#citta','roma'); g.click('#btn-next'); ok('password corta fermata','8 caratteri' in g.inner_text('#form-msg'))
    g.fill('#password','ProvaBuona1'); g.click('#btn-next'); ok('senza termini non parte','Termini' in g.inner_text('#form-msg'))
    g.check('#termini'); ok('avvisi spenti in partenza',not g.is_checked('#avvisi')); g.click('#btn-next'); g.wait_for_selector('#fatto:not([hidden])'); ok('dice di guardare la mail','laura.prova@example.com' in g.inner_text('#fatto')); foto(g,'iscrizione-fatto-pc')
    L=PW['laura.prova@example.com'][0]
    ok('nasce il cliente',q("select nome||citta||regione from clienti where user_id='%s'"%L)=='LauraRomaLazio'); ok('nessuna impresa in piu',int(q('select count(*) from imprese'))==imp0)
    g.goto(SITO+'/iscriviti-cliente'); g.wait_for_timeout(400); g.fill('#nome','Laura'); g.fill('#citta','Roma'); g.fill('#email','laura.prova@example.com'); g.fill('#password','ProvaBuona1'); g.check('#termini'); g.click('#btn-next'); g.wait_for_timeout(800); ok('email doppia','già registrata' in g.inner_text('#form-msg'))
    # 2. ACCESSO PRIMA DELLA CONFERMA, CONFERMA
    g.goto(SITO+'/login-impresa.html?cliente=1'); ok('accesso parla di rubrica','rubrica' in g.inner_text('#accedi-sotto')); g.fill('#email','laura.prova@example.com'); g.fill('#password','ProvaBuona1'); g.click('#btn-login'); g.wait_for_timeout(700); ok('non confermata: resta fuori','confermare' in g.inner_text('#errore'))
    g.goto(SITO+'/conferma.html?token_hash='+L+'&type=email'); g.wait_for_selector('#fatto:not([hidden])'); ok('conferma da cliente','rubrica' in g.inner_text('#fatto h1')); ok('niente scheda online','scheda' not in g.inner_text('#fatto')); foto(g,'conferma-pc')
    ok('avviso acceso alla conferma',q("select citta||mestiere from avvisi_clienti where email='laura.prova@example.com'")=='RietiVetraio')
    # 3. PANNELLO
    g.click('#fatto a.btn'); g.wait_for_selector('.cx h3'); ok('saluto','Ciao Laura' in g.inner_text('h1')); g.wait_for_timeout(1500); ok('la barra del sito non copre il pannello',g.locator('.tb-bar,.tbm').count()==0 and g.is_visible('#q') and g.is_visible('#btn-esci')); ok('rubrica vuota invita','Comincia' in g.inner_text('#x')); foto(g,'vuota-pc')
    g.click('[data-cerca^="Idraulico"]'); g.wait_for_selector('#avvisami'); ok('idraulico a Roma (vuoto o vicini)','Idraulico' in g.inner_text('#x h2') and 'nessun' not in g.inner_text('#x').lower())
    def cerca(t): g.fill('#q',t); g.press('#q','Enter'); g.wait_for_function("document.querySelector('#avvisami')&&document.querySelector('#q').value===%s"%json.dumps(t)); g.wait_for_timeout(250)
    cerca('vetraio Roma'); ok('trova il vetraio',g.locator('.r').count()==1 and 'Finta 1' in g.inner_text('.r')); g.click('[data-salva]'); g.wait_for_timeout(400); ok('salvato','Salvato' in g.inner_text('.r'))
    cerca('vetraio Rieti'); ok('Rieti: i vicini','vicino a Rieti' in g.inner_text('#x h2') and 'km' in g.inner_text('.r')); foto(g,'vicini-pc')
    cerca('cerco un vetraio a Milano'); ok('Milano: propone avviso','avvisiamo' in g.inner_text('#x')); g.click('#avvisami'); g.wait_for_timeout(500); ok('avviso messo','Fatto' in g.inner_text('.av'))
    cerca('Finta 5'); ok('cerca per nome','Finta 5' in g.inner_text('#x .r')); g.click('[data-salva]'); g.wait_for_timeout(400)
    cerca('xyzabc Roma'); ok('parola sconosciuta: mai vuoto','Non conosco' in g.inner_text('#x') and g.locator('.r').count()>3)
    g.go_back(); g.wait_for_timeout(600); ok('indietro torna alla ricerca di prima',g.input_value('#q')=='Finta 5')
    g.click('.m [data-v=rubrica]'); g.wait_for_selector('[data-f]'); g.wait_for_timeout(300); ok('ultimo in cima','Finta 5' in g.locator('.r').first.inner_text()); ok('numero nascosto senza si',g.locator('[data-chiama]').count()==0); ok('scrivi apre il modulo','richiesta=1' in g.get_attribute('.r .a a','href'))
    q("update imprese set numero_in_rubrica=true where nome='Finta 1'"); g.reload(); g.wait_for_selector('.r'); ok('col si compare Chiama',g.locator('[data-chiama]').count()==1 and g.get_attribute('[data-chiama]','href')=='tel:333000001'); foto(g,'rubrica-pc')
    g.click('[data-f=professionista]'); g.wait_for_timeout(400); ok('filtro',g.locator('.r').count()==0); g.click('[data-f=tutti]'); g.wait_for_timeout(400)
    come(None,"insert into preventivi(impresa_id,nome,email,tipo_lavoro) values(2,'Laura','laura.prova@example.com','bagno')"); g.click('.m [data-v=richieste]'); g.wait_for_timeout(500); ok('le mie richieste','In attesa' in g.inner_text('#x'))
    g.click('.m [data-v=avvisi]'); g.wait_for_timeout(500); ok('due avvisi',g.locator('.r').count()==2); g.locator('[data-spegni]').first.click(); g.wait_for_timeout(600); ok('uno tolto',g.locator('.r').count()==1)
    g.click('[data-v=account]'); g.wait_for_selector('#f-dati'); g.fill('#a-nome','Laura Bianchi'); g.fill('#a-citta','Milano'); g.click('#f-dati .b'); g.wait_for_timeout(500); ok('dati salvati',q("select nome||citta from clienti where user_id='%s'"%L)=='Laura BianchiMilano'); foto(g,'account-pc')
    ok('niente errori js (computer)',not g.errori)
    # il nome dell'impresa e' testo altrui
    q("update imprese set nome='<img src=x onerror=alert(1)>Bella' where nome='Finta 5'"); g.click('.m [data-v=rubrica]'); g.wait_for_timeout(500); ok('nome altrui innocuo',g.locator('.r img[src=x]').count()==0)
    # 4. MARCO dal telefono: non vede niente di Laura
    t=pagina(375,812,app=True); t.goto(SITO+'/iscriviti-cliente'); t.wait_for_timeout(500); ok('iscrizione sta nello schermo',larga(t)); foto(t,'iscrizione-tel'); t.fill('#nome','Marco'); t.fill('#citta','Milano'); t.fill('#email','marco.prova@example.com'); t.fill('#password','ProvaBuona2'); t.check('#termini'); t.check('#avvisi'); t.click('#btn-next'); t.wait_for_selector('#fatto:not([hidden])'); M=PW['marco.prova@example.com'][0]
    q("update auth.users set email_confirmed_at=now() where id='%s'"%M); ok('avvisi e consigli di Marco',q("select count(*) from avvisi_clienti where email='marco.prova@example.com'")=='3')
    t.goto(SITO+'/login-impresa.html'); t.fill('#email','marco.prova@example.com'); t.fill('#password','ProvaBuona2'); t.click('#btn-login'); t.wait_for_url('**/pannello-cliente.html'); t.wait_for_selector('#ti-volto'); ok('nell app chiede il volto',True); foto(t,'volto-tel'); t.click('#v-si'); t.wait_for_timeout(300); ok('volto acceso','accendi' in t.evaluate('__v') and t.locator('#ti-volto').count()==0)
    t.wait_for_selector('.cx'); ok('Marco parte vuoto','Comincia' in t.inner_text('#x')); ok('pannello sta nello schermo',larga(t)); ok('sul telefono si vede la ricerca',t.is_visible('#q') and t.locator('.tbm').count()==0); foto(t,'vuota-tel')
    t.goto(SITO+'/entra'); t.wait_for_url('**/pannello-cliente.html'); ok('l app apre dritta il pannello',True)
    t.goto(SITO+'/pannello-cliente.html#cerca=vetraio%20Rieti'); t.reload(); t.wait_for_selector('#avvisami'); ok('link della mail apre la ricerca','Rieti' in t.inner_text('#x h2')); ok('ricerca sta nello schermo',larga(t)); foto(t,'vicini-tel')
    # 5. ELIMINA
    g.click('[data-v=account]'); g.wait_for_selector('#via-1'); g.click('#via-1'); g.click('#via-no'); g.wait_for_timeout(200); ok('ci ripensa',not eliminati); g.click('#via-1'); g.click('#via-2'); g.wait_for_timeout(600); ok('eliminato',eliminati==[L] and 'Abbiamo cancellato' in g.inner_text('#x')); ok('rubrica sparita',q("select count(*) from cliente_rubrica where user_id='%s'"%L)=='0')
    # 6. CHI NON E' ENTRATO, E UN'IMPRESA
    s=pagina(375,812); s.goto(SITO+'/pannello-cliente.html'); s.wait_for_url('**/login-impresa.html?cliente=1'); ok('senza accesso va all ingresso',True)
    ok('niente errori js (telefono)',not t.errori)
    b.close()
print(('BANCO OK: ' if not rosse else 'BANCO ROSSO: ')+f'{n-len(rosse)} su {n}', rosse or '')
sys.exit(1 if rosse else 0)
