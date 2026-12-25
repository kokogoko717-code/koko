// Сцены «Бумажного фонаря». Каждая — стопка листов от неба (depth 0) до передней рамки-арки (depth 1).
// Одна температура на сцену: ночь-синяя (masjid), фиолетовая пустыня (pustynya), бирюзовый сад (sad).
import { sheet, rect, archWin, star8, crescent, mosque, mosqueWins, palm, cypress, crown, camel, fanousShape, fanousWins, hash, lerp, cv } from './lantern.js';

const ridge = (WW, base, amp, n, seed, bottom) => c => { c.moveTo(0, bottom); for (let i = 0; i <= n; i++) { const x = WW * i / n; c.lineTo(x, base - amp * (.4 + .6 * Math.abs(Math.sin(i * 1.3 + seed) * Math.cos(i * .7 + seed)))); } c.lineTo(WW, bottom); c.closePath(); };
const dune = (WW, base, amp, f, ph, bottom) => c => { c.moveTo(0, bottom); for (let i = 0; i <= 60; i++) { const x = WW * i / 60; c.lineTo(x, base - amp * Math.sin(i / 60 * Math.PI * f + ph) - amp * .4 * Math.sin(i / 60 * Math.PI * f * 2.3 + ph * 2)); } c.lineTo(WW, bottom); c.closePath(); };
function frameArch(WW, WH, top, side) {   // передняя рамка: лист с прорезью-аркой и звёздами по краю
  const x0 = side, x1 = WW - side, cx = WW / 2, yS = top + (x1 - x0) * .55;
  const hole = c => { c.moveTo(x0, WH * .79); c.lineTo(x0, yS); c.quadraticCurveTo(x0, top + (yS - top) * .2, cx, top); c.quadraticCurveTo(x1, top + (yS - top) * .2, x1, yS); c.lineTo(x1, WH * .79); c.closePath(); };
  const stars = c => { for (let i = 0; i < 9; i++) { const u = i / 8, y = lerp(WH * .76, yS, u); star8(c, side * .5, y, 13); star8(c, WW - side * .5, y, 13); } star8(c, cx, top * .55, 20); };
  return { shape: c => { c.rect(0, 0, WW, WH); hole(c); }, stars };
}
const skyFill = (c, WW, WH, stops) => { const g = c.createLinearGradient(0, 0, 0, WH * .8); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };

export function build(name, WW, WH) {
  const L = [], add = (depth, shape, col, o = {}) => { const s = sheet(WW, WH, shape, col, { glow: [WW * .5, WH * .52, WH * .55], ...o }); L.push({ ...s, depth, ...o }); return s; };
  const fr = frameArch(WW, WH, WH * .12, WW * .085);
  const S = { name, L, props: [], moon: null };
  if (name === 'masjid') {
    S.sky = ['#0a1330', '#1c2c66', '#3a4f92']; S.moon = [WW * .5, WH * .172, 38];
    add(.12, ridge(WW, WH * .6, 60, 9, 1.2, WH), '#7d97cf', { trans: .9 });
    add(.3, c => { c.rect(0, WH * .64, WW, WH); mosque(c, WW * .5, WH * .645, 1.15); }, '#5873b4', { trans: .7, holes: c => mosqueWins(c, WW * .5, WH * .645, 1.15), emis: c => mosqueWins(c, WW * .5, WH * .645, 1.15) });
    const houses = c => { c.rect(0, WH * .73, WW, WH); for (let i = 0; i < 9; i++) { const x = i * WW / 8 - 40, w = 110 + hash(i) * 60, h = 90 + hash(i * 3) * 110; c.rect(x - w / 2, WH * .73 - h, w, h + 2); if (i % 3 === 1) { c.moveTo(x - 30, WH * .73 - h); c.arc(x, WH * .73 - h, 30, Math.PI, 0); } } };
    const hw = c => { for (let i = 0; i < 9; i++) { const x = i * WW / 8 - 40, h = 90 + hash(i * 3) * 110; if (hash(i * 7) > .25) archWin(c, x - 18, WH * .73 - h + 30, 18, 34); if (hash(i * 9) > .4) archWin(c, x + 22, WH * .73 - h + 40, 16, 30); } };
    add(.5, houses, '#344c86', { trans: .45, holes: hw, emis: hw });
    add(.72, c => { c.rect(0, WH * .8, WW, WH); palm(c, WW * .12, WH * .81, 1.1, .25); palm(c, WW * .9, WH * .82, 1.25, -.3); palm(c, WW * .78, WH * .82, .8, -.1); }, '#18234c', { trans: .15 });
    add(1, fr.shape, '#090e26', { evenodd: 1, trans: .05, holes: fr.stars, emis: fr.stars });
    S.props.push({ kind: 'fanous', x: WW * .2, y: WH * .12, len: 560, w: 70, depth: .9 }, { kind: 'fanous', x: WW * .8, y: WH * .12, len: 470, w: 64, depth: .9 });
    S.flies = 0;
  } else if (name === 'pustynya') {
    S.sky = ['#1a0f3a', '#3c2a6e', '#8a5c8e']; S.moon = [WW * .28, WH * .34, 70];
    add(.12, dune(WW, WH * .6, 40, 1.6, .5, WH), '#b58cb8', { trans: .9 });
    add(.3, dune(WW, WH * .66, 55, 2.2, 2.1, WH), '#7d5a9a', { trans: .65 });
    S.props.push({ kind: 'caravan', y: WH * .662, s: .55, depth: .32, speed: 26, col: '#4a3470' });
    const tents = c => { c.rect(0, WH * .76, WW, WH); for (const [x, s] of [[WW * .22, 1], [WW * .7, 1.2]]) { c.moveTo(x - 140 * s, WH * .765); c.lineTo(x - 90 * s, WH * .765 - 130 * s); c.lineTo(x, WH * .765 - 175 * s); c.lineTo(x + 90 * s, WH * .765 - 130 * s); c.lineTo(x + 140 * s, WH * .765); c.closePath(); } };
    const tw = c => { for (const [x, s] of [[WW * .22, 1], [WW * .7, 1.2]]) archWin(c, x, WH * .765 - 95 * s, 60 * s, 95 * s); };
    add(.52, c => { dune(WW, WH * .77, 30, 1.2, 4, WH)(c); tents(c); }, '#45306e', { trans: .4, holes: tw, emis: tw, light: '#ffb45c' });
    add(.74, c => { dune(WW, WH * .84, 50, 1.4, 1.1, WH)(c); palm(c, WW * .9, WH * .86, 1.15, -.25); }, '#1d1236', { trans: .12 });
    add(1, fr.shape, '#0c0718', { evenodd: 1, trans: .05, holes: fr.stars, emis: fr.stars });
    S.props.push({ kind: 'fanous', x: WW * .78, y: WH * .12, len: 600, w: 76, depth: .9 });
    S.flies = 0;
  } else {   // sad — сад с рекой и арками
    S.sky = ['#071c2a', '#16465a', '#3a7a84']; S.moon = [WW * .5, WH * .172, 38];
    add(.12, c => { c.rect(0, WH * .64, WW, WH); for (let i = 0; i < 11; i++) crown(c, i * WW / 10, WH * .65, 1.1 + hash(i) * .5); }, '#78b0ac', { trans: .9 });
    const arcade = c => { c.rect(WW * .1, WH * .63, WW * .8, WH); };
    const aw = c => { for (let i = 0; i < 7; i++) archWin(c, WW * (.17 + i * .11), WH * .665, 62, 100); };
    add(.32, arcade, '#4b8486', { trans: .6, holes: aw, emis: aw, light: '#ffcf86' });
    const river = c => { c.moveTo(WW * .42, WH * .7); c.quadraticCurveTo(WW * .3, WH * .78, WW * .1, WH * .9); c.lineTo(WW * .9, WH * .9); c.quadraticCurveTo(WW * .7, WH * .78, WW * .58, WH * .7); c.closePath(); };
    add(.52, c => { c.rect(0, WH * .7, WW, WH); river(c); }, '#2b5f66', { trans: .4, holes: river });
    add(.74, c => { c.rect(0, WH * .84, WW, WH); cypress(c, WW * .14, WH * .85, 1.3); cypress(c, WW * .86, WH * .85, 1.4); crown(c, WW * .3, WH * .85, .7); crown(c, WW * .72, WH * .86, .75); }, '#123438', { trans: .12 });
    add(1, fr.shape, '#061518', { evenodd: 1, trans: .05, holes: fr.stars, emis: fr.stars });
    S.props.push({ kind: 'fanous', x: WW * .2, y: WH * .12, len: 520, w: 66, depth: .9 }, { kind: 'fanous', x: WW * .8, y: WH * .12, len: 600, w: 66, depth: .9 });
    S.water = [WW * .5, WH * .7, WH * .9]; S.flies = 40;
  }
  // спрайты
  for (const p of S.props) {
    if (p.kind === 'fanous') { const w = p.w, sz = Math.ceil(w * 2.2), hh = Math.ceil(w * 1.6 + 80); p.spr = sheet(sz, hh, c => { c.translate(sz / 2, 70); fanousShape(c, w); c.setTransform(1, 0, 0, 1, 0, 0); }, '#140d06', { trans: .1, holes: c => { c.translate(sz / 2, 70); fanousWins(c, w); c.setTransform(1, 0, 0, 1, 0, 0); }, emis: c => { c.translate(sz / 2, 70); fanousWins(c, w); c.setTransform(1, 0, 0, 1, 0, 0); }, light: '#ffc46a', glow: [sz / 2, hh / 2, hh] }); p.ox = sz / 2; p.oy = 70; }
    if (p.kind === 'caravan') { p.frames = []; for (let f = 0; f < 6; f++) { const w = 1100, h = 260; p.frames.push(sheet(w, h, c => { for (let k = 0; k < 4; k++) camel(c, 120 + k * 260, h - 4, p.s * (k ? 1 : 1.05), f / 6 * 6.28 + k); }, p.col, { trans: .5 })); } }
  }
  return S;
}
