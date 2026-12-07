# tools/banco-sito-funzione5/banco.py — 7 dic 2026, Sito Star funzione 5
# Prova del pannello «Il tuo sito web» con un finto database che SEGNA tutto:
# foto caricate (con/senza Galleria), offerte, PDF (e file non PDF rifiutato),
# ordine, «Togli», Salva e file vecchi buttati dal deposito.
# Uso: python3 tools/banco-sito-funzione5/banco.py <cartella del sito>
import os, sys, mimetypes, urllib.parse, json, zlib, struct, tempfile
from playwright.sync_api import sync_playwright
RADICE = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '.')
FINTO = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pannello-finto.html')
TMP = tempfile.mkdtemp()
def png(w, h):
    raw = b''.join(b'\x00' + b'\x80\x40\x20' * w for _ in range(h))
    c = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + c(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + c(b'IDAT', zlib.compress(raw)) + c(b'IEND', b'')
open(TMP + '/foto1.png', 'wb').write(png(40, 30)); open(TMP + '/foto2.png', 'wb').write(png(30, 40))
open(TMP + '/listino_prezzi-2027.pdf', 'wb').write(b'%PDF-1.4\n%%EOF\n')
B = 'https://x.supabase.co/storage/v1/object/public/'
RIGA = {"id": "r1", "impresa_id": "i1", "piano": "star", "periodo": "mese", "stato": "attivo", "indirizzo": "rossi",
        "frase": "Ristrutturiamo casa tua nei tempi che diciamo.", "lavori": ["Bagni"], "colore": "blu",
        "foto": ["/img/sito-web/esempio/foto-1.svg", B + "foto-lavori/i1/sito-f-vecchia.jpg"],
        "offerte": [{"u": B + "foto-lavori/i1/sito-o-vecchia.jpg", "t": "Vecchia"}],
        "documenti": [{"u": B + "sito-documenti/i1/sito-d-vecchio.pdf", "n": "Vecchio", "kb": 10}],
        "contatti": {"whatsapp": {"on": True, "numero": "3331234567"}},
        "chi_siamo": "Ristrutturiamo case a Roma dal 2005, bagni e cucine chiavi in mano.", "aspetto": {}}
def servi(route):
    u = urllib.parse.urlparse(route.request.url)
    f = FINTO if u.path == '/__finto.html' else RADICE + urllib.parse.unquote(u.path)
    if not os.path.isfile(f): return route.fulfill(status=404, body='')
    route.fulfill(status=200, body=open(f, 'rb').read(), content_type=mimetypes.guess_type(f)[0] or 'application/octet-stream')
rotti = 0
def ok(c, t):
    global rotti
    print(('  ok  ' if c else '  ✗✗  ') + t)
    if not c: rotti += 1
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1440, 'height': 900})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.add_init_script('window.__RIGA=' + json.dumps(RIGA) + ';')
    pg.route('http://anteprima.test/**', servi)
    pg.route('https://**', lambda r: r.fulfill(status=404, body=''))
    pg.goto('http://anteprima.test/__finto.html'); pg.wait_for_timeout(1500)
    L = lambda: pg.evaluate('LOG')
    # FOTO: una con Galleria, una senza
    pg.set_input_files('#sw-fcar', TMP + '/foto1.png'); pg.wait_for_timeout(1200)
    pg.uncheck('#sw-fgal')
    pg.set_input_files('#sw-fcar', TMP + '/foto2.png'); pg.wait_for_timeout(1200)
    up = L()['up']
    ok(len(up) == 2 and 'sito-g-' in up[0]['p'] and 'sito-f-' in up[1]['p'], 'foto: con Galleria «sito-g-», senza «sito-f-»')
    ok(any(x['t'] == 'lavori_foto' for x in L()['ins']) and len([x for x in L()['ins'] if x['t'] == 'lavori_foto']) == 1, 'foto: una sola riga nuova in Galleria (lavori_foto)')
    n = pg.evaluate("document.querySelectorAll('#sw-fs .f').length")
    ok(n == 4, 'foto: nel sito ora sono 4 (' + str(n) + ')')
    ok(pg.evaluate("document.querySelector('#sw-fs .f .solo') !== null"), 'foto: etichetta «Solo nel sito»')
    ok(pg.evaluate("!document.querySelector('#sw-fs .f.su')"), 'foto: nessuna rimasta sbiadita (caricata)')
    # tolgo la vecchia «solo nel sito» (era la 4a: ultime caricate in cima)
    pg.evaluate("[].slice.call(document.querySelectorAll('#sw-fs .f')).forEach(function(d,k){ if(d.style.backgroundImage.indexOf('sito-f-vecchia')>=0) d.querySelector('[data-via]').click(); })")
    # OFFERTE: due immagini insieme
    pg.set_input_files('#sw-of-car', [TMP + '/foto1.png', TMP + '/foto2.png']); pg.wait_for_timeout(1500)
    ok(pg.evaluate("document.querySelectorAll('#sw-of .r').length") == 3, 'offerte: 2 nuove + 1 vecchia = 3')
    pg.fill('#sw-of-t0', 'Bagno nuovo in 10 giorni')
    # tolgo la vecchia offerta (ultima)
    pg.click('#sw-of .r:last-child [data-via]')
    # DOCUMENTI: un PDF e un file che non e' PDF
    pg.set_input_files('#sw-doc-car', [TMP + '/listino_prezzi-2027.pdf', TMP + '/foto1.png']); pg.wait_for_timeout(1500)
    msg = pg.evaluate("document.getElementById('sw-msg').textContent")
    ok('foto1.png' in msg and 'non è un PDF' in msg, 'documenti: il file non PDF viene rifiutato e detto (' + msg + ')')
    print('   [nomi doc]', pg.evaluate("[].map.call(document.querySelectorAll('#sw-doc input'),function(i){return i.value})"))
    ok(pg.evaluate("document.querySelector('#sw-doc-n0').value") == 'listino prezzi 2027', 'documenti: il nome viene dal nome del file')
    upd = [x for x in L()['up'] if x['b'] == 'sito-documenti']
    ok(len(upd) == 1 and upd[0]['tipo'] == 'application/pdf' and upd[0]['p'].startswith('i1/sito-d-'), 'documenti: PDF nella cartella sito-documenti/i1/')
    pg.click('#sw-doc .r:last-child [data-via]')   # tolgo il vecchio
    # SALVA
    pg.evaluate("document.getElementById('sw-attiva').click()"); pg.wait_for_timeout(1500)
    print('   [messaggio dopo salva]', pg.evaluate("document.getElementById('sw-msg').textContent"))
    d = L()['upd'] or {}
    ok(len(d.get('foto', [])) == 3 and not any('vecchia' in u for u in d['foto']), 'salva: 3 foto, la vecchia tolta')
    ok([o['t'] for o in d.get('offerte', [])][:1] == ['Bagno nuovo in 10 giorni'] and len(d['offerte']) == 2, 'salva: 2 offerte col titolo')
    ok(len(d.get('documenti', [])) == 1 and d['documenti'][0]['n'] == 'listino prezzi 2027' and d['documenti'][0]['kb'] >= 0, 'salva: 1 documento con nome e peso')
    ok(not any('blob:' in json.dumps(d) for _ in [0]), 'salva: nessun indirizzo «blob:» finito nel database')
    oup = [x['p'] for x in L()['up'] if 'sito-o-' in x['p']]
    ok(len(oup) == 2 and d['offerte'][0]['u'].endswith(oup[0]) and d['offerte'][1]['u'].endswith(oup[1]), 'ordine: la 1a locandina scelta resta la 1a')
    fup = [x['p'] for x in L()['up'] if '/sito-g-' in x['p'] or '/sito-f-' in x['p']]
    ok(d['foto'][0].endswith(fup[1]) and d['foto'][1].endswith(fup[0]), 'ordine: l\'ultima foto caricata sta in cima')
    via = L()['via']
    tutte = json.dumps(via)
    ok('sito-f-vecchia.jpg' in tutte and 'sito-o-vecchia.jpg' in tutte and 'sito-d-vecchio.pdf' in tutte, 'pulizia: buttati foto, offerta e PDF vecchi')
    ok('sito-g-' not in tutte, 'pulizia: le foto della Galleria non si buttano mai')
    nuove = [u['p'] for u in L()['up']]
    ok(not any(p_ in tutte for p_ in nuove), 'pulizia: i file nuovi usati restano')
    ok(not errs, 'nessun errore JavaScript ' + str(errs))
    print('\n%s' % ('ZERO difetti' if rotti == 0 else str(rotti) + ' difetti'))
    b.close()
