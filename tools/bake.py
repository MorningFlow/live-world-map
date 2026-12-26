"""Bakes the NASA maps + borders into wallpaper/assets/*.js (Miller projection, left edge 169W)."""
import sys, json, base64, io, math
sys.path.append(sys.argv[1])
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
Image.MAX_IMAGE_PIXELS = None
W, LEFT, YT, YB = 3840, -169.0, 2.303, -1.65
H = round(W / (2*math.pi) * (YT-YB))
lat_rows = 2.5*(np.arctan(np.exp(0.8*(YT-(np.arange(H)+.5)/H*(YT-YB)))) - math.pi/4)   # inverse Miller

def warp(path):
    im = Image.open(path).convert('RGB').resize((W, 2700), Image.LANCZOS)
    a = np.asarray(im, np.float32)/255
    a = np.roll(a, -round((LEFT+180)/360*W), axis=1)
    r = np.clip((90-np.degrees(lat_rows))/180*2700-.5, 0, 2698.999); i = r.astype(int); f = (r-i)[:,None,None]
    return a[i]*(1-f)+a[i+1]*f

night, day = warp('source/night.jpg'), warp('source/day.png')

# --- land mask and shared borders from Natural Earth
S = 2; topo = json.load(open('source/countries-50m.json')); sx, sy = topo['transform']['scale']; tx, ty = topo['transform']['translate']
arcs = []
for a in topo['arcs']:
    p = np.cumsum(np.array(a, float), axis=0); lon = p[:,0]*sx+tx; lat = np.radians(np.clip(p[:,1]*sy+ty, -89.9, 89.9))
    y = 1.25*np.log(np.tan(math.pi/4+.4*lat))
    arcs.append(np.c_[(lon-LEFT)/360*W*S, (YT-y)/(YT-YB)*H*S])
def unwrap(p):   # keep outlines continuous where they cross the 180 degree line
    x = p[:,0]; return np.c_[x - W*S*np.cumsum(np.r_[0, np.round(np.diff(x)/(W*S))]), p[:,1]]
ring = lambda r: unwrap(np.concatenate([arcs[i] if i >= 0 else arcs[~i][::-1] for i in r]))
mask = Image.new('L', (W*S, H*S)); d = ImageDraw.Draw(mask); use = {}
polys = []
for k, g in enumerate(topo['objects']['countries']['geometries']):
    for p in ([g['arcs']] if g['type'] == 'Polygon' else g.get('arcs', [])):
        polys.append(p)
        for r in p:
            for i in r: use.setdefault(i if i >= 0 else ~i, set()).add(k)
def fill(r, v):
    pts = ring(r)
    for off in (-W*S, 0, W*S): d.polygon([(x+off, y) for x, y in pts], fill=v)
for p in polys:
    fill(p[0], 255)
    for h in p[1:]: fill(h, 0)
for p in polys:
    if len(p) == 1: fill(p[0], 255)
bord = Image.new('L', (W*S, H*S)); b = ImageDraw.Draw(bord)
for i, u in use.items():
    if len(u) > 1:
        for off in (-W*S, 0, W*S): b.line([(x+off, y) for x, y in unwrap(arcs[i])], fill=255, width=3)
mask = np.asarray(mask.resize((W, H), Image.BOX), np.float32)/255
bord = np.asarray(bord.resize((W, H), Image.BOX), np.float32)/255

# --- channels
lights = np.clip((night[...,0]-.16)/.60, 0, 1)**.80
lum = day @ np.array([.30,.55,.15], np.float32)
blur = np.asarray(Image.fromarray((lum*255).astype('uint8')).filter(ImageFilter.GaussianBlur(9)), np.float32)/255
relief = np.clip(.62*np.power(lum, .62) + 1.5*(lum-blur) + .10, 0, 1)
data = np.dstack([lights, relief, mask])
def enc(a, q): 
    f = io.BytesIO(); Image.fromarray((np.clip(a,0,1)*255+.5).astype('uint8')).save(f, 'JPEG', quality=q, subsampling=0, optimize=True)
    return 'data:image/jpeg;base64,'+base64.b64encode(f.getvalue()).decode()
out = {'data': enc(data, 92), 'day': enc(day, 88), 'borders': enc(bord, 88)}
open('wallpaper/assets/maps.js', 'w').write('window.MAPS='+json.dumps(out)+';')
font = base64.b64encode(open('source/montserrat.woff2','rb').read()).decode()
open('wallpaper/assets/font.css', 'w').write("@font-face{font-family:Montserrat;font-weight:100 900;src:url(data:font/woff2;base64,%s) format('woff2')}" % font)
print(W, H, {k: round(len(v)/1e6, 2) for k, v in out.items()})
