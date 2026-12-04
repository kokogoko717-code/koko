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

// —— the surprise: a siwak (arak-root tooth stick) ——
const bark = canvasTex(512, 1024, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#8a6a45'); gr.addColorStop(.5, '#a8865a'); gr.addColorStop(1, '#7c5d3b'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 700; i++) { const x = R() * w, y = R() * h, l = 20 + R() * 140; g.strokeStyle = `rgba(${R() < .5 ? '60,40,22' : '205,180,140'},${.08 + R() * .18})`; g.lineWidth = .8 + R() * 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 6, y + l); g.stroke(); }
  for (let i = 0; i < 14; i++) { const y = R() * h; g.fillStyle = `rgba(70,48,28,${.15 + R() * .2})`; g.fillRect(0, y, w, 2 + R() * 4); }   // growth rings / knots
});
export function makeSiwak() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const L = 30, r = 1.7;
  // stick: slightly irregular lathe (a real root is never a perfect cylinder)
  const prof = []; for (let i = 0; i <= 40; i++) { const u = i / 40; prof.push(new THREE.Vector2(r * (1 + .06 * Math.sin(u * 23) + .04 * Math.sin(u * 61) - .08 * u), -L / 2 + u * (L - 3))); }
  prof.unshift(new THREE.Vector2(0, -L / 2)); prof.push(new THREE.Vector2(r * .86, L / 2 - 3));
  const stick = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), new THREE.MeshPhysicalMaterial({ map: bark, roughness: .72, metalness: 0, sheen: .4, sheenColor: '#e8d2a8', envMapIntensity: 1.3 }));
  body.add(stick);
  // peeled end: pale inner wood + a brush of fibres
  const core = new THREE.Mesh(new THREE.CylinderGeometry(r * .8, r * .86, 1.2, 48), new THREE.MeshPhysicalMaterial({ color: '#efe0bf', roughness: .6, envMapIntensity: 1.2 })); core.position.y = L / 2 - 2.4; body.add(core);
  let s = 9; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const fib = new THREE.CylinderGeometry(.035, .06, 1, 4); const fm = new THREE.MeshPhysicalMaterial({ color: '#f3e6c6', roughness: .55, sheen: 1, sheenColor: '#fff4dc', envMapIntensity: 1.3 });
  const N = 1100, inst = new THREE.InstancedMesh(fib, fm, N), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < N; i++) {
    const a = R() * 6.283, rr = Math.sqrt(R()) * r * .78, len = 1.8 + R() * 2.2, spread = .18 + .5 * (rr / r);
    e.set(Math.sin(a) * spread + (R() - .5) * .2, 0, -Math.cos(a) * spread + (R() - .5) * .2); q.setFromEuler(e);
    const dir = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    const p = new THREE.Vector3(Math.cos(a) * rr, L / 2 - 1.9, Math.sin(a) * rr).addScaledVector(dir, len / 2);
    M.compose(p, q, new THREE.Vector3(1, len, 1)); inst.setMatrixAt(i, M);
  }
  body.add(inst);
  const glow = new THREE.PointLight('#ffd9a8', 0, 70, 2); glow.position.set(0, 4, 10); root.add(glow);
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return {
    root, body, glow, L,
    update(t, energy) { body.rotation.set(.12 * Math.sin(t * .5), t * .45, .28 + .05 * Math.sin(t * .7)); glow.intensity = 6 + energy * 30; },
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
