#!/usr/bin/env python3
"""Banco del riquadro «Non hai trovato quello che ti interessa?» (js/avvisi-clienti.js).
Uso: python3 tools/banco-avvisi-riquadro.py [https://trovaimpresa.com] [cartella-foto]
Senza indirizzo serve la cartella del repo. Non scrive niente nel database: l'iscrizione e' una pagina finta."""
import json, os, subprocess, sys, time
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
base = sys.argv[1].rstrip('/') if len(sys.argv) > 1 else ''
foto = sys.argv[2] if len(sys.argv) > 2 else ''
srv = None
if not base:
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8137', '--directory', R], stdout=-3, stderr=-3); base = 'http://localhost:8137'; time.sleep(1)
K = 'sb-nacvrsgkyfavykxjxszu-auth-token'
def sess(tipo, nome): return json.dumps({'user': {'id': 'x', 'user_metadata': {'tipo': tipo, 'nome': nome}}})
CHI = {'nessuno': None, 'cliente': sess('cliente', 'ALESSIO PINTO'), 'impresa': sess('impresa', 'Edil Rossi'), 'rotto': '{non json', 'senza nome': sess('cliente', ''), 'cattivo': sess('cliente', '<img/src=x>')}
PAG = [('cerca-imprese.html?citta=Rieti', 'impresa'), ('cerca-artigiani.html?citta=Rieti', 'artigiano'), ('cerca-professionisti.html?citta=Rieti', 'professionista'), ('muratore-milano.html', 'mestiere')]
ok = ko = 0
def v(c, t):
    global ok, ko
    if c: ok += 1
    else: ko += 1; print('  ROSSO:', t)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        for w, h in ((1920, 1080), (375, 812)):
            for pag, tipo in PAG:
                for chi, s in CHI.items():
                    if chi not in ('nessuno', 'cliente') and pag != PAG[0][0]: continue
                    cx = b.new_context(viewport={'width': w, 'height': h}); pg = cx.new_page(); err = []
                    host = urlparse(base).netloc
                    pg.route('**/*', lambda r: r.continue_() if urlparse(r.request.url).netloc == host else r.abort())
                    pg.route('**/iscriviti-cliente?*', lambda r: r.fulfill(body='<h1>iscrizione</h1>', content_type='text/html'))
                    if s: cx.add_init_script('localStorage.setItem(%s,%s)' % (json.dumps(K), json.dumps(s)))
                    pg.goto(base + '/' + pag, wait_until='domcontentloaded'); pg.wait_for_selector('#avvisi-box', timeout=20000); pg.wait_for_timeout(700)
                    q = lambda x: pg.locator('#avvisi-box ' + x)
                    n = f'{w} {pag} {chi}'; dentro = chi in ('cliente', 'senza nome', 'cattivo')
                    v(q('button').inner_text() == ('Avvisami' if dentro else 'Registrati, è gratis'), n + ' bottone ' + q('button').inner_text())
                    v(q('.avvisi-noimp').is_visible() == (not dentro), n + ' striscia imprese')
                    t = q('h3').inner_text(); v(t.startswith({'cliente': 'Ciao Alessio, non hai', 'cattivo': 'Ciao <img/src=x>, non'}.get(chi, 'Non hai trovato')), n + ' titolo ' + t)
                    f = q('.avvisi-frase').inner_text(); v(f.startswith('Sei già registrato' if dentro else 'Registrati gratis: ti avvisiamo noi quando arriva qualcuno'), n + ' frase ' + f)
                    v(('scegli il lavoro' in f) == (dentro and tipo != 'mestiere'), n + ' frase lavoro')
                    v(q('.avvisi-frase').bounding_box()['y'] > q('button').bounding_box()['y'], n + ' frase sotto il bottone')
                    v(q('img').count() == 0, n + ' nome senza codice')
                    bx = pg.locator('#avvisi-box').bounding_box(); v(bx['x'] >= 0 and bx['x'] + bx['width'] <= w, n + ' esce di lato')
                    if foto and chi in ('nessuno', 'cliente'): pg.locator('#avvisi-box').screenshot(path=f'{foto}/{w}-{tipo}-{chi}.png')
                    if tipo != 'mestiere':   # le pagine mestiere non hanno l'elenco dei comuni
                        q('.av-citta').fill('Zzzz'); q('button').click(); v(q('.avvisi-err').is_visible() and 'iscriviti' not in pg.url, n + ' comune sbagliato')
                    q('.av-citta').fill('Rieti'); q('button').click(); pg.wait_for_url('**/iscriviti-cliente?*', timeout=8000)
                    d = parse_qs(urlparse(pg.url).query); v(d.get('citta') == ['Rieti'] and d.get('tipo') == [tipo], n + ' dove porta ' + pg.url)
                    cx.close()
        b.close()
finally:
    if srv: srv.terminate()
print(f'{ok} verdi, {ko} rosse'); sys.exit(1 if ko else 0)
