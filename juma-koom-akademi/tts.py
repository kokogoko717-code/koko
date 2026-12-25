"""Кыргызский голос (ElevenLabs v3, голос проекта) -> voice/<id>.wav; готовые клипы не перегенерируются."""
import json,os,subprocess,urllib.request
from concurrent.futures import ThreadPoolExecutor
P=os.path.dirname(os.path.abspath(__file__));C=json.load(open(P+'/content.json'))
def go(l):
    w=f"{P}/voice/{l['id']}.wav"
    if os.path.exists(w): return
    b=dict(text=l['say'],model_id='eleven_v3',language_code='ky',seed=7,voice_settings=dict(stability=.5,similarity_boost=.8))
    r=urllib.request.Request('https://api.elevenlabs.io/v1/text-to-speech/XCV7OOxwKwPMAdSwpD4R?output_format=mp3_44100_128',json.dumps(b).encode(),{'Content-Type':'application/json','xi-api-key':'proxy-injected'})
    open(w[:-3]+'mp3','wb').write(urllib.request.urlopen(r,timeout=100).read())
    subprocess.run(['ffmpeg','-v','error','-y','-i',w[:-3]+'mp3','-af','silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,loudnorm=I=-16:TP=-1.5','-ac','1','-ar','48000',w],check=True)
list(ThreadPoolExecutor(3).map(go,C['lines']))
