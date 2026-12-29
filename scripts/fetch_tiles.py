"""Download map tiles (resumable, polite concurrency): python fetch_tiles.py ../data/tiles img elev night. Sources: EOX S2 cloudless 2016 (CC BY 4.0), AWS terrarium, NASA GIBS."""
import math,os,sys,time,urllib.request,concurrent.futures as c
R=sys.argv[1]; which=sys.argv[2:]
SRC={'img':("https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg",'jpg'),
'elev':("https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png",'png'),
'night':("https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_CityLights_2012/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg",'jpg')}
from regions import REG,rng
jobs=set()
for n,(b,zi,ze,zn) in REG.items():
    for k,z in (('img',zi),('elev',ze),('night',zn)):
        if z is None or k not in which: continue
        x0,x1,y0,y1=rng(b,z)
        for x in range(x0,x1+1):
            for y in range(y0,y1+1): jobs.add((k,z,x,y))
def get(j):
    k,z,x,y=j; u,e=SRC[k]; p=f"{R}/{k}/{z}/{x}_{y}.{e}"
    if os.path.exists(p) and os.path.getsize(p)>0: return 0
    os.makedirs(os.path.dirname(p),exist_ok=True)
    for t in range(5):
        try:
            d=urllib.request.urlopen(urllib.request.Request(u.format(z=z,x=x,y=y),headers={'User-Agent':'map-video-renderer/1.0'}),timeout=25).read()
            open(p+'.tmp','wb').write(d); os.replace(p+'.tmp',p); return len(d)
        except Exception as ex: err=ex; time.sleep(1+t)
    return (j,repr(err))
t=time.time(); tot=0; bad=[]
with c.ThreadPoolExecutor(14) as p:
    for r in p.map(get,sorted(jobs)):
        if isinstance(r,tuple): bad.append(r)
        else: tot+=r
print(which,len(jobs),'tiles',round(tot/1e6,1),'MB',round(time.time()-t),'s failed',len(bad),bad[:3])
