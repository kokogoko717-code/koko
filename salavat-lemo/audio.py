"""Звук «Как научиться?»: голос ведёт (ElevenLabs XCV7OOxwKwPMAdSwpD4R; арабский — проверен), под ним спокойный кул-джаз
(вибрафон-аккорды на каждую сцену, пиццикато-бас, щётки), фоли: штамп ×2, «чпок» вопроса, тики счётчиков, «шшк» ириса. mux.sh → −14 LUFS."""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ.get('LIB', '/root/lemo-opuscar'); sys.path.insert(0, LIB)
import numpy as np, soundfile as sf
from core.audio.sfx import SR, noise, bp, lp, hp, t_, norm, brown
R = np.random.default_rng(798)
E = json.load(open(os.path.join(HERE, 'events.json'))); DUR = E['dur']; EV = E['ev']; N = int(round(DUR * SR)); tt = np.arange(N) / SR
mus = np.zeros((N, 2)); fx = np.zeros((N, 2)); vo = np.zeros(N)
def put(buf, x, at, g=1., pan=0.):
    if buf.ndim == 2 and x.ndim == 1:
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4); x = np.stack([x * l, x * r], 1)
    s = int(round(at * SR)); e = min(N, s + len(x))
    if e > s >= 0: buf[s:e] += x[:e - s] * g
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
speech = np.zeros(N)
for e in [e for e in EV if e['type'] == 'vo']:
    x, sr = sf.read(os.path.join(HERE, 'voice', e['id'] + '.wav'))
    if x.ndim > 1: x = x.mean(1)
    if sr != SR: x = np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), x)
    x = x / max(1e-9, np.sqrt(np.mean(x[np.abs(x) > .02] ** 2))) * .16
    put(vo, x, e['t']); s = int(e['t'] * SR); speech[s:s + len(x)] = 1
k = int(.3 * SR); cs = np.concatenate([[0], np.cumsum(speech)]); i = np.arange(N)
duck = 1 - .6 * np.clip((cs[np.minimum(N, i + k // 2)] - cs[np.maximum(0, i - k // 2)]) / k * 1.5, 0, 1)
BPM = 112; BEAT = 60 / BPM
def vib(m, at, d=1.6, g=.1, pan=0):
    s = t_(d); f = hz(m)
    x = (np.sin(2 * np.pi * f * s) + .25 * np.sin(2 * np.pi * 4 * f * s) * np.exp(-s / .25)) * np.minimum(1, s / .006) * np.exp(-s / (d * .45))
    put(mus, x * (1 + .2 * np.sin(2 * np.pi * 5.5 * s)) * g, at, 1, pan)
def pizz(m, at, g=.16):
    s = t_(.5); f = hz(m); x = (np.sin(2 * np.pi * f * s) + .4 * np.sin(4 * np.pi * f * s)) * np.exp(-s / .16) * np.minimum(1, s / .004)
    put(mus, lp(x, 900), at, g)
def brush(at, g=.05, d=.18):
    s = t_(d); put(mus, hp(noise(d), 3000) * np.exp(-s / (d * .35)) * g, at, 1, .3)
SECT = [(0, 3.3, [53, 57, 60, 64]), (3.3, 30.4, [50, 53, 57, 60]), (30.4, 34.4, [53, 57, 60, 64]), (34.4, 38.3, [58, 62, 65, 69]),
        (38.3, 41.8, [55, 59, 62, 65]), (41.8, DUR, [53, 57, 60, 64, 67])]
for a, b, ch in SECT:
    t = a
    while t < b - .05:
        n = int(round((t - a) / BEAT))
        if n % 4 == 0:
            for j, m in enumerate(ch): vib(m, t + j * .03, 2.4, .045, (j - 1.5) * .3)
        if n % 2 == 1: vib(ch[(n // 2) % len(ch)] + 12, t + BEAT * .5, .9, .03, .4)
        pizz(ch[0] - 12 + [0, 7, 5, 4][n % 4], t)
        brush(t + BEAT * .5, .035 if n % 2 else .05)
        t += BEAT
mus *= np.stack([duck, duck], 1)
for e in EV:
    t, ty = e['t'], e['type']
    if ty == 'stamp':
        s = t_(.25); put(fx, lp(noise(.25), 300) * np.exp(-s / .05) * .9, t, 1); [vib(m, t + .02 * j, 2.5, .09) for j, m in enumerate([72, 76, 79, 84])]
    elif ty == 'pop':
        s = t_(.12); put(fx, np.sin(2 * np.pi * (500 + 900 * s / .12) * s) * np.exp(-s / .04) * .25, t, 1, .4)
    elif ty == 'tick':
        vib(72 + [0, 2, 4, 5, 7, 9, 11][e.get('i', 0) % 7], t, .6, .07, .2)
    elif ty == 'iris':
        s = t_(.35); put(fx, bp(noise(.35), 1500, 6000) * np.sin(np.pi * s / .35) ** 2 * .12, t - .05, 1)
    elif ty == 'place':
        s = t_(.1); put(fx, lp(noise(.1), 1200) * np.exp(-s / .02) * .5, t, 1, -.2)
room = lp(brown(DUR + .1), 300)[:N]; room = norm(room) * .012
mix = mus + fx + np.stack([vo, vo], 1) + np.stack([room, room], 1)
fade = np.clip((DUR - tt) / 1.2, 0, 1); mix *= fade[:, None]
mix /= max(1e-9, np.abs(mix).max()) / .9
sf.write(os.path.join(HERE, 'mix.wav'), mix, SR, subtype='PCM_24'); print('mix.wav', DUR)
