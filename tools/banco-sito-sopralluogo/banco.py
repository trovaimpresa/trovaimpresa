"""Banco «Prenota il sopralluogo» + «Area impresa» sul sito.html VERO, con un finto Supabase.
Uso: python3 banco-sopr.py <cartella del sito>   (SABOTA=nome per i sabotaggi)"""
import sys, os, json, pathlib, mimetypes
from playwright.sync_api import sync_playwright

R = pathlib.Path(sys.argv[1])
OK, KO = [], []
def prova(nome, cond, extra=''):
    (OK if cond else KO).append(nome)
    print(('  ✓ ' if cond else '  ✗ ') + nome + ('' if cond else '  ' + str(extra)))

FINTO = r'''
window.__ins = []; window.__notif = null; window.__login = null;
var UTENTE = null;
function catena(t){ var f=[]; var o={
  select:function(){return o;}, eq:function(c,v){f.push(function(r){return String(r[c])===String(v);});return o;},
  or:function(){return o;},   /* il filtro vero sta in sito.html, su `righe` */
  not:function(c,op,v){f.push(function(r){return r[c]!=null;});return o;}, in:function(c,v){return o;},
  order:function(){return o;}, limit:function(){return o;},
  insert:function(r){ window.__ins.push({t:t,r:r}); o._ins=true; return o; },
  then:function(ok){ if(o._ins) return Promise.resolve({data:null,error:null}).then(ok);
    var d=(window.__T[t]||[]).filter(function(r){return f.every(function(x){return x(r);});});
    return Promise.resolve({data:d,error:null}).then(ok); } }; return o; }
window.supabase = { createClient: function(){ return {
  from: catena,
  rpc: function(n,a){ return Promise.resolve({data: window.__SITO, error:null}); },
  storage: { from: function(){ return { upload: function(){ return Promise.resolve({error:null}); } }; } },
  auth: {
    getUser: function(){ return Promise.resolve({data:{user:UTENTE}}); },
    getSession: function(){ return Promise.resolve({data:{session:UTENTE?{access_token:'tok'}:null}}); },
    signInWithPassword: function(c){ window.__login=c; if(c.password==='giusta'){UTENTE={id:'u1'};return Promise.resolve({error:null});} return Promise.resolve({error:{message:'x'}}); },
    signOut: function(){ UTENTE=null; return Promise.resolve({}); }
  } }; } };
'''

def giorno(n):
    import datetime
    return (datetime.date.today() + datetime.timedelta(days=n)).isoformat()

SITO = {"impresa": {"id": 77, "nome": "Rossi Edilizia", "citta": "Rieti", "tipo": "impresa", "telefono": "3331112222", "email": "a@b.it"},
        "sito": {"piano": "star", "indirizzo": "rossi", "frase": "Ristrutturiamo case a Rieti da vent'anni.", "chi_siamo": "Siamo una piccola impresa di Rieti che rifà bagni e tetti con cura.", "lavori": ["Bagni", "Tetti"], "stato": "attivo"},
        "recensioni": [], "foto": []}
T = {"imprese": [{"id": 77, "user_id": "u1"}],
     "preventivi_safe": [{"id": 501, "impresa_id": 77, "nome": "Mario", "cognome": "Bianchi", "citta": "Rieti", "tipo_lavoro": "Bagni", "data_preferita": giorno(2), "note_aggiuntive": "Sopralluogo: mattina"},
                         {"id": 502, "impresa_id": 99, "nome": "Altro", "cognome": "Cliente", "data_preferita": giorno(2), "note_aggiuntive": "Sopralluogo: mattina"}]}

def servi(route):
    u = route.request.url
    if '/.netlify/functions/notifica-preventivo' in u:
        return route.fulfill(status=200, body='{}', content_type='application/json')
    if '/.netlify/functions/contatto-preventivo' in u:
        return route.fulfill(status=200, body=json.dumps({"telefono": "347 555 6666", "email": "mario@esempio.it"}), content_type='application/json')
    path = u.split('://', 1)[1].split('/', 1)[1].split('?')[0].split('#')[0]
    f = R / ('sito.html' if path.startswith('sito/') or path == '' else path)
    if f.is_file():
        return route.fulfill(status=200, body=f.read_bytes(), content_type=mimetypes.guess_type(str(f))[0] or 'text/html')
    route.fulfill(status=404, body=b'')

with sync_playwright() as p:
    br = p.chromium.launch()
    for w in (1440, 375):
        print(f'— larghezza {w}')
        pg = br.new_page(viewport={'width': w, 'height': 900})
        err = []; pg.on('pageerror', lambda e: err.append(str(e)))
        pg.route('http://prova.local/**', servi)
        pg.route('https://cdn.jsdelivr.net/**', lambda r: r.fulfill(status=200, body=FINTO.encode(), content_type='text/javascript'))
        pg.add_init_script('window.__SITO=' + json.dumps(SITO) + ';window.__T=' + json.dumps(T) + ';')
        pg.goto('http://prova.local/sito/rossi')
        pg.wait_for_timeout(1200)
        prova('casella sopralluogo c\'è e i giorni sono nascosti', pg.locator('#m-sopr').count() == 1 and pg.locator('#m-sopr-box').is_hidden())
        # senza casella: si invia come prima, niente data
        pg.click('#m-come label:has([value=telefono])'); pg.fill('#m-nome', 'Mario'); pg.fill('#m-tel', '3331234567'); pg.fill('#m-email', 'mario@esempio.it'); pg.fill('#m-desc', 'Bagno da rifare')
        pg.click('#m-invia'); pg.wait_for_timeout(600)
        ins = pg.evaluate('window.__ins')
        prova('senza sopralluogo: richiesta salvata senza data', len(ins) == 1 and ins[0]['r'].get('data_preferita') is None and ins[0]['r'].get('note_aggiuntive') is None, ins)
        # di nuovo, con la casella
        pg.goto('http://prova.local/sito/rossi'); pg.wait_for_timeout(1200)
        pg.evaluate('window.__ins=[]')
        pg.click('#m-come label:has([value=telefono])'); pg.fill('#m-nome', 'Mario'); pg.fill('#m-tel', '3331234567'); pg.fill('#m-email', 'mario@esempio.it')
        pg.locator('#m-sopr').check()
        prova('spuntata: si aprono i giorni', pg.locator('#m-sopr-box').is_visible())
        n = pg.locator('.sp-g').count()
        dom = pg.evaluate("[...document.querySelectorAll('.sp-g')].some(b=>new Date(b.dataset.spG+'T12:00:00').getDay()===0)")
        prova('6 giorni, nessuna domenica', n == 6 and not dom, (n, dom))
        pg.click('#m-invia'); pg.wait_for_timeout(300)
        prova('senza giorno: «Scegli il giorno»', 'giorno' in pg.inner_text('#m-esito') and len(pg.evaluate('window.__ins')) == 0)
        pg.locator('.sp-g').nth(1).click()
        pg.click('#m-invia'); pg.wait_for_timeout(300)
        prova('senza fascia: «mattina o pomeriggio»', 'mattina o pomeriggio' in pg.inner_text('#m-esito') and len(pg.evaluate('window.__ins')) == 0)
        pg.click('[data-sp-f="pomeriggio"]')
        g = pg.locator('.sp-g').nth(1).get_attribute('data-sp-g')
        with pg.expect_request('**/notifica-preventivo') as rq:
            pg.click('#m-invia')
        corpo = json.loads(rq.value.post_data)
        pg.wait_for_timeout(400)
        ins = pg.evaluate('window.__ins')
        prova('salvata con data e fascia', len(ins) == 1 and ins[0]['r']['data_preferita'] == g and ins[0]['r']['note_aggiuntive'] == 'Sopralluogo: pomeriggio', ins)
        prova('mail all\'impresa col giorno scritto', bool(corpo.get('data_preferita')) and corpo['data_preferita'].endswith(', pomeriggio') and str(int(g[8:])) in corpo['data_preferita'], corpo.get('data_preferita'))
        # svuota
        pg.goto('http://prova.local/sito/rossi'); pg.wait_for_timeout(1200)
        pg.locator('#m-sopr').check(); pg.locator('.sp-g').first.click(); pg.click('[data-sp-f="mattina"]')
        pg.click('#m-svuota'); pg.wait_for_timeout(200)
        prova('«Svuota il modulo» chiude i giorni e toglie le scelte', pg.locator('#m-sopr-box').is_hidden() and pg.locator('.sp-g.on, .sp-f.on').count() == 0 and not pg.locator('#m-sopr').is_checked())
        # nessun localStorage a chi visita
        prova('il visitatore non lascia niente nel browser', pg.evaluate('localStorage.length') == 0, pg.evaluate('Object.keys(localStorage)'))
        # Area impresa
        prova('link «Area impresa» nel piede', pg.locator('.piede [data-area]').count() == 1)
        pg.click('.piede [data-area]'); pg.wait_for_timeout(500)
        prova('si apre l\'entrata (email e password)', pg.locator('#ar-email').is_visible() and pg.locator('#ar-pw').is_visible())
        prova('indirizzo con #agenda', pg.evaluate('location.hash') == '#agenda')
        pg.fill('#ar-email', 'rossi@esempio.it'); pg.fill('#ar-pw', 'sbagliata'); pg.click('#ar-form button[type=submit]'); pg.wait_for_timeout(300)
        prova('password sbagliata: lo dice', 'sbagliate' in pg.inner_text('#ar-msg'))
        pg.fill('#ar-pw', 'giusta'); pg.click('#ar-form button[type=submit]'); pg.wait_for_timeout(700)
        txt = pg.inner_text('#area')
        prova('entrato: vede il sopralluogo di Mario', 'Mario Bianchi' in txt and 'mattina' in txt.lower(), txt[:200])
        prova('NON vede le richieste di altre imprese', 'Altro Cliente' not in txt)
        pg.click('[data-ar-tel="501"]'); pg.wait_for_timeout(500)
        prova('«Mostra il telefono»: Chiama e WhatsApp', pg.locator('a[href^="tel:"]').filter(has_text='Chiama').count() == 1 and pg.locator('#area a[href*="wa.me/39347"]').count() == 1)
        prova('«Apri nel pannello» porta al pannello impresa', pg.locator('#area a[href="https://trovaimpresa.com/pannello-impresa.html"]').count() >= 1)
        if w > 760:
            prova('nel calendario del mese c\'è la riga', pg.locator('#area .ar-griglia .ar-s').count() >= 1 or giorno(2)[:7] != __import__('datetime').date.today().isoformat()[:7])
        pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
        prova('Esc chiude e toglie #agenda', pg.locator('#area').is_hidden() and pg.evaluate('location.hash') == '')
        larg = pg.evaluate('document.documentElement.scrollWidth')
        prova('niente sbordi di lato', larg <= w, larg)
        # un altro utente: sito non suo
        pg.reload(); pg.wait_for_timeout(1200)
        pg.evaluate("window.__T.imprese=[{id:5,user_id:'u1'}]")
        pg.click('.piede [data-area]'); pg.wait_for_timeout(500)
        pg.fill('#ar-email', 'x@y.it'); pg.fill('#ar-pw', 'giusta'); pg.click('#ar-form button[type=submit]'); pg.wait_for_timeout(700)
        prova('sito non suo: «non è della tua impresa»', 'non è della tua impresa' in pg.inner_text('#area') and 'Mario' not in pg.inner_text('#area'))
        prova('nessun errore JavaScript', not err, err)
        pg.close()
    br.close()
print(f'\n{len(OK)} ok {len(KO)} rotti')
sys.exit(1 if KO else 0)
