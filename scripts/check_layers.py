"""Check every rendered layer clip against the plan: python check_layers.py  (length, start, fps, size, pixel format, nothing missing or extra)"""
import json,os,subprocess,sys,tempfile
from concurrent.futures import ThreadPoolExecutor
P=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); FP=os.environ.get('FFPROBE_PATH','ffprobe')
t=os.path.join(tempfile.gettempdir(),'ij_list.json'); subprocess.run(['node','capture.mjs','layers',t,'0','1','fx'],cwd=P+'/web',env={**os.environ,'LIST':'1'},check=True,capture_output=True); L=json.load(open(t))
want={}
for l in ('earth','route','clouds','vehicle','fx','hud','labels'):
    for n,a,b in L['SL' if l=='labels' else 'S']: want[f"{l}/{l.upper()}_{n}.mov"]=(l,b-a)
have={f"{l}/{f}" for l in ('earth','route','clouds','vehicle','fx','hud','labels') for f in os.listdir(f'{P}/layers/{l}')}
def chk(k):
    l,n=want[k]; r=subprocess.run([FP,'-v','error','-select_streams','v:0','-count_packets','-show_entries','stream=width,height,pix_fmt,r_frame_rate,nb_read_packets,start_time','-of','json',f'{P}/layers/{k}'],capture_output=True,text=True)
    if r.stderr or not r.stdout.strip(): return k,r.stderr[:120] or 'no output'
    s=json.loads(r.stdout)['streams'][0]; e=[]
    if int(s['nb_read_packets'])!=n: e.append(f"frames {s['nb_read_packets']} want {n}")
    if float(s['start_time'])!=0: e.append('start '+s['start_time'])
    if s['r_frame_rate']!='60/1' or (s['width'],s['height'])!=(1080,1920): e.append(str(s))
    if ('yuva' in s['pix_fmt'])!=(l!='earth'): e.append('alpha '+s['pix_fmt'])
    return k,'; '.join(e)
with ThreadPoolExecutor(6) as x: bad=[r for r in x.map(chk,[k for k in want if k in have]) if r[1]]
print('expected',len(want),'found',len(have&set(want)),'missing',len(set(want)-have),sorted(set(want)-have)[:4],'extra',sorted(have-set(want))[:6]); print('bad',len(bad),bad[:8])
