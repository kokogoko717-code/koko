"""subtitles_ru.srt from timeline.js SUBS plus the hook and the closing question."""
import os, re
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'timeline.js'), encoding='utf-8').read().split('export const SUBS')[1].split('];')[0]
rows = [(float(a), float(b), [x for x in xs if x]) for a, b, *xs in re.findall(r"\['s\d', ([\d.]+), ([\d.]+), '([^']*)'(?:, '([^']*)')?(?:, '([^']*)')?\]", src)]
rows = [(0.3, 4.7, ['Они думали, что поспали один день…', 'а прошло триста девять лет.'])] + rows[:4] + [(22.6, 31.0, ['[чтение аят 18:25 — Мишари аль-Афаси]'])] + rows[4:] + [(35.1, 39.5, ['А ты прочитаешь суру аль-Кахф в эту пятницу?'])]
ts = lambda x: '%02d:%02d:%02d,%03d' % (x // 3600, x % 3600 // 60, x % 60, round(x % 1 * 1000) % 1000)
with open(os.path.join(HERE, 'subtitles_ru.srt'), 'w', encoding='utf-8') as f:
    for i, (a, b, ls) in enumerate(rows, 1): f.write(f"{i}\n{ts(a)} --> {ts(b)}\n" + '\n'.join(ls) + "\n\n")
print('subtitles_ru.srt', len(rows))
