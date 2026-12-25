"""Голос + тихая ночь + щелчок лампы и звон света (без музыки) -> out/mix.wav"""
import json,os,sys,numpy as np,soundfile as sf
P=os.path.dirname(os.path.abspath(__file__));LIB=os.environ.get('LIB','/root/lemo-opuscar');sys.path.insert(0,LIB+'/core/audio')
import sfx as S
from sfx import SR,bp,hp,lp
T=json.load(open(P+'/timeline.json'));N=int(T['DUR']*SR);tt=np.arange(N)/SR;R=np.random.default_rng(3)
voice=np.zeros(N);L={l['id']:l for l in T['lines']}
for l in T['lines']:
    x,_=sf.read(f"{P}/voice/{l['id']}.wav");i=int(l['t0']*SR);voice[i:i+len(x)]+=x[:N-i]
voice=S.compress(voice/np.abs(voice).max()*.9,thr=.22,ratio=2.5)*.62
out=np.stack([voice,voice],1)
def put(x,t,g,pan=0):
    i=int(t*SR);n=min(len(x),N-i);a=(pan+1)*np.pi/4;out[i:i+n]+=x[:n,None]*g*np.array([np.cos(a),np.sin(a)])*1.414
def bell(f,d=2.6):
    k=np.arange(int(d*SR))/SR;return sum(np.sin(2*np.pi*f*m*k)*a*np.exp(-k*q) for m,a,q in((1,1,2),(2.76,.35,4),(5.4,.12,7)))*np.minimum(k/.004,1)
air=lp(R.standard_normal(N),400);air/=air.std();out+=np.stack([air,np.roll(air,991)],1)*.006
for k,(f,rt,pan) in enumerate(((4400,1.3,-.6),(4900,1.05,.6))):
    t=1.5+k
    while t<T['DUR']-.6:
        for j in range(4):
            q=np.arange(int(.018*SR))/SR;put(np.sin(2*np.pi*f*q)*np.sin(np.pi*q/.018)**2,t+j*.032,.006,pan)
        t+=(.85+.3*R.random())/rt
click=hp(R.standard_normal(int(.05*SR)),2500)*np.exp(-np.arange(int(.05*SR))/SR/.008);put(click,.15,.09)
for i in range(5): put(bell([523,659,784,988,1175][i]),.35+i*.3,.035,(-.6+.3*i))
rustle=bp(R.standard_normal(int(1.*SR)),1800,7000)*np.hanning(int(1.*SR))
for t in(L.get('v3',L['v4'])['t0']-.8,T['end']-.8): put(rustle,t,.035)
d=L['v4']['t1']-L['v4']['t0']
for f,q in zip((659,784,988),(.30,.52,.74)): put(bell(f),L['v4']['t0']+d*q,.022,0)
e=T['end']
for f,t in((523,.6),(784,.95),(1047,1.7)): put(bell(f,3),e+t,.03)
out*=np.minimum(1,(T['DUR']-tt)/.8)[:,None];out=np.stack([S.limit(out[:,c],.95) for c in(0,1)],1)
sf.write(P+'/out/mix.wav',out,SR,subtype='PCM_24')
