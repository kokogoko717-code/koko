"""«Петля» — короткий шортс, который хочется пересматривать (пользователь 6.12: «каждую секунду смотрели заново, бесконечно»).

Кадр 1080×1920: реалистичный фон без рисунка (огни ночного города сквозь стекло с дождём — rain, ночные огни — night,
золотой рассвет — dawn), арабский текст подсвечивается слово за словом в такт чтению, затем русский перевод тоже по словам.
Последний кадр совпадает с первым (крючок + арабский текст), фон периодичен — видео замыкается в петлю без шва.

content.json:
  kind   hadith | ayah | dua          scene  rain | night | dawn
  label  «ХАДИС ДНЯ» …                hook   крупный вопрос/боль зрителя (первая секунда)
  quran  "39:53"  (аят — чтение аль-Афаси)  или  ar  (дуа/хадис — арабский ElevenLabs с проверкой распознаванием)
  ar_show  арабский текст на экране (для аята — уcманский текст из quran.json, если не задан)
  ru     перевод на экране (аят — перевод смыслов Э. Кулиева, дословно)
  ru_say что звучит по-русски (ﷺ → «мир ему и благословение»)
  src    источник (строка внизу)          cta  строка-приглашение к комментарию (на экране, без голоса)
  en: {hook, meaning, title, desc}     — английские субтитры для зрителей со всего мира
  person {kind: man|woman, pose: dua|stand|walk} — человек по смыслу (силуэт со спины против света; walk — путник на дороге)

Запуск: PY loop/engine/make.py loop/<slug>      (голос кэшируется в voice/, повторная сборка без кредитов)
"""
import json, math, os, re, subprocess, sys, types, difflib
import numpy as np, soundfile as sf, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
FONTS = os.path.join(ROOT, 'kartina', 'engine', 'fonts')
W, H, FPS = 1080, 1920, 30
QDIR = os.environ.get('QURAN_JSON', '/tmp/claude-0/qn/package/dist')

sys.modules['script'] = types.ModuleType('script')       # tts_eleven импортирует script — здесь он не нужен
sys.path.insert(0, os.path.join(ROOT, 'shorts', 'engine'))
import tts_eleven as T  # noqa: E402
sys.path.insert(0, HERE)
from person import make_person  # noqa: E402

PBUH = 'мир ему и благословение Аллаха'


# ---------------------------------------------------------------- голос
def voice(proj, c):
    vd = os.path.join(proj, 'voice'); os.makedirs(vd, exist_ok=True)
    ar, ru = os.path.join(vd, 'ar.wav'), os.path.join(vd, 'ru.wav')
    if not os.path.exists(ar):
        if c.get('quran'):
            T.quran_audio(c['quran'], ar)
        else:
            T.arabic_tts(c['ar'], ar)
    if not os.path.exists(ru):
        say = c.get('ru_say', c['ru']).replace('ﷺ', PBUH)
        T.tts(say, ru[:-4] + '.mp3'); T.to_wav(ru[:-4] + '.mp3', ru)
    for p in (ar, ru):   # одна громкость у чтеца и диктора
        n = p[:-4] + '.n.wav'
        if not os.path.exists(n):
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', p, '-af', 'loudnorm=I=-16:TP=-1.5', '-ar', '48000',
                            '-ac', '1', '-c:a', 'pcm_s24le', n], check=True)
    return ar[:-4] + '.n.wav', ru[:-4] + '.n.wav'


# ---------------------------------------------------------------- выравнивание слов по звуку
def _norm(x, lang):
    if lang == 'ar':
        return T._skel(x)
    return re.sub('[^а-яёa-z]', '', x.lower().replace('ё', 'е'))


def align(wav, words, lang, prompt):
    """Время начала каждого слова на экране: распознанные слова (faster-whisper) + сопоставление букв (difflib)."""
    from faster_whisper import WhisperModel
    m = WhisperModel(os.path.expanduser('~/.cache/whisper-small-ct2'), device='cpu', compute_type='int8')
    segs, _ = m.transcribe(wav, language=lang, beam_size=5, word_timestamps=True, initial_prompt=prompt)
    hw = [w for s in segs for w in s.words]
    hs, ht = '', []           # буквы услышанного и время каждой буквы
    for w in hw:
        n = _norm(w.word, lang)
        for k in range(len(n)):
            hs += n[k]; ht.append(w.start + (w.end - w.start) * k / max(len(n), 1))
    ds, starts = '', []
    for w in words:
        starts.append(len(ds)); ds += _norm(w, lang)
    dur = len(sf.read(wav)[0]) / 48000
    if not hs:
        return [dur * s / max(len(ds), 1) for s in starts], dur
    mp = np.full(len(ds) + 1, np.nan); mp[len(ds)] = len(hs)
    for a, b, n in difflib.SequenceMatcher(None, ds, hs, autojunk=False).get_matching_blocks():
        for k in range(n): mp[a + k] = b + k
    if np.isnan(mp[0]): mp[0] = 0
    idx = np.arange(len(mp)); ok = ~np.isnan(mp)
    mp = np.interp(idx, idx[ok], mp[ok])
    htx = np.array(ht + [hw[-1].end])
    times = [float(np.interp(mp[s], np.arange(len(htx)), htx)) for s in starts]
    times[0] = min(times[0], hw[0].start)
    for i in range(1, len(times)): times[i] = max(times[i], times[i - 1] + 0.12)
    print('  %s: %d слов на экране, %d распознано' % (lang, len(words), len(hw)))
    return times, dur


# ---------------------------------------------------------------- текст в спрайты
def font(name, size): return ImageFont.truetype(os.path.join(FONTS, name) if '/' not in name else name, size)


INTER_B = '/usr/share/fonts/opentype/inter/Inter-Bold.otf'
INTER_SB = '/usr/share/fonts/opentype/inter/Inter-SemiBold.otf'


def _finish(im, off):
    a = np.asarray(im).astype(np.float32) / 255
    return a[..., :3][..., ::-1] * a[..., 3:], a[..., 3:], off   # BGR premultiplied, alpha, offset


def sprite_pbuh(text, f, color, glow=None, pad=26):
    """Русская строка со знаком ﷺ: его нет в Inter/Lora — рисуем этот знак шрифтом Amiri, по общей базовой линии."""
    fp = font('Amiri-Regular.ttf', int(f.size * 1.2))
    parts = [(s, f) for s in text.split('ﷺ')]
    segs = []
    for i, (s, ff) in enumerate(parts):
        if s: segs.append((s, ff))
        if i < len(parts) - 1: segs.append(('ﷺ', fp))
    d0 = ImageDraw.Draw(Image.new('L', (8, 8)))
    xs, x = [], 0
    for s, ff in segs: xs.append(x); x += d0.textlength(s, font=ff)
    asc = max(ff.getmetrics()[0] for _, ff in segs); desc = max(ff.getmetrics()[1] for _, ff in segs)
    W, Hh = int(x) + 2 * pad, asc + desc + 2 * pad

    def draw(dr, dx, dy, fill):
        for (s, ff), sx in zip(segs, xs): dr.text((pad + sx + dx, pad + asc + dy), s, font=ff, fill=fill, anchor='ls')
    im = Image.new('RGBA', (W, Hh), (0, 0, 0, 0))
    if glow:
        g = Image.new('L', im.size, 0); draw(ImageDraw.Draw(g), 0, 0, 255)
        g = g.filter(ImageFilter.GaussianBlur(glow[1]))
        im.paste(Image.new('RGBA', im.size, glow[0] + (255,)), (0, 0), g.point(lambda v: int(v * glow[2])))
    sh = Image.new('L', im.size, 0); draw(ImageDraw.Draw(sh), 3, 4, 150)
    sh = sh.filter(ImageFilter.GaussianBlur(5))
    base = Image.new('RGBA', im.size, (0, 0, 0, 0)); base.paste(Image.new('RGBA', im.size, (0, 0, 0, 255)), (0, 0), sh)
    im = Image.alpha_composite(base, im)
    draw(ImageDraw.Draw(im), 0, 0, color)
    return im


def sprite(text, f, color, rtl=False, glow=None, pad=26):
    kw = dict(direction='rtl', language='ar') if rtl else {}
    if not rtl and 'ﷺ' in text and len(text) > 1:
        return _finish(sprite_pbuh(text, f, color, glow, pad), (-pad, -pad))
    d0 = ImageDraw.Draw(Image.new('L', (8, 8)))
    x0, y0, x1, y1 = d0.textbbox((0, 0), text, font=f, **kw)
    im = Image.new('RGBA', (x1 - x0 + 2 * pad, y1 - y0 + 2 * pad), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if glow:
        g = Image.new('L', im.size, 0); ImageDraw.Draw(g).text((pad - x0, pad - y0), text, font=f, fill=255, **kw)
        g = g.filter(ImageFilter.GaussianBlur(glow[1]))
        im.paste(Image.new('RGBA', im.size, glow[0] + (255,)), (0, 0), g.point(lambda v: int(v * glow[2])))
    sh = Image.new('L', im.size, 0); ImageDraw.Draw(sh).text((pad - x0 + 3, pad - y0 + 4), text, font=f, fill=150, **kw)
    sh = sh.filter(ImageFilter.GaussianBlur(5))
    base = Image.new('RGBA', im.size, (0, 0, 0, 0)); base.paste(Image.new('RGBA', im.size, (0, 0, 0, 255)), (0, 0), sh)
    im = Image.alpha_composite(base, im)
    ImageDraw.Draw(im).text((pad - x0, pad - y0), text, font=f, fill=color, **kw)
    a = np.asarray(im).astype(np.float32) / 255
    return a[..., :3][..., ::-1] * a[..., 3:], a[..., 3:], (x0 - pad, y0 - pad)   # BGR premultiplied, alpha, offset


def layout(words, f, maxw, rtl, line_h, top, space, fonts=None):
    """Перенос по строкам; координаты каждого слова (по центру строки, справа налево для арабского)."""
    d0 = ImageDraw.Draw(Image.new('L', (8, 8)))
    kw = dict(direction='rtl', language='ar') if rtl else {}
    wd = [d0.textlength(w, font=(fonts[i] if fonts else f), **kw) for i, w in enumerate(words)]
    lines, cur, cw = [], [], 0
    for i, w in enumerate(wd):
        if cur and cw + space + w > maxw: lines.append(cur); cur, cw = [], 0
        cw += (space if cur else 0) + w; cur.append(i)
    if cur: lines.append(cur)
    pos = [None] * len(words)
    for li, ln in enumerate(lines):
        tot = sum(wd[i] for i in ln) + space * (len(ln) - 1)
        x = (W + tot) / 2 if rtl else (W - tot) / 2
        for i in ln:
            if rtl: x -= wd[i]; pos[i] = (x, top + li * line_h); x -= space
            else: pos[i] = (x, top + li * line_h); x += wd[i] + space
    return pos, len(lines)


def put(frame, spr, xy, alpha=1.0):
    col, a, (ox, oy) = spr
    x, y = int(round(xy[0] + ox)), int(round(xy[1] + oy))
    h, w = a.shape[:2]
    x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + w, W), min(y + h, H)
    if x1 <= x0 or y1 <= y0: return
    cs, as_ = col[y0 - y:y1 - y, x0 - x:x1 - x], a[y0 - y:y1 - y, x0 - x:x1 - x]
    reg = frame[y0:y1, x0:x1]
    reg *= 1 - as_ * alpha; reg += cs * 255 * alpha


# ---------------------------------------------------------------- фон (периодичный: кадр T == кадр 0)
SCENES = {
    # верх, низ (BGR), цвета огней, дождь
    'rain': dict(top=(34, 18, 10), bot=(22, 16, 20), lights=[(70, 150, 255), (90, 190, 255), (200, 170, 90), (60, 110, 240)], rain=True, n=30),
    'night': dict(top=(44, 18, 8), bot=(30, 14, 12), lights=[(255, 210, 150), (255, 230, 200), (120, 200, 255), (230, 170, 120)], rain=False, n=34),
    'dawn': dict(top=(60, 30, 40), bot=(40, 70, 120), lights=[(90, 180, 255), (140, 210, 255), (120, 150, 255), (200, 220, 255)], rain=False, n=28),
    # пользователь 22.12: «зелёный, жёлтый, фиолетовый, разные красивые фоны, по смыслу»
    # garden — зелёный: Рай, сад, благо, награда, доброе дело, братство
    'garden': dict(top=(44, 78, 14), bot=(52, 125, 40), vig=0.8, lights=[(130, 235, 150), (90, 205, 120), (110, 220, 245), (175, 255, 210)], rain=False, n=32),
    # gold — золотой/жёлтый: свет, Коран, надежда, благодарность, милость
    'gold': dict(top=(14, 42, 74), bot=(26, 92, 150), vig=0.8, lights=[(120, 215, 255), (80, 190, 255), (170, 235, 255), (60, 150, 240)], rain=False, n=30),
    # violet — фиолетовый: вечер, сон, дуа, покаяние, тишина
    'violet': dict(top=(88, 26, 56), bot=(135, 52, 110), vig=0.8, lights=[(255, 160, 205), (235, 120, 255), (255, 205, 235), (150, 215, 255)], rain=False, n=32),
}

# «Райские» фоны (пользователь 22.12: «разные фоны разными красивыми цветами, наши видео как Рай, каждый день расцветала»):
# переливы из 3 цветов (RGB), которые медленно «дышат» ко второй палитре, лучи света сверху, летящие лепестки и боке.
PARADISE = {
    # рассвет: надежда, утро, новое начало, милость
    'rassvet': ([(70, 50, 140), (225, 105, 125), (255, 190, 95)], [(95, 60, 160), (245, 130, 120), (255, 214, 120)]),
    # сад Рая: награда, благо, доброе дело, братство, плоды
    'sad':     ([(18, 105, 120), (40, 150, 95), (215, 200, 95)], [(25, 125, 135), (70, 170, 90), (240, 215, 110)]),
    # реки Рая: вода, очищение, прощение, покой
    'reka':    ([(35, 85, 170), (30, 165, 190), (150, 225, 200)], [(50, 95, 190), (40, 185, 195), (180, 235, 205)]),
    # закат: терпение, вечер, конец пути, дуа
    'zakat':   ([(85, 40, 115), (210, 80, 115), (255, 150, 70)], [(100, 45, 135), (230, 95, 105), (255, 175, 85)]),
    # сирень: ночь, сон, тишина, покаяние, зикр
    'siren':   ([(60, 50, 135), (145, 100, 200), (235, 160, 200)], [(75, 55, 155), (165, 115, 215), (245, 180, 210)]),
    # золотой свет: Коран, свет, благодарность, хвала
    'svet':    ([(115, 55, 25), (210, 125, 40), (255, 210, 120)], [(130, 65, 30), (225, 145, 50), (255, 225, 140)]),
}
PARADISE_ORDER = ['rassvet', 'sad', 'reka', 'zakat', 'siren', 'svet']
for _k, (_a, _b) in PARADISE.items():
    _l = [tuple(int(v) for v in c[::-1]) for c in _a + _b]
    SCENES[_k] = dict(stops=[c[::-1] for c in _a], stops2=[c[::-1] for c in _b], lights=[(255, 255, 255)] + _l[1:4],
                      rain=False, n=26, vig=0.88, rays=True, petals=True)


def grad3(stops):
    yy = np.linspace(0, 1, H)[:, None]
    a, b, c = [np.array(x, np.float32) for x in stops]
    g = np.where(yy < .5, a * (1 - yy * 2) + b * (yy * 2), b * (2 - yy * 2) + c * (yy * 2 - 1))
    return g[:, None, :] * np.ones((1, W, 1), np.float32)


class Background:
    def __init__(self, scene, T, seed=3):
        s = SCENES[scene]; self.s, self.T = s, T
        rng = np.random.default_rng(seed)
        yy = np.linspace(0, 1, H)[:, None, None]
        y, x = np.mgrid[0:H, 0:W].astype(np.float32)
        if s.get('stops'):   # райская палитра: 3 цвета + второй вариант для «дыхания»
            self.base = grad3(s['stops']); self.base2 = grad3(s['stops2'])
            # затемнение под текстом (середина кадра), чтобы белые и жёлтые буквы читались на светлых цветах
            band = np.exp(-((y - H * .42) / (H * .32)) ** 2)[..., None]
            low = np.exp(-((y - H * .92) / (H * .10)) ** 2)[..., None]   # подписи внизу (источник, призыв)
            self.scrim = 1 - 0.38 * band - 0.42 * low
        else:
            self.base = (np.array(s['top'], np.float32) * (1 - yy) + np.array(s['bot'], np.float32) * yy) * np.ones((1, W, 1), np.float32)
        glow = np.exp(-(((x - W * .3) / 520) ** 2 + ((y - H * .92) / 420) ** 2)) * .6 + np.exp(-(((x - W * .8) / 460) ** 2 + ((y - H * .12) / 380) ** 2)) * .35
        self.base += glow[..., None] * np.array(s['lights'][0], np.float32) * .35
        self.vig = np.clip(1 - 0.42 * (1 - s.get('vig', 0.45)) / 0.55 * (((x - W / 2) / (W / 1.6)) ** 2 + ((y - H / 2) / (H / 1.7)) ** 2), s.get('vig', 0.45), 1)[..., None]   # яркие фоны — слабая виньетка, цвет виден со всех сторон
        # огни-боке: мягкий диск с чуть более ярким краем, как у объектива
        self.b = []
        for k in range(s['n']):
            r = int(rng.uniform(26, 120)); col = np.array(s['lights'][rng.integers(len(s['lights']))], np.float32)
            g = np.mgrid[-r - 6:r + 7, -r - 6:r + 7].astype(np.float32); d = np.hypot(g[0], g[1]) / r
            disc = np.clip((1.04 - d) * 5, 0, 1) * (0.7 + 0.3 * np.clip(d, 0, 1) ** 3)
            disc = cv2.GaussianBlur(disc, (0, 0), 2.5 + r / 18)
            self.b.append(dict(spr=disc[..., None] * col, x=rng.uniform(-60, W + 60), y=rng.uniform(H * .05, H * .98),
                               ax=rng.uniform(8, 40), ay=rng.uniform(6, 26), kx=int(rng.integers(1, 3)), ph=rng.uniform(0, 6.28),
                               a=rng.uniform(.10, .34) * (0.7 if r > 60 else 1), fk=int(rng.integers(1, 4))))
        if s['rain']:
            n = 170
            self.rx = rng.uniform(0, W, n); self.ry = rng.uniform(0, H, n); self.rl = rng.uniform(28, 85, n)
            self.rm = rng.integers(14, 30, n)        # целое число проходов за период — петля без шва
            self.ra = rng.uniform(.05, .16, n)
            # капли на стекле
            self.drops = [(rng.uniform(0, W), rng.uniform(0, H), rng.uniform(3, 11)) for _ in range(120)]
            self.run = [(rng.uniform(0, W), rng.uniform(0, H), rng.uniform(5, 9), int(rng.integers(1, 3))) for _ in range(9)]
        if s.get('rays'):   # лучи света из верхнего угла, каждый мерцает со своей частотой (целой — петля без шва)
            self.rays = []
            cx, cy = W * rng.uniform(.25, .75), -H * .08
            ang = np.arctan2(y - cy, x - cx); dist = np.hypot(x - cx, y - cy)
            fall = np.clip(1 - dist / (H * 1.1), 0, 1) ** 1.6
            for k in range(7):
                a0 = math.pi / 2 + rng.uniform(-.55, .55); wd = rng.uniform(.025, .07)
                m = np.exp(-((ang - a0) / wd) ** 2) * fall
                self.rays.append((cv2.GaussianBlur(m.astype(np.float32), (0, 0), 6)[..., None], int(rng.integers(1, 3)), rng.uniform(0, 6.28)))
        if s.get('petals'):   # лепестки: мягкие эллипсы разных оттенков, падают и кружатся
            self.pet = []
            cols = [(235, 215, 255), (255, 255, 255), (170, 225, 255), (210, 190, 255), (200, 255, 230)]
            for k in range(28):
                L = int(rng.uniform(9, 20)); spr = []
                for r in range(12):
                    im = np.zeros((4 * L, 4 * L), np.float32)
                    cv2.ellipse(im, (2 * L, 2 * L), (L, int(L * .55)), r * 15, 0, 360, 1.0, -1, cv2.LINE_AA)
                    spr.append(cv2.GaussianBlur(im, (0, 0), 1.2)[..., None] * np.array(cols[k % len(cols)], np.float32))
                self.pet.append(dict(spr=spr, x=rng.uniform(0, W), y=rng.uniform(0, H), m=int(rng.integers(1, 3)),
                                     sw=rng.uniform(30, 90), ph=rng.uniform(0, 6.28), rot=int(rng.integers(1, 3)) * (1 if k % 2 else -1),
                                     a=rng.uniform(.35, .7)))
        n = 90   # пылинки / искры в свете
        self.dx = rng.uniform(0, W, n); self.dy = rng.uniform(0, H, n); self.dm = rng.integers(1, 3, n)
        self.dph = rng.uniform(0, 6.28, n); self.ds = rng.uniform(1.2, 3.2, n)

    def frame(self, t):
        s, T = self.s, self.T; w = 2 * math.pi * t / T
        if s.get('stops'):
            k = 0.5 - 0.5 * math.cos(w)   # медленное «дыхание» цвета: к середине петли — вторая палитра, к концу — обратно
            f = self.base * (1 - k) + self.base2 * k
        else:
            f = self.base.copy()
        if s.get('rays'):
            for (m, fk, ph) in self.rays:
                f += m * (40 + 30 * math.sin(w * fk + ph)) * np.array([.9, .97, 1.0], np.float32)
        for b in self.b:
            x = b['x'] + b['ax'] * math.sin(w * b['kx'] + b['ph']); y = b['y'] + b['ay'] * math.cos(w + b['ph'])
            a = b['a'] * (0.8 + 0.2 * math.sin(w * b['fk'] + b['ph']))
            sp = b['spr']; h, ww = sp.shape[:2]; x0, y0 = int(x - ww / 2), int(y - h / 2)
            X0, Y0, X1, Y1 = max(x0, 0), max(y0, 0), min(x0 + ww, W), min(y0 + h, H)
            if X1 > X0 and Y1 > Y0: f[Y0:Y1, X0:X1] += sp[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0] * a
        if s['rain']:
            lay = np.zeros((H, W), np.float32)
            yy = (self.ry + self.rm * (H + 100) * t / T) % (H + 100) - 50
            for k in range(len(self.rx)):
                x = self.rx[k] + yy[k] * 0.05
                cv2.line(lay, (int(x), int(yy[k])), (int(x - self.rl[k] * 0.05), int(yy[k] - self.rl[k])), float(self.ra[k]), 2, cv2.LINE_AA)
            f += cv2.GaussianBlur(lay, (0, 0), 0.8)[..., None] * np.array([235, 225, 215], np.float32)
            dl = np.zeros((H, W), np.float32)
            for (x, y, r) in self.drops:
                cv2.circle(dl, (int(x), int(y + r * .35)), int(r * .7), 0.55, -1, cv2.LINE_AA)
            for (x, y, r, m) in self.run:
                yy2 = (y + m * (H + 200) * t / T) % (H + 200) - 100
                cv2.circle(dl, (int(x + 6 * math.sin(yy2 / 90)), int(yy2)), int(r), 0.7, -1, cv2.LINE_AA)
                cv2.line(dl, (int(x), int(yy2 - 10)), (int(x), int(yy2 - 140)), 0.18, 3, cv2.LINE_AA)
            f += cv2.GaussianBlur(dl, (0, 0), 1.4)[..., None] * np.array([150, 160, 170], np.float32) * 0.5
        dl = np.zeros((H, W), np.float32)
        px = (self.dx + 18 * np.sin(w * self.dm + self.dph)) % W
        py = (self.dy - self.dm * H * t / T) % H
        tw = 0.5 + 0.5 * np.sin(w * 3 * self.dm + self.dph)
        for k in range(len(px)):
            cv2.circle(dl, (int(px[k]), int(py[k])), int(self.ds[k] + .5), float(tw[k]), -1, cv2.LINE_AA)
        f += cv2.GaussianBlur(dl, (0, 0), 1.3)[..., None] * np.array([150, 210, 255], np.float32) * 0.45
        if s.get('petals'):
            for p in self.pet:
                yv = (p['y'] + p['m'] * (H + 120) * t / T) % (H + 120) - 60
                xv = p['x'] + p['sw'] * math.sin(w * p['m'] + p['ph'])
                sp = p['spr'][(int(p['ph'] / 6.28 * 12) + math.floor(p['rot'] * 12 * t / T + 1e-6)) % 12]; h, ww = sp.shape[:2]
                x0, y0 = int(xv - ww / 2), int(yv - h / 2)
                X0, Y0, X1, Y1 = max(x0, 0), max(y0, 0), min(x0 + ww, W), min(y0 + h, H)
                if X1 > X0 and Y1 > Y0: f[Y0:Y1, X0:X1] += sp[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0] * p['a']
        if s.get('stops'):
            f *= self.scrim
        f *= self.vig
        return f


# ---------------------------------------------------------------- сборка
def main():
    proj = os.path.abspath(sys.argv[1]); name = os.path.basename(proj)
    c = json.load(open(os.path.join(proj, 'content.json'), encoding='utf-8'))
    if c.get('quran') and not c.get('ar_show'):
        s, a = c['quran'].split(':'); a0, a1 = (a.split('-') + [a])[:2]
        q = json.load(open(os.path.join(QDIR, 'quran.json')))
        c['ar_show'] = ' '.join(q[int(s) - 1]['verses'][n - 1]['text'] for n in range(int(a0), int(a1) + 1)).replace('۞', '').strip()
    ar_txt = c.get('ar_show') or c['ar']
    arw, ruw = voice(proj, c)

    ar_words = ar_txt.split(); ru_words = c['ru'].split()
    al = os.path.join(proj, 'voice', 'align.json')
    if os.path.exists(al):
        A = json.load(open(al))
    else:
        ta, da = align(arw, ar_words, 'ar', ar_txt)
        tr, dr = align(ruw, ru_words, 'ru', c.get('ru_say', c['ru']).replace('ﷺ', PBUH))
        A = dict(ar=ta, ar_dur=da, ru=tr, ru_dur=dr); json.dump(A, open(al, 'w'), indent=1)

    t_ar = 0.30; t_ru = t_ar + A['ar_dur'] + 0.45
    total = round(t_ru + A['ru_dur'] + 1.05, 2)
    n = int(round(total * FPS)); total = n / FPS
    print('длина %.1f с' % total)

    # ---- звук: чтец, затем перевод; для дождя — тихий шум дождя (без музыки)
    sr = 48000; mix = np.zeros(int(total * sr) + 10)
    for p, t0 in ((arw, t_ar), (ruw, t_ru)):
        x, _ = sf.read(p); i = int(t0 * sr); mix[i:i + len(x)] += x[:len(mix) - i]
    if c.get('scene') == 'rain':
        rng = np.random.default_rng(5); noise = rng.standard_normal(len(mix))
        b = np.fft.rfft(noise); fr = np.fft.rfftfreq(len(mix), 1 / sr)
        b *= 1 / np.sqrt(np.maximum(fr, 200) / 200) * (fr < 9000)
        noise = np.fft.irfft(b, len(mix)); noise *= 10 ** (-36 / 20) / (np.sqrt(np.mean(noise ** 2)) + 1e-9)
        mix += noise        # rfft → irfft даёт периодичный шум: петля без щелчка
    os.makedirs(os.path.join(proj, 'out'), exist_ok=True)
    wav = os.path.join(proj, 'out', 'mix.wav'); sf.write(wav, mix, sr, subtype='PCM_24')

    # ---- текст
    # размеры подбираются так, чтобы арабский и русский блоки не наезжали друг на друга (низ ≤ 1610)
    asz = c.get('ar_size', 84 if len(ar_words) <= 12 else 72)
    rsz = c.get('ru_size', 54 if len(c['ru']) < 150 else 48)
    ar_top = 470
    while True:
        fa = font('Amiri-Bold.ttf', asz); fr_ = font('Lora.ttf', rsz)
        pa, nla = layout(ar_words, fa, 940, True, int(fa.size * 1.7), 0, 20)
        ar_h = nla * int(fa.size * 1.7)
        fpb = font('Amiri-Regular.ttf', int(fr_.size * 1.2))          # ﷺ есть только в арабском шрифте, крупнее
        rf = [fpb if 'ﷺ' in w else fr_ for w in ru_words]
        pr, nlr = layout(ru_words, fr_, 920, False, int(fr_.size * 1.4), 0, 14, rf)
        ru_h = nlr * int(fr_.size * 1.4)
        ru_top = max(ar_top + ar_h + 60, 1060)
        if ru_top + ru_h <= 1610 or rsz <= 36: break
        if rsz > 42: rsz -= 2
        else: asz -= 4; rsz = max(rsz - 1, 36)
    pa = [(x, y + ar_top) for x, y in pa]; pr = [(x, y + ru_top) for x, y in pr]
    GOLD, WHITE, DIM = (255, 214, 120, 255), (250, 246, 236, 255), (250, 246, 236, 115)
    S_ar = [(sprite(w, fa, DIM, True), sprite(w, fa, WHITE, True), sprite(w, fa, GOLD, True, glow=((255, 190, 80), 14, .9))) for w in ar_words]
    S_ru = [(sprite(w, rf[k], DIM), sprite(w, rf[k], WHITE), sprite(w, rf[k], GOLD, glow=((255, 190, 80), 10, .75)))
            for k, w in enumerate(ru_words)]
    hook = sprite(c['hook'], font(INTER_B, 76), (255, 255, 255, 255), glow=((0, 0, 0), 14, .55))
    hk_w = hook[1].shape[1] - 52
    if hk_w > 960:   # длинный крючок — в две строки
        words = c['hook'].replace(' ﷺ', '\u00a0ﷺ').split(' ')   # ﷺ не отрывать от слова
        mid = min(range(1, len(words)), key=lambda m: max(len(' '.join(words[:m])), len(' '.join(words[m:]))))   # строки поровну по длине
        hook = [sprite(' '.join(words[:mid]), font(INTER_B, 72), (255, 255, 255, 255), glow=((0, 0, 0), 14, .55)),
                sprite(' '.join(words[mid:]), font(INTER_B, 72), (255, 255, 255, 255), glow=((0, 0, 0), 14, .55))]
    else:
        hook = [hook]
    label = sprite(c['label'], font(INTER_SB, 34), (255, 214, 120, 255))
    fs = 30
    while ImageDraw.Draw(Image.new('L', (8, 8))).textlength(c['src'], font=font(INTER_SB, fs)) > 940: fs -= 1
    src = sprite(c['src'], font(INTER_SB, fs), (235, 230, 220, 200))
    cta = None
    if c.get('cta'):   # эмодзи шрифт Inter не рисует (квадрат) — убираем; длинную строку уменьшаем до ширины 960
        ct = re.sub(r'[\U0001F000-\U0001FAFF\u2600-\u27BF\uFE0F]', '', c['cta']).strip()
        cs = 38
        while ImageDraw.Draw(Image.new('L', (8, 8))).textlength(ct, font=font(INTER_SB, cs)) > 960 and cs > 26: cs -= 1
        cta = sprite(ct, font(INTER_SB, cs), (255, 255, 255, 235))
    mark = sprite('ПУТЬ К РАЮ · ПОДПИШИСЬ — КАЖДЫЙ ДЕНЬ ХАДИС, АЯТ, ДУА', font(INTER_SB, 26), (255, 255, 255, 150))

    def cx(spr): return (W - (spr[1].shape[1] - 52)) / 2   # pad 26 с двух сторон

    bg = Background(c.get('scene', 'night'), total)
    who = make_person(c['person'], W, H, total) if c.get('person') else None   # человек: силуэт со спины против света
    yy = np.arange(H, dtype=np.float32)
    SHADE = (1 - 0.22 * np.clip(np.minimum((yy - 380) / 160, (1880 - yy) / 260), 0, 1))[:, None, None]   # мягкое затемнение под текстом
    out = os.path.join(proj, name + '.mp4')
    ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '%dx%d' % (W, H), '-r', str(FPS),
                           '-i', '-', '-i', wav, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000',
                           '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
                           '-c:a', 'aac', '-b:a', '192k', '-t', '%.3f' % total, '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    ar_t = [t_ar + x for x in A['ar']] + [t_ar + A['ar_dur']]
    ru_t = [t_ru + x for x in A['ru']] + [t_ru + A['ru_dur']]
    for i in range(n):
        t = i / FPS
        f = bg.frame(t)
        if who is not None: f = who.apply(f, t)
        # затемнение под текстом — читается на любом фоне
        f *= SHADE
        # крючок и подпись — всё время (первый и последний кадр одинаковы)
        put(f, label, (cx(label), 150))
        for k, hs in enumerate(hook): put(f, hs, (cx(hs), 225 + k * 92))
        # арабский: прошлые слова — белые, текущее — золото, будущие — приглушены; после чтения — снова приглушены (как в начале)
        endfade = min(max((t - (total - 0.6)) / 0.5, 0), 1)
        for k, (d, wt, g) in enumerate(S_ar):
            if t < ar_t[k]: put(f, d, pa[k])
            elif t < ar_t[k + 1] and t < t_ar + A['ar_dur']:
                put(f, d, pa[k]); put(f, g, pa[k])
            else:
                put(f, d, pa[k]); put(f, wt, pa[k], 1 - endfade)
        # русский: появляется к переводу, слова загораются по голосу, в конце гаснет — кадр снова как первый
        ra = min(max((t - (t_ru - 0.35)) / 0.35, 0), 1) * (1 - min(max((t - (total - 0.55)) / 0.5, 0), 1))
        if ra > 0:
            for k, (d, wt, g) in enumerate(S_ru):
                if t < ru_t[k]: put(f, d, pr[k], ra)
                elif t < ru_t[k + 1]: put(f, d, pr[k], ra); put(f, g, pr[k], ra)
                else: put(f, wt, pr[k], ra)
        put(f, src, (cx(src), 1640))
        if cta is not None:
            ca = min(max((t - (t_ru + 1.0)) / 0.5, 0), 1) * (1 - min(max((t - (total - 0.55)) / 0.5, 0), 1))
            if ca > 0: put(f, cta, (cx(cta), 1702), ca)
        put(f, mark, (60, 1800))
        f += np.random.default_rng(i).normal(0, 2.2, (H, W, 1)).astype(np.float32)   # плёночное зерно
        ff.stdin.write(np.clip(f, 0, 255).astype(np.uint8).tobytes())
        if i % 150 == 0: print('%d/%d' % (i, n), flush=True)
    ff.stdin.close(); ff.wait()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '%.2f' % (t_ar + A['ar_dur'] * .5), '-i', out, '-frames:v', '1', '-q:v', '3',
                    os.path.join(proj, 'poster.jpg')], check=True)

    # ---- английские субтитры (зрители со всего мира)
    en = c.get('en', {})
    if en:
        def ts(x): return '%02d:%02d:%02d,%03d' % (x // 3600, x % 3600 // 60, x % 60, round(x * 1000) % 1000)
        srt = '1\n%s --> %s\n%s\n\n2\n%s --> %s\n%s\n' % (ts(0), ts(t_ru - 0.1), en['hook'], ts(t_ru), ts(total - 0.3), en['meaning'])
        open(os.path.join(proj, 'subtitles_en.srt'), 'w', encoding='utf-8').write(srt)
    print('done:', out)


if __name__ == '__main__':
    main()
