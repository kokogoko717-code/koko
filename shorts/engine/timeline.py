"""Единый таймлайн из реальных длительностей голоса (voice/durations.json) → timeline.json.
Всё (картинка, звук, субтитры) читает его. Запуск: python timeline.py [--srt subtitles_ru.srt]"""
import os, sys, json

HERE = os.path.dirname(os.path.abspath(__file__)); PROJ = os.environ.get('PROJ', os.getcwd()); sys.path.insert(0, HERE)
import script as S

GATHER = 2.5        # сбор слов из точек до начала голоса
PAUSE_AR = 1.6      # пауза между транскрипцией и переводом
PAUSE_END = 2.3     # пауза после перевода
TAIL = 14.0


def build():
    """Шортс (вертикальный, < 60 с): хук → вступление → дуа 1 × 3 → призыв → огни гаснут."""
    D = json.load(open(os.path.join(PROJ, 'voice', 'durations.json')))
    vo, subs, pages, ev = [], [], [], []
    marks = {}

    def say(cid, t, sub=None, kind='narr'):
        d = D[cid]; vo.append(dict(id=cid, t=round(t, 3), d=d))
        if sub:
            n = len(sub); hold = max(1.8, d + .6, n / 15 + 1.5)
            subs.append(dict(t0=round(t - .1, 3), t1=round(t - .1 + hold, 3), text=sub, kind=kind))
        return t + d

    t = 0.5
    marks['h1'] = t; t = say('h1', t, S.HOOK[0]['sub'])
    marks['calm'] = t + .1
    marks['world'] = t + .2
    t += .8
    t = say('si', t, S.SHORT_INTRO['sub'])
    d = S.DUAS[0]; p = d['pages'][0]
    marks['duas'] = [dict(n=1, intro=t, start=t - .5)]
    t -= .5
    for rep in range(S.REPS):
        g0 = t if rep == 0 else None
        tr = t + (GATHER if rep == 0 else .6)
        if p['tr'] or getattr(S, 'AR_VOICE', False):
            tr_end = tr + D['d1_0_tr']; ru = tr_end + 1.2; say('d1_0_tr', tr)
        else:
            ru = tr
        ru_end = ru + D['d1_0_ru']; end = ru_end + 1.5
        say('d1_0_ru', ru)
        pages.append(dict(dua=1, page=0, rep=rep, g0=g0, tr=round(tr, 3), ru=round(ru, 3), end=round(end, 3)))
        if p['tr']: subs.append(dict(t0=round(tr - .25, 3), t1=round(end - .15, 3), text=p['tr'], kind='tr'))
        subs.append(dict(t0=round(ru - .1, 3), t1=round(end - .15, 3), text=p['ru'], kind='ru'))
        ev.append(dict(t=round(tr, 3), type='flash'))
        if g0 is not None: ev.append(dict(t=round(g0, 3), type='gather'))
        t = end
    marks['duas'][0]['end'] = t
    ev.append(dict(t=round(t, 3), type='gust'))
    t += .8
    for a_ in S.ADVICE:
        t = say(a_['id'], t, a_['sub']) + .7
    marks['cta'] = t
    for i, c in enumerate(S.CTA):
        t = say(c['id'], t, c['sub']) + (.6 if i < len(S.CTA) - 1 else 0)
    marks['out'] = t + .4; ev.append(dict(t=round(t + .4, 3), type='out'))
    marks['rise'] = 1e9
    dur = round(t + 3.4, 2)
    L = [s for s in subs if s['kind'] == 'narr']
    for a_, b_ in zip(L, L[1:]): a_['t1'] = min(a_['t1'], b_['t0'] - .05)
    for s_ in subs: s_['t1'] = min(s_['t1'], dur - .3)
    return dict(DUR=dur, marks=marks, vo=vo, subs=subs, pages=pages, ev=ev)


def srt(subs, path):
    def ts(x):
        ms = int(round(x * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
        return '%02d:%02d:%02d,%03d' % (h, m, s, ms)
    # транскрипция и перевод одной страницы — один блок из двух строк
    blocks = []; i = 0
    ss = sorted(subs, key=lambda s: s['t0'])
    while i < len(ss):
        s = ss[i]
        if s['kind'] == 'tr' and i + 1 < len(ss) and ss[i + 1]['kind'] == 'ru':
            blocks.append((s['t0'], ss[i + 1]['t0'] - .02, s['text']))
            blocks.append((ss[i + 1]['t0'], s['t1'], s['text'] + '\n' + ss[i + 1]['text'])); i += 2
        else:
            blocks.append((s['t0'], s['t1'], s['text'])); i += 1
    with open(path, 'w', encoding='utf-8') as f:
        for n, (a, b, x) in enumerate(blocks, 1):
            f.write('%d\n%s --> %s\n%s\n\n' % (n, ts(a), ts(b), x))


if __name__ == '__main__':
    T = build()
    json.dump(T, open(os.path.join(PROJ, 'timeline.json'), 'w'), ensure_ascii=False, indent=1)
    if '--srt' in sys.argv: srt(T['subs'], sys.argv[sys.argv.index('--srt') + 1])
    print('DUR', T['DUR'], 's =', '%d:%02d' % divmod(int(T['DUR']), 60), '| pages', len(T['pages']))
