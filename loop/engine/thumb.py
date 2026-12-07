"""Обложка для длинного видео 1280×720: реалистичный фон «Петли» + крупный текст (3–4 слова) + арабская строка.

Запуск: PY loop/engine/thumb.py longs/<slug> "СТРОКА 1" "СТРОКА 2" ["арабский"]
Результат: longs/<slug>/thumb.jpg (< 2 МБ, для vidiq_update_video_thumbnail).
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import make as M  # noqa: E402
import json

W, H = 1280, 720


def main():
    proj = os.path.abspath(sys.argv[1]); l1, l2 = sys.argv[2], sys.argv[3]; ar = sys.argv[4] if len(sys.argv) > 4 else None
    c = json.load(open(os.path.join(proj, 'content.json'), encoding='utf-8'))
    M.W, M.H = 1920, 1080
    bg = M.Background(c.get('scene', 'dawn'), 48.0).frame(12.0)
    im = Image.fromarray(np.clip(bg[:, :, ::-1], 0, 255).astype(np.uint8)).resize((W, H), Image.LANCZOS)
    im = Image.eval(im, lambda v: int(v * 0.8))
    d = ImageDraw.Draw(im)

    def fit(text, fnt, size, maxw):
        f = M.font(fnt, size)
        while d.textlength(text, font=f) > maxw: f = M.font(fnt, f.size - 4)
        return f

    def shadow_text(xy, text, f, fill, **kw):
        lay = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ld = ImageDraw.Draw(lay)
        ld.text(xy, text, font=f, fill=(0, 0, 0, 230), anchor='mm', **kw)
        lay = lay.filter(ImageFilter.GaussianBlur(10))
        im.paste(lay, (0, 0), lay)
        ImageDraw.Draw(im).text(xy, text, font=f, fill=fill, anchor='mm', stroke_width=3, stroke_fill=(30, 20, 5), **kw)

    f1 = fit(l1, M.INTER_B, 130, 1180); f2 = fit(l2, M.INTER_B, 96, 1180)
    y1 = 250 if ar else 290
    shadow_text((W // 2, y1), l1, f1, (255, 214, 90))
    shadow_text((W // 2, y1 + 140), l2, f2, (255, 255, 255))
    if ar:
        fa = fit(ar, 'Amiri-Bold.ttf', 84, 1100)
        shadow_text((W // 2, 590), ar, fa, (255, 240, 200), direction='rtl')
    ImageDraw.Draw(im).text((40, 40), 'ПУТЬ К РАЮ', font=M.font(M.INTER_B, 30), fill=(255, 255, 255))
    out = os.path.join(proj, 'thumb.jpg'); im.save(out, quality=90); print(out)


if __name__ == '__main__':
    main()
