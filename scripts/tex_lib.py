import os,numpy as np
from PIL import Image
from regions import *
T=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data','tiles')
def stitch(k,b,z):
    x0,x1,y0,y1=rng(b,z); e='png' if k=='elev' else 'jpg'
    W=(x1-x0+1)*256; H=(y1-y0+1)*256
    out=np.zeros((H,W),np.float32) if k=='elev' else np.zeros((H,W,3),np.uint8)
    for x in range(x0,x1+1):
        for y in range(y0,y1+1):
            p=f"{T}/{k}/{z}/{x}_{y}.{e}"
            if not os.path.exists(p): continue
            a=np.asarray(Image.open(p).convert('RGB'))
            if k=='elev': a=a[...,0].astype(np.float32)*256+a[...,1]+a[...,2]/256.-32768
            out[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=a
    n=2**z
    return out,(x0/n,y0/n,(x1+1)/n,(y1+1)/n)  # normalised mercator extent
