// Инфографика поверх «Картины Рая» (выбор пользователя 4.12, вариант 1): анимированные карточки по смыслу слов.
// content.info = [{from, to?, kind, ...}]; from/to — id клипа («a1», «h1+2») или секунды.
//   count:   {value, label, note?, prefix?, suffix?}         — большая цифра считает от 0
//   steps:   {title, items: [{icon, text, at?}]}              — список с иконками; пункт загорается в момент at
//   compare: {left: {value, label, icon?}, right: {...}, sign?: '=' | '→'}
//   icon:    {icon, text, note?}                              — одна иконка с подписью
//   source:  {book, num, grade?}                              — плашка источника
// Карточки steps/compare/count (full) занимают верх кадра — арабский блок на это время уходит.
// Иконки — только предметы и природа; людей, пророков, сахабов, ангелов не рисуем.
import { clamp, lerp, ss, seg, eo, back } from './common.js';

let GOLD = '#c8902e', INK = '#2d2418', BROWN = '#7a4a1a', CARD = 'rgba(255,249,236,.92)';
// ночная тема для «Бумажного фонаря»: тёмно-синяя карточка, тёплый светлый текст
export function setTheme(night) { if (night) { GOLD = '#f2c45a'; INK = '#fbf3e2'; BROWN = '#f3c27a'; CARD = 'rgba(10,14,38,.78)'; } }
const ICONS = {
  sun(g, s) { g.fillStyle = '#f2b33a'; g.beginPath(); g.arc(0, 0, s * .26, 0, 7); g.fill(); g.strokeStyle = '#f2b33a'; g.lineWidth = s * .07; g.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(Math.cos(a) * s * .36, Math.sin(a) * s * .36); g.lineTo(Math.cos(a) * s * .48, Math.sin(a) * s * .48); g.stroke(); } },
  sunrise(g, s) { g.save(); g.beginPath(); g.rect(-s, -s, 2 * s, s * 1.1); g.clip(); g.translate(0, s * .12); ICONS.sun(g, s); g.restore(); g.strokeStyle = BROWN; g.lineWidth = s * .06; g.beginPath(); g.moveTo(-s * .5, s * .14); g.lineTo(s * .5, s * .14); g.stroke(); },
  scales(g, s) { g.strokeStyle = BROWN; g.fillStyle = GOLD; g.lineWidth = s * .06; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -s * .4); g.lineTo(0, s * .35); g.moveTo(-s * .25, s * .38); g.lineTo(s * .25, s * .38); g.moveTo(-s * .4, -s * .28); g.lineTo(s * .4, -s * .28); g.stroke();
    for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * s * .4, -s * .28); g.lineTo(d * s * .4 - s * .14, s * .05); g.moveTo(d * s * .4, -s * .28); g.lineTo(d * s * .4 + s * .14, s * .05); g.stroke(); g.beginPath(); g.arc(d * s * .4, s * .05, s * .15, 0, Math.PI); g.fill(); } },
  box(g, s) { g.fillStyle = '#d9a35a'; g.strokeStyle = BROWN; g.lineWidth = s * .05; g.beginPath(); g.rect(-s * .34, -s * .22, s * .68, s * .5); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-s * .34, -s * .05); g.lineTo(s * .34, -s * .05); g.moveTo(0, -s * .22); g.lineTo(0, s * .28); g.stroke();
    g.strokeStyle = GOLD; g.lineWidth = s * .07; g.beginPath(); g.moveTo(-s * .2, -s * .32); g.lineTo(0, -s * .46); g.lineTo(s * .2, -s * .32); g.stroke(); },
  speech(g, s) { g.fillStyle = '#fff6e0'; g.strokeStyle = BROWN; g.lineWidth = s * .05; g.beginPath(); g.roundRect(-s * .42, -s * .32, s * .84, s * .5, s * .14); g.moveTo(-s * .1, s * .18); g.lineTo(-s * .24, s * .4); g.lineTo(s * .08, s * .18); g.fill(); g.stroke();
    g.fillStyle = '#e0546a'; g.beginPath(); g.moveTo(0, s * .08); g.bezierCurveTo(-s * .2, -s * .06, -s * .12, -s * .26, 0, -s * .14); g.bezierCurveTo(s * .12, -s * .26, s * .2, -s * .06, 0, s * .08); g.fill(); },
  steps(g, s) { g.fillStyle = BROWN; for (const [x, y, r] of [[-s * .18, s * .22, 0], [s * .14, -s * .12, .2]]) { g.save(); g.translate(x, y); g.rotate(r); g.beginPath(); g.ellipse(0, 0, s * .1, s * .17, 0, 0, 7); g.fill(); for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(-s * .07 + i * s * .047, -s * .22, s * .03, 0, 7); g.fill(); } g.restore(); }
    g.fillStyle = GOLD; g.beginPath(); g.moveTo(s * .3, -s * .45); g.lineTo(s * .44, -s * .3); g.lineTo(s * .16, -s * .3); g.closePath(); g.fill(); },
  path(g, s) { g.strokeStyle = BROWN; g.lineWidth = s * .06; g.beginPath(); g.moveTo(-s * .45, s * .35); g.quadraticCurveTo(0, s * .05, s * .45, s * .35); g.stroke();
    g.fillStyle = '#9a8a78'; g.beginPath(); g.ellipse(s * .08, s * .05, s * .14, s * .1, 0, 0, 7); g.fill(); g.strokeStyle = GOLD; g.lineWidth = s * .07; g.lineCap = 'round'; g.beginPath(); g.moveTo(s * .08, -s * .05); g.lineTo(s * .08, -s * .38); g.moveTo(-s * .04, -s * .26); g.lineTo(s * .08, -s * .38); g.lineTo(s * .2, -s * .26); g.stroke(); },
  mat(g, s) { g.fillStyle = '#3f7a5a'; g.strokeStyle = GOLD; g.lineWidth = s * .05; g.beginPath(); g.roundRect(-s * .26, -s * .42, s * .52, s * .84, s * .05); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-s * .16, -s * .1); g.lineTo(-s * .16, -s * .22); g.quadraticCurveTo(0, -s * .38, s * .16, -s * .22); g.lineTo(s * .16, -s * .1); g.stroke(); },
  heart(g, s) { g.fillStyle = '#e0546a'; g.beginPath(); g.moveTo(0, s * .36); g.bezierCurveTo(-s * .55, 0, -s * .3, -s * .45, 0, -s * .18); g.bezierCurveTo(s * .3, -s * .45, s * .55, 0, 0, s * .36); g.fill(); },
  book(g, s) { g.fillStyle = '#2f6a4a'; g.strokeStyle = GOLD; g.lineWidth = s * .05; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(0, -s * .26); g.quadraticCurveTo(d * s * .2, -s * .36, d * s * .44, -s * .3); g.lineTo(d * s * .44, s * .3); g.quadraticCurveTo(d * s * .2, s * .24, 0, s * .34); g.closePath(); g.fill(); g.stroke(); } },
  moon(g, s) { g.fillStyle = '#f2c45a'; g.beginPath(); g.arc(0, 0, s * .36, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(s * .16, -s * .1, s * .3, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; },
  bones(g, s) { g.strokeStyle = BROWN; g.fillStyle = '#fff6e0'; g.lineWidth = s * .05; g.save(); g.rotate(-.6); g.beginPath(); g.rect(-s * .3, -s * .06, s * .6, s * .12); for (const x of [-s * .32, s * .32]) for (const y of [-s * .08, s * .08]) { g.moveTo(x + s * .09, y); g.arc(x, y, s * .09, 0, 7); } g.fill(); g.stroke(); g.restore(); },
  coin(g, s) { g.fillStyle = '#f2c45a'; g.strokeStyle = BROWN; g.lineWidth = s * .05; g.beginPath(); g.arc(0, 0, s * .34, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.arc(0, 0, s * .24, 0, 7); g.stroke(); },
  mosque(g, s) { g.fillStyle = GOLD; g.beginPath(); g.rect(-s * .36, 0, s * .72, s * .34); g.moveTo(-s * .22, 0); g.bezierCurveTo(-s * .24, -s * .2, -s * .06, -s * .3, 0, -s * .38); g.bezierCurveTo(s * .06, -s * .3, s * .24, -s * .2, s * .22, 0); g.fill(); g.fillRect(-s * .44, -s * .3, s * .07, s * .64); g.fillRect(s * .37, -s * .3, s * .07, s * .64); },
  star(g, s) { g.fillStyle = '#f2c45a'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? s * .18 : s * .42; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); },
};
export function icon(g, name, x, y, s, a = 1) { const f = ICONS[name] || ICONS.star; g.save(); g.globalAlpha *= a; g.translate(x, y); f(g, s); g.restore(); }

function card(g, x, y, w, h, a) {
  g.save(); g.globalAlpha = a; g.shadowColor = 'rgba(60,40,10,.25)'; g.shadowBlur = 24; g.shadowOffsetY = 8;
  g.fillStyle = CARD; g.beginPath(); g.roundRect(x, y, w, h, 30); g.fill(); g.shadowColor = 'transparent';
  g.strokeStyle = 'rgba(200,150,60,.8)'; g.lineWidth = 3; g.beginPath(); g.roundRect(x + 9, y + 9, w - 18, h - 18, 22); g.stroke(); g.restore();
}
function fitText(g, text, font, size, maxw) { let s = size; g.font = font.replace('$', s); while (g.measureText(text).width > maxw && s > 20) { s -= 2; g.font = font.replace('$', s); } return s; }
function wrap(g, text, maxw) { const ws = text.split(' '), L = ['']; for (const w of ws) { const c = (L[L.length - 1] + ' ' + w).trim(); if (g.measureText(c).width <= maxw || !L[L.length - 1]) L[L.length - 1] = c; else L.push(w); } return L; }

// возвращает долю «полной» карточки (0..1): на неё уходит арабский блок
export function drawInfo(g, t, list, tm, W, H) {
  if (!list || !list.length) return 0;
  const V = H > W; let full = 0;
  list.forEach((it, k) => {
    const t0 = tm(it.from), t1 = it.to != null ? tm(it.to) : (k + 1 < list.length ? tm(list[k + 1].from) - .2 : t0 + 6);
    const a = ss(seg(t, t0, t0 + .5)) * (1 - ss(seg(t, t1 - .4, t1))); if (a <= 0) return;
    const pop = back(seg(t, t0, t0 + .6)), isFull = ['steps', 'compare', 'count'].includes(it.kind) && !it.small;
    if (isFull) full = Math.max(full, a);
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
    const cw = W * (V ? .86 : .5), cx = W / 2, top = V ? H * .09 : H * .08;
    if (it.kind === 'count') {
      const ch = V ? 520 : 360; g.translate(cx, top + ch / 2); g.scale(lerp(.85, 1, pop), lerp(.85, 1, pop)); g.translate(-cx, -(top + ch / 2));
      card(g, cx - cw / 2, top, cw, ch, a); g.globalAlpha = a;
      const v = Math.round(it.value * eo(seg(t, t0 + .2, t0 + 1.8))), txt = (it.prefix || '') + v + (it.suffix || '');
      if (it.icon) icon(g, it.icon, cx, top + (V ? 95 : 70), V ? 120 : 90, a);
      g.font = `700 ${V ? 190 : 130}px Lora`; const gg = g.createLinearGradient(0, top + 140, 0, top + 340); gg.addColorStop(0, '#e9b54a'); gg.addColorStop(1, '#a86a1c'); g.fillStyle = gg; g.fillText(txt, cx, top + (V ? 265 : 175));
      g.fillStyle = INK; fitText(g, it.label, '600 $px Lora', V ? 52 : 40, cw - 80); g.fillText(it.label, cx, top + (V ? 405 : 270));
      if (it.note) { g.fillStyle = BROWN; fitText(g, it.note, 'italic $px LoraI', V ? 36 : 28, cw - 80); g.fillText(it.note, cx, top + (V ? 465 : 318)); }
    } else if (it.kind === 'steps') {
      const n = it.items.length, rowH = V ? 118 : 70, ch = (V ? 130 : 90) + n * rowH; card(g, cx - cw / 2, top, cw, ch, a); g.globalAlpha = a;
      g.fillStyle = BROWN; fitText(g, it.title, '700 $px Lora', V ? 50 : 38, cw - 80); g.fillText(it.title, cx, top + (V ? 70 : 50));
      it.items.forEach((s, i) => {
        const ta = s.at != null ? tm(s.at) : t0 + .4 + i * .35, ia = ss(seg(t, ta - .2, ta + .3)), y = top + (V ? 130 : 90) + rowH * (i + .5);
        const cur = s.at != null && t >= ta && (i + 1 >= n || it.items[i + 1].at == null || t < tm(it.items[i + 1].at));
        g.globalAlpha = a * (ia * .9 + .1);
        if (cur) { g.fillStyle = 'rgba(242,196,90,.28)'; g.beginPath(); g.roundRect(cx - cw / 2 + 24, y - rowH / 2 + 6, cw - 48, rowH - 12, 18); g.fill(); }
        const ix = cx - cw / 2 + (V ? 90 : 60); g.fillStyle = 'rgba(200,150,60,.18)'; g.beginPath(); g.arc(ix, y, V ? 46 : 30, 0, 7); g.fill();
        icon(g, s.icon, ix, y, (V ? 82 : 54) * lerp(.6, 1, back(seg(t, ta - .2, ta + .4))), 1);
        g.textAlign = 'left'; g.fillStyle = INK; const tw = cw - (V ? 190 : 130); g.font = `600 ${V ? 40 : 30}px Lora`; const L = wrap(g, s.text, tw);
        const fs = L.length > 2 ? (V ? 32 : 24) : (V ? 40 : 30); g.font = `600 ${fs}px Lora`; const L2 = wrap(g, s.text, tw);
        L2.forEach((l, j) => g.fillText(l, ix + (V ? 70 : 46), y + (j - (L2.length - 1) / 2) * fs * 1.15)); g.textAlign = 'center';
        g.fillStyle = GOLD; g.font = `700 ${V ? 30 : 22}px Lora`; g.fillText(String(i + 1), ix + (V ? 36 : 24), y - (V ? 36 : 24));
      });
    } else if (it.kind === 'compare') {
      const ch = V ? 480 : 330; card(g, cx - cw / 2, top, cw, ch, a); g.globalAlpha = a;
      if (it.title) { g.fillStyle = BROWN; fitText(g, it.title, '700 $px Lora', V ? 46 : 34, cw - 80); g.fillText(it.title, cx, top + (V ? 62 : 46)); }
      const side = (o, x, d) => { const p = back(seg(t, t0 + .2 + d, t0 + .8 + d)); g.save(); g.globalAlpha = a * clamp(p); g.translate(x, top + ch * .55); g.scale(lerp(.6, 1, p), lerp(.6, 1, p));
        if (o.icon) icon(g, o.icon, 0, -(V ? 110 : 80), V ? 110 : 80, 1);
        g.font = `700 ${V ? 110 : 80}px Lora`; const gg = g.createLinearGradient(0, -50, 0, 50); gg.addColorStop(0, '#e9b54a'); gg.addColorStop(1, '#a86a1c'); g.fillStyle = gg; g.fillText(String(o.value), 0, V ? 20 : 12);
        g.fillStyle = INK; g.font = `600 ${V ? 36 : 28}px Lora`; wrap(g, o.label, cw * .4).forEach((l, j) => g.fillText(l, 0, (V ? 100 : 72) + j * (V ? 42 : 32))); g.restore(); };
      side(it.left, cx - cw * .25, 0); side(it.right, cx + cw * .25, .6);
      g.globalAlpha = a * ss(seg(t, t0 + .5, t0 + .9)); g.fillStyle = GOLD; g.font = `700 ${V ? 110 : 80}px Lora`; g.fillText(it.sign || '=', cx, top + ch * .55 + (V ? 10 : 6));
    } else if (it.kind === 'icon') {
      const ch = V ? 210 : 150, y0 = V ? H * .37 : H * .4; g.translate(cx, y0 + ch / 2); g.scale(lerp(.8, 1, pop), lerp(.8, 1, pop)); g.translate(-cx, -(y0 + ch / 2));
      const w2 = W * (V ? .72 : .42); card(g, cx - w2 / 2, y0, w2, ch, a); g.globalAlpha = a; icon(g, it.icon, cx - w2 / 2 + (V ? 100 : 72), y0 + ch / 2, V ? 120 : 86, 1);
      g.textAlign = 'left'; g.fillStyle = INK; const tw = w2 - (V ? 200 : 150); fitText(g, it.text, '700 $px Lora', V ? 46 : 34, tw); g.fillText(it.text, cx - w2 / 2 + (V ? 180 : 130), y0 + ch / 2 - (it.note ? (V ? 22 : 16) : 0));
      if (it.note) { g.fillStyle = BROWN; fitText(g, it.note, 'italic $px LoraI', V ? 32 : 24, tw); g.fillText(it.note, cx - w2 / 2 + (V ? 180 : 130), y0 + ch / 2 + (V ? 30 : 22)); }
    } else if (it.kind === 'source') {
      const txt = it.book + (it.num ? ' № ' + it.num : '') + (it.grade ? ' · ' + it.grade : ''); g.font = `600 ${V ? 38 : 28}px Lora`; const w2 = g.measureText(txt).width + (V ? 150 : 110), h2 = V ? 96 : 70, y0 = V ? H * .55 : H * .62;
      card(g, cx - w2 / 2, y0, w2, h2, a); g.globalAlpha = a; icon(g, 'book', cx - w2 / 2 + (V ? 60 : 44), y0 + h2 / 2, V ? 70 : 50, 1); g.fillStyle = INK; g.fillText(txt, cx + (V ? 30 : 22), y0 + h2 / 2);
    }
    g.restore();
  });
  return full;
}
export function infoFull(t, list, tm) {
  let full = 0; (list || []).forEach((it, k) => { if (!['steps', 'compare', 'count'].includes(it.kind) || it.small) return;
    const t0 = tm(it.from), t1 = it.to != null ? tm(it.to) : (k + 1 < list.length ? tm(list[k + 1].from) - .2 : t0 + 6);
    full = Math.max(full, ss(seg(t, t0, t0 + .5)) * (1 - ss(seg(t, t1 - .4, t1))));
    const nx = list[k + 1];   // соседняя полная карточка близко — арабский блок между ними не мигает
    if (nx && ['steps', 'compare', 'count'].includes(nx.kind) && !nx.small) { const n0 = tm(nx.from); if (n0 - t1 < 1.5 && t >= t1 - .4 && t <= n0 + .5) full = 1; } }); return full;
}
