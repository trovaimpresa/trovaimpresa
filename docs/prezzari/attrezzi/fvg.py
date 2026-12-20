# Friuli-Venezia Giulia 2026: xlsx «descrizioni brevi»; si mette davanti la voce madre
import openpyxl,json,re,sys
U={'mq':'m²','m2':'m²','mc':'m³','m3':'m³','ml':'m','cad.':'cad'}
ws=openpyxl.load_workbook(sys.argv[1],read_only=True).worksheets[0]
R={};ordine=[]
for r in ws.iter_rows(min_row=3,values_only=True):
    if r[0]: c=str(r[0]).strip(); R[c]=r; ordine.append(c)
def br(c): return re.sub(r'\s+',' ',str(R[c][1] or '')).strip()
out=[]
for c in ordine:
    r=R[c]; cap=c.split('.')[0]
    if cap in ('B1','C','D','Y8'): continue
    try: p=float(r[5]) if r[5] not in (None,'') else 0
    except: p=0
    u=str(r[4] or r[3] or '').strip()
    if p<=0 or not u: continue
    segs=c.split('.'); d=br(c)
    # madri dal livello 4 in giù
    madri=['.'.join(segs[:i]) for i in range(4,len(segs))]   # il livello 3 è una categoria lunga: nasconde la voce
    pezzi=[br(m) for m in madri if m in R and br(m)]
    d=': '.join([x.rstrip(' :;,.') for x in pezzi]+[d]) if pezzi else d
    out.append({'codice':'FVG26_'+c,'descrizione':re.sub(r'\s+',' ',d),'unita':U.get(u.lower(),u),'prezzo':round(p,2)})
print(len(out))
n=4500
for i in range(0,len(out),n): json.dump(out[i:i+n],open(f'{sys.argv[2]}-{i//n+1}.json','w'),ensure_ascii=False,separators=(',',':'))
