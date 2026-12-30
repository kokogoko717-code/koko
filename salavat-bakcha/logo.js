// «Коом Академиясы» логотиби: он желек = биримдик (коом), ачык китеп = билим, өсүп чыккан кочкор мүйүз оюм = өсүү жана улут, жылдыз = максат.
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sg = (t, a, b) => cl((t - a) / (b - a)), eo = t => 1 - Math.pow(1 - cl(t), 3), back = t => { t = cl(t) - 1; return 1 + t * t * (2.7 * t + 1.7); };
export const RING = i => { const a = -Math.PI / 2 + i * Math.PI / 5; return [Math.cos(a) * 268, Math.sin(a) * 268, a]; };
export function emblem(g, x, y, s, t, C = {}) {
  const gold = C.gold || '#f3c75f', gold2 = C.gold2 || '#c98f2b', cream = C.cream || '#fff6e0', green = C.green || '#35c58a';
  g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = 'round'; g.lineJoin = 'round';
  // он желек
  for (let i = 0; i < 10; i++) { const [px, py, a] = RING(i), u = back(sg(t, .75 + i * .06, 1.3 + i * .06)); if (u <= 0) continue; g.save(); g.translate(px, py); g.rotate(a + Math.PI / 2); g.scale(u, u);
    const p = () => { g.beginPath(); g.moveTo(0, -46); g.bezierCurveTo(44, -14, 40, 26, 0, 46); g.bezierCurveTo(-40, 26, -44, -14, 0, -46); g.closePath(); };
    p(); g.fillStyle = i % 2 ? green : gold; g.fill(); g.save(); p(); g.clip(); g.fillStyle = i % 2 ? '#1f9468' : gold2; g.fillRect(0, -60, 60, 120); g.restore(); g.restore(); }
  // шакек
  g.strokeStyle = gold; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 200, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * eo(sg(t, 1.2, 2.1))); if (t > 1.2) g.stroke();
  // китеп
  const b = back(sg(t, 1.5, 2.15)); if (b > 0) { g.save(); g.translate(0, 112); g.scale(b * .88, b * .88);
    for (const d of [-1, 1]) { g.save(); g.scale(d, 1);
      g.beginPath(); g.moveTo(0, 32); g.bezierCurveTo(40, 2, 100, 0, 146, 18); g.lineTo(146, -52); g.bezierCurveTo(100, -72, 40, -68, 0, -36); g.closePath(); g.fillStyle = d < 0 ? cream : '#f0dfb6'; g.fill();
      g.strokeStyle = gold2; g.lineWidth = 4; for (const k of [0, 1]) { g.beginPath(); g.moveTo(24, -20 + k * 24); g.bezierCurveTo(56, -40 + k * 24, 96, -42 + k * 24, 124, -33 + k * 24); g.stroke(); }
      g.beginPath(); g.moveTo(0, 48); g.bezierCurveTo(44, 18, 104, 16, 158, 36); g.strokeStyle = gold; g.lineWidth = 9; g.stroke(); g.restore(); }
    g.restore(); }
  // кочкор мүйүз өсүмдүк
  const pth = (fn, len, u, w, col) => { if (u <= 0) return; g.setLineDash([len * u, len * 2]); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); fn(); g.stroke(); g.setLineDash([]); };
  const u1 = eo(sg(t, 1.95, 2.6)), u2 = eo(sg(t, 2.25, 3.05));
  pth(() => { g.moveTo(0, 70); g.lineTo(0, -92); }, 162, u1, 15, green);
  for (const d of [-1, 1]) { pth(() => { g.moveTo(0, 46); g.bezierCurveTo(d * 20, -30, d * 128, -30, d * 126, -84 + 30); g.bezierCurveTo(d * 124, -96, d * 62, -96, d * 64, -58); g.bezierCurveTo(d * 66, -40, d * 90, -42, d * 90, -58); }, 330, u2, 14, green);
    pth(() => { g.moveTo(0, -40); g.bezierCurveTo(d * 6, -100, d * 72, -104, d * 68, -132); g.bezierCurveTo(d * 64, -152, d * 34, -146, d * 38, -126); }, 190, u2, 12, gold); }
  // жылдыз
  const st = back(sg(t, 2.8, 3.25)); if (st > 0) { g.save(); g.translate(0, -132); g.rotate((1 - cl(st)) * 1.2); g.scale(st, st); g.fillStyle = gold; g.shadowColor = 'rgba(255,220,120,.9)'; g.shadowBlur = 26; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 - Math.PI / 2, r = i % 2 ? 17 : 32; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.restore(); }
  g.restore();
}
