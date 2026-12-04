// Surprise Box — "What's inside?" episode engine. Glass Product Render (Lemo-Opuscar), vertical 1080×1920, no voice, no music.
// Everything episode-specific comes from content.json; the film loops (last frame = first frame: the next box, closed and glowing).
import * as THREE from 'three';
import { makePost } from '/core/three/post.js';
import { seg, eio, eo, ss, lerp, hash } from '/core/lib.js';
import { DUR, T, shotAt, JOLTS, JOLTS_NEXT, SFX } from './story.js';
import { makeBox, OBJECTS, ACC_A } from './product.js';
import { makeStudio } from './studio.js';

const C = await (await fetch('content.json')).json();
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
const box = makeBox(C.glow || '#ffd9a8'); scene.add(box.root);
const obj = OBJECTS[C.object](); scene.add(obj.root);
const box2 = makeBox(C.next_glow || '#ffc0d4'); scene.add(box2.root);
const nxt = OBJECTS[C.next_object] ? OBJECTS[C.next_object]() : OBJECTS.knot();
nxt.root.position.y = box2.cy; nxt.body.rotation.set(0, .6, .3); box2.root.add(nxt.root);
const LID_OPEN = 1.85, LIFT = 34;
const MAC = Object.assign({ el: .45, lookY: 15, focusY: 8, d: [64, 56], az: [.5, .8] }, C.macro || {});

const SW = (t, a, b) => { const u = seg(t, a, b); return u > 0 && u < 1 ? u : null; };
const orbit = (az, el, d, look) => look.clone().add(V(Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d));
function jolt(t, list, k0 = 1) {
  let x = 0, r = 0;
  for (const j of list) { const dt = t - j; if (dt < 0 || dt > .6) continue; const k = Math.exp(-dt / .12) * (j >= 5 && j < 8 ? 1.5 : 1) * k0; x += Math.sin(dt * 70) * .8 * k; r += Math.sin(dt * 55 + 1) * .045 * k; }
  return [x, r];
}
// the loop frame: camera, light and box state at t = 0 equal those at t = DUR (with the next box in place)
const LOOK0 = V(0, 22, 0), POS0 = orbit(-.4, .3, 175, LOOK0);
const ENV0 = { left: .7, right: .7, top: .6, front: .3, back: .8, key: 0 };

function frame(t) {
  const [t0, t1, name] = shotAt(t), u = seg(t, t0, t1);
  let pos, look, focus = null, aper = 220, fov = 34;
  const envO = { ...ENV0 };
  let bg = .3, sweep = null;
  const snapU = ss(seg(t, T.snap, T.snap + .35));
  box.setFrost(1 - snapU);
  box.setGlow(t < T.snap ? (t > T.silence[0] ? .25 : 1) : Math.max(0, 1 - seg(t, T.snap, T.snap + .8)));
  box.lidPivot.rotation.x = -LID_OPEN * eo(seg(t, T.snap, T.snap + .65));
  const out = eio(seg(t, ...T.out)) * -190;
  const [jx, jr] = jolt(t, JOLTS); box.root.position.set(jx + out, 0, 0); box.root.rotation.z = jr;
  const rise = eio(seg(t, ...T.rise));
  obj.root.position.set(jx + out, lerp(box.cy, box.cy + LIFT, rise), lerp(-2, 4, rise));
  if (t < T.snap) obj.body.rotation.set(0, .6, .3); else obj.update(t - T.snap, 0);
  const energy = t >= T.snap ? Math.exp(-(t - T.snap) / .5) : 0;
  obj.glow.intensity = t >= T.snap ? 5 + 40 * energy + 6 * ss(seg(t, T.rise[0], T.rise[1])) : 0;
  // next box: off-screen right until the tease, then slides to the centre = the opening position of the loop
  const sl = eio(seg(t, ...T.slideIn));
  box2.root.visible = t >= T.slideIn[0] - .05;
  box2.setFrost(1); box2.setGlow(.35 + .65 * ss(seg(t, 24.4, 25.4)));
  const [j2x, j2r] = jolt(t, JOLTS_NEXT, .8);
  box2.root.position.set(lerp(190, 0, sl) + j2x, 0, 0); box2.root.rotation.z = j2r;

  box.root.visible = true;
  switch (name) {
    case 'guess': {
      look = LOOK0.clone(); pos = orbit(lerp(-.4, .1, eio(u)), .3, lerp(175, 165, eio(u)), look); focus = V(0, 5, 0); aper = 200;
      const s = SW(t, .2, 1.5); if (s != null) sweep = { x: lerp(-1, 1, s), I: 6 * Math.sin(s * Math.PI) };
      break;
    }
    case 'count': {
      look = V(0, 20, 0); pos = orbit(lerp(.1, .05, u), lerp(.3, .16, eio(u)), lerp(165, 140, eio(u)), look); focus = V(0, 5, 20); bg = .3 + .3 * u;
      if (t >= T.silence[0]) { Object.assign(envO, { left: .25, right: .25, top: .2, back: .3, front: 0 }); bg = .08; }
      break;
    }
    case 'reveal': {
      Object.assign(envO, { left: 1.4, right: 1.4, top: 1.5, back: 1.8, front: .4 }); bg = .9;
      look = V(0, lerp(18, 30, eio(seg(t, T.rise[0], T.rise[1]))), 0); pos = orbit(lerp(.05, .35, eio(u)), lerp(.16, .1, eio(u)), lerp(140, 150, eio(u)), look);
      focus = obj.root.position.clone();
      const k = Math.exp(-(t - T.snap) / .08), fr = Math.floor(t * 24); pos.add(V(hash(fr) - .5, hash(fr + 9) - .5, 0).multiplyScalar(k * 2.2));
      const s = SW(t, 8.5, 9.7); if (s != null) sweep = { x: lerp(-1, 1, s), I: 6 * Math.sin(s * Math.PI) };
      break;
    }
    case 'name': {   // macro on the detail that holds the secret
      Object.assign(envO, { left: 1.3, right: 1.3, top: 1.4, back: 1.8, front: .5, key: 1.2 }); bg = .9;
      box.root.visible = false;   // product-film grammar: the macro is its own stage
      if (MAC.tilt) { const k = ss(seg(t, T.name[0], T.name[0] + .8)); obj.body.rotation.set(MAC.tilt * k, .35 * Math.sin((t - T.name[0]) * .6) * k + obj.body.rotation.y * (1 - k), 0); }
      const p = obj.root.position; look = p.clone().add(V(0, MAC.lookY, 0));
      if (MAC.at) { obj.root.updateMatrixWorld(true); look = obj.body.localToWorld(V(...MAC.at)); }
      pos = orbit(lerp(MAC.az[0], MAC.az[1], eio(u)), MAC.el, lerp(MAC.d[0], MAC.d[1], eio(u)), look); fov = 32;
      focus = MAC.at ? look.clone() : p.clone().add(V(0, MAC.focusY, 0)); aper = 500;
      const s = SW(t, 10.6, 11.9); if (s != null) sweep = { x: lerp(-1, 1, s), I: 5 * Math.sin(s * Math.PI), tilt: -.3 };
      break;
    }
    case 'card': {
      Object.assign(envO, { left: 1.1, right: 1.1, top: 1.2, back: 1.6, front: .3 }); bg = .7;
      look = V(0, 62, 0); pos = orbit(lerp(.8, 1.5, eio(u)), .12, 170, look); focus = obj.root.position.clone(); aper = 180;
      break;
    }
    case 'tease': {   // glide back to the opening frame while the boxes swap
      const k = eio(seg(t, 22.6, 25.4));
      const lookA = V(0, 62, 0), posA = orbit(1.5, .12, 170, lookA);
      look = lookA.clone().lerp(LOOK0, k); pos = posA.clone().lerp(POS0, k);
      for (const key in ENV0) envO[key] = lerp({ left: 1.1, right: 1.1, top: 1.2, back: 1.6, front: .3, key: 0 }[key], ENV0[key], k);
      bg = lerp(.7, .3, k); focus = V(0, 5, 0); aper = lerp(180, 200, k);
      const s = SW(t, 22.6, 23.9); if (s != null) sweep = { x: lerp(1, -1, s), I: 5 * Math.sin(s * Math.PI) };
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
  const U = studio.U; U.uTime.value = t * .5; U.uSpot.value = .03;
  U.uC.value[0].set(out, 0, 26, t >= T.snap ? .25 + .5 * energy : 0); U.uC.value[1].set(0, 0, 1, 0); U.uC.value[2].set(0, 0, 1, 0);
  for (const wv of U.uWave.value) wv.set(0, 0, 0, 0);
  const dt = t - T.snap; if (dt >= 0 && dt < 2.5) U.uWave.value[0].set(0, 0, 10 + 60 * dt, .8 * Math.exp(-dt / .7));
}

// —— 2D overlay ——
const ov = document.getElementById('ov'), g = ov.getContext('2d');
for (const f of ['200 100px', '300 40px', '400 26px', '500 20px']) await document.fonts.load(f + ' "Inter Tight"');
function spaced(text, x, y, font, spacing) { g.font = font; g.letterSpacing = spacing + 'px'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x + spacing / 2, y); g.letterSpacing = '0px'; }
function wrap(text, font, maxW) { g.font = font; const ws = text.split(' '), L = []; let cur = ''; for (const w of ws) { const tr = cur ? cur + ' ' + w : w; if (g.measureText(tr).width > maxW && cur) { L.push(cur); cur = w; } else cur = tr; } if (cur) L.push(cur); return L; }
function glint(text, y, font, spacing, a, gx) {
  g.save(); g.globalAlpha = a; g.fillStyle = 'rgba(240,236,228,.95)'; spaced(text, W / 2, y, font, spacing); g.restore();
  if (gx == null) return;
  g.save(); g.globalCompositeOperation = 'source-atop'; const gr = g.createLinearGradient(gx - 140, 0, gx + 140, 0);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,236,200,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, y - 160, W, 320); g.restore();
}
const fadeIO = (t, a, b, fi = .5, fo = .5) => ss(seg(t, a, a + fi)) * (1 - ss(seg(t, b - fo, b)));
const TX = {
  kicker: `SURPRISE BOX  ·  #${C.n}`, q: C.q || "What's inside?", name: C.name, sub: C.sub || '', head: C.head, body: C.body, src: C.src,
  next: `BOX #${C.n + 1}  ·  TOMORROW`, guess: C.guess || 'Comment your guess ↓',
};
const TEXTS = [];
function hud(t) {
  g.clearRect(0, 0, W, H); TEXTS.length = 0;
  if (NOTEXT) return;
  const accent = 'rgba(255,190,120,.95)';
  { const a = fadeIO(t, .1, 8.2, .3, .3); if (a > 0) { g.save(); g.globalAlpha = a * .85; g.fillStyle = '#e8dccb'; spaced(TX.kicker, W / 2, 250, '500 30px "Inter Tight"', 10); g.restore(); TEXTS.push({ id: 'kicker', text: TX.kicker, x0: 0, y0: 230, x1: W, y1: 270 }); } }
  { const a = fadeIO(t, T.q[0], T.q[1], .35, .3); if (a > 0) { const s = SW(t, .4, 1.7); glint(TX.q, 420, '200 112px "Inter Tight"', 4, a, s != null ? lerp(W * .1, W * .9, s) : null); TEXTS.push({ id: 'q', text: TX.q, x0: 0, y0: 360, x1: W, y1: 480 }); } }
  T.count.forEach((c, i) => { const a = fadeIO(t, c, c + .92, .08, .25); if (a <= 0) return; const sc = 1 + .12 * (1 - eo(seg(t, c, c + .4)));
    g.save(); g.globalAlpha = a; g.translate(W / 2, 470); g.scale(sc, sc); g.fillStyle = 'rgba(245,240,232,.96)'; g.font = '200 300px "Inter Tight"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(3 - i), 0, 0); g.restore();
    TEXTS.push({ id: 'c' + i, text: String(3 - i), pass: true, x0: 400, y0: 320, x1: 680, y1: 620 }); });
  { const a = fadeIO(t, T.name[0], T.name[1], .4, .35); if (a > 0) { const s = SW(t, 10.6, 11.9);
    g.font = '200 120px "Inter Tight"'; const nw = g.measureText(TX.name).width + 22 * (TX.name.length - 1), nf = Math.min(1, W * .88 / nw);
    glint(TX.name, 360, `200 ${Math.floor(120 * nf)}px "Inter Tight"`, 22 * nf, a, s != null ? lerp(W * .1, W * .9, s) : null);
    g.save(); g.globalAlpha = a * ss(seg(t, T.name[0] + .6, T.name[0] + 1.1)); g.fillStyle = accent; g.font = '300 52px "Inter Tight"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(TX.sub, W / 2, 500); g.restore();
    TEXTS.push({ id: 'name', text: TX.name, x0: 0, y0: 280, x1: W, y1: 440 }); } }
  { const a = fadeIO(t, T.card[0], T.card[1], .6, .5); if (a > 0) {
    g.save(); g.globalAlpha = a;
    const gr = g.createLinearGradient(0, 120, 0, 1050); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.15, 'rgba(0,0,0,.45)'); gr.addColorStop(.85, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 120, W, 930);
    const hL = wrap(TX.head, '500 72px "Inter Tight"', 940);
    g.fillStyle = '#ffd3a0'; g.textAlign = 'center'; g.textBaseline = 'middle';
    hL.forEach((l, i) => { g.globalAlpha = a * ss(seg(t, T.card[0] + .1 + i * .4, T.card[0] + .7 + i * .4)); g.font = '500 72px "Inter Tight"'; g.fillText(l, W / 2, 260 + i * 92); });
    g.globalAlpha = a; const y0 = 260 + hL.length * 92 + 20;
    g.fillStyle = 'rgba(255,190,120,.5)'; g.fillRect(W / 2 - 70, y0 - 10, 140, 2);
    const bL = wrap(TX.body, '300 48px "Inter Tight"', 920);
    bL.forEach((l, i) => { g.globalAlpha = a * ss(seg(t, T.card[0] + 1.0 + i * .3, T.card[0] + 1.6 + i * .3)); g.fillStyle = '#f3eee6'; g.font = '300 48px "Inter Tight"'; g.textAlign = 'center'; g.fillText(l, W / 2, y0 + 50 + i * 64); });
    const ys = y0 + 50 + bL.length * 64 + 30; g.globalAlpha = a * ss(seg(t, T.card[0] + 2.5, T.card[0] + 3.1));
    g.fillStyle = '#e8c79a'; spaced(TX.src, W / 2, ys, '400 26px "Inter Tight"', 2);
    g.restore();
    TEXTS.push({ id: 'head', text: TX.head, x0: 60, y0: 200, x1: 1020, y1: y0 }, { id: 'body', text: TX.body, x0: 60, y0, x1: 1020, y1: ys }, { id: 'src', text: TX.src, x0: 0, y0: ys - 20, x1: W, y1: ys + 20 });
  } }
  { const a = ss(seg(t, T.next[0], T.next[0] + .6)); if (a > 0) {
    g.save(); g.globalAlpha = a * .9; g.fillStyle = '#e8dccb'; spaced(TX.next, W / 2, 250, '500 30px "Inter Tight"', 10); g.restore();
    glint('?', 440, '200 220px "Inter Tight"', 0, a, null);
    g.save(); g.globalAlpha = a * ss(seg(t, 25.0, 25.6)); g.fillStyle = accent; g.font = '300 46px "Inter Tight"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(TX.guess, W / 2, 610); g.restore();
    TEXTS.push({ id: 'next', text: TX.next + ' ' + TX.guess, x0: 0, y0: 230, x1: W, y1: 640 }); } }
}

window.render = t => { frame(t); scene.updateMatrixWorld(); camera.updateMatrixWorld(); studio.reflect(camera); post.composer.render(); hud(t); };
window.TEXTS = t => { hud(t); return TEXTS.slice(); };
window.DUR = DUR; window.EV = SFX; window.READY = true;
