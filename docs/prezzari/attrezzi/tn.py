import openpyxl,json,re,sys,collections
U={'cad.':'cad','mq':'m²','m2':'m²','mc':'m³','m3':'m³','ml':'m'}
wb=openpyxl.load_workbook(sys.argv[1],read_only=True); ws=wb.worksheets[0]
rows={};ordine=[];cat=collections.Counter()
for row in ws.iter_rows(min_row=3,values_only=True):
    c=row[0]
    if not c: continue
    c=str(c).strip(); rows[c]=row; ordine.append(c)
out=[]
for c in ordine:
    r=rows[c]
    if c.startswith('A'): continue
    u=(str(r[3]).strip() if r[3] else '')
    try: p=float(r[5]) if r[5] not in (None,'') else 0
    except: p=0
    if not u or p<=0: continue
    if r[4] not in ('Lavori compiuti','Sicurezza','Costo posa in opera','Costo lavori comp.'): continue
    cat[r[4]]+=1
    br=re.sub(r'\s+',' ',str(r[1] or '')).strip(); es=re.sub(r'\s+',' ',str(r[2] or '')).strip()
    me=es or br
    pa=rows.get(c.rsplit('.',1)[0])
    if pa:
        pd=re.sub(r'\s+',' ',str(pa[2] or pa[1] or '')).strip()
        if pd and not me.lower().startswith(pd[:30].lower()): me=pd.rstrip(' :;,.')+': '+me
    out.append({'codice':'TN26_'+c,'descrizione':me,'unita':U.get(u.lower(),u),'prezzo':round(p,2)})
print(len(out),cat.most_common())
n=4500
for i in range(0,len(out),n): json.dump(out[i:i+n],open(f'{sys.argv[2]}-{i//n+1}.json','w'),ensure_ascii=False,separators=(',',':'))
