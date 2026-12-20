import xml.etree.ElementTree as ET,json,re,sys
raw=open(sys.argv[1],'rb').read().decode('utf-16')
raw=raw.replace('encoding="UTF-8"','')
root=ET.fromstring(raw)
def fix(s):
    def rep(m):
        x=m.group(0)
        try: return x.encode('cp850').decode('utf-8')
        except Exception: return x
    return re.sub(r'[^\x00-\x7f]+',rep,s)
def t(e,k): x=e.find(k); return fix((x.text or '').strip()) if x is not None and x.text else ''
caps=[(t(c,'codice'),t(c,'descrizione')) for c in root.iter('Capitolo')]
print(caps)
out=[];seen=set()
U={'mq':'m²','mc':'m³','ml':'m','m2':'m²','m3':'m³'}
escl=set(sys.argv[3].split(','))
for c in root.iter('Capitolo'):
    cc=t(c,'codice')
    if cc in escl: continue
    for g in c.iter('Categoria'):
        gc=t(g,'codice')
        for v in g.iter('Voce'):
            vc=t(v,'codice'); vd=re.sub(r'\s+',' ',t(v,'descrizione'))
            for s in v.iter('Sottovoce'):
                sc=t(s,'codice'); sd=re.sub(r'\s+',' ',t(s,'descrizione'))
                um=s.find('unitaMisura'); u=t(um,'codice') if um is not None else ''
                try: p=round(float(t(s,'prezzo')),2)
                except: continue
                if p<=0: continue
                d=vd.rstrip(' :;,.')+(': '+sd if sd else '')
                if f'BAS26_{cc}.{gc}.{vc}.{sc}' in seen: continue
                seen.add(f'BAS26_{cc}.{gc}.{vc}.{sc}')
                out.append({'codice':f'BAS26_{cc}.{gc}.{vc}.{sc}','descrizione':d,'unita':U.get(u.lower(),u),'prezzo':p})
print(len(out))
n=4500
for i in range(0,len(out),n): json.dump(out[i:i+n],open(f'{sys.argv[2]}-{i//n+1}.json','w'),ensure_ascii=False,separators=(',',':'))
