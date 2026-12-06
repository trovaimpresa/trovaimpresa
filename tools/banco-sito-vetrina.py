# tools/banco-sito-vetrina.py — 6 dic 2026
# Prova la vetrina «Il tuo sito web» dei pannelli (js/sito-web-pannello.js) col CODICE VERO e un Supabase finto.
# Uso: python3 tools/banco-sito-vetrina.py [cartella-per-le-foto]   (serve playwright)
import os, sys, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=R)); porta = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
FOTO = sys.argv[1] if len(sys.argv) > 1 else None
PAGINA = """<!doctype html><meta charset=utf-8><body style="margin:0;padding:24px;background:#eef2f8">
<div id="pannello"><div class="main"><div id="sec-dashboard"><div class="dash-quick-grid"></div></div></div></div>
<script>
var impresaCorrente={id:36,nome:'Admin',nome_attivita:'Admin TrovaImpresa'};
var RIGA=%s;
function chain(f){var o={};['select','eq','order','limit','in','neq','is'].forEach(function(k){o[k]=function(){return o}});
  o.maybeSingle=function(){return Promise.resolve({data:f})};o.then=function(r){return r({data:[]})};return o}
var sb={rpc:async function(){return{data:null}},auth:{getSession:async function(){return{data:{session:{user:{id:'u1'}}}}}},from:function(t){return chain(t==='siti_imprese'?RIGA:null)}};
function showSection(){}
</script>
<script src="/js/sito-web-comune.js"></script><script src="/js/sito-logo.js"></script><script src="/js/sito-web-pannello.js"></script>"""
ok = ko = 0
def prova(n, c):
    global ok, ko
    if c: ok += 1; print('  ✓ ' + n)
    else: ko += 1; print('  ✗ ' + n)
def apri(riga, w, nomefoto=None):
    errori = []
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': w, 'height': 900})
        pg.on('pageerror', lambda e: errori.append(str(e)))
        if os.environ.get('DEBUG'): pg.on('console', lambda m: print('   console:', m.text[:160]))
        pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith('http://127.0.0.1') else r.abort())
        pg.route('**/vetrina-prova.html', lambda r: r.fulfill(body=PAGINA % riga, content_type='text/html'))
        pg.goto(f'http://127.0.0.1:{porta}/vetrina-prova.html'); pg.wait_for_timeout(2500)
        r = pg.evaluate("""(()=>{const v=document.getElementById('sw-vt');if(!v)return null;
          const q=s=>v.querySelector(s),box=e=>e.getBoundingClientRect(),vis=e=>getComputedStyle(e).display!=='none';
          const t=q('.sw-vt-on-top'),lg=q('.sw-vt-logo'),bt=q('#sw-vt-modifica'),a=q('#sw-vt-link');
          return {attivo:v.classList.contains('attivo'),topVis:vis(t),testo:q('.sw-vt-on-s').textContent,href:a.href,link:a.textContent,
                  bottone:bt.textContent,btnVis:vis(bt.parentElement),pianiVis:vis(q('.sw-vt-piani')),
                  vb:box(v).toJSON(),tb:box(t).toJSON(),lb:box(lg).toJSON(),larg:document.documentElement.scrollWidth}})()""")
        if FOTO and nomefoto and r and r['attivo']:
            pg.locator('#sw-vt').screenshot(path=os.path.join(FOTO, nomefoto))
        b.close()
    return r, errori
STAR = '{"impresa_id":36,"stato":"attivo","piano":"star","dominio":"admintrovaimpresa.it","indirizzo":"admintrovaimpresa","prova_fino":null}'
r, e = apri(STAR, 1700, 'vetrina-pc.png')
print('   errori:', e, '| r:', None if r is None else {k: r[k] for k in ('attivo','topVis','testo','href','bottone','pianiVis','btnVis')})
prova('pagina senza errori JavaScript', not e)
prova('sito acceso: scritta grossa «Il tuo sito è online»', r and r['attivo'] and r['topVis'] and r['testo'] == 'Il tuo sito è online')
prova('indirizzo nel riquadro, sul .it con www', r['href'].startswith('https://www.admintrovaimpresa.it') and r['link'] == 'www.admintrovaimpresa.it')
prova('pulsante con la scritta voluta', r['bottone'] == 'Se vuoi fare delle modifiche entra')
prova('in alto a destra (bordo destro vicino al bordo della carta)', abs(r['vb']['right'] - r['tb']['right']) < 60 and r['tb']['top'] - r['vb']['top'] < 60)
prova('non copre il logo', r['tb']['left'] > r['lb']['right'])
prova('i piani sono nascosti, il pulsante resta', not r['pianiVis'] and r['btnVis'])
r, e = apri(STAR, 375, 'vetrina-tel.png')
prova('telefono: niente barra di scorrimento laterale', r['larg'] <= 375)
prova('telefono: la scritta sta sopra il logo', r['tb']['bottom'] <= r['lb']['top'] + 2)
r, e = apri('null', 1700)
prova('sito non acceso: scritta nascosta e piani visibili', r and not r['attivo'] and not r['topVis'] and r['pianiVis'])
print(f'\n{ok} ok, {ko} rotti'); raise SystemExit(1 if ko else 0)
