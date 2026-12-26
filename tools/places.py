"""Builds wallpaper/assets/places.js (city name -> position + time zone) from tools/places.txt and the PC's own tz database.
Checks every hand-entered position against the NASA night-lights map: a real city is lit."""
import re,sys,json,os
sys.path.append(sys.argv[1])
import tzdata
from zoneinfo import ZoneInfo
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
out=[];seen=set();norm=lambda s:re.sub(r'[^a-z0-9]','',__import__('unicodedata').normalize('NFD',s.lower()))
hand=[]
for line in open('tools/places.txt',encoding='utf8'):
    zone,rest=line.strip().split(': ',1); ZoneInfo(zone)
    for it in rest.split('; '):
        m=re.fullmatch(r"(.+?)(?:=(.+?))? (\d+\.\d+)(S?) (-?\d+\.\d+)",it); assert m,it
        r=[m[1],-float(m[3]) if m[4] else float(m[3]),float(m[5]),zone]+([m[2].split(',')] if m[2] else [])
        assert norm(m[1]) not in seen,m[1]; seen.add(norm(m[1])); hand.append(r)
tab=[]
for l in open(os.path.join(os.path.dirname(tzdata.__file__),'zoneinfo','zone.tab'),encoding='utf8'):
    if l[0]=='#': continue
    _,c,z=l.split('\t')[:3]; z=z.strip(); m=re.fullmatch(r'([+-])(\d{2})(\d{2})(\d{2})?([+-])(\d{3})(\d{2})(\d{2})?',c)
    f=lambda s,d,mi,se:(-1 if s=='-' else 1)*(int(d)+int(mi)/60+int(se or 0)/3600)
    la,lo=round(f(*m.group(1,2,3,4)),2),round(f(*m.group(5,6,7,8)),2); n=z.split('/')[-1].replace('_',' ')
    if z.startswith('Antarctica') or la<-56 or la>84 or norm(n) in seen: continue
    seen.add(norm(n)); tab.append([n,la,lo,z])
im=Image.open('source/night.jpg').convert('L'); W,H=im.size; bad=[]
for n,la,lo,*_ in hand:
    x,y=(lo+180)/360*W,(90-la)/180*H; b=max(im.crop((int(x)-3,int(y)-3,int(x)+4,int(y)+4)).getdata())
    if b<150: bad.append((n,b))
print(len(hand),'by hand +',len(tab),'from the tz database; not brightly lit:',bad)
open('wallpaper/assets/places.js','w',encoding='utf8',newline='\n').write('window.PLACES='+json.dumps(hand+tab,ensure_ascii=False,separators=(',',':'))+';\n')
print(os.path.getsize('wallpaper/assets/places.js'),'bytes')
