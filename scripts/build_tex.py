"""Stitch tiles into GPU textures: <r>.jpg colour, <r>.h16 (RG half float: height/-depth, water mask), night jpg."""
import json,sys,warnings,concurrent.futures as c
warnings.filterwarnings('ignore')
from tex_lib import *
Image.MAX_IMAGE_PIXELS=None
OUT=os.path.join(T,'..','tex')
def box(a,r):
    for ax in (0,1):
        for _ in range(3):
            p=np.pad(a,[(r+1,r) if i==ax else (0,0) for i in (0,1)],mode='edge').cumsum(ax,dtype=np.float64)
            n=a.shape[ax]; hi=np.take(p,range(2*r+1,2*r+1+n),ax); lo=np.take(p,range(0,n),ax)
            a=((hi-lo)/(2*r+1)).astype(np.float32)
    return a
def one(r):
    b,zi,ze,zn=REG[r]; im,ext=stitch('img',b,zi); el,ext2=stitch('elev',b,ze)
    H,W=el.shape
    # imagery may cover fewer tiles than elevation: store both extents
    x0,y0,x1,y1=ext; X0,Y0,X1,Y1=ext2
    big=Image.fromarray(im)
    sx=im.shape[1]/(x1-x0); sy=im.shape[0]/(y1-y0)
    s=np.asarray(big.resize((W,H),Image.BOX,box=None) if ext==ext2 else
        big.transform((W,H),Image.AFFINE,((X1-X0)/W*sx,0,(X0-x0)*sx,0,(Y1-Y0)/H*sy,(Y0-y0)*sy),Image.BILINEAR)).astype(np.float32)
    blue=(s[...,2]>s[...,0]*1.08)|(s.sum(-1)<12)
    water=((el<=0.8)&blue)|(el<-25)
    if r=='ellora': water[:]=False
    km=40075*(X1-X0)/W
    m=box(water.astype(np.float32),1)
    dep=box(np.where(water,np.minimum(el,0),0).astype(np.float32),max(1,int(2.2/km)))
    out=np.where(m>.5,np.minimum(dep,-.5),np.maximum(el,0.3)).astype(np.float32)
    np.stack([out,m],-1).astype(np.float16).tofile(f'{OUT}/{r}.h16')
    # colour: NASA Blue Marble (seamless) carries tone, Sentinel-2 carries detail
    bz=5 if r=='wide' else 8; bm,be=stitch('bm',REG['wide' if r=='wide' else 'main'][0],bz)
    bx=bm.shape[1]/(be[2]-be[0]); by=bm.shape[0]/(be[3]-be[1])
    crop=lambda s_: np.asarray(Image.fromarray(bm).transform((max(2,int(im.shape[1]/s_)),max(2,int(im.shape[0]/s_))),Image.AFFINE,((x1-x0)/int(im.shape[1]/s_)*bx,0,(x0-be[0])*bx,0,(y1-y0)/int(im.shape[0]/s_)*by,(y0-be[1])*by),Image.BICUBIC)).astype(np.float32)
    ipx=40075*(x1-x0)/im.shape[1]              # km per image pixel
    lin=lambda q:(q/255.)**2.2
    if r in ('main','wide','ganga'):
        base=lin(crop(1)); g=lin(im.astype(np.float32)).mean(-1)+.004; det=np.clip(g/box(g,8 if r=='ganga' else 3),.5,1.8)**(.8 if r=='ganga' else .55)
        res=base*det[...,None]
    else:
        s_=max(1,int(round(1.2/ipx))); lo=np.stack([box(lin(crop(s_))[...,k],3) for k in range(3)],-1)+.003
        sm=lin(np.asarray(big.resize((lo.shape[1],lo.shape[0]),Image.BOX)).astype(np.float32)); ls=np.stack([box(sm[...,k],3) for k in range(3)],-1)+.003
        ra=np.clip(lo/ls,.25,4.); ra=np.stack([np.asarray(Image.fromarray(ra[...,k]).resize((im.shape[1],im.shape[0]),Image.BICUBIC)) for k in range(3)],-1)
        res=lin(im.astype(np.float32))*ra
    im=(np.clip(res,0,1)**(1/2.2)*255+.5).astype(np.uint8); big=Image.fromarray(im)
    big.save(f'{OUT}/{r}.jpg',quality=93,subsampling=0)
    d=dict(img=ext,imgSize=[im.shape[1],im.shape[0]],h=ext2,hSize=[W,H])
    if zn:
        n,e=stitch('night',b,zn); Image.fromarray(n).save(f'{OUT}/{r}_night.jpg',quality=92); d['night']=e
    return r,d
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True); ONLY=sys.argv[1:] or list(REG)
    with c.ProcessPoolExecutor(4) as p: res=dict(p.map(one,ONLY))
    if len(ONLY)<len(REG): res={**json.load(open(f'{OUT}/index.json')),**res}
    json.dump(res,open(f'{OUT}/index.json','w'))
    print({k:(v['imgSize'],v['hSize']) for k,v in res.items()})
    g=json.load(open(os.path.join(T,'..','geo','ne_10m_admin_0_countries_ind.geojson'),encoding='utf8'))
    f=[x for x in g['features'] if x['properties'].get('ADM0_A3')=='IND'][0]['geometry']
    rings=[p[0] for p in (f['coordinates'] if f['type']=='MultiPolygon' else [f['coordinates']])]
    rings=[[ [round(x,4),round(y,4)] for x,y in q[::2]] for q in rings if len(q)>60]
    json.dump(rings,open(f'{OUT}/india.json','w')); al=np.concatenate([np.array(q) for q in rings])
    print('India rings',len(rings),'lat max',al[:,1].max(),'lon range',al[:,0].min(),al[:,0].max())
