// «Дуа перед сном: Альхамдулиллях за еду, воду, достаток и дом» — Mid-century Cartoon, 1080×1920. Сахих Муслим 2715
// (датасет 6726, от Анаса). Арабский — ElevenLabs, проверка распознаванием 97 %. Люди без лиц, только обычные люди.
import { PAL, setClock, shape, plane, ink, rays, ellipse, rect, rrect, spline, xform, star, sparkle, text, fit, measure, dashed,
  paperFinish, kidney, boomerang, clamp, lerp, seg, ss, eo, eio, back, twos, TAU } from './engine/toon.js';
import { drawHand } from './engine/chars.js';
import { drawWoman, armHand } from './person.js';

const W = 1080, H = 1920;
export const T = {
  DUR: 38.2,
  S: [['hook', 0, 2.6], ['hadith', 2.6, 29.5], ['four', 29.5, 33.5], ['end', 33.5, 38.2]],
  VO: [['hook', 0.35], ['ar', 2.7], ['hadith', 11.9], ['four', 29.7], ['end', 33.7]],
  arLines: [[2.7, 5.0], [5.0, 7.7], [7.7, 11.6]],
  caps: [[11.9, 17.1, 'Ложась в постель, Пророк ﷺ говорил:'], [17.1, 23.9, '«Хвала Аллаху, Который накормил нас, напоил, дал нам достаточно и дал нам приют.'],
    [23.9, 29.3, 'Ведь сколько тех, у кого нет ни того, кто даст достаточно, ни того, кто даст приют!»']],
  ic: [19.0, 20.0, 21.4, 22.8],
  four: [29.7, 30.4, 31.6, 32.4],
};
const AR = ['الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا', 'وَسَقَانَا وَكَفَانَا وَآوَانَا،', 'فَكَمْ مِمَّنْ لَا كَافِيَ لَهُ وَلَا مُؤْوِيَ'];
const hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, k) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const tint = (c, k) => mix(c, '#FFFFFF', k), shade = (c, k) => mix(c, '#2B2420', k);
const pop = (t, t0, d = 0.28) => back(seg(t, t0, t0 + d), 1.9);
const sec = n => T.S.find(s => s[0] === n);
export const DUR = () => T.DUR;
const WOMAN = { dress: PAL.mustard, dressD: PAL.mustardD, scarf: PAL.pink, scarfD: PAL.pinkD };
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

function nightSky(ctx, col, t, seed) {
  bg(ctx, col, t, seed);
  for (let i = 0; i < 26; i++) { const x = (i * 263) % W, y = 60 + (i * 197) % 900, k = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7);
    sparkle(ctx, x, y, 8 + (i % 3) * 5 + k * 6, { fill: i % 4 ? PAL.white : PAL.mustardL, alpha: 0.5 + 0.5 * k }); }
}
function bed(ctx, x, y, w) {   // кровать: изголовье, матрас, одеяло с узором
  shape(ctx, rrect(x - 20, y - 260, 60, 300, 24), { fill: PAL.brownL, line: 4.5, seed: 701 });
  shape(ctx, rrect(x, y - 90, w, 110, 26), { fill: PAL.white, line: 4.5, seed: 702, grain: 0.2 });
  shape(ctx, rrect(x + w * 0.35, y - 110, w * 0.68, 130, 30), { fill: PAL.coral, line: 4.5, seed: 703, grain: 0.3 });
  for (let i = 0; i < 6; i++) sparkle(ctx, x + w * 0.42 + i * w * 0.1, y - 50 + (i % 2) * 30, 12, { fill: PAL.mustardL });
  shape(ctx, ellipse(x + 90, y - 110, 85, 40, 20), { fill: PAL.blueL, line: 4, seed: 704 });   // подушка
  shape(ctx, rrect(x, y + 20, 26, 70, 6), { fill: PAL.brown, line: 3.5, seed: 705 }); shape(ctx, rrect(x + w - 10, y + 20, 26, 70, 6), { fill: PAL.brown, line: 3.5, seed: 706 });
}
function icon(ctx, kind, x, y, r, col, k = 1) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  shape(ctx, ellipse(0, 0, r, r, 40), { fill: col, line: 4.5, seed: 710 + kind.length, off: [5, 5] });
  const q = r / 100;
  if (kind === 'food') { shape(ctx, ellipse(0, 18 * q, 62 * q, 22 * q, 24), { fill: PAL.white, line: 3.5, seed: 720 });
    shape(ctx, ellipse(-18 * q, 0, 22 * q, 18 * q, 16), { fill: PAL.coral, line: 3, seed: 721 }); shape(ctx, ellipse(16 * q, -4 * q, 20 * q, 20 * q, 16), { fill: PAL.avocado, line: 3, seed: 722 }); }
  else if (kind === 'drink') { shape(ctx, [[-30 * q, -40 * q], [30 * q, -40 * q], [22 * q, 44 * q], [-22 * q, 44 * q]], { fill: PAL.white, line: 3.5, seed: 723 });
    shape(ctx, [[-25 * q, -10 * q], [25 * q, -10 * q], [21 * q, 38 * q], [-21 * q, 38 * q]], { fill: PAL.blueL, line: 0, seed: 724 }); }
  else if (kind === 'enough') { shape(ctx, [[-50 * q, -6 * q], [50 * q, -6 * q], [36 * q, 44 * q], [-36 * q, 44 * q]], { fill: PAL.kraft, line: 3.5, seed: 725 });
    ink(ctx, [[-36 * q, -6 * q], [-20 * q, -50 * q], [20 * q, -50 * q], [36 * q, -6 * q]], 6, { seed: 726, taper: false });
    shape(ctx, ellipse(-14 * q, -14 * q, 16 * q, 16 * q, 12), { fill: PAL.coral, line: 3, seed: 727 }); shape(ctx, ellipse(16 * q, -16 * q, 15 * q, 15 * q, 12), { fill: PAL.mustardL, line: 3, seed: 728 }); }
  else { shape(ctx, [[-46 * q, -4 * q], [0, -50 * q], [46 * q, -4 * q], [46 * q, 44 * q], [-46 * q, 44 * q]], { fill: PAL.white, line: 3.5, seed: 729 });
    shape(ctx, rrect(-12 * q, 12 * q, 24 * q, 32 * q, 4), { fill: PAL.brownL, line: 3, seed: 730 }); shape(ctx, [[-56 * q, 0], [0, -60 * q], [56 * q, 0], [46 * q, 6 * q], [0, -46 * q], [-46 * q, 6 * q]], { fill: PAL.coral, line: 3.5, seed: 731 }); }
  ctx.restore();
}
const ICONS = [['food', PAL.coralL], ['drink', PAL.blue], ['enough', PAL.mustard], ['home', PAL.avocado]];
function sceneHook(ctx, t) {
  nightSky(ctx, PAL.plum, t, 1);
  crescent(ctx, 820, 640, 90, eo(seg(t, 0.05, 0.6)));
  floor(ctx, PAL.plum, 1500);
  bed(ctx, 150, 1490, 720);
  drawWoman(ctx, { x: 560, y: 1420, s: 1.05, sit: true, col: WOMAN, armF: { a1: 0.6, a2: -0.9 }, handF: 'open', armB: { a1: 0.9, a2: -0.6 }, handB: 'open' }, t);
  const k1 = seg(t, 0.1, 0.55);
  if (k1 > 0) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 80 + 940 * eo(k1), H); ctx.clip();
    text(ctx, 'Перед сном', 90, 300, { font: '124px Oleo', fill: PAL.ink, plate: PAL.white, off: [7, 7], rot: -0.05 }); ctx.restore(); }
  const k2 = back(seg(t, 0.4, 0.7));
  if (k2 > 0) { ctx.save(); ctx.translate(90, 440); ctx.scale(k2, k2);
    text(ctx, 'СКАЖИ', 0, 0, { font: '800 100px Slab', fill: PAL.ink, plate: PAL.mustard, off: [6, 5] });
    text(ctx, 'ЭТИ СЛОВА!', 0, 116, { font: '800 100px Slab', fill: PAL.ink, plate: PAL.mustard, off: [6, 5] }); ctx.restore(); }
}
function sceneHadith(ctx, t) {
  const s = sec('hadith'), u = t - s[1];
  nightSky(ctx, PAL.blueD, t, 2);
  crescent(ctx, 900, 760, 54, 1);
  floor(ctx, PAL.blueD, 1460);
  const kc = back(seg(u, 0.05, 0.4), 1.4);
  if (kc > 0) {
    ctx.save(); ctx.translate(W / 2, 300); ctx.scale(kc, kc); ctx.translate(-W / 2, -300);
    shape(ctx, rrect(60, 70, 960, 450, 26), { fill: PAL.paper, line: 4.5, seed: 500, grain: 0.15, breaks: 0.08 });
    text(ctx, 'ДУА ПЕРЕД СНОМ · МУСЛИМ 2715', W / 2, 130, { font: '600 30px Jost', fill: PAL.blueD, align: 'center', track: 5 });
    AR.forEach((l, i) => {
      const [a, b] = T.arLines[i], on = t >= a && t < b + 0.2, done = t >= b;
      ctx.save(); ctx.direction = 'rtl'; ctx.font = '62px Amiri'; ctx.textAlign = 'center';
      if (on) { ctx.fillStyle = tint(PAL.mustard, 0.3); const w = ctx.measureText(l).width; ctx.fillRect(W / 2 - w / 2 - 16, 180 + i * 108, w + 32, 94); }
      ctx.fillStyle = on || done ? PAL.ink : PAL.inkSoft; ctx.globalAlpha = t < a ? 0.45 : 1;
      ctx.fillText(l, W / 2, 248 + i * 108); ctx.restore();
    });
    ctx.restore();
  }
  bed(ctx, 120, 1450, 640);
  drawWoman(ctx, { x: 470, y: 1380, s: 0.95, sit: true, col: WOMAN, armF: { a1: 0.5 + Math.sin(t * 1.4) * 0.04, a2: -1.0 }, handF: 'open', armB: { a1: 0.8, a2: -0.7 }, handB: 'open', tilt: 0.05 }, t);
  // четыре блага загораются на своих словах
  ICONS.forEach(([kind, col], i) => { const k = back(seg(t, T.ic[i] - 0.1, T.ic[i] + 0.25), 1.6);
    const x = 170 + i * 247, y = 640;
    if (k <= 0) { ctx.save(); ctx.globalAlpha = 0.25; shape(ctx, ellipse(x, y, 90, 90, 40), { fill: PAL.white, line: 3, seed: 740 + i }); ctx.restore(); }
    else { icon(ctx, kind, x, y, 92, col, k); for (let j = 0; j < 4; j++) riser(ctx, x, y - 60, t, T.ic[i] + 0.2 + j * 0.7, 1.2, j % 2 ? PAL.white : PAL.mustardL, 560); } });
  caption(ctx, t);
}
const FOUR = ['ЕДА', 'ВОДА', 'ДОСТАТОК', 'ДОМ'];
function sceneFour(ctx, t) {
  bg(ctx, PAL.teal, t, 3);
  rays(ctx, W / 2, 1000, 28, 1600, tint(PAL.teal, 0.3), { rot: t * 0.05, alpha: 0.45 });
  text(ctx, 'Альхамдулиллях', W / 2, 260, { font: '112px Oleo', fill: PAL.ink, plate: PAL.white, off: [7, 7], align: 'center', rot: -0.04 });
  text(ctx, 'ЗА ЭТИ БЛАГА', W / 2, 390, { font: '800 80px Slab', fill: PAL.ink, plate: PAL.mustard, off: [6, 5], align: 'center' });
  ICONS.forEach(([kind, col], i) => { const k = back(seg(t, T.four[i] - 0.1, T.four[i] + 0.25), 1.6); if (k <= 0) return;
    const x = 290 + (i % 2) * 500, y = 700 + Math.floor(i / 2) * 520;
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    shape(ctx, rrect(-220, -200, 440, 440, 36), { fill: [PAL.pink, PAL.blueL, PAL.mustardL, PAL.avocadoL][i], line: 4.5, seed: 760 + i, off: [7, 7], grain: 0.3 });
    ctx.restore();
    icon(ctx, kind, x, y - 30, 120, col, k);
    if (k > 0.6) text(ctx, FOUR[i], x, y + 170, { font: '800 56px Slab', fill: PAL.ink, align: 'center' });
  });
}
function sceneEnd(ctx, t) {
  const s = sec('end'), u = t - s[1];
  nightSky(ctx, PAL.plum, t, 6);
  crescent(ctx, 820, 640, 90, 1);
  floor(ctx, PAL.plum, 1500);
  bed(ctx, 150, 1490, 720);
  drawWoman(ctx, { x: 560, y: 1420, s: 1.05, sit: true, col: WOMAN, armF: { a1: -0.9, a2: -1.6 + Math.sin(t * 7) * 0.35 }, handF: 'open', armB: { a1: 0.9, a2: -0.6 }, handB: 'open' }, t);
  text(ctx, 'Скажи сегодня', 90, 300, { font: '112px Oleo', fill: PAL.ink, plate: PAL.white, off: [7, 7], rot: -0.05 });
  text(ctx, 'ПЕРЕД СНОМ', 90, 440, { font: '800 100px Slab', fill: PAL.ink, plate: PAL.mustard, off: [6, 5] });
  for (let i = 0; i < 8; i++) riser(ctx, 300 + (i * 113) % 520, 1200, t, s[1] + 0.2 + i * 0.5, 1.4, i % 2 ? PAL.pink : PAL.white, 700);
  const kc = back(seg(u, 0.4, 0.75));
  if (kc > 0) { ctx.save(); ctx.translate(W / 2, 1640); ctx.scale(kc, kc);
    shape(ctx, rrect(-460, -70, 920, 140, 20), { fill: PAL.paper, line: 4, seed: 920, off: [6, 6] });
    text(ctx, 'Напиши: Альхамдулиллях ↓', 0, 18, { font: '700 54px Jost', fill: PAL.ink, align: 'center' }); ctx.restore(); }
}
const SCENES = { hook: sceneHook, hadith: sceneHadith, four: sceneFour, end: sceneEnd };
export function renderFilm(ctx, t) {
  setClock(t);
  const i = T.S.findIndex(s => t >= s[1] && t < s[2]), S = T.S[i < 0 ? T.S.length - 1 : i];
  const prev = T.S[(i < 0 ? T.S.length : i) - 1];
  const draw = () => SCENES[S[0]](ctx, Math.max(t, S[1] + 0.001));
  if (prev && t < S[1] + 0.45) { SCENES[prev[0]](ctx, S[1] - 0.001); iris(ctx, t, S[1], W / 2, 960, draw); }
  else draw();
  source(ctx, S[0] === 'hook' ? 'ПУТЬ К РАЮ' : 'САХИХ МУСЛИМ 2715 · ПУТЬ К РАЮ');
  paperFinish(ctx, W, H, 1);
}
export function events() {
  const E = [];
  T.VO.forEach(([id, t]) => E.push({ t, type: 'vo', id }));
  T.S.slice(1).forEach(s => E.push({ t: s[1], type: 'iris' }));
  T.ic.forEach((t, i) => E.push({ t, type: 'tick', i: i * 2 }));
  T.four.forEach((t, i) => E.push({ t, type: 'tick', i: i * 2 + 1 }));
  E.push({ t: 0.5, type: 'pop' }); E.push({ t: 34.2, type: 'stamp' });
  return E.sort((a, b) => a.t - b.t);
}
