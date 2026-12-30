// Салават бакчасы: аэрограф фон (бир жолу тартылат) + cel-гүлдөр + жарык. Он салават — он гүл.
import { emblem, RING } from './logo.js';
const W = 1080, H = 1920, TAU = Math.PI * 2;
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t, sg = (t, a, b) => cl((t - a) / (b - a)), ss = t => { t = cl(t); return t * t * (3 - 2 * t); }, eo = t => 1 - Math.pow(1 - cl(t), 3), back = t => { t = cl(t) - 1; return 1 + t * t * (2.7 * t + 1.7); };
const hs = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let TL, L, N, LOGO, DUR, g, P = {}, GLOW;
const PX = 160, PW = W + PX * 2;                       // фондун четки запасы

function cloud(c, x, y, s, seed) {                     // топ булут: асты сирень, үстү ак
  for (const [dy, col, bl, k] of [[26, 'rgba(150,170,225,.75)', 16, 1], [8, 'rgba(255,214,214,.9)', 10, .97], [-8, '#ffffff', 7, .88]]) { c.save(); c.filter = `blur(${bl * s}px)`; c.fillStyle = col; c.beginPath();
    for (let i = 0; i < 15; i++) { const u = i / 14 * 2 - 1, r = (34 + 62 * (1 - u * u) * (.6 + .6 * hs(seed + i))) * s * k; c.moveTo(x + u * 230 * s + r, y); c.arc(x + u * 230 * s, y + dy * s - r * .55, r, 0, TAU); } c.fill(); c.restore(); } }
function crown(c, x, y, r, pal, seed, dots) {           // дарак: үч катуу тон + гүлдөр
  [[pal[0], 0, 0, 1], [pal[1], -.1, -.12, .84], [pal[2], -.22, -.27, .58]].forEach(([col, ox, oy, k], q) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 13; i++) { const a = i / 13 * TAU, rr = r * k * (.4 + .12 * hs(seed + i * 3 + q)); const X = x + ox * r + Math.cos(a) * r * k * .62, Y = y + oy * r + Math.sin(a) * r * k * .5; c.moveTo(X + rr, Y); c.arc(X, Y, rr, 0, TAU); } c.rect(x + ox * r - r * k * .5, y + oy * r - r * k * .4, r * k, r * k * .8); c.fill(); });
  for (let i = 0; i < r * .5; i++) { const a = hs(seed + i * 7) * TAU, d = Math.sqrt(hs(seed + i * 11)) * r * .88; c.fillStyle = dots[i % dots.length]; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * .82, 2.5 + hs(i + seed) * r * .035, 0, TAU); c.fill(); } }
function trunk(c, x, y, h, w) { c.fillStyle = '#8a5a44'; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w * .4, y - h * .5, x - w * .5, y - h); c.lineTo(x + w * .5, y - h); c.quadraticCurveTo(x + w * .4, y - h * .5, x + w, y); c.fill(); c.fillStyle = '#6b4038'; c.beginPath(); c.moveTo(x + w * .1, y); c.lineTo(x + w * .15, y - h); c.lineTo(x + w * .5, y - h); c.quadraticCurveTo(x + w * .4, y - h * .5, x + w, y); c.fill(); }
const riverX = v => 540 + Math.sin(v * 4.2 + .4) * lerp(20, 150, v), riverW = v => lerp(34, 250, v * v);   // v: 0 алыс … 1 жакын
function paint() {
  const mk = (h, fn) => { const c = cv(PW, h), x = c.getContext('2d'); x.translate(PX, 0); fn(x); return c; };
  P.sky = mk(2100, c => { const q = c.createLinearGradient(0, 0, 0, 1700); [[0, '#2f8fdc'], [.35, '#62bdf0'], [.62, '#a9e0f2'], [.82, '#ffe3c4'], [1, '#ffd1a8']].forEach(s => q.addColorStop(...s)); c.fillStyle = q; c.fillRect(-PX, 0, PW, 2100);
    const s = c.createRadialGradient(820, 760, 20, 820, 760, 760); s.addColorStop(0, 'rgba(255,250,215,1)'); s.addColorStop(.1, 'rgba(255,240,180,.75)'); s.addColorStop(1, 'rgba(255,220,160,0)'); c.fillStyle = s; c.fillRect(-PX, 0, PW, 2100);
    [[180, 330, 1.25, 1], [930, 250, .9, 5], [640, 560, .7, 9], [120, 800, .9, 14], [1010, 1010, 1.05, 20], [330, 1180, 1.1, 25], [760, 1330, 1.2, 31], [60, 1390, 1.1, 37]].forEach(a => cloud(c, ...a)); });
  P.far = mk(H, c => { const hill = (base, amp, col, col2, sd) => { const q = c.createLinearGradient(0, base - amp, 0, base + 300); q.addColorStop(0, col); q.addColorStop(1, col2); c.fillStyle = q; c.beginPath(); c.moveTo(-PX, H); for (let x = -PX; x <= W + PX; x += 12) c.lineTo(x, base - amp * (.5 + .32 * Math.sin(x / 150 + sd) + .2 * Math.sin(x / 61 + sd * 2))); c.lineTo(W + PX, H); c.fill(); };
    hill(1010, 210, '#8fc4e6', '#cfe9ea', .6); hill(1070, 170, '#79c2c4', '#b9e6c8', 2.4);
    // аскалар жана шаркыратма орду
    for (const d of [-1, 1]) { c.fillStyle = '#7fb49a'; c.beginPath(); c.moveTo(540 + d * 52, 1150); c.lineTo(540 + d * 46, 960); c.bezierCurveTo(540 + d * 90, 905, 540 + d * 210, 930, 540 + d * 300, 1010); c.lineTo(540 + d * 420, 1150); c.fill(); c.fillStyle = '#5f9a8c'; c.beginPath(); c.moveTo(540 + d * 52, 1150); c.lineTo(540 + d * 46, 975); c.lineTo(540 + d * 92, 1010); c.lineTo(540 + d * 120, 1150); c.fill(); }
    c.fillStyle = '#dff6ff'; c.fillRect(490, 958, 100, 200); });
  P.mid = mk(H, c => { const q = c.createLinearGradient(0, 1120, 0, H); [[0, '#a5e07a'], [.35, '#6fca62'], [1, '#2f9a54']].forEach(s => q.addColorStop(...s)); c.fillStyle = q; c.beginPath(); c.moveTo(-PX, H); for (let x = -PX; x <= W + PX; x += 12) c.lineTo(x, 1135 - 26 * Math.sin(x / 190 + 1)); c.lineTo(W + PX, H); c.fill();
    // дарыя
    const side = d => { const a = []; for (let i = 0; i <= 40; i++) { const v = i / 40; a.push([riverX(v) + d * riverW(v), lerp(1128, 1930, v)]); } return a; };
    for (const [ex, col] of [[16, '#e9d9a0'], [0, '#3fb3d8']]) { c.fillStyle = col; c.beginPath(); side(-1).forEach(([x, y], i) => c.lineTo(x - ex * i / 30, y)); side(1).reverse().forEach(([x, y], i) => c.lineTo(x + ex * (40 - i) / 30, y)); c.fill(); }
    c.fillStyle = 'rgba(150,232,244,.75)'; c.beginPath(); side(-.55).forEach(p => c.lineTo(...p)); side(.35).reverse().forEach(p => c.lineTo(...p)); c.fill();
    // бактар
    const pk = ['#d8629a', '#f48bb8', '#ffc0d8'], gr = ['#2c8a58', '#4db566', '#8edb78'], wh = ['#b7a6dc', '#e6dbfa', '#ffffff'], or = ['#2f8f50', '#58b858', '#a2dc6c'];
    [[90, 1165, 105, pk, 3], [265, 1140, 74, gr, 8], [830, 1140, 78, wh, 12], [985, 1170, 112, gr, 17], [-60, 1200, 120, or, 22], [1130, 1200, 110, pk, 27]].forEach(([x, y, r, p, s]) => { trunk(c, x, y + r * .55, r * 1.1, r * .13); crown(c, x, y - r * .95, r, p, s, p === gr ? ['#ffd34e', '#ff8a4c', '#fff'] : p === or ? ['#ff9a3d', '#ffb84d'] : ['#fff', '#ffe08a']); });
    // талаа гүлдөрү
    for (let i = 0; i < 620; i++) { const v = Math.pow(hs(i * 3.1), .8), y = lerp(1160, 1915, v), x = -PX + hs(i * 7.7) * PW, u = sg(y, 1128, 1930); if (Math.abs(x - riverX(u)) < riverW(u) + 20 + 20 * u) continue; const r = lerp(2.2, 8, v); c.fillStyle = 'rgba(25,110,60,.4)'; c.fillRect(x - 1, y, 2, r * 3); c.fillStyle = ['#fff', '#ffd84f', '#ff86ad', '#b996ff', '#ff9c57'][i % 5]; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; c.beginPath(); c.arc(x + Math.cos(a) * r * .7, y + Math.sin(a) * r * .55, r * .5, 0, TAU); c.fill(); } c.fillStyle = '#fff3a8'; c.beginPath(); c.arc(x, y, r * .35, 0, TAU); c.fill(); } });
  P.fg = mk(H, c => { for (let i = 0; i < 260; i++) { const x = -PX + i / 260 * PW, h = 90 + hs(i * 5) * 130 * (.5 + Math.abs(x - 540) / 700), b = (hs(i * 9) - .5) * 70; c.fillStyle = ['#157046', '#1f8650', '#0f5f40', '#2d9a58'][i % 4]; c.beginPath(); c.moveTo(x - 9, H + 40); c.quadraticCurveTo(x - 3, H - h * .5, x + b, H - h); c.quadraticCurveTo(x + 9, H - h * .5, x + 11, H + 40); c.fill(); }
    for (let i = 0; i < 26; i++) { const x = -PX + hs(i * 13) * PW, y = H - 40 - hs(i * 17) * 110; crown(c, x, y, 24, [['#d8427c', '#ff6f9f', '#ffb3cb'], ['#d99a1c', '#ffc940', '#ffec9a'], ['#7a54cc', '#a383f0', '#d6c6ff']][i % 3], i, ['#fff']); } });
  GLOW = cv(128, 128); const c = GLOW.getContext('2d'), q = c.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,252,225,1)'); q.addColorStop(.2, 'rgba(255,232,140,.8)'); q.addColorStop(1, 'rgba(255,200,80,0)'); c.fillStyle = q; c.fillRect(0, 0, 128, 128);
}
const glow = (x, y, r, a) => { if (a <= 0) return; g.globalAlpha = cl(a); g.drawImage(GLOW, x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
// он гүл: [x, y, радиус, түстөр (көлөкө, негиз, жарык), желектер]
const COL = [['#c92f63', '#ff5c8d', '#ff9dbb'], ['#d98a12', '#ffbe32', '#ffe07c'], ['#6b46c8', '#9a78f2', '#c8b3ff'], ['#d4551f', '#ff8442', '#ffb98a'], ['#c04aa8', '#f07bd6', '#ffb8ee']];
const FL = Array.from({ length: 10 }, (_, i) => { const r = i < 5 ? 0 : 1, k = i % 5; return { x: r ? 128 + k * 206 : 150 + k * 195, y: (r ? 1530 : 1290) + [0, 34, 46, 34, 0][k] * (r ? 1 : .7), r: r ? 98 : 84, c: COL[(i * 3 + r) % 5], n: [8, 7, 9][i % 3] }; });
function flower(f, i, t, t0) {
  const u = back(sg(t, t0, t0 + .9)), o = sg(t, t0 - .05, t0 + .5), sway = Math.sin(t * 1.1 + i) * .035, pulse = 1 + .05 * Math.exp(-Math.pow((t - t0 - 1.0) / .3, 2)) + .012 * Math.sin(t * 2 + i), pop = 1;
  g.save(); g.translate(f.x, f.y + 190); g.rotate(sway); g.translate(0, -190);
  g.lineCap = 'round'; g.strokeStyle = '#14643c'; g.lineWidth = 17; g.beginPath(); g.moveTo(0, 195); g.quadraticCurveTo(10, 90, 0, 0); g.stroke(); g.strokeStyle = '#39a85a'; g.lineWidth = 10; g.stroke();
  for (const d of [-1, 1]) { g.save(); g.translate(2, 135); g.scale(d, 1); g.rotate(-.35 + sway * 2); const lf = () => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(20, -52, 70, -58, 92, -40); g.bezierCurveTo(74, -8, 34, 10, 0, 0); g.closePath(); }; lf(); g.fillStyle = '#45b862'; g.fill(); g.save(); lf(); g.clip(); g.fillStyle = '#259050'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(50, -30, 92, -40); g.lineTo(92, 30); g.lineTo(0, 30); g.fill(); g.restore(); lf(); g.strokeStyle = '#14643c'; g.lineWidth = 3.5; g.stroke(); g.restore(); }
  g.scale(pulse, pulse);
  if (o < 1) { g.save(); g.globalAlpha = 1 - o; const b = 1 + .25 * o; g.scale(b, b); const bd = () => { g.beginPath(); g.moveTo(0, -62); g.bezierCurveTo(42, -28, 36, 22, 0, 26); g.bezierCurveTo(-36, 22, -42, -28, 0, -62); g.closePath(); }; bd(); g.fillStyle = f.c[1]; g.fill(); g.save(); bd(); g.clip(); g.fillStyle = f.c[0]; g.fillRect(4, -70, 50, 110); g.restore(); bd(); g.strokeStyle = f.c[0]; g.lineWidth = 3.5; g.stroke(); g.fillStyle = '#39a85a'; g.beginPath(); g.moveTo(-32, -4); g.quadraticCurveTo(-14, -8, -12, -22); g.quadraticCurveTo(0, -6, 12, -22); g.quadraticCurveTo(14, -8, 32, -4); g.quadraticCurveTo(24, 32, 0, 32); g.quadraticCurveTo(-24, 32, -32, -4); g.fill(); g.restore(); }
  if (u > 0) { const line = f.c[0];
    for (const [k, rr, off, c0, c1] of [[0, 1, 0, f.c[0], f.c[1]], [1, .74, .5, f.c[1], f.c[2]]]) for (let j = 0; j < f.n; j++) { const a = (j + off) / f.n * TAU + (1 - cl(u)) * 1.1, len = f.r * rr * lerp(.15, 1, u), wd = f.r * rr * 2.5 / f.n * lerp(.3, 1, u); g.save(); g.rotate(a);
      const p = () => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-wd, -len * .4, -wd * .8, -len * 1.02, 0, -len); g.bezierCurveTo(wd * .8, -len * 1.02, wd, -len * .4, 0, 0); g.closePath(); };
      p(); g.fillStyle = c1; g.fill(); g.save(); p(); g.clip(); g.fillStyle = c0; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(wd * .05, -len * .6, wd * .5, -len * 1.1); g.lineTo(wd * 1.2, 0); g.fill(); g.restore(); p(); g.strokeStyle = line; g.lineWidth = 3; g.stroke(); g.restore(); }
    const cr = f.r * .43 * cl(u, 0, 1.15); g.beginPath(); g.arc(0, 0, cr, 0, TAU); g.fillStyle = '#fff4cf'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#eaa92a'; g.stroke();
    g.fillStyle = '#0f5b46'; g.font = `900 ${Math.round(cr * (i === 9 ? 1.05 : 1.3))}px Nun`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(i + 1, 0, cr * (i === 9 ? .37 : .46)); }
  g.restore();
}
function butterfly(k, t, a) { const x = 540 + Math.sin(t * .42 + k * 2.1) * 430, y = 1065 + Math.sin(t * .73 + k * 1.3) * 45 + k * 12, f = .25 + .75 * Math.abs(Math.sin(t * 9 + k)), c = COL[(k + 2) % 5]; g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(Math.cos(t * .42 + k * 2.1) * .5); g.scale(1.15, 1.15);
  for (const d of [-1, 1]) { g.save(); g.scale(d * f, 1); g.fillStyle = c[1]; g.strokeStyle = c[0]; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(8, -34, 44, -36, 38, -10); g.bezierCurveTo(36, 2, 14, 4, 0, 2); g.bezierCurveTo(22, 4, 30, 24, 16, 26); g.bezierCurveTo(6, 26, 2, 12, 0, 4); g.fill(); g.stroke(); g.fillStyle = c[2]; g.beginPath(); g.arc(25, -14, 5, 0, TAU); g.fill(); g.restore(); } g.fillStyle = '#4a2c3a'; g.beginPath(); g.ellipse(0, 2, 3, 14, 0, 0, TAU); g.fill(); g.restore(); }

export async function setup(canvas) {
  TL = await (await fetch('timeline.json')).json(); L = TL.lines; N = TL.counts; LOGO = TL.logo; DUR = window.DUR = TL.DUR;
  await Promise.all([document.fonts.load('80px Naskh', 'اللهم'), document.fonts.load('40px Amiri', 'ﷺ'), document.fonts.load('800 40px Nun', 'Жңөү'), document.fonts.load('900 40px Nun', 'Жңөү1')]);
  canvas.width = W; canvas.height = H; g = canvas.getContext('2d'); paint(); return frame;
}
function mixed(s, x, y, px, wt = 800) { const seg = s.split(/(ﷺ)/).filter(Boolean), F = q => q === 'ﷺ' ? `${Math.round(px * 1.25)}px Amiri` : `${wt} ${px}px Nun`; let w = 0; for (const q of seg) { g.font = F(q); w += g.measureText(q).width; } let X = x - w / 2; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; for (const q of seg) { g.font = F(q); g.fillText(q, X, y); X += g.measureText(q).width; } return w; }
function wrap(s, px, mw) { g.font = `800 ${px}px Nun`; const o = ['']; for (const w of s.split(' ')) { const c = (o[o.length - 1] + ' ' + w).trim(); if (g.measureText(c).width <= mw) o[o.length - 1] = c; else o.push(w); } return o; }
function card(y, h, a, k = 1) { g.globalAlpha = a; g.save(); g.translate(W / 2, y + h / 2); g.scale(k, k); g.shadowColor = 'rgba(20,70,90,.35)'; g.shadowBlur = 30; g.shadowOffsetY = 12; g.fillStyle = 'rgba(255,250,234,.95)'; g.beginPath(); g.roundRect(-480, -h / 2, 960, h, 44); g.fill(); g.shadowColor = 'transparent'; g.strokeStyle = '#e8b03a'; g.lineWidth = 5; g.beginPath(); g.roundRect(-466, -h / 2 + 14, 932, h - 28, 34); g.stroke();
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { g.fillStyle = '#e8b03a'; g.beginPath(); for (let i = 0; i < 16; i++) { const q = i * Math.PI / 8, r = i % 2 ? 8 : 16; g.lineTo(sx * 466 - sx * 20 + Math.cos(q) * r, sy * (h / 2 - 34) + Math.sin(q) * r); } g.fill(); } g.restore(); }
function arab(s, px, y, u, a, mw = 850) { g.font = `${px}px Naskh`; while (g.measureText(s).width > mw) { px -= 2; g.font = `${px}px Naskh`; } const w = g.measureText(s).width + 60; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.save(); g.globalAlpha = a * .16; g.fillStyle = '#0c6a52'; g.fillText(s, W / 2, y); g.globalAlpha = a; g.beginPath(); g.rect(W / 2 + w / 2 - w * u, y - px * 1.5, w * u, px * 2.5); g.clip(); g.fillText(s, W / 2, y); g.restore(); if (u > 0 && u < 1) glow(W / 2 + w / 2 - w * u, y - px * .3, 60, a); }
function outline(s, x, y, px, fill, st, lw) { g.font = `900 ${px}px Nun`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.strokeStyle = st; g.lineWidth = lw; g.strokeText(s, x, y + 5); g.fillStyle = fill; g.fillText(s, x, y); }
const goldF = (y, px) => { const q = g.createLinearGradient(0, y - px * .8, 0, y); q.addColorStop(0, '#fffbe0'); q.addColorStop(.5, '#ffd95a'); q.addColorStop(1, '#ff9f2e'); return q; };

function garden(t) {
  const crane = 1 - ss(sg(t, .5, 3.7)), cy = crane * 760; let n = -1; for (let i = 0; i < 10; i++) if (t >= N[i].t0 - .15) n = i;
  const act = n >= 0 ? FL[n] : null, ta = n >= 0 ? t - N[n].t0 : 9, dx = i => i < 0 ? 0 : (540 - FL[i].x) * .045;
  const cx = n < 0 ? Math.sin(t * .3) * 12 : lerp(dx(n - 1), dx(n), ss(sg(ta, -.15, 1))) * (1 - ss(sg(t, N[9].t1, N[9].t1 + 1))), z = 1.03 + .02 * Math.sin(t * .25);
  const lay = (im, d, sy = d, off = 0) => { const k = 1 + (z - 1) * d; g.setTransform(k, 0, 0, k, W / 2 * (1 - k) + cx * d, 1500 * (1 - k) + cy * sy); if (im) g.drawImage(im, -PX, off); };
  lay(P.sky, .15, .4, -420);
  // күн нурлары
  g.save(); g.globalCompositeOperation = 'lighter'; g.translate(820, 340); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * .035, w = .07 + .03 * Math.sin(t * .6 + i * 2); g.fillStyle = `rgba(255,236,170,${.07 + .035 * Math.sin(t * .8 + i)})`; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * 1500, Math.sin(a - w) * 1500); g.lineTo(Math.cos(a + w) * 1500, Math.sin(a + w) * 1500); g.fill(); } g.restore();
  // көк желе (асан-үсөн) — 5-салаваттан кийин
  const rb = ss(sg(t, N[4].t0, N[4].t0 + 3)) * .5; if (rb > 0) { ['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#9775fa'].forEach((c, i) => { g.globalAlpha = rb; g.strokeStyle = c; g.lineWidth = 17; g.beginPath(); g.arc(540, 1150, 640 - i * 17, Math.PI, Math.PI + Math.PI * ss(sg(t, N[4].t0, N[4].t0 + 3))); g.stroke(); }); g.globalAlpha = 1; }
  // учкан куштар
  g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const x = ((t * 46 + i * 70 + 200) % 1500) - 200, y = 1010 - i % 2 * 34 - i * 12 + Math.sin(t + i) * 10, f = Math.sin(t * 7 + i) * 9; g.beginPath(); g.moveTo(x - 20, y - f); g.quadraticCurveTo(x - 8, y - 10, x, y); g.quadraticCurveTo(x + 8, y - 10, x + 20, y - f); g.stroke(); }
  lay(P.far, .35, .9);
  g.save(); g.beginPath(); g.rect(490, 955, 100, 205); g.clip(); for (let i = 0; i < 26; i++) { const x = 490 + hs(i * 3) * 100, y = 940 + ((hs(i * 5) * 260 + t * (190 + 90 * hs(i))) % 260); g.fillStyle = i % 3 ? 'rgba(255,255,255,.85)' : 'rgba(110,200,235,.6)'; g.fillRect(x, y - 40, 3 + hs(i * 7) * 5, 70); } g.restore();
  for (let i = 0; i < 6; i++) glow(480 + i * 24, 1150 + Math.sin(t * 2 + i) * 5, 60, .25);
  lay(P.mid, .6, .9);
  for (let i = 0; i < 70; i++) { const v = (hs(i * 4.3) + t * .035) % 1, y = lerp(1130, 1925, v), x = riverX(v) + (hs(i * 9.1) - .5) * 1.7 * riverW(v), w = lerp(5, 46, v) * (.5 + hs(i)); g.globalAlpha = (.35 + .5 * Math.sin(t * 2.5 + i * 1.9)) * Math.sin(v * Math.PI); if (g.globalAlpha <= 0 || g.globalAlpha > .95) continue; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y, w, lerp(1.2, 4, v), 0, 0, TAU); g.fill(); } g.globalAlpha = 1;
  lay(null, .9, 1);
  if (act) { g.globalCompositeOperation = 'lighter'; glow(act.x, act.y, 270, .75 * Math.exp(-Math.max(0, ta - .5) * .8) * sg(ta, 0, .4)); g.globalCompositeOperation = 'source-over'; }
  FL.forEach((f, i) => flower(f, i, t, N[i].t0));
  // ар гүлдөн он жарык көтөрүлөт
  g.globalCompositeOperation = 'lighter'; for (let i = Math.max(0, n - 1); i <= n; i++) for (let j = 0; j < 10; j++) { const u = (t - N[i].t0 - .45 - j * .09) / 2.6; if (u <= 0 || u >= 1) continue; const a = (j - 4.5) / 4.5; glow(FL[i].x + a * 190 * eo(u) + Math.sin(u * 7 + j) * 16, FL[i].y - 640 * u * u - 130 * eo(u), 34 * (1 - u * .4), Math.sin(u * Math.PI) * 1.2); } g.globalCompositeOperation = 'source-over';
  const bf = n < 0 ? 2 : Math.min(5, 2 + Math.floor(n / 3)); for (let k = 0; k < bf; k++) butterfly(k, t, k < 2 ? 1 : ss(sg(t, N[(k - 1) * 3].t0, N[(k - 1) * 3].t0 + 1)));
  lay(P.fg, 1.25, 1.3);
  g.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < 26; i++) { const p = (hs(i * 3.3) + t * (.03 + .025 * hs(i))) % 1, x = (hs(i * 8.1) * 1300 + t * 24 + Math.sin(t + i) * 50) % 1240 - 80; g.save(); g.translate(x, p * 2050 - 60); g.rotate(t * (hs(i) - .5) * 2 + i); g.scale(1, .45 + .5 * Math.abs(Math.sin(t * 1.4 + i))); g.fillStyle = ['#ffb7d0', '#fff', '#ffd9e6'][i % 3]; g.globalAlpha = .85; g.beginPath(); g.ellipse(0, 0, 7 + hs(i * 2) * 7, 6, 0, 0, TAU); g.fill(); g.restore(); } g.globalAlpha = 1;
}
function overlay(t) {
  const { h1, h2, h3, e1 } = L, S = TL.salawat; const win = (a, b, f = .35) => ss(sg(t, a, a + f)) * (1 - ss(sg(t, b - f, b)));
  // аталыш
  let a = 1 - ss(sg(t, h2.t0 - .6, h2.t0 - .25)); if (a > 0) { g.globalAlpha = a; [['САЛАВАТ', 176, 520, .25], ['АЙТАЛЫ!', 176, 700, .5]].forEach(([s, px, y, d]) => { const k = back(sg(t, d, d + .55)); if (k <= 0) return; g.save(); g.translate(540, y - 60); g.scale(k, k); g.translate(-540, -(y - 60)); outline(s, 540, y, px, goldF(y, px), '#0c5a63', 30); g.restore(); });
    const b = ss(sg(t, h1.t0 - .1, h1.t0 + .4)); if (b > 0) { g.globalAlpha = a * b; g.fillStyle = 'rgba(12,90,99,.9)'; g.beginPath(); g.roundRect(110, 760, 860, 96, 48); g.fill(); g.fillStyle = '#fffbe9'; mixed('Пайгамбарыбызга ﷺ салават', 540, 824, 50); } g.globalAlpha = 1; }
  // хадис: 1 -> 10
  a = win(h2.t0 - .25, h2.t1 + .5); if (a > 0) { const d = h2.t1 - h2.t0, q1 = h2.t0 + d * .56, q2 = h2.t0 + d * .8; card(500, 480, a); g.globalAlpha = a; g.fillStyle = '#0c6a52'; arab(h2.ar, 78, 625, eo(sg(t, h2.t0, h2.t0 + d * .5)), a, 860); g.fillStyle = '#b9791a'; mixed('Пайгамбарыбыз ﷺ айткан:', 540, 705, 38); g.fillStyle = '#12443c'; wrap(h2.sub, 47, 840).forEach((s, i) => mixed(s, 540, 775 + i * 60, 47)); g.fillStyle = '#b9791a'; mixed(h2.src, 540, 938, 36);
    const k1 = back(sg(t, q1, q1 + .5)), k2 = back(sg(t, q2, q2 + .6)); const num = (s, x, k, px) => { if (k <= 0) return; g.save(); g.globalAlpha = a; g.translate(x, 370); g.scale(k, k); outline(s, 0, 70, px, goldF(70, px), '#0c5a63', 28); g.restore(); };
    num('1', 270, k1, 230); num('10', 750, k2, 260); const ar = sg(t, q1 + .4, q2 + .1); if (ar > 0) { g.globalAlpha = a; for (const [c, w] of [['#0c5a63', 34], ['#fffbe0', 16]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; const x = lerp(380, 550, ar); g.beginPath(); g.moveTo(370, 365); g.lineTo(x, 365); g.moveTo(x - 34, 331); g.lineTo(x, 365); g.lineTo(x - 34, 399); g.stroke(); } } g.globalAlpha = 1; }
  const text = (l, y) => { const a = win(l.t0 - .25, l.t1 + .4, .3); if (a <= 0) return; const R = wrap(l.sub, 64, 830), h = R.length * 80 + 90; card(y, h, a, .9 + .1 * back(sg(t, l.t0 - .25, l.t0 + .25))); g.globalAlpha = a; g.fillStyle = '#0c6a52'; R.forEach((s, i) => mixed(s, 540, y + 108 + i * 80, 64, 900)); g.globalAlpha = 1; };
  text(h3, 560); text(e1, 560);
  // салават жана эсеп
  a = win(N[0].t0 - .3, N[9].t1 + .35); if (a > 0) { let n = 0; for (let i = 0; i < 10; i++) if (t >= N[i].t0 - .15) n = i; const c = N[n], ta = t - c.t0, d = c.t1 - c.t0;
    card(470, 470, a); g.fillStyle = '#0c6a52'; const u = sg(ta, 0, d * .97); arab(S.rows[0], 104, 610, eoLin(u / .55), a); arab(S.rows[1], 104, 752, eoLin((u - .55) / .45), a);
    g.globalAlpha = a; g.fillStyle = '#b9791a'; S.tr_rows.forEach((s, i) => mixed(s, 540, 838 + i * 50, 42)); 
    // эсептегич: гүл-медальон
    const k = .82 + .18 * back(sg(ta, -.15, .4)); g.save(); g.translate(540, 300); for (let i = 0; i < 10; i++) { const q = -Math.PI / 2 + i / 10 * TAU, on = i <= n; g.save(); g.rotate(q + Math.PI / 2); g.translate(0, -136); const kk = i === n ? back(sg(ta, 0, .5)) : 1; g.fillStyle = 'rgba(12,90,99,.75)'; g.beginPath(); g.ellipse(0, 0, 25, 32, 0, 0, TAU); g.fill(); if (on) { g.scale(kk, kk); g.fillStyle = COL[(i * 3 + (i > 4)) % 5][1]; g.beginPath(); g.ellipse(0, 0, 20, 27, 0, 0, TAU); g.fill(); } g.restore(); }
    g.scale(k, k); g.fillStyle = '#0c5a63'; g.beginPath(); g.arc(0, 0, 112, 0, TAU); g.fill(); g.strokeStyle = '#ffd95a'; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 100, 0, TAU); g.stroke(); const px = n === 9 ? 132 : 158; g.font = `900 ${px}px Nun`; g.textAlign = 'center'; g.fillStyle = goldF(px * .36, px); g.fillText(n + 1, 0, px * .36); g.restore(); g.globalAlpha = 1; }
}
const eoLin = u => cl(u);
function logo(t) {
  const q = t - LOGO; if (q < -.3) return; const r = 1500 * Math.pow(ss(sg(q, .15, 1.0)), 1.3), cx = 540, cy = 760;
  if (r > 0) { g.save(); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.clip(); const b = g.createRadialGradient(cx, cy, 40, cx, cy, 1250); b.addColorStop(0, '#12755f'); b.addColorStop(.45, '#0a4d45'); b.addColorStop(1, '#052a2c'); g.fillStyle = b; g.fillRect(0, 0, W, H);
    // назик оюм-торчо
    g.strokeStyle = 'rgba(243,199,95,.07)'; g.lineWidth = 3; for (let y = 0; y < 14; y++) for (let x = 0; x < 9; x++) { const X = x * 135 + (y % 2) * 67, Y = y * 145; g.beginPath(); for (let i = 0; i <= 16; i++) { const a = i * Math.PI / 8, rr = i % 2 ? 34 : 54; g.lineTo(X + Math.cos(a) * rr, Y + Math.sin(a) * rr); } g.stroke(); }
    glow(cx, cy, 520, .22 * ss(sg(q, 1, 2.5))); emblem(g, cx, cy, 1.12, q);
    const [A, B] = TL.brand, w1 = back(sg(q, 2.5, 3.1)), w2 = ss(sg(q, 2.9, 3.6)); if (w1 > 0) { g.save(); g.globalAlpha = sg(q, 2.5, 2.8); g.translate(540, 1285); g.scale(w1, w1); g.font = '900 178px Nun'; g.letterSpacing = '14px'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff6e0'; g.fillText(A, 7, 0); g.restore(); }
    if (w2 > 0) { g.globalAlpha = w2; g.font = '800 82px Nun'; const ls = lerp(30, 12, w2); g.letterSpacing = ls + 'px'; g.textAlign = 'center'; g.fillStyle = '#f3c75f'; g.fillText(B, 540 + ls / 2, 1395); g.letterSpacing = '0px'; g.fillRect(540 - 210 * w2, 1440, 420 * w2, 5); g.globalAlpha = 1; }
    // жалтырак
    const sh = sg(q, 3.8, 4.7); if (sh > 0 && sh < 1) { g.globalCompositeOperation = 'overlay'; const X = lerp(-300, 1400, sh), l = g.createLinearGradient(X - 160, 0, X + 160, 120); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(.5, 'rgba(255,255,255,.55)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
    g.restore(); }
  // он гүлдүн жарыгы шакекке чогулат
  g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 10; i++) { const u = ss(sg(q, -.3 + i * .05, .85 + i * .06)), f = FL[i], [x, y] = RING(i), a = 1 - ss(sg(q, 1.1 + i * .06, 1.6 + i * .06)); if (a <= 0) continue; const X = lerp(f.x, cx + x * 1.12, u), Y = lerp(f.y, cy + y * 1.12, u) - Math.sin(u * Math.PI) * 160; glow(X, Y, 80, a * sg(q, -.3, 0)); } g.globalCompositeOperation = 'source-over';
  const o = ss(sg(t, DUR - .5, DUR - .03)); if (o > 0) { g.fillStyle = `rgba(3,22,24,${o})`; g.fillRect(0, 0, W, H); }
}
function frame(t) { t = cl(t, 0, DUR - 1e-3); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; if (t < LOGO + 1.05) { garden(t); overlay(t); } g.setTransform(1, 0, 0, 1, 0, 0); logo(t); }
