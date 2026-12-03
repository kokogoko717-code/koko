"""Часовое видео «Зикр и дуа перед сном» (сегмент ~10 мин, затем повтор): таймлайн из длительностей голоса → timeline.json.
python timeline.py [--srt subtitles_ru.srt]"""
import os, sys, json

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import script as S

GATHER = 2.5
PAUSE_AR = 1.6
PAUSE_END = 2.3
TAIL = 14.0


def build():
    D = json.load(open(os.path.join(HERE, 'voice', 'durations.json')))
    vo, subs, pages, ev = [], [], [], []
    marks = {}

    def say(cid, t, sub=None, kind='narr'):
        d = D[cid]; vo.append(dict(id=cid, t=round(t, 3), d=d))
        if sub:
            n = len(sub); hold = max(1.8, d + .6, n / 15 + 1.5)
            subs.append(dict(t0=round(t - .1, 3), t1=round(t - .1 + hold, 3), text=sub, kind=kind))
        return t + d

    t = 1.6
    marks['h1'] = t; t = say('h1', t, S.HOOK[0]['sub'])
    marks['calm'] = t + .3
    t += 1.1; marks['h2'] = t; t = say('h2', t, S.HOOK[1]['sub'])
    t += 1.4; marks['world'] = t
    t += 2.6
    for c in S.WHY:
        t = say(c['id'], t, c['sub']) + 1.25
    t += 1.4
    marks['duas'] = []
    for di, d in enumerate(S.DUAS):
        dm = dict(n=d['n'], intro=t)
        t = say(d['intro']['id'], t, d['intro']['sub']) + 1.0
        dm['start'] = t
        multi = len(d['pages']) > 1
        reps = d.get('reps', 3); ru_reps = d.get('ru_reps', reps); fast = d.get('fast', False)
        for rep in range(reps):
            for k, p in enumerate(d['pages']):
                first = (rep == 0 and k == 0)
                if first or (multi and not fast):
                    g0 = t; tr = t + GATHER
                else:
                    g0 = None; tr = t + (.35 if fast else 1.0)
                tr_end = tr + D['d%d_%d_tr' % (d['n'], k)]
                say('d%d_%d_tr' % (d['n'], k), tr)
                if rep < ru_reps:
                    ru = tr_end + (.5 if fast else PAUSE_AR)
                    ru_end = ru + D['d%d_%d_ru' % (d['n'], k)]
                    say('d%d_%d_ru' % (d['n'], k), ru)
                else:
                    ru = tr_end; ru_end = tr_end
                end = ru_end + (.45 if fast else PAUSE_END)
                pages.append(dict(dua=d['n'], page=k, rep=rep, g0=g0, tr=round(tr, 3), ru=round(ru, 3), end=round(end, 3)))
                cnt = ('  ·  %d / %d' % (rep + 1, reps)) if reps > 3 else ''
                subs.append(dict(t0=round(tr - .25, 3), t1=round(end - .15, 3), text=p['tr'] + cnt, kind='tr'))
                subs.append(dict(t0=round(ru - .1, 3), t1=round(end - .15, 3), text=p['ru'], kind='ru'))
                ev.append(dict(t=round(tr, 3), type='flash'))
                if g0 is not None: ev.append(dict(t=round(g0, 3), type='gather'))
                t = end - (.3 if multi else 0)
        dm['end'] = t
        marks['duas'].append(dm)
        if di < len(S.DUAS) - 1:
            ev.append(dict(t=round(t, 3), type='gust')); t += 1.4
    marks['rise'] = t + .4; ev.append(dict(t=round(t + .4, 3), type='rise'))
    t += 2.4
    for c in S.OUTRO:
        t = say(c['id'], t, c['sub']) + 1.6
    t += .8
    marks['cta'] = t
    t = say('c1', t, S.CTA[0]['sub']) + 1.2
    t = say('c2', t, S.CTA[1]['sub'])
    marks['out'] = t + .4; ev.append(dict(t=round(t + .4, 3), type='out'))
    t += 3.0
    t = say('c3', t, S.CTA[2]['sub'])
    dur = round(t + TAIL, 2)
    L = [s for s in subs if s['kind'] == 'narr']
    for a, b in zip(L, L[1:]): a['t1'] = min(a['t1'], b['t0'] - .05)
    return dict(DUR=dur, marks=marks, vo=vo, subs=subs, pages=pages, ev=ev)


def srt(subs, path):
    def ts(x):
        ms = int(round(x * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
        return '%02d:%02d:%02d,%03d' % (h, m, s, ms)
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
    json.dump(T, open(os.path.join(HERE, 'timeline.json'), 'w'), ensure_ascii=False, indent=1)
    if '--srt' in sys.argv: srt(T['subs'], sys.argv[sys.argv.index('--srt') + 1])
    print('DUR', T['DUR'], 's =', '%d:%02d' % divmod(int(T['DUR']), 60), '| pages', len(T['pages']))
