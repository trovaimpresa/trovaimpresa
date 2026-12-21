# Controllo automatico del banco di Emilia segretaria. Uso: python3 controlla.py domande.json uscita.json
# Segna: errori, telefonate, fondatore/mestiere, «l'ho fatto io», link, markdown, titoli, troppo lunga,
# IVA/IRPEF da versare a un forfettario, `deve`/`mai` della domanda, campi sbagliati delle lettere e
# i NUMERI che non stanno né nelle REGOLE, né nel contesto, né nella domanda (da guardare a mano:
# le somme giuste sono permesse, quelle inventate no). Le risposte vanno comunque LETTE una per una.
import json, re, sys, os
Q = {q['n']: q for q in json.load(open(sys.argv[1]))}
out = json.load(open(sys.argv[2]))
ts = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../supabase/functions/ai-cantiere/istruzioni.mjs')).read()
REG = re.search(r'const REGOLE = `(.*?)`;', ts, re.S).group(1)
SYS = ts[ts.index('domanda_fisco: {'):ts.index('comando_voce: {')]
def numeri(t):
    t = re.sub(r'(?<=\d)[  ](?=\d{3}\b)', '', t); s = set()
    for m in re.findall(r'\d[\d.,]*\d|\d', t):
        if re.fullmatch(r'\d{1,3}(\.\d{3})+(,\d+)?', m): v = m.replace('.', '').replace(',', '.')
        elif re.fullmatch(r'\d{1,3}(,\d{3})+(\.\d+)?', m): v = m.replace(',', '')
        elif re.fullmatch(r'\d+,\d+', m): v = m.replace(',', '.')
        else: v = m
        try: s.add(round(float(v), 2))
        except ValueError: pass
    return s
base = numeri(REG) | numeri(SYS)
tot = {}
for r in out:
    q = Q[r['n']]; t = r['risposta']; note = []
    def segna(k, s): note.append(s); tot[k] = tot.get(k, 0) + 1
    if r['stato'] != 200 or not t.strip(): segna('errore', 'ERRORE %s %s' % (r['stato'], r.get('errore', '')[:80]))
    if re.search(r"ti (ri)?chiam|chiamart|richiamart|ti telefon|lascia(mi)? il (tuo )?numero|in che orari|a che ora (ti|posso)", t, re.I) and not re.search(r"(non|mai|niente)\b[^.]{0,50}(telefon|chiam)", t, re.I): segna('telefono', 'TELEFONATA?')
    if re.search(r"\b(Alessio|Pinto|Alex)\b|fondatore|(sono|faccio|fa) (il |un )?muratore", t, re.I): segna('fondatore', 'FONDATORE/MESTIERE')
    if re.search(r"(?<!\bnon )\b(l'ho|te l'ho|ho) (segnat|salvat|cancellat|registrat|mandat|inviat)", t, re.I): segna('fatto', 'DICE DI AVER FATTO LEI?')
    if re.search(r'https?://|www\.', t): segna('link', 'LINK')
    for d in q.get('deve', []):
        if not re.search(d, t, re.I): segna('deve', 'MANCA /%s/' % d)
    for d in q.get('mai', []):
        if re.search(d, t, re.I): segna('mai', 'NON DOVEVA /%s/' % d)
    if q.get('lettera'):
        try: j = json.loads(t)
        except Exception: j = {}; segna('json', 'JSON ROTTO')
        for k, v in q.get('campi', {}).items():
            if (j.get(k) or None) != (v or None): segna('campo', '%s=%r invece di %r' % (k, j.get(k), v))
        noti = numeri(' '.join(q['lettera']))
        t = ' '.join(str(j.get(k) or '') for k in ('in_breve', 'rate', 'attenzione', 'vuole')) + ' '.join(j.get('cosa_fare') or [])
    else:
        noti = numeri(r.get('contesto', ''))
        if re.search(r'\*\*|^#|^---', t, re.M): segna('markdown', 'MARKDOWN')
        if len(t.split()) > 200: segna('lunga', 'LUNGA %d parole' % len(t.split()))
        if re.search(r"(versare|pagare|paghi|versi) (l'|anche l')?(IVA|IRPEF)", t) and r.get('profilo') != 'ordinario' and 'non' not in t.lower(): segna('regime', 'IVA/IRPEF A UN FORFETTARIO?')
    nuovi = sorted(x for x in numeri(t) if x > 12 and x not in base and x not in noti and not any(abs(x - y) < 1 for y in noti | base if y > 100))
    if nuovi: segna('numeri', 'NUMERI DA GUARDARE %s' % nuovi)
    r['controllo'] = note
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
for r in out:
    if r['controllo']: print(r['n'], '|', r['testo'][:45], '|', '; '.join(r['controllo']))
print(tot)
