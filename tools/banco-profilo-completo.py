#!/usr/bin/env python3
# =====================================================================
# Banco «completa il profilo» — 13 dic 2026
# Prova nel browser vero (Playwright) i due file:
#   js/completa-profilo.js   (fascia blu + lucchetti dei pannelli)
#   js/profilo-gestionale.js (gestionale: si guarda, non si scrive)
# con un finto Supabase. Uso:
#   python3 tools/banco-profilo-completo.py            → deve dire 0 rossi
#   python3 tools/banco-profilo-completo.py --sabotaggi → ogni sabotaggio
#       deve essere ACCUSATO (almeno un rosso), se no il banco non vale.
# =====================================================================
import os, re, sys, json, tempfile
from playwright.sync_api import sync_playwright

QUI = os.path.dirname(os.path.abspath(__file__))
SITO = os.path.dirname(QUI)
FASCIA = open(os.path.join(SITO, 'js/completa-profilo.js'), encoding='utf-8').read()
GEST = open(os.path.join(SITO, 'js/profilo-gestionale.js'), encoding='utf-8').read()

def stato(**k):
    s = dict(piva=False, foto=False, foto_n=0, logo=False, descrizione=False, descrizione_n=0,
             telefono=False, citta=False, mestiere=False, piva_testo='', esente=False,
             grazia_fino=None, vetrina_spenta=False, tipo='impresa', totale=7)
    s.update(k)
    s['fatte'] = sum(1 for x in ('piva', 'foto', 'logo', 'descrizione', 'telefono', 'citta', 'mestiere') if s[x])
    s['completo'] = s['fatte'] == 7
    s['sbloccato'] = s['completo'] or s['esente'] or bool(s['grazia_fino'])
    return s

TUTTO = dict(piva=True, foto=True, foto_n=3, logo=True, descrizione=True, descrizione_n=200, telefono=True, citta=True, mestiere=True)

FINTO = r'''
window.__stato = %s; window.__scritte = []; window.__upload = 0;
function builder(t){ var b={}; ['select','eq','neq','order','limit','in','is','not','maybeSingle','single'].forEach(function(m){b[m]=function(){return b;};});
  b.then=function(ok,ko){return Promise.resolve({data:[{id:1}],error:null}).then(ok,ko);}; return b; }
function query(t){ var q=builder(t);
  ['insert','update','upsert','delete'].forEach(function(m){ q[m]=function(){ window.__scritte.push(m+':'+t); return builder(t); }; }); return q; }
window.__client = { from: query,
  rpc: function(n){ return Promise.resolve({data: n==='profilo_mio'? JSON.parse(JSON.stringify(window.__stato)) : null, error:null}); },
  auth: { getUser: function(){return Promise.resolve({data:{user:{id:'u1'}}});},
          getSession: function(){return Promise.resolve({data:{session:{access_token:'t'}}});} },
  storage: { from: function(){ return { upload: function(){ window.__upload++; return Promise.resolve({data:{},error:null}); } }; } } };
window.supabase = { createClient: function(){ return window.__client; } };
window.tiAvviso = function(t){ window.__avvisi = (window.__avvisi||[]).concat([t]); return Promise.resolve(); };
'''

PANNELLO = '''<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>
<div id="dash-hero">copertina</div>
<div class="dash-quick-card" data-card-id="pubblicita" onclick="window.__clic='pub'">Pubblicità</div>
<div class="dash-quick-card" data-card-id="subappalto"><a id="sub-a" href="#sub" onclick="window.__clic='sub';return false">Subappalti</a></div>
<div id="forum-card"><button id="forum-b" onclick="window.__clic='forum'">Forum</button></div>
<div id="ho-sito"><button id="crea" onclick="window.__clic='crea'">Crea sito</button><button id="sw-vt-modifica" onclick="window.__clic='modifica'">Modifica</button></div>
<div data-card-id="le-mie-inserzioni" id="ins" onclick="window.__clic='ins'">Le tue inserzioni</div>
<script>setTimeout(function(){var d=document.createElement('div');d.id='ho-pub';d.textContent='Pubblicità (arriva dopo)';document.body.appendChild(d);},1200);</script>
<script>%s</script><script>%s</script></body></html>'''

GESTIONALE = '''<!DOCTYPE html><html><head><meta charset="utf-8"></head><body><main>gestionale</main>
<script>%s; var sb = window.__client;</script><script>%s</script></body></html>'''

def gira(fascia, gest, mostra=True):
    rossi = []
    def ok(cond, nome):
        if not cond: rossi.append(nome)
        if mostra: print(('  ✓ ' if cond else '  ✗ ROSSO ') + nome)
    with sync_playwright() as p:
        br = p.chromium.launch()
        d = tempfile.mkdtemp()
        def pagina(html, nome):
            f = os.path.join(d, nome); open(f, 'w', encoding='utf-8').write(html)
            pg = br.new_page(); pg.goto('file://' + f); return pg

        # ---------- 1. impresa nuova: 1 su 7, tutto chiuso ----------
        pg = pagina(PANNELLO % (FINTO % json.dumps(stato(citta=True)), fascia), 'p1.html')
        pg.wait_for_timeout(700)
        t = pg.inner_text('#ti-completa') if pg.query_selector('#ti-completa') else ''
        ok('14%' in t, 'fascia: 1 voce su 7 = 14%')
        ok('Partita IVA' in t and 'Logo' in t and 'Città' not in t, 'fascia: pastiglie di cosa manca (non le fatte)')
        for sel in ('[data-card-id="pubblicita"]', '[data-card-id="subappalto"]', '#forum-card', '#ho-sito'):
            ok(pg.eval_on_selector(sel, 'e=>e.classList.contains("tpc-chiuso")'), 'chiuso: ' + sel)
        ok(not pg.eval_on_selector('#ins', 'e=>e.classList.contains("tpc-chiuso")'), 'le tue inserzioni restano aperte')
        for sel, nome in (('[data-card-id="pubblicita"]', 'pub'), ('#sub-a', 'sub'), ('#forum-b', 'forum'), ('#crea', 'crea')):
            pg.evaluate('window.__clic=null'); pg.click(sel, force=True)
            ok(pg.evaluate('window.__clic') is None, 'il clic non passa: ' + nome)
        pg.evaluate('window.__clic=null'); pg.click('#sw-vt-modifica', force=True)
        ok(pg.evaluate('window.__clic') == 'modifica', 'un sito già online si modifica sempre')
        pg.wait_for_timeout(3200)
        ok(pg.eval_on_selector('#ho-pub', 'e=>e.classList.contains("tpc-chiuso")'), 'chiuso anche il riquadro che arriva dopo (#ho-pub)')
        ok('ti mancano 6 cose' in (pg.get_attribute('#forum-card', 'data-tpc') or ''), 'il lucchetto dice quante cose mancano')

        # ---------- 2. diventa completo: si apre da solo, verde ----------
        pg.evaluate('s=>{window.__stato=s}', stato(**TUTTO))
        pg.evaluate('window.tiProfiloAggiorna()'); pg.wait_for_timeout(400)
        ok(pg.eval_on_selector_all('.tpc-chiuso', 'l=>l.length') == 0, 'al 100% nessun lucchetto resta (senza ricaricare)')
        ok(pg.eval_on_selector('#ti-completa', 'e=>e.classList.contains("tpc-verde")'), 'al 100% la fascia diventa verde')
        pg.evaluate('window.__clic=null'); pg.click('#forum-b')
        ok(pg.evaluate('window.__clic') == 'forum', 'al 100% il Forum si apre al clic')
        pg.close()

        # ---------- 3. il verde si vede una volta sola ----------
        pg = pagina(PANNELLO % (FINTO % json.dumps(stato(**TUTTO)), fascia), 'p3.html')
        pg.evaluate("localStorage.setItem('tpc_verde_u1','1')"); pg.reload(); pg.wait_for_timeout(600)
        ok(pg.query_selector('#ti-completa') is None, 'già visto il verde: la fascia non torna')
        pg.close()

        # ---------- 4. esente (fondatore / PROVA) e grazia: niente lucchetti ----------
        for nome, s in (('esente', stato(esente=True)), ('grazia', stato(grazia_fino='2026-12-27T10:00:00+00:00'))):
            pg = pagina(PANNELLO % (FINTO % json.dumps(s), fascia), 'p4%s.html' % nome)
            pg.wait_for_timeout(600)
            ok(pg.eval_on_selector_all('.tpc-chiuso', 'l=>l.length') == 0, nome + ': nessun lucchetto')
            if nome == 'grazia':
                ok('27/12' in pg.inner_text('#ti-completa'), 'grazia: la fascia dice fino a quando')
            pg.close()

        # ---------- 5. descrizione scritta: si salva e la fascia si aggiorna ----------
        pg = pagina(PANNELLO % (FINTO % json.dumps(stato(citta=True)), fascia), 'p5.html')
        pg.wait_for_timeout(600)
        pg.click('.tpc-em'); pg.wait_for_timeout(200)
        ok(pg.query_selector('#tpc-descr textarea') is not None, 'la pastiglia lilla apre la descrizione')
        pg.fill('#tpc-d-testo', 'corta'); pg.click('.tpc-d-salva')
        ok('almeno 150' in pg.inner_text('#tpc-descr'), 'descrizione corta: non salva e lo dice')
        ok('update:imprese' not in pg.evaluate('window.__scritte'), 'descrizione corta: nessuna scrittura')
        pg.fill('#tpc-d-testo', 'x' * 160); pg.click('.tpc-d-salva'); pg.wait_for_timeout(200)
        ok('update:imprese' in pg.evaluate('window.__scritte'), 'descrizione lunga: salvata')
        pg.close()

        # ---------- 6. gestionale: si guarda, non si scrive ----------
        pg = pagina(GESTIONALE % (FINTO % json.dumps(stato(citta=True)), gest), 'g1.html')
        pg.wait_for_timeout(900)
        ok(pg.evaluate('window.tpgChiuso()'), 'gestionale: profilo incompleto = chiuso')
        r = pg.evaluate('''async()=>{ var a = await sb.from('gest_lavori').select('id').eq('x',1);
            var b = await sb.from('gest_lavori').insert({a:1}).select('id');
            var c = await sb.storage.from('x').upload('a', 'b');
            return [!!(a&&a.data), b&&b.error&&b.error.code, c&&c.error&&!!c.error.message]; }''')
        ok(r[0] is True, 'gestionale chiuso: le letture funzionano (si guarda)')
        ok(r[1] == 'PROFILO_INCOMPLETO', 'gestionale chiuso: la scrittura è fermata')
        ok(r[2] is True, 'gestionale chiuso: il caricamento file è fermato')
        ok(pg.evaluate('window.__scritte.length') == 0 and pg.evaluate('window.__upload') == 0, 'gestionale chiuso: niente arriva al database')
        ok(pg.query_selector('#tpg-striscia') is not None, 'gestionale chiuso: la striscia lilla c\'è')
        ok(len(pg.evaluate('window.__avvisi||[]')) >= 1, 'gestionale chiuso: esce l\'avviso')
        # diventa completo → si apre da solo
        pg.evaluate('s=>{window.__stato=s}', stato(**TUTTO)); pg.evaluate('window.tpgAggiorna()'); pg.wait_for_timeout(300)
        ok(not pg.evaluate('window.tpgChiuso()'), 'gestionale: al 100% si apre senza ricaricare')
        pg.evaluate("sb.from('gest_lavori').insert({a:1})")
        ok('insert:gest_lavori' in pg.evaluate('window.__scritte'), 'gestionale aperto: la scrittura arriva')
        ok(pg.query_selector('#tpg-striscia') is None, 'gestionale aperto: la striscia sparisce')
        pg.close()

        # ---------- 7. gestionale: chi non si chiude mai ----------
        for nome, s in (('100%', stato(**TUTTO)), ('esente', stato(esente=True)), ('grazia', stato(grazia_fino='2026-12-27T10:00:00+00:00')),
                        ('scheda spenta', stato(vetrina_spenta=True))):
            pg = pagina(GESTIONALE % (FINTO % json.dumps(s), gest), 'g7.html')
            pg.wait_for_timeout(700)
            ok(not pg.evaluate('window.tpgChiuso()'), 'gestionale mai chiuso: ' + nome)
            pg.evaluate("sb.from('gest_lavori').insert({a:1})")
            ok('insert:gest_lavori' in pg.evaluate('window.__scritte'), 'gestionale scrive: ' + nome)
            pg.close()
        br.close()
    return rossi

SABOTAGGI = [
    ('fascia', 'lucchetti anche al 100%', r'var chiudi = !s\.sbloccato;', 'var chiudi = true;'),
    ('fascia', 'lucchetti mai', r'var chiudi = !s\.sbloccato;', 'var chiudi = false;'),
    ('fascia', 'il clic passa', r"e\.preventDefault\(\); e\.stopPropagation\(\); e\.stopImmediatePropagation\(\);", ''),
    ('fascia', 'conta anche le non fatte', r"if \(s && s\[v\.k\] === true\) fatte\+\+;", 'if (true) fatte++;'),
    ('fascia', 'niente ricontrollo dei lucchetti', r'if \(chiudi\) _lucchi = setInterval', 'if (false) _lucchi = setInterval'),
    ('fascia', 'il sito online si chiude', r"var SEMPRE_APERTI = '[^']*';", "var SEMPRE_APERTI = '#niente';"),
    ('fascia', 'salva anche corta', r'if \(testo\.length < DESCR_MIN\) \{', 'if (false) {'),
    ('fascia', 'verde ogni volta', r"if \(verdeVista\) \{", 'if (false) {'),
    ('gest', 'chiude anche lo sbloccato', r'return s\.sbloccato !== true;', 'return true;'),
    ('gest', 'scheda spenta chiusa', r'if \(s\.vetrina_spenta === true\) return false;', ''),
    ('gest', 'scrittura non fermata', r"if \(chiuso\) \{ avvisa\(\); return bloccato\(\); \}", ''),
    ('gest', 'file non fermati', r"if \(chiuso\) \{ avvisa\(\); return Promise\.resolve\(\{ data: null, error: \{ message: MSG \} \}\); \}", ''),
    ('gest', 'blocca anche le letture', r"var SCRIVE = \['insert', 'update', 'upsert', 'delete'\];", "var SCRIVE = ['insert','update','upsert','delete','select'];"),
]

if __name__ == '__main__':
    if '--sabotaggi' not in sys.argv:
        rossi = gira(FASCIA, GEST)
        print('\n' + ('TUTTO VERDE' if not rossi else '%d ROSSI' % len(rossi)))
        sys.exit(1 if rossi else 0)
    muti = 0
    for dove, nome, da, a in SABOTAGGI:
        src = FASCIA if dove == 'fascia' else GEST
        n = len(re.findall(da, src))
        if n != 1:
            print('  ! ancora del sabotaggio non unica (%d): %s' % (n, nome)); muti += 1; continue
        rotto = re.sub(da, lambda m: a, src)
        try:
            rossi = gira(rotto if dove == 'fascia' else FASCIA, rotto if dove == 'gest' else GEST, mostra=False)
        except Exception as e:
            rossi = ['si rompe: ' + str(e).splitlines()[0][:80]]
        print(('  ✓ accusato (%d rossi): ' % len(rossi) if rossi else '  ✗ NON ACCUSATO: ') + nome)
        if not rossi: muti += 1
    print('\n' + ('TUTTI I SABOTAGGI ACCUSATI' if not muti else '%d SABOTAGGI NON ACCUSATI' % muti))
    sys.exit(1 if muti else 0)
