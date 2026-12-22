# Legge davvero il codice dell'adesivo (22 dic 2026): PDF -> foto finte da cantiere -> 3 lettori diversi.
# Uso: python3 tools/leggi-codice.py CARTELLA "https://trovaimpresa.com/q/515"   (zxing-cpp, pyzbar, opencv, pdftoppm)
import sys, glob, subprocess, numpy as np, cv2, zxingcpp
try:
    from pyzbar.pyzbar import decode as zbar
except Exception: zbar = None
D, U = sys.argv[1], sys.argv[2]; rosse = 0
def leggi(im):
    r = [any(x.text == U for x in zxingcpp.read_barcodes(im)), cv2.QRCodeDetector().detectAndDecode(im)[0] == U]
    if zbar: r.append(any(x.data.decode() == U for x in zbar(im)))
    return r
def foto(im, lato, gradi=0, buio=1, sfoca=0, sporco=False):
    h, w = im.shape[:2]; im = im.copy()
    if sporco: cv2.circle(im, (int(w*.62), int(h*.50)), int(w*.05), (90, 110, 130), -1)
    k = np.sin(np.radians(gradi)); q = np.float32([[0,0],[w,0],[w,h],[0,h]]); s = lato/w
    a = np.float32([[60,60],[60+lato*np.cos(np.radians(gradi)),60+h*s*k*.18],[60+lato*np.cos(np.radians(gradi)),60+h*s*(1-k*.18)],[60,60+h*s]])
    o = cv2.warpPerspective(im, cv2.getPerspectiveTransform(q, a), (lato+120, int(h*s)+120), borderValue=(120,130,125), flags=cv2.INTER_AREA)
    if sfoca: o = cv2.GaussianBlur(o, (0,0), sfoca)
    return np.clip(o*buio + np.random.default_rng(1).normal(0, 6, o.shape), 0, 255).astype('uint8')
P = [('dritto', dict(lato=900)), ('lontano', dict(lato=220)), ('di lato 45', dict(lato=700, gradi=45)), ('buio', dict(lato=600, buio=.3)), ('mosso', dict(lato=600, sfoca=2.5)), ('schizzo di malta', dict(lato=700, sporco=True))]
for f in sorted(glob.glob(D + '/adesivo-*.pdf')):
    subprocess.run(['pdftoppm', '-r', '150', '-png', '-singlefile', f, '/tmp/foglio'], check=True); im = cv2.imread('/tmp/foglio.png')
    for t, k in P:
        r = leggi(foto(im, **k)); 
        if not any(r): rosse += 1
        print(f.split('/')[-1], t, r)
for f in sorted(glob.glob(D + '/qr-*.png')):
    im = cv2.copyMakeBorder(cv2.imread(f), 80, 80, 80, 80, cv2.BORDER_CONSTANT, value=(255,255,255)); r = leggi(im); rosse += not any(r); print(f.split('/')[-1], r)
print('ROSSE', rosse); sys.exit(bool(rosse))
