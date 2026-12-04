// Surprise Box · What's inside? #1 — the pen cap vent. Glass Product Render, vertical 1080×1920, no voice, no music.
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { clamp, seg, eio, eo, ei, ss, lerp, hash } from '/core/lib.js';
import { DUR, T, shotAt, JOLTS, SFX } from './story.js';
import { makeBox, makePenCap, makeMystery, BOX, ACC_A } from './product.js';
import { makeStudio } from './studio.js';

const QS = new URLSearchParams(location.search), NOTEXT = QS.has('notext');
const W = 1080, H = 1920, SS = +(QS.get('ss') || 1.5);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(SS); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.1;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, W / H, 1, 3000);
const post = makePost(renderer, scene, camera, W, H, { ssaa: SS, ao: false });
post.bloom.strength = .22; post.bloom.threshold = 1.1; post.bloom.radius = .4;
post.vig.uniforms.amt.value = .3; post.vig.uniforms.contrast.value = .12; post.vig.uniforms.sat.value = 1.0;

const studio = makeStudio(renderer, scene);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const box = makeBox('#ffd9a8'); scene.add(box.root);
const siwak = makePenCap(); scene.add(siwak.root);
const box2 = makeBox('#ffc0d4'); scene.add(box2.root);
const myst = makeMystery(); myst.position.y = box2.cy; box2.root.add(myst);
const LID_OPEN = 1.85;

const SW = (t, a, b) => { const u = seg(t, a, b); return u > 0 && u < 1 ? u : null; };
const orbit = (az, el, d, look) => look.clone().add(V(Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d));
function jolt(t) {   // box tremble: short damped shake after each jolt
  let x = 0, r = 0;
  for (const j of JOLTS) { const dt = t - j; if (dt < 0 || dt > .6) continue; const k = Math.exp(-dt / .12) * (j >= 8 ? 1.5 : 1); x += Math.sin(dt * 70) * .8 * k; r += Math.sin(dt * 55 + 1) * .045 * k; }
  return [x, r];
}

function frame(t) {
  const [t0, t1, name] = shotAt(t), u = seg(t, t0, t1);
  let pos, look, focus = null, aper = 220, fov = 34;
  const envO = { left: 1, right: 1, top: 1, front: .6, back: 1, key: 0 };
  let bg = .35, sweep = null, energy = 0;
  // box state
  const snapU = ss(seg(t, T.snap, T.snap + .35));
  box.setFrost(1 - snapU);
  const hint = ss(seg(t, ...T.hint));
  box.setGlow(t < T.snap ? (.25 + .75 * hint) * (t > T.silence[0] ? .25 : 1) : Math.max(0, 1 - seg(t, T.snap, T.snap + .8)));
  box.lidPivot.rotation.x = -LID_OPEN * eo(seg(t, T.snap, T.snap + .65));
  const [jx, jr] = jolt(t); box.root.position.set(jx, 0, 0); box.root.rotation.z = jr;
  // siwak: inside the box (upright, tilted), rises out after the snap, then hovers above the open box
  const rise = eio(seg(t, ...T.rise));
  siwak.root.position.set(jx, lerp(box.cy, box.cy + 34, rise), lerp(-2, 4, rise));
  if (t < T.snap) siwak.body.rotation.set(0, .6, .3); else siwak.update(t - T.snap, 0);
  energy = Math.exp(-Math.max(0, t - T.snap) / .5) * (t >= T.snap ? 1 : 0);
  siwak.glow.intensity = t >= T.snap ? 5 + 40 * energy + 6 * ss(seg(t, T.rise[0], T.rise[1])) : 0;
  // second box
  const sl = eio(seg(t, ...T.slideIn));
  box2.root.visible = t >= T.tease - .1;
  box2.setFrost(1); box2.lidPivot.rotation.x = 0;
  let j2 = 0; for (const j of [31.6, 33.0]) { const dt = t - j; if (dt >= 0 && dt < .6) j2 += Math.sin(dt * 70) * Math.exp(-dt / .12); }
  box2.root.position.set(lerp(170, 56, sl) + j2 * .8, 0, -18); box2.root.rotation.y = -.35;
  box2.setGlow(.35 + .65 * ss(seg(t, 30.4, 31.6)));

  switch (name) {
    case 'dark': {
      const amb = ss(seg(t, .9, 3.6));
      Object.assign(envO, { left: .08 * amb, right: .08 * amb, top: .05 * amb, front: 0, back: .15 * amb });
      const s1 = SW(t, ...T.sweep1), s2 = SW(t, ...T.sweep2);
      if (s1 != null) sweep = { x: lerp(-1, 1, s1), I: 7 * Math.sin(s1 * Math.PI) };
      if (s2 != null) sweep = { x: lerp(1, -1, s2), I: 7 * Math.sin(s2 * Math.PI), tilt: .25 };
      look = V(0, 6, 0); pos = orbit(lerp(-.5, -.4, eio(u)), .22, lerp(190, 165, eio(u)), look); focus = V(0, 5, 10); aper = 150; bg = .05; break;
    }
    case 'guess': {   // slow high 3/4 orbit, inner glow reveals the silhouette; the box sits low in frame (title above)
      look = V(0, 22, 0); pos = orbit(lerp(-.4, .15, eio(u)), .3, 175, look); focus = V(0, 5, 0); aper = 200; bg = .3;
      Object.assign(envO, { front: .3 }); break;
    }
    case 'count': {   // straight-on, slow push
      look = V(0, 20, 0); pos = orbit(.05, .16, lerp(170, 140, eio(u)), look); focus = V(0, 5, 20); aper = 220; bg = .3 + .3 * seg(t, 8, 11);
      if (t >= T.silence[0]) { Object.assign(envO, { left: .25, right: .25, top: .2, back: .3, front: 0 }); bg = .08; }
      break;
    }
    case 'reveal': {   // snap: lights up, micro-shake, camera follows the siwak up
      Object.assign(envO, { left: 1.4, right: 1.4, top: 1.5, back: 1.8, front: .4 }); bg = .9;
      look = V(0, lerp(18, 30, eio(seg(t, 11.6, 13.8))), 0); pos = orbit(lerp(.05, .35, eio(u)), lerp(.16, .1, eio(u)), lerp(140, 150, eio(u)), look);
      focus = siwak.root.position.clone(); aper = 200;
      const k = Math.exp(-(t - T.snap) / .08), fr = Math.floor(t * 24); pos.add(V(hash(fr) - .5, hash(fr + 9) - .5, 0).multiplyScalar(k * 2.2));
      const s = SW(t, 11.6, 12.8); if (s != null) sweep = { x: lerp(-1, 1, s), I: 6 * Math.sin(s * Math.PI) };
      break;
    }
    case 'name': {   // macro on the peeled end (fibres), rack focus
      Object.assign(envO, { left: 1.3, right: 1.3, top: 1.4, back: 1.8, front: .5, key: 1.2 }); bg = .9;
      const p = siwak.root.position; look = p.clone().add(V(0, 19, 0));
      pos = orbit(lerp(.5, .8, eio(u)), .62, lerp(64, 56, eio(u)), look); fov = 32;
      focus = p.clone().add(V(0, 11, 0)); aper = 500;
      const s = SW(t, 14.0, 15.3); if (s != null) sweep = { x: lerp(-1, 1, s), I: 5 * Math.sin(s * Math.PI), tilt: -.3 };
      break;
    }
    case 'hadith': {  // slow orbit, object low in frame so the text above stays clear
      Object.assign(envO, { left: 1.1, right: 1.1, top: 1.2, back: 1.6, front: .3 }); bg = .7;
      look = V(0, 62, 0); pos = orbit(lerp(.8, 1.5, eio(u)), .12, 170, look); focus = siwak.root.position.clone(); aper = 180;
      break;
    }
    case 'tease': {   // pull back: the siwak settles back into its open box, a new frosted box slides in
      Object.assign(envO, { left: 1, right: 1, top: 1, back: 1.5, front: .2 }); bg = lerp(.7, .4, seg(t, 29, 34));
      const back = eio(seg(t, 28.6, 31));
      siwak.root.position.y = lerp(box.cy + 34, box.cy + 24, back);
      look = V(lerp(0, 30, back), lerp(62, 40, back), -6); pos = orbit(lerp(1.5, 1.0, back) - .9 * back, .18, lerp(170, 230, back), look); focus = V(28, 10, -10); aper = 120;
      const s = SW(t, 28.6, 29.9); if (s != null) sweep = { x: lerp(1, -1, s), I: 5 * Math.sin(s * Math.PI) };
      break;
    }
  }
  camera.position.copy(pos); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(look);
  const az = Math.atan2(camera.position.x, camera.position.z);
  if (sweep) sweep.az = az + Math.PI;
  studio.updateEnv(Object.assign(envO, { sweep: sweep || { I: 0 }, aura: { I: energy * .8, col: ACC_A } }));
  scene.backgroundIntensity = bg; studio.U.uBgI.value = bg;
  post.dof.focus = focus ? camera.position.distanceTo(focus) : 100; post.dof.aper = aper; post.dof.maxCoc = 12;
  post.bloom.strength = .2 + energy * .25;
  // floor: a caustic under the open box once the glass is clear, and one ring spreading from the snap
  const U = studio.U; U.uTime.value = t * .5; U.uSpot.value = .03;
  U.uC.value[0].set(0, 0, 26, t >= T.snap ? .25 + .5 * energy : 0); U.uC.value[1].set(0, 0, 1, 0); U.uC.value[2].set(0, 0, 1, 0);
  for (const wv of U.uWave.value) wv.set(0, 0, 0, 0);
  const dt = t - T.snap; if (dt >= 0 && dt < 2.5) U.uWave.value[0].set(0, 0, 10 + 60 * dt, .8 * Math.exp(-dt / .7));
}

// —— 2D overlay ——
const ov = document.getElementById('ov'), g = ov.getContext('2d');
await document.fonts.load('200 100px "Inter Tight"'); await document.fonts.load('300 40px "Inter Tight"'); await document.fonts.load('500 20px "Inter Tight"'); await document.fonts.load('700 60px Amiri');
function spaced(text, x, y, font, spacing, align = 'center') {
  g.font = font; g.letterSpacing = spacing + 'px'; g.textAlign = align; g.textBaseline = 'middle';
  g.fillText(text, align === 'center' ? x + spacing / 2 : x, y); g.letterSpacing = '0px';
}
function wrap(text, font, maxW) {
  g.font = font; const words = text.split(' '), lines = []; let cur = '';
  for (const w of words) { const tr = cur ? cur + ' ' + w : w; if (g.measureText(tr).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tr; }
  if (cur) lines.push(cur); return lines;
}
function glint(text, y, font, spacing, a, gx) {
  g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(240,236,228,.95)'; spaced(text, W / 2, y, font, spacing); g.restore();
  if (gx == null) return;
  g.save(); g.globalCompositeOperation = 'source-atop';
  const gr = g.createLinearGradient(gx - 140, 0, gx + 140, 0);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,236,200,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, y - 160, W, 320); g.restore();
}
const fadeIO = (t, a, b, fi = .5, fo = .5) => ss(seg(t, a, a + fi)) * (1 - ss(seg(t, b - fo, b)));
export const TEXT = {
  kicker: 'SURPRISE BOX  ·  #1',
  q: "What's inside?",
  name: 'A PEN CAP', sub: '…now look at the top',
  head: 'Why is there a hole?',
  body: "It's a safety vent. If a cap is ever swallowed by accident, the hole lets air pass through. Many pen caps are made this way on purpose.",
  src: 'Safety standard ISO 11540  ·  caps for writing instruments',
  next: 'BOX #2  ·  TOMORROW',
};
const TEXTS = [];
function hud(t) {
  g.clearRect(0, 0, W, H); TEXTS.length = 0;
  if (t < .5) { g.fillStyle = `rgba(0,0,0,${1 - ss(seg(t, .1, .5))})`; g.fillRect(0, 0, W, H); }
  if (NOTEXT) return;
  const accent = 'rgba(255,190,120,.9)';
  // kicker (from 0.8 to the reveal)
  { const a = fadeIO(t, .8, 11.2, .6, .3); if (a > 0) { g.save(); g.globalAlpha = a * .85; g.fillStyle = '#e8dccb'; spaced(TEXT.kicker, W / 2, 250, '500 30px "Inter Tight"', 10); g.restore(); TEXTS.push({ id: 'kicker', text: TEXT.kicker, x0: 0, y0: 230, x1: W, y1: 270 }); } }
  // «Что внутри?»
  { const a = fadeIO(t, T.q[0], 7.9, .6, .3); if (a > 0) { const s2 = SW(t, 4.8, 6.2); glint(TEXT.q, 420, '200 112px "Inter Tight"', 4, a, s2 != null ? lerp(W * .1, W * .9, s2) : null); TEXTS.push({ id: 'q', text: TEXT.q, x0: 0, y0: 360, x1: W, y1: 480 }); } }
  // 3 · 2 · 1
  T.count.forEach((c, i) => { const a = fadeIO(t, c, c + .92, .08, .25); if (a <= 0) return; const sc = 1 + .12 * (1 - eo(seg(t, c, c + .4)));
    g.save(); g.globalAlpha = a; g.translate(W / 2, 470); g.scale(sc, sc); g.fillStyle = 'rgba(245,240,232,.96)'; g.font = '200 300px "Inter Tight"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(3 - i), 0, 0); g.restore();
    TEXTS.push({ id: 'c' + i, text: String(3 - i), pass: true, x0: 400, y0: 320, x1: 680, y1: 620 }); });
  // name
  { const a = fadeIO(t, T.name[0], T.name[1], .5, .4); if (a > 0) { const s = SW(t, 14.0, 15.3);
    glint(TEXT.name, 360, '200 120px "Inter Tight"', 22, a, s != null ? lerp(W * .1, W * .9, s) : null);
    g.save(); g.globalAlpha = a * ss(seg(t, T.name[0] + .8, T.name[0] + 1.3)); g.fillStyle = accent; g.font = '300 52px "Inter Tight"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(TEXT.sub, W / 2, 500); g.restore();
    TEXTS.push({ id: 'name', text: TEXT.name, x0: 0, y0: 280, x1: W, y1: 440 }); } }
  // hadith card
  { const a = fadeIO(t, T.hadith[0], T.hadith[1], .7, .6); if (a > 0) {
    g.save(); g.globalAlpha = a;
    // soft dark scrim behind the text (keeps it readable over the glass highlights)
    const gr = g.createLinearGradient(0, 120, 0, 1050); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.15, 'rgba(0,0,0,.45)'); gr.addColorStop(.85, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 120, W, 930);
    const arL = wrap(TEXT.head, '500 72px "Inter Tight"', 940);
    g.fillStyle = '#ffd3a0'; g.textAlign = 'center'; g.textBaseline = 'middle';
    arL.forEach((l, i) => { const la = ss(seg(t, T.hadith[0] + .2 + i * .5, T.hadith[0] + .9 + i * .5)); g.globalAlpha = a * la; g.font = '500 72px "Inter Tight"'; g.fillText(l, W / 2, 260 + i * 96); });
    g.globalAlpha = a;
    const y0 = 250 + arL.length * 96 + 30;
    g.fillStyle = 'rgba(255,190,120,.5)'; g.fillRect(W / 2 - 70, y0 - 10, 140, 2);
    const ruL = wrap(TEXT.body, '300 46px "Inter Tight"', 900);
    ruL.forEach((l, i) => { const la = ss(seg(t, T.hadith[0] + 2.0 + i * .35, T.hadith[0] + 2.6 + i * .35)); g.globalAlpha = a * la; g.fillStyle = '#f3eee6'; g.font = '300 46px "Inter Tight"'; g.textAlign = 'center'; g.fillText(l, W / 2, y0 + 50 + i * 62); });
    const ys = y0 + 50 + ruL.length * 62 + 30; g.globalAlpha = a * ss(seg(t, T.hadith[0] + 3.5, T.hadith[0] + 4.1));
    g.fillStyle = '#e8c79a'; spaced(TEXT.src, W / 2, ys, '400 26px "Inter Tight"', 2);
    g.restore();
    TEXTS.push({ id: 'head', text: TEXT.head, x0: 60, y0: 200, x1: 1020, y1: 250 + arL.length * 96 }, { id: 'body', text: TEXT.body, x0: 60, y0: y0, x1: 1020, y1: ys }, { id: 'src', text: TEXT.src, x0: 0, y0: ys - 20, x1: W, y1: ys + 20 });
  } }
  // tease
  { const a = fadeIO(t, 30.4, DUR, .6, .5); if (a > 0) {
    g.save(); g.globalAlpha = a * .9; g.fillStyle = '#e8dccb'; spaced(TEXT.next, W / 2, 300, '500 32px "Inter Tight"', 10); g.restore();
    glint('?', 470, '200 200px "Inter Tight"', 0, a, null);
    TEXTS.push({ id: 'next', text: TEXT.next, x0: 0, y0: 280, x1: W, y1: 320 }); } }
  if (t > DUR - .5) { g.fillStyle = `rgba(0,0,0,${ss(seg(t, DUR - .5, DUR))})`; g.fillRect(0, 0, W, H); }
}

window.render = t => {
  frame(t);
  scene.updateMatrixWorld(); camera.updateMatrixWorld();
  studio.reflect(camera);
  post.composer.render();
  hud(t);
};
window.TEXTS = t => { hud(t); return TEXTS.slice(); };
window.DUR = DUR;
window.EV = SFX;
window.READY = true;
