// «Картина Рая»: светлые пейзажи Рая маслом (Lemo-Opuscar Impasto). Каждая сцена — плоская иллюстрация с планами,
// которую paintRef превращает в мазки мастихина. Размеры сцены — в пикселях кадра × 1.12 (запас для камеры).
// Людей и лиц здесь нет; Пророка ﷺ, сахабов, ангелов не изображаем никогда.
import { Ref, paintRef, rnd, seedRng } from './plate.js';
import { KNIFE, BRUSH, DAB } from './impasto.js';
import { P, E, lin, rad, lerp, hash } from './common.js';

const sky = (R, WW, hz, stops) => R.fill(P([[0, 0], [WW, 0], [WW, hz + 30], [0, hz + 30]]), lin(0, 0, 0, hz, stops), { dir: -4, fallback: -4, group: 'sky', maxR: 42, jit: .06, detail: 2.2, aj: .3 });
const cloud = (R, x, y, w, h, col, und) => R.fill(c => { c.ellipse(x, y, w, h, 0, 0, 7); c.ellipse(x - w * .55, y + h * .3, w * .6, h * .7, 0, 0, 7); c.ellipse(x + w * .6, y + h * .3, w * .55, h * .65, 0, 0, 7); }, lin(0, y - h, 0, y + h, [[0, col], [.65, col], [1, und]]), { dir: -3, fallback: -3, group: 'sky', maxR: 26, detail: 1.5, aj: .3 });
const ridge = (WW, base, amp, n, seed) => { const pts = [[0, base + 400]]; for (let i = 0; i <= n; i++) { const x = WW * i / n; pts.push([x, base - amp * (.35 + .65 * Math.abs(Math.sin(i * 1.7 + seed) * Math.cos(i * .63 + seed * 2)))]); } pts.push([WW, base + 400]); return pts; };
function tree(R, x, y, s, k, fruit = ['#f0a83a', '#d9553c']) {   // y = ground at trunk foot, s = size
  R.fill(P([[x - 9 * s, y], [x - 5 * s, y - 120 * s], [x + 5 * s, y - 120 * s], [x + 9 * s, y]]), lin(x - 9 * s, 0, x + 9 * s, 0, [[0, '#6b4a2e'], [1, '#9a7048']]), { dir: 90, maxR: 5, group: 'trunk' + k });
  const g = 'crown' + k, cy = y - 150 * s;
  R.fill(c => { for (const [dx, dy, r] of [[0, 0, 78], [-62, 28, 56], [64, 26, 58], [-30, -46, 54], [34, -44, 56], [0, 44, 60]]) { c.moveTo(x + (dx + r) * s, cy + dy * s); c.arc(x + dx * s, cy + dy * s, r * s, 0, 7); } },
    rad(x - 30 * s, cy - 50 * s, 10 * s, 150 * s, [[0, '#a9d36a'], [.45, '#5f9e45'], [1, '#2f6a33']]), { dir: null, fallback: 30, group: g, maxR: 16, detail: 1.3 });
  for (let i = 0; i < 14; i++) { const a = hash(k * 31 + i) * 6.28, r = (25 + hash(k * 7 + i * 3) * 85) * s; R.fill(E(x + Math.cos(a) * r, cy + Math.sin(a) * r * .8 + 10 * s, 7 * s, 7 * s), fruit[i % fruit.length], { type: DAB, maxR: 4, group: 'fruit' + k + '_' + i, hgt: 1.4 }); }
}
function flowers(R, x0, x1, y0, y1, n, seed, cols = ['#f6a6bd', '#fff3e3', '#f7d256', '#e9799a', '#c9a3e8']) {
  for (let i = 0; i < n; i++) { const u = hash(seed + i * 1.3), v = hash(seed * 3 + i * 2.7), y = lerp(y0, y1, v * v), s = .35 + (y - y0) / (y1 - y0) * 1.2;
    R.fill(E(lerp(x0, x1, u), y, 7 * s, 5.5 * s), cols[i % cols.length], { type: DAB, maxR: 4, group: 'flw' + i, hgt: 1.3 }); }
}
function palace(R, x, y, s, k) {   // жемчужный дворец вдали: белые стены, купола, золото
  const W2 = 130 * s;
  R.fill(P([[x - W2, y], [x - W2, y - 70 * s], [x + W2, y - 70 * s], [x + W2, y]]), lin(0, y - 70 * s, 0, y, [[0, '#fff8ee'], [1, '#e8dccd']]), { dir: 90, maxR: 6, group: 'pal' + k });
  R.fill(c => { c.moveTo(x - 55 * s, y - 70 * s); c.quadraticCurveTo(x - 55 * s, y - 150 * s, x, y - 165 * s); c.quadraticCurveTo(x + 55 * s, y - 150 * s, x + 55 * s, y - 70 * s); c.closePath(); }, lin(x - 55 * s, 0, x + 55 * s, 0, [[0, '#fffaf0'], [.6, '#f4e7d2'], [1, '#d9c7ae']]), { dir: { radial: [x, y - 70 * s], off: 90 }, maxR: 6, group: 'dome' + k });
  for (const dx of [-W2 + 12 * s, W2 - 12 * s]) R.fill(P([[x + dx - 9 * s, y - 70 * s], [x + dx - 9 * s, y - 175 * s], [x + dx, y - 200 * s], [x + dx + 9 * s, y - 175 * s], [x + dx + 9 * s, y - 70 * s]]), '#f6ecdc', { dir: 90, maxR: 3, group: 'min' + k + dx });
  R.fill(E(x, y - 170 * s, 6 * s, 9 * s), '#f2c45a', { type: DAB, maxR: 3, group: 'gold' + k, hgt: 1.6 });
  for (let i = -2; i <= 2; i++) R.fill(c => { c.moveTo(x + i * 42 * s - 11 * s, y); c.lineTo(x + i * 42 * s - 11 * s, y - 34 * s); c.arc(x + i * 42 * s, y - 34 * s, 11 * s, Math.PI, 0); c.lineTo(x + i * 42 * s + 11 * s, y); c.closePath(); }, '#cdb79a', { dir: 90, maxR: 3, group: 'arch' + k + i });
}


function branches(R, WW, WH, k) {   // ветви с листьями и плодами, свисающие в кадр сверху по краям, и кусты цветов внизу
  for (const [sx, dir] of [[0, 1], [WW, -1]]) {
    const g = 'br' + k + dir; R.line(c => { c.moveTo(sx, WH * .02); c.quadraticCurveTo(sx + dir * WW * .18, WH * .05, sx + dir * WW * .3, WH * .12); }, '#6b4a2e', WW * .018, { dir: null, maxR: 5, group: g + 'w' });
    for (let i = 0; i < 26; i++) { const u = hash(k * 13 + i * 1.7 + dir), x = sx + dir * WW * (.02 + .3 * u), y = WH * (.02 + .1 * u) + (hash(i * 5.3 + k) - .4) * WH * .07, r = WW * (.025 + .02 * hash(i * 2.1));
      R.fill(E(x, y, r * 1.3, r * .75, dir * (.5 + hash(i) * .6)), lin(x - r, y - r, x + r, y + r, [[0, '#8cc65a'], [1, '#2f6e34']]), { dir: null, fallback: dir * 30, maxR: 7, group: g + 'l' + i }); }
    for (let i = 0; i < 7; i++) { const u = .25 + .7 * hash(k * 3 + i * 2.9 + dir), x = sx + dir * WW * .3 * u, y = WH * (.06 + .1 * u) + WW * .03;
      R.fill(E(x, y, WW * .013, WW * .015), i % 2 ? '#f2a93c' : '#e0543c', { type: DAB, maxR: 4, group: g + 'f' + i, hgt: 1.5 }); }
  }
  for (const [cx, n] of [[WW * .06, 0], [WW * .94, 1]]) for (let i = 0; i < 9; i++) { const x = cx + (hash(i * 3 + n * 9) - .5) * WW * .2, y = WH * (.93 + .07 * hash(i * 7 + n)), r = WW * (.04 + .03 * hash(i + n * 5));
    R.fill(E(x, y, r, r * .8), lin(x, y - r, x, y + r, [[0, '#6fae4c'], [1, '#2f6a33']]), { dir: null, fallback: 20, maxR: 9, group: 'bush' + n + i });
    for (let j = 0; j < 6; j++) R.fill(E(x + (hash(i * 9 + j) - .5) * r * 1.6, y + (hash(j * 4 + i) - .7) * r, WW * .012, WW * .01), ['#f6a6bd', '#fff3e3', '#f7d256'][j % 3], { type: DAB, maxR: 3, group: 'bf' + n + i + '_' + j, hgt: 1.4 }); }
}
function haze(R, WW, hz, h) { R.tint(P([[0, hz - h], [WW, hz - h], [WW, hz + h], [0, hz + h]]), lin(0, hz - h, 0, hz + h, [[0, 'rgba(255,246,228,0)'], [.5, 'rgba(255,246,228,.45)'], [1, 'rgba(255,246,228,0)']])); }
function grove(R, WW, y, n, s, k) { for (let i = 0; i < n; i++) tree(R, WW * (i + .5 + (hash(i * 3 + k) - .5) * .6) / n, y + hash(i * 7 + k) * 10 * s * 8, s * (.8 + .4 * hash(i + k)), k * 100 + i, i % 2 ? ['#f7c948', '#f4b0c0'] : ['#f0a83a', '#d9553c']); }

// 1) Река Рая на рассвете: долина, сады, плоды, цветы, дворец вдали
export function river(WW, WH) {
  const R = new Ref(WW, WH, 1), hz = WH * .42, c = R.ctx;
  sky(R, WW, hz, [[0, '#5b8fd2'], [.45, '#a6c8ea'], [.8, '#f8dcb2'], [1, '#fdeccc']]);
  cloud(R, WW * .25, hz * .3, WW * .16, hz * .05, '#fbf1e6', '#f3cfae'); cloud(R, WW * .78, hz * .2, WW * .2, hz * .055, '#f9eee3', '#f0c9a6'); cloud(R, WW * .55, hz * .55, WW * .12, hz * .035, '#fff4e6', '#f6cfa4');
  R.tint(E(WW * .6, hz - 20, WW * .3, WW * .3), rad(WW * .6, hz - 20, 10, WW * .32, [[0, 'rgba(255,250,228,.95)'], [.25, 'rgba(255,228,170,.5)'], [1, 'rgba(255,220,170,0)']]));
  R.fill(P(ridge(WW, hz + 6, WH * .07, 9, 1.2)), lin(0, hz - WH * .07, 0, hz, [[0, '#a7b6dc'], [1, '#d4d9ec']]), { dir: -10, maxR: 14, group: 'mtn', detail: 1.4 });
  R.fill(P(ridge(WW, hz + 30, WH * .04, 7, 4.1)), lin(0, hz - WH * .04, 0, hz + 30, [[0, '#93bf96'], [1, '#b9d8a8']]), { dir: -8, maxR: 14, group: 'hill' });
  grove(R, WW, hz + 50, 14, WW / 4200, 7); palace(R, WW * .28, hz + 34, WW / 1400, 1);
  R.fill(P([[0, hz + 25], [WW, hz + 25], [WW, WH], [0, WH]]), lin(0, hz, 0, WH, [[0, '#b7d98a'], [.25, '#8cc266'], [.6, '#5f9c48'], [1, '#3d7b37']]), { dir: 0, fallback: 0, group: 'ground', maxR: 28, aj: .35, jit: .08 });
  // река: из-под дворца, змейкой к нам
  const rv = []; for (let i = 0; i <= 24; i++) { const v = i / 24, y = lerp(hz + 30, WH + 40, v), w = lerp(WW * .012, WW * .36, v * v), x = WW * (.55 + .16 * Math.sin(v * 4.2 + .5) * v); rv.push([x - w, y, x + w]); }
  R.fill(c2 => { c2.moveTo(rv[0][0], rv[0][1]); rv.forEach(p => c2.lineTo(p[0], p[1])); for (let i = rv.length - 1; i >= 0; i--) c2.lineTo(rv[i][2], rv[i][1]); c2.closePath(); },
    lin(0, hz, 0, WH, [[0, '#fff3d6'], [.25, '#d6ecf3'], [.6, '#8ec3e0'], [1, '#5d9cc9']]), { dir: 0, fallback: 0, group: 'river', maxR: 14, aj: .2, detail: 1.2 });
  window.__river = rv;
  tree(R, WW * .1, WH * .78, WW / 820, 1); tree(R, WW * .9, WH * .74, WW / 900, 2, ['#f7c948', '#e9734a']); tree(R, WW * .2, WH * .62, WW / 1500, 3); tree(R, WW * .83, WH * .6, WW / 1600, 4, ['#f4b0c0', '#f7c948']);
  tree(R, WW * .44, WH * .5, WW / 2600, 5); tree(R, WW * .74, WH * .5, WW / 2800, 6);
  flowers(R, 0, WW * .38, WH * .62, WH, 120, 3); flowers(R, WW * .74, WW, WH * .6, WH, 110, 9);
  haze(R, WW, hz + 20, WH * .03); branches(R, WW, WH, 1);
  return { R, hz, river: rv };
}

// 2) Сады с фонтаном и бассейном перед жемчужным дворцом
export function garden(WW, WH) {
  const R = new Ref(WW, WH, 1), hz = WH * .44;
  sky(R, WW, hz, [[0, '#4f8bd6'], [.5, '#9cc6ee'], [.85, '#e9eef0'], [1, '#fbefd8']]);
  cloud(R, WW * .3, hz * .25, WW * .18, hz * .05, '#ffffff', '#e7eef6'); cloud(R, WW * .75, hz * .4, WW * .14, hz * .04, '#ffffff', '#f3e6d6');
  R.tint(E(WW * .5, hz * .2, WW * .4, WW * .4), rad(WW * .5, hz * .1, 10, WW * .45, [[0, 'rgba(255,252,236,.8)'], [1, 'rgba(255,240,210,0)']]));
  R.fill(P(ridge(WW, hz + 20, WH * .03, 8, 2.2)), lin(0, hz - WH * .03, 0, hz + 20, [[0, '#7fb07c'], [1, '#a8cf95']]), { dir: -8, maxR: 14, group: 'hill' });
  palace(R, WW * .5, hz + 40, WW / 520, 1);
  R.fill(P([[0, hz + 38], [WW, hz + 38], [WW, WH], [0, WH]]), lin(0, hz, 0, WH, [[0, '#9fcf78'], [.5, '#6aa84f'], [1, '#467f39']]), { dir: 0, fallback: 0, group: 'ground', maxR: 26, aj: .35 });
  // дорожка и длинный бассейн к дворцу
  const pool = [[WW * .47, hz + 45], [WW * .53, hz + 45], [WW * .66, WH * .92], [WW * .34, WH * .92]];
  R.fill(P([[WW * .45, hz + 42], [WW * .55, hz + 42], [WW * .74, WH], [WW * .26, WH]]), lin(0, hz, 0, WH, [[0, '#f3e6cf'], [1, '#e2c9a2']]), { dir: 90, maxR: 10, group: 'path' });
  R.fill(P(pool), lin(0, hz, 0, WH, [[0, '#e8f4f6'], [.4, '#9fd2e4'], [1, '#4f9cc8']]), { dir: 0, fallback: 0, group: 'pool', maxR: 12, aj: .2 });
  R.fill(E(WW * .5, WH * .72, WW * .05, WW * .016), '#f6efe2', { dir: 0, maxR: 5, group: 'fount' });
  window.__pool = pool;
  for (let i = 0; i < 5; i++) { const v = i / 4, y = lerp(hz + 80, WH * .95, v * v), s = lerp(.18, 1.1, v * v) * WW / 1000; tree(R, lerp(WW * .43, WW * .14, v * v), y, s, 10 + i, ['#f7c948', '#e9734a']); tree(R, lerp(WW * .57, WW * .86, v * v), y, s, 20 + i, ['#f4b0c0', '#f0a83a']); }
  flowers(R, 0, WW * .3, WH * .7, WH, 90, 5); flowers(R, WW * .7, WW, WH * .7, WH, 90, 11);
  haze(R, WW, hz + 30, WH * .03); branches(R, WW, WH, 2);
  return { R, hz, pool };
}

// 3) Водопад в бирюзовое озеро и радуга
export function falls(WW, WH) {
  const R = new Ref(WW, WH, 1), hz = WH * .36;
  sky(R, WW, hz, [[0, '#5a97d8'], [.6, '#b3d6f0'], [1, '#fbefd6']]);
  cloud(R, WW * .7, hz * .3, WW * .18, hz * .06, '#ffffff', '#f2e4d4');
  R.fill(P([[0, hz + 200], [0, hz * .55], [WW * .18, hz * .4], [WW * .36, hz * .62], [WW * .4, WH * .55], [0, WH * .6]]), lin(0, hz * .4, WW * .4, WH * .5, [[0, '#6f8f6a'], [1, '#3f6b47']]), { dir: 70, maxR: 18, group: 'cliffL' });
  R.fill(P([[WW, hz + 200], [WW, hz * .5], [WW * .82, hz * .42], [WW * .62, hz * .66], [WW * .58, WH * .55], [WW, WH * .6]]), lin(WW, hz * .4, WW * .6, WH * .5, [[0, '#6f8f6a'], [1, '#3f6b47']]), { dir: 110, maxR: 18, group: 'cliffR' });
  R.fill(P([[WW * .4, hz * .62], [WW * .6, hz * .66], [WW * .58, WH * .58], [WW * .4, WH * .58]]), lin(0, hz * .6, 0, WH * .58, [[0, '#f8fdff'], [.5, '#d7eef6'], [1, '#ffffff']]), { dir: 90, fallback: 90, group: 'fall', maxR: 8, type: BRUSH, aj: .1 });
  R.fill(P([[0, WH * .56], [WW, WH * .56], [WW, WH], [0, WH]]), lin(0, WH * .56, 0, WH, [[0, '#bfeef0'], [.3, '#5cc6cf'], [1, '#2a8fa6']]), { dir: 0, fallback: 0, group: 'lake', maxR: 16, aj: .2 });
  R.tint(E(WW * .5, WH * .58, WW * .3, WH * .04), rad(WW * .5, WH * .58, 5, WW * .3, [[0, 'rgba(255,255,255,.9)'], [1, 'rgba(255,255,255,0)']]));
  // радуга в брызгах
  ['#f4a3a3', '#f6cf8a', '#f3f0a0', '#a9e0a8', '#9cc8ef', '#c6a9e8'].forEach((col, i) => R.line(c => c.arc(WW * .5, WH * .6, WW * (.32 - i * .012), Math.PI * 1.12, Math.PI * 1.88), col, WW * .011, { dir: null, maxR: 4, group: 'rain' + i, alpha: .55, cap: 'butt' }));
  tree(R, WW * .1, WH * .9, WW / 700, 31); tree(R, WW * .92, WH * .88, WW / 760, 32, ['#f7c948', '#e9734a']);
  flowers(R, 0, WW * .25, WH * .85, WH, 50, 13); flowers(R, WW * .8, WW, WH * .85, WH, 50, 17);
  branches(R, WW, WH, 3);
  return { R, hz, lake: WH * .56 };
}

// 4) Закат над озером Рая: золотой свет, острова-сады, дворец на берегу
export function sunset(WW, WH) {
  const R = new Ref(WW, WH, 1), hz = WH * .5;
  sky(R, WW, hz, [[0, '#4e6fb8'], [.35, '#9d93c8'], [.62, '#f2a98a'], [.85, '#f9cf86'], [1, '#fde6b0']]);
  cloud(R, WW * .22, hz * .35, WW * .2, hz * .045, '#b59cc8', '#f6b48c'); cloud(R, WW * .72, hz * .25, WW * .22, hz * .05, '#a996c6', '#f3ad86'); cloud(R, WW * .6, hz * .62, WW * .14, hz * .03, '#e7b3a6', '#fbd39a');
  R.tint(E(WW * .5, hz, WW * .35, WW * .35), rad(WW * .5, hz - 10, 8, WW * .38, [[0, 'rgba(255,250,220,1)'], [.15, 'rgba(255,224,150,.7)'], [1, 'rgba(255,200,140,0)']]));
  R.fill(E(WW * .5, hz - 6, WW * .05, WW * .05), '#fff6d8', { type: DAB, group: 'sun', maxR: 6, hgt: .6 });
  R.fill(P(ridge(WW, hz + 4, WH * .035, 9, 3.3)), lin(0, hz - WH * .035, 0, hz, [[0, '#8f7fae'], [1, '#c39ab0']]), { dir: -6, maxR: 12, group: 'mtn' });
  palace(R, WW * .78, hz + 10, WW / 1700, 2);
  R.fill(P([[0, hz + 2], [WW, hz + 2], [WW, WH], [0, WH]]), lin(0, hz, 0, WH, [[0, '#fbd9a0'], [.2, '#e7a98e'], [.55, '#8d86b8'], [1, '#4f5f9e']]), { dir: 0, fallback: 0, group: 'lake', maxR: 18, aj: .15 });
  R.tint(P([[WW * .47, hz], [WW * .53, hz], [WW * .62, WH], [WW * .38, WH]]), lin(0, hz, 0, WH, [[0, 'rgba(255,240,190,.95)'], [1, 'rgba(255,200,140,.25)']]));
  R.fill(P([[0, WH * .8], [WW * .35, WH * .86], [WW * .3, WH], [0, WH]]), lin(0, WH * .8, 0, WH, [[0, '#4f7d4a'], [1, '#2f5a36']]), { dir: 0, maxR: 16, group: 'shoreL' });
  tree(R, WW * .1, WH * .86, WW / 760, 41, ['#f7c948', '#f4b0c0']);
  flowers(R, 0, WW * .28, WH * .88, WH, 50, 19);
  haze(R, WW, hz, WH * .02); branches(R, WW, WH, 4);
  return { R, hz, lake: hz };
}

export const SCENES = { river, garden, falls, sunset };
export function build(name, WW, WH, seed = 1) {
  seedRng(seed); const s = SCENES[name](WW, WH);
  const strokes = paintRef(s.R, { R: [40, 20, 10, 5, 2.6], T: 14, seed });
  return { ...s, strokes };
}
