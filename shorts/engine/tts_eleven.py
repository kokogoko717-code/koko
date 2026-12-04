"""Голос ElevenLabs для каждого клипа (арабский клип d1_0_tr — см. ниже) из script.py → voice/<id>.wav (48 кГц моно) + voice/durations.json.
Ключ подставляет прокси окружения (заголовок xi-api-key); в скрипте ключа нет.
  python tts_eleven.py            # только недостающие клипы
  python tts_eleven.py h1 d1_0_tr # перегенерировать эти
"""
import os, sys, json, subprocess, urllib.request
import numpy as np, soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__)); PROJ = os.environ.get('PROJ', os.getcwd()); sys.path.insert(0, HERE)
import script as S

VOICE = S.C.get('voice', 'XCV7OOxwKwPMAdSwpD4R')   # по умолчанию голос «Путь к Раю» (27.11); второй (английский) канал задаёт свой в content.json
LANG = S.C.get('lang', 'ru')
MODEL = 'eleven_multilingual_v2'
SETTINGS = dict(stability=0.62, similarity_boost=0.8, style=0.1, use_speaker_boost=True, speed=0.9)
OUT = os.path.join(PROJ, 'voice')


def tts(text, mp3, lang=None, seed=7, settings=None):
    body = json.dumps(dict(text=text, model_id=MODEL, voice_settings=settings or SETTINGS, language_code=lang or LANG, seed=seed)).encode()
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


# ---------- арабский голос (просьба пользователя 4.12)
# Аят/сура (page.quran = "94:7-8" или "2:255"): настоящее чтение Мишари Рашида аль-Афаси (everyayah Alafasy_64kbps,
#   зеркало QuranHub на GitHub), каждый файл сверяется по md5 с 000_checksum.md5.
# Дуа/хадис (page.ar, без quran): ElevenLabs читает арабский текст с огласовками; затем распознавание речи (faster-whisper)
#   и сверка с текстом: при расхождении — до 3 попыток с другим seed, иначе ошибка (не публиковать).
AFASY = 'https://raw.githubusercontent.com/QuranHub/quran-audio-hafs-alafasy/main/verses/'
AR_SETTINGS = dict(stability=0.75, similarity_boost=0.8, style=0.0, use_speaker_boost=True, speed=0.85)
import re, hashlib, difflib


def _get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'curl/8'}), timeout=120) as r: return r.read()


def quran_audio(ref, wav):
    s, a = ref.split(':'); a0, a1 = (a.split('-') + [a])[:2]; s, a0, a1 = int(s), int(a0), int(a1)
    cache = os.path.expanduser('~/.cache/alafasy'); os.makedirs(cache, exist_ok=True)
    md5f = os.path.join(cache, '000_checksum.md5')
    if not os.path.exists(md5f): open(md5f, 'wb').write(_get(AFASY + '000_checksum.md5'))
    sums = {l.split('/')[-1].strip(): l.split()[0] for l in open(md5f) if '/' in l}
    parts = []
    for n in range(a0, a1 + 1):
        name = '%03d%03d.mp3' % (s, n); p = os.path.join(cache, name)
        if not os.path.exists(p): open(p, 'wb').write(_get(AFASY + name))
        if hashlib.md5(open(p, 'rb').read()).hexdigest() != sums.get(name): os.remove(p); raise SystemExit('md5 не совпал: ' + name)
        parts.append(p)
    flt = ''.join('[%d]' % i for i in range(len(parts))) + 'concat=n=%d:v=0:a=1' % len(parts)
    args = ['ffmpeg', '-v', 'error', '-y'] + sum([['-i', p] for p in parts], []) + ['-filter_complex', flt, '-ac', '1', '-ar', '48000', wav[:-4] + '.src.wav']
    subprocess.run(args, check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav[:-4] + '.src.wav', '-af', 'loudnorm=I=-16:TP=-1.5', '-ar', '48000', '-c:a', 'pcm_s24le', wav], check=True)
    print('  Коран %s: чтение аль-Афаси, %d файл(ов), md5 OK' % (ref, len(parts)))


def _skel(x):   # арабский «скелет»: без огласовок, алифы/я/та-марбута унифицированы, только буквы
    x = re.sub('[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]', '', x)
    for a, b in (('[إأآٱ]', 'ا'), ('ى', 'ي'), ('ة', 'ه'), ('ؤ', 'و'), ('ئ', 'ي')): x = re.sub(a, b, x)
    return re.sub('[^\u0621-\u064A]', '', x)


_WH = None
def stt_ar(wav):   # локальная проверка: faster-whisper small (CT2 int8 в ~/.cache/whisper-small-ct2, из npm @skillninja/shortmovie-telop-model-p0..p3, sha256 сверен); у ключа ElevenLabs нет права speech_to_text
    global _WH
    if _WH is None:
        from faster_whisper import WhisperModel
        _WH = WhisperModel(os.environ.get('WHISPER_DIR', os.path.expanduser('~/.cache/whisper-small-ct2')), device='cpu', compute_type='int8')
    segs, _ = _WH.transcribe(wav, language='ar', beam_size=5)
    return ' '.join(s.text for s in segs)


def arabic_tts(text, wav):
    text = text.replace('ﷺ', 'صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ')
    best = None
    for k, seed in enumerate((7, 21, 42)):
        mp3 = wav[:-4] + '.mp3'; tts(text, mp3, lang='ar', seed=seed, settings=AR_SETTINGS); d = to_wav(mp3, wav)
        heard = stt_ar(wav); r = difflib.SequenceMatcher(None, _skel(text), _skel(heard)).ratio()
        print('  арабский TTS (seed %d): сходство с текстом %.0f%%  | услышано: %s' % (seed, r * 100, heard))
        if best is None or r > best[0]: best = (r, seed)
        if r >= .85: return d
    raise SystemExit('Арабская озвучка не прошла проверку (лучшее сходство %.0f%%) — не публиковать, проверить вручную.' % (best[0] * 100))


def main():
    os.makedirs(OUT, exist_ok=True)
    want = set(sys.argv[1:])
    cl = S.clips(); dur_path = os.path.join(OUT, 'durations.json')
    dur = json.load(open(dur_path)) if os.path.exists(dur_path) else {}
    for cid, text in cl.items():
        wav = os.path.join(OUT, cid + '.wav')
        if os.path.exists(wav) and cid not in want and cid in dur: continue
        mp3 = os.path.join(OUT, cid + '.mp3')
        page = getattr(S, 'P', None) if cid == 'd1_0_tr' else None
        if page is not None and page.get('quran'):
            quran_audio(page['quran'], wav); x, sr = sf.read(wav); dur[cid] = round(len(x) / sr, 3)
        elif page is not None and page.get('ar') and S.C.get('voice_ar', 'tts') == 'tts':
            dur[cid] = round(arabic_tts(' '.join(page.get('ar_v') or page['ar']), wav), 3)
        else:
            tts(text, mp3); dur[cid] = round(to_wav(mp3, wav), 3)
        print('%-8s %5.2fs  %s' % (cid, dur[cid], text), flush=True)
    json.dump(dur, open(dur_path, 'w'), ensure_ascii=False, indent=1)
    print('total voice', round(sum(dur[c] for c in cl), 1), 's')


if __name__ == '__main__':
    main()
