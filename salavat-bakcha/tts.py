"""Голос: кыргызча (eleven_v3) жана арабча салават (multilingual_v2 + whisper менен текшерүү, >= 85 %). Даяр клиптер кайра жазылбайт."""
import json,os,subprocess,sys,urllib.request,types
from concurrent.futures import ThreadPoolExecutor
P=os.path.dirname(os.path.abspath(__file__));V=P+'/voice';os.makedirs(V,exist_ok=True)
C=json.load(open(P+'/content.json'))
def req(text,model,lang,seed,st):
    b=dict(text=text,model_id=model,language_code=lang,seed=seed,voice_settings=st)
    r=urllib.request.Request('https://api.elevenlabs.io/v1/text-to-speech/XCV7OOxwKwPMAdSwpD4R?output_format=mp3_44100_128',json.dumps(b).encode(),{'Content-Type':'application/json','xi-api-key':'proxy-injected'})
    return urllib.request.urlopen(r,timeout=100).read()
def wav(mp3,w): subprocess.run(['ffmpeg','-v','error','-y','-i',mp3,'-af','silenceremove=start_periods=1:start_threshold=-48dB,areverse,silenceremove=start_periods=1:start_threshold=-48dB,areverse,loudnorm=I=-16:TP=-1.5','-ac','1','-ar','48000',w],check=True)
def ky(l):
    w=f"{V}/{l['id']}.wav"
    if not os.path.exists(w): open(w[:-3]+'mp3','wb').write(req(l['say'],'eleven_v3','ky',7,dict(stability=.5,similarity_boost=.8)));wav(w[:-3]+'mp3',w)
def ar(k):
    w=f'{V}/s{k}.wav'
    if not os.path.exists(w): open(w[:-3]+'mp3','wb').write(req(C['salawat']['ar'],'eleven_multilingual_v2','ar',[7,21,42,77][k],dict(stability=.7,similarity_boost=.8,style=0,use_speaker_boost=True,speed=.95)));wav(w[:-3]+'mp3',w)
with ThreadPoolExecutor(3) as e: list(e.map(ky,C['lines'])); list(e.map(ar,range(4)))
rep=V+'/check.json'
if not os.path.exists(rep):
    sys.modules['script']=types.ModuleType('script');sys.path.insert(0,P+'/../shorts/engine');import tts_eleven as T,difflib
    R={}
    for k in range(4):
        h=T.stt_ar(f'{V}/s{k}.wav');R[k]=[round(difflib.SequenceMatcher(None,T._skel(C['salawat']['ar']),T._skel(h)).ratio(),3),h];print(k,R[k],flush=True)
    json.dump(R,open(rep,'w'),ensure_ascii=False)
