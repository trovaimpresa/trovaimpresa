# tools/banco-sito-veloce/banco.py — 12 dic 2026
# VELOCITA' DEL SITO STAR: prova che la pagina nuova
#   1. si disegna UGUALE a quella vecchia (stesso HTML in #sito),
#   2. non chiama piu' sito_pubblico (i dati li scrive il server),
#   3. si disegna PRIMA di scaricare supabase-js,
#   4. chiede subito la foto grande in cima (preload) e non la foto di «Chi siamo»,
#   5. manda ancora il modulo preventivo, anche se supabase-js arriva tardi,
#   6. senza i dati del server (vecchia strada) funziona come prima.
# La pagina VECCHIA (commit 760f52c, prima del lavoro) deve FALLIRE i punti 2-4: e' il sabotaggio.
# Uso:  python3 tools/banco-sito-veloce/banco.py      (serve Playwright e node)
import json, os, subprocess, sys, tempfile, time, glob, io
from playwright.sync_api import sync_playwright

QUI = os.path.dirname(os.path.abspath(__file__))
RAD = os.path.abspath(os.path.join(QUI, '..', '..'))
D = json.load(open(os.path.join(QUI, 'dati.json'), encoding='utf-8'))
USC = tempfile.mkdtemp()
subprocess.run(['node', os.path.join(QUI, 'fai-pagine.mjs'), USC], check=True)

# supabase-js vero (UMD) dal registro npm, una volta sola
UMD = glob.glob('/tmp/banco-veloce/package/dist/umd/supabase.js')
if not UMD:
    os.makedirs('/tmp/banco-veloce', exist_ok=True)
    subprocess.run('npm pack @supabase/supabase-js@2 --silent && tar xzf supabase-supabase-js-*.tgz', shell=True, cwd='/tmp/banco-veloce', check=True)
    UMD = glob.glob('/tmp/banco-veloce/package/dist/umd/supabase.js')
UMD = open(UMD[0], 'rb').read()

def jpg():
    from PIL import Image
    b = io.BytesIO(); Image.new('RGB', (40, 30), (120, 90, 60)).save(b, 'JPEG'); return b.getvalue()
JPG = jpg()

ok = ko = 0
def prova(nome, cond, atteso=True):
    global ok, ko
    if bool(cond) == atteso: ok += 1; print('  ✓ ' + nome)
    else: ko += 1; print('  ✗ ' + nome)

def apri(pw, html, larg=375, invia=False):
    """Apre la pagina con tutto finto. Ritorna (log richieste, misure)."""
    log = []
    br = pw.chromium.launch()
    pg = br.new_page(viewport={'width': larg, 'height': 740})
    pg.add_init_script("""
      window.__disegnato = null;
      var dsc = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
      Object.defineProperty(Element.prototype, 'innerHTML', { configurable: true, get: dsc.get,
        set: function (v) { dsc.set.call(this, v);
          if (this.id === 'sito' && window.__disegnato === null && this.children.length) window.__disegnato = performance.now(); } });
    """)
    t0 = [None]
    def via(route):
        r = route.request; u = r.url
        log.append((u, pg.evaluate('0') if False else time.time()))
        if u.startswith('https://www.provaveloce.it/'):
            p = u.split('provaveloce.it', 1)[1].split('?')[0].split('#')[0]
            if p == '/.netlify/images': return route.fulfill(status=200, content_type='image/jpeg', body=JPG)
            if p == '/': return route.fulfill(status=200, content_type='text/html; charset=utf-8', body=html)
            f = os.path.join(RAD, p.lstrip('/'))
            if os.path.isfile(f): return route.fulfill(status=200, path=f)
            return route.fulfill(status=404, body='')
        if 'cdn.jsdelivr.net/npm/@supabase/supabase-js' in u:
            return route.fulfill(status=200, content_type='application/javascript', body=UMD)
        if '/rest/v1/rpc/sito_pubblico' in u:
            return route.fulfill(status=200, content_type='application/json', body=json.dumps(D))
        if '/rest/v1/' in u:
            return route.fulfill(status=201, content_type='application/json', body='[]' if r.method != 'HEAD' else '')
        if '/auth/v1/' in u:
            return route.fulfill(status=200, content_type='application/json', body='{}')
        if '/storage/v1/' in u or '/.netlify/images' in u:
            return route.fulfill(status=200, content_type='image/jpeg', body=JPG)
        return route.abort()
    ordine = []
    pg.on('request', lambda r: ordine.append((r.url, pg.evaluate('performance.now()') if False else None)))
    # tempi presi dal browser (performance), non da python
    pg.route('**/*', via)
    pg.goto('https://www.provaveloce.it/')
    pg.wait_for_timeout(1500)
    m = pg.evaluate("""() => {
      const s = document.getElementById('sito'); const ch = s.querySelector('.foto-chi');
      const res = performance.getEntriesByType('resource').map(e => [e.name, e.startTime]);
      const pre = [...document.querySelectorAll('link[rel=preload][as=image]')].map(l => l.href);
      return { disegnato: window.__disegnato, res, pre, chiPrima: ch ? getComputedStyle(ch).backgroundImage : null,
               dati: !!window.__SITO_D, descr: s.textContent.includes('</script> dentro') };
    }""")
    pg.evaluate('window.scrollTo(0, document.body.scrollHeight)'); pg.wait_for_timeout(800)
    m['chiDopo'] = pg.evaluate("() => { const c=document.querySelector('.foto-chi'); return c ? getComputedStyle(c).backgroundImage : null }")
    m['html'] = pg.evaluate("""() => { const c = document.getElementById('sito').cloneNode(true);
      c.querySelectorAll('.foto-chi').forEach(x => { x.removeAttribute('style'); x.removeAttribute('data-sfondo'); });
      c.querySelectorAll('#top, #top .lato').forEach(x => { x.removeAttribute('style'); x.classList.remove('ha-foto'); });
      c.querySelectorAll('img[src*="/.netlify/images"]').forEach(x => {
        x.setAttribute('src', decodeURIComponent(new URL(x.src).searchParams.get('url'))); });
      return c.innerHTML; }""")
    m['cima'] = pg.evaluate("() => { const t=document.getElementById('top'); const l=t.querySelector('.lato'); return getComputedStyle(l||t).backgroundImage; }")
    m['fotoCima'] = [u for u in log_urls(log) if 'a1.jpg' in u and ('&w=900' in u or '&w=1600' in u or '/storage/v1/' in u)]  # la galleria (w=800) non conta
    m['errori'] = []
    if invia:
        pg.evaluate("(document.querySelector('#m-come [value=telefono]')||{click(){}}).click()"); pg.fill('#m-nome', 'Mario Prova'); pg.fill('#m-tel', '3331234567'); pg.fill('#m-email', 'mario@example.com')
        pg.fill('#m-citta', 'Rieti'); pg.fill('#m-desc', 'Rifare il bagno')
        if pg.locator('#m-lavoro').count():
            try: pg.select_option('#m-lavoro', index=1)
            except Exception: pass
        n0 = len([u for u, _ in log if '/rest/v1/preventivi' in u])
        pg.click('#m-invia'); pg.wait_for_timeout(2500)
        m['inviata'] = len([u for u, _ in log if '/rest/v1/preventivi' in u]) > n0
        m['esito'] = pg.evaluate("() => (document.getElementById('m-esito')||document.getElementById('preventivo')||{}).textContent")
    br.close()
    m['log'] = [u for u, _ in log]
    return m

def log_urls(log): return [u for u, _ in log]
def tempo(m, pezzo):
    t = [s for u, s in m['res'] if pezzo in u]
    return t[0] if t else None

with sync_playwright() as pw:
    V = open(os.path.join(USC, 'vecchia.html'), encoding='utf-8').read()
    N = open(os.path.join(USC, 'nuova.html'), encoding='utf-8').read()
    senza = N.split('<script>window.__SITO_D=')[0] + '</head>' + N.split('</head>', 1)[1] if '__SITO_D' in N else N

    for nome, html, nuova in (('NUOVA', N, True), ('VECCHIA (sabotaggio: deve fallire 2-4)', V, False)):
        print('\n== ' + nome)
        m = apri(pw, html, invia=True)
        if nuova: MN = m
        else: MV = m
        prova('si disegna', m['disegnato'] is not None)
        prova('testo con </script> e a capo strano: la pagina non si rompe', m['descr'])
        prova(('' if nuova else '[sabotaggio accusato] ') + '2. niente chiamata a sito_pubblico', not any('sito_pubblico' in u for u in m['log']), nuova)
        js, dis = tempo(m, 'supabase-js'), m['disegnato']
        prova(('' if nuova else '[sabotaggio accusato] ') + '3. disegnata prima di scaricare supabase-js', js is not None and dis is not None and dis < js, nuova)
        prova(('' if nuova else '[sabotaggio accusato] ') + '4a. foto in cima chiesta subito (preload)', len(m['pre']) == 2 and all('a1.jpg' in x for x in m['pre']), nuova)
        prova(('' if nuova else '[sabotaggio accusato] ') + '4d. telefono: foto in cima piccola (w=900), una volta sola',
              len(m['fotoCima']) == 1 and 'w%3D900' not in m['fotoCima'][0] and '&w=900' in m['fotoCima'][0], nuova)
        prova('4e. la foto in cima si vede (sfondo con a1.jpg)', 'a1.jpg' in (m['cima'] or ''))
        prova(('' if nuova else '[sabotaggio accusato] ') + '4b. foto di «Chi siamo» NON scaricata in cima', m['chiPrima'] in ('none', None) and tempo(m, 'a2.jpg') is None, nuova)
        prova('4c. foto di «Chi siamo» arriva scendendo', m['chiDopo'] and 'a2.jpg' in m['chiDopo'])
        prova('5. il modulo preventivo parte', m.get('inviata'))

    print('\n== CONFRONTI')
    prova('1. #sito uguale tra vecchia e nuova (telefono)', MN['html'] == MV['html'])
    if MN['html'] != MV['html']:
        import difflib
        for r in list(difflib.unified_diff(MV['html'].split('><'), MN['html'].split('><'), lineterm=''))[:20]: print('     ' + r[:160])
    a, b = apri(pw, N, larg=1440), apri(pw, V, larg=1440)
    prova('1b. #sito uguale tra vecchia e nuova (computer 1440)', a['html'] == b['html'])
    prova('1c. computer: foto in cima grande (w=1600), una volta sola', len(a['fotoCima']) == 1 and '&w=1600' in a['fotoCima'][0])
    prova('1d. computer: la foto in cima si vede', 'a1.jpg' in (a['cima'] or ''))
    import re
    fw = lambda t: (re.search(r'function fotoW\(u, w\) \{[\s\S]*?\n\s*\}', t) or [None])[0]
    a1, a2 = fw(open(os.path.join(RAD, 'sito.html'), encoding='utf-8').read()), fw(open(os.path.join(RAD, 'netlify/edge-functions/sito-host.js'), encoding='utf-8').read())
    prova('fotoW uguale in sito.html e sito-host.js', a1 and a2 and a1.split('\n')[1:] == a2.split('\n')[1:] and [x.strip() for x in a1.split('\n')] == [x.strip() for x in a2.split('\n')])
    s = apri(pw, senza, invia=True)
    prova('6a. senza dati del server: chiama sito_pubblico', any('sito_pubblico' in u for u in s['log']))
    prova('6b. senza dati del server: stessa pagina', s['html'] == MN['html'])
    prova('6c. senza dati del server: il modulo parte', s.get('inviata'))

print('\n%d ok, %d rotti' % (ok, ko))
sys.exit(1 if ko else 0)
