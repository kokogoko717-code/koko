// Обычные люди в стиле Mid-century Cartoon: женщина в платке и длинном платье, БЕЗ лица (пустой овал), руки-перчатки.
// Пророка ﷺ, сахабов, ангелов не изображаем — только обычные люди. Единицы как у демо: ступни в (0,0), верх головы ≈ −570.
import { PAL, shape, ink, ellipse, spline, move, rrect, rect, reg, TAU } from './engine/toon.js';
import { drawHand } from './engine/chars.js';

const UA = 100, FA = 92;
function joints(pose, which, lift) {
  const sh = [which === 'F' ? 48 : -48, -384 + lift];
  const rest = which === 'F' ? { a1: 1.36, a2: 1.5 } : { a1: 1.78, a2: 1.64 };
  const arm = pose[which === 'F' ? 'armF' : 'armB'] || rest;
  const el = [sh[0] + Math.cos(arm.a1) * UA, sh[1] + Math.sin(arm.a1) * UA];
  const ha = [el[0] + Math.cos(arm.a2) * FA, el[1] + Math.sin(arm.a2) * FA];
  return { sh, el, ha, a2: arm.a2 };
}
function sleeve(ctx, J, seed, col, colD) {
  const P = spline([J.sh, [(J.sh[0] + J.el[0]) / 2, (J.sh[1] + J.el[1]) / 2], J.el, [(J.el[0] + J.ha[0]) / 2, (J.el[1] + J.ha[1]) / 2], J.ha], false, 6);
  ink(ctx, P, 30, { seed, taper: false, wob: 0.08 });
  const o = reg(seed, 1);
  ink(ctx, move(P, o[0] * 0.6, o[1] * 0.6), 21, { seed: seed + 1, taper: false, wob: 0.05, color: col });
  const a = J.a2, cx = J.ha[0] - Math.cos(a) * 8, cy = J.ha[1] - Math.sin(a) * 8;
  ink(ctx, [[cx + Math.cos(a + 1.57) * 13, cy + Math.sin(a + 1.57) * 13], [cx - Math.cos(a + 1.57) * 13, cy - Math.sin(a + 1.57) * 13]], 3, { seed: seed + 2, taper: false, color: colD });
}
export function armHand(pose, which) {   // где рука в экранных координатах (для подставки книги и т. п.)
  const lift = pose.sit ? 230 : 0, J = joints(pose, which, lift), s = pose.s ?? 1, d = pose.dir ?? 1;
  return [pose.x + J.ha[0] * s * d, pose.y + J.ha[1] * s];
}
// pose: { x, y, s, dir, col:{dress, dressD, scarf, scarfD}, armF, armB, handF, handB, sit, look }
export function drawWoman(ctx, pose, t = 0) {
  const c = Object.assign({ dress: PAL.teal, dressD: PAL.tealD, scarf: PAL.coral, scarfD: PAL.coralD }, pose.col || {});
  const lift = pose.sit ? 230 : 0;
  ctx.save(); ctx.translate(pose.x, pose.y); ctx.scale((pose.s ?? 1) * (pose.dir ?? 1), pose.s ?? 1);
  ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.ellipse(6, 2, pose.sit ? 170 : 96, 12, 0, 0, TAU); ctx.fill(); ctx.restore();
  ctx.translate(0, lift);
  const J = { F: joints(pose, 'F', 0), B: joints(pose, 'B', 0) };
  sleeve(ctx, J.B, 70, c.dress, c.dressD);
  drawHand(ctx, J.B.ha[0], J.B.ha[1], J.B.a2, pose.handB || 'open', 1);
  if (pose.sit) {   // сидит на полу, ноги скрещены под платьем: широкий холм
    shape(ctx, spline([[-170, -230], [-120, -300], [120, -300], [170, -230], [176, -232 + 0], [120, -226], [-120, -226]], true, 6),
      { fill: c.dress, line: 4.2, seed: 40, grain: 0.35, breaks: 0.18, shade: [{ pts: [[40, -320], [200, -320], [200, -220], [60, -220]], color: c.dressD, alpha: 0.55 }] });
  }
  // длинное платье: от плеч до пола, расширяется книзу
  const hem = pose.sit ? -270 : -6;
  const dress = spline([[-56, -392], [-30, -404], [30, -404], [56, -392], [72, -300], [96, hem + 0], [-96, hem], [-72, -300]], true, 6);
  shape(ctx, dress, { fill: c.dress, line: 4.2, seed: 50, grain: 0.35, breaks: 0.2, shade: [{ pts: [[26, -410], [120, -410], [120, 10], [40, 10]], color: c.dressD, alpha: 0.5 }] });
  if (!pose.sit) [[-40, -2], [40, -2]].forEach(([x], i) => shape(ctx, spline([[x - 22, -10], [x + 4, -16], [x + 26, -8], [x + 22, 2], [x - 22, 2]], true, 4), { fill: PAL.ink, line: 0, off: [0, 0], grain: 0, seed: 45 + i }));
  // платок: капюшон вокруг лица + накидка на плечи
  shape(ctx, spline([[-100, -360], [-84, -430], [-78, -520], [-40, -574], [40, -574], [78, -520], [84, -430], [100, -360], [40, -342], [-40, -342]], true, 6),
    { fill: c.scarf, line: 4.4, seed: 60, grain: 0.3, breaks: 0.15, shade: [{ pts: [[30, -590], [120, -590], [120, -340], [40, -340]], color: c.scarfD, alpha: 0.5 }] });
  // лицо без черт (у канала люди без лиц)
  shape(ctx, ellipse(0, -472, 44, 54, 36), { fill: PAL.skin, line: 3.6, seed: 61, grain: 0.12, breaks: 0.25 });
  ink(ctx, spline([[-50, -520], [0, -536], [50, -520]], false, 6), 4, { seed: 62, color: c.scarfD, taper: true });
  sleeve(ctx, J.F, 80, c.dress, c.dressD);
  drawHand(ctx, J.F.ha[0], J.F.ha[1], J.F.a2, pose.handF || 'open', -1);
  ctx.restore();
}
