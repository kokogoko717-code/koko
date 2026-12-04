// Surprise Box · What's inside #1 (pen cap) — timeline, 2 s grid. No music, no voice: ambience + glass foley only.
export const DUR = 36;
export const T = {
  sweep1: [0.4, 1.6], sweep2: [2.0, 3.2],
  hint: [4.0, 6.0],                 // backlight rises → silhouette through the frost
  q: [4.4, 10.9],                   // «Что внутри?»
  count: [8.0, 9.0, 10.0],          // 3 · 2 · 1
  silence: [11.0, 11.5],
  snap: 11.5, rise: [11.6, 13.8],
  name: [14.0, 16.4],               // «СИВАК»
  hadith: [16.4, 28.4],             // Arabic + Russian + source
  tease: 28.6, slideIn: [28.6, 30.6],
  end: 35.4,
};
export const SHOTS = [[0, 4, 'dark'], [4, 8, 'guess'], [8, 11.5, 'count'], [11.5, 14, 'reveal'], [14, 16.4, 'name'], [16.4, 28.6, 'hadith'], [28.6, 36, 'tease']];
export const shotAt = t => SHOTS.find(s => t >= s[0] && t < s[1]) || SHOTS[SHOTS.length - 1];
export const JOLTS = [1.0, 3.0, 5.0, 6.5, 7.0, 8.0, 9.0, 10.0];
export const SFX = [
  { t: 0.35, type: 'sweep', d: 1.3, pan: [-.8, .8], v: .45 },
  { t: 1.95, type: 'sweep', d: 1.3, pan: [.8, -.8], v: .45 },
  ...JOLTS.map((t, i) => ({ t, type: 'rattle', v: .4 + i * .07 })),
  { t: 11.0, type: 'revwhoosh', d: .5, v: .7 },
  { t: 11.5, type: 'snap', v: 1.0 },
  { t: 11.55, type: 'slide', d: .7, v: .5 },
  { t: 12.15, type: 'tock', v: .45 },
  { t: 11.6, type: 'lift', d: 2.2, v: .35 },
  { t: 14.0, type: 'sweep', d: 1.3, pan: [-.6, .6], v: .3 },
  { t: 28.6, type: 'slide', d: 2.0, v: .55 },
  { t: 30.6, type: 'tock', v: .5 },
  { t: 31.6, type: 'rattle', v: .5 }, { t: 33.0, type: 'rattle', v: .6 },
];
