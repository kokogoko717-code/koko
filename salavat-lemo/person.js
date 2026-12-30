// Обычные люди в стиле Mid-century Cartoon: женщина в платке и длинном платье, без черт лица (правило канала), руки-перчатки.
// Пропорции ближе к естественным (≈5 голов), платье А-силуэта со складками и каймой, платок с драпировкой, дыхание и лёгкий наклон головы.
// Пророка ﷺ, сахабов, ангелов не изображаем — только обычные люди. Ступни в (0,0), верх платка ≈ −560.
import { PAL, shape, ink, ellipse, spline, move, reg, TAU } from './engine/toon.js';
import { drawHand } from './engine/chars.js';

const UA = 98, FA = 90, SHY = -408, SHX = 60, LIFT = 215;
function joints(pose, which) {
  const sh = [which === 'F' ? SHX : -SHX, SHY];
  const rest = which === 'F' ? { a1: 1.4, a2: 1.52 } : { a1: 1.74, a2: 1.62 };
  const arm = pose[which === 'F' ? 'armF' : 'armB'] || rest;
  const el = [sh[0] + Math.cos(arm.a1) * UA, sh[1] + Math.sin(arm.a1) * UA];
  const ha = [el[0] + Math.cos(arm.a2) * FA, el[1] + Math.sin(arm.a2) * FA];
  return { sh, el, ha, a2: arm.a2 };
}
function sleeve(ctx, J, seed, c) {
  const P = spline([J.sh, [(J.sh[0] + J.el[0]) / 2, (J.sh[1] + J.el[1]) / 2], J.el, [(J.el[0] + J.ha[0]) / 2, (J.el[1] + J.ha[1]) / 2], J.ha], false, 6);
  ink(ctx, P, 34, { seed, taper: false, wob: 0.08 });
  const o = reg(seed, 1);
  ink(ctx, move(P, o[0] * 0.6, o[1] * 0.6), 25, { seed: seed + 1, taper: false, wob: 0.05, color: c.dress });
  // манжета контрастного цвета
  const a = J.a2, cx = J.ha[0] - Math.cos(a) * 12, cy = J.ha[1] - Math.sin(a) * 12, n = a + Math.PI / 2;
  ink(ctx, [[cx + Math.cos(n) * 14, cy + Math.sin(n) * 14], [cx - Math.cos(n) * 14, cy - Math.sin(n) * 14]], 9, { seed: seed + 2, taper: false, color: c.trim });
}
export function armHand(pose, which) {
  const lift = pose.sit ? LIFT : 0, J = joints(pose, which), s = pose.s ?? 1, d = pose.dir ?? 1;
  return [pose.x + J.ha[0] * s * d, pose.y + (J.ha[1] + lift) * s];
}
function dots(ctx, clipPts, col, seed, step = 34) {   // мелкий узор-горошек на ткани
  ctx.save(); ctx.beginPath(); clipPts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.clip();
  ctx.fillStyle = col; ctx.globalAlpha *= 0.55;
  for (let y = -600; y < 20; y += step) for (let x = -200; x < 200; x += step) {
    const ox = ((y / step) % 2) * step / 2; ctx.beginPath(); ctx.arc(x + ox, y, 3.2, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
// pose: { x, y, s, dir, col:{dress, dressD, scarf, scarfD, trim}, armF, armB, handF, handB, sit, tilt }
export function drawWoman(ctx, pose, t = 0) {
  const c = Object.assign({ dress: PAL.teal, dressD: PAL.tealD, scarf: PAL.coral, scarfD: PAL.coralD, trim: PAL.mustard }, pose.col || {});
  const sit = !!pose.sit, lift = sit ? LIFT : 0, ph = (pose.x || 0) * 0.01;
  const breath = Math.sin(t * 2.1 + ph) * 0.008, tilt = (pose.tilt ?? 0) + Math.sin(t * 0.9 + ph) * 0.025;
  ctx.save(); ctx.translate(pose.x, pose.y); ctx.scale((pose.s ?? 1) * (pose.dir ?? 1), pose.s ?? 1);
  ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.ellipse(6, 2, sit ? 190 : 110, 13, 0, 0, TAU); ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(0, lift); ctx.scale(1, 1 + breath); ctx.translate(0, -0);
  const J = { F: joints(pose, 'F'), B: joints(pose, 'B') };
  sleeve(ctx, J.B, 70, c);
  drawHand(ctx, J.B.ha[0], J.B.ha[1], J.B.a2, pose.handB || 'open', 1);
  // платье: плечи → мягкая талия → А-силуэт до пола
  const hem = sit ? -250 : -8;
  const body = sit
    ? spline([[-58, -420], [-22, -430], [22, -430], [58, -420], [68, -350], [62, -280], [90, -250], [0, -244], [-90, -250], [-62, -280], [-68, -350]], true, 6)
    : spline([[-58, -420], [-22, -430], [22, -430], [58, -420], [66, -350], [54, -262], [80, -150], [112, hem], [0, hem + 6], [-112, hem], [-80, -150], [-54, -262], [-66, -350]], true, 6);
  shape(ctx, body, { fill: c.dress, line: 4.2, seed: 50, grain: 0.35, breaks: 0.18, shade: [{ pts: [[22, -440], [140, -440], [140, 20], [44, 20], [30, -262]], color: c.dressD, alpha: 0.5 }] });
  dots(ctx, body, PAL.white, 51);
  if (!sit) {
    // складки юбки и кайма
    [[-30, -240, -52, -20], [10, -230, 18, -18], [44, -220, 70, -24]].forEach(([x0, y0, x1, y1], i) => ink(ctx, spline([[x0, y0], [(x0 + x1) / 2 + 6, (y0 + y1) / 2], [x1, y1]], false, 6), 3, { seed: 52 + i, color: c.dressD, taper: true }));
    shape(ctx, spline([[-108, -46], [0, -38], [108, -46], [112, -8], [0, -2], [-112, -8]], true, 6), { fill: c.trim, line: 3.4, seed: 55, grain: 0.25 });
    [[-36], [36]].forEach(([x], i) => shape(ctx, spline([[x - 24, -8], [x + 4, -16], [x + 28, -6], [x + 24, 4], [x - 24, 4]], true, 4), { fill: PAL.ink, line: 0, off: [0, 0], grain: 0, seed: 45 + i }));
  }
  // голова в платке (лёгкий наклон вокруг шеи)
  ctx.save(); ctx.translate(0, -420); ctx.rotate(tilt); ctx.translate(0, 420);
  // накидка платка на плечи с острым концом на груди
  shape(ctx, spline([[-84, -400], [-60, -470], [-48, -540], [0, -566], [48, -540], [60, -470], [84, -400], [40, -352], [0, -330], [-40, -352]], true, 6),
    { fill: c.scarf, line: 4.4, seed: 60, grain: 0.3, breaks: 0.15, shade: [{ pts: [[20, -580], [120, -580], [120, -330], [10, -330]], color: c.scarfD, alpha: 0.5 }] });
  ink(ctx, spline([[-46, -440], [-20, -380], [0, -338]], false, 6), 3, { seed: 63, color: c.scarfD, taper: true });
  ink(ctx, spline([[46, -440], [24, -384], [6, -342]], false, 6), 3, { seed: 64, color: c.scarfD, taper: true });
  // лицо: овал без черт, с мягкой тенью от платка
  const face = ellipse(0, -488, 33, 41, 36);
  shape(ctx, face, { fill: PAL.skin, line: 3.4, seed: 61, grain: 0.12, breaks: 0.25, shade: [{ pts: [[8, -540], [60, -540], [60, -440], [14, -440]], color: '#E2A98A', alpha: 0.6 }] });
  ink(ctx, spline([[-38, -520], [0, -536], [38, -520]], false, 6), 6, { seed: 62, color: c.scarfD, taper: true });
  ctx.restore();
  if (sit) {   // колени под платьем: широкий мягкий холм перед торсом
    shape(ctx, spline([[-190, -215], [-170, -280], [-90, -318], [10, -300], [110, -322], [184, -280], [196, -215], [0, -208]], true, 6),
      { fill: c.dress, line: 4.2, seed: 40, grain: 0.35, breaks: 0.18, shade: [{ pts: [[60, -320], [220, -320], [220, -200], [60, -200]], color: c.dressD, alpha: 0.5 }] });
    shape(ctx, spline([[-192, -232], [0, -224], [196, -232], [196, -214], [0, -206], [-190, -214]], true, 6), { fill: c.trim, line: 3, seed: 41, grain: 0.25 });
  }
  sleeve(ctx, J.F, 80, c);
  drawHand(ctx, J.F.ha[0], J.F.ha[1], J.F.a2, pose.handF || 'open', -1);
  ctx.restore();
  ctx.restore();
}
