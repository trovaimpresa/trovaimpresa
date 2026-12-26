#!/usr/bin/env python3
"""Banco del pannello cliente (26 dic 2026): iscrizione, conferma, accesso, rubrica, ricerca, avvisi, account.
Pagine vere in Chrome; al posto di Supabase un database Postgres LOCALE con dentro lo stesso
sql/2026-12-26-clienti-rubrica.sql, quindi permessi e funzioni sono quelli veri.
Serve: postgres locale (database «ti»: tools/banco-pannello-cliente-base.sql, poi i sql del 2026-12-26 clienti-rubrica, cliente-casa, cliente-documenti e cliente-file), il sito servito su
http://localhost:8123 e supabase-js (umd) passato come primo argomento.
Uso: python3 tools/banco-pannello-cliente.py <supabase.js> [cartella foto]"""
import base64, json, subprocess, sys, time, uuid
from urllib.parse import urlparse, parse_qs, quote, unquote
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
q2=come
def jwt(uid): 
    b=lambda o: base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
    return b({'alg':'HS256','typ':'JWT'})+'.'+b({'sub':uid,'role':'authenticated','exp':int(time.time())+3600,'aal':'aal1','amr':[{'method':'password'}]})+'.x'
DEP={}; rotto=[]; PW={}; mandate=[]; eliminati=[]; telefono=[]; chieste=[]; EM=[200,{}]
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
    d=json.loads(r.post_data or '{}') if r.method!='GET' and not u.path.startswith('/storage/v1/object/casa-cliente/') else {}
    try:
        p=unquote(u.path)
        if p.startswith('/storage/v1/'):
            if p.startswith('/storage/v1/object/sign/casa-cliente') and r.method=='POST':
                return out([dict(path=x,signedURL='/f?p='+quote(x),error=None) if q2(uid,"select count(*) from storage.objects where bucket_id='casa-cliente' and name=%s"%lit(x))=='1' else dict(path=x,signedURL=None,error='Either the object does not exist or you do not have access to it') for x in d['paths']])
            if p=='/storage/v1/f': k=qs['p'][0]; return route.fulfill(status=200,headers=H,body=DEP[k][0],content_type=DEP[k][1])
            if r.method=='DELETE':
                x=json.loads(q2(uid,"with t as (delete from storage.objects where bucket_id='casa-cliente' and name=any(array[%s]) returning name) select coalesce(json_agg(t),'[]') from t"%','.join(map(lit,d['prefixes']))))
                for y in x: DEP.pop(y['name'],None)
                return out(x)
            k=p.split('/object/casa-cliente/')[1]
            if rotto: rotto.pop(); return route.abort()
            b=r.post_data_buffer; t='application/pdf' if b'application/pdf' in b[:600] else 'image/jpeg'
            i=b.find(b'%PDF' if t[0]=='a' else b'\xff\xd8'); c=b[i:b.rfind(b'\r\n--')]
            try: q2(uid,"insert into storage.objects(bucket_id,name,metadata) values('casa-cliente',%s,'{\"size\":%d}')"%(lit(k),len(c)))
            except RuntimeError: return out({'statusCode':'403','error':'Unauthorized','message':'new row violates row-level security policy'},400)
            DEP[k]=(c,t); return out({'Key':'casa-cliente/'+k,'Id':'x'})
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
            tp={'_impresa':'bigint','_voci':'text[]','_altro':'text[]','_id':'uuid' if fn=='cliente_avviso_togli' else 'bigint','_ultimo':'date','_data':'date','_ogni':'int','_spesa':'numeric','_scadenza':'bigint','_peso':'bigint','_si':'boolean'}
            def v(k,x):
                if isinstance(x,list): return 'array['+','.join(map(lit,x))+']::text[]'
                return lit(x)+('::'+tp.get(k,'text'))
            return out(json.loads(come(uid,"select coalesce(to_json(public.%s(%s))::text,'null')"%(fn,','.join('%s=>%s'%(k,v(k,x)) for k,x in d.items()))) or 'null'))
        t=p.split('/')[-1]
        if t=='imprese_pubbliche': return out(json.loads(come(uid,"select coalesce(json_agg(t),'[]') from (select id,sa_fare from public.imprese_pubbliche where id in %s) t"%qs['id'][0][3:])))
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
                tk=json.loads(r.request.post_data)['access_token']; p=tk.split('.')[1]; i=json.loads(base64.urlsafe_b64decode(p+'='*(-len(p)%4)))['sub']; eliminati.append(i)
                mie=[k for k in DEP if k.startswith(i+'/')]
                for k in mie: DEP.pop(k); q("delete from storage.objects where name='%s'"%k)
                q("delete from auth.users where id='%s'"%i); return r.fulfill(body='{"success":true}')
            if '/.netlify/functions/emilia-consiglia' in u:
                chieste.append((r.request.headers.get('authorization',''),json.loads(r.request.post_data))); return r.fulfill(status=EM[0],json=EM[1])
            if '/.netlify/functions/avviso-sera' in u:
                if r.request.method=='GET': return r.fulfill(json={'chiave':'BPk'})
                d=json.loads(r.request.post_data); telefono.append(d); return r.fulfill(json={'ok':True,'acceso':False,'casa':False})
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
    # 4b. LA MIA CASA — Laura al computer
    IDR=int(q("select id from imprese where nome='Termo Finta'"))
    def sc(p,n,v): p.click('[data-scelta=%s] [data-val="%s"]'%(n,v))
    def righe(p): return p.locator('.r').count()
    import datetime; oggi=datetime.date.today(); fra=lambda n:(oggi+datetime.timedelta(days=n)).isoformat()
    g.click('.m [data-v=casa]'); g.wait_for_selector('#c-f'); ok('casa: la prima volta apre la scheda','Dove vivi' in g.inner_text('#x') and 'qui' in g.get_attribute('.m [data-v=casa]','class'))
    g.click('#c-f [type=submit]'); ok('casa: dice cosa manca','dove vivi' in g.inner_text('#c-esito')); ok('casa: caldaia chiusa finche non serve',not g.is_visible('#c-cal'))
    sc(g,'tipo','indipendente'); sc(g,'possesso','mia'); sc(g,'caldaia','no'); g.wait_for_timeout(50); ok('casa: senza caldaia niente controllo',not g.is_visible('#c-cal')); sc(g,'caldaia','gas'); g.wait_for_timeout(50); ok('casa: con la caldaia chiede il controllo',g.is_visible('#c-cal'))
    sc(g,'tetto','io'); sc(g,'altro','condizionatori'); sc(g,'altro','solare'); sc(g,'altro','solare'); foto(g,'casa-scheda-pc')
    g.click('#c-f [type=submit]'); g.wait_for_selector('#c-avvisi b'); t0=g.inner_text('#x'); ok('casa: non sa ogni quanto, nessuna data inventata',righe(g)==3 and t0.count('Quando te lo ricordiamo')==3 and 'Chiedi al tecnico' in t0 and 'pannelli' not in t0)
    g.click('.f [data-v=casa-scheda]'); g.wait_for_selector('#c-ult'); g.fill('#c-ult',(oggi-datetime.timedelta(days=706)).isoformat()); sc(g,'ogni','24'); g.click('#c-f [type=submit]'); g.wait_for_selector('#c-avvisi b'); r0=g.locator('.r').first
    ok('casa: caldaia in cima con la data','caldaia' in r0.inner_text() and 'Entro' in r0.inner_text() and 'giorni' in r0.inner_text()); ok('casa: nessuno in rubrica, trova chi lo fa','caldaia' in g.get_attribute('.r .a [data-cerca]','data-cerca'))
    g.click('.r .a [data-cerca]'); g.wait_for_selector('#avvisami'); ok('casa: la ricerca parla di caldaie','aldai' in g.inner_text('#x h2')); g.go_back(); g.wait_for_selector('#c-avvisi b')
    come(L,"select cliente_salva(%d)"%IDR); g.reload(); g.wait_for_selector('#c-avvisi b'); r0=g.locator('.r').first; ok('casa: il nome dalla rubrica','Termo Finta' in r0.inner_text() and r0.locator('[data-chiama]').count()==0)
    q("update imprese set numero_in_rubrica=true where id=%d"%IDR); g.reload(); g.wait_for_selector('#c-avvisi b'); ok('casa: col si compare Chiama',g.locator('.r').first.locator('[data-chiama]').count()==1)
    g.locator('.r',has_text='tetto').locator('[data-v^=casa-scadenza]').click(); g.wait_for_selector('#c-data'); g.click('#c-f [type=submit]'); ok('casa: senza data non salva','Scegli la data' in g.inner_text('#c-esito')); g.fill('#c-data',fra(1)); g.click('#c-f [type=submit]'); g.wait_for_selector('#c-avvisi b'); ok('casa: domani in cima','domani' in g.locator('.r').first.inner_text())
    g.click('[data-v="casa-scadenza=nuova"]'); g.wait_for_selector('#c-tit'); g.fill('#c-tit','<b>Assicurazione</b>'); g.fill('#c-data',fra(300)); sc(g,'ogni','12'); g.click('#c-f [type=submit]'); g.wait_for_selector('#c-avvisi b'); ok('casa: scadenza sua, testo innocuo','<b>Assicurazione</b>' in g.inner_text('#x') and righe(g)==4); foto(g,'casa-scadenze-pc')
    # i documenti: solo la data, mai il numero
    g.click('[data-v="casa-documento=nuovo"]'); g.wait_for_selector('#c-di'); g.click('#c-f [type=submit]'); ok('documenti: chiede quale','quale documento' in g.inner_text('#c-esito')); sc(g,'documento','passaporto'); g.fill('#c-di','<i>Anna</i>'); g.click('#c-f [type=submit]'); ok('documenti: chiede la data','la data' in g.inner_text('#c-esito')); foto(g,'documento-pc')
    g.fill('#c-data',fra(80)); g.click('#c-f [type=submit]'); g.wait_for_selector('#c-avvisi b'); rd=g.locator('.r',has_text='Passaporto'); ok('documenti: in elenco, senza Fatto e senza chi chiamare','Scade' in rd.inner_text() and '<i>Anna</i>' in rd.inner_text() and rd.locator('[data-cerca],[data-v^="casa-lavoro"]').count()==0)
    g.click('[data-v="casa-documento=nuovo"]'); g.wait_for_selector('#c-di'); sc(g,'documento','altro'); g.wait_for_selector('#c-tit'); g.fill('#c-data',fra(200)); g.click('#c-f [type=submit]'); ok('documenti: altro vuole il nome','come si chiama' in g.inner_text('#c-esito')); g.fill('#c-tit','Porto CA12345AB'); g.click('#c-f [type=submit]'); g.wait_for_function("/numero/.test(document.getElementById('c-esito').textContent)"); ok('documenti: il numero non passa',q("select count(*) from cliente_scadenze where documento='altro'")=='0')
    g.fill('#c-tit','Patentino'); g.fill('#c-di','Luca'); g.click('#c-f [type=submit]'); g.wait_for_selector('#c-avvisi b'); ra=g.locator('.r',has_text='Patentino di Luca'); ra.locator('i button').click(); g.wait_for_selector('#c-tit'); ok('documenti: cambia ritrova tutto',g.input_value('#c-tit')=='Patentino' and g.input_value('#c-di')=='Luca' and g.input_value('#c-data')==fra(200)); g.click('#c-via'); g.wait_for_selector('#c-avvisi b'); ok('documenti: tolto',g.locator('.r',has_text='Patentino').count()==0)
    q("update cliente_scadenze set avvisato='{90}' where documento='passaporto'"); g.locator('.r',has_text='Passaporto').locator('.a button').click(); g.wait_for_selector('#c-data'); ok('documenti: rinnovato chiede solo la data',g.locator('#c-di').count()==0 and g.input_value('#c-data')==''); g.fill('#c-data',fra(3700)); g.click('#c-f [type=submit]'); g.wait_for_selector('#c-avvisi b'); ok('documenti: rinnovato, avvisi da capo',q("select titolo||(data=current_date+3700)||avvisato::text from cliente_scadenze where documento='passaporto'")=='Passaporto di <i>Anna</i>true{}'); foto(g,'documenti-elenco-pc')
    g.locator('.r',has_text='caldaia').locator('[data-v^="casa-lavoro=fatto"]').click(); g.wait_for_selector('.sel'); ok('casa: Fatto gia scritto','caldaia' in g.input_value('#c-tit') and g.input_value('#c-data')==oggi.isoformat() and 'Termo Finta' in g.inner_text('#c-chi')); g.fill('#c-euro','1.090,50'); g.click('#c-f [type=submit]'); g.wait_for_selector('#c-avvisi b')
    anni=q("select ultimo=current_date and data=(current_date+interval '24 months')::date from cliente_scadenze where chiave='caldaia' and user_id='%s'"%L); ok('casa: la prossima data avanza da sola',anni=='t'); ok('casa: soldi giusti',q("select spesa from cliente_lavori where user_id='%s'"%L)=='1090.50')
    g.click('.f [data-v=casa-lavori]'); g.wait_for_selector('.sopra'); ok('casa: il lavoro e segnato','Termo Finta' in g.inner_text('.r') and '1.090,50 €' in g.inner_text('.r'))
    g.click('[data-v="casa-lavoro=nuovo"]'); g.wait_for_selector('#c-cerca'); g.fill('#c-tit','Rifatto il bagno'); g.fill('#c-data','2020-03-08'); g.click('#c-f [type=submit]'); ok('casa: chiede il nome','elenco' in g.inner_text('#c-esito')); g.fill('#c-cerca','finta 2'); g.wait_for_selector('#c-lista [data-k]'); foto(g,'casa-scegli-pc'); g.click('#c-lista [data-k]'); g.click('#c-f [type=submit]'); g.wait_for_selector('.sopra'); ok('casa: ultimo salvato in cima anche se vecchio','bagno' in g.locator('.r').first.inner_text())
    g.click('[data-v="casa-lavoro=nuovo"]'); g.wait_for_selector('#c-cerca'); g.fill('#c-cerca','qwerty'); g.wait_for_selector('#c-lista p'); ok('casa: non trovato lo dice','Qualcun altro' in g.inner_text('#c-lista')); sc(g,'chi','io'); g.fill('#c-tit','Imbiancato'); g.fill('#c-data','2024-05-01'); g.fill('#c-euro','boh'); g.click('#c-f [type=submit]'); ok('casa: spesa a parole fermata','numeri' in g.inner_text('#c-esito')); g.fill('#c-euro',''); g.click('#c-f [type=submit]'); g.wait_for_selector('.sopra'); ok('casa: fatto da me','Fatto da me' in g.locator('.r').first.inner_text()); foto(g,'casa-lavori-pc')
    g.locator('.r .a button').first.click(); g.wait_for_selector('#c-via'); g.fill('#c-tit','Imbiancato tutto'); g.click('#c-f [type=submit]'); g.wait_for_selector('.sopra'); ok('casa: cambiato, non doppio',righe(g)==3 and 'tutto' in g.locator('.r').first.inner_text()); g.locator('.r .a button').first.click(); g.wait_for_selector('#c-via'); g.click('#c-via'); ok('casa: toglie solo al secondo tocco',q("select count(*) from cliente_lavori where user_id='%s'"%L)=='3'); g.click('#c-via'); g.wait_for_selector('.sopra'); ok('casa: tolto',righe(g)==2)
    g.click('.f [data-v=casa]'); g.wait_for_selector('#c-em'); g.click('#c-tel'); ok('casa: dal computer manda al telefono','dal telefono' in g.inner_text('#c-av-msg')); g.click('#c-em'); g.wait_for_timeout(400); ok('casa: email spenta',q("select avviso_email from cliente_casa where user_id='%s'"%L)=='f')
    ok('casa: niente errori js (computer)',not g.errori)
    # 4c. FOTO E PDF — Laura
    import io; from PIL import Image
    def jpg(w,h,c,gps=False):
        o=io.BytesIO(); im=Image.new('RGB',(w,h),c); x=Image.Exif()
        if gps: x[0x8825]={1:'N',2:(41.0,54.0,0.0),3:'E',4:(12.0,30.0,0.0)}; x[0x010F]='MarcaTelefono'
        im.save(o,'JPEG',quality=95,exif=x); return o.getvalue()
    PDF=b'%PDF-1.4 prova '+b'x'*3000
    F=lambda n,m,b: dict(name=n,mimeType=m,buffer=b)
    def tessere(p): return p.locator('.ft').count()
    g.click('.f [data-v=casa-file]'); g.wait_for_selector('#c-scegli'); ok('file: parte vuota',tessere(g)==0 and 'garanzie' in g.inner_text('.no'))
    g.set_input_files('#c-in',[F('prova.txt','text/plain',b'ciao')]); ok('file: solo foto e pdf','Solo foto e PDF' in g.inner_text('#c-esito'))
    g.set_input_files('#c-in',[F("Carta_d_identita.pdf",'application/pdf',PDF)]); ok('file: niente documenti (dal nome del file)','identit' in g.inner_text('#c-esito') and g.locator('#c-f').count()==0)
    g.set_input_files('#c-in',[F('grande.pdf','application/pdf',b'%PDF'+b'0'*(10*1048576))]); ok('file: pdf troppo grande','10 MB' in g.inner_text('#c-esito'))
    g.set_input_files('#c-in',[F('f%d.jpg'%i,'image/jpeg',b'x') for i in range(11)]); ok('file: dieci per volta','10 per volta' in g.inner_text('#c-esito'))
    g.set_input_files('#c-in',[F('IMG_1.jpg','image/jpeg',jpg(4000,3000,'#a33',True))]); g.wait_for_selector('#c-f'); g.click('#c-f [type=submit]'); ok('file: chiede dove','dove' in g.inner_text('#c-esito')); sc(g,'posto','caldaia'); g.fill('#c-nome','La mia patente'); g.click('#c-f [type=submit]'); ok('file: niente documenti (dal nome scritto)','patente' in g.inner_text('#c-esito') and not DEP)
    g.fill('#c-nome','<b>Targhetta</b>'); g.click('#c-f [type=submit]'); g.wait_for_selector('.ft img'); ok('file: foto salvata, testo innocuo',tessere(g)==1 and '<b>Targhetta</b>' in g.inner_text('.ft') and 'oggi' in g.inner_text('.ft'))
    gr=[v for k,v in DEP.items() if not k.endswith('-m.jpg')][0][0]; pi=[v for k,v in DEP.items() if k.endswith('-m.jpg')][0][0]
    ok('file: foto rimpicciolita',Image.open(io.BytesIO(gr)).size==(1600,1200) and Image.open(io.BytesIO(pi)).size==(480,360)); ok('file: via il punto GPS',b'MarcaTelefono' not in gr and not Image.open(io.BytesIO(gr)).getexif())
    ok('file: sta nella sua cartella',all(k.startswith(L+'/') for k in DEP)); ok('file: peso vero',q("select peso from cliente_file where user_id='%s'"%L)==str(len(gr)+len(pi)))
    g.set_input_files('#c-in',[F('Fattura_bagno.pdf','application/pdf',PDF)]); g.wait_for_selector('#c-f'); ok('file: nome dal pdf',g.input_value('#c-nome')=='Fattura bagno'); sc(g,'posto','fatture'); g.click('#c-f [type=submit]'); g.wait_for_selector('.posti'); ok('file: ultimo in cima','Fattura bagno' in g.locator('.ft').first.inner_text() and tessere(g)==2)
    g.set_input_files('#c-in',[F('a.jpg','image/jpeg',jpg(300,200,'#3a3')),F('b.jpg','image/jpeg',jpg(200,300,'#33a')),F('Garanzia.pdf','application/pdf',PDF)]); g.wait_for_selector('#c-f'); sc(g,'posto','garanzie'); g.click('#c-f [type=submit]'); g.wait_for_selector('.posti'); ok('file: tre insieme',tessere(g)==5)
    g.set_input_files('#c-in',[F('rotta.jpg','image/jpeg',b'non sono una foto')]); g.wait_for_selector('#c-f'); sc(g,'posto','altro'); g.click('#c-f [type=submit]'); g.wait_for_timeout(500); ok('file: foto che non si apre lo dice','non si apre' in g.inner_text('#c-esito')); g.click('#c-no'); g.wait_for_selector('.posti')
    n0=len(DEP); rotto.append(1); g.set_input_files('#c-in',[F('c.jpg','image/jpeg',jpg(300,200,'#777'))]); g.wait_for_selector('#c-f'); sc(g,'posto','stanze'); g.click('#c-f [type=submit]'); g.wait_for_timeout(900); ok('file: rete caduta, Riprova','Riprova' in g.inner_text('#c-f [type=submit]') and len(DEP)==n0 and q("select count(*) from cliente_file where user_id='%s' and not pronto"%L)=='0'); g.click('#c-f [type=submit]'); g.wait_for_selector('.posti'); ok('file: al secondo colpo va',tessere(g)==6)
    foto(g,'file-pc'); g.click('[data-posto=fatture]'); g.wait_for_timeout(200); ok('file: filtro',tessere(g)==1); g.click('.ft'); g.wait_for_selector('#c-apri[href]'); ok('file: il pdf si apre','Apri il PDF' in g.inner_text('#c-apri') and g.get_attribute('#c-apri','target')=='_blank')
    sc(g,'posto','garanzie'); g.fill('#c-nome','Fattura del bagno'); g.click('#c-f [type=submit]'); g.wait_for_selector('.gr .ft'); ok('file: spostato',q("select posto||nome from cliente_file where user_id='%s' and tipo='pdf' order by id limit 1"%L)=='garanzieFattura del bagno')
    n0=len(DEP); g.locator('.ft',has_text='Targhetta').click(); g.wait_for_selector('.gra img'); foto(g,'file-apri-pc'); g.click('#c-via'); ok('file: elimina solo al secondo tocco',len(DEP)==n0); g.click('#c-via'); g.wait_for_selector('.gr .ft'); ok('file: eliminato anche dal deposito',tessere(g)==5 and len(DEP)==n0-2 and q("select count(*) from storage.objects")==str(len(DEP)))
    fL=q("select min(id) from cliente_file where user_id='%s'"%L); vL=q("select via from cliente_file where id=%s"%fL); ok('file: niente errori js (computer)',not g.errori)
    # MARCO dal telefono: niente di Laura
    t.evaluate("localStorage.setItem('ti_volto_no',String(Date.now()))")
    t.goto(SITO+'/pannello-cliente.html#casa'); t.reload(); t.wait_for_selector('#c-f'); ok('casa: Marco non vede la casa di Laura',t.locator('.casa .on').count()==1 and 'Termo' not in t.inner_text('#x')); ok('casa: scheda nello schermo',larga(t))
    sc(t,'tipo','appartamento'); sc(t,'possesso','affitto'); sc(t,'caldaia','gas'); t.fill('#c-ult',(oggi-datetime.timedelta(days=400)).isoformat()); sc(t,'ogni','12'); sc(t,'tetto','condominio'); foto(t,'casa-scheda-tel'); t.click('#c-f [type=submit]'); t.wait_for_selector('#c-avvisi b'); ok('casa: scaduta lo dice',righe(t)==1 and 'Scaduto' in t.inner_text('.r')); ok('casa: scadenze nello schermo',larga(t)); foto(t,'casa-scadenze-tel')
    sL=q("select min(id) from cliente_scadenze where user_id='%s'"%L); t.goto(SITO+'/pannello-cliente.html#casa-scadenza='+sL); t.reload(); t.wait_for_selector('#c-avvisi b'); ok('casa: Marco non apre una scadenza di Laura',righe(t)==1)
    t.click('[data-v="casa-documento=nuovo"]'); t.wait_for_selector('#c-di'); sc(t,'documento','identita'); ok('documenti: nello schermo',larga(t)); foto(t,'documento-tel'); t.fill('#c-data',fra(25)); t.click('#c-f [type=submit]'); t.wait_for_selector('#c-avvisi b'); ok('documenti: elenco nello schermo',larga(t) and righe(t)==2); foto(t,'documenti-elenco-tel')
    dL=q("select id from cliente_scadenze where documento='passaporto' and user_id='%s'"%L); t.goto(SITO+'/pannello-cliente.html#casa-documento='+dL); t.reload(); t.wait_for_selector('#c-avvisi b'); ok('documenti: Marco non apre quello di Laura',righe(t)==2)
    t.click('.f [data-v=casa-lavori]'); t.wait_for_selector('.sopra'); ok('casa: Marco senza lavori',righe(t)==0); t.click('[data-v="casa-lavoro=nuovo"]'); t.wait_for_selector('#c-cerca'); t.fill('#c-cerca','finta'); t.wait_for_selector('#c-lista [data-k]'); ok('casa: lavoro nello schermo',larga(t)); foto(t,'casa-lavoro-tel')
    t.goto(SITO+'/pannello-cliente.html#casa-file='+fL); t.reload(); t.wait_for_selector('#c-scegli'); ok('file: Marco non apre il file di Laura',tessere(t)==0 and larga(t)); foto(t,'file-vuota-tel')
    for nome,cosa in (('legge',"const r=await s.createSignedUrls([V],60);return !r.data[0].signedUrl"),('toglie',"const r=await s.remove([V]);return !r.data.length"),('mette in casa di Laura',"const r=await s.upload(V.replace(/.{4}$/,'x.jpg'),new Blob(['x'],{type:'image/jpeg'}));return !!r.error"),('mette un nome inventato',"const r=await s.upload(M+'/mio.jpg',new Blob(['x'],{type:'image/jpeg'}));return !!r.error")):
        ok('file: Marco '+nome+' — fermato dal deposito',t.evaluate("async([V,M])=>{const c=supabase.createClient('https://nacvrsgkyfavykxjxszu.supabase.co','k',{auth:{storageKey:'sb-nacvrsgkyfavykxjxszu-auth-token'}});await c.auth.getSession();const s=c.storage.from('casa-cliente');"+cosa+"}",[vL,M]))
    ok('file: quelli di Laura ci sono ancora',vL in DEP)
    t.set_input_files('#c-in',[F('x.jpg','image/jpeg',jpg(900,1200,'#c84')),F('y.pdf','application/pdf',PDF)]); t.wait_for_selector('#c-f'); ok('file: aggiungi nello schermo',larga(t)); sc(t,'posto','elettrodomestici'); t.click('#c-f [type=submit]'); t.wait_for_selector('.ft img'); ok('file: Marco ha i suoi',tessere(t)==2 and larga(t)); foto(t,'file-tel'); t.locator('.ft').last.click(); t.wait_for_selector('#c-via'); ok('file: apri nello schermo',larga(t))
    t.goto(SITO+'/pannello-cliente.html#rubrica'); t.reload(); t.wait_for_selector('.cx'); ok('casa: la rubrica resta com era',larga(t) and t.locator('.casa').count()==0)
    # 4d. EMILIA GUARDA LA FOTO (il server finto risponde come emilia-consiglia.mjs: quello vero lo prova tools/banco-emilia-foto.mjs)
    g.goto(SITO+'/pannello-cliente.html'); g.wait_for_selector('.em-via'); C0=json.loads(q("select json_build_object('c',citta,'r',regione) from clienti where user_id='%s'"%L)); q("update clienti set citta='Rieti',regione='Lazio' where user_id='%s'"%L)
    q("""insert into imprese(tipo,nome,citta,provincia,mestiere,mestieri,lat,lng,sa_fare) values('artigiano','Lontano Vaillant','Perugia','Perugia','Idraulica',array['Idraulica'],43.1,12.39,'{"marche":{"caldaie":["Vaillant"]},"lavori":["Ricerca perdite"]}'),('artigiano','Elettro Uno','Rieti','Rieti','Impianti elettrici',null,42.4,12.86,null)""")
    RISP=dict(ok=True,capito=True,sembra='Dalla foto sembra una caldaia <b>Vaillant</b> che perde acqua.',pericolo='acqua',mestiere='caldaista',cosa='caldaie',marca='Vaillant',lavoro='',prezzo=dict(cifra='70 – 95 €',per='per un intervento programmato',titolo='x',url='/quanto-costa-un-idraulico'),richiesta=dict(titolo='Caldaia che perde',descrizione='Ho una caldaia Vaillant che perde acqua da sotto.'))
    nomi=lambda p:[x.strip() for x in p.locator('#e-lista .r .d b').all_inner_texts()]
    g.reload(); g.wait_for_selector('.r, .cx'); ok('emilia: la striscia si vede',g.is_visible('.em-via') and 'Metti una foto' in g.inner_text('.em-via')); g.click('.em-via'); g.wait_for_selector('#e-f'); ok('emilia: parte dalla sua citta','Rieti' in g.inner_text('#e-dove'))
    g.click('#e-via'); ok('emilia: senza foto non parte','prima la foto' in g.inner_text('#e-esito') and not chieste)
    g.set_input_files('#e-file',[F('x.jpg','image/jpeg',b'rotta')]); g.wait_for_timeout(400); ok('emilia: foto rotta lo dice','non si apre' in g.inner_text('#e-esito'))
    g.set_input_files('#e-file',[F('c.jpg','image/jpeg',jpg(3000,2000,'#a96',True))]); g.wait_for_selector('#e-metti img'); foto(g,'emilia-foto-pc')
    EM[:]=[429,dict(error='Per oggi Emilia ha guardato tante foto.')]; g.click('#e-via'); g.wait_for_timeout(400); ok('emilia: tetto pieno lo dice','tante foto' in g.inner_text('#e-esito') and g.is_enabled('#e-via'))
    EM[:]=[200,dict(ok=True,capito=False)]; g.click('#e-via'); g.wait_for_timeout(400); ok('emilia: non capisce, chiede meglio','più luce' in g.inner_text('#e-esito'))
    EM[:]=[200,RISP]; g.fill('#e-testo','perde da ieri'); g.click('#e-via'); g.wait_for_selector('#e-lista .r'); a,c=chieste[-1]; im=Image.open(io.BytesIO(base64.b64decode(c['foto'].split(',')[1])))
    ok('emilia: manda chi e, foto piccola senza GPS',a.startswith('Bearer ey') and c['posto']=='pannello' and c['testo']=='perde da ieri' and im.size==(1024,683) and not im.getexif())
    ok('emilia: chi serve e testo innocuo','Ti serve un caldaista' in g.inner_text('#e-serve') and '<b>Vaillant</b>' in g.inner_text('.vis')); ok('emilia: il pericolo lo diciamo noi','Chiudi il rubinetto' in g.inner_text('.fai'))
    ok('emilia: la marca sta in cima anche se piu lontana',nomi(g)==['Lontano Vaillant','Termo Finta'] and 'Lavora su Vaillant' in g.locator('#e-lista .r').first.inner_text() and g.locator('.mar').count()==1); ok('emilia: vicini e km','vicino a Rieti' in g.inner_text('#e-lista h2') and 'km' in g.inner_text('#e-lista')); foto(g,'emilia-risposta-pc')
    g.locator('[data-salva]').first.click(); g.wait_for_timeout(400); ok('emilia: salva in rubrica','Salvato' in g.locator('#e-lista .r').first.inner_text())
    g.evaluate("document.addEventListener('click',e=>{if(e.target.closest('a[href*=richiesta]'))e.preventDefault()})"); g.locator('#e-lista .r a.b').first.click(); z=json.loads(g.evaluate("sessionStorage.getItem('emiliaRichiesta')")); ok('emilia: Scrivi porta la richiesta e la foto',z['lavoro']=='Climatizzazione / Caldaie' and z['citta']=='Rieti' and 'Vaillant' in z['descrizione'] and z['foto'].startswith('data:image/jpeg'))
    g.click('[data-m=elettricista]'); g.wait_for_function("document.querySelector('#e-lista h2')&&/Elettricisti/.test(document.querySelector('#e-lista h2').textContent)"); ok('emilia: cambia mestiere',nomi(g)==['Elettro Uno'] and g.locator('.mar').count()==0 and not g.is_visible('#e-pz') and g.locator('[data-m=caldaista]').count()==1)
    g.locator('#e-lista .r a.b').first.click(); ok('emilia: il lavoro segue il mestiere',json.loads(g.evaluate("sessionStorage.getItem('emiliaRichiesta')"))['lavoro']=='Impianti elettrici')
    g.reload(); g.wait_for_selector('#e-lista .r'); ok('emilia: tornando la risposta c e ancora',nomi(g)==['Elettro Uno'])
    g.evaluate("document.addEventListener('click',e=>{if(e.target.closest('a[href*=richiesta]'))e.preventDefault()})"); g.click('.m [data-v=rubrica]'); g.wait_for_selector('[data-f]'); g.locator('.r a[href*=richiesta]').first.click(); ok('emilia: Scrivi dalla rubrica non porta la caldaia',g.evaluate("sessionStorage.getItem('emiliaRichiesta')") is None)
    EM[:]=[200,dict(RISP,mestiere='vetraio',cosa='',marca='',pericolo='',prezzo=None)]; g.click('.em-via'); g.wait_for_selector('#e-f'); g.click('#e-cambia'); g.fill('#e-citta','Paperopoli'); g.set_input_files('#e-file',[F('c.jpg','image/jpeg',jpg(300,200,'#a96'))]); g.wait_for_selector('#e-metti img'); g.click('#e-via'); ok('emilia: citta finta fermata','elenco' in g.inner_text('#e-esito')); g.fill('#e-citta','milano'); g.click('#e-via'); g.wait_for_selector('#e-lista #avvisami'); ok('emilia: nessuno a Milano, propone l avviso',nomi(g)==[] and 'Milano' in g.inner_text('.av') and g.locator('.fai').count()==0); g.click('#avvisami'); g.wait_for_timeout(400); ok('emilia: avviso messo',q("select count(*) from avvisi_clienti where email='laura.prova@example.com' and mestiere='Vetraio' and citta='Milano'")!='0')
    # il modulo dell'impresa: arriva riempito, con la foto fra gli allegati
    g.goto(SITO+'/profilo-impresa.html?id=1'); g.wait_for_timeout(900); g.evaluate("z=>{sessionStorage.setItem('emiliaRichiesta',z);window._incaricoProf=false;showPreventivo();emiliaRichiesta.nellaScheda()}",json.dumps(z)); g.wait_for_timeout(400)
    ok('emilia: modulo riempito',g.input_value('#prev-categoria')=='Climatizzazione / Caldaie' and 'Vaillant' in g.input_value('#prev-descrizione') and g.input_value('#prev-citta')=='Rieti'); ok('emilia: foto allegata',g.evaluate("[...document.getElementById('prev-allegati-file').files].map(f=>f.name+(f.size>500))")==['foto-emilia.jpgtrue'] and 'foto-emilia' in g.inner_text('#prev-allegati-lista'))
    g.evaluate("hidePreventivo();showIncarico();emiliaRichiesta.nellaScheda()"); g.wait_for_timeout(300); ok('emilia: anche dal professionista',g.evaluate("[document.getElementById('inc-note').value,document.getElementById('inc-comune').value,document.getElementById('inc-file').files.length]")==['Ho una caldaia Vaillant che perde acqua da sotto.','Rieti',1])
    # Marco dal telefono, tanti risultati
    q("insert into imprese(tipo,nome,citta,provincia,mestiere,lat,lng) select 'artigiano','Idro '||n,'Milano','Milano','Idraulica',45.46,9.19 from generate_series(1,9) n")
    EM[:]=[200,dict(RISP,mestiere='idraulico',marca='Beretta')]; t.goto(SITO+'/pannello-cliente.html#emilia=risposta'); t.reload(); t.wait_for_selector('#e-f'); ok('emilia: Marco non vede la foto di Laura','Vaillant' not in t.inner_text('#x')); ok('emilia: sul telefono Fai una foto','Fai una foto' in t.inner_text('.em-via') and larga(t))
    t.set_input_files('#e-file',[F('c.jpg','image/jpeg',jpg(900,1200,'#69a'))]); t.wait_for_selector('#e-metti img'); foto(t,'emilia-foto-tel'); t.click('#e-via'); t.wait_for_selector('#e-tutti'); ok('emilia: prima 6 poi tutti',len(nomi(t))==6 and '(9)' in t.inner_text('#e-tutti') and larga(t)); foto(t,'emilia-risposta-tel'); t.click('#e-tutti'); t.wait_for_timeout(500); ok('emilia: vedi tutti',len(nomi(t))==9)
    ok('emilia: niente errori js',not g.errori and not t.errori)
    q("delete from imprese where nome like 'Idro %%' or nome in('Lontano Vaillant','Elettro Uno'); update clienti set citta='%s',regione='%s' where user_id='%s'"%(C0['c'],C0['r'],L)); g.goto(SITO+'/pannello-cliente.html'); g.wait_for_selector('.r, .cx')
    for w in (320,344,360,374,375,390):
        t.set_viewport_size({'width':w,'height':760}); t.wait_for_timeout(80); ok('emilia: striscia intera a %d'%w,t.evaluate("(()=>{const s=document.querySelector('.em-via').getBoundingClientRect(),b=document.querySelector('.em-via .fr').getBoundingClientRect();return b.right<=s.right-8&&document.documentElement.scrollWidth<=innerWidth})()"))
    t.set_viewport_size({'width':375,'height':812})
    # 5. ELIMINA
    g.click('[data-v=account]'); g.wait_for_selector('#via-1'); g.click('#via-1'); g.click('#via-no'); g.wait_for_timeout(200); ok('ci ripensa',not eliminati); g.click('#via-1'); g.click('#via-2'); g.wait_for_timeout(600); ok('eliminato',eliminati==[L] and 'Abbiamo cancellato' in g.inner_text('#x')); ok('casa sparita con l account',q("select (select count(*) from cliente_casa where user_id='%s')+(select count(*) from cliente_scadenze where user_id='%s')+(select count(*) from cliente_lavori where user_id='%s')"%(L,L,L))=='0'); ok('file: spariti con l account, quelli di Marco no',q("select count(*) from cliente_file where user_id='%s'"%L)=='0' and not [k for k in DEP if k.startswith(L)] and len([k for k in DEP if k.startswith(M)])==3); ok('rubrica sparita',q("select count(*) from cliente_rubrica where user_id='%s'"%L)=='0')
    # 6. CHI NON E' ENTRATO, E UN'IMPRESA
    s=pagina(375,812); s.goto(SITO+'/pannello-cliente.html'); s.wait_for_url('**/login-impresa.html?cliente=1'); ok('senza accesso va all ingresso',True)
    s.goto(SITO+'/pannello-cliente.html#casa'); s.wait_for_url('**/login-impresa.html?cliente=1'); s.fill('#email','marco.prova@example.com'); s.fill('#password','ProvaBuona2'); s.click('#btn-login'); s.wait_for_url('**/pannello-cliente.html*'); s.wait_for_selector('.casa'); ok('dalla mail: entra e arriva a La mia casa','La mia casa' in s.inner_text('#x h2'))
    ok('niente errori js (telefono)',not t.errori)
    b.close()
print(('BANCO OK: ' if not rosse else 'BANCO ROSSO: ')+f'{n-len(rosse)} su {n}', rosse or '')
sys.exit(1 if rosse else 0)
