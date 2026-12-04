"""Sound for a Surprise Box episode: no music, no voice. Quiet room/air bed + glass and metal foley from events.json → mix.wav (48 k stereo)."""
import json, os, sys, numpy as np, soundfile as sf
HERE = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.environ['LIB'], 'core/audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, norm, limit, add, compress

rng = np.random.default_rng(31)
ev = json.load(open(os.path.join(HERE, 'events.json')))
DUR = ev['dur']; N = int(round(DUR * SR))
fx = np.zeros((N, 2)); bed = np.zeros((N, 2))
def nz(d): return rng.standard_normal(int(round(d * SR)))

def sweep(d, v):
    tt = t_(d); n = nz(d); out = np.zeros_like(n); hop = 480
    for i in range(0, len(n), hop):
        f = 2500 + 5000 * (i / len(n)); s = bp(n[max(0, i - 4000):i + hop], f * .8, f * 1.25)[-hop:]; out[i:i + len(s)] = s
    part = sum(a * np.sin(2 * np.pi * f * tt + rng.random() * 6) for f, a in [(3136, .4), (4435, .3), (5274, .2)])
    return norm((out * .8 + part * .08) * np.sin(np.pi * tt / d) ** 2) * v
def panned(buf, x, at, p0, p1):
    s = int(at * SR); n = len(x); pan = np.linspace(p0, p1, n); l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    e = min(len(buf), s + n); buf[s:e, 0] += x[:e - s] * l[:e - s] * 1.414; buf[s:e, 1] += x[:e - s] * r[:e - s] * 1.414
def click(v=1.0):
    d = .12; tt = t_(d)
    tr = hp(nz(d), 3000) * env_exp(d, .0012)
    res = sum(a * np.sin(2 * np.pi * f * tt + rng.random() * 6) * env_exp(d, tau) for f, a, tau in [(3200, .55, .018), (5100, .35, .012), (1900, .3, .025)])
    return norm(tr + res + np.sin(2 * np.pi * 120 * tt) * env_exp(d, .018) * .6) * v
def ding(freqs=(2093, 2637, 3136), d=2.8, v=1.0):
    tt = t_(d); x = np.zeros_like(tt)
    for f in freqs:
        for m, a, tau in [(1, 1, .8), (2.76, .35, .35), (5.4, .15, .15)]: x += a * np.sin(2 * np.pi * f * m * tt + rng.random() * 6) * env_exp(d, tau)
    x[:96] *= np.linspace(0, 1, 96); return norm(x) * v
def rattle(v):
    """box trembles on its metal plate: a burst of tiny glass ticks + a low wooden-ish thump"""
    d = .5; out = np.zeros(int(d * SR)); tt = t_(d)
    for k in range(9):
        at = k * .028 + rng.random() * .01; g = np.exp(-at / .12)
        c = click(.5 * g); i = int(at * SR); out[i:i + len(c)] += c[:len(out) - i]
    out += np.sin(2 * np.pi * 85 * tt) * env_exp(d, .05) * .8
    return norm(out) * v
def slide(d, v):
    tt = t_(d); n = bp(nz(d), 300, 1400); e = np.sin(np.pi * np.clip(tt / d, 0, 1)) ** 1.5
    return norm(n * (1 + .5 * np.sin(2 * np.pi * 7 * tt)) * e + bp(nz(d), 2500, 6000) * .08 * e) * v
def tock(v):
    d = .15; tt = t_(d); return norm(np.sin(2 * np.pi * 420 * tt) * env_exp(d, .02) + bp(nz(d), 800, 3000) * env_exp(d, .006) * .6) * v
def whoosh(d, v, f0, f1, rev=False):
    tt = t_(d); n = nz(d); out = np.zeros_like(n); hop = 480
    for i in range(0, len(n), hop):
        f = f0 + (f1 - f0) * i / len(n); s = bp(n[max(0, i - 3000):i + hop], f * .6, f * 1.5)[-hop:]; out[i:i + len(s)] = s
    e = (tt / d) ** 3 if rev else np.sin(np.pi * tt / d) ** 2
    return norm(out * e) * v

for e in ev['ev']:
    ty, t = e['type'], e['t']
    if ty == 'sweep': panned(fx, sweep(e['d'], e['v']), t, *e['pan'])
    elif ty == 'rattle': add(fx, rattle(e['v']), t, 1, rng.uniform(-.2, .2))
    elif ty == 'slide': add(fx, slide(e['d'], e['v']), t, 1, .1)
    elif ty == 'tock': add(fx, tock(e['v']), t, 1, 0)
    elif ty == 'lift': add(fx, whoosh(e['d'], e['v'], 300, 1500), t, 1, 0)
    elif ty == 'revwhoosh': add(fx, whoosh(e['d'], e['v'], 400, 3000, rev=True), t, 1, 0)
    elif ty == 'snap':
        for k in range(6): add(fx, click(.55 + .08 * k), t - .075 + k * .015, 1, (k - 2.5) * .25)
        add(fx, ding(v=.6), t, 1, 0)

# quiet bed: warm room tone + soft air, dips to near-silence 11.0–11.5 (breath before the reveal)
tt = np.arange(N) / SR
room = lp(rng.standard_normal(N), 220, 2) * 1.0 + bp(rng.standard_normal(N), 400, 2500) * .08
room = norm(room) * .08 * (1 + .15 * np.sin(2 * np.pi * tt / 9))
dip = np.interp(tt, [0, 7.9, 8.0, 8.35, 8.5, DUR], [1, 1, .08, .08, 1, 1])
bed[:, 0] = room * dip; bed[:, 1] = np.roll(room, 2400) * dip
# a gentle ringing tail after the snap (glass resonance), wordless and unmusical
mix = fx * .5 + bed
mix *= np.interp(tt, [0, .015, DUR - .015, DUR], [0, 1, 1, 0])[:, None]   # loop: only click-free micro fades
mix = mix / (np.abs(mix).max() + 1e-9)
mix = np.stack([compress(mix[:, c], .12, 5.0, .002, .12) for c in (0, 1)], 1)
mix = mix / (np.abs(mix).max() + 1e-9)
mix = np.stack([limit(mix[:, 0], .45), limit(mix[:, 1], .45)], 1)
mix = mix / (np.abs(mix).max() + 1e-9) * .85
sf.write(os.path.join(HERE, 'mix.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
print('mix.wav', DUR, 's')
