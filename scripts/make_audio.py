"""Original score + sound design, synthesised from scratch (no samples). 120 BPM: 1 beat = 30 frames."""
import json,os,sys,wave,numpy as np
SR=48000; B=SR//2; R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); T=json.load(open(R+'/data/timing.json'))
N=T['frames']*SR//60; rng=np.random.default_rng(11); f2s=lambda f:int(f*SR//60)
def bp(x,lo,hi,o=2):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR)+1e-6; X*=1/np.sqrt(1+(lo/f)**(2*o))/np.sqrt(1+(f/hi)**(2*o)); return np.fft.irfft(X,len(x))
def t(n): return np.arange(n)/SR
def env(n,a,d,p=1.): x=t(n); return np.minimum(1,x/a)*np.exp(-np.maximum(0,x-a)/d)**p
def add(buf,x,at,g=1.,pan=0.):
    at=int(at); x=np.atleast_2d(x); x=np.vstack([x[0],x[0]]) if x.shape[0]==1 else x; s=max(0,-at); e=min(x.shape[1],buf.shape[1]-at)
    if e>s: buf[0,at+s:at+e]+=x[0,s:e]*g*np.cos((pan+1)*np.pi/4)*1.414; buf[1,at+s:at+e]+=x[1,s:e]*g*np.sin((pan+1)*np.pi/4)*1.414
def verb(x,sec=2.4,wet=.3,lo=250,hi=7000):
    n=int(sec*SR); ir=np.stack([bp(rng.standard_normal(n),lo,hi)*np.exp(-t(n)/(sec/5)) for _ in (0,1)]); ir/=np.sqrt((ir**2).sum(1,keepdims=True)); m=x.shape[1]+n; L=2**int(np.ceil(np.log2(m)))
    return x+wet*np.stack([np.fft.irfft(np.fft.rfft(x[c],L)*np.fft.rfft(ir[c],L),L)[:x.shape[1]] for c in (0,1)])
def delay(x,s,fb=.42,k=4): 
    o=x.copy(); 
    for i in range(1,k+1): d=int(s*i); y=np.zeros_like(x); y[:,d:]=x[:,:-d]; o+=(y[::-1] if i%2 else y)*fb**i
    return o
hz=lambda m:440*2**((m-69)/12)
def saw(f,n,h=14,det=0): x=t(n); return sum(np.sin(2*np.pi*f*(1+det)*k*x+k)/k for k in range(1,h+1) if f*k<15000)
def save(p,x):
    os.makedirs(os.path.dirname(p),exist_ok=True); y=(np.clip(x,-1,1)*32767).astype('<i2').T.tobytes(); w=wave.open(p,'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(y); w.close()
# ---- arrangement in beats ----
END=T['end']//30; TOT=T['frames']//30
full=lambda b: (4<=b<84) or (108<=b<END); hat=lambda b:(20<=b<84) or (108<=b<END); clap=lambda b:(36<=b<84) or (108<=b<END); brk=lambda b:84<=b<108
CH=[(47,[59,62,66,69]),(43,[59,62,67,71]),(50,[57,62,66,69]),(45,[57,61,64,69])]   # Bm7 G D A
chord=lambda b:CH[((b-4)//4)%4]
def drums():
    o=np.zeros((2,N)); n=int(.42*SR); x=t(n); kick=np.sin(2*np.pi*(48*x+ (150-48)*.028*(1-np.exp(-x/.028))))*np.exp(-x/.15)+.35*bp(rng.standard_normal(n),1500,7000)*np.exp(-x/.004)
    m=int(.3*SR); cl=sum(np.roll(bp(rng.standard_normal(m),900,6500)*np.exp(-t(m)/.07),k) for k in (0,420,900))/2.2; h=int(.09*SR); hh=[bp(rng.standard_normal(h),7500,16000)*np.exp(-t(h)/d) for d in (.018,.04)]
    for b in range(TOT):
        s=b*B
        if full(b): add(o,kick,s,.85)
        if clap(b) and b%2==1: add(o,cl,s,.42)
        if hat(b):
            add(o,hh[1],s+B//2,.34,.15)
            for q in range(4): add(o,hh[0],s+q*B//4,.13+.05*(q%2),-.25+.5*(q%2))
        if clap(b) and b%4==3: add(o,cl,s+3*B//4,.16,.3)
    for b0,b1 in ((100,108),(16,20),(32,36)):                                        # builds into the next section
        k=0; b=b0
        while b<b1: add(o,cl,int(b*B),.10+.26*(b-b0)/(b1-b0)); b+=.5 if b<(b0+b1)/2 else .25
    return verb(o,1.0,.10)
duck=np.ones(N); 
for b in range(TOT):
    if full(b): s=b*B; n=min(B,N-s); duck[s:s+n]=.30+.70*np.minimum(1,(t(n)/.30))**1.4
def bass():
    o=np.zeros((2,N))
    for b in range(4,TOT-14):
        if brk(b) and b<100: continue
        r=chord(b)[0]-12
        for q,g in ((1,.8),(2,1),(3,.75)):
            n=int(.13*SR if q!=2 else .22*SR); f=hz(r+ (12 if q==3 and b%4==3 else 0)); x=np.sin(2*np.pi*f*t(n))+.35*bp(saw(f*2,n,8),60,900); add(o,x*env(n,.004,.12),b*B+q*B//4,.40*g)
    n=int(7*SR); add(o,np.sin(2*np.pi*hz(35)*t(n))*env(n,.01,2.2),END*B,.5); return o*duck
def pads():
    o=np.zeros((2,N))
    for b in range(0,TOT,4):
        r,c=chord(max(b,4)) if b<END else ((43,[55,59,62,67,71]) if b<END+8 else (50,[57,62,66,69,74])); n=int(4.6*B); a=np.minimum(1,t(n)/.35)*np.minimum(1,(n-np.arange(n))/(.5*SR))
        br=900+ (1500 if full(b) else 700) + (900*(b-84)/24 if brk(b) else 0)+(1500 if b>=END else 0)
        for i,m in enumerate(c): 
            for d,p in ((-.0022,-.7),(.0022,.7)): add(o,bp(saw(hz(m),n,12,d),120,br)*a,b*B,.045,p*(.4+.15*i))
    return verb(o*(.45+.55*duck),3.2,.45)
def pluck():
    o=np.zeros((2,N)); pat=[0,2,1,3,2,4,3,1,0,3,2,4,1,3,2,3]
    for b in range(4,END):
        c=chord(b)[1]; sc=c+[c[0]+12,c[1]+12]; g=.17 if not brk(b) else .20
        for q in range(4):
            i=(b%4)*4+q; m=sc[pat[i]]+12; n=int(.38*SR); f=hz(m); x=(np.sin(2*np.pi*f*t(n))+.45*np.sin(4*np.pi*f*t(n))*np.exp(-t(n)/.05)+.18*np.sin(6*np.pi*f*t(n))*np.exp(-t(n)/.03)); add(o,x*env(n,.002,.11),b*B+q*B//4,g*(1.15 if q==0 else .8),-.45+.3*(i%4))
    return verb(delay(o,.75*B,.36,4),2.2,.30)*(.6+.4*duck)
def lead():
    o=np.zeros((2,N)); A=[(0,78,1.5),(1.5,76,.5),(2,74,1),(3,71,1),(4,74,1.5),(5.5,76,.5),(6,79,2),(8,78,1.5),(9.5,76,.5),(10,74,1),(11,69,1),(12,73,1.5),(13.5,74,.5),(14,76,2)]
    for b0 in (36,52,68,108,124):
        for (p,m,l) in A:
            if b0+p>=END or (b0<84<=b0+p): continue
            n=int((l*.95+.25)*B); x=t(n); v=1+.0035*np.sin(2*np.pi*5.4*x)*np.minimum(1,x/.3); ph=2*np.pi*np.cumsum(hz(m)*v)/SR; w=np.sin(ph)+.30*np.sin(2*ph)+.16*np.sin(3*ph)+.05*bp(rng.standard_normal(n),2000,6000)
            add(o,w*np.minimum(1,x/.018)*np.minimum(1,(n-np.arange(n))/(.12*SR))*(.55+.45*np.exp(-x/.5)),int((b0+p)*B),.115)
    for p,m in ((0,79),(2,78),(4,81),(6,86)): n=int(3*SR); add(o,(np.sin(2*np.pi*hz(m)*t(n))+.3*np.sin(4*np.pi*hz(m)*t(n)))*env(n,.004,.8),int((END+p)*B),.12)
    return verb(delay(o,.75*B,.34,4),2.8,.40)
# ---- sound design ----
def whoosh(n,peak,lo=250,hi=5200,seed=0):
    x=np.arange(n)/n; e=np.where(x<peak,(x/peak)**2.6,np.exp(-(x-peak)*7)); s=rng.standard_normal((2,n)); a=np.stack([bp(q,lo,hi*.35) for q in s]); b=np.stack([bp(q,hi*.35,hi) for q in s]); return (a+b*np.clip(e*1.3,0,1)*1.2)*e
def boom(n,f=46): x=t(n); return np.sin(2*np.pi*(f*x+70*.05*(1-np.exp(-x/.05))))*np.exp(-x/.33)
def vehicle(m,n,i):
    x=t(n); u=np.arange(n)/n; mv=np.sin(np.pi*u)**.7; fade=np.minimum(1,np.minimum(np.arange(n),n-np.arange(n))/(.05*SR)); nz=lambda lo,hi:np.stack([bp(rng.standard_normal(n),lo,hi) for _ in (0,1)])
    def eng(f0,f1,h=9,j=.01): f=f0+(f1-f0)*mv; ph=2*np.pi*np.cumsum(f*(1+j*np.sin(2*np.pi*9*x)))/SR; return sum(np.sin(k*ph+k*k)/k**1.1 for k in range(1,h))
    if m=='flight': f=np.cumsum(1500+900*mv)/SR; y=nz(90,900)*1.0+nz(900,4200)*.40*mv+.035*np.sin(2*np.pi*f)*mv; pan=np.stack([1-.55*u,.45+.55*u]); y=y*pan*(.25+.75*mv)
    elif m=='bus': y=np.stack([eng(38,66)]*2)*.30+nz(60,500)*.50*mv; 
    elif m=='car': y=np.stack([eng(58,128,11)]*2)*.26+nz(200,2400)*.30*mv
    elif m=='bike':
        r=np.cumsum(9+11*mv)/SR; p=np.exp(-(r%1)*7.5)*(1-np.exp(-(r%1)*90)); k=np.sin(2*np.pi*np.cumsum(64+26*mv)/SR)+.5*np.sin(2*np.pi*np.cumsum(131+50*mv)/SR); y=np.stack([bp(k*p,40,1400)*1.5+bp(rng.standard_normal(n)*p,200,2200)*.7]*2)
    elif m=='train':
        y=nz(70,600)*.45*mv; c=int(.05*SR); ck=bp(rng.standard_normal(c),500,3500)*np.exp(-t(c)/.012); b=np.zeros((2,n))
        for s in np.arange(0,n/SR,.25): [add(b,ck,(s+d)*SR,.9*g) for d,g in ((0,1),(.07,.7))]
        y=y+b*.55*(.3+.7*mv); h=int(min(.75*SR,n)); q=sum(np.sin(2*np.pi*f*t(h)) for f in (311,370,466))*np.minimum(1,t(h)/.05)*np.minimum(1,(h-np.arange(h))/(.2*SR)); add(y,q,int(.05*SR),.10)
    else:
        y=nz(250,3000)*.34*(.5+.5*np.sin(2*np.pi*.9*x))*mv+nz(40,200)*.6; h=int(min(1.1*SR,n)); q=sum(np.sin(2*np.pi*f*t(h)+f) for f in (87,110,131,174,220))*np.minimum(1,t(h)/.10)*np.minimum(1,(h-np.arange(h))/(.35*SR)); 
        if i in (3,6): add(y,q,int(.04*SR),.13)
    y=y/np.sqrt((y**2).mean()+1e-9)*.085; return y*fade
if __name__=='__main__':
    A=R+'/audio/'; import concurrent.futures as cf
    with cf.ProcessPoolExecutor(5) as ex: q={k:ex.submit(f) for k,f in (('MUSIC_1_Drums',drums),('MUSIC_2_Bass',bass),('MUSIC_3_Pads',pads),('MUSIC_4_Pluck',pluck),('MUSIC_5_Lead',lead))}; S={k:v.result() for k,v in q.items()}
    fx=np.zeros((2,N)); n=int(2.0*SR); d=whoosh(int(2.25*SR),.86,120,7000); add(fx,d,0,.42); x=t(n); add(fx,np.sin(2*np.pi*np.cumsum(120+900*(x/2)**3)/SR)*(x/2)**2,0,.10); add(fx,verb(np.stack([boom(3*SR,40)]*2),2.5,.25),2*SR,.48)
    add(fx,whoosh(4*SR,.96,200,9000),104*B,.22); add(fx,boom(2*SR,42),108*B,.34); add(fx,whoosh(int(1.6*SR),.92,200,7000),84*B-int(1.47*SR),.18)
    add(fx,whoosh(int(2.4*SR),.45,150,5000),END*B,.30); add(fx,verb(np.stack([boom(3*SR,38)]*2),3,.3),END*B,.80); add(fx,boom(2*SR,44),int((END+184/30)*B),.45); S['SFX_1_Dive_Build_Finale']=fx
    mix=sum(S.values()); veh=np.zeros((2,N)); arr=np.zeros((2,N))
    files=[]
    for l in T['legs']:
        i=l['i']; s,e=f2s(l['f0']),f2s(l['f1']); tag=f"{i+1:02d}_{l['to'].replace(' ','')}"; y=vehicle(l['mode'],e-s,i); add(veh,y,s); files.append((f'vehicle/VEH_{i+1:02d}_{l["name"]}.wav',y,s))
        z=np.zeros((2,SR)); add(z,whoosh(int(.62*SR),.80),0,.17+.05*(l['d']>500)); h=int(.5*SR); k=bp(rng.standard_normal(h),1800,9000)*np.exp(-t(h)/.012)*.10; add(z,k,B); add(z,boom(h,52),B,.17); m=[78,81,83,86][i%4]; add(z,(np.sin(2*np.pi*hz(m)*t(h))+.4*np.sin(2*np.pi*hz(m+12)*t(h)))*env(h,.002,.10),B,.085); z*=np.minimum(1,(SR-np.arange(SR))/(.06*SR)); add(arr,z,s*0+f2s(l['f1'])-B); files.append((f'arrival/HIT_{tag}.wav',z,f2s(l['f1'])-B))
    mix=mix+veh+arr
    # one shared limiter curve for every stem -> the separate tracks sum to a clean, limited mix
    g0=.66; pk=np.abs(mix*g0).max(0); C=.86; blk=48; nb=len(pk)//blk; p=pk[:nb*blk].reshape(nb,blk).max(1); need=np.minimum(1,C/np.maximum(p,1e-6))
    W=6; hold=np.array([need[max(0,k-W):k+W+1].min() for k in range(nb)]); ker=np.hanning(2*W+3)[1:-1]; ker/=ker.sum(); sm=np.convolve(np.pad(hold,W,mode='edge'),ker,'valid')
    gc=np.interp(np.arange(N),np.arange(nb)*blk+blk/2,sm)*g0
    for k,v in S.items(): save(A+('music/' if k[0]=='M' else '')+k+'.wav',v*gc)
    for p_,v,at in files: save(A+p_,v*gc[at:at+v.shape[1]])
    out=mix*gc; save(A+'REFERENCE_full_mix.wav',out); print('peak',round(float(np.abs(out).max()),3),'max reduction dB',round(float(20*np.log10(sm.min())),1),'len',N/SR)
