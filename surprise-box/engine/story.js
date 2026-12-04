// Surprise Box — shared episode timeline (28 s, loops: the last frame matches the first).
export const DUR = 28;
export const T = {
  q: [0.15, 4.9], count: [5.0, 6.0, 7.0], silence: [8.0, 8.4], snap: 8.4, rise: [8.5, 10.5],
  name: [10.6, 12.8], card: [12.8, 22.6], out: [22.6, 24.6], slideIn: [22.8, 25.2], next: [23.6, 28],
};
export const SHOTS = [[0, 5, 'guess'], [5, 8.4, 'count'], [8.4, 10.6, 'reveal'], [10.6, 12.8, 'name'], [12.8, 22.6, 'card'], [22.6, 28, 'tease']];
export const shotAt = t => SHOTS.find(s => t >= s[0] && t < s[1]) || SHOTS[SHOTS.length - 1];
export const JOLTS = [0.25, 1.5, 2.7, 3.7, 4.3, 5.0, 6.0, 7.0];
export const JOLTS_NEXT = [25.4, 26.6, 27.5];
export const SFX = [
  { t: 0.2, type: 'sweep', d: 1.3, pan: [-.8, .8], v: .45 },
  ...JOLTS.map((t, i) => ({ t, type: 'rattle', v: .45 + i * .06 })),
  { t: 7.95, type: 'revwhoosh', d: .45, v: .7 },
  { t: 8.4, type: 'snap', v: 1.0 },
  { t: 8.45, type: 'slide', d: .7, v: .5 },
  { t: 9.05, type: 'tock', v: .45 },
  { t: 8.5, type: 'lift', d: 2.0, v: .35 },
  { t: 10.6, type: 'sweep', d: 1.3, pan: [-.6, .6], v: .3 },
  { t: 22.6, type: 'slide', d: 2.4, v: .55 },
  { t: 25.2, type: 'tock', v: .5 },
  ...JOLTS_NEXT.map((t, i) => ({ t, type: 'rattle', v: .5 + i * .08 })),
];
