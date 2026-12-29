"""Duplicate/black/jump scan of a rendered movie at low size: python check_clip.py file [fps-note]"""
import subprocess,sys,numpy as np
import os
FF=os.environ.get('FFMPEG_PATH','ffmpeg')
p=subprocess.run([FF,'-v','error','-i',sys.argv[1],'-an','-vf','scale=90:160:flags=area','-pix_fmt','rgb24','-f','rawvideo','-'],capture_output=True).stdout
a=np.frombuffer(p,np.uint8).reshape(-1,160,90,3).astype(np.float32); d=np.abs(np.diff(a,axis=0)).mean((1,2,3)); y=a.mean((1,2,3))
print(sys.argv[1].split('/')[-1],'frames',len(a),'luma min/max',y.min().round(1),y.max().round(1),'black',np.where(y<4)[0][:10],'dups',np.where(d<.02)[0][:20],'n',int((d<.02).sum()))
m=np.array([np.median(d[max(0,i-8):i+9]) for i in range(len(d))]); r=d/(m+.35); k=np.argsort(-r)[:8]; print(' spikes (frame:ratio:diff)',[(int(i),round(float(r[i]),2),round(float(d[i]),1)) for i in k]); print(' luma steps',[(int(i),round(float(np.diff(y)[i]),1)) for i in np.argsort(-np.abs(np.diff(y)))[:5]])
