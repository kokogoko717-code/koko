"""content.json + длины клипов -> timeline.json, субтитры ky/en"""
import json,os,soundfile as sf
P=os.path.dirname(os.path.abspath(__file__));C=json.load(open(P+'/content.json'))
t=1.6;gap=dict(v1=1.7,v2=.9,v3=1.0,v4=1.0);L=[]
SKIP=os.environ.get('SKIP',C.get('skip','')).split(',')   # какие строки пропустить
for l in C['lines']:
    if l['id'] in SKIP: continue
    d=sf.info(f"{P}/voice/{l['id']}.wav").duration
    L.append(dict(l,t0=round(t,3),t1=round(t+d,3)));t+=d+gap[l['id']]
E=round(t,3);t+=4.2
json.dump(dict(DUR=round(t,2),end=E,lines=L),open(P+'/timeline.json','w'),ensure_ascii=False,indent=1)
f=lambda x:'%02d:%02d:%02d,%03d'%(x//3600,x%3600//60,x%60,round(x*1000)%1000)
for k,key in(('ky','sub'),('en','en')):
    open(f'{P}/subtitles_{k}.srt','w').write('\n'.join(f"{i+1}\n{f(l['t0'])} --> {f(l['t1']+.4)}\n{l[key]}\n" for i,l in enumerate(L)))
print('DUR',t)
