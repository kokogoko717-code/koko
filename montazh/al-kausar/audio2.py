import numpy as np,soundfile as sf,subprocess as sp
from scipy.signal import fftconvolve,butter,sosfilt
T0,T1=.4,42.9
sp.run(['ffmpeg','-v','error','-y','-ss',str(T0),'-to',str(T1),'-i','w2/a.wav','-af','highpass=f=80,volume=22.6dB,afftdn=nr=16:nf=-38:tn=1,equalizer=f=280:t=q:w=1.1:g=-2.5,equalizer=f=3200:t=q:w=1:g=2.5,treble=g=1.5:f=9000,deesser=i=0.3,acompressor=threshold=-24dB:ratio=2.5:attack=15:release=220:makeup=3dB','-ar','48000','-c:a','pcm_f32le','w2/c.wav'],check=True)
x,s=sf.read('w2/c.wav',dtype='float64');rng=np.random.default_rng(3)
n=int(1.5*s);t=np.arange(n)/s;out=[]
sos=butter(2,[250,4500],'band',fs=s,output='sos')
for c in range(2):
    ir=rng.standard_normal(n)*np.exp(-t*5.2);ir[:int(.022*s)]=0;ir=sosfilt(sos,ir);ir/=np.sqrt((ir**2).sum())
    out.append(x+.17*fftconvolve(x,ir)[:len(x)])
y=np.stack(out,1);k=int(.25*s);y[:k]*=np.linspace(0,1,k)[:,None];k=int(.9*s);y[-k:]*=(np.linspace(1,0,k)**1.5)[:,None]
sf.write('w2/r.wav',y/np.abs(y).max()*.7,s,subtype='FLOAT')
import re,json
f='loudnorm=I=-14:TP=-1.5:LRA=11'
e=sp.run(['ffmpeg','-hide_banner','-i','w2/r.wav','-af',f+':print_format=json','-f','null','-'],capture_output=True,text=True).stderr
j=json.loads(e[e.rindex('{'):e.rindex('}')+1])
sp.run(['ffmpeg','-v','error','-y','-i','w2/r.wav','-af',f"{f}:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}",'-ar','48000','w2/final.wav'],check=True)
