import numpy as np, json, sys
from PIL import Image, ImageFilter
src, out = sys.argv[1], sys.argv[2]
im = np.array(Image.open(src).convert('RGB')).astype(float)
H, W, _ = im.shape
fg = im[:, :, 0] > 30
fgd = np.array(Image.fromarray((fg*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(15))) > 0
# background estimate: block average of non-fg pixels
B = 32
bg = np.zeros_like(im)
gh, gw = H//B, W//B
small = np.zeros((gh, gw, 3)); cnt = np.zeros((gh, gw))
for y in range(gh):
    for x in range(gw):
        blk = im[y*B:(y+1)*B, x*B:(x+1)*B]; m = ~fgd[y*B:(y+1)*B, x*B:(x+1)*B]
        if m.sum() > 20: small[y, x] = blk[m].mean(0); cnt[y, x] = 1
# fill holes iteratively
for _ in range(20):
    for y in range(gh):
        for x in range(gw):
            if cnt[y, x] == 0:
                nb = [(y+dy, x+dx) for dy in (-1,0,1) for dx in (-1,0,1) if 0<=y+dy<gh and 0<=x+dx<gw and cnt[y+dy,x+dx]>0]
                if nb: small[y, x] = np.mean([small[p] for p in nb], 0); cnt[y, x] = 0.5
bgimg = Image.fromarray(small.clip(0,255).astype(np.uint8)).resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(20))
bg = np.array(bgimg).astype(float)
Image.fromarray(bg.astype(np.uint8)).save(out + '/bg.jpg', quality=95)
a = np.clip((im[:, :, 0] - bg[:, :, 0] - 6) / 190, 0, 1)
col = np.where(a[..., None] > 0.01, bg + (im - bg) / np.maximum(a[..., None], 0.01), 0).clip(0, 255)
mx = col.max(2); sat = (mx - col.min(2)) / np.maximum(mx, 1)
white = np.clip((0.32 - sat) / 0.14, 0, 1)
regions = {'emblem': (300, 681), 'kcom': (681, 860), 'academy': (860, 922), 'ornament': (922, 1020)}
meta = {}
for name, (y0, y1) in regions.items():
    sub = a[y0:y1]; xs = np.where(sub.max(0) > 0.02)[0]; x0, x1 = max(xs.min()-6, 0), min(xs.max()+7, W)
    for part, w in (('', np.ones_like(a)), ('_gold', 1 - white), ('_white', white)):
        if name in ('academy', 'ornament') and part: continue
        rgba = np.dstack([col, (a * w * 255)]).astype(np.uint8)[y0:y1, x0:x1]
        Image.fromarray(rgba, 'RGBA').save(f'{out}/{name}{part}.png')
    meta[name] = dict(x=int(x0), y=int(y0), w=int(x1-x0), h=int(y1-y0))
meta['W'], meta['H'] = W, H
json.dump(meta, open(out + '/layers.json', 'w'), indent=1)
print(meta)
