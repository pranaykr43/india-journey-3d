"""NASA Blue Marble (public domain) at low zoom: consistent large-scale colour to remove seams in the S2 mosaic."""
import urllib.request,concurrent.futures as c,os
from tex_lib import *
U="https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_NextGeneration/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg"
J=[(z,x,y) for r,z in (('main',8),('wide',5)) for a in [rng(REG[r][0],z)] for x in range(a[0],a[1]+1) for y in range(a[2],a[3]+1)]
def g(j):
    z,x,y=j; p=f'{T}/bm/{z}/{x}_{y}.jpg'; os.makedirs(os.path.dirname(p),exist_ok=True)
    if os.path.exists(p) and os.path.getsize(p)>0: return 1
    for t in range(6):
        try:
            d=urllib.request.urlopen(urllib.request.Request(U.format(z=z,x=x,y=y),headers={'User-Agent':'map-video-renderer/1.0'}),timeout=12).read()
            open(p+'.tmp','wb').write(d); os.replace(p+'.tmp',p); return 1
        except Exception: pass
    print('FAILED',j); return 0
with c.ThreadPoolExecutor(16) as p: print(sum(p.map(g,J)),'tiles')
