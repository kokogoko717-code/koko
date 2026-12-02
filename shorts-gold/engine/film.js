'use strict';
// Gilded-illumination short (1080×1920): one painted world per video, the Arabic laid in gold leaf inside an illuminated
// cartouche (bole first, then gold), the gold dark at first and lit when the dua is recited (rings from the lamp, then a band
// of light that follows the reading right → left), Russian on a fixed vellum scroll. render(t) depends only on t.

let TL, CT, DUR, AR, SCN, WORLD, WL, WD, MW, SCR, SCRD, MS, TXT = [], SC, ART;
const CART = { x0: 110, x1: 970, y0: 150 };
const SCROLL = { x0: 70, x1: 1010, y0: 1335, y1: 1605 };

function resetCtx(g) { if (g.reset) g.reset(); g.__gp = g.__sp = g.__paint = g.__gf = g.__gff = null; }
function lightAt(lights, x, y) {
  let v = 0; for (const L of lights) {
    if (L.type === 'r') { const d = Math.hypot(x - L.x, y - L.y) / L.r; if (d < 1) v += L.a * Math.pow(1 - d, 1.4); }
    else if (L.type === 'b') { const d = ((x - L.x) * L.nx + (y - L.y) * L.ny) / L.w; v += L.a * Math.exp(-d * d); }
    else if (L.type === 'o') { const d = (Math.hypot(x - L.x, y - L.y) - L.rad) / L.w; v += L.a * Math.exp(-d * d); }
  } return v;
}
let MC, MCg, GW, GWg, GWD, GWI;
function glintPass(M, lights, amb) {   // from the Lemo-Opuscar gilded-illumination demo (per leaf square, capped gold tone)
  const md = MCg.getImageData(0, 0, W, H).data, img = ctx.getImageData(0, 0, W, H), fd = img.data;
  if (!GW) { GW = cnv(W / 4, H / 4); GWg = GW.getContext('2d'); GWD = new Float32Array(W / 4 * H / 4); GWI = GWg.createImageData(W / 4, H / 4); }
  GWD.fill(0); const QW = W / 4;
  const inv = M.inverse(), ia = inv.a, ib = inv.b, ic = inv.c, id = inv.d, ie = inv.e, iff = inv.f;
  const Ls = lights.map(L => ({ ...L, r2: L.r ? L.r * L.r : 0 }));
  let ci = 1e9, cj = 1e9, nx = 1, ny = 0, th = 0, fam = 0, tone = 0, ox = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = (y * W + x) * 4, A = md[p + 3]; if (A < 6) continue;
    const wx = ia * x + ic * y + ie, wy = ib * x + id * y + iff, sm = md[p + 1] < 128 ? .4 : 1, fx = wx / sm, fy = wy / sm;
    const j = Math.floor(fy / LS), ro = rowOff(j), i = Math.floor((fx + ro) / LS);
    if (i !== ci || j !== cj) { ci = i; cj = j; ox = ro; th = leafTilt(i, j); nx = Math.cos(th); ny = Math.sin(th); const fa = .5 + .5 * Math.cos(th - .9); fam = fa * fa * fa * fa; tone = leafTone(i, j); }
    const lu = (fx + ox) / LS - i - .5, lv = fy / LS - j - .5, cup = 1 + .55 * (lu * nx + lv * ny);
    let R = amb * (.55 + .55 * fam);
    for (let k = 0; k < Ls.length; k++) { const L = Ls[k];
      if (L.type === 'r') { const dx = wx - L.x, dy = wy - L.y, d2 = dx * dx + dy * dy; if (d2 >= L.r2) continue; const d = Math.sqrt(d2), v = L.a * Math.pow(1 - d / L.r, 1.4);
        let f = .5 + .5 * (dx * nx + dy * ny) / (d + 1e-3); f *= f; R += v * (.5 + .75 * f); }
      else if (L.type === 'b') { const dd = ((wx - L.x) * L.nx + (wy - L.y) * L.ny) / L.w; if (dd > 3 || dd < -3) continue; const v = L.a * Math.exp(-dd * dd);
        let f = .5 + .5 * Math.cos(dd * 1.9 + th); f *= f; R += v * (.45 + .8 * f); }
      else { const dx = wx - L.x, dy = wy - L.y, dd = (Math.sqrt(dx * dx + dy * dy) - L.rad) / L.w; if (dd > 3 || dd < -3) continue; const v = L.a * Math.exp(-dd * dd);
        let f = .5 + .5 * Math.cos(dd * 2.2 + th); f *= f; R += v * (.5 + .8 * f); }
    }
    if (R < .004) continue;
    const k = A / 255 * Math.min(R * cup, 2.2) * (.9 + .2 * tone);
    if (k > .6) GWD[(y >> 2) * QW + (x >> 2)] += (k - .6);
    const f = .82 * (1 - Math.exp(-1.15 * k)), r0 = fd[p], g0 = fd[p + 1], b0 = fd[p + 2];
    fd[p] = Math.min(255, r0 * (1 + .5 * k) + (250 - r0) * f); fd[p + 1] = Math.min(232, g0 * (1 + .45 * k) + (204 - g0) * f); fd[p + 2] = Math.min(150, b0 * (1 + .2 * k) + (96 - b0) * f);
  }
  ctx.putImageData(img, 0, 0);
}
function glowPass(gain) {
  const n = GWD.length, d = GWI.data;
  for (let i = 0; i < n; i++) { const v = Math.min(1, GWD[i] / 16 * gain); d[i * 4] = 255; d[i * 4 + 1] = 196; d[i * 4 + 2] = 110; d[i * 4 + 3] = 255 * v * v; }
  GWg.putImageData(GWI, 0, 0);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter';
  ctx.filter = 'blur(10px)'; ctx.globalAlpha = .5; ctx.drawImage(GW, 0, 0, W, H); ctx.filter = 'blur(34px)'; ctx.globalAlpha = .45; ctx.drawImage(GW, 0, 0, W, H); ctx.restore();
}
function flashes(M, lights, pts) {
  ctx.setTransform(M); ctx.globalCompositeOperation = 'lighter'; const z = Math.hypot(M.a, M.b);
  for (const p of pts) {
    const v = lightAt(lights, p.x, p.y) * p.k; if (v < .6) continue; const a = clamp((v - .6) * 1.3), r = Math.min(p.r * (.35 + .4 * a), 130 / z);
    ctx.fillStyle = `rgba(255,250,232,${.75 * a})`;
    for (const an of [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4]) { const rr = an % (Math.PI / 2) ? r * .45 : r; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(an + .2); ctx.beginPath(); ctx.moveTo(-rr, 0); ctx.quadraticCurveTo(0, -rr * .06, rr, 0); ctx.quadraticCurveTo(0, rr * .06, -rr, 0); ctx.fill(); ctx.restore(); }
  }
  ctx.globalCompositeOperation = 'source-over'; ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// ---------------------------------------------------------------- layout of the Arabic
function arLayout() { const n = AR.length, LH = n > 3 ? 112 : n > 2 ? 138 : 158, fs = n > 3 ? 84 : n > 2 ? 92 : 104, top = CART.y0 + 84; return { n, LH, fs, top, y1: top + LH * (n - 1) + fs * .62 + 56 }; }
// the illuminated cartouche (screen space, static): lapis field, gold frame, vermilion rule with white-lead pearls, gold ansae
function drawCartouche(g, dim) {
  const L = arLayout(), x0 = CART.x0, x1 = CART.x1, y0 = CART.y0, y1 = L.y1, cy = (y0 + y1) / 2;
  const box = P2(q => { const r = 34; q.moveTo(x0 + r, y0); q.lineTo(x1 - r, y0); q.quadraticCurveTo(x1, y0, x1, y0 + r); q.lineTo(x1, y1 - r); q.quadraticCurveTo(x1, y1, x1 - r, y1); q.lineTo(x0 + r, y1); q.quadraticCurveTo(x0, y1, x0, y1 - r); q.lineTo(x0, y0 + r); q.quadraticCurveTo(x0, y0, x0 + r, y0); q.closePath(); });
  // ansae: gold rosettes on stalks reaching to the border at mid-height
  for (const sx of [-1, 1]) { const ex = sx < 0 ? x0 : x1, rx = ex + sx * 62;
    leaf(g, P2(q => { q.moveTo(ex, cy - 46); q.quadraticCurveTo(ex + sx * 30, cy - 16, rx, cy - 8); q.lineTo(rx, cy + 8); q.quadraticCurveTo(ex + sx * 30, cy + 16, ex, cy + 46); q.closePath(); }), [Math.min(ex, rx) - 4, cy - 50, 70, 100], { dim, scale: .5 });
    const ro = P2(q => star8(q, rx, cy, 34, .55, 0, 8)); leaf(g, ro, [rx - 34, cy - 34, 68, 68], { dim, scale: .5 });
    shape(g, P2(q => q.arc(rx, cy, 13, 0, TAU)), ULTRA, INK, 1.6); pearls(g, rx, cy, 21, 12, 2.2); gpush(rx, cy, 90, 1); }
  g.fillStyle = ULTRA_D; g.fill(box);
  g.save(); g.clip(box); g.globalAlpha = .18; g.fillStyle = g.createPattern(GRAINC, 'repeat'); g.globalCompositeOperation = 'overlay'; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.restore();
  // a faint arabesque of white-lead dots in the field
  for (let k = 0; k < 60; k++) { const R = mulberry(k * 77 + 5); const x = x0 + 30 + R() * (x1 - x0 - 60), y = y0 + 26 + R() * (y1 - y0 - 52); triad(g, x, y, 1.4, .25, R()); }
  leafCord(g, box, 14, { dim });
  const inner = P2(q => q.rect(x0 + 22, y0 + 22, x1 - x0 - 44, y1 - y0 - 44)); g.strokeStyle = VERM; g.lineWidth = 3; g.stroke(inner);
  pearlLine(g, [[x0 + 40, y0 + 22], [x1 - 40, y0 + 22]], 16, 2.2); pearlLine(g, [[x0 + 40, y1 - 22], [x1 - 40, y1 - 22]], 16, 2.2);
  for (const [cx2, cy2] of [[x0 + 22, y0 + 22], [x1 - 22, y0 + 22], [x0 + 22, y1 - 22], [x1 - 22, y1 - 22]]) { leaf(g, P2(q => star8(q, cx2, cy2, 15, .5, 0, 8)), [cx2 - 15, cy2 - 15, 30, 30], { dim, scale: .4, lw: 1.4 }); gpush(cx2, cy2, 50, .8); }
}
// the outer border of the picture: gold rules, alternating ultramarine and vermilion segments, star medallions at the corners
function drawBorder(g, dim) {
  const m = 16, w = 22;
  g.fillStyle = INK; g.fillRect(0, 0, W, m); g.fillRect(0, H - m, W, m); g.fillRect(0, 0, m, H); g.fillRect(W - m, 0, m, H);
  const segs = (x, y, len, horiz) => { const n = Math.round(len / 120); for (let i = 0; i < n; i++) { const a = i * len / n, b = (i + 1) * len / n; g.fillStyle = i % 2 ? VERM : ULTRA;
    if (horiz) g.fillRect(x + a, y, b - a, w); else g.fillRect(x, y + a, w, b - a); } };
  segs(m, m, W - 2 * m, true); segs(m, H - m - w, W - 2 * m, true); segs(m, m, H - 2 * m, false); segs(W - m - w, m, H - 2 * m, false);
  for (const off of [m, m + w]) { const p = P2(q => q.rect(off, off, W - 2 * off, H - 2 * off)); leafCord(g, p, 5, { dim, ink: 1.5 }); }
  for (const [x, y] of [[m + w / 2, m + w / 2], [W - m - w / 2, m + w / 2], [m + w / 2, H - m - w / 2], [W - m - w / 2, H - m - w / 2]]) {
    leaf(g, P2(q => star8(q, x, y, 30, .5, 0, 8)), [x - 30, y - 30, 60, 60], { dim, scale: .4 }); shape(g, P2(q => q.arc(x, y, 10, 0, TAU)), VERM, INK, 1.6); gpush(x, y, 80, 1); }
}
// gold-leaf Arabic: one canvas per line and per state (bole, dark gold, lit gold) + an alpha copy for the mask
function makeLines() {
  const L = arLayout(), out = [];
  AR.forEach((line, i) => {
    const y = L.top + i * L.LH, c = cnv(W, L.LH + 60), oy = y - (L.LH + 60) / 2;
    const alpha = cnv(W, c.height), a = alpha.getContext('2d');
    let fsz = Math.round(L.fs * .9); a.font = `700 ${fsz}px Naskh`; while (a.measureText(line).width > 780 && fsz > 50) { fsz -= 2; a.font = `700 ${fsz}px Naskh`; } a.textAlign = 'center'; a.textBaseline = 'alphabetic'; a.direction = 'rtl'; a.fillStyle = '#fff'; a.fillText(line, W / 2, c.height / 2 + L.fs * .3);
    const wd = a.measureText(line).width;
    const mk = (kind, dim) => { const cc = cnv(W, c.height), g = cc.getContext('2d');
      g.font = a.font; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.direction = 'rtl'; g.lineJoin = 'round';
      g.strokeStyle = INK; g.lineWidth = 6; g.strokeText(line, W / 2, c.height / 2 + L.fs * .3);
      const t = cnv(W, c.height), tg = t.getContext('2d');
      if (kind === 'bole') { tg.fillStyle = BOLE; tg.fillRect(0, 0, W, c.height); }
      else { DIM = dim; tg.setTransform(1, 0, 0, 1, 0, -oy); tg.fillStyle = goldPat(tg); tg.fillRect(0, oy, W, c.height); leafSquares(tg, [0, oy, W, c.height], dim, .35);
        tg.setTransform(1, 0, 0, 1, 0, 0); if (dim > 0) { tg.fillStyle = `rgba(46,28,10,${.34 * dim})`; tg.fillRect(0, 0, W, c.height); } }
      tg.globalCompositeOperation = 'destination-in'; tg.drawImage(alpha, 0, 0);
      g.drawImage(t, 0, 0); return cc; };
    out.push({ y, oy, h: c.height, wd, alpha, bole: mk('bole'), dark: mk('gold', .85), lit: mk('gold', 0) });
  });
  DIM = 0; return out;
}

// ---------------------------------------------------------------- the vellum scroll (fixed place and size)
let VELLC;
function makeVellum() {
  const w = SCROLL.x1 - SCROLL.x0, h = SCROLL.y1 - SCROLL.y0, c = cnv(w + 80, h + 40), g = c.getContext('2d');
  const body = P2(q => { q.moveTo(40, 20); q.lineTo(w + 40, 20); q.quadraticCurveTo(w + 30, 20 + h / 2, w + 40, h + 20); q.lineTo(40, h + 20); q.quadraticCurveTo(50, 20 + h / 2, 40, 20); q.closePath(); });
  g.fillStyle = VELL; g.fill(body);
  g.save(); g.clip(body); g.globalAlpha = .12; g.globalCompositeOperation = 'multiply'; g.fillStyle = g.createPattern(GRAINC, 'repeat'); g.fillRect(0, 0, c.width, c.height); g.restore();
  g.save(); g.clip(body); for (let k = 0; k < 6; k++) { const R = mulberry(k + 40), x = 40 + R() * w, y = 20 + R() * h, r = 40 + R() * 90; const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, 'rgba(160,120,60,.08)'); rg.addColorStop(1, 'rgba(160,120,60,0)'); g.fillStyle = rg; g.fillRect(x - r, y - r, 2 * r, 2 * r); } g.restore();
  rimShade(g, body, 'rgba(150,110,60,.45)', 12); g.strokeStyle = INK; g.lineWidth = 3.5; g.lineJoin = 'round'; g.stroke(body);
  g.strokeStyle = rgba(VERM, .75); g.lineWidth = 2; g.beginPath(); g.moveTo(80, 42); g.lineTo(w, 42); g.moveTo(80, h - 2); g.lineTo(w, h - 2); g.stroke();
  for (const ex of [40, w + 40]) { const p = P2(q => q.ellipse(ex, 20 + h / 2, 22, h / 2 + 12, 0, 0, TAU)); g.fillStyle = '#e2cfa6'; g.fill(p); rimShade(g, p, 'rgba(140,100,50,.5)', 8); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(p);
    g.strokeStyle = 'rgba(255,252,238,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(ex - 8, 20 + 14); g.lineTo(ex - 8, h + 6); g.stroke(); }
  return c;
}
function wrap(g, text, maxw) { const ws = text.split(' '), L = ['']; for (const w of ws) { const c = (L[L.length - 1] + ' ' + w).trim(); if (g.measureText(c).width <= maxw || !L[L.length - 1]) L[L.length - 1] = c; else L.push(w); } return L; }
function drawMixed(g, s, cx, y) {
  const parts = s.split('ﷺ'), segs = []; parts.forEach((p, i) => { if (p) segs.push([p, g.font]); if (i < parts.length - 1) segs.push(['ﷺ', g.font.replace(/Lora\w*/, 'Amiri').replace(/italic /, '').replace(/\d+px/, m => Math.round(parseInt(m) * 1.15) + 'px')]); });
  const f0 = g.font; let w = 0; for (const [p, f] of segs) { g.font = f; w += g.measureText(p).width; }
  let x = cx - w / 2; g.textAlign = 'left'; for (const [p, f] of segs) { g.font = f; g.fillText(p, x, y); x += g.measureText(p).width; } g.font = f0; g.textAlign = 'center';
}
function drawScroll(g, t) {
  const first = TL.subs.length ? Math.min(...TL.subs.map(s => s.t0)) : 0, open = ss(seg(t, first - .5, first));
  if (open <= 0) return;
  const cx = (SCROLL.x0 + SCROLL.x1) / 2, w = SCROLL.x1 - SCROLL.x0, h = SCROLL.y1 - SCROLL.y0, vis = (w + 80) * open;
  g.save(); g.beginPath(); g.rect(cx - vis / 2, SCROLL.y0 - 30, vis, h + 60); g.clip();
  g.drawImage(VELLC, SCROLL.x0 - 40, SCROLL.y0 - 20); g.restore();
  if (open < 1) return;
  const act = TL.subs.filter(s => t >= s.t0 && t <= s.t1); const order = { tr: 0, ru: 1, narr: 1 }; act.sort((a, b) => order[a.kind] - order[b.kind]);
  let sc = 1, blocks;
  const fits = list => { for (sc = 1; sc > .7; sc -= .05) { blocks = list.map(s => { g.font = fontOf(s.kind, sc); return { s, lines: wrap(g, s.text, 840), lh: (s.kind === 'tr' ? 50 : 58) * sc }; });
    if (blocks.reduce((a, b) => a + b.lines.length * b.lh, 0) + 12 * Math.max(0, blocks.length - 1) < h - 50) return true; } return false; };
  // a long translation does not fit with the transliteration above it: show the translation alone
  if (!fits(act) && act.some(s => s.kind === 'tr')) fits(act.filter(s => s.kind !== 'tr'));
  for (; false;) { blocks = act.map(s => { g.font = fontOf(s.kind, sc); return { s, lines: wrap(g, s.text, 840), lh: (s.kind === 'tr' ? 50 : 58) * sc }; });
    const tot = blocks.reduce((a, b) => a + b.lines.length * b.lh, 0) + 12 * Math.max(0, blocks.length - 1); if (tot < h - 50) break; }
  const tot = blocks.reduce((a, b) => a + b.lines.length * b.lh, 0) + 12 * Math.max(0, blocks.length - 1);
  let y = SCROLL.y0 + h / 2 - tot / 2 + 4;
  for (const b of blocks) {
    const fade = 1 - ss(seg(t, b.s.t1 - .35, b.s.t1)), wipe = ss(seg(t, b.s.t0, b.s.t0 + .45 + b.s.text.length * .006));
    g.font = fontOf(b.s.kind, sc); g.textBaseline = 'top'; g.fillStyle = b.s.kind === 'tr' ? VERM_D : INK; g.globalAlpha = fade;
    g.save(); g.beginPath(); g.rect(SCROLL.x0, y - 10, (SCROLL.x1 - SCROLL.x0) * wipe, b.lines.length * b.lh + 20); g.clip();
    for (const ln of b.lines) { drawMixed(g, ln, cx, y); y += b.lh; }
    g.restore(); g.globalAlpha = 1; y += 12;
  }
}
const fontOf = (kind, sc) => kind === 'tr' ? `italic ${Math.round(38 * sc)}px LoraI` : `600 ${Math.round(45 * sc)}px Lora`;

// ---------------------------------------------------------------- timing of the light
let FLASH = [], GATHER, TOUCH, READS = [];
function litAt(t) { const u = ss(seg(t, TOUCH, TOUCH + 1.6)); return BRIGHT ? .7 + .3 * u : u; }
function lightsAt(t) {
  const Ls = [], fl = .85 + .15 * Math.sin(t * 9.1) * Math.sin(t * 5.3);
  for (const l of SC.lamps) Ls.push({ type: 'r', x: l[0], y: l[1], r: 230, a: .9 * fl });
  // the touch: two rings from the scene's light out over the whole picture
  for (const [d, a] of [[0, 1.25], [.35, .8]]) { const u = seg(t, TOUCH + d, TOUCH + d + 2.6); if (u > 0 && u < 1) Ls.push({ type: 'o', x: SC.origin[0], y: SC.origin[1], rad: 30 + 2300 * eo2(u), w: 110 + 120 * u, a: a * (1 - u * .6) }); }
  // a band follows the reading across the Arabic, right → left
  for (const r of READS) { const u = seg(t, r.t0 - .3, r.t1 + .3); if (u > 0 && u < 1) Ls.push({ type: 'b', x: lerp(CART.x1 + 120, CART.x0 - 120, u), y: 0, nx: 1, ny: 0, w: 130, a: .95 * Math.sin(Math.PI * u) }); }
  // later recitations: a diagonal band sweeps the picture
  for (const f of FLASH.slice(1)) { const u = seg(t, f, f + 3.2); if (u > 0 && u < 1) Ls.push({ type: 'b', x: lerp(-500, W + 500, eio(u)), y: 1000, nx: .82, ny: .57, w: 190, a: .9 }); }
  return Ls;
}

// ---------------------------------------------------------------- frame
let FR, FRg, GPW = [], GPS = [], GPP = [], SHOTS = [];
function shotAt(t) { let s = SHOTS[0]; for (const x of SHOTS) if (t >= x.t0) s = x; return s; }
function voT(id) { const [n, k] = id.split('#'), vs = TL.vo.filter(v => v.id === n), v = vs[(+k || 1) - 1]; return v ? v.t : null; }
function tm(v, base) { if (typeof v === 'number') return base + v; const m = String(v).match(/^([\w#]+)([+-][\d.]+)?$/); const b = m && voT(m[1]); return b == null ? base : b + (m[2] ? +m[2] : 0); }
function camAt(t) { const u = eio(seg(t, 0, DUR)); return new DOMMatrix().translate(540, 1000).scale(1 + .035 * u).translate(-540, -1000 - 10 * u); }
function drawPhoto(g, S, u) {   // cover 1080x1920, Ken Burns: zoom S.zoom[0]→[1], drift S.pan (px) over the shot
  const im = S.img, k = Math.max(W / im.width, H / im.height) * lerp(S.zoom[0], S.zoom[1], eio(u));
  const w = im.width * k, h = im.height * k, x = (W - w) / 2 + S.pan[0] * (eio(u) - .5), y = (H - h) / 2 + S.pan[1] * (eio(u) - .5);
  g.setTransform(1, 0, 0, 1, 0, 0); g.filter = 'saturate(1.08) contrast(1.04)'; g.drawImage(im, x, y, w, h); g.filter = 'none';
}
function render(t) {
  t = clamp(t, 0, DUR - 1e-4);
  const M = camAt(t), lit = litAt(t), SH = shotAt(t); SC = SH.sc; WD = SH.wd; WL = SH.wl; MW = SH.mw;
  // the picture: dark and lit versions of the same painting, the lit one laid over as the light arrives
  resetCtx(FRg);
  if (SH.img) {   // a real photograph (cinematic shot): slow push-in / drift, cross-fade from the previous shot
    const i = SHOTS.indexOf(SH), prev = SHOTS[i - 1], u = seg(t, SH.t0, i + 1 < SHOTS.length ? SHOTS[i + 1].t0 : DUR);
    drawPhoto(FRg, SH, u); const f = ss(seg(t, SH.t0, SH.t0 + .8));
    if (prev && prev.img && f < 1) { FRg.globalAlpha = 1 - f; drawPhoto(FRg, prev, 1); FRg.globalAlpha = 1; }
  } else { FRg.setTransform(M); FRg.drawImage(WD, 0, 0); if (lit > 0) { FRg.globalAlpha = lit; FRg.drawImage(WL, 0, 0); FRg.globalAlpha = 1; }
  setZoom(1); SC.anim(FRg, t, lit); }
  MCg.setTransform(1, 0, 0, 1, 0, 0); MCg.clearRect(0, 0, W, H); MCg.setTransform(M); MCg.drawImage(MW, 0, 0);
  // people of this shot, painted over the place (their silhouettes are cut out of the gold mask, their trim is added to it)
  MK = { g: MCg, pre: new DOMMatrix(), col: '#fff' }; DIM = .85 * (1 - lit); FRg.setTransform(M); GP = [];
  for (const F of SH.people) { const h = drawFigure(FRg, F, t); if (F.prop) drawProp(FRg, F.prop, F.propHand === 2 ? h.hand2 : h.hand, t); }
  GPP = GP; MK = null; DIM = 0;
  FRg.setTransform(1, 0, 0, 1, 0, 0); FRg.drawImage(SCRD, 0, 0); if (lit > 0) { FRg.globalAlpha = lit; FRg.drawImage(SCR, 0, 0); FRg.globalAlpha = 1; }
  // the Arabic: bole wiped on (right → left), then the gold laid over it the same way, dark until the touch
  MCg.setTransform(1, 0, 0, 1, 0, 0); MCg.drawImage(MS, 0, 0);
  TXT.forEach((L, i) => {
    const b0 = GATHER + .2 + i * .45, ub = ss(seg(t, b0, b0 + .7)), ug = ss(seg(t, b0 + .55, b0 + 1.3));
    if (ub <= 0) return;
    const reveal = (img, u) => { const xr = W / 2 + L.wd / 2 + 20, xl = xr - (L.wd + 40) * u; FRg.save(); FRg.beginPath(); FRg.rect(xl, L.oy, xr - xl, L.h); FRg.clip(); FRg.drawImage(img, 0, L.oy); FRg.restore(); return xl; };
    reveal(L.bole, ub);
    if (ug > 0) { reveal(L.dark, ug); if (lit > 0) { FRg.globalAlpha = lit; reveal(L.lit, ug); FRg.globalAlpha = 1; }
      const xr = W / 2 + L.wd / 2 + 20, xl = xr - (L.wd + 40) * ug; MCg.save(); MCg.beginPath(); MCg.rect(xl, L.oy, xr - xl, L.h); MCg.clip();
      MCg.globalCompositeOperation = 'source-over'; const tmp = L.mask || (L.mask = (() => { const c = cnv(W, L.h), g = c.getContext('2d'); g.drawImage(L.alpha, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#f0f'; g.fillRect(0, 0, W, L.h); return c; })());
      MCg.drawImage(tmp, 0, L.oy); MCg.restore(); }
  });
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(FR, 0, 0);
  // lamps warm what is near them
  ctx.setTransform(M); ctx.globalCompositeOperation = 'screen';
  for (const l of SC.lamps) { const rr = 300, rg = ctx.createRadialGradient(l[0], l[1], 0, l[0], l[1], rr); rg.addColorStop(0, `rgba(255,190,110,${.28 + .1 * lit})`); rg.addColorStop(.4, 'rgba(220,150,80,.1)'); rg.addColorStop(1, 'rgba(200,140,80,0)'); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(l[0], l[1], rr, 0, TAU); ctx.fill(); }
  ctx.globalCompositeOperation = 'source-over'; ctx.setTransform(1, 0, 0, 1, 0, 0);
  const Ls = lightsAt(t);
  glintPass(M, Ls, .06 + .3 * lit);
  glowPass(.55);
  flashes(M, Ls, SH.gp.concat(GPS, GPP));
  ctx.setTransform(M); ctx.globalCompositeOperation = 'lighter';
  for (const l of SC.lamps) { const fl = .85 + .15 * Math.sin(t * 9.1), rg = ctx.createRadialGradient(l[0], l[1], 0, l[0], l[1], 60); rg.addColorStop(0, `rgba(255,224,150,${.55 * fl})`); rg.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(l[0], l[1], 60, 0, TAU); ctx.fill(); }
  ctx.globalCompositeOperation = 'source-over'; ctx.setTransform(1, 0, 0, 1, 0, 0);
  const v = ctx.createRadialGradient(W / 2, H * .45, H * .4, W / 2, H / 2, H * .9); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, BRIGHT ? 'rgba(40,30,10,.12)' : 'rgba(12,14,46,.35)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  drawScroll(ctx, t);
  if (t > DUR - 1.6) { ctx.fillStyle = `rgba(10,14,48,${ss(seg(t, DUR - 1.6, DUR - .1))})`; ctx.fillRect(0, 0, W, H); }
}

// ---------------------------------------------------------------- build the static layers once
function bake(drawFn, dim, maskCanvas) {
  const c = cnv(W, H), g = c.getContext('2d'); DIM = dim; setZoom(1); GP = [];
  MK = maskCanvas ? { g: maskCanvas.getContext('2d'), pre: new DOMMatrix(), col: '#fff' } : null;
  const ret = drawFn(g); MK = null; return { c, ret, gp: GP };
}
(async () => {
  TL = await (await fetch('timeline.json')).json(); CT = await (await fetch('content.json')).json();
  DUR = TL.DUR; AR = CT.page.ar_v || CT.page.ar; SCN = CT.gold_scene || 'garden'; BRIGHT = !CT.night;
  await Promise.all(['700 94px Naskh', '45px Amiri', '600 45px Lora', 'italic 38px LoraI'].map(f => document.fonts.load(f)));
  GOLDC = makeGold(); GOLDF = makeGoldFine(512, 3, 1); GOLDFF = makeGoldFine(1024, 9, 1.6); SPKC = makeSpk(); GRAINC = makeGrain();
  const L = arLayout(), avoid = [[CART.x0 - 90, CART.y0 - 30, CART.x1 + 90, L.y1 + 40]];
  const seed = [...(CT.src || SCN)].reduce((a, ch) => a * 31 + ch.charCodeAt(0) | 0, 7);
  MW = cnv(W, H); MS = cnv(W, H);
  const places = {};
  const place = name => { if (places[name]) return places[name]; const mw = cnv(W, H);
    const dark = bake(g => SCENES[name](g, mulberry(seed), avoid), .85, mw), lit = bake(g => SCENES[name](g, mulberry(seed), avoid), 0, null).c;
    for (const c of [dark.c, lit]) { const g = c.getContext('2d'); g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = .12; g.fillStyle = g.createPattern(GRAINC, 'repeat'); g.fillRect(0, 0, W, H); g.restore(); }
    return places[name] = { wd: dark.c, wl: lit, mw, sc: dark.ret, gp: dark.gp }; };
  const shots = CT.shots && CT.shots.length ? CT.shots : [{ from: 0, place: SCN, people: [] }];
  const PH = {}; await Promise.all(shots.filter(S => S.photo).map(async S => { const im = new Image(); im.src = S.photo; await im.decode(); PH[S.photo] = im; }));
  const photoPlace = S => ({ img: PH[S.photo], mw: cnv(W, H), gp: [], sc: { lamps: [], origin: [540, 640], anim() {} }, zoom: S.zoom || [1.02, 1.12], pan: S.pan || [0, 0] });
  SHOTS = shots.map((S, i) => { const t0 = i === 0 ? 0 : tm(S.from, 0) - .35, P = S.photo ? photoPlace(S) : place(S.place || SCN);
    return { ...P, t0, people: (S.people || []).map(F => ({ y: 1250, dir: 1, s: 2.3, ...F, keys: (F.keys || [[0, F.pose || 'stand']]).map(k => [tm(k[0], t0), k[1]]) })) }; });
  const scrDraw = g => { drawCartouche(g, DIM); drawBorder(g, DIM); };
  const sd = bake(g => { scrDraw(g); }, .85, MS); SCRD = sd.c; GPW = GPW.concat(sd.gp); SCR = bake(scrDraw, 0, null).c;
  TXT = makeLines(); VELLC = makeVellum();
  FR = cnv(W, H); FRg = FR.getContext('2d'); MC = cnv(W, H); MCg = MC.getContext('2d', { willReadFrequently: true });
  // timing
  FLASH = TL.ev.filter(e => e.type === 'flash').map(e => e.t);
  GATHER = TL.pages.length ? (TL.pages[0].g0 ?? TL.pages[0].tr - 2.5) : 3; TOUCH = FLASH.length ? FLASH[0] : GATHER + 2;
  READS = TL.vo.filter(v => /_tr$/.test(v.id)).map(v => ({ t0: v.t, t1: v.t + v.d }));
  window.DUR = DUR; window.render = render; window.EV = TL.ev;
  render(Q.get('t') ? +Q.get('t') : 20); window.READY = true;
})();
