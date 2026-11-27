// 3D-шортс (Low-poly Isometric Island): остров вырастает из моря, мечеть опускается в центр, арабские слова поднимаются над водой.
import * as THREE from 'three';
import { clamp, seg, ss, eio, lerp } from '/core/lib.js';
import { makePost } from './post.js';
import { makeSea } from './sea.js';
import { buildWorld, SCENES } from './world.js';

const W = 1080, H = 1920, QS = new URLSearchParams(location.search);
const TL = await (await fetch('timeline.json')).json();
const CT = await (await fetch('content.json')).json();
const DUR = TL.DUR, MK = TL.marks, SCN = CT.scene3d || 'island';
const SSAA = +(QS.get('ssaa') ?? 1.5);

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-5, 5, 9, -9, 1, 2000);
const post = makePost(renderer, scene, camera, W, H, { ssaa: SSAA, aoRadius: .7, aoScale: 1.5, aoThickness: 1 });
const sea = makeSea(scene);
const world = buildWorld(scene, SCN, DUR);
const hemi = new THREE.HemisphereLight('#eef6fb', '#c6b89c', 1.1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff6e8', 2.6); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sun.shadow.radius = 3;
Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 140 }); sun.shadow.camera.updateProjectionMatrix();
scene.add(sun, sun.target);

const Cc = h => new THREE.Color(h);
const SK = SCENES[SCN].sky.map(k => ({ t: k[0] * DUR, zen: Cc(k[1]), hor: Cc(k[2]), deep: Cc(k[3]), shal: Cc(k[4]), sun: Cc(k[5]), sunI: k[6], hs: Cc(k[7]), hg: Cc(k[8]), hI: k[9], el: k[10], az: k[11], night: k[12] }));
function skyAt(t) {
  if (SK.length === 1) return SK[0];
  let i = 0; while (i < SK.length - 2 && t > SK[i + 1].t) i++;
  const a = SK[i], b = SK[i + 1], u = ss(seg(t, a.t, b.t)), o = {};
  for (const k of ['zen', 'hor', 'deep', 'shal', 'sun', 'hs', 'hg']) o[k] = a[k].clone().lerp(b[k], u);
  for (const k of ['sunI', 'hI', 'el', 'az', 'night']) o[k] = lerp(a[k], b[k], u);
  return o;
}

// ---- камера: близко к первой плитке → медленный разворот всего острова
const DEG = Math.PI / 180;
let CAM = {};
function cam(t) {
  const u = ss(seg(t, 0, MK.world + 4));
  const az = 35 + 55 * eio(seg(t, 0, DUR));
  const el = lerp(26, 31, u);
  const fh = lerp(13, 28.5, u) - 1.2 * ss(seg(t, MK.duas[0].start, MK.duas[0].end));
  const tg = [0, lerp(.6, 1.6, u), 0];
  const D = Math.max(320, fh * 3), ce = Math.cos(el * DEG);
  camera.position.set(tg[0] + D * ce * Math.sin(az * DEG), tg[1] + D * Math.sin(el * DEG), tg[2] + D * ce * Math.cos(az * DEG));
  camera.up.set(0, 1, 0); camera.lookAt(...tg);
  const fw = fh * W / H; camera.left = -fw / 2; camera.right = fw / 2;
  camera.top = fh * .455; camera.bottom = -fh * .545;          // остров чуть выше центра: сверху небо для слов, снизу море для субтитров
  camera.near = 1; camera.far = D + fh * 5 + 800; camera.updateProjectionMatrix();
  const cot = 1 / Math.tan(el * DEG);
  post.comp.camDist.value = D; post.comp.hz0.value = .12 * fh * cot; post.comp.hz1.value = .55 * fh * cot;
  post.tilt.fy.value = .5; post.tilt.band.value = .32;
  CAM = { tg, az, el, fh };
}

// ---- 2D слой
const ov = document.getElementById('ov'), g = ov.getContext('2d');
const AR = CT.page.ar_v || CT.page.ar;
const pages = TL.pages, flashes = TL.ev.filter(e => e.type === 'flash').map(e => e.t);
const gust = (TL.ev.find(e => e.type === 'gust') || { t: DUR }).t;
const g0 = pages.length ? pages[0].g0 ?? pages[0].tr - 2.5 : 1e9;
function shadowed(fn) { g.save(); g.shadowColor = 'rgba(16,24,52,.6)'; g.shadowBlur = 22; g.shadowOffsetY = 4; fn(); g.restore(); }
function wrap(text, maxw) {
  const ws = text.split(' '), L = [''];
  for (const w of ws) { const c = (L[L.length - 1] + ' ' + w).trim(); if (g.measureText(c).width <= maxw || !L[L.length - 1]) L[L.length - 1] = c; else L.push(w); }
  return L;
}
function arabic(t) {
  if (t < g0 || t > gust + 1.2) return;
  const sink = ss(seg(t, gust, gust + 1.0));
  let fl = 0; for (const f of flashes) fl = Math.max(fl, Math.exp(-(((t - f) / .35) ** 2)));
  const LH = AR.length > 2 ? 132 : 150, y0 = AR.length > 2 ? 290 : 380, yb = y0 + LH * (AR.length - 1) + 20;
  g.save(); g.beginPath(); g.rect(0, 0, W, yb + 70); g.clip();
  AR.forEach((line, i) => {
    const s = t - (g0 + .25 + i * .35);
    if (s < 0) return;
    const off = s < .45 ? 220 * Math.pow(1 - s / .45, 2) : -Math.sin((s - .45) * 12) * Math.exp(-(s - .45) * 7) * 14;
    const y = y0 + i * LH + off + sink * 260;
    g.font = (AR.length > 2 ? 100 : 108) + 'px Amiri'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
    shadowed(() => { g.fillStyle = `rgba(255,250,236,${1 - sink})`; g.fillText(line, W / 2, y); });
    if (fl > .01) { g.save(); g.globalAlpha = fl * .55 * (1 - sink); g.shadowColor = '#ffd890'; g.shadowBlur = 40; g.fillStyle = '#fff6dc'; g.fillText(line, W / 2, y); g.restore(); }
  });
  g.restore();
  const wl = ss(seg(t, g0, g0 + .8)) * (1 - sink);
  g.strokeStyle = `rgba(255,255,255,${.75 * wl})`; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2 - 360 * wl, yb + 62); g.lineTo(W / 2 + 360 * wl, yb + 62); g.stroke();
}
function subs(t) {
  const act = TL.subs.filter(s => t >= s.t0 && t <= s.t1);
  const order = { tr: 0, ru: 1, narr: 1 }; act.sort((a, b) => order[a.kind] - order[b.kind]);
  const blocks = act.map(s => { g.font = s.kind === 'tr' ? '500 40px Comfortaa' : '700 46px Comfortaa'; return { s, lines: wrap(s.text, 920), lh: s.kind === 'tr' ? 54 : 62 }; });
  let y = 1600 - blocks.reduce((a, b) => a + b.lines.length * b.lh, 0) - 14 * Math.max(0, blocks.length - 1);
  for (const b of blocks) {
    const a = ss(seg(t, b.s.t0, b.s.t0 + .3)) * (1 - ss(seg(t, b.s.t1 - .35, b.s.t1)));
    g.font = b.s.kind === 'tr' ? '500 40px Comfortaa' : '700 46px Comfortaa'; g.textAlign = 'center'; g.textBaseline = 'top'; g.direction = 'ltr';
    for (const ln of b.lines) {
      shadowed(() => { g.globalAlpha = a; g.fillStyle = b.s.kind === 'tr' ? '#ffe9c4' : '#fffdf8'; drawMixed(ln, W / 2, y); });
      y += b.lh;
    }
    y += 14;
  }
}
function drawMixed(s, cx, y) {           // ﷺ рисуем шрифтом Amiri
  const parts = s.split('ﷺ'), segs = [];
  parts.forEach((p, i) => { if (p) segs.push([p, g.font]); if (i < parts.length - 1) segs.push(['ﷺ', g.font.replace(/Comfortaa/, 'Amiri').replace(/\d+px/, m => Math.round(parseInt(m) * 1.1) + 'px')]); });
  const f0 = g.font; let w = 0; for (const [p, f] of segs) { g.font = f; w += g.measureText(p).width; }
  let x = cx - w / 2; g.textAlign = 'left';
  for (const [p, f] of segs) { g.font = f; g.fillText(p, x, y); x += g.measureText(p).width; }
  g.font = f0; g.textAlign = 'center';
}
function hud(t) {
  g.clearRect(0, 0, W, H);
  arabic(t); subs(t);
  if (t > DUR - 1.6) { g.fillStyle = `rgba(6,8,20,${ss(seg(t, DUR - 1.6, DUR - .1))})`; g.fillRect(0, 0, W, H); }
}

function render(t) {
  const sk = skyAt(t); cam(t);
  const night = sk.night;
  sea.U.uTime.value = t; sea.U.uAmp.value = 1 + night * .3; sea.U.uDeep.value.copy(sk.deep); sea.U.uShal.value.copy(sk.shal);
  sea.U.uFoam.value.set(night > .5 ? '#9fb0e0' : '#ffffff');
  { const f = new THREE.Vector3(); camera.getWorldDirection(f); const fl = Math.hypot(f.x, f.z) || 1; sea.U.uFwd.value.set(f.x / fl, f.z / fl); sea.U.uTgt.value.set(CAM.tg[0], CAM.tg[2]); sea.U.uSpanF.value = CAM.fh / Math.tan(CAM.el * DEG) * .5; sea.U.uNight.value = night; }
  const rise = ss(seg(t, .1, 2.4));
  sea.drawShallow(world.blobs.map(b => [b[0], b[1], b[2], rise]));
  hemi.color.copy(sk.hs); hemi.groundColor.copy(sk.hg); hemi.intensity = sk.hI;
  const se = sk.el * DEG, sa = sk.az * DEG;
  sun.color.copy(sk.sun); sun.intensity = sk.sunI; sun.position.set(Math.cos(se) * Math.sin(sa) * 60, Math.sin(se) * 60, Math.cos(se) * Math.cos(sa) * 60);
  post.comp.zen.value.copy(sk.zen); post.comp.hor.value.copy(sk.hor);
  post.comp.stars.value = ss(seg(night, .3, 1)); post.comp.starOff.value = CAM.az / 60; post.comp.time.value = t;
  const gd = post.grade; gd.sat.value = lerp(1.05, 1.1, night); gd.contrast.value = lerp(.06, .12, night);
  gd.lift.value.setRGB(lerp(.018, .012, night), lerp(.016, .016, night), lerp(.024, .045, night)); gd.vig.value = lerp(.16, .3, night);
  post.bloom.strength = lerp(.22, .55, night); post.bloom.threshold = .9;
  world.update(t, night);
  post.composer.render();
  hud(t);
}

window.render = render; window.DUR = DUR; window.EV = TL.ev;
await document.fonts.load('108px Amiri'); await document.fonts.load('700 46px Comfortaa'); await document.fonts.load('500 40px Comfortaa');
render(parseFloat(QS.get('t') ?? '10'));
window.READY = true;
