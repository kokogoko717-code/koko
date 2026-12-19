# Синтез звукового дизайна для анимации логотипа (кадры @30fps). Запуск: python3 sfx.py
import numpy as np, wave
SR = 48000; FPS = 30; DUR = 330 / FPS
N = int(SR * DUR); L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(7)
t_all = np.arange(N) / SR

def put(sig, frame, pan=0.0, gain=1.0):
    i = int(frame / FPS * SR); sig = sig[: max(0, N - i)]
    L[i:i+len(sig)] += sig * gain * np.sqrt((1 - pan) / 2)
    R[i:i+len(sig)] += sig * gain * np.sqrt((1 + pan) / 2)

def lp(x, a):  # one-pole lowpass, a = coefficient array or float
    y = np.zeros_like(x); s = 0.0; a = np.broadcast_to(a, x.shape)
    for k in range(len(x)): s += a[k] * (x[k] - s); y[k] = s
    return y

def env(n, att, rel):
    t = np.arange(n) / SR; e = np.minimum(t / max(att, 1e-4), 1) * np.exp(-np.maximum(t - att, 0) / rel); return e

def whoosh(dur, f0=0.02, f1=0.35, peak=0.6):
    n = int(dur * SR); x = rng.standard_normal(n); p = np.linspace(0, 1, n)
    a = f0 + (f1 - f0) * np.sin(np.pi * np.minimum(p / peak, 1) / 2)
    y = lp(x, a) - lp(x, a * 0.15)
    e = np.where(p < peak, (p / peak) ** 2, np.exp(-(p - peak) / (1 - peak) * 4))
    return y * e / (np.abs(y).max() + 1e-9)

def boom(dur=1.6, f=48):
    n = int(dur * SR); t = np.arange(n) / SR
    fr = f + 70 * np.exp(-t * 18); ph = 2 * np.pi * np.cumsum(fr) / SR
    s = np.sin(ph) * np.exp(-t * 3.2)
    click = lp(rng.standard_normal(n), 0.25) * np.exp(-t * 60) * 0.5
    return np.tanh((s + click) * 1.6) * 0.9

def chime(freqs, dur=2.5, dec=1.6):
    n = int(dur * SR); t = np.arange(n) / SR; y = np.zeros(n)
    for j, f in enumerate(freqs):
        for h, g in ((1, 1), (2.76, 0.3), (5.4, 0.12)):
            y += g * np.sin(2 * np.pi * f * h * t + j) * np.exp(-t * dec * h)
    return y * env(n, 0.004, 9) / len(freqs)

def sparkle(dur=1.2, count=26, lo=2400, hi=6000):
    n = int(dur * SR); y = np.zeros(n)
    for _ in range(count):
        st = int(rng.uniform(0, 0.8) * n); f = rng.uniform(lo, hi); m = int(0.25 * SR)
        t = np.arange(m) / SR; g = np.sin(2 * np.pi * f * t) * np.exp(-t * 22) * rng.uniform(0.3, 1)
        y[st:st+m] += g[: n - st]
    return y / (np.abs(y).max() + 1e-9)

def riser(dur):
    n = int(dur * SR); t = np.arange(n) / SR; p = t / dur
    f = 180 * 2 ** (p * 3); ph = 2 * np.pi * np.cumsum(f) / SR
    tone = (np.sin(ph) + 0.5 * np.sin(ph * 1.5)) * p ** 2
    return 0.5 * tone + 0.6 * whoosh(dur, 0.01, 0.3, 0.98)

# Ambient pad (D minor-ish drone) under everything
pad = np.zeros(N)
for f, g in ((73.4, 1), (110, 0.6), (146.8, 0.45), (220, 0.25)):
    pad += g * np.sin(2 * np.pi * f * t_all + 0.3 * np.sin(2 * np.pi * 0.2 * t_all))
pad = lp(pad, 0.05) * np.clip(t_all / 1.2, 0, 1) * np.clip((DUR - t_all) / 1.5, 0, 1)
L += pad * 0.10; R += pad * 0.10

put(riser(0.85), 0, gain=0.35)                    # light streak grows
put(boom(1.2, 60), 24, gain=0.35); put(sparkle(1.0), 24, gain=0.12)   # flash
put(whoosh(0.7), 26, pan=-0.2, gain=0.45)          # dome flies in
put(boom(1.8, 44), 46, gain=0.75)                  # dome lands (+rings)
put(chime([587, 880, 1175], 3, 1.2), 46, gain=0.25)
put(whoosh(0.45, 0.05, 0.5, 0.4), 46, pan=0.2, gain=0.3)   # book opens
for k, (f, pan) in enumerate(((72, -0.5), (80, 0), (88, 0.5))):  # K, COO, M
    put(whoosh(0.35, 0.05, 0.6, 0.7), f - 8, pan=pan, gain=0.35)
    put(boom(0.6, 70 + k * 8), f + 6, pan=pan, gain=0.45)
put(whoosh(0.6, 0.08, 0.7, 0.5), 102, gain=0.22)  # ACADEMY swish
put(chime([1318, 1760], 2, 2.2), 122, pan=0.1, gain=0.18)   # medallion
put(sparkle(1.4, 30), 120, gain=0.10)
put(chime([587, 740, 880, 1175], 3.5, 0.9), 152, gain=0.22)  # glow
put(whoosh(1.3, 0.02, 0.3, 0.5), 168, pan=-0.6, gain=0.25)   # lens flare
# Final tilted spin: two whooshes + riser, then big impact
put(whoosh(1.0, 0.02, 0.4, 0.55), 236, pan=-0.4, gain=0.55)
put(whoosh(1.0, 0.03, 0.5, 0.6), 262, pan=0.4, gain=0.55)
put(riser(2.0), 238, gain=0.25)
put(boom(2.4, 40), 297, gain=1.0)
put(chime([293.7, 587, 880, 1175, 1760], 4, 0.7), 297, gain=0.35)
put(sparkle(1.6, 40), 298, gain=0.16)
put(sparkle(1.0, 20), 302, gain=0.10)

# simple stereo reverb (feedback delays)
for d, g in ((0.031, 0.35), (0.047, 0.3), (0.071, 0.25), (0.113, 0.2)):
    k = int(d * SR)
    for ch, off in ((L, 0), (R, 7)):
        tmp = np.zeros(N); tmp[k+off:] = ch[:N-k-off] * g; ch += lp(tmp, 0.3)

mix = np.stack([L, R], 1); mix = np.tanh(mix / (np.abs(mix).max() * 0.85)) * 0.89
with wave.open('public/sfx.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype('<i2').tobytes())
print('ok', DUR)
