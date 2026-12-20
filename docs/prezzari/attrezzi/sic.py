import re,json,sys
L=open(sys.argv[1],encoding='utf-8').read().split('\n')
out=[];cod=None;base='';sub=None;subt='';last_desc=''
PR=re.compile(r'\s(cad|m|m²|m³|mq|mc|kg|t|h|ora|%|ha|km|l|dm³|dm²|cm|mm|q|a corpo|corpo|\S{1,12})\s+€\s+([\d.]+,\d{2})')
SKIP=re.compile(r'REGIONE SICILIANA|Assessorato Regionale|AREA 5|PREZZARIO UNICO REGIONALE|Pag\. \d+ di')
def pulisci(s):
    s=re.sub(r'\(€\s*[\d.,]*\)?','',s); s=re.sub(r'(^|\s)[\d.]+,\d{2}\)','',s); s=re.sub(r'\d{1,3},\d{2}%','',s)
    return s.replace('(€','').strip()
def emetti(u,p):
    global sub,subt
    d=base.strip()
    if sub: d=d.rstrip(' :;,.')+': '+subt.strip()
    d=re.sub(r'\s+',' ',d)
    c=cod+('.'+sub if sub else '')
    out.append({'codice':c,'descrizione':d,'unita':{'mq':'m²','mc':'m³'}.get(u,u),'prezzo':float(p.replace('.','').replace(',','.'))})
for ln in L:
    if SKIP.search(ln) or not ln.strip(): continue
    m=re.match(r'^(SIC24_[\d.]+[a-z]?)\s+(.*)$',ln)
    if m:
        cod=m.group(1); base=''; sub=None; subt=''; ln=' '*len(m.group(1))+'  '+m.group(2)
    elif re.match(r'^\s{20,}\d+(\.\d+)*\s+[A-Z]',ln) and '€' not in ln:
        continue  # titolo di capitolo
    if not cod: continue
    pm=PR.search(ln)
    testo=ln[:pm.start()] if pm else ln
    testo=pulisci(testo)
    sm=re.match(r'^(\d+)\)\s*(.*)$',testo)
    if sm:
        sub=sm.group(1); subt=sm.group(2)
    elif testo:
        if sub: subt+=' '+testo
        else: base+=' '+testo
    if pm:
        emetti(pm.group(1),pm.group(2))
        if not sub: cod=None
        else: subt=''
print(len(out))
n=4500
for i in range(0,len(out),n): json.dump(out[i:i+n],open(f'{sys.argv[2]}-{i//n+1}.json','w'),ensure_ascii=False,separators=(',',':'))
