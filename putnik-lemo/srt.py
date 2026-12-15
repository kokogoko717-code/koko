"""subtitles_ru.srt from timeline.js SUBS (the same lines are burned into the picture)."""
import os, re
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'timeline.js'), encoding='utf-8').read().split('export const SUBS')[1].split('];')[0]
rows = re.findall(r"\['(s\d)', ([\d.]+), ([\d.]+), '([^']*)'(?:, '([^']*)')?\]", src)
rows = [('h', 0.3, 2.2, 'Ты думаешь, ты здесь навсегда?', '')] + [(a, float(b), float(c), d, e) for a, b, c, d, e in rows] + [('e', 30.3, 34.8, 'Куда ведёт твоя дорога?', '')]
ts = lambda x: '%02d:%02d:%02d,%03d' % (x // 3600, x % 3600 // 60, x % 60, round(x % 1 * 1000) % 1000)
with open(os.path.join(HERE, 'subtitles_ru.srt'), 'w', encoding='utf-8') as f:
    for i, (_, a, b, l1, l2) in enumerate(rows, 1): f.write(f"{i}\n{ts(a)} --> {ts(b)}\n{l1}{chr(10) + l2 if l2 else ''}\n\n")
print('subtitles_ru.srt', len(rows))
