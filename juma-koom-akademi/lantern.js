// «Бумажный фонарь» (Lemo-Opuscar Paper-cut Lightbox): слои вырезанной бумаги, свет сзади, окна-прорези светятся.
// Ладдер: задние листы светлые и прозрачные, передние — тёмные. Людей нет; Пророка ﷺ, сахабов, ангелов не изображаем.
import { clamp, lerp, ss, seg, eio, hash } from './common.js';

const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const copy = (src) => { const c = cv(src.width, src.height); c.getContext('2d').drawImage(src, 0, 0); return c; };
let GRAIN, CLOUD;
function textures() {
  if (GRAIN) return;
  GRAIN = cv(256, 256); let g = GRAIN.getContext('2d'); const id = g.createImageData(256, 256);
  for (let i = 0; i < id.data.length; i += 4) { const v = 128 + (Math.random() - .5) * 70; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  g.putImageData(id, 0, 0);
  for (let i = 0; i < 260; i++) { const x = Math.random() * 256, y = Math.random() * 256, a = Math.random() * 6.28, l = 6 + Math.random() * 18; g.strokeStyle = Math.random() < .5 ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.3)'; g.lineWidth = .8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  CLOUD = cv(512, 512); g = CLOUD.getContext('2d'); g.filter = 'blur(22px)';
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${.15 + Math.random() * .3})`; g.beginPath(); g.arc(Math.random() * 512, Math.random() * 512, 20 + Math.random() * 60, 0, 7); g.fill(); }
}

// Один лист бумаги. shape(c) — путь листа (evenodd), holes(c) — прорези, emis(c) — свет в прорезях (рисуется цветом света).
export function sheet(w, h, shape, col, o = {}) {
  textures();
  const m = cv(w, h), c = m.getContext('2d');
  c.fillStyle = col; c.beginPath(); shape(c); c.fill(o.evenodd ? 'evenodd' : 'nonzero');
  if (o.holes) { c.globalCompositeOperation = 'destination-out'; c.beginPath(); o.holes(c); c.fill(); }
  c.globalCompositeOperation = 'source-atop'; c.globalAlpha = .13; c.fillStyle = c.createPattern(GRAIN, 'repeat'); c.fillRect(0, 0, w, h); c.globalAlpha = 1;
  const rim = copy(m), r = rim.getContext('2d'); r.globalCompositeOperation = 'destination-out'; r.drawImage(m, 0, 3); r.drawImage(m, 0, 5); r.globalCompositeOperation = 'source-in'; r.fillStyle = o.rim || 'rgba(255,214,160,1)'; r.fillRect(0, 0, w, h);
  const sh = copy(m), s = sh.getContext('2d'); s.globalCompositeOperation = 'destination-out'; s.drawImage(m, 0, -6); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#000'; s.fillRect(0, 0, w, h);
  c.globalAlpha = .6; c.drawImage(rim, 0, 0); c.globalAlpha = .55; c.drawImage(sh, 0, 0); c.globalAlpha = 1;
  // освещённый лист: тёплый свет просвечивает бумагу (сильнее у источника), «облачная» пульпа
  const lit = copy(m), l = lit.getContext('2d'), tr = o.trans ?? .5, [gx, gy, gr] = o.glow || [w / 2, h * .4, Math.max(w, h) * .6];
  l.globalCompositeOperation = 'source-atop';
  const rg = l.createRadialGradient(gx, gy, 0, gx, gy, gr); rg.addColorStop(0, `rgba(255,196,130,${.42 * tr})`); rg.addColorStop(.5, `rgba(255,180,115,${.2 * tr})`); rg.addColorStop(1, 'rgba(255,170,110,0)');
  l.fillStyle = rg; l.fillRect(0, 0, w, h);
  l.globalAlpha = .22 * tr; l.fillStyle = l.createPattern(CLOUD, 'repeat'); l.fillRect(0, 0, w, h); l.globalAlpha = 1;
  const dark = copy(m), d = dark.getContext('2d'); d.globalCompositeOperation = 'source-atop'; d.fillStyle = 'rgba(2,3,14,.62)'; d.fillRect(0, 0, w, h);
  const shadow = cv(w, h), sc = shadow.getContext('2d'); sc.filter = 'blur(12px)'; sc.drawImage(m, 0, 0); sc.filter = 'none'; sc.globalCompositeOperation = 'source-in'; sc.fillStyle = '#000'; sc.fillRect(0, 0, w, h);
  let em = null, bloom = null;
  if (o.emis) { em = cv(w, h); const e = em.getContext('2d'); e.fillStyle = o.light || '#ffc070'; e.beginPath(); o.emis(e); e.fill();
    bloom = cv(w, h); const b = bloom.getContext('2d'); b.filter = 'blur(20px)'; b.drawImage(em, 0, 0); b.drawImage(em, 0, 0); }
  return { lit, dark, shadow, em, bloom, w, h };
}

// ---------- формы
export const rect = (x, y, w, h) => c => c.rect(x, y, w, h);
export function archWin(c, x, y, w, h) { c.moveTo(x - w / 2, y + h); c.lineTo(x - w / 2, y + w * .5); c.quadraticCurveTo(x - w / 2, y, x, y - w * .2); c.quadraticCurveTo(x + w / 2, y, x + w / 2, y + w * .5); c.lineTo(x + w / 2, y + h); c.closePath(); }
export function star8(c, x, y, r) { for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 - Math.PI / 2, rr = i % 2 ? r * .55 : r; i ? c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); }
export function crescent(c, x, y, r) { c.moveTo(x + r, y); c.arc(x, y, r, 0, Math.PI * 2); c.moveTo(x + r * .62 + r * .8, y - r * .22); c.arc(x + r * .62, y - r * .22, r * .8, 0, Math.PI * 2, true); }
export function dome(c, x, base, w, h) { c.moveTo(x - w / 2, base); c.bezierCurveTo(x - w * .62, base - h * .55, x - w * .2, base - h * .8, x, base - h); c.bezierCurveTo(x + w * .2, base - h * .8, x + w * .62, base - h * .55, x + w / 2, base); c.closePath(); }
export function mosque(c, x, base, s) {   // силуэт мечети: зал, купол, малые купола, два минарета
  c.rect(x - 170 * s, base - 120 * s, 340 * s, 120 * s + 2);
  c.rect(x - 70 * s, base - 150 * s, 140 * s, 40 * s);
  dome(c, x, base - 148 * s, 150 * s, 150 * s); c.rect(x - 2 * s, base - 330 * s, 4 * s, 40 * s);
  for (const d of [-1, 1]) { dome(c, x + d * 115 * s, base - 118 * s, 70 * s, 62 * s);
    const mx = x + d * 215 * s; c.rect(mx - 13 * s, base - 330 * s, 26 * s, 330 * s); c.rect(mx - 20 * s, base - 260 * s, 40 * s, 12 * s); c.rect(mx - 18 * s, base - 345 * s, 36 * s, 16 * s);
    c.moveTo(mx - 15 * s, base - 345 * s); c.lineTo(mx, base - 400 * s); c.lineTo(mx + 15 * s, base - 345 * s); c.closePath(); }
}
export function mosqueWins(c, x, base, s) {
  for (let i = -2; i <= 2; i++) archWin(c, x + i * 52 * s, base - 95 * s, 22 * s, 60 * s);
  for (const d of [-1, 1]) { archWin(c, x + d * 215 * s, base - 225 * s, 9 * s, 26 * s); archWin(c, x + d * 215 * s, base - 160 * s, 9 * s, 26 * s); }
  for (let i = -1; i <= 1; i++) archWin(c, x + i * 34 * s, base - 140 * s, 10 * s, 20 * s);
}
export function palm(c, x, base, s, lean = 0) {
  const tx = x + lean * 120 * s, ty = base - 430 * s;
  c.moveTo(x - 14 * s, base); c.quadraticCurveTo(x + lean * 40 * s - 10 * s, base - 220 * s, tx - 7 * s, ty); c.lineTo(tx + 7 * s, ty); c.quadraticCurveTo(x + lean * 40 * s + 10 * s, base - 220 * s, x + 14 * s, base); c.closePath();
  for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * .42 + (i % 2 ? .1 : -.1), L = (150 + 40 * Math.cos(i)) * s, ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * .55 + Math.abs(i - 4) * 22 * s, mx = tx + Math.cos(a) * L * .5, my = ty + Math.sin(a) * L * .5 - 20 * s, nx = -Math.sin(a) * 16 * s, ny = Math.cos(a) * 16 * s;
    c.moveTo(tx, ty); c.quadraticCurveTo(mx + nx, my + ny, ex, ey); c.quadraticCurveTo(mx - nx, my - ny, tx, ty); c.closePath(); }
}
export function cypress(c, x, base, s) { c.moveTo(x, base - 360 * s); c.bezierCurveTo(x + 60 * s, base - 240 * s, x + 50 * s, base - 40 * s, x + 8 * s, base); c.lineTo(x - 8 * s, base); c.bezierCurveTo(x - 50 * s, base - 40 * s, x - 60 * s, base - 240 * s, x, base - 360 * s); c.closePath(); }
export function crown(c, x, base, s) { c.rect(x - 7 * s, base - 120 * s, 14 * s, 120 * s); for (const [dx, dy, r] of [[0, -190, 70], [-55, -150, 50], [55, -150, 52], [-25, -230, 45], [30, -228, 46]]) { c.moveTo(x + (dx + r) * s, base + dy * s); c.arc(x + dx * s, base + dy * s, r * s, 0, 7); } }
export function camel(c, x, base, s, ph = 0) {
  c.ellipse(x, base - 120 * s, 70 * s, 36 * s, 0, 0, 7); c.moveTo(x - 10 * s + 34 * s, base - 140 * s); c.ellipse(x - 10 * s, base - 145 * s, 34 * s, 32 * s, 0, 0, 7);
  c.moveTo(x + 55 * s, base - 135 * s); c.quadraticCurveTo(x + 100 * s, base - 150 * s, x + 100 * s, base - 215 * s); c.lineTo(x + 135 * s, base - 215 * s); c.lineTo(x + 138 * s, base - 196 * s); c.lineTo(x + 112 * s, base - 192 * s); c.quadraticCurveTo(x + 105 * s, base - 120 * s, x + 66 * s, base - 108 * s); c.closePath();
  for (const [lx, p] of [[-45, 0], [-28, Math.PI], [35, Math.PI], [52, 0]]) { const sw = Math.sin(ph + p) * 10 * s; c.moveTo(lx * s + x - 6 * s, base - 100 * s); c.lineTo(x + lx * s - 5 * s + sw, base); c.lineTo(x + lx * s + 5 * s + sw, base); c.lineTo(x + lx * s + 6 * s, base - 100 * s); c.closePath(); }
}
// фонарь-фанус (спрайт): корпус тёмный, окна светятся
export function fanousShape(c, w) { const h = w * 1.6; c.rect(-w * .08, -h * .1 - 60, w * .16, 60); c.moveTo(-w * .3, 0); c.lineTo(w * .3, 0); c.lineTo(0, -h * .12); c.closePath(); c.moveTo(-w * .5, h * .12); c.lineTo(w * .5, h * .12); c.lineTo(w * .32, h * .82); c.lineTo(-w * .32, h * .82); c.closePath(); c.rect(-w * .3, 0, w * .6, h * .14); c.moveTo(-w * .32, h * .82); c.lineTo(w * .32, h * .82); c.lineTo(0, h); c.closePath(); }
export function fanousWins(c, w) { const h = w * 1.6; for (const d of [-1, 0, 1]) { const x = d * w * .25; c.moveTo(x - w * .09, h * .2); c.lineTo(x + w * .09, h * .2); c.lineTo(x + w * .07, h * .74); c.lineTo(x - w * .07, h * .74); c.closePath(); } }

export { clamp, lerp, ss, seg, eio, hash, cv };
