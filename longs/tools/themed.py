"""Тематическое длинное из отрывков Корана: python3 longs/tools/themed.py longs/<slug>
В content.json: "parts": [{"title": "Сура Нух", "ref": "71:1-28"}, ...] (+ intro, outro, scene, label, hook, src, vbitrate).
Пишет "items" (группы аятов: чтение аль-Афаси + перевод смыслов Кулиева на экране, без озвучки перевода)."""
import json, sys, os
QDIR = '/tmp/claude-0/qn/package/dist'
proj = sys.argv[1]; p = os.path.join(proj, 'content.json')
c = json.load(open(p, encoding='utf-8'))
q = json.load(open(os.path.join(QDIR, 'quran.json'))); r = json.load(open(os.path.join(QDIR, 'quran_ru.json')))
gw, gc = c.get('group_words', 22), c.get('group_chars', 300)
items = []
for part in c['parts']:
    s, a = part['ref'].split(':'); s = int(s); a0, a1 = (a.split('-') + [a])[:2]; a0, a1 = int(a0), int(a1)
    vs, rs = q[s - 1]['verses'], r[s - 1]['verses']
    cur = []
    def flush():
        b0, b1 = cur[0], cur[-1]
        items.append(dict(head='%s · %d:%s' % (part['title'], s, '%d–%d' % (b0, b1) if b1 > b0 else b0),
                          src=c['src'], quran='%d:%d-%d' % (s, b0, b1), times=1,
                          tr_text=' '.join('(%d:%d) %s' % (s, n, rs[n - 1]['translation']) for n in cur)))
    for n in range(a0, a1 + 1):
        w = sum(len(vs[k - 1]['text'].split()) for k in cur + [n]); ch = sum(len(rs[k - 1]['translation']) for k in cur + [n])
        if cur and (w > gw or ch > gc): flush(); cur = []
        cur.append(n)
    flush()
c['items'] = items
json.dump(c, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(items), 'групп')
