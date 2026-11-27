"""Звук шортса: голос (ElevenLabs) + ночная атмосфера (сверчки, воздух, ветер) + шелест сбора слов. Без музыки. → out/mix.wav (48 кГц стерео)"""
import os, sys, json
import numpy as np, soundfile as sf, soxr

HERE = os.path.dirname(os.path.abspath(__file__)); PROJ = os.environ.get('PROJ', os.getcwd())
LIB = os.environ.get('LIB', '/root/lemo-opuscar'); sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
import sfx as S
from sfx import SR, bp, hp, lp, add

TL = json.load(open(os.path.join(PROJ, 'timeline.json')))
DUR = TL['DUR']; MK = TL['marks']; N = int(DUR * SR) + 1
tt = np.arange(N) / SR
rng = np.random.default_rng(11)


def env(pts): return np.interp(tt, [p[0] for p in pts], [p[1] for p in pts])
def st(x, pan=0.0):
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4); return np.stack([x * l, x * r], 1) * 1.414


T_W, T_OUT = MK['world'], MK['out']
GUSTS = [e['t'] for e in TL['ev'] if e['type'] == 'gust']
GATH = [e['t'] for e in TL['ev'] if e['type'] == 'gather']
FLASH = [e['t'] for e in TL['ev'] if e['type'] == 'flash']

# ---- голос
voice = np.zeros(N); vmask = np.zeros(N)
for v in TL['vo']:
    x, sr = sf.read(os.path.join(PROJ, 'voice', v['id'] + '.wav'))
    if x.ndim > 1: x = x.mean(1)
    if sr != SR: x = soxr.resample(x, sr, SR)
    i = int(v['t'] * SR); e = min(N, i + len(x)); voice[i:e] += x[:e - i]; vmask[i:e] = 1
voice = voice / (np.abs(voice).max() + 1e-9) * .9
voice = S.compress(voice, thr=.22, ratio=3.0)
from scipy.ndimage import uniform_filter1d
duck = uniform_filter1d(vmask, int(.4 * SR))

# ---- атмосфера
amb = np.zeros((N, 2))
def cricket(f0, rate, pan, seed, on):
    r = np.random.default_rng(seed); x = np.zeros(N); t = r.uniform(0, 1 / rate)
    while t < DUR:
        for j in range(r.integers(3, 6)):
            i = int((t + j * .032) * SR); n = int(.018 * SR)
            if i + n >= N: break
            k = np.arange(n) / SR; x[i:i + n] += np.sin(2 * np.pi * f0 * k) * np.sin(np.pi * k / .018) ** 2
        t += 1 / rate * (.85 + .3 * r.random())
    return st(x * on, pan)
CR = [(4400, 1.3, -.7, 1), (4900, 1.1, .6, 2), (4650, 1.6, -.2, 3), (5100, .9, .35, 4)]
for k, (f0, rt, pn, sd) in enumerate(CR):
    a = T_W - 1.2 + .7 * k                                  # J-кат: сверчки раньше поля
    on = env([(0, 0), (a, 0), (a + 1.5, 1), (T_OUT + k, 1), (T_OUT + 3 + k, .25), (DUR, 0)])
    amb += cricket(f0, rt, pn, sd, on) * .008
air = lp(S.brown(DUR + .01)[:N], 300) * env([(0, .5), (T_W, .7), (T_OUT, .7), (DUR, .2)])
amb += np.stack([air, np.roll(air, 977)], 1) * .03
wn = rng.standard_normal(N)
wind_e = np.zeros(N)
for g in GUSTS: wind_e += np.exp(-((tt - g - 1.2) / 1.0) ** 2)
wind = bp(wn, 200, 1500) * wind_e
amb += np.stack([wind, np.roll(wind, 1301)], 1) * .07

import script as SC
if SC.SCENE == 'rain':                                         # тихий дождь вместо части сверчков
    on = env([(0, 0), (T_W - 1.0, 0), (T_W + 1.5, 1), (T_OUT, 1), (T_OUT + 3, .3), (DUR, 0)])
    rn = hp(rng.standard_normal(N), 2500) * .5 + bp(rng.standard_normal(N), 700, 2500) * .3
    drops = np.zeros(N); idx = rng.integers(0, N - 400, 4000); amp = rng.random(4000) ** 3
    for i, a_ in zip(idx, amp): drops[i:i + 200] += a_ * np.exp(-np.arange(200) / 30) * np.sin(np.arange(200) * (.6 + a_))
    rain = (rn + hp(drops, 1500) * .8) * on
    amb = amb * .5 + np.stack([rain, np.roll(rain, 2203)], 1) * .03
if SC.SCENE == 'lake':                                         # вода у берега
    on = env([(0, 0), (T_W - 1.0, 0), (T_W + 1.5, 1), (T_OUT, 1), (T_OUT + 3, .3), (DUR, 0)])
    lap = lp(rng.standard_normal(N), 600) * (.5 + .5 * np.sin(2 * np.pi * .18 * tt) ** 2) * on
    amb += np.stack([lap, np.roll(lap, 1777)], 1) * .05

# ---- шелест: сбор слов, вспышка повтора, огонёк успокоился
fx = np.zeros((N, 2))
for g in GATH:
    fx_ = S.whoosh(2.2, 1.0); add(fx, hp(fx_, 1500) * .5, g + .2, .09, .2)
for f in FLASH:
    sh = hp(S.noise(1.2), 6000) * np.exp(-np.arange(int(1.2 * SR)) / SR / .35); add(fx, sh, f - .05, .02, 0)
tick = hp(S.noise(.05), 3000) * np.exp(-np.arange(int(.05 * SR)) / SR / .008); add(fx, tick, MK['calm'], .05, 0)

bed = (amb + fx) * (1 - .45 * duck)[:, None]
mix = bed + st(voice) * .62
fade = env([(0, 1), (DUR - 2.0, 1), (DUR, 0)]); mix *= fade[:, None]
mix = np.stack([S.limit(mix[:, 0], .95), S.limit(mix[:, 1], .95)], 1)
os.makedirs(os.path.join(PROJ, 'out'), exist_ok=True)
sf.write(os.path.join(PROJ, 'out', 'mix.wav'), mix.astype(np.float32), SR, subtype='PCM_24')
print('mix', round(DUR, 2), 's')
