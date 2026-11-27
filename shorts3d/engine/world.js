// Low-poly мир для исламских шортсов: шестигранный остров + мечеть, минарет, пальмы, сады, фонтаны, фонари.
// Сцены отличаются палитрой, рельефом, набором предметов и временем суток (SCENES[name]).
import * as THREE from 'three';
import { clamp, seg, ss, mulberry, lerp } from '/core/lib.js';

const SQ3 = Math.sqrt(3);
export const hexXZ = (q, r) => [SQ3 * (q + r / 2), 1.5 * r];

// небо: [t (0..1 доля фильма), зенит, горизонт, глубокое море, мелководье, солнце, сила, свет неба, свет земли, сила, высота°, азимут°, ночь]
export const SCENES = {
  oasis: {
    ground: ['#e9c58f', '#dcae74', '#c98f5a'], side: '#a8734a', rock: '#b98a62', sand: '#f0d3a0',
    walls: ['#f4e6cf', '#efd9b6'], dome: '#3f9c9a', accent: '#c9824e', leaf: ['#5f9a4a', '#77ad52'], trunk: '#8a5a36',
    props: { palms: 12, trees: 0, pines: 0, rocks: 5, lanterns: 6, fountain: false, pool: true, river: false, minarets: 1 },
    terrain: 'dunes',
    sky: [[0, '#6f86c0', '#ffd2a6', '#2f8fa0', '#78d0c4', '#ffc08a', 2.0, '#f3dccb', '#c99a74', 1.0, 18, 230, 0],
          [.6, '#5a6aa8', '#ffb38a', '#2e7d98', '#6cc0b8', '#ff9e6a', 1.5, '#e8c9c0', '#b88870', .9, 9, 235, .1],
          [1, '#2c3066', '#9a74a6', '#25305a', '#3c4a78', '#ff8a70', .5, '#8a86b8', '#6a5a70', .6, 2, 240, .65]],
  },
  island: {
    ground: ['#8cc46a', '#79b65c', '#a2cf78'], side: '#9a6e4a', rock: '#9c9a96', sand: '#ecd9ac',
    walls: ['#f6f0e4', '#ece2d0'], dome: '#d7a84a', accent: '#3a7f8c', leaf: ['#4f8f4a', '#6aa652'], trunk: '#7a5232',
    props: { palms: 6, trees: 7, pines: 0, rocks: 3, lanterns: 8, fountain: false, pool: false, river: false, minarets: 2 },
    terrain: 'hill',
    sky: [[0, '#2a2e5e', '#8a6a9c', '#2e3160', '#474a80', '#ff8a70', .6, '#7a80b8', '#5a5070', .6, 4, 250, .55],
          [.35, '#171b44', '#55508a', '#23264a', '#363a66', '#a9b0e8', .8, '#5c5ea8', '#2a2640', .55, 30, 300, 1],
          [1, '#12163a', '#4a4478', '#1e2246', '#30345e', '#a9b0e8', .8, '#5c5ea8', '#2a2640', .55, 32, 310, 1]],
  },
  garden: {
    ground: ['#7cc86a', '#69bb5c', '#93d47a'], side: '#8a6a48', rock: '#b8b2a6', sand: '#e8dcb4',
    walls: ['#fbf6ec', '#f1e9da'], dome: '#58b0c8', accent: '#e7b75a', leaf: ['#4aa05a', '#6cbf5e', '#f2a6b8', '#f6d36a'], trunk: '#7a5232',
    props: { palms: 0, trees: 16, pines: 0, rocks: 2, lanterns: 4, fountain: true, pool: false, river: true, minarets: 0 },
    terrain: 'flat',
    sky: [[0, '#8fcbe6', '#eef6ee', '#3aa3b8', '#86e0d2', '#fff4e2', 2.5, '#eef6fb', '#c2b59a', 1.15, 48, 150, 0],
          [1, '#88c8e8', '#f4f1e2', '#38a5bc', '#86e2d4', '#fff0d8', 2.6, '#eff3f4', '#c6b89c', 1.12, 40, 120, 0]],
  },
  snow: {
    ground: ['#f4f6fb', '#e8edf6', '#ffffff'], side: '#8f8aa4', rock: '#a8a6b8', sand: '#e6e8f2',
    walls: ['#f3e4d4', '#e9d6c2'], dome: '#c45a4e', accent: '#c45a4e', leaf: ['#2f6a5a', '#3b7d66'], trunk: '#6a4a3a',
    props: { palms: 0, trees: 0, pines: 16, rocks: 4, lanterns: 6, fountain: false, pool: false, river: false, minarets: 1 },
    terrain: 'hill',
    sky: [[0, '#8e86c8', '#f2c6d6', '#4a6a9a', '#8aa8cc', '#ffd2c0', 1.6, '#e6dcf2', '#b4a6c6', 1.05, 14, 220, 0],
          [1, '#5c5aa0', '#d8a0c4', '#3c4e84', '#6a86b4', '#ffb8a8', 1.0, '#c8bce4', '#9a8ab4', .85, 6, 230, .3]],
  },
  dawn: {
    ground: ['#9ccf7a', '#86c06a', '#b2da88'], side: '#a2785a', rock: '#c2a894', sand: '#f2dcb8',
    walls: ['#fff3e6', '#f6e6d2'], dome: '#7a6fc0', accent: '#e89a7a', leaf: ['#5aa05a', '#7ab860', '#f0b0c0'], trunk: '#7a5232',
    props: { palms: 3, trees: 9, pines: 4, rocks: 4, lanterns: 4, fountain: false, pool: false, river: true, minarets: 1 },
    terrain: 'hill',
    sky: [[0, '#3c3a78', '#f09aa0', '#3a5a8a', '#7aa0b8', '#ff9a78', .8, '#c8a8c8', '#8a7080', .7, 3, 100, .4],
          [.5, '#7a8ac8', '#ffc6a8', '#3a8aa8', '#88cfc4', '#ffc8a0', 1.8, '#f0dcd8', '#c4a090', .95, 14, 110, .05],
          [1, '#9cc4e6', '#ffe6cc', '#3a9ab4', '#8ad8cc', '#ffe0b8', 2.3, '#f2ece6', '#c8ac94', 1.08, 26, 120, 0]],
  },
};

export function buildWorld(scene, name, DUR) {
  const S = SCENES[name] || SCENES.island, rnd = mulberry(name.length * 977 + 13);
  const P = S.props;
  const root = new THREE.Group(); scene.add(root);
  const items = [];                                  // {obj, t0, kind, base}
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: .9, ...o });
  const C = c => new THREE.Color(c);

  // ---- рельеф: гексы радиуса 4
  const R = 4, tiles = [];
  for (let q = -R; q <= R; q++) for (let r = Math.max(-R, -q - R); r <= Math.min(R, -q + R); r++) {
    const [x, z] = hexXZ(q, r), d = Math.max(Math.abs(q), Math.abs(r), Math.abs(-q - r));
    let h;
    if (S.terrain === 'dunes') h = .35 + .25 * Math.sin(x * .7 + 1) * Math.cos(z * .6) + (d === R ? -.15 : 0);
    else if (S.terrain === 'flat') h = d === R ? .3 : .55;
    else h = .3 + .55 * Math.max(0, 1 - d / (R + .3)) + .12 * Math.sin(x * 1.3 + z);
    tiles.push({ q, r, x, z, d, h: Math.max(.22, h), kind: d === R ? 'sand' : 'ground' });
  }
  // пруд / река
  const water = new Set();
  if (P.pool) ['1,-1', '2,-1', '1,0'].forEach(k => water.add(k));
  if (P.river) for (let q = -R; q <= R; q++) { const r = Math.round(-q * .5) + (q > 0 ? 1 : 0); if (Math.abs(r) <= R && Math.abs(q + r) <= R) water.add(q + ',' + r); }
  const capGeo = new THREE.CylinderGeometry(.97, .97, .08, 6), sideGeo = new THREE.CylinderGeometry(.95, .95, 1, 6);
  const tileTop = new Map();
  tiles.forEach((T, i) => {
    const key = T.q + ',' + T.r, isW = water.has(key);
    const g = new THREE.Group();
    const top = isW ? C(name === 'snow' ? '#9fc4e0' : '#5cc0cc') : C(T.kind === 'sand' ? S.sand : S.ground[i % S.ground.length]);
    top.offsetHSL(0, 0, (rnd() - .5) * .04);
    const h = isW ? .18 : T.h;
    const side = new THREE.Mesh(sideGeo, mat(S.side)); side.scale.y = h; side.position.y = h / 2 - .04; side.castShadow = side.receiveShadow = true;
    const cap = new THREE.Mesh(capGeo, mat(top, isW ? { roughness: .35 } : {})); cap.position.y = h; cap.receiveShadow = true;
    g.add(side, cap); g.position.set(T.x, 0, T.z); g.rotation.y = Math.PI / 6 * 0;
    root.add(g); items.push({ obj: g, t0: .15 + T.d * .22 + rnd() * .25, kind: 'rise' });
    tileTop.set(key, { x: T.x, z: T.z, y: h, water: isW, d: T.d });
  });
  const free = [...tileTop.entries()].filter(([k, v]) => !v.water && v.d < R).map(([k, v]) => v);
  const shore = [...tileTop.values()].filter(v => !v.water && v.d === R);
  const take = (arr, avoid) => { for (let n = 0; n < 60; n++) { const v = arr[Math.floor(rnd() * arr.length)]; if (!v.used && (!avoid || Math.hypot(v.x - avoid[0], v.z - avoid[1]) > avoid[2])) { v.used = true; return v; } } return arr[0]; };

  // ---- мечеть в центре
  const center = tileTop.get('0,0'); center.used = true; ['1,0', '0,1', '-1,1', '-1,0', '0,-1', '1,-1'].forEach(k => { const v = tileTop.get(k); if (v && !v.water) v.used = true; });
  const mosque = new THREE.Group(); const my = center.y;
  const wallM = mat(S.walls[0]), wall2 = mat(S.walls[1]), domeM = mat(S.dome, { roughness: .6 }), accM = mat(S.accent);
  const winM = new THREE.MeshStandardMaterial({ color: '#ffd89a', emissive: '#ffb45a', emissiveIntensity: 0, flatShading: true });
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 2.4), wallM); base.position.y = .55; mosque.add(base);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(.9, 1.0, .45, 8), wall2); drum.position.y = 1.32; mosque.add(drum);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(.92, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), domeM); dome.position.y = 1.54; mosque.add(dome);
  const fin = new THREE.Mesh(new THREE.ConeGeometry(.07, .5, 6), mat('#e8c060', { roughness: .4, metalness: .3 })); fin.position.y = 2.7; mosque.add(fin);
  const cres = new THREE.Mesh(new THREE.TorusGeometry(.14, .035, 4, 10, Math.PI * 1.45), mat('#f0cc66', { roughness: .4, metalness: .3 })); cres.position.y = 3.02; cres.rotation.z = -.6; mosque.add(cres);
  for (const s of [-1, 1]) {                       // малые купола
    const d2 = new THREE.Mesh(new THREE.SphereGeometry(.36, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), domeM); d2.position.set(s * .85, 1.1, .85); mosque.add(d2);
  }
  const arch = new THREE.Mesh(new THREE.BoxGeometry(.5, .7, .06), accM); arch.position.set(0, .4, 1.21); mosque.add(arch);
  const wins = [];
  for (const [x, z, ry] of [[-.7, 1.205, 0], [.7, 1.205, 0], [1.205, -.5, Math.PI / 2], [1.205, .5, Math.PI / 2], [-1.205, 0, Math.PI / 2], [0, -1.205, 0]]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(.26, .4, .05), winM); w.position.set(x, .62, z); w.rotation.y = ry; mosque.add(w); wins.push(w);
  }
  mosque.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  mosque.position.set(center.x, my, center.z); root.add(mosque); items.push({ obj: mosque, t0: 1.6, kind: 'drop' });
  // минареты
  const minarets = [];
  for (let m = 0; m < P.minarets; m++) {
    const g = new THREE.Group(); const H = 3.4;
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(.2, .24, H, 8), wallM); sh.position.y = H / 2; g.add(sh);
    const bal = new THREE.Mesh(new THREE.CylinderGeometry(.34, .3, .12, 8), accM); bal.position.y = H * .72; g.add(bal);
    const top = new THREE.Mesh(new THREE.ConeGeometry(.24, .7, 8), domeM); top.position.y = H + .35; g.add(top);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(.21, .21, .2, 8), winM); lamp.position.y = H * .86; g.add(lamp); wins.push(lamp);
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const sx = m === 0 ? 1 : -1; g.position.set(center.x + sx * 1.9, my, center.z - 1.1); root.add(g); minarets.push(g);
    items.push({ obj: g, t0: 2.2 + m * .25, kind: 'drop' });
  }

  // ---- растения и предметы
  const pop = (obj, v, t0) => { obj.position.set(v.x + (rnd() - .5) * .5, v.y, v.z + (rnd() - .5) * .5); obj.rotation.y = rnd() * 6.28; obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); root.add(obj); items.push({ obj, t0, kind: 'pop' }); };
  const leafM = S.leaf.map(c => mat(c)), trunkM = mat(S.trunk);
  const palm = () => { const g = new THREE.Group(); const k = .8 + rnd() * .4; let y = 0, x = 0;
    for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(.06, .08, .36 * k, 5), trunkM); x += .04; s.position.set(x, y + .18 * k, 0); s.rotation.z = -.12; g.add(s); y += .34 * k; }
    for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.12, .9 * k, 3), leafM[i % 2]); f.scale.set(1, 1, .25); f.position.set(x, y, 0);
      f.rotation.set(0, i * 1.047, 0); f.rotateX(1.25); f.translateY(.4 * k); g.add(f); }
    return g; };
  const tree = () => { const g = new THREE.Group(); const k = .7 + rnd() * .5;
    const t = new THREE.Mesh(new THREE.CylinderGeometry(.06, .09, .5 * k, 5), trunkM); t.position.y = .25 * k; g.add(t);
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(.42 * k, 0), leafM[Math.floor(rnd() * leafM.length)]); c.position.y = .75 * k; g.add(c); return g; };
  const pine = () => { const g = new THREE.Group(); const k = .7 + rnd() * .6;
    for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(.42 * k * (1 - i * .22), .6 * k, 7), leafM[i % leafM.length]); c.position.y = (.35 + i * .32) * k; g.add(c);
      if (name === 'snow') { const sn = new THREE.Mesh(new THREE.ConeGeometry(.2 * k * (1 - i * .22), .25 * k, 7), mat('#ffffff')); sn.position.y = (.55 + i * .32) * k; g.add(sn); } }
    const t = new THREE.Mesh(new THREE.CylinderGeometry(.06, .07, .3, 5), trunkM); t.position.y = .1; g.add(t); return g; };
  const rock = () => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(.22 + rnd() * .18, 0), mat(S.rock)); m.scale.y = .7; m.position.y = .1; const g = new THREE.Group(); g.add(m); return g; };
  const lamps = [];
  const lantern = () => { const g = new THREE.Group();
    const p = new THREE.Mesh(new THREE.CylinderGeometry(.025, .03, .7, 5), mat('#5a4a3a')); p.position.y = .35; g.add(p);
    const l = new THREE.Mesh(new THREE.OctahedronGeometry(.1, 0), winM); l.position.y = .78; g.add(l); lamps.push(l); return g; };
  let tt = 3.0;
  for (let i = 0; i < P.palms; i++) pop(palm(), take(i % 2 ? shore : free), tt += .12);
  for (let i = 0; i < P.trees; i++) pop(tree(), take(free), tt += .1);
  for (let i = 0; i < P.pines; i++) pop(pine(), take(i % 3 ? free : shore), tt += .1);
  for (let i = 0; i < P.rocks; i++) pop(rock(), take(shore), tt += .08);
  for (let i = 0; i < P.lanterns; i++) pop(lantern(), take(free), tt += .1);
  if (P.fountain) {
    const v = tileTop.get('0,-2') || free[0]; v.used = true; const g = new THREE.Group();
    const b = new THREE.Mesh(new THREE.CylinderGeometry(.7, .78, .25, 8), mat(S.walls[1])); b.position.y = .12; g.add(b);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, .05, 8), mat('#7fd4e0', { roughness: .3 })); w.position.y = .24; g.add(w);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(.08, .12, .6, 6), mat(S.walls[0])); c.position.y = .5; g.add(c);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(.28, .12, .14, 8), mat(S.walls[1])); bowl.position.y = .82; g.add(bowl);
    g.position.set(v.x, v.y, v.z); g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); root.add(g); items.push({ obj: g, t0: tt += .2, kind: 'pop' });
  }

  // кольца воды у берега (мелководье для моря)
  const blobs = [...tileTop.values()].map(v => [v.x, v.z, 1.9, 1]);

  function update(t, night) {
    for (const it of items) {
      const s = t - it.t0;
      if (it.kind === 'rise') { const u = clamp(s / .5); const y = s < 0 ? -2 : (u < 1 ? -2 * Math.pow(1 - u, 3) : -Math.sin((s - .5) * 12) * Math.exp(-(s - .5) * 7) * .08); it.obj.position.y = y; it.obj.visible = s > -.05; }
      else if (it.kind === 'drop') { it.base ??= it.obj.position.y; const u = clamp(s / .45); it.obj.position.y = it.base + (s < 0 ? 12 : (u < 1 ? 12 * (1 - u * u) : 0)); const sq = u >= 1 ? Math.sin((s - .45) * 16) * Math.exp(-(s - .45) * 8) * .12 : 0; it.obj.scale.set(1 + sq * .5, 1 - sq, 1 + sq * .5); it.obj.visible = s > -.05; }
      else { const k = s < 0 ? 0 : 1 - Math.exp(-7 * s) * Math.cos(11 * s); it.obj.scale.setScalar(Math.max(.0001, k)); it.obj.visible = s > 0; }
    }
    const glow = ss(seg(night, .1, .7));
    winM.emissiveIntensity = .2 + 2.4 * glow;
  }
  return { update, blobs, mosqueY: my + 1.5 };
}
