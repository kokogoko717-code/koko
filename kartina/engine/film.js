// «Картина Рая» — шортс/длинное как оживающая масляная картина (Lemo-Opuscar Impasto) + золотой арабский текст.
// Читает content.json (+ timeline.json из shorts/engine/timeline.py). Размер: content.size "1080x1920" (по умолчанию) или "1920x1080".
import { Impasto, Strokes, KNIFE, DAB, BRUSH } from './impasto.js';
import { build } from './scenes.js';
import { clamp, lerp, ss, seg, eio, hash } from './common.js';
import { drawInfo, infoFull } from './info.js';

let E, dyn, TL, CT, W, H, WW, WH, SH = [], OV, og, AR, DUR;
const POST = { light: [-.5, -.65, .7], norm: 2.6, amb: .92, dif: .2, spec: .12, shin: 26, ao: .8, ground: [.95, .9, .8], sat: 1.12, expo: 1.06, vig: .1, contrast: 1.02, weave: .06, lightCol: [1, .97, .9] };

function voT(id) { const [n, k] = String(id).split('#'), vs = TL.vo.filter(v => v.id === n), v = vs[(+k || 1) - 1]; return v ? v.t : null; }
function tm(v) { if (typeof v === 'number') return v; const m = String(v).match(/^([\w#]+)([+-][\d.]+)?$/); const b = m && voT(m[1]); return b == null ? 0 : b + (m[2] ? +m[2] : 0); }

export async function setup(canvas) {
  TL = await (await fetch('timeline.json')).json(); CT = await (await fetch('content.json')).json(); DUR = TL.DUR;
  [W, H] = (CT.size || '1080x1920').split('x').map(Number); WW = Math.round(W * 1.12); WH = Math.round(H * 1.12);
  await Promise.all(['700 80px Naskh', '600 45px Lora', 'italic 38px LoraI', '45px Amiri'].map(f => document.fonts.load(f)));
  E = new Impasto(canvas, { W, H, ss: 1 }); dyn = new Strokes(4096);
  OV = document.getElementById('ov'); OV.width = W; OV.height = H; og = OV.getContext('2d');
  AR = CT.page ? (CT.page.ar_v || CT.page.ar) : null;
  // кадры: content.paradise = [{from, scene}] или по умолчанию — 4 сцены по частям ролика
  const plan = CT.paradise && CT.paradise.length ? CT.paradise : [{ scene: 'sunset' }, { from: 'd1_0_tr', scene: 'river' }, { from: 'a1', scene: 'garden' }, { from: 'c1', scene: 'falls' }];
  const cache = {};
  SH = plan.map((p, i) => { const sc = cache[p.scene] || (cache[p.scene] = (() => { const b = build(p.scene, WW, WH, 3 + i); return { ...b, batch: E.batch(b.strokes.data()), tex: E.texture(b.R.ctx.canvas) }; })());
    return { ...sc, name: p.scene, t0: i === 0 ? 0 : tm(p.from) - .4, move: p.move || ['push', 'driftL', 'rise', 'driftR'][i % 4] }; });
  window.DUR = DUR;
  return frame;
}

function camOf(S, t) {
  const i = SH.indexOf(S), t1 = i + 1 < SH.length ? SH[i + 1].t0 + .9 : DUR, u = eio(seg(t, S.t0, t1)), cx = WW / 2, cy = WH / 2, m = (WW - W) / 2 * .8;
  if (S.move === 'push') return { x: cx, y: cy, zoom: lerp(1.0, 1.08, u) };
  if (S.move === 'driftL') return { x: cx + m * (.5 - u), y: cy, zoom: 1.03 };
  if (S.move === 'driftR') return { x: cx - m * (.5 - u), y: cy, zoom: 1.03 };
  return { x: cx, y: cy + (WH - H) / 2 * .8 * (.5 - u), zoom: 1.02 };
}
function drawShot(S, t, alpha) {
  const cam = camOf(S, t), o = { t, cam, grey: 0, alpha };
  E.under(S.tex, WW, WH, { ...o, M: [1, 0, 0, 1, 0, 0] });
  E.draw(S.batch, o);
  // живое: блики на воде, птицы, лепестки
  dyn.clear();
  const water = S.river ? S.river : null;
  if (water) for (let i = 0; i < 160; i++) { const v = hash(i * 3.1), row = water[Math.min(water.length - 1, (v * (water.length - 1)) | 0)], x = lerp(row[0], row[2], hash(i * 7.7)), ph = Math.sin(t * (1.5 + hash(i) * 2) + i);
    if (ph > .55) dyn.push({ x, y: row[1], ang: 0, len: 6 + v * 26, wid: 2 + v * 4, c: [1, .98, .9], type: DAB, alpha: (ph - .55) * 1.8, hgt: .3, seed: i }); }
  if (S.lake) for (let i = 0; i < 140; i++) { const y = lerp(S.lake + 10, WH, Math.pow(hash(i * 2.3), 1.6)), x = WW * (.25 + .5 * hash(i * 5.1)) + Math.sin(t * .7 + i) * 8, ph = Math.sin(t * (1.2 + hash(i) * 2) + i * 1.7);
    if (ph > .6) dyn.push({ x, y, ang: 0, len: 8 + (y - S.lake) / WH * 50, wid: 2.5 + (y - S.lake) / WH * 6, c: [1, .95, .82], type: DAB, alpha: (ph - .6) * 2, hgt: .3, seed: i }); }
  for (let b = 0; b < 4; b++) { const p = ((t * .035 + hash(b * 9)) % 1), x = lerp(-60, WW + 60, p), y = WH * (.36 + .06 * hash(b * 4)) + Math.sin(t * 1.3 + b) * 18, fl = Math.sin(t * 9 + b * 2) * .5, s = 1 + hash(b) * .8;
    for (const sd of [-1, 1]) dyn.push({ x: x + sd * 9 * s, y: y - 4 * s * fl, ang: sd * (.45 + fl * .5), len: 20 * s, wid: 3.2 * s, c: [.32, .3, .36], type: KNIFE, hgt: .3, seed: b * 2 + sd }); }
  for (let i = 0; i < 26; i++) { const p = (t * (.03 + hash(i) * .03) + hash(i * 3)) % 1, x = (hash(i * 11) * WW + Math.sin(t * .8 + i) * 50 + p * 120) % WW, y = p * WH;
    dyn.push({ x, y, ang: t * 2 + i, len: 9, wid: 6, c: i % 3 ? [.98, .74, .8] : [1, .96, .9], type: DAB, alpha: .85, hgt: .4, seed: i }); }
  E.drawNow(dyn.data(), o);
}
function frame(t) {
  t = clamp(t, 0, DUR - 1e-4);
  let i = 0; for (let k = 0; k < SH.length; k++) if (t >= SH[k].t0) i = k;
  E.begin(POST.ground);
  const S = SH[i], f = ss(seg(t, S.t0, S.t0 + .9));
  if (i > 0 && f < 1) { drawShot(SH[i - 1], t, 1); drawShot(S, t, f); } else drawShot(S, t, 1);
  E.finish(POST);
  overlay(t);
}

// ---------------- текст поверх картины
const GATHER = () => TL.pages.length ? (TL.pages[0].g0 ?? TL.pages[0].tr - 2.5) : 3;
function wrap(g, text, maxw) { const ws = text.split(' '), L = ['']; for (const w of ws) { const c = (L[L.length - 1] + ' ' + w).trim(); if (g.measureText(c).width <= maxw || !L[L.length - 1]) L[L.length - 1] = c; else L.push(w); } return L; }
function mixed(g, s, cx, y) {   // ﷺ — шрифтом Amiri
  const parts = s.split('ﷺ'), segs = []; parts.forEach((p, i) => { if (p) segs.push([p, g.font]); if (i < parts.length - 1) segs.push(['ﷺ', g.font.replace(/Lora\w*/, 'Amiri').replace(/italic /, '').replace(/\d+px/, m => Math.round(parseInt(m) * 1.15) + 'px')]); });
  const f0 = g.font; let w = 0; for (const [p, f] of segs) { g.font = f; w += g.measureText(p).width; }
  let x = cx - w / 2; g.textAlign = 'left'; for (const [p, f] of segs) { g.font = f; g.fillText(p, x, y); x += g.measureText(p).width; } g.font = f0; g.textAlign = 'center';
}
function overlay(t) {
  const g = og, V = H > W; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  // мягкие лучи света
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 4; k++) { const a = -.5 + k * .16 + Math.sin(t * .2 + k) * .03, x0 = W * (.55 + k * .05), gr = g.createLinearGradient(x0, 0, x0 + Math.sin(a) * H, H); gr.addColorStop(0, 'rgba(255,236,190,.10)'); gr.addColorStop(1, 'rgba(255,236,190,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(x0 - 30, -10); g.lineTo(x0 + 30, -10); g.lineTo(x0 + Math.tan(a) * H + 160, H); g.lineTo(x0 + Math.tan(a) * H - 120, H); g.closePath(); g.fill(); }
  g.restore();
  // арабский текст: золото на тёплой полупрозрачной подложке, проявляется справа налево
  let g0 = GATHER(), shown = ss(seg(t, g0, g0 + 1.2)) * (1 - ss(seg(t, DUR - 2.2, DUR - 1.2))), SRC = null;
  if (CT.arpages) {   // длинное: арабский текст текущей страницы (dua_page), появляется со страницей и гаснет после неё
    shown = 0; const P = TL.pages, i = P.findIndex(p => t >= (p.g0 ?? p.tr - 1.2) && t < p.end + .25);
    if (i >= 0) { const p = P[i], key = p.dua + '_' + p.page, prev = P[i - 1], same = prev && prev.dua + '_' + prev.page === key && (p.g0 ?? p.tr - 1.2) - prev.end < .6;
      let s0 = p.g0 ?? p.tr - 1.2; if (same) { let j = i; while (j > 0 && P[j - 1].dua + '_' + P[j - 1].page === key && (P[j].g0 ?? P[j].tr - 1.2) - P[j - 1].end < .6) j--; s0 = P[j].g0 ?? P[j].tr - 1.2; }
      const nx = P[i + 1], cont = nx && nx.dua + '_' + nx.page === key && (nx.g0 ?? nx.tr - 1.2) - p.end < .6;
      AR = CT.arpages[key]; SRC = CT.srcs && CT.srcs[p.dua]; g0 = s0; shown = ss(seg(t, s0, s0 + .8)) * (cont ? 1 : 1 - ss(seg(t, p.end - .2, p.end + .25))); }
  }
  const IF = CT.info ? infoFull(t, CT.info, tm) : 0; shown *= 1 - IF;
  if (shown > 0 && AR) {
    const n = AR.length, maxW = W * (V ? .84 : .62); let fs = V ? (n > 5 ? 60 : n > 3 ? 76 : n > 2 ? 86 : 98) : (n > 2 ? 64 : 76);
    g.font = `700 ${fs}px Naskh`; while (Math.max(...AR.map(l => g.measureText(l).width)) > maxW && fs > 40) { fs -= 2; g.font = `700 ${fs}px Naskh`; }
    const LH = fs * 1.55, top = V ? H * .1 : H * .1, boxH = LH * n + fs * .7, boxW = Math.max(...AR.map(l => g.measureText(l).width)) + fs * 1.3, bx = W / 2 - boxW / 2;
    g.globalAlpha = shown;
    const bg = g.createLinearGradient(0, top, 0, top + boxH); bg.addColorStop(0, 'rgba(34,22,12,.66)'); bg.addColorStop(1, 'rgba(34,22,12,.56)');
    g.fillStyle = bg; g.beginPath(); g.roundRect(bx, top, boxW, boxH, 28); g.fill();
    g.strokeStyle = 'rgba(246,206,120,.75)'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(bx + 8, top + 8, boxW - 16, boxH - 16, 22); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    AR.forEach((l, i) => { const y = top + fs * .35 + LH * (i + .5) + fs * .32, u = ss(seg(t, g0 + .3 + i * .45, g0 + 1.3 + i * .45)), wl = g.measureText(l).width;
      g.save(); g.beginPath(); g.rect(W / 2 + wl / 2 + 20 - (wl + 40) * u, y - fs * 1.3, (wl + 40) * u, fs * 2); g.clip();
      g.shadowColor = 'rgba(20,10,0,.8)'; g.shadowBlur = 5; g.shadowOffsetY = 2;
      const gg = g.createLinearGradient(0, y - fs, 0, y + fs * .3); gg.addColorStop(0, '#fff6d2'); gg.addColorStop(.45, '#f7d27a'); gg.addColorStop(1, '#c8902e');
      g.fillStyle = gg; g.fillText(l, W / 2, y); g.restore(); });
    if (SRC) { g.font = `italic ${V ? 34 : 28}px LoraI`; const sw = g.measureText(SRC).width + 40, sy = top + boxH + (V ? 44 : 36); g.fillStyle = 'rgba(34,22,12,.6)'; g.beginPath(); g.roundRect(W / 2 - sw / 2, sy - (V ? 32 : 27), sw, V ? 46 : 40, 18); g.fill(); g.fillStyle = '#fbe7b8'; g.fillText(SRC, W / 2, sy); }
    g.globalAlpha = 1;
  }
  if (CT.info) drawInfo(g, t, CT.info, tm, W, H);
  // субтитры: светлая плашка внизу
  const act = TL.subs.filter(s => t >= s.t0 && t <= s.t1); if (!act.length) return;
  const order = { tr: 0, ru: 1, narr: 1 }; act.sort((a, b) => order[a.kind] - order[b.kind]);
  const maxw = W * (V ? .82 : .7); let sc = 1, blocks, tot;
  const fit = list => { for (sc = 1; sc > .66; sc -= .04) { blocks = list.map(s => { g.font = s.kind === 'tr' ? `italic ${Math.round((V ? 40 : 34) * sc)}px LoraI` : `600 ${Math.round((V ? 48 : 40) * sc)}px Lora`; return { s, lines: wrap(g, s.text, maxw), lh: (s.kind === 'tr' ? (V ? 52 : 44) : (V ? 60 : 52)) * sc }; });
    tot = blocks.reduce((a, b) => a + b.lines.length * b.lh, 0) + 14 * (blocks.length - 1); if (tot < (V ? 330 : 230)) return true; } return false; };
  if (!fit(act) && act.some(s => s.kind === 'tr')) fit(act.filter(s => s.kind !== 'tr'));
  const pb = V ? H * .86 : H * .93, py = pb - tot - 40, pw = maxw + 80;
  g.fillStyle = 'rgba(255,249,236,.86)'; g.beginPath(); g.roundRect(W / 2 - pw / 2, py, pw, tot + 50, 26); g.fill();
  g.strokeStyle = 'rgba(200,150,60,.7)'; g.lineWidth = 2; g.stroke();
  let y = py + 25; g.textBaseline = 'top';
  for (const b of blocks) { const fade = 1 - ss(seg(t, b.s.t1 - .35, b.s.t1)), fin = ss(seg(t, b.s.t0, b.s.t0 + .35));
    g.globalAlpha = fade * fin; g.font = b.s.kind === 'tr' ? `italic ${Math.round((V ? 40 : 34) * sc)}px LoraI` : `600 ${Math.round((V ? 48 : 40) * sc)}px Lora`; g.fillStyle = b.s.kind === 'tr' ? '#9a5a1c' : '#2d2418';
    for (const ln of b.lines) { mixed(g, ln, W / 2, y); y += b.lh; } y += 14; }
  g.globalAlpha = 1;
  if (t > DUR - 1.4) { g.fillStyle = `rgba(255,248,232,${ss(seg(t, DUR - 1.4, DUR - .1))})`; g.fillRect(0, 0, W, H); }
}
