"""Субтитры и название/описание на других языках для шортса.
content.json: "i18n": {"en": {...}, "tr": {...}, "id": {...}}, где у каждого языка:
  hook, intro, translit, meaning, advice: [...], cta: [...], title, desc.
Пишет <PROJ>/subs/<lang>.srt и <PROJ>/subs/<lang>_youtube.txt. Тайминги — из timeline.json.
(Старый формат с полями en/tr_en/en_title обрабатывает srt_en.py.)"""
import os, sys, json
PROJ = os.environ.get('PROJ', sys.argv[1] if len(sys.argv) > 1 else os.getcwd())
C = json.load(open(os.path.join(PROJ, 'content.json'), encoding='utf-8'))
T = json.load(open(os.path.join(PROJ, 'timeline.json'), encoding='utf-8'))
P = C['page']; os.makedirs(os.path.join(PROJ, 'subs'), exist_ok=True)
def ts(x):
    ms = int(round(x * 1000)); h, ms = divmod(ms, 3600000); mi, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return '%02d:%02d:%02d,%03d' % (h, mi, s, ms)
for lang, L in C.get('i18n', {}).items():
    m = {C['hook']['sub']: L['hook'], C['intro']['sub']: L['intro'], P['ru']: L['meaning']}
    if P.get('tr'): m[P['tr']] = L.get('translit', P['tr'])
    for c, x in zip(C.get('advice', []), L.get('advice', [])): m[c['sub']] = x
    for c, x in zip(C['cta'], L.get('cta', [])): m[c['sub']] = x
    ss = sorted(T['subs'], key=lambda s: s['t0']); blocks = []; i = 0
    missing = [s['text'] for s in ss if s['text'] not in m]
    if missing: sys.exit('%s: нет перевода для %s' % (lang, missing))
    while i < len(ss):
        s = ss[i]
        if s['kind'] == 'tr' and i + 1 < len(ss) and ss[i + 1]['kind'] == 'ru':
            a, b = m[s['text']], m[ss[i + 1]['text']]
            blocks.append((s['t0'], ss[i + 1]['t0'] - .02, a)); blocks.append((ss[i + 1]['t0'], s['t1'], a + '\n' + b)); i += 2
        else:
            blocks.append((s['t0'], s['t1'], m[s['text']])); i += 1
    with open(os.path.join(PROJ, 'subs', lang + '.srt'), 'w', encoding='utf-8') as f:
        for n, (a, b, x) in enumerate(blocks, 1): f.write('%d\n%s --> %s\n%s\n\n' % (n, ts(a), ts(b), x))
    open(os.path.join(PROJ, 'subs', lang + '_youtube.txt'), 'w', encoding='utf-8').write('TITLE (%s):\n%s\n\nDESCRIPTION (%s):\n%s\n' % (lang, L['title'], lang, L['desc']))
    print(lang, 'ok', len(blocks))
