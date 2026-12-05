"""Оживление реалистичной картинки пользователя: real/<slug>/scene.jpg -> real/<slug>/<slug>.mp4

Камера плавно «ездит» по кадру (приближение к лицу, книге, карточке и обратно, лёгкое дыхание),
золотая пыль в лучах, медленно проходящий луч света, размытый фон сверху и снизу, субтитры, звук out/mix.wav.

content.json:
  "photo": {"crop": [x, y, w, h]}            — фото-область картинки (без рамки телефона и т. п.)
  "cam": [[t, zoom, cx, cy], ...]            — необязательно: свои точки камеры (cx, cy — доли 0..1 внутри фото)
  "fx": {"dust": true, "rays": true}

Запуск: PY real/engine/animate.py real/<slug>
"""
import json, math, os, subprocess, sys
import cv2
import numpy as np

W, H, FPS = 1080, 1920, 30
HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, '..', '..', 'kartina', 'engine', 'fonts')


def ease(u):
    u = min(max(u, 0.0), 1.0)
    return u * u * (3 - 2 * u)


def simple_srt(src, dst):
    """Из двухстрочных блоков (транслит + перевод) оставляем последнюю строку."""
    blocks = open(src, encoding='utf-8').read().strip().split('\n\n')
    out = []
    for b in blocks:
        l = b.split('\n')
        out.append('\n'.join(l[:2] + [l[-1]]))
    open(dst, 'w', encoding='utf-8').write('\n\n'.join(out) + '\n')


def auto_cam(dur):
    """Точки камеры по умолчанию: смена плана каждые ~5 с, заметное движение."""
    plan = [(1.00, .50, .50), (1.18, .38, .58), (1.10, .62, .36), (1.22, .50, .62),
            (1.06, .58, .45), (1.16, .40, .40), (1.02, .50, .52)]
    pts, t, i = [], 0.0, 0
    while t < dur + 5:
        z, cx, cy = plan[i % len(plan)]
        pts.append([t, z, cx, cy])
        t += 5.2
        i += 1
    return pts


def cam_at(pts, t):
    for a, b in zip(pts, pts[1:]):
        if a[0] <= t <= b[0]:
            u = ease((t - a[0]) / max(b[0] - a[0], 1e-6))
            return [a[k] + (b[k] - a[k]) * u for k in (1, 2, 3)]
    return pts[-1][1:]


def main():
    proj = os.path.abspath(sys.argv[1])
    name = os.path.basename(proj)
    c = json.load(open(os.path.join(proj, 'content.json'), encoding='utf-8'))
    img = cv2.imread(os.path.join(proj, c.get('image', 'scene.jpg')))
    x, y, w, h = c.get('photo', {}).get('crop', [0, 0, img.shape[1], img.shape[0]])
    src = img[y:y + h, x:x + w]
    # фото по ширине кадра, в 2 раза больше для чёткости при приближении
    fw = W
    fh = int(round(h * W / w))
    if fh > H:
        fh = H
    big = cv2.resize(src, (fw * 2, int(round(fw * 2 * h / w))), interpolation=cv2.INTER_LANCZOS4)
    BH, BW = big.shape[:2]
    top = (H - fh) // 2

    wav = os.path.join(proj, 'out', 'mix.wav')
    dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                                         '-of', 'csv=p=0', wav]).decode().strip())
    n = int(math.ceil(dur * FPS))
    pts = c.get('cam') or auto_cam(dur)
    fx = c.get('fx', {})
    dust_on, rays_on = fx.get('dust', True), fx.get('rays', True)

    # фон: размытая, затемнённая копия
    bg0 = cv2.resize(src, (int(H * w / h) if w / h > W / H else W, H if w / h > W / H else int(W * h / w)))
    bh, bw = bg0.shape[:2]
    bg0 = bg0[(bh - H) // 2:(bh - H) // 2 + H, (bw - W) // 2:(bw - W) // 2 + W]
    bg0 = cv2.GaussianBlur(bg0, (0, 0), 38)
    bg0 = (bg0.astype(np.float32) * 0.62).astype(np.uint8)

    rng = np.random.default_rng(7)
    ND = 110
    dx = rng.uniform(0, W, ND); dy = rng.uniform(0, H, ND)
    dv = rng.uniform(10, 34, ND); ds = rng.uniform(1.4, 3.8, ND)
    dph = rng.uniform(0, 6.28, ND); dsw = rng.uniform(6, 22, ND)

    # мягкий луч света (диагональная полоса)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    diag = (xx * 0.8 + yy * 0.45)
    vig = 1 - 0.28 * (((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
    vig = np.clip(vig, 0.55, 1)[..., None]
    warm = np.array([150, 205, 255], np.float32)  # BGR тёплый свет

    srt = os.path.join(proj, 'subs.srt')
    simple_srt(os.path.join(proj, 'subtitles_ru.srt'), srt)
    style = ("FontName=Lora,FontSize=12,Bold=1,PrimaryColour=&H00FFFFFF,OutlineColour=&H90000000,"
             "BorderStyle=3,Outline=6,Shadow=0,MarginV=46,MarginL=34,MarginR=34")
    out = os.path.join(proj, name + '.mp4')
    ff = subprocess.Popen([
        'ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS),
        '-i', '-', '-i', wav,
        '-vf', f"subtitles={srt}:fontsdir={FONTS}:force_style='{style}',format=yuv420p",
        '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000',
        '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-c:a', 'aac', '-b:a', '192k',
        '-shortest', '-movflags', '+faststart', out], stdin=subprocess.PIPE)

    for i in range(n):
        t = i / FPS
        z, cx, cy = cam_at(pts, t)
        # «дыхание» камеры
        z *= 1 + 0.012 * math.sin(t * 0.9)
        cx += 0.006 * math.sin(t * 0.53)
        cy += 0.005 * math.cos(t * 0.41)
        vw, vh = BW / z, BH / z
        ox = min(max(cx * BW - vw / 2, 0), BW - vw)
        oy = min(max(cy * BH - vh / 2, 0), BH - vh)
        sx, sy = fw / vw, (fh / vh) if fh < H else (fh / vh)
        M = np.float32([[sx, 0, -ox * sx], [0, sy, -oy * sy]])
        fg = cv2.warpAffine(big, M, (fw, fh), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)

        # фон тоже медленно плывёт
        sh = int(12 * math.sin(t * 0.3))
        frame = np.roll(bg0, sh, axis=1).copy()
        frame[top:top + fh] = fg
        f = frame.astype(np.float32)
        if rays_on:
            pos = (t * 55) % (W * 1.25 + H * 0.45 + 600) - 300
            band = np.exp(-((diag - pos) / 160.0) ** 2)[..., None]
            f += band * warm * 0.10
        if dust_on:
            layer = np.zeros((H, W), np.float32)
            px = (dx + dsw * np.sin(t * 0.7 + dph)) % W
            py = (dy - dv * t) % H
            tw = 0.55 + 0.45 * np.sin(t * 2.1 + dph)
            for k in range(ND):
                cv2.circle(layer, (int(px[k]), int(py[k])), int(ds[k] + .5), float(tw[k]), -1, cv2.LINE_AA)
            layer = cv2.GaussianBlur(layer, (0, 0), 1.6)[..., None]
            f += layer * warm * 0.55
        f *= vig
        ff.stdin.write(np.clip(f, 0, 255).astype(np.uint8).tobytes())
        if i % 300 == 0:
            print(f'{i}/{n}', flush=True)
    ff.stdin.close()
    ff.wait()
    print('done:', out)


if __name__ == '__main__':
    main()
