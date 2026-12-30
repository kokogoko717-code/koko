"""Үн + куштар + суу + коңгуроолор (музыка жок) -> out/mix.wav"""
import json,os,sys,numpy as np,soundfile as sf
P=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.environ.get('LIB','/root/lemo-opuscar')+'/core/audio')
import sfx as S
from sfx import SR,bp,hp,lp
T=json.load(open(P+'/timeline.json'));N=int(T['DUR']*SR);tt=np.arange(N)/SR;R=np.random.default_rng(5);v=np.zeros(N)
for i,a in [(k,l) for k,l in T['lines'].items()]+[(c['clip'],c) for c in T['counts']]:
    x,_=sf.read(f'{P}/voice/{i}.wav');o=int(a['t0']*SR);v[o:o+len(x)]+=x[:N-o]
v=S.compress(v/np.abs(v).max()*.9,thr=.22,ratio=2.5)*.62;out=np.stack([v,v],1)
def put(x,t,g,pan=0):
    i=int(t*SR);n=min(len(x),N-i)
    if n<=0:return
    a=(pan+1)*np.pi/4;out[i:i+n]+=x[:n,None]*g*np.array([np.cos(a),np.sin(a)])*1.414
def bell(f,d=2.4):
    k=np.arange(int(d*SR))/SR;return sum(np.sin(2*np.pi*f*m*k)*a*np.exp(-k*q) for m,a,q in((1,1,2.2),(2.76,.3,5),(5.4,.1,9)))*np.minimum(k/.004,1)
def chirp(f0,f1,d):
    k=np.arange(int(d*SR))/SR;f=f0+(f1-f0)*k/d+220*np.sin(2*np.pi*28*k);return np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*k/d)**2
w=bp(R.standard_normal(N),350,2200);w/=w.std();w*=1+.25*np.sin(2*np.pi*.21*tt);g=np.interp(tt,[0,3,T['logo'],T['logo']+1.5],[.3,1,1,.15])
out+=np.stack([w,np.roll(w,1777)],1)*.0075*g[:,None]
t=.3
while t<T['logo']:
    f=R.uniform(2600,4600);pan=R.uniform(-.8,.8)
    for j in range(R.integers(2,6)): put(chirp(f*R.uniform(.92,1.1),f*R.uniform(.9,1.25),R.uniform(.06,.14)),t+j*.15,.014,pan)
    t+=R.uniform(.9,2.6)
SC=[523.25,587.33,659.25,783.99,880,1046.5,1174.66,1318.5,1568,1760]
for k,c in enumerate(T['counts']):
    put(bell(SC[k]),c['t0']-.12,.035,-.4+.08*k)
    for j in range(5): put(bell(SC[(k+j)%10]*2,.6),c['t0']+.5+j*.07,.005,-.5+.25*j)
h=T['lines']['h2'];d=h['t1']-h['t0'];put(bell(659),h['t0']+d*.56,.035);[put(bell(SC[j],1.2),h['t0']+d*.80+j*.07,.014,-.6+.13*j) for j in range(10)]
wh=bp(R.standard_normal(int(1.4*SR)),500,5000)*np.hanning(int(1.4*SR));put(wh,T['logo']-.2,.05)
for j in range(10): put(bell(SC[j],1.5),T['logo']+.5+j*.09,.016,-.6+.13*j)
for f,q in((523.25,1.9),(659.25,1.95),(783.99,2.0),(1046.5,2.7)): put(bell(f,3.6),T['logo']+q,.035)
out*=np.minimum(1,(T['DUR']-tt)/.9)[:,None];out=np.stack([S.limit(out[:,c],.95) for c in(0,1)],1);sf.write(P+'/out/mix.wav',out,SR,subtype='PCM_24')
