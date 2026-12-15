"""Sound for «Путник» (35 s). Reads events.json (node core/render/events.mjs <project> --size 1080x1920) and the voices:
voice/hook.wav, voice/end.wav (ElevenLabs, channel voice XCV7OOxwKwPMAdSwpD4R, checked by speech recognition) and the
hadith readings checked in loop/hadis-putnik/voice (ar.wav — Arabic, recognition 100 %; ru.wav — Russian).
Writes mix.wav (48 kHz stereo, film length). mux.sh brings it to −14 LUFS.
The voice leads; music sits about 17 dB under it. World: night wind, steps in the dust, the staff, the knife cutting the sky,
the paper rush at the gate. Music: 60 bpm in three, D minor; a low bowed drone and harp from the Arabic, the drone opens to
F major at dawn, a bowed vibraphone line rises to the sun; a second of silence after «путник», then a low drum and a bell.
    LIB=/root/lemo-opuscar $LIB/.venv/bin/python audio.py
"""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ.get('LIB', '/root/lemo-opuscar'); sys.path.insert(0, LIB)
import numpy as np, soundfile as sf
from core.audio import sfx as X, pluck as Pk
from core.audio.sfx import SR, noise, bp, lp, hp, env_exp, t_, norm, thump, brown, ding

X._rng = np.random.default_rng(6416); R = np.random.default_rng(40)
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

# ================================================================== voices
VO = {'hook': 'voice/hook.wav', 'ar': '../loop/hadis-putnik/voice/ar.wav', 'ru': '../loop/hadis-putnik/voice/ru.wav', 'end': 'voice/end.wav'}
speech = np.zeros(N)
for e in ev('vo'):
    x, sr = sf.read(os.path.join(HERE, VO[e['id']])); assert sr == SR
    if x.ndim > 1: x = x.mean(1)
    put(vo, x, e['t'], .9)
    s = int(e['t'] * SR); speech[s:s + len(x)] = 1
# ducking curve: smoothed speech mask
k = int(.25 * SR); cs = np.concatenate([[0], np.cumsum(speech)]); i = np.arange(N); sm = (cs[np.minimum(N, i + k // 2)] - cs[np.maximum(0, i - k // 2)]) / k
duck = 1 - .86 * np.clip(sm * 1.5, 0, 1)          # about −17 dB under the voice

# ================================================================== the world
w1, w2 = lp(brown(DUR + .1), 520)[:N], lp(brown(DUR + .1), 480)[:N]
gust = .6 + .4 * np.sin(2 * np.pi * tt / 7.3) * np.sin(2 * np.pi * tt / 3.1 + 1)
whis = bp(noise(DUR + .1), 900, 2600)[:N] * (.5 + .5 * np.sin(2 * np.pi * tt / 5.2)) * .08
wind_lvl = .9 - .35 * np.clip((tt - 30) / 4, 0, 1)
amb[:, 0] = norm(w1) * .5 * gust * wind_lvl + whis; amb[:, 1] = norm(w2) * .5 * gust * wind_lvl + whis * .8
# distant village: a low murmur while the houses pass, gone at the gate
vill = bp(noise(DUR + .1), 250, 700)[:N] * env(1, 15.8, 1, 1.2) * .05
amb += np.stack([vill, vill * .8], 1)

def dust_step(v):
    d = .14; s = t_(d)
    crunch = bp(noise(d), 300, 2400) * env_exp(d, .035) * (1 + .6 * (R.random(len(s)) > .97))
    return norm(crunch + np.sin(2 * np.pi * 85 * s) * env_exp(d, .03) * .6) * v
def staff(v):
    d = .18; s = t_(d)
    return norm(np.sin(2 * np.pi * 820 * s) * env_exp(d, .025) + np.sin(2 * np.pi * 1530 * s) * env_exp(d, .012) * .5 + bp(noise(d), 1500, 5000) * env_exp(d, .006) * .6) * v
def knife(d):
    s = t_(d); g = (R.random(len(s)) > .6).astype(float)
    x = hp(noise(d), 2500) * lp(g, 60) * np.sin(np.pi * s / d) ** .5
    return norm(x)
# how near the traveller is to the camera: loud steps at the start, distant from the air
near = lambda t: 1.0 if t < 3 else (.7 if t < 8 else (.55 if t < 15 else (.75 if t < 29 else max(.08, .75 - (t - 29) * .2))))
for e in ev('step'):
    t = e['t']; v = near(t) * (.85 + .3 * R.random())
    put(fx, dust_step(.5 * v), t, 1, -.15 if e['i'] % 2 else .15)
    if e.get('staff'): put(fx, staff(.28 * v), t + .03, 1, .35)
for e in ev('carve'):
    d = {'hook': .6, 'ar': 1.0, 'end': .8}[e['id']]
    put(fx, knife(d) * .22, e['t'], 1, 0)
for e in ev('uncarve'): put(fx, knife(.5) * .12, e['t'], 1, .2)
g = ev('gate')[0]['t']
rush = bp(noise(.9), 600, 7000) * np.sin(np.pi * t_(.9) / .9) ** 2
put(fx, norm(rush) * .3, g, 1, 0)

# ================================================================== music
def pad(m, a, b, g, fi=1.5, fo=1.5, bright=500):
    f = hz(m); s = tt
    x = sum(np.sign(np.sin(2 * np.pi * f * (1 + dt) * s + R.random() * 6)) * .3 + np.sin(2 * np.pi * f * (1 + dt) * s) for dt in (-.003, 0, .004))
    x = lp(x, bright, 2) * env(a, b, fi, fo) * (1 + .06 * np.sin(2 * np.pi * 5 * s))
    return x * g
def vib(m, at, d, g):
    s = t_(d); f = hz(m)
    x = (np.sin(2 * np.pi * f * s) + .25 * np.sin(2 * np.pi * 4 * f * s) * np.exp(-s / .3)) * np.minimum(1, s / .25) * np.exp(-s / (d * .5))
    x *= 1 + .25 * np.sin(2 * np.pi * 5.5 * s)
    put(mus, x * g, at, 1, (R.random() - .5) * .6)
# the drone: D under the village, F–A–C at dawn, D major colour on the sun
drone = pad(38, 3.4, 16.6, .10, 2, 1.5) + pad(45, 5, 16.6, .06, 3, 1.5)
drone += pad(41, 16.0, 28.9, .10, 1.5, .25) + pad(48, 17.5, 28.9, .06, 2, .25) + pad(57, 21, 28.9, .035, 3, .25, 900)
drone += pad(38, 29.8, 35, .11, .05, 2.5) + pad(45, 29.8, 35, .07, .3, 2.5) + pad(54, 30.4, 35, .035, 1, 2.5, 900)
mus += np.stack([drone, drone * .95], 1)
# harp on the beats of a slow three (60 bpm): one bar = 3 s
BAR = 3.0
harpline = [(3.6, [50, 57, 62]), (6.6, [50, 57, 65]), (9.6, [46, 53, 62]), (12.6, [45, 52, 61]),
            (16.0, [41, 48, 57]), (19.0, [43, 50, 58]), (22.0, [41, 48, 57]), (25.0, [46, 53, 62])]
for t0, ch in harpline:
    for j, m in enumerate(ch):
        put(mus, Pk.pluck('harp', m + 12, 3.2, vel=.55) * .22, t0 + j * 1.0, 1, -.3 + .3 * j)
# the vibraphone rises with the sun
for t0, m in [(22.0, 69), (24.0, 72), (26.0, 74), (27.5, 76)]: vib(m, t0, 2.6, .06)
# silence after «путник», then the drum and the bell on the rise
quiet = 1 - env(28.85, 29.75, .12, .05)
mus *= quiet[:, None]
put(mus, thump(1, 48) * .55, 29.75, 1, 0)
put(mus, ding(1) * .12, 29.85, 1, .1)
for j, m in enumerate([62, 66, 69, 74, 78]): put(mus, Pk.pluck('harp', m, 3.5, vel=.5) * .18, 30.6 + j * .5, 1, -.4 + .2 * j)
vib(74, 32.2, 3.0, .05)

# ================================================================== mix
mix = vo + mus * (duck * .9)[:, None] + fx * (1 - .45 * np.clip(sm * 1.5, 0, 1))[:, None] + amb * .35
fade = np.clip((DUR - tt) / 1.2, 0, 1) ** 1.5; fade = np.maximum(fade, 0); mix *= fade[:, None]
mix *= np.clip(tt / .02, 0, 1)[:, None]
mix = mix / max(1e-9, np.abs(mix).max()) * .89
sf.write(os.path.join(HERE, 'mix.wav'), mix.astype(np.float32), SR, subtype='PCM_24')
print('mix.wav', round(DUR, 2), 's')
