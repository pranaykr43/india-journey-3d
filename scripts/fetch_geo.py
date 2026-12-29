"""Natural Earth country outlines, India point-of-view edition (public domain) -> data/geo/."""
import os,urllib.request
U="https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries_ind.geojson"
P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data','geo','ne_10m_admin_0_countries_ind.geojson')
os.makedirs(os.path.dirname(P),exist_ok=True)
if not os.path.exists(P):
    d=urllib.request.urlopen(urllib.request.Request(U,headers={'User-Agent':'map-video-renderer/1.0'}),timeout=60).read(); open(P,'wb').write(d)
print('ok',os.path.getsize(P)//1024,'KB')
