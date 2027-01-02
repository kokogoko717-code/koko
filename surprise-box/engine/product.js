// Surprise Box #1: a frosted-glass cube with a hinged clear lid; inside, a tiny planet (opaque, emissive bands) with a gold ring and a moon.
// Units: millimetres. Floor at y = -15; the box stands on it.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const ACC_A = new THREE.Color('#ffb45a');   // accent: amber
export const ACC_B = new THREE.Color('#ff7aa8');   // → rose

export function glass(o = {}) {
  return new THREE.MeshPhysicalMaterial(Object.assign({
    color: '#ffffff', metalness: 0, roughness: .015, transmission: 1, thickness: 4, ior: 1.5,
    dispersion: 5, attenuationColor: new THREE.Color('#f6f8fa'), attenuationDistance: 200,
    specularIntensity: 1, envMapIntensity: 1.25, side: THREE.DoubleSide,
  }, o));
}
const metal = (color, rough, o = {}) => new THREE.MeshPhysicalMaterial(Object.assign({ color, metalness: 1, roughness: rough, envMapIntensity: 1.3 }, o));

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

// —— the box ——
export const BOX = { s: 40, floor: -15 };
export function makeBox(glowCol = '#ffd9a8') {
  const root = new THREE.Group(); const { s, floor } = BOX;
  const cy = floor + s / 2;
  // walls: frosted glass (roughness/transmission animated → clear on the snap)
  const wallMat = glass({ color: '#eef1f4', roughness: .42, transmission: .86, thickness: 10, dispersion: 1.5, envMapIntensity: 1.1 });
  const body = new THREE.Mesh(new RoundedBoxGeometry(s, s, s, 6, 2.4), wallMat); body.position.y = cy; root.add(body);
  // satin metal base plate + top rim
  const plate = new THREE.Mesh(new RoundedBoxGeometry(s + 3, 2.2, s + 3, 4, 1), metal('#2a2c30', .35)); plate.position.y = floor + 1.1; root.add(plate);
  // lid: clear glass slab hinged on the back top edge
  const lidPivot = new THREE.Group(); lidPivot.position.set(0, floor + s, -s / 2); root.add(lidPivot);
  const lidMat = glass({ thickness: 3, roughness: .42, transmission: .86, color: '#eef1f4' });
  const lid = new THREE.Mesh(new RoundedBoxGeometry(s + 2, 3, s + 2, 4, 1.2), lidMat); lid.position.set(0, 1.6, s / 2); lidPivot.add(lid);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(2.2, 32, 16), metal('#d8b46a', .18)); knob.position.set(0, 3.6, s / 2); lidPivot.add(knob);
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, s * .6, 32), metal('#e6e8ea', .1)); hinge.rotation.z = Math.PI / 2; hinge.position.set(0, floor + s + .6, -s / 2 - .4); root.add(hinge);
  // backlight: an opaque emissive card behind the contents (the frost blurs it into a glow → silhouette of whatever is inside)
  const glowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(glowCol) });
  const card = new THREE.Mesh(new THREE.CircleGeometry(15, 64), glowMat); card.position.set(0, cy, -s / 2 + 3); root.add(card);
  const inner = new THREE.PointLight(glowCol, 0, 80, 2); inner.position.set(0, cy, -8); root.add(inner);
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return {
    root, body, lidPivot, wallMat, lidMat, cy,
    setFrost(f) {   // 1 = frosted, 0 = clear
      for (const m of [wallMat, lidMat]) { m.roughness = .015 + .405 * f; m.transmission = 1 - .14 * f; m.thickness = 4 + 6 * f; m.dispersion = 5 - 3.5 * f; m.color.set('#ffffff').lerp(new THREE.Color('#eef1f4'), f); }
    },
    setGlow(I) { glowMat.color.set(glowCol).multiplyScalar(I * 1.8); card.visible = I > .001; inner.intensity = I * 10; },
  };
}

// —— the surprise: a (giant) pen cap with a vent hole in its top ——
export function makePenCap() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const L = 26, R = 3.6, h = 1.15;   // length, outer radius, vent hole radius
  // closed lathe profile: inner wall → open bottom rim → outer wall → rounded top → vent hole edge
  const P = [];
  P.push([R - .7, L / 2 - 1.2]); P.push([R - .7, -L / 2 + .3]); P.push([R - .35, -L / 2]); P.push([R, -L / 2 + .35]);
  for (let i = 0; i <= 20; i++) { const u = i / 20; P.push([R * (1 - .07 * u), -L / 2 + .35 + u * (L - 3.2)]); }
  for (let i = 1; i <= 16; i++) { const a = i / 16 * Math.PI / 2; P.push([h + (R * .93 - h) * Math.cos(a) , L / 2 - 2.85 + 2.85 * Math.sin(a)]); }
  P.push([h, L / 2 - .2]); P.push([h, L / 2 - 1.2]); P.push([R - .7, L / 2 - 1.2]);
  const plastic = new THREE.MeshPhysicalMaterial({ color: '#1f6fe0', roughness: .22, metalness: 0, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1.4, side: THREE.DoubleSide });
  const shell = new THREE.Mesh(new THREE.LatheGeometry(P.map(([x, y]) => new THREE.Vector2(x, y)), 96), plastic); body.add(shell);
  // a dark plug deep inside so the vent reads as a hole, not a dot
  const inside = new THREE.Mesh(new THREE.CircleGeometry(R - .72, 48), new THREE.MeshBasicMaterial({ color: '#050608' })); inside.rotation.x = Math.PI / 2; inside.position.y = L / 2 - 1.25; body.add(inside);
  // pocket clip
  const clipMat = new THREE.MeshPhysicalMaterial({ color: '#1a5cc0', roughness: .25, clearcoat: 1, envMapIntensity: 1.4 });
  const clip = new THREE.Mesh(new RoundedBoxGeometry(2.2, L * .72, 1.1, 3, .45), clipMat); clip.position.set(0, L * .08, R + 1.0); body.add(clip);
  const bridge = new THREE.Mesh(new RoundedBoxGeometry(2.2, 2.2, 1.9, 3, .5), clipMat); bridge.position.set(0, L / 2 - 2.6, R + .4); body.add(bridge);
  const glow = new THREE.PointLight('#ffd9a8', 0, 70, 2); glow.position.set(0, 4, 10); root.add(glow);
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return { root, body, glow, L, update(t, energy) { body.rotation.set(.1 * Math.sin(t * .5), t * .45, .28 + .05 * Math.sin(t * .7)); glow.intensity = 6 + energy * 30; } };
}

// —— the next box's secret (only ever seen as a silhouette): a knotted shape ——
export function makeMystery() {
  const m = new THREE.Mesh(new THREE.TorusKnotGeometry(7, 2.2, 160, 24, 2, 3), new THREE.MeshPhysicalMaterial({ color: '#1a1a1e', roughness: .5, metalness: .5 }));
  m.frustumCulled = false; return m;
}

// —— a padlock with a tiny drain hole in the bottom of its body ——
export function makePadlock() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const brass = new THREE.MeshPhysicalMaterial({ color: '#d9a84a', metalness: 1, roughness: .28, clearcoat: .3, envMapIntensity: 1.5 });
  const steel = new THREE.MeshPhysicalMaterial({ color: '#d6dade', metalness: 1, roughness: .16, envMapIntensity: 1.5 });
  const dark = new THREE.MeshBasicMaterial({ color: '#040405' });
  const bw = 20, bh = 16, bd = 9;
  const blk = new THREE.Mesh(new RoundedBoxGeometry(bw, bh, bd, 6, 2.2), brass); blk.position.y = -bh / 2 + 1; body.add(blk);
  // shackle: a U of polished steel
  const sr = 6.2, st = 1.5;
  const arc = new THREE.Mesh(new THREE.TorusGeometry(sr, st, 32, 64, Math.PI), steel); arc.position.y = 8; body.add(arc);
  for (const x of [-sr, sr]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(st, st, 8, 32), steel); leg.position.set(x, 4, 0); body.add(leg); }
  // keyhole on the front
  const kh = new THREE.Group(); kh.position.set(0, -bh / 2 + 1, bd / 2 + .02);
  const c1 = new THREE.Mesh(new THREE.CircleGeometry(1.3, 32), dark); c1.position.y = 1; kh.add(c1);
  const c2 = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 3.2), dark); c2.position.y = -.6; kh.add(c2); body.add(kh);
  // the secret: a small drain hole underneath
  const hole = new THREE.Mesh(new THREE.CircleGeometry(1.0, 32), dark); hole.rotation.x = Math.PI / 2; hole.position.set(3.5, -bh + 1 - .03, 0); body.add(hole);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, .18, 12, 48), steel); ring.rotation.x = Math.PI / 2; ring.position.copy(hole.position); body.add(ring);
  const glow = new THREE.PointLight('#ffd9a8', 0, 70, 2); glow.position.set(0, 4, 10); root.add(glow);
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return { root, body, glow, L: 30, update(t, energy) { body.rotation.set(.15 * Math.sin(t * .5), t * .45, .08 * Math.sin(t * .7)); glow.intensity = 6 + energy * 30; } };
}

// —— an airplane cabin window (frame + inner pane with the tiny "breather" hole) ——
function rrect(w, h, r) { const sh = new THREE.Shape(); const x = -w / 2, y = -h / 2;
  sh.moveTo(x + r, y); sh.lineTo(x + w - r, y); sh.quadraticCurveTo(x + w, y, x + w, y + r); sh.lineTo(x + w, y + h - r); sh.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  sh.lineTo(x + r, y + h); sh.quadraticCurveTo(x, y + h, x, y + h - r); sh.lineTo(x, y + r); sh.quadraticCurveTo(x, y, x + r, y); return sh; }
export function makeWindow() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const frameShape = rrect(22, 30, 9); frameShape.holes.push(rrect(14.5, 22, 6.5));
  const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(frameShape, { depth: 3, bevelEnabled: true, bevelThickness: .8, bevelSize: .8, bevelSegments: 4, curveSegments: 32 }),
    new THREE.MeshPhysicalMaterial({ color: '#eef0f2', roughness: .45, clearcoat: .4, envMapIntensity: 1.3 }));
  frame.position.z = -1.5; body.add(frame);
  // outer "sky" card far behind the pane: a soft blue gradient (opaque, so it also reads through frosted glass)
  const sky = new THREE.Mesh(new THREE.ShapeGeometry(rrect(15, 22.5, 6.6), 24), new THREE.MeshBasicMaterial({ color: '#7fb6ff' })); sky.position.z = -1.2; body.add(sky);
  const cloud = new THREE.Mesh(new THREE.CircleGeometry(3.2, 32), new THREE.MeshBasicMaterial({ color: '#f4f8ff' })); cloud.scale.set(1.6, .7, 1); cloud.position.set(-1.5, -4, -1.1); body.add(cloud);
  // inner pane (slightly milky acrylic) with the breather hole near the bottom
  const pane = new THREE.Mesh(new THREE.ShapeGeometry(rrect(14.2, 21.6, 6.3), 24), new THREE.MeshPhysicalMaterial({ color: '#dfe8f0', roughness: .12, transmission: .0, transparent: true, opacity: .28, envMapIntensity: 1.5 }));
  pane.position.z = 1.0; body.add(pane);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(.45, 24), new THREE.MeshBasicMaterial({ color: '#0a0c10' })); hole.position.set(0, -8.2, 1.05); body.add(hole);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.5, .1, 8, 32), new THREE.MeshPhysicalMaterial({ color: '#c8ccd2', metalness: 1, roughness: .2 })); ring.position.copy(hole.position); body.add(ring);
  const glow = new THREE.PointLight('#ffd9a8', 0, 70, 2); glow.position.set(0, 4, 12); root.add(glow);
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return { root, body, glow, L: 30, update(t, energy) { body.rotation.set(.1 * Math.sin(t * .5), -.6 + .9 * Math.sin(t * .35), .06 * Math.sin(t * .7)); glow.intensity = 6 + energy * 30; } };
}

// —— a tape measure (case + blade + the loose end hook) ——
export function makeTape() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const caseShape = rrect(20, 20, 5);
  const cs = new THREE.Mesh(new THREE.ExtrudeGeometry(caseShape, { depth: 8, bevelEnabled: true, bevelThickness: 1.2, bevelSize: 1.2, bevelSegments: 4, curveSegments: 24 }),
    new THREE.MeshPhysicalMaterial({ color: '#f2c230', roughness: .35, clearcoat: .6, envMapIntensity: 1.2 }));
  cs.position.z = -4; body.add(cs);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 1, 40), new THREE.MeshPhysicalMaterial({ color: '#2a2c30', roughness: .5 })); disc.rotation.x = Math.PI / 2; disc.position.z = 5.4; body.add(disc);
  const steel = new THREE.MeshPhysicalMaterial({ color: '#e8d27a', metalness: .6, roughness: .3, envMapIntensity: 1.4 });
  const blade = new THREE.Mesh(new THREE.BoxGeometry(16, .3, 5), steel); blade.position.set(18, -9.5, 0); body.add(blade);
  for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.18, .32, i % 2 ? 1.4 : 2.4), new THREE.MeshBasicMaterial({ color: '#202020' })); m.position.set(11 + i * 2, -9.32, 1.2 - (i % 2 ? .5 : 0)); body.add(m); }
  const hookMat = new THREE.MeshPhysicalMaterial({ color: '#dfe3ea', metalness: .55, roughness: .3, envMapIntensity: 1.6 });
  const hookFlat = new THREE.Mesh(new THREE.BoxGeometry(2.6, .4, 5.4), hookMat); hookFlat.position.set(25.6, -9.4, 0); body.add(hookFlat);
  const hookLip = new THREE.Mesh(new THREE.BoxGeometry(.5, 3.2, 5.4), hookMat); hookLip.position.set(27, -8.2, 0); body.add(hookLip);
  for (const z of [-1.4, 1.4]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, .6, 16), hookMat); r.position.set(25.2, -9.2, z); body.add(r); }
  const glow = new THREE.PointLight('#ffd9a8', 0, 70, 2); glow.position.set(0, 4, 12); root.add(glow);
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); body.position.x = -6;
  return { root, body, glow, L: 34, update(t, energy) { body.rotation.set(.12 * Math.sin(t * .5), -.5 + .8 * Math.sin(t * .35), .05 * Math.sin(t * .7)); glow.intensity = 6 + energy * 30; } };
}

// —— a car fuel gauge (dial face drawn on a canvas: E/F, ticks, pump icon + the little arrow) ——
export function makeGauge() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const c = cv.getContext('2d');
  const gr = c.createRadialGradient(512, 512, 80, 512, 512, 512); gr.addColorStop(0, '#1c2028'); gr.addColorStop(1, '#07080b'); c.fillStyle = gr; c.fillRect(0, 0, 1024, 1024);
  c.strokeStyle = '#f2f2f2'; c.lineCap = 'round';
  for (let i = 0; i <= 8; i++) { const a = Math.PI * (1.15 - .3 * i / 8 * 1) ; }
  const A0 = Math.PI * 1.2, A1 = Math.PI * 1.8;   // arc across the top
  for (let i = 0; i <= 8; i++) { const a = A0 + (A1 - A0) * i / 8, r0 = i % 4 ? 360 : 330; c.lineWidth = i % 4 ? 10 : 18;
    c.beginPath(); c.moveTo(512 + Math.cos(a) * r0, 560 + Math.sin(a) * r0); c.lineTo(512 + Math.cos(a) * 420, 560 + Math.sin(a) * 420); c.stroke(); }
  c.fillStyle = '#ff5a3c'; c.font = 'bold 100px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('E', 512 + Math.cos(A0) * 260, 560 + Math.sin(A0) * 260);
  c.fillStyle = '#f2f2f2'; c.fillText('F', 512 + Math.cos(A1) * 260, 560 + Math.sin(A1) * 260);
  // pump icon
  c.save(); c.translate(470, 700); c.fillStyle = '#f2f2f2'; c.fillRect(-45, -70, 90, 140); c.fillStyle = '#07080b'; c.fillRect(-28, -52, 56, 40);
  c.fillStyle = '#f2f2f2'; c.fillRect(-60, 62, 120, 16); c.lineWidth = 12; c.strokeStyle = '#f2f2f2'; c.beginPath(); c.moveTo(45, -40); c.lineTo(80, -10); c.lineTo(80, 40); c.lineTo(62, 50); c.stroke(); c.restore();
  // the little arrow (points to the fuel-door side)
  c.fillStyle = '#ffd25a'; c.beginPath(); c.moveTo(600, 700); c.lineTo(560, 670); c.lineTo(560, 730); c.closePath(); c.fill();
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const face = new THREE.Mesh(new THREE.CircleGeometry(14, 96), new THREE.MeshPhysicalMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: .55, roughness: .6 }));
  face.position.z = .6; body.add(face);
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(14.6, 1.3, 24, 96), new THREE.MeshPhysicalMaterial({ color: '#d9dde3', metalness: .9, roughness: .18, envMapIntensity: 1.6 })); bezel.position.z = .8; body.add(bezel);
  const back = new THREE.Mesh(new THREE.CylinderGeometry(15.2, 15.2, 4, 96), new THREE.MeshPhysicalMaterial({ color: '#15171b', roughness: .5 })); back.rotation.x = Math.PI / 2; back.position.z = -1.6; body.add(back);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(14.2, 96), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .03, transparent: true, opacity: .12, clearcoat: 1, envMapIntensity: 2 })); glass.position.z = 2; body.add(glass);
  const needle = new THREE.Group(); needle.position.set(0, -1.1, 1.1); body.add(needle);
  const nm = new THREE.Mesh(new THREE.BoxGeometry(.7, 10.5, .3), new THREE.MeshPhysicalMaterial({ color: '#ff5a3c', emissive: '#ff3a1c', emissiveIntensity: .8 })); nm.position.y = 5.2; needle.add(nm);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, .8, 32), new THREE.MeshPhysicalMaterial({ color: '#2a2d33', metalness: .8, roughness: .3 })); hub.rotation.x = Math.PI / 2; needle.add(hub);
  const glow = new THREE.PointLight('#ffd9a8', 0, 70, 2); glow.position.set(0, 4, 12); root.add(glow);
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return { root, body, glow, L: 30, update(t, energy) { body.rotation.set(.12 * Math.sin(t * .5), -.5 + .8 * Math.sin(t * .35), .04 * Math.sin(t * .7)); needle.rotation.z = .55 + .25 * Math.sin(t * .8); glow.intensity = 6 + energy * 30; } };
}

// —— a strip of keyboard keys with the home-row bumps on F and J ——
function keyTex(ch) { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d');
  c.fillStyle = '#e9eaec'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#2b2e34'; c.font = 'bold 110px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, 128, 120);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
export function makeKeys() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const base = new THREE.Mesh(new THREE.BoxGeometry(44, 3, 12), new THREE.MeshPhysicalMaterial({ color: '#2a2d33', roughness: .45, metalness: .3 })); base.position.y = -2.5; body.add(base);
  const side = new THREE.MeshPhysicalMaterial({ color: '#d9dbdf', roughness: .5, clearcoat: .2 });
  'DFGHJK'.split('').forEach((ch, i) => {
    const x = -16.5 + i * 6.6, top = new THREE.MeshPhysicalMaterial({ map: keyTex(ch), roughness: .5 });
    const key = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3, 5.8), [side, side, top, side, side, side]); key.position.set(x, 0.5, 0); body.add(key);
    if (ch === 'F' || ch === 'J') { const b = new THREE.Mesh(new THREE.CapsuleGeometry(.22, 1.4, 6, 16), new THREE.MeshPhysicalMaterial({ color: '#f4f5f7', roughness: .35 }));
      b.rotation.z = Math.PI / 2; b.position.set(x, 2.1, 1.7); body.add(b); }
  });
  const glow = new THREE.PointLight('#ffd9a8', 0, 70, 2); glow.position.set(0, 10, 10); root.add(glow);
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return { root, body, glow, L: 44, update(t, energy) { body.rotation.set(.55 + .08 * Math.sin(t * .5), -.4 + .6 * Math.sin(t * .35), .04 * Math.sin(t * .7)); glow.intensity = 6 + energy * 30; } };
}

// —— a coin with a reeded (ridged) edge; plain generic faces, no real coin design ——
export function makeCoin() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const metal = new THREE.MeshPhysicalMaterial({ color: '#e4e7ec', metalness: .8, roughness: .32, envMapIntensity: 2.4 });
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d');
  c.fillStyle = '#c9ccd2'; c.fillRect(0, 0, 512, 512); c.strokeStyle = '#9ea3ab'; c.lineWidth = 10; c.beginPath(); c.arc(256, 256, 226, 0, Math.PI * 2); c.stroke();
  c.fillStyle = '#8f949c'; c.font = 'bold 200px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('25¢', 256, 266);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const faceMat = new THREE.MeshPhysicalMaterial({ map: tex, metalness: .75, roughness: .35, envMapIntensity: 2.4, bumpMap: tex, bumpScale: 1.2 });
  const R = 12, H = 2.2;
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(R - .15, R - .15, H, 128), [metal, faceMat, faceMat]); body.add(disc);
  const N = 119; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; const r = new THREE.Mesh(new THREE.BoxGeometry(.22, H * .92, .3), metal);
    r.position.set(Math.cos(a) * (R - .05), 0, Math.sin(a) * (R - .05)); r.rotation.y = -a; body.add(r); }
  body.rotation.x = Math.PI / 2;   // stand the coin up, face to camera
  const holder = new THREE.Group(); holder.add(body); root.add(holder);
  const glow = new THREE.PointLight('#ffd9a8', 0, 70, 2); glow.position.set(0, 6, 14); root.add(glow);
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return { root, body: holder, glow, L: 26, update(t, energy) { holder.rotation.set(.1 * Math.sin(t * .5), -.6 + 1.0 * Math.sin(t * .35), .05 * Math.sin(t * .7)); glow.intensity = 6 + energy * 30; } };
}

// —— a stop sign on a short post (octagon — the shape reserved for STOP) ——
export function makeStop() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const oct = (r) => { const sh = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? sh.lineTo(x, y) : sh.moveTo(x, y); } sh.closePath(); return sh; };
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const c = cv.getContext('2d');
  c.fillStyle = '#c8102e'; c.fillRect(0, 0, 1024, 1024); c.fillStyle = '#ffffff'; c.font = 'bold 300px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('STOP', 512, 530);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const R = 13, front = new THREE.ShapeGeometry(oct(R - .9), 1); const uv = front.attributes.uv, pos = front.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / (2 * R) + .5, pos.getY(i) / (2 * R) + .5);
  const face = new THREE.Mesh(front, new THREE.MeshPhysicalMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: .35, roughness: .4, clearcoat: .5 })); face.position.z = .62; body.add(face);
  const rim = new THREE.Mesh(new THREE.ExtrudeGeometry(oct(R), { depth: 1.2, bevelEnabled: false }), new THREE.MeshPhysicalMaterial({ color: '#f4f4f4', roughness: .35, metalness: .3 })); rim.position.z = -.6; body.add(rim);
  const backM = new THREE.Mesh(new THREE.ShapeGeometry(oct(R), 1), new THREE.MeshPhysicalMaterial({ color: '#b9bec5', metalness: .9, roughness: .45 })); backM.position.z = -.62; backM.rotation.y = Math.PI; body.add(backM);
  const post = new THREE.Mesh(new THREE.BoxGeometry(1.6, 30, 1.2), new THREE.MeshPhysicalMaterial({ color: '#8b9097', metalness: .9, roughness: .4 })); post.position.set(0, -16, -1.4); body.add(post);
  body.scale.setScalar(.8); body.position.y = 6;
  const glow = new THREE.PointLight('#ffd9a8', 0, 70, 2); glow.position.set(0, 6, 14); root.add(glow);
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return { root, body, glow, L: 30, update(t, energy) { body.rotation.set(.06 * Math.sin(t * .5), -.4 + .9 * Math.sin(t * .35), .03 * Math.sin(t * .7)); glow.intensity = 6 + energy * 30; } };
}

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// —— a shoelace with its plastic tip (the aglet) ——
export function makeLace() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const pts = [V3(-16, -6, -2), V3(-10, 4, 1), V3(-2, 7, -1), V3(5, 2, 1), V3(9, -3, 0), V3(13, -6, 0)];
  const curve = new THREE.CatmullRomCurve3(pts);
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 64; const c = cv.getContext('2d');
  c.fillStyle = '#d23a2e'; c.fillRect(0, 0, 512, 64); c.strokeStyle = '#a3261d'; c.lineWidth = 6; for (let x = -64; x < 576; x += 16) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 32, 64); c.stroke(); }
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(24, 1); tex.colorSpace = THREE.SRGBColorSpace;
  const lace = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, .75, 20, false), new THREE.MeshPhysicalMaterial({ map: tex, roughness: .9, sheen: 1, sheenColor: '#ffffff' })); body.add(lace);
  const end = pts[pts.length - 1], dir = curve.getTangent(1).normalize();
  const aglet = new THREE.Mesh(new THREE.CylinderGeometry(.62, .8, 5, 32, 1, false), new THREE.MeshPhysicalMaterial({ color: '#f6f6f6', roughness: .08, transmission: .7, thickness: .6, clearcoat: 1, envMapIntensity: 1.8 }));
  aglet.position.copy(end).addScaledVector(dir, 2.3); aglet.quaternion.setFromUnitVectors(V3(0, 1, 0), dir); body.add(aglet);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(.5, .66, 4.8, 24), new THREE.MeshPhysicalMaterial({ color: '#c2352a', roughness: .6 })); core.position.copy(aglet.position); core.quaternion.copy(aglet.quaternion); body.add(core);
  const glow = new THREE.PointLight('#ffd9a8', 0, 70, 2); glow.position.set(0, 6, 14); root.add(glow);
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return { root, body, glow, L: 32, tip: aglet.position, update(t, energy) { body.rotation.set(.1 * Math.sin(t * .5), -.4 + .8 * Math.sin(t * .35), .05 * Math.sin(t * .7)); glow.intensity = 6 + energy * 30; } };
}

// —— a plain square cracker with docking holes (generic, no brand) ——
export function makeCracker() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const c = cv.getContext('2d');
  c.fillStyle = '#e8c27e'; c.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${150 + Math.random() * 60 | 0},${100 + Math.random() * 40 | 0},40,${Math.random() * .25})`; c.beginPath(); c.arc(Math.random() * 1024, Math.random() * 1024, 2 + Math.random() * 10, 0, 7); c.fill(); }
  const holes = []; for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) holes.push([200 + q * 208, 200 + r * 208]); holes.push([512, 512]);
  for (const [x, y] of holes) { const g = c.createRadialGradient(x, y, 4, x, y, 26); g.addColorStop(0, '#5a3a14'); g.addColorStop(.6, '#8a5c24'); g.addColorStop(1, 'rgba(200,150,80,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 26, 0, 7); c.fill(); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const S = 22, sh = new THREE.Shape(); const n = 12, a = S / 2;
  sh.moveTo(-a, -a); for (const [sx, sy, dx, dy] of [[-a, -a, 1, 0], [a, -a, 0, 1], [a, a, -1, 0], [-a, a, 0, -1]]) for (let i = 1; i <= n; i++) { const t = i / n, x = sx + dx * S * t, y = sy + dy * S * t, m = sx + dx * S * (t - .5 / n), o = sy + dy * S * (t - .5 / n); sh.quadraticCurveTo(m + dy * .6, o - dx * .6, x, y); }
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 1.6, bevelEnabled: true, bevelThickness: .4, bevelSize: .3, bevelSegments: 3, curveSegments: 6 });
  const uv = geo.attributes.uv, pos = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / S + .5, pos.getY(i) / S + .5);
  const mat = new THREE.MeshPhysicalMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: .22, bumpMap: tex, bumpScale: 2, roughness: .85, sheen: .5, sheenColor: '#ffe3b0' });
  const cr = new THREE.Mesh(geo, mat); cr.position.z = -.8; body.add(cr);
  const glow = new THREE.PointLight('#ffd9a8', 0, 70, 2); glow.position.set(0, 6, 14); root.add(glow);
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return { root, body, glow, L: 26, update(t, energy) { body.rotation.set(-.35 + .1 * Math.sin(t * .5), -.4 + .8 * Math.sin(t * .35), .05 * Math.sin(t * .7)); glow.intensity = 6 + energy * 30; } };
}

// —— a microwave oven door: frame, glass and the perforated metal screen ——
export function makeMicrowave() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const W = 30, H = 20;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(W + 4, H + 4, 2), new THREE.MeshPhysicalMaterial({ color: '#1c1e22', roughness: .35, clearcoat: .6 })); frame.position.z = -1; body.add(frame);
  const cv = document.createElement('canvas'); cv.width = 1536; cv.height = 1024; const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, 1024); g.addColorStop(0, '#ffcf7a'); g.addColorStop(1, '#ff9a3c'); c.fillStyle = g; c.fillRect(0, 0, 1536, 1024);
  c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(768, 640, 380, 120, 0, 0, 7); c.fill();
  const inside = new THREE.CanvasTexture(cv); inside.colorSpace = THREE.SRGBColorSpace;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: inside, color: '#8a8a8a' })); back.position.z = .1; body.add(back);
  const m = document.createElement('canvas'); m.width = 1536; m.height = 1024; const d = m.getContext('2d');
  d.fillStyle = '#ffffff'; d.fillRect(0, 0, 1536, 1024); d.fillStyle = '#000000';
  for (let y = 12, r = 0; y < 1024; y += 22, r++) for (let x = 12 + (r % 2) * 11; x < 1536; x += 22) { d.beginPath(); d.arc(x, y, 7, 0, 7); d.fill(); }
  const alpha = new THREE.CanvasTexture(m);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshPhysicalMaterial({ color: '#2a2d33', metalness: .8, roughness: .45, alphaMap: alpha, transparent: true, alphaTest: .5, side: THREE.DoubleSide }));
  screen.position.z = .35; body.add(screen);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .04, transparent: true, opacity: .1, clearcoat: 1, envMapIntensity: 2 })); glass.position.z = .7; body.add(glass);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(1.4, H, 1.6), new THREE.MeshPhysicalMaterial({ color: '#c9ccd2', metalness: 1, roughness: .2 })); handle.position.set(W / 2 + 3.5, 0, .4); body.add(handle);
  const glow = new THREE.PointLight('#ffd9a8', 0, 70, 2); glow.position.set(0, 6, 14); root.add(glow);
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return { root, body, glow, L: 34, update(t, energy) { body.rotation.set(.08 * Math.sin(t * .5), -.45 + .8 * Math.sin(t * .35), .03 * Math.sin(t * .7)); glow.intensity = 6 + energy * 30; } };
}

// —— a vertical traffic signal (red on top) ——
export function makeSignal() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const housing = new THREE.Mesh(new THREE.BoxGeometry(11, 30, 7), new THREE.MeshPhysicalMaterial({ color: '#e0b21c', roughness: .45, clearcoat: .4 })); body.add(housing);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(15, 33, .6), new THREE.MeshPhysicalMaterial({ color: '#141518', roughness: .6 })); plate.position.z = -3.8; body.add(plate);
  const cols = ['#ff2a1c', '#ffb21c', '#2aff7a'], lit = [1, .06, .06];
  cols.forEach((col, i) => { const y = 9.5 - i * 9.5;
    const lens = new THREE.Mesh(new THREE.CircleGeometry(3.6, 48), new THREE.MeshPhysicalMaterial({ color: i ? new THREE.Color(col).multiplyScalar(.18) : col, emissive: col, emissiveIntensity: lit[i] * 2.2, roughness: .2, clearcoat: 1 }));
    lens.position.set(0, y, 3.55); body.add(lens);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.8, .35, 12, 48), new THREE.MeshPhysicalMaterial({ color: '#1a1b1e', roughness: .5 })); ring.position.set(0, y, 3.6); body.add(ring);
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.3, 3.5, 40, 1, true, -Math.PI / 2 - 1.3, 2.6), new THREE.MeshPhysicalMaterial({ color: '#1a1b1e', roughness: .5, side: THREE.DoubleSide }));
    hood.rotation.x = Math.PI / 2; hood.position.set(0, y, 5.3); body.add(hood); });
  const red = new THREE.PointLight('#ff3a2a', 30, 30, 2); red.position.set(0, 9.5, 7); body.add(red);
  body.scale.setScalar(.85);
  const glow = new THREE.PointLight('#ffd9a8', 0, 70, 2); glow.position.set(0, 6, 14); root.add(glow);
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return { root, body, glow, L: 30, update(t, energy) { body.rotation.set(.06 * Math.sin(t * .5), -.4 + .8 * Math.sin(t * .35), .03 * Math.sin(t * .7)); glow.intensity = 6 + energy * 30; } };
}

// —— a golf ball (real dimples: icosphere vertices pushed in) ——
export function makeGolf() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const R = 9, geo = new THREE.SphereGeometry(R, 320, 240); const pos = geo.attributes.position, v = new THREE.Vector3();
  const centers = new THREE.IcosahedronGeometry(1, 3).attributes.position; const cs = []; const seen = new Set();
  for (let i = 0; i < centers.count; i++) { const c = new THREE.Vector3().fromBufferAttribute(centers, i).normalize(); const key = c.toArray().map(x => x.toFixed(3)).join(); if (!seen.has(key)) { seen.add(key); cs.push(c); } }
  const rd = .16;
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).normalize(); let best = 9; for (const c of cs) { const d = v.distanceTo(c); if (d < best) best = d; }
    const dent = best < rd ? Math.cos(best / rd * Math.PI / 2) * .45 : 0; v.multiplyScalar(R - dent); pos.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals();
  const ball = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: '#f7f7f4', roughness: .38, clearcoat: .6, clearcoatRoughness: .25 })); body.add(ball);
  const tee = new THREE.Mesh(new THREE.CylinderGeometry(2.2, .5, 6, 32), new THREE.MeshPhysicalMaterial({ color: '#d9a35a', roughness: .5 })); tee.position.y = -R - 2.6; body.add(tee);
  const glow = new THREE.PointLight('#ffd9a8', 0, 70, 2); glow.position.set(0, 6, 14); root.add(glow);
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return { root, body, glow, L: 24, update(t, energy) { ball.rotation.set(.3 * t, .5 * t, 0); body.rotation.set(.05 * Math.sin(t * .5), -.4 + .6 * Math.sin(t * .35), 0); glow.intensity = 6 + energy * 30; } };
}

// —— a small school bus (generic) ——
export function makeBus() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const Y = new THREE.MeshPhysicalMaterial({ color: '#ffb000', emissive: '#ffb000', emissiveIntensity: .18, roughness: .35, clearcoat: .8, clearcoatRoughness: .15 });
  const K = new THREE.MeshPhysicalMaterial({ color: '#111214', roughness: .5 });
  const G = new THREE.MeshPhysicalMaterial({ color: '#1d2a36', roughness: .05, metalness: .4, clearcoat: 1, envMapIntensity: 1.6 });
  const box = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); body.add(o); return o; };
  box(30, 10, 10, Y, 0, 2, 0); box(7, 6, 9.6, Y, 17.5, -1, 0); box(.4, .8, 10.2, K, 0, -2.4, 0).scale.x = 75; box(30.2, .6, 10.2, K, 0, 1.6, 0);
  for (let i = 0; i < 6; i++) { box(3.4, 3.4, .2, G, -11.5 + i * 4.6, 4.6, 5.05); box(3.4, 3.4, .2, G, -11.5 + i * 4.6, 4.6, -5.05); }
  box(.2, 4, 8.6, G, 15.05, 4.4, 0);
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128; const c = cv.getContext('2d'); c.fillStyle = '#ffb000'; c.fillRect(0, 0, 1024, 128); c.fillStyle = '#111'; c.font = 'bold 96px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SCHOOL BUS', 512, 68);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(16, 2), new THREE.MeshPhysicalMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: .18, roughness: .4 })); sign.position.set(-2, -0.2, 5.08); body.add(sign);
  for (const [x, z] of [[-9, 5], [-9, -5], [14, 5], [14, -5]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 1.6, 32), K); w.rotation.x = Math.PI / 2; w.position.set(x, -4, z); body.add(w); }
  for (const z of [3.2, -3.2]) { const l = new THREE.Mesh(new THREE.CircleGeometry(.7, 24), new THREE.MeshPhysicalMaterial({ color: '#ff3a1c', emissive: '#ff3a1c', emissiveIntensity: 1.2 })); l.position.set(15.06, 6.4, z); l.rotation.y = Math.PI / 2; body.add(l); }
  body.scale.setScalar(.75);
  const glow = new THREE.PointLight('#ffd9a8', 0, 70, 2); glow.position.set(0, 6, 14); root.add(glow);
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return { root, body, glow, L: 34, update(t, energy) { body.rotation.set(.05 * Math.sin(t * .5), -.5 + .8 * Math.sin(t * .35), 0); glow.intensity = 6 + energy * 30; } };
}

// —— a US duplex wall outlet (two slots + the round ground hole) ——
export function makeOutlet() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const ivory = new THREE.MeshPhysicalMaterial({ color: '#f3efe6', roughness: .35, clearcoat: .6 });
  const rr = (w, h, r) => { const sh = new THREE.Shape(), x = -w / 2, y = -h / 2; sh.moveTo(x + r, y); sh.lineTo(x + w - r, y); sh.quadraticCurveTo(x + w, y, x + w, y + r); sh.lineTo(x + w, y + h - r); sh.quadraticCurveTo(x + w, y + h, x + w - r, y + h); sh.lineTo(x + r, y + h); sh.quadraticCurveTo(x, y + h, x, y + h - r); sh.lineTo(x, y + r); sh.quadraticCurveTo(x, y, x + r, y); return sh; };
  const plate = new THREE.Mesh(new THREE.ExtrudeGeometry(rr(18, 29, 1.6), { depth: .8, bevelEnabled: true, bevelThickness: .5, bevelSize: .5, bevelSegments: 4 }), ivory); plate.position.z = -1.2; body.add(plate);
  const dark = new THREE.MeshBasicMaterial({ color: '#08090b' });
  for (const yc of [6.5, -6.5]) {
    const face = new THREE.Shape(); face.absarc(0, 0, 5.2, 0, Math.PI * 2); const fm = new THREE.Mesh(new THREE.ExtrudeGeometry(face, { depth: 1.2, bevelEnabled: true, bevelThickness: .3, bevelSize: .3, bevelSegments: 3, curveSegments: 48 }), ivory);
    fm.scale.set(1.15, .82, 1); fm.position.set(0, yc, -.4); body.add(fm);
    const slot = (w, h, x, y) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), dark); o.position.set(x, y, 1.12); body.add(o); };
    slot(.55, 2.3, -1.9, yc + .9); slot(.55, 2.9, 1.9, yc + .9);
    const g = new THREE.Shape(); g.absarc(0, 0, .8, 0, Math.PI); g.lineTo(-.8, -.7); g.lineTo(.8, -.7); g.closePath();
    const gm = new THREE.Mesh(new THREE.ShapeGeometry(g, 24), dark); gm.rotation.z = Math.PI; gm.position.set(0, yc - 2.3, 1.12); body.add(gm);
  }
  const screw = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, .4, 24), new THREE.MeshPhysicalMaterial({ color: '#d8d4cc', metalness: .8, roughness: .3 })); screw.rotation.x = Math.PI / 2; screw.position.set(0, 0, .2); body.add(screw);
  const glow = new THREE.PointLight('#ffd9a8', 0, 70, 2); glow.position.set(0, 6, 14); root.add(glow);
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return { root, body, glow, L: 30, update(t, energy) { body.rotation.set(.06 * Math.sin(t * .5), -.45 + .8 * Math.sin(t * .35), .03 * Math.sin(t * .7)); glow.intensity = 6 + energy * 30; } };
}

export const OBJECTS = { outlet: () => makeOutlet(), bus: () => makeBus(), golf: () => makeGolf(), signal: () => makeSignal(), microwave: () => makeMicrowave(), cracker: () => makeCracker(), lace: () => makeLace(), stop: () => makeStop(), coin: () => makeCoin(), keys: () => makeKeys(), gauge: () => makeGauge(), tape: () => makeTape(), pencap: () => makePenCap(), padlock: () => makePadlock(), window: () => makeWindow(), knot: () => { const g = new THREE.Group(); g.add(makeMystery()); return { root: g, body: g, glow: new THREE.PointLight(), update() { } }; } };
