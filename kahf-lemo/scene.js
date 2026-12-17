// «Люди пещеры» — Scratchboard Long Take. One unbroken camera: footprints in the dust lead up a night valley to a cave
// in the mountain; the dog lies at the threshold; days race past — the sun swings to the right of the cave at rising and
// to the left at setting (al-Kahf 18:17) — while the years count up to 309 (18:25); then dawn is carved into the sky and
// the camera rises over the mountain. The youths themselves are never shown: the cave mouth stays dark.
import * as THREE from 'three';
import { mulberry, clamp, lerp, ss, seg, track } from '/core/lib.js';
import { C, U, skyMat, carveMat, billboardMat, inkMat, GLSL_HASH } from './look.js';
import { sunCanvas, dogCanvas, cut, INK, PAPER } from './textures.js';
import { T, VO, SUBS, LABELS } from './timeline.js';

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

function canvasTex(c, mips = true) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = mips;
  t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.magFilter = THREE.LinearFilter;
  return t;
}
for (const [fam, url] of [['PSerif', './fonts/NotoSerif-700.ttf'], ['PArabic', './fonts/Amiri-Bold.ttf']]) {
  const f = await new FontFace(fam, `url(${url})`, { weight: '700' }).load(); document.fonts.add(f);
}
if (Q.get('atlas')) {
  const c = dogCanvas();
  document.body.innerHTML = ''; document.body.style.background = '#8a8a80';
  c.style.cssText = 'width:100vw;height:100vh;object-fit:contain;display:block'; document.body.appendChild(c);
  window.render = () => {}; window.READY = true;
  await new Promise(() => {});
}

// ================================================================ the path up the valley and the cave
const roadX = z => 5 * Math.sin(z * .011);
const CAVE_Z = -42, CX = roadX(CAVE_Z);

const groundMat = new THREE.ShaderMaterial({
  uniforms: { ...U, uWalkZ: { value: CAVE_Z + 2.2 }, uZ0: { value: 6.0 } },
  vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: GLSL_HASH + `
    uniform vec3 uInk, uPaper, uYellow, uCam, uSun; uniform float uWarm, uWalkZ, uZ0; varying vec3 vW;
    float roadX(float z){ return 5.*sin(z*.011); }
    void main(){
      float dist = distance(vW, uCam);
      float rx = vW.x - roadX(vW.z);
      float edge = (1.1 + (vn(vec2(vW.z*1.3, 3.))-.5)*.4 + (vn(vec2(vW.z*7., 9.))-.5)*.14) * smoothstep(${CAVE_Z.toFixed(1)} - 1., ${CAVE_Z.toFixed(1)} + 6., vW.z);
      float aw = fwidth(rx);
      float inRoad = 1. - smoothstep(edge - aw - .02, edge + aw + .02, abs(rx));
      vec2 gc = floor(vW.xz*vec2(16., 11.));
      float grit = step(.93, h21(gc)) * (1. - smoothstep(.18, .3, length(fract(vW.xz*vec2(16., 11.)) - .5))) * (1. - smoothstep(6., 30., dist));
      // footprints of several walkers, all going up to the cave
      float fp = 0.;
      for (int w = 0; w < 3; w++) {
        float off = (float(w) - 1.)*.42, ph = float(w)*.27;
        float k = floor((uZ0 - vW.z)/.8 + ph); float zc = uZ0 - (k + .5 - ph)*.8;
        if (zc > uWalkZ && k >= 0.) {
          float side = mod(k, 2.) < .5 ? -1. : 1.;
          vec2 q = vec2(vW.x - roadX(zc) - off - side*.11, vW.z - zc);
          fp = max(fp, 1. - smoothstep(.85, 1.05, length(q/vec2(.05, .12))));
        } }
      vec3 road = mix(uPaper, uInk, clamp(max(grit*.9, fp), 0., 1.));
      float v = vW.z*.5 + sin(vW.x*.05)*2.;
      float row = floor(v); float f = fract(v) - .5;
      float sg = vW.x/(1.5 + h11(row)*3.) + h11(row*3.1)*9.;
      float on = step(.9, h11(floor(sg)*1.7 + row*.37)) * smoothstep(0., .12, fract(sg)) * (1. - smoothstep(.25, .7, fract(sg)));
      float w = (.03 + .05*h11(floor(sg) + row))*on, a2 = fwidth(v);
      float k = on*(1. - smoothstep(w - a2, w + a2, abs(f))) * (1. - smoothstep(60., 400., dist));
      vec2 sc = vW.xz*.8; vec2 si = floor(sc), sf = fract(sc) - .5;
      float stone = step(.92, h21(si*1.7)) * (1. - smoothstep(.1, .14, length(sf*vec2(1., 1.6)))) * (1. - smoothstep(25., 120., dist));
      float spill = step(.72, h21(floor(vW.xz*7.))) * (1. - smoothstep(.1, .3, length(fract(vW.xz*7.) - .5))) * smoothstep(2.6, 1.2, abs(rx)) * (1. - smoothstep(10., 50., dist));
      vec3 earth = mix(uInk, uPaper, clamp(max(max(k*.85, stone*.9), spill), 0., 1.));
      gl_FragColor = vec4(mix(earth, road, inRoad), 1.);
    }`,
});
const ground = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), groundMat);
ground.rotation.x = -Math.PI / 2; ground.position.z = -3000; scene.add(ground);

const sky = new THREE.Mesh(new THREE.SphereGeometry(9000, 48, 24), skyMat); scene.add(sky);
const sun = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: canvasTex(sunCanvas()), transparent: true, alphaTest: .4, depthWrite: false }));
sun.scale.setScalar(1400); scene.add(sun);

// ---------------------------------------------------------------- the mountain with the cave
const mtn = carveMat(1);
// the cliff: moonlit rock with vertex normals — paper faces cut with ink strata and cracks, shadow faces ink with paper scratches
const rock = new THREE.ShaderMaterial({
  uniforms: { ...U },
  vertexShader: `varying vec3 vW; varying vec3 vN; void main(){ vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: GLSL_HASH + `
    uniform vec3 uInk, uPaper, uYellow, uL; uniform float uWarm; varying vec3 vW; varying vec3 vN;
    float ln(float v, float w){ float f = abs(fract(v)-.5), a = fwidth(v); return 1.-smoothstep(w-a, w+a, f); }
    void main(){
      vec3 n = normalize(vN); float ndl = dot(n, uL);
      float along = abs(n.x) > abs(n.z) ? vW.z : vW.x;
      float strata = ln(vW.y/.55 + vn(vec2(along*.35, 2.))*1.4, .05) * step(.35, vn(vec2(along*1.3, floor(vW.y/.55))));
      float crack = ln(along/2.3 + vn(vec2(vW.y*.6, along*.2))*1.2, .03) * step(.55, vn(vec2(floor(along/2.3), vW.y*.4)));
      vec2 cc = vec2(along, vW.y)*vec2(5., 7.); vec2 ci = floor(cc), cf = fract(cc)-.5;
      float chip = step(.8, h21(ci)) * (1.-smoothstep(.05, .1, abs(cf.x - cf.y*.7)));
      vec3 lit = mix(uPaper, mix(uPaper, uYellow, .4), uWarm*smoothstep(.2, .7, ndl));
      float shade = smoothstep(.05, .45, ndl);
      float hatch = ln((along*.7 + vW.y)*3.2, .18) * (1. - shade);
      vec3 col = mix(mix(uInk, uPaper, max(strata, crack)*.8), mix(lit, uInk, max(max(strata*.9, crack), max(chip*.7, hatch))), step(.05, ndl));
      gl_FragColor = vec4(col, 1.);
    }`,
});
{
  const R = mulberry(1810), Wd = 64, s = new THREE.Shape();
  const top = []; for (let i = 0; i <= 24; i++) { const x = -Wd / 2 + Wd * i / 24; top.push([x, 9 + 6 * Math.cos(x / Wd * Math.PI) + (R() - .5) * 2.4 + (Math.abs(x) < 4 ? 2 : 0)]); }
  s.moveTo(-Wd / 2, 0); s.lineTo(Wd / 2, 0); for (let i = top.length - 1; i >= 0; i--) s.lineTo(top[i][0], top[i][1]); s.lineTo(-Wd / 2, 0);
  // the cave mouth: an uneven arch
  const h = new THREE.Path(), n = 22, rw = 1.9, rh = 3.6;
  h.moveTo(-rw, 0);
  for (let i = 0; i <= n; i++) { const a = Math.PI - Math.PI * i / n, j = 1 + (R() - .5) * .12; h.lineTo(Math.cos(a) * rw * j, Math.max(0, Math.sin(a)) * rh * j + (i === 0 || i === n ? 0 : .3)); }
  h.lineTo(-rw, 0);
  const hp = h.getPoints(); s.holes.push(new THREE.Path(hp.reverse()));
  const depth = 7, geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 4 });
  geo.translate(0, 0, -depth);
  const m = new THREE.Mesh(geo, rock); m.position.set(CX, 0, CAVE_Z); scene.add(m);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), inkMat); back.position.set(CX, 2.5, CAVE_Z - 1.6); scene.add(back);   // the dark inside
  // boulders at the foot of the cliff
  for (let i = 0; i < 14; i++) {
    const side = i % 2 ? 1 : -1, b = new THREE.Mesh(new THREE.DodecahedronGeometry(.5 + R() * 1.2, 0), rock);
    b.position.set(CX + side * (3.2 + R() * 22), .2, CAVE_Z + .8 + R() * 2.5); b.rotation.set(R() * 3, R() * 3, R() * 3); b.scale.y = .7; scene.add(b);
  }
}
function ridge(z, x0, x1, hfn, depth, seed, mat) {
  const R2 = mulberry(seed), pos = [], n = Math.max(12, Math.round((x1 - x0) / (depth * .5))), top = [];
  for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); top.push([x, Math.max(0, hfn(x) * (.75 + R2() * .4)), z + (R2() - .5) * depth * .4]); }
  const tri = (a, b, c) => pos.push(...a, ...b, ...c);
  for (let i = 0; i < n; i++) {
    const a = top[i], b = top[i + 1];
    const fa = [a[0], 0, z + depth], fb = [b[0], 0, z + depth], ba = [a[0], 0, z - depth], bb = [b[0], 0, z - depth];
    tri(fa, fb, b); tri(fa, b, a); tri(a, b, bb); tri(a, bb, ba);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  scene.add(new THREE.Mesh(g, mat));
}
ridge(-62, CX - 90, CX + 90, x => 22 + 8 * Math.sin((x - CX) * .06) - Math.abs(x - CX) * .05, 10, 21, mtn);   // the mountain above the cave
ridge(-40, -160, CX - 30, x => 10 + 8 * Math.abs(Math.sin(x * .05)), 8, 22, mtn);                                  // valley sides
ridge(-40, CX + 30, 160, x => 10 + 8 * Math.abs(Math.sin(x * .05)), 8, 23, mtn);
ridge(-10, -120, -16, x => 6 + 5 * Math.abs(Math.sin(x * .09)), 6, 24, mtn);
ridge(-10, 16, 120, x => 6 + 5 * Math.abs(Math.sin(x * .09)), 6, 25, mtn);
ridge(-1500, -2600, 2600, x => 60 + 60 * Math.abs(Math.sin(x * .004 + 1)), 140, 12, mtn);

// ---------------------------------------------------------------- the dog at the threshold, forelegs stretched (18:18)
const dogMesh = (() => {
  const base = new THREE.PlaneGeometry(1, 1); base.translate(0, .5, 0);
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index; g.attributes.position = base.attributes.position; g.attributes.uv = base.attributes.uv;
  g.setAttribute('aOff', new THREE.InstancedBufferAttribute(new Float32Array([CX + 3.1, 0, CAVE_Z + 1.3]), 3));
  g.setAttribute('aSize', new THREE.InstancedBufferAttribute(new Float32Array([2.3, 1.15]), 2));
  g.setAttribute('aTile', new THREE.InstancedBufferAttribute(new Float32Array([0, 0, 1, 1]), 4));
  g.setAttribute('aRot', new THREE.InstancedBufferAttribute(new Float32Array([0]), 1));
  g.instanceCount = 1;
  const m = new THREE.Mesh(g, billboardMat(canvasTex(dogCanvas()), 0)); m.frustumCulled = false; return m;
})();
scene.add(dogMesh);

// ================================================================ the camera, absolute: up the path, to the dog, back for the days, the rise
const EYE = track([
  [0.0, [roadX(4) + .25, .55, 4]],
  [5.0, [roadX(-16) + .4, 1.6, -16]],
  [11.0, [roadX(-30) + .6, 1.7, -30]],
  [14.4, [CX + 2.4, 1.3, CAVE_Z + 7.5]],
  [16.6, [CX + 3, 5, CAVE_Z + 34]],
  [22.4, [CX + 4, 6, CAVE_Z + 44]],
  [30.6, [CX + 2, 3.5, CAVE_Z + 16]],
  [34.4, [CX + 1, 2.4, CAVE_Z + 10]],
  [38.5, [CX + 3, 34, CAVE_Z + 110]],
  [40.0, [CX + 3.1, 35, CAVE_Z + 112]],
]);
const AIM = track([
  [0.0, [CX, 9, CAVE_Z]],
  [5.0, [CX, 6, CAVE_Z]],
  [11.0, [CX + .5, 2.5, CAVE_Z]],
  [14.4, [CX + 2.0, 1.2, CAVE_Z]],
  [16.6, [CX, 13, CAVE_Z]],
  [22.4, [CX, 15, CAVE_Z]],
  [30.6, [CX, 9, CAVE_Z]],
  [34.4, [CX, 5, CAVE_Z]],
  [38.5, [CX, 0, CAVE_Z - 260]],
  [40.0, [CX, 0, CAVE_Z - 262]],
]);
function camAt(t) {
  const e = EYE(t), a = AIM(t), br = .03 * (1 - ss(seg(t, 34.5, 37)));
  return [e[0] + Math.sin(t * .7) * br, e[1] + Math.sin(t * 1.1 + 1) * br * .6, e[2], a[0], a[1], a[2]];
}

// ================================================================ plates of carved type in the sky
const DEG = Math.PI / 180;
function typeCanvas(lines, W, H) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), Rr = mulberry(40 + W), boxes = [];
  for (const L of lines) {
    g.font = `700 ${L.px}px ${L.ar ? 'PArabic' : 'PSerif'}`; g.textBaseline = 'alphabetic';
    g.direction = L.ar ? 'rtl' : 'ltr'; g.textAlign = 'center';
    g.fillStyle = L.col || PAPER; g.fillText(L.text, W / 2, L.y);
    const w = g.measureText(L.text).width;
    if (!L.ar) { g.save(); g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < w / 22; i++) { const xx = W / 2 - w / 2 + Rr() * w, yy = L.y - Rr() * L.px * .75; cut(g, xx, yy, xx + 6 + Rr() * 12, yy + (Rr() - .5) * 2, 1.6, Rr, INK); } g.restore(); }
    boxes.push({ id: L.id, text: L.text, u0: (W / 2 - w / 2) / W, u1: (W / 2 + w / 2) / W, v0: (L.y - L.px * (L.ar ? 1.05 : .92)) / H, v1: (L.y + L.px * (L.ar ? .45 : .22)) / H });
  }
  return { c, boxes };
}
const HOOK = typeCanvas([
  { id: 'hook-1', text: 'ПРОСПАЛИ', px: 240, y: 290 },
  { id: 'hook-2', text: '309 ЛЕТ?', px: 270, y: 610 },
], 1600, 700);
const AR = typeCanvas([
  { id: 'ar-1', text: 'وَلَبِثُوا۟ فِى كَهْفِهِمْ ثَلَـٰثَ مِا۟ئَةٍ سِنِينَ', px: 112, y: 250, ar: true },
  { id: 'ar-2', text: 'وَٱزْدَادُوا۟ تِسْعًا', px: 130, y: 560, ar: true },
], 1600, 700);
const END = typeCanvas([
  { id: 'end-1', text: 'ПРОЧИТАЕШЬ', px: 170, y: 220 },
  { id: 'end-2', text: 'АЛЬ-КАХФ?', px: 210, y: 470 },
  { id: 'end-3', text: 'в эту пятницу · напиши в комментариях', px: 64, y: 640 },
], 1600, 720);
const rect = (cv, az0, az1, el0) => new THREE.Vector4(az0 * DEG, el0 * DEG, az1 * DEG, (el0 + (az1 - az0) * cv.height / cv.width) * DEG);
skyMat.uniforms.tType1.value = canvasTex(HOOK.c);
skyMat.uniforms.tType2.value = canvasTex(AR.c); skyMat.uniforms.uRect2.value.copy(rect(AR.c, -12, 12, 21));
skyMat.uniforms.tType3.value = canvasTex(END.c); skyMat.uniforms.uRect3.value.copy(rect(END.c, -11.5, 11.5, 7.2));
const plateAmt = ([a0, a1, b0, b1], t) => t < b0 ? ss(seg(t, a0, a1)) : 1 - ss(seg(t, b0, b1));

// ================================================================ light: moonlight, the racing days, the dawn
const sunDir = (azd, eld) => new THREE.Vector3(Math.sin(azd * DEG) * Math.cos(eld * DEG), Math.sin(eld * DEG), -Math.cos(azd * DEG) * Math.cos(eld * DEG));
const DAYS = 4;
function lapse(t) {   // phase of the current day (0 rising on the right … 1 setting on the left) and how much day it is
  const u = seg(t, T.lapse[0], T.lapse[1]);
  if (u <= 0 || u >= 1) return null;
  const p = (u * DAYS) % 1, day = Math.sin(Math.PI * clamp((p - .06) / .88)) ** .6;
  return { p, day, fade: ss(seg(t, T.lapse[0], T.lapse[0] + .5)) * (1 - ss(seg(t, T.lapse[1] - .5, T.lapse[1]))) };
}
function setSky(t) {
  const moonL = new THREE.Vector3(-0.8, 0.45, 0.4).normalize();
  const L = lapse(t);
  let az = 4, el = -6, front = -.02, stars = 1, warm = 0, lightDir = moonL.clone();
  if (L) {
    // the sun on the right of the cave at rising (az +), over the top, on the left at setting (az −) — 18:17
    az = lerp(17, -17, L.p); el = lerp(-6, 30 * Math.sin(Math.PI * L.p) - 1, L.fade);
    front = lerp(-.02, .75, L.day * L.fade); stars = 1 - L.day * L.fade; warm = (1 - Math.sin(Math.PI * L.p)) * L.day * L.fade * .9;
    lightDir = moonL.clone().lerp(sunDir(az, Math.max(6, el)), L.day * L.fade).normalize();
  }
  const dawn = ss(seg(t, T.dawn[0], T.dawn[1]));
  if (t >= T.dawn[0]) {
    el = lerp(-4, 2.5, dawn); az = 8; front = lerp(-.02, .62, seg(t, T.dawn[0], T.dawn[1] - 1)); stars = 1 - dawn; warm = dawn * .9;
    lightDir = moonL.clone().lerp(new THREE.Vector3(.12, .3, -1).normalize(), dawn).normalize();
  }
  skyMat.uniforms.uFront.value = front; skyMat.uniforms.uStars.value = stars;
  skyMat.uniforms.uDense.value = ss(seg(t, 34, 38)) * .6;
  const sd = sunDir(az, el); U.uSun.value.copy(sd); U.uWarm.value = warm; U.uL.value.copy(lightDir);
  // the hook plate follows the camera's gaze up the valley; the others are fixed above the mountain
  skyMat.uniforms.uRect1.value.copy(rect(HOOK.c, -12, 12, 25));
  skyMat.uniforms.uAmt1.value = plateAmt(T.hookPlate, t);
  skyMat.uniforms.uAmt2.value = plateAmt(T.arPlate, t);
  skyMat.uniforms.uAmt3.value = ss(seg(t, T.endPlate[0], T.endPlate[1]));
  sun.position.copy(camera.position).addScaledVector(sd, 7600); sun.lookAt(camera.position);
  sun.visible = el > -3.5;
  sky.position.copy(camera.position); U.uCam.value.copy(camera.position);
}

// ================================================================ the print pass
const printMat = new THREE.ShaderMaterial({
  uniforms: { tA: { value: rtA.texture }, uT: { value: 0 }, uFlick: { value: 0 }, tSub: { value: null }, uPaper: U.uPaper, uInk: U.uInk },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy,0.,1.); }`,
  fragmentShader: GLSL_HASH + `
    uniform sampler2D tA, tSub; uniform float uT, uFlick; uniform vec3 uPaper, uInk; varying vec2 vUv;
    float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p*=2.03; a*=.5; } return s; }
    void main(){
      vec2 uv = vUv;
      vec3 c = texture2D(tA, uv).rgb;
      float lum = dot(c, vec3(.299,.587,.114));
      float dark = 1. - smoothstep(.18, .55, lum);
      float tf = floor(uT*12.)/12.;
      float fib = fbm(uv*vec2(420.,700.));
      c *= 1. + (fib-.5)*.06*(1.-dark);
      c += dark*(fbm(uv*vec2(26.,46.) + 3.)-.5)*.05;
      float b = smoothstep(.5, .78, fbm(vec2(uv.x*2.2 + tf*.06, uv.y*4.2 - tf*.02) + 11.)) * smoothstep(.62, 1., uv.y);
      c += dark*b*.09;
      c *= 1. + (h11(tf*13.7)-.5)*(.03 + uFlick*.08);
      vec2 q = uv-.5; c *= 1. - dot(q,q)*.12;
      vec4 sb = texture2D(tSub, uv); c = mix(c, sb.rgb, sb.a);
      gl_FragColor = vec4(c, 1.);
    }`,
  depthTest: false, depthWrite: false,
});
const postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), printMat));

// ================================================================ subtitles, labels, the years counter
const subCanvas = document.createElement('canvas'); subCanvas.width = W_; subCanvas.height = H_;
const subTex = canvasTex(subCanvas, false);
const SUBY = 1420, SUBPX = 46;
let subKey = '', subBoxes = [];
const years = n => { const a = n % 10, b = n % 100; return n + ' ' + (b >= 11 && b <= 14 ? 'лет' : a === 1 ? 'год' : a >= 2 && a <= 4 ? 'года' : 'лет'); };
function countAt(t) { const u = seg(t, T.count[0], T.count[1]); return Math.round(309 * (u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2)); }
function smallLine(g, id, text, y, px, alpha) {
  g.globalAlpha = alpha; g.font = `700 ${px}px PSerif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const w = g.measureText(text).width;
  g.fillStyle = 'rgba(22,23,27,0.72)'; g.beginPath(); g.roundRect((W_ - w) / 2 - 22, y - px - 10, w + 44, px + 28, 6); g.fill();
  g.fillStyle = '#ede5cd'; g.fillText(text, W_ / 2, y);
  return { id, text, x0: (W_ - w) / 2, y0: y - px, x1: (W_ + w) / 2, y1: y + 8 };
}
function drawSubs(t) {
  const sub = SUBS.find(s => t >= s[1] && t < s[2]);
  const sa = sub ? Math.min(1, (t - sub[1]) / .12, (sub[2] - t) / .12) : 0;
  const lab = LABELS.find(l => t >= l[0] && t < l[1]);
  const la = lab ? Math.min(1, (t - lab[0]) / .3, (lab[1] - t) / .3) : 0;
  const cnt = t >= T.count[0] && t < T.dawn[0] + 1.5 ? Math.min(1, (t - T.count[0]) / .3, (T.dawn[0] + 1.5 - t) / .4) : 0;
  const n = countAt(t);
  const src = t >= T.endPlate[0] ? Math.min(1, (t - T.endPlate[0]) / .3) : 0;
  const key = [sub ? sub[0] : '', sa.toFixed(2), lab ? lab[2] : '', la.toFixed(2), cnt.toFixed(2), n, src.toFixed(2)].join();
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
  if (la > 0) subBoxes.push(smallLine(g, 'label', lab[2], SUBY - 120, 38, la));
  if (cnt > 0) {   // the counter: a big carved number between the mountain and the subtitles
    g.globalAlpha = cnt; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const txt = years(n); g.font = '700 132px PSerif';
    const w = g.measureText(txt).width;
    g.fillStyle = 'rgba(22,23,27,0.78)'; g.beginPath(); g.roundRect((W_ - w) / 2 - 36, 1090, w + 72, 172, 8); g.fill();
    g.fillStyle = n === 309 ? '#dfa443' : '#ede5cd'; g.fillText(txt, W_ / 2, 1225);
    subBoxes.push({ id: 'count', text: txt, x0: (W_ - w) / 2, y0: 1105, x1: (W_ + w) / 2, y1: 1235 });
  }
  if (src > 0) {
    subBoxes.push(smallLine(g, 'src', 'Коран 18:10, 18:17, 18:25 · перевод смыслов Э. Кулиева', SUBY + 20, 30, src));
    subBoxes.push(smallLine(g, 'src2', 'чтение: Мишари Рашид аль-Афаси (everyayah.com)', SUBY + 80, 30, src));
  }
  g.globalAlpha = 1; subTex.needsUpdate = true;
}

// ================================================================ render
window.render = (t) => {
  const c = Q.get('cam') ? Q.get('cam').split(',').map(Number) : camAt(t);
  camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]);
  setSky(t); drawSubs(t);
  renderer.setRenderTarget(rtA); renderer.render(scene, camera);
  const L = lapse(t);
  printMat.uniforms.uT.value = t; printMat.uniforms.tSub.value = subTex; printMat.uniforms.uFlick.value = L ? L.fade : 0;
  renderer.setRenderTarget(null); renderer.render(postScene, postCam);
};

// ================================================================ reading check
const toScreen = v => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight, p.z]; };
function skyBoxes(r, boxes, amt) {
  if (amt <= .02) return [];
  const dir = (az, el) => new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).multiplyScalar(1000).add(camera.position);
  return boxes.map(b => {
    const az0 = lerp(r.x, r.z, b.u0), az1 = lerp(r.x, r.z, b.u1), el1 = lerp(r.y, r.w, 1 - b.v0), el0 = lerp(r.y, r.w, 1 - b.v1);
    const s = [dir(az0, el0), dir(az1, el0), dir(az0, el1), dir(az1, el1)].map(toScreen);
    if (s.some(p => p[2] > 1 || p[2] < -1)) return null;
    return { id: b.id, text: b.text, x0: Math.min(...s.map(p => p[0])), y0: Math.min(...s.map(p => p[1])), x1: Math.max(...s.map(p => p[0])), y1: Math.max(...s.map(p => p[1])) };
  }).filter(Boolean);
}
window.TEXTS = (t) => {
  const out = [];
  if (Q.get('subs')) out.push(...subBoxes.filter(b => b.id[0] === 's' && !b.id.startsWith('src')));
  out.push(...subBoxes.filter(b => b.id === 'label' || b.id.startsWith('src')));
  if (t < T.hookPlate[2]) out.push(...skyBoxes(skyMat.uniforms.uRect1.value, HOOK.boxes, skyMat.uniforms.uAmt1.value));
  if (t < T.arPlate[2]) out.push(...skyBoxes(skyMat.uniforms.uRect2.value, AR.boxes, skyMat.uniforms.uAmt2.value));
  out.push(...skyBoxes(skyMat.uniforms.uRect3.value, END.boxes, skyMat.uniforms.uAmt3.value));
  return out;
};

// ================================================================ events for the sound
window.EV = (() => {
  const Ev = [], add = (t, type, o = {}) => Ev.push({ t: +t.toFixed(3), type, ...o });
  add(0, 'start');
  add(T.hookPlate[0], 'carve', { id: 'hook' }); add(T.hookPlate[2], 'uncarve');
  add(T.arPlate[0], 'carve', { id: 'ar' }); add(T.arPlate[2], 'uncarve');
  add(T.arrive, 'arrive');
  for (let d = 0; d < DAYS; d++) add(T.lapse[0] + (T.lapse[1] - T.lapse[0]) * d / DAYS, 'day', { i: d });
  add(T.count[1], 'count309'); add(T.dawn[0], 'dawn');
  add(T.rise[0], 'rise'); add(T.endPlate[0], 'carve', { id: 'end' });
  VO.forEach(([id, at]) => add(at, 'vo', { id }));
  return Ev.sort((a, b) => a.t - b.t);
})();
window.render(0);
window.READY = true;
