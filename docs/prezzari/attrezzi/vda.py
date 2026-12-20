import openpyxl,json,re,sys
U={'mq':'m²','m2':'m²','mc':'m³','m3':'m³','ml':'m'}
def num(x):
    if x is None: return None
    if isinstance(x,(int,float)): return float(x)
    s=str(x).strip().replace("'",'')
    if not s: return None
    if ',' in s: s=s.replace('.','').replace(',','.')
    try: return float(s)
    except: return None
out=[];seen=set()
for f in sys.argv[2:]:
    wb=openpyxl.load_workbook(f,read_only=True)
    for ws in wb.worksheets:
        grp={};cur=None
        for row in ws.iter_rows(values_only=True):
            row=list(row)+[None]*5
            c=(str(row[0]).strip() if row[0] else ''); d=(str(row[1]).strip() if row[1] else '')
            u=(str(row[2]).strip() if row[2] else ''); p=num(row[3])
            if c:
                segs=c.split('.')
                if len(segs)==2: grp[c]={'t':d,'l':''}; cur=None
                elif len(segs)>=3: cur={'c':c,'t':d,'l':'','g':'.'.join(segs[:2])}
                else: cur=None
                continue
            if d and not u:
                if cur: cur['l']+=' '+d
                else:
                    for k in list(grp)[-1:]: grp[k]['l']+=' '+d
            if u and p and cur and cur['c'].startswith('S'):
                if cur['c'] in seen: continue
                g=grp.get(cur['g'],{'t':'','l':''})
                testa=(g['l'].strip() or g['t']).rstrip(' :;,.')
                coda=(cur['t']+' '+cur['l']).strip()
                desc=re.sub(r'\s+',' ',(testa+': '+coda) if testa else coda)
                uu=re.sub(r'^€\s*/\s*','',u).strip(); uu=U.get(uu.lower(),uu)
                if p<=0 or uu=='%': continue
                seen.add(cur['c'])
                out.append({'codice':'VDA26_'+cur['c'],'descrizione':desc,'unita':uu,'prezzo':round(p,2)})
print(len(out))
n=4500
for i in range(0,len(out),n): json.dump(out[i:i+n],open(f'{sys.argv[1]}-{i//n+1}.json','w'),ensure_ascii=False,separators=(',',':'))
