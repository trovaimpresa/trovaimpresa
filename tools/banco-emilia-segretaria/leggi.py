# Stampa le risposte da leggere: python3 leggi.py uscita.json [da] [a]
import json,sys
o=json.load(open(sys.argv[1]));a=int(sys.argv[2]) if len(sys.argv)>2 else 1;b=int(sys.argv[3]) if len(sys.argv)>3 else 999
for r in o:
    if a<=r['n']<=b: print('\n### %d [%s] %s\n%s\n   → giusto: %s'%(r['n'],r.get('profilo') or 'lettera',r['testo'],r['risposta'].replace('\n\n','\n'),r['giusto']))
