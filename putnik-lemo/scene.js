// «Путник» — Scratchboard Long Take. One unbroken camera: a footprint in the dust and a question cut into the night sky,
// then the traveller, the village with warm windows that he walks past, the gate, the plain where the dawn is carved,
// and the rise to the road as one line with a red dot on it.
import * as THREE from 'three';
import { mulberry, clamp, lerp, ss, seg, track, hash } from '/core/lib.js';
import { C, U, skyMat, carveMat, concreteMat, woodMat, billboardMat, inkMat, hullMat, GLSL_HASH } from './look.js';
import { travellerAtlas, palmAtlas, sunCanvas, TRAV, cut, INK, PAPER } from './textures.js';
import { T, VO, SUBS, WALK } from './timeline.js';

const Q = new URLSearchParams(location.search);
const W_ = 1080, H_ = 1920, SS = 2;
window.DUR = T.DUR;

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W_, H_, false);
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
document.body.appendChild(renderer.domElement);
const rtA = new THREE.WebGLRenderTarget(W_ * SS, H_ * SS, { samples: 4 });
const scene = new THREE.Scene(); scene.background = C.ink;
const camera = new THREE.PerspectiveCamera(58, W_ / H_, .3, 12000);
const projScale = () => H_ * SS / (2 * Math.tan(camera.fov * Math.PI / 360));

function canvasTex(c, mips = true) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = mips;
  t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.magFilter = THREE.LinearFilter;
  return t;
}
// the type is loaded before any plate is drawn
for (const [fam, url] of [['PSerif', './fonts/NotoSerif-700.ttf'], ['PArabic', './fonts/Amiri-Bold.ttf']]) {
  const f = await new FontFace(fam, `url(${url})`, { weight: '700' }).load(); document.fonts.add(f);
}

// atlas preview (?atlas=trav|palm)
if (Q.get('atlas')) {
  const c = { trav: travellerAtlas, palm: palmAtlas }[Q.get('atlas')]();
  document.body.innerHTML = ''; document.body.style.background = '#8a8a80';
  c.style.cssText = 'width:100vw;height:100vh;object-fit:contain;display:block'; document.body.appendChild(c);
  window.render = () => {}; window.READY = true;
  await new Promise(() => {});
}

// ================================================================ the road and the walk
const roadX = z => 5 * Math.sin(z * .011);
const walkZ = t => WALK.z0 - WALK.v * t;
const P = t => { const z = walkZ(t); return new THREE.Vector3(roadX(z), 0, z); };
const GATE_Z = -28.6;

// ================================================================ ground: dry earth (ink, paper ticks), the dusty road (paper, ink ruts, his footprints)
const groundMat = new THREE.ShaderMaterial({
  uniforms: { ...U, uWalkZ: { value: 0 }, uZ0: { value: 4.0 } },
  vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: GLSL_HASH + `
    uniform vec3 uInk, uPaper, uYellow, uCam, uSun; uniform float uWarm, uWalkZ, uZ0; varying vec3 vW;
    float roadX(float z){ return 5.*sin(z*.011); }
    void main(){
      float dist = distance(vW, uCam);
      float rx = vW.x - roadX(vW.z);
      // the road: ragged edges, two ruts, grit, his footprints
      float edge = 1.6 + (vn(vec2(vW.z*1.3, 3.))-.5)*.4 + (vn(vec2(vW.z*7., 9.))-.5)*.14;
      float aw = fwidth(rx);
      float inRoad = 1. - smoothstep(edge - aw - .02, edge + aw + .02, abs(rx));
      float rd = abs(abs(rx) - .62 - (vn(vec2(vW.z*.4, 1.))-.5)*.12);
      float rutOn = step(.35, vn(vec2(vW.z*.9, abs(rx) > .62 ? 5. : 8.)));
      float rut = rutOn * (1. - smoothstep(.035, .035 + fwidth(rd)*1.2, rd)) * (1. - smoothstep(30., 140., dist));
      vec2 gc = floor(vW.xz*vec2(16., 11.));
      float grit = step(.93, h21(gc)) * (1. - smoothstep(.18, .3, length(fract(vW.xz*vec2(16., 11.)) - .5))) * (1. - smoothstep(6., 30., dist));
      // footprints: one every 0.72 m from where he came in up to where he stands
      float fp = 0.;
      { float k = floor((uZ0 - vW.z)/.8); float zc = uZ0 - (k + .5)*.8;
        if (zc > uWalkZ + .35 && k >= 0.) {
          float side = mod(k, 2.) < .5 ? -1. : 1.;
          vec2 q = vec2(vW.x - roadX(zc) - side*.13, vW.z - zc);
          float e = length(q/vec2(.055, .13));
          fp = 1. - smoothstep(.85, 1.05, e);
          // the sandal strap: a paper sliver left in the print
          fp *= 1. - (1. - smoothstep(.012, .02, abs(q.y + .06))) * step(abs(q.x), .04);
        } }
      vec3 roadCol = mix(uPaper, mix(uPaper, uYellow, .45), uWarm*.6*pow(max(dot(normalize(vW.xz - uCam.xz + vec2(0., -1e-3)), normalize(uSun.xz)), 0.), 6.));
      vec3 road = mix(roadCol, uInk, clamp(max(max(rut, grit*.9), fp), 0., 1.));
      // the earth: ink, cut with short wind strokes, dry tufts and stones; paper dust spilt along the road
      float v = vW.z*.5 + sin(vW.x*.05)*2.;
      float row = floor(v); float f = fract(v) - .5;
      float sg = vW.x/(1.5 + h11(row)*3.) + h11(row*3.1)*9.;
      float on = step(.9, h11(floor(sg)*1.7 + row*.37)) * smoothstep(0., .12, fract(sg)) * (1. - smoothstep(.25, .7, fract(sg)));
      float w = (.03 + .05*h11(floor(sg) + row))*on, a2 = fwidth(v);
      float k = on*(1. - smoothstep(w - a2, w + a2, abs(f))) * (1. - smoothstep(60., 400., dist));
      vec2 sc = vW.xz*.8; vec2 si = floor(sc), sf = fract(sc) - .5;
      float stone = step(.94, h21(si*1.7)) * (1. - smoothstep(.1, .14, length(sf*vec2(1., 1.6)))) * (1. - smoothstep(25., 120., dist));
      float spill = step(.72, h21(floor(vW.xz*7.))) * (1. - smoothstep(.1, .3, length(fract(vW.xz*7.) - .5))) * smoothstep(3.2, 1.6, abs(rx)) * (1. - smoothstep(10., 50., dist));
      float tuft = 0.;
      { vec2 tc = vW.xz/vec2(2.3, 1.9); vec2 ti = floor(tc), tf = fract(tc) - .5;
        float th = h21(ti + 7.);
        if (th > .9) { float a = atan(tf.x, -tf.y + .3); tuft = step(abs(fract(a*5./6.283) - .5), .12) * step(length(tf - vec2(0., .3)), .28) * step(tf.y, .3); }
        tuft *= (1. - smoothstep(20., 90., dist)) * smoothstep(2.4, 3.5, abs(rx)); }
      vec3 earth = mix(uInk, uPaper, clamp(max(max(k*.85, stone*.9), max(spill, tuft*.85)), 0., 1.));
      gl_FragColor = vec4(mix(earth, road, inRoad), 1.);
    }`,
});
const ground = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), groundMat);
ground.rotation.x = -Math.PI / 2; ground.position.z = -3000; scene.add(ground);

// ================================================================ sky
const sky = new THREE.Mesh(new THREE.SphereGeometry(9000, 48, 24), skyMat); scene.add(sky);
const sunTex = canvasTex(sunCanvas());
const sun = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: sunTex, transparent: true, alphaTest: .4, depthWrite: false }));
sun.scale.setScalar(1400); scene.add(sun);

// ================================================================ instanced billboards
function billboards(count, mat) {
  const base = new THREE.PlaneGeometry(1, 1); base.translate(0, .5, 0);
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index; g.attributes.position = base.attributes.position; g.attributes.uv = base.attributes.uv;
  g.setAttribute('aOff', new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute('aSize', new THREE.InstancedBufferAttribute(new Float32Array(count * 2), 2));
  g.setAttribute('aTile', new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4));
  g.setAttribute('aRot', new THREE.InstancedBufferAttribute(new Float32Array(count), 1));
  g.instanceCount = count;
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m;
}
function fillBoards(mesh, list, cols) {
  const a = mesh.geometry.attributes;
  list.forEach(([x, y, z, w, h, v], i) => {
    a.aOff.array.set([x, y, z], i * 3); a.aSize.array.set([w, h], i * 2);
    a.aTile.array.set([(v % cols) / cols, 0, 1 / cols, 1], i * 4); a.aRot.array[i] = 0;
  });
  mesh.geometry.instanceCount = list.length;
  for (const k in a) a[k].needsUpdate = true;
}

// ================================================================ the village: stone houses with flat roofs, warm windows
const yellowMat = new THREE.MeshBasicMaterial({ color: C.yellow });
const E = .05;
function box(parent, w, h, d, x, y, z, mat, outline = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); parent.add(m);
  if (outline) { const o = new THREE.Mesh(new THREE.BoxGeometry(w + 2 * E, h + 2 * E, d + 2 * E), hullMat); o.position.copy(m.position); parent.add(o); }
  return m;
}
const VILLAGE = new THREE.Group(); scene.add(VILLAGE);
const R = mulberry(6416);
const palms = [];
for (const side of [-1, 1]) {
  let z = -1.5 - R() * 1.5;
  while (z > -25.5) {
    const d = 3 + R() * 2.4, w = 3.2 + R() * 2.2, h = 2.8 + R() * 1.4;
    const zc = z - d / 2, xin = roadX(zc) + side * (2.4 + R() * .7), xc = xin + side * w / 2;
    box(VILLAGE, w, h, d, xc, h / 2, zc, concreteMat);
    box(VILLAGE, w + .1, .35, d + .1, xc, h + .17, zc, concreteMat, false);            // parapet
    // windows on the face toward the camera (+z) and toward the road, most of them lit
    const lit = () => R() < .8;
    const fw = (wx, wy, wz, ww, wh, alongX) => {
      box(VILLAGE, alongX ? ww + .16 : .1, wh + .16, alongX ? .1 : ww + .16, wx, wy, wz, inkMat, false);
      if (lit()) box(VILLAGE, alongX ? ww : .12, wh, alongX ? .12 : ww, wx, wy, wz, yellowMat, false);
    };
    fw(xc + (R() - .5) * w * .4, h * .55, zc + d / 2 + .04, .55, .7, true);
    fw(xin - side * .04, h * .58, zc + (R() - .5) * d * .4, .5, .66, false);
    if (R() < .6) box(VILLAGE, .08, 1.6, .9, xin - side * .05, .8, zc - d * .3, inkMat, false);     // door to the road
    if (R() < .5) palms.push([xc + side * (w / 2 + .6), 0, zc - d / 2 - .4, 3.6, 7.2, Math.floor(R() * 4)]);
    z -= d + .4 + R() * 1.6;
  }
}
// the town wall and the gate: the threshold he walks through
{
  const gx = roadX(GATE_Z), gw = 7.0, gh = 5.4, hole = 1.7, holeH = 2.9, depth = 1.4;
  const s = new THREE.Shape(); s.moveTo(-gw / 2, 0); s.lineTo(gw / 2, 0); s.lineTo(gw / 2, gh); s.lineTo(-gw / 2, gh); s.lineTo(-gw / 2, 0);
  const h = new THREE.Path(); h.moveTo(-hole, 0); h.lineTo(-hole, holeH); h.absarc(0, holeH, hole, Math.PI, 0, true); h.lineTo(hole, 0); h.lineTo(-hole, 0);
  s.holes.push(h);
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 24 }); geo.translate(0, 0, -depth / 2);
  const gate = new THREE.Mesh(geo, concreteMat); gate.position.set(gx, 0, GATE_Z); scene.add(gate);
  for (const k of [-1, 1]) {
    box(scene, 28, 3.7, 1.0, gx + k * (gw / 2 + 14), 1.85, GATE_Z, concreteMat);
    for (let i = 0; i < 12; i++) box(scene, .7, .5, 1.04, gx + k * (gw / 2 + 1 + i * 2.2), 3.92, GATE_Z, concreteMat, false);   // crenels
  }
  for (let i = 0; i < 4; i++) box(scene, .9, .6, depth + .04, gx - 2.7 + i * 1.8, gh + .3, GATE_Z, concreteMat, false);
  box(scene, gw + .3, .14, depth + .3, gx, gh, GATE_Z, inkMat, false);
}
// palms in the village and an oasis beyond the gate
for (const [dz, dx] of [[-33, -9], [-36, -12], [-38, 10], [-42, 14], [-52, -16], [-66, 18], [-90, -24]]) palms.push([roadX(dz) + dx, 0, dz, 3.8, 7.6, Math.floor(R() * 4)]);
const palmMesh = billboards(palms.length, billboardMat(canvasTex(palmAtlas()), 0, { warm: true }));
palmMesh.material.uniforms.uTint.value = 1;
fillBoards(palmMesh, palms, 4); scene.add(palmMesh);

// ================================================================ hills and mountains: carved ridges, low enough to leave the sky to the type
const mtn = carveMat(1), hillMat = carveMat(3);
function ridge(z, x0, x1, hfn, depth, seed, mat) {
  const R2 = mulberry(seed), pos = [], n = Math.max(12, Math.round((x1 - x0) / (depth * .5)));
  const top = [];
  for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); top.push([x, Math.max(0, hfn(x) * (.75 + R2() * .4)), z + (R2() - .5) * depth * .4]); }
  const tri = (a, b, c) => pos.push(...a, ...b, ...c);
  for (let i = 0; i < n; i++) {
    const a = top[i], b = top[i + 1];
    const fa = [a[0], 0, z + depth], fb = [b[0], 0, z + depth], ba = [a[0], 0, z - depth], bb = [b[0], 0, z - depth];
    tri(fa, fb, b); tri(fa, b, a); tri(a, b, bb); tri(a, bb, ba);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const m = new THREE.Mesh(g, mat); scene.add(m); return m;
}
const gap = (x, c, w) => clamp((Math.abs(x - c) - w) / (w * .8));
ridge(-700, -1400, 1400, x => (22 + 26 * Math.abs(Math.sin(x * .011)) + 10 * Math.sin(x * .031)) * gap(x, 0, 110), 60, 11, mtn);
ridge(-1500, -2600, 2600, x => (50 + 55 * Math.abs(Math.sin(x * .004 + 1))) * (.35 + .65 * gap(x, 0, 220)), 140, 12, mtn);
ridge(-3000, -5000, 5000, x => (90 + 100 * Math.abs(Math.sin(x * .0016 + 2))) * (.5 + .5 * gap(x, 0, 400)), 260, 13, mtn);

// ================================================================ the traveller, his long shadow at dawn, the red dot from the air
const travTex = canvasTex(travellerAtlas());
const trav = billboards(1, billboardMat(travTex, 0)); scene.add(trav);
const shadowMat = new THREE.ShaderMaterial({
  uniforms: { tMap: { value: travTex }, uTile: { value: new THREE.Vector4() }, uAmt: { value: 0 }, uInk: U.uInk },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`,
  fragmentShader: GLSL_HASH + `uniform sampler2D tMap; uniform vec4 uTile; uniform float uAmt; uniform vec3 uInk; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tMap, uTile.xy + vUv*uTile.zw); if (c.a < .42 || h21(gl_FragCoord.xy) > uAmt) discard; gl_FragColor = vec4(uInk, 1.); }`,
  depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
});
const shGeo = new THREE.PlaneGeometry(1, 1); shGeo.rotateX(Math.PI / 2); shGeo.translate(0, 0, .5);
const shadow = new THREE.Mesh(shGeo, shadowMat); shadow.frustumCulled = false; scene.add(shadow);
const dotGeo = new THREE.BufferGeometry(); dotGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3));
const dot = new THREE.Points(dotGeo, new THREE.ShaderMaterial({
  uniforms: { uSize: { value: 0 }, uRed: { value: new THREE.Vector3(C.red.r, C.red.g, C.red.b) }, uPaper: U.uPaper },
  vertexShader: `uniform float uSize; void main(){ gl_PointSize = uSize; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); gl_Position.z -= .002*gl_Position.w; }`,
  fragmentShader: `uniform vec3 uRed, uPaper; void main(){ float r = length(gl_PointCoord - .5); if (r > .5) discard; gl_FragColor = vec4(r < .34 ? uRed : uPaper, 1.); }`,
  depthTest: false,
}));
dot.frustumCulled = false; dot.renderOrder = 10; scene.add(dot);
const STRIDE = 1.6;   // metres per full stride cycle (two steps)
const frameAt = t => Math.floor((((WALK.v * t) / STRIDE) % 1) * TRAV.N) % TRAV.N;
function placeTraveller(t) {
  const p = P(t), f = frameAt(t), a = trav.geometry.attributes, h = TRAV.H;
  a.aOff.array.set([p.x, 0, p.z]); a.aSize.array.set([h * .5, h]); a.aTile.array.set([f / TRAV.N, 0, 1 / TRAV.N, 1]);
  for (const k in a) a[k].needsUpdate = true;
  // the shadow: from his feet toward the camera, longer as the sun is lower
  const el = Math.max(.03, Math.asin(U.uSun.value.y));
  shadow.position.set(p.x, .02, p.z); shadow.scale.set(h * .5, 1, Math.min(9, h / Math.tan(el + .08)));
  shadow.rotation.y = Math.atan2(-U.uSun.value.x, -U.uSun.value.z) + Math.PI;
  shadowMat.uniforms.uTile.value.set(f / TRAV.N, 0, 1 / TRAV.N, 1);
  shadowMat.uniforms.uAmt.value = clamp(U.uWarm.value * 1.2) * .9;
  dotGeo.attributes.position.array.set([p.x, .95, p.z]); dotGeo.attributes.position.needsUpdate = true;
  dot.material.uniforms.uSize.value = lerp(0, 16 * SS, ss(seg(t, 30.2, 31.6)));
  groundMat.uniforms.uWalkZ.value = p.z;
}

// ================================================================ the camera: one take, keyed as offsets from the walker
const EYE = track([
  [0.0, [0.25, 0.5, 4.3]],
  [2.2, [0.3, 0.75, 3.0]],
  [3.8, [0.75, 1.95, 2.7]],
  [6.4, [2.2, 4.6, 10.5]],
  [8.0, [2.5, 5.5, 13]],
  [11.8, [2.5, 5.5, 13]],
  [14.4, [0.5, 2.5, 5.2]],
  [15.6, [0.1, 2.3, 4.2]],
  [17.5, [-0.9, 1.8, 4.8]],
  [28.8, [-1.25, 1.6, 5.4]],
  [29.2, [-1.2, 1.7, 5.6]],
  [33.0, [3.0, 30, 60]],
  [35.0, [3.1, 31, 61.5]],
]);
const AIM = track([
  [0.0, [0, 4.2, -26]],
  [2.2, [0, 3.6, -26]],
  [3.8, [0, 1.9, -26]],
  [6.4, [-0.5, 2.5, -16]],
  [11.8, [-0.5, 2.5, -16]],
  [14.4, [0, 2.4, -26]],
  [17.5, [0.3, 2.6, -30]],
  [28.8, [0.3, 2.6, -30]],
  [29.2, [0.3, 2.6, -32]],
  [33.0, [0, 0, -260]],
  [35.0, [0, 0, -262]],
]);
function camAt(t) {
  const p = P(t), e = EYE(t), a = AIM(t);
  // a breath of hand-held drift, smaller as the camera climbs
  const br = .035 * (1 - ss(seg(t, 29, 32)));
  return [p.x + e[0] + Math.sin(t * .7) * br, e[1] + Math.sin(t * 1.1 + 1) * br * .6, p.z + e[2], p.x + a[0], a[1], p.z + a[2]];
}

// ================================================================ plates of carved type in the sky
const DEG = Math.PI / 180;
function typeCanvas(lines, W, H, opts = {}) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), Rr = mulberry(40 + W), boxes = [];
  for (const L of lines) {
    g.font = `700 ${L.px}px ${L.ar ? 'PArabic' : 'PSerif'}`; g.textBaseline = 'alphabetic';
    g.direction = L.ar ? 'rtl' : 'ltr'; g.textAlign = 'center';
    g.fillStyle = PAPER; g.fillText(L.text, W / 2, L.y);
    const w = g.measureText(L.text).width;
    if (!L.ar) { g.save(); g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < w / 22; i++) { const xx = W / 2 - w / 2 + Rr() * w, yy = L.y - Rr() * L.px * .75; cut(g, xx, yy, xx + 6 + Rr() * 12, yy + (Rr() - .5) * 2, 1.6, Rr, INK); } g.restore(); }
    boxes.push({ id: L.id, text: L.text, u0: (W / 2 - w / 2) / W, u1: (W / 2 + w / 2) / W, v0: (L.y - L.px * (L.ar ? 1.05 : .92)) / H, v1: (L.y + L.px * (L.ar ? .45 : .22)) / H, pass: L.pass });
  }
  return { c, boxes };
}
const HOOK = typeCanvas([
  { id: 'hook-1', text: 'ТЫ ЗДЕСЬ', px: 250, y: 300 },
  { id: 'hook-2', text: 'НАВСЕГДА?', px: 250, y: 600 },
], 1600, 700);
const AR = typeCanvas([
  { id: 'ar-1', text: 'أَخَذَ رَسُولُ اللَّهِ ﷺ بِمَنْكِبِي فَقَالَ:', px: 92, y: 190, ar: true },
  { id: 'ar-2', text: 'كُنْ فِي الدُّنْيَا كَأَنَّكَ غَرِيبٌ', px: 118, y: 440, ar: true },
  { id: 'ar-3', text: 'أَوْ عَابِرُ سَبِيلٍ', px: 118, y: 680, ar: true },
], 1600, 800);
const END = typeCanvas([
  { id: 'end-1', text: 'КУДА ВЕДЁТ', px: 190, y: 230 },
  { id: 'end-2', text: 'ТВОЯ ДОРОГА?', px: 190, y: 470 },
  { id: 'end-3', text: 'напиши в комментариях', px: 82, y: 640 },
], 1600, 720);
// [azimuth from, elevation from, azimuth to, elevation to]; the canvas aspect sets the elevation span
const rect = (cv, az0, az1, el0) => new THREE.Vector4(az0 * DEG, el0 * DEG, az1 * DEG, (el0 + (az1 - az0) * cv.height / cv.width) * DEG);
skyMat.uniforms.tType1.value = canvasTex(HOOK.c); skyMat.uniforms.uRect1.value.copy(rect(HOOK.c, -12, 12, 18.5));
skyMat.uniforms.tType2.value = canvasTex(AR.c); skyMat.uniforms.uRect2.value.copy(rect(AR.c, -10.5, 10.5, 7.6));
skyMat.uniforms.tType3.value = canvasTex(END.c); skyMat.uniforms.uRect3.value.copy(rect(END.c, -11.5, 11.5, 8.6));
const plateAmt = ([a0, a1, b0, b1], t) => t < b0 ? ss(seg(t, a0, a1)) : 1 - ss(seg(t, b0, b1));

// ================================================================ light: moon from behind-left, then the sun straight ahead
const sunDir = (azd, eld) => new THREE.Vector3(Math.sin(azd * DEG) * Math.cos(eld * DEG), Math.sin(eld * DEG), -Math.cos(azd * DEG) * Math.cos(eld * DEG));
function setSky(t) {
  const dawn = ss(seg(t, T.dawn[0] - 1, T.dawn[1]));
  skyMat.uniforms.uFront.value = lerp(-.02, .62, seg(t, T.dawn[0], T.sun + 2));
  skyMat.uniforms.uStars.value = 1 - ss(seg(t, T.dawn[0] + 2, T.sun));
  skyMat.uniforms.uDense.value = ss(seg(t, 22, 31)) * .8;
  skyMat.uniforms.uAmt1.value = plateAmt(T.hookPlate, t);
  skyMat.uniforms.uAmt2.value = plateAmt(T.arPlate, t);
  skyMat.uniforms.uAmt3.value = ss(seg(t, T.endPlate[0], T.endPlate[1]));
  const el = lerp(-4, 1.6, ss(seg(t, 24.5, T.sun))) + ss(seg(t, T.sun, 35)) * 1.2;
  const sd = sunDir(4, el);
  U.uSun.value.copy(sd);
  U.uWarm.value = ss(seg(t, 21, T.sun)) * .9 + ss(seg(t, T.sun, 31)) * .1;
  const moonL = new THREE.Vector3(-0.62, 0.5, 0.6).normalize(), sunL = new THREE.Vector3(.12, .3, -1).normalize();
  U.uL.value.copy(moonL).lerp(sunL, dawn).normalize();
  sun.position.copy(camera.position).addScaledVector(sd, 7600); sun.lookAt(camera.position);
  sun.visible = el > -3.5;
  sky.position.copy(camera.position);
  U.uCam.value.copy(camera.position);
}

// ================================================================ the print pass (the demo's ink and paper, without the peel)
const printMat = new THREE.ShaderMaterial({
  uniforms: { tA: { value: rtA.texture }, uT: { value: 0 }, uWhite: { value: 0 }, tSub: { value: null }, uPaper: U.uPaper, uInk: U.uInk },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }`,
  fragmentShader: GLSL_HASH + `
    uniform sampler2D tA, tSub; uniform float uT, uWhite; uniform vec3 uPaper, uInk; varying vec2 vUv;
    float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p*=2.03; a*=.5; } return s; }
    void main(){
      vec2 uv = vUv;
      vec3 c = texture2D(tA, uv).rgb;
      float lum = dot(c, vec3(.299,.587,.114));
      float dark = 1. - smoothstep(.18, .55, lum);
      float tf = floor(uT*12.)/12.;
      float fib = fbm(uv*vec2(420.,700.));
      c *= 1. + (fib-.5)*.06*(1.-dark);
      float mot = fbm(uv*vec2(26.,46.) + 3.);
      c += dark*(mot-.5)*.05;
      float b = fbm(vec2(uv.x*2.2 + tf*.06, uv.y*4.2 - tf*.02) + 11.);
      b = smoothstep(.5, .78, b) * smoothstep(.62, 1., uv.y);
      c += dark*b*.09;
      // the gate: a sheet of paper cuts across the picture for a moment
      if (uWhite > 0.) {
        float row = floor(uv.y*160.), f = abs(fract(uv.y*160.)-.5);
        float r = h11(row*1.7), run = vn(vec2(uv.x*3. + r*20., row*.37));
        float w = smoothstep(.0, .25, uWhite*1.8 - r*.5 - run*.5 + (.5-f)*.3);
        c = mix(c, uPaper*(1. + (fib-.5)*.05), clamp(w, 0., 1.));
      }
      c *= 1. + (h11(tf*13.7)-.5)*.03;
      vec2 q = uv-.5; c *= 1. - dot(q,q)*.12;
      vec4 sb = texture2D(tSub, uv); c = mix(c, sb.rgb, sb.a);
      gl_FragColor = vec4(c, 1.);
    }`,
  depthTest: false, depthWrite: false,
});
const postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), printMat));

// ================================================================ subtitles and small print (one canvas over the picture)
const subCanvas = document.createElement('canvas'); subCanvas.width = W_; subCanvas.height = H_;
const subTex = canvasTex(subCanvas, false);
const SUBY = 1390, SUBPX = 50;
let subKey = '', subBoxes = [];
function smallLine(g, id, text, y, px, alpha) {
  g.globalAlpha = alpha; g.font = `700 ${px}px PSerif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const w = g.measureText(text).width;
  g.fillStyle = 'rgba(22,23,27,0.7)'; g.beginPath(); g.roundRect((W_ - w) / 2 - 22, y - px - 10, w + 44, px + 28, 6); g.fill();
  g.fillStyle = '#ede5cd'; g.fillText(text, W_ / 2, y);
  return { id, text, x0: (W_ - w) / 2, y0: y - px, x1: (W_ + w) / 2, y1: y + 8 };
}
function drawSubs(t) {
  const sub = SUBS.find(s => t >= s[1] && t < s[2]);
  const sa = sub ? Math.min(1, (t - sub[1]) / .12, (sub[2] - t) / .12) : 0;
  const lab = t >= T.arPlate[0] + .3 && t < T.arPlate[3] ? Math.min(1, (t - T.arPlate[0] - .3) / .3, (T.arPlate[3] - t) / .3) : 0;
  const src = t >= T.endPlate[0] ? Math.min(1, (t - T.endPlate[0]) / .3) : 0;
  const key = [sub ? sub[0] : '', sa.toFixed(2), lab.toFixed(2), src.toFixed(2)].join();
  if (key === subKey) return; subKey = key;
  const g = subCanvas.getContext('2d'); g.clearRect(0, 0, W_, H_); subBoxes = [];
  if (sub && sa > 0) {
    g.globalAlpha = sa; g.font = `700 ${SUBPX}px PSerif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const lines = sub.slice(3), ws = lines.map(l => g.measureText(l).width), w = Math.max(...ws) + 56, lh = SUBPX * 1.3;
    const y0 = SUBY - SUBPX - 18, y1 = SUBY + (lines.length - 1) * lh + 22;
    g.fillStyle = 'rgba(22,23,27,0.8)'; g.beginPath(); g.roundRect((W_ - w) / 2, y0, w, y1 - y0, 6); g.fill();
    g.fillStyle = '#ede5cd';
    lines.forEach((l, i) => { g.fillText(l, W_ / 2, SUBY + i * lh); subBoxes.push({ id: sub[0] + i, text: l, x0: (W_ - ws[i]) / 2, y0: SUBY + i * lh - SUBPX, x1: (W_ + ws[i]) / 2, y1: SUBY + i * lh + 10 }); });
  }
  if (lab > 0) subBoxes.push(smallLine(g, 'label', 'Хадис · Сахих аль-Бухари 6416', SUBY, 40, lab));
  if (src > 0) subBoxes.push(smallLine(g, 'src', 'Сахих аль-Бухари 6416 · 40 хадисов ан-Навави, № 40', SUBY + 40, 32, src));
  g.globalAlpha = 1; subTex.needsUpdate = true;
}

// ================================================================ render
let CAM = null;
window.render = (t) => {
  const c = CAM = Q.get('cam') ? Q.get('cam').split(',').map(Number) : camAt(t);
  camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]);
  setSky(t); placeTraveller(t); drawSubs(t);
  palmMesh.material.uniforms.uTint.value = 1;
  renderer.setRenderTarget(rtA); renderer.render(scene, camera);
  printMat.uniforms.uT.value = t; printMat.uniforms.tSub.value = subTex;
  printMat.uniforms.uWhite.value = Math.max(0, 1 - Math.abs(t - T.gate) / .17) * .85;
  renderer.setRenderTarget(null); renderer.render(postScene, postCam);
};

// ================================================================ reading check: every line meant to be read, with its screen box
const toScreen = v => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight, p.z]; };
function skyBoxes(r, boxes, amt) {
  if (amt <= .02) return [];
  const dir = (az, el) => new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).multiplyScalar(1000).add(camera.position);
  return boxes.map(b => {
    const az0 = lerp(r.x, r.z, b.u0), az1 = lerp(r.x, r.z, b.u1), el1 = lerp(r.y, r.w, 1 - b.v0), el0 = lerp(r.y, r.w, 1 - b.v1);
    const s = [dir(az0, el0), dir(az1, el0), dir(az0, el1), dir(az1, el1)].map(toScreen);
    if (s.some(p => p[2] > 1 || p[2] < -1)) return null;
    return { id: b.id, text: b.text, pass: b.pass, x0: Math.min(...s.map(p => p[0])), y0: Math.min(...s.map(p => p[1])), x1: Math.max(...s.map(p => p[0])), y1: Math.max(...s.map(p => p[1])) };
  }).filter(Boolean);
}
window.TEXTS = (t) => {
  const out = [];
  if (Q.get('subs')) out.push(...subBoxes.filter(b => b.id[0] === 's' && b.id !== 'src'));
  out.push(...subBoxes.filter(b => b.id === 'label' || b.id === 'src'));
  if (t < T.hookPlate[2]) out.push(...skyBoxes(skyMat.uniforms.uRect1.value, HOOK.boxes, skyMat.uniforms.uAmt1.value));
  if (t < T.arPlate[2]) out.push(...skyBoxes(skyMat.uniforms.uRect2.value, AR.boxes, skyMat.uniforms.uAmt2.value));
  out.push(...skyBoxes(skyMat.uniforms.uRect3.value, END.boxes, skyMat.uniforms.uAmt3.value));
  return out;
};

// ================================================================ events for the sound
window.EV = (() => {
  const Ev = [], add = (t, type, o = {}) => Ev.push({ t: +t.toFixed(3), type, ...o });
  add(0, 'start');
  // footfalls: twice per stride, at frames 0 and 4 of the cycle; the staff on every other step
  for (let k = 0; ; k++) { const t = (k * STRIDE / 2) / WALK.v + .05; if (t > T.DUR) break; add(t, 'step', { i: k, staff: k % 2 === 0 }); }
  add(T.hookPlate[0], 'carve', { id: 'hook' }); add(T.hookPlate[2], 'uncarve');
  add(T.arPlate[0], 'carve', { id: 'ar' }); add(T.arPlate[2], 'uncarve');
  add(T.gate - .25, 'gate'); add(T.dawn[0], 'dawn'); add(T.sun, 'sun');
  add(T.rise[0], 'rise'); add(T.endPlate[0], 'carve', { id: 'end' });
  VO.forEach(([id, at]) => add(at, 'vo', { id }));
  return Ev.sort((a, b) => a.t - b.t);
})();
window.render(0);
window.READY = true;
