"""Текст шортса из <PROJ>/content.json, в том же виде, что ждут timeline/film/tts."""
import os, json
PROJ = os.environ.get('PROJ', os.getcwd())
C = json.load(open(os.path.join(PROJ, 'content.json'), encoding='utf-8'))
PBUH_SAY = C.get('pbuh_say', 'мир ему и благословение')
def _say(x): return x.get('say', x['sub']).replace(' ﷺ', ', ' + PBUH_SAY + ',')
HOOK = [dict(id='h1', sub=C['hook']['sub'], say=_say(C['hook']))]
SHORT_INTRO = dict(id='si', sub=C['intro']['sub'], say=_say(C['intro']))
P = C['page']
DUAS = [dict(n=1, pages=[dict(ar=P['ar'], ar_v=P.get('ar_v', P['ar']), tr=P.get('tr'), tr_say=P.get('tr_say', P.get('tr')), ru=P['ru'], ru_say=P.get('ru_say', P['ru']))])]
ADVICE = [dict(id='a%d' % (i + 1), sub=c['sub'], say=_say(c)) for i, c in enumerate(C.get('advice', []))]
CTA = [dict(id='c%d' % (i + 1), sub=c['sub'], say=_say(c)) for i, c in enumerate(C['cta'])]
REPS = C.get('reps', 3)
# арабский голос: аят — чтение аль-Афаси (page.quran), дуа/хадис — арабский ElevenLabs (voice_ar: 'tts', по умолчанию; 'translit' — по-старому)
AR_VOICE = bool(P.get('quran')) or C.get('voice_ar', 'tts') == 'tts'
SCENE = C.get('scene', 'meadow')
def clips():
    out = {c['id']: c['say'] for c in HOOK + CTA + ADVICE + [SHORT_INTRO]}
    p = DUAS[0]['pages'][0]
    if p['tr'] or AR_VOICE: out['d1_0_tr'] = p['tr_say'] or ''
    out['d1_0_ru'] = p['ru_say'].replace(' ﷺ', ', ' + PBUH_SAY + ',')
    return out
