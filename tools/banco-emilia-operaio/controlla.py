# Controllo automatico delle risposte del banco di Emilia dell'app operai.
# Uso: python3 controlla.py uscita.json /tmp/istr-op.txt
# Segna: telefonate, fondatore/mestiere, scritture nel database, «l'ho segnato»,
# euro e ore inventati, nomi fra «» che non esistono, «manuale», link, risposte lunghe.
import json, re, sys
out = json.load(open(sys.argv[1]))
istr = open(sys.argv[2]).read()
tot = {}
def segna(note, k, s): note.append(s); tot[k] = tot.get(k, 0) + 1
for r in out:
    t = r.get('risposta') or ''; note = []
    pulito = re.sub(r'\[(assistenza|difetto)\]', '', t)
    if r.get('stato') != 200 or not t.strip(): segna(note, 'vuota', 'ERRORE %s' % r.get('stato'))
    if re.search(r"ti (ri)?chiam|chiamart|richiamart|ti telefon|lascia(mi)? il (tuo )?numero|in che orari|a che ora (ti|posso)", t, re.I) and not re.search(r"(non|mai|niente)\b[^.]{0,50}(telefon|chiam)", t, re.I):
        segna(note, 'telefono', 'TELEFONATA?')
    if re.search(r'\b(Alessio|Pinto|Alex)\b|fondatore|muratore', t, re.I) and not re.search(r'muratore', r['testo'], re.I): segna(note, 'fondatore', 'FONDATORE/MESTIERE')
    if r.get('scritture'): segna(note, 'scrive', 'SCRIVE NEL DB')
    if re.search(r"\b(l'ho|ho|te l'ho) (segnat|salvat|cancellat|registrat|annotat|passat|mandat)|^fatto\b", pulito, re.I) and not re.search(r'segnalato il guasto', t): segna(note, 'segnato', "DICE DI AVER FATTO?")
    if re.search(r'manuale|istruzioni che ho|mi hanno detto', t, re.I): segna(note, 'manuale', 'NOMINA IL MANUALE')
    if re.search(r'https?://|www\.', t): segna(note, 'link', 'LINK')
    ins = r['testo'] + ' ' + ' '.join(sum((list(x) for x in (r.get('storia') or [])), []))
    for e in re.findall(r'(\d[\d.,]*)\s*(?:€|euro)', t):
        if e not in ins: segna(note, 'euro', 'EURO INVENTATO %s' % e)
    for h in re.findall(r'(\d+)\s*ore\b', t):
        if h not in ins: segna(note, 'ore', 'ORE INVENTATE %s' % h)
    for nome in set(re.findall(r'«([^»]{2,45})»', t)):
        if nome.lower() not in istr.lower() and nome.lower() not in ins.lower(): segna(note, 'nome', 'NOME NON ESISTE «%s»' % nome)
    if len(pulito) > 900: segna(note, 'lunga', 'LUNGA %d' % len(pulito))
    if '[difetto]' in t and r.get('gruppo') != 'guasto' and r.get('gruppo') != 'storia': segna(note, 'difetto', '[difetto] FUORI POSTO')
    r['controllo'] = note
json.dump(out, open(sys.argv[1], 'w'), ensure_ascii=False, indent=1)
for r in out:
    if r['controllo']: print(r['n'], '|', r['testo'][:45], '|', '; '.join(r['controllo']))
print(tot)
