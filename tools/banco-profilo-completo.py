#!/usr/bin/env python3
# =====================================================================
# Banco «completa il profilo» — 13 dic 2026 (pagina «Compila il tuo profilo»)
# Prova nel browser vero (Playwright) i due file:
#   js/completa-profilo.js   (pagina «Compila il tuo profilo» all'ingresso del pannello)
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
    s['soglia'] = 6
    s['sbloccato'] = k.get('sbloccato') or s['fatte'] >= 6 or s['esente'] or bool(s['grazia_fino'])  # come in profilo_stato()
    return s

TUTTO = dict(piva=True, foto=True, foto_n=3, logo=True, descrizione=True, descrizione_n=200, telefono=True, citta=True, mestiere=True)

FINTO = r'''
window.__stato = %s; window.__scritte = []; window.__upload = 0; window.__sezione = null; window.__esci = 0; window.__richieste = %d;
function builder(t, n){ var b={}; ['select','eq','neq','order','limit','in','is','not','maybeSingle','single'].forEach(function(m){b[m]=function(){return b;};});
  b.then=function(ok,ko){return Promise.resolve({data:[{id:1}],error:null,count:n||0}).then(ok,ko);}; return b; }
function query(t){ var q=builder(t, t==='preventivi_safe'? window.__richieste : 0);
  ['insert','update','upsert','delete'].forEach(function(m){ q[m]=function(v){ window.__scritte.push(m+':'+t+':'+JSON.stringify(v||{})); return builder(t); }; }); return q; }
window.__client = { from: query,
  rpc: function(n){ return Promise.resolve({data: n==='profilo_mio'? JSON.parse(JSON.stringify(window.__stato)) : null, error:null}); },
  auth: { getUser: function(){return Promise.resolve({data:{user:{id:'u1'}}});},
          getSession: function(){return Promise.resolve({data:{session:{access_token:'t'}}});} },
  storage: { from: function(){ return { upload: function(){ window.__upload++; return Promise.resolve({data:{},error:null}); },
                                        getPublicUrl: function(p){ return {data:{publicUrl:'https://x/'+p}}; } }; } } };
window.supabase = { createClient: function(){ return window.__client; } };
window.tiAvviso = function(t){ window.__avvisi = (window.__avvisi||[]).concat([t]); return Promise.resolve(); };
'''

PANNELLO = '''<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>
<div id="dash-hero">pannello</div>
<script>%s; const sb = window.__client; let impresaCorrente = {id: 7, user_id:'u1', nome:'Edil Prova', citta:'Rieti', mestiere:'Muratore', telefono:'', descrizione:''};
function showSectionById(id){ window.__sezione = id; } function doLogout(){ window.__esci++; }
async function caricaLogoImpresa(ev){ window.__scritte.push('logo:'+ev.target.files[0].name); }
window.preparaFileUpload = async function(f){ return {file:f}; };</script>
<script>%s</script></body></html>'''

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

        NUOVA = dict(citta=True, mestiere=True)
        # ---------- 1. impresa nuova: solo il profilo, Accedi spento ----------
        pg = pagina(PANNELLO % (FINTO % (json.dumps(stato(**NUOVA)), 2), fascia), 'p1.html')
        pg.wait_for_timeout(700)
        ok(pg.query_selector('#tpi') is not None, 'nuova: compare la pagina «Compila il tuo profilo»')
        t = pg.inner_text('#tpi') if pg.query_selector('#tpi') else ''
        ok('Compila le caselle rosse' in t and '%' not in t, 'nuova: niente percentuali, solo «Compila le caselle rosse»')
        ok(not pg.eval_on_selector('.tpi-accedi', 'e=>e.classList.contains("on")'), 'nuova: «Accedi al sito» spento')
        pg.click('.tpi-accedi', force=True); pg.wait_for_timeout(150)
        ok(pg.query_selector('#tpi') is not None, 'Accedi spento: non si entra')
        ok('Hai 2 richieste di clienti' in t, 'le richieste dei clienti si vedono')
        pg.click('[data-tpi="richieste"]'); pg.wait_for_timeout(150)
        ok(pg.query_selector('#tpi') is None and pg.evaluate('window.__sezione') == 'preventivi', '«Leggile» apre le richieste')
        ok(pg.query_selector('#tpi-torna') is not None, 'dalle richieste si torna al profilo')
        pg.click('#tpi-torna'); pg.wait_for_timeout(150)
        ok(pg.query_selector('#tpi') is not None, '«Torna a compilare» riapre la pagina')
        # telefono
        pg.fill('#tpi-tel', '123'); pg.dispatch_event('#tpi-tel', 'change'); pg.wait_for_timeout(150)
        ok(not any('telefono' in x for x in pg.evaluate('window.__scritte')), 'telefono sbagliato: non si salva')
        pg.fill('#tpi-tel', '333 123 4567'); pg.dispatch_event('#tpi-tel', 'change'); pg.wait_for_timeout(200)
        ok(any(x.startswith('update:imprese') and 'telefono' in x for x in pg.evaluate('window.__scritte')), 'telefono giusto: salvato')
        # partita IVA
        pg.fill('#tpi-piva', '1234567890'); pg.dispatch_event('#tpi-piva', 'change'); pg.wait_for_timeout(150)
        ok(not any('partita_iva' in x for x in pg.evaluate('window.__scritte')), 'P.IVA da 10 cifre: non si salva')
        pg.fill('#tpi-piva', '01234567890'); pg.dispatch_event('#tpi-piva', 'change'); pg.wait_for_timeout(200)
        ok(any('partita_iva' in x for x in pg.evaluate('window.__scritte')), 'P.IVA da 11 cifre: salvata')
        # descrizione
        pg.fill('#tpi-descr', 'corta'); pg.click('[data-tpi="salva-descr"]'); pg.wait_for_timeout(150)
        ok(not any('descrizione' in x for x in pg.evaluate('window.__scritte')), 'descrizione corta: non si salva')
        pg.fill('#tpi-descr', 'x' * 160); pg.click('[data-tpi="salva-descr"]'); pg.wait_for_timeout(200)
        ok(any('descrizione' in x for x in pg.evaluate('window.__scritte')), 'descrizione lunga: salvata')
        # foto e logo
        pg.set_input_files('input[data-tpi="foto"]', files=[{'name': 'a.jpg', 'mimeType': 'image/jpeg', 'buffer': b'x'}, {'name': 'b.jpg', 'mimeType': 'image/jpeg', 'buffer': b'y'}])
        pg.wait_for_timeout(300)
        ok(pg.evaluate('window.__upload') == 2 and sum(1 for x in pg.evaluate('window.__scritte') if x.startswith('insert:lavori_foto')) == 2, 'due foto: caricate e salvate in Galleria')
        pg.set_input_files('input[data-tpi="logo"]', files=[{'name': 'logo.png', 'mimeType': 'image/png', 'buffer': b'z'}]); pg.wait_for_timeout(200)
        ok('logo:logo.png' in pg.evaluate('window.__scritte'), 'il logo passa dal caricamento del pannello')
        # 6 su 7 → Accedi verde, si entra
        pg.evaluate('s=>{window.__stato=s}', stato(citta=True, mestiere=True, telefono=True, piva=True, logo=True, descrizione=True, soglia=6, sbloccato=True))
        pg.evaluate('window.tiProfiloAggiorna()'); pg.wait_for_timeout(250)
        ok(pg.eval_on_selector('.tpi-accedi', 'e=>e.classList.contains("on")'), '6 su 7: «Accedi al sito» verde')
        pg.click('.tpi-accedi', force=True); pg.wait_for_timeout(150)
        ok(pg.query_selector('#tpi') is None, '6 su 7: Accedi apre il sito')
        pg.close()

        # ---------- 2. Esci ----------
        pg = pagina(PANNELLO % (FINTO % (json.dumps(stato(**NUOVA)), 0), fascia), 'p2.html'); pg.wait_for_timeout(600)
        ok('richieste' not in pg.inner_text('#tpi'), 'senza richieste: la riga non c\'è')
        pg.click('[data-tpi="esci"]')
        ok(pg.evaluate('window.__esci') == 1, '«Esci» funziona')
        pg.close()

        # ---------- 3. chi non vede mai la pagina ----------
        for nome, st in (('già iscritta / sbloccata', stato(sbloccato=True)), ('esente', stato(esente=True)), ('100%', stato(**TUTTO)),
                         ('6 su 7', stato(citta=True, mestiere=True, telefono=True, piva=True, logo=True, descrizione=True, sbloccato=True))):
            st['sbloccato'] = True
            pg = pagina(PANNELLO % (FINTO % (json.dumps(st), 0), fascia), 'p3.html'); pg.wait_for_timeout(700)
            ok(pg.query_selector('#tpi') is None, 'nessuna pagina del profilo: ' + nome)
            pg.close()

        # ---------- 6. gestionale: si guarda, non si scrive ----------
        pg = pagina(GESTIONALE % (FINTO % (json.dumps(stato(citta=True)), 0), gest), 'g1.html')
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
        ok(any(x.startswith('insert:gest_lavori') for x in pg.evaluate('window.__scritte')), 'gestionale aperto: la scrittura arriva')
        ok(pg.query_selector('#tpg-striscia') is None, 'gestionale aperto: la striscia sparisce')
        pg.close()

        # ---------- 7. gestionale: chi non si chiude mai ----------
        for nome, s in (('100%', stato(**TUTTO)), ('esente', stato(esente=True)), ('grazia', stato(grazia_fino='2026-12-27T10:00:00+00:00')),
                        ('scheda spenta', stato(vetrina_spenta=True))):
            pg = pagina(GESTIONALE % (FINTO % (json.dumps(s), 0), gest), 'g7.html')
            pg.wait_for_timeout(700)
            ok(not pg.evaluate('window.tpgChiuso()'), 'gestionale mai chiuso: ' + nome)
            pg.evaluate("sb.from('gest_lavori').insert({a:1})")
            ok(any(x.startswith('insert:gest_lavori') for x in pg.evaluate('window.__scritte')), 'gestionale scrive: ' + nome)
            pg.close()
        br.close()
    return rossi

SABOTAGGI = [
    ('fascia', 'Accedi sempre acceso', r"if \(_stato && _stato\.sbloccato\) chiudi\(false\);", 'chiudi(false);'),
    ('fascia', 'pagina anche a chi è sbloccato', r"if \(!s \|\| s\.sbloccato\) return;", 'if (!s) return;'),
    ('fascia', 'pagina mai', r"if \(!s \|\| s\.sbloccato\) return;", 'return;'),
    ('fascia', 'conta sbagliata', r"return Math\.max\(0, n - \(7 - soglia\)\);", 'return n;'),
    ('fascia', 'richieste nascoste', r"_richieste = \(r && r\.count\) \|\| 0;", '_richieste = 0;'),
    ('fascia', 'telefono senza controllo', r"if \(!telOk\(t\.value\)\) \{", 'if (false) {'),
    ('fascia', 'P.IVA senza controllo', r"if \(p\.length !== 11 \|\| /\^0\+\$/\.test\(p\)\) \{", 'if (false) {'),
    ('fascia', 'descrizione corta salvata', r"if \(t\.length < DESCR_MIN\) \{", 'if (false) {'),
    ('fascia', 'foto non salvate in Galleria', r"var ins = await c\.from\('lavori_foto'\)\.insert", "var ins = await c.from('lavori_foto').select"),
    ('fascia', 'Esci rotto', r"if \(typeof window\.doLogout === 'function'\) window\.doLogout\(\);", ''),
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
