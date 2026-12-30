import json,os,soundfile as sf
P=os.path.dirname(os.path.abspath(__file__));C=json.load(open(P+'/content.json'));D=lambda i:sf.info(f'{P}/voice/{i}.wav').duration
T={};L=C['lines'];t=1.0
for l,g in zip(L[:3],(.9,.8,.9)): T[l['id']]=dict(l,t0=round(t,3),t1=round(t+D(l['id']),3));t+=D(l['id'])+g
N=[]
for k in range(10):
    c=f's{k%4}';N.append(dict(clip=c,t0=round(t,3),t1=round(t+D(c),3)));t+=D(c)+.55
t+=.2;l=L[3];T['e1']=dict(l,t0=round(t,3),t1=round(t+D('e1'),3));t=T['e1']['t1']+.5
json.dump(dict(DUR=round(t+6.2,2),logo=round(t,3),lines=T,counts=N,salawat=C['salawat'],brand=C['logo']),open(P+'/timeline.json','w'),ensure_ascii=False,indent=1)
f=lambda x:'%02d:%02d:%02d,%03d'%(x//3600,x%3600//60,x%60,round(x*1000)%1000)
R=[(a['t0'],a['t1'],a['sub']) for a in list(T.values())[:3]]+[(n['t0'],n['t1'],f"{k+1}. {C['salawat']['tr']}") for k,n in enumerate(N)]+[(T['e1']['t0'],T['e1']['t1'],T['e1']['sub'])]
open(P+'/subtitles_ky.srt','w').write('\n'.join(f'{i+1}\n{f(a)} --> {f(b+.3)}\n{s}\n' for i,(a,b,s) in enumerate(R)));print('DUR',t+6.2)
