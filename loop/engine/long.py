"""Длинное видео 1920×1080 в стиле «Петли»: реалистичный фон (огни/рассвет/дождь), арабский по словам в такт чтению,
русский по словам, счётчик повторов. Для зикров и дуа с повторами (утренний зикр, вечерний зикр и т. п.).

content.json:
  scene, label (над заголовком), hook (на вступлении), intro (русский голос), outro
  items: [{head, src, virtue? (русский голос перед), quran "112:1-4" | ar, tr (перевод — голосом после 1-го чтения), times}]
Голос: аят — аль-Афаси (md5), дуа/зикр — ElevenLabs ar с проверкой распознаванием; русский — XCV7OOxwKwPMAdSwpD4R.
Кэш голоса в voice/ (повторная сборка без кредитов). Главы для описания — chapters.txt.

Запуск: PY loop/engine/long.py longs/<slug>
"""
import multiprocessing
import json, os, sys, subprocess, hashlib
import numpy as np, soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import make as M  # noqa: E402

M.W, M.H = 1920, 1080
W, H, FPS = 1920, 1080, 24
DIG = '٠١٢٣٤٥٦٧٨٩'


def ar_num(n): return ''.join(DIG[int(c)] for c in str(n))


def quran_text(ref):
    s, a = ref.split(':'); a0, a1 = (a.split('-') + [a])[:2]
    q = json.load(open(os.path.join(M.QDIR, 'quran.json')))
    vs = q[int(s) - 1]['verses']
    return ' '.join(vs[n - 1]['text'].replace('۞', '').strip() + ' ﴿' + ar_num(n) + '﴾' for n in range(int(a0), int(a1) + 1))


def surah_items(c):
    s = c['surah']; q = json.load(open(os.path.join(M.QDIR, 'quran.json')))[s - 1]
    r = json.load(open(os.path.join(M.QDIR, 'quran_ru.json')))[s - 1]['verses']
    gw, gc = c.get('group_words', 22), c.get('group_chars', 300)
    items, cur = [], []
    def flush():
        a0, a1 = cur[0], cur[-1]
        items.append(dict(head='%s · аяты %d–%d' % (c['surah_name'], a0, a1) if a1 > a0 else '%s · аят %d' % (c['surah_name'], a0),
                          src=c['src'], quran='%d:%d-%d' % (s, a0, a1), times=1,
                          tr_text=' '.join('(%d) %s' % (n, r[n - 1]['translation']) for n in cur)))
    for n in range(1, len(q['verses']) + 1):
        w = sum(len(q['verses'][k - 1]['text'].split()) for k in cur + [n])
        ch = sum(len(r[k - 1]['translation']) for k in cur + [n])
        if cur and (w > gw or ch > gc): flush(); cur = []
        cur.append(n)
    flush(); return items


def key(x): return hashlib.md5(x.encode()).hexdigest()[:10]


def ru_wav(vd, text):
    p = os.path.join(vd, 'ru_' + key(text) + '.wav')
    if not os.path.exists(p):
        say = text.replace('ﷺ', M.PBUH)
        M.T.tts(say, p[:-4] + '.mp3'); M.T.to_wav(p[:-4] + '.mp3', p)
        norm(p)
    return p


def ar_wav(vd, it):
    src = it.get('quran') or it['ar']
    p = os.path.join(vd, 'ar_' + key(src) + '.wav')
    if not os.path.exists(p):
        if it.get('quran'): M.T.quran_audio(it['quran'], p)
        else: M.T.arabic_tts(it['ar'], p)
        norm(p)
    return p


def norm(p):
    t = p[:-4] + '.tmp.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', p, '-af', 'loudnorm=I=-16:TP=-1.5', '-ar', '48000', '-ac', '1',
                    '-c:a', 'pcm_s24le', t], check=True)
    os.replace(t, p)


def aligned(vd, wav, text, lang, prompt):
    j = wav[:-4] + '.align.json'
    if os.path.exists(j): return json.load(open(j))
    t, d = M.align(wav, text.split(), lang, prompt)
    json.dump(dict(t=t, d=d), open(j, 'w')); return dict(t=t, d=d)


def main():
    proj = os.path.abspath(sys.argv[1]); name = os.path.basename(proj)
    c = json.load(open(os.path.join(proj, 'content.json'), encoding='utf-8'))
    vd = os.path.join(proj, 'voice'); os.makedirs(vd, exist_ok=True)
    if c.get('surah'):   # вся сура группами аятов: {"surah": 36, "group_words": 22, "group_chars": 300}
        c['items'] = surah_items(c)
    for it in c['items']:
        if it.get('quran'): it['ar_show'] = quran_text(it['quran'])

    # ---- события: ('ru', text, item|None) / ('ar', item, rep)
    ev = [('ru', c['intro'], None)]
    for it in c['items']:
        if it.get('virtue'): ev.append(('ru', it['virtue'], it))
        for r in range(1, it['times'] + 1):
            ev.append(('ar', it, r))
            if r == 1 and it.get('tr'): ev.append(('ru', it['tr'], it))
    ev.append(('ru', c['outro'], None))

    sr = 48000; t = 0.6; tl = []; chapters = []
    for e in ev:
        if e[0] == 'ru':
            w = ru_wav(vd, e[1]); A = aligned(vd, w, e[1], 'ru', e[1].replace('ﷺ', M.PBUH))
        else:
            it = e[1]; w = ar_wav(vd, it); txt = it.get('ar_show') or it['ar']; A = aligned(vd, w, txt, 'ar', txt)
            if e[2] == 1 and (not chapters or chapters[-1][1] != it['head']):
                pass
        it = e[1] if e[0] == 'ar' else e[2]
        if it is not None and (not chapters or chapters[-1][1] != it['head']):
            chapters.append((t, it['head']))
        tl.append(dict(kind=e[0], text=e[1] if e[0] == 'ru' else None, item=it, rep=e[2] if e[0] == 'ar' else 0,
                       wav=w, t0=t, A=A))
        gap = 0.35 if (e[0] == 'ar' and e[1]['times'] >= 10) else 0.8
        t += A['d'] + gap
    total = t + 1.0
    print('длина %.1f мин, событий %d' % (total / 60, len(tl)))

    os.makedirs(os.path.join(proj, 'out'), exist_ok=True)
    wav = os.path.join(proj, 'out', 'mix.wav')
    if not (os.environ.get('LONG_KEEPMIX') and os.path.exists(wav)):   # LONG_KEEPMIX=1: звук не менялся, взять готовый
        mix = np.zeros(int(total * sr) + 10, dtype=np.float32)
        cache = {}
        for e in tl:
            if e['wav'] not in cache: cache[e['wav']] = sf.read(e['wav'], dtype='float32')[0]
            x = cache[e['wav']]; i = int(e['t0'] * sr); mix[i:i + len(x)] += x[:len(mix) - i]
        sf.write(wav, mix, sr, subtype='PCM_24')
        del mix, cache   # освободить память до запуска параллельных воркеров

    # ---- главы для описания
    def mmss(x): return '%d:%02d' % (x // 60, x % 60)
    ch = ['0:00 Вступление'] + ['%s %s' % (mmss(int(a)), b) for a, b in chapters] + ['%s Итог' % mmss(int(tl[-1]['t0']))]
    open(os.path.join(proj, 'chapters.txt'), 'w', encoding='utf-8').write('\n'.join(ch) + '\n')

    # ---- шрифты и спрайты (кэш по тексту)
    FA = M.font('Amiri-Bold.ttf', 66); FR = M.font('Lora.ttf', 42)
    GOLD, WHITE, DIM = (255, 214, 120, 255), (250, 246, 236, 255), (250, 246, 236, 110)
    blocks = {}

    def measure(text, rtl, sc=1.0):   # высота блока без создания спрайтов (экономия памяти)
        words = text.split()
        fa = FA if not (rtl and len(words) > 24) else M.font('Amiri-Bold.ttf', 56 if len(words) <= 40 else 48)
        fr = FR if len(text) <= 320 else M.font('Lora.ttf', 36)
        if sc != 1.0: fa = M.font('Amiri-Bold.ttf', int(fa.size * sc)); fr = M.font('Lora.ttf', int(fr.size * sc))
        if rtl: return M.layout(words, fa, 1560, True, int(fa.size * 1.7), 0, 20)[1] * int(fa.size * 1.7)
        fpb = M.font('Amiri-Regular.ttf', int(fr.size * 1.2)); fl = [fpb if 'ﷺ' in w else fr for w in words]
        return M.layout(words, fr, 1560, False, int(fr.size * 1.4), 0, 14, fl)[1] * int(fr.size * 1.4)

    def block(text, rtl, sc=1.0):
        k = (text, rtl, sc)
        if k in blocks: return blocks[k]
        words = text.split()
        fa = FA if not (rtl and len(words) > 24) else M.font('Amiri-Bold.ttf', 56 if len(words) <= 40 else 48)
        fr = FR if len(text) <= 320 else M.font('Lora.ttf', 36)
        if sc != 1.0:   # очень длинный аят: уменьшить, чтобы всё влезло между заголовком и источником
            fa = M.font('Amiri-Bold.ttf', int(fa.size * sc)); fr = M.font('Lora.ttf', int(fr.size * sc))
        fpb = M.font('Amiri-Regular.ttf', int(fr.size * 1.2))
        if rtl:
            pos, nl = M.layout(words, fa, 1560, True, int(fa.size * 1.7), 0, 20)
            S = [(M.sprite(w, fa, DIM, True), M.sprite(w, fa, WHITE, True), M.sprite(w, fa, GOLD, True, glow=((255, 190, 80), 12, .9)))
                 for w in words]
            hh = nl * int(fa.size * 1.7)
        else:
            fl = [fpb if 'ﷺ' in w else fr for w in words]
            pos, nl = M.layout(words, fr, 1560, False, int(fr.size * 1.4), 0, 14, fl)
            S = [(M.sprite(w, fl[i], DIM), M.sprite(w, fl[i], WHITE), M.sprite(w, fl[i], GOLD, glow=((255, 190, 80), 9, .75)))
                 for i, w in enumerate(words)]
            hh = nl * int(fr.size * 1.4)
        blocks[k] = (pos, S, hh); return blocks[k]

    heads, labels = {}, {}

    def head(text, size=50, color=(255, 255, 255, 255), fnt=M.INTER_B):
        k = (text, size)
        if k not in heads:
            f = M.font(fnt, size)
            while M.ImageDraw.Draw(M.Image.new('L', (8, 8))).textlength(text, font=f) > 1700: f = M.font(fnt, f.size - 2)
            heads[k] = M.sprite(text, f, color, glow=((0, 0, 0), 12, .5))
        return heads[k]

    def cx(spr): return (W - (spr[1].shape[1] - 52)) / 2

    def draw_block(f, text, rtl, top, t_rel=None, A=None, alpha=1.0, done_white=True, sc=1.0):
        pos, S, hh = block(text, rtl, sc)
        y0 = top
        tt = (A['t'] + [A['d']]) if A else None
        for k, (d, wt, g) in enumerate(S):
            xy = (pos[k][0], pos[k][1] + y0)
            if A is None or t_rel is None:
                M.put(f, wt if done_white else d, xy, alpha)
            elif t_rel < tt[k]: M.put(f, d, xy, alpha)
            elif t_rel < tt[k + 1] and t_rel < A['d']: M.put(f, d, xy, alpha); M.put(f, g, xy, alpha)
            else: M.put(f, wt, xy, alpha)
        return hh

    bg = M.Background(c.get('scene', 'dawn'), 48.0)
    yy = np.arange(H, dtype=np.float32)
    SHADE = (1 - 0.30 * np.clip(np.minimum((yy - 40) / 120, (1060 - yy) / 120), 0, 1))[:, None, None]
    lab = head(c['label'], 30, (255, 214, 120, 255), M.INTER_SB)
    mark = head('ПУТЬ К РАЮ', 24, (255, 255, 255, 120), M.INTER_SB)
    hook = head(c['hook'], 60)

    # масштаб для длинных аятов: арабский + перевод должны уместиться в 230..940 px
    for it in c['items']:
        ar = it.get('ar_show') or it['ar']; ru = it.get('tr') or it.get('tr_text') or ''
        sc = 1.0
        while sc > 0.5 and measure(ar, True, sc) + 30 + (measure(ru, False, sc) if ru else 0) > 700: sc = round(sc - 0.05, 2)
        it['sc'] = sc
        if sc < 1.0:
            ts = [e['t0'] for e in tl if e['item'] is it]; te = [e['t0'] + e['A']['d'] for e in tl if e['item'] is it]
            print('уменьшено %.2f: %s  %.0f-%.0f с' % (sc, it['head'], min(ts), max(te)), flush=True)
    if os.environ.get('LONG_DRY'): return
    out = os.path.join(proj, name + '.mp4')
    n = int(total * FPS)
    vbr = c.get('vbitrate')   # напр. "480k" для видео > 1 ч (< 500 МБ)
    venc = (['-b:v', vbr, '-maxrate', '%dk' % int(int(vbr[:-1]) * 1.6), '-bufsize', '%dk' % int(int(vbr[:-1]) * 3.2)]
            if vbr else ['-crf', '20', '-maxrate', '6000k', '-bufsize', '12000k'])

    def render(a, b, path):
        """Кадры [a, b) -> path (только видео). Пишет во временный файл и переименовывает в конце."""
        tmp = path + '.part.mp4'
        ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '%dx%d' % (W, H),
                               '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-threads', '2'] + venc +
                              ['-pix_fmt', 'yuv420p', '-an', tmp], stdin=subprocess.PIPE)
        j = 0
        for i in range(a, b):
            t = i / FPS
            while j + 1 < len(tl) and tl[j + 1]['t0'] <= t: j += 1
            e = tl[j]; it = e['item']; tr = t - e['t0']
            f = bg.frame(t % 48.0) * SHADE
            M.put(f, lab, (cx(lab), 40))
            M.put(f, mark, (60, 1020))
            if it is None:   # вступление / итог: крючок + русский текст по словам
                M.put(f, hook, (cx(hook), 150))
                draw_block(f, e['text'], False, 520, tr, e['A'])
            else:
                hs = head(it['head']); M.put(f, hs, (cx(hs), 92))
                src = head(it['src'], 26, (235, 230, 220, 200), M.INTER_SB); M.put(f, src, (cx(src), 960))
                ar = it.get('ar_show') or it['ar']
                if e['kind'] == 'ar':
                    hh = draw_block(f, ar, True, 230, tr, e['A'], sc=it['sc'])
                    if it.get('tr') and e['rep'] > 1:
                        draw_block(f, it['tr'], False, 260 + hh, alpha=0.55, sc=it['sc'])
                    if it.get('tr_text'):
                        draw_block(f, it['tr_text'], False, 250 + hh, alpha=0.85, sc=it['sc'])
                    if it['times'] > 1:
                        cnt = head('%d / %d' % (e['rep'], it['times']), 64, (255, 214, 120, 255))
                        M.put(f, cnt, (W - 300, 950))
                else:
                    hh = draw_block(f, ar, True, 230, done_white=e['text'] == it.get('tr'), sc=it['sc'])
                    draw_block(f, e['text'], False, 260 + hh, tr, e['A'], sc=it['sc'])
            f += np.random.default_rng(i % 97).normal(0, 2.0, (H, W, 1)).astype(np.float32)
            ff.stdin.write(np.clip(f, 0, 255).astype(np.uint8).tobytes())
            if i % 1200 == 0: print('%d/%d' % (i, n), flush=True)
        ff.stdin.close(); ff.wait()
        if ff.returncode: raise RuntimeError('ffmpeg %s' % path)
        os.replace(tmp, path)

    # Части по ~5 мин: рендер можно продолжить после перезапуска (готовые части пропускаются), параллельно на ядрах.
    PART = 300 * FPS
    pdir = os.path.join(proj, 'out', 'parts'); os.makedirs(pdir, exist_ok=True)
    jobs = [(a, min(a + PART, n), os.path.join(pdir, 'p%03d_%s.mp4' % (a // PART, vbr or 'crf')))
            for a in range(0, n, PART)]
    todo = [jb for jb in jobs if not os.path.exists(jb[2])]
    print('частей %d, осталось %d' % (len(jobs), len(todo)), flush=True)
    global _RENDER
    _RENDER = render
    workers = max(1, min(len(todo), int(os.environ.get('LONG_WORKERS', max(1, (os.cpu_count() or 2) - 1)))))
    if todo:
        with multiprocessing.get_context('fork').Pool(workers) as pool:
            for p in pool.imap_unordered(_work, todo):
                print('часть готова:', os.path.basename(p), flush=True)
    lst = os.path.join(pdir, 'list.txt')
    with open(lst, 'w') as fh:
        for jb in jobs: fh.write("file '%s'\n" % jb[2])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-i', wav,
                    '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', '-map', '0:v', '-map', '1:a',
                    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k' if vbr else '192k', '-t', '%.3f' % total,
                    '-movflags', '+faststart', out], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '%.1f' % (chapters[0][0] + 20 if chapters else 30), '-i', out,
                    '-frames:v', '1', '-q:v', '3', os.path.join(proj, 'poster.jpg')], check=True)
    print('done:', out)


_RENDER = None


def _work(jb):
    _RENDER(*jb)
    return jb[2]


if __name__ == '__main__':
    main()
