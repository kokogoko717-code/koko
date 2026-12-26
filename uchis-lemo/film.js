// «Как научиться? Двойная награда» — Mid-century Cartoon, 1080×1920, 47 с. Хадис: Муслим 798 (арабский — ElevenLabs,
// проверка распознаванием 100 %). Люди без лиц, только обычные люди. Все времена — в T (по голосу, voice/words.json).
import { PAL, setClock, shape, plane, ink, rays, ellipse, rect, rrect, spline, xform, star, sparkle, text, fit, measure, dashed,
  paperFinish, kidney, boomerang, clamp, lerp, seg, ss, eo, eio, back, twos, TAU } from './engine/toon.js';
import { drawHand } from './engine/chars.js';
import { drawWoman, armHand } from './person.js';

const W = 1080, H = 1920;
export const T = {
  DUR: 47.0,
  S: [['hook', 0, 3.3], ['hadith', 3.3, 30.4], ['s1', 30.4, 34.4], ['s2', 34.4, 38.3], ['s3', 38.3, 41.8], ['end', 41.8, 47.0]],
  VO: [['hook', 0.3], ['ar', 3.5], ['hadith_f', 14.5], ['s1', 30.6], ['s2', 34.6], ['s3', 38.5], ['end', 42.0]],
  arLines: [[3.5, 7.9], [7.9, 11.4], [11.4, 14.2]],
  caps: [[14.5, 18.6, 'Пророк ﷺ сказал:'], [18.6, 24.0, '«Тот, кто хорошо читает Коран, будет с благородными и покорными писцами.'],
    [24.0, 30.3, 'А тот, кто читает Коран, запинаясь, и ему тяжело, — получит двойную награду»']],
  x2: 28.45,
};
const AR = ['الْمَاهِرُ بِالْقُرْآنِ مَعَ السَّفَرَةِ الْكِرَامِ الْبَرَرَةِ،', 'وَالَّذِي يَقْرَأُ الْقُرْآنَ وَيَتَتَعْتَعُ فِيهِ', 'وَهُوَ عَلَيْهِ شَاقٌّ لَهُ أَجْرَانِ'];
const STEPS = [
  { title: 'Одно дуа или аят в день', small: 'ШАГ 1 ИЗ 3', col: PAL.blue },
  { title: 'Слушай и повторяй вслух', small: 'ШАГ 2 ИЗ 3', col: PAL.avocado },
  { title: 'Учись чтению с учителем', small: 'ШАГ 3 ИЗ 3', col: PAL.pink },
];
const hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, k) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const tint = (c, k) => mix(c, '#FFFFFF', k), shade = (c, k) => mix(c, '#2B2420', k);
const pop = (t, t0, d = 0.28) => back(seg(t, t0, t0 + d), 1.9);
const sec = n => T.S.find(s => s[0] === n);
export const DUR = () => T.DUR;
const WOMAN = { dress: PAL.teal, dressD: PAL.tealD, scarf: PAL.coral, scarfD: PAL.coralD };
const TEACH = { dress: PAL.plum, dressD: '#4E334C', scarf: PAL.mustard, scarfD: PAL.mustardD };

const DECO = [PAL.coral, PAL.mustard, PAL.pink, PAL.blueL, PAL.avocadoL, PAL.white, PAL.tealL, PAL.coralL];
function bg(ctx, col, t = 0, seed = 1) {
  ctx.fillStyle = col; ctx.fillRect(0, 0, W, H);
  // широкая диагональная полоса второго тона
  plane(ctx, [[-100, 560 + Math.sin(t * 0.4) * 30], [W + 100, 300 + Math.sin(t * 0.4) * 30], [W + 100, 760], [-100, 1020]], tint(col, 0.18), { grain: 0.2 });
  // плывущие разноцветные фигуры середины века: почки, бумеранги, звёзды, кружки
  for (let i = 0; i < 12; i++) {
    const r = (k) => { const v = Math.sin((i + 1) * 91.7 * (k + 1) + seed * 13.1) * 43758.5; return v - Math.floor(v); };
    const x = (r(0) * (W + 200) - 100 + t * (14 + r(1) * 26) * (r(2) > 0.5 ? 1 : -1) + W * 3) % (W + 200) - 100;
    const y = 640 + r(3) * 700 + Math.sin(t * (0.6 + r(4)) + i) * 26, rot = t * (r(5) - 0.5) * 0.8 + i, sz = 26 + r(6) * 40;
    const c = DECO[(i + seed) % DECO.length], kind = i % 4;
    ctx.save(); ctx.globalAlpha = 0.8;
    if (kind === 0) shape(ctx, kidney(x, y, sz, rot), { fill: c, line: 0, grain: 0.2, off: [0, 0] });
    else if (kind === 1) shape(ctx, boomerang(x, y, sz, rot), { fill: c, line: 0, grain: 0.2, off: [0, 0] });
    else if (kind === 2) star(ctx, x, y, sz * 0.7, { n: 8, inner: 0.4, fill: c, rot, off: [0, 0] });
    else { shape(ctx, ellipse(x, y, sz * 0.45, sz * 0.45, 24), { fill: c, line: 0, grain: 0.2, off: [0, 0] }); }
    ctx.restore();
  }
}
function floor(ctx, col, y) { plane(ctx, rect(-40, y, W + 80, H - y + 40), shade(col, 0.16), { grain: 0.3 }); ink(ctx, [[40, y], [W - 40, y - 2]], 4, { breaks: 0.35, seed: 5, taper: true }); }

// подставка для Корана (рахля) с открытой книгой
function rahla(ctx, x, y, s = 1, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shape(ctx, [[-120, 0], [-40, -120], [-20, -110], [-90, 0]], { fill: PAL.brownL, line: 4, seed: 300, grain: 0.3 });
  shape(ctx, [[120, 0], [40, -120], [20, -110], [90, 0]], { fill: PAL.brown, line: 4, seed: 301, grain: 0.3 });
  // книга: две страницы, обложка
  shape(ctx, [[-150, -118], [0, -96], [150, -118], [150, -112], [0, -86], [-150, -112]], { fill: PAL.tealD, line: 3.5, seed: 302, grain: 0.2 });
  shape(ctx, [[-140, -230], [-6, -206], [-6, -100], [-140, -120]], { fill: PAL.white, line: 3.5, seed: 303, grain: 0.2 });
  shape(ctx, [[140, -230], [6, -206], [6, -100], [140, -120]], { fill: PAL.white, line: 3.5, seed: 304, grain: 0.2 });
  for (let i = 0; i < 5; i++) {
    const yy = -200 + i * 18; ink(ctx, [[-124, yy - 2], [-22, yy + 12]], 3, { seed: 310 + i, color: PAL.inkSoft, taper: true, breaks: 0.4 });
    ink(ctx, [[22, yy + 12], [124, yy - 2]], 3, { seed: 320 + i, color: PAL.inkSoft, taper: true, breaks: 0.4 });
  }
  if (o.hi != null) { const yy = -200 + o.hi * 18; ink(ctx, [[22, yy + 12], [22 + 102 * clamp(o.hiU ?? 1), yy + 12 - 14 * clamp(o.hiU ?? 1)]], 9, { seed: 330, color: PAL.mustard, alpha: 0.7, taper: false }); }
  ctx.restore();
}
function caption(ctx, t) {
  const c = T.caps.find(([a, b]) => t >= a && t < b); if (!c) return;
  const a = Math.min(ss(seg(t, c[0], c[0] + 0.16)), 1 - ss(seg(t, c[1] - 0.16, c[1])));
  const f = fit(ctx, c[2], '500 {px}px Jost', 50, 860, 3, 38);
  const lh = f.px * 1.22, h = 44 + f.lines.length * lh, w = 960, x = (W - w) / 2, y = 1500;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - a) * 12);
  shape(ctx, rrect(x, y, w, h, 16), { fill: PAL.paper, line: 3.4, seed: 901, grain: 0.15, breaks: 0.08, off: [6, 6] });
  star(ctx, x + 34, y + 36, 16, { n: 8, inner: 0.4, fill: PAL.coral, off: [0, 0], rot: t * 0.8 });
  star(ctx, x + w - 34, y + 36, 16, { n: 8, inner: 0.4, fill: PAL.coral, off: [0, 0], rot: -t * 0.8 });
  f.lines.forEach((l, i) => text(ctx, l, W / 2, y + 22 + f.px * 0.95 + i * lh, { font: f.font, fill: PAL.ink, align: 'center' }));
  ctx.restore();
}
function source(ctx, str, a = 1) { text(ctx, str, W / 2, 1860, { font: '600 30px Jost', fill: PAL.ink, align: 'center', track: 4, alpha: 0.75 * a }); }
function header(ctx, t, t0, st, i) {
  const k = eo(seg(twos(t), t0 + 0.05, t0 + 0.4)); if (k <= 0) return;
  ctx.save(); ctx.translate(-(1 - k) * 700, 0);
  shape(ctx, ellipse(120, 200, 66, 66, 40), { fill: PAL.ink, line: 0, seed: 700, off: [0, 0] });
  text(ctx, String(i + 1), 120, 228, { font: '800 80px Slab', fill: PAL.paper, align: 'center' });
  text(ctx, st.small, 214, 166, { font: '600 28px Jost', fill: PAL.ink, track: 6 });
  const f = fit(ctx, st.title, '800 {px}px Slab', 68, 800, 2, 46);
  f.lines.forEach((l, j) => text(ctx, l, 212, 236 + j * f.px * 1.1, { font: f.font, fill: PAL.ink, plate: PAL.white, off: [5, 5] }));
  ctx.restore();
}
function medallion(ctx, t, t0, x, y, label, col, r = 120) {
  const k = pop(t, t0, 0.26); if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate((1 - k) * 0.4);
  star(ctx, 0, 0, r * 1.25, { n: 16, inner: 0.84, fill: PAL.white, off: [0, 0] });
  shape(ctx, ellipse(0, 0, r, r, 64), { fill: col, line: 5, seed: 730, grain: 0.3 });
  text(ctx, label, 0, r * 0.36, { font: `800 ${Math.round(r * 0.95)}px Slab`, fill: PAL.ink, plate: PAL.white, off: [5, 5], align: 'center' });
  ctx.restore();
}
function iris(ctx, t, t0, cx, cy, draw) {   // переход через круг: новая сцена раскрывается из круга
  const k = eio(seg(t, t0, t0 + 0.45)); if (k >= 1) return draw(), true;
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, 30 + k * 2300, 0, TAU); ctx.clip(); draw(); ctx.restore();
  ink(ctx, ellipse(cx, cy, 30 + k * 2300, 30 + k * 2300, 90), 6, { closed: true, seed: 950, breaks: 0.2 });
  return false;
}

// ---------------------------------------------------------------- сцены
function sceneHook(ctx, t) {
  bg(ctx, PAL.mustard, t, 1);
  rays(ctx, W / 2, 1060, 30, 1500, tint(PAL.mustard, 0.35), { rot: t * 0.05, alpha: 0.55 });
  floor(ctx, PAL.mustard, 1380);
  // читающая: палец ведёт по строке и спотыкается (рука замирает, «?»)
  const u = twos(t), run = seg(u, 0.4, 1.4), stop = u > 1.4;
  const wob = stop ? Math.sin(u * 22) * 0.04 * Math.exp(-(u - 1.4) * 2) : 0;
  drawWoman(ctx, { x: 360 - (1 - eo(seg(t, 0, 0.5))) * 500, y: 1380, s: 1.25, col: WOMAN, armF: { a1: 0.5, a2: -0.25 + run * 0.18 + wob }, handF: 'point', armB: { a1: 1.9, a2: 1.6 } }, t);
  rahla(ctx, 700, 1380, 1.25, { hi: 2, hiU: run });
  const q = pop(t, 1.5);
  if (q > 0) { ctx.save(); ctx.translate(880, 1000); ctx.scale(q, q); shape(ctx, ellipse(0, 0, 60, 60, 40), { fill: PAL.white, line: 4, seed: 40 }); text(ctx, '?', 0, 30, { font: '800 86px Slab', fill: PAL.coral, align: 'center' }); ctx.restore(); }
  const k1 = seg(t, 0.15, 0.7);
  if (k1 > 0) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 80 + 940 * eo(k1), H); ctx.clip();
    text(ctx, 'Как научиться?', 80, 330, { font: '120px Oleo', fill: PAL.ink, plate: PAL.white, off: [7, 7], rot: -0.05, maxW: 900 }); ctx.restore(); }
  const k2 = back(seg(t, 0.5, 0.8));
  if (k2 > 0) { ctx.save(); ctx.translate(90, 470); ctx.scale(k2, k2);
    text(ctx, 'ЧИТАЕШЬ КОРАН', 0, 0, { font: '800 92px Slab', fill: PAL.ink, plate: PAL.coral, off: [6, 5], maxW: 900 });
    text(ctx, 'С ТРУДОМ?', 0, 110, { font: '800 92px Slab', fill: PAL.ink, plate: PAL.coral, off: [6, 5] }); ctx.restore(); }
}
function sceneHadith(ctx, t) {
  const s = sec('hadith'), u = t - s[1];
  bg(ctx, PAL.teal, t, 2);
  for (let i = 0; i < 9; i++) sparkle(ctx, 80 + (i * 137) % 920, 640 + (i * 211) % 520, 14 + (i % 3) * 8, { fill: tint(PAL.teal, 0.5), rot: t * 0.3 + i });
  floor(ctx, PAL.teal, 1380);
  if (t > T.x2) { const kb = eo(seg(t, T.x2, T.x2 + 0.6)); rays(ctx, 820, 900, 24, 200 + kb * 700, PAL.mustardL, { rot: t * 0.3, alpha: 0.45 * kb }); rays(ctx, 820, 900, 24, 160 + kb * 500, PAL.pink, { rot: -t * 0.3, alpha: 0.35 * kb, k: 0.5 }); }
  // карточка с арабским текстом (Амири), строка подсвечивается в такт чтению
  const kc = back(seg(u, 0.05, 0.4), 1.4);
  if (kc > 0) {
    ctx.save(); ctx.translate(W / 2, 330); ctx.scale(kc, kc); ctx.translate(-W / 2, -330);
    shape(ctx, rrect(60, 80, 960, 500, 26), { fill: PAL.paper, line: 4.5, seed: 500, grain: 0.15, breaks: 0.08 });
    text(ctx, 'ХАДИС · МУСЛИМ 798', W / 2, 140, { font: '600 30px Jost', fill: PAL.tealD, align: 'center', track: 6 });
    AR.forEach((l, i) => {
      const [a, b] = T.arLines[i], on = t >= a && t < b + 0.2, done = t >= b;
      ctx.save(); ctx.direction = 'rtl'; ctx.font = '62px Amiri'; ctx.textAlign = 'center';
      if (on) { ctx.fillStyle = tint(PAL.mustard, 0.3); const w = ctx.measureText(l).width; ctx.fillRect(W / 2 - w / 2 - 16, 200 + i * 120, w + 32, 96); }
      ctx.fillStyle = on || done ? PAL.ink : PAL.inkSoft; ctx.globalAlpha = on || done || t < a ? (t < a ? 0.45 : 1) : 1;
      ctx.fillText(l, W / 2, 270 + i * 120); ctx.restore();
    });
    ctx.restore();
  }
  // читающая у подставки (сидит), палец ведёт по строке
  const rd = seg(t, 3.5, 14.2), line = Math.min(4, Math.floor(rd * 5)), lu = (rd * 5) % 1;
  drawWoman(ctx, { x: 330, y: 1380, s: 1.2, sit: true, col: WOMAN, armF: { a1: 0.3, a2: -0.2 + lu * 0.16 }, handF: 'point', armB: { a1: 1.1, a2: 0.15 }, handB: 'flat' }, t);
  rahla(ctx, 690, 1380, 1.2, { hi: line, hiU: lu });
  // ×2 — двойная награда
  medallion(ctx, t, T.x2, 820, 900, '×2', PAL.mustard, 130);
  if (t > T.x2) for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + t * 0.6, k = pop(t, T.x2 + 0.1 + i * 0.04); sparkle(ctx, 820 + Math.cos(a) * 230, 900 + Math.sin(a) * 230, 30 * k, { fill: i % 2 ? PAL.coral : PAL.white }); }
  const kt = back(seg(t, T.x2 + 0.3, T.x2 + 0.6));
  if (kt > 0) { ctx.save(); ctx.translate(820, 1120); ctx.scale(kt, kt); text(ctx, 'ДВОЙНАЯ', 0, 0, { font: '800 64px Slab', fill: PAL.ink, plate: PAL.white, off: [5, 5], align: 'center' });
    text(ctx, 'НАГРАДА', 0, 70, { font: '800 64px Slab', fill: PAL.ink, plate: PAL.white, off: [5, 5], align: 'center' }); ctx.restore(); }
  caption(ctx, t);
}
function calendar(ctx, x, y, t, t0) {
  shape(ctx, rrect(x, y, 560, 520, 22), { fill: PAL.white, line: 4.5, seed: 600, grain: 0.15 });
  shape(ctx, rrect(x, y, 560, 100, 22), { fill: PAL.coral, line: 4.5, seed: 601, grain: 0.2 });
  text(ctx, 'КАЖДЫЙ ДЕНЬ', x + 280, y + 68, { font: '800 46px Slab', fill: PAL.white, align: 'center' });
  for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) {
    const cx = x + 50 + c * 77, cy = y + 160 + r * 92, d = r * 7 + c;
    ink(ctx, rrect(cx - 30, cy - 34, 60, 68, 8), 2.4, { closed: true, seed: 610 + d, color: PAL.inkSoft, breaks: 0.3 });
    const k = pop(t, t0 + 0.9 + d * 0.06, 0.2);
    if (d < 12 && k > 0) star(ctx, cx, cy, 22 * k, { n: 5, inner: 0.45, fill: d === 11 ? PAL.coral : PAL.mustard, off: [0, 0] });
  }
}
function sceneS1(ctx, t) {
  const s = sec('s1'); bg(ctx, PAL.blue, t, 3); floor(ctx, PAL.blue, 1500);
  for (let i = 0; i < 6; i++) sparkle(ctx, 100 + i * 170, 420 + (i % 2) * 60, 18, { fill: tint(PAL.blue, 0.5), rot: t * 0.4 + i });
  calendar(ctx, 420, 560, t, s[1]);
  // рука кладёт карточку «дуа» на сегодняшний день: замах → быстрое движение → отскок
  const u = t - s[1], a = seg(u, 0.4, 0.75), land = seg(u, 0.75, 0.95);
  const cx = lerp(300, 420 + 50 + 4 * 77, eo(a)), cy = lerp(1300, 560 + 160 + 92, eo(a)) - Math.sin(land * Math.PI) * 10;
  drawWoman(ctx, { x: 200, y: 1500, s: 1.15, col: WOMAN, armF: { a1: -0.4, a2: -0.6 + a * 0.4 }, handF: 'open', armB: { a1: 1.8, a2: 1.6 } }, t);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.1 * (1 - a));
  shape(ctx, rrect(-70, -46, 140, 92, 10), { fill: PAL.mustardL, line: 3.6, seed: 640 });
  text(ctx, 'дуа', 0, 14, { font: '700 40px Jost', fill: PAL.ink, align: 'center' }); ctx.restore();
  header(ctx, t, s[1], STEPS[0], 0);
  tag(ctx, t, s[1] + 1.4, '1 дуа или 1 аят — но каждый день', 540, 1180);
}
function tag(ctx, t, t0, str, x, y) {
  const k = pop(t, t0); if (k <= 0) return;
  const f = fit(ctx, str, '500 {px}px Jost', 40, 620, 2, 30);
  const w = Math.max(...f.lines.map(l => measure(ctx, l, f.font))) + 100, h = 34 + f.lines.length * f.px * 1.2, X = x - w / 2;
  ctx.save(); ctx.translate(x, y + h / 2); ctx.scale(k, k); ctx.translate(-x, -(y + h / 2));
  shape(ctx, rrect(X, y, w, h, 14), { fill: PAL.paper, line: 3.6, seed: 710, grain: 0.15, off: [6, 5] });
  star(ctx, X + 40, y + h / 2, 18, { n: 8, inner: 0.42, fill: PAL.coral, off: [0, 0], rot: t * 0.6 });
  f.lines.forEach((l, i) => text(ctx, l, X + 70, y + 17 + f.px * 0.92 + i * f.px * 1.2, { font: f.font, fill: PAL.ink }));
  ctx.restore();
}
function sceneS2(ctx, t) {
  const s = sec('s2'), u = t - s[1]; bg(ctx, PAL.avocado, t, 4); floor(ctx, PAL.avocado, 1500);
  // наушники + звуковые кольца от книги к уху; рука у «рта» — повторяет
  const P = { x: 420, y: 1500, s: 1.35, col: WOMAN, armF: { a1: -0.55, a2: -1.35 }, handF: 'open', armB: { a1: 0.9, a2: 0.2 }, handB: 'grip' };
  drawWoman(ctx, P, t);
  const hx0 = P.x, hy0 = P.y - 472 * P.s;
  shape(ctx, ellipse(hx0 - 74 * P.s, hy0, 22, 34, 20), { fill: PAL.ink, line: 0, off: [0, 0], seed: 801 });
  shape(ctx, ellipse(hx0 + 74 * P.s, hy0, 22, 34, 20), { fill: PAL.ink, line: 0, off: [0, 0], seed: 802 });
  ink(ctx, ellipse(hx0, hy0 - 20, 80 * P.s, 92 * P.s, 40, Math.PI * 1.05, Math.PI * 1.95), 10, { seed: 803, taper: false });
  for (let i = 0; i < 3; i++) {
    const ph = ((u * 1.3 + i / 3) % 1);
    ink(ctx, ellipse(hx0 + 150, hy0 + 20, 40 + ph * 160, 40 + ph * 160, 30, -0.7, 0.7), 6, { seed: 810 + i, alpha: 1 - ph, taper: false, color: PAL.white });
  }
  // счётчик повторов: 5 кругов загораются
  for (let i = 0; i < 5; i++) {
    const cx = 170 + i * 185, cy = 560, k = pop(t, s[1] + 1.2 + i * 0.4, 0.22);
    shape(ctx, ellipse(cx, cy, 62, 62, 40), { fill: PAL.white, line: 4, seed: 820 + i });
    if (k > 0) { ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); shape(ctx, ellipse(0, 0, 50, 50, 40), { fill: PAL.coral, line: 0, seed: 830 + i }); text(ctx, String(i + 1), 0, 22, { font: '800 60px Slab', fill: PAL.white, align: 'center' }); ctx.restore(); }
  }
  header(ctx, t, s[1], STEPS[1], 1);
  tag(ctx, t, s[1] + 0.9, 'Повтори вслух 5 раз', 540, 380);
}
function arch(ctx, x, y, w, h, col) {
  const pts = [[x - w / 2, y], [x - w / 2, y - h + w * 0.5], ...spline([[x - w / 2, y - h + w * 0.5], [x - w * 0.3, y - h + w * 0.08], [x, y - h - w * 0.12], [x + w * 0.3, y - h + w * 0.08], [x + w / 2, y - h + w * 0.5]], false, 10), [x + w / 2, y]];
  shape(ctx, pts, { fill: col, line: 5, seed: 860, grain: 0.3, breaks: 0.2 });
}
function sceneS3(ctx, t) {
  const s = sec('s3'), u = twos(t - s[1]); bg(ctx, PAL.pink, t, 5);
  arch(ctx, W / 2, 1460, 860, 880, tint(PAL.pink, 0.45));
  for (let i = 0; i < 3; i++) shape(ctx, ellipse(W / 2 - 220 + i * 220, 800, 26, 40, 20), { fill: PAL.white, line: 3, seed: 870 + i });   // окна-светильники
  floor(ctx, PAL.pink, 1460);
  // низкий столик с книгой между учительницей и ученицей; учительница показывает на строку
  const point = Math.sin(u * 4) > 0 ? 0.1 : 0;
  drawWoman(ctx, { x: 250, y: 1460, s: 1.05, sit: true, col: WOMAN, armF: { a1: 0.4, a2: 0.0 }, handF: 'flat', armB: { a1: 1.1, a2: 0.15 }, handB: 'flat' }, t);
  drawWoman(ctx, { x: 830, y: 1460, s: 1.05, dir: -1, sit: true, col: TEACH, armF: { a1: 0.2, a2: -0.3 + point }, handF: 'point', armB: { a1: 1.1, a2: 0.15 }, handB: 'flat' }, t);
  rahla(ctx, 540, 1460, 0.95, { hi: 1, hiU: seg(u, 0.5, 2.5) });
  header(ctx, t, s[1], STEPS[2], 2);
  tag(ctx, t, s[1] + 1.0, 'В мечети или на проверенных уроках', 540, 1560);
}
function sceneEnd(ctx, t) {
  const s = sec('end'), u = t - s[1]; bg(ctx, PAL.mustard, t, 6);
  rays(ctx, W / 2, 980, 30, 1600, tint(PAL.mustard, 0.35), { rot: t * 0.04, alpha: 0.5 });
  text(ctx, 'Понемногу,', W / 2, 330, { font: '120px Oleo', fill: PAL.ink, plate: PAL.white, off: [7, 7], align: 'center', rot: -0.04 });
  text(ctx, 'но каждый день', W / 2, 460, { font: '800 80px Slab', fill: PAL.ink, plate: PAL.coral, off: [6, 5], align: 'center' });
  const days = ['ПН', 'ВТ', 'СР', 'ЧТ', 'ПТ', 'СБ', 'ВС'];
  days.forEach((d, i) => {
    const cx = 120 + i * 140, cy = 640, k = pop(t, s[1] + 0.3 + i * 0.25, 0.22);
    shape(ctx, ellipse(cx, cy, 58, 58, 40), { fill: PAL.white, line: 4, seed: 900 + i });
    text(ctx, d, cx, cy + 100, { font: '600 34px Jost', fill: PAL.ink, align: 'center' });
    if (k > 0) { ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); ink(ctx, [[-26, 2], [-6, 24], [30, -24]], 12, { seed: 910 + i, color: PAL.tealD, taper: false }); ctx.restore(); }
  });
  drawWoman(ctx, { x: 540, y: 1430, s: 1.1, col: WOMAN, armF: { a1: -0.9, a2: -1.6 + Math.sin(t * 7) * 0.35 }, handF: 'open', armB: { a1: 1.8, a2: 1.6 } }, t);
  const kc = back(seg(u, 2.2, 2.55));
  if (kc > 0) { ctx.save(); ctx.translate(W / 2, 1590); ctx.scale(kc, kc);
    shape(ctx, rrect(-450, -70, 900, 140, 20), { fill: PAL.paper, line: 4, seed: 920, off: [6, 6] });
    text(ctx, 'С чего начнёшь? Напиши ↓', 0, 18, { font: '700 54px Jost', fill: PAL.ink, align: 'center' }); ctx.restore(); }
}
const SCENES = { hook: sceneHook, hadith: sceneHadith, s1: sceneS1, s2: sceneS2, s3: sceneS3, end: sceneEnd };
export function renderFilm(ctx, t) {
  setClock(t);
  const i = T.S.findIndex(s => t >= s[1] && t < s[2]), S = T.S[i < 0 ? T.S.length - 1 : i];
  const prev = T.S[(i < 0 ? T.S.length : i) - 1];
  const draw = () => SCENES[S[0]](ctx, Math.max(t, S[1] + 0.001));
  if (prev && t < S[1] + 0.45) { SCENES[prev[0]](ctx, S[1] - 0.001); iris(ctx, t, S[1], W / 2, 960, draw); }
  else draw();
  source(ctx, S[0] === 'hadith' || S[0] === 'end' ? 'МУСЛИМ 798 · ПУТЬ К РАЮ' : 'ПУТЬ К РАЮ');
  paperFinish(ctx, W, H, 1);
}
export function events() {
  const E = [];
  T.VO.forEach(([id, t]) => E.push({ t, type: 'vo', id }));
  T.S.slice(1).forEach(s => E.push({ t: s[1], type: 'iris' }));
  E.push({ t: T.x2, type: 'stamp' }); E.push({ t: 1.5, type: 'pop' });
  [0, 1, 2, 3, 4].forEach(i => E.push({ t: sec('s2')[1] + 1.2 + i * 0.4, type: 'tick', i }));
  [0, 1, 2, 3, 4, 5, 6].forEach(i => E.push({ t: sec('end')[1] + 0.3 + i * 0.25, type: 'tick', i }));
  E.push({ t: sec('s1')[1] + 0.75, type: 'place' });
  return E.sort((a, b) => a.t - b.t);
}
