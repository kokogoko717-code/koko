import React from 'react';
import {AbsoluteFill, Composition, Easing, OffthreadVideo, interpolate, registerRoot, staticFile, useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {CARDS, T0, N, AYAHS, SURA, NAME, SMALL, DOTS, END, Card} from './data';
loadFont({family: 'Amiri', url: staticFile('Amiri-Bold.ttf'), weight: '700'});
loadFont({family: 'Lora', url: staticFile('Lora.ttf'), weight: '400 700'});
const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const GOLD = '#F3CF86';
const ease = Easing.bezier(.16, 1, .3, 1);
const CardView: React.FC<{c: Card; t: number}> = ({c, t}) => {
  const i = interpolate(t, [c.from, c.from + .35], [0, 1], {...cl, easing: ease});
  const o = Math.min(i, interpolate(t, [c.to - .2, c.to], [1, 0], cl));
  if (o <= 0) return null;
  const n = c.w.map((x) => x[0]).join(' ').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').length;
  const size = n > 24 ? 92 : n > 17 ? 104 : 120;
  const ru = interpolate(t, [c.from + .25, c.from + .7], [0, 1], {...cl, easing: ease});
  return <div style={{position: 'absolute', left: 70, right: 70, top: 1185, height: 420, opacity: o, transform: `translateY(${(1 - i) * 26}px)`,
    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
    <div dir="rtl" style={{fontFamily: 'Amiri', fontWeight: 700, fontSize: size, lineHeight: 1.62, textAlign: 'center', textWrap: 'balance' as any}}>
      {c.w.map(([w, s], k) => {
        const p = interpolate(t, [s - .08, s + .22], [0, 1], cl);
        const m = (a: number, b: number) => Math.round(a + (b - a) * p);
        return <React.Fragment key={k}><span style={{color: `rgb(${m(235, 243)},${m(232, 207)},${m(226, 134)})`, opacity: .64 + .36 * p,
          textShadow: `0 3px 14px rgba(0,0,0,.85), 0 0 ${34 * p}px rgba(243,190,95,${.55 * p})`}}>{w}</span>{' '}</React.Fragment>;
      })}
    </div>
    <div style={{fontFamily: 'Lora', fontWeight: 600, fontSize: 46, lineHeight: 1.32, color: '#fff', textAlign: 'center', marginTop: 14, maxWidth: 860,
      textWrap: 'balance' as any, opacity: ru, textShadow: '0 2px 12px rgba(0,0,0,.9)'}}>
      {c.ru}{c.ref ? <span style={{color: GOLD, fontSize: 32, whiteSpace: 'nowrap'}}>{'\u00a0 '}{c.ref}</span> : null}
    </div>
  </div>;
};
const Film: React.FC = () => {
  const f = useCurrentFrame(); const t = f / 30 + T0;
  const cur = CARDS.filter((c) => t >= c.from).pop()?.ayah ?? 0;
  const head = interpolate(t, [.45, 1.1], [0, 1], {...cl, easing: ease});
  const small = interpolate(t, [SMALL, SMALL + 1], [0, 1], {...cl, easing: Easing.inOut(Easing.cubic)});
  const end = interpolate(t, [END, END + .6], [1, 0], cl);
  return <AbsoluteFill style={{background: '#000'}}>
    <AbsoluteFill style={{opacity: interpolate(t, [.45, .75], [.35, 1], cl) * end}}><OffthreadVideo src={staticFile('base2.mp4')} muted /></AbsoluteFill>
    <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(8,5,2,.62) 0%, rgba(8,5,2,0) 20%, rgba(8,5,2,0) 50%, rgba(8,5,2,.70) 68%, rgba(8,5,2,.88) 100%)'}} />
    {Array.from({length: 26}, (_, k) => {
      const r = (q: number) => (Math.sin((k + 1) * q) * 43758.5453) % 1; const a = Math.abs(r(12.9898)), b = Math.abs(r(78.233)), d = Math.abs(r(37.719));
      const y = 1920 - ((b * 1920 + t * (14 + 26 * d)) % 1920), x = a * 1080 + 26 * Math.sin(t * .5 + k);
      return <div key={k} style={{position: 'absolute', left: x, top: y, width: 3 + 5 * d, height: 3 + 5 * d, borderRadius: 9, background: '#FFD894', filter: `blur(${1 + 2 * a}px)`,
        opacity: (.12 + .3 * a) * (.6 + .4 * Math.sin(t * 1.3 + k * 2)) * end}} />;
    })}
    <div style={{position: 'absolute', top: 165, width: 1080, textAlign: 'center', opacity: head * end, transform: `translateY(${(1 - head) * -24}px) scale(${1 - .36 * small})`, transformOrigin: '540px 0'}}>
      <div style={{fontFamily: 'Lora', fontWeight: 600, fontSize: 40, letterSpacing: 9, color: GOLD, textShadow: '0 2px 10px rgba(0,0,0,.8)'}}>{SURA}</div>
      <div style={{fontFamily: 'Lora', fontWeight: 700, fontSize: 104, lineHeight: 1.16, color: '#fff', textShadow: '0 4px 22px rgba(0,0,0,.8)'}}>{NAME}</div>
      <div style={{height: 3, width: 420 * head, margin: '18px auto 0', background: `linear-gradient(90deg, transparent, ${GOLD}, transparent)`}} />
    </div>
    <div style={{position: 'absolute', top: 1140, width: 1080, display: 'flex', justifyContent: 'center', gap: 16, opacity: interpolate(t, [DOTS, DOTS + .5], [0, 1], cl) * end}}>
      {Array.from({length: AYAHS}, (_, q) => q + 1).map((k) => <div key={k} style={{width: cur === k ? 46 : 12, height: 12, borderRadius: 6, background: k <= cur ? GOLD : 'rgba(255,255,255,.35)', boxShadow: '0 1px 6px rgba(0,0,0,.6)'}} />)}
    </div>
    <AbsoluteFill style={{opacity: end}}>{CARDS.map((c, k) => <CardView key={k} c={c} t={t} />)}</AbsoluteFill>
  </AbsoluteFill>;
};
registerRoot(() => <Composition id="Film" component={Film} width={1080} height={1920} fps={30} durationInFrames={N} />);
