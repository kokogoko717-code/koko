"""Текст шортса из <PROJ>/content.json, в том же виде, что ждут timeline/film/tts."""
import os, json
PROJ = os.environ.get('PROJ', os.getcwd())
C = json.load(open(os.path.join(PROJ, 'content.json'), encoding='utf-8'))
PBUH_SAY = 'мир ему и благословение'
def _say(x): return x.get('say', x['sub']).replace(' ﷺ', ', ' + PBUH_SAY + ',')
HOOK = [dict(id='h1', sub=C['hook']['sub'], say=_say(C['hook']))]
SHORT_INTRO = dict(id='si', sub=C['intro']['sub'], say=_say(C['intro']))
P = C['page']
DUAS = [dict(n=1, pages=[dict(ar=P['ar'], ar_v=P.get('ar_v', P['ar']), tr=P['tr'], tr_say=P.get('tr_say', P['tr']), ru=P['ru'])])]
CTA = [dict(id='c%d' % (i + 1), sub=c['sub'], say=_say(c)) for i, c in enumerate(C['cta'])]
REPS = C.get('reps', 3)
SCENE = C.get('scene', 'meadow')
def clips():
    out = {c['id']: c['say'] for c in HOOK + CTA + [SHORT_INTRO]}
    out['d1_0_tr'] = DUAS[0]['pages'][0]['tr_say']; out['d1_0_ru'] = DUAS[0]['pages'][0]['ru']
    return out
