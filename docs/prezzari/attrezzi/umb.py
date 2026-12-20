# Umbria 2025: xlsx per capitolo (versione «refusi stampa» corretta); voce madre .0 davanti
import openpyxl,json,re,sys
U={'mq':'m²','m2':'m²','mc':'m³','m3':'m³','ml':'m','cad.':'cad'}
out=[];seen=set()
for f in sys.argv[2:]:
    for ws in openpyxl.load_workbook(f,read_only=True).worksheets:
        R={}
        rows=[r for r in ws.iter_rows(min_row=2,values_only=True) if r[0] is not None]
        for r in rows: R[str(r[0]).strip()]=r
        for r in rows:
            c=str(r[0]).strip(); u=str(r[2] or '').strip()
            try: p=float(r[3]) if r[3] not in (None,'') else 0
            except: p=0
            if p<=0 or not u or u.upper()=='NULL' or c in seen: continue
            d=re.sub(r'\s+',' ',str(r[1] or '')).strip()
            base=re.sub(r'\.CAM$','',c); segs=base.split('.')
            if len(segs)>=4 and segs[-1]!='0':
                pc='.'.join(segs[:-1])
                for k in (pc+'.0', pc+'.0.CAM', pc, pc+'.CAM'):
                    if k in R and k!=c:
                        pd=re.sub(r'\s+',' ',str(R[k][1] or '')).strip()
                        if pd: d=pd.rstrip(' :;,.')+': '+d
                        break
            seen.add(c)
            out.append({'codice':'UMB25_'+c,'descrizione':d,'unita':U.get(u.lower(),u),'prezzo':round(p,2)})
print(len(out))
n=4500
for i in range(0,len(out),n): json.dump(out[i:i+n],open(f'{sys.argv[1]}-{i//n+1}.json','w'),ensure_ascii=False,separators=(',',':'))
