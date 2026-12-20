# File SIX (Abruzzo 2026): prodotti con prezzo; descrizione = voce madre (estesa o breve) + voce
import xml.etree.ElementTree as ET,json,re,sys,collections
NS='{six.xsd}'
out=[];seen=set();pref=collections.Counter()
escl=set(sys.argv[2].split(','))
for f in sys.argv[3:]:
    root=ET.parse(f).getroot()
    um={}
    for u in root.iter(NS+'unitaDiMisura'):
        d=u.find(NS+'udmDescrizione'); um[u.get('unitaDiMisuraId')]=(d.get('breve') if d is not None else '') or u.get('simbolo') or ''
    P={}
    for p in root.iter(NS+'prodotto'):
        d=p.find(NS+'prdDescrizione')
        t=((d.get('estesa') or d.get('breve') or '') if d is not None else '')
        b=((d.get('breve') or '') if d is not None else '')
        P[p.get('prdId')]=(re.sub(r'\s+',' ',t).strip(),re.sub(r'\s+',' ',b).strip())
    for p in root.iter(NS+'prodotto'):
        c=p.get('prdId'); q=p.find(NS+'prdQuotazione')
        if q is None or c in seen: continue
        cap=c.split('_',1)[1].split('.')[0] if '_' in c else ''
        pref[cap]+=1
        if cap in escl: continue
        try: pr=round(float(q.get('valore')),2)
        except: continue
        if pr<=0: continue
        u=um.get(p.get('unitaDiMisuraId'),'')
        est,br=P[c]; d=est or br
        madre=c.rsplit('.',1)[0]
        if madre in P and madre!=c:
            me,mb=P[madre]; m=me or mb
            if m and not d.lower().startswith(m[:30].lower()): d=m.rstrip(' :;,.')+': '+d
        seen.add(c)
        uu={'mq':'m²','m2':'m²','mc':'m³','m3':'m³','ml':'m','cad.':'cad'}.get(u.lower().strip(),u.strip())
        out.append({'codice':c,'descrizione':d,'unita':uu,'prezzo':pr})
print(len(out),pref.most_common())
n=4500
for i in range(0,len(out),n): json.dump(out[i:i+n],open(f'{sys.argv[1]}-{i//n+1}.json','w'),ensure_ascii=False,separators=(',',':'))
