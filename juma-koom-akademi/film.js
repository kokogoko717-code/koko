// «Жума маарек болсун!» — Коом Академи. Сцены и свет — из fonar/engine (Paper-cut Lightbox), текст — свой.
import { build } from './scenes.js';
import { clamp, lerp, ss, seg, eio, hash, cv } from './lantern.js';
let TL, W = 1080, H = 1920, WW, WH, SH = [], OV, og, DUR, ctx, BUF, V;
export async function setup(canvas) {
  TL = await (await fetch('timeline.json')).json(); DUR = TL.DUR; WW = Math.round(W * 1.1); WH = Math.round(H * 1.1);
  await Promise.all([document.fonts.load('700 80px Naskh', 'خير'), document.fonts.load('700 45px Lora', 'Жңөү'), document.fonts.load('italic 38px LoraI', 'Мң'), document.fonts.load('45px Amiri', 'ﷺ')]);
  canvas.width = W; canvas.height = H; ctx = canvas.getContext('2d'); BUF = cv(W, H);
  OV = document.getElementById('ov'); OV.width = W; OV.height = H; og = OV.getContext('2d');
  V = Object.fromEntries(TL.lines.map(l => [l.id, l]));
  const m = build('masjid', WW, WH), s = build('sad', WW, WH);
  SH = [{ S: m, t0: 0, move: 'push', first: true }, { S: s, t0: V.v3.t0 - .8, move: 'driftL' }, { S: s, t0: V.v4.t0 - .6, move: 'push' }, { S: m, t0: V.v5.t0 - .8, move: 'pull' }];
  window.DUR = DUR; return frame;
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

function wrap(g, text, maxw) { const ws = text.split(' '), L = ['']; for (const w of ws) { const c = (L[L.length - 1] + ' ' + w).trim(); if (g.measureText(c).width <= maxw || !L[L.length - 1]) L[L.length - 1] = c; else L.push(w); } return L; }
function mixed(g, s, cx, y) {   // ﷺ — шрифтом Amiri
  const parts = s.split('ﷺ'), segs = []; parts.forEach((p, i) => { if (p) segs.push([p, g.font]); if (i < parts.length - 1) segs.push(['ﷺ', g.font.replace(/Lora\w*/, 'Amiri').replace(/italic /, '').replace(/\d+px/, m => Math.round(parseInt(m) * 1.15) + 'px')]); });
  const f0 = g.font; let w = 0; for (const [p, f] of segs) { g.font = f; w += g.measureText(p).width; }
  let x = cx - w / 2; g.textAlign = 'left'; for (const [p, f] of segs) { g.font = f; g.fillText(p, x, y); x += g.measureText(p).width; } g.font = f0; g.textAlign = 'center';
}

function gold(g, y, fs) { const q = g.createLinearGradient(0, y - fs, 0, y + fs * .3); q.addColorStop(0, '#fff6d2'); q.addColorStop(.45, '#f7d27a'); q.addColorStop(1, '#d29a38'); return q; }
// строка из бумаги: проявляется от края (rtl — справа налево)
function strip(g, s, font, fs, y, u, a, rtl) {
  if (u <= 0 || a <= 0) return; g.save(); g.globalAlpha = a; g.font = font; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const w = g.measureText(s).width + 60, x = W / 2 - w / 2; g.beginPath(); g.rect(rtl ? x + w * (1 - u) : x, y - fs * 1.5, w * u, fs * 2.4); g.clip();
  g.shadowColor = 'rgba(4,6,20,.9)'; g.shadowBlur = 14; g.shadowOffsetY = 5; g.fillStyle = gold(g, y, fs); g.fillText(s, W / 2, y); g.restore();
}
const win = (t, a, b, f = .5) => ss(seg(t, a, a + f)) * (1 - ss(seg(t, b - f, b)));
function rule(g, y, a, w) { g.save(); g.globalAlpha = a; g.fillStyle = '#f7d27a'; g.fillRect(W / 2 - w / 2, y, w * .42, 3); g.fillRect(W / 2 + w * .08, y, w * .42, 3); g.translate(W / 2, y + 1.5); g.rotate(Math.PI / 4); g.fillRect(-9, -9, 18, 18); g.restore(); }
function overlay(t) {
  const g = og; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.shadowBlur = 0; g.shadowOffsetY = 0; g.clearRect(0, 0, W, H);
  // заголовок
  let a = 1 - ss(seg(t, V.v2.t0 - .9, V.v2.t0 - .3)), F = 'Lora';
  strip(g, 'ЖУМА', `700 150px ${F}`, 150, 460, eio(seg(t, .5, 1.3)), a); strip(g, 'МААРЕК', `700 128px ${F}`, 128, 605, eio(seg(t, .8, 1.6)), a); strip(g, 'БОЛСУН!', `700 118px ${F}`, 118, 740, eio(seg(t, 1.1, 1.9)), a);
  // хадисы: арабский текст на подложке + источник
  for (const id of ['v2', 'v3']) { const l = V[id], s0 = l.t0 - .3, al = win(t, s0, l.t1 + .5); if (al <= 0) continue;
    let fs = 92; g.font = `700 ${fs}px Naskh`; while (Math.max(...l.ar.map(x => g.measureText(x).width)) > 780) { fs -= 2; g.font = `700 ${fs}px Naskh`; }
    const LH = fs * 1.7, bw = 890, bh = LH * l.ar.length + fs * .7, top = 330;
    g.save(); g.globalAlpha = al; g.fillStyle = 'rgba(14,14,34,.72)'; g.beginPath(); g.roundRect(W / 2 - bw / 2, top, bw, bh, 28); g.fill(); g.strokeStyle = 'rgba(246,206,120,.75)'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(W / 2 - bw / 2 + 9, top + 9, bw - 18, bh - 18, 22); g.stroke(); g.restore();
    l.ar.forEach((x, i) => strip(g, x, `700 ${fs}px Naskh`, fs, top + fs * .35 + LH * (i + .5) + fs * .3, eio(seg(t, s0 + .2 + i * .6, s0 + 1.6 + i * .6)), al, true));
    g.save(); g.globalAlpha = al; g.font = 'italic 38px LoraI'; g.textAlign = 'center'; g.textBaseline = 'middle'; const sw = g.measureText(l.src).width + 56, sy = top + bh + 48; g.fillStyle = 'rgba(14,14,34,.72)'; g.beginPath(); g.roundRect(W / 2 - sw / 2, sy - 32, sw, 64, 22); g.fill(); g.fillStyle = '#fbe7b8'; g.fillText(l.src, W / 2, sy); g.restore(); }
  // пожелание: три слова загораются по голосу
  const w4 = V.v4, d4 = w4.t1 - w4.t0;
  ['Тынчтык', 'Береке', 'Ыйман'].forEach((s, i) => strip(g, s, `700 112px ${F}`, 112, 450 + i * 155, eio(seg(t, w4.t0 + d4 * [.30, .52, .74][i], w4.t0 + d4 * [.30, .52, .74][i] + .7)), 1 - ss(seg(t, w4.t1 + .1, w4.t1 + .6))));
  // подпись
  const e = V.v5.t0; strip(g, 'КООМ', `700 160px ${F}`, 160, 470, eio(seg(t, e + .5, e + 1.3)), 1); strip(g, 'АКАДЕМИ', `700 128px ${F}`, 128, 620, eio(seg(t, e + .8, e + 1.6)), 1);
  rule(g, 680, ss(seg(t, e + 1.4, e + 2)), 460); strip(g, 'Жума маарек болсун!', `600 58px ${F}`, 58, 765, eio(seg(t, e + 1.6, e + 2.5)), 1);
  // субтитры
  for (const l of TL.lines) { const al = win(t, l.t0 - .2, l.t1 + .5, .3); if (al <= 0) continue;
    g.save(); g.globalAlpha = al; g.font = '600 50px Lora'; const L = wrap(g, l.sub, 800), lh = 66, h = L.length * lh + 48, y0 = 1625 - h;
    g.fillStyle = 'rgba(8,10,28,.74)'; g.beginPath(); g.roundRect(90, y0, 900, h, 26); g.fill(); g.strokeStyle = 'rgba(246,196,110,.55)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#fbf3e2'; g.textBaseline = 'middle'; L.forEach((s, i) => mixed(g, s, W / 2, y0 + 24 + lh * (i + .5))); g.restore(); }
  const o = ss(seg(t, DUR - .7, DUR - .05)); if (o > 0) { g.globalAlpha = 1; g.fillStyle = `rgba(2,3,10,${o})`; g.fillRect(0, 0, W, H); }
}
