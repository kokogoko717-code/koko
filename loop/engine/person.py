"""Человек в кадре «Петли» — силуэт со спины против света (стиль «Силуэт на рассвете»).

Пользователь 15.12: «добавить человека, сделать анимацию, выбери подходящий стиль».
Почему силуэт со спины: реалистично и по-взрослому (как кадр фотографа против солнца, не детский рисунок), лица не видно —
никого нельзя принять за Пророка ﷺ или сахабов; обычный человек (мужчина в длинной рубахе или женщина в платке и абае).
Фотографичность дают: небольшая фигура вдали на линии горизонта, мягкий край, контровой свет, «обтекание» светом
(light wrap), дымка и блик от солнца поверх силуэта, отражение на мокрой земле в дождь.

Анимация периодична (кадр T == кадр 0): дыхание, поднятые в дуа ладони чуть поднимаются, подол и край платка колышутся,
солнце за человеком «дышит».

content.json: "person": {"kind": "man" | "woman", "pose": "dua" | "stand", "x": 540, "height": 560}
"""
import math
import numpy as np, cv2

SS = 3   # суперсэмплинг для гладкого края


def chaikin(pts, n=3):
    p = np.array(pts, float)
    for _ in range(n):
        q = np.empty((len(p) * 2, 2)); a, b = p, np.roll(p, -1, 0)
        q[0::2] = .75 * a + .25 * b; q[1::2] = .25 * a + .75 * b; p = q
    return p


def _fill(m, pts, smooth=True):
    p = chaikin(pts) if smooth else np.array(pts, float)
    cv2.fillPoly(m, [np.round(p * SS).astype(np.int32)], 1.0, cv2.LINE_AA)


def _ell(m, c, ax, ang=0):
    cv2.ellipse(m, (int(c[0] * SS), int(c[1] * SS)), (max(int(ax[0] * SS), 1), max(int(ax[1] * SS), 1)), ang, 0, 360, 1.0, -1, cv2.LINE_AA)


def _limb(m, a, b, r0, r1):
    a, b = np.array(a, float), np.array(b, float); d = b - a; L = np.hypot(*d) + 1e-6; n = np.array([-d[1], d[0]]) / L
    _fill(m, [a + n * r0, b + n * r1, b - n * r1, a - n * r0], smooth=False)
    _ell(m, a, (r0, r0)); _ell(m, b, (r1, r1))


class Person:
    def __init__(self, cfg, W, H, T):
        self.kind = cfg.get('kind', 'man'); self.pose = cfg.get('pose', 'dua')
        self.W, self.H, self.T = W, H, T
        self.cx = cfg.get('x', W / 2)
        self.hgt = cfg.get('height', 560)
        self.hor = cfg.get('horizon', H - 300)             # линия горизонта (ступни чуть ниже — человек на переднем плане)
        self.base = self.hor + 40
        self.wet = cfg.get('wet', False)
        y, x = np.mgrid[0:H, 0:W].astype(np.float32)
        hor = self.hor + 10 * np.sin(x / W * 3.1 + .6) + 6 * np.sin(x / W * 8.3)
        self.ground = np.clip((y - hor) / 3, 0, 1)
        sy = self.base - self.hgt * .80
        d2 = ((x - self.cx) / 1.0) ** 2 + (y - sy) ** 2
        self.sun = np.exp(-d2 / (2 * 170 ** 2))                         # ореол за головой
        self.haze = np.exp(-((y - self.hor) / 260) ** 2) * np.exp(-((x - self.cx) / 700) ** 2)   # дымка у горизонта
        self.glare = np.exp(-d2 / (2 * 60 ** 2))                        # яркое ядро (выглядывает из-за головы)
        self.sy = sy

    def mask(self, t):
        W, H = self.W, self.H; w = 2 * math.pi * t / self.T
        m = np.zeros((H * SS, W * SS), np.float32)
        cx, B, h = self.cx, self.base, self.hgt; k = h / 560.0
        br = 2.2 * k * math.sin(w * 3)               # дыхание
        sw = 5 * k * math.sin(w * 2 + .8)            # подол колышется
        top = B - h
        hy = top + 48 * k + br * .4                  # центр головы
        sh = top + 118 * k + br                      # линия плеч
        if self.kind == 'woman':
            # платок (химар) мягко спадает с головы на плечи и спину, абая расширяется книзу
            hw, sw_ = 40 * k, 92 * k
            outline = [(cx - 6 * k, top + 6 * k), (cx + 22 * k, top + 10 * k), (cx + hw, hy - 6 * k), (cx + hw + 4 * k, hy + 26 * k),
                       (cx + sw_ * .82, sh + 18 * k), (cx + sw_, sh + 70 * k), (cx + sw_ + 6 * k, sh + 200 * k),
                       (cx + 118 * k + sw, B - 30 * k), (cx + 126 * k + sw, B), (cx - 126 * k + sw, B), (cx - 118 * k + sw, B - 30 * k),
                       (cx - sw_ - 6 * k, sh + 200 * k), (cx - sw_, sh + 70 * k), (cx - sw_ * .82, sh + 18 * k),
                       (cx - hw - 4 * k, hy + 26 * k), (cx - hw, hy - 6 * k), (cx - 22 * k, top + 10 * k)]
            _fill(m, outline)
            shw = sw_
        else:
            # голова, шея, широкие плечи, длинная рубаха
            _ell(m, (cx, hy), (33 * k, 40 * k))
            _fill(m, [(cx - 17 * k, hy + 28 * k), (cx + 17 * k, hy + 28 * k), (cx + 22 * k, sh + 4 * k), (cx - 22 * k, sh + 4 * k)], smooth=False)
            shw = 84 * k
            outline = [(cx - 24 * k, sh - 6 * k), (cx + 24 * k, sh - 6 * k), (cx + shw - 10 * k, sh + 2 * k), (cx + shw + 6 * k, sh + 22 * k),
                       (cx + shw + 2 * k, sh + 210 * k), (cx + 92 * k + sw, B - 20 * k), (cx + 98 * k + sw, B),
                       (cx - 98 * k + sw, B), (cx - 92 * k + sw, B - 20 * k), (cx - shw - 2 * k, sh + 210 * k),
                       (cx - shw - 6 * k, sh + 22 * k), (cx - shw + 10 * k, sh + 2 * k)]
            _fill(m, outline)
        if self.pose == 'dua':
            lift = 6 * k * (0.5 - 0.5 * math.cos(w * 2))
            for s in (-1, 1):
                s0 = (cx + s * (shw - 14 * k), sh + 26 * k + br)
                el = (cx + s * (shw + 34 * k), sh + 120 * k + br)                     # локти в стороны и вниз
                hd = (cx + s * (shw + 30 * k), sh - 2 * k + br - lift)                # кисти на уровне плеч, чуть в стороны
                _limb(m, s0, el, 21 * k, 17 * k); _limb(m, el, hd, 17 * k, 12 * k)
                # ладонь, раскрытая к небу: вытянутый овал, пальцы вверх
                _ell(m, (hd[0] + s * 3 * k, hd[1] - 20 * k), (11 * k, 24 * k), s * 14)
        else:
            for s in (-1, 1):
                _limb(m, (cx + s * (shw - 10 * k), sh + 24 * k + br), (cx + s * (shw + 12 * k) + sw * .3, sh + 236 * k), 21 * k, 14 * k)
        m = cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA)
        return cv2.GaussianBlur(m, (0, 0), 0.9)

    def apply(self, f, t):
        """f — кадр BGR float32: солнце и дымка за человеком, земля, силуэт, контровой свет, обтекание светом, блик."""
        w = 2 * math.pi * t / self.T
        pulse = 0.93 + 0.07 * math.sin(w)
        warm = np.array([110, 185, 255], np.float32)
        f += self.sun[..., None] * warm * 0.85 * pulse
        f += self.haze[..., None] * warm * 0.28
        # земля: тёмная, чуть подсвечена у горизонта
        g = self.ground[..., None]
        gcol = np.array([16, 14, 16], np.float32) + self.haze[..., None] * warm * .10
        ground = f * .08 + gcol
        a = self.mask(t)
        if self.wet:   # отражение на мокрой земле: перевёрнутый размытый силуэт и свет
            ra = np.zeros_like(a); y0 = self.base
            src = a[max(2 * y0 - self.H, 0):y0][::-1]; ra[y0:y0 + len(src)] = src
            ra = cv2.GaussianBlur(ra, (0, 0), 4) * .55
            lit = cv2.GaussianBlur(f, (0, 0), 6)[::-1]
            ground = ground + lit * .22
            ground = ground * (1 - ra[..., None]) + ra[..., None] * gcol
        f[:] = f * (1 - g) + g * ground
        bgb = cv2.GaussianBlur(f, (0, 0), 9)                       # для «обтекания» светом
        col = np.array([18, 15, 17], np.float32)
        f[:] = f * (1 - a[..., None] * .96) + a[..., None] * .96 * col
        edge = np.clip(a - cv2.GaussianBlur(a, (0, 0), 3.5), 0, 1)
        f += (edge * 1.4)[..., None] * bgb * 1.1                     # край силуэта светится цветом неба за ним
        f += self.glare[..., None] * warm * 0.55 * pulse * (1 - a[..., None] * .6)   # солнце выглядывает из-за головы
        f += cv2.GaussianBlur(self.sun, (0, 0), 40)[..., None] * warm * 0.12          # блик объектива поверх
        return f


class Traveler(Person):
    """Путник на длинной дороге: дорога уходит к солнцу на горизонте, человек идёт от нас (со спины) с посохом и сумкой.
    Камера идёт за ним — камни и колеи на дороге плывут навстречу; шагов — целое число за петлю, поэтому шва нет.
    content.json: "person": {"kind": "man", "pose": "walk"}"""

    def __init__(self, cfg, W, H, T):
        cfg = dict(cfg); cfg.setdefault('height', 330); cfg.setdefault('horizon', 905)   # солнце — в просвете между арабским и русским текстом
        super().__init__(cfg, W, H, T)
        self.base = self.hor + cfg.get('dist', 330)          # ступни ниже горизонта: человек ближе к нам
        self.sy = self.hor - 40
        y, x = np.mgrid[0:H, 0:W].astype(np.float32)
        d2 = (x - self.cx) ** 2 + (y - self.sy) ** 2
        self.sun = np.exp(-d2 / (2 * 210 ** 2)); self.glare = np.exp(-d2 / (2 * 55 ** 2))
        self.steps = max(2, int(round(T / 0.62 / 2)) * 2)     # шагов за петлю (~0.62 с на шаг), чётное
        self.y, self.x = y, x
        rng = np.random.default_rng(11)
        # далёкие холмы — два слоя силуэтов
        xs = np.arange(W, dtype=np.float32)
        self.hill1 = self.hor - (38 + 22 * np.sin(xs / W * 5.2 + 1.1) + 14 * np.sin(xs / W * 13 + .3)) * np.clip(np.abs(xs - self.cx) / 260, .15, 1)
        self.hill2 = self.hor - (14 + 10 * np.sin(xs / W * 9.1 + 2.0)) * np.clip(np.abs(xs - self.cx) / 180, .1, 1)
        self.stones = [(rng.uniform(-1, 1), rng.uniform(0, 1), rng.uniform(.6, 1.4)) for _ in range(70)]

    def _depth(self, y):           # 0 у горизонта … 1 у нижнего края
        return np.clip((y - self.hor) / (self.H - self.hor), 0, 1)

    def scene(self, f, t):
        W, H, hor, cx = self.W, self.H, self.hor, self.cx
        warm = np.array([110, 185, 255], np.float32); w = 2 * math.pi * t / self.T
        pulse = 0.94 + 0.06 * math.sin(w)
        y, x = self.y, self.x
        # небо: настоящий градиент заката поверх огней-боке (боке почти гасим — это пейзаж, а не город)
        sky = np.array([70, 34, 28], np.float32) * (1 - np.clip(y / hor, 0, 1))[..., None] + \
              np.array([90, 120, 190], np.float32) * np.clip(y / hor, 0, 1)[..., None] ** 2.2
        f[:] = f * .22 + sky * .78
        f += self.sun[..., None] * warm * 0.9 * pulse
        # холмы
        for hill, col, a in ((self.hill1, (34, 30, 38), .9), (self.hill2, (24, 20, 24), .95)):
            m = np.clip((y - hill[None, :]) / 1.5, 0, 1)[..., None] * a
            f[:] = f * (1 - m) + m * (np.array(col, np.float32) + self.haze[..., None] * warm * .25)
        # земля (пустыня/степь) и дорога в перспективе
        g = np.clip((y - hor) / 1.5, 0, 1)
        d = self._depth(y)
        land = np.array([16, 18, 22], np.float32) + (1 - d)[..., None] ** 3 * warm * .30
        half = 6 + d * 980                                   # полуширина дороги
        road = np.clip((half - np.abs(x - cx)) / 2.5, 0, 1)
        z = 1 / (d + 0.035)                                  # «глубина» для текстуры: камни плывут к нам
        rcol = np.array([34, 40, 50], np.float32) + (1 - d)[..., None] ** 2.5 * warm * .55   # пыльная дорога светлее земли, ярче вдали
        ruts = (0.85 + 0.15 * np.cos(((x - cx) / (half + 1)) * 9.4))[..., None]        # колеи
        surf = land * (1 - road[..., None]) + road[..., None] * rcol * ruts
        f[:] = f * (1 - g[..., None]) + g[..., None] * surf
        # камни по обочинам — движутся навстречу (целое число проходов за петлю)
        lay = np.zeros((H, W), np.float32)
        for (u, v, s) in self.stones:
            p = (v + self.steps / 4 * t / self.T) % 1.0          # положение по глубине
            dd = p ** 2.2
            yy = hor + dd * (H - hor); hw = 6 + dd * 980
            xx = cx + u * hw * 1.25
            r = max(1, int(s * (1 + dd * 9)))
            cv2.ellipse(lay, (int(xx), int(yy)), (r * 2, r), 0, 0, 360, .9 * min(1, dd * 6), -1, cv2.LINE_AA)
        f[:] = f * (1 - lay[..., None] * .7) + lay[..., None] * .7 * np.array([20, 22, 26], np.float32)
        f += self.haze[..., None] * warm * 0.22
        return f

    def mask(self, t):
        W, H = self.W, self.H
        ph = 2 * math.pi * self.steps / 2 * t / self.T          # фаза шага (2 шага = 1 цикл)
        m = np.zeros((H * SS, W * SS), np.float32)
        cx, B, h = self.cx, self.base, self.hgt; k = h / 560.0
        bob = 4 * k * abs(math.sin(ph))                       # подъём тела на каждом шаге
        sway = 4 * k * math.sin(ph)                           # покачивание вбок
        top = B - h - bob
        hy = top + 48 * k; sh = top + 118 * k; hip = top + 300 * k
        c0 = cx + sway * .5
        _ell(m, (c0, hy), (32 * k, 39 * k))
        _ell(m, (c0, hy - 26 * k), (30 * k, 18 * k))                                        # тюбетейка
        _fill(m, [(c0 - 16 * k, hy + 26 * k), (c0 + 16 * k, hy + 26 * k), (c0 + 21 * k, sh + 4 * k), (c0 - 21 * k, sh + 4 * k)], smooth=False)
        shw = 80 * k
        hem = top + 420 * k                                    # рубаха до середины голени
        flare = 10 * k * math.sin(ph)
        _fill(m, [(c0 - 24 * k, sh - 6 * k), (c0 + 24 * k, sh - 6 * k), (c0 + shw - 10 * k, sh + 2 * k), (c0 + shw + 6 * k, sh + 22 * k),
                  (c0 + shw - 2 * k, hip), (c0 + 88 * k + flare, hem), (c0 - 88 * k + flare, hem),
                  (c0 - shw + 2 * k, hip), (c0 - shw - 6 * k, sh + 22 * k), (c0 - shw + 10 * k, sh + 2 * k)])
        # ноги: со спины при шаге одна нога впереди (выше и короче — уходит вдаль), другая сзади, пятка поднята
        for s, phs in ((-1, 0), (1, math.pi)):
            q = math.sin(ph + phs)                             # +1 — нога впереди
            fx = c0 + s * 34 * k
            fy = B - bob - (16 * k if q > 0 else 0) * abs(q) - 4 * k
            kn = (fx + s * 2 * k, hem - 6 * k)
            foot = (fx, fy + (8 * k * (-q) if q < 0 else -18 * k * q))
            _limb(m, kn, foot, 17 * k, 12 * k)
            heel = max(0, -q)                                  # задняя нога: пятка вверх — видна подошва
            _ell(m, (foot[0], foot[1] + 4 * k), (15 * k, 9 * k + 6 * k * heel))
        # руки: правая с посохом (качается), левая держит ремень сумки
        arm = 0.5 * math.sin(ph)
        sR = (c0 + shw - 12 * k, sh + 24 * k); hR = (c0 + shw + 26 * k + 22 * k * arm, sh + 230 * k)
        _limb(m, sR, hR, 20 * k, 14 * k)
        st_top = (hR[0] + 6 * k, hR[1] - 120 * k); st_bot = (hR[0] + 28 * k + 30 * k * arm, B - bob + 4 * k)   # посох
        _limb(m, st_top, st_bot, 6 * k, 6 * k)
        sL = (c0 - shw + 12 * k, sh + 24 * k); hL = (c0 - shw - 14 * k, sh + 200 * k)
        _limb(m, sL, hL, 20 * k, 14 * k)
        _fill(m, [(c0 - shw - 30 * k, sh + 150 * k), (c0 - shw + 30 * k, sh + 150 * k), (c0 - shw + 34 * k, sh + 250 * k), (c0 - shw - 34 * k, sh + 250 * k)])   # сумка
        _limb(m, (c0 - shw + 20 * k, sh + 150 * k), (c0 + shw - 20 * k, sh + 6 * k), 5 * k, 5 * k)          # ремень через плечо
        m = cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA)
        return cv2.GaussianBlur(m, (0, 0), 0.9)

    def apply(self, f, t):
        w = 2 * math.pi * t / self.T; pulse = 0.94 + 0.06 * math.sin(w)
        warm = np.array([110, 185, 255], np.float32)
        f = self.scene(f, t)
        a = self.mask(t)
        # тень человека на дороге — длинная, к нам (солнце впереди него)
        sh = np.zeros_like(a); B = int(self.base); L = min(self.H - B, 320)
        src = cv2.resize(a[B - int(self.hgt):B], (self.W, L))[::-1] if L > 4 else None
        if src is not None:
            sh[B:B + L] = src; sh = cv2.GaussianBlur(sh, (0, 0), 9) * .32
            f[:] = f * (1 - sh[..., None])
        bgb = cv2.GaussianBlur(f, (0, 0), 9)
        col = np.array([18, 15, 17], np.float32)
        f[:] = f * (1 - a[..., None] * .96) + a[..., None] * .96 * col
        edge = np.clip(a - cv2.GaussianBlur(a, (0, 0), 3.5), 0, 1)
        f += (edge * 1.4)[..., None] * bgb * 1.1
        f += self.glare[..., None] * warm * 0.6 * pulse * (1 - a[..., None] * .6)
        f += cv2.GaussianBlur(self.sun, (0, 0), 40)[..., None] * warm * 0.12
        return f


def make_person(cfg, W, H, T):
    return Traveler(cfg, W, H, T) if cfg.get('pose') == 'walk' else Person(cfg, W, H, T)
