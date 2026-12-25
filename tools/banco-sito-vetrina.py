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
PAGINA = """<!doctype html><meta charset=utf-8><body style="margin:0;padding:16px;font-family:'IBM Plex Sans',Inter,Arial,sans-serif;background:#eef2f8">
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
def apri(riga, w, nomefoto=None, it='vivo'):
    # it: il dominio .it risponde con la nostra immagine ('vivo'), non esiste ('no'), o e' la pagina di Aruba ('aruba')
    errori = []
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': w, 'height': 900})
        pg.on('pageerror', lambda e: errori.append(str(e)))
        if os.environ.get('DEBUG'): pg.on('console', lambda m: print('   console:', m.text[:160]))
        pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith('http://127.0.0.1') else r.abort())
        def dominio(r, _q):
            if it == 'vivo': r.fulfill(body='<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>', content_type='image/svg+xml')
            elif it == 'aruba': r.fulfill(body='<html>Dominio registrato</html>', content_type='text/html')
            else: r.abort()
        pg.route('https://www.admintrovaimpresa.it/**', dominio)
        pg.route('**/vetrina-prova.html', lambda r: r.fulfill(body=PAGINA % riga, content_type='text/html'))
        pg.goto(f'http://127.0.0.1:{porta}/vetrina-prova.html'); pg.wait_for_timeout(2500)
        r = pg.evaluate("""(()=>{const v=document.getElementById('sw-vt');if(!v)return null;
          const q=s=>v.querySelector(s),box=e=>e.getBoundingClientRect(),vis=e=>getComputedStyle(e).display!=='none';
          const t=q('.sw-vt-on-top'),lk=q('.sw-vt-link'),ar=q('#sw-vt-arrivo'),lg=q('.sw-vt-logo'),bt=q('#sw-vt-modifica'),a=q('#sw-vt-link');
          return {linkVis:vis(lk),apri:q('#sw-vt-apri').href,wa:decodeURIComponent(q('#sw-vt-wa').href),arrivo:ar.hidden?'':ar.textContent,stat:(q('#sw-stat a')||{}).href,attivo:v.classList.contains('attivo'),topVis:vis(t),testo:q('.sw-vt-on-s').textContent,href:a.href,link:a.textContent,
                  bottone:bt.textContent,btnVis:vis(bt.parentElement),pianiVis:vis(q('.sw-vt-piani')),
                  vb:box(v).toJSON(),tb:box(t).toJSON(),lb:box(lg).toJSON(),larg:document.documentElement.scrollWidth}})()""")
        if r and r['attivo']:
            # il testo copiato si legge dall'evento «copy»; navigator.clipboard e' BLOCCATO (come dentro le app)
            pg.evaluate("""()=>{document.addEventListener('copy',()=>{const a=document.activeElement;window.COPIATO=a&&a.value});
              Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw new Error('bloccato')}},configurable:true})}""")
            pg.click('#sw-vt-copia'); pg.wait_for_timeout(100)
            r['copiato'] = pg.evaluate('window.COPIATO'); r['copia'] = pg.inner_text('#sw-vt-copia').strip()
            pg.wait_for_timeout(2700); r['copiaDopo'] = pg.inner_text('#sw-vt-copia').strip()
            pg.evaluate("document.execCommand=()=>false"); pg.click('#sw-vt-copia'); pg.wait_for_timeout(100)
            r['tuttoBloccato'] = pg.inner_text('#sw-vt-copia').strip()
            r['righeLink'] = pg.evaluate("(()=>{const e=document.querySelector('#sw-vt-link');return Math.round(e.getBoundingClientRect().height/parseFloat(getComputedStyle(e).lineHeight))})()")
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
prova('riquadro «Questo è il tuo link»: Apri, WhatsApp e statistiche sul .it, niente «in arrivo»', r['linkVis'] and r['apri'].startswith('https://www.admintrovaimpresa.it') and r['wa'].endswith('Ecco il mio sito: https://www.admintrovaimpresa.it') and not r['arrivo'])
prova('Copia: copia il link, dice «Copiato ✓» e poi torna «Copia»', r['copiato'] == 'https://www.admintrovaimpresa.it' and r['copia'] == 'Copiato ✓' and r['copiaDopo'] == 'Copia')
prova('copia bloccata del tutto: dice «Tieni premuto sul link»', r['tuttoBloccato'] == 'Tieni premuto sul link')
prova('pulsante con la scritta voluta', r['bottone'] == 'Se vuoi fare delle modifiche entra')
prova('in alto a destra (bordo destro vicino al bordo della carta)', abs(r['vb']['right'] - r['tb']['right']) < 60 and r['tb']['top'] - r['vb']['top'] < 60)
prova('non copre il logo', r['tb']['left'] > r['lb']['right'])
prova('i piani sono nascosti, il pulsante resta', not r['pianiVis'] and r['btnVis'])
r, e = apri(STAR, 375, 'vetrina-tel.png')
prova('telefono: niente barra di scorrimento laterale', r['larg'] <= 375)
prova('telefono: il link .it sta su una riga', r['righeLink'] == 1)
prova('telefono: la scritta sta sopra il logo', r['tb']['bottom'] <= r['lb']['top'] + 2)
for caso in ('no', 'aruba'):
    for w in (1700, 375):
        r, e = apri(STAR, w, f'vetrina-{caso}-{w}.png', caso)
        L = 'https://trovaimpresa.com/sito/admintrovaimpresa'
        prova(f'.it non collegato ({caso}, {w}): link provvisorio ovunque e riga «in arrivo»', not e and r['href'] == L and r['apri'] == L and r['copiato'] == L and r['wa'].endswith(L) and 'www.admintrovaimpresa.it è in arrivo' in r['arrivo'] and r['larg'] <= w)
VECCHIO = STAR.replace('"prova_fino"', '"attivato_il":"2026-01-01T00:00:00Z","prova_fino"')
r, e = apri(VECCHIO, 1700, None, 'no')
prova('acceso da tempo e .it giu\': «adesso non risponde», mai «48 ore»', 'adesso non risponde' in r['arrivo'] and '48' not in r['arrivo'])
r, e = apri('null', 1700)
prova('sito non acceso: riquadro del link nascosto', r and not r['linkVis'])
prova('sito non acceso: scritta nascosta e piani visibili', r and not r['attivo'] and not r['topVis'] and r['pianiVis'])
print(f'\n{ok} ok, {ko} rotti'); raise SystemExit(1 if ko else 0)
