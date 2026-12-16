// Canvas-drawn sprites: the traveller (back view, walking), date palms, the sun. Ink, paper, one red (his bag), yellow only for light.
import { mulberry } from "/core/lib.js";

export const INK = '#16171b', PAPER = '#ede5cd', RED = '#c4332b', YELLOW = '#dfa443';

// A short knife cut: blunt entry, tapered exit, a little wobble.
export function cut(g, x0, y0, x1, y1, w, R, col, taper = .85) {
  const n = 8, dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len, wob = (R() - .5) * len * .04;
  g.fillStyle = col; g.beginPath();
  for (let i = 0; i <= n; i++) {
    const s = i / n, ww = w * (1 - s * taper) * .5, b = Math.sin(s * Math.PI) * wob;
    g.lineTo(x0 + dx * s + nx * (ww + b), y0 + dy * s + ny * (ww + b));
  }
  for (let i = n; i >= 0; i--) {
    const s = i / n, ww = w * (1 - s * taper) * .5, b = Math.sin(s * Math.PI) * wob;
    g.lineTo(x0 + dx * s - nx * (ww - b), y0 + dy * s - ny * (ww - b));
  }
  g.fill();
}

// The sun: a warm disc crossed by ink dashes, with carved rays fanning out above the horizon.
export function sunCanvas(S = 1024) {
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const g = c.getContext('2d'), R = mulberry(4401), m = S / 2;
  for (let i = 0; i < 56; i++) {
    const a = Math.PI + (i + .5) / 56 * Math.PI + (R() - .5) * .02;
    const r0 = 190 + R() * 30, r1 = 330 + R() * 170;
    cut(g, m + Math.cos(a) * r0, m + Math.sin(a) * r0, m + Math.cos(a) * r1, m + Math.sin(a) * r1, 5 + R() * 4, R, YELLOW);
  }
  g.strokeStyle = YELLOW; g.lineCap = 'round';
  for (let i = 0; i < 3; i++) { g.lineWidth = 4 - i; g.beginPath(); g.arc(m, m, 168 + i * 18, Math.PI * 1.02, Math.PI * 1.98); g.stroke(); }
  g.fillStyle = YELLOW; g.beginPath(); g.arc(m, m, 150, 0, Math.PI * 2); g.fill();
  for (let i = 0; i < 6; i++) { const y = m - 110 + i * 34, w = Math.sqrt(Math.max(0, 150 * 150 - (y - m) ** 2)); cut(g, m - w * .8, y, m + w * .55, y + 2, 6, R, INK); }
  return c;
}

// ------------------------------------------------------------------ the traveller, from behind, walking with a staff
// 8 frames of one stride cycle, each 256×512; the feet stand on the bottom edge, the figure is about 1.8 m of a 2.0 m tile.
// An ordinary man: wrapped head cloth, long robe, staff in the right hand, a red bag at the left hip — the film's one red.
export const TRAV = { TW: 256, TH: 512, N: 8, H: 2.0 };
export function travellerAtlas() {
  const { TW, TH, N } = TRAV, c = document.createElement('canvas'); c.width = TW * N; c.height = TH;
  const g = c.getContext('2d');
  for (let f = 0; f < N; f++) {
    const R = mulberry(9001 + f), ph = f / N * Math.PI * 2, cx = f * TW + TW / 2, s = Math.sin(ph), co = Math.cos(ph);
    const bob = Math.abs(Math.cos(ph)) * 5, top = 46 + bob;
    g.save(); g.beginPath(); g.rect(f * TW, 0, TW, TH); g.clip();
    // legs: the stepping foot lifts and shows its pale sole; the standing one is planted
    for (const side of [-1, 1]) {
      const lift = Math.max(0, side * s) * 26, x = cx + side * 15 + side * 3 * co;
      g.fillStyle = INK; g.beginPath();
      g.moveTo(x - 11, 380 + bob); g.lineTo(x + 11, 380 + bob); g.lineTo(x + 9, TH - 10 - lift); g.lineTo(x - 9, TH - 10 - lift); g.fill();
      g.beginPath(); g.ellipse(x, TH - 8 - lift, 12, 7, 0, 0, 7); g.fill();
      if (lift > 6) cut(g, x - 8, TH - 6 - lift, x + 8, TH - 6 - lift, 5, R, PAPER, .3);
    }
    // the robe: shoulders to a swinging hem
    const sw = s * 9, hemY = 418 + bob;
    g.fillStyle = INK; g.beginPath();
    g.moveTo(cx - 50, 150 + bob); g.quadraticCurveTo(cx - 64, 160 + bob, cx - 66, 200 + bob);
    g.lineTo(cx - 80 + sw, hemY); g.quadraticCurveTo(cx + sw, hemY + 10, cx + 80 + sw, hemY);
    g.lineTo(cx + 66, 200 + bob); g.quadraticCurveTo(cx + 64, 160 + bob, cx + 50, 150 + bob);
    g.quadraticCurveTo(cx, 136 + bob, cx - 50, 150 + bob); g.fill();
    // arms: the left swings, the right holds the staff
    g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = 26;
    g.beginPath(); g.moveTo(cx - 56, 170 + bob); g.quadraticCurveTo(cx - 74, 240 + bob, cx - 70 - s * 10, 300 + bob); g.stroke();
    const hx = cx + 74, hy = 250 + bob;
    g.beginPath(); g.moveTo(cx + 56, 170 + bob); g.quadraticCurveTo(cx + 78, 210 + bob, hx, hy); g.stroke();
    // the staff: from above the shoulder to the ground, planted on the stride
    const stTop = [hx + 6 - s * 10, top - 26], stFoot = [hx + 22 + s * 16, TH - 6 - Math.max(0, -s) * 18];
    g.lineWidth = 9; g.beginPath(); g.moveTo(...stTop); g.lineTo(...stFoot); g.stroke();
    // the head, wrapped in cloth, and the cloth's tail down the back
    g.fillStyle = INK; g.beginPath(); g.ellipse(cx, top + 54, 33, 40, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(cx - 20, top + 80); g.quadraticCurveTo(cx - 10 - s * 6, top + 140, cx - 16 - s * 8, top + 170);
    g.lineTo(cx + 6 - s * 8, top + 168); g.quadraticCurveTo(cx + 4, top + 120, cx + 14, top + 84); g.fill();
    
    // knife work: folds of the cloth, the wraps of the head cloth, the rim of light along both edges
    cut(g, cx - 30, top + 40, cx + 24, top + 18, 4, R, PAPER, .8); cut(g, cx - 26, top + 62, cx + 30, top + 36, 3.5, R, PAPER, .8);
    for (let i = 0; i < 9; i++) {
      const x0 = cx - 50 + R() * 100, y0 = 200 + R() * 60 + bob;
      cut(g, x0, y0, x0 + (x0 - cx) * .18 + sw * .6, y0 + 90 + R() * 90, 3.5 + R() * 2, R, PAPER, .9);
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const u = i / 7, y0 = 170 + u * 230 + bob, x0 = cx + side * (64 + u * 14) + sw * u;
        cut(g, x0, y0, x0 + side * 2 + sw * .1, y0 + 30, 4, R, PAPER, .6);
      }
      cut(g, cx + side * 30, top + 24, cx + side * 36, top + 70, 4, R, PAPER, .6);
      cut(g, cx + side * 46, 152 + bob, cx + side * 62, 176 + bob, 4, R, PAPER, .6);
    }
    // the bag: strap from the right shoulder across the back, satchel at the left hip, flap and a paper stitch line
    g.strokeStyle = RED; g.lineWidth = 7; g.lineCap = 'butt';
    g.beginPath(); g.moveTo(cx + 44, 156 + bob); g.lineTo(cx - 58, 296 + bob + s * 3); g.stroke();
    const bx = cx - 72 - s * 4, by = 296 + bob + Math.abs(s) * 4;
    g.fillStyle = RED; g.beginPath(); g.moveTo(bx - 26, by); g.lineTo(bx + 26, by); g.lineTo(bx + 24, by + 52); g.quadraticCurveTo(bx, by + 60, bx - 24, by + 52); g.fill();
    g.fillStyle = '#7e2229'; g.beginPath(); g.moveTo(bx - 26, by); g.lineTo(bx + 26, by); g.lineTo(bx + 20, by + 24); g.lineTo(bx - 20, by + 24); g.fill();
    g.fillStyle = PAPER; for (let i = 0; i < 6; i++) g.fillRect(bx - 18 + i * 7, by + 27, 3, 1.6);
    g.restore();
  }
  return c;
}

// ------------------------------------------------------------------ date palms, 4 variants of 256×512, foot at bottom centre
export function palmAtlas() {
  const TW = 256, TH = 512, N = 4, c = document.createElement('canvas'); c.width = TW * N; c.height = TH;
  const g = c.getContext('2d');
  for (let v = 0; v < N; v++) {
    const R = mulberry(311 + v * 7), ox = v * TW + TW / 2, lean = (R() - .5) * 50, topY = 120 + R() * 40;
    const tx = ox + lean;
    g.fillStyle = INK; g.beginPath();
    g.moveTo(ox - 13, TH); g.quadraticCurveTo(ox + lean * .2 - 10, (TH + topY) / 2, tx - 7, topY);
    g.lineTo(tx + 7, topY); g.quadraticCurveTo(ox + lean * .2 + 10, (TH + topY) / 2, ox + 13, TH); g.fill();
    for (let y = TH - 14; y > topY + 10; y -= 13) { const u = (TH - y) / (TH - topY), x = ox + lean * u * u; cut(g, x - 10, y, x + 9, y - 3, 2.6, R, PAPER, .5); }
    const fr = 11 + Math.floor(R() * 4);
    for (let i = 0; i < fr; i++) {
      const a = -Math.PI + (i / (fr - 1)) * Math.PI + (R() - .5) * .25, L = 90 + R() * 40, droop = 40 + R() * 50;
      const ex = tx + Math.cos(a) * L, ey = topY + Math.sin(a) * L * .55 + droop;
      g.strokeStyle = INK; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.moveTo(tx, topY); g.quadraticCurveTo(tx + Math.cos(a) * L * .6, topY + Math.sin(a) * L * .7, ex, ey); g.stroke();
      for (let k = 1; k < 12; k++) {
        const u = k / 12, px = tx + (ex - tx) * u, py = topY + Math.sin(a) * L * .7 * 2 * u * (1 - u) + (ey - topY) * u * u;
        g.lineWidth = 3.5; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a + 1.2) * 18 * (1 - u * .5), py + 14 + R() * 6); g.stroke();
        g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a - 1.2) * 18 * (1 - u * .5), py + 14 + R() * 6); g.stroke();
      }
      cut(g, tx + Math.cos(a) * 14, topY + 6, tx + Math.cos(a) * L * .55, topY + Math.sin(a) * L * .4 + droop * .3, 2.4, R, PAPER, .9);
    }
    g.fillStyle = INK; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(tx - 10 + R() * 20, topY + 12 + R() * 10, 6, 0, 7); g.fill(); }
  }
  return c;
}

// The dog at the threshold (al-Kahf 18:18): lying in profile, forelegs stretched forward, head raised. Ink, cut with paper rim lines.
export function dogCanvas() {
  const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), R = mulberry(1818);
  g.fillStyle = INK; g.beginPath();
  // body: haunch at right, chest at left, lying on the ground (y = 236)
  g.moveTo(468, 236); g.bezierCurveTo(500, 200, 470, 150, 420, 146);   // haunch
  g.bezierCurveTo(360, 140, 260, 150, 200, 150);                        // back
  g.bezierCurveTo(176, 138, 168, 108, 160, 84);                         // neck up
  g.lineTo(150, 62); g.lineTo(140, 40); g.lineTo(130, 64);              // ear
  g.bezierCurveTo(112, 66, 96, 76, 70, 88);                             // skull to muzzle
  g.lineTo(58, 100); g.bezierCurveTo(70, 112, 100, 112, 122, 112);      // muzzle, jaw
  g.bezierCurveTo(132, 140, 150, 170, 150, 200);                        // throat, chest
  g.lineTo(40, 214); g.lineTo(26, 226); g.lineTo(34, 236);              // forelegs stretched forward, paws
  g.lineTo(468, 236); g.fill();
  // tail resting on the ground
  g.beginPath(); g.moveTo(470, 226); g.bezierCurveTo(500, 230, 506, 236, 510, 236); g.lineTo(470, 236); g.fill();
  // paper rim along the back, the head and the stretched legs: light from the cave mouth
  const rim = [[420, 150, 210, 156], [200, 154, 170, 96], [150, 70, 80, 90], [150, 206, 50, 218], [140, 222, 40, 230]];
  for (const [x0, y0, x1, y1] of rim) cut(g, x0, y0 + 4, x1, y1 + 4, 3.2, R, PAPER, .6);
  for (let i = 0; i < 40; i++) { const x = 220 + R() * 230, y = 170 + R() * 55; cut(g, x, y, x + 10 + R() * 14, y + (R() - .5) * 3, 1.6, R, PAPER); }
  g.fillStyle = PAPER; g.beginPath(); g.arc(104, 84, 4, 0, 7); g.fill();   // the eye: open (18:18 «ты решил бы, что они бодрствуют»)
  return c;
}
