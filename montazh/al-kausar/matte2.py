# matting + глубина + цвет + камера → 1080x1920
import sys,subprocess as sp,numpy as np,cv2,onnxruntime as ort
out,f0,f1=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);warm=min(f0,75);step=1;t0=.4+(f0-warm)/30
cv2.setNumThreads(1)
import hat;trk=hat.Track()
so=ort.SessionOptions();so.intra_op_num_threads=1
S=ort.InferenceSession('rvm.onnx',so,providers=['CPUExecutionProvider'])
W,H=720,1280;OW,OH=1080,1920
# камера: (время исходника, зум, центр y лица в кадре)
K=[(0,1.05),(8.6,1.11),(9.4,1.17),(16.5,1.21),(17.7,1.08),(24.8,1.13),(25.3,1.18),(29.7,1.21),(30.3,1.12),(36.1,1.22),(36.8,1.14),(43,1.05)]
def zoom(t):
    for (a,p),(b,q) in zip(K,K[1:]):
        if a<=t<=b:
            u=(t-a)/(b-a)
            return p+(q-p)*u*u*(3-2*u)
    return K[-1][1]
yy,xx=np.mgrid[0:OH,0:OW].astype(np.float32)
vig=1-.38*np.clip((((xx-OW/2)/(OW*.75))**2+((yy-OH*.40)/(OH*.68))**2),0,1.3)
vig=vig[...,None]
glow=np.exp(-(((xx-OW*.62)/(OW*.55))**2+((yy-OH*.16)/(OH*.26))**2))[...,None]*np.array([.03,.075,.13],np.float32)
def curve(x): return x+ .16*(x*x*(3-2*x)-x)
dec=sp.Popen(['ffmpeg','-v','error','-i','w2/src.mkv','-vf',f'select=between(n\\,{f0-warm}\\,{f1-1})','-fps_mode','passthrough','-f','rawvideo','-pix_fmt','bgr24','-'],stdout=sp.PIPE)
enc=None
if step==1: enc=sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{OW}x{OH}','-r','30','-i','-','-c:v','libx264','-crf','14','-preset','veryfast','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709',out],stdin=sp.PIPE)
r=[np.zeros((1,1,1,1),np.float32)]*4;cx=cy=None;n=0
while True:
    b=dec.stdout.read(W*H*3)
    if len(b)<W*H*3: break
    f=np.frombuffer(b,np.uint8).reshape(H,W,3).astype(np.float32)/255
    _,a,*r=S.run(None,{'src':f[...,::-1].transpose(2,0,1)[None].copy(),'r1i':r[0],'r2i':r[1],'r3i':r[2],'r4i':r[3],'downsample_ratio':np.array([.4],np.float32)})
    a=a[0,0]; t=t0+n/30; n+=1
    MM=trk(np.frombuffer(b,np.uint8).reshape(H,W,3))
    hm=cv2.warpAffine(hat.HAT,MM,(W,H));zn=cv2.warpAffine(hat.ZONE,MM,(W,H));bd=cv2.warpAffine(hat.BAND,MM,(W,H))
    mx=f.max(2);rg=cv2.GaussianBlur(f[...,1:].max(2),(0,0),.7)
    hm=hm*(1-bd*(1-np.clip((.46-rg)/.16,0,1)))
    a=np.clip((a-.22)/.73,0,1)
    q=np.zeros((H,W),np.float32);q[850:1055,:255]=1;q[850:1060,535:]=1;q=cv2.GaussianBlur(q,(0,0),4)
    a=a*(1-q*(1-np.clip((.30-cv2.GaussianBlur(mx,(0,0),1.5))/.10,0,1)))
    a=a*(1-zn)+hm*zn
    hc,fy=(MM@np.array([350,462,1],np.float32)).tolist()
    if cx is None: cx,cy=hc,fy
    cx+=.04*(hc-cx);cy+=.04*(fy-cy)
    if n<=warm: continue
    # фон: размытие без ореола (нормированная свёртка вне человека)
    s=cv2.resize(f,(360,640),interpolation=cv2.INTER_AREA); w=1-cv2.dilate(cv2.resize(a,(360,640)),np.ones((7,7)));w=np.clip(w,0,1)[...,None]
    num=cv2.GaussianBlur(s*w,(0,0),7);d=cv2.GaussianBlur(w,(0,0),7)
    far=cv2.GaussianBlur(s*w,(0,0),40)/(cv2.GaussianBlur(w,(0,0),40)[...,None]+1e-3)
    d=d[...,None];bg=(num+far*.02)/(d+.02)
    bg=cv2.resize(bg,(W,H),interpolation=cv2.INTER_CUBIC)
    z=zoom(t);cw,ch=W/z,H/z
    x0=np.clip(cx-cw*.5+ (0) ,0,W-cw);y0=np.clip(cy-ch*.40,0,H-ch)
    M=np.array([[OW/cw,0,-x0*OW/cw],[0,OH/ch,-y0*OH/ch]],np.float32)
    wp=lambda i:cv2.warpAffine(i,M,(OW,OH),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    fg,bg,A=wp(f),wp(bg),np.clip(wp(a),0,1)[...,None]
    fg=np.clip(fg+.32*(fg-cv2.GaussianBlur(fg,(0,0),2.2)),0,1)
    # цвет: фон темнее и теплее, человек чуть светлее
    l=bg@np.array([.0722,.7152,.2126],np.float32);bg=l[...,None]+(bg-l[...,None])*.6
    bg=bg**1.25*np.array([.42,.50,.60],np.float32)+glow
    fg=np.clip(fg,0,1)**.90*np.array([.97,1.0,1.035],np.float32)
    o=curve(np.clip((fg*A+bg*(1-A))*vig,0,1))
    o=(np.clip(o,0,1)*255+np.random.default_rng(n+f0).random((OH,OW,1),np.float32)*1.5).clip(0,255).astype(np.uint8)
    if enc: enc.stdin.write(o.tobytes())
    else: cv2.imwrite(f'{out}_{t:05.1f}.jpg',cv2.resize(o,(540,960),interpolation=cv2.INTER_AREA))
if enc: enc.stdin.close();enc.wait()
print(n-warm)
