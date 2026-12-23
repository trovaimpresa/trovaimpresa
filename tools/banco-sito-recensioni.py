# tools/banco-sito-recensioni.py — 23 dic 2026
# Recensioni nei siti Studio Web: voto giusto, riga in alto, niente se non ce ne sono,
# e le stesse stelle nel questionario del pannello. Uso: python3 tools/banco-sito-recensioni.py
import json, os, threading, http.server
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=R, **k)
    def log_message(s, *a): pass
    def translate_path(s, p): return super().translate_path('/sito.html' if p.startswith('/sito/') else p)
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); P = srv.server_port
threading.Thread(target=srv.serve_forever, daemon=True).start()
ok = ko = 0
def prova(n, c):
    global ok, ko
    if c: ok += 1; print('  ✓', n)
    else: ko += 1; print('  ✗', n)
def dati(rec, tot, asp=None):
    return {'sito': {'piano': 'star', 'indirizzo': 'x', 'lavori': ['Bagni', 'Tetti'], 'colore': 'blu', 'foto': [], 'contatti': {}, 'stato': 'attivo', 'aspetto': asp or {}, 'pagine': {}, 'offerte': [], 'documenti': []},
            'impresa': {'id': 1, 'nome': 'PROVA Srl', 'citta': 'Rieti'}, 'foto_lavori': [], 'recensioni': rec, 'recensioni_tot': tot, 'recensioni_scelte': {}}
A = {'nome': 'A', 'testo': 'PROVA <b>uno</b>', 'stelle': 5, 'lavoro': 'Maggio 2024', 'risposta': 'Grazie'}
B = {'nome': 'B', 'testo': 'PROVA due', 'stelle': 3.5}
with sync_playwright() as p:
    b = p.chromium.launch()
    def apri(d, w=1440):
        g = b.new_page(viewport={'width': w, 'height': 900}); g.err = []
        g.on('pageerror', lambda e: g.err.append(str(e)))
        def f(r):
            u = r.request.url
            if 'rpc/sito_pubblico' in u: return r.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*'}, body=json.dumps(d))
            if '127.0.0.1' in u and '/.netlify/' not in u or 'jsdelivr' in u: return r.continue_()
            r.abort()
        g.route('**/*', f); g.goto(f'http://127.0.0.1:{P}/sito/x'); g.wait_for_selector('h1'); g.wait_for_timeout(500); return g
    for w in (1440, 375):
        g = apri(dati([A, B], {'n': 12, 'media': 4.3}), w)
        t = g.inner_text('.voto-su').replace('\n', ' ')
        prova(f'{w}: in alto voto e numero di TUTTE', '4,3 su 5' in t and '12 recensioni' in t)
        prova(f'{w}: riga sola', g.evaluate("document.querySelector('.voto-su').offsetHeight") < 40)
        prova(f'{w}: recensioni subito dopo i servizi', g.evaluate("[...document.querySelectorAll('section')].map(x=>x.id).slice(0,2).join()") == 'servizi,recensioni')
        prova(f'{w}: risposta e mese del lavoro', 'PROVA Srl ha risposto' in g.inner_text('#recensioni') and 'maggio 2024' in g.inner_text('#recensioni'))
        prova(f'{w}: il testo del cliente non diventa codice', '<b>uno</b>' in g.inner_text('#recensioni'))
        prova(f'{w}: non scappa di lato, zero errori', g.evaluate('document.documentElement.scrollWidth') <= w and not g.err)
    g = apri(dati([], {'n': 0, 'media': None})); prova('senza recensioni non si vede niente', not g.query_selector('.voto-su') and not g.query_selector('#recensioni'))
    g = apri(dati([dict(A, stelle=None)], {'n': 1, 'media': None})); prova('senza voto: mai «0,0 su 5»', '0,0' not in g.inner_text('body') and not g.query_selector('.voto-su'))
    g = apri(dati([A], {'n': 1, 'media': 5}, {'sezioni': [{'k': 'recensioni', 'on': False}]})); prova('sezione spenta: niente riga in alto', not g.query_selector('.voto-su') and not g.query_selector('#recensioni'))
    # il questionario del pannello, con 4 voti e la colonna stelle vuota come nel database vero
    g = b.new_page(viewport={'width': 1440, 'height': 900}); er = []; g.on('pageerror', lambda e: er.append(str(e)))
    h = open(R + '/tools/banco-sito-funzione5/pannello-finto.html').read()
    q = "{id:7,nome_cliente:'Anna',testo:'PROVA',stelle:null,stelle_qualita:4,stelle_puntualita:4,stelle_prezzo:4,stelle_professionalita:4,created_at:'2026-12-01'}"
    h2 = h.replace("t==='lavori_foto'?FOTO:[]", "t==='lavori_foto'?FOTO:(t==='feedback_clienti'?[" + q + "]:[])"); assert h2 != h
    h2 = h2.replace('window.LOG =', "window.__RIGA={id:1,impresa_id:'i1',piano:'star',stato:'bozza',lavori:['Bagni'],foto:[],contatti:{},aspetto:{},pagine:{}};window.LOG =", 1)
    g.route('**/finto.html', lambda r: r.fulfill(status=200, content_type='text/html', body=h2))
    g.goto(f'http://127.0.0.1:{P}/finto.html'); g.wait_for_timeout(2500)
    prova('pannello: la recensione da scegliere ha 4 stelle', g.evaluate("(document.querySelector('.sw-rec-st')||{children:[]}).children.length") == 4)
    prova('pannello: niente «Si vede quando hai le prime recensioni»', 'quando hai le prime recensioni' not in g.content())
    prova('pannello: zero errori', not er)
    if er: print(er)
    b.close()
print(f'\n{ok} ok, {ko} rotti'); raise SystemExit(1 if ko else 0)
