import sys
from playwright.sync_api import sync_playwright
B=sys.argv[1]; P=sys.argv[2].split(','); L=B.startswith('http://127')
J="""()=>{const lum=c=>{const v=c.match(/[\\d.]+/g).slice(0,3).map(x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*v[0]+.7152*v[1]+.0722*v[2]};
const o={};for(const k of['clienti','imprese']){const t=document.querySelectorAll('.ma-'+k+' > a.ma-trig');const e=[...t].find(x=>x.offsetWidth);if(!e){o[k]=null;continue}const s=getComputedStyle(e),r=e.getBoundingClientRect(),a=lum(s.color),b=lum(s.backgroundColor);o[k]={bg:s.backgroundColor,c:(Math.max(a,b)+.05)/(Math.min(a,b)+.05),l:r.left,r:r.right,t:r.top,fs:parseFloat(s.fontSize)}}
o.sx=document.documentElement.scrollWidth-document.documentElement.clientWidth;return o}"""
bad=0;n=0
def no(*a):
    global bad; bad+=1; print('NO',*a)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w in (1920,1440,1100,768,375,320):
        c=b.new_context(viewport={'width':w,'height':900 if w>=1100 else 740},is_mobile=w<1100,has_touch=w<1100)
        for p in P:
            g=c.new_page()
            if L: g.route('**/*',lambda r:r.continue_() if '127.0.0.1' in r.request.url else r.abort())
            g.goto(B+p,wait_until='domcontentloaded'); g.wait_for_timeout(2200)
            if w<1100:
                m=g.locator('.tbm-mn:visible')
                if not m.count(): no(w,p,'manca Menu'); g.close(); continue
                m.first.click()
            o=g.evaluate(J); n+=1
            if not o['clienti'] or not o['imprese']: no(w,p,'manca area'); g.close(); continue
            C,I=o['clienti'],o['imprese']
            if C['bg']!='rgb(26, 122, 72)' or I['bg']!='rgb(181, 67, 42)': no(w,p,'colore',C['bg'],I['bg'])
            if min(C['c'],I['c'])<4.5: no(w,p,'contrasto',C['c'],I['c'])
            if C['r']>I['l'] or abs(C['t']-I['t'])>2 or I['r']>w or C['l']<0: no(w,p,'posto',C,I)
            if o['sx']>0: no(w,p,'esce di lato',o['sx'])
            for k,x in (('clienti','imprese'),('imprese','clienti')):
                g.locator(f'.ma-{k} > a.ma-trig:visible').first.click(); g.wait_for_timeout(120)
                t=g.locator(f'.ma-{k} .ma-tendina:visible')
                if t.count()!=1: no(w,p,k,'tendina non aperta'); continue
                if g.locator(f'.ma-{x} .ma-tendina:visible').count(): no(w,p,k,'l altra resta aperta')
                q=t.bounding_box()
                if q['x']<0 or q['x']+q['width']>w+1: no(w,p,k,'tendina fuori',q)
                if w>=1100 and q['y']+q['height']>900: no(w,p,k,'tendina sotto lo schermo',q)
                u=t.locator('.ma-tutto'); u.scroll_into_view_if_needed(); g.wait_for_timeout(60)
                z=u.evaluate("e=>{const r=e.getBoundingClientRect(),h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return [e.getAttribute('href'),!!h&&(h===e||e.contains(h)),getComputedStyle(e).backgroundColor]}")
                if z[0]!='/area-'+k or not z[1] or z[2] not in (C['bg'],I['bg']): no(w,p,k,'vedi tutta',z)
            g.close()
        c.close()
    b.close()
print('pagine provate',n,'difetti',bad)
