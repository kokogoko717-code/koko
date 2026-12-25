"""«Коран для сна»: тёмный спокойный экран + полное чтение аль-Афаси (md5 каждого аята).
Запуск: python3 longs/tools/sleep.py longs/<slug>  (content.json: surahs [{n, ar, ru, ayat}], title)
Результат: longs/<slug>/<slug>.mp4 (1920×1080, 2 fps, низкий битрейт), chapters.txt
"""
import os, sys, json, hashlib, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter
A = os.path.expanduser('~/.cache/alafasy'); ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
F = os.path.join(ROOT, 'shorts/engine/fonts')
proj = os.path.abspath(sys.argv[1]); slug = os.path.basename(proj); c = json.load(open(os.path.join(proj, 'content.json')))
out = os.path.join(proj, 'out'); os.makedirs(out, exist_ok=True)
ref = {}
for l in open(os.path.join(A, '000_checksum.md5')):
    h, p = l.split(None, 1); ref[p.strip().lstrip('*').split('/')[-1]] = h
def ok(f):
    if hashlib.md5(open(os.path.join(A, f), 'rb').read()).hexdigest() != ref[f]: sys.exit('md5 FAIL ' + f)
    return os.path.join(A, f)
def dur(p): return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p]))
def card(s, path):
    W, H = 1920, 1080; im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im)
    for y in range(H):  # глубокая ночь: тёмно-синий → фиолетовый
        t = y / H; d.line([(0, y), (W, y)], fill=(int(10 + 22 * t), int(14 + 8 * t), int(34 + 20 * t)))
    glow = Image.new('L', (W, H)); g = ImageDraw.Draw(glow); g.ellipse((W/2-520, 230, W/2+520, 760), fill=70)
    im = Image.composite(Image.new('RGB', (W, H), (120, 100, 60)), im, glow.filter(ImageFilter.GaussianBlur(160)))
    d = ImageDraw.Draw(im); import random; r = random.Random(s['n'])
    for _ in range(140):
        x, y, a = r.randrange(W), r.randrange(H), r.randrange(60, 170); d.point((x, y), fill=(a, a, a))
    fa = ImageFont.truetype(os.path.join(F, 'Amiri-Bold.ttf'), 150); fr = ImageFont.truetype(os.path.join(F, 'Lora.ttf'), 58)
    fs = ImageFont.truetype(os.path.join(F, 'Lora.ttf'), 34)
    gold = (236, 205, 140)
    d.text((W/2, 430), s['ar'], font=fa, fill=gold, anchor='mm', direction='rtl', features=['-kern'])
    d.text((W/2, 610), s['ru'], font=fr, fill=(235, 230, 220), anchor='mm')
    d.text((W/2, 690), f"{s['ayat']} аятов · чтение: Мишари Рашид аль-Афаси", font=fs, fill=(190, 185, 200), anchor='mm')
    d.text((W/2, 990), c['footer'], font=fs, fill=(150, 150, 170), anchor='mm')
    im.save(path, quality=92)
lst = open(os.path.join(out, 'audio.txt'), 'w'); vl = open(os.path.join(out, 'video.txt'), 'w')
t = 0.0; chap = []; n_ok = 0
for s in c['surahs']:
    files = ([ok('001001.mp3')] if s['n'] not in (1, 9) else []) + [ok(f"{s['n']:03d}{a:03d}.mp3") for a in range(1, s['ayat'] + 1)]
    n_ok += len(files); d0 = sum(dur(f) for f in files)
    for f in files: lst.write(f"file '{f}'\n")
    img = os.path.join(out, f"s{s['n']:03d}.jpg"); card(s, img); vl.write(f"file '{img}'\nduration {d0:.3f}\n")
    h, m, sec = int(t // 3600), int(t % 3600 // 60), int(t % 60); chap.append(f"{h}:{m:02d}:{sec:02d} {s['ru']}"); t += d0
vl.write(f"file '{img}'\n"); lst.close(); vl.close()
open(os.path.join(proj, 'chapters.txt'), 'w').write('\n'.join(chap) + '\n')
print('md5 OK', n_ok, 'файлов; длина', round(t / 60, 1), 'мин')
wav = os.path.join(out, 'audio.m4a')
subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst.name, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-c:a', 'aac', '-b:a', '128k', wav])
subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', vl.name, '-i', wav, '-map', '0:v', '-map', '1:a',
    '-vf', 'fps=2,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-tune', 'stillimage', '-b:v', '250k', '-g', '20',
    '-c:a', 'copy', '-shortest', '-movflags', '+faststart', os.path.join(proj, slug + '.mp4')])
print('готово', os.path.join(proj, slug + '.mp4'))
