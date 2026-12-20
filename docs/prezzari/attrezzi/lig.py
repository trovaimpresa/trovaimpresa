# Liguria 2026: Prezzario_2026.xls (appaltiliguria); voce (titolo) + descrizione; solo opere
import xlrd,json,re,sys
U={'mq':'m²','m2':'m²','mc':'m³','m3':'m³','ml':'m','cad.':'cad'}
sh=xlrd.open_workbook(sys.argv[1]).sheet_by_index(0)
escl={'AT','CM','PR','RU','97','99'}
fam='';voce='';out=[];seen=set()
def num(s):
    s=str(s).replace('euro','').replace('.','').replace(',','.').strip()
    try: return float(s)
    except: return 0
for i in range(1,sh.nrows):
    v=[str(x) for x in sh.row_values(i)]
    if v[0]: fam=v[0].split(' ')[0]; continue
    if v[2]: voce=re.sub(r'^\S+\s*\[','',v[2]).rstrip(']').strip(); continue
    c=v[3].strip()
    if not c or fam in escl or c in seen: continue
    p=num(v[9])
    if p<=0: continue
    m=re.search(r'\(([^)]+)\)\s*$',v[6]); u=(m.group(1) if m else v[6]).strip()
    d=re.sub(r'\s+',' ',v[5]).strip()
    if voce and not d.lower().startswith(voce[:30].lower()): d=voce.rstrip(' :;,.')+': '+d
    seen.add(c)
    out.append({'codice':'LIG26_'+c,'descrizione':re.sub(r'\s+',' ',d),'unita':U.get(u.lower(),u),'prezzo':round(p,2)})
print(len(out))
n=4500
for i in range(0,len(out),n): json.dump(out[i:i+n],open(f'{sys.argv[2]}-{i//n+1}.json','w'),ensure_ascii=False,separators=(',',':'))
