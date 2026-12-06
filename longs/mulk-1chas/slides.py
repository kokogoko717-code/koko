import json, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np
W,H=1920,1080
Q='/tmp/claude-0/qn/package/dist/'
ar=json.load(open(Q+'quran.json')); ru=json.load(open(Q+'quran_ru.json'))
F='/home/user/koko/kartina/engine/fonts/'
fa=lambda s: ImageFont.truetype(F+'Amiri-Regular.ttf', s, layout_engine=ImageFont.Layout.RAQM)
fr=lambda s: ImageFont.truetype(F+'Lora.ttf', s)
# фон
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
r=np.sqrt(((xx-W/2)/W)**2+((yy-H*0.45)/H)**2)
top=np.array([18,26,44]); bot=np.array([6,10,20])
g=(yy/H)[...,None]; base=top*(1-g)+bot*g
glow=np.exp(-(r/0.38)**2)[...,None]*np.array([40,34,18])
bg=np.clip(base+glow,0,255).astype(np.uint8)
bgI=Image.fromarray(bg)
d=ImageDraw.Draw(bgI)
GOLD=(212,175,95)
d.rounded_rectangle([60,50,W-60,H-50],radius=24,outline=(120,100,60),width=2)
bgI.save('bg.png')
def wrap(draw,text,font,maxw):
    words=text.split(); lines=[]; cur=''
    for w_ in words:
        t=(cur+' '+w_).strip()
        if draw.textlength(t,font=font)<=maxw: cur=t
        else: lines.append(cur); cur=w_
    if cur: lines.append(cur)
    return lines
def wrap_ar(draw,text,font,maxw):
    words=text.split(); lines=[]; cur=''
    for w_ in words:
        t=(cur+' '+w_).strip()
        if draw.textlength(t,font=font,direction='rtl',language='ar')<=maxw: cur=t
        else: lines.append(cur); cur=w_
    if cur: lines.append(cur)
    return lines
os.makedirs('slides',exist_ok=True)
items=[(0,ar[0]['verses'][0]['text'],ru[0]['verses'][0]['translation'])]+[(n,ar[66]['verses'][n-1]['text'],ru[66]['verses'][n-1]['translation']) for n in range(1,31)]
for n,a,t in items:
    im=bgI.copy(); d=ImageDraw.Draw(im)
    hf=fr(30); d.text((W/2,95),'Сура «аль-Мульк» (67) · чтение: Мишари Рашид аль-Афаси',font=hf,fill=(170,150,110),anchor='mm')
    size=78 if len(a)<120 else 64 if len(a)<220 else 54
    f=fa(size); L=wrap_ar(d,a,f,W-320); lh=int(size*1.75)
    tf=fr(36 if len(t)<220 else 31); TL=wrap(d,t,tf,W-360); tlh=int(tf.size*1.4)
    total=len(L)*lh+40+len(TL)*tlh; y=(H-total)/2+20
    for l in L:
        d.text((W/2,y+lh/2),l,font=f,fill=GOLD,anchor='mm',direction='rtl',language='ar'); y+=lh
    y+=40
    for l in TL:
        d.text((W/2,y+tlh/2),l,font=tf,fill=(232,228,218),anchor='mm'); y+=tlh
    foot = '' if n==0 else f'аят {n} / 30   ·   перевод смыслов Э. Кулиева'
    d.text((W/2,H-95),foot,font=fr(28),fill=(150,135,100),anchor='mm')
    im.save('slides/s%02d.png'%n)
print('slides ok')
