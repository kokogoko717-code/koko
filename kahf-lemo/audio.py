"""Sound for «Люди пещеры» (40 s). Reads events.json and voice/*.wav (ElevenLabs channel voice: hook, r10, r17, r25, end;
Alafasy 18:25: ar25). Writes mix.wav; mux.sh brings it to −14 LUFS. Voice leads, music ~17 dB under it.
World: night wind in the valley, a hollow cave tone; on each racing day a soft swell; the knife cutting the sky.
Music: slow 3/4, D minor drone and harp; vibraphone on the counter reaching 309; dawn opens to F; drum + bell on the rise."""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ.get('LIB', '/root/lemo-opuscar'); sys.path.insert(0, LIB)
import numpy as np, soundfile as sf
from core.audio import sfx as X, pluck as Pk
from core.audio.sfx import SR, noise, bp, lp, hp, t_, norm, thump, brown, ding

X._rng = np.random.default_rng(1825); R = np.random.default_rng(18)
E = json.load(open(os.path.join(HERE, 'events.json'))); DUR = E['dur']; EV = E['ev']; N = int(round(DUR * SR))
tt = np.arange(N) / SR
ev = lambda ty: [e for e in EV if e['type'] == ty]
mus = np.zeros((N, 2)); fx = np.zeros((N, 2)); amb = np.zeros((N, 2)); vo = np.zeros((N, 2))
def put(buf, x, at, g=1., pan=0.):
    if x.ndim == 1:
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4); x = np.stack([x * l, x * r], 1)
    s = int(round(at * SR)); e = min(N, s + len(x))
    if e > s >= 0: buf[s:e] += x[:e - s] * g
def env(a, b, fi=.3, fo=.3): return np.clip((tt - a) / max(fi, 1e-3), 0, 1) * np.clip((b - tt) / max(fo, 1e-3), 0, 1)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

speech = np.zeros(N)
for e in ev('vo'):
    x, sr = sf.read(os.path.join(HERE, 'voice', e['id'] + '.wav'))
    if x.ndim > 1: x = x.mean(1)
    if sr != SR: x = np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), x)
    x = x / max(1e-9, np.sqrt(np.mean(x[np.abs(x) > .02] ** 2))) * .16       # one loudness for reciter and narrator
    put(vo, x, e['t'], 1.)
    s = int(e['t'] * SR); speech[s:s + len(x)] = 1
k = int(.25 * SR); cs = np.concatenate([[0], np.cumsum(speech)]); i = np.arange(N); sm = (cs[np.minimum(N, i + k // 2)] - cs[np.maximum(0, i - k // 2)]) / k
duck = 1 - .86 * np.clip(sm * 1.5, 0, 1)

w1, w2 = lp(brown(DUR + .1), 480)[:N], lp(brown(DUR + .1), 440)[:N]
gust = .6 + .4 * np.sin(2 * np.pi * tt / 7.3) * np.sin(2 * np.pi * tt / 3.1 + 1)
amb[:, 0] = norm(w1) * .5 * gust; amb[:, 1] = norm(w2) * .5 * gust
cave = bp(noise(DUR + .1), 90, 260)[:N] * env(9, 15.5, 3, 1.5) * .25 + bp(noise(DUR + .1), 90, 260)[:N] * env(30.5, 35, 1.5, 1.5) * .2
amb += np.stack([cave, cave], 1)
def knife(d):
    s = t_(d); g = (R.random(len(s)) > .6).astype(float)
    return norm(hp(noise(d), 2500) * lp(g, 60) * np.sin(np.pi * s / d) ** .5)
for e in ev('carve'): put(fx, knife({'hook': .6, 'ar': 1.0, 'end': .8}[e['id']]) * .22, e['t'], 1, 0)
for e in ev('uncarve'): put(fx, knife(.5) * .12, e['t'], 1, .2)
for e in ev('day'):   # a swell of air for every racing day, panned right (rising) to left (setting)
    d = (22.4 - 14.9) / 4; s = t_(d); x = bp(noise(d), 400, 3000) * np.sin(np.pi * s / d) ** 2
    l = np.linspace(.2, 1, len(s)); put(fx, np.stack([x * l, x * l[::-1]], 1) * .18, e['t'], 1)

def pad(m, a, b, g, fi=1.5, fo=1.5, bright=500):
    f = hz(m); s = tt
    x = sum(np.sign(np.sin(2 * np.pi * f * (1 + dt) * s + R.random() * 6)) * .3 + np.sin(2 * np.pi * f * (1 + dt) * s) for dt in (-.003, 0, .004))
    return lp(x, bright, 2) * env(a, b, fi, fo) * (1 + .06 * np.sin(2 * np.pi * 5 * s)) * g
def vib(m, at, d, g):
    s = t_(d); f = hz(m)
    x = (np.sin(2 * np.pi * f * s) + .25 * np.sin(2 * np.pi * 4 * f * s) * np.exp(-s / .3)) * np.minimum(1, s / .25) * np.exp(-s / (d * .5))
    put(mus, x * (1 + .25 * np.sin(2 * np.pi * 5.5 * s)) * g, at, 1, (R.random() - .5) * .6)
drone = pad(38, 0.5, 15.2, .10, 2, 1) + pad(45, 4, 15.2, .06, 3, 1)
drone += pad(36, 14.9, 31.0, .10, 1, .4) + pad(43, 15.5, 31.0, .06, 2, .4) + pad(50, 22, 31.0, .03, 3, .4, 800)
drone += pad(41, 31.0, 40, .11, 1.5, 2.5) + pad(48, 32, 40, .07, 2, 2.5) + pad(57, 34.4, 40, .035, 1, 2.5, 900)
mus += np.stack([drone, drone * .95], 1)
for t0, ch in [(5.2, [50, 57, 62]), (8.2, [50, 57, 65]), (11.2, [46, 53, 62]), (15.0, [48, 55, 60]), (18.0, [46, 53, 58]),
               (23.0, [48, 55, 60]), (26.0, [43, 50, 55]), (31.4, [41, 48, 57])]:
    for j, m in enumerate(ch): put(mus, Pk.pluck('harp', m + 12, 3.2, vel=.55) * .2, t0 + j * 1.0, 1, -.3 + .3 * j)
for t0, m in [(27.0, 69), (28.6, 72), (30.2, 74)]: vib(m, t0, 2.4, .06)
ct = ev('count309')[0]['t']; put(mus, ding(1) * .1, ct, 1, .1)
put(mus, thump(1, 48) * .5, 34.4, 1, 0)
for j, m in enumerate([62, 65, 69, 74, 77]): put(mus, Pk.pluck('harp', m, 3.5, vel=.5) * .16, 35.0 + j * .5, 1, -.4 + .2 * j)

mix = vo + mus * (duck * .9)[:, None] + fx * (1 - .45 * np.clip(sm * 1.5, 0, 1))[:, None] + amb * .3
mix *= (np.clip((DUR - tt) / 1.2, 0, 1) ** 1.5)[:, None] * np.clip(tt / .02, 0, 1)[:, None]
mix = mix / max(1e-9, np.abs(mix).max()) * .89
sf.write(os.path.join(HERE, 'mix.wav'), mix.astype(np.float32), SR, subtype='PCM_24')
print('mix.wav', round(DUR, 2), 's')
