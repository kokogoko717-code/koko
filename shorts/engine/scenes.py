"""Пейзажи из точек для шортсов (замена травы W): dunes, city, mosque, sea.
build(scene, rng, n, W, H, HOR) → dict(x, y, lvl, lum, col(n,3), dz, kind, ph)
  kind: 0 — неподвижно (лёгкое дыхание), 1 — волна, 2 — окно (медленно гаснет/зажигается)
anim(L, t) → (x, y, lum_mul)"""
import math
import numpy as np


def _pts_on_poly(P, n, rng, jit=1.2):
    P = np.asarray(P, float); seg = P[1:] - P[:-1]; ln = np.linalg.norm(seg, axis=1)
    k = rng.choice(len(seg), n, p=ln / ln.sum()); u = rng.random(n)
    p = P[k] + seg[k] * u[:, None]
    return p + rng.normal(0, jit, (n, 2))


def _arc(cx, cy, r, a0, a1, m=60):
    a = np.linspace(a0, a1, m); return np.stack([cx + r * np.cos(a), cy + r * np.sin(a)], 1)


def _pack(parts, n, rng):
    """parts: [(pts(k,2), lvl, lum, col, dz, kind)] → обрезать/дополнить до n точек"""
    X, Y, LV, LU, C, Z, K = [], [], [], [], [], [], []
    for p, lvl, lum, col, dz, kind in parts:
        k = len(p); X.append(p[:, 0]); Y.append(p[:, 1])
        LV.append(np.broadcast_to(lvl, (k,)).astype(float)); LU.append(np.broadcast_to(lum, (k,)).astype(float))
        C.append(np.broadcast_to(np.asarray(col, float), (k, 3))); Z.append(np.full(k, dz)); K.append(np.full(k, kind))
    x, y = np.concatenate(X), np.concatenate(Y)
    idx = rng.permutation(len(x))[:n] if len(x) >= n else np.concatenate([np.arange(len(x)), rng.integers(0, len(x), n - len(x))])
    return dict(x=x[idx], y=y[idx], lvl=np.concatenate(LV)[idx], lum=np.concatenate(LU)[idx], col=np.concatenate(C)[idx],
                dz=np.concatenate(Z)[idx], kind=np.concatenate(K)[idx], ph=rng.uniform(0, 6.28, n))


def dunes(rng, n, W, H, HOR):
    parts = []
    cols = [(.62, .44, .26), (.78, .55, .30), (.92, .64, .34), (1.0, .72, .38)]
    for k in range(4):
        y0 = HOR - 70 + k * 105
        crest = lambda x, k=k, y0=y0: y0 + 38 * np.sin(x / (240 + 50 * k) + k * 1.7) + 16 * np.sin(x / 93 + k)
        m = 700 + 120 * k
        x = rng.uniform(-80, W + 80, m); y = crest(x) + rng.normal(0, 1.4, m)
        parts.append((np.stack([x, y], 1), .45 + .35 * k, .30 - .03 * k, cols[k], -.6 + .45 * k, 0))
        m2 = 380
        x = rng.uniform(-80, W + 80, m2); d = np.abs(rng.normal(0, 1, m2)) * 55
        parts.append((np.stack([x, crest(x) + d], 1), 1.2 + .5 * k, (.12 * np.exp(-d / 50)), cols[k], -.6 + .45 * k, 0))
    # две пальмы на дальнем гребне
    for bx, h, lean in ((170.0, 250.0, .18), (930.0, 200.0, -.22)):
        by = HOR - 70 + 38 * math.sin(bx / 240) + 16 * math.sin(bx / 93)
        top = np.array([bx + lean * h * 1.6, by - h])
        tr = np.array([[bx + lean * h * 1.6 * s ** 1.6, by - h * s] for s in np.linspace(0, 1, 20)])
        parts.append((_pts_on_poly(tr, 160, rng, .9), .5, .36, (.95, .62, .32), -.5, 0))
        for a in np.linspace(-2.9, -.25, 7):
            L = 95 + 25 * rng.random()
            fr = np.array([top + np.array([math.cos(a) * L * s, math.sin(a) * L * s + 55 * s * s]) for s in np.linspace(0, 1, 14)])
            parts.append((_pts_on_poly(fr, 40, rng, .9), .5, .32, (.98, .70, .36), -.5, 0))
    return _pack(parts, n, rng)


def city(rng, n, W, H, HOR):
    parts = []; x = -30.0
    base = HOR + 40
    while x < W + 30:
        w = rng.uniform(70, 170); h = rng.uniform(140, 470) * (1.0 if abs(x - W / 2) > 260 else .55)
        top = base - h
        outline = np.array([[x, base], [x, top], [x + w, top], [x + w, base]])
        parts.append((_pts_on_poly(outline, int(h / 4 + w / 5), rng, .8), .5, .10, (.75, .66, .50), -.3, 0))
        xs = np.arange(x + 12, x + w - 10, 22); ys = np.arange(top + 16, base - 14, 30)
        gx, gy = np.meshgrid(xs, ys); gx, gy = gx.ravel(), gy.ravel()
        lit = rng.random(gx.size) < .38
        warm = rng.random(gx.size) < .85
        col = np.where(warm[:, None], np.array([1.0, .78, .42])[None], np.array([.80, .88, 1.0])[None])
        lum = np.where(lit, .34 + .2 * rng.random(gx.size), .015)
        kind = np.where(rng.random(gx.size) < .12, 2, 0)
        parts.append((np.stack([gx, gy], 1), .45, lum, col, -.3, 0))
        sel = kind == 2
        if sel.any(): parts.append((np.stack([gx[sel], gy[sel]], 1), .45, .4, (1.0, .80, .45), -.3, 2))
        x += w + rng.uniform(4, 18)
    g = np.stack([rng.uniform(-40, W + 40, 500), base + rng.normal(0, 1.5, 500)], 1)
    parts.append((g, .6, .12, (.8, .7, .5), -.2, 0))
    return _pack(parts, n, rng)


def mosque(rng, n, W, H, HOR):
    return _scale(_mosque(rng, n, W, H, HOR - 40), W / 2, HOR - 30, .8)


def _scale(L, cx, by, k):
    L['x'] = cx + (L['x'] - cx) * k; L['y'] = by + (L['y'] - by) * k; return L


def _mosque(rng, n, W, H, HOR):
    parts = []; cx = W / 2; base = HOR + 10
    gold, win = (1.0, .86, .56), (1.0, .74, .40)
    body = np.array([[cx - 210, base], [cx - 210, base - 140], [cx + 210, base - 140], [cx + 210, base]])
    parts.append((_pts_on_poly(body, 500, rng), .45, .30, gold, -.2, 0))
    dome = _arc(cx, base - 140, 140, math.pi, 2 * math.pi, 90)
    parts.append((_pts_on_poly(dome, 700, rng), .45, .38, gold, -.2, 0))
    parts.append((_pts_on_poly([[cx, base - 280], [cx, base - 330]], 50, rng, .6), .4, .45, gold, -.2, 0))
    parts.append((_pts_on_poly(_arc(cx + 6, base - 345, 14, .9, 5.4, 30), 60, rng, .5), .35, .5, gold, -.2, 0))
    for sx in (-1, 1):
        d = _arc(cx + sx * 150, base - 140, 62, math.pi, 2 * math.pi, 50)
        parts.append((_pts_on_poly(d, 260, rng), .5, .30, gold, -.2, 0))
        mx = cx + sx * 380; mt = base - 360
        m = np.array([[mx - 18, base], [mx - 18, mt], [mx + 18, mt], [mx + 18, base]])
        parts.append((_pts_on_poly(m, 380, rng), .45, .30, gold, -.2, 0))
        parts.append((_pts_on_poly([[mx - 30, base - 230], [mx + 30, base - 230]], 50, rng), .45, .32, gold, -.2, 0))
        parts.append((_pts_on_poly([[mx - 18, mt], [mx, mt - 60], [mx + 18, mt]], 120, rng), .45, .34, gold, -.2, 0))
    for wx in np.linspace(cx - 165, cx + 165, 6):            # арочные окна, тёплый свет
        a = np.concatenate([[[wx - 14, base - 20]], _arc(wx, base - 80, 14, math.pi, 2 * math.pi, 16), [[wx + 14, base - 20]]])
        parts.append((_pts_on_poly(a, 60, rng, .6), .4, .42, win, -.2, 0))
    g = np.stack([rng.uniform(-40, W + 40, 500), base + rng.normal(0, 1.5, 500)], 1)
    parts.append((g, .6, .12, (.85, .72, .50), -.2, 0))
    return _pack(parts, n, rng)


def sea(rng, n, W, H, HOR, moon_x):
    parts = []; top = HOR - 160
    hz = np.stack([rng.uniform(-40, W + 40, 500), top + rng.normal(0, 1.0, 500)], 1)
    parts.append((hz, .4, .22, (.85, .82, .70), -.8, 0))
    R = 16
    for r in range(R):
        q = r / (R - 1); y = top + 14 + (H - top) * q ** 1.7
        m = 140 + int(60 * q)
        x = rng.uniform(-60, W + 60, m)
        path = np.exp(-((x - moon_x) / (40 + 160 * q)) ** 2)
        lum = .05 + .09 * (1 - q) + .55 * path * (1 - .4 * q)
        col = np.where((path > .3)[:, None], np.array([1.0, .92, .74])[None], np.array([.45, .66, .62])[None])
        parts.append((np.stack([x, np.full(m, y)], 1), .5 + 2.6 * q ** 1.3, lum, col, -.6 + 1.4 * q, 1))
    return _pack(parts, n, rng)


def build(scene, rng, n, W, H, HOR, moon_x=790.0):
    if scene == 'dunes': return dunes(rng, n, W, H, HOR)
    if scene == 'city': return city(rng, n, W, H, HOR)
    if scene == 'mosque': return mosque(rng, n, W, H, HOR)
    if scene == 'sea': return sea(rng, n, W, H, HOR, moon_x)
    return None


def anim(L, t):
    x, y = L['x'], L['y']; k = L['kind']; ph = L['ph']
    wave = k == 1
    amp = 1.5 + 7 * np.clip((y - 1000) / 900, 0, 1)
    y = y + np.where(wave, amp * np.sin(x / 55 - t * 1.1 + ph * .2), 0)
    x = x + np.where(wave, 2.5 * np.sin(t * .4 + ph), 0)
    lm = np.where(wave, .75 + .35 * np.sin(x / 23 + t * 2.1 + ph) ** 2,
                  np.where(k == 2, .1 + .9 * (np.sin(t * .25 + ph) > -.2), .9 + .1 * np.sin(2 * math.pi * t / 5.5 + ph)))
    return x, y, lm
