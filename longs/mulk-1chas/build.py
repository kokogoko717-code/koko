import subprocess, os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
os.makedirs('out/clips',exist_ok=True)
GAP=0.9; FPS=24
durs=[]
for i in range(31):
    d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0','voice/a%02d.wav'%i]).decode())
    durs.append(d+GAP)
# аудио сегмента
inp=sum([['-i','voice/a%02d.wav'%i] for i in range(31)],[])
flt=''.join('[%d]apad=pad_dur=%.2f[p%d];'%(i,GAP,i) for i in range(31))+''.join('[p%d]'%i for i in range(31))+'concat=n=31:v=0:a=1,loudnorm=I=-14:TP=-1.5:LRA=11[a]'
subprocess.run(['ffmpeg','-v','error','-y']+inp+['-filter_complex',flt,'-map','[a]','-ar','48000','out/seg.wav'],check=True)
# клипы слайдов
lst=open('out/clips/list.txt','w')
for i,d in enumerate(durs):
    o='out/clips/c%02d.mp4'%i
    subprocess.run(['ffmpeg','-v','error','-y','-loop','1','-framerate',str(FPS),'-i','slides/s%02d.png'%i,'-t','%.3f'%d,
      '-vf','fade=in:st=0:d=0.6,fade=out:st=%.3f:d=0.5,format=yuv420p'%(d-0.5),'-c:v','libx264','-preset','veryfast','-crf','20','-r',str(FPS),o],check=True)
    lst.write("file 'c%02d.mp4'\n"%i)
lst.close()
subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i','out/clips/list.txt','-c','copy','out/slides.mp4'],check=True)
# звёзды: 20 с цикл
W,H=1920,1080; n=20*FPS; rng=np.random.default_rng(3)
N=160; x=rng.uniform(0,W,N); y=rng.uniform(0,H,N); s=rng.uniform(0.8,2.4,N); ph=rng.uniform(0,6.28,N); sp=rng.uniform(0.5,1.6,N)
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','gray','-s','%dx%d'%(W,H),'-r',str(FPS),'-i','-','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','out/stars.mp4'],stdin=subprocess.PIPE)
for k in range(n):
    t=k/FPS; im=Image.new('L',(W,H),0); d=ImageDraw.Draw(im)
    a=0.5+0.5*np.sin(2*math.pi*t/20*np.round(sp*2)+ph)   # цикл без шва
    yy=(y-6*t)%H
    for j in range(N):
        v=int(150*a[j]); r=s[j]
        d.ellipse([x[j]-r,yy[j]-r,x[j]+r,yy[j]+r],fill=v)
    im=im.filter(ImageFilter.GaussianBlur(1.2))
    p.stdin.write(im.tobytes())
p.stdin.close(); p.wait()
segdur=sum(durs)
subprocess.run(['ffmpeg','-v','error','-y','-i','out/slides.mp4','-stream_loop','-1','-i','out/stars.mp4','-i','out/seg.wav',
  '-filter_complex','[0]format=gbrp[b];[1]format=gbrp[s];[b][s]blend=all_mode=screen:shortest=1,format=yuv420p[v]','-map','[v]','-map','2:a',
  '-t','%.3f'%segdur,'-c:v','libx264','-preset','medium','-crf','21','-c:a','aac','-b:a','160k','out/seg.mp4'],check=True)
print('segment', segdur)
