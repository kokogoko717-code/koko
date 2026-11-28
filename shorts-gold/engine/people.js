'use strict';
// People in the miniature manner: flat robes inside firm ink, white-lead highlights, gold trim; faces in three-quarter profile.
// A figure is a small rig (hip, torso, head, two arms, two legs) posed by named poses; poses blend over time.
// Ordinary believers only — never the Prophet ﷺ, his family or companions, nor angels.
// figure = { kind: man|woman|child|elder, x, y (feet), dir (1 faces right), s (scale), robe, cloak, keys: [[t, pose], ...] }

const POSES = {   // degrees: hy hip height, ta torso lean (+ forward), ha head nod (+ down), fa/fe front arm (from down, + forward)/elbow, ba/be back arm,
                  // fl/fk front leg thigh (from down, + forward)/knee bend, bl/bk back leg, rot whole-body rotation, dy lift
  stand:   { hy: 94, ta: 0, ha: 0, fa: 6, fe: 12, ba: -4, be: 10, fl: 2, fk: 0, bl: -2, bk: 0 },
  look:    { hy: 94, ta: -4, ha: -14, fa: 4, fe: 10, ba: -6, be: 8, fl: 2, fk: 0, bl: -2, bk: 0 },
  dua:     { hy: 94, ta: 2, ha: 8, fa: 34, fe: 100, ba: 28, be: 104, fl: 2, fk: 0, bl: -2, bk: 0 },
  give:    { hy: 94, ta: 6, ha: 6, fa: 78, fe: 8, ba: 6, be: 14, fl: 6, fk: 2, bl: -6, bk: 4 },
  receive: { hy: 94, ta: 4, ha: 10, fa: 52, fe: 40, ba: 48, be: 44, fl: 2, fk: 0, bl: -2, bk: 0 },
  hug:     { hy: 94, ta: 8, ha: 4, fa: 70, fe: 50, ba: 60, be: 60, fl: 6, fk: 0, bl: -4, bk: 0 },
  walkA:   { hy: 92, ta: 3, ha: 0, fa: -16, fe: 18, ba: 18, be: 14, fl: 20, fk: 6, bl: -18, bk: 20 },
  walkB:   { hy: 92, ta: 3, ha: 0, fa: 18, fe: 14, ba: -16, be: 18, fl: -18, fk: 20, bl: 20, bk: 6 },
  hands:   { hy: 94, ta: 0, ha: 4, fa: 20, fe: 70, ba: 16, be: 74, fl: 2, fk: 0, bl: -2, bk: 0 },     // hands on the chest (qiyam)
  ruku:    { hy: 92, ta: 88, ha: 2, fa: -6, fe: 0, ba: -2, be: 0, fl: 0, fk: 0, bl: 0, bk: 0 },
  sujud:   { hy: 52, ta: 116, ha: -12, fa: 60, fe: 30, ba: 56, be: 32, fl: 15, fk: 103, bl: 12, bk: 100 },
  kneel:   { hy: 24, ta: 0, ha: 4, fa: 14, fe: 30, ba: 10, be: 34, fl: 92, fk: 180, bl: 88, bk: 178 },
  kneelDua:{ hy: 24, ta: 2, ha: 8, fa: 34, fe: 100, ba: 28, be: 104, fl: 92, fk: 180, bl: 88, bk: 178 },
  read:    { hy: 24, ta: 14, ha: 22, fa: 56, fe: 34, ba: 50, be: 40, fl: 92, fk: 180, bl: 88, bk: 178 },
  sitBed:  { hy: 50, ta: -2, ha: 4, fa: 12, fe: 40, ba: 8, be: 36, fl: 88, fk: 88, bl: 84, bk: 90 },
  sitDua:  { hy: 50, ta: 0, ha: 8, fa: 34, fe: 100, ba: 28, be: 104, fl: 88, fk: 88, bl: 84, bk: 90 },
  stretch: { hy: 50, ta: -6, ha: -18, fa: 160, fe: 10, ba: 150, be: 14, fl: 88, fk: 88, bl: 84, bk: 90 },
  sleep:   { hy: 20, ta: 0, ha: 0, fa: 20, fe: 30, ba: 14, be: 30, fl: 10, fk: 14, bl: 6, bk: 18, rot: -90, dx: 50, dy: 54 },
  carry:   { hy: 94, ta: 4, ha: 6, fa: 40, fe: 70, ba: 36, be: 74, fl: 2, fk: 0, bl: -2, bk: 0 },
};
const SKIN = ['#f1d2b6', '#e2b48f', '#c99470', '#f4dcc4'];
function poseAt(keys, t) {
  if (!keys || !keys.length) return { ...POSES.stand };
  let i = 0; while (i < keys.length - 1 && t >= keys[i + 1][0]) i++;
  const a = POSES[keys[i][1]] || POSES.stand;
  if (i === keys.length - 1) return walkCycle(keys[i][1], t, a);
  const b = POSES[keys[i + 1][1]] || POSES.stand, u = eio(seg(t, keys[i + 1][0] - .7, keys[i + 1][0]));
  const A = walkCycle(keys[i][1], t, a), B = walkCycle(keys[i + 1][1], t, b), o = {};
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) o[k] = lerp(A[k] ?? 0, B[k] ?? 0, u);
  return o;
}
function walkCycle(name, t, p) { if (name !== 'walk') return p; const u = .5 + .5 * Math.sin(t * 4.2), o = {}; for (const k in POSES.walkA) o[k] = lerp(POSES.walkA[k], POSES.walkB[k], u); return o; }

const D2R = Math.PI / 180;
const dirv = a => [Math.sin(a * D2R), Math.cos(a * D2R)];    // 0 = straight down, + toward the front (+x)
function rig(p) {
  const T = 72, UA = 38, LA = 36, TH = 47, SH = 46;
  const H = [0, -p.hy], ta = p.ta * D2R, up = [Math.sin(ta), -Math.cos(ta)];
  const N = [H[0] + up[0] * T, H[1] + up[1] * T], S = [H[0] + up[0] * T * .86, H[1] + up[1] * T * .86];
  const hd = (p.ta + p.ha) * D2R, Hc = [N[0] + Math.sin(hd) * 24, N[1] - Math.cos(hd) * 24];
  const arm = (a, e) => { const v = dirv(a), E = [S[0] + v[0] * UA, S[1] + v[1] * UA], w = dirv(a + e); return [S, E, [E[0] + w[0] * LA, E[1] + w[1] * LA]]; };
  const leg = (l, k) => { const v = dirv(l), K = [H[0] + v[0] * TH, H[1] + v[1] * TH], w = dirv(l - k); return [H, K, [K[0] + w[0] * SH, K[1] + w[1] * SH]]; };
  return { H, N, S, Hc, hd, front: arm(p.fa, p.fe), back: arm(p.ba, p.be), lf: leg(p.fl, p.fk), lb: leg(p.bl, p.bk), up };
}
function limb(g, pts, w0, w1, col, rim) { const p = tubePath(pts, [w0, (w0 + w1) / 2, w1]); g.fillStyle = col; g.fill(p); rimShade(g, p, rim, 5); ink(g, p, 2.2); maskErase(g, p); return p; }
function headGear(g, F, r) {
  if (F.kind === 'woman') {   // a headscarf that frames the face and falls over the shoulders
    const p = P2(q => { q.moveTo(-r * 1.15, r * .2); q.bezierCurveTo(-r * 1.3, -r * 1.5, r * 1.25, -r * 1.6, r * 1.2, -r * .1); q.bezierCurveTo(r * 1.25, r * .9, r * .9, r * 1.5, r * .5, r * 2.1);
      q.lineTo(-r * 1.4, r * 2.2); q.bezierCurveTo(-r * 1.5, r * 1.2, -r * 1.3, r * .7, -r * 1.15, r * .2); q.closePath(); });
    g.fillStyle = F.scarf || LILAC; g.fill(p); rimShade(g, p, F.scarfD || LILAC_D, 5); ink(g, p, 2.2); maskErase(g, p);
    hiLine(g, [[-r * .9, -r * .9], [-r * .2, -r * 1.3]], 1.8, .7);
    return;
  }
  if (F.kind === 'child') { const hair = P2(q => { q.arc(0, -r * .1, r * 1.04, Math.PI * 1.02, Math.PI * 2.02); q.quadraticCurveTo(r * .2, -r * .55, -r * 1.02, -r * .05); q.closePath(); });
    g.fillStyle = '#4a2c18'; g.fill(hair); ink(g, hair, 1.8); maskErase(g, hair); return; }
  // turban (man, elder): white wraps with a gold band
  const tb = P2(q => { q.moveTo(-r * 1.08, -r * .25); q.bezierCurveTo(-r * 1.2, -r * 1.55, r * 1.2, -r * 1.6, r * 1.06, -r * .3); q.quadraticCurveTo(0, -r * .5, -r * 1.08, -r * .25); q.closePath(); });
  g.fillStyle = F.turban || WHITE; g.fill(tb); rimShade(g, tb, '#c9bfae', 5); ink(g, tb, 2.2); maskErase(g, tb);
  g.strokeStyle = rgba(INK, .55); g.lineWidth = 1.6; for (const k of [.55, .9]) { g.beginPath(); g.moveTo(-r * 1.02, -r * k); g.quadraticCurveTo(0, -r * (k + .55), r * 1.0, -r * (k - .05)); g.stroke(); }
  leafCord(g, P2(q => { q.moveTo(-r * .95, -r * .42); q.quadraticCurveTo(0, -r * .62, r * .95, -r * .45); }), 3.2, { ink: 1.4 });
}
function face(g, F, r) {
  const skin = F.skin || SKIN[0], f = P2(q => q.ellipse(0, 0, r * .86, r, 0, 0, TAU));
  g.fillStyle = skin; g.fill(f); rimShade(g, f, mixHex(skin, '#8a5030', .25), 3); ink(g, f, 2); maskErase(g, f);
  if (F.kind === 'man' || F.kind === 'elder') {   // beard
    const b = P2(q => { q.moveTo(-r * .8, r * .05); q.quadraticCurveTo(-r * .7, r * 1.35, r * .25, r * 1.25); q.quadraticCurveTo(r * .85, r * .9, r * .82, r * .15); q.quadraticCurveTo(r * .4, r * .55, r * .3, r * .5); q.quadraticCurveTo(0, r * .35, -r * .8, r * .05); q.closePath(); });
    g.fillStyle = F.kind === 'elder' ? '#e8e2d6' : '#3a2416'; g.fill(b); ink(g, b, 1.6); maskErase(g, b);
  }
  // three-quarter face turned toward the front (+x): eye, brow, nose, mouth, a touch of rose
  const ex = r * .32, ey = -r * .12;
  g.fillStyle = '#2a170d'; g.beginPath(); g.ellipse(ex, ey, r * .1, r * .13, 0, 0, TAU); g.fill();
  g.beginPath(); g.ellipse(-r * .18, ey, r * .08, r * .11, 0, 0, TAU); g.fill();
  g.strokeStyle = '#4a2a18'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(ex - r * .16, ey - r * .26); g.quadraticCurveTo(ex, ey - r * .34, ex + r * .18, ey - r * .26); g.stroke();
  g.beginPath(); g.moveTo(-r * .32, ey - r * .25); g.quadraticCurveTo(-r * .18, ey - r * .32, -r * .05, ey - r * .26); g.stroke();
  g.beginPath(); g.moveTo(r * .62, -r * .02); g.quadraticCurveTo(r * .82, r * .25, r * .6, r * .3); g.stroke();
  if (F.kind === 'woman' || F.kind === 'child') { g.strokeStyle = '#b5523e'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(r * .22, r * .55); g.quadraticCurveTo(r * .38, r * .64, r * .52, r * .54); g.stroke();
    g.fillStyle = 'rgba(217,122,138,.38)'; g.beginPath(); g.arc(r * .05, r * .32, r * .2, 0, TAU); g.fill(); }
  hiLine(g, [[-r * .5, -r * .6], [-r * .1, -r * .82]], 1.6, .55);
}
// draws the figure at film time t; returns the world position of its hands (for props)
function drawFigure(g, F, t) {
  const p = poseAt(F.keys, t), R = rig(p), s = F.s || 2.3, kidk = F.kind === 'child' ? .68 : 1;
  const robe = F.robe || VERM, robeD = mixHex(robe, '#000000', .3), robeL = mixHex(robe, '#ffffff', .18), cloak = F.cloak || ULTRA, cloakD = mixHex(cloak, '#000000', .32);
  g.save(); g.translate(F.x, F.y); g.scale((F.dir || 1) * s * kidk, s * kidk); g.translate(p.dx || 0, -(p.dy || 0)); if (p.rot) g.rotate(p.rot * D2R);
  // back arm and back leg, darker
  limb(g, R.lb, 32, 22, robeD, mixHex(robeD, '#000000', .2)); foot(g, R.lb[2], p);
  limb(g, R.back, 17, 13, cloakD, mixHex(cloakD, '#000000', .2)); hand(g, R.back[2], F);
  // front leg, then the robe's skirt when the figure stands, then the torso
  limb(g, R.lf, 34, 24, robe, robeD); foot(g, R.lf[2], p);
  if (p.hy > 80) { const k1 = R.lf[2], k2 = R.lb[2], hw = 30, sk = P2(q => { q.moveTo(R.H[0] - hw, R.H[1] - 6); q.lineTo(R.H[0] + hw, R.H[1] - 6);
      q.lineTo(Math.max(k1[0], k2[0]) + 22, Math.max(k1[1], k2[1]) - 8); q.quadraticCurveTo((k1[0] + k2[0]) / 2, Math.max(k1[1], k2[1]) - 2, Math.min(k1[0], k2[0]) - 22, Math.max(k1[1], k2[1]) - 8); q.closePath(); });
    g.fillStyle = robe; g.fill(sk); rimShade(g, sk, robeD, 8); ink(g, sk, 2.4); maskErase(g, sk);
    leafCord(g, P2(q => { q.moveTo(Math.min(k1[0], k2[0]) - 20, Math.max(k1[1], k2[1]) - 14); q.quadraticCurveTo((k1[0] + k2[0]) / 2, Math.max(k1[1], k2[1]) - 8, Math.max(k1[0], k2[0]) + 20, Math.max(k1[1], k2[1]) - 14); }), 4.5, { ink: 1.6 });
    pearlLine(g, [[R.H[0] - 6, R.H[1] + 10], [(k1[0] + k2[0]) / 2 - 4, Math.max(k1[1], k2[1]) - 26]], 12, 1.8, .8); }
  // cloak over the back shoulder
  const cl = tubePath([R.N, [(R.H[0] * .6 + R.N[0] * .4) - R.up[1] * 0, (R.H[1] * .6 + R.N[1] * .4)], [R.H[0] - 4, R.H[1] + 4]], [34, 46, 36]);
  g.save(); g.translate(-14, 2); g.fillStyle = cloak; g.fill(cl); rimShade(g, cl, cloakD, 7); ink(g, cl, 2.2); maskErase(g, cl); g.restore();
  const tor = tubePath([R.H, [(R.H[0] + R.N[0]) / 2, (R.H[1] + R.N[1]) / 2], R.N], [54, 50, 34]);
  g.fillStyle = robe; g.fill(tor); rimShade(g, tor, robeD, 8); ink(g, tor, 2.4); maskErase(g, tor);
  leafCord(g, P2(q => { const a = R.H, b = R.N, mx = a[0] + (b[0] - a[0]) * .28, my = a[1] + (b[1] - a[1]) * .28, nx = -R.up[1] * 24, ny = R.up[0] * 24; q.moveTo(mx - nx, my - ny); q.lineTo(mx + nx, my + ny); }), 5, { ink: 1.8 });
  hiLine(g, [[R.N[0] - 10, R.N[1] + 10], [R.H[0] - 14, R.H[1] - 10]], 2, .55);
  // head
  g.save(); g.translate(R.Hc[0], R.Hc[1]); g.rotate(R.hd * .7);
  const r = 20; const neck = P2(q => q.rect(-7, r * .5, 14, 14)); g.fillStyle = F.skin || SKIN[0]; g.fill(neck); maskErase(g, neck);
  if (F.kind === 'woman') headGear(g, F, r);
  face(g, F, r);
  if (F.kind !== 'woman') headGear(g, F, r);
  else { const fr = P2(q => { q.ellipse(0, 0, r * .98, r * 1.12, 0, Math.PI * 1.05, Math.PI * 1.95); }); g.strokeStyle = F.scarfD || LILAC_D; g.lineWidth = 4; g.stroke(fr); }
  g.restore();
  // front arm on top
  limb(g, R.front, 18, 14, robeL, robe); hand(g, R.front[2], F);
  g.restore();
  const M = new DOMMatrix().translate(F.x, F.y).scale((F.dir || 1) * s * kidk, s * kidk).translate(p.dx || 0, -(p.dy || 0)).rotate(p.rot || 0);
  const w = pt => { const q = new DOMPoint(pt[0], pt[1]).matrixTransform(M); return [q.x, q.y]; };
  return { hand: w(R.front[2]), hand2: w(R.back[2]), head: w(R.Hc) };
}
function hand(g, h, F) { const p = P2(q => q.arc(h[0], h[1], 7.5, 0, TAU)); g.fillStyle = F.skin || SKIN[0]; g.fill(p); ink(g, p, 1.6); maskErase(g, p); }
function foot(g, f, p) { if (p.hy < 40 && !p.rot) return; const q = P2(o => o.ellipse(f[0] + 6, f[1] - 3, 13, 6, 0, 0, TAU)); g.fillStyle = INK; g.fill(q); maskErase(g, q); }
// props held in a hand
function drawProp(g, kind, at, t) {
  const [x, y] = at;
  if (kind === 'stone') { const p = P2(q => { q.moveTo(x - 26, y + 4); q.quadraticCurveTo(x - 30, y - 30, x + 2, y - 34); q.quadraticCurveTo(x + 34, y - 30, x + 28, y + 4); q.closePath(); }); paint(g, p, ASH, ASH_D, 6); hiLine(g, [[x - 14, y - 22], [x, y - 28]], 1.6, .6); maskErase(g, p); }
  if (kind === 'coin') { const r = 13; leaf(g, P2(q => q.arc(x + 4, y - 6, r, 0, TAU)), [x - r, y - r - 6, 2 * r + 8, 2 * r], { lw: 1.6, rimW: 2 }); gpush(x, y - 6, 60, 1.2); }
  if (kind === 'bread') { const p = P2(q => q.ellipse(x + 10, y - 4, 26, 15, -.2, 0, TAU)); paint(g, p, '#d9a25e', '#9a6424', 6); triad(g, x + 6, y - 8, 1.6, .8); maskErase(g, p); }
  if (kind === 'book') { const p = P2(q => { q.moveTo(x - 30, y - 6); q.lineTo(x, y + 4); q.lineTo(x + 30, y - 6); q.lineTo(x + 30, y - 26); q.lineTo(x, y - 16); q.lineTo(x - 30, y - 26); q.closePath(); });
    paint(g, p, VELL, '#c9b48a', 4, 2); maskErase(g, p); leafCord(g, P2(q => { q.moveTo(x, y + 4); q.lineTo(x, y - 16); }), 2.4, { ink: 1 }); }
  if (kind === 'water') { const p = P2(q => { q.moveTo(x - 12, y - 30); q.lineTo(x + 12, y - 30); q.lineTo(x + 16, y); q.lineTo(x - 16, y); q.closePath(); }); leaf(g, p, [x - 16, y - 30, 32, 30], { lw: 1.6 }); gpush(x, y - 15, 50, 1); }
}
