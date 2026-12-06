"""Banco «Statistiche del Sito Star» (6 dic 2026) sul sito.html VERO, con un finto Supabase.
Prova: cosa conta il sito (visite, fonte, Chiama/WhatsApp), cosa NON conta (titolare,
anteprima, esempio, sito spento, tocchi nell'Area), che il visitatore non lascia niente
nel browser, e il disegno delle statistiche nell'Area impresa (1440 e 375).
Uso: python3 tools/banco-sito-statistiche/banco.py <cartella del sito>
Sabotaggi: SABOTA=nome (vedi SAB qui sotto) — il banco deve diventare rosso."""
import sys, os, json, pathlib, mimetypes
from playwright.sync_api import sync_playwright

R = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.')
SAB = os.environ.get('SABOTA', '')
SAB_SOST = {   # sabotaggio: (cosa c'è nel file, con cosa si sostituisce)
  'conta_titolare': ("      if (titolare || !e.target.closest) return;", "      if (!e.target.closest) return;"),
  'fonte_google':   ("        if (/(^|\\.)google\\./.test(r)) return 'google';", "        if (/(^|\\.)gogle\\./.test(r)) return 'google';"),
  'area_conta':     ("if (!a || a.closest('#area,#priv')) return;", "if (!a) return;"),
  'anteprima':      ("      if (/^(www\\.)?trovaimpresa\\.(com|it)$/.test(h) || /netlify\\.app$|^localhost$|^127\\./.test(h)) return;", ""),
  'stat_somma':     ("n((S.chiama || 0) + (S.whatsapp || 0))", "n(S.chiama)"),
  'privacy':        ("'<p><b>Statistiche anonime.</b>", "'<p><b>Statistiche.</b>"),
}
HTML = (R / 'sito.html').read_text()
if SAB:
    a, b = SAB_SOST[SAB]
    assert HTML.count(a) == 1, 'ancora del sabotaggio non unica: ' + SAB
    HTML = HTML.replace(a, b)

OK, KO = [], []
def prova(nome, cond, extra=''):
    (OK if cond else KO).append(nome)
    print(('  ✓ ' if cond else '  ✗ ') + nome + ('' if cond else '  ' + str(extra)[:300]))

FINTO = r'''
var UTENTE = window.__UTENTE || null;
function catena(t){ var f=[]; var o={
  select:function(){return o;}, eq:function(c,v){f.push(function(r){return String(r[c])===String(v);});return o;},
  not:function(c,op,v){f.push(function(r){return r[c]!=null;});return o;}, in:function(){return o;},
  order:function(){return o;}, limit:function(){return o;},
  then:function(ok){ var d=(window.__T[t]||[]).filter(function(r){return f.every(function(x){return x(r);});});
    return Promise.resolve({data:d,error:null}).then(ok); } }; return o; }
window.supabase = { createClient: function(){ return {
  from: catena,
  rpc: function(n,a){ if(n==='mio_sito_statistiche'){ window.__statArgs=a; return Promise.resolve({data: window.__STAT, error:null}); }
                      return Promise.resolve({data: window.__SITO, error:null}); },
  auth: {
    getUser: function(){ return Promise.resolve({data:{user:UTENTE}}); },
    getSession: function(){ return Promise.resolve({data:{session:UTENTE?{access_token:'tok'}:null}}); },
    signInWithPassword: function(c){ UTENTE={id:'u1'}; return Promise.resolve({error:null}); },
    signOut: function(){ UTENTE=null; return Promise.resolve({}); }
  } }; } };
'''

TESTO = "Rifacciamo bagni completi: demolizione, impianti nuovi, piastrelle e sanitari, chiavi in mano."
SITO = {"impresa": {"id": 77, "nome": "Rossi Edilizia", "citta": "Rieti", "tipo": "impresa", "telefono": "3331112222", "email": "a@b.it"},
        "sito": {"piano": "star", "indirizzo": "rossi", "dominio": "rossi.it", "frase": "Ristrutturiamo case a Rieti da vent'anni.",
                 "chi_siamo": "Siamo una piccola impresa di Rieti che rifà bagni e tetti con cura.", "lavori": ["Bagni", "Tetti"], "stato": "attivo",
                 "pagine": {"Bagni": {"t": TESTO}},
                 "contatti": {"telefono": {"on": True, "numero": "3331112222"}, "whatsapp": {"on": True, "numero": "3331112222"}}},
        "recensioni": [], "foto": []}
T = {"imprese": [{"id": 77, "user_id": "u1"}], "preventivi_safe": []}
STAT = {"visite": 12, "pagine_viste": 20, "chiama": 3, "whatsapp": 2, "richieste": 4, "conta_dal": "2026-12-07T08:00:00Z",
        "giorni": [0] * 28 + [5, 7],
        "fonti": [{"fonte": "google", "n": 7}, {"fonte": "qr", "n": 3}, {"fonte": "diretto", "n": 2}],
        "pagine": [{"pagina": "/", "n": 14}, {"pagina": "/servizi/bagni", "n": 6}]}
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'

def apri(br, w, url, sito=None, utente=None, referer=None):
    ctx = br.new_context(viewport={'width': w, 'height': 900}, user_agent=UA)
    pg = ctx.new_page()
    pg.conte = []; pg.err = []
    pg.on('pageerror', lambda e: pg.err.append(str(e)))
    def servi(route):
        u = route.request.url
        if '/rest/v1/rpc/sito_conta' in u:
            pg.conte.append(json.loads(route.request.post_data or '{}'))
            return route.fulfill(status=204, body=b'')
        path = u.split('://', 1)[1].split('/', 1)[1].split('?')[0].split('#')[0] if '/' in u.split('://', 1)[1] else ''
        if path.startswith('sito/') or path == '' or path.startswith('servizi/'):
            return route.fulfill(status=200, body=HTML.encode(), content_type='text/html')
        f = R / path
        if f.is_file():
            return route.fulfill(status=200, body=f.read_bytes(), content_type=mimetypes.guess_type(str(f))[0] or 'text/html')
        route.fulfill(status=404, body=b'')
    pg.route('http://www.rossi.it/**', servi)
    pg.route('http://trovaimpresa.com/**', servi)
    pg.route('https://nacvrsgkyfavykxjxszu.supabase.co/**', servi)
    pg.route('https://cdn.jsdelivr.net/**', lambda r: r.fulfill(status=200, body=FINTO.encode(), content_type='text/javascript'))
    pg.add_init_script("Object.defineProperty(navigator,'webdriver',{get:function(){return false;}});"
                       "window.__SITO=" + json.dumps(sito or SITO) + ";window.__T=" + json.dumps(T) + ";window.__STAT=" + json.dumps(STAT) + ";"
                       "window.__UTENTE=" + json.dumps(utente) + ";")
    pg.goto(url, referer=referer) if referer else pg.goto(url)
    pg.wait_for_timeout(1000)
    return ctx, pg

with sync_playwright() as p:
    br = p.chromium.launch()
    # ---- cosa conta
    ctx, pg = apri(br, 1440, 'http://www.rossi.it/')
    c = pg.conte
    prova('visita senza provenienza: 1 riga «diretto»', len(c) == 1 and c[0]['_tipo'] == 'visita' and c[0]['_fonte'] == 'diretto' and c[0]['_pagina'] == '/' and c[0]['_impresa'] == 77 and c[0]['_telefono'] is False, c)
    prova('il visitatore non lascia niente nel browser', pg.evaluate('localStorage.length + sessionStorage.length') == 0 and pg.evaluate('document.cookie') == '',
          pg.evaluate('[Object.keys(localStorage),Object.keys(sessionStorage),document.cookie]'))
    pg.evaluate("document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a');if(a)e.preventDefault();})")
    pg.locator('a[href^="tel:"]').first.click(); pg.wait_for_timeout(200)
    pg.locator('a[href*="wa.me/"]').first.click(); pg.wait_for_timeout(200)
    tipi = [x['_tipo'] for x in pg.conte]
    prova('tocco su «Chiama» e su «WhatsApp» contati', tipi == ['visita', 'chiama', 'whatsapp'], tipi)
    prova('Privacy: c\'è «Statistiche anonime»', 'Statistiche anonime' in HTML_PRIV if (HTML_PRIV := pg.evaluate("(function(){document.querySelector('[data-priv]').click();return document.getElementById('priv').innerText})()")) else False)
    prova('nessun errore JavaScript (visita)', not pg.err, pg.err)
    ctx.close()
    for ref, att in (('https://www.google.com/', 'google'), ('https://www.bing.com/search?q=x', 'bing'), ('https://l.facebook.com/', 'social'),
                     ('https://trovaimpresa.com/profilo-impresa.html?id=77', 'trovaimpresa'), ('http://www.rossi.it/', 'interno'), ('https://esempio.org/', 'altro')):
        ctx, pg = apri(br, 1440, 'http://www.rossi.it/', referer=ref)
        prova(f'arriva da {ref.split("/")[2]} → «{att}»', len(pg.conte) == 1 and pg.conte[0]['_fonte'] == att, pg.conte); ctx.close()
    ctx, pg = apri(br, 375, 'http://www.rossi.it/servizi/bagni?da=qr')
    prova('QR (?da=qr) sul telefono, pagina del lavoro', len(pg.conte) == 1 and pg.conte[0]['_fonte'] == 'qr' and pg.conte[0]['_pagina'] == '/servizi/bagni' and pg.conte[0]['_telefono'] is True, pg.conte)
    ctx.close()
    # ---- cosa NON conta
    ctx, pg = apri(br, 1440, 'http://www.rossi.it/', utente={'id': 'u1'})
    pg.evaluate("document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a');if(a)e.preventDefault();})")
    pg.locator('a[href^="tel:"]').first.click(); pg.wait_for_timeout(200)
    prova('titolare entrato: niente visite né tocchi', len(pg.conte) == 0, pg.conte); ctx.close()
    ctx, pg = apri(br, 1440, 'http://trovaimpresa.com/sito/rossi')
    prova('anteprima su trovaimpresa.com/sito/…: non conta', len(pg.conte) == 0, pg.conte); ctx.close()
    ctx, pg = apri(br, 1440, 'http://trovaimpresa.com/sito/esempio-star')
    prova('sito di esempio: non conta', len(pg.conte) == 0, pg.conte); ctx.close()
    spento = json.loads(json.dumps(SITO)); spento['sito']['stato'] = 'sospeso'
    ctx, pg = apri(br, 1440, 'http://www.rossi.it/', sito=spento)
    prova('sito spento: non conta', len(pg.conte) == 0, pg.conte); ctx.close()
    # ---- Area impresa con le statistiche
    for w in (1440, 375):
        print(f'— Area impresa a {w}')
        ctx, pg = apri(br, w, 'http://www.rossi.it/')
        pg.click('.piede [data-area]'); pg.wait_for_timeout(400)
        pg.fill('#ar-email', 'rossi@esempio.it'); pg.fill('#ar-pw', 'giusta'); pg.click('#ar-form button[type=submit]'); pg.wait_for_timeout(800)
        txt = pg.inner_text('#area')
        prova('statistiche lette per la SUA impresa', (pg.evaluate('window.__statArgs') or {}).get('_impresa') == 77, pg.evaluate('window.__statArgs'))
        carte = pg.locator('#area .st-c b').all_inner_texts()
        prova('tre numeri: 12 visite, 4 richieste, 5 Chiama+WhatsApp', carte == ['12', '4', '5'], carte)
        prova('fonti con le parole giuste', 'Google' in txt and 'QR (locandina, cartello, furgone)' in txt and 'Scritto a mano' in txt, txt[:400])
        prova('pagine col nome: principale e «Bagni»', pg.locator('#area .st-p span').all_inner_texts() == ['La pagina principale', 'Bagni'], pg.locator('#area .st-p span').all_inner_texts())
        prova('30 barre dei giorni', pg.locator('#area .st-giorni i').count() == 30)
        prova('«Si conta dal 7 dicembre 2026»', 'Si conta dal 7 dicembre 2026' in txt)
        prova('il calendario dei sopralluoghi c\'è ancora', 'Prossimi sopralluoghi' in txt and 'I sopralluoghi' in txt)
        prova('«Esci» in alto accanto a «Chiudi»', pg.locator('#area .testa-p [data-ar-esci]').count() == 1)
        larg = pg.evaluate('document.documentElement.scrollWidth')
        prova('niente sbordi di lato', larg <= w, larg)
        piccoli = pg.evaluate("[...document.querySelectorAll('#area .st *')].filter(e=>e.childNodes.length&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&parseFloat(getComputedStyle(e).fontSize)<14).map(e=>e.textContent.slice(0,20))")
        prova('nessun testo sotto i 14 px', not piccoli, piccoli)
        pg.evaluate("document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a');if(a)e.preventDefault();})")
        n0 = len(pg.conte)
        pg.click('#area .testa-p [data-ar-esci]'); pg.wait_for_timeout(400)
        prova('«Esci» riporta all\'entrata', pg.locator('#ar-email').is_visible())
        prova('nessun errore JavaScript (Area)', not pg.err, pg.err)
        ctx.close()
    # il titolare entra nell'Area, la chiude e tocca «Chiama» sul suo sito: non conta piu'
    ctx, pg = apri(br, 1440, 'http://www.rossi.it/')
    pg.evaluate("document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a');if(a)e.preventDefault();})")
    pg.click('.piede [data-area]'); pg.wait_for_timeout(400)
    pg.fill('#ar-email', 'rossi@esempio.it'); pg.fill('#ar-pw', 'giusta'); pg.click('#ar-form button[type=submit]'); pg.wait_for_timeout(800)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    pg.locator('a[href^="tel:"]').first.click(); pg.wait_for_timeout(200)
    prova('titolare entrato dall\'Area: i suoi tocchi dopo non contano', [x['_tipo'] for x in pg.conte] == ['visita'], pg.conte)
    ctx.close()
    # tocchi dentro l'Area: non contano (anche quando il titolare non è entrato su questo browser prima)
    ctx, pg = apri(br, 1440, 'http://www.rossi.it/')
    pg.evaluate("document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a');if(a)e.preventDefault();})")
    pg.evaluate("var d=document.createElement('div');d.id='area';d.innerHTML='<a href=\"tel:3470000000\" id=\"xx\">x</a>';document.body.appendChild(d)")
    pg.click('#xx'); pg.wait_for_timeout(200)
    prova('tocco sul telefono di un cliente nell\'Area: non conta', [x['_tipo'] for x in pg.conte] == ['visita'], pg.conte)
    ctx.close()
    br.close()
print(f'\n{len(OK)} ok {len(KO)} rotti' + (f'  (sabotaggio {SAB})' if SAB else ''))
sys.exit(1 if KO else 0)
