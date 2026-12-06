# tools/banco-sito-prima-dopo/banco.py — 6 dic 2026 notte
# Prova il «Prima e dopo» nel pannello (domanda 4) con un Supabase finto:
# aggiungi in cima, carica le foto, controlli che fermano il salvataggio, cosa si salva,
# pulizia delle foto non piu' usate. Uso: python3 tools/banco-sito-prima-dopo/banco.py
import os, mimetypes
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import pathlib; R=str(pathlib.Path(__file__).resolve().parents[2]); PAG=open(str(pathlib.Path(__file__).with_name('pannello-finto.html')),'rb').read()
def servi(route):
    u=urlparse(route.request.url)
    if u.hostname!='prova.local': return route.abort()
    if u.path=='/p.html': return route.fulfill(status=200,body=PAG,content_type='text/html')
    f=os.path.join(R,u.path.lstrip('/'))
    if not os.path.isfile(f): return route.fulfill(status=404,body='')
    route.fulfill(status=200,body=open(f,'rb').read(),content_type=mimetypes.guess_type(f)[0] or 'x')
open('/tmp/f.png','wb').write(open(R+'/img/sito-web/esempio/foto-1.svg','rb').read())
ok=0;ko=0
def v(n,c):
    global ok,ko
    print(('  ✓ ' if c else '  ✗ ')+n); ok+= bool(c); ko+= (not c)
with sync_playwright() as pw:
    b=pw.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':900}); err=[]
    pg.on('pageerror',lambda e:err.append(str(e))); pg.route('**/*',servi)
    pg.goto('http://prova.local/p.html#sito-web'); pg.wait_for_selector('body[data-pronto]')
    det=pg.locator('#sw-pagine details[data-l="Bagni"]')
    det.locator('.sw-pd-add').click()
    v('Aggiungi: 2 riquadri, il nuovo IN CIMA', det.locator('.sw-pd').count()==2 and det.locator('.sw-pd').first.locator('[data-c=z]').input_value()=='')
    det.locator('.sw-pd').first.locator('input[data-q=p]').set_input_files({'name':'a.png','mimeType':'image/png','buffer':open('/tmp/f.png','rb').read()})
    pg.wait_for_function("document.querySelectorAll('#sw-pagine details[data-l=Bagni] .sw-pd-f.p.pieno').length==2",timeout=10000)
    v('foto prima caricata in foto-lavori/1/sito-pd-…', pg.evaluate('CARICATI.length==1 && /^1\\/sito-pd-/.test(CARICATI[0])'))
    pg.click('#sw-vedi'); pg.wait_for_timeout(500)
    msg=pg.locator('#sw-msg').inner_text(); v('manca la foto di dopo: si dice ('+msg+')', 'manca la foto di dopo' in msg)
    det.locator('.sw-pd').first.locator('input[data-q=d]').set_input_files({'name':'b.png','mimeType':'image/png','buffer':open('/tmp/f.png','rb').read()})
    pg.wait_for_function("CARICATI.length==2",timeout=10000); pg.wait_for_timeout(300)
    pg.click('#sw-vedi'); pg.wait_for_timeout(500)
    msg=pg.locator('#sw-msg').inner_text(); v('manca la zona: si dice ('+msg+')', 'scrivi dove' in msg)
    det.locator('.sw-pd').first.locator('[data-c=z]').fill('Contigliano')
    det.locator('.sw-pd').first.locator('[data-c=e]').fill('Muro scrostato')
    # tolgo il vecchio (Cittaducale)
    det.locator('.sw-pd-togli').nth(1).click()
    pg.click('#sw-vedi'); pg.wait_for_timeout(800)
    pd=pg.evaluate('LAST && LAST.pagine && LAST.pagine.Bagni && LAST.pagine.Bagni.pd')
    v('salvato 1 prima/dopo Contigliano con le 2 foto nuove', pd and len(pd)==1 and pd[0]['z']=='Contigliano' and pd[0]['e']=='Muro scrostato' and 'sito-pd-' in pd[0]['p'] and 'sito-pd-' in pd[0]['d'])
    v('niente campi «_p/_d» nel salvato', pd and set(pd[0].keys())=={'p','d','z','e','a'})
    v('foto vecchie /img/ non toccate dal deposito; nuove tenute', pg.evaluate('TOLTI.length')==0)
    # cambio la foto di prima: la vecchia caricata va tolta al salvataggio
    det.locator('.sw-pd').first.locator('input[data-q=p]').set_input_files({'name':'c.png','mimeType':'image/png','buffer':open('/tmp/f.png','rb').read()})
    pg.wait_for_function("CARICATI.length==3",timeout=10000); pg.wait_for_timeout(300)
    pg.click('#sw-vedi'); pg.wait_for_timeout(800)
    v('foto sostituita: la vecchia tolta dal deposito', pg.evaluate('TOLTI.length==1 && TOLTI[0]==CARICATI[0]'))
    for _ in range(5): det.locator('.sw-pd-add').click()
    v('a 6 prima/dopo il pulsante Aggiungi non c\'è più', det.locator('.sw-pd').count()==6 and det.locator('.sw-pd-add').count()==0)
    v('nessun errore JavaScript '+str(err), not err)
    b.close()
print(ok,'ok',ko,'rotti')
