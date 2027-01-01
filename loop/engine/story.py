"""«Рассказ» — короткий шортс-история (пользователь 12.12: «что такое хадис… где их собирали… про Коран, мусульманские
истории, коротко, чтобы людям интересно было»). Тот же реалистичный фон и подсветка слов, что у «Петли», но несколько
карточек подряд: крупное слово/цифра + фраза диктора, слова загораются в такт голосу.

content.json:
  scene rain|night|dawn, label, hook (вопрос сверху всё время), src, cta, en {hook, meaning, title, desc}
  cards: [{big: "БУХАРА", ru: "текст на экране", say?: "что звучит (если отличается)"}]

Запуск: PY loop/engine/story.py loop/<slug>     (голос кэшируется в voice/)
"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import make as M  # noqa: E402
from make import W, H, FPS, font, sprite, layout, put, INTER_B, INTER_SB, PBUH  # noqa: E402


def card_voice(vd, k, say):
    mp3, wav, n = [os.path.join(vd, 'c%02d%s' % (k, e)) for e in ('.mp3', '.wav', '.n.wav')]
    if not os.path.exists(n):
        M.T.tts(say.replace('ﷺ', PBUH), mp3); M.T.to_wav(mp3, wav)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-af', 'loudnorm=I=-16:TP=-1.5', '-ar', '48000',
                        '-ac', '1', '-c:a', 'pcm_s24le', n], check=True)
    return n


def main():
    proj = os.path.abspath(sys.argv[1]); name = os.path.basename(proj)
    c = json.load(open(os.path.join(proj, 'content.json'), encoding='utf-8'))
    vd = os.path.join(proj, 'voice'); os.makedirs(vd, exist_ok=True)
    al = os.path.join(vd, 'align.json'); A = json.load(open(al)) if os.path.exists(al) else {}
    cards = c['cards']; t = 0.35; tl = []
    for k, cd in enumerate(cards):
        say = cd.get('say', cd['ru']); w = card_voice(vd, k, say); words = cd['ru'].split()
        key = '%d:%s' % (k, cd['ru'])
        if key not in A:
            tt, d = M.align(w, words, 'ru', say.replace('ﷺ', PBUH)); A[key] = dict(t=tt, d=d)
            json.dump(A, open(al, 'w'), ensure_ascii=False, indent=1)
        tl.append(dict(t0=t, w=w, words=words, cd=cd, **A[key])); t += A[key]['d'] + 0.55
    total = round(t + 1.2, 2); n = int(round(total * FPS)); total = n / FPS
    print('длина %.1f с, карточек %d' % (total, len(cards)))

    sr = 48000; mix = np.zeros(int(total * sr) + 10)
    for e in tl:
        x, _ = sf.read(e['w']); i = int(e['t0'] * sr); mix[i:i + len(x)] += x[:len(mix) - i]
    os.makedirs(os.path.join(proj, 'out'), exist_ok=True)
    wav = os.path.join(proj, 'out', 'mix.wav'); sf.write(wav, mix, sr, subtype='PCM_24')

    GOLD, WHITE, DIM = (255, 214, 120, 255), (250, 246, 236, 255), (250, 246, 236, 115)
    fr_ = font('Lora.ttf', c.get('ru_size', 56)); fpb = font('Amiri-Regular.ttf', int(fr_.size * 1.2))
    for e in tl:
        rf = [fpb if 'ﷺ' in w else fr_ for w in e['words']]
        pos, nl = layout(e['words'], fr_, 930, False, int(fr_.size * 1.42), 0, 14, rf)
        top = 1000 - nl * int(fr_.size * 1.42) // 2 + 80
        e['pos'] = [(x, y + top) for x, y in pos]
        e['S'] = [(sprite(w, rf[i], DIM), sprite(w, rf[i], WHITE), sprite(w, rf[i], GOLD, glow=((255, 190, 80), 10, .75)))
                  for i, w in enumerate(e['words'])]
        big = e['cd'].get('big')
        if big:
            bs = 120
            while bs > 60 and M.ImageDraw.Draw(M.Image.new('L', (8, 8))).textlength(big, font=font(INTER_B, bs)) > 960: bs -= 6
            e['big'] = sprite(big, font(INTER_B, bs), GOLD, glow=((255, 170, 60), 22, .6))
        e['tt'] = [e['t0'] + x for x in e['t']] + [e['t0'] + e['d']]
        e['top'] = top

    hook_words = c['hook'].replace(' ﷺ', ' ﷺ').split(' ')
    hk = sprite(c['hook'], font(INTER_B, 72), (255, 255, 255, 255), glow=((0, 0, 0), 14, .55))
    if hk[1].shape[1] - 52 > 960:
        mid = min(range(1, len(hook_words)), key=lambda m: max(len(' '.join(hook_words[:m])), len(' '.join(hook_words[m:]))))
        lines = [' '.join(x) for x in (hook_words[:mid], hook_words[mid:])]
        fsz = 68   # 1.01: крючок не должен вылезать за край — уменьшаем шрифт, пока обе строки не влезут в 980 px
        d0 = M.ImageDraw.Draw(M.Image.new('L', (8, 8)))
        while fsz > 44 and max(d0.textlength(x, font=font(INTER_B, fsz)) for x in lines) > 980: fsz -= 2
        hook = [sprite(x, font(INTER_B, fsz), (255, 255, 255, 255), glow=((0, 0, 0), 14, .55)) for x in lines]
    else:
        hook = [hk]
    label = sprite(c['label'], font(INTER_SB, 34), (255, 214, 120, 255))
    fs = 30
    while M.ImageDraw.Draw(M.Image.new('L', (8, 8))).textlength(c['src'], font=font(INTER_SB, fs)) > 940: fs -= 1
    src = sprite(c['src'], font(INTER_SB, fs), (235, 230, 220, 200))
    cta = sprite(c['cta'], font(INTER_SB, 40), (255, 255, 255, 240)) if c.get('cta') else None
    mark = sprite('ПУТЬ К РАЮ · ПОДПИШИСЬ — КАЖДЫЙ ДЕНЬ ХАДИС, АЯТ, ДУА', font(INTER_SB, 26), (255, 255, 255, 150))

    def cx(spr): return (W - (spr[1].shape[1] - 52)) / 2

    bg = M.Background(c.get('scene', 'night'), total)
    yy = np.arange(H, dtype=np.float32)
    SHADE = (1 - 0.22 * np.clip(np.minimum((yy - 380) / 160, (1880 - yy) / 260), 0, 1))[:, None, None]
    out = os.path.join(proj, name + '.mp4')
    ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '%dx%d' % (W, H), '-r', str(FPS),
                           '-i', '-', '-i', wav, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000',
                           '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
                           '-c:a', 'aac', '-b:a', '192k', '-t', '%.3f' % total, '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    for i in range(n):
        t = i / FPS
        f = bg.frame(t) * SHADE
        put(f, label, (cx(label), 150))
        for k, hs in enumerate(hook): put(f, hs, (cx(hs), 225 + k * 90))
        for j, e in enumerate(tl):
            nxt = tl[j + 1]['t0'] if j + 1 < len(tl) else total - 0.3
            a = min(max((t - (e['t0'] - 0.3)) / 0.3, 0), 1) * (1 - min(max((t - (nxt - 0.3)) / 0.3, 0), 1))
            if a <= 0: continue
            if 'big' in e:
                sc = min(max((t - (e['t0'] - 0.3)) / 0.45, 0), 1)
                put(f, e['big'], (cx(e['big']), e['top'] - 230 + 30 * (1 - sc)), a)
            for k, (d, wt, g) in enumerate(e['S']):
                if t < e['tt'][k]: put(f, d, e['pos'][k], a)
                elif t < e['tt'][k + 1]: put(f, d, e['pos'][k], a); put(f, g, e['pos'][k], a)
                else: put(f, wt, e['pos'][k], a)
        put(f, src, (cx(src), 1640))
        if cta is not None:
            ca = min(max((t - (tl[-1]['t0'])) / 0.5, 0), 1) * (1 - min(max((t - (total - 0.4)) / 0.3, 0), 1))
            if ca > 0: put(f, cta, (cx(cta), 1702), ca)
        put(f, mark, (60, 1800))
        f += np.random.default_rng(i).normal(0, 2.2, (H, W, 1)).astype(np.float32)
        ff.stdin.write(np.clip(f, 0, 255).astype(np.uint8).tobytes())
        if i % 300 == 0: print('%d/%d' % (i, n), flush=True)
    ff.stdin.close(); ff.wait()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '%.2f' % (tl[0]['t0'] + 1.5), '-i', out, '-frames:v', '1', '-q:v', '3',
                    os.path.join(proj, 'poster.jpg')], check=True)

    en = c.get('en', {})
    if en and en.get('cards'):
        def ts(x): return '%02d:%02d:%02d,%03d' % (x // 3600, x % 3600 // 60, x % 60, round(x * 1000) % 1000)
        rows = []
        for j, (e, s) in enumerate(zip(tl, en['cards'])):
            end = tl[j + 1]['t0'] - 0.1 if j + 1 < len(tl) else total - 0.3
            rows.append('%d\n%s --> %s\n%s\n' % (j + 1, ts(e['t0']), ts(end), s))
        open(os.path.join(proj, 'subtitles_en.srt'), 'w', encoding='utf-8').write('\n'.join(rows))
    print('done:', out)


if __name__ == '__main__':
    main()
