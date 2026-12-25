"""Красивая обложка «Коран для сна»: ночное небо, полумесяц, звёзды, силуэт мечети, золотая рамка.
python3 longs/tools/sleep_thumb.py longs/<slug> "ЗАГОЛОВОК" "подзаголовок" "список сур" "арабский"
"""
import os, sys, random, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
F = os.path.join(ROOT, 'shorts/engine/fonts'); M = os.path.join(ROOT, 'loop/engine/fonts')
proj, t1, t2, t3, ar = sys.argv[1:6]
W, H = 1280, 720; S = 2; w, h = W*S, H*S
im = Image.new('RGB', (w, h)); d = ImageDraw.Draw(im)
for y in range(h):
    k = y / h; d.line([(0, y), (w, y)], fill=(int(14 + 70*k**1.6), int(12 + 30*k**1.4), int(48 + 70*k)))
def glow(img, box, col, r, a):
    m = Image.new('L', img.size); ImageDraw.Draw(m).ellipse(box, fill=a)
    return Image.composite(Image.new('RGB', img.size, col), img, m.filter(ImageFilter.GaussianBlur(r)))
cx, cy, R = int(w*0.80), int(h*0.27), 150
im = glow(im, (cx-R*3, cy-R*3, cx+R*3, cy+R*3), (150, 120, 200), 160, 120)
im = glow(im, (cx-R*1.6, cy-R*1.6, cx+R*1.6, cy+R*1.6), (255, 220, 150), 80, 150)
d = ImageDraw.Draw(im); r = random.Random(7)
for _ in range(380):
    x, y = r.randrange(w), r.randrange(int(h*0.75)); s = r.choice([1, 1, 2, 2, 3]); a = r.randrange(120, 255)
    d.ellipse((x-s, y-s, x+s, y+s), fill=(a, a, min(255, a+20)))
for _ in range(14):
    x, y = r.randrange(w), r.randrange(int(h*0.6)); L = r.randrange(10, 22)
    for dx, dy in ((L, 0), (0, L)): d.line((x-dx, y-dy, x+dx, y+dy), fill=(255, 240, 210), width=3)
moon = Image.new('L', (w, h)); md = ImageDraw.Draw(moon)
md.ellipse((cx-R, cy-R, cx+R, cy+R), fill=255); md.ellipse((cx-R+70, cy-R-30, cx+R+70, cy+R-30), fill=0)
im.paste(Image.new('RGB', (w, h), (255, 232, 170)), (0, 0), moon.filter(ImageFilter.GaussianBlur(1.5)))
d = ImageDraw.Draw(im); base = int(h*0.86); sil = (10, 8, 26)
d.rectangle((0, base, w, h), fill=sil)
for x0, ww, hh in ((120, 380, 120), (1650, 420, 100), (2200, 260, 70)):
    d.rectangle((x0, base-hh, x0+ww, base), fill=sil)
mx = 560; d.rectangle((mx-260, base-170, mx+260, base), fill=sil); d.ellipse((mx-190, base-380, mx+190, base-60), fill=sil)
d.rectangle((mx-6, base-450, mx+6, base-370), fill=sil); d.ellipse((mx-16, base-470, mx+16, base-438), fill=sil)
for mnx in (mx-360, mx+360):
    d.rectangle((mnx-26, base-520, mnx+26, base), fill=sil); d.polygon([(mnx-34, base-520), (mnx+34, base-520), (mnx, base-600)], fill=sil)
    d.rectangle((mnx-38, base-400, mnx+38, base-386), fill=sil)
for wx in (mx-120, mx, mx+120):
    d.rounded_rectangle((wx-22, base-130, wx+22, base-40), 20, fill=(255, 196, 110))
im = im.filter(ImageFilter.GaussianBlur(0.6)); d = ImageDraw.Draw(im)
gold = (255, 212, 110)
d.rounded_rectangle((26, 26, w-26, h-26), 36, outline=gold, width=6); d.rounded_rectangle((46, 46, w-46, h-46), 28, outline=(200, 160, 80), width=2)
def font(n, s):
    for p in (os.path.join(M, n), os.path.join(F, n), '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'):
        if os.path.exists(p): return ImageFont.truetype(p, s)
fb = [f for f in os.listdir(M) if 'Bold' in f or 'Black' in f] if os.path.isdir(M) else []
HB = fb[0] if fb else 'DejaVuSans-Bold.ttf'
def txt(xy, s, f, fill, stroke=8, anchor='lm', **kw):
    sh = Image.new('L', (w, h)); ImageDraw.Draw(sh).text(xy, s, font=f, fill=200, anchor=anchor, stroke_width=stroke+6, **kw)
    im.paste((0, 0, 0), (0, 0), sh.filter(ImageFilter.GaussianBlur(14)))
    ImageDraw.Draw(im).text(xy, s, font=f, fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=(30, 16, 40), **kw)
x = 130; f1 = font(HB, 230)
while ImageDraw.Draw(im).textlength(t1, font=f1) > w*0.66: f1 = font(HB, f1.size-8)
txt((x, 430), t1, f1, gold, 10)
txt((x, 640), t2, font(HB, 120), (255, 255, 255), 8)
txt((x, 790), t3, font(HB, 62), (225, 215, 255), 5)
txt((w-150, 1180), ar, font('Amiri-Bold.ttf', 120), gold, 5, anchor='rm', direction='rtl')
d = ImageDraw.Draw(im); d.text((x, 130), 'ПУТЬ К РАЮ', font=font(HB, 54), fill=(240, 230, 255), anchor='lm')
im.resize((W, H), Image.LANCZOS).save(os.path.join(proj, 'thumb.jpg'), quality=92)
print(os.path.join(proj, 'thumb.jpg'))
