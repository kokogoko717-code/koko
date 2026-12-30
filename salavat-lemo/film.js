// «Пятница: где бы ты ни был — твой салават доходит» — Mid-century Cartoon, 1080×1920. Хадис: Абу Дауд 2042 (сахих, аль-Албани;
// датасет 2043); арабский — ElevenLabs, проверка распознаванием 96 %. Люди без лиц, только обычные люди.
import { PAL, setClock, shape, plane, ink, rays, ellipse, rect, rrect, spline, xform, star, sparkle, text, fit, measure, dashed,
  paperFinish, kidney, boomerang, clamp, lerp, seg, ss, eo, eio, back, twos, TAU } from './engine/toon.js';
import { drawHand } from './engine/chars.js';
import { drawWoman, armHand } from './person.js';

const W = 1080, H = 1920;
export const T = {
  DUR: 43.0,
  S: [['hook', 0, 3.4], ['hadith', 3.4, 31.0], ['places', 31.0, 37.6], ['end', 37.6, 43.0]],
  VO: [['hook', 0.3], ['ar', 3.6], ['hadith', 14.6], ['places', 31.2], ['end', 37.8]],
  arLines: [[3.6, 5.7], [5.7, 8.6], [8.6, 11.8], [11.8, 14.4]],
  caps: [[14.6, 18.2, 'Пророк ﷺ сказал:'], [18.2, 24.1, '«Не превращайте свои дома в могилы и не превращайте мою могилу в место празднеств.'],
    [24.1, 30.8, 'Призывайте на меня благословение, ибо ваши благословения доходят до меня, где бы вы ни были»']],
  reach: 28.1,
};
const AR = ['لَا تَجْعَلُوا بُيُوتَكُمْ قُبُورًا،', 'وَلَا تَجْعَلُوا قَبْرِي عِيدًا،', 'وَصَلُّوا عَلَيَّ فَإِنَّ صَلَاتَكُمْ', 'تَبْلُغُنِي حَيْثُ كُنْتُمْ'];
const SAL = 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ';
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

// светящаяся звёздочка-салават, поднимается вверх, оставляя след
function riser(ctx, x0, y0, t, t0, dur = 1.6, col = PAL.mustardL, yTop = 120) {
  const u = seg(t, t0, t0 + dur); if (u <= 0 || u >= 1) return;
  const e = eo(u), x = x0 + Math.sin(u * 7) * 30, y = lerp(y0, yTop, e);
  for (let k = 1; k <= 6; k++) { const uu = Math.max(0, e - k * 0.04); sparkle(ctx, x0 + Math.sin((u - k * 0.04) * 7) * 30, lerp(y0, yTop, uu), 10 * (1 - k / 7), { fill: PAL.white, alpha: 0.7 * (1 - k / 7) }); }
  ctx.save(); ctx.globalAlpha = 0.35 * (1 - u * 0.5); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 46, 0, TAU); ctx.fill(); ctx.restore();
  star(ctx, x, y, 30, { n: 8, inner: 0.45, fill: col, rot: t * 2, off: [0, 0] });
}
function crescent(ctx, x, y, r, a = 1) {   // месяц и звезда наверху — «доходит»
  ctx.save(); ctx.globalAlpha *= a;
  ctx.beginPath(); ctx.rect(x - r * 3, y - r * 3, r * 6, r * 6); ctx.arc(x + r * 0.42, y - r * 0.18, r * 0.86, 0, TAU, true); ctx.clip('evenodd');
  ctx.fillStyle = PAL.mustardL; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.restore(); star(ctx, x + r * 0.55, y - r * 0.05, r * 0.32, { n: 5, inner: 0.45, fill: PAL.white, off: [0, 0], alpha: a });
}
function sceneHook(ctx, t) {
  bg(ctx, PAL.mustard, t, 1);
  rays(ctx, W / 2, 1060, 30, 1500, tint(PAL.mustard, 0.35), { rot: t * 0.05, alpha: 0.55 });
  floor(ctx, PAL.mustard, 1420);
  crescent(ctx, 860, 620, 70, eo(seg(t, 0.2, 0.8)));
  // героиня идёт по дороге, шаг с покачиванием
  const x = 260 + t * 70, bob = Math.abs(Math.sin(t * 6)) * 8;
  drawWoman(ctx, { x, y: 1420 - bob, s: 1.2, col: WOMAN, armF: { a1: 1.2 + Math.sin(t * 6) * 0.25, a2: 1.4 }, armB: { a1: 1.9 - Math.sin(t * 6) * 0.25, a2: 1.7 } }, t);
  riser(ctx, x + 40, 900, t, 0.9, 1.6, PAL.coralL, 640);
  riser(ctx, x + 10, 900, t, 1.9, 1.5, PAL.white, 640);
  const k1 = seg(t, 0.1, 0.6);
  if (k1 > 0) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 80 + 940 * eo(k1), H); ctx.clip();
    text(ctx, 'Где бы ты ни был', 80, 300, { font: '112px Oleo', fill: PAL.ink, plate: PAL.white, off: [7, 7], rot: -0.05, maxW: 920 }); ctx.restore(); }
  const k2 = back(seg(t, 0.45, 0.75));
  if (k2 > 0) { ctx.save(); ctx.translate(90, 440); ctx.scale(k2, k2);
    text(ctx, 'ТВОЙ САЛАВАТ', 0, 0, { font: '800 96px Slab', fill: PAL.ink, plate: PAL.coral, off: [6, 5], maxW: 900 });
    text(ctx, 'ДОХОДИТ!', 0, 112, { font: '800 96px Slab', fill: PAL.ink, plate: PAL.coral, off: [6, 5] }); ctx.restore(); }
}
function sceneHadith(ctx, t) {
  const s = sec('hadith'), u = t - s[1];
  bg(ctx, PAL.teal, t, 2);
  for (let i = 0; i < 9; i++) sparkle(ctx, 80 + (i * 137) % 920, 700 + (i * 211) % 480, 14 + (i % 3) * 8, { fill: tint(PAL.teal, 0.5), rot: t * 0.3 + i });
  floor(ctx, PAL.teal, 1400);
  if (t > T.reach) { const kb = eo(seg(t, T.reach, T.reach + 0.8)); rays(ctx, 800, 760, 24, 200 + kb * 800, PAL.mustardL, { rot: t * 0.3, alpha: 0.4 * kb }); rays(ctx, 800, 760, 24, 160 + kb * 500, PAL.pink, { rot: -t * 0.3, alpha: 0.3 * kb, k: 0.5 }); }
  const kc = back(seg(u, 0.05, 0.4), 1.4);
  if (kc > 0) {
    ctx.save(); ctx.translate(W / 2, 330); ctx.scale(kc, kc); ctx.translate(-W / 2, -330);
    shape(ctx, rrect(60, 70, 960, 560, 26), { fill: PAL.paper, line: 4.5, seed: 500, grain: 0.15, breaks: 0.08 });
    text(ctx, 'ХАДИС · АБУ ДАУД 2042', W / 2, 130, { font: '600 30px Jost', fill: PAL.tealD, align: 'center', track: 6 });
    AR.forEach((l, i) => {
      const [a, b] = T.arLines[i], on = t >= a && t < b + 0.2, done = t >= b;
      ctx.save(); ctx.direction = 'rtl'; ctx.font = '60px Amiri'; ctx.textAlign = 'center';
      if (on) { ctx.fillStyle = tint(PAL.mustard, 0.3); const w = ctx.measureText(l).width; ctx.fillRect(W / 2 - w / 2 - 16, 178 + i * 108, w + 32, 92); }
      ctx.fillStyle = on || done ? PAL.ink : PAL.inkSoft; ctx.globalAlpha = t < a ? 0.45 : 1;
      ctx.fillText(l, W / 2, 245 + i * 108); ctx.restore();
    });
    ctx.restore();
  }
  // сидит дома у окна, тихо говорит салават: звёздочки поднимаются к месяцу
  shape(ctx, rrect(640, 780, 300, 380, 150), { fill: PAL.blueD, line: 4.5, seed: 520, grain: 0.2 });
  crescent(ctx, 800, 900, 56, 1);
  ink(ctx, [[790, 780], [790, 1160]], 5, { seed: 521, taper: false }); ink(ctx, [[640, 990], [940, 990]], 5, { seed: 522, taper: false });
  drawWoman(ctx, { x: 360, y: 1400, s: 1.2, sit: true, col: WOMAN, armF: { a1: 0.9, a2: -0.2 + Math.sin(t * 1.5) * 0.06 }, handF: 'open', armB: { a1: 1.1, a2: 0.15 }, handB: 'flat', tilt: 0.06 }, t);
  for (let i = 0; i < 14; i++) riser(ctx, 420, 900, t, s[1] + 0.8 + i * 1.9, 1.8, i % 2 ? PAL.mustardL : PAL.coralL, 820);
  if (t > T.reach) for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + t * 0.6, k = pop(t, T.reach + 0.1 + i * 0.04); sparkle(ctx, 800 + Math.cos(a) * 210, 900 + Math.sin(a) * 210, 30 * k, { fill: i % 2 ? PAL.coral : PAL.white }); }
  const kt = back(seg(t, T.reach + 0.2, T.reach + 0.5));
  if (kt > 0) { ctx.save(); ctx.translate(790, 1270); ctx.scale(kt, kt); text(ctx, 'ДОХОДИТ!', 0, 0, { font: '800 72px Slab', fill: PAL.ink, plate: PAL.white, off: [5, 5], align: 'center' }); ctx.restore(); }
  caption(ctx, t);
}
const PLACES = [
  { t: 31.2, name: 'ДОМА', col: PAL.pink, kind: 'home' },
  { t: 32.0, name: 'В ДОРОГЕ', col: PAL.blue, kind: 'road' },
  { t: 32.9, name: 'НА РАБОТЕ', col: PAL.avocado, kind: 'work' },
];
function panel(ctx, t, p, i) {
  const k = back(seg(t, p.t - 0.1, p.t + 0.25), 1.5); if (k <= 0) return;
  const x = 70, y = 250 + i * 360, w = 940, h = 320;
  ctx.save(); ctx.translate(-(1 - k) * 1100 * (i % 2 ? -1 : 1), 0);
  shape(ctx, rrect(x, y, w, h, 28), { fill: p.col, line: 4.5, seed: 600 + i, grain: 0.3, off: [6, 6] });
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, 28); ctx.clip();
  if (p.kind === 'home') {
    shape(ctx, rrect(x + 600, y + 120, 180, 180, 90), { fill: PAL.blueD, line: 4, seed: 610 }); crescent(ctx, x + 690, y + 205, 38, 1);
  } else if (p.kind === 'road') {
    shape(ctx, [[x + 380, y + 320], [x + 560, y + 150], [x + 620, y + 150], [x + 940, y + 320]], { fill: PAL.blueL, line: 3.5, seed: 612 });
    shape(ctx, ellipse(x + 830, y + 190, 50, 60, 24), { fill: PAL.avocado, line: 3.5, seed: 613 }); ink(ctx, [[x + 830, y + 240], [x + 830, y + 310]], 10, { seed: 614, taper: false, color: PAL.brown });
  } else {
    shape(ctx, rrect(x + 430, y + 200, 420, 30, 8), { fill: PAL.brownL, line: 3.5, seed: 615 });
    shape(ctx, rrect(x + 560, y + 110, 170, 100, 10), { fill: PAL.ink, line: 3, seed: 616 }); shape(ctx, rrect(x + 572, y + 122, 146, 76, 6), { fill: PAL.tealL, line: 0, seed: 617 });
  }
  const bob = p.kind === 'road' ? Math.abs(Math.sin(t * 6)) * 6 : 0;
  drawWoman(ctx, { x: x + 190, y: y + 312 - bob, s: 0.44, col: WOMAN, armF: { a1: 0.6, a2: -0.6 }, handF: 'open' }, t);
  ctx.restore();
  text(ctx, p.name, x + w - 40, y + 80, { font: '800 56px Slab', fill: PAL.ink, plate: PAL.white, off: [4, 4], align: 'right' });
  for (let j = 0; j < 4; j++) riser(ctx, x + 230, y + 120, t, p.t + 0.3 + j * 0.9, 1.1, j % 2 ? PAL.white : PAL.mustardL, y - 40);
  ctx.restore();
}
function scenePlaces(ctx, t) {
  bg(ctx, PAL.coralL, t, 3);
  rays(ctx, W / 2, 0, 24, 1800, tint(PAL.coralL, 0.3), { rot: t * 0.03, alpha: 0.4 });
  crescent(ctx, W / 2, 140, 60, 1);
  PLACES.forEach((p, i) => panel(ctx, t, p, i));
  const k = back(seg(t, 33.8, 34.2));
  if (k > 0) { ctx.save(); ctx.translate(W / 2, 1450); ctx.scale(k, k); ctx.translate(-W / 2, -1450);
    shape(ctx, rrect(70, 1350, 940, 260, 26), { fill: PAL.paper, line: 4.5, seed: 640, off: [6, 6] });
    ctx.save(); ctx.direction = 'rtl'; ctx.font = '76px Amiri'; ctx.textAlign = 'center'; ctx.fillStyle = PAL.ink; ctx.fillText(SAL, W / 2, 1470); ctx.restore();
    text(ctx, 'Аллахумма салли ‘аля Мухаммад', W / 2, 1560, { font: '600 46px Jost', fill: PAL.tealD, align: 'center' });
    ctx.restore(); }
}
function sceneEnd(ctx, t) {
  const s = sec('end'), u = t - s[1]; bg(ctx, PAL.mustard, t, 6);
  rays(ctx, W / 2, 740, 30, 1600, tint(PAL.mustard, 0.35), { rot: t * 0.04, alpha: 0.5 });
  text(ctx, 'Наступает пятница', W / 2, 320, { font: '104px Oleo', fill: PAL.ink, plate: PAL.white, off: [7, 7], align: 'center', rot: -0.04, maxW: 960 });
  text(ctx, 'СКАЖИ САЛАВАТ', W / 2, 460, { font: '800 84px Slab', fill: PAL.ink, plate: PAL.coral, off: [6, 5], align: 'center' });
  text(ctx, 'МНОГО РАЗ', W / 2, 560, { font: '800 84px Slab', fill: PAL.ink, plate: PAL.coral, off: [6, 5], align: 'center' });
  // счётчик салавата растёт
  const n = Math.min(100, Math.floor(Math.pow(seg(u, 0.3, 3.6), 1.6) * 100));
  medallion(ctx, t, s[1] + 0.2, W / 2, 740, String(n), PAL.white, 130);
  for (let i = 0; i < 10; i++) riser(ctx, 300 + (i * 97) % 480, 1300, t, s[1] + 0.2 + i * 0.4, 1.4, i % 2 ? PAL.coralL : PAL.white, 700);
  drawWoman(ctx, { x: 540, y: 1470, s: 0.95, col: WOMAN, armF: { a1: -0.9, a2: -1.6 + Math.sin(t * 7) * 0.35 }, handF: 'open', armB: { a1: 1.8, a2: 1.6 } }, t);
  const kc = back(seg(u, 2.4, 2.75));
  if (kc > 0) { ctx.save(); ctx.translate(W / 2, 1590); ctx.scale(kc, kc);
    shape(ctx, rrect(-450, -70, 900, 140, 20), { fill: PAL.paper, line: 4, seed: 920, off: [6, 6] });
    text(ctx, 'Напиши салават ↓', 0, 18, { font: '700 58px Jost', fill: PAL.ink, align: 'center' }); ctx.restore(); }
}
const SCENES = { hook: sceneHook, hadith: sceneHadith, places: scenePlaces, end: sceneEnd };
export function renderFilm(ctx, t) {
  setClock(t);
  const i = T.S.findIndex(s => t >= s[1] && t < s[2]), S = T.S[i < 0 ? T.S.length - 1 : i];
  const prev = T.S[(i < 0 ? T.S.length : i) - 1];
  const draw = () => SCENES[S[0]](ctx, Math.max(t, S[1] + 0.001));
  if (prev && t < S[1] + 0.45) { SCENES[prev[0]](ctx, S[1] - 0.001); iris(ctx, t, S[1], W / 2, 960, draw); }
  else draw();
  source(ctx, S[0] === 'end' ? 'АБУ ДАУД 2042 · ПУТЬ К РАЮ' : S[0] === 'hadith' ? 'АБУ ДАУД 2042 · САХИХ' : 'ПУТЬ К РАЮ');
  paperFinish(ctx, W, H, 1);
}
export function events() {
  const E = [];
  T.VO.forEach(([id, t]) => E.push({ t, type: 'vo', id }));
  T.S.slice(1).forEach(s => E.push({ t: s[1], type: 'iris' }));
  E.push({ t: T.reach, type: 'stamp' });
  PLACES.forEach((p, i) => E.push({ t: p.t, type: 'tick', i: i * 2 }));
  E.push({ t: 33.8, type: 'pop' });
  [0, 1, 2, 3, 4, 5, 6].forEach(i => E.push({ t: sec('end')[1] + 0.3 + i * 0.45, type: 'tick', i }));
  return E.sort((a, b) => a.t - b.t);
}
