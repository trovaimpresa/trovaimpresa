# Converte il payload del portale "apillppv2" (Campania, ...) in json come gli altri
import json,sys,re
src,pref,out,escl=sys.argv[1],sys.argv[2],sys.argv[3],sys.argv[4].split(',')
padre=len(sys.argv)>5 and sys.argv[5]=='padre'
d=json.load(open(src))['data']
A={x['c']:x for x in d['articles']}
P={x['c']:x for x in d['prices']}
U={'cad.':'cad','mq':'m²','m2':'m²','mc':'m³','m3':'m³','ml':'m'}
r=[]
for a in d['articles']:
    if not (a.get('um') or (a.get('u') and a.get('l',0)>=4)): continue
    cap=a['c'].split('_',1)[1].split('.')[0]
    if escl[0].startswith('+'):
        if '+'+cap not in escl: continue
    elif cap in escl: continue
    p=P.get(a['c']) or {}
    try: z=round(float(p.get('z') or 0),2)
    except: z=0
    if z<=0: continue
    u=(a.get('u') or '').strip(); u=U.get(u.lower(),u)
    desc=re.sub(r'\s+',' ',a['d'] or '').strip()
    if padre:
        pc=a['c'].rsplit('.',1)[0]; pa=A.get(pc)
        if pa:
            pd=re.sub(r'\s+',' ',pa['d'] or '').strip()
            if pd and not desc.lower().startswith(pd[:30].lower()): desc=pd.rstrip(' :;,.')+': '+desc
    r.append({'codice':a['c'],'descrizione':desc,'unita':u,'prezzo':z})
n=4500; parti=[r[i:i+n] for i in range(0,len(r),n)]
for i,p in enumerate(parti,1):
    json.dump(p,open(f'{out}-{i}.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(r),'voci in',len(parti),'file')
