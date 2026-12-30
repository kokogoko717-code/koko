"""Голоса для «Как научиться?»: русский — ElevenLabs XCV7OOxwKwPMAdSwpD4R; арабский хадис (Муслим 798) — ElevenLabs ar
с проверкой распознаванием ≥85 % (tts_eleven.arabic_tts). Пишет voice/<id>.wav и voice/dur.json. Кэш: готовые файлы не пересоздаются."""
import os, sys, json, types, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.modules['script'] = types.ModuleType('script'); sys.path.insert(0, os.path.join(ROOT, 'shorts', 'engine'))
import tts_eleven as T
L = json.load(open(os.path.join(HERE, 'lines.json')))
vd = os.path.join(HERE, 'voice'); dur = {}
for k, v in L.items():
    wav = os.path.join(vd, k + '.wav')
    if not os.path.exists(wav):
        if k == 'hadith_f': continue
        if k == 'ar': T.arabic_tts(v, wav)
        else: T.tts(v, wav[:-4] + '.mp3'); T.to_wav(wav[:-4] + '.mp3', wav)
    dur[k] = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav]))
json.dump(dur, open(os.path.join(vd, 'dur.json'), 'w'), indent=1); print(dur)
