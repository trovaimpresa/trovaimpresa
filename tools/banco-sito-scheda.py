# tools/banco-sito-scheda.py — 6 dic 2026
# Prova il pulsante «Visita il sito web» della scheda (profilo-impresa.html) col sito TrovaImpresa.
# Uso: python3 tools/banco-sito-scheda.py   (serve playwright; Supabase finto)
import os, threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=R)
class Q(H.func):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Q, directory=R)); porta = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
ok = ko = 0
def prova(n, c):
    global ok, ko
    if c: ok += 1; print('  ✓ ' + n)
    else: ko += 1; print('  ✗ ' + n)
def scheda(sito_scritto, risposta, stato=200):
    imp = {"id": 36, "nome": "Mario Rossi", "nome_attivita": "Rossi Impianti", "citta": "Rieti", "provincia": "RI", "tipo": "artigiano",
           "telefono": "3331234567", "email": "info@rossi.it", "piano": "free", "sito_web": sito_scritto}
    chiamate = []
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page()
        def rotta(route):
            u = route.request.url
            if 'rpc/scheda_impresa' in u: route.fulfill(json=imp)
            elif 'rpc/sito_di_impresa' in u:
                chiamate.append(route.request.post_data)
                route.fulfill(status=stato, json=risposta)
            elif 'supabase.co' in u: route.fulfill(json=[])
            elif u.startswith('http://127.0.0.1'): route.continue_()
            else: route.abort()
        pg.route('**/*', rotta)
        pg.goto(f'http://127.0.0.1:{porta}/profilo-impresa.html?id=36'); pg.wait_for_timeout(2500)
        r = pg.evaluate("(()=>{const e=document.getElementById('hero-sito'),l=document.getElementById('sito-link');return {vis:e.style.display!=='none',href:e.href,testo:document.getElementById('hero-sito-d').textContent,riga:l.textContent}})()")
        b.close()
    return r, chiamate
r, c = scheda('', 'https://rossi.trovaimpresa.com/')
prova('Base acceso: pulsante visibile col sito giusto', r['vis'] and r['href'] == 'https://rossi.trovaimpresa.com/')
prova('scritta senza barra in fondo (pulsante e riga contatti)', r['testo'] == 'rossi.trovaimpresa.com' and r['riga'] == 'rossi.trovaimpresa.com')
prova('chiamata con l id giusto', c and '"_id":36' in c[0].replace(' ', ''))
r, c = scheda('', 'https://www.rossi.it/')
prova('Star acceso: pulsante col dominio .it', r['vis'] and r['href'] == 'https://www.rossi.it/')
r, c = scheda('www.suosito.it', 'https://rossi.trovaimpresa.com/')
prova('sito scritto dall impresa: resta il suo', r['vis'] and r['href'] == 'https://www.suosito.it/' and not c)
r, c = scheda('', None)
prova('sito spento/in bozza: pulsante nascosto', not r['vis'])
r, c = scheda('', None, 500)
prova('errore del server: pulsante nascosto, pagina viva', not r['vis'])
r, c = scheda('', 'http://strano.it/')
prova('indirizzo non https: ignorato', not r['vis'])
print(f'\n{ok} ok, {ko} rotti'); raise SystemExit(1 if ko else 0)
