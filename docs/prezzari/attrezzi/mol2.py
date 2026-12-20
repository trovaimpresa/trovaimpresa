# Molise 2026: allegato B in PDF letto come tabella (pdfplumber); voce madre davanti alle figlie
import pdfplumber,json,re,sys
U={'mq':'m²','mc':'m³','ml':'m','cad.':'cad'}
voci={};ordine=[]
with pdfplumber.open(sys.argv[1]) as pdf:
    for pg in pdf.pages:
        for tb in pg.extract_tables():
            for r in tb:
                if not r or len(r)<5: continue
                if (r[0] or '').strip()!='MOL26_': continue
                c=(r[1] or '').strip(); d=re.sub(r'\s+',' ',(r[2] or '')).strip()
                u=(r[3] or '').strip(); p=(r[4] or '').strip()
                if not c or c in voci: continue
                voci[c]=(d,u,p); ordine.append(c)
out=[]
for c in ordine:
    d,u,p=voci[c]
    if not p: continue
    try: pr=float(p.replace('.','').replace(',','.'))
    except: continue
    if pr<=0 or not u: continue
    m=re.match(r'^(.*\d)([a-z]+)$',c)
    if m and m.group(1) in voci and voci[m.group(1)][0]:
        d=voci[m.group(1)][0].rstrip(' :;,.')+': '+d
    out.append({'codice':'MOL26_'+c,'descrizione':d,'unita':U.get(u.lower(),u),'prezzo':round(pr,2)})
print(len(out),len(ordine))
n=4500
for i in range(0,len(out),n): json.dump(out[i:i+n],open(f'{sys.argv[2]}-{i//n+1}.json','w'),ensure_ascii=False,separators=(',',':'))
