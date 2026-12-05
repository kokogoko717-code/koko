// «Бумажный фонарь» — шортс/длинное как светящаяся бумажная вырезка (Lemo-Opuscar Paper-cut Lightbox) + золотой арабский текст.
// Читает content.json (+ timeline.json). Сцены: content.lantern = [{from, scene, move}] — masjid | pustynya | sad; move: push | pull | driftL | driftR.
import { build } from './scenes.js';
import { drawInfo, infoFull, setTheme } from './info.js';
import { clamp, lerp, ss, seg, eio, hash, cv } from './lantern.js';

let TL, CT, W, H, WW, WH, SH = [], OV, og, AR, DUR, ctx, BUF;
function voT(id) { const [n, k] = String(id).split('#'), vs = TL.vo.filter(v => v.id === n), v = vs[(+k || 1) - 1]; return v ? v.t : null; }
function tm(v) { if (typeof v === 'number') return v; const m = String(v).match(/^([\w#]+)([+-][\d.]+)?$/); const b = m && voT(m[1]); return b == null ? 0 : b + (m[2] ? +m[2] : 0); }

export async function setup(canvas) {
  TL = await (await fetch('timeline.json')).json(); CT = await (await fetch('content.json')).json(); DUR = TL.DUR;
  [W, H] = (CT.size || '1080x1920').split('x').map(Number); WW = Math.round(W * 1.1); WH = Math.round(H * 1.1);
  await Promise.all(['700 80px Naskh', '600 45px Lora', 'italic 38px LoraI', '45px Amiri'].map(f => document.fonts.load(f)));
  canvas.width = W; canvas.height = H; ctx = canvas.getContext('2d'); BUF = cv(W, H);
  OV = document.getElementById('ov'); OV.width = W; OV.height = H; og = OV.getContext('2d');
  AR = CT.page ? (CT.page.ar_v || CT.page.ar) : null; setTheme(true);
  const plan = CT.lantern && CT.lantern.length ? CT.lantern : [{ scene: 'masjid' }, { from: 'd1_0_tr', scene: 'sad' }, { from: 'a1', scene: 'pustynya' }, { from: 'c1', scene: 'masjid', move: 'pull' }];
  const cache = {};
  SH = plan.map((p, i) => ({ S: cache[p.scene] || (cache[p.scene] = build(p.scene, WW, WH)), t0: i === 0 ? 0 : tm(p.from) - .5, move: p.move || ['push', 'driftL', 'push', 'driftR'][i % 4], first: i === 0 }));
  window.DUR = DUR;
  return frame;
}

function drawShot(g, sh, t, t1) {
  const S = sh.S, u = eio(seg(t, sh.t0, t1)), fl = 1 + .06 * Math.sin(7.3 * t) * Math.sin(3.1 * t);
  const on = sh.first ? ss(seg(t, .15, 1.2)) : 1, win = sh.first ? ss(seg(t, 1.3, 2.3)) : 1;
  let zoom = 1, pan = 0; if (sh.move === 'push') zoom = lerp(1, 1.07, u); else if (sh.move === 'pull') zoom = lerp(1.07, 1, u); else pan = (sh.move === 'driftL' ? 1 : -1) * lerp(-1, 1, u) * (WW - W) * .45;
  const jx = Math.sin(t * .9) * 1.2 + Math.sin(t * 2.3) * .6, jy = Math.cos(t * .7) * 1.2;
  const place = d => { const z = 1 + (zoom - 1) * (.35 + .65 * d); g.setTransform(z, 0, 0, z, W / 2 - WW / 2 * z + pan * (.3 + .7 * d) + jx * d, H / 2 - WH / 2 * z + jy * d); };
  // небо (самый задний лист): градиент, звёзды-проколы, луна
  place(0);
  const sk = g.createLinearGradient(0, 0, 0, WH * .8); sk.addColorStop(0, S.sky[0]); sk.addColorStop(.6, S.sky[1]); sk.addColorStop(1, S.sky[2]);
  g.globalAlpha = 1; g.fillStyle = '#02030a'; g.fillRect(-50, -50, WW + 100, WH + 100); g.globalAlpha = .25 + .75 * on; g.fillStyle = sk; g.fillRect(-50, -50, WW + 100, WH + 100);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 110; i++) { const x = hash(i * 3.7) * WW, y = hash(i * 9.1) * WH * .6, tw = .55 + .45 * Math.sin(t * (1 + hash(i) * 2.5) + i), r = .8 + hash(i * 5) * 2.4; g.globalAlpha = on * tw * .9; g.fillStyle = '#fff1d0'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  if (S.moon) { const [mx, my, mr] = S.moon, gl = g.createRadialGradient(mx, my, mr * .5, mx, my, mr * 4); gl.addColorStop(0, 'rgba(255,226,170,.55)'); gl.addColorStop(1, 'rgba(255,200,140,0)');
    g.globalAlpha = on * fl; g.fillStyle = gl; g.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = .3 + .7 * on; if (!S.moonC) { const mc = cv(mr * 2 + 8, mr * 2 + 8), m = mc.getContext('2d'); m.fillStyle = '#fff3d6'; m.beginPath(); m.arc(mr + 4, mr + 4, mr, 0, 7); m.fill(); m.globalCompositeOperation = 'destination-out'; m.beginPath(); m.arc(mr + 4 + mr * .5, mr + 4 - mr * .25, mr * .85, 0, 7); m.fill(); S.moonC = mc; }
    g.drawImage(S.moonC, mx - mr - 4, my - mr - 4); }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  // листы
  S.L.forEach((L, k) => {
    place(L.depth);
    g.globalAlpha = .55; g.drawImage(L.shadow, 7, 16);
    g.globalAlpha = 1; g.drawImage(L.dark, 0, 0);
    const lk = sh.first ? ss(seg(t, .3 + k * .3, .9 + k * .3)) : 1; g.globalAlpha = clamp(lk * fl); g.drawImage(L.lit, 0, 0);
    if (L.em) { g.globalCompositeOperation = 'lighter'; const wk = win * (.85 + .15 * Math.sin(t * 2.1 + k)) * fl; g.globalAlpha = clamp(wk); g.drawImage(L.em, 0, 0); g.globalAlpha = clamp(wk * .9); g.drawImage(L.bloom, 0, 0); g.globalCompositeOperation = 'source-over'; }
    g.globalAlpha = 1;
    // движущиеся вырезки на своём слое
    for (const p of S.props) if (p.kind === 'caravan' && Math.abs(p.depth - L.depth) < .05) { const f = p.frames[Math.floor(t * 3) % p.frames.length], x = ((t * p.speed + 200) % (WW + 1300)) - 1150; g.globalAlpha = .5; g.drawImage(f.shadow, x + 5, p.y - f.h + 12); g.globalAlpha = 1; g.drawImage(f.dark, x, p.y - f.h); g.globalAlpha = clamp(on); g.drawImage(f.lit, x, p.y - f.h); g.globalAlpha = 1; }
    if (S.water && L.depth === .52) { const [wx, y0, y1] = S.water; g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const v = hash(i * 4.1), y = lerp(y0 + 10, y1 - 10, v), w = 20 + v * 90, x = wx + (hash(i * 7.3) - .5) * (60 + v * 260) + Math.sin(t * .8 + i) * 12, ph = .5 + .5 * Math.sin(t * (1.3 + hash(i) * 2) + i); g.globalAlpha = ph * .7 * on; g.fillStyle = '#ffdca0'; g.fillRect(x - w / 2, y, w, 3 + v * 3); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
  });
  // фонари на нитях (перед всем, кроме рамки уже нарисованной — висят внутри арки)
  for (const p of S.props) if (p.kind === 'fanous') { place(p.depth); const a = Math.sin(t * 1.1 + p.x * .01) * .05; g.translate(p.x, p.y); g.rotate(a);
    g.strokeStyle = 'rgba(20,14,8,.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, p.len); g.stroke(); g.translate(-p.ox, p.len - p.oy + 60);
    g.globalAlpha = .5; g.drawImage(p.spr.shadow, 8, 18); g.globalAlpha = 1; g.drawImage(p.spr.dark, 0, 0); g.globalAlpha = clamp(on); g.drawImage(p.spr.lit, 0, 0);
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = clamp(win * fl); g.drawImage(p.spr.em, 0, 0); g.drawImage(p.spr.bloom, 0, 0); g.drawImage(p.spr.bloom, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
  // светлячки
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < (S.flies || 0); i++) { const x = (hash(i * 2.9) * W + Math.sin(t * .5 + i) * 60) % W, y = H * (.5 + .3 * hash(i * 6.1)) + Math.sin(t * .7 + i * 2) * 40, b = .5 + .5 * Math.sin(t * 2.4 + i * 1.7);
    const r = g.createRadialGradient(x, y, 0, x, y, 16); r.addColorStop(0, `rgba(255,236,160,${.9 * b * win})`); r.addColorStop(1, 'rgba(255,220,120,0)'); g.fillStyle = r; g.fillRect(x - 16, y - 16, 32, 32); }
  g.globalCompositeOperation = 'source-over';
  // виньетка
  const vg = g.createRadialGradient(W / 2, H * .5, H * .3, W / 2, H * .5, H * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,8,.45)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
}
function frame(t) {
  t = clamp(t, 0, DUR - 1e-4);
  let i = 0; for (let k = 0; k < SH.length; k++) if (t >= SH[k].t0) i = k;
  const t1 = k => k + 1 < SH.length ? SH[k + 1].t0 + 1 : DUR;
  ctx.setTransform(1, 0, 0, 1, 0, 0); drawShot(ctx, SH[i > 0 && t < SH[i].t0 + 1 ? i - 1 : i], t, t1(i > 0 && t < SH[i].t0 + 1 ? i - 1 : i));
  if (i > 0 && t < SH[i].t0 + 1) { const b = BUF.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, W, H); drawShot(b, SH[i], t, t1(i)); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = ss(seg(t, SH[i].t0, SH[i].t0 + 1)); ctx.drawImage(BUF, 0, 0); ctx.globalAlpha = 1; }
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
  // субтитры: тёмная плашка внизу
  const act = TL.subs.filter(s => t >= s.t0 && t <= s.t1); if (!act.length) return;
  const order = { tr: 0, ru: 1, narr: 1 }; act.sort((a, b) => order[a.kind] - order[b.kind]);
  const maxw = W * (V ? .82 : .7); let sc = 1, blocks, tot;
  const fit = list => { for (sc = 1; sc > .66; sc -= .04) { blocks = list.map(s => { g.font = s.kind === 'tr' ? `italic ${Math.round((V ? 40 : 34) * sc)}px LoraI` : `600 ${Math.round((V ? 48 : 40) * sc)}px Lora`; return { s, lines: wrap(g, s.text, maxw), lh: (s.kind === 'tr' ? (V ? 52 : 44) : (V ? 60 : 52)) * sc }; });
    tot = blocks.reduce((a, b) => a + b.lines.length * b.lh, 0) + 14 * (blocks.length - 1); if (tot < (V ? 330 : 230)) return true; } return false; };
  if (!fit(act) && act.some(s => s.kind === 'tr')) fit(act.filter(s => s.kind !== 'tr'));
  const pb = V ? H * .86 : H * .93, py = pb - tot - 40, pw = maxw + 80;
  g.fillStyle = 'rgba(8,10,28,.66)'; g.beginPath(); g.roundRect(W / 2 - pw / 2, py, pw, tot + 50, 26); g.fill();
  g.strokeStyle = 'rgba(246,196,110,.55)'; g.lineWidth = 2; g.stroke();
  let y = py + 25; g.textBaseline = 'top';
  for (const b of blocks) { const fade = 1 - ss(seg(t, b.s.t1 - .35, b.s.t1)), fin = ss(seg(t, b.s.t0, b.s.t0 + .35));
    g.globalAlpha = fade * fin; g.font = b.s.kind === 'tr' ? `italic ${Math.round((V ? 40 : 34) * sc)}px LoraI` : `600 ${Math.round((V ? 48 : 40) * sc)}px Lora`; g.fillStyle = b.s.kind === 'tr' ? '#f3c27a' : '#fbf3e2'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 6;
    for (const ln of b.lines) { mixed(g, ln, W / 2, y); y += b.lh; } y += 14; g.shadowBlur = 0; }
  g.globalAlpha = 1;
  if (t > DUR - 1.4) { g.fillStyle = `rgba(2,3,10,${ss(seg(t, DUR - 1.4, DUR - .1))})`; g.fillRect(0, 0, W, H); }
}
