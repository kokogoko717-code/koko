import os, hashlib, urllib.request, subprocess
AFASY='https://raw.githubusercontent.com/QuranHub/quran-audio-hafs-alafasy/main/verses/'
cache=os.path.expanduser('~/.cache/alafasy'); os.makedirs(cache,exist_ok=True)
def get(u):
    with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'curl/8'}),timeout=120) as r: return r.read()
md5f=os.path.join(cache,'000_checksum.md5')
if not os.path.exists(md5f): open(md5f,'wb').write(get(AFASY+'000_checksum.md5'))
sums={l.split('/')[-1].strip():l.split()[0] for l in open(md5f) if '/' in l}
os.makedirs('voice',exist_ok=True)
for name,out in [('001001.mp3','voice/a00.wav')]+[('067%03d.mp3'%n,'voice/a%02d.wav'%n) for n in range(1,31)]:
    p=os.path.join(cache,name)
    if not os.path.exists(p): open(p,'wb').write(get(AFASY+name))
    assert hashlib.md5(open(p,'rb').read()).hexdigest()==sums[name], name
    subprocess.run(['ffmpeg','-v','error','-y','-i',p,'-ac','2','-ar','48000',out],check=True)
print('ok md5 31 files')
