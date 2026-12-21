# Veneto 2026: export ODS da prezzario.regione.veneto.it (sharing.regione.veneto.it era spento, 503)
# scarico: GET https://prezzario.regione.veneto.it/?_rq_=0<TAB>0<TAB>0<TAB>expOds2024&expMode=0&l1Id=6&l2Id=88&l3Id=1098&artId=24533&l1Cod=2026
# (apq=0 elenco prezzi, rse=0 tutto il prezzario; prima aprire /?anno=2026 per il cookie)
# uso: python3 ven.py file.ods veneto-2026  (tolti AT, PR-A, PR-B, RU e le sezioni CAM doppie)
# paragrafo (codice a 3 livelli) + riga descrizione estesa + articoli; solo opere compiute
import pandas as pd,json,re,sys
U={'mq':'m²','m2':'m²','mc':'m³','m3':'m³','ml':'m','cad.':'cad','n':'cad','nr':'cad'}
df=pd.read_excel(sys.argv[1],engine='odf',header=None)
escl=('VEN26-AT','VEN26-PR-A','VEN26-PR-B','VEN26-RU')
cam='--cam' in sys.argv
tit='';est='';out=[];seen=set();scart=0
for _,r in df.iloc[2:].iterrows():
    c=r[0] if isinstance(r[0],str) else ''; d=re.sub(r'\s+',' ',str(r[1])).strip() if isinstance(r[1],str) else ''
    p=r[3]
    if not c:
        if d: est=d
        continue
    c=c.strip()
    if c.startswith(escl) or ('CAM' in c.split('.')[0] and not cam): continue
    if not isinstance(p,(int,float)) or pd.isna(p):
        if c.count('.')==3: tit=d; est=''
        continue
    if p<=0 or c in seen: scart+=1; continue
    suf=d
    if tit and d.upper().startswith(tit.upper()[:40]): suf=d[len(tit):].strip(' :;,.-')
    base=est or tit
    desc=base.rstrip(' :;,.')+(': '+suf if suf and suf.upper()!=base.upper() else '')
    u=str(r[2]).strip(); seen.add(c)
    out.append({'codice':c,'descrizione':desc,'unita':U.get(u.lower(),u),'prezzo':round(float(p),2)})
print(len(out),'scartate',scart)
n=4500
for i in range(0,len(out),n): json.dump(out[i:i+n],open(f'{sys.argv[2]}-{i//n+1}.json','w'),ensure_ascii=False,separators=(',',':'))
