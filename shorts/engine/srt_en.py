"""Английские субтитры и английское название/описание для шортса: <PROJ>/subtitles_en.srt и <PROJ>/youtube_en.txt.
Тексты берутся из content.json (поля en у hook, intro, advice[], cta[]; page.tr_en и page.en; en_title, en_desc).
Тайминги — те же, что у русских субтитров (timeline.json)."""
import os, sys, json
PROJ = os.environ.get('PROJ', sys.argv[1] if len(sys.argv) > 1 else os.getcwd())
C = json.load(open(os.path.join(PROJ, 'content.json'), encoding='utf-8'))
T = json.load(open(os.path.join(PROJ, 'timeline.json'), encoding='utf-8'))
P = C['page']
m = {C['hook']['sub']: C['hook'].get('en'), C['intro']['sub']: C['intro'].get('en'), P['ru']: P.get('en')}
if P.get('tr'): m[P['tr']] = P.get('tr_en', P['tr'])
for c in C.get('advice', []) + C['cta']: m[c['sub']] = c.get('en')
missing = [k for k, v in m.items() if not v]
if missing: sys.exit('нет английского текста для: ' + ' | '.join(missing))
def ts(x):
    ms = int(round(x * 1000)); h, ms = divmod(ms, 3600000); mi, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return '%02d:%02d:%02d,%03d' % (h, mi, s, ms)
ss = sorted(T['subs'], key=lambda s: s['t0']); blocks = []; i = 0
while i < len(ss):
    s = ss[i]
    if s['kind'] == 'tr' and i + 1 < len(ss) and ss[i + 1]['kind'] == 'ru':
        a, b = m[s['text']], m[ss[i + 1]['text']]
        blocks.append((s['t0'], ss[i + 1]['t0'] - .02, a)); blocks.append((ss[i + 1]['t0'], s['t1'], a + '\n' + b)); i += 2
    else:
        blocks.append((s['t0'], s['t1'], m[s['text']])); i += 1
with open(os.path.join(PROJ, 'subtitles_en.srt'), 'w', encoding='utf-8') as f:
    for n, (a, b, x) in enumerate(blocks, 1): f.write('%d\n%s --> %s\n%s\n\n' % (n, ts(a), ts(b), x))
if C.get('en_title'):
    open(os.path.join(PROJ, 'youtube_en.txt'), 'w', encoding='utf-8').write('TITLE (English):\n%s\n\nDESCRIPTION (English):\n%s\n' % (C['en_title'], C.get('en_desc', '')))
print('ok', len(blocks), 'blocks')
