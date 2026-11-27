"""Голос ElevenLabs для каждого клипа из script.py → voice/<id>.wav (48 кГц моно) + voice/durations.json.
Ключ подставляет прокси окружения (заголовок xi-api-key); в скрипте ключа нет.
  python tts_eleven.py            # только недостающие клипы
  python tts_eleven.py h1 d1_0_tr # перегенерировать эти
"""
import os, sys, json, subprocess, urllib.request
import numpy as np, soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__)); PROJ = os.environ.get('PROJ', os.getcwd()); sys.path.insert(0, HERE)
import script as S

VOICE = 'XCV7OOxwKwPMAdSwpD4R'            # голос, выбранный пользователем 27.11 (замена прежнего)
MODEL = 'eleven_multilingual_v2'
SETTINGS = dict(stability=0.62, similarity_boost=0.8, style=0.1, use_speaker_boost=True, speed=0.9)
OUT = os.path.join(PROJ, 'voice')


def tts(text, mp3):
    body = json.dumps(dict(text=text, model_id=MODEL, voice_settings=SETTINGS, language_code='ru', seed=7)).encode()
    req = urllib.request.Request('https://api.elevenlabs.io/v1/text-to-speech/%s?output_format=mp3_44100_128' % VOICE, body,
                                 {'Content-Type': 'application/json', 'xi-api-key': os.environ.get('ELEVEN_KEY', 'proxy-injected')})
    with urllib.request.urlopen(req, timeout=120) as r, open(mp3, 'wb') as f: f.write(r.read())


def to_wav(mp3, wav):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp3, '-ac', '1', '-ar', '48000', wav], check=True)
    x, sr = sf.read(wav)
    # trim silence at both ends (−50 dBFS), keep 40 ms
    a = np.abs(x); thr = 10 ** (-50 / 20); idx = np.nonzero(a > thr)[0]
    if len(idx):
        i0 = max(0, idx[0] - int(.04 * sr)); i1 = min(len(x), idx[-1] + int(.06 * sr)); x = x[i0:i1]
    sf.write(wav, x, sr, subtype='PCM_24')
    return len(x) / sr


def main():
    os.makedirs(OUT, exist_ok=True)
    want = set(sys.argv[1:])
    cl = S.clips(); dur_path = os.path.join(OUT, 'durations.json')
    dur = json.load(open(dur_path)) if os.path.exists(dur_path) else {}
    for cid, text in cl.items():
        wav = os.path.join(OUT, cid + '.wav')
        if os.path.exists(wav) and cid not in want and cid in dur: continue
        mp3 = os.path.join(OUT, cid + '.mp3')
        tts(text, mp3); dur[cid] = round(to_wav(mp3, wav), 3)
        print('%-8s %5.2fs  %s' % (cid, dur[cid], text), flush=True)
    json.dump(dur, open(dur_path, 'w'), ensure_ascii=False, indent=1)
    print('total voice', round(sum(dur[c] for c in cl), 1), 's')


if __name__ == '__main__':
    main()
