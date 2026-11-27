#!/usr/bin/env python3
"""«Дуа на ночь перед сном» — Firefly Pointillism, 1080×1920 (шортс), 30 fps. Каждый кадр считается сам по себе (детерминированно).

Один пул точек на весь фильм:
  X слова   5200 : светлячки в поле → арабские слова дуа (страница за страницей) → звёзды
  F светлячки 2600 : поле светлячков, вспыхивают волной на каждом повторе
  W трава   4200 : три глубины травы у горизонта
  B небо    1620 : звёзды + полумесяц
  guide 1        : беспокойный огонёк в начале → звезда у полумесяца

  python film.py still 3 20 60      # кадры → out/stills/
  python film.py render 0 574.75 out/video.mp4
"""
import os, sys, math, json, subprocess
os.environ.setdefault('FILM_SIZE', '1080x1920')
import numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__)); PROJ = os.environ.get('PROJ', os.getcwd()); sys.path.insert(0, HERE)
from engine import (W, H, SEED, c01, sstep, e_io, key, pulse, grid_sample, splat, up2, background, tiles, tile_full,
                    LV_SIG, LV_RES, LV_GAIN, EXPO, HALO)
import script as S
import scenes as SCN
SCENE = S.SCENE
SKY_F = SCENE in ('dunes', 'city', 'mosque', 'sea')

FPS = 30
TL = json.load(open(os.path.join(PROJ, 'timeline.json')))
DUR = TL['DUR']; MK = TL['marks']
FONT_AR = os.path.join(HERE, 'fonts', 'Amiri-Regular.ttf')
FONT_RU = os.path.join(HERE, 'fonts', 'Lora.ttf')
FONT_RUI = os.path.join(HERE, 'fonts', 'Lora-Italic.ttf')

HOR = 1240.0
TEXT_C = np.array([540.0, 740.0])
MOON = np.array([790.0, 330.0]); MOON_R = 70.0
STAR = np.array([836.0, 334.0])         # звезда в раскрытии полумесяца (конечное место огонька)

TITLE = np.array([1.0, .90, .58])
FIRE = np.array([.86, 1.0, .40])
COLD = np.array([.86, .90, 1.0])
MOONC = np.array([1.0, .93, .74])
EMBER = np.array([1.0, .62, .28])
NX, NF, NW, NB = 5200, 2600, 4200, 1620

FLASH = [e['t'] for e in TL['ev'] if e['type'] == 'flash']
GUSTS = [e['t'] for e in TL['ev'] if e['type'] == 'gust']
T_RISE = MK['rise']; T_OUT = MK['out']; T_WORLD = MK['world']; T_CALM = MK['calm']


# ---------------------------------------------------------------- арабский текст → маска
def ar_font(size): return ImageFont.truetype(FONT_AR, size, layout_engine=ImageFont.Layout.RAQM)


def ar_mask(lines):
    size = 104 if len(lines) == 1 else 124
    img = Image.new('L', (W, H), 0); d = ImageDraw.Draw(img)
    while True:
        f = ar_font(size)
        wmax = max(d.textlength(s, font=f, direction='rtl', language='ar') for s in lines)
        if wmax <= 900 or size < 60: break
        size -= 4
    ys = [TEXT_C[1]] if len(lines) == 1 else [TEXT_C[1] - 95, TEXT_C[1] + 95]
    for s, y in zip(lines, ys):
        d.text((TEXT_C[0], y), s, font=f, fill=255, anchor='mm', direction='rtl', language='ar')
    return np.array(img) > 110


# ---------------------------------------------------------------- модель
class Model:
    def __init__(self):
        rng = np.random.default_rng(SEED); self.rng = rng
        R = rng.random
        # ---- X: свободные светлячки
        self.Xr = dict(ph=R(NX) * 6.28, rate=.25 + .5 * R(NX), w1=.3 + .9 * R(NX), w2=.3 + .9 * R(NX), p1=R(NX) * 6.28, p2=R(NX) * 6.28,
                       dl=R(NX), sw=rng.normal(0, 1, NX))
        self.Xf = dict(x=rng.uniform(-60, W + 60, NX), y=HOR + 20 - 720 * R(NX) ** 1.7, lvl=rng.uniform(.9, 2.4, NX),
                       lum=.05 + .09 * R(NX), dz=rng.uniform(-.4, .5, NX))
        # ---- X: страницы дуа
        self.pages = {}
        for dd in S.DUAS:
            for k, p in enumerate(dd['pages']):
                m = ar_mask(p.get('ar_v', p['ar'])); A = m.sum()
                tg = grid_sample(m, NX, rng)
                tg = tg[np.argsort(tg[:, 0] + rng.normal(0, 6, NX), kind='stable')]     # по x: слова переходят на соседнее место
                xn = (tg[:, 0] - tg[:, 0].min()) / max(1, np.ptp(tg[:, 0]))
                dens = math.sqrt(A / NX)
                self.pages[(dd['n'], k)] = dict(p=tg, xn=xn, lum=.42 * (dens / 2.6) ** 2)
        # ---- X: звёзды после подъёма
        self.Xs = dict(x=rng.uniform(40, W - 40, NX), y=20 + 500 * R(NX) ** 1.3, lum=.015 + .2 * R(NX) ** 4)
        # ---- F: светлячки поля
        self.F = dict(x=rng.uniform(-60, W + 60, NF), y=HOR + 40 - 650 * R(NF) ** 2.2, lvl=rng.uniform(.3, 2.0, NF),
                      dz=rng.uniform(-.5, .7, NF), ph=R(NF), rate=.12 + .22 * R(NF), w1=.3 + .9 * R(NF), p1=R(NF) * 6.28,
                      lum=.5 + .8 * R(NF), warm=R(NF) < .25, dl=R(NF))
        # ---- W: трава, три глубины
        nbl = 900; per = NW // nbl
        band = rng.choice(3, nbl, p=[1.0, 0, 0] if SCENE == 'lake' else [.42, .36, .22])
        bx = rng.uniform(-150, W + 150, nbl)
        by = np.where(band == 0, HOR + rng.uniform(-4, 18, nbl), np.where(band == 1, HOR + rng.uniform(14, 75, nbl), HOR + rng.uniform(80, 330, nbl)))
        bh = np.where(band == 0, rng.uniform(8, 24, nbl), np.where(band == 1, rng.uniform(22, 58, nbl), rng.uniform(70, 190, nbl)))
        bi = np.repeat(np.arange(nbl), per); bi = np.concatenate([bi, rng.integers(0, nbl, NW - len(bi))])
        bd = band[bi]
        self.Wb = dict(x=bx[bi], y=by[bi], h=bh[bi], lean=rng.normal(0, .2, nbl)[bi], ph=rng.uniform(0, 6.28, nbl)[bi], band=bd,
                       s=np.sqrt(R(NW)), lvl=np.where(bd == 0, .6, np.where(bd == 1, 1.3, 2.7 + .8 * R(NW))),
                       lum=np.where(bd == 0, .16, np.where(bd == 1, .17, .10)) * (.6 + .7 * R(NW)),
                       dz=np.where(bd == 0, -.6, np.where(bd == 1, -.2, .8)), dl=R(NW), ember=R(NW) < .06)
        q = c01((self.Wb['y'] - HOR + 10) / 330)
        self.Wb['col'] = np.array([.30, .60, .20])[None] * (1 - q[:, None]) + np.array([.62, .88, .30])[None] * q[:, None]
        self.Ls = SCN.build(SCENE, rng, NW, W, H, HOR, MOON[0])
        # ---- B: звёзды + полумесяц
        nm = 520; pts = []
        while len(pts) < nm:
            c = MOON + rng.uniform(-MOON_R, MOON_R, (nm * 4, 2))
            r1 = np.linalg.norm(c - MOON, axis=1); r2 = np.linalg.norm(c - (MOON + np.array([.42, -.16]) * MOON_R), axis=1)
            ok = (r1 < MOON_R) & (r2 > .84 * MOON_R); pts += list(c[ok])
        moon = np.array(pts[:nm])
        edge = np.abs(np.linalg.norm(moon - MOON, axis=1) - MOON_R) < 6
        ns = NB - nm; sx, sy = [], []
        while len(sx) < ns:
            x, y = rng.uniform(0, W), 15 + (HOR - 60) * rng.random() ** 1.5
            if 60 < x < 1020 and 600 < y < 1010: continue          # над словами небо чище
            if np.linalg.norm([x - MOON[0], y - MOON[1]]) < 150: continue
            sx.append(x); sy.append(y)
        self.B = dict(x=np.concatenate([moon[:, 0], sx]), y=np.concatenate([moon[:, 1], sy]),
                      lum=np.concatenate([np.where(edge, .55, .34) * (.8 + .4 * R(nm)), .02 + .34 * R(ns) ** 3.4]),
                      ph=R(NB) * 6.28, moon=np.arange(NB) < nm, dl=R(NB))
        self.Bcol = np.where(self.B['moon'][:, None], MOONC[None], COLD[None])
        # ---- сегменты состояний X
        segs = [(-1e9, ('free',), 'start')]
        for p in TL['pages']:
            if p['g0'] is not None: segs.append((p['g0'], ('text', (p['dua'], p['page'])), 'gather'))
        for g in GUSTS: segs.append((g, ('free',), 'gust'))
        segs.append((T_RISE, ('stars',), 'rise'))
        self.segs = sorted(segs, key=lambda s: s[0])

    # ---------------- состояния X
    def X_state(self, st, t):
        r = self.Xr
        if st[0] == 'free':
            f = self.Xf
            x = f['x'] + 26 * np.sin(r['w1'] * .5 * t + r['p1']) + 12 * np.sin(r['w2'] * .9 * t + r['p2'])
            y = f['y'] + 14 * np.sin(r['w2'] * .45 * t + r['p2']) + 6 * np.sin(r['w1'] * 1.1 * t + r['p1'])
            fl = pulse(t * r['rate'] + r['ph'] / 6.28, .1)
            k = .45 if SKY_F else 1.0; c = np.array([1.0, .9, .65]) if SKY_F else FIRE
            return np.stack([x, y], 1), f['lvl'], f['lum'] * (.25 + 2.2 * fl) * k, np.tile(c, (NX, 1)), f['dz']
        if st[0] == 'text':
            pg = self.pages[st[1]]
            sh = .35 * np.stack([np.sin(1.3 * t + r['p1']), np.sin(1.1 * t + r['p2'])], 1)
            br = 1 + .07 * np.sin(2 * math.pi * t / 5.5 + r['ph'] * .3)
            return pg['p'] + sh, np.full(NX, .32), pg['lum'] * br * (.85 + .3 * (r['dl'] > .93)), np.tile(TITLE, (NX, 1)), np.zeros(NX)
        s = self.Xs
        x = s['x'] + 3 * np.sin(.07 * t + r['p1']); y = s['y'] + 2 * np.sin(.05 * t + r['p2'])
        tw = 1 + .25 * np.sin(1.7 * t + r['ph'])
        col = COLD[None] * .6 + TITLE[None] * .4
        return np.stack([x, y], 1), np.full(NX, .35), s['lum'] * tw, np.tile(col, (NX, 1)), np.full(NX, -.9)

    def X_eval(self, t):
        i = max(k for k, s in enumerate(self.segs) if s[0] <= t)
        t0, st, kind = self.segs[i]
        B = self.X_state(st, t)
        if kind == 'start':
            return B
        A = self.X_state(self.segs[i - 1][1], t)
        r = self.Xr
        if kind == 'gather':
            pg = self.pages[st[1]]; dur = 1.9
            dl = .75 * (1 - pg['xn']) + .25 * r['dl']                 # справа налево, как пишут по-арабски
        elif kind == 'gust':
            dur = 2.4; dl = .6 * c01((A[0][:, 0] - 200) / 1500) + .3 * r['dl']
        else:
            dur = 4.2; dl = 1.4 * r['dl']
        u = c01((t - t0 - dl) / dur); e = e_io(u)[:, None]; bump = np.sin(math.pi * u)
        pa, pb = A[0], B[0]
        d = pb - pa; perp = np.stack([-d[:, 1], d[:, 0]], 1)
        pos = pa + d * e + perp * (.22 * r['sw'])[:, None] * bump[:, None]
        if kind == 'gust': pos[:, 0] -= 260 * bump; pos[:, 1] -= 50 * bump * r['sw']
        if kind == 'rise': pos[:, 1] -= 60 * bump
        lvl = A[1] + (B[1] - A[1]) * e[:, 0] + .45 * bump
        lum = (A[2] + (B[2] - A[2]) * e[:, 0]) * (1 - .55 * bump)
        if kind == 'gather': lum = lum * (1 + 1.4 * np.exp(-((u - 1) / .06) ** 2) * (u >= 1) + .6 * np.exp(-(((t - t0 - dl - dur) / .12) ** 2)))
        col = A[3] + (B[3] - A[3]) * e
        dz = A[4] + (B[4] - A[4]) * e[:, 0]
        return pos, lvl, lum, col, dz

    # ---------------- вспышки волной
    def flash(self, pos, t, v=650.0, amp=2.4):
        f = np.ones(len(pos))
        dist = np.linalg.norm(pos - TEXT_C, axis=1)
        for tf in FLASH:
            if tf - .5 < t < tf + 4.0:
                f += amp * np.exp(-(((t - tf - dist / v) / .16) ** 2))
        return f

    def evaluate(self, t):
        P, L, U, C, Z = [], [], [], [], []
        rv = self.rng
        world = lambda dl, k: sstep(T_WORLD + k + 2.2 * dl, T_WORLD + k + 2.2 * dl + 3.4, t)
        out = lambda dl, k=1.2: 1 - (1 - .015) * sstep(T_OUT + k * dl, T_OUT + k * dl + 1.8, t)
        # X
        pos, lvl, lum, col, dz = self.X_eval(t)
        a = world(self.Xr['dl'], 4.0)
        intext = (t > self.segs[1][0]) & (t < T_RISE + 6)
        if not intext: lum = lum * self.flash(pos, t, amp=1.6)
        lvl = lvl + (1 - a) * (3.8 - lvl); lum = lum * a ** 1.3
        lum = lum * out(self.Xr['dl'], 1.4)
        P.append(pos); L.append(lvl); U.append(lum); C.append(col); Z.append(dz)
        # F
        F = self.F
        if SKY_F:                                                   # без светлячков: ещё одно мягкое звёздное небо
            top = HOR - 200 if SCENE == 'sea' else HOR - 120
            x = F['x']; y = 20 + (F['p1'] / 6.28) ** 1.4 * (top - 20)
            pos = np.stack([x, y], 1)
            lum = F['lum'] * (.015 + .03 * (1 + np.sin(1.3 * t + F['p1'] * 3))) * self.flash(pos, t, amp=1.5)
        elif SCENE == 'rain':
            span = HOR + 260; fall = (F['p1'] / 6.28 * span + (430 + 260 * F['ph']) * t) % span
            y = fall - 140; x = (F['x'] - .2 * fall) % (W + 240) - 120
            pos = np.stack([x, y], 1)
            lum = F['lum'] * .16 * self.flash(pos, t, amp=1.2)
        else:
            x = F['x'] + 30 * np.sin(F['w1'] * .4 * t + F['p1']) + 10 * np.sin(.9 * t + F['p1'] * 2)
            y = F['y'] + 16 * np.sin(F['w1'] * .35 * t + F['p1'] * 1.7)
            if SCENE == 'lake': y = np.minimum(y, HOR - 8)
            pos = np.stack([x, y], 1)
            fl = pulse(t * F['rate'] + F['ph'], .085)
            lum = F['lum'] * (.03 + .36 * fl) * self.flash(pos, t)
        a = world(F['dl'], 4.4)
        lvl = F['lvl'] + (1 - a) * (3.8 - F['lvl']); lum = lum * a ** 1.3 * out(F['dl'])
        col = np.where(F['warm'][:, None], np.array([1.0, .82, .40])[None], FIRE[None])
        if SKY_F:                                                   # без светлячков: ещё одно мягкое звёздное небо
            top = HOR - 200 if SCENE == 'sea' else HOR - 120
            x = F['x']; y = 20 + (F['p1'] / 6.28) ** 1.4 * (top - 20)
            pos = np.stack([x, y], 1)
            lum = F['lum'] * (.015 + .03 * (1 + np.sin(1.3 * t + F['p1'] * 3))) * self.flash(pos, t, amp=1.5)
        elif SCENE == 'rain': col = np.tile(np.array([.66, .82, .74]), (NF, 1))
        P.append(pos); L.append(lvl); U.append(lum); C.append(col); Z.append(F['dz'])
        # W
        Wb = self.Wb
        if self.Ls is not None:
            Ls = self.Ls; x, y, lm = SCN.anim(Ls, t)
            pos = np.stack([x, y], 1); a = world(Wb['dl'], 2.6)
            lvl = Ls['lvl'] + (1 - a) * (3.8 - Ls['lvl'])
            lum = Ls['lum'] * lm * a ** 1.3 * np.where(y > HOR + 60, .5, 1.0) * out(Wb['dl'], 2.0)
            P.append(pos); L.append(lvl); U.append(lum); C.append(Ls['col']); Z.append(Ls['dz'])
        else:
          gust = sum(float(np.exp(-((t - g - 1.2) / 1.1) ** 2)) for g in GUSTS)
          sway = .06 * np.sin(.55 * t + Wb['ph']) + .03 * np.sin(1.3 * t + Wb['ph'] * 2) - .32 * gust * (1 + .3 * np.sin(Wb['ph']))
          ang = Wb['lean'] + sway * Wb['s']
          x = Wb['x'] + np.sin(ang) * Wb['h'] * Wb['s']; y = Wb['y'] - np.cos(ang) * Wb['h'] * Wb['s']
          pos = np.stack([x, y], 1)
          a = world(Wb['dl'], 2.6)
          lvl = Wb['lvl'] + (1 - a) * (3.8 - Wb['lvl'])
          lum = Wb['lum'] * (.85 + .15 * np.sin(2 * math.pi * t / 5.5 + Wb['ph'])) * a ** 1.3
          lum = lum * np.where(y > HOR + 60, .45, 1.0)                      # под субтитрами трава тише
          go = 1 - sstep(T_OUT, T_OUT + 2.2, t)
          emb = Wb['ember'] & (Wb['band'] > 0)
          lum = np.where(emb, lum * (go + (1 - go) * .55), lum * out(Wb['dl']))
          col = np.where(emb[:, None], Wb['col'] * go + EMBER[None] * (1 - go), Wb['col'])
          P.append(pos); L.append(lvl); U.append(lum); C.append(col); Z.append(Wb['dz'])
        # B
        B = self.B
        a = world(B['dl'], np.where(B['moon'], 1.4, 0.0))
        tw = 1 + .3 * np.sin(1.9 * t + B['ph']) * ~B['moon']
        lum = B['lum'] * tw * a ** 1.3 * (np.where(B['moon'], .8, .35) if SCENE == 'rain' else 1)
        moon_out = 1 - .6 * sstep(T_OUT + .5, T_OUT + 2.5, t) - .3 * sstep(DUR - 6, DUR - 1, t)
        lum = np.where(B['moon'], lum * moon_out, lum * out(B['dl'], 1.6))
        lvl = .3 + (1 - a) * 3.5
        P.append(np.stack([B['x'], B['y']], 1)); L.append(lvl); U.append(lum); C.append(self.Bcol); Z.append(np.full(NB, -.9))
        # guide
        if t < T_CALM:
            amp = 150 * sstep(.2, 2.5, t)
        else:
            amp = 150 * (1 - sstep(T_CALM, T_CALM + 1.6, t))
        gp = np.array([540 + amp * (math.sin(1.7 * t) + .5 * math.sin(3.1 * t + 1)), 900 + amp * .6 * (math.sin(2.3 * t + 2) + .4 * math.sin(4.1 * t))])
        u = float(e_io(c01((t - T_WORLD - 1.0) / 7.0)))
        mid = np.array([760.0, 620.0])
        gp = (1 - u) ** 2 * gp + 2 * (1 - u) * u * mid + u * u * STAR
        glum = (2.4 + 4.0 * (1 - sstep(T_WORLD, T_WORLD + 4, t))) * sstep(.05, .6, t) * (1 + .15 * math.sin(2 * math.pi * t / 5.5))
        glum *= 1 - .75 * sstep(T_OUT + .5, T_OUT + 2.5, t)
        P.append(gp[None]); L.append(np.array([.25 + 1.2 * (1 - sstep(T_WORLD, T_WORLD + 4, t))])); U.append(np.array([glum])); C.append(np.array([[1.0, .95, .78]])); Z.append(np.array([-.9]))
        return dict(pos=np.concatenate(P), lvl=np.concatenate(L), lum=np.concatenate(U), col=np.concatenate(C), dz=np.concatenate(Z))


# ---------------------------------------------------------------- камера
def _cam_keys():
    z = [(0, 1.16), (T_WORLD, 1.16), (T_WORLD + 8, 1.0)]
    ox = [(0, 0), (T_WORLD, 0)]
    for d in MK['duas']:
        z += [(d['start'], 1.0), (d['end'], 1.035)]
    for g in GUSTS:
        z += [(g + .2, 1.035), (g + 2.2, 1.0)]
        ox += [(g, 0), (g + 1.6, 70), (g + 4.5, 0)]
    z += [(DUR, 1.0)]
    oy = [(0, 0), (T_OUT, 0), (DUR, -30)]
    srt = lambda L: sorted(L, key=lambda k: k[0])
    def clean(L):
        out = []
        for k in srt(L):
            if out and k[0] <= out[-1][0] + 1e-3: continue
            out.append(k)
        return out
    return clean(z), clean(ox), clean(oy)


ZK, OXK, OYK = _cam_keys()
def cam(t): return key(t, ZK), key(t, OXK), key(t, OYK)


def to_screen(pos, dz, t):
    z, ox, oy = cam(t); k = 1 + .38 * dz
    C = np.array([540.0, 860.0]); zz = 1 + (z - 1) * k
    return np.stack([C[0] + (pos[:, 0] - C[0] - ox * k) * zz, C[1] + (pos[:, 1] - C[1] - oy * k) * zz], 1)


# ---------------------------------------------------------------- субтитры
_F = {}
def font(path, size, raqm=False):
    k = (path, size)
    if k not in _F: _F[k] = ImageFont.truetype(path, size, layout_engine=ImageFont.Layout.RAQM if raqm else ImageFont.Layout.BASIC)
    return _F[k]


def wrap(text, f, maxw, d):
    words = text.split(' '); lines = ['']
    for w in words:
        cand = (lines[-1] + ' ' + w).strip()
        if d.textlength(cand.replace('ﷺ', 'ﷺ'), font=f) <= maxw or not lines[-1]: lines[-1] = cand
        else: lines.append(w)
    return lines


def draw_line(d, cx, y, s, f, fa, fill):
    parts = s.split('ﷺ'); segs = []
    for i, p in enumerate(parts):
        if p: segs.append((p, f))
        if i < len(parts) - 1: segs.append(('ﷺ', fa))
    wt = sum(d.textlength(p, font=ff) for p, ff in segs); x = cx - wt / 2
    for p, ff in segs:
        d.text((x, y), p, font=ff, fill=fill, anchor='ls'); x += d.textlength(p, font=ff)


_SUB = {}
def sub_layer(kind, text):
    k = (kind, text)
    if k not in _SUB:
        size = 42 if kind == 'tr' else 48
        f = font(FONT_RUI if kind == 'tr' else FONT_RU, size); fa = font(FONT_AR, int(size * 1.15), True)
        img = Image.new('L', (W, 260), 0); d = ImageDraw.Draw(img)
        lines = wrap(text, f, 900, d); lh = int(size * 1.32)
        y = 40
        for s in lines:
            draw_line(d, W / 2, y + size, s, f, fa, 255); y += lh
        a = np.asarray(img, np.float32) / 255
        hgt = y + 20
        glow = np.asarray(img.filter(ImageFilter.GaussianBlur(7)), np.float32) / 255
        col = np.array([222, 210, 176], np.float32) / 255 if kind == 'tr' else np.array([244, 236, 210], np.float32) / 255
        _SUB[k] = (a[:hgt], glow[:hgt], col, hgt - 40)
    return _SUB[k]


SUB_BOTTOM = 1540
def draw_subs(img, t):
    act = [s for s in TL['subs'] if s['t0'] - .01 <= t <= s['t1'] + .01]
    order = {'tr': 0, 'ru': 1, 'narr': 1}
    act.sort(key=lambda s: order[s['kind']])
    layers = [(s, sub_layer(s['kind'], s['text'])) for s in act]
    y = SUB_BOTTOM - sum(L[3] for _, L in layers) - 12 * max(0, len(layers) - 1)
    for s, (a, glow, col, h) in layers:
        fa = float(sstep(s['t0'], s['t0'] + .3, t) * (1 - sstep(s['t1'] - .35, s['t1'], t)))
        y0 = int(y) - 40
        if fa > 0:
            reg = img[y0:y0 + a.shape[0]]
            hh = reg.shape[0]
            aa, gg = a[:hh], glow[:hh]
            reg = reg + gg[..., None] * np.array([1.0, .9, .6], np.float32) * .06 * fa
            reg = reg * (1 - aa[..., None] * fa) + col * aa[..., None] * fa
            img[y0:y0 + hh] = reg
        y += h + 12
    return img


# ---------------------------------------------------------------- рендер (пирамида размытия, как в движке стиля)
MODEL = None
def get_model():
    global MODEL
    if MODEL is None: MODEL = Model()
    return MODEL


def render(t, fi=0):
    M = get_model(); sh = .25 / FPS
    a = M.evaluate(t - sh); b = M.evaluate(t + sh)
    p0 = to_screen(a['pos'], a['dz'], t - sh); p1 = to_screen(b['pos'], b['dz'], t + sh)
    lvl = np.clip((a['lvl'] + b['lvl']) * .5, 0, 3.999); lum = np.maximum(0, (a['lum'] + b['lum']) * .5)
    col = (a['col'] + b['col']) * .5
    jump = np.linalg.norm(p1 - p0, axis=1) > 200
    p0 = np.where(jump[:, None], p1, p0)
    keep = lum > 1e-4
    p0, p1, lvl, lum, col = p0[keep], p1[keep], lvl[keep], lum[keep], col[keep]
    L0 = np.floor(lvl).astype(int); fr = lvl - L0
    bufs = []
    for k in range(5):
        res = LV_RES[k]; h, w = H // res, W // res
        wk = np.where(L0 == k, 1 - fr, 0) + np.where(L0 + 1 == k, fr, 0)
        wk = wk + HALO * (np.where(np.minimum(L0 + 2, 4) == k, 1 - fr, 0) + np.where(np.minimum(L0 + 3, 4) == k, fr, 0))
        m = wk > 1e-5
        if not m.any(): bufs.append(None); continue
        q0, q1, ww, cc = p0[m] / res, p1[m] / res, (wk * lum)[m] * LV_GAIN[k] / (res * res), col[m]
        ln = np.linalg.norm(q1 - q0, axis=1); ns = np.clip(np.ceil(ln / 1.1), 1, 40).astype(int)
        rep = np.repeat(np.arange(len(ns)), ns)
        start = np.repeat(np.cumsum(ns) - ns, ns); j = np.arange(rep.size) - start
        f = (j + .5) / ns[rep]
        q = q0[rep] + (q1[rep] - q0[rep]) * f[:, None]
        bufs.append(splat(h, w, q[:, 0], q[:, 1], ww[rep] / ns[rep], cc[rep]))
    acc = None
    for k in (4, 3, 2):
        res = LV_RES[k]; s = LV_SIG[k] / res
        cur = gaussian_filter(bufs[k], (s, s, 0), truncate=2.6) if bufs[k] is not None else np.zeros((H // res, W // res, 3), np.float32)
        acc = cur if acc is None else cur + up2(acc)
    acc = up2(acc)
    if bufs[1] is not None: acc += gaussian_filter(bufs[1], (LV_SIG[1], LV_SIG[1], 0), truncate=2.6)
    if bufs[0] is not None: acc += gaussian_filter(bufs[0], (LV_SIG[0], LV_SIG[0], 0), truncate=2.8)
    bgk = 1 - .7 * sstep(DUR - 7, DUR - 1, t)
    lin = background() * bgk + acc * EXPO
    if SCENE == 'lake':
        z, ox_, oy_ = cam(t); k_ = 1 - .2 * .38
        hy = int(round(860 + (HOR - 4 - 860 - oy_ * k_) * (1 + (z - 1) * k_)))
        n = min(H - hy, hy) - 1; kk = np.arange(n)
        src = lin[hy - 1 - kk]
        sh = (np.sin(kk / 9.0 + t * 1.4) * (1.5 + 6 * kk / n)).astype(int)
        ref = np.stack([np.roll(src[i], sh[i], 0) for i in range(n)])
        ref = gaussian_filter(ref, (7, 11, 0))                      # отражение — только свечение, без читаемых букв
        fade = (.38 * np.exp(-kk / 700.0))[:, None, None]
        lin[hy:hy + n] = lin[hy:hy + n] * .6 + ref * fade
    img = 1 - np.exp(-lin)
    img = np.power(np.clip(img, 0, 1), 1 / 2.2).astype(np.float32)
    img = draw_subs(img, t)
    G_, U = tiles(); rg = np.random.default_rng(fi * 31 + 5)
    k = fi % 4; ox, oy = int(rg.integers(0, 512)), int(rg.integers(0, 512))
    grain = tile_full(G_, k, ox, oy); dith = tile_full(U, (k + 1) % 4, oy, ox)
    lum_ = img.mean(2, keepdims=True)
    img = img + (grain[..., None] * .004 * (.35 + .65 * (1 - lum_))) + (dith[..., None] - .5) / 255.0 * 1.3
    return (np.clip(img, 0, 1) * 255 + .5).astype(np.uint8)


def _work(fi):
    return fi, render(fi / FPS, fi).tobytes()


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'render'
    if cmd == 'still':
        sd = os.environ.get('STILLS', os.path.join(PROJ, 'out', 'stills')); os.makedirs(sd, exist_ok=True)
        for ts in sys.argv[2:]:
            t = float(ts); fi = int(round(t * FPS))
            Image.fromarray(render(t, fi)).save(os.path.join(sd, 's_%06.2f.jpg' % t), quality=90)
            print('still', t, flush=True)
        return
    if cmd == 'render':
        a, b = float(sys.argv[2]), float(sys.argv[3]); out = sys.argv[4]
        f0, f1 = int(round(a * FPS)), int(round(b * FPS))
        workers = int(os.environ.get('WORKERS', '4'))
        os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
        ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '%dx%d' % (W, H),
                               '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
                               '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
        import multiprocessing as mp
        with mp.get_context('fork').Pool(workers, initializer=get_model) as pool:
            for fi, buf in pool.imap(_work, range(f0, f1), chunksize=4):
                ff.stdin.write(buf)
                if fi % 300 == 0: print('frame', fi, '/', f1, flush=True)
        ff.stdin.close(); ff.wait()
        print('wrote', out)


if __name__ == '__main__':
    main()
