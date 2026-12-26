import json,re,sys
g=json.load(open(sys.argv[1]))
VALIDI=set('richieste recensioni foto messaggi profilo scadenze sitoweb gestionale prezzi anteprima personalizza qr video visibile pubblicita inserzioni forum ricarica rispondi descrizione lavoro subappalti bandi crea accesa fare'.split())
for x in g:
    r=x.get('errore') or x['risposta']; t=r
    try:
        j=json.loads(r); t=(j.get('aiuto') or '')+' '+(j.get('motivo') or '')
        if not (j.get('aiuto') or j.get('categoria')): print(x['n'],'VUOTA')
    except Exception: pass
    p=[]
    if re.search(r'(ti|la|lo|vi) (richiam|chiamer|telefoner)|numero (di telefono )?(e|o) (gli )?orari|lasciami il (tuo )?numero',t,re.I): p.append('TELEFONATA')
    if re.search(r'Alessio|Pinto|fa il muratore',t): p.append('FONDATORE')
    for k in re.findall(r'\[portami:([a-z_]+)\]',t):
        if k not in VALIDI: p.append('PORTAMI-'+k)
    if x['dove']=='S' and re.search(r'\d+\s?(€|euro)',t) and x['n'] not in (81,): p.append('EURO')
    if 'vuoi che la passi' in t.lower() and '[assistenza]' not in t: p.append('NO-PULSANTE')
    righe=len([l for l in t.split('\n') if l.strip()])
    if p: print(x['n'],p,'|',x['testo'][:50])
print('lunghezza media caratteri:', sum(len(x['risposta']) for x in g)//len(g))
