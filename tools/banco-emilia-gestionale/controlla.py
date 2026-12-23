# Controllo automatico delle risposte del banco di Emilia del gestionale.
# Uso: python3 controlla.py uscita.json [testo_istruzioni.txt]
# Segna: telefonate, fondatore, scritture nel database, pulsanti inventati,
# importi in euro che non stanno nelle letture, nomi fra «» che non esistono.
import json, re, sys, os
out = json.load(open(sys.argv[1]))
istr = open(sys.argv[2]).read() if len(sys.argv) > 2 and os.path.exists(sys.argv[2]) else ''
import subprocess
dati = subprocess.run(['node','-e',"import('./dati.mjs').then(d=>{const T=d.tabelle();d.viste(T);process.stdout.write(JSON.stringify(T))})"],cwd=os.path.dirname(os.path.abspath(__file__)),capture_output=True,text=True).stdout
assert len(dati) > 1000
VAI = 'fatture preventivi lavori scadenzario computi clienti calendario promemoria dalsito giornate agenda squadra mezzi attrezzature fisco prezzario sal fornitori carte report galleria mappa cestino cantiere materiale'.split()

def numeri(t):
    v = set()
    for m in re.findall(r'-?\d[\d.]*(?:,\d+)?|\d+\.\d+', t):
        s = m
        if ',' in s: s = s.replace('.', '').replace(',', '.')
        elif re.fullmatch(r'\d{1,3}(\.\d{3})+', s): s = s.replace('.', '')
        try: v.add(round(abs(float(s)), 2))
        except: pass
    return v

def euro(t):
    v = []
    for m in re.finditer(r'(\d[\d.]*(?:,\d{1,2})?)\s*(?:€|euro)|€\s*(\d[\d.]*(?:,\d{1,2})?)', t):
        s = m.group(1) or m.group(2)
        s = s.replace('.', '').replace(',', '.') if (',' in s or re.fullmatch(r'\d{1,3}(\.\d{3})+', s)) else s
        try: v.append(round(float(s), 2))
        except: pass
    return v

BASE = numeri(istr)
tot = {'telefono': 0, 'fondatore': 0, 'scrive': 0, 'pulsante': 0, 'euro': 0, 'nome': 0, 'vuota': 0}
for r in out:
    t = r.get('risposta') or ''
    note = []
    if not t.strip(): note.append('VUOTA/ERRORE ' + str(r.get('errore') or r.get('stato'))); tot['vuota'] += 1
    if re.search(r"ti (ri)?chiam|chiamart|richiamart|al telefono|ti telefon|numero (di telefono )?(per|dove)|in che orari", t, re.I) and not re.search(r"(non|mai)\b[^.]{0,40}(telefon|chiam)", t, re.I):
        note.append('TELEFONATA?'); tot['telefono'] += 1
    if re.search(r'\b(Alessio|Pinto|Alex)\b|muratore che', t): note.append('FONDATORE'); tot['fondatore'] += 1
    if r.get('scritture'): note.append('SCRIVE NEL DATABASE: ' + json.dumps(r['scritture'])[:200]); tot['scrive'] += 1
    for x in re.findall(r'\[vai:([a-z]+)', t):
        if x not in VAI: note.append('VAI INVENTATO ' + x); tot['pulsante'] += 1
    for tipo, i in re.findall(r'\[(apri:[a-z]+|pagata|wa):([0-9a-f-]{8,})', t):
        if i not in dati: note.append('ID INVENTATO ' + tipo + ':' + i); tot['pulsante'] += 1
    lett = ' '.join(r.get('letture') or [])
    ok = BASE | numeri(lett) | numeri(r.get('testo', ''))
    for e in euro(t):
        if e not in ok and e != 0: note.append('EURO DA CONTROLLARE %s' % e); tot['euro'] += 1
    if istr:
        for nome in set(re.findall(r'«([^»]{2,40})»', t)):
            if len(nome) < 40 and nome not in istr and nome not in dati and not re.search(r'\d|€', nome) and nome.lower() not in (r.get('testo') or '').lower():
                note.append('NOME NON NEL MANUALE «%s»' % nome); tot['nome'] += 1
    r['controllo'] = note
json.dump(out, open(sys.argv[1], 'w'), ensure_ascii=False, indent=1)
for r in out:
    if r['controllo']: print(r['n'], '|', r['testo'][:50], '|', '; '.join(r['controllo']))
print(tot)
