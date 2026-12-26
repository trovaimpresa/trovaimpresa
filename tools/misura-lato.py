import sys,json
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright
B=sys.argv[1]; P=[x for x in sys.argv[2].split(',')] if not sys.argv[2].startswith('@') else open(sys.argv[2][1:]).read().split()
W=[int(x) for x in sys.argv[3].split(',')]
J="""(w)=>{const D=document.documentElement,o={sw:D.scrollWidth,iw:innerWidth,vv:visualViewport.width,barra:!!document.querySelector('.tbm')?'tel':(document.querySelector('.tb-bar')?'pc':'-'),chi:[]};
const taglia=e=>{for(let p=e.parentElement;p&&p!==document.body;p=p.parentElement){const s=getComputedStyle(p);if(s.overflowX!='visible'||(s.clipPath!='none'))return 1}return 0};
if(o.sw>w)for(const e of document.body.querySelectorAll('*')){const r=e.getBoundingClientRect();if(r.width&&r.right>w+1&&getComputedStyle(e).visibility!='hidden'&&getComputedStyle(e).position!='fixed'&&!taglia(e))o.chi.push([Math.round(r.right-w),e.tagName+'#'+e.id+'.'+String(e.className.baseVal??e.className).slice(0,50),(e.textContent||'').trim().slice(0,30)])}
const B=document.querySelector('.tbm')||document.querySelector('.tb-bar');o.taglio=0; /* barra piu' larga del suo posto: lo scorrimento nascosto la taglia e scrollWidth non se ne accorge */
if(B){let l=0,r=D.clientWidth;for(let p=B.parentElement;p&&p!==D;p=p.parentElement)if(getComputedStyle(p).overflowX!='visible'){const q=p.getBoundingClientRect();l=Math.max(l,q.left);r=Math.min(r,q.right)}
for(const e of B.querySelectorAll('img,a,button')){const q=e.getBoundingClientRect();if(q.width&&getComputedStyle(e).visibility!='hidden')o.taglio=Math.max(o.taglio,Math.round(l-q.left),Math.round(q.right-r))}if(o.taglio<2)o.taglio=0}
o.chi=o.chi.sort((a,b)=>b[0]-a[0]).slice(0,4);return o}"""
def giro(ps):
    out=[]
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
        for w in W:
            c=b.new_context(viewport={'width':w,'height':900 if w>=1100 else 740},is_mobile=w<1100,has_touch=w<1100)
            for p in ps:
                g=c.new_page()
                if '127.0.0.1' in B: g.route('**/*',lambda r:r.continue_() if '127.0.0.1' in r.request.url else r.abort())
                try:
                    g.goto(B+p,wait_until='domcontentloaded',timeout=30000); g.wait_for_timeout(1800); out.append((w,p,g.evaluate(J,w)))
                except Exception as e: out.append((w,p,{'err':str(e)[:80]}))
                g.close()
            c.close()
        b.close()
    return out
N=3
with ThreadPoolExecutor(N) as ex: r=sum(ex.map(giro,[P[i::N] for i in range(N)]),[])
tot=0
for w,p,o in sorted(r,key=lambda x:(x[0],x[1])):
    if o.get('err') or o['sw']>w or o['iw']>w or o['taglio'] or (w<1100 and o['barra']=='pc') or (len(P)<12):
        bad=o.get('err') or o['sw']>w or o['iw']>w or o['taglio']; tot+=bool(bad)
        print(w,p,o.get('err') or f"+{max(o['sw'],o['iw'])-w} barra={o['barra']} taglio={o['taglio']} {o['chi']}")
print('pagine',len(P),'misure',len(r),'escono',tot)
