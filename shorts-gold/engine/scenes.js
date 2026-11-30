'use strict';
// Painted worlds for the gilded shorts (1080×1920, world units = screen px at zoom 1). No people, no faces.
// Each scene draws its static picture into g (gold through leaf()/goldStroke(), so it also lands in the glint mask)
// and returns { lamps:[[x,y]], origin:[x,y] (where the light starts), anim(g,t,lit) for the moving bits }.

const SKY_BOT = 1100;
function paint(g, path, body, rim, rw = 10, lw = 2.4) { g.fillStyle = body; g.fill(path); if (rim) rimShade(g, path, rim, rw); ink(g, path, lw); }
function archPath(q, x, y, w, h) { q.moveTo(x - w / 2, y); q.lineTo(x - w / 2, y - h * .55); q.quadraticCurveTo(x - w / 2, y - h * .92, x, y - h); q.quadraticCurveTo(x + w / 2, y - h * .92, x + w / 2, y - h * .55); q.lineTo(x + w / 2, y); q.closePath(); }
function crescent(g, x, y, r, rot = -.5) {
  const p = P2(q => { q.arc(x, y, r, 0, TAU); q.moveTo(x + Math.cos(rot) * r * .45 + r * .62, y + Math.sin(rot) * r * .45); q.arc(x + Math.cos(rot) * r * .45, y + Math.sin(rot) * r * .45, r * .62 * 1.0, 0, TAU, true); });
  leaf(g, p, [x - r, y - r, 2 * r, 2 * r], { rule: 'evenodd', lw: 2 }); gpush(x - r * .5, y, r * 2.4, 1);
}
function goldStar(g, x, y, r, n = 8) { const p = P2(q => star8(q, x, y, r, .45, 0, n)); leaf(g, p, [x - r, y - r, 2 * r, 2 * r], { lw: 1.6, rimW: 2 }); gpush(x, y, r * 4, .9); }

let BRIGHT = true;   // day sky (the user asked for bright backgrounds); content.json "night": true keeps the deep ultramarine
function sky(g, R, col, nStars, avoid) {
  if (BRIGHT) { col = '#4f8fd0'; nStars = Math.round(nStars / 3); }
  g.fillStyle = col; g.fillRect(-100, -100, W + 200, SKY_BOT + 300);
  // flat bands, lighter toward the horizon (not a gradient that models form)
  for (let k = 0; k < 4; k++) { g.fillStyle = BRIGHT ? rgba('#cfe6f5', .14 + .1 * k) : rgba('#5a78d0', .05 + .03 * k); g.fillRect(-100, 620 + k * 120, W + 200, SKY_BOT + 300); }
  let n = 0, tries = 0;
  while (n < nStars && tries++ < 4000) {
    const x = 40 + R() * (W - 80), y = 60 + R() * 980, r = 7 + R() * R() * 16;
    if (avoid.some(a => x > a[0] && x < a[2] && y > a[1] && y < a[3])) continue;
    if (r > 13) goldStar(g, x, y, r); else { const p = P2(q => star8(q, x, y, r, .5, 0, 4)); leaf(g, p, [x - r, y - r, 2 * r, 2 * r], { lw: 1.2, rimW: 1.5 }); gpush(x, y, r * 3, .7); }
    n++;
  }
}
function cloud(g, x, y, w, col = LILAC_L, rim = LILAC) {
  const n = Math.max(3, Math.round(w / 60)), r = w / n / 1.6;
  const p = P2(q => { q.moveTo(x - w / 2, y); for (let i = 0; i < n; i++) { const cx = x - w / 2 + (i + .5) * w / n; q.arc(cx, y - r * (i % 2 ? .5 : .8), r * 1.05, Math.PI, 0); } q.lineTo(x + w / 2, y); q.quadraticCurveTo(x, y + r * .7, x - w / 2, y); q.closePath(); });
  paint(g, p, col, rim, 8, 2);
  hiLine(g, [[x - w * .35, y - r * .9], [x - w * .1, y - r * 1.15]], 1.6, .7);
}
function cypress(g, x, y, h, w = 46) {
  const p = P2(q => { q.moveTo(x, y - h); q.bezierCurveTo(x + w * .9, y - h * .55, x + w * .6, y - h * .1, x + w * .3, y); q.lineTo(x - w * .3, y); q.bezierCurveTo(x - w * .6, y - h * .1, x - w * .9, y - h * .55, x, y - h); });
  paint(g, p, VERD, VERD_D, 9);
  hiLine(g, [[x - w * .18, y - h * .82], [x - w * .32, y - h * .45], [x - w * .2, y - h * .12]], 1.6, .55);
  for (let k = 0; k < 4; k++) triad(g, x - w * .1 + (k % 2) * w * .2, y - h * (.25 + k * .17), 2, .8);
}
function fruitTree(g, x, y, r, R, fruitGold = true) {
  shape(g, P2(q => { q.moveTo(x - 9, y); q.lineTo(x - 6, y - r * 1.1); q.lineTo(x + 6, y - r * 1.1); q.lineTo(x + 9, y); q.closePath(); }), WOOD, INK, 2);
  const cy = y - r * 1.25, p = P2(q => { const n = 9; for (let i = 0; i <= n; i++) { const a = i / n * TAU, rr = r * (1 + .08 * Math.sin(i * 2.7)); i ? q.quadraticCurveTo(x + Math.cos(a - TAU / n / 2) * rr * 1.18, cy + Math.sin(a - TAU / n / 2) * rr * 1.08, x + Math.cos(a) * rr, cy + Math.sin(a) * rr) : q.moveTo(x + rr, cy); } q.closePath(); });
  paint(g, p, VERD_L, VERD, 12);
  hiLine(g, [[x - r * .6, cy - r * .3], [x - r * .3, cy - r * .7]], 1.6, .6);
  for (let k = 0; k < 7; k++) { const a = R() * TAU, d = R() * r * .7, fx = x + Math.cos(a) * d, fy = cy + Math.sin(a) * d * .9, fr = 9 + R() * 5;
    if (fruitGold) { leaf(g, P2(q => q.arc(fx, fy, fr, 0, TAU)), [fx - fr, fy - fr, 2 * fr, 2 * fr], { lw: 1.6, rimW: 2 }); gpush(fx, fy, 50, .8); }
    else { shape(g, P2(q => q.arc(fx, fy, fr, 0, TAU)), VERM, INK, 1.6); triad(g, fx - 2, fy - 2, 1.4, .8); } }
  for (let k = 0; k < 6; k++) triad(g, x + (R() - .5) * r * 1.4, cy + (R() - .5) * r * 1.2, 1.8, .7, R());
}
function palm(g, x, y, h, lean, R) {
  const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push([x + lean * h * u * u, y - h * u]); }
  const trunk = tubePath(pts, pts.map((_, i) => 26 - i * 1.6)); paint(g, trunk, WOOD, WOOD_D, 6);
  for (let i = 1; i < 8; i++) { const a = pts[i]; g.strokeStyle = rgba(INK, .7); g.lineWidth = 2; g.beginPath(); g.moveTo(a[0] - 10, a[1] + 3); g.lineTo(a[0] + 10, a[1] - 3); g.stroke(); }
  const top = pts[8];
  for (let k = 0; k < 8; k++) { const a = -Math.PI / 2 + (k - 3.5) * .42 + (R() - .5) * .1, L = h * (.42 + R() * .12), fr = [];
    for (let s = 0; s <= 6; s++) { const u = s / 6; fr.push([top[0] + Math.cos(a) * L * u, top[1] + Math.sin(a) * L * u + L * .55 * u * u * Math.abs(Math.cos(a))]); }
    paint(g, tubePath(fr, fr.map((_, s) => 4 + 22 * Math.sin(Math.PI * Math.min(1, s / 6 + .15)))), VERD, VERD_D, 5, 2); }
  for (let k = 0; k < 5; k++) { const fx = top[0] - 22 + k * 11, fy = top[1] + 16 + (k % 2) * 8, fr = 8;
    leaf(g, P2(q => q.arc(fx, fy, fr, 0, TAU)), [fx - fr, fy - fr, 2 * fr, 2 * fr], { lw: 1.4, rimW: 2 }); gpush(fx, fy, 40, .7); }
}
function minaret(g, x, y, h, s, body = WHITE, rim = '#d8ccb4') {
  const w = 40 * s;
  paint(g, P2(q => q.rect(x - w / 2, y - h, w, h)), body, rim, 8);
  for (const f of [.42, .78]) { const by = y - h * f; paint(g, P2(q => q.rect(x - w * .85, by - 12 * s, w * 1.7, 14 * s)), VERM, VERM_D, 4, 2); pearlLine(g, [[x - w * .75, by - 5 * s], [x + w * .75, by - 5 * s]], 9 * s, 2); }
  paint(g, P2(q => archPath(q, x, y - h * .6, w * .45, 50 * s)), ULTRA_D, null, 0, 2);
  const cap = P2(q => { q.moveTo(x - w * .62, y - h); q.quadraticCurveTo(x - w * .5, y - h - 50 * s, x, y - h - 96 * s); q.quadraticCurveTo(x + w * .5, y - h - 50 * s, x + w * .62, y - h); q.closePath(); });
  leaf(g, cap, [x - w, y - h - 100 * s, 2 * w, 100 * s]); gpush(x, y - h - 50 * s, 120 * s, 1);
  goldStroke(g, P2(q => { q.moveTo(x, y - h - 96 * s); q.lineTo(x, y - h - 126 * s); }), 4 * s);
  crescent(g, x, y - h - 140 * s, 13 * s);
}
// a mosque: white/rose body, tile frieze, gold dome on a drum, a gold-ground arch with a hanging lamp, two minarets
function mosque(g, cx, by, s, o = {}) {
  const body = o.body || '#f1e6d2', rim = o.rim || '#cdbb9c', bw = 380 * s, bh = 210 * s, top = by - bh;
  if (o.minarets !== false) { minaret(g, cx - bw / 2 - 70 * s, by, 470 * s, s, body, rim); minaret(g, cx + bw / 2 + 70 * s, by, 470 * s, s, body, rim); }
  // side domes
  for (const sx of [-1, 1]) { const dx = cx + sx * bw * .33, dy = top, r = 62 * s;
    leaf(g, P2(q => { q.moveTo(dx - r, dy); q.quadraticCurveTo(dx - r, dy - r * 1.2, dx, dy - r * 1.45); q.quadraticCurveTo(dx + r, dy - r * 1.2, dx + r, dy); q.closePath(); }), [dx - r, dy - r * 1.5, 2 * r, r * 1.5]); gpush(dx, dy - r, r * 2.5, .9); }
  // drum + dome
  const dw = 250 * s, dh = 44 * s;
  paint(g, P2(q => q.rect(cx - dw / 2, top - dh, dw, dh)), o.drum || AZUR, AZUR_D, 6);
  for (let i = 0; i < 7; i++) paint(g, P2(q => archPath(q, cx - dw / 2 + (i + .5) * dw / 7, top - 6 * s, 14 * s, 28 * s)), ULTRA_D, null, 0, 1.4);
  const R0 = 128 * s, dt = top - dh, dome = P2(q => { q.moveTo(cx - R0, dt); q.bezierCurveTo(cx - R0 * 1.18, dt - R0 * .95, cx - R0 * .35, dt - R0 * 1.25, cx, dt - R0 * 1.72); q.bezierCurveTo(cx + R0 * .35, dt - R0 * 1.25, cx + R0 * 1.18, dt - R0 * .95, cx + R0, dt); q.closePath(); });
  leaf(g, dome, [cx - R0 * 1.2, dt - R0 * 1.75, R0 * 2.4, R0 * 1.75], { lw: 2.8, rimW: 8 }); gpush(cx - R0 * .3, dt - R0 * .9, R0 * 3, 1.2);
  for (let k = -2; k <= 2; k++) { g.strokeStyle = 'rgba(110,60,5,.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx + k * R0 * .36, dt); g.quadraticCurveTo(cx + k * R0 * .3, dt - R0 * 1.1, cx, dt - R0 * 1.7); g.stroke(); }
  goldStroke(g, P2(q => { q.moveTo(cx, dt - R0 * 1.72); q.lineTo(cx, dt - R0 * 1.72 - 40 * s); }), 5 * s);
  crescent(g, cx, dt - R0 * 1.72 - 58 * s, 18 * s);
  // body
  const B = P2(q => q.rect(cx - bw / 2, top, bw, bh)); paint(g, B, body, rim, 12);
  paint(g, P2(q => q.rect(cx - bw / 2, top, bw, 20 * s)), VERM, VERM_D, 4, 2);
  for (let i = 0; i < 16; i++) { const x = cx - bw / 2 + (i + .5) * bw / 16; const p = P2(q => star8(q, x, top + 10 * s, 6 * s, .5, 0, 4)); g.fillStyle = i % 2 ? WHITE : AZUR_L; g.fill(p); }
  hiLine(g, [[cx - bw / 2 + 6, top + 26 * s], [cx - bw / 2 + 6, by - 8]], 2, .7);
  // windows
  for (const sx of [-1, 1]) for (const k of [.2, .36]) paint(g, P2(q => archPath(q, cx + sx * bw * k, by - 70 * s, 34 * s, 80 * s)), ULTRA_D, null, 0, 2);
  // gold-ground arch with the lamp
  const aw = 120 * s, ah = 168 * s, A = P2(q => archPath(q, cx, by, aw, ah));
  leaf(g, A, [cx - aw / 2, by - ah, aw, ah], { lw: 2.6 }); gpush(cx, by - ah * .7, aw, 1);
  const N = P2(q => archPath(q, cx, by, aw * .66, ah * .8)); paint(g, N, ULTRA_D, null, 0, 2);
  pearlLine(g, [[cx - aw / 2 - 8, by - ah * .5], [cx - aw / 2 - 8, by - 4]], 12 * s, 2.2);
  pearlLine(g, [[cx + aw / 2 + 8, by - ah * .5], [cx + aw / 2 + 8, by - 4]], 12 * s, 2.2);
  const lx = cx, ly = by - ah * .42;
  goldStroke(g, P2(q => { q.moveTo(lx, by - ah * .8); q.lineTo(lx, ly - 22 * s); }), 2 * s, { ink: 1 });
  const lamp = P2(q => { q.moveTo(lx - 20 * s, ly - 18 * s); q.lineTo(lx + 20 * s, ly - 18 * s); q.quadraticCurveTo(lx + 26 * s, ly + 10 * s, lx, ly + 24 * s); q.quadraticCurveTo(lx - 26 * s, ly + 10 * s, lx - 20 * s, ly - 18 * s); q.closePath(); });
  leaf(g, lamp, [lx - 26 * s, ly - 20 * s, 52 * s, 46 * s], { lw: 1.8 });
  return [lx, ly + 2 * s];
}
function ground(g, y, col = VERD, rim = VERD_D, R, flowers = true) {
  const p = P2(q => { q.moveTo(-100, y); for (let x = -100; x <= W + 100; x += 60) q.lineTo(x, y + 8 * Math.sin(x / 140)); q.lineTo(W + 100, H + 100); q.lineTo(-100, H + 100); q.closePath(); });
  paint(g, p, col, rim, 14);
  if (flowers) for (let k = 0; k < 90; k++) { const x = R() * W, yy = y + 40 + R() * (H - y); if (R() < .35) { g.fillStyle = R() < .5 ? VERM : ROSE; g.beginPath(); g.arc(x, yy, 4, 0, TAU); g.fill(); } else triad(g, x, yy, 2.2, .75, R()); }
}
function water(g, x0, y0, x1, y1, col = AZUR, rim = AZUR_D) { const p = P2(q => q.rect(x0, y0, x1 - x0, y1 - y0)); paint(g, p, col, rim, 8); return p; }
// white-lead wave crests (scallops), drifting: drawn each frame
function waves(g, t, x0, y0, x1, y1, rows, sp = 1) {
  g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
  for (let r = 0; r < rows; r++) { const u = (r + .5) / rows, y = y0 + (y1 - y0) * u, w = 34 + 40 * u, off = ((t * 12 * sp * (r % 2 ? 1 : -1)) % w + w) % w;
    g.strokeStyle = `rgba(255,252,238,${.45 + .3 * u})`; g.lineWidth = 1.6 + 1.4 * u; g.beginPath();
    for (let x = x0 - w + off; x < x1 + w; x += w) { g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 8 - 6 * u, x + w, y); } g.stroke(); }
  g.restore();
}
function spireCluster(g, x, by, h, R, col, rim, n = 4) {
  const items = []; for (let k = 0; k < n; k++) items.push([x + (k - (n - 1) / 2) * h * .28 + (R() - .5) * 30, h * (k === Math.floor(n / 2) ? 1 : .45 + R() * .4), (R() - .5) * .3]);
  items.sort((a, b) => b[1] - a[1]);
  for (const [sx, sh, ln] of items) { const p = polyPath(spirePts(sx, by, sh * .38, sh, ln, R), true); paint(g, p, col, rim, 10);
    hiLine(g, [[sx - sh * .12, by - sh * .2], [sx - sh * .05 + ln * sh * .6, by - sh * .8]], 1.6, .55); triad(g, sx, by - sh * .35, 2, .7, R()); }
}

const SCENES = {
  garden(g, R, av) {
    sky(g, R, ULTRA, 30, av);
    crescent(g, 860, 700, 62, -.4);
    cloud(g, 210, 760, 240); cloud(g, 940, 880, 180);
    for (const x of [70, 150, 930, 1010]) cypress(g, x, 1130, 300 + (x % 7) * 10);
    ground(g, 1110, VERD, VERD_D, R);
    const lamp = mosque(g, 540, 1130, .92);
    // long pool with a fountain basin
    const pool = P2(q => { q.moveTo(380, 1150); q.lineTo(700, 1150); q.lineTo(820, 1330); q.lineTo(260, 1330); q.closePath(); }); paint(g, pool, AZUR, AZUR_D, 10);
    leafCord(g, pool, 8);
    paint(g, P2(q => q.ellipse(540, 1245, 54, 18, 0, 0, TAU)), WHITE, '#cdbb9c', 5);
    fruitTree(g, 160, 1300, 95, R); fruitTree(g, 920, 1300, 95, R, false);
    return { lamps: [lamp], origin: lamp, anim(g, t) { waves(g, t, 300, 1165, 780, 1320, 4, .6);
      g.save(); g.strokeStyle = 'rgba(255,252,238,.85)'; g.lineWidth = 3; for (let k = -2; k <= 2; k++) { const ph = (t * 1.6 + k * .3) % 1; g.beginPath(); g.moveTo(540, 1238); g.quadraticCurveTo(540 + k * 18, 1150 - 20 * Math.sin(ph * Math.PI), 540 + k * 40, 1240); g.stroke(); } g.restore(); } };
  },
  desert(g, R, av) {
    sky(g, R, ULTRA_V, 18, av.concat([[300, 600, 780, 1100]]));
    // the gold sun, low, with straight and wavy rays
    const sx = 540, sy = 880, sr = 120;
    for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, L = k % 2 ? 60 : 95, p = P2(q => { q.moveTo(sx + Math.cos(a - .05) * (sr + 8), sy + Math.sin(a - .05) * (sr + 8)); q.lineTo(sx + Math.cos(a) * (sr + L), sy + Math.sin(a) * (sr + L)); q.lineTo(sx + Math.cos(a + .05) * (sr + 8), sy + Math.sin(a + .05) * (sr + 8)); q.closePath(); });
      leaf(g, p, [sx - sr - 100, sy - sr - 100, 2 * sr + 200, 2 * sr + 200], { lw: 1.4, rimW: 2 }); }
    leaf(g, P2(q => q.arc(sx, sy, sr, 0, TAU)), [sx - sr, sy - sr, 2 * sr, 2 * sr], { lw: 3, rimW: 10 }); gpush(sx, sy, 360, 1.3);
    shape(g, P2(q => q.arc(sx, sy, sr * .78, 0, TAU)), null, VERM, 3); pearls(g, sx, sy, sr * .88, 36, 2.6);
    const dune = (y, a, col, rim) => paint(g, P2(q => { q.moveTo(-100, H); q.lineTo(-100, y); for (let x = -100; x <= W + 100; x += 30) q.lineTo(x, y - a * Math.sin(x / 230 + y) - a * .4 * Math.sin(x / 90)); q.lineTo(W + 100, H); q.closePath(); }), col, rim, 16);
    dune(1010, 40, LILAC, LILAC_D); minaret(g, 860, 1000, 210, .6); dune(1080, 50, ROSE, ROSE_D);
    const lamp = [540, 1150];
    // oasis pool and palms
    const pool = P2(q => q.ellipse(540, 1230, 250, 60, 0, 0, TAU)); paint(g, pool, AZUR, AZUR_D, 10); leafCord(g, pool, 7);
    palm(g, 250, 1240, 330, .25, R); palm(g, 830, 1250, 300, -.3, R); palm(g, 130, 1300, 250, .15, R);
    dune(1330, 20, '#c9806e', ROSE_D);
    for (let k = 0; k < 50; k++) triad(g, R() * W, 1360 + R() * 500, 2, .6, R());
    return { lamps: [], origin: [sx, sy], anim(g, t) { waves(g, t, 300, 1180, 790, 1285, 3, .5); } };
  },
  mountains(g, R, av) {
    sky(g, R, ULTRA, 26, av);
    goldStar(g, 200, 700, 34); crescent(g, 880, 690, 50, .3);
    cloud(g, 560, 1000, 220, WHITE, '#cfc7b4');
    spireCluster(g, 180, 1080, 420, R, LILAC_L, LILAC, 5); spireCluster(g, 900, 1080, 460, R, LILAC_L, LILAC, 5);
    spireCluster(g, 60, 1160, 330, R, ROSE, ROSE_D, 3); spireCluster(g, 1020, 1160, 360, R, VERDI, VERDI_D, 3);
    ground(g, 1100, VERD_L, VERD, R);
    const lamp = mosque(g, 540, 1140, .72);
    const riv = [[540, 1160], [420, 1210], [640, 1270], [380, 1330], [700, 1420], [300, 1560], [760, 1760], [500, 1950]];
    const rp = tubePath(catmull(riv, 8), catmull(riv, 8).map((_, i, a) => 18 + 120 * i / a.length)); paint(g, rp, AZUR, AZUR_D, 8);
    cypress(g, 300, 1200, 170, 34); cypress(g, 780, 1200, 190, 36); fruitTree(g, 900, 1330, 80, R); fruitTree(g, 170, 1340, 80, R);
    return { lamps: [lamp], origin: lamp, anim(g, t) { g.save(); g.clip(rp); waves(g, t, 0, 1150, W, 1950, 14, .8); g.restore(); } };
  },
  sea(g, R, av) {
    sky(g, R, ULTRA_D, 34, av.concat([[380, 600, 700, 900]]));
    const mx = 540, my = 760, mr = 100;
    leaf(g, P2(q => q.arc(mx, my, mr, 0, TAU)), [mx - mr, my - mr, 2 * mr, 2 * mr], { lw: 3, rimW: 9 }); gpush(mx, my, 320, 1.3);
    shape(g, P2(q => q.arc(mx, my, mr * .8, 0, TAU)), null, VERM, 2.6); pearls(g, mx, my, mr * .9, 30, 2.4);
    cloud(g, 230, 880, 220); cloud(g, 870, 820, 200);
    const sea = water(g, -100, 1000, W + 100, H + 100, LAPIS, LAPIS_D);
    // the moon's path: a column of leaf strips on the water
    for (let k = 0; k < 14; k++) { const y = 1020 + k * 30 + k * k * 1.5, w = 40 + k * 14 + (k % 2) * 20, p = P2(q => q.rect(mx - w / 2, y, w, 9 + k * .6));
      leaf(g, p, [mx - w / 2, y, w, 12 + k], { lw: 1.4, rimW: 2 }); gpush(mx, y, 60, .6); }
    spireCluster(g, 130, 1130, 300, R, ROSE, ROSE_D, 3);
    // the island with its little mosque
    paint(g, P2(q => { q.moveTo(660, 1110); q.quadraticCurveTo(820, 1020, 1000, 1060); q.quadraticCurveTo(1100, 1090, 1120, 1130); q.lineTo(640, 1130); q.closePath(); }), VERD_L, VERD, 10);
    const lamp = mosque(g, 870, 1090, .42, { minarets: false }); minaret(g, 1010, 1090, 230, .5); cypress(g, 720, 1110, 110, 26);
    return { lamps: [lamp], origin: [mx, my], anim(g, t) { waves(g, t, -100, 1135, W + 100, H, 22, 1); } };
  },
  city(g, R, av) {
    sky(g, R, ULTRA, 24, av);
    crescent(g, 190, 720, 46, -.6);
    cloud(g, 820, 740, 260);
    const lamps = [];
    // far row of houses with gold domes and lit windows
    const far = [[60, 1060, 150, 180, LILAC_L, LILAC], [220, 1060, 130, 230, ROSE, ROSE_D], [860, 1060, 150, 220, AZUR_L, AZUR], [1010, 1060, 140, 170, ROSE, ROSE_D]];
    for (const [x, y, w, h, c, r] of far) { paint(g, P2(q => q.rect(x - w / 2, y - h, w, h)), c, r, 10);
      const d = P2(q => { q.moveTo(x - w * .32, y - h); q.quadraticCurveTo(x - w * .32, y - h - w * .5, x, y - h - w * .62); q.quadraticCurveTo(x + w * .32, y - h - w * .5, x + w * .32, y - h); q.closePath(); }); leaf(g, d, [x - w * .35, y - h - w * .65, w * .7, w * .65]); gpush(x, y - h - w * .3, w, .9);
      for (let k = 0; k < 2; k++) { const wx = x - w * .2 + k * w * .4, wy = y - h * .5; leaf(g, P2(q => archPath(q, wx, wy, 22, 40)), [wx - 11, wy - 40, 22, 40], { lw: 1.6 }); lamps.push([wx, wy - 18]); } }
    minaret(g, 330, 1080, 420, .75, '#f1e6d2', '#cdbb9c'); minaret(g, 760, 1080, 380, .7, '#f1e6d2', '#cdbb9c');
    ground(g, 1080, '#b9a483', '#8a7556', R, false);
    const lamp = mosque(g, 540, 1180, .85, { minarets: false, body: '#e9d4c4' }); lamps.unshift(lamp);
    // near houses at the sides
    for (const [x, w, h, c, r] of [[90, 200, 260, VERDI, VERDI_D], [990, 210, 240, LILAC, LILAC_D]]) { paint(g, P2(q => q.rect(x - w / 2, 1330 - h, w, h)), c, r, 12);
      for (let k = 0; k < 3; k++) { const wx = x - w * .3 + k * w * .3, wy = 1330 - h * .55; leaf(g, P2(q => archPath(q, wx, wy, 26, 48)), [wx - 13, wy - 48, 26, 48], { lw: 1.6 }); } }
    for (let k = 0; k < 9; k++) { const x = 250 + k * 72; paint(g, P2(q => q.rect(x - 4, 1240, 8, 70)), WOOD, WOOD_D, 2, 1.6); goldStar(g, x, 1236, 12); }
    return { lamps, origin: lamp, anim() {} };
  },
};

// ---------------------------------------------------------------- interiors and places for people (floor line ≈ 1250)
const FLOOR = 1250;
function wall(g, col, rim, y1 = FLOOR) { paint(g, P2(q => q.rect(-50, -50, W + 100, y1 + 50)), col, rim, 18);
  // a band of small pointed arches high on the wall (a carved frieze), and a diaper of white-lead triads
  for (let i = 0; i < 14; i++) { const x = 40 + i * 77; paint(g, P2(q => archPath(q, x, 690, 46, 70)), mixHex(col, '#7a4a2a', .22), null, 0, 1.6); }
  leafCord(g, P2(q => { q.moveTo(-50, 700); q.lineTo(W + 50, 700); }), 5);
  for (let y = 760; y < y1 - 160; y += 70) for (let x = 40 + (y / 70 % 2) * 35; x < W; x += 70) triad(g, x, y, 1.6, .35); }
function dado(g, y0, y1) {
  paint(g, P2(q => q.rect(-50, y0, W + 100, y1 - y0)), AZUR_L, AZUR, 6);
  const n = 18, w = W / n; for (let i = 0; i < n; i++) { const x = (i + .5) * w, y = (y0 + y1) / 2; const p = P2(q => star8(q, x, y, w * .38, .5, 0, 8)); g.fillStyle = i % 2 ? WHITE : ULTRA; g.fill(p); ink(g, p, 1.4); }
  leafCord(g, P2(q => { q.moveTo(-50, y0); q.lineTo(W + 50, y0); }), 6);
}
function carpet(g, y0, col = VERM, R) {
  paint(g, P2(q => q.rect(-50, y0, W + 100, H - y0 + 50)), col, mixHex(col, '#000000', .3), 10);
  const b = P2(q => q.rect(60, y0 + 30, W - 120, H - y0)); g.strokeStyle = ULTRA; g.lineWidth = 22; g.stroke(b); ink(g, b, 2);
  for (let k = 0; k < 40; k++) { const x = 90 + R() * (W - 180), y = y0 + 70 + R() * (H - y0 - 100); const p = P2(q => star8(q, x, y, 9, .5, 0, 4)); g.fillStyle = k % 3 ? WHITE : AZUR_L; g.fill(p); }
  pearlLine(g, [[70, y0 + 30], [W - 70, y0 + 30]], 18, 2.4);
}
function windowArch(g, x, yb, w, h, kind, R) {
  const A = P2(q => archPath(q, x, yb, w, h));
  g.save(); g.clip(A);
  g.fillStyle = kind === 'day' ? AZUR : ULTRA; g.fillRect(x - w, yb - h - 10, 2 * w, h + 20);
  if (kind === 'dawn') { g.fillStyle = ROSE; g.fillRect(x - w, yb - h * .35, 2 * w, h); g.fillStyle = LILAC_L; g.fillRect(x - w, yb - h * .18, 2 * w, h);
    const r = w * .26; leaf(g, P2(q => q.arc(x, yb - h * .18, r, Math.PI, 0)), [x - r, yb - h * .18 - r, 2 * r, r], { lw: 2 }); gpush(x, yb - h * .25, 120, 1.2); }
  else if (kind === 'night') { crescent(g, x + w * .15, yb - h * .62, w * .14, -.4); for (let k = 0; k < 7; k++) goldStar(g, x - w * .4 + R() * w * .8, yb - h * .9 + R() * h * .6, 6 + R() * 5); }
  else { cypress(g, x - w * .25, yb, h * .5, 30); fruitTree(g, x + w * .2, yb, w * .2, R); }
  g.restore();
  // lattice and a gold frame
  g.save(); g.clip(A); g.strokeStyle = rgba(INK, .55); g.lineWidth = 2.4;
  for (let k = -6; k <= 6; k++) { g.beginPath(); g.moveTo(x + k * w / 6 - h, yb); g.lineTo(x + k * w / 6 + h, yb - 2 * h); g.moveTo(x + k * w / 6 + h, yb); g.lineTo(x + k * w / 6 - h, yb - 2 * h); g.stroke(); }
  g.restore(); leafCord(g, A, 12);
}
function qandil(g, x, y, top = 0) {
  goldStroke(g, P2(q => { q.moveTo(x, top); q.lineTo(x, y - 30); }), 2.4, { ink: 1 });
  const l = P2(q => { q.moveTo(x - 30, y - 28); q.lineTo(x + 30, y - 28); q.quadraticCurveTo(x + 40, y + 12, x, y + 34); q.quadraticCurveTo(x - 40, y + 12, x - 30, y - 28); q.closePath(); });
  leaf(g, l, [x - 40, y - 30, 80, 66], { lw: 2 }); gpush(x, y, 90, 1);
  pearls(g, x, y + 4, 20, 10, 2);
  return [x, y + 4];
}
function cushion(g, x, y, w, h, col) { const p = P2(q => q.ellipse(x, y, w / 2, h / 2, 0, 0, TAU)); paint(g, p, col, mixHex(col, '#000000', .3), 8); leafCord(g, P2(q => q.ellipse(x, y, w / 2 - 10, h / 2 - 8, 0, 0, TAU)), 2.6, { ink: 1 }); }
Object.assign(SCENES, {
  bedroom(g, R) {
    wall(g, '#e7c9b0', '#c49e80'); dado(g, 1110, 1250);
    windowArch(g, 300, 1090, 300, 420, 'dawn', R);
    // the bed: a low platform with a mattress, a blanket and cushions
    paint(g, P2(q => q.rect(520, 1150, 520, 100)), WOOD, WOOD_D, 8);
    paint(g, P2(q => q.rect(530, 1110, 500, 50)), WHITE, '#cfc5b2', 8);
    cushion(g, 960, 1100, 120, 60, VERDI); cushion(g, 880, 1108, 100, 50, VERM);
    for (let i = 0; i < 6; i++) pearlLine(g, [[540 + i * 80, 1170], [590 + i * 80, 1170]], 10, 2);
    carpet(g, FLOOR, VERM, R);
    const lamp = qandil(g, 770, 860, 0);
    return { lamps: [lamp], origin: [300, 1000], anim() {} };
  },
  mosqueIn(g, R) {
    wall(g, '#efe2cc', '#cdbb9c'); dado(g, 1130, 1250);
    for (const x of [150, 930]) { const A = P2(q => archPath(q, x, 1130, 200, 380)); paint(g, A, '#d9c7a8', '#b29f80', 10); leafCord(g, A, 6);
      paint(g, P2(q => q.rect(x - 116, 760, 22, 370)), WHITE, '#cfc5b2', 4); }
    // the mihrab: a gold-ground arch with a deep niche
    const M1 = P2(q => archPath(q, 540, 1250, 330, 560)); leaf(g, M1, [375, 690, 330, 560], { lw: 3 }); gpush(540, 900, 300, 1.3);
    const M2 = P2(q => archPath(q, 540, 1250, 230, 470)); paint(g, M2, ULTRA_D, null, 0, 2.4);
    for (let k = 0; k < 18; k++) triad(g, 470 + R() * 140, 860 + R() * 340, 1.8, .5, R());
    pearlLine(g, [[540 - 140, 1240], [540 - 140, 960]], 14, 2.4); pearlLine(g, [[540 + 140, 1240], [540 + 140, 960]], 14, 2.4);
    carpet(g, FLOOR, VERDI, R);
    for (let k = 0; k < 4; k++) { const x = 160 + k * 250; paint(g, P2(q => archPath(q, x, 1500, 160, 220)), k % 2 ? VERM : ULTRA, null, 0, 2); }
    const l1 = qandil(g, 540, 1010, 690), l2 = qandil(g, 230, 820, 0), l3 = qandil(g, 850, 820, 0);
    return { lamps: [l1, l2, l3], origin: l1, anim() {} };
  },
  home(g, R) {
    wall(g, '#e9d6bf', '#c7ad8c'); dado(g, 1120, 1250);
    windowArch(g, 780, 1080, 300, 400, 'day', R);
    paint(g, P2(q => q.rect(120, 1180, 360, 70)), WOOD, WOOD_D, 6);
    cushion(g, 200, 1190, 140, 60, VERM); cushion(g, 400, 1190, 140, 60, ULTRA);
    // a low table with a bowl of gold fruit
    paint(g, P2(q => q.rect(500, 1215, 200, 22)), WOOD, WOOD_D, 4); paint(g, P2(q => q.rect(515, 1237, 14, 13)), WOOD_D, null); paint(g, P2(q => q.rect(671, 1237, 14, 13)), WOOD_D, null);
    paint(g, P2(q => { q.moveTo(560, 1215); q.quadraticCurveTo(600, 1250, 640, 1215); q.closePath(); }), AZUR, AZUR_D, 4);
    for (let k = 0; k < 4; k++) { const fx = 575 + k * 17, fy = 1205 - (k % 2) * 8; leaf(g, P2(q => q.arc(fx, fy, 9, 0, TAU)), [fx - 9, fy - 9, 18, 18], { lw: 1.4 }); gpush(fx, fy, 40, .8); }
    carpet(g, FLOOR, VERM, R);
    const lamp = qandil(g, 420, 880, 0);
    return { lamps: [lamp], origin: [780, 950], anim() {} };
  },
  street(g, R, av) {
    sky(g, R, ULTRA, 16, av);
    crescent(g, 900, 700, 44, -.5);
    const houses = [[110, 260, 380, ROSE, ROSE_D], [360, 240, 300, LILAC_L, LILAC], [620, 260, 420, '#efe2cc', '#cdbb9c'], [900, 300, 340, AZUR_L, AZUR]];
    for (const [x, w, h, c, r] of houses) { paint(g, P2(q => q.rect(x - w / 2, FLOOR - h, w, h)), c, r, 12);
      const d = P2(q => archPath(q, x, FLOOR, 70, 130)); paint(g, d, WOOD, WOOD_D, 6); leafCord(g, d, 4);
      for (const sx of [-1, 1]) { const wx = x + sx * w * .28, wy = FLOOR - h * .62; leaf(g, P2(q => archPath(q, wx, wy, 34, 60)), [wx - 17, wy - 60, 34, 60], { lw: 1.6 }); } }
    // an awning of a shop
    paint(g, P2(q => { q.moveTo(470, 1010); q.lineTo(770, 1010); q.lineTo(800, 1070); q.lineTo(440, 1070); q.closePath(); }), VERM, VERM_D, 6);
    for (let i = 0; i < 6; i++) paint(g, P2(q => q.rect(450 + i * 58, 1010, 26, 60)), WHITE, null, 0, 1.2);
    palm(g, 1010, 1260, 300, -.2, R);
    ground(g, FLOOR, '#c9b593', '#9a8566', R, false);
    for (let k = 0; k < 60; k++) { const x = R() * W, y = FLOOR + 20 + R() * (H - FLOOR); g.strokeStyle = rgba(INK, .35); g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 22, 10, 0, 0, TAU); g.stroke(); }
    return { lamps: [[620 - 260 * .28, FLOOR - 420 * .62 - 30], [620 + 260 * .28, FLOOR - 420 * .62 - 30]], origin: [900, 700], anim() {} };
  },
  orchard(g, R, av) {
    sky(g, R, ULTRA, 22, av);
    crescent(g, 840, 720, 50, -.4); cloud(g, 230, 800, 220);
    const lamp = mosque(g, 540, 1100, .5);
    for (const x of [60, 160, 920, 1020]) cypress(g, x, 1180, 280, 44);
    ground(g, 1080, VERD, VERD_D, R);
    fruitTree(g, 250, 1220, 90, R); fruitTree(g, 830, 1220, 90, R, false);
    paint(g, P2(q => { q.moveTo(470, 1110); q.lineTo(610, 1110); q.lineTo(760, H); q.lineTo(320, H); q.closePath(); }), '#d9c7a8', '#b29f80', 8);
    return { lamps: [lamp], origin: lamp, anim() {} };
  },
});
