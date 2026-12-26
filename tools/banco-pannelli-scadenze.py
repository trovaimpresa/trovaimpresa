#!/usr/bin/env python3
# Banco «Le tue scadenze» nei 3 pannelli (js/pannelli-scadenze.js) — 26 dic 2026
#   python3 tools/banco-pannelli-scadenze.py              → deve dire 0 rossi
#   python3 tools/banco-pannelli-scadenze.py --sabotaggi  → ogni sabotaggio deve essere ACCUSATO
# Apre le pagine vere (finto Supabase che applica i filtri) a 1440 e 375 px.
import sys, os, json, threading, http.server, functools, datetime
from playwright.sync_api import sync_playwright
SITO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=SITO)); threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = 'http://127.0.0.1:%d' % srv.server_port
g = lambda n: (datetime.date.today() + datetime.timedelta(n)).isoformat()
def r(id, t, n, **k): return dict(dict(id=id, user_id='u1', titolo=t, tipo_pratica='', stato='aperta', eliminato_il=None, data_scadenza=g(n)), **k)
PIENO = [r('d', 'Quarta lontana', 300), r('c', 'Taratura', 120), r('a', '<img src=x onerror=window.__buco=1>CILA', -2), r('b', 'Polizza', 24),
         r('e', 'GIA FATTA', 1, stato='fatta'), r('f', 'NEL CESTINO', 1, eliminato_il='2026-12-01'), r('g', 'DI UN ALTRO', 1, user_id='u2')]
SQUADRA = [dict(id='o', user_id='u1', nome='Mario', visita_medica_scadenza=g(5))]
FINTO = '''(function(){var DB=%s,U={id:'u1',email:'p@p.it',user_metadata:{}},S={access_token:'t',user:U};
function q(t){var L=(DB[t]||[]).slice(),uno=false,b={};['select','or','in','gte','lte','gt','lt','like','ilike','contains','insert','update','upsert','delete','range','not'].forEach(function(m){b[m]=function(){return b}});
b.eq=function(k,v){L=L.filter(function(r){return !(k in r)||String(r[k])===String(v)});return b};b.neq=function(k,v){L=L.filter(function(r){return r[k]!==v});return b};b.is=function(k,v){L=L.filter(function(r){return !(k in r)||r[k]===v});return b};
b.order=function(k,o){L.sort(function(x,y){return String(x[k]).localeCompare(String(y[k]))*(o&&o.ascending===false?-1:1)});return b};b.limit=function(n){L=L.slice(0,n);return b};b.single=b.maybeSingle=function(){uno=true;return b};
b.then=function(a,c){return Promise.resolve({data:uno?(L[0]||null):L,error:null,count:L.length}).then(a,c)};return b}
var P={piva:true,foto:true,foto_n:3,logo:true,descrizione:true,telefono:true,citta:true,mestiere:true,fatte:7,totale:7,completo:true,soglia:6,sbloccato:true};
window.supabase={createClient:function(){return{from:q,rpc:function(n){return Promise.resolve({data:n==='profilo_mio'?P:null,error:null})},channel:function(){var c={on:function(){return c},subscribe:function(){return c}};return c},removeChannel:function(){},
auth:{getUser:function(){return Promise.resolve({data:{user:U},error:null})},getSession:function(){return Promise.resolve({data:{session:S}})},onAuthStateChange:function(f){setTimeout(function(){f('INITIAL_SESSION',S)},0);return{data:{subscription:{unsubscribe:function(){}}}}},signOut:function(){return Promise.resolve({})}},
storage:{from:function(){return{getPublicUrl:function(){return{data:{publicUrl:''}}},list:function(){return Promise.resolve({data:[]})}}}},functions:{invoke:function(){return Promise.resolve({data:null})}}}}}})();'''
TIPI = {'impresa': 'impresa', 'artigiano': 'artigiano', 'professionisti': 'professionista'}
def gira(js, mostra=True, pannelli=TIPI):
    rossi = []
    def ok(c, n):
        if not c: rossi.append(n)
        if mostra: print(('  ✓ ' if c else '  ✗ ROSSO ') + n)
    with sync_playwright() as pw:
        br = pw.chromium.launch()
        for pan in pannelli:
            for caso, sc, sq in (('pieno', PIENO, []), ('squadra', PIENO, SQUADRA), ('vuoto', [], [])):
                for w in (1440, 375):
                    I = dict(id=7, user_id='u1', tipo=TIPI[pan], nome='Prova', nome_attivita='Prova', email='p@p.it', telefono='3331234567', citta='Rieti', mestiere='geometra', descrizione='x' * 160, piano='free', gestionale_attivo=True, personalizzazione={}, created_at='2026-10-01T10:00:00Z', partita_iva='01234567890', email_confermata=True)
                    finto = FINTO % json.dumps(dict(imprese=[I], imprese_pubbliche=[I], gest_scadenze=sc, gest_operatori=sq))
                    c = br.new_context(viewport=dict(width=w, height=900), is_mobile=w < 500, has_touch=w < 500); pg = c.new_page(); er = []
                    pg.on('pageerror', lambda e: er.append(str(e)[:120]))
                    def via(x, _q, finto=finto):
                        u = x.request.url
                        if 'supabase-js' in u: return x.fulfill(content_type='text/javascript', body=finto)
                        if '/js/pannelli-scadenze.js' in u: return x.fulfill(content_type='text/javascript; charset=utf-8', body=js)
                        if '/.netlify/' in u: return x.fulfill(content_type='application/json', body='{}')
                        if 'gestionale-app.html' in u: return x.fulfill(content_type='text/html', body='gestionale')
                        return x.continue_() if u.startswith(BASE) else x.abort()
                    pg.route('**/*', via); pg.goto(BASE + '/pannello-%s.html' % pan, wait_until='domcontentloaded')
                    try: pg.wait_for_function("getComputedStyle(document.getElementById('pan-scad')).display==='block'", timeout=9000)
                    except Exception: pass
                    pg.wait_for_timeout(1200); N = '%s %s %d: ' % (pan, caso, w)
                    d = pg.evaluate('''()=>{var b=document.getElementById('pan-scad'),q=function(e){return e.getBoundingClientRect()};if(!b)return null;var R=[].slice.call(b.querySelectorAll('.pan-scad-riga'));
                      return{n:document.querySelectorAll('#pan-scad').length,v:q(b).height>50,padre:b.parentNode.id,righe:R.map(function(r){return r.innerText.replace(/\\s+/g,' ').trim()}),accanto:R.every(function(r){return q(r.children[0]).top>q(r.children[1]).top-6&&q(r.children[0]).bottom<q(r.children[1]).bottom+6}),
                      t:b.innerText,btn:document.getElementById('pan-scad-btn').innerText.trim(),btnH:q(document.getElementById('pan-scad-btn')).height,titH:q(b.querySelector('div>div')).height,lato:document.documentElement.scrollWidth-document.documentElement.clientWidth,buco:window.__buco||0,
                      piccoli:[].slice.call(b.querySelectorAll('*')).filter(function(e){return e.innerText&&parseFloat(getComputedStyle(e).fontSize)<14}).length}}''')
                    ok(d and d['v'] and d['n'] == 1 and d['padre'] == 'ho-z1', N + 'il riquadro si vede, una volta, sotto il gestionale')
                    if not d: c.close(); continue
                    ok(not er and not d['buco'], N + 'nessun errore, il testo non diventa codice ' + str(er))
                    ok(d['lato'] <= 0 and not d['piccoli'] and d['btnH'] < 60 and d['titH'] < 125, N + 'niente esce di lato, niente testo piccolo, titolo e pulsante su una riga')
                    if caso == 'vuoto':
                        pro = pan == 'professionisti'
                        ok(('Polizza professionale' in d['t']) == pro and ('DURC' in d['t']) != pro, N + 'parole giuste per chi guarda')
                        ok(d['btn'].replace('\u00a0', ' ') == ('Aggiungi una data →' if pro else 'Aggiungi le 5 scadenze →'), N + 'pulsante giusto')
                    else:
                        att = ['CILA', 'Mario', 'Polizza'] if caso == 'squadra' else ['CILA', 'Polizza', 'Taratura']
                        ok(len(d['righe']) == 3 and all(a in x for a, x in zip(att, d['righe'])), N + 'le 3 più vicine, in ordine, solo le sue')
                        ok('scaduta da 2 giorni' in d['righe'][0] and d['accanto'], N + 'quanto manca, e il pallino accanto al nome')
                    pg.click('#pan-scad-btn'); pg.wait_for_url('**/gestionale-app.html*')
                    ok(pg.url.endswith('#scadenzario') and pg.evaluate("sessionStorage.getItem('ti_scad_pacchetto')") == ('1' if caso == 'vuoto' and pan != 'professionisti' else None), N + 'il pulsante apre le scadenze')
                    c.close()
        br.close()
    return rossi
JS = open(os.path.join(SITO, 'js/pannelli-scadenze.js'), encoding='utf-8').read()
if '--sabotaggi' in sys.argv:
    S = [('mostra anche le fatte', ".neq('stato','fatta')", ''), ('mostra il Cestino', ".is('eliminato_il',null)", ''), ('mostra quelle di un altro', "from('gest_scadenze').select('id,titolo,tipo_pratica,data_scadenza,stato')\n      .eq('user_id',u.id)", "from('gest_scadenze').select('id')"),
         ('senza escape', "esc(s.titolo||", "(s.titolo||"), ('il pacchetto allo studio', 'if(!studio)btn.onclick', 'btn.onclick'), ('parole sbagliate', "==='studio'", "==='x'"), ('pallino solo', '1 1 140px', '1 1 200px'), ('Squadra dimenticata', '.concat(P)', '')]
    male = 0
    for n, a, b in S:
        assert JS.count(a) == 1, n
        k = gira(JS.replace(a, b), False, ['professionisti']); male += not k; print(('ACCUSATO ' if k else '✗ NON ACCUSATO ') + n, len(k))
    sys.exit(1 if male else 0)
R = gira(JS); print('\n%d rossi' % len(R)); sys.exit(1 if R else 0)
